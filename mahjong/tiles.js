// Mahjong tile pictures, drawn as SVG so they stay sharp at any size and need no image files.
//
//   MJ.svg('5p')                 -> '<svg ...>' for one tile
//   MJ.el('E', { size: 'sm' })   -> a <span class="mj"> holding the tile
//   MJ.row('234m 55s RdRdRd', { fit: true }) -> tiles from shorthand (fit: shrink to one line): groups by spaces, numbers then suit (m, p, s),
//                                   honours as E S W N Wh Gr Rd; anything else is kept as plain text
//
// Codes: 1m-9m characters, 1p-9p circles, 1s-9s bamboo, 0m/0p/0s red fives, E S W N winds,
// Wh Gr Rd dragons, and 'back' for a face-down tile.
(function () {
  // Tall ivory tiles with an orange back showing along the top edge, like a real tile seen from the player's seat.
  const W = 36, H = 52;            // tile size in SVG units; the face fills x 1-35, y 3.5-50.5
  const K = '#1c2433', RED = '#c62b25', GREEN = '#1f7a45', BAMBOO = '#1f8a4c', INK = '#141414', MANRED = '#b3241d';
  const CJK = "'Kaiti SC','STKaiti','KaiTi','Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP','Noto Serif JP','Songti SC',serif";
  let uid = 0;

  function frame(inner, opts) {
    const id = 'mjg' + (++uid);
    const defs = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".75" stop-color="#f8f6f0"/><stop offset="1" stop-color="#e9e4d8"/></linearGradient>` +
      `<linearGradient id="${id}o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7bd4e"/><stop offset="1" stop-color="#e08a1e"/></linearGradient></defs>`;
    const back = `<rect x="1" y="0.5" width="34" height="48" rx="4.5" fill="url(#${id}o)"/>`;
    const face = opts.back
      ? `<rect x="1" y="3.5" width="34" height="47" rx="4.5" fill="url(#${id}o)" stroke="#c9771a" stroke-width=".6"/>` +
        `<rect x="3" y="5.5" width="30" height="43" rx="3" fill="none" stroke="#fbd58a" stroke-width=".6" opacity=".7"/>`
      : `<rect x="1" y="3.5" width="34" height="47" rx="4.5" fill="url(#${id})" stroke="#d6cfbf" stroke-width=".6"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` + defs + back + face + inner + `</svg>`;
  }

  // ---- circles (pinzu): a ring with a flower in the middle
  function dot(cx, cy, r, c) {
    let petals = '';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, pr = r * .42;
      petals += `<circle cx="${(cx + pr * Math.cos(a)).toFixed(2)}" cy="${(cy + pr * Math.sin(a)).toFixed(2)}" r="${(r * .09).toFixed(2)}" fill="#fff"/>`;
    }
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/><circle cx="${cx}" cy="${cy}" r="${(r * .8).toFixed(2)}" fill="#fff"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${(r * .64).toFixed(2)}" fill="${c}"/>` + petals +
      `<circle cx="${cx}" cy="${cy}" r="${(r * .2).toFixed(2)}" fill="#fff"/>`;
  }
  const PIN = {
    1: () => {
      let s = `<circle cx="18" cy="27" r="13.5" fill="${GREEN}"/><circle cx="18" cy="27" r="11.6" fill="#fff"/><circle cx="18" cy="27" r="10.4" fill="${K}"/>`;
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        s += `<circle cx="${(18 + 7.6 * Math.cos(a)).toFixed(2)}" cy="${(27 + 7.6 * Math.sin(a)).toFixed(2)}" r="1.5" fill="${i % 2 ? RED : '#fff'}"/>`;
      }
      return s + `<circle cx="18" cy="27" r="4.6" fill="#fff"/><circle cx="18" cy="27" r="3.2" fill="${RED}"/><circle cx="18" cy="27" r="1.1" fill="#fff"/>`;
    },
    2: () => dot(18, 16, 6.6, GREEN) + dot(18, 38, 6.6, K),
    3: () => dot(9.5, 13, 5.2, K) + dot(18, 27, 5.2, RED) + dot(26.5, 41, 5.2, K),
    4: () => dot(11, 16, 5.6, K) + dot(25, 16, 5.6, GREEN) + dot(11, 38, 5.6, GREEN) + dot(25, 38, 5.6, K),
    5: () => dot(10, 13, 5, K) + dot(26, 13, 5, K) + dot(18, 27, 5, RED) + dot(10, 41, 5, K) + dot(26, 41, 5, K),
    6: () => [[12, GREEN], [29, RED], [41.5, RED]].map(([y, c]) => dot(11, y, 4.8, c) + dot(25, y, 4.8, c)).join(''),
    7: () => dot(8.5, 10.5, 4.1, K) + dot(18, 14.5, 4.1, K) + dot(27.5, 18.5, 4.1, K) +
      dot(11, 30.5, 4.4, RED) + dot(25, 30.5, 4.4, RED) + dot(11, 42, 4.4, RED) + dot(25, 42, 4.4, RED),
    8: () => [10.5, 21.5, 32.5, 43.5].map(y => dot(11, y, 4.6, K) + dot(25, y, 4.6, K)).join(''),
    9: () => [[13, K], [27, RED], [41, K]].map(([y, c]) => dot(8.5, y, 4.4, c) + dot(18, y, 4.4, c) + dot(27.5, y, 4.4, c)).join(''),
  };

  // ---- bamboo (souzu): sticks with joints; the 8 has its M and W
  function stick(x, y1, y2, c, rot) {
    const h = y2 - y1, m = y1 + h / 2, dark = c === RED ? '#7d1813' : '#0f4f2c', light = c === RED ? '#ef8a84' : '#7fd3a1';
    const body = `<rect x="${x - 1.8}" y="${y1}" width="3.6" height="${h}" rx="1.8" fill="${c}" stroke="${dark}" stroke-width=".4"/>` +
      `<line x1="${x - .5}" y1="${y1 + 1.6}" x2="${x - .5}" y2="${y2 - 1.6}" stroke="${light}" stroke-width=".6" opacity=".8"/>` +
      [y1 + .9, m, y2 - .9].map(y => `<rect x="${x - 2.4}" y="${(y - .7).toFixed(2)}" width="4.8" height="1.4" rx=".7" fill="${dark}"/>`).join('');
    return rot ? `<g transform="rotate(${rot} ${x} ${m})">${body}</g>` : body;
  }
  const TOP = [7, 25], BOT = [29, 47.5];
  const SOU = {
    1: () => { // a white bird under a bamboo tree, as on most Japanese sets
      const leaf = '#1f7a45', line = '#2a2a2a';
      let s = [[18, 12, 7], [11.5, 16.5, 5.8], [24.5, 16.5, 5.8], [14, 21.5, 5.2], [22, 21.5, 5.2], [18, 19, 6]]
        .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${leaf}"/>`).join('');
      [[15, 9.5], [21, 9.5], [11.5, 15], [18, 14.5], [24.5, 15], [14.5, 20.5], [21.5, 20.5], [18, 25]].forEach(([x, y]) => {
        s += `<circle cx="${x}" cy="${y}" r="1.7" fill="#fff"/><circle cx="${x}" cy="${y}" r=".6" fill="${leaf}"/>`;
      });
      s += `<path d="M16 26v6M18 27v6.5M20 26v6" stroke="${leaf}" stroke-width=".8"/>`;
      // wings fanned out behind the body, with feather lines
      s += `<path d="M16 37 L4.5 30 L7 39.5 Z" fill="#fff" stroke="${line}" stroke-width=".5" stroke-linejoin="round"/>` +
        `<path d="M15 36.4 L6 32.5 M14.5 37.5 L6.6 35.5 M13.8 38.5 L7 38.2" stroke="${line}" stroke-width=".35"/>` +
        `<path d="M21 36 L31.5 29 L30 38.5 Z" fill="#fff" stroke="${line}" stroke-width=".5" stroke-linejoin="round"/>` +
        `<path d="M22 35.6 L30.6 31 M22.6 36.6 L30.3 34.5 M23.2 37.6 L30 37.4" stroke="${line}" stroke-width=".35"/>`;
      // body, neck and head
      s += `<path d="M10.5 36.5 Q12 33.5 13.5 35.5 Q15 39 20 38.5 Q25 38 28 40 Q24 43.5 18 43 Q12 42.5 11.2 38.5 Z" fill="#fff" stroke="${line}" stroke-width=".55" stroke-linejoin="round"/>` +
        `<circle cx="10.8" cy="35.4" r="1.9" fill="#fff" stroke="${line}" stroke-width=".55"/>` +
        `<path d="M9 35.2 L6.8 35.9 L9 36.3 Z" fill="#c9771a"/><circle cx="10.5" cy="35" r=".45" fill="${line}"/>` +
        `<path d="M14 39.6 q4 1.6 9 .4" stroke="${line}" stroke-width=".35" fill="none"/>`;
      // legs
      s += `<path d="M16.5 43 v4.5 M20.5 43 v4.5 M15.5 47.5h2 M19.5 47.5h2" stroke="#8a3b1f" stroke-width=".8"/>`;
      return s;
    },
    2: () => stick(18, ...TOP, BAMBOO) + stick(18, ...BOT, BAMBOO),
    3: () => stick(18, ...TOP, BAMBOO) + stick(11.5, ...BOT, BAMBOO) + stick(24.5, ...BOT, BAMBOO),
    4: () => stick(11.5, ...TOP, BAMBOO) + stick(24.5, ...TOP, BAMBOO) + stick(11.5, ...BOT, BAMBOO) + stick(24.5, ...BOT, BAMBOO),
    5: () => stick(9, ...TOP, BAMBOO) + stick(27, ...TOP, BAMBOO) + stick(18, 18, 36, RED) + stick(9, ...BOT, BAMBOO) + stick(27, ...BOT, BAMBOO),
    6: () => [9, 18, 27].map(x => stick(x, ...TOP, BAMBOO) + stick(x, ...BOT, BAMBOO)).join(''),
    7: () => stick(18, 6.5, 18.5, RED) + [9, 18, 27].map(x => stick(x, 20.5, 33.5, BAMBOO) + stick(x, 35, 48, BAMBOO)).join(''),
    8: () => stick(5.5, ...TOP, BAMBOO) + stick(30.5, ...TOP, BAMBOO) + stick(14.5, 7.5, 24.5, BAMBOO, 18) + stick(21.5, 7.5, 24.5, BAMBOO, -18) +
      stick(5.5, ...BOT, BAMBOO) + stick(30.5, ...BOT, BAMBOO) + stick(14.5, 29.5, 46.5, BAMBOO, -18) + stick(21.5, 29.5, 46.5, BAMBOO, 18),
    9: () => [[6.5, 19], [21, 33.5], [35.5, 48]].map(([a, b]) => stick(9, a, b, BAMBOO) + stick(18, a, b, RED) + stick(27, a, b, BAMBOO)).join(''),
  };

  // ---- characters (manzu) and honours, in a heavy brush-like style
  const KANJI_NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  function text(x, y, s, size, c) {
    return `<text x="${x}" y="${y}" font-size="${size}" font-family="${CJK}" font-weight="900" fill="${c}" stroke="${c}" stroke-width=".55" stroke-linejoin="round" text-anchor="middle" dominant-baseline="central">${s}</text>`;
  }
  const MAN = n => text(18, 15.5, KANJI_NUM[n], 16, INK) + text(18, 36.5, '萬', 20, MANRED);
  const HONOR = {
    E: () => text(18, 27, '東', 26, INK), S: () => text(18, 27, '南', 26, INK),
    W: () => text(18, 27, '西', 26, INK), N: () => text(18, 27, '北', 26, INK),
    Wh: () => `<rect x="8" y="11" width="20" height="32" rx="2.5" fill="none" stroke="#2b67d1" stroke-width="2.2"/>` +
      `<rect x="11.5" y="14.5" width="13" height="25" rx="1.5" fill="none" stroke="#2b67d1" stroke-width="1"/>`,
    Gr: () => text(18, 27, '發', 25, '#1d7a3e'), Rd: () => text(18, 27, '中', 28, RED),
  };

  function inner(code) {
    if (code === 'back') return '';
    if (HONOR[code]) return HONOR[code]();
    const m = /^([0-9])([mps])$/.exec(code);
    if (!m) return text(18, 27, '?', 18, INK);
    const red = m[1] === '0', n = red ? 5 : +m[1];
    let art = m[2] === 'p' ? PIN[n]() : m[2] === 's' ? SOU[n]() : MAN(n);
    if (red) art = art.replace(new RegExp([K, GREEN, BAMBOO, INK].join('|'), 'g'), RED);   // red five: the whole face in red
    return art;
  }

  const NAMES = { m: 'Characters', p: 'Circles', s: 'Bamboo' };
  const HONOR_NAMES = { E: 'East Wind', S: 'South Wind', W: 'West Wind', N: 'North Wind', Wh: 'White Dragon', Gr: 'Green Dragon', Rd: 'Red Dragon' };
  function name(code) {
    if (code === 'back') return 'face-down tile';
    if (HONOR_NAMES[code]) return HONOR_NAMES[code];
    const m = /^([0-9])([mps])$/.exec(code);
    return m ? (m[1] === '0' ? 'red 5' : m[1]) + ' of ' + NAMES[m[2]] : code;
  }

  function svg(code) { return frame(inner(code), { back: code === 'back' }); }

  function el(code, opts) {
    opts = opts || {};
    const s = document.createElement('span');
    s.className = 'mj' + (opts.size ? ' mj-' + opts.size : '') + (opts.sideways ? ' mj-side' : '') + (opts.cls ? ' ' + opts.cls : '');
    s.innerHTML = svg(code);
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', name(code));
    s.dataset.code = code;
    return s;
  }

  // '234m' -> ['2m','3m','4m'];  'RdRdRd' -> ['Rd','Rd','Rd'];  'EE' -> ['E','E']
  function parseGroup(tok) {
    let m = /^([0-9]+)([mps])$/.exec(tok);
    if (m) return m[1].split('').map(d => d + m[2]);
    if (/^(Wh|Gr|Rd|E|S|W|N)+$/.test(tok)) return tok.match(/Wh|Gr|Rd|E|S|W|N/g);
    return null;
  }

  function row(shorthand, opts) {
    opts = opts || {};
    const wrap = document.createElement('span');
    wrap.className = 'mj-row' + (opts.fit ? ' mj-fit' : '') + (opts.cls ? ' ' + opts.cls : '');
    String(shorthand).split(/\s+/).filter(Boolean).forEach(tok => {
      const tiles = parseGroup(tok);
      if (!tiles) {
        const t = document.createElement('span');
        t.className = 'mj-text';
        t.textContent = tok;
        wrap.appendChild(t);
        return;
      }
      const g = document.createElement('span');
      g.className = 'mj-group';
      tiles.forEach(c => g.appendChild(el(c, { size: opts.size })));
      wrap.appendChild(g);
    });
    return wrap;
  }

  // Sort order for a hand: characters, circles, bamboo, then winds and dragons.
  const ORDER = ['m', 'p', 's'];
  const HONOR_ORDER = ['E', 'S', 'W', 'N', 'Wh', 'Gr', 'Rd'];
  function sortKey(code) {
    const m = /^([0-9])([mps])$/.exec(code);
    if (m) return ORDER.indexOf(m[2]) * 10 + (m[1] === '0' ? 5 : +m[1]);
    return 40 + HONOR_ORDER.indexOf(code);
  }

  window.MJ = { svg, el, row, name, parseGroup, sortKey };
})();
