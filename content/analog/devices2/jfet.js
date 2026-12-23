/* Lesson: JFETs (Analog → Semiconductor devices, Stage 2). */
(function () {
  'use strict';
  const F = EL.dev2Kit.fig;
  const r2 = (v, d) => v.toFixed(d == null ? 2 : d);
  const neg = (v, d) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d == null ? 0 : d);
  // Shockley's equation, mA; d: {IDSS (mA), Voff (V)}
  const sq = (d) => (v) => (v <= d.Voff ? 0 : d.IDSS * Math.pow(1 - v / d.Voff, 2));
  // Q-point of a device with source resistor rs (kΩ) and gate voltage vg: [V_GS, I_D]
  const qpoint = (d, rs, vg) => {
    let lo = d.Voff, hi = 0;
    for (let k = 0; k < 60; k++) {
      const m = (lo + hi) / 2;
      if (m + sq(d)(m) * rs - vg > 0) hi = m; else lo = m;
    }
    return [(lo + hi) / 2, (vg - (lo + hi) / 2) / rs];
  };

  /* Cross-section of an n-channel JFET: an N bar with a P gate region above and below.
   * dep (0..1): how far each depletion region reaches toward the middle of the channel. o: {gh, flow} */
  function xsec(b, x, y, w, h, dep, o) {
    o = o || {};
    const C = b.C;
    const gx = x + w * 0.27, gw = w * 0.46, gh = o.gh || 26;
    const d = (dep * h) / 2;
    b.rect(x, y, w, h, { fill: C.ntype, c: C.ink, w: 1.2 });
    // free electrons drift from source to drain through what is left of the channel
    const open = h - 2 * d;
    const n = o.flow == null ? Math.max(0, Math.round(open / 13)) : o.flow;
    for (let k = 0; k < n; k++) {
      const yy = y + d + (open * (k + 0.5)) / n;
      b.arrow(x + 12, yy, x + w - 12, yy, { c: C.electron, w: 1.5, head: 6 });
    }
    b.rect(gx, y - gh, gw, gh, { fill: C.ptype, c: C.ink, w: 1.2 });
    b.rect(gx, y + h, gw, gh, { fill: C.ptype, c: C.ink, w: 1.2 });
    if (d > 0) {
      const sx = Math.min(12, d * 0.6);
      b.rect(gx - sx, y, gw + 2 * sx, d, { fill: C.bg, c: C.field, w: 1.4, dash: '4 3' });
      b.rect(gx - sx, y + h - d, gw + 2 * sx, d, { fill: C.bg, c: C.field, w: 1.4, dash: '4 3' });
    }
    b.rect(x - 8, y + 5, 8, h - 10, { fill: C.metal, c: C.ink, w: 1 });
    b.rect(x + w, y + 5, 8, h - 10, { fill: C.metal, c: C.ink, w: 1 });
    return { gx, gw, gh, d };
  }

  // Cross-section of an n-channel JFET with its terminals, plus the n- and p-channel symbols.
  function structureFigure() {
    const b = F(744, 286, 'Left: cross-section of an n-channel JFET, a bar of N-type silicon with a source contact at one end and a drain contact at the other, and two P-type gate regions joined together, one above and one below the channel. A depletion region with no free carriers surrounds each gate junction. Right: the schematic symbols; the gate arrow points in for an n-channel JFET and out for a p-channel JFET');
    const C = b.C;
    b.panel(4, 4, 468, 278, 'Inside an n-channel JFET');
    b.panel(480, 4, 260, 278, 'Symbols');
    const x = 72, y = 122, w = 320, h = 72;
    const s = xsec(b, x, y, w, h, 0.386, { gh: 30, flow: 0 });
    b.text(x + 40, y + h / 2 + 5, 'N', { sz: 14, c: C.electron, b: 2 });
    b.text(x + w - 40, y + h / 2 + 5, 'N', { sz: 14, c: C.electron, b: 2 });
    b.text(x + w / 2, y + h / 2 + 5, 'n channel', { sz: 13, c: C.electron });
    b.text(x + w / 2, y - 10, 'P', { sz: 14, c: C.hole, b: 2 });
    b.text(x + w / 2, y + h + 21, 'P', { sz: 14, c: C.hole, b: 2 });
    // terminals: source and drain at the ends, the gate on top
    const ym = y + h / 2;
    b.line(x - 8, ym, x - 30, ym);
    b.term(x - 34, ym);
    b.text(x - 14, ym - 14, 'Source', { a: 'r', sz: 13 });
    b.line(x + w + 8, ym, x + w + 22, ym);
    b.term(x + w + 26, ym);
    b.text(x + w + 14, ym - 14, 'Drain', { a: 'l', sz: 13 });
    const gxm = x + w / 2;
    b.wire([[gxm, y - 30], [gxm, 62]]);
    b.term(gxm, 58);
    b.text(gxm - 12, 62, 'Gate', { a: 'r', sz: 13 });
    b.dot(gxm, 74);
    b.wire([[gxm, 74], [x + w + 62, 74], [x + w + 62, y + h + 46], [gxm, y + h + 46], [gxm, y + h + 30]], { dash: '5 4', w: 1.6 });
    b.text(x + w + 56, y + h + 64, 'the two gate regions are joined', { a: 'r', sz: 12, c: C.muted, b: 0 });
    b.text(s.gx - 22, y + h + 22, 'depletion', { a: 'r', sz: 12.5, c: C.field });
    b.text(s.gx - 22, y + h + 38, 'regions', { a: 'r', sz: 12.5, c: C.field });
    b.line(s.gx - 18, y + h + 14, s.gx + 4, y + h - 6, { c: C.field, w: 1.3 });
    // symbols
    const sym = (cx, p) => {
      const q = b.jfet(cx, 122, { p });
      b.text(q.d[0] + 9, q.d[1] + 10, 'D', { a: 'l', sz: 13 });
      b.text(q.s[0] + 9, q.s[1] - 2, 'S', { a: 'l', sz: 13 });
      b.text(q.g[0] - 7, q.g[1] + 5, 'G', { a: 'r', sz: 13 });
      b.text(cx, 196, p ? 'p-channel' : 'n-channel', { sz: 13 });
      b.text(cx, 214, p ? 'arrow points out' : 'arrow points in', { sz: 12, c: C.muted, b: 0 });
    };
    sym(552, false);
    sym(676, true);
    b.text(610, 252, 'The arrow goes from P to N,', { sz: 12, c: C.muted, b: 0 });
    b.text(610, 268, 'like the arrow of a diode.', { sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  // The channel at three gate voltages (small V_DS). Depletion width from w/a = √((0.7 − V_GS)/(0.7 − V_GS(off))).
  function squeezeSvg() {
    const D = { IDSS: 10, Voff: -4 };
    const b = F(744, 262, 'The channel of an n-channel JFET with a cutoff voltage of minus 4 volts, at three gate voltages. At 0 volts the depletion regions are thin, the channel is wide open and the current is the full 10 milliamps. At minus 2 volts they reach three quarters of the way to the middle and the current is 2.5 milliamps. At minus 4 volts they meet, the channel is closed and no current flows');
    const C = b.C;
    [[0, 'V_{GS} = 0: wide open', 'I_{D} = I_{DSS} = 10 mA'], [-2, 'V_{GS} = −2 V: squeezed', 'I_{D} = 2.5 mA, a quarter'], [-4, 'V_{GS} = −4 V: closed', 'I_{D} = 0: this is V_{GS(off)}']].forEach(([vgs, title, note], k) => {
      const ox = 4 + k * 248;
      b.panel(ox, 4, 240, 254, title);
      const dep = Math.sqrt((0.7 - vgs) / (0.7 - D.Voff));
      const x = ox + 34, y = 98, w = 172, h = 68;
      xsec(b, x, y, w, h, dep, { gh: 24 });
      b.text(x - 4, y - 8, 'S', { sz: 13 });
      b.text(x + w + 4, y - 8, 'D', { sz: 13 });
      b.text(x + w / 2, y - 31, 'G: ' + (vgs ? neg(vgs) + ' V' : '0 V'), { sz: 13, c: vgs ? C.neg : C.ink });
      b.text(ox + 120, 222, note, { sz: 13, c: vgs > D.Voff ? C.analog : C.bad });
      b.text(ox + 120, 242, vgs === 0 ? 'only the built-in depletion layer' : vgs > D.Voff ? 'more reverse bias, wider layers' : 'the two layers meet in the middle', { sz: 12, c: C.muted, b: 0 });
    });
    return b.svg();
  }

  // The square law and the drain curves it belongs to, for the JFET of the worked example (12 mA, −5 V).
  function curvesSvg() {
    const D = { IDSS: 12, Voff: -5 };
    const VP = -D.Voff;
    const id = (vgs, vds) => {
      const ov = vgs - D.Voff; // pinch-off voltage for this V_GS
      if (ov <= 0) return 0;
      return vds < ov ? (D.IDSS * (2 * ov * vds - vds * vds)) / (VP * VP) : sq(D)(vgs);
    };
    const b = F(744, 366, 'Left: the transfer characteristic of a JFET with a saturation current of 12 milliamps and a cutoff voltage of minus 5 volts: a parabola from zero at minus 5 volts to 12 milliamps at 0 volts, with the example points 0.48, 3, 7.68 and 12 milliamps marked. Right: its drain curves for the same four gate voltages. Each rises through the ohmic region, reaches the dashed pinch-off line where V_DS equals V_GS minus V_GS(off), and then stays level in the constant-current region');
    const C = b.C;
    b.text(144, 22, 'Transfer characteristic', { sz: 13.5 });
    b.text(524, 22, 'Drain curves at the same four gate voltages', { sz: 13.5 });
    const R1 = { x: 30, y: 56, w: 222, h: 236 }, R2 = { x: 330, y: 56, w: 352, h: 236 };
    const X2 = (v) => R2.x + (v / 12) * R2.w, Y2 = (i) => R2.y + R2.h - (i / 13) * R2.h;
    const par = [];
    for (let j = 0; j <= 40; j++) {
      const v = (Math.sqrt(13 / D.IDSS) * VP * j) / 40;
      par.push([X2(v), Y2((D.IDSS * v * v) / (VP * VP))]);
    }
    b.area(par.concat([[X2(0), Y2(13)]]), { c: C.accent, op: 0.1 });
    b.area(par.concat([[X2(12), Y2(13)], [X2(12), Y2(0)]]), { c: C.analog, op: 0.07 });
    const P1 = b.axes(R1, { x0: -5.4, x1: 0, y0: 0, y1: 13, xt: [-5, -4, -3, -2, -1], yt: [] });
    b.text(R1.x + R1.w, R1.y + R1.h + 36, 'V_{GS}, V', { a: 'r', sz: 12.5 });
    b.text(R1.x + R1.w + 8, R1.y - 8, 'I_{D}, mA', { a: 'l', sz: 12.5 });
    const P2 = b.axes(R2, { x0: 0, x1: 12, y0: 0, y1: 13, xt: [2, 4, 6, 8, 10, 12], yt: [3, 6, 9, 12], xl: 'V_{DS}, V' });
    const pts = [0, -1, -2.5, -4];
    pts.forEach((vgs) => {
      const i = sq(D)(vgs);
      const hot = vgs === -1;
      b.line(P1.X(vgs), P1.Y(i), R2.x, P1.Y(i), { c: C.muted, w: 1.2, dash: '3 4' });
      b.curve((v) => id(vgs, v), P2, 0, 12, { c: hot ? C.analog : C.ink, w: hot ? 2.8 : 1.8, n: 240 });
      b.text(R2.x + R2.w + 7, P2.Y(i) + 4, (vgs ? neg(vgs, vgs % 1 ? 1 : 0) : '0') + ' V', { a: 'l', sz: 12.5, c: hot ? C.analog : C.ink });
    });
    b.text(R2.x + R2.w + 7, R2.y - 8, 'V_{GS}', { a: 'l', sz: 12.5 });
    b.wire(par, { c: C.muted, w: 1.6, dash: '6 4' });
    b.curve(sq(D), P1, -5.4, 0, { c: C.analog, w: 2.8 });
    pts.forEach((vgs) => {
      const i = sq(D)(vgs);
      b.ring(P1.X(vgs), P1.Y(i));
      b.text(P1.X(vgs) - 9, P1.Y(i) - 7, r2(i, i % 1 ? 2 : 0) + ' mA' + (vgs ? '' : ' = I_{DSS}'), { a: 'r', sz: 12.5, halo: 1 });
    });
    b.text(P1.X(-5), P1.Y(0) + 36, 'V_{GS(off)}', { sz: 12.5, c: C.analog });
    b.text(R1.x - 4, P1.Y(9.8), 'I_{D} = I_{DSS} ×', { a: 'l', sz: 12.5 });
    b.text(R1.x - 4, P1.Y(9.8) + 18, '(1 − V_{GS} / V_{GS(off)})^{2}', { a: 'l', sz: 12.5 });
    b.text(P2.X(1.05), P2.Y(12.1), 'OHMIC', { sz: 12, c: C.accent });
    b.text(P2.X(8.4), P2.Y(9.9), 'CONSTANT CURRENT', { sz: 12, c: C.analog });
    b.text(P2.X(4.7), P2.Y(4.9), 'pinch-off line:', { a: 'l', sz: 12, c: C.muted, b: 0, halo: 1 });
    b.text(P2.X(4.7), P2.Y(4.9) + 15, 'V_{DS} = V_{GS} − V_{GS(off)}', { a: 'l', sz: 12, c: C.muted, b: 0, halo: 1 });
    b.ring(P2.X(4), P2.Y(sq(D)(-1)), { c: C.analog });
    b.text(P2.X(4) + 12, P2.Y(sq(D)(-1)) + 19, 'pinches off at −1 − (−5) = 4 V', { a: 'l', sz: 12.5, halo: 1 });
    b.text(R2.x + R2.w / 2, R2.y + R2.h + 62, 'CUTOFF: with V_{GS} at −5 V or beyond, the curve lies along the bottom axis', { sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  // The self-bias circuit drawn from its origin. v: value texts {vdd, rd, rs, rg}. Returns the pin points.
  function jfetCkt(b, ox, oy, v, divider) {
    v = v || {};
    const C = b.C;
    const lab = (x, y, name, val, a) => {
      b.text(x, val ? y - 3 : y + 4, name, { a, sz: 13 });
      if (val) b.text(x, y + 13, val, { a, sz: 12, c: C.muted, b: 0 });
    };
    const j = b.jfet(ox + 118, oy + 118);
    const dx = j.d[0], yR = oy + 32, yG = oy + 214, xg = ox + 56;
    b.line(divider ? xg - 14 : dx - 22, yR, dx + 22, yR, { w: 2.6, c: C.ink });
    b.text(divider ? (xg + dx) / 2 : dx, yR - 9, v.vdd || '+V_{DD}', { sz: 13, c: C.pos });
    b.res(dx, yR, dx, j.d[1], { len: 36 });
    lab(dx + 13, (yR + j.d[1]) / 2, 'R_{D}', v.rd, 'l');
    b.res(dx, j.s[1], dx, yG, { len: 36 });
    lab(dx + 13, (j.s[1] + yG) / 2, 'R_{S}', v.rs, 'l');
    b.gnd(dx, yG);
    b.line(xg, j.g[1], j.g[0], j.g[1]);
    b.res(xg, j.g[1], xg, yG, { len: 36 });
    lab(xg - 13, (j.g[1] + yG) / 2, divider ? 'R_{2}' : 'R_{G}', divider ? v.r2 : v.rg, 'r');
    b.gnd(xg, yG);
    if (divider) {
      b.res(xg, yR, xg, j.g[1], { len: 36 });
      lab(xg - 13, (yR + j.g[1]) / 2, 'R_{1}', v.r1, 'r');
      b.dot(xg, j.g[1]);
    }
    return { g: j.g, d: j.d, s: j.s, dx, xg, yR, yG };
  }

  // Self-bias circuit and graphical Q-points for the two extreme devices of one type.
  function selfBiasFigure() {
    const A = { IDSS: 6, Voff: -2.5 }, B = { IDSS: 14, Voff: -6 };
    const RS = 0.47, VFIX = -1.5;
    const qa = qpoint(A, RS, 0), qb = qpoint(B, RS, 0);
    const b = F(744, 344, 'Left: the self-bias circuit, the gate grounded through R_G and a resistor R_S in the source lead. Right: the transfer curves of the weakest and the strongest JFET of one type. A fixed gate voltage of minus 1.5 volts gives 0.96 or 7.9 milliamps. The self-bias line for 470 ohms crosses the two curves at ' + r2(qa[1], 1) + ' and ' + r2(qb[1], 1) + ' milliamps, a much smaller spread');
    const C = b.C;
    b.panel(4, 4, 232, 336, 'Self-bias');
    b.panel(244, 4, 496, 336, 'Two JFETs of the same type');
    const n = jfetCkt(b, 26, 30, {});
    b.text(n.xg + 2, n.g[1] - 9, '0 V', { a: 'l', sz: 12.5, c: C.accent });
    b.text(n.dx - 9, n.s[1] + 6, 'V_{S}', { a: 'r', sz: 12.5, c: C.accent });
    b.cur(n.dx - 14, n.d[1] - 34, n.dx - 14, n.d[1] - 8);
    b.text(n.dx - 22, n.d[1] - 16, 'I_{D}', { a: 'r', sz: 13, c: C.analog });
    b.text(120, 290, 'V_{G} = 0 and V_{S} = I_{D} R_{S},', { sz: 12.5, c: C.muted, b: 0 });
    b.text(120, 310, 'so V_{GS} = −I_{D} R_{S}', { sz: 13, c: C.analog });
    const R = { x: 282, y: 60, w: 300, h: 216 };
    const P = b.axes(R, { x0: -6.4, x1: 0, y0: 0, y1: 15, xt: [-6, -5, -4, -3, -2, -1], yt: [], xl: '', yl: 'I_{D}, mA', yla: 'r', ylx: 6 });
    b.text(R.x, R.y + R.h + 36, 'V_{GS}, V', { a: 'l', sz: 12.5 });
    [5, 10, 15].forEach((i) => {
      b.line(P.X(0), P.Y(i), P.X(0) + 4, P.Y(i), { c: C.muted, w: 1.5 });
      b.text(P.X(0) + 8, P.Y(i) + 4, String(i), { a: 'l', sz: 11.5, c: C.muted, b: 0, mono: 1 });
    });
    b.line(P.X(VFIX), P.Y(0), P.X(VFIX), R.y, { c: C.muted, w: 1.5, dash: '5 4' });
    b.curve(sq(B), P, -6.4, 0, { c: C.ink, w: 2.2 });
    b.curve(sq(A), P, -6.4, 0, { c: C.accent, w: 2.2 });
    b.line(P.X(0), P.Y(0), P.X(-6.4), P.Y(6.4 / RS), { c: C.analog, w: 2.6 });
    b.text(P.X(-6.3), P.Y(5.1), 'strongest: 14 mA, −6 V', { a: 'l', sz: 12.5 });
    b.text(P.X(-6.3), P.Y(5.1) + 17, 'weakest: 6 mA, −2.5 V', { a: 'l', sz: 12.5, c: C.accent });
    b.text(P.X(-5.9), P.Y(14.1), 'bias line', { a: 'l', sz: 12.5, c: C.analog, halo: 1 });
    b.text(P.X(-5.9), P.Y(14.1) + 16, 'I_{D} = −V_{GS} / 470 Ω', { a: 'l', sz: 12.5, c: C.analog, halo: 1 });
    b.text(P.X(VFIX) - 5, R.y + 12, 'fixed −1.5 V', { a: 'r', sz: 12, c: C.muted, b: 0, halo: 1 });
    [sq(A)(VFIX), sq(B)(VFIX)].forEach((i) => b.ring(P.X(VFIX), P.Y(i), { c: C.muted }));
    [qa, qb].forEach((q) => b.mark(P.X(q[0]), P.Y(q[1])));
    // the two spreads, as brackets beside the graph
    const bracket = (x, i1, i2, col) => b.wire([[x - 6, P.Y(i1)], [x, P.Y(i1)], [x, P.Y(i2)], [x - 6, P.Y(i2)]], { c: col, w: 2 });
    bracket(614, sq(A)(VFIX), sq(B)(VFIX), C.muted);
    b.text(624, P.Y(sq(B)(VFIX)) - 26, 'fixed V_{GS}:', { a: 'l', sz: 12.5, c: C.muted });
    b.text(624, P.Y(sq(B)(VFIX)) - 9, r2(sq(A)(VFIX)) + ' to ' + r2(sq(B)(VFIX), 1) + ' mA', { a: 'l', sz: 12.5, c: C.muted });
    bracket(632, qa[1], qb[1], C.analog);
    b.text(640, (P.Y(qa[1]) + P.Y(qb[1])) / 2 - 3, 'self-bias:', { a: 'l', sz: 12.5, c: C.analog });
    b.text(640, (P.Y(qa[1]) + P.Y(qb[1])) / 2 + 14, r2(qa[1], 1) + ' to ' + r2(qb[1], 1) + ' mA', { a: 'l', sz: 12.5, c: C.analog });
    return b.svg();
  }

  // The self-bias example (10 mA, −4 V, 470 Ω, 1.5 kΩ, 15 V): the circuit with its voltages, and both roots on the graph.
  function selfBiasExampleSvg(solved) {
    const D = { IDSS: 10, Voff: -4 }, RS = 0.47, RD = 1.5, VDD = 15;
    if (!solved) {
      const g = F(300, 276, 'The self-biased JFET of the example: gate to ground through 1 megohm, 470 ohms in the source lead, 1.5 kilohms in the drain lead, 15 volt supply');
      jfetCkt(g, 50, 10, { vdd: '+15 V', rd: '1.5 kΩ', rs: '470 Ω', rg: '1 MΩ' });
      g.text(150, 266, 'I_{DSS} = 10 mA, V_{GS(off)} = −4 V', { sz: 12.5, c: g.C.muted, b: 0 });
      return g.svg();
    }
    const q = qpoint(D, RS, 0);
    const a = D.IDSS * (RS / D.Voff) * (RS / D.Voff), bq = (2 * D.IDSS * RS) / D.Voff - 1, c = D.IDSS; // a·x² + bq·x + c = 0 with x = I_D
    const root2 = (-bq + Math.sqrt(bq * bq - 4 * a * c)) / (2 * a);
    const vs = q[1] * RS, vd = VDD - q[1] * RD;
    const b = F(744, 344, 'Left: the self-biased JFET of the example with its DC voltages: gate 0 volts, source ' + r2(vs) + ' volts, drain ' + r2(vd, 1) + ' volts, drain current ' + r2(q[1]) + ' milliamps. Right: the bias line for 470 ohms crosses the transfer curve at the Q-point, minus ' + r2(-q[0]) + ' volts and ' + r2(q[1]) + ' milliamps. The second solution of the quadratic, ' + r2(root2, 1) + ' milliamps at minus ' + r2(root2 * RS, 1) + ' volts, lies on the part of the parabola beyond cutoff, where the real JFET carries no current');
    const C = b.C;
    b.panel(4, 4, 250, 336, 'The example circuit');
    b.panel(262, 4, 478, 336, 'Two roots, one real Q-point');
    const n = jfetCkt(b, 40, 30, { vdd: '+15 V', rd: '1.5 kΩ', rs: '470 Ω', rg: '1 MΩ' });
    b.text(n.xg + 2, n.g[1] - 9, '0 V', { a: 'l', sz: 12.5, c: C.accent });
    b.dot(n.dx, n.d[1] - 2, { c: C.accent });
    b.text(n.dx - 9, n.d[1] + 3, r2(vd, 1) + ' V', { a: 'r', sz: 12.5, c: C.accent });
    b.dot(n.dx, n.s[1] + 2, { c: C.accent });
    b.text(n.dx - 9, n.s[1] + 8, r2(vs) + ' V', { a: 'r', sz: 12.5, c: C.accent });
    b.cur(n.dx + 62, n.yR + 14, n.dx + 62, n.yR + 44);
    b.text(n.dx + 62, n.yR + 60, r2(q[1]) + ' mA', { sz: 12.5, c: C.analog });
    b.text(129, 290, 'V_{GS} = 0 − ' + r2(vs) + ' V = −' + r2(vs) + ' V', { sz: 12.5 });
    b.text(129, 310, 'V_{DS} = ' + r2(vd, 1) + ' − ' + r2(vs, 1) + ' = ' + r2(vd - vs, 1) + ' V', { sz: 12.5 });
    const R = { x: 300, y: 60, w: 380, h: 216 };
    const P = b.axes(R, { x0: -11, x1: 0, y0: 0, y1: 24, xt: [-10, -8, -6, -4, -2], yt: [], xl: '', yl: 'I_{D}, mA', yla: 'r', ylx: 6 });
    b.text(R.x, R.y + R.h + 36, 'V_{GS}, V', { a: 'l', sz: 12.5 });
    [5, 10, 15, 20].forEach((i) => {
      b.line(P.X(0), P.Y(i), P.X(0) + 4, P.Y(i), { c: C.muted, w: 1.5 });
      b.text(P.X(0) + 8, P.Y(i) + 4, String(i), { a: 'l', sz: 11.5, c: C.muted, b: 0, mono: 1 });
    });
    // the parabola of the formula continues beyond cutoff; the real device does not
    b.curve((v) => D.IDSS * Math.pow(1 - v / D.Voff, 2), P, -11, D.Voff, { c: C.muted, w: 1.6, dash: '5 4' });
    b.curve(sq(D), P, -11, 0, { c: C.ink, w: 2.4, n: 300 });
    b.line(P.X(0), P.Y(0), P.X(-11), P.Y(11 / RS), { c: C.analog, w: 2.6 });
    b.mark(P.X(q[0]), P.Y(q[1]), { r: 6 });
    b.line(P.X(q[0]), P.Y(11.4), P.X(q[0]), P.Y(q[1]) - 9, { c: C.ink, w: 1.2 });
    b.text(P.X(-0.4), P.Y(12.2), 'Q: −' + r2(-q[0]) + ' V, ' + r2(q[1]) + ' mA', { a: 'r', sz: 13 });
    b.ring(P.X(-root2 * RS), P.Y(root2), { c: C.bad, r: 5 });
    b.text(P.X(-root2 * RS) + 12, P.Y(root2) + 2, 'the other root:', { a: 'l', sz: 12.5, c: C.bad, halo: 1 });
    b.text(P.X(-root2 * RS) + 12, P.Y(root2) + 18, r2(root2, 1) + ' mA at −' + r2(root2 * RS, 1) + ' V', { a: 'l', sz: 12.5, c: C.bad, halo: 1 });
    b.text(P.X(-0.4), P.Y(21.6), 'Beyond V_{GS(off)} = −4 V the real JFET', { a: 'r', sz: 12, c: C.muted, b: 0 });
    b.text(P.X(-0.4), P.Y(21.6) + 16, 'is off: only the formula goes on.', { a: 'r', sz: 12, c: C.muted, b: 0 });
    b.text(P.X(-10.9), P.Y(5.4), 'dashed: the formula', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(P.X(-10.9), P.Y(5.4) + 16, 'beyond cutoff', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(P.X(-7), P.Y(6.6), 'bias line, 470 Ω', { a: 'l', sz: 12.5, c: C.analog });
    return b.svg();
  }

  // Voltage-divider bias: the circuit, and its flatter bias line against the self-bias line for the same two devices.
  function dividerBiasSvg() {
    const A = { IDSS: 6, Voff: -2.5 }, B = { IDSS: 14, Voff: -6 };
    const VG = 4, RS2 = 1.8, RS1 = 0.47;
    const sa = qpoint(A, RS1, 0), sb = qpoint(B, RS1, 0), da = qpoint(A, RS2, VG), db = qpoint(B, RS2, VG);
    const b = F(744, 344, 'Left: voltage-divider bias for a JFET; resistors R1 and R2 put a positive voltage on the gate and a larger resistor R_S sits in the source lead. Right: the transfer curves of the weakest and strongest JFET of one type with two bias lines. The self-bias line for 470 ohms starts at the origin and gives ' + r2(sa[1], 1) + ' to ' + r2(sb[1], 1) + ' milliamps. The divider line starts at plus 4 volts, is flatter because R_S is 1.8 kilohms, and gives ' + r2(da[1], 1) + ' to ' + r2(db[1], 1) + ' milliamps');
    const C = b.C;
    b.panel(4, 4, 232, 336, 'Voltage-divider bias');
    b.panel(244, 4, 496, 336, 'A flatter line, a smaller spread');
    const n = jfetCkt(b, 26, 30, {}, true);
    b.text(n.xg + 6, n.g[1] - 9, 'V_{G}', { a: 'l', sz: 12.5, c: C.accent });
    b.text(120, 292, 'V_{G} = V_{DD} × R_{2} / (R_{1} + R_{2})', { sz: 12.5 });
    b.text(120, 312, 'V_{GS} = V_{G} − I_{D} R_{S}', { sz: 13, c: C.analog });
    const R = { x: 286, y: 60, w: 400, h: 216 };
    const P = b.axes(R, { x0: -6.4, x1: 4.6, y0: 0, y1: 15, xt: [-6, -4, -2, 2, 4], yt: [], xl: 'V_{GS}, V', yl: 'I_{D}, mA', yla: 'r', ylx: -8 });
    [5, 10, 15].forEach((i) => {
      b.line(P.X(0), P.Y(i), P.X(0) + 4, P.Y(i), { c: C.muted, w: 1.5 });
      b.text(P.X(0) + 8, P.Y(i) + 4, String(i), { a: 'l', sz: 11.5, c: C.muted, b: 0, mono: 1 });
    });
    b.curve(sq(B), P, -6.4, 0, { c: C.ink, w: 2.2 });
    b.curve(sq(A), P, -6.4, 0, { c: C.accent, w: 2.2 });
    b.line(P.X(0), P.Y(0), P.X(-6.4), P.Y(6.4 / RS1), { c: C.muted, w: 1.8, dash: '6 4' });
    b.line(P.X(VG), P.Y(0), P.X(-6.4), P.Y((VG + 6.4) / RS2), { c: C.analog, w: 2.6 });
    [sa, sb].forEach((q) => b.ring(P.X(q[0]), P.Y(q[1]), { c: C.muted }));
    [da, db].forEach((q) => b.mark(P.X(q[0]), P.Y(q[1])));
    b.mark(P.X(VG), P.Y(0), { r: 4, c: C.analog });
    b.text(P.X(VG), P.Y(0) - 12, 'V_{G} = +4 V', { sz: 12.5, c: C.analog });
    b.text(P.X(-0.55), P.Y(13.4), 'strongest', { a: 'r', sz: 12.5 });
    b.text(P.X(0) + 10, P.Y(7.3), 'weakest', { a: 'l', sz: 12.5, c: C.accent });
    b.text(P.X(-5.3), P.Y(14.3), 'self-bias, 470 Ω:', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(-5.3), P.Y(14.3) + 16, r2(sa[1], 1) + ' to ' + r2(sb[1], 1) + ' mA', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(1.1), P.Y(11), 'divider, R_{S} = 1.8 kΩ:', { a: 'l', sz: 12.5, c: C.analog });
    b.text(P.X(1.1), P.Y(11) + 16, r2(da[1], 1) + ' to ' + r2(db[1], 1) + ' mA', { a: 'l', sz: 12.5, c: C.analog });
    return b.svg();
  }

  // The start of the drain curves: straight lines whose slope the gate sets (ohmic-region formula, 10 mA, −4 V).
  function vcrSvg() {
    const D = { IDSS: 10, Voff: -4 };
    const ron = -D.Voff / (2 * D.IDSS); // kΩ
    const id = (vgs) => (vds) => (D.IDSS * (2 * (vgs - D.Voff) * vds - vds * vds)) / (D.Voff * D.Voff);
    const b = F(640, 300, 'Drain current against drain–source voltage for small voltages, up to half a volt, at gate voltages of 0, minus 1, minus 2 and minus 3 volts. Each curve is nearly a straight line through the origin, like a resistor: 200 ohms at 0 volts, 267 ohms at minus 1 volt, 400 ohms at minus 2 volts and 800 ohms at minus 3 volts');
    const C = b.C;
    const R = { x: 64, y: 44, w: 330, h: 200 };
    const P = b.axes(R, { x0: 0, x1: 0.5, y0: 0, y1: 2.5, xt: [0.1, 0.2, 0.3, 0.4, 0.5], yt: [0.5, 1, 1.5, 2, 2.5], fx: (v) => v.toFixed(1), fy: (v) => v.toFixed(1), xl: 'V_{DS}, V', yl: 'I_{D}, mA' });
    b.text(410, 34, 'V_{GS}', { a: 'l', sz: 12.5 });
    b.text(478, 34, 'acts as', { a: 'l', sz: 12.5 });
    [0, -1, -2, -3].forEach((vgs, k) => {
      const col = k === 0 ? C.analog : C.ink;
      b.curve(id(vgs), P, 0, 0.5, { c: col, w: k === 0 ? 2.8 : 2 });
      const ye = Math.max(P.Y(id(vgs)(0.5)), R.y);
      const r = (ron / (1 - vgs / D.Voff)) * 1000;
      const yl = k === 0 ? 62 : ye + 4;
      b.text(410, yl, (vgs ? neg(vgs) : '0') + ' V', { a: 'l', sz: 13, c: col });
      b.text(478, yl, Math.round(r) + ' Ω', { a: 'l', sz: 13, c: col });
    });
    b.text(410, 244, 'r_{DS} = 200 Ω / (1 − V_{GS} / V_{GS(off)})', { a: 'l', sz: 12.5, c: C.muted, b: 0 });
    b.text(410, 262, 'here V_{GS(off)} = −4 V', { a: 'l', sz: 12.5, c: C.muted, b: 0 });
    return b.svg();
  }

  EL.lesson({
    id: 'jfet',
    subcategory: 'semiconductors',
    title: 'JFETs',
    summary: 'The junction field-effect transistor: a channel whose width — and so its current — is squeezed by the depletion regions of a reverse-biased gate. Voltage-controlled, almost no gate current, square-law transfer curve.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Explain how the depletion regions of the gate junction control the channel, and what pinch-off and $V_{GS(off)}$ mean',
      'Read the drain characteristics: ohmic region, pinch-off, constant-current region, cutoff',
      'Use the square law $I_D = I_{DSS}(1 - V_{GS}/V_{GS(off)})^2$',
      'Bias a JFET with self-bias or voltage-divider bias and find the Q-point graphically and algebraically',
      'Compare JFETs with BJTs and MOSFETs and use a JFET as a voltage-controlled resistor or switch',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 17, section 17-5 DC Operation of FETs (JFET characteristics, self-bias, voltage-divider bias)' },
      { book: 'grob', where: 'Chapter 30, sections 30-1 JFETs and Their Characteristics and 30-2 JFET Biasing Techniques' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.3 Junction Field-Effect Transistors)' },
    ],
    tags: ['JFET', 'FET', 'pinch-off', 'IDSS', 'VGS(off)', 'self-bias', 'square law'],
    blocks: [
      { type: 'text', md:
        'A [[bipolar junction transistor]] is *current*-controlled: base current in, collector current out. A [[field-effect transistor]] is *voltage*-controlled: the voltage on its gate sets the current, and the gate itself draws practically nothing. You have met one FET already, the [MOSFET](#lesson-mosfet). The **[[JFET]]** — junction FET — is the older, simpler cousin.\n\n' +
        'Picture a soft garden hose with water flowing through it. Squeeze it from both sides and less water gets through; squeeze hard enough and the flow stops. In a JFET the “hose” is a conducting **channel** of doped silicon, and the hands that squeeze it are the **depletion regions** of a reverse-biased PN junction. The gate voltage sets how hard they squeeze.' },

      { type: 'text', md:
        '## Construction\n\n' +
        'An **n-channel JFET** is a bar of N-type silicon with a contact at each end: the **source** (where electrons enter) and the **drain** (where they leave). Two P-type regions, connected together, are diffused into the sides of the bar: the **gate**. Each gate region forms a PN junction with the channel.\n\n' +
        'In normal use the gate–channel junctions are always **reverse-biased**: for an n-channel JFET the gate is made negative with respect to the source. A reverse-biased junction passes only a tiny [[leakage current]] (nanoamps), which is why a JFET’s input resistance is enormous — typically 10⁹ Ω or more. A **p-channel JFET** is the mirror image: P-type channel, N-type gate, all polarities reversed.' },
      { type: 'figure', svg: structureFigure(), caption: 'An n-channel JFET. Left: the channel between source and drain, with the P-type gate regions on both sides and the depletion region around each gate junction. Right: the symbols. The gate arrow points into an n-channel (from P to N, like a diode) and out of a p-channel.' },

      { type: 'text', md:
        '## Squeezing the channel: $V_{GS}$\n\n' +
        'With the gate tied to the source ($V_{GS}$ = 0) only the thin built-in [[depletion region]] eats into the channel: it is wide open, and the current is the largest the JFET can carry.\n\n' +
        'Make the gate negative and the reverse bias grows. The depletion regions — which contain no free electrons — spread into the channel from both sides. The conducting path gets narrower, its resistance rises and the drain current falls. At one particular voltage the two depletion regions meet in the middle and the channel is closed: the [[gate–source cutoff voltage]] $V_{GS(off)}$, typically −0.5 V to −8 V. Beyond it, $I_D$ ≈ 0.\n\n' +
        'So the gate voltage *depletes* a channel that is normally conducting. A JFET is a **depletion-mode** device: it is ON with zero gate voltage and you turn it OFF with reverse bias — the opposite of the enhancement MOSFETs used in logic.' },
      { type: 'figure', svg: squeezeSvg(), caption: 'The same JFET ($V_{GS(off)}$ = −4 V, $I_{DSS}$ = 10 mA) at three gate voltages, with only a small drain voltage. The depletion regions (dashed) hold no free electrons, so only the strip between them conducts. They widen as the gate goes negative and meet at $V_{GS(off)}$.' },

      { type: 'text', md:
        '## Pinch-off and the constant-current region\n\n' +
        'Now hold $V_{GS}$ fixed and raise the drain–source voltage $V_{DS}$ from zero.\n\n' +
        '1. **Ohmic region.** At small $V_{DS}$ the channel acts like a resistor: double $V_{DS}$ and $I_D$ nearly doubles.\n' +
        '2. **Pinch-off.** The drain end of the channel is more positive than the source end, so the gate junction is more reverse-biased *there*. As $V_{DS}$ rises, the depletion regions bulge toward the drain end until they almost touch. This happens at $V_{DS} = V_{GS} - V_{GS(off)}$, the [[pinch-off]] point.\n' +
        '3. **Constant-current region.** Raising $V_{DS}$ further only lengthens the pinched zone. Any extra voltage is dropped across it, and $I_D$ levels off — the JFET now behaves like a current source whose value is set by $V_{GS}$. This is the region used for amplifiers.\n' +
        '4. **Breakdown.** At a high enough $V_{DS}$ (typically 25–50 V) the gate junction breaks down at the drain end and the current rises sharply. Stay below the rating.\n\n' +
        'The curve for $V_{GS}$ = 0 levels off at the [[drain–source saturation current]] $I_{DSS}$ — the maximum useful drain current. For $V_{GS}$ = 0, pinch-off happens at $V_{DS} = |V_{GS(off)}|$, a value often called the **pinch-off voltage** $V_P$.' },
      { type: 'sim', id: 'jfet-inside', caption: 'Inside an n-channel JFET. Make $V_{GS}$ more negative and watch the depletion regions squeeze the channel; raise $V_{DS}$ and see the channel pinch off at the drain end while the current levels off. The orange dot follows the operating point on both graphs.' },
      { type: 'callout', kind: 'note', title: '“Saturation” means different things', md: 'For a JFET (and a MOSFET), the flat part of the drain curves is often called the *saturation* region — the current has saturated. For a BJT, [[saturation]] means the opposite end: the transistor is fully on with almost no voltage across it. To avoid confusion this course calls the flat JFET region the **constant-current region**.' },
      { type: 'check', question: { type: 'numeric', q: 'A JFET has $V_{GS(off)}$ = −5 V and is biased at $V_{GS}$ = −2 V. At what drain–source voltage does the channel pinch off?', answer: 3, unit: 'V', tolerance: 0.02, calc: '-2-(-5)', explain: 'Pinch-off occurs at $V_{DS} = V_{GS} - V_{GS(off)} = -2 - (-5) = 3$ V. Below 3 V the JFET is in the ohmic region; above it, in the constant-current region.' } },

      { type: 'text', md:
        '## The transfer characteristic: a square law\n\n' +
        'In the constant-current region the drain current depends only on $V_{GS}$. Plotting $I_D$ against $V_{GS}$ gives the [[transfer characteristic]]: a parabola that starts at $I_{DSS}$ (for $V_{GS}$ = 0) and falls to zero at $V_{GS(off)}$.' },
      { type: 'formula', tex: 'I_D = I_{DSS} \\left(1 - \\frac{V_{GS}}{V_{GS(off)}}\\right)^2', caption: 'JFET square law (constant-current region, $V_{GS(off)} \\le V_{GS} \\le 0$)', where: [['I_D', 'drain current (A)'], ['I_{DSS}', 'drain current with $V_{GS}$ = 0 (A), from the datasheet'], ['V_{GS}', 'gate–source voltage (V), negative for an n-channel JFET'], ['V_{GS(off)}', 'gate–source cutoff voltage (V), where $I_D$ falls to zero']] },
      { type: 'example', title: 'Using the square law', problem: 'A JFET has $I_{DSS}$ = 12 mA and $V_{GS(off)}$ = −5 V. Find $I_D$ at $V_{GS}$ = 0, −1, −2.5 and −4 V.', steps: [
        '$V_{GS}$ = 0: $I_D = I_{DSS}$ = **12 mA**.',
        '$V_{GS}$ = −1 V: $V_{GS}/V_{GS(off)} = 0.2$, so $I_D = 12 \\times (0.8)^2 = 12 \\times 0.64$ = **7.68 mA**.',
        '$V_{GS}$ = −2.5 V (half of $V_{GS(off)}$): $I_D = 12 \\times (0.5)^2$ = **3 mA** — only a quarter of $I_{DSS}$.',
        '$V_{GS}$ = −4 V: $I_D = 12 \\times (0.2)^2 = 12 \\times 0.04$ = **0.48 mA**.',
      ], answer: '12 mA, 7.68 mA, 3 mA and 0.48 mA: the curve is steep near 0 V and flattens near cutoff.',
        solved: { svg: curvesSvg(), caption: 'The JFET of the example as two graphs. Left: the square law, with the four answers marked. Right: its drain curves. Each level on the left is the flat part of one curve on the right, and the curve leaves the ohmic region where it meets the dashed pinch-off line.' } },
      { type: 'callout', kind: 'warning', title: 'Huge spread between parts', md: '$I_{DSS}$ and $V_{GS(off)}$ vary enormously between JFETs with the same part number — a datasheet may give $I_{DSS}$ from 1 mA to 5 mA and $V_{GS(off)}$ from −0.5 V to −6 V. A design must work for the whole range, which is what the bias circuits below are for. Also, never forward-bias the gate: above about +0.5 V the gate junction conducts and the high input resistance is gone.' },

      { type: 'text', md:
        '## Biasing a JFET\n\n' +
        'The simplest idea — a fixed negative voltage on the gate (“gate bias”) — works badly: with the spread above, the same $V_{GS}$ could give almost any current from zero to several mA. Two circuits do much better, both with an n-channel JFET running from a single positive supply.\n\n' +
        '### Self-bias\n\n' +
        'Connect the gate to ground through a large resistor $R_G$ (say 1 MΩ; no current flows in it, so the gate sits at 0 V) and put a resistor $R_S$ in the source lead. The drain current through $R_S$ lifts the source to $V_S = I_D R_S$, so the gate is *negative relative to the source*:\n\n' +
        '$$V_{GS} = V_G - V_S = -I_D R_S$$\n\n' +
        'The JFET biases itself. And it is self-correcting: if a particular JFET tries to pass more current, $V_{GS}$ becomes more negative, which pulls the current back down. This is called [[self-bias]].' },
      { type: 'figure', svg: selfBiasFigure(), caption: 'Self-bias. The bias line $I_D = -V_{GS}/R_S$ (here $R_S$ = 470 Ω) crosses each transfer curve at that JFET’s Q-point. For two extreme parts of the same type, a fixed $V_{GS}$ of −1.5 V would give 0.96 mA or 7.9 mA; self-bias gives 2.1 mA or 5.1 mA — a much smaller spread.' },
      { type: 'steps', title: 'Finding the Q-point graphically', items: [
        { title: 'Draw the transfer curve', md: 'Plot a few points from the square law between $V_{GS(off)}$ and 0 (or use the datasheet curve).' },
        { title: 'Draw the bias line', md: 'For self-bias it passes through the origin, with $I_D = -V_{GS}/R_S$. Pick any $V_{GS}$, say −2 V, and mark $I_D = 2/R_S$.' },
        { title: 'Read the intersection', md: 'Where the line crosses the curve is the Q-point: read off $I_D$ and $V_{GS}$.' },
        { title: 'Find the other voltages', md: '$V_S = I_D R_S$, $V_D = V_{DD} - I_D R_D$, $V_{DS} = V_D - V_S$. Check that $V_{DS}$ is above $V_{GS} - V_{GS(off)}$ so the JFET is in its constant-current region.' },
      ] },
      { type: 'example', title: 'Self-bias Q-point by algebra', figure: { svg: selfBiasExampleSvg(false), caption: 'The circuit as given.' }, problem: 'A JFET with $I_{DSS}$ = 10 mA and $V_{GS(off)}$ = −4 V is self-biased with $R_S$ = 470 Ω, $R_D$ = 1.5 kΩ and $V_{DD}$ = 15 V. Find $I_D$, $V_{GS}$ and $V_{DS}$.', steps: [
        'Substitute $V_{GS} = -I_D R_S$ into the square law: $I_D = 10\\text{ mA} \\left(1 - \\frac{470\\, I_D}{4}\\right)^2$.',
        'Working in mA (so $R_S$ = 0.47 kΩ): $x = 10(1 - 0.1175x)^2$, which expands to $0.138x^2 - 3.35x + 10 = 0$.',
        'The quadratic formula gives $x$ = 3.49 or 20.8 mA. The second is impossible: it would make $V_{GS} = -20.8\\text{ mA} \\times 470\\ \\Omega = -9.8$ V, far beyond $V_{GS(off)}$ = −4 V, where the JFET is cut off and carries no current at all (it is also more than $I_{DSS}$). Always keep the root that leaves $V_{GS}$ between $V_{GS(off)}$ and 0, which is the smaller one: **$I_D$ = 3.49 mA**.',
        '$V_{GS} = -3.49\\text{ mA} \\times 470\\ \\Omega$ = **−1.64 V**.',
        '$V_{DS} = 15 - 3.49\\text{ mA} \\times (1.5\\text{ kΩ} + 0.47\\text{ kΩ}) = 15 - 6.9$ = **8.1 V** — well above pinch-off ($-1.64 + 4 = 2.4$ V), so the JFET is in the constant-current region.',
      ], answer: '$I_D$ ≈ 3.5 mA, $V_{GS}$ ≈ −1.64 V, $V_{DS}$ ≈ 8.1 V. Try it in the sim: Self-bias mode, $R_S$ = 470 Ω.',
        solved: { svg: selfBiasExampleSvg(true), caption: 'The example, solved by drawing. The bias line meets the real transfer curve only once, at the Q-point. The second root of the quadratic is where the line meets the dashed continuation of the parabola, which the JFET does not follow: beyond $V_{GS(off)}$ it is simply off.' } },
      { type: 'text', md:
        '### Voltage-divider bias\n\n' +
        'Add a divider $R_1$–$R_2$ to put a positive voltage $V_G$ on the gate. Now $V_{GS} = V_G - I_D R_S$. The bias line no longer passes through the origin: it crosses the $V_{GS}$ axis at $+V_G$ and has slope $-1/R_S$. With a larger $V_G$ and a larger $R_S$ the line is flatter, so the Q-point moves even less between devices — the same idea as voltage-divider bias for a BJT, where a larger voltage across $R_E$ gives more stability. Because the gate draws no current, $R_1$ and $R_2$ can be hundreds of kilohms or megohms.' },
      { type: 'formula', tex: 'V_{GS} = V_G - I_D R_S \\qquad V_G = V_{DD} \\frac{R_2}{R_1 + R_2} \\qquad V_{DS} = V_{DD} - I_D (R_D + R_S)', caption: 'JFET voltage-divider bias (self-bias is the case $V_G$ = 0)', where: [['V_G', 'gate voltage to ground (V)'], ['R_S, R_D', 'source and drain resistors (Ω)'], ['R_1, R_2', 'gate divider resistors (Ω)'], ['V_{DD}', 'drain supply voltage (V)']] },
      { type: 'figure', svg: dividerBiasSvg(), caption: 'Voltage-divider bias for the same two extreme JFETs. Starting the bias line at $+V_G$ instead of the origin lets $R_S$ be larger, so the line is flatter and the two Q-points are closer together: 2.7 mA and 3.8 mA here, against 2.1 mA and 5.1 mA with self-bias.' },
      { type: 'check', question: { type: 'mcq', q: 'Why is self-bias better than applying a fixed $V_{GS}$ to a JFET?', choices: [
        'If a JFET passes more current, $V_{GS}$ becomes more negative and pulls the current back down',
        'It makes the gate current larger and therefore more predictable',
        'It forward-biases the gate so the JFET turns on harder',
        'It removes the need for a drain resistor',
      ], answer: 0, explain: 'With $V_{GS} = -I_D R_S$, any increase in $I_D$ automatically makes the gate more negative, reducing $I_D$ again. That negative feedback squeezes the spread of Q-points between different devices.' } },

      { type: 'text', md:
        '## JFET, BJT or MOSFET?\n\n' +
        'All three can amplify and switch. Each has its own strengths.' },
      { type: 'table', head: ['', 'BJT', 'JFET', 'Enhancement MOSFET'], rows: [
        ['Controlled by', 'base current', 'gate voltage (reverse-biased junction)', 'gate voltage (insulated gate)'],
        ['Input resistance', 'low (kΩ)', 'very high (~10⁹ Ω)', 'extremely high (~10¹² Ω and more)'],
        ['With zero input', 'off', '**on** ($I_{DSS}$) — depletion mode', 'off — enhancement mode'],
        ['Transfer law', 'exponential ($I_C$ vs $V_{BE}$)', 'square law', 'square law (above threshold)'],
        ['Gain ($g_m$ at same current)', 'highest', 'moderate', 'moderate'],
        ['Noise', 'low', '**very low** — great for small signals', 'higher at low frequencies'],
        ['ESD sensitivity', 'robust', 'fairly robust', 'gate oxide easily damaged'],
        ['Typical use', 'general amplifiers, switches', 'low-noise preamps, input stages, analog switches, current sources', 'power switching, all digital logic'],
      ], caption: 'Comparing the three transistor families (typical figures).' },

      { type: 'text', md:
        '## Two more jobs: voltage-controlled resistor and switch\n\n' +
        'Close to the origin of the drain curves — small $V_{DS}$, well below pinch-off — the JFET is simply a resistor whose value the gate sets. Its lowest value, $r_{DS(on)}$, is at $V_{GS}$ = 0 (typically 50–500 Ω), and it rises toward infinity as $V_{GS}$ approaches $V_{GS(off)}$. That makes the JFET a [[voltage-controlled resistor]]: used in automatic gain control, in oscillators that stabilize their own amplitude, and in electronic attenuators.\n\n' +
        'Go to the extremes and it is an **analog switch**: $V_{GS}$ = 0 is ON (a few hundred ohms), $V_{GS}$ beyond $V_{GS(off)}$ is OFF (gigaohms). Audio muting circuits and sample-and-hold circuits use JFET switches. And a JFET with its gate tied to its source is a simple two-terminal **constant-current source** of about $I_{DSS}$.' },
      { type: 'formula', tex: 'r_{DS} \\approx \\frac{r_{DS(on)}}{1 - V_{GS}/V_{GS(off)}} \\qquad r_{DS(on)} \\approx \\frac{|V_{GS(off)}|}{2 I_{DSS}}', caption: 'Channel resistance in the ohmic region (small $V_{DS}$)', where: [['r_{DS}', 'drain–source resistance at the given $V_{GS}$ (Ω)'], ['r_{DS(on)}', 'resistance with $V_{GS}$ = 0 (Ω)']] },
      { type: 'figure', svg: vcrSvg(), caption: 'The first half volt of the drain curves of a JFET with $I_{DSS}$ = 10 mA and $V_{GS(off)}$ = −4 V. Each is close to a straight line through the origin, which is what a resistor’s graph looks like, and the gate voltage sets its slope.' },
      { type: 'reveal', title: 'Dig deeper: transconductance', md: 'Because the JFET is voltage-controlled, its gain is described by the **transconductance** $g_m = \\Delta I_D / \\Delta V_{GS}$ — the slope of the transfer curve at the Q-point, in siemens. Differentiating the square law gives $g_m = g_{m0}(1 - V_{GS}/V_{GS(off)})$ with $g_{m0} = 2I_{DSS}/|V_{GS(off)}|$. For the example above (10 mA, −4 V) $g_{m0}$ = 5 mS, and at the Q-point ($V_{GS}$ = −1.64 V) $g_m$ ≈ 3 mS. How $g_m$ turns into voltage gain is covered in the amplifier lessons.' },
      { type: 'keypoints', items: [
        'A JFET is a channel between source and drain whose width is set by the depletion regions of a reverse-biased gate junction. Gate current is almost zero.',
        'It is a depletion-mode device: fully on at $V_{GS}$ = 0 (current $I_{DSS}$), off at $V_{GS} \\le V_{GS(off)}$.',
        'Raising $V_{DS}$ pinches the channel off at the drain end at $V_{DS} = V_{GS} - V_{GS(off)}$; beyond that the current is nearly constant.',
        'In the constant-current region $I_D = I_{DSS}(1 - V_{GS}/V_{GS(off)})^2$.',
        'Self-bias ($V_{GS} = -I_D R_S$) and voltage-divider bias ($V_{GS} = V_G - I_D R_S$) give stable Q-points despite the large spread in $I_{DSS}$ and $V_{GS(off)}$. The Q-point is where the bias line crosses the transfer curve.',
        'Below pinch-off a JFET is a voltage-controlled resistor; switched between the two extremes ($V_{GS}$ = 0 and beyond $V_{GS(off)}$) it is an analog switch.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'Why does a JFET draw almost no gate current in normal operation?', choices: [
        'The gate–channel junction is reverse-biased',
        'The gate is insulated from the channel by a layer of oxide',
        'The gate is made of metal',
        'The channel has no free electrons',
      ], answer: 0, explain: 'The JFET gate forms a PN junction with the channel and is kept reverse-biased, so only a tiny leakage current flows. An oxide-insulated gate is the MOSFET’s trick, not the JFET’s.' },
      { type: 'numeric', q: 'A JFET has $I_{DSS}$ = 8 mA and $V_{GS(off)}$ = −3 V. What is $I_D$ at $V_{GS}$ = −1 V?', answer: 3.56, unit: 'mA', tolerance: 0.02, calc: '8e-3*(1-(-1)/(-3))^2', explain: '$I_D = 8 \\times (1 - (-1)/(-3))^2 = 8 \\times (2/3)^2 = 8 \\times 0.444 = 3.56$ mA.' },
      { type: 'tf', q: 'When a JFET’s channel pinches off, the drain current falls to zero.', answer: false, explain: 'Pinch-off is where the drain current *stops increasing*, not where it stops. Beyond pinch-off the current stays nearly constant. The current is zero only at cutoff, when $V_{GS} \\le V_{GS(off)}$.' },
      { type: 'mcq', q: 'An n-channel JFET has $V_{GS(off)}$ = −4 V and is biased at $V_{GS}$ = −1 V. At which $V_{DS}$ does it reach pinch-off?', choices: ['3 V', '4 V', '5 V', '1 V'], answer: 0, calc: '-1-(-4)', explain: '$V_{DS(p)} = V_{GS} - V_{GS(off)} = -1 - (-4) = 3$ V.' },
      { type: 'numeric', q: 'A self-biased JFET has $R_S$ = 820 Ω and a measured drain current of 2.5 mA. What is $V_{GS}$?', answer: -2.05, unit: 'V', tolerance: 0.02, calc: [{ expr: '2.5e-3*820', label: '$V_S = I_D R_S$' }, { expr: '-Ans', label: '$V_{GS} = 0 - V_S$' }], explain: 'The gate is at 0 V and the source at $I_D R_S = 2.5\\text{ mA} \\times 820\\ \\Omega = 2.05$ V, so $V_{GS} = 0 - 2.05 = -2.05$ V.' },
      { type: 'multi', q: 'Which statements about an n-channel JFET are true? (Select all.)', choices: [
        'It conducts with $V_{GS}$ = 0',
        'Its input resistance is very high',
        'Its transfer characteristic is a square law',
        'It is turned on by making the gate positive',
        'Its $I_{DSS}$ is the same for every device of a given type',
      ], answer: [0, 1, 2], explain: 'A JFET is a depletion-mode device (on at $V_{GS}$ = 0, turned *off* by a negative gate), with a reverse-biased, very-high-resistance gate and a square-law transfer curve. $I_{DSS}$ varies widely between parts — which is why bias circuits matter. Making the gate positive forward-biases the junction, which you must avoid.' },
      { type: 'match', q: 'Match each part of the JFET drain characteristic to what happens there.', pairs: [
        ['Ohmic region', 'Channel behaves like a gate-controlled resistor'],
        ['Constant-current region', 'Channel pinched off; $I_D$ set by $V_{GS}$'],
        ['Cutoff', 'Depletion regions close the whole channel'],
        ['Breakdown', 'Gate junction avalanches at the drain end'],
      ], explain: 'Small $V_{DS}$: ohmic. Past pinch-off: constant current (used for amplifiers). $V_{GS} \\le V_{GS(off)}$: cutoff. Too much $V_{DS}$: breakdown.' },
      { type: 'order', q: 'With $V_{GS}$ held at −1 V, put what happens in order as $V_{DS}$ is raised from 0 to a high value.', items: [
        'The channel behaves like a resistor; $I_D$ rises in proportion to $V_{DS}$',
        'The channel narrows at the drain end and $I_D$ rises more slowly',
        'The channel pinches off and $I_D$ levels off',
        'The gate junction breaks down and $I_D$ shoots up',
      ], explain: 'Ohmic region, then the bend as the drain end narrows, pinch-off and the constant-current region, and finally breakdown at the maximum rating.' },
      { type: 'gen', exercise: 'jfet-square-law' },
      { type: 'gen', exercise: 'jfet-self-bias' },
    ],
  });
})();
