/* Lesson: The differential amplifier (Stage 3, transistor amplifiers → long-tailed pair). */
(function () {
  'use strict';
  const EL = window.EL;
  const K = EL.diffKit;
  const gl = K.gl;

  /* -------------------------------------------------------------- figures */
  const fig = K.fig;
  const C = EL.dcFigs.C;
  const VT = 25; // mV, as in the lesson

  /**
   * A long-tailed pair with its top rail at y = yR, centered on cx. o: {vcc, vee (rail labels), rc, rcv, re, rev
   * (names and values of the collector and tail resistors), tail: 'src' (a current source), gnd (bases grounded),
   * names: false (no Q1, Q2), dx (half the distance between the transistors)}. Returns the points to hang labels on.
   */
  function pair(b, cx, yR, o) {
    o = o || {};
    const dx = o.dx || 90;
    const yQ = yR + 124, yC = yR + 80, yE = yR + 190, yN = yR + 276;
    const q1 = b.npn(cx - dx, yQ), q2 = b.npn(cx + dx, yQ, { mirror: true });
    const x1 = q1.c[0], x2 = q2.c[0];
    b.rail(x1 - 36, x2 + 36, yR, o.vcc);
    b.res(x1, yR, x1, yC);
    b.res(x2, yR, x2, yC);
    b.line(x1, yC, x1, q1.c[1]);
    b.line(x2, yC, x2, q2.c[1]);
    b.wire([q1.e, [x1, yE], [x2, yE], q2.e]);
    b.dot(cx, yE);
    if (o.tail === 'src') b.isrc(cx, yE, cx, yN);
    else b.res(cx, yE, cx, yN);
    b.rail(cx - 44, cx + 44, yN, o.vee, { below: true });
    if (o.rc) {
      const yy = yR + (o.rcv ? 37 : 45);
      b.text(x1 - 15, yy, o.rc, { a: 'r', b: 1, sz: 13.5 });
      b.text(x2 + 15, yy, o.rc, { a: 'l', b: 1, sz: 13.5 });
      if (o.rcv) {
        b.text(x1 - 15, yy + 17, o.rcv, { a: 'r', sz: 12.5, c: C.muted });
        b.text(x2 + 15, yy + 17, o.rcv, { a: 'l', sz: 12.5, c: C.muted });
      }
    }
    if (o.re) {
      const ym = (yE + yN) / 2;
      b.text(cx + 18, ym + (o.rev ? -3 : 5), o.re, { a: 'l', b: 1, sz: 13.5 });
      if (o.rev) b.text(cx + 18, ym + 14, o.rev, { a: 'l', sz: 12.5, c: C.muted });
    }
    if (o.names !== false) {
      b.text(cx - dx - 20, yQ - 24, 'Q_1', { a: 'r', sz: 13, c: C.muted });
      b.text(cx + dx + 20, yQ - 24, 'Q_2', { a: 'l', sz: 13, c: C.muted });
    }
    if (o.gnd) {
      [[q1.b, -1], [q2.b, 1]].forEach(([pb, sg]) => {
        const xg = pb[0] + sg * 30;
        b.wire([pb, [xg, yQ], [xg, yQ + 22]]);
        b.gnd(xg, yQ + 22);
        b.text(xg, yQ - 9, '0 V', { sz: 12.5, c: C.muted });
      });
    }
    return { q1, q2, x1, x2, cx, yR, yQ, yC, yE, yN };
  }
  /** Input terminals on the two bases. */
  function inputs(b, p, l1, l2, len) {
    const L = len || 46;
    const xa = p.q1.b[0] - L, xb = p.q2.b[0] + L;
    b.line(p.q1.b[0], p.yQ, xa, p.yQ, { c: C.analog });
    b.line(p.q2.b[0], p.yQ, xb, p.yQ, { c: C.analog });
    b.term(xa, p.yQ, { c: C.analog });
    b.term(xb, p.yQ, { c: C.analog });
    if (l1) b.text(xa - 10, p.yQ + 5, l1, { a: 'r', b: 1, c: C.analog });
    if (l2) b.text(xb + 10, p.yQ + 5, l2, { a: 'l', b: 1, c: C.analog });
    return { xa, xb };
  }

  /** The long-tailed pair, with the tail current and its two halves. */
  function pairFig() {
    const b = fig(640, 362, 'Long-tailed pair: two matched NPN transistors Q1 and Q2 with equal collector resistors RC to plus VCC. Their emitters are joined and connected through the tail resistor RE to minus VEE. Inputs V1 and V2 drive the bases; the outputs are taken from the collectors. The two emitter currents IE1 and IE2 join at the emitters and flow down the tail together as the tail current IT.');
    const p = pair(b, 320, 44, { vcc: '+V_{CC}', vee: '−V_{EE}', rc: 'R_C', re: 'R_E' });
    inputs(b, p, 'V_1', 'V_2');
    // outputs at the collectors
    [[p.x1, -1, 'V_{out1}'], [p.x2, 1, 'V_{out2}']].forEach(([x, sg, lab]) => {
      b.line(x, p.yC, x + sg * 62, p.yC, { c: C.accent });
      b.dot(x, p.yC);
      b.term(x + sg * 62, p.yC, { c: C.accent });
      b.text(x + sg * 72, p.yC + 5, lab, { a: sg < 0 ? 'r' : 'l', b: 1, c: C.accent });
    });
    // the two emitter currents meet and go down the tail together
    b.flow(p.x1, p.yE - 17, 0, 1);
    b.flow(p.x2, p.yE - 17, 0, 1);
    b.flow((p.x1 + p.cx) / 2, p.yE, 1, 0);
    b.flow((p.x2 + p.cx) / 2, p.yE, -1, 0);
    b.text(p.x1 - 12, p.yE - 12, 'I_{E1}', { a: 'r', b: 1, c: C.analog });
    b.text(p.x2 + 12, p.yE - 12, 'I_{E2}', { a: 'l', b: 1, c: C.analog });
    b.arrow(p.cx - 16, p.yE + 22, p.cx - 16, p.yE + 66, { c: C.good, w: 2.2 });
    b.text(p.cx - 26, p.yE + 42, 'I_T = I_{E1} + I_{E2}', { a: 'r', b: 1, c: C.good });
    b.text(p.cx - 26, p.yE + 60, 'the tail current', { a: 'r', sz: 12.5, c: C.muted });
    b.text(p.cx + 18, (p.yE + p.yN) / 2 + 22, 'the tail', { a: 'l', sz: 12.5, c: C.muted });
    b.text(p.cx, p.yE - 12, 'joined emitters', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Worked example 1: the pair on ±12 V as given, or with its DC results. */
  function biasFig(solved) {
    const b = fig(solved ? 640 : 520, 362, solved
      ? 'The solved pair: the emitters sit at minus 0.7 volts, the 5.6 kilohm tail resistor has 11.3 volts across it and carries 2.02 milliamps, each transistor carries 1.01 milliamps, and each collector sits at 8.67 volts.'
      : 'A long-tailed pair on plus and minus 12 volts with two 3.3 kilohm collector resistors, a 5.6 kilohm tail resistor and both bases connected to ground.');
    const p = pair(b, solved ? 300 : 260, 44, { vcc: '+12 V', vee: '−12 V', rc: 'R_C', rcv: '3.3 kΩ', re: 'R_E', rev: '5.6 kΩ', gnd: true, names: !solved });
    if (!solved) return b.svg();
    b.dot(p.x1, p.yC, { c: C.accent });
    b.dot(p.x2, p.yC, { c: C.accent });
    b.text(p.x1 - 12, p.yC + 5, '8.67 V', { a: 'r', b: 1, c: C.accent });
    b.text(p.x2 + 12, p.yC + 5, '8.67 V', { a: 'l', b: 1, c: C.accent });
    b.flow(p.x1, p.yE - 17, 0, 1);
    b.flow(p.x2, p.yE - 17, 0, 1);
    b.text(p.x1 - 12, p.yE - 12, '1.01 mA', { a: 'r', b: 1, c: C.analog });
    b.text(p.x2 + 12, p.yE - 12, '1.01 mA', { a: 'l', b: 1, c: C.analog });
    b.text(p.cx, p.yE - 12, '−0.7 V', { b: 1 });
    b.arrow(p.cx - 16, p.yE + 22, p.cx - 16, p.yE + 66, { c: C.good, w: 2.2 });
    b.text(p.cx - 26, p.yE + 49, 'I_T = 2.02 mA', { a: 'r', b: 1, c: C.good });
    b.text(p.cx + 18, (p.yE + p.yN) / 2 + 31, '11.3 V across it', { a: 'l', sz: 12.5, c: C.analog });
    b.lines(p.x2 + 100, p.yQ + 36, ['r′_e = 24.8 Ω', 'in each transistor'], { a: 'l', sz: 13, c: C.muted, lh: 17 });
    b.dim(p.x1 + 9, p.yC, p.x2 - 9, p.yC, 'difference: 0 V', { sz: 12.5 });
    return b.svg();
  }

  /** A legend entry on the title row of a strip, right-aligned at x: a short line and a label. Returns its left end. */
  function key(b, x, y, label, col, dash, wLabel) {
    b.text(x, y, label, { a: 'r', b: 1, sz: 12.5, c: col });
    const xl = x - wLabel - 6;
    b.line(xl - 22, y - 4, xl, y - 4, { c: col, w: 2.4, dash });
    return xl - 34;
  }

  /** A differential input, and the output taken from one collector or between the two (I_T = 1 mA, R_C = 5 kΩ). */
  function outputsFig() {
    const b = fig(740, 408, 'Left: a long-tailed pair with a 1 milliamp tail and 5 kilohm collector resistors on plus 10 volts; the single-ended output is collector 2 to ground, the differential output is taken between the two collectors. Right: for a 5 millivolt peak differential input, collector 2 swings 0.25 volts about its 7.5 volt DC level, while the voltage between the collectors swings 0.5 volts about zero.');
    const p = pair(b, 176, 56, { vcc: '+10 V', vee: '−V_{EE}', rc: 'R_C', rcv: '5 kΩ', dx: 74, tail: 'src', names: false });
    inputs(b, p, 'V_1', 'V_2', 26);
    b.text(p.cx + 22, (p.yE + p.yN) / 2 + 5, '1 mA', { a: 'l', b: 1, c: C.good });
    b.dot(p.x1, p.yC, { c: C.accent });
    b.dot(p.x2, p.yC, { c: C.accent });
    b.dim(p.x1 + 8, p.yC, p.x2 - 8, p.yC, null, { c: C.accent, w: 1.8, head: 8 });
    b.text(p.cx, p.yC - 9, 'differential', { b: 1, sz: 13, c: C.accent });
    b.text(p.cx, p.yC + 18, 'V_{C2} − V_{C1}', { sz: 12.5, c: C.accent });
    b.text(p.x2 + 12, p.yC + 5, 'V_{C2}', { a: 'l', b: 1, sz: 13, c: C.accent });
    b.text(p.x1 - 12, p.yC + 5, 'V_{C1}', { a: 'r', b: 1, sz: 13, c: C.accent });
    b.lines(p.cx, p.yN + 44, ['single-ended: V_{C2} measured to ground'], { sz: 12.5, c: C.muted });
    // waveforms: two cycles, v_d = 5 mV peak; exact split of the tail current
    const IT = 1e-3, RC = 5000, VCC = 10, vd = (u) => 5 * Math.sin(4 * Math.PI * u); // mV
    const ic1 = (u) => IT / (1 + Math.exp(-vd(u) / VT)), ic2 = (u) => IT / (1 + Math.exp(vd(u) / VT));
    const x0 = 430, w = 290;
    let r = b.strip(x0, 34, w, 70, 'input: v_d = V_1 − V_2', { lo: -7, hi: 7, ticks: [[5, '+5 mV'], [0, '0'], [-5, '−5 mV']] }, { c: C.analog });
    b.wave(r, vd, { lo: r.lo, hi: r.hi, c: C.analog });
    // the two outputs on the same scale (volts per pixel), with room for a note under the wave
    r = b.strip(x0, 138, w, 112, 'single-ended output: V_{C2}', { lo: 6.6, hi: 8.1, ticks: [[8, '8.0 V'], [7.5, '7.5 V', 1], [7, '7.0 V']] }, { c: C.accent });
    b.wave(r, (u) => VCC - ic2(u) * RC, { lo: r.lo, hi: r.hi });
    b.text(x0 + w - 10, 138 + 103, '±0.25 V on top of 7.5 V DC', { a: 'r', sz: 12.5, c: C.muted });
    r = b.strip(x0, 284, w, 112, 'differential output: V_{C2} − V_{C1}', { lo: -0.9, hi: 0.6, ticks: [[0.5, '+0.5 V'], [0, '0', 1], [-0.5, '−0.5 V']] }, { c: C.accent });
    b.wave(r, (u) => (ic1(u) - ic2(u)) * RC, { lo: r.lo, hi: r.hi });
    b.text(x0 + w - 10, 284 + 103, '±0.5 V: twice the swing, no DC', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** The same pair with a differential and with a common-mode input (I_T = 1 mA, R_C = 5 kΩ, R_E = 9.3 kΩ). */
  function modesFig() {
    const b = fig(740, 318, 'Two panels for a pair with 5 kilohm collector resistors and a 9.3 kilohm tail resistor. Differential input: 5 millivolts peak between the bases makes the two collectors swing 0.25 volts in opposite directions. Common-mode input: 1 volt peak on both bases, two hundred times larger, moves both collectors together by only 0.27 volts, so the voltage between them does not change.');
    const RC = 5000, RE = 9300, IT = 1e-3, VCC = 10;
    const s2 = (u) => Math.sin(4 * Math.PI * u);
    const colSc = { lo: 6.875, hi: 8.125, ticks: [[8, '8.0 V'], [7.5, '7.5 V', 1], [7, '7.0 V']] };
    const panel = (x, title, inSc, ins, cols, note) => {
      b.panel(x, 10, 356, 298, title);
      const px = x + 78, w = 260;
      let r = b.strip(px, 66, w, 76, 'inputs', inSc);
      let kx = px + w;
      ins.slice().reverse().forEach((f) => {
        b.wave(r, f.fn, { lo: r.lo, hi: r.hi, c: C.analog, dash: f.dash });
        kx = key(b, kx, 58, f.label, C.analog, f.dash, f.wl);
      });
      r = b.strip(px, 178, w, 92, 'collectors', colSc);
      kx = px + w;
      cols.slice().reverse().forEach((f) => {
        b.wave(r, f.fn, { lo: r.lo, hi: r.hi, c: f.c, dash: f.dash });
        if (f.label) kx = key(b, kx, 170, f.label, f.c, f.dash, f.wl);
      });
      b.text(px, 293, note, { a: 'l', sz: 12.5, c: C.muted });
    };
    // differential: ±2.5 mV on each base, exact split of the tail current
    const vd = (u) => 5 * s2(u);
    const ic1 = (u) => IT / (1 + Math.exp(-vd(u) / VT)), ic2 = (u) => IT / (1 + Math.exp(vd(u) / VT));
    panel(10, 'Differential input: 5 mV between the bases',
      { lo: -3.5, hi: 3.5, ticks: [[2.5, '+2.5 mV'], [0, '0'], [-2.5, '−2.5 mV']] },
      [{ fn: (u) => 2.5 * s2(u), label: 'V_1', wl: 16 }, { fn: (u) => -2.5 * s2(u), dash: '6 4', label: 'V_2', wl: 16 }],
      [{ fn: (u) => VCC - ic1(u) * RC, c: C.good, label: 'V_{C1}', wl: 24 }, { fn: (u) => VCC - ic2(u) * RC, c: C.accent, label: 'V_{C2}', wl: 24 }],
      'opposite ways, ±0.25 V each: gain 50');
    // common mode: both bases move 1 V; each collector moves by −R_C/(2 R_E) times that
    const acm = RC / (2 * RE);
    const cc = (u) => VCC - (IT / 2) * RC - acm * s2(u);
    panel(374, 'Common-mode input: 1 V on both bases',
      { lo: -1.4, hi: 1.4, ticks: [[1, '+1 V'], [0, '0'], [-1, '−1 V']] },
      [{ fn: (u) => s2(u), label: 'V_1 = V_2', wl: 52 }],
      [{ fn: cc, c: C.good, label: 'V_{C1} = V_{C2}', wl: 68 }],
      'together, only ±0.27 V: gain 0.27');
    return b.svg();
  }

  /** Worked example 2 as given: ±15 V, R_C = 10 kΩ, R_E = 15 kΩ, a 2 mV signal and 1 V of hum. */
  function humFig() {
    const b = fig(700, 362, 'A long-tailed pair on plus and minus 15 volts with 10 kilohm collector resistors and a 15 kilohm tail resistor. The two inputs carry a 2 millivolt signal between them and 1 volt of 60 hertz hum on both; the output is taken from collector 2.');
    const p = pair(b, 390, 44, { vcc: '+15 V', vee: '−15 V', rc: 'R_C', rcv: '10 kΩ', re: 'R_E', rev: '15 kΩ' });
    inputs(b, p, 'V_1', 'V_2');
    b.lines(p.q1.b[0] - 8, p.yQ + 30, ['on the inputs:', '2 mV of signal between V_1 and V_2,', '1 V of 60 Hz hum on both'], { a: 'r', sz: 12.5, c: C.analog, lh: 17 });
    b.line(p.x2, p.yC, p.x2 + 62, p.yC, { c: C.accent });
    b.dot(p.x2, p.yC);
    b.term(p.x2 + 62, p.yC, { c: C.accent });
    b.text(p.x2 + 72, p.yC + 5, 'V_{out}', { a: 'l', b: 1, c: C.accent });
    b.lines(p.cx - 18, (p.yE + p.yN) / 2 + 10, ['then a current source', 'that looks like 2 MΩ'], { a: 'r', sz: 12.5, c: C.muted, lh: 16 });
    return b.svg();
  }

  /** Worked example 2 solved: the three gains on a decibel scale; the CMRR is the distance between them. */
  function cmrrFig() {
    const b = fig(700, 250, 'A decibel scale of gain from minus 60 to plus 50 decibels. The differential gain 95.4 is at plus 39.6 decibels. The common-mode gain with the 15 kilohm tail, 0.333, is at minus 9.5 decibels: the distance between them, 49.1 decibels, is the CMRR. With the 2 megohm current-source tail the common-mode gain is 0.0025, at minus 52 decibels, and the CMRR is 91.6 decibels.');
    const x0 = 40, x1 = 660, yA = 150;
    const X = (dbv) => x0 + ((dbv + 60) / 110) * (x1 - x0);
    const dbOf = (g) => 20 * Math.log10(g);
    b.line(x0, yA, x1, yA, { c: C.ink, w: 1.6 });
    for (let d = -60; d <= 40; d += 20) {
      b.line(X(d), yA, X(d), yA + 6, { c: C.ink, w: 1.4 });
      b.text(X(d), yA + 22, (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d) + ' dB', { sz: 12, c: C.muted });
      b.text(X(d), yA + 38, '× ' + ['0.001', '0.01', '0.1', '1', '10', '100'][(d + 60) / 20], { sz: 12, c: C.muted });
    }
    b.text(x1, yA + 58, 'gain', { a: 'r', sz: 12.5, c: C.muted });
    const Ad = 10000 / (2 * 25 / ((15 - 0.7) / 15000 / 2 * 1000)), Acm1 = 10000 / 30000, Acm2 = 10000 / 4e6;
    const marks = [[Ad, C.accent, 'A_d = 95.4', '2 mV → 191 mV'], [Acm1, C.analog, 'A_{cm} = 0.333', '1 V hum → 333 mV'], [Acm2, C.good, 'A_{cm} = 0.0025', '1 V hum → 2.5 mV']];
    marks.forEach(([g, col, l1, l2], k) => {
      const x = X(dbOf(g));
      b.line(x, yA - 52, x, yA, { c: col, w: 2.2 });
      b.mark(x, yA, { c: col });
      b.text(x, yA + 78, l1, { b: 1, sz: 13, c: col, a: k === 0 ? 'r' : null });
      b.text(x, yA + 94, l2, { sz: 12.5, c: C.muted, a: k === 0 ? 'r' : null });
    });
    const xa = X(dbOf(Ad));
    b.dim(X(dbOf(Acm1)) + 2, yA - 34, xa - 2, yA - 34, 'CMRR = ' + (dbOf(Ad) - dbOf(Acm1)).toFixed(1) + ' dB (15 kΩ tail)', { c: C.analog, tc: C.analog, b: 1, sz: 13 });
    b.line(X(dbOf(Acm2)), yA - 96, X(dbOf(Acm2)), yA - 52, { c: C.good, w: 2.2 });
    b.line(xa, yA - 96, xa, yA - 52, { c: C.accent, w: 2.2 });
    b.dim(X(dbOf(Acm2)) + 2, yA - 84, xa - 2, yA - 84, 'CMRR = ' + (dbOf(Ad) - dbOf(Acm2)).toFixed(1) + ' dB (2 MΩ current-source tail)', { c: C.good, tc: C.good, b: 1, sz: 13 });
    return b.svg();
  }

  /** The three tails side by side. */
  function tailsFig() {
    const b = fig(740, 318, 'Three kinds of tail. (a) A plain resistor RE to the negative supply. (b) A transistor current source: its base is held at a fixed bias voltage and its emitter resistor R3 sets the current. (c) A current mirror: a reference current set by R ref flows through a transistor connected as a diode, and a second, matched transistor with the same base to emitter voltage copies it.');
    const top = (x, y) => {
      b.dot(x, y);
      b.line(x, y - 16, x, y);
      b.text(x + 10, y - 12, 'to the emitters', { a: 'l', sz: 12.5, c: C.muted });
    };
    const note = (x, list) => b.lines(x, 280, list, { sz: 12.5, c: C.muted, lh: 16 });
    // (a) resistor
    b.panel(10, 10, 200, 298, '(a) Resistor');
    top(96, 76);
    b.res(96, 76, 96, 216);
    b.text(114, 143, 'R_E', { a: 'l', b: 1 });
    b.arrow(80, 118, 80, 168, { c: C.good, w: 2.2 });
    b.text(70, 148, 'I_T', { a: 'r', b: 1, c: C.good });
    b.rail(66, 126, 216, '−V_{EE}', { below: true });
    note(110, ['looks like R_E:', 'a few kilohms']);
    // (b) transistor current source
    b.panel(220, 10, 250, 298, '(b) Transistor current source');
    const q3 = b.npn(336, 132, { s: 20 });
    top(q3.c[0], 76);
    b.line(q3.c[0], 76, q3.c[0], q3.c[1]);
    b.arrow(q3.c[0] + 14, 72, q3.c[0] + 14, 100, { c: C.good, w: 2.2 });
    b.text(q3.c[0] + 24, 104, 'I_T', { a: 'l', b: 1, c: C.good });
    b.res(q3.e[0], q3.e[1], q3.e[0], 216, { len: 40 });
    b.text(q3.e[0] + 16, 195, 'R_3', { a: 'l', b: 1 });
    b.rail(q3.e[0] - 34, q3.e[0] + 34, 216, '−V_{EE}', { below: true });
    b.line(q3.b[0], 132, 262, 132);
    b.term(262, 132);
    b.lines(262, 154, ['fixed', 'V_{bias}'], { sz: 12.5, c: C.muted, lh: 16 });
    note(345, ['looks like hundreds of', 'kilohms to megohms']);
    // (c) current mirror
    b.panel(480, 10, 250, 298, '(c) Current mirror');
    const q4 = b.npn(560, 170, { s: 20, mirror: true }), q5 = b.npn(660, 170, { s: 20 });
    b.line(q4.b[0], 170, q5.b[0], 170);
    b.wire([[q4.c[0], 128], [610, 128], [610, 170]]);
    b.dot(610, 170);
    b.dot(q4.c[0], 128);
    b.res(q4.c[0], 62, q4.c[0], 128, { len: 40 });
    b.line(q4.c[0], 128, q4.c[0], q4.c[1]);
    b.term(q4.c[0], 62);
    b.text(q4.c[0] - 10, 58, '+V', { a: 'r', b: 1, sz: 13, c: C.pos });
    b.text(q4.c[0] - 14, 92, 'R_{ref}', { a: 'r', b: 1 });
    b.arrow(q4.c[0] + 14, 76, q4.c[0] + 14, 110, { c: C.analog, w: 2.2 });
    b.text(q4.c[0] + 23, 98, 'I_{ref}', { a: 'l', b: 1, c: C.analog });
    b.line(q5.c[0], 76, q5.c[0], q5.c[1]);
    b.dot(q5.c[0], 76);
    b.line(q5.c[0], 60, q5.c[0], 76);
    b.text(q5.c[0] - 10, 58, 'to the emitters', { a: 'r', sz: 12.5, c: C.muted });
    b.arrow(q5.c[0] + 14, 92, q5.c[0] + 14, 126, { c: C.good, w: 2.2 });
    b.lines(q5.c[0] + 24, 106, ['I_T ≈', 'I_{ref}'], { a: 'l', b: 1, sz: 13, c: C.good, lh: 16 });
    b.wire([q4.e, [q4.e[0], 216]]);
    b.wire([q5.e, [q5.e[0], 216]]);
    b.rail(q4.e[0] - 26, q5.e[0] + 26, 216, '−V_{EE}', { below: true });
    b.text(610, 190, 'same V_{BE}', { sz: 12.5, c: C.muted });
    note(605, ['a copy of I_{ref}; matched', 'transistors on one chip']);
    return b.svg();
  }

  /** How the tail current divides: computed from I_C1 = I_T / (1 + e^(−v_d/V_T)). */
  function steerFig() {
    const b = fig(680, 340, 'Plot of the share of the tail current in each transistor against the differential input from minus 150 to plus 150 millivolts. The two S-shaped curves cross at 50 percent at zero. Within about plus or minus 10 millivolts they are practically straight; at 25 millivolts Q1 has 73 percent, at 50 millivolts 88 percent and at 100 millivolts 98 percent, so beyond about plus or minus 100 millivolts the pair is a current switch.');
    const P = b.plot({ x: 74, y: 30, w: 566, h: 240, x0: -150, x1: 150, y0: 0, y1: 100 });
    const s1 = (v) => 100 / (1 + Math.exp(-v / VT)), s2 = (v) => 100 / (1 + Math.exp(v / VT));
    b.rect(P.X(-10), 30, P.X(10) - P.X(-10), 240, { c: 'none', fill: C.good, fop: 0.16 });
    P.xticks([-150, -100, -50, 0, 50, 100, 150], (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v));
    P.yticks([0, 25, 50, 75, 100], (v) => v + ' %');
    P.axes();
    [-100, 100].forEach((v) => b.line(P.X(v), 30, P.X(v), 270, { c: C.muted, w: 1.4, dash: '5 4' }));
    P.curve(s2, -150, 150, { c: C.accent, w: 2.6 });
    P.curve(s1, -150, 150, { c: C.analog, w: 2.6 });
    b.text(640, 310, 'differential input v_d = V_1 − V_2 (mV)', { a: 'r', sz: 12.5, c: C.muted });
    b.vtext(22, 150, 'share of the tail current');
    b.text(P.X(0), 22, 'linear: about ±10 mV', { b: 1, sz: 12.5, c: C.good });
    b.text(P.X(100) + 8, 206, '+4V_T', { a: 'l', sz: 12.5, c: C.muted, halo: 1 });
    b.text(P.X(-100) - 8, 206, '−4V_T', { a: 'r', sz: 12.5, c: C.muted, halo: 1 });
    b.lines(P.X(-125), 122, ['current', 'switch'], { sz: 12.5, c: C.muted, lh: 15 });
    b.lines(P.X(128), 122, ['current', 'switch'], { sz: 12.5, c: C.muted, lh: 15 });
    b.text(P.X(-146), P.Y(100) + 17, 'Q_2', { a: 'l', b: 1, c: C.accent, halo: 1 });
    b.text(P.X(-146), P.Y(0) - 8, 'Q_1', { a: 'l', b: 1, c: C.analog, halo: 1 });
    [[25, 'r'], [50, 'r'], [100, 'l']].forEach(([v, side]) => {
      b.mark(P.X(v), P.Y(s1(v)), { c: C.analog });
      b.mark(P.X(v), P.Y(s2(v)), { c: C.accent });
      b.text(P.X(v) + (side === 'l' ? -9 : 9), P.Y(s1(v)) + (side === 'l' ? 19 : 16), Math.round(s1(v)) + ' %', { a: side === 'l' ? 'r' : 'l', b: 1, sz: 12.5, c: C.analog, halo: 1 });
      b.text(P.X(v) + (side === 'l' ? -9 : 9), P.Y(s2(v)) - (side === 'l' ? 10 : 8), Math.round(s2(v)) + ' %', { a: side === 'l' ? 'r' : 'l', b: 1, sz: 12.5, c: C.accent, halo: 1 });
    });
    b.mark(P.X(0), P.Y(50), { c: C.ink });
    b.text(P.X(0) - 26, P.Y(50) + 4, '50 %', { a: 'r', b: 1, sz: 12.5, halo: 1 });
    return b.svg();
  }

  /** Inside an op-amp: the input pair with a mirror load and a current-source tail, then two more stages. */
  function insideFig() {
    const b = fig(740, 372, 'Inside an op-amp. The input stage is a long-tailed pair of NPN transistors Q1 and Q2 whose bases are the inverting and non-inverting inputs; a current source is its tail and a current mirror of two PNP transistors is its collector load. The single output of the pair drives a gain stage with the compensation capacitor C c across it, and a push-pull output stage drives the load.');
    b.panel(10, 10, 366, 352, 'Input stage: a long-tailed pair');
    const xa = 140.1, xb = 279.9;
    b.rail(100, 320, 62, '+V', { a: 'r' });
    const q3 = b.npn(xa + 9.9, 110, { s: 22, pnp: true, flip: true, mirror: true });
    const q4 = b.npn(xb - 9.9, 110, { s: 22, pnp: true, flip: true });
    b.line(q3.e[0], q3.e[1], q3.e[0], 62);
    b.line(q4.e[0], q4.e[1], q4.e[0], 62);
    b.line(q3.b[0], 110, q4.b[0], 110);
    const q1 = b.npn(xa - 9.9, 222, { s: 22 }), q2 = b.npn(xb + 9.9, 222, { s: 22, mirror: true });
    b.line(xa, q3.c[1], xa, q1.c[1]);
    b.line(xb, q4.c[1], xb, q2.c[1]);
    b.wire([[xa, 156], [210, 156], [210, 110]]);
    b.dot(xa, 156);
    b.dot(210, 110);
    b.wire([q1.e, [xa, 274], [xb, 274], q2.e]);
    b.dot(210, 274);
    b.isrc(210, 274, 210, 334);
    b.rail(170, 250, 334, '−V', { a: 'r' });
    b.text(186, 309, 'tail', { a: 'r', sz: 12.5, c: C.muted });
    b.text(210, 92, 'mirror load', { sz: 12.5, c: C.muted });
    b.text(xa - 36, 196, 'Q_1', { a: 'r', sz: 13, c: C.muted });
    b.text(xb + 36, 196, 'Q_2', { a: 'l', sz: 13, c: C.muted });
    // inputs
    b.line(q1.b[0], 222, 62, 222, { c: C.analog });
    b.term(62, 222, { c: C.analog });
    b.text(48, 228, '−', { b: 1, sz: 19, c: C.neg });
    b.text(62, 248, 'input', { sz: 12.5, c: C.muted });
    b.line(q2.b[0], 222, 344, 222, { c: C.analog });
    b.term(344, 222, { c: C.analog });
    b.text(359, 228, '+', { b: 1, sz: 17, c: C.pos });
    b.text(344, 248, 'input', { sz: 12.5, c: C.muted });
    // from the pair to the gain stage and the output stage
    b.dot(xb, 176);
    b.wire([[xb, 176], [404, 176]]);
    b.arrow(404, 176, 430, 176, { w: 2 });
    b.block(430, 146, 118, 60, 'Gain stage', 'gain ≈ hundreds');
    b.dot(412, 176);
    b.wire([[412, 176], [412, 108], [478, 108]]);
    b.cap(478, 108, 500, 108);
    b.wire([[500, 108], [566, 108], [566, 176]]);
    b.dot(566, 176);
    b.text(489, 88, 'C_c', { b: 1 });
    b.line(548, 176, 574, 176);
    b.arrow(574, 176, 592, 176, { w: 2 });
    b.block(592, 146, 104, 60, 'Output stage', 'push-pull');
    b.line(696, 176, 716, 176, { c: C.accent });
    b.term(716, 176, { c: C.accent });
    b.text(716, 160, 'out', { b: 1, sz: 13, c: C.accent });
    b.lines(489, 230, ['adds most of the gain;', 'C_c sets the bandwidth'], { sz: 12.5, c: C.muted, lh: 16 });
    b.lines(644, 230, ['drives', 'the load'], { sz: 12.5, c: C.muted, lh: 16 });
    b.lines(560, 300, ['The pair amplifies V_+ − V_− and rejects', 'what the two inputs have in common.'], { sz: 12.5, c: C.analog, lh: 17 });
    return b.svg();
  }

  /* -------------------------------------------------------------- lesson */
  EL.lesson({
    id: 'differential-amplifier',
    subcategory: 'amplifiers',
    title: 'The differential amplifier',
    summary: 'Two matched transistors sharing one tail current: how a long-tailed pair amplifies the difference between its inputs, rejects what they have in common, and becomes the input stage of every op-amp.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Explain how a long-tailed pair shares its tail current and how a differential input steers it from one side to the other',
      "Calculate the differential gain for a single-ended and a differential output from $r'_e$",
      'Calculate the common-mode gain and the CMRR (as a ratio and in decibels), and explain why a current-source tail improves it',
      'Describe the large-signal limit (about $\\pm 4V_T$) and the pair’s role as the input stage of an op-amp',
    ],
    references: [
      { book: 'grob', where: 'Chapter 33, section 33-1 Differential Amplifiers' },
      { book: 'floyd', where: 'Chapter 18, section 18-2 The Differential Amplifier (and 18-1 for the op-amp’s internal blocks)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.2 Bipolar Transistors: the differential amplifier)' },
    ],
    tags: ['differential amplifier', 'long-tailed pair', 'tail current', 'common-mode', 'CMRR', 'current mirror', 'op-amp input stage'],
    blocks: [
      {
        type: 'text',
        md:
          'A microphone cable, a thermocouple lead or an ECG electrode carries a tiny signal — and, on top of it, a large unwanted voltage picked up from the AC power wiring around it. The unwanted part is almost the same on both wires; the signal is the **difference** between them. What you need is an amplifier that responds to the difference and ignores whatever the two wires have in common.\n\n' +
          'That amplifier is the [[differential amplifier]], usually built as a **long-tailed pair**. Here is the picture to keep in mind: two transistors share a fixed allowance of current, supplied by the “tail”. The inputs cannot change the allowance — they can only argue about how it is **split**. Push one input up a few millivolts and that transistor grabs a bigger share; the other gets less by exactly the same amount.\n\n' +
          'It builds directly on the ' + K.lessonLink('common-emitter-amp', 'common-emitter amplifier') + ': each half is a transistor with a collector resistor, and the gain comes from the same $r\'_e$.',
      },
      { type: 'figure', svg: pairFig(), caption: 'The long-tailed pair. Two matched transistors with equal collector resistors; their emitters are joined and fed from one tail resistor $R_E$ to a negative supply. Each base is an input, each collector an output. The two emitter currents meet at the emitters and leave together as the tail current.' },
      {
        type: 'text',
        md:
          '## The DC picture: an even split\n\n' +
          'Ground both bases. Each base–emitter junction needs about 0.7 V, so the joined emitters sit at about −0.7 V. The tail resistor then has $V_{EE} - 0.7$ V across it, which fixes the [[tail current]]:',
      },
      {
        type: 'formula',
        tex: 'I_T = \\frac{V_{EE} - 0.7\\text{ V}}{R_E} \\quad I_{E1} = I_{E2} = \\frac{I_T}{2} \\quad V_C = V_{CC} - I_C R_C',
        caption: 'DC conditions with both inputs at 0 V (matched transistors, $I_C \\approx I_E$)',
        where: [['I_T', 'tail current (A)'], ['V_{EE}', 'size of the negative supply (V)'], ['R_E', 'tail resistor (Ω)'], ['I_{E1}, I_{E2}', 'emitter currents of the two transistors (A)'], ['V_C', 'collector voltage of either transistor (V)']],
      },
      {
        type: 'example',
        title: 'Biasing a long-tailed pair',
        problem: 'A pair runs from ±12 V with $R_C$ = 3.3 kΩ and $R_E$ = 5.6 kΩ, both bases grounded. Find the tail current, each emitter current, the collector voltages and $r\'_e$.',
        steps: [
          'Emitters at −0.7 V, so $R_E$ has 12 − 0.7 = 11.3 V across it: $I_T$ = 11.3 V / 5.6 kΩ = **2.02 mA**.',
          'The matched transistors split it evenly: $I_{E1} = I_{E2}$ = **1.01 mA**.',
          'Each collector resistor drops 1.01 mA × 3.3 kΩ = 3.33 V, so $V_{C1} = V_{C2}$ = 12 − 3.33 ≈ **8.67 V**. The output between the collectors is zero.',
          "$r'_e$ = 25 mV / 1.01 mA ≈ **24.8 Ω** for each transistor — the same rule as in a common-emitter stage.",
        ],
        answer: '$I_T$ ≈ 2.02 mA, 1.01 mA each, $V_C$ ≈ 8.67 V, $r\'_e$ ≈ 24.8 Ω.',
        figure: { svg: biasFig(false), caption: 'The pair as given: both bases at 0 V.' },
        solved: { svg: biasFig(true), caption: 'The DC picture. The emitters sit one junction drop below the grounded bases, which fixes the tail current; each side gets half of it.' },
      },
      {
        type: 'sim',
        id: 'diff-pair-inside',
        caption: 'The tail current (green) splits into the two collector currents (orange and blue); each charge’s speed is proportional to its branch current. Watch the sweep: a few tens of millivolts move most of the current to one side. Then stop the sweep and move $V_{cm}$ — the split does not change.',
      },
      {
        type: 'text',
        md:
          '## Steering: the differential input\n\n' +
          'Now raise $V_1$ by a small amount $v_d/2$ and lower $V_2$ by the same amount, so that the [[differential input voltage]] is $v_d = V_1 - V_2$. Because one emitter current rises exactly as much as the other falls, the joined emitters **do not move** — for a differential signal they behave as an AC ground. Each base–emitter junction therefore sees half the input, $v_d/2$, across its $r\'_e$:',
      },
      {
        type: 'steps',
        title: 'Where the differential gain comes from',
        items: [
          { title: 'Half the input per side', md: "With the emitter node still, each junction gets $v_d/2$, so each emitter current changes by $i_e = (v_d/2)/r'_e$ — one up, one down." },
          { title: 'Collector swing', md: 'Each collector current follows its emitter current, so each collector voltage changes by $i_e R_C$: one goes down, the other up.' },
          { title: 'Single-ended output', md: "Taking the output from one collector: $v_{out} = i_e R_C = v_d R_C / (2r'_e)$." },
          { title: 'Differential output', md: "Taking it *between* the two collectors adds both swings: $v_{out} = 2 i_e R_C = v_d R_C / r'_e$ — twice as much." },
        ],
      },
      {
        type: 'formula',
        tex: "A_{d(se)} = \\frac{R_C}{2r'_e} \\quad A_{d(diff)} = \\frac{R_C}{r'_e} \\quad r'_e = \\frac{25\\text{ mV}}{I_T/2}",
        caption: '[[Differential gain]] of a long-tailed pair: single-ended output (se) and output between the collectors (diff)',
        where: [['A_{d(se)}, A_{d(diff)}', 'differential voltage gain: output divided by $v_d$'], ['R_C', 'collector resistor of each side (Ω)'], ["r'_e", 'AC emitter resistance of each transistor (Ω)'], ['I_T/2', 'each transistor’s DC emitter current (A)']],
      },
      { type: 'figure', svg: outputsFig(), caption: 'Two ways to take the output, for a pair with $I_T$ = 1 mA and $R_C$ = 5 kΩ ($r\'_e$ = 50 Ω). A 5 mV input moves collector 2 by 0.25 V on top of its 7.5 V DC level (gain 50); between the two collectors the swing is 0.5 V around zero (gain 100).' },
      {
        type: 'compare',
        items: [
          { title: 'Single-ended output', md: "Output from one collector to ground. Gain $R_C/(2r'_e)$. Simple — one wire — but the output also carries the DC collector voltage and any common-mode leakage. One collector is inverting, the other non-inverting: $V_{out2}$ rises when $V_1$ rises." },
          { title: 'Differential output', md: "Output between the two collectors. Gain $R_C/r'_e$, twice as much, and the DC levels cancel. Anything that moves both collectors together — supply ripple, temperature, common-mode input — cancels too, as long as the two sides are matched." },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A long-tailed pair has a tail current of 1.5 mA and $R_C$ = 6.8 kΩ. What is its differential gain with a **single-ended** output? (Use 25 mV for $V_T$.)',
          answer: 102,
          calc: [{ expr: '1.5e-3/2', label: '$I_E$ in each transistor' }, { expr: '25e-3/Ans', label: "$r'_e$" }, { expr: '6.8e3/(2*Ans)', label: '$A_d$' }],
          tolerance: 0.02,
          explain: "Each transistor carries 0.75 mA, so $r'_e$ = 25 mV / 0.75 mA = 33.3 Ω. $A_d = R_C/(2r'_e)$ = 6800 / 66.7 = **102**. A differential output would give 204.",
        },
      },
      {
        type: 'text',
        md:
          '## Common-mode signals\n\n' +
          'Now move both inputs **together** by the same amount: a [[common-mode voltage]] $v_{cm}$. Neither transistor has any reason to take more than its half, so the split stays 50/50. But the emitter node follows the bases up, so the voltage across $R_E$ grows and the tail current rises a little. Both collector currents rise by half of that, and both collectors fall together.\n\n' +
          'For a common-mode signal the two halves carry the same current change, which all flows through $R_E$: from each half’s point of view the tail looks like $2R_E$. Each half becomes a heavily swamped common-emitter stage with gain $R_C/(2R_E)$ — small, because $R_E$ is much larger than $r\'_e$. That small leakage is the [[common-mode gain]].',
      },
      { type: 'figure', svg: modesFig(), caption: 'The pair of the last figure with a 9.3 kΩ tail resistor to −10 V in place of the current source (the tail current is still 1 mA). Left: 5 mV between the bases swings the collectors 0.25 V in opposite directions. Right: a common-mode input two hundred times larger, 1 V, moves both collectors together by only 0.27 V, and the voltage between them does not change at all.' },
      {
        type: 'formula',
        tex: 'A_{cm} = \\frac{R_C}{2R_E} \\quad CMRR = \\frac{A_d}{A_{cm}} \\quad CMRR_{dB} = 20\\log_{10}\\frac{A_d}{A_{cm}}',
        caption: 'Common-mode gain (single-ended output) and the [[common-mode rejection ratio]]',
        where: [['A_{cm}', 'common-mode gain: output divided by the common-mode input'], ['R_E', 'tail resistance (Ω) — or the output resistance of a current-source tail'], ['CMRR', 'how many times more the pair amplifies a difference than a common-mode signal']],
      },
      {
        type: 'text',
        md: "For the single-ended pair the ratio simplifies nicely: $CMRR = (R_C/2r'_e)/(R_C/2R_E) = R_E/r'_e$. The collector resistor drops out — only the **tail resistance** compared with $r'_e$ matters. To reject hum, make the tail look like a very large resistance.",
      },
      {
        type: 'example',
        title: 'How much hum gets through?',
        problem: 'A pair on ±15 V has $R_C$ = 10 kΩ and $R_E$ = 15 kΩ. Its inputs carry a 2 mV differential signal plus 1 V of 60 Hz power-line hum common to both. Find $A_d$ (single-ended), $A_{cm}$, the CMRR in dB, and the signal and hum at the output. Then repeat with a current-source tail of 2 MΩ output resistance.',
        steps: [
          "$I_T$ = (15 − 0.7)/15 k = 0.953 mA, so each side has 0.477 mA and $r'_e$ = 25 mV/0.477 mA = 52.4 Ω.",
          "$A_d = R_C/(2r'_e)$ = 10 k / 104.8 = **95.4**; $A_{cm} = R_C/(2R_E)$ = 10 k/30 k = **0.333**.",
          '$CMRR$ = 95.4/0.333 = 286, or $20\\log_{10}286$ = **49.1 dB**.',
          'At the output: signal 95.4 × 2 mV = **191 mV**, hum 0.333 × 1 V = **333 mV**. The hum is still bigger than the signal!',
          'With a 2 MΩ current-source tail: $A_{cm}$ = 10 k/4 M = 0.0025, hum out = **2.5 mV**, and $CMRR$ = 95.4/0.0025 ≈ 38,000 = **91.6 dB**. The signal is unchanged.',
        ],
        answer: '$A_d$ ≈ 95, $A_{cm}$ ≈ 0.33, 49 dB; 191 mV of signal with 333 mV of hum. With the current source: 2.5 mV of hum, ≈ 92 dB.',
        figure: { svg: humFig(), caption: 'The pair as given, with a single-ended output.' },
        solved: { svg: cmrrFig(), caption: 'The three gains on a decibel scale. The CMRR is the distance from the common-mode gain up to the differential gain: the current-source tail pushes the common-mode gain 42.5 dB further down and leaves the differential gain where it was.' },
      },
      {
        type: 'text',
        md:
          '## Why a current-source tail?\n\n' +
          'To make $R_E$ huge with a plain resistor you would need a huge negative supply to keep the same tail current. A transistor does the job far better. Its collector current hardly changes when its collector voltage changes, so seen from the emitters it looks like a resistance of hundreds of kilohms to megohms — while needing only a few volts. That is an [[ideal current source|current source]] tail.\n\n' +
          'Integrated circuits usually make the tail from a [[current mirror]]: one diode-connected transistor sets up a reference current, and a matched transistor with the same base–emitter voltage copies it. Matched transistors are easy on one chip, resistors of exact value are not — so op-amps use mirrors everywhere, for tails and as collector loads.',
      },
      { type: 'figure', svg: tailsFig(), caption: 'Three tails. (a) A resistor: simple, but its CMRR is only $R_E/r\'_e$. (b) A transistor current source: its base is held at a fixed voltage, so its collector current stays constant. (c) A current mirror: the right-hand transistor copies the reference current set by $R_{ref}$.' },
      {
        type: 'sim',
        id: 'cmrr-explorer',
        caption: 'CH1 is input 1: mostly hum. CH2 is the output. With the resistor tail the 400 Hz signal comes out amplified but the 60 Hz hum is visible underneath; switch to the current-source tail, or to a differential output, and the hum vanishes while the signal stays.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Differential output and matching',
        md: 'With the output taken between the collectors, a common-mode input moves both collectors by the same amount, so in a perfectly matched pair it cancels completely. Real resistors and transistors differ by a fraction of a percent, so a little leaks through — the CMRR is then set mostly by **matching**. That is why the best differential circuits are integrated: transistors made side by side on one chip match closely and stay at the same temperature.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A pair has $A_d$ = 120 and $A_{cm}$ = 0.012. What is its CMRR in decibels?',
          choices: ['40 dB', '60 dB', '80 dB', '10,000 dB'],
          answer: 2,
          calc: '20*log(120/0.012)',
          explain: 'The ratio is 120/0.012 = 10,000. In decibels, $20\\log_{10}10,000$ = 20 × 4 = **80 dB**.',
        },
      },
      {
        type: 'text',
        md:
          '## The large-signal limit\n\n' +
          'The gain formulas assume small signals. Because each transistor’s current grows exponentially with its base–emitter voltage, the exact split is an S-shaped curve:',
      },
      {
        type: 'formula',
        tex: 'I_{C1} = \\frac{I_T}{1 + e^{-v_d/V_T}} \\quad I_{C2} = \\frac{I_T}{1 + e^{+v_d/V_T}}',
        caption: 'Exact share of the tail current (matched transistors, $I_C \\approx I_E$). The difference $I_{C1} - I_{C2} = I_T\\tanh(v_d/2V_T)$.',
        where: [['v_d', 'differential input $V_1 - V_2$ (V)'], ['V_T', 'thermal voltage, about 25 mV at room temperature']],
      },
      { type: 'figure', svg: steerFig(), caption: 'The two shares of the tail current, drawn from the formula. Around zero the curves are straight lines (the green band): that is the linear amplifier. Beyond about ±100 mV they are flat: one transistor has the whole tail current and a larger input changes nothing.' },
      {
        type: 'table',
        caption: 'How the tail current divides as the differential input grows.',
        head: ['$v_d$', '0', '10 mV', '25 mV ($V_T$)', '50 mV', '100 mV ($4V_T$)'],
        rows: [['Share in $Q_1$', '50 %', '60 %', '73 %', '88 %', '98 %'], ['Share in $Q_2$', '50 %', '40 %', '27 %', '12 %', '2 %']],
      },
      {
        type: 'text',
        md:
          'Within about ±10 mV the curve is practically straight and the pair is a clean linear amplifier. Past $\\pm V_T$ it bends, and by about $\\pm 4V_T$ (±100 mV) one transistor carries nearly all the current: the pair has become a **current switch**. No input, however large, can make a collector current exceed $I_T$ — the tail is a built-in limit. Fast logic families (ECL) and the comparator behavior of an open-loop op-amp both come from this switching.',
      },
      {
        type: 'text',
        md:
          '## The input stage of every op-amp\n\n' +
          'Open up an ' + K.lessonLink('op-amp-basics', 'op-amp') + ' and the first thing the two input pins meet is a differential pair. Its bases **are** the + and − inputs. The pair amplifies $V_+ - V_-$ and rejects what they have in common, a second stage adds most of the gain, and a push-pull output stage drives the load. The ' + K.lessonLink('op-amp-basics', 'op-amp-inside animation') + ' showed the result from the outside; here is the inside.',
      },
      { type: 'figure', svg: insideFig(), caption: 'Inside an op-amp. The long-tailed pair, here with a current-source tail and a current-mirror load as in a real chip, amplifies the difference between the inputs; a gain stage with its compensation capacitor $C_c$ adds most of the gain; a push-pull stage drives the output. The gain stage inverts, which is why the base of $Q_1$ ends up as the inverting input.' },
      {
        type: 'text',
        md:
          'Several op-amp “imperfections” that you will meet in ' + K.lessonLink('nonideal-op-amps', 'non-ideal op-amp behavior') + ' are simply properties of this pair:\n\n' +
          '* The [[input bias current]] is the base current of the input transistors — tiny because the tail current is only a few microamps.\n' +
          '* The [[input offset voltage]] is the small mismatch between the two base–emitter voltages: the pair needs a fraction of a millivolt of $v_d$ to balance.\n' +
          '* The op-amp’s CMRR is the pair’s CMRR — usually 80 dB to well over 100 dB thanks to a current-source tail and matched transistors.\n' +
          '* The open-loop op-amp saturating at microvolts is the pair switching over at $\\pm 4V_T$, multiplied by the following stages.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes',
        md:
          "- **Using $I_T$ instead of $I_T/2$ for $r'_e$.** Each transistor carries half the tail current, so $r'_e = 25\\text{ mV}/(I_T/2)$: twice what the whole tail current would give.\n" +
          '- **Forgetting the 2 in $2R_E$.** The tail resistor carries both emitter currents, so for a common-mode signal it acts like $2R_E$ in each emitter: $A_{cm} = R_C/(2R_E)$.\n' +
          '- **Using $10\\log_{10}$ for CMRR.** CMRR is a ratio of voltage gains, so it takes $20\\log_{10}$: a ratio of 1000 is 60 dB, not 30 dB.\n' +
          '- **Mixing the two outputs.** Taking the output between the collectors doubles $A_d$. Say which output a gain or a CMRR figure belongs to.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Grob, section 33-1, analyzes the long-tailed pair with single-ended and differential inputs and outputs and defines CMRR in decibels. Floyd, section 18-2, describes the modes of operation (single-ended, differential and common-mode inputs) and the CMRR. Both use $r\'_e = 25\\text{ mV}/I_E$, as here.',
      },
      {
        type: 'keypoints',
        items: [
          'A long-tailed pair is two matched transistors sharing a **tail current** $I_T$; with equal inputs each carries $I_T/2$.',
          "A differential input $v_d$ steers the current from one side to the other. Gain $R_C/(2r'_e)$ single-ended, $R_C/r'_e$ between the collectors, with $r'_e = 25\\text{ mV}/(I_T/2)$.",
          'A common-mode input barely changes the split; with a resistor tail the gain is $A_{cm} = R_C/(2R_E)$, so $CMRR = R_E/r\'_e$ (single-ended).',
          'CMRR in decibels is $20\\log_{10}(A_d/A_{cm})$. A current-source or current-mirror tail looks like megohms and pushes it to 80–100 dB or more; a differential output with matched parts rejects common mode almost completely.',
          'The pair is linear only for small inputs: practically straight within about ±10 mV, bending past $\\pm V_T$ ≈ ±25 mV; by $\\pm 4V_T$ ≈ ±100 mV one side has about 98 % of the current.',
          'Every op-amp’s input stage is a differential pair: its bias current, offset voltage and CMRR come from here.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Both bases of a matched long-tailed pair are at 0 V and the tail current is 3 mA. How much emitter current does each transistor carry?',
        choices: ['3 mA each', '1.5 mA each', '0 mA — both are off', 'It depends on $R_C$'],
        answer: 1,
        explain: 'With equal base voltages the matched transistors share the tail current equally: **1.5 mA** each. $R_C$ only sets the collector voltages.',
      },
      {
        type: 'numeric',
        q: 'A pair has a tail current of 2 mA and $R_C$ = 4.7 kΩ. What is its single-ended differential gain? ($V_T$ = 25 mV)',
        answer: 94,
        calc: [{ expr: '2e-3/2', label: '$I_E$ in each transistor' }, { expr: '25e-3/Ans', label: "$r'_e$" }, { expr: '4.7e3/(2*Ans)', label: '$A_d$' }],
        tolerance: 0.02,
        explain: "Each side carries 1 mA, so $r'_e$ = 25 Ω. $A_d = R_C/(2r'_e)$ = 4700/50 = **94**.",
      },
      {
        type: 'numeric',
        q: 'A differential amplifier has $A_d$ = 80 and $A_{cm}$ = 0.02. What is its CMRR in decibels?',
        answer: 72.04,
        calc: [{ expr: '80/0.02', label: '$A_d/A_{cm}$' }, { expr: '20*log(Ans)', label: 'CMRR in dB' }],
        unit: 'dB',
        tolerance: 0.01,
        explain: '$A_d/A_{cm}$ = 4000, and $20\\log_{10}4000$ = **72.0 dB**.',
      },
      {
        type: 'tf',
        q: 'Taking the output between the two collectors, instead of from one collector to ground, doubles the differential gain.',
        answer: true,
        explain: "One collector falls by $i_eR_C$ while the other rises by the same amount, so the difference between them is $2i_eR_C$: gain $R_C/r'_e$ instead of $R_C/(2r'_e)$.",
      },
      {
        type: 'multi',
        q: 'Which of these **raise** the CMRR of a long-tailed pair? (Select all that apply.)',
        choices: [
          'Replacing the tail resistor with a transistor current source',
          'Taking a differential output between well-matched collectors',
          'Making $R_E$ larger, with a larger negative supply to keep the same tail current',
          'Halving both collector resistors',
          'Making the differential input signal larger',
        ],
        answer: [0, 1, 2],
        explain: 'Single-ended, $CMRR = R_E/r\'_e$, so a larger (or current-source) tail raises it. A differential output cancels the common-mode swing if the halves match. Halving $R_C$ lowers both gains equally (no change in the ratio), and the signal size does not affect the ratio at all.',
      },
      {
        type: 'order',
        q: '$V_1$ rises by a few millivolts while $V_2$ stays put. Put the events in order.',
        items: [
          'The base–emitter voltage of $Q_1$ increases slightly',
          '$Q_1$ takes a bigger share of the tail current, so $Q_2$ gets less',
          '$V_{C1}$ falls and $V_{C2}$ rises',
          'The differential output $V_{C2} - V_{C1}$ becomes positive',
        ],
        explain: 'The tail fixes the total, so any current $Q_1$ gains is current $Q_2$ loses; the collector resistors turn the opposite current changes into opposite voltage swings.',
      },
      {
        type: 'mcq',
        q: 'Roughly how large a differential input makes one transistor of the pair carry about 98 % of the tail current (at room temperature)?',
        choices: ['About 1 mV', 'About 25 mV ($V_T$)', 'About 100 mV ($4V_T$)', 'About 0.7 V'],
        answer: 2,
        explain: '$I_{C1}/I_T = 1/(1 + e^{-v_d/V_T})$; at $v_d = 4V_T$ ≈ 100 mV this is $1/(1 + e^{-4})$ ≈ 0.98. Beyond that the pair is fully switched.',
      },
      {
        type: 'match',
        q: 'Match each term with its meaning.',
        pairs: [
          ['Tail current', 'the fixed total current the two transistors share'],
          ['Differential gain', 'output divided by V1 − V2'],
          ['Common-mode gain', 'output divided by a voltage applied to both inputs'],
          ['CMRR', 'differential gain divided by common-mode gain'],
        ],
        explain: 'A good differential amplifier has a large differential gain, a tiny common-mode gain, and so a large CMRR.',
      },
      {
        type: 'mcq',
        q: 'Why is the input stage of almost every op-amp a differential pair?',
        choices: [
          'It amplifies only the difference between the + and − inputs and rejects what they have in common',
          'It has the lowest possible output resistance',
          'It needs no power supply',
          'It makes the op-amp’s gain exactly 1',
        ],
        answer: 0,
        explain: 'The op-amp’s defining job is $V_{out} = A_{OL}(V_+ - V_-)$. The pair’s bases are the two inputs; it responds to their difference and its CMRR rejects the common part. Its base currents and its mismatch are the op-amp’s input bias current and offset voltage.',
      },
      { type: 'gen', exercise: 'diffamp-gain' },
    ],
  });
})();
