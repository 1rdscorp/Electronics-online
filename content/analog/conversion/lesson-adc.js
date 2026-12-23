/* Lesson: Analog-to-digital converters (Analog → Data conversion & measurement). */
(function () {
  'use strict';
  const EL = window.EL;
  const K = EL.convKit;
  const F = K.fig;
  const MINUS = '−';

  /* The conversion chain: sensor, amplifier, anti-aliasing filter, sample-and-hold, ADC, processor. */
  function chainSvg() {
    const b = F(760, 190, 'Measurement chain of six blocks in a row: sensor, amplifier, anti-aliasing filter, sample-and-hold, ADC and processor. The sensor gives a signal of millivolts, the amplifier raises it to volts, the filter passes only what lies below half the sampling rate, the sample-and-hold turns it into steady steps, and the ADC sends n-bit numbers to the processor. A sampling clock drives the sample-and-hold and the ADC');
    const C = b.C;
    const names = ['sensor', 'amplifier', 'anti-alias\nfilter', 'sample\n& hold', 'ADC', 'processor'];
    const notes = ['millivolts', 'volts', 'below f_{s} / 2', 'held steady', 'n-bit numbers', ''];
    const bw = 100, pitch = 129, y = 50, h = 54;
    const sine = (cx, cy, a) => {
      const p = [];
      for (let k = 0; k <= 40; k++) p.push([cx - 30 + k * 1.5, cy - a * Math.sin((k / 40) * Math.PI * 4)]);
      b.trace(p, { c: C.analog, w: 2 });
    };
    names.forEach((t, i) => {
      const x = 8 + i * pitch;
      b.block(x, y, bw, h, t, null, { c: i < 3 ? C.analog : C.accent });
      if (i < 4) b.arrow(x + bw + 2, y + h / 2, x + pitch - 2, y + h / 2, { c: C.analog });
      if (i === 4) b.arrow(x + bw + 2, y + h / 2, x + pitch - 2, y + h / 2, { c: C.accent, w: 3.4, head: 10 });
      const cx = x + bw / 2;
      if (i === 0) sine(cx, 138, 4);
      if (i === 1 || i === 2) sine(cx, 138, 13);
      if (i === 3) {
        const st = [];
        for (let k = 0; k < 16; k++) {
          const v = 13 * Math.sin(((k + 0.5) / 16) * Math.PI * 4);
          st.push([cx - 30 + k * 3.75, 138 - v], [cx - 30 + (k + 1) * 3.75, 138 - v]);
        }
        b.trace(st, { c: C.accent, w: 2 });
      }
      if (i === 4) b.text(cx, 143, '1011 0110', { sz: 13, b: 1, mono: 1, c: C.accent });
      if (notes[i]) b.text(cx, 176, notes[i], { sz: 12.5, c: C.muted });
    });
    const x3 = 8 + 3 * pitch + bw / 2, x4 = 8 + 4 * pitch + bw / 2;
    b.wire([[x3, 28], [x4, 28]], { c: C.muted, w: 1.6 });
    b.arrow(x3, 28, x3, y - 2, { c: C.muted, w: 1.6, head: 7 });
    b.arrow(x4, 28, x4, y - 2, { c: C.muted, w: 1.6, head: 7 });
    b.text((x3 + x4) / 2, 20, 'sampling clock, f_{s}', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* The alias example: three inputs on a frequency axis (given), and the folding plot with the answers (solved). */
  const FS = 8;
  const seen = (f) => Math.abs(f - FS * Math.round(f / FS));
  function aliasGivenSvg() {
    const b = F(680, 176, 'Frequency axis from 0 to 12 kilohertz for a converter that samples at 8 kilohertz. Half the sampling rate, 4 kilohertz, is marked; the band below it is shaded. Three input frequencies are drawn as lines at 3, 5 and 9.5 kilohertz: the first is inside the shaded band and the other two are above it');
    const C = b.C;
    const X = (f) => 46 + f * 49, y0 = 128;
    b.rect(X(0), 44, X(4) - X(0), y0 - 44, { c: 'none', fill: C.good, fop: 0.14 });
    b.text(X(0) + 8, 62, 'below f_{s} / 2:', { a: 'l', sz: 12.5, b: 1, c: C.good });
    b.text(X(0) + 8, 78, 'captured correctly', { a: 'l', sz: 12.5, b: 1, c: C.good });
    b.line(X(0), y0, X(12) + 14, y0, { c: C.ink, w: 1.6 });
    for (let f = 0; f <= 12; f += 2) {
      b.line(X(f), y0, X(f), y0 + 5, { c: C.ink, w: 1.4 });
      b.text(X(f), y0 + 20, String(f), { sz: 12, c: C.muted });
    }
    b.text(X(12) + 14, y0 + 38, 'frequency, kHz', { a: 'r', sz: 12, c: C.muted });
    [[4, 'f_{s} / 2 = 4 kHz'], [8, 'f_{s} = 8 kHz']].forEach(([f, s]) => {
      b.line(X(f), 30, X(f), y0, { c: C.muted, w: 1.5, dash: '5 4' });
      b.text(X(f) + 6, 36, s, { a: 'l', sz: 12.5, c: C.muted });
    });
    [3, 5, 9.5].forEach((f) => {
      b.line(X(f), y0, X(f), 88, { c: C.analog, w: 4 });
      b.text(X(f) + (f === 3 ? 6 : 0), 80, f + ' kHz', { sz: 13, b: 1, c: C.analog });
    });
    return b.svg();
  }
  function aliasSolvedSvg() {
    const b = F(680, 300, 'Plot of the frequency that appears in the samples against the input frequency, for a sampling rate of 8 kilohertz. The line rises from 0 to 4 kilohertz at an input of 4 kilohertz, folds back down to 0 at 8 kilohertz and rises again to 4 at 12 kilohertz. An input of 3 kilohertz appears as 3 kilohertz, an input of 5 kilohertz also appears as 3 kilohertz, and an input of 9.5 kilohertz appears as 1.5 kilohertz');
    const C = b.C;
    const P = b.plot({ x: 70, y: 26, w: 580, h: 210, x0: 0, x1: 12, y0: 0, y1: 4.8 });
    b.rect(P.X(0), P.Y(4.8), P.X(4) - P.X(0), P.Y(0) - P.Y(4.8), { c: 'none', fill: C.good, fop: 0.12 });
    P.yticks([0, 1, 2, 3, 4]);
    P.xticks([0, 2, 4, 6, 8, 10, 12]);
    P.axes();
    b.vtext(22, P.Y(2.4), 'frequency in the samples, kHz');
    b.text(P.X(12), P.Y(0) + 40, 'input frequency, kHz', { a: 'r', sz: 12, c: C.muted });
    P.path([[0, 0], [4, 4], [8, 0], [12, 4]], { c: C.accent, w: 2.6 });
    b.text(P.X(4), P.Y(4) - 8, 'f_{s} / 2', { sz: 12.5, c: C.muted });
    b.text(P.X(8), P.Y(0.85), 'f_{s}', { sz: 12.5, c: C.muted });
    [[3, '3 kHz stays 3 kHz', -10, 'r'], [5, '5 kHz folds to 3 kHz', 10, 'l'], [9.5, '', 0, 'l']].forEach(([f, s, dx, a]) => {
      const v = seen(f);
      b.wire([[P.X(f), P.Y(0)], [P.X(f), P.Y(v)]], { c: C.analog, w: 1.5, dash: '4 3' });
      b.wire([[P.X(0), P.Y(v)], [P.X(f), P.Y(v)]], { c: C.analog, w: 1.5, dash: '4 3' });
      b.circle(P.X(f), P.Y(v), 5, { c: C.analog, w: 2, fill: C.bg });
      if (s) b.text(P.X(f) + dx, P.Y(v) - 9, s, { a, sz: 13, b: 1, c: C.analog });
    });
    b.text(P.X(9.5) + 12, P.Y(1.5) + 21, '9.5 kHz folds', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(P.X(9.5) + 12, P.Y(1.5) + 38, 'to 1.5 kHz', { a: 'l', sz: 13, b: 1, c: C.analog });
    return b.svg();
  }

  /* The anti-aliasing filter for audio sampled at 44.1 kHz: pass to 20 kHz, be gone by 22.05 kHz. */
  function antiAliasSvg() {
    const b = F(720, 300, 'Gain of an anti-aliasing filter against frequency for audio sampled at 44.1 kilohertz. The audio band reaches 20 kilohertz; half the sampling rate is 22.05 kilohertz. The filter gain stays at 1 up to 20 kilohertz and must fall to almost nothing in the 2.05 kilohertz that remain before 22.05 kilohertz. Everything above that line would fold back into the band if it reached the sampler');
    const C = b.C;
    const P = b.plot({ x: 62, y: 44, w: 630, h: 190, x0: 0, x1: 50, y0: 0, y1: 1.2 });
    const g = (f) => 1 / Math.sqrt(1 + Math.pow(f / 21, 100));
    b.rect(P.X(0), P.Y(1.2), P.X(20) - P.X(0), P.Y(0) - P.Y(1.2), { c: 'none', fill: C.accent, fop: 0.1 });
    b.rect(P.X(22.05), P.Y(1.2), P.X(50) - P.X(22.05), P.Y(0) - P.Y(1.2), { c: 'none', fill: C.bad, fop: 0.08 });
    P.yticks([0, 0.5, 1]);
    P.xticks([0, 10, 20, 30, 40, 50], null, { grid: false });
    P.axes();
    b.vtext(18, P.Y(0.6), 'filter gain');
    b.text(P.X(50), P.Y(0) + 40, 'frequency, kHz', { a: 'r', sz: 12, c: C.muted });
    P.curve(g, 0, 50, { c: C.good, w: 2.6, n: 1000 });
    [[22.05, 'f_{s} / 2 = 22.05 kHz'], [44.1, 'f_{s} = 44.1 kHz']].forEach(([f, s]) => {
      b.line(P.X(f), P.Y(1.2) - 14, P.X(f), P.Y(0), { c: C.muted, w: 1.5, dash: '5 4' });
      b.text(P.X(f) + 6, P.Y(1.2) - 6, s, { a: 'l', sz: 12.5, c: C.muted });
    });
    b.text(P.X(10), P.Y(0.5), 'audio band:', { sz: 13, b: 1, c: C.accent });
    b.text(P.X(10), P.Y(0.5) + 17, 'pass it all, up to 20 kHz', { sz: 13, b: 1, c: C.accent });
    b.text(P.X(36), P.Y(0.62), 'anything up here would fold', { sz: 13, b: 1, c: C.bad });
    b.text(P.X(36), P.Y(0.62) + 17, 'back into the band: remove it', { sz: 13, b: 1, c: C.bad });
    b.arrow(P.X(27.5), P.Y(1.02), P.X(21.4), P.Y(0.8), { c: C.good, w: 1.5, head: 6 });
    b.text(P.X(27.8), P.Y(1.02) + 4, 'only 2.05 kHz for the filter to fall', { a: 'l', sz: 12.5, b: 1, c: C.good });
    return b.svg();
  }

  /* Sample-and-hold: switch, hold capacitor, follower; and a computed track/hold waveform with droop. */
  function shSvg() {
    const b = F(760, 276, 'Sample-and-hold. Left, the circuit: the input passes through a switch to a hold capacitor that goes to ground, and a voltage follower copies the capacitor voltage to the ADC. Right, the waveforms: while the switch is closed the output tracks the input; when it opens the output holds the value it had, drooping very slightly, while the ADC converts; then it tracks again');
    const C = b.C;
    b.panel(8, 8, 306, 260, 'The circuit');
    const y = 110;
    b.term(34, y);
    b.text(34, y - 14, 'V_{in}', { sz: 13.5, b: 1, c: C.analog });
    b.line(38.5, y, 56, y);
    b.sw(56, y, 104, y, { open: true, len: 34 });
    b.line(104, y, 200, y);
    b.text(80, y - 26, 'switch', { sz: 12.5, c: C.muted });
    b.line(80, y + 8, 80, y + 44, { c: C.accent, w: 1.5, dash: '4 3' });
    b.text(80, y + 60, 'track / hold', { sz: 12.5, b: 1, c: C.accent });
    b.text(80, y + 76, 'command', { sz: 12.5, c: C.muted });
    b.dot(136, y);
    b.cap(136, y, 136, y + 62);
    b.gnd(136, y + 62);
    b.text(152, y + 36, 'C_{H}', { a: 'l', sz: 13.5, b: 1 });
    const oa = b.opamp(200, y + 18.9, { h: 70, plusTop: true });
    const xo = 280, yo = oa.out[1];
    b.wire([[oa.inv[0], oa.inv[1]], [188, oa.inv[1]], [188, y + 80], [xo, y + 80], [xo, yo]]);
    b.line(oa.out[0], yo, 294, yo);
    b.dot(xo, yo);
    b.term(298.5, yo);
    b.text(284, yo - 14, 'to ADC', { sz: 12.5, b: 1, c: C.accent });
    b.text(214, 240, 'follower: does not drain C_{H}', { sz: 12.5, c: C.muted });
    // waveforms
    b.panel(322, 8, 430, 260, 'Track, then hold');
    const P = b.plot({ x: 346, y: 52, w: 386, h: 150, x0: 0, x1: 1, y0: -1.25, y1: 1.25 });
    const vin = (t) => Math.sin(2 * Math.PI * 1.15 * t + 0.4);
    const holds = [[0.2, 0.44], [0.6, 0.84]];
    holds.forEach(([a, e]) => {
      b.rect(P.X(a), P.Y(1.25), P.X(e) - P.X(a), P.Y(-1.25) - P.Y(1.25), { c: 'none', fill: C.accent, fop: 0.1 });
      b.text(P.X((a + e) / 2), P.Y(-1.25) + 18, 'hold', { sz: 12.5, b: 1, c: C.accent });
      b.text(P.X((a + e) / 2), vin(a) > 0 ? P.Y(-1.25) - 9 : P.Y(1.25) + 16, 'ADC converts', { sz: 12, c: C.muted });
    });
    [0.1, 0.52, 0.92].forEach((t) => b.text(P.X(t), P.Y(-1.25) + 18, 'track', { sz: 12.5, c: C.muted }));
    b.line(P.X(0), P.Y(-1.25), P.X(1), P.Y(-1.25), { c: C.ink, w: 1.6 });
    P.curve(vin, 0, 1, { c: C.analog, w: 1.6, dash: '5 4' });
    const out = [];
    for (let k = 0; k <= 500; k++) {
      const t = k / 500;
      const hd = holds.find(([a, e]) => t >= a && t < e);
      out.push([t, hd ? vin(hd[0]) - 0.07 * ((t - hd[0]) / (hd[1] - hd[0])) : vin(t)]);
    }
    P.path(out, { c: C.accent, w: 2.6 });
    b.text(P.X(0.43), P.Y(vin(0.2) - 0.07) + 19, 'droop', { a: 'r', sz: 12.5, c: C.muted });
    b.text(346, 252, 'dashed: the input', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(492, 252, 'solid: the output to the ADC', { a: 'l', sz: 12.5, b: 1, c: C.accent });
    return b.svg();
  }

  /* Quantization of a 3-bit rounding converter: the transfer staircase and the sawtooth error under it. */
  function quantSvg() {
    const b = F(640, 404, 'Two plots for a 3-bit converter that rounds to the nearest level. Top: the output code against the input voltage is a staircase that crosses the straight ideal line in the middle of every tread. Bottom: the quantization error, the level minus the input, is a sawtooth that swings between plus half an LSB and minus half an LSB and is zero in the middle of every tread');
    const C = b.C;
    const P = b.plot({ x: 96, y: 34, w: 510, h: 196, x0: 0, x1: 7.5, y0: -0.4, y1: 7.6 });
    P.yticks([0, 1, 2, 3, 4, 5, 6, 7], (v) => K.bin(v, 3));
    P.xticks([0, 1, 2, 3, 4, 5, 6, 7], null, { grid: false });
    b.line(P.X(0), P.Y(-0.4), P.X(7.5), P.Y(-0.4), { c: C.ink, w: 1.6 });
    b.line(P.X(0), P.Y(-0.4), P.X(0), P.Y(7.6), { c: C.ink, w: 1.6 });
    b.line(P.X(0), P.Y(0), P.X(7.5), P.Y(7.5), { c: C.muted, w: 1.6, dash: '5 4' });
    const st = [[0, 0]];
    for (let k = 0; k < 7; k++) st.push([k + 0.5, k], [k + 0.5, k + 1]);
    st.push([7.5, 7]);
    P.path(st, { c: C.accent, w: 2.6 });
    b.text(P.X(0) + 10, P.Y(7.6) + 12, 'output code', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(P.X(4.6), P.Y(6.9), 'the input itself', { a: 'r', sz: 12.5, c: C.muted });
    b.vtext(24, P.Y(3.6), 'code');
    // error
    const E = b.plot({ x: 96, y: 274, w: 510, h: 80, x0: 0, x1: 7.5, y0: -0.8, y1: 0.8 });
    b.rect(E.X(0), E.Y(0.5), E.X(7.5) - E.X(0), E.Y(-0.5) - E.Y(0.5), { c: 'none', fill: C.good, fop: 0.14 });
    E.yticks([-0.5, 0, 0.5], (v) => (v ? (v > 0 ? '+' : MINUS) + '½ LSB' : '0'));
    b.line(E.X(0), E.Y(0), E.X(7.5), E.Y(0), { c: C.ink, w: 1.4 });
    b.line(E.X(0), E.Y(-0.8), E.X(0), E.Y(0.8), { c: C.ink, w: 1.6 });
    const er = [[0, 0]];
    for (let k = 0; k < 7; k++) er.push([k + 0.5, -0.5], [k + 0.5, 0.5]);
    er.push([7.5, -0.5]);
    E.path(er, { c: C.analog, w: 2.4 });
    b.text(E.X(0) + 10, E.Y(0.8) - 8, 'quantization error = level ' + MINUS + ' input', { a: 'l', sz: 13, b: 1, c: C.analog });
    [0, 1, 2, 3, 4, 5, 6, 7].forEach((v) => b.text(E.X(v), E.Y(-0.8) + 18, String(v), { sz: 12, c: C.muted }));
    b.text(E.X(7.5), E.Y(-0.8) + 38, 'input voltage, in LSB (V_{ref} / 8 each)', { a: 'r', sz: 12, c: C.muted });
    return b.svg();
  }

  /* Counter-ramp and tracking converters: the loop of comparator, counter and DAC, and the two DAC waveforms (simulated). */
  function countingSvg() {
    const b = F(760, 316, 'Counting converters. Left, the loop: a comparator compares the input with the output of a DAC; its decision goes to a counter driven by a clock; the count goes to the DAC and is also the result. Middle, the counter-ramp type: the DAC voltage climbs one step per clock from zero until it passes the input, here after 10 clocks, and stops. Right, the tracking type: the DAC voltage steps up or down every clock, toggles around a steady input, and needs many clocks to catch up after the input jumps');
    const C = b.C;
    b.panel(8, 8, 246, 300, 'The loop');
    const oa = b.opamp(66, 96, { h: 58, plusTop: true });
    b.term(28, oa.non[1]);
    b.line(32.5, oa.non[1], oa.non[0], oa.non[1]);
    b.text(27, oa.non[1] + 22, 'V_{in}', { sz: 13.5, b: 1, c: C.analog });
    b.block(152, 68, 88, 56, 'counter', 'n bits', { c: C.accent });
    b.arrow(oa.out[0], 96, 150, 96, {});
    b.text(22, 48, 'is V_{DAC} below V_{in}?', { a: 'l', sz: 12.5, c: C.muted });
    b.arrow(196, 36, 196, 66, { c: C.muted, w: 1.6, head: 7 });
    b.text(204, 48, 'clock', { a: 'l', sz: 12.5, c: C.muted });
    b.block(152, 180, 88, 44, 'DAC', null, { c: C.accent });
    b.arrow(196, 124, 196, 178, { c: C.accent, w: 3.4, head: 10 });
    b.text(206, 156, 'count', { a: 'l', sz: 12, c: C.muted });
    b.wire([[152, 202], [46, 202], [46, oa.inv[1]], [oa.inv[0], oa.inv[1]]]);
    b.text(98, 194, 'V_{DAC}', { sz: 13, b: 1, c: C.accent });
    b.text(131, 256, 'comparator, counter, DAC:', { sz: 12.5, c: C.muted });
    b.text(131, 272, 'the count is the result', { sz: 12.5, c: C.muted });
    // counter ramp
    b.panel(262, 8, 240, 300, 'Counter-ramp');
    b.text(276, 48, 'from zero until it passes V_{in}', { a: 'l', sz: 12, c: C.muted });
    const P = b.plot({ x: 300, y: 64, w: 184, h: 196, x0: 0, x1: 16, y0: 0, y1: 16 });
    P.yticks([0, 8, 16], (v) => (v === 16 ? 'V_{ref}' : v ? '½' : '0'));
    P.xticks([0, 4, 8, 12, 16], null, { grid: false });
    P.axes();
    const vin = 9.4;
    b.line(P.X(0), P.Y(vin), P.X(16), P.Y(vin), { c: C.analog, w: 2 });
    b.text(P.X(0.4), P.Y(vin) - 7, 'V_{in}', { a: 'l', sz: 13, b: 1, c: C.analog });
    const ramp = [];
    let n = 0;
    while (n <= vin) {
      ramp.push([n, n], [n + 1, n]);
      n++;
    }
    ramp.push([n, n], [16, n]);
    P.path(ramp, { c: C.accent, w: 2.4 });
    b.circle(P.X(n), P.Y(n), 4.5, { c: C.accent, w: 2, fill: C.bg });
    b.text(P.X(n) + 4, P.Y(n) - 10, 'stop: count ' + n, { sz: 12.5, b: 1, c: C.accent });
    b.text(P.X(16), P.Y(0) + 38, 'clocks', { a: 'r', sz: 12, c: C.muted });
    // tracking
    b.panel(510, 8, 242, 300, 'Tracking');
    b.text(524, 48, 'one step up or down on every clock', { a: 'l', sz: 12, c: C.muted });
    const T = b.plot({ x: 548, y: 64, w: 186, h: 196, x0: 0, x1: 40, y0: 0, y1: 16 });
    T.yticks([0, 8, 16], (v) => (v === 16 ? 'V_{ref}' : v ? '½' : '0'));
    T.xticks([0, 10, 20, 30, 40], null, { grid: false });
    T.axes();
    const vt = (t) => (t < 10 ? 4.4 : t < 26 ? 12.6 : 12.6 - 0.22 * (t - 26));
    const inp = [];
    for (let k = 0; k <= 400; k++) inp.push([k / 10, vt(k / 10)]);
    T.path(inp, { c: C.analog, w: 2 });
    let d = 4;
    const tr = [];
    for (let k = 0; k < 40; k++) {
      tr.push([k, d], [k + 1, d]);
      d += d < vt(k + 1) ? 1 : -1;
    }
    T.path(tr, { c: C.accent, w: 2.4 });
    b.text(T.X(1), T.Y(4.4) + 22, 'toggles ±1 LSB', { a: 'l', sz: 12.5, c: C.muted });
    b.text(T.X(20.5), T.Y(7.4), 'slow after', { a: 'l', sz: 12.5, c: C.muted });
    b.text(T.X(20.5), T.Y(7.4) + 15, 'a jump', { a: 'l', sz: 12.5, c: C.muted });
    b.text(T.X(40), T.Y(0) + 38, 'clocks', { a: 'r', sz: 12, c: C.muted });
    return b.svg();
  }

  /* The SAR example as a decision tree: four trials, one path, sixteen possible results. */
  function sarTreeSvg() {
    const b = F(760, 372, 'Binary decision tree of a 4-bit successive-approximation conversion with a 10 volt reference and an input of 6.3 volts. First trial 5.000 volts: the input is above it, keep the bit and go right. Second trial 7.500 volts: the input is below, clear the bit and go left. Third trial 6.250 volts: above, keep, go right. Fourth trial 6.875 volts: below, clear, go left. The path ends on the result 1010, the tenth of sixteen codes, whose range from 6.25 to 6.875 volts contains the input');
    const C = b.C;
    const vinV = 6.3, lsb = 0.625;
    const lx = (j) => 44 + j * 44.8;
    const ys = [40, 104, 168, 232], yL = 300;
    // the path: index of the node used on each level, and the decisions
    const path = [];
    let idx = 0;
    for (let L = 1; L <= 4; L++) {
      const trial = (2 * idx + 1) << (4 - L);
      const keep = vinV >= trial * lsb;
      path.push({ idx, keep });
      idx = 2 * idx + (keep ? 1 : 0);
    }
    const leaf = idx;
    const nx = (L, i) => {
      const span = 16 >> (L - 1);
      return (lx(i * span) + lx(i * span + span - 1)) / 2;
    };
    // edges first
    for (let L = 1; L <= 4; L++) {
      for (let i = 0; i < 1 << (L - 1); i++) {
        const here = path[L - 1].idx === i;
        [0, 1].forEach((ch) => {
          const on = here && path[L - 1].keep === !!ch;
          const x2 = L < 4 ? nx(L + 1, 2 * i + ch) : lx(2 * i + ch);
          const y2 = L < 4 ? ys[L] - 13 : yL - 14;
          b.line(nx(L, i), ys[L - 1] + (here ? 29 : 13), x2, y2, { c: on ? C.accent : C.line, w: on ? 3 : 1.5 });
        });
      }
    }
    for (let L = 1; L <= 4; L++) {
      for (let i = 0; i < 1 << (L - 1); i++) {
        const on = path[L - 1].idx === i;
        const trial = (2 * i + 1) << (4 - L);
        const x = nx(L, i), w = on ? 78 : 66;
        b.rect(x - w / 2, ys[L - 1] - 13, w, on ? 42 : 26, { c: on ? C.accent : C.line, w: on ? 2 : 1.4, fill: C.panel, r: 6 });
        b.text(x, ys[L - 1] + 4.5, K.v(trial * lsb, 3), { sz: 12.5, b: on, c: on ? C.ink : C.muted });
        if (on) {
          const keep = path[L - 1].keep;
          b.text(x, ys[L - 1] + 21, keep ? 'above: 1' : 'below: 0', { sz: 12.5, b: 1, c: keep ? C.good : C.bad });
        }
      }
    }
    for (let j = 0; j < 16; j++) {
      const on = j === leaf;
      if (on) b.rect(lx(j) - 21, yL - 14, 42, 26, { c: C.accent, w: 2, fill: C.accent, fop: 0.16, r: 5 });
      b.text(lx(j), yL + 4.5, K.bin(j, 4), { sz: 12.5, mono: 1, b: on, c: on ? C.accent : C.muted });
    }
    // the voltage axis under the leaves: each leaf is one LSB wide
    const ax = (v) => lx(v / lsb - 0.5);
    b.line(ax(0), yL + 22, ax(10), yL + 22, { c: C.ink, w: 1.5 });
    [0, 2.5, 5, 7.5, 10].forEach((v) => {
      b.line(ax(v), yL + 22, ax(v), yL + 28, { c: C.ink, w: 1.4 });
      b.text(ax(v), yL + 44, v + ' V', { sz: 12, c: C.muted });
    });
    b.arrow(ax(vinV), yL + 50, ax(vinV), yL + 25, { c: C.analog, w: 2, head: 8 });
    b.text(ax(vinV), yL + 66, 'V_{in} = 6.3 V', { sz: 13, b: 1, c: C.analog });
    b.text(14, 26, 'Each row is one clock: the DAC tries a voltage.', { a: 'l', sz: 12.5, b: 1 });
    b.text(14, 43, 'Input above it: keep the bit, go right.', { a: 'l', sz: 12.5, c: C.muted });
    b.text(14, 59, 'Input below it: clear the bit, go left.', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* Why a run-up of one whole line cycle removes hum: the area under 300 mV of 60 Hz hum over 16.67 ms and over 15 ms. */
  function humSvg() {
    const b = F(760, 290, 'Two plots of 300 millivolts of 60 hertz hum during the run-up of a dual-slope converter. Left, the run-up lasts 16.67 milliseconds, one whole cycle: the area above zero equals the area below zero, so the hum adds nothing to the average. Right, the run-up lasts 15 milliseconds: part of a cycle is missing, the areas no longer cancel, and the hum shifts the average by 33 millivolts for the phase drawn');
    const C = b.C;
    const w = 2 * Math.PI * 60, ph = (-72 * Math.PI) / 180;
    const hum = (t) => 300 * Math.sin(w * t * 1e-3 + ph);
    [[16.667, 'Run-up = 16.67 ms: one whole cycle'], [15, 'Run-up = 15 ms: not a whole cycle']].forEach(([T1, title], i) => {
      const x = 8 + i * 376;
      b.panel(x, 8, 368, 274, title);
      const P = b.plot({ x: x + 62, y: 50, w: 286, h: 150, x0: 0, x1: 20, y0: -380, y1: 380 });
      // areas above and below zero, up to the end of the run-up
      const up = [[0, 0]], dn = [[0, 0]];
      for (let k = 0; k <= 300; k++) {
        const t = (k / 300) * T1, v = hum(t);
        up.push([t, Math.max(0, v)]);
        dn.push([t, Math.min(0, v)]);
      }
      up.push([T1, 0]);
      dn.push([T1, 0]);
      b.poly(up.map((p) => [P.X(p[0]), P.Y(p[1])]), { c: 'none', fill: C.analog, fop: 0.35 });
      b.poly(dn.map((p) => [P.X(p[0]), P.Y(p[1])]), { c: 'none', fill: C.accent, fop: 0.3 });
      P.yticks([-300, 0, 300], (v) => (v ? (v > 0 ? '+' : MINUS) + '300' : '0'));
      P.xticks([0, 5, 10, 15, 20], null, { grid: false, zero: false });
      P.axes({ zero: true });
      P.curve(hum, 0, 20, { c: C.ink, w: 2, n: 300 });
      b.line(P.X(T1), P.Y(380), P.X(T1), P.Y(-380), { c: C.muted, w: 1.5, dash: '5 4' });
      b.text(P.X(T1) - 6, P.Y(380) + 11, 'run-up ends', { a: 'r', sz: 12, c: C.muted });
      b.vtext(x + 16, P.Y(0), 'hum, mV');
      b.text(P.X(20), P.Y(-380) + 38, 'time, ms', { a: 'r', sz: 12, c: C.muted });
      const avg = (300 * (Math.cos(ph) - Math.cos(w * T1 * 1e-3 + ph))) / (w * T1 * 1e-3);
      const r = Math.round(avg);
      b.text(x + 184, 262, r === 0 ? 'the two areas cancel: hum adds 0 mV' : 'areas unequal: hum adds ' + (r > 0 ? '+' : MINUS) + Math.abs(r) + ' mV here', { sz: 13, b: 1, c: r === 0 ? C.good : C.bad });
    });
    return b.svg();
  }

  /* First-order sigma-delta loop and its simulated bit stream for one cycle of a sine. */
  function sigmaDeltaSvg() {
    const b = F(760, 346, 'Sigma-delta converter. Top, the loop: the input minus the fed-back output of a 1-bit DAC goes to an integrator, then to a comparator clocked at a fast rate; the stream of single bits from the comparator feeds the 1-bit DAC and a digital filter that averages it into n-bit samples. Bottom: one cycle of a sine wave at the input and the bit stream it produces over 64 clocks: mostly ones while the input is high, mostly zeros while it is low, and alternating ones and zeros when it is near the middle');
    const C = b.C;
    const y = 62;
    b.term(26, y);
    b.text(26, y - 14, 'V_{in}', { sz: 13.5, b: 1, c: C.analog });
    b.arrow(30.5, y, 66, y, { c: C.analog });
    b.circle(82, y, 15, { c: C.ink, fill: C.panel });
    b.text(82, y + 5.5, 'Σ', { sz: 15, b: 1 });
    b.text(60, y - 9, '+', { sz: 14, b: 1 });
    b.text(96, y + 30, MINUS, { sz: 15, b: 1 });
    b.arrow(97, y, 128, y, {});
    b.block(130, y - 26, 110, 52, 'integrator', null, {});
    b.arrow(240, y, 272, y, {});
    b.block(274, y - 26, 120, 52, 'comparator', '1 bit', { c: C.accent });
    b.arrow(334, 12, 334, y - 28, { c: C.muted, w: 1.6, head: 7 });
    b.text(342, 22, 'fast clock', { a: 'l', sz: 12.5, c: C.muted });
    b.arrow(394, y, 500, y, { c: C.accent });
    b.text(447, y - 9, 'bit stream', { sz: 12.5, b: 1, c: C.accent });
    b.block(502, y - 26, 126, 52, 'digital filter', 'averages', { c: C.accent });
    b.arrow(628, y, 668, y, { c: C.accent, w: 3.4, head: 10 });
    b.text(674, y - 3, 'n-bit', { a: 'l', sz: 12.5, b: 1, c: C.accent });
    b.text(674, y + 13, 'samples', { a: 'l', sz: 12.5, b: 1, c: C.accent });
    b.dot(430, y, { c: C.accent });
    b.wire([[430, y], [430, 128]], { c: C.accent });
    b.arrow(430, 128, 312, 128, { c: C.accent });
    b.block(214, 110, 96, 36, '1-bit DAC', null, { c: C.accent });
    b.wire([[214, 128], [82, 128]], {});
    b.arrow(82, 128, 82, y + 16, {});
    // input and bit stream
    const P = b.plot({ x: 70, y: 176, w: 640, h: 84, x0: 0, x1: 64, y0: -1.1, y1: 1.1 });
    const xin = (k) => 0.8 * Math.sin((2 * Math.PI * k) / 64);
    b.line(P.X(0), P.Y(0), P.X(64), P.Y(0), { c: C.muted, w: 1.2 });
    b.line(P.X(0), P.Y(-1.1), P.X(0), P.Y(1.1), { c: C.ink, w: 1.6 });
    P.curve(xin, 0, 64, { c: C.analog, w: 2.4 });
    b.text(P.X(0) - 8, P.Y(0.8) + 4, 'high', { a: 'r', sz: 12, c: C.muted });
    b.text(P.X(0) - 8, P.Y(-0.8) + 4, 'low', { a: 'r', sz: 12, c: C.muted });
    b.text(P.X(31), P.Y(0.75), 'input', { a: 'l', sz: 13, b: 1, c: C.analog });
    const bits = [];
    let v = 0;
    for (let k = 0; k < 64; k++) {
      const out = v >= 0 ? 1 : -1;
      bits.push(out > 0 ? 1 : 0);
      v += xin(k + 0.5) - out;
    }
    b.digi(P.X(0), 302, bits, 10, 22, { c: C.accent, w: 2 });
    b.text(P.X(0) - 8, 284, '1', { a: 'r', sz: 12, mono: 1, c: C.muted });
    b.text(P.X(0) - 8, 306, '0', { a: 'r', sz: 12, mono: 1, c: C.muted });
    b.text(P.X(0), 332, 'bit stream: the share of 1s follows the input', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(P.X(64), 332, '64 clocks', { a: 'r', sz: 12, c: C.muted });
    return b.svg();
  }

  /* Rough territory of the converter families: resolution against sample rate (log scale), from the table's ranges. */
  function adcMapSvg() {
    const b = F(720, 372, 'Map of converter families with resolution in bits across and sample rate, on a logarithmic scale from 1 sample per second to 10 gigasamples per second, upward. Flash converters are at the top left: 4 to 8 bits, tens of megasamples to gigasamples per second. Successive-approximation converters are in the middle: 8 to 18 bits, about 10 kilosamples to a few megasamples per second. Tracking and counter converters sit below them at 8 to 12 bits. Sigma-delta converters reach furthest to the right, 16 to 24 bits, at moderate rates. Dual-slope converters are at the bottom, 12 to 20 bits at a few readings per second');
    const C = b.C;
    const P = b.plot({ x: 86, y: 18, w: 606, h: 296, x0: 3, x1: 25, y0: -0.3, y1: 10 });
    P.yticks([0, 3, 6, 9], (v) => ({ 0: '1 S/s', 3: '1 kS/s', 6: '1 MS/s', 9: '1 GS/s' }[v]));
    P.xticks([4, 8, 12, 16, 20, 24]);
    P.axes();
    b.text(P.X(25), P.Y(-0.3) + 40, 'resolution, bits', { a: 'r', sz: 12, c: C.muted });
    b.vtext(16, P.Y(4.8), 'sample rate');
    const zone = (b0, b1, r0, r1, col, name, sub, tx, ty) => {
      b.rect(P.X(b0), P.Y(r1), P.X(b1) - P.X(b0), P.Y(r0) - P.Y(r1), { c: col, w: 2, fill: col, fop: 0.14, r: 8 });
      String(name).split('\n').forEach((ln, k) => b.text(tx == null ? P.X((b0 + b1) / 2) : tx, (ty == null ? P.Y((r0 + r1) / 2) - 2 : ty) + k * 16, ln, { sz: 13.5, b: 1, c: col }));
      if (sub) b.text(tx == null ? P.X((b0 + b1) / 2) : tx, (ty == null ? P.Y((r0 + r1) / 2) - 2 : ty) + 16, sub, { sz: 12, c: C.muted });
    };
    zone(4, 8, 7, 9.7, C.analog, 'Flash', 'fastest');
    zone(8, 18, 4, 6.7, C.accent, 'SAR', 'the all-rounder', P.X(12.4));
    zone(8, 12, 2, 4, C.muted, 'Tracking,\ncounter', null, P.X(10), P.Y(3) - 3);
    zone(16, 24, 1, 5.3, C.good, 'Sigma-delta', 'most bits', P.X(21), P.Y(3.2));
    zone(12, 20, 0, 1.5, C.field, 'Dual slope', null, P.X(14), P.Y(0.75) + 4);
    return b.svg();
  }

  /* Half-flash (subranging) 8-bit converter as blocks: coarse flash, DAC, subtraction, fine flash. */
  function halfFlashSvg() {
    const b = F(760, 236, 'Block diagram of an 8-bit half-flash converter. The input goes to a first 4-bit flash converter with 15 comparators, which gives the upper 4 bits. Those bits also drive a 4-bit DAC whose output is subtracted from the input. The remainder goes to a second 4-bit flash converter with 15 comparators, which gives the lower 4 bits. The two halves together form the 8-bit result');
    const C = b.C;
    const y1 = 62, y2 = 172;
    b.term(26, y1);
    b.text(26, y1 - 14, 'V_{in}', { sz: 13.5, b: 1, c: C.analog });
    b.arrow(30.5, y1, 108, y1, { c: C.analog });
    b.dot(66, y1, { c: C.analog });
    b.wire([[66, y1], [66, y2]], { c: C.analog });
    b.arrow(66, y2, 420, y2, { c: C.analog });
    b.block(110, y1 - 28, 128, 56, '4-bit flash', '15 comparators', { c: C.accent });
    b.arrow(238, y1, 630, y1, { c: C.accent, w: 3.4, head: 10 });
    b.dot(276, y1, { c: C.accent, r: 5 });
    b.wire([[276, y1], [276, 117]], { c: C.accent, w: 3.4 });
    b.arrow(276, 117, 304, 117, { c: C.accent, w: 3.4, head: 10 });
    b.block(306, 95, 100, 44, '4-bit DAC', null, { c: C.accent });
    b.wire([[406, 117], [436, 117]], { c: C.analog });
    b.arrow(436, 117, 436, y2 - 17, { c: C.analog });
    b.circle(436, y2, 15, { c: C.ink, fill: C.panel });
    b.text(436, y2 + 5.5, 'Σ', { sz: 15, b: 1 });
    b.text(414, y2 - 9, '+', { sz: 14, b: 1 });
    b.text(450, y2 - 20, MINUS, { sz: 15, b: 1 });
    b.arrow(451, y2, 488, y2, { c: C.analog });
    b.text(436, y2 + 38, 'what is left: V_{in} ' + MINUS + ' V_{DAC}', { sz: 12.5, c: C.muted });
    b.block(490, y2 - 28, 128, 56, '4-bit flash', '15 comparators', { c: C.accent });
    b.arrow(618, y2, 630, y2, { c: C.accent, w: 3.4, head: 10 });
    b.rect(632, 26, 120, 184, { c: C.ink, fill: C.panel, r: 8 });
    b.text(692, y1 + 4.5, 'upper 4 bits', { sz: 12.5, c: C.muted });
    b.text(692, 121, '8-bit result', { sz: 13.5, b: 1 });
    b.text(692, y2 + 4.5, 'lower 4 bits', { sz: 12.5, c: C.muted });
    b.text(440, y1 - 10, 'coarse answer', { sz: 12.5, b: 1, c: C.accent });
    return b.svg();
  }

  /* A 3-bit ADC with a missing code: one code too wide, the next never produced. */
  function missingCodeSvg() {
    const b = F(640, 330, 'Output code against input voltage for a 3-bit converter with a fault, drawn over the ideal staircase. Code 010 covers 1.6 LSB of input instead of 1, and the output then jumps straight from 010 to 100: code 011 has no width at all and is never produced, a missing code');
    const C = b.C;
    const P = b.plot({ x: 96, y: 24, w: 510, h: 236, x0: 0, x1: 7.5, y0: -0.4, y1: 7.6 });
    P.yticks([0, 1, 2, 3, 4, 5, 6, 7], (v) => K.bin(v, 3));
    P.xticks([0, 1, 2, 3, 4, 5, 6, 7], null, { grid: false });
    b.line(P.X(0), P.Y(-0.4), P.X(7.5), P.Y(-0.4), { c: C.ink, w: 1.6 });
    b.line(P.X(0), P.Y(-0.4), P.X(0), P.Y(7.6), { c: C.ink, w: 1.6 });
    b.vtext(24, P.Y(3.6), 'output code');
    b.text(P.X(7.5), P.Y(-0.4) + 40, 'input voltage, in LSB', { a: 'r', sz: 12, c: C.muted });
    const idl = [[0, 0]];
    for (let k = 0; k < 7; k++) idl.push([k + 0.5, k], [k + 0.5, k + 1]);
    idl.push([7.5, 7]);
    P.path(idl, { c: C.muted, w: 1.6, dash: '4 3' });
    const th = [0.5, 1.5, 3.1, 3.1, 4.5, 5.5, 6.5];
    const real = [[0, 0]];
    th.forEach((t, k) => real.push([t, k], [t, k + 1]));
    real.push([7.5, 7]);
    P.path(real, { c: C.accent, w: 2.6 });
    b.line(P.X(0), P.Y(3), P.X(7.5), P.Y(3), { c: C.bad, w: 1.4, dash: '2 4' });
    b.text(P.X(3.65), P.Y(3) - 8, 'code 011 is never produced: a missing code', { a: 'l', sz: 13, b: 1, c: C.bad });
    b.dim(P.X(1.5), P.Y(2) + 12, P.X(3.1), P.Y(2) + 12, null, { c: C.analog });
    b.text(P.X(3.1) + 8, P.Y(2) + 16.5, 'code 010 is 1.6 LSB wide (DNL +0.6)', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(P.X(0.3), P.Y(6.9), 'dashed: the ideal staircase', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* The three-line handshake between a processor and an ADC, as a timing diagram. */
  function handshakeSvg() {
    const b = F(720, 300, 'Timing diagram of the handshake between a processor and an ADC. One: the processor pulses start-of-conversion high. The end-of-conversion line then goes low while the ADC is busy. Two: when the result is ready, end-of-conversion goes high again. Three: the processor raises output-enable, and only during that pulse does the ADC drive the result onto the data bus; before and after it the bus outputs are in the high-impedance state');
    const C = b.C;
    const x0 = 118, x1 = 700, hgt = 24;
    const row = (name, sub, yLow, edges, startHigh, col) => {
      b.text(x0 - 14, yLow - 8, name, { a: 'r', sz: 13.5, b: 1 });
      if (sub) b.text(x0 - 14, yLow + 8, sub, { a: 'r', sz: 12, c: C.muted });
      let lv = startHigh ? 1 : 0;
      const pts = [[x0, yLow - lv * hgt]];
      edges.forEach((x) => {
        pts.push([x - 3, yLow - lv * hgt]);
        lv = 1 - lv;
        pts.push([x + 3, yLow - lv * hgt]);
      });
      pts.push([x1, yLow - lv * hgt]);
      b.trace(pts, { c: col || C.accent, w: 2.4 });
    };
    const tS = 170, tS2 = 204, tB = 214, tE = 470, tO = 520, tO2 = 610;
    row('SOC', 'from processor', 70, [tS, tS2], false);
    row('EOC', 'from ADC', 130, [tB, tE], true, C.analog);
    row('OE', 'from processor', 190, [tO, tO2], false);
    // data bus
    const yd = 244;
    b.text(x0 - 14, yd - 2, 'Data', { a: 'r', sz: 13.5, b: 1 });
    b.text(x0 - 14, yd + 14, 'from ADC', { a: 'r', sz: 12, c: C.muted });
    b.line(x0, yd, tO + 4, yd, { c: C.muted, w: 1.8, dash: '5 4' });
    b.line(tO2 + 12, yd, x1, yd, { c: C.muted, w: 1.8, dash: '5 4' });
    b.poly([[tO + 4, yd], [tO + 12, yd - 13], [tO2 + 4, yd - 13], [tO2 + 12, yd], [tO2 + 4, yd + 13], [tO + 12, yd + 13]], { c: C.analog, w: 2.2, fill: C.analog, fop: 0.14 });
    b.text((tO + tO2) / 2 + 8, yd + 4.5, 'result', { sz: 13, b: 1, c: C.analog });
    b.text(330, yd - 8, 'high-Z: the bus is left alone', { sz: 12.5, c: C.muted });
    // guides and notes
    [[tS, 30], [tE, 92], [tO, 152]].forEach(([x, y]) => b.line(x, y, x, 276, { c: C.line, w: 1.2, dash: '3 3' }));
    b.text(tS + 8, 36, '1. start', { a: 'l', sz: 13, b: 1 });
    b.text(tE + 8, 98, '2. result ready', { a: 'l', sz: 13, b: 1 });
    b.text(tO + 8, 158, '3. read', { a: 'l', sz: 13, b: 1 });
    b.dim(tB, 146, tE, 146, null, { c: C.muted });
    b.text((tB + tE) / 2, 162, 'busy: conversion time', { sz: 12.5, c: C.muted });
    b.arrow(x0, 284, x1, 284, { c: C.muted, w: 1.4, head: 7 });
    b.text(x1, 298, 'time', { a: 'r', sz: 12, c: C.muted });
    return b.svg();
  }

  /* A data acquisition system: conditioned channels, analog multiplexer, sample-and-hold, ADC, processor and its control lines. */
  function dasSvg() {
    const b = F(760, 306, 'A data acquisition system. Four sensors, each with its own amplifier and filter, feed an analog multiplexer, which passes one channel at a time to a sample-and-hold and then to the ADC. The ADC sends its result to the processor over a data bus. The processor sends the channel address to the multiplexer, the hold command to the sample-and-hold and the start-of-conversion and output-enable signals to the ADC, and receives the end-of-conversion signal back');
    const C = b.C;
    const chY = [40, 88, 136, 184];
    chY.forEach((y, i) => {
      b.block(10, y - 19, 118, 38, 'sensor ' + i, 'amp + filter', { c: C.analog, sz: 13 });
      b.arrow(128, y, 166, y, { c: C.analog });
    });
    b.poly([[168, 14], [214, 40], [214, 184], [168, 210]], { c: C.ink, fill: C.panel });
    b.text(191, 108, 'mux', { sz: 13.5, b: 1 });
    b.text(191, 124, 'analog', { sz: 12, c: C.muted });
    const y = 112;
    b.arrow(214, y, 244, y, { c: C.analog });
    b.block(246, y - 28, 92, 56, 'sample\n& hold', null, { c: C.accent });
    b.arrow(338, y, 366, y, { c: C.analog });
    b.block(368, y - 28, 78, 56, 'ADC', null, { c: C.accent });
    b.arrow(446, y, 516, y, { c: C.accent, w: 3.4, head: 10 });
    b.text(480, y - 10, 'data', { sz: 12.5, b: 1, c: C.accent });
    b.block(518, y - 48, 132, 96, 'processor', null, { c: C.accent });
    const yb = y + 48, D = { c: C.accent, w: 1.6, dash: '5 4' }, A = { c: C.accent, w: 1.6, head: 7 };
    // EOC: ADC -> processor
    b.wire([[424, y + 28], [424, 204], [540, 204]], D);
    b.arrow(540, 204, 540, yb + 1, A);
    b.text(482, 198, 'EOC', { sz: 12.5, b: 1 });
    // SOC, OE: processor -> ADC
    b.wire([[566, yb], [566, 230], [392, 230]], D);
    b.arrow(392, 230, 392, y + 29, A);
    b.text(482, 224, 'SOC, OE', { sz: 12.5, b: 1 });
    // hold: processor -> sample-and-hold
    b.wire([[592, yb], [592, 256], [292, 256]], D);
    b.arrow(292, 256, 292, y + 29, A);
    b.text(340, 250, 'hold', { sz: 12.5, b: 1 });
    // channel address: processor -> mux
    b.wire([[618, yb], [618, 282], [191, 282]], D);
    b.arrow(191, 282, 191, 199, A);
    b.text(248, 276, 'channel address', { sz: 12.5, b: 1 });
    return b.svg();
  }

  EL.lesson({
    id: 'adc',
    subcategory: 'conversion',
    title: 'Analog-to-digital converters',
    summary: 'Sampling, aliasing and quantization, and the four ways converters turn a voltage into a number: flash, counting, integrating and successive approximation.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Choose a sampling rate with the Nyquist criterion and predict the alias of a signal sampled too slowly',
      'Explain what a sample-and-hold and an anti-aliasing filter do and where they sit',
      'Calculate quantization error and the ideal SNR of an n-bit converter',
      'Trace a successive-approximation conversion bit by bit and compute its conversion time',
      'Compare flash, tracking, dual-slope, SAR and sigma-delta converters for speed, resolution and noise rejection',
    ],
    references: [
      { book: 'terrell', where: 'Chapter 8, sections 8.1 and 8.4–8.7 (sampling, ADC types, specifications)' },
      { book: 'floyd', where: 'Chapter 21, sections 21-4 Sample-and-Hold Circuits and 21-5 Analog-to-Digital Conversion' },
      { book: 'maini', where: 'Chapter 12, sections 12.8 A/D Converters, 12.9 A/D Converter Specifications (12.9.8 Differential Nonlinearity, 12.9.9 Conversion Time), 12.10 A/D Converter Terminology (12.10.7 Control Lines), 12.11 Types of A/D Converter (12.11.2 Half-Flash), 12.12 Integrated Circuit A/D Converters and 12.13 A/D Converter Applications (12.13.1 Data Acquisition)' },
      { book: 'kleitz', where: 'Chapter 15, sections 15-7 Parallel-Encoded A/D Converters, 15-8 Counter-Ramp A/D Converters, 15-9 Successive-Approximation A/D Conversion, 15-10 Integrated-Circuit A/D Converters and 15-11 Data Acquisition System Application' },
      { book: 'sarkar', where: 'Chapter 6, sections 6.6 Analog to Digital Converter (6.6.1 Sample and Hold), 6.7 A/D Converter Types, 6.8 Microprocessor Compatible A/D Converter 0809 and 6.10 Specification of A/D Converter' },
    ],
    tags: ['ADC', 'sampling', 'Nyquist', 'aliasing', 'quantization', 'SNR', 'flash', 'SAR', 'dual-slope', 'sigma-delta', 'sample-and-hold'],
    blocks: [
      { type: 'text', md:
        'An [[analog-to-digital converter]] does two separate jobs. It **samples** — it looks at the signal at regular instants and ignores everything in between. And it **quantizes** — it rounds each sample to the nearest of $2^n$ levels and reports that level as a number. Each job throws information away in its own way, and most of this lesson is about making sure you only lose what you can afford to.\n\n' +
        'In a real system the converter sits at the end of a chain. The sensor\'s small signal is amplified to fill the converter\'s range, filtered, held still, and converted:' },
      { type: 'figure', svg: chainSvg(), caption: 'A typical acquisition chain. The amplifier makes the signal fill the input range, the filter removes anything the sampler would misread, and the sample-and-hold freezes the input while the ADC works.' },

      { type: 'text', md:
        '## Sampling and the Nyquist rate\n\n' +
        'How often must you look? Think of filming a spinning wheel. At a high frame rate it turns smoothly on screen. Lower the frame rate and at some point the wheel seems to crawl, stop or even turn backward: between frames it turned almost a whole revolution, and the camera cannot tell that from a small turn the other way.\n\n' +
        'Sampled signals behave the same way. The [[sampling theorem]] says that a signal can be captured completely if you sample at more than **twice its highest frequency**. That minimum, $2 f_{max}$, is the [[Nyquist rate]]; half the sampling rate, $f_s/2$, is the [[Nyquist frequency]] — the highest frequency a given sampler can handle.' },
      { type: 'formula', tex: 'f_s > 2 f_{max} \\quad f_{alias} = \\left| f_{in} - k \\cdot f_s \\right|', caption: 'Nyquist criterion, and the frequency a too-fast input appears at (k is the whole number that puts the result between 0 and $f_s/2$).',
        where: [['f_s', 'sampling rate, samples per second'], ['f_{max}', 'highest frequency in the signal'], ['f_{in}', 'input frequency'], ['k', 'nearest whole number to $f_{in}/f_s$']] },
      { type: 'text', md:
        'Sample a 900 Hz sine at 1 kHz and the samples land on a perfectly good **100 Hz** sine. That is [[aliasing]]: a frequency above $f_s/2$ folds back into the band and becomes indistinguishable from a real low-frequency signal. Nothing after the sampler can undo it — the samples are identical.' },
      { type: 'sim', id: 'sampling-scope', params: { fin: 900, fs: 1000, bits: 4 }, caption: 'A 900 Hz input sampled at 1 kHz. The green samples also fit the cyan 100 Hz sine — the alias. Slide the input frequency and watch the alias move on the frequency strip; turn on the anti-aliasing filter.' },
      { type: 'example', title: 'Where does the alias land?',
        problem: 'A converter samples at 8 kHz. What frequencies appear in the samples for inputs of 3 kHz, 5 kHz and 9.5 kHz?',
        steps: [
          'Nyquist frequency: $f_s/2 = 4$ kHz. Anything below it is captured correctly, so 3 kHz appears as **3 kHz**.',
          '5 kHz: nearest multiple of 8 kHz is 8 kHz ($k$ = 1): $|5 - 8| = 3$ kHz. It lands **exactly on top of** a genuine 3 kHz signal.',
          '9.5 kHz: $k = 1$ again: $|9.5 - 8| = 1.5$ kHz.',
        ],
        answer: '3 kHz, **3 kHz** (alias) and **1.5 kHz** (alias).',
        figure: { svg: aliasGivenSvg(), caption: 'The three inputs on a frequency axis. Only the first lies below half the sampling rate.' },
        solved: { svg: aliasSolvedSvg(), caption: 'What the samples show for every input frequency: the line folds back at $f_s/2$ and at every multiple of it. The 5 kHz input lands on 3 kHz, exactly where the genuine 3 kHz signal is.' } },
      { type: 'text', md:
        '## The anti-aliasing filter\n\n' +
        'Because an alias cannot be removed afterward, it must be prevented **before** sampling. An [[anti-aliasing filter]] — a [low-pass filter](#lesson-passive-filters), often an [active one](#lesson-active-filters) — removes everything above $f_s/2$ that could fold back. Real filters do not cut off like a cliff, so the sampling rate is chosen with a margin: audio up to 20 kHz is sampled at 44.1 or 48 kHz rather than at exactly 40 kHz, leaving room for the filter to roll off.' },
      { type: 'figure', svg: antiAliasSvg(), caption: 'The job of the anti-aliasing filter for audio sampled at 44.1 kHz: pass everything up to 20 kHz and be nearly shut by 22.05 kHz. Sampling at exactly 40 kHz would leave it no room at all.' },
      { type: 'check', question: { type: 'numeric', q: 'A sensor signal contains frequencies up to 2.5 kHz. What is the lowest sampling rate that satisfies the Nyquist criterion?', answer: 5, unit: 'kHz', tolerance: 0.01, calc: '2*2.5e3',
        explain: 'The Nyquist rate is twice the highest frequency: 2 × 2.5 kHz = 5 kHz. In practice you would sample faster still, to give the anti-aliasing filter room.' } },

      { type: 'text', md:
        '## Holding the input still\n\n' +
        'Many converters need a few microseconds to decide. If the input moves by more than half an LSB in that time, the result is a mixture of different instants. A [[sample-and-hold]] (S/H) fixes this: a switch lets a small capacitor follow the input (**track** mode), then opens and the capacitor keeps the voltage (**hold** mode) while the ADC converts. A [voltage follower](#lesson-inverting-noninverting) reads the capacitor without draining it.' },
      { type: 'figure', svg: shSvg(), caption: 'Sample-and-hold: the output follows the input while the switch is closed, then holds a steady value (shaded) while the ADC converts. During the hold it droops slowly as leakage drains the capacitor.' },
      { type: 'table', head: ['Specification', 'Meaning'],
        rows: [
          ['[[Acquisition time]]', 'How long the switch must stay closed for the capacitor to charge to within the stated accuracy'],
          ['[[Aperture time]]', 'The short delay between the hold command and the switch really opening; its jitter blurs fast signals'],
          ['[[Droop]]', 'How fast the held voltage leaks away: $\\Delta V / \\Delta t = I_{leak} / C_H$'],
        ], caption: 'A bigger hold capacitor droops less but takes longer to acquire — the usual trade-off.' },

      { type: 'text', md:
        '## Quantization: rounding to the nearest step\n\n' +
        'The second loss happens in amplitude. Each sample is rounded to one of $2^n$ levels, one LSB apart. The difference between the true value and the level is the [[quantization error]]. For a converter that rounds to the nearest level it is never more than **½ LSB**, and for a busy signal it behaves like a small random noise added to the input.\n\n' +
        'That noise sets the best possible [[signal-to-noise ratio]] of an ideal converter driven by a full-scale sine: about **6 dB per bit**.' },
      { type: 'figure', svg: quantSvg(), caption: 'A 3-bit converter that rounds. The staircase is right only in the middle of each tread; everywhere else the code is a little high or low. The error never leaves the ±½ LSB band, and for a moving signal it looks like a small sawtooth noise.' },
      { type: 'formula', tex: '\\text{error} \\le \\pm \\tfrac{1}{2} \\text{ LSB} \\quad \\text{SNR} \\approx 6.02\\,n + 1.76 \\text{ dB}', caption: 'Quantization error of a rounding converter, and the ideal SNR for a full-scale sine wave.',
        where: [['n', 'number of bits'], ['\\text{SNR}', 'ratio of signal power to quantization-noise power, in decibels']] },
      { type: 'example', title: 'How many bits for 80 dB?',
        problem: 'A data-logging system needs at least 80 dB of signal-to-noise ratio from its converter. How many bits does an ideal ADC need, and what is its LSB on a 0–4.096 V range?',
        steps: [
          '$6.02\\,n + 1.76 \\ge 80 \\Rightarrow n \\ge (80 - 1.76)/6.02 = 13.0$.',
          'So 13 bits just make it; real converters lose a little to other noise, so you would pick a **14-bit** (or 16-bit) part.',
          'LSB of a 14-bit converter: $4.096 / 2^{14} = 4.096 / 16384 = 0.25$ mV.',
        ],
        answer: '**14 bits** (13 is the bare minimum); LSB = 0.25 mV.' },
      { type: 'check', question: { type: 'numeric', q: 'What is the ideal SNR of a 10-bit converter for a full-scale sine wave?', answer: 61.96, unit: 'dB', tolerance: 0.01, calc: '6.02*10+1.76',
        explain: '$6.02 \\times 10 + 1.76 = 61.96$ dB — about 62 dB.' } },

      { type: 'text', md:
        '## Flash: all at once\n\n' +
        'The most direct converter compares the input with **every** threshold at the same moment. A chain of equal resistors divides $V_{ref}$ into $2^n$ steps; a [comparator](#lesson-comparators) at each tap goes high if the input is above its threshold. The comparators that are high form a [[thermometer code]] — all ones from the bottom up to the input level, zeros above — and a [[Priority encoder|priority encoder]] reports the highest one as a binary number.\n\n' +
        'A [[flash ADC]] is as fast as one comparator plus some logic: nanoseconds. The price is size: it needs $2^n - 1$ comparators. Eight bits takes 255 of them, which is why flash converters rarely go beyond 8 bits and are used where speed matters most — digital oscilloscopes, radar, video.' },
      { type: 'sim', id: 'flash-adc', caption: 'A 3-bit flash converter: seven comparators watch seven thresholds. Drag the input and watch the thermometer code fill up; switch to 2 bits and count the comparators.' },

      { type: 'text', md:
        '## Counting converters: ramp and tracking\n\n' +
        'If you have a DAC and a [counter](#lesson-counters), you can make an ADC by **guessing**. The simplest scheme counts up from zero, feeding the count to a DAC, until the DAC voltage passes the input; a comparator then stops the count. That [[counter-ramp ADC]] is simple but slow, and its conversion time depends on the input: an n-bit conversion can take up to $2^n$ clock cycles.\n\n' +
        'Swap the counter for an up/down counter and let the comparator choose the direction, and you have a [[tracking ADC]]: it counts up while the DAC is below the input and down while it is above, so it follows the input continuously. It is quick for slowly changing signals and settles into toggling by one LSB, but takes long to catch up after a big jump.' },
      { type: 'figure', svg: countingSvg(), caption: 'Both counting converters use the same loop. The counter-ramp type climbs from zero on every conversion, so a larger input takes longer. The tracking type stays near the input and moves one step per clock, which is quick for small changes and slow after a jump.' },

      { type: 'text', md:
        '## Successive approximation: a binary search\n\n' +
        'Guessing one step at a time is wasteful. Play the number game instead: "is it in the top half?" — then the top half of what remains — and so on. Each answer halves the range, so $n$ questions find one of $2^n$ values. That is a [[successive-approximation ADC]] (SAR ADC).\n\n' +
        'The SAR logic sets the MSB to 1, the DAC turns that trial code into a voltage (half of full scale), and the comparator says whether the input is above or below. Above: keep the bit. Below: clear it. Then try the next bit — half the previous step — and so on down to the LSB. An $n$-bit result always takes $n$ clocks.' },
      { type: 'formula', tex: 't_{conv} = n \\cdot T_{clk} = \\frac{n}{f_{clk}}', caption: 'Conversion time of a SAR ADC (plus a little overhead for sampling and loading in real parts).',
        where: [['n', 'number of bits'], ['f_{clk}', 'SAR clock frequency']] },
      { type: 'sim', id: 'sar-adc', caption: 'Step a SAR conversion with Clock. The yellow bit is the one being tried; the shaded band on the plot is where the answer can still be — it halves every clock.' },
      { type: 'example', title: 'A 4-bit SAR conversion by hand',
        problem: 'A 4-bit SAR ADC has $V_{ref}$ = 10 V (LSB 0.625 V) and keeps a bit when $V_{in} \\ge V_{DAC}$. Convert $V_{in}$ = 6.3 V.',
        steps: [
          'Try 1000 → 5.000 V. 6.3 ≥ 5.0: **keep** $b_3$.',
          'Try 1100 → 7.500 V. 6.3 < 7.5: **clear** $b_2$.',
          'Try 1010 → 6.250 V. 6.3 ≥ 6.25: **keep** $b_1$.',
          'Try 1011 → 6.875 V. 6.3 < 6.875: **clear** $b_0$.',
        ],
        answer: 'Result **1010** = 10, i.e. 6.25 V, the step just below the input — after exactly 4 clocks.',
        solved: { svg: sarTreeSvg(), caption: 'The same conversion as a path through a decision tree. Each clock halves the codes that are still possible, so four trials are enough to pick one of sixteen.' } },
      { type: 'check', question: { type: 'numeric', q: 'A 12-bit SAR ADC is clocked at 2 MHz. Ignoring overhead, how long does one conversion take?', answer: 6, unit: 'µs', tolerance: 0.01, calc: '12/2e6',
        explain: '$t = n / f_{clk} = 12 / 2\\text{ MHz} = 6$ µs.' } },

      { type: 'text', md:
        '## Integrating converters: dual slope\n\n' +
        'Your multimeter does not need speed; it needs accuracy and steady readings next to AC power wiring. Most bench meters use a [[dual-slope ADC]] built around an [integrator](#lesson-integrator-differentiator).\n\n' +
        '1. **Run-up:** the integrator integrates the input for a fixed number of clocks, $N_1$. Its output ramps at a slope proportional to $V_{in}$.\n' +
        '2. **Run-down:** the input is replaced by a reference of opposite polarity, which ramps the integrator back to zero at a fixed slope. A counter counts the clocks, $N_2$, until the comparator sees zero.\n\n' +
        'The end point depends on $V_{in}$; the return slope does not, so $N_2$ is proportional to $V_{in}$. The resistor, the capacitor and the clock frequency affect both slopes equally and **cancel out**.' },
      { type: 'formula', tex: 'V_{in} = V_{ref} \\cdot \\frac{N_2}{N_1}', caption: 'Dual-slope conversion: only the reference and two counts matter.',
        where: [['N_1', 'fixed run-up count'], ['N_2', 'run-down count'], ['V_{ref}', 'reference voltage']] },
      { type: 'text', md:
        'Because the run-up **averages** the input, any noise that completes a whole number of cycles during it integrates to zero. Make the run-up last exactly one cycle of the power line — 16.67 ms on 60 Hz power, 20 ms where the line is 50 Hz, or 100 ms to cover both (6 cycles of one, 5 of the other) — and power-line hum simply disappears from the reading. The cost is speed: a few conversions per second.' },
      { type: 'figure', svg: humSvg(), caption: 'What the integrator does with 300 mV of 60 Hz hum. Over one whole cycle the area above zero equals the area below, whatever the phase. Over 15 ms a piece is missing, and the leftover area shifts the reading: by 33 mV at the phase drawn, the worst case.' },
      { type: 'sim', id: 'dual-slope-adc', params: { hum: true, t1: 0.015 }, caption: 'A dual-slope converter with 300 mV of 60 Hz hum and a 15 ms run-up: the readings scatter by up to ±33 mV. Change the run-up to 16.7 ms, one whole line cycle, and they settle on 1.234 V. Then move R·C drift and watch the ramps change but not the count.' },

      { type: 'example', title: 'A dual-slope meter for 60 Hz power',
        problem: 'A dual-slope ADC has a 1.000 V reference and a run-up of $N_1$ = 1000 clocks that must last exactly one cycle of the 60 Hz line. What clock frequency does it need? The run-down then takes 1234 clocks: what is the input, and how long did the whole conversion take?',
        steps: [
          'One line cycle: $T_1 = 1/60\\text{ Hz} = 16.67$ ms.',
          'Clock: $f_{clk} = N_1 / T_1 = 1000 \\times 60 = 60$ kHz.',
          'Input: $V_{in} = V_{ref} \\cdot N_2/N_1 = 1.000 \\times 1234/1000 = 1.234$ V. With 1000 run-up clocks and a 1 V reference, the count **is** the reading in millivolts.',
          'Time: $(N_1 + N_2)/f_{clk} = 2234 / 60\\text{ kHz} = 37.2$ ms. A full-scale input (1999 counts) takes 50 ms.',
        ],
        answer: '**60 kHz**, **1.234 V**, about **37 ms**. Set the simulator above to a 16.7 ms run-up and it shows exactly this conversion.' },

      { type: 'reveal', title: 'Dig deeper: sigma-delta converters', md:
        'A [[sigma-delta ADC]] turns the problem inside out. It uses a **1-bit** quantizer — a single comparator — inside a feedback loop with an integrator, running at a rate many times the signal bandwidth (oversampling). The output is a fast stream of ones and zeros whose average follows the input, a little like PWM. A digital filter then averages that stream down to, say, 24-bit samples at the wanted rate.\n\n' +
        'Oversampling spreads the quantization noise over a wide band, and the loop pushes most of it to high frequencies (noise shaping), where the digital filter throws it away. Result: very high resolution and linearity from very simple analog parts — the standard choice for audio and precision measurement. Its weakness is delay and speed: the digital filter needs many input samples for each output.' },
      { type: 'figure', svg: sigmaDeltaSvg(), caption: 'The sigma-delta loop from the Dig deeper section above, with the bit stream that a first-order loop produces for one cycle of a sine. The loop keeps the average of the stream equal to the input; the digital filter recovers that average as a many-bit number.' },
      { type: 'table', head: ['Type', 'Typical resolution', 'Speed', 'Strengths', 'Weaknesses'],
        rows: [
          ['Flash', '4–8 bits', 'Fastest: GS/s', 'One step; no S/H needed for many uses', '$2^n - 1$ comparators: power, size'],
          ['Tracking / counter', '8–12 bits', 'Slow to moderate', 'Very simple', 'Time depends on input; slow on steps'],
          ['Dual slope', '12–20 bits', 'Slowest: a few per second', 'Rejects power-line hum; R, C, clock cancel', 'Far too slow for signals'],
          ['SAR', '8–18 bits', 'Moderate: kS/s to MS/s', 'Fixed n-clock time; low power; the all-rounder', 'Needs an S/H and a precise DAC'],
          ['Sigma-delta', '16–24 bits', 'Moderate output rate', 'Highest resolution and linearity', 'Latency; poor for multiplexed or single-shot use'],
        ], caption: 'Rough ranges — each family keeps pushing into the others\' territory.' },
      { type: 'figure', svg: adcMapSvg(), caption: 'The table as a map. Speed and resolution trade against each other: the families lie along a diagonal from the fast, coarse flash converter to the slow, fine integrating ones.' },
      { type: 'callout', kind: 'tip', title: 'Choosing a converter', md:
        'Start from what you measure. A thermocouple or weigh scale changes slowly and needs many bits: **sigma-delta** or **dual slope**. A microcontroller reading sensors and audio-band signals: **SAR**. Capturing nanosecond pulses: **flash** (or a pipeline of small flash stages). In every case put an **anti-aliasing filter** in front and make the signal fill the input range — a 12-bit converter used on a tenth of its range is a 9-bit converter.' },

      { type: 'text', md:
        '## Half-flash converters, DNL and missing codes\n\n' +
        'Between the flash and the SAR sits the [[Half-flash ADC|half-flash]] (subranging) converter. A small flash converter finds the upper half of the bits; a DAC turns them back into a voltage that is subtracted from the input; a second small flash converts the remainder into the lower bits. Two conversions instead of one, but an 8-bit half-flash needs only $2 \\times 15 = 30$ comparators instead of 255. Pipelined converters chain more such stages to reach 12–16 bits at tens of megasamples per second.' },
      { type: 'figure', svg: halfFlashSvg(), caption: 'An 8-bit half-flash converter. The first flash finds the upper four bits; a DAC turns them back into a voltage; the second flash converts what is left of the input into the lower four bits.' },
      { type: 'text', md:
        'An ADC’s staircase is judged like a DAC’s, but from the other side. Each output code covers a range of input voltages — its **code width**, ideally exactly 1 LSB. The [[Differential non-linearity|differential non-linearity]] is how far each width differs from 1 LSB. A code whose width shrinks to zero (DNL = −1 LSB) is never produced for any input: a **[[Missing code|missing code]]**. A SAR converter whose internal DAC is not monotonic misses codes in just this way, so datasheets often promise “no missing codes” to a stated number of bits — which may be fewer than the converter’s nominal resolution.' },
      { type: 'figure', svg: missingCodeSvg(), caption: 'A missing code. Code 010 is too wide and code 011 has no width left, so no input voltage ever produces it.' },
      { type: 'text', md:
        'The **conversion time** is the time from the start command to a valid result. The highest sample rate is set by the conversion time plus the sample-and-hold’s acquisition time: $f_{s(max)} = 1 / (t_{acq} + t_{conv})$.' },
      { type: 'check', question: { type: 'numeric', q: 'How many comparators does a 10-bit half-flash converter need if each of its two flash stages resolves 5 bits?', answer: 62, tolerance: 0,
        calc: '2*(2^5-1)',
        explain: 'Each 5-bit flash needs $2^5 - 1 = 31$ comparators; two of them need **62** — against 1023 for a 10-bit full flash.' } },

      { type: 'text', md:
        '## Connecting an ADC to a processor\n\n' +
        'A converter on a processor’s bus works through a short **handshake** on three control lines:\n\n' +
        '1. The processor pulses **start of conversion** (SOC, also called START or CONVST). The sample-and-hold freezes the input and conversion begins.\n' +
        '2. The ADC signals that it is busy, then raises **[[End of conversion|end of conversion]]** (EOC) when the result is ready. The processor either waits for it as an interrupt or polls it.\n' +
        '3. The processor asserts **output enable** (OE). The ADC’s [[Tri-state buffer|tri-state]] outputs drive the data bus while the processor reads the number, then let go again — exactly the bus rules of [Gate outputs and interfacing](#lesson-gate-outputs-interfacing).' },
      { type: 'figure', svg: handshakeSvg(), caption: 'The handshake as a timing diagram. The ADC drives the data bus only while OE is high; the rest of the time its outputs are high-impedance and other devices can use the bus.' },
      { type: 'text', md:
        'Measuring many signals with one converter gives a **[[Data acquisition system|data acquisition system]]**: each sensor has its own amplifier and anti-aliasing filter, an **analog multiplexer** chooses one channel at a time, and the sample-and-hold and ADC convert it. The processor sets the channel address, runs the handshake, stores the result and moves on. Classic converters such as the ADC0809 put the multiplexer, the SAR converter and the tri-state outputs on one chip; most microcontrollers now contain the whole system.\n\n' +
        'The catch is that the channels **share** the converter’s speed. Eight channels on a converter that manages 40,000 conversions per second get 5,000 samples per second each — and by Nyquist, each channel’s filter must remove everything above 2.5 kHz.' },
      { type: 'figure', svg: dasSvg(), caption: 'A data acquisition system. One sample-and-hold and one ADC serve every channel; the processor chooses the channel, starts each conversion, waits for EOC and enables the ADC’s outputs onto the data bus.' },

      { type: 'text', md: '## Build it yourself\n\nOne comparator with one threshold is a 1-bit converter: a single rung of the flash ADC. The **analog circuit builder** has one ready, with a pot to set the threshold.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'comparator', height: 400 }, title: 'One rung of a flash converter',
        caption: 'The input is a 1 kHz sine that swings from 0.5 V to 4.5 V, and the pot starts at mid-travel: a 2.5 V threshold, so the output is high for half of each cycle. Select the pot and drag its slider until the wire to the − input reads 3.75 V (hover over it): the output is now high for only about 28 % of each cycle, so the LED is lit for that much less of the time. The 3-bit flash converter in this lesson is seven of these comparators, with thresholds one step apart, followed by a priority encoder.' },

      { type: 'keypoints', items: [
        'Sample faster than twice the highest signal frequency; anything above $f_s/2$ aliases to $|f_{in} - k f_s|$ and cannot be removed afterward — filter it out first.',
        'A sample-and-hold freezes the input during conversion; acquisition time, aperture time and droop describe it.',
        'Quantization error is within ±½ LSB; the ideal SNR is $6.02n + 1.76$ dB, about 6 dB per bit.',
        'Flash: $2^n - 1$ comparators and a priority encoder, fastest. SAR: binary search, $n$ clocks. Dual slope: $V_{in} = V_{ref} N_2/N_1$, slow but immune to drift and power-line hum. Sigma-delta: oversampling and noise shaping for the most bits.',
      ] },
    ],
    quiz: [
      { type: 'gen', exercise: 'alias-frequency' },
      { type: 'mcq', q: 'An audio system must capture signals up to 20 kHz. Why is 44.1 kHz used rather than exactly 40 kHz?', choices: ['To leave room for a real anti-aliasing filter to roll off between 20 kHz and $f_s/2$', 'Because the Nyquist rate is $2.2 \\times f_{max}$', 'To make the quantization error smaller', 'Because a SAR converter needs 10 % extra clocks'], answer: 0,
        explain: 'No filter can pass 20 kHz and block 20.001 kHz. Sampling a bit faster moves $f_s/2$ up to 22.05 kHz, giving the filter a band in which to fall.' },
      { type: 'tf', q: 'An alias can be removed by a digital filter after the ADC, because it has a different frequency from the real signal.', answer: false,
        explain: 'After sampling, the alias **is** a signal at the lower frequency — the samples are identical to those of a real one. It must be removed by an analog filter before sampling.' },
      { type: 'gen', exercise: 'quantization-snr' },
      { type: 'numeric', q: 'How many comparators does a 6-bit flash ADC need?', answer: 63, unit: '', tolerance: 0, calc: '2^6-1',
        explain: '$2^6 - 1 = 63$: one per threshold between the 64 codes.' },
      { type: 'gen', exercise: 'sar-conversion' },
      { type: 'order', q: 'Put the steps of one successive-approximation conversion in order.', items: ['Sample and hold the input', 'Set the MSB to 1 and clear the other bits', 'Compare the DAC output with the held input', 'Keep or clear the bit just tried', 'Try the next lower bit, until the LSB is done'],
        explain: 'Each bit is tried, compared and decided before moving down one bit; the held input must stay put for all n clocks.' },
      { type: 'gen', exercise: 'dual-slope-reading' },
      { type: 'mcq', q: 'Why does a dual-slope ADC with a 100 ms run-up reject both 50 Hz and 60 Hz hum?', choices: ['100 ms is a whole number of cycles of both (5 and 6), so the hum integrates to zero', 'The integrator capacitor blocks AC', 'The reference voltage cancels the hum', 'The comparator ignores frequencies below 100 Hz'], answer: 0,
        explain: 'The run-up averages the input. Any sine that completes a whole number of cycles in that time averages to zero: 100 ms holds exactly 5 cycles of 50 Hz and 6 of 60 Hz.' },
      { type: 'numeric', q: 'A 16-channel data acquisition system uses one ADC that needs 20 µs per channel, including acquisition and conversion. What is the highest sample rate for each channel?', answer: 3125, unit: 'S/s', tolerance: 0.01,
        calc: [{ expr: '1/20e-6', label: 'Conversions per second' }, { expr: 'Ans/16', label: 'Per channel' }],
        explain: 'The ADC manages $1 / 20\\text{ µs} = 50,000$ conversions per second, shared by 16 channels: **3125 samples per second** each. Each channel’s anti-aliasing filter must therefore cut off well below 1.56 kHz.' },
      { type: 'match', q: 'Match each converter type to its best-known feature.', pairs: [
        ['Flash', 'Fastest, needs 2ⁿ − 1 comparators'],
        ['SAR', 'Binary search, one bit per clock'],
        ['Dual slope', 'Integrates; R, C and clock cancel'],
        ['Sigma-delta', 'Oversampling 1-bit loop, very high resolution'],
      ], explain: 'Speed, all-round efficiency, drift and hum immunity, and resolution: one strength each.' },
      { type: 'numeric', q: 'A bench meter for 60 Hz power uses a dual-slope ADC whose run-up lasts exactly one line cycle, with $N_1$ = 2000 clocks. What clock frequency does it need?', answer: 120, unit: 'kHz', tolerance: 0.01, calc: '2000*60',
        explain: 'One 60 Hz cycle lasts $1/60$ s = 16.67 ms, so 2000 clocks must fit into it: $f_{clk} = N_1 / T_1 = 2000 \\times 60 = 120$ kHz. Any hum at 60 Hz (or its harmonics) then completes whole cycles during the run-up and averages to zero.' },
    ],
  });
})();
