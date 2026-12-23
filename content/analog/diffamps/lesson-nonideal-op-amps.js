/* Lesson: Non-ideal op-amp behavior (Stage 3, operational amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const K = EL.diffKit;
  const gl = K.gl;

  /* -------------------------------------------------------------- figures */
  const fig = K.fig;
  const C = EL.dcFigs.C;
  const GP = K.OPAMPS.gp;
  const dB = (x) => 20 * Math.log10(x);
  const hz = (f) => (f >= 1e6 ? f / 1e6 + ' M' : f >= 1e3 ? f / 1e3 + ' k' : String(f));

  /** A real op-amp drawn as an ideal one plus its DC error sources and limits. */
  function modelFig() {
    const b = fig(700, 300, 'A real op-amp modeled as an ideal op-amp with a small offset voltage source in series with the non-inverting input and two bias currents flowing into the inputs; its open-loop gain is finite and falls with frequency, and its output has slew-rate, swing and current limits.');
    b.box(150, 26, 330, 248, { c: C.muted, dash: '6 5', w: 1.5 });
    b.text(164, 48, 'a real op-amp', { a: 'l', b: 1, sz: 13, c: C.muted });
    const A = b.opamp(310, 150, { h: 116, label: 'ideal' });
    // − input
    b.line(70, A.inv[1], 310, A.inv[1]);
    b.term(70, A.inv[1], { c: C.analog });
    b.text(58, A.inv[1] + 5, 'V_−', { a: 'r', b: 1, c: C.analog });
    b.flow(262, A.inv[1], 1, 0, C.accent);
    b.text(262, A.inv[1] - 13, 'I_{B−}', { b: 1, c: C.accent });
    // + input: V_os in series
    b.line(70, A.non[1], 196, A.non[1]);
    b.term(70, A.non[1], { c: C.analog });
    b.text(58, A.non[1] + 5, 'V_+', { a: 'r', b: 1, c: C.analog });
    b.bat(196, A.non[1], 236, A.non[1], { c: C.warn });
    b.line(236, A.non[1], 310, A.non[1]);
    b.text(216, A.non[1] + 36, 'V_{os}', { b: 1, c: C.warn });
    b.flow(276, A.non[1], 1, 0, C.accent);
    b.text(276, A.non[1] + 24, 'I_{B+}', { b: 1, c: C.accent });
    // output and the limits
    b.line(A.out[0], 150, 560, 150, { c: C.accent });
    b.term(560, 150, { c: C.accent });
    b.text(572, 155, 'out', { a: 'l', b: 1, c: C.accent });
    b.lines(384, 62, ['gain A_{OL}: large but finite,', 'and it falls with frequency'], { sz: 12.5, c: C.muted, lh: 16 });
    b.lines(500, 190, ['the output is limited in', 'speed (slew rate),', 'swing (the rails) and', 'current'], { a: 'l', sz: 12.5, c: C.muted, lh: 16 });
    b.lines(318, 244, ['a small battery in series with one input,', 'and a tiny current into each input'], { sz: 12.5, c: C.muted, lh: 16 });
    return b.svg();
  }

  /** The gain an input error sees is the same in both amplifiers. */
  function noiseGainFig() {
    const b = fig(740, 300, 'Two panels. Left: an inverting amplifier, signal into R i, signal gain minus R f over R i. Right: a non-inverting amplifier, signal into the plus input, signal gain 1 plus R f over R i. In both, an error voltage e sits in series with the plus input, and for it both circuits are the same non-inverting amplifier with gain 1 plus R f over R i.');
    const panel = (x, title, inverting) => {
      b.panel(x, 10, 356, 280, title);
      const g = b.stage(x + 190, 150, { h: 84, ri: 'R_i', rf: 'R_f' });
      b.outTerm(g, null, 30);
      // the error source in series with the + input
      const xe = x + 112;
      b.line(x + 190, g.yP, xe + 34, g.yP);
      b.bat(xe, g.yP, xe + 34, g.yP, { c: C.warn, plus: false });
      b.text(xe + 17, g.yP + 30, 'error e', { b: 1, sz: 13, c: C.warn });
      if (inverting) {
        b.term(g.xl, g.yM, { c: C.analog });
        b.text(g.xl, g.yM - 12, 'V_{in}', { b: 1, c: C.analog });
        b.line(xe, g.yP, xe - 22, g.yP);
        b.drop(xe - 22, g.yP, 14);
      } else {
        b.drop(g.xl, g.yM, 0);
        b.line(xe, g.yP, xe - 44, g.yP, { c: C.analog });
        b.term(xe - 44, g.yP, { c: C.analog });
        b.text(xe - 44, g.yP + 22, 'V_{in}', { b: 1, c: C.analog });
      }
      b.text(x + 22, 252, 'signal gain: ' + (inverting ? '−R_f / R_i' : '1 + R_f / R_i'), { a: 'l', sz: 13, c: C.analog });
      b.text(x + 22, 273, 'gain for the error e: 1 + R_f / R_i', { a: 'l', b: 1, sz: 13, c: C.warn });
    };
    panel(10, 'Inverting amplifier', true);
    panel(374, 'Non-inverting amplifier', false);
    return b.svg();
  }

  /** Where the bias currents flow with the input grounded, without and with the compensation resistor. */
  function biasFig() {
    const b = fig(740, 346, 'Two panels of an inverting amplifier with its input grounded. Left, no compensation: the bias current of the inverting input can only come from the output through R f, so the output sits at I B minus times R f. Right: a resistor equal to R i in parallel with R f in series with the non-inverting input; its bias current drops a voltage that cancels the first error, leaving only the offset current times R f.');
    const panel = (x, title, comp) => {
      b.panel(x, 10, 356, 326, title);
      const g = b.stage(x + 190, 150, { h: 84, ri: 'R_i', rf: 'R_f' });
      b.outTerm(g, null, 30);
      b.line(g.xl, g.yM, g.xl - 18, g.yM);
      b.drop(g.xl - 18, g.yM, 0);
      // I_B− comes from the output through R_f and goes into the − input
      b.flow(g.xo - 22, g.yT, -1, 0, C.accent);
      b.flow(g.xn, g.yM - 36, 0, 1, C.accent);
      b.flow(g.xn + 17, g.yM, 1, 0, C.accent);
      b.text(g.xn + 10, g.yM - 32, 'I_{B−}', { a: 'l', b: 1, sz: 13, c: C.accent });
      b.lines((g.xl + g.xn) / 2 + 6, g.yM + 26, ['0 V across it:', 'no current'], { sz: 12.5, c: C.muted, lh: 15 });
      const xw = x + 166;
      b.line(x + 190, g.yP, xw, g.yP);
      if (comp) {
        b.res(xw, g.yP, xw, 264, { len: 44 });
        b.gnd(xw, 264);
        b.flow(xw, g.yP + 13, 0, -1, C.accent);
        b.text(xw - 11, g.yP + 18, 'I_{B+}', { a: 'r', b: 1, sz: 13, c: C.accent });
        b.lines(xw + 18, 222, ['R_{comp}', '= R_i ∥ R_f'], { a: 'l', b: 1, sz: 13, c: C.good, lh: 17 });
        b.text(x + 22, 320, 'V_{out} = (I_{B−} − I_{B+}) R_f = I_{OS} R_f', { a: 'l', b: 1, sz: 13.5, c: C.good });
      } else {
        b.drop(xw, g.yP, 14);
        b.text(x + 22, 320, 'V_{out} = I_{B−} R_f', { a: 'l', b: 1, sz: 13.5, c: C.bad });
      }
    };
    panel(10, 'No compensation', false);
    panel(374, 'With a compensation resistor', true);
    return b.svg();
  }

  /** Worked example "Adding up the DC errors": the amplifier as given. */
  function dcErrFig() {
    const b = fig(560, 250, 'An inverting amplifier with a 10 kilohm input resistor and a 1 megohm feedback resistor; its input is connected to ground. The op-amp has an offset voltage of 1 millivolt, a bias current of 80 nanoamps and an offset current of 20 nanoamps.');
    const g = b.stage(260, 132, { h: 90, ri: 'R_i', riv: '10 kΩ', rf: 'R_f', rfv: '1 MΩ' });
    b.outTerm(g, 'V_{out} = ?');
    b.drop(g.xl, g.yM, 0);
    b.text(g.xl, g.yM + 40, 'input grounded', { sz: 12.5, c: C.muted });
    b.wire([[260, g.yP], [236, g.yP]]);
    b.drop(236, g.yP, 14);
    b.lines(300, 214, ['op-amp: V_{os} = 1 mV, I_B = 80 nA, I_{OS} = 20 nA'], { sz: 13, c: C.muted });
    return b.svg();
  }
  /** The same example solved: the error budget as stacked bars, drawn to scale. */
  function dcErrSolved() {
    const b = fig(700, 232, 'Two stacked bars on a scale from 0 to 200 millivolts. Without a compensation resistor: 101 millivolts from the offset voltage plus 80 millivolts from the bias current, 181 millivolts in all. With a 10 kilohm compensation resistor: 101 millivolts plus 20 millivolts from the offset current, 121 millivolts in all.');
    const Gn = 1 + 1e6 / 1e4, vos = 1e-3 * Gn * 1e3, ib = 80e-9 * 1e6 * 1e3, ios = 20e-9 * 1e6 * 1e3; // mV
    const x0 = 196, x1 = 660, X = (mv) => x0 + (mv / 200) * (x1 - x0);
    for (let v = 0; v <= 200; v += 50) {
      b.line(X(v), 34, X(v), 178, { c: C.grid, w: 1 });
      b.text(X(v), 197, v + ' mV', { sz: 12, c: C.muted });
    }
    b.line(x0, 34, x0, 178, { c: C.ink, w: 1.6 });
    b.text(x1, 220, 'worst-case output error', { a: 'r', sz: 12.5, c: C.muted });
    const bar = (y, l1, l2, second, col, name, total) => {
      b.lines(x0 - 12, y + 16, [l1, l2], { a: 'r', sz: 13, lh: 16 });
      b.rect(X(0), y, X(vos) - X(0), 40, { c: 'none', fill: C.warn, fop: 0.85 });
      b.rect(X(vos), y, X(vos + second) - X(vos), 40, { c: 'none', fill: col, fop: 0.85 });
      b.text((X(0) + X(vos)) / 2, y - 7, 'V_{os} × G_n = ' + vos.toFixed(0) + ' mV', { b: 1, sz: 12.5, c: C.warn });
      b.text(X(vos) + 4, y - 7, name + ' = ' + second.toFixed(0) + ' mV', { a: 'l', b: 1, sz: 12.5, c: col });
      b.text(X(vos + second) + 10, y + 25, total + ' mV', { a: 'l', b: 1, sz: 14 });
    };
    bar(52, 'no R_{comp}', '', ib, C.accent, 'I_B R_f', (vos + ib).toFixed(0));
    bar(124, 'with R_{comp}', '= 10 kΩ', ios, C.good, 'I_{OS} R_f', (vos + ios).toFixed(0));
    return b.svg();
  }

  /** Nulling removes the offset at one temperature; drift brings it back (general-purpose and precision types). */
  function driftFig() {
    const b = fig(680, 300, 'Plot of the size of the input offset voltage against temperature from 0 to 70 degrees Celsius. A general-purpose op-amp, not nulled, has about 1 millivolt, changing by 10 microvolts per degree. Nulled at 25 degrees it is zero there, but 0.45 millivolts have come back at 70 degrees. A precision op-amp stays below 0.04 millivolts everywhere without any trimming.');
    const P = b.plot({ x: 84, y: 30, w: 560, h: 210, x0: 0, x1: 70, y0: 0, y1: 1.6 });
    P.xticks([0, 10, 20, 25, 30, 40, 50, 60, 70], (v) => v + (v === 70 ? ' °C' : ''));
    P.yticks([0, 0.4, 0.8, 1.2, 1.6], (v) => (v ? v.toFixed(1) + ' mV' : '0'));
    P.axes();
    const gp = K.OPAMPS.gp, pr = K.OPAMPS.prec;
    const raw = (T) => (gp.Vos + gp.drift * (T - 25)) * 1e3;
    const nulled = (T) => Math.abs(gp.drift * (T - 25)) * 1e3;
    const prec = (T) => (pr.Vos + pr.drift * Math.abs(T - 25)) * 1e3;
    P.curve(raw, 0, 70, { c: C.warn, w: 2.6 });
    P.curve(nulled, 0, 70, { c: C.accent, w: 2.6 });
    P.curve(prec, 0, 70, { c: C.good, w: 2.6 });
    b.line(P.X(25), 30, P.X(25), 240, { c: C.muted, w: 1.2, dash: '5 4' });
    b.ring(P.X(25), P.Y(0), { c: C.accent });
    b.mark(P.X(70), P.Y(nulled(70)), { c: C.accent });
    b.text(P.X(25) + 8, P.Y(0.84), 'nulled here', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(69.5), P.Y(1.5), 'general-purpose, not nulled: 1 mV at 25 °C, drift 10 µV/°C', { a: 'r', b: 1, sz: 12.5, c: C.warn });
    b.text(P.X(66), P.Y(0.56), 'nulled at 25 °C: ' + nulled(70).toFixed(2) + ' mV is back at 70 °C', { a: 'r', b: 1, sz: 12.5, c: C.accent });
    b.text(P.X(69.5), P.Y(0.085), 'precision type, never trimmed', { a: 'r', b: 1, sz: 12.5, c: C.good });
    b.vtext(22, 135, 'size of the input offset');
    b.text(644, 284, 'temperature', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Bode plot: open-loop gain with three closed-loop gains (GBW = 1 MHz, A_OL = 200 000). */
  function bodeFig() {
    const b = fig(720, 400, 'Bode plot of an op-amp with a gain-bandwidth product of 1 megahertz. The open-loop gain is about 106 decibels up to 5 hertz, then falls at 20 decibels per decade to 0 decibels at 1 megahertz. Closed-loop gains of 100, 10 and 1 are flat until they meet the open-loop line: their minus 3 decibel points are at 10 kilohertz, 100 kilohertz and 1 megahertz.');
    const P = b.plot({ x: 78, y: 30, w: 610, h: 300, x0: 1, x1: 1e7, y0: -20, y1: 120, log: true });
    P.xticks([1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e7], hz);
    P.yticks([-20, 0, 20, 40, 60, 80, 100, 120], (v) => (v < 0 ? '−' + -v : v) + ' dB');
    P.axes();
    b.line(78, P.Y(0), 688, P.Y(0), { c: C.muted, w: 1.2 });
    const GBW = GP.GBW, AOL = GP.Aol, fp = GBW / AOL;
    const ol = (f) => dB(AOL / Math.sqrt(1 + (f / fp) * (f / fp)));
    P.curve(ol, 1, 1e7, { c: C.muted, w: 2.6 });
    [[100, '10 kHz'], [10, '100 kHz'], [1, '1 MHz']].forEach(([G, lab]) => {
      const fc = GBW / G + fp; // exact corner of the single-pole loop
      const cl = (f) => dB((AOL / (1 + AOL / G)) / Math.sqrt(1 + (f / fc) * (f / fc)));
      P.curve(cl, 1, 1e7, { c: C.accent, w: 2.6 });
      b.line(P.X(fc), P.Y(cl(fc)), P.X(fc), 330, { c: C.warn, w: 1.4, dash: '5 4' });
      b.mark(P.X(fc), P.Y(cl(fc)), { c: C.warn });
      b.text(P.X(1.6), P.Y(dB(G)) - 8, 'closed-loop gain ' + G + (G > 1 ? ' (' + dB(G) + ' dB)' : ' (0 dB)'), { a: 'l', b: 1, sz: 12.5, c: C.accent, halo: 1 });
      b.text(P.X(fc) + 9, P.Y(dB(G)) - 9, 'f_c = ' + lab, { a: 'l', b: 1, sz: 12.5, c: C.warn, halo: 1 });
    });
    b.text(P.X(12), P.Y(112), 'open-loop gain A_{OL} = 200,000 (106 dB)', { a: 'l', b: 1, sz: 12.5, c: C.muted, halo: 1 });
    b.ring(P.X(1e3), P.Y(ol(1e3)), { c: C.muted });
    b.lines(P.X(1e3) + 10, P.Y(ol(1e3)) - 22, ['on the slope, gain × frequency = GBW:', '1000 × 1 kHz = 1 MHz'], { a: 'l', sz: 12.5, c: C.muted, lh: 16, halo: 1 });
    b.text(P.X(2.2), P.Y(72), '−20 dB per decade', { a: 'l', sz: 12.5, c: C.muted, halo: 1 });
    b.text(688, 372, 'frequency (Hz)', { a: 'r', sz: 12.5, c: C.muted });
    b.text(78, 20, 'gain', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Worked example "Gain against bandwidth" solved: one stage of 100 against two stages of 10 (GBW = 1 MHz). */
  function twoStageFig() {
    const b = fig(700, 340, 'Gain in decibels against frequency from 1 kilohertz to 1 megahertz. One stage with a gain of 100 is 3 decibels down at 10 kilohertz and 7 decibels down at 20 kilohertz. Two stages with a gain of 10 each stay within 0.3 decibels of 40 decibels at 20 kilohertz and are 3 decibels down at 64 kilohertz.');
    const P = b.plot({ x: 78, y: 30, w: 590, h: 240, x0: 1e3, x1: 1e6, y0: 20, y1: 44, log: true });
    P.xticks([1e3, 1e4, 1e5, 1e6], hz);
    P.yticks([20, 25, 30, 35, 40], (v) => v + ' dB');
    P.axes();
    const GBW = 1e6;
    const one = (f) => dB(100 / Math.sqrt(1 + Math.pow(f / (GBW / 100), 2)));
    const two = (f) => dB(100 / (1 + Math.pow(f / (GBW / 10), 2)));
    const f2 = (GBW / 10) * Math.sqrt(Math.SQRT2 - 1); // two equal poles: −3 dB at 0.644 f_c
    b.line(78, P.Y(37), 668, P.Y(37), { c: C.muted, w: 1.2, dash: '5 4' });
    b.text(664, P.Y(37) - 6, '−3 dB', { a: 'r', sz: 12.5, c: C.muted });
    b.line(P.X(2e4), 30, P.X(2e4), 270, { c: C.good, w: 1.6, dash: '5 4' });
    b.text(P.X(2e4), 22, '20 kHz: flat to here', { b: 1, sz: 12.5, c: C.good });
    P.curve(one, 1e3, 1e4 * Math.sqrt(99), { c: C.warn, w: 2.6 }); // down to 20 dB, the bottom of the plot
    P.curve(two, 1e3, 1e5 * 3, { c: C.accent, w: 2.6 });
    b.mark(P.X(1e4), P.Y(one(1e4)), { c: C.warn });
    b.mark(P.X(f2), P.Y(two(f2)), { c: C.accent });
    b.mark(P.X(2e4), P.Y(one(2e4)), { c: C.warn, r: 4 });
    b.mark(P.X(2e4), P.Y(two(2e4)), { c: C.accent, r: 4 });
    b.text(P.X(1e4) - 10, P.Y(one(1e4)) + 20, '−3 dB at 10 kHz', { a: 'r', b: 1, sz: 12.5, c: C.warn, halo: 1 });
    b.text(P.X(2e4) + 10, P.Y(one(2e4)) + 6, (one(2e4) - 40).toFixed(0).replace('-', '−') + ' dB at 20 kHz', { a: 'l', b: 1, sz: 12.5, c: C.warn, halo: 1 });
    b.text(P.X(f2) + 10, P.Y(two(f2)) - 4, '−3 dB at ' + (f2 / 1e3).toFixed(0) + ' kHz', { a: 'l', b: 1, sz: 12.5, c: C.accent, halo: 1 });
    b.text(P.X(1.3e3), P.Y(40) - 10, 'both start at 40 dB (gain 100)', { a: 'l', sz: 12.5, c: C.muted, halo: 1 });
    b.text(P.X(1.3e3), P.Y(26.5), 'one stage, gain 100', { a: 'l', b: 1, sz: 13, c: C.warn });
    b.text(P.X(1.3e3), P.Y(23.5), 'two stages, gain 10 each', { a: 'l', b: 1, sz: 13, c: C.accent });
    b.text(668, 312, 'frequency (Hz)', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Slew-rate limiting of a follower with SR = 0.5 V/µs, computed with the time-domain op-amp model of the kit. */
  function slewFig() {
    const b = fig(740, 290, 'Three scope-like panels for a voltage follower with a slew rate of 0.5 volts per microsecond. A 10 kilohertz square wave of plus and minus 5 volts comes out with sloping edges that take 20 microseconds. A 5 volt peak sine at 10 kilohertz, below the full-power bandwidth of 15.9 kilohertz, comes out clean. The same sine at 40 kilohertz comes out as a smaller, delayed triangle of about 3.1 volts peak.');
    const panel = (x, title, wave, f, note, extra) => {
      b.panel(x, 10, 236, 270, title);
      const r = { x: x + 52, y: 52, w: 170, h: 170 };
      b.rect(r.x, r.y, r.w, r.h, { c: C.line, w: 1.2, r: 6, fill: C.panel });
      [[5, '+5 V'], [0, '0'], [-5, '−5 V']].forEach(([v, lab]) => {
        const yy = r.y + r.h * (1 - (v + 6.5) / 13);
        b.line(r.x, yy, r.x + r.w, yy, { c: C.grid, w: 1 });
        b.text(r.x - 7, yy + 4, lab, { a: 'r', sz: 12, c: C.muted });
      });
      const run = K.runAmp({ m: GP, Gn: 1, wave, f, Vp: 5, keep: 2 });
      const N = run.t.length;
      const at = (arr) => (u) => arr[Math.min(N - 1, Math.round(u * (N - 1)))];
      b.wave(r, at(run.vin), { lo: -6.5, hi: 6.5, c: C.analog, w: 1.8, dash: '5 4', n: 480 });
      b.wave(r, at(run.vout), { lo: -6.5, hi: 6.5, c: C.accent, w: 2.6, n: 480 });
      b.text(r.x + r.w / 2, 242, (2 / f * 1e6).toFixed(0) + ' µs across', { sz: 12, c: C.muted });
      b.text(x + 118, 266, note, { b: 1, sz: 12.5, c: extra || C.accent });
      return r;
    };
    panel(10, 'Square wave, 10 kHz', 'square', 1e4, 'edges take 10 V ÷ 0.5 V/µs = 20 µs');
    panel(252, 'Sine, 5 V peak, 10 kHz', 'sine', 1e4, 'below 15.9 kHz: clean', C.good);
    panel(494, 'Sine, 5 V peak, 40 kHz', 'sine', 4e4, 'a 3.1 V triangle, late', C.bad);
    return b.svg();
  }

  /** Worked example "Full-power bandwidth" solved: the largest clean sine against frequency, on log axes. */
  function fpbwFig() {
    const b = fig(700, 340, 'Largest undistorted peak output against frequency on logarithmic axes, the line V p equals slew rate over 2 pi f. For 0.5 volts per microsecond the line passes through 10 volts at 7.96 kilohertz; for 1.26 volts per microsecond it passes through 10 volts at 20 kilohertz. Below a line the sine is clean; above it the output slews.');
    const lg = (v) => Math.log10(v);
    const P = b.plot({ x: 78, y: 30, w: 590, h: 240, x0: 1e3, x1: 1e5, y0: lg(1), y1: lg(30), log: true });
    P.xticks([1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5], hz);
    [1, 2, 5, 10, 20].forEach((v) => {
      b.line(78, P.Y(lg(v)), 668, P.Y(lg(v)), { c: C.grid, w: 1 });
      b.line(73, P.Y(lg(v)), 78, P.Y(lg(v)), { c: C.ink, w: 1.4 });
      b.text(69, P.Y(lg(v)) + 4, v + ' V', { a: 'r', sz: 12, c: C.muted });
    });
    P.axes();
    // each line is drawn only where it is inside the plot: between 30 V at the top and 1 V at the bottom
    const span = (SR) => [Math.max(1e3, SR / (2 * Math.PI * 30)), Math.min(1e5, SR / (2 * Math.PI * 1))];
    const line = (SR, col) => P.curve((f) => lg(SR / (2 * Math.PI * f)), span(SR)[0], span(SR)[1], { c: col, w: 2.6 });
    const [fa, fb] = span(0.5e6);
    b.area([[P.X(1e3), 270], [P.X(1e3), 30], [P.X(fa), 30], [P.X(fb), 270]], { c: C.good, op: 0.1 });
    line(0.5e6, C.accent);
    line(1.26e6, C.analog);
    b.line(78, P.Y(lg(10)), 668, P.Y(lg(10)), { c: C.muted, w: 1.2, dash: '5 4' });
    const f1 = 0.5e6 / (2 * Math.PI * 10);
    b.line(P.X(f1), P.Y(lg(10)), P.X(f1), 270, { c: C.accent, w: 1.4, dash: '5 4' });
    b.line(P.X(2e4), P.Y(lg(10)), P.X(2e4), 270, { c: C.analog, w: 1.4, dash: '5 4' });
    b.mark(P.X(f1), P.Y(lg(10)), { c: C.accent });
    b.mark(P.X(2e4), P.Y(lg(10)), { c: C.analog });
    b.text(P.X(f1) - 8, P.Y(lg(10)) + 19, (f1 / 1e3).toFixed(2) + ' kHz', { a: 'r', b: 1, sz: 12.5, c: C.accent, halo: 1 });
    b.text(P.X(2e4) + 8, P.Y(lg(10)) - 9, '20 kHz', { a: 'l', b: 1, sz: 12.5, c: C.analog, halo: 1 });
    b.text(P.X(1.15e3), P.Y(lg(10)) - 7, '10 V peak', { a: 'l', sz: 12.5, c: C.muted, halo: 1 });
    b.text(P.X(1.6e3), P.Y(lg(2.2)), 'clean sine', { a: 'l', b: 1, sz: 13, c: C.good });
    b.text(P.X(5.2e4), P.Y(lg(13)), 'the output slews', { b: 1, sz: 13, c: C.bad });
    b.text(P.X(1.9e4), P.Y(lg(3)), 'SR = 0.5 V/µs', { a: 'r', b: 1, sz: 12.5, c: C.accent, halo: 1 });
    b.text(P.X(5.6e4), P.Y(lg(4.4)), 'SR = 1.26 V/µs', { a: 'l', b: 1, sz: 12.5, c: C.analog, halo: 1 });
    b.vtext(22, 150, 'largest clean peak output');
    b.text(668, 312, 'frequency (Hz)', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** What stops the output: the rails, the current limit, and the small range on a single 5 V supply. */
  function limitsFig() {
    const b = fig(740, 300, 'Three panels of clipped sine waves. On plus and minus 15 volt supplies a classic op-amp output clips at plus and minus 13.5 volts. Into a 100 ohm load a 25 milliamp current limit clips the output at plus and minus 2.5 volts. On a single 5 volt supply a classic op-amp can swing only from 1.5 to 3.5 volts, while a rail-to-rail type uses almost the whole 0 to 5 volts.');
    const s2 = (u) => Math.sin(4 * Math.PI * u);
    const clip = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const panel = (x, title, sc, draw, note) => {
      b.panel(x, 10, 236, 280, title);
      const r = { x: x + 62, y: 52, w: 160, h: 176 };
      b.rect(r.x, r.y, r.w, r.h, { c: C.line, w: 1.2, r: 6, fill: C.panel });
      sc.ticks.forEach(([v, lab, col]) => {
        const yy = r.y + r.h * (1 - (v - sc.lo) / (sc.hi - sc.lo));
        b.line(r.x, yy, r.x + r.w, yy, { c: col || C.grid, w: col ? 1.4 : 1, dash: col ? '5 4' : null });
        b.text(r.x - 7, yy + 4, lab, { a: 'r', sz: 12, c: col || C.muted });
      });
      draw(r, sc);
      b.lines(x + 118, 250, note, { sz: 12.5, c: C.muted, lh: 16 });
    };
    panel(10, 'Swing: ±15 V supplies', { lo: -18, hi: 18, ticks: [[15, '+15 V', C.pos], [13.5, ''], [0, '0'], [-13.5, ''], [-15, '−15 V', C.neg]] }, (r, sc) => {
      b.wave(r, (u) => 16.5 * s2(u), { lo: sc.lo, hi: sc.hi, c: C.analog, w: 1.8, dash: '5 4' });
      b.wave(r, (u) => clip(16.5 * s2(u), -(K.VSUP - GP.head), K.VSUP - GP.head), { lo: sc.lo, hi: sc.hi });
    }, ['dashed: what the gain asks for;', 'solid: it clips at ±13.5 V']);
    panel(252, 'Current: 100 Ω load', { lo: -6, hi: 6, ticks: [[5, '+5 V'], [2.5, '+2.5 V'], [0, '0'], [-2.5, '−2.5 V'], [-5, '−5 V']] }, (r, sc) => {
      const lim = GP.Ilim * 100;
      b.wave(r, (u) => 5 * s2(u), { lo: sc.lo, hi: sc.hi, c: C.analog, w: 1.8, dash: '5 4' });
      b.wave(r, (u) => clip(5 * s2(u), -lim, lim), { lo: sc.lo, hi: sc.hi });
    }, ['25 mA × 100 Ω = 2.5 V:', 'it clips there, far from the rails']);
    panel(494, 'Single 5 V supply', { lo: -0.5, hi: 5.5, ticks: [[5, '5 V', C.pos], [3.5, '3.5 V'], [2.5, '2.5 V'], [1.5, '1.5 V'], [0, '0 V', C.neg]] }, (r, sc) => {
      b.wave(r, (u) => 2.5 + 2.45 * s2(u), { lo: sc.lo, hi: sc.hi, c: C.good });
      b.wave(r, (u) => 2.5 + 1.0 * s2(u), { lo: sc.lo, hi: sc.hi });
    }, ['classic: 1.5 V to 3.5 V (blue);', 'rail-to-rail: almost 0 to 5 V (green)']);
    return b.svg();
  }

  /** Every error at the input is lifted by the same noise gain: the lesson's numbers on a logarithmic scale. */
  function ladderFig() {
    const b = fig(700, 300, 'A logarithmic voltage scale from 0.1 microvolts to 1 volt with three input errors and what they become at the output of an amplifier with a noise gain of 101. Supply ripple of 10 millivolts through 90 decibels of PSRR: 0.32 microvolts at the input, 32 microvolts at the output. Noise of 20 nanovolts per root hertz over 10 kilohertz: 2 microvolts rms, 0.2 millivolts at the output. Offset voltage: 1 millivolt, 101 millivolts at the output.');
    const x0 = 250, x1 = 660, lo = -7, hi = 0;
    const X = (v) => x0 + ((Math.log10(v) - lo) / (hi - lo)) * (x1 - x0);
    ['0.1 µV', '1 µV', '10 µV', '100 µV', '1 mV', '10 mV', '100 mV', '1 V'].forEach((lab, k) => {
      const x = x0 + (k / 7) * (x1 - x0);
      b.line(x, 44, x, 232, { c: C.grid, w: 1 });
      b.text(x, 251, lab, { sz: 12, c: C.muted });
    });
    b.line(x0, 232, x1, 232, { c: C.ink, w: 1.6 });
    const Gn = 101;
    const rows = [
      ['offset voltage', 'V_{os} = 1 mV', 1e-3, C.warn],
      ['noise, 20 nV/√Hz', 'over 10 kHz: 2 µV rms', 20e-9 * Math.sqrt(1e4), C.accent],
      ['supply ripple, 10 mV', 'PSRR 90 dB: 0.32 µV', 10e-3 / Math.pow(10, 90 / 20), C.good],
    ];
    const fmtV = (v) => (v >= 1e-3 ? (v * 1e3).toFixed(0) + ' mV' : v >= 1e-4 ? (v * 1e3).toFixed(1) + ' mV rms' : (v * 1e6).toFixed(0) + ' µV');
    rows.forEach(([l1, l2, v, col], k) => {
      const y = 72 + k * 58;
      b.text(x0 - 16, y - 3, l1, { a: 'r', b: 1, sz: 13, c: col });
      b.text(x0 - 16, y + 14, l2, { a: 'r', sz: 12.5, c: C.muted });
      b.ring(X(v), y, { c: col });
      b.arrow(X(v) + 7, y, X(v * Gn) - 7, y, { c: col, w: 2.2 });
      b.mark(X(v * Gn), y, { c: col });
      b.text((X(v) + X(v * Gn)) / 2, y - 10, '× 101', { sz: 12.5, c: col });
      b.text(X(v * Gn) + 10, y + 5, fmtV(v * Gn), { a: 'l', b: 1, sz: 13, c: col });
    });
    b.ring(x0 + 6, 280, { c: C.muted });
    b.text(x0 + 18, 284, 'at the input', { a: 'l', sz: 12.5, c: C.muted });
    b.mark(x0 + 130, 280, { c: C.muted });
    b.text(x0 + 142, 284, 'at the output (noise gain 101)', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* -------------------------------------------------------------- lesson */
  const OP = K.OPAMPS;
  const row = (label, fn) => [label].concat(K.OPAMP_LIST.map((k) => fn(OP[k])));
  const sr = (m) => K.sig(m.SR / 1e6, 2) + ' V/µs';

  EL.lesson({
    id: 'nonideal-op-amps',
    subcategory: 'op-amps',
    title: 'Non-ideal op-amp behavior',
    summary: 'Where the ideal op-amp rules stop working: offset voltage and bias currents, finite gain and the gain–bandwidth product, slew rate, output limits, CMRR, PSRR and noise — and how to choose an op-amp that is good enough.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Calculate the output error caused by input offset voltage, bias current and offset current, and choose a bias-compensation resistor',
      'Use the noise gain $1 + R_f/R_i$ to find DC errors and the closed-loop bandwidth $f_c = GBW/G_n$',
      'Calculate the full-power bandwidth $SR/(2\\pi V_p)$ and recognize slew-rate distortion on a scope',
      'Explain the output swing and current limits, and how feedback changes input and output impedance',
      'Compare general-purpose, precision, JFET-input and high-speed op-amps and pick one for a job',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 18, The Operational Amplifier: sections 18-3 Op-Amp Parameters (offset, bias current, CMRR, slew rate, frequency response) and 18-6 Op-Amp Resistances (input and output resistance with feedback)' },
      { book: 'grob', where: 'Chapter 33, section 33-2 Operational Amplifiers and Their Characteristics (open-loop gain, unity-gain frequency, slew rate and power bandwidth)' },
      { book: 'terrell', where: 'Chapter 10, sections 10.1 (DC limitations: offset and bias currents) and 10.2 (AC limitations: bandwidth and slew rate)' },
      { book: 'scherz', where: 'Chapter 8, Operational Amplifiers (8.6 Real Kinds of Op Amps to 8.11 Frequency Compensation)' },
    ],
    tags: ['offset voltage', 'bias current', 'noise gain', 'gain-bandwidth product', 'slew rate', 'full-power bandwidth', 'CMRR', 'PSRR', 'rail-to-rail'],
    blocks: [
      {
        type: 'text',
        md:
          'The ideal-op-amp rules — infinite gain, no input current, both inputs at the same voltage, unlimited speed — let you design ' + K.lessonLink('inverting-noninverting', 'inverting and non-inverting amplifiers') + ' in a few lines. Most of the time the answers are right to within a percent. This lesson is about the times they are not.\n\n' +
          'A useful picture: a **real op-amp is an ideal one with a few small gremlins attached**. A tiny battery sits in series with one input. Two tiny currents leak into the inputs. The gain, huge at DC, falls away as the frequency rises. The output can only move so fast, only so close to the supply rails, and only with so much current. Each gremlin is harmless on its own — until the circuit happens to magnify it.',
      },
      { type: 'figure', svg: modelFig(), caption: 'A model of a real op-amp: an ideal op-amp plus an input offset voltage $V_{os}$, two input bias currents $I_{B+}$ and $I_{B-}$, a finite open-loop gain that falls with frequency, and limits on how fast, how far and how hard the output can drive.' },
      {
        type: 'text',
        md:
          '## Noise gain: what multiplies the errors\n\n' +
          'Most of the errors below behave like a small voltage at the op-amp’s **input**. The circuit does not care which input the signal uses — an error source in series with the + input sees the circuit as a non-inverting amplifier. Its gain is the [[noise gain]]:',
      },
      {
        type: 'formula',
        tex: 'G_n = 1 + \\frac{R_f}{R_i}',
        caption: 'Noise gain — the gain for anything appearing at the op-amp’s input. For a non-inverting amplifier it equals the signal gain; for an inverting amplifier with gain $-R_f/R_i$ it is one more than the size of the signal gain.',
        where: [['G_n', 'noise gain (no unit)'], ['R_f', 'feedback resistor (Ω)'], ['R_i', 'resistor from the inverting input to the signal or to ground (Ω)']],
      },
      { type: 'figure', svg: noiseGainFig(), caption: 'An error voltage $e$ at the op-amp’s input (here in series with the + input) cannot tell the two amplifiers apart. Replace the signal source by a short circuit and both are the same circuit: a non-inverting amplifier for $e$, with gain $1 + R_f/R_i$.' },
      {
        type: 'text',
        md:
          'Remember this number: the DC offset at the output, the noise at the output and the bandwidth all depend on $G_n$, not on the signal gain. An inverting amplifier with a gain of −1 has a noise gain of 2.\n\n' +
          '## DC errors: offset voltage\n\n' +
          'Ground the input of an amplifier and an ideal op-amp gives exactly 0 V out. A real one gives a few millivolts, or even hundreds. The cause is the input differential pair: its two transistors are never perfectly matched, so the op-amp behaves as if a small battery, the [[input offset voltage]] $V_{os}$, were in series with one input. General-purpose op-amps have 1–5 mV; precision types tens of microvolts.',
      },
      {
        type: 'formula',
        tex: 'V_{out(os)} = \\pm V_{os}\\left(1 + \\frac{R_f}{R_i}\\right)',
        caption: 'Output error caused by the input offset voltage (its sign is unknown — it can be either polarity)',
        where: [['V_{out(os)}', 'DC output error (V)'], ['V_{os}', 'input offset voltage (V)']],
      },
      {
        type: 'sim',
        id: 'offset-error-explorer',
        caption: 'The input is grounded, so every millivolt on the meter is error. Raise $R_f$ and watch the $V_{os}$ bar grow with the noise gain; then try the compensation resistor, the null, and a change of temperature.',
      },
      {
        type: 'text',
        md:
          '## DC errors: bias currents\n\n' +
          'The input transistors need base current — the [[input bias current]] $I_B$, from nanoamps for a bipolar op-amp down to picoamps for a JFET or CMOS one. With the input grounded, the inverting input is held at 0 V by feedback, so no current flows in $R_i$: the whole of $I_{B-}$ has to come through $R_f$, from the output. The output must therefore sit at $I_{B-}R_f$.\n\n' +
          'The two bias currents are almost equal, so there is a neat fix: put a resistor equal to $R_i \\parallel R_f$ in series with the + input. Its $I_{B+}$ drop shifts the + input down by $I_{B+}(R_i \\parallel R_f)$; amplified by $G_n$ that is $I_{B+}R_f$ — canceling the first error. What remains depends only on the *difference* between the currents, the [[input offset current]] $I_{OS}$.',
      },
      {
        type: 'formula',
        tex: 'V_{out(I_B)} = I_B R_f \\quad R_{comp} = R_i \\parallel R_f \\quad V_{out(I_{OS})} = I_{OS} R_f',
        caption: 'Output error from bias current; the [[bias-compensation resistor]]; the remaining error with it fitted',
        where: [['I_B', 'input bias current (A)'], ['I_{OS}', 'input offset current, $|I_{B+} - I_{B-}|$ (A)'], ['R_{comp}', 'resistor in series with the non-inverting input (Ω)']],
      },
      { type: 'figure', svg: biasFig(), caption: 'Left: with both ends of $R_i$ at 0 V, the bias current of the − input can only come from the output, through $R_f$. Right: the same current in the + input, flowing through $R_{comp}$, pulls that input slightly negative, and the amplifier turns this into an equal and opposite output error. Only the difference of the two currents is left.' },
      {
        type: 'example',
        title: 'Adding up the DC errors',
        problem: 'An inverting amplifier has $R_i$ = 10 kΩ and $R_f$ = 1 MΩ. The op-amp has $V_{os}$ = 1 mV, $I_B$ = 80 nA and $I_{OS}$ = 20 nA. Estimate the worst-case output error with the input grounded, without and with a compensation resistor.',
        steps: [
          'Noise gain: $G_n = 1 + 1\\text{ MΩ}/10\\text{ kΩ}$ = **101** (the signal gain is −100).',
          'Offset voltage: 1 mV × 101 = **101 mV**.',
          'Bias current, uncompensated: 80 nA × 1 MΩ = **80 mV**. Worst case, the two add: about **181 mV**.',
          '$R_{comp} = 10\\text{ kΩ} \\parallel 1\\text{ MΩ}$ ≈ **9.9 kΩ** (use 10 kΩ). The bias-current error falls to $I_{OS}R_f$ = 20 nA × 1 MΩ = **20 mV**.',
          'With compensation the worst case is about 101 + 20 ≈ **121 mV**. Now $V_{os}$ dominates — the next step is nulling, or a precision op-amp.',
        ],
        answer: 'About 181 mV uncompensated, about 121 mV with a 10 kΩ compensation resistor.',
        figure: { svg: dcErrFig(), caption: 'The amplifier as given, with its input grounded.' },
        solved: { svg: dcErrSolved(), caption: 'The error budget to scale. The compensation resistor shrinks the bias-current part to a quarter; the offset-voltage part is untouched and now makes up most of the error.' },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A non-inverting amplifier with $R_i$ = 2.2 kΩ and $R_f$ = 220 kΩ uses an op-amp with $V_{os}$ = 3 mV. Ignoring bias currents, how large can the DC output error be, in millivolts?',
          answer: 303,
          calc: [{ expr: '1+220e3/2.2e3', label: '$G_n$' }, { expr: '3e-3*Ans', label: 'Output error' }],
          unit: 'mV',
          tolerance: 0.02,
          explain: '$G_n = 1 + 220/2.2$ = 101, so the error is 3 mV × 101 = **303 mV**.',
        },
      },
      {
        type: 'text',
        md:
          '## Nulling and drift\n\n' +
          'Many single op-amps have two **null pins**: a small potentiometer between them, with its wiper to a supply, unbalances the input pair on purpose until the output reads zero. That is [[offset nulling]]. It works — at the temperature where you did it. $V_{os}$ changes with temperature by a few µV/°C, and bias currents change too (those of a JFET input double every 10 °C or so). This [[offset drift]] cannot be trimmed out once and for all. If drift matters, choose a precision op-amp, or a chopper-stabilized (auto-zero) type that measures and cancels its own offset many times a second.',
      },
      { type: 'figure', svg: driftFig(), caption: 'Offset against temperature for the general-purpose and precision types of the table below. Nulling moves the whole line down so that it passes through zero at 25 °C, but the slope (the drift) stays: at 70 °C almost half a millivolt is back. The precision type starts forty times lower and hardly moves.' },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Keep the resistors modest',
        md: 'Bias-current errors scale with the resistor values. A 10 kΩ / 1 MΩ amplifier and a 1 kΩ / 100 kΩ one have the same gain, but the second has a tenth of the bias-current error (and less noise) — at the cost of loading the source more. For megohm sources, use a JFET or CMOS input op-amp.',
      },
      {
        type: 'text',
        md:
          '## Finite open-loop gain\n\n' +
          'The ideal rules assume the [[open-loop gain]] $A$ is infinite. With a finite $A$ and the feedback fraction $\\beta = 1/G_n$, the [[closed-loop gain]] is slightly less than $G_n$. The fractional shortfall is about $G_n/A$, the reciprocal of the **loop gain** $A\\beta$:',
      },
      {
        type: 'formula',
        tex: 'A_{CL} = \\frac{A}{1 + A\\beta} \\quad \\text{error} \\approx \\frac{1}{A\\beta} = \\frac{G_n}{A}',
        caption: 'Closed-loop gain with a finite open-loop gain',
        where: [['A', 'open-loop gain at the signal frequency'], ['\\beta', 'feedback fraction, $R_i/(R_i + R_f) = 1/G_n$'], ['A\\beta', 'loop gain — how much spare gain the feedback has to work with']],
      },
      {
        type: 'text',
        md:
          'At DC, with $A$ = 200,000 and $G_n$ = 100, the error is 0.05 % — invisible. But $A$ is not 200,000 at every frequency.\n\n' +
          '## Gain falls with frequency: the gain–bandwidth product\n\n' +
          'Inside almost every op-amp is a small **compensation capacitor** (the $C_c$ of the ' + K.lessonLink('differential-amplifier', 'block diagram') + '). It deliberately makes the open-loop gain start to fall at a few hertz and keep falling at 20 dB per decade, so that the amplifier stays stable whatever feedback you apply. This is [[frequency compensation]].\n\n' +
          'Along that slope, every tenfold rise in frequency cuts the gain tenfold, so **gain × frequency stays constant**. That constant is the [[gain-bandwidth product]] (GBW). It is also the [[unity-gain frequency]], where the open-loop gain has fallen to 1. A closed-loop amplifier is flat until its gain line meets the open-loop line, and then it follows it down:',
      },
      { type: 'figure', svg: bodeFig(), caption: 'Bode plot of an op-amp with GBW = 1 MHz. Each closed-loop gain (blue) stays flat until it meets the falling open-loop line (gray); its −3 dB point (orange) is at $f_c = GBW/G_n$, read off on the frequency axis. Trade gain for bandwidth, decade for decade.' },
      {
        type: 'formula',
        tex: 'f_c = \\frac{GBW}{G_n} \\quad GBW = A_{OL} f_{OL} = f_{unity}',
        caption: 'Closed-loop [[bandwidth]] from the gain–bandwidth product',
        where: [['f_c', 'closed-loop −3 dB bandwidth (Hz)'], ['GBW', 'gain–bandwidth product (Hz)'], ['G_n', 'noise gain'], ['f_{OL}', 'open-loop corner frequency (a few Hz)'], ['f_{unity}', 'frequency at which the open-loop gain is 1']],
      },
      {
        type: 'example',
        title: 'Gain against bandwidth',
        problem: 'An audio preamplifier needs a gain of 100 (40 dB) flat to at least 20 kHz. A 1 MHz op-amp is available. Is one stage enough? If not, what about two stages of gain 10?',
        steps: [
          'One stage: $f_c$ = 1 MHz / 100 = **10 kHz** — not enough.',
          'Two stages of 10: each has $f_c$ = 1 MHz / 10 = 100 kHz. Two identical poles in cascade are each 3 dB down at 100 kHz, so together they reach −3 dB a little lower, at about 0.64 × 100 kHz ≈ **64 kHz**.',
          'Alternatively, a single stage with an op-amp of GBW ≥ 100 × 20 kHz = 2 MHz (better, 5–10 MHz for margin).',
        ],
        answer: 'One 1 MHz stage gives only 10 kHz; two gain-of-10 stages give about 64 kHz.',
        solved: { svg: twoStageFig(), caption: 'Both amplifiers start at 40 dB. The single stage has already lost 7 dB at 20 kHz; the two-stage amplifier has lost only 0.3 dB there and reaches −3 dB at 64 kHz.' },
      },
      {
        type: 'sim',
        id: 'real-opamp-bench',
        params: { gain: 100, f: 10000, vp: 0.01 },
        caption: 'A general-purpose op-amp (GBW 1 MHz) set to a gain of 100, driven at 10 kHz: the measured gain is 3 dB down. Step the gain down to 10 and the bandwidth moves up tenfold; try the other op-amp types.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'An op-amp with GBW = 4 MHz is wired as an **inverting** amplifier with a gain of −19. What is its closed-loop bandwidth, in kHz?',
          answer: 200,
          calc: [{ expr: '1+19', label: 'Noise gain $G_n$' }, { expr: '4e6/Ans', label: '$f_c$' }],
          unit: 'kHz',
          tolerance: 0.02,
          explain: 'The noise gain is $1 + R_f/R_i$ = 1 + 19 = 20, not 19. $f_c$ = 4 MHz / 20 = **200 kHz**.',
        },
      },
      {
        type: 'text',
        md:
          '## Slew rate: a speed limit for big signals\n\n' +
          'The compensation capacitor has a second effect. When a large, fast change arrives, the input stage switches fully to one side (the ±4$V_T$ limit of the ' + K.lessonLink('differential-amplifier', 'differential pair') + ') and can only push its tail current into $C_c$. A fixed current into a capacitor gives a fixed rate of voltage change: the output cannot move faster than the [[slew rate]] SR, typically 0.5 V/µs for an old general-purpose op-amp and hundreds or thousands of V/µs for fast ones.\n\n' +
          'A square wave comes out with sloping edges. A sine wave is harder to spot: its steepest slope, at the zero crossings, is $2\\pi fV_p$. When that exceeds SR the output cannot keep up and turns into a smaller, lagging, triangle-like wave. The highest frequency for an undistorted sine of a given amplitude is the [[full-power bandwidth]]:',
      },
      { type: 'figure', svg: slewFig(), caption: 'Slew-rate limiting in a voltage follower with SR = 0.5 V/µs. Dashed: the input, which is what the output should be. Solid: what the op-amp delivers. The square wave gets sloping edges; the 10 kHz sine is slow enough to pass; the 40 kHz sine needs 1.26 V/µs at its zero crossings and comes out as a triangle.' },
      {
        type: 'formula',
        tex: 'f_{max} = \\frac{SR}{2\\pi V_p} \\quad t_{slew} = \\frac{\\Delta V}{SR}',
        caption: 'Full-power bandwidth, and the time to slew through a step',
        where: [['f_{max}', 'highest frequency for an undistorted sine (Hz)'], ['SR', 'slew rate (V/s; datasheets quote V/µs)'], ['V_p', 'peak output voltage (V)'], ['\\Delta V', 'size of an output step (V)']],
      },
      {
        type: 'example',
        title: 'Full-power bandwidth',
        problem: 'An op-amp with SR = 0.5 V/µs must deliver 10 V peak sine waves. What is the highest clean frequency? What slew rate is needed for 10 V peak at 20 kHz?',
        steps: [
          '$f_{max} = \\frac{0.5\\times10^6}{2\\pi \\times 10}$ ≈ **7.96 kHz** — even though its small-signal bandwidth at unity gain is 1 MHz.',
          'For 20 kHz: $SR = 2\\pi fV_p = 2\\pi \\times 20,000 \\times 10$ ≈ 1.26 × 10⁶ V/s = **1.26 V/µs**; in practice choose at least twice that.',
        ],
        answer: 'About 8 kHz; at least 1.26 V/µs for 20 kHz.',
        solved: { svg: fpbwFig(), caption: 'The largest clean sine against frequency, $V_p = SR/(2\\pi f)$, on logarithmic axes. Each slew rate is a straight line; the 10 V level meets the 0.5 V/µs line at 7.96 kHz and the 1.26 V/µs line at 20 kHz. Halve the amplitude and the frequency limit doubles.' },
      },
      {
        type: 'sim',
        id: 'real-opamp-bench',
        params: { gain: 1, f: 20000, vp: 5, wave: 'sine' },
        caption: 'A voltage follower asked for 5 V peak at 20 kHz: the full-power bandwidth is only about 16 kHz, so the sine is slewing. Lower the amplitude or the frequency until the warning goes away, then switch to a square wave and read the rise time.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Bandwidth or slew rate?',
        md: 'Both limit speed, but differently. **Bandwidth** ($GBW/G_n$) is a small-signal limit: the gain falls but the waveform stays a clean sine. **Slew rate** is a large-signal limit: it depends on the amplitude and *distorts* the waveform. A small signal can be within the bandwidth and still slew-limited if it is amplified to a large output.',
      },
      {
        type: 'text',
        md:
          '## Output limits\n\n' +
          '* **Swing.** A classic op-amp’s output stage cannot get closer than 1–2 V to its [[supply rails]]; drive it further and it [[op-amp saturation|saturates]]. On ±15 V that hardly matters; on a single 5 V supply it wastes much of the range. [[Rail-to-rail]] op-amps reach to within a few tens of millivolts (input range and output range are specified separately).\n' +
          '* **Current.** The output is protected by an [[output current limit]], typically 20–40 mA. Into a 100 Ω load, 25 mA allows only 2.5 V peak — the output clips at that level whatever the gain says. Use the load menu of the bench to see it.\n\n' +
          '## Input and output impedance\n\n' +
          'Negative feedback does more than set the gain. In a non-inverting amplifier the feedback keeps the voltage across the op-amp’s own input resistance almost zero, so the source sees it multiplied by the loop gain; and the output resistance is divided by the same factor. In an inverting amplifier the input impedance is simply $R_i$, because the inverting input is a virtual ground.',
      },
      { type: 'figure', svg: limitsFig(), caption: 'What stops the output. Left: a classic output stage clips 1.5 V short of each rail. Middle: into 100 Ω the current limit clips at 2.5 V, long before the rails matter. Right: on a single 5 V supply the same 1.5 V of headroom at each end leaves a classic op-amp only 2 V of swing, where a rail-to-rail type has nearly 5 V.' },
      {
        type: 'formula',
        tex: 'Z_{in(NI)} \\approx Z_{in}(1 + A\\beta) \\quad Z_{out(CL)} \\approx \\frac{Z_{out}}{1 + A\\beta} \\quad Z_{in(INV)} \\approx R_i',
        caption: '[[Input impedance]] and [[output impedance]] with negative feedback',
        where: [['Z_{in}, Z_{out}', 'the op-amp’s own open-loop input and output impedance (Ω)'], ['A\\beta', 'loop gain at the frequency of interest'], ['R_i', 'input resistor of an inverting amplifier (Ω)']],
      },
      {
        type: 'text',
        md:
          'With $Z_{in}$ = 2 MΩ, $A$ = 200,000 and a gain of 10 ($A\\beta$ = 20,000), the non-inverting input impedance is about 40 GΩ and a 75 Ω output becomes a few milliohms. Both advantages shrink as the frequency rises and $A\\beta$ falls.\n\n' +
          '## CMRR, PSRR and noise\n\n' +
          '* The op-amp’s [[common-mode rejection ratio|CMRR]] is that of its input pair, 80–120 dB at low frequencies and falling at high frequencies. It matters in non-inverting and difference circuits, where the inputs move with the signal.\n' +
          '* The [[power-supply rejection ratio|PSRR]] says how much supply ripple leaks in. With 90 dB, 10 mV of ripple acts like about 0.3 µV at the input — then, like any input error, it is multiplied by the noise gain.\n' +
          '* **Noise.** Every op-amp adds a little random voltage at its input, quoted as a density in nV/√Hz. Over a bandwidth $B$ the input noise is about $e_n\\sqrt{B}$: 20 nV/√Hz over 10 kHz is 2 µV rms, which a noise gain of 101 lifts to 0.2 mV rms at the output. Low-noise op-amps reach 1–5 nV/√Hz; resistor values and bandwidth matter as much as the part.',
      },
      { type: 'figure', svg: ladderFig(), caption: 'The three input errors of this section and of the offset example, on a logarithmic scale. Whatever its cause, an error at the input is lifted by the same noise gain, here 101 (40 dB): the arrows all have the same length.' },
      {
        type: 'table',
        caption: 'Representative figures for four op-amp families (typical values chosen for this course, not those of any particular part).',
        head: ['', OP.gp.name, OP.prec.name, OP.fet.name, OP.fast.name],
        rows: [
          ['Offset $V_{os}$', K.fmt(OP.gp.Vos, 'V'), K.fmt(OP.prec.Vos, 'V'), K.fmt(OP.fet.Vos, 'V'), K.fmt(OP.fast.Vos, 'V')],
          ['Drift', K.fmt(OP.gp.drift, 'V') + '/°C', K.fmt(OP.prec.drift, 'V') + '/°C', K.fmt(OP.fet.drift, 'V') + '/°C', K.fmt(OP.fast.drift, 'V') + '/°C'],
          ['Bias current $I_B$', K.fmt(OP.gp.IB, 'A'), K.fmt(OP.prec.IB, 'A'), K.fmt(OP.fet.IB, 'A'), K.fmt(OP.fast.IB, 'A')],
          ['Open-loop gain', K.sig(K.db(OP.gp.Aol), 3) + ' dB', K.sig(K.db(OP.prec.Aol), 3) + ' dB', K.sig(K.db(OP.fet.Aol), 3) + ' dB', K.sig(K.db(OP.fast.Aol), 3) + ' dB'],
          ['GBW', K.fmt(OP.gp.GBW, 'Hz'), K.fmt(OP.prec.GBW, 'Hz'), K.fmt(OP.fet.GBW, 'Hz'), K.fmt(OP.fast.GBW, 'Hz')],
          ['Slew rate', sr(OP.gp), sr(OP.prec), sr(OP.fet), sr(OP.fast)],
          ['CMRR', OP.gp.CMRR + ' dB', OP.prec.CMRR + ' dB', OP.fet.CMRR + ' dB', OP.fast.CMRR + ' dB'],
          ['Noise $e_n$', K.sig(OP.gp.en * 1e9, 2) + ' nV/√Hz', K.sig(OP.prec.en * 1e9, 2) + ' nV/√Hz', K.sig(OP.fet.en * 1e9, 2) + ' nV/√Hz', K.sig(OP.fast.en * 1e9, 2) + ' nV/√Hz'],
          ['Good for', 'everyday audio, control, teaching', 'sensors, DC measurement', 'high-impedance sources, integrators', 'video, fast pulses, ADC drivers'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A pH probe has an internal resistance of about 100 MΩ and gives about 59 mV per pH unit. Which op-amp family from the table suits the input buffer best?',
          choices: ['General-purpose bipolar', 'Precision bipolar', 'JFET-input', 'High-speed'],
          answer: 2,
          explain: 'The bias current flows through the probe’s 100 MΩ. The precision bipolar type’s 1 nA drops 100 mV there, more than a whole pH unit, and the general-purpose type’s 80 nA would drop 8 V. Only the **JFET-input** type is close: 30 pA × 100 MΩ = 3 mV, about 0.05 pH, which is why real pH meters use JFET or CMOS inputs. Its own 3 mV offset is constant and is removed when the meter is calibrated. Speed does not matter here.',
        },
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes',
        md:
          '- **Using the signal gain for errors and bandwidth.** An inverting amplifier with a gain of −1 has a noise gain of 2: its offset is doubled and its bandwidth is $GBW/2$, not $GBW$.\n' +
          '- **Mixing V/µs and V/s.** 0.5 V/µs is 500,000 V/s. Put the slew rate in V/s before using $SR/(2\\pi V_p)$.\n' +
          '- **Using peak-to-peak where the formula wants peak.** $V_p$ is the peak output voltage: 20 V pp is 10 V peak.\n' +
          '- **Checking only one speed limit.** Bandwidth limits signals of any size (the gain falls but a sine stays a sine); slew rate limits large, fast signals (the sine turns into a triangle). A design has to pass both tests.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Floyd, section 18-3, walks through the datasheet parameters (offset, bias and offset currents, CMRR, slew rate, frequency response), and section 18-6 shows how feedback changes the input and output resistance. Grob, section 33-2, covers the open-loop response, slew rate and power bandwidth. Terrell, chapter 10, treats the DC limitations (10.1, including bias-current compensation and nulling) and the AC limitations (10.2, gain–bandwidth and slew rate) in detail.',
      },
      {
        type: 'text',
        md: '## Build it yourself\n\nThe circuit builder’s general-purpose op-amp has the same 1 MHz gain–bandwidth product, 1 mV offset and ±13.5 V output swing on ±15 V supplies as this lesson’s general-purpose type, so three of the limits can be measured on a circuit you can rewire.',
      },
      {
        type: 'sim',
        id: 'analog-builder',
        params: { preset: 'non-inverting-amp', height: 400 },
        title: 'Gain against bandwidth on a real circuit',
        caption: 'A non-inverting amplifier with a gain of 1 + 22 kΩ/10 kΩ = 3.2. Open the Bode tab: the −3 dB point is about 310 kHz (1 MHz / 3.2). Click R2 and make it 1 MΩ (gain 101): the −3 dB point drops to about 9.9 kHz, and the 1 V input now drives the output into clipping at ±13.5 V. Reduce V1 to 50 mV and the output is a clean 10 V pp sine again, with a mean of about 0.1 V in the scope read-out: the 1 mV offset times the noise gain. One difference from the bench above: the builder’s op-amp has no slew-rate limit, so a large, fast sine stays a sine here.',
      },
      {
        type: 'keypoints',
        items: [
          'Input errors are multiplied by the **noise gain** $G_n = 1 + R_f/R_i$, whatever the configuration.',
          'Output offset ≈ $V_{os}G_n$ plus $I_B R_f$; a compensation resistor $R_i \\parallel R_f$ cuts the bias-current part to $I_{OS}R_f$. Nulling removes offset at one temperature; drift brings it back.',
          'A finite open-loop gain leaves a gain error of about $G_n/A$ — tiny at DC, larger as $A$ falls with frequency.',
          'The open-loop gain falls at 20 dB/decade, so gain × bandwidth is constant: $f_c = GBW/G_n$.',
          'Slew rate limits large, fast signals: an undistorted sine needs $2\\pi fV_p \\le SR$, so $f_{max} = SR/(2\\pi V_p)$.',
          'The output swing stops short of the rails (unless rail-to-rail) and the output current is limited, typically to 20–40 mA.',
          'Feedback multiplies a non-inverting input impedance and divides the output impedance by $1 + A\\beta$. CMRR, PSRR and noise complete the list of what to check on a datasheet.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'An inverting amplifier has $R_i$ = 4.7 kΩ and $R_f$ = 47 kΩ. What is its noise gain?',
        answer: 11,
        calc: '1+47e3/4.7e3',
        tolerance: 0.01,
        explain: '$G_n = 1 + R_f/R_i = 1 + 10$ = **11**. The signal gain is −10, but errors at the input see the non-inverting gain.',
      },
      {
        type: 'numeric',
        q: 'A bipolar op-amp with $I_B$ = 100 nA is used with $R_f$ = 470 kΩ and no compensation resistor. What output error does the bias current cause, in millivolts?',
        answer: 47,
        calc: '100e-9*470e3',
        unit: 'mV',
        tolerance: 0.02,
        explain: 'With the input grounded the inverting-input bias current flows through $R_f$: 100 nA × 470 kΩ = **47 mV**.',
      },
      {
        type: 'mcq',
        q: 'What value should the bias-compensation resistor have for an amplifier with $R_i$ = 10 kΩ and $R_f$ = 90 kΩ?',
        choices: ['100 kΩ', '90 kΩ', '10 kΩ', '9 kΩ'],
        answer: 3,
        calc: 'par(10e3,90e3)',
        explain: '$R_{comp} = R_i \\parallel R_f = (10 × 90)/(10 + 90)$ kΩ = **9 kΩ**, so that both inputs see the same DC resistance.',
      },
      {
        type: 'tf',
        q: 'Offset nulling at room temperature removes the output offset at all temperatures.',
        answer: false,
        explain: 'The null is set at one temperature. Offset voltage and bias currents drift with temperature (µV/°C), so the error comes back as the circuit warms or cools.',
      },
      {
        type: 'numeric',
        q: 'An op-amp has GBW = 3 MHz. What is the bandwidth of a non-inverting amplifier with a gain of 30, in kHz?',
        answer: 100,
        calc: '3e6/30',
        unit: 'kHz',
        tolerance: 0.02,
        explain: '$f_c = GBW/G_n$ = 3 MHz / 30 = **100 kHz**.',
      },
      {
        type: 'numeric',
        q: 'An op-amp with a slew rate of 13 V/µs must deliver 10 V peak sine waves. What is its full-power bandwidth, in kHz?',
        answer: 206.9,
        calc: '13e6/(2*pi*10)',
        unit: 'kHz',
        tolerance: 0.02,
        explain: '$f_{max} = SR/(2\\pi V_p) = 13 × 10^6 / (2\\pi × 10)$ ≈ **207 kHz**.',
      },
      {
        type: 'mcq',
        q: 'On the scope, a 100 kHz sine at the output of an op-amp amplifier looks like a triangle and is smaller than expected. Reducing the input amplitude makes it a clean sine again. What is the cause?',
        choices: ['Slew-rate limiting', 'Too little gain–bandwidth product', 'Input offset voltage', 'Output current limit into a light load'],
        answer: 0,
        explain: 'A triangle-shaped, amplitude-dependent distortion is the signature of **slew-rate limiting**: the required slope $2\\pi fV_p$ exceeds SR, and a smaller amplitude reduces the slope needed. A bandwidth limit would reduce the gain but keep a sine shape.',
      },
      {
        type: 'match',
        q: 'Match each datasheet parameter with what it limits.',
        pairs: [
          ['Input offset voltage', 'DC output error with the input grounded'],
          ['Gain–bandwidth product', 'small-signal bandwidth at a given gain'],
          ['Slew rate', 'how fast a large output can change'],
          ['PSRR', 'how much supply ripple reaches the output'],
        ],
        explain: 'Offset is a DC error, GBW a small-signal frequency limit, slew rate a large-signal speed limit, and PSRR a measure of supply rejection.',
      },
      {
        type: 'multi',
        q: 'A non-inverting amplifier with a gain of 10 uses an op-amp with $Z_{in}$ = 1 MΩ, $Z_{out}$ = 100 Ω and $A$ = 100,000 at the signal frequency. Which statements are true? (Select all that apply.)',
        choices: [
          'The loop gain $A\\beta$ is about 10,000',
          'The input impedance is about 10 GΩ',
          'The output impedance is about 10 mΩ',
          'The input impedance is exactly 1 MΩ, as for the bare op-amp',
        ],
        answer: [0, 1, 2],
        explain: '$\\beta$ = 1/10, so $A\\beta$ = 10,000. $Z_{in(NI)}$ ≈ 1 MΩ × 10,001 ≈ 10 GΩ and $Z_{out}$ ≈ 100 Ω / 10,001 ≈ 10 mΩ.',
      },
      { type: 'gen', exercise: 'opamp-slew-rate' },
    ],
  });
})();
