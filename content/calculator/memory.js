/* Calculator Skills — Lesson: Memory, variables and formulas (calc-memory): Ans, the letter keys, named
 * variables and programs on the engineering calculator; with its practice generators. */
(function () {
  'use strict';
  const U = EL.util;
  const SUB = 'calc-basics';
  const LESSON = 'calc-memory';
  const X = EL.calc.expr;
  const ohm = (r) => U.fmt(r, 'Ω', { notation: 'engineering', digits: 3 });
  const far = (c) => U.fmt(c, 'F', { notation: 'engineering', digits: 3 });
  const F = EL.calcFigs;

  /* The divider of the example, and what Ans, A and B hold after each of its four entries. */
  function storesSvg() {
    const b = F.start(720, 276, 'A voltage divider with R1, 4.7 kilohms, stored in A and R2, 10 kilohms, stored in B. A chart of four entries shows Ans changing every time, 4.7 k, 10 k, 8.163 and 3.401, while A holds 4.7 k from the first entry on and B holds 10 k from the second');
    const C = b.C;
    b.panel(8, 8, 238, 260, 'The divider');
    const xS = 52, xR = 150, yT = 62, yM = 136, yB = 210;
    b.wire([[xS, 114], [xS, yT], [xR, yT]]);
    b.wire([[xR, yB], [xS, yB], [xS, 158]]);
    b.bat(xS, 114, xS, 158);
    b.res(xR, yT, xR, yM, { len: 44, c: C.accent, w: 2.4 });
    b.res(xR, yM, xR, yB, { len: 44, c: C.analog, w: 2.4 });
    b.text(xR - 15, 96, 'R_1', { a: 'r', b: 1, sz: 14.5, c: C.accent });
    b.text(xR - 15, 114, '4.7 kΩ', { a: 'r', sz: 12.5, c: C.muted });
    b.text(xR - 15, 170, 'R_2', { a: 'r', b: 1, sz: 14.5, c: C.analog });
    b.text(xR - 15, 188, '10 kΩ', { a: 'r', sz: 12.5, c: C.muted });
    b.text(xR + 17, 104, 'in A', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(xR + 17, 196, 'in B', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.line(xR, yM, 190, yM);
    b.dot(xR, yM);
    b.term(194, yM);
    b.text(194, yM - 12, 'V_{out}', { sz: 13.5, b: 1 });
    b.text(127, 246, 'supply: 12 V, then 5 V', { sz: 12.5, c: C.muted });

    b.panel(256, 8, 456, 260, 'What each store holds after every entry');
    const cols = ['4.7k→A', '10k→B', '12×B÷(A+B)', '5×B÷(A+B)'];
    const cx = (k) => 336 + k * 93;
    cols.forEach((t, k) => b.text(cx(k) + 44, 62, t, { sz: 12.5, mono: true, raw: true }));
    b.text(270, 62, 'entry', { a: 'l', sz: 12, c: C.muted });
    const rowY = [78, 128, 178];
    ['Ans', 'A', 'B'].forEach((t, k) => b.text(270, rowY[k] + 22, t, { a: 'l', sz: 15, mono: true, b: 1, c: [C.ink, C.accent, C.analog][k] }));
    ['4.7 k', '10 k', '8.163', '3.401'].forEach((t, k) => {
      b.box(cx(k) + 3, rowY[0], 82, 34, { r: 6, c: C.muted, fill: C.panel, w: 1.4 });
      b.text(cx(k) + 44, rowY[0] + 22, t, { sz: 14, mono: true, b: 1, raw: true });
    });
    b.box(cx(0) + 3, rowY[1], 82 + 3 * 93, 34, { r: 6, c: C.accent, fill: C.accent, op: 0.14, w: 1.8 });
    for (let k = 0; k < 4; k++) b.text(cx(k) + 44, rowY[1] + 22, '4.7 k', { sz: 14, mono: true, b: 1, raw: true, c: C.accent });
    b.box(cx(0) + 3, rowY[2], 82, 34, { r: 6, c: C.muted, w: 1.2, dash: '4 3' });
    b.text(cx(0) + 44, rowY[2] + 21, 'not yet', { sz: 12, c: C.muted });
    b.box(cx(1) + 3, rowY[2], 82 + 2 * 93, 34, { r: 6, c: C.analog, fill: C.analog, op: 0.14, w: 1.8 });
    for (let k = 1; k < 4; k++) b.text(cx(k) + 44, rowY[2] + 22, '10 k', { sz: 14, mono: true, b: 1, raw: true, c: C.analog });
    b.text(270, 238, 'Ans is replaced by every new result.', { a: 'l', sz: 12.5, c: C.muted });
    b.text(270, 255, 'A and B stay until another value is stored in them.', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* A program is a formula with blanks: each call fills r and c and works the formula out. */
  function programSvg() {
    const b = F.start(720, 232, 'The program tau of r and c equals r times c. The call tau of 10 k and 4.7 micro puts 10 kilohms in r and 4.7 microfarads in c and gives 47 milliseconds; the call tau of 2.2 k and 100 n gives 220 microseconds');
    const C = b.C;
    const two = (i, j) => (ch, k) => (i.indexOf(k) >= 0 ? C.accent : j.indexOf(k) >= 0 ? C.analog : C.ink);
    b.text(360, 26, 'The saved program: a name, its inputs, and the formula', { sz: 12.5, c: C.muted });
    b.box(236, 36, 248, 44, { r: 8, c: C.ink, fill: C.panel, w: 1.8 });
    b.seq(276, 64, 'tau(r, c) = r × c', { pitch: 10.5, sz: 16, b: 1, c: two([4, 12], [7, 16]) });
    const xc = [40, 228, 440, 600];
    ['You enter', 'The inputs take these values', 'The formula is worked', 'Result'].forEach((t, k) => b.text(xc[k], 112, t, { a: 'l', sz: 12, c: C.muted }));
    b.line(36, 121, 684, 121, { c: C.line, w: 1.2 });
    const call = (y, src, i, j, r, c, work, res) => {
      b.seq(xc[0] + 4, y, src, { pitch: 8.7, sz: 14, c: two(i, j) });
      b.arrow(190, y - 5, 214, y - 5, { c: C.muted, w: 1.6, head: 7 });
      b.text(xc[1], y, 'r = ' + r, { a: 'l', sz: 13.5, b: 1, c: C.accent });
      b.text(xc[1] + 88, y, 'c = ' + c, { a: 'l', sz: 13.5, b: 1, c: C.analog });
      b.arrow(402, y - 5, 426, y - 5, { c: C.muted, w: 1.6, head: 7 });
      b.text(xc[2], y, work, { a: 'l', sz: 14, mono: true, raw: true });
      b.arrow(562, y - 5, 586, y - 5, { c: C.muted, w: 1.6, head: 7 });
      b.text(xc[3], y, res, { a: 'l', sz: 15, b: 1 });
    };
    call(152, 'tau(10k, 4.7u)', [4, 5, 6], [9, 10, 11, 12], '10 kΩ', '4.7 µF', '10 k × 4.7 µ', '47 ms');
    call(198, 'tau(2.2k, 100n)', [4, 5, 6, 7], [10, 11, 12, 13], '2.2 kΩ', '100 nF', '2.2 k × 100 n', '220 µs');
    return b.svg();
  }

  /* The LED circuit behind ledr(5, 2, 20m), and the program's two steps. */
  function ledrSvg() {
    const b = F.start(720, 262, 'A 5 volt supply, a series resistor and an LED with 2 volts across it carrying 20 milliamps. Step 1 of the program finds the 3 volts left for the resistor; step 2 divides 3 volts by 20 milliamps, 150 ohms, and picks the nearest E12 value, 150 ohms');
    const C = b.C;
    b.panel(8, 8, 282, 246, 'The circuit');
    const xS = 62, xL = 226, yT = 78, yB = 212;
    b.wire([[xS, 123], [xS, yT], [96, yT]]);
    b.res(96, yT, 196, yT, { len: 52, c: C.analog, w: 2.4 });
    b.wire([[196, yT], [xL, yT]]);
    b.led(xL, yT, xL, yB, { side: -1 });
    b.wire([[xL, yB], [xS, yB], [xS, 167]]);
    b.bat(xS, 123, xS, 167);
    b.text(xS - 20, 141, 'v_s', { a: 'r', b: 1, sz: 14 });
    b.text(xS - 20, 159, '5 V', { a: 'r', sz: 13, c: C.muted });
    b.text(146, yT - 17, 'R = ?', { b: 1, sz: 14, c: C.analog });
    b.text(146, yT + 27, 'v_r = 3 V', { sz: 13, b: 1, c: C.analog });
    b.text(xL - 20, 141, 'v_f', { a: 'r', b: 1, sz: 14 });
    b.text(xL - 20, 159, '2 V', { a: 'r', sz: 13, c: C.muted });
    b.flow(144, yB, -1, 0);
    b.text(144, yB + 24, 'i = 20 mA', { sz: 13, b: 1, c: C.analog });

    b.panel(300, 8, 412, 246, 'The two steps of ledr(5, 2, 20m)');
    b.text(316, 54, 'Inputs: vs = 5 V, vf = 2 V, i = 20 mA', { a: 'l', sz: 12.5, c: C.muted });
    b.box(314, 66, 384, 58, { c: C.line, fill: C.panel, w: 1.2 });
    b.text(328, 86, 'Step 1: the voltage left for the resistor', { a: 'l', sz: 12.5, c: C.muted });
    b.text(328, 110, 'vr = vs − vf', { a: 'l', sz: 14.5, mono: true, raw: true });
    b.text(684, 110, '5 − 2 = 3 V', { a: 'r', sz: 14, b: 1, c: C.analog });
    b.arrow(664, 126, 664, 150, { c: C.analog, w: 2, head: 7 });
    b.text(652, 142, 'vr goes on to step 2', { a: 'r', sz: 12, c: C.analog });
    b.box(314, 152, 384, 58, { c: C.line, fill: C.panel, w: 1.2 });
    b.text(328, 172, 'Step 2: Ohm’s law, then the nearest E12 value', { a: 'l', sz: 12.5, c: C.muted });
    b.text(328, 196, 'e12(vr ÷ i)', { a: 'l', sz: 14.5, mono: true, raw: true });
    b.text(684, 196, '3 V ÷ 20 mA = 150 Ω', { a: 'r', sz: 14, b: 1, c: C.accent });
    b.text(316, 236, 'The last line is the answer: 150 Ω, itself an E12 value', { a: 'l', sz: 13, b: 1 });
    return b.svg();
  }

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Memory, variables and formulas',
    summary: 'Keep values instead of retyping them: Ans, the letter keys A to F, variables with names of your own, the history tape, and programs that turn a formula into a function you can use again and again.',
    level: 'beginner',
    minutes: 20,
    objectives: [
      'Store a value in a letter with SHIFT STO and use it in later calculations',
      'Give a value a name of your own from a keyboard',
      'Bring back earlier entries and results from the history tape',
      'Save a formula as a program, with one step or several, and call it like a function',
    ],
    exercises: ['calc-mem-divider', 'calc-mem-rc-filter', 'calc-mem-branch-total'],
    tags: ['Ans', 'STO', 'variables', 'memory', 'history', 'programs', 'programmable', 'formulas'],
    blocks: [
      { type: 'text', md:
        'Retyping a number is slow and is where digits get lost. The calculator has four places that hold values for you:\n\n' +
        '- **Ans**, the last result, replaced by every [[key:=]]\n' +
        '- the **letters A to F**, which keep a value until you store another in them\n' +
        '- **variables with names of your own**, such as `r1` or `vcc`\n' +
        '- the **history tape**, which keeps every entry with its result\n\n' +
        'All of them are remembered by the browser, so they are still there tomorrow.' },
      { type: 'text', md:
        '## The letters A to F\n\n' +
        'To store, finish the entry with [[keys:SHIFT STO]] and a letter: the line reads `4.7k→A`. STO is printed above the comma key. From then on [[key:A]] stands for that value wherever you key it.' },
      { type: 'keys',
        title: 'Store two resistors, then use them twice',
        caption: 'R1 = 4.7 kΩ in A and R2 = 10 kΩ in B. The divider output for 12 V, then for 5 V, without entering a resistor again.',
        unit: 'V',
        calc: [
          { expr: '4.7e3', store: 'A', label: 'R1 into A', unit: 'Ω' },
          { expr: '10e3', store: 'B', label: 'R2 into B', unit: 'Ω' },
          { expr: '12*B/(A+B)', label: 'Output with a 12 V supply', unit: 'V' },
          { expr: '5*B/(A+B)', label: 'Output with a 5 V supply' },
        ] },
      { type: 'figure', svg: storesSvg(),
        caption: 'The divider of the example, and what each store holds after every entry. Ans is replaced by each new result. A and B keep the two resistors, so the supply voltage can change without a resistor being entered again.' },
      { type: 'text', md:
        'You can store the result of a whole calculation the same way: `1÷(2π×1k×100n)→C` works out the reactance and keeps it in C.\n\n' +
        '## Names of your own\n\n' +
        'With a keyboard, a value can have any name that starts with a letter. Type the name, `=`, and the value: `r1 = 4.7k`. Names are easier to read back than single letters, and there is no limit to how many you keep. ' +
        'The *Variables* tab in the Menu lists them all; press one to put its name in the entry line, or the × beside it to delete it.' },
      { type: 'keys',
        title: 'The same divider with names',
        unit: 'V',
        calc: [
          { run: 'r1 = 4.7k', label: 'Name the top resistor', unit: 'Ω' },
          { run: 'r2 = 10k', label: 'Name the bottom resistor', unit: 'Ω' },
          { run: '12×r2÷(r1+r2)', label: 'The output voltage' },
        ] },
      { type: 'text', md:
        '## The history tape\n\n' +
        'Open the Menu and choose *History*. Every entry is there with its result, the newest at the top. Press an entry to bring it back to the entry line and change it; press its result to use the value in what you are typing. On a keyboard, ↑ and ↓ step through the same entries.\n\n' +
        '## Programs: your own functions\n\n' +
        'When you use a formula often, save it as a **program**. A program has a name, a list of inputs in parentheses and the formula. Type it in the entry line with an equals sign and press Enter:' },
      { type: 'keys',
        title: 'A program for the RC time constant',
        caption: 'The first line saves the program. After that `tau( )` works like any built-in function, with whatever values you give it.',
        unit: 's',
        calc: [
          { run: 'tau(r, c) = r × c', label: 'Save the program' },
          { run: 'tau(10k, 4.7u)', label: 'Use it', unit: 's' },
          { run: 'tau(2.2k, 100n)', label: 'And again with other parts' },
        ] },
      { type: 'figure', svg: programSvg(),
        caption: 'A program is a formula with blanks in it. Each call fills the blanks r and c with the values in its parentheses, in that order, and works the formula out.' },
      { type: 'text', md:
        'The *Programs* tab in the Menu lists your programs together with eight examples that come with the calculator, among them `divider(vin, r1, r2)`, `xc(f, c)` for capacitive reactance, `fres(l, c)` for resonance and `ledr(vs, vf, i)` for an LED resistor. Press one to start an entry with it.' },
      { type: 'keys',
        title: 'Using a program that is already there',
        caption: 'The voltage divider example: 12 V, 10 kΩ on top, 4.7 kΩ below.',
        unit: 'V',
        calc: [{ run: 'divider(12, 10k, 4.7k)' }] },
      { type: 'text', md:
        '## Programs with several steps\n\n' +
        'For a longer method, press **New program** on the Programs tab. Give it a name and its inputs, then write one step per line. A step may store a value for the steps after it, and the last line is the answer. The example `ledr` reads:\n\n' +
        '`vr = vs − vf`\n\n`e12(vr ÷ i)`\n\n' +
        'The first step finds the voltage left for the resistor; the second applies Ohm’s law and picks the nearest E12 value. A program can also make a decision with `if(test, then, else)` and can call other programs.' },
      { type: 'keys',
        title: 'The LED resistor program',
        caption: '5 V supply, 2 V across the LED, 20 mA.',
        unit: 'Ω',
        calc: [{ run: 'ledr(5, 2, 20m)' }] },
      { type: 'figure', svg: ledrSvg(),
        caption: 'The circuit behind `ledr(5, 2, 20m)` and the program’s two steps. Step 1 stores the 3 V left for the resistor under the name vr; step 2 uses it, and the value of the last line, 150 Ω, is what the program gives back.' },
      { type: 'callout', kind: 'tip', title: 'Which one to use', md:
        'Use **Ans** to carry one result into the next step. Use a **letter or a name** for a value you need more than once. Use a **program** when it is the *formula* you need more than once.' },
      { type: 'keypoints', items: [
        '[[keys:SHIFT STO A]] at the end of an entry stores its result in A; the letters A to F have keys of their own.',
        'From a keyboard, `r1 = 4.7k` stores under any name. The Variables tab lists and deletes them.',
        'The History tab, or ↑ and ↓, brings back earlier entries and results.',
        'A program is a formula with a name and inputs: `tau(r, c) = r × c`. Several steps go on the Programs tab, one per line, with the answer last.',
      ] },
    ],
    quiz: [
      { type: 'mcq',
        q: 'Which keys store the result of the entry line in B?',
        choices: ['SHIFT STO B, then =', 'B =, then the calculation', 'Menu, then B', 'SHIFT B'],
        answer: 0,
        explain: 'STO is the copper legend above the comma key. The entry ends with →B, and = carries it out.' },
      { type: 'numeric',
        q: 'Store 3.3 kΩ in A and 6.8 kΩ in B, then use them: what is the output of a divider with A on top and B below, fed from 9 V?',
        answer: 6.059, unit: 'V', tolerance: 0.005,
        calc: [{ expr: '3.3e3', store: 'A', unit: 'Ω' }, { expr: '6.8e3', store: 'B', unit: 'Ω' }, '9*B/(A+B)'],
        explain: '9 × B ÷ (A + B) = 9 × 6.8 k ÷ 10.1 k = 6.059 V.' },
      { type: 'mcq',
        q: 'You type `fc(r, c) = 1 ÷ (2π × r × c)` and press Enter. What does `fc(10k, 100n)` give afterward?',
        choices: ['159.15 Hz, the cutoff frequency for those parts', 'An error, because r and c have no values', 'The text of the formula', '0'],
        answer: 0,
        explain: 'The line saves a program called fc with inputs r and c. Calling it puts 10 k and 100 n in their place: 1/(2π × 10 k × 100 n) = 159.15.' },
      { type: 'mcq',
        q: 'In a program with several steps, which line is the answer?',
        choices: ['The last one', 'The first one', 'The one that starts with =', 'Every line is shown in turn'],
        answer: 0,
        explain: 'Each line is one step, earlier steps can store values for later ones, and the value of the last line is what the program gives back.' },
      { type: 'numeric',
        q: 'Use the example program `divider`: what is the output for 24 V with 22 kΩ on top and 10 kΩ below?',
        answer: 7.5, unit: 'V', tolerance: 0.005, calc: [{ run: 'divider(24, 22k, 10k)' }],
        explain: 'divider(24, 22k, 10k) = 24 × 10 k ÷ 32 k = 7.5 V.' },
    ],
  });

  /* ---------- practice ---------- */
  EL.exercise({
    id: 'calc-mem-divider',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Voltage divider from stored resistors',
    description: 'Store R1 and R2 in A and B, then find the divider output.',
    difficulty: 1,
    generate(rng) {
      const V = rng.pick([5, 9, 12, 15, 24]);
      const R1 = rng.resistor(1e3, 100e3, 'E12');
      let R2;
      do { R2 = rng.resistor(1e3, 100e3, 'E12'); } while (R2 === R1);
      const Vout = (V * R2) / (R1 + R2);
      return {
        type: 'numeric',
        q: 'A divider has R1 = ' + ohm(R1) + ' on top and R2 = ' + ohm(R2) + ' below, fed from ' + V + ' V. Store R1 in A and R2 in B, then find the output voltage.',
        answer: Vout, unit: 'V',
        calc: [{ expr: X`${R1}`, store: 'A', label: 'R1 into A', unit: 'Ω' }, { expr: X`${R2}`, store: 'B', label: 'R2 into B', unit: 'Ω' }, { expr: V + '*B/(A+B)', label: '$V_{out} = V \\cdot B / (A + B)$' }],
        hint: 'End each resistor entry with SHIFT STO and its letter. Then key ' + V + ' × B ÷ ( A + B ) =.',
        solution: ['Store the two values: each entry ends with [[keys:SHIFT STO]] and the letter.', 'Key [[keys:' + V + ' × B ÷ ( A + B ) =]].', '$V_{out}$ = **' + U.sig(Vout, 4) + ' V**.'],
      };
    },
  });

  EL.exercise({
    id: 'calc-mem-rc-filter',
    subcategory: SUB,
    lesson: LESSON,
    title: 'RC filter from stored R and C',
    description: 'Store R and C, then find the cutoff frequency without entering them again.',
    difficulty: 2,
    generate(rng) {
      const R = rng.resistor(1e3, 100e3, 'E12');
      const C = rng.pick([1, 2.2, 4.7, 10, 22, 47, 100, 220, 470]) * 1e-9;
      const fc = 1 / (2 * Math.PI * R * C);
      return {
        type: 'numeric',
        q: 'A low-pass filter uses R = ' + ohm(R) + ' and C = ' + far(C) + '. Store R in A and C in B, then find the cutoff frequency.',
        answer: fc, unit: 'Hz',
        calc: [{ expr: X`${R}`, store: 'A', label: 'R into A', unit: 'Ω' }, { expr: X`${C}`, store: 'B', label: 'C into B', unit: 'F' }, { expr: '1/(2*pi*A*B)', label: '$f_c = 1 / (2\\pi R C)$' }],
        hint: '$f_c = \\frac{1}{2\\pi R C}$, keyed with the letters: 1 ÷ ( 2 × π × A × B ).',
        solution: ['Store R and C with [[keys:SHIFT STO]].', 'Key [[keys:1 ÷ ( 2 × π × A × B ) =]].', '$f_c$ = **' + U.fmt(fc, 'Hz', { notation: 'engineering', digits: 4 }) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'calc-mem-branch-total',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Total current from stored branch currents',
    description: 'Work out three branch currents, store each one, then add them.',
    difficulty: 2,
    generate(rng) {
      const V = rng.pick([5, 9, 12, 24]);
      const rs = [];
      while (rs.length < 3) { const r = rng.resistor(470, 47e3, 'E12'); if (!rs.includes(r)) rs.push(r); }
      const I = rs.reduce((s, r) => s + V / r, 0);
      return {
        type: 'numeric',
        q: 'Three resistors, ' + rs.map(ohm).join(', ') + ', are in parallel across ' + V + ' V. Find each branch current, store them in A, B and C, and add them for the total current.',
        answer: I, unit: 'A',
        calc: rs.map((r, k) => ({ expr: X`${V}/${r}`, store: 'ABC'[k], label: 'Branch ' + (k + 1) + ' into ' + 'ABC'[k], unit: 'A' })).concat([{ expr: 'A+B+C', label: 'Total current' }]),
        hint: 'Each branch is $I = V / R$. End each entry with SHIFT STO and the next letter, then key A + B + C.',
        solution: ['Each branch has the full ' + V + ' V across it: ' + rs.map((r) => U.fmt(V / r, 'A', { notation: 'engineering', digits: 3 })).join(', ') + '.', 'Key [[keys:A + B + C =]].', '$I_T$ = **' + U.fmt(I, 'A', { notation: 'engineering', digits: 4 }) + '**.'],
      };
    },
  });
})();
