/* Logic gates & Boolean algebra — lesson: Karnaugh maps and minimisation */
(function () {
  'use strict';
  const DL = EL.dlogic;

  const layout3 = DL.kmapSvg(3, (m) => 'm' + m, { showIndex: false, label: 'Three-variable Karnaugh map with the minterm number in each cell' });
  const layout4 = DL.kmapSvg(4, (m) => 'm' + m, { showIndex: false, label: 'Four-variable Karnaugh map with the minterm number in each cell' });
  const ones = [0, 2, 4, 5, 6];
  const ex3 = DL.kmapSvg(3, (m) => (ones.includes(m) ? '1' : '0'), {
    label: 'Map of F = Σm(0, 2, 4, 5, 6)',
    loops: [{ cells: [4, 5], color: 'var(--c-analog)' }],
  });

  EL.lesson({
    id: 'karnaugh-maps',
    subcategory: 'logic',
    title: 'Karnaugh maps and minimisation',
    summary: 'Turn a truth table into a map where neighbours differ in one variable, loop the 1s in the largest possible groups, and read off the minimal sum of products — with prime and essential implicants, don’t-cares and product-of-sums from the 0s.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Draw 2-, 3- and 4-variable Karnaugh maps with Gray-code ordering',
      'Group adjacent 1s, including groups that wrap around the edges, and read the product term of each group',
      'Identify prime implicants and essential prime implicants',
      'Find a minimal sum of products, using don’t-care cells to make groups larger',
      'Find a minimal product of sums by grouping the 0s',
    ],
    references: [
      { book: 'mano', where: 'Chapter 2, sections 2-4 Two-Level Circuit Optimization and 2-5 Map Manipulation (essential prime implicants, product-of-sums, don’t-cares); Chapter 1, section 1-7 Gray codes' },
      { book: 'brown', where: 'Chapter 2, sections 2.11 Minimization and Karnaugh Maps, 2.12 Strategy for Minimization, 2.13 Minimization of Product-of-Sums Forms, 2.14 Incompletely Specified Functions' },
      { book: 'hwang', where: 'Chapter 3, section 3.4 Minimization of Combinational Circuits (3.4.1 Karnaugh maps, 3.4.2 Don’t-cares)' },
    ],
    tags: ['Karnaugh map', 'K-map', 'minimisation', 'prime implicant', 'essential prime implicant', 'don’t-care', 'Gray code', 'SOP', 'POS'],
    blocks: [
      {
        type: 'text',
        md:
          'Simplifying with Boolean algebra works, but you have to *see* which terms can be combined, and it is easy to miss one or to stop too early. Almost every step that helps comes from the same fact:\n\n' +
          '$$X\\,Y + X\\,\\overline{Y} = X$$\n\n' +
          'Two product terms that are identical except for **one** variable, which appears plain in one and barred in the other, merge into one shorter term. A [[Karnaugh map]] (K-map) is a truth table redrawn so that every pair of rows that could merge like this sits **side by side**. Then simplifying becomes a visual puzzle: draw loops around neighbouring 1s.',
      },
      { type: 'text', md: '## Laying out the map' },
      {
        type: 'text',
        md:
          'Each cell of the map is one row of the truth table (one minterm). The variables are split between the rows and the columns, and — this is the key — the rows and columns are labelled in [[Gray code]] order **00, 01, 11, 10**, not in counting order. In Gray code consecutive labels differ in exactly one bit, so any two cells that touch differ in just one variable.\n\n' +
          'The map also **wraps around**: the left column (00) and the right column (10) differ in one bit too, so they count as neighbours, and so do the top and bottom rows of a 4-variable map. Imagine the map drawn on the surface of a doughnut. Even the four corner cells of a 4-variable map are mutual neighbours.',
      },
      {
        type: 'figure',
        svg: '<div style="display:flex;flex-wrap:wrap;gap:18px 34px;justify-content:center;align-items:flex-end">' + layout3 + layout4 + '</div>',
        caption: 'Where each minterm lives on a 3-variable map (rows A, columns BC) and a 4-variable map (rows AB, columns CD). Note the order 00, 01, 11, 10 — cells m3 and m2 swap places compared with counting order.',
      },
      {
        type: 'text',
        md:
          'A 2-variable map is just a 2 × 2 square (rows A, columns B). For more than four variables maps become hard to read; tools use algorithms such as Quine–McCluskey or Espresso instead, but they follow the same ideas you will learn here.',
      },
      { type: 'text', md: '## Grouping rules' },
      {
        type: 'steps',
        title: 'How to loop a Karnaugh map',
        items: [
          { title: 'Fill the map', md: 'Write a 1 in every cell where F = 1 (and 0 or leave blank elsewhere).' },
          { title: 'Loop in powers of two', md: 'A group must be a rectangle of **1, 2, 4, 8 or 16** cells — never 3, 6 or an L-shape. It may wrap around the edges.' },
          { title: 'Make every loop as large as possible', md: 'A bigger loop means a shorter term. Loops may overlap: a 1 can be used in several loops.' },
          { title: 'Use as few loops as possible', md: 'Every 1 must be inside at least one loop, but do not add a loop whose 1s are all covered already.' },
          { title: 'Read each loop as one product term', md: 'Keep the variables that have the **same value in every cell** of the loop (plain if 1, barred if 0); drop the variables that change. OR the terms together.' },
        ],
      },
      {
        type: 'formula',
        tex: '\\text{literals in the term} = n - k \\quad \\text{for a loop of } 2^{k} \\text{ cells}',
        caption: 'Each doubling of the loop removes one variable from its term',
        where: [
          ['n', 'number of variables of the map'],
          ['k', 'the loop covers $2^k$ cells'],
        ],
      },
      {
        type: 'example',
        title: 'A 3-variable map',
        problem: 'Minimise $F(A,B,C) = \\Sigma m(0, 2, 4, 5, 6)$.',
        steps: [
          'Place the 1s in cells 0, 2, 4, 5, 6 (see the map below the example).',
          'Cells 0, 4 (column BC = 00) and 2, 6 (column 10) form a block of four — the left and right columns are neighbours because the map wraps. In all four cells C = 0, while A and B change: the term is $\\overline{C}$.',
          'Cell 5 is still uncovered. Its largest loop is the pair 4–5 (row A = 1, columns 00 and 01): A = 1 and B = 0 in both, C changes → $A\\,\\overline{B}$.',
          'All 1s are covered with two loops.',
        ],
        answer: '$F = \\overline{C} + A\\,\\overline{B}$ (2 terms, 3 literals, instead of 5 terms with 15 literals in canonical form)',
      },
      {
        type: 'figure',
        svg: ex3,
        caption: 'The pair 4–5 is outlined. The group of four (C = 0) wraps from the left column to the right column — try it in the interactive map below.',
      },
      {
        type: 'sim',
        id: 'kmap',
        params: { vars: 3, ones: [0, 2, 4, 5, 6], dontcares: [] },
        caption: 'Click cells to cycle 0 → 1 → X. The loops and the minimal expression update instantly; press **Step** to see the solution built one loop at a time, with the reason for each choice.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'In a 4-variable map a loop covers 4 cells. How many literals does its product term have?',
          answer: 2,
          tolerance: 1e-6,
          calc: { expr: '4-log(4)/log(2)', label: '4 variables minus log₂ 4 = 2 that drop out' },
          explain: '$2^k = 4$ means $k = 2$ variables drop out; $4 - 2 = 2$ literals remain.',
        },
      },
      { type: 'text', md: '## Prime and essential prime implicants' },
      {
        type: 'text',
        md:
          'Some vocabulary makes the method precise:\n\n' +
          '* An **implicant** is any valid loop (a product term that is 1 only where F is 1 or don’t-care).\n' +
          '* A **[[Prime implicant|prime implicant]]** is a loop that cannot be made any larger. Only prime implicants are worth using.\n' +
          '* An **[[Essential prime implicant|essential prime implicant]]** is a prime implicant that covers at least one 1 that **no other** prime implicant covers. It must appear in every minimal solution.\n\n' +
          'This suggests a safe order of work: find all prime implicants, take all the essential ones, then cover whatever 1s are left with as few (and as large) of the remaining prime implicants as possible.',
      },
      {
        type: 'example',
        title: 'Essential prime implicants on a 4-variable map',
        problem: 'Minimise $F(A,B,C,D) = \\Sigma m(0, 1, 2, 5, 6, 7, 8, 9, 10, 14)$.',
        steps: [
          'The prime implicants are $\\overline{B}\\,\\overline{C}$ (cells 0, 1, 8, 9 — wrapping top to bottom), $\\overline{B}\\,\\overline{D}$ (the four corners 0, 2, 8, 10), $C\\,\\overline{D}$ (column CD = 10: cells 2, 6, 10, 14), and three pairs: $\\overline{A}\\,\\overline{C}\\,D$ (1, 5), $\\overline{A}\\,B\\,D$ (5, 7) and $\\overline{A}\\,B\\,C$ (6, 7).',
          'Cell 9 is covered only by $\\overline{B}\\,\\overline{C}$, so that group is essential.',
          'Cell 14 is covered only by $C\\,\\overline{D}$, so that group is essential too.',
          'The essential groups cover 0, 1, 2, 6, 8, 9, 10, 14. Still uncovered: 5 and 7.',
          '$\\overline{A}\\,B\\,D$ covers both 5 and 7 with one term; any other choice needs two. $\\overline{B}\\,\\overline{D}$ is a prime implicant but is not needed at all.',
        ],
        answer: '$F = \\overline{B}\\,\\overline{C} + C\\,\\overline{D} + \\overline{A}\\,B\\,D$',
      },
      {
        type: 'sim',
        id: 'kmap',
        params: { vars: 4, ones: [0, 1, 2, 5, 6, 7, 8, 9, 10, 14], dontcares: [] },
        caption: 'The same function. The loop list marks essential prime implicants with ★. Press **Step** to follow the procedure: essentials first, then the cheapest cover of what is left.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In a 4-variable map (rows AB, columns CD in Gray order), which pair of cells are neighbours?',
          choices: ['m0 and m8', 'm0 and m5', 'm3 and m4', 'm5 and m10'],
          answer: 0,
          explain: 'm0 = 0000 and m8 = 1000 differ only in A — they are in the top and bottom rows of the same column, which touch because the map wraps. The other pairs differ in two or more bits.',
        },
      },
      { type: 'text', md: '## Don’t-care conditions' },
      {
        type: 'text',
        md:
          'Sometimes certain input combinations **never happen**, or we simply do not care what the output is for them. A classic case is a circuit fed with a decimal digit in BCD code: the four-bit inputs 1010 to 1111 (10–15) never occur. Such cells are marked **X** — [[Don’t-care|don’t-cares]] — and listed separately as $d(\\ldots)$.\n\n' +
          'An X may be treated as 1 or as 0, **whichever helps**. Include it in a loop when that makes the loop bigger; ignore it otherwise. A loop made only of X cells is pointless — X cells never need covering.',
      },
      {
        type: 'example',
        title: 'Detecting a BCD digit of 5 or more',
        problem: 'Inputs ABCD carry one BCD digit (0–9). Design F = 1 when the digit is 5 or more: $F = \\Sigma m(5, 6, 7, 8, 9) + d(10, 11, 12, 13, 14, 15)$.',
        steps: [
          'Without don’t-cares: 8 and 9 pair as $A\\,\\overline{B}\\,\\overline{C}$; 5 and 7 as $\\overline{A}\\,B\\,D$; 6 and 7 as $\\overline{A}\\,B\\,C$ — 3 terms, 9 literals.',
          'Treat the X cells as 1 where useful. Rows AB = 11 and 10 (cells 8–15) form a block of eight: the term is just $A$.',
          'Cells 5, 7, 13, 15 form a square: $B\\,D$. Cells 6, 7, 14, 15 form another: $B\\,C$.',
          'Every 1 is covered; the X cells did not need to be.',
        ],
        answer: '$F = A + B\\,D + B\\,C$ (3 terms, 5 literals)',
      },
      {
        type: 'sim',
        id: 'kmap',
        params: { vars: 4, ones: [5, 6, 7, 8, 9], dontcares: [10, 11, 12, 13, 14, 15] },
        caption: 'Try turning the X cells into 0s (click them twice) and see how much larger the expression becomes.',
      },
      { type: 'text', md: '## Product of sums: loop the 0s' },
      {
        type: 'text',
        md:
          'To get a minimal POS form, use the same map but loop the **0s**. The loops of 0s give a minimal SOP for the complement $\\overline{F}$. Applying De Morgan to that expression turns every product into a sum with inverted literals, giving F as a product of sums. A short cut when reading a loop of 0s directly: a variable that is 0 throughout the loop appears **plain** in the sum, a variable that is 1 appears **barred**.',
      },
      {
        type: 'example',
        title: 'POS of the 3-variable example',
        problem: 'Find a minimal product of sums for $F = \\Sigma m(0, 2, 4, 5, 6)$.',
        steps: [
          'The 0s are in cells 1, 3, 7.',
          'Loop 1 and 3 (A = 0, C = 1, B changes): $\\overline{A}\\,C$. Loop 3 and 7 (B = 1, C = 1, A changes): $B\\,C$.',
          'So $\\overline{F} = \\overline{A}\\,C + B\\,C$.',
          'De Morgan: $F = \\overline{\\overline{A}\\,C + B\\,C} = (A + \\overline{C})(\\overline{B} + \\overline{C})$.',
        ],
        answer: '$F = (A + \\overline{C})(\\overline{B} + \\overline{C})$ — 2 sums, 4 literals (the SOP had 3 literals, so here SOP is cheaper)',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Try it in the map',
        md: 'In any of the maps above switch **Cover** to *0s → POS*. The sim loops the zeros and shows the product-of-sums result next to its cost, so you can compare SOP and POS for the same function.',
      },
      {
        type: 'keypoints',
        items: [
          'A Karnaugh map is a truth table arranged in Gray-code order (00, 01, 11, 10) so that touching cells differ in one variable; the edges wrap around.',
          'Loop 1s in rectangles of 1, 2, 4, 8 or 16 cells, as large and as few as possible; loops may overlap and wrap.',
          'A loop of $2^k$ cells in an $n$-variable map gives a term with $n - k$ literals: keep the variables that do not change.',
          'Prime implicant = loop that cannot grow. Essential prime implicant = the only loop covering some 1; it is always in the answer.',
          'Don’t-cares (X) may be used as 1s to enlarge loops, but never have to be covered.',
          'Loop the 0s to get $\\overline{F}$ in SOP form; De Morgan then gives F as a product of sums.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why are the columns of a 4-variable Karnaugh map labelled 00, 01, 11, 10 instead of 00, 01, 10, 11?',
        choices: [
          'So that neighbouring cells differ in exactly one variable',
          'Because the map must be read from right to left',
          'So that the minterm numbers increase along each row',
          'To make the map symmetric about its centre',
        ],
        answer: 0,
        explain: 'Gray order changes one bit per step (including from 10 back to 00), so touching cells are always candidates for $X\\,Y + X\\,\\overline{Y} = X$.',
      },
      {
        type: 'tf',
        q: 'A group of six adjacent 1s can be looped as a single term.',
        answer: false,
        explain: 'Loops must contain a power of two cells (1, 2, 4, 8, 16). Six 1s need at least two overlapping loops, for example two groups of four.',
      },
      {
        type: 'numeric',
        q: 'A loop of 8 cells in a 4-variable map produces a term with how many literals?',
        answer: 1,
        tolerance: 1e-6,
        calc: { expr: '4-log(8)/log(2)', label: '4 variables minus log₂ 8 = 3 that drop out' },
        explain: '$8 = 2^3$, so three variables drop out: $4 - 3 = 1$ literal (for example just $A$).',
      },
      {
        type: 'text',
        q: 'In a 4-variable map (variables A, B, C, D), a loop covers cells m5, m7, m13 and m15. Write its product term.',
        answer: ['BD', 'B·D', 'B D', 'B.D', 'B*D', 'DB', 'D·B'],
        explain: 'Binary: 0101, 0111, 1101, 1111. B = 1 and D = 1 in all four; A and C change. The term is $B\\,D$.',
      },
      {
        type: 'multi',
        q: 'Which statements about don’t-care cells (X) are true? Select all that apply.',
        choices: [
          'An X may be included in a loop if it makes the loop larger',
          'Every X must be covered by some loop',
          'An X can be treated as 1 in one loop of the SOP solution and left out of the others',
          'Don’t-cares can only appear in 4-variable maps',
        ],
        answer: [0, 2],
        explain: 'Don’t-cares are optional: use them where they help, ignore them elsewhere. They never need covering and can occur in maps of any size.',
      },
      {
        type: 'match',
        q: 'Match each term with its meaning.',
        pairs: [
          ['Implicant', 'Any valid loop of 1s (and Xs)'],
          ['Prime implicant', 'A loop that cannot be made larger'],
          ['Essential prime implicant', 'The only prime implicant covering some 1'],
          ['Don’t-care', 'A cell whose output value does not matter'],
        ],
        explain: 'Minimal solutions use only prime implicants and always include all the essential ones.',
      },
      {
        type: 'order',
        q: 'Put the steps of the K-map minimisation procedure in order.',
        items: [
          'Plot the 1s (and Xs) of the function on the map',
          'Find all prime implicants',
          'Select the essential prime implicants',
          'Cover the remaining 1s with as few other prime implicants as possible',
          'Write the OR of the selected terms',
        ],
        explain: 'Essentials first — they are compulsory — then the cheapest cover of whatever is left.',
      },
      {
        type: 'mcq',
        q: 'Looping the 0s of a map gives $\\overline{F} = A\\,\\overline{B} + C$. What is F as a product of sums?',
        choices: ['$(\\overline{A} + B)\\,\\overline{C}$', '$(A + \\overline{B})\\,C$', '$\\overline{A}\\,B + \\overline{C}$', '$(\\overline{A} + B) + \\overline{C}$'],
        answer: 0,
        explain: 'De Morgan: $F = \\overline{A\\,\\overline{B} + C} = \\overline{A\\,\\overline{B}}\\cdot\\overline{C} = (\\overline{A} + B)\\,\\overline{C}$.',
      },
      { type: 'gen', exercise: 'kmap-term-count' },
      { type: 'gen', exercise: 'simplify-sop' },
    ],
  });
})();
