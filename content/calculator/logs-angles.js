/* Calculator Skills — Lesson: Logs, exponentials and angles (calc-logs-angles): decibels, RC charging,
 * degrees and radians, phase angles and polar form on the engineering calculator; with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-circuits';
  const LESSON = 'calc-logs-angles';
  const X = EL.calc.expr;
  const eng = (v, unit, d) => U.fmt(v, unit, { notation: 'engineering', digits: d || 3 });
  const F = EL.calcFigs;

  /* Voltage ratio and decibels on one scale: equal steps in dB are equal factors. */
  function dbScaleSvg() {
    const b = F.start(720, 232, 'A scale with voltage ratios from 0.1 to 100 on top and decibels from minus 20 to plus 40 underneath. Ratio 1 is 0 decibels, every factor of 10 adds 20 decibels and every factor of 2 adds 6. Marked: ratio 0.708 is minus 3 decibels and ratio 40 is 32.04 decibels');
    const C = b.C;
    const X = (db) => 60 + (db + 20) * 10;
    const dB = (r) => (20 * Math.log(r)) / Math.LN10;
    const y = 118;
    b.box(X(-20), y - 9, X(0) - X(-20), 18, { r: 0, c: 'none', fill: C.bad, op: 0.12, w: 0 });
    b.box(X(0), y - 9, X(40) - X(0), 18, { r: 0, c: 'none', fill: C.good, op: 0.12, w: 0 });
    b.line(X(-20) - 10, y, X(40) + 10, y, { c: C.ink, w: 1.8 });
    b.text(X(-20), 30, 'voltage ratio V_{out} / V_{in}', { a: 'l', sz: 13, b: 1 });
    [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].forEach((r) => {
      b.line(X(dB(r)), y - 9, X(dB(r)), y, { c: C.ink, w: 1.6 });
      b.text(X(dB(r)), y - 15, String(r), { sz: 12.5, b: r === 1 });
    });
    for (let d = -20; d <= 40; d += 5) {
      const big = d % 10 === 0;
      b.line(X(d), y, X(d), y + (big ? 9 : 5), { c: big ? C.ink : C.muted, w: big ? 1.6 : 1.2 });
      if (big) b.text(X(d), y + 26, (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d), { sz: 12.5, c: C.muted, b: d === 0 });
    }
    b.text(X(40) + 20, y + 26, 'dB', { a: 'l', sz: 12.5, c: C.muted });
    // the lesson's two values
    b.line(X(-3), 66, X(-3), y + 9, { c: C.analog, w: 2 });
    b.text(X(-3), 58, '0.708 is −3 dB', { sz: 13, b: 1, c: C.analog });
    const g = dB(2 / 0.05);
    b.line(X(g), 66, X(g), y + 9, { c: C.accent, w: 2 });
    b.text(X(g), 58, '2 V ÷ 50 mV = 40 is 32.04 dB', { sz: 13, b: 1, c: C.accent });
    b.brace(X(0), X(20), y + 42, { label: 'every × 10 adds 20 dB', sz: 12.5, lc: C.ink });
    b.brace(X(20), X(dB(20)), y + 42, { label: '× 2: +6 dB', sz: 12.5, lc: C.ink });
    b.text(X(-10), y + 96, 'ratio below 1: a loss, negative dB', { sz: 12.5, c: C.bad });
    b.text(X(20), y + 96, 'ratio above 1: a gain, positive dB', { sz: 12.5, c: C.good });
    return b.svg();
  }

  /* The charging curve of the two examples: 12 V, τ = 10 ms. */
  function rcChargeSvg() {
    const b = F.start(700, 352, 'Capacitor voltage against time for a 12 volt supply and a time constant of 10 milliseconds. The curve rises quickly at first and levels off at 12 volts. It passes 4.722 volts at 5 milliseconds, 63.2 percent at one time constant, 8 volts at 10.99 milliseconds, and 99.3 percent at five time constants');
    const C = b.C;
    const P = b.plot({ x: 66, y: 34, w: 600, h: 252, x0: 0, x1: 50, y0: 0, y1: 13 });
    const v = (t) => 12 * (1 - Math.exp(-t / 10));
    P.xticks([0, 10, 20, 30, 40, 50], (t) => t + ' ms');
    P.yticks([0, 2, 4, 6, 8, 10, 12], (u) => u + ' V');
    P.axes();
    b.line(P.X(0), P.Y(12), P.X(50), P.Y(12), { c: C.muted, w: 1.4, dash: '6 4' });
    b.text(P.X(50), P.Y(12) - 7, 'supply: 12 V', { a: 'r', sz: 12.5, c: C.muted });
    b.text(P.X(0) - 4, 22, 'capacitor voltage', { a: 'l', sz: 12.5, b: 1 });
    b.text(P.X(25), 338, 'time since the supply was connected (τ = RC = 10 ms)', { sz: 12.5, b: 1 });
    // the ln example: 8 V
    const t8 = -10 * Math.log(1 - 8 / 12);
    b.line(P.X(0), P.Y(8), P.X(t8), P.Y(8), { c: C.analog, w: 1.6, dash: '5 4' });
    // the e^x example: 5 ms
    b.line(P.X(5), P.Y(0), P.X(5), P.Y(v(5)), { c: C.accent, w: 1.6, dash: '5 4' });
    P.curve(v, 0, 50, { c: C.ink, w: 2.4 });
    for (let k = 1; k <= 5; k++) {
      b.dot(P.X(10 * k), P.Y(v(10 * k)), { c: C.muted, r: 3.6 });
      const t = k + 'τ: ' + (100 * (1 - Math.exp(-k))).toFixed(1) + ' %';
      if (k < 5) b.text(P.X(10 * k) + 8, P.Y(v(10 * k)) + 18, t, { a: 'l', sz: 12.5, c: C.muted });
      else b.text(P.X(50) - 4, P.Y(v(50)) + 38, t, { a: 'r', sz: 12.5, c: C.muted });
    }
    b.dot(P.X(5), P.Y(v(5)), { c: C.accent, r: 5 });
    b.text(P.X(5) + 11, P.Y(v(5)) + 15, '4.722 V after 5 ms', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.dot(P.X(t8), P.Y(8), { c: C.analog, r: 5 });
    b.text(P.X(t8) - 9, P.Y(8) - 9, '8 V after 10.99 ms', { a: 'r', sz: 13, b: 1, c: C.analog });
    return b.svg();
  }

  /* sin(30) with the angle in degrees and in radians, on the unit circle and on a scale of both units. */
  function degRadSvg() {
    const b = F.start(720, 300, 'A unit circle with two points. The point 30 degrees around is at height 0.5. The point 30 radians around, which is 4.77 turns, is at height minus 0.988. Beside it a scale shows degrees against radians: 30 degrees is 0.524 radians, 180 degrees is 3.142 and 360 degrees is 6.283');
    const C = b.C;
    b.panel(8, 8, 292, 284, 'sin(30) on the unit circle');
    const cx = 150, cy = 158, r = 92;
    b.line(cx - r - 16, cy, cx + r + 16, cy, { c: C.muted, w: 1.2 });
    b.line(cx, cy - r - 14, cx, cy + r + 14, { c: C.muted, w: 1.2 });
    b.circle(cx, cy, r, { c: C.ink, w: 1.8 });
    b.text(cx - 7, cy - r - 4, '1', { a: 'r', sz: 12, c: C.muted });
    b.text(cx - 7, cy + r + 14, '−1', { a: 'r', sz: 12, c: C.muted });
    // 30 radians: a spiral of 4.77 turns, then the point
    const sp = [];
    for (let k = 0; k <= 400; k++) {
      const a = (30 * k) / 400;
      const rr = 8 + (24 * k) / 400;
      sp.push([cx + rr * Math.cos(a), cy - rr * Math.sin(a)]);
    }
    b.wire(sp, { c: C.analog, w: 1.3 });
    const d2 = (30 * 180) / Math.PI;
    const p2 = b.pt(cx, cy, r, d2);
    b.line(sp[400][0], sp[400][1], p2[0], p2[1], { c: C.analog, w: 1.3 });
    b.line(p2[0], cy, p2[0], p2[1], { c: C.analog, w: 3 });
    b.dot(p2[0], p2[1], { c: C.analog, r: 4.5 });
    b.text(p2[0] + 9, cy + 52, '−0.988', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    // 30 degrees
    const p1 = b.pt(cx, cy, r, 30);
    b.line(cx, cy, p1[0], p1[1], { c: C.accent, w: 2 });
    b.ang(cx, cy, 44, 0, 30, { c: C.accent });
    const pl = b.pt(cx, cy, 61, 15);
    b.text(pl[0], pl[1] + 4, '30°', { sz: 13, b: 1, c: C.accent });
    b.line(p1[0], cy, p1[0], p1[1], { c: C.accent, w: 3 });
    b.dot(p1[0], p1[1], { c: C.accent, r: 4.5 });
    b.text(p1[0] + 19, cy - 18, '0.5', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(22, 282, '30 rad winds 4.77 times around', { a: 'l', sz: 12.5, c: C.analog });

    b.panel(310, 8, 402, 284, 'Degrees against radians');
    const X = (d) => 340 + (d * 340) / 360;
    const y = 112;
    b.line(X(0), y, X(360), y, { c: C.ink, w: 1.8 });
    b.text(X(0) - 8, 62, 'degrees', { a: 'l', sz: 12.5, c: C.muted });
    b.text(X(0) - 8, 176, 'radians: 2π for one full turn', { a: 'l', sz: 12.5, c: C.muted });
    [[0, '0', ''], [30, '0.524', 'π/6'], [90, '1.571', 'π/2'], [180, '3.142', 'π'], [270, '4.712', '3π/2'], [360, '6.283', '2π']].forEach((t) => {
      const hot = t[0] === 30;
      b.line(X(t[0]), y - 8, X(t[0]), y + 8, { c: hot ? C.accent : C.ink, w: hot ? 2.2 : 1.6 });
      b.text(X(t[0]), y - 15, t[0] + '°', { sz: 12.5, b: 1, c: hot ? C.accent : C.ink });
      b.text(X(t[0]), y + 25, t[1], { sz: 12.5, b: hot, c: hot ? C.accent : C.ink });
      if (t[2]) b.text(X(t[0]), y + 43, t[2], { sz: 12, c: C.muted });
    });
    b.text(326, 214, 'DEG: sin(30) is the sine of 30°: 0.5', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(326, 244, 'RAD: sin(30) is the sine of 30 rad = 1718.9°,', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(326, 263, '4 full turns and 278.9° more: −0.988', { a: 'l', sz: 13, b: 1, c: C.analog });
    return b.svg();
  }

  /* The RL example: the circuit and its impedance triangle. */
  function rlTriangleSvg() {
    const b = F.start(700, 262, 'A 1 kilohm resistor in series with a 100 millihenry inductor at 1 kilohertz, and its impedance triangle: 1 kilohm along the bottom, the reactance of 628.3 ohms standing upright, an impedance of 1.181 kilohms as the long side, and an angle of 32.14 degrees between resistance and impedance');
    const C = b.C;
    b.panel(8, 8, 240, 246, 'Series RL at 1 kHz');
    const xS = 52, xL = 204, yT = 76, yB = 214;
    b.wire([[xS, 131], [xS, yT], [84, yT]]);
    b.res(84, yT, 172, yT, { len: 50, w: 2.4 });
    b.wire([[172, yT], [xL, yT]]);
    b.coil(xL, yT, xL, yB, { c: C.analog, len: 60 });
    b.wire([[xL, yB], [xS, yB], [xS, 159]]);
    b.acsrc(xS, 145);
    b.text(xS + 21, 150, '1 kHz', { a: 'l', sz: 13, c: C.muted });
    b.text(128, yT - 17, 'R = 1 kΩ', { sz: 13.5, b: 1 });
    b.text(xL - 17, 141, 'L', { a: 'r', sz: 14.5, b: 1, c: C.analog });
    b.text(xL - 17, 159, '100 mH', { a: 'r', sz: 12.5, c: C.muted });

    b.panel(258, 8, 434, 246, 'The impedance triangle');
    b.text(272, 54, 'θ = tan^{−1}(X_L / R)', { a: 'l', sz: 13, c: C.muted });
    const ox = 300, oy = 212, sc = 0.26, R = 1000, XL = 2 * Math.PI * 1e3 * 0.1;
    const tx = ox + R * sc, ty = oy - XL * sc;
    b.poly([[ox, oy], [tx, oy], [tx, ty]], { fill: C.accent, op: 0.07 });
    b.wire([[tx - 12, oy], [tx - 12, oy - 12], [tx, oy - 12]], { c: C.muted, w: 1.4 });
    b.line(ox, oy, tx, oy, { c: C.ink, w: 2.6 });
    b.line(tx, oy, tx, ty, { c: C.analog, w: 2.6 });
    b.arrow(ox, oy, tx, ty, { c: C.accent, w: 2.6, head: 10 });
    b.ang(ox, oy, 62, 0, (Math.atan2(XL, R) * 180) / Math.PI, { c: C.accent });
    b.text(ox + 70, oy - 10, 'θ = 32.14°', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text((ox + tx) / 2, oy + 24, 'R = 1 kΩ', { sz: 13.5, b: 1 });
    b.text(tx + 12, (oy + ty) / 2 - 4, 'X_L = 2πfL', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text(tx + 12, (oy + ty) / 2 + 16, '= 628.3 Ω', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text((ox + tx) / 2 - 12, (oy + ty) / 2 - 14, 'Z = 1.181 kΩ', { a: 'r', sz: 13.5, b: 1, c: C.accent });
    return b.svg();
  }

  /* Polar to rectangular and back, as arrows on the complex plane. */
  function polarRectSvg() {
    const b = F.start(720, 284, 'Two arrows on the complex plane. An arrow of length 10 at 30 degrees has a real part of 8.660 and an imaginary part of 5. An arrow to the point 3 plus j 4 has a length of 5 and an angle of 53.13 degrees');
    const C = b.C;
    const plane = (ox, oy, sc, xmax, ymax, xt, yt) => {
      b.arrow(ox - 10, oy, ox + xmax * sc, oy, { c: C.muted, w: 1.4, head: 7 });
      b.arrow(ox, oy + 10, ox, oy - ymax * sc, { c: C.muted, w: 1.4, head: 7 });
      xt.forEach((v) => { b.line(ox + v * sc, oy, ox + v * sc, oy + 5, { c: C.muted, w: 1.4 }); b.text(ox + v * sc, oy + 20, String(v), { sz: 12, c: C.muted }); });
      yt.forEach((v) => { b.line(ox - 5, oy - v * sc, ox, oy - v * sc, { c: C.muted, w: 1.4 }); b.text(ox - 9, oy - v * sc + 4, 'j' + v, { a: 'r', sz: 12, c: C.muted }); });
      b.text(ox + xmax * sc, oy - 9, 'real', { a: 'r', sz: 12, c: C.muted });
      b.text(ox + 8, oy - ymax * sc + 8, 'imaginary', { a: 'l', sz: 12, c: C.muted });
    };
    b.panel(8, 8, 380, 268, '10∠30 as two parts: 8.660 + j5');
    let ox = 58, oy = 232, sc = 27;
    plane(ox, oy, sc, 11.6, 6.4, [5, 10], [5]);
    let tx = ox + 10 * Math.cos(Math.PI / 6) * sc, ty = oy - 5 * sc;
    b.line(ox, oy, tx, oy, { c: C.ink, w: 3 });
    b.line(tx, oy, tx, ty, { c: C.analog, w: 3 });
    b.arrow(ox, oy, tx, ty, { c: C.accent, w: 2.6, head: 10 });
    b.ang(ox, oy, 50, 0, 30, { c: C.accent });
    b.text(ox + 58, oy - 9, '30°', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text((ox + tx) / 2 - 8, (oy + ty) / 2 - 12, 'length 10', { a: 'r', sz: 13.5, b: 1, c: C.accent });
    b.text((ox + tx) / 2 + 26, oy + 38, '10 cos 30° = 8.660', { sz: 13, b: 1 });
    b.text(tx - 10, oy - 42, '10 sin 30° = 5', { a: 'r', sz: 13, b: 1, c: C.analog });

    b.panel(398, 8, 314, 268, '3 + j4 as length and angle: 5∠53.13');
    ox = 450; sc = 34;
    plane(ox, oy, sc, 6.6, 5.1, [3], [4]);
    tx = ox + 3 * sc; ty = oy - 4 * sc;
    b.line(ox, oy, tx, oy, { c: C.ink, w: 3 });
    b.line(tx, oy, tx, ty, { c: C.analog, w: 3 });
    b.arrow(ox, oy, tx, ty, { c: C.accent, w: 2.6, head: 10 });
    b.ang(ox, oy, 40, 0, 53.13, { c: C.accent });
    b.text(ox + 40, oy - 34, '53.13°', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text((ox + tx) / 2 - 12, (oy + ty) / 2 - 8, 'length 5', { a: 'r', sz: 13.5, b: 1, c: C.accent });
    b.text((ox + tx) / 2, oy + 38, 'real part 3', { sz: 13, b: 1 });
    b.text(tx + 10, (oy + ty) / 2 + 4, 'j part 4', { a: 'l', sz: 13, b: 1, c: C.analog });
    return b.svg();
  }

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Logs, exponentials and angles',
    summary: 'The keys behind decibels, charging curves and phase angles: log and 10ˣ, the dB key, ln and eˣ, the DEG / RAD button, inverse tangent, and polar entry with ∠.',
    level: 'intermediate',
    minutes: 20,
    objectives: [
      'Turn a voltage or power ratio into decibels and back',
      'Evaluate an RC charging curve with eˣ and solve it for time with ln',
      'Choose degrees or radians and know which a formula needs',
      'Find a phase angle with tan⁻¹ and convert between polar and rectangular form',
    ],
    exercises: ['calc-decibels', 'calc-rc-exponential', 'calc-phase-angle'],
    tags: ['logarithm', 'decibel', 'dB', 'exponential', 'ln', 'degrees', 'radians', 'phase angle', 'polar'],
    blocks: [
      { type: 'text', md:
        '## Decibels\n\n' +
        'A voltage gain in decibels is $20 \\log_{10}(V_{out}/V_{in})$; a power gain is $10 \\log_{10}(P_{out}/P_{in})$. [[key:log]] is the base-ten logarithm and opens a parenthesis for the ratio.' },
      { type: 'keys',
        title: 'Voltage gain in dB: $20 \\log(V_{out} / V_{in})$',
        caption: 'An amplifier turns 50 mV into 2 V.',
        calc: [{ expr: '20*log(2/50e-3)', label: 'Gain in dB', eng: false }] },
      { type: 'text', md:
        'Because this comes up so often, the calculator has a [[key:dB]] key that does the 20 log for a voltage ratio, and [[keys:SHIFT undB]] to go back from decibels to the ratio. ' +
        'For power ratios use `dbp( )` and `undbp( )`, and for power in dBm `dbm( )`, from the *Functions* tab in the Menu.' },
      { type: 'keys',
        title: 'The dB key, there and back',
        caption: 'The same gain with one key, and the ratio that −3 dB stands for.',
        calc: [{ run: 'db(2÷50m)', label: 'Ratio to decibels' }, { run: 'undb(−3)', label: '−3 dB as a voltage ratio' }] },
      { type: 'figure', svg: dbScaleSvg(),
        caption: 'Ratio and decibels on one scale. Equal steps in decibels are equal factors in voltage: every × 10 adds 20 dB and every × 2 adds about 6 dB. A ratio below 1 is a loss and comes out negative.' },
      { type: 'text', md:
        '## Exponentials: charging and discharging\n\n' +
        'A capacitor charging through a resistor follows $v = V(1 - e^{-t/\\tau})$ with $\\tau = RC$. [[keys:SHIFT eˣ]] enters `e^(`, and everything up to the closing parenthesis is the exponent.' },
      { type: 'keys',
        title: 'Capacitor voltage after 5 ms',
        caption: '12 V supply, 10 kΩ and 1 µF, so τ = 10 ms. The exponent is −t/τ, with its own parentheses around R × C.',
        unit: 'V',
        calc: '12*(1-exp(-(5e-3)/(10e3*1e-6)))' },
      { type: 'text', md:
        'To find the **time** for a given voltage, turn the formula around: $t = -\\tau \\ln(1 - v/V)$. [[key:ln]] is the [[natural logarithm]], the opposite of eˣ.' },
      { type: 'keys',
        title: 'Time to reach 8 V of 12 V with τ = 10 ms',
        unit: 's',
        calc: '-(10e-3)*ln(1-8/12)' },
      { type: 'figure', svg: rcChargeSvg(),
        caption: 'The charging curve of the two examples. eˣ answers "what voltage at this time?": 4.722 V after 5 ms. ln answers "at what time this voltage?": 8 V after 10.99 ms. In every time constant the capacitor closes 63.2 % of the gap that is left, so after 5τ it is within 1 % of the supply.' },
      { type: 'text', md:
        '## Degrees or radians\n\n' +
        'The first button on the screen reads **DEG** or **RAD** and decides what sin, cos, tan and their inverses mean. Press it to change. ' +
        'Use degrees for phase angles and phasors. Use [[radian]]s when the angle is $\\omega t$ in $\\sin(\\omega t)$, because $\\omega = 2\\pi f$ is in radians per second.\n\n' +
        'A quick check when a trig result looks wrong: `sin(30)` is 0.5 in degrees and −0.988 in radians.' },
      { type: 'figure', svg: degRadSvg(),
        caption: 'The same entry, `sin(30)`, with the button on DEG and on RAD. In degrees it is the height of the point 30° around the circle, 0.5. In radians the angle is 30 rad, nearly five times around, and the point ends up close to the bottom, at −0.988.' },
      { type: 'keys',
        title: 'Phase angle of an RL circuit: $\\theta = \\tan^{-1}(X_L / R)$',
        caption: '1 kΩ in series with 100 mH at 1 kHz. Reactance first, then the angle, in degrees.',
        calc: [{ expr: '2*pi*1e3*100e-3', label: '$X_L = 2\\pi f L$', unit: 'Ω' }, { expr: 'atan(Ans/1e3)', label: 'The angle in degrees', eng: false }] },
      { type: 'figure', svg: rlTriangleSvg(),
        caption: 'The two results of the example as a triangle. The reactance stands at a right angle to the resistance, the long side is the impedance, and tan⁻¹ turns the ratio of the two short sides into the angle between resistance and impedance.' },
      { type: 'text', md:
        '## Polar and rectangular\n\n' +
        'A phasor is a length and an angle. [[keys:SHIFT ∠]] (above the j key) enters one in polar form: `10∠30` is 10 at 30°. The result shows its two parts, and the small line under it shows the polar form again.\n\n' +
        'Going the other way, [[key:|x|]] gives the length of a complex value and [[keys:SHIFT arg]] its angle.' },
      { type: 'keys',
        title: 'Polar to rectangular, and back',
        caption: 'j is the calculator’s name for the imaginary unit; the next lesson is about it.',
        calc: [{ run: '10∠30', label: '10 at 30° as two parts' }, { run: 'abs(3+4j)', label: 'Length of 3 + j4' }, { run: 'arg(3+4j)', label: 'Its angle in degrees' }] },
      { type: 'figure', svg: polarRectSvg(),
        caption: 'Polar and rectangular form describe the same arrow. ∠ takes a length and an angle and gives the two parts; |x| and arg take the two parts and give the length and the angle back.' },
      { type: 'keypoints', items: [
        '[[key:dB]] is 20 log of a voltage ratio; [[keys:SHIFT undB]] goes back. Power ratios use 10 log.',
        '[[keys:SHIFT eˣ]] and [[key:ln]] undo each other: use eˣ for the voltage at a time, ln for the time to a voltage.',
        'DEG for phase angles, RAD when the angle is ωt. The button on the screen shows which is on.',
        '`r∠θ` enters a polar value; [[key:|x|]] and [[keys:SHIFT arg]] read the length and the angle.',
      ] },
    ],
    quiz: [
      { type: 'numeric',
        q: 'Use the calculator: an amplifier has a voltage gain of 150. What is that in decibels?',
        answer: 43.52, unit: 'dB', tolerance: 0.005, calc: [{ expr: '20*log(150)', eng: false }],
        explain: '20 × log(150) = 43.52 dB. The dB key gives the same: db(150).' },
      { type: 'numeric',
        q: 'A filter output is 6 dB down. What voltage ratio is −6 dB?',
        answer: 0.5012, tolerance: 0.005, calc: [{ run: 'undb(−6)' }],
        explain: 'undb(−6) = 10^(−6/20) = 0.501: very nearly half.' },
      { type: 'numeric',
        q: 'A 10 µF capacitor charges from 9 V through 47 kΩ. Use the calculator to find its voltage after 0.5 s.',
        answer: 5.894, unit: 'V', tolerance: 0.005, calc: '9*(1-exp(-0.5/(47e3*10e-6)))',
        explain: 'τ = 0.47 s, so v = 9 × (1 − e^(−0.5/0.47)) = 5.894 V.' },
      { type: 'mcq',
        q: 'You key `sin(30)` and the result is −0.988. What has happened?',
        choices: ['The calculator is in radians: the screen button reads RAD', 'The calculator is in degrees', '30 needs a prefix', 'sin needs SHIFT first'],
        answer: 0,
        explain: 'sin(30°) is 0.5. −0.988 is the sine of 30 radians. Press the RAD button so that it reads DEG.' },
      { type: 'numeric',
        q: 'A coil has 470 Ω of resistance and 680 Ω of reactance. Use the calculator to find its phase angle in degrees.',
        answer: 55.35, unit: '°', tolerance: 0.005, calc: [{ expr: 'atan(680/470)', eng: false }],
        explain: 'θ = tan⁻¹(680 ÷ 470) = 55.35°, with the calculator in DEG.' },
    ],
  });

  /* ---------- practice ---------- */
  EL.exercise({
    id: 'calc-decibels',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Decibels with log and 10ˣ',
    description: 'A voltage or power ratio into decibels, or decibels back into a ratio.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['v', 'p', 'back']);
      if (kind === 'back') {
        const dB = rng.pick([-20, -12, -6, -3, 3, 6, 10, 14, 26, 34]);
        return {
          type: 'numeric',
          q: 'A stage has a voltage gain of ' + dB + ' dB. Use the calculator to find the voltage ratio.',
          answer: Math.pow(10, dB / 20), tolerance: 0.01,
          calc: [{ expr: X`pow10(${dB}/20)`, eng: false }],
          hint: 'Ratio = $10^{dB/20}$: SHIFT 10ˣ, then the decibels divided by 20.',
          solution: ['$\\frac{V_{out}}{V_{in}} = 10^{dB/20}$.', 'Key [[keys:SHIFT 10ˣ]], the decibels ÷ 20, then ) and =. SHIFT undB does it in one key.', 'Ratio = **' + U.sig(Math.pow(10, dB / 20), 4) + '**.'],
        };
      }
      const a = rng.pick([0.02, 0.05, 0.1, 0.25, 0.5, 2, 5, 20, 50, 200]);
      const k = kind === 'v' ? 20 : 10;
      return {
        type: 'numeric',
        q: 'A stage has a ' + (kind === 'v' ? 'voltage' : 'power') + ' ratio (output ÷ input) of ' + a + '. Use the calculator to find the gain in decibels.',
        answer: k * Math.log10(a), unit: 'dB', tolerance: 0.01,
        calc: [{ expr: X`${k}*log(${a})`, eng: false }],
        hint: (kind === 'v' ? 'Voltage: $20 \\log$' : 'Power: $10 \\log$') + ' of the ratio. A ratio below 1 gives a negative answer, a loss.',
        solution: ['Gain = $' + k + ' \\log_{10}(\\text{ratio})$.', 'Key [[keys:' + k + ' × log ' + a + ' ) =]].', 'Gain = **' + U.sig(k * Math.log10(a), 4) + ' dB**.'],
      };
    },
  });

  EL.exercise({
    id: 'calc-rc-exponential',
    subcategory: SUB,
    lesson: LESSON,
    title: 'RC charging with eˣ and ln',
    description: 'The capacitor voltage at a time, or the time to reach a voltage.',
    difficulty: 3,
    generate(rng) {
      const V = rng.pick([5, 9, 12, 24]);
      const R = rng.pick([1e3, 2.2e3, 4.7e3, 10e3, 22e3, 47e3, 100e3]);
      const C = rng.pick([100e-9, 470e-9, 1e-6, 4.7e-6, 10e-6, 47e-6]);
      const tau = R * C;
      if (rng.bool(0.5)) {
        const t = Number((tau * rng.pick([0.3, 0.5, 0.8, 1, 1.5, 2])).toPrecision(2));
        const v = V * (1 - Math.exp(-t / tau));
        return {
          type: 'numeric',
          q: 'A ' + eng(C, 'F') + ' capacitor charges from ' + V + ' V through ' + eng(R, 'Ω') + '. Use the calculator to find its voltage after ' + eng(t, 's') + '.',
          answer: v, unit: 'V',
          calc: X`${V}*(1-exp(-(${t})/(${R}*${C})))`,
          hint: '$v = V(1 - e^{-t/RC})$. Put R × C in parentheses inside the exponent.',
          solution: ['$\\tau = RC$ = ' + eng(tau, 's') + '.', '$v = V(1 - e^{-t/\\tau})$, keyed with [[keys:SHIFT eˣ]] for the exponential.', '$v$ = **' + U.sig(v, 4) + ' V**.'],
        };
      }
      const frac = rng.pick([0.25, 0.4, 0.5, 0.6, 0.75, 0.9]);
      const v = Number((V * frac).toPrecision(3));
      const t = -tau * Math.log(1 - v / V);
      return {
        type: 'numeric',
        q: 'A ' + eng(C, 'F') + ' capacitor charges from ' + V + ' V through ' + eng(R, 'Ω') + '. Use the calculator to find how long it takes to reach ' + v + ' V.',
        answer: t, unit: 's',
        calc: X`-(${R}*${C})*ln(1-${v}/${V})`,
        hint: '$t = -RC \\ln(1 - v/V)$. The log of a number below 1 is negative, and the minus sign in front makes the time positive.',
        solution: ['$\\tau = RC$ = ' + eng(tau, 's') + '.', 'Turn the charging formula around: $t = -\\tau \\ln(1 - v/V)$.', '$t$ = **' + eng(t, 's', 4) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'calc-phase-angle',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Phase angles and the angle unit',
    description: 'The phase angle of a series RL or RC circuit with tan⁻¹, in degrees.',
    difficulty: 2,
    generate(rng) {
      const R = rng.resistor(100, 10e3, 'E12');
      const Xr = rng.resistor(100, 10e3, 'E12');
      const cap = rng.bool(0.5);
      const th = (Math.atan(Xr / R) * 180) / Math.PI;
      return {
        type: 'numeric',
        q: 'A series circuit has R = ' + eng(R, 'Ω') + ' and ' + (cap ? 'capacitive' : 'inductive') + ' reactance X = ' + eng(Xr, 'Ω') + '. Use the calculator to find the size of the phase angle between voltage and current, in degrees.',
        answer: th, unit: '°', tolerance: 0.01,
        calc: [{ expr: X`atan(${Xr}/${R})`, eng: false }],
        hint: '$\\theta = \\tan^{-1}(X / R)$. The screen button must read DEG.',
        solution: ['$\\theta = \\tan^{-1}\\!\\left(\\frac{X}{R}\\right)$.', 'Key [[keys:SHIFT tan⁻¹]], X ÷ R, then ) and =, with DEG on the screen.', '$\\theta$ = **' + U.sig(th, 4) + '°**. The current ' + (cap ? 'leads' : 'lags') + ' the voltage by this angle.'],
      };
    },
  });
})();
