/* Component gallery: drawing kit.
 * Every picture is an SVG string on a 200 x 150 canvas with no background.
 * Real parts: thick outline, flat color, one shadow plane, one highlight. Symbols: lines in the text color.
 */
window.ATLAS = (function () {
  const K = 'var(--o,#20242c)', S = 'var(--s,#14181f)';
  const at = (f, w = 3) => `fill="${f}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const M = { metal: '#d9dde3', steel: '#b4bac4', dark: '#4d525e', black: '#3a3e48', copper: '#d98648', tan: '#efcfa0', blue: '#5f97cc', green: '#93b866', pcb: '#3f9068', red: '#da5a4c', yellow: '#f4c64f', cream: '#f1e6cf', gold: '#dcb24c', white: '#f6f7f9', orange: '#ee9446', brown: '#8a5a3a', glass: '#dcecf4', purple: '#8e78c4' };

  /* ---------- real parts ---------- */
  const P = (d, f = 'none', w) => `<path d="${d}" ${at(f, w)}/>`;
  const F = (d, f, o = 1) => `<path d="${d}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
  const L = (d, c = K, w = 3, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const Q = (x, y, w, h, f, r = 3, sw) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${at(f, sw)}/>`;
  const R = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const C = (x, y, r, f, w) => `<circle cx="${x}" cy="${y}" r="${r}" ${at(f, w)}/>`;
  const E = (x, y, a, b, f, w) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" ${at(f, w)}/>`;
  const T = (x, y, s, z = 14, c = '#f6f7f9', x2 = '') => `<text x="${x}" y="${y}" font-size="${z}" fill="${c}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="600" ${x2}>${s}</text>`;
  /** outlined lead or wire */
  const N = (d, w = 4, c = M.metal) => L(d, K, w + 5) + L(d, c, w);
  /** shaded box; `inner` is painted between the fill and the shading */
  const B = (x, y, w, h, f, r = 6, inner = '') => {
    const m = y + h * 0.7, b = y + h;
    return R(x, y, w, h, f, r) + inner +
      F(`M${x} ${m}H${x + w}V${b - r}Q${x + w} ${b} ${x + w - r} ${b}H${x + r}Q${x} ${b} ${x} ${b - r}Z`, '#000', .17) +
      (w > 26 && h > 20 ? L(`M${x + r + 4} ${y + 6.5}H${x + w - r - 12}`, 'rgba(255,255,255,.5)', 3) : '') +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${at('none')}/>`;
  };
  /** shaded disc */
  const D = (x, y, r, f, inner = '') => {
    const k = r * .7071, q = r * .74, p = (a) => `${(x + q * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(y + q * Math.sin(a * Math.PI / 180)).toFixed(1)}`;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>` + inner +
      F(`M${x + k} ${y - k}A${r} ${r} 0 0 1 ${x - k} ${y + k}A${r * 1.35} ${r * 1.35} 0 0 0 ${x + k} ${y - k}Z`, '#000', .16) +
      (r > 12 ? L(`M${p(190)}A${q} ${q} 0 0 1 ${p(245)}`, 'rgba(255,255,255,.55)', 3.5) : '') + C(x, y, r, 'none');
  };
  /** ring with a see-through hole */
  const O = (x, y, ro, ri, f) => { const c = (r, w) => `M${x - r} ${y}a${r} ${r} 0 1 ${w} ${2 * r} 0a${r} ${r} 0 1 ${w} ${-2 * r} 0Z`; const q = ro * .86;
    return `<path d="${c(ro, 1)}${c(ri, 0)}" fill-rule="evenodd" ${at(f)}/>` + L(`M${x - q * .95} ${y - q * .3}A${q} ${q} 0 0 1 ${x - q * .3} ${y - q * .95}`, 'rgba(255,255,255,.55)', 3.5) + L(`M${x + q * .95} ${y + q * .3}A${q} ${q} 0 0 1 ${x + q * .3} ${y + q * .95}`, 'rgba(0,0,0,.18)', 6); };
  /** upright cylinder with an elliptical top */
  const V = (x, y, w, h, f, top = M.metal, inner = '') => {
    const a = w / 2, b = w * .15, body = `M${x} ${y}V${y + h}A${a} ${b} 0 0 0 ${x + w} ${y + h}V${y}Z`;
    return F(body, f) + inner + F(`M${x + w * .74} ${y}V${y + h + b * .8}Q${x + w} ${y + h + b * .5} ${x + w} ${y + h}V${y}Z`, '#000', .17) +
      L(`M${x + 8} ${y + b + 8}V${y + h - 6}`, 'rgba(255,255,255,.45)', 3.5) + P(body) + E(x + a, y, a, b, top);
  };
  const G = (t, s) => `<g transform="${t}">${s}</g>`;

  /* ---------- packages ---------- */
  const axial = (body, w = 4) => N('M8 75H192', w) + body;
  const legs = (xs, y1, y2 = 143, w = 4) => xs.map((x) => N(`M${x} ${y1}V${y2}`, w)).join('');
  const dogbone = 'M50 56q0-8 8-8h14q6 0 8 5h40q2-5 8-5h14q8 0 8 8v38q0 8-8 8h-14q-6 0-8-5h-40q-2 5-8 5h-14q-8 0-8-8z';
  const resistor = (f, bands) => axial(F(dogbone, f) + bands.map(([x, c, w = 8]) => (x < 74 || x > 122 ? R(x, 48.5, w, 53, c) : R(x, 53, w, 44, c))).join('') +
    F('M50 84H150V94q0 8-8 8h-14q-6 0-8-5h-40q-2 5-8 5h-14q-8 0-8-8z', '#000', .15) + L('M60 56H70M84 60H112', 'rgba(255,255,255,.6)', 3) + P(dogbone));
  const to92 = (t, c = M.dark) => legs([78, 100, 122], 84) + B(62, 22, 76, 66, c, 9) + F('M62 36Q62 22 74 22H126Q138 22 138 36Z', '#fff', .12) + t.split('|').map((s, i) => T(100, 58 + i * 16, s, 13)).join('');
  const to220 = (t, c = M.dark) => legs([76, 100, 124], 98) + B(62, 6, 76, 46, M.metal, 4) + C(100, 24, 8.5, M.white) + B(58, 46, 84, 54, c, 4) + t.split('|').map((s, i) => T(100, 74 + i * 15, s, 13)).join('');
  const to247 = (t) => legs([70, 100, 130], 104, 144, 5) + B(48, 6, 104, 100, M.dark, 5) + C(100, 26, 10, M.white) + t.split('|').map((s, i) => T(100, 66 + i * 17, s, 14)).join('');
  const to3 = (t) => P('M12 75Q14 62 34 54L84 20Q100 12 116 20L166 54Q186 62 188 75Q186 88 166 96L116 130Q100 138 84 130L34 96Q14 88 12 75Z', M.steel) + C(32, 75, 7, M.white) + C(168, 75, 7, M.white) + D(100, 75, 42, M.metal) + T(100, 80, t, 13, '#39404c');
  const can = (t, c = M.metal, top = M.white) => legs([80, 100, 120], 92) + V(64, 32, 72, 52, c, top) + P('M56 84Q56 78 64 80A36 11 0 0 0 136 80Q144 78 144 84V90Q100 112 56 90Z', M.steel) + T(100, 68, t, 12, '#39404c');
  const sot = (t) => Q(92, 24, 16, 26, M.metal, 2) + Q(62, 100, 16, 26, M.metal, 2) + Q(122, 100, 16, 26, M.metal, 2) + B(48, 46, 104, 58, M.dark, 5) + T(100, 81, t, 17);
  const dip = (n, t, o = {}) => {
    const k = n / 2, w = o.w || Math.min(172, 34 + k * 20), x = 100 - w / 2, st = (w - 22) / (k - 1 || 1), h = o.h || 60, y = 75 - h / 2; let s = '';
    for (let i = 0; i < k; i++) { const px = x + 11 + i * st - 4; s += Q(px, y - 14, 8, 18, M.metal, 2, 2.5) + Q(px, y + h - 4, 8, 18, M.metal, 2, 2.5); }
    s += B(x, y, w, h, o.c || M.dark, 4) + P(`M${x} 65a10 10 0 0 1 0 20z`, M.black, 2.5) + `<circle cx="${x + 13}" cy="${y + h - 11}" r="3.5" fill="#aab0bc"/>`;
    return s + (o.art || t.split('|').map((l, i, a) => T(104, 80 + (i - (a.length - 1) / 2) * 17, l, o.z || 14)).join(''));
  };
  const qfp = (t, n = 9) => { let s = ''; for (let i = 0; i < n; i++) { const p = 58 + i * (84 / (n - 1)) - 2.5; s += Q(p - 0, 12, 5, 126, M.metal, 1, 2) + Q(37, p - 25, 126, 5, M.metal, 1, 2); } return s + B(50, 25, 100, 100, M.dark, 4) + `<circle cx="62" cy="37" r="4" fill="#aab0bc"/>` + t.split('|').map((l, i) => T(100, 74 + i * 17, l, 14)).join(''); };
  const led = (c, dark) => N('M88 88V143M112 88V132') + F('M68 84V52a32 32 0 0 1 64 0V84Z', c) + F('M88 86V60h8v26zM104 86V52h12l-6 14v20z', dark, .75) + F('M118 26a32 32 0 0 1 14 26V84H118Z', '#000', .12) + L('M77 74V52a23 23 0 0 1 10-18', 'rgba(255,255,255,.75)', 4) + P('M68 84V52a32 32 0 0 1 64 0V84Z') + Q(62, 82, 76, 12, c, 3);
  const glow = (x, y, r, c = M.yellow) => [-150, -120, -90, -60, -30].map((a) => { const q = a * Math.PI / 180; return L(`M${(x + r * Math.cos(q)).toFixed(1)} ${(y + r * Math.sin(q)).toFixed(1)}L${(x + (r + 11) * Math.cos(q)).toFixed(1)} ${(y + (r + 11) * Math.sin(q)).toFixed(1)}`, c, 4); }).join('');

  /* ---------- symbols ---------- */
  const flag = { iec: false };
  const s = (d, w = 4) => `<path d="${d}" fill="none" stroke="${S}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dash = (d) => `<path d="${d}" fill="none" stroke="${S}" stroke-width="3" stroke-dasharray="6 6"/>`;
  const sf = (d) => `<path d="${d}" fill="${S}" stroke="${S}" stroke-width="3" stroke-linejoin="round"/>`;
  const sc = (x, y, r, w = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${S}" stroke-width="${w}"/>`;
  const dot = (x, y, r = 4.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${S}"/>`;
  const st = (x, y, t, z = 17, a = 'middle') => `<text x="${x}" y="${y}" font-size="${z}" fill="${S}" text-anchor="${a}" font-family="Inter,Arial,sans-serif" font-weight="600">${t}</text>`;
  const ah = (x, y, a, z = 12) => `<path d="M0 0L${-z} ${-z * .48}V${z * .48}Z" fill="${S}" transform="translate(${x} ${y}) rotate(${a})"/>`;
  const arr = (x1, y1, x2, y2, z = 12) => { const a = Math.atan2(y2 - y1, x2 - x1), k = z * .7; return s(`M${x1} ${y1}L${(x2 - k * Math.cos(a)).toFixed(1)} ${(y2 - k * Math.sin(a)).toFixed(1)}`, 3.5) + ah(x2, y2, (a * 180 / Math.PI).toFixed(1), z); };
  /** The course's resistor symbol (as D.zigzag in js/engines/draw.js): four peaks, three valleys. `len` long from (x, y); down: vertical. */
  const zigzag = (x, y, len, amp, down) => { let d = `M${x} ${y}`; for (let k = 0; k <= 7; k++) { const u = k < 7 ? ((k + .5) * len) / 7 : len, v = k < 7 ? (k % 2 ? amp : -amp) : 0; d += down ? `L${(x - v).toFixed(1)} ${(y + u).toFixed(1)}` : `L${(x + u).toFixed(1)} ${(y + v).toFixed(1)}`; } return d; };
  const res = () => (flag.iec ? s('M15 75H60M60 58H140V92H60ZM140 75H185') : s('M15 75H60' + zigzag(60, 75, 80, 15) + 'H185'));
  const cap = (pol) => s('M15 75H92M92 44V106' + (pol && !flag.iec ? 'M117 44Q99 75 117 106M108 75H185' : 'M108 44V106M108 75H185')) + (pol ? st(74, 58, '+', 22) : '');
  const hump = 'a12.5 12.5 0 0 1 25 0';
  const coil = () => s('M15 75H50' + hump.repeat(4) + 'H185');
  const xfmr = (core = s('M97 25V125M103 25V125', 3)) => s('M25 25H78' + 'a12.5 12.5 0 0 1 0 25'.repeat(4) + 'H25M175 25H122' + 'a12.5 12.5 0 0 0 0 25'.repeat(4) + 'H175') + core;
  const dio = (bar = 'M122 48V102', end = 122) => s(`M15 75H78M${end} 75H185`) + sf('M78 50V100L121 75Z') + s(bar);
  const out = (x = 0, y = 0) => arr(104 + x, 42 + y, 122 + x, 20 + y) + arr(122 + x, 48 + y, 140 + x, 26 + y);
  const inn = (x = 0, y = 0) => arr(82 + x, 18 + y, 98 + x, 40 + y) + arr(100 + x, 14 + y, 116 + x, 36 + y);
  const npn = (o = {}) => sc(104, 75, 46) + (o.nobase ? '' : s('M15 75H86')) + s('M86 48V102M86 64L122 42V10M86 86L122 108V140') + ah(115, 103.8, 31.4, 14) + (o.plain ? '' : (o.nobase ? '' : st(24, 66, 'B')) + st(140, 24, 'C') + st(140, 138, 'E'));
  const pnp = () => sc(104, 75, 46) + s('M15 75H86M86 48V102M86 64L122 42V10M86 86L122 108V140') + ah(92, 60.3, 148.6, 14) + st(24, 66, 'B') + st(140, 24, 'E') + st(140, 138, 'C');
  const mos = (p) => { const b = sc(104, 75, 48) + s('M15 100H78M78 50V100M91 46V62M91 67V83M91 88V104M91 54H124V10M91 96H124V140M91 75H124V96') + (p ? ah(119, 75, 0, 14) : ah(93, 75, 180, 14)); return (p ? G('translate(0 150) scale(1 -1)', b) : b) + st(24, p ? 40 : 90, 'G') + st(140, 22, p ? 'S' : 'D') + st(140, 140, p ? 'D' : 'S'); };
  const amp = (x = '') => s('M52 22V128L152 75ZM15 50H52M15 100H52M152 75H185') + st(68, 57, '−', 22) + st(68, 107, '+', 22) + x;
  const ic = (l, r, name = '', z = 13) => { const f = (a, x1, x2, tx, an) => a.map((t, i) => { const y = a.length === 1 ? 82 : 42 + i * (80 / (a.length - 1)); return s(`M${x1} ${y}H${x2}`) + st(tx, y + 5, t, z, an); }).join(''); return s('M48 24H152V140H48Z') + f(l, 18, 48, 55, 'start') + f(r, 152, 182, 145, 'end') + (name ? st(100, 15, name, 14) : ''); };
  const gate = (k, inv) => {
    if (flag.iec) return s('M62 25H132V125H62ZM' + (k === '1' ? '20 75H62M' : '20 52H62M20 98H62M') + (inv ? '143 75H182' : '132 75H182')) + (inv ? sc(137.5, 75, 5.5) : '') + st(97, 62, { and: '&amp;', or: '≥1', xor: '=1', 1: '1' }[k], 22);
    const b = { and: 'M62 33H98a42 42 0 0 1 0 84H62Z', or: 'M56 33Q106 33 140 75Q106 117 56 117Q78 75 56 33Z', xor: 'M60 33Q108 33 140 75Q108 117 60 117Q82 75 60 33ZM47 33Q69 75 47 117', 1: 'M62 33V117L138 75Z' }[k];
    return s(b + (k === '1' ? 'M20 75H62' : k === 'and' ? 'M20 54H62M20 96H62' : k === 'or' ? 'M20 54H65M20 96H65' : 'M20 54H57M20 96H57') + (inv ? 'M154 75H182' : 'M140 75H182')) + (inv ? sc(147, 75, 6) : '');
  };
  const no = (x = '') => s('M15 80H60M140 80H185') + sc(65, 80, 5) + sc(135, 80, 5) + x;

  /* ---------- registry ---------- */
  const cats = [];
  const cat = (id, name, intro) => cats.push({ id, name, intro, items: [] });
  /** id, name, circuit letter, real picture, symbol, what it does, where used, how to recognize it, good to know */
  const add = (id, name, ref, real, sym, does, used, spot, tip) => cats[cats.length - 1].items.push({ id, name, ref, real, sym, does, used, spot, tip });
  return { K, S, M, P, F, L, Q, R, C, E, T, N, B, D, O, V, G, axial, legs, resistor, dogbone, to92, to220, to247, to3, can, sot, dip, qfp, led, glow, flag, zigzag, s, dash, sf, sc, dot, st, ah, arr, res, cap, hump, coil, xfmr, dio, out, inn, npn, pnp, mos, amp, ic, gate, no, cats, cat, add };
})();
