/* Lesson: Bench instruments: supplies, generators and counters (analog / practical). */
(function () {
  'use strict';
  const K = EL.practicalKit;

  /* ------------------------------------------------------------------ figures (EL.practicalKit.fig) */

  /** The output characteristic of a supply set to 12 V and 0.5 A, with three load lines. */
  function cvccSvg() {
    const Vset = 12, Ilim = 0.5, Rc = Vset / Ilim;
    const b = K.fig(720, 330, 'The output of a bench supply set to 12 volts with a 0.5 ampere limit, plotted as voltage against current: a horizontal constant-voltage line at 12 volts out to 0.5 amperes, then a vertical constant-current line down to zero. Load lines for 100 ohms, for the 24 ohm crossover and for 10 ohms meet it at 12 volts and 0.12 amperes, at the corner, and at 5 volts and 0.5 amperes');
    const C = b.C;
    const P = b.plot({ x: 62, y: 34, w: 390, h: 236, x0: 0, x1: 1, y0: 0, y1: 16 });
    b.poly([[P.X(0), P.Y(0)], [P.X(0), P.Y(Vset)], [P.X(Ilim), P.Y(Vset)]], { fill: C.good, fop: 0.12 });
    b.poly([[P.X(0), P.Y(0)], [P.X(Ilim), P.Y(Vset)], [P.X(Ilim), P.Y(0)]], { fill: C.bad, fop: 0.1 });
    P.xticks([0, 0.2, 0.4, 0.6, 0.8, 1]);
    P.yticks([0, 4, 8, 12, 16]);
    P.axes();
    // load lines V = I R
    const load = (R, col, dash) => {
      const iEnd = Math.min(1, 16 / R);
      P.path([[0, 0], [iEnd, iEnd * R]], { c: col, w: 2, dash });
      return [iEnd, iEnd * R];
    };
    const e1 = load(100, C.accent);
    const e2 = load(Rc, C.muted, '6 4');
    const e3 = load(10, C.analog);
    // the supply's characteristic
    P.path([[0, Vset], [Ilim, Vset]], { c: C.good, w: 3.6 });
    P.path([[Ilim, Vset], [Ilim, 0]], { c: C.bad, w: 3.6 });
    const op = (R) => {
      const s = K.supply(Vset, Ilim, R);
      return [s.I, s.V];
    };
    const p1 = op(100), p3 = op(10);
    b.dot(P.X(p1[0]), P.Y(p1[1]), { c: C.accent, r: 5 });
    b.dot(P.X(Ilim), P.Y(Vset), { c: C.muted, r: 5 });
    b.dot(P.X(p3[0]), P.Y(p3[1]), { c: C.analog, r: 5 });
    b.text(P.X(e1[0]) + 8, P.Y(e1[1]) + 12, 'R_L = 100 Ω', { sz: 12.5, b: 1, c: C.accent, a: 'l' });
    b.text(P.X(e2[0]) + 8, P.Y(e2[1]) + 12, 'R_c = 24 Ω', { sz: 12.5, b: 1, c: C.muted, a: 'l' });
    b.text(P.X(e3[0]) - 4, P.Y(e3[1]) - 9, 'R_L = 10 Ω', { sz: 12.5, b: 1, c: C.analog, a: 'r' });
    b.text(P.X(0.2), P.Y(12) - 9, '12 V, 0.12 A', { sz: 12.5, b: 1, c: C.accent, a: 'l' });
    b.text(P.X(Ilim) + 12, P.Y(p3[1]) + 18, '5 V, 0.5 A', { sz: 12.5, b: 1, c: C.analog, a: 'l' });
    b.text(P.X(0.31), P.Y(Vset) + 18, 'CV', { sz: 14, b: 1, c: C.good });
    b.text(P.X(Ilim) - 9, P.Y(8) + 4, 'CC', { sz: 14, b: 1, c: C.bad, a: 'r' });
    b.text(P.X(0.5), 312, 'output current I (A)', { sz: 12.5, c: C.muted });
    b.text(20, 24, 'output voltage V (V)', { sz: 12.5, c: C.muted, a: 'l' });
    // key
    const kx = 486;
    b.line(kx, 66, kx + 26, 66, { c: C.good, w: 3.6 });
    b.text(kx + 34, 70.5, 'Constant voltage (CV)', { sz: 13, b: 1, c: C.good, a: 'l' });
    b.text(kx, 92, 'V = V_{set} = 12 V; the load', { sz: 12.5, a: 'l' });
    b.text(kx, 109, 'takes the current it wants', { sz: 12.5, a: 'l' });
    b.line(kx, 144, kx + 26, 144, { c: C.bad, w: 3.6 });
    b.text(kx + 34, 148.5, 'Constant current (CC)', { sz: 13, b: 1, c: C.bad, a: 'l' });
    b.text(kx, 170, 'I = I_{lim} = 0.5 A; the voltage', { sz: 12.5, a: 'l' });
    b.text(kx, 187, 'falls to I_{lim}R_L', { sz: 12.5, a: 'l' });
    b.line(kx, 222, kx + 26, 222, { c: C.muted, w: 2, dash: '6 4' });
    b.text(kx + 34, 226.5, 'Crossover', { sz: 13, b: 1, c: C.muted, a: 'l' });
    b.text(kx, 248, 'R_c = V_{set} / I_{lim} = 24 Ω', { sz: 12.5, a: 'l' });
    b.text(kx, 265, 'steeper load lines end on CV,', { sz: 12.5, a: 'l' });
    b.text(kx, 282, 'flatter ones on CC', { sz: 12.5, a: 'l' });
    return b.svg();
  }

  /** Two floating outputs in series, in series with the middle as common, and in parallel. */
  function dualSvg() {
    const b = K.fig(760, 282, 'Two floating supply outputs of 15 volts connected three ways. In series, plus of one to minus of the other, they give 30 volts. In series with the middle connection taken as common they give plus 15 and minus 15 volt rails. In parallel, plus to plus and minus to minus, they give 15 volts at up to 6 amperes');
    const C = b.C;
    const out = (x, y, n, sub) => {
      b.rect(x, y, 84, 46, { r: 8, fill: C.panel, c: C.line, w: 1.6 });
      b.text(x + 42, y + 20, 'output ' + n, { sz: 12.5, b: 1 });
      b.text(x + 42, y + 36, sub, { sz: 12, c: C.muted });
      b.circle(x + 42, y, 5, { fill: C.pos, c: C.ink, w: 1.2 });
      b.circle(x + 42, y + 46, 5, { fill: C.ink, c: C.ink, w: 1.2 });
      b.text(x + 56, y - 5, '+', { sz: 14, b: 1, c: C.pos });
      b.text(x + 56, y + 60, '−', { sz: 14, b: 1 });
    };
    const series = (x0, rails) => {
      b.panel(x0, 10, 240, 262, rails ? 'Series, middle as common' : 'Series');
      const x = x0 + 76;
      b.wire([[x, 70], [x, 56], [x0 + 166, 56]]);
      b.line(x, 116, x, 150);
      b.wire([[x, 196], [x, 210], [x0 + 166, 210]]);
      out(x0 + 34, 70, 1, '15 V');
      out(x0 + 34, 150, 2, '15 V');
      b.term(x0 + 166, 56);
      b.term(x0 + 166, 210);
      if (rails) {
        b.line(x, 133, x0 + 166, 133);
        b.dot(x, 133);
        b.term(x0 + 166, 133);
        b.text(x0 + 176, 60.5, '+15 V', { sz: 13, b: 1, c: C.pos, a: 'l' });
        b.text(x0 + 176, 137.5, '0 V', { sz: 13, b: 1, a: 'l' });
        b.text(x0 + 176, 153, 'common', { sz: 12, c: C.muted, a: 'l' });
        b.text(x0 + 176, 214.5, '−15 V', { sz: 13, b: 1, c: C.neg, a: 'l' });
        b.text(x0 + 120, 244, '± rails for an op-amp', { sz: 12.5, b: 1 });
        b.text(x0 + 120, 261, 'tracking: one knob sets both', { sz: 12, c: C.muted });
      } else {
        b.arrow(x0 + 166, 66, x0 + 166, 200, { c: C.accent, both: 1, w: 1.8 });
        b.text(x0 + 176, 137.5, '30 V', { sz: 13, b: 1, c: C.accent, a: 'l' });
        b.text(x0 + 120, 244, 'the voltages add', { sz: 12.5, b: 1 });
        b.text(x0 + 120, 261, '15 V + 15 V = 30 V', { sz: 12, c: C.muted });
      }
    };
    series(10, false);
    series(260, true);
    const x0 = 510;
    b.panel(x0, 10, 240, 262, 'Parallel');
    b.wire([[x0 + 60, 110], [x0 + 60, 84], [x0 + 196, 84]]);
    b.line(x0 + 152, 84, x0 + 152, 110);
    b.wire([[x0 + 60, 156], [x0 + 60, 182], [x0 + 196, 182]]);
    b.line(x0 + 152, 182, x0 + 152, 156);
    b.dot(x0 + 152, 84);
    b.dot(x0 + 152, 182);
    out(x0 + 18, 110, 1, '15 V, 3 A');
    out(x0 + 110, 110, 2, '15 V, 3 A');
    b.term(x0 + 196, 84);
    b.term(x0 + 196, 182);
    b.arrow(x0 + 196, 94, x0 + 196, 172, { c: C.accent, both: 1, w: 1.8 });
    b.text(x0 + 204, 137.5, '15 V', { sz: 13, b: 1, c: C.accent, a: 'l' });
    b.text(x0 + 120, 244, 'the currents add', { sz: 12.5, b: 1 });
    b.text(x0 + 120, 261, '3 A + 3 A = 6 A at 15 V', { sz: 12, c: C.muted });
    return b.svg();
  }

  /** The grounds a generator and a scope already share, and where the scope's ground clip may go. */
  function groundsSvg() {
    const b = K.fig(760, 364, 'A function generator and an oscilloscope, each joined to the building ground wiring through its power cord, so the shell of the generator output and the ground clip of the scope probe are already connected. The generator drives a divider of R1 and R2; the probe tip is on the node X between them and the ground clip on the circuit ground. Clipping the ground lead to node X instead would short X to ground through the instruments and bypass R2');
    const C = b.C;
    const g = { c: C.good, w: 2.6 };
    // the ground path: shell, case, cord, building wiring, cord, case, clip
    b.wire([[30, 76], [18, 76], [18, 322], [742, 322], [742, 76], [730, 76]], g);
    b.line(380, 322, 380, 326, { c: C.good });
    b.gnd(380, 324, { c: C.good });
    b.wire([[90, 112], [90, 252], [270, 252]], g);
    b.wire([[670, 112], [670, 252], [470, 252]], g);
    // the circuit under test
    b.line(270, 252, 470, 252, { w: 2.4 });
    b.wire([[130, 112], [130, 152], [300, 152]], { c: C.accent, w: 2.2 });
    b.res(300, 152, 400, 152, { len: 44 });
    b.res(400, 152, 400, 252, { len: 44 });
    b.wire([[630, 112], [630, 152], [412, 152]], { c: C.analog, w: 2.2 });
    b.dot(400, 152, { r: 4.5 });
    b.text(350, 136, 'R_1', { sz: 13, b: 1 });
    b.text(400, 138, 'X', { sz: 13, b: 1 });
    b.text(384, 208, 'R_2', { sz: 13, b: 1, a: 'r' });
    b.text(330, 271, 'circuit ground', { sz: 12.5, c: C.muted });
    // the wrong place for the clip
    b.wire([[670, 186], [436, 186], [410, 160]], { c: C.bad, w: 2, dash: '5 4' });
    b.xmark(640, 186, 6);
    b.text(424, 210, 'clipped to X instead: X is shorted to', { sz: 12.5, b: 1, c: C.bad, a: 'l' });
    b.text(424, 227, 'ground and R_2 is bypassed', { sz: 12.5, b: 1, c: C.bad, a: 'l' });
    b.check(480, 272, 6);
    b.text(492, 276.5, 'ground clip on circuit ground', { sz: 12.5, b: 1, c: C.good, a: 'l' });
    // instruments
    b.block(30, 40, 170, 72, 'function generator', '50 Ω output');
    b.block(560, 40, 170, 72, 'oscilloscope', 'channel 1');
    b.text(138, 136, 'signal', { sz: 12.5, c: C.accent, b: 1, a: 'l' });
    b.text(82, 136, 'BNC', { sz: 12.5, c: C.good, b: 1, a: 'r' });
    b.text(82, 152, 'shell', { sz: 12.5, c: C.good, b: 1, a: 'r' });
    b.text(622, 136, 'probe tip', { sz: 12.5, c: C.analog, b: 1, a: 'r' });
    b.text(678, 136, 'ground', { sz: 12.5, c: C.good, b: 1, a: 'l' });
    b.text(678, 152, 'clip', { sz: 12.5, c: C.good, b: 1, a: 'l' });
    b.text(30, 310, 'ground wire of the power cord', { sz: 12, c: C.muted, a: 'l' });
    b.text(730, 310, 'ground wire of the power cord', { sz: 12, c: C.muted, a: 'r' });
    b.text(400, 346, 'building ground wiring: shell and clip are already joined', { sz: 12.5, b: 1, c: C.good, a: 'l' });
    return b.svg();
  }

  /** The generator's waveforms, and what amplitude, offset, period and duty cycle mean. */
  function waveSvg() {
    const b = K.fig(760, 344, 'The five standard waveforms of a function generator, sine, square, triangle, ramp and pulse, above two annotated plots: a sine wave of 2 volts peak to peak with a DC offset of plus 1 volt and a period of 1 millisecond, and a pulse wave that is high for 0.25 milliseconds of each 1 millisecond period, a duty cycle of 25 percent');
    const C = b.C;
    const frac = (t) => t - Math.floor(t);
    const shapes = [
      ['sine', (t) => Math.sin(2 * Math.PI * t)],
      ['square', (t) => (frac(t) < 0.5 ? 1 : -1)],
      ['triangle', (t) => (frac(t + 0.25) < 0.5 ? 4 * frac(t + 0.25) - 1 : 3 - 4 * frac(t + 0.25))],
      ['ramp', (t) => 2 * frac(t) - 1],
      ['pulse', (t) => (frac(t) < 0.2 ? 1 : -1)],
    ];
    shapes.forEach(([name, fn], k) => {
      const x0 = 10 + k * 150;
      b.panel(x0, 10, 140, 104, name);
      const pts = [];
      const n = 240;
      for (let i = 0; i <= n; i++) {
        const t = (2 * i) / n;
        const v = fn(Math.min(t, 1.9999));
        // vertical edges: add the corner so that steps are drawn square
        if (i > 0) {
          const vp = fn(Math.min((2 * (i - 1)) / n, 1.9999));
          if (Math.abs(v - vp) > 1) pts.push([x0 + 16 + (108 * i) / n, 74 - 20 * vp]);
        }
        pts.push([x0 + 16 + (108 * i) / n, 74 - 20 * v]);
      }
      b.line(x0 + 16, 74, x0 + 124, 74, { c: C.grid, w: 1.2 });
      b.wire(pts, { c: C.accent, w: 2.2 });
    });
    // ---- amplitude, offset and period on a sine
    b.panel(10, 124, 366, 210, 'Amplitude, offset and period');
    let P = b.plot({ x: 66, y: 172, w: 232, h: 116, x0: 0, x1: 2, y0: -0.5, y1: 2.5 });
    P.xticks([0, 0.5, 1, 1.5, 2]);
    P.yticks([0, 1, 2], (v) => v + ' V');
    P.axes();
    b.line(P.X(0), P.Y(0), P.X(2), P.Y(0), { c: C.ink, w: 1.2 });
    b.line(P.X(0), P.Y(1), P.X(2) + 60, P.Y(1), { c: C.analog, w: 1.6, dash: '5 4' });
    P.curve((t) => 1 + Math.sin(2 * Math.PI * t), 0, 2);
    b.arrow(P.X(0.25), P.Y(2) - 7, P.X(1.25), P.Y(2) - 7, { c: C.ink, both: 1, w: 1.6, head: 7 });
    b.text(P.X(0.75), P.Y(2) - 15, 'period T = 1/f = 1 ms', { sz: 12.5, b: 1 });
    b.arrow(P.X(2) + 14, P.Y(0), P.X(2) + 14, P.Y(2), { c: C.accent, both: 1, w: 1.6, head: 7 });
    b.text(P.X(2) + 22, P.Y(1.5) + 4, '2 Vpp', { sz: 12.5, b: 1, c: C.accent, a: 'l' });
    b.text(P.X(2) + 22, P.Y(1) + 17, 'offset', { sz: 12.5, b: 1, c: C.analog, a: 'l' });
    b.text(P.X(2) + 22, P.Y(1) + 33, '+1 V', { sz: 12.5, b: 1, c: C.analog, a: 'l' });
    b.text(P.X(1), 324, 'time (ms)', { sz: 12.5, c: C.muted });
    // ---- duty cycle on a pulse
    b.panel(384, 124, 366, 210, 'Duty cycle of a pulse');
    P = b.plot({ x: 440, y: 172, w: 232, h: 116, x0: 0, x1: 2, y0: -0.5, y1: 2.5 });
    P.xticks([0, 0.5, 1, 1.5, 2]);
    P.yticks([0, 2], (v) => v + ' V');
    P.axes();
    b.line(P.X(0), P.Y(0), P.X(2), P.Y(0), { c: C.ink, w: 1.2 });
    P.path([[0, 0], [0, 2], [0.25, 2], [0.25, 0], [1, 0], [1, 2], [1.25, 2], [1.25, 0], [2, 0]]);
    b.arrow(P.X(0), P.Y(2) - 9, P.X(0.25), P.Y(2) - 9, { c: C.analog, both: 1, w: 1.6, head: 5 });
    b.text(P.X(0.32), P.Y(2) - 5, 'high for 0.25 ms', { sz: 12.5, b: 1, c: C.analog, a: 'l' });
    b.arrow(P.X(0), P.Y(1), P.X(1), P.Y(1), { c: C.ink, both: 1, w: 1.6, head: 7 });
    b.text(P.X(0.62), P.Y(1) - 6, 'T = 1 ms', { sz: 12.5, b: 1 });
    b.text(P.X(2) + 12, P.Y(1.5) + 4, 'duty', { sz: 12.5, b: 1, c: C.analog, a: 'l' });
    b.text(P.X(2) + 12, P.Y(1.5) + 20, 'cycle', { sz: 12.5, b: 1, c: C.analog, a: 'l' });
    b.text(P.X(2) + 12, P.Y(1.5) + 36, '25 %', { sz: 12.5, b: 1, c: C.analog, a: 'l' });
    b.text(P.X(1), 324, 'time (ms)', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** A generator set to 1 Vpp into a scope, without and with a 50 Ω through-terminator. */
  function termSvg() {
    const b = K.fig(760, 250, 'A function generator set to 1 volt peak to peak, an EMF of 2 volts peak to peak behind 50 ohms, connected by coaxial cable to the 1 megohm input of a scope. Without a terminator the scope shows 2.00 volts peak to peak. With a 50 ohm through-terminator at the scope input the EMF divides equally and the scope shows 1.00 volt peak to peak, as displayed');
    const C = b.C;
    const draw = (x0, term) => {
      b.panel(x0, 10, 366, 230, term ? 'With a 50 Ω terminator at the scope' : 'Straight into the scope');
      const X = (v) => x0 + v;
      b.box(X(14), 58, 128, 112, { dash: '6 4', c: C.muted, r: 8 });
      b.text(X(78), 188, 'generator, set to 1 Vpp', { sz: 12, c: C.muted });
      b.wire([[X(40), 102], [X(40), 84], [X(62), 84]]);
      b.res(X(62), 84, X(126), 84, { len: 40 });
      b.wire([[X(126), 84], [X(280), 84]]);
      b.wire([[X(40), 130], [X(40), 150], [X(280), 150]]);
      b.acsrc(X(40), 116);
      b.text(X(60), 114, 'EMF', { sz: 12.5, b: 1, a: 'l' });
      b.text(X(60), 130, '2 Vpp', { sz: 12.5, c: C.muted, a: 'l' });
      b.text(X(94), 70, '50 Ω', { sz: 12.5, b: 1 });
      // coax
      b.rect(X(150), 76, 70, 16, { r: 8, fill: C.bg, c: C.muted, w: 1.6 });
      b.line(X(150), 84, X(220), 84, { w: 2 });
      b.text(X(185), 68, 'coax', { sz: 12, c: C.muted });
      if (term) {
        b.res(X(250), 84, X(250), 150, { len: 40, c: C.analog });
        b.dot(X(250), 84);
        b.dot(X(250), 150);
        b.text(X(240), 114, '50 Ω', { sz: 12.5, b: 1, c: C.analog, a: 'r' });
        b.text(X(240), 130, 'terminator', { sz: 12, c: C.analog, a: 'r' });
      }
      b.block(X(280), 62, 72, 110, 'scope', '1 MΩ');
      b.text(X(316), 149, 'reads', { sz: 12, c: C.muted });
      b.text(X(316), 165, term ? '1.00 Vpp' : '2.00 Vpp', { sz: 12.5, b: 1, c: term ? C.good : C.bad });
      b.text(X(183), 214, term ? 'The EMF divides equally between the two 50 Ω: 1.00 Vpp.' : 'Almost no current flows, so all of the EMF arrives: 2.00 Vpp.', { sz: 12.5 });
      b.text(X(183), 230, term ? 'The display is right.' : 'Twice what the display says.', { sz: 12.5, b: 1, c: term ? C.good : C.bad });
    };
    draw(10, false);
    draw(384, true);
    return b.svg();
  }

  /** Direct digital synthesis: the block diagram, and a 4-bit accumulator stepped with M = 1 and M = 2. */
  function ddsSvg() {
    const N = 4, FULL = 1 << N, TICKS = 32;
    const b = K.fig(760, 392, 'Direct digital synthesis. A clock steps a phase accumulator, which adds the tuning word M on every tick; the accumulator value addresses a sine table, and a DAC and a low-pass filter make the output. Below, a 4-bit accumulator counting 0 to 15: with M equal to 1 it wraps around once every 16 clock ticks, with M equal to 2 once every 8, and the DAC output is a staircase sine wave of twice the frequency');
    const C = b.C;
    // ---- block diagram
    b.block(14, 30, 92, 56, 'clock', 'f_{clk}');
    b.block(146, 30, 150, 56, 'phase accumulator', 'N bits', { c: C.digital });
    b.block(336, 30, 118, 56, 'sine table', 'look-up', { c: C.digital });
    b.block(494, 30, 70, 56, 'DAC', null, { c: C.analog });
    b.block(604, 30, 100, 56, 'low-pass', 'filter', { c: C.analog });
    [[106, 144], [296, 334], [454, 492], [564, 602], [704, 738]].forEach(([x1, x2]) => b.arrow(x1, 58, x2, 58));
    b.text(744, 50, 'out', { sz: 12.5, b: 1, a: 'r' });
    b.arrow(221, 122, 221, 88, { c: C.digital });
    b.text(221, 138, 'tuning word M, added on every clock tick', { sz: 12.5, b: 1, c: C.digital });
    b.text(395, 104, 'phase → sine value', { sz: 12, c: C.muted });
    b.text(529, 104, 'steps', { sz: 12, c: C.muted });
    b.text(654, 104, 'smooth sine', { sz: 12, c: C.muted });
    // ---- the accumulator and the DAC output for two tuning words
    const stair = (M, fn) => {
      const pts = [];
      for (let k = 0; k < TICKS; k++) {
        const v = fn((M * k) % FULL);
        pts.push([k, v], [k + 1, v]);
      }
      return pts;
    };
    const key = (x, y) => {
      b.line(x, y - 4, x + 22, y - 4, { c: C.accent, w: 2.4 });
      b.text(x + 28, y, 'M = 1', { sz: 12.5, b: 1, c: C.accent, a: 'l' });
      b.line(x + 78, y - 4, x + 100, y - 4, { c: C.analog, w: 2.4 });
      b.text(x + 106, y, 'M = 2', { sz: 12.5, b: 1, c: C.analog, a: 'l' });
    };
    b.panel(10, 156, 366, 226, 'Accumulator value, N = 4 bits');
    let P = b.plot({ x: 56, y: 204, w: 300, h: 128, x0: 0, x1: TICKS, y0: 0, y1: FULL });
    P.xticks([0, 8, 16, 24, 32]);
    P.yticks([0, 8, 16]);
    P.axes();
    P.path(stair(2, (v) => v), { c: C.analog, w: 2 });
    P.path(stair(1, (v) => v), { c: C.accent, w: 2.2 });
    key(226, 183);
    b.text(P.X(16), 368, 'clock ticks', { sz: 12.5, c: C.muted });
    b.panel(384, 156, 366, 226, 'DAC output, before the filter');
    P = b.plot({ x: 430, y: 204, w: 300, h: 128, x0: 0, x1: TICKS, y0: -1.25, y1: 1.25 });
    P.xticks([0, 8, 16, 24, 32]);
    P.yticks([-1, 0, 1], (v) => (v < 0 ? '−1' : String(v)));
    P.axes();
    b.line(P.X(0), P.Y(0), P.X(TICKS), P.Y(0), { c: C.ink, w: 1.2 });
    const sine = (v) => Math.sin((2 * Math.PI * v) / FULL);
    P.path(stair(2, sine), { c: C.analog, w: 2 });
    P.path(stair(1, sine), { c: C.accent, w: 2.2 });
    b.text(P.X(16), 368, 'clock ticks', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** A conventional frequency counter, with the signal at each stage. */
  function counterSvg() {
    const b = K.fig(760, 286, 'Block diagram of a conventional frequency counter. The input signal is amplified and squared up by a Schmitt trigger, passes the main gate while the gate is open, and the pulses that get through are counted and displayed. A 10 megahertz crystal timebase is divided down to open the gate for an exact gate time');
    const C = b.C;
    const yS = 76;
    b.arrow(16, yS, 88, yS);
    b.block(90, 48, 150, 56, 'input amplifier', 'and Schmitt trigger');
    b.arrow(240, yS, 318, yS);
    b.block(320, 48, 100, 56, 'main gate', null, { c: C.bad });
    b.arrow(420, yS, 508, yS);
    b.block(510, 48, 150, 56, 'decade counter', 'and display', { c: C.digital });
    // the signal at each stage
    const sine = [], sq = [], burst = [];
    for (let k = 0; k <= 60; k++) sine.push([20 + k, 46 - 9 * Math.sin((k / 60) * 6 * Math.PI)]);
    for (let k = 0; k < 4; k++) sq.push([248 + k * 16, 52], [248 + k * 16, 36], [256 + k * 16, 36], [256 + k * 16, 52], [264 + k * 16, 52]);
    burst.push([428, 52], [440, 52]);
    for (let k = 0; k < 3; k++) burst.push([440 + k * 16, 52], [440 + k * 16, 36], [448 + k * 16, 36], [448 + k * 16, 52], [456 + k * 16, 52]);
    burst.push([500, 52]);
    b.wire(sine, { c: C.analog, w: 1.8 });
    b.wire(sq, { c: C.analog, w: 1.8 });
    b.wire(burst, { c: C.analog, w: 1.8 });
    b.text(50, 100, 'input', { sz: 12.5, b: 1 });
    b.text(585, 124, 'count N, shown as N / T_{gate}', { sz: 12.5, b: 1, c: C.digital });
    // timebase, divider and the gate signal
    b.block(90, 186, 150, 56, 'timebase', '10 MHz crystal');
    b.arrow(240, 214, 298, 214);
    b.block(300, 186, 140, 56, 'divider', 'sets the gate time');
    b.arrow(370, 186, 370, 106, { c: C.bad });
    b.wire([[384, 164], [396, 164], [396, 146], [470, 146], [470, 164], [482, 164]], { c: C.bad, w: 1.8 });
    b.arrow(398, 136, 468, 136, { c: C.bad, both: 1, w: 1.4, head: 6 });
    b.text(433, 128, 'T_{gate}', { sz: 12.5, b: 1, c: C.bad });
    b.text(492, 160, 'gate open', { sz: 12.5, b: 1, c: C.bad, a: 'l' });
    b.text(380, 270, 'With a 1 s gate, the count is the frequency in hertz.', { sz: 12.5 });
    return b.svg();
  }

  EL.lesson({
    id: 'bench-instruments',
    subcategory: 'practical',
    title: 'Bench instruments: supplies, generators and counters',
    summary: 'The instruments that power and feed a circuit under test: the bench supply and its constant-voltage and constant-current modes, the function generator and its 50 Ω output, direct digital synthesis, the frequency counter with its gate, ±1 count and timebase, and the LCR meters, substitution boxes, PC instruments and cables that complete a bench.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Use a bench supply’s voltage setting and current limit, predict whether it runs in CV or CC mode and what it delivers into a load',
      'Connect dual supplies in series, parallel or tracking to make higher voltages, more current or ± rails',
      'Set up a function generator and predict the amplitude its 50 Ω output delivers into any load',
      'Explain direct digital synthesis and calculate its output frequency and resolution',
      'Explain how a frequency counter works, and calculate its resolution and accuracy from the gate time and the timebase',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 7, Hands-on Electronics (7.5 The Electronics Laboratory: 7.5.2 Test Equipment, 7.5.4 DC Power Supplies, 7.5.7 General-Purpose Function Generator, 7.5.8 Frequency Counter, 7.5.10 Miscellaneous Test Equipment, 7.5.11 Multifunction PC Instruments, 7.5.13 Variable Transformers, or Variacs, 7.5.14 Substitution Boxes, 7.5.15 Test Cables, Connectors, and Adapters)' },
      { book: 'scherz', where: 'Appendix B, Error Analysis' },
      { book: 'maini', where: 'Chapter 16, Troubleshooting Digital Circuits and Test Equipment (16.14 Frequency Counter, 16.15 Frequency Synthesizers and Synthesized Function/Signal Generators, 16.18 Computer–Instrument Interface Standards, 16.19 Virtual Instrumentation)' },
    ],
    tags: ['bench power supply', 'constant voltage', 'constant current', 'cv', 'cc', 'current limit', 'tracking', 'function generator', 'signal generator', '50 ohm', 'termination', 'dds', 'frequency counter', 'gate time', 'reciprocal counter', 'timebase', 'ppm', 'lcr meter', 'substitution box', 'bnc'],
    blocks: [
      {
        type: 'text',
        md:
          'A test bench has two kinds of instrument. Some **look** at a circuit: the [multimeter](#lesson-multimeters) and the [oscilloscope](#lesson-oscilloscope). Others **drive** it: a power supply to run it and a signal generator to give it something to work on. A frequency counter then measures the one quantity electronics can measure more precisely than any other: frequency.\n\n' +
          'Each of these instruments has a model behind it that is worth knowing, because it predicts what the instrument really does when it meets your circuit: a supply that stops being a voltage source, a generator whose amplitude doubles, a counter whose last digit cannot be trusted.',
      },
      { type: 'text', md: '## The bench power supply' },
      {
        type: 'text',
        md:
          'A **[[bench power supply]]** is a regulated, adjustable DC source, typically 0–30 V and 0–3 A, often with two or three outputs. It has two knobs, and the second matters as much as the first:\n\n' +
          '* **Voltage** sets $V_{set}$, the voltage it tries to hold.\n' +
          '* **Current limit** sets $I_{lim}$, the most current it will deliver.\n\n' +
          'As long as the load draws less than $I_{lim}$ at $V_{set}$, the supply works in **[[constant-voltage mode]]** (CV): the output stays at $V_{set}$ and the load takes whatever current it wants. Ask for more and it switches to **[[constant-current mode]]** (CC): the output current stays at $I_{lim}$ and the voltage falls to whatever that current makes across the load. A lamp on the front panel shows which mode it is in.',
      },
      {
        type: 'formula',
        tex: 'R_c = \\frac{V_{set}}{I_{lim}} \\qquad R_L > R_c:\\ V = V_{set},\\ I = \\frac{V_{set}}{R_L} \\qquad R_L < R_c:\\ I = I_{lim},\\ V = I_{lim}R_L',
        caption: 'The crossover resistance divides the two modes. Above it the supply is a voltage source; below it, a current source.',
        where: [['R_c', 'crossover resistance'], ['V_{set}', 'the voltage setting'], ['I_{lim}', 'the current limit'], ['R_L', 'the load resistance']],
      },
      { type: 'figure', svg: cvccSvg(), caption: 'On the V–I plane the supply’s output is an L-shaped boundary, here for 12 V and 0.5 A. The load line $V = IR_L$ meets it on the CV part for loads above the crossover resistance and on the CC part for loads below it.' },
      { type: 'sim', id: 'bench-supply', caption: 'Turn the load down past the crossover and watch the operating point slide down the CC side. Short the output to set the limit.' },
      {
        type: 'example',
        title: 'Which mode?',
        problem: 'A supply is set to 12 V with a 0.5 A limit. What does it deliver into 47 Ω and into 15 Ω?',
        steps: [
          'Crossover: $R_c$ = 12 V / 0.5 A = **24 Ω**.',
          '47 Ω is above 24 Ω, so CV: $V$ = 12 V and $I$ = 12 / 47 = **0.255 A**.',
          '15 Ω is below 24 Ω, so CC: $I$ = **0.5 A** and $V$ = 0.5 × 15 = **7.5 V**. The 15 Ω load would have drawn 0.8 A at 12 V; the supply will not give it.',
        ],
        answer: '47 Ω: CV, 12 V and 255 mA. 15 Ω: CC, 7.5 V and 500 mA.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A supply set to 9 V with its current limit at 0.2 A drives a 33 Ω resistor. What voltage appears across the resistor?',
          answer: 6.6,
          unit: 'V',
          tolerance: 0.02,
          calc: [{ expr: '9/0.2', label: 'R_c', unit: 'Ω' }, { expr: '0.2*33', label: 'V (CC, since 33 Ω < R_c)', unit: 'V' }],
          explain: '$R_c$ = 9 / 0.2 = 45 Ω. 33 Ω is below it, so the supply is in CC: $V = I_{lim}R_L$ = 0.2 × 33 = 6.6 V.',
        },
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Set the limit first',
        md: 'Before connecting a new circuit, switch the output on with the leads shorted together and turn the current limit to a little above what the circuit should draw; then set the voltage with the leads apart. A wiring mistake then makes the CC lamp light instead of making smoke. The current limit also turns the supply into a simple constant-current source, handy for testing an LED or charging a cell at a set current.',
      },
      {
        type: 'text',
        md:
          '**Two outputs.** A dual supply’s outputs are **floating**: neither terminal is tied to ground unless you link one of them to the green ground terminal yourself. That lets you combine them:\n\n' +
          '* **Independent**: two separate supplies.\n' +
          '* **Series**: the + of one to the − of the other doubles the voltage; take the middle as common and you have ± rails for an op-amp.\n' +
          '* **Parallel**: both outputs joined, set to the same voltage, add their currents.\n' +
          '* **Tracking**: the second output follows the first, so one knob sets +15 V and −15 V together.',
      },
      { type: 'figure', svg: dualSvg(), caption: 'Two floating 15 V, 3 A outputs combined three ways. Which terminal is called 0 V is your choice: nothing is grounded until you link a terminal to the green ground post.' },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Which bench grounds are already joined',
        md:
          'A bench supply’s outputs float, but most other line-powered instruments do not. The outer shell of a function generator’s BNC output and the ground clip of an oscilloscope probe are each joined, through the instrument’s power cord, to the safety ground of the wall outlet ([[earth ground]]). So the generator’s shell and the scope’s ground clip are already connected to each other before you touch the circuit.\n\n' +
          '* Connect every ground clip and every BNC shell to the **same** point: the circuit’s ground. A ground clip put anywhere else shorts that point to ground through the instruments.\n' +
          '* If one side of a floating supply is linked to the green terminal, that side is at earth ground too.\n' +
          '* **Never** remove or defeat an instrument’s ground connection (the third prong of its plug) to “float” it. To measure between two points that are not at ground, use two scope channels and subtract them (A − B) or a differential probe.\n' +
          '* The low-voltage circuits of this course are powered from the bench supply. Circuits connected to the 120 V power line are not bench exercises: see [electrical safety](#lesson-electrical-safety).',
      },
      { type: 'figure', svg: groundsSvg(), caption: 'Follow the green path: the generator’s shell and the scope’s ground clip are joined through the two power cords before anything touches the circuit. The clip therefore belongs on the circuit’s ground. Clipped to node X, it would tie X to ground and take $R_2$ out of the circuit.' },
      { type: 'text', md: '## The function generator' },
      {
        type: 'text',
        md:
          'A **[[function generator]]** makes test signals: sine, square, triangle, ramp and pulse waves, set by frequency, amplitude (usually peak to peak), **DC offset** and, for squares and pulses, **duty cycle**. Most can also **sweep** the frequency over a range, which shows a filter’s frequency response on a scope in one go, and modulate or burst the output. A separate sync or TTL output gives a clean square wave at the same frequency to trigger a scope.\n\n' +
          'Its output has a source resistance of **50 Ω**, matched to 50 Ω coaxial cable. And here is the catch that trips up everyone once: the display normally assumes the output drives a **50 Ω load**. Into a matched load, half the internal EMF is lost in the 50 Ω, so to show 1 Vpp at the load the generator makes 2 Vpp inside. Connect it instead to a scope’s 1 MΩ input and you see **2 Vpp**.',
      },
      { type: 'figure', svg: waveSvg(), caption: 'The standard waveforms, and the settings that shape them. Amplitude is measured from the lowest point to the highest, the offset moves the whole wave up or down, and the duty cycle is the fraction of each period a pulse spends high.' },
      {
        type: 'formula',
        tex: 'V_{load} = V_{emf}\\,\\frac{R_L}{R_L + 50\\ \\Omega} \\qquad V_{emf} = 2\\,V_{display}\\ \\ \\text{(display set for a 50 Ω load)}',
        caption: 'The generator is a voltage divider: its 50 Ω output resistance and your load.',
        where: [['V_{load}', 'amplitude at the load'], ['V_{emf}', 'the open-circuit amplitude inside the generator'], ['R_L', 'the load resistance'], ['V_{display}', 'the amplitude shown on the generator']],
      },
      { type: 'sim', id: 'fgen-load', caption: 'Change the load from a 1 MΩ scope input to 50 Ω and lower. The dashed trace is what the display promises.' },
      {
        type: 'example',
        title: 'Same setting, three loads',
        problem: 'A generator in its default (50 Ω) mode is set to 1 Vpp. What amplitude appears across a 50 Ω load, a 600 Ω load and a scope’s 1 MΩ input?',
        steps: [
          'Inside, $V_{emf}$ = 2 × 1 Vpp = 2 Vpp.',
          '50 Ω: 2 × 50/100 = **1.00 Vpp**, as displayed.',
          '600 Ω: 2 × 600/650 = **1.85 Vpp**.',
          '1 MΩ: 2 × 10⁶/(10⁶ + 50) = **2.00 Vpp**, twice the display.',
        ],
        answer: '1.00, 1.85 and 2.00 Vpp. Either switch the generator to “High Z” when it drives a high-impedance input, or put a 50 Ω terminator at the far end of the cable.',
      },
      { type: 'figure', svg: termSvg(), caption: 'The first and last cases of the example. A 50 Ω through-terminator at the scope’s input gives the generator the load its display assumes.' },
      {
        type: 'text',
        md:
          '**Inside a modern generator: [[direct digital synthesis]].** Instead of an analog oscillator, a DDS generator keeps a number, the **phase**, in an $N$-bit register. On every tick of a fast, crystal-controlled clock it adds a **tuning word** $M$ to the phase. The top bits of the phase address a table of sine values, and a [DAC](#lesson-dac) and a low-pass filter turn the stream of samples into a smooth sine. ' +
          'A bigger $M$ steps around the table faster, so the frequency is set digitally, with crystal accuracy, and changes instantly without a glitch. Load other tables and the same machine is an arbitrary-waveform generator.',
      },
      { type: 'figure', svg: ddsSvg(), caption: 'Direct digital synthesis. The phase accumulator overflows $M f_{clk}/2^N$ times a second, and each overflow is one cycle of the output. In the small example below it, doubling $M$ makes the accumulator wrap twice as often, so the output frequency doubles.' },
      {
        type: 'formula',
        tex: 'f_{out} = \\frac{M\\,f_{clk}}{2^N} \\qquad \\Delta f = \\frac{f_{clk}}{2^N}',
        caption: 'DDS output frequency and its smallest step.',
        where: [['f_{out}', 'output frequency'], ['M', 'the tuning word added each clock'], ['f_{clk}', 'clock frequency'], ['N', 'number of bits in the phase accumulator'], ['\\Delta f', 'frequency resolution (M = 1)']],
      },
      {
        type: 'text',
        md: 'With a 100 MHz clock and a 32-bit accumulator the step is 100 MHz / 2³² = 0.023 Hz, so a 1 kHz output needs $M$ = 1000 × 2³² / 10⁸ ≈ 42,950. The clock limits the top frequency: to rebuild a sine the DAC needs well over two samples per cycle, so practical outputs stop at about 40 % of $f_{clk}$.',
      },
      { type: 'text', md: '## The frequency counter' },
      {
        type: 'text',
        md:
          'A **[[frequency counter]]** measures frequency by counting. Its input stage amplifies the signal and squares it up with a Schmitt trigger. A crystal **[[counter timebase|timebase]]**, often 10 MHz, is divided down to open a **main gate** for an exact **[[gate time]]** $T_{gate}$. The pulses that pass the gate are counted, and the count divided by the gate time is the frequency.',
      },
      { type: 'figure', svg: counterSvg(), caption: 'A conventional counter. Only the pulses that arrive while the gate is open reach the counter. A gate time of 1 s counts hertz directly; 0.1 s counts tens of hertz.' },
      {
        type: 'text',
        md:
          'The gate opens at a moment unrelated to the input, so it may catch one edge more or one fewer: the **±1 count**. A conventional counter therefore resolves $1/T_{gate}$: 1 Hz with a 1 s gate, 0.1 Hz with 10 s. That is excellent at 10 MHz (0.1 ppm) and poor at 60 Hz (1.7 %). ' +
          'A **reciprocal counter** fixes this. It starts and stops its gate on input edges, so it always spans a whole number of input cycles, and counts its own fast clock in between. The ±1 count is now one clock tick out of $f_{clk}T_{gate}$, about seven digits in a second with a 10 MHz clock, whatever the input frequency. Most modern counters work this way.\n\n' +
          '**Accuracy** is a different matter. The gate is only as exact as the timebase. A crystal good to ±2 ppm makes every reading uncertain by ±2 ppm, however many digits are shown. Better counters use a temperature-compensated (TCXO) or oven-controlled (OCXO) crystal, or lock to GPS.',
      },
      {
        type: 'formula',
        tex: '\\text{resolution} = \\pm\\frac{1}{T_{gate}} \\qquad \\Delta f = \\pm\\left(\\frac{1}{T_{gate}} + \\varepsilon_{tb}\\,f\\right)',
        caption: 'A conventional counter’s resolution, and its total uncertainty with a timebase error.',
        where: [['T_{gate}', 'gate time in seconds'], ['\\varepsilon_{tb}', 'timebase error as a fraction (2 ppm = 2 × 10⁻⁶)'], ['f', 'the measured frequency']],
      },
      { type: 'sim', id: 'counter-gate', caption: 'Each run opens the gate at a random moment. Watch the last digit jump, then try longer gates, the reciprocal method and a timebase error.' },
      {
        type: 'example',
        title: 'How good is the reading?',
        problem: 'A conventional counter with a 1 s gate and a timebase accurate to ±2 ppm reads 10,000,004 Hz. How uncertain is the reading?',
        steps: [
          '±1 count with a 1 s gate: **±1 Hz**.',
          'Timebase: 2 × 10⁻⁶ × 10 MHz = **±20 Hz**.',
          'Worst case together: ±21 Hz, about ±2.1 ppm.',
        ],
        answer: '±21 Hz. The timebase, not the count, limits this measurement; a 10 s gate would add a digit but not accuracy.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'What gate time does a conventional counter need to resolve 0.1 Hz?',
          answer: 10,
          unit: 's',
          tolerance: 0.01,
          calc: '1/0.1',
          explain: 'Resolution is $1/T_{gate}$, so $T_{gate}$ = 1 / 0.1 Hz = 10 s. A reciprocal counter could do it much faster.',
        },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Noisy inputs miscount',
        md: 'The counter counts whatever crosses its trigger level. Noise or ringing on a slow edge can cross it two or three times and add counts. Use the input attenuator, the low-pass filter and the trigger-level control so that each cycle crosses once, and check the signal on a scope if the reading wanders.',
      },
      { type: 'text', md: '## The rest of the bench' },
      {
        type: 'table',
        head: ['Instrument or accessory', 'What it is for'],
        rows: [
          ['LCR meter', 'Measures inductance, capacitance and resistance as an impedance at a chosen test frequency (often 100 Hz, 1 kHz or 10 kHz), with the losses: ESR, dissipation factor D and quality factor Q. Kelvin clips (four-wire) remove the lead resistance.'],
          ['Variable transformer (Variac)', 'An adjustable autotransformer that sets the AC voltage fed to equipment under test, from zero to a little above the line voltage. It has one winding, tapped by a sliding contact, so it gives **no isolation** from the power line: treat its output like the wall outlet at any setting, even a low one. Only an isolation transformer isolates.'],
          ['Substitution (decade) boxes', 'Switches that dial in a resistance or capacitance, so you can try values in a circuit before soldering the final part.'],
          ['PC and USB instruments', 'A scope, generator and logic analyzer in one small box, using the computer as the display. Cheap and capable, but check the bandwidth and the input ratings, and remember that the USB cable joins the circuit’s ground to the computer’s, and through a desktop computer’s power cord to earth ground.'],
          ['Test leads and clips', 'Banana leads for supplies and meters, alligator clips, hook probes and IC test clips. Check the rated voltage and current of anything you use.'],
          ['Coaxial cables, BNC and adapters', 'BNC is the bayonet connector of bench instruments. 50 Ω coax carries signals between them; a 50 Ω through-terminator at a high-impedance input matches a 50 Ω source and cable, so the generator’s display is right and fast edges do not reflect.'],
        ],
        caption: 'Supporting instruments. Logic probes, pulsers and logic analyzers belong to [troubleshooting digital circuits](#lesson-digital-troubleshooting).',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'Instruments talk to computers',
        md: 'Bench instruments can be controlled from a computer over USB, LAN or the older IEEE-488 (GPIB) bus, using text commands. A program can then step a supply, sweep a generator and log a meter, turning the bench into an automatic test system or a “virtual instrument” whose front panel lives on the screen.',
      },
      {
        type: 'keypoints',
        items: [
          'A bench supply holds $V_{set}$ (CV) until the load wants more than $I_{lim}$; then it holds $I_{lim}$ (CC) and the voltage falls to $I_{lim}R_L$. The crossover is $R_c = V_{set}/I_{lim}$.',
          'Set the current limit before connecting a circuit; it turns mistakes into a CC lamp instead of smoke.',
          'Floating dual outputs combine in series (more volts or ± rails), in parallel (more amps) or tracking.',
          'A generator’s BNC shell and a scope’s ground clip are both tied to earth ground through their power cords: connect them only to the circuit’s ground, and never defeat a ground prong.',
          'A function generator is an EMF behind 50 Ω. Its display usually assumes a 50 Ω load, so a high-impedance input sees twice the amplitude: $V_{load} = V_{emf}R_L/(R_L + 50)$.',
          'DDS adds a tuning word to a phase accumulator each clock: $f_{out} = Mf_{clk}/2^N$, with steps of $f_{clk}/2^N$.',
          'A conventional counter resolves $1/T_{gate}$ (±1 count); a reciprocal counter gives about $f_{clk}T_{gate}$ counts of resolution at any frequency.',
          'Accuracy is set by the timebase: a ±2 ppm crystal leaves every reading uncertain by ±2 ppm.',
          'LCR meters, decade boxes, PC instruments, good leads and 50 Ω coax with terminators complete the bench.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A supply is set to 15 V with a 0.3 A current limit. What voltage does it deliver into a 20 Ω load?',
        answer: 6,
        unit: 'V',
        tolerance: 0.01,
        calc: [{ expr: '15/0.3', label: 'R_c', unit: 'Ω' }, { expr: '0.3*20', label: 'V (CC)', unit: 'V' }],
        explain: '$R_c$ = 15 / 0.3 = 50 Ω, and 20 Ω is below it, so the supply runs in CC: $V$ = 0.3 A × 20 Ω = 6 V.',
      },
      {
        type: 'mcq',
        q: 'A supply is in constant-current mode. What happens if the load resistance is reduced further?',
        choices: ['The current stays at the limit and the output voltage falls', 'The current rises and the voltage stays at the setting', 'Both the current and the voltage rise', 'The supply switches off'],
        answer: 0,
        explain: 'In CC the supply holds $I_{lim}$; the voltage is whatever $I_{lim}R_L$ comes to, so it falls with $R_L$.',
      },
      {
        type: 'tf',
        q: 'A generator in its default 50 Ω mode, set to 3 Vpp, puts 3 Vpp across a scope’s 1 MΩ input.',
        answer: false,
        explain: 'The display assumes a 50 Ω load, so the EMF inside is 6 Vpp. Into 1 MΩ nearly all of it appears: about 6 Vpp.',
      },
      {
        type: 'numeric',
        q: 'A conventional counter uses a 0.1 s gate. What is its resolution?',
        answer: 10,
        unit: 'Hz',
        tolerance: 0.01,
        calc: '1/0.1',
        explain: 'Resolution is ±1 count over the gate time: 1 / 0.1 s = 10 Hz.',
      },
      {
        type: 'mcq',
        q: 'Why is a reciprocal counter better than a conventional one for measuring the 60 Hz power-line frequency?',
        choices: [
          'It times whole input cycles with a fast clock, so its resolution no longer depends on the input frequency',
          'It has a more accurate crystal',
          'It counts both rising and falling edges',
          'It uses a longer gate time',
        ],
        answer: 0,
        explain: 'A conventional counter resolves 1 Hz in 1 s, 1.7 % of 60 Hz. A reciprocal counter counts a 10 MHz clock over whole input cycles, about seven digits in a second at any frequency.',
      },
      {
        type: 'numeric',
        q: 'A DDS generator has a 50 MHz clock and a 32-bit phase accumulator. What frequency does a tuning word of M = 85,899 give?',
        answer: 1000,
        unit: 'Hz',
        tolerance: 0.01,
        calc: '85899*50e6/2^32',
        explain: '$f = Mf_{clk}/2^N$ = 85,899 × 50 MHz / 4,294,967,296 ≈ 1000.0 Hz.',
      },
      {
        type: 'match',
        q: 'Match each item to its use.',
        pairs: [
          ['LCR meter', 'Measures inductance, capacitance and losses at a test frequency'],
          ['Decade box', 'Dials in a resistance to try values in a circuit'],
          ['50 Ω terminator', 'Matches a coax line at a high-impedance input'],
          ['Frequency counter', 'Counts input cycles in a precise gate time'],
        ],
        explain: 'Each completes the bench in its own way.',
      },
      {
        type: 'mcq',
        q: 'A counter with a ±5 ppm timebase measures a 10 MHz signal with a 10 s gate. What limits the accuracy?',
        choices: ['The timebase: ±50 Hz, far more than the ±0.1 Hz count resolution', 'The ±1 count: ±0.1 Hz', 'The input amplifier', 'Nothing: the reading is exact to the last digit'],
        answer: 0,
        explain: '5 × 10⁻⁶ × 10 MHz = 50 Hz. Longer gates add digits but cannot remove a timebase error.',
      },
      { type: 'gen', exercise: 'supply-cvcc' },
      { type: 'gen', exercise: 'counter-resolution' },
      {
        type: 'mcq',
        q: 'A function generator and an oscilloscope are both plugged into grounded outlets. Before either is connected to the circuit, how are the generator’s BNC shell and the scope’s ground clip related?',
        choices: [
          'They are already joined, through the power cords and the building’s ground wiring',
          'They are isolated from each other until both touch the circuit',
          'The scope’s clip is at 120 V above the generator’s shell',
          'They are joined only while the generator’s output is switched on',
        ],
        answer: 0,
        explain: 'Each is tied to its plug’s ground prong, and so to earth ground. Clip the scope’s ground anywhere but the circuit’s ground and that point is shorted to ground through the instruments.',
      },
      {
        type: 'tf',
        q: 'A variable transformer (Variac) turned down to 20 V makes line-powered equipment safe to touch, because it isolates the equipment from the power line.',
        answer: false,
        explain: 'A Variac is an autotransformer: one winding, no isolation. One of its output terminals may be at the full 120 V from ground at any setting. Only an isolation transformer breaks the path to ground.',
      },
    ],
  });
})();
