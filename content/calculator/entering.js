/* Calculator Skills — Lesson: Entering calculations correctly (calc-entering), with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-basics';
  const LESSON = 'calc-entering';
  const X = EL.calc.expr;
  const ohm = (r) => U.fmt(r, 'Ω', { notation: 'engineering', digits: 3 });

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
      { type: 'text', md:
        '## Multiplication without a sign\n\n' +
        'You may leave out × before π, a variable, a function or an opening parenthesis: `2π`, `3(4+5)`, `2sin(30)`. This [[implied multiplication]] is done **before** × and ÷, the way it reads on paper, so `1÷2π` is $\\frac{1}{2\\pi}$ and not $\\frac{1}{2}\\pi$.\n\n' +
        'That makes the reactance formula $X_C = \\frac{1}{2\\pi f C}$ easy to get wrong only one way: the three things multiplied on the bottom still need their parentheses.' },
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
      { type: 'text', md:
        '## Carrying on with Ans\n\n' +
        '[[key:Ans]] holds the last result with all its digits. Use it wherever the next step needs that value. If an entry **starts** with an operator, the calculator puts `Ans` in front for you, so after a result you can simply key [[keys:÷ 2 =]].\n\n' +
        'That goes for [[key:−]] as well: right after a result, `− 3` means `Ans − 3`. When a new entry begins with a negative number, press [[key:AC]] first; then − is the sign of the number. The boxes of calculator keys in this course show that AC wherever it is needed.' },
      { type: 'keys',
        title: 'Two steps: series total, then the current',
        caption: '2.2 kΩ and 4.7 kΩ in series across 12 V. The second step uses the first result without retyping it.',
        unit: 'A',
        calc: [{ expr: '2.2e3+4.7e3', label: 'Total resistance', unit: 'Ω' }, { expr: '12/Ans', label: 'Current: $I = V / R_T$' }] },
      { type: 'text', md:
        '## Percent\n\n' +
        '[[key:%]] after a number divides it by 100: `5%` is 0.05. After + or − it means "of the value before it", as on a pocket calculator: `4.7k + 5%` is the top of a ±5 % tolerance range, and `4.7k − 5%` the bottom.' },
      { type: 'keys',
        title: 'Tolerance limits of a 4.7 kΩ ±5 % resistor',
        calc: [{ run: '4.7k+5%', label: 'Highest value', unit: 'Ω' }, { run: '4.7k−5%', label: 'Lowest value', unit: 'Ω' }] },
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
