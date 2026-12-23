/* Lesson: Summing, difference and follower circuits (Analog → Operational amplifiers). */
(function () {
  const K = EL.oa2Kit;
  const F = K.fig;

  /**
   * Inverting summing amplifier drawn into b; (x, y) = middle of the op-amp's left edge.
   * o: {ins: [{v, r, rv, i, dir, c}], rf, rfv, ifl, out, tag, sp (row spacing), lenIn}. Returns its key points.
   */
  function summer(b, x, y, o) {
    const C = b.C;
    const n = o.ins.length;
    const sp = o.sp || 52;
    const A = b.opamp(x, y, { h: 84 });
    const yM = A.inv[1], yP = A.non[1];
    const xn = x - 44, xb = x - 84, xt = xb - (o.lenIn || 176), xo = A.out[0] + 30, yT = y - 72;
    const ys = o.ins.map((_, i) => yM + (i - (n - 1) / 2) * sp);
    o.ins.forEach((p, i) => {
      const yy = ys[i];
      b.line(xt, yy, xt + 18, yy);
      b.res(xt + 18, yy, xb - 62, yy);
      b.line(xb - 62, yy, xb, yy);
      b.input(xt, yy, p.v, { c: p.c });
      b.named((xt + 18 + xb - 62) / 2, yy - 14, p.r, p.rv);
      if (p.i) {
        b.flow(xb - 32, yy, p.dir || 1, 0);
        b.text(xb - 32, yy - 11, p.i, { b: 1, sz: 12.5, c: C.analog });
      }
    });
    b.line(xb, ys[0], xb, ys[n - 1]);
    ys.forEach((yy, i) => {
      if (i > 0 && i < n - 1 && Math.abs(yy - yM) > 1) b.dot(xb, yy);
    });
    b.dot(xb, yM);
    b.line(xb, yM, x, yM);
    b.line(xn, yM, xn, yT);
    b.res(xn, yT, xo, yT);
    b.line(xo, yT, xo, y);
    b.line(A.out[0], y, xo, y);
    b.dot(xo, y);
    b.named((xn + xo) / 2, yT - 14, o.rf, o.rfv);
    if (o.ifl) {
      b.flow(xo, y - 36, 0, 1);
      b.text(xo + 12, y - 32, o.ifl, { a: 'l', b: 1, sz: 12.5, c: C.analog });
    }
    b.wire([[x, yP], [x - 18, yP], [x - 18, yP + 14]]);
    b.gnd(x - 18, yP + 14);
    const xe = xo + (o.outLen || 34);
    b.line(xo, y, xe, y, { c: C.accent });
    b.term(xe, y, { c: C.accent });
    if (o.out) b.text(xe + 10, y + 5, o.out, { a: 'l', b: 1, c: C.accent });
    if (o.tag) {
      b.line(xn, yM + 8, xn, y + 78, { c: C.accent, w: 1.2, dash: '3 3' });
      b.text(xn, y + 95, o.tag, { b: 1, sz: 12.5, c: C.accent });
    }
    b.mark(xn, yM, { r: 5 });
    return { xn, xb, xt, xo, xe, yM, yP, yT, ys };
  }

  /** Inverting summing amplifier with three inputs and the currents meeting at the summing point. */
  function summerSvg() {
    const b = F(680, 236, 'Inverting summing amplifier: three inputs through R1, R2 and R3 meet at the summing point, which the op-amp holds at 0 V; their currents add and the total returns through Rf to the output');
    summer(b, 380, 118, {
      ins: [{ v: 'V_1', r: 'R_1', i: 'I_1' }, { v: 'V_2', r: 'R_2', i: 'I_2' }, { v: 'V_3', r: 'R_3', i: 'I_3' }],
      rf: 'R_f', ifl: 'I_f = I_1 + I_2 + I_3', out: 'V_{out}', tag: 'summing point, held at 0 V',
    });
    return b.svg();
  }

  /** The worked example: the circuit as given, or with its currents and output. */
  function sumExampleSvg(solved) {
    const b = F(690, 236, solved
      ? 'The summing amplifier of the example with its results: 50 microamps in through R1, 54.5 microamps out through R2, 42.6 microamps in through R3, 38.0 microamps through Rf, output −0.836 volts'
      : 'Summing amplifier with R1 = 10 kilohms, R2 = 22 kilohms, R3 = 47 kilohms and Rf = 22 kilohms; inputs +0.5 volts, −1.2 volts and +2.0 volts');
    summer(b, 392, 118, {
      ins: [
        { v: 'V_1 = +0.5 V', r: 'R_1', rv: '10 kΩ', i: solved && '50 µA' },
        { v: 'V_2 = −1.2 V', r: 'R_2', rv: '22 kΩ', i: solved && '54.5 µA', dir: -1 },
        { v: 'V_3 = +2.0 V', r: 'R_3', rv: '47 kΩ', i: solved && '42.6 µA' },
      ],
      rf: 'R_f', rfv: '22 kΩ', ifl: solved && '38.0 µA', out: solved ? 'V_{out} = −0.836 V' : 'V_{out} = ?',
      tag: solved ? '0 V: 50 − 54.5 + 42.6 = 38.0 µA' : null,
    });
    return b.svg();
  }

  /** A binary-weighted adder as a 4-bit DAC: the circuit and its computed staircase. */
  function dacSvg() {
    const b = F(760, 290, 'Scaling adder with input resistors of 10, 20, 40 and 80 kilohms and a 10 kilohm feedback resistor, fed by four bits of 0 or 5 volts; its output falls in equal steps of 0.625 volts from 0 to −9.375 volts as the binary number counts from 0000 to 1111');
    const C = b.C;
    const R = [10e3, 20e3, 40e3, 80e3], Rf = 10e3, VH = 5;
    summer(b, 300, 142, {
      ins: [{ v: 'b_3', r: 'R', rv: '10 kΩ' }, { v: 'b_2', r: '2R', rv: '20 kΩ' }, { v: 'b_1', r: '4R', rv: '40 kΩ' }, { v: 'b_0', r: '8R', rv: '80 kΩ' }],
      rf: 'R_f', rfv: '10 kΩ', sp: 50, lenIn: 150, outLen: 22,
    });
    b.text(52, 272, 'each bit: 0 V or +5 V', { a: 'l', sz: 12.5, c: C.analog });
    const vout = (code) => -Rf * R.reduce((s, r, k) => s + (((code >> (3 - k)) & 1) * VH) / r, 0);
    const P = b.plot({ x: 508, y: 34, w: 226, h: 196, x0: 0, x1: 16, y0: -10, y1: 0 });
    P.yticks([0, -2.5, -5, -7.5, -10], (v) => (v === 0 ? '0' : String(v).replace('-', '−')) + ' V');
    b.line(508, 34, 508, 230, { c: C.ink, w: 1.6 });
    b.line(508, 230, 734, 230, { c: C.ink, w: 1.6 });
    [0, 4, 8, 12].forEach((k) => {
      b.line(P.X(k + 0.5), 230, P.X(k + 0.5), 235, { c: C.ink, w: 1.4 });
      b.text(P.X(k + 0.5), 249, ('000' + k.toString(2)).slice(-4), { sz: 12, c: C.muted, mono: 1 });
    });
    const pts = [];
    for (let k = 0; k < 16; k++) pts.push([P.X(k), P.Y(vout(k))], [P.X(k + 1), P.Y(vout(k))]);
    b.trace(pts, { c: C.accent, w: 2.4 });
    b.text(621, 270, 'binary input b_3 b_2 b_1 b_0', { sz: 12.5, c: C.muted });
    b.text(508, 22, 'V_{out}', { a: 'l', b: 1, sz: 13, c: C.accent });
    b.mark(P.X(8.5), P.Y(vout(8)), { r: 4 });
    b.text(P.X(8.5) + 8, P.Y(vout(8)) - 9, '1000: −5 V', { a: 'l', b: 1, sz: 12.5, c: C.accent, halo: 1 });
    b.mark(P.X(15.5), P.Y(vout(15)), { r: 4 });
    b.text(P.X(14.5), P.Y(vout(15)) + 6, '1111: −' + Math.abs(vout(15)).toFixed(3) + ' V', { a: 'r', b: 1, sz: 12.5, c: C.accent });
    b.text(P.X(1.2), P.Y(-7.4), 'one step = ' + Math.abs(vout(1)).toFixed(3) + ' V', { a: 'l', sz: 12.5, c: C.muted, halo: 1 });
    return b.svg();
  }

  /** The two-channel mixer of the callout. */
  function mixerSvg() {
    const b = F(660, 200, 'Two-channel audio mixer: a microphone through 4.7 kilohms and a line-level player through 100 kilohms into the summing point, with a 100 kilohm feedback resistor, giving the microphone a gain of about 21 and the player a gain of 1');
    const C = b.C;
    const g = summer(b, 392, 108, {
      ins: [{ v: 'microphone', r: 'R_1', rv: '4.7 kΩ' }, { v: 'player', r: 'R_2', rv: '100 kΩ' }],
      rf: 'R_f', rfv: '100 kΩ', sp: 64, out: 'V_{out}',
    });
    b.text(g.xt + 4, g.ys[0] + 21, 'gain −100/4.7 ≈ −21', { a: 'l', sz: 12.5, c: C.muted });
    b.text(g.xt + 4, g.ys[1] + 21, 'gain −100/100 = −1', { a: 'l', sz: 12.5, c: C.muted });
    b.text(g.xn + 4, 186, '0 V: neither source feels the other', { sz: 12.5, b: 1, c: C.accent });
    b.line(g.xn, g.yM + 8, g.xn, 170, { c: C.accent, w: 1.2, dash: '3 3' });
    return b.svg();
  }

  /**
   * Difference amplifier drawn into b; (x, y) = middle of the op-amp's left edge.
   * o: {v1, v2 (input labels; null = no label), g1, g2 (that input grounded), r1…r4, r1v…r4v, out, outBelow,
   *     lenIn, outLen, xn (distance of the two input nodes from the op-amp), mid (text between the inputs)}.
   */
  function diffAmp(b, x, y, o) {
    const C = b.C;
    const A = b.opamp(x, y, { h: 84 });
    const yM = A.inv[1], yP = A.non[1];
    const xn = x - (o.xn || 80), xt = xn - (o.lenIn || 140), xo = A.out[0] + 30, yT = y - 72;
    b.res(xt, yM, xn, yM);
    b.line(xn, yM, x, yM);
    b.line(xn, yM, xn, yT);
    b.res(xn, yT, xo, yT);
    b.line(xo, yT, xo, y);
    b.line(A.out[0], y, xo, y);
    b.res(xt, yP, xn, yP);
    b.line(xn, yP, x, yP);
    b.res(xn, yP, xn, yP + 68, { len: 44 });
    b.gnd(xn, yP + 68);
    b.dot(xn, yM);
    b.dot(xn, yP);
    b.dot(xo, y);
    if (o.g1) b.gnd(xt, yM);
    else if (o.v1 !== undefined) b.input(xt, yM, o.v1, { c: C.analog });
    if (o.g2) b.gnd(xt, yP);
    else if (o.v2 !== undefined) b.input(xt, yP, o.v2, { c: C.field });
    b.named((xt + xn) / 2, yM - 14, o.r1 || 'R_1', o.r1v);
    b.named((xt + xn) / 2, yP - 14, o.r3 || 'R_3', o.r3v);
    b.named((xn + xo) / 2, yT - 14, o.r2 || 'R_2', o.r2v);
    b.named(xn + 14, yP + (o.r4v ? 32 : 40), o.r4 || 'R_4', o.r4v, { a: 'l' });
    if (o.mid) b.text((xn + x) / 2 + 2, (yM + yP) / 2 + 4.5, o.mid, { sz: 12.5, b: 1, c: o.midC || C.good });
    const xe = xo + (o.outLen || 34);
    b.line(xo, y, xe, y, { c: C.accent });
    b.term(xe, y, { c: C.accent });
    if (o.out) {
      if (o.outBelow) b.text(xe + 4, y + 23, o.out, { a: 'r', b: 1, c: C.accent });
      else b.text(xe + 10, y + 5, o.out, { a: 'l', b: 1, c: C.accent });
    }
    return { A, xn, xt, xo, xe, yM, yP, yT };
  }

  /** Difference amplifier (four resistors). */
  function diffSvg() {
    const b = F(600, 250, 'Difference amplifier: V1 through R1 to the inverting input with R2 as feedback; V2 through the R3–R4 divider to the non-inverting input; the feedback holds the two inputs at the same voltage');
    diffAmp(b, 330, 112, { v1: 'V_1', v2: 'V_2', out: 'V_{out}', mid: 'V_− = V_+' });
    return b.svg();
  }

  /** Superposition: the difference amplifier with one input at a time. */
  function superSvg() {
    const b = F(760, 322, 'The difference amplifier taken one input at a time. With V2 grounded it is an inverting amplifier, output −(R2/R1) V1. With V1 grounded it is a divider R3–R4 followed by a non-inverting amplifier of gain 1 + R2/R1');
    const C = b.C;
    b.panel(8, 8, 368, 306, 'V_1 alone (V_2 grounded)', { c: C.analog });
    b.panel(384, 8, 368, 306, 'V_2 alone (V_1 grounded)', { c: C.field });
    const o = { lenIn: 96, xn: 62, outLen: 24, out: 'V_{out}', outBelow: 1 };
    const g1 = diffAmp(b, 212, 132, Object.assign({ v1: 'V_1', g2: 1, mid: '0 V' }, o));
    b.lines(22, 262, ['R_3 and R_4 carry no current: the + input is at 0 V.', 'An inverting amplifier:'], { a: 'l', sz: 12.5, c: C.muted, lh: 17 });
    b.text(192, 302, 'V_{out} = −(R_2 / R_1) V_1', { b: 1, sz: 14, c: C.analog });
    const g2 = diffAmp(b, 588, 132, Object.assign({ g1: 1, v2: 'V_2', mid: 'V_+' }, o));
    b.lines(398, 262, ['Divider: V_+ = V_2 R_4 / (R_3 + R_4). Then a', 'non-inverting amplifier with R_1 as its ground leg:'], { a: 'l', sz: 12.5, c: C.muted, lh: 17 });
    b.text(568, 302, 'V_{out} = (1 + R_2 / R_1) V_+', { b: 1, sz: 14, c: C.field });
    void g1;
    void g2;
    return b.svg();
  }

  /** The strain-gauge bridge example: as given, or with the node voltages, the current and the output. */
  function bridgeSvg(solved) {
    const b = F(700, 262, solved
      ? 'The bridge example solved: both op-amp inputs sit at 2.484 volts, 6.84 microamps flows through R1 and R2, and the output is 1.80 volts; the 2.5 volts common to both inputs is canceled'
      : 'A bridge with outputs of 2.491 and 2.509 volts feeding a difference amplifier with R1 = R3 = 1 kilohm and R2 = R4 = 100 kilohms');
    const C = b.C;
    const g = diffAmp(b, 430, 116, {
      r1v: '1 kΩ', r3v: '1 kΩ', r2v: '100 kΩ', r4v: '100 kΩ', lenIn: 110,
      out: solved ? 'V_{out} = 1.80 V' : 'V_{out} = ?', mid: solved ? '2.484 V' : null,
    });
    b.box(16, g.yM - 34, 96, g.yP - g.yM + 68, { c: C.ink, fill: C.panel, r: 8, w: 2 });
    b.text(64, (g.yM + g.yP) / 2 - 3, 'bridge', { b: 1, sz: 13.5 });
    b.text(64, (g.yM + g.yP) / 2 + 14, '5 V supply', { sz: 12.5, c: C.muted });
    b.line(112, g.yM, g.xt, g.yM, { c: C.analog });
    b.line(112, g.yP, g.xt, g.yP, { c: C.field });
    b.text(120, g.yM - 9, 'V_1 = 2.491 V', { a: 'l', b: 1, sz: 13, c: C.analog });
    b.text(120, g.yP - 9, 'V_2 = 2.509 V', { a: 'l', b: 1, sz: 13, c: C.field });
    if (solved) {
      b.flow(g.xn - 20, g.yM, 1, 0);
      b.flow(g.xo, 116 - 36, 0, 1);
      b.text(g.xo + 12, 116 - 32, '6.84 µA', { a: 'l', b: 1, sz: 12.5, c: C.analog });
      b.lines(16, 226, ['both inputs: 2.509 V × 100/101 = 2.484 V', 'R_2 drops 6.84 µA × 100 kΩ = 0.684 V'], { a: 'l', sz: 12.5, c: C.muted, lh: 17 });
      b.text(690, 180, 'difference 18 mV × 100', { a: 'r', b: 1, sz: 12.5, c: C.accent });
      b.text(690, 197, 'common 2.5 V: canceled', { a: 'r', sz: 12.5, c: C.muted });
    }
    return b.svg();
  }

  /** CMRR against resistor mismatch, from CMRR = (1 + R2/R1)/δ. */
  function cmrrSvg() {
    const b = F(660, 330, 'Common-mode rejection ratio in decibels against the mismatch of the resistor ratios on a logarithmic scale, for differential gains of 1, 10 and 100: every tenfold improvement in matching adds 20 decibels; the bridge example with 4 percent mismatch reaches 68 decibels, a network trimmed to 0.01 percent reaches 120 decibels');
    const C = b.C;
    const P = b.plot({ x: 74, y: 24, w: 420, h: 236, x0: 0.01, x1: 10, y0: 20, y1: 130, log: 1 });
    P.xticks([0.01, 0.1, 1, 10], (v) => v + ' %');
    P.yticks([20, 40, 60, 80, 100, 120], (v) => v + ' dB');
    P.axes();
    const db = (G, pc) => 20 * Math.log10((1 + G) / (pc / 100));
    [[100, C.accent, 'gain 100'], [10, C.analog, 'gain 10'], [1, C.muted, 'gain 1']].forEach(([G, col, lab]) => {
      P.curve((pc) => db(G, pc), 0.01, 10, { c: col, w: 2.4 });
      b.text(P.X(10) + 8, P.Y(db(G, 10)) + 4, lab, { a: 'l', b: 1, sz: 12.5, c: col });
    });
    b.mark(P.X(4), P.Y(db(100, 4)));
    b.lines(P.X(10) - 2, P.Y(db(100, 4)) - 38, ['four 1 % resistors,', 'up to 4 % apart: ' + Math.round(db(100, 4)) + ' dB'], { a: 'r', b: 1, sz: 12.5, c: C.accent });
    b.mark(P.X(0.01), P.Y(db(100, 0.01)));
    b.text(P.X(0.01) + 10, P.Y(db(100, 0.01)) - 2, 'network trimmed to 0.01 %: ' + Math.round(db(100, 0.01)) + ' dB', { a: 'l', b: 1, sz: 12.5, c: C.accent, halo: 1 });
    b.text(284, 300, 'mismatch δ between R_4 / R_3 and R_2 / R_1', { sz: 12.5, c: C.muted });
    b.vtext(20, 142, 'CMRR', { sz: 12.5 });
    b.text(P.X(0.012), P.Y(34), 'every 10× better match: +20 dB', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** The follower example: a weak sensor into a converter, directly and through a follower. */
  function followerSvg(solved) {
    const b = F(760, 250, solved
      ? 'The sensor example solved. Directly: 8.33 microamps flows, 0.833 volts is lost in the sensor and the converter sees 0.167 volts. Through a follower: almost no current flows in the sensor, both follower terminals are at 1.00 volt and the op-amp supplies the 50 microamps'
      : 'A sensor of 1.00 volt with 100 kilohms internal resistance feeding a converter input of 20 kilohms: on the left directly, on the right through a voltage follower');
    const C = b.C;
    const ys = 96;
    b.panel(8, 8, 300, 234, 'Directly');
    b.panel(316, 8, 436, 234, 'Through a follower');
    const sensor = (x0) => {
      b.box(x0, 52, 124, 152, { c: C.muted, dash: '5 4', w: 1.2, r: 8 });
      b.text(x0 + 62, 194, 'sensor', { sz: 12.5, c: C.muted });
      b.bat(x0 + 26, 114, x0 + 26, 156, { plus: false });
      b.line(x0 + 26, ys, x0 + 26, 114);
      b.gnd(x0 + 26, 156);
      b.text(x0 + 48, 146, '1.00 V', { a: 'l', sz: 12.5, b: 1 });
      b.res(x0 + 26, ys, x0 + 124, ys);
      b.text(x0 + 75, ys - 14, '100 kΩ', { sz: 12.5, b: 1 });
    };
    const load = (xr, yy) => {
      b.box(xr - 28, 52, 90, 152, { c: C.muted, dash: '5 4', w: 1.2, r: 8 });
      b.text(xr + 17, 194, 'converter', { sz: 12.5, c: C.muted });
      b.res(xr, yy, xr, 156, { len: 40 });
      b.gnd(xr, 156);
      b.text(xr + 13, (yy + 156) / 2 + 4.5, '20 kΩ', { a: 'l', sz: 12.5, b: 1 });
    };
    // directly
    sensor(18);
    b.line(142, ys, 232, ys);
    load(232, ys);
    b.mark(172, ys, { r: 4.5 });
    b.text(172, ys - 12, solved ? '0.167 V' : '? V', { b: 1, sz: 13, c: C.accent });
    if (solved) {
      b.flow(190, ys, 1, 0);
      b.text(174, ys + 22, '8.33 µA', { b: 1, sz: 12.5, c: C.analog });
      b.text(93, ys + 22, '0.833 V lost', { sz: 12.5, c: C.bad, b: 1 });
    }
    // through a follower
    sensor(326);
    const A = b.opamp(516, ys + 21.6, { h: 80, plusTop: 1 });
    b.line(450, ys, 516, ys);
    const xo = A.out[0] + 20, yo = A.out[1];
    b.wire([[A.out[0], yo], [xo, yo], [xo, yo + 62], [498, yo + 62], [498, A.inv[1]], [516, A.inv[1]]]);
    b.dot(xo, yo);
    b.line(xo, yo, 686, yo);
    load(686, yo);
    b.mark(xo + 20, yo, { r: 4.5 });
    b.text(xo + 20, yo - 12, solved ? '1.00 V' : '? V', { b: 1, sz: 13, c: C.accent });
    if (solved) {
      b.text(483, ys - 12, '1.00 V', { b: 1, sz: 13, c: C.accent });
      b.text(483, ys + 20, '≈ 0 µA', { b: 1, sz: 12.5, c: C.analog });
      b.flow(xo + 38, yo, 1, 0);
      b.text(xo + 22, yo + 22, '50 µA', { b: 1, sz: 12.5, c: C.analog });
    }
    return b.svg();
  }

  /** Transimpedance amplifier into b. o: {i, rf, rfv, out, tag}. */
  function tia(b, x, y, o) {
    const C = b.C;
    const g = b.stage(x, y, { inp: 'none' });
    const xd = g.xn - 70;
    b.line(xd, g.yM, g.xn, g.yM);
    b.diode(xd, g.yM + 84, xd, g.yM, { kind: 'photo', side: -1 });
    b.gnd(xd, g.yM + 84);
    if (!o.plain) {
      b.text(xd - 42, g.yM + 28, 'light', { a: 'r', sz: 12.5, c: C.muted });
      b.text(xd - 18, g.yM + 72, 'photodiode', { a: 'r', sz: 12.5, c: C.muted });
    }
    b.flow(xd + 36, g.yM, -1, 0);
    b.text(xd + 36, g.yM - 11, o.i, { b: 1, sz: 12.5, c: C.analog });
    b.flow((g.xn + g.xo) / 2 - 48, g.yT, -1, 0);
    b.named((g.xn + g.xo) / 2, g.yT - 14, o.rf || 'R_f', o.rfv);
    b.mark(g.xn, g.yM, { r: 5 });
    if (o.tag) b.text(g.xn - 4, g.yM + 21, o.tag, { b: 1, sz: 12.5, c: C.accent });
    b.outTerm(g, o.out);
    return g;
  }

  /** Transimpedance amplifier with a photodiode at the summing point. */
  function tiaSvg() {
    const b = F(600, 232, 'Transimpedance amplifier: a photodiode from the inverting input to ground, Rf from the output back to the inverting input; the photocurrent flows from the output through Rf and down through the diode, so the output is positive');
    tia(b, 300, 112, { i: 'I', out: 'V_{out} = +I R_f' });
    b.text(300, 222, 'the node, and the diode, stay at 0 V', { b: 1, sz: 12.5, c: b.C.accent });
    return b.svg();
  }

  /** Why not a resistor alone: the photodiode into a load resistor, and into the summing point. */
  function tiaVsSvg() {
    const b = F(720, 282, 'Two ways to turn a photodiode current into a voltage. Left: through a 1 megohm resistor to ground, where the 3 volts wanted would appear across the diode itself and forward-bias it. Right: into the summing point of a transimpedance amplifier, where the diode stays at 0 volts and the output follows the light');
    const C = b.C;
    b.panel(8, 8, 348, 266, 'A resistor alone');
    b.panel(364, 8, 348, 266, 'Transimpedance amplifier');
    // left
    const xd = 96, xr = 206, yT = 92, yG = 184;
    b.diode(xd, yT, xd, yG, { kind: 'photo', side: 1 });
    b.gnd(xd, yG);
    b.wire([[xd, yT], [xr + 70, yT]]);
    b.res(xr, yT, xr, yG, { len: 44 });
    b.gnd(xr, yG);
    b.dot(xr, yT);
    b.term(xr + 70, yT, { c: C.bad });
    b.text(xr + 14, (yT + yG) / 2 + 5, '1 MΩ', { a: 'l', b: 1, sz: 13 });
    b.flow((xd + xr) / 2, yT, 1, 0);
    b.text((xd + xr) / 2, yT - 11, '3 µA', { b: 1, sz: 12.5, c: C.analog });
    b.text(xr + 70, yT - 12, '3 V ?', { b: 1, c: C.bad });
    b.lines(22, 236, ['the 3 V would sit across the diode and', 'forward-bias it: no longer a true reading'], { a: 'l', sz: 12.5, c: C.bad, b: 1, lh: 17 });
    // right
    tia(b, 540, 138, { i: '3 µA', rfv: '1 MΩ', out: null, tag: '0 V', plain: 1 });
    b.text(696, 162, '+3 V', { a: 'r', b: 1, c: C.accent });
    b.lines(378, 236, ['the diode stays at 0 V, so its current, and', 'the output, follow the light'], { a: 'l', sz: 12.5, c: C.accent, b: 1, lh: 17 });
    return b.svg();
  }

  /** What each input of the difference amplifier sees, with the sensor's own resistance in front. */
  function inResSvg() {
    const b = F(700, 262, 'Difference amplifier with a sensor resistance RS in series with each input. Input 1 sees R1, input 2 sees R3 plus R4, and the sensor resistances add to R1 and R3, so the two ratios no longer match');
    const C = b.C;
    const g = diffAmp(b, 450, 116, { lenIn: 100, out: 'V_{out}' });
    [[g.yM, 'V_1', C.analog], [g.yP, 'V_2', C.field]].forEach(([yy, name, col]) => {
      b.res(110, yy, g.xt, yy, { c: C.bad });
      b.input(110, yy, name, { c: col });
      b.named((110 + g.xt) / 2, yy - 14, 'R_S', null, { c: C.bad });
    });
    b.text((110 + g.xt) / 2, g.yP + 28, 'inside the sensor', { sz: 12.5, c: C.bad });
    b.lines(24, 214, ['input 1 sees R_1; input 2 sees R_3 + R_4', 'R_S adds to R_1 and to R_3, so R_4 / R_3', 'and R_2 / R_1 no longer match'], { a: 'l', sz: 12.5, c: C.muted, lh: 17 });
    return b.svg();
  }

  /** The light meter example as given. */
  function lightGivenSvg() {
    const b = F(600, 214, 'Transimpedance amplifier with a photodiode that pulls 3 microamps out of the summing point; the feedback resistor is to be chosen for an output of +3 volts');
    tia(b, 300, 112, { i: '3 µA', rfv: '= ?', out: '+3 V wanted' });
    return b.svg();
  }

  /** The light meter solved: output against photocurrent for Rf = 1 MΩ. */
  function lightSolvedSvg() {
    const b = F(560, 280, 'Output voltage against photodiode current for a 1 megohm feedback resistor: a straight line of 1 volt per microamp through 0.4 volts at 0.4 microamps and 3 volts at 3 microamps');
    const C = b.C;
    const Rf = 1e6;
    const P = b.plot({ x: 70, y: 26, w: 440, h: 190, x0: 0, x1: 3.5, y0: 0, y1: 3.5 });
    P.xticks([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], (v) => String(v));
    P.yticks([0, 1, 2, 3], (v) => v + ' V');
    P.axes();
    P.curve((i) => i * 1e-6 * Rf, 0, 3.5, { n: 2 });
    [[3, 'bright: 3 µA → 3 V'], [0.4, 'dim: 0.4 µA → 0.4 V']].forEach(([i, lab]) => {
      b.line(P.X(i), P.Y(0), P.X(i), P.Y(i), { c: C.muted, w: 1, dash: '4 4' });
      b.mark(P.X(i), P.Y(i * 1e-6 * Rf));
      b.text(P.X(i) + (i > 1 ? -10 : 12), P.Y(i) + (i > 1 ? -8 : 12), lab, { a: i > 1 ? 'r' : 'l', b: 1, sz: 12.5, c: C.accent, halo: 1 });
    });
    b.text(290, 258, 'photodiode current, µA', { sz: 12.5, c: C.muted });
    b.text(70, 16, 'V_{out} = I × 1 MΩ', { a: 'l', b: 1, sz: 13, c: C.accent });
    return b.svg();
  }

  EL.lesson({
    id: 'summing-difference',
    subcategory: 'op-amps',
    title: 'Summing, difference and follower circuits',
    summary: 'Use the virtual-ground node as a meeting point to add signals, subtract one from another, buffer a weak source and turn a current into a voltage.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain why input currents add at the summing point and find the output of an inverting summing, scaling or averaging amplifier',
      'Find the output of a difference amplifier and explain why its resistor ratios must match',
      'Estimate the common-mode error caused by resistor mismatch and state the input resistance of each input',
      'Use a voltage follower to stop a weak source being loaded',
      'Convert a photodiode current into a voltage with a transimpedance amplifier',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 19, section 2 (Summing amplifiers: unity-gain, averaging and scaling adders)' },
      { book: 'terrell', where: 'Chapter 2 (2.4 voltage follower, 2.5 inverting summing amplifier, 2.6 non-inverting summing amplifier, 2.8 current amplifier) and chapter 9 (9.1 adder, 9.2 subtracter, 9.3 averaging amplifier)' },
      { book: 'grob', where: 'Chapter 33, section 33-4 (popular op-amp circuits)' },
      { book: 'scherz', where: 'Chapter 8, Operational Amplifiers (8.4 Negative Feedback: summing and difference amplifiers)' },
    ],
    tags: ['op-amp', 'summing amplifier', 'averager', 'mixer', 'difference amplifier', 'subtractor', 'CMRR', 'voltage follower', 'transimpedance', 'photodiode'],
    blocks: [
      { type: 'text', md:
        'In an inverting amplifier the − input is held at 0 V by the feedback: a [[virtual ground]]. Look at that node again. Current arrives through the input resistor, and since none can enter the op-amp ([the golden rules](#lesson-op-amp-basics)), all of it leaves through the feedback resistor. The node is a **meeting point** for currents.\n\n' +
        'So connect *more than one* input resistor to it. Each one pushes its own current into the node, the currents add, and their total flows through $R_f$. The output then shows the sum. That one idea gives you adders, mixers and averagers; turn the idea around and you get a subtractor; and if you feed in a current directly you get a current-to-voltage converter. This lesson builds all of them from the [inverting and non-inverting amplifiers](#lesson-inverting-noninverting) you already know.' },

      { type: 'text', md: '## The inverting summing amplifier' },
      { type: 'figure', svg: summerSvg(),
        caption: 'An inverting [[summing amplifier]]. Each input drives its own resistor into the [[summing point]], which the op-amp holds at 0 V. The input currents add, and the total returns through $R_f$.' },
      { type: 'steps', title: 'Why the output is a sum', items: [
        { title: 'The node stays at 0 V', md: 'The + input is grounded, so the feedback holds the − input at 0 V: it is a virtual ground, as long as the output is not clipping.' },
        { title: 'Each input current is independent', md: 'Resistor $R_1$ has $V_1$ on one end and 0 V on the other, so $I_1 = V_1/R_1$, whatever the other inputs are doing. The same holds for $I_2$ and $I_3$.' },
        { title: 'The currents add', md: 'No current enters the op-amp, so by Kirchhoff’s current law everything arriving at the node leaves through $R_f$: $I_f = I_1 + I_2 + I_3$.' },
        { title: 'The output', md: 'Current flows through $R_f$ away from a 0 V node, so the output is below 0 V by $I_f R_f$: $V_{out} = -I_f R_f$.' },
      ] },
      { type: 'formula', tex: 'V_{out} = -R_f \\left( \\frac{V_1}{R_1} + \\frac{V_2}{R_2} + \\frac{V_3}{R_3} \\right)', caption: 'Output of an inverting summing amplifier (any number of inputs).',
        where: [['V_{out}', 'output voltage, V'], ['V_1, V_2, V_3', 'input voltages, V'], ['R_1, R_2, R_3', 'input resistors, Ω'], ['R_f', 'feedback resistor, Ω']] },
      { type: 'text', md:
        'Each input has its own gain, $-R_f/R_k$, and the inputs do not disturb one another: changing $V_2$ does not change the current in $R_1$, because the node it flows into never moves. That isolation is what makes the circuit so useful.' },
      { type: 'sim', id: 'summing-amp-inside', params: { preset: 'summer', mode: 'dc' }, title: 'Currents meeting at the summing point',
        caption: 'Each input pushes a current into the summing point (watch the dots), the currents merge and return through $R_f$. The right-hand panel stacks each input’s contribution $-(R_f/R_k)V_k$ to make the output. Push the total past ±13.5 V and the node stops being a virtual ground.' },
      { type: 'example', title: 'Adding three signals with different weights',
        problem: 'A summing amplifier has $R_1$ = 10 kΩ, $R_2$ = 22 kΩ, $R_3$ = 47 kΩ and $R_f$ = 22 kΩ. The inputs are $V_1$ = +0.5 V, $V_2$ = −1.2 V and $V_3$ = +2.0 V. Find each input current, the feedback current and the output.',
        steps: [
          '$I_1$ = 0.5 V / 10 kΩ = **50 µA**; $I_2$ = −1.2 V / 22 kΩ = **−54.5 µA** (it flows *out* of the node); $I_3$ = 2.0 V / 47 kΩ = **42.6 µA**.',
          'Feedback current: $I_f$ = 50 − 54.5 + 42.6 = **38.0 µA**.',
          '$V_{out} = -I_f R_f$ = −38.0 µA × 22 kΩ = **−0.836 V**.',
          'Check with the weights: $-(22/10)(0.5) - (22/22)(-1.2) - (22/47)(2.0)$ = −1.10 + 1.20 − 0.94 = −0.84 V ✓.',
        ],
        answer: '$I_1$ = 50 µA, $I_2$ = −54.5 µA, $I_3$ = 42.6 µA, $I_f$ = 38.0 µA, $V_{out}$ ≈ −0.84 V.',
        figure: { svg: sumExampleSvg(false), caption: 'The circuit as given. Each resistor has its input voltage on one end and the 0 V summing point on the other.' },
        solved: { svg: sumExampleSvg(true), caption: 'The negative input pulls its 54.5 µA *out* of the node, so only 38.0 µA is left to flow through $R_f$, and the output sits 0.836 V below the summing point.' } },
      { type: 'check', question: { type: 'numeric',
        q: 'Three 10 kΩ input resistors and a 10 kΩ feedback resistor. The inputs are +1 V, +2 V and −0.5 V. What is the output?',
        answer: -2.5, unit: 'V', tolerance: 0.02, calc: '-(1+2-0.5)',
        explain: 'Every input has a gain of −1, so $V_{out}$ = −(1 + 2 − 0.5) = **−2.5 V**.' } },

      { type: 'text', md:
        '## Scaling, averaging and mixing\n\n' +
        'The same circuit does three jobs, depending only on the resistor values.' },
      { type: 'table', caption: 'One circuit, three uses.',
        head: ['Resistors', 'Output', 'Name'],
        rows: [
          ['All equal: $R_1 = R_2 = R_3 = R_f$', '$-(V_1 + V_2 + V_3)$', 'Unity-gain adder'],
          ['Inputs equal ($R$), $R_f = R/n$ for $n$ inputs', '$-(V_1 + V_2 + \\dots + V_n)/n$', '[[averaging amplifier|Averaging amplifier]]'],
          ['Different $R_k$', '$-(R_f/R_1)V_1 - (R_f/R_2)V_2 - \\dots$', '[[scaling amplifier|Scaling (weighted) adder]]'],
        ] },
      { type: 'text', md:
        'A scaling adder whose input resistors go $R$, $2R$, $4R$, $8R$ gives weights of 1, ½, ¼, ⅛. Feed it the bits of a binary number (each input 0 V or +5 V) and the output is proportional to the number itself: a simple **digital-to-analog converter**. Try the *Binary weights* preset above, and see where the idea leads in [Digital-to-analog converters](#lesson-dac).' },
      { type: 'figure', svg: dacSvg(),
        caption: 'A scaling adder as a 4-bit converter. Each resistor is twice the one above it, so each bit counts half as much as the bit above. Counting from 0000 to 1111 walks the output down in fifteen equal steps of 0.625 V.' },
      { type: 'callout', kind: 'tip', title: 'An audio mixer', md:
        'A mixing console is a summing amplifier with a volume control in front of each input resistor. Because every input feeds a node held at 0 V, turning one channel up does not change the others, and two sources never drive into each other. Want a quiet microphone to count 20 times as much as a line-level player? With $R_f$ = 100 kΩ, give the microphone a 4.7 kΩ input resistor (gain ≈ 21) and the player 100 kΩ (gain 1). The output is inverted, which the ear cannot hear.' },
      { type: 'figure', svg: mixerSvg(),
        caption: 'The mixer of the tip above (volume controls left out). The two sources meet only at a node that never moves from 0 V, so each gain is set by its own resistor alone.' },
      { type: 'reveal', title: 'The non-inverting summer', md:
        'You can also join equal resistors from each input to the **+** input and add a non-inverting gain stage. With equal resistors the + input sits at the *average* of the inputs (it is a resistor network, not a virtual ground), and a gain of $n$ for $n$ inputs ($R_f = (n-1)R_i$) turns that average into the plain sum, without inversion.\n\n' +
        'The catch: the inputs are no longer isolated. Each source is loaded by the others through the resistor network, so the source resistances become part of the weights. Use it when the sources are low-impedance; use the inverting summer when they are not.' },

      { type: 'text', md: '## The difference amplifier' },
      { type: 'text', md:
        'Many sensors give their signal as a small *difference* between two voltages that both sit at some larger level. A [[Wheatstone bridge]] at balance has both outputs at half the supply; under strain one rises a few millivolts and the other falls. You want the millivolts, not the 2.5 V that both share. That shared part is the [[common-mode voltage]].\n\n' +
        'Combine the two amplifiers you know. Feed $V_1$ to an inverting stage and $V_2$, through a divider, to the + input of the same op-amp. One gets a negative gain, the other a positive one, and with the right resistors the two gains are equal. Then anything common to both inputs cancels.' },
      { type: 'figure', svg: diffSvg(),
        caption: 'A [[difference amplifier]] (subtractor). $V_1$ sees an inverting amplifier; $V_2$ sees a divider followed by a non-inverting amplifier.' },
      { type: 'steps', title: 'Working out the output (by superposition)', items: [
        { title: 'V₁ alone (V₂ grounded)', md: 'The + input is at 0 V, so this is an inverting amplifier: $V_{out} = -(R_2/R_1)V_1$.' },
        { title: 'V₂ alone (V₁ grounded)', md: 'The divider puts $V_2 R_4/(R_3 + R_4)$ on the + input, and the non-inverting gain is $1 + R_2/R_1$.' },
        { title: 'Add the two', md: 'By [[superposition]], the output is the sum of the two results (the general formula below).' },
        { title: 'Match the ratios', md: 'Choose $R_4/R_3 = R_2/R_1$. The algebra collapses: $V_{out} = (R_2/R_1)(V_2 - V_1)$. Only the difference is amplified.' },
      ] },
      { type: 'figure', svg: superSvg(),
        caption: 'The first two steps as circuits. Ground one input and what is left is an amplifier you already know: inverting for $V_1$, a divider and a non-inverting stage for $V_2$.' },
      { type: 'formula', tex: 'V_{out} = \\frac{R_4}{R_3 + R_4} \\left( 1 + \\frac{R_2}{R_1} \\right) V_2 - \\frac{R_2}{R_1} V_1 \\quad V_{out} = \\frac{R_2}{R_1} (V_2 - V_1)', caption: 'Left: any resistors. Right: when $R_4/R_3 = R_2/R_1$ (the usual choice is $R_3 = R_1$ and $R_4 = R_2$).',
        where: [['V_1', 'voltage at the inverting side (through $R_1$), V'], ['V_2', 'voltage at the non-inverting side (through $R_3$), V'], ['R_2/R_1', 'differential gain when the ratios match']] },
      { type: 'example', title: 'Reading a strain-gauge bridge',
        problem: 'A bridge powered from 5 V gives $V_1$ = 2.491 V and $V_2$ = 2.509 V under load. It feeds a difference amplifier with $R_1 = R_3$ = 1 kΩ and $R_2 = R_4$ = 100 kΩ. Find the output, and what happens to the 2.5 V that both inputs share.',
        steps: [
          'Differential gain: $R_2/R_1$ = 100 kΩ / 1 kΩ = 100.',
          'Difference: $V_2 - V_1$ = 2.509 − 2.491 = 18 mV.',
          '$V_{out}$ = 100 × 18 mV = **1.8 V**.',
          'The common-mode 2.5 V appears equally at both inputs and, with perfectly matched ratios, contributes nothing. Without the subtraction, a gain of 100 would have tried to turn 2.5 V into 250 V and the output would sit hard against the rail.',
        ],
        answer: '$V_{out}$ = 1.8 V; the common 2.5 V is rejected.',
        figure: { svg: bridgeSvg(false), caption: 'The circuit as given. The two bridge outputs differ by only 18 mV, and both sit near 2.5 V.' },
        solved: { svg: bridgeSvg(true), caption: 'Both op-amp inputs settle at 2.484 V, set by the $R_3$–$R_4$ divider. The small current that $V_1$ pushes through $R_1$ carries on through $R_2$, which puts the output 0.684 V below the inputs: 1.80 V.' } },
      { type: 'text', md:
        '### Mismatch spoils the rejection\n\n' +
        'The cancellation is only as good as the match between $R_4/R_3$ and $R_2/R_1$. If they differ by a small fraction δ, part of the common-mode voltage leaks through with a **common-mode gain** $A_{cm}$. The figure of merit is the [[CMRR|common-mode rejection ratio]], differential gain divided by common-mode gain.' },
      { type: 'formula', tex: '\\text{CMRR} = \\frac{A_d}{A_{cm}} \\approx \\frac{1 + R_2/R_1}{\\delta}', caption: 'Common-mode rejection of a difference amplifier with slightly mismatched resistors.',
        where: [['A_d', 'differential gain, $R_2/R_1$'], ['A_{cm}', 'common-mode gain (zero when the ratios match exactly)'], ['\\delta', 'fractional mismatch between $R_4/R_3$ and $R_2/R_1$ (0.01 for 1 %)']] },
      { type: 'text', md:
        'In the bridge example, four ordinary 1 % resistors can be mismatched by up to about 4 %. Then CMRR ≈ 101/0.04 ≈ 2500 (68 dB), so $A_{cm}$ ≈ 100/2500 = 0.04, and the 2.5 V common-mode level adds about 0.1 V of error to a 1.8 V reading. That is why precision difference amplifiers use matched resistor networks trimmed to 0.01 %.' },
      { type: 'figure', svg: cmrrSvg(),
        caption: 'CMRR from the formula above, in decibels (20 log of the ratio), against the mismatch. Matching ten times better buys 20 dB, and a higher differential gain lifts the whole line. The two marked points are the bridge example with ordinary and with trimmed resistors.' },
      { type: 'sim', id: 'difference-amp-bench', params: { Vd: 0.1, Vcm: 5, hum: 2, gain: 10, err: 0 }, title: 'Common-mode rejection on the bench',
        caption: 'The sensor’s two wires carry a small difference on top of a 5 V common level plus 60 Hz hum picked up from the power line. With matched resistors the output is a flat line. Mistune $R_4$ by a percent or two and switch CH3 to AC to see the hum leak through.' },
      { type: 'text', md:
        '### Input resistance\n\n' +
        'The two inputs do not look the same to the sensor. $V_2$ drives $R_3$ and $R_4$ in series to ground, so it sees $R_3 + R_4$. $V_1$ drives $R_1$ into the − input, which sits at the same voltage as the + input; with $V_2$ grounded it sees just $R_1$. These are moderate values and they are unequal, and any resistance in the sensor adds to $R_1$ or $R_3$ and upsets the matched ratio. Buffering each input with a follower fixes that, and leads to the [[instrumentation amplifier]] (see [Instrumentation, log and special amplifiers](#lesson-instrumentation-amps)).' },
      { type: 'figure', svg: inResSvg(),
        caption: 'The sensor’s own resistance $R_S$ sits in series with $R_1$ and $R_3$. It changes both ratios, and by different amounts unless everything is matched, so part of the common-mode voltage comes through.' },
      { type: 'check', question: { type: 'mcq',
        q: 'A difference amplifier is built with $R_1 = R_3$ = 10 kΩ and $R_2 = R_4$ = 100 kΩ, but $R_4$ is really 98 kΩ. What changes?',
        choices: ['Nothing: only $R_2/R_1$ sets the gain', 'Part of the common-mode voltage now reaches the output', 'The circuit becomes a summing amplifier', 'The output inverts'], answer: 1,
        explain: '$R_4/R_3$ (9.8) no longer matches $R_2/R_1$ (10), so the cancellation is incomplete and some common-mode voltage leaks through. The differential gain is still about 10, but the CMRR is now finite (about 11/0.02 ≈ 550).' } },

      { type: 'text', md:
        '## The voltage follower as a buffer\n\n' +
        'You met the [[voltage follower]] in the last lesson: output tied to the − input, gain exactly 1. Its value is not gain but **impedance**. Its input draws almost no current, and its output can supply milliamps while staying at the input voltage. Put it between a weak source and a heavy load and the [[loading effect]] disappears.' },
      { type: 'example', title: 'A sensor that cannot drive a converter',
        problem: 'A sensor has an internal resistance of 100 kΩ and produces 1.00 V open-circuit. It feeds an analog-to-digital converter whose input looks like 20 kΩ to ground. What does the converter see, directly and through a follower?',
        steps: [
          'Directly, the sensor resistance and the converter input form a divider: 1.00 V × 20 kΩ / (100 kΩ + 20 kΩ) = **0.167 V**. Five-sixths of the signal is lost in the sensor.',
          'Through a follower: the follower’s input resistance is many megohms, so almost no current flows in the sensor and its terminal stays at 1.00 V.',
          'The follower’s output copies that **1.00 V** and supplies the 1.00 V / 20 kΩ = 50 µA the converter needs.',
        ],
        answer: '0.167 V directly; 1.00 V through the follower.',
        figure: { svg: followerSvg(false), caption: 'The same sensor and converter, connected directly and through a follower.' },
        solved: { svg: followerSvg(true), caption: 'Directly, the converter’s 8.33 µA has to come through the sensor’s own 100 kΩ, which costs 0.833 V. With the follower the sensor supplies almost nothing, and the op-amp’s output provides the 50 µA.' } },

      { type: 'text', md:
        '## Turning a current into a voltage\n\n' +
        'Some sensors give a *current*, not a voltage. A [[photodiode]] is the classic one: light frees charge in the junction and a current of nanoamps to microamps flows, proportional to the light. Feed that current straight into the summing point, with no input resistor at all.' },
      { type: 'figure', svg: tiaSvg(),
        caption: 'A [[transimpedance amplifier]]. The photodiode’s current has nowhere to go but through $R_f$. Here the diode pulls current *out* of the node, so the output goes positive.' },
      { type: 'formula', tex: 'V_{out} = -I_{in} R_f', caption: 'Transimpedance (current-to-voltage) amplifier. The gain is in volts per ampere: ohms.',
        where: [['I_{in}', 'current flowing into the summing point, A'], ['R_f', 'feedback resistor, Ω (the transimpedance)']] },
      { type: 'text', md:
        'Why not just pass the current through a resistor to ground? With 3 µA and 1 MΩ you would get 3 V, but that 3 V would appear *across the photodiode*, forward-biasing it so that its current no longer follows the light. The virtual ground keeps the diode at 0 V whatever the light level, so the output stays proportional to the light. In practice a few picofarads across $R_f$ keep the circuit stable.' },
      { type: 'figure', svg: tiaVsSvg(),
        caption: 'The same photodiode and the same 1 MΩ. Left: the voltage you want appears across the diode. Right: the op-amp takes the current at a node it holds at 0 V and delivers the voltage at its output instead.' },
      { type: 'example', title: 'A light meter',
        problem: 'In bright light a photodiode delivers 3 µA, pulled out of the summing point as in the figure. You want +3 V at the output. Choose $R_f$, and find the output when the light drops to 0.4 µA.',
        steps: [
          '$|V_{out}| = I R_f$, so $R_f$ = 3 V / 3 µA = **1 MΩ**.',
          'The current leaves the node, so $I_{in}$ = −3 µA and $V_{out}$ = −(−3 µA)(1 MΩ) = **+3 V**.',
          'At 0.4 µA: $V_{out}$ = 0.4 µA × 1 MΩ = **0.4 V**. The output follows the light in a straight line.',
        ],
        answer: '$R_f$ = 1 MΩ; 0.4 V at the lower light level.',
        figure: { svg: lightGivenSvg(), caption: 'The circuit as given: the photodiode pulls 3 µA out of the summing point in bright light.' },
        solved: { svg: lightSolvedSvg(), caption: 'With $R_f$ = 1 MΩ the output is 1 V for every microamp: a straight line through zero, so the reading is proportional to the light.' } },

      { type: 'callout', kind: 'note', title: 'Three slips to watch for', md:
        '* **The sign.** The summing amplifier and the transimpedance amplifier both invert: positive inputs (or current pushed *into* the node) give a negative output. In the difference amplifier the input on the $R_1$ side is the one that is subtracted.\n' +
        '* **Units.** Volts divided by kilohms give milliamps; microamps times megohms give volts. Write the prefixes down and the powers of ten look after themselves.\n' +
        '* **The rails.** Every formula here assumes the output can reach the value it asks for. On ±15 V supplies it stops at about ±13.5 V; ask for more and the output clips and the − input stops being a virtual ground.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'summing-amp', height: 430 }, title: 'Build it: a two-input summing amplifier',
        caption: 'The builder’s summing example mixes a 1 V, 1 kHz sine (probe **a**) with a 0.5 V, 3 kHz sine (probe **b**). The builder numbers parts in the order they were placed, so here R1 and R2 are the input resistors and **R3 is the feedback resistor** (the lesson’s $R_f$); all three are 10 kΩ. The output is $-(a + b)$: the two sines added and turned upside down, about 2.15 V peak to peak. Click R3 and make it 22 kΩ: both inputs now get a gain of −2.2 and the output grows to about 4.7 V peak to peak. Then make R2 22 kΩ as well: input b drops back to a gain of −1 while input a keeps −2.2, the first two weights of the worked example above, and the output is about 3.9 V peak to peak.' },

      { type: 'keypoints', items: [
        'The − input of an inverting stage is a meeting point: input currents $V_k/R_k$ add there and the total flows through $R_f$.',
        'Summing amplifier: $V_{out} = -R_f(V_1/R_1 + V_2/R_2 + \\dots)$. Equal resistors add, $R_f = R/n$ averages, unequal resistors scale (binary weights make a DAC).',
        'The inputs of an inverting summer do not interact, which makes it ideal for mixing.',
        'Difference amplifier: $V_{out} = (R_2/R_1)(V_2 - V_1)$ when $R_4/R_3 = R_2/R_1$. A mismatch δ limits CMRR to about $(1 + R_2/R_1)/\\delta$.',
        'Its inputs see $R_1$ and $R_3 + R_4$: unequal and moderate. Buffer them for high-impedance sensors.',
        'A voltage follower has gain 1 but huge input and low output impedance: the standard buffer.',
        'Transimpedance amplifier: $V_{out} = -I_{in}R_f$, with the sensor held at 0 V by the virtual ground.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'A summing amplifier has $R_1 = R_2$ = 10 kΩ, $R_3$ = 20 kΩ and $R_f$ = 20 kΩ. The inputs are $V_1$ = 0.4 V, $V_2$ = 0.6 V and $V_3$ = 1.0 V. What is the output?',
        answer: -3, unit: 'V', tolerance: 0.02, calc: '-20e3*(0.4/10e3+0.6/10e3+1/20e3)',
        explain: '$V_{out}$ = −20k × (0.4/10k + 0.6/10k + 1.0/20k) = −(0.8 + 1.2 + 1.0) = **−3.0 V**.' },
      { type: 'mcq', q: 'An averaging amplifier has three 30 kΩ input resistors. What feedback resistor makes it average the inputs?',
        choices: ['90 kΩ', '30 kΩ', '10 kΩ', '3.3 kΩ'], answer: 2, calc: '30e3/3',
        explain: 'For $n$ equal inputs, $R_f = R/n$ = 30 kΩ / 3 = **10 kΩ**, giving $V_{out} = -(V_1 + V_2 + V_3)/3$.' },
      { type: 'tf', q: 'In an inverting summing amplifier, changing $V_2$ changes the current flowing through $R_1$.',
        answer: false, explain: '$R_1$ has $V_1$ on one end and the virtual ground (0 V) on the other, so its current is $V_1/R_1$ whatever $V_2$ does. This isolation is why the circuit is used as a mixer.' },
      { type: 'numeric', q: 'A difference amplifier uses $R_1 = R_3$ = 10 kΩ and $R_2 = R_4$ = 47 kΩ. $V_1$ = 1.20 V and $V_2$ = 1.35 V. What is the output?',
        answer: 0.705, unit: 'V', tolerance: 0.02, calc: '(47e3/10e3)*(1.35-1.2)',
        explain: '$V_{out} = (R_2/R_1)(V_2 - V_1)$ = 4.7 × 0.15 V = **0.705 V**.' },
      { type: 'multi', q: 'Which statements about the four-resistor difference amplifier are true? (Select all that apply.)',
        choices: ['It needs $R_4/R_3$ to equal $R_2/R_1$ to reject common-mode signals', 'Its two inputs present the same input resistance', 'Ordinary 5 % resistors give excellent common-mode rejection', 'With matched ratios its output is $(R_2/R_1)(V_2 - V_1)$'],
        answer: [0, 3], explain: 'The inputs see $R_1$ and $R_3 + R_4$, which are different. With 5 % resistors the mismatch can be 10 % or more, so the CMRR is poor, roughly $(1 + R_2/R_1)/0.1$.' },
      { type: 'match', q: 'Match each circuit with its output.',
        pairs: [['Inverting adder, all resistors equal', '$-(V_1 + V_2 + V_3)$'], ['Averager with 3 inputs', '$-(V_1 + V_2 + V_3)/3$'], ['Difference amplifier, matched', '$(R_2/R_1)(V_2 - V_1)$'], ['Transimpedance amplifier', '$-I_{in}R_f$']],
        explain: 'All four come from the same two rules: no current into the inputs, and the feedback holds $V_- = V_+$.' },
      { type: 'numeric', q: 'A sensor pushes 2.5 µA *into* the summing point of a transimpedance amplifier with $R_f$ = 680 kΩ. What is the output voltage?',
        answer: -1.7, unit: 'V', tolerance: 0.02, calc: '-2.5e-6*680e3',
        explain: '$V_{out} = -I_{in}R_f$ = −2.5 µA × 680 kΩ = **−1.7 V**. Current flowing into the node leaves through $R_f$ toward the output, so the output is negative.' },
      { type: 'order', q: 'Put the reasoning for the summing amplifier’s output in order.',
        items: ['The feedback holds the − input at 0 V', 'Each input current is $V_k/R_k$', 'The input currents add at the summing point', 'The total current flows through $R_f$', '$V_{out} = -I_f R_f$'],
        explain: 'Virtual ground first; then Ohm’s law for each input; Kirchhoff’s current law at the node; and Ohm’s law again for $R_f$.' },
      { type: 'text', q: 'What name is given to the − input node of an inverting summing amplifier, where all the input currents meet? (two words)',
        answer: ['summing point', 'summing junction', 'summing node', 'virtual ground', 'virtual earth'],
        explain: 'It is the **summing point** (or summing junction). It is also a virtual ground: held at 0 V without being connected to ground.' },
      { type: 'gen', exercise: 'summing-amp-output' },
    ],
  });
})();
