/* Logic gates & Boolean algebra — lesson: Karnaugh maps and minimization */
(function () {
  'use strict';
  const DL = EL.dlogic;

  /* ------------------------------------------------------------------ figures (EL.dlogic.svg) */
  const S = DL.svg;
  const ACC = 'var(--c-accent)';
  const cap = (x, y, t, o = {}) => S.text(x, y, t, Object.assign({ size: 12.5, weight: 600, color: S.MUTED, anchor: 'middle' }, o));
  /** A legend entry: a small loop in the group's color, then the term (S.fx syntax) and a note. */
  const legend = (x, y, color, term, note, o = {}) =>
    '<rect x="' + x + '" y="' + (y - 12) + '" width="24" height="15" rx="6" style="fill:none;stroke:' + color + ';stroke-width:2.6' + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>' +
    S.fx(x + 34, y + 1, term, { size: 16 }) + (note ? S.text(x + 34 + S.fxW(term, 16) + 10, y, note, { size: 12.5, color: S.MUTED }) : '');

  /* Where each minterm lives on a 3-variable and a 4-variable map. */
  function layoutSvg() {
    const W = 560;
    const H = 246;
    let s = S.open(W, H, 'Two Karnaugh maps with the minterm number in each cell. Left: three variables, rows A = 0 and 1, columns BC in the order 00, 01, 11, 10, holding m0 m1 m3 m2 and m4 m5 m7 m6. Right: four variables, rows AB and columns CD in the order 00, 01, 11, 10, holding m0 m1 m3 m2, m4 m5 m7 m6, m12 m13 m15 m14 and m8 m9 m11 m10.');
    const swap = (m, a, b) => ({ text: 'm' + m, color: m === a || m === b ? ACC : S.INK });
    const k3 = S.kmap(3, (m) => swap(m, 2, 3), { x: 6, y: 0, cs: 46 });
    const k4 = S.kmap(4, (m) => swap(m, -1, -1), { x: 290, y: 0, cs: 46 });
    s += k3.svg + k4.svg;
    s += cap(k3.x0 + k3.w / 2, k3.y0 + k3.h + 24, 'Gray order: m3 comes before m2', { color: ACC, weight: 500 });
    s += cap(k3.x0 + k3.w / 2, k3.y0 + k3.h + 62, '3 variables: rows A, columns BC', { weight: 500 });
    s += cap(k3.x0 + k3.w / 2, k3.y0 + k3.h + 79, '4 variables: rows AB, columns CD', { weight: 500 });
    return s + S.close();
  }

  /* Legal loops that use the wrap-around edges, and shapes that are not loops at all. */
  function groupsSvg() {
    const W = 734;
    const H = 318;
    const cs = 38;
    const BAD = 'var(--c-bad)';
    const GOOD = 'var(--c-good)';
    const AN = 'var(--c-analog)';
    let s = S.open(W, H, 'Three four-variable Karnaugh maps. First map, allowed: a group of four made of the left and right ends of the two middle rows, B D-bar, and a pair made of the top and bottom cells of one column, B-bar C-bar D; both wrap around the edges. Second map, allowed: the four corner cells form one group of four, B-bar D-bar. Third map, not allowed: three cells in a row, two cells on a diagonal and an L-shape of three cells are crossed out.');
    const one = (set) => (m) => (set.includes(m) ? '1' : '');
    const title = (k, t, col) => S.text(k.x0 + k.w / 2, 20, t, { size: 13.5, weight: 700, anchor: 'middle', color: col || S.INK });
    // 1: left-right and top-bottom wrap
    const k1 = S.kmap(4, one([4, 6, 12, 14, 1, 9]), { x: 0, y: 28, cs, loops: [{ cells: [4, 6, 12, 14], color: ACC }, { cells: [1, 9], color: AN }] });
    s += title(k1, 'Allowed: across the edges') + k1.svg;
    s += legend(k1.x0 - 40, k1.y0 + k1.h + 32, ACC, 'B~D', '4 cells, left–right') + legend(k1.x0 - 40, k1.y0 + k1.h + 58, AN, '~B~CD', '2 cells, top–bottom');
    // 2: the four corners
    const k2 = S.kmap(4, one([0, 2, 8, 10]), { x: 244, y: 28, cs, loops: [{ cells: [0, 2, 8, 10], color: GOOD }] });
    s += title(k2, 'Allowed: the four corners') + k2.svg;
    s += legend(k2.x0 - 40, k2.y0 + k2.h + 32, GOOD, '~B~D', '4 cells, one group');
    // 3: not loops
    const k3 = S.kmap(4, one([0, 1, 3, 12, 9, 15, 14, 10]), { x: 488, y: 28, cs });
    s += title(k3, 'Not allowed', BAD) + k3.svg;
    const X = (c) => k3.x0 + c * cs;
    const Y = (r) => k3.y0 + r * cs;
    const bad = { color: BAD, width: 2.6, dash: '6 4' };
    // three in a row (row 0, columns 0–2)
    s += '<rect x="' + (X(0) + 5) + '" y="' + (Y(0) + 5) + '" width="' + (3 * cs - 10) + '" height="' + (cs - 10) + '" rx="12" style="fill:none;stroke:' + BAD + ';stroke-width:2.6;stroke-dasharray:6 4"/>';
    // diagonal pair: (row 2, col 0) and (row 3, col 1)
    s += '<rect x="' + (-cs * 0.707 - 13) + '" y="-14" width="' + (cs * 1.414 + 26) + '" height="28" rx="14" transform="translate(' + X(1) + ',' + Y(3) + ') rotate(45)" style="fill:none;stroke:' + BAD + ';stroke-width:2.6;stroke-dasharray:6 4"/>';
    // L-shape: (2, 2), (2, 3), (3, 3)
    const i = 5;
    const r = 11;
    s += S.path('M' + (X(2) + i + r) + ',' + (Y(2) + i) + ' H' + (X(4) - i - r) + ' a' + r + ',' + r + ' 0 0 1 ' + r + ',' + r + ' V' + (Y(4) - i - r) + ' a' + r + ',' + r + ' 0 0 1 ' + -r + ',' + r +
      ' H' + (X(3) + i + r) + ' a' + r + ',' + r + ' 0 0 1 ' + -r + ',' + -r + ' V' + (Y(3) + i) + ' H' + (X(2) + i + r) + ' a' + r + ',' + r + ' 0 0 1 ' + -r + ',' + -r + ' V' + (Y(2) + i + r) + ' a' + r + ',' + r + ' 0 0 1 ' + r + ',' + -r + ' Z', bad);
    s += S.text(k3.x0 - 40, k3.y0 + k3.h + 31, '3 in a row, a diagonal, an L-shape:', { size: 12.5, color: S.MUTED });
    s += S.text(k3.x0 - 40, k3.y0 + k3.h + 48, 'not rectangles of 1, 2, 4, 8 or 16 cells', { size: 12.5, color: S.MUTED });
    return s + S.close();
  }

  /* Worked example: F = Σm(0, 2, 4, 5, 6) with both loops. */
  const ones = [0, 2, 4, 5, 6];
  function ex3Svg() {
    const W = 640;
    const H = 184;
    const AN = 'var(--c-analog)';
    let s = S.open(W, H, 'Three-variable Karnaugh map of F = Σm(0, 2, 4, 5, 6). A group of four covers cells 0, 4, 2 and 6: the left column and the right column, joined around the edge; its term is C-bar. A pair covers cells 4 and 5; its term is A B-bar. F = C-bar + A B-bar.');
    const k = S.kmap(3, (m) => (ones.includes(m) ? '1' : '0'), { x: 0, y: 0, cs: 60, index: true, loops: [{ cells: [0, 2, 4, 6], color: ACC }, { cells: [4, 5], color: AN, ins: 14.5 }] });
    s += k.svg;
    const x = k.x0 + k.w + 44;
    s += legend(x, 66, ACC, '~C', 'cells 0, 4, 2, 6: one group of 4') + cap(x + 34, 84, 'that wraps around the left and right edges', { anchor: 'start', weight: 500 });
    s += legend(x, 118, AN, 'A~B', 'cells 4, 5: a pair');
    s += S.fx(x, 160, 'F = ~C + A~B', { size: 17 });
    return s + S.close();
  }

  /* Product of sums: the same map with the 0s looped. */
  function posSvg() {
    const W = 640;
    const H = 184;
    const AN = 'var(--c-analog)';
    const GOOD = 'var(--c-good)';
    let s = S.open(W, H, 'The map of F = Σm(0, 2, 4, 5, 6) with its three 0 cells looped. The pair of cells 1 and 3 has A = 0 and C = 1 and gives the sum A + C-bar. The pair of cells 3 and 7 has B = 1 and C = 1 and gives the sum B-bar + C-bar. F is the product of the two sums.');
    const k = S.kmap(3, (m) => (ones.includes(m) ? { text: '1', color: S.MUTED, fill: 'none' } : { text: '0', color: AN, fill: 'var(--c-panel)' }), {
      x: 0, y: 0, cs: 60, index: true, loops: [{ cells: [1, 3], color: AN }, { cells: [3, 7], color: GOOD, ins: 14.5 }],
    });
    s += k.svg;
    const x = k.x0 + k.w + 44;
    s += legend(x, 66, AN, '(A + ~C)', 'cells 1, 3: A = 0, C = 1');
    s += legend(x, 106, GOOD, '(~B + ~C)', 'cells 3, 7: B = 1, C = 1');
    s += S.fx(x, 156, 'F = (A + ~C)(~B + ~C)', { size: 17 });
    return s + S.close();
  }

  /* Worked example: the BCD "5 or more" detector without and with its don't-care cells. */
  function dontCareSvg() {
    const W = 700;
    const H = 318;
    const cs = 44;
    const AN = 'var(--c-analog)';
    const GOOD = 'var(--c-good)';
    const on = [5, 6, 7, 8, 9];
    const dc = [10, 11, 12, 13, 14, 15];
    const cell = (m) => (on.includes(m) ? '1' : dc.includes(m) ? 'X' : '');
    let s = S.open(W, H, 'The map of F = Σm(5, 6, 7, 8, 9) with don’t-cares in cells 10 to 15, looped two ways. Left, the X cells left out: three pairs, A B-bar C-bar for cells 8 and 9, A-bar B D for cells 5 and 7, A-bar B C for cells 6 and 7; 9 literals. Right, the X cells used as 1s: a group of eight for the two bottom rows gives A, a group of four for cells 5, 7, 13, 15 gives B D and a group of four for cells 6, 7, 14, 15 gives B C; 5 literals.');
    const k1 = S.kmap(4, cell, { x: 20, y: 28, cs, loops: [{ cells: [8, 9], color: ACC }, { cells: [5, 7], color: AN }, { cells: [6, 7], color: GOOD, ins: 10 }] });
    const k2 = S.kmap(4, cell, { x: 372, y: 28, cs, loops: [{ cells: [8, 9, 10, 11, 12, 13, 14, 15], color: ACC, ins: 4 }, { cells: [5, 7, 13, 15], color: AN, ins: 8 }, { cells: [6, 7, 14, 15], color: GOOD, ins: 12 }] });
    s += S.text(k1.x0 + k1.w / 2, 20, 'X cells left out', { size: 13.5, weight: 700, anchor: 'middle' }) + S.text(k2.x0 + k2.w / 2, 20, 'X cells used as 1s where they help', { size: 13.5, weight: 700, anchor: 'middle' });
    s += k1.svg + k2.svg;
    const y = k1.y0 + k1.h + 30;
    s += S.fx(k1.x0 + k1.w / 2, y, 'F = A~B~C + ~ABD + ~ABC', { size: 16, anchor: 'middle' }) + cap(k1.x0 + k1.w / 2, y + 22, '3 terms, 9 literals', { weight: 500 });
    s += S.fx(k2.x0 + k2.w / 2, y, 'F = A + BD + BC', { size: 16, anchor: 'middle' }) + cap(k2.x0 + k2.w / 2, y + 22, '3 terms, 5 literals', { weight: 500 });
    s += S.arrow(k1.x0 + k1.w + 26, k1.y0 + k1.h / 2, k2.x0 - 70, k1.y0 + k1.h / 2, { color: ACC, width: 2.4, head: 10 });
    return s + S.close();
  }

  /* Five- and six-variable maps, drawn as 4-variable maps side by side. */
  const dblArrow = (x1, y1, x2, y2) => S.arrow(x1, y1, x2, y2, { color: S.MUTED, width: 1.6, dash: '5 4', both: true, head: 8 });
  const ones5 = [0, 1, 5, 7, 13, 15, 16, 17, 21, 23, 29, 30, 31];
  /* given: the two maps with their 1s only, without the loops of the answer. */
  function map5Svg(given) {
    const cs = 60;
    const W = 740;
    const H = given ? 336 : 396;
    const GOOD = 'var(--c-good)';
    const WARN = 'var(--c-warn)';
    const names = ['B', 'C', 'D', 'E'];
    const ce = { cells: [5, 7, 13, 15], color: ACC };
    const bcd = { cells: [0, 1], color: GOOD };
    const abcd = { cells: [15, 14], color: WARN, ins: 14.5 };
    let s = S.open(W, H, given
      ? 'The function on a five-variable Karnaugh map, drawn as two four-variable maps for A = 0 and A = 1 with rows BC and columns DE: 1s in cells 0, 1, 5, 7, 13 and 15 of the first map and in cells 16, 17, 21, 23, 29, 30 and 31 of the second'
      : 'Five-variable Karnaugh map drawn as two four-variable maps for A = 0 and A = 1, with rows BC and columns DE, and three loops: C E covering the same 2 by 2 block on both maps, B-bar C-bar D-bar covering the same pair on both maps, and A B C D covering two cells on the A = 1 map only');
    const cell = (a) => (m) => (ones5.includes(a * 16 + m) ? '1' : '');
    const k0 = S.kmap(4, cell(0), { x: 0, y: 0, cs, names, index: true, base: 0, title: 'A = 0', loops: given ? [] : [ce, bcd] });
    const k1 = S.kmap(4, cell(1), { x: 420, y: 0, cs, names, index: true, base: 16, title: 'A = 1', loops: given ? [] : [ce, bcd, abcd] });
    s += k0.svg + k1.svg;
    const ym = k0.y0 + 2 * cs;
    s += dblArrow(k0.x0 + k0.w + 12, ym, k1.x0 - 62, ym);
    s += cap((k0.x0 + k0.w + k1.x0 - 50) / 2, ym - 12, 'same position', { weight: 500 }) + cap((k0.x0 + k0.w + k1.x0 - 50) / 2, ym + 22, '= neighbors', { weight: 500 });
    if (given) return s + S.close();
    const ly = k0.y0 + 4 * cs + 34;
    s += legend(40, ly, ACC, 'CE', '') + cap(74, ly + 20, '8 cells, both maps', { anchor: 'start', weight: 500 });
    s += legend(280, ly, GOOD, '~B~C~D', '') + cap(314, ly + 20, '4 cells, both maps', { anchor: 'start', weight: 500 });
    s += legend(520, ly, WARN, 'ABCD', '') + cap(554, ly + 20, '2 cells, A = 1 only', { anchor: 'start', weight: 500 });
    return s + S.close();
  }
  function map6Svg() {
    const cs = 30;
    const W = 500;
    const H = 474;
    const names = ['C', 'D', 'E', 'F'];
    const pos = { '00': [0, 0], '01': [264, 0], '10': [0, 246], '11': [264, 246] };
    const target = 7; // CD = 01, EF = 11
    let s = S.open(W, H, 'Six-variable Karnaugh map drawn as four four-variable maps for AB = 00, 01, 10 and 11 arranged in a square; maps side by side or one above the other differ in one variable and are neighbors, maps on a diagonal are not; the same cell CD = 01, EF = 11 is looped on all four maps');
    const K = {};
    Object.keys(pos).forEach((ab) => {
      K[ab] = S.kmap(4, (m) => (m === target ? '1' : ''), { x: pos[ab][0], y: pos[ab][1], cs, names, title: 'AB = ' + ab, loops: [{ cells: [target], color: ACC, ins: 3, rx: 9 }] });
      s += K[ab].svg;
    });
    const a = K['00'];
    const b = K['01'];
    const c = K['10'];
    const midY = (k) => k.y0 + 2 * cs;
    const midX = (k) => k.x0 + 2 * cs;
    const xl = a.x0 + a.w + 10;
    const xr = b.x0 - 34;
    [a, c].forEach((k) => {
      s += dblArrow(xl, midY(k) + 8, xr, midY(k) + 8) + cap((xl + xr) / 2, midY(k) - 2, 'B differs', { weight: 500 });
    });
    const yt = a.y0 + a.h + 8;
    const yb = c.y0 - 76;
    [a, b].forEach((k) => {
      s += dblArrow(midX(k), yt, midX(k), yb) + cap(midX(k) + 9, (yt + yb) / 2 + 4, 'A differs', { anchor: 'start', weight: 500 });
    });
    s += cap(W / 2, H - 8, 'Maps on a diagonal (00 and 11, 01 and 10) differ in two variables: not neighbors', { weight: 500 });
    return s + S.close();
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
        svg: layoutSvg(),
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
        type: 'figure',
        svg: groupsSvg(),
        caption: 'Loops that are easy to miss, and shapes that are not loops. A group may leave the map at one edge and come back in at the opposite edge, and the four corners are one group of four. Three cells, a diagonal or an L-shape can never be one loop.',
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
        solved: {
          svg: ex3Svg(),
          caption: 'Both loops of the example. The blue group of four is open at the left and right edges because it continues around the back of the map: columns 00 and 10 are neighbors. Try it in the interactive map below.',
        },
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
        solved: {
          svg: dontCareSvg(),
          caption: 'The example both ways. Every loop on the right contains its loop on the left and has grown by swallowing X cells; each doubling removes one literal.',
        },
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
        solved: {
          svg: posSvg(),
          caption: 'The same map with the 0s looped. Read each loop of 0s as a sum: a variable that is 0 in the loop stays plain, a variable that is 1 gets a bar.',
        },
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
        figure: {
          svg: map5Svg(true),
          caption: '$F(A,B,C,D,E) = \\Sigma m(0, 1, 5, 7, 13, 15, 16, 17, 21, 23, 29, 30, 31)$ on two maps. The small numbers are the minterm numbers: the A = 1 map holds minterms 16 to 31.',
        },
        solved: {
          svg: map5Svg(),
          caption: 'The same two maps with the three loops. $C\\,E$ and $\\overline{B}\\,\\overline{C}\\,\\overline{D}$ lie in the same place on both maps, so A drops out of them; $A\\,B\\,C\\,D$ is on the A = 1 map only.',
        },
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
