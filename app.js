/* ============================================================
   Fill the room! The app.
   Plain JavaScript, no build step. Sections:
     1. Setup & helpers        5. Steps (name → editor → place → options → lock → done)
     2. Device memory          6. Drag & drop
     3. API (remote + mock)    7. Countdown, confetti, language
     4. Board rendering        8. Start
   Rule of thumb: anything typed by a person is shown with textContent, never innerHTML.
   ============================================================ */
(() => {
  'use strict';

  /* ---------------------------------------------------------------
   * 1. Setup & helpers
   * ------------------------------------------------------------- */

  const CFG = window.RSVP_CONFIG || {};
  const I18N = window.I18N;
  const t = I18N.t;
  const Av = window.Avatar;

  const BOXES = ['inperson', 'online', 'vibes'];
  const BOX_EMOJI = { inperson: '🥂', online: '💻', vibes: '💖' };
  const EMOJIS = ['🎉', '🦄', '🌈', '🍕', '🐙', '🚀', '🌻', '🍩', '🎸', '🐱', '🍉', '⭐', '🦖', '🧁', '🎈', '🐸'];
  const REFRESH_MS = Math.max(5, Number(CFG.refreshSeconds) || 20) * 1000;
  const IS_MOCK = !String(CFG.endpoint || '').trim();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = window.matchMedia('(max-width: 959px)');

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const firstName = name => String(name || '').trim().split(/\s+/)[0] || '';

  /** Tiny element builder. Strings become text nodes, so user data is always safe. */
  function h(tag, props, ...children) {
    const node = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'dataset') Object.assign(node.dataset, v);
        else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }

  /** An avatar inside a round frame. */
  function avatarEl(cfg, opts) {
    const wrap = h('span', { class: 'av-wrap' });
    wrap.append(Av.render(cfg, opts));
    return wrap;
  }

  function hostName() {
    return (state.board && state.board.host && state.board.host.label) || CFG.hostName || 'the host';
  }

  function scrollIntoViewIfNeeded(el, block = 'start') {
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.6) {
      el.scrollIntoView({ behavior: motion.matches ? 'auto' : 'smooth', block });
    }
  }

  const state = {
    board: null,       // last board from the server
    flow: null,        // the RSVP being made or edited
    pending: null,     // {box, avatar} shown in the scene before saving
    me: null,          // publicId to highlight as "You!"
    typedName: '',
    unlockCand: null,  // who we're unlocking
    picks: [],         // emoji code being entered
    editorTab: 'hair',
    boardLoaded: false
  };

  /* ---------------------------------------------------------------
   * 2. Device memory: which RSVPs this browser may edit
   *    { [key]: { token, name, publicId } }
   * ------------------------------------------------------------- */

  const Device = {
    KEY: 'rsvp.device',
    read() {
      try { return JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (e) { return {}; }
    },
    write(all) {
      try { localStorage.setItem(this.KEY, JSON.stringify(all)); } catch (e) { /* private mode: fine */ }
    },
    get(key) { return this.read()[key] || null; },
    set(key, data) {
      const all = this.read();
      all[key] = Object.assign({}, all[key], data);
      this.write(all);
    },
    forget(key) {
      const all = this.read();
      delete all[key];
      this.write(all);
    },
    list() { return Object.entries(this.read()).map(([key, v]) => Object.assign({ key }, v)); },
    clear() { try { localStorage.removeItem(this.KEY); } catch (e) { /* ignore */ } }
  };

  /* ---------------------------------------------------------------
   * 3. API: the Apps Script web app, or the same code running locally (mock)
   * ------------------------------------------------------------- */

  function remoteApi(url) {
    async function parse(res) {
      const text = await res.text();
      try { return JSON.parse(text); } catch (e) { throw new Error('bad_response'); }
    }
    async function get(params) {
      const u = new URL(url);
      Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
      u.searchParams.set('_', Date.now());
      // Apps Script answers with a redirect to googleusercontent.com: fetch follows it.
      return parse(await fetch(u.toString(), { method: 'GET', redirect: 'follow', cache: 'no-store' }));
    }
    async function post(body) {
      // text/plain keeps this a "simple" request: no CORS preflight, which Apps Script can't answer.
      return parse(await fetch(url, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body)
      }));
    }
    return {
      board: () => get({ action: 'board' }),
      lookup: name => get({ action: 'lookup', name }),
      unlock: body => post(Object.assign({ action: 'unlock' }, body)),
      save: body => post(Object.assign({ action: 'save' }, body))
    };
  }

  /**
   * Mock mode: loads apps-script/Code.gs and runs it in this browser against a
   * pretend spreadsheet stored in localStorage. Same rules as the real backend.
   */
  function mockApi() {
    let backend = null;
    let env = null;

    async function load() {
      if (backend) return backend;
      let src;
      try {
        const res = await fetch('apps-script/Code.gs', { cache: 'no-store' });
        if (!res.ok) throw new Error(res.status);
        src = await res.text();
      } catch (e) {
        throw new Error('mock_needs_server');
      }
      // Guest list: guests.csv next to index.html if there is one (your real list), else fake samples.
      const csvRows = await loadGuestsCsv();
      const source = csvRows ? 'csv' : 'samples';
      const guestRows = csvRows || sampleGuests();
      env = createMockEnv();
      const fresh = env.source() !== source; // switching lists: start with no answers
      if (fresh) env.clearResponses();
      env.setGuests(guestRows, source);
      const names = Object.keys(env.services);
      // eslint-disable-next-line no-new-func
      const factory = new Function(...names, src + '\nreturn { doGet: doGet, doPost: doPost };');
      backend = factory(...names.map(n => env.services[n]));
      if (fresh && source === 'samples') seedSampleAnswers();
      api.info = { source, count: guestRows.length - 1 };
      return backend;
    }

    async function loadGuestsCsv() {
      try {
        const res = await fetch('guests.csv', { cache: 'no-store' });
        if (!res.ok) return null;
        const rows = parseCsv(await res.text());
        return rows.length && rows[0].some(h => h.trim().toLowerCase() === 'name') ? rows : null;
      } catch (e) {
        return null;
      }
    }

    async function call(fn, arg, fast) {
      const b = await load();
      if (!fast) await sleep(120 + Math.random() * 220); // feel like a network
      return JSON.parse(b[fn](arg).getContent());
    }

    const api = {
      board: () => call('doGet', { parameter: { action: 'board' } }),
      lookup: name => call('doGet', { parameter: { action: 'lookup', name } }),
      unlock: body => call('doPost', { postData: { contents: JSON.stringify(Object.assign({ action: 'unlock' }, body)) } }),
      save: (body, fast) => call('doPost', { postData: { contents: JSON.stringify(Object.assign({ action: 'save' }, body)) } }, fast)
    };

    function sampleGuests() {
      return [
        ['name', 'aliases', 'role'],
        [CFG.hostName || 'Your Name', '', 'host'],
        ['Ana Ejemplo', 'Anita', ''],
        ['Ana Muestra', '', ''],
        ['Pau Prova', '', ''],
        ['Núria Fictícia', 'Nuri', ''],
        ['Sam Sample', 'Sammy', ''],
        ['Maria Test', 'Mari', ''],
        ['Jordi Inventat', '', '']
      ];
    }

    function seedSampleAnswers() {
      const samples = [
        ['Pau Prova', 'inperson', true, 'Vegetarian please!'],
        ['Maria Test', 'inperson', true, ''],
        ['Sam Sample', 'online', false, ''],
        ['Jordi Inventat', 'vibes', true, '']
      ];
      for (const [name, box, showName, foodNotes] of samples) {
        const found = JSON.parse(backend.doGet({ parameter: { action: 'lookup', name } }).getContent());
        const key = found.matches[0].key;
        backend.doPost({ postData: { contents: JSON.stringify({ action: 'save', key, avatar: Av.fromSeed(name), box, showName, foodNotes, newCode: '0-1' }) } });
      }
    }

    api.reset = () => { createMockEnv().wipe(); Device.clear(); };
    api.fill = async n => {
      const boxes = ['inperson', 'inperson', 'inperson', 'online', 'online', 'vibes'];
      for (let i = 0; i < n; i++) {
        await api.save({
          key: 'new', name: 'Fake Guest ' + (i + 1), avatar: Av.fromSeed('fake' + i + Math.random()),
          box: boxes[i % boxes.length], showName: i % 5 !== 0, foodNotes: '', newCode: '0-1'
        }, true);
      }
    };
    return api;
  }

  function createMockEnv() {
    const SHEETS = 'rsvp.mock.sheets';
    const PROPS = 'rsvp.mock.props';
    let data;
    try { data = JSON.parse(localStorage.getItem(SHEETS)) || {}; } catch (e) { data = {}; }
    const persist = () => localStorage.setItem(SHEETS, JSON.stringify(data));
    // Like Sheets: dates become text, a leading apostrophe means "plain text" and disappears.
    const toCell = v => (v instanceof Date ? v.toISOString() : (typeof v === 'string' && v[0] === "'") ? v.slice(1) : v);

    function range(name, r, c, nr, nc) {
      return {
        getValues() {
          const out = [];
          for (let i = 0; i < nr; i++) {
            const row = data[name][r - 1 + i] || [];
            const line = [];
            for (let j = 0; j < nc; j++) { const v = row[c - 1 + j]; line.push(v == null ? '' : v); }
            out.push(line);
          }
          return out;
        },
        setValues(vals) {
          for (let i = 0; i < nr; i++) {
            const row = data[name][r - 1 + i] || (data[name][r - 1 + i] = []);
            for (let j = 0; j < nc; j++) row[c - 1 + j] = toCell(vals[i][j]);
          }
          persist();
          return this;
        },
        setValue(v) { return this.setValues([[v]]); }
      };
    }
    function sheet(name) {
      const width = () => data[name].reduce((m, row) => Math.max(m, row.length), 0);
      return {
        getLastRow: () => data[name].length,
        getDataRange: () => (data[name].length ? range(name, 1, 1, data[name].length, Math.max(1, width())) : range(name, 1, 1, 1, 1)),
        getRange: (r, c, nr, nc) => range(name, r, c, nr || 1, nc || 1),
        appendRow(arr) { data[name].push(arr.map(toCell)); persist(); return this; }
      };
    }
    const cache = new Map();
    const readProps = () => { try { return JSON.parse(localStorage.getItem(PROPS)) || {}; } catch (e) { return {}; } };

    return {
      services: {
        SpreadsheetApp: {
          getActiveSpreadsheet: () => ({
            getSheetByName: n => (data[n] ? sheet(n) : null),
            insertSheet: n => { data[n] = []; persist(); return sheet(n); }
          })
        },
        LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
        CacheService: {
          getScriptCache: () => ({
            get: k => { const e = cache.get(k); if (!e || e.exp < Date.now()) { cache.delete(k); return null; } return e.v; },
            put: (k, v, s) => { cache.set(k, { v: String(v), exp: Date.now() + (s || 600) * 1000 }); },
            remove: k => { cache.delete(k); }
          })
        },
        PropertiesService: {
          getScriptProperties: () => ({
            getProperty: k => readProps()[k] || null,
            setProperty(k, v) { const p = readProps(); p[k] = String(v); localStorage.setItem(PROPS, JSON.stringify(p)); return this; }
          })
        },
        ContentService: {
          MimeType: { JSON: 'application/json' },
          createTextOutput: s => ({ setMimeType() { return this; }, getContent: () => s })
        },
        Utilities: {
          DigestAlgorithm: { SHA_256: 'SHA_256' },
          Charset: { UTF_8: 'UTF_8' },
          computeDigest: (alg, s) => sha256Bytes(String(s)),
          getUuid: uuid
        }
      },
      source: () => data._source || null,
      setGuests: (rows, source) => { data.Guests = rows; data._source = source; persist(); },
      clearResponses: () => { delete data.Responses; persist(); },
      wipe: () => { localStorage.removeItem(SHEETS); localStorage.removeItem(PROPS); }
    };
  }

  /** Minimal CSV reader (quotes, "" escapes, commas and newlines inside quotes). */
  function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;
    text = text.replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (ch === '"') quoted = false;
        else field += ch;
      } else if (ch === '"') {
        quoted = true;
      } else if (ch === ',') {
        row.push(field); field = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(field); rows.push(row); row = []; field = '';
      } else {
        field += ch;
      }
    }
    if (field || row.length) { row.push(field); rows.push(row); }
    return rows.filter(r => r.some(c => c.trim()));
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const hex = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
    return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
  }

  /** Synchronous SHA-256 (the mock needs it to behave like Utilities.computeDigest). Returns signed bytes. */
  function sha256Bytes(str) {
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const ror = (x, n) => (x >>> n) | (x << (32 - n));
    const bytes = new TextEncoder().encode(str);
    const len = bytes.length;
    const total = Math.ceil((len + 9) / 64) * 64;
    const buf = new Uint8Array(total);
    buf.set(bytes);
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(total - 8, Math.floor(len / 0x20000000));
    dv.setUint32(total - 4, (len * 8) >>> 0);
    const w = new Uint32Array(64);
    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = ror(w[i - 15], 7) ^ ror(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = ror(w[i - 2], 17) ^ ror(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, hh] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (hh + (ror(e, 6) ^ ror(e, 11) ^ ror(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((ror(a, 2) ^ ror(a, 13) ^ ror(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + hh) | 0;
    }
    const out = [];
    H.forEach(word => {
      for (let s = 24; s >= 0; s -= 8) { const v = (word >>> s) & 255; out.push(v > 127 ? v - 256 : v); }
    });
    return out;
  }

  const Api = IS_MOCK ? mockApi() : remoteApi(String(CFG.endpoint).trim());

  /* ---------------------------------------------------------------
   * 4. Board rendering
   * ------------------------------------------------------------- */

  const crowdEls = {
    inperson: $('#crowd-inperson'),
    online: $('#crowd-online'),
    vibes: $('#crowd-vibes')
  };

  function hashNum(s) { return Av.hash(String(s)); }

  function mysteryLabel(publicId) {
    const list = I18N.list('mystery');
    return list.length ? list[hashNum(publicId) % list.length] : '🎭';
  }

  async function refreshBoard() {
    try {
      const board = await Api.board();
      if (board && board.ok) {
        state.board = board;
        state.boardLoaded = true;
        $('#board-status').hidden = true;
        I18N.setDefaults({ host: firstName(hostName()) });
        renderBoard();
      } else {
        throw new Error(board && board.error);
      }
    } catch (e) {
      console.warn('Board refresh failed:', e);
      if (!state.boardLoaded) {
        const status = $('#board-status');
        status.textContent = e.message === 'mock_needs_server'
          ? 'Mock mode needs a local web server (see README): opening index.html directly from disk can’t load apps-script/Code.gs.'
          : t('boardError');
        status.hidden = false;
      }
    }
  }

  function renderBoard() {
    renderHost();
    const board = state.board || { guests: [], counts: {} };
    const groups = { inperson: [], online: [], vibes: [] };
    board.guests.forEach(g => {
      if (!groups[g.box]) return;
      if (state.pending && g.publicId === state.me) return; // being moved: shown as pending instead
      groups[g.box].push(g);
    });
    if (state.pending && groups[state.pending.box]) {
      groups[state.pending.box].push({ publicId: '__pending', avatar: state.pending.avatar, pending: true });
    }
    BOXES.forEach(box => {
      renderCrowd(box, groups[box]);
      const n = (board.counts && board.counts[box]) || 0;
      const badge = $('#count-' + box);
      if (badge.textContent !== String(n)) {
        if (state.boardLoaded && badge.textContent !== '') bump(badge);
        badge.textContent = String(n);
      }
      badge.setAttribute('aria-label', t('count.aria', { n }));
      badge.closest('.box').classList.toggle('has-guests', groups[box].length > 0);
    });
  }

  function renderCrowd(box, list) {
    const wrap = crowdEls[box];
    const existing = new Map($$(':scope > .tok', wrap).map(n => [n.dataset.id, n]));
    const firstPaint = !wrap.dataset.painted;
    const n = list.length;
    wrap.dataset.density = n <= 10 ? 'l' : n <= 22 ? 'm' : n <= 34 ? 's' : 'xs';

    list.forEach((g, i) => {
      const sig = JSON.stringify(g.avatar) + '|' + (g.label || '') + '|' + I18N.lang + '|' + (g.publicId === state.me);
      let node = existing.get(g.publicId);
      if (node && node.dataset.sig !== sig) { node.remove(); node = null; }
      if (!node) {
        node = makeToken(g);
        node.dataset.sig = sig;
        if (!motion.matches) {
          node.classList.add('pop');
          node.style.setProperty('--pop-delay', firstPaint ? Math.min(i * 35, 900) + 'ms' : '0ms');
          node.addEventListener('animationend', () => node.classList.remove('pop'), { once: true });
        }
      }
      existing.delete(g.publicId);
      if (wrap.children[i] !== node) wrap.insertBefore(node, wrap.children[i] || null);
    });
    existing.forEach(node => node.remove());
    wrap.dataset.painted = '1';
  }

  function makeToken(g) {
    const isMe = g.pending || g.publicId === state.me;
    const fullLabel = g.pending ? t('me') : g.anon ? mysteryLabel(g.publicId) : String(g.label || '');
    const shown = isMe ? t('me') : g.anon ? fullLabel : firstName(fullLabel);
    const node = h('div', {
      class: 'tok' + (g.anon ? ' anon' : '') + (isMe ? ' me' : '') + (g.pending ? ' pending' : ''),
      role: 'img',
      'aria-label': fullLabel,
      title: fullLabel,
      dataset: { id: g.publicId }
    }, avatarEl(g.avatar), h('span', { class: 'tok-name', text: shown }));
    node.style.setProperty('--d', '-' + (hashNum(g.publicId) % 2800) + 'ms');
    return node;
  }

  function renderHost() {
    const slot = $('#host-slot');
    const b = (state.board && state.board.host) || {};
    let cfg = b.avatar || Av.sanitize(CFG.hostAvatar) || Av.fromSeed(hostName());
    const f = state.flow;
    if (f && f.isHost && ['editor', 'lock'].includes(document.body.dataset.step)) cfg = f.avatar; // live preview
    const label = t('hostLabel', { name: hostName() });
    const sig = JSON.stringify(cfg) + label;
    if (slot.dataset.sig === sig) return;
    slot.dataset.sig = sig;
    slot.replaceChildren(avatarEl(cfg, { cap: true }), h('span', { class: 'host-name', text: label, title: label }));
  }

  function bump(el) {
    if (motion.matches || !el) return;
    el.classList.remove('bump');
    void el.offsetWidth; // restart the animation
    el.classList.add('bump');
  }

  /* ---------------------------------------------------------------
   * 5. Steps
   * ------------------------------------------------------------- */

  const RENDER = {
    name: renderNameStep,
    pick: () => {},
    suggest: () => {},
    unlock: renderUnlock,
    menu: renderMenu,
    editor: renderEditor,
    place: renderPlace,
    options: renderOptions,
    lock: renderLock,
    done: renderDone
  };

  function showStep(name, opts = {}) {
    $$('.step').forEach(s => { s.hidden = s.dataset.step !== name; });
    document.body.dataset.step = name;
    hideError();
    (RENDER[name] || (() => {}))();
    updateNextLabels();
    renderHost();
    if (opts.focus !== false) {
      const heading = $(`.step[data-step="${name}"] h2`);
      if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
    }
    if (opts.scroll !== false && narrow.matches) {
      if (name === 'place') scrollIntoViewIfNeeded($('#scene'));
      else if (name !== 'done') scrollIntoViewIfNeeded($('#panel'));
    }
  }

  function showError(msg) {
    const el = $('#panel-error');
    el.textContent = msg;
    el.hidden = false;
  }
  function hideError() { $('#panel-error').hidden = true; }

  function errText(code) {
    const map = {
      network: 'err.network', bad_response: 'err.network', busy: 'err.busy', not_found: 'err.notFound',
      full: 'err.full', too_short: 'tooShort', too_many_tries: 'tooMany', bad_name: 'tooShort'
    };
    return t(map[code] || 'err.generic');
  }

  /** Runs an async action with a busy button; network failures become a friendly message. */
  async function busy(btn, labelKey, fn) {
    if (btn && btn.getAttribute('aria-busy') === 'true') return;
    const old = btn ? btn.textContent : '';
    if (btn) { btn.setAttribute('aria-busy', 'true'); btn.disabled = true; if (labelKey) btn.textContent = t(labelKey); }
    try {
      await fn();
    } catch (e) {
      console.error(e);
      showError(e && e.message === 'mock_needs_server' ? 'Mock mode needs a local web server: see README.' : t('err.network'));
    } finally {
      if (btn) { btn.removeAttribute('aria-busy'); btn.disabled = false; if (labelKey) btn.textContent = old; }
      updateNextLabels();
    }
  }

  function restart() {
    state.flow = null;
    state.pending = null;
    state.unlockCand = null;
    $('#name-input').value = '';
    renderBoard();
    showStep('name');
    if (!narrow.matches) $('#name-input').focus({ preventScroll: true });
  }

  /* --- Name --- */

  function renderNameStep() {
    const known = Device.list().filter(d => d.token && d.name);
    const wrap = $('#remembered');
    wrap.hidden = !known.length;
    $('#remembered-list').replaceChildren(...known.map(d =>
      h('button', {
        type: 'button', class: 'btn btn-soft chip',
        onclick: e => busy(e.currentTarget, null, () => selectCand({ key: d.key, name: d.name, rsvpd: true }))
      }, d.avatar ? avatarEl(d.avatar) : null, h('span', { text: t('continueAs', { name: firstName(d.name) }) }))
    ));
  }

  async function onNameSubmit(e) {
    e.preventDefault();
    const name = $('#name-input').value.replace(/\s+/g, ' ').trim();
    if (name.replace(/[^\p{L}\p{N}]/gu, '').length < 2) { showError(t('tooShort')); return; }
    state.typedName = name;
    await busy($('#name-go'), 'loading', async () => {
      const r = await Api.lookup(name);
      if (!r.ok) { showError(errText(r.error)); return; }
      if (r.matches.length === 1) await selectCand(r.matches[0]);
      else if (r.matches.length > 1) showPicker(r.matches);
      else showSuggestions(name, r.suggestions || []);
    });
  }

  function candButton(c) {
    const tag = c.rsvpd ? t('rsvpdTag') : c.walkIn ? t('walkInTag') : '';
    return h('button', {
      type: 'button', class: 'btn btn-soft choice',
      onclick: e => busy(e.currentTarget, null, () => selectCand(c))
    }, avatarEl(Av.sanitize(c.avatar) || Av.fromSeed(c.name)), h('span', null, h('span', { text: c.name }), tag ? h('small', { text: tag }) : null));
  }

  function showPicker(matches) {
    $('#pick-list').replaceChildren(...matches.map(candButton));
    showStep('pick');
  }

  function showSuggestions(name, suggestions) {
    $('#suggest-title').textContent = t('notFoundTitle', { name });
    $('#suggest-box').hidden = !suggestions.length;
    $('#suggest-none').hidden = !!suggestions.length;
    $('#suggest-list').replaceChildren(...suggestions.map(candButton));
    $('#join-guest').textContent = t('joinAs', { name });
    showStep('suggest');
  }

  function joinAsGuest() {
    startNew({ key: 'new', name: state.typedName, walkIn: true, isHost: false });
  }

  /** Someone picked a name: new RSVP, or unlock an existing one. */
  async function selectCand(c) {
    if (!c.rsvpd) { startNew(c); return; }
    const mem = Device.get(c.key);
    const r = await Api.unlock({ key: c.key, token: (mem && mem.token) || undefined });
    if (r.ok) { loadExisting(r, mem && mem.token); return; }
    if (r.error === 'locked' || r.error === 'too_many_tries') {
      if (mem && mem.token) Device.set(c.key, { token: null });
      state.unlockCand = c;
      state.picks = [];
      showStep('unlock');
      if (r.error === 'too_many_tries') $('#unlock-error').textContent = t('tooMany');
      return;
    }
    if (r.error === 'not_found') Device.forget(c.key);
    showError(errText(r.error));
  }

  function startNew(c) {
    const isHost = !!c.isHost;
    state.flow = {
      key: c.key,
      name: c.name,
      isHost,
      walkIn: !!c.walkIn,
      exists: false,
      needsNewLock: true,
      token: null,
      // Starting look: from the Guests tab, else (for you) config.js, else generated from the name.
      avatar: Av.sanitize(c.avatar) || (isHost && Av.sanitize(CFG.hostAvatar)) || Av.fromSeed(c.name),
      box: isHost ? 'host' : null,
      showName: true,
      foodNotes: '',
      publicId: null,
      steps: [],
      stepIndex: 0
    };
    state.pending = null;
    state.editorTab = 'hair';
    runSteps(isHost ? ['editor', 'lock'] : ['editor', 'place', 'options', 'lock']);
  }

  function loadExisting(r, knownToken) {
    const p = r.response;
    const token = r.token || knownToken || null;
    state.flow = {
      key: p.key,
      name: p.name,
      isHost: !!p.isHost,
      walkIn: !!p.walkIn,
      exists: true,
      needsNewLock: !!r.needsNewLock,
      token,
      avatar: Av.sanitize(p.avatar) || Av.fromSeed(p.name),
      box: p.box,
      showName: !!p.showName,
      foodNotes: p.foodNotes || '',
      publicId: p.publicId,
      steps: [],
      stepIndex: 0
    };
    if (token) Device.set(p.key, { token, name: p.name, publicId: p.publicId, avatar: state.flow.avatar });
    state.me = p.publicId;
    state.pending = null;
    renderBoard();
    showStep('menu');
  }

  /* --- Flow control --- */

  function runSteps(steps) {
    const f = state.flow;
    if (f.exists && f.needsNewLock && !steps.includes('lock')) steps = steps.concat('lock');
    f.steps = steps;
    f.stepIndex = 0;
    state.picks = [];
    showStep(steps[0]);
  }

  function nextStep() {
    const f = state.flow;
    if (!f) return;
    if (f.stepIndex < f.steps.length - 1) {
      f.stepIndex++;
      if (f.steps[f.stepIndex] === 'lock') state.picks = [];
      showStep(f.steps[f.stepIndex]);
    } else {
      save();
    }
  }

  function prevStep() {
    const f = state.flow;
    if (f && f.stepIndex > 0) {
      f.stepIndex--;
      showStep(f.steps[f.stepIndex]);
    } else if (f && f.exists) {
      if (f.snapshot) Object.assign(f, f.snapshot);
      f.snapshot = null;
      state.pending = null;
      renderBoard();
      showStep('menu');
    } else {
      restart();
    }
  }

  function editFlow(steps) {
    const f = state.flow;
    f.snapshot = { avatar: Object.assign({}, f.avatar), box: f.box, showName: f.showName, foodNotes: f.foodNotes };
    runSteps(steps);
  }

  function updateNextLabels() {
    const f = state.flow;
    if (!f) return;
    const last = f.stepIndex === f.steps.length - 1;
    const label = !last ? t('next') : f.isHost ? t('saveHost') : f.exists ? t('saveChanges') : t('save');
    $$('[data-action="next"]').forEach(btn => { if (btn.getAttribute('aria-busy') !== 'true') btn.textContent = label; });
  }

  /* --- Menu (already answered) --- */

  function renderMenu() {
    const f = state.flow;
    if (!f) return;
    $('#menu-avatar').replaceChildren(avatarEl(f.avatar, { cap: f.isHost }));
    $('#menu-title').textContent = t('welcomeBack', { name: firstName(f.name) });
    $('#menu-where').textContent = f.isHost ? t('youAreHost') : t('youAreIn', { box: BOX_EMOJI[f.box] + ' ' + t('box.' + f.box) });
    $('#menu-move').hidden = f.isHost;
    $('#menu-options').hidden = f.isHost;
  }

  /* --- Editor --- */

  const TABS = [
    { id: 'hair', groups: [{ field: 'hair', kind: 'thumb' }, { field: 'hairColor', kind: 'swatch', colors: Av.HAIR_COLORS }] },
    { id: 'face', groups: [
      { field: 'eyes', kind: 'thumb', crop: Av.FACE_CROP },
      { field: 'mouth', kind: 'thumb', crop: Av.FACE_CROP },
      { field: 'beard', kind: 'thumb', crop: Av.BEARD_CROP }
    ] },
    { id: 'skin', groups: [{ field: 'skin', kind: 'swatch', colors: Av.SKINS }] },
    { id: 'extras', groups: [{ field: 'acc', kind: 'thumb' }] },
    { id: 'colors', groups: [{ field: 'top', kind: 'swatch', colors: Av.TOPS }, { field: 'bg', kind: 'swatch', colors: Av.BGS }] }
  ];
  const VALUES = { hair: Av.HAIRS, eyes: Av.EYES, mouth: Av.MOUTHS, acc: Av.ACCS, beard: Av.BEARDS };

  function renderEditor() {
    const f = state.flow;
    if (!f) return;
    const first = firstName(f.name);
    $('#editor-title').textContent = f.exists ? t('editorTitle') : t('hello', { name: first });
    const intro = $('#editor-intro');
    intro.textContent = f.isHost ? t('helloHost') : f.walkIn ? t('helloWalkIn') : t('helloNew');
    intro.hidden = f.exists;
    const notYou = $('#editor-notyou');
    notYou.textContent = t('notYou', { name: first });
    notYou.hidden = f.exists || f.walkIn;
    renderPreview();
    renderTabs();
    renderTabPanel();
  }

  function renderPreview() {
    const f = state.flow;
    $('#editor-avatar').replaceChildren(avatarEl(f.avatar, { cap: f.isHost }));
    if (f.isHost) renderHost();
  }

  function renderTabs() {
    $('#editor-tabs').replaceChildren(...TABS.map(tab => h('button', {
      type: 'button', class: 'tab', role: 'tab', id: 'tab-' + tab.id,
      'aria-selected': String(tab.id === state.editorTab), 'aria-controls': 'editor-options',
      tabindex: tab.id === state.editorTab ? '0' : '-1',
      text: t('tab.' + tab.id),
      onclick: () => selectTab(tab.id),
      onkeydown: e => {
        const i = TABS.findIndex(x => x.id === state.editorTab);
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length].id;
          selectTab(next);
          $('#tab-' + next).focus();
        }
      }
    })));
  }

  function selectTab(id) {
    state.editorTab = id;
    renderTabs();
    renderTabPanel();
  }

  function renderTabPanel() {
    const f = state.flow;
    const tab = TABS.find(x => x.id === state.editorTab) || TABS[0];
    const panel = $('#editor-options');
    panel.setAttribute('aria-labelledby', 'tab-' + tab.id);
    panel.replaceChildren(...tab.groups.map(g => {
      const isSwatch = g.kind === 'swatch';
      const values = isSwatch ? g.colors.map((c, i) => i) : VALUES[g.field];
      const grid = h('div', { class: 'opt-grid' + (isSwatch ? ' swatches' : ''), role: 'group', 'aria-label': t('field.' + g.field) });
      values.forEach((val, i) => {
        const label = isSwatch ? t('colorN', { n: i + 1 }) : t(g.field + '.' + val);
        const btn = h('button', {
          type: 'button', class: isSwatch ? 'swatch' : 'opt',
          'aria-pressed': String(f.avatar[g.field] === val), 'aria-label': label, title: label,
          dataset: { field: g.field, index: String(i) },
          onclick: () => setField(g.field, val)
        });
        if (isSwatch) btn.style.background = g.colors[i];
        else btn.append(avatarEl(Object.assign({}, f.avatar, { [g.field]: val }), { crop: g.crop }));
        grid.append(btn);
      });
      return h('div', { class: 'opt-group' }, h('h3', { text: t('field.' + g.field) }), grid);
    }));
  }

  function setField(field, val) {
    const active = document.activeElement;
    const focusKey = active && active.dataset ? active.dataset.field + ':' + active.dataset.index : null;
    state.flow.avatar[field] = val;
    renderPreview();
    renderTabPanel();
    if (focusKey) {
      const [fld, idx] = focusKey.split(':');
      const again = $(`#editor-options [data-field="${fld}"][data-index="${idx}"]`);
      if (again) again.focus({ preventScroll: true });
    }
  }

  function shuffle() {
    state.flow.avatar = Av.random();
    renderPreview();
    renderTabPanel();
    const p = $('#editor-avatar');
    p.classList.remove('spin');
    void p.offsetWidth;
    if (!motion.matches) p.classList.add('spin');
  }

  /* --- Placement --- */

  function renderPlace() {
    const f = state.flow;
    if (!f) return;
    $('#drag-token').replaceChildren(avatarEl(f.avatar));
    $$('.place-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.box === f.box)));
    state.placing = false;
  }

  function chooseBox(box) {
    const f = state.flow;
    if (!f || document.body.dataset.step !== 'place' || state.placing || !BOXES.includes(box)) return;
    state.placing = true;
    f.box = box;
    state.pending = { box, avatar: Object.assign({}, f.avatar) };
    $$('.place-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.box === box)));
    renderBoard();
    bump($('#count-' + box));
    setTimeout(() => { state.placing = false; nextStep(); }, motion.matches ? 0 : 650);
  }

  /* --- Options --- */

  function renderOptions() {
    const f = state.flow;
    if (!f) return;
    $('#opt-showname').checked = f.showName;
    updateShowNameHint();
    $('#food-wrap').hidden = f.box !== 'inperson';
    $('#opt-food').value = f.foodNotes;
    $('#food-hint').textContent = t('foodHint');
  }

  function updateShowNameHint() {
    const f = state.flow;
    const label = f.publicId ? mysteryLabel(f.publicId) : I18N.list('mystery')[0];
    $('#showname-hint').textContent = f.showName ? t('showNameOn') : t('showNameOff', { label });
  }

  /* --- Emoji codes (lock and unlock share the grid) --- */

  function renderCodeGrid(gridSel, slotsSel, onPick) {
    const slots = $(slotsSel);
    slots.replaceChildren(...[0, 1].map(i => {
      const v = state.picks[i];
      return h('span', {
        class: 'slot' + (v != null ? ' filled' : ''),
        'aria-label': t('slot', { n: i + 1 }) + ': ' + (v != null ? EMOJIS[v] : t('emptySlot'))
      }, v != null ? EMOJIS[v] : '?');
    }));
    const grid = $(gridSel);
    if (!grid.children.length) {
      grid.replaceChildren(...EMOJIS.map((em, i) => h('button', {
        type: 'button', class: 'emoji-btn', 'aria-label': em, text: em, onclick: () => onPick(i)
      })));
    }
    $$('.emoji-btn', grid).forEach(b => { b.disabled = state.picks.length >= 2; });
  }

  function renderLock() {
    const f = state.flow;
    if (!f) return;
    $('#lock-title').textContent = f.exists ? t('lockNewTitle') : t('lockTitle');
    renderCodeGrid('#lock-grid', '#lock-slots', i => {
      if (state.picks.length >= 2) return;
      state.picks.push(i);
      renderLock();
    });
    let clear = $('#lock-clear');
    if (!clear) {
      clear = h('button', { type: 'button', class: 'btn btn-link small', id: 'lock-clear', onclick: () => { state.picks = []; renderLock(); } });
      $('#lock-slots').after(clear);
    }
    clear.textContent = t('clear');
    clear.hidden = !state.picks.length;
    $('#lock-save').disabled = state.picks.length < 2;
  }

  function renderUnlock() {
    renderCodeGrid('#unlock-grid', '#unlock-slots', i => {
      if (state.picks.length >= 2) return;
      state.picks.push(i);
      $('#unlock-error').textContent = '';
      renderUnlock();
      if (state.picks.length === 2) submitUnlock();
    });
    $('#unlock-forgot').textContent = t('forgot');
  }

  async function submitUnlock() {
    const c = state.unlockCand;
    if (!c) return;
    await busy(null, null, async () => {
      const r = await Api.unlock({ key: c.key, code: state.picks.join('-') });
      if (r.ok) { loadExisting(r); return; }
      state.picks = [];
      renderUnlock();
      const grid = $('#unlock-grid');
      grid.classList.remove('shake');
      void grid.offsetWidth;
      if (!motion.matches) grid.classList.add('shake');
      if (r.error === 'bad_code') $('#unlock-error').textContent = t('badCode', { n: r.triesLeft });
      else if (r.error === 'too_many_tries') $('#unlock-error').textContent = t('tooMany');
      else showError(errText(r.error));
    });
    if (state.picks.length >= 2) { state.picks = []; renderUnlock(); }
  }

  /* --- Save --- */

  async function save() {
    const f = state.flow;
    if (!f) return;
    const btn = $(`.step[data-step="${f.steps[f.stepIndex]}"] [data-action="next"]`);
    await busy(btn, 'saving', async () => {
      const payload = {
        key: f.key,
        name: f.key === 'new' ? f.name : undefined,
        avatar: f.avatar,
        box: f.box,
        showName: f.showName,
        foodNotes: f.box === 'inperson' ? f.foodNotes : '',
        token: f.token || undefined,
        newCode: state.picks.length === 2 ? state.picks.join('-') : undefined
      };
      const r = await Api.save(payload);
      if (!r.ok) {
        if (r.error === 'need_new_code') {
          f.needsNewLock = true;
          f.steps = f.steps.filter(s => s !== 'lock').concat('lock');
          f.stepIndex = f.steps.length - 1;
          state.picks = [];
          showStep('lock');
          return;
        }
        if (r.error === 'locked') {
          Device.set(f.key, { token: null });
          state.unlockCand = { key: f.key, name: f.name, rsvpd: true };
          state.picks = [];
          showStep('unlock');
          showError(t('err.locked'));
          return;
        }
        if (r.error === 'not_found') { Device.forget(f.key); restart(); }
        showError(errText(r.error));
        return;
      }
      if (r.token) f.token = r.token;
      if (f.key !== r.key) Device.forget(f.key);
      f.key = r.key;
      f.exists = true;
      f.walkIn = f.walkIn || r.key.startsWith('r:');
      f.needsNewLock = false;
      f.publicId = r.publicId;
      f.box = r.box;
      f.snapshot = null;
      state.picks = [];
      state.me = r.publicId;
      if (f.token) Device.set(r.key, { token: f.token, name: f.name, publicId: r.publicId, avatar: f.avatar });
      await refreshBoard();
      state.pending = null;
      renderBoard();
      showStep('done');
      celebrate();
    });
  }

  /* --- Celebration --- */

  function renderDone() {
    const f = state.flow;
    if (!f) return;
    const box = f.isHost ? 'host' : f.box;
    $('#done-avatar').replaceChildren(avatarEl(f.avatar, { cap: f.isHost }));
    $('#done-title').textContent = t('done.' + box);
    $('#done-text').textContent = t('doneText.' + box);
  }

  function celebrate() {
    confetti();
    const f = state.flow;
    const target = f && f.isHost ? $('#host-slot') : $(`.tok[data-id="${CSS.escape(state.me || '')}"]`);
    if (!target) return;
    target.closest('.box') && bump($('#count-' + f.box));
    if (!motion.matches) {
      target.classList.remove('celebrate');
      void target.offsetWidth;
      target.classList.add('celebrate');
      setTimeout(() => target.classList.remove('celebrate'), 2200);
    }
    const r = target.getBoundingClientRect();
    const sheetTop = narrow.matches ? $('#panel').getBoundingClientRect().top : window.innerHeight;
    if (r.top < 0 || r.bottom > sheetTop) {
      const y = window.scrollY + r.top - Math.max(16, (sheetTop - r.height) / 2);
      window.scrollTo({ top: y, behavior: motion.matches ? 'auto' : 'smooth' });
    }
  }

  /* ---------------------------------------------------------------
   * 6. Drag & drop (pointer events: mouse, touch and pen)
   * ------------------------------------------------------------- */

  function boxAt(x, y) {
    if (narrow.matches) {
      const pr = $('#panel').getBoundingClientRect();
      if (y >= pr.top && x >= pr.left && x <= pr.right) return null; // under the bottom sheet
    }
    for (const el of $$('.scene .box[data-box]')) {
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return el.dataset.box;
    }
    return null;
  }

  function setupDrag() {
    const src = $('#drag-token');
    let drag = null;

    src.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      const r = src.getBoundingClientRect();
      const ghost = src.cloneNode(true);
      ghost.removeAttribute('id');
      ghost.className = 'drag-ghost';
      ghost.style.width = r.width + 'px';
      ghost.style.height = r.height + 'px';
      document.body.append(ghost);
      drag = { id: e.pointerId, ghost, dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY, over: null, raf: 0 };
      try { src.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      document.body.classList.add('is-dragging');
      src.classList.add('lifted');
      position();
      drag.raf = requestAnimationFrame(autoScroll);
    });

    src.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.x = e.clientX;
      drag.y = e.clientY;
      position();
    });
    src.addEventListener('pointerup', e => end(e, true));
    src.addEventListener('pointercancel', e => end(e, false));

    function position() {
      drag.ghost.style.transform = `translate(${drag.x - drag.dx}px, ${drag.y - drag.dy}px)`;
      const box = boxAt(drag.x, drag.y);
      if (box !== drag.over) {
        drag.over = box;
        $$('.scene .box').forEach(b => b.classList.toggle('drop-hover', b.dataset.box === box));
      }
    }

    function autoScroll() {
      if (!drag) return;
      const edge = 70;
      const bottom = narrow.matches ? $('#panel').getBoundingClientRect().top : window.innerHeight;
      let dy = 0;
      if (drag.y < edge) dy = -Math.ceil((edge - drag.y) / 6);
      else if (drag.y > bottom - edge && drag.y < bottom) dy = Math.ceil((drag.y - (bottom - edge)) / 6);
      if (dy) { window.scrollBy(0, dy); position(); }
      drag.raf = requestAnimationFrame(autoScroll);
    }

    function end(e, drop) {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      cancelAnimationFrame(d.raf);
      document.body.classList.remove('is-dragging');
      src.classList.remove('lifted');
      $$('.scene .box').forEach(b => b.classList.remove('drop-hover'));
      const box = drop ? boxAt(d.x, d.y) : null;
      if (box) {
        d.ghost.remove();
        chooseBox(box);
        return;
      }
      const home = src.getBoundingClientRect();
      d.ghost.classList.add('returning');
      d.ghost.style.transform = `translate(${home.left}px, ${home.top}px)`;
      setTimeout(() => d.ghost.remove(), motion.matches ? 0 : 300);
    }
  }

  /* ---------------------------------------------------------------
   * 7. Countdown, confetti, language
   * ------------------------------------------------------------- */

  function renderWhen() {
    const start = new Date(CFG.eventStart);
    const end = new Date(CFG.eventEnd);
    if (isNaN(start)) return;
    const tz = CFG.timeZone || 'Europe/Madrid';
    const date = new Intl.DateTimeFormat(I18N.locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz }).format(start);
    const time = d => new Intl.DateTimeFormat(I18N.locale, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(d);
    $('#when').textContent = t('when', { date, start: time(start), end: isNaN(end) ? '' : time(end) });
  }

  function tickCountdown() {
    const now = Date.now();
    const start = Date.parse(CFG.eventStart);
    const end = Date.parse(CFG.eventEnd) || start + 2 * 3600 * 1000;
    const box = $('#countdown');
    const caption = $('#cd-caption');
    let mode = 'before';
    if (now >= end) mode = 'done';
    else if (now >= start) mode = 'live';
    if (box.dataset.mode !== mode) box.dataset.mode = mode;
    $('#cd-units').hidden = mode !== 'before';
    if (mode !== 'before') {
      caption.textContent = t(mode === 'live' ? 'cd.live' : 'cd.done');
      return;
    }
    let s = Math.max(0, Math.floor((start - now) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const hr = Math.floor(s / 3600); s -= hr * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    const pad = n => String(n).padStart(2, '0');
    $('#cd-d').textContent = String(d);
    $('#cd-h').textContent = pad(hr);
    $('#cd-m').textContent = pad(m);
    $('#cd-s').textContent = pad(s);
    $('#cd-dl').textContent = t(d === 1 ? 'cd.day' : 'cd.days');
    $('#cd-hl').textContent = t(hr === 1 ? 'cd.hour' : 'cd.hours');
    $('#cd-ml').textContent = t('cd.mins');
    $('#cd-sl').textContent = t('cd.secs');
    caption.textContent = t('cd.until');
  }

  function confetti() {
    if (motion.matches) return;
    const canvas = $('#confetti');
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.hidden = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ['#FF3D8B', '#FFD23F', '#19C3BD', '#FF8A3D', '#7C5CFF', '#FFFFFF'];
    const parts = [];
    [[0.2, -1], [0.8, 1], [0.5, 0]].forEach(([fx, dir]) => {
      for (let i = 0; i < 70; i++) {
        parts.push({
          x: W * fx, y: H * 0.45,
          vx: (Math.random() - 0.5) * 12 + dir * 3, vy: -Math.random() * 15 - 5,
          w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
          r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.35,
          c: colors[Math.floor(Math.random() * colors.length)], round: Math.random() < 0.3
        });
      }
    });
    const startT = performance.now();
    const DURATION = 3200;
    (function frame(now) {
      const el = now - startT;
      ctx.clearRect(0, 0, W, H);
      parts.forEach(p => {
        p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - el / DURATION);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (el < DURATION) requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, W, H); canvas.hidden = true; }
    })(startT);
  }

  function buildBunting() {
    const svg = $('#bunting');
    const NS = 'http://www.w3.org/2000/svg';
    const colors = ['#FF3D8B', '#FFD23F', '#19C3BD', '#FF8A3D', '#7C5CFF'];
    const yAt = x => 6 + 30 * (x / 1200) * (1 - x / 1200) * 4 * 0.5;
    const line = document.createElementNS(NS, 'path');
    line.setAttribute('d', 'M0 6 Q600 36 1200 6');
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke', '#2B1E3F');
    line.setAttribute('stroke-width', '2');
    svg.append(line);
    for (let i = 0, x = 20; x < 1200; i++, x += 40) {
      const y = yAt(x);
      const tri = document.createElementNS(NS, 'path');
      tri.setAttribute('d', `M${x - 14} ${y.toFixed(1)} L${x + 14} ${y.toFixed(1)} L${x} ${(y + 26).toFixed(1)} Z`);
      tri.setAttribute('fill', colors[i % colors.length]);
      svg.append(tri);
    }
  }

  function applyLanguage() {
    I18N.apply();
    $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === I18N.lang)));
    renderWhen();
    tickCountdown();
    if (IS_MOCK) renderMockBanner();
    // Re-render what's on screen in the new language (keeping state).
    $$('.crowd').forEach(c => { c.replaceChildren(); delete c.dataset.painted; });
    $('#host-slot').dataset.sig = '';
    renderBoard();
    const step = document.body.dataset.step;
    (RENDER[step] || (() => {}))();
    updateNextLabels();
  }

  function renderMockBanner() {
    $('#mock-banner').hidden = false;
    const info = Api.info || {};
    $('#mock-text').textContent = info.source === 'csv'
      ? t('mock.textCsv', { n: info.count, host: CFG.hostName || 'Your Name' })
      : t('mock.text', { names: '"Ana", "Nuri", "Pua" (typo), "Pau Prova", "Sammy"', host: CFG.hostName || 'Your Name' });
  }

  /* ---------------------------------------------------------------
   * 8. Start
   * ------------------------------------------------------------- */

  function bindEvents() {
    $('#name-form').addEventListener('submit', onNameSubmit);
    $('#pick-new').addEventListener('click', joinAsGuest);
    $('#join-guest').addEventListener('click', joinAsGuest);
    $('#shuffle').addEventListener('click', shuffle);
    $('#menu-restyle').addEventListener('click', () => editFlow(['editor']));
    $('#menu-move').addEventListener('click', () => editFlow(['place', 'options']));
    $('#menu-options').addEventListener('click', () => editFlow(['options']));
    $('#menu-bye').addEventListener('click', restart);
    $('#change').addEventListener('click', () => showStep('menu'));
    $$('[data-action="restart"]').forEach(b => b.addEventListener('click', restart));
    $$('[data-action="back"]').forEach(b => b.addEventListener('click', prevStep));
    $$('[data-action="next"]').forEach(b => b.addEventListener('click', nextStep));
    $$('.place-btn').forEach(b => b.addEventListener('click', () => chooseBox(b.dataset.box)));
    $$('.scene .box[data-box]').forEach(b => b.addEventListener('click', () => {
      if (document.body.dataset.step === 'place') chooseBox(b.dataset.box);
    }));
    $('#opt-showname').addEventListener('change', e => { state.flow.showName = e.target.checked; updateShowNameHint(); });
    $('#opt-food').addEventListener('input', e => { state.flow.foodNotes = e.target.value; });
    $$('.lang button').forEach(b => b.addEventListener('click', () => I18N.setLang(b.dataset.lang)));
    window.addEventListener('langchange', applyLanguage);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshBoard(); });

    if (IS_MOCK) {
      $('#mock-new-device').addEventListener('click', () => {
        Device.clear();
        state.me = null;
        restart();
      });
      $('#mock-reset').addEventListener('click', () => {
        if (!window.confirm(t('mock.resetConfirm'))) return;
        Api.reset();
        window.location.reload();
      });
    }
  }

  async function init() {
    I18N.setDefaults({ host: firstName(hostName()) });
    buildBunting();
    bindEvents();
    setupDrag();
    applyLanguage();
    const remembered = Device.list().filter(d => d.token && d.publicId);
    if (remembered.length) state.me = remembered[remembered.length - 1].publicId;
    showStep('name', { focus: false, scroll: false });
    setInterval(tickCountdown, 1000);

    await refreshBoard();
    renderNameStep();
    if (IS_MOCK) renderMockBanner();
    setInterval(() => { if (!document.hidden) refreshBoard(); }, REFRESH_MS);

    // Mock only: ?fill=40 adds fake guests to see a full room.
    const fill = Number(new URLSearchParams(window.location.search).get('fill'));
    if (IS_MOCK && fill > 0 && state.board && state.board.guests.length < fill) {
      await Api.fill(Math.min(200, fill - state.board.guests.length));
      await refreshBoard();
    }
  }

  init();
})();
