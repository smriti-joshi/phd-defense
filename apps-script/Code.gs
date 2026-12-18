/**
 * ============================================================
 *  Fill the room! RSVP backend (Google Apps Script web app)
 * ============================================================
 *  Bound to a Google Sheet with two tabs:
 *    Guests    → name | aliases | role | avatar   (you fill this in; avatar is optional)
 *    Responses → id | publicId | name | ...    (this script writes it)
 *
 *  Deploy: Deploy ▸ New deployment ▸ Web app
 *          Execute as: Me · Who has access: Anyone
 *  Full walkthrough in README.md.
 *
 *  Privacy rules enforced here:
 *   - the public board never contains food notes, hashes, private ids
 *     or the names of guests who chose to stay anonymous;
 *   - emoji codes and device tokens are stored only as SHA-256 hashes;
 *   - a lookup only returns display names and whether someone already answered.
 *
 *  The same file also runs in the browser in mock mode (see app.js), so
 *  keep it to plain JavaScript plus the Apps Script services used below.
 * ============================================================
 */

var SETTINGS = {
  guestsSheet: 'Guests',
  responsesSheet: 'Responses',
  boardCacheSeconds: 15,   // how long the public board is cached
  maxFailedCodes: 5,       // wrong emoji codes before a pause…
  lockoutSeconds: 15 * 60, // …of this many seconds
  maxResponses: 400,       // safety cap on rows in Responses
  maxNameLength: 60,
  maxFoodLength: 300,
  maxDevices: 5,           // remembered devices per guest
  maxMatches: 6,
  maxSuggestions: 3
};

var GUEST_COLUMNS = ['name', 'aliases', 'role', 'avatar']; // avatar (optional): starting look, as JSON
var RESPONSE_COLUMNS = ['id', 'publicId', 'name', 'onGuestList', 'showName', 'avatar', 'box',
  'foodNotes', 'lockHash', 'deviceTokenHash', 'created', 'updated'];
var BOXES = ['inperson', 'online', 'vibes'];
var HOST_BOX = 'host';
var EMOJI_COUNT = 16;

// Must match the option lists in avatar.js.
var AVATAR_SPEC = {
  skin: 6, hairColor: 9, top: 8, bg: 8,
  hair: ['none', 'short', 'spiky', 'curly', 'bob', 'long', 'longcurly', 'afro', 'bun', 'ponytail', 'braids'],
  eyes: ['dots', 'happy', 'wink', 'sparkle', 'sleepy'],
  mouth: ['smile', 'grin', 'oh', 'smirk', 'tongue'],
  acc: ['none', 'glasses', 'sunglasses', 'partyhat', 'beanie', 'flower', 'headphones'],
  beard: ['none', 'stubble', 'beard', 'moustache', 'goatee'] // optional field: missing means 'none'
};

/* ---------------------------------------------------------------
 *  Web app entry points
 * ------------------------------------------------------------- */

function doGet(e) {
  return respond_(function () {
    var p = (e && e.parameter) || {};
    if (p.action === 'board') return getBoard_();
    if (p.action === 'lookup') return lookup_(p.name);
    return { ok: true, service: 'defense-rsvp', hint: 'Add ?action=board to the URL to see the public board.' };
  });
}

function doPost(e) {
  return respond_(function () {
    var raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > 20000) return fail_('bad_request');
    var body;
    try { body = JSON.parse(raw); } catch (err) { return fail_('bad_request'); }
    if (!body || typeof body !== 'object') return fail_('bad_request');
    if (body.action === 'unlock') return withLock_(function () { return unlock_(body); });
    if (body.action === 'save') return withLock_(function () { return save_(body); });
    return fail_('unknown_action');
  });
}

/** Run once from the Apps Script editor (choose "setup" ▸ Run) to create the tabs and grant permissions. */
function setup() {
  table_(SETTINGS.guestsSheet, GUEST_COLUMNS);
  table_(SETTINGS.responsesSheet, RESPONSE_COLUMNS);
  pepper_();
  CacheService.getScriptCache().remove('board');
}

function respond_(fn) {
  var out;
  try {
    out = fn();
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    out = { ok: false, error: 'server_error' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return fail_('busy');
  try { return fn(); } finally { lock.releaseLock(); }
}

function fail_(code, extra) {
  var out = { ok: false, error: code };
  if (extra) for (var k in extra) out[k] = extra[k];
  return out;
}

/* ---------------------------------------------------------------
 *  GET board: public data only
 * ------------------------------------------------------------- */

function getBoard_() {
  var cache = CacheService.getScriptCache();
  var cached = cache.get('board');
  if (cached) return JSON.parse(cached);

  var data = loadData_();
  var host = data.host;
  var out = {
    ok: true,
    host: { label: host ? host.name : null, avatar: null },
    guests: [],
    counts: { inperson: 0, online: 0, vibes: 0 }
  };
  data.responses.rows.forEach(function (r) {
    if (!r.id || !r.publicId) return;
    var avatar = cleanAvatar_(r.avatar);
    if (!avatar) return;
    var box = String(r.box).trim();
    if (box === HOST_BOX) {
      if (host && host.response === r) out.host.avatar = avatar;
      return;
    }
    if (BOXES.indexOf(box) === -1) return;
    var show = toBool_(r.showName);
    out.guests.push({
      publicId: String(r.publicId),
      label: show ? String(r.name) : null, // anonymous guests: no name, ever
      anon: !show,
      avatar: avatar,
      box: box
    });
    out.counts[box]++;
  });
  // Host hasn't saved a look yet: use the starting avatar from the Guests tab, if any.
  if (host && !out.host.avatar && host.avatar) out.host.avatar = host.avatar;
  try { cache.put('board', JSON.stringify(out), SETTINGS.boardCacheSeconds); } catch (err) { /* too big to cache: fine */ }
  return out;
}

/* ---------------------------------------------------------------
 *  GET lookup: who is this?
 * ------------------------------------------------------------- */

function lookup_(rawName) {
  var q = norm_(clip_(String(rawName == null ? '' : rawName), SETTINGS.maxNameLength));
  if (q.replace(/ /g, '').length < 2) return fail_('too_short');
  var data = loadData_();
  var qWords = q.split(' ');
  var exact = [];
  var prefix = [];
  data.cands.forEach(function (c) {
    var best = 9;
    c.terms.forEach(function (term) { best = Math.min(best, matchTier_(q, qWords, term)); });
    if (best <= 1) exact.push(c);
    else if (best === 2) prefix.push(c);
  });
  var matches = (exact.length ? exact : prefix).slice(0, SETTINGS.maxMatches);
  return {
    ok: true,
    matches: matches.map(publicCand_),
    suggestions: matches.length ? [] : suggest_(q, qWords, data.cands).map(publicCand_)
  };
}

/** 0 = same text, 1 = every typed word is a whole word of the name, 2 = every typed word starts a word. */
function matchTier_(q, qWords, term) {
  if (!term) return 9;
  if (term === q) return 0;
  var tWords = term.split(' ');
  function every(test) {
    return qWords.every(function (w) { return tWords.some(function (tw) { return test(w, tw); }); });
  }
  if (every(function (w, tw) { return w === tw; })) return 1;
  if (q.length >= 3 && every(function (w, tw) { return tw.indexOf(w) === 0; })) return 2;
  return 9;
}

/** "Did you mean…?" using edit distance on the full name and on single words. */
function suggest_(q, qWords, cands) {
  var scored = [];
  cands.forEach(function (c) {
    var best = Infinity;
    c.terms.forEach(function (term) {
      var d = editDistance_(q, term);
      if (d <= allowedTypos_(q.length)) best = Math.min(best, d);
      term.split(' ').forEach(function (tw) {
        qWords.forEach(function (qw) {
          if (qw.length < 3) return;
          var dw = editDistance_(qw, tw);
          if (dw <= allowedTypos_(qw.length)) best = Math.min(best, dw);
        });
      });
    });
    if (best < Infinity) scored.push({ c: c, d: best });
  });
  scored.sort(function (a, b) { return a.d - b.d || (a.c.name < b.c.name ? -1 : 1); });
  return scored.slice(0, SETTINGS.maxSuggestions).map(function (s) { return s.c; });
}

function allowedTypos_(len) { return len <= 4 ? 1 : (len <= 8 ? 2 : 3); }

/** Levenshtein distance where swapping two neighbouring letters counts as one typo. */
function editDistance_(a, b) {
  if (a === b) return 0;
  var al = a.length, bl = b.length;
  if (!al) return bl;
  if (!bl) return al;
  var d = [];
  var i, j;
  for (i = 0; i <= al; i++) d[i] = [i];
  for (j = 0; j <= bl; j++) d[0][j] = j;
  for (i = 1; i <= al; i++) {
    for (j = 1; j <= bl; j++) {
      var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[al][bl];
}

function publicCand_(c) {
  return {
    key: c.key, name: c.name, rsvpd: !!c.response, isHost: c.isHost, walkIn: c.walkIn,
    // The starting look from the Guests tab, only until they answer: afterwards it could
    // help someone match an anonymous avatar on the board to a name.
    avatar: !c.response && c.avatar ? c.avatar : null
  };
}

/* ---------------------------------------------------------------
 *  POST unlock: prove it's you (device token or emoji code)
 * ------------------------------------------------------------- */

function unlock_(b) {
  var data = loadData_();
  var cand = findCand_(data, b.key);
  if (!cand || !cand.response) return fail_('not_found');
  var res = cand.response;
  var auth = authorize_(res, b);
  if (!auth.ok) return auth.fail;
  var out = { ok: true, response: ownView_(cand), needsNewLock: !String(res.lockHash).trim() };
  if (auth.via === 'code') {
    // Correct code on a new device: remember this device too.
    var token = newToken_();
    res.deviceTokenHash = pushToken_(res.deviceTokenHash, hashToken_(token));
    writeRow_(data.responses, res);
    out.token = token;
  }
  return out;
}

/* ---------------------------------------------------------------
 *  POST save: create or update a response
 * ------------------------------------------------------------- */

function save_(b) {
  var avatar = cleanAvatar_(b.avatar);
  if (!avatar) return fail_('bad_avatar');
  var data = loadData_();
  var key = String(b.key == null ? '' : b.key);
  var cand;
  var res = null;

  if (key === 'new') {
    var name = clip_(cleanText_(b.name).replace(/\s+/g, ' ').trim(), SETTINGS.maxNameLength);
    if (norm_(name).replace(/ /g, '').length < 2) return fail_('bad_name');
    if (data.responses.rows.length >= SETTINGS.maxResponses) return fail_('full');
    cand = { name: name, isHost: false, walkIn: true };
  } else {
    cand = findCand_(data, key);
    if (!cand) return fail_('not_found');
    res = cand.response;
  }

  var box = cand.isHost ? HOST_BOX : String(b.box);
  if (!cand.isHost && BOXES.indexOf(box) === -1) return fail_('bad_box');
  var showName = cand.isHost ? true : b.showName !== false;
  var food = box === 'inperson' ? clip_(cleanText_(b.foodNotes).trim(), SETTINGS.maxFoodLength) : '';
  var now = new Date();
  var token = null;

  if (res) {
    var auth = authorize_(res, b);
    if (!auth.ok) return auth.fail;
    if (!String(res.lockHash).trim()) {
      // The host cleared this lock in the Sheet: a new code is required.
      var fresh = parseCode_(b.newCode);
      if (!fresh) return fail_('need_new_code');
      res.lockHash = hashLock_(res.id, fresh);
    }
    if (auth.via !== 'token') {
      token = newToken_();
      res.deviceTokenHash = pushToken_(res.deviceTokenHash, hashToken_(token));
    }
    res.avatar = JSON.stringify(avatar);
    res.box = box;
    res.showName = showName;
    res.foodNotes = food;
    res.updated = now;
    writeRow_(data.responses, res);
  } else {
    var code = parseCode_(b.newCode);
    if (!code) return fail_('need_new_code');
    var id = Utilities.getUuid();
    token = newToken_();
    res = {
      id: id,
      publicId: newPublicId_(),
      name: cand.name,
      onGuestList: !cand.walkIn,
      showName: showName,
      avatar: JSON.stringify(avatar),
      box: box,
      foodNotes: food,
      lockHash: hashLock_(id, code),
      deviceTokenHash: hashToken_(token),
      created: now,
      updated: now
    };
    writeRow_(data.responses, res);
  }

  CacheService.getScriptCache().remove('board');
  return {
    ok: true,
    key: cand.walkIn ? 'r:' + res.id : cand.key,
    token: token, // null when this device was already remembered
    publicId: String(res.publicId),
    box: box
  };
}

/* ---------------------------------------------------------------
 *  Locks, tokens and hashing
 * ------------------------------------------------------------- */

/** Returns {ok:true, via:'token'|'reset'|'code'} or {ok:false, fail:{...}}. */
function authorize_(res, b) {
  if (b.token && tokenMatches_(res, b.token)) return { ok: true, via: 'token' };
  if (!String(res.lockHash).trim()) return { ok: true, via: 'reset' };
  var code = parseCode_(b.code != null ? b.code : b.newCode);
  if (!code) return { ok: false, fail: fail_('locked') };
  var cache = CacheService.getScriptCache();
  var failKey = 'fail:' + res.id;
  var fails = Number(cache.get(failKey) || 0);
  if (fails >= SETTINGS.maxFailedCodes) return { ok: false, fail: fail_('too_many_tries') };
  if (hashLock_(res.id, code) === String(res.lockHash).trim()) {
    cache.remove(failKey);
    return { ok: true, via: 'code' };
  }
  fails++;
  cache.put(failKey, String(fails), SETTINGS.lockoutSeconds);
  var left = Math.max(0, SETTINGS.maxFailedCodes - fails);
  return { ok: false, fail: left ? fail_('bad_code', { triesLeft: left }) : fail_('too_many_tries') };
}

function parseCode_(c) {
  var parts = Array.isArray(c) ? c : String(c == null ? '' : c).split('-');
  if (parts.length !== 2) return null;
  var out = [];
  for (var i = 0; i < 2; i++) {
    var s = String(parts[i]).trim();
    if (!/^\d{1,2}$/.test(s)) return null;
    var n = Number(s);
    if (n >= EMOJI_COUNT) return null;
    out.push(n);
  }
  return out.join('-');
}

function tokenMatches_(res, token) {
  token = String(token);
  if (token.length < 16 || token.length > 128) return false;
  var h = hashToken_(token);
  return String(res.deviceTokenHash || '').split(',').indexOf(h) !== -1;
}

function pushToken_(list, h) {
  var arr = String(list || '').split(',').filter(function (x) { return x; });
  arr.push(h);
  return arr.slice(-SETTINGS.maxDevices).join(',');
}

function hashLock_(id, code) { return sha256_(pepper_() + '|lock|' + id + '|' + code); }
function hashToken_(token) { return sha256_(pepper_() + '|device|' + token); }
function newToken_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function newPublicId_() { return 'p' + Utilities.getUuid().replace(/-/g, '').slice(0, 11); }

function sha256_(text) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
  var hex = '';
  for (var i = 0; i < bytes.length; i++) hex += ('0' + (bytes[i] & 0xff).toString(16)).slice(-2);
  return hex;
}

/** A secret mixed into every hash, created once and kept in Script Properties. Don't delete it. */
function pepper_() {
  var props = PropertiesService.getScriptProperties();
  var p = props.getProperty('PEPPER');
  if (!p) {
    p = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('PEPPER', p);
  }
  return p;
}

/* ---------------------------------------------------------------
 *  Sheet access
 * ------------------------------------------------------------- */

function loadData_() {
  var guests = table_(SETTINGS.guestsSheet, GUEST_COLUMNS);
  var responses = table_(SETTINGS.responsesSheet, RESPONSE_COLUMNS);
  var byGuest = {};
  responses.rows.forEach(function (r) {
    if (!r.id || !toBool_(r.onGuestList)) return;
    var k = norm_(r.name);
    if (k && !byGuest[k]) byGuest[k] = r;
  });
  var cands = [];
  var seen = {};
  var host = null;
  guests.rows.forEach(function (g) {
    var name = clip_(String(g.name).replace(/\s+/g, ' ').trim(), 100);
    var n = norm_(name);
    if (!n || seen[n]) return;
    seen[n] = true;
    var terms = [n];
    String(g.aliases || '').split(',').forEach(function (a) {
      var t = norm_(a);
      if (t && terms.indexOf(t) === -1) terms.push(t);
    });
    var isHost = !host && String(g.role).trim().toLowerCase() === 'host';
    var c = {
      key: 'g:' + n, name: name, terms: terms, isHost: isHost, walkIn: false,
      avatar: String(g.avatar || '').trim() ? cleanAvatar_(String(g.avatar)) : null,
      response: byGuest[n] || null
    };
    if (isHost) host = c;
    cands.push(c);
  });
  responses.rows.forEach(function (r) {
    if (!r.id || toBool_(r.onGuestList)) return;
    var name = String(r.name).trim();
    cands.push({ key: 'r:' + r.id, name: name, terms: [norm_(name)], isHost: false, walkIn: true, response: r });
  });
  return { guests: guests, responses: responses, cands: cands, host: host };
}

function findCand_(data, key) {
  key = String(key == null ? '' : key);
  for (var i = 0; i < data.cands.length; i++) if (data.cands[i].key === key) return data.cands[i];
  return null;
}

function ownView_(c) {
  var r = c.response;
  return {
    key: c.key,
    name: c.name,
    isHost: c.isHost,
    walkIn: c.walkIn,
    publicId: String(r.publicId),
    avatar: cleanAvatar_(r.avatar),
    box: String(r.box),
    showName: toBool_(r.showName),
    foodNotes: String(r.foodNotes || '')
  };
}

/** Reads a tab into objects keyed by column name. Columns are found by header, so their order doesn't matter. */
function table_(name, columns) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sheet.getLastRow() === 0) sheet.appendRow(columns);
  var values = sheet.getDataRange().getValues();
  var header = values[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var idx = {};
  columns.forEach(function (c) {
    var i = header.indexOf(c.toLowerCase());
    if (i === -1) { // missing column: add it at the end
      i = header.length;
      header.push(c.toLowerCase());
      sheet.getRange(1, i + 1).setValue(c);
    }
    idx[c] = i;
  });
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var row = { _row: r + 1 };
    columns.forEach(function (c) {
      var v = values[r][idx[c]];
      row[c] = v === undefined || v === null ? '' : v;
    });
    rows.push(row);
  }
  return { sheet: sheet, idx: idx, width: header.length, rows: rows };
}

function writeRow_(t, row) {
  var arr;
  if (row._row) {
    arr = t.sheet.getRange(row._row, 1, 1, t.width).getValues()[0];
  } else {
    arr = [];
    for (var i = 0; i < t.width; i++) arr.push('');
  }
  RESPONSE_COLUMNS.forEach(function (c) {
    if (Object.prototype.hasOwnProperty.call(row, c)) arr[t.idx[c]] = cell_(row[c]);
  });
  if (row._row) t.sheet.getRange(row._row, 1, 1, t.width).setValues([arr]);
  else t.sheet.appendRow(arr);
}

/** Text that starts with = + - @ would become a formula in Sheets: a leading apostrophe keeps it plain text. */
function cell_(v) {
  if (typeof v === 'string' && /^[=+\-@'\t\r]/.test(v)) return "'" + v;
  return v;
}

/* ---------------------------------------------------------------
 *  Validation helpers
 * ------------------------------------------------------------- */

function cleanAvatar_(a) {
  if (typeof a === 'string') {
    if (!a || a.length > 500) return null;
    try { a = JSON.parse(a); } catch (err) { return null; }
  }
  if (!a || typeof a !== 'object') return null;
  var out = {};
  var nums = ['skin', 'hairColor', 'top', 'bg'];
  for (var i = 0; i < nums.length; i++) {
    var n = Number(a[nums[i]]);
    if (!(n >= 0 && n < AVATAR_SPEC[nums[i]] && Math.floor(n) === n)) return null;
    out[nums[i]] = n;
  }
  var lists = ['hair', 'eyes', 'mouth', 'acc'];
  for (var j = 0; j < lists.length; j++) {
    if (AVATAR_SPEC[lists[j]].indexOf(a[lists[j]]) === -1) return null;
    out[lists[j]] = a[lists[j]];
  }
  var beard = a.beard === undefined || a.beard === null || a.beard === '' ? 'none' : a.beard;
  if (AVATAR_SPEC.beard.indexOf(beard) === -1) return null;
  out.beard = beard;
  return out;
}

function cleanText_(s) {
  return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

function clip_(s, max) {
  var chars = Array.from(String(s));
  return chars.length > max ? chars.slice(0, max).join('') : String(s);
}

/** Lowercase, no accents, no punctuation: "Núria  Fernández-Puig" → "nuria fernandez puig". */
function norm_(s) {
  return String(s == null ? '' : s)
    .normalize('NFD').replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ł/g, 'l').replace(/đ/g, 'd')
    .replace(/[·.'’`´]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function toBool_(v) {
  return v === true || /^(true|yes|y|1|si|sí)$/i.test(String(v).trim());
}
