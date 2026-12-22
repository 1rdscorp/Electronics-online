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
      { type: 'text', md:
        '## Sums\n\n' +
        '`sigma(expression, x, from, to)` adds up the expression for every whole number x from the first value to the last. It is the Σ of the textbooks. Use it for a ladder of parts or the terms of a series.\n\n' +
        'Textbooks often call the counter k or n. On this calculator use x, or any name that is not a prefix letter: `2k` would be read as 2 kilo, which is 2000.' },
      { type: 'keys',
        title: 'The first five odd harmonics of a square wave',
        caption: 'A square wave contains odd harmonics with amplitudes 1, 1/3, 1/5 and so on. Their sum, with x counting from 0 to 4:',
        calc: [{ run: 'sigma(1÷(2x+1), x, 0, 4)' }] },
      { type: 'text', md:
        '## Area and slope\n\n' +
        '`integ(expression, x, from, to)` is the area under a curve between two values of x, and `deriv(expression, x, at)` is the slope of the curve at one point. Charge is the area under a current curve; current is the slope of a charge curve.\n\n' +
        'A capacitor discharging through a resistor carries $i = 2\\,\\text{mA} \\cdot e^{-t/10\\text{ms}}$. The charge that flows in the first 10 ms is the area under that curve.' },
      { type: 'keys',
        title: 'Charge from a decaying current, and how fast the current is falling',
        caption: 'x stands for time. The area comes out in coulombs; the slope at 5 ms in amperes per second.',
        calc: [{ run: 'integ(2m×e^(−x÷10m), x, 0, 10m)', label: 'Charge in the first 10 ms', unit: 'C' }, { run: 'deriv(2m×e^(−x÷10m), x, 5m)', label: 'Slope of the current at 5 ms' }] },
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
