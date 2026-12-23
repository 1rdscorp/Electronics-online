/* Lesson: Zener, LED and special-purpose diodes (Analog → Semiconductor devices, Stage 2). */
(function () {
  'use strict';
  const K = EL.dev2Kit;
  const SK = EL.semiKit;
  const S = K.svg;
  const F = K.fig;
  const MUTED = 'var(--c-muted)';
  const ACC = 'var(--c-analog)';
  const r2 = (v, d) => v.toFixed(d == null ? 2 : d);

  // The diode family: seven symbols with their names and typical jobs.
  function familySvg(narrow) {
    const items = [
      ['Rectifier', '', 'one-way valve'],
      ['Zener', 'zener', 'voltage reference'],
      ['Schottky', 'schottky', 'fast, low V_{F}'],
      ['LED', 'led', 'light source'],
      ['Photodiode', 'photo', 'light sensor'],
      ['Varactor', 'varactor', 'voltage-tuned C'],
      ['TVS', 'tvs', 'surge clamp'],
    ];
    const cols = narrow ? 3 : 7;
    const cw = narrow ? 118 : 106, ch = 118;
    const rows = Math.ceil(items.length / cols);
    const b = F(cols * cw, rows * ch, 'Schematic symbols of seven kinds of diode: rectifier, Zener, Schottky, LED, photodiode, varactor and TVS, each with its typical use');
    items.forEach(([name, kind, use], i) => {
      const cx = (i % cols) * cw + cw / 2;
      const y0 = Math.floor(i / cols) * ch;
      b.dio(cx - 36, y0 + 48, cx + 36, y0 + 48, { kind, fill: kind === 'led' ? 'var(--c-glow)' : undefined });
      b.text(cx, y0 + 86, name, { sz: 13.5, b: 2 });
      b.text(cx, y0 + 104, use, { sz: 11.5, c: b.C.muted, b: 0 });
    });
    return b.svg();
  }

  // The Zener characteristic: the whole curve, and the breakdown region enlarged with the datasheet values on it.
  // Reverse side from the folder's Zener model (5.1 V at 20 mA, 7 Ω), forward side from the curve tracer's diode.
  function zenerCurveSvg() {
    const b = F(744, 352, 'Left: the current–voltage curve of a 5.1 volt Zener diode: it conducts forward like any diode at about 0.7 volts, passes almost no current in reverse up to 5 volts and then breaks down, the current rising steeply. Right: the breakdown region enlarged, with the knee current of 1 milliamp, the test current of 20 milliamps where the voltage is 5.1 volts, the maximum current of 98 milliamps for a half-watt part, and the slope that gives a Zener impedance of 7 ohms');
    const C = b.C;
    const Z = K.zener(5.1, { rz: 7 });
    const mA = (v) => (v >= 0 ? SK.diodeI(SK.DIODES.zener, v) : -Z.I(-v)) * 1000;
    const vAt = (i) => Z.V0 + Z.a * Math.log(Math.exp((i * Z.rz) / Z.a) - 1); // reverse voltage at reverse current i (A)
    const IZM = Z.Pmax / Z.Vz;
    b.panel(4, 4, 356, 344, 'The whole curve');
    b.panel(368, 4, 372, 344, 'The breakdown region, enlarged');
    // left: the whole characteristic
    const R1 = { x: 30, y: 62, w: 306, h: 232 };
    const X1 = (v) => R1.x + ((v + 7) / 9) * R1.w, Y1 = (i) => R1.y + R1.h - ((i + 110) / 170) * R1.h;
    b.rect(X1(-5.8), Y1(0) - 4, X1(-4.6) - X1(-5.8), Y1(-104) - Y1(0) + 4, { c: C.accent, w: 1.4, dash: '5 4', r: 4, fill: C.accent, fop: 0.07 });
    const P1 = b.axes(R1, { x0: -7, x1: 2, y0: -110, y1: 60, xt: [-4, -2], yt: [-100, -50, 50], xl: 'V, volts', yl: 'I, mA', ylx: 8 });
    b.curve(mA, P1, -7, 2, { n: 500 });
    b.text(P1.X(-1), P1.Y(52), 'forward:', { a: 'r', sz: 12.5 });
    b.text(P1.X(-1), P1.Y(52) + 16, 'like any diode,', { a: 'r', sz: 12, c: C.muted, b: 0 });
    b.text(P1.X(-1), P1.Y(52) + 31, 'about 0.7 V', { a: 'r', sz: 12, c: C.muted, b: 0 });
    b.text(P1.X(-2.5), P1.Y(0) - 10, 'reverse: almost no current', { sz: 12, c: C.muted, b: 0 });
    b.text(P1.X(-4.35), P1.Y(-52), 'breakdown', { a: 'l', sz: 12.5, c: C.analog });
    b.text(P1.X(-4.35), P1.Y(-52) + 16, 'at V_{Z} = 5.1 V:', { a: 'l', sz: 12.5, c: C.analog });
    b.text(P1.X(-4.35), P1.Y(-52) + 34, 'the current can be', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(P1.X(-4.35), P1.Y(-52) + 49, 'anything, the voltage', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(P1.X(-4.35), P1.Y(-52) + 64, 'hardly moves', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(X1(-5.2), R1.y + R1.h + 26, 'enlarged at right', { sz: 12, c: C.accent, b: 0 });
    // right: breakdown region, reverse voltage and current counted positive
    const R2 = { x: 424, y: 62, w: 286, h: 232 };
    const P2 = b.axes(R2, { x0: 4.6, x1: 5.8, y0: 0, y1: 110, xt: [4.8, 5, 5.2, 5.4, 5.6], yt: [20, 40, 60, 80, 100], fx: (v) => v.toFixed(1), xl: 'reverse voltage, V', yl: 'reverse current, mA' });
    b.area([[R2.x, P2.Y(Z.Izk * 1000)], [R2.x + R2.w, P2.Y(Z.Izk * 1000)], [R2.x + R2.w, P2.Y(IZM * 1000)], [R2.x, P2.Y(IZM * 1000)]], { c: C.good, op: 0.08 });
    b.line(R2.x, P2.Y(IZM * 1000), R2.x + R2.w, P2.Y(IZM * 1000), { c: C.bad, w: 1.4, dash: '5 4' });
    b.curve((v) => Z.I(v) * 1000, P2, 4.6, 5.8, { n: 300 });
    // slope triangle between 20 mA and 60 mA
    const va = vAt(0.02), vb = vAt(0.06);
    b.wire([[P2.X(va), P2.Y(20)], [P2.X(va), P2.Y(60)], [P2.X(vb), P2.Y(60)]], { c: C.accent, w: 1.6, dash: '4 3' });
    b.text(P2.X(va) - 7, P2.Y(43), 'ΔI = 40 mA', { a: 'r', sz: 12, c: C.accent });
    b.text(P2.X(vb) - 6, P2.Y(60) - 7, 'ΔV = ' + r2(vb - va) + ' V', { a: 'r', sz: 12, c: C.accent });
    b.text(P2.X(vb) - 6, P2.Y(60) - 24, 'Z_{Z} = ΔV / ΔI = ' + Math.round((vb - va) / 0.04) + ' Ω', { a: 'r', sz: 12.5, c: C.accent });
    b.mark(P2.X(va), P2.Y(20));
    b.text(P2.X(va) + 12, P2.Y(20) + 2, 'V_{Z} = 5.1 V at the test', { a: 'l', sz: 12.5, halo: 1 });
    b.text(P2.X(va) + 12, P2.Y(20) + 18, 'current I_{ZT} = 20 mA', { a: 'l', sz: 12.5, halo: 1 });
    b.ring(P2.X(vAt(Z.Izk)), P2.Y(Z.Izk * 1000));
    b.text(R2.x + 6, P2.Y(0) - 28, 'knee current', { a: 'l', sz: 12, c: C.muted, b: 0, halo: 1 });
    b.text(R2.x + 6, P2.Y(0) - 12, 'I_{ZK} = 1 mA', { a: 'l', sz: 12, halo: 1 });
    b.ring(P2.X(vAt(IZM)), P2.Y(IZM * 1000), { c: C.bad });
    b.text(R2.x + 8, P2.Y(IZM * 1000) - 8, 'I_{ZM} = ' + Math.round(IZM * 1000) + ' mA (0.5 W): the limit', { a: 'l', sz: 12, c: C.bad });
    b.text(R2.x + 8, P2.Y(87), 'working', { a: 'l', sz: 12.5, c: C.good });
    b.text(R2.x + 8, P2.Y(87) + 16, 'range', { a: 'l', sz: 12.5, c: C.good });
    return b.svg();
  }

  // Zener shunt regulator with the three currents.
  function regulatorSvg(narrow) {
    // x positions: source, series resistor ends, Zener, load, output terminals, V_out label, current arrows
    const P = narrow
      ? { xs: 30, r1: 76, r2: 140, xz: 196, xl: 292, xt: 330, xo: 350, is: [148, 180], il: [232, 268], w: 368 }
      : { xs: 40, r1: 110, r2: 190, xz: 260, xl: 380, xt: 430, xo: 452, is: [200, 244], il: [300, 344], w: 480 };
    const { xs, r1, r2, xz, xl, xt, xo } = P;
    let b = '';
    const yT = 44, yB = 176;
    b += S.circ(xs, 110, 18, { fill: 'var(--c-sim-bg)' }) + S.t(xs, 104, '+', { size: 14, color: 'var(--c-pos)' }) + S.t(xs, 124, '−', { size: 14 });
    b += S.t(xs + 26, 115, 'V_{in}', { size: 13, anchor: 'start' });
    b += S.W([[xs, 92], [xs, yT], [r1, yT]]) + S.W([[xs, 128], [xs, yB], [xl, yB]]);
    b += S.res(r1, yT, r2, yT) + S.t((r1 + r2) / 2, yT - 16, 'R_{S}', { size: 13 });
    b += S.W([[r2, yT], [xl, yT]]) + S.dot(xz, yT) + S.dot(xz, yB);
    b += S.diode(xz, yB, xz, yT, { kind: 'zener' });
    b += S.t(xz - 24, 116, 'D_{Z}', { size: 13, anchor: 'end' });
    b += S.res(xl, yT, xl, yB) + S.t(xl + 18, 114, 'R_{L}', { size: 13, anchor: 'start' });
    // currents
    b += S.arrow(P.is[0], yT - 13, P.is[1], yT - 13, { color: ACC, w: 2, head: 7 }) + S.t((P.is[0] + P.is[1]) / 2, yT - 22, 'I_{S}', { size: 13, color: ACC });
    b += S.arrow(xz + 22, 84, xz + 22, 132, { color: ACC, w: 2, head: 7 }) + S.t(xz + 32, 113, 'I_{Z}', { size: 13, color: ACC, anchor: 'start' });
    b += S.arrow(P.il[0], yT - 13, P.il[1], yT - 13, { color: ACC, w: 2, head: 7 }) + S.t((P.il[0] + P.il[1]) / 2, yT - 22, 'I_{L}', { size: 13, color: ACC });
    // output voltage
    b += S.t(xo, yT + 12, '+', { size: 14, color: 'var(--c-pos)' }) + S.t(xo, yB - 2, '−', { size: 14 });
    b += S.L(xo, yT + 22, xo, 96, { color: MUTED, w: 1.4, dash: '3 3' }) + S.L(xo, 128, xo, yB - 16, { color: MUTED, w: 1.4, dash: '3 3' });
    b += S.t(xo, 116, 'V_{out}', { size: 13 });
    b += S.W([[xl, yT], [xt, yT]]) + S.W([[xl, yB], [xt, yB]]) + S.dot(xt, yT, 3.4, 'var(--c-sim-bg)') + S.circ(xt, yT, 3.4, { w: 1.6 }) + S.circ(xt, yB, 3.4, { w: 1.6, fill: 'var(--c-sim-bg)' });
    return S.svg(P.w, 200, b, 'Zener shunt regulator: input source, series resistor R_S, Zener diode across the output and load resistor R_L, with currents I_S, I_Z and I_L marked');
  }

  // The two worst cases of the worked example (12 V ±10 %, 180 Ω, 5.1 V Zener, 0 to 25 mA load), with every current.
  function worstCasesSvg() {
    const b = F(760, 294, 'The regulator of the worked example in its two worst cases. Lowest input, 10.8 volts, with the full 25 milliamp load: 31.7 milliamps flow through the 180 ohm resistor and only 6.7 milliamps are left for the Zener. Highest input, 13.2 volts, with the load removed: all 45 milliamps flow through the Zener, which dissipates 0.23 watts');
    const C = b.C;
    const RS = 180, VZ = 5.1;
    const cell = (ox, title, vin, il, pct) => {
      const is = (vin - VZ) / RS, iz = is - il;
      const mA = (i) => (i * 1000).toFixed(i * 1000 >= 9.95 && Math.abs(i * 1000 - Math.round(i * 1000)) < 0.05 ? 0 : 1) + ' mA';
      b.panel(ox, 4, 372, 286, title);
      const yT = 84, yB = 196, xs = ox + 44, xz = ox + 214, xl = ox + 326;
      b.bat(xs, yT + 34, xs, yB - 34);
      b.wire([[xs, yT + 34], [xs, yT], [ox + 84, yT]]);
      b.text(xs + 14, yT + 46, '+', { sz: 14, c: C.pos });
      b.res(ox + 84, yT, ox + 148, yT);
      b.wire([[ox + 148, yT], [xl, yT]]);
      b.wire([[xs, yB - 34], [xs, yB], [xl, yB]]);
      b.text(ox + 116, yT + 24, '180 Ω', { sz: 12.5 });
      b.text(ox + 116, yT + 40, 'drops ' + r2(vin - VZ, 1) + ' V', { sz: 12, c: C.muted, b: 0 });
      b.dio(xz, yB, xz, yT, { kind: 'zener' });
      b.dot(xz, yT);
      b.dot(xz, yB);
      b.text(xz - 17, 152, '5.1 V', { a: 'r', sz: 12.5, c: C.accent });
      b.text(ox + 22, yB + 22, 'V_{in} = ' + vin + ' V  (12 V ' + pct + ')', { a: 'l', sz: 12.5 });
      // currents
      b.cur(ox + 158, yT - 12, ox + 198, yT - 12);
      b.text(ox + 164, yT - 23, 'I_{S} = ' + mA(is), { sz: 13, c: C.analog });
      b.cur(xz + 18, 118, xz + 18, 164, il ? {} : { w: 3 });
      b.text(xz + 28, 138, 'I_{Z} =', { a: 'l', sz: 13, c: C.analog });
      b.text(xz + 28, 155, mA(iz), { a: 'l', sz: 13, c: C.analog });
      if (il) {
        b.res(xl, yT, xl, yB);
        b.text(xl + 13, 144, 'load', { a: 'l', sz: 12.5 });
        b.cur(ox + 252, yT - 12, ox + 292, yT - 12);
        b.text(ox + 284, yT - 23, 'I_{L} = ' + mA(il), { sz: 13, c: C.analog });
      } else {
        b.term(xl, yT);
        b.term(xl, yB);
        b.text(xl, 137, 'load', { sz: 12.5, c: C.muted, b: 0 });
        b.text(xl, 153, 'removed', { sz: 12.5, c: C.muted, b: 0 });
        b.text(ox + 284, yT - 23, 'I_{L} = 0', { sz: 13, c: C.muted });
      }
      return { is, iz };
    };
    const a = cell(4, 'Lowest input, full load', 10.8, 0.025, '− 10 %');
    b.text(26, 248, 'The Zener gets the least: ' + r2(a.iz * 1000, 1) + ' mA,', { a: 'l', sz: 12.5, c: C.good });
    b.text(26, 266, 'still above the 5 mA minimum, so it regulates.', { a: 'l', sz: 12.5, c: C.good });
    const d = cell(384, 'Highest input, no load', 13.2, 0, '+ 10 %');
    b.text(406, 248, 'The Zener gets it all: P_{Z} = 5.1 V × ' + Math.round(d.iz * 1000) + ' mA = ' + r2(VZ * d.iz) + ' W,', { a: 'l', sz: 12.5, c: C.bad });
    b.text(406, 266, 'and the resistor P_{R} = 8.1 V × ' + Math.round(d.is * 1000) + ' mA = ' + r2((13.2 - VZ) * d.is) + ' W.', { a: 'l', sz: 12.5, c: C.bad });
    return b.svg();
  }

  // LED forward curves by material, from the folder's LED models.
  function ledCurvesSvg() {
    const b = F(470, 318, 'Forward current against forward voltage for a silicon diode and for infrared, red and green LEDs. At 20 milliamps they drop about 0.75, 1.3, 2.0 and 3.0 volts: the larger the band gap, the higher the knee');
    const C = b.C;
    b.panel(4, 4, 462, 310, 'Forward curves: a bigger band gap, a higher knee');
    const R = { x: 62, y: 76, w: 320, h: 184 };
    const P = b.axes(R, { x0: 0, x1: 3.6, y0: 0, y1: 30, xt: [1, 2, 3], yt: [10, 20, 30], xl: 'forward voltage V_{F}, V', yl: '' });
    b.text(R.x - 8, R.y - 28, 'I_{F},', { a: 'r', sz: 12.5 });
    b.text(R.x - 8, R.y - 13, 'mA', { a: 'r', sz: 12.5 });
    b.line(R.x, P.Y(20), R.x + R.w, P.Y(20), { c: C.muted, w: 1.2, dash: '4 4' });
    [['si', 'silicon', C.muted], ['ir', 'infrared', C.ink], ['red', 'red', C.ink], ['green', 'green', C.analog]].forEach(([id, name, col]) => {
      const m = K.LEDS[id];
      const mod = K.ledModel(m);
      const i = (v) => SK.diodeI(mod, v) * 1000;
      b.curve(i, P, 0, 3.6, { c: col, w: id === 'green' ? 2.8 : 2, n: 400 });
      // where the curve leaves the top of the frame
      let lo = 0, hi = 3.6;
      for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (i(mid) < 30) lo = mid; else hi = mid; }
      b.text(P.X(lo), R.y - 22, name, { sz: 12, c: col });
      b.text(P.X(lo), R.y - 7, m.Eg + ' eV', { sz: 11.5, c: C.muted, b: 0 });
      b.ring(P.X(m.VF), P.Y(20), { c: col, r: 3.6 });
      b.text(P.X(m.VF) - 8, P.Y(20) + 16, r2(m.VF, m.VF === 0.75 ? 2 : 1) + ' V', { a: 'r', sz: 12, c: col, halo: 1 });
    });
    b.text(R.x + R.w + 5, P.Y(20) + 4, 'at 20 mA', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(R.x + R.w + 5, R.y - 7, '= E_{g}', { a: 'l', sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  // The series circuit of the worked example: as given (R to be found), or solved (220 Ω, the three drops, the current).
  function ledCircuitSvg(solved) {
    const b = F(430, 250, solved
      ? 'The solved circuit: a 9 volt battery, a 220 ohm resistor and two green LEDs in series. Each LED drops 3.0 volts, the resistor the remaining 3.0 volts, and 13.6 milliamps flow'
      : 'The circuit of the example: a 9 volt battery, a series resistor R of unknown value and two green LEDs in series, each dropping 3.0 volts, to run at about 15 milliamps');
    const C = b.C;
    const xs = 96, xr = 300, yT = 52, yB = 214;
    b.bat(xs, 110, xs, 156);
    b.text(xs + 15, 107, '+', { sz: 14, c: C.pos });
    b.text(xs - 21, 138, '9 V', { a: 'r', sz: 13 });
    b.wire([[xs, 110], [xs, yT], [156, yT]]);
    b.res(156, yT, 236, yT);
    b.wire([[236, yT], [xr, yT], [xr, 68]]);
    b.dio(xr, 68, xr, 130, { kind: 'led', fill: 'var(--c-glow)', side: -1 });
    b.dio(xr, 130, xr, 196, { kind: 'led', fill: 'var(--c-glow)', side: -1 });
    b.wire([[xr, 196], [xr, yB], [xs, yB], [xs, 156]]);
    b.text(196, yT - 14, solved ? '220 Ω' : 'R = ?', { sz: 13, c: solved ? C.ink : C.accent });
    if (solved) b.text(196, yT + 26, 'drops 3.0 V', { sz: 13, c: C.accent });
    b.text(xr - 17, 104, '3.0 V', { a: 'r', sz: 13, c: C.accent });
    b.text(xr - 17, 168, '3.0 V', { a: 'r', sz: 13, c: C.accent });
    b.cur(110, yT - 12, 144, yT - 12);
    if (solved) {
      b.text(176, 128, 'I = 3.0 V / 220 Ω', { sz: 12.5, c: C.analog });
      b.text(176, 146, '= 13.6 mA', { sz: 12.5, c: C.analog });
      b.text(198, 240, '3.0 V + 3.0 V + 3.0 V = 9 V', { sz: 12.5, c: C.muted, b: 0 });
    } else {
      b.text(176, 136, 'about 15 mA', { sz: 12.5, c: C.analog });
      b.text(198, 240, 'two green LEDs, V_{F} = 3.0 V each', { sz: 12.5, c: C.muted, b: 0 });
    }
    return b.svg();
  }

  // A photodiode in its usual circuit, and its curves in the dark and in the light (Shockley equation minus the photocurrent).
  function photoSvg() {
    const b = F(744, 316, 'Left: a photodiode reverse-biased from 5 volts, cathode to the positive side, in series with a resistor; the photocurrent through the resistor gives the output voltage. Right: current against voltage in the dark, in light and in twice the light. In reverse bias the curves are level lines at 0, minus 20 and minus 40 microamps, a current proportional to the light. With no bias the lit diode makes its own voltage of about 0.3 volts: a solar cell');
    const C = b.C;
    b.panel(4, 4, 262, 308, 'The usual circuit');
    b.panel(274, 4, 466, 308, 'More light, more reverse current');
    // circuit: +5 V, photodiode (cathode up), node, resistor, ground
    const x = 112;
    b.rail(x, 60, '+5 V', { dx: 34 });
    b.dio(x, 150, x, 64, { kind: 'photo', side: -1 });
    b.wire([[x, 150], [x, 176]]);
    b.dot(x, 176);
    b.res(x, 176, x, 236, { len: 40 });
    b.gnd(x, 236);
    b.wire([[x, 176], [196, 176]]);
    b.term(200, 176);
    b.text(210, 172, 'V_{out}', { a: 'l', sz: 13, c: C.accent });
    b.text(210, 189, '= I × R', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(x + 16, 211, 'R', { a: 'l', sz: 13 });
    b.cur(x + 30, 92, x + 30, 132);
    b.text(x + 40, 109, 'I, set by', { a: 'l', sz: 12.5, c: C.analog });
    b.text(x + 40, 125, 'the light', { a: 'l', sz: 12.5, c: C.analog });
    b.text(62, 92, 'light', { sz: 12.5, c: C.warn });
    b.lines(22, 280, ['Reverse-biased: cathode to +.', 'In the dark only leakage flows.'], { a: 'l', sz: 12, c: C.muted, b: 0, lh: 16 });
    // curves, in microamps
    const Is = 1e-4, nVt = SK.VT; // µA
    const cur = (iph) => (v) => Is * (Math.exp(Math.min(v / nVt, 60)) - 1) - iph;
    const voc = (iph) => nVt * Math.log(iph / Is + 1);
    const R = { x: 316, y: 62, w: 392, h: 198 };
    const X = (v) => R.x + ((v + 4) / 4.6) * R.w, Y = (i) => R.y + R.h - ((i + 50) / 80) * R.h;
    b.area([[X(-4), Y(0)], [X(0), Y(0)], [X(0), Y(-50)], [X(-4), Y(-50)]], { c: C.accent, op: 0.08 });
    b.area([[X(0), Y(0)], [X(0.6), Y(0)], [X(0.6), Y(-50)], [X(0), Y(-50)]], { c: C.good, op: 0.1 });
    const P = b.axes(R, { x0: -4, x1: 0.6, y0: -50, y1: 30, xt: [-4, -3, -2, -1], yt: [20], fx: (v) => v + ' V', yl: 'I, µA', ylx: 8 });
    [[0, 'dark', C.muted], [20, 'light', C.ink], [40, 'twice the light', C.analog]].forEach(([iph, name, col]) => {
      b.curve(cur(iph), P, -4, 0.6, { c: col, w: iph === 40 ? 2.8 : 2.2, n: 500 });
      b.text(X(-3.9), Y(-iph) - 7, name + (iph ? ': −' + iph + ' µA' : ' (a few nA of leakage)'), { a: 'l', sz: 12.5, c: col, halo: 1 });
    });
    b.text(X(-2), Y(-50) - 8, 'PHOTODIODE: reverse-biased', { sz: 12, c: C.accent });
    b.text(X(0.3), Y(-50) + 34, 'SOLAR CELL:', { sz: 12, c: C.good });
    b.text(X(0.3), Y(-50) + 49, 'no bias, makes ' + r2(voc(40), 1) + ' V', { sz: 12, c: C.good, b: 0 });
    b.arrow(X(0.3), Y(-50) + 20, X(0.3), Y(-50) + 4, { c: C.good, w: 1.6, head: 6 });
    return b.svg();
  }

  // Forward curves of a Schottky and a silicon rectifier (Shockley equation with series resistance), up to 1 A.
  function schottkySvg() {
    const b = F(700, 300, 'Forward current against forward voltage for a Schottky rectifier and a silicon PN rectifier. The Schottky diode starts to conduct at about 0.2 volts and drops 0.41 volts at 1 ampere; the silicon diode starts at about 0.6 volts and drops 0.95 volts at 1 ampere, so it wastes more than twice the power');
    const C = b.C;
    const VT = SK.VT;
    const dev = { sch: { Is: 3e-6, n: 1.05, rs: 0.06 }, si: { Is: 1e-9, n: 1.7, rs: 0.04 } };
    const vf = (d, i) => d.n * VT * Math.log(i / d.Is + 1) + i * d.rs; // V at current i (A)
    const iAt = (d) => (v) => {
      let lo = 0, hi = 3;
      for (let k = 0; k < 50; k++) { const mid = (lo + hi) / 2; if (vf(d, mid) < v) lo = mid; else hi = mid; }
      return lo;
    };
    const R = { x: 60, y: 44, w: 360, h: 196 };
    const P = b.axes(R, { x0: 0, x1: 1.2, y0: 0, y1: 1.2, xt: [0.2, 0.4, 0.6, 0.8, 1], yt: [0.5, 1], fx: (v) => v.toFixed(1), fy: (v) => v.toFixed(1), xl: 'forward voltage V_{F}, V', yl: 'I_{F}, A' });
    b.line(R.x, P.Y(1), R.x + R.w, P.Y(1), { c: C.muted, w: 1.2, dash: '4 4' });
    b.curve(iAt(dev.si), P, 0, 1.2, { c: C.ink, w: 2.2, n: 400 });
    b.curve(iAt(dev.sch), P, 0, 1.2, { c: C.analog, w: 2.8, n: 400 });
    const vs = vf(dev.sch, 1), vp = vf(dev.si, 1);
    [[vs, C.analog], [vp, C.ink]].forEach(([v, col]) => {
      b.line(P.X(v), P.Y(1), P.X(v), P.Y(0), { c: col, w: 1.2, dash: '3 4' });
      b.ring(P.X(v), P.Y(1), { c: col });
    });
    b.text(P.X(0.27), P.Y(0.55), 'Schottky', { a: 'r', sz: 13, c: C.analog });
    b.text(P.X(vp) + 12, P.Y(0.55), 'silicon PN', { a: 'l', sz: 13 });
    // what it costs at 1 A
    b.text(452, 62, 'At 1 A the diode itself wastes', { a: 'l', sz: 13 });
    b.text(452, 80, 'P = V_{F} × I_{F}:', { a: 'l', sz: 12.5, c: C.muted, b: 0 });
    const bar = (y, name, v, col) => {
      b.rect(452, y, v * 170, 22, { fill: col, c: 'none', w: 0, r: 3, fop: 0.85 });
      b.text(452 + v * 170 + 8, y + 16, r2(v) + ' W', { a: 'l', sz: 13, c: col });
      b.text(452, y - 7, name + ': ' + r2(v) + ' V × 1 A', { a: 'l', sz: 12.5, c: col });
    };
    bar(122, 'Schottky', vs, C.analog);
    bar(184, 'silicon PN', vp, C.ink);
    b.lines(452, 244, ['The Schottky also turns off in', 'nanoseconds: it stores no charge.'], { a: 'l', sz: 12.5, c: C.muted, b: 0, lh: 17 });
    return b.svg();
  }

  // A varactor: the depletion region as the gap of a capacitor, and C against reverse voltage (abrupt junction).
  function varactorSvg() {
    const C0 = 33, PHI = 0.7; // pF at zero bias, built-in potential in volts
    const cap = (v) => C0 / Math.sqrt(1 + v / PHI);
    const fres = (v) => 1 / (2 * Math.PI * Math.sqrt(1e-6 * cap(v) * 1e-12)) / 1e6; // MHz with 1 µH
    const b = F(744, 318, 'Left: the same junction at 1 volt and at 25 volts of reverse bias. The depletion region between the P and N sides is the gap of a capacitor; at 25 volts it is about four times as wide, so the capacitance is about four times smaller. Right: capacitance against reverse voltage, falling from ' + Math.round(cap(1)) + ' picofarads at 1 volt to ' + r2(cap(25), 1) + ' picofarads at 25 volts');
    const C = b.C;
    b.panel(4, 4, 318, 310, 'The depletion region is the gap');
    b.panel(330, 4, 410, 310, 'Capacitance against reverse voltage');
    const junction = (y, v) => {
      const wd = 14 * Math.sqrt(1 + v / PHI) / Math.sqrt(1 + 1 / PHI); // gap width, 14 px at 1 V
      const cx = 163, x0 = 44, x1 = 282, hgt = 62;
      b.rect(x0, y, cx - wd / 2 - x0, hgt, { fill: C.ptype, c: C.ink, w: 1.2 });
      b.rect(cx + wd / 2, y, x1 - cx - wd / 2, hgt, { fill: C.ntype, c: C.ink, w: 1.2 });
      b.rect(cx - wd / 2, y, wd, hgt, { fill: C.bg, c: C.field, w: 1.4, dash: '4 3' });
      b.text(x0 + 30, y + hgt / 2 + 5, 'P', { sz: 14, c: C.hole, b: 2 });
      b.text(x1 - 30, y + hgt / 2 + 5, 'N', { sz: 14, c: C.electron, b: 2 });
      b.line(x0 - 22, y + hgt / 2, x0, y + hgt / 2);
      b.line(x1, y + hgt / 2, x1 + 22, y + hgt / 2);
      b.text(x0 - 14, y + hgt / 2 - 8, '−', { sz: 15, c: C.neg });
      b.text(x1 + 14, y + hgt / 2 - 8, '+', { sz: 14, c: C.pos });
      b.arrow(cx - wd / 2 - 16, y + hgt + 12, cx - wd / 2, y + hgt + 12, { c: C.field, w: 1.6, head: 6 });
      b.arrow(cx + wd / 2 + 16, y + hgt + 12, cx + wd / 2, y + hgt + 12, { c: C.field, w: 1.6, head: 6 });
      b.text(cx, y - 9, 'V_{R} = ' + v + ' V:  C = ' + (cap(v) >= 10 ? Math.round(cap(v)) : r2(cap(v), 1)) + ' pF', { sz: 13 });
      b.text(cx + wd / 2 + 22, y + hgt + 17, v === 1 ? 'thin gap: large C' : 'wide gap: small C', { a: 'l', sz: 12, c: C.field });
    };
    junction(72, 1);
    junction(194, 25);
    b.text(163, 296, 'no free carriers in the gap: an insulator', { sz: 12, c: C.muted, b: 0 });
    const R = { x: 384, y: 62, w: 320, h: 196 };
    const P = b.axes(R, { x0: 0, x1: 30, y0: 0, y1: 36, xt: [5, 10, 15, 20, 25, 30], yt: [10, 20, 30], xl: 'reverse voltage V_{R}, V', yl: 'C, pF' });
    b.curve(cap, P, 0, 30, { n: 300 });
    [1, 25].forEach((v) => {
      const lab = { a: v === 1 ? 'l' : 'm', halo: 1 };
      b.mark(P.X(v), P.Y(cap(v)));
      b.text(P.X(v) + (v === 1 ? 22 : 0), P.Y(cap(v)) - 26, v + ' V: ' + (cap(v) >= 10 ? Math.round(cap(v)) : r2(cap(v), 1)) + ' pF', Object.assign({ sz: 12.5 }, lab));
      b.text(P.X(v) + (v === 1 ? 22 : 0), P.Y(cap(v)) - 10, 'tunes 1 µH to ' + Math.round(fres(v)) + ' MHz', Object.assign({ sz: 12, c: C.muted, b: 0 }, lab));
    });
    b.text(P.X(11), P.Y(31), 'C = C_{0} / √(1 + V_{R} / 0.7 V)', { a: 'l', sz: 12.5, c: C.analog });
    return b.svg();
  }

  // Laser diode: light output against current with its threshold. TVS diode: a surge clamped (source 2 Ω, TVS 16.7 V + 0.25 Ω).
  function laserTvsSvg() {
    const b = F(744, 318, 'Left: light output of a laser diode against its current. Below the threshold current of 25 milliamps it glows weakly like an LED; above it the output rises steeply, reaching 5 milliwatts at about 41 milliamps. Right: a 60 volt surge on a 12 volt line. Without protection the full spike reaches the circuit; with a TVS diode across the line the voltage is clamped at about 22 volts');
    const C = b.C;
    b.panel(4, 4, 330, 310, 'Laser diode: nothing much, then a beam');
    b.panel(342, 4, 398, 310, 'TVS diode: the surge is clamped');
    // laser: spontaneous emission below threshold, stimulated above (smooth knee)
    const ITH = 25, d = 1.2;
    const pw = (i) => 0.004 * i + 0.3 * d * Math.log(1 + Math.exp((i - ITH) / d));
    const R = { x: 58, y: 62, w: 250, h: 196 };
    const P = b.axes(R, { x0: 0, x1: 50, y0: 0, y1: 7, xt: [10, 20, 30, 40, 50], yt: [2, 4, 6], xl: 'current, mA', yl: 'light, mW' });
    b.area([[P.X(ITH), R.y], [R.x + R.w, R.y], [R.x + R.w, P.Y(0)], [P.X(ITH), P.Y(0)]], { c: C.analog, op: 0.07 });
    b.line(P.X(ITH), R.y, P.X(ITH), P.Y(0), { c: C.muted, w: 1.4, dash: '5 4' });
    b.curve(pw, P, 0, 50, { n: 300 });
    b.text(P.X(ITH) - 7, R.y + 16, 'threshold', { a: 'r', sz: 12.5 });
    b.text(P.X(ITH) - 7, R.y + 32, '25 mA', { a: 'r', sz: 12.5 });
    b.text(P.X(12), P.Y(0) - 12, 'LED-like glow', { sz: 12, c: C.muted, b: 0 });
    b.text(P.X(37), P.Y(1.3), 'laser light', { a: 'l', sz: 12.5, c: C.analog });
    let i5 = ITH;
    while (pw(i5) < 5) i5 += 0.05;
    b.mark(P.X(i5), P.Y(5));
    b.text(P.X(i5) - 16, P.Y(5) - 4, '5 mW', { a: 'r', sz: 12.5, halo: 1 });
    b.text(P.X(i5) - 16, P.Y(5) + 12, 'at ' + Math.round(i5) + ' mA', { a: 'r', sz: 12, c: C.muted, b: 0, halo: 1 });
    // TVS: circuit strip
    const y0 = 62, xa = 372, xn = 530, xb = 600;
    b.term(xa, y0);
    b.wire([[xa + 5, y0], [404, y0]]);
    b.res(404, y0, 460, y0, { len: 40 });
    b.wire([[460, y0], [xb, y0]]);
    b.dot(xn, y0);
    b.dio(xn, y0 + 2, xn, y0 + 56, { kind: 'tvs' });
    b.gnd(xn, y0 + 54);
    b.rect(xb, y0 - 17, 112, 34, { fill: C.panel, c: C.ink, w: 1.6, r: 6 });
    b.text(xb + 56, y0 + 5, 'the circuit', { sz: 12.5 });
    b.text(xa - 4, y0 - 12, '12 V line', { a: 'l', sz: 12.5 });
    b.text(xn - 20, y0 + 36, 'TVS', { a: 'r', sz: 12.5, c: C.analog });
    b.text(432, y0 + 27, 'line resistance', { sz: 12, c: C.muted, b: 0 });
    // waveform: 8/20 µs style surge
    const VL = 12, VBR = 16.7, RS = 2, RD = 0.25;
    const sh = (t) => (t <= 0 ? 0 : Math.exp(-t / 22) - Math.exp(-t / 5));
    let pk = 0;
    for (let t = 0; t < 60; t += 0.1) pk = Math.max(pk, sh(t));
    const vin = (t) => VL + (48 * sh(t - 10)) / pk;
    const vout = (t) => { const v = vin(t); return v > VBR ? (v * RD + VBR * RS) / (RS + RD) : v; };
    const R2 = { x: 392, y: 150, w: 316, h: 112 };
    const P2 = b.axes(R2, { x0: 0, x1: 100, y0: 0, y1: 70, xt: [20, 40, 60, 80, 100], yt: [20, 40, 60], xl: 'time, µs', yl: 'V' });
    b.curve(vin, P2, 0, 100, { c: C.muted, w: 1.8, dash: '6 4', n: 400 });
    b.curve(vout, P2, 0, 100, { n: 400 });
    let vmax = 0;
    for (let t = 0; t < 100; t += 0.1) vmax = Math.max(vmax, vout(t));
    b.text(P2.X(28), P2.Y(54), 'without the TVS: 60 V', { a: 'l', sz: 12.5, c: C.muted, halo: 1 });
    b.text(P2.X(30), P2.Y(5), 'with the TVS: clamped at ' + Math.round(vmax) + ' V', { a: 'l', sz: 12.5, c: C.analog, halo: 1 });
    return b.svg();
  }

  // Optocoupler: LED and phototransistor in one package, separated by an insulating gap.
  function optoSvg() {
    const b = F(520, 240, 'Optocoupler: an LED on the input side shines across an insulating gap onto a phototransistor on the output side');
    const C = b.C;
    b.rect(146, 28, 228, 172, { r: 10, c: C.line, w: 2, fill: C.panel });
    b.line(260, 36, 260, 192, { c: C.warn, w: 2, dash: '6 5' });
    b.text(260, 222, 'isolation barrier: no electrical connection', { sz: 12.5, c: C.warn });
    // LED (anode at the top)
    b.dio(196, 70, 196, 158, { fill: 'var(--c-glow)' });
    b.text(182, 119, 'LED', { a: 'r', sz: 12.5 });
    b.wire([[196, 70], [196, 54], [112, 54]]);
    b.wire([[196, 158], [196, 174], [112, 174]]);
    b.term(108, 54);
    b.term(108, 174);
    b.text(96, 59, '1', { a: 'r', sz: 13 });
    b.text(96, 179, '2', { a: 'r', sz: 13 });
    [96, 114, 132].forEach((y) => b.arrow(218, y, 284, y, { c: C.warn, w: 1.8, head: 7 }));
    // phototransistor
    const q = b.bjt(322, 114, { s: 24, lead: 0 });
    b.wire([q.c, [q.c[0], 54], [408, 54]]);
    b.wire([q.e, [q.e[0], 174], [408, 174]]);
    b.term(412, 54);
    b.term(412, 174);
    b.text(424, 59, '5  collector', { a: 'l', sz: 13 });
    b.text(424, 179, '4  emitter', { a: 'l', sz: 13 });
    b.text(326, 192, 'phototransistor', { sz: 12.5 });
    b.text(54, 110, 'input', { sz: 13 });
    b.text(54, 127, '(logic side)', { sz: 12, c: C.muted, b: 0 });
    b.text(466, 110, 'output', { sz: 13 });
    b.text(466, 127, '(other circuit)', { sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  EL.lesson({
    id: 'special-diodes',
    subcategory: 'semiconductors',
    title: 'Zener, LED and special-purpose diodes',
    summary: 'The same PN junction, tuned for a different job: holding a voltage steady, making or sensing light, switching fast, acting as a variable capacitor or soaking up a surge.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Design a Zener shunt regulator: choose the series resistor and check the Zener power for the worst case',
      'Calculate line and load regulation and explain why a Zener regulator stops working at high load current',
      'Explain why an LED emits light and how its color and forward voltage depend on the material, and size its series resistor',
      'Describe photodiodes, optocouplers, Schottky diodes, varactors, laser diodes and TVS diodes and pick the right one for a job',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 16, section 16-6 Special-Purpose Diodes (Zener, varactor, LED, photodiode) and section 16-5 Power Supplies (line and load regulation)' },
      { book: 'grob', where: 'Chapter 27, section 27-7 Special Diodes (Zener diodes and LEDs)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.2 Diodes, including 4.2.6 Zener diodes and 4.2.8 varactor diodes; 4.5 Transient Voltage Suppressors); Chapter 5, Optoelectronics (5.3 light-emitting diodes, 5.5 photodiodes, 5.9 optoisolators)' },
    ],
    tags: ['Zener', 'LED', 'photodiode', 'optocoupler', 'Schottky', 'varactor', 'TVS', 'regulator'],
    blocks: [
      { type: 'text', md:
        'In [the diode lesson](#lesson-pn-junction-diode) you met the ordinary rectifier diode: a one-way valve for current. But a PN junction can do much more than block. Push it into reverse breakdown and it holds its voltage almost constant. Choose a different semiconductor and the energy released when electrons and holes meet comes out as light. Shine light on it and it makes a current. Make the junction from metal and silicon and it switches faster. Even the [[depletion region]] is useful: it behaves like a capacitor whose size you can set with a voltage.\n\n' +
        'Each of these is a **special-purpose diode**: the same idea, tuned for one job. This lesson goes through the family, starting with the two you will meet most often, the [[Zener diode]] and the [[light-emitting diode|LED]].' },
      { type: 'figure', svg: familySvg(false), svgNarrow: familySvg(true), caption: 'The diode family. The triangle always points the way conventional current flows when the diode is forward-biased; the extra marks on the bar (or the arrows) tell you which special job it does.' },

      { type: 'text', md:
        '## Zener diodes: a junction built to break down\n\n' +
        'Every diode breaks down if the reverse voltage is high enough: the reverse current suddenly rises and the voltage stops climbing. In a rectifier that is a failure. A Zener diode is made with heavy doping so that breakdown happens at a low, accurately known voltage — the [[Zener voltage]] $V_Z$, anywhere from about 2.4 V to 200 V — and it is designed to work there all day without harm, as long as you keep within its [[power rating]].\n\n' +
        'Look at the reverse part of its I–V curve: once past the knee, the current can change from a few milliamps to tens of milliamps while the voltage changes by only a few tenths of a volt. That nearly vertical line is what makes the Zener a **voltage reference**. Its slope gives the **Zener impedance** $Z_Z = \\Delta V_Z / \\Delta I_Z$, typically a few ohms to a few tens of ohms.' },
      { type: 'sim', id: 'diode-iv-tracer', params: { type: 'zener', Vs: -8, R: 470 }, caption: 'The curve tracer from the diode lesson set to the 5.1 V Zener. Sweep the supply negative: in reverse the current stays tiny until about −5 V, then rises steeply while the voltage hardly moves.' },
      { type: 'table', head: ['Datasheet value', 'Symbol', 'Meaning'], rows: [
        ['Zener voltage', '$V_Z$', 'Breakdown voltage, measured at the test current $I_{ZT}$ (for example 5.1 V at 20 mA, tolerance ±5 %)'],
        ['Knee current', '$I_{ZK}$', 'Minimum reverse current for the diode to stay in regulation (often about 1 mA). Below it the voltage falls away.'],
        ['Maximum current', '$I_{ZM}$', 'Largest safe current, set by the power rating: $I_{ZM} = P_{Z(max)} / V_Z$'],
        ['Zener impedance', '$Z_Z$', 'Small-signal slope of the breakdown region; the smaller, the stiffer the voltage'],
        ['Power rating', '$P_{Z(max)}$', 'Common ratings are 0.5 W, 1 W and 5 W (derated at high temperature)'],
      ], caption: 'Zener diode ratings you will see on a datasheet.' },
      { type: 'figure', svg: zenerCurveSvg(), caption: 'Where the datasheet values sit on the curve of a 5.1 V, 0.5 W Zener. Between the knee current and the maximum current the voltage changes by only a few tenths of a volt; the slope of that line is the Zener impedance.' },
      { type: 'reveal', title: 'Dig deeper: two ways to break down', md:
        'Below about 5 V the junction is so heavily doped that the depletion region is extremely thin and the electric field across it is enormous. Electrons can **tunnel** straight through from the valence band of the P side to the conduction band of the N side: the true *Zener effect*. Its breakdown voltage falls slightly as the diode warms up.\n\n' +
        'Above about 6 V the depletion region is wider and breakdown is by **avalanche**: carriers accelerated by the field knock more electrons free, which knock out more, and so on. Avalanche voltage rises with temperature.\n\n' +
        'Between 5 and 6 V the two effects are both present and their temperature changes nearly cancel, which is why 5.1 V to 6.2 V parts are the most stable. Both kinds are called “Zener diodes” in practice.' },

      { type: 'text', md:
        '## The Zener shunt regulator\n\n' +
        'The simplest voltage regulator is a resistor and a Zener. The resistor $R_S$ sits in series with the input; the Zener sits across the output, reverse-biased (cathode to +). Whatever the input does, the Zener sets the output to about $V_Z$, and $R_S$ drops the rest.\n\n' +
        'The trick is to think of the **current through $R_S$** as fixed by the input: it is $(V_{in} - V_Z)/R_S$. That current splits between the Zener and the load. If the load takes more, the Zener takes less; if the load is removed, the Zener takes all of it. As long as the Zener always gets at least its knee current, the output hardly moves.' },
      { type: 'figure', svg: regulatorSvg(), svgNarrow: regulatorSvg(true), caption: 'A Zener shunt regulator. The current through $R_S$ splits: $I_S = I_Z + I_L$. The Zener absorbs whatever the load does not use.' },
      { type: 'formula', tex: 'I_S = \\frac{V_{in} - V_Z}{R_S} \\qquad I_L = \\frac{V_Z}{R_L} \\qquad I_Z = I_S - I_L', caption: 'Currents in a working Zener regulator', where: [['I_S', 'current through the series resistor (A)'], ['V_{in}', 'unregulated input voltage (V)'], ['V_Z', 'Zener voltage = output voltage (V)'], ['R_S', 'series resistor (Ω)'], ['I_L', 'load current (A)'], ['I_Z', 'Zener current (A)']] },
      { type: 'sim', id: 'zener-regulator', caption: 'A Zener regulator on the bench. Change the input voltage and the load and watch where the current through $R_S$ goes. Make the load resistance small enough and the Zener current falls below its knee: the output collapses (“dropout”). Remove the load at high input and the Zener runs hot.' },
      { type: 'text', md:
        '### Designing one: two worst cases\n\n' +
        'Every Zener regulator design checks two opposite extremes:\n\n' +
        '1. **Lowest input, heaviest load** — the Zener gets the *least* current. $R_S$ must be small enough that even then the Zener still gets its minimum current $I_{Z(min)}$ (a little above $I_{ZK}$).\n' +
        '2. **Highest input, no load** — the Zener gets the *most* current, all of $I_S$. Its power $P_Z = V_Z I_Z$ must stay inside the rating.' },
      { type: 'formula', tex: 'R_{S(max)} = \\frac{V_{in(min)} - V_Z}{I_{L(max)} + I_{Z(min)}} \\qquad P_{Z(max)} = V_Z \\cdot \\frac{V_{in(max)} - V_Z}{R_S}', caption: 'The two design checks (second one with the load removed)', where: [['R_{S(max)}', 'largest series resistor that keeps the Zener in regulation (Ω); pick the next lower standard value'], ['V_{in(min)}, V_{in(max)}', 'lowest and highest input voltage (V)'], ['I_{L(max)}', 'largest load current (A)'], ['I_{Z(min)}', 'minimum Zener current, a little above the knee current (A)'], ['P_{Z(max)}', 'worst-case Zener dissipation (W)']] },
      { type: 'example', title: 'Design a 5.1 V regulator', problem: 'A 12 V supply that can vary ±10 % must give a steady 5.1 V to a circuit that draws anything from 0 to 25 mA. Use a 5.1 V Zener and allow at least 5 mA of Zener current. Choose $R_S$ and check the Zener and resistor power.', steps: [
        'Input range: $V_{in(min)} = 10.8$ V and $V_{in(max)} = 13.2$ V.',
        'Worst case 1 (low input, full load): $R_{S(max)} = \\frac{10.8 - 5.1}{25\\text{ mA} + 5\\text{ mA}} = \\frac{5.7\\text{ V}}{30\\text{ mA}} = 190\\ \\Omega$. Pick the next lower E12 value: **180 Ω**.',
        'Worst case 2 (high input, no load): $I_S = \\frac{13.2 - 5.1}{180} = 45$ mA, and all of it flows in the Zener.',
        'Zener power: $P_Z = 5.1 \\times 0.045 = 0.23$ W. A 0.5 W Zener has a comfortable margin; a 0.25 W part would be too close.',
        'Resistor power at high input: $P_R = (13.2 - 5.1)^2 / 180 = 0.36$ W, so use a 0.5 W (or 1 W) resistor, not a 0.25 W one.',
      ], answer: '$R_S$ = 180 Ω (0.5 W), 0.5 W Zener; worst-case Zener dissipation 0.23 W.',
        solved: { svg: worstCasesSvg(), caption: 'The two worst cases with $R_S$ = 180 Ω. On the left the Zener is closest to dropping out of regulation; on the right it is closest to overheating. A design must pass both.' } },
      { type: 'callout', kind: 'warning', title: 'The Zener runs hottest with no load', md: 'It is tempting to check the Zener only under normal load. But unplug the load and the Zener has to swallow the whole of $I_S$. That — at the highest input voltage — is the case that burns Zeners out.' },
      { type: 'check', question: { type: 'numeric', q: 'A 9.1 V Zener is fed from 15 V through 470 Ω and drives a 1 kΩ load. What is the Zener current?', answer: 3.45, unit: 'mA', tolerance: 0.03, calc: [{ expr: '(15-9.1)/470', label: '$I_S$', store: 'A' }, { expr: '9.1/1e3', label: '$I_L$' }, { expr: 'A-Ans', label: '$I_Z = I_S - I_L$' }], hint: 'Find $I_S$ from the voltage across $R_S$, then subtract the load current.', explain: '$I_S = (15 - 9.1)/470 = 12.55$ mA and $I_L = 9.1/1000 = 9.10$ mA, so $I_Z = 12.55 - 9.10 = 3.45$ mA — enough to stay above a typical 1 mA knee.' } },

      { type: 'text', md:
        '### How good is the regulation?\n\n' +
        'A real Zener has a little impedance, so the output does move slightly. Two numbers describe it:\n\n' +
        '* [[Line regulation]]: how much the output changes when the *input* changes.\n' +
        '* [[Load regulation]]: how much the output drops between no load and full load.' },
      { type: 'formula', tex: '\\text{line regulation} = \\frac{\\Delta V_{out}}{\\Delta V_{in}} \\times 100\\% \\qquad \\text{load regulation} = \\frac{V_{NL} - V_{FL}}{V_{FL}} \\times 100\\%', caption: 'Smaller is better for both', where: [['\\Delta V_{out}', 'change in output voltage (V)'], ['\\Delta V_{in}', 'change in input voltage that caused it (V)'], ['V_{NL}', 'output with no load (V)'], ['V_{FL}', 'output at full load (V)']] },
      { type: 'text', md:
        'For a quick estimate, the Zener and $R_S$ form a voltage divider for *changes*: $\\Delta V_{out} \\approx \\Delta V_{in} \\cdot Z_Z/(R_S + Z_Z)$. With $Z_Z = 7\\ \\Omega$ and $R_S = 220\\ \\Omega$, a 1 V change at the input moves the output only about 31 mV: a line regulation of about 3 %. Integrated regulator chips do much better, but the Zener circuit is cheap, simple and still used for references and low-current rails.' },
      { type: 'callout', kind: 'tip', title: 'Maximum load current', md: 'The Zener regulator can never deliver more than $I_S - I_{Z(min)}$ to the load. With 12 V in, 220 Ω and a 5.1 V Zener that is about $31 - 1 = 30$ mA. Ask for more and the output falls — try it in the bench sim by lowering $R_L$.' },

      { type: 'text', md:
        '## LEDs: recombination that makes light\n\n' +
        'In any forward-biased diode, electrons cross the junction and fall into holes: [[recombination]]. Each fall releases a fixed parcel of energy equal to the [[band gap]] $E_g$ of the material. In silicon the energy is shared out as vibrations of the crystal — heat. In *direct band gap* materials such as gallium arsenide, aluminum gallium indium phosphide and indium gallium nitride it comes out as a **photon** of light.\n\n' +
        'The color depends on the parcel size: a bigger band gap gives a more energetic photon, which means a shorter wavelength (toward blue). And because an electron has to be pushed up to that energy before it can fall, the [[knee voltage|forward voltage]] of an LED is roughly its band gap in volts: red LEDs drop about 2 V, blue and white ones about 3 V or more.' },
      { type: 'sim', id: 'led-inside', caption: 'Inside an LED. Electrons and holes are injected into the thin active layer where they recombine. Pick a material: in silicon the energy turns into heat; in the LED materials each recombination releases a photon whose color matches the band gap. Watch the forward voltage change with the material.' },
      { type: 'formula', tex: '\\lambda \\approx \\frac{1240}{E_g} \\qquad R = \\frac{V_S - n V_F}{I_F}', caption: 'Wavelength from band gap, and the series resistor for a string of n identical LEDs', where: [['\\lambda', 'wavelength of the light (nm)'], ['E_g', 'band gap of the LED material (eV)'], ['R', 'series resistor (Ω)'], ['V_S', 'supply voltage (V)'], ['n', 'number of LEDs in series'], ['V_F', 'forward voltage of one LED (V)'], ['I_F', 'chosen forward current (A)']] },
      { type: 'table', head: ['Color', 'Typical material', 'Wavelength', 'Typical $V_F$ at 20 mA'], rows: [
        ['Infrared', 'GaAs', '850–940 nm', '1.2–1.5 V'],
        ['Red', 'AlGaInP', '620–660 nm', '1.8–2.2 V'],
        ['Amber / yellow', 'AlGaInP', '585–600 nm', '2.0–2.2 V'],
        ['Green (bright)', 'InGaN', '515–530 nm', '2.8–3.4 V'],
        ['Blue', 'InGaN', '450–470 nm', '3.0–3.4 V'],
        ['White', 'blue InGaN + yellow phosphor', 'broad', '2.9–3.4 V'],
      ], caption: 'LED colors and forward voltages (typical figures; always check the datasheet).' },
      { type: 'figure', svg: ledCurvesSvg(), caption: 'Every LED curve has the shape of a diode curve, but the knee sits near the band gap in volts. Above the knee the current rises so steeply that the LED cannot set its own current: a series resistor has to.' },
      { type: 'example', title: 'Two LEDs in series from 9 V', figure: { svg: ledCircuitSvg(false), caption: 'The circuit as given: the resistor takes whatever voltage the two LEDs leave.' }, problem: 'Two green LEDs ($V_F$ = 3.0 V each) are to run in series from a 9 V battery at about 15 mA. Find the series resistor and its power.', steps: [
        'Voltage left for the resistor: $9 - 2 \\times 3.0 = 3.0$ V.',
        '$R = 3.0\\text{ V} / 15\\text{ mA} = 200\\ \\Omega$. The nearest E12 values are 180 Ω and 220 Ω; choose **220 Ω** so the current is a little under the target.',
        'Actual current: $I = 3.0 / 220 = 13.6$ mA — barely dimmer, and kinder to a battery.',
        'Resistor power: $P = 3.0 \\times 0.0136 = 41$ mW, so a 0.25 W resistor is plenty.',
      ], answer: '220 Ω, about 13.6 mA, 41 mW in the resistor.',
        solved: { svg: ledCircuitSvg(true), caption: 'The supply voltage is shared between the two LEDs and the resistor, and the resistor’s share sets the current.' } },
      { type: 'callout', kind: 'warning', title: 'LED rules', md: '* **Always limit the current.** An LED across a battery with no resistor will draw as much current as the battery can give, and fail.\n* **One resistor per parallel branch.** LEDs in parallel never share current evenly (tiny $V_F$ differences make a big current difference): give each its own resistor.\n* **Low reverse voltage.** Most LEDs are only rated for about 5 V in reverse. On AC, add a rectifier diode in series or a diode in inverse parallel.' },

      { type: 'text', md:
        '## Light in: photodiodes and optocouplers\n\n' +
        'Run the LED idea backward. A [[photodiode]] is a junction with a window, normally **reverse-biased**. Light absorbed in the depletion region creates electron–hole pairs, and the field there sweeps them apart at once: a reverse current flows that is proportional to the light falling on it. In the dark only a tiny *dark current* (the reverse [[leakage current]]) remains. Photodiodes are fast and linear, which is why they are used in light meters, optical fiber receivers and remote-control receivers. With no bias at all the same junction makes its own voltage: that is a solar cell.' },
      { type: 'figure', svg: photoSvg(), caption: 'Light shifts the whole diode curve downward by the photocurrent. With reverse bias the diode works on the level part of the curve, so the current depends on the light and hardly at all on the voltage: double the light, double the current.' },
      { type: 'text', md:
        'Put an LED and a light sensor (usually a phototransistor) face to face inside one sealed package and you have an [[optocoupler]]. A signal goes across as light, but there is no electrical connection: the two sides can be thousands of volts apart. Optocouplers let a microcontroller switch a line-powered circuit safely, carry feedback across the isolation barrier in switch-mode power supplies, and break ground loops.\n\n' +
        '[Optoelectronics](#lesson-optoelectronics) takes light further: photon energies and LED colors, photoresistors and phototransistors, solar cells, the current transfer ratio of optocouplers, and optical fiber.' },
      { type: 'figure', svg: optoSvg(), caption: 'An optocoupler. The input current lights the LED; the light turns on the phototransistor. The output current is a fraction of the input current (the *current transfer ratio*, often 50–200 %), but nothing conducts across the barrier.' },

      { type: 'text', md:
        '## Schottky diodes: fast and low-drop\n\n' +
        'A [[Schottky diode]] replaces the P-type side with a **metal** contact on lightly doped N-type silicon. Current is carried by electrons only (majority carriers), so there is no stored charge of minority carriers to clear out when the diode turns off. Two useful results:\n\n' +
        '* **Low forward drop**, about 0.2–0.45 V instead of 0.7 V — less power wasted in a rectifier carrying amps.\n' +
        '* **Very fast switching**, nanoseconds or less, so it works in switch-mode power supplies at hundreds of kilohertz.\n\n' +
        'The price is a larger reverse leakage current and lower reverse voltage ratings (typically under 100 V). You will find Schottkys at the output of switching supplies, as reverse-polarity protection, and as bypass diodes in solar panels.' },
      { type: 'figure', svg: schottkySvg(), caption: 'A Schottky diode conducts at about half the voltage of a silicon PN diode, so at the same current it wastes less than half the power as heat.' },
      { type: 'compare', items: [
        { title: 'Silicon PN rectifier (e.g. 1N4007)', md: '* $V_F$ ≈ 0.7–1.0 V\n* Slow to turn off (stored charge)\n* Very low leakage\n* Reverse ratings up to 1000 V and more\n* Best for: 60 Hz (or 50 Hz) power-line rectifiers' },
        { title: 'Schottky (e.g. 1N5819)', md: '* $V_F$ ≈ 0.2–0.45 V\n* Practically no turn-off delay\n* Higher leakage, rises fast with temperature\n* Reverse ratings usually 20–100 V\n* Best for: switching supplies, low-voltage power paths' },
      ] },
      { type: 'check', question: { type: 'mcq', q: 'A 5 V, 3 A switch-mode supply runs at 200 kHz. Why is a Schottky diode the usual choice for its output rectifier?', choices: [
        'Its low forward drop wastes less power and it turns off fast enough for 200 kHz',
        'It can block a much higher reverse voltage than a silicon diode',
        'It has lower leakage current than a silicon diode',
        'It regulates the output voltage like a Zener',
      ], answer: 0, explain: 'At 3 A, dropping 0.4 V instead of 0.8 V saves 1.2 W. And because a Schottky stores no minority charge, it switches off in nanoseconds, so it does not waste energy at every turn-off at 200 kHz. Its reverse rating and leakage are actually *worse* than a silicon diode’s.' } },

      { type: 'text', md:
        '## Varactors: a capacitor you tune with a voltage\n\n' +
        'The [[depletion region]] of a reverse-biased junction is an insulating layer between two conducting regions — a capacitor. Increase the reverse voltage and the depletion region widens, so the “plates” move apart and the capacitance **falls**. A [[varactor]] (varicap) diode is made to exaggerate this: a few picofarads to a few tens of picofarads, varying by a factor of 3–10 over its voltage range.\n\n' +
        'Put a varactor in an LC tuned circuit and the resonant frequency $f = 1/(2\\pi\\sqrt{LC})$ follows a control voltage. That is how radios and TVs tune electronically, and how voltage-controlled oscillators in phase-locked loops are steered. A varactor must always stay reverse-biased.' },
      { type: 'figure', svg: varactorSvg(), caption: 'More reverse voltage widens the depletion region, which is the gap between the “plates”, so the capacitance falls: steeply at first, then more and more slowly. In a tuned circuit with a 1 µH coil this diode would cover about 35 MHz to 68 MHz.' },
      { type: 'text', md:
        '## Laser diodes and TVS diodes\n\n' +
        '**Laser diodes** are LEDs with polished, mirror-like ends that form an optical cavity. Above a *threshold current*, photons trigger the release of more identical photons (stimulated emission) and the light comes out as a narrow, single-color, coherent beam. They read optical discs, drive fiber-optic links and sit in laser pointers and barcode scanners. They need tight current control: a little too much current destroys the facet.\n\n' +
        'A **[[TVS diode]]** (transient voltage suppressor) is an avalanche diode built with a large junction to absorb a big surge for a very short time — hundreds of watts to kilowatts for microseconds to milliseconds. It sits across a supply input or data line and does nothing until a spike (static discharge, a lightning-induced surge, an [[inductive kick]]) pushes the voltage past its breakdown, then clamps it. Bidirectional TVS diodes protect lines that swing both ways.' },
      { type: 'figure', svg: laserTvsSvg(), caption: 'Left: a laser diode gives almost no light until the current passes its threshold, then the output climbs steeply, which is why its current must be held so precisely. Right: a TVS diode does nothing at the normal 12 V, conducts the moment a surge passes its breakdown voltage, and holds the line near 22 V while the spike lasts.' },
      { type: 'callout', kind: 'safety', title: 'Light can hurt', md: 'Never look into a laser diode, even a “low power” one: the beam is focused by your eye onto a tiny spot of the retina. Treat bright white, blue and ultraviolet LEDs with the same respect — do not stare into them at close range.' },
      { type: 'table', head: ['Diode', 'Operated in', 'Key property', 'Typical use'], rows: [
        ['Zener', 'reverse breakdown', 'nearly constant $V_Z$', 'voltage reference, simple regulator'],
        ['LED', 'forward', 'emits light, $V_F$ ≈ 1.8–3.4 V', 'indicators, lighting, displays'],
        ['Photodiode', 'reverse (or zero bias)', 'current ∝ light', 'light sensors, fiber receivers, solar cells'],
        ['Schottky', 'forward', 'low $V_F$, very fast', 'switching supplies, polarity protection'],
        ['Varactor', 'reverse', 'C falls as $V_R$ rises', 'electronic tuning, VCOs'],
        ['Laser diode', 'forward, above threshold', 'coherent narrow beam', 'optical drives, fiber links'],
        ['TVS', 'reverse (clamping)', 'absorbs short surges', 'protecting inputs and data lines'],
      ], caption: 'The special-purpose diodes at a glance.' },
      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'zener-regulator', height: 400 }, title: 'A Zener regulator to test',
        caption: 'Change the supply between 9 V and 15 V and the output hardly moves. Then make the load much smaller, such as 100 Ω, and watch regulation fail when the Zener runs out of current.' },
      { type: 'keypoints', items: [
        'A Zener diode works in reverse breakdown, where its voltage stays close to $V_Z$ over a wide range of current.',
        'In a shunt regulator, $I_S = (V_{in} - V_Z)/R_S$ splits into $I_Z + I_L$. Size $R_S$ at minimum input and maximum load; check Zener power at maximum input with no load.',
        'Line regulation = $\\Delta V_{out}/\\Delta V_{in}$; load regulation = $(V_{NL} - V_{FL})/V_{FL}$. The output collapses if the Zener current drops below the knee.',
        'An LED emits light because recombination energy (the band gap) leaves as a photon; $\\lambda \\approx 1240/E_g$. Its forward voltage rises with the band gap, from about 2 V (red) to 3 V+ (blue/white). Always limit its current with $R = (V_S - nV_F)/I_F$.',
        'Photodiodes (reverse-biased) turn light into current; optocouplers send a signal across an isolation barrier as light.',
        'Schottky diodes have low $V_F$ and switch very fast; varactors are voltage-controlled capacitors; laser diodes emit a coherent beam; TVS diodes clamp short surges.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'How is a Zener diode connected in a shunt regulator?', choices: [
        'Across the output, reverse-biased (cathode to the positive side)',
        'Across the output, forward-biased (anode to the positive side)',
        'In series with the load, reverse-biased',
        'In series with the load, forward-biased',
      ], answer: 0, explain: 'The Zener sits in parallel with the load and must be in reverse breakdown to hold $V_Z$, so its cathode goes to the positive output. Forward-biased it would only hold about 0.7 V.' },
      { type: 'numeric', q: 'A 6.2 V Zener regulator runs from 18 V through a 560 Ω resistor. With the load disconnected, how much power does the Zener dissipate?', answer: 0.131, unit: 'W', tolerance: 0.03, calc: [{ expr: '(18-6.2)/560', label: '$I_S$' }, { expr: '6.2*Ans', label: '$P_Z$' }], explain: 'With no load all of $I_S$ flows in the Zener: $I_S = (18 - 6.2)/560 = 21.1$ mA, so $P_Z = 6.2 \\times 0.0211 = 0.131$ W.' },
      { type: 'multi', q: 'Which changes **increase** the power dissipated in the Zener of a shunt regulator? (Select all.)', choices: [
        'Raising the input voltage',
        'Disconnecting the load',
        'Using a smaller series resistor',
        'Increasing the load current',
        'Using a larger series resistor',
      ], answer: [0, 1, 2], explain: 'A higher input or a smaller $R_S$ raises $I_S$; removing the load sends all of $I_S$ through the Zener. Increasing the load current or using a larger $R_S$ leaves *less* current for the Zener.' },
      { type: 'tf', q: 'A Schottky diode has a higher forward voltage than an ordinary silicon PN diode, but blocks higher reverse voltages.', answer: false, explain: 'It is the other way around: a Schottky drops only about 0.2–0.45 V forward, but its reverse voltage rating is usually lower (and its leakage higher) than a silicon PN diode’s.' },
      { type: 'mcq', q: 'Why does an ordinary silicon diode not glow when it conducts?', choices: [
        'Silicon has an indirect band gap, so the recombination energy mostly becomes heat',
        'Silicon diodes have no recombination',
        'Its forward current is too small',
        'Silicon emits only ultraviolet light',
      ], answer: 0, explain: 'Electrons and holes do recombine in silicon, but because its band gap is *indirect* the energy is given to the crystal as vibrations (heat) rather than as a photon. LEDs use direct-gap compounds such as GaAs and InGaN.' },
      { type: 'numeric', q: 'A red LED ($V_F$ = 2.0 V) is to be driven at 10 mA from a 5 V logic output. What series resistance is needed (before rounding to a standard value)?', answer: 300, unit: 'Ω', tolerance: 0.02, calc: '(5-2)/10e-3', explain: '$R = (5 - 2.0)/0.010 = 300\\ \\Omega$. In practice choose 330 Ω (about 9 mA) or 270 Ω (about 11 mA).' },
      { type: 'match', q: 'Match each diode to the job it is best at.', pairs: [
        ['Varactor', 'Tuning an oscillator with a voltage'],
        ['Photodiode', 'Measuring light level'],
        ['TVS diode', 'Clamping a static discharge spike'],
        ['Schottky diode', 'Low-loss rectifier in a 200 kHz supply'],
        ['Zener diode', 'Simple voltage reference'],
      ], explain: 'Each is a PN (or metal–semiconductor) junction optimized for one property: capacitance (varactor), light sensitivity (photodiode), surge energy (TVS), speed and low drop (Schottky), sharp breakdown (Zener).' },
      { type: 'order', q: 'Put the steps of designing a Zener shunt regulator in order.', items: [
        'Find the input range and the maximum load current',
        'Choose $V_Z$ and a minimum Zener current',
        'Calculate $R_S$ at minimum input and maximum load, and round down to a standard value',
        'Work out the worst-case Zener and resistor power at maximum input with no load',
        'Choose Zener and resistor power ratings comfortably above those figures',
      ], explain: 'You need the conditions first, then the Zener, then $R_S$ from the low-input/full-load case. Only once $R_S$ is fixed can you work out the worst-case dissipations, and only then pick the power ratings.' },
      { type: 'text', q: 'What is the name of the small reverse current that flows through a photodiode when no light falls on it? (two words)', answer: ['dark current', 'dark-current'], explain: 'The **dark current** is the photodiode’s reverse leakage current. It sets the smallest light level the diode can detect, and it roughly doubles for every 10 °C rise in temperature.' },
      { type: 'gen', exercise: 'zener-series-resistor' },
    ],
  });
})();
