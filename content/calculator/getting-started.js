/* Calculator Skills — Lesson: Meet the engineering calculator (calc-getting-started), with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-basics';
  const LESSON = 'calc-getting-started';
  const X = EL.calc.expr;
  const KOHM = [1, 1.5, 2.2, 3.3, 4.7, 6.8, 10, 15, 22, 33, 47];
  const F = EL.calcFigs;

  /* The first calculation as a circuit, and how its result reads: the prefix m is the decimal point moved three places. */
  function firstCalcSvg() {
    const b = F.start(720, 250, 'A 12 volt source across a 4.7 kilohm resistor drives 2.553 milliamps. Beside it, the plain number 0.00255319149 with its decimal point moved three places to the right is 2.55319149 with the prefix m');
    const C = b.C;
    b.panel(8, 8, 262, 234, 'The circuit: I = V / R');
    const xS = 76, xR = 196, yT = 76, yB = 212;
    b.wire([[xS, 122], [xS, yT], [xR, yT]]);
    b.wire([[xR, yB], [xS, yB], [xS, 166]]);
    b.bat(xS, 122, xS, 166);
    b.text(xS - 22, 149, '12 V', { a: 'r', b: 1, sz: 14 });
    b.res(xR, yT, xR, yB, { len: 56 });
    b.text(xR + 17, 140, 'R', { a: 'l', b: 1, sz: 15 });
    b.text(xR + 17, 158, '4.7 kΩ', { a: 'l', sz: 13, c: C.muted });
    b.flow(136, yT, 1, 0);
    b.text(136, yT - 13, 'I = 2.553 mA', { b: 1, sz: 13.5, c: C.analog });

    b.panel(282, 8, 430, 234, 'Reading the result');
    const x0 = 322, pitch = 17;
    b.text(300, 60, 'The small line under the result: the plain number, in amperes', { a: 'l', sz: 12.5, c: C.muted });
    const xs = b.seq(x0, 94, '0.00255319149', { pitch, sz: 21, c: (ch, k) => (k < 4 ? C.muted : C.ink) });
    b.text(xs[12] + 26, 94, 'A', { sz: 16, c: C.muted });
    b.hops([xs[1], xs[2] + pitch / 2, xs[3] + pitch / 2, xs[4] + pitch / 2], 101, { c: C.accent, dip: 10 });
    b.text(xs[4] + 26, 124, 'the point moves 3 places: × 1000', { a: 'l', sz: 12.5, b: 1, c: C.accent });
    b.text(300, 158, 'The result line: the same value, counted in thousandths', { a: 'l', sz: 12.5, c: C.muted });
    const x2 = b.seq(xs[4], 192, '2.55319149', { pitch, sz: 21 });
    b.text(x2[9] + 26, 192, 'm', { sz: 21, b: 1, c: C.accent, mono: true });
    b.text(x2[9] + 48, 192, '= milli = 10^{−3}', { a: 'l', sz: 13, c: C.accent });
    b.text(300, 226, 'Read it with the unit: 2.553 mA', { a: 'l', sz: 13.5, b: 1 });
    return b.svg();
  }

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Meet the engineering calculator',
    summary: 'A tour of the calculator this course uses for every worked calculation: the screen and its buttons, the keys and their copper SHIFT legends, the Menu, and a first calculation with a prefix.',
    level: 'beginner',
    minutes: 15,
    objectives: [
      'Find the entry line, the result and the small line under the result on the screen',
      'Use SHIFT to reach the copper legend printed above a key',
      'Enter a calculation, correct a mistake and bring an earlier entry back',
      'Open the Menu for history, variables, constants, functions, programs and help',
    ],
    exercises: ['calc-divider-first', 'calc-led-resistor'],
    tags: ['calculator', 'SHIFT', 'Menu', 'DEL', 'AC', 'Ans', 'screen', 'prefix'],
    blocks: [
      { type: 'text', md:
        'Every calculation in this course can be done on the calculator below. It is built into the site, so it is always one click away: lessons with calculations have a **Calculator** button under their title, and every box of calculator keys has **Open the calculator**, which opens it with the calculation already typed in.\n\n' +
        'It is made for electronics. You enter a value the way it is written on a part, such as 4.7 k or 100 n, and results come back with a prefix as well.' },
      { type: 'sim', id: 'eng-calculator' },
      { type: 'text', md:
        '## The screen\n\n' +
        'The dark panel at the top is the screen. From top to bottom it shows:\n\n' +
        '- a row of small buttons that set how the calculator works (the table below)\n' +
        '- the previous entry, or `Ans =` and the last result while you type\n' +
        '- the **entry line**, where your calculation appears as you key it\n' +
        '- the **result**, in large green digits. While you are still typing, a paler result follows along; [[key:=]] makes it final\n' +
        '- a small line **under the result** that writes the same value another way: the plain number, or hex and binary for whole numbers' },
      { type: 'table',
        head: ['Screen button', 'What it sets', 'Press it to'],
        rows: [
          ['**DEG**', 'Angles in degrees', 'change to RAD, radians'],
          ['**SI**', 'Results written with a prefix: 4.7 k', 'step through ENG, SCI and NORM (plain numbers)'],
          ['**9 DIG**', 'Up to nine significant digits', 'choose 4, 6, 9 or 12'],
          ['**RECT**', 'Complex results as a + jb', 'change to POLAR, r ∠ θ'],
        ],
        caption: 'The buttons on the screen. Each one shows the present setting.' },
      { type: 'text', md:
        '## The keys\n\n' +
        'The bottom five rows are the number pad with the four operations, parentheses, [[key:DEL]] and [[key:AC]]. Above them are three rows of function keys, and a row of letters **A** to **F** for storing values.\n\n' +
        'Most keys do two jobs. The second job is printed in small copper letters above the key. Press [[key:SHIFT]] first to get it: [[keys:SHIFT sin⁻¹]] is the [[key:sin]] key after SHIFT. ' +
        'While SHIFT is on, the word SHIFT lights up on the screen and the copper legends grow. SHIFT lasts for one key.\n\n' +
        'The copper letters above the digits are the metric prefixes, and they are what makes this calculator quick for circuits: 4.7 kΩ is [[keys:4.7 SHIFT k]], where k is printed above the 4 key.' },
      { type: 'keys',
        title: 'A first calculation: $I = V / R$',
        caption: '12 V across 4.7 kΩ. The result reads 2.55319149 m, that is 2.553 mA, and the small line under it gives the plain number, 0.00255319149.',
        unit: 'A',
        calc: '12/4.7e3' },
      { type: 'figure', svg: firstCalcSvg(),
        caption: 'The circuit behind this first calculation, and what the two lines of the screen say about it. The prefix m counts in thousandths, so 2.55319149 m and 0.00255319149 are the same current.' },
      { type: 'text', md:
        '## Correcting and repeating\n\n' +
        '- [[key:DEL]] removes the last thing you entered. A function such as `sin(` goes in one press.\n' +
        '- [[key:AC]] clears the entry line. Press it again to clear the result.\n' +
        '- After [[key:=]] the entry line is empty and ready. To change the calculation you just did, bring it back with the ↑ key on a keyboard, or from the *History* tab in the Menu.\n' +
        '- Click the green result to copy it.' },
      { type: 'text', md:
        '## The two small buttons\n\n' +
        'Above the screen, the moon (or sun) switches the calculator between light and dark. **Menu** opens a panel with six tabs: *History*, *Variables*, *Constants*, *Functions*, *Programs* and *Help*. ' +
        'Pressing a line in any of them puts it in the entry line. The later lessons in this section use each tab in turn.' },
      { type: 'callout', kind: 'tip', title: 'With a keyboard', md:
        'You can type instead of pressing keys. `*` and `/` become × and ÷, Enter is =, Esc clears, and ↑ and ↓ bring back earlier entries. ' +
        'For a prefix, type its letter straight after the number (`4.7k`, `100n`, `2.2u` for µ), or tap the Shift key by itself and then the digit.' },
      { type: 'keypoints', items: [
        'The entry line shows what you keyed; the green line is the result; the small line under it is the same value written another way.',
        '[[key:SHIFT]] and then a key gives the copper legend printed above that key. The legends above the digits are the metric prefixes.',
        '[[key:DEL]] takes back one entry, [[key:AC]] clears the line, and ↑ or the History tab brings an earlier calculation back.',
        'The buttons on the screen set degrees or radians, how numbers are written, and how many digits you see. **Menu** holds everything else.',
      ] },
    ],
    quiz: [
      { type: 'mcq',
        q: 'A key has `10ˣ` printed in copper above it and `log` on it. How do you get 10ˣ?',
        choices: ['Press SHIFT, then the key', 'Press the key twice', 'Hold the key down', 'Press Menu, then the key'],
        answer: 0,
        explain: 'The copper legend above a key is its second job, reached with SHIFT first. SHIFT lasts for one key press.' },
      { type: 'numeric',
        q: 'Use the calculator: what current flows when 12 V is across 4.7 kΩ?',
        answer: 2.553, unit: 'mA', tolerance: 0.01, calc: '12/4.7e3',
        explain: 'I = V / R = 12 / 4700. The result reads 2.55319149 m: 2.553 mA.' },
      { type: 'mcq',
        q: 'The result line shows `2.55319149 m`. What does the small line under it show?',
        choices: ['The same value as a plain number, 0.00255319149', 'The previous result', 'The value rounded to a whole number', 'The unit, mA'],
        answer: 0,
        explain: 'The line under the result writes the same value another way. For a result with a prefix, that is the plain number.' },
      { type: 'mcq',
        q: 'You keyed 12 ÷ 4.8 when you meant 4.7 and have not pressed = yet. What is the quickest fix?',
        choices: ['DEL, then 7', 'AC and start again', 'SHIFT, then 7', 'Press = and subtract the difference'],
        answer: 0,
        explain: 'DEL removes the last entry, the 8, and leaves the rest of the line as it was.' },
      { type: 'mcq',
        q: 'Where do you find the list of earlier calculations?',
        choices: ['Menu, on the History tab', 'On the small line under the result', 'Behind the DEG button', 'It is not kept'],
        answer: 0,
        explain: 'Menu opens the panel; History is its first tab. Press an entry to bring it back, or its result to use the value.' },
    ],
  });

  /* ---------- practice ---------- */
  EL.exercise({
    id: 'calc-divider-first',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Key a voltage divider',
    description: 'Work out a divider output on the calculator: prefixes on the resistors and parentheses around $R_1 + R_2$.',
    difficulty: 1,
    generate(rng) {
      const V = rng.pick([5, 9, 12, 15, 24]);
      let R1, R2;
      do { R1 = rng.pick(KOHM); R2 = rng.pick(KOHM); } while (R1 === R2);
      const Vout = (V * R2) / (R1 + R2);
      return {
        type: 'numeric',
        q: 'A ' + V + ' V supply feeds a voltage divider: R1 = ' + R1 + ' kΩ on top, R2 = ' + R2 + ' kΩ to ground. Use the calculator to find the output voltage across R2.',
        answer: Vout,
        unit: 'V',
        calc: X`${V}*${R2 * 1e3}/(${R1 * 1e3}+${R2 * 1e3})`,
        hint: '$V_{out} = V \\times R_2 \\div (R_1 + R_2)$. Put parentheses around the bottom of the fraction.',
        solution: [
          '$V_{out} = V \\cdot \\frac{R_2}{R_1 + R_2}$. Enter each resistor with its prefix: SHIFT, then the 4 key for k.',
          'Key [[keys:' + V + ' × ' + R2 + ' SHIFT k ÷ ( ' + R1 + ' SHIFT k + ' + R2 + ' SHIFT k ) =]].',
          '$V_{out}$ = **' + U.sig(Vout, 4) + ' V**. (Without the parentheses you would get ' + U.sig((V * R2) / R1 + R2 * 1e3, 4) + ', far too big.)',
        ],
      };
    },
  });

  EL.exercise({
    id: 'calc-led-resistor',
    subcategory: SUB,
    lesson: LESSON,
    title: 'LED series resistor on the calculator',
    description: 'Find the resistor for an LED: a subtraction in parentheses, divided by a current in milliamps.',
    difficulty: 1,
    generate(rng) {
      const Vs = rng.pick([5, 9, 12]);
      const Vf = rng.pick([1.8, 2, 2.1, 3, 3.2]);
      const I = rng.pick([5, 10, 15, 20]);
      const R = (Vs - Vf) / (I * 1e-3);
      return {
        type: 'numeric',
        q: 'An LED with a forward voltage of ' + Vf + ' V runs from a ' + Vs + ' V supply at ' + I + ' mA. Use the calculator to find the series resistor.',
        answer: R,
        unit: 'Ω',
        calc: X`(${Vs}-${Vf})/${I * 1e-3}`,
        hint: '$R = (V_S - V_F) \\div I$. The subtraction comes first, so it goes in parentheses. The current goes in as ' + I + ' SHIFT m.',
        solution: [
          'The resistor drops what is left of the supply: $R = \\frac{V_S - V_F}{I}$.',
          'Key [[keys:( ' + Vs + ' − ' + Vf + ' ) ÷ ' + I + ' SHIFT m =]]. The m is above the 5 key.',
          '$R$ = **' + U.sig(R, 4) + ' Ω**. Choose the next standard value above it.',
        ],
      };
    },
  });
})();
