/* Logic gates & Boolean algebra — lesson: Karnaugh maps and minimization */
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

  /* Stage 8: five- and six-variable maps, drawn as 4-variable maps side by side (raw SVG, theme colors). */
  const G2 = ['00', '01', '11', '10'];
  const T = (x, y, t, o = {}) =>
    '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.anchor || 'middle') + '" style="font:' + (o.weight || 500) + ' ' + (o.size || 12) + 'px ' + (o.mono ? 'var(--font-mono)' : 'var(--font-body)') + ';fill:' + (o.color || 'var(--c-ink)') + '">' + t + '</text>';
  const bar = (v) => '<tspan style="text-decoration:overline">' + v + '</tspan>';
  /** One 4 × 4 map: rows rv, columns cv in Gray order. cell(r, c) → {text, idx, hi}. loops: [{r0, r1, c0, c1, color, ins}] */
  function grid(x0, y0, cs, title, rv, cv, cell, loops, o = {}) {
    let s = T(x0 + 2 * cs, y0 - (o.small ? 26 : 32), title, { size: o.small ? 12 : 13.5, weight: 700, color: 'var(--c-accent)' });
    s += T(x0 - 6, y0 - 6, rv + '\\' + cv, { anchor: 'end', size: o.small ? 9 : 10.5, weight: 600, color: 'var(--c-muted)', mono: true });
    for (let i = 0; i < 4; i++) {
      s += T(x0 + i * cs + cs / 2, y0 - 6, G2[i], { size: o.small ? 9.5 : 11, mono: true, color: 'var(--c-muted)' });
      s += T(x0 - 6, y0 + i * cs + cs / 2 + 4, G2[i], { anchor: 'end', size: o.small ? 9.5 : 11, mono: true, color: 'var(--c-muted)' });
    }
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const k = cell(r, c);
        const x = x0 + c * cs;
        const y = y0 + r * cs;
        s += '<rect x="' + x + '" y="' + y + '" width="' + cs + '" height="' + cs + '" style="fill:' + (k.text === '1' ? 'var(--c-panel)' : 'none') + ';stroke:var(--c-line);stroke-width:1.1"/>';
        if (k.idx != null) s += T(x + 3, y + 10, String(k.idx), { anchor: 'start', size: 8.5, color: 'var(--c-muted)' });
        if (k.text) s += T(x + cs / 2, y + cs / 2 + 6, k.text, { size: o.small ? 13 : 16, weight: 700, mono: true, color: 'var(--c-digital)' });
      }
    }
    s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + 4 * cs + '" height="' + 4 * cs + '" style="fill:none;stroke:var(--c-ink);stroke-opacity:.55;stroke-width:1.4"/>';
    loops.forEach((l) => {
      const ins = l.ins || 4;
      s += '<rect x="' + (x0 + l.c0 * cs + ins) + '" y="' + (y0 + l.r0 * cs + ins) + '" width="' + ((l.c1 - l.c0 + 1) * cs - 2 * ins) + '" height="' + ((l.r1 - l.r0 + 1) * cs - 2 * ins) + '" rx="10" style="fill:none;stroke:' + l.color + ';stroke-width:2.4"/>';
    });
    return s;
  }
  const dblArrow = (x1, y1, x2, y2, col) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const hd = 7;
    const head = (x, y, d) => '<polygon points="' + x + ',' + y + ' ' + (x - d * hd * Math.cos(a - 0.4)) + ',' + (y - d * hd * Math.sin(a - 0.4)) + ' ' + (x - d * hd * Math.cos(a + 0.4)) + ',' + (y - d * hd * Math.sin(a + 0.4)) + '" style="fill:' + col + '"/>';
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="stroke:' + col + ';stroke-width:1.5;stroke-dasharray:5 4"/>' + head(x2, y2, 1) + head(x1, y1, -1);
  };
  const ones5 = [0, 1, 5, 7, 13, 15, 16, 17, 21, 23, 29, 30, 31];
  function map5Svg() {
    const cs = 38;
    const W = 600;
    const H = 300;
    const cell = (a) => (r, c) => {
      const m = a * 16 + parseInt(G2[r] + G2[c], 2);
      return { text: ones5.includes(m) ? '1' : '', idx: m };
    };
    const ce = { r0: 1, r1: 2, c0: 1, c1: 2, color: 'var(--c-accent)', ins: 3 };
    const bcd = { r0: 0, r1: 0, c0: 0, c1: 1, color: 'var(--c-good)', ins: 4 };
    const abcd = { r0: 2, r1: 2, c0: 2, c1: 3, color: 'var(--c-warn)', ins: 7 };
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="Five-variable Karnaugh map drawn as two four-variable maps for A = 0 and A = 1, with rows BC and columns DE, and three loops: C E covering the same 2 by 2 block on both maps, B-bar C-bar D-bar covering the same pair on both maps, and A B C D covering two cells on the A = 1 map only">';
    s += grid(70, 62, cs, 'A = 0', 'BC', 'DE', cell(0), [ce, bcd]);
    s += grid(380, 62, cs, 'A = 1', 'BC', 'DE', cell(1), [ce, bcd, abcd]);
    s += dblArrow(70 + 4 * cs + 10, 62 + 2 * cs, 380 - 46, 62 + 2 * cs, 'var(--c-muted)');
    s += T((70 + 4 * cs + 380 - 36) / 2, 62 + 2 * cs - 10, 'same cell', { size: 11, color: 'var(--c-muted)' });
    s += T((70 + 4 * cs + 380 - 36) / 2, 62 + 2 * cs + 20, '= neighbors', { size: 11, color: 'var(--c-muted)' });
    // legend
    const ly = 62 + 4 * cs + 34;
    const leg = [['var(--c-accent)', 'C E', '8 cells, both maps'], ['var(--c-good)', bar('B') + ' ' + bar('C') + ' ' + bar('D'), '4 cells, both maps'], ['var(--c-warn)', 'A B C D', '2 cells, A = 1 only']];
    leg.forEach((l, i) => {
      const x = 40 + i * 190;
      s += '<rect x="' + x + '" y="' + (ly - 11) + '" width="22" height="14" rx="5" style="fill:none;stroke:' + l[0] + ';stroke-width:2.4"/>';
      s += T(x + 30, ly, l[1], { anchor: 'start', size: 13, weight: 700, mono: true });
      s += T(x + 30, ly + 17, l[2], { anchor: 'start', size: 11, color: 'var(--c-muted)' });
    });
    return s + '</svg>';
  }
  function map6Svg() {
    const cs = 24;
    const W = 470;
    const H = 372;
    const pos = { '00': [70, 60], '01': [300, 60], '10': [70, 252], '11': [300, 252] };
    const target = [1, 2]; // CD = 01, EF = 11
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="Six-variable Karnaugh map drawn as four four-variable maps for AB = 00, 01, 10 and 11 arranged in a square; maps side by side or one above the other differ in one variable and are neighbors, maps on a diagonal are not; the same cell CD = 01, EF = 11 is looped on all four maps">';
    Object.keys(pos).forEach((ab) => {
      const [x, y] = pos[ab];
      const cell = (r, c) => (r === target[0] && c === target[1] ? { text: '1' } : { text: '' });
      s += grid(x, y, cs, 'AB = ' + ab, 'CD', 'EF', cell, [{ r0: target[0], r1: target[0], c0: target[1], c1: target[1], color: 'var(--c-accent)', ins: 2 }], { small: true });
    });
    const mid = (k, d) => pos[k][d] + 2 * cs;
    s += dblArrow(70 + 4 * cs + 10, mid('00', 1), 300 - 40, mid('01', 1), 'var(--c-muted)');
    s += T(((70 + 4 * cs + 10) + 260) / 2, mid('00', 1) - 8, 'B differs', { size: 11, color: 'var(--c-muted)' });
    s += dblArrow(70 + 4 * cs + 10, mid('10', 1), 300 - 40, mid('11', 1), 'var(--c-muted)');
    s += T(((70 + 4 * cs + 10) + 260) / 2, mid('10', 1) - 8, 'B differs', { size: 11, color: 'var(--c-muted)' });
    s += dblArrow(mid('00', 0), 60 + 4 * cs + 10, mid('10', 0), 252 - 44, 'var(--c-muted)');
    s += T(mid('00', 0) + 10, (60 + 4 * cs + 252 - 34) / 2 + 4, 'A differs', { anchor: 'start', size: 11, color: 'var(--c-muted)' });
    s += dblArrow(mid('01', 0), 60 + 4 * cs + 10, mid('11', 0), 252 - 44, 'var(--c-muted)');
    s += T(mid('01', 0) + 10, (60 + 4 * cs + 252 - 34) / 2 + 4, 'A differs', { anchor: 'start', size: 11, color: 'var(--c-muted)' });
    s += T(W / 2, H - 6, 'diagonal maps (00 and 11, 01 and 10) differ in two variables: not neighbors', { size: 11, color: 'var(--c-muted)' });
    return s + '</svg>';
  }

  EL.lesson({
    id: 'karnaugh-maps',
    subcategory: 'logic',
    title: 'Karnaugh maps and minimization',
    summary: 'Turn a truth table into a map where neighbors differ in one variable, loop the 1s in the largest possible groups, and read off the minimal sum of products — with prime and essential implicants, don’t-cares and product-of-sums from the 0s.',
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
      { book: 'kleitz', where: 'Chapter 5, section 5-9 Karnaugh Mapping' },
      { book: 'maini', where: 'Chapter 6, section 6.6 Karnaugh Map Method (6.6.1 Construction of a Karnaugh Map, 6.6.2 Karnaugh Map for Boolean Expressions with a Larger Number of Variables)' },
      { book: 'sarkar', where: 'Chapter 1, sections 1.20 Karnaugh Map, 1.20.3 Five Variable K map and 1.20.4 Six Variable K map' },
    ],
    tags: ['Karnaugh map', 'K-map', 'minimization', 'prime implicant', 'essential prime implicant', 'don’t-care', 'Gray code', 'SOP', 'POS'],
    blocks: [
      {
        type: 'text',
        md:
          'Simplifying with Boolean algebra works, but you have to *see* which terms can be combined, and it is easy to miss one or to stop too early. Almost every step that helps comes from the same fact:\n\n' +
          '$$X\\,Y + X\\,\\overline{Y} = X$$\n\n' +
          'Two product terms that are identical except for **one** variable, which appears plain in one and barred in the other, merge into one shorter term. A [[Karnaugh map]] (K-map) is a truth table redrawn so that every pair of rows that could merge like this sits **side by side**. Then simplifying becomes a visual puzzle: draw loops around neighboring 1s.',
      },
      { type: 'text', md: '## Laying out the map' },
      {
        type: 'text',
        md:
          'Each cell of the map is one row of the truth table (one minterm). The variables are split between the rows and the columns, and — this is the key — the rows and columns are labeled in [[Gray code]] order **00, 01, 11, 10**, not in counting order. In Gray code consecutive labels differ in exactly one bit, so any two cells that touch differ in just one variable.\n\n' +
          'The map also **wraps around**: the left column (00) and the right column (10) differ in one bit too, so they count as neighbors, and so do the top and bottom rows of a 4-variable map. Imagine the map drawn on the surface of a doughnut. Even the four corner cells of a 4-variable map are mutual neighbors.',
      },
      {
        type: 'figure',
        svg: '<div style="display:flex;flex-wrap:wrap;gap:18px 34px;justify-content:center;align-items:flex-end">' + layout3 + layout4 + '</div>',
        caption: 'Where each minterm lives on a 3-variable map (rows A, columns BC) and a 4-variable map (rows AB, columns CD). Note the order 00, 01, 11, 10 — cells m3 and m2 swap places compared with counting order.',
      },
      {
        type: 'text',
        md:
          'A 2-variable map is just a 2 × 2 square (rows A, columns B). Five and six variables still fit on two or four maps side by side (see the end of this lesson), but beyond that maps become hard to read; tools use algorithms such as [Quine–McCluskey](#lesson-quine-mccluskey) or Espresso instead, but they follow the same ideas you will learn here.',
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
        problem: 'Minimize $F(A,B,C) = \\Sigma m(0, 2, 4, 5, 6)$.',
        steps: [
          'Place the 1s in cells 0, 2, 4, 5, 6 (see the map below the example).',
          'Cells 0, 4 (column BC = 00) and 2, 6 (column 10) form a block of four — the left and right columns are neighbors because the map wraps. In all four cells C = 0, while A and B change: the term is $\\overline{C}$.',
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
          placeholder: 'a whole number',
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
        problem: 'Minimize $F(A,B,C,D) = \\Sigma m(0, 1, 2, 5, 6, 7, 8, 9, 10, 14)$.',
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
          q: 'In a 4-variable map (rows AB, columns CD in Gray order), which pair of cells are neighbors?',
          choices: ['m0 and m8', 'm0 and m5', 'm3 and m4', 'm5 and m10'],
          answer: 0,
          explain: 'm0 = 0000 and m8 = 1000 differ only in A — they are in the top and bottom rows of the same column, which touch because the map wraps. The other pairs differ in two or more bits.',
        },
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Four mistakes that spoil a map',
        md:
          '* **Labels in counting order.** The rows and columns must read 00, 01, **11, 10**. With 00, 01, 10, 11 columns 01 and 10 sit side by side although they differ in two variables, so loops across them read wrong.\n' +
          '* **A loop that is not a power of two.** Three 1s in a row are two overlapping pairs, not one group of three. A diagonal pair is not a group at all.\n' +
          '* **Forgetting the wrap.** Two 1s at opposite ends of a row, or the four corners, belong in one loop. Drawn as separate loops they cost extra literals.\n' +
          '* **One loop too many.** Once every 1 is covered, stop. A loop whose 1s are all inside other loops only adds a redundant term.\n\n' +
          'A quick test of any answer: each loop must lie entirely on 1s, and every 1 of the map must be inside at least one loop.',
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
          'To get a minimal POS form, use the same map but loop the **0s**. The loops of 0s give a minimal SOP for the complement $\\overline{F}$. Applying De Morgan to that expression turns every product into a sum with inverted literals, giving F as a product of sums. A shortcut when reading a loop of 0s directly: a variable that is 0 throughout the loop appears **plain** in the sum, a variable that is 1 appears **barred**.',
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
      { type: 'text', md: '## Five and six variables' },
      {
        type: 'text',
        md:
          'A map works because every cell touches each cell that differs from it in one variable. With four variables a cell has four such neighbors, and the 4 × 4 grid with its wrap-around edges provides them all. A fifth variable gives every cell a **fifth** neighbor, and a flat grid has no room left for it.\n\n' +
          'The usual way out is to draw **two 4-variable maps side by side**: one for A = 0 and one for A = 1, both with rows BC and columns DE in Gray order. A cell keeps its four neighbors inside its own map and gains one more — the cell in the **same position** on the other map. Imagine the two maps printed on two sheets of paper, one lying on top of the other.\n\n' +
          'The grouping rules do not change. A loop inside one map keeps A (or $\\overline{A}$) in its term. The same loop drawn in the same place on both maps is a single group of twice the size, and A drops out of it. Six variables need four maps, for AB = 00, 01, 11 and 10, laid out like the cells of a 2-variable map: maps side by side or one above the other differ in one of A and B and are neighbors, maps on a diagonal differ in both and are not. A group can then cover one, two or all four maps.\n\n' +
          'Beyond six variables these “same place on another map” neighbors become impossible to see reliably. That is where the tabular [Quine–McCluskey method](#lesson-quine-mccluskey) takes over: it finds the same prime implicants by comparing minterms that differ in one bit, without any drawing.',
      },
      {
        type: 'figure',
        svg: map5Svg(),
        caption: '$F(A,B,C,D,E) = \\Sigma m(0, 1, 5, 7, 13, 15, 16, 17, 21, 23, 29, 30, 31)$ on two maps. The small numbers are the minterm numbers: the A = 1 map holds minterms 16 to 31.',
      },
      {
        type: 'example',
        title: 'A five-variable function',
        problem: 'Find a minimal sum of products for $F(A,B,C,D,E) = \\Sigma m(0, 1, 5, 7, 13, 15, 16, 17, 21, 23, 29, 30, 31)$.',
        steps: [
          'Minterms below 16 have A = 0 and go on the left map; from 16 up they have A = 1 and go on the right map, in the cell of $m - 16$.',
          'Both maps have a 2 × 2 block of 1s in rows BC = 01, 11 and columns DE = 01, 11 (m5, 7, 13, 15 and m21, 23, 29, 31). Together they are one group of 8 in which only C = 1 and E = 1 stay fixed: $C\\,E$.',
          'Both maps have 1s in row BC = 00, columns DE = 00, 01 (m0, 1 and m16, 17): a group of 4 with B = C = D = 0: $\\overline{B}\\,\\overline{C}\\,\\overline{D}$.',
          'm30 is the only 1 left. It exists only on the A = 1 map, and its largest group is the pair m30, m31 (row 11, columns 11 and 10): $A\\,B\\,C\\,D$.',
          'Each of the three loops is the only one covering some 1 (m7, m0 and m30), so all three are essential. The loop m1, 5, 17, 21 ($\\overline{B}\\,\\overline{D}\\,E$) is also a prime implicant, but every one of its cells is already covered.',
        ],
        answer: '$F = C\\,E + \\overline{B}\\,\\overline{C}\\,\\overline{D} + A\\,B\\,C\\,D$ (3 terms, 9 literals)',
      },
      {
        type: 'figure',
        svg: map6Svg(),
        caption: 'A six-variable map as four maps. The same cell (CD = 01, EF = 11) on all four maps is one group of 4 cells: A and B both drop out and the term is $\\overline{C}\\,D\\,E\\,F$ (m7, m23, m39, m55).',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'On a five-variable map, a loop covers the same 2 × 2 block on **both** maps. How many literals does its product term have?',
          answer: 2,
          tolerance: 0,
          placeholder: 'a whole number',
          calc: { expr: '5-3', label: 'n − k literals for a group of 2^k = 8 cells (k = 3)' },
          explain: 'The block on both maps covers 2 × 4 = 8 = 2³ cells, so 3 of the 5 variables drop out (A and two of B, C, D, E): **2** literals remain.',
        },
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
        q: 'Why are the columns of a 4-variable Karnaugh map labeled 00, 01, 11, 10 instead of 00, 01, 10, 11?',
        choices: [
          'So that neighboring cells differ in exactly one variable',
          'Because the map must be read from right to left',
          'So that the minterm numbers increase along each row',
          'To make the map symmetric about its center',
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
        placeholder: 'a whole number',
        calc: { expr: '4-log(8)/log(2)', label: '4 variables minus log₂ 8 = 3 that drop out' },
        explain: '$8 = 2^3$, so three variables drop out: $4 - 3 = 1$ literal (for example just $A$).',
      },
      {
        type: 'text',
        q: 'In a 4-variable map (variables A, B, C, D), a loop covers cells m5, m7, m13 and m15. Write its product term.',
        answer: ['BD', 'B·D', 'B D', 'B.D', 'B*D', 'DB', 'D·B'],
        placeholder: 'a product, e.g. AC',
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
        q: 'Put the steps of the K-map minimization procedure in order.',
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
      {
        type: 'tf',
        q: 'On a six-variable map drawn as four maps (AB = 00, 01, 10, 11), a cell on the AB = 00 map and the cell in the same position on the AB = 11 map are neighbors.',
        answer: false,
        explain: 'Their minterms differ in both A and B — two variables — so they cannot be merged. Only maps side by side or one above the other (differing in one of A, B) are neighbors.',
      },
    ],
  });
})();
