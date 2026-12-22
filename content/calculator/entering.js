/* Calculator Skills — Lesson: Entering calculations correctly (calc-entering), with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-basics';
  const LESSON = 'calc-entering';
  const X = EL.calc.expr;
  const ohm = (r) => U.fmt(r, 'Ω', { notation: 'engineering', digits: 3 });
  const F = EL.calcFigs;

  /* The divider entry with and without its parentheses, as trees: what is lowest is worked out first. */
  function orderTreeSvg() {
    const b = F.start(720, 334, 'Two trees of the same entry. With parentheses, 12 times 4.7 k is divided by the sum 10 k plus 4.7 k, which gives 3.837 volts. Without them, 12 times 4.7 k is divided by 10 k and 4.7 k is added last, which gives 4705.64');
    const C = b.C;
    b.panel(8, 8, 348, 318, 'With the parentheses');
    b.text(22, 54, '12 × 4.7k ÷ (10k + 4.7k)', { a: 'l', sz: 14, mono: true, raw: true });
    b.tree({ op: '÷', v: '3.837 V', vs: 't', vc: C.good, kids: [
      { op: '×', v: '56.4 k', vs: 'l', kids: ['12', '4.7k'] },
      { op: '+', v: '14.7 k', vs: 'r', kids: ['10k', '4.7k'] },
    ] }, 182, 118, { dy: 62 });
    b.text(182, 300, 'The sum under the bar is ready before ÷ is done.', { sz: 12.5, c: C.muted });

    b.panel(364, 8, 348, 318, 'Without them');
    b.text(378, 54, '12 × 4.7k ÷ 10k + 4.7k', { a: 'l', sz: 14, mono: true, raw: true });
    b.tree({ op: '+', v: '4.70564 k', vs: 't', vc: C.bad, kids: [
      { op: '÷', v: '5.64', vs: 'l', kids: [
        { op: '×', v: '56.4 k', vs: 'l', kids: ['12', '4.7k'] },
        '10k',
      ] },
      '4.7k',
    ] }, 552, 118, { dy: 50 });
    b.text(538, 300, '× and ÷ come before +, so 4.7 k is added last.', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* 1÷2π against 1÷2×π: multiplication written without a sign is done before ÷. */
  function impliedSvg() {
    const b = F.start(660, 262, 'Two trees. In 1 divided by 2 pi with no sign, 2 and pi are multiplied first and 1 is divided by the product: 0.159. With the times sign keyed, 1 is divided by 2 first and the result is multiplied by pi: 1.571');
    const C = b.C;
    b.panel(8, 8, 318, 246, 'No sign between 2 and π');
    b.text(22, 54, '1 ÷ 2π', { a: 'l', sz: 14, mono: true, raw: true });
    b.tree({ op: '÷', v: '0.159', vs: 't', kids: [
      '1',
      { op: '×', dash: '4 3', v: '6.283', vs: 'r', kids: ['2', 'π'] },
    ] }, 150, 106, { dy: 50, gap: 22 });
    b.text(167, 241, '2π is one quantity, done first: 1 / (2π)', { sz: 12.5, c: C.muted });

    b.panel(334, 8, 318, 246, 'With the × keyed');
    b.text(348, 54, '1 ÷ 2 × π', { a: 'l', sz: 14, mono: true, raw: true });
    b.tree({ op: '×', v: '1.571', vs: 't', kids: [
      { op: '÷', v: '0.5', vs: 'l', kids: ['1', '2'] },
      'π',
    ] }, 510, 106, { dy: 50, gap: 22 });
    b.text(493, 241, 'Left to right: (1 ÷ 2) × π', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* Three resistors in parallel, and what ∥ adds up: their conductances. */
  function parallelSvg() {
    const b = F.start(720, 246, 'Three resistors of 10, 15 and 22 kilohms in parallel. Their conductances of 100, 66.7 and 45.5 microsiemens add to 212.1 microsiemens, and the reciprocal of that total is 4.714 kilohms');
    const C = b.C;
    const col = [C.analog, C.accent, C.field];
    const R = [10, 15, 22];
    b.panel(8, 8, 310, 230, 'Three branches side by side');
    const yT = 66, yB = 206, xs = [96, 166, 236];
    b.wire([[40, yT], [xs[2], yT]]);
    b.wire([[40, yB], [xs[2], yB]]);
    b.term(36, yT);
    b.term(36, yB);
    xs.forEach((x, k) => {
      b.res(x, yT, x, yB, { c: col[k], w: 2.4, len: 56 });
      if (k < 2) { b.dot(x, yT); b.dot(x, yB); }
      b.text(x + 15, 132, 'R_' + (k + 1), { a: 'l', b: 1, sz: 14.5, c: col[k] });
      b.text(x + 15, 150, R[k] + ' kΩ', { a: 'l', sz: 12.5, c: C.muted });
    });

    b.panel(328, 8, 384, 230, 'What ∥ adds up: the conductances 1/R');
    const x0 = 352, sc = 336 / 212.12, G = R.map((r) => 1000 / r);
    let x = x0;
    G.forEach((g, k) => {
      const w = g * sc;
      b.box(x, 76, w, 32, { r: 3, c: col[k], fill: col[k], op: 0.2, w: 1.8 });
      b.text(x + w / 2, 68, '1/R_' + (k + 1), { sz: 12.5, c: col[k], b: 1 });
      b.text(x + w / 2, 96.5, (Math.round(g * 10) / 10) + ' µS', { sz: 12.5, b: 1, c: col[k] });
      x += w;
    });
    b.brace(x0, x0 + 336, 120, { label: 'total: 212.1 µS', sz: 13, lc: C.ink, b: 1 });
    b.arrow(x0 + 168, 146, x0 + 168, 168, { c: C.muted, head: 7, w: 1.6 });
    b.text(x0 + 168, 190, '1 ÷ 212.1 µS = 4.714 kΩ', { sz: 15, b: 1 });
    b.text(x0 + 168, 216, 'less than the smallest branch, 10 kΩ', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* The two-step series calculation: Ans carries the total into the second step. */
  function ansChainSvg() {
    const b = F.start(720, 236, 'A 12 volt source across 2.2 kilohms and 4.7 kilohms in series. Step 1 adds the resistors to 6.9 kilohms, the result passes to step 2 as Ans, and 12 divided by Ans gives 1.739 milliamps');
    const C = b.C;
    const xS = 74, xR = 190, yT = 34, yM = 118, yB = 202;
    b.wire([[xS, 96], [xS, yT], [xR, yT]]);
    b.wire([[xR, yB], [xS, yB], [xS, 140]]);
    b.bat(xS, 96, xS, 140);
    b.text(xS - 22, 123, '12 V', { a: 'r', b: 1, sz: 14 });
    b.res(xR, yT, xR, yM, { len: 44 });
    b.res(xR, yM, xR, yB, { len: 44 });
    b.text(xR + 16, 81, '2.2 kΩ', { a: 'l', sz: 13 });
    b.text(xR + 16, 165, '4.7 kΩ', { a: 'l', sz: 13 });
    b.flow(132, yT, 1, 0);
    b.text(132, yT - 12, 'I', { b: 1, sz: 14, c: C.analog });
    b.wire([[262, yT + 6], [270, yT + 6], [270, yB - 6], [262, yB - 6]], { c: C.accent, w: 1.6 });
    b.text(278, 114, 'R_T =', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(278, 132, '6.9 kΩ', { a: 'l', sz: 13, b: 1, c: C.accent });

    b.box(356, 22, 350, 66, { c: C.line, fill: C.panel, w: 1.2 });
    b.text(372, 44, 'Step 1: the total resistance', { a: 'l', sz: 12.5, c: C.muted });
    b.text(372, 72, '2.2k + 4.7k', { a: 'l', sz: 15, mono: true, raw: true });
    b.text(690, 72, '6.9 k', { a: 'r', sz: 15, mono: true, b: 1, c: C.accent, raw: true });
    b.arrow(672, 90, 672, 146, { c: C.accent, w: 2 });
    b.text(660, 114, 'the result becomes Ans,', { a: 'r', sz: 12.5, c: C.accent, b: 1 });
    b.text(660, 131, '6900 with all its digits', { a: 'r', sz: 12.5, c: C.accent });
    b.box(356, 148, 350, 66, { c: C.line, fill: C.panel, w: 1.2 });
    b.text(372, 170, 'Step 2: the current', { a: 'l', sz: 12.5, c: C.muted });
    b.text(372, 198, '12 ÷ ', { a: 'l', sz: 15, mono: true, raw: true });
    b.text(418, 198, 'Ans', { a: 'l', sz: 15, mono: true, b: 1, c: C.accent, raw: true });
    b.text(690, 198, '1.739 m', { a: 'r', sz: 15, mono: true, b: 1, c: C.analog, raw: true });
    return b.svg();
  }

  /* The ±5 % band of a 4.7 kΩ resistor on a number line. */
  function toleranceSvg() {
    const b = F.start(660, 150, 'A number line from 4.4 to 5 kilohms. The tolerance band of a 4.7 kilohm 5 percent resistor runs from 4.465 to 4.935 kilohms, 235 ohms on each side of 4.7 kilohms');
    const C = b.C;
    const X = (v) => 50 + (v - 4.4) * (560 / 0.6);
    const y = 100;
    b.box(X(4.465), y - 30, X(4.935) - X(4.465), 30, { r: 0, c: C.accent, fill: C.accent, op: 0.16, w: 1.4 });
    b.line(40, y, 620, y, { c: C.ink, w: 1.6 });
    for (let k = 0; k <= 6; k++) {
      const v = 4.4 + k * 0.1;
      b.line(X(v), y, X(v), y + 6, { c: C.ink, w: 1.4 });
      b.text(X(v), y + 23, v.toFixed(1) + ' kΩ', { sz: 12, c: C.muted });
    }
    b.line(X(4.7), y - 44, X(4.7), y, { c: C.ink, w: 2 });
    b.text(X(4.7), y - 52, '4.7 kΩ', { sz: 14, b: 1 });
    b.arrow(X(4.7) - 4, y - 15, X(4.465) + 2, y - 15, { c: C.accent, w: 1.8 });
    b.arrow(X(4.7) + 4, y - 15, X(4.935) - 2, y - 15, { c: C.accent, w: 1.8 });
    b.text((X(4.7) + X(4.465)) / 2, y - 37, '− 5 %: 235 Ω', { sz: 12.5, c: C.accent, b: 1 });
    b.text((X(4.7) + X(4.935)) / 2, y - 37, '+ 5 %: 235 Ω', { sz: 12.5, c: C.accent, b: 1 });
    b.text(X(4.465), y - 52, 'lowest: 4.465 kΩ', { sz: 13, b: 1, c: C.accent });
    b.text(X(4.935), y - 52, 'highest: 4.935 kΩ', { sz: 13, b: 1, c: C.accent });
    return b.svg();
  }

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Entering calculations correctly',
    summary: 'The order the calculator works in, where parentheses are needed, multiplication without a × sign, negative numbers, squares and roots, parallel parts, percent, and carrying on from the last answer.',
    level: 'beginner',
    minutes: 20,
    objectives: [
      'Predict the order in which the calculator works out an entry',
      'Use parentheses for the top and bottom of a fraction',
      'Use x², √, x⁻¹, π and the parallel key ∥',
      'Carry on from the last result with Ans, and read the calculator’s error messages',
    ],
    exercises: ['calc-parallel-xinv', 'calc-reactance-brackets', 'calc-chain-ans'],
    tags: ['order of operations', 'parentheses', 'implied multiplication', 'Ans', 'parallel', 'percent', 'errors'],
    blocks: [
      { type: 'text', md:
        'The calculator reads the whole entry line before it works anything out, and it follows the same [[order of operations]] as written mathematics. From first to last:\n\n' +
        '1. parentheses, and functions such as `√(` and `sin(`\n' +
        '2. powers and the keys that follow a value: [[key:x²]], [[key:x⁻¹]], `!`, `%`\n' +
        '3. the minus sign in front of a value\n' +
        '4. [[key:∥]], in parallel with\n' +
        '5. multiplication written without a sign, as in `2π`\n' +
        '6. × and ÷, from left to right\n' +
        '7. + and −, from left to right' },
      { type: 'keys',
        title: 'A fraction needs parentheses',
        caption: 'A voltage divider: 12 V, 10 kΩ on top and 4.7 kΩ below. The line under the fraction bar is one quantity, so it goes in parentheses.',
        unit: 'V',
        calc: '12*4.7e3/(10e3+4.7e3)' },
      { type: 'callout', kind: 'warning', title: 'Without them the answer is wrong, not an error', md:
        '`12 × 4.7k ÷ 10k + 4.7k` is worked as $(12 \\times 4700 \\div 10000) + 4700$, which gives 4.70564 k. The calculator cannot know what you meant. When a result is far from what you expected, look for a missing pair of parentheses first.' },
      { type: 'figure', svg: orderTreeSvg(),
        caption: 'The same entry with and without its parentheses, drawn in the order the calculator works: the lowest operation first, the top one last. Without the parentheses the division is done before the addition, so 4.7 k is added to 5.64 instead of sitting under the fraction bar.' },
      { type: 'text', md:
        '## Multiplication without a sign\n\n' +
        'You may leave out × before π, a variable, a function or an opening parenthesis: `2π`, `3(4+5)`, `2sin(30)`. This [[implied multiplication]] is done **before** × and ÷, the way it reads on paper, so `1÷2π` is $\\frac{1}{2\\pi}$ and not $\\frac{1}{2}\\pi$.\n\n' +
        'That makes the reactance formula $X_C = \\frac{1}{2\\pi f C}$ easy to get wrong only one way: the three things multiplied on the bottom still need their parentheses.' },
      { type: 'figure', svg: impliedSvg(),
        caption: 'A missing × sign holds its two neighbors together more tightly than ÷ does. Key the × and the calculator goes from left to right instead, and π ends up on top of the fraction.' },
      { type: 'keys',
        title: 'Reactance: $X_C = 1 / (2\\pi f C)$',
        caption: '100 nF at 1 kHz. The bottom of the fraction is in parentheses; π has a key of its own.',
        unit: 'Ω',
        calc: '1/(2*pi*1e3*100e-9)' },
      { type: 'text', md:
        '## Squares, roots and reciprocals\n\n' +
        '[[key:x²]] and [[key:x⁻¹]] come **after** the value they act on, and they take the whole number with its prefix: `4.7k²` is $4700^2$. ' +
        '[[key:√]] comes before its value and opens a parenthesis for you; close it when the root should end. A closing parenthesis at the very end of an entry can be left out.\n\n' +
        'A negative value uses the ordinary [[key:−]] key: `2^−3`, `5×−2`. Note that `−2²` is −4, because the square is done before the sign; write `(−2)²` for 4.' },
      { type: 'keys',
        title: 'Power in a resistor: $P = V^2 / R$',
        caption: '9 V across 330 Ω. The square is keyed after the 9.',
        unit: 'W',
        calc: '9^2/330' },
      { type: 'text', md:
        '## Parallel parts\n\n' +
        'Resistors in parallel have a key of their own. `10k ∥ 15k` works out $\\frac{1}{1/10\\,\\text{k} + 1/15\\,\\text{k}}$, and you can chain as many as you like. ' +
        '∥ is done before × and ÷, so `12 ÷ 10k ∥ 15k` divides 12 by the pair.' },
      { type: 'keys',
        title: 'Three resistors in parallel',
        caption: '10 kΩ, 15 kΩ and 22 kΩ. The answer is always smaller than the smallest of them.',
        unit: 'Ω',
        calc: 'par(10e3,15e3,22e3)' },
      { type: 'figure', svg: parallelSvg(),
        caption: 'What ∥ works out. Each branch adds its conductance, 1/R, to the total, and the answer is the reciprocal of that total. Every extra branch makes the total larger, so the result always lands below the smallest resistor.' },
      { type: 'text', md:
        '## Carrying on with Ans\n\n' +
        '[[key:Ans]] holds the last result with all its digits. Use it wherever the next step needs that value. If an entry **starts** with an operator, the calculator puts `Ans` in front for you, so after a result you can simply key [[keys:÷ 2 =]].\n\n' +
        'That goes for [[key:−]] as well: right after a result, `− 3` means `Ans − 3`. When a new entry begins with a negative number, press [[key:AC]] first; then − is the sign of the number. The boxes of calculator keys in this course show that AC wherever it is needed.' },
      { type: 'keys',
        title: 'Two steps: series total, then the current',
        caption: '2.2 kΩ and 4.7 kΩ in series across 12 V. The second step uses the first result without retyping it.',
        unit: 'A',
        calc: [{ expr: '2.2e3+4.7e3', label: 'Total resistance', unit: 'Ω' }, { expr: '12/Ans', label: 'Current: $I = V / R_T$' }] },
      { type: 'figure', svg: ansChainSvg(),
        caption: 'Ans is the link between the two steps. The series total from step 1 goes into step 2 with all its digits, and nothing is typed twice.' },
      { type: 'text', md:
        '## Percent\n\n' +
        '[[key:%]] after a number divides it by 100: `5%` is 0.05. After + or − it means "of the value before it", as on a pocket calculator: `4.7k + 5%` is the top of a ±5 % tolerance range, and `4.7k − 5%` the bottom.' },
      { type: 'keys',
        title: 'Tolerance limits of a 4.7 kΩ ±5 % resistor',
        calc: [{ run: '4.7k+5%', label: 'Highest value', unit: 'Ω' }, { run: '4.7k−5%', label: 'Lowest value', unit: 'Ω' }] },
      { type: 'figure', svg: toleranceSvg(),
        caption: 'The two results are the edges of the tolerance band. 5 % of 4.7 kΩ is 235 Ω, added for the highest value and taken off for the lowest; a resistor that measures anywhere in the band is within tolerance.' },
      { type: 'table',
        head: ['Message', 'What it means', 'What to do'],
        rows: [
          ['Something is missing at the end', 'The entry stops after an operator or an opening parenthesis', 'Finish the entry'],
          ['Expected )', 'A parenthesis is closed in the wrong place or not at all inside the entry', 'Count the pairs'],
          ['Unknown name: …', 'A name that is not a function, a variable or a constant', 'Check the spelling. A value must be stored under a name before the name is used'],
          ['Division by zero', 'A bottom line that works out to 0', 'Check the values and the parentheses'],
          ['… needs a real number', 'A function was given a complex value it cannot use', 'Use abs( ) or re( ) on the value first'],
          ['Too large', 'The result is beyond the largest number the calculator can hold, about $1.8 \\times 10^{308}$', 'Check the powers of ten and the prefixes'],
        ],
        caption: 'The calculator says what is wrong in plain words. The entry stays on the line so that you can correct it.' },
      { type: 'keypoints', items: [
        'Parentheses first, then powers and x², x⁻¹, then ∥, then × and ÷, then + and −.',
        'Put parentheses around the whole top and the whole bottom of a fraction when they have more than one term.',
        'x² and x⁻¹ follow their value; √ comes before it. A prefix belongs to its number: 4.7k² squares 4700.',
        '∥ combines parts in parallel, and Ans carries the last result into the next step.',
      ] },
    ],
    quiz: [
      { type: 'numeric',
        q: 'Use the calculator: a 15 V supply feeds a divider with 22 kΩ on top and 10 kΩ below. What is the voltage across the 10 kΩ?',
        answer: 4.6875, unit: 'V', tolerance: 0.01, calc: '15*10e3/(22e3+10e3)',
        explain: '15 × 10 k ÷ (22 k + 10 k) = 4.6875 V. The parentheses keep the two resistors together under the fraction bar.' },
      { type: 'mcq',
        q: 'What does the calculator make of `1 ÷ 2π`?',
        choices: ['1 divided by 2π, about 0.159', 'A half times π, about 1.571', 'An error: × is missing', '1 divided by 2, then the result called π'],
        answer: 0,
        explain: 'Multiplication written without a sign is done before ÷, as it reads on paper: 1/(2π) = 0.159.' },
      { type: 'numeric',
        q: 'Use the calculator: what is 3.3 kΩ in parallel with 4.7 kΩ?',
        answer: 1.939, unit: 'kΩ', tolerance: 0.01, calc: 'par(3.3e3,4.7e3)',
        explain: 'Key 3.3 SHIFT k ∥ 4.7 SHIFT k =. The result, 1.939 kΩ, is smaller than either resistor.' },
      { type: 'mcq',
        q: 'What does `−3²` give?',
        choices: ['−9', '9', '−6', 'An error'],
        answer: 0,
        explain: 'The square is done before the minus sign, so this is −(3²). Write (−3)² when you want 9.' },
      { type: 'numeric',
        q: 'A 12 V supply drives 1 kΩ in series with 2.2 kΩ. Use two steps with Ans to find the current.',
        answer: 3.75, unit: 'mA', tolerance: 0.01, calc: [{ expr: '1e3+2.2e3', unit: 'Ω' }, '12/Ans'],
        explain: '1 k + 2.2 k = 3.2 kΩ, then 12 ÷ Ans = 3.75 mA.' },
    ],
  });

  /* ---------- practice ---------- */
  EL.exercise({
    id: 'calc-parallel-xinv',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Parallel resistors with ∥',
    description: 'Combine two or three resistors in parallel with the ∥ key.',
    difficulty: 1,
    generate(rng) {
      const n = rng.pick([2, 2, 3]);
      const rs = [];
      while (rs.length < n) { const r = rng.resistor(470, 100e3, 'E12'); if (!rs.includes(r)) rs.push(r); }
      const R = 1 / rs.reduce((s, r) => s + 1 / r, 0);
      return {
        type: 'numeric',
        q: 'Use the calculator to find the combined resistance of ' + rs.map(ohm).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' in parallel.',
        answer: R,
        unit: 'Ω',
        calc: 'par(' + rs.map((r) => EL.calc.n(r)).join(',') + ')',
        hint: 'Key the values with ∥ between them. Each value takes its prefix with SHIFT.',
        solution: [
          '$\\frac{1}{R} = ' + rs.map((r, i) => '\\frac{1}{R_' + (i + 1) + '}').join(' + ') + '$. The ∥ key does the reciprocals for you.',
          'Key the ' + n + ' values with [[key:∥]] between them, then [[key:=]].',
          '$R$ = **' + ohm(R) + '**, smaller than the smallest resistor (' + ohm(Math.min.apply(null, rs)) + '), as it must be.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'calc-reactance-brackets',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Reactance with π and parentheses',
    description: 'Capacitive reactance: everything under the fraction bar goes in parentheses.',
    difficulty: 2,
    generate(rng) {
      const f = rng.pick([60, 120, 100, 400, 1e3, 2e3, 10e3]);
      const Cn = rng.pick([10, 22, 47, 100, 220, 470]);
      const C = Cn * 1e-9;
      const Xc = 1 / (2 * Math.PI * f * C);
      return {
        type: 'numeric',
        q: 'Use the calculator to find the reactance of a ' + Cn + ' nF capacitor at ' + U.fmt(f, 'Hz', { notation: 'engineering', digits: 3 }) + '.',
        answer: Xc,
        unit: 'Ω',
        calc: X`1/(2*pi*${f}*${C})`,
        hint: '$X_C = \\frac{1}{2\\pi f C}$. Open a parenthesis after ÷ and close it after C.',
        solution: [
          '$X_C = \\frac{1}{2\\pi f C}$: the three factors under the bar are one quantity.',
          'Key 1 ÷ ( 2 × π × the frequency × ' + Cn + ' SHIFT n ) =. The n is above the 1 key.',
          '$X_C$ = **' + ohm(Xc) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'calc-chain-ans',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Chain two steps with Ans',
    description: 'Series resistance first, then the current, without retyping the first result.',
    difficulty: 1,
    generate(rng) {
      const V = rng.pick([5, 9, 12, 24]);
      const R1 = rng.resistor(470, 22e3, 'E12');
      let R2;
      do { R2 = rng.resistor(470, 22e3, 'E12'); } while (R2 === R1);
      const I = V / (R1 + R2);
      return {
        type: 'numeric',
        q: ohm(R1) + ' and ' + ohm(R2) + ' are in series across ' + V + ' V. Find the total resistance first, then use Ans to find the current.',
        answer: I,
        unit: 'A',
        calc: [{ expr: X`${R1}+${R2}`, label: 'Total resistance', unit: 'Ω' }, { expr: V + '/Ans', label: '$I = V / R_T$' }],
        hint: 'After the first =, key ' + V + ' ÷ Ans =.',
        solution: [
          '$R_T = R_1 + R_2$ = ' + ohm(R1 + R2) + '.',
          'Then [[keys:' + V + ' ÷ Ans =]]: Ans holds the total with all its digits.',
          '$I$ = **' + U.fmt(I, 'A', { notation: 'engineering', digits: 4 }) + '**.',
        ],
      };
    },
  });
})();
