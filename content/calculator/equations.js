/* Calculator Skills — Lesson: Solving equations (calc-equations): simul( ), quad( ) and solve( ) on the
 * engineering calculator; with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-circuits';
  const LESSON = 'calc-equations';
  const eng = (v, unit, d) => U.fmt(v, unit, { notation: 'engineering', digits: d || 3 });

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Solving equations',
    summary: 'Let the calculator do the algebra: simul( ) for the simultaneous equations of mesh and node analysis, quad( ) for quadratics, and solve( ) for any equation with one unknown.',
    level: 'intermediate',
    minutes: 20,
    objectives: [
      'Write mesh or node equations in the form a·x + b·y = c and solve them with simul( )',
      'Solve a quadratic with quad( ) and choose the root that makes sense',
      'Use solve( ) with a starting guess for an equation that cannot be rearranged',
      'Read all the roots from the line under the result, and use them by name',
    ],
    exercises: ['calc-mesh-two-loop', 'calc-node-three', 'calc-quadratic-load'],
    tags: ['simultaneous equations', 'mesh analysis', 'nodal analysis', 'quadratic', 'solve', 'roots'],
    blocks: [
      { type: 'text', md:
        'Mesh and node analysis end in a set of equations with as many unknowns as there are loops or nodes. Solving them by hand is slow and is where sign errors creep in. The calculator has three functions for this. They have no key of their own: open the **Menu**, choose *Functions*, and press the one you want under *Equations and statistics*. On a keyboard, just type the name.\n\n' +
        '## Simultaneous equations: simul( )\n\n' +
        'First write every equation in the same order, unknowns on the left and the number on the right:\n\n' +
        '$a_1 x + b_1 y = c_1$\n\n$a_2 x + b_2 y = c_2$\n\n' +
        'Then give `simul(` the six numbers row by row, with commas between them. A missing term is a 0.' },
      { type: 'keys',
        title: 'Two equations: $2x + 3y = 12$ and $x - y = 1$',
        caption: 'The result line shows x. The small line under it lists every unknown: x = 3 and y = 2.',
        calc: [{ eqn: [[2, 3, 12], [1, -1, 1]], label: 'simul(a1, b1, c1, a2, b2, c2)' }] },
      { type: 'text', md:
        'The roots are also stored in variables called `x` and `y` (and `z`, `t` for more unknowns), so you can carry on with them: `x × 4.7k` uses the first root at full precision. The [[key:x]] key is on the keypad, with y above it.' },
      { type: 'keys',
        title: 'Two mesh currents',
        caption: 'Two loops share a 2.2 kΩ resistor: $(1\\,\\text{k} + 2.2\\,\\text{k})I_1 - 2.2\\,\\text{k}\\,I_2 = 12$ and $-2.2\\,\\text{k}\\,I_1 + (2.2\\,\\text{k} + 4.7\\,\\text{k})I_2 = 0$. Coefficients go in with their prefixes, and the currents come out in amperes.',
        calc: [{ eqn: [[3200, -2200, 12], [-2200, 6900, 0]], label: 'x is $I_1$, y is $I_2$' }] },
      { type: 'text', md:
        'For three unknowns give twelve numbers (three rows of four), and for four unknowns twenty. If the calculator answers *These equations have no single solution*, two of your equations say the same thing: look for a loop or node you wrote twice.\n\n' +
        '## Quadratics: quad( )\n\n' +
        '`quad(a, b, c)` solves $ax^2 + bx + c = 0$. Both roots are listed under the result and stored as `x1` and `x2`. A circuit problem usually has one root that makes physical sense, and it is your job to choose it. If the roots are complex, they are shown with j.' },
      { type: 'keys',
        title: 'A quadratic: $x^2 - 5x + 6 = 0$',
        calc: [{ poly: [1, -5, 6], label: 'quad(a, b, c)' }] },
      { type: 'text', md:
        '`cubic(a, b, c, d)` does the same for $ax^3 + bx^2 + cx + d = 0$ and gives three roots.\n\n' +
        '## Any equation with one unknown: solve( )\n\n' +
        'Some equations cannot be rearranged, or you would rather not. `solve(expression, x, guess)` finds the value of x near your guess that makes the expression **zero**. So move everything to one side first.\n\n' +
        'Example: when does a capacitor charging toward 12 V with τ = 1 ms reach 8 V? The equation is $12(1 - e^{-t/1\\text{m}}) = 8$, so the expression is the left side minus 8.' },
      { type: 'keys',
        title: 'Solving the charging equation for time',
        caption: 'x stands for the time, and 1 ms is a sensible first guess. The answer is 1.0986 ms.',
        unit: 's',
        calc: [{ run: 'solve(12×(1−e^(−x÷1m))−8, x, 1m)' }] },
      { type: 'callout', kind: 'note', title: 'A guess matters', md:
        'solve( ) searches outward from the guess. An equation with several solutions gives the one nearest to it, and a guess far from any solution may find none. Use a rough estimate of the answer you expect.' },
      { type: 'keypoints', items: [
        'Open Menu, then Functions, for `simul(`, `quad(`, `cubic(` and `solve(`.',
        '`simul( )` takes the equations row by row, each as its coefficients followed by the right-hand side.',
        'All roots are listed on the line under the result and stored in x, y, z, t (or x1, x2, x3).',
        '`solve(expression, x, guess)` finds where the expression is zero, starting from the guess.',
      ] },
    ],
    quiz: [
      { type: 'numeric',
        q: 'Use simul( ) to solve $3x + 2y = 16$ and $x - y = 2$. What is y?',
        answer: 2, tolerance: 0.005, calc: [{ eqn: [[3, 2, 16], [1, -1, 2]], find: 'y' }],
        explain: 'simul(3, 2, 16, 1, −1, 2) gives x = 4, and the line under the result shows y = 2.' },
      { type: 'mcq',
        q: 'The equations are $4x - y = 7$ and $2x + 3y = 21$. Which entry is right?',
        choices: ['simul(4, −1, 7, 2, 3, 21)', 'simul(4, 2, −1, 3, 7, 21)', 'simul(4, −1, 2, 3, 7, 21)', 'simul(7, 4, −1, 21, 2, 3)'],
        answer: 0,
        explain: 'Row by row: the coefficients of the first equation and its right-hand side, then the same for the second.' },
      { type: 'numeric',
        q: 'Use quad( ) to solve $2x^2 - 7x + 3 = 0$. What is the smaller root?',
        answer: 0.5, tolerance: 0.005, calc: [{ poly: [2, -7, 3], root: 2 }],
        explain: 'quad(2, −7, 3) gives x1 = 3 and x2 = 0.5.' },
      { type: 'mcq',
        q: 'What does `solve(x² − 2, x, 1)` find?',
        choices: ['The x near 1 where x² − 2 is zero: 1.414', 'The value of x² − 2 at x = 1', 'Both square roots of 2', 'The slope of x² − 2 at x = 1'],
        answer: 0,
        explain: 'solve( ) looks for a zero of the expression, starting from the guess. The other root, −1.414, needs a negative guess.' },
    ],
  });

  /* ---------- practice ---------- */
  EL.exercise({
    id: 'calc-mesh-two-loop',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Two mesh currents on the calculator',
    description: 'Write the two loop equations and solve them with simul( ).',
    difficulty: 3,
    generate(rng) {
      const V = rng.pick([6, 9, 12, 15, 24]);
      const R1 = rng.pick([1, 1.5, 2.2, 3.3, 4.7]) * 1e3, R2 = rng.pick([1, 2.2, 3.3, 4.7, 6.8]) * 1e3, R3 = rng.pick([1, 2.2, 4.7, 10]) * 1e3;
      const a1 = R1 + R2, b1 = -R2, a2 = -R2, b2 = R2 + R3;
      const det = a1 * b2 - b1 * a2;
      const I1 = (V * b2) / det, I2 = (-a2 * V) / det;
      const want = rng.pick(['x', 'y']);
      return {
        type: 'numeric',
        q: 'A ' + V + ' V source drives two loops. Loop 1 has R1 = ' + eng(R1, 'Ω') + ' and shares R2 = ' + eng(R2, 'Ω') + ' with loop 2, which also has R3 = ' + eng(R3, 'Ω') + '. With both mesh currents clockwise, use the calculator to find ' + (want === 'x' ? '$I_1$' : '$I_2$') + '.',
        answer: want === 'x' ? I1 : I2, unit: 'A',
        calc: [{ eqn: [[a1, b1, V], [a2, b2, 0]], find: want, label: 'x is $I_1$, y is $I_2$' }],
        hint: 'Loop 1: $(R_1 + R_2) I_1 - R_2 I_2 = V$. Loop 2: $-R_2 I_1 + (R_2 + R_3) I_2 = 0$.',
        solution: [
          'Loop 1: ' + eng(a1, 'Ω') + ' · $I_1$ − ' + eng(R2, 'Ω') + ' · $I_2$ = ' + V + '. Loop 2: −' + eng(R2, 'Ω') + ' · $I_1$ + ' + eng(b2, 'Ω') + ' · $I_2$ = 0.',
          'Enter the six numbers in simul( ), from Menu ▸ Functions.',
          '$I_1$ = ' + eng(I1, 'A', 4) + ' and $I_2$ = ' + eng(I2, 'A', 4) + ', so the answer is **' + eng(want === 'x' ? I1 : I2, 'A', 4) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'calc-node-three',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Three unknowns on the calculator',
    description: 'Three equations in three unknowns with simul( ): twelve numbers, row by row.',
    difficulty: 3,
    generate(rng) {
      const sol = [rng.int(1, 9), rng.int(1, 9), rng.int(1, 9)];
      let rows;
      do {
        rows = [0, 1, 2].map(() => [rng.int(1, 6), rng.int(-4, 6), rng.int(-4, 6)]);
      } while (Math.abs(rows[0][0] * (rows[1][1] * rows[2][2] - rows[1][2] * rows[2][1]) - rows[0][1] * (rows[1][0] * rows[2][2] - rows[1][2] * rows[2][0]) + rows[0][2] * (rows[1][0] * rows[2][1] - rows[1][1] * rows[2][0])) < 2);
      const eqn = rows.map((r) => r.concat([r[0] * sol[0] + r[1] * sol[1] + r[2] * sol[2]]));
      const k = rng.int(0, 2), name = 'xyz'[k];
      const term = (c, v, first) => (c === 0 ? '' : (c < 0 ? ' - ' : first ? '' : ' + ') + (Math.abs(c) === 1 ? '' : Math.abs(c)) + v);
      const tex = (r) => '$' + (term(r[0], 'x', true) + term(r[1], 'y', false) + term(r[2], 'z', false)).trim() + ' = ' + r[3] + '$';
      return {
        type: 'numeric',
        q: 'Three node voltages satisfy ' + eqn.map(tex).join(', ') + '. Use the calculator to find ' + name + '.',
        answer: sol[k], unit: 'V', tolerance: 0.005,
        calc: [{ eqn, find: name, label: 'Twelve numbers, row by row' }],
        hint: 'Give simul( ) each row as its three coefficients and then the right-hand side. A term that is missing is a 0.',
        solution: ['Enter the rows in simul( ), from Menu ▸ Functions.', 'The line under the result lists x = ' + sol[0] + ', y = ' + sol[1] + ', z = ' + sol[2] + '.', name + ' = **' + sol[k] + ' V**.'],
      };
    },
  });

  EL.exercise({
    id: 'calc-quadratic-load',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Load resistance from a power equation',
    description: 'A power requirement leads to a quadratic in the load resistance: solve it with quad( ).',
    difficulty: 3,
    generate(rng) {
      const Rs = rng.pick([10, 22, 47, 50, 100]);
      const V = rng.pick([5, 9, 12, 24]);
      const RL = Rs * rng.pick([2, 3, 4, 5]);
      const P = Number(((V * V * RL) / Math.pow(RL + Rs, 2)).toPrecision(4));
      // P (R + Rs)^2 = V^2 R  ->  P R^2 + (2 P Rs - V^2) R + P Rs^2 = 0
      const a = P, b = Number((2 * P * Rs - V * V).toPrecision(8)), c = Number((P * Rs * Rs).toPrecision(8));
      const D = Math.sqrt(b * b - 4 * a * c);
      const big = (-b + D) / (2 * a);
      return {
        type: 'numeric',
        q: 'A ' + V + ' V source with ' + Rs + ' Ω of internal resistance must deliver ' + eng(P, 'W', 4) + ' to a load. The load power is $P = \\frac{V^2 R}{(R + R_S)^2}$. Use the calculator to find the larger of the two load resistances that work.',
        answer: big, unit: 'Ω', tolerance: 0.02,
        calc: [{ poly: [a, b, c], root: 1, label: '$P R^2 + (2 P R_S - V^2) R + P R_S^2 = 0$' }],
        hint: 'Multiply out to get a quadratic in R: $P R^2 + (2 P R_S - V^2) R + P R_S^2 = 0$, then use quad( ).',
        solution: [
          'Rearranged: $P R^2 + (2 P R_S - V^2) R + P R_S^2 = 0$, with a = ' + a + ', b = ' + b + ', c = ' + c + '.',
          'quad(a, b, c) lists both roots under the result. Both deliver the same power; the larger one wastes less in the source.',
          '$R$ = **' + eng(big, 'Ω', 4) + '**.',
        ],
      };
    },
  });
})();
