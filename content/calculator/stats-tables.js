/* Calculator Skills — Lesson: Statistics, sums and calculus (calc-stats-tables): avg, sd, a best-fit line,
 * sigma, integ and deriv on the engineering calculator; with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-circuits';
  const LESSON = 'calc-stats-tables';
  const eng = (v, unit, d) => U.fmt(v, unit, { notation: 'engineering', digits: d || 3 });
  /** Numbers as they are typed in the entry line: 9.8, 10.1 (no powers of ten needed here). */
  const list = (a) => a.map((x) => String(x)).join(', ');
  const F = EL.calcFigs;

  /* The five readings on a number line with their mean and one standard deviation each way. */
  function spreadSvg() {
    const b = F.start(680, 226, 'Five readings on a number line: 9.8, 9.9, 10.0, 10.1 and 10.3 kilohms. Their mean is 10.02 kilohms and a band of one standard deviation, 192 ohms, on each side of it runs from 9.828 to 10.212 kilohms and holds three of the five readings');
    const C = b.C;
    const X = (v) => 56 + (v - 9.6) * (560 / 0.9);
    const y = 146, m = 10.02, sd = 0.19235384;
    b.box(X(m - sd), y - 50, X(m + sd) - X(m - sd), 50, { r: 0, c: C.accent, fill: C.accent, op: 0.12, w: 1.2 });
    b.line(42, y, 632, y, { c: C.ink, w: 1.6 });
    for (let k = 0; k <= 9; k++) {
      const v = 9.6 + k * 0.1;
      b.line(X(v), y, X(v), y + 6, { c: C.ink, w: 1.4 });
      b.text(X(v), y + 24, v.toFixed(1), { sz: 12.5, c: C.muted });
    }
    b.text(X(10.5) + 22, y + 24, 'kΩ', { a: 'l', sz: 12.5, c: C.muted });
    b.line(X(m), y - 78, X(m), y, { c: C.accent, w: 2.2 });
    b.text(X(m), y - 86, 'mean: 10.02 kΩ', { sz: 14, b: 1, c: C.accent });
    b.arrow(X(m) - 5, y - 36, X(m - sd) + 2, y - 36, { c: C.accent, w: 1.6, head: 7 });
    b.arrow(X(m) + 5, y - 36, X(m + sd) - 2, y - 36, { c: C.accent, w: 1.6, head: 7 });
    b.text((X(m) + X(m - sd)) / 2, y - 58, 'one sd: 192 Ω', { sz: 12.5, b: 1, c: C.accent });
    b.text((X(m) + X(m + sd)) / 2, y - 58, 'one sd: 192 Ω', { sz: 12.5, b: 1, c: C.accent });
    [9.8, 10.1, 10.3, 9.9, 10.0].forEach((v) => b.dot(X(v), y, { c: C.analog, r: 6.5 }));
    b.text(X(9.8), y + 46, 'lowest', { sz: 12.5, b: 1, c: C.analog });
    b.text(X(10.3), y + 46, 'highest', { sz: 12.5, b: 1, c: C.analog });
    b.text(X(10.05), y + 68, '3 of the 5 readings are within one sd of the mean', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* The four V–I readings and their best-fit line; its slope is the conductance. */
  function fitSvg() {
    const b = F.start(620, 366, 'Current against voltage for four readings: 0.21 milliamps at 1 volt, 0.43 at 2 volts, 0.62 at 3 volts and 0.85 at 4 volts. The best-fit line passes through zero with a slope of 0.211 milliamps per volt, so the resistance is 4.739 kilohms. The points lie within 0.013 milliamps of the line, two above and two below');
    const C = b.C;
    const P = b.plot({ x: 70, y: 34, w: 500, h: 270, x0: 0, x1: 5, y0: 0, y1: 1.1 });
    const pts = [[1, 0.21], [2, 0.43], [3, 0.62], [4, 0.85]];
    // least squares, as slope( ) and icept( ) do it
    const n = pts.length, sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0);
    const sxy = pts.reduce((a, p) => a + p[0] * p[1], 0), sxx = pts.reduce((a, p) => a + p[0] * p[0], 0);
    const k = (n * sxy - sx * sy) / (n * sxx - sx * sx), c0 = (sy - k * sx) / n;
    const fit = (x) => c0 + k * x;
    P.xticks([0, 1, 2, 3, 4, 5], (v) => v + ' V');
    P.yticks([0, 0.2, 0.4, 0.6, 0.8, 1], (v) => v + ' mA');
    P.axes();
    b.text(P.X(0) - 6, 22, 'current', { a: 'l', sz: 12.5, b: 1 });
    b.text(P.X(2.5), 348, 'voltage across the resistor', { sz: 12.5, b: 1 });
    b.wire([[P.X(1.7), P.Y(fit(1.7))], [P.X(3.7), P.Y(fit(1.7))], [P.X(3.7), P.Y(fit(3.7))]], { c: C.muted, w: 1.6, dash: '5 4' });
    b.text(P.X(2.7), P.Y(fit(1.7)) + 17, '2 V', { sz: 12.5, b: 1, c: C.muted });
    b.text(P.X(3.7) + 8, P.Y((fit(1.7) + fit(3.7)) / 2) + 4, '0.422 mA', { a: 'l', sz: 12.5, b: 1, c: C.muted });
    P.curve(fit, 0, 5, { c: C.accent, w: 2.4, n: 2 });
    pts.forEach((p) => {
      const d = p[1] - fit(p[0]);
      b.dot(P.X(p[0]), P.Y(p[1]), { c: C.analog, r: 5 });
      const t = (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(3);
      if (d >= 0) b.text(P.X(p[0]) - 9, P.Y(p[1]) - 8, t, { a: 'r', sz: 12.5, c: C.analog });
      else b.text(P.X(p[0]) + 9, P.Y(p[1]) + 17, t, { a: 'l', sz: 12.5, c: C.analog });
    });
    b.text(P.X(0.15), P.Y(1.0), 'slope = 0.422 mA ÷ 2 V = 211 µS', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(P.X(0.15), P.Y(1.0) + 20, 'R = 1 ÷ slope = 4.739 kΩ', { a: 'l', sz: 13.5, b: 1 });
    b.text(P.X(5) - 6, P.Y(0.05), 'beside each point: its distance from the line, in mA', { a: 'r', sz: 12.5, c: C.analog });
    return b.svg();
  }

  /* sigma( ) as a running total: each term 1/(2x + 1) stacked on the sum so far. */
  function sigmaSvg() {
    const b = F.start(680, 330, 'A step chart of the sum of 1, one third, one fifth, one seventh and one ninth. Each bar starts where the one before ended, and the running total goes 1, 1.333, 1.533, 1.676 and 1.787');
    const C = b.C;
    const Y = (v) => 270 - v * 118;
    const x0 = 64;
    [0, 0.5, 1, 1.5].forEach((v) => {
      b.line(x0, Y(v), 640, Y(v), { c: v ? C.grid : C.ink, w: v ? 1 : 1.6 });
      b.line(x0 - 5, Y(v), x0, Y(v), { c: C.ink, w: 1.4 });
      b.text(x0 - 9, Y(v) + 4, String(v), { a: 'r', sz: 12, c: C.muted });
    });
    b.line(x0, Y(0), x0, Y(1.95), { c: C.ink, w: 1.6 });
    b.text(x0 - 6, 24, 'running total', { a: 'l', sz: 12.5, b: 1 });
    const ord = ['1st', '3rd', '5th', '7th', '9th'];
    let sum = 0;
    for (let x = 0; x <= 4; x++) {
      const term = 1 / (2 * x + 1);
      const bx = 104 + x * 104;
      b.box(bx, Y(sum + term), 50, Y(sum) - Y(sum + term), { r: 0, c: C.accent, fill: C.accent, op: 0.22, w: 1.8 });
      if (x) b.line(bx - 54, Y(sum), bx, Y(sum), { c: C.muted, w: 1.2, dash: '4 3' });
      if (x) b.text(bx + 25, Y(sum) + 17, '+ 1/' + (2 * x + 1), { sz: 13, b: 1, c: C.accent });
      else b.text(bx + 25, Y(0.5) + 5, '1', { sz: 14, b: 1, c: C.accent });
      sum += term;
      b.text(bx + 25, Y(sum) - 8, x === 4 ? 'sum: ' + sum.toFixed(4) : sum.toFixed(3).replace(/\.000$/, ''), { sz: x === 4 ? 14 : 12.5, b: 1 });
      b.text(bx + 25, Y(0) + 20, 'x = ' + x, { sz: 12.5, mono: true, raw: true });
      b.text(bx + 25, Y(0) + 39, ord[x] + ' harmonic', { sz: 12, c: C.muted });
    }
    return b.svg();
  }

  /* The decaying current: the area under it is the charge, the slope of the tangent is how fast it falls. */
  function areaSlopeSvg() {
    const b = F.start(660, 362, 'A current that starts at 2 milliamps and decays with a time constant of 10 milliseconds. The area under the curve from 0 to 10 milliseconds is shaded: 12.64 microcoulombs. A straight line touches the curve at 5 milliseconds, where the current is 1.213 milliamps; its slope is minus 0.1213 amperes per second');
    const C = b.C;
    const P = b.plot({ x: 70, y: 34, w: 540, h: 270, x0: 0, x1: 30, y0: 0, y1: 2.2 });
    const i = (t) => 2 * Math.exp(-t / 10);
    P.xticks([0, 5, 10, 15, 20, 25, 30], (v) => v + ' ms');
    P.yticks([0, 0.5, 1, 1.5, 2], (v) => v + ' mA');
    P.axes();
    b.text(P.X(0) - 6, 22, 'current', { a: 'l', sz: 12.5, b: 1 });
    b.text(P.X(15), 346, 'time', { sz: 12.5, b: 1 });
    const area = [[P.X(0), P.Y(0)]];
    for (let k = 0; k <= 60; k++) area.push([P.X(k / 6), P.Y(i(k / 6))]);
    area.push([P.X(10), P.Y(0)]);
    b.poly(area, { fill: C.accent, op: 0.2 });
    b.line(P.X(10), P.Y(0), P.X(10), P.Y(i(10)), { c: C.accent, w: 1.4, dash: '4 3' });
    P.curve(i, 0, 30, { c: C.accent, w: 2.6 });
    const sl = -i(5) / 10; // mA per ms
    P.path([[0, i(5) - sl * 5], [15, i(5) + sl * 10]], { c: C.analog, w: 2 });
    b.dot(P.X(5), P.Y(i(5)), { c: C.analog, r: 5 });
    b.text(P.X(4.6), P.Y(0.5), 'area: the charge,', { sz: 13, b: 1, c: C.accent });
    b.text(P.X(4.6), P.Y(0.5) + 18, '12.64 µC', { sz: 14, b: 1, c: C.accent });
    b.line(P.X(5) + 8, P.Y(i(5)) - 7, P.X(10.6), P.Y(1.66) + 4, { c: C.analog, w: 1.2 });
    b.text(P.X(11), P.Y(1.66), 'slope at 5 ms: −0.1213 A/s', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text(P.X(11), P.Y(1.66) + 18, 'the current is falling by 0.1213 mA every ms', { a: 'l', sz: 12.5, c: C.analog });
    b.text(P.X(18), P.Y(0.66), 'i = 2 mA × e^{−t ÷ 10 ms}', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    return b.svg();
  }

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Statistics, sums and calculus',
    summary: 'Measurements come in batches and curves: find the average and spread of a set of readings, the straight line through a set of points, the sum of a series, the area under a curve and its slope.',
    level: 'intermediate',
    minutes: 20,
    objectives: [
      'Find the mean and standard deviation of a set of readings',
      'Fit a straight line to measured points and read a resistance from its slope',
      'Add up a series with sigma( )',
      'Find the area under a curve with integ( ) and a slope with deriv( )',
    ],
    exercises: ['calc-stats-batch', 'calc-regression-resistance', 'calc-rc-curve'],
    tags: ['statistics', 'mean', 'average', 'standard deviation', 'regression', 'slope', 'sum', 'integral', 'derivative'],
    blocks: [
      { type: 'text', md:
        'All the functions in this lesson are in the **Menu** under *Functions*. Each takes its values inside parentheses, separated by commas, and you can type their names on a keyboard.\n\n' +
        '## A batch of readings\n\n' +
        'Five resistors from one reel measure 9.8, 10.1, 10.3, 9.9 and 10.0 kΩ. `avg( )` gives their mean and `sd( )` the standard deviation, which says how far a typical part is from the mean. ' +
        '`sd( )` treats the readings as a sample of a larger batch; `psd( )` is for when you have measured every part there is. `min( )` and `max( )` give the extremes.' },
      { type: 'keys',
        title: 'Mean and spread of five resistors',
        caption: 'The readings go in with their prefix, so the answers come out in ohms.',
        unit: 'Ω',
        calc: [{ run: 'avg(9.8k, 10.1k, 10.3k, 9.9k, 10k)', label: 'Mean', unit: 'Ω' }, { run: 'sd(9.8k, 10.1k, 10.3k, 9.9k, 10k)', label: 'Standard deviation' }] },
      { type: 'figure', svg: spreadSvg(),
        caption: 'The five readings on a number line. The mean, 10.02 kΩ, is their balance point. The standard deviation, 192 Ω, is a typical distance of a reading from the mean: three of the five lie closer than that, two lie farther out.' },
      { type: 'text', md:
        '## The best straight line\n\n' +
        'Measure the current through a resistor at several voltages and the points should lie on a line whose slope is 1/R. Real readings scatter, and the fairest value comes from the line that fits them all best. ' +
        '`slope( )` takes the points as pairs, x1, y1, x2, y2 and so on, and gives the slope of that line; `icept( )` gives the value where it crosses x = 0.\n\n' +
        'With voltage as x and current as y, the slope is in amperes per volt, so the resistance is its reciprocal.' },
      { type: 'keys',
        title: 'Resistance from four V–I readings',
        caption: 'Points (1 V, 0.21 mA), (2 V, 0.43 mA), (3 V, 0.62 mA), (4 V, 0.85 mA). The slope is the conductance; x⁻¹ turns it into ohms.',
        unit: 'Ω',
        calc: [{ run: 'slope(1, 0.21m, 2, 0.43m, 3, 0.62m, 4, 0.85m)', label: 'Slope in A/V', unit: 'S' }, { expr: 'Ans^-1', label: 'Resistance' }] },
      { type: 'figure', svg: fitSvg(),
        caption: 'The four readings and the line that `slope( )` fits to them. No reading is exactly on the line: two are a little above it and two a little below, and the line balances them. Its slope, 0.422 mA for every 2 V, is the conductance; the reciprocal is the resistance.' },
      { type: 'text', md:
        '## Sums\n\n' +
        '`sigma(expression, x, from, to)` adds up the expression for every whole number x from the first value to the last. It is the Σ of the textbooks. Use it for a ladder of parts or the terms of a series.\n\n' +
        'Textbooks often call the counter k or n. On this calculator use x, or any name that is not a prefix letter: `2k` would be read as 2 kilo, which is 2000.' },
      { type: 'keys',
        title: 'The first five odd harmonics of a square wave',
        caption: 'A square wave contains odd harmonics with amplitudes 1, 1/3, 1/5 and so on. Their sum, with x counting from 0 to 4:',
        calc: [{ run: 'sigma(1÷(2x+1), x, 0, 4)' }] },
      { type: 'figure', svg: sigmaSvg(),
        caption: '`sigma( )` adds one term for each whole value of x. Each term here is smaller than the one before, so the running total climbs in shorter and shorter steps to 1.7873.' },
      { type: 'text', md:
        '## Area and slope\n\n' +
        '`integ(expression, x, from, to)` is the area under a curve between two values of x, and `deriv(expression, x, at)` is the slope of the curve at one point. Charge is the area under a current curve; current is the slope of a charge curve.\n\n' +
        'A capacitor discharging through a resistor carries $i = 2\\,\\text{mA} \\cdot e^{-t/10\\text{ms}}$. The charge that flows in the first 10 ms is the area under that curve.' },
      { type: 'keys',
        title: 'Charge from a decaying current, and how fast the current is falling',
        caption: 'x stands for time. The area comes out in coulombs; the slope at 5 ms in amperes per second.',
        calc: [{ run: 'integ(2m×e^(−x÷10m), x, 0, 10m)', label: 'Charge in the first 10 ms', unit: 'C' }, { run: 'deriv(2m×e^(−x÷10m), x, 5m)', label: 'Slope of the current at 5 ms' }] },
      { type: 'figure', svg: areaSlopeSvg(),
        caption: 'Both results on the current curve. The shaded area from 0 to 10 ms is the charge that has flowed, 12.64 µC. The straight line touches the curve at 5 ms, and its slope, −0.1213 A/s, says how fast the current is falling at that moment.' },
      { type: 'callout', kind: 'tip', title: 'Keep the angle button in mind', md:
        'Inside `integ( )` and `deriv( )`, sin and cos still follow the DEG / RAD button. Calculus with $\\sin(\\omega t)$ needs **RAD**.' },
      { type: 'keypoints', items: [
        '`avg( )` and `sd( )` give the mean and standard deviation of a list of readings; `min( )` and `max( )` the extremes.',
        '`slope( )` and `icept( )` fit a straight line to points entered as x, y pairs.',
        '`sigma(expression, x, from, to)` adds a series; x counts in whole steps.',
        '`integ( )` is the area under a curve and `deriv( )` its slope at a point.',
      ] },
    ],
    quiz: [
      { type: 'numeric',
        q: 'Use the calculator: five capacitors measure 98, 101, 103, 99 and 104 nF. What is their mean, in nF?',
        answer: 101, unit: 'nF', tolerance: 0.005, calc: [{ run: 'avg(98n, 101n, 103n, 99n, 104n)' }],
        explain: 'avg(98n, 101n, 103n, 99n, 104n) = 101 n.' },
      { type: 'numeric',
        q: 'For the same five capacitors (98, 101, 103, 99 and 104 nF), what is the sample standard deviation, in nF?',
        answer: 2.55, unit: 'nF', tolerance: 0.01, calc: [{ run: 'sd(98n, 101n, 103n, 99n, 104n)' }],
        explain: 'sd( ) gives 2.55 n: a typical part is about 2.5 nF from the mean.' },
      { type: 'mcq',
        q: 'Readings of current (y) against voltage (x) for a resistor give slope( ) = 0.5 m. What is the resistance?',
        choices: ['2 kΩ', '0.5 mΩ', '500 Ω', '5 kΩ'],
        answer: 0,
        explain: 'The slope of I against V is the conductance, 0.5 mS. The resistance is its reciprocal: 1 ÷ 0.5 m = 2 kΩ.' },
      { type: 'numeric',
        q: 'Use sigma( ) to add the whole numbers from 1 to 100.',
        answer: 5050, tolerance: 0.001, calc: [{ run: 'sigma(x, x, 1, 100)' }],
        explain: 'sigma(x, x, 1, 100) = 5050.' },
      { type: 'mcq',
        q: 'What does `integ(i, x, 0, 10m)` give when i is a current in amperes and x is time in seconds?',
        choices: ['The charge that flowed in the first 10 ms, in coulombs', 'The average current', 'The current at 10 ms', 'The rate of change of the current'],
        answer: 0,
        explain: 'The area under a current–time curve is charge: amperes times seconds are coulombs.' },
    ],
  });

  /* ---------- practice ---------- */
  EL.exercise({
    id: 'calc-stats-batch',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Mean and standard deviation of a batch',
    description: 'Five measured resistors: their mean, or how much they spread.',
    difficulty: 2,
    generate(rng) {
      const nom = rng.pick([1, 2.2, 4.7, 10, 22, 47]);
      const vals = [0, 1, 2, 3, 4].map(() => Number((nom * (1 + rng.int(-40, 40) / 1000)).toPrecision(4)));
      const mean = vals.reduce((s, v) => s + v, 0) / 5;
      const sd = Math.sqrt(vals.reduce((s, v) => s + (v - mean) * (v - mean), 0) / 4);
      const wantSd = rng.bool(0.5);
      const args = vals.map((v) => v + 'k').join(', ');
      return {
        type: 'numeric',
        q: 'Five resistors from one batch measure ' + list(vals) + ' kΩ. Use the calculator to find ' + (wantSd ? 'their sample standard deviation' : 'their mean') + '.',
        answer: (wantSd ? sd : mean) * 1e3, unit: 'Ω', tolerance: 0.01,
        calc: [{ run: (wantSd ? 'sd(' : 'avg(') + args + ')' }],
        hint: (wantSd ? 'sd( )' : 'avg( )') + ' is in the Menu under Functions. Enter each reading with its k.',
        solution: ['Open Menu ▸ Functions and press ' + (wantSd ? 'sd(' : 'avg(') + '.', 'Enter the five readings with commas between them, each followed by SHIFT k.', (wantSd ? 'Standard deviation' : 'Mean') + ' = **' + eng((wantSd ? sd : mean) * 1e3, 'Ω', 4) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'calc-regression-resistance',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Resistance from a V–I line',
    description: 'Fit a straight line to four voltage and current readings and read the resistance from its slope.',
    difficulty: 3,
    generate(rng) {
      const R = rng.pick([470, 1e3, 2.2e3, 4.7e3, 10e3]);
      const vs = [1, 2, 3, 4].map((v) => v * rng.pick([1, 2]));
      vs.sort((a, b) => a - b);
      const vv = [vs[0], vs[0] + 1, vs[0] + 2, vs[0] + 3];
      const im = vv.map((v) => Number((((v / R) * 1e3) * (1 + rng.int(-25, 25) / 1000)).toPrecision(3)));
      const n = 4, sx = vv.reduce((s, x) => s + x, 0), sy = im.reduce((s, y) => s + y * 1e-3, 0);
      const sxx = vv.reduce((s, x) => s + x * x, 0), sxy = vv.reduce((s, x, k) => s + x * im[k] * 1e-3, 0);
      const m = (n * sxy - sx * sy) / (n * sxx - sx * sx);
      const args = vv.map((v, k) => v + ', ' + im[k] + 'm').join(', ');
      return {
        type: 'numeric',
        q: 'A resistor is measured at four voltages: ' + vv.map((v, k) => v + ' V gives ' + im[k] + ' mA').join('; ') + '. Use slope( ) on the calculator to find the best value of its resistance.',
        answer: 1 / m, unit: 'Ω', tolerance: 0.01,
        calc: [{ run: 'slope(' + args + ')', label: 'Slope of I against V', unit: 'S' }, { expr: 'Ans^-1', label: 'Resistance' }],
        hint: 'Enter the points as pairs: voltage, current, voltage, current. The slope is in amperes per volt, so take its reciprocal.',
        solution: ['slope( ) with voltage as x and current as y gives the conductance: ' + eng(m, 'S', 4) + '.', 'Press [[key:x⁻¹]] and [[key:=]]: the calculator puts Ans in front.', '$R$ = **' + eng(1 / m, 'Ω', 4) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'calc-rc-curve',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Charge under a decaying current',
    description: 'The charge delivered by a current that decays exponentially, with integ( ).',
    difficulty: 3,
    generate(rng) {
      const I0 = rng.pick([1, 2, 5, 10]);
      const tau = rng.pick([1, 2, 5, 10]);
      const T = tau * rng.pick([1, 2, 3]);
      const Q = I0 * 1e-3 * tau * 1e-3 * (1 - Math.exp(-T / tau));
      return {
        type: 'numeric',
        q: 'A discharge current follows $i = ' + I0 + '\\,\\text{mA} \\cdot e^{-t/' + tau + '\\,\\text{ms}}$. Use integ( ) on the calculator to find the charge that flows in the first ' + T + ' ms.',
        answer: Q, unit: 'C', tolerance: 0.01,
        calc: [{ run: 'integ(' + I0 + 'm×e^(−x÷' + tau + 'm), x, 0, ' + T + 'm)' }],
        hint: 'Charge is the area under the current curve: integ(expression, x, 0, ' + T + 'm), with x standing for time.',
        solution: ['$Q = \\int_0^{T} i\\,dt$.', 'Enter integ(' + I0 + 'm × e^(−x ÷ ' + tau + 'm), x, 0, ' + T + 'm).', '$Q$ = **' + eng(Q, 'C', 4) + '**.'],
      };
    },
  });
})();
