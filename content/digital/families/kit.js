/* Digital → Implementation technology, Stage 8 (TTL, ECL and the logic families; gate outputs and
 * interfacing; troubleshooting). Shared helpers for the sims, lessons and exercises in this folder.
 * Everything hangs off EL.famKit:
 *   F.FAM / F.FAM_ORDER   datasheet figures of the logic families (worst-case levels and currents,
 *                         typical delay and power), used by the fan-out sim, the lesson tables and the
 *                         practice generators, so every number comes from one place
 *   F.pdp(fam)            speed–power product in joules (CMOS: at 1 MHz with a 15 pF load)
 *   F.svg                 theme-aware SVG helpers for lesson figures: text with _{sub} and ~{bar},
 *                         resistors, diodes, NPN (multi-emitter) and MOSFET symbols, gates, ground, rails
 *   F.npn(g, …)           an NPN transistor on a canvas, any of four orientations, one or two emitters
 *   F.panel / F.alpha     small canvas helpers
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const F = (EL.famKit = EL.famKit || {});
  const TAU = Math.PI * 2;

  /* ------------------------------------------------------------------ family data
   * Levels are the guaranteed (worst-case) datasheet limits at the rated output current: 5 V CMOS
   * families at V_CC = 4.5 V, LVC at 3.0 V. Currents are magnitudes. Delay and power are typical
   * single-gate figures (power for bipolar families: average of the HIGH and LOW supply currents;
   * for CMOS, Cpd is the datasheet power-dissipation capacitance used in P = (Cpd + C_L)·V²·f). */
  F.FAM = {
    std: { id: 'std', short: '74', name: '74 standard TTL', tech: 'TTL', vcc: 5, VIH: 2.0, VIL: 0.8, VOH: 2.4, VOL: 0.4, IIH: 40e-6, IIL: 1.6e-3, IOH: 0.4e-3, IOL: 16e-3, tpd: 10e-9, P: 10e-3, cin: 3e-12 },
    s: { id: 's', short: '74S', name: '74S Schottky TTL', tech: 'TTL', vcc: 5, VIH: 2.0, VIL: 0.8, VOH: 2.7, VOL: 0.5, IIH: 50e-6, IIL: 2.0e-3, IOH: 1e-3, IOL: 20e-3, tpd: 3e-9, P: 19e-3, cin: 3e-12 },
    ls: { id: 'ls', short: '74LS', name: '74LS low-power Schottky', tech: 'TTL', vcc: 5, VIH: 2.0, VIL: 0.8, VOH: 2.7, VOL: 0.5, IIH: 20e-6, IIL: 0.4e-3, IOH: 0.4e-3, IOL: 8e-3, tpd: 9.5e-9, P: 2e-3, cin: 3e-12 },
    als: { id: 'als', short: '74ALS', name: '74ALS advanced low-power Schottky', tech: 'TTL', vcc: 5, VIH: 2.0, VIL: 0.8, VOH: 2.5, VOL: 0.5, IIH: 20e-6, IIL: 0.1e-3, IOH: 0.4e-3, IOL: 8e-3, tpd: 4e-9, P: 1.2e-3, cin: 3e-12 },
    f: { id: 'f', short: '74F', name: '74F fast TTL', tech: 'TTL', vcc: 5, VIH: 2.0, VIL: 0.8, VOH: 2.5, VOL: 0.5, IIH: 20e-6, IIL: 0.6e-3, IOH: 1e-3, IOL: 20e-3, tpd: 3.5e-9, P: 4e-3, cin: 3e-12 },
    hc: { id: 'hc', short: '74HC', name: '74HC high-speed CMOS', tech: 'CMOS', vcc: 4.5, VIH: 3.15, VIL: 1.35, VOH: 3.84, VOL: 0.33, IIH: 1e-6, IIL: 1e-6, IOH: 4e-3, IOL: 4e-3, tpd: 9e-9, Cpd: 22e-12, cin: 3.5e-12 },
    hct: { id: 'hct', short: '74HCT', name: '74HCT (TTL-level inputs)', tech: 'CMOS', vcc: 4.5, VIH: 2.0, VIL: 0.8, VOH: 3.84, VOL: 0.33, IIH: 1e-6, IIL: 1e-6, IOH: 4e-3, IOL: 4e-3, tpd: 12e-9, Cpd: 24e-12, cin: 3.5e-12 },
    ac: { id: 'ac', short: '74AC', name: '74AC advanced CMOS', tech: 'CMOS', vcc: 4.5, VIH: 3.15, VIL: 1.35, VOH: 3.76, VOL: 0.44, IIH: 1e-6, IIL: 1e-6, IOH: 24e-3, IOL: 24e-3, tpd: 5e-9, Cpd: 30e-12, cin: 4.5e-12 },
    act: { id: 'act', short: '74ACT', name: '74ACT (TTL-level inputs)', tech: 'CMOS', vcc: 4.5, VIH: 2.0, VIL: 0.8, VOH: 3.76, VOL: 0.44, IIH: 1e-6, IIL: 1e-6, IOH: 24e-3, IOL: 24e-3, tpd: 6e-9, Cpd: 30e-12, cin: 4.5e-12 },
    lvc: { id: 'lvc', short: '74LVC', name: '74LVC 3.3 V CMOS', tech: 'CMOS', vcc: 3.0, VIH: 2.0, VIL: 0.8, VOH: 2.2, VOL: 0.55, IIH: 5e-6, IIL: 5e-6, IOH: 24e-3, IOL: 24e-3, tpd: 3e-9, Cpd: 10e-12, cin: 5e-12, tolerant5: true },
  };
  F.FAM_ORDER = ['std', 's', 'ls', 'als', 'f', 'hc', 'hct', 'ac', 'act', 'lvc'];
  F.TTL_ORDER = ['std', 's', 'ls', 'als', 'f'];
  /** Power of one gate: bipolar families from the table; CMOS at f with load C_L and the nominal supply. */
  F.power = (fam, f = 1e6, CL = 15e-12) => (fam.P != null ? fam.P : (fam.Cpd + CL) * Math.pow(fam.vcc > 4 ? 5 : 3.3, 2) * f);
  F.pdp = (fam) => F.power(fam) * fam.tpd;
  /** DC fan-out of a driver into loads of one family: {high, low, n} (n = the smaller, whole loads). */
  F.fanout = (drv, load) => {
    const high = drv.IOH / load.IIH;
    const low = drv.IOL / load.IIL;
    return { high, low, n: Math.floor(Math.min(high, low) + 1e-9) };
  };
  F.margins = (drv, load) => ({ H: drv.VOH - load.VIH, L: load.VIL - drv.VOL });

  /* ------------------------------------------------------------------ number formats */
  const trim = (s) => s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  /** Engineering format without the site formatter: 0.0004 A → '0.4 mA'. */
  F.eng = function (v, unit, sig = 3) {
    if (!isFinite(v)) return '—';
    if (v === 0) return '0 ' + unit;
    const a = Math.abs(v);
    const P = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'], [1e-15, 'f']];
    let k = P.find(([m]) => a >= m * 0.9995) || P[P.length - 1];
    if (unit === 's' && k[0] > 1) k = [1, ''];
    const x = v / k[0];
    return trim(x.toPrecision(sig)) + ' ' + k[1] + unit;
  };
  F.v = (x, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d) + ' V';
  F.alpha = (c, a) => {
    const s = String(c || '').trim();
    let m = s.match(/^#([0-9a-f]{6})$/i);
    if (m) {
      const n = parseInt(m[1], 16);
      return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    m = s.match(/^#([0-9a-f]{3})$/i);
    if (m) {
      const h = m[1].split('').map((x) => parseInt(x + x, 16));
      return 'rgba(' + h[0] + ',' + h[1] + ',' + h[2] + ',' + a + ')';
    }
    m = s.match(/^rgba?\(([^)]+)\)$/i);
    if (m) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')';
    }
    return s;
  };

  /* ------------------------------------------------------------------ canvas: panels and transistors */
  /** A rounded panel with an optional small-caps title. */
  F.panel = function (g, x, y, w, h, T, o = {}) {
    g.save();
    g.fillStyle = o.fill || F.alpha(T.panel, 0.9);
    g.strokeStyle = o.stroke || T.line;
    g.lineWidth = 1.2;
    D.roundRect(g, x, y, w, h, 8);
    g.fill();
    g.stroke();
    g.restore();
    if (o.title) D.label(g, o.title, x + 10, y + 13, { size: 10.5, bold: true, color: T.muted, raw: true });
  };

  /**
   * An NPN transistor at (x, y) with circle radius s. o: {rot: 0 | 90 | 180 | 270 (clockwise),
   * emitters: 1 | 2, glow: 0..1, color, label}. At rot 0 the base is on the left, the collector up and
   * the emitter down; rot 90 puts the base on top, the collector right and the emitters left.
   * Returns the lead ends (where wires attach): {b, c, e: [[x, y], …]}.
   */
  F.npn = function (g, x, y, s, T, o = {}) {
    const rot = ((o.rot || 0) % 360) * (Math.PI / 180);
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const P = (px, py) => [x + px * cs - py * sn, y + px * sn + py * cs];
    const col = o.color || T.wire;
    const ne = o.emitters || 1;
    const bx = -s * 0.3;
    g.save();
    if (o.glow > 0.02) {
      const gr = g.createRadialGradient(x, y, s * 0.2, x, y, s * 1.8);
      gr.addColorStop(0, F.alpha(T.glow, 0.6 * Math.min(1, o.glow)));
      gr.addColorStop(1, F.alpha(T.glow, 0));
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, s * 1.8, 0, TAU);
      g.fill();
    }
    g.strokeStyle = col;
    g.fillStyle = o.fill || T.simBg;
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(x, y, s, 0, TAU);
    g.fill();
    g.stroke();
    const seg = (pts, w) => {
      g.lineWidth = w || 2.2;
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.stroke();
    };
    g.lineCap = 'round';
    // base lead and bar
    seg([P(-s - 10, 0), P(bx, 0)]);
    seg([P(bx, -s * 0.52), P(bx, s * 0.52)], 3.6);
    // collector
    const cx = s * 0.42;
    seg([P(bx, -s * 0.22), P(cx, -s * 0.62), P(cx, -s - 10)]);
    // emitter(s), each with an arrow pointing out of the transistor
    const ends = [];
    const ems = ne === 1 ? [[s * 0.22, cx, s * 0.62]] : [[s * 0.14, cx, s * 0.56], [s * 0.4, s * 0.02, s * 0.86]];
    ems.forEach(([y0, ex, ey]) => {
      seg([P(bx, y0), P(ex, ey), P(ex, s + 10)]);
      const a = Math.atan2(ey - y0, ex - bx);
      const tip = [ex - Math.cos(a) * 1.5, ey - Math.sin(a) * 1.5];
      const hl = Math.max(6, s * 0.3);
      const p1 = [tip[0] - hl * Math.cos(a - 0.45), tip[1] - hl * Math.sin(a - 0.45)];
      const p2 = [tip[0] - hl * Math.cos(a + 0.45), tip[1] - hl * Math.sin(a + 0.45)];
      g.fillStyle = col;
      g.beginPath();
      const q = [P(tip[0], tip[1]), P(p1[0], p1[1]), P(p2[0], p2[1])];
      g.moveTo(q[0][0], q[0][1]);
      g.lineTo(q[1][0], q[1][1]);
      g.lineTo(q[2][0], q[2][1]);
      g.closePath();
      g.fill();
      ends.push(P(ex, s + 10));
    });
    g.restore();
    return { b: P(-s - 10, 0), c: P(cx, -s - 10), e: ends };
  };

  /**
   * An n-channel enhancement MOSFET at (x, y), size s: gate on the left, drain up, source down.
   * o: {glow, color, p: true for p-channel (arrow pointing out, body tied to the upper lead, which is
   * then the source), flip: true to put the gate on the right}. Returns lead ends {g, d, s}: d is the
   * upper lead and s the lower, whatever the channel type.
   */
  F.nmos = function (g, x, y, s, T, o = {}) {
    const col = o.color || T.wire;
    g.save();
    if (o.flip) {
      g.translate(2 * x, 0);
      g.scale(-1, 1);
    }
    if (o.glow > 0.02) {
      const gr = g.createRadialGradient(x, y, s * 0.2, x, y, s * 1.7);
      gr.addColorStop(0, F.alpha(T.glow, 0.6 * Math.min(1, o.glow)));
      gr.addColorStop(1, F.alpha(T.glow, 0));
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, s * 1.7, 0, TAU);
      g.fill();
    }
    g.strokeStyle = col;
    g.fillStyle = col;
    g.lineCap = 'round';
    const ln = (pts, w) => {
      g.lineWidth = w || 2.2;
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.stroke();
    };
    const xg = x - s * 0.45, xc = x - s * 0.22, xs = x + s * 0.45;
    // gate plate and lead
    ln([[xg, y - s * 0.6], [xg, y + s * 0.6]], 2.4);
    ln([[x - s - 8, y], [xg, y]]);
    // channel: three segments (enhancement)
    [-0.62, -0.1, 0.42].forEach((t) => ln([[xc, y + t * s], [xc, y + (t + 0.2) * s]], 3));
    // drain, source and body connections
    ln([[xc, y - s * 0.52], [xs, y - s * 0.52], [xs, y - s - 8]]);
    ln([[xc, y + s * 0.52], [xs, y + s * 0.52], [xs, y + s + 8]]);
    // the body is tied to the source: the lower lead of an n-channel, the upper lead (the supply side) of a p-channel
    ln([[xc, y], [xs, y], [xs, y + (o.p ? -1 : 1) * s * 0.52]]);
    // arrow on the body connection: into the channel for n-channel
    const ax = o.p ? xs - 3 : xc + 2, dir = o.p ? 1 : -1;
    g.beginPath();
    g.moveTo(ax, y);
    g.lineTo(ax - dir * s * 0.28, y - s * 0.16);
    g.lineTo(ax - dir * s * 0.28, y + s * 0.16);
    g.closePath();
    g.fill();
    g.restore();
    const fx = (px) => (o.flip ? 2 * x - px : px);
    return { g: [fx(x - s - 8), y], d: [fx(xs), y - s - 8], s: [fx(xs), y + s + 8] };
  };

  /* ------------------------------------------------------------------ SVG helpers for lesson figures */
  const S = (F.svg = {});
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const r1 = (v) => Math.round(v * 10) / 10;
  /** Text markup: _{sub} or _x for a subscript, ~{X} for an overbar (drawn with text-decoration). */
  S.mark = function (t) {
    let out = '';
    String(t).replace(/_\{([^}]*)\}|_(.)|~\{([^}]*)\}|([^_~]+|[_~])/g, (m, sb, sc, bar, a) => {
      if (a != null) out += esc(a);
      else if (bar != null) out += '<tspan style="text-decoration:overline">' + esc(bar) + '</tspan>';
      else out += '<tspan dy="3.5" style="font-size:0.74em">' + esc(sb != null ? sb : sc) + '</tspan><tspan dy="-3.5">​</tspan>';
      return m;
    });
    return out;
  };
  S.open = (W, H, label) => '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc(label) + '">';
  S.close = () => '</svg>';
  /** o: {size, w (weight), col, anchor, mono, raw} */
  S.text = (x, y, t, o = {}) =>
    '<text x="' + r1(x) + '" y="' + r1(y) + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') +
    ' style="font:' + (o.w || 600) + ' ' + (o.size || 12) + 'px ' + (o.mono ? 'var(--font-mono)' : 'var(--font-body)') + ';fill:' + (o.col || 'var(--c-ink)') + '">' + (o.raw ? esc(t) : S.mark(t)) + '</text>';
  S.line = (x1, y1, x2, y2, o = {}) =>
    '<line x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) + '" style="stroke:' + (o.col || 'var(--c-wire)') + ';stroke-width:' + (o.w || 1.8) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + ';stroke-linecap:round"/>';
  S.poly = (pts, o = {}) =>
    '<polyline points="' + pts.map((p) => r1(p[0]) + ',' + r1(p[1])).join(' ') + '" style="fill:' + (o.fill || 'none') + ';stroke:' + (o.col || 'var(--c-wire)') + ';stroke-width:' + (o.w || 1.8) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + ';stroke-linejoin:round;stroke-linecap:round"/>';
  S.path = (d, o = {}) => '<path d="' + d + '" style="fill:' + (o.fill || 'none') + ';stroke:' + (o.col || 'var(--c-wire)') + ';stroke-width:' + (o.w || 1.8) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + ';stroke-linejoin:round;stroke-linecap:round' + (o.op != null ? ';opacity:' + o.op : '') + '"/>';
  S.rect = (x, y, w, h, o = {}) =>
    '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="' + (o.r == null ? 6 : o.r) + '" style="fill:' + (o.fill || 'var(--c-panel)') + ';stroke:' + (o.col || 'var(--c-line)') + ';stroke-width:' + (o.w || 1.4) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + (o.op != null ? ';fill-opacity:' + o.op : '') + '"/>';
  S.circle = (x, y, r, o = {}) => '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r + '" style="fill:' + (o.fill || 'var(--c-panel)') + ';stroke:' + (o.col || 'var(--c-wire)') + ';stroke-width:' + (o.w || 1.8) + '"/>';
  S.dot = (x, y, o = {}) => '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + (o.r || 3.2) + '" style="fill:' + (o.col || 'var(--c-wire)') + '"/>';
  S.arrow = (x1, y1, x2, y2, o = {}) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const hd = o.head || 7;
    const col = o.col || 'var(--c-ink)';
    const tri = (x, y, ang) => '<polygon points="' + r1(x) + ',' + r1(y) + ' ' + r1(x - hd * Math.cos(ang - 0.42)) + ',' + r1(y - hd * Math.sin(ang - 0.42)) + ' ' + r1(x - hd * Math.cos(ang + 0.42)) + ',' + r1(y - hd * Math.sin(ang + 0.42)) + '" style="fill:' + col + '"/>';
    let s = S.line(x1, y1, x2 - Math.cos(a) * hd * 0.7, y2 - Math.sin(a) * hd * 0.7, { col, w: o.w || 1.6, dash: o.dash });
    s += tri(x2, y2, a);
    if (o.both) s += tri(x1, y1, a + Math.PI);
    return s;
  };
  /** Zig-zag resistor between two points; o: {col, label, lx, ly, anchor, len}. */
  S.res = (x1, y1, x2, y2, o = {}) => {
    const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
    const b = Math.min(o.len || 40, L), lead = (L - b) / 2;
    const P = (u, v) => [x1 + Math.cos(a) * u - Math.sin(a) * v, y1 + Math.sin(a) * u + Math.cos(a) * v];
    const pts = [P(0, 0), P(lead, 0)];
    for (let i = 0; i < 6; i++) {
      pts.push(P(lead + ((i + 0.25) * b) / 6, i % 2 ? 6 : -6));
      pts.push(P(lead + ((i + 0.75) * b) / 6, i % 2 ? -6 : 6));
    }
    pts.push(P(lead + b, 0), P(L, 0));
    let s = S.poly(pts, { col: o.col || 'var(--c-wire)', w: 1.8 });
    if (o.label) s += S.text(o.lx != null ? o.lx : (x1 + x2) / 2 + 10, o.ly != null ? o.ly : (y1 + y2) / 2 + 4, o.label, { size: o.size || 11.5, anchor: o.anchor, col: o.lcol || 'var(--c-ink)' });
    return s;
  };
  /** Capacitor between two points (plates across the line). */
  S.cap = (x1, y1, x2, y2, o = {}) => {
    const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), gap = 6, pl = 11;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const P = (u, v) => [mx + Math.cos(a) * u - Math.sin(a) * v, my + Math.sin(a) * u + Math.cos(a) * v];
    const col = o.col || 'var(--c-wire)';
    let s = S.poly([[x1, y1], P(-gap / 2, 0)], { col }) + S.poly([P(gap / 2, 0), [x2, y2]], { col });
    s += S.poly([P(-gap / 2, -pl), P(-gap / 2, pl)], { col, w: 2.4 }) + S.poly([P(gap / 2, -pl), P(gap / 2, pl)], { col, w: 2.4 });
    void L;
    return s;
  };
  /** Diode from anode (x1, y1) to cathode (x2, y2); o: {led, schottky, col, fill}. */
  S.diode = (x1, y1, x2, y2, o = {}) => {
    const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), b = 18, lead = (L - b) / 2;
    const P = (u, v) => [x1 + Math.cos(a) * u - Math.sin(a) * v, y1 + Math.sin(a) * u + Math.cos(a) * v];
    const col = o.col || 'var(--c-wire)';
    let s = S.poly([[x1, y1], P(lead, 0)], { col }) + S.poly([P(lead + b, 0), [x2, y2]], { col });
    const t = [P(lead, -8), P(lead, 8), P(lead + b * 0.85, 0)];
    s += '<polygon points="' + t.map((p) => r1(p[0]) + ',' + r1(p[1])).join(' ') + '" style="fill:' + (o.fill || 'var(--c-panel)') + ';stroke:' + col + ';stroke-width:1.8;stroke-linejoin:round"/>';
    const c = lead + b * 0.85;
    if (o.schottky) s += S.poly([P(c + 4, -4), P(c + 4, -8), P(c, -8), P(c, 8), P(c - 4, 8), P(c - 4, 4)], { col, w: 2 });
    else s += S.poly([P(c, -8), P(c, 8)], { col, w: 2.2 });
    if (o.led) {
      [0, 7].forEach((d) => {
        const p0 = P(lead + 4 + d, -11), p1 = P(lead + 12 + d, -21);
        s += S.arrow(p0[0], p0[1], p1[0], p1[1], { col: o.lcol || 'var(--c-warn)', w: 1.4, head: 5 });
      });
    }
    return s;
  };
  /**
   * NPN symbol at (x, y), radius r. o: {rot: 0 | 90 | 180 | 270, emitters: 1 | 2, col, glow}
   * Returns {svg, b, c, e: [[x, y]…]} — lead ends.
   */
  S.npn = (x, y, r, o = {}) => {
    const rot = ((o.rot || 0) % 360) * (Math.PI / 180), cs = Math.cos(rot), sn = Math.sin(rot);
    const P = (px, py) => [x + px * cs - py * sn, y + px * sn + py * cs];
    const col = o.col || 'var(--c-wire)';
    const bx = -r * 0.3, cx = r * 0.42;
    let s = '';
    if (o.glow) s += '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r * 1.45 + '" style="fill:var(--c-glow);fill-opacity:0.28;stroke:none"/>';
    s += S.circle(x, y, r, { col, w: 1.5, fill: 'var(--c-panel)' });
    s += S.poly([P(-r - 8, 0), P(bx, 0)], { col });
    s += S.poly([P(bx, -r * 0.52), P(bx, r * 0.52)], { col, w: 3.2 });
    s += S.poly([P(bx, -r * 0.22), P(cx, -r * 0.62), P(cx, -r - 8)], { col });
    const ne = o.emitters || 1;
    const ems = ne === 1 ? [[r * 0.22, cx, r * 0.62]] : [[r * 0.14, cx, r * 0.56], [r * 0.4, r * 0.02, r * 0.86]];
    const e = [];
    ems.forEach(([y0, ex, ey]) => {
      s += S.poly([P(bx, y0), P(ex, ey), P(ex, r + 8)], { col });
      const a = Math.atan2(ey - y0, ex - bx), hl = 6;
      const tip = [ex - Math.cos(a), ey - Math.sin(a)];
      const q = [P(tip[0], tip[1]), P(tip[0] - hl * Math.cos(a - 0.45), tip[1] - hl * Math.sin(a - 0.45)), P(tip[0] - hl * Math.cos(a + 0.45), tip[1] - hl * Math.sin(a + 0.45))];
      s += '<polygon points="' + q.map((p) => r1(p[0]) + ',' + r1(p[1])).join(' ') + '" style="fill:' + col + '"/>';
      e.push(P(ex, r + 8));
    });
    return { svg: s, b: P(-r - 8, 0), c: P(cx, -r - 8), e };
  };
  /**
   * Enhancement N-channel MOSFET, gate on the left, drain up, source down; (x, y) = channel center.
   * Returns {svg, g, d, s}. o: {col, body: true draws the body diode}
   */
  S.nmos = (x, y, o = {}) => {
    const col = o.col || 'var(--c-wire)';
    let s = '';
    s += S.poly([[x - 26, y], [x - 9, y]], { col });
    s += S.poly([[x - 9, y - 13], [x - 9, y + 13]], { col, w: 2.4 });
    [-10, 0, 10].forEach((dy) => (s += S.poly([[x - 4, y + dy - 4], [x - 4, y + dy + 4]], { col, w: 2.6 })));
    s += S.poly([[x - 4, y - 10], [x + 10, y - 10], [x + 10, y - 26]], { col });
    s += S.poly([[x - 4, y + 10], [x + 10, y + 10], [x + 10, y + 26]], { col });
    s += S.poly([[x - 4, y], [x + 10, y], [x + 10, y + 10]], { col });
    s += '<polygon points="' + (x - 3) + ',' + y + ' ' + (x + 4) + ',' + (y - 4) + ' ' + (x + 4) + ',' + (y + 4) + '" style="fill:' + col + '"/>';
    if (o.body) {
      s += S.poly([[x + 10, y - 18], [x + 22, y - 18]], { col, w: 1.4 }) + S.poly([[x + 10, y + 18], [x + 22, y + 18]], { col, w: 1.4 });
      s += S.diode(x + 22, y + 18, x + 22, y - 18, { col });
    }
    return { svg: s, g: [x - 26, y], d: [x + 10, y - 26], s: [x + 10, y + 26] };
  };
  S.ground = (x, y, o = {}) => {
    const col = o.col || 'var(--c-wire)';
    return S.line(x, y, x, y + 7, { col }) + S.line(x - 10, y + 7, x + 10, y + 7, { col, w: 2 }) + S.line(x - 6, y + 11, x + 6, y + 11, { col, w: 2 }) + S.line(x - 2.5, y + 15, x + 2.5, y + 15, { col, w: 2 });
  };
  /** A supply terminal: a short bar with a label above. */
  S.rail = (x, y, label, o = {}) => S.line(x - 9, y, x + 9, y, { col: o.col || 'var(--c-wire)', w: 2.4 }) + S.text(x, y - 7, label, { anchor: 'middle', size: o.size || 11.5, col: o.lcol || 'var(--c-ink)' });
  S.term = (x, y, o = {}) => S.circle(x, y, 3.4, { col: o.col || 'var(--c-wire)', fill: 'var(--c-panel)', w: 1.6 });
  /** Logic gate (borrows the shape from the logic2 kit so every figure on the site matches). */
  S.gate = (type, x, y, w, h, o = {}) => EL.logic2Kit.svg.gate(type, x, y, w, h, Object.assign({ color: o.col || 'var(--c-ink)' }, o));
  /** Tri-state buffer pointing right, enable from above (bubble if active-low). Returns {svg, in, out, en}. */
  S.tri = (x, y, w, h, o = {}) => {
    const col = o.col || 'var(--c-ink)';
    let s = '<path d="M' + x + ',' + (y - h / 2) + ' L' + (x + w) + ',' + y + ' L' + x + ',' + (y + h / 2) + ' Z" style="fill:var(--c-panel);stroke:' + col + ';stroke-width:1.8;stroke-linejoin:round"/>';
    const ex = x + w * 0.5, ey = y - h / 4 - 1;
    let en = [ex, ey];
    if (o.activeLow) {
      s += S.circle(ex, ey - 4.5, 4.5, { col, w: 1.6 });
      en = [ex, ey - 9];
    }
    if (o.label) s += S.text(x + w * 0.32, y + 4, o.label, { anchor: 'middle', size: 10, col: 'var(--c-muted)' });
    return { svg: s, in: [x, y], out: [x + w, y], en };
  };
  S.wrap = (W, H, label, body) => S.open(W, H, label) + body + S.close();

  /* ------------------------------------------------------------------ lesson figures (F.fig)
   * F.fig(W, H, ariaLabel) returns the push-style builder of EL.semiKit.fig (b.wire, b.line, b.rect, b.circle,
   * b.res, b.cap, b.diode, b.coil, b.sw, b.nmos, b.gnd, b.term, b.dot, b.arrow, b.axes, b.curve, b.raw; b.svg()
   * gives the finished string; colors in b.C) with what the figures of this folder need on top, so that they look
   * like the semiconductor and logic lessons:
   *   b.t          text with _{sub}, ^{sup} and ~{overbar}; q: {sz, c, a: 'l' | 'r', b: 0 | 2 (weight), mono, halo}
   *   b.title / b.note   bold title and muted note (centered unless q.a says otherwise)
   *   b.panel      outlined panel with a title           b.vcc / b.rail   supply bar / long supply rail
   *   b.npn        NPN symbol: {s, rot, flip, emitters: 2, schottky, on, off}, returns the lead ends {b, c, e: […]}
   *   b.sdiode     Schottky diode                        b.gate      gate symbol of EL.dlogic.svg (returns its pins)
   *   b.tri        tri-state buffer with its enable pin  b.chip      IC body with a name
   *   b.flow       a current path: translucent band with arrowheads
   *   b.ladder     output levels of a driver beside the input levels of a receiver, with the two noise margins
   *   b.plot       log or linear plot frame of EL.logic2Kit.fig.plot (its methods return fragments for b.raw)
   *   b.wave       logic waveform of EL.dlogic.svg       b.lamp      indicator lamp */
  F.fig = function (W, H, aria) {
    const b = EL.semiKit.fig(W, H, aria);
    const C = b.C;
    const G = EL.dlogic.svg;
    const fx = (v) => String(Math.round(v * 10) / 10);
    const escT = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    b.G = G;
    b.t = (x, y, str, q) => {
      q = q || {};
      const sz = q.sz || 13;
      let body = '';
      let off = 0;
      String(str).split(/(_\{[^}]*\}|\^\{[^}]*\}|~\{[^}]*\})/).forEach((p) => {
        if (!p) return;
        const kind = p[1] === '{' ? p[0] : '';
        if (kind === '_' || kind === '^') {
          const to = kind === '_' ? sz * 0.26 : -sz * 0.4;
          body += '<tspan dy="' + fx(to - off) + '" style="font-size:' + fx(sz * 0.78) + 'px">' + escT(p.slice(2, -1)) + '</tspan>';
          off = to;
        } else {
          const inner = kind === '~' ? '<tspan style="text-decoration:overline">' + escT(p.slice(2, -1)) + '</tspan>' : escT(p);
          body += off ? '<tspan dy="' + fx(-off) + '">' + inner + '</tspan>' : inner;
          off = 0;
        }
      });
      const font = (q.b === 0 ? '500 ' : q.b === 2 ? '700 ' : '600 ') + sz + 'px ' + (q.mono ? 'var(--font-mono)' : 'var(--font-body)');
      b.raw('<text x="' + fx(x) + '" y="' + fx(y) + '" text-anchor="' + ({ l: 'start', r: 'end' }[q.a] || 'middle') + '" style="font:' + font + ';fill:' + (q.c || C.ink) +
        (q.halo ? ';paint-order:stroke;stroke:' + C.bg + ';stroke-width:4px;stroke-linejoin:round' : '') + '">' + body + '</text>');
    };
    b.title = (x, y, str, q) => b.t(x, y, str, Object.assign({ sz: 13.5, b: 2 }, q));
    b.note = (x, y, str, q) => b.t(x, y, str, Object.assign({ sz: 12.5, c: C.muted }, q));
    /** Outlined panel; the title sits inside, top left (centered with q.center). */
    b.panel = (x, y, w, h, title, q) => {
      q = q || {};
      b.rect(x, y, w, h, { r: 10, c: C.line, w: 1.5, fill: q.fill || 'none' });
      if (title) b.title(q.center ? x + w / 2 : x + 14, y + 23, title, { a: q.center ? 'm' : 'l', c: q.c });
    };
    /** Supply terminal: a short bar in the supply color with its name above. */
    b.vcc = (x, y, label, q) => {
      q = q || {};
      b.line(x - (q.w || 14), y, x + (q.w || 14), y, { c: C.pos, w: 2.6 });
      if (label) b.t(x + (q.dx || 0), y - 7, label, { sz: q.sz || 13, b: 2, c: C.pos, a: q.a });
    };
    /** Long supply rail from x1 to x2 with its name at the left end (q.right: at the right end). */
    b.rail = (x1, x2, y, label, q) => {
      q = q || {};
      b.line(x1, y, x2, y, { c: q.c || C.pos, w: 2.6 });
      if (label) b.t(q.right ? x2 + 8 : x1 - 8, y + 4.5, label, { b: 2, c: q.c || C.pos, a: q.right ? 'l' : 'r' });
    };
    const head = (x, y, a, hd, c) =>
      b.raw('<polygon points="' + fx(x) + ',' + fx(y) + ' ' + fx(x - hd * Math.cos(a - 0.45)) + ',' + fx(y - hd * Math.sin(a - 0.45)) + ' ' + fx(x - hd * Math.cos(a + 0.45)) + ',' + fx(y - hd * Math.sin(a + 0.45)) + '" style="fill:' + c + '"/>');
    b.head = head;
    /**
     * NPN transistor, circle radius q.s (20) centered on (x, y): base to the left, collector up, emitter down.
     * q: {s, lead (12), rot: 90 | 180 | 270 (clockwise: at 90 the base is on top, the collector right, the
     * emitters left), flip (mirror left-right before turning), emitters: 2, schottky, on (highlight: conducting),
     * off (drawn muted)}. Returns the free lead ends {b, c, e: [[x, y], …]}.
     */
    b.npn = (x, y, q) => {
      q = q || {};
      const s = q.s || 20;
      const ld = q.lead == null ? 12 : q.lead;
      const turns = (((q.rot || 0) / 90) | 0) & 3;
      const mir = q.flip ? -1 : 1;
      const P = (px, py) => {
        px *= mir;
        for (let k = 0; k < turns; k++) [px, py] = [-py, px];
        return [x + px, y + py];
      };
      const c = q.off ? C.muted : C.ink;
      const lc = q.off ? C.muted : C.wire;
      const seg = (pts, o) => b.wire(pts.map((p) => P(p[0], p[1])), o);
      b.circle(x, y, s, q.on ? { fill: C.analog, fop: 0.16, c: C.analog, w: 2 } : { fill: C.bg, c: C.line, w: 1.5 });
      const bx = -s * 0.3;
      const cx = s * 0.45;
      const two = q.emitters === 2;
      seg([[-s - ld, 0], [bx, 0]], { c: lc });
      seg([[bx, -s * 0.55], [bx, s * (two ? 0.72 : 0.55)]], { c, w: 4, cap: 'butt' });
      seg([[bx, -s * (two ? 0.3 : 0.2)], [cx, -s * 0.68]], { c });
      seg([[cx, -s * 0.68], [cx, -s - ld]], { c: lc });
      if (q.schottky) {
        seg([[bx, -s * 0.55], [bx + s * 0.24, -s * 0.55], [bx + s * 0.24, -s * 0.36]], { c, w: 2.4 });
        seg([[bx, s * 0.55], [bx - s * 0.24, s * 0.55], [bx - s * 0.24, s * 0.36]], { c, w: 2.4 });
      }
      const ems = two ? [[0, 0.62, 0.5], [0.55, -0.05, 0.86]] : [[0.2, 0.45, 0.68]];
      const e = [];
      ems.forEach(([y0, ex, ey]) => {
        const a = P(bx, y0 * s);
        const t = P(ex * s, ey * s);
        seg([[bx, y0 * s], [ex * s, ey * s]], { c });
        head(t[0], t[1], Math.atan2(t[1] - a[1], t[0] - a[0]), Math.max(7, s * 0.36), c);
        seg([[ex * s, ey * s], [ex * s, s + ld]], { c: lc });
        e.push(P(ex * s, s + ld));
      });
      return { b: P(-s - ld, 0), c: P(cx, -s - ld), e };
    };
    /** Schottky diode from the anode (x1, y1) to the cathode (x2, y2): a diode whose bar has two small hooks. */
    b.sdiode = (x1, y1, x2, y2, q) => {
      q = q || {};
      const s = q.s || 9;
      const c = q.c || C.ink;
      b.diode(x1, y1, x2, y2, Object.assign({ s }, q));
      const L = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / L, uy = (y2 - y1) / L, nx = -uy, ny = ux;
      const k = L - Math.max(0, (L - s * 1.8) / 2);
      const B = [x1 + ux * k, y1 + uy * k];
      [1, -1].forEach((d) => {
        const e0 = [B[0] + nx * s * d, B[1] + ny * s * d];
        const e1 = [e0[0] - ux * 4.5 * d, e0[1] - uy * 4.5 * d];
        b.wire([e0, e1, [e1[0] - nx * 4 * d, e1[1] - ny * 4 * d]], { c, w: 2.2 });
      });
    };
    /** Gate symbol of EL.dlogic.svg; (x, y) = middle of its input side. Returns {ins, out, w, top, bot}. */
    b.gate = (type, x, y, o) => {
      const g = G.gate(type, x, y, o || {});
      b.raw(g.svg);
      return g;
    };
    /**
     * Tri-state buffer; (x, y) = middle of its input side. q: {h (34), left (points left), below (enable pin
     * underneath), low (active-low enable: a bubble), c, off (drawn muted and dashed: output in the Z state)}.
     * Returns {in, out, en: where the enable wire ends}.
     */
    b.tri = (x, y, q) => {
      q = q || {};
      const h = q.h || 34;
      const w = h * 0.95;
      const d = q.left ? -1 : 1;
      const c = q.off ? C.muted : q.c || C.ink;
      b.path('M' + fx(x) + ',' + fx(y - h / 2) + ' L' + fx(x + d * w) + ',' + fx(y) + ' L' + fx(x) + ',' + fx(y + h / 2) + 'Z', { fill: C.panel, c, w: 2.2, dash: q.off ? '5 4' : null });
      const v = q.below ? 1 : -1;
      let ey = y + v * h * 0.25;
      const ex = x + d * w * 0.5;
      if (q.low) {
        b.circle(ex, ey + v * 4.4, 4.4, { fill: C.panel, c, w: 2 });
        ey += v * 8.8;
      }
      return { in: [x, y], out: [x + d * w, y], en: [ex, ey] };
    };
    /** IC body: a rectangle with a name (q: {sz, c, sub: second line, dash}). */
    b.chip = (x, y, w, h, name, q) => {
      q = q || {};
      b.rect(x, y, w, h, { r: 5, c: q.c || C.ink, w: 2, fill: C.panel, dash: q.dash });
      if (name) b.t(x + w / 2, y + h / 2 + (q.sub ? -3 : 4.5), name, { sz: q.sz || 13, b: 2, c: q.tc || C.ink });
      if (q.sub) b.t(x + w / 2, y + h / 2 + 14, q.sub, { sz: 12, c: C.muted });
    };
    /**
     * A current path: a translucent band along the points with arrowheads in the middle of the segments.
     * q: {c (analog), w (9), heads: [segment indices] (default: every segment longer than 30 px), at (where on the
     * segment, 0…1, or {index: fraction}), op (0.26)}
     */
    b.flow = (pts, q) => {
      q = q || {};
      const c = q.c || C.analog;
      b.wire(pts, { c, w: q.w || 9, op: q.op || 0.26 });
      for (let i = 0; i + 1 < pts.length; i++) {
        const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
        if (q.heads ? !q.heads.includes(i) : L < 30) continue;
        const a = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
        const f = q.at == null ? 0.5 : typeof q.at === 'object' ? (q.at[i] == null ? 0.5 : q.at[i]) : q.at;
        const hd = q.head || 10;
        head(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f + Math.cos(a) * hd * 0.5, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f + Math.sin(a) * hd * 0.5, a, hd, c);
      }
    };
    /** Indicator lamp: lit in color c, or an empty dashed circle. */
    b.lamp = (x, y, on, c, q) => {
      q = q || {};
      const r = q.r || 9;
      if (on) {
        b.circle(x, y, r + 5, { fill: c, fop: 0.22, c: 'none', w: 0 });
        b.circle(x, y, r, { fill: c, c, w: 1.5 });
      } else b.circle(x, y, r, { fill: C.bg, c: C.muted, w: 1.5, dash: '3 3' });
    };
    b.wave = (x, sw, y0, y1, vals, o) => b.raw(G.wave(x, sw, y0, y1, vals, o));
    b.plot = (o) => EL.logic2Kit.fig.plot(o);
    /**
     * Level ladder: what a driver's output guarantees (left column) beside what a receiver's input accepts
     * (right column) on one voltage scale, with the two noise margins between them.
     * q: {x (left edge of the left column), y (top = vmax), h, vmax, title, drv: {name, VOH, VOL, top},
     *     rcv: {name, VIH, VIL, top}, cw (column width, 54), gap (108)}; top = the supply of that side.
     * Returns {Y(v), x0, x1} (x1 = right edge of the right column).
     */
    b.ladder = (q) => {
      const cw = q.cw || 54;
      const gap = q.gap || 108;
      const Y = (v) => q.y + q.h - (v / q.vmax) * q.h;
      const xa = q.x, xb = q.x + cw + gap;
      const d = q.drv, r = q.rcv;
      const v2 = (v) => v.toFixed(Math.abs(v * 10 - Math.round(v * 10)) < 1e-9 ? 1 : 2) + ' V';
      if (q.title) b.title(q.x + cw + gap / 2, q.y - 44, q.title);
      b.t(xa + cw / 2, q.y - 22, d.name, { b: 2 });
      b.note(xa + cw / 2, q.y - 7, 'output', { sz: 12 });
      b.t(xb + cw / 2, q.y - 22, r.name, { b: 2 });
      b.note(xb + cw / 2, q.y - 7, 'input', { sz: 12 });
      // the driver: HIGH and LOW bands, the range between them is never produced
      b.rect(xa, Y(d.top), cw, Y(0) - Y(d.top), { c: C.line, w: 1.4, fill: 'none', r: 3 });
      b.rect(xa, Y(d.top), cw, Y(d.VOH) - Y(d.top), { c: 'none', w: 0, fill: C.good, fop: 0.3, r: 3 });
      b.rect(xa, Y(d.VOL), cw, Y(0) - Y(d.VOL), { c: 'none', w: 0, fill: C.accent, fop: 0.3, r: 3 });
      b.t(xa + cw / 2, (Y(d.top) + Y(d.VOH)) / 2 + 4.5, 'HIGH', { sz: 12, b: 2 });
      if (Y(0) - Y(d.VOL) > 15) b.t(xa + cw / 2, (Y(d.VOL) + Y(0)) / 2 + 4.5, 'LOW', { sz: 12, b: 2 });
      // the receiver: HIGH and LOW bands, undefined between the thresholds
      b.rect(xb, Y(r.top), cw, Y(0) - Y(r.top), { c: C.line, w: 1.4, fill: 'none', r: 3 });
      b.rect(xb, Y(r.top), cw, Y(r.VIH) - Y(r.top), { c: 'none', w: 0, fill: C.good, fop: 0.3, r: 3 });
      b.rect(xb, Y(r.VIL), cw, Y(0) - Y(r.VIL), { c: 'none', w: 0, fill: C.accent, fop: 0.3, r: 3 });
      b.rect(xb, Y(r.VIH), cw, Y(r.VIL) - Y(r.VIH), { c: 'none', w: 0, fill: C.warn, fop: 0.2, r: 0 });
      b.t(xb + cw / 2, (Y(r.top) + Y(r.VIH)) / 2 + 4.5, 'HIGH', { sz: 12, b: 2 });
      b.t(xb + cw / 2, (Y(r.VIL) + Y(0)) / 2 + 4.5, 'LOW', { sz: 12, b: 2 });
      b.t(xb + cw / 2, (Y(r.VIH) + Y(r.VIL)) / 2 + 4.5, '?', { sz: 14, b: 2, c: C.warn });
      // level names and values outside the columns
      b.t(xa - 7, Y(d.VOH) + 4.5, 'V_{OH} ' + v2(d.VOH), { sz: 12, a: 'r' });
      b.t(xa - 7, Y(d.VOL) + 4.5, 'V_{OL} ' + v2(d.VOL), { sz: 12, a: 'r' });
      b.t(xb + cw + 7, Y(r.VIH) + 4.5, 'V_{IH} ' + v2(r.VIH), { sz: 12, a: 'l' });
      b.t(xb + cw + 7, Y(r.VIL) + 4.5, 'V_{IL} ' + v2(r.VIL), { sz: 12, a: 'l' });
      b.t(xa - 7, Y(d.top) + 4.5, v2(d.top), { sz: 12, a: 'r', c: C.muted });
      b.t(xa - 7, Y(0) + 4.5, '0 V', { sz: 12, a: 'r', c: C.muted });
      // the margins
      const margin = (vo, vi, name, up) => {
        const nm = up ? vo - vi : vi - vo;
        const col = nm > 0.005 ? C.good : C.bad;
        b.line(xa + cw, Y(vo), xb, Y(vo), { c: C.muted, w: 1.3, dash: '5 4' });
        b.line(xa + cw + 8, Y(vi), xb, Y(vi), { c: C.muted, w: 1.3, dash: '5 4' });
        const xm = xa + cw + 14;
        const span = Math.abs(Y(vo) - Y(vi));
        if (span > 13) b.arrow(xm, Y(vo), xm, Y(vi), { c: col, w: 2, both: true, head: 6 });
        else b.line(xm, Y(vo), xm, Y(vi), { c: col, w: 3, cap: 'butt' });
        b.t(xm + 8, (Y(vo) + Y(vi)) / 2 + 4.5, name + ' ' + (nm < -0.005 ? '−' : '') + v2(Math.abs(nm)), { sz: 12.5, b: 2, c: col, a: 'l', halo: 1 });
      };
      margin(d.VOH, r.VIH, 'NM_{H}', true);
      margin(d.VOL, r.VIL, 'NM_{L}', false);
      return { Y, x0: xa, x1: xb + cw };
    };
    return b;
  };
})();
