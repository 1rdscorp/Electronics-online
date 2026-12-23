/* Lesson: Power amplifiers — classes A, B, AB and C (Stage 2, transistor amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.ampKit;
  const fig = A.fig;

  /* -------------------------------------------------------------- figures */
  /* A class A stage with the load as its collector resistor, from (ox, oy). v: {vcc, rl}. */
  function classACkt(b, ox, oy, v) {
    v = v || {};
    const q = b.q(ox + 96, oy + 150);
    const cx = q.c[0], yR = oy + 44, yG = oy + 226;
    b.vcc(cx - 26, cx + 26, yR, v.vcc || '+V_{CC}');
    b.res(cx, yR, cx, q.c[1], { len: 40 });
    b.lab(cx + 13, (yR + q.c[1]) / 2, 'R_{L}', v.rl || 'the load', 'l');
    b.line(cx, q.e[1], cx, yG);
    b.gnd(cx, yG);
    b.line(ox + 36, oy + 150, q.b[0], oy + 150);
    b.term(ox + 32, oy + 150);
    b.text(ox + 44, oy + 136, 'v_{in}', { sz: 13.5 });
    b.text(ox + 44, oy + 172, '+ bias', { sz: 12, c: b.C.muted, b: 0 });
    return { q, cx, yR, yG };
  }

  // Class A with a centered Q-point: the load line, and the two powers as areas on it.
  function classASvg() {
    const b = fig(744, 330, 'Left: a class A stage, a transistor with the load as its collector resistor. Right: its load line, from V CC over R L on the current axis to V CC on the voltage axis, with the Q-point in the middle at half the supply voltage and the current I CQ. The supply power is the rectangle V CC wide and I CQ high. The largest output power is the triangle under the load line to the right of the Q-point, one quarter of the rectangle: 25 percent');
    const C = b.C;
    b.panel(4, 4, 212, 322, 'A class A stage');
    b.panel(224, 4, 516, 322, 'Its load line and its powers');
    classACkt(b, 14, 30);
    b.text(110, 292, 'I_{CQ} flows all the time,', { sz: 12.5, c: C.muted });
    b.text(110, 309, 'signal or no signal', { sz: 12.5, c: C.muted });
    const P = b.scale({ x: 312, y: 62, w: 240, h: 196 }, { x0: 0, x1: 1.1, y0: 0, y1: 1.1 });
    b.poly([[P.X(0), P.Y(0)], [P.X(1), P.Y(0)], [P.X(1), P.Y(0.5)], [P.X(0), P.Y(0.5)]], { fill: C.analog, c: C.analog, w: 1.3, dash: '5 4', fop: 0.1 });
    b.poly([[P.X(0.5), P.Y(0)], [P.X(1), P.Y(0)], [P.X(0.5), P.Y(0.5)]], { fill: C.accent, c: 'none', w: 0, fop: 0.3 });
    b.line(P.X(0), P.Y(0), P.X(1.1) + 6, P.Y(0), { c: C.muted, w: 1.5 });
    b.line(P.X(0), P.Y(0), P.X(0), P.Y(1.1) - 6, { c: C.muted, w: 1.5 });
    b.text(P.X(1.1) + 10, P.Y(0) + 4, 'v_{CE}', { a: 'l', sz: 13 });
    b.text(P.X(0), P.Y(1.1) - 12, 'i_{C}', { sz: 13 });
    b.line(P.X(0), P.Y(1), P.X(1), P.Y(0), { c: C.ink, w: 2.6 });
    [[0.5, 'V_{CC} / 2'], [1, 'V_{CC}']].forEach(([v, t]) => {
      b.line(P.X(v), P.Y(0), P.X(v), P.Y(0) + 5, { c: C.muted, w: 1.5 });
      b.text(P.X(v), P.Y(0) + 20, t, { sz: 12.5 });
    });
    [[0.5, 'I_{CQ}'], [1, 'V_{CC} / R_{L}']].forEach(([v, t]) => {
      b.line(P.X(0) - 5, P.Y(v), P.X(0), P.Y(v), { c: C.muted, w: 1.5 });
      b.text(P.X(0) - 9, P.Y(v) + 4, t, { a: 'r', sz: 12.5 });
    });
    b.line(P.X(0.5), P.Y(0), P.X(0.5), P.Y(0.5), { c: C.accent, w: 1.3, dash: '3 4' });
    b.mark(P.X(0.5), P.Y(0.5), { r: 6 });
    b.text(P.X(0.5) + 10, P.Y(0.5) - 9, 'Q', { a: 'l', sz: 14 });
    b.text(P.X(0.25), P.Y(0.2), 'P_{DC}', { sz: 13.5, c: C.analog });
    b.text(P.X(0.665), P.Y(0.1), 'P_{out}', { sz: 13.5, c: C.accent });
    const x = 576;
    b.lines(x, 96, ['P_{DC} = V_{CC} × I_{CQ}', 'the whole rectangle'], { a: 'l', sz: 13, c: C.analog, lh: 18 });
    b.lines(x, 152, ['P_{out(max)} = ½ V_{p} I_{p}', 'the triangle: the largest', 'swing, from Q to cutoff'], { a: 'l', sz: 13, c: C.accent, lh: 18 });
    b.lines(x, 226, ['The triangle is a quarter', 'of the rectangle: 25 %.'], { a: 'l', sz: 13, lh: 18 });
    return b.svg();
  }

  // Worked example: the 12 V, 8 Ω class A stage as given, and where its 9 W goes.
  function classAExSvg() {
    const b = fig(480, 280, 'The example class A stage: a transistor with an 8 ohm load as its collector resistor on a 12 volt supply, with the Q-point centered so that the collector–emitter voltage is 6 volts. The quiescent current is to be found');
    const k = classACkt(b, 100, 0, { vcc: '+12 V', rl: '8 Ω' });
    b.node(k.cx, k.q.c[1] - 2, 'V_{CEQ} = 6 V: centered', { dy: 1 });
    b.text(k.cx + 12, k.q.e[1] + 18, 'I_{CQ} = ?', { a: 'l', sz: 13 });
    return b.svg();
  }
  function classASolvedSvg() {
    const b = fig(744, 306, 'Left: the load line of the example, from 1.5 amps to 12 volts, with the Q-point at 6 volts and 0.75 amps; the supply power rectangle is 9 watts and the output power triangle 2.25 watts. Right: where the 9 watts goes. With no signal the transistor turns 4.5 watts into heat and the load another 4.5 watts, as DC. At full output the transistor dissipates 2.25 watts, the load 4.5 watts as DC, and 2.25 watts is signal power in the load: 25 percent');
    const C = b.C;
    b.panel(4, 4, 328, 298, 'The example on its load line');
    b.panel(340, 4, 400, 298, 'Where the 9 W goes');
    const P = b.axes({ x: 58, y: 62, w: 232, h: 180 }, { x0: 0, x1: 13.2, y0: 0, y1: 1.7, xt: [6, 12], yt: [0.75, 1.5], fy: (v) => v.toFixed(2), yl: 'i_{C}, A', xl: 'v_{CE}, V' });
    b.poly([[P.X(0), P.Y(0)], [P.X(12), P.Y(0)], [P.X(12), P.Y(0.75)], [P.X(0), P.Y(0.75)]], { fill: C.analog, c: C.analog, w: 1.3, dash: '5 4', fop: 0.1 });
    b.poly([[P.X(6), P.Y(0)], [P.X(12), P.Y(0)], [P.X(6), P.Y(0.75)]], { fill: C.accent, c: 'none', w: 0, fop: 0.3 });
    b.line(P.X(0), P.Y(1.5), P.X(12), P.Y(0), { c: C.ink, w: 2.6 });
    b.mark(P.X(6), P.Y(0.75), { r: 6 });
    b.text(P.X(6) + 10, P.Y(0.75) - 9, 'Q: 6 V, 0.75 A', { a: 'l', sz: 13 });
    b.text(P.X(3), P.Y(0.3), '9 W', { sz: 13.5, c: C.analog });
    b.text(P.X(8), P.Y(0.14), '2.25 W', { sz: 13.5, c: C.accent });
    // power bars: 9 W = 324 px
    const x0 = 366, sc = 36;
    const bar = (y, title, segs) => {
      b.text(x0, y - 9, title, { a: 'l', sz: 13 });
      let x = x0;
      segs.forEach(([w, c, t]) => {
        b.rect(x, y, w * sc, 34, { fill: c, c: C.bg, w: 2, fop: 0.75 });
        b.text(x + (w * sc) / 2, y + 22, t, { sz: 13, c: C.bg, b: 2 });
        x += w * sc;
      });
    };
    bar(64, 'No signal', [[4.5, C.bad, '4.5 W'], [4.5, C.muted, '4.5 W']]);
    bar(140, 'Full output', [[2.25, C.bad, '2.25 W'], [4.5, C.muted, '4.5 W'], [2.25, C.good, '2.25 W']]);
    const key = (y, c, t) => {
      b.rect(x0, y - 10, 14, 12, { fill: c, c: 'none', w: 0, fop: 0.75 });
      b.text(x0 + 22, y, t, { a: 'l', sz: 12.5 });
    };
    key(214, C.bad, 'heat in the transistor');
    key(234, C.muted, 'DC in the load: more heat');
    key(254, C.good, 'signal power in the load');
    b.text(x0, 284, 'efficiency = 2.25 W / 9 W = 25 %', { a: 'l', sz: 13, c: C.accent });
    return b.svg();
  }

  /* Complementary pair from (ox, oy): Q1 (NPN) from the + rail, Q2 (PNP) to the − rail, emitters joined and
   * driving a load to ground. o: {vp, vn, load: 'spk', ln, lv (load name and value), c1, c2 (transistor colors),
   * diodes: draw the class AB bias string}. Returns its points. */
  function ppCkt(b, ox, oy, o) {
    o = o || {};
    const C = b.C;
    const yP = oy + 10, yM = oy + 230, yN = oy + 120, yL = oy + 196;
    const q1 = b.q(ox + 120, oy + 70, { c: o.c1, lc: o.c1 });
    const q2 = b.q(ox + 120, oy + 170, { pnp: 1, up: 1, c: o.c2, lc: o.c2 });
    const cx = q1.c[0], xo = ox + 216, xb = o.diodes ? ox + 36 : ox + 66;
    b.vcc(o.diodes ? xb - 14 : cx - 26, cx + 26, yP, o.vp || '+V_{CC}', { x: cx });
    b.vcc(o.diodes ? xb - 14 : cx - 26, cx + 26, yM, o.vn || '−V_{CC}', { below: 1, x: cx });
    b.line(cx, q1.c[1], cx, yP, { c: o.c1 });
    b.line(cx, q2.c[1], cx, yM, { c: o.c2 });
    b.line(cx, q1.e[1], cx, yN, { c: o.c1 });
    b.line(cx, yN, cx, q2.e[1], { c: o.c2 });
    b.line(cx, yN, xo, yN);
    b.dot(cx, yN);
    if (o.load === 'spk') b.spk(xo, yN, yL);
    else b.res(xo, yN, xo, yL, { len: 40 });
    b.gnd(xo, yL);
    b.lab(xo + (o.load === 'spk' ? 30 : 13), (yN + yL) / 2, o.ln || 'R_{L}', o.lv, 'l');
    if (o.diodes) {
      b.res(xb, yP, xb, oy + 70, { len: 32 });
      b.dio(xb, oy + 70, xb, yN, { c: C.analog });
      b.dio(xb, yN, xb, oy + 170, { c: C.analog });
      b.res(xb, oy + 170, xb, yM, { len: 32 });
      b.line(xb, oy + 70, q1.b[0], oy + 70);
      b.line(xb, oy + 170, q2.b[0], oy + 170);
      [70, 120, 170].forEach((d) => b.dot(xb, oy + d));
    } else b.wire([q1.b, [xb, oy + 70], [xb, oy + 170], q2.b]);
    return { q1, q2, cx, xo, xb, yP, yM, yN, yL };
  }
  // Input source to the left of a pair, joined to the point (xb, yN).
  function ppSource(b, k, xS, cap) {
    if (cap) b.cap(xS, k.yN, k.xb, k.yN);
    else b.line(xS, k.yN, k.xb, k.yN);
    b.line(xS, k.yN, xS, k.yN + 25);
    b.ac(xS, k.yN + 40);
    b.line(xS, k.yN + 55, xS, k.yL);
    b.gnd(xS, k.yL);
    b.text(xS - 22, k.yN + 45, 'v_{in}', { a: 'r', sz: 13.5 });
  }

  // Class B: who conducts on each half-cycle.
  function pushPullSvg() {
    const b = fig(744, 330, 'A complementary push-pull stage on each half of the cycle. An NPN transistor Q1 from the positive supply and a PNP transistor Q2 to the negative supply have their bases joined to the input and their emitters joined to the load. On the positive half-cycle Q1 conducts and current flows from the positive supply through Q1 and down through the load, while Q2 is off. On the negative half-cycle Q2 conducts and current flows up through the load and through Q2 to the negative supply, while Q1 is off');
    const C = b.C;
    [0, 1].forEach((i) => {
      const px = 4 + i * 372;
      b.panel(px, 4, 364, 322, i ? 'Negative half-cycle: Q_{2} pulls' : 'Positive half-cycle: Q_{1} pushes');
      const k = ppCkt(b, px + 86, 44, i ? { c1: C.muted } : { c2: C.muted });
      const xS = px + 60;
      ppSource(b, k, xS);
      b.dot(k.xb, k.yN);
      // which half of the input is at work
      b.sig(xS - 30, k.yN - 46, 60, 12, { c: C.muted, w: 1.4 });
      b.path(Array.from({ length: 13 }, (_, n) => (n ? 'L' : 'M') + (xS - 30 + (i ? 30 : 0) + n * 2.5).toFixed(1) + ',' + (k.yN - 46 - (i ? -1 : 1) * 12 * Math.sin((n / 12) * Math.PI)).toFixed(1)).join(''), { c: C.analog, w: 2.8 });
      b.text(k.cx + 18, 118, 'Q_{1}: ' + (i ? 'off' : 'on'), { a: 'l', sz: 13, c: i ? C.muted : C.ink });
      b.text(k.cx + 18, 218, 'Q_{2}: ' + (i ? 'on' : 'off'), { a: 'l', sz: 13, c: i ? C.ink : C.muted });
      if (i) {
        b.cur(k.xo - 14, k.yN + 46, k.xo - 14, k.yN + 16);
        b.cur(k.cx + 50, k.yN - 11, k.cx + 16, k.yN - 11);
        b.cur(k.cx + 13, k.yM - 26, k.cx + 13, k.yM - 3);
      } else {
        b.cur(k.cx + 13, k.yP + 3, k.cx + 13, k.yP + 26);
        b.cur(k.cx + 16, k.yN - 11, k.cx + 50, k.yN - 11);
        b.cur(k.xo - 14, k.yN + 16, k.xo - 14, k.yN + 46);
      }
      b.text(k.xo + 2, k.yN - 12, i ? 'v_{out} < 0' : 'v_{out} > 0', { sz: 13, c: C.analog });
    });
    return b.svg();
  }

  // Class B powers against output swing, in units that fit any supply and load.
  function classBSvg() {
    const pdc = (x) => (4 / Math.PI) * x, po = (x) => x * x, pd = (x) => (pdc(x) - po(x)) / 2;
    const xm = 2 / Math.PI;
    const b = fig(744, 336, 'Left: the powers of a class B push-pull stage against output swing, as fractions of the largest output power. The supply power rises in a straight line to 1.27 at full swing. The output power rises as the square of the swing to 1. The gap between them is the heat in the two transistors. The heat in each transistor is zero with no signal, largest, 0.2, at 64 percent of full swing, and falls again toward full swing. Right: efficiency against output swing, a straight line from zero to 78.5 percent at full swing; it is 50 percent where the transistors run hottest');
    const C = b.C;
    b.panel(4, 4, 468, 328, 'Where the supply power goes');
    b.panel(480, 4, 260, 328, 'Efficiency');
    const P = b.axes({ x: 58, y: 66, w: 290, h: 200 }, { x0: 0, x1: 1, y0: 0, y1: 1.4, xt: [0.2, 0.4, 0.6, 0.8, 1], yt: [0.25, 0.5, 0.75, 1, 1.25], fy: (v) => v.toFixed(2), yl: 'power ÷ largest P_{out}' });
    b.text(P.X(1), P.Y(0) + 35, 'output swing, V_{p} / V_{CC}', { a: 'r', sz: 12.5 });
    const N = 60;
    const band = [];
    for (let k = 0; k <= N; k++) band.push([P.X(k / N), P.Y(pdc(k / N))]);
    for (let k = N; k >= 0; k--) band.push([P.X(k / N), P.Y(po(k / N))]);
    b.area(band, { c: C.bad, op: 0.12 });
    b.curve(pdc, P, 0, 1, { c: C.ink, w: 2.4 });
    b.curve(po, P, 0, 1, { c: C.good, w: 2.6 });
    b.curve(pd, P, 0, 1, { c: C.bad, w: 2.6 });
    b.line(P.X(xm), P.Y(0), P.X(xm), P.Y(pd(xm)), { c: C.bad, w: 1.3, dash: '3 4' });
    b.mark(P.X(xm), P.Y(pd(xm)), { c: C.bad });
    b.text(P.X(xm) - 8, P.Y(0.035), 'hottest at 64 %', { a: 'r', sz: 12, c: C.bad });
    b.text(P.X(0.63), P.Y(0.62), 'heat', { sz: 12.5, c: C.bad });
    const xr = P.X(1) + 8;
    b.text(xr, P.Y(pdc(1)) + 4, 'P_{DC}, both supplies', { a: 'l', sz: 12.5 });
    b.text(xr, P.Y(1) + 4, 'P_{out}', { a: 'l', sz: 12.5, c: C.good });
    b.text(xr, P.Y(pd(1)) - 4, 'P_{D}, each', { a: 'l', sz: 12.5, c: C.bad });
    b.text(xr, P.Y(pd(1)) + 12, 'transistor', { a: 'l', sz: 12.5, c: C.bad });
    const Q = b.axes({ x: 528, y: 66, w: 170, h: 200 }, { x0: 0, x1: 1, y0: 0, y1: 100, xt: [0.5, 1], yt: [25, 50, 75, 100], yl: 'η, %' });
    b.text(Q.X(1), Q.Y(0) + 35, 'V_{p} / V_{CC}', { a: 'r', sz: 12.5 });
    b.line(Q.X(0), Q.Y(0), Q.X(1), Q.Y(78.54), { c: C.accent, w: 2.8 });
    b.mark(Q.X(1), Q.Y(78.54), { c: C.accent });
    b.text(Q.X(1) - 8, Q.Y(78.54) - 10, '78.5 %', { a: 'r', sz: 13, c: C.accent });
    b.ring(Q.X(xm), Q.Y(50), { c: C.bad });
    b.text(Q.X(xm) + 9, Q.Y(50) + 16, '50 % at the', { a: 'l', sz: 12, c: C.bad });
    b.text(Q.X(xm) + 9, Q.Y(50) + 31, 'hottest point', { a: 'l', sz: 12, c: C.bad });
    return b.svg();
  }

  // Worked example: the ±15 V, 8 Ω stage as given, and its powers.
  function classBExSvg() {
    const b = fig(520, 300, 'The example stage: a complementary push-pull pair on supplies of plus and minus 15 volts drives an 8 ohm loudspeaker with 12 volts peak');
    const k = ppCkt(b, 150, 30, { vp: '+15 V', vn: '−15 V', load: 'spk', ln: '8 Ω' });
    ppSource(b, k, 124);
    b.dot(k.xb, k.yN);
    b.text(k.xo + 6, k.yN - 13, 'v_{out}: 12 V peak', { sz: 13 });
    return b.svg();
  }
  function classBSolvedSvg() {
    const VCC = 15, RL = 8;
    const pdc = (v) => (2 * VCC * v) / (Math.PI * RL), po = (v) => (v * v) / (2 * RL), pd = (v) => (pdc(v) - po(v)) / 2;
    const vm = (2 * VCC) / Math.PI;
    const b = fig(744, 340, 'The powers of the example stage in watts against peak output voltage from 0 to 15 volts. At 12 volts peak the supply power is 14.3 watts, the output power 9 watts and the heat in each transistor 2.65 watts. The heat in each transistor is largest, 2.85 watts, at 9.5 volts peak. The output power reaches about 14 watts at 15 volts peak');
    const C = b.C;
    const P = b.axes({ x: 56, y: 44, w: 360, h: 238 }, { x0: 0, x1: 15.6, y0: 0, y1: 19, xt: [3, 6, 9, 12, 15], yt: [5, 10, 15], yl: 'power, W' });
    b.text(P.X(15.6), P.Y(0) + 35, 'peak output voltage V_{p}, V', { a: 'r', sz: 12.5 });
    b.line(P.X(12), P.Y(0), P.X(12), P.Y(pdc(12)), { c: C.muted, w: 1.3, dash: '3 4' });
    b.curve(pdc, P, 0, 15, { c: C.ink, w: 2.4 });
    b.curve(po, P, 0, 15, { c: C.good, w: 2.6 });
    b.curve(pd, P, 0, 15, { c: C.bad, w: 2.6 });
    b.mark(P.X(12), P.Y(pdc(12)), { c: C.ink });
    b.mark(P.X(12), P.Y(po(12)), { c: C.good });
    b.mark(P.X(12), P.Y(pd(12)), { c: C.bad });
    b.text(P.X(12) - 10, P.Y(pdc(12)) - 8, pdc(12).toFixed(1) + ' W', { a: 'r', sz: 13, halo: 1 });
    b.text(P.X(12) - 10, P.Y(po(12)) - 8, po(12).toFixed(0) + ' W', { a: 'r', sz: 13, c: C.good, halo: 1 });
    b.text(P.X(12) + 9, P.Y(pd(12)) - 9, '2.65 W', { a: 'l', sz: 13, c: C.bad, halo: 1 });
    b.ring(P.X(vm), P.Y(pd(vm)), { c: C.bad });
    b.text(P.X(vm), P.Y(pd(vm)) + 22, 'worst: ' + pd(vm).toFixed(2) + ' W', { sz: 12.5, c: C.bad });
    b.ring(P.X(15), P.Y(po(15)), { c: C.good });
    b.text(P.X(15) + 9, P.Y(po(15)) + 4, po(15).toFixed(0) + ' W', { a: 'l', sz: 12.5, c: C.good });
    const x = 462;
    b.text(x, 62, 'At 12 V peak', { a: 'l', sz: 13.5 });
    b.text(x, 86, 'P_{DC} = 2 × 15 × 12 / (π × 8) = 14.3 W', { a: 'l', sz: 13 });
    b.text(x, 108, 'P_{out} = 12^{2} / (2 × 8) = 9 W', { a: 'l', sz: 13, c: C.good });
    b.text(x, 130, 'η = 9 / 14.3 = 62.8 %', { a: 'l', sz: 13, c: C.accent });
    b.text(x, 152, 'heat: 14.3 − 9 = 5.3 W, 2.65 W each', { a: 'l', sz: 13, c: C.bad });
    b.text(x, 192, 'Worst case for the transistors', { a: 'l', sz: 13.5 });
    b.text(x, 216, '2.85 W each, at V_{p} = 2 × 15 / π = 9.5 V', { a: 'l', sz: 13, c: C.bad });
    b.text(x, 256, 'Largest output', { a: 'l', sz: 13.5 });
    b.text(x, 280, '15^{2} / 16 ≈ 14 W, at V_{p} ≈ 15 V', { a: 'l', sz: 13, c: C.good });
    return b.svg();
  }

  // Class AB: the two bias diodes and what they do with no signal.
  function classABSvg() {
    const b = fig(744, 330, 'Class AB output stage. A string from the positive to the negative supply, resistor R1, two diodes D1 and D2 and resistor R2, holds the base of the NPN transistor Q1 about 0.7 volts above the output and the base of the PNP transistor Q2 about 0.7 volts below it: 1.4 volts between the bases. The input is coupled to the middle of the diodes. With no signal a small idle current flows through both transistors');
    const C = b.C;
    const k = ppCkt(b, 150, 44, { diodes: 1 });
    ppSource(b, k, 80, 1);
    b.text((80 + k.xb) / 2, k.yN - 20, 'C', { sz: 13 });
    b.text(k.xb - 13, 44 + 44, 'R_{1}', { a: 'r', sz: 13 });
    b.text(k.xb - 13, 44 + 204, 'R_{2}', { a: 'r', sz: 13 });
    b.text(k.xb - 16, 44 + 95, 'D_{1}', { a: 'r', sz: 13, c: C.analog });
    b.text(k.xb - 16, 44 + 152, 'D_{2}', { a: 'r', sz: 13, c: C.analog });
    b.node(k.xb + 26, 44 + 70, '+0.7 V', { dx: -18, dy: -9 });
    b.node(k.xb + 26, 44 + 170, '−0.7 V', { dx: -18, dy: 19 });
    b.arrow(k.xb + 22, 44 + 80, k.xb + 22, 44 + 160, { c: C.accent, w: 1.5, both: 1, head: 6 });
    b.text(k.xb + 28, k.yN + 4.5, '1.4 V', { a: 'l', sz: 13, c: C.accent });
    b.cur(k.cx + 13, k.yP + 3, k.cx + 13, k.yP + 26);
    b.cur(k.cx + 13, k.yM - 26, k.cx + 13, k.yM - 3);
    b.text(k.cx + 22, k.yP + 20, 'I_{Q}', { a: 'l', sz: 13, c: C.analog });
    b.text(k.cx + 22, k.yM - 9, 'I_{Q}', { a: 'l', sz: 13, c: C.analog });
    b.text(k.cx + 18, 118, 'Q_{1}', { a: 'l', sz: 13 });
    b.text(k.cx + 18, 218, 'Q_{2}', { a: 'l', sz: 13 });
    b.text(k.xo, k.yN - 12, 'v_{out}', { sz: 13.5 });
    const x = 480;
    b.text(x, 96, 'With no signal', { a: 'l', sz: 14 });
    b.lines(x, 120, ['the diodes hold the bases two', 'junction drops apart, so each', 'transistor already has its', 'V_{BE} ≈ 0.7 V and passes a small', 'idle current I_{Q}.'], { a: 'l', sz: 12.5, c: C.muted, b: 0, lh: 17 });
    b.text(x, 226, 'With a signal', { a: 'l', sz: 14 });
    b.lines(x, 250, ['the smallest input moves the', 'output: no dead band.'], { a: 'l', sz: 12.5, c: C.good, lh: 17 });
    return b.svg();
  }

  /* A row of thermal resistances from (x0, y) to (x1, y). nodes: [[name, text under it]], th: [[name, value]]. */
  function thermalRow(b, x0, x1, y, nodes, th, o) {
    o = o || {};
    const C = b.C;
    const n = nodes.length - 1;
    b.line(x0, y, x1, y);
    nodes.forEach(([t, s, c], i) => {
      const x = x0 + ((x1 - x0) * i) / n;
      if (i < n) {
        const xn = x0 + ((x1 - x0) * (i + 1)) / n;
        b.res(x, y, xn, y, { len: 44, c: C.analog });
        b.text((x + xn) / 2, y + 27, th[i][0], { sz: 13, c: C.analog });
        if (th[i][1]) b.text((x + xn) / 2, y + 44, th[i][1], { sz: 12, c: C.muted, b: 0 });
      }
      b.circle(x, y, 5, { fill: c || C.wire, c: C.bg, w: 1.5 });
      b.text(x, y - 15, t, { sz: 13.5, c: c || C.ink });
      if (s) b.text(x, y - 33, s, { sz: 12, c: C.muted, b: 0 });
    });
  }

  function thermalSvg() {
    const b = fig(720, 262, 'The path of the heat out of a power transistor. A drawing shows the silicon chip inside the case, an insulating washer, a finned heat sink and the air. Below it the same path as three thermal resistances in series: theta JC from the junction to the case, theta CS from the case through the washer to the heat sink, and theta SA from the heat sink to the air. The dissipated power flows through them like a current, and the temperature falls from the junction temperature TJ through TC and TS to the air temperature TA');
    const C = b.C;
    const xs = [70, 250, 430, 610];
    // the hardware, left to right
    b.rect(60, 44, 186, 60, { fill: C.muted, c: C.ink, w: 1.5, fop: 0.14, r: 3 });
    b.rect(78, 60, 62, 28, { fill: C.bad, c: C.ink, w: 1.5, fop: 0.35, r: 2 });
    b.rect(246, 38, 12, 72, { fill: C.warn, c: C.ink, w: 1.5, fop: 0.4 });
    b.rect(258, 34, 46, 80, { fill: C.muted, c: C.ink, w: 1.5, fop: 0.3 });
    [0, 1, 2, 3, 4].forEach((k) => b.rect(304, 34 + k * 17, 150, 12, { fill: C.muted, c: C.ink, w: 1.5, fop: 0.3 }));
    [50, 74, 98].forEach((y) => b.arrow(476, y, 536, y - 10, { c: C.warn, w: 2, head: 8 }));
    b.text(148, 79, 'chip', { a: 'l', sz: 12.5, c: C.muted });
    b.text(153, 30, 'case', { sz: 12.5, c: C.muted });
    b.text(252, 26, 'washer', { sz: 12.5, c: C.muted });
    b.text(370, 26, 'heat sink', { sz: 12.5, c: C.muted });
    b.text(590, 78, 'air', { sz: 12.5, c: C.muted });
    b.arrow(60, 148, 660, 148, { c: C.warn, w: 2.4, head: 10 });
    b.text(360, 140, 'heat flow: P_{D} watts', { sz: 13, c: C.warn, halo: 1 });
    thermalRow(b, xs[0], xs[3], 196, [['T_{J}'], ['T_{C}'], ['T_{S}'], ['T_{A}']], [['θ_{JC}'], ['θ_{CS}'], ['θ_{SA}']]);
    ['junction', 'case', 'heat sink', 'air'].forEach((t, i) => b.text(xs[i], 240, t, { sz: 12.5, c: C.muted }));
    b.text(160, 256, 'set by the transistor', { sz: 12, c: C.muted, b: 0 });
    b.text(340, 256, 'washer and grease', { sz: 12, c: C.muted, b: 0 });
    b.text(520, 256, 'size of the sink, air flow', { sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  // Worked example: with and without the heat sink. solved: with the temperatures.
  function heatSinkSvg(solved) {
    const P = 2.85, TA = 40;
    const tj0 = TA + P * 60, tj = TA + P * 10, tc = tj - P * 1.5, ts = tc - P * 0.5;
    const b = fig(720, 300, solved
      ? 'The two thermal paths with their temperatures. With no heat sink the junction reaches 211 degrees Celsius, far above the 150 degree limit. On the heat sink the junction is at 68.5 degrees, the case at 64.2 degrees and the heat sink at 62.8 degrees, with the air at 40 degrees'
      : 'Two thermal paths for a transistor dissipating 2.85 watts in air at 40 degrees Celsius. With no heat sink a single thermal resistance of 60 degrees per watt joins the junction to the air. On the heat sink there are three in series: 1.5, 0.5 and 8 degrees per watt. The junction temperature is to be found in each case; the limit is 150 degrees');
    const C = b.C;
    const deg = (t, d) => t.toFixed(d == null ? 1 : d) + ' °C';
    b.panel(4, 4, 712, 136, 'No heat sink');
    b.panel(4, 148, 712, 148, 'On the heat sink');
    b.text(696, 27, 'P_{D} = 2.85 W, junction limit 150 °C', { a: 'r', sz: 12.5, c: C.muted });
    thermalRow(b, 150, 570, 84, [['T_{J} = ' + (solved ? deg(tj0, 0) : '?'), null, solved ? C.bad : null], ['T_{A} = 40 °C']], [['θ_{JA}', '60 °C/W']]);
    thermalRow(b, 90, 630, 232, [['T_{J} = ' + (solved ? deg(tj) : '?'), null, solved ? C.good : null], ['T_{C}' + (solved ? ' = ' + deg(tc) : '')], ['T_{S}' + (solved ? ' = ' + deg(ts) : '')], ['T_{A} = 40 °C']],
      [['θ_{JC}', '1.5 °C/W'], ['θ_{CS}', '0.5 °C/W'], ['θ_{SA}', '8 °C/W']]);
    if (solved) {
      b.text(360, 46, '40 + 2.85 × 60 = 211 °C: far above the limit, it fails', { sz: 13, c: C.bad });
      b.text(360, 184, '40 + 2.85 × (1.5 + 0.5 + 8) = 68.5 °C: a wide margin', { sz: 13, c: C.good });
    }
    return b.svg();
  }

  // Thermal runaway as a loop, and where each defense breaks it.
  function runawaySvg() {
    const b = fig(720, 336, 'Thermal runaway as a loop of four steps: the junction gets hotter; the base–emitter voltage needed for a given current falls by about 2 millivolts per degree; at a fixed bias voltage the current therefore rises; more power is dissipated, which makes the junction hotter still. Three defenses break the loop: emitter resistors and bias diodes on the heat sink stop the current from rising, and a heat sink carries the heat away');
    const C = b.C;
    const box = (x, y, t1, t2) => b.box(x, y, 230, 56, t1, t2);
    box(70, 34, 'the junction gets hotter');
    box(420, 34, 'V_{BE} needed falls', 'about 2 mV per °C');
    box(420, 164, 'the current rises', 'if the bias voltage stays fixed');
    box(70, 164, 'more power is dissipated');
    const ar = (x1, y1, x2, y2) => b.arrow(x1, y1, x2, y2, { c: C.bad, w: 2.6, head: 11 });
    ar(304, 62, 414, 62);
    ar(535, 94, 535, 158);
    ar(416, 192, 306, 192);
    ar(185, 160, 185, 96);
    b.text(360, 124, 'thermal runaway', { sz: 15, c: C.bad });
    b.text(360, 143, 'each lap adds to the next', { sz: 12.5, c: C.muted });
    const tag = (x, y, n) => {
      b.circle(x, y, 10, { fill: C.good, c: C.bg, w: 2 });
      b.text(x, y + 4.5, String(n), { sz: 12.5, c: C.bg, b: 2 });
    };
    tag(556, 126, 1);
    tag(580, 126, 2);
    tag(164, 128, 3);
    const leg = (y, n, t) => {
      tag(86, y - 4, n);
      b.text(104, y, t, { a: 'l', sz: 13 });
    };
    leg(262, 1, 'small emitter resistors: more current means less V_{BE} left for the transistor');
    leg(288, 2, 'bias diodes on the heat sink: the bias voltage falls as the transistors warm');
    leg(314, 3, 'a generous heat sink: the extra heat is carried away before it builds up');
    return b.svg();
  }

  // Class C: a tuned stage, conducting only in short pulses.
  function classCSvg() {
    const b = fig(744, 336, 'Left: a class C stage. The base is driven through a capacitor and biased below cutoff by a resistor to a negative voltage; the collector load is a coil and a capacitor in parallel, a tank tuned to the signal frequency. Right: three waveforms on one time axis. The base–emitter voltage is a sine wave that rises above the conduction threshold only near its positive peaks. The collector current flows only then, as short pulses. The collector voltage is nevertheless a complete sine wave, because the tank rings between the pulses');
    const C = b.C;
    b.panel(4, 4, 272, 328, 'A class C stage');
    b.panel(284, 4, 456, 328, 'Short pulses in, a full sine out');
    const q = b.q(150, 204);
    const cx = q.c[0], yR = 62, yN = 150;
    b.vcc(cx - 38, cx + 38, yR, '+V_{CC}');
    b.wire([[cx - 24, yR], [cx - 24, yR + 12]]);
    b.coil(cx - 24, yR + 12, cx - 24, yN - 12, { n: 4, r: 7.5 });
    b.wire([[cx - 24, yN - 12], [cx - 24, yN], [cx + 24, yN]]);
    b.cap(cx + 24, yR, cx + 24, yN);
    b.line(cx, yN, cx, q.c[1]);
    b.dot(cx, yN);
    b.text(cx - 44, (yR + yN) / 2 + 4, 'L', { a: 'r', sz: 13.5 });
    b.text(cx + 44, (yR + yN) / 2 + 4, 'C', { a: 'l', sz: 13.5 });
    b.line(cx + 24, yN, cx + 70, yN);
    b.dot(cx + 24, yN);
    b.term(cx + 74, yN);
    b.text(cx + 74, yN + 22, 'v_{out}', { sz: 13.5 });
    b.line(cx, q.e[1], cx, 256);
    b.gnd(cx, 256);
    b.cap(40, 204, q.b[0], 204);
    b.term(36, 204);
    b.text(36, 190, 'v_{in}', { sz: 13.5 });
    b.res(104, 204, 104, 276, { len: 36 });
    b.dot(104, 204);
    b.vcc(90, 118, 276, '−V_{BB}', { below: 1 });
    b.text(92, 246, 'R_{B}', { a: 'r', sz: 13 });
    b.text(196, 300, 'tank tuned to', { sz: 12, c: C.muted, b: 0 });
    b.text(196, 315, 'the signal frequency', { sz: 12, c: C.muted, b: 0 });
    // waveforms: conduction where sin > 0.5 (a conduction angle of 120°)
    const x0 = 426, x1 = 720, TH = 0.5, T2 = Math.PI * 2;
    const X = (t) => x0 + (t / 2.5) * (x1 - x0);
    const S1 = b.scale({ x: x0, y: 50, w: x1 - x0, h: 68 }, { x0: 0, x1: 2.5, y0: -1.1, y1: 1.1 });
    const S2 = b.scale({ x: x0, y: 150, w: x1 - x0, h: 46 }, { x0: 0, x1: 2.5, y0: 0, y1: 1.15 });
    const S3 = b.scale({ x: x0, y: 226, w: x1 - x0, h: 72 }, { x0: 0, x1: 2.5, y0: -1.15, y1: 1.15 });
    [0.25, 1.25, 2.25].forEach((t) => b.line(X(t), 44, X(t), 304, { c: C.accent, w: 1.1, dash: '3 4' }));
    b.line(x0, S1.Y(TH), x1, S1.Y(TH), { c: C.bad, w: 1.4, dash: '5 4' });
    b.curve((t) => Math.sin(T2 * t), S1, 0, 2.5, { c: C.muted, w: 1.8 });
    [0, 1, 2].forEach((n) => b.curve((t) => Math.sin(T2 * t), S1, n + 1 / 12, n + 5 / 12, { c: C.analog, w: 3, n: 40 }));
    b.line(x0, S2.Y(0), x1, S2.Y(0), { c: C.muted, w: 1.2 });
    b.curve((t) => Math.max(0, Math.sin(T2 * t) - TH) / (1 - TH), S2, 0, 2.5, { c: C.analog, w: 2.6, n: 500 });
    b.line(x0, S3.Y(0), x1, S3.Y(0), { c: C.muted, w: 1.2, dash: '4 4' });
    b.curve((t) => -Math.sin(T2 * t), S3, 0, 2.5, { c: C.accent, w: 2.6 });
    const xl = 300;
    b.text(xl, 76, 'v_{BE}', { a: 'l', sz: 14.5 });
    b.lines(xl, 94, ['above the threshold', '(dashed) only near', 'its peaks'], { a: 'l', sz: 12, c: C.muted, b: 0, lh: 15 });
    b.text(xl, 170, 'i_{C}', { a: 'l', sz: 14.5 });
    b.lines(xl, 188, ['short pulses: less', 'than half a cycle'], { a: 'l', sz: 12, c: C.muted, b: 0, lh: 15 });
    b.text(xl, 254, 'v_{C}', { a: 'l', sz: 14.5, c: C.accent });
    b.lines(xl, 272, ['the tank rings:', 'a complete sine'], { a: 'l', sz: 12, c: C.muted, b: 0, lh: 15 });
    b.text(x0 + 3, S3.Y(0) - 7, 'V_{CC}', { a: 'l', sz: 12, c: C.muted });
    return b.svg();
  }

  // Class D: the blocks, and the pulse-width modulation they produce (computed: audio against a triangle wave).
  function classDSvg() {
    const b = fig(744, 344, 'Top: the blocks of a class D amplifier. The audio signal and a fast triangle wave go into a comparator, which produces pulses; the pulses drive output switches that are either fully on or fully off; an LC low-pass filter removes the switching frequency before the loudspeaker. Bottom: the waveforms. Where the audio is above the triangle wave the output is high, so the pulses are wide where the audio is high and narrow where it is low. The average of the pulses, which the filter passes, follows the audio');
    const C = b.C;
    // blocks
    b.text(92, 40, 'audio', { sz: 12.5, c: C.muted });
    b.sig(64, 58, 56, 9);
    b.text(92, 96, 'triangle', { sz: 12.5, c: C.muted });
    b.path('M64,114 l7,-9 l14,18 l14,-18 l14,18 l7,-9', { c: C.muted, w: 1.8 });
    b.arrow(128, 60, 196, 74, { c: C.ink, w: 1.8 });
    b.arrow(128, 112, 196, 98, { c: C.ink, w: 1.8 });
    b.box(198, 58, 118, 56, 'comparator');
    b.arrow(316, 86, 388, 86, { c: C.ink, w: 1.8 });
    b.path('M330,74 h6 v-12 h8 v12 h5 v-12 h14 v12 h5', { c: C.accent, w: 1.8 });
    b.box(390, 58, 118, 56, 'switches', 'fully on or off');
    b.arrow(508, 86, 560, 86, { c: C.ink, w: 1.8 });
    b.box(562, 58, 96, 56, 'LC filter', 'low-pass');
    b.arrow(658, 86, 690, 86, { c: C.ink, w: 1.8 });
    b.spk(698, 86, 86);
    // waveforms
    const x0 = 150, x1 = 716, F0 = 14, T2 = Math.PI * 2;
    const audio = (t) => 0.8 * Math.sin(T2 * t);
    const tri = (t) => (2 / Math.PI) * Math.asin(Math.sin(T2 * F0 * t));
    const S1 = b.scale({ x: x0, y: 146, w: x1 - x0, h: 84 }, { x0: 0, x1: 1, y0: -1.05, y1: 1.05 });
    const S2 = b.scale({ x: x0, y: 256, w: x1 - x0, h: 56 }, { x0: 0, x1: 1, y0: -1.25, y1: 1.25 });
    b.curve(tri, S1, 0, 1, { c: C.muted, w: 1.5, n: 1400 });
    b.curve(audio, S1, 0, 1, { c: C.analog, w: 2.6 });
    // exact switching instants: where audio − triangle changes sign
    const N = 6000;
    let d = '', hi = audio(0) > tri(0);
    d += 'M' + x0 + ',' + S2.Y(hi ? 1 : -1).toFixed(1);
    for (let k = 1; k <= N; k++) {
      const t = k / N, h = audio(t) > tri(t);
      if (h !== hi) {
        d += 'H' + S2.X(t).toFixed(1) + 'V' + S2.Y(h ? 1 : -1).toFixed(1);
        hi = h;
      }
    }
    d += 'H' + x1;
    b.path(d, { c: C.accent, w: 1.8 });
    b.curve(audio, S2, 0, 1, { c: C.analog, w: 2.2, dash: '6 4' });
    b.text(24, 182, 'audio and', { a: 'l', sz: 13 });
    b.text(24, 199, 'triangle wave', { a: 'l', sz: 13 });
    b.text(24, 280, 'switch output', { a: 'l', sz: 13, c: C.accent });
    b.text(24, 297, '(PWM)', { a: 'l', sz: 13, c: C.accent });
    b.text(x0, 334, 'wide pulses where the audio is high, narrow where it is low; dashed: their average, after the filter', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* -------------------------------------------------------------- lesson */
  EL.lesson({
    id: 'power-amplifiers',
    subcategory: 'amplifiers',
    title: 'Power amplifiers: classes A, B, AB and C',
    summary: 'Amplifiers that deliver watts rather than millivolts: the classes of operation and their conduction angles, class A and push-pull class B and AB stages, crossover distortion, efficiency and transistor dissipation, heat sinks and thermal runaway, tuned class C and switching class D.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Classify amplifiers as class A, B, AB, C or D by conduction angle and explain the trade-off between linearity and efficiency',
      'Calculate output power, supply power, efficiency and transistor dissipation for class A and class B stages',
      'Explain crossover distortion in a class B push-pull stage and how diode biasing (class AB) removes it',
      'Size a heat sink from thermal resistances and explain thermal runaway and how to prevent it',
    ],
    references: [
      { book: 'grob', where: 'Chapter 31, sections 31-1 Classes of Operation, 31-2 Class A Amplifiers, 31-3 Class B Push-Pull Amplifiers and 31-4 Class C Amplifiers' },
      { book: 'floyd', where: 'Chapter 17, sections 17-2 BJT Class A Amplifiers and 17-3 BJT Class B Amplifiers' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.2 Bipolar Transistors: the push-pull follower); Chapter 16, Audio Electronics (16.4 Audio Amplifiers, 16.4.3 Digital Amplifiers)' },
    ],
    tags: ['power amplifier', 'class a', 'class b', 'class ab', 'class c', 'class d', 'push-pull', 'crossover distortion', 'efficiency', 'heat sink', 'thermal runaway'],
    blocks: [
      {
        type: 'text',
        md:
          'The amplifiers in the earlier lessons handled small signals — millivolts and milliamps, where the transistor barely moves from its Q-point and heat is no concern. A **power amplifier** is the last stage, the one that drives the loudspeaker, motor or antenna. It swings across most of its load line, handles amperes, and turns a good fraction of its supply power into heat. Two new questions take center stage: how much of the supply power reaches the load — the [[efficiency]] — and how to get rid of the rest.\n\n' +
          'Power amplifiers are classified by how long each transistor conducts during a cycle of the signal, measured as an angle out of 360°: the **[[conduction angle]]**.',
      },
      {
        type: 'table',
        head: ['Class', 'Bias point', 'Conduction angle', 'Best-case efficiency', 'Typical use'],
        rows: [
          ['A', 'middle of the load line', '360°', '25 % (resistive load), 50 % (transformer)', 'small-signal stages, some hi-fi'],
          ['B', 'at cutoff', '180° (two transistors in push-pull)', '78.5 %', 'output stages (with crossover problems)'],
          ['AB', 'just above cutoff', 'a little over 180°', '50–78.5 %', 'almost all linear audio power amplifiers'],
          ['C', 'below cutoff', 'less than 180°', 'up to 90 % and more', 'RF transmitters (tuned load)'],
          ['D', 'switch: fully on or off', 'not a linear amplifier', '90 % and more', 'portable and high-power audio, motor drives'],
        ],
        caption: 'Classes of amplifier operation',
      },
      {
        type: 'sim',
        id: 'amp-classes',
        caption: 'One transistor, four bias points. Watch the conducting part of each cycle shrink from class A to class C, and the best-case efficiency climb as it does. In class C a tuned circuit turns the current pulses back into a sine.',
      },
      { type: 'text', md: '## Class A' },
      {
        type: 'text',
        md:
          'A [[class A amplifier]] is biased so that the transistor conducts all the time, with the Q-point in the middle of the AC load line so the output can swing equally both ways. It is the most linear arrangement — every stage in the previous lessons ran in class A — but it is wasteful. The quiescent current flows whether there is a signal or not, so the supply delivers the same power all the time, and with no signal *all* of it becomes heat.\n\n' +
          'Take the simplest case: the load itself is the collector resistor, the Q-point is centered ($V_{CEQ} = V_{CC}/2$, $I_{CQ} = V_{CC}/2R_L$) and the output swings to the very limits:',
      },
      {
        type: 'formula',
        tex: 'P_{DC} = V_{CC}\\, I_{CQ} \\qquad P_{out(max)} = \\frac{V_{CC}^2}{8 R_L} \\qquad \\eta_{max} = \\frac{P_{out(max)}}{P_{DC}} = 25\\,\\%',
        caption: 'Class A with a resistive load and a centered Q-point',
        where: [
          ['P_{DC}', 'average power drawn from the supply (W)'],
          ['P_{out}', 'signal power delivered to the load, $V_p^2/2R_L$ for a sine of peak $V_p$ (W)'],
          ['\\eta', 'efficiency, $P_{out}/P_{DC}$'],
        ],
      },
      { type: 'figure', svg: classASvg(), caption: 'Why class A cannot beat 25 % with a resistive load. The supply delivers $V_{CC} I_{CQ}$ all the time: the rectangle. The largest sine the stage can deliver has a peak of $V_{CC}/2$ and a peak current of $I_{CQ}$, and its power, half their product, is the triangle: a quarter of the rectangle.' },
      {
        type: 'text',
        md:
          'With a transformer or a choke instead of a resistor carrying the DC, the collector can swing from almost 0 to $2V_{CC}$, and the limit rises to **50 %**. A capacitor-coupled load in parallel with a separate collector resistor does worse — only about 8 % at best. The transistor itself dissipates most when there is *no* signal: $P_{DQ} = V_{CEQ}\\,I_{CQ}$.',
      },
      {
        type: 'example',
        title: 'A class A stage driving 8 Ω',
        figure: { svg: classAExSvg(), caption: 'The stage as given.' },
        problem: 'A class A stage runs from 12 V with an 8 Ω load as its collector resistor, Q-point centered. Find the quiescent current, the supply power, the largest output power, the efficiency at full output and the transistor’s dissipation with no signal.',
        steps: [
          '$I_{CQ} = \\frac{12}{2 \\times 8} = 0.75$ A, $V_{CEQ}$ = 6 V.',
          '$P_{DC} = 12 \\times 0.75 = 9$ W, all the time.',
          'Largest sine: 6 V peak across 8 Ω: $P_{out} = \\frac{6^2}{2 \\times 8} = 2.25$ W.',
          '$\\eta = 2.25/9 = 25$ %.',
          'No signal: the transistor dissipates $6 \\times 0.75 = 4.5$ W (and the load another 4.5 W, as DC — which a loudspeaker must never be given).',
        ],
        answer: '0.75 A, 9 W, 2.25 W, 25 %, 4.5 W in the transistor at idle',
        solved: { svg: classASolvedSvg(), caption: 'The supply delivers 9 W whether there is a signal or not. With no signal it all becomes heat, half of it in the transistor. At full output a quarter of it is signal power; the transistor then runs cooler, not hotter.' },
      },
      { type: 'text', md: '## Class B push-pull' },
      {
        type: 'text',
        md:
          'A [[class B amplifier]] biases its transistor exactly at cutoff, so it conducts for one half of the cycle only — and uses **two** transistors, one for each half. The classic form is the **complementary push-pull** stage: an NPN emitter follower from $+V_{CC}$ “pushes” current into the load on positive half-cycles, and a PNP emitter follower from $-V_{CC}$ “pulls” it on negative ones. With no signal, neither conducts and no power is wasted. Being emitter followers, the pair has a voltage gain of about 1 and a low output impedance — just what a loudspeaker needs.',
      },
      { type: 'figure', svg: pushPullSvg(), caption: 'Complementary [[push-pull amplifier|push-pull]] output stage in class B, with the bases joined. Each transistor is an emitter follower that works for half the cycle and rests for the other half; the load current comes from one supply, then from the other.' },
      {
        type: 'text',
        md: 'For a sine of peak $V_p$ across $R_L$ from split supplies of $\\pm V_{CC}$, each supply provides half-wave current pulses. Averaging them gives:',
      },
      {
        type: 'formula',
        tex: 'P_{out} = \\frac{V_p^2}{2R_L} \\qquad P_{DC} = \\frac{2\\,V_{CC}\\,V_p}{\\pi R_L} \\qquad \\eta = \\frac{\\pi}{4}\\,\\frac{V_p}{V_{CC}} \\le 78.5\\,\\%',
        caption: 'Class B push-pull stage with supplies $\\pm V_{CC}$ (for a single supply and output capacitor, use $V_{CC}/2$ in place of $V_{CC}$)',
        where: [
          ['V_p', 'peak output voltage (V); at most about $V_{CC}$'],
          ['P_{DC}', 'total power from both supplies (W)'],
          ['\\eta', 'efficiency; 78.5 % when $V_p = V_{CC}$'],
        ],
      },
      {
        type: 'formula',
        tex: 'P_D = \\frac{P_{DC} - P_{out}}{2} \\quad\\text{(each transistor)} \\qquad P_{D(max)} = \\frac{V_{CC}^2}{\\pi^2 R_L} \\quad\\text{at } V_p = \\frac{2V_{CC}}{\\pi}',
        caption: 'Dissipation per transistor in a class B stage. It is zero with no signal and largest when the output swing is about 64 % of its maximum (only about 40 % of full power) — not at full output.',
        where: [['P_D', 'power turned into heat in one output transistor (W)']],
      },
      { type: 'figure', svg: classBSvg(), caption: 'Class B at every output level, for any supply and load. The supply power grows in step with the output swing, the output power with its square, and the gap between them is heat. The transistors run hottest at 64 % of full swing, where the efficiency is exactly 50 %, and cooler again at full output.' },
      {
        type: 'example',
        title: 'A ±15 V push-pull stage',
        figure: { svg: classBExSvg(), caption: 'The stage as given.' },
        problem: 'A class B push-pull stage runs from ±15 V into an 8 Ω loudspeaker. At an output of 12 V peak, find $P_{out}$, $P_{DC}$, η and the dissipation in each transistor. What is the worst-case dissipation per transistor, and the largest output power?',
        steps: [
          '$P_{out} = \\frac{12^2}{2 \\times 8} = 9$ W.',
          '$P_{DC} = \\frac{2 \\times 15 \\times 12}{\\pi \\times 8} = 14.3$ W.',
          '$\\eta = 9/14.3 = 62.8$ % (check: $\\frac{\\pi}{4} \\times \\frac{12}{15} = 0.628$).',
          'Heat: $14.3 - 9 = 5.3$ W shared by two transistors, **2.65 W each**.',
          'Worst case: $P_{D(max)} = \\frac{15^2}{\\pi^2 \\times 8} = 2.85$ W each, at $V_p = 2 \\times 15/\\pi = 9.5$ V.',
          'Largest output (swinging nearly to the rails, $V_p ≈ 15$ V): $\\frac{15^2}{16} = 14$ W. In practice about a volt is lost in each transistor, so a little less.',
        ],
        answer: '9 W out, 14.3 W in, 62.8 %, 2.65 W per transistor; worst case 2.85 W each; about 14 W maximum',
        solved: { svg: classBSolvedSvg(), caption: 'The example on the power curves of its own stage. At 12 V peak the transistors are already past their hottest point, which lies at 9.5 V peak.' },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A class B push-pull stage on ±12 V supplies delivers 6 V peak into 8 Ω. What is its efficiency, in percent?',
          answer: 39.3,
          calc: 'pi/4*6/12*100',
          unit: '%',
          tolerance: 0.02,
          explain: '$\\eta = \\frac{\\pi}{4}\\frac{V_p}{V_{CC}} = 0.785 \\times \\frac{6}{12} = 39.3$ %. Class B is only efficient near full output.',
        },
      },
      { type: 'text', md: '## Crossover distortion and class AB' },
      {
        type: 'text',
        md:
          'Class B has a flaw. A silicon transistor does not conduct until its base–emitter voltage reaches about 0.6–0.7 V. With the bases joined, the input must rise 0.7 V before $Q_1$ wakes up, and fall 0.7 V before $Q_2$ does. Around every zero crossing there is a dead band where *neither* transistor conducts, and the output stalls — a notch called [[crossover distortion]]. It is worst on quiet passages, where the whole signal is only a volt or two, and it sounds harsh.\n\n' +
          'The cure is to bias both transistors **just** into conduction, so the hand-over is seamless: class AB. Two diodes between the bases (as in the figure), carrying a small current from $R_1$ and $R_2$, hold the bases two junction drops — about 1.4 V — apart. Each transistor then has its $V_{BE}$ already at the edge of conduction, and a small **idle current** $I_Q$, typically a few to a few tens of milliamps, flows through both with no signal. That is the [[class AB amplifier]] used in almost every linear audio power amplifier.',
      },
      { type: 'figure', svg: classABSvg(), caption: 'The class AB version of the stage. $R_1$ and $R_2$ pass a small current through $D_1$ and $D_2$, and the two diode drops sit between the bases, so neither transistor has to wait for the input to supply its 0.7 V.' },
      {
        type: 'sim',
        id: 'push-pull',
        caption: 'Start in class B (bias 0 V) at 2 V peak and look at the scope and the transfer curve — the dead zone is obvious. Raise the bias to about 1.24 V and it vanishes. Then turn the input up and compare the measured efficiency with $\\frac{\\pi}{4}V_p/V_{CC}$.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Why diodes, and why on the heat sink?',
        md: 'A diode’s forward voltage and a transistor’s $V_{BE}$ both fall by about 2 mV for every degree of warming. If the bias diodes are mounted on the output transistors’ heat sink, the bias voltage falls as the transistors warm up, and the idle current stays steady. A fixed bias voltage would not track — and that invites thermal runaway (below).',
      },
      { type: 'text', md: '## Heat, heat sinks and thermal runaway' },
      {
        type: 'text',
        md:
          'Every watt that does not reach the load is dissipated in the transistors, and it must flow out of the tiny silicon junction, through the case, into a [[heat sink]] and finally into the air. Each step resists the flow of heat. A **thermal resistance** θ, in °C per watt, says how many degrees of temperature difference it takes to push one watt across that step. In series, they simply add — exactly like resistors carrying a current.',
      },
      { type: 'figure', svg: thermalSvg(), caption: 'Thermal path of a power transistor. The dissipated power flows like a current through three thermal resistances in series: junction-to-case (fixed by the transistor), case-to-sink (the insulating washer and thermal compound) and sink-to-ambient (the heat sink’s size and air flow).' },
      {
        type: 'formula',
        tex: 'T_J = T_A + P_D\\,(\\theta_{JC} + \\theta_{CS} + \\theta_{SA})',
        caption: 'Junction temperature of a transistor on a heat sink',
        where: [
          ['T_J, T_A', 'junction and ambient (air) temperature (°C)'],
          ['P_D', 'power dissipated in the transistor (W)'],
          ['\\theta_{JC}, \\theta_{CS}, \\theta_{SA}', 'thermal resistances junction-to-case, case-to-sink, sink-to-air (°C/W)'],
        ],
      },
      {
        type: 'example',
        title: 'Does it need a heat sink?',
        figure: { svg: heatSinkSvg(false), caption: 'The two cases as given: one thermal resistance from junction to air, or three in series through the heat sink.' },
        problem: 'Each output transistor of the ±15 V stage above may dissipate 2.85 W. The transistor has $\\theta_{JC}$ = 1.5 °C/W and, with no heat sink, $\\theta_{JA}$ = 60 °C/W; its junction must stay below 150 °C. Inside the case the air is 40 °C. Find $T_J$ without a heat sink, and with one of $\\theta_{SA}$ = 8 °C/W mounted through a washer of $\\theta_{CS}$ = 0.5 °C/W.',
        steps: [
          'No heat sink: $T_J = 40 + 2.85 \\times 60 = 211$ °C — far too hot. The transistor would fail.',
          'With the heat sink: $\\theta_{total} = 1.5 + 0.5 + 8 = 10$ °C/W, so $T_J = 40 + 2.85 \\times 10 = 68.5$ °C.',
          'That leaves a big margin below 150 °C, which also keeps the transistor reliable for years.',
        ],
        answer: 'About 211 °C without a heat sink (fails); about 69 °C with it',
        solved: { svg: heatSinkSvg(true), caption: 'Each thermal resistance drops $P_D \\theta$ degrees, like a voltage drop: 4.3 °C inside the transistor, 1.4 °C across the washer and 22.8 °C from the heat sink to the air.' },
      },
      {
        type: 'text',
        md:
          '[[Thermal runaway]] is the danger lurking in every bipolar power stage. A warmer transistor needs less $V_{BE}$ for the same current, so at a fixed bias voltage its current *rises* as it heats. More current means more dissipation, more heat, still more current — a loop that can end only in destruction. The defenses are the ones used above: small **emitter resistors** (often 0.22–0.47 Ω) in series with each output emitter, which provide negative feedback against rising current; bias diodes or a “$V_{BE}$ multiplier” transistor **thermally coupled** to the output devices; and a generous heat sink.',
      },
      { type: 'figure', svg: runawaySvg(), caption: 'Thermal runaway is a loop that feeds itself, and each defense cuts it at a different place: 1 and 2 keep the current from rising, 3 keeps the extra power from raising the temperature.' },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Choosing the heat sink properly',
        md: 'The example used a single number for each thermal resistance. Real designs also need the worst-case ambient inside the box, the grease or insulating pad between case and sink, derating of the transistor’s power rating with temperature, and how long a burst of loud music lasts compared with the heat sink’s thermal time constant. The lesson on [heat, thermal resistance and heat sinks](#lesson-thermal-design) works through all of these, with a simulator for picking a heat sink.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Power amplifiers bite',
        md: '- Heat sinks on a working amplifier can reach 70–100 °C — hot enough to burn. Touch them only after switching off and letting them cool.\n- Never run an output stage without its heat sink, even “just for a test”: a transistor can overheat in seconds.\n- Larger amplifiers run from supplies of ±40 V or more and contain a power transformer fed from the 120 V AC line and large filter capacitors that stay charged after switch-off. Unplug the amplifier, wait, and check the capacitors with a meter before working inside; never open one that is still plugged in.\n- A fault that puts DC on the output can burn out a loudspeaker; good amplifiers include output protection.',
      },
      { type: 'text', md: '## Class C: tuned power for radio' },
      {
        type: 'text',
        md:
          'A [[class C amplifier]] biases its transistor *below* cutoff, so it conducts only in short pulses near the input peaks — less than half a cycle. The current is nothing like a sine wave, so class C is useless for audio. But in a radio transmitter the collector load is a **tuned LC circuit** resonant at the signal frequency. Each pulse kicks the tank, which rings like a struck bell and produces a clean sine at its resonant frequency, $f_r = 1/(2\\pi\\sqrt{LC})$. Because the transistor is either off or conducting with little voltage across it, efficiency can exceed 90 %. Class C stages also make good frequency multipliers: tune the tank to a harmonic of the input.',
      },
      { type: 'figure', svg: classCSvg(), caption: 'A class C stage and its waveforms. The transistor conducts only while the input is above the threshold, here for a third of each cycle, yet the collector voltage is a complete sine: the tank stores energy from each pulse and swings on by itself until the next one.' },
      { type: 'text', md: '## Class D: amplifying by switching' },
      { type: 'figure', svg: classDSvg(), caption: 'A [[class D amplifier]]: the audio is turned into a fast stream of pulses whose width follows the signal, the output transistors simply switch, and a low-pass filter recovers the audio. (A real amplifier switches hundreds of times per audio cycle; 14 are drawn here.)' },
      {
        type: 'text',
        md:
          'A transistor wastes almost nothing when it is fully off (no current) or fully on (almost no voltage). It is the in-between states that create heat — and linear amplifiers live in between. A **class D** amplifier never does. It compares the audio with a fast triangle wave (hundreds of kilohertz) to produce **pulse-width modulation** (PWM): a square wave whose duty cycle follows the audio. Power MOSFETs switch the supply to the load according to those pulses, and an LC low-pass filter averages them back into a smooth audio signal. Efficiencies of 90 % or more are normal, which is why phones, smart speakers, car audio and most modern high-power amplifiers use class D — they need small heat sinks or none at all.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Why does a class D amplifier waste so little power in its output transistors?',
          choices: [
            'Because it runs at a low supply voltage',
            'Because each transistor is either fully off (no current) or fully on (almost no voltage), so $V \\times I$ is always small',
            'Because it has no load resistance',
            'Because the triangle wave cancels the losses',
          ],
          answer: 1,
          explain: 'Dissipation is $v_{CE} \\times i_C$ (or $v_{DS} \\times i_D$). In a switch one of the two is always nearly zero. The filter, not the transistor, turns the pulses back into audio.',
        },
      },
      {
        type: 'reveal',
        title: 'Why not use class D for everything?',
        md: 'Switching at hundreds of kilohertz creates electromagnetic interference that must be filtered and shielded. The output filter adds cost and its components affect the sound, and the pulse timing must be very precise for low distortion. Class AB is still used where the simplest, quietest design matters more than efficiency, and class A survives in small-signal stages and some specialist audio gear.',
      },
      {
        type: 'keypoints',
        items: [
          'Classes by conduction angle: A 360°, AB just over 180°, B 180°, C under 180°; class D switches.',
          'Class A: linear but wasteful — at most 25 % (resistive load) or 50 % (transformer); the transistor runs hottest with no signal.',
          'Class B push-pull: $P_{out} = V_p^2/2R_L$, $P_{DC} = 2V_{CC}V_p/\\pi R_L$, $\\eta = \\frac{\\pi}{4}V_p/V_{CC}$ ≤ 78.5 %; each transistor dissipates at most $V_{CC}^2/\\pi^2 R_L$.',
          'Crossover distortion comes from the 0.7 V dead zone of class B; a small bias from two diodes (class AB) removes it.',
          '$T_J = T_A + P_D\\sum\\theta$. Heat sinks keep junctions cool; thermal runaway is prevented by emitter resistors and thermally coupled bias.',
          'Class C uses a tuned tank (RF, > 90 %); class D uses PWM switching and an LC filter (≥ 90 %).',
        ],
      },
    ],
    quiz: [
      {
        type: 'match',
        q: 'Match each amplifier class with its conduction angle.',
        pairs: [
          ['Class A', '360°'],
          ['Class AB', 'between 180° and 360°'],
          ['Class B', '180°'],
          ['Class C', 'less than 180°'],
        ],
        explain: 'The less of the cycle the transistor conducts, the more efficient — and the less linear — a single device is.',
      },
      {
        type: 'numeric',
        q: 'A class B push-pull stage on ±20 V supplies delivers 16 V peak into a 4 Ω load. What output power does it deliver?',
        answer: 32,
        calc: '16^2/(2*4)',
        unit: 'W',
        tolerance: 0.01,
        explain: '$P_{out} = V_p^2/2R_L = 16^2/8 = 32$ W.',
      },
      {
        type: 'numeric',
        q: 'What is the worst-case dissipation **per transistor** in a class B push-pull stage on ±20 V driving 4 Ω?',
        answer: 10.13,
        calc: '20^2/(pi^2*4)',
        unit: 'W',
        tolerance: 0.02,
        explain: '$P_{D(max)} = V_{CC}^2/(\\pi^2 R_L) = 400/(9.87 \\times 4) = 10.1$ W, reached at $V_p = 2 \\times 20/\\pi = 12.7$ V.',
      },
      {
        type: 'tf',
        q: 'In a class B push-pull stage, each transistor dissipates the most power when the amplifier delivers its full output.',
        answer: false,
        explain: 'The dissipation peaks at about $V_p = 2V_{CC}/\\pi$ (64 % of full swing). At full output more of the supply power goes to the load.',
      },
      {
        type: 'mcq',
        q: 'What causes crossover distortion?',
        choices: [
          'The coupling capacitor is too small',
          'Neither transistor conducts while the input is within about ±0.7 V of zero',
          'Both transistors conduct at once',
          'The load resistance is too high',
        ],
        answer: 1,
        explain: 'With the bases joined (class B), each transistor needs about 0.7 V of $V_{BE}$ before it conducts, so a small band around each zero crossing is lost.',
      },
      {
        type: 'multi',
        q: 'Which measures help prevent thermal runaway in a bipolar push-pull stage? Select all that apply.',
        choices: ['Small resistors in series with the output emitters', 'Bias diodes mounted on the output transistors’ heat sink', 'A larger heat sink', 'Increasing the bias voltage between the bases'],
        answer: [0, 1, 2],
        explain: 'Emitter resistors give negative feedback against rising current, thermally coupled diodes reduce the bias as the transistors warm, and a better heat sink keeps them cooler. More bias raises the idle current — and the heat.',
      },
      {
        type: 'numeric',
        q: 'A transistor dissipates 15 W. Its thermal resistances are $\\theta_{JC}$ = 1.2 °C/W, $\\theta_{CS}$ = 0.4 °C/W and $\\theta_{SA}$ = 3 °C/W, and the air is at 35 °C. What is the junction temperature?',
        answer: 104,
        calc: '35+15*(1.2+0.4+3)',
        unit: '°C',
        tolerance: 0.02,
        explain: '$T_J = 35 + 15 \\times (1.2 + 0.4 + 3) = 35 + 69 = 104$ °C.',
      },
      {
        type: 'order',
        q: 'Order these amplifier classes from the **lowest** to the **highest** best-case efficiency.',
        items: ['Class A (resistive load)', 'Class A (transformer-coupled)', 'Class B', 'Class D'],
        explain: '25 %, 50 %, 78.5 % and over 90 %. (Class C is also above 90 % but is used only with tuned loads.)',
      },
      { type: 'gen', exercise: 'amp-class-b-power' },
      { type: 'gen', exercise: 'amp-class-a-eff' },
    ],
  });
})();
