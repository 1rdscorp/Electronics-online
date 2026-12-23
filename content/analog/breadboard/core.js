/* Breadboard lesson — the board, its parts, the circuit solver and the drawing (EL.bb).
 *
 * Board: a 400-point breadboard, 30 columns, rows a–e above the center channel and f–j below it, with a
 * + and a − rail along each edge. Hole ids: 'a12', 'rp7' (top + rail), 'rn7' (top − rail), 'Rp7', 'Rn7'
 * (bottom rails). The rails skip every sixth column, as on most boards.
 *
 * Part: {t, p:[holes], v, c, …}
 *   wire  p:[a, b]           c color
 *   res   p:[a, b]           v ohms
 *   led   p:[anode, cathode] c red|yellow|green|blue, burnt
 *   cap   p:[+, −]           v farads (1 µF and up is drawn as an electrolytic)
 *   ldr   p:[a, b]           resistance follows the board's light level, 0…1
 *   pot   p:[end, wiper, end] v ohms, pos 0…1
 *   btn   p:[4 legs]         legs 0-1 and 2-3 are always joined; pressing joins the two pairs
 *   npn   p:[E, B, C]
 *   ne555 p:[pins 1–8]       nand p:[pins 1–14]  (74HC00)
 *
 * EL.bb.Circuit solves the board by nodal analysis with Newton's method: diodes and the transistor
 * (Ebers–Moll) are exponential, capacitors use backward Euler, the 555 and the gates are behavioral.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const BB = (EL.bb = {});

  /* ------------------------------------------------------------------ board */
  const PITCH = 22, X0 = 46;
  const COLS = (BB.COLS = 30);
  const ROWY = { rp: 34, rn: 56, a: 96, b: 118, c: 140, d: 162, e: 184, f: 230, g: 252, h: 274, i: 296, j: 318, Rp: 358, Rn: 380 };
  const RAILS = ['rp', 'rn', 'Rp', 'Rn'];
  BB.W = 730; BB.H = 414;
  const colX = (BB.colX = (c) => X0 + (c - 1) * PITCH);
  const HOLES = (BB.HOLES = []), HOLE = (BB.HOLE = {});
  for (let c = 1; c <= COLS; c++) for (const r in ROWY) {
    if (RAILS.includes(r) && c % 6 === 0) continue;
    const o = { id: r + c, r, c, x: colX(c), y: ROWY[r] };
    HOLES.push(o); HOLE[o.id] = o;
  }
  /** The metal strip a hole belongs to: 'T12', 'B12', 'rp' … (split rails: 'rpL', 'rpR'). */
  const strip = (BB.strip = (id, split) => {
    const o = HOLE[id];
    if (!o) return null;
    return RAILS.includes(o.r) ? o.r + (split ? (o.c <= 15 ? 'L' : 'R') : '') : ('abcde'.includes(o.r) ? 'T' : 'B') + o.c;
  });
  BB.nearest = (x, y, max = 15) => {
    let best = null, d = max;
    for (const o of HOLES) { const q = Math.hypot(o.x - x, o.y - y); if (q < d) { d = q; best = o; } }
    return best;
  };
  const NAMES = { rp: 'top + rail', rn: 'top − rail', Rp: 'bottom + rail', Rn: 'bottom − rail' };
  BB.stripName = (id) => { const o = HOLE[id]; return RAILS.includes(o.r) ? 'the ' + NAMES[o.r] : 'strip ' + o.c + ('abcde'.includes(o.r) ? ', rows a–e' : ', rows f–j'); };
  BB.holeName = (id) => { const o = HOLE[id]; return RAILS.includes(o.r) ? NAMES[o.r] : id; };

  /* ------------------------------------------------------------------ parts */
  const dipPins = (n) => (c) => { const k = n / 2, p = []; for (let i = 0; i < k; i++) p.push('f' + (c + i)); for (let i = k - 1; i >= 0; i--) p.push('e' + (c + i)); return p; };
  const TYPES = (BB.TYPES = {
    wire: { name: 'Jumper wire', ends: 2 },
    res: { name: 'Resistor', ends: 2, vals: [100, 220, 330, 470, 1000, 2200, 4700, 10000, 47000, 100000, 330000, 1e6], v: 330 },
    led: { name: 'LED', ends: 2, polar: ['anode, the long leg (+)', 'cathode, the short leg (−)'] },
    cap: { name: 'Capacitor', ends: 2, vals: [100e-9, 1e-6, 10e-6, 47e-6, 100e-6, 470e-6], v: 100e-9, polar: ['+', '−'] },
    ldr: { name: 'Light-dependent resistor', ends: 2 },
    pot: { name: 'Potentiometer', v: 10000, vals: [1000, 10000, 100000], at: (c, r) => ['', '', ''].map((_, i) => r + (c + i)), span: 3 },
    npn: { name: 'NPN transistor (2N3904)', at: (c, r) => [0, 1, 2].map((i) => r + (c + i)), span: 3 },
    btn: { name: 'Push button', at: (c) => ['e' + c, 'f' + c, 'e' + (c + 2), 'f' + (c + 2)], span: 3 },
    ne555: { name: '555 timer', at: dipPins(8), span: 4 },
    nand: { name: '74HC00 quad NAND gate', at: dipPins(14), span: 7 },
  });
  BB.PINS = {
    ne555: ['GND', 'TRIG', 'OUT', 'RESET', 'CTRL', 'THRES', 'DISCH', 'VCC'],
    nand: ['1A', '1B', '1Y', '2A', '2B', '2Y', 'GND', '3Y', '3A', '3B', '4Y', '4A', '4B', 'VCC'],
    npn: ['E', 'B', 'C'], pot: ['end', 'wiper', 'end'],
  };
  const VF = { red: 1.95, yellow: 2.05, green: 2.2, blue: 3.0 };
  const fmt = (v, u) => EL.util.fmt(v, u, { notation: 'engineering' });
  BB.valueText = (q) => (q.t === 'res' || q.t === 'pot' ? fmt(q.v, 'Ω') : q.t === 'cap' ? fmt(q.v, 'F') : q.t === 'led' || q.t === 'wire' ? q.c || 'red' : '');
  BB.partName = (q) => { const v = BB.valueText(q), n = TYPES[q.t].name; return q.t === 'led' ? (v[0].toUpperCase() + v.slice(1) + ' LED') : q.t === 'wire' ? v[0].toUpperCase() + v.slice(1) + ' jumper' : v ? v + ' ' + n.toLowerCase() : n; };

  /** Which strips end up joined by metal: strips, jumpers, button contacts. */
  function nets(parts, o = {}) {
    const up = {};
    const find = (x) => { while (up[x] != null && up[x] !== x) x = up[x]; return x; };
    const join = (a, b) => { a = find(a); b = find(b); if (a !== b) up[a] = b; };
    const S = (id) => strip(id, o.split);
    parts.forEach((q) => {
      if (q.t === 'wire') join(S(q.p[0]), S(q.p[1]));
      if (q.t === 'btn') { join(S(q.p[0]), S(q.p[1])); join(S(q.p[2]), S(q.p[3])); if (q.on) join(S(q.p[0]), S(q.p[2])); }
    });
    return (id) => find(S(id));
  }
  BB.nets = nets;
  const ldrOhms = (BB.ldrOhms = (light) => Math.pow(10, 5.3 - 2.6 * Math.max(0, Math.min(1, light))));   // 200 kΩ dark … 500 Ω bright

  /* ----------------------------------------------------------------- solver */
  const VT = 0.02585, NVT = 0.06, IS_Q = 1e-14, BF = 150, BR = 2, GMIN = 1e-10, RS = 0.1;
  function gauss(A, b) {
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      if (Math.abs(A[p][i]) < 1e-18) A[p][i] = 1e-18;
      [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
      for (let k = i + 1; k < n; k++) {
        const f = A[k][i] / A[i][i];
        if (f) { for (let j = i; j < n; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i]; }
      }
    }
    for (let i = n - 1; i >= 0; i--) { for (let j = i + 1; j < n; j++) b[i] -= A[i][j] * b[j]; b[i] /= A[i][i]; }
    return b;
  }
  const limit = (v, old, vt, is) => { const vc = vt * Math.log(vt / (Math.SQRT2 * is)); if (v > vc && Math.abs(v - old) > 2 * vt) return old > 0 ? (v - old > 0 ? old + vt * Math.log(1 + (v - old) / vt) : Math.max(vc, old - 2 * vt)) : vt * Math.log(v / vt); return v; };

  /** o: {parts, v, on, split, light, supply:[+,−]}. solve(dt) advances the capacitors by dt (0: the settled DC state, capacitors open). */
  BB.Circuit = class {
    constructor(o) { this.mem = new Map(); this.V = {}; this.update(o); }
    update(o) {
      Object.assign(this, { v: 5, on: true, split: false, light: 0.7, supply: ['rp1', 'rn1'] }, o);
      const N = (this.net = nets(this.parts, this));
      const idx = (this.idx = {}); let n = 0;
      const g = N(this.supply[1]);
      idx[g] = -1; this.gnd = g;
      const use = (id) => { const k = N(id); if (!(k in idx)) idx[k] = n++; return idx[k]; };
      this.sp = use(this.supply[0]);
      this.els = this.parts.map((q) => ({ q, n: q.p.map(use) }));
      this.n = n;
      // a gate input is floating when nothing but gate inputs and open buttons touches its strip
      const drive = {};
      drive[N(this.supply[0])] = drive[g] = 1;
      const INP = [0, 1, 3, 4, 8, 9, 11, 12];
      this.parts.forEach((q) => { if (q.t !== 'wire' && q.t !== 'btn') q.p.forEach((id, i) => { if (!(q.t === 'nand' && INP.includes(i))) drive[N(id)] = 1; }); });
      this.floating = this.parts.some((q) => q.t === 'nand' && [0, 1].some((i) => !drive[N(q.p[i])]));
      this.driven = drive;
      this.x = new Array(n).fill(0).map((_, i) => (this.x && this.x[i]) || 0);
      this.dynamic = this.on && (this.floating || this.parts.some((q) => q.t === 'ne555' || q.t === 'cap'));
      return this;
    }
    m(q) { let m = this.mem.get(q); if (!m) this.mem.set(q, (m = { vd: 0, vbe: 0, vbc: 0, vc: 0, q: 0, lv: {} })); return m; }
    volt(k) { return k < 0 ? 0 : this.x[k]; }
    /** Voltage of a hole relative to the supply's − lead; null if the strip touches nothing. */
    at(id) { const k = this.idx[this.net(id)]; return k == null ? null : this.volt(k); }
    solve(dt = 0) {
      const n = this.n;
      let logic = 0;
      do {
        for (let it = 0; it < 120; it++) {
          const A = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n); r[i] = GMIN; return r; }), b = new Array(n).fill(0);
          const cond = (i, j, g) => { if (i >= 0) A[i][i] += g; if (j >= 0) A[j][j] += g; if (i >= 0 && j >= 0) { A[i][j] -= g; A[j][i] -= g; } };
          const src = (from, to, I) => { if (from >= 0) b[from] -= I; if (to >= 0) b[to] += I; };        // current I flows from → to through the element
          const gm = (i, j, c, d, g) => { [[i, 1], [j, -1]].forEach(([r, s]) => { if (r < 0) return; if (c >= 0) A[r][c] += s * g; if (d >= 0) A[r][d] -= s * g; }); };
          let moved = 0;
          const diode = (a, k, is, vt, m, key) => {
            const raw = this.volt(a) - this.volt(k), v = limit(raw, m[key], vt, is);
            moved = Math.max(moved, Math.abs(v - m[key])); m[key] = v;
            const e = Math.exp(Math.min(v / vt, 80)), g = (is / vt) * e + 1e-12, I = is * (e - 1);
            cond(a, k, g); src(a, k, I - g * v);
            return { g, e };
          };
          if (this.on) { cond(this.sp, -1, 1 / RS); src(-1, this.sp, this.v / RS); }
          this.els.forEach(({ q, n: p }) => {
            const m = this.m(q);
            if (q.t === 'res') cond(p[0], p[1], 1 / q.v);
            else if (q.t === 'ldr') cond(p[0], p[1], 1 / ldrOhms(this.light));
            else if (q.t === 'pot') { const x = Math.max(0.001, Math.min(0.999, q.pos == null ? 0.5 : q.pos)); cond(p[0], p[1], 1 / (q.v * x)); cond(p[1], p[2], 1 / (q.v * (1 - x))); }
            else if (q.t === 'led') { if (!q.burnt) diode(p[0], p[1], 0.01 * Math.exp(-(VF[q.c] || 1.95) / NVT), NVT, m, 'vd'); }
            else if (q.t === 'cap') { if (dt > 0) { const g = q.v / dt; cond(p[0], p[1], g); src(p[1], p[0], g * m.vc); } else cond(p[0], p[1], 1e-10); }
            else if (q.t === 'npn') {
              const [E, Bn, Cn] = p;
              const f = diode(Bn, E, IS_Q / BF, VT, m, 'vbe'), r = diode(Bn, Cn, IS_Q / BR, VT, m, 'vbc');
              const gf = (IS_Q / VT) * f.e, gr = (IS_Q / VT) * r.e, I = IS_Q * (f.e - r.e);
              gm(Cn, E, Bn, E, gf); gm(Cn, E, Bn, Cn, -gr); src(Cn, E, I - gf * m.vbe + gr * m.vbc);
            } else if (q.t === 'ne555') {
              const [G, , O, , ctl, , dis, V] = p;
              cond(V, ctl, 1 / 5000); cond(ctl, G, 1 / 10000); cond(V, G, 1 / 1700);
              if (m.pw && m.q) { cond(V, O, 1 / 25); src(V, O, -1.2 / 25); } else cond(O, G, 1 / 15);
              if (m.pw && !m.q) cond(dis, G, 1 / 15);
            } else if (q.t === 'nand') {
              cond(p[13], p[6], 1e-6);
              if (m.pw) [[2, 'a'], [5, 'b'], [7, 'c'], [10, 'd']].forEach(([o2, k]) => cond(p[o2], m.lv[k] === 0 ? p[6] : p[13], 1 / 40));
            }
          });
          const x = gauss(A, b);
          for (let i = 0; i < n; i++) moved = Math.max(moved, Math.abs(x[i] - this.x[i]));
          this.x = x;
          if (moved < 1e-6 && it > 1) break;
        }
      } while (this.logic() && ++logic < 8);
      if (dt > 0) this.els.forEach(({ q, n: p }) => { if (q.t === 'cap') this.m(q).vc = this.volt(p[0]) - this.volt(p[1]); });
      this.I = this.on ? (this.v - this.volt(this.sp)) / RS : 0;
      return this;
    }
    /** New states of the 555 and the gates; true when something changed. */
    logic() {
      let ch = false;
      this.els.forEach(({ q, n: p }) => {
        const m = this.m(q), v = (i) => this.volt(p[i]);
        const put = (o, k, x) => { if (o[k] !== x) { o[k] = x; ch = true; } };
        if (q.t === 'ne555') {
          const g = v(0), vcc = v(7) - g, up2 = v(4) - g;
          put(m, 'pw', vcc > 3);
          let s = m.q;
          if (!m.pw || v(3) - g < 0.7) s = 0; else if (v(1) - g < up2 / 2) s = 1; else if (v(5) - g > up2) s = 0;
          put(m, 'q', s);
        } else if (q.t === 'nand') {
          const g = v(6), vcc = v(13) - g;
          put(m, 'pw', vcc > 2);
          const hi = (i) => (this.driven[this.net(q.p[i])] ? v(i) - g > vcc / 2 : !!this.noise);
          [['a', 0, 1], ['b', 3, 4], ['c', 8, 9], ['d', 11, 12]].forEach(([k, a, b]) => put(m.lv, k, hi(a) && hi(b) ? 0 : 1));
        }
      });
      return ch;
    }
    /** Current through a two-lead part (first lead → second), or the collector current of a transistor. */
    amps(q) {
      const e = this.els.find((z) => z.q === q), m = this.m(q);
      if (!e) return 0;
      const d = this.volt(e.n[0]) - this.volt(e.n[1]);
      if (q.t === 'res') return d / q.v;
      if (q.t === 'ldr') return d / ldrOhms(this.light);
      if (q.t === 'led') return q.burnt ? 0 : 0.01 * Math.exp(-(VF[q.c] || 1.95) / NVT) * (Math.exp(Math.min(d / NVT, 80)) - 1);
      if (q.t === 'npn') return IS_Q * (Math.exp(Math.min(m.vbe / VT, 80)) - Math.exp(Math.min(m.vbc / VT, 80))) - (IS_Q / BR) * (Math.exp(Math.min(m.vbc / VT, 80)) - 1);
      return null;
    }
    leds() { return this.parts.filter((q) => q.t === 'led').map((q) => this.amps(q)); }
  };

  /** Resistance an ohmmeter reads between two holes with the power off: 0 = metal, Infinity = open. */
  BB.ohms = (o, a, b) => {
    const N = nets(o.parts, o), A0 = N(a), B0 = N(b);
    if (A0 === B0) return 0;
    const parts = o.parts.filter((q) => ['wire', 'btn', 'res', 'pot', 'ldr'].includes(q.t));
    const c = new BB.Circuit(Object.assign({}, o, { parts, on: false, supply: [a, b] }));
    const i = c.idx[A0], n = c.n;
    const A = Array.from({ length: n }, (_, k) => { const r = new Float64Array(n); r[k] = 1e-12; return r; }), y = new Array(n).fill(0);
    y[i] = 1e-6;
    c.els.forEach(({ q, n: p }) => {
      const cond = (s, t, g) => { if (s >= 0) A[s][s] += g; if (t >= 0) A[t][t] += g; if (s >= 0 && t >= 0) { A[s][t] -= g; A[t][s] -= g; } };
      if (q.t === 'res') cond(p[0], p[1], 1 / q.v);
      if (q.t === 'ldr') cond(p[0], p[1], 1 / ldrOhms(o.light == null ? 0.7 : o.light));
      if (q.t === 'pot') { const x = Math.max(0.001, Math.min(0.999, q.pos == null ? 0.5 : q.pos)); cond(p[0], p[1], 1 / (q.v * x)); cond(p[1], p[2], 1 / (q.v * (1 - x))); }
    });
    const r = gauss(A, y)[i] / 1e-6;
    return r > 2e7 ? Infinity : r;
  };

  /** One settled solution for checks: {leds (A), I (A), trip, floating, hot, c}. press: true holds every button, or a list of button indexes. */
  BB.test = (o, press, light) => {
    let k = 0;
    const map = new Map();
    const parts = o.parts.map((q) => { const z = Object.assign({}, q); if (q.t === 'btn') { z.on = Array.isArray(press) ? press.includes(k) : !!press; k++; } map.set(z, q); return z; });
    const c = new BB.Circuit(Object.assign({}, o, { parts, on: true, light: light == null ? o.light : light })).solve(0);
    return { leds: c.leds(), I: c.I, trip: c.I > 0.5, floating: c.floating, burnt: parts.some((q) => q.burnt), c };
  };

  /* ---------------------------------------------------------------- drawing */
  const O = '#20242c', METAL = '#cfd5de';
  const WIRE = (BB.WIRE = { red: '#e0463a', black: '#3a3f4a', blue: '#3f7fd6', green: '#3fa866', yellow: '#eebc2e', orange: '#ef8a35', white: '#eef0f4' });
  const LEDC = (BB.LEDC = { red: '#ef4b3f', yellow: '#f5c02f', green: '#3fbf68', blue: '#4a86f2' });
  const BAND = ['#23262d', '#8a4b2a', '#d8402f', '#ee8a2c', '#f0cf3a', '#3f9a55', '#3b6fc9', '#8a5cc0', '#8b919c', '#f4f5f7'];
  const xy = (id) => HOLE[id];
  const ln = (a, b, c, w) => `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const lead = (a, b) => ln(a, b, O, 5) + ln(a, b, METAL, 2.6);
  const pin = (a) => `<circle cx="${a.x}" cy="${a.y}" r="3.6" fill="${METAL}" stroke="${O}" stroke-width="1.6"/>`;
  const txt = (x, y, s, z = 11, c = '#f4f6f9', x2 = '') => `<text x="${x}" y="${y}" font-size="${z}" fill="${c}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="600" ${x2}>${s}</text>`;
  const bandsOf = (v) => { let e = 0, m = v; while (m >= 100) { m /= 10; e++; } while (m < 10) { m *= 10; e--; } m = Math.round(m); return [BAND[Math.floor(m / 10)], BAND[m % 10], e >= 0 ? BAND[e] : '#cfa23a', '#cfa23a']; };

  function drawPart(q, i, st = {}) {
    const p = q.p.map(xy);
    if (p.some((z) => !z)) return '';
    const a = p[0], b = p[1];
    let s = '';
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, L = Math.hypot(b.x - a.x, b.y - a.y), ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    if (q.t === 'wire') {
      const nx = -(b.y - a.y) / (L || 1), ny = (b.x - a.x) / (L || 1), k = Math.min(16, L * 0.1), d = `M${a.x} ${a.y}Q${mid.x + nx * k} ${mid.y + ny * k} ${b.x} ${b.y}`;
      s = `<path d="${d}" fill="none" stroke="${O}" stroke-width="8.5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${WIRE[q.c] || WIRE.red}" stroke-width="5.4" stroke-linecap="round"/>` + pin(a) + pin(b);
    } else if (q.t === 'res') {
      const w = Math.min(46, Math.max(18, L * 0.62)), h = 15, z = w / 46, c = bandsOf(q.v);
      s = lead(a, b) + pin(a) + pin(b) + `<g transform="translate(${mid.x} ${mid.y}) rotate(${Math.abs(ang) > 90 ? ang + 180 : ang})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="5" fill="#ecc994"/>` +
        [-15, -7, 1, 12].map((x, k) => `<rect x="${x * z - 2}" y="${-h / 2}" width="${4.4 * Math.max(z, 0.6)}" height="${h}" fill="${c[k]}"/>`).join('') +
        `<rect x="${-w / 2}" y="${h * 0.18}" width="${w}" height="${h * 0.32}" rx="3" fill="#000" opacity=".13"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="5" fill="none" stroke="${O}" stroke-width="2"/></g>`;
    } else if (q.t === 'led') {
      const c = q.burnt ? '#6d6a68' : LEDC[q.c] || LEDC.red, lit = st.lit ? st.lit(q) : 0;
      s = `<circle class="bb-glow" data-led="${i}" cx="${mid.x}" cy="${mid.y}" r="34" fill="${c}" opacity="${(lit * 0.42).toFixed(3)}"/>` + lead(a, b) + pin(a) + pin(b) +
        `<g transform="translate(${mid.x} ${mid.y}) rotate(${ang})"><path d="M10 -9.5A14 14 0 1 0 10 9.5Z" fill="${c}" stroke="${O}" stroke-width="2.2"/><circle class="bb-core" data-led="${i}" r="8" fill="#fff" opacity="${(0.12 + lit * 0.8).toFixed(3)}"/></g>` +
        (q.burnt ? `<path d="M${mid.x - 6} ${mid.y - 6}l12 12m0 -12l-12 12" stroke="#1c1e23" stroke-width="3"/>` : '') +
        (st.marks === false ? '' : `<text x="${a.x - (b.x - a.x) / (L || 1) * 11}" y="${a.y - (b.y - a.y) / (L || 1) * 11 + 4.5}" font-size="13" font-weight="700" text-anchor="middle" fill="#b3261e" font-family="Inter,Arial,sans-serif">+</text>`);
    } else if (q.t === 'cap') {
      s = lead(a, b) + pin(a) + pin(b);
      if (q.v >= 0.9e-6) s += `<g transform="translate(${mid.x} ${mid.y}) rotate(${ang})"><circle r="15" fill="#34487c" stroke="${O}" stroke-width="2.2"/><path d="M9.6 -11.5A15 15 0 0 1 9.6 11.5Z" fill="#dfe4ee"/><path d="M11.6 0h2.6" stroke="#34487c" stroke-width="2.4"/><circle r="9.5" fill="#c9d0da" stroke="${O}" stroke-width="1.4"/><path d="M-5 0H5M0 -5V5" stroke="#8a93a3" stroke-width="1.4"/><circle r="15" fill="none" stroke="${O}" stroke-width="2.2"/></g>`;
      else s += `<ellipse cx="${mid.x}" cy="${mid.y}" rx="12" ry="8.5" fill="#e39a4d" stroke="${O}" stroke-width="2"/>` + txt(mid.x, mid.y + 3.4, '104', 9, '#3b2410');
    } else if (q.t === 'ldr') {
      s = lead(a, b) + pin(a) + pin(b) + `<circle cx="${mid.x}" cy="${mid.y}" r="14" fill="#f1e6cf" stroke="${O}" stroke-width="2.2"/><path d="M${mid.x - 8} ${mid.y - 6}h14q3 0 3 3t-3 3h-12q-3 0-3 3t3 3h14" fill="none" stroke="#c2543a" stroke-width="2.4"/>`;
    } else if (q.t === 'pot') {
      const m = p[1], an = -135 + 270 * (q.pos == null ? 0.5 : q.pos);
      s = `<rect x="${p[0].x - 14}" y="${m.y - 30}" width="${p[2].x - p[0].x + 28}" height="38" rx="5" fill="#4f8fd0" stroke="${O}" stroke-width="2.2"/><circle cx="${m.x}" cy="${m.y - 13}" r="12.5" fill="#f3f5f8" stroke="${O}" stroke-width="2"/><path d="M${m.x} ${m.y - 13}V${m.y - 23}" stroke="#39404c" stroke-width="4" stroke-linecap="round" transform="rotate(${an} ${m.x} ${m.y - 13})"/>` + p.map(pin).join('');
    } else if (q.t === 'npn') {
      const m = p[1];
      s = `<path d="M${m.x - 25} ${m.y + 9}V${m.y - 3}A25 22 0 0 1 ${m.x + 25} ${m.y - 3}V${m.y + 9}Z" fill="#4d525e" stroke="${O}" stroke-width="2.2"/><path d="M${m.x - 25} ${m.y + 5}h50" stroke="#737a88" stroke-width="2"/>` + txt(m.x, m.y - 8, '2N3904', 9.5) + p.map(pin).join('') + ['E', 'B', 'C'].map((t, k) => txt(p[k].x, m.y + 21, t, 10, '#4b5262')).join('');
    } else if (q.t === 'btn') {
      const x1 = Math.min(...p.map((z) => z.x)), x2 = Math.max(...p.map((z) => z.x)), y1 = Math.min(...p.map((z) => z.y)), y2 = Math.max(...p.map((z) => z.y)), cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, w = Math.min(x2 - x1, 40), h = Math.min(y2 - y1, 40);
      const hw = Math.max(18, w / 2 + 1), hh = Math.max(17, h / 2 - 3);
      s = p.map((z) => lead(z, { x: z.x < cx ? cx - hw + 5 : cx + hw - 5, y: z.y < cy ? cy - hh + 5 : cy + hh - 5 }) + pin(z)).join('') + `<rect x="${cx - hw}" y="${cy - hh}" width="${hw * 2}" height="${hh * 2}" rx="4" fill="#c5cbd5" stroke="${O}" stroke-width="2.2"/><circle class="bb-cap" data-btn="${i}" cx="${cx}" cy="${cy}" r="${q.on ? 10.5 : 12}" fill="${q.on ? '#2b2f38' : '#4d525e'}" stroke="${O}" stroke-width="2.2"/>` + (q.on ? '' : `<path d="M${cx - 7} ${cy - 3}a7.5 7.5 0 0 1 5-5" stroke="#8b92a0" stroke-width="2" fill="none"/>`);
    } else if (q.t === 'ne555' || q.t === 'nand') {
      const n = p.length, xa = Math.min(...p.map((z) => z.x)), xb = Math.max(...p.map((z) => z.x)), y1 = ROWY.e + 5, y2 = ROWY.f - 5, m = (y1 + y2) / 2;
      s = p.map((z) => `<rect x="${z.x - 3.5}" y="${z.y < m ? z.y - 4 : y2 - 6}" width="7" height="${z.y < m ? y1 - z.y + 10 : z.y - y2 + 10}" rx="2" fill="${METAL}" stroke="${O}" stroke-width="1.5"/>`).join('') +
        `<rect x="${xa - 9}" y="${y1}" width="${xb - xa + 18}" height="${y2 - y1}" rx="4" fill="#454a56" stroke="${O}" stroke-width="2.2"/><path d="M${xa - 9} ${m - 6}a6 6 0 0 1 0 12z" fill="#22262e"/><circle cx="${xa}" cy="${y2 - 7}" r="2.6" fill="#c5cbd5"/>` + txt((xa + xb) / 2 + 3, m + 4.5, q.t === 'nand' ? '74HC00' : 'NE555', 13);
      void n;
    }
    return `<g class="bb-part${st.sel === i ? ' sel' : ''}" data-i="${i}">${s}</g>`;
  }
  BB.drawPart = drawPart;

  const HOLE_D = HOLES.map((o) => `M${o.x - 3.4} ${o.y - 3.4}h6.8v6.8h-6.8z`).join('');
  /** The bare board. o: {split, xray} */
  BB.boardSvg = (o = {}) => {
    const x1 = 14, x2 = BB.W - 14;
    const cols = Array.from({ length: COLS }, (_, i) => i + 1);
    const rl = (y, c) => (o.split ? `M${x1 + 14} ${y}H${colX(15) + 7}M${colX(16) - 3} ${y}H${x2 - 14}` : `M${x1 + 14} ${y}H${x2 - 14}`) + '|' + c;
    let s = `<rect x="6" y="6" width="${BB.W - 12}" height="${BB.H - 12}" rx="9" fill="#f6f5f1" stroke="#8d8f94" stroke-width="2"/>` +
      `<path d="M8 76H${BB.W - 8}M8 338H${BB.W - 8}" stroke="#dcdad3" stroke-width="2"/><rect x="8" y="200" width="${BB.W - 16}" height="14" fill="#dedcd4"/><path d="M8 200H${BB.W - 8}" stroke="#c3c1b9" stroke-width="2"/>`;
    [rl(20, '#d8402f'), rl(70, '#3b6fc9'), rl(344, '#d8402f'), rl(394, '#3b6fc9')].forEach((q) => { const [d, c] = q.split('|'); s += `<path d="${d}" stroke="${c}" stroke-width="2.4"/>`; });
    [[34, '+', '#c2362a'], [56, '−', '#2f5fb8'], [358, '+', '#c2362a'], [380, '−', '#2f5fb8']].forEach(([y, t, c]) => { s += txt(24, y + 5, t, 16, c) + txt(BB.W - 22, y + 5, t, 16, c); });
    s += 'abcdefghij'.split('').map((r) => txt(24, ROWY[r] + 4, r, 11.5, '#6d6f76') + txt(BB.W - 22, ROWY[r] + 4, r, 11.5, '#6d6f76')).join('');
    s += cols.filter((c) => c === 1 || c % 5 === 0).map((c) => txt(colX(c), 87, c, 10.5, '#6d6f76') + txt(colX(c), 334, c, 10.5, '#6d6f76')).join('');
    if (o.xray) s += BB.stripsSvg(o);
    return s + `<path d="${HOLE_D}" fill="#3b3e45"/>`;
  };
  BB.stripsSvg = (o = {}) => {
    const st = 'fill="#d9a441" fill-opacity=".55" stroke="#a87414" stroke-width="1.4"';
    let s = '';
    for (let c = 1; c <= COLS; c++) s += `<rect x="${colX(c) - 7}" y="${ROWY.a - 9}" width="14" height="${ROWY.e - ROWY.a + 18}" rx="4" ${st}/><rect x="${colX(c) - 7}" y="${ROWY.f - 9}" width="14" height="${ROWY.j - ROWY.f + 18}" rx="4" ${st}/>`;
    RAILS.forEach((r) => (o.split ? [[1, 15], [16, 30]] : [[1, 30]]).forEach(([a, b]) => { s += `<rect x="${colX(a) - 9}" y="${ROWY[r] - 7}" width="${colX(b) - colX(a) + 18}" height="14" rx="4" ${st}/>`; }));
    return s;
  };
  /** Rings around every hole joined to `id` by metal. */
  BB.netSvg = (o, id, color = '#12a150') => { const N = nets(o.parts || [], o), k = N(id); return HOLES.filter((q) => N(q.id) === k).map((q) => `<circle cx="${q.x}" cy="${q.y}" r="7" fill="${color}" fill-opacity=".28" stroke="${color}" stroke-width="2"/>`).join(''); };

  /** A still picture of a board for figures and questions. o: {parts, split, xray, net, v, press, light, power:false, crop:[c1, c2, 'top'|'all'], supply, label} */
  BB.figure = (o) => {
    const all = Object.assign({ parts: [], supply: ['rp1', 'rn1'], light: 0.7 }, o);
    let lit = null;
    if (o.power !== false) { const t = BB.test(all, o.press); const I = {}; let k = 0; all.parts.forEach((q, i) => { if (q.t === 'led') I[i] = t.trip ? 0 : t.leds[k++]; }); lit = (q) => BB.glow(I[all.parts.indexOf(q)]); }
    const [c1, c2, part] = o.crop || [1, 30, 'all'];
    const x = c1 === 1 ? 0 : colX(c1) - 16, w = (c2 === 30 ? BB.W : colX(c2) + 16) - x, h = part === 'top' ? 206 : BB.H;
    const body = BB.boardSvg(o) + (o.net ? [].concat(o.net).map((n, i) => BB.netSvg(all, n, ['#12a150', '#c2362a', '#2f5fb8', '#b8860b', '#8a5cc0'][i % 5])).join('') : '') +
      [...all.parts.keys()].sort((a, b) => (all.parts[a].t === 'wire') - (all.parts[b].t === 'wire')).map((i) => drawPart(all.parts[i], i, { lit, marks: o.marks })).join('') + (o.over || '');
    return `<svg viewBox="${x} 0 ${w} ${h}" role="img" aria-label="${EL.util.esc(o.label || 'Breadboard')}" style="width:100%;max-width:${Math.round(w * 1.15)}px;display:block;margin:0 auto">${body}</svg>`;
  };
  /** Brightness 0…1 for a current in amperes. */
  BB.glow = (I) => (I > 5e-5 ? Math.min(1, Math.pow(I / 0.014, 0.45)) : 0);
})();
