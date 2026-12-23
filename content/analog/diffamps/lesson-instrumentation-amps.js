/* Lesson: Instrumentation, log and special amplifiers (Stage 3, operational amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const K = EL.diffKit;
  const gl = K.gl;

  /* -------------------------------------------------------------- figures */
  const fig = K.fig;
  const C = EL.dcFigs.C;
  const dB = (x) => 20 * Math.log10(x);

  /**
   * A quarter bridge drawn as two dividers between the excitation rail and ground; the gauge is the lower
   * right arm. o: {vex, r (label of the three fixed arms), gauge: [lines], left, right (node labels: [lines])}.
   */
  function bridge(b, x, y, o) {
    const xa = x, xb = x + 150, yT = y, yM = y + 104, yB = y + 208;
    b.rail(xa - 30, xb + 30, yT, o.vex);
    b.res(xa, yT, xa, yM);
    b.res(xa, yM, xa, yB);
    b.res(xb, yT, xb, yM);
    b.res(xb, yM, xb, yB, { c: C.analog });
    b.line(xa - 30, yB, xb + 30, yB, { w: 2.6 });
    b.gnd((xa + xb) / 2, yB);
    b.dot(xa, yM, { c: C.accent });
    b.dot(xb, yM, { c: C.accent });
    [[xa, yT + 52, 'r'], [xa, yM + 52, 'r'], [xb, yT + 52, 'l']].forEach(([xx, yy, side]) =>
      b.text(xx + (side === 'r' ? -16 : 16), yy + 5, o.r, { a: side, b: 1, sz: 13.5 }));
    b.lines(xb + 16, yM + 52 - (o.gauge.length - 1) * 8 + 5, o.gauge, { a: 'l', b: 1, sz: 13, c: C.analog, lh: 16 });
    b.dim(xa + 9, yM, xb - 9, yM, null, { c: C.accent, w: 1.8, head: 8 });
    b.text((xa + xb) / 2, yM - 10, o.vd || 'V_d', { b: 1, sz: 13.5, c: C.accent });
    b.lines(xa - 14, yM + 5 - (o.left.length - 1) * 8, o.left, { a: 'r', b: 1, sz: 13, c: C.accent, lh: 16 });
    b.lines(xb + 14, yM + 5 - (o.right.length - 1) * 8, o.right, { a: 'l', b: 1, sz: 13, c: C.accent, lh: 16 });
    return { xa, xb, yT, yM, yB };
  }

  /** The measurement problem: a bridge, and what its two output wires carry (10 V excitation, 1 V of hum). */
  function bridgeFig() {
    const b = fig(740, 330, 'Left: a Wheatstone bridge drawn as two voltage dividers across the excitation voltage; three fixed resistors R and one strain gauge. Each divider output sits at about half the excitation voltage, and the signal V d is the small difference between them. Right: with 10 volts of excitation both output wires carry 5 volts plus 1 volt of 60 hertz hum and cannot be told apart on a volts scale, while their difference is a signal of only 1 millivolt.');
    bridge(b, 130, 50, { vex: '+V_{EX}', r: 'R', gauge: ['gauge', 'R + ΔR'], left: ['V_−', '= V_{EX}/2'], right: ['V_+', '≈ V_{EX}/2'] });
    const x0 = 472, w = 244;
    const hum = (u) => Math.sin(2 * Math.PI * 3 * u), sig = (u) => Math.sin(Math.PI * u); // 50 ms: three hum cycles, half a signal cycle
    let r = b.strip(x0, 50, w, 104, 'both output wires: V_+ and V_−', { lo: 3.6, hi: 6.4, ticks: [[6, '6 V'], [5, '5 V', 1], [4, '4 V']] }, { c: C.analog });
    b.wave(r, (u) => 5 + hum(u) + 0.0005 * sig(u), { c: C.analog });
    b.wave(r, (u) => 5 + hum(u) - 0.0005 * sig(u), { c: C.analog });
    b.text(x0 + w / 2, 172, '5 V with 1 V of 60 Hz hum, on both', { sz: 12.5, c: C.muted });
    r = b.strip(x0, 212, w, 86, 'their difference: V_d', { lo: -0.6, hi: 1.6, ticks: [[1, '1 mV'], [0, '0', 1]] }, { c: C.accent });
    b.wave(r, sig, {});
    b.text(x0 + w / 2, 318, 'the signal: five thousand times smaller', { sz: 12.5, c: C.muted });
    return b.svg();
  }
  /** Worked example "How small is the signal?": the bridge as given, or with its node voltages. */
  function gaugeFig(solved) {
    const b = fig(solved ? 660 : 520, 300, solved
      ? 'The solved bridge: the left divider gives exactly 2.5 volts, the divider with the strained 350.35 ohm gauge gives 2.50125 volts, so the difference is 1.25 millivolts on a common-mode voltage of 2.5 volts; a gain of 800 turns it into 1 volt.'
      : 'A bridge excited from 5 volts with three fixed 350 ohm resistors and one 350 ohm strain gauge with a gauge factor of 2, strained by 500 microstrain.');
    const o = solved
      ? { vex: '+5 V', r: '350 Ω', gauge: ['gauge', '350.35 Ω'], left: ['2.50000 V'], right: ['2.50125 V'], vd: '1.25 mV' }
      : { vex: '+5 V', r: '350 Ω', gauge: ['gauge, 350 Ω', 'GF = 2, 500 µε'], left: ['V_−'], right: ['V_+'], vd: 'V_d = ?' };
    bridge(b, solved ? 150 : 170, 44, o);
    if (solved) b.lines(470, 118, ['V_d = 1.25 mV', 'V_{cm} ≈ 2.5 V:', '2000 times the signal', '', 'gain for 1 V out:', '1 V ÷ 1.25 mV = 800'], { a: 'l', sz: 13, c: C.muted, lh: 18 });
    return b.svg();
  }

  /** The single-op-amp difference amplifier and what resistor mismatch does to its CMRR (unity gain). */
  function diffAmpFig() {
    const b = fig(740, 340, 'Left: a difference amplifier made of one op-amp and four resistors, with the same common-mode voltage applied to both inputs; the output is zero only if the two resistor ratios are exactly equal. Right: its CMRR at unity gain against resistor mismatch on a logarithmic axis. With one resistor off by 0.01 percent it is 86 decibels, by 0.1 percent 66 decibels, by 1 percent 46 decibels; with all four resistors at their tolerance limits it is 12 decibels lower still, 34 decibels for 1 percent parts.');
    b.panel(10, 10, 330, 320, 'Difference amplifier');
    const g = b.stage(196, 142, { h: 84, ri: 'R_1', rf: 'R_2', lenI: 80 });
    b.outTerm(g, null, 26);
    b.text(g.xo + 26, g.y - 14, 'V_{out}', { b: 1, sz: 13, c: C.accent });
    b.res(g.xl, g.yP, g.xn, g.yP);
    b.line(g.xn, g.yP, 196, g.yP);
    b.dot(g.xn, g.yP);
    b.res(g.xn, g.yP, g.xn, 236, { len: 40 });
    b.gnd(g.xn, 236);
    b.text((g.xl + g.xn) / 2, g.yP + 24, 'R_3', { b: 1, sz: 13.5 });
    b.text(g.xn + 15, 207, 'R_4', { a: 'l', b: 1, sz: 13.5 });
    // the same voltage on both inputs
    b.wire([[g.xl, g.yM], [g.xl - 22, g.yM], [g.xl - 22, g.yP], [g.xl, g.yP]], { c: C.analog });
    b.line(g.xl - 22, (g.yM + g.yP) / 2, g.xl - 40, (g.yM + g.yP) / 2, { c: C.analog });
    b.dot(g.xl - 22, (g.yM + g.yP) / 2, { c: C.analog });
    b.term(g.xl - 40, (g.yM + g.yP) / 2, { c: C.analog });
    b.text(g.xl - 40, (g.yM + g.yP) / 2 - 12, 'V_{cm}', { b: 1, sz: 13, c: C.analog });
    b.lines(26, 286, ['V_{out} = 0 only if R_2/R_1 = R_4/R_3 exactly.', 'One resistor off by δ: V_{out} ≈ V_{cm} × δ/2.'], { a: 'l', sz: 12.5, c: C.muted, lh: 17 });
    // CMRR against mismatch, unity gain: computed from the circuit's own equations
    const acm = (r1, r2, r3, r4) => (r4 / (r3 + r4)) * (1 + r2 / r1) - r2 / r1;
    const ad = (r1, r2, r3, r4) => 0.5 * (r2 / r1 + (r4 / (r3 + r4)) * (1 + r2 / r1));
    const one = (t) => dB(Math.abs(ad(1, 1 + t / 100, 1, 1) / acm(1, 1 + t / 100, 1, 1)));
    const worst = (t) => { const d = t / 100; return dB(Math.abs(ad(1 - d, 1 + d, 1 + d, 1 - d) / acm(1 - d, 1 + d, 1 + d, 1 - d))); };
    const P = b.plot({ x: 418, y: 44, w: 296, h: 226, x0: 0.01, x1: 5, y0: 20, y1: 100, log: true });
    P.xticks([0.01, 0.1, 1, 5], (v) => v + ' %');
    P.yticks([20, 40, 60, 80, 100], (v) => v + ' dB');
    P.axes();
    const band = [];
    for (let k = 0; k <= 40; k++) { const t = 0.01 * Math.pow(500, k / 40); band.push([P.X(t), P.Y(one(t))]); }
    for (let k = 40; k >= 0; k--) { const t = 0.01 * Math.pow(500, k / 40); band.push([P.X(t), P.Y(worst(t))]); }
    b.area(band, { c: C.accent, op: 0.12 });
    P.curve(worst, 0.01, 5, { c: C.warn, w: 2.2, dash: '6 4' });
    P.curve(one, 0.01, 5, { c: C.accent, w: 2.6 });
    [0.01, 0.1, 1].forEach((t) => {
      b.mark(P.X(t), P.Y(one(t)), { c: C.accent });
      b.text(P.X(t) + 9, P.Y(one(t)) - 7, one(t).toFixed(0) + ' dB', { a: 'l', b: 1, sz: 12.5, c: C.accent, halo: 1 });
    });
    b.mark(P.X(1), P.Y(worst(1)), { c: C.warn });
    b.text(P.X(1) - 9, P.Y(worst(1)) + 16, worst(1).toFixed(0) + ' dB', { a: 'r', b: 1, sz: 12.5, c: C.warn, halo: 1 });
    b.text(418, 30, 'CMRR at unity gain', { a: 'l', b: 1, sz: 13 });
    b.text(714, 304, 'resistor mismatch', { a: 'r', sz: 12.5, c: C.muted });
    b.text(P.X(0.25), P.Y(88), 'one resistor off', { a: 'l', b: 1, sz: 12.5, c: C.accent });
    b.lines(P.X(0.012), P.Y(40), ['all four at their', 'tolerance limit'], { a: 'l', b: 1, sz: 12.5, c: C.warn, lh: 16 });
    return b.svg();
  }

  /**
   * Stage 1 of the in-amp: two op-amps, two resistors R and the gain resistor. Returns its points.
   * (x, y) is the left edge of A1 at its middle; A2 sits `gap` lower.
   */
  function stage1(b, x, y, gap, o) {
    o = o || {};
    const h = 84;
    const A1 = b.opamp(x, y, { h, plusTop: true, label: 'A1' });
    const A2 = b.opamp(x, y + gap, { h, label: 'A2' });
    const xn = x - 30, xf = A1.out[0] + 30;
    const y1 = y + h / 2 + 18, y2 = y + gap - h / 2 - 18;
    b.wire([A1.inv, [xn, A1.inv[1]], [xn, y1]]);
    b.wire([A2.inv, [xn, A2.inv[1]], [xn, y2]]);
    b.res(xn, y1, xf, y1);
    b.res(xn, y2, xf, y2);
    b.wire([[xf, y1], [xf, y], A1.out]);
    b.wire([[xf, y2], [xf, y + gap], A2.out]);
    b.res(xn, y1, xn, y2, { c: C.accent });
    b.dot(xn, y1);
    b.dot(xn, y2);
    b.dot(xf, y);
    b.dot(xf, y + gap);
    b.named((xn + xf) / 2 + 8, y1 + 24, 'R', o.rv);
    b.named((xn + xf) / 2 + 8, y2 - 14, 'R', o.rv);
    return { A1, A2, xn, xf, y1, y2, yo1: y, yo2: y + gap };
  }
  /** Input terminals of stage 1. */
  function inTerms(b, s, x, l1, l2) {
    b.line(x, s.A1.non[1], s.A1.non[0], s.A1.non[1], { c: C.analog });
    b.line(x, s.A2.non[1], s.A2.non[0], s.A2.non[1], { c: C.analog });
    b.term(x, s.A1.non[1], { c: C.analog });
    b.term(x, s.A2.non[1], { c: C.analog });
    b.text(x - 10, s.A1.non[1] + 5, l1, { a: 'r', b: 1, c: C.analog });
    b.text(x - 10, s.A2.non[1] + 5, l2, { a: 'r', b: 1, c: C.analog });
  }

  /** The three-op-amp instrumentation amplifier. */
  function inampFig() {
    const b = fig(740, 420, 'Three-op-amp instrumentation amplifier. In stage 1, op-amps A1 and A2 buffer the two inputs; the gain resistor R G connects their inverting inputs and a resistor R connects each inverting input to its own output. In stage 2, A3 with four equal resistors R2 is a unity-gain difference amplifier giving V out; the fourth resistor ends at the REF terminal, which sets the level the output is measured from.');
    b.box(84, 12, 268, 396, { c: C.muted, dash: '6 5', w: 1.5 });
    b.box(362, 12, 318, 396, { c: C.muted, dash: '6 5', w: 1.5 });
    b.text(98, 34, 'Stage 1: gain 1 + 2R/R_G', { a: 'l', b: 1, sz: 13 });
    b.text(376, 34, 'Stage 2: difference, gain 1', { a: 'l', b: 1, sz: 13 });
    const s = stage1(b, 190, 104, 216);
    inTerms(b, s, 56, 'V_−', 'V_+');
    b.text(s.xn - 16, 217, 'R_G', { a: 'r', b: 1, c: C.accent });
    // stage 2
    const A3 = b.opamp(510, 212, { h: 84, label: 'A3' });
    const xj = 480, xo = A3.out[0] + 30;
    b.res(s.xf, s.yo1, xj, s.yo1, { len: 48 });
    b.wire([[xj, s.yo1], [xj, A3.inv[1]], A3.inv]);
    b.res(s.xf, s.yo2, xj, s.yo2, { len: 48 });
    b.wire([[xj, s.yo2], [xj, A3.non[1]], A3.non]);
    b.dot(xj, 150);
    b.res(xj, 150, xo, 150);
    b.wire([[xo, 150], [xo, 212]]);
    b.line(A3.out[0], 212, xo, 212);
    b.dot(xo, 212);
    b.line(xo, 212, 706, 212, { c: C.accent });
    b.term(706, 212, { c: C.accent });
    b.text(706, 196, 'V_{out}', { b: 1, c: C.accent });
    b.dot(xj, s.yo2);
    b.res(xj, s.yo2, 590, s.yo2, { len: 48 });
    b.line(590, s.yo2, 616, s.yo2);
    b.term(616, s.yo2);
    b.text(628, s.yo2 + 5, 'REF', { a: 'l', b: 1, sz: 13 });
    b.lines(535, s.yo2 + 44, ['REF sets the level the output', 'is measured from (usually ground)'], { sz: 12.5, c: C.muted, lh: 16 });
    b.text((s.xf + xj) / 2, s.yo1 - 14, 'R_2', { b: 1, sz: 13.5 });
    b.text((s.xf + xj) / 2, s.yo2 - 14, 'R_2', { b: 1, sz: 13.5 });
    b.text((xj + xo) / 2, 136, 'R_2', { b: 1, sz: 13.5 });
    b.text((xj + 590) / 2, s.yo2 - 14, 'R_2', { b: 1, sz: 13.5 });
    return b.svg();
  }

  /** Stage 1 with numbers: R = 10 kΩ, R_G = 2 kΩ (gain 11), inputs 2.495 V and 2.505 V. */
  function stage1Fig() {
    const b = fig(740, 420, 'Stage 1 with numbers: R is 10 kilohms and R G is 2 kilohms. The inputs are 2.495 and 2.505 volts, so 10 millivolts lie across R G and 5 microamps flow through R, R G and R in series. Each R drops 50 millivolts, so the op-amp outputs are 2.445 and 2.555 volts: their difference is 110 millivolts, eleven times the input difference, while their average is still 2.5 volts.');
    const s = stage1(b, 250, 86, 250, { rv: '10 kΩ' });
    inTerms(b, s, 110, '2.495 V', '2.505 V');
    const ym = (s.y1 + s.y2) / 2;
    b.lines(s.xn - 16, ym - 12, ['R_G', '2 kΩ'], { a: 'r', b: 1, sz: 13.5, c: C.accent, lh: 17 });
    b.text(s.xn - 16, ym + 25, '10 mV across it', { a: 'r', sz: 12.5, c: C.accent });
    // the one current: out of A2, through R, up R_G, through R, into A1
    b.flow(s.xf - 13, s.y2, -1, 0);
    b.flow(s.xn, s.y2 - 18, 0, -1);
    b.flow(s.xf - 13, s.y1, 1, 0);
    b.text(s.xn + 16, ym - 8, '5 µA', { a: 'l', b: 1, sz: 13.5, c: C.analog });
    b.text(s.xn + 16, ym + 9, 'one current through', { a: 'l', sz: 12.5, c: C.muted });
    b.text(s.xn + 16, ym + 25, 'all three resistors', { a: 'l', sz: 12.5, c: C.muted });
    b.text(s.xn - 9, s.y1 + 5, '2.495 V', { a: 'r', sz: 12.5, c: C.muted });
    b.text(s.xn - 9, s.y2 + 5, '2.505 V', { a: 'r', sz: 12.5, c: C.muted });
    // outputs
    [[s.yo1, '2.445 V', '2.495 V − 50 mV'], [s.yo2, '2.555 V', '2.505 V + 50 mV']].forEach(([yy, v, how]) => {
      b.line(s.xf, yy, s.xf + 40, yy, { c: C.accent });
      b.term(s.xf + 40, yy, { c: C.accent });
      b.text(s.xf + 52, yy + 1, v, { a: 'l', b: 1, c: C.accent });
      b.text(s.xf + 52, yy + 18, how, { a: 'l', sz: 12.5, c: C.muted });
    });
    b.dim(s.xf + 190, s.yo1 + 6, s.xf + 190, s.yo2 - 6, null, { c: C.accent, w: 1.8, head: 8 });
    b.lines(s.xf + 204, ym - 30, ['difference:', '110 mV = 11 × 10 mV', '', 'common mode:', 'still 2.500 V'], { a: 'l', b: 1, sz: 13, c: C.accent, lh: 17 });
    return b.svg();
  }

  /** Worked example "Choosing the gain resistor": an integrated in-amp with its gain resistor. */
  function chipFig() {
    const b = fig(560, 250, 'An integrated instrumentation amplifier drawn as a block with two inputs, an output, a REF pin and two R G pins; the gain resistor R G is connected between the R G pins. Inside, each of the two feedback resistors R is 25 kilohms.');
    b.rect(200, 40, 200, 170, { c: C.ink, fill: C.panel, r: 10, w: 2.2 });
    b.text(300, 112, 'in-amp', { b: 1, sz: 15 });
    b.text(300, 134, 'R = 25 kΩ inside', { sz: 13, c: C.muted });
    b.text(300, 152, 'G = 1 + 2R/R_G', { sz: 13, c: C.muted });
    [[76, 'IN−'], [174, 'IN+']].forEach(([y, lab]) => {
      b.line(120, y, 200, y, { c: C.analog });
      b.term(120, y, { c: C.analog });
      b.text(210, y + 5, lab, { a: 'l', sz: 12.5, c: C.muted });
    });
    b.wire([[200, 108], [150, 108]]);
    b.wire([[200, 142], [150, 142]]);
    b.res(150, 108, 150, 142, { c: C.accent, len: 30 });
    b.text(138, 121, 'R_G', { a: 'r', b: 1, c: C.accent });
    b.text(138, 139, '= ?', { a: 'r', b: 1, sz: 13, c: C.accent });
    b.line(400, 108, 470, 108, { c: C.accent });
    b.term(470, 108, { c: C.accent });
    b.text(482, 113, 'V_{out}', { a: 'l', b: 1, c: C.accent });
    b.text(390, 113, 'OUT', { a: 'r', sz: 12.5, c: C.muted });
    b.line(400, 160, 440, 160);
    b.drop(440, 160, 12);
    b.text(390, 165, 'REF', { a: 'r', sz: 12.5, c: C.muted });
    b.text(300, 236, 'wanted: a gain of 500', { sz: 13, c: C.muted });
    return b.svg();
  }
  /** The same example solved: gain against R_G for R = 25 kΩ, on logarithmic axes. */
  function gainFig() {
    const b = fig(700, 330, 'Gain against the gain resistor on logarithmic axes for R equal to 25 kilohms, the curve G equals 1 plus 50 kilohms over R G. At 100 ohms the gain is 501; as R G grows the curve flattens out toward a gain of 1, which is what an open R G gives.');
    const lg = Math.log10;
    const P = b.plot({ x: 84, y: 30, w: 580, h: 230, x0: 10, x1: 1e6, y0: lg(0.7), y1: lg(1e4), log: true });
    P.xticks([10, 100, 1e3, 1e4, 1e5, 1e6], (v) => (v >= 1e6 ? '1 MΩ' : v >= 1e3 ? v / 1e3 + ' kΩ' : v + ' Ω'));
    [1, 10, 100, 1000, 1e4].forEach((v) => {
      b.line(84, P.Y(lg(v)), 664, P.Y(lg(v)), { c: C.grid, w: 1 });
      b.line(79, P.Y(lg(v)), 84, P.Y(lg(v)), { c: C.ink, w: 1.4 });
      b.text(75, P.Y(lg(v)) + 4, v >= 1e4 ? '10,000' : String(v), { a: 'r', sz: 12, c: C.muted });
    });
    P.axes();
    const G = (rg) => 1 + 50e3 / rg;
    b.line(84, P.Y(0), 664, P.Y(0), { c: C.muted, w: 1.4, dash: '5 4' });
    P.curve((rg) => lg(G(rg)), 10, 1e6, { c: C.accent, w: 2.6 });
    b.line(P.X(100), P.Y(lg(G(100))), P.X(100), 260, { c: C.accent, w: 1.4, dash: '5 4' });
    b.line(84, P.Y(lg(G(100))), P.X(100), P.Y(lg(G(100))), { c: C.accent, w: 1.4, dash: '5 4' });
    b.mark(P.X(100), P.Y(lg(G(100))), {});
    b.text(P.X(100) + 12, P.Y(lg(G(100))) - 8, 'R_G = 100 Ω: G = ' + G(100).toFixed(0), { a: 'l', b: 1, sz: 13, c: C.accent, halo: 1 });
    b.text(P.X(150), P.Y(lg(14)), 'G = 1 + 50 kΩ / R_G', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(150), P.Y(0) - 7, 'with R_G open: G = 1', { a: 'l', b: 1, sz: 12.5, c: C.muted });
    b.vtext(22, 145, 'gain G');
    b.text(664, 304, 'gain resistor R_G', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Why the CMRR rises with gain: the difference and the common mode through the two stages, on a log scale. */
  function levelsFig() {
    const b = fig(720, 340, 'A level diagram on a logarithmic voltage scale for a gain of 100. The difference signal is 1 millivolt at the inputs, 100 millivolts after stage 1 and 100 millivolts at the output. The common-mode voltage is 2.5 volts at the inputs and after stage 1, and only 1.25 millivolts at the output. The signal starts 68 decibels below the common mode and ends 38 decibels above it: 106 decibels gained.');
    const lg = Math.log10;
    const yA = 40, yB = 262;
    const Y = (v) => yB - ((lg(v) + 4) / 5) * (yB - yA); // 100 µV … 10 V
    const xs = [270, 440, 610];
    ['100 µV', '1 mV', '10 mV', '100 mV', '1 V', '10 V'].forEach((lab, k) => {
      const yy = yB - (k / 5) * (yB - yA);
      b.line(96, yy, 690, yy, { c: C.grid, w: 1 });
      b.text(88, yy + 4, lab, { a: 'r', sz: 12, c: C.muted });
    });
    ['at the inputs', 'after stage 1', 'at the output'].forEach((t, k) => {
      b.line(xs[k], yA - 8, xs[k], yB + 8, { c: C.line, w: 1.4 });
      b.text(xs[k], yB + 28, t, { b: 1, sz: 13 });
    });
    b.text((xs[0] + xs[1]) / 2, yB + 50, 'stage 1: difference × 100, common mode × 1', { sz: 12.5, c: C.muted });
    b.text((xs[1] + xs[2]) / 2 + 20, yB + 68, 'stage 2: difference × 1, common mode × 0.0005', { sz: 12.5, c: C.muted });
    const G = 100, acm2 = 0.0005;
    const sig = [1e-3, 1e-3 * G, 1e-3 * G], cm = [2.5, 2.5, 2.5 * acm2];
    const track = (vals, col, labs, dy) => {
      b.trace(vals.map((v, k) => [xs[k], Y(v)]), { c: col, w: 2.6 });
      vals.forEach((v, k) => {
        b.mark(xs[k], Y(v), { c: col });
        b.text(xs[k] + 10, Y(v) + dy[k], labs[k], { a: 'l', b: 1, sz: 13, c: col, halo: 1 });
      });
    };
    track(cm, C.analog, ['2.5 V', '2.5 V', '1.25 mV'], [-9, -9, 20]);
    track(sig, C.accent, ['1 mV', '100 mV', '100 mV'], [20, 20, -9]);
    b.text(xs[0] - 12, Y(2.5) + 5, 'common mode', { a: 'r', b: 1, sz: 13, c: C.analog });
    b.text(xs[0] - 12, Y(1e-3) + 5, 'difference', { a: 'r', b: 1, sz: 13, c: C.accent });
    b.dim(xs[0] - 44, Y(2.5) + 14, xs[0] - 44, Y(1e-3) - 14, dB(2.5 / 1e-3).toFixed(0) + ' dB below', { off: -9, sz: 12.5 });
    b.dim(xs[2] + 76, Y(sig[2]) + 6, xs[2] + 76, Y(cm[2]) - 6, null, {});
    b.lines(xs[2] + 62, (Y(sig[2]) + Y(cm[2])) / 2 + 2, [dB(sig[2] / cm[2]).toFixed(0) + ' dB', 'above'], { a: 'r', sz: 12.5, c: C.muted, lh: 15 });
    return b.svg();
  }

  /** A multiplier from log and antilog amplifiers: a chain of stages. */
  function multiplierFig() {
    const b = fig(720, 210, 'Block diagram of a multiplier: each of the two inputs V x and V y goes through a log amplifier, the two logarithms are added, and an antilog amplifier turns the sum back into a voltage proportional to V x times V y.');
    b.term(40, 62, { c: C.analog });
    b.term(40, 148, { c: C.analog });
    b.text(40, 44, 'V_x', { b: 1, c: C.analog });
    b.text(40, 130, 'V_y', { b: 1, c: C.analog });
    b.arrow(46, 62, 118, 62, { c: C.analog });
    b.arrow(46, 148, 118, 148, { c: C.analog });
    b.block(120, 36, 110, 52, 'log amp', 'ln V_x');
    b.block(120, 122, 110, 52, 'log amp', 'ln V_y');
    b.wire([[230, 62], [300, 62], [300, 86]]);
    b.wire([[230, 148], [300, 148], [300, 124]]);
    b.arrow(300, 76, 300, 88, { w: 2 });
    b.arrow(300, 134, 300, 122, { w: 2 });
    b.circle(300, 105, 17, { c: C.ink, fill: C.panel, w: 2 });
    b.text(300, 111, '+', { b: 1, sz: 18 });
    b.text(277, 110, 'adder', { a: 'r', sz: 12.5, c: C.muted });
    b.arrow(317, 105, 398, 105, { w: 2 });
    b.lines(357, 84, ['ln V_x + ln V_y'], { sz: 12.5, c: C.muted });
    b.text(357, 126, '= ln (V_x V_y)', { sz: 12.5, c: C.muted });
    b.block(400, 79, 120, 52, 'antilog amp', 'e to that power');
    b.arrow(520, 105, 596, 105, { c: C.accent });
    b.term(602, 105, { c: C.accent });
    b.text(614, 110, '∝ V_x × V_y', { a: 'l', b: 1, c: C.accent });
    b.text(360, 198, 'adding logarithms multiplies the numbers', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Voltage across a diode (I_S = 10 fA) carrying i amps. */
  const vDiode = (i) => 0.0257 * Math.log(i / 1e-14 + 1);
  /** Output of a plain diode feeding R_L = 10 kΩ from v volts: solved by bisection. */
  const plainDiode = (v) => {
    if (v <= 0) return 0;
    let lo = 0, hi = v;
    for (let k = 0; k < 60; k++) {
      const m = (lo + hi) / 2;
      if (vDiode(m / 1e4) + m > v) hi = m;
      else lo = m;
    }
    return (lo + hi) / 2;
  };

  /** Precision half-wave rectifier ("superdiode") and its waveforms for a 0.3 V peak input. */
  function rectFig() {
    const b = fig(740, 348, 'Left: a precision half-wave rectifier. The input goes to the non-inverting input of an op-amp, the op-amp drives a diode whose cathode is the output across a load resistor, and feedback is taken from the output, so the diode drop is inside the loop. Right: for a 0.3 volt peak input the output is a clean half wave, where a plain diode would give practically nothing; meanwhile the op-amp’s own output sits one diode drop, about 0.55 volts, above the output during the positive half-cycles and falls toward the negative rail during the negative ones.');
    const A = b.opamp(130, 150, { h: 90, plusTop: true });
    b.line(60, A.non[1], 130, A.non[1], { c: C.analog });
    b.term(60, A.non[1], { c: C.analog });
    b.text(60, A.non[1] - 13, 'V_{in}', { b: 1, c: C.analog });
    b.diode(A.out[0], 150, 300, 150, { c: C.analog });
    b.text(258, 130, 'D', { b: 1, c: C.analog });
    b.dot(300, 150);
    b.line(300, 150, 356, 150, { c: C.accent });
    b.term(356, 150, { c: C.accent });
    b.text(356, 134, 'V_{out}', { b: 1, c: C.accent });
    b.wire([[300, 150], [300, 230], [100, 230], [100, A.inv[1]], A.inv]);
    b.dot(330, 150);
    b.res(330, 150, 330, 244, { len: 44 });
    b.gnd(330, 244);
    b.text(346, 202, 'R_L', { a: 'l', b: 1 });
    b.text(200, 250, 'feedback from the output:', { sz: 12.5, c: C.muted });
    b.text(200, 266, 'the diode is inside the loop', { sz: 12.5, c: C.muted });
    b.text(A.out[0] + 8, 174, 'V_A', { a: 'l', b: 1, sz: 13, c: C.good });
    // waveforms: two cycles
    const vin = (u) => 0.3 * Math.sin(4 * Math.PI * u);
    const x0 = 478, w = 240;
    let r = b.strip(x0, 36, w, 66, 'input V_{in}', { lo: -0.42, hi: 0.42, ticks: [[0.3, '+0.3 V'], [0, '0'], [-0.3, '−0.3 V']] }, { c: C.analog });
    b.wave(r, vin, { c: C.analog });
    r = b.strip(x0, 134, w, 66, 'output V_{out}', { lo: -0.42, hi: 0.42, ticks: [[0.3, '+0.3 V'], [0, '0'], [-0.3, '−0.3 V']] }, { c: C.accent });
    b.wave(r, (u) => plainDiode(vin(u)), { c: C.muted, w: 2, dash: '5 4' });
    b.wave(r, (u) => Math.max(0, vin(u)), {});
    b.text(x0 + w - 6, 134 + 58, 'dashed: a plain diode', { a: 'r', sz: 12, c: C.muted });
    r = b.strip(x0, 232, w, 86, 'op-amp output V_A', { lo: -0.5, hi: 1.1, ticks: [[0.85, '0.85 V'], [0, '0']] }, { c: C.good });
    b.wave(r, (u) => (vin(u) > 0 ? vin(u) + vDiode(vin(u) / 1e4) : -13.5), { c: C.good, n: 480 });
    b.text(x0 + w / 2, 338, 'one diode drop higher, then off to the negative rail', { sz: 12, c: C.muted });
    return b.svg();
  }

  /** Full-wave absolute value from a half-wave rectifier and a summing stage. */
  function absFig() {
    const b = fig(740, 196, 'Three waveform panels in a row. The input sine; twice the half-wave rectified output; and their combination, twice the half wave minus the input, which is the absolute value of the input: both half-cycles now point upward.');
    const s2 = (u) => Math.sin(4 * Math.PI * u);
    const sc = { lo: -1.3, hi: 2.3, ticks: [[2, '2'], [1, '1'], [0, '0', 1], [-1, '−1']] };
    const panel = (x, title, fn, col) => {
      const r = b.strip(x, 46, 180, 118, title, sc, { c: col });
      b.wave(r, fn, { c: col });
    };
    panel(48, 'input V_{in}', s2, C.analog);
    b.text(244 + 16, 110, 'and', { sz: 13, c: C.muted });
    panel(310, '2 × half-wave output', (u) => 2 * Math.max(0, s2(u)), C.good);
    b.text(506 + 14, 110, '→', { sz: 20, c: C.muted });
    panel(552, '2 × half wave − V_{in} = |V_{in}|', (u) => 2 * Math.max(0, s2(u)) - s2(u), C.accent);
    b.text(370, 186, 'vertical scale: multiples of the input’s peak value', { sz: 12, c: C.muted });
    return b.svg();
  }

  /** An inverting AC amplifier on a single 5 V supply, biased at mid-supply. */
  function singleFig() {
    const b = fig(740, 360, 'Single-supply inverting amplifier. The op-amp runs from plus 5 volts and ground. Two 100 kilohm resistors and a capacitor hold the non-inverting input at 2.5 volts. Coupling capacitors block the DC at the input and at the output, so the op-amp output swings about 2.5 volts and the load sees the same signal swinging about 0 volts.');
    const g = b.stage(250, 136, { h: 90, ri: 'R_i', rf: 'R_f', lenI: 76 });
    // supply pins
    b.line(g.A.top[0], g.A.top[1], g.A.top[0], g.A.top[1] - 18, { c: C.muted });
    b.text(g.A.top[0] + 6, g.A.top[1] - 10, '+5 V', { a: 'l', sz: 12.5, c: C.pos });
    b.line(g.A.bot[0], g.A.bot[1], g.A.bot[0], g.A.bot[1] + 18, { c: C.muted });
    b.text(g.A.bot[0] + 6, g.A.bot[1] + 20, '0 V', { a: 'l', sz: 12.5, c: C.neg });
    // input: source → C_in → R_i
    b.cap(g.xl - 56, g.yM, g.xl, g.yM);
    b.term(g.xl - 56, g.yM, { c: C.analog });
    b.text(g.xl - 56, g.yM - 13, 'v_{in}', { b: 1, c: C.analog });
    b.text(g.xl - 28, g.yM + 30, 'C_{in}', { b: 1, sz: 13.5 });
    // mid-supply reference on the + input
    const xr = 150, yN = 250;
    b.wire([[250, g.yP], [222, g.yP], [222, yN], [xr, yN]]);
    b.dot(xr, yN);
    b.dot(222, yN);
    b.res(xr, 190, xr, yN, { len: 40 });
    b.term(xr, 190);
    b.text(xr, 177, '+5 V', { b: 1, sz: 13, c: C.pos });
    b.res(xr, yN, xr, 312, { len: 40 });
    b.gnd(xr, 312);
    b.cap(222, yN, 222, 312);
    b.gnd(222, 312);
    b.text(xr - 15, 225, '100 kΩ', { a: 'r', sz: 12.5, c: C.muted });
    b.text(xr - 15, 286, '100 kΩ', { a: 'r', sz: 12.5, c: C.muted });
    b.text(238, yN - 8, 'V_{ref} = 2.5 V', { a: 'l', b: 1, sz: 13, c: C.warn });
    // output through C_out
    b.cap(g.xo, g.y, g.xo + 60, g.y);
    b.line(g.xo + 60, g.y, g.xo + 84, g.y, { c: C.accent });
    b.term(g.xo + 84, g.y, { c: C.accent });
    b.text(g.xo + 84, g.y - 13, 'v_{out}', { b: 1, c: C.accent });
    b.text(g.xo + 30, g.y + 30, 'C_{out}', { b: 1, sz: 13.5 });
    b.text(g.xo + 4, g.y - 12, 'A', { a: 'l', b: 1, sz: 13, c: C.good });
    // waveforms at the op-amp output and after C_out
    const s2 = (u) => Math.sin(4 * Math.PI * u);
    const x0 = 520, w = 196;
    let r = b.strip(x0, 60, w, 110, 'at A, the op-amp output', { lo: -0.4, hi: 5.4, ticks: [[5, '5 V'], [2.5, '2.5 V', 1], [0, '0 V']] }, { c: C.good });
    b.wave(r, (u) => 2.5 - 1.5 * s2(u), { c: C.good });
    r = b.strip(x0, 214, w, 110, 'at v_{out}, after C_{out}', { lo: -2.9, hi: 2.9, ticks: [[1.5, '+1.5 V'], [0, '0 V', 1], [-1.5, '−1.5 V']] }, { c: C.accent });
    b.wave(r, (u) => -1.5 * s2(u), {});
    b.text(x0 + w / 2, 346, 'the same signal, without the 2.5 V', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* -------------------------------------------------------------- lesson */
  EL.lesson({
    id: 'instrumentation-amps',
    subcategory: 'op-amps',
    title: 'Instrumentation, log and special amplifiers',
    summary: 'The three-op-amp instrumentation amplifier for bridge sensors, log and antilog amplifiers built around a PN junction, analog multipliers, precision rectifiers, and how to run op-amps from a single supply.',
    level: 'advanced',
    minutes: 60,
    objectives: [
      'Explain why a sensor bridge needs an instrumentation amplifier rather than a simple difference amplifier',
      'Calculate the gain $1 + 2R/R_G$ of a three-op-amp in-amp, choose $R_G$, and explain why its CMRR rises with gain',
      'Use $V_{out} = -V_T\\ln(V_{in}/RI_S)$ to describe a log amplifier, its volts-per-decade scale and its temperature dependence',
      'Describe what antilog amplifiers, analog multipliers and precision rectifiers do and where they are used',
      'Bias an op-amp circuit for single-supply operation at mid-supply',
    ],
    references: [
      { book: 'terrell', where: 'Chapter 11, sections 11.2–11.6 (instrumentation amplifiers, log and antilog amplifiers, multipliers, single-supply operation)' },
      { book: 'terrell', where: 'Chapter 9, section 9.4, and chapter 7, sections 7.1–7.2 (ideal diode and precision rectifiers)' },
      { book: 'grob', where: 'Chapter 33, section 33-4 Popular Op-Amp Circuits (differential amplifier, op-amp instrumentation circuit, precision half-wave rectifier)' },
      { book: 'floyd', where: 'Chapter 20, Special-Purpose Op-Amp Circuits: sections 20-1 Instrumentation Amplifiers and 20-2 Isolation Amplifiers' },
      { book: 'scherz', where: 'Chapter 8, Operational Amplifiers (8.17 Instrumentation Amplifiers, 8.18 Applications)' },
    ],
    tags: ['instrumentation amplifier', 'in-amp', 'bridge', 'log amplifier', 'antilog', 'multiplier', 'precision rectifier', 'single supply'],
    blocks: [
      {
        type: 'text',
        md:
          'A strain gauge glued to a steel beam, a pressure sensor, a load cell in a kitchen scale: all are resistive sensors in a [[Wheatstone bridge]]. Their useful output is the tiny **difference** between the two sides of the bridge — often a millivolt or less. But both bridge outputs sit at half the excitation voltage, and if the sensor is at the end of a cable they also carry 60 Hz hum from the AC power wiring around it.\n\n' +
          'So the amplifier must do three things at once: amplify a millivolt difference by hundreds or thousands, ignore volts of [[common-mode voltage]], and draw almost no current from the bridge. That is the job of the [[instrumentation amplifier]] (in-amp).',
      },
      { type: 'figure', svg: bridgeFig(), caption: 'A bridge is two voltage dividers side by side. Each output sits at about half the excitation voltage; the signal $V_d$ is the small difference between them. On a scope the two output wires look identical, hum and all (top right): the signal only shows in their difference (bottom right), on a scale thousands of times finer.' },
      {
        type: 'formula',
        tex: 'V_d \\approx V_{EX}\\,\\frac{GF\\,\\varepsilon}{4} \\quad V_{cm} \\approx \\frac{V_{EX}}{2}',
        caption: 'Output of a quarter bridge (one active [[strain gauge]]) for small strain, and the common-mode voltage both outputs sit at',
        where: [['V_d', 'differential output of the bridge (V)'], ['V_{EX}', 'bridge excitation voltage (V)'], ['GF', gl('gauge factor') + ' of the gauge (about 2 for metal foil)'], ['\\varepsilon', 'strain: change in length ÷ length (1 µε = $10^{-6}$)'], ['V_{cm}', 'common-mode voltage of the two outputs (V)']],
      },
      {
        type: 'example',
        title: 'How small is the signal?',
        problem: 'A 350 Ω foil gauge (GF = 2) in a quarter bridge is excited from 5 V. The beam is strained by 500 µε. What are the differential and common-mode voltages? What gain gives 1 V at the output?',
        steps: [
          '$V_d \\approx 5 × 2 × 500×10^{-6} / 4$ = **1.25 mV**.',
          'Both outputs sit near $V_{EX}/2$ = **2.5 V** — two thousand times the signal.',
          'For 1 V out: gain ≈ 1 V / 1.25 mV = **800**. Even a CMRR of 80 dB (10,000) would let 2.5 V × 800 / 10,000 = 0.2 V of common-mode error through — a fifth of the signal. The amplifier needs well over 100 dB.',
        ],
        answer: '1.25 mV of signal on 2.5 V of common mode; a gain of about 800.',
        figure: { svg: gaugeFig(false), caption: 'The bridge as given: three fixed 350 Ω arms and the strained gauge.' },
        solved: { svg: gaugeFig(true), caption: 'The strain raises the gauge to 350.35 Ω, which lifts its divider by 1.25 mV. The two outputs differ only in the fourth decimal place.' },
      },
      {
        type: 'text',
        md:
          '## Why one op-amp is not enough\n\n' +
          'The single-op-amp ' + K.lessonLink('summing-difference', 'difference amplifier') + ' subtracts its two inputs, so why not use that? Three reasons:\n\n' +
          '* **Loading.** Its input resistance is only its input resistors, and the two inputs load the bridge differently. A 350 Ω bridge would be pulled off balance by tens-of-kilohm inputs.\n' +
          '* **Matching.** Its CMRR depends entirely on four resistors being in exact ratio. 1 % resistors give only about 40 dB.\n' +
          '* **Gain change.** To change the gain you must change two resistors and keep them matched.\n\n' +
          'The figure shows the second point: the more exactly the resistors match, the better the rejection, but ordinary parts do not get far.',
      },
      { type: 'figure', svg: diffAmpFig(), caption: 'Left: with the same voltage on both inputs, the output of a difference amplifier is zero only if its two resistor ratios are exactly equal. Right: its CMRR at unity gain, computed from the circuit. One resistor 1 % off gives 46 dB, and with all four at their limits it can be as low as 34 dB; to reach 86 dB the resistors must match to 0.01 %.' },
      {
        type: 'text',
        md:
          '## The three-op-amp instrumentation amplifier\n\n' +
          'The in-amp puts a non-inverting buffer in front of each input, and links the two buffers with a single [[gain-setting resistor]] $R_G$:',
      },
      { type: 'figure', svg: inampFig(), caption: 'The three-op-amp instrumentation amplifier. Stage 1 (A1, A2, two resistors $R$ and the gain resistor $R_G$) amplifies the difference; stage 2 (A3 and four equal resistors $R_2$) is a unity-gain difference amplifier that removes the common mode. The REF terminal sets the output’s zero level.' },
      {
        type: 'steps',
        title: 'How stage 1 works',
        items: [
          { title: 'The inputs see only op-amp inputs', md: 'Each bridge output drives a non-inverting input: gigaohms, no loading, and both inputs identical.' },
          { title: 'The difference lands across the gain resistor', md: 'Each op-amp holds its − input at its + input (virtual short), so the full difference $V_+ - V_-$ appears across $R_G$, and a current $(V_+ - V_-)/R_G$ flows through it.' },
          { title: 'The same current flows through all three resistors', md: 'That current has nowhere else to go: it flows through $R$, $R_G$ and the other $R$ in series. The voltage between the two op-amp outputs is therefore $(V_+ - V_-)(R + R_G + R)/R_G$.' },
          { title: 'Common mode passes at gain 1', md: 'If both inputs move together, both ends of $R_G$ move together: no current flows, and each output simply follows its input. Stage 1 amplifies the difference by $1 + 2R/R_G$ but the common mode only by 1.' },
          { title: 'Stage 2 removes the common mode', md: 'A3 subtracts the two outputs. It now gets a large difference and the same common mode as before, so its imperfect rejection matters far less.' },
        ],
      },
      { type: 'figure', svg: stage1Fig(), caption: 'Stage 1 with numbers: $R$ = 10 kΩ and $R_G$ = 2 kΩ. The 10 mV between the inputs appears across $R_G$ and drives 5 µA through all three resistors; each $R$ adds 50 mV, so the outputs are 110 mV apart, eleven times the input difference. Their average has not moved: the common mode went through at gain 1.' },
      {
        type: 'formula',
        tex: 'G = 1 + \\frac{2R}{R_G} \\quad R_G = \\frac{2R}{G - 1}',
        caption: 'Gain of a three-op-amp in-amp with a unity-gain output stage; and the $R_G$ for a wanted gain',
        where: [['G', 'differential gain, $V_{out}/(V_+ - V_-)$'], ['R', 'each of the two stage-1 feedback resistors (Ω)'], ['R_G', 'gain-setting resistor (Ω)']],
      },
      {
        type: 'example',
        title: 'Choosing the gain resistor',
        problem: 'An integrated in-amp has $R$ = 25 kΩ inside. What $R_G$ gives a gain of 500? What gain do you get with no $R_G$ at all?',
        steps: [
          '$R_G = 2R/(G - 1) = 50\\text{ kΩ}/499$ ≈ **100.2 Ω** — a 100 Ω, 0.1 % resistor gives $G$ = 501.',
          'With $R_G$ left open no current flows, so each buffer is a follower: $G$ = **1**.',
        ],
        answer: 'About 100 Ω for a gain of 500; gain 1 with $R_G$ open.',
        figure: { svg: chipFig(), caption: 'An integrated in-amp: the only part you add is $R_G$, between its two gain pins.' },
        solved: { svg: gainFig(), caption: 'Gain against $R_G$ for $R$ = 25 kΩ. A small $R_G$ gives a large gain; as $R_G$ grows the curve flattens toward 1, the gain with no resistor at all.' },
      },
      {
        type: 'text',
        md:
          '## Why the CMRR rises with gain\n\n' +
          'Stage 2 is still a difference amplifier with matched resistors; on its own it might only reach 66 dB with 0.1 % parts. But stage 1 has already multiplied the signal by $G$ without touching the common mode, so the ratio of signal to common mode arriving at stage 2 is $G$ times better. Overall, $CMRR \\approx G \\times CMRR_{stage\\,2}$: 20 dB more for every tenfold increase in gain.',
      },
      { type: 'figure', svg: levelsFig(), caption: 'A 1 mV signal on 2.5 V of common mode through an in-amp with a gain of 100 (difference stage with one resistor 0.1 % off). Stage 1 lifts the signal a hundredfold and leaves the common mode alone; stage 2 passes the signal and cuts the common mode two thousandfold. The signal starts 68 dB below the common mode and ends 38 dB above what is left of it: 106 dB gained.' },
      {
        type: 'table',
        caption: 'CMRR of a three-op-amp in-amp whose difference stage has one resistor 0.1 % off (stage-2 common-mode gain about 0.0005).',
        head: ['Gain $G$', '1', '10', '100', '1000'],
        rows: [['CMRR', '66 dB', '86 dB', '106 dB', '126 dB']],
      },
      {
        type: 'sim',
        id: 'inamp-bench',
        caption: 'CH1 shows one bridge output: 2.5 V of DC and a volt of hum hide the millivolt signal completely. CH2 shows the in-amp output. Open $R_G$ (gain 1), then make it smaller step by step: the signal grows, the hum does not. Compare 1 % and 0.01 % resistor matching.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'An in-amp follows $G = 1 + 2R/R_G$ with $R$ = 24.7 kΩ. What value of $R_G$ gives a gain of 100?',
          answer: 499,
          calc: '2*24.7e3/(100-1)',
          unit: 'Ω',
          tolerance: 0.02,
          explain: '$R_G = 2R/(G - 1) = 49.4\\text{ kΩ}/99$ = **499 Ω**.',
        },
      },
      {
        type: 'text',
        md:
          'Integrated in-amps contain all three op-amps and laser-trimmed resistors (matched to 0.01 % or better), and bring out only the inputs, the $R_G$ pins, the output and a **REF** pin. Two practical limits remain: the stage-1 outputs carry $V_{cm} \\pm G V_d/2$, which must stay within their swing; and the inputs need a DC path to ground (a floating thermocouple needs a resistor to REF, or the bias currents charge the inputs off to a rail).',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Sensors on people and on line-powered equipment',
        md: 'An in-amp rejects common mode only within its input range, typically a few volts inside the supplies. Sensors attached to line-powered machinery, and any electrode attached to a person (ECG, EEG), must use an **isolation amplifier** or an isolated data-acquisition module rated for the job, never a plain in-amp. Do not connect a grounded oscilloscope’s probe ground lead to a circuit referenced to the AC line.',
      },
      {
        type: 'text',
        md:
          '## Log amplifiers\n\n' +
          'A silicon junction is a natural logarithm machine. Its current grows exponentially with its voltage, $I = I_S e^{V/V_T}$, so its voltage grows with the *logarithm* of its current. Put the junction in an op-amp’s feedback path, with a resistor at the input: the input current $V_{in}/R$ is forced through the junction, and the output is the junction voltage. That is a [[log amplifier]]. (A transistor with its base grounded works better than a plain diode: it follows the exponential law over seven or more decades.)',
      },
      {
        type: 'formula',
        tex: 'V_{out} = -V_T \\ln\\frac{V_{in}}{R I_S} \\quad \\Delta V_{out} = 2.303\\,V_T \\text{ per decade}',
        caption: 'Log amplifier output, and its step for every tenfold change of input (about 59 mV at 25 °C)',
        where: [['V_T', 'thermal voltage $kT/q$, 25.7 mV at 25 °C'], ['R', 'input resistor (Ω)'], ['I_S', 'saturation current of the junction (A), about $10^{-14}$ A for a small transistor'], ['V_{in}', 'input voltage, positive (V)']],
      },
      {
        type: 'sim',
        id: 'log-amp-explorer',
        caption: 'On the logarithmic input axis, the log amp’s output is a straight line: every decade of input moves it by the same 59 mV. Sweep the input over four decades, then raise the temperature to see the whole line shift.',
      },
      {
        type: 'text',
        md:
          'Log amps compress signals that span a huge range: optical power over six decades in a fiber receiver, signal strength in a radio, sound level in decibels. Two log amps and a subtractor give the logarithm of a **ratio**, which is how absorbance and attenuation are measured.\n\n' +
          'The catch is temperature. Both $V_T$ and, much more strongly, $I_S$ change with temperature, so the output drifts by about 2 mV/°C. Practical log amps use a second, matched transistor carrying a reference current: subtracting the two junction voltages cancels $I_S$, and a temperature-dependent resistor corrects the remaining $V_T$ factor.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A log amplifier gives −0.40 V for an input of 10 mV. At the same temperature (about 59 mV per decade), roughly what does it give for 1 V?',
          choices: ['−0.28 V', '−0.46 V', '−0.52 V', '−40 V'],
          answer: 2,
          explain: '1 V is two decades above 10 mV, so the output magnitude grows by 2 × 59 ≈ 118 mV: −0.40 − 0.118 ≈ **−0.52 V**. A hundredfold change of input moves the output by only about a tenth of a volt.',
        },
      },
      {
        type: 'text',
        md:
          '## Antilog amplifiers and multipliers\n\n' +
          'Swap the parts — junction at the input, resistor in the feedback — and the input voltage sets the junction current exponentially: an [[antilog amplifier]] with $V_{out} = -RI_S e^{V_{in}/V_T}$. Every 59 mV more at the input multiplies the output by ten. Exponential converters like this set the pitch in analog music synthesizers (one volt per octave) and give decibel-linear gain controls.\n\n' +
          'Logs turn multiplication into addition: $\\ln x + \\ln y = \\ln xy$. Take the log of two inputs, add them, take the antilog, and you have an [[analog multiplier]]. Integrated multipliers usually work differently, with a **Gilbert cell**: ' + K.lessonLink('differential-amplifier', 'differential pairs') + ' whose tail currents are set by the second input — the gain of a pair is proportional to its tail current, so the output is proportional to the product. A typical multiplier gives $V_{out} = V_xV_y/10\\text{ V}$ and is used for modulators and mixers, power measurement ($V \\times I$), squaring for RMS measurement, and voltage-controlled gain.',
      },
      { type: 'figure', svg: multiplierFig(), caption: 'A multiplier from parts you already know: two log amplifiers, an adder and an antilog amplifier.' },
      {
        type: 'text',
        md:
          '## Precision rectifiers\n\n' +
          'An ordinary ' + K.lessonLink('rectifiers', 'diode rectifier') + ' ignores everything below about 0.6 V — useless for a 100 mV audio signal or a sensor output. Put the diode **inside** an op-amp’s feedback loop and the op-amp drives its output as far as needed — 0.6 V higher — to make the output follow the input exactly. The diode drop is divided by the open-loop gain. This is the [[precision rectifier]] or “ideal diode”.',
      },
      { type: 'figure', svg: rectFig(), caption: 'A precision half-wave rectifier. While $V_{in}$ is positive the op-amp raises its own output $V_A$ one diode drop above the input, so that $V_{out}$ follows $V_{in}$ exactly; while it is negative the diode is off, $R_L$ holds the output at 0 V and $V_A$ runs off to the negative rail. A plain diode (dashed) would pass practically nothing from a 0.3 V signal.' },
      { type: 'figure', svg: absFig(), caption: 'From half wave to full wave: twice the rectified half-cycles, minus the input itself, leaves every half-cycle pointing upward.' },
      {
        type: 'text',
        md:
          'Combining a precision half-wave rectifier with a summing stage that adds twice its output to the inverted input gives a full-wave **absolute-value circuit**: $V_{out} = |V_{in}|$, the heart of AC voltmeters and envelope detectors. One limit: while the diode is off, this simple circuit lets the op-amp output saturate, and recovering from saturation takes time, so it suits audio frequencies rather than megahertz (better circuits add a second diode to keep the loop closed).\n\n' +
          '## Single-supply operation\n\n' +
          'Battery and USB-powered equipment often has only one supply, say +5 V, and ground. An op-amp does not care — it only knows its two supply pins — but the signal must now swing around a point **between** them. The answer is [[single-supply operation]]: bias the non-inverting input at mid-supply, $V_{CC}/2$, and treat that as the circuit’s “ground”.',
      },
      { type: 'figure', svg: singleFig(), caption: 'An inverting AC amplifier on +5 V. A divider and capacitor hold the + input at 2.5 V; feedback holds the − input there too, so the op-amp output (point A) rests at 2.5 V and swings about it. $C_{in}$ and $C_{out}$ keep the DC bias away from the source and the load, which sees the signal swinging about 0 V.' },
      {
        type: 'steps',
        title: 'Designing for one supply',
        items: [
          { title: 'Make a mid-supply reference', md: 'Two equal resistors (tens to hundreds of kilohms) from the supply to ground, with a capacitor across the lower one to keep supply noise out. For several stages, buffer it with a spare op-amp.' },
          { title: 'Bias the + input there', md: 'With no signal, the output now rests at 2.5 V — the middle of its range — instead of 0 V.' },
          { title: 'Couple the signal in and out', md: '[[coupling capacitor|Coupling capacitors]] stop the source and the load from disturbing (or seeing) the 2.5 V bias. In the inverting amplifier above, $C_{in}$ also makes the DC gain 1, so offsets are not amplified.' },
          { title: 'Mind the headroom', md: 'A classic op-amp on 5 V might only swing from 1.5 V to 3.5 V. A [[rail-to-rail]] input and output op-amp uses almost the whole 0–5 V.' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'An op-amp audio amplifier on a single +9 V supply has its non-inverting input tied to ground (0 V) instead of to a mid-supply reference. What happens to a sine-wave input?',
          choices: [
            'Only one half of each cycle can appear at the output; the other half is cut off at the 0 V rail',
            'Nothing changes; the op-amp works the same',
            'The gain doubles',
            'The output becomes a square wave at 9 V',
          ],
          answer: 0,
          explain: 'The output can only swing between its rails, 0 V and 9 V. Resting at 0 V it can follow one half-cycle (upward) but not the other — half the signal is clipped. Biasing at 4.5 V lets it swing both ways.',
        },
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Terrell, chapter 11, covers the instrumentation amplifier (11.2), log and antilog amplifiers (11.3–11.4), analog multipliers (11.5) and single-supply design (11.6); the ideal diode and precision rectifiers are in chapter 7 (7.1–7.2) and section 9.4. Grob, section 33-4, shows a three-op-amp instrumentation circuit on a bridge and the precision half-wave rectifier. Floyd, chapter 20, covers instrumentation amplifiers (20-1) and isolation amplifiers (20-2).',
      },
      {
        type: 'keypoints',
        items: [
          'Bridge sensors give millivolts of difference on volts of common mode; an instrumentation amplifier amplifies one and rejects the other without loading the bridge.',
          'Three-op-amp in-amp: two buffers joined by $R_G$, then a unity-gain difference stage. $G = 1 + 2R/R_G$, set by one resistor.',
          'Stage 1 amplifies the difference by $G$ but the common mode by 1, so the in-amp’s CMRR rises about 20 dB per decade of gain.',
          'A log amp (junction in the feedback) gives $V_{out} = -V_T\\ln(V_{in}/RI_S)$: about 59 mV per decade at 25 °C, and strongly temperature-dependent. An antilog amp is the inverse.',
          'Analog multipliers give $V_xV_y/10$ V, from log–add–antilog or from differential pairs (Gilbert cell).',
          'A diode inside an op-amp’s feedback loop rectifies signals of millivolts: the precision rectifier and absolute-value circuit.',
          'On a single supply, bias the signal at mid-supply, couple in and out with capacitors, and prefer rail-to-rail op-amps.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What is the main advantage of a three-op-amp instrumentation amplifier over a single-op-amp difference amplifier for a bridge sensor?',
        choices: [
          'Very high, equal input impedances, gain set by one resistor, and much higher CMRR',
          'It needs no power supply',
          'It has a gain of exactly 1',
          'It converts the bridge output to a digital signal',
        ],
        answer: 0,
        explain: 'The input buffers load the bridge with only op-amp input currents, $R_G$ alone sets the gain, and amplifying before subtracting multiplies the CMRR by the gain.',
      },
      {
        type: 'numeric',
        q: 'An in-amp has $R$ = 20 kΩ and $R_G$ = 400 Ω. What is its gain?',
        answer: 101,
        calc: '1+2*20e3/400',
        tolerance: 0.01,
        explain: '$G = 1 + 2R/R_G = 1 + 40,000/400$ = **101**.',
      },
      {
        type: 'numeric',
        q: 'A quarter bridge with a gauge factor of 2 is excited from 10 V and strained by 200 µε. What is its differential output, in millivolts?',
        answer: 1,
        calc: '10*2*200e-6/4',
        unit: 'mV',
        tolerance: 0.02,
        explain: '$V_d \\approx V_{EX}\\,GF\\,\\varepsilon/4 = 10 × 2 × 200×10^{-6}/4$ = **1 mV**.',
      },
      {
        type: 'tf',
        q: 'In a three-op-amp in-amp, a common-mode input voltage is amplified by the same gain as the differential signal in the first stage.',
        answer: false,
        explain: 'With equal voltages on both inputs, both ends of $R_G$ are at the same voltage and no current flows through it, so each first-stage op-amp is a follower: the common mode passes with a gain of 1.',
      },
      {
        type: 'mcq',
        q: 'The difference stage of an in-amp gives 66 dB of CMRR on its own. Roughly what is the in-amp’s CMRR at a gain of 100?',
        choices: ['66 dB', '86 dB', '106 dB', '166 dB'],
        answer: 2,
        calc: '66+20*log(100)',
        explain: 'CMRR ≈ $G$ × CMRR(stage 2): ×100 adds 40 dB, so about **106 dB**.',
      },
      {
        type: 'numeric',
        q: 'At 25 °C ($V_T$ = 25.7 mV), by how many millivolts does a log amplifier’s output change when its input rises from 1 mV to 1 V?',
        answer: 177.5,
        calc: '25.7e-3*ln(1/1e-3)',
        unit: 'mV',
        tolerance: 0.02,
        explain: 'Three decades × 2.303 × 25.7 mV ≈ 3 × 59.2 = **178 mV** (more negative). Equivalently $V_T\\ln 1000$.',
      },
      {
        type: 'mcq',
        q: 'Why must a practical log amplifier be temperature-compensated?',
        choices: [
          'Both $V_T$ and the junction’s $I_S$ change with temperature, shifting the output',
          'The input resistor melts above 50 °C',
          'Op-amps do not work below 25 °C',
          'Logarithms are only defined at room temperature',
        ],
        answer: 0,
        explain: '$V_T = kT/q$ rises with temperature and $I_S$ roughly doubles every 5 °C, so the junction voltage for a given current falls by about 2 mV/°C. A matched reference transistor cancels $I_S$, and a temperature-sensitive resistor corrects $V_T$.',
      },
      {
        type: 'match',
        q: 'Match each circuit with a typical use.',
        pairs: [
          ['Instrumentation amplifier', 'strain-gauge bridge'],
          ['Log amplifier', 'signals spanning many decades'],
          ['Analog multiplier', 'measuring power, V × I'],
          ['Precision rectifier', 'rectifying a 100 mV signal'],
        ],
        explain: 'In-amps serve bridges, log amps compress huge ranges, multipliers form products such as power, and precision rectifiers handle signals smaller than a diode drop.',
      },
      {
        type: 'mcq',
        q: 'In a single-supply (0 V and +5 V) op-amp amplifier, where should the non-inverting input normally be biased?',
        choices: ['At 0 V', 'At about +2.5 V, mid-supply', 'At +5 V', 'It should be left unconnected'],
        answer: 1,
        explain: 'At mid-supply the output rests in the middle of its range and can swing equally up and down; coupling capacitors keep that DC level away from the source and load.',
      },
      { type: 'gen', exercise: 'inamp-gain' },
    ],
  });
})();
