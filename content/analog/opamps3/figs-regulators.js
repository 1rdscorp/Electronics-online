/* Op-amp circuits III — figures of the lesson "Voltage regulators and power-supply circuits", under EL.oa3Figs
 * (builder: EL.oa3Kit.fig). Curves and waveforms are computed from the formulas of the lesson.
 */
(function () {
  'use strict';
  const K = EL.oa3Kit;
  const F = (EL.oa3Figs = EL.oa3Figs || {});
  const key = (b, x, y, text, q) => {
    b.line(x, y - 4, x + 26, y - 4, { c: q.c, w: q.w || 2.5, dash: q.dash });
    b.text(x + 34, y, text, { a: 'l', sz: 12, b: 0, c: q.tc || b.C.ink });
  };

  /* ------------------------------------------------------------------ the four parts of a regulator */
  F.regBlocks = function () {
    const b = K.fig(700, 236, 'Block diagram of a series regulator: the control element between input and output is driven by an error amplifier that compares a sample of the output with a reference voltage');
    const C = b.C;
    b.term(34, 56);
    b.text(34, 40, 'V_{in}', { a: 'l', sz: 13.5 });
    b.text(34, 82, 'unregulated', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.arrow(40, 56, 208, 56, { c: C.wire });
    b.block(210, 28, 160, 56, 'control element', 'pass transistor Q_{1}', { c: C.analog });
    b.wire([[370, 56], [640, 56]]);
    b.arrow(600, 56, 648, 56, { c: C.wire });
    b.term(654, 56);
    b.text(654, 40, 'V_{out}', { a: 'r', sz: 13.5, c: C.accent });
    b.text(654, 82, 'regulated', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.dot(520, 56);
    b.arrow(520, 56, 520, 140, { c: C.wire });
    b.block(440, 142, 160, 56, 'sampling circuit', 'divider R_{2}, R_{3}', { c: C.field });
    b.arrow(440, 170, 372, 170, { c: C.wire });
    b.text(406, 160, 'V_{FB}', { sz: 12.5 });
    b.block(210, 142, 160, 56, 'error amplifier', 'op-amp', { c: C.accent });
    b.arrow(160, 170, 208, 170, { c: C.wire });
    b.text(185, 160, 'V_{REF}', { sz: 12.5 });
    b.block(30, 142, 130, 56, 'reference', 'Zener diode', { c: C.warn });
    b.arrow(290, 142, 290, 86, { c: C.wire });
    b.text(300, 118, 'drive', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    b.text(350, 224, 'the error amplifier adjusts the drive until V_{FB} equals V_{REF}', { sz: 12.5, b: 0, c: C.muted });
    return b.svg();
  };

  /* ------------------------------------------------------------------ line and load regulation */
  /* the two definitions; both slopes are drawn far steeper than a real regulator's, so that they can be seen */
  F.lineLoad = function () {
    const b = K.fig(744, 300, 'Two plots that define line regulation and load regulation: the output voltage rises slightly with the input voltage, and falls slightly from its no-load value to its full-load value');
    const C = b.C;
    b.text(52, 24, 'Line regulation: the input changes', { a: 'l', sz: 13.5 });
    const P = b.plot({ x: 62, y: 44, w: 290, h: 196, x0: 9, x1: 26, y0: 8, y1: 13.6 });
    const vo = (v) => Math.min(v - 2, 12 + 0.1 * (v - 14));
    P.band(9, 14, { c: C.bad, op: 0.07 });
    P.frame();
    P.curve(vo);
    b.text(P.X(9.3), P.Y(13.1), 'dropout', { a: 'l', sz: 12.5, b: 0, c: C.bad });
    b.text(P.X(20), P.Y(8.5), 'regulating', { sz: 12.5, b: 0, c: C.muted });
    const xa = 17, xb = 24;
    P.mark(xa, vo(xa));
    P.mark(xb, vo(xb));
    b.wire([[P.X(xa), P.Y(vo(xa))], [P.X(xb), P.Y(vo(xa))], [P.X(xb), P.Y(vo(xb))]], { c: C.analog, w: 1.6, dash: '4 3' });
    b.text((P.X(xa) + P.X(xb)) / 2, P.Y(vo(xa)) + 18, 'ΔV_{in}', { sz: 13, c: C.analog });
    b.text(P.X(xb) + 8, P.Y((vo(xa) + vo(xb)) / 2) + 4, 'ΔV_{out}', { a: 'l', sz: 13, c: C.analog });
    b.text(62, 44 + 196 + 20, 'V_{in}', { a: 'l', sz: 13 });
    b.text(352, 44 + 196 + 20, 'input voltage', { a: 'r', sz: 12.5, b: 0, c: C.muted });
    b.text(54, 54, 'V_{out}', { a: 'r', sz: 13 });
    b.text(62, 288, 'line regulation = ΔV_{out}/ΔV_{in} × 100 %', { a: 'l', sz: 12.5, c: C.analog });
    b.text(430, 24, 'Load regulation: the load changes', { a: 'l', sz: 13.5 });
    const Q = b.plot({ x: 440, y: 44, w: 286, h: 196, x0: 0, x1: 1.2, y0: 8, y1: 13.6 });
    Q.frame();
    const vl = (i) => 12.6 - 1.1 * i;
    Q.curve(vl, { from: 0, to: 1 });
    Q.mark(0, vl(0));
    Q.mark(1, vl(1));
    Q.h(vl(0), { c: C.muted });
    Q.h(vl(1), { c: C.muted });
    b.text(Q.X(0) + 10, Q.Y(vl(0)) - 8, 'V_{NL}: no load', { a: 'l', sz: 13, c: C.accent });
    b.text(Q.X(1) - 8, Q.Y(vl(1)) + 19, 'V_{FL}: full load', { a: 'r', sz: 13, c: C.accent });
    b.dim(Q.X(1.1), Q.Y(vl(0)), Q.X(1.1), Q.Y(vl(1)), null, { c: C.analog });
    b.text(Q.X(1.16), Q.Y(vl(0)) - 8, 'V_{NL} − V_{FL}', { a: 'r', sz: 13, c: C.analog });
    b.text(440, 44 + 196 + 20, '0', { sz: 12, b: 0, c: C.muted });
    b.text(Q.X(1), 44 + 196 + 20, 'full load', { sz: 12, b: 0, c: C.muted });
    b.text(Q.X(0.5), 44 + 196 + 20, 'load current I_{L}', { sz: 12.5, b: 0, c: C.muted });
    b.text(432, 54, 'V_{out}', { a: 'r', sz: 13 });
    b.text(440, 288, 'load regulation = (V_{NL} − V_{FL})/V_{FL} × 100 %', { a: 'l', sz: 12.5, c: C.analog });
    return b.svg();
  };
  /* the bench test of the example, on scales fine enough to show the changes */
  F.lineLoadSolved = function () {
    const b = K.fig(744, 300, 'The measurements of the example: the output rises 18 millivolts for a 4 volt rise of the input, and falls 70 millivolts between no load and a full load of 1 ampere');
    const C = b.C;
    b.text(52, 24, 'Line test', { a: 'l', sz: 13.5 });
    const P = b.plot({ x: 74, y: 44, w: 278, h: 190, x0: 14, x1: 22, y0: 12, y1: 12.04 });
    P.frame().xt([14, 16, 18, 20, 22], (v) => v + ' V').yt([12, 12.01, 12.02, 12.03, 12.04], (v) => v.toFixed(2) + ' V').xl('V_{in}');
    const sl = (12.03 - 12.012) / 4;
    P.curve((v) => 12.012 + sl * (v - 16), { from: 14.5, to: 21.5 });
    P.mark(16, 12.012);
    P.mark(20, 12.03);
    b.wire([[P.X(16), P.Y(12.012)], [P.X(20), P.Y(12.012)], [P.X(20), P.Y(12.03)]], { c: C.analog, w: 1.6, dash: '4 3' });
    b.text(P.X(18), P.Y(12.012) + 18, 'ΔV_{in} = 4 V', { sz: 12.5, c: C.analog });
    b.text(P.X(20) + 8, P.Y(12.021) + 4, '18 mV', { a: 'l', sz: 12.5, c: C.analog });
    b.text(P.X(14.2), P.Y(12.037), '0.018 V / 4 V = 0.45 %', { a: 'l', sz: 12.5, c: C.accent });
    b.text(430, 24, 'Load test', { a: 'l', sz: 13.5 });
    const Q = b.plot({ x: 452, y: 44, w: 274, h: 190, x0: 0, x1: 1.1, y0: 11.96, y1: 12.06 });
    Q.frame().xt([0, 0.5, 1], (v) => v + ' A').yt([11.96, 11.98, 12, 12.02, 12.04, 12.06], (v) => v.toFixed(2) + ' V').xl('load current');
    Q.curve((i) => 12.05 - 0.07 * i, { from: 0, to: 1 });
    Q.mark(0, 12.05);
    Q.mark(1, 11.98);
    b.text(Q.X(0) + 10, Q.Y(12.05) - 9, 'no load: 12.05 V', { a: 'l', sz: 12.5, c: C.accent });
    b.text(Q.X(1) - 2, Q.Y(11.98) + 19, 'full load: 11.98 V', { a: 'r', sz: 12.5, c: C.accent });
    b.lines(Q.X(1.09), Q.Y(12.042), ['0.07 V / 11.98 V = 0.58 %', 'output resistance: 70 mΩ'], { a: 'r', sz: 12.5, c: C.analog, lh: 17 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ op-amp series regulator */
  /* 480 × 318 at (ox, oy); lab: {vin, vz, r2, r3, vout, il, note: [..], c: color of the results} */
  function series(b, ox, oy, lab) {
    const C = b.C;
    const L = lab || {};
    const X = (q) => ox + q, Y = (q) => oy + q;
    const yR = Y(46), yZ = Y(150), yO = Y(150), yF = Y(226), xz = X(84), xd = X(380);
    const A = b.oa(X(160), Y(171), { plusTop: true });
    const Q = b.npn(X(300), Y(96));
    b.term(X(30), yR);
    b.named(X(30), yR - 14, 'V_{in}', L.vin, { a: null });
    b.wire([[X(36), yR], [Q.c[0], yR], Q.c]);
    b.res(xz, yR, xz, yZ);
    b.dio(xz, Y(214), xz, yZ, { kind: 'zener', c: C.warn });
    b.gnd(xz, Y(214));
    b.wire([[xz, yZ], A.non]);
    b.wire([A.out, [X(250), A.out[1]], [X(250), Q.b[1]], Q.b]);
    b.wire([Q.e, [Q.e[0], yO], [X(444), yO]]);
    b.term(X(450), yO);
    b.res(xd, yO, xd, yF);
    b.res(xd, yF, xd, Y(292));
    b.gnd(xd, Y(292));
    b.wire([[xd, yF], [X(142), yF], [X(142), A.inv[1]], A.inv]);
    [[xz, yR], [xz, yZ], [xd, yO], [xd, yF]].forEach((p) => b.dot(p[0], p[1]));
    b.named(xz + 16, Y(94), 'R_{Z}', '', { a: 'l' });
    b.named(xz - 18, Y(180), 'D_{Z}', L.vz, { a: 'r', c: C.warn });
    b.text(X(196), Y(124), 'error amplifier', { sz: 12.5, b: 0, c: C.muted });
    b.named(X(332), Y(84), 'Q_{1}', 'pass transistor', { a: 'l' });
    b.named(xd - 16, Y(184), 'R_{2}', L.r2, { a: 'r', vc: L.r2c });
    b.named(xd - 16, Y(256), 'R_{3}', L.r3, { a: 'r' });
    b.text(X(262), yF + 18, 'V_{FB}' + (L.vfb || ''), { sz: 12.5, c: L.vfb ? L.c : C.ink });
    b.text(X(456), yO - 14, 'V_{out}' + (L.vout ? ' ' + L.vout : ''), { a: 'r', sz: 13.5, c: C.accent });
    if (L.il) {
      b.cur(X(400), yO + 14, X(440), yO + 14);
      b.text(X(398), yO + 33, 'I_{L} = ' + L.il, { a: 'l', sz: 12.5, c: C.analog });
    }
  }
  F.seriesReg = function () {
    const b = K.fig(640, 318, 'Op-amp series regulator: a Zener reference on the plus input, the output divider R2 and R3 on the minus input, and the op-amp output driving the base of the pass transistor Q1 between input and output');
    const C = b.C;
    series(b, 0, 0);
    b.lines(484, 60, ['reference: the Zener', 'holds the + input at V_{Z}'], { a: 'l', sz: 12.5, c: C.warn, lh: 17 });
    b.lines(484, 196, ['the divider returns', 'V_{FB} = V_{out}·R_{3}/(R_{2} + R_{3})', 'to the − input'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    b.lines(484, 266, ['the loop settles with', 'V_{FB} = V_{Z}'], { a: 'l', sz: 12.5, c: C.accent, lh: 17 });
    return b.svg();
  };
  F.seriesGiven = function () {
    const b = K.fig(640, 318, 'The series regulator of the example: 18 volts in, a 5.1 volt Zener, R3 of 10 kilohms, a 0.8 ampere load, and R2 to be chosen for about 12 volts out');
    const C = b.C;
    series(b, 0, 0, { vin: '18 V', vz: '5.1 V', r3: '10 kΩ', r2: '= ?', r2c: C.accent, vout: '≈ 12 V', il: '0.8 A' });
    b.lines(484, 250, ['choose R_{2}; then find', 'the power in Q_{1}'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    return b.svg();
  };
  F.seriesSolved = function () {
    const b = K.fig(660, 318, 'The example regulator with R2 of 13 kilohms: 11.73 volts out, 5.1 volts fed back, and 6.27 volts across the pass transistor at 0.8 amperes, which is 5 watts of heat');
    const C = b.C;
    series(b, 0, 0, { vin: '18 V', vz: '5.1 V', r3: '10 kΩ', r2: '13 kΩ', r2c: C.accent, vout: '11.73 V', voutc: C.accent, il: '0.8 A', vfb: ' = 5.1 V', c: C.accent });
    b.lines(484, 62, ['across Q_{1}:', '18 V − 11.73 V = 6.27 V'], { a: 'l', sz: 12.5, c: C.analog, lh: 17 });
    b.lines(484, 104, ['6.27 V × 0.8 A = 5.0 W', 'of heat: it needs a heat sink'], { a: 'l', sz: 12.5, c: C.bad, lh: 17 });
    b.lines(484, 250, ['V_{out} = 5.1 V × (1 + 13/10)', '= 11.73 V'], { a: 'l', sz: 12.5, c: C.accent, lh: 17 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ headroom and dropout */
  F.dropout = function () {
    const b = K.fig(744, 312, 'Dropout: a standard 5 volt regulator needs about 7 volts in and a low-dropout regulator about 5.3 volts; when the troughs of a rippling input fall below the minimum, the ripple appears at the output');
    const C = b.C;
    b.text(52, 24, 'Output against input: two 5 V regulators', { a: 'l', sz: 13.5 });
    const P = b.plot({ x: 62, y: 44, w: 290, h: 196, x0: 0, x1: 10, y0: 0, y1: 6.5 });
    P.frame().xt([0, 2, 4, 6, 8, 10], (v) => v + ' V').yt([0, 1, 2, 3, 4, 5, 6], (v) => v + ' V').xl('V_{in}');
    const std = (v) => Math.max(0, Math.min(5, v - 2)), ldo = (v) => Math.max(0, Math.min(5, v - 0.3));
    P.curve(ldo, { c: C.accent, n: 400 });
    P.curve(std, { c: C.analog, n: 400 });
    P.v(5.3, { c: C.accent, from: 0, to: 5 });
    P.v(7, { c: C.analog, from: 0, to: 5 });
    P.mark(5.3, 5);
    P.mark(7, 5, { c: C.analog });
    b.text(P.X(5.3) - 6, P.Y(5) - 9, '5.3 V', { a: 'r', sz: 12.5, c: C.accent });
    b.text(P.X(7) + 2, P.Y(5) - 9, '7 V', { a: 'l', sz: 12.5, c: C.analog });
    b.lines(P.X(0.3), P.Y(5.9), ['LDO: 0.3 V', 'of headroom'], { a: 'l', sz: 12.5, c: C.accent, lh: 16 });
    b.lines(P.X(7.3), P.Y(2.9), ['standard:', 'about 2 V'], { a: 'l', sz: 12.5, c: C.analog, lh: 16 });
    b.text(430, 24, 'Standard regulator, input too low', { a: 'l', sz: 13.5 });
    // input: a rectifier and capacitor on the 60 Hz line (ripple at 120 Hz), peak 8.6 V, troughs at 6.2 V
    const T = 1000 / 120, Vp = 8.6, tau = 2.31 * T;
    const vin = (t) => {
      const u = t - Math.floor(t / T) * T;
      return Math.max(Vp * Math.abs(Math.cos((Math.PI * u) / T)), Vp * Math.exp(-u / tau));
    };
    const Q = b.plot({ x: 440, y: 44, w: 280, h: 196, x0: 0, x1: 25, y0: 3, y1: 9.5 });
    Q.frame().xt([0, 8.33, 16.67, 25], (v) => (v === 25 ? '25 ms' : v ? v.toFixed(1) : '0'), { grid: false }).yt([4, 5, 6, 7, 8, 9], (v) => v + ' V');
    Q.h(7, { c: C.analog });
    Q.curve(vin, { c: C.ink, w: 2, n: 500 });
    Q.curve((t) => Math.min(5, vin(t) - 2), { c: C.accent, n: 500 });
    b.text(Q.X(0.4), Q.Y(8.6) - 6, 'input, with its ripple', { a: 'l', sz: 12.5, halo: 1 });
    b.text(Q.X(24.6), Q.Y(5.5), 'dashed: the 7 V this regulator needs', { a: 'r', sz: 12, b: 0, c: C.analog });
    b.text(Q.X(0.4), Q.Y(5) + 17, 'output', { a: 'l', sz: 12.5, c: C.accent, halo: 1 });
    b.text(Q.X(24.6), Q.Y(3.55), 'in each trough the regulator drops out', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.text(720, 44 + 196 + 35, 'time', { a: 'r', sz: 12.5 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ op-amp shunt regulator */
  F.shuntReg = function () {
    const b = K.fig(700, 258, 'Op-amp shunt regulator: a series resistor RS, and a transistor Q1 from the output to ground driven by an op-amp that compares the divided output with a Zener reference');
    const C = b.C;
    const yR = 50, xz = 150, xd = 440;
    const A = b.oa(214, 131);
    const Q = b.npn(338, 131);
    b.term(30, yR);
    b.text(30, yR - 14, 'V_{in}', { sz: 13.5 });
    b.res(36, yR, 120, yR, { c: C.analog });
    b.wire([[120, yR], [514, yR]]);
    b.term(520, yR);
    b.text(520, yR - 14, 'V_{out}', { sz: 13.5, c: C.accent });
    b.res(xz, yR, xz, A.inv[1], { len: 40 });
    b.dio(xz, 176, xz, A.inv[1], { kind: 'zener', c: C.warn });
    b.gnd(xz, 176);
    b.wire([[xz, A.inv[1]], A.inv]);
    b.wire([A.out, Q.b]);
    b.wire([Q.c, [Q.c[0], yR]]);
    b.wire([Q.e, [Q.e[0], 170]]);
    b.gnd(Q.e[0], 170);
    b.res(xd, yR, xd, 124);
    b.res(xd, 124, xd, 198);
    b.gnd(xd, 198);
    b.wire([[xd, 124], [398, 124], [398, 222], [198, 222], [198, A.non[1]], A.non]);
    [[xz, yR], [xz, A.inv[1]], [Q.c[0], yR], [xd, yR], [xd, 124]].forEach((p) => b.dot(p[0], p[1]));
    b.named(78, yR - 14, 'R_{S}', '', { c: C.analog });
    b.named(xz + 16, 84, 'R_{Z}', '', { a: 'l' });
    b.named(xz - 18, 146, 'D_{Z}', '', { a: 'r', c: C.warn });
    b.named(364, 112, 'Q_{1}', '', { a: 'l' });
    b.named(xd + 16, 92, 'R_{2}', '', { a: 'l' });
    b.named(xd + 16, 166, 'R_{3}', '', { a: 'l' });
    b.text(250, 84, 'error amplifier', { sz: 12.5, b: 0, c: C.muted });
    b.lines(540, 110, ['Q_{1} draws whatever', 'current the load does', 'not take, so the drop', 'across R_{S} stays right'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ current limiting and foldback */
  F.currentLimit = function () {
    const b = K.fig(748, 306, 'Current limiting: a sense resistor RSC in series with the output and a transistor Q2 across it that takes base drive away from the pass transistor; and the output voltage against load current for a simple limit and for foldback limiting');
    const C = b.C;
    const Q1 = b.npn(250, 96), Q2 = b.npn(190, 180, { mirror: true });
    b.term(30, 44);
    b.text(30, 30, 'V_{in}', { sz: 13.5 });
    b.wire([[36, 44], [Q1.c[0], 44], Q1.c]);
    b.arrow(36, 96, 120, 96, { c: C.accent });
    b.wire([[118, 96], Q1.b]);
    b.text(36, 84, 'from the error amplifier', { a: 'l', sz: 12.5, b: 0, c: C.accent });
    b.wire([Q2.c, [Q2.c[0], 96]]);
    b.dot(Q2.c[0], 96);
    const xe = Q1.e[0], yE = 144, yO = Q2.e[1];
    b.wire([Q1.e, [xe, yE]]);
    b.res(xe, yE, xe, yO, { c: C.analog, len: 44 });
    b.wire([Q2.b, [236, Q2.b[1]], [236, yE], [xe, yE]]);
    b.wire([Q2.e, [352, yO]]);
    b.term(358, yO);
    b.text(358, yO - 14, 'V_{out}', { sz: 13.5, c: C.accent });
    b.dot(xe, yE);
    b.dot(xe, yO);
    b.cur(290, yO + 14, 334, yO + 14);
    b.text(312, yO + 32, 'I_{L}', { sz: 13, c: C.analog });
    b.named(286, 88, 'Q_{1}', '', { a: 'l' });
    b.named(152, 184, 'Q_{2}', '', { a: 'r' });
    b.named(xe + 16, 184, 'R_{SC}', '', { a: 'l', c: C.analog });
    b.lines(30, 262, ['Q_{2} turns on when the drop I_{L}·R_{SC}', 'reaches about 0.7 V'], { a: 'l', sz: 12.5, c: C.analog, lh: 17 });
    // V–I characteristics of the 12 V regulator of the lesson
    b.text(430, 24, 'Output voltage against load current', { a: 'l', sz: 13.5 });
    const P = b.plot({ x: 448, y: 44, w: 280, h: 176, x0: 0, x1: 1.3, y0: 0, y1: 14 });
    P.frame().xt([0, 0.3, 0.5, 1], (v) => v + ' A').yt([0, 4, 8, 12], (v) => v + ' V');
    const fold = (v) => 0.3 + (0.7 * v) / 12; // foldback: the limit grows in proportion to the output voltage
    P.pts([[1, 12], [1.03, 0]], { c: C.analog });
    P.pts([[1, 12], [fold(0), 0]], { c: C.accent });
    P.pts([[0, 12], [1, 12]], { c: C.ink, w: 2.6 });
    P.mark(1.03, 0, { c: C.analog });
    P.mark(0.3, 0);
    b.text(P.X(0.04), P.Y(12) - 8, 'regulating: 12 V', { a: 'l', sz: 12.5 });
    b.text(P.X(1.3), P.Y(0) + 35, 'load current', { a: 'r', sz: 12.5 });
    key(b, 430, 270, 'simple limit: about 1 A into a short, 16 W in Q_{1}', { c: C.analog });
    key(b, 430, 290, 'foldback: only 0.3 A into a short, 6 W in Q_{1}', { c: C.accent });
    return b.svg();
  };

  /* ------------------------------------------------------------------ SCR crowbar */
  F.crowbar = function () {
    const b = K.fig(700, 250, 'SCR crowbar: a Zener diode and a gate resistor across the regulated output fire an SCR that short-circuits the output if the voltage rises too high, which blows the input fuse');
    const C = b.C;
    const yT = 52, yB = 204;
    b.term(30, yT);
    b.text(30, yT - 14, 'V_{in}', { sz: 13.5 });
    b.fuse(36, yT, 120, yT);
    b.text(78, yT - 14, 'fuse', { sz: 12.5, b: 0, c: C.muted });
    b.wire([[120, yT], [140, yT]]);
    b.block(140, yT - 26, 120, 52, 'regulator', '', { c: C.analog });
    b.wire([[200, yT + 26], [200, yB]]);
    b.wire([[260, yT], [484, yT]]);
    b.term(490, yT);
    b.text(490, yT - 14, 'V_{out}', { sz: 13.5, c: C.accent });
    b.wire([[36, yB], [484, yB]]);
    b.term(30, yB);
    b.term(490, yB);
    b.text(490, yB + 22, '0 V', { sz: 12.5, b: 0, c: C.muted });
    const xz = 330, xs = 420, yG = 148;
    b.dio(xz, yG, xz, yT, { kind: 'zener', c: C.warn });
    b.res(xz, yG, xz, yB, { len: 40 });
    const g = b.scr(xs, yT, xs, yB, { c: C.bad, side: 1 }).g;
    b.wire([[xz, yG], [g[0], yG], g], { c: C.bad });
    [[200, yB], [xz, yT], [xz, yG], [xz, yB], [xs, yT], [xs, yB]].forEach((p) => b.dot(p[0], p[1]));
    b.named(xz - 18, 104, 'D_{Z}', '', { a: 'r', c: C.warn });
    b.named(xz - 16, 182, 'R_{G}', '', { a: 'r' });
    b.named(xs + 18, 112, 'SCR', '', { a: 'l', c: C.bad });
    b.lines(520, 96, ['if V_{out} rises above', 'V_{Z} plus the gate', 'voltage, the SCR fires,', 'shorts the output', 'and the fuse blows'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ three-terminal regulators */
  F.threeTerminal = function () {
    const b = K.fig(744, 262, 'A 7805 regulator with its input and output capacitors, and the pin-outs of the 78xx, 79xx and LM317 regulators in the TO-220 package, which differ');
    const C = b.C;
    b.panel(0, 0, 344, 262, 'A fixed 5 V supply');
    const y = 96;
    b.term(26, y);
    b.text(26, y - 14, '7 V or more', { a: 'l', sz: 12.5 });
    b.wire([[32, y], [122, y]]);
    b.cap(78, y, 78, y + 70);
    b.gnd(78, y + 70);
    b.named(94, y + 34, 'C_{in}', '0.33 µF', { a: 'l' });
    b.ic(122, y - 28, 100, 56, '7805');
    b.wire([[172, y + 28], [172, y + 70]]);
    b.gnd(172, y + 70);
    b.wire([[222, y], [312, y]]);
    b.cap(262, y, 262, y + 70);
    b.gnd(262, y + 70);
    b.named(278, y + 34, 'C_{out}', '0.1 µF', { a: 'l' });
    b.term(318, y);
    b.text(318, y - 14, '+5 V', { sz: 13.5, c: C.accent, a: 'r' });
    b.dot(78, y);
    b.dot(262, y);
    b.text(172, 232, 'both capacitors close to the pins', { sz: 12.5, b: 0, c: C.muted });
    // pin-outs (front view, pins down)
    b.panel(356, 0, 388, 262, 'TO-220 pin-outs, seen from the front');
    const pk = (cx, title, pins, tab) => {
      b.text(cx, 56, title, { sz: 13.5 });
      b.rect(cx - 34, 70, 68, 24, { c: C.ink, w: 2, fill: C.panel, r: 3 });
      b.circle(cx, 82, 6, { c: C.ink, w: 1.8, fill: C.bg });
      b.rect(cx - 34, 94, 68, 46, { c: C.ink, w: 2, fill: C.ink, fop: 0.14, r: 2 });
      [-22, 0, 22].forEach((dx, i) => {
        b.line(cx + dx, 140, cx + dx, 184, { c: C.ink, w: 3.5 });
        b.text(cx + dx, 202, String(i + 1), { sz: 12.5 });
      });
      b.text(cx, 224, pins.join(' · '), { sz: 12, b: 0 });
      b.text(cx, 244, 'tab: ' + tab, { sz: 12, b: 0, c: C.muted });
    };
    pk(424, '78xx (+)', ['IN', 'GND', 'OUT'], 'GND');
    pk(550, '79xx (−)', ['GND', 'IN', 'OUT'], 'IN');
    pk(676, 'LM317', ['ADJ', 'OUT', 'IN'], 'OUT');
    return b.svg();
  };

  /* ------------------------------------------------------------------ LM317 */
  /* 450 × 262 at (ox, oy); lab: {r1, r2, vout, r2c, voutc} */
  function lm317(b, ox, oy, lab) {
    const C = b.C;
    const L = lab || {};
    const X = (q) => ox + q, Y = (q) => oy + q;
    const y = Y(64), xr = X(304), yA = Y(150);
    b.term(X(28), y);
    b.text(X(28), y - 14, 'V_{in}', { sz: 13.5 });
    b.wire([[X(34), y], [X(132), y]]);
    b.cap(X(84), y, X(84), y + 62);
    b.gnd(X(84), y + 62);
    b.named(X(66), y + 30, 'C_{in}', '', { a: 'r' });
    b.ic(X(132), y - 28, 108, 56, 'LM317', { dy: -15, sz: 13.5 });
    b.text(X(140), y + 5, 'IN', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(X(232), y + 5, 'OUT', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.text(X(186), y + 22, 'ADJ', { sz: 12, b: 0, c: C.muted });
    b.wire([[X(186), y + 28], [X(186), yA], [xr, yA]]);
    b.wire([[X(240), y], [X(420), y]]);
    b.term(X(426), y);
    b.text(X(432), y - 14, 'V_{out}' + (L.vout ? ' = ' + L.vout : ''), { a: 'r', sz: 13.5, c: C.accent });
    b.res(xr, y, xr, yA, { c: C.accent });
    b.res(xr, yA, xr, Y(226), { c: C.accent });
    b.gnd(xr, Y(226));
    b.cap(X(378), y, X(378), y + 62);
    b.gnd(X(378), y + 62);
    b.named(X(394), y + 30, 'C_{out}', '', { a: 'l' });
    [[X(84), y], [xr, y], [xr, yA], [X(378), y]].forEach((p) => b.dot(p[0], p[1]));
    b.named(xr + 16, Y(104), 'R_{1}', L.r1, { a: 'l', c: C.accent });
    b.named(xr + 16, Y(186), 'R_{2}', L.r2, { a: 'l', c: C.accent, vc: L.r2c });
    b.dim(xr - 20, y + 8, xr - 20, yA - 8, null, { c: C.analog });
    b.text(xr - 28, Y(112), '1.25 V', { a: 'r', sz: 12.5, c: C.analog });
  }
  F.lm317 = function () {
    const b = K.fig(700, 262, 'LM317 adjustable regulator: R1 from the output to the adjust pin with 1.25 volts held across it, R2 from the adjust pin to ground, and input and output capacitors');
    const C = b.C;
    lm317(b, 0, 0);
    b.lines(470, 96, ['the chip holds 1.25 V', 'across R_{1}, so a current of', '1.25 V / R_{1} flows through', 'R_{1} and on through R_{2}'], { a: 'l', sz: 12.5, c: C.analog, lh: 17 });
    b.lines(470, 190, ['V_{out} = 1.25 V + the', 'drop across R_{2}'], { a: 'l', sz: 12.5, c: C.accent, lh: 17 });
    return b.svg();
  };
  /* thermal chain of the 7805 in the example; t: temperatures or null */
  function thermal(b, y, t) {
    const C = b.C;
    const xs = [70, 250, 430, 610];
    const names = ['junction', 'case', 'heat sink', 'air'];
    const th = [['θ_{JC}', '5 °C/W'], ['pad', '0.5 °C/W'], ['heat sink', '10 °C/W']];
    for (let i = 0; i < 3; i++) {
      b.res(xs[i], y, xs[i + 1], y, { c: C.analog });
      b.named((xs[i] + xs[i + 1]) / 2, y - 14, th[i][0], th[i][1], { c: C.analog });
    }
    xs.forEach((x, i) => {
      b.dot(x, y, { r: 4.5, c: i ? C.wire : C.bad });
      b.text(x, y + 24, names[i], { sz: 12.5 });
      b.text(x, y + 41, t ? t[i] : i === 3 ? '25 °C' : i === 0 ? 'T_{J} = ?' : '', { sz: 12.5, c: t && i < 3 ? C.accent : C.ink, b: t && i === 0 ? 2 : 0 });
    });
    b.cur(xs[0] + 34, y + 64, xs[3] - 34, y + 64);
    b.text((xs[0] + xs[3]) / 2, y + 83, t ? 'heat: (12 V − 5 V) × 0.5 A = 3.5 W' : 'heat: P = ?', { sz: 12.5, c: C.analog });
  }
  F.lm317Given = function () {
    const b = K.fig(700, 452, 'The two parts of the example: an LM317 with R1 of 240 ohms whose R2 is to be chosen for 9 volts, and a 7805 dropping 12 volts to 5 volts at 0.5 amperes on a heat sink with its three thermal resistances');
    const C = b.C;
    b.panel(0, 0, 700, 268, 'LM317: choose R_{2} for 9 V');
    lm317(b, 110, 10, { r1: '240 Ω', r2: '= ?', r2c: C.accent, vout: '9 V' });
    b.panel(0, 280, 700, 172, '7805: 12 V in, 5 V at 0.5 A out, on a heat sink');
    thermal(b, 352, null);
    return b.svg();
  };
  F.lm317Solved = function () {
    const b = K.fig(700, 452, 'The example solved: R2 of 1.5 kilohms gives 9.06 volts; the 7805 turns 3.5 watts into heat, which raises the heat sink to 60 degrees, the case to about 62 and the junction to about 79 degrees Celsius');
    const C = b.C;
    b.panel(0, 0, 700, 268, 'LM317 with R_{2} = 1.5 kΩ');
    lm317(b, 110, 10, { r1: '240 Ω', r2: '1.5 kΩ', r2c: C.accent, vout: '9.06 V', voutc: C.accent });
    b.panel(0, 280, 700, 172, '7805: each thermal resistance adds its own temperature rise');
    thermal(b, 352, ['T_{J} ≈ 79 °C', '61.8 °C', '60 °C', '25 °C']);
    return b.svg();
  };

  /* ------------------------------------------------------------------ efficiency and heat: linear against switching */
  F.efficiency = function () {
    const b = K.fig(744, 306, 'Efficiency and heat of a 5 volt regulator against its input voltage: a linear regulator has an efficiency of 5 volts divided by the input voltage, 42 percent at 12 volts, and turns 3.5 watts into heat at 0.5 amperes; a switching regulator stays between 80 and 95 percent');
    const C = b.C;
    b.text(52, 24, 'Efficiency, making 5 V', { a: 'l', sz: 13.5 });
    const P = b.plot({ x: 62, y: 44, w: 290, h: 196, x0: 5, x1: 25, y0: 0, y1: 100 });
    P.fill([[5.5, 80], [25, 80], [25, 95], [5.5, 95]], { c: C.accent, op: 0.16 });
    P.frame().xt([5, 10, 15, 20, 25], (v) => v + ' V').yt([0, 20, 40, 60, 80, 100], (v) => v + ' %').xl('V_{in}');
    P.curve((v) => 500 / v, { c: C.analog, from: 7, to: 25 });
    P.v(12, { from: 0, to: 500 / 12 });
    P.mark(12, 500 / 12, { c: C.analog });
    b.text(P.X(12) + 9, P.Y(42) - 6, '42 % at 12 V', { a: 'l', sz: 12.5, c: C.analog });
    b.text(P.X(15), P.Y(87.5) + 4, 'switching: 80–95 %', { sz: 12.5, c: C.accent });
    b.text(P.X(24.6), P.Y(8), 'linear: V_{out}/V_{in}', { a: 'r', sz: 12.5, c: C.analog });
    b.text(430, 24, 'Heat, with a 0.5 A load', { a: 'l', sz: 13.5 });
    const Q = b.plot({ x: 440, y: 44, w: 286, h: 196, x0: 5, x1: 25, y0: 0, y1: 10 });
    Q.frame().xt([5, 10, 15, 20, 25], (v) => v + ' V').yt([0, 2, 4, 6, 8, 10], (v) => v + ' W').xl('V_{in}');
    Q.curve((v) => (v - 5) * 0.5, { c: C.analog, from: 7, to: 25 });
    Q.curve(() => 2.5 * (1 / 0.9 - 1), { c: C.accent, from: 5.5, to: 25 });
    Q.v(12, { from: 0, to: 3.5 });
    Q.mark(12, 3.5, { c: C.analog });
    b.text(Q.X(12) - 9, Q.Y(3.5) - 7, '3.5 W at 12 V', { a: 'r', sz: 12.5, c: C.analog });
    b.text(Q.X(24.6), Q.Y(0.28) - 8, 'switching at 90 %: 0.3 W', { a: 'r', sz: 12.5, c: C.accent });
    b.text(Q.X(5.6), Q.Y(9), 'linear: (V_{in} − 5 V) × 0.5 A', { a: 'l', sz: 12.5, c: C.analog });
    b.text(52, 296, 'The load gets 2.5 W in every case.', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    return b.svg();
  };

  /* ------------------------------------------------------------------ buck converter: two states and waveforms */
  /* 366 × 196 panel content at (ox, oy); on: true (switch closed) or false */
  function buckState(b, ox, oy, on) {
    const C = b.C;
    const X = (q) => ox + q, Y = (q) => oy + q;
    const yT = Y(66), yB = Y(160), xb = X(36), xn = X(140), xc = X(256), xl = X(316);
    const idle = C.muted;
    b.bat(xb, yT + 30, xb, yB - 30, { c: on ? C.ink : idle, lead: on ? null : idle });
    b.wire([[xb, yT + 30], [xb, yT], [X(52), yT]], { c: on ? C.wire : idle });
    b.wire([[xb, yB - 30], [xb, yB], [xn, yB]], { c: on ? C.wire : idle });
    b.sw(X(52), yT, X(122), yT, { open: !on, c: on ? C.ink : idle, lead: on ? null : idle });
    b.wire([[X(122), yT], [xn, yT]], { c: on ? C.wire : idle });
    b.coil(xn, yT, X(236), yT, { c: C.field });
    b.wire([[X(236), yT], [xl, yT]]);
    b.dio(xn, yB, xn, yT, { c: on ? idle : C.ink, lead: on ? idle : null });
    b.cap(xc, yT, xc, yB);
    b.res(xl, yT, xl, yB);
    b.wire([[xn, yB], [xl, yB]]);
    [[xn, yT], [xc, yT], [xc, yB]].forEach((p) => b.dot(p[0], p[1]));
    if (!on) b.dot(xn, yB);
    b.text(xb + 20, Y(118), 'V_{in}', { a: 'l', sz: 13, c: on ? C.ink : idle });
    b.text(X(87), yT - 16, on ? 'S closed' : 'S open', { sz: 12.5, c: on ? C.ink : idle });
    b.text(X(188), yT - 16, 'L', { sz: 13.5, c: C.field });
    b.text(xn - 16, Y(118), 'D', { a: 'r', sz: 13.5, c: on ? idle : C.ink });
    b.text(xc - 18, Y(118), 'C', { a: 'r', sz: 13.5 });
    b.text(xl + 14, Y(118), 'R_{L}', { a: 'l', sz: 13.5 });
    // the path of the inductor current
    if (on) {
      b.cur(X(60), yT + 16, X(118), yT + 16);
      b.cur(X(160), yT + 16, X(226), yT + 16);
      b.cur(xl - 16, Y(96), xl - 16, Y(134));
      b.cur(X(220), yB + 14, X(80), yB + 14);
    } else {
      b.cur(X(160), yT + 16, X(226), yT + 16);
      b.cur(xl - 16, Y(96), xl - 16, Y(134));
      b.cur(X(236), yB + 14, X(160), yB + 14);
      b.cur(xn + 18, Y(134), xn + 18, Y(96));
    }
  }
  /* switch-node voltage and inductor current over two and a half periods; o: {Vin, D, T (µs), dI, I0 (average or
   * null: no current scale), names} drawn in the rectangle x, y, w */
  function buckWaves(b, x, y, w, o) {
    const C = b.C;
    const n = 2.5, end = n * o.T, ton = o.D * o.T;
    const V = b.plot({ x, y, w, h: 74, x0: 0, x1: end, y0: -0.15 * o.Vin, y1: 1.25 * o.Vin });
    const I = b.plot({ x, y: y + 112, w, h: 84, x0: 0, x1: end, y0: -1, y1: 1 });
    [V, I].forEach((P) => {
      b.rect(x, P.g.y, w, P.g.h, { c: C.line, w: 1.2, fill: C.panel, r: 4 });
      for (let k = 0; k < n; k++) P.band(k * o.T, Math.min(end, k * o.T + ton), { c: C.accent, op: 0.1 });
    });
    b.text(x, y - 8, 'Voltage at the left end of L (the switch node)', { a: 'l', sz: 13 });
    V.yt([0, o.Vin], (v) => (v ? o.Vin + ' V' : '0'), { grid: false });
    const vp = [];
    for (let k = 0; k < n; k++) {
      const t0 = k * o.T, t1 = Math.min(end, t0 + ton), t2 = Math.min(end, t0 + o.T);
      vp.push([t0, 0], [t0, o.Vin], [t1, o.Vin], [t1, 0], [t2, 0]);
    }
    V.pts(vp, { c: C.ink, w: 2.4 });
    V.h(o.D * o.Vin, { c: C.accent });
    b.text(x + w - 6, V.Y(o.D * o.Vin) - 6, 'average = V_{out} = ' + o.vout, { a: 'r', sz: 12.5, c: C.accent, halo: 1 });
    b.text(x, y + 104, 'Inductor current', { a: 'l', sz: 13 });
    const ip = [];
    for (let k = 0; k < n; k++) {
      const t0 = k * o.T, t1 = t0 + ton, t2 = t0 + o.T;
      ip.push([t0, -0.6]);
      if (t1 <= end) ip.push([t1, 0.6]);
      else ip.push([end, -0.6 + (1.2 * (end - t0)) / ton]);
      if (t2 <= end) ip.push([t2, -0.6]);
      else if (t1 < end) ip.push([end, 0.6 - (1.2 * (end - t1)) / (o.T - ton)]);
    }
    I.h(0, { c: C.muted });
    I.pts(ip, { c: C.analog, w: 2.6 });
    I.yt(o.I0 == null ? [0] : [-0.6, 0, 0.6], (v) => (o.I0 == null ? 'I_{L}' : (o.I0 + (v / 1.2) * o.dI).toFixed(2) + ' A'), { grid: false });
    const xe = x + w;
    b.dim(xe + 16, I.Y(0.6), xe + 16, I.Y(-0.6), o.dIl, { c: C.analog, tc: C.analog, sz: 12.5, off: 8 });
    b.text(I.X(0.5 * ton), I.Y(-1) - 6, 'on: rises', { sz: 12, b: 0, c: C.accent });
    b.text(I.X((ton + o.T) / 2), I.Y(-1) - 6, 'off: falls', { sz: 12, b: 0, c: C.muted });
    const yd = y + 112 + 84 + 16;
    b.dim(I.X(0), yd, I.X(ton), yd, null, { c: C.accent });
    b.text(I.X(ton / 2), yd + 17, o.tonl, { sz: 12.5, c: C.accent });
    b.dim(I.X(o.T), yd, I.X(2 * o.T), yd, null, { c: C.ink });
    b.text(I.X(1.5 * o.T), yd + 17, o.Tl, { sz: 12.5 });
  }
  F.buck = function () {
    const b = K.fig(744, 488, 'The two states of a buck converter. Switch closed: current flows from the input through the inductor to the load and rises. Switch open: the inductor keeps its current flowing around through the diode and it falls. Below, the chopped voltage at the switch node, whose average is the output, and the inductor current');
    const C = b.C;
    b.panel(0, 0, 366, 204, 'Switch closed: the input drives L');
    buckState(b, 0, 14, true);
    b.panel(378, 0, 366, 204, 'Switch open: L drives itself through D');
    buckState(b, 378, 14, false);
    // drawn for 24 V in, D = 0.5 (12 V out), 100 kHz, 220 µH and a 1 A load: ΔI = (24 − 12) × 0.5 / (100 kHz × 220 µH)
    const dI = ((24 - 12) * 0.5) / (1e5 * 220e-6);
    buckWaves(b, 76, 242, 560, { Vin: 24, D: 0.5, T: 10, dI, I0: 1, vout: '12 V', dIl: 'ripple ΔI_{L}', tonl: 't_{on} = D·T', Tl: 'T = 1/f = 10 µs' });
    b.text(736, 262, 'drawn for', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.text(736, 278, '24 V in,', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.text(736, 294, 'D = 0.5', { a: 'r', sz: 12, b: 0, c: C.muted });
    return b.svg();
  };
  F.buckGiven = function () {
    const b = K.fig(736, 150, 'The three converters of the example: a buck converter from 12 volts to 5 volts, a boost converter from 5 volts to 12 volts and an inverting converter from 12 volts to minus 5 volts; the duty cycle of each is to be found');
    const C = b.C;
    [['(a) buck', '12 V', '5 V'], ['(b) boost', '5 V', '12 V'], ['(c) inverting', '12 V', '−5 V']].forEach((r, i) => {
      const x = 10 + i * 244;
      b.text(x + 30, 54, r[1], { sz: 13.5 });
      b.arrow(x + 52, 50, x + 78, 50, { c: C.wire });
      b.block(x + 80, 22, 92, 56, r[0], 'D = ?', { c: C.analog });
      b.arrow(x + 172, 50, x + 198, 50, { c: C.wire });
      b.text(x + 204, 54, r[2], { a: 'l', sz: 13.5, c: C.accent });
    });
    b.text(368, 116, 'for (a): f = 100 kHz, L = 100 µH, C = 100 µF. Find the ripple.', { sz: 12.5, b: 0, c: C.muted });
    return b.svg();
  };
  F.buckSolved = function () {
    const b = K.fig(700, 330, 'Waveforms of the buck converter of the example: the switch node is at 12 volts for 4.17 microseconds of each 10 microsecond period, which averages 5 volts, and the inductor current ripples by 0.29 amperes');
    const C = b.C;
    b.text(14, 22, '(a) the buck converter: D = 5/12 = 0.417', { a: 'l', sz: 13.5, c: C.accent });
    buckWaves(b, 70, 62, 520, { Vin: 12, D: 5 / 12, T: 10, dI: 0.29, I0: null, vout: '5 V', dIl: '0.29 A', tonl: '4.17 µs', Tl: 'T = 10 µs' });
    b.lines(686, 76, ['(b) boost:', 'D = 0.583', '', '(c) inverting:', 'D = 0.294'], { a: 'r', sz: 12.5, lh: 17 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ buck, boost and inverting converters */
  F.converters = function () {
    const b = K.fig(744, 250, 'Buck, boost and inverting switching converters, each made of a switch, an inductor, a diode and a capacitor arranged differently');
    const C = b.C;
    const kinds = [['buck', 'Buck (step-down)', 'V_{out} = D·V_{in}'], ['boost', 'Boost (step-up)', 'V_{out} = V_{in}/(1 − D)'], ['inv', 'Inverting (buck-boost)', 'V_{out} = −V_{in}·D/(1 − D)']];
    kinds.forEach((k, i) => {
      const ox = i * 250, topo = k[0];
      b.panel(ox, 0, 244, 250, k[1]);
      const X = (q) => ox + q;
      const yT = 76, yB = 170, xb = X(28), xn = X(104), xc = X(166), xl = X(206);
      b.bat(xb, yT + 30, xb, yB - 30);
      b.wire([[xb, yT + 30], [xb, yT], [X(40), yT]]);
      b.wire([[xb, yB - 30], [xb, yB], [xl, yB]]);
      b.text(xb + 16, 128, 'V_{in}', { a: 'l', sz: 12.5 });
      if (topo === 'buck') {
        b.sw(X(40), yT, xn, yT, { open: true });
        b.coil(xn, yT, xc, yT, { c: C.field });
        b.dio(xn, yB, xn, yT, { c: C.warn });
        b.text(X(72), yT - 16, 'S', { sz: 13.5 });
        b.text(X(135), yT - 16, 'L', { sz: 13.5, c: C.field });
        b.text(xn + 16, 128, 'D', { a: 'l', sz: 13.5, c: C.warn });
      } else if (topo === 'boost') {
        b.coil(X(40), yT, xn, yT, { c: C.field });
        b.sw(xn, yT, xn, yB, { open: true });
        b.dio(xn, yT, xc, yT, { c: C.warn });
        b.text(X(72), yT - 16, 'L', { sz: 13.5, c: C.field });
        b.text(xn + 16, 128, 'S', { a: 'l', sz: 13.5 });
        b.text(X(135), yT - 18, 'D', { sz: 13.5, c: C.warn });
      } else {
        b.sw(X(40), yT, xn, yT, { open: true });
        b.coil(xn, yT, xn, yB, { c: C.field });
        b.dio(xc, yT, xn, yT, { c: C.warn });
        b.text(X(72), yT - 16, 'S', { sz: 13.5 });
        b.text(xn + 16, 128, 'L', { a: 'l', sz: 13.5, c: C.field });
        b.text(X(135), yT - 18, 'D', { sz: 13.5, c: C.warn });
      }
      b.wire([[xc, yT], [xl, yT]]);
      b.cap(xc, yT, xc, yB);
      b.res(xl, yT, xl, yB, { len: 40 });
      b.text(xc - 17, 128, 'C', { a: 'r', sz: 13.5 });
      b.text(xl + 13, 128, 'R_{L}', { a: 'l', sz: 13.5 });
      [[xn, yT], [xn, yB], [xc, yT], [xc, yB]].forEach((p) => b.dot(p[0], p[1]));
      const neg = topo === 'inv';
      b.text(xl + 16, yT + 8, neg ? '−' : '+', { sz: 15, c: neg ? C.neg : C.pos });
      b.text(xl + 16, yB - 2, neg ? '+' : '−', { sz: 15, c: neg ? C.pos : C.neg });
      b.text(ox + 122, 222, k[2], { sz: 13, c: C.accent });
    });
    return b.svg();
  };

  /* ------------------------------------------------------------------ the barrel plug of an adapter */
  F.barrelPlug = function () {
    const b = K.fig(700, 196, 'The polarity symbols printed on a power adapter, center-positive and center-negative, and the end of a barrel plug: 5.5 millimeters outside, with a hole of 2.1 or 2.5 millimeters for the center pin');
    const C = b.C;
    const sym = (cx, cy, pos, title) => {
      b.text(cx, cy - 34, title, { sz: 13.5 });
      b.circle(cx, cy, 4.5, { fill: C.ink, c: 'none', w: 0 });
      b.path('M' + (cx + 9) + ',' + (cy - 13) + ' A16,16 0 1 0 ' + (cx + 9) + ',' + (cy + 13), { c: C.ink, w: 2.4 });
      b.line(cx - 16, cy, cx - 46, cy, { c: C.ink });
      b.line(cx + 4, cy, cx + 46, cy, { c: C.ink });
      [[-58, !pos], [58, pos]].forEach((s) => {
        b.circle(cx + s[0], cy, 12, { fill: C.bg, c: s[1] ? C.pos : C.neg, w: 2 });
        b.text(cx + s[0], cy + 5.5, s[1] ? '+' : '−', { sz: 16, c: s[1] ? C.pos : C.neg });
      });
      b.text(cx, cy + 40, pos ? 'the center pin is +' : 'the center pin is −', { sz: 12.5, b: 0, c: C.muted });
    };
    b.panel(0, 0, 420, 196, 'Polarity symbol on the label');
    sym(110, 104, true, 'center-positive');
    sym(310, 104, false, 'center-negative');
    b.panel(432, 0, 268, 196, 'The plug, end on');
    const cx = 510, cy = 108;
    b.circle(cx, cy, 33, { fill: C.ink, fop: 0.16, c: C.ink, w: 2.2 });
    b.circle(cx, cy, 14, { fill: C.bg, c: C.ink, w: 2.2 });
    b.dim(cx - 33, cy + 48, cx + 33, cy + 48, '5.5 mm', { c: C.ink, off: -6, sz: 12.5 });
    b.line(cx + 12, cy - 6, 580, 76, { c: C.muted, w: 1.3 });
    b.lines(584, 72, ['hole: 2.1 mm', 'or 2.5 mm'], { a: 'l', sz: 12.5, lh: 16 });
    b.line(cx + 30, cy + 12, 580, 130, { c: C.muted, w: 1.3 });
    b.lines(584, 128, ['sleeve: the', 'outer contact'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 16 });
    return b.svg();
  };
})();
