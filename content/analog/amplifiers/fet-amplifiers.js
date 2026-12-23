/* Lesson: FET amplifiers (Stage 2, transistor amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.ampKit;
  const fig = A.fig;

  /* -------------------------------------------------------------- figures */
  // The JFET of this lesson: I_DSS = 12 mA, V_GS(off) = −4 V.
  const ID = (v) => (v <= -4 ? 0 : 12 * (1 + v / 4) ** 2); // mA
  const GM = (v) => 6 * (1 + v / 4); // mS
  const minus = (v) => String(v).replace('-', '−');

  /* Axes for a JFET transfer curve: V_GS runs left from 0 and the I_D axis stands at the right, numbers outside.
   * r: plot frame; a: {x0, y1, xt, yt}. Returns the scale {X, Y, r}. */
  function tfAxes(b, r, a) {
    const C = b.C;
    const P = b.scale(r, { x0: a.x0, x1: 0, y0: 0, y1: a.y1 });
    a.xt.forEach((v) => b.line(P.X(v), r.y, P.X(v), r.y + r.h, { c: C.grid, w: 1 }));
    a.yt.forEach((v) => b.line(r.x, P.Y(v), r.x + r.w, P.Y(v), { c: C.grid, w: 1 }));
    b.line(r.x, P.Y(0), r.x + r.w, P.Y(0), { c: C.muted, w: 1.5 });
    b.line(P.X(0), r.y, P.X(0), r.y + r.h, { c: C.muted, w: 1.5 });
    a.xt.forEach((v) => {
      b.line(P.X(v), P.Y(0), P.X(v), P.Y(0) + 4, { c: C.muted, w: 1.5 });
      b.text(P.X(v), P.Y(0) + 17, minus(v), { sz: 11.5, c: C.muted, mono: 1, b: 0 });
    });
    a.yt.forEach((v) => {
      b.line(P.X(0), P.Y(v), P.X(0) + 4, P.Y(v), { c: C.muted, w: 1.5 });
      b.text(P.X(0) + 8, P.Y(v) + 4, String(v), { a: 'l', sz: 11.5, c: C.muted, mono: 1, b: 0 });
    });
    b.text(P.X(0) + 8, P.Y(0) + 17, '0', { a: 'l', sz: 11.5, c: C.muted, mono: 1, b: 0 });
    b.text(P.X(0) + 6, r.y - 8, 'I_{D}, mA', { a: 'r', sz: 12.5 });
    b.text(P.X(0), P.Y(0) + 35, 'V_{GS}, V', { a: 'r', sz: 12.5 });
    return P;
  }
  // Tangent to the transfer curve at v0, drawn from v0 − d1 to v0 + d2.
  function tangent(b, P, v0, d1, d2, c) {
    const i0 = ID(v0), g = GM(v0);
    b.line(P.X(v0 - d1), P.Y(i0 - g * d1), P.X(v0 + d2), P.Y(i0 + g * d2), { c: c || b.C.accent, w: 2, dash: '6 4' });
  }

  function transferSvg() {
    const b = fig(680, 320, 'Transfer curve of a JFET: drain current against gate–source voltage, a parabola rising from zero at the cutoff voltage of minus 4 volts to I DSS, 12 milliamps, at zero volts. The tangent at minus 1 volt rises 4.5 milliamps for each volt, a transconductance of 4.5 millisiemens. The tangent at minus 3 volts is flatter, 1.5 millisiemens');
    const C = b.C;
    const P = tfAxes(b, { x: 44, y: 46, w: 340, h: 220 }, { x0: -4.6, y1: 13.5, xt: [-4, -3, -2, -1], yt: [4, 8, 12] });
    b.text(P.X(0) + 30, P.Y(12) + 4, '= I_{DSS}', { a: 'l', sz: 12.5 });
    b.text(P.X(-4), P.Y(0) + 35, 'V_{GS(off)}', { sz: 12.5 });
    b.curve(ID, P, -4.6, 0, { c: C.analog, w: 2.8, n: 300 });
    tangent(b, P, -1, 0.75, 0.62);
    tangent(b, P, -3, 0.5, 0.75);
    // slope triangle under the tangent at −1 V: 1 V across, 4.5 mA up
    b.wire([[P.X(-1.5), P.Y(4.5)], [P.X(-0.5), P.Y(4.5)], [P.X(-0.5), P.Y(9)]], { c: C.accent, w: 1.5 });
    b.text(P.X(-1), P.Y(4.5) + 16, '1 V', { sz: 12.5, c: C.accent });
    b.text(P.X(-0.5) - 6, P.Y(4.5) - 8, '4.5 mA', { a: 'r', sz: 12.5, c: C.accent });
    b.mark(P.X(-1), P.Y(ID(-1)));
    b.mark(P.X(-3), P.Y(ID(-3)));
    b.text(P.X(-1) - 12, P.Y(ID(-1)) - 10, '4.5 mS', { a: 'r', sz: 13, c: C.accent });
    b.text(P.X(-3) - 10, P.Y(ID(-3)) - 12, '1.5 mS', { a: 'r', sz: 13, c: C.accent });
    const x = 484;
    b.text(x, 106, 'g_{m} = ΔI_{D} / ΔV_{GS}', { a: 'l', sz: 14.5 });
    b.text(x, 125, 'the slope of the curve', { a: 'l', sz: 12.5, c: C.muted, b: 0 });
    b.text(x, 160, 'at V_{GS} = −1 V', { a: 'l', sz: 13 });
    b.text(x, 179, '4.5 mA per volt: 4.5 mS', { a: 'l', sz: 13, c: C.accent });
    b.text(x, 208, 'at V_{GS} = −3 V', { a: 'l', sz: 13 });
    b.text(x, 227, '1.5 mA per volt: 1.5 mS', { a: 'l', sz: 13, c: C.accent });
    b.lines(x, 262, ['The higher the Q-point sits', 'on the curve, the more drain', 'current each millivolt moves.'], { a: 'l', sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  /* The self-biased common-source stage from its origin (ox, oy), in a cell about 410 wide and 290 high.
   * v: value texts {vdd, rd, rg, rs, rl}. Returns its points. */
  function csCkt(b, ox, oy, v) {
    v = v || {};
    const yR = oy + 38, yG = oy + 262, yq = oy + 136, xS = ox + 34, xL = ox + 138;
    const j = b.jf(ox + 214, yq);
    const cx = j.d[0], yg = j.g[1], yD = j.d[1] - 8, yS = j.s[1] + 10, xE = cx + 52, xO = cx + 132;
    b.vcc(cx - 26, cx + 26, yR, v.vdd || '+V_{DD}');
    b.wire([[xS, yG], [xO, yG]]);
    b.gnd((xL + cx) / 2, yG);
    b.line(xS, yg, xS, yg + 37);
    b.ac(xS, yg + 52);
    b.line(xS, yg + 67, xS, yG);
    b.cap(xS, yg, xL, yg);
    b.text((xS + xL) / 2, yg - 20, 'C_{1}', { sz: 13 });
    b.res(xL, yg, xL, yG, { len: 40 });
    b.lab(xL - 13, (yg + yG) / 2, 'R_{G}', v.rg, 'r');
    b.line(xL, yg, j.g[0], yg);
    b.dot(xL, yg);
    b.dot(xL, yG);
    b.res(cx, yR, cx, yD, { len: 34 });
    b.lab(cx + 13, (yR + yD) / 2, 'R_{D}', v.rd, 'l');
    b.line(cx, yD, cx, j.d[1]);
    b.dot(cx, yD);
    b.line(cx, yD, cx + 40, yD);
    b.cap(cx + 40, yD, xO, yD);
    b.text((cx + 40 + xO) / 2, yD - 20, 'C_{2}', { sz: 13 });
    b.res(xO, yD, xO, yG, { len: 40 });
    b.lab(xO + 13, (yD + yG) / 2, 'R_{L}', v.rl, 'l');
    b.dot(xO, yD);
    b.line(cx, j.s[1], cx, yS);
    b.res(cx, yS, cx, yG, { len: 38 });
    b.lab(cx - 13, (yS + yG) / 2, 'R_{S}', v.rs, 'r');
    b.wire([[cx, yS], [xE, yS]]);
    b.cap(xE, yS, xE, yG);
    b.text(xE + 18, (yS + yG) / 2 + 4, 'C_{S}', { a: 'l', sz: 13 });
    b.dot(cx, yS);
    b.dot(cx, yG);
    b.dot(xE, yG);
    return { j, cx, xS, xL, xE, xO, yR, yG, yq, yg, yD, yS };
  }

  function csSvg() {
    const b = fig(660, 300, 'Common-source JFET amplifier with self-bias: the gate resistor RG holds the gate at 0 volts, the drain current through the source resistor RS lifts the source above ground, so the gate–source voltage is negative. RS is bypassed by the capacitor CS. The drain resistor RD develops the output, and C1 and C2 couple the signal in and out to the load RL');
    const C = b.C;
    const k = csCkt(b, 70, 0);
    b.text(k.xS - 22, k.yg + 57, 'v_{in}', { a: 'r', sz: 13.5 });
    b.text(k.xO, k.yD - 13, 'v_{out}', { sz: 13.5 });
    b.node(k.xL, k.yg, '0 V', { a: 'r', dy: -8 });
    b.node(k.cx, k.yS, '+I_{D} R_{S}', { a: 'r', dy: -5 });
    const x = 498;
    b.text(x, 150, 'gate: 0 V, through R_{G}', { a: 'l', sz: 12.5, c: C.accent });
    b.text(x, 170, 'source: lifted by I_{D} R_{S}', { a: 'l', sz: 12.5, c: C.accent });
    b.text(x, 198, 'V_{GS} = −I_{D} R_{S}', { a: 'l', sz: 14 });
    b.text(x, 216, 'negative, as a JFET needs', { a: 'l', sz: 12.5, c: C.muted, b: 0 });
    return b.svg();
  }

  // Worked example 1: the stage as given, and solved.
  function exampleSvg() {
    const b = fig(560, 300, 'The example stage: a 20 volt supply, a 1.8 kilohm drain resistor, a 1 megohm gate resistor, a bypassed source resistor whose value is to be found, and a 10 kilohm load. The JFET has an I DSS of 12 milliamps and a cutoff voltage of minus 4 volts and is to be biased at a gate–source voltage of minus 1.5 volts');
    const C = b.C;
    const k = csCkt(b, 60, 0, { vdd: '+20 V', rd: '1.8 kΩ', rg: '1 MΩ', rs: '= ?', rl: '10 kΩ' });
    b.text(k.xS - 22, k.yg + 57, 'v_{in}', { a: 'r', sz: 13.5 });
    b.text(k.xO, k.yD - 13, 'v_{out}', { sz: 13.5 });
    b.lines(k.cx + 18, k.yq - 12, ['I_{DSS} = 12 mA', 'V_{GS(off)} = −4 V', 'V_{GS} = −1.5 V'], { a: 'l', sz: 12, c: C.muted, lh: 15.5 });
    return b.svg();
  }
  function exampleSolvedSvg() {
    const VGS = -1.5, I = ID(VGS), g = GM(VGS);
    const b = fig(760, 340, 'Left: the DC circuit of the example with its results. The gate is at 0 volts, the source at 1.5 volts across a 320 ohm source resistor, the drain current is 4.69 milliamps and the drain is at 11.6 volts. Right: the transfer curve with the Q-point at minus 1.5 volts and 4.69 milliamps; the tangent there has a slope of 3.75 millisiemens, and the gain is minus 3.75 millisiemens times 1.53 kilohms, minus 5.7');
    const C = b.C;
    b.panel(4, 4, 300, 332, 'The bias');
    b.panel(312, 4, 444, 332, 'g_{m} and the gain');
    const yR = 64, yG = 276, yq = 160, xL = 104;
    const j = b.jf(180, yq);
    const cx = j.d[0];
    b.vcc(cx - 26, cx + 26, yR, '+20 V');
    b.res(xL, j.g[1], xL, yG, { len: 40 });
    b.lab(xL - 13, (j.g[1] + yG) / 2 + 6, 'R_{G}', '1 MΩ', 'r');
    b.gnd(xL, yG);
    b.line(xL, j.g[1], j.g[0], j.g[1]);
    b.res(cx, yR, cx, j.d[1], { len: 36 });
    b.lab(cx + 13, (yR + j.d[1]) / 2 - 6, 'R_{D}', '1.8 kΩ', 'l');
    b.res(cx, j.s[1], cx, yG, { len: 38 });
    b.lab(cx + 13, (j.s[1] + yG) / 2 + 10, 'R_{S}', '320 Ω', 'l', { c: C.accent });
    b.gnd(cx, yG);
    b.node(xL, j.g[1], '0 V', { a: 'r', dy: -8 });
    b.node(cx, j.d[1] - 2, 'V_{D} = 11.6 V', { dy: 1 });
    b.node(cx, j.s[1] + 2, 'V_{S} = 1.5 V', { dy: 9 });
    b.cur(cx - 13, yR + 12, cx - 13, yR + 40);
    b.text(cx - 21, yR + 24, 'I_{D}', { a: 'r', sz: 13, c: C.analog });
    b.text(cx - 21, yR + 40, I.toFixed(2) + ' mA', { a: 'r', sz: 12.5, c: C.analog });
    b.text(154, 322, 'V_{GS} = 0 − 1.5 = −1.5 V', { sz: 13, c: C.accent });
    const P = tfAxes(b, { x: 336, y: 58, w: 250, h: 158 }, { x0: -4.6, y1: 13.5, xt: [-4, -3, -2, -1], yt: [4, 8, 12] });
    b.curve(ID, P, -4.6, 0, { c: C.analog, w: 2.8, n: 300 });
    tangent(b, P, VGS, 0.9, 0.8);
    b.wire([[P.X(VGS), P.Y(0)], [P.X(VGS), P.Y(I)], [P.X(0), P.Y(I)]], { c: C.analog, w: 1.3, dash: '3 4' });
    b.mark(P.X(VGS), P.Y(I), { r: 6 });
    b.text(P.X(VGS) - 12, P.Y(I) - 10, 'Q: −1.5 V, ' + I.toFixed(2) + ' mA', { a: 'r', sz: 13, halo: 1 });
    b.text(634, 110, 'tangent at Q:', { a: 'l', sz: 12.5, c: C.muted });
    b.text(634, 129, 'g_{m} = ' + g.toFixed(2) + ' mS', { a: 'l', sz: 13.5, c: C.accent });
    const x = 330;
    b.text(x, 278, 'g_{m} = 6 mS × (1 − 1.5 / 4) = 3.75 mS', { a: 'l', sz: 13 });
    b.text(x, 299, 'r_{d} = 1.8 kΩ ∥ 10 kΩ = 1.53 kΩ', { a: 'l', sz: 13 });
    b.text(x, 320, 'A_{v} = −3.75 mS × 1.53 kΩ = −5.7, with Z_{in} = R_{G} = 1 MΩ', { a: 'l', sz: 13, c: C.accent });
    return b.svg();
  }

  // Three ways to bias a MOSFET amplifier.
  function mosBiasSvg() {
    const b = fig(744, 324, 'Three MOSFET bias circuits. Voltage-divider bias of an enhancement MOSFET: R1 and R2 from the supply set the gate voltage. Drain-feedback bias of an enhancement MOSFET: one large resistor from drain to gate, so the gate–source voltage equals the drain–source voltage. Zero bias of a depletion MOSFET: a resistor from gate to ground holds the gate at 0 volts');
    const C = b.C;
    [
      { t: 'Voltage-divider bias', n: ['V_{GS} = V_{DD} × R_{2} / (R_{1} + R_{2})', 'no gate current: the divider is unloaded'] },
      { t: 'Drain-feedback bias', n: ['V_{GS} = V_{DS}', 'R_{G} (megohms) carries no current'] },
      { t: 'Zero bias (depletion type)', n: ['V_{GS} = 0', 'a depletion MOSFET already conducts'] },
    ].forEach((p, i) => {
      const px = 4 + i * 248;
      b.panel(px, 4, 240, 316, p.t);
      const yR = 62, yG = 236, y = 160, xL = px + 68;
      const m = b.mos(px + 122, y, { dep: i === 2 });
      const cx = m.d[0];
      b.vcc(i === 0 ? xL - 14 : cx - 26, cx + 26, yR, '+V_{DD}', { x: cx });
      b.line(cx, m.s[1], cx, yG);
      b.gnd(cx, yG);
      if (i === 1) {
        b.res(cx, yR, cx, 112, { len: 30 });
        b.line(cx, 112, cx, m.d[1]);
        b.dot(cx, 112);
        b.res(cx, 112, xL, 112, { len: 36 });
        b.wire([[xL, 112], [xL, y], m.g]);
        b.text((cx + xL) / 2, 98, 'R_{G}', { sz: 13 });
      } else b.res(cx, yR, cx, m.d[1], { len: 34 });
      b.text(cx + 13, (i === 1 ? 87 : (yR + m.d[1]) / 2) + 4, 'R_{D}', { a: 'l', sz: 13 });
      if (i === 0) {
        b.res(xL, yR, xL, y, { len: 36 });
        b.text(xL - 13, (yR + y) / 2 + 4, 'R_{1}', { a: 'r', sz: 13 });
        b.res(xL, y, xL, yG, { len: 36 });
        b.text(xL - 13, (y + yG) / 2 + 4, 'R_{2}', { a: 'r', sz: 13 });
        b.gnd(xL, yG);
        b.line(xL, y, m.g[0], y);
        b.dot(xL, y);
      }
      if (i === 2) {
        b.res(xL, y, xL, yG, { len: 36 });
        b.text(xL - 13, (y + yG) / 2 + 4, 'R_{G}', { a: 'r', sz: 13 });
        b.gnd(xL, yG);
        b.line(xL, y, m.g[0], y);
        b.node(xL, y, '0 V', { a: 'r', dy: -8 });
      }
      b.text(px + 120, 286, p.n[0], { sz: 12.5, c: C.accent });
      b.text(px + 120, 304, p.n[1], { sz: 12, c: C.muted, b: 0 });
    });
    return b.svg();
  }

  // Worked example 2: the MOSFET as a common-source stage and as a source follower, as given.
  function mosExampleSvg() {
    const b = fig(640, 300, 'Two circuits with the same enhancement MOSFET, biased at a gate–source voltage of 4 volts. In the first, a common-source stage, the source is grounded and a 2.7 kilohm drain resistor goes to the supply; the output is at the drain. In the second, a source follower, the drain goes to the supply and a 1 kilohm source resistor goes to ground; the output is at the source');
    const C = b.C;
    b.panel(4, 4, 312, 292, '(a) Common source');
    b.panel(324, 4, 312, 292, '(b) Source follower');
    const gate = (m) => {
      b.line(m.g[0] - 30, m.g[1], m.g[0], m.g[1]);
      b.term(m.g[0] - 34, m.g[1]);
      b.text(m.g[0] - 44, m.g[1] - 3, 'v_{in}, riding on', { a: 'r', sz: 12.5 });
      b.text(m.g[0] - 44, m.g[1] + 14, 'V_{GS} = 4 V', { a: 'r', sz: 12.5 });
    };
    let m = b.mos(184, 160);
    let cx = m.d[0];
    gate(m);
    b.vcc(cx - 26, cx + 26, 62, '+V_{DD}');
    b.res(cx, 62, cx, 112, { len: 30 });
    b.lab(cx + 13, 87, 'R_{D}', '2.7 kΩ', 'l');
    b.line(cx, 112, cx, m.d[1]);
    b.dot(cx, 112);
    b.line(cx, 112, cx + 62, 112);
    b.term(cx + 66, 112);
    b.text(cx + 66, 134, 'v_{out}', { sz: 13.5 });
    b.line(cx, m.s[1], cx, 236);
    b.gnd(cx, 236);
    b.text(cx + 14, 164, 'k = 0.8 mA/V^{2}', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(cx + 14, 180, 'V_{T} = 2 V', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(160, 280, 'A_{v} = ?', { sz: 13 });
    m = b.mos(504, 150);
    cx = m.d[0];
    gate(m);
    b.vcc(cx - 26, cx + 26, 62, '+V_{DD}');
    b.line(cx, m.d[1], cx, 62);
    b.line(cx, m.s[1], cx, 198);
    b.dot(cx, 198);
    b.res(cx, 198, cx, 250, { len: 30 });
    b.lab(cx - 13, 224, 'R_{S}', '1 kΩ', 'r');
    b.gnd(cx, 250);
    b.line(cx, 198, cx + 62, 198);
    b.term(cx + 66, 198);
    b.text(cx + 66, 185, 'v_{out}', { sz: 13.5 });
    b.text(cx + 14, 148, 'the same', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(cx + 14, 164, 'MOSFET', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(416, 280, 'A_{v} = ?,  Z_{out} = ?', { sz: 13 });
    return b.svg();
  }
  function mosSolvedSvg() {
    const K = 0.8, VT = 2, VQ = 4, I = (v) => (v <= VT ? 0 : K * (v - VT) ** 2), g = 2 * K * (VQ - VT);
    const b = fig(744, 330, 'Left: transfer curve of the enhancement MOSFET, zero up to the threshold of 2 volts and a parabola above it, with the Q-point at 4 volts and 3.2 milliamps and a tangent of 3.2 milliamps per volt. Right: the results. The common-source gain is minus 8.6. For the source follower, the signal sees a divider of 1 over g m, 312.5 ohms, and the 1 kilohm source resistor, giving a gain of 0.76 and an output impedance of 238 ohms');
    const C = b.C;
    b.panel(4, 4, 372, 322, 'The MOSFET at its Q-point');
    b.panel(384, 4, 356, 322, 'The two circuits');
    const P = b.axes({ x: 54, y: 62, w: 280, h: 202 }, { x0: 0, x1: 5.4, y0: 0, y1: 9, xt: [1, 2, 3, 4, 5], yt: [2, 4, 6, 8], yl: 'I_{D}, mA', xl: 'V_{GS}, V' });
    b.curve(I, P, 0, 5.3, { c: C.analog, w: 2.8, n: 300 });
    b.line(P.X(3.2), P.Y(I(VQ) - g * 0.8), P.X(5.1), P.Y(I(VQ) + g * 1.1), { c: C.accent, w: 2, dash: '6 4' });
    b.wire([[P.X(VQ), P.Y(0)], [P.X(VQ), P.Y(I(VQ))], [P.X(0), P.Y(I(VQ))]], { c: C.analog, w: 1.3, dash: '3 4' });
    b.mark(P.X(VQ), P.Y(I(VQ)), { r: 6 });
    b.text(P.X(VQ) - 12, P.Y(I(VQ)) - 10, 'Q: 4 V, 3.2 mA', { a: 'r', sz: 13, halo: 1 });
    b.text(P.X(0.25), P.Y(7.6), 'tangent at Q:', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(0.25), P.Y(7.6) + 18, '3.2 mA per volt, g_{m} = 3.2 mS', { a: 'l', sz: 13, c: C.accent });
    b.text(P.X(1.9), P.Y(0) - 9, 'off below V_{T}', { a: 'r', sz: 12, c: C.muted, b: 0 });
    const x = 402;
    b.text(x, 58, 'I_{D} = 0.8 × (4 − 2)^{2} = 3.2 mA', { a: 'l', sz: 13 });
    b.text(x, 80, 'g_{m} = 2 × 0.8 × (4 − 2) = 3.2 mS', { a: 'l', sz: 13 });
    b.text(x, 108, '(a)  A_{v} = −3.2 mS × 2.7 kΩ = −8.6', { a: 'l', sz: 13, c: C.accent });
    b.text(x, 136, '(b)  to the signal the follower is a divider:', { a: 'l', sz: 13 });
    const y = 184;
    b.term(430, y);
    b.text(430, y - 13, 'v_{in}', { sz: 13.5 });
    b.res(434, y, 560, y, { len: 44, c: C.accent });
    b.text(497, y + 25, '1 / g_{m}', { sz: 13, c: C.accent });
    b.text(497, y + 41, '312.5 Ω', { sz: 12, c: C.muted, b: 0 });
    b.dot(560, y);
    b.line(560, y, 646, y);
    b.term(650, y);
    b.text(650, y - 13, 'v_{out}', { sz: 13.5 });
    b.res(560, y, 560, 258, { len: 38 });
    b.lab(573, (y + 258) / 2, 'R_{S}', '1 kΩ', 'l');
    b.gnd(560, 258);
    b.text(x, 296, 'A_{v} = 1000 / (312.5 + 1000) = 0.76', { a: 'l', sz: 13, c: C.accent });
    b.text(x, 316, 'Z_{out} = 1 kΩ ∥ 312.5 Ω = 238 Ω', { a: 'l', sz: 13, c: C.accent });
    return b.svg();
  }

  function configsSvg() {
    return A.configsFig({
      fet: 1,
      aria: 'The three FET amplifier configurations with their bias parts left out. Common source: the signal goes in at the gate and comes out at the drain, larger and upside down; the source is grounded. Common drain, the source follower: in at the gate, out at the source, a little smaller and the same way up; the drain goes straight to the supply. Common gate: in at the source, out at the drain, larger and the same way up; the gate is grounded',
      rail: '+V_{DD}', rTop: 'R_{D}', rBot: 'R_{S}',
      panels: [
        { title: 'Common source (CS)', notes: ['A_{v} = −g_{m} r_{d}, upside down', 'like the common emitter'] },
        { title: 'Common drain (CD)', notes: ['gain below 1, Z_{out} ≈ 1 / g_{m}', 'the source follower'] },
        { title: 'Common gate (CG)', notes: ['A_{v} = g_{m} r_{d}, Z_{in} ≈ 1 / g_{m}', 'like the common base'] },
      ],
    });
  }

  /* -------------------------------------------------------------- lesson */
  EL.lesson({
    id: 'fet-amplifiers',
    subcategory: 'amplifiers',
    title: 'FET amplifiers',
    summary: 'Amplifying with field-effect transistors: transconductance, the common-source stage and its gain $-g_m R_D$, the source follower and common-gate stage, MOSFET amplifiers, and when to choose a FET instead of a BJT.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain transconductance $g_m$ and find it from a JFET’s or MOSFET’s transfer characteristic',
      'Calculate the voltage gain and input impedance of a common-source amplifier, with and without a bypassed source resistor',
      'Analyze a source follower and recognize the common-gate configuration',
      'Bias an enhancement MOSFET amplifier and compare FET and BJT amplifiers',
    ],
    references: [
      { book: 'grob', where: 'Chapter 30, sections 30-3 JFET Amplifiers, 30-5 MOSFET Biasing Techniques and 30-6 Handling MOSFETs' },
      { book: 'floyd', where: 'Chapter 17, sections 17-5 DC Operation of FETs and 17-6 FET Amplifiers' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.3 and 4.3.4: JFET and MOSFET amplifiers)' },
    ],
    tags: ['fet', 'jfet', 'mosfet', 'transconductance', 'common source', 'source follower', 'common gate'],
    blocks: [
      {
        type: 'text',
        md:
          'A bipolar transistor is controlled by a base *current*. A [[field-effect transistor]] is controlled by a gate *voltage*: the gate is insulated (MOSFET) or reverse-biased (JFET), so practically no gate current flows. An amplifier built from one draws almost nothing from its source — its input impedance can be megohms or more.\n\n' +
          'You met the devices in the ' + A.lessonLink('mosfet', 'MOSFET') + ' and ' + A.lessonLink('jfet', 'JFET') + ' lessons, along with their DC biasing. This lesson adds the signal. The three FET configurations mirror the three BJT ones exactly: **common source** (like common emitter), **common drain** or source follower (like the emitter follower) and **common gate** (like common base).',
      },
      { type: 'text', md: '## Transconductance' },
      {
        type: 'text',
        md:
          'For a BJT the key small-signal number was $r\'_e$. For a FET it is the [[transconductance]] $g_m$: how much the drain current changes for a small change in gate–source voltage. It is a current divided by a voltage, so its unit is the siemens (S); values are usually given in millisiemens (mS) — or, in older datasheets, in mhos or µmhos.',
      },
      {
        type: 'formula',
        tex: 'g_m = \\frac{\\Delta I_D}{\\Delta V_{GS}} = \\frac{i_d}{v_{gs}}',
        caption: 'Transconductance: the slope of the transfer curve at the Q-point',
        where: [
          ['g_m', 'transconductance (S)'],
          ['i_d', 'AC drain current (A)'],
          ['v_{gs}', 'AC gate–source voltage (V)'],
        ],
      },
      { type: 'figure', svg: transferSvg(), caption: 'Transfer curve of a JFET with $I_{DSS}$ = 12 mA and $V_{GS(off)}$ = −4 V. The steeper the curve at the Q-point, the more drain current a given gate swing produces: $g_m$ is the slope of the tangent there, 4.5 mS at −1 V but only 1.5 mS at −3 V.' },
      {
        type: 'text',
        md:
          'The transfer curve is a parabola (the square law), so its slope — and $g_m$ — grows as the Q-point moves up toward larger currents. For the two device types the slope works out as:',
      },
      {
        type: 'formula',
        tex: 'g_m = g_{m0}\\left(1 - \\frac{V_{GS}}{V_{GS(off)}}\\right),\\quad g_{m0} = \\frac{2 I_{DSS}}{|V_{GS(off)}|} \\qquad\\qquad g_m = 2k\\,(V_{GS} - V_T) = 2\\sqrt{k\\,I_D}',
        caption: 'Transconductance of a JFET (left) and of an enhancement MOSFET with $I_D = k(V_{GS} - V_T)^2$ (right)',
        where: [
          ['g_{m0}', 'JFET transconductance at $V_{GS} = 0$, the largest it can be (S)'],
          ['I_{DSS}, V_{GS(off)}', 'JFET drain current at $V_{GS}$ = 0, and gate cutoff voltage'],
          ['k, V_T', 'MOSFET constant (A/V²) and threshold voltage (V)'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A JFET has $I_{DSS}$ = 10 mA and $V_{GS(off)}$ = −5 V. What is its transconductance at $V_{GS}$ = −2 V, in mS?',
          answer: 2.4,
          calc: [{ expr: '2*10e-3/5', label: '$g_{m0}$' }, { expr: 'Ans*(1-2/5)', label: '$g_m$' }],
          unit: 'mS',
          tolerance: 0.02,
          explain: '$g_{m0} = 2 \\times 10\\text{ mA}/5\\text{ V} = 4$ mS. $g_m = 4(1 - 2/5) = 2.4$ mS.',
        },
      },
      { type: 'text', md: '## The common-source amplifier' },
      { type: 'figure', svg: csSvg(), caption: 'Common-source JFET amplifier with self-bias. $R_G$ holds the gate at 0 V DC; the drain current through $R_S$ makes the source positive, so $V_{GS}$ is negative. $C_S$ bypasses $R_S$ for the signal.' },
      {
        type: 'text',
        md:
          'In the [[common-source amplifier]] the signal drives the gate and the output is taken from the drain. With the source bypassed, the whole input appears as $v_{gs}$. The drain current changes by $i_d = g_m v_{gs}$, and that current flows through $r_d = R_D \\parallel R_L$, giving $v_{out} = -i_d r_d$. As in the common-emitter stage, more current means a lower drain voltage, so the output is **inverted**.',
      },
      {
        type: 'formula',
        tex: 'A_v = -g_m\\, r_d \\qquad r_d = R_D \\parallel R_L \\qquad\\qquad A_v = -\\frac{g_m\\, r_d}{1 + g_m R_S}\\ \\ (R_S \\text{ unbypassed})',
        caption: 'Voltage gain of a common-source amplifier',
        where: [
          ['r_d', 'AC drain resistance: $R_D$ in parallel with the load (Ω)'],
          ['R_S', 'source resistance left in the AC path (Ω)'],
        ],
      },
      {
        type: 'formula',
        tex: 'Z_{in} \\approx R_G \\quad (\\text{or } R_1 \\parallel R_2) \\qquad Z_{out} \\approx R_D',
        caption: 'Input and output impedance of a common-source stage. The gate itself draws practically no current, so the bias resistors set $Z_{in}$ — and they can be megohms.',
        where: [['R_G', 'gate resistor (Ω)']],
      },
      {
        type: 'example',
        title: 'A self-biased JFET stage',
        figure: { svg: exampleSvg(), caption: 'The stage as given.' },
        problem: 'The JFET of the figure ($I_{DSS}$ = 12 mA, $V_{GS(off)}$ = −4 V) is self-biased at $V_{GS}$ = −1.5 V with $V_{DD}$ = 20 V, $R_D$ = 1.8 kΩ, $R_G$ = 1 MΩ and a 10 kΩ load. Find $I_D$, $R_S$, $V_D$, $g_m$ and the voltage gain with $R_S$ bypassed.',
        steps: [
          '$I_D = 12\\text{ mA}\\,(1 - 1.5/4)^2 = 12 \\times 0.391 = 4.69$ mA.',
          'The gate is at 0 V, so the source must sit at +1.5 V: $R_S = 1.5\\text{ V}/4.69\\text{ mA} = 320$ Ω (330 Ω would do).',
          '$V_D = 20 - 4.69\\text{ mA} \\times 1.8\\text{ kΩ} = 11.6$ V, well above $V_S$, so the JFET is in its saturation (constant-current) region.',
          '$g_{m0} = 2 \\times 12/4 = 6$ mS; $g_m = 6(1 - 1.5/4) = 3.75$ mS.',
          '$r_d = 1.8\\text{ k} \\parallel 10\\text{ k} = 1.53$ kΩ; $A_v = -3.75\\text{ mS} \\times 1.53\\text{ kΩ} = -5.7$.',
        ],
        answer: '$I_D$ ≈ 4.69 mA, $R_S$ ≈ 320 Ω, $V_D$ ≈ 11.6 V, $g_m$ = 3.75 mS, $A_v$ ≈ −5.7 with $Z_{in}$ = 1 MΩ',
        solved: { svg: exampleSolvedSvg(), caption: 'The bias fixes the Q-point on the transfer curve, the slope there is $g_m$, and $g_m$ times the drain’s AC load is the gain.' },
      },
      {
        type: 'sim',
        id: 'cs-amplifier',
        caption: 'The graphical view of a common-source stage. Read $g_m$ from the dashed tangent and compare $g_m R_D$ with the measured gain. Then raise $v_{gs}$ until the square law makes the output lopsided, and switch to the **E-MOSFET**, whose Q-point must sit *above* the threshold.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Why FET gains are modest',
        md: 'A BJT’s transconductance is $I_C/25\\text{ mV}$ — at 3 mA that is 120 mS. A small-signal FET at the same current typically manages 2–10 mS. With the same load resistor, a common-source stage therefore has far less gain than a common-emitter one; gains of 5–20 per stage are usual. What the FET gives in exchange is an input that draws no current.',
      },
      { type: 'text', md: '## MOSFET amplifiers' },
      {
        type: 'text',
        md:
          'An enhancement MOSFET is off at $V_{GS}$ = 0, so self-bias cannot work: the gate must be held **above the threshold** $V_T$. The usual circuits are a voltage divider from $V_{DD}$ to the gate (no gate current, so the divider is unloaded and its resistors can be large) or **drain-feedback bias**, a single large resistor from drain to gate that makes $V_{GS} = V_{DS}$. A depletion MOSFET, which conducts at $V_{GS}$ = 0, can simply be biased with its gate at 0 V. Once biased, every formula above applies with the MOSFET’s $g_m = 2k(V_{GS} - V_T)$.',
      },
      { type: 'figure', svg: mosBiasSvg(), caption: 'Three ways to bias a MOSFET amplifier. The first two lift the gate of an enhancement MOSFET above its threshold; in the drain-feedback circuit no current flows in $R_G$, so the gate sits at the drain voltage. A depletion MOSFET needs only a resistor that holds its gate at 0 V.' },
      {
        type: 'example',
        title: 'An E-MOSFET stage and its follower',
        figure: { svg: mosExampleSvg(), caption: 'The two circuits of the example (bias parts left out).' },
        problem: 'An enhancement MOSFET with $k$ = 0.8 mA/V² and $V_T$ = 2 V is biased at $V_{GS}$ = 4 V. (a) With $R_D$ = 2.7 kΩ (no load, source grounded), what is the voltage gain? (b) Used instead as a source follower with $R_S$ = 1 kΩ, what are its gain and output impedance?',
        steps: [
          '$I_D = 0.8 \\times (4 - 2)^2 = 3.2$ mA and $g_m = 2 \\times 0.8 \\times (4 - 2) = 3.2$ mS.',
          '(a) $A_v = -3.2\\text{ mS} \\times 2.7\\text{ kΩ} = -8.6$.',
          '(b) Source follower: $A_v = \\frac{g_m R_S}{1 + g_m R_S} = \\frac{3.2}{1 + 3.2} = 0.76$.',
          '$Z_{out} = R_S \\parallel \\frac{1}{g_m} = 1000 \\parallel 312.5 = 238$ Ω.',
        ],
        answer: '(a) −8.6; (b) gain 0.76, output impedance about 240 Ω',
        solved: { svg: mosSolvedSvg(), caption: 'One Q-point serves both circuits. In the follower the signal meets $1/g_m$ in series with $R_S$, the same kind of divider as $r\'_e$ and $r_e$ in an emitter follower, but $1/g_m$ is hundreds of ohms, so the gain is well below 1.' },
      },
      { type: 'text', md: '## Source follower and common gate' },
      {
        type: 'text',
        md:
          'The [[source follower]] (common-drain amplifier) takes its output from the source. Like the emitter follower, its output follows the input in phase with a gain below 1, and it serves as a buffer. Its gain is noticeably *further* below 1 than an emitter follower’s, and its output impedance — about $1/g_m$ — is hundreds of ohms rather than a few ohms, because $g_m$ is so much smaller. Its strength is the input: a source follower can buffer a source of megohms, such as a crystal microphone, a piezo sensor or a pH electrode, without loading it.',
      },
      {
        type: 'formula',
        tex: 'A_v = \\frac{g_m r_s}{1 + g_m r_s} \\qquad Z_{out} = R_S \\parallel \\frac{1}{g_m} \\qquad r_s = R_S \\parallel R_L',
        caption: 'Source follower (common drain)',
        where: [['r_s', 'AC source resistance: $R_S$ in parallel with the load (Ω)']],
      },
      {
        type: 'text',
        md: 'The **common-gate** stage grounds the gate and feeds the source. As with the common-base BJT stage, its gain is $g_m r_d$ without inversion and its input impedance is low, about $1/g_m$. It is used mainly at radio frequencies.',
      },
      { type: 'figure', svg: configsSvg(), caption: 'The three FET configurations (bias parts left out), each named after the terminal that is grounded for the signal. Gate, drain and source take the places of base, collector and emitter.' },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A sensor with an internal resistance of 10 MΩ must drive a 1 kΩ load. Which single-transistor stage is the best buffer?',
          choices: ['Common-emitter BJT', 'Emitter follower with 10 kΩ bias resistors', 'MOSFET source follower', 'Common-base BJT'],
          answer: 2,
          explain: 'Only the FET stage can present an input impedance much larger than 10 MΩ. An emitter follower’s bias resistors (10 kΩ) would load the sensor to almost nothing; common-base input impedance is a few ohms.',
        },
      },
      {
        type: 'table',
        head: ['', 'BJT amplifier', 'FET amplifier'],
        rows: [
          ['Controlled by', 'base current', 'gate voltage'],
          ['Input impedance', 'kΩ (set by $\\beta r\'_e$ and bias)', 'MΩ and more'],
          ['Transconductance at a few mA', 'high (≈ $I_C/25$ mV)', 'low (a few mS)'],
          ['Voltage gain per stage', 'high', 'moderate'],
          ['Linearity of the device', 'exponential — distorts quickly unless swamped', 'square law — milder'],
          ['Noise with high-impedance sources', 'higher', 'lower'],
          ['Static-sensitive?', 'little', 'MOSFETs very much'],
        ],
        caption: 'BJT or FET?',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Handle MOSFETs with care',
        md: 'A MOSFET’s gate oxide is only nanometers thick; a static charge from your fingers ([[electrostatic discharge]]) can punch through it. Keep MOSFETs in their conductive packaging until fitted, ground yourself with a wrist strap, and never leave a gate floating — always give it a resistor path to its bias voltage.',
      },
      {
        type: 'reveal',
        title: 'Where FET amplifiers are used',
        md: '- **Input stages** of oscilloscopes, multimeters and many op-amps (JFET or MOSFET inputs) — the reason a scope probe barely loads a circuit.\n- **Microphone and sensor preamplifiers** — an electret microphone capsule has a JFET built in to buffer its tiny capacitive element, which no ordinary cable could drive.\n- **RF front ends**, where low-noise JFETs and GaAs FETs amplify faint antenna signals.\n- **Power amplifiers and switching amplifiers**, where power MOSFETs replace bipolar output transistors.\n- **CMOS integrated circuits**, which build entire amplifiers out of MOSFETs.',
      },
      {
        type: 'keypoints',
        items: [
          'A FET is voltage-controlled: almost no gate current, so very high input impedance.',
          'Transconductance $g_m = i_d/v_{gs}$ is the slope of the transfer curve. JFET: $g_m = g_{m0}(1 - V_{GS}/V_{GS(off)})$; MOSFET: $g_m = 2k(V_{GS} - V_T)$.',
          'Common source: $A_v = -g_m r_d$ (bypassed) or $-g_m r_d/(1 + g_m R_S)$; $Z_{in}$ ≈ the gate bias resistors, $Z_{out}$ ≈ $R_D$.',
          'Source follower: gain $g_m r_s/(1 + g_m r_s)$ < 1, in phase, $Z_{out}$ ≈ $1/g_m$. Common gate: gain $g_m r_d$, low $Z_{in}$.',
          'Enhancement MOSFETs need $V_{GS} > V_T$: divider or drain-feedback bias.',
          'FETs give lower gain than BJTs at the same current but far higher input impedance; MOSFETs need static precautions.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What is the unit of transconductance?',
        choices: ['ohm', 'siemens', 'volt per ampere', 'it has no unit'],
        answer: 1,
        explain: '$g_m$ is a current divided by a voltage — the siemens (S), the same unit as conductance. Values are usually quoted in mS.',
      },
      {
        type: 'numeric',
        q: 'A common-source stage has $g_m$ = 4 mS, $R_D$ = 3.3 kΩ and a 6.8 kΩ load, with the source bypassed. What is the magnitude of its voltage gain?',
        answer: 8.89,
        calc: [{ expr: 'par(3.3e3,6.8e3)', label: '$r_d$' }, { expr: '4e-3*Ans', label: '$|A_v| = g_m r_d$' }],
        tolerance: 0.02,
        explain: '$r_d = 3.3\\text{ k} \\parallel 6.8\\text{ k} = 2.22$ kΩ, so $|A_v| = 4\\text{ mS} \\times 2.22\\text{ kΩ} = 8.89$.',
      },
      {
        type: 'tf',
        q: 'Doubling the drain current of a MOSFET amplifier doubles its transconductance.',
        answer: false,
        explain: '$g_m = 2\\sqrt{kI_D}$, so doubling $I_D$ raises $g_m$ by only $\\sqrt{2}$ ≈ 1.41 times. (For a BJT, $g_m = I_C/25$ mV really is proportional to current.)',
      },
      {
        type: 'numeric',
        q: 'An enhancement MOSFET has $k$ = 0.5 mA/V² and $V_T$ = 1.5 V. What is $g_m$ at $V_{GS}$ = 3.5 V, in mS?',
        answer: 2,
        calc: '2*0.5e-3*(3.5-1.5)',
        unit: 'mS',
        tolerance: 0.02,
        explain: '$g_m = 2k(V_{GS} - V_T) = 2 \\times 0.5 \\times 2 = 2$ mS.',
      },
      {
        type: 'multi',
        q: 'Which statements about the source follower are true? Select all that apply.',
        choices: ['Its voltage gain is less than 1', 'Its output is inverted', 'Its output impedance is roughly $1/g_m$ in parallel with $R_S$', 'Its input impedance is very high'],
        answer: [0, 2, 3],
        explain: 'Like the emitter follower it is non-inverting with gain below 1. Its output impedance is about $1/g_m$ — hundreds of ohms for a small FET — and its input impedance is set by the gate resistor.',
      },
      {
        type: 'match',
        q: 'Match each FET configuration with its BJT counterpart.',
        pairs: [
          ['Common source', 'Common emitter'],
          ['Common drain (source follower)', 'Common collector (emitter follower)'],
          ['Common gate', 'Common base'],
        ],
        explain: 'Gate ↔ base, drain ↔ collector, source ↔ emitter: the configurations correspond one-to-one.',
      },
      {
        type: 'mcq',
        q: 'Why can an enhancement MOSFET **not** use self-bias (gate at 0 V, resistor in the source)?',
        choices: [
          'Because the gate would draw too much current',
          'Because self-bias makes $V_{GS}$ zero or negative, and an enhancement MOSFET needs $V_{GS}$ above its positive threshold',
          'Because the source resistor would short the drain',
          'Because MOSFETs have no source terminal',
        ],
        answer: 1,
        explain: 'With the gate at 0 V and the source above ground, $V_{GS}$ is negative — the enhancement MOSFET would stay off. It needs a divider or drain-feedback bias to lift the gate above $V_T$.',
      },
      {
        type: 'text',
        q: 'Which type of transistor (BJT or FET) gives the higher input impedance in a simple amplifier stage?',
        answer: ['FET', 'fet', 'a FET', 'MOSFET', 'JFET', 'field-effect transistor'],
        explain: 'The **FET**: its gate draws practically no current, so the stage’s input impedance is set by the gate resistor — easily megohms.',
      },
      { type: 'gen', exercise: 'amp-cs-gain' },
      { type: 'gen', exercise: 'amp-fet-gm' },
    ],
  });
})();
