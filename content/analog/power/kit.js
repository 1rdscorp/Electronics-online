/* Power, protection and motors (Stage 8) — shared helpers for this folder, under EL.powerKit.
 *   svg.*      the EL.dev2Kit schematic kit plus inductor, fuse, MOSFET, IGBT, UJT, motor, varistor and
 *              gas-discharge-tube symbols, all theme-aware SVG strings for lesson figures
 *   canvas     panels, bars, a zigzag "thermal resistor" the multimeter ignores, a motor symbol the meter
 *              reads as a two-terminal part, MOSFET symbol with meter pins, temperature colors
 *   models     thermal ladder (steady state and one backward-Euler step), PN junction exponential
 * EL.dev2Kit and EL.semiKit are used read-only.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const SK = EL.semiKit;
  const K2 = EL.dev2Kit;
  const K = (EL.powerKit = {});
  const TAU = Math.PI * 2;

  /* ================================================================== SVG */
  const S = (K.svg = Object.assign({}, K2.svg));
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const WIRE = 'var(--c-wire)';
  const INK = 'var(--c-ink)';
  const BG = 'var(--c-sim-bg)';

  /** Rotate a body drawn along +x into place between two points (leads drawn as wire). */
  function part(x1, y1, x2, y2, len, body, o = {}) {
    const L = Math.hypot(x2 - x1, y2 - y1);
    const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    const b = Math.min(len, L);
    const lead = (L - b) / 2;
    return '<g transform="translate(' + f1(x1) + ' ' + f1(y1) + ') rotate(' + f1(ang) + ')">' +
      S.L(0, 0, lead, 0, o) + S.L(lead + b, 0, L, 0, o) +
      '<g transform="translate(' + f1(lead) + ' 0)">' + body(b) + '</g></g>';
  }
  /** Inductor: a row of half-loops. o: {turns, core, color} */
  S.ind = (x1, y1, x2, y2, o = {}) =>
    part(x1, y1, x2, y2, o.len || 44, (b) => {
      const n = o.turns || 4, w = b / n;
      let d = 'M0 0';
      for (let i = 0; i < n; i++) d += ' A' + f1(w / 2) + ' ' + f1(w / 2) + ' 0 0 1 ' + f1(w * (i + 1)) + ' 0';
      let out = S.path(d, { color: o.color || WIRE, w: 2 });
      if (o.core) out += S.L(0, -w * 0.8, b, -w * 0.8, { color: o.color || WIRE, w: 1.6 }) + S.L(0, -w * 1.05, b, -w * 1.05, { color: o.color || WIRE, w: 1.6 });
      return out;
    }, o);
  /** Fuse: a slim box with the wire running through it. */
  S.fuse = (x1, y1, x2, y2, o = {}) =>
    part(x1, y1, x2, y2, o.len || 34, (b) => S.rect(0, -6, b, 12, { color: o.color || WIRE, w: 2, fill: BG }) + S.L(0, 0, b, 0, { color: o.color || WIRE, w: 1.4 }), o);
  /** Varistor (MOV): a resistor box crossed by a slash with a short flat foot. */
  S.mov = (x1, y1, x2, y2, o = {}) =>
    part(x1, y1, x2, y2, o.len || 34, (b) => S.rect(0, -7, b, 14, { color: o.color || WIRE, w: 2, fill: BG }) +
      S.path('M' + f1(b * 0.12) + ' 12 L' + f1(b * 0.3) + ' 12 L' + f1(b * 0.82) + ' -12', { color: o.color || WIRE, w: 1.6 }), o);
  /** Gas discharge tube: two facing electrodes inside a circle, a dot for the gas. Vertical, center (x, y). */
  S.gdt = (x, y, r = 14, o = {}) =>
    S.circ(x, y, r, { color: o.color || WIRE, fill: BG }) + S.L(x, y - r - 10, x, y - 4, { color: o.color }) + S.L(x, y + 4, x, y + r + 10, { color: o.color }) +
    S.L(x - 7, y - 4, x + 7, y - 4, { w: 2.4, color: o.color }) + S.L(x - 7, y + 4, x + 7, y + 4, { w: 2.4, color: o.color }) + S.dot(x + 8, y + 9, 1.8, o.color || WIRE);
  /** Motor: a circle with M. Terminals at (x, y−r) and (x, y+r) unless o.horizontal. */
  S.motor = (x, y, r = 16, o = {}) =>
    S.circ(x, y, r, { color: o.color || WIRE, fill: o.fill || BG, w: 2.2 }) + S.t(x, y + 5, 'M', { size: r * 0.9, weight: 700, color: o.color || INK });

  /** N- or P-channel enhancement MOSFET, vertical, center (x, y), gate on the left.
   *  N: drain at the top, source at the bottom; P: source at the top, drain at the bottom.
   *  o.body adds the body diode drawn beside it. Returns {svg, d, s, g}. */
  S.mos = (x, y, o = {}) => {
    const c = o.color || WIRE;
    const p = !!o.p;
    const r = 20;
    const ch = x - 4; // channel bar
    let out = S.circ(x + 2, y, r, { color: 'var(--c-line)', w: 1.4 });
    const gx = ch - 6;
    out += S.L(x - r - 10, y + (p ? -8 : 8), gx, y + (p ? -8 : 8), { color: c }) + S.L(gx, y - 10, gx, y + 10, { color: c, w: 2.4 });
    [-10, 0, 10].forEach((dy) => (out += S.L(ch, y + dy - 4, ch, y + dy + 4, { color: INK, w: 3 })));
    const xr = x + 10;
    out += S.W([[ch, y - 10], [xr, y - 10], [xr, y - r - 8]], { color: c });
    out += S.W([[ch, y + 10], [xr, y + 10], [xr, y + r + 8]], { color: c });
    out += S.L(ch, y, xr, y, { color: c });
    // arrow on the middle (body) connection: in for N, out for P
    out += p ? S.head(xr - 3, y, 0, c, 7) : S.head(ch + 1, y, Math.PI, c, 7);
    // the source end of the bar joins the body connection
    out += S.L(xr, y, xr, y + (p ? -10 : 10), { color: c });
    const top = [xr, y - r - 8], bot = [xr, y + r + 8];
    if (o.body) {
      const bx = xr + 16;
      out += S.W([[xr, y - r + 2], [bx, y - r + 2]], { color: c, w: 1.6 }) + S.W([[xr, y + r - 2], [bx, y + r - 2]], { color: c, w: 1.6 });
      // body diode, anode at the bottom pin: source → drain for N, drain → source for P
      out += S.diode(bx, y + r - 2, bx, y - r + 2, { len: 16, color: c });
    }
    return p ? { svg: out, s: top, d: bot, g: [x - r - 10, y - 8] } : { svg: out, d: top, s: bot, g: [x - r - 10, y + 8] };
  };
  /** IGBT: insulated gate (as a MOSFET) with bipolar collector and emitter leads. Vertical, center (x, y).
   *  Returns {svg, c, e, g}. */
  S.igbt = (x, y, o = {}) => {
    const c = o.color || WIRE;
    const r = 20;
    const bx = x - 4;
    let out = S.circ(x + 2, y, r, { color: 'var(--c-line)', w: 1.4 });
    const gx = bx - 6;
    out += S.L(x - r - 10, y + 8, gx, y + 8, { color: c }) + S.L(gx, y - 10, gx, y + 10, { color: c, w: 2.4 });
    out += S.L(bx, y - 12, bx, y + 12, { color: INK, w: 3 });
    const xr = x + 11;
    out += S.W([[bx, y - 6], [xr, y - 13], [xr, y - r - 8]], { color: c });
    out += S.W([[bx, y + 6], [xr, y + 13], [xr, y + r + 8]], { color: c });
    out += S.head(bx + (xr - bx) * 0.85, y + 6 + 7 * 0.85, Math.atan2(7, xr - bx), c, 7);
    return { svg: out, c: [xr, y - r - 8], e: [xr, y + r + 8], g: [x - r - 10, y + 8] };
  };
  /** Unijunction transistor: a vertical base bar (B2 top, B1 bottom) and a slanted emitter with an arrow
   *  pointing in toward the bar. o.put draws a programmable UJT (an SCR-like symbol with anode gate) instead.
   *  Returns {svg, e, b1, b2}. */
  S.ujt = (x, y, o = {}) => {
    const c = o.color || WIRE;
    const r = 20;
    let out = S.circ(x, y, r, { color: 'var(--c-line)', w: 1.4 });
    const bx = x + 4;
    out += S.L(bx, y - 13, bx, y + 13, { color: INK, w: 3.2 });
    out += S.W([[bx, y - 9], [bx + 10, y - 9], [bx + 10, y - r - 8]], { color: c });
    out += S.W([[bx, y + 9], [bx + 10, y + 9], [bx + 10, y + r + 8]], { color: c });
    const ex = x - r - 10, ey = y + 12;
    out += S.L(ex, ey, bx - 12, ey, { color: c }) + S.L(bx - 12, ey, bx, y + 2, { color: c });
    out += S.head(bx - 3, y + 4.5, Math.atan2(y + 2 - ey, 12), c, 7);
    return { svg: out, e: [ex, ey], b2: [bx + 10, y - r - 8], b1: [bx + 10, y + r + 8] };
  };
  /** Heat-flow arrow (wavy line) for figures. */
  S.heat = (x1, y1, x2, y2, o = {}) => {
    const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
    const n = Math.max(2, Math.round(L / 16));
    let d = 'M' + f1(x1) + ' ' + f1(y1);
    for (let i = 1; i <= n * 4; i++) {
      const s = (i / (n * 4)) * (L - 8);
      const off = Math.sin((i / 4) * TAU) * 4;
      d += ' L' + f1(x1 + Math.cos(a) * s - Math.sin(a) * off) + ' ' + f1(y1 + Math.sin(a) * s + Math.cos(a) * off);
    }
    return S.path(d, { color: o.color || 'var(--c-bad)', w: o.w || 2 }) + S.head(x2, y2, a, o.color || 'var(--c-bad)', 8);
  };

  /* ====================================================== lesson figures (builder)
   * K.fig(width, height, ariaLabel) -> builder b. It is EL.dev2Kit.fig (itself EL.semiKit.fig: wire, line, path,
   * rect, circle, poly, text, arrow, dot, term, gnd, res, bat, cap, coil, sw, bjt, axes, curve, raw, svg, plus
   * panel, dio, scr, triac, lamp, ac, rail, cur, mark, ring, area, lines), so the figures of this folder look
   * like those of the semiconductor lessons, with the parts and plots that power electronics needs:
   *   b.fuse(x1, y1, x2, y2, o)          fuse; o.blown draws it open
   *   b.therm(x1, y1, x2, y2, o)         thermistor: a resistor crossed by a slash with a flat foot
   *   b.mov(x1, y1, x2, y2, o)           varistor: a box crossed by a slash with a flat foot
   *   b.gdt(x1, y1, x2, y2, o)           gas discharge tube
   *   b.motor(x, y, o)                   motor: a circle with M; o: {r, c}
   *   b.isrc(x1, y1, x2, y2, o)          current source, the arrow points toward (x2, y2); b.vsrc: + at (x1, y1)
   *   b.mos(x, y, o) -> {g, d, s}        enhancement MOSFET, gate lead to the left; N-channel: drain at the top;
   *                                      o: {p (P-channel: source at the top), body (draw the body diode), rot
   *                                      (degrees, clockwise), flip (swap top and bottom), s (scale), lead, c}
   *   b.igbt(x, y, o) -> {g, c, e}       IGBT; o: {diode (the antiparallel diode beside it), rot, flip, s, lead}
   *   b.pnp(x, y, o) -> {b, e, c}        PNP transistor with its emitter at the top (o.flip: at the bottom)
   *   b.ujt(x, y, o) -> {e, b1, b2}      unijunction transistor, B2 at the top
   *   b.put(x1, y1, x2, y2, o) -> {g}    programmable UJT: a diode whose gate leaves the anode end
   *   b.block(x, y, w, h, lines, o)      a box with centered lines of text (a load, an IC, a stage)
   *   b.heat(x1, y1, x2, y2, o)          wavy heat-flow arrow
   *   b.route(points, o)                 a current path: dashed polyline with arrowheads; o: {c, at: [fractions]}
   *   b.tri(x, y, ux, uy, o)             arrowhead at (x, y) pointing along the unit vector (ux, uy)
   *   b.plot(g) -> P                     plot area; g: {x, y, w, h, x0, x1, y0, y1, logx, logy}. P.X, P.Y map
   *                                      values to pixels; P.frame({xt, yt, fx, fy, xl, yl, grid, zero}) draws
   *                                      the grid, axes, ticks and axis names; P.curve(fn, a, b, o) samples a
   *                                      function (log-spaced on a log axis) and clips it to the frame;
   *                                      P.path(points, o), P.area(points, o), P.mark, P.ring, P.hline, P.vline
   *                                      and P.text take values, not pixels
   */
  K.fig = (W, H, aria) => {
    const b = K2.fig(W, H, aria);
    const C = b.C;
    const geo = (x1, y1, x2, y2) => {
      const L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      return { L, ux, uy, nx: -uy, ny: ux };
    };
    const at = (g, x1, y1) => (t, a) => [x1 + g.ux * t + g.nx * a, y1 + g.uy * t + g.ny * a];
    // leads up to a body of length len in the middle; returns the body's start and a point function
    const body = (x1, y1, x2, y2, len, lead) => {
      const g = geo(x1, y1, x2, y2);
      const P = at(g, x1, y1);
      const l = Math.min(len, g.L);
      const t0 = (g.L - l) / 2;
      b.line(x1, y1, P(t0, 0)[0], P(t0, 0)[1], { c: lead });
      b.line(P(t0 + l, 0)[0], P(t0 + l, 0)[1], x2, y2, { c: lead });
      return { g, P, t0, l };
    };
    b.tri = (x, y, ux, uy, q) => {
      const s = (q && q.s) || 9, c = (q && q.c) || C.ink;
      b.poly([[x, y], [x - ux * s - uy * s * 0.5, y - uy * s + ux * s * 0.5], [x - ux * s + uy * s * 0.5, y - uy * s - ux * s * 0.5]], { fill: c, c: 'none', w: 0 });
    };
    b.fuse = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.ink;
      const { P, t0, l } = body(x1, y1, x2, y2, q.len || 32, q.lead);
      b.poly([P(t0, -6.5), P(t0 + l, -6.5), P(t0 + l, 6.5), P(t0, 6.5)], { fill: C.bg, c, w: 2 });
      if (q.blown) {
        b.wire([P(t0, 0), P(t0 + l * 0.34, 0)], { c, w: 1.6 });
        b.wire([P(t0 + l * 0.66, 0), P(t0 + l, 0)], { c, w: 1.6 });
      } else b.wire([P(t0, 0), P(t0 + l, 0)], { c, w: 1.6 });
    };
    const slash = (P, t0, l, c) => b.wire([P(t0 + l * 0.08, 13), P(t0 + l * 0.3, 13), P(t0 + l * 0.86, -13)], { c, w: 1.7 });
    b.therm = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.ink;
      const g = geo(x1, y1, x2, y2);
      const l = Math.min(q.len || 40, g.L);
      b.res(x1, y1, x2, y2, { c, len: l, lead: q.lead });
      slash(at(g, x1, y1), (g.L - l) / 2, l, c);
    };
    b.mov = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.ink;
      const { P, t0, l } = body(x1, y1, x2, y2, q.len || 34, q.lead);
      b.poly([P(t0, -7), P(t0 + l, -7), P(t0 + l, 7), P(t0, 7)], { fill: C.bg, c, w: 2 });
      slash(P, t0, l, c);
    };
    b.gdt = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.ink, r = q.r || 14;
      const { g, P, t0 } = body(x1, y1, x2, y2, 8, q.lead);
      const m = P(g.L / 2, 0);
      b.circle(m[0], m[1], r, { fill: C.bg, c, w: 2 });
      b.wire([P(t0 - r + 4, 0), P(t0, 0)], { c: q.lead || C.wire });
      b.wire([P(t0 + 8, 0), P(t0 + 4 + r, 0)], { c: q.lead || C.wire });
      b.wire([P(t0, -7), P(t0, 7)], { c, w: 2.6 });
      b.wire([P(t0 + 8, -7), P(t0 + 8, 7)], { c, w: 2.6 });
      const d = P(t0 + 4 + r * 0.5, r * 0.55);
      b.dot(d[0], d[1], { r: 2, c });
    };
    b.motor = (x, y, q) => {
      q = q || {};
      const r = q.r || 18;
      b.circle(x, y, r, { fill: C.bg, c: q.c || C.ink, w: 2.2 });
      b.text(x, y + r * 0.3, 'M', { sz: Math.max(12, r * 0.85), b: 2, c: q.c || C.ink });
    };
    b.isrc = (x1, y1, x2, y2, q) => {
      q = q || {};
      const r = q.r || 15, c = q.c || C.ink;
      const g = geo(x1, y1, x2, y2);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      b.line(x1, y1, mx - g.ux * r, my - g.uy * r, { c: q.lead });
      b.line(mx + g.ux * r, my + g.uy * r, x2, y2, { c: q.lead });
      b.circle(mx, my, r, { fill: C.bg, c, w: 2 });
      b.arrow(mx - g.ux * r * 0.62, my - g.uy * r * 0.62, mx + g.ux * r * 0.66, my + g.uy * r * 0.66, { c, head: 7 });
    };
    b.vsrc = (x1, y1, x2, y2, q) => {
      q = q || {};
      const r = q.r || 16, c = q.c || C.ink;
      const g = geo(x1, y1, x2, y2);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      b.line(x1, y1, mx - g.ux * r, my - g.uy * r, { c: q.lead });
      b.line(mx + g.ux * r, my + g.uy * r, x2, y2, { c: q.lead });
      b.circle(mx, my, r, { fill: C.bg, c, w: 2 });
      b.text(mx - g.ux * r * 0.45, my - g.uy * r * 0.45 + 4.5, '+', { sz: 13, c: C.pos });
      b.text(mx + g.ux * r * 0.45, my + g.uy * r * 0.45 + 4.5, '−', { sz: 13, c: C.neg });
    };
    // a symbol drawn in its own coordinates (gate to the left, pins to the right), then turned and scaled
    const local = (x, y, q) => {
      const s = q.s || 1, rot = ((q.rot || 0) * Math.PI) / 180, cs = Math.cos(rot), sn = Math.sin(rot), fl = q.flip ? -1 : 1;
      const G = (lx, ly) => [x + (lx * cs - ly * fl * sn) * s, y + (lx * sn + ly * fl * cs) * s];
      const ln = (pts, o) => b.wire(pts.map((p) => G(p[0], p[1])), o);
      const hd = (tip, from, o) => {
        const a = G(tip[0], tip[1]), f = G(from[0], from[1]);
        const L = Math.hypot(a[0] - f[0], a[1] - f[1]) || 1;
        b.tri(a[0], a[1], (a[0] - f[0]) / L, (a[1] - f[1]) / L, o);
      };
      return { G, ln, hd, s };
    };
    b.mos = (x, y, q) => {
      q = q || {};
      const c = q.c || C.ink, ld = q.lead == null ? 14 : q.lead, src = q.p ? -1 : 1;
      const { G, ln, hd, s } = local(x, y, q);
      ln([[-8, -14], [-8, 14]], { c, w: 2.6 });
      ln([[-8 - ld, 0], [-8, 0]]);
      [[-19, -9], [-5, 5], [9, 19]].forEach((sg) => ln([[0, sg[0]], [0, sg[1]]], { c, w: 3.6, cap: 'butt' }));
      ln([[0, -14], [20, -14], [20, -34]], { c });
      ln([[0, 14], [20, 14], [20, 34]], { c });
      ln([[q.p ? 0 : 9, 0], [20, 0], [20, src * 14]], { c });
      if (q.p) hd([13, 0], [2, 0], { c, s: 9 * s });
      else hd([1, 0], [12, 0], { c, s: 9 * s });
      const d = G(20, src * 14);
      b.dot(d[0], d[1], { r: 2.8, c });
      if (q.body) {
        ln([[20, -25], [38, -25]], { c: q.bodyC || c, w: 1.7 });
        ln([[20, 25], [38, 25]], { c: q.bodyC || c, w: 1.7 });
        const a = G(38, 25), k = G(38, -25);
        b.dio(a[0], a[1], k[0], k[1], { s: 6.5 * s, c: q.bodyC || c, lead: q.bodyC || c });
      }
      const top = G(20, -34), bot = G(20, 34);
      return { g: G(-8 - ld, 0), top, bot, d: q.p ? bot : top, s: q.p ? top : bot };
    };
    b.igbt = (x, y, q) => {
      q = q || {};
      const c = q.c || C.ink, ld = q.lead == null ? 14 : q.lead;
      const { G, ln, hd, s } = local(x, y, q);
      const o = G(5, 0);
      b.circle(o[0], o[1], 25 * s, { fill: C.bg, c: C.line, w: 1.5 });
      ln([[-8, -12], [-8, 12]], { c, w: 2.6 });
      ln([[-8 - ld, 0], [-8, 0]]);
      ln([[0, -15], [0, 15]], { c, w: 4, cap: 'butt' });
      ln([[0, -6], [18, -17], [18, -34]], { c });
      ln([[0, 6], [18, 17]], { c });
      ln([[18, 17], [18, 34]], { c });
      hd([18, 17], [0, 6], { c, s: 9 * s });
      if (q.diode) {
        ln([[18, -29], [40, -29]], { c, w: 1.7 });
        ln([[18, 29], [40, 29]], { c, w: 1.7 });
        const a = G(40, 29), k = G(40, -29);
        b.dio(a[0], a[1], k[0], k[1], { s: 6.5 * s, c, lead: c });
      }
      return { g: G(-8 - ld, 0), c: G(18, -34), e: G(18, 34) };
    };
    b.pnp = (x, y, q) => {
      q = q || {};
      const c = q.c || C.ink, ld = q.lead == null ? 12 : q.lead;
      const { G, ln, hd, s } = local(x, y, q);
      b.circle(x, y, 22 * s, { fill: C.bg, c: C.line, w: 1.5 });
      ln([[-22 - ld, 0], [-7, 0]]);
      ln([[-7, -12], [-7, 12]], { c, w: 4, cap: 'butt' });
      ln([[-7, -5], [10, -15]], { c });
      ln([[10, -15], [10, -22 - ld]]);
      hd([-3.5, -7], [10, -15], { c, s: 9 * s });
      ln([[-7, 5], [10, 15]], { c });
      ln([[10, 15], [10, 22 + ld]]);
      return { b: G(-22 - ld, 0), e: G(10, -22 - ld), c: G(10, 22 + ld) };
    };
    b.ujt = (x, y, q) => {
      q = q || {};
      const c = q.c || C.ink, ld = q.lead == null ? 14 : q.lead;
      const { G, ln, hd, s } = local(x, y, q);
      const o = G(3, 0);
      b.circle(o[0], o[1], 25 * s, { fill: C.bg, c: C.line, w: 1.5 });
      ln([[0, -15], [0, 15]], { c, w: 4, cap: 'butt' });
      ln([[0, -8], [18, -8], [18, -34]], { c });
      ln([[0, 8], [18, 8], [18, 34]], { c });
      // the emitter slants toward B1, the way its current goes
      ln([[-22 - ld, -12], [-18, -12], [-1, 1]], { c });
      hd([-1, 1], [-18, -12], { c, s: 9 * s });
      return { e: G(-22 - ld, -12), b2: G(18, -34), b1: G(18, 34) };
    };
    b.put = (x1, y1, x2, y2, q) => {
      q = q || {};
      const s = q.s || 10, sd = q.side || 1;
      const g = geo(x1, y1, x2, y2);
      const P = at(g, x1, y1);
      b.dio(x1, y1, x2, y2, q);
      const t0 = Math.max(0, (g.L - s * 1.8) / 2);
      const gp = P(t0 - 12, sd * (s + 8 + (q.glen == null ? 12 : q.glen)));
      b.wire([P(t0, sd * 5), P(t0 - 12, sd * (s + 8)), gp], { c: q.c || C.ink });
      return { g: gp };
    };
    b.block = (x, y, w, h, lines, q) => {
      q = q || {};
      b.rect(x, y, w, h, { fill: q.fill || C.panel, c: q.c || C.ink, w: q.w || 2, r: q.r == null ? 6 : q.r, dash: q.dash });
      const list = [].concat(lines || []);
      const lh = q.lh || 15;
      list.forEach((s, i) => b.text(x + w / 2, y + h / 2 + 4.5 - ((list.length - 1) * lh) / 2 + i * lh, s, { sz: q.sz || 12.5, c: i && !q.same ? C.muted : q.tc || C.ink, b: i && !q.same ? 0 : 1 }));
    };
    b.heat = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || C.bad;
      const g = geo(x1, y1, x2, y2);
      const P = at(g, x1, y1);
      const n = Math.max(2, Math.round(g.L / 16));
      const pts = [[x1, y1]];
      for (let i = 1; i <= n * 6; i++) {
        const t = (i / (n * 6)) * (g.L - 9);
        pts.push(P(t, Math.sin((i / 6) * TAU) * 4));
      }
      b.wire(pts, { c, w: q.w || 2 });
      b.tri(x2, y2, g.ux, g.uy, { c, s: 9 });
    };
    b.route = (pts, q) => {
      q = q || {};
      const c = q.c || C.analog;
      b.wire(pts, { c, w: q.w || 2.2, dash: q.dash === false ? null : q.dash || '6 4' });
      const seg = [];
      let tot = 0;
      for (let i = 1; i < pts.length; i++) {
        const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        seg.push(L);
        tot += L;
      }
      (q.at || [1]).forEach((fr) => {
        let d = fr * tot, i = 0;
        while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
        const L = seg[i] || 1, ux = (pts[i + 1][0] - pts[i][0]) / L, uy = (pts[i + 1][1] - pts[i][1]) / L;
        b.tri(pts[i][0] + ux * d + ux * 4, pts[i][1] + uy * d + uy * 4, ux, uy, { c, s: q.head || 9 });
      });
    };
    b.plot = (g) => {
      const lg = (v) => Math.log(v) / Math.LN10;
      const fr = (v, a, z, log) => (log ? (lg(v) - lg(a)) / (lg(z) - lg(a)) : (v - a) / (z - a));
      const X = (v) => g.x + fr(v, g.x0, g.x1, g.logx) * g.w;
      const Y = (v) => g.y + g.h - fr(v, g.y0, g.y1, g.logy) * g.h;
      const P = { X, Y, g };
      const num = (v, f) => (f ? f(v) : String(v)).replace('-', '−');
      P.frame = (q) => {
        q = q || {};
        const ya = q.zero ? Y(0) : g.y + g.h;
        if (q.grid !== false) {
          (q.xg || q.xt || []).forEach((v) => b.line(X(v), g.y, X(v), g.y + g.h, { c: C.grid, w: 1 }));
          (q.yg || q.yt || []).forEach((v) => b.line(g.x, Y(v), g.x + g.w, Y(v), { c: C.grid, w: 1 }));
        }
        b.line(g.x, ya, g.x + g.w, ya, { c: C.muted, w: 1.5 });
        b.line(g.x, g.y, g.x, g.y + g.h, { c: C.muted, w: 1.5 });
        (q.xt || []).forEach((v) => {
          b.line(X(v), g.y + g.h, X(v), g.y + g.h + 4, { c: C.muted, w: 1.5 });
          b.text(X(v), g.y + g.h + 17, num(v, q.fx), { sz: 11.5, c: C.muted, mono: 1, b: 0 });
        });
        (q.yt || []).forEach((v) => {
          b.line(g.x - 4, Y(v), g.x, Y(v), { c: C.muted, w: 1.5 });
          b.text(g.x - 7, Y(v) + 4, num(v, q.fy), { sz: 11.5, c: C.muted, mono: 1, b: 0, a: 'r' });
        });
        if (q.xl) b.text(q.xla === 'r' ? g.x + g.w : g.x + g.w / 2, g.y + g.h + (q.xt && q.xt.length ? 35 : 18), q.xl, { sz: 12.5, a: q.xla });
        if (q.yl) b.text(g.x + (q.ylx == null ? -4 : q.ylx), g.y - 12, q.yl, { sz: 12.5, a: 'l', c: q.ylc });
      };
      P.path = (pts, q) => {
        const lo = g.y - 0.5, hi = g.y + g.h + 0.5;
        let d = '', pen = false;
        pts.forEach((p) => {
          const yy = Y(p[1]);
          if (!(yy >= lo && yy <= hi)) { pen = false; return; }
          d += (pen ? 'L' : 'M') + f1(X(p[0])) + ',' + Math.round(yy * 100) / 100;
          pen = true;
        });
        if (d) b.path(d, Object.assign({ c: C.analog, w: 2.5 }, q || {}));
      };
      P.curve = (fn, a, z, q) => {
        const n = (q && q.n) || 200;
        const pts = [];
        for (let k = 0; k <= n; k++) {
          const v = g.logx ? a * Math.pow(z / a, k / n) : a + ((z - a) * k) / n;
          pts.push([v, fn(v)]);
        }
        P.path(pts, q);
      };
      P.area = (pts, q) => b.area(pts.map((p) => [X(p[0]), Y(p[1])]), q);
      P.mark = (x, y, q) => b.mark(X(x), Y(y), q);
      P.ring = (x, y, q) => b.ring(X(x), Y(y), q);
      P.hline = (y, q) => b.line((q && q.from != null ? X(q.from) : g.x), Y(y), (q && q.to != null ? X(q.to) : g.x + g.w), Y(y), Object.assign({ c: C.muted, w: 1.3, dash: '4 4' }, q || {}));
      P.vline = (x, q) => b.line(X(x), (q && q.from != null ? Y(q.from) : g.y + g.h), X(x), (q && q.to != null ? Y(q.to) : g.y), Object.assign({ c: C.muted, w: 1.3, dash: '4 4' }, q || {}));
      P.text = (x, y, s, q) => b.text(X(x) + ((q && q.dx) || 0), Y(y) + ((q && q.dy) || 0), s, q);
      return P;
    };
    return b;
  };

  /* =============================================================== canvas */
  K.rgba = SK.rgba;
  K.mix = SK.mix;
  K.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /** Rounded panel with an optional title; returns the inner top y. */
  K.panel = (g, r, T, title, o = {}) => {
    g.save();
    D.roundRect(g, r.x, r.y, r.w, r.h, 8);
    g.fillStyle = o.fill || T.panel;
    g.fill();
    g.strokeStyle = o.stroke || T.line;
    g.lineWidth = 1.2;
    g.stroke();
    g.restore();
    if (title) D.label(g, title, r.x + 10, r.y + 13, { size: 11, bold: true, color: o.titleColor || T.muted });
    return r.y + (title ? 26 : 8);
  };
  /** Horizontal bar: a track and a filled part (frac 0..1). */
  K.bar = (g, x, y, w, h, frac, col, T, o = {}) => {
    g.save();
    D.roundRect(g, x, y, w, h, h / 2);
    g.fillStyle = SK.rgba(T.muted, T.dark ? 0.22 : 0.16);
    g.fill();
    const f = K.clamp(frac, 0, 1);
    if (f > 0) {
      D.roundRect(g, x, y, Math.max(h, w * f), h, h / 2);
      g.fillStyle = col;
      g.fill();
    }
    if (o.mark != null) {
      const mx = x + w * K.clamp(o.mark, 0, 1);
      g.strokeStyle = o.markColor || T.bad;
      g.lineWidth = 2;
      g.setLineDash([3, 3]);
      g.beginPath();
      g.moveTo(mx, y - 4);
      g.lineTo(mx, y + h + 4);
      g.stroke();
    }
    g.restore();
  };
  /** Fit a label into maxW by shrinking the font. */
  K.fit = (g, text, x, y, maxW, o, T) => K2.fitLabel(g, text, x, y, maxW, o, T);
  K.textW = SK.textW;
  K.tag = SK.tag;

  /** A zigzag drawn straight on the canvas (a thermal resistance): the multimeter does not see it. */
  K.zig = (g, x1, y1, x2, y2, col, o = {}) => {
    const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
    const b = Math.min(o.len || 46, L), lead = (L - b) / 2, amp = o.amp || 7;
    g.save();
    g.translate(x1, y1);
    g.rotate(a);
    g.strokeStyle = col;
    g.lineWidth = o.width || 2.4;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    // the site's resistor symbol (four peaks, three valleys), with its two leads
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(lead, 0);
    for (let k = 0; k < 7; k++) g.lineTo(lead + ((k + 0.5) * b) / 7, k % 2 ? amp : -amp);
    g.lineTo(lead + b, 0);
    g.lineTo(L, 0);
    g.stroke();
    g.restore();
  };
  /** Plain line (not a wire the meter reads). */
  K.line = (g, pts, col, w = 2.2, dash) => {
    g.save();
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (dash) g.setLineDash(dash);
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
    g.restore();
  };

  /** Motor between (x1,y1) and (x2,y2): a circle with M. o: {r, angle (shaft mark, rad), v, i, color, glow}.
   *  The meter reads it as a two-terminal part (a source: the motor's terminal voltage v and current i). */
  K.motor = (g, x1, y1, x2, y2, T, o = {}) => {
    const r = o.r || 20;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    D.wire(g, [[x1, y1], [mx - ux * r, my - uy * r]], o.v1 != null ? { v: o.v1 } : {});
    D.wire(g, [[mx + ux * r, my + uy * r], [x2, y2]], o.v2 != null ? { v: o.v2 } : {});
    g.save();
    if (o.glow) {
      g.shadowColor = o.glow;
      g.shadowBlur = 16;
    }
    g.fillStyle = T.simBg;
    g.strokeStyle = o.color || T.wire;
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(mx, my, r, 0, TAU);
    g.fill();
    g.stroke();
    g.restore();
    if (o.angle != null) {
      g.save();
      g.strokeStyle = SK.rgba(T.analog, 0.55);
      g.lineWidth = 3;
      g.beginPath();
      g.arc(mx, my, r - 5, o.angle, o.angle + 0.9);
      g.stroke();
      g.beginPath();
      g.arc(mx, my, r - 5, o.angle + Math.PI, o.angle + Math.PI + 0.9);
      g.stroke();
      g.restore();
    }
    D.label(g, 'M', mx, my + 1, { align: 'center', bold: true, size: r * 0.85, color: o.color || T.ink });
    D.meterPart(g, 'source', x1, y1, x2, y2, { v: o.v, i: o.i, across: r, label: o.label || 'Motor' });
  };

  /** N-channel MOSFET symbol on a canvas, vertical: drain at top, source at bottom, gate lead to the left.
   *  o: {on, onColor, s (size), id (drain current, A), vd, vs (potentials), body (draw body diode)}.
   *  Gives the meter its drain and source leads with D.meterPin. Returns {d, s, g} pin positions. */
  K.nmos = (g, x, y, T, o = {}) => {
    const s = o.s || 22;
    const col = o.on ? o.onColor || T.good : T.wire;
    const ch = x - s * 0.15, gx = ch - 7, xr = x + s * 0.5;
    g.save();
    g.strokeStyle = SK.rgba(T.muted, 0.6);
    g.lineWidth = 1.4;
    g.fillStyle = T.simBg;
    g.beginPath();
    g.arc(x + 2, y, s, 0, TAU);
    g.fill();
    g.stroke();
    g.strokeStyle = T.wire;
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x - s - 12, y + s * 0.45);
    g.lineTo(gx, y + s * 0.45);
    g.moveTo(gx, y - s * 0.5);
    g.lineTo(gx, y + s * 0.5);
    g.stroke();
    g.strokeStyle = col;
    g.lineWidth = 3.4;
    [-1, 0, 1].forEach((k) => {
      g.beginPath();
      g.moveTo(ch, y + k * s * 0.45 - s * 0.17);
      g.lineTo(ch, y + k * s * 0.45 + s * 0.17);
      g.stroke();
    });
    g.strokeStyle = T.wire;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(ch, y - s * 0.45);
    g.lineTo(xr, y - s * 0.45);
    g.lineTo(xr, y - s - 10);
    g.moveTo(ch, y + s * 0.45);
    g.lineTo(xr, y + s * 0.45);
    g.lineTo(xr, y + s + 10);
    g.moveTo(ch, y);
    g.lineTo(xr, y);
    g.lineTo(xr, y + s * 0.45);
    g.stroke();
    g.restore();
    D.arrow(g, xr - 2, y, ch + 1, y, { color: T.wire, width: 2, head: 7 });
    const pins = { d: [xr, y - s - 10], s: [xr, y + s + 10], g: [x - s - 12, y + s * 0.45] };
    if (o.id != null) {
      D.meterPin(g, pins.d[0], pins.d[1], { i: -o.id, v: o.vd });
      D.meterPin(g, pins.s[0], pins.s[1], { i: o.id, v: o.vs });
    }
    return pins;
  };

  /** Color for a temperature in °C: blue (cool) through yellow to red (hot). */
  K.tempColor = (t, T, a = 1) => {
    const stops = [[20, [70, 130, 220]], [50, [60, 180, 170]], [80, [230, 200, 60]], [115, [240, 130, 40]], [150, [220, 40, 40]], [200, [150, 20, 60]]];
    let i = 0;
    while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
    const [t0, c0] = stops[i], [t1, c1] = stops[i + 1];
    const f = K.clamp((t - t0) / (t1 - t0), 0, 1);
    const c = c0.map((v, k) => Math.round(v + (c1[k] - v) * f));
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  };

  /* =============================================================== models */
  /** Steady temperatures of a thermal ladder: heat P enters node 0 and flows through R[0], R[1], … to
   *  ambient Ta. Returns [T0, T1, …] (node k sits above R[k]). */
  K.ladderSteady = (R, P, Ta) => {
    const out = [];
    let t = Ta;
    for (let k = R.length - 1; k >= 0; k--) {
      t += P * R[k];
      out[k] = t;
    }
    return out;
  };
  /** One backward-Euler step of the ladder. Tn: node temperatures, C: heat capacities (J/°C), R (°C/W),
   *  P (W) into node 0, Ta ambient, h step (s). Returns the new temperatures (tridiagonal solve). */
  K.ladderStep = (Tn, C, R, P, Ta, h) => {
    const n = Tn.length;
    const a = new Array(n).fill(0), b = new Array(n).fill(0), c = new Array(n).fill(0), d = new Array(n).fill(0);
    for (let k = 0; k < n; k++) {
      b[k] = C[k] / h;
      d[k] = (C[k] / h) * Tn[k] + (k === 0 ? P : 0);
      // link down to the next node (or ambient)
      const gDown = 1 / R[k];
      b[k] += gDown;
      if (k < n - 1) c[k] = -gDown;
      else d[k] += gDown * Ta;
      if (k > 0) {
        const gUp = 1 / R[k - 1];
        b[k] += gUp;
        a[k] = -gUp;
      }
    }
    for (let k = 1; k < n; k++) {
      const m = a[k] / b[k - 1];
      b[k] -= m * c[k - 1];
      d[k] -= m * d[k - 1];
    }
    const x = new Array(n);
    x[n - 1] = d[n - 1] / b[n - 1];
    for (let k = n - 2; k >= 0; k--) x[k] = (d[k] - c[k] * x[k + 1]) / b[k];
    return x;
  };

  /** Silicon junction: current for voltage v (A), with a linear extension above vLin so it never overflows. */
  K.junction = (v, Is = 1e-9, nVt = 0.04, vLin = 1.1) => {
    if (v <= vLin) return Is * (Math.exp(v / nVt) - 1);
    const e = Is * Math.exp(vLin / nVt);
    return e - Is + (e / nVt) * (v - vLin);
  };
  /** Solve f(x) = 0 for an increasing f on [lo, hi] by bisection. */
  K.solve = (f, lo, hi, n = 70) => {
    let flo = f(lo);
    if (flo >= 0) return lo;
    if (f(hi) <= 0) return hi;
    for (let k = 0; k < n; k++) {
      const m = 0.5 * (lo + hi);
      if (f(m) > 0) hi = m;
      else lo = m;
    }
    return 0.5 * (lo + hi);
  };

  /** Format a time in s with sensible units (µs, ms, s). */
  K.fmtT = (t) => (t < 1e-3 ? (t * 1e6).toPrecision(3) + ' µs' : t < 1 ? (t * 1e3).toPrecision(3) + ' ms' : t.toPrecision(3) + ' s');
  K.fmtI = (i) => {
    const a = Math.abs(i);
    if (a < 1e-6) return '0 A';
    if (a < 1e-3) return (i * 1e6).toPrecision(3) + ' µA';
    if (a < 1) return (i * 1e3).toPrecision(3) + ' mA';
    if (a >= 1000) return (i / 1e3).toPrecision(3) + ' kA';
    return i.toPrecision(3) + ' A';
  };
  K.fmtE = (e) => (Math.abs(e) < 1e-3 ? (e * 1e6).toPrecision(3) + ' µJ' : Math.abs(e) < 1 ? (e * 1e3).toPrecision(3) + ' mJ' : e.toPrecision(3) + ' J');
  K.fmtV = (v) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2)).replace('-', '−') + ' V';
})();
