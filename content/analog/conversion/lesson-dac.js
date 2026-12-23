/* Lesson: Digital-to-analog converters (Analog → Data conversion & measurement). */
(function () {
  'use strict';
  const EL = window.EL;
  const K = EL.convKit;
  const F = K.fig;
  const MINUS = '−';
  const sgn = (v, d) => (v < 0 ? MINUS : '+') + Math.abs(v).toFixed(d == null ? 0 : d);

  /* Two, three and four bits on the same 10 V reference: the step halves, the top code stays one step short. */
  function resolutionSvg() {
    const b = F(760, 300, 'Three staircases of an ideal DAC with a 10 volt reference. With 2 bits there are 4 levels 2.5 volts apart and the top code gives 7.5 volts; with 3 bits, 8 levels 1.25 volts apart and 8.75 volts at the top; with 4 bits, 16 levels 0.625 volts apart and 9.375 volts at the top. No staircase reaches the 10 volt reference line');
    const C = b.C;
    [2, 3, 4].forEach((n, i) => {
      const x = 8 + i * 250, w = 244;
      const N = 1 << n, lsb = 10 / N, top = 10 - lsb;
      b.panel(x, 8, w, 284, n + ' bits: ' + N + ' levels');
      const P = b.plot({ x: x + 50, y: 52, w: w - 72, h: 196, x0: -0.5, x1: N - 0.5, y0: 0, y1: 11.6 });
      P.yticks([0, 5, 10], (v) => (v ? v + ' V' : '0'));
      P.xticks(n === 4 ? [0, 5, 10, 15] : Array.from({ length: N }, (_, k) => k), null, { grid: false });
      P.axes();
      b.line(P.X(-0.5), P.Y(10), P.X(N - 0.5), P.Y(10), { c: C.muted, w: 1.6, dash: '6 4' });
      b.text(P.X(-0.5) + 6, P.Y(10) - 7, 'V_{ref} = 10 V', { a: 'l', sz: 12.5, c: C.muted });
      // one step, filled in: codes k and k + 1
      const k = n === 2 ? 1 : n === 3 ? 3 : 7;
      b.rect(P.X(k + 0.5), P.Y((k + 1) * lsb), P.X(k + 1.5) - P.X(k + 0.5), P.Y(k * lsb) - P.Y((k + 1) * lsb), { c: 'none', fill: C.analog, fop: 0.45 });
      b.treads(P, Array.from({ length: N }, (_, c) => c * lsb));
      b.text(P.X(k + 1.5) + 5, P.Y((k + 0.5) * lsb) + 15, '1 LSB', { a: 'l', sz: 12.5, b: 1, c: C.analog });
      b.text(P.X(k + 1.5) + 5, P.Y((k + 0.5) * lsb) + 31, K.num(lsb, 4) + ' V', { a: 'l', sz: 12.5, c: C.analog });
      // the top code
      b.text(P.X(-0.5) + 6, P.Y(10) + 19, 'top code ' + (N - 1) + ':', { a: 'l', sz: 12.5, b: 1 });
      b.text(P.X(-0.5) + 6, P.Y(10) + 35, K.num(top, 4) + ' V', { a: 'l', sz: 12.5, b: 1 });
      b.arrow(P.X(-0.5) + 62, P.Y(10) + 31, P.X(N - 1.5) - 3, P.Y(top) + (n === 2 ? -1 : 3), { c: C.muted, w: 1.3, head: 6 });
      b.text(x + w - 14, 280, 'code', { a: 'r', sz: 12, c: C.muted });
    });
    return b.svg();
  }

  /* The worked example's code as bit cells: each 1 adds its weight; the sum on a bar from 0 to V_ref. */
  function codeSvg() {
    const b = F(640, 236, 'The 8-bit code 1011 0100 in eight cells under the weights 128, 64, 32, 16, 8, 4, 2 and 1. The four ones are worth 2500, 625, 312.5 and 78.1 millivolts with a 5 volt reference; stacked on a bar from 0 to 5 volts they reach 3.516 volts, 180 steps of 19.53 millivolts');
    const C = b.C;
    const bits = [1, 0, 1, 1, 0, 1, 0, 0], x0 = 150, pw = 50;
    const lsb = 5 / 256;
    b.text(x0 - 16, 34, 'weight', { a: 'r', sz: 12.5, c: C.muted });
    b.text(x0 - 16, 70, 'bit', { a: 'r', sz: 12.5, c: C.muted });
    b.text(x0 - 16, 110, 'worth, mV', { a: 'r', sz: 12.5, c: C.muted });
    const on = bits.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
    b.cells(x0, 46, bits.map(String), { w: 44, h: 36, gap: 6, on });
    bits.forEach((v, i) => {
      const cx = x0 + 22 + i * pw, wt = 128 >> i;
      b.text(cx, 34, String(wt), { sz: 12.5, c: v ? C.ink : C.muted, b: v });
      if (v) b.text(cx, 110, K.num(wt * lsb * 1000, 4), { sz: 12.5, b: 1, c: C.accent });
    });
    b.text(x0 + 8 * pw + 10, 70, '= 180', { a: 'l', sz: 14, b: 1 });
    // bar from 0 to V_ref, the four contributions stacked
    const bx = x0, bw = 8 * pw - 6, by = 150, bh = 26;
    b.rect(bx, by, bw, bh, { c: C.muted, w: 1.4, fill: C.panel, r: 4 });
    let acc = 0;
    on.forEach((i, j) => {
      const v = (128 >> i) * lsb;
      b.rect(bx + (acc / 5) * bw, by, (v / 5) * bw, bh, { c: C.accent, w: 1.4, fill: C.accent, fop: 0.55 - j * 0.12 });
      acc += v;
    });
    const xe = bx + (acc / 5) * bw;
    b.line(xe, by - 6, xe, by + bh + 8, { c: C.analog, w: 2.2 });
    b.text(xe, by + bh + 25, '180 × 19.53 mV = 3.516 V', { sz: 13.5, b: 1, c: C.analog });
    b.text(bx, by + bh + 18, '0', { sz: 12.5, c: C.muted });
    b.text(bx + bw, by + bh + 18, '5.00 V', { sz: 12.5, c: C.muted });
    b.text(bx + bw + 10, by + 17, 'V_{ref}', { a: 'l', sz: 12.5, c: C.muted });
    b.text(bx + (1.25 / 5) * bw, by + 17, '2500', { sz: 12, b: 1 });
    b.text(x0 - 16, by + 17, 'output', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* Four-bit binary-weighted DAC set to 1011: changeover switches, weighted resistors, summing amplifier. */
  function weightedSvg() {
    const b = F(720, 300, 'Four-bit binary-weighted DAC set to the code 1011. Each bit has a changeover switch that connects its resistor to V-ref for a 1 or to ground for a 0; the resistors are R, 2R, 4R and 8R and meet at the inverting input of an op-amp, a virtual ground at 0 volts. Bits 3, 1 and 0 send currents I, I over 4 and I over 8 into that node; bit 2 sends none. Their sum, eleven eighths of I, flows through the feedback resistor R-f and makes the output negative');
    const C = b.C;
    const ys = [78, 138, 198, 258], bits = [1, 0, 1, 1], rs = ['R', '2R', '4R', '8R'], cur = ['I', '', 'I / 4', 'I / 8'];
    const rail = 50, bus = 356;
    b.term(rail, 30);
    b.text(rail + 12, 34.5, 'V_{ref}', { a: 'l', sz: 14, b: 1 });
    b.line(rail, 34.5, rail, ys[3] - 9);
    ys.forEach((y, i) => {
      const on = bits[i];
      if (i < 3) b.dot(rail, y - 9);
      b.line(rail, y - 9, 126.8, y - 9);
      b.line(126.8, y + 9, 106, y + 9);
      b.gnd(106, y + 9);
      b.spdt([160, y], [130, y + 9], [130, y - 9], on, { blade: on ? C.accent : C.ink });
      b.text(178, y - 16, 'b_{' + (3 - i) + '} = ' + on, { sz: 13.5, b: 1, c: on ? C.accent : C.muted });
      b.line(163.2, y, 216, y);
      b.res(216, y, 286, y);
      b.text(251, y + 25, rs[i], { sz: 13.5, b: 1 });
      b.line(286, y, bus, y);
      if (on) {
        b.flow(322, y, 1, 0, C.analog);
        b.text(322, y - 12, cur[i], { sz: 13.5, b: 1, c: C.analog });
      } else b.text(322, y - 9, 'no current', { sz: 12, c: C.muted });
      if (i < 3) b.dot(bus, y);
    });
    b.line(bus, ys[0], bus, ys[3]);
    const oa = b.opamp(440, ys[0] + 24.3, { h: 90 });
    b.line(bus, ys[0], oa.inv[0], oa.inv[1]);
    b.line(oa.non[0], oa.non[1], 416, oa.non[1]);
    b.gnd(416, oa.non[1]);
    const xo = 566, yo = oa.out[1];
    b.wire([[398, ys[0]], [398, 34], [xo, 34], [xo, yo]]);
    b.res(430, 34, 520, 34);
    b.dot(398, ys[0]);
    b.flow(416, 34, 1, 0, C.analog);
    b.text(475, 19, 'R_{f}', { sz: 13.5, b: 1 });
    b.line(oa.out[0], yo, 606, yo);
    b.dot(xo, yo);
    b.term(606, yo);
    b.text(618, yo + 5, 'V_{out}', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(bus + 12, 168, 'virtual ground:', { a: 'l', sz: 12.5, c: C.muted });
    b.text(bus + 12, 184, 'this node stays at 0 V', { a: 'l', sz: 12.5, c: C.muted });
    b.text(470, 214, 'Code 1011, with I = V_{ref} / R:', { a: 'l', sz: 13, b: 1 });
    b.text(470, 236, 'I_{f} = I + I / 4 + I / 8 = 11/8 × I', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(470, 258, 'V_{out} = ' + MINUS + 'I_{f} × R_{f}', { a: 'l', sz: 13, b: 1, c: C.accent });
    return b.svg();
  }

  /* Why every node of an R-2R ladder sees 2R toward the far end, and so halves the current. */
  function ladderWhySvg() {
    const b = F(760, 262, 'Three steps that explain the R-2R ladder. At the far end a 2R leg and the 2R termination are in parallel and make R. One section back, the series R plus that R make 2R again, beside another 2R leg. So at every node the current meets two equal 2R paths and splits in half');
    const C = b.C;
    const yT = 86, yB = 168;
    const leg = (x, label, q) => {
      b.res(x, yT, x, yB, q);
      b.gnd(x, yB, q);
      b.text(x + 14, (yT + yB) / 2 + 5, label, { a: 'l', sz: 13.5, b: 1, c: (q && q.c) || C.ink });
    };
    // 1: the far end
    b.panel(8, 8, 242, 246, '1. At the far end');
    b.term(36, yT);
    b.line(40.5, yT, 176, yT);
    b.dot(96, yT);
    leg(96, '2R');
    leg(176, '2R');
    b.box(72, yT - 16, 150, 126, { c: C.accent, dash: '5 4', r: 8 });
    b.text(129, 238, '2R in parallel with 2R = R', { sz: 13, b: 1, c: C.accent });
    // 2: one section back
    b.panel(258, 8, 242, 246, '2. One section back');
    b.term(286, yT);
    b.line(290.5, yT, 322, yT);
    b.dot(322, yT);
    leg(322, '2R');
    b.line(322, yT, 352, yT);
    b.res(352, yT, 422, yT);
    b.text(387, yT - 14, 'R', { sz: 13.5, b: 1 });
    b.line(422, yT, 440, yT);
    leg(440, 'R', { c: C.accent });
    b.text(440 + 14, (yT + yB) / 2 + 21, 'from 1', { a: 'l', sz: 12, c: C.muted });
    b.text(379, 238, 'R + R = 2R, beside a 2R leg', { sz: 13, b: 1, c: C.accent });
    // 3: every node
    b.panel(508, 8, 244, 246, '3. So at every node');
    b.term(536, yT);
    b.line(540.5, yT, 690, yT);
    b.dot(596, yT);
    leg(596, '2R');
    leg(690, '2R');
    b.text(690 + 14, (yT + yB) / 2 + 21, 'the rest', { a: 'l', sz: 12, c: C.muted });
    b.flow(566, yT, 1, 0, C.analog);
    b.text(566, yT - 12, 'I', { sz: 13.5, b: 1, c: C.analog });
    b.flow(646, yT, 1, 0, C.analog);
    b.text(646, yT - 12, 'I / 2', { sz: 13.5, b: 1, c: C.analog });
    b.flow(596, yT + 13, 0, 1, C.analog);
    b.text(596 - 12, yT + 30, 'I / 2', { a: 'r', sz: 13.5, b: 1, c: C.analog });
    b.text(630, 238, 'two equal paths: I splits in half', { sz: 13, b: 1, c: C.accent });
    return b.svg();
  }

  /* Offset, gain, DNL and INL as deviations of a 3-bit staircase from the ideal one. */
  function errorsSvg() {
    const b = F(760, 270, 'Four small plots of a 3-bit DAC staircase against the ideal one. Offset error: the whole staircase is shifted up by the same amount. Gain error: the steps are all too short, so the staircase is tilted and falls further below the ideal toward the top code. Differential non-linearity: one step is 1.7 LSB tall and the next only 0.3 LSB. Integral non-linearity: every step is nearly right but the staircase bows away from the straight line, most at mid-scale');
    const C = b.C;
    const ideal = [0, 1, 2, 3, 4, 5, 6, 7];
    const panels = [
      { t: 'Offset error', s: 'the whole staircase shifted', v: ideal.map((k) => k + 0.9) },
      { t: 'Gain error', s: 'the staircase tilted', v: ideal.map((k) => k * 0.76) },
      { t: 'DNL', s: 'steps of unequal height', v: [0, 1, 2, 3.7, 4, 5, 6, 7] },
      { t: 'INL', s: 'bowed away from the line', v: ideal.map((k) => k + 1.0 * Math.sin((Math.PI * k) / 7)) },
    ];
    panels.forEach((p, i) => {
      const x = 8 + i * 188;
      b.panel(x, 8, 180, 254, p.t);
      b.text(x + 14, 48, p.s, { a: 'l', sz: 12, c: C.muted });
      const P = b.plot({ x: x + 22, y: 64, w: 144, h: 164, x0: -0.5, x1: 7.5, y0: -0.3, y1: 8.6 });
      b.line(P.X(-0.5), P.Y(0), P.X(7.5), P.Y(0), { c: C.ink, w: 1.6 });
      b.line(P.X(-0.5), P.Y(-0.3), P.X(-0.5), P.Y(8.6), { c: C.ink, w: 1.6 });
      b.treads(P, ideal, { c: C.muted, w: 1.6, dash: '4 3' });
      b.treads(P, p.v, { c: C.accent, w: 2.4 });
      b.text(x + 166, 250, 'code', { a: 'r', sz: 12, c: C.muted });
      b.text(P.X(-0.5) + 6, P.Y(8.6) + 10, 'output', { a: 'l', sz: 12, c: C.muted });
      const A = { c: C.analog, w: 1.6, head: 5.5 };
      if (i === 0) {
        b.arrow(P.X(0), P.Y(0), P.X(0), P.Y(0.9), Object.assign({ both: false }, A));
        b.text(P.X(0.5) + 7, P.Y(0.22), 'offset', { a: 'l', sz: 12.5, b: 1, c: C.analog });
      } else if (i === 1) {
        b.arrow(P.X(7), P.Y(7), P.X(7), P.Y(7 * 0.76), Object.assign({ both: true }, A));
        b.text(P.X(6.6), P.Y(7.6), 'gain error', { a: 'r', sz: 12.5, b: 1, c: C.analog });
      } else if (i === 2) {
        b.arrow(P.X(2.5) - 7, P.Y(2), P.X(2.5) - 7, P.Y(3.7), Object.assign({ both: true }, A));
        b.text(P.X(2.5) - 4, P.Y(4.15), '1.7 LSB', { a: 'r', sz: 12.5, b: 1, c: C.analog });
        b.text(P.X(3.6), P.Y(2.3), '0.3 LSB', { a: 'l', sz: 12.5, b: 1, c: C.analog });
        b.line(P.X(4.3), P.Y(2.95), P.X(3.62), P.Y(3.8), { c: C.analog, w: 1.3 });
      } else {
        b.line(P.X(0), P.Y(0), P.X(7), P.Y(7), { c: C.good, w: 1.4 });
        b.arrow(P.X(3.5) + 4, P.Y(3.5), P.X(3.5) + 4, P.Y(3.5 + 1.0), Object.assign({ both: true }, A));
        b.text(P.X(4.3), P.Y(2.6), 'INL', { a: 'l', sz: 12.5, b: 1, c: C.analog });
        b.line(P.X(4.6), P.Y(3.25), P.X(3.75), P.Y(3.9), { c: C.analog, w: 1.3 });
      }
    });
    return b.svg();
  }

  /* Settling time (a computed second-order step response and its ±½ LSB band) and the glitch at the major carry. */
  function dynamicsSvg() {
    const b = F(760, 290, 'Two plots of a DAC output against time. Left, settling time: after a code change the output overshoots, rings, and is counted as settled from the moment it stays inside a band of plus or minus half an LSB around the new value. Right, the glitch at the major carry from 0111 to 1000: the three low bits switch off a few nanoseconds before the top bit switches on, so the output dives toward the level of code 0000 before it rises to the new value, one LSB above the old one');
    const C = b.C;
    // settling
    b.panel(8, 8, 368, 274, 'Settling time');
    const P = b.plot({ x: 84, y: 48, w: 270, h: 180, x0: 0, x1: 10, y0: -2, y1: 6 });
    const z = 0.3, wn = 2.2, wd = wn * Math.sqrt(1 - z * z), t0 = 1.2;
    const resp = (t) => (t < t0 ? 0 : 4 * (1 - Math.exp(-z * wn * (t - t0)) * (Math.cos(wd * (t - t0)) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * (t - t0)))));
    let ts = t0;
    for (let t = t0; t <= 10; t += 0.005) if (Math.abs(resp(t) - 4) > 0.5) ts = t;
    b.rect(P.X(t0), P.Y(4.5), P.X(10) - P.X(t0), P.Y(3.5) - P.Y(4.5), { c: 'none', fill: C.good, fop: 0.2 });
    b.line(P.X(0), P.Y(4), P.X(10), P.Y(4), { c: C.muted, w: 1.3, dash: '4 3' });
    b.line(P.X(0), P.Y(0), P.X(10), P.Y(0), { c: C.muted, w: 1.3, dash: '4 3' });
    b.line(P.X(0), P.Y(-2), P.X(0), P.Y(6), { c: C.ink, w: 1.6 });
    b.line(P.X(0), P.Y(-2), P.X(10), P.Y(-2), { c: C.ink, w: 1.6 });
    b.text(P.X(0) - 8, P.Y(4) + 4, 'new value', { a: 'r', sz: 12.5, c: C.muted });
    b.text(P.X(0) - 8, P.Y(0) + 4, 'old value', { a: 'r', sz: 12.5, c: C.muted });
    P.curve(resp, 0, 10, { n: 400 });
    b.line(P.X(t0), P.Y(-2), P.X(t0), P.Y(5.6), { c: C.muted, w: 1.2, dash: '3 3' });
    b.line(P.X(ts), P.Y(-2), P.X(ts), P.Y(4.5), { c: C.muted, w: 1.2, dash: '3 3' });
    b.dim(P.X(t0), P.Y(-1.45), P.X(ts), P.Y(-1.45), null, { c: C.analog });
    b.text(P.X(ts) + 8, P.Y(-1.45) + 4, 'settling time', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(P.X(t0), P.Y(-2) + 18, 'code changes', { sz: 12.5, c: C.muted });
    b.text(P.X(10) - 4, P.Y(4.5) - 6, '±½ LSB band', { a: 'r', sz: 12.5, b: 1, c: C.good });
    b.text(P.X(10), P.Y(-2) + 18, 'time', { a: 'r', sz: 12, c: C.muted });
    // glitch
    b.panel(384, 8, 368, 274, 'Glitch at the major carry');
    const G = b.plot({ x: 440, y: 48, w: 290, h: 180, x0: 0, x1: 10, y0: -0.8, y1: 10 });
    b.line(G.X(0), G.Y(-0.8), G.X(0), G.Y(10), { c: C.ink, w: 1.6 });
    b.line(G.X(0), G.Y(-0.8), G.X(10), G.Y(-0.8), { c: C.ink, w: 1.6 });
    [[0, '0000'], [7, '0111'], [8, '1000']].forEach(([v, s]) => {
      b.line(G.X(0), G.Y(v), G.X(10), G.Y(v), { c: C.grid, w: 1 });
      b.text(G.X(0) - 8, G.Y(v) + (v === 7 ? 9 : v === 8 ? 0 : 4), s, { a: 'r', sz: 12.5, mono: 1, c: C.muted });
    });
    b.wire([[G.X(0), G.Y(7)], [G.X(4), G.Y(7)], [G.X(4), G.Y(8)], [G.X(10), G.Y(8)]], { c: C.muted, w: 1.6, dash: '4 3' });
    const tg = (t) => {
      // low bits off at t = 4 (time constant 0.12), the top bit on at t = 4.9
      if (t < 4) return 7;
      const down = 7 * Math.exp(-(t - 4) / 0.12);
      return t < 4.9 ? down : down + 8 * (1 - Math.exp(-(t - 4.9) / 0.12));
    };
    G.curve(tg, 0, 10, { n: 600 });
    b.text(G.X(3.85), G.Y(2.6), 'glitch', { a: 'r', sz: 12.5, b: 1, c: C.analog });
    b.text(G.X(5.3), G.Y(4.6), 'the low bits are off,', { a: 'l', sz: 12.5, c: C.muted });
    b.text(G.X(5.3), G.Y(4.6) + 16, 'the top bit not yet on:', { a: 'l', sz: 12.5, c: C.muted });
    b.text(G.X(5.3), G.Y(4.6) + 32, 'for a moment, code 0000', { a: 'l', sz: 12.5, c: C.muted });
    b.text(G.X(0.3), G.Y(7) - 8, 'code 0111', { a: 'l', sz: 12.5, b: 1, c: C.accent });
    b.text(G.X(9.8), G.Y(8) - 8, 'code 1000: one LSB higher', { a: 'r', sz: 12.5, b: 1, c: C.accent });
    b.text(G.X(10), G.Y(-0.8) + 18, 'time', { a: 'r', sz: 12, c: C.muted });
    return b.svg();
  }

  /* Spectrum of a held staircase: the signal, its copies around the update rate under the sin x / x envelope, and the filter. */
  function imagesSvg() {
    const b = F(720, 290, 'Spectrum of a DAC output that updates at the rate f-s while playing a sine of frequency f-0, one eighth of f-s. The signal line stands at f-0. Copies of it stand on both sides of f-s and of 2 f-s, much smaller, under a sin x over x envelope that is zero at f-s and 2 f-s. The gain of the reconstruction low-pass filter is 1 at f-0 and has fallen to almost nothing before the first copy just below f-s');
    const C = b.C;
    const P = b.plot({ x: 62, y: 26, w: 630, h: 200, x0: 0, x1: 2.5, y0: 0, y1: 1.3 });
    P.yticks([0, 0.5, 1]);
    P.xticks([0, 0.5, 1, 1.5, 2, 2.5], (v) => ({ 0: '0', 0.5: 'f_{s} / 2', 1: 'f_{s}', 1.5: '', 2: '2 f_{s}', 2.5: '' }[v]), { grid: false });
    const sinc = (x) => (x === 0 ? 1 : Math.abs(Math.sin(Math.PI * x) / (Math.PI * x)));
    const filt = (x) => 1 / Math.sqrt(1 + Math.pow(x / 0.45, 12));
    const fp = [[0, 0]];
    for (let k = 0; k <= 200; k++) fp.push([(k / 200) * 1.2, filt((k / 200) * 1.2)]);
    fp.push([1.2, 0]);
    b.poly(fp.map((p) => [P.X(p[0]), P.Y(p[1])]), { c: 'none', fill: C.good, fop: 0.13 });
    P.curve(filt, 0, 1.2, { c: C.good, w: 2.2 });
    P.curve(sinc, 0, 2.5, { c: C.muted, w: 1.5, dash: '5 4', n: 300 });
    P.axes();
    const f0 = 0.125;
    b.line(P.X(f0), P.Y(0), P.X(f0), P.Y(sinc(f0)), { c: C.accent, w: 4 });
    [1 - f0, 1 + f0, 2 - f0, 2 + f0].forEach((x) => b.line(P.X(x), P.Y(0), P.X(x), P.Y(sinc(x)), { c: C.analog, w: 4 }));
    b.text(P.X(f0) + 2, P.Y(1.14), 'the signal, f_{0}', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(P.X(0.63), P.Y(0.78), 'reconstruction filter', { a: 'l', sz: 13, b: 1, c: C.good });
    b.text(P.X(1.5), P.Y(0.62), 'copies of the signal at f_{s} ± f_{0}, 2 f_{s} ± f_{0} …', { sz: 13, b: 1, c: C.analog });
    b.text(P.X(1.5), P.Y(0.62) + 17, 'the filter removes them', { sz: 12.5, c: C.muted });
    b.text(P.X(1.5), P.Y(0.27), 'sin x / x envelope of the held steps', { sz: 12.5, c: C.muted });
    b.vtext(18, P.Y(0.5), 'amplitude');
    b.text(P.X(2.5), P.Y(0) + 38, 'frequency', { a: 'r', sz: 12, c: C.muted });
    return b.svg();
  }

  /* PWM as a DAC: the pin, the RC filter, and the computed steady-state output for two duty cycles. */
  function pwmSvg() {
    const b = F(760, 306, 'A PWM pin drives a resistor and a capacitor to ground; the filtered voltage is taken across the capacitor. Two plots show the pulses and the filtered output over four periods: at 30 percent duty cycle the output ripples around 0.30 times the high level, and at 75 percent around 0.75 times the high level');
    const C = b.C;
    b.panel(8, 8, 232, 290, 'One pin and an RC filter');
    const y = 120;
    b.term(36, y);
    b.text(36, y - 34, 'PWM pin', { sz: 12.5, c: C.muted });
    b.digi(20, y - 14, [0, 1, 0, 0, 1, 0, 0, 1, 0], 4, 9, { c: C.accent, w: 1.8 });
    b.line(40.5, y, 60, y);
    b.res(60, y, 130, y);
    b.text(95, y - 14, 'R', { sz: 13.5, b: 1 });
    b.line(130, y, 190, y);
    b.dot(152, y);
    b.cap(152, y, 152, y + 70);
    b.gnd(152, y + 70);
    b.text(168, y + 40, 'C', { a: 'l', sz: 13.5, b: 1 });
    b.term(194.5, y);
    b.text(194, y - 14, 'V_{avg}', { sz: 13.5, b: 1, c: C.analog });
    b.text(124, 250, 'time constant R × C:', { sz: 12.5, c: C.muted });
    b.text(124, 266, '1.6 periods here', { sz: 12.5, c: C.muted });
    // waveforms
    const tauT = 1.6;
    [[0.3, 46], [0.75, 184]].forEach(([D, py], idx) => {
      const P = b.plot({ x: 300, y: py, w: 438, h: 78, x0: 0, x1: 4, y0: 0, y1: 1.12 });
      b.text(300, py - 10, 'D = ' + Math.round(D * 100) + ' %', { a: 'l', sz: 13, b: 1 });
      b.line(P.X(0), P.Y(0), P.X(4), P.Y(0), { c: C.ink, w: 1.4 });
      b.line(P.X(0), P.Y(0), P.X(0), P.Y(1.12), { c: C.ink, w: 1.4 });
      b.text(P.X(0) - 8, P.Y(1) + 4, 'V_{H}', { a: 'r', sz: 12.5, c: C.muted });
      b.text(P.X(0) - 8, P.Y(0) + 4, '0', { a: 'r', sz: 12.5, c: C.muted });
      const sq = [];
      for (let k = 0; k < 4; k++) sq.push([k, 0], [k, 1], [k + D, 1], [k + D, 0], [k + 1, 0]);
      P.path(sq, { c: C.accent, w: 1.8 });
      // RC response, run until it repeats, then four periods drawn
      let v = D;
      const dt = 1 / 400;
      for (let i = 0; i < 400 * 30; i++) v += ((((i * dt) % 1) < D ? 1 : 0) - v) * (dt / tauT);
      const pts = [];
      for (let i = 0; i <= 1600; i++) {
        pts.push([i * dt, v]);
        v += ((((i * dt) % 1) < D ? 1 : 0) - v) * (dt / tauT);
      }
      b.line(P.X(0), P.Y(D), P.X(4), P.Y(D), { c: C.good, w: 1.4, dash: '6 4' });
      P.path(pts, { c: C.analog, w: 2.6 });
      b.text(P.X(4), py - 10, 'average = ' + D.toFixed(2) + ' × V_{H}', { a: 'r', sz: 13, b: 1, c: C.good });
      if (!idx) {
        b.dim(P.X(1), P.Y(0) + 13, P.X(1 + D), P.Y(0) + 13, null, { c: C.muted });
        b.text(P.X(1 + D) + 6, P.Y(0) + 17, 't_{on}', { a: 'l', sz: 12.5, c: C.muted });
        b.dim(P.X(2), P.Y(0) + 13, P.X(3), P.Y(0) + 13, null, { c: C.muted });
        b.text(P.X(3) + 6, P.Y(0) + 17, 'T', { a: 'l', sz: 12.5, c: C.muted });
      } else b.text(P.X(4), P.Y(0) + 18, 'time', { a: 'r', sz: 12, c: C.muted });
    });
    b.text(300, 296, 'blue: the pin', { a: 'l', sz: 12.5, b: 1, c: C.accent });
    b.text(400, 296, 'orange: after the filter', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    return b.svg();
  }

  /* Bipolar 4-bit DAC, ±8 V span: the unipolar staircase slid down by half its span, with both codings under the axis. */
  function bipolarSvg() {
    const b = F(680, 372, 'Two staircases of a 4-bit DAC with 1 volt per step. The unipolar one, dashed, runs from 0 volts to plus 15 volts. The bipolar one is the same staircase moved down by 8 volts, half the span: the lowest code gives minus 8 volts, the middle code gives 0 volts and the top code gives plus 7 volts. Under the axis five codes are written twice: in offset binary, 0000 at the bottom, 1000 in the middle and 1111 at the top, and in two’s complement, 1000 at the bottom, 0000 in the middle and 0111 at the top. The two codings differ only in the first bit');
    const C = b.C;
    const P = b.plot({ x: 150, y: 16, w: 462, h: 262, x0: -0.5, x1: 15.5, y0: -9, y1: 16.5 });
    P.yticks([-8, -4, 0, 4, 8, 12, 16], (v) => (v ? sgn(v) + ' V' : '0 V'));
    b.line(P.X(-0.5), P.Y(-9), P.X(-0.5), P.Y(16.5), { c: C.ink, w: 1.6 });
    b.line(P.X(-0.5), P.Y(0), P.X(15.5), P.Y(0), { c: C.ink, w: 1.6 });
    const out = Array.from({ length: 16 }, (_, k) => k - 8);
    b.treads(P, out.map((v) => v + 8), { c: C.muted, w: 1.6, dash: '4 3' });
    b.treads(P, out);
    b.text(P.X(4.6), P.Y(6.9), 'unipolar: 0 to +15 V', { a: 'r', sz: 13, c: C.muted });
    b.arrow(P.X(11), P.Y(11) + 3, P.X(11), P.Y(3) - 3, { c: C.analog, w: 2 });
    b.text(P.X(11) - 8, P.Y(6.3), 'offset: ' + MINUS + '8 V,', { a: 'r', sz: 13, b: 1, c: C.analog });
    b.text(P.X(11) - 8, P.Y(6.3) + 17, 'half the span', { a: 'r', sz: 13, b: 1, c: C.analog });
    [[0, C.accent], [8, C.good], [15, C.accent]].forEach(([k, col]) => b.circle(P.X(k), P.Y(out[k]), 4.5, { c: col, w: 2, fill: C.bg }));
    b.text(P.X(1.8), P.Y(-8.55), 'lowest code: ' + MINUS + '8 V', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(P.X(8) + 12, P.Y(0) + 17, 'middle code: 0 V', { a: 'l', sz: 13, b: 1, c: C.good });
    b.text(P.X(15.5) + 8, P.Y(7) + 4.5, 'top: +7 V', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(142, 304, 'offset binary', { a: 'r', sz: 12.5, c: C.muted });
    b.text(142, 328, 'two’s complement', { a: 'r', sz: 12.5, c: C.muted });
    [0, 4, 8, 12, 15].forEach((k) => {
      const cx = P.X(k), ob = K.bin(k, 4), tc = K.bin(k ^ 8, 4);
      b.line(cx, P.Y(-9), cx, P.Y(-9) + 6, { c: C.muted, w: 1.4 });
      [[ob, 304], [tc, 328]].forEach(([str, yy]) => {
        b.text(cx - 7.8, yy, str[0], { a: 'r', sz: 13, b: 1, mono: 1, c: C.analog });
        b.text(cx - 7.8, yy, str.slice(1), { a: 'l', sz: 13, mono: 1, c: k === 8 ? C.ink : C.muted });
      });
    });
    b.text(P.X(7.5), 358, 'the same outputs; only the first bit differs', { sz: 12.5, b: 1, c: C.analog });
    return b.svg();
  }

  /* Voltage-switching R-2R ladder set to 1011, V_ref = 10 V, with a follower: positive output. */
  function voltageModeSvg() {
    const b = F(720, 300, 'A 4-bit R-2R ladder in voltage-switching mode, set to the code 1011. A 2R termination goes to ground at the bit 0 end; resistors of R join four nodes in a row; from each node a 2R leg goes down to a changeover switch that connects it to V-ref for a 1 or to ground for a 0. The node at the bit 3 end goes to the plus input of a voltage follower, whose output is plus eleven sixteenths of V-ref: plus 6.875 volts with a 10 volt reference');
    const C = b.C;
    const yT = 70, xs = [150, 266, 382, 498], bits = [1, 1, 0, 1]; // b0 … b3, left to right
    b.text(16, 28, 'Code 1011', { a: 'l', sz: 13.5, b: 1 });
    b.wire([[xs[0], yT], [72, yT]]);
    b.res(72, yT, 72, 152);
    b.gnd(72, 152);
    b.text(58, 116, '2R', { a: 'r', sz: 13.5, b: 1 });
    const yR = 258;
    b.term(34, yR);
    b.text(30, yR - 14, 'V_{ref} = 10 V', { a: 'l', sz: 13.5, b: 1 });
    b.line(38.5, yR, xs[3] + 14, yR);
    xs.forEach((x, i) => {
      const on = bits[i];
      b.dot(x, yT);
      if (i < 3) {
        b.res(x, yT, xs[i + 1], yT);
        b.text((x + xs[i + 1]) / 2, yT - 14, 'R', { sz: 13.5, b: 1 });
      }
      b.res(x, yT, x, 160);
      b.text(x + 14, 112, '2R', { a: 'l', sz: 13.5, b: 1 });
      b.line(x, 160, x, 172.8);
      b.spdt([x, 176], [x - 14, 200], [x + 14, 200], on, { blade: on ? C.accent : C.ink });
      b.gnd(x - 14, 203.2);
      b.line(x + 14, 203.2, x + 14, yR);
      if (i < 3) b.dot(x + 14, yR);
      b.text(x - 16, 158, 'b_{' + i + '} = ' + on, { a: 'r', sz: 13.5, b: 1, c: on ? C.accent : C.muted });
    });
    const oa = b.opamp(580, yT + 21.6, { h: 80, plusTop: true });
    b.line(xs[3], yT, oa.non[0], oa.non[1]);
    const xo = 676, yo = oa.out[1];
    b.wire([[oa.inv[0], oa.inv[1]], [564, oa.inv[1]], [564, 150], [xo, 150], [xo, yo]]);
    b.line(oa.out[0], yo, 700, yo);
    b.dot(xo, yo);
    b.term(704.5, yo);
    b.text(690, yo - 14, 'V_{out}', { sz: 13.5, b: 1, c: C.accent });
    b.text(712, 190, 'V_{out} = +11/16 × V_{ref}', { a: 'r', sz: 13, b: 1, c: C.accent });
    b.text(712, 210, '= +6.875 V', { a: 'r', sz: 13, b: 1, c: C.accent });
    return b.svg();
  }

  /* Multiplying DAC: a sine on the reference input, scaled by three codes of an 8-bit converter. */
  function multiplyingSvg() {
    const b = F(720, 256, 'A multiplying DAC drawn as a block with a sine wave on its reference input and an 8-bit code on its digital input. A plot shows the reference sine and the output for the codes 64, 128 and 192: sines of the same frequency and phase with one quarter, one half and three quarters of the amplitude');
    const C = b.C;
    b.block(96, 96, 110, 64, 'DAC', '8 bits', { c: C.accent });
    const sine = (x, y, w, a) => {
      const p = [];
      for (let k = 0; k <= 30; k++) p.push([x + (k / 30) * w, y - a * Math.sin((k / 30) * Math.PI * 2)]);
      b.trace(p, { c: C.analog, w: 2 });
    };
    sine(14, 128, 40, 14);
    b.arrow(58, 128, 96, 128, { c: C.analog });
    b.text(52, 164, 'reference', { sz: 12.5, c: C.muted });
    b.text(52, 180, 'input: V_{in}', { sz: 12.5, c: C.muted });
    b.arrow(151, 50, 151, 96, { c: C.accent, w: 3.2, head: 10 });
    b.text(151, 40, 'code', { sz: 13, b: 1, c: C.accent });
    b.arrow(206, 128, 250, 128, { c: C.analog });
    b.text(196, 196, 'V_{out} = V_{in} × code / 256', { sz: 13, b: 1 });
    const P = b.plot({ x: 316, y: 22, w: 300, h: 196, x0: 0, x1: 1.25, y0: -1.25, y1: 1.25 });
    P.yticks([-1, 0, 1], (v) => (v ? sgn(v) : '0'));
    P.axes({ zero: true });
    P.curve((t) => Math.sin(2 * Math.PI * t), 0, 1.25, { c: C.muted, w: 1.6, dash: '5 4' });
    [64, 128, 192].forEach((code) => P.curve((t) => (code / 256) * Math.sin(2 * Math.PI * t), 0, 1.25, { c: C.accent, w: 2.2 }));
    b.text(P.X(1.25) + 8, P.Y(1) + 4.5, 'V_{in}', { a: 'l', sz: 12.5, c: C.muted });
    [[64, '¼'], [128, '½'], [192, '¾']].forEach(([code, fr]) => b.text(P.X(1.25) + 8, P.Y(code / 256) + 4.5, 'code ' + code + ': ' + fr, { a: 'l', sz: 12.5, b: 1, c: C.accent }));
    b.text(P.X(1.25), P.Y(-1.25) + 18, 'time', { a: 'r', sz: 12, c: C.muted });
    return b.svg();
  }

  EL.lesson({
    id: 'dac',
    subcategory: 'conversion',
    title: 'Digital-to-analog converters',
    summary: 'How a binary number becomes a voltage: weighted currents, the R-2R ladder, the staircase it makes, and what spoils it.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Calculate the step size (LSB) and output voltage of an n-bit DAC for any code',
      'Explain how a binary-weighted DAC and an R-2R ladder DAC use a summing amplifier, and why the ladder wins',
      'Read offset, gain, INL and DNL errors, monotonicity, settling time and glitches from a transfer curve',
      'Describe how a smoothing filter reconstructs a waveform from the staircase, and when PWM is a good enough DAC',
    ],
    references: [
      { book: 'terrell', where: 'Chapter 8, Digital-to-analog and analog-to-digital conversion (sections 8.1–8.3)' },
      { book: 'floyd', where: 'Chapter 19, section 19-2 Summing Amplifiers (the scaling adder as a digital-to-analog converter)' },
      { book: 'maini', where: 'Chapter 12, sections 12.1 Digital-to-Analogue Converters (12.1.2 Binary Ladder Network), 12.2 D/A Converter Specifications, 12.3 Types of D/A Converter (12.3.1 Multiplying, 12.3.2 Bipolar-Output), 12.4 Modes of Operation (12.4.1 Current Steering, 12.4.2 Voltage Switching), 12.5 BCD-Input D/A Converter, 12.6 Integrated Circuit D/A Converters and 12.7 D/A Converter Applications' },
      { book: 'kleitz', where: 'Chapter 15, sections 15-3 Binary-Weighted D/A Converters, 15-4 R/2R Ladder D/A Converters, 15-5 Integrated-Circuit D/A Converters and 15-6 Integrated-Circuit Data Converter Specifications' },
      { book: 'sarkar', where: 'Chapter 6, sections 6.2 Digital to Analog Converter, 6.3 DAC 0808/1408 and 6.9 Specifications of D/A Converter' },
    ],
    tags: ['DAC', 'R-2R ladder', 'binary-weighted', 'LSB', 'resolution', 'INL', 'DNL', 'monotonic', 'settling time', 'PWM'],
    blocks: [
      { type: 'text', md:
        'The world you measure and control is **analog**: sound pressure, temperature, the speed of a motor. A processor only handles **numbers**. So every digital system that touches the real world needs two translators: an [[analog-to-digital converter]] that turns voltages into numbers (the next lesson, [ADCs](#lesson-adc)), and a [[digital-to-analog converter]] that turns numbers back into voltages.\n\n' +
        'A DAC is in your headphones (an audio stream of numbers becomes a wiggling voltage), in a bench signal generator, in the brightness control of a display, and — as you will see next lesson — inside many ADCs.\n\n' +
        'The idea is simple. A [binary number](#lesson-binary-numbers) is a sum of weights: $1011_2 = 8 + 2 + 1$. A DAC makes one **current or voltage per bit**, weighted 8 : 4 : 2 : 1, switches on the ones whose bit is 1, and adds them up. The rest of this lesson is about doing that precisely and quickly.' },

      { type: 'text', md:
        '## Steps, resolution and full scale\n\n' +
        'An $n$-bit DAC has $2^n$ codes, from 0 to $2^n - 1$. Each code gives one output voltage, so the output can only take $2^n$ values: it moves in a **staircase**. The height of one stair is the [[step size]], the voltage worth one [[Least significant bit|LSB]]. It is set by the [[reference voltage]] $V_{ref}$, the voltage that the converter divides into equal steps.' },
      { type: 'formula', tex: '\\text{LSB} = \\frac{V_{ref}}{2^n} \\quad V_{out} = \\text{code} \\times \\text{LSB}', caption: 'Step size and output of an ideal n-bit DAC (unipolar, straight binary).',
        where: [['V_{ref}', 'reference voltage, V'], ['n', 'number of bits'], ['\\text{code}', 'the input number, 0 to 2ⁿ − 1'], ['\\text{LSB}', 'step size: the change in output for a change of 1 in the code']] },
      { type: 'text', md:
        'Notice that the top code does **not** reach $V_{ref}$: with 4 bits and a 10 V reference the steps are 0.625 V and code 15 gives 9.375 V, one step short. That top value is the [[full-scale output]]. More bits mean smaller steps — finer [[resolution]] — but the same span.' },
      { type: 'figure', svg: resolutionSvg(), caption: 'The same 10 V reference cut into 4, 8 and 16 steps. Every extra bit halves the step (the orange block), and the top code always stops one step short of the reference.' },
      { type: 'table', head: ['Bits', 'Codes', 'LSB with a 10 V reference', 'LSB as % of full scale'],
        rows: [['4', '16', '625 mV', '6.25 %'], ['8', '256', '39.1 mV', '0.39 %'], ['10', '1,024', '9.77 mV', '0.098 %'], ['12', '4,096', '2.44 mV', '0.024 %'], ['16', '65,536', '153 µV', '0.0015 %']],
        caption: 'Every extra bit halves the step. Resolution is often quoted in bits, or as one LSB as a percentage of full scale.' },
      { type: 'callout', kind: 'note', title: '$2^n$ or $2^n - 1$?', md:
        'Some books quote the percentage resolution as $1/(2^n - 1)$: one step as a fraction of the **full-scale output** rather than of the reference. An $n$-bit converter has $2^n$ codes but only $2^n - 1$ steps between the lowest and the highest. For 8 bits that is 0.392 % against 0.391 %, so the two agree in practice; this course divides the reference by $2^n$ throughout.' },
      { type: 'example', title: 'Output of an 8-bit DAC',
        problem: 'An 8-bit DAC has a 5.00 V reference. What is its step size, and what does it output for the code 1011 0100?',
        steps: [
          'Step size: $\\text{LSB} = 5.00 / 2^8 = 5.00 / 256 = 19.53$ mV.',
          'The code in decimal: $1011\\,0100_2 = 128 + 32 + 16 + 4 = 180$.',
          '$V_{out} = 180 \\times 19.53\\text{ mV} = 3.516$ V.',
          'Check: 180 is about 70 % of 256, and 70 % of 5 V is 3.5 V.',
        ],
        answer: 'LSB = 19.5 mV, output ≈ **3.52 V**.',
        solved: { svg: codeSvg(), caption: 'Each 1 in the code adds its own weight: the top bit alone is worth half the reference, 2.5 V. The four ones add up to 180 steps, 3.516 V.' } },
      { type: 'sim', id: 'dac-bench', params: { n: 4, code: 5 }, caption: 'The transfer curve of an ideal 4-bit DAC: one stair per code, on a straight line from zero. Change the number of bits and watch the stairs shrink.' },
      { type: 'check', question: { type: 'numeric', q: 'A 10-bit DAC has a 2.500 V reference. What is one LSB?', answer: 2.441, unit: 'mV', tolerance: 0.01, calc: '2.5/2^10',
        explain: '$2.500 / 2^{10} = 2.500 / 1024 = 2.441$ mV.' } },

      { type: 'text', md:
        '## The binary-weighted DAC: a summing amplifier\n\n' +
        'You have already met the circuit that adds currents: the [inverting summing amplifier](#lesson-summing-difference). Give it one input resistor per bit, with values $R$, $2R$, $4R$, $8R$ — a [[binary-weighted DAC]] — and connect each resistor either to $V_{ref}$ (bit = 1) or to ground (bit = 0), as in the figure below.\n\n' +
        'Now apply the [op-amp golden rules](#lesson-op-amp-basics): with negative feedback the − input sits at a [[virtual ground]], 0 V. So each resistor carries a current that depends **only** on its own bit — $V_{ref}/R$ for the MSB, half that for the next bit, and so on — no matter what the other bits do. No current enters the op-amp, so the sum of the bit currents flows through $R_f$, and the output goes negative by $R_f$ times that sum.' },
      { type: 'figure', svg: weightedSvg(), caption: 'A 4-bit binary-weighted DAC set to 1011. The − input is a virtual ground, so each bit current is fixed by its own resistor; R, 2R, 4R and 8R give the weights 8 : 4 : 2 : 1. The three bits that are 1 send their currents through $R_f$; bit 2 is switched to ground and sends none.' },
      { type: 'formula', tex: 'V_{out} = -\\frac{R_f}{R} V_{ref} \\left( b_3 + \\frac{b_2}{2} + \\frac{b_1}{4} + \\frac{b_0}{8} \\right)', caption: 'Each bit b is 0 or 1. With $R_f = R/2$ this is exactly $-\\text{code} \\times V_{ref}/16$.',
        where: [['b_3 \\dots b_0', 'the bits, MSB first (each 0 or 1)'], ['R', 'resistor of the MSB; each lower bit doubles it'], ['R_f', 'feedback resistor; sets the full-scale output']] },
      { type: 'callout', kind: 'warning', title: 'Why nobody builds a 12-bit weighted DAC', md:
        'The resistors span a ratio of $2^{n-1}$: for 12 bits, from $R$ to $2048R$. Worse, the MSB current is worth 2048 LSBs, so its resistor must be right to better than **half an LSB** in 2048 — 1 part in 4,096, about 0.024 % — or the step at half-scale goes wrong. Making very different values that precise, and keeping them matched as they warm up, is hard; the switch resistance also adds to the small resistors far more than to the large ones. The ladder below solves all of this.' },

      { type: 'text', md:
        '## The R-2R ladder\n\n' +
        'An [[R-2R DAC]] uses only **two** values, $R$ and $2R$ — easy to match, because on a chip they can be made from identical pieces. The trick is in the [[Ladder network|ladder]]: look into any node toward the far end and you see $2R$. So at every node the current meets two equal paths, $2R$ down the leg and $2R$ onward, and **splits in half**. The first leg carries $I/2$, the next $I/4$, then $I/8$… exactly the binary weights.\n\n' +
        'In the **current-steering** version each leg\'s switch sends its current either to ground or to the op-amp\'s virtual ground. Both are at 0 V, so the ladder never notices the switching: its currents stay constant and only their destination changes. That keeps it fast and free of big glitches. The op-amp turns the summed current into a voltage: $V_{out} = -I_{out} R_f$.' },
      { type: 'figure', svg: ladderWhySvg(), caption: 'Why the ladder halves the current. Start at the far end and work back: every section collapses to 2R again, so each node sees a 2R leg beside 2R of “everything else”.' },
      { type: 'sim', id: 'r2r-ladder', caption: 'The current splits in half at every node of the ladder. Click the switches or the bit boxes; the legs that are steered to the op-amp add up to $I_{out}$. Turn on counting to step through all 16 codes.' },
      { type: 'formula', tex: 'I_{ref} = \\frac{V_{ref}}{R} \\quad I_{out} = I_{ref} \\cdot \\frac{\\text{code}}{2^n} \\quad V_{out} = -I_{out} \\cdot R_f', caption: 'Current-steering R-2R DAC: the ladder draws $I_{ref}$ from the reference; the bits pick which binary fractions of it reach the op-amp.',
        where: [['I_{ref}', 'total current drawn from the reference'], ['R', 'the ladder\'s unit resistor (legs and termination are 2R)'], ['R_f', 'op-amp feedback resistor']] },
      { type: 'example', title: 'A 4-bit ladder by hand',
        problem: 'A current-steering R-2R DAC has $V_{ref}$ = 10 V, R = 10 kΩ and $R_f$ = 10 kΩ. Find the output for the code 1011.',
        steps: [
          'Reference current: $I_{ref} = 10\\text{ V} / 10\\text{ kΩ} = 1$ mA.',
          'Leg currents, MSB first: 0.5 mA, 0.25 mA, 0.125 mA, 0.0625 mA.',
          'Bits 1, 0, 1, 1 steer the first, third and fourth to the op-amp: $I_{out} = 0.5 + 0.125 + 0.0625 = 0.6875$ mA. (Check: $11/16$ of 1 mA.)',
          '$V_{out} = -0.6875\\text{ mA} \\times 10\\text{ kΩ} = -6.875$ V.',
        ],
        answer: '**−6.875 V** — the minus sign comes from the inverting amplifier; a second inverting stage or a negative reference makes it positive.' },
      { type: 'check', question: { type: 'mcq', q: 'Why is the R-2R ladder used far more than the binary-weighted resistor DAC?', choices: ['It needs only two resistor values, which are easy to make and match', 'It does not need an op-amp', 'It has more output codes for the same number of bits', 'Its output is always positive'], answer: 0,
        explain: 'Both give $2^n$ codes and both normally use an op-amp. The ladder\'s advantage is that every resistor is R or 2R, so precision comes from matching identical parts instead of making a 2000 : 1 range of values.' } },

      { type: 'text', md:
        '## What a real DAC gets wrong\n\n' +
        'A real converter\'s stairs are never perfect. Datasheets describe the faults in a standard way — all of them measured in LSBs, so you can compare converters of any size:' },
      { type: 'table', head: ['Specification', 'What it means', 'How it looks on the staircase'],
        rows: [
          ['[[Offset error]]', 'Output when the code is 0 (should be 0 V)', 'The whole staircase shifted up or down'],
          ['[[Gain error]]', 'Full-scale output is too big or small after removing offset', 'The staircase is tilted: steps uniformly too tall or short'],
          ['[[Differential non-linearity]] (DNL)', 'How far each single step differs from 1 LSB', 'Some stairs tall, some short; DNL < −1 LSB means a step goes **down**'],
          ['[[Integral non-linearity]] (INL)', 'How far each output is from a straight line through the end points', 'The staircase bows away from the line'],
          ['[[Monotonicity|Monotonic]]', 'The output never falls when the code rises', 'Guaranteed if every DNL is better than −1 LSB'],
          ['[[Settling time]]', 'Time to reach and stay within ±½ LSB of the new value', 'A ring or slow approach after each step'],
          ['[[DAC glitch|Glitch]]', 'A spike at a code change where many bits switch', 'Worst at half-scale (0111… → 1000…)'],
        ], caption: 'Offset and gain errors can be trimmed out; non-linearity cannot.' },
      { type: 'figure', svg: errorsSvg(), caption: 'The four static errors on a 3-bit staircase, each drawn alone and much larger than life (blue: the real converter; dashed: the ideal one). Offset and gain move the whole staircase; DNL is about single steps; INL is about the overall shape.' },
      { type: 'text', md:
        'The half-scale step is the dangerous one. Going from $0111\\,1111$ to $1000\\,0000$ switches **every** bit: the MSB current has to equal all the others plus one LSB. If the MSB is a little weak, that step is too small — or even negative, and the converter is **non-monotonic**. In a control loop that is serious: an increase in the command makes the output fall, and the loop can oscillate around that point.\n\n' +
        'The same carry causes [[DAC glitch|glitches]]: if the MSB switches on a few nanoseconds after the other bits switch off, the output briefly visits code 0. A [[deglitcher]] (a sample-and-hold on the output) hides it.' },
      { type: 'figure', svg: dynamicsSvg(), caption: 'The two dynamic specifications. Settling time runs from the code change until the output stays inside ±½ LSB of its new value. A glitch is the brief dive at a major carry, here because the low bits switch off before the top bit switches on.' },
      { type: 'sim', id: 'dac-bench', params: { n: 4, code: 8, offset: 0.25, msb: -1.5 }, caption: 'A 4-bit DAC with a little offset and an MSB that is 1.5 LSB too weak: the step into code 8 goes **down**, so the converter is non-monotonic. The error panel underneath shows DNL as bars and INL as a line. Bring the MSB weight error back to −1 LSB (the step vanishes: two codes give the same output) and then to −0.5 LSB (monotonic again).' },
      { type: 'check', question: { type: 'tf', q: 'A DAC whose differential non-linearity is ±0.5 LSB at every code is guaranteed to be monotonic.', answer: true,
        explain: 'Every step is at least 1 − 0.5 = 0.5 LSB, so it always goes up. Non-monotonic behavior needs a step smaller than zero, i.e. DNL worse than −1 LSB.' } },

      { type: 'text', md:
        '## From staircase to smooth signal\n\n' +
        'Feed a DAC a new code at a steady rate and its output holds each value until the next one arrives — a [[zero-order hold]]. A sine wave becomes a staircase that follows the sine. The stairs contain the wanted signal plus unwanted high-frequency copies around the update rate. A [[low-pass filter]] after the DAC — the [[reconstruction filter]] — removes them and leaves a smooth wave. Its cut-off goes between the highest signal frequency and the update rate; that is one reason audio DACs update far faster than the 20 kHz you can hear.' },
      { type: 'figure', svg: imagesSvg(), caption: 'The spectrum of a held staircase that plays a sine of frequency $f_0$ at an update rate $f_s = 8 f_0$. The copies sit on both sides of every multiple of $f_s$. The faster the update rate, the wider the gap between the signal and the first copy, and the gentler the filter can be.' },
      { type: 'sim', id: 'dac-bench', params: { view: 'scope', n: 4, pattern: 'sine', filter: true, glitch: true }, caption: 'Scope view: a sine played through a 4-bit DAC, with glitches on the major carries and the reconstruction filter switched on. Turn the filter off to see the raw staircase.' },

      { type: 'text', md:
        '## PWM: a DAC from one digital pin\n\n' +
        'If you only need a slow, modest-precision voltage — a dimmer, a motor speed set-point, a bias — you can skip the converter. Switch a pin between 0 and $V_H$ with a fixed period, and vary the fraction of each period it is high, the [[duty cycle]] $D$. That is [[pulse-width modulation]]. A low-pass filter keeps only the average: $D \\times V_H$.\n\n' +
        'The catch is the ripple. A filter slow enough to smooth the pulses well is also slow to follow a change, so PWM DACs suit set-points, not audio. The resolution is the number of clock ticks in one period: a counter with 256 ticks per period gives 8 bits.' },
      { type: 'figure', svg: pwmSvg(), caption: 'PWM at 30 % and at 75 % duty cycle. The RC filter output ripples around the average, $D \\times V_H$. A longer time constant gives less ripple but a slower response to a new duty cycle.' },
      { type: 'formula', tex: 'V_{avg} = D \\cdot V_H \\quad D = \\frac{t_{on}}{T}', caption: 'Average of a PWM signal after filtering.',
        where: [['D', 'duty cycle, 0 to 1'], ['V_H', 'high level of the pulses'], ['t_{on}', 'time high in each period'], ['T', 'PWM period']] },

      { type: 'text', md:
        '## Resolution is not accuracy\n\n' +
        'Two numbers on a DAC datasheet are easy to confuse. [[Resolution]] is the size of one step, $V_{ref}/2^n$: how finely you can **set** the output. **Accuracy** is how close the output actually comes to the ideal value: the worst-case sum of offset, gain error, INL and the error of the reference itself, quoted in LSBs or as a percentage of full scale.\n\n' +
        'A 16-bit converter has a step of 15 ppm of full scale, but if its reference is only within 0.1 %, its absolute output can be wrong by 65 LSBs. It still resolves tiny **changes** — useful for fine adjustment in a feedback loop — but you cannot trust its absolute value to more than about 10 bits. Conversely, a well-trimmed 8-bit DAC accurate to ±½ LSB is exactly as good as its 8 bits promise. When a datasheet says “12 bits”, look for the INL and the reference error before believing all twelve.' },
      { type: 'check', question: { type: 'numeric', q: 'A 12-bit DAC with a 2.5 V reference is specified as accurate to ±0.05 % of full scale. How many LSBs is that error?', answer: 2.048, unit: 'LSB', tolerance: 0.02,
        calc: [{ expr: '0.0005*2.5', label: 'Error in volts' }, { expr: 'Ans/(2.5/2^12)', label: 'Divided by one LSB' }],
        explain: 'Error: 0.05 % of 2.5 V = 1.25 mV. One LSB = 2.5 V / 4096 = 0.61 mV. So the output can be about **2 LSBs** wrong: 12-bit resolution, roughly 11-bit accuracy.' } },

      { type: 'text', md:
        '## Bipolar, multiplying and BCD DACs\n\n' +
        '**Bipolar output.** To produce negative as well as positive voltages, add a fixed current equal to half of full scale, of the opposite sign, to the summing node. Code 0 then gives $-V_{ref}$, the mid code $1000\\ldots0$ gives 0 V and the top code gives $+V_{ref}$ − 1 LSB (with the span doubled). This coding is called **[[Offset binary|offset binary]]**. Processors usually hold signed numbers in [two’s complement](#lesson-signed-numbers), which is offset binary with the MSB inverted — so one inverter on the MSB line connects them.' },
      { type: 'figure', svg: bipolarSvg(), caption: 'A bipolar 4-bit DAC with 1 V steps. The offset slides the whole unipolar staircase (dashed) down by half its span, so the middle code lands on 0 V. Under the axis, the same five codes in both codings.' },
      { type: 'table', head: ['Code', 'Offset binary', 'Two’s complement', 'Output (4 bits, ±8 V span, 1 V per LSB)'],
        rows: [['top', '1111', '0111', '+7 V'], ['mid + 1', '1001', '0001', '+1 V'], ['mid', '1000', '0000', '0 V'], ['mid − 1', '0111', '1111', '−1 V'], ['bottom', '0000', '1000', '−8 V']],
        caption: 'The two bipolar codings differ only in the MSB.' },
      { type: 'text', md:
        '**[[Multiplying DAC|Multiplying DACs]].** The output of any DAC is $V_{ref}$ × code / $2^n$. If the reference input accepts a varying signal — even an AC one — the DAC multiplies that signal by a digital number: a digitally controlled volume control, attenuator or gain, or the tuning element of a programmable filter. Current-steering R-2R chips such as the AD7524 are made for this.' },
      { type: 'figure', svg: multiplyingSvg(), caption: 'A multiplying DAC as a digital volume control: the code sets what fraction of the reference signal reaches the output, without changing its shape.' },
      { type: 'text', md:
        '**BCD-input DACs.** Panel meters and decade counters work in [BCD](#lesson-digital-codes). A BCD DAC gives each decade its own 4-bit group of weights 8-4-2-1 and scales each decade one tenth of the one above, so the input 0100 0111 produces 47 units.' + '\n\n' +
        '**Current steering or voltage switching.** In the current-steering ladder above, every leg current is constant and only its destination changes: fast, small glitches, but it needs an op-amp at a virtual ground and gives an inverted output. In the **voltage-switching** mode, each leg is switched between $V_{ref}$ and ground and the output is the voltage at the end of the ladder, buffered by a non-inverting amplifier. It works from a single supply and gives a positive output, but the reference sees a load that changes with the code, so it is slower.' },
      { type: 'figure', svg: voltageModeSvg(), caption: 'The same ladder in voltage-switching mode, with the code and reference of the worked example above. The legs are switched between $V_{ref}$ and ground and a follower reads the end of the ladder: the output is now positive, +6.875 V.' },

      { type: 'text', md: '## Build it yourself\n\nA binary-weighted DAC is a summing amplifier whose input resistors double from one bit to the next. The **analog circuit builder** has a two-input summing amplifier ready to turn into the two top bits of one.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'summing-amp', height: 430 }, title: 'Two inputs with different weights',
        caption: 'As loaded, R1, R2 and R3 are all 10 kΩ, so both inputs count equally: out = −(a + b), about 2.15 V peak to peak. Select R2 and make it 20 kΩ. Input b now counts half as much, out = −(a + b/2), and the output falls to about 1.78 V peak to peak. That 2:1 resistor ratio is the step between neighboring bits of a binary-weighted DAC; a third bit would need 40 kΩ. The lesson\'s converters switch a steady reference instead of sine waves, but the weighting is the same.' },

      { type: 'keypoints', items: [
        'An n-bit DAC has $2^n$ output levels; one step (1 LSB) is $V_{ref}/2^n$ and the top code gives $V_{ref}$ − 1 LSB.',
        'Binary-weighted DACs add bit currents into a summing amplifier\'s virtual ground, but need resistors spanning $2^{n-1}$ : 1 with MSB precision better than ½ LSB.',
        'The R-2R ladder halves the current at every node with only two resistor values; current steering keeps the ladder currents constant, so it is fast.',
        'Offset and gain errors shift and tilt the staircase; DNL and INL measure uneven steps and bowing; DNL worse than −1 LSB makes a DAC non-monotonic.',
        'A reconstruction low-pass filter smooths the held staircase; a filtered PWM pin is a cheap, slow DAC with output $D \\cdot V_H$.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'A 6-bit DAC has a 3.2 V reference. What is the output for code 40?', answer: 2.0, unit: 'V', tolerance: 0.01,
        calc: [{ expr: '3.2/2^6', label: 'LSB' }, { expr: '40*Ans', label: 'Output for code 40' }],
        explain: 'LSB = 3.2 / 64 = 0.05 V, and 40 × 0.05 V = 2.0 V.' },
      { type: 'gen', exercise: 'dac-code-output' },
      { type: 'mcq', q: 'What is the full-scale output of a 4-bit DAC with a 10 V reference (ideal, unipolar)?', choices: ['9.375 V', '10 V', '9.0 V', '10.625 V'], answer: 0,
        calc: [{ expr: '10/2^4', label: 'LSB' }, { expr: '15*Ans', label: 'Code 15 (full scale)' }],
        explain: 'Code 15 gives 15 × 0.625 V = 9.375 V — one LSB below the reference.' },
      { type: 'mcq', q: 'In a binary-weighted DAC the MSB uses a 10 kΩ input resistor. What resistor does bit 0 of an 8-bit version need?', choices: ['1.28 MΩ', '80 kΩ', '2.56 MΩ', '160 kΩ'], answer: 0, calc: '10e3*2^7',
        explain: 'Each lower bit doubles the resistor: 10 kΩ × 2⁷ = 1.28 MΩ for the LSB. That 128 : 1 range is why weighted DACs are rarely used beyond a few bits.' },
      { type: 'gen', exercise: 'r2r-dac-output' },
      { type: 'tf', q: 'In a current-steering R-2R DAC, the current drawn from the reference changes with the code.', answer: false,
        explain: 'Each leg\'s current goes either to ground or to the virtual ground — both 0 V — so the ladder\'s currents and the reference current stay the same for every code. Only where the currents go changes.' },
      { type: 'match', q: 'Match each DAC specification to what it describes.', pairs: [
        ['Offset error', 'Output when the code is zero'],
        ['Gain error', 'Wrong slope of the whole staircase'],
        ['DNL', 'Error in the size of one step'],
        ['INL', 'Distance from the straight line'],
        ['Settling time', 'Time to come within ½ LSB of the new value'],
      ], explain: 'Offset and gain errors are linear and can be trimmed; DNL and INL describe non-linearity; settling time is about speed.' },
      { type: 'mcq', q: 'At which code change is a DAC most likely to be non-monotonic or to glitch?', choices: ['From 0111…1 to 1000…0 (half-scale)', 'From 0000…0 to 0000…1', 'From 1111…0 to 1111…1', 'All code changes are equally risky'], answer: 0,
        explain: 'At half-scale every bit switches, and the MSB weight has to equal all the others plus one LSB. Any MSB error lands on that single step, and unequal switching times cause the largest glitch.' },
      { type: 'numeric', q: 'A PWM output switches between 0 and 3.3 V. What duty cycle gives a filtered output of 1.1 V?', answer: 33.3, unit: '%', tolerance: 0.02, calc: '1.1/3.3*100',
        explain: '$D = V_{avg} / V_H = 1.1 / 3.3 = 0.333$, i.e. 33.3 %.' },
      { type: 'mcq', q: 'A bipolar 8-bit DAC uses offset-binary coding with a ±5 V span. Which code gives 0 V?', choices: ['1000 0000', '0000 0000', '0111 1111', '1111 1111'], answer: 0,
        explain: 'In offset binary, code 0 gives the most negative output and the middle code 1000 0000 (128) gives zero. In two’s complement, 0000 0000 would be zero instead — the two differ only in the MSB.' },
      { type: 'mcq', q: 'What does the reconstruction (smoothing) filter after a DAC do?', choices: ['Removes the high-frequency content of the steps, leaving the smooth signal', 'Increases the number of bits', 'Corrects the gain error', 'Prevents aliasing in the input signal'], answer: 0,
        explain: 'The held staircase is the wanted signal plus copies near the update rate. A low-pass filter between the two removes the copies. (Anti-aliasing filters belong in front of an ADC.)' },
    ],
  });
})();
