/* Logic — lesson: The Quine–McCluskey method (tabular minimization, prime-implicant chart, essential prime
 * implicants, dominance, Petrick’s method, don’t-cares, and why tools use heuristics such as Espresso).
 * The worked example’s tables are produced by EL.num2Kit.qm, the code behind the qm-tool stepper. */
(function () {
  'use strict';
  const N = EL.num2Kit;
  const code = (s) => '`' + s + '`';
  const NV = 4;
  const ONES = [0, 2, 3, 5, 7, 8, 10, 11, 13];
  const DCS = [15];
  const R = N.qm(NV, ONES, DCS);
  const term = (p) => N.termText(p.v, p.m, NV);
  const tex = (p) => N.termText(p.v, p.m, NV, true);

  /** Rows of one QM column: group (number of 1s), minterms, cube, check mark or prime label. */
  function colRows(j) {
    const rows = [];
    R.columns[j].groups.forEach((g) => {
      g.items.forEach((it, i) => {
        const isDc = it.mins.every((x) => DCS.includes(x));
        const pi = it.prime ? '*' + R.primes.find((p) => p === it).label : '';
        rows.push([i ? '' : String(g.ones), it.mins.join(', ') + (isDc ? ' (X)' : ''), code(N.cubeText(it.v, it.m, NV)), it.used ? '✓' : pi]);
      });
    });
    return rows;
  }
  const chartRows = R.chart.rows.map((i) => {
    const p = R.primes[i];
    return [p.label + ' = $' + tex(p) + '$' + (R.essential.includes(i) ? ' (essential)' : '')].concat(R.chart.cols.map((x) => (p.cover.includes(x) ? '×' : '')));
  });
  const C2 = N.qm(4, [0, 1, 3, 8, 10, 11], []);
  // row dominance example: after the essentials b and e, row c dominates rows a and d
  const D3 = N.qm(4, [0, 2, 3, 5, 7, 8], []);
  const d3tex = (p) => N.termText(p.v, p.m, 4, true);
  const C2chart = C2.chart.rows.map((i) => {
    const p = C2.primes[i];
    return [p.label + ' = $' + N.termText(p.v, p.m, 4, true) + '$'].concat(C2.chart.cols.map((x) => (p.cover.includes(x) ? '×' : '')));
  });

  EL.lesson({
    id: 'quine-mccluskey',
    subcategory: 'logic',
    title: 'The Quine–McCluskey method',
    summary: 'A tabular, step-by-step way to find every prime implicant and a minimal sum of products — the Karnaugh-map method written as bookkeeping, so that it works for any number of variables and can run as a program.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Find all prime implicants of a function, don’t-cares included, by grouping and combining minterms in columns',
      'Build a prime-implicant chart and pick out the essential prime implicants',
      'Reduce a chart with row and column dominance, and solve a cyclic chart with Petrick’s method',
      'Compare the method with Karnaugh maps and explain why logic-synthesis tools use heuristics such as Espresso',
    ],
    references: [
      { book: 'maini', where: 'Chapter 6, sections 6.4 Simplification Techniques and 6.5 Quine–McCluskey Tabular Method (6.5.1 Tabular Method for Multi-Output Functions)' },
      { book: 'brown', where: 'Chapter 8, section 8.4 Optimization Techniques Based on Cubical Representation (8.4.1 A Tabular Method for Minimization, 8.4.2 A Cubical Technique for Minimization, 8.4.3 Practical Considerations)' },
      { book: 'brown', where: 'Chapter 2, sections 2.11 Minimization and Karnaugh Maps and 2.12 Strategy for Minimization (prime and essential prime implicants)' },
    ],
    tags: ['Quine–McCluskey', 'tabular method', 'prime implicant', 'essential prime implicant', 'prime implicant chart', 'Petrick’s method', 'don’t-care', 'logic minimization', 'Espresso'],
    blocks: [
      {
        type: 'text',
        md:
          'A [[Karnaugh map]] works because your eyes are good at spotting rectangles of 1s. For four variables that is quick; for five it is awkward, for six it is hard, and a computer has no eyes at all. The **Quine–McCluskey method**, worked out by Willard Quine and Edward McCluskey in the 1950s, does the same job with tables: it finds the same groups by **comparing binary numbers** instead of looking at a map.\n\n' +
          'It has two halves, just like the map method in [Karnaugh maps](#lesson-karnaugh-maps): first find **every** [[Prime implicant|prime implicant]], then choose the cheapest set of them that covers all the 1s. Because each step is mechanical, it works for any number of variables, it always finds a minimal sum of products, and it is easy to program.',
      },
      { type: 'text', md: '## The one rule: merge terms that differ in one bit' },
      {
        type: 'text',
        md:
          'Two product terms that differ in a single variable — present in one, complemented in the other — merge into one term without that variable: $A\\overline{B}C + ABC = AC$. In binary, minterms 5 (`101`) and 7 (`111`) differ only in the middle bit, so they merge into `1−1`, where the **dash** marks the variable that dropped out. This is exactly what drawing a loop of two cells on a Karnaugh map means.',
      },
      {
        type: 'formula',
        tex: 'X\\,Y + X\\,\\overline{Y} = X',
        caption: 'The combining theorem behind every merge',
        where: [
          ['X', 'the variables the two terms share (the bits that are equal)'],
          ['Y', 'the one variable in which they differ; it disappears'],
        ],
      },
      {
        type: 'text',
        md:
          'Two terms that differ in exactly one bit have numbers of 1s that differ by exactly one. So if the terms are first **sorted into groups by their number of 1s**, only neighboring groups need comparing — that is what keeps the tables manageable. Terms that already contain dashes merge only if their dashes are in the **same places**: `1−01` and `1−11` give `1−−1`, but `−011` and `0−11` cannot merge.',
      },
      { type: 'text', md: '## Step 1: find all the prime implicants' },
      {
        type: 'steps',
        title: 'The tabular method',
        items: [
          { title: 'List', md: 'Write every minterm **and every don’t-care** in binary, grouped by its number of 1s (column 1).' },
          { title: 'Combine', md: 'Compare each term with each term of the next group. Wherever two differ in exactly one bit, write the merged term (dash in that bit) in the next column and put a check mark (✓) next to both.' },
          { title: 'Repeat', md: 'Do the same with the new column, grouped by number of 1s, merging only terms with dashes in the same places. The same merged term often appears twice; keep one copy.' },
          { title: 'Collect', md: 'Stop when no more merges are possible. Every term that never got a check mark is a **prime implicant**: it cannot be made any bigger.' },
        ],
      },
      {
        type: 'text',
        md: 'The worked example in this lesson is $F(A,B,C,D) = \\sum m(' + ONES.join(', ') + ') + d(' + DCS.join(', ') + ')$, with $A$ as the most significant bit. The don’t-care 15 is listed with the minterms (marked X): it can help terms grow.',
      },
      {
        type: 'table',
        head: ['1s', 'Minterm', 'Binary', ''],
        rows: colRows(0),
        caption: 'Column 1: the minterms and the don’t-care, grouped by their number of 1s. Every one of them merged with something, so each has a check mark.',
      },
      {
        type: 'table',
        head: ['1s', 'Minterms', 'Term', ''],
        rows: colRows(1),
        caption: 'Column 2: pairs. For example 0 (`0000`) and 2 (`0010`) differ only in bit C, giving `00−0`. All of these merge again, so all are checked off.',
      },
      {
        type: 'table',
        head: ['1s', 'Minterms', 'Term', ''],
        rows: colRows(2),
        caption: 'Column 3: groups of four. Each one was produced twice (for example 0,2 + 8,10 and 0,8 + 2,10); one copy is kept. Nothing here can merge, so all four are prime implicants, labeled a to d.',
      },
      {
        type: 'text',
        md: 'Reading the dashes off as missing variables: ' + R.primes.map((p) => '**' + p.label + '** = `' + N.cubeText(p.v, p.m, NV) + '` = $' + tex(p) + '$').join(', ') + '. On a Karnaugh map (rows $AB$, columns $CD$) these are exactly the four largest loops: the four corners (a), a square that wraps from the top row around to the bottom row (b), the whole column $CD = 11$ (c) and the middle square (d).',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In a combining column, which pair of terms can be merged?',
          choices: ['`1−01` and `1−00`', '`−110` and `1−10`', '`0101` and `1010`', '`11−0` and `1−11`'],
          answer: 0,
          explain: '`1−01` and `1−00` have their dash in the same place and differ only in the last bit: they merge into `1−0−`. The other pairs have dashes in different places or differ in more than one bit.',
        },
      },
      { type: 'text', md: '## Step 2: the prime-implicant chart' },
      {
        type: 'text',
        md:
          'Now choose which prime implicants to use. Draw a [[Prime implicant chart|prime-implicant chart]]: one row per prime implicant, one column per **minterm**. Don’t-cares get no column, because they need not be covered. Put a × wherever a prime implicant covers a minterm.\n\n' +
          'Look for columns with a **single ×**. That minterm can only be covered by one prime implicant, so that one must be in every solution: it is an [[Essential prime implicant|essential prime implicant]]. Take it, and cross out every column it covers.',
      },
      {
        type: 'table',
        head: ['Prime implicant'].concat(R.chart.cols.map(String)),
        rows: chartRows,
        caption: 'The chart of the example. Columns 0 and 8 have only one ×, in row a; columns 5 and 13 only one, in row d. So a and d are essential, and together they cover 0, 2, 5, 7, 8, 10 and 13.',
      },
      {
        type: 'text',
        md: 'After a and d, only minterms 3 and 11 are left. Both b and c cover both of them with two literals, so either will do: $F = ' + N.sopText(R, true) + '$, or equally $F = \\overline{B}\\,\\overline{D} + BD + CD$. A function can have more than one minimal sum of products, and the method finds them all if you keep the ties.',
      },
      {
        type: 'sim',
        id: 'qm-tool',
        params: { nv: NV, ones: ONES.join(','), dcs: DCS.join(','), stage: 0 },
        caption: 'The example in the stepper: press Step to go through the columns, the prime implicants and the chart. Then type your own function, try Random, or load the cyclic example.',
      },
      { type: 'text', md: '## When no prime implicant is essential' },
      {
        type: 'text',
        md:
          'After the essential prime implicants are taken, two simplifications shrink what is left of the chart:\n\n' +
          '* **Row dominance.** If row P covers every remaining minterm that row Q covers, and P costs no more literals, row Q can be deleted: P is at least as good.\n' +
          '* **Column dominance.** If every row that covers minterm $m_i$ also covers minterm $m_j$, then column $m_j$ can be deleted: whatever covers $m_i$ covers $m_j$ for free.\n\n' +
          'Deleting rows can create new single-× columns: these give **secondary essential** prime implicants. Repeat until the chart is empty — or until it gets stuck with no essential rows and no dominance left. Such a chart is called **cyclic**.',
      },
      {
        type: 'example',
        title: 'Row dominance and a secondary essential',
        problem: 'Choose a minimal cover for $F(A,B,C,D) = \\sum m(0, 2, 3, 5, 7, 8)$.',
        steps: [
          'Step 1 finds five prime implicants, all of them pairs: ' + D3.primes.map((p) => p.label + ' = $' + d3tex(p) + '$ (' + p.cover.join(', ') + ')').join(', ') + '.',
          'In the chart, minterm 5 has a × only in row e and minterm 8 only in row b. Both are essential; together they cover 0, 5, 7 and 8.',
          'Minterms 2 and 3 are left. Row a covers only 2 and row d covers only 3, but row c covers **both**, with the same three literals. Row c dominates rows a and d, so both are deleted.',
          'Now c is the only row left under 2 and 3: it is a secondary essential prime implicant, and the chart is empty.',
        ],
        answer: '$F = ' + N.sopText(D3, true) + '$: three terms instead of the four that a and d would need',
      },
      {
        type: 'table',
        head: ['Prime implicant'].concat(C2.chart.cols.map(String)),
        rows: C2chart,
        caption: 'A cyclic chart: $F(A,B,C,D) = \\sum m(0, 1, 3, 8, 10, 11)$. Every minterm is covered by exactly two prime implicants, and every prime implicant covers two minterms with three literals, so no row or column dominates another.',
      },
      {
        type: 'text',
        md:
          '[[Petrick’s method]] solves a cyclic chart by algebra. For each minterm, write the OR of the rows that cover it — at least one of them must be chosen. AND all these sums together and multiply out, using $X + XY = X$ to throw away any product that contains another. Every product that is left is a complete cover; pick the one with the fewest prime implicants, then the fewest literals.\n\n' +
          'For the cyclic chart: $P = (a + b)(a + c)(c + d)(b + e)(e + f)(d + f)$. Pairing the parentheses that share a letter, $(a + b)(a + c) = a + bc$, $(c + d)(d + f) = d + cf$ and $(b + e)(e + f) = e + bf$. Multiplying these out and absorbing leaves $P = ade + bcf + bcde + acef + abdf$. Two products need only three prime implicants, **ade** and **bcf**, and all six prime implicants have three literals, so there are two minimal solutions, $F = ' + N.sopText(C2, true) + '$ and $F = \\overline{A}\\,\\overline{B}\\,\\overline{C} + \\overline{B}CD + A\\overline{B}\\,\\overline{D}$.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'A prime implicant that covers only don’t-care terms must still be included in the minimal sum of products.',
          answer: false,
          explain: 'Don’t-cares need not be covered, so they have no column in the chart. A prime implicant that covers only don’t-cares covers no column and is never needed.',
        },
      },
      { type: 'text', md: '## Don’t-cares' },
      {
        type: 'text',
        md: 'Don’t-cares are used twice in two different ways. In **step 1** they are treated as 1s, so they can help terms grow: in the example, the don’t-care 15 let 5, 7, 13 grow into the four-cell group $BD$ and 3, 7, 11 into $CD$. In **step 2** they are treated as 0s that do not need covering: they get no column in the chart. This is the same rule as on a Karnaugh map — use an X when it makes a loop bigger, ignore it otherwise.',
      },
      { type: 'text', md: '## Why computers use tabular methods — and why not this one' },
      {
        type: 'compare',
        items: [
          { title: 'Karnaugh map', md: '* Visual: quick and intuitive up to 4 variables, possible for 5 or 6 with two or four maps side by side.\n* Relies on spotting groups; easy to miss one.\n* Good for understanding and for small hand designs.' },
          { title: 'Quine–McCluskey', md: '* Mechanical: the same steps for any number of variables, and it never misses a prime implicant.\n* Tedious by hand, ideal as a program.\n* Exact: with Petrick’s method it finds a true minimum.' },
        ],
      },
      {
        type: 'text',
        md:
          'Exact methods have a limit, though. The number of prime implicants can grow exponentially with the number of variables (some functions of $n$ variables have on the order of $3^{n}/n$), and choosing the cheapest cover is a hard covering problem. A circuit with dozens of inputs is far out of reach.\n\n' +
          'Logic-synthesis tools therefore use **heuristic** minimizers. The best known, **Espresso** (developed at Berkeley in the 1980s), never lists all prime implicants. It starts from any cover and repeatedly *expands* each term as far as it can, *removes* redundant terms and *reduces* terms to try a different expansion, stopping when nothing improves. The answer is not guaranteed minimal, but it is usually very close and arrives in seconds. Modern FPGA and ASIC flows go further and optimize multi-level logic, but the ideas — implicants, covers, don’t-cares — are the ones in this lesson.',
      },
      {
        type: 'keypoints',
        items: [
          'Two terms that differ in exactly one bit merge into one term with a dash: $XY + X\\overline{Y} = X$.',
          'Step 1: group minterms and don’t-cares by their number of 1s, merge neighboring groups column by column, put a check mark on every term that merges; the terms left without one are the prime implicants.',
          'Step 2: the prime-implicant chart has one column per minterm (not per don’t-care); a column with a single × gives an essential prime implicant.',
          'Row dominance, column dominance and secondary essentials shrink the chart; a chart that stays stuck is cyclic and is solved with Petrick’s method.',
          'The method is exact and mechanical, so it suits programs, but it grows exponentially; practical tools use heuristics such as Espresso.',
        ],
      },
    ],
    quiz: [
      {
        type: 'multi',
        q: 'Which pairs of terms can be merged in the Quine–McCluskey method? Select all that apply.',
        choices: ['`0110` and `0111`', '`1−01` and `1−11`', '`0101` and `1010`', '`−011` and `0−11`'],
        answer: [0, 1],
        explain: '`0110` + `0111` → `011−`; `1−01` + `1−11` → `1−−1`. `0101` and `1010` differ in all four bits; `−011` and `0−11` have their dashes in different places.',
      },
      {
        type: 'text',
        q: 'Merge the terms `1001` and `1011`. Write the result with a dash (`-`) for the eliminated bit.',
        answer: ['10-1', '10−1', '10–1'],
        explain: 'They differ only in bit C, so the merged term is **`10−1`** ($A\\overline{B}D$).',
      },
      {
        type: 'mcq',
        q: 'How many prime implicants does $F(A,B,C) = \\sum m(1, 3, 5, 6, 7)$ have?',
        choices: ['2', '3', '4', '5'],
        answer: 0,
        explain: 'Column 2 gives `0−1`, `−01`, `−11`, `1−1` and `11−`. The first four merge into `−−1` ($C$); `11−` ($AB$) cannot merge further. So there are **2** prime implicants, $C$ and $AB$ — and both are essential.',
      },
      {
        type: 'mcq',
        q: 'For $F(A,B,C,D) = \\sum m(1, 3, 4, 5, 7, 11, 15)$, how many of the prime implicants are **essential**?',
        choices: ['3', '1', '2', '4'],
        answer: 0,
        explain: 'The prime implicants are $\\overline{A}D$, $CD$ and $\\overline{A}B\\overline{C}$. Minterm 1 is covered only by $\\overline{A}D$, 11 only by $CD$ and 4 only by $\\overline{A}B\\overline{C}$: all **3** are essential, and $F = \\overline{A}D + CD + \\overline{A}B\\overline{C}$.',
      },
      {
        type: 'mcq',
        q: 'Which is the minimal sum of products of $F(A,B,C,D) = \\sum m(2, 3, 6, 7, 8, 10, 12, 14)$?',
        choices: ['$\\overline{A}C + A\\overline{D}$', '$\\overline{A}C + C\\overline{D} + A\\overline{D}$', '$C\\overline{D} + \\overline{A}C$', '$\\overline{A}C + A\\overline{C}\\,\\overline{D}$'],
        answer: 0,
        explain: 'The prime implicants are $\\overline{A}C$ (2, 3, 6, 7), $C\\overline{D}$ (2, 6, 10, 14) and $A\\overline{D}$ (8, 10, 12, 14). Minterm 3 needs $\\overline{A}C$ and minterm 8 needs $A\\overline{D}$; together they cover everything, so $C\\overline{D}$ is not needed.',
      },
      {
        type: 'mcq',
        q: '$F(A,B,C,D) = \\sum m(0, 4, 5, 7, 13, 15) + d(1, 9)$. What is the minimal sum of products?',
        choices: ['$\\overline{A}\\,\\overline{C} + BD$', '$\\overline{A}\\,\\overline{C} + \\overline{C}D + BD$', '$\\overline{C}D + BD$', '$\\overline{A}\\,\\overline{C}\\,\\overline{D} + BD$'],
        answer: 0,
        explain: 'The don’t-care 1 lets 0, 1, 4, 5 form $\\overline{A}\\,\\overline{C}$; $BD$ covers 5, 7, 13, 15. Both are essential and cover every minterm. $\\overline{C}D$ (1, 5, 9, 13) is also a prime implicant but adds nothing that is needed.',
      },
      {
        type: 'order',
        q: 'Put the Quine–McCluskey procedure in order.',
        items: [
          'Group the minterms and don’t-cares by their number of 1s',
          'Merge terms in neighboring groups, column by column, checking off each term that merges',
          'Collect the terms without a check mark: the prime implicants',
          'Build the chart of prime implicants against minterms',
          'Take the essential prime implicants, then reduce or use Petrick’s method for the rest',
        ],
        explain: 'Step 1 (grouping, merging, collecting) finds every prime implicant; step 2 (chart, essentials, reduction) chooses the cheapest cover.',
      },
      {
        type: 'mcq',
        q: 'In Petrick’s method, what does each product term of the expanded expression $P$ stand for?',
        choices: ['A set of prime implicants that together cover every minterm', 'One prime implicant', 'A minterm that is not covered', 'A don’t-care term'],
        answer: 0,
        explain: '$P$ is the AND over all minterms of “at least one of the rows covering it”. Each product in the expanded form chooses one row per minterm, so it is a complete cover; the cheapest product is the answer.',
      },
      {
        type: 'tf',
        q: 'Logic-synthesis tools run the exact Quine–McCluskey method on large functions because it always finishes quickly.',
        answer: false,
        explain: 'The number of prime implicants and the size of the covering problem grow exponentially. Tools use heuristics such as Espresso, which give near-minimal covers quickly without listing every prime implicant.',
      },
      { type: 'gen', exercise: 'qm-minimal-sop' },
    ],
  });
})();
