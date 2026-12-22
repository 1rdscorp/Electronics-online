/* Calculator Skills — Lesson: Solving equations (calc-equations): simul( ), quad( ) and solve( ) on the
 * engineering calculator; with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-circuits';
  const LESSON = 'calc-equations';
  const eng = (v, unit, d) => U.fmt(v, unit, { notation: 'engineering', digits: d || 3 });
  const F = EL.calcFigs;

  /* The two equations of the first example as lines: the solution is where they cross. */
  function linesSvg() {
    const b = F.start(580, 356, 'A graph of two straight lines. The line 2 x plus 3 y equals 12 falls from left to right and the line x minus y equals 1 rises. They cross at the point x equals 3, y equals 2');
    const C = b.C;
    const P = b.plot({ x: 56, y: 30, w: 480, h: 280, x0: -1, x1: 7, y0: -2, y1: 5 });
    P.xticks([-1, 1, 2, 3, 4, 5, 6, 7], (v) => String(v).replace('-', '−'), { zero: true, labelY: P.Y(0) });
    P.yticks([-2, -1, 1, 2, 3, 4, 5], (v) => (v === 4 || v === -1 ? '' : String(v).replace('-', '−')), { zeroX: true, labelX: P.X(0) });
    P.axes({ zero: true, zeroX: true });
    b.text(P.X(7) + 14, P.Y(0) + 5, 'x', { sz: 14, b: 1, it: 1 });
    b.text(P.X(0), P.Y(5) - 10, 'y', { sz: 14, b: 1, it: 1 });
    b.line(P.X(3), P.Y(0), P.X(3), P.Y(2), { c: C.muted, w: 1.4, dash: '4 4' });
    b.line(P.X(0), P.Y(2), P.X(3), P.Y(2), { c: C.muted, w: 1.4, dash: '4 4' });
    P.curve((x) => (12 - 2 * x) / 3, -1, 7, { c: C.accent, w: 2.6, n: 2 });
    P.curve((x) => x - 1, -1, 6, { c: C.analog, w: 2.6, n: 2 });
    b.text(P.X(0.25), P.Y(4.45), '2x + 3y = 12', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(P.X(5.25), P.Y(4.6), 'x − y = 1', { a: 'r', sz: 14, b: 1, c: C.analog });
    b.dot(P.X(3), P.Y(2), { c: C.ink, r: 5.5 });
    b.text(P.X(3.55), P.Y(2) + 5, 'x = 3, y = 2', { a: 'l', sz: 14, b: 1 });
    return b.svg();
  }

  /* The two-loop circuit of the mesh example, and where the six numbers for simul( ) come from. */
  function meshSvg() {
    const b = F.start(720, 292, 'A 12 volt source drives two loops. Loop 1 contains 1 kilohm and 2.2 kilohms; loop 2 contains the same 2.2 kilohms and 4.7 kilohms. The equations have coefficients 3200 and minus 2200 with 12 on the right for loop 1, and minus 2200 and 6900 with 0 on the right for loop 2');
    const C = b.C;
    b.panel(8, 8, 412, 276, 'Two loops that share the 2.2 kΩ resistor');
    const xS = 70, xM = 232, xR = 392, yT = 78, yB = 232;
    b.wire([[xS, 133], [xS, yT], [106, yT]]);
    b.res(106, yT, 196, yT, { len: 50, c: C.accent, w: 2.4 });
    b.wire([[196, yT], [268, yT]]);
    b.res(268, yT, 358, yT, { len: 50, c: C.analog, w: 2.4 });
    b.wire([[358, yT], [xR, yT], [xR, yB], [xS, yB], [xS, 177]]);
    b.bat(xS, 133, xS, 177);
    b.res(xM, yT, xM, yB, { len: 56, c: C.field, w: 2.4 });
    b.dot(xM, yT);
    b.dot(xM, yB);
    b.text(xS - 22, 160, '12 V', { a: 'r', b: 1, sz: 14 });
    b.text(151, yT - 17, '1 kΩ', { sz: 13.5, b: 1, c: C.accent });
    b.text(313, yT - 17, '4.7 kΩ', { sz: 13.5, b: 1, c: C.analog });
    b.text(xM + 16, 122, '2.2 kΩ', { a: 'l', sz: 13.5, b: 1, c: C.field });
    b.loop(151, 166, 28, { c: C.accent });
    b.text(151, 171, 'I_1', { sz: 15, b: 1, c: C.accent });
    b.loop(322, 166, 28, { c: C.analog });
    b.text(322, 171, 'I_2', { sz: 15, b: 1, c: C.analog });
    b.text(214, 262, 'Loop 1 sees 1 k + 2.2 k, loop 2 sees 2.2 k + 4.7 k', { sz: 12.5, c: C.muted });

    b.panel(430, 8, 282, 276, 'The six numbers for simul( )');
    const cx = [526, 598, 670];
    b.text(cx[0], 62, 'I_1 (x)', { sz: 13, b: 1, c: C.accent });
    b.text(cx[1], 62, 'I_2 (y)', { sz: 13, b: 1, c: C.analog });
    b.text(cx[2], 62, '=', { sz: 13, b: 1 });
    b.line(634, 46, 634, 138, { c: C.line, w: 1.4 });
    b.line(444, 72, 698, 72, { c: C.line, w: 1.4 });
    const cell = (k, y, t, c) => b.text(cx[k], y, t, { sz: 14.5, mono: true, b: 1, c, raw: true });
    b.text(444, 98, 'loop 1', { a: 'l', sz: 12.5, c: C.muted });
    cell(0, 98, '3200', C.accent);
    cell(1, 98, '−2200', C.field);
    cell(2, 98, '12', C.ink);
    b.text(444, 128, 'loop 2', { a: 'l', sz: 12.5, c: C.muted });
    cell(0, 128, '−2200', C.field);
    cell(1, 128, '6900', C.analog);
    cell(2, 128, '0', C.ink);
    b.text(444, 172, '3200 = 1 k + 2.2 k, around loop 1', { a: 'l', sz: 12.5, c: C.accent });
    b.text(444, 196, '6900 = 2.2 k + 4.7 k, around loop 2', { a: 'l', sz: 12.5, c: C.analog });
    b.text(444, 220, '−2200: the shared resistor, in both rows', { a: 'l', sz: 12.5, c: C.field });
    b.text(444, 244, '12 and 0: the source voltage in each loop', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* x² − 5x + 6 as a curve: the roots are where it crosses zero. */
  function parabolaSvg() {
    const b = F.start(580, 350, 'The curve x squared minus 5 x plus 6. It crosses zero at x equals 2 and x equals 3. A second, dashed curve, x squared minus 5 x plus 8, is the same shape lifted by 2 and never reaches zero');
    const C = b.C;
    const P = b.plot({ x: 56, y: 30, w: 480, h: 280, x0: 0, x1: 5, y0: -1.5, y1: 6.5 });
    P.xticks([1, 2, 3, 4, 5], null, { zero: true, labelY: P.Y(0) });
    P.yticks([-1, 1, 2, 3, 4, 5, 6], (v) => String(v).replace('-', '−'));
    P.axes({ zero: true });
    b.text(P.X(5) + 14, P.Y(0) + 5, 'x', { sz: 14, b: 1, it: 1 });
    b.text(P.X(0) - 6, 18, 'value of the expression', { a: 'l', sz: 12.5, b: 1 });
    const lo = (5 - Math.sqrt(19)) / 2;
    P.curve((x) => x * x - 5 * x + 8, lo, 5 - lo, { c: C.muted, w: 1.8, dash: '6 5' });
    P.curve((x) => x * x - 5 * x + 6, 0, 5, { c: C.accent, w: 2.6 });
    b.text(P.X(0.1), P.Y(0.75), 'x^{2} − 5x + 6', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(P.X(2.5), P.Y(5.3), 'x^{2} − 5x + 8 never reaches zero:', { sz: 12.5, c: C.muted });
    b.text(P.X(2.5), P.Y(5.3) + 18, 'its roots are complex, 2.5 ± j1.323', { sz: 12.5, c: C.muted });
    [[2, 'x2 = 2'], [3, 'x1 = 3']].forEach((r) => {
      b.dot(P.X(r[0]), P.Y(0), { c: C.good, r: 5.5 });
      b.text(P.X(r[0]), P.Y(0) + 40, r[1], { sz: 14, b: 1, c: C.good, raw: true });
    });
    return b.svg();
  }

  /* What solve( ) looks for: the zero crossing of the charging expression. */
  function solveSvg() {
    const b = F.start(620, 350, 'The expression 12 times 1 minus e to the minus x over 1 millisecond, minus 8, plotted against x. It starts at minus 8, rises toward 4 and crosses zero at 1.0986 milliseconds. The guess of 1 millisecond lies just left of the crossing, where the expression is minus 0.41');
    const C = b.C;
    const P = b.plot({ x: 64, y: 34, w: 510, h: 270, x0: 0, x1: 4, y0: -8, y1: 5 });
    const fx = (x) => 12 * (1 - Math.exp(-x)) - 8;
    const root = Math.log(3);
    P.xticks([0, 1, 2, 3, 4], (v) => v + ' ms');
    b.line(P.X(0), P.Y(-8), P.X(4), P.Y(-8), { c: C.ink, w: 1.6 });
    P.yticks([-8, -6, -4, -2, 2, 4], (v) => String(v).replace('-', '−'));
    P.axes({ zero: true });
    b.text(P.X(0) - 6, 20, 'value of 12 × (1 − e^{−x ÷ 1 ms}) − 8', { a: 'l', sz: 12.5, b: 1 });
    b.text(P.X(0) - 9, P.Y(0) + 4, '0', { a: 'r', sz: 12, c: C.muted });
    b.line(P.X(0), P.Y(4), P.X(4), P.Y(4), { c: C.muted, w: 1.4, dash: '6 4' });
    b.text(P.X(4), P.Y(4) - 7, 'levels off at 12 − 8 = 4', { a: 'r', sz: 12.5, c: C.muted });
    P.curve(fx, 0, 4, { c: C.accent, w: 2.6 });
    b.line(P.X(root) + 5, P.Y(0) + 6, P.X(1.5) - 4, P.Y(-2.6) - 8, { c: C.good, w: 1.2 });
    b.line(P.X(1) + 3, P.Y(fx(1)) + 6, P.X(1.5) - 4, P.Y(-4.9) - 6, { c: C.analog, w: 1.2 });
    b.dot(P.X(1), P.Y(fx(1)), { c: C.analog, r: 4.5 });
    b.dot(P.X(root), P.Y(0), { c: C.good, r: 5.5 });
    b.text(P.X(1.5), P.Y(-2.6), 'zero at x = 1.0986 ms: the answer', { a: 'l', sz: 13.5, b: 1, c: C.good });
    b.text(P.X(1.5), P.Y(-4.9), 'the guess, 1 ms: the expression is −0.41 here,', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(P.X(1.5), P.Y(-4.9) + 17, 'so the search has only a short way to go', { a: 'l', sz: 12.5, c: C.analog });
    return b.svg();
  }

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
      { type: 'figure', svg: linesSvg(),
        caption: 'Each equation is a straight line: all the pairs of x and y that satisfy it. The two lines have one point in common, and that point, x = 3 and y = 2, is what `simul( )` finds. Two equations that say the same thing would be one line drawn twice, with no single crossing point.' },
      { type: 'text', md:
        'The roots are also stored in variables called `x` and `y` (and `z`, `t` for more unknowns), so you can carry on with them: `x × 4.7k` uses the first root at full precision. The [[key:x]] key is on the keypad, with y above it.' },
      { type: 'figure', svg: meshSvg(),
        caption: 'The circuit of the next example. Each loop’s own coefficient is the sum of the resistors around that loop. The shared 2.2 kΩ carries both loop currents in opposite directions, so it appears with a minus sign in both rows.' },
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
      { type: 'figure', svg: parabolaSvg(),
        caption: 'A quadratic is a curve, and its roots are the places where the curve crosses zero: here 2 and 3. Lift the curve by 2 and it no longer reaches zero; for that quadratic the calculator shows a pair of complex roots.' },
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
      { type: 'figure', svg: solveSvg(),
        caption: 'What `solve( )` looks for is the place where the expression crosses zero. This one starts at −8, rises toward 4 and passes zero once, at 1.0986 ms. The guess of 1 ms puts the start of the search right beside it.' },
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
