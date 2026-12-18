/* ============================================================
   Avatars: little SVG people drawn in code.
   The same seed (a name) always gives the same avatar.
   If you change these lists, update AVATAR_SPEC in apps-script/Code.gs too.
   ============================================================ */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var INK = '#2B1E3F';
  var MOUTH_DARK = '#5B1F33';

  var SKINS = ['#FDE3D0', '#F6CBA6', '#E3A878', '#C68456', '#8E5634', '#5E3620'];
  // black, dark brown, brown, light brown, auburn, blonde, grey, pink, turquoise
  var HAIR_COLORS = ['#22160F', '#4A2A18', '#7A4A28', '#A87B4F', '#B5562E', '#E9C46A', '#B8B2C4', '#FF4FA3', '#19C3BD'];
  var TOPS = ['#FF3D8B', '#FFD23F', '#19C3BD', '#FF8A3D', '#7C5CFF', '#3BB273', '#2B1E3F', '#FFFFFF'];
  var BGS = ['#FFD1E4', '#FFF1B8', '#C8F4F1', '#FFE0C8', '#E4DBFF', '#D3F2DD', '#FFE3F6', '#DFF1FF'];
  var HAIRS = ['none', 'short', 'spiky', 'curly', 'bob', 'long', 'longcurly', 'afro', 'bun', 'ponytail', 'braids'];
  var EYES = ['dots', 'happy', 'wink', 'sparkle', 'sleepy'];
  var MOUTHS = ['smile', 'grin', 'oh', 'smirk', 'tongue'];
  var ACCS = ['none', 'glasses', 'sunglasses', 'partyhat', 'beanie', 'flower', 'headphones'];
  var BEARDS = ['none', 'stubble', 'beard', 'moustache', 'goatee']; // facial hair, drawn in the hair colour
  var FACE_CROP = '34 40 52 42';  // viewBox that zooms in on eyes + mouth (editor thumbnails)
  var BEARD_CROP = '30 42 60 54'; // eyes down to the chin

  var DEFAULT = { skin: 1, hair: 'short', hairColor: 1, eyes: 'dots', mouth: 'smile', acc: 'none', top: 0, bg: 1, beard: 'none' };

  /* ---------- seeded randomness ---------- */

  function hashString(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function normSeed(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  /** Avatar config generated from any text (e.g. a name). Same text → same avatar. */
  function fromSeed(seed) {
    var rand = mulberry32(hashString(normSeed(seed)));
    var idx = function (n) { return Math.floor(rand() * n); };
    var pick = function (arr) { return arr[idx(arr.length)]; };
    return {
      skin: idx(SKINS.length),
      hair: rand() < 0.05 ? 'none' : pick(HAIRS.slice(1)),
      hairColor: rand() < 0.85 ? idx(7) : 7 + idx(2),
      eyes: pick(EYES),
      mouth: pick(['smile', 'grin', 'smile', 'smirk', 'tongue', 'oh']),
      acc: rand() < 0.45 ? 'none' : pick(ACCS.slice(1)),
      top: idx(TOPS.length),
      bg: idx(BGS.length),
      beard: rand() < 0.15 ? pick(BEARDS.slice(1)) : 'none'
    };
  }

  function random() { return fromSeed(Math.random().toString(36) + Date.now()); }

  /** Returns a clean copy if every field is a known value, otherwise null. */
  function sanitize(c) {
    if (!c || typeof c !== 'object') return null;
    var ok = function (n, max) { return typeof n === 'number' && n >= 0 && n < max && Math.floor(n) === n; };
    if (!ok(c.skin, SKINS.length) || !ok(c.hairColor, HAIR_COLORS.length) || !ok(c.top, TOPS.length) || !ok(c.bg, BGS.length)) return null;
    if (HAIRS.indexOf(c.hair) === -1 || EYES.indexOf(c.eyes) === -1 || MOUTHS.indexOf(c.mouth) === -1 || ACCS.indexOf(c.acc) === -1) return null;
    var beard = c.beard === undefined ? 'none' : c.beard; // older avatars have no beard field
    if (BEARDS.indexOf(beard) === -1) return null;
    return { skin: c.skin, hair: c.hair, hairColor: c.hairColor, eyes: c.eyes, mouth: c.mouth, acc: c.acc, top: c.top, bg: c.bg, beard: beard };
  }

  /* ---------- drawing helpers ---------- */

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function path(g, d, fill, extra) {
    var a = { d: d, fill: fill };
    if (extra) for (var k in extra) a[k] = extra[k];
    return el('path', a, g);
  }
  function circle(g, cx, cy, r, fill, extra) {
    var a = { cx: cx, cy: cy, r: r, fill: fill };
    if (extra) for (var k in extra) a[k] = extra[k];
    return el('circle', a, g);
  }
  function stroke(g, d, color, width) {
    return el('path', { d: d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  }
  function curls(g, list, fill, outline) {
    list.forEach(function (c) { circle(g, c[0], c[1], c[2], fill, outline ? { stroke: outline, 'stroke-width': 1.2 } : null); });
  }

  /** Darken (amt < 0) or lighten (amt > 0) a #rrggbb colour. */
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var target = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((target - r) * p + r); g = Math.round((target - g) * p + g); b = Math.round((target - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  /* ---------- hair ---------- */

  var SHORT_FRONT = 'M37 56 C34 36 45 27 60 27 C75 27 86 36 83 56 C81 47 77 42 72 40 C64 45 52 45 46 41 C42 44 38 49 37 56 Z';
  var LONGCURLY_BACK = [[29, 44, 9], [25, 58, 9.5], [25, 72, 9.5], [26, 86, 9.5], [29, 99, 9.5], [91, 44, 9], [95, 58, 9.5], [95, 72, 9.5],
    [94, 86, 9.5], [91, 99, 9.5], [38, 30, 10], [49, 23, 10], [60, 21, 10], [71, 23, 10], [82, 30, 10]];
  var LONGCURLY_FRONT = [[40, 39, 8], [48, 32, 8.5], [57, 29, 8.5], [66, 30, 8.5], [74, 34, 8], [81, 41, 7], [38, 48, 6]];
  var LONGCURLY_LOCKS = [[35, 63, 6], [33, 75, 7], [32, 87, 7.5], [32, 99, 8], [85, 63, 6], [87, 75, 7], [88, 87, 7.5], [88, 99, 8]];
  var AFRO_FRONT = [[42, 39, 7], [50, 34, 7.5], [60, 32, 7.5], [70, 34, 7.5], [78, 39, 7]];
  var CURLY_FRONT = [[38, 49, 6], [39, 40, 7], [45, 32, 7.5], [53, 27.5, 7.5], [61, 26, 7.5], [69, 27.5, 7.5], [76, 32, 7.5],
    [81, 40, 7], [82, 49, 6], [48, 39, 5.5], [56, 37, 5.5], [64, 37, 5.5], [72, 39, 5.5]];

  /** A column of braid beads from y0 down to y1. */
  function braid(g, x, y0, y1, c, dark) {
    for (var y = y0; y <= y1; y += 6) {
      el('ellipse', { cx: x, cy: y, rx: 3.8, ry: 3.6, fill: c, stroke: dark, 'stroke-width': 1.1 }, g);
    }
  }

  function hairBack(g, style, c, dark) {
    switch (style) {
      case 'braids':
        path(g, 'M31 100 C24 70 27 28 60 26 C93 28 96 70 89 100 Z', dark);
        braid(g, 29, 52, 106, dark, '#00000033');
        braid(g, 91, 52, 106, dark, '#00000033');
        break;
      case 'bob':
        path(g, 'M33 84 C26 60 30 27 60 26 C90 27 94 60 87 84 C80 86 76 84 74 80 L46 80 C44 84 40 86 33 84 Z', dark);
        break;
      case 'long':
        path(g, 'M31 100 C24 70 27 28 60 26 C93 28 96 70 89 100 Z', dark);
        break;
      case 'longcurly':
        path(g, 'M28 104 C18 76 22 28 60 24 C98 28 102 76 92 104 Z', dark);
        curls(g, LONGCURLY_BACK, dark);
        break;
      case 'afro':
        circle(g, 60, 49, 35, dark);
        for (var i = 0; i < 14; i++) {
          var a = (i / 14) * Math.PI * 2;
          circle(g, +(60 + 34 * Math.cos(a)).toFixed(1), +(49 + 34 * Math.sin(a)).toFixed(1), 10, dark);
        }
        break;
      case 'bun':
        circle(g, 60, 21, 11, c);
        el('ellipse', { cx: 60, cy: 30, rx: 8, ry: 2.6, fill: dark }, g);
        break;
      case 'ponytail':
        path(g, 'M78 36 C96 34 104 56 98 82 C96 92 90 96 88 90 C92 74 90 56 80 46 Z', c);
        circle(g, 81, 39, 3.6, '#FF3D8B');
        break;
    }
  }

  function hairFront(g, style, c, dark) {
    switch (style) {
      case 'none':
        el('ellipse', { cx: 51, cy: 38, rx: 7, ry: 3.2, fill: '#fff', opacity: 0.3 }, g);
        break;
      case 'short':
      case 'bun':
        path(g, SHORT_FRONT, c);
        break;
      case 'spiky':
        path(g, 'M37 56 C36 47 36 41 38 36 L35 26 L44 30 L46 18 L54 27 L60 14 L65 26 L73 17 L75 29 L85 25 L82 36 C84 41 85 48 83 56 C81 47 77 42 72 41 C64 45 52 45 46 41 C42 44 38 49 37 56 Z', c);
        break;
      case 'bob':
        path(g, 'M35 74 C29 44 40 26 60 26 C80 26 91 44 85 74 L82 74 C83 60 81 50 77 44 C68 47 50 47 42 41 C39 50 38 62 38 74 Z', c);
        break;
      case 'long':
        path(g, 'M36 62 C33 38 44 26 60 26 C78 26 88 38 84 62 C82 50 79 44 73 39 C66 45 52 47 41 47 C39 52 37 57 36 62 Z', c);
        path(g, 'M38 48 C33 66 34 88 28 104 C36 108 44 102 45 94 C42 80 41 64 42 50 Z', c);
        path(g, 'M82 48 C87 66 86 88 92 104 C84 108 76 102 75 94 C78 80 79 64 78 50 Z', c);
        break;
      case 'longcurly':
        curls(g, LONGCURLY_LOCKS, c, dark);
        curls(g, LONGCURLY_FRONT, c, dark);
        break;
      case 'afro':
        curls(g, AFRO_FRONT, c, dark);
        break;
      case 'curly':
        path(g, 'M37 54 C35 36 45 28 60 28 C75 28 85 36 83 54 C80 45 72 41 60 41 C48 41 40 45 37 54 Z', c);
        curls(g, CURLY_FRONT, c, dark);
        break;
      case 'braids':
        path(g, 'M36 60 C33 37 44 26 60 26 C76 26 87 37 84 60 C81 47 72 40 60 40 C48 40 39 47 36 60 Z', c);
        stroke(g, 'M60 27.5 L60 39', dark, 1.4);
        braid(g, 37, 58, 104, c, dark);
        braid(g, 31.5, 64, 104, c, dark);
        braid(g, 83, 58, 104, c, dark);
        braid(g, 88.5, 64, 104, c, dark);
        break;
      case 'ponytail':
        path(g, 'M37 56 C34 36 45 27 60 27 C75 27 86 36 83 56 C80 45 72 39 62 39 C52 39 43 44 37 56 Z', c);
        break;
    }
  }

  /* ---------- face ---------- */

  function eyes(g, kind) {
    var L = 51, R = 69, Y = 58;
    function dot(x) {
      el('ellipse', { cx: x, cy: Y, rx: 3.2, ry: 3.8, fill: INK }, g);
      circle(g, x + 1.1, Y - 1.3, 1.1, '#fff');
    }
    function arcUp(x) { stroke(g, 'M' + (x - 4.5) + ' ' + (Y + 1.5) + ' Q' + x + ' ' + (Y - 4.5) + ' ' + (x + 4.5) + ' ' + (Y + 1.5), INK, 2.8); }
    function arcDown(x) { stroke(g, 'M' + (x - 4.5) + ' ' + Y + ' Q' + x + ' ' + (Y + 4) + ' ' + (x + 4.5) + ' ' + Y, INK, 2.8); }
    function big(x) {
      circle(g, x, Y, 5, INK);
      circle(g, x + 1.7, Y - 1.8, 1.8, '#fff');
      circle(g, x - 1.6, Y + 1.7, 0.9, '#fff');
    }
    switch (kind) {
      case 'happy': arcUp(L); arcUp(R); break;
      case 'wink': dot(L); arcUp(R); break;
      case 'sparkle': big(L); big(R); break;
      case 'sleepy': arcDown(L); arcDown(R); break;
      default: dot(L); dot(R);
    }
  }

  function mouth(g, kind) {
    switch (kind) {
      case 'grin':
        path(g, 'M52 69 Q60 80 68 69 Z', MOUTH_DARK, { 'stroke-linejoin': 'round' });
        path(g, 'M53.5 69.6 L66.5 69.6 Q66 72.2 60 72.4 Q54 72.2 53.5 69.6 Z', '#fff');
        break;
      case 'oh':
        el('ellipse', { cx: 60, cy: 72, rx: 3.6, ry: 4.4, fill: MOUTH_DARK }, g);
        break;
      case 'smirk':
        stroke(g, 'M54 72 Q61 74 67 68.5', INK, 2.8);
        break;
      case 'tongue':
        path(g, 'M52 69 Q60 79 68 69 Z', MOUTH_DARK);
        el('ellipse', { cx: 61, cy: 74.5, rx: 4, ry: 3.2, fill: '#FF6F91' }, g);
        break;
      default:
        stroke(g, 'M53 70 Q60 76.5 67 70', INK, 2.8);
    }
  }

  /* ---------- facial hair ---------- */

  /** Drawn before the mouth. A full beard gets a skin-coloured patch so the mouth stays visible. */
  function beardBelowMouth(g, kind, c, skin) {
    switch (kind) {
      case 'stubble':
        path(g, 'M37 60 C38 77 48 85 60 85 C72 85 82 77 83 60 C80 67 74 69 68 68 C64 67 56 67 52 68 C46 69 40 67 37 60 Z', c, { opacity: 0.32 });
        break;
      case 'beard':
        path(g, 'M36 56 C35 80 46 92 60 92 C74 92 85 80 84 56 C81 65 75 68 68 67 C64 66.5 56 66.5 52 67 C45 68 39 65 36 56 Z', c);
        el('ellipse', { cx: 60, cy: 72, rx: 9.5, ry: 5.8, fill: skin }, g);
        break;
      case 'goatee':
        path(g, 'M52 78 Q60 91 68 78 Q60 82 52 78 Z', c);
        break;
    }
  }

  /** Drawn after the mouth: the moustache sits on the upper lip. */
  function beardAboveMouth(g, kind, c) {
    if (kind === 'beard' || kind === 'moustache' || kind === 'goatee') {
      path(g, 'M49.5 68 Q54.5 63.5 60 66.2 Q65.5 63.5 70.5 68 Q65.5 70.2 60 68.6 Q54.5 70.2 49.5 68 Z', c);
    }
  }

  /* ---------- accessories ---------- */

  function accessory(g, kind, withCap) {
    switch (kind) {
      case 'glasses': // full-frame
        el('rect', { x: 42.5, y: 51, width: 16.5, height: 14, rx: 5, fill: '#fff', 'fill-opacity': 0.25, stroke: INK, 'stroke-width': 2.6 }, g);
        el('rect', { x: 61, y: 51, width: 16.5, height: 14, rx: 5, fill: '#fff', 'fill-opacity': 0.25, stroke: INK, 'stroke-width': 2.6 }, g);
        stroke(g, 'M59 57 Q60 55.5 61 57', INK, 2.4);
        stroke(g, 'M42.5 56 L37 54.5', INK, 2.4);
        stroke(g, 'M77.5 56 L83 54.5', INK, 2.4);
        break;
      case 'sunglasses':
        el('rect', { x: 42, y: 52, width: 17, height: 12, rx: 5, fill: '#1B1530' }, g);
        el('rect', { x: 61, y: 52, width: 17, height: 12, rx: 5, fill: '#1B1530' }, g);
        stroke(g, 'M58 56 Q60 54 62 56', '#1B1530', 2.6);
        stroke(g, 'M42 56 L37 54.5', '#1B1530', 2.4);
        stroke(g, 'M78 56 L83 54.5', '#1B1530', 2.4);
        stroke(g, 'M45.5 55 L49.5 55', '#fff', 1.6);
        stroke(g, 'M64.5 55 L68.5 55', '#fff', 1.6);
        break;
      case 'partyhat':
        if (withCap) break;
        path(g, 'M45 31 L58 3 L73 29 Z', '#FFD23F', { stroke: INK, 'stroke-width': 1.6, 'stroke-linejoin': 'round' });
        circle(g, 55, 22, 2.2, '#FF3D8B');
        circle(g, 63, 24, 2.2, '#19C3BD');
        circle(g, 59, 13, 1.8, '#FF3D8B');
        stroke(g, 'M45 31 Q59 35 73 29', '#fff', 3);
        circle(g, 58, 4, 4.5, '#FF3D8B');
        break;
      case 'beanie':
        if (withCap) break;
        path(g, 'M34 46 C33 21 87 21 86 46 Z', '#19C3BD');
        el('rect', { x: 32, y: 40, width: 56, height: 10, rx: 5, fill: '#0E9C97' }, g);
        for (var x = 38; x <= 82; x += 6) stroke(g, 'M' + x + ' 42 L' + x + ' 48', '#13B3AD', 1.6);
        circle(g, 60, 21, 6.5, '#FF3D8B');
        break;
      case 'flower':
        for (var i = 0; i < 5; i++) {
          var a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          circle(g, +(79 + 5.6 * Math.cos(a)).toFixed(1), +(33 + 5.6 * Math.sin(a)).toFixed(1), 4.4, '#FF3D8B');
        }
        circle(g, 79, 33, 3.4, '#FFD23F');
        el('ellipse', { cx: 70, cy: 39, rx: 4.5, ry: 2.2, fill: '#3BB273', transform: 'rotate(-30 70 39)' }, g);
        break;
      case 'headphones':
        stroke(g, withCap ? 'M35 56 C35 46 38 40 42 38 M85 56 C85 46 82 40 78 38' : 'M35 56 C33 21 87 21 85 56', INK, 5);
        el('rect', { x: 29, y: 50, width: 11, height: 19, rx: 5, fill: '#FF3D8B', stroke: INK, 'stroke-width': 2 }, g);
        el('rect', { x: 80, y: 50, width: 11, height: 19, rx: 5, fill: '#FF3D8B', stroke: INK, 'stroke-width': 2 }, g);
        break;
    }
  }

  function gradCap(g) {
    path(g, 'M42 31 L42 41 Q60 49 78 41 L78 31 Z', '#1E1838');
    path(g, 'M25 29 L60 16 L95 29 L60 42 Z', INK, { stroke: '#4A3B66', 'stroke-width': 1.2, 'stroke-linejoin': 'round' });
    circle(g, 60, 29, 2.2, '#FFD23F');
    stroke(g, 'M60 29 Q80 30 89 33 L89 47', '#FFD23F', 2.2);
    el('ellipse', { cx: 89, cy: 50, rx: 2.8, ry: 5, fill: '#FFD23F' }, g);
  }

  /* ---------- the avatar ---------- */

  /**
   * Draws an avatar as an <svg>. Options: { cap: true } adds the graduation cap,
   * { crop: 'x y w h' } zooms in (used for face thumbnails).
   * Only known palette values and shapes are used: no user text goes into the SVG.
   */
  function render(cfg, opts) {
    cfg = sanitize(cfg) || DEFAULT;
    opts = opts || {};
    var svg = el('svg', { viewBox: opts.crop || '0 0 120 120', 'aria-hidden': 'true', focusable: 'false', 'class': 'av' });
    var skin = SKINS[cfg.skin];
    var skinDark = shade(skin, -0.14);
    var hair = HAIR_COLORS[cfg.hairColor];
    var hairDark = shade(hair, -0.22);

    el('rect', { width: 120, height: 120, fill: BGS[cfg.bg] }, svg);
    circle(svg, 18, 24, 5, '#fff', { opacity: 0.55 });
    circle(svg, 101, 20, 3, '#fff', { opacity: 0.55 });
    circle(svg, 104, 76, 4, '#fff', { opacity: 0.4 });

    hairBack(svg, cfg.hair, hair, hairDark);

    // body, neck, head
    path(svg, 'M18 124 C18 101 35 91 60 91 C85 91 102 101 102 124 Z', TOPS[cfg.top]);
    el('rect', { x: 52, y: 72, width: 16, height: 22, rx: 6, fill: skinDark }, svg);
    path(svg, 'M50 91.5 Q60 102 70 91.5 Z', skinDark);
    circle(svg, 37, 60, 5.5, skin);
    circle(svg, 83, 60, 5.5, skin);
    el('ellipse', { cx: 60, cy: 57, rx: 23, ry: 26, fill: skin }, svg);

    hairFront(svg, cfg.hair, hair, hairDark);

    // brows, eyes, cheeks, mouth
    var brow = cfg.hair === 'none' ? shade(skin, -0.45) : hairDark;
    stroke(svg, 'M46 49.5 Q51 47 56 49.5', brow, 2.2);
    stroke(svg, 'M64 49.5 Q69 47 74 49.5', brow, 2.2);
    eyes(svg, cfg.eyes);
    el('ellipse', { cx: 45, cy: 67, rx: 4.5, ry: 2.8, fill: '#FF5C8A', opacity: 0.3 }, svg);
    el('ellipse', { cx: 75, cy: 67, rx: 4.5, ry: 2.8, fill: '#FF5C8A', opacity: 0.3 }, svg);
    beardBelowMouth(svg, cfg.beard, hair, skin);
    mouth(svg, cfg.mouth);
    beardAboveMouth(svg, cfg.beard, hair);

    accessory(svg, cfg.acc, !!opts.cap);
    if (opts.cap) gradCap(svg);
    return svg;
  }

  window.Avatar = {
    SKINS: SKINS, HAIR_COLORS: HAIR_COLORS, TOPS: TOPS, BGS: BGS,
    HAIRS: HAIRS, EYES: EYES, MOUTHS: MOUTHS, ACCS: ACCS, BEARDS: BEARDS,
    FACE_CROP: FACE_CROP, BEARD_CROP: BEARD_CROP, DEFAULT: DEFAULT,
    fromSeed: fromSeed, random: random, sanitize: sanitize, render: render, hash: hashString
  };
})();
