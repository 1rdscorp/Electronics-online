/* Lesson: Protecting circuits from transients and faults (Analog → Practical electronics, Stage 8). */
(function () {
  'use strict';
  const F = EL.powerKit.fig;
  const TAU = Math.PI * 2;
  // name over value (or note), the usual label of a part
  const two = (b, x, y, name, val, q) => {
    b.text(x, y, name, Object.assign({ sz: 12.5 }, q || {}));
    if (val) b.text(x, y + 15, val, Object.assign({ sz: 11.5, b: 0 }, q || {}, { c: b.C.muted }));
  };

  // The three jobs of protection on one supply input, with a filter behind them.
  function guardSvg() {
    const b = F(760, 250, 'A supply input with its protection parts in order: a series fuse or PTC that disconnects on a fault current, a series diode or MOSFET that blocks a reversed supply, a TVS diode or varistor across the line that diverts a spike, then an inductor and a capacitor that filter what is left, feeding the protected circuit');
    const C = b.C, yT = 96, yB = 190;
    b.rail(40, yT, '+ in', { a: 'r', dx: -10 });
    b.term(40, yB);
    b.text(30, yB + 4, '0 V', { a: 'r', sz: 13 });
    b.line(44.5, yT, 78, yT);
    b.fuse(78, yT, 142, yT, { c: C.accent });
    b.line(142, yT, 212, yT);
    b.dio(212, yT, 288, yT, { kind: 'schottky', c: C.accent });
    b.line(288, yT, 468, yT);
    b.dio(390, yT, 390, yB, { kind: 'tvs', c: C.accent });
    b.dot(390, yT);
    b.dot(390, yB);
    b.coil(468, yT, 548, yT, { n: 4, r: 7 });
    b.line(548, yT, 636, yT);
    b.cap(590, yT, 590, yB);
    b.dot(590, yT);
    b.dot(590, yB);
    b.line(44.5, yB, 636, yB);
    b.block(636, yT - 24, 106, yB - yT + 48, ['protected', 'circuit'], { same: 1 });
    const head = (x, n, verb, what, part) => {
      b.text(x, 34, n ? n + '  ' + verb : verb, { sz: 13.5, c: n ? C.accent : C.ink });
      b.text(x, 51, what, { sz: 12, c: n ? C.accent : C.ink, b: 0 });
      b.text(x, 222, part, { sz: 12, c: C.muted, b: 0 });
    };
    head(110, '1', 'disconnects', 'on overloads, shorts', 'fuse or PTC');
    head(250, '2', 'blocks', 'a reversed supply', 'diode or MOSFET');
    head(390, '3', 'diverts', 'spikes and surges', 'TVS diode or varistor');
    head(540, '', 'filters', 'what is left', 'inductor and capacitor');
    return b.svg();
  }

  // Where transients come from: three computed waveforms, each on its own time scale.
  function sourcesSvg() {
    const b = F(760, 282, 'Three transients on their own time scales. Switching off a 12 volt relay coil carrying 30 milliamps: the voltage across the transistor jumps from 0 to its 50 volt breakdown in under a microsecond and stays there for 137 microseconds, then settles at 12 volts. An 8 kilovolt static discharge: the current reaches 30 amps in about one nanosecond and is over in about 100 nanoseconds. A 1 kilovolt surge on the 120 volt, 60 hertz line: a needle on top of the sine wave that rises in 1.2 microseconds and falls to half in 50 microseconds');
    const C = b.C;
    // (a) coil switched off: the current falls through the breakdown voltage, L di/dt = VS − Vbr − iR
    b.panel(8, 8, 226, 266, 'Switching off a coil');
    b.text(22, 48, '12 V relay, 0.2 H, 400 Ω, 30 mA', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    const L = 0.2, R = 400, I0 = 0.03, VS = 12, VBR = 50;
    const tEnd = (L / R) * Math.log((I0 + (VBR - VS) / R) / ((VBR - VS) / R)); // s, until the current is zero
    let P = b.plot({ x: 54, y: 84, w: 166, h: 126, x0: 0, x1: 300, y0: 0, y1: 66 });
    P.frame({ xt: [0, 100, 200, 300], yt: [0, 20, 40, 60], yl: 'voltage across the switch (V)', ylx: -34, xl: 'time (µs)' });
    P.hline(12);
    const t0 = 40, t1 = t0 + tEnd * 1e6;
    P.path([[0, 0.3], [t0, 0.3], [t0 + 0.5, VBR], [t1, VBR], [t1 + 0.5, VS], [300, VS]], { c: C.analog });
    P.text(t0 + 8, VBR, '50 V: breakdown', { a: 'l', sz: 11.5, c: C.bad, dy: -7 });
    P.text(300, VS, '12 V', { a: 'r', sz: 11.5, c: C.muted, dy: -6, b: 0 });
    b.dim = (x1, y, x2) => b.arrow(x1, y, x2, y, { c: C.muted, both: true, w: 1.4, head: 6 });
    b.dim(P.X(t0), P.Y(30), P.X(t1));
    P.text((t0 + t1) / 2, 30, Math.round(tEnd * 1e6) + ' µs', { sz: 11.5, c: C.ink, dy: 16 });
    // (b) electrostatic discharge: the standard 8 kV contact-discharge current (sum of two pulses)
    b.panel(242, 8, 226, 266, 'Static discharge (ESD)');
    b.text(256, 48, '8 kV from a charged person', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    const esd = (t) => {
      // IEC 61000-4-2 reference wave for 4 kV, doubled; t in ns
      const n = 1.8, pulse = (i, ta, tb) => {
        const k = Math.exp((-ta / tb) * Math.pow((n * tb) / ta, 1 / n));
        const u = Math.pow(t / ta, n);
        return (i / k) * (u / (1 + u)) * Math.exp(-t / tb);
      };
      return 2 * (pulse(16.6, 1.1, 2) + pulse(9.3, 12, 37));
    };
    P = b.plot({ x: 282, y: 84, w: 172, h: 126, x0: 0, x1: 100, y0: 0, y1: 36 });
    P.frame({ xt: [0, 25, 50, 75, 100], yt: [0, 10, 20, 30], yl: 'discharge current (A)', ylx: -28, xl: 'time (ns)' });
    P.curve(esd, 0.001, 100, { c: C.analog, n: 500 });
    let pk = 0, tpk = 0;
    for (let t = 0.05; t < 5; t += 0.01) if (esd(t) > pk) { pk = esd(t); tpk = t; }
    P.mark(tpk, pk, { c: C.bad, r: 4 });
    P.text(tpk + 5, pk, Math.round(pk) + ' A after ' + tpk.toFixed(0) + ' ns', { a: 'l', sz: 11.5, c: C.bad, dy: 4 });
    P.text(62, esd(60), Math.round(esd(60)) + ' A at 60 ns', { sz: 11.5, c: C.ink, dy: -12, a: 'l' });
    P.mark(60, esd(60), { c: C.analog, r: 3.5 });
    // (c) a surge on the AC line: a 1.2/50 µs pulse on top of the 120 V sine
    b.panel(476, 8, 276, 266, 'Surge on the 120 V line');
    b.text(490, 48, '1 kV, from lightning or switching', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    const ta = 0.405, tb = 68.2; // µs: gives 1.2 µs front, 50 µs to half value
    const tp = (Math.log(tb / ta) * ta * tb) / (tb - ta);
    const kn = 1 / (Math.exp(-tp / tb) - Math.exp(-tp / ta));
    const surge = (t) => (t <= 0 ? 0 : 1000 * kn * (Math.exp(-t / tb) - Math.exp(-t / ta)));
    P = b.plot({ x: 524, y: 84, w: 214, h: 126, x0: 0, x1: 16.7, y0: -640, y1: 1250 });
    P.frame({ xt: [0, 4.2, 8.3, 12.5, 16.7], yt: [0, 500, 1000], yl: 'line voltage (V)', ylx: -36, xl: 'time (ms): one cycle of 60 Hz', zero: true, fx: (v) => (v ? v.toFixed(1) : '0') });
    const line = (t) => 170 * Math.sin((TAU * t) / 16.667);
    P.curve(line, 0, 16.7, { c: C.muted, w: 2 });
    P.path([[4.17, 170], [4.17, 1170]], { c: C.analog, w: 2.2 });
    P.text(16.7, -470, '120 V RMS, 170 V peak', { a: 'r', sz: 11.5, c: C.muted, b: 0 });
    // the needle stretched out 300 times
    const Q = b.plot({ x: 618, y: 92, w: 116, h: 52, x0: 0, x1: 100, y0: 0, y1: 1250 });
    b.rect(606, 76, 134, 92, { fill: C.bg, c: C.line, w: 1.2, r: 6 });
    Q.curve((t) => 170 + surge(t), 0.001, 100, { c: C.analog, w: 2.2, n: 300 });
    b.line(618, 144, 734, 144, { c: C.muted, w: 1.2 });
    b.text(618, 160, '0', { sz: 11.5, c: C.muted, mono: 1, b: 0 });
    b.text(734, 160, '100 µs', { sz: 11.5, c: C.muted, mono: 1, b: 0, a: 'r' });
    b.text(736, 90, 'up in 1.2 µs,', { sz: 11.5, a: 'r', c: C.ink });
    b.text(736, 104, 'half at 50 µs', { sz: 11.5, a: 'r', c: C.ink });
    b.line(P.X(4.17) + 4, P.Y(1100), 604, 110, { c: C.muted, w: 1.1 });
    return b.svg();
  }

  // Fast-acting and time-lag fuses of the same rating: time to blow against current.
  function fuseSvg() {
    const b = F(700, 330, 'Time to blow against current, both on logarithmic axes, for a fast-acting and a time-lag fuse of the same rating. Both carry their rated current indefinitely and both blow, slowly, at about one and a quarter times it. At ten times the rated current the fast-acting fuse blows in about 5 milliseconds and the time-lag fuse in about 100 milliseconds, so an inrush of ten times the rating that lasts 20 milliseconds blows the fast fuse and not the time-lag one');
    const C = b.C;
    // the fuse wire warms toward a temperature set by I² with time constant tau, and melts when hot enough:
    // t = tau · ln(1 / (1 − (Imin/I)²)), with Imin = 1.25 times the rating
    const blow = (tau) => (m) => tau * Math.log(1 / (1 - (1.25 / m) ** 2));
    const fast = blow(0.32), slow = blow(6.4);
    const P = b.plot({ x: 74, y: 40, w: 400, h: 230, x0: 1, x1: 30, y0: 1e-3, y1: 100, logx: true, logy: true });
    const tn = { '0.001': '1 ms', '0.01': '10 ms', '0.1': '0.1 s', '1': '1 s', '10': '10 s', '100': '100 s' };
    b.rect(P.X(1), P.Y(100), P.X(1.25) - P.X(1), 230, { fill: C.good, c: 'none', w: 0, fop: 0.14 });
    P.frame({ xt: [1, 2, 3, 5, 10, 20, 30], yt: [1e-3, 1e-2, 0.1, 1, 10, 100], fx: (v) => v + '×', fy: (v) => tn[String(v)], yl: 'time until the fuse blows', ylx: -44, xl: 'current, as a multiple of the fuse rating' });
    P.curve(fast, 1.2502, 30, { c: C.analog, w: 2.8, n: 400 });
    P.curve(slow, 1.2502, 30, { c: C.accent, w: 2.8, n: 400 });
    P.text(3.2, fast(3.2), 'fast-acting', { a: 'r', sz: 12.5, c: C.analog, dx: -8, dy: 12 });
    P.text(4.2, slow(4.2), 'time-lag', { a: 'l', sz: 12.5, c: C.accent, dx: 10, dy: -4 });
    b.text(P.X(1.3), P.Y(0.004), 'green band: the fuse holds', { sz: 12, c: C.good, a: 'l' });
    P.mark(10, 0.02, { c: C.ink, r: 4.5 });
    P.vline(10, { from: fast(10), to: slow(10), dash: null, w: 1.1 });
    P.ring(10, fast(10), { c: C.analog });
    P.ring(10, slow(10), { c: C.accent });
    const x = 496;
    b.mark(x + 5, 62, { c: C.ink, r: 4.5 });
    b.lines(x + 16, 66, ['an inrush of 10 times'], { a: 'l', sz: 12, c: C.ink });
    b.lines(x, 84, ['the rating for 20 ms'], { a: 'l', sz: 12, c: C.ink });
    b.lines(x, 116, ['The fast fuse needs only', '5 ms at that current:', 'it blows.'], { a: 'l', sz: 12, c: C.analog, b: 0, lh: 16 });
    b.lines(x, 180, ['The time-lag fuse needs', '100 ms: it rides through.'], { a: 'l', sz: 12, c: C.accent, b: 0, lh: 16 });
    b.lines(x, 232, ['Typical shapes; real curves', 'are on the fuse’s datasheet.'], { a: 'l', sz: 11.5, c: C.muted, b: 0, lh: 15 });
    return b.svg();
  }

  // Worked example: the capacitor charged through the fuse at switch-on.
  function inrushSvg() {
    const b = F(560, 190, 'A 24 volt supply connected through a switch and a fuse to a 1000 microfarad capacitor; the source, the wiring and the capacitor together have 0.5 ohms of resistance');
    const C = b.C, yT = 62, yB = 150;
    b.bat(70, yT, 70, yB);
    b.text(86, yT + 14, '+', { sz: 14, c: C.pos });
    two(b, 36, 104, '24 V', '', {});
    b.line(70, yT, 120, yT);
    b.sw(120, yT, 180, yT, { open: true });
    b.text(150, yT - 22, 'switch-on', { sz: 12, c: C.muted, b: 0 });
    b.line(180, yT, 210, yT);
    b.fuse(210, yT, 280, yT, { c: C.accent });
    b.text(245, yT - 16, 'fuse', { sz: 12.5, c: C.accent });
    b.res(280, yT, 400, yT);
    two(b, 340, yT - 30, '0.5 Ω', 'source, wiring, ESR');
    b.line(400, yT, 450, yT);
    b.cap(450, yT, 450, yB);
    two(b, 470, 102, '1000 µF', 'empty at first', { a: 'l' });
    b.line(450, yB, 70, yB);
    b.cur(196, yT + 16, 226, yT + 16);
    b.text(238, yT + 34, 'inrush current?', { sz: 12, c: C.analog, a: 'l' });
    return b.svg();
  }
  function inrushSolvedSvg() {
    const b = F(700, 270, 'The inrush current of the example falls exponentially from 48 amps with a time constant of 0.5 milliseconds; the area under the square of the current is 0.576 amp-squared seconds. With a 5 ohm NTC thermistor in series the peak is only 4.4 amps and the I squared t is 0.05 amp-squared seconds');
    const C = b.C;
    const i = (t) => 48 * Math.exp(-t / 0.5);
    const iN = (t) => (24 / 5.5) * Math.exp(-t / 5.5);
    b.panel(8, 8, 336, 254, 'Inrush current');
    let P = b.plot({ x: 56, y: 62, w: 270, h: 150, x0: 0, x1: 3, y0: 0, y1: 50 });
    P.frame({ xt: [0, 0.5, 1, 1.5, 2, 2.5, 3], yt: [0, 10, 20, 30, 40, 50], yl: 'i (A)', xl: 'time (ms)' });
    P.curve(i, 0, 3, { c: C.analog });
    P.curve(iN, 0, 3, { c: C.accent, dash: '6 4', w: 2.2 });
    P.mark(0, 48, { c: C.analog });
    P.text(0.12, 48, '48 A = 24 V / 0.5 Ω', { a: 'l', sz: 12, c: C.analog, dy: 4 });
    P.vline(0.5, { to: i(0.5) });
    P.hline(i(0.5), { to: 0.5 });
    P.text(0.56, i(0.5), 'τ = 0.5 ms: down to 37 %', { a: 'l', sz: 11.5, c: C.ink, dy: 2 });
    P.text(3, iN(3), 'with a 5 Ω NTC: 4.4 A peak', { a: 'r', sz: 11.5, c: C.accent, dy: -9 });
    b.panel(356, 8, 336, 254, 'Its square: the area is I²t');
    P = b.plot({ x: 412, y: 62, w: 262, h: 150, x0: 0, x1: 3, y0: 0, y1: 2500 });
    P.frame({ xt: [0, 0.5, 1, 1.5, 2, 2.5, 3], yt: [0, 500, 1000, 1500, 2000, 2500], yl: 'i² (A²)', xl: 'time (ms)' });
    const pts = [[0, 0]];
    for (let k = 0; k <= 120; k++) pts.push([(3 * k) / 120, i((3 * k) / 120) ** 2]);
    pts.push([3, 0]);
    P.area(pts, { c: C.analog, op: 0.18 });
    P.curve((t) => i(t) ** 2, 0, 3, { c: C.analog });
    P.curve((t) => iN(t) ** 2, 0, 3, { c: C.accent, dash: '6 4', w: 2.2 });
    P.text(0.62, 1500, 'area = 48² × 0.5 ms / 2', { a: 'l', sz: 12, c: C.analog });
    P.text(0.62, 1500, '= 0.576 A²s', { a: 'l', sz: 13, c: C.analog, dy: 18 });
    P.text(3, 330, 'with the NTC: 0.05 A²s', { a: 'r', sz: 11.5, c: C.accent });
    return b.svg();
  }

  // Three ways to survive a reversed supply, each shown connected correctly and connected backward.
  function reverseSvg() {
    const b = F(760, 356, 'Three reverse-polarity protections, each drawn with the supply connected correctly and connected backward. A series Schottky diode conducts with a drop of about 0.45 volts and blocks a reversed supply. A fuse followed by a diode across the supply: normally the diode is off, reversed it conducts heavily and the fuse blows. A P-channel MOSFET in the positive line with its drain toward the supply, its source toward the load and its gate tied to 0 volts through a resistor: connected correctly it is fully on and drops only I times RDS(on); reversed, its gate is positive and it stays off');
    const C = b.C;
    const cell = (ox, oy, rev, draw, note, ok) => {
      const yT = oy + 34, yB = oy + 104, xb = ox + 34, xl = ox + 196;
      // supply: the long plate is the positive one
      if (rev) b.bat(xb, yB, xb, yT);
      else b.bat(xb, yT, xb, yB);
      b.text(xb - 15, rev ? yB - 20 : yT + 30, '+', { sz: 14, c: C.pos });
      b.block(xl - 26, yT + 16, 52, yB - yT - 32, ['load'], { sz: 12 });
      b.line(xl, yT, xl, yT + 16);
      b.line(xl, yB - 16, xl, yB);
      b.line(xb, yB, xl, yB);
      draw(xb, xl, yT, yB);
      b.text(ox + 10, oy + 12, rev ? 'backward' : 'correct', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
      b.text(ox + 120, oy + 128, note, { sz: 12, c: ok ? C.good : C.bad });
    };
    const col = (ox, title, draw, n1, n2, ok2) => {
      b.panel(ox, 8, 240, 340, title);
      cell(ox, 44, false, (xb, xl, yT, yB) => draw(xb, xl, yT, yB, false), n1, true);
      b.line(ox + 14, 190, ox + 226, 190, { c: C.line, w: 1.2 });
      cell(ox, 198, true, (xb, xl, yT, yB) => draw(xb, xl, yT, yB, true), n2, ok2);
    };
    col(8, 'Series diode', (xb, xl, yT, yB, rev) => {
      b.line(xb, yT, xb + 40, yT);
      b.dio(xb + 40, yT, xb + 110, yT, { kind: 'schottky', c: C.accent });
      b.line(xb + 110, yT, xl, yT);
      if (!rev) b.cur(xb + 10, yT - 12, xb + 36, yT - 12);
    }, 'on, but 0.45 V is always lost', 'diode blocks: no current', true);
    col(260, 'Fuse and shunt diode', (xb, xl, yT, yB, rev) => {
      b.line(xb, yT, xb + 14, yT);
      b.fuse(xb + 14, yT, xb + 70, yT, { c: C.accent, blown: rev });
      b.line(xb + 70, yT, xl, yT);
      b.dio(xb + 100, yB, xb + 100, yT, { c: C.accent, s: 8 });
      b.dot(xb + 100, yT);
      b.dot(xb + 100, yB);
      if (rev) b.route([[xb + 18, yB - 12], [xb + 86, yB - 12], [xb + 86, yT + 14], [xb + 22, yT + 14]], { at: [0.4, 1] });
    }, 'no drop: the diode is off', 'diode shorts the supply: fuse blows', false);
    col(512, 'P-channel MOSFET', (xb, xl, yT, yB, rev) => {
      const cx = xb + 76;
      const m = b.mos(cx, yT + 20, { p: true, rot: -90, flip: true, body: true, c: C.accent, bodyC: C.accent, lead: 10 });
      b.line(xb, yT, m.d[0], yT);
      b.line(m.s[0], yT, xl, yT);
      b.res(m.g[0], m.g[1], cx, yB, { len: 30 });
      b.dot(cx, yB);
      b.text(m.d[0] - 4, yT + 17, 'D', { sz: 11.5, c: C.muted });
      b.text(m.s[0] + 4, yT + 17, 'S', { sz: 11.5, c: C.muted });
      b.text(cx - 13, m.g[1] + 6, 'G', { sz: 11.5, c: C.muted });
    }, 'on: drops only I × R_{DS(on)}', 'gate is positive: stays off', true);
    return b.svg();
  }

  // Four ways to tame the kick from a switched coil, with the path the coil current takes.
  function kickSvg() {
    const b = F(760, 318, 'Four circuits in which a MOSFET switches a coil from a 12 volt supply, each with a different protection and the path of the coil current after the switch opens. A diode across the coil: the current circulates through the diode and the drain rises only to 12.7 volts. A diode in series with a Zener across the coil: the drain rises to 12 volts plus the Zener voltage. A resistor and capacitor in series across the switch: the current charges the capacitor. A TVS diode across the switch: the drain is held at the clamping voltage of the TVS');
    const C = b.C;
    const pan = (k, title, n1, n2, draw) => {
      const ox = 8 + k * 187, cx = ox + 78, yR = 66, yN = 150, yG = 240;
      b.panel(ox, 8, 181, 302, title);
      b.line(cx - 14, yR, cx + 14, yR, { w: 2.4 });
      b.text(cx - 20, yR + 4, '+12 V', { sz: 12, c: C.pos, a: 'r' });
      b.coil(cx, yR, cx, yN, { n: 4, r: 7, flip: true });
      const m = b.mos(cx - 20, yN + 44, { lead: 12 });
      b.line(cx, yN, m.d[0], m.d[1]);
      b.line(m.s[0], m.s[1], cx, yG);
      b.gnd(cx, yG);
      b.text(m.g[0] - 2, m.g[1] - 8, 'off', { sz: 11.5, c: C.muted, b: 0, a: 'r' });
      draw(cx, yR, yN, yG);
      b.text(ox + 90, 282, n1, { sz: 12, c: C.analog });
      b.text(ox + 90, 298, n2, { sz: 11.5, c: C.muted, b: 0 });
    };
    pan(0, 'Diode', 'drain stops at 12.7 V', 'lowest spike, slow release', (cx, yR, yN) => {
      const x = cx + 46;
      b.wire([[cx, yR + 8], [x, yR + 8]]);
      b.wire([[cx, yN - 6], [x, yN - 6]]);
      b.dio(x, yN - 6, x, yR + 8, { c: C.accent });
      b.dot(cx, yR + 8);
      b.dot(cx, yN - 6);
      b.route([[cx + 14, yN - 18], [x - 14, yN - 18], [x - 14, yR + 20], [cx + 14, yR + 20]], { at: [0.5, 1] });
    });
    pan(1, 'Diode + Zener', 'drain stops at 12 V + V_{Z}', 'clamps higher, releases fast', (cx, yR, yN) => {
      const x = cx + 46, ym = (yR + yN) / 2 + 1;
      b.wire([[cx, yR + 8], [x, yR + 8]]);
      b.wire([[cx, yN - 6], [x, yN - 6]]);
      b.dio(x, yN - 6, x, ym, { c: C.accent, s: 8 });
      b.dio(x, yR + 8, x, ym, { kind: 'zener', c: C.accent, s: 8 });
      b.dot(cx, yR + 8);
      b.dot(cx, yN - 6);
      b.route([[cx + 14, yN - 18], [x - 16, yN - 18], [x - 16, yR + 20], [cx + 14, yR + 20]], { at: [0.5, 1] });
    });
    pan(2, 'RC snubber', 'the capacitor soaks it up', 'slows the rise, damps ringing', (cx, yR, yN, yG) => {
      const x = cx + 50;
      b.wire([[cx, yN], [x, yN], [x, yN + 6]]);
      b.res(x, yN + 6, x, yN + 46, { c: C.accent, len: 30 });
      b.cap(x, yN + 46, x, yG - 14, { c: C.accent, lead: C.accent });
      b.wire([[x, yG - 14], [x, yG], [cx, yG]]);
      b.dot(cx, yN);
      b.dot(cx, yG);
      b.route([[cx + 14, yN - 30], [cx + 14, yN - 12], [x + 18, yN - 12], [x + 18, yN + 30]], { at: [1] });
    });
    pan(3, 'TVS diode', 'drain stops at V_{C} of the TVS', 'one part, fast release', (cx, yR, yN, yG) => {
      const x = cx + 50;
      b.wire([[cx, yN], [x, yN]]);
      b.dio(x, yN, x, yG, { kind: 'tvs', c: C.accent });
      b.wire([[x, yG], [cx, yG]]);
      b.dot(cx, yN);
      b.dot(cx, yG);
      b.route([[cx + 14, yN - 30], [cx + 14, yN - 12], [x + 20, yN - 12], [x + 20, yN + 30]], { at: [1] });
    });
    return b.svg();
  }

  // An RC snubber on a ringing switch node: wiring inductance against the switch capacitance.
  function ringSvg() {
    const b = F(720, 270, 'A switch opens while 2 amps flows in 100 nanohenries of wiring inductance; with only the 200 picofarad capacitance of the switch the voltage rings up to 57 volts at 36 megahertz for many cycles; with a snubber of 22 ohms in series with 1 nanofarad across the switch it peaks at 32 volts and settles at the 12 volt supply within one cycle');
    const C = b.C;
    const Ls = 100e-9, Rw = 0.4, Cw = 200e-12, VS = 12, I0 = 2, T = 300e-9;
    const run = (Rs, Cs) => {
      // step the three state equations (inductor current, switch voltage, snubber capacitor voltage)
      const N = 30000, h = T / N, out = [];
      let i = I0, v = 0, vc = 0, pk = 0;
      for (let n = 0; n <= N; n++) {
        if (n % 60 === 0) out.push([(n * h) * 1e9, v]);
        const is = Rs ? (v - vc) / Rs : 0;
        const dv = (i - is) / Cw, di = (VS - i * Rw - v) / Ls;
        v += dv * h;
        i += di * h;
        if (Rs) vc += (is / Cs) * h;
        pk = Math.max(pk, v);
      }
      return { out, pk };
    };
    const bare = run(0, 0), snub = run(22, 1e-9);
    b.panel(8, 8, 252, 254, 'The circuit');
    const yT = 74, yB = 200;
    b.line(30, yT, 44, yT, { w: 2.4 });
    b.text(37, yT - 10, '+12 V', { sz: 12, c: C.pos });
    b.coil(37, yT, 37, 140, { n: 3, r: 7, flip: true });
    two(b, 56, 104, '100 nH', 'wiring', { a: 'l' });
    b.wire([[37, 140], [37, 150], [204, 150]]);
    b.sw(72, 150, 72, yB, { open: true });
    b.cap(124, 150, 124, yB, { lead: C.wire });
    b.text(140, 180, '200 pF', { sz: 11.5, c: C.muted, b: 0, a: 'l' });
    b.res(204, 150, 204, 182, { c: C.accent, len: 24 });
    b.cap(204, 182, 204, yB, { c: C.accent, lead: C.accent });
    b.text(218, 170, '22 Ω', { sz: 12, c: C.accent, a: 'l' });
    b.text(218, 196, '1 nF', { sz: 12, c: C.accent, a: 'l' });
    b.line(72, yB, 204, yB);
    b.gnd(124, yB);
    [72, 124].forEach((x) => b.dot(x, 150));
    b.text(134, 240, 'switch, its capacitance, the snubber', { sz: 11.5, c: C.muted, b: 0 });
    b.panel(268, 8, 444, 254, 'Voltage across the switch after it opens');
    const P = b.plot({ x: 312, y: 62, w: 384, h: 150, x0: 0, x1: 300, y0: -60, y1: 90 });
    P.frame({ xt: [0, 50, 100, 150, 200, 250, 300], yt: [-30, 0, 30, 60], yl: 'V', xl: 'time (ns)', zero: true });
    P.hline(12);
    P.path(bare.out, { c: C.muted, w: 1.8 });
    P.path(snub.out, { c: C.accent, w: 2.6 });
    P.text(300, 90, 'no snubber: ' + Math.round(bare.pk) + ' V, rings at 36 MHz', { a: 'r', sz: 12, c: C.muted, dy: 14 });
    P.text(300, -60, 'with the snubber: ' + Math.round(snub.pk) + ' V, settled in one cycle', { a: 'r', sz: 12, c: C.accent, dy: -8 });
    return b.svg();
  }

  // Worked example: a snubber for a solenoid.
  function solenoidSvg() {
    const b = F(540, 260, 'A 50 millihenry solenoid carrying 0.5 amps from a 12 volt supply, switched by a MOSFET rated 40 volts, with a resistor and a capacitor of unknown value in series across the MOSFET');
    const C = b.C, cx = 200, yR = 40, yN = 130, yG = 220;
    b.line(cx - 14, yR, cx + 14, yR, { w: 2.4 });
    b.text(cx - 20, yR + 4, '+12 V', { sz: 12.5, c: C.pos, a: 'r' });
    b.coil(cx, yR, cx, yN, { n: 4, r: 7, flip: true });
    two(b, cx - 22, 80, '50 mH', 'solenoid', { a: 'r' });
    b.cur(cx + 20, 62, cx + 20, 96);
    b.text(cx + 30, 84, '0.5 A', { sz: 12.5, c: C.analog, a: 'l' });
    const m = b.mos(cx - 20, yN + 44);
    b.line(cx, yN, m.d[0], m.d[1]);
    b.line(m.s[0], m.s[1], cx, yG);
    b.gnd(cx, yG);
    two(b, m.g[0] - 6, m.g[1] - 20, 'MOSFET', 'rated 40 V', { a: 'r' });
    const x = cx + 110;
    b.wire([[cx, yN], [x, yN], [x, yN + 4]]);
    b.res(x, yN + 4, x, yN + 48, { c: C.accent, len: 32 });
    b.cap(x, yN + 48, x, yG - 12, { c: C.accent, lead: C.accent });
    b.wire([[x, yG - 12], [x, yG], [cx, yG]]);
    b.dot(cx, yN);
    b.dot(cx, yG);
    b.text(x + 18, yN + 30, 'R = ?', { sz: 13, c: C.accent, a: 'l' });
    b.text(x + 18, yN + 70, 'C = ?', { sz: 13, c: C.accent, a: 'l' });
    b.text(x + 18, yN + 4, 'snubber', { sz: 11.5, c: C.muted, b: 0, a: 'l' });
    return b.svg();
  }
  function solenoidSolvedSvg() {
    const b = F(700, 290, 'Drain voltage of the solenoid example after the MOSFET switches off, computed three ways. With no protection it flies to the 50 volt breakdown of the MOSFET, above its 40 volt rating, for 0.6 milliseconds. With a diode and a 24 volt Zener it is clamped at 36.7 volts for 0.8 milliseconds. With the 16 microfarad and 56 ohm snubber it steps to 28 volts and then falls back to the 12 volt supply in about 5 milliseconds');
    const C = b.C;
    const L = 0.05, RL = 24, VS = 12, I0 = 0.5;
    // clamp at a fixed voltage: the current falls as L di/dt = VS − Vc − i RL, until it is zero
    const tClamp = (Vc) => (L / RL) * Math.log((I0 + (Vc - VS) / RL) / ((Vc - VS) / RL)) * 1e3;
    // the snubber: a series RLC circuit, stepped
    const sn = [];
    {
      const Rs = 56, Cs = 16e-6, N = 60000, h = 6e-3 / N;
      let i = I0, vc = 0;
      for (let n = 0; n <= N; n++) {
        if (n % 150 === 0) sn.push([n * h * 1e3, vc + i * Rs]);
        const di = (VS - i * RL - (vc + i * Rs)) / L;
        vc += (i / Cs) * h;
        i += di * h;
      }
    }
    const P = b.plot({ x: 60, y: 44, w: 610, h: 190, x0: -0.5, x1: 6, y0: 0, y1: 60 });
    P.frame({ xt: [0, 1, 2, 3, 4, 5, 6], yt: [0, 12, 20, 40, 60], yl: 'drain voltage (V)', xl: 'time after switch-off (ms)' });
    P.hline(40, { c: C.bad });
    P.text(6, 40, 'MOSFET rating 40 V', { a: 'r', sz: 11.5, c: C.bad, dy: -6 });
    const flat = (Vc, c, dash) => P.path([[-0.5, 0.3], [0, 0.3], [0.001, Vc], [tClamp(Vc), Vc], [tClamp(Vc) + 0.001, VS], [6, VS]], { c, w: 2.2, dash });
    flat(50, C.muted, '5 4');
    flat(36.7, C.good);
    P.path([[-0.5, 0.3], [0, 0.3]].concat(sn), { c: C.accent, w: 2.8 });
    P.text(tClamp(50) + 0.08, 50, 'no protection: breakdown at about 50 V', { a: 'l', sz: 12, c: C.muted, dy: 4 });
    P.text(tClamp(36.7) + 0.08, 36.7, 'diode + 24 V Zener: 36.7 V for ' + tClamp(36.7).toFixed(1) + ' ms', { a: 'l', sz: 12, c: C.good, dy: 0 });
    P.text(1.05, 27, '16 µF + 56 Ω snubber: a step of 0.5 A × 56 Ω = 28 V, then back to 12 V', { a: 'l', sz: 12, c: C.accent, dy: 2 });
    P.text(6, 12, 'supply 12 V', { a: 'r', sz: 11.5, c: C.muted, dy: 16, b: 0 });
    return b.svg();
  }

  // TVS characteristic: standoff, breakdown and clamping voltages of a 28 V part.
  function tvsSvg() {
    const b = F(600, 300, 'Current against voltage for a TVS diode with a 28 volt standoff: below the standoff voltage VWM only microamps of leakage flow; at the breakdown voltage VBR of 31 volts it starts to conduct; the current then rises steeply and at the rated peak pulse current IPP of 13 amps the voltage has reached the clamping voltage VC of 45 volts');
    const C = b.C;
    const VBR = 31, VC = 45, IPP = 13, n = 0.3;
    let r = 1; // slope resistance above the knee, chosen so that the curve passes through (VC, IPP)
    for (let k = 0; k < 20; k++) r = (VC - VBR + n - n * Math.log(n / (r * 1e-3))) / IPP;
    const tvs = (v) => {
      const x = (v - VBR) / n, i1 = n / r, x1 = Math.log(i1 / 1e-3);
      return x <= x1 ? 1e-3 * Math.exp(x) : i1 + (v - (VBR + n * x1)) / r;
    };
    const P = b.plot({ x: 64, y: 40, w: 500, h: 196, x0: 0, x1: 50, y0: 0, y1: 16 });
    b.rect(P.X(0), P.Y(16), P.X(28) - P.X(0), P.Y(0) - P.Y(16), { fill: C.good, c: 'none', w: 0, fop: 0.1 });
    P.frame({ xt: [0, 10, 20, 30, 40, 50], yt: [0, 4, 8, 12, 16], yl: 'current (A)', xl: 'voltage across the TVS (V)' });
    P.curve(tvs, 0, 47, { c: C.analog, w: 2.8, n: 600 });
    b.text(P.X(13), P.Y(10.6), 'normal working range', { sz: 12.5, c: C.good });
    b.text(P.X(13), P.Y(10.6) + 16, 'only microamps of leakage', { sz: 11.5, c: C.muted, b: 0 });
    const vl = (v, top, name, val, dx) => {
      P.vline(v, { to: top });
      b.text(P.X(v) + (dx || 0), P.Y(top) - 22, name, { sz: 13 });
      b.text(P.X(v) + (dx || 0), P.Y(top) - 7, val, { sz: 11.5, c: C.muted, b: 0 });
    };
    vl(28, 5, 'V_{WM}', 'standoff 28 V', -44);
    vl(31, 9.4, 'V_{BR}', 'breakdown 31 V', 30);
    P.vline(VC, { to: IPP });
    P.hline(IPP, { to: VC });
    P.mark(VC, IPP, { c: C.bad });
    b.text(P.X(VC) - 10, P.Y(IPP) - 10, 'V_{C}: clamps at 45 V', { sz: 12.5, c: C.bad, a: 'r' });
    b.text(P.X(0) + 8, P.Y(IPP) - 7, 'I_{PP} = 13 A', { sz: 12, a: 'l' });
    return b.svg();
  }

  // The clamp families on one voltage–current plot (current on a logarithmic axis).
  function clampsSvg() {
    const b = F(740, 340, 'Voltage against current, on a logarithmic current axis from 1 milliamp to 10 kiloamps, for four clamps on a 24 volt line. A 1 watt Zener diode holds 33 to 34 volts but only up to about 30 milliamps. A TVS diode holds 33 to 35 volts up to an amp and reaches 60 volts at about 30 amps, near its limit. A varistor passes 1 milliamp at 39 volts and its voltage climbs steadily to about 95 volts at 100 amps and 160 volts at 1000 amps, its limit near 2500 amps. A gas discharge tube passes nothing until it strikes at 90 volts or more, then falls to an arc of about 15 volts that carries kiloamps');
    const C = b.C;
    const brk = (v, Vbr, r, n) => {
      const x = (v - Vbr) / n, i1 = n / r, x1 = Math.log(i1 / 1e-3);
      return x <= x1 ? 1e-3 * Math.exp(x) : i1 + (v - (Vbr + n * x1)) / r;
    };
    // voltage for a current, by bisection on the device equation
    const inv = (fI) => (i) => {
      let lo = 0, hi = 400;
      for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (fI(m) > i) hi = m; else lo = m; }
      return (lo + hi) / 2;
    };
    const tvsV = inv((v) => brk(v, 32.7, 0.8, 0.35));
    const zenV = inv((v) => brk(v, 33, 45, 0.12));
    const movV = (i) => 39 * Math.pow(i / 1e-3, 1 / 13.5) + 0.05 * i;
    const gdtV = (i) => 15 + 0.002 * i;
    const P = b.plot({ x: 64, y: 44, w: 500, h: 226, x0: 1e-3, x1: 1e4, y0: 0, y1: 180, logx: true });
    const dec = [1e-3, 1e-2, 0.1, 1, 10, 100, 1e3, 1e4];
    const nm = { '0.001': '1 mA', '0.01': '10 mA', '0.1': '0.1 A', '1': '1 A', '10': '10 A', '100': '100 A', '1000': '1 kA', '10000': '10 kA' };
    b.rect(P.X(1e-3), P.Y(180), 500, P.Y(60) - P.Y(180), { fill: C.bad, c: 'none', w: 0, fop: 0.07 });
    P.frame({ xt: dec, yt: [0, 30, 60, 90, 120, 150, 180], fx: (v) => nm[String(v)], yl: 'voltage across the clamp (V)', xl: 'surge current through the clamp' });
    P.hline(24, { c: C.good });
    P.hline(60, { c: C.bad });
    b.text(P.X(1e-3) + 10, P.Y(160), 'above 60 V the protected circuit is damaged', { a: 'l', sz: 12, c: C.bad });
    b.text(P.X(1e-3) + 10, P.Y(24) + 15, '24 V working voltage', { a: 'l', sz: 11.5, c: C.good });
    P.curve(movV, 1e-3, 2500, { c: C.analog, w: 2.6 });
    P.curve(tvsV, 1e-3, 65, { c: C.accent, w: 2.6 });
    P.curve(zenV, 1e-3, 0.03, { c: C.ink, w: 2.6 });
    P.curve(gdtV, 0.5, 1e4, { c: C.field, w: 2.6 });
    P.path([[1e-3, 90], [0.5, 90]], { c: C.field, w: 2, dash: '2 4' });
    P.path([[0.5, 90], [0.5, gdtV(0.5)]], { c: C.field, w: 2, dash: '2 4' });
    P.ring(0.03, zenV(0.03), { c: C.ink });
    P.ring(65, tvsV(65), { c: C.accent });
    P.vline(0.03, { from: zenV(0.03) + 5, to: 70, dash: null, w: 1.1 });
    P.text(0.03, 70, 'Zener', { sz: 12, c: C.ink, dy: -5 });
    P.text(65, tvsV(65), 'TVS', { sz: 12, c: C.accent, dy: -10, dx: -18 });
    P.text(300, movV(300), 'varistor', { sz: 12, c: C.analog, dy: -4, dx: -12, a: 'r' });
    P.text(1100, 170, 'to 240 V at 2.5 kA', { sz: 11.5, c: C.analog, a: 'r', dx: -12 });
    P.text(0.0015, 90, 'gas tube: nothing until it strikes…', { sz: 12, c: C.field, dy: -8, a: 'l' });
    P.text(2, 15, '…then a 15 V arc', { sz: 12, c: C.field, dy: 15, a: 'l' });
    // the four in words, fastest first
    const x = 584;
    const row = (y, name, c, l1, l2) => {
      b.line(x, y - 4, x + 20, y - 4, { c, w: 3 });
      b.text(x + 28, y, name, { a: 'l', sz: 12.5, c });
      b.text(x, y + 16, l1, { a: 'l', sz: 11.5, c: C.muted, b: 0 });
      b.text(x, y + 30, l2, { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    };
    row(60, 'TVS diode', C.accent, 'under 1 ns; tightest clamp,', 'tens of amps');
    row(120, 'Zener diode', C.ink, 'a small TVS: milliamps,', 'for signals, not surges');
    row(180, 'Varistor (MOV)', C.analog, 'nanoseconds; kiloamps,', 'but the voltage climbs');
    row(240, 'Gas tube (GDT)', C.field, 'about 1 µs to strike;', 'then the lowest voltage');
    b.text(P.X(1e-3), 328, 'open circles: about the largest surge current each part survives', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    return b.svg();
  }

  // Crowbar: the circuit, and what the rail does when the regulator fails.
  function crowbarSvg() {
    const b = F(740, 280, 'A crowbar on a 5 volt rail. A fuse feeds a regulator; across its output are an SCR and, from the rail to the gate of the SCR, a 5.6 volt Zener diode with a resistor from the gate to ground. In the plot the regulator fails at 1 millisecond and the rail starts to climb toward the 12 volt input; at 6.2 volts the Zener fires the SCR, which pulls the rail down to about 1 volt, and 8 milliseconds later the fuse blows and the rail is at zero. Without the crowbar the rail would have reached 12 volts');
    const C = b.C;
    b.panel(8, 8, 330, 264, 'The circuit');
    const yT = 76, yB = 216;
    b.rail(30, yT, '+12 V', { dx: 6 });
    b.line(34.5, yT, 46, yT);
    b.fuse(46, yT, 100, yT, { c: C.accent });
    b.text(73, yT + 24, 'fuse', { sz: 12, c: C.accent });
    b.block(100, yT - 20, 74, 40, ['regulator'], { sz: 12 });
    b.line(174, yT, 300, yT);
    b.text(322, yT - 12, '5 V rail', { sz: 12.5, c: C.pos, a: 'r' });
    b.term(304.5, yT);
    // Zener from the rail to the gate, gate resistor to ground, SCR across the rail
    b.dio(208, 140, 208, yT, { kind: 'zener', c: C.accent, s: 8 });
    b.dot(208, yT);
    b.text(196, 108, '5.6 V', { sz: 12, c: C.accent, a: 'r' });
    b.res(208, 150, 208, yB, { len: 34 });
    b.dot(208, 150);
    b.line(208, 140, 208, 150);
    const q = b.scr(268, yT, 268, yB, { c: C.accent, side: 1, glen: 0 });
    b.wire([[208, 150], [q.g[0], 150], q.g]);
    b.dot(268, yT);
    b.text(284, 150, 'SCR', { sz: 12, c: C.accent, a: 'l' });
    b.line(30, yB, 300, yB);
    b.term(30, yB);
    b.term(304.5, yB);
    b.gnd(140, yB);
    b.text(173, 252, 'fires when the rail passes 5.6 V + 0.6 V', { sz: 11.5, c: C.muted, b: 0 });
    b.panel(346, 8, 386, 264, 'The regulator fails short at 1 ms');
    // the failed pass transistor (1 Ω) charges the 1000 µF output capacitor toward 12 V; the fuse melts at 1 A²s
    const tau = 1, tFail = 1, vTrip = 6.2;
    const rise = (t) => 5 + 7 * (1 - Math.exp(-(t - tFail) / tau));
    const tFire = tFail + tau * Math.log(7 / (12 - vTrip));
    const tBlow = tFire + (1 / (11 * 11)) * 1e3;
    const P = b.plot({ x: 392, y: 62, w: 322, h: 156, x0: 0, x1: 12, y0: 0, y1: 14 });
    P.frame({ xt: [0, 2, 4, 6, 8, 10, 12], yt: [0, 5, 10], yl: 'rail voltage (V)', xl: 'time (ms)' });
    P.curve(rise, tFail, 12, { c: C.muted, w: 2, dash: '5 4' });
    P.path([[0, 5], [tFail, 5]].concat(Array.from({ length: 21 }, (_, k) => [tFail + ((tFire - tFail) * k) / 20, rise(tFail + ((tFire - tFail) * k) / 20)]), [[tFire + 0.02, 1], [tBlow, 1], [tBlow + 0.02, 0], [12, 0]]), { c: C.analog, w: 2.6 });
    P.mark(tFire, vTrip, { c: C.bad, r: 4 });
    P.text(tFire + 0.3, vTrip, 'SCR fires at 6.2 V', { a: 'l', sz: 12, c: C.bad, dy: 0 });
    P.text(12, 12, 'without the crowbar: 12 V', { a: 'r', sz: 11.5, c: C.muted, dy: -7 });
    P.text((tFire + tBlow) / 2, 1, 'rail shorted, 11 A in the fuse', { sz: 11.5, c: C.ink, dy: -9 });
    P.text(tBlow, 0, 'fuse blows', { sz: 12, c: C.accent, dy: -22, dx: 34 });
    return b.svg();
  }

  // Series resistor and clamp diodes on a logic input; o gives the values of the worked example.
  function inputDraw(b, ox, oy, o) {
    const C = b.C, y = oy + 80, xn = ox + 190;
    b.term(ox + 20, y);
    b.text(ox + 12, y - 14, o.vin || 'field input', { sz: 12, c: o.vin ? C.ink : C.muted, b: o.vin ? 1 : 0, a: 'l' });
    b.res(ox + 24.5, y, xn, y, { c: C.accent, len: 48 });
    b.text((ox + 24 + xn) / 2 + 6, y - 15, o.rs || 'R_{S}', { sz: 13, c: C.accent });
    b.dio(xn, y, xn, oy + 26, { s: 8 });
    b.line(xn - 13, oy + 26, xn + 13, oy + 26, { w: 2.4 });
    b.text(xn, oy + 16, o.vdd || 'V_{DD}', { sz: 12.5, c: C.pos });
    b.dio(xn, oy + 134, xn, y, { s: 8 });
    b.gnd(xn, oy + 134);
    b.dot(xn, y);
    b.text(xn + 16, oy + 56, 'D1', { sz: 12, a: 'l', c: C.muted });
    b.text(xn + 16, oy + 114, 'D2', { sz: 12, a: 'l', c: C.muted });
    b.line(xn, y, ox + 270, y);
    b.block(ox + 270, y - 30, 100, 60, ['logic IC', o.pin || 'input pin'], { sz: 12.5 });
    return { y, xn };
  }
  function clampSvg() {
    const b = F(640, 250, 'Input protection: a series resistor RS from the field input to a node clamped by diode D1 to the positive supply VDD and by diode D2 to ground, feeding a logic IC input pin. An input above VDD sends its current up through D1 into the supply; an input below ground draws current up through D2');
    const C = b.C;
    const { y, xn } = inputDraw(b, 20, 34, {});
    b.rect(xn - 30, 66, 96, 164, { c: C.muted, w: 1.2, dash: '5 4', r: 8 });
    b.text(xn + 18, 246, 'clamp diodes, often inside the IC', { sz: 11.5, c: C.muted, b: 0 });
    b.route([[60, y + 14], [xn - 14, y + 14], [xn - 14, 84]], { at: [0.45, 1] });
    b.text(34, y + 38, 'above V_{DD} the current', { a: 'l', sz: 11.5, c: C.analog });
    b.text(34, y + 53, 'goes up D1; R_{S} limits it', { a: 'l', sz: 11.5, c: C.analog });
    b.lines(420, 100, ['pin held between', '−0.6 V and V_{DD} + 0.6 V'], { a: 'l', sz: 12, c: C.ink, lh: 16 });
    b.lines(420, 144, ['the excess voltage', 'is dropped across R_{S}'], { a: 'l', sz: 11.5, c: C.muted, b: 0, lh: 15 });
    return b.svg();
  }
  function inputSvg() {
    const b = F(460, 200, 'The worked example as given: a 24 volt signal reaches a 3.3 volt logic input through a series resistor of unknown value; the clamp diodes of the input may carry 1 milliamp');
    const C = b.C;
    inputDraw(b, 10, 20, { vin: '24 V signal', rs: 'R_{S} = ?', vdd: '3.3 V', pin: 'max 1 mA' });
    return b.svg();
  }
  function inputSolvedSvg() {
    const b = F(760, 286, 'Two solutions of the example. With 22 kilohms alone the pin sits at 3.6 volts and 0.93 milliamps flows through the upper clamp diode into the 3.3 volt rail. With 22 kilohms and a 3.3 kilohm resistor from the pin to ground the divider puts the pin at 3.1 volts, the clamp diodes stay off and the 0.95 milliamps flows to ground');
    const C = b.C;
    b.panel(8, 8, 368, 270, '22 kΩ alone: the clamp diode conducts');
    let g = inputDraw(b, 2, 50, { vin: '24 V', rs: '22 kΩ', vdd: '3.3 V', pin: '3.6 V' });
    b.route([[50, g.y + 14], [g.xn - 14, g.y + 14], [g.xn - 14, 100]], { at: [0.45, 1] });
    b.text(24, 244, '(24 − 3.6) / 22 kΩ = 0.93 mA', { a: 'l', sz: 12, c: C.analog });
    b.text(24, 260, 'goes up D1 into the 3.3 V rail', { a: 'l', sz: 11.5, c: C.analog });
    b.panel(384, 8, 368, 270, 'With 3.3 kΩ to ground: a divider');
    g = inputDraw(b, 378, 50, { vin: '24 V', rs: '22 kΩ', vdd: '3.3 V', pin: '3.1 V' });
    const xr = g.xn + 54;
    b.wire([[xr, g.y], [xr, g.y + 6]]);
    b.res(xr, g.y + 6, xr, g.y + 54, { c: C.good, len: 34 });
    b.gnd(xr, g.y + 54);
    b.dot(xr, g.y);
    b.text(xr + 14, g.y + 62, '3.3 kΩ', { sz: 12.5, c: C.good, a: 'l' });
    b.text(400, 244, 'pin at 24 × 3.3 / 25.3 = 3.1 V', { a: 'l', sz: 12, c: C.good });
    b.text(400, 260, 'below the rail: D1 and D2 stay off', { a: 'l', sz: 11.5, c: C.good });
    return b.svg();
  }

  // Shared and separate ground returns.
  function groundSvg() {
    const b = F(760, 270, 'Two ways to return the current of a motor and of a sensor to the supply. With a shared return track of 50 milliohms the 2 amp motor current raises the ground of the sensor by 100 millivolts each time the motor switches. With a separate return track for each, joined only at the supply, the ground of the sensor stays at 0 volts');
    const C = b.C;
    const pan = (ox, title, star) => {
      b.panel(ox, 8, 368, 254, title);
      const yT = 62, yB = 196, xs = ox + 40;
      b.bat(xs, yT + 40, xs, yB - 30);
      b.wire([[xs, yT + 40], [xs, yT], [ox + 314, yT], [ox + 314, yT + 22]]);
      b.wire([[ox + 204, yT], [ox + 204, yT + 22]]);
      b.dot(ox + 204, yT);
      b.block(ox + 170, yT + 22, 68, 44, ['sensor'], { sz: 12.5 });
      b.block(ox + 280, yT + 22, 68, 44, ['motor', '2 A'], { sz: 12.5 });
      b.text(xs + 16, yT + 50, '+', { sz: 14, c: C.pos });
      const yS = yT + 66;
      if (star) {
        b.wire([[ox + 314, yS], [ox + 314, yB + 14], [xs, yB + 14], [xs, yB - 30]], { c: C.analog, w: 2.4 });
        b.wire([[ox + 204, yS], [ox + 204, yB - 12], [xs + 0.1, yB - 12]], { c: C.good, w: 2.4 });
        b.dot(xs, yB - 12);
        b.route([[ox + 300, yB + 26], [xs + 60, yB + 26]], { at: [1], dash: false, w: 2 });
        b.text(ox + 306, yB + 30, '2 A', { sz: 12, c: C.analog, a: 'l' });
        b.text(ox + 196, yB - 20, 'sensor ground: 0 V', { sz: 12, c: C.good, a: 'r' });
        b.text(ox + 184, 250, 'the motor current has its own track', { sz: 11.5, c: C.muted, b: 0 });
      } else {
        b.wire([[ox + 314, yS], [ox + 314, yB], [ox + 204, yB]], { c: C.analog, w: 2.4 });
        b.wire([[ox + 204, yS], [ox + 204, yB]]);
        b.dot(ox + 204, yB);
        b.res(ox + 204, yB, xs + 20, yB, { c: C.analog, len: 44 });
        b.wire([[xs + 20, yB], [xs, yB], [xs, yB - 30]], { c: C.analog });
        b.text((ox + 204 + xs + 20) / 2, yB + 24, 'shared track, 50 mΩ', { sz: 12, c: C.analog });
        b.route([[ox + 300, yB + 14], [ox + 222, yB + 14]], { at: [1], dash: false, w: 2 });
        b.text(ox + 306, yB + 18, '2 A', { sz: 12, c: C.analog, a: 'l' });
        b.text(ox + 196, yB - 44, 'sensor ground:', { sz: 12, c: C.bad, a: 'r' });
        b.text(ox + 196, yB - 29, '2 A × 50 mΩ = 100 mV', { sz: 12, c: C.bad, a: 'r' });
        b.text(ox + 184, 250, 'it jumps every time the motor switches', { sz: 11.5, c: C.muted, b: 0 });
      }
    };
    pan(8, 'Shared return', false);
    pan(384, 'Separate returns, joined at the supply', true);
    return b.svg();
  }

  EL.lesson({
    id: 'protection-transients',
    subcategory: 'practical',
    title: 'Protecting circuits from transients and faults',
    summary: 'Where voltage spikes and faults come from, and the parts that stop them: fuses and resettable fuses, reverse-polarity protection, flyback diodes and snubbers, TVS diodes, varistors and gas discharge tubes, and input clamps.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Name the common sources of transients and faults and estimate the energy in an inductive kick',
      'Choose a fuse or resettable fuse using its current rating, its speed and the $I^2t$ of the inrush',
      'Protect a supply input against reversed polarity and a switched coil against its kick',
      'Compare TVS diodes, metal-oxide varistors and gas discharge tubes, and choose a TVS by its standoff and clamping voltages',
      'Protect logic inputs with a series resistor and clamp diodes, and apply basic EMC habits',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 2, Theory (2.24.12 Voltage Spikes Due to Switching, 2.24.15 Unwanted Coupling: Spikes, Lightning, and Other Pulses)' },
      { book: 'scherz', where: 'Chapter 3, Basic Electronic Circuit Components (3.6.12 Arc Suppression, 3.7.11 EMI/EMC Design Tips, 3.9 Fuses and Circuit Breakers, 3.9.1 Types of Fuses and Circuit Breakers)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.2.5 Diode/Rectifier Applications, 4.5 Transient Voltage Suppressors, 4.5.1 Lecture on Transients, 4.5.2 Devices Used to Suppress Transients)' },
      { book: 'grob', where: 'Chapter 11, section 11-7 Fuses' },
      { book: 'floyd', where: 'Chapter 2, Voltage, Current, and Resistance (2–6 The Electric Circuit: protective devices)' },
    ],
    tags: ['transient', 'surge', 'fuse', 'PTC', 'reverse polarity', 'flyback diode', 'snubber', 'TVS', 'MOV', 'GDT', 'ESD', 'EMC'],
    blocks: [
      { type: 'text', md:
        'Most electronic parts do not die from the job they were designed for. They die in a few microseconds: a spike when a relay lets go, a spark from a finger, a surge on the AC line during a thunderstorm, a battery connected backward, a short circuit in a cable. These brief events are called [[transient|transients]] and faults, and a few cheap parts in the right places stop almost all of them.\n\n' +
        'Every protection does one of three things. It **disconnects** the circuit when the current is wrong (fuses), it **blocks** a wrong voltage (reverse-polarity protection), or it **diverts** the energy of a spike around the circuit and turns it into heat (clamps such as TVS diodes and varistors). Knowing how much energy is involved, and how fast it arrives, tells you which to use.' },
      { type: 'figure', svg: guardSvg(), caption: 'The three jobs in the order they usually sit on a supply input. Each part answers a different threat: the fuse a sustained overcurrent, the series diode a reversed supply, the clamp a brief spike. The filter deals with what little gets past.' },

      { type: 'text', md: '## Where transients come from' },
      { type: 'table', head: ['Source', 'Typical size', 'How fast / how long', 'Usual protection'], rows: [
        ['Switching off a coil (relay, solenoid, motor)', 'tens to hundreds of volts; in theory unlimited', 'rises in microseconds; lasts until the stored energy is gone', 'flyback diode, Zener or TVS, RC snubber'],
        ['[[Electrostatic discharge]] from a person', '2–15 kV, amps to tens of amps', 'rises in about a nanosecond; over in ~100 ns', 'TVS diode at the connector, series resistor, careful handling'],
        ['Lightning and switching [[surge|surges]] on the AC line or long cables', 'up to several kV and kA', 'microseconds to tens of µs', 'MOV, gas discharge tube, TVS, often in stages'],
        ['Load dump in a vehicle (battery disconnected while charging)', 'tens of volts above the battery', 'hundreds of milliseconds', 'large TVS, or a regulator or switch that tolerates it'],
        ['Hot-plugging a supply into ceramic capacitors', 'up to about twice the supply voltage', 'ringing for tens of µs', 'TVS, an electrolytic capacitor to damp the ringing, soft-start'],
        ['Short circuit or overload', 'many times the normal current', 'until something gives', 'fuse, resettable fuse, current limit'],
      ], caption: 'The usual suspects. Numbers are typical orders of magnitude, not limits.' },
      { type: 'figure', svg: sourcesSvg(), caption: 'Three of them drawn from their equations, each on its own time scale: microseconds, nanoseconds and milliseconds. A coil’s kick lasts until its stored energy is gone; a static discharge is over a thousand times sooner; a line surge is a needle on the 60 Hz sine (stretched out in the inset).' },

      { type: 'text', md: '## Fuses: the last line of defense' },
      { type: 'text', md:
        'A [[fuse]] is a deliberately weak link: a short wire or strip that melts when the current is too high for too long, opening the circuit before wiring catches fire or a fault spreads. It protects against **faults**, not spikes — it is far too slow to stop a microsecond transient, and it does not save the part that failed; it stops the failure from becoming a fire.\n\n' +
        'Four numbers matter: the **current rating** (the current it carries indefinitely), the **voltage rating** (the highest voltage it can safely interrupt), the **breaking capacity** (the largest fault current it can clear without exploding) and its **speed**. *Fast-acting* fuses protect sensitive parts; *time-lag* (slow-blow) fuses ride through the inrush of motors, transformers and capacitors that would blow a fast fuse at every switch-on.' },
      { type: 'figure', svg: fuseSvg(), caption: 'Two fuses of the same current rating. Neither blows at its rated current, and a sustained overload blows both; the difference is how long a large current must last. A brief inrush that melts the fast-acting fuse is over before the time-lag fuse has warmed up.' },
      { type: 'text', md:
        'The speed is captured by [[I²t]] (“I squared t”), the energy-like quantity a current pulse delivers to the fuse wire. A fuse has a *melting* $I^2t$: any pulse with a smaller $I^2t$ will not blow it. For an inrush pulse you can estimate the pulse’s $I^2t$ and choose a fuse whose melting $I^2t$ is comfortably larger. As a starting point, run a fuse at no more than about 75 % of its rating in normal use, since its rating falls as it warms.' },
      { type: 'formula', tex: 'I^2t = \\int i^2\\,dt \\qquad I^2t_{RC} = \\frac{I_{pk}^2\\,\\tau}{2} \\quad (I_{pk} = V/R,\\ \\tau = RC)', caption: 'The $I^2t$ of a pulse, and of the exponential inrush into a capacitor', where: [
        ['I^2t', 'the pulse’s “let-through” (A²s)'],
        ['I_{pk}', 'peak inrush current (A)'],
        ['V', 'supply voltage (V)'],
        ['R', 'total resistance in the charging path: source, wiring, capacitor ESR (Ω)'],
        ['\\tau', 'time constant of the inrush (s)'],
      ] },
      { type: 'example', title: 'Will the inrush blow the fuse?', problem: 'A 24 V supply charges a 1000 µF input capacitor at switch-on. The total resistance of the source, wiring and capacitor is about 0.5 Ω. Estimate the peak inrush current and its $I^2t$.',
        figure: { svg: inrushSvg(), caption: 'At switch-on the empty capacitor looks like a short circuit: only the 0.5 Ω limits the current.' },
        solved: { svg: inrushSolvedSvg(), caption: 'The current starts at 48 A and dies away in a few time constants; the shaded area under its square is the 0.576 A²s the fuse must survive. Dashed: the same switch-on with a 5 Ω NTC inrush limiter in series, which cuts the peak to 4.4 A and the $I^2t$ to a tenth.' },
        steps: [
        'Peak current: $I_{pk} = 24/0.5$ = 48 A — for a moment, many times the normal current.',
        'Time constant: $\\tau = RC = 0.5 \\times 1000\\ \\mu F$ = 0.5 ms.',
        '$I^2t = I_{pk}^2\\tau/2 = 48^2 \\times 0.0005/2$ = **0.576 A²s**.',
        'A small fast-acting fuse may have a melting $I^2t$ well below 1 A²s and would blow at every switch-on (or slowly age until it does). Choose a time-lag fuse whose melting $I^2t$ is several times 0.58 A²s, or add an inrush limiter (an NTC thermistor or a soft-start circuit).',
      ], answer: 'About 48 A peak and 0.58 A²s' },
      { type: 'keys', calc: [{ expr: '24/0.5', label: 'Peak current', store: 'A', unit: 'A' }, { expr: 'A^2*0.5*1000e-6/2', label: '$I^2t$' }], unit: 'A²s', title: 'Inrush $I^2t$ into the 1000 µF capacitor' },
      { type: 'text', md:
        'A [[PTC resettable fuse]] (often sold as a *polyfuse*) is a polymer filled with carbon. Above its **trip current** it heats, swells and its resistance jumps from a fraction of an ohm to many kilohms, cutting the current to a trickle that keeps it hot. Remove the fault (and usually the power) and it cools and resets. It is ideal where faults are likely and a replaceable fuse would be a nuisance — USB ports, battery packs, sensor outputs — but it is slow (seconds at modest overloads), its resistance drops some voltage, and it never quite opens. A [[circuit breaker]] does the same job mechanically for wiring and large currents: in a US home a 15 A breaker protects 14 AWG branch wiring and a 20 A breaker protects 12 AWG. Like a fuse, it is sized to protect the *wire*, not the appliance at the end of it.' },

      { type: 'text', md: '## Reverse polarity' },
      { type: 'text', md:
        'Batteries get inserted backward and bench supplies get wired the wrong way around. Most ICs survive a reversed supply for no more than a moment: the internal diodes conduct and something melts. [[Reverse-polarity protection]] blocks or diverts the wrong-way current.' },
      { type: 'figure', svg: reverseSvg(), caption: 'Each protection with the supply the right way around (top) and backward (bottom). The series diode always costs its forward voltage. The shunt diode costs nothing until the supply is reversed, when it blows the fuse. In the P-channel MOSFET the body diode conducts first, the gate is then below the source and the channel turns fully on; reversed, the gate is positive with respect to the source and the MOSFET stays off.' },
      { type: 'compare', items: [
        { title: 'Series diode', md: 'One part, nothing to go wrong. But it wastes $V_F \\times I$ and lowers the supply: 2 A through a silicon diode (0.7 V) is 1.4 W; a [[Schottky diode]] (≈ 0.45 V) still wastes 0.9 W. Fine for small currents and batteries with headroom.' },
        { title: 'P-channel MOSFET', md: 'Loses only $I^2R_{DS(on)}$: 2 A through 20 mΩ is just 0.08 W, with a 40 mV drop. Add a Zener (10–15 V) from gate to source if the supply can exceed the gate’s ±20 V rating. The usual choice for anything above a few hundred milliamps.' },
      ] },
      { type: 'check', question: { type: 'numeric', q: 'A 3 A load is protected against reverse polarity by a P-channel MOSFET with $R_{DS(on)}$ = 15 mΩ. How much power does the MOSFET dissipate?', answer: 0.135, unit: 'W', tolerance: 0.02, calc: '3^2*15e-3', hint: 'When it is on, the MOSFET is just a small resistor: $P = I^2R$.', explain: '$P = 3^2 \\times 0.015 = 0.135$ W. A series silicon diode at 0.7 V would waste $0.7 \\times 3 = 2.1$ W — over fifteen times more.' } },

      { type: 'text', md: '## Taming the inductive kick' },
      { type: 'text', md:
        'An inductor stores energy in its magnetic field, ½$LI^2$, and its current cannot stop instantly. Open the switch and the coil drives its voltage as high as it must — $v = L\\,di/dt$ — to keep the current flowing somewhere: through the switch’s breakdown, through an arc across relay contacts, or through whatever protection you provide. This is the [[inductive kick]]. A relay coil of 0.2 H carrying 30 mA, switched off in 1 µs, would in theory reach 6000 V; in practice the transistor breaks down or the contacts arc first, and repeated punishment kills them.' },
      { type: 'formula', tex: 'v = L\\frac{di}{dt} \\qquad E = \\tfrac{1}{2}LI^2', caption: 'Why coils kick, and how much energy the protection must absorb at each switch-off', where: [
        ['v', 'voltage the coil develops (V)'],
        ['L', 'inductance (H)'],
        ['di/dt', 'rate of change of current (A/s)'],
        ['E', 'stored energy that must go somewhere (J)'],
        ['I', 'coil current at the moment of switch-off (A)'],
      ] },
      { type: 'figure', svg: kickSvg(), caption: 'Four protections for a switched coil, each at the moment the MOSFET has switched off. The dashed arrows show where the coil’s current goes: around through the diode (or diode + Zener) across the coil, or down through the snubber or the TVS across the switch.' },
      { type: 'sim', id: 'inductive-spike-bench', params: { coil: 'relay', prot: 'none' }, caption: 'A MOSFET switching a relay coil or a solenoid from 12 V. With no protection the drain flies up until the MOSFET avalanches at about 50 V — above its 40 V rating. Try each protection and compare the peak voltage, how long the current takes to die away (which sets how fast a relay releases), and where the energy goes.' },
      { type: 'text', md:
        'The sim shows the trade-off. A plain [[flyback diode]] gives the lowest spike (one diode drop above the supply), but the current then circulates slowly through the coil’s own resistance — a relay releases several times later, and a solenoid drags. A **diode plus Zener** lets the voltage rise to the supply plus the Zener voltage, which kills the current much faster: the energy is removed at a higher voltage. A **TVS** across the switch does the same in one part. Pick the clamp voltage above the supply but safely below the switch’s rating: the higher the clamp, the faster the release.\n\n' +
        'An RC [[snubber]] across the switch soaks up the energy in its capacitor. It works well for small inductances, for damping ringing, and across relay contacts switching AC (where a diode cannot be used), but for a big coil the capacitor gets large: the energy ½$LI^2$ must fit into ½$C\\,\\Delta V^2$.' },
      { type: 'figure', svg: ringSvg(), caption: 'Damping ringing. Even a few centimeters of wire have inductance, and with the switch’s own capacitance it forms a resonant circuit: without a snubber the voltage swings to almost five times the supply and rings on. A resistor close to $\\sqrt{L/C}$ (here 22 Ω) with a capacitor a few times the switch capacitance absorbs the energy within one cycle.' },
      { type: 'formula', tex: 'C \\ge \\frac{L I^2}{\\Delta V^2} \\qquad R \\approx \\frac{\\Delta V}{I}', caption: 'Rough size of an RC snubber that limits the rise of the switch voltage to ΔV', where: [
        ['C', 'snubber capacitance (F)'],
        ['L', 'coil inductance (H)'],
        ['I', 'current at switch-off (A)'],
        ['\\Delta V', 'how far the switch voltage may rise above the supply (V)'],
        ['R', 'snubber resistance: no larger than this, or the step $IR$ alone exceeds ΔV (Ω)'],
      ] },
      { type: 'example', title: 'A snubber for a solenoid?', problem: 'A 50 mH solenoid carries 0.5 A from 12 V through a MOSFET rated 40 V. You would like an RC snubber across the MOSFET. Estimate the parts, and compare with a diode + Zener.',
        figure: { svg: solenoidSvg(), caption: 'The solenoid, its MOSFET and the snubber to be sized.' },
        solved: { svg: solenoidSolvedSvg(), caption: 'The drain voltage computed for the three cases. The snubber never lets it pass 28 V, the step the 0.5 A makes in 56 Ω, but takes milliseconds to settle; the Zener clamp sits higher, at 36.7 V, and is finished in under a millisecond. Unprotected, the MOSFET is driven into breakdown at every switch-off.' },
        steps: [
        'Allowed rise: $\\Delta V = 40 - 12 = 28$ V (better to aim lower and keep a margin).',
        'Capacitor: $C \\ge 0.05 \\times 0.5^2/28^2 = 15.9\\ \\mu F$ — and it must be a non-polarized part rated for the pulses.',
        'Resistor: $R \\le 28/0.5 = 56\\ \\Omega$. Each switch-off dumps ½$LI^2$ = 6.25 mJ, and each switch-on discharges the capacitor through the MOSFET as well.',
        'That is bulky. A diode in series with an 18–24 V Zener (or a TVS across the MOSFET) clamps the drain to roughly 30–37 V and does the same job with two small parts. Snubbers earn their place across contacts and on small, fast-switching inductances.',
      ], answer: 'About 16 µF and ≤ 56 Ω — practical, but a diode + Zener or a TVS is simpler here' },
      { type: 'callout', kind: 'safety', title: 'Snubbers across line-voltage contacts', md: 'An RC snubber across a switch or relay contact on the AC line passes a small current even when the contact is open, so the load is **not** dead when “off”. Only use capacitors and resistors specifically rated for across-the-line use (X-class), and leave line-voltage wiring to people trained for it. Never measure or modify a circuit while it is connected to the AC line.' },

      { type: 'text', md: '## Clamping surges: TVS diodes, varistors and gas tubes' },
      { type: 'text', md:
        'A clamp sits in parallel with the circuit it protects. Normally it does nothing; when the voltage exceeds its threshold it conducts heavily, and the surge current flows through it instead of through the circuit. The voltage the circuit sees is then the clamp’s voltage, not the surge’s. Three families do this job, and real designs often combine them.' },
      { type: 'figure', svg: tvsSvg(), caption: 'A [[TVS diode]] for a 24 V line, on one side of its characteristic (bidirectional types are mirror images). Below the standoff voltage $V_{WM}$ it leaks only microamps; it starts to conduct at the breakdown voltage $V_{BR}$; at the rated peak pulse current $I_{PP}$ the voltage has climbed to the [[clamping voltage]] $V_C$, about one and a half times $V_{BR}$.' },
      { type: 'steps', title: 'Choosing a TVS diode', items: [
        { title: 'Standoff above the working voltage', md: 'Choose a [[standoff voltage]] $V_{WM}$ at or above the highest *normal* voltage on the line, including tolerance: for a 24 V supply that may reach 26.4 V, a 28 V standoff.' },
        { title: 'Clamp below the damage level', md: 'Check that the clamping voltage at the expected surge current stays below what the protected circuit survives. A 28 V-standoff part clamps at roughly 45 V at its rated current — fine for an input rated 60 V, useless for one rated 36 V.' },
        { title: 'Enough pulse power', md: 'Peak pulse power ratings (400 W, 600 W, 1.5 kW…) are quoted for a standard pulse shape. The larger the expected surge, the bigger the part, or add a stage in front.' },
        { title: 'Low capacitance for fast signals', md: 'Large TVS diodes have hundreds of picofarads. On USB, Ethernet or HDMI lines use special low-capacitance ESD arrays.' },
      ] },
      { type: 'table', head: ['', 'TVS diode', '[[Metal-oxide varistor]] (MOV)', '[[Gas discharge tube]] (GDT)'], rows: [
        ['How it works', 'silicon avalanche junction', 'zinc-oxide grains that conduct above a threshold', 'gas between electrodes that ionizes into an arc'],
        ['Speed', 'fastest (sub-nanosecond)', 'fast (nanoseconds)', 'slow: microseconds to strike'],
        ['Clamping', 'tight: $V_C$ ≈ 1.3–1.6 × $V_{BR}$', 'loose: often 2–3 × its rated voltage at high current', 'strikes at hundreds of volts on a fast edge, then drops to an arc of 10–20 V'],
        ['Surge current', 'amps to tens of amps', 'hundreds to thousands of amps', 'thousands of amps'],
        ['Aging', 'stable', 'wears with each big surge; can fail short and overheat', 'stable; on a DC line the arc may not go out (follow current)'],
        ['Typical place', 'signal lines, DC supplies, ESD', 'AC line inputs (parts rated 130–150 V RMS on a 120 V line), with a thermal fuse', 'telecom lines, the first stage of a surge protector'],
      ], caption: 'The three clamp families. Combining a GDT or MOV (big current, rough clamp) with a series resistor and a TVS (small current, tight clamp) gives both.' },
      { type: 'figure', svg: clampsSvg(), caption: 'The clamps of a 24 V line compared by how their voltage grows with the surge current (each step to the right is ten times more current). The TVS is the tightest but runs out at tens of amps; the varistor carries kiloamps while its voltage climbs far past 60 V; the gas tube does nothing until it strikes and then holds the lowest voltage of all. That is why they are used in stages.' },
      { type: 'sim', id: 'surge-clamp-compare', params: { dev: 'tvs', Vp: 1000, Zs: 42 }, caption: 'A standard 1.2/50 µs surge hits a 24 V line whose circuit survives 60 V. Compare a TVS, a varistor, a gas tube and a two-stage protector, change the surge voltage and the source impedance, and watch the varistor’s threshold drift after repeated hits.' },
      { type: 'check', question: { type: 'mcq', q: 'A 12 V line can reach 13.8 V in normal use, and the circuit on it survives 30 V. Which TVS is the best choice?', choices: ['Standoff 15 V, clamping about 24 V at the expected surge current', 'Standoff 10 V, clamping about 17 V', 'Standoff 24 V, clamping about 39 V', 'Standoff 33 V, clamping about 53 V'], answer: 0, explain: 'The standoff must exceed 13.8 V, or the TVS conducts in normal use (the 10 V part would get hot and drag the line down). The clamping voltage must stay below 30 V, which rules out the 24 V and 33 V parts. Only the 15 V part meets both.' } },
      { type: 'text', md: 'Clamps protect against brief spikes. For a *sustained* overvoltage — a regulator that fails short and puts its full input on the output — a [[crowbar circuit]] shorts the rail deliberately with a thyristor and blows the fuse (see [voltage regulators](#lesson-voltage-regulators)).' },
      { type: 'figure', svg: crowbarSvg(), caption: 'A crowbar on a 5 V rail, and the rail voltage computed for a regulator that fails short at 1 ms (1 Ω left between the 12 V input and a 1000 µF output capacitor, a fuse that melts at 1 A²s). The rail gets no further than 6.2 V before the SCR shorts it; the fuse then clears the fault.' },

      { type: 'text', md: '## Protecting inputs' },
      { type: 'text', md:
        'Logic and analog inputs have small clamp diodes from the pin to each supply rail, mainly to survive [[electrostatic discharge|ESD]] during handling. They can also absorb a modest overvoltage — but only if a series resistor limits the current to what the datasheet allows (often 1 mA or a few mA).' },
      { type: 'figure', svg: clampSvg(), caption: 'A series resistor and two clamp diodes. When the input goes above $V_{DD}$, D1 conducts (the dashed path) and the resistor drops the excess; below ground, D2 conducts. The resistor sets the current.' },
      { type: 'formula', tex: 'R_S \\ge \\frac{V_{in(max)} - (V_{DD} + V_F)}{I_{clamp(max)}}', caption: 'Series resistor for an input that may see more than its supply', where: [
        ['R_S', 'series resistor (Ω)'],
        ['V_{in(max)}', 'highest voltage the input can see (V)'],
        ['V_{DD}', 'supply of the IC (V)'],
        ['V_F', 'clamp diode forward voltage, about 0.3–0.6 V'],
        ['I_{clamp(max)}', 'largest current the clamp diode may carry (A)'],
      ] },
      { type: 'example', title: 'A 24 V signal into a 3.3 V input', problem: 'A 24 V on/off signal from a machine is to be read by a 3.3 V logic input. The datasheet allows 1 mA through the clamp diodes. Choose the series resistor, and say what to watch out for.',
        figure: { svg: inputSvg(), caption: 'The input as given: whenever the signal is high, D1 has to carry what the resistor lets through.' },
        solved: { svg: inputSolvedSvg(), caption: 'Left: 22 kΩ alone keeps the clamp current under 1 mA, but that current is pushed into the 3.3 V rail. Right: a 3.3 kΩ resistor to ground turns it into a divider, and the diodes conduct only during faults.' },
        steps: [
        '$R_S \\ge (24 - 3.3 - 0.3)/1\\ \\text{mA} = 20.4$ kΩ, so choose **22 kΩ**, giving about 0.93 mA.',
        'That current flows *into the 3.3 V rail* whenever the input is high. If the rest of the circuit draws less than that (say, a microcontroller asleep), the rail is pushed upward. Make sure the regulator can sink it.',
        'Better still, use a divider: 22 kΩ on top and 3.3 kΩ to ground give 24 × 3.3/25.3 ≈ 3.1 V at the pin, a clear logic high that stays below the 3.3 V rail. Then the clamp diodes conduct only during faults. Add a TVS at the connector for spikes.',
      ], answer: 'At least 20.4 kΩ: 22 kΩ, ideally as part of a divider' },

      { type: 'text', md: '## Habits that keep interference out' },
      { type: 'text', md:
        'Many “mystery” resets and glitches are transients that did not destroy anything but arrived where they should not. Electromagnetic compatibility (EMC) means your circuit neither suffers from nor causes interference. A few habits go a long way:\n\n' +
        '- **Kill spikes at the source.** A diode on the relay coil or a snubber across the contacts is cheaper than filtering everything else.\n' +
        '- **Keep current loops small.** Route the return path right beside the supply (or over a ground plane); a large loop is an antenna.\n' +
        '- **Decouple every IC** with a 100 nF [[decoupling capacitor]] close to its pins, plus bulk capacitance where the supply enters the board.\n' +
        '- **Separate noisy and quiet currents.** Motor and relay currents should not share a thin ground track with an analog sensor.\n' +
        '- **Filter cables at the connector**: a ferrite bead, a small RC or LC filter, a TVS. Twist the pair of wires to a motor or a sensor.\n' +
        '- **Mind edges**: very fast switching edges radiate; a small gate resistor that slows them slightly often fixes an emissions problem.' },
      { type: 'figure', svg: groundSvg(), caption: 'Why noisy and quiet currents get separate returns. On a shared track the motor’s 2 A makes a voltage drop that the sensor sees as a jump in its own ground; with separate tracks joined only at the supply, the drop stays in the motor’s track.' },
      { type: 'callout', kind: 'safety', title: 'AC line surge protection is specialist work', md: 'Surge protection on the line-voltage side (MOVs across the line, GDTs to ground) must use parts rated and certified for it, with thermal and over-current protection in case they fail. A varistor that wears out can fail short and catch fire. Design and test such circuits only with proper training, isolation and test equipment — never by experimenting on an energized line-voltage circuit.' },
      { type: 'text', md: '## Build it yourself\n\nA close relative of the input clamp is ready in the **analog circuit builder**: a series resistor and two clamp diodes. Here both diodes go to ground, one each way, so the output is held within about one diode drop of 0 V instead of between two supply rails. Change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'clipper', height: 400 }, title: 'A series resistor and two clamp diodes',
        caption: 'The input swings ±5 V, but the output stays within about ±0.7 V: whichever way the input goes, one diode conducts and R1 drops the rest, with about 4 mA through the diode at each peak. Make R1 ten times larger and the diode current falls ten times while the clamp level barely moves — the job $R_S$ does in front of a logic input.' },
      { type: 'keypoints', items: [
        'Transients come from switched coils, ESD, lightning and switching surges, load dump and hot-plugging; faults (shorts, overloads, reversed supplies) last longer.',
        'Fuses open on sustained overcurrent; pick the rating, speed and melting $I^2t$ so inrush ($I_{pk}^2\\tau/2$ for a capacitor) does not blow them. PTC fuses reset themselves.',
        'Reverse polarity: a series diode is simple but lossy; a P-channel MOSFET drops only $I R_{DS(on)}$.',
        'A coil stores ½$LI^2$ and kicks when switched off: a diode gives the lowest spike but slow release; a diode + Zener or a TVS clamps higher and releases faster; an RC snubber needs $C \\ge LI^2/\\Delta V^2$.',
        'Clamps divert surges: TVS diodes are fast and tight, MOVs absorb big energy but wear out, GDTs carry huge currents but strike slowly. Choose a TVS with $V_{WM}$ above the working voltage and $V_C$ below the damage level.',
        'Protect inputs with a series resistor sized for the clamp-diode current, and keep loops small and ICs decoupled.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'A plain diode across a relay coil protects the driving transistor perfectly. What is its main drawback?', choices: ['The relay releases more slowly, because the coil current decays slowly through the diode', 'The relay pulls in more slowly', 'The diode conducts all the time and wastes power', 'It lets the coil voltage reach several hundred volts'], answer: 0, explain: 'At switch-off the coil current circulates through the diode at only about 0.7 V, so it decays slowly (time constant L/R). Adding a Zener in series, or using a TVS, removes the energy faster at a higher voltage.' },
      { type: 'numeric', q: 'A solenoid of 0.12 H carries 80 mA when it is switched off. How much energy must the protection absorb?', answer: 384, unit: 'µJ', tolerance: 0.01, calc: '0.5*0.12*0.08^2', explain: '$E = \\frac{1}{2}LI^2 = 0.5 \\times 0.12 \\times 0.08^2 = 3.84 \\times 10^{-4}$ J = 384 µJ at every switch-off.' },
      { type: 'multi', q: 'Which of these can produce damaging transients? Select all that apply.', choices: ['Switching off a relay coil', 'A person touching a connector after walking across a carpet', 'A lightning strike near an overhead power line', 'Disconnecting a car battery while the alternator is charging', 'A resistor carrying a steady 10 mA'], answer: [0, 1, 2, 3], explain: 'Inductive kick, ESD, lightning surges and load dump are all classic transient sources. A steady current in a resistor stores no energy and produces no spike.' },
      { type: 'tf', q: 'A metal-oxide varistor can absorb any number of large surges without its characteristics changing.', answer: false, explain: 'Each large surge damages some of the zinc-oxide grain boundaries, so the threshold drifts (usually downward) and the leakage rises. Eventually it can fail short and overheat, which is why AC line varistors are paired with a thermal fuse.' },
      { type: 'match', q: 'Match each protective device to its description.', pairs: [['TVS diode', 'Fastest, tightest clamp, modest energy'], ['Metal-oxide varistor', 'Large energy on AC power lines, but wears out'], ['Gas discharge tube', 'Huge current, slow to strike, may keep arcing on DC'], ['Fuse', 'Opens the circuit on a sustained overcurrent'], ['PTC resettable fuse', 'Trips to high resistance when hot, resets when cooled']], explain: 'Clamps (TVS, MOV, GDT) divert spikes in parallel with the circuit; fuses and PTCs sit in series and disconnect on faults.' },
      { type: 'numeric', q: 'A 48 V signal must be connected to a 3.3 V logic input whose clamp diode may carry 0.5 mA. Taking the clamp point as 3.6 V, what is the smallest series resistance?', answer: 88.8, unit: 'kΩ', tolerance: 0.01, calc: '(48-3.6)/0.5e-3', explain: '$R_S \\ge (48 - 3.6)/0.5\\ \\text{mA} = 88.8$ kΩ; choose 100 kΩ.' },
      { type: 'order', q: 'Put these protective devices in order of how quickly they respond, fastest first.', items: ['TVS diode', 'Metal-oxide varistor', 'Gas discharge tube', 'Fuse'], explain: 'TVS diodes respond in well under a nanosecond, varistors in nanoseconds, gas tubes need around a microsecond to strike, and a fuse needs milliseconds or longer to melt.' },
      { type: 'mcq', q: 'Why is a P-channel MOSFET usually preferred to a series diode for reverse-polarity protection of a 5 A load?', choices: ['It drops only $I R_{DS(on)}$ — tens of millivolts — instead of a diode’s 0.4–0.8 V', 'It also limits the current during a short circuit', 'It needs no gate connection', 'It blocks surges as well as reversed supplies'], answer: 0, explain: 'At 5 A a diode would waste 2–4 W; a 10 mΩ MOSFET wastes 0.25 W. It is not a current limiter or a surge clamp — those need their own parts.' },
      { type: 'numeric', q: 'A 12 V supply charges a 2200 µF capacitor through a total resistance of 0.3 Ω at switch-on. What is the $I^2t$ of the inrush pulse?', answer: 0.528, unit: 'A²s', tolerance: 0.01, calc: [{ expr: '12/0.3', label: 'Peak current', unit: 'A' }, { expr: 'Ans^2*0.3*2200e-6/2', label: '$I^2t$' }], explain: '$I_{pk} = 12/0.3 = 40$ A, $\\tau = 0.3 \\times 2200\\ \\mu F = 0.66$ ms, so $I^2t = 40^2 \\times 0.00066/2 = 0.528$ A²s.' },
      { type: 'gen', exercise: 'inductive-kick-energy' },
    ],
  });
})();
