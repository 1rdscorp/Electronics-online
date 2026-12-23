/* Lesson: Transistor biasing (Analog → Semiconductor devices, Stage 2). DC operating point only;
 * small-signal AC gain belongs to the amplifier lessons. */
(function () {
  'use strict';
  const F = EL.dev2Kit.fig;
  const r2 = (v, d) => v.toFixed(d == null ? 2 : d);

  /* One NPN bias circuit, drawn from its origin (ox, oy) in a cell about 250 high.
   * kind: base | divider | emitter | cfb. v: value texts {vcc, rb, rc, re, r1, r2, vee} (all optional).
   * g: {xl, xq} x offsets of the left branch and of the transistor. Returns the node points {b, c, e, xl, yR, yG}. */
  function biasCkt(b, kind, ox, oy, v, g) {
    v = v || {};
    g = g || {};
    const C = b.C;
    const yR = oy + 36, yG = oy + 218;
    const xL = ox + (g.xl || 62);
    const q = b.bjt(ox + (g.xq || 124), oy + 127, { s: 20 });
    const cx = q.c[0];
    const lab = (x, y, name, val, a) => {
      b.text(x, val ? y - 3 : y + 4, name, { a, sz: 13 });
      if (val) b.text(x, y + 13, val, { a, sz: 12, c: C.muted, b: 0 });
    };
    // supply rail and collector resistor
    b.line(kind === 'emitter' || kind === 'cfb' ? cx - 22 : xL - 12, yR, cx + 22, yR, { w: 2.6, c: C.ink });
    b.text(kind === 'emitter' || kind === 'cfb' ? cx : (xL + cx) / 2, yR - 9, v.vcc || '+V_{CC}', { sz: 13, c: C.pos });
    if (kind === 'cfb') {
      const yF = oy + 86;
      b.res(cx, yR, cx, yF, { len: 34 });
      lab(cx + 13, (yR + yF) / 2, 'R_{C}', v.rc, 'l');
      b.line(cx, yF, cx, q.c[1]);
      b.dot(cx, yF);
      b.res(cx, yF, xL, yF, { len: 38 });
      b.text(cx - 15, yF - 13, 'R_{B}' + (v.rb ? '  ' + v.rb : ''), { a: 'r', sz: 13 });
      b.wire([[xL, yF], [xL, q.b[1]], q.b]);
    } else {
      b.res(cx, yR, cx, q.c[1], { len: 38 });
      lab(cx + 13, (yR + q.c[1]) / 2, 'R_{C}', v.rc, 'l');
    }
    if (kind === 'base') {
      b.res(xL, yR, xL, q.b[1], { len: 40 });
      lab(xL - 13, (yR + q.b[1]) / 2, 'R_{B}', v.rb, 'r');
      b.line(xL, q.b[1], q.b[0], q.b[1]);
    }
    if (kind === 'divider') {
      b.res(xL, yR, xL, q.b[1], { len: 40 });
      lab(xL - 13, (yR + q.b[1]) / 2, 'R_{1}', v.r1, 'r');
      b.res(xL, q.b[1], xL, yG, { len: 40 });
      lab(xL - 13, (q.b[1] + yG) / 2, 'R_{2}', v.r2, 'r');
      b.line(xL, q.b[1], q.b[0], q.b[1]);
      b.dot(xL, q.b[1]);
      b.gnd(xL, yG);
    }
    if (kind === 'emitter') {
      b.res(xL, q.b[1], xL, yG, { len: 40 });
      lab(xL - 13, (q.b[1] + yG) / 2, 'R_{B}', v.rb, 'r');
      b.line(xL, q.b[1], q.b[0], q.b[1]);
      b.gnd(xL, yG);
    }
    // emitter side
    if (kind === 'divider' || kind === 'emitter') {
      b.res(cx, q.e[1], cx, yG, { len: 36 });
      lab(cx + 13, (q.e[1] + yG) / 2, 'R_{E}', v.re, 'l');
      if (kind === 'divider') b.gnd(cx, yG);
      else {
        b.line(cx - 22, yG, cx + 22, yG, { w: 2.6, c: C.ink });
        b.text(cx, yG + 18, v.vee || '−V_{EE}', { sz: 13, c: C.neg });
      }
    } else {
      b.line(cx, q.e[1], cx, yG);
      b.gnd(cx, yG);
    }
    return { b: q.b, c: q.c, e: q.e, cx, xL, yR, yG };
  }

  // Flat collector curves with a saturation knee: I_C (mA) for base current ib (µA), gain beta, at V_CE = v.
  const icCurve = (ib, beta) => (v) => (ib * beta / 1000) * (1 - Math.exp(-v / 0.15));

  // DC load line of the lesson's first circuit (12 V, 3.3 kΩ) over the collector curves, with the circuit beside it.
  function loadLineSvg() {
    const VCC = 12, RC = 3.3, BETA = 100;
    const isat = VCC / RC;
    const b = F(744, 356, 'Left: an NPN transistor with a 3.3 kilohm collector resistor to a 12 volt supply and its emitter grounded. Right: collector current against collector–emitter voltage. The DC load line runs from 3.64 milliamps on the current axis, the saturation end, to 12 volts on the voltage axis, the cutoff end. It crosses the curve for 20 microamps of base current at the Q-point, 5.4 volts and 2 milliamps. With 10 microamps Q slides down to 8.7 volts; with 30 microamps up to 2.1 volts; with 40 microamps the transistor is saturated');
    const C = b.C;
    b.panel(4, 4, 212, 348, 'The circuit');
    b.panel(224, 4, 516, 348, 'Its load line on the collector curves');
    // circuit
    const q = b.bjt(120, 190, { s: 22 });
    b.rail(q.c[0], 62, '+12 V', { dx: 38 });
    b.res(q.c[0], 66, q.c[0], q.c[1], { len: 44 });
    b.text(q.c[0] + 14, 108, 'R_{C}', { a: 'l', sz: 13 });
    b.text(q.c[0] + 14, 124, '3.3 kΩ', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.line(q.e[0], q.e[1], q.e[0], 250);
    b.gnd(q.e[0], 250);
    b.line(40, 190, q.b[0], 190);
    b.term(36, 190);
    b.cur(48, 178, 80, 178);
    b.text(62, 168, 'I_{B}', { sz: 13, c: C.analog });
    b.cur(q.c[0] - 13, 132, q.c[0] - 13, 158);
    b.text(q.c[0] - 21, 149, 'I_{C}', { a: 'r', sz: 13, c: C.analog });
    b.text(q.c[0] + 14, 186, 'V_{CE}', { a: 'l', sz: 13, c: C.accent });
    b.arrow(q.c[0] + 30, 196, q.c[0] + 30, 222, { c: C.accent, w: 1.6, head: 6 });
    b.arrow(q.c[0] + 30, 170, q.c[0] + 30, 160, { c: C.accent, w: 1.6, head: 6 });
    b.text(110, 300, 'V_{CE} = V_{CC} − I_{C} R_{C}', { sz: 13 });
    b.text(110, 320, 'the line the circuit allows', { sz: 12, c: C.muted, b: 0 });
    // plot
    const R = { x: 290, y: 62, w: 386, h: 228 };
    const X = (v) => R.x + (v / 13) * R.w, Y = (i) => R.y + R.h - (i / 4.6) * R.h;
    b.area([[X(0), Y(0)], [X(0.5), Y(0)], [X(0.5), Y(4.6)], [X(0), Y(4.6)]], { c: C.bad, op: 0.12 });
    b.area([[X(0), Y(0)], [X(13), Y(0)], [X(13), Y(0.12)], [X(0), Y(0.12)]], { c: C.muted, op: 0.2 });
    const P = b.axes(R, { x0: 0, x1: 13, y0: 0, y1: 4.6, xt: [2, 4, 6, 8, 10, 12], yt: [1, 2, 3, 4], yl: 'I_{C}, mA' });
    b.text(R.x + R.w + 6, P.Y(0) + 4, 'V_{CE}, V', { a: 'l', sz: 12.5 });
    [10, 20, 30, 40].forEach((ib) => {
      b.curve(icCurve(ib, BETA), P, 0, 13, { c: ib === 20 ? C.ink : C.muted, w: ib === 20 ? 2 : 1.5, n: 500 });
      b.text(R.x + R.w + 6, P.Y((ib * BETA) / 1000) + 4, ib + ' µA', { a: 'l', sz: 12, c: ib === 20 ? C.ink : C.muted, b: ib === 20 ? 1 : 0 });
    });
    b.text(R.x + R.w + 6, P.Y(4.4) + 4, 'I_{B} =', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.line(P.X(0), P.Y(isat), P.X(VCC), P.Y(0), { c: C.analog, w: 2.8 });
    b.mark(P.X(0), P.Y(isat), { r: 4.5 });
    b.mark(P.X(VCC), P.Y(0), { r: 4.5 });
    b.text(P.X(0.75), P.Y(4.27), 'saturation end: I_{C(sat)} = 12 V / 3.3 kΩ = ' + r2(isat) + ' mA', { a: 'l', sz: 12.5, c: C.analog, halo: 1 });
    b.text(R.x + R.w + 30, P.Y(0) + 38, 'cutoff end: V_{CE(off)} = V_{CC} = 12 V', { a: 'r', sz: 12.5, c: C.analog });
    // operating points for 10, 20 and 30 µA (flat part of the curves)
    [10, 30].forEach((ib) => {
      const i = (ib * BETA) / 1000;
      b.ring(P.X(VCC - i * RC), P.Y(i));
    });
    const iq = (20 * BETA) / 1000, vq = VCC - iq * RC;
    b.wire([[P.X(vq), P.Y(0)], [P.X(vq), P.Y(iq)], [P.X(0), P.Y(iq)]], { c: C.analog, w: 1.3, dash: '3 4' });
    b.mark(P.X(vq), P.Y(iq), { r: 6 });
    b.text(P.X(vq) + 10, P.Y(iq) - 10, 'Q: ' + r2(vq, 1) + ' V, ' + r2(iq, 1) + ' mA', { a: 'l', sz: 13, halo: 1 });
    b.text(P.X(10.5), P.Y(1.5), 'ACTIVE REGION', { sz: 12, c: C.muted });
    b.text(P.X(0.62), P.Y(1.5), 'SATURATION', { a: 'l', sz: 12, c: C.bad, halo: 1 });
    b.text(R.x, P.Y(0) + 38, 'CUTOFF: I_{C} ≈ 0', { a: 'l', sz: 12, c: C.muted });
    return b.svg();
  }

  // Where Q sits decides how far the collector voltage can swing: three positions on the same stage (12 V, 3.3 kΩ).
  function swingSvg() {
    const VCC = 12, RC = 3.3, VSAT = 0.2, AMP = 4.5;
    const b = F(744, 262, 'Collector voltage against time for the same stage with three Q-points and the same signal. With Q in the middle at 6 volts the voltage swings cleanly between 1.5 and 10.5 volts. With Q at 2.5 volts, near saturation, the bottoms of the wave are cut off at 0.2 volts. With Q at 9.5 volts, near cutoff, the tops are cut off at the 12 volt supply');
    const C = b.C;
    [['Q in the middle: clean', 6, C.good], ['Near saturation: bottoms cut', 2.5, C.bad], ['Near cutoff: tops cut', 9.5, C.bad]].forEach(([title, vq, col], k) => {
      const ox = 4 + k * 248;
      b.panel(ox, 4, 240, 254, title, { c: col });
      const R = { x: ox + 44, y: 58, w: 176, h: 150 };
      const P = b.axes(R, { x0: 0, x1: 2, y0: 0, y1: 15, xt: [], yt: [4, 8, 12], yl: 'V_{CE}, V', grid: false });
      b.line(R.x, P.Y(VCC), R.x + R.w, P.Y(VCC), { c: C.muted, w: 1.3, dash: '5 4' });
      b.line(R.x, P.Y(VSAT), R.x + R.w, P.Y(VSAT), { c: C.muted, w: 1.3, dash: '5 4' });
      b.line(R.x, P.Y(vq), R.x + R.w, P.Y(vq), { c: C.analog, w: 1.2, dash: '2 4' });
      // the signal moves the collector current; the resistor and the two ends of the load line limit it
      const iq = (VCC - vq) / RC, ia = AMP / RC;
      const v = (t) => VCC - RC * Math.max(0, Math.min((VCC - VSAT) / RC, iq + ia * Math.sin(2 * Math.PI * t)));
      b.curve((t) => VCC - RC * (iq + ia * Math.sin(2 * Math.PI * t)), P, 0, 2, { c: C.muted, w: 1.3, dash: '3 3', n: 240 });
      b.curve(v, P, 0, 2, { c: C.accent, w: 2.6, n: 400 });
      b.text(R.x + 5, P.Y(VCC) - 6, 'cutoff', { a: 'l', sz: 12, c: C.muted, b: 0 });
      b.text(R.x + R.w, P.Y(0) + 17, 'saturation, 0.2 V', { a: 'r', sz: 12, c: C.muted, b: 0 });
      b.text(R.x + 4, P.Y(0) + 17, 'time', { a: 'l', sz: 12, c: C.muted, b: 0 });
      b.text(ox + 120, 246, 'Q at V_{CE} = ' + vq + ' V, I_{C} = ' + r2(iq, 1) + ' mA', { sz: 12.5, c: C.analog });
    });
    return b.svg();
  }

  // The base-bias example: the circuit, and its two Q-points (β = 100 and β = 300) on the 12 V / 2.2 kΩ load line.
  function baseBiasSvg(solved) {
    const VCC = 12, RB = 470, RC = 2.2;
    const ib = ((VCC - 0.7) / RB) * 1000; // µA
    const isat = VCC / RC;
    if (!solved) {
      const g = F(300, 276, 'The base-bias circuit of the example: 470 kilohms from the 12 volt supply to the base, 2.2 kilohms in the collector, emitter grounded');
      biasCkt(g, 'base', 40, 10, { vcc: '+12 V', rb: '470 kΩ', rc: '2.2 kΩ' }, { xl: 70, xq: 136 });
      g.text(150, 266, 'β = 100, then β = 300', { sz: 12.5, c: g.C.muted, b: 0 });
      return g.svg();
    }
    const b = F(744, 340, 'Left: the base-bias circuit of the example, 470 kilohms from the 12 volt supply to the base and 2.2 kilohms in the collector; the base current is 24 microamps. Right: its load line from 5.45 milliamps to 12 volts. With a gain of 100 the Q-point is at 6.7 volts and 2.4 milliamps, near the middle. With a gain of 300 the transistor would need 7.2 milliamps, more than the circuit allows, so the Q-point is pinned at the saturation end');
    const C = b.C;
    b.panel(4, 4, 232, 332, 'The example circuit');
    b.panel(244, 4, 496, 332, 'One base current, two transistors');
    const n = biasCkt(b, 'base', 22, 32, { vcc: '+12 V', rb: '470 kΩ', rc: '2.2 kΩ' }, { xl: 70, xq: 136 });
    b.cur(n.xL + 12, n.b[1] - 12, n.b[0] - 2, n.b[1] - 12);
    b.text(n.b[0] + 4, n.b[1] + 21, 'I_{B} = ' + Math.round(ib) + ' µA', { a: 'r', sz: 12.5, c: C.analog });
    b.text(120, 292, 'I_{B} = (12 V − 0.7 V) / 470 kΩ', { sz: 12.5 });
    b.text(120, 310, 'the same for any β', { sz: 12, c: C.muted, b: 0 });
    const R = { x: 306, y: 62, w: 372, h: 214 };
    const X = (v) => R.x + (v / 13) * R.w, Y = (i) => R.y + R.h - (i / 8) * R.h;
    b.area([[X(0), Y(0)], [X(0.5), Y(0)], [X(0.5), Y(8)], [X(0), Y(8)]], { c: C.bad, op: 0.12 });
    const P = b.axes(R, { x0: 0, x1: 13, y0: 0, y1: 8, xt: [2, 4, 6, 8, 10, 12], yt: [2, 4, 6, 8], xl: 'V_{CE}, V', yl: 'I_{C}, mA' });
    b.curve(icCurve(ib, 100), P, 0, 13, { c: C.ink, w: 2, n: 500 });
    b.curve(icCurve(ib, 300), P, 0, 13, { c: C.ink, w: 2, n: 500 });
    b.text(R.x + R.w - 4, P.Y((ib * 100) / 1000) - 7, 'β = 100: I_{C} = ' + r2(ib / 10, 1) + ' mA', { a: 'r', sz: 12.5, halo: 1 });
    b.text(R.x + R.w - 4, P.Y((ib * 300) / 1000) - 7, 'β = 300 asks for ' + r2((ib * 3) / 10, 1) + ' mA', { a: 'r', sz: 12.5, halo: 1 });
    b.line(P.X(0), P.Y(isat), P.X(VCC), P.Y(0), { c: C.analog, w: 2.8 });
    const i1 = ib / 10, v1 = VCC - i1 * RC;
    b.wire([[P.X(v1), P.Y(0)], [P.X(v1), P.Y(i1)]], { c: C.analog, w: 1.3, dash: '3 4' });
    b.mark(P.X(v1), P.Y(i1), { r: 6 });
    b.text(P.X(v1) - 10, P.Y(i1) + 21, 'Q: ' + r2(v1, 1) + ' V, ' + r2(i1, 1) + ' mA', { a: 'r', sz: 13, halo: 1 });
    // β = 300: where the load line meets the knee of the higher curve
    let lo = 0, hi = 2;
    for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (icCurve(ib, 300)(m) < (VCC - m) / RC) lo = m; else hi = m; }
    b.mark(P.X(lo), P.Y((VCC - lo) / RC), { r: 6, c: C.bad });
    b.text(P.X(0.9), P.Y(6.55), 'Q: saturated,', { a: 'l', sz: 13, c: C.bad, halo: 1 });
    b.text(P.X(0.9), P.Y(6.55) + 17, r2(isat) + ' mA, about 0.2 V', { a: 'l', sz: 12.5, c: C.bad, halo: 1 });
    b.text(P.X(0.9), P.Y(1.0), 'load line: 12 V, 2.2 kΩ', { a: 'l', sz: 12.5, c: C.analog });
    return b.svg();
  }

  // Voltage-divider bias in three steps (no values: the worked example follows).
  function dividerStepsSvg() {
    const b = F(700, 290, 'Voltage-divider bias. Resistors R1 and R2 from the supply to ground set the base voltage. The emitter is 0.7 volts below the base. The emitter voltage across R_E sets the emitter current, which is very nearly the collector current. The gain of the transistor does not appear');
    const C = b.C;
    const n = biasCkt(b, 'divider', 20, 14, {}, { xl: 78, xq: 172 });
    const step = (x, y, k) => {
      b.circle(x, y, 10, { fill: C.accent, c: 'none', w: 0 });
      b.text(x, y + 4.5, String(k), { sz: 13, c: C.bg, b: 2 });
    };
    step(n.xL + 22, n.b[1] - 16, 1);
    step(n.cx - 22, n.e[1] + 6, 2);
    step(n.cx - 22, n.e[1] + 44, 3);
    b.text(n.xL + 36, n.b[1] - 11, 'V_{B}', { a: 'l', sz: 13, c: C.accent });
    b.text(n.cx + 13, n.e[1] + 2, 'V_{E}', { a: 'l', sz: 13, c: C.accent });
    b.cur(n.cx - 13, n.c[1] - 40, n.cx - 13, n.c[1] - 12);
    b.text(n.cx - 21, n.c[1] - 22, 'I_{C}', { a: 'r', sz: 13, c: C.analog });
    const x0 = 318;
    const row = (y, k, head, tex, note) => {
      step(x0, y - 5, k);
      b.text(x0 + 20, y, head, { a: 'l', sz: 13.5 });
      b.text(x0 + 20, y + 20, tex, { a: 'l', sz: 13, c: C.accent });
      if (note) b.text(x0 + 20, y + 38, note, { a: 'l', sz: 12, c: C.muted, b: 0 });
    };
    row(52, 1, 'The divider fixes the base voltage', 'V_{B} = V_{CC} × R_{2} / (R_{1} + R_{2})', 'as long as the base takes little of its current');
    row(128, 2, 'The emitter sits one diode drop lower', 'V_{E} = V_{B} − 0.7 V');
    row(186, 3, 'R_{E} turns that voltage into a current', 'I_{C} ≈ I_{E} = V_{E} / R_{E}');
    b.text(x0 - 10, 258, 'β appears nowhere: four resistors and V_{CC} set the Q-point.', { a: 'l', sz: 13, c: C.good });
    return b.svg();
  }

  // The divider-biased stage of the worked example: as given, or with the results of the quick method.
  function dividerExampleSvg(solved) {
    const b = F(solved ? 620 : 320, 290, solved
      ? 'The divider-biased stage of the example with its results: base 2.11 volts, emitter 1.41 volts, collector 7.35 volts, collector current 1.41 milliamps and 5.9 volts from collector to emitter'
      : 'The divider-biased stage of the example: 47 kilohms and 10 kilohms from the 12 volt supply to ground feed the base, 3.3 kilohms in the collector and 1 kilohm in the emitter');
    const C = b.C;
    const n = biasCkt(b, 'divider', 20, 14, { vcc: '+12 V', r1: '47 kΩ', r2: '10 kΩ', rc: '3.3 kΩ', re: '1 kΩ' }, { xl: 90, xq: 160 });
    if (!solved) {
      b.text(160, 282, 'β = 150 (at least 100)', { sz: 12.5, c: C.muted, b: 0 });
      return b.svg();
    }
    // rounded at each step, as the worked example does
    const VB = +r2((12 * 10) / 57), VE = +r2(VB - 0.7), IC = VE / 1, VC = +r2(12 - IC * 3.3);
    const tag = (x, y, s, a) => b.text(x, y, s, { a, sz: 12.5, c: C.accent, halo: 1 });
    tag(n.xL - 9, n.b[1] + 4, 'V_{B} = ' + r2(VB) + ' V', 'r');
    tag(n.cx + 10, n.c[1] + 3, 'V_{C} = ' + r2(VC) + ' V', 'l');
    tag(n.cx + 10, n.e[1] + 5, 'V_{E} = ' + r2(VE) + ' V', 'l');
    b.dot(n.cx, n.c[1], { c: C.accent });
    b.dot(n.cx, n.e[1], { c: C.accent });
    const x0 = 330;
    b.lines(x0, 70, ['V_{B} = 12 V × 10 / (47 + 10) = ' + r2(VB) + ' V', 'V_{E} = ' + r2(VB) + ' V − 0.7 V = ' + r2(VE) + ' V'], { a: 'l', sz: 13, c: C.accent, lh: 24 });
    b.text(x0, 126, 'I_{C} ≈ I_{E} = ' + r2(VE) + ' V / 1 kΩ = ' + r2(IC) + ' mA', { a: 'l', sz: 13, c: C.analog });
    b.lines(x0, 158, ['V_{C} = 12 V − ' + r2(IC) + ' mA × 3.3 kΩ = ' + r2(VC) + ' V', 'V_{CE} = ' + r2(VC) + ' − ' + r2(VE) + ' = ' + r2(VC - VE, 1) + ' V'], { a: 'l', sz: 13, c: C.accent, lh: 24 });
    b.text(x0, 222, 'well away from 0.2 V and from 12 V:', { a: 'l', sz: 12.5, c: C.good });
    b.text(x0, 240, 'the active region', { a: 'l', sz: 12.5, c: C.good });
    return b.svg();
  }

  // The four bias circuits, each designed for about 2 mA at β = 100, and what a transistor with β = 300 does to them.
  function biasFigure() {
    const VCC = 12, VBE = 0.7;
    const list = [
      { kind: 'base', title: 'Base bias', v: { vcc: '+12 V', rb: '560 kΩ', rc: '2.2 kΩ' },
        ic: (be) => Math.min((be * (VCC - VBE)) / 560, VCC / 2.2) },
      { kind: 'cfb', title: 'Collector feedback', v: { vcc: '+12 V', rb: '330 kΩ', rc: '2.2 kΩ' },
        ic: (be) => (VCC - VBE) / (2.2 + 330 / be) },
      { kind: 'divider', title: 'Voltage divider', v: { vcc: '+12 V', r1: '33 kΩ', r2: '10 kΩ', rc: '2.2 kΩ', re: '1 kΩ' },
        ic: (be) => (be * ((VCC * 10) / 43 - VBE)) / ((33 * 10) / 43 + (be + 1) * 1) },
      { kind: 'emitter', title: 'Emitter bias', v: { vcc: '+12 V', rb: '10 kΩ', rc: '2.2 kΩ', re: '5.6 kΩ', vee: '−12 V' },
        ic: (be) => ((be / (be + 1)) * (12 - VBE)) / (5.6 + 10 / (be + 1)) },
    ];
    const b = F(752, 462, 'The four bias circuits, base bias, collector-feedback bias, voltage-divider bias and emitter bias, each designed for about 2 milliamps with a gain of 100. With a gain of 300 instead, base bias goes into saturation at 5.45 milliamps, collector feedback rises to 3.4 milliamps, voltage-divider bias moves only from 1.92 to 2.03 milliamps and emitter bias from 1.96 to 2.00 milliamps');
    const C = b.C;
    list.forEach((it, k) => {
      const ox = 4 + k * 187;
      b.panel(ox, 4, 181, 286, it.title);
      biasCkt(b, it.kind, ox, 28, it.v, it.kind === 'cfb' ? { xl: 30, xq: 112 } : { xl: 66, xq: 118 });
    });
    // the same four with a transistor of three times the gain
    b.panel(4, 298, 744, 160, 'Swap in a transistor with three times the gain: where does I_{C} go?');
    const x0 = 196, x1 = 566, X = (i) => x0 + (i / 6) * (x1 - x0);
    [0, 1, 2, 3, 4, 5, 6].forEach((i) => {
      b.line(X(i), 338, X(i), 432, { c: C.grid, w: 1 });
      b.text(X(i), 448, i + (i === 6 ? ' mA' : ''), { sz: 11.5, c: C.muted, b: 0, mono: 1 });
    });
    b.ring(X(4.6), 324, { c: C.ink });
    b.text(X(4.6) + 9, 328, 'β = 100', { a: 'l', sz: 12 });
    b.mark(X(5.6) + 12, 324, { c: C.ink, r: 4.5 });
    b.text(X(5.6) + 21, 328, 'β = 300', { a: 'l', sz: 12 });
    list.forEach((it, k) => {
      const y = 350 + k * 24;
      const a = it.ic(100), d = it.ic(300);
      const sat = it.kind === 'base';
      const col = k === 0 ? C.bad : k === 1 ? C.warn : C.good;
      b.text(x0 - 14, y + 4, it.title, { a: 'r', sz: 12.5 });
      b.line(X(a), y, X(d), y, { c: col, w: 3 });
      b.mark(X(d), y, { c: col, r: 4.5 });
      b.ring(X(a), y, { c: col });
      b.text(x1 + 14, y + 4, r2(a) + ' → ' + r2(d) + ' mA' + (sat ? ': saturated' : ':  +' + Math.round((d / a - 1) * 100) + ' %'), { a: 'l', sz: 12.5, c: col });
    });
    return b.svg();
  }

  // The switch at the two ends of its load line: cutoff and saturation (no values: the worked example follows).
  function switchSvg() {
    const b = F(744, 276, 'A transistor switch in its two states. Input low: no base current, the transistor is cut off and acts as an open switch, no load current flows and the whole supply voltage is across the transistor. Input high: plenty of base current, the transistor is saturated and acts as a closed switch, the load carries its full current and only about 0.2 volts is left across the transistor');
    const C = b.C;
    const one = (ox, on) => {
      b.panel(ox, 4, 364, 268, on ? 'Input high: ON (saturation)' : 'Input low: OFF (cutoff)', { c: on ? C.good : C.muted });
      const q = b.bjt(ox + 150, 176, { s: 22 });
      const cx = q.c[0];
      b.rail(cx, 54, '+V_{CC}', { dx: 40 });
      b.line(cx, 58, cx, 74);
      b.rect(cx - 32, 74, 64, 38, { fill: C.panel, c: C.ink, w: 1.6, r: 6 });
      b.text(cx, 98, 'load', { sz: 13 });
      b.line(cx, 112, cx, q.c[1]);
      b.line(cx, q.e[1], cx, 224);
      b.gnd(cx, 224);
      b.res(ox + 44, 176, q.b[0], 176, { len: 40 });
      b.term(ox + 40, 176);
      b.text(ox + 40, 158, on ? 'high' : '0 V', { sz: 13, c: on ? C.pos : C.muted });
      b.text(ox + 84, 202, 'R_{B}', { sz: 13 });
      if (on) {
        b.cur(ox + 64, 162, ox + 104, 162);
        b.cur(cx - 13, 118, cx - 13, 144);
      }
      // what it amounts to
      b.text(ox + 214, 176, 'acts', { sz: 12.5, c: C.muted, b: 0 });
      b.text(ox + 214, 192, 'as', { sz: 12.5, c: C.muted, b: 0 });
      const ex = ox + 250;
      b.sw(ex, 140, ex, 220, { open: on ? 0 : 1, c: C.analog, lead: C.analog });
      b.text(ex + 8, 128, on ? 'a closed switch' : 'an open switch', { sz: 12.5, c: C.analog });
      b.lines(ex + 24, 158, on ? ['I_{B} well above', 'I_{C(sat)} / β_{min}', 'I_{C} = I_{C(sat)}', 'V_{CE} ≈ 0.2 V'] : ['I_{B} = 0', 'I_{C} ≈ 0', 'V_{CE} = V_{CC}'], { a: 'l', sz: 13, lh: 19 });
      b.text(ox + 182, 260, on ? 'almost no voltage across it: little heat' : 'no current through it: no heat', { sz: 12.5, c: C.muted, b: 0 });
    };
    one(4, false);
    one(376, true);
    return b.svg();
  }

  // DC readings of the divider-biased stage of the example: healthy, and with R_1 or R_2 open.
  function faultsSvg() {
    const b = F(750, 330, 'The divider-biased stage of the example, 47 and 10 kilohms on the base, 3.3 kilohms in the collector and 1 kilohm in the emitter on 12 volts, with its three DC voltages to ground. Healthy: base 2.0 volts, emitter 1.3 volts, collector 7.6 volts. R1 open: base and emitter at 0 volts and the collector at the full 12 volts, cutoff. R2 open: base 3.6 volts, emitter 2.9 volts and collector 3.1 volts, saturated');
    const C = b.C;
    const vals = { vcc: '+12 V', r1: '47 kΩ', r2: '10 kΩ', rc: '3.3 kΩ', re: '1 kΩ' };
    const one = (ox, title, col, vb, ve, vc, open, note1, note2) => {
      b.panel(ox, 4, 244, 322, title, { c: col });
      const n = biasCkt(b, 'divider', ox, 28, vals, { xl: 90, xq: 146 });
      const tag = (x, y, name, v, a) => b.text(x, y, name + ' = ' + v, { a, sz: 12.5, c: C.accent, halo: 1 });
      tag(n.xL - 9, n.b[1] + 4, 'V_{B}', vb, 'r');
      tag(n.cx + 10, n.c[1] + 3, 'V_{C}', vc, 'l');
      tag(n.cx + 10, n.e[1] + 5, 'V_{E}', ve, 'l');
      b.dot(n.cx, n.c[1], { c: C.accent });
      b.dot(n.cx, n.e[1], { c: C.accent });
      if (open) {
        const y = open === 1 ? (n.yR + n.b[1]) / 2 : (n.b[1] + n.yG) / 2;
        b.line(n.xL - 9, y - 9, n.xL + 9, y + 9, { c: C.bad, w: 2.8 });
        b.line(n.xL + 9, y - 9, n.xL - 9, y + 9, { c: C.bad, w: 2.8 });
        b.text(n.xL + 15, y + 4, 'open', { a: 'l', sz: 12.5, c: C.bad });
      }
      b.text(ox + 122, 290, note1, { sz: 12.5, c: col });
      b.text(ox + 122, 308, note2, { sz: 12, c: C.muted, b: 0 });
    };
    one(4, 'Healthy', C.good, '2.0 V', '1.3 V', '7.6 V', 0, 'V_{B} − V_{E} ≈ 0.7 V', 'V_{C} well between V_{E} and V_{CC}');
    one(253, 'R_{1} open: cutoff', C.bad, '0 V', '0 V', '12 V', 1, 'V_{C} = V_{CC}', 'no base drive, so no collector current');
    one(502, 'R_{2} open: saturated', C.bad, '3.6 V', '2.9 V', '3.1 V', 2, 'V_{C} ≈ V_{E}', 'too much base current: fully on');
    return b.svg();
  }

  EL.lesson({
    id: 'bjt-biasing',
    subcategory: 'semiconductors',
    title: 'Transistor biasing',
    summary: 'Setting a transistor’s DC operating point — the Q-point — so it works where you want: in the middle of the active region for an amplifier, or hard on and fully off for a switch.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Draw the DC load line, find the Q-point and recognize saturation and cutoff on it',
      'Analyze base bias and voltage-divider bias, and explain why divider bias barely depends on β',
      'Compare the stability of base, voltage-divider, emitter and collector-feedback bias',
      'Design a transistor switch: choose $R_B$ so the transistor saturates hard for the worst-case β, and protect it from inductive kick',
      'Locate common faults in a biased transistor stage from DC voltage readings',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 17, sections 17-1 DC Operation of BJTs (voltage-divider bias), 17-2 BJT Class A Amplifiers (DC load line and Q-point) and 17-4 The BJT as a Switch' },
      { book: 'grob', where: 'Chapter 28, sections 28-3 Transistor Operating Regions and 28-6 Transistor Biasing Techniques' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.2 Bipolar Transistors: biasing)' },
    ],
    tags: ['bias', 'Q-point', 'load line', 'voltage divider', 'saturation', 'cutoff', 'switch', 'troubleshooting'],
    blocks: [
      { type: 'text', md:
        'You met the transistor in [the BJT lesson](#lesson-bjt): a small base current controls a collector current about β times larger. But a transistor on its own does nothing useful — it needs DC voltages and currents set up around it first. That set-up is called **biasing**, and the resting state it produces is the **operating point** or [[Q-point]] (Q for *quiescent*, “at rest”).\n\n' +
        'Think of a swing. If you want it to move both ways when pushed, it must hang in the middle, not be jammed against one end. An amplifier is biased the same way: the Q-point sits in the middle of the [[active region]] so a signal can push the collector current up *and* down. A switch is the opposite — you bias it to sit firmly at one end ([[cutoff]], off) or the other ([[saturation]], on), never in between.\n\n' +
        'This lesson is all about the DC side: where the Q-point is, how to put it there, and how to keep it there when the transistor’s β changes. How a signal is then amplified is the subject of the amplifier lessons.' },

      { type: 'text', md:
        '## The DC load line\n\n' +
        'Take a transistor with a collector resistor $R_C$ to the supply $V_{CC}$ and its emitter grounded. Whatever the transistor does, Kirchhoff’s voltage law around the collector loop must hold:\n\n' +
        '$$V_{CE} = V_{CC} - I_C R_C$$\n\n' +
        'That is a straight line on a graph of $I_C$ against $V_{CE}$ — the [[DC load line]]. It shows every combination of collector current and voltage the *circuit* allows. Its two ends are easy to find:\n\n' +
        '* Transistor fully on (an ideal short, $V_{CE} = 0$): $I_{C(sat)} = V_{CC}/R_C$.\n' +
        '* Transistor fully off ($I_C = 0$): $V_{CE(off)} = V_{CC}$.\n\n' +
        'The *transistor* adds the second condition: its collector current is set by the base current. The Q-point is where the load line crosses the curve for the actual base current.' },
      { type: 'figure', svg: loadLineSvg(), caption: 'The DC load line for $V_{CC}$ = 12 V and $R_C$ = 3.3 kΩ, drawn over the collector curves of a transistor with β = 100. With $I_B$ = 20 µA the Q-point is near the middle. More base current slides Q up the line toward saturation (at 40 µA it is there); less slides it down toward cutoff.' },
      { type: 'formula', tex: 'V_{CE} = V_{CC} - I_C (R_C + R_E) \\qquad I_{C(sat)} = \\frac{V_{CC}}{R_C + R_E} \\qquad V_{CE(off)} = V_{CC}', caption: 'DC load line and its end points (with an emitter resistor $R_E$; set $R_E$ = 0 if there is none)', where: [['V_{CE}', 'collector–emitter voltage (V)'], ['V_{CC}', 'supply voltage (V)'], ['I_C', 'collector current (A); the emitter current is taken as equal'], ['R_C, R_E', 'collector and emitter resistors (Ω)'], ['I_{C(sat)}', 'collector current at the saturation end (A)'], ['V_{CE(off)}', 'collector–emitter voltage at cutoff (V)']] },
      { type: 'callout', kind: 'key', title: 'Saturation and cutoff on the line', md: '**Saturation**: Q is at the top end. The transistor is fully on, $V_{CE}$ is only about 0.1–0.3 V, and more base current cannot raise $I_C$ any further — the resistor limits it. **Cutoff**: Q is at the bottom end. $I_B$ = 0, $I_C$ ≈ 0 and the whole supply appears across the transistor. An amplifier is biased near the middle so the signal can swing both ways without hitting either end.' },
      { type: 'figure', svg: swingSvg(), caption: 'The same stage and the same signal with three Q-points. The collector voltage can never go above $V_{CC}$ (cutoff) or below about 0.2 V (saturation), so a Q-point near either end cuts off one side of the wave; the dashed line is what the signal asked for.' },

      { type: 'text', md:
        '## Base bias — simple but fragile\n\n' +
        'The simplest way to provide a base current is one resistor $R_B$ from the supply to the base: [[base bias]]. The base–emitter junction is a forward-biased diode, so about 0.7 V sits across it and the rest across $R_B$:' },
      { type: 'formula', tex: 'I_B = \\frac{V_{CC} - V_{BE}}{R_B} \\qquad I_C = \\beta I_B \\qquad V_{CE} = V_{CC} - I_C R_C', caption: 'Base bias (valid while the transistor is in the active region)', where: [['I_B', 'base current (A)'], ['V_{BE}', 'base–emitter voltage, about 0.7 V for silicon'], ['R_B', 'base resistor (Ω)'], ['\\beta', 'DC current gain $h_{FE}$']] },
      { type: 'example', title: 'Base bias with two different transistors', figure: { svg: baseBiasSvg(false), caption: 'The circuit as given.' }, problem: 'A base-biased stage has $V_{CC}$ = 12 V, $R_B$ = 470 kΩ and $R_C$ = 2.2 kΩ. Find the Q-point with a transistor whose β is 100, then with one whose β is 300 (both are legal for the same part number).', steps: [
        '$I_B = (12 - 0.7)/470\\text{ kΩ} = 24.0$ µA — the same for both transistors, because it depends only on $R_B$.',
        'β = 100: $I_C = 100 \\times 24.0$ µA $= 2.40$ mA, so $V_{CE} = 12 - 2.40\\text{ mA} \\times 2.2\\text{ kΩ} = 6.7$ V. A nicely centered Q-point.',
        'β = 300: the formula gives $I_C = 7.21$ mA and $V_{CE} = 12 - 15.9 = -3.9$ V — impossible. A negative answer means the transistor has **saturated**.',
        'In saturation the resistor limits the current: $I_C \\approx I_{C(sat)} = 12/2.2\\text{ kΩ} = 5.45$ mA and $V_{CE}$ ≈ 0.2 V.',
      ], answer: 'β = 100: $I_C$ = 2.4 mA, $V_{CE}$ = 6.7 V. β = 300: saturated, $I_C$ ≈ 5.45 mA, $V_{CE}$ ≈ 0.2 V. The same circuit behaves completely differently.',
        solved: { svg: baseBiasSvg(true), caption: 'The example on its load line. $R_B$ fixes the base current at 24 µA, and each transistor multiplies it by its own β. The β = 300 transistor asks for more current than the collector resistor can pass, so its Q-point is stuck at the saturation end.' } },
      { type: 'text', md:
        'That is the weakness of base bias: $I_C$ is directly proportional to β, and β is one of the least predictable numbers in electronics. It varies 3:1 or more between transistors of the same type, and it rises with temperature. Worse, a hotter transistor conducts more, which heats it further — in a power stage this can run away. Base bias is fine for a switch (where you *want* saturation) but poor for an amplifier.' },

      { type: 'text', md:
        '## Voltage-divider bias — the standard answer\n\n' +
        '[[Voltage-divider bias]] uses two resistors $R_1$ and $R_2$ to hold the **base voltage** steady, and an emitter resistor $R_E$. Now the base current no longer sets the collector current. Instead:\n\n' +
        '1. The divider fixes $V_B$.\n' +
        '2. The emitter is one diode drop lower: $V_E = V_B - 0.7$ V.\n' +
        '3. Ohm’s law on $R_E$ gives the emitter current: $I_E = V_E / R_E$. And $I_C \\approx I_E$.\n\n' +
        'β does not appear anywhere! As long as the base draws only a small current from the divider, the Q-point is set by four resistors and $V_{CC}$.' },
      { type: 'figure', svg: dividerStepsSvg(), caption: 'Voltage-divider bias, read in three steps from the base to the emitter. The collector resistor $R_C$ plays no part in setting the current; it only decides how much voltage is left for $V_{CE}$.' },
      { type: 'formula', tex: 'V_B \\approx V_{CC} \\frac{R_2}{R_1 + R_2} \\qquad I_C \\approx I_E = \\frac{V_B - V_{BE}}{R_E} \\qquad V_{CE} \\approx V_{CC} - I_C (R_C + R_E)', caption: 'Voltage-divider bias (stiff divider approximation)', where: [['V_B', 'base voltage to ground (V)'], ['R_1, R_2', 'upper and lower divider resistors (Ω)'], ['I_E', 'emitter current (A)'], ['R_E', 'emitter resistor (Ω)']] },
      { type: 'text', md:
        '**When is the approximation good?** The divider is “stiff” when the current through it is much bigger than the base current. A handy rule: the resistance looking into the base, about $\\beta R_E$, should be at least ten times $R_2$:\n\n' +
        '$$R_2 \\le \\frac{\\beta_{min} R_E}{10}$$\n\n' +
        'If it is not, use the exact method: replace the divider with its Thevenin equivalent, $V_{TH} = V_{CC} R_2/(R_1 + R_2)$ and $R_{TH} = R_1 \\parallel R_2$, and solve the base loop: $I_B = (V_{TH} - V_{BE})/(R_{TH} + (\\beta + 1) R_E)$. See the [[stiff voltage divider]] entry and the [[loading effect]].' },
      { type: 'example', title: 'Analyze a divider-biased stage', figure: { svg: dividerExampleSvg(false), caption: 'The stage as given.' }, problem: '$V_{CC}$ = 12 V, $R_1$ = 47 kΩ, $R_2$ = 10 kΩ, $R_C$ = 3.3 kΩ, $R_E$ = 1 kΩ, β = 150 (minimum 100). Find $V_B$, $V_E$, $I_C$, $V_C$ and $V_{CE}$.', steps: [
        'Stiffness check: $\\beta_{min} R_E / 10 = 100 \\times 1\\text{ kΩ}/10 = 10$ kΩ, and $R_2$ = 10 kΩ — just stiff enough, so the approximation will be good to within about 10 %.',
        '$V_B = 12 \\times 10/(47 + 10) = 2.11$ V, and $V_E = 2.11 - 0.7 = 1.41$ V.',
        '$I_C \\approx I_E = 1.41\\text{ V} / 1\\text{ kΩ} = 1.41$ mA.',
        '$V_C = 12 - 1.41\\text{ mA} \\times 3.3\\text{ kΩ} = 7.35$ V, and $V_{CE} = V_C - V_E = 7.35 - 1.41 = 5.9$ V.',
        'Exact check: $R_{TH} = 47 \\parallel 10 = 8.25$ kΩ, $I_B = (2.11 - 0.7)/(8.25\\text{ k} + 151 \\times 1\\text{ k}) = 8.8$ µA, $I_C = 150 \\times 8.8$ µA $= 1.32$ mA. The quick method was only 7 % high.',
      ], answer: '$V_B$ ≈ 2.1 V, $V_E$ ≈ 1.4 V, $I_C$ ≈ 1.3–1.4 mA, $V_C$ ≈ 7.4 V, $V_{CE}$ ≈ 6 V: comfortably in the active region.',
        solved: { svg: dividerExampleSvg(true), caption: 'The results of the quick method on the circuit. The exact method moves each of them a little: $V_B$ ≈ 2.0 V, $V_E$ ≈ 1.3 V, $V_C$ ≈ 7.6 V.' } },
      { type: 'sim', id: 'load-line', caption: 'Bias explorer. Switch between base bias and voltage-divider bias and move β from 50 to 400. With **Show β spread** on, the shaded band shows where the Q-point lands for β/2 … 2β. Base bias spreads all over the line (even into saturation); divider bias barely moves.' },
      { type: 'check', question: { type: 'numeric', q: 'A divider-biased stage has $V_{CC}$ = 15 V, $R_1$ = 33 kΩ, $R_2$ = 6.8 kΩ, $R_E$ = 680 Ω and $R_C$ = 2.7 kΩ. Using the stiff-divider approximation, what is $V_{CE}$?', answer: 5.74, unit: 'V', tolerance: 0.04, calc: [{ expr: '15*6.8e3/(33e3+6.8e3)', label: '$V_B$' }, { expr: 'Ans-0.7', label: '$V_E$' }, { expr: 'Ans/680', label: '$I_E$' }, { expr: '15-Ans*(2.7e3+680)', label: '$V_{CE}$' }], hint: 'Find $V_B$, then $V_E$, then $I_E$, then use $V_{CE} = V_{CC} - I_C(R_C + R_E)$.', explain: '$V_B = 15 \\times 6.8/39.8 = 2.56$ V, $V_E = 1.86$ V, $I_E = 1.86/680 = 2.74$ mA. $V_{CE} = 15 - 2.74\\text{ mA} \\times 3.38\\text{ kΩ} = 5.74$ V. The divider is stiff enough: $\\beta R_E/10$ = 6.8 kΩ for β = 100.' } },

      { type: 'text', md:
        '## Two more bias circuits\n\n' +
        '**[[Emitter bias]]** uses a negative supply $-V_{EE}$ at the bottom of $R_E$ and ties the base to ground through $R_B$. The base sits close to 0 V, so the emitter is at about −0.7 V and $I_E \\approx (V_{EE} - 0.7)/R_E$ — again independent of β, and with a larger voltage across $R_E$ the result is very stable. The cost is a second supply.\n\n' +
        '**[[Collector-feedback bias]]** connects $R_B$ from the *collector* (not the supply) to the base. If $I_C$ tries to rise, $V_C$ falls, which lowers the base current and pulls $I_C$ back: negative feedback. It also can never saturate, because if $V_C$ dropped toward 0.7 V the base current would vanish. $I_C = (V_{CC} - V_{BE})/(R_C + R_B/\\beta)$, so β still matters, but much less than in base bias.' },
      { type: 'figure', svg: biasFigure(), caption: 'The four classic bias circuits (NPN), each designed for about 2 mA with β = 100. Below: the collector current of the same circuits with a β = 300 transistor. The more of the supply voltage that sits across an emitter resistor, the less the Q-point cares about β.' },
      { type: 'table', head: ['Bias circuit', 'Parts', 'How $I_C$ is set', 'Stability against β and temperature'], rows: [
        ['Base bias', '$R_B$, $R_C$', '$\\beta (V_{CC} - 0.7)/R_B$', '**Poor** — $I_C$ ∝ β; fine for switches only'],
        ['Collector feedback', '$R_B$ (from collector), $R_C$', '$(V_{CC} - 0.7)/(R_C + R_B/\\beta)$', 'Fair — feedback reduces the effect of β'],
        ['Voltage divider', '$R_1$, $R_2$, $R_C$, $R_E$', '$(V_B - 0.7)/R_E$', '**Good** — almost independent of β if the divider is stiff; one supply'],
        ['Emitter bias', '$R_B$, $R_C$, $R_E$, $\\pm$ supplies', '$(V_{EE} - 0.7)/R_E$', '**Very good** — but needs a negative supply'],
      ], caption: 'Comparing the bias methods. Voltage-divider bias is the workhorse of single-supply discrete amplifiers.' },
      { type: 'reveal', title: 'Dig deeper: why the emitter resistor stabilizes things', md:
        'Suppose $I_C$ tries to rise (a hotter transistor, or a higher β). The emitter current rises too, so $V_E = I_E R_E$ goes up. But $V_B$ is held by the divider, so $V_{BE} = V_B - V_E$ goes *down*, which reduces the base drive and pulls $I_C$ back. This self-correction is **negative feedback**, and it is the reason the emitter resistor appears in nearly every stable bias circuit. The more voltage you drop across $R_E$ (1–2 V is common), the less a 2 mV/°C change in $V_{BE}$ matters.' },

      { type: 'text', md:
        '## The transistor as a switch\n\n' +
        'A [[transistor switch]] uses only the two ends of the load line. **Off**: no base current, the transistor is in cutoff and the load has no current. **On**: enough base current to drive it into **hard saturation**, so $V_{CE}$ is only about 0.1–0.2 V and nearly the whole supply appears across the load.\n\n' +
        'Why *hard* saturation? Because β varies. If you supply exactly $I_{C(sat)}/\\beta$ of base current, a transistor with a lower β will sit in the active region with several volts across it — the load is dimmer and the transistor gets hot ($P = V_{CE} I_C$). So you design for the **lowest** β on the datasheet and then give two to ten times more base current than that. The ratio $I_C/I_B$ you end up with is called the [[forced beta]]; values of 10–20 are typical.' },
      { type: 'figure', svg: switchSvg(), caption: 'A transistor switch lives at the two ends of the load line. In both states the transistor dissipates almost nothing, because either its current or its voltage is close to zero. It gets hot only if it is left in between.' },
      { type: 'steps', title: 'Designing a saturated switch', items: [
        { title: 'Find the saturation current', md: '$I_{C(sat)} = (V_{CC} - V_{load} - V_{CE(sat)})/R_{load}$, where $V_{load}$ is any fixed drop in the load (an LED’s $V_F$) and $V_{CE(sat)}$ ≈ 0.2 V.' },
        { title: 'Minimum base current', md: '$I_{B(min)} = I_{C(sat)}/\\beta_{min}$ using the datasheet’s *minimum* β at that current.' },
        { title: 'Add overdrive', md: 'Choose $I_B$ two to ten times $I_{B(min)}$ — but no more than the driving output can supply (a logic pin may give only a few mA).' },
        { title: 'Base resistor', md: '$R_B = (V_{in} - V_{BE})/I_B$, then pick the next *lower* standard value.' },
        { title: 'Protect it', md: 'For a relay, solenoid or motor add a [[flyback diode]] across the coil. Check the transistor’s maximum $I_C$ and $V_{CE}$.' },
      ] },
      { type: 'formula', tex: 'I_{B(min)} = \\frac{I_{C(sat)}}{\\beta_{min}} \\qquad R_B = \\frac{V_{in} - V_{BE}}{k \\cdot I_{B(min)}} \\qquad \\beta_{forced} = \\frac{I_{C(sat)}}{I_B}', caption: 'Base resistor for a saturated switch', where: [['I_{B(min)}', 'base current that would just saturate the worst-case transistor (A)'], ['\\beta_{min}', 'minimum DC current gain from the datasheet'], ['V_{in}', 'high level of the driving signal (V)'], ['k', 'overdrive factor, typically 2 to 10'], ['\\beta_{forced}', 'forced beta — the actual $I_C/I_B$ in saturation, well below β']] },
      { type: 'example', title: 'Switch an LED from a 5 V logic pin', problem: 'A red LED ($V_F$ = 2.0 V) with a 470 Ω resistor runs from 12 V through an NPN transistor ($\\beta_{min}$ = 100). The base is driven from a 5 V logic output. Choose $R_B$ for an overdrive of at least 2.', steps: [
        '$I_{C(sat)} = (12 - 2.0 - 0.15)/470 = 21$ mA.',
        '$I_{B(min)} = 21\\text{ mA}/100 = 0.21$ mA. With overdrive 2: $I_B$ = 0.42 mA.',
        '$R_B = (5 - 0.7)/0.42\\text{ mA} = 10.2$ kΩ → choose **10 kΩ** (0.43 mA, forced beta ≈ 49).',
        'The logic pin supplies only 0.43 mA — well within what any logic output can give.',
      ], answer: '$R_B$ = 10 kΩ: $I_B$ ≈ 0.43 mA, $I_C$ ≈ 21 mA, $V_{CE(sat)}$ ≈ 0.15 V.' },
      { type: 'sim', id: 'transistor-switch', caption: 'A transistor switch on the bench. Try $R_B$ = 10 kΩ, then 100 kΩ: with too little base current the transistor drops into the active region, the LED is dim and $V_{CE}$ is several volts. Switch to the relay and turn the flyback diode off to see the inductive kick.' },
      { type: 'callout', kind: 'safety', title: 'Inductive loads bite back', md: 'A relay coil, solenoid or motor stores energy in its magnetic field. When the transistor switches off, the current cannot stop instantly: the coil generates whatever voltage it needs to keep it flowing — easily 100–300 V for a moment (the [[inductive kick]]). That spike exceeds the transistor’s $V_{CE}$ rating and destroys it. **Always fit a flyback diode across the coil**, cathode to the positive supply. It is cheap insurance.' },
      { type: 'check', question: { type: 'mcq', q: 'An NPN switch is meant to saturate, but you measure $V_{CE}$ = 4 V with the input high and the transistor is warm. What is the most likely fix?', choices: [
        'Reduce $R_B$ so the base gets more current',
        'Increase $R_B$ so the base gets less current',
        'Increase the collector supply voltage',
        'Remove the flyback diode',
      ], answer: 0, explain: '4 V across a conducting transistor means it is in the active region: the base current is too small for this transistor’s β. A smaller $R_B$ gives more base current, driving it into saturation (low $V_{CE}$, little heat).' } },

      { type: 'text', md:
        '## Troubleshooting with DC voltages\n\n' +
        'A biased stage tells you a lot with just a voltmeter. Measure $V_B$, $V_E$ and $V_C$ to ground and compare them with what the design predicts. In a healthy NPN stage $V_B - V_E$ ≈ 0.6–0.7 V and $V_C$ sits well between $V_E$ and $V_{CC}$. The table shows the classic faults in the divider-biased stage from the worked example (normal: $V_B$ ≈ 2.0 V, $V_E$ ≈ 1.3 V, $V_C$ ≈ 7.6 V).' },
      { type: 'figure', svg: faultsSvg(), caption: 'The stage of the worked example with its three test points. Two faults show the two extremes: with $R_1$ open the transistor is cut off and the collector sits at the supply voltage; with $R_2$ open it is saturated and the collector falls to just above the emitter.' },
      { type: 'table', head: ['Fault', '$V_B$', '$V_E$', '$V_C$', 'Clue'], rows: [
        ['None (healthy)', '2.0 V', '1.3 V', '7.6 V', '$V_{BE}$ ≈ 0.7 V, $V_C$ mid-way'],
        ['$R_1$ open', '0 V', '0 V', '12 V', 'no base drive: cutoff'],
        ['$R_2$ open', '≈ 3.6 V', '≈ 2.9 V', '≈ 3.1 V', 'far too much base current: saturated, $V_{CE}$ ≈ 0.2 V'],
        ['$R_E$ open', '≈ 2.1 V', 'floats (≈ 1.5 V)', '12 V', 'no current path through the emitter'],
        ['Base–emitter junction open', '≈ 2.1 V', '0 V', '12 V', 'base voltage normal (or a little high) but nothing flows'],
        ['Collector–emitter short', '≈ 2.1 V', '≈ 2.8 V', '≈ 2.8 V', '$V_C = V_E$; $V_E$ above $V_B$'],
      ], caption: 'DC fault-finding for the divider-biased stage ($V_{CC}$ = 12 V, $R_1$ = 47 kΩ, $R_2$ = 10 kΩ, $R_C$ = 3.3 kΩ, $R_E$ = 1 kΩ).' },
      { type: 'callout', kind: 'tip', title: 'Two quick rules', md: '* $V_C = V_{CC}$ → no collector current (cutoff, an open $R_E$ or emitter, or no base drive).\n* $V_C$ ≈ $V_E$ → the transistor is saturated or shorted collector to emitter.' },

      { type: 'keypoints', items: [
        'Biasing sets the DC operating point (Q-point). Amplifiers are biased mid-way along the load line; switches use the two ends — cutoff and saturation.',
        'DC load line: $V_{CE} = V_{CC} - I_C(R_C + R_E)$, from $I_{C(sat)} = V_{CC}/(R_C + R_E)$ to $V_{CE(off)} = V_{CC}$.',
        'Base bias: $I_C = \\beta (V_{CC} - 0.7)/R_B$. Simple, but the Q-point moves with β and temperature.',
        'Voltage-divider bias: $V_B$ from the divider, $I_E = (V_B - 0.7)/R_E$ — almost independent of β if $R_2 \\le \\beta_{min} R_E/10$.',
        'Emitter bias (dual supply) is the most stable; collector-feedback bias uses negative feedback and cannot saturate.',
        'For a saturated switch, size $R_B$ for the minimum β and add 2–10× overdrive. Always fit a flyback diode across inductive loads.',
        'Fault-find with $V_B$, $V_E$, $V_C$: $V_C = V_{CC}$ means no current; $V_C ≈ V_E$ means saturated or shorted.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'A stage has $V_{CC}$ = 9 V, $R_C$ = 1.8 kΩ and $R_E$ = 0. Where does the DC load line cross the two axes?', choices: [
        '$I_{C(sat)}$ = 5 mA and $V_{CE(off)}$ = 9 V',
        '$I_{C(sat)}$ = 9 mA and $V_{CE(off)}$ = 1.8 V',
        '$I_{C(sat)}$ = 5 mA and $V_{CE(off)}$ = 0 V',
        '$I_{C(sat)}$ = 16.2 mA and $V_{CE(off)}$ = 9 V',
      ], answer: 0, explain: '$I_{C(sat)} = V_{CC}/R_C = 9/1800 = 5$ mA (with $V_{CE}$ = 0), and at cutoff $I_C$ = 0 so $V_{CE} = V_{CC}$ = 9 V.' },
      { type: 'numeric', q: 'Base bias: $V_{CC}$ = 9 V, $R_B$ = 390 kΩ, $R_C$ = 1.5 kΩ, β = 120. What is $V_{CE}$?', answer: 5.17, unit: 'V', tolerance: 0.03, calc: [{ expr: '(9-0.7)/390e3', label: '$I_B$' }, { expr: '120*Ans', label: '$I_C$' }, { expr: '9-Ans*1.5e3', label: '$V_{CE}$' }], explain: '$I_B = (9 - 0.7)/390\\text{ kΩ} = 21.3$ µA, so $I_C = 120 \\times 21.3$ µA $= 2.55$ mA and $V_{CE} = 9 - 2.55\\text{ mA} \\times 1.5\\text{ kΩ} = 5.17$ V — in the active region, since it is well above 0.2 V.' },
      { type: 'tf', q: 'With a stiff voltage divider and an emitter resistor, doubling the transistor’s β roughly doubles the collector current.', answer: false, explain: 'In voltage-divider bias the emitter current is set by $(V_B - 0.7)/R_E$; β hardly appears. Doubling β changes $I_C$ by only a few percent (it slightly reduces the loading on the divider). Doubling would happen with *base* bias.' },
      { type: 'multi', q: 'Which readings tell you an NPN transistor is **saturated**? (Select all.)', choices: [
        '$V_{CE}$ is about 0.1–0.2 V',
        'Increasing the base current does not increase $I_C$',
        '$V_C$ is very close to $V_E$',
        '$V_C$ equals $V_{CC}$',
        '$I_B$ is zero',
      ], answer: [0, 1, 2], explain: 'In saturation the transistor is fully on: $V_{CE}$ is tiny, $V_C$ is just above $V_E$, and the resistors — not β — limit $I_C$, so more base current changes nothing. $V_C = V_{CC}$ and $I_B$ = 0 describe cutoff.' },
      { type: 'match', q: 'Match each bias circuit to its description.', pairs: [
        ['Base bias', 'Q-point is proportional to β'],
        ['Voltage-divider bias', 'Single supply, Q-point set by $R_1$, $R_2$ and $R_E$'],
        ['Emitter bias', 'Needs a negative supply; very stable'],
        ['Collector-feedback bias', '$R_B$ from the collector; can never saturate'],
      ], explain: 'Only base bias lacks any form of feedback, so its collector current follows β directly. The others use an emitter resistor or collector feedback to stabilize $I_C$.' },
      { type: 'numeric', q: 'An NPN switch must carry $I_{C(sat)}$ = 80 mA. The minimum β is 50 and the base is driven from 3.3 V. For an overdrive factor of 2, what base resistor is needed (before rounding)?', answer: 812, unit: 'Ω', tolerance: 0.03, calc: [{ expr: '80e-3/50', label: '$I_{B(min)}$' }, { expr: '2*Ans', label: '$I_B$ (overdrive 2)' }, { expr: '(3.3-0.7)/Ans', label: '$R_B$' }], explain: '$I_{B(min)} = 80\\text{ mA}/50 = 1.6$ mA; with an overdrive of 2, $I_B$ = 3.2 mA. $R_B = (3.3 - 0.7)/3.2\\text{ mA} = 812\\ \\Omega$, so choose 680 Ω (the next lower E12 value; 750 Ω if you stock E24) for a little extra margin. Note that 3.2 mA is more than some logic pins can supply.' },
      { type: 'order', q: 'Put the steps for designing a saturated transistor switch in order.', items: [
        'Work out $I_{C(sat)}$ from the supply and the load',
        'Divide by the minimum β to get $I_{B(min)}$',
        'Multiply by an overdrive factor of 2–10',
        'Calculate $R_B = (V_{in} - 0.7)/I_B$ and round down',
        'Add a flyback diode if the load is inductive',
      ], explain: 'Start from what the load needs, work back to the base current using worst-case β, add margin, then size the resistor. Protection comes last but must not be forgotten.' },
      { type: 'mcq', q: 'In a divider-biased NPN stage you measure $V_B$ = 2.1 V, $V_E$ = 0 V and $V_C$ = $V_{CC}$. Which fault fits best?', choices: [
        'The base–emitter junction is open',
        '$R_2$ is open',
        'The collector–emitter is shorted',
        '$R_C$ is shorted',
      ], answer: 0, explain: 'The divider gives its normal (unloaded) base voltage, but no emitter current flows ($V_E$ = 0) and no collector current flows ($V_C = V_{CC}$). An open base–emitter junction does exactly this. An open $R_2$ would saturate the transistor; a C–E short would make $V_C = V_E$.' },
      { type: 'gen', exercise: 'divider-bias-ic-vce' },
      { type: 'gen', exercise: 'switch-rb-saturation' },
    ],
  });
})();
