/* Lesson: Integrators and differentiators (Analog → Operational amplifiers). */
(function () {
  const K = EL.oa2Kit;
  const F = K.fig;
  const VSAT = K.VSAT;
  const TAU = 2 * Math.PI;
  const hz = (f) => (f >= 1000 ? f / 1000 + ' kHz' : f + ' Hz');
  const db = (g) => 20 * Math.log10(g);

  /**
   * Integrator (kind 'int') or differentiator (kind 'diff') drawn into b; (x, y) = middle of the op-amp's left edge.
   * o: {r, c (values), vin (input label), out, lead (length of the wire in front of the input part)}.
   */
  function stage(b, x, y, kind, o) {
    o = o || {};
    const C = b.C;
    const int = kind === 'int';
    const g = b.stage(x, y, { inp: int ? 'res' : 'cap', fb: int ? 'cap' : 'res' });
    const xt = g.xl - (o.lead == null ? 40 : o.lead);
    b.line(xt, g.yM, g.xl, g.yM);
    b.input(xt, g.yM, o.vin === undefined ? 'V_{in}' : o.vin);
    b.named((g.xl + g.xn) / 2, g.yM - (int ? 14 : 20), int ? 'R' : 'C', int ? o.r : o.c);
    b.named((g.xn + g.xo) / 2, g.yT - (int ? 20 : 14), int ? 'C' : 'R', int ? o.c : o.r);
    g.xt = xt;
    g.xe = b.outTerm(g, o.out === undefined ? 'V_{out}' : o.out);
    return g;
  }

  /** The integrator with the current that charges its capacitor. */
  function intSvg() {
    const b = F(640, 226, 'Op-amp integrator: the input voltage across R sets a current I = V in over R into the virtual ground; no current enters the op-amp, so all of it flows onto the feedback capacitor C, and the output is minus the capacitor voltage');
    const C = b.C;
    const g = stage(b, 330, 122, 'int', { lead: 92, out: 'V_{out} = −V_C' });
    b.flow(g.xt + 46, g.yM, 1, 0);
    b.text(g.xt + 46, g.yM - 12, 'I = V_{in} / R', { b: 1, sz: 12.5, c: C.analog });
    b.flow(g.xn + 30, g.yT, 1, 0);
    b.text(g.xn + 30, g.yT - 11, 'I', { b: 1, sz: 12.5, c: C.analog });
    const xc = (g.xn + g.xo) / 2;
    b.text(xc - 24, g.yT + 27, '+', { b: 1, sz: 14, c: C.pos });
    b.text(xc + 24, g.yT + 27, '−', { b: 1, sz: 14, c: C.neg });
    b.text(xc, g.yT + 28, 'V_C', { b: 1, sz: 13, c: C.muted });
    b.mark(g.xn, g.yM, { r: 5 });
    b.text(g.xn - 6, g.yM + 21, '0 V (virtual ground)', { a: 'r', b: 1, sz: 12.5, c: C.accent });
    b.text(g.xo + 12, g.yT + 5, 'all of I charges C', { a: 'l', sz: 12.5, c: C.analog });
    return b.svg();
  }

  /** RC charging against the integrator's straight ramp, both from the formulas, in units of V_in and R C. */
  function rcVsIntSvg() {
    const b = F(640, 306, 'Capacitor voltage against time for the same R, C and input. A plain RC circuit follows 1 minus e to the minus t over RC: it starts with the slope V in over RC but slows down and levels off at V in. The op-amp integrator keeps that starting slope: a straight line that passes V in after one RC and carries on until the output saturates');
    const C = b.C;
    const P = b.plot({ x: 84, y: 26, w: 500, h: 216, x0: 0, x1: 4, y0: 0, y1: 4 });
    P.xticks([0, 1, 2, 3, 4], (v) => (v === 0 ? '0' : v === 1 ? 'RC' : v + ' RC'));
    P.yticks([0, 1, 2, 3, 4], (v) => (v === 0 ? '0' : v === 1 ? 'V_{in}' : v + ' V_{in}'));
    P.axes();
    b.line(P.X(0), P.Y(1), P.X(4), P.Y(1), { c: C.muted, w: 1, dash: '4 4' });
    P.curve((t) => 1 - Math.exp(-t), 0, 4, { c: C.analog, w: 2.6 });
    P.curve((t) => t, 0, 4, { c: C.accent, w: 2.6, n: 2 });
    b.mark(P.X(1), P.Y(1), { r: 4.5 });
    b.lines(P.X(2.05), P.Y(2.9), ['op-amp integrator (size of V_{out}):', 'the same slope all the way'], { a: 'r', b: 1, sz: 12.5, c: C.accent, lh: 16 });
    b.lines(P.X(2.2), P.Y(0.52), ['R and C alone: the slope falls as the capacitor', 'fills, and the voltage never passes V_{in}'], { a: 'l', b: 1, sz: 12.5, c: C.analog, lh: 16 });
    b.text(334, 282, 'time', { sz: 12.5, c: C.muted });
    b.vtext(22, 134, 'capacitor voltage', { sz: 12.5 });
    return b.svg();
  }

  /** The saturation example as given. */
  function satGivenSvg() {
    const b = F(640, 214, 'Integrator with R = 47 kilohms and C = 0.22 microfarads; the output starts at 0 volts, a steady +0.5 volts is applied, and the output can reach plus or minus 13.5 volts');
    const g = stage(b, 320, 122, 'int', { r: '47 kΩ', c: '0.22 µF', vin: '+0.5 V', out: 'V_{out}' });
    b.text(g.xe + 10, 122 + 24, 'starts at 0 V', { a: 'l', sz: 12.5, c: b.C.muted });
    b.text(g.xe + 10, 122 + 40, 'limits ±13.5 V', { a: 'l', sz: 12.5, c: b.C.muted });
    return b.svg();
  }

  /** The saturation example solved: the output ramp and the moment it reaches the limit. */
  function satSolvedSvg() {
    const R = 47e3, Cf = 0.22e-6, Vin = 0.5;
    const rate = -Vin / (R * Cf), tSat = VSAT / -rate;
    const b = F(640, 300, 'Output of the integrator against time: a straight ramp from 0 volts falling at ' + Math.abs(rate).toFixed(1) + ' volts per second, reaching −13.5 volts after ' + tSat.toFixed(3) + ' seconds and staying there');
    const C = b.C;
    const P = b.plot({ x: 84, y: 30, w: 500, h: 200, x0: 0, x1: 0.4, y0: -15, y1: 2 });
    P.xticks([0, 0.1, 0.2, 0.3, 0.4], (v) => (v ? v + ' s' : '0'));
    P.yticks([0, -5, -10, -VSAT], (v) => (v ? '−' + Math.abs(v) + ' V' : '0 V'));
    P.axes();
    b.line(84, P.Y(0), 584, P.Y(0), { c: C.muted, w: 1.2, dash: '4 4' });
    b.line(P.X(0), P.Y(-VSAT), P.X(0.4), P.Y(-VSAT), { c: C.bad, w: 1.2, dash: '5 4' });
    P.curve((t) => Math.max(-VSAT, rate * t), 0, 0.4, { n: 800, w: 2.6 });
    b.line(P.X(tSat), P.Y(0), P.X(tSat), P.Y(-VSAT), { c: C.muted, w: 1, dash: '4 4' });
    b.mark(P.X(tSat), P.Y(-VSAT), { c: C.bad });
    b.text(P.X(tSat) + 10, P.Y(-VSAT) - 10, 'saturated after ' + tSat.toFixed(3) + ' s', { a: 'l', b: 1, sz: 12.5, c: C.bad });
    b.text(P.X(0.13), P.Y(-4.2), 'slope −0.5 V / 10.34 ms = −' + Math.abs(rate).toFixed(1) + ' V/s', { a: 'l', b: 1, sz: 12.5, c: C.accent });
    b.text(334, 274, 'time after the +0.5 V is applied', { sz: 12.5, c: C.muted });
    b.text(84, 20, 'V_{out}', { a: 'l', b: 1, sz: 13, c: C.accent });
    return b.svg();
  }

  /** Square in, triangle out, with the quantities of the formula marked. */
  function sqTriSvg() {
    const b = F(700, 312, 'A square wave of peak V p and the triangle wave an integrator makes from it: while the input is at plus V p the output falls at V p over RC, while it is at minus V p the output rises at the same rate; each ramp lasts half a period, and the peak-to-peak output is the rate times that time');
    const C = b.C;
    const x = 96, w = 470;
    const sIn = b.strip(x, 34, w, 84, 'input: square wave', { lo: -1.5, hi: 1.5, ticks: [[1, '+V_p'], [0, '0'], [-1, '−V_p']] }, { c: C.analog });
    const sOut = b.strip(x, 158, w, 112, 'output: triangle wave', { lo: -1.45, hi: 1.45, ticks: [[0, '0', 1]] }, { c: C.accent });
    [0.25, 0.5, 0.75].forEach((u) => b.line(x + u * w, 34, x + u * w, 270, { c: C.muted, w: 1, dash: '2 4' }));
    b.wave(sIn, (u) => K.sq(2 * u), { c: C.analog, n: 1200, u1: 0.9995 });
    b.wave(sOut, (u) => K.tri(2 * u + 0.25));
    b.text(x + 0.15 * w, sOut.Y(0.92), 'falls at V_p / RC', { a: 'l', b: 1, sz: 12.5, c: C.accent });
    b.text(x + 0.31 * w, sOut.Y(-1.12), 'rises at V_p / RC', { a: 'l', b: 1, sz: 12.5, c: C.accent });
    b.dim(x + 0.5 * w, 290, x + 0.75 * w, 290, null);
    b.text(x + 0.625 * w, 306, 'T / 2', { b: 1, sz: 12.5, c: C.muted });
    b.dim(x + w + 16, sOut.Y(1), x + w + 16, sOut.Y(-1), null, { c: C.accent });
    b.lines(x + w + 26, sOut.Y(0) - 4, ['V_{out(p-p)}', '= V_p / (2 f R C)'], { a: 'l', b: 1, sz: 12.5, c: C.accent, lh: 17 });
    return b.svg();
  }

  /** The triangle-generator example as given. */
  function triGivenSvg() {
    const b = F(640, 214, 'Integrator with R = 22 kilohms and C = 47 nanofarads driven by a square wave of plus and minus 2 volts at 500 hertz');
    const g = stage(b, 330, 122, 'int', { r: '22 kΩ', c: '47 nF', vin: null, out: 'V_{out} = ?', lead: 30 });
    b.lines(g.xt - 12, 122 - 28, ['square wave', '±2 V, 500 Hz'], { a: 'r', b: 1, sz: 13, c: b.C.analog, lh: 17 });
    return b.svg();
  }

  /** The triangle-generator example solved: input and output over 4 ms, at 500 Hz and at 250 Hz. */
  function triSolvedSvg() {
    const R = 22e3, Cf = 47e-9, Vp = 2;
    const pp = (f) => Vp / (2 * f * R * Cf);
    const b = F(720, 330, 'The square wave and the triangle it produces, over 4 milliseconds. At 500 hertz each ramp lasts 1 millisecond and the triangle is ' + pp(500).toFixed(2) + ' volts peak to peak. At 250 hertz each ramp lasts 2 milliseconds and the triangle doubles to ' + pp(250).toFixed(2) + ' volts peak to peak');
    const C = b.C;
    const x = 92, w = 600;
    const sIn = b.strip(x, 34, w, 76, 'input', { lo: -3, hi: 3, ticks: [[2, '+2 V'], [0, '0'], [-2, '−2 V']] }, { c: C.analog });
    const sOut = b.strip(x, 150, w, 120, 'output', { lo: -2.6, hi: 2.6, ticks: [[2, '+2 V'], [1, '+1 V'], [0, '0'], [-1, '−1 V'], [-2, '−2 V']] }, { c: C.accent });
    const tms = (u) => u * 4; // the strip is 4 ms wide
    b.wave(sIn, (u) => Vp * K.sq(0.25 * tms(u)), { c: C.muted, dash: '5 4', w: 1.8, n: 1200, u1: 0.9995 });
    b.wave(sIn, (u) => Vp * K.sq(0.5 * tms(u)), { c: C.analog, n: 1200, u1: 0.9995 });
    b.wave(sOut, (u) => (pp(250) / 2) * K.tri(0.25 * tms(u) + 0.25), { c: C.muted, dash: '5 4', w: 1.8 });
    b.wave(sOut, (u) => (pp(500) / 2) * K.tri(0.5 * tms(u) + 0.25));
    [0, 1, 2, 3, 4].forEach((t) => b.text(x + (t / 4) * w, 288, t + ' ms', { sz: 12, c: C.muted, a: t === 0 ? 'l' : t === 4 ? 'r' : null }));
    b.text(x + 8, 310, '500 Hz: ' + (pp(500) * 1).toFixed(2) + ' V per ms, ' + pp(500).toFixed(2) + ' V peak to peak', { a: 'l', b: 1, sz: 12.5, c: C.accent });
    b.text(x + 8, 326, '250 Hz (dashed): each ramp lasts twice as long, ' + pp(250).toFixed(2) + ' V peak to peak', { a: 'l', sz: 12.5, c: C.muted });
    void sIn;
    return b.svg();
  }

  /** Drift: the leak resistor across the capacitor, and the output with and without it for a 2 mV offset. */
  function driftSvg() {
    const R = 10e3, Cf = 0.1e-6, Rf = 100e3, Vos = 2e-3;
    const rate = Vos / (R * Cf), tSat = VSAT / rate, vEnd = (Rf / R) * Vos;
    const b = F(760, 300, 'Left: an integrator with a leak resistor Rf across its capacitor. Right: its output with no input signal and a 2 millivolt offset. Without Rf the output drifts at ' + rate + ' volts per second and is stuck at the limit after ' + tSat.toFixed(2) + ' seconds; with Rf = 100 kilohms it stops at ' + vEnd * 1000 + ' millivolts');
    const C = b.C;
    const g = stage(b, 196, 150, 'int', { r: '10 kΩ', c: '0.1 µF', lead: 26 });
    const yR = g.yT - 46;
    b.wire([[g.xn, g.yT], [g.xn, yR]], { c: C.accent });
    b.res(g.xn, yR, g.xo, yR, { c: C.accent });
    b.wire([[g.xo, yR], [g.xo, g.yT]], { c: C.accent });
    b.dot(g.xn, g.yT);
    b.dot(g.xo, g.yT);
    b.named((g.xn + g.xo) / 2, yR - 14, 'R_f', '100 kΩ', { c: C.accent });
    b.lines(26, 236, ['R_f gives the offset a DC gain of only', '−R_f / R = −10, instead of adding it up', 'forever'], { a: 'l', sz: 12.5, c: C.muted, lh: 17 });
    const P = b.plot({ x: 452, y: 34, w: 280, h: 200, x0: 0, x1: 10, y0: -15, y1: 2 });
    P.xticks([0, 2, 4, 6, 8, 10], (v) => (v ? v + ' s' : '0'));
    P.yticks([0, -5, -10, -VSAT], (v) => (v ? '−' + Math.abs(v) + ' V' : '0 V'));
    P.axes();
    b.line(452, P.Y(0), 732, P.Y(0), { c: C.muted, w: 1.2, dash: '4 4' });
    P.curve((t) => Math.max(-VSAT, -rate * t), 0, 10, { c: C.bad, n: 800, w: 2.6 });
    P.curve((t) => -vEnd * (1 - Math.exp(-t / (Rf * Cf))), 0, 10, { c: C.accent, n: 400, w: 2.6 });
    b.lines(P.X(0.4), P.Y(-10), ['no R_f: −' + rate + ' V/s,', 'at the limit after', tSat.toFixed(2) + ' s'], { a: 'l', b: 1, sz: 12.5, c: C.bad, lh: 16 });
    b.text(P.X(10), P.Y(0) - 8, 'with R_f: stops at −' + vEnd * 1000 + ' mV', { a: 'r', b: 1, sz: 12.5, c: C.accent });
    b.text(452, 22, 'V_{out}, input at 0 V, offset 2 mV', { a: 'l', b: 1, sz: 13 });
    b.text(592, 278, 'time', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Bode magnitude of the integrator, ideal and with the leak resistor (R = 10 kΩ, C = 100 nF, Rf = 220 kΩ). */
  function bodeIntSvg() {
    const R = 10e3, Cf = 100e-9, Rf = 220e3;
    const fu = 1 / (TAU * R * Cf), fL = 1 / (TAU * Rf * Cf);
    const b = F(700, 340, 'Gain of an integrator against frequency on logarithmic scales, for R = 10 kilohms and C = 100 nanofarads: a straight line falling 20 decibels per decade through 0 decibels at the unity-gain frequency of ' + Math.round(fu) + ' hertz. With a 220 kilohm leak resistor the gain levels off at ' + db(Rf / R).toFixed(1) + ' decibels below ' + fL.toFixed(1) + ' hertz');
    const C = b.C;
    const P = b.plot({ x: 80, y: 30, w: 560, h: 240, x0: 1, x1: 1e5, y0: -60, y1: 50, log: 1 });
    P.xticks([1, 10, 100, 1000, 1e4, 1e5], hz);
    P.yticks([-60, -40, -20, 0, 20, 40], (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' dB');
    P.axes();
    b.line(P.X(1), P.Y(0), P.X(1e5), P.Y(0), { c: C.muted, w: 1.2, dash: '4 4' });
    P.curve((f) => db(1 / (TAU * f * R * Cf)), 1, 1e5, { c: C.muted, w: 2, dash: '6 4' });
    P.curve((f) => db(Rf / R / Math.sqrt(1 + (f / fL) * (f / fL))), 1, 1e5, { w: 2.6 });
    b.mark(P.X(fu), P.Y(0));
    b.text(P.X(fu) + 10, P.Y(0) - 9, 'f_u = ' + Math.round(fu) + ' Hz: gain 1', { a: 'l', b: 1, sz: 12.5, c: C.accent });
    b.line(P.X(fL), P.Y(-60), P.X(fL), P.Y(db(Rf / R)), { c: C.muted, w: 1, dash: '2 4' });
    b.text(P.X(fL) + 6, P.Y(-52), 'f_L = ' + fL.toFixed(1) + ' Hz', { a: 'l', b: 1, sz: 12.5, c: C.muted });
    b.lines(P.X(1.15), P.Y(12), ['with R_f: flat at', 'R_f / R = 22'], { a: 'l', b: 1, sz: 12.5, c: C.accent, lh: 16 });
    b.text(P.X(2.2), P.Y(44), 'ideal (no R_f)', { a: 'l', sz: 12.5, c: C.muted });
    // one decade, 20 dB
    const f1 = 2000, g1 = db(1 / (TAU * f1 * R * Cf));
    b.wire([[P.X(f1), P.Y(g1)], [P.X(f1 * 10), P.Y(g1)], [P.X(f1 * 10), P.Y(g1 - 20)]], { c: C.muted, w: 1.2 });
    b.text(P.X(f1 * 3.2), P.Y(g1) - 7, 'one decade', { sz: 12.5, c: C.muted });
    b.text(P.X(f1 * 10) + 6, P.Y(g1 - 10) + 4, '−20 dB', { a: 'l', b: 1, sz: 12.5, c: C.muted });
    b.text(360, 316, 'frequency', { sz: 12.5, c: C.muted });
    b.vtext(18, 150, 'gain', { sz: 12.5 });
    return b.svg();
  }

  /** The differentiator with the current its capacitor passes. */
  function diffSvg() {
    const b = F(640, 226, 'Op-amp differentiator: the capacitor C at the input sees the whole input voltage because its other plate is held at 0 volts, so it passes a current C times the rate of change of the input; that current flows through the feedback resistor R and makes the output');
    const C = b.C;
    const g = stage(b, 330, 122, 'diff', { lead: 92 });
    b.flow(g.xt + 46, g.yM, 1, 0);
    b.text(g.xt + 46, g.yM - 12, 'I = C × slope of V_{in}', { b: 1, sz: 12.5, c: C.analog });
    b.flow(g.xn + 30, g.yT, 1, 0);
    b.text(g.xn + 30, g.yT - 11, 'I', { b: 1, sz: 12.5, c: C.analog });
    b.mark(g.xn, g.yM, { r: 5 });
    b.text(g.xn - 6, g.yM + 32, '0 V (virtual ground)', { a: 'r', b: 1, sz: 12.5, c: C.accent });
    b.text(g.xe + 10, 122 + 26, '= −I R', { a: 'l', b: 1, c: C.accent });
    return b.svg();
  }

  /** What a differentiator makes of a ramp, a triangle and a square wave (the spikes computed with a small Rs). */
  function diffWavesSvg() {
    const b = F(740, 280, 'Three inputs to a differentiator and its outputs. A ramp gives a constant negative voltage for as long as it lasts. A triangle wave gives a square wave, negative while the input rises and positive while it falls. A square wave gives a short spike at each edge and nothing in between');
    const C = b.C;
    const cols = [
      ['Ramp → constant', (u) => (u < 0.2 ? 0 : u < 0.7 ? (u - 0.2) * 2 : 1) - 0.5, (u) => (u >= 0.2 && u < 0.7 ? -0.6 : 0)],
      ['Triangle → square', (u) => -0.8 * K.tri(2 * u + 0.25), (u) => -0.6 * K.sq(2 * u)],
      ['Square → spikes', (u) => 0.8 * K.sq(2 * u - 0.25), (u) => {
        let v = 0;
        [0.125, 0.375, 0.625, 0.875].forEach((ue, i) => {
          if (u >= ue) v += (i % 2 ? 1 : -1) * Math.exp(-(u - ue) / 0.012);
        });
        return v;
      }],
    ];
    cols.forEach(([title, fin, fout], i) => {
      const x = 22 + i * 244, w = 208;
      b.text(x + w / 2, 26, title, { b: 1, sz: 13.5 });
      const sIn = b.strip(x, 56, w, 76, 'in', { lo: -1.25, hi: 1.25, ticks: [[0, '', 1]] }, { c: C.analog });
      const sOut = b.strip(x, 172, w, 76, 'out', { lo: -1.25, hi: 1.25, ticks: [[0, '', 1]] }, { c: C.accent });
      b.wave(sIn, fin, { c: C.analog, n: 800 });
      b.wave(sOut, fout, { n: 1600, u1: 0.9995 });
    });
    b.text(370, 270, 'the dashed line in each strip is 0 V; the output is minus R C times the slope of the input', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** The differentiator example as given. */
  function rampGivenSvg() {
    const b = F(640, 214, 'Differentiator with R = 10 kilohms and C = 47 nanofarads; the input is a ramp rising at 2 volts per millisecond, or a triangle wave of plus and minus 1 volt at 500 hertz');
    const g = stage(b, 340, 122, 'diff', { r: '10 kΩ', c: '47 nF', vin: null, out: 'V_{out} = ?', lead: 30 });
    b.lines(g.xt - 12, 122 - 36, ['ramp, 2 V per ms', 'or triangle wave,', '±1 V, 500 Hz'], { a: 'r', b: 1, sz: 13, c: b.C.analog, lh: 17 });
    return b.svg();
  }

  /** The differentiator example solved: both inputs and their outputs. */
  function rampSolvedSvg() {
    const RC = 10e3 * 47e-9; // s
    const v = RC * 2000; // V, for a slope of 2 V/ms
    const b = F(740, 300, 'The differentiator example solved. Left: while the ramp rises at 2 volts per millisecond the output is steady at −' + v.toFixed(2) + ' volts. Right: the 500 hertz triangle rises and falls at the same 2 volts per millisecond, so the output is a square wave between −' + v.toFixed(2) + ' and +' + v.toFixed(2) + ' volts');
    const C = b.C;
    const lab = '−' + v.toFixed(2) + ' V', labP = '+' + v.toFixed(2) + ' V';
    // left: a ramp from 0.5 ms to 2.5 ms in a 3 ms window
    const xa = 70, wa = 270;
    b.text(xa + wa / 2, 24, 'Ramp, 2 V per ms', { b: 1, sz: 13.5 });
    const aIn = b.strip(xa, 54, wa, 84, 'in', { lo: -0.6, hi: 4.6, ticks: [[4, '4 V'], [2, '2 V'], [0, '0']] }, { c: C.analog });
    const aOut = b.strip(xa, 178, wa, 84, 'out', { lo: -1.3, hi: 1.3, ticks: [[0, '0'], [-v, lab]] }, { c: C.accent });
    const ta = (u) => u * 3;
    b.wave(aIn, (u) => K.clamp((ta(u) - 0.5) * 2, 0, 4), { c: C.analog, n: 600 });
    b.wave(aOut, (u) => (ta(u) >= 0.5 && ta(u) < 2.5 ? -v : 0), { n: 1200 });
    [0, 1, 2, 3].forEach((t) => b.text(xa + (t / 3) * wa, 280, t + ' ms', { sz: 12, c: C.muted, a: t === 0 ? 'l' : t === 3 ? 'r' : null }));
    // right: the triangle, two cycles in 4 ms
    const xb = 446, wb = 270;
    b.text(xb + wb / 2, 24, 'Triangle, ±1 V at 500 Hz', { b: 1, sz: 13.5 });
    const bIn = b.strip(xb, 54, wb, 84, 'in', { lo: -1.4, hi: 1.4, ticks: [[1, '+1 V'], [0, '0'], [-1, '−1 V']] }, { c: C.analog });
    const bOut = b.strip(xb, 178, wb, 84, 'out', { lo: -1.3, hi: 1.3, ticks: [[v, labP], [0, '0'], [-v, lab]] }, { c: C.accent });
    b.wave(bIn, (u) => -K.tri(2 * u + 0.25), { c: C.analog });
    b.wave(bOut, (u) => -v * K.sq(2 * u), { n: 1200, u1: 0.9995 });
    [0, 1, 2, 3, 4].forEach((t) => b.text(xb + (t / 4) * wb, 280, t + ' ms', { sz: 12, c: C.muted, a: t === 0 ? 'l' : t === 4 ? 'r' : null }));
    void aIn;
    void bIn;
    return b.svg();
  }

  /** The practical differentiator and its gain against frequency (R = 10 kΩ, C = 10 nF, Rs = 4.7 kΩ). */
  function bodeDiffSvg() {
    const R = 10e3, Cf = 10e-9, Rs = 4.7e3;
    const fu = 1 / (TAU * R * Cf), fH = 1 / (TAU * Rs * Cf);
    const ideal = (f) => TAU * f * R * Cf;
    const real = (f) => ideal(f) / Math.sqrt(1 + (f / fH) * (f / fH));
    const b = F(760, 340, 'Left: a differentiator with a resistor Rs in series with its input capacitor. Right: its gain against frequency for R = 10 kilohms, C = 10 nanofarads and Rs = 4.7 kilohms. The ideal gain rises 20 decibels per decade without limit, so noise at 100 kilohertz gets 100 times the gain of a 1 kilohertz signal; with Rs the gain levels off at R over Rs, ' + db(R / Rs).toFixed(1) + ' decibels, above ' + (fH / 1000).toFixed(1) + ' kilohertz');
    const C = b.C;
    // circuit
    const g = b.stage(204, 150, { inp: 'cap', lenI: 60 });
    const xr = g.xl - 76;
    b.res(xr, g.yM, g.xl, g.yM, { c: C.accent });
    b.line(xr - 14, g.yM, xr, g.yM);
    b.input(xr - 14, g.yM, 'V_{in}', { above: 1 });
    b.named((xr + g.xl) / 2, g.yM - 14, 'R_s', null, { c: C.accent });
    b.text((xr + g.xl) / 2, g.yM + 24, '4.7 kΩ', { sz: 12.5, c: C.accent });
    b.named((g.xl + g.xn) / 2, g.yM - 20, 'C');
    b.text((g.xl + g.xn) / 2, g.yM + 28, '10 nF', { sz: 12.5, c: C.muted });
    b.named((g.xn + g.xo) / 2, g.yT - 14, 'R', '10 kΩ');
    b.outTerm(g, null, 26);
    b.lines(22, 236, ['above f_H = 1 / (2π R_s C) the input', 'looks like R_s, and the gain stops', 'rising at R / R_s'], { a: 'l', sz: 12.5, c: C.muted, lh: 17 });
    // plot
    const P = b.plot({ x: 430, y: 30, w: 290, h: 240, x0: 100, x1: 1e6, y0: -30, y1: 60, log: 1 });
    P.xticks([100, 1000, 1e4, 1e5, 1e6], (f) => (f >= 1e6 ? '1 MHz' : hz(f)));
    P.yticks([-20, 0, 20, 40, 60], (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' dB');
    P.axes();
    b.line(P.X(100), P.Y(0), P.X(1e6), P.Y(0), { c: C.muted, w: 1.2, dash: '4 4' });
    P.curve((f) => db(ideal(f)), 100, 1e6, { c: C.bad, w: 2, dash: '6 4' });
    P.curve((f) => db(real(f)), 100, 1e6, { w: 2.6 });
    b.mark(P.X(1000), P.Y(db(ideal(1000))), { c: C.bad, r: 4 });
    b.mark(P.X(1e5), P.Y(db(ideal(1e5))), { c: C.bad, r: 4 });
    b.lines(P.X(1e5) - 9, P.Y(db(ideal(1e5))) - 20, ['100 kHz noise: +40 dB', 'more than at 1 kHz'], { a: 'r', b: 1, sz: 12.5, c: C.bad, lh: 15 });
    b.text(P.X(1e6), P.Y(db(R / Rs)) - 9, 'with R_s: R / R_s = ' + (R / Rs).toFixed(1), { a: 'r', b: 1, sz: 12.5, c: C.accent });
    b.line(P.X(fH), P.Y(-30), P.X(fH), P.Y(db(real(fH))), { c: C.muted, w: 1, dash: '2 4' });
    b.text(P.X(fH) + 6, P.Y(-24), 'f_H = ' + (fH / 1000).toFixed(1) + ' kHz', { a: 'l', b: 1, sz: 12.5, c: C.muted });
    b.text(P.X(130), P.Y(52), 'ideal: +20 dB per decade', { a: 'l', b: 1, sz: 12.5, c: C.bad });
    b.text(575, 316, 'frequency', { sz: 12.5, c: C.muted });
    void fu;
    return b.svg();
  }

  EL.lesson({
    id: 'integrator-differentiator',
    subcategory: 'op-amps',
    title: 'Integrators and differentiators',
    summary: 'Put a capacitor in the feedback path and the output ramps at a rate set by the input; put it at the input and the output follows the input’s slope.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain how a constant input current $V_{in}/R$ charging the feedback capacitor makes the output ramp at $-V_{in}/(R C)$',
      'Predict the triangle wave an integrator makes from a square wave, and the time it takes to saturate',
      'Explain integrator drift and how a resistor across the capacitor cures it, at the cost of a low-frequency limit',
      'Find the output of a differentiator for ramps and triangle waves, and explain why it amplifies noise',
      'Describe both circuits in the frequency domain: −20 dB/decade and +20 dB/decade',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 19, section 3 (Integrators and differentiators: the ideal and practical integrator, rate of change of the output, the differentiator)' },
      { book: 'terrell', where: 'Chapter 7 (7.6 integrator, 7.7 differentiator); 7.1–7.5 for precision rectifiers and peak detectors' },
      { book: 'scherz', where: 'Chapter 8, Operational Amplifiers (8.4 Negative Feedback: the integrator and the differentiator)' },
    ],
    tags: ['integrator', 'differentiator', 'ramp', 'triangle wave', 'drift', 'op-amp', 'capacitor', 'Bode plot'],
    blocks: [
      { type: 'text', md:
        'Picture a bucket under a faucet. Open the faucet a fixed amount and the water level rises at a steady rate; open it twice as far and it rises twice as fast; close it and the level stays where it is. The level is the **running total** of everything that has flowed in. An [[integrator]] does the same with charge.\n\n' +
        'Take the [inverting amplifier](#lesson-inverting-noninverting) and replace the feedback resistor with a [[capacitor]]. That single change turns an amplifier into a circuit whose output is the running total, the integral, of its input. Swap the resistor and capacitor and you get the opposite operation: a [[differentiator]], whose output follows how *fast* the input is changing.' },

      { type: 'text', md: '## A constant current into a capacitor' },
      { type: 'figure', svg: intSvg(),
        caption: 'The integrator: an inverting amplifier with a capacitor in place of its feedback resistor. The current through $R$ has nowhere to go but onto $C$.' },
      { type: 'steps', title: 'Why the output ramps', items: [
        { title: 'Virtual ground', md: 'The + input is grounded, so the feedback holds the − input at 0 V (as long as the output is not saturated).' },
        { title: 'A fixed current', md: 'A steady $V_{in}$ across $R$ gives a steady current $I = V_{in}/R$, independent of what the output is doing.' },
        { title: 'Into the capacitor', md: 'No current enters the op-amp, so all of $I$ flows onto the capacitor. A constant current charges a capacitor at a constant rate: its voltage changes by $I/C$ volts every second.' },
        { title: 'The output follows', md: 'One plate of $C$ is held at 0 V, so the output is the capacitor voltage, with a minus sign: it ramps at $-I/C = -V_{in}/(R C)$.' },
      ] },
      { type: 'formula', tex: '\\frac{\\Delta V_{out}}{\\Delta t} = -\\frac{V_{in}}{R C}', caption: 'Rate of change of an integrator’s output for a steady input.',
        where: [['\\Delta V_{out}/\\Delta t', 'how fast the output changes, V/s'], ['V_{in}', 'input voltage, V'], ['R', 'input resistor, Ω'], ['C', 'feedback capacitor, F (the product $R C$ is in seconds)']] },
      { type: 'text', md:
        'Compare this with the [RC time constant](#lesson-rc-time-constant). A capacitor charged through a resistor from a fixed voltage slows down as it fills, because its rising voltage leaves less across the resistor. Here the op-amp keeps the resistor’s far end at 0 V whatever the capacitor holds, so the current never falls off and the ramp is a straight line until the output reaches the rail.' },
      { type: 'figure', svg: rcVsIntSvg(),
        caption: 'The same $R$, $C$ and input, drawn from the two formulas. Both start with the slope $V_{in}/(R C)$. The plain RC circuit runs out of drive as the capacitor fills; the integrator keeps the full $V_{in}$ across $R$, so it ramps in a straight line.' },
      { type: 'sim', id: 'integrator-inside', params: { Vin: 1, R: 10000, C: 1e-6, rf: 'none' }, title: 'Inside the integrator',
        caption: 'A steady 1 V input pushes 100 µA into the node. Watch the charge build on $C$ and the output ramp down at 100 V/s (the chart is slowed down so you can follow it). When the output hits the rail, the pink node trace shows the virtual ground giving way. Press **Reset**, then try the leak resistor.' },
      { type: 'example', title: 'How long until it saturates?',
        problem: 'An integrator has $R$ = 47 kΩ and $C$ = 0.22 µF, and its output saturates at ±13.5 V. The output starts at 0 V and a steady +0.5 V is applied. How fast does the output change, and when does it reach the rail?',
        steps: [
          '$R C$ = 47 kΩ × 0.22 µF = 10.34 ms.',
          'Rate: $-V_{in}/(R C)$ = −0.5 V / 10.34 ms = **−48.4 V/s**. The output ramps *down*, because the input is positive and goes to the inverting side.',
          'To fall from 0 V to −13.5 V takes 13.5 V / 48.4 V/s = **0.279 s**.',
          'After that the output stays at −13.5 V until the input reverses or the capacitor is discharged.',
        ],
        answer: '−48.4 V/s; saturates after about 0.28 s.',
        figure: { svg: satGivenSvg(), caption: 'The circuit as given.' },
        solved: { svg: satSolvedSvg(), caption: 'A straight ramp downward at 48.4 V/s. It meets the −13.5 V limit after 0.279 s, and from then on the output no longer tells you anything about the input.' } },
      { type: 'check', question: { type: 'numeric',
        q: 'An integrator has $R$ = 10 kΩ and $C$ = 1 µF. A steady input of −2 V is applied. At what rate does the output change? (Give the sign; V/s.)',
        answer: 200, unit: 'V/s', tolerance: 0.02, calc: '-(-2)/(10e3*1e-6)',
        explain: '$\\Delta V_{out}/\\Delta t = -V_{in}/(R C)$ = −(−2 V)/(10 ms) = **+200 V/s**: a negative input makes the output ramp up.' } },

      { type: 'text', md:
        '## Square in, triangle out\n\n' +
        'Feed the integrator a square wave of peak $V_p$. For half of each period the input is $+V_p$ and the output ramps down at $V_p/(R C)$; for the other half it ramps up at the same rate. Straight lines down, then up: a **triangle wave**. Each ramp lasts half a period, $T/2 = 1/(2f)$, so the peak-to-peak output is the rate times that time.' },
      { type: 'figure', svg: sqTriSvg(),
        caption: 'Each flat half of the square wave makes one straight ramp. The output turns around at every edge of the input, and its height is the ramp rate multiplied by half a period.' },
      { type: 'formula', tex: 'V_{out(p-p)} = \\frac{V_p}{R C} \\cdot \\frac{T}{2} = \\frac{V_p}{2 f R C}', caption: 'Peak-to-peak triangle from a square wave of peak $V_p$ (no DC offset, no saturation).',
        where: [['V_p', 'peak of the square wave (it swings from $+V_p$ to $-V_p$), V'], ['f', 'frequency, Hz'], ['T', 'period, s']] },
      { type: 'example', title: 'Designing a triangle generator',
        problem: 'A ±2 V square wave at 500 Hz drives an integrator with $R$ = 22 kΩ and $C$ = 47 nF. Find the ramp rate and the peak-to-peak output. What happens if the frequency is halved?',
        steps: [
          '$R C$ = 22 kΩ × 47 nF = 1.034 ms; rate = 2 V / 1.034 ms = **1934 V/s** (1.93 V per millisecond).',
          'Each ramp lasts $T/2$ = 1 ms, so $V_{out(p-p)}$ = 1934 V/s × 1 ms = **1.93 V**.',
          'At 250 Hz each ramp lasts twice as long, so the output doubles to 3.87 V p-p. The integrator’s output is inversely proportional to frequency.',
        ],
        answer: '1934 V/s; 1.93 V peak-to-peak (3.87 V at 250 Hz).',
        figure: { svg: triGivenSvg(), caption: 'The circuit as given.' },
        solved: { svg: triSolvedSvg(), caption: 'At 500 Hz the output moves 1.93 V in each 1 ms ramp. Halve the frequency (dashed) and each ramp runs for 2 ms at the same rate, so the triangle is twice as tall.' } },
      { type: 'sim', id: 'integrator-differentiator-scope', params: { mode: 'int', wave: 'square', amp: 1, f: 1000, R: 10000, C: 1e-7, rf: 'none', offset: 0 }, title: 'Integrator on the scope',
        caption: 'A 1 V square wave at 1 kHz with $R C$ = 1 ms gives a 0.5 V p-p triangle. Compare the measured ramp rate with the formula. Try the triangle and sine inputs too, and change the frequency.' },

      { type: 'text', md:
        '## Drift, and the leak resistor\n\n' +
        'An integrator adds up *everything*, including what you do not want. Real op-amps have a small [[input offset voltage]], a few millivolts, which acts like a tiny DC input that never goes away. With $R C$ = 1 ms, a 2 mV offset makes the output drift at 2 V/s: within seven seconds it is stuck at the rail, even with no signal at all. A DC offset riding on the signal does the same.\n\n' +
        'The usual cure is a large resistor $R_f$ across the capacitor. At DC the capacitor is an open circuit, so the circuit becomes an inverting amplifier with gain $-R_f/R$: the offset is multiplied by a modest number instead of being added up forever. At higher frequencies the capacitor’s reactance is much smaller than $R_f$ and the circuit integrates as before.' },
      { type: 'figure', svg: driftSvg(),
        caption: 'Left: the leak resistor $R_f$ across the capacitor. Right: the output with the input grounded and a 2 mV offset, for $R$ = 10 kΩ and $C$ = 0.1 µF. Without $R_f$ the offset is added up until the output is stuck at the limit; with $R_f$ = 100 kΩ it settles at only −20 mV.' },
      { type: 'formula', tex: 'f_L = \\frac{1}{2 \\pi R_f C} \\quad A_{DC} = -\\frac{R_f}{R}', caption: 'Integrator with a leak resistor: it integrates well above $f_L$ and is an inverting amplifier of gain $R_f/R$ well below it.',
        where: [['f_L', 'lower corner frequency, Hz'], ['R_f', 'resistor across the capacitor, Ω'], ['A_{DC}', 'gain at DC (and at very low frequencies)']] },
      { type: 'text', md:
        'Choose $R_f$ so that $f_L$ is at least ten times below the lowest frequency you need to integrate. A common starting point is $R_f$ about ten times $R$, then check $f_L$. For single timing runs, such as the ramp in a [dual-slope converter](#lesson-adc), a switch across the capacitor resets it before each measurement instead.' },
      { type: 'callout', kind: 'tip', title: 'Try the drift on the bench', md:
        'In the scope bench above, set the frequency to 100 Hz and CH2 to *5 V/div fixed*, then add +0.05 V of offset. The triangle walks off the screen and flattens at the rail. Now choose $R_f$ = 100 kΩ: it settles back, shifted by only $-(R_f/R)$ × 0.05 V = −0.5 V.' },
      { type: 'text', md:
        '## In the frequency domain\n\n' +
        'For a sine wave the capacitor has reactance $X_C = 1/(2\\pi f C)$, so the integrator is an inverting amplifier with gain $X_C/R$. That gain halves every time the frequency doubles: on a [[Bode plot]] it is a straight line falling at **20 dB per decade**, the same slope as a first-order [[low-pass filter]], but without the flat part. The gain is exactly 1 at the **unity-gain frequency** $f_u$.' },
      { type: 'formula', tex: '|A_v| = \\frac{1}{2 \\pi f R C} \\quad f_u = \\frac{1}{2 \\pi R C}', caption: 'Gain of an ideal integrator for a sine wave, and the frequency where it equals 1.',
        where: [['|A_v|', 'size of the voltage gain'], ['f_u', 'unity-gain frequency of the integrator, Hz']] },
      { type: 'figure', svg: bodeIntSvg(),
        caption: 'The integrator’s gain for $R$ = 10 kΩ and $C$ = 100 nF. Dashed: the ideal circuit, a straight line through 0 dB at $f_u$ = 159 Hz. Solid: with a 220 kΩ leak resistor the gain stops rising below $f_L$ = 7.2 Hz, so a DC offset is multiplied by 22 instead of by an unlimited amount.' },

      { type: 'text', md:
        '## The differentiator\n\n' +
        'Now swap the parts: the capacitor at the input, the resistor in the feedback. The current into a capacitor depends on how fast the voltage across it changes, $I = C \\cdot \\Delta V/\\Delta t$. The − input is held at 0 V, so the capacitor sees the whole input: the current is $C$ times the input’s rate of change. That current flows through $R$ and makes the output.' },
      { type: 'figure', svg: diffSvg(),
        caption: 'The differentiator: the same two parts, swapped. A steady input passes no current through the capacitor, so only a *changing* input reaches the output.' },
      { type: 'formula', tex: 'V_{out} = -R C \\cdot \\frac{\\Delta V_{in}}{\\Delta t}', caption: 'Output of a differentiator: proportional to the slope of the input.',
        where: [['\\Delta V_{in}/\\Delta t', 'rate of change of the input, V/s'], ['R C', 'time constant, s']] },
      { type: 'text', md:
        'A **ramp** has a constant slope, so the output is a constant voltage. A **triangle** wave is two slopes, up and down, so the output is a square wave. A **square** wave is flat (zero output) except at its edges, where the slope is enormous: the output is a spike at every edge. A steady input gives no output at all.' },
      { type: 'figure', svg: diffWavesSvg(),
        caption: 'Three inputs and what the differentiator makes of them. The output shows the slope of the input, upside down: negative while the input rises, positive while it falls, zero while it is flat.' },
      { type: 'example', title: 'A ramp into a differentiator',
        problem: 'A differentiator has $R$ = 10 kΩ and $C$ = 47 nF. Its input is a ramp rising at 2 V per millisecond. What is the output? What if the input is a ±1 V triangle wave at 500 Hz?',
        steps: [
          '$R C$ = 10 kΩ × 47 nF = 0.47 ms; the slope is 2 V/ms = 2000 V/s.',
          '$V_{out}$ = −0.47 ms × 2000 V/s = **−0.94 V**, steady for as long as the ramp lasts.',
          'The triangle rises 2 V in half a period (1 ms): slope +2000 V/s, then −2000 V/s. The output is a square wave between **−0.94 V and +0.94 V**.',
        ],
        answer: '−0.94 V during the ramp; a ±0.94 V square wave for the triangle.',
        figure: { svg: rampGivenSvg(), caption: 'The circuit as given, with its two inputs.' },
        solved: { svg: rampSolvedSvg(), caption: 'Both inputs change at 2 V per millisecond, so both give 0.94 V. The ramp gives it once, for as long as it lasts; the triangle gives it with alternating sign.' } },
      { type: 'sim', id: 'integrator-differentiator-scope', params: { mode: 'diff', wave: 'triangle', amp: 1, f: 1000, R: 10000, C: 1e-8, rs: 'none', noise: false }, title: 'Differentiator on the scope',
        caption: 'A triangle in, a square out: with $R C$ = 0.1 ms and a slope of ±4 V/ms the levels are ∓0.4 V. Switch to a square input to see the spikes, then add noise and compare *Series resistor* None with 4.7 kΩ.' },
      { type: 'text', md:
        '### Why differentiators are noisy\n\n' +
        'A differentiator’s gain is $2\\pi f R C$: it **rises** 20 dB per decade, the mirror image of the integrator. Noise is usually fast, so it is amplified far more than the signal. Noise at a hundred times the signal frequency gets a hundred times more gain than the signal does, so a few millivolts of it can swamp the output.\n\n' +
        'The fix is a resistor $R_s$ in series with the input capacitor. At low frequencies $C$ dominates and the circuit differentiates; above $f_H = 1/(2\\pi R_s C)$ the input looks like $R_s$ and the gain levels off at $R/R_s$. A small capacitor across $R$ does a similar job. Choose $f_H$ a few times above the highest signal frequency.' },
      { type: 'figure', svg: bodeDiffSvg(),
        caption: 'Left: the practical differentiator with $R_s$ in series with $C$. Right: its gain for the values of the scope bench above. The ideal gain (dashed) keeps climbing, so 100 kHz noise gets 100 times the gain of a 1 kHz signal. With $R_s$ = 4.7 kΩ the gain levels off at $R/R_s$ ≈ 2.1 above $f_H$ = 3.4 kHz.' },
      { type: 'check', question: { type: 'mcq',
        q: 'A differentiator works well on a clean triangle wave, but its output is buried in fuzz when the input carries a little high-frequency noise. What is the usual fix?',
        choices: ['Add a resistor in series with the input capacitor', 'Remove the feedback resistor', 'Raise the supply voltage', 'Make $R C$ larger'], answer: 0,
        explain: 'The series resistor caps the gain at $R/R_s$ above $f_H = 1/(2\\pi R_s C)$, so fast noise is no longer amplified more and more. A larger $R C$ would raise the gain for the noise as well as the signal.' } },

      { type: 'compare', items: [
        { title: 'Integrator', md: '* Capacitor in the feedback path\n* Output: running total of the input, rate $-V_{in}/(R C)$\n* Square → triangle; DC → ramp\n* Gain falls 20 dB/decade: smooths noise\n* Problem: drift into saturation; cure: $R_f$ across $C$ or a reset switch' },
        { title: 'Differentiator', md: '* Capacitor at the input\n* Output: $-R C$ × slope of the input\n* Triangle → square; square → spikes\n* Gain rises 20 dB/decade: amplifies noise\n* Problem: noise and instability; cure: $R_s$ in series with $C$' },
      ] },
      { type: 'callout', kind: 'tip', title: 'Choosing the capacitor', md:
        'For an integrator use a film capacitor (polyester or polypropylene). Its leakage is tiny, so it holds charge like the ideal one in the formula. An electrolytic leaks, drifts with temperature, and must not see a reverse voltage, which an integrator’s output delivers every other half-cycle.' },
      { type: 'reveal', title: 'Diodes inside the loop: precision rectifiers and peak detectors', md:
        'The same trick of hiding a component inside the feedback loop works with diodes. An ordinary diode needs about 0.6 V before it conducts, so it cannot rectify a 0.2 V signal. Put it between the op-amp output and the feedback point and the op-amp’s huge gain drives its own output up by whatever the diode needs: the result behaves like a perfect diode that conducts at the first millivolt, a [[precision rectifier]].\n\n' +
        'Follow that diode with a capacitor and a follower and the capacitor charges to the highest voltage the input has reached and stays there: a [[peak detector]]. It is a cousin of the integrator: the op-amp delivers whatever current the capacitor needs, but only in one direction.' },

      { type: 'sim', id: 'analog-builder', params: { preset: 'integrator', height: 400 }, title: 'Build it: an integrator with a leak resistor',
        caption: 'The builder’s integrator uses the values of the scope bench above: a 1 V square wave at 1 kHz, R1 = 10 kΩ and C1 = 100 nF, so the triangle is again about 0.5 V peak to peak. Across the capacitor sits a leak resistor R2 = 220 kΩ ($f_L$ ≈ 7 Hz, DC gain −22). The triangle starts off-center and R2 slowly pulls it back around 0 V. Click V1 and halve the frequency to 500 Hz: each ramp lasts twice as long and the output doubles to about 1 V peak to peak. Then change C1 to 220 nF: the ramps are slower and the triangle shrinks to less than half. The *Bode plot* tab shows the gain flat at low frequencies, then falling 20 dB per decade above $f_L$.' },

      { type: 'keypoints', items: [
        'Integrator: $R$ in, $C$ in the feedback. The virtual ground makes the input current $V_{in}/R$ constant; it all charges $C$.',
        'The output ramps at $-V_{in}/(R C)$ volts per second until it saturates.',
        'Square in → triangle out, $V_{out(p-p)} = V_p/(2 f R C)$; the output halves when the frequency doubles (−20 dB/decade).',
        'Offsets make an integrator drift into saturation. A resistor $R_f$ across $C$ stops it, but below $f_L = 1/(2\\pi R_f C)$ the circuit no longer integrates.',
        'Differentiator: $C$ in, $R$ in the feedback; $V_{out} = -R C \\cdot \\Delta V_{in}/\\Delta t$. Ramp → constant, triangle → square, square → spikes.',
        'Its gain rises 20 dB/decade, so it amplifies noise; a series resistor $R_s$ limits the high-frequency gain to $R/R_s$.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'An integrator has $R$ = 22 kΩ and $C$ = 0.1 µF. A steady +1 V is applied. At what rate does the output change? (Give the sign; V/s.)',
        answer: -454.5, unit: 'V/s', tolerance: 0.02,
        calc: [{ expr: '22e3*0.1e-6', label: 'RC' }, { expr: '-1/Ans', label: 'Rate = −Vin/RC' }],
        explain: '$R C$ = 2.2 ms, so the rate is −1 V / 2.2 ms = **−455 V/s**: the output ramps down.' },
      { type: 'mcq', q: 'A square wave drives an op-amp integrator that is not saturating. What does the output look like?',
        choices: ['A square wave, inverted', 'A triangle wave', 'Spikes at each edge', 'A steady DC level'], answer: 1,
        explain: 'Each half of the square is a constant input, which produces a straight ramp. Alternating ramps down and up make a triangle wave.' },
      { type: 'tf', q: 'Without a resistor across the capacitor, even a tiny DC offset at an integrator’s input will eventually drive the output into saturation.',
        answer: true, explain: 'The integrator adds the offset up over time. With $R C$ = 1 ms, 2 mV of offset makes the output move 2 V every second.' },
      { type: 'numeric', q: 'A differentiator has $R C$ = 1 ms. Its input rises steadily at 0.5 V per millisecond. What is the output voltage? (Give the sign.)',
        answer: -0.5, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '0.5/1e-3', label: 'Input slope, V/s' }, { expr: '-1e-3*Ans', label: 'Vout = −RC × slope' }],
        explain: '$V_{out} = -R C \\cdot \\Delta V_{in}/\\Delta t$ = −1 ms × 500 V/s = **−0.5 V**.' },
      { type: 'multi', q: 'Which changes make an integrator’s output ramp *faster* for the same input voltage? (Select all that apply.)',
        choices: ['A smaller input resistor $R$', 'A smaller capacitor $C$', 'A larger input resistor $R$', 'A larger capacitor $C$'], answer: [0, 1],
        explain: 'The rate is $V_{in}/(R C)$: a smaller $R$ gives more current, and a smaller $C$ changes voltage faster for the same current.' },
      { type: 'match', q: 'Match each input and circuit with the output.',
        pairs: [['Square wave into an integrator', 'Triangle wave'], ['Triangle wave into a differentiator', 'Square wave'], ['Steady DC into an integrator', 'Ramp'], ['Square wave into a differentiator', 'Spikes at the edges']],
        explain: 'An integrator turns levels into slopes; a differentiator turns slopes into levels.' },
      { type: 'numeric', q: 'What is the unity-gain frequency of an integrator with $R$ = 10 kΩ and $C$ = 15 nF?',
        answer: 1061, unit: 'Hz', tolerance: 0.02, calc: '1/(2*pi*10e3*15e-9)',
        explain: '$f_u = 1/(2\\pi R C)$ = 1/(2π × 10 kΩ × 15 nF) = **1.06 kHz**. Below it the gain is more than 1; above it, less.' },
      { type: 'order', q: 'Put the integrator’s operation in order, for a steady positive input.',
        items: ['The feedback holds the − input at 0 V', 'A constant current $V_{in}/R$ flows through $R$', 'All of it flows onto the capacitor', 'The capacitor voltage rises at $I/C$', 'The output ramps down at the same rate'],
        explain: 'Virtual ground, Ohm’s law, no current into the op-amp, the capacitor equation, and the minus sign from the inverting connection.' },
      { type: 'text', q: 'What is the name of an op-amp circuit whose output is proportional to the rate of change of its input?',
        answer: ['differentiator', 'differentiating amplifier', 'op-amp differentiator', 'a differentiator'],
        explain: 'A **differentiator**: capacitor at the input, resistor in the feedback.' },
      { type: 'gen', exercise: 'integrator-ramp-time' },
    ],
  });
})();
