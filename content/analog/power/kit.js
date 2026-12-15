/* Power, protection and motors (Stage 8) — shared helpers for this folder, under EL.powerKit.
 *   svg.*      the EL.dev2Kit schematic kit plus inductor, fuse, MOSFET, IGBT, UJT, motor, varistor and
 *              gas-discharge-tube symbols, all theme-aware SVG strings for lesson figures
 *   canvas     panels, bars, a zigzag "thermal resistor" the multimeter ignores, a motor symbol the meter
 *              reads as a two-terminal part, MOSFET symbol with meter pins, temperature colours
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
  /** Gas discharge tube: two facing electrodes inside a circle, a dot for the gas. Vertical, centre (x, y). */
  S.gdt = (x, y, r = 14, o = {}) =>
    S.circ(x, y, r, { color: o.color || WIRE, fill: BG }) + S.L(x, y - r - 10, x, y - 4, { color: o.color }) + S.L(x, y + 4, x, y + r + 10, { color: o.color }) +
    S.L(x - 7, y - 4, x + 7, y - 4, { w: 2.4, color: o.color }) + S.L(x - 7, y + 4, x + 7, y + 4, { w: 2.4, color: o.color }) + S.dot(x + 8, y + 9, 1.8, o.color || WIRE);
  /** Motor: a circle with M. Terminals at (x, y−r) and (x, y+r) unless o.horizontal. */
  S.motor = (x, y, r = 16, o = {}) =>
    S.circ(x, y, r, { color: o.color || WIRE, fill: o.fill || BG, w: 2.2 }) + S.t(x, y + 5, 'M', { size: r * 0.9, weight: 700, color: o.color || INK });

  /** N- or P-channel enhancement MOSFET, vertical, centre (x, y), gate on the left.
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
  /** IGBT: insulated gate (as a MOSFET) with bipolar collector and emitter leads. Vertical, centre (x, y).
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
   *  pointing in towards the bar. o.put draws a programmable UJT (an SCR-like symbol with anode gate) instead.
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
    const b = Math.min(o.len || 46, L), lead = (L - b) / 2, n = 6, amp = o.amp || 7;
    g.save();
    g.translate(x1, y1);
    g.rotate(a);
    g.strokeStyle = col;
    g.lineWidth = o.width || 2.4;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(lead, 0);
    for (let i = 0; i < n; i++) {
      g.lineTo(lead + ((i + 0.25) * b) / n, i % 2 ? amp : -amp);
      g.lineTo(lead + ((i + 0.75) * b) / n, i % 2 ? -amp : amp);
    }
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

  /** Colour for a temperature in °C: blue (cool) through yellow to red (hot). */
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
