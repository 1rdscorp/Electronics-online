/* Lesson: Audio electronics: microphones, speakers and amplifiers (Analog → Amplifiers, Stage 8). */
(function () {
  'use strict';
  const K = EL.signalsKit;
  const F = K.fig;
  const TAU = Math.PI * 2;
  const minus = (v) => String(v).replace('-', '−');

  // The audio chain as blocks, with the signal voltage at each point on a logarithmic scale underneath.
  function chainSvg() {
    const b = F(760, 330, 'The audio chain: a microphone giving about 2 millivolts, a preamplifier with 44 decibels of gain raising it to a line level of 0.32 volts, a mixer and tone controls that leave the level about the same, and a power amplifier with 35 decibels of gain delivering 17.9 volts to an 8 ohm loudspeaker, which is 40 watts. Below, the same levels as a staircase on a logarithmic voltage scale');
    const C = b.C;
    const y = 62;
    // sound in, microphone
    [0, 1].forEach((i) => b.path('M' + (24 - i * 9) + ',' + (y - 11 - i * 5) + ' Q' + (16 - i * 10) + ',' + y + ' ' + (24 - i * 9) + ',' + (y + 11 + i * 5), { c: C.muted, w: 1.8 }));
    b.mic(58, y);
    b.text(58, y + 36, 'microphone', { sz: 12.5, c: C.muted });
    b.arrow(74, y, 128, y, { c: C.ink });
    b.block(130, y - 26, 118, 52, 'preamplifier', '+44 dB');
    b.arrow(248, y, 300, y, { c: C.ink });
    b.block(302, y - 26, 132, 52, 'mixer and tone', 'about the same level');
    b.arrow(434, y, 486, y, { c: C.ink });
    b.block(488, y - 26, 124, 52, 'power amplifier', '+35 dB');
    b.arrow(612, y, 664, y, { c: C.ink });
    b.speaker(668, y, { waves: 2 });
    b.text(686, y + 46, 'loudspeaker', { sz: 12.5, c: C.muted });
    // level staircase: volts rms on a log scale, 1 mV to 100 V
    const gx = 82, gw = 648, gy = 130, gh = 156;
    const Y = (v) => gy + gh - ((Math.log10(v) + 4) / 6) * gh;
    [['0.1 mV', 1e-4], ['1 mV', 1e-3], ['10 mV', 1e-2], ['100 mV', 0.1], ['1 V', 1], ['10 V', 10], ['100 V', 100]].forEach(([t, v]) => {
      b.line(gx, Y(v), gx + gw, Y(v), { c: C.grid, w: 1 });
      b.text(gx - 9, Y(v) + 4, t, { sz: 12, a: 'r', c: C.muted });
    });
    b.line(gx, gy, gx, gy + gh, { c: C.ink, w: 1.6 });
    const xs = [gx, 189, 550, gx + gw], vs = [0.002, 0.32, 17.9];
    [[189, 0.32], [368, 0.32], [550, 17.9]].forEach(([x, v]) => b.line(x, y + 26, x, Y(v), { c: C.muted, w: 1, dash: '3 4' }));
    b.wire([[xs[0], Y(vs[0])], [xs[1], Y(vs[0])], [xs[1], Y(vs[1])], [xs[2], Y(vs[1])], [xs[2], Y(vs[2])], [xs[3], Y(vs[2])]], { c: C.accent, w: 2.8 });
    b.text(gx + 10, Y(vs[0]) + 18, '2 mV from the microphone', { sz: 12.5, a: 'l', b: 1, c: C.accent });
    b.text(368, Y(vs[1]) + 18, '0.32 V: line level', { sz: 12.5, b: 1, c: C.accent });
    b.text(gx + gw, Y(vs[2]) + 18, '17.9 V into 8 Ω: 40 W', { sz: 12.5, a: 'r', b: 1, c: C.accent });
    b.text(197, (Y(vs[0]) + Y(vs[1])) / 2 + 4, '× 160', { sz: 12.5, a: 'l', b: 1, c: C.analog });
    b.text(558, (Y(vs[1]) + Y(vs[2])) / 2 + 4, '× 56', { sz: 12.5, a: 'l', b: 1, c: C.analog });
    b.text(gx, 308, 'signal voltage (rms), each grid line ten times the one below', { sz: 12.5, a: 'l', c: C.muted });
    return b.svg();
  }

  // A sound wave: layers of air bunched and spread, and the pressure along the same line.
  function soundWaveSvg() {
    const b = F(720, 292, 'A sound wave traveling to the right at 343 meters per second. Above, layers of air drawn as lines: crowded together in the compressions and spread apart in the rarefactions. Below, the pressure along the same line, swinging above and below atmospheric pressure. One wavelength, the distance between two compressions, is the speed of sound divided by the frequency: 17 meters at 20 hertz, 34 centimeters at 1 kilohertz, 17 millimeters at 20 kilohertz');
    const C = b.C;
    const x0 = 110, x1 = 690, lam = 190, k = TAU / lam, a = 17;
    // layers of air: evenly spaced lines, each displaced by a·sin(kx), which crowds them where kx = π, 3π, …
    let d = '';
    for (let x = x0 - 20; x <= x1 + 20; x += 7) {
      const xx = x + a * Math.sin(k * (x - x0));
      if (xx >= x0 && xx <= x1) d += 'M' + xx.toFixed(1) + ',46V104';
    }
    b.path(d, { c: C.muted, w: 1.6, cap: 'butt' });
    const comp = [x0 + lam / 2, x0 + 1.5 * lam, x0 + 2.5 * lam];
    b.text(comp[0], 34, 'compression', { sz: 12.5, b: 1 });
    b.text(x0 + lam, 34, 'rarefaction', { sz: 12.5, c: C.muted });
    b.arrow(x1 - 150, 30, x1 - 100, 30, { c: C.accent, w: 2 });
    b.text(x1 - 92, 34.5, '343 m/s', { sz: 12.5, a: 'l', b: 1, c: C.accent });
    b.text(x0 - 12, 72, 'layers', { sz: 12.5, a: 'r', c: C.muted });
    b.text(x0 - 12, 88, 'of air', { sz: 12.5, a: 'r', c: C.muted });
    // pressure along the line: highest in the compressions
    const yc = 186, amp = 38;
    b.line(x0, yc, x1, yc, { c: C.ink, w: 1.4 });
    b.line(x0, yc - amp - 12, x0, yc + amp + 12, { c: C.ink, w: 1.6 });
    const pts = [];
    for (let x = x0; x <= x1; x += 2) pts.push([x, yc + amp * Math.cos(k * (x - x0))]);
    b.trace(pts, { c: C.analog, w: 2.6 });
    comp.forEach((x) => b.line(x, 108, x, yc - amp, { c: C.muted, w: 1, dash: '3 4' }));
    b.text(x0 - 12, yc - amp + 6, 'higher', { sz: 12.5, a: 'r', c: C.muted });
    b.text(x0 - 12, yc + 4.5, 'pressure', { sz: 12.5, a: 'r', b: 1, c: C.analog });
    b.text(x0 - 12, yc + amp + 2, 'lower', { sz: 12.5, a: 'r', c: C.muted });
    b.dim(comp[1], yc + amp + 16, comp[2], yc + amp + 16, 'one wavelength, λ = c / f', { dy: 18, sz: 12.5, tc: C.ink, b: 1 });
    b.text(x0, 280, '20 Hz: λ = 17 m', { sz: 12.5, a: 'l', c: C.muted });
    b.text((x0 + x1) / 2 - 40, 280, '1 kHz: λ = 34 cm', { sz: 12.5, c: C.muted });
    b.text(x1, 280, '20 kHz: λ = 17 mm', { sz: 12.5, a: 'r', c: C.muted });
    return b.svg();
  }

  // The two level rules: 6 dB less per doubling of distance, 3 dB more per doubling of power.
  function levelRulesSvg() {
    const b = F(760, 306, 'Two graphs. Left: the level from a speaker that gives 96 decibels at 1 meter falls to 90 at 2 meters, 84 at 4, 78 at 8 and 72 at 16 meters: 6 decibels for every doubling of distance. Right: the level gained by raising the power from 1 watt: 3 decibels at 2 watts, 6 at 4 watts, 10 at 10 watts and 20 at 100 watts');
    const C = b.C;
    b.panel(8, 8, 368, 290, 'Distance: 6 dB less for each doubling');
    b.panel(384, 8, 368, 290, 'Power: 3 dB more for each doubling');
    const P = b.plot({ x: 74, y: 56, w: 280, h: 180, x0: 0.8, x1: 20, y0: 66, y1: 100, log: true });
    P.xticks([1, 2, 4, 8, 16], (v) => v + ' m');
    P.yticks([72, 78, 84, 90, 96], (v) => v + ' dB');
    P.axes();
    P.curve((r) => 96 - 20 * Math.log10(r), 1, 16, { c: C.accent, w: 2.6 });
    [1, 2, 4, 8, 16].forEach((r, i) => {
      const L = 96 - 20 * Math.log10(r);
      b.circle(P.X(r), P.Y(L), 4.5, { c: C.accent, fill: C.bg, w: 2.2 });
      if (i) b.text(P.X(r / Math.SQRT2) + 8, P.Y(L + 3) - 6, '−6 dB', { sz: 12.5, a: 'l', b: 1, c: C.analog });
    });
    b.text(P.X(20), 276, 'distance from the speaker', { sz: 12.5, a: 'r' });
    b.text(P.X(0.8), 288, 'sound level, dB SPL', { sz: 12.5, a: 'l', c: C.muted });
    const Q = b.plot({ x: 450, y: 56, w: 280, h: 180, x0: 0.8, x1: 130, y0: -3, y1: 24, log: true });
    Q.xticks([1, 2, 4, 10, 100], (v) => v + ' W');
    Q.yticks([0, 3, 6, 10, 20], (v) => (v ? '+' + v + ' dB' : '0 dB'));
    Q.axes();
    Q.curve((p) => 10 * Math.log10(p), 1, 100, { c: C.accent, w: 2.6 });
    [1, 2, 4, 10, 100].forEach((p) => b.circle(Q.X(p), Q.Y(10 * Math.log10(p)), 4.5, { c: C.accent, fill: C.bg, w: 2.2 }));
    b.text(Q.X(125), Q.Y(3), '10 times the power: +10 dB,', { sz: 12.5, a: 'r', c: C.analog, b: 1 });
    b.text(Q.X(125), Q.Y(3) + 17, 'heard as about twice as loud', { sz: 12.5, a: 'r', c: C.analog });
    b.text(Q.X(130), 276, 'amplifier power', { sz: 12.5, a: 'r' });
    b.text(Q.X(0.8) - 54, 288, 'level, compared with 1 W', { sz: 12.5, a: 'l', c: C.muted });
    return b.svg();
  }

  // Cross-sections of the three families of microphone.
  function micsSvg() {
    const b = F(760, 306, 'Cross-sections of three microphones. A dynamic microphone: a domed diaphragm carries a coil that moves in the gap of a magnet. A condenser or electret microphone: a thin diaphragm next to a charged backplate forms a capacitor, followed by a JFET buffer that is powered through a 2.2 kilohm resistor. A MEMS microphone: under a metal lid, a silicon chip with a membrane and a perforated backplate over a sound port in the circuit board, next to an amplifier chip');
    const C = b.C;
    const sound = (x, y) => [0, 1].forEach((i) => b.path('M' + (x - i * 9) + ',' + (y - 12 - i * 6) + ' Q' + (x - 9 - i * 10) + ',' + y + ' ' + (x - i * 9) + ',' + (y + 12 + i * 6), { c: C.muted, w: 1.8 }));
    // (a) dynamic
    let x0 = 8;
    b.panel(x0, 8, 242, 290, 'Dynamic');
    sound(x0 + 34, 150);
    b.rect(x0 + 104, 138, 66, 24, { fill: 'var(--c-metal)', c: C.ink, w: 1.6, fop: 0.55 });
    b.rect(x0 + 104, 98, 66, 18, { fill: 'var(--c-metal)', c: C.ink, w: 1.6, fop: 0.55 });
    b.rect(x0 + 104, 184, 66, 18, { fill: 'var(--c-metal)', c: C.ink, w: 1.6, fop: 0.55 });
    b.rect(x0 + 170, 98, 18, 104, { fill: 'var(--c-metal)', c: C.ink, w: 1.6, fop: 0.55 });
    b.path('M' + (x0 + 72) + ',90 Q' + (x0 + 44) + ',150 ' + (x0 + 72) + ',210', { c: C.accent, w: 2.8 });
    b.wire([[x0 + 60, 127], [x0 + 124, 127]], { c: C.ink, w: 1.6 });
    b.wire([[x0 + 60, 173], [x0 + 124, 173]], { c: C.ink, w: 1.6 });
    b.rect(x0 + 100, 121, 24, 12, { fill: 'var(--c-copper)', c: 'none', w: 0 });
    b.rect(x0 + 100, 167, 24, 12, { fill: 'var(--c-copper)', c: 'none', w: 0 });
    b.dim(x0 + 76, 150, x0 + 98, 150, null, { c: C.accent });
    b.text(x0 + 62, 82, 'diaphragm', { sz: 12.5, b: 1, c: C.accent });
    b.text(x0 + 142, 82, 'coil', { sz: 12.5, b: 1, c: 'var(--c-copper)' });
    b.line(x0 + 130, 86, x0 + 114, 119, { c: C.muted, w: 1.2 });
    b.text(x0 + 196, 154, 'magnet', { sz: 12.5, a: 'l' });
    b.text(x0 + 121, 262, 'the coil moves in the magnet’s gap', { sz: 12.5, c: C.muted });
    b.text(x0 + 121, 280, 'no power needed; 1–3 mV/Pa', { sz: 12.5, c: C.muted });
    // (b) condenser / electret
    x0 = 259;
    b.panel(x0, 8, 242, 290, 'Condenser or electret');
    sound(x0 + 28, 150);
    b.rect(x0 + 40, 92, 122, 116, { c: C.muted, w: 1.5, r: 6 });
    b.line(x0 + 54, 100, x0 + 54, 200, { c: C.accent, w: 2.8 });
    [100, 127, 154, 181].forEach((y) => b.rect(x0 + 68, y, 9, 19, { fill: C.ink, c: 'none', w: 0 }));
    [109, 136, 163, 190].forEach((y) => b.text(x0 + 61.5, y + 4, '+', { sz: 11.5, c: C.pos, b: 1 }));
    b.wire([[x0 + 77, 150], [x0 + 100, 150]]);
    b.rect(x0 + 100, 132, 50, 36, { c: C.ink, fill: C.panel, r: 5, w: 1.8 });
    b.text(x0 + 125, 154.5, 'JFET', { sz: 12.5, b: 1 });
    b.wire([[x0 + 150, 150], [x0 + 186, 150]]);
    b.dot(x0 + 186, 150);
    b.supply(x0 + 186, 70, '+V', { a: 'l' });
    b.res(x0 + 186, 75, x0 + 186, 150, { len: 40 });
    b.text(x0 + 198, 116, '2.2 kΩ', { sz: 12.5, a: 'l' });
    b.wire([[x0 + 186, 150], [x0 + 186, 190]]);
    b.term(x0 + 186, 194, { c: C.accent });
    b.text(x0 + 198, 198.5, 'out', { sz: 12.5, a: 'l', b: 1, c: C.accent });
    b.text(x0 + 30, 82, 'diaphragm', { sz: 12.5, a: 'l', b: 1, c: C.accent });
    b.text(x0 + 46, 230, 'charged backplate', { sz: 12.5, a: 'l', b: 1 });
    b.line(x0 + 72, 202, x0 + 72, 218, { c: C.muted, w: 1.2 });
    b.text(x0 + 121, 262, 'a capacitor with one moving plate', { sz: 12.5, c: C.muted });
    b.text(x0 + 121, 280, 'needs power; 5–20 mV/Pa', { sz: 12.5, c: C.muted });
    // (c) MEMS
    x0 = 510;
    b.panel(x0, 8, 242, 290, 'MEMS');
    b.rect(x0 + 20, 196, 54, 12, { fill: C.good, c: 'none', w: 0, fop: 0.55 });
    b.rect(x0 + 96, 196, 126, 12, { fill: C.good, c: 'none', w: 0, fop: 0.55 });
    b.wire([[x0 + 24, 196], [x0 + 24, 96], [x0 + 218, 96], [x0 + 218, 196]], { c: C.ink, w: 2.4 });
    b.rect(x0 + 40, 152, 18, 44, { fill: 'var(--c-silicon)', c: C.ink, w: 1.4 });
    b.rect(x0 + 112, 152, 18, 44, { fill: 'var(--c-silicon)', c: C.ink, w: 1.4 });
    b.line(x0 + 40, 152, x0 + 130, 152, { c: C.accent, w: 2.8 });
    b.line(x0 + 42, 141, x0 + 128, 141, { c: C.ink, w: 3.2, dash: '9 5', cap: 'butt' });
    b.rect(x0 + 160, 170, 46, 26, { fill: C.panel, c: C.ink, w: 1.6, r: 2 });
    b.path('M' + (x0 + 128) + ',141 Q' + (x0 + 152) + ',122 ' + (x0 + 172) + ',170', { c: 'var(--c-copper)', w: 1.6 });
    b.arrow(x0 + 85, 240, x0 + 85, 212, { c: C.muted, w: 1.8, head: 7 });
    b.text(x0 + 85, 254, 'sound port', { sz: 12.5, c: C.muted });
    b.text(x0 + 183, 226, 'amplifier chip', { sz: 12.5 });
    b.line(x0 + 183, 198, x0 + 183, 213, { c: C.muted, w: 1.2 });
    b.text(x0 + 121, 86, 'metal lid', { sz: 12.5, c: C.muted });
    b.text(x0 + 36, 114, 'backplate (dashed)', { sz: 12.5, a: 'l', b: 1 });
    b.text(x0 + 36, 131, 'membrane', { sz: 12.5, a: 'l', b: 1, c: C.accent });
    b.text(x0 + 121, 280, 'a capacitor etched in silicon', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  // Polar patterns: omnidirectional and cardioid, computed from r = 1 and r = (1 + cos θ)/2.
  function polarSvg() {
    const b = F(600, 300, 'Polar patterns of two microphones, seen from above with the front of the microphone toward the top. The omnidirectional pattern is a circle: equal pickup from every direction. The cardioid pattern is heart-shaped: full pickup from the front, half from the sides and none from the rear');
    const C = b.C;
    [{ cx: 150, t: 'Omnidirectional', fn: () => 1 }, { cx: 450, t: 'Cardioid', fn: (th) => (1 + Math.cos(th)) / 2 }].forEach((c) => {
      const cy = 158, R = 92;
      b.text(c.cx, 26, c.t, { sz: 13.5, b: 1 });
      [0.5, 1].forEach((r) => b.circle(c.cx, cy, R * r, { c: C.line, w: 1.2 }));
      b.line(c.cx - R - 8, cy, c.cx + R + 8, cy, { c: C.line, w: 1.2 });
      b.line(c.cx, cy - R - 8, c.cx, cy + R + 8, { c: C.line, w: 1.2 });
      const pts = [];
      for (let i = 0; i <= 180; i++) {
        const th = (i / 180) * TAU, r = c.fn(th);
        pts.push([c.cx + R * r * Math.sin(th), cy - R * r * Math.cos(th)]);
      }
      b.poly(pts, { c: C.accent, w: 2.6, fill: C.accent, fop: 0.14 });
      b.circle(c.cx, cy, 4, { c: C.ink, fill: C.ink, w: 1 });
      b.text(c.cx, cy - R - 14, 'front', { sz: 12.5, b: 1 });
      b.text(c.cx, cy + R + 24, 'rear', { sz: 12.5, c: C.muted });
    });
    b.text(300, 112, 'outer ring:', { sz: 12.5, c: C.muted });
    b.text(300, 129, 'full pickup', { sz: 12.5, c: C.muted });
    b.text(300, 158, 'inner ring:', { sz: 12.5, c: C.muted });
    b.text(300, 175, 'half (−6 dB)', { sz: 12.5, c: C.muted });
    b.text(450, 292, 'nothing from the rear, half from the sides', { sz: 12.5, c: C.accent });
    b.text(150, 292, 'the same from every direction', { sz: 12.5, c: C.accent });
    return b.svg();
  }

  // (a) Electret microphone with its bias resistor feeding a single-supply non-inverting preamp; (b) the mid-supply reference.
  function preampSvg() {
    const b = F(760, 350, 'An electret microphone fed from plus 5 volts through 2.2 kilohms; its signal passes through a 1 microfarad capacitor to the plus input of an op-amp, which is biased to the mid-supply voltage through 100 kilohms. The op-amp has a 100 kilohm feedback resistor and a 1 kilohm resistor in series with 47 microfarads to ground. A 10 microfarad capacitor couples the output. Beside it, two 100 kilohm resistors and a 10 microfarad capacitor make the 2.5 volt mid-supply reference');
    const C = b.C;
    b.panel(8, 8, 500, 334, '(a) Microphone and preamplifier, on one 5 V supply');
    b.panel(516, 8, 236, 334, '(b) Mid-supply reference');
    const oa = b.opamp(262, 150, { h: 88, plusTop: true });
    const yn = oa.non[1];
    // electret capsule: its FET's drain is fed through the 2.2 kΩ bias resistor
    b.supply(92, 62, '+5 V');
    b.res(92, 67, 92, yn);
    b.text(78, 100, '2.2 kΩ', { sz: 13, a: 'r' });
    b.dot(92, yn);
    b.line(92, yn, 92, 160);
    b.mic(92, 174);
    b.text(68, 170, 'electret', { sz: 12.5, a: 'r', c: C.muted });
    b.text(68, 186, 'mic', { sz: 12.5, a: 'r', c: C.muted });
    b.line(92, 188, 92, 214);
    b.gnd(92, 214);
    // coupling capacitor and bias resistor to the mid-supply V_M
    b.cap(92, yn, 176, yn);
    b.text(134, yn - 18, '1 µF', { sz: 13 });
    b.dot(176, yn);
    b.res(176, yn, 176, 204);
    b.text(162, 172, '100 kΩ', { sz: 13, a: 'r' });
    b.term(176, 208, { c: C.accent });
    b.text(176, 229, 'to V_M', { sz: 13, b: 1, c: C.accent });
    b.wire([[176, yn], oa.non]);
    b.text(222, yn - 9, '2.5 V', { sz: 12.5, b: 1, c: C.accent });
    // feedback: R_f from the output, R_g and C_g to ground
    b.wire([oa.inv, [238, oa.inv[1]], [238, 240]]);
    b.dot(238, 240);
    b.res(238, 240, 364, 240);
    b.text(301, 224, 'R_f 100 kΩ', { sz: 13 });
    b.wire([[364, 240], [364, 150]]);
    b.wire([oa.out, [364, 150]]);
    b.dot(364, 150);
    b.res(238, 240, 238, 296, { len: 40 });
    b.text(252, 272, 'R_g 1 kΩ', { sz: 13, a: 'l' });
    b.cap(238, 296, 238, 314);
    b.text(256, 310, 'C_g 47 µF', { sz: 13, a: 'l' });
    b.gnd(238, 314);
    b.text(350, 138, '2.5 V', { sz: 12.5, b: 1, c: C.accent, a: 'l' });
    b.cap(364, 150, 440, 150);
    b.text(402, 132, '10 µF', { sz: 13 });
    b.term(444, 150, { c: C.accent });
    b.text(454, 154.5, 'out', { sz: 13, a: 'l', b: 1, c: C.accent });
    ['C_g blocks DC:', 'the DC gain is 1,', 'so the output', 'rests at 2.5 V too'].forEach((t, k) => b.text(386, 270 + k * 17, t, { sz: 12.5, a: 'l', c: C.muted }));
    // (b) mid-supply reference
    b.supply(596, 62, '+5 V');
    b.res(596, 67, 596, 150);
    b.text(582, 112, '100 kΩ', { sz: 13, a: 'r' });
    b.dot(596, 150);
    b.res(596, 150, 596, 236);
    b.text(582, 197, '100 kΩ', { sz: 13, a: 'r' });
    b.gnd(596, 236);
    b.wire([[596, 150], [668, 150]]);
    b.dot(668, 150);
    b.cap(668, 150, 668, 236);
    b.text(684, 197, '10 µF', { sz: 13, a: 'l' });
    b.gnd(668, 236);
    b.wire([[668, 150], [716, 150]]);
    b.term(720, 150, { c: C.accent });
    b.text(690, 134, 'V_M = 2.5 V', { sz: 13, b: 1, c: C.accent });
    b.text(634, 300, 'half the supply, held', { sz: 12.5, c: C.muted });
    b.text(634, 317, 'steady by the capacitor', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  // Impedance of an 8 Ω moving-coil driver against frequency: DC resistance, bass resonance, inductive rise.
  function impedanceSvg() {
    const Re = 6.5, Res = 30, fs = 50, Q = 3, Le = 0.15e-3;
    const z = (f) => {
      const x = Q * (f / fs - fs / f);
      // Re + jωLe + Res/(1 + jx)
      const re = Re + Res / (1 + x * x), im = TAU * f * Le - (Res * x) / (1 + x * x);
      return Math.hypot(re, im);
    };
    const b = F(700, 322, 'The impedance of a typical 8 ohm loudspeaker driver from 20 hertz to 20 kilohertz. It peaks at about 36 ohms at the 50 hertz bass resonance, falls to a minimum just above the 6.5 ohm resistance of the coil around 300 hertz, and rises again at high frequencies because of the coil’s inductance, reaching about 20 ohms at 20 kilohertz');
    const C = b.C;
    const P = b.plot({ x: 70, y: 36, w: 590, h: 220, x0: 20, x1: 20000, y0: 0, y1: 40, log: true });
    P.xticks([20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000], (v) => (v >= 1000 ? v / 1000 + ' k' : String(v)));
    P.yticks([0, 10, 20, 30, 40], (v) => v + ' Ω');
    P.axes();
    P.path([[20, 8], [20000, 8]], { c: C.accent, w: 1.8, dash: '6 4' });
    P.path([[20, Re], [20000, Re]], { c: C.muted, w: 1.4, dash: '3 4' });
    P.curve(z, 20, 20000, { c: C.analog, w: 2.8, n: 400 });
    b.text(P.X(700), P.Y(8) - 7, 'nominal impedance: 8 Ω', { sz: 12.5, b: 1, c: C.accent });
    b.text(P.X(700), P.Y(Re) + 17, 'resistance of the coil: 6.5 Ω', { sz: 12.5, c: C.muted });
    b.text(P.X(64), P.Y(34), 'bass resonance', { sz: 12.5, a: 'l', b: 1, c: C.analog });
    b.text(P.X(64), P.Y(34) + 17, 'at 50 Hz', { sz: 12.5, a: 'l', c: C.analog });
    b.text(P.X(5200), P.Y(21), 'the coil’s inductance', { sz: 12.5, a: 'r', b: 1, c: C.analog });
    b.text(P.X(5200), P.Y(21) + 17, 'raises it again', { sz: 12.5, a: 'r', c: C.analog });
    b.text(P.X(20000), 298, 'frequency (Hz)', { sz: 12.5, a: 'r' });
    b.text(70, 26, 'impedance', { sz: 12.5, a: 'l' });
    return b.svg();
  }

  // One amplifier against a bridge-tied pair on the same 12 V supply: the swing across the speaker doubles.
  function btlSvg() {
    const b = F(760, 340, 'Left: one amplifier on a 12 volt supply drives a 4 ohm speaker through a capacitor; the voltage across the speaker swings 4.9 volts either way, which is 3 watts. Right: two amplifiers drive the two ends of the speaker in antiphase; when one output is up the other is down, so the voltage across the speaker swings 9.8 volts either way, which is 12 watts');
    const C = b.C;
    const amp = (x, y, flip, label) => {
      const s = flip ? -1 : 1;
      b.poly([[x, y - 22], [x, y + 22], [x + s * 40, y]], { c: C.ink, fill: C.panel, w: 2.2 });
      b.text(x + s * 13, y + 5, label, { sz: 13.5, b: 1 });
      return [x + s * 40, y];
    };
    [0, 1].forEach((i) => {
      const x0 = 8 + i * 376;
      b.panel(x0, 8, 368, 324, i ? 'Bridge-tied load: 12 W from 12 V' : 'One amplifier: 3 W from 12 V');
      const y = 82;
      if (!i) {
        const o = amp(x0 + 96, y, false, 'A');
        b.cap(o[0], y, o[0] + 60, y);
        const sp = b.speaker(x0 + 222, y + 7, { waves: 1 });
        b.wire([[o[0] + 60, y], sp.a]);
        b.wire([sp.b, [x0 + 208, y + 14], [x0 + 208, y + 22]]);
        b.gnd(x0 + 208, y + 22);
        b.text(x0 + 284, y + 12, '4 Ω', { sz: 13, a: 'l' });
      } else {
        const o = amp(x0 + 66, y, false, 'A');
        const sp = b.speaker(x0 + 168, y + 7, { waves: 0 });
        b.wire([o, sp.a]);
        const o2 = amp(x0 + 300, y, true, 'B');
        b.wire([o2, [x0 + 222, y], [x0 + 222, y + 46], [x0 + 152, y + 46], [x0 + 152, y + 14], sp.b]);
        b.text(x0 + 186, y - 32, '4 Ω', { sz: 13 });
        b.text(x0 + 326, y + 42, 'inverted', { sz: 12.5, c: C.muted });
      }
      const P = b.plot({ x: x0 + 78, y: 162, w: 268, h: 124, x0: 0, x1: 2, y0: -11.5, y1: 11.5 });
      P.yticks([-9.8, -4.9, 0, 4.9, 9.8], (v) => minus(v) + ' V');
      b.line(P.X(0), P.Y(0), P.X(2), P.Y(0), { c: C.ink, w: 1.4 });
      b.line(P.X(0), P.Y(-11.5), P.X(0), P.Y(11.5), { c: C.ink, w: 1.6 });
      if (i) {
        P.curve((t) => 4.9 * Math.sin(TAU * t), 0, 2, { c: C.analog, w: 1.6, n: 200 });
        P.curve((t) => -4.9 * Math.sin(TAU * t), 0, 2, { c: C.muted, w: 1.6, n: 200 });
        b.text(P.X(0.5) + 4, P.Y(-4.9) + 16, 'B', { sz: 12.5, b: 1, c: C.muted });
        b.text(P.X(1.25), P.Y(4.9) + 16, 'A', { sz: 12.5, b: 1, c: C.analog });
      }
      P.curve((t) => (i ? 9.8 : 4.9) * Math.sin(TAU * t), 0, 2, { c: C.accent, w: 2.8, n: 200 });
      b.text(x0 + 184, 306, 'across the speaker: ' + (i ? '9.8' : '4.9') + ' V peak', { sz: 12.5, b: 1, c: C.accent });
      b.text(x0 + 184, 323, (i ? '9.8² / (2 × 4 Ω) = 12 W' : '4.9² / (2 × 4 Ω) = 3 W'), { sz: 12.5, c: C.muted });
    });
    return b.svg();
  }

  // Class D: the audio is compared with a triangle wave; the output switches fully on and off, its duty cycle following the audio.
  function classDSvg() {
    const m = 0.8, nc = 14;
    const audio = (t) => m * Math.sin(TAU * t);
    const tri = (t) => {
      const p = t * nc - Math.floor(t * nc);
      return p < 0.5 ? -1 + 4 * p : 3 - 4 * p;
    };
    const b = F(720, 336, 'How a class D amplifier works. Above, one cycle of the audio signal and a much faster triangle wave. Below, the output, which is switched fully on whenever the audio is above the triangle and fully off otherwise: wide pulses near the positive peak of the audio, narrow ones near the negative peak. The average of the pulses, which the output filter recovers, follows the audio');
    const C = b.C;
    const P = b.plot({ x: 120, y: 34, w: 570, h: 108, x0: 0, x1: 1, y0: -1.15, y1: 1.15 });
    b.line(P.X(0), P.Y(0), P.X(1), P.Y(0), { c: C.grid, w: 1.2 });
    P.curve(tri, 0, 1, { c: C.muted, w: 1.4, n: 28 * 2 });
    P.curve(audio, 0, 1, { c: C.accent, w: 2.8, n: 200 });
    b.text(108, P.Y(0.45), 'audio', { sz: 12.5, a: 'r', b: 1, c: C.accent });
    b.text(108, P.Y(0.45) + 17, 'and triangle', { sz: 12.5, a: 'r', c: C.muted });
    b.text(108, P.Y(0.45) + 34, 'wave', { sz: 12.5, a: 'r', c: C.muted });
    const Q = b.plot({ x: 120, y: 178, w: 570, h: 100, x0: 0, x1: 1, y0: -0.12, y1: 1.15 });
    // the switched output: high while the audio is above the triangle (edges found by bisection)
    const pts = [[0, audio(0) > tri(0) ? 1 : 0]];
    const N = 4000;
    let prev = audio(0) > tri(0);
    for (let k = 1; k <= N; k++) {
      const t = k / N, now = audio(t) > tri(t);
      if (now !== prev) {
        pts.push([t, prev ? 1 : 0], [t, now ? 1 : 0]);
        prev = now;
      }
    }
    pts.push([1, prev ? 1 : 0]);
    Q.path(pts, { c: C.analog, w: 2 });
    Q.curve((t) => (1 + audio(t)) / 2, 0, 1, { c: C.accent, w: 2.4, dash: '7 4', n: 200 });
    b.line(Q.X(0), Q.Y(0), Q.X(1), Q.Y(0), { c: C.ink, w: 1.4 });
    b.text(108, Q.Y(1) + 5, 'supply', { sz: 12.5, a: 'r', c: C.muted });
    b.text(108, Q.Y(0) + 4, '0 V', { sz: 12.5, a: 'r', c: C.muted });
    b.text(108, Q.Y(0.5) + 4, 'output', { sz: 12.5, a: 'r', b: 1, c: C.analog });
    b.text(Q.X(0.25), 300, 'wide pulses: high average', { sz: 12.5, c: C.analog });
    b.text(Q.X(0.75), 300, 'narrow pulses: low average', { sz: 12.5, c: C.analog });
    b.text(Q.X(0.5), 324, 'dashed: the average of the pulses, which is what the speaker receives after the filter', { sz: 12.5, c: C.accent });
    b.text(P.X(0.5), 164, 'output on while the audio is above the triangle', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  // A ground loop: two boxes grounded through their power cords and joined by a shielded cable.
  function groundLoopSvg() {
    const b = F(720, 282, 'A ground loop: a mixer and a power amplifier, each grounded through its power cord, are joined by a shielded cable. The shield, the two cases, the power cords and the building ground wiring form a loop. Stray 60 hertz magnetic field threading the loop, and small currents in the ground wiring, drive hum current around it, and the shield carries part of it into the signal');
    const C = b.C;
    [[30, 'mixer'], [530, 'power amplifier']].forEach(([x, t]) => {
      b.rect(x, 34, 160, 86, { r: 8, c: C.ink, fill: C.panel, w: 1.8 });
      b.text(x + 80, 57, t, { sz: 13.5, b: 1 });
      b.text(x + 80, 75, 'grounded metal case', { sz: 12.5, c: C.muted });
    });
    // the shielded cable: core and shield
    b.rect(190, 62, 340, 18, { r: 8, c: C.muted, w: 1.8, fill: C.panel });
    b.line(190, 71, 530, 71, { c: C.analog, w: 2.4 });
    b.text(360, 52, 'shielded cable: the signal wire inside its shield', { sz: 12.5, c: C.muted });
    // the ground wires of the power cords, down to the building wiring
    b.wire([[110, 120], [110, 226], [610, 226], [610, 120]], { c: C.ink, w: 2.6 });
    b.text(98, 176, 'power', { sz: 12.5, a: 'r', c: C.muted });
    b.text(98, 192, 'cord', { sz: 12.5, a: 'r', c: C.muted });
    b.text(622, 176, 'power', { sz: 12.5, a: 'l', c: C.muted });
    b.text(622, 192, 'cord', { sz: 12.5, a: 'l', c: C.muted });
    b.text(360, 250, 'safety ground in the building wiring', { sz: 12.5, c: C.muted });
    // the loop and the hum current around it
    b.path('M124,100 L596,100 L596,212 L124,212 Z', { c: C.accent, w: 2, dash: '7 5' });
    b.flow(360, 100, 1, 0, C.accent);
    b.flow(596, 160, 0, 1, C.accent);
    b.flow(360, 212, -1, 0, C.accent);
    b.flow(124, 160, 0, -1, C.accent);
    // stray 60 Hz magnetic field threading the loop
    [[220, 136], [500, 136], [200, 184], [520, 184], [290, 184], [430, 184]].forEach(([x, y]) => {
      b.circle(x, y, 7, { c: C.field, w: 1.6 });
      b.line(x - 4, y - 4, x + 4, y + 4, { c: C.field, w: 1.6 });
      b.line(x + 4, y - 4, x - 4, y + 4, { c: C.field, w: 1.6 });
    });
    b.text(360, 134, 'ground loop', { sz: 14, b: 1, c: C.accent });
    b.text(360, 153, 'hum current flows around it', { sz: 12.5, c: C.accent });
    b.text(360, 188.5, 'stray 60 Hz field', { sz: 12.5, c: C.field });
    return b.svg();
  }

  // Why a balanced line rejects hum: the hum is the same on both wires, the signal opposite.
  function balancedSvg() {
    const sig = (t) => 0.55 * Math.sin(TAU * 9 * t);
    const hum = (t) => 0.75 * Math.sin(TAU * 1.5 * t);
    const b = F(760, 316, 'Left, an unbalanced connection: hum picked up along the cable adds to the signal, and the amplifier receives both. Right, a balanced connection: the hot wire carries the signal plus the hum, the cold wire carries the inverted signal plus the same hum, and the difference between them is twice the signal with no hum');
    const C = b.C;
    const rows = [
      [
        { fn: sig, c: C.accent, t: 'signal sent' },
        { fn: hum, c: C.bad, t: 'hum picked up on the way' },
        { fn: (t) => sig(t) + hum(t), c: C.analog, t: 'received: signal + hum' },
      ],
      [
        { fn: (t) => sig(t) + hum(t), c: C.analog, t: 'hot wire: signal + hum' },
        { fn: (t) => -sig(t) + hum(t), c: C.analog, t: 'cold wire: inverted signal + hum' },
        { fn: (t) => 2 * sig(t), c: C.accent, t: 'hot − cold: twice the signal, no hum' },
      ],
    ];
    rows.forEach((set, i) => {
      const x0 = 8 + i * 376;
      b.panel(x0, 8, 368, 300, i ? 'Balanced: the hum cancels' : 'Unbalanced: the hum comes along');
      set.forEach((r, k) => {
        const yc = 88 + k * 82, wx = x0 + 24, ww = 320, s = 22;
        b.line(wx, yc, wx + ww, yc, { c: C.grid, w: 1.2 });
        const pts = [];
        for (let j = 0; j <= 400; j++) pts.push([wx + (j / 400) * ww, yc - r.fn(j / 400) * s]);
        b.trace(pts, { c: r.c, w: k === 2 ? 2.6 : 2 });
        b.text(wx, yc - 36, r.t, { sz: 12.5, a: 'l', b: 1, c: r.c });
      });
    });
    return b.svg();
  }

  EL.lesson({
    id: 'audio-electronics',
    subcategory: 'amplifiers',
    title: 'Audio electronics: microphones, speakers and amplifiers',
    summary: 'Sound as pressure waves and its levels in dB SPL; how microphones turn it into millivolts and preamplifiers raise them; mixers, loudspeakers, crossovers and power amplifiers; and how to keep hum out.',
    level: 'intermediate',
    minutes: 65,
    objectives: [
      'Describe sound as a pressure wave and work with sound pressure levels, including the inverse-square law',
      'Compare dynamic, condenser, electret and MEMS microphones and use a sensitivity rating to find a microphone’s output',
      'Design a single-supply op-amp preamplifier with AC coupling and mid-supply bias',
      'Predict a loudspeaker’s sound level from its sensitivity, the amplifier power and the distance, and choose first-order crossover parts',
      'Explain where hum comes from, how ground loops form and how to avoid them',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 16, Audio Electronics (16.1 sound, 16.2 microphones, 16.3 microphone specifications, 16.4 audio amplifiers including 16.4.3 digital (class D) amplifiers and 16.4.4 reducing hum, 16.5 preamplifiers, 16.6 mixers, 16.7 impedance matching, 16.8 speakers, 16.9 crossover networks, 16.10 ICs to drive speakers, 16.11 audible-signal devices); Chapter 2, Theory (2.31 Lecture on Decibels)' },
      { book: 'floyd', where: 'Chapter 7, Magnetism and Electromagnetism (section 7-3 Electromagnetic Devices: the speaker)' },
      { book: 'grob', where: 'Chapter 13, Magnetism (13-6 Types of Magnets: the PM loudspeaker); Chapter 26, Filters (26-10 Decibels and Frequency Response Curves)' },
    ],
    tags: ['audio', 'sound pressure level', 'microphone', 'preamplifier', 'mixer', 'loudspeaker', 'crossover', 'hum', 'ground loop'],
    blocks: [
      { type: 'text', md:
        'Every sound system, from a phone call to a stadium concert, is the same chain: a **microphone** turns tiny movements of air into a few millivolts; a **preamplifier** raises them to a working level; **mixers** and **filters** combine and shape them; a **power amplifier** gives them the current to move a **loudspeaker**, which pushes the air again. Each link has its own electronics, and each has a classic way of going wrong — too quiet, too noisy, distorted or humming.' },
      { type: 'figure', svg: chainSvg(), caption: 'The chain and its signal levels, for a loud voice at a stage microphone and a 40 W amplifier. Almost all of the voltage gain comes from two stages; between the first millivolts and the loudspeaker the signal grows about 9000 times.' },
      { type: 'text', md:
        '## Sound\n\n' +
        'Sound is a pressure wave: a vibrating surface squeezes the air next to it (a **compression**), then pulls back and leaves it thinner (a **rarefaction**), and the pattern travels outward at about **343 m/s** in air at 20 °C. The wavelength $\\lambda = c/f$ spans a huge range across the audible band of about **20 Hz to 20 kHz**: 17 m at 20 Hz, 17 mm at 20 kHz. That is why one loudspeaker cannot do everything well.' },
      { type: 'figure', svg: soundWaveSvg(), caption: 'A sound wave frozen at one instant. The air is squeezed where the lines crowd together and thinned where they spread, and the pressure graph below rises and falls with them. The whole pattern moves to the right at 343 m/s; the air itself only shuffles back and forth.' },
      { type: 'text', md:
        'The pressure changes are tiny. The quietest sound a young ear can hear at 1 kHz moves the pressure by about **20 µPa** — one part in five billion of atmospheric pressure — and the threshold of pain is over a million times more. A range that wide is measured in decibels, as the [[sound pressure level]]:' },
      { type: 'formula', tex: 'L_p = 20\\log_{10}\\frac{p}{p_0}\\ \\text{dB SPL}, \\qquad p_0 = 20\\ \\mu\\text{Pa}', where: [
        ['L_p', 'sound pressure level, dB SPL'],
        ['p', 'RMS sound pressure, Pa'],
        ['p_0', 'reference pressure, about the threshold of hearing'],
      ] },
      { type: 'table', head: ['Sound', 'Level, dB SPL', 'Pressure'], rows: [
        ['Threshold of hearing (1 kHz)', '0', '20 µPa'],
        ['Quiet bedroom at night', '25–30', '0.4–0.6 mPa'],
        ['Conversation at 1 m', '55–65', '10–35 mPa'],
        ['Busy street', '75–85', '0.1–0.4 Pa'],
        ['Reference level for microphones', '94', '1 Pa'],
        ['Rock concert near the stage', '105–115', '3.6–11 Pa'],
        ['Threshold of pain', '120–130', '20–63 Pa'],
      ] },
      { type: 'text', md:
        'Two rules make level calculations quick. Sound spreading freely from a small source shares its power over a sphere whose area grows as $r^2$, so the pressure falls as $1/r$: **each doubling of distance costs 6 dB**. And because level goes with pressure squared, which goes with power, **doubling the power gains only 3 dB**; ten times the power gains 10 dB, which listeners judge roughly “twice as loud”.' },
      { type: 'formula', tex: 'L_2 = L_1 - 20\\log_{10}\\frac{r_2}{r_1}', where: [
        ['L_1, L_2', 'sound pressure levels at distances $r_1$ and $r_2$ (free field: no reflections)'],
        ['r_1, r_2', 'distances from the source'],
      ] },
      { type: 'keys', title: 'A speaker gives 96 dB SPL at 1 m. What level reaches a listener at 8 m?', calc: '96-20*log(8)', unit: 'dB', caption: 'Three doublings of distance (1 → 2 → 4 → 8 m): 96 − 3 × 6 = 78 dB. Indoors, reflections from the walls make it a few dB louder.' },
      { type: 'figure', svg: levelRulesSvg(), caption: 'The two rules as graphs, with distance and power on scales that double at equal steps. Both are straight lines: the level falls 6 dB each time the distance doubles, and rises 3 dB each time the power doubles.' },
      { type: 'callout', kind: 'safety', title: 'Protect your hearing', md: 'Hearing damage is permanent and builds up without pain. Long exposure above about 85 dB(A) — a loud bar, power tools, headphones turned up to cover a noisy train — damages the ear, and the safe time halves for every 3 dB more. Turn the volume down before connecting headphones or a speaker to a test circuit, never put a speaker or earphone driven by an untested amplifier near your ear, and wear protection near loud equipment.' },

      { type: 'text', md:
        '## Microphones\n\n' +
        'A microphone has a light **diaphragm** that the sound pressure pushes back and forth, and some way of turning its movement into a voltage. Four kinds cover almost everything:\n\n' +
        '* A [[dynamic microphone]] fixes a small coil to the diaphragm, inside a magnet’s gap: a loudspeaker run backward. Moving the coil induces a voltage. It is rugged, needs no power and shrugs off loud sounds, but its output is low.\n' +
        '* A [[condenser microphone]] makes the diaphragm one plate of a capacitor. With the capacitor held at a fixed charge by a polarizing voltage, moving the plate changes the voltage. A built-in amplifier is needed, powered with **phantom power** (48 V fed along the microphone cable). Very sensitive with a smooth response: the studio standard.\n' +
        '* An [[electret microphone]] is a condenser microphone whose plate carries a permanent charge, so no polarizing voltage is needed. It contains a JFET buffer that must be powered through a resistor, typically 2.2 kΩ from a 2–10 V supply. Cheap and tiny: the microphone in toys, intercoms and older phones.\n' +
        '* A **MEMS microphone** etches the capacitor into a silicon chip, with the amplifier — and often an analog-to-digital converter — beside it. It is soldered to the board like any chip, and is the microphone in today’s phones and laptops.' },
      { type: 'figure', svg: micsSvg(), caption: 'Three ways to turn a moving diaphragm (blue) into a voltage. In the dynamic microphone it moves a coil past a magnet; in the other two it is one plate of a capacitor, and the tiny signal needs a buffer or amplifier right beside it.' },
      { type: 'compare', items: [
        { title: 'Dynamic', md: '* Coil and magnet; no power\n* Typically 1–3 mV/Pa (−60 to −50 dBV)\n* 150–600 Ω\n* Stage vocals, loud instruments' },
        { title: 'Condenser / electret', md: '* Capacitor plate; needs power (phantom or bias resistor)\n* Typically 5–20 mV/Pa (−46 to −34 dBV)\n* Low output impedance after its buffer\n* Studio, measurement, small devices' },
        { title: 'MEMS', md: '* Silicon capacitor with built-in electronics\n* Analog (about −38 dBV) or digital output\n* Tiny, matched, survives reflow soldering\n* Phones, laptops, smart speakers' },
      ] },
      { type: 'text', md:
        'The key specification is the [[microphone sensitivity]]: the output for a pressure of 1 Pa (94 dB SPL), in mV/Pa or in dB relative to 1 V/Pa (dBV). Others are the impedance, the **self-noise** (the sound level that would give the same output as the microphone’s own hiss), the largest level it handles without distortion, and its **polar pattern**: omnidirectional (equal from all sides) or cardioid (mostly from the front, which helps keep loudspeakers from feeding back into it).' },
      { type: 'figure', svg: polarSvg(), caption: 'Polar patterns, seen from above: the distance of the blue curve from the center shows how well the microphone picks up sound from that direction. Point the dead rear of a cardioid at the loudspeakers.' },
      { type: 'formula', tex: 'S_{\\text{dBV}} = 20\\log_{10}\\frac{S}{1\\ \\text{V/Pa}} \\qquad v_{out} = S \\times p', where: [
        ['S', 'sensitivity, V/Pa'],
        ['S_{\\text{dBV}}', 'the same sensitivity in dB relative to 1 V/Pa (negative)'],
        ['p', 'RMS sound pressure at the microphone, Pa'],
        ['v_{out}', 'RMS output voltage'],
      ] },
      { type: 'check', question: { type: 'numeric', q: 'A microphone is rated at −46 dBV/Pa. What RMS output does it give for a sound of 94 dB SPL?', answer: 5.012, unit: 'mV', tolerance: 0.02, calc: '10^(-46/20)', hint: '94 dB SPL is 1 Pa, so the output equals the sensitivity in V/Pa.', explain: '$S = 10^{-46/20} = 0.00501$ V/Pa, and 94 dB SPL is 1 Pa, so $v_{out} = 5.0$ mV rms.' } },

      { type: 'text', md:
        '## Preamplifiers and mixers\n\n' +
        'Microphones give millivolts, while mixers and power amplifiers expect a **line level** of a few hundred millivolts (consumer equipment uses about 0.32 V rms, professional about 1.2 V rms). A [[preamplifier]] makes up the difference — 40 to 60 dB of gain — and because everything after it amplifies its noise too, the first stage must be quiet: a low-noise op-amp or transistor, modest resistor values and a clean supply.\n\n' +
        'Battery and USB-powered gadgets have only one supply, so an op-amp cannot swing its output both ways about 0 V. The cure is to lift the signal to the middle: a [[coupling capacitor]] blocks the DC from the microphone, a large resistor biases the op-amp’s input at **mid-supply** $V_M$, and a capacitor in series with $R_g$ makes the gain $1 + R_f/R_g$ for the audio but 1 for DC, so the output also sits at mid-supply. The output capacitor removes that DC again. The gain calculations are those of the [non-inverting amplifier](#lesson-inverting-noninverting).' },
      { type: 'figure', svg: preampSvg(), caption: 'A single-supply microphone preamplifier. The 2.2 kΩ resistor powers the electret’s JFET; three coupling capacitors keep the DC levels apart; the op-amp’s input and output rest at $V_M$ = 2.5 V, so the signal can swing either way.' },
      { type: 'example', title: 'Checking the preamplifier', problem: 'For the circuit above, find (a) the mid-band gain, (b) the low-frequency cut-offs set by the 1 µF input capacitor and by $C_g$, and (c) the bandwidth if the op-amp has a gain–bandwidth product of 1 MHz. A speaker 1 m away produces 70 dB SPL at an electret rated −42 dBV/Pa: what comes out?', steps: [
        '(a) $A_v = 1 + 100\\ \\text{k}/1\\ \\text{k} = 101$, or 40 dB.',
        '(b) Input: $f = 1/(2\\pi \\times 100\\ \\text{k}\\Omega \\times 1\\ \\mu\\text{F}) = 1.6$ Hz. Feedback leg: $f = 1/(2\\pi \\times 1\\ \\text{k}\\Omega \\times 47\\ \\mu\\text{F}) = 3.4$ Hz. Both well below 20 Hz.',
        '(c) $1\\ \\text{MHz}/101 \\approx 10$ kHz: **not enough** for audio. Choose an op-amp of 10 MHz or more, or split the gain over two stages.',
        'Sound: $p = 20\\ \\mu\\text{Pa} \\times 10^{70/20} = 63$ mPa. Microphone: $S = 10^{-42/20} = 7.9$ mV/Pa, so $v = 7.9 \\times 0.063 = 0.50$ mV rms. Preamp output: $101 \\times 0.50 =$ **51 mV rms** — a second stage of about ×6 would reach consumer line level.',
      ] },
      { type: 'text', md:
        'A **mixer** adds several sources with their own volume controls. The classic circuit is the inverting [[summing amplifier]]: each input has its own resistor (and level control) into the op-amp’s virtual-ground input, so the inputs do not affect one another ([summing and difference amplifiers](#lesson-summing-difference)). Tone controls and equalizers are filters in the same feedback paths.' },

      { type: 'text', md:
        '## Loudspeakers\n\n' +
        'Most [[loudspeaker|loudspeakers]] are **moving-coil** drivers. The amplifier’s current flows through a light [[voice coil]] sitting in the radial field of a permanent magnet’s gap; the force $F = BIl$ pushes the coil and the cone glued to it back and forth, and the cone pushes the air. The **surround** and **spider** center the cone and pull it back. Explore one below.' },
      { type: 'sim', id: 'loudspeaker-inside', params: { V: 2.83, f: 200, d: 2 }, caption: 'Inside a moving-coil speaker. 2.83 V into this 8 Ω driver is 1 W, giving 88 dB SPL at 1 m. Move the listener back to hear the inverse-square law; lower the frequency below the 50 Hz resonance and the output falls away however far the cone moves.' },
      { type: 'text', md:
        'Speakers are rated by a **nominal impedance** (4 or 8 Ω; the DC resistance of an 8 Ω driver is about 6–7 Ω, and the impedance rises at the bass resonance and at high frequencies), a **power handling** (what the coil survives) and a **sensitivity**: the SPL at 1 m for 1 W of input. Typical drivers give 85–92 dB SPL/W/m, which means they turn **less than 1 %** of the electrical power into sound; the rest warms the coil. A driver also needs a box or baffle, or the wave from the back of the cone cancels the front at low frequencies.' },
      { type: 'figure', svg: impedanceSvg(), caption: 'The impedance of a typical “8 Ω” driver. It is 8 Ω almost nowhere: it peaks at the bass resonance, dips to just above the coil’s resistance and climbs again at high frequencies. The nominal value is a guide to the lowest impedance the amplifier will meet.' },
      { type: 'formula', tex: 'L_p = S_{1\\text{W},1\\text{m}} + 10\\log_{10}\\frac{P}{1\\ \\text{W}} - 20\\log_{10}\\frac{r}{1\\ \\text{m}}', where: [
        ['L_p', 'sound pressure level at the listener, dB SPL'],
        ['S_{1\\text{W},1\\text{m}}', 'speaker sensitivity, dB SPL at 1 m for 1 W'],
        ['P', 'electrical power into the speaker, W'],
        ['r', 'distance to the listener, m (free field)'],
      ] },
      { type: 'example', title: 'How big an amplifier?', problem: 'A speaker of sensitivity 89 dB/W/m is driven with 40 W. How loud is it 6 m away? What power would 100 dB SPL at 6 m need?', steps: [
        '$L_p = 89 + 10\\log 40 - 20\\log 6 = 89 + 16.0 - 15.6 =$ **89.5 dB SPL**.',
        'For 100 dB at 6 m the speaker must give $100 + 15.6 = 115.6$ dB at 1 m, so $10\\log P = 115.6 - 89 = 26.6$ and $P = 10^{2.66} \\approx$ **450 W** — more than the speaker would survive. Every extra 3 dB doubles the power; it is far cheaper to buy a more sensitive speaker, add a second one or move closer.',
      ] },
      { type: 'check', question: { type: 'numeric', q: 'A speaker has a sensitivity of 90 dB/W/m. What amplifier power gives 100 dB SPL at 1 m?', answer: 10, unit: 'W', tolerance: 0.02, calc: '10^((100-90)/10)', hint: '$10\\log(P/1\\ \\text{W})$ must supply the extra 10 dB.', explain: '$10\\log P = 100 - 90 = 10$, so $P = 10$ W. Ten times the power for 10 dB.' } },

      { type: 'text', md:
        '### Crossovers\n\n' +
        'A cone large enough to move air at 40 Hz is too heavy to follow 15 kHz, and a small dome that handles 15 kHz would tear itself apart at 40 Hz. Speakers therefore split the band between a **woofer** and a **tweeter** with a [[crossover network]]. The simplest uses one part per driver: an inductor in series with the woofer (its reactance rises with frequency, starving the woofer of treble) and a capacitor in series with the tweeter (blocking bass, which also protects it). Each part’s reactance equals the driver’s resistance at the crossover frequency $f_c$:' },
      { type: 'formula', tex: 'L = \\frac{R}{2\\pi f_c} \\qquad C = \\frac{1}{2\\pi f_c R}', where: [
        ['L', 'series inductor for the woofer (first-order low-pass)'],
        ['C', 'series capacitor for the tweeter (first-order high-pass)'],
        ['R', 'driver resistance, taken as its nominal impedance (Ω)'],
        ['f_c', 'crossover frequency, where each driver is 3 dB down'],
      ] },
      { type: 'keys', title: 'Tweeter capacitor for an 8 Ω tweeter crossing over at 3 kHz', calc: '1/(2*pi*3e3*8)', unit: 'F', caption: '6.63 µF; the woofer’s inductor is $8/(2\\pi \\times 3000) = 0.42$ mH.' },
      { type: 'text', md:
        'A first-order network rolls off at 6 dB per octave, so each driver still receives a good deal of signal outside its band. **Second-order** networks add a shunt part to each side (an inductor across the tweeter, a capacitor across the woofer) for 12 dB per octave; their two outputs end up 180° apart at $f_c$, so the tweeter is usually wired with its polarity reversed. Real drivers are not resistors, so designers measure them and correct the impedance before trusting these formulas.' },
      { type: 'sim', id: 'speaker-crossover', params: { order: 1, fc: 3000, f: 1000, invert: true }, caption: 'A two-way crossover. Sweep the test frequency and watch the power move from woofer to tweeter. Switch to second order and try the tweeter wired normally: a deep notch appears at the crossover frequency.' },

      { type: 'text', md:
        '## Power amplifiers and speaker ICs\n\n' +
        'The power amplifier is the stage that must deliver amperes into a few ohms ([power amplifiers](#lesson-power-amplifiers)). Small systems use one-chip amplifiers that need only a few capacitors. Two tricks appear again and again:\n\n' +
        '* **Bridge-tied load (BTL)**: two amplifiers drive the two ends of the speaker in antiphase. The swing across the speaker doubles, so from the same supply the power is **four times** larger — about 12 W into 4 Ω from 12 V, against 3 W for one side alone — and no output capacitor is needed.' },
      { type: 'figure', svg: btlSvg(), caption: 'The same 12 V supply, the same 4 Ω speaker. Each output can swing about 4.9 V either way. In the bridge, output B goes down while A goes up, so the speaker sees twice the swing, and twice the voltage across the same resistance is four times the power.' },
      { type: 'text', md:
        '* **Class D**: the output transistors switch fully on and off at several hundred kilohertz, with the duty cycle following the audio ([[class D amplifier|class D]]); an LC filter, or the speaker’s own inductance, removes the switching frequency. Efficiency is over 90 %, against 50–70 % for class AB, so phones, laptops and powered speakers run cool.' },
      { type: 'figure', svg: classDSvg(), caption: 'Class D in one picture (drawn with only 14 pulses per audio cycle; a real amplifier uses hundreds). The output is only ever fully on or fully off, so the transistors waste very little power, yet the average of the pulses follows the audio.' },
      { type: 'text', md:
        'A speaker is matched to an amplifier by keeping its impedance at or above the amplifier’s rated minimum: an amplifier rated for 8 Ω may overheat driving 4 Ω, because it must deliver twice the current.' },

      { type: 'text', md:
        '## Hum and ground loops\n\n' +
        '**Hum** — a low drone at the power-line frequency and its harmonics — is the commonest audio fault. In North America the line frequency is 60 Hz, so hum sits at 60 Hz with harmonics at 120 Hz and 180 Hz, and the rougher **buzz** of a full-wave rectifier’s ripple starts at 120 Hz (where the line is 50 Hz, the same faults appear at 50 and 100 Hz). Hum gets in three ways: by **magnetic coupling** from transformers and power wiring into input wiring loops; by **ripple** on a poorly smoothed supply; and through **ground loops**. When two units that are each grounded through their power cords are joined by a shielded cable, the shield, the two cases and the ground wiring form a closed loop. Stray 60 Hz field threading the loop, and small ground currents in the building wiring, drive a current around it; the voltage it develops along the shield adds to the signal.' },
      { type: 'figure', svg: groundLoopSvg(), caption: 'A ground loop. The cable shield and the safety ground wiring both join the two cases, closing a loop. Stray 60 Hz magnetic field through the loop drives a hum current around it, and the part that flows in the shield adds to the signal.' },
      { type: 'steps', items: [
        { title: 'Keep input wiring short and twisted', md: 'Keep it away from transformers and power cords: a small loop area means little magnetic pick-up.' },
        { title: 'Ground each circuit at one point', md: 'Use a star ground, and bring the signal ground and the supply ground together there only.' },
        { title: 'Smooth and regulate the supply', md: 'The early, high-gain stages need the cleanest supply: ripple that reaches their input is amplified with the signal.' },
        { title: 'Use balanced connections between units', md: 'The signal travels on two antiphase wires inside a shield, and a [differential input](#lesson-differential-amplifier) cancels the hum, which is the same on both wires.' },
        { title: 'Break the loop in the signal path, not the safety ground', md: 'Fit an audio isolation transformer, or a ground-lift switch that disconnects the shield at one end.' },
      ] },
      { type: 'figure', svg: balancedSvg(), caption: 'Why a balanced connection is quiet. Hum gets into both wires of the pair equally, while the signal is sent in opposite directions on them. A differential input takes the difference, which doubles the signal and removes the hum.' },
      { type: 'callout', kind: 'safety', title: 'Never remove the safety ground to cure hum', md: 'Disconnecting the safety ground of a metal-cased unit — by breaking off the plug’s ground pin, or with a two-prong “cheater” adapter — does stop the hum. It also leaves the case able to become energized at line voltage if a fault develops, with nothing to trip the breaker or blow the fuse. Cure ground loops in the signal wiring only.' },

      { type: 'text', md:
        '## Beepers: buzzers and piezo sounders\n\n' +
        'For alarms and beeps there are simpler sound makers. A **piezo transducer** is a brass disc with a layer of piezoelectric ceramic: a voltage makes it bend, so driving it with a square wave — from a microcontroller pin or a 555 — makes it click back and forth. It is loudest at its resonance, typically 2–4 kHz, and draws very little current. A **self-drive buzzer** has the oscillator built in and just needs DC. A **magnetic buzzer** works like a tiny speaker with a coil and an iron diaphragm; its coil needs a flyback diode across it when switched by a transistor, as any inductive load does.' },
      { type: 'text', md: '## Build it yourself\n\nThe mixer’s summing amplifier is ready in the **analog circuit builder**. Two generators stand in for two sound sources, each feeding the op-amp’s − input through its own 10 kΩ resistor.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'summing-amp', height: 430 }, title: 'A two-channel mixer',
        caption: 'The output is the two inputs added and turned upside down: a 1 V, 1 kHz sine with a 0.5 V, 3 kHz sine riding on it, about 2.15 V peak to peak. R1 and R2 are the two channels’ level controls: change R2 to 4.7 kΩ and channel b alone becomes about twice as loud in the mix (3.2 V peak to peak). R3 is the master gain: at 22 kΩ both channels are amplified 2.2 times (4.7 V peak to peak).' },
      { type: 'keypoints', items: [
        'Sound is a pressure wave at about 343 m/s; $L_p = 20\\log(p/20\\ \\mu\\text{Pa})$. 94 dB SPL is 1 Pa. Each doubling of distance costs 6 dB; doubling the power gains 3 dB.',
        'Dynamic microphones need no power and give about 2 mV/Pa; condenser, electret and MEMS microphones are more sensitive but need power. Output = sensitivity × pressure; $S_{\\text{dBV}} = 20\\log(S/1\\ \\text{V/Pa})$.',
        'A preamplifier adds 40–60 dB with as little noise as possible. On one supply: AC coupling, bias at mid-supply, and a capacitor in series with $R_g$ so DC gain is 1.',
        'Mixers are summing amplifiers. Speakers: $L_p = S + 10\\log P - 20\\log r$; less than 1 % of the power becomes sound.',
        'First-order crossover: $L = R/(2\\pi f_c)$ for the woofer, $C = 1/(2\\pi f_c R)$ for the tweeter. BTL quadruples power from the same supply; class D exceeds 90 % efficiency.',
        'Hum comes from magnetic pick-up, supply ripple and ground loops: short twisted wiring, a star ground, balanced lines, and breaking loops in the signal path — never the safety ground.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'A sound has an RMS pressure of 0.2 Pa. What is its sound pressure level?', answer: 80, unit: 'dB', tolerance: 0.01, calc: '20*log(0.2/20e-6)', explain: '$L_p = 20\\log(0.2/20\\ \\mu\\text{Pa}) = 20\\log(10,000) = 80$ dB SPL — a busy street.' },
      { type: 'numeric', q: 'A loudspeaker produces 92 dB SPL at 2 m. In free field, what level is there at 16 m?', answer: 73.94, unit: 'dB', tolerance: 0.01, calc: '92-20*log(16/2)', explain: '16 m is three doublings of 2 m: $92 - 20\\log 8 = 92 - 18.1 = 73.9$ dB SPL.' },
      { type: 'mcq', q: 'An electret microphone gives no output at all. Its capsule is good. What is the most likely fault?', choices: [
        'The bias resistor feeding its internal JFET is missing or open',
        'The phantom power is set to 48 V instead of 12 V',
        'Its magnet has lost its strength',
        'The coupling capacitor is too large',
      ], answer: 0, explain: 'An electret capsule contains a JFET buffer that has to be powered through a resistor from a supply. Without that bias it gives nothing. Electrets have no magnet (that is the dynamic type), and a larger coupling capacitor only extends the bass.' },
      { type: 'multi', q: 'Which statements about microphones are true? (Select all.)', choices: [
        'A dynamic microphone works like a loudspeaker in reverse',
        'A condenser microphone needs a power supply for its electronics',
        'A microphone rated −40 dBV/Pa gives 10 mV at 94 dB SPL',
        'A MEMS microphone cannot have a digital output',
        'A cardioid microphone picks up equally from all directions',
      ], answer: [0, 1, 2], explain: 'Dynamic microphones are coil-and-magnet generators; condensers need phantom power or a bias supply; $10^{-40/20} = 0.01$ V/Pa, and 94 dB SPL is 1 Pa. Many MEMS microphones *do* have a digital output, and a cardioid favors the front — it is the omnidirectional type that hears all around.' },
      { type: 'numeric', q: 'A single-supply non-inverting preamplifier has $R_f$ = 47 kΩ and $R_g$ = 1 kΩ (with a large capacitor in series with $R_g$). What is its mid-band gain in decibels?', answer: 33.62, unit: 'dB', tolerance: 0.01, calc: '20*log(1+47e3/1e3)', explain: '$A_v = 1 + 47/1 = 48$, and $20\\log 48 = 33.6$ dB. At DC the capacitor is open, so the gain there is 1 and the output stays at mid-supply.' },
      { type: 'numeric', q: 'A speaker of sensitivity 87 dB/W/m is driven with 25 W. What SPL reaches a listener 4 m away, in free field?', answer: 88.94, unit: 'dB', tolerance: 0.01, calc: '87+10*log(25)-20*log(4)', explain: '$87 + 10\\log 25 - 20\\log 4 = 87 + 13.98 - 12.04 = 88.9$ dB SPL.' },
      { type: 'numeric', q: 'A first-order crossover for an 8 Ω woofer is to cross over at 2 kHz. What series inductance is needed?', answer: 0.6366, unit: 'mH', tolerance: 0.02, calc: [{ expr: '8/(2*pi*2e3)', unit: 'H' }], explain: '$L = R/(2\\pi f_c) = 8/(2\\pi \\times 2000) = 0.637$ mH. At 2 kHz its reactance equals 8 Ω and the woofer is 3 dB down.' },
      { type: 'tf', q: 'Bridging two amplifiers across one speaker (BTL) doubles the voltage swing and so gives four times the power from the same supply.', answer: true, explain: 'Power goes with the square of voltage: twice the swing across the same resistance gives $2^2 = 4$ times the power.' },
      { type: 'mcq', q: 'A home studio hums only when the mixer is connected to the powered speakers by shielded cable; each unit is silent alone. What is the safe fix?', choices: [
        'Use balanced connections or an audio isolation transformer in the signal lead',
        'Break the ground pin off one unit’s power plug',
        'Turn up the speakers and turn down the mixer',
        'Use a longer shielded cable',
      ], answer: 0, explain: 'The cable has closed a ground loop through the two safety grounds. Balanced lines reject the hum, and an isolation transformer breaks the loop in the signal path. Removing a safety ground is dangerous, and a longer cable makes a bigger loop.' },
      { type: 'gen', exercise: 'spl-distance-power' },
    ],
  });
})();
