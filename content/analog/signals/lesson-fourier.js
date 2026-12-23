/* Lesson: Harmonics and Fourier series (Analog → AC circuits, Stage 8). */
(function () {
  'use strict';
  const K = EL.signalsKit;
  const F = K.fig;
  const TAU = Math.PI * 2;
  const minus = (v) => String(v).replace('-', '−');

  // One wave seen two ways: a DC level and three sines adding up in time, and the same four numbers as a spectrum.
  function twoViewsSvg() {
    const parts = [{ n: 0, v: 1 }, { n: 1, v: 2 }, { n: 2, v: 1 }, { n: 3, v: 0.5 }];
    const b = F(760, 306, 'Left, the time domain: a wave that repeats every 1 millisecond, drawn with its parts, a DC level of 1 volt and sines of 2 volts at 1 kilohertz, 1 volt at 2 kilohertz and 0.5 volts at 3 kilohertz. Right, the frequency domain: the spectrum of the same wave, four lines of 1, 2, 1 and 0.5 volts at 0, 1, 2 and 3 kilohertz');
    const C = b.C;
    const cols = [C.muted, C.analog, C.good, C.field];
    b.panel(8, 8, 440, 290, 'Time domain: the wave and its parts');
    b.panel(456, 8, 296, 290, 'Frequency domain: its spectrum');
    const P = b.plot({ x: 66, y: 70, w: 366, h: 184, x0: 0, x1: 2, y0: -2.6, y1: 4.4 });
    P.xticks([0, 0.5, 1, 1.5, 2], (v) => (v === 2 ? '2 ms' : String(v)));
    P.yticks([-2, 0, 2, 4], (v) => minus(v) + ' V');
    P.axes();
    b.line(P.X(0), P.Y(0), P.X(2), P.Y(0), { c: C.muted, w: 1.2 });
    const sum = (t) => parts.reduce((a, p) => a + (p.n ? p.v * Math.sin(TAU * p.n * t) : p.v), 0);
    P.path([[0, 1], [2, 1]], { c: cols[0], w: 1.8, dash: '6 4' });
    parts.slice(1).forEach((p, k) => P.curve((t) => p.v * Math.sin(TAU * p.n * t), 0, 2, { c: cols[k + 1], w: 1.7, n: 240 }));
    P.curve(sum, 0, 2, { c: C.accent, w: 2.8, n: 320 });
    // the period, between two peaks of the sum
    let tp = 0, vm = -9;
    for (let k = 0; k <= 1000; k++) {
      const v = sum(k / 1000);
      if (v > vm) { vm = v; tp = k / 1000; }
    }
    b.dim(P.X(tp), 60, P.X(tp + 1), 60, 'T = 1 ms', { dy: -6, sz: 12.5, tc: C.ink });
    b.line(P.X(tp), 64, P.X(tp), P.Y(vm) - 4, { c: C.muted, w: 1, dash: '3 3' });
    b.line(P.X(tp + 1), 64, P.X(tp + 1), P.Y(vm) - 4, { c: C.muted, w: 1, dash: '3 3' });
    b.text(P.X(2), 288, 'heavy curve: the wave; thin curves: its parts', { sz: 12.5, a: 'r', c: C.muted });
    // spectrum
    const Q = b.plot({ x: 510, y: 70, w: 222, h: 184, x0: -0.5, x1: 3.6, y0: 0, y1: 2.6 });
    Q.yticks([0, 1, 2], (v) => v + ' V');
    Q.axes();
    const names = ['V_0', 'V_1', 'V_2', 'V_3'];
    const under = ['DC', 'f_0', '2f_0', '3f_0'];
    parts.forEach((p, k) => {
      b.rect(Q.X(p.n) - 7, Q.Y(p.v), 14, Q.Y(0) - Q.Y(p.v), { fill: cols[k], c: 'none', w: 0 });
      b.text(Q.X(p.n), Q.Y(p.v) - 8, names[k], { sz: 13.5, b: 1, c: cols[k] });
      b.line(Q.X(p.n), Q.Y(0), Q.X(p.n), Q.Y(0) + 5, { c: C.ink, w: 1.4 });
      b.text(Q.X(p.n), Q.Y(0) + 19, p.n === 3 ? '3 kHz' : String(p.n), { sz: 12, c: C.muted });
      b.text(Q.X(p.n), Q.Y(0) + 36, under[k], { sz: 12.5, c: cols[k], b: 1 });
    });
    return b.svg();
  }

  // Square, triangle and sawtooth with their spectra (harmonics 1–9, as a fraction of the wave's own peak A).
  function spectraSvg() {
    const b = F(760, 318, 'Three waves and their spectra, each harmonic as a fraction of the wave’s peak A. Square: only odd harmonics, falling as one over n, the fundamental 1.27 A. Triangle: only odd harmonics, falling as one over n squared, the fundamental 0.81 A, so it is very close to a sine. Sawtooth: every harmonic, falling as one over n, the fundamental 0.64 A');
    const C = b.C;
    const cols = [
      { wave: 'square', title: 'Square', sub: 'odd harmonics only, falling as 1/n' },
      { wave: 'triangle', title: 'Triangle', sub: 'odd only, falling as 1/n²' },
      { wave: 'sawtooth', title: 'Sawtooth', sub: 'every harmonic, falling as 1/n' },
    ];
    cols.forEach((c, i) => {
      const x0 = 8 + i * 251;
      b.panel(x0, 8, 242, 302, c.title);
      // two periods of the wave between +A and −A
      const wx = x0 + 44, ww = 180, wy = 78, wa = 26;
      b.line(wx, wy, wx + ww, wy, { c: C.muted, w: 1.2, dash: '3 4' });
      const pts = [];
      for (let k = 0; k <= 360; k++) {
        const t = (k / 360) * 2;
        pts.push([wx + (k / 360) * ww, wy - K.ideal(c.wave, t) * wa]);
      }
      b.trace(pts, { c: C.analog, w: 2.4 });
      b.text(wx - 8, wy - wa + 4.5, '+A', { sz: 12.5, a: 'r', c: C.muted });
      b.text(wx - 8, wy + wa + 4.5, '−A', { sz: 12.5, a: 'r', c: C.muted });
      // spectrum
      const P = b.plot({ x: x0 + 44, y: 136, w: 184, h: 118, x0: 0, x1: 9.6, y0: 0, y1: 1.4 });
      P.yticks([0, 0.5, 1], (v) => (v ? (v === 1 ? 'A' : '0.5 A') : '0'));
      P.axes();
      for (let n = 1; n <= 9; n++) {
        const a = K.harmAmp(c.wave, n);
        if (a > 0.004) b.rect(P.X(n) - 5.5, P.Y(a), 11, P.Y(0) - P.Y(a), { fill: C.accent, c: 'none', w: 0 });
        else b.circle(P.X(n), P.Y(0) - 4, 2.6, { c: C.muted, w: 1.4, fill: C.bg });
        b.text(P.X(n), P.Y(0) + 18, String(n), { sz: 12, c: C.muted });
      }
      b.text(P.X(1) + 10, P.Y(K.harmAmp(c.wave, 1)) + 4, K.sig(K.harmAmp(c.wave, 1), 3) + ' A', { sz: 12.5, a: 'l', b: 1, c: C.accent });
      b.text(x0 + 121, 296, c.sub, { sz: 12.5, c: C.muted });
    });
    return b.svg();
  }

  // Pulse trains of 50 %, 25 % and 10 % duty and their spectra: harmonic n vanishes when nD is a whole number.
  function dutySvg() {
    const b = F(760, 318, 'Pulse trains with duty cycles of 50, 25 and 10 percent and their spectra up to the 20th harmonic. At 50 percent every even harmonic is missing; at 25 percent the 4th, 8th, 12th, 16th and 20th; at 10 percent the 10th and 20th. The narrower the pulse, the smaller and the more nearly equal the harmonics');
    const C = b.C;
    [{ d: 0.5, t: '50 % duty', sub: 'every even harmonic missing' }, { d: 0.25, t: '25 % duty', sub: '4th, 8th, 12th… missing' }, { d: 0.1, t: '10 % duty', sub: '10th, 20th… missing' }].forEach((c, i) => {
      const x0 = 8 + i * 251;
      b.panel(x0, 8, 242, 302, c.t);
      const wx = x0 + 44, ww = 180, yb = 100, wa = 44;
      const pts = [[wx, yb]];
      for (let k = 0; k < 2; k++) {
        const a = wx + (k + 0.25) * (ww / 2.5), e = a + c.d * (ww / 2.5);
        pts.push([a, yb], [a, yb - wa], [e, yb - wa], [e, yb]);
      }
      pts.push([wx + ww, yb]);
      b.trace(pts, { c: C.analog, w: 2.4 });
      b.text(wx - 8, yb - wa + 4.5, 'A', { sz: 12.5, a: 'r', c: C.muted });
      b.text(wx - 8, yb + 4.5, '0', { sz: 12.5, a: 'r', c: C.muted });
      b.line(wx, yb - wa * c.d, wx + ww, yb - wa * c.d, { c: C.muted, w: 1.4, dash: '5 4' });
      b.text(wx + ww, yb + 17, 'dashed: the DC level, ' + c.d + ' A', { sz: 12, a: 'r', c: C.muted });
      const P = b.plot({ x: x0 + 44, y: 146, w: 186, h: 108, x0: 0, x1: 20.8, y0: 0, y1: 0.7 });
      P.yticks([0, 0.3, 0.6], (v) => (v ? v + ' A' : '0'));
      P.axes();
      // the envelope the lines sit under: (2/(nπ))·|sin(nπD)| with n taken as continuous
      P.curve((n) => (2 / (n * Math.PI)) * Math.abs(Math.sin(n * Math.PI * c.d)), 1, 20.6, { c: C.muted, w: 1.2, dash: '3 3', n: 240 });
      for (let n = 1; n <= 20; n++) {
        const a = K.harmAmp('pulse', n, c.d);
        if (a > 0.002) b.rect(P.X(n) - 2.6, P.Y(a), 5.2, P.Y(0) - P.Y(a), { fill: C.accent, c: 'none', w: 0 });
        else b.circle(P.X(n), P.Y(0) - 4, 2.6, { c: C.bad, w: 1.5, fill: C.bg });
      }
      [1, 5, 10, 15, 20].forEach((n) => b.text(P.X(n), P.Y(0) + 18, String(n), { sz: 12, c: C.muted }));
      b.text(x0 + 121, 296, c.sub, { sz: 12.5, c: C.muted });
    });
    return b.svg();
  }

  // The Gibbs overshoot: partial sums of a square wave up to the 9th and the 49th harmonic, close to a jump.
  function gibbsSvg() {
    const b = F(700, 330, 'Partial sums of a square wave near one of its jumps, with harmonics up to the 9th and up to the 49th. Both overshoot the top of the wave by about 9 percent of the jump, reaching 1.18 A. With more harmonics the ripple is squeezed closer to the jump but its first peak is no smaller');
    const C = b.C;
    const P = b.plot({ x: 70, y: 30, w: 590, h: 250, x0: -0.1, x1: 0.3, y0: -1.4, y1: 1.4 });
    P.xticks([-0.1, 0, 0.1, 0.2, 0.3], (v) => (v ? minus(v) + ' T' : '0'), { grid: false });
    P.yticks([-1, 0, 1], (v) => (v ? (v > 0 ? '+A' : '−A') : '0'), { grid: false });
    P.axes();
    b.line(P.X(-0.1), P.Y(0), P.X(0.3), P.Y(0), { c: C.grid, w: 1 });
    P.path([[-0.1, -1], [0, -1], [0, 1], [0.3, 1]], { c: C.muted, w: 1.8, dash: '6 4' });
    const c9 = K.coeffs('square', 9), c49 = K.coeffs('square', 49);
    const pk = K.synthStats('square', 49).peak;
    P.path([[-0.1, pk], [0.3, pk]], { c: C.bad, w: 1.4, dash: '3 4' });
    P.curve((t) => K.partial(c9, 0, t), -0.1, 0.3, { c: C.analog, w: 2.4, n: 400 });
    P.curve((t) => K.partial(c49, 0, t), -0.1, 0.3, { c: C.accent, w: 2.2, n: 1200 });
    b.text(P.X(0.3), P.Y(pk) - 7, K.sig(pk, 3) + ' A: an overshoot of 9 % of the jump', { sz: 12.5, a: 'r', b: 1, c: C.bad });
    b.text(P.X(0.13), P.Y(0.52), 'harmonics up to the 9th', { sz: 13, a: 'l', b: 1, c: C.analog });
    b.text(P.X(0.13), P.Y(0.52) + 19, 'harmonics up to the 49th', { sz: 13, a: 'l', b: 1, c: C.accent });
    b.text(P.X(0.13), P.Y(0.52) + 38, 'the ideal square wave', { sz: 13, a: 'l', c: C.muted });
    b.line(P.X(0.105), P.Y(0.52) - 4, P.X(0.125), P.Y(0.52) - 4, { c: C.analog, w: 2.4 });
    b.line(P.X(0.105), P.Y(0.52) + 15, P.X(0.125), P.Y(0.52) + 15, { c: C.accent, w: 2.2 });
    b.line(P.X(0.105), P.Y(0.52) + 34, P.X(0.125), P.Y(0.52) + 34, { c: C.muted, w: 1.8, dash: '6 4' });
    b.dim(P.X(-0.06), P.Y(-1), P.X(-0.06), P.Y(1), null, { c: C.muted });
    b.text(P.X(-0.06) + 8, P.Y(0.3), 'jump', { sz: 12.5, a: 'l', c: C.muted });
    b.text(P.X(-0.06) + 8, P.Y(0.3) + 16, '2A', { sz: 12.5, a: 'l', c: C.muted });
    b.text(P.X(0.3), 318, 'time, in periods T (the jump is at 0)', { sz: 12.5, a: 'r' });
    return b.svg();
  }

  // A sine clipped at both peaks and at one peak only: wave, spectrum in dB below the fundamental, and THD.
  function clippingSvg() {
    const N = 4096;
    const analyse = (fn) => {
      const amps = [];
      for (let n = 1; n <= 40; n++) {
        let sa = 0, sb = 0;
        for (let k = 0; k < N; k++) {
          const v = fn(k / N);
          sa += v * Math.cos((TAU * n * k) / N);
          sb += v * Math.sin((TAU * n * k) / N);
        }
        amps.push((2 * Math.hypot(sa, sb)) / N);
      }
      let h = 0;
      for (let n = 1; n < amps.length; n++) h += amps[n] * amps[n];
      return { amps, thd: Math.sqrt(h) / amps[0] };
    };
    const both = (t) => K.clamp(Math.sin(TAU * t), -0.8, 0.8);
    const one = (t) => Math.min(0.8, Math.sin(TAU * t));
    const A = analyse(both), B = analyse(one);
    const pc = (v) => (100 * v).toFixed(1) + ' %';
    const b = F(760, 330, 'A sine wave clipped at 80 percent of its peak, and its spectrum in decibels below the fundamental. Clipped at both peaks the wave keeps its half-wave symmetry and has only odd harmonics; its total harmonic distortion is ' + pc(A.thd) + '. Clipped at one peak only, it has even harmonics as well, and a distortion of ' + pc(B.thd));
    const C = b.C;
    [{ fn: both, r: A, t: '(a) Both peaks clipped: THD = ' + pc(A.thd), sub: 'odd harmonics only' }, { fn: one, r: B, t: '(b) One peak clipped: THD = ' + pc(B.thd), sub: 'even harmonics as well' }].forEach((c, i) => {
      const x0 = 8 + i * 376;
      b.panel(x0, 8, 368, 314, c.t);
      const wx = x0 + 56, ww = 290, wy = 84, wa = 34;
      b.line(wx, wy, wx + ww, wy, { c: C.muted, w: 1.2 });
      const ideal = [], real = [];
      for (let k = 0; k <= 300; k++) {
        const t = (k / 300) * 2;
        ideal.push([wx + (k / 300) * ww, wy - Math.sin(TAU * t) * wa]);
        real.push([wx + (k / 300) * ww, wy - c.fn(t) * wa]);
      }
      b.trace(ideal, { c: C.muted, w: 1.6, dash: '5 4' });
      b.trace(real, { c: C.analog, w: 2.6 });
      const P = b.plot({ x: x0 + 56, y: 150, w: 290, h: 116, x0: 0, x1: 9.7, y0: -70, y1: 5 });
      P.yticks([0, -20, -40, -60], (v) => minus(v) + ' dB');
      P.axes();
      for (let n = 1; n <= 9; n++) {
        const db = 20 * Math.log10(c.r.amps[n - 1] / c.r.amps[0]);
        if (db > -70) b.rect(P.X(n) - 7, P.Y(db), 14, P.Y(-70) - P.Y(db), { fill: n === 1 ? C.analog : C.accent, c: 'none', w: 0 });
        else b.circle(P.X(n), P.Y(-70) - 4, 2.6, { c: C.muted, w: 1.4, fill: C.bg });
        b.text(P.X(n), P.Y(-70) + 18, String(n), { sz: 12, c: C.muted });
        if (n > 1 && db > -70) b.text(P.X(n), P.Y(db) - 5, minus(Math.round(db)), { sz: 12, c: C.accent });
      }
      b.text(x0 + 56, 308, 'harmonic', { sz: 12.5, a: 'l', c: C.muted });
      b.text(x0 + 346, 308, c.sub, { sz: 12.5, a: 'r', b: 1, c: C.accent });
    });
    return b.svg();
  }

  // Rise time and bandwidth of the same RC low-pass (1 kΩ, 100 nF): the step response and the frequency response.
  function riseTimeSvg() {
    const R = 1000, Cc = 100e-9, tau = R * Cc, fc = 1 / (TAU * tau);
    const b = F(760, 318, 'One RC low-pass filter, 1 kilohm and 100 nanofarads, seen two ways. Left: its response to a step rises from 10 percent to 90 percent in 220 microseconds, 2.2 times RC. Right: its gain against frequency is 3 decibels down at 1.59 kilohertz. The product of the two is 0.35');
    const C = b.C;
    b.panel(8, 8, 368, 302, 'Time: the edge takes 2.2 RC');
    b.panel(384, 8, 368, 302, 'Frequency: −3 dB at 1/(2πRC)');
    const P = b.plot({ x: 70, y: 56, w: 286, h: 190, x0: -50, x1: 500, y0: 0, y1: 1.12 });
    P.xticks([0, 100, 200, 300, 400, 500], null, { grid: false });
    P.yticks([0, 0.1, 0.9, 1], (v) => (v === 0 ? '0' : v === 1 ? '100 %' : v * 100 + ' %'), { grid: false });
    P.axes();
    const t10 = -tau * Math.log(0.9) * 1e6, t90 = -tau * Math.log(0.1) * 1e6;
    P.path([[-50, 0], [0, 0], [0, 1], [500, 1]], { c: C.muted, w: 1.8, dash: '6 4' });
    P.path([[-50, 0.1], [500, 0.1]], { c: C.grid, w: 1.2 });
    P.path([[-50, 0.9], [500, 0.9]], { c: C.grid, w: 1.2 });
    P.path([[t10, 0], [t10, 0.1]], { c: C.accent, w: 1.4, dash: '3 3' });
    P.path([[t90, 0], [t90, 0.9]], { c: C.accent, w: 1.4, dash: '3 3' });
    P.path([[-50, 0], [0, 0]], { c: C.analog, w: 2.6 });
    P.curve((t) => 1 - Math.exp(-t / (tau * 1e6)), 0, 500, { c: C.analog, w: 2.6 });
    b.circle(P.X(t10), P.Y(0.1), 4, { c: C.accent, fill: C.bg, w: 2 });
    b.circle(P.X(t90), P.Y(0.9), 4, { c: C.accent, fill: C.bg, w: 2 });
    b.dim(P.X(t10), P.Y(0.36), P.X(t90), P.Y(0.36), 't_r = ' + Math.round(t90 - t10) + ' µs', { c: C.accent, dy: -8, dx: 18, sz: 13, b: 1 });
    b.text(P.X(500), P.Y(1) - 8, 'input step', { sz: 12.5, a: 'r', c: C.muted });
    b.text(P.X(500), P.Y(0.74), 'output', { sz: 12.5, a: 'r', b: 1, c: C.analog });
    b.text(P.X(500), 288, 'time (µs)', { sz: 12.5, a: 'r' });
    const Q = b.plot({ x: 446, y: 56, w: 286, h: 190, x0: 100, x1: 100000, y0: -40, y1: 5, log: true });
    Q.xticks([100, 1000, 10000, 100000], (v) => (v >= 1000 ? v / 1000 + ' kHz' : v + ' Hz'));
    Q.yticks([0, -10, -20, -30, -40], (v) => minus(v) + ' dB');
    Q.axes();
    Q.curve((f) => -10 * Math.log10(1 + (f / fc) * (f / fc)), 100, 100000, { c: C.analog, w: 2.6 });
    Q.path([[fc, -40], [fc, -3.01]], { c: C.accent, w: 1.4, dash: '3 3' });
    b.circle(Q.X(fc), Q.Y(-3.01), 4, { c: C.accent, fill: C.bg, w: 2 });
    b.text(Q.X(fc) + 10, Q.Y(-3.01) - 8, 'f_{BW} = ' + K.sig(fc / 1000, 3) + ' kHz', { sz: 13, a: 'l', b: 1, c: C.accent });
    b.text(398, 288, 't_r × f_{BW} = ' + Math.round(t90 - t10) + ' µs × ' + K.sig(fc / 1000, 3) + ' kHz = 0.35', { sz: 12.5, a: 'l', b: 1, c: C.accent });
    b.text(Q.X(100000), 288, 'frequency', { sz: 12.5, a: 'r' });
    return b.svg();
  }

  // Current drawn by a rectifier with a smoothing capacitor: short pulses at the voltage peaks, and their odd-harmonic spectrum.
  function lineCurrentSvg() {
    // the current pulse: cos² shape, 0.15 of a cycle wide (2.5 ms of the 16.7 ms cycle at 60 Hz), centered on each peak, alternating sign
    const pulse = (ph) => {
      const d = 0.15;
      const k = ph < 0.5 ? 1 : -1;
      const c = ph < 0.5 ? 0.25 : 0.75;
      const u = (ph - c) / d;
      return Math.abs(u) < 0.5 ? k * Math.cos(Math.PI * u) ** 2 : 0;
    };
    // its spectrum, computed numerically
    const N = 2000, amps = [];
    for (let n = 1; n <= 13; n++) {
      let sa = 0, sb = 0;
      for (let k = 0; k < N; k++) {
        const ph = k / N, v = pulse(ph);
        sa += v * Math.cos(TAU * n * ph);
        sb += v * Math.sin(TAU * n * ph);
      }
      amps.push(Math.hypot(sa, sb));
    }
    const rel = amps.map((a) => a / amps[0]);
    const b = F(760, 306, 'Left: over two cycles of the 60 hertz line, the current drawn by a rectifier with a smoothing capacitor flows only in short pulses near the peaks of the line voltage. Right: its spectrum contains only odd harmonics: the third, at 180 hertz, is ' + Math.round(rel[2] * 100) + ' percent of the fundamental, the fifth ' + Math.round(rel[4] * 100) + ' percent and the seventh ' + Math.round(rel[6] * 100) + ' percent');
    const C = b.C;
    b.panel(8, 8, 368, 290, 'Line voltage and the current drawn');
    b.panel(384, 8, 368, 290, 'The current’s harmonics');
    const P = b.plot({ x: 36, y: 56, w: 320, h: 180, x0: 0, x1: 2, y0: -1.25, y1: 1.25 });
    P.xticks([0, 0.5, 1, 1.5, 2], (v) => ({ 0: '0', 0.5: '8.3', 1: '16.7', 1.5: '25', 2: '33.3' })[v], { grid: false });
    b.line(P.X(0), P.Y(0), P.X(2), P.Y(0), { c: C.ink, w: 1.6 });
    b.line(P.X(0), P.Y(-1.25), P.X(0), P.Y(1.25), { c: C.ink, w: 1.6 });
    P.curve((t) => 0.72 * Math.sin(TAU * t), 0, 2, { c: C.muted, w: 2, dash: '6 4', n: 200 });
    P.curve((t) => pulse(t - Math.floor(t)), 0, 2, { c: C.analog, w: 2.6, n: 600 });
    b.text(P.X(0.25) + 22, P.Y(1) + 6, 'current', { sz: 12.5, a: 'l', b: 1, c: C.analog });
    b.text(P.X(1.0) + 2, P.Y(-0.9), 'voltage', { sz: 12.5, a: 'l', c: C.muted });
    b.dim(P.X(1.175), P.Y(1.12), P.X(1.325), P.Y(1.12), null, { c: C.accent });
    b.text(P.X(1.35), P.Y(1.12) + 4.5, '2.5 ms', { sz: 12.5, a: 'l', c: C.accent, b: 1 });
    b.text(P.X(2), 288, 'time (ms): two cycles', { sz: 12.5, a: 'r' });
    const Q = b.plot({ x: 446, y: 56, w: 290, h: 180, x0: 0, x1: 14, y0: 0, y1: 1.12 });
    Q.yticks([0, 0.5, 1], (v) => v * 100 + ' %');
    Q.axes();
    rel.forEach((a, k) => {
      const n = k + 1;
      if (a > 0.004) b.rect(Q.X(n) - 6.5, Q.Y(a), 13, Q.Y(0) - Q.Y(a), { fill: C.analog, c: 'none', w: 0 });
      else b.circle(Q.X(n), Q.Y(0) - 4, 2.6, { c: C.muted, w: 1.4, fill: C.bg });
      if (n % 2) b.text(Q.X(n), Q.Y(0) + 18, String(n), { sz: 12, c: C.muted });
      if (n % 2 && n > 1 && n < 11) b.text(Q.X(n), Q.Y(a) - 6, Math.round(a * 100) + ' %', { sz: 12, c: C.analog, b: 1 });
    });
    b.text(Q.X(1) - 8, 272, '60 Hz', { sz: 12, a: 'l', c: C.muted });
    b.text(Q.X(3), 272, '180', { sz: 12, c: C.muted });
    b.text(Q.X(5), 272, '300', { sz: 12, c: C.muted });
    b.text(Q.X(7), 272, '420', { sz: 12, c: C.muted });
    b.text(Q.X(9), 272, '540 Hz', { sz: 12, a: 'l', c: C.muted });
    b.text(Q.X(14), 290, 'harmonic number and frequency', { sz: 12.5, a: 'r' });
    return b.svg();
  }

  // From a pulse train to a single pulse: as the period grows, the spectral lines crowd together under the same envelope.
  function singlePulseSvg() {
    const env = (x) => (Math.abs(x) < 1e-9 ? 1 : Math.abs(Math.sin(Math.PI * x) / (Math.PI * x)));
    const b = F(760, 300, 'Spectra of a pulse of width tau repeated every 4 tau, repeated every 16 tau, and sent once, against frequency in units of one over tau and scaled to the same height. The lines of the pulse trains sit under one envelope with zeros at 1 over tau, 2 over tau and so on. As the period grows the lines crowd together, and for a single pulse they merge into a continuous spectrum');
    const C = b.C;
    [{ T: 4, t: 'Repeating every 4τ', sub: 'lines 1/(4τ) apart' }, { T: 16, t: 'Repeating every 16τ', sub: 'lines 1/(16τ) apart' }, { T: 0, t: 'A single pulse', sub: 'a continuous spectrum' }].forEach((c, i) => {
      const x0 = 8 + i * 251;
      b.panel(x0, 8, 242, 284, c.t);
      // the pulses in time
      const wx = x0 + 22, ww = 198, yb = 92, wa = 34, tw = 9;
      const pts = [[wx, yb]];
      const starts = c.T ? [] : [wx + ww / 2 - tw / 2];
      if (c.T) for (let s = wx + 10; s + tw < wx + ww; s += c.T * tw) starts.push(s);
      starts.forEach((s) => pts.push([s, yb], [s, yb - wa], [s + tw, yb - wa], [s + tw, yb]));
      pts.push([wx + ww, yb]);
      b.trace(pts, { c: C.analog, w: 2.2 });
      const s0 = starts[0];
      b.text(s0 + tw / 2, yb - wa - 7, 'τ', { sz: 13.5, b: 1, c: C.analog });
      const P = b.plot({ x: x0 + 22, y: 124, w: 198, h: 110, x0: 0, x1: 3.2, y0: 0, y1: 1.1 });
      P.xticks([0, 1, 2, 3], (v) => (v ? (v === 1 ? '1/τ' : v + '/τ') : '0'), { grid: false });
      P.axes();
      if (c.T) {
        P.curve(env, 0, 3.2, { c: C.muted, w: 1.2, dash: '3 3', n: 200 });
        for (let k = 0; k / c.T <= 3.2; k++) {
          const f = k / c.T, a = env(f);
          if (a > 0.004) b.line(P.X(f), P.Y(0), P.X(f), P.Y(a), { c: C.accent, w: c.T > 8 ? 1.8 : 3 });
        }
      } else {
        const ar = [[P.X(0), P.Y(0)]];
        for (let k = 0; k <= 320; k++) ar.push([P.X(k / 100), P.Y(env(k / 100))]);
        ar.push([P.X(3.2), P.Y(0)]);
        b.poly(ar, { fill: C.accent, c: 'none', w: 0, fop: 0.3 });
        P.curve(env, 0, 3.2, { c: C.accent, w: 2.2, n: 320 });
      }
      b.text(x0 + 222, 136, 'frequency →', { sz: 12, a: 'r', c: C.muted });
      b.text(x0 + 121, 280, c.sub, { sz: 12.5, c: C.muted });
    });
    return b.svg();
  }

  EL.lesson({
    id: 'fourier-harmonics',
    subcategory: 'ac-circuits',
    title: 'Harmonics and Fourier series',
    summary: 'Every repeating wave is a sum of sines at whole-number multiples of its frequency. Build square, triangle, sawtooth and pulse waves from their harmonics, find RMS values and THD, see why filters round corners and what rectifiers do to the AC power line.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Describe a periodic wave as a fundamental plus harmonics, and read and sketch its spectrum',
      'Give the harmonic amplitudes of square, triangle, sawtooth and pulse waves, and predict which harmonics are missing',
      'Work out the RMS value and the total harmonic distortion of a wave from its harmonics',
      'Explain how a low-pass filter rounds a square wave, and use rise time ≈ 0.35/bandwidth',
      'Explain where power-line harmonics come from and what the spectrum of a single pulse looks like',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 2, Theory (2.35 Circuits with Periodic Nonsinusoidal Sources, 2.35.1 Fourier Series; 2.36 Nonperiodic Sources)' },
      { book: 'floyd', where: 'Chapter 8, Introduction to Alternating Current and Voltage (section 8-8 Nonsinusoidal Waveforms)' },
      { book: 'grob', where: 'Chapter 15, Alternating Voltage and Current (15-12 Nonsinusoidal AC Waveforms, 15-13 Harmonic Frequencies)' },
    ],
    tags: ['harmonics', 'Fourier series', 'spectrum', 'square wave', 'THD', 'rise time', 'Gibbs phenomenon'],
    blocks: [
      { type: 'text', md:
        'Play the same note on a flute and on a violin. Both repeat at the same rate — the same pitch — yet nobody would mistake one for the other. The difference is in the **shape** of the wave, and a shape can be described another way: as a set of pure sine waves at 1, 2, 3, 4… times the note’s frequency, each with its own size. The flute’s set is mostly the first one; the violin’s has strong higher members. Your ear is, in effect, listening to that list.\n\n' +
        'The French mathematician Joseph Fourier showed that **every** repeating wave can be built this way. That idea runs through electronics: it explains why square waves ring and radiate, why filters round them off, why a scope needs more bandwidth than the signal’s frequency, and why the line voltage in an office full of computers is no longer a clean sine.' },

      { type: 'text', md:
        '## Fundamental and harmonics\n\n' +
        'A wave that repeats every $T$ seconds has a [[fundamental]] frequency $f_0 = 1/T$. Its [[harmonic|harmonics]] are sine waves at whole-number multiples: the 2nd harmonic at $2f_0$, the 3rd at $3f_0$, and so on (the fundamental is the 1st). A [[Fourier series]] lists how much of each the wave contains:' },
      { type: 'formula', tex: 'v(t) = V_0 + \\sum_{n=1}^{\\infty} V_n \\sin(n\\omega_0 t + \\phi_n) \\qquad \\omega_0 = 2\\pi f_0 = \\frac{2\\pi}{T}', where: [
        ['V_0', 'DC component: the average value of the wave'],
        ['V_n', 'peak amplitude of the $n$th harmonic'],
        ['\\phi_n', 'phase of the $n$th harmonic'],
        ['f_0', 'fundamental frequency, the wave’s own repetition rate'],
      ] },
      { type: 'callout', kind: 'note', title: 'Harmonics and overtones', md: 'Musicians count **overtones** from the first note *above* the fundamental, so the first overtone is the 2nd harmonic. Some books mix the two counts. In electronics the fundamental is always the 1st harmonic, and the 3rd harmonic of 1 kHz is 3 kHz.' },
      { type: 'text', md:
        'Plotting the amplitudes $V_n$ against frequency gives the wave’s [[spectrum]] — a row of lines at $f_0$, $2f_0$, $3f_0$, …. An oscilloscope shows a signal in the *time domain*; its spectrum is the same signal in the *frequency domain*.' },
      { type: 'figure', svg: twoViewsSvg(), caption: 'One wave, seen two ways. On the left a DC level and three sines add, point by point, to give the heavy curve, which repeats every 1 ms. On the right the spectrum lists the size of each part at its frequency: the DC level at 0 Hz, the fundamental at $1/T$ = 1 kHz and the harmonics at 2 and 3 kHz.' },
      { type: 'text', md: 'The common waves have simple spectra worth knowing by heart:' },
      { type: 'table', head: ['Wave (peak $A$)', 'Harmonics present', 'Amplitude of harmonic $n$', 'Fundamental’s share of the power'], rows: [
        ['Sine', 'only the 1st', '$A$', '100 %'],
        ['Square, ±A', 'odd only', '$\\dfrac{4A}{n\\pi}$', '81 %'],
        ['Triangle, ±A', 'odd only, alternating in sign', '$\\dfrac{8A}{\\pi^2 n^2}$', '98.6 %'],
        ['Sawtooth, ±A', 'all', '$\\dfrac{2A}{n\\pi}$', '61 %'],
        ['Pulse train, 0 to A, duty $D$', 'all, except where $nD$ is a whole number; DC $= AD$', '$\\dfrac{2A}{n\\pi}\\,|\\sin(n\\pi D)|$', 'depends on $D$'],
      ] },
      { type: 'figure', svg: spectraSvg(), caption: 'Waves of peak $A$ and their spectra, harmonics 1 to 9. The triangle’s harmonics shrink as $1/n^2$, so it is almost a sine; the jumps of the square and the sawtooth need harmonics that shrink only as $1/n$. The square’s fundamental is taller than the square itself.' },
      { type: 'text', md:
        'Two rules of thumb fall out of the table. **Symmetry decides which harmonics appear**: a wave whose second half is an upside-down copy of its first half (square, triangle, sine) has no even harmonics. And **sharpness decides how fast they fade**: a jump needs harmonics falling as $1/n$; a corner without a jump (the triangle) only $1/n^2$; a smooth wave, faster still. Try building them below.' },
      { type: 'sim', id: 'fourier-synthesis', params: { wave: 'square', N: 5, duty: 0.25 }, caption: 'Adding harmonics. The phasors spin at $f_0$, $3f_0$, $5f_0$… and add tip to tail; their sum traces the wave. Raise N: the square gets squarer, but the overshoot at each jump does not shrink — it only gets narrower.' },
      { type: 'example', title: 'The harmonics of a clock signal', problem: 'A 1 kHz square wave swings between +10 V and −10 V. Find the frequencies and amplitudes of its first three harmonics that are not zero.', steps: [
        'A square wave has only odd harmonics, so they are at **1 kHz, 3 kHz and 5 kHz**.',
        'Fundamental: $V_1 = 4A/\\pi = 4 \\times 10/\\pi =$ **12.73 V** peak — larger than the square wave itself, which the other harmonics trim back.',
        '3rd: $V_3 = V_1/3 =$ **4.24 V**; 5th: $V_5 = V_1/5 =$ **2.55 V**.',
      ] },
      { type: 'keys', title: 'Amplitude of the 3rd harmonic of a ±10 V square wave', calc: '4*10/(3*pi)', unit: 'V', caption: 'The same keys with 5 or 7 in place of 3 give the 5th and 7th harmonics.' },
      { type: 'check', question: { type: 'numeric', q: 'A square wave switches between +5 V and −5 V. What is the peak amplitude of its 5th harmonic?', answer: 1.273, unit: 'V', tolerance: 0.02, calc: '4*5/(5*pi)', hint: '$V_n = 4A/(n\\pi)$ for odd $n$.', explain: '$V_5 = 4 \\times 5/(5\\pi) = 4/\\pi = 1.27$ V.' } },

      { type: 'text', md:
        '### Pulse trains: the duty cycle decides\n\n' +
        'A pulse train that is high for a fraction $D$ of each period has a DC level $AD$, and a harmonic $n$ vanishes whenever $nD$ is a whole number — when a whole number of that harmonic’s cycles fits exactly in the pulse. At 50 % duty that removes every even harmonic (it is a square wave sitting on DC). At 25 % it removes the 4th, 8th, 12th…; at 10 % the 10th, 20th…. Narrow pulses spread their energy over many harmonics of nearly equal size, which is why short pulses are hard to filter and good at causing interference.' },
      { type: 'figure', svg: dutySvg(), caption: 'Pulse trains of height $A$ and their spectra up to the 20th harmonic. The red circles mark the harmonics that vanish, where $nD$ is a whole number. As the pulse narrows, the DC level and the low harmonics shrink and the harmonics become nearly equal in size.' },
      { type: 'text', md:
        '### The Gibbs overshoot\n\n' +
        'Cut a square wave’s series off after any number of harmonics and the sum overshoots each jump by about **9 % of the jump** (18 % of $A$ for a ±$A$ square), then rings. Adding more harmonics squeezes the ringing closer to the edge but never makes it smaller. This is the [[Gibbs phenomenon]], and you will see it on real circuits: any system that passes a square wave’s harmonics evenly up to a sharp cut-off — a steep filter, a band-limited channel — rings at its edges in the same way.' },
      { type: 'figure', svg: gibbsSvg(), caption: 'The series cut off after the 9th and after the 49th harmonic, close to a jump. More harmonics make the edge steeper and crowd the ripple toward it, but the first peak stays at 1.18 $A$.' },

      { type: 'text', md:
        '## RMS and total harmonic distortion\n\n' +
        'Harmonics at different frequencies do not interfere with each other’s heating, so their **powers add**. The RMS value of a wave is the root of the sum of the squares of its parts:' },
      { type: 'formula', tex: 'V_{\\text{rms}} = \\sqrt{V_0^2 + V_{1,\\text{rms}}^2 + V_{2,\\text{rms}}^2 + \\cdots} \\qquad \\text{THD} = \\frac{\\sqrt{V_2^2 + V_3^2 + V_4^2 + \\cdots}}{V_1}', where: [
        ['V_0', 'DC component'],
        ['V_{n,\\text{rms}}', 'RMS value of harmonic $n$, $V_n/\\sqrt 2$ for a sine of peak $V_n$'],
        ['\\text{THD}', 'total harmonic distortion: the harmonics’ combined size as a fraction of the fundamental (use all RMS or all peak values)'],
      ] },
      { type: 'text', md:
        'A ±$A$ square wave has an RMS value of exactly $A$ (it is always at $\\pm A$). Its fundamental alone has an RMS value of $4A/(\\pi\\sqrt2) = 0.900A$, so the fundamental carries $0.900^2 = 81\\,\\%$ of the power and the infinite tail of harmonics carries the other 19 %.\n\n' +
        '[[total harmonic distortion|Total harmonic distortion]] measures how far a wave is from a pure sine. It is how amplifier and power-supply quality is quoted: a good audio amplifier has a THD below 0.1 %, a clipped one several percent, and a square wave 48 %. It is often given in decibels as well: 1 % is −40 dB. The [power amplifier lesson](#lesson-power-amplifiers) shows where it comes from.' },
      { type: 'figure', svg: clippingSvg(), caption: 'A sine with its peaks cut off at 80 % (the dashed curve is the clean sine), and its harmonics in dB below the fundamental. In (a) the second half-cycle is still an upside-down copy of the first, so only odd harmonics appear; in (b) that symmetry is lost and even harmonics appear too.' },
      { type: 'example', title: 'THD from a spectrum analyzer', problem: 'An amplifier is driven with a pure 1 kHz sine. A spectrum analyzer shows 2.00 V rms at 1 kHz, 12 mV at 2 kHz, 40 mV at 3 kHz and 15 mV at 5 kHz. Find the THD and the total RMS output.', steps: [
        'Harmonics combined: $\\sqrt{0.012^2 + 0.040^2 + 0.015^2} = \\sqrt{0.001969} = 44.4$ mV.',
        '$\\text{THD} = 44.4\\ \\text{mV}/2.00\\ \\text{V} =$ **2.2 %**, or $20\\log(0.0222) = -33$ dB.',
        'Total RMS: $\\sqrt{2.00^2 + 0.001969} = 2.0005$ V. The harmonics are clearly audible yet change a meter reading by only 0.02 % — THD needs a spectrum analyzer or a distortion meter, not a voltmeter.',
      ] },

      { type: 'text', md:
        '## Filters round the corners\n\n' +
        'Pass a square wave through a filter and each harmonic is treated separately: it comes out multiplied by the filter’s gain at **its** frequency, and shifted by the filter’s phase there. A [[low-pass filter]] ([the RC filter](#lesson-passive-filters)) passes the fundamental and cuts the high harmonics that make the sharp edges, so the corners come out rounded. When the cut-off is well above $f_0$ the wave keeps its shape with softened edges. When it is near $f_0$ the edges turn into slow exponential curves that only just reach the top and bottom. When it is well below $f_0$ the harmonics are cut far more than the fundamental, and the output shrinks to a small triangle that is close to a sine. Watch both views together below.' },
      { type: 'sim', id: 'square-rc-spectrum', params: { f0: 2000, R: 1000, C: 10e-9 }, caption: 'A square wave through an RC low-pass filter, in time and in frequency. Each harmonic is scaled by the filter’s curve. Here $f_c$ is 15.9 kHz, eight times $f_0$, so only the edges soften. Switch C to 1 µF ($f_c$ = 159 Hz, far below $f_0$) and the output shrinks to a small triangle: the filter now acts as an integrator, and the fundamental dominates what is left.' },
      { type: 'text', md:
        'The edge speed and the bandwidth are two views of the same thing. An RC filter’s output rises from 10 % to 90 % in $2.2RC$, and its cut-off frequency is $f_c = 1/(2\\pi RC)$; eliminating $RC$ gives a rule used across electronics:' },
      { type: 'formula', tex: 't_r \\approx \\frac{0.35}{f_{\\text{BW}}}', where: [
        ['t_r', '10–90 % rise time of a step through the system'],
        ['f_{\\text{BW}}', 'the system’s −3 dB bandwidth (exact for a first-order low-pass, close for most scopes and amplifiers)'],
      ] },
      { type: 'figure', svg: riseTimeSvg(), caption: 'The same filter (1 kΩ and 100 nF) in time and in frequency. A slower edge and a lower cut-off are one fact: halve the bandwidth and the rise time doubles.' },
      { type: 'example', title: 'Can this scope see that edge?', problem: 'A 1 MHz logic signal has edges that rise in 5 ns. (a) What bandwidth does its spectrum extend to? (b) A 100 MHz oscilloscope has its own rise time; what rise time will it display?', steps: [
        '(a) $f_{\\text{BW}} \\approx 0.35/5\\ \\text{ns} =$ **70 MHz** — seventy times the clock frequency. It is the edges, not the clock rate, that set the bandwidth needed.',
        '(b) The scope’s rise time is $0.35/100\\ \\text{MHz} = 3.5$ ns. Rise times through a chain combine roughly as the root of the sum of squares: $\\sqrt{5^2 + 3.5^2} =$ **6.1 ns**, so the scope makes the edge look about 20 % slower than it is. The [oscilloscope lesson](#lesson-oscilloscope) covers choosing a scope; a common rule is a bandwidth three to five times the signal’s.',
      ] },
      { type: 'check', question: { type: 'numeric', q: 'A square wave is passed through an RC low-pass filter with a cut-off frequency of 10 kHz. What is the 10–90 % rise time of the output edges?', answer: 35, unit: 'µs', tolerance: 0.03, calc: [{ expr: '0.35/10e3', label: '$t_r = 0.35/f_c$', unit: 's' }], hint: 'Use $t_r \\approx 0.35/f_{BW}$.', explain: '$t_r = 0.35/10\\ \\text{kHz} = 35\\ \\mu\\text{s}$ (the same as $2.2RC$ with $RC = 15.9\\ \\mu\\text{s}$).' } },

      { type: 'text', md:
        '## Harmonics on the power line\n\n' +
        'The line voltage from a wall outlet starts as a good sine, but many loads do not draw a sinusoidal current. A [[rectifier]] with a smoothing capacitor — the input of most electronic equipment ([rectifiers](#lesson-rectifiers)) — only conducts when the line voltage rises above the capacitor’s voltage, near each peak. The current arrives in short, tall pulses, which are rich in odd harmonics: 180 Hz, 300 Hz, 420 Hz… on a 60 Hz supply.' },
      { type: 'figure', svg: lineCurrentSvg(), caption: 'A capacitor-input rectifier draws current in pulses about 2.5 ms wide (of a 16.7 ms cycle) at the voltage peaks. The pulses are half-wave symmetric, so only odd harmonics appear — and here the 3rd is nearly 90 % of the fundamental, the 5th 70 % and the 7th almost half.' },
      { type: 'text', md:
        'These harmonic currents do no useful work but still heat cables and transformers, and they distort the voltage for everyone else on the circuit (the flattened tops of the line-voltage wave in an office are their signature). In a three-phase building the 3rd harmonics of the three phases are **in step**, so instead of canceling in the shared neutral wire they add: the neutral can carry more current than any phase. That is why standards limit the harmonic currents equipment may draw, and why larger power supplies include **power-factor correction**, a switch-mode stage that makes the input current follow the voltage as a sine.' },
      { type: 'callout', kind: 'safety', title: 'Harmonics are a design matter, not a DIY one', md: 'Overheated neutral conductors and transformers in buildings with many electronic loads are a real fire hazard. Measuring or curing them means working on energized electrical panels with special instruments: that is for qualified electricians and engineers. On the bench, look at power-line harmonics only through an isolated, purpose-made adapter or a current clamp, never by connecting a scope to the AC line.' },

      { type: 'text', md:
        '## Signals that do not repeat\n\n' +
        'A single pulse has no period, so it has no fundamental and no separate harmonics. Its spectrum is **continuous**: a smooth spread of frequencies instead of a row of lines (it is the limit of a pulse train whose period grows without end, so the lines crowd together). The rule of thumb is that a pulse of width $\\tau$ spreads its energy up to about $1/\\tau$, and the sharper its edges the further its spectrum reaches. A switch closing in a nanosecond splashes energy across hundreds of megahertz — the source of a lot of radio interference.' },
      { type: 'figure', svg: singlePulseSvg(), caption: 'The same pulse sent more and more rarely (each spectrum scaled to the same height). The lines always sit under one envelope, whose first zero is at $1/\\tau$; as the gaps between pulses grow the lines crowd together, and for a single pulse they merge into a continuous spectrum.' },
      { type: 'text', md:
        'A **spectrum analyzer** displays a signal’s spectrum directly: amplitude, usually in dB, against frequency. Most digital oscilloscopes can do the same with an **FFT** (fast Fourier transform) of the samples they capture, which makes harmonics, hum and interference easy to spot even when they are invisible on the time trace.' },
      { type: 'text', md: '## Build it yourself\n\nThe RC low-pass filter is ready in the **analog circuit builder**. It starts with a sine from the generator; a sine has only one harmonic, so the filter can only shrink and delay it. Give it a square wave and the filter has a whole row of harmonics to treat differently.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'rc-low-pass', height: 400 }, title: 'Round off a square wave',
        caption: 'Select the generator V1 and change its waveform to **square**. With 1 kΩ and 100 nF the cut-off is 1.59 kHz, so at 1 kHz the output is a row of exponential curves that only just reach the top and bottom (1.97 V peak to peak). Raise the frequency to 5 kHz and it shrinks to a triangle-like wave of about 0.93 V peak to peak; lower it to 200 Hz and only the corners are rounded.' },
      { type: 'keypoints', items: [
        'Any periodic wave is a DC level plus a fundamental at $f_0 = 1/T$ plus harmonics at $nf_0$; the list of their sizes is the spectrum.',
        'Square: odd harmonics, $4A/(n\\pi)$. Triangle: odd, $8A/(\\pi^2n^2)$. Sawtooth: all, $2A/(n\\pi)$. Pulse train: harmonic $n$ vanishes when $nD$ is a whole number.',
        'Jumps need harmonics falling as $1/n$; a truncated series overshoots each jump by about 9 % (Gibbs), however many terms are used.',
        'Powers add: $V_{\\text{rms}} = \\sqrt{V_0^2 + \\sum V_{n,\\text{rms}}^2}$. THD $= \\sqrt{V_2^2 + V_3^2 + \\cdots}/V_1$.',
        'A filter scales each harmonic by its gain at that frequency; low-pass filters round edges. Rise time $t_r \\approx 0.35/f_{\\text{BW}}$.',
        'Rectifier loads draw pulses of current, rich in odd harmonics of the line frequency; a single pulse has a continuous spectrum about $1/\\tau$ wide.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'A 2 kHz square wave is fed into a narrow band-pass filter tuned to 4 kHz. What comes out?', choices: [
        'Almost nothing: a square wave has no 2nd harmonic',
        'A 4 kHz sine half the size of the fundamental',
        'A 4 kHz square wave',
        'A 2 kHz sine',
      ], answer: 0, explain: 'A square wave has only odd harmonics: 2, 6, 10 kHz… There is nothing at 4 kHz for the filter to pass. Tune it to 6 kHz and a sine one third the size of the fundamental appears.' },
      { type: 'numeric', q: 'A square wave switching between +3 V and −3 V runs at 500 Hz. What is the peak amplitude of its component at 1.5 kHz?', answer: 1.273, unit: 'V', tolerance: 0.02, calc: '4*3/(3*pi)', explain: '1.5 kHz is the 3rd harmonic: $V_3 = 4A/(3\\pi) = 4 \\times 3/(3\\pi) = 1.27$ V.' },
      { type: 'multi', q: 'A pulse train has a duty cycle of 20 %. Which harmonics are missing from its spectrum? (Select all.)', choices: ['2nd', '4th', '5th', '10th', '15th'], answer: [2, 3, 4], explain: 'Harmonic $n$ vanishes when $nD$ is a whole number: $n \\times 0.2$ is whole for $n$ = 5, 10, 15, …. The 2nd and 4th are present.' },
      { type: 'numeric', q: 'A wave contains a 6 V rms fundamental and harmonics of 1.2 V, 0.9 V and 0.4 V rms. What is its total harmonic distortion?', answer: 25.87, unit: '%', tolerance: 0.02, calc: [{ expr: 'sqrt(1.2^2+0.9^2+0.4^2)', label: 'harmonics combined', unit: 'V' }, { expr: 'Ans/6*100', label: 'THD' }], explain: 'Harmonics: $\\sqrt{1.2^2 + 0.9^2 + 0.4^2} = \\sqrt{2.41} = 1.552$ V. THD $= 1.552/6 = 0.259$, or **25.9 %** — a badly distorted wave.' },
      { type: 'numeric', q: 'A signal has a DC level of 2 V and an AC part that is a 3 V rms sine. What is its total RMS value?', answer: 3.606, unit: 'V', tolerance: 0.02, calc: 'sqrt(2^2+3^2)', explain: 'DC and AC powers add: $\\sqrt{2^2 + 3^2} = \\sqrt{13} = 3.61$ V rms.' },
      { type: 'tf', q: 'Adding more harmonics to a truncated square-wave series makes the overshoot at each jump smaller and smaller, until it disappears.', answer: false, explain: 'The overshoot stays at about 9 % of the jump (the Gibbs phenomenon); more harmonics only make it narrower and push it closer to the edge.' },
      { type: 'numeric', q: 'An amplifier has a −3 dB bandwidth of 2 MHz. Roughly what is the 10–90 % rise time of its output for a fast input step?', answer: 175, unit: 'ns', tolerance: 0.03, calc: [{ expr: '0.35/2e6', unit: 's' }], explain: '$t_r \\approx 0.35/f_{BW} = 0.35/2\\ \\text{MHz} = 175$ ns.' },
      { type: 'mcq', q: 'Why does a triangle wave look and sound much closer to a sine than a square wave does?', choices: [
        'Its harmonics fall as 1/n², so they are tiny compared with the fundamental',
        'It has no harmonics at all',
        'It has only even harmonics, which the ear ignores',
        'Its fundamental is twice as large as a square wave’s',
      ], answer: 0, explain: 'The triangle has no jumps, only corners, so its harmonics fall as $1/n^2$: the 3rd is 1/9 of the fundamental, the 5th 1/25. Its fundamental carries 98.6 % of the power, against 81 % for a square wave.' },
      { type: 'order', q: 'A square wave passes through an RC low-pass filter whose cut-off is lowered step by step. Put the output shapes in order, starting with the highest cut-off.', items: [
        'A square wave with slightly softened edges',
        'Exponential rises and falls that just reach the top and bottom',
        'A triangle-like wave that never reaches the top or bottom',
        'A very small triangle, a few percent of the input, dominated by its fundamental',
      ], explain: 'Lowering the cut-off removes harmonics from the top down. With most harmonics passed, only the edges soften; then the edges become visible exponentials; then the output never settles and looks like a triangle; finally, with the cut-off far below $f_0$, the filter acts as an integrator: every harmonic is cut in proportion to its frequency, so the square wave’s $1/n$ harmonics become a small triangle’s $1/n^2$ harmonics, and the fundamental dominates.' },
      { type: 'gen', exercise: 'harmonic-amplitude' },
    ],
  });
})();
