/* Labs for Digital → Logic gates & Boolean algebra. */
(function () {
  'use strict';
  const EL = window.EL;

  const sameSet = (a, b) => {
    const x = (a || []).slice().sort((p, q) => p - q);
    const y = (b || []).slice().sort((p, q) => p - q);
    return x.length === y.length && x.every((v, i) => v === y[i]);
  };
  const rows2 = (prefix, label, vals) =>
    ['00', '01', '10', '11'].map((ab, i) => ({ key: prefix + ab, label: label + ' for A = ' + ab[0] + ', B = ' + ab[1], expect: vals[i], tolerance: 0 }));

  /* ------------------------------------------------------------------ gate lab */
  EL.lab({
    id: 'logic-gate-lab',
    subcategory: 'logic',
    lesson: 'logic-gates',
    title: 'Discovering truth tables and NAND universality',
    level: 'beginner',
    minutes: 20,
    intro:
      'Treat each gate as an unknown black box: try every input combination, write down what comes out, and build its truth table yourself — the playground keeps its truth table hidden until the end. Then use what you found to show that a NAND gate can stand in for other gates — the reason NAND is called a universal gate.',
    objectives: [
      'Find the truth tables of AND and NAND by systematic testing',
      'Show that a NAND gate with its inputs tied together is an inverter',
      'Explain how NAND gates alone can build AND and OR',
      'Discover the odd-parity behaviour of a 3-input XOR',
    ],
    equipment: ['Gate playground (logic gates with switches and an output LED)', 'Pencil and paper for the tables'],
    sim: { id: 'gate-playground', params: { gate: 'AND', n: 2, inputs: [0, 0], switches: true, table: false } },
    steps: [
      {
        title: 'Set up a 2-input AND gate',
        md: 'Select the **AND** gate with **2** inputs. Keep the switch model visible: it shows the same gate as two switches in series with a lamp.',
        check: { all: [{ key: 'gate', op: 'eq', value: 'AND' }, { key: 'n', op: 'eq', value: 2 }] },
        apply: { gate: 'AND', n: 2 },
        hint: 'Use the Gate buttons under the drawing and the Inputs selector.',
      },
      {
        title: 'Build the AND truth table',
        md: 'Step through all four input combinations — 00, 01, 10, 11 — by clicking the input pills (or the A/B buttons). For each one, record the output **Y** (0 or 1).',
        record: rows2('and', 'AND: Y', [0, 0, 0, 1]),
        hint: 'Work in binary counting order so you do not miss a row. The LED is lit when Y = 1.',
      },
      {
        title: 'Switch to NAND',
        md: 'Now select the **NAND** gate, still with 2 inputs. In the switch model the switches now sit *across* the lamp: closing both of them in series shorts it out.',
        check: { all: [{ key: 'gate', op: 'eq', value: 'NAND' }, { key: 'n', op: 'eq', value: 2 }] },
        apply: { gate: 'NAND', n: 2 },
      },
      {
        title: 'Build the NAND truth table',
        md: 'Test all four combinations again and record Y.',
        record: rows2('nand', 'NAND: Y', [1, 1, 1, 0]),
      },
      {
        title: 'Compare the two tables',
        md: 'Put your two columns side by side.',
        table: {
          rows: [
            ['AND, A = 0, B = 0', 'and00', ''], ['NAND, A = 0, B = 0', 'nand00', ''],
            ['AND, A = 1, B = 1', 'and11', ''], ['NAND, A = 1, B = 1', 'nand11', ''],
          ],
        },
        question: {
          type: 'mcq',
          q: 'How is the NAND column related to the AND column?',
          choices: ['Every bit is inverted', 'It is the same column', 'It is the AND column shifted by one row', 'It only differs in the row A = 0, B = 0'],
          answer: 0,
          explain: 'NAND = NOT(AND): each output bit is the opposite of the AND output for the same inputs.',
        },
      },
      {
        title: 'A NAND with its inputs tied together',
        md: 'Imagine A and B joined into a single input X, so that they are always equal. Set **A = B = 0** and then **A = B = 1**, and record Y each time.',
        record: [
          { key: 'tie0', label: 'Tied NAND: Y with A = B = 0', expect: 1, tolerance: 0 },
          { key: 'tie1', label: 'Tied NAND: Y with A = B = 1', expect: 0, tolerance: 0 },
        ],
        hint: 'Only the rows 00 and 11 of the NAND table can occur when the inputs are tied.',
      },
      {
        title: 'NAND is universal',
        md: 'With tied inputs the NAND behaves as $Y = \\overline{X \\cdot X} = \\overline{X}$ — an inverter. Since you now have NOT and NAND, you also have AND (a NAND followed by a NAND-inverter). OR follows from De Morgan: $A + B = \\overline{\\overline{A}\\cdot\\overline{B}}$.',
        question: {
          type: 'mcq',
          q: 'How do you build a 2-input **OR** gate from 2-input NAND gates only?',
          choices: [
            'Invert A and B with two NANDs (inputs tied), then feed both results into a third NAND',
            'Feed A and B into one NAND, then invert its output with a second NAND',
            'Feed A and B into one NAND and use its output directly',
            'It is impossible — OR needs a NOR gate',
          ],
          answer: 0,
          explain: '$\\overline{\\overline{A}\\cdot\\overline{B}} = A + B$ by De Morgan’s theorem: three NAND gates. One NAND followed by a NAND-inverter builds AND, and a single NAND used directly is just NAND.',
        },
      },
      {
        title: 'How many NANDs for an AND?',
        md: 'One more count before moving on.',
        question: {
          type: 'numeric',
          q: 'What is the smallest number of 2-input NAND gates that can make a 2-input **AND** gate?',
          answer: 2,
          tolerance: 1e-6,
          placeholder: 'a whole number',
          explain: 'One NAND computes $\\overline{A\\,B}$; a second NAND with tied inputs inverts it back to $A\\,B$.',
        },
      },
      {
        title: 'A 3-input XOR',
        md: 'Select the **XOR** gate and give it **3** inputs. Its truth table has 8 rows.',
        check: { all: [{ key: 'gate', op: 'eq', value: 'XOR' }, { key: 'n', op: 'eq', value: 3 }] },
        apply: { gate: 'XOR', n: 3 },
      },
      {
        title: 'Count the 1s',
        md: 'Toggle A, B and C through all 8 combinations (000, 001 … 111). Count in how many of them the output is 1, and note the output for A = B = C = 1.',
        record: [
          { key: 'xorOnes', label: '3-input XOR: rows with Y = 1', expect: 4, tolerance: 0 },
          { key: 'xor111', label: '3-input XOR: Y for A = B = C = 1', expect: 1, tolerance: 0 },
        ],
      },
      {
        title: 'What does a multi-input XOR detect?',
        md: 'Look at which rows give Y = 1. You can now press **Show the truth table** in the side panel to check all your findings.',
        question: {
          type: 'tf',
          q: 'A 3-input XOR outputs 1 exactly when an **odd** number of its inputs are 1.',
          answer: true,
          explain: 'The 1-rows are 001, 010, 100 (one input high) and 111 (three inputs high). That is why XOR gates are used to generate and check parity bits.',
        },
      },
    ],
    conclusion:
      'You found the truth tables by experiment instead of memorising them, saw that NAND is AND with every output inverted, and built an inverter from a single NAND. Because NOT, AND and OR can all be made from NAND gates, **any** logic function can be built from NAND gates alone. Finally, the multi-input XOR turned out to be an odd-parity detector.',
  });

  /* ------------------------------------------------------------------ K-map lab */
  const F1 = [0, 2, 5, 7, 8, 10, 13, 15];
  const F2 = { ones: [1, 3, 7, 11, 15], dc: [0, 2, 5] };
  const F3 = [0, 2, 4, 5, 6];

  EL.lab({
    id: 'kmap-lab',
    subcategory: 'logic',
    lesson: 'karnaugh-maps',
    title: 'Minimising functions with a Karnaugh map',
    level: 'intermediate',
    minutes: 25,
    intro:
      'Enter functions into an interactive Karnaugh map, find their minimal sum-of-products form and measure the cost of each solution in **terms** (AND gates) and **literals** (gate inputs). You will see wrap-around groups, the effect of don’t-care cells, and how a product of sums is found from the zeros.',
    objectives: [
      'Enter a function given as Σm(…) and d(…) into a K-map',
      'Find the minimal SOP and count its terms and literals',
      'Use don’t-cares to enlarge groups and identify essential prime implicants',
      'Find a minimal POS by grouping the 0s and compare its cost with the SOP',
    ],
    equipment: ['Interactive Karnaugh map (2–4 variables)', 'Paper for your own loops'],
    sim: { id: 'kmap', params: { vars: 4, ones: [], dontcares: [], mode: 'sop' } },
    steps: [
      {
        title: 'Enter the first function',
        md: 'Enter $F(A,B,C,D)$ = Σm(0, 2, 5, 7, 8, 10, 13, 15) on the **4-variable** map. Click the cells (each click cycles 0 → 1 → X), or type the list into **Load a function** and press **Load**.',
        check: (s) => s.vars === 4 && sameSet(s.ones, F1) && sameSet(s.dontcares, []),
        apply: { vars: 4, mode: 'sop', ones: F1, dontcares: [] },
        hint: 'Cell numbers are printed in the corner of each cell. Rows are AB and columns are CD, both in the order 00, 01, 11, 10.',
      },
      {
        title: 'Find the minimal SOP',
        md: 'Before looking at the answer panel, try to loop the 1s yourself on paper. Then read the minimal SOP and record its cost.',
        record: [
          { key: 'f1Terms', label: 'Function 1: product terms', expect: 2, tolerance: 0 },
          { key: 'f1Lits', label: 'Function 1: literals', expect: 4, tolerance: 0 },
        ],
        hint: 'The four corner cells form one group, and the four cells in the middle (5, 7, 13, 15) form another.',
      },
      {
        title: 'Reading the loops',
        md: 'Look at the group of the four corner cells.',
        question: {
          type: 'mcq',
          q: 'What is the minimal SOP of Σm(0, 2, 5, 7, 8, 10, 13, 15)?',
          choices: [
            '$\\overline{B}\\,\\overline{D} + B\\,D$',
            '$\\overline{A}\\,\\overline{D} + A\\,D$',
            '$\\overline{B}\\,D + B\\,\\overline{D}$',
            '$\\overline{A}\\,\\overline{B}\\,\\overline{D} + A\\,\\overline{B}\\,\\overline{D} + B\\,D$',
          ],
          answer: 0,
          explain: 'The corners (0, 2, 8, 10) all have B = 0 and D = 0 → $\\overline{B}\\,\\overline{D}$; the centre square (5, 7, 13, 15) has B = 1 and D = 1 → $B\\,D$. The function is 1 when B = D: it is $\\overline{B \\oplus D}$. The three-term answer describes the same function but is not minimal: its first two terms merge into $\\overline{B}\\,\\overline{D}$.',
        },
      },
      {
        title: 'A function with don’t-cares',
        md: 'Clear the map and enter $F$ = Σm(1, 3, 7, 11, 15) + d(0, 2, 5). Cells 0, 2 and 5 must show **X**.',
        check: (s) => s.vars === 4 && sameSet(s.ones, F2.ones) && sameSet(s.dontcares, F2.dc),
        apply: { vars: 4, mode: 'sop', ones: F2.ones, dontcares: F2.dc },
        hint: 'In the Load box, put 1, 3, 7, 11, 15 in Minterms and 0, 2, 5 in Don’t-cares.',
      },
      {
        title: 'Record the cost',
        md: 'Read the minimal SOP. Notice which X cells the loops use and which they ignore.',
        record: [
          { key: 'f2Terms', label: 'Function 2 (with don’t-cares): product terms', expect: 2, tolerance: 0 },
          { key: 'f2Lits', label: 'Function 2 (with don’t-cares): literals', expect: 4, tolerance: 0 },
        ],
      },
      {
        title: 'Essential prime implicants',
        md: 'The loop list marks essential prime implicants with ★. Press **Step** to see the reasoning.',
        question: {
          type: 'numeric',
          q: 'How many **essential** prime implicants does Σm(1, 3, 7, 11, 15) + d(0, 2, 5) have?',
          answer: 1,
          tolerance: 1e-6,
          placeholder: 'a whole number',
          explain: 'The prime implicants are $C\\,D$ (3, 7, 11, 15), $\\overline{A}\\,\\overline{B}$ (0–3) and $\\overline{A}\\,D$ (1, 3, 5, 7). Only $C\\,D$ is essential — cells 11 and 15 are in no other group. Minterm 1 can be covered by either of the other two, so $C\\,D + \\overline{A}\\,\\overline{B}$ and $C\\,D + \\overline{A}\\,D$ are equally good minimal answers.',
        },
      },
      {
        title: 'Product of sums from the zeros',
        md: 'Switch to **3 variables**, enter $F$ = Σm(0, 2, 4, 5, 6) and set **Cover** to *0s → POS*.',
        check: (s) => s.vars === 3 && sameSet(s.ones, F3) && sameSet(s.dontcares, []) && s.mode === 'pos',
        apply: { vars: 3, mode: 'pos', ones: F3, dontcares: [] },
      },
      {
        title: 'Record the POS cost',
        md: 'The loops now surround the 0s (cells 1, 3 and 7). Record the cost of the product of sums.',
        record: [
          { key: 'f3Sums', label: 'Function 3, POS: sum terms', expect: 2, tolerance: 0 },
          { key: 'f3Lits', label: 'Function 3, POS: literals', expect: 4, tolerance: 0 },
        ],
      },
      {
        title: 'SOP or POS?',
        md: 'Switch **Cover** back to *1s → SOP* and compare.',
        question: {
          type: 'mcq',
          q: 'For Σm(0, 2, 4, 5, 6), which two-level form is cheaper?',
          choices: [
            'SOP: $\\overline{C} + A\\,\\overline{B}$ with 3 literals',
            'POS: $(A + \\overline{C})(\\overline{B} + \\overline{C})$ with 4 literals',
            'Both cost exactly the same',
            'Neither: the canonical form is already minimal',
          ],
          answer: 0,
          explain: 'The SOP needs 3 literals (a single-literal term plus a 2-literal term); the POS needs 4. Which form wins depends on the function, so it is worth trying both.',
        },
      },
    ],
    conclusion:
      'A Karnaugh map turns simplification into spotting rectangles: wrap-around groups like the four corners give very short terms, don’t-cares let groups grow, and the essential prime implicants are the loops you cannot do without. Looping the 0s gives the product-of-sums form, which is sometimes cheaper and sometimes not — so compare both.',
  });
})();
