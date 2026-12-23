/* Logic gates & Boolean algebra — lesson: Boolean algebra and De Morgan's theorems */
(function () {
  'use strict';

  const OV = (s) => '\\overline{' + s + '}';
  // Minterm / maxterm table for three variables.
  const mmRows = [];
  for (let i = 0; i < 8; i++) {
    const b = [(i >> 2) & 1, (i >> 1) & 1, i & 1];
    const names = ['A', 'B', 'C'];
    const mt = b.map((v, k) => (v ? names[k] : OV(names[k]))).join('\\,');
    const Mt = b.map((v, k) => (v ? OV(names[k]) : names[k])).join(' + ');
    mmRows.push([String(i), '`' + b.join('') + '`', '$m_' + i + ' = ' + mt + '$', '$M_' + i + ' = ' + Mt + '$']);
  }

  /* ------------------------------------------------------------------ figures (EL.dlogic.svg) */
  const S = EL.dlogic.svg;
  const ACC = 'var(--c-accent)';
  const cap = (x, y, t, o = {}) => S.text(x, y, t, Object.assign({ size: 12.5, weight: 600, color: S.MUTED, anchor: 'middle' }, o));
  /** Wire from a gate output to a gate input with one vertical run at xv. */
  const route = (from, to, xv) => S.wire([from, [xv, from[1]], [xv, to[1]], to]);

  /* The one-variable laws as gates: what a gate does when its second input is a constant, A itself or NOT A. */
  function lawsSvg() {
    const W = 740;
    const H = 246;
    const cw = 166;
    const xL = 76;
    const cols = [
      ['Identity', ['A', '1'], 'A', ['A', '0'], 'A'],
      ['Null', ['A', '0'], '0', ['A', '1'], '1'],
      ['Idempotent', ['A', 'A'], 'A', ['A', 'A'], 'A'],
      ['Complement', ['A', '~A'], '0', ['A', '~A'], '1'],
    ];
    let s = S.open(W, H, 'The one-variable laws drawn as gates. AND row: A AND 1 gives A, A AND 0 gives 0, A AND A gives A, A AND NOT A gives 0. OR row, the duals: A OR 0 gives A, A OR 1 gives 1, A OR A gives A, A OR NOT A gives 1.');
    s += S.text(14, 88, 'AND', { size: 13.5, weight: 700 }) + cap(14, 105, 'form', { anchor: 'start', weight: 500 });
    s += S.text(14, 182, 'OR', { size: 13.5, weight: 700 }) + cap(14, 199, 'form:', { anchor: 'start', weight: 500 }) + cap(14, 215, 'the dual', { anchor: 'start', weight: 500 });
    s += S.line(xL - 8, 136, W - 12, 136, { color: 'var(--c-line)', width: 1 });
    cols.forEach((c, k) => {
      const xm = xL + k * cw + cw / 2;
      s += S.text(xm, 22, c[0], { size: 13.5, weight: 700, anchor: 'middle' });
      const cell = (type, y, ins, out) => {
        const g = S.gateIO(type, xm - 26, y, { h: 38, ins, out, lead: 22, outLead: 22, size: 15 });
        const op = type === 'and' ? '·' : ' + ';
        return g.svg + S.fx(xm, y + 44, ins[0] + op + ins[1] + ' = ' + out, { size: 15.5, anchor: 'middle', color: ACC });
      };
      s += cell('and', 66, c[1], c[2]) + cell('or', 166, c[3], c[4]);
    });
    return s + S.close();
  }

  /* De Morgan's theorems as gate symbols: the bubble moves from the output to the inputs and the shape changes. */
  function deMorganSvg() {
    const W = 660;
    const H = 268;
    let s = S.open(W, H, 'De Morgan’s theorems drawn with gates. Top: a NAND gate with inputs A and B equals an OR gate with a bubble on each input; both give NOT (A AND B) = NOT A OR NOT B. Bottom: a NOR gate equals an AND gate with a bubble on each input; both give NOT (A OR B) = NOT A AND NOT B.');
    const row = (y, left, right, lName, rName, lExpr, rExpr) => {
      const gl = S.gateIO(left, 104, y, { h: 46, ins: ['A', 'B'], lead: 34, outLead: 34, bubbleColor: ACC });
      const gr = S.gateIO(right, 444, y, { h: 46, ins: ['A', 'B'], lead: 34, outLead: 34, inBubbles: true, bubbleColor: ACC });
      s += cap(104 + gl.w / 2, y - 36, lName) + cap(444 + gr.w / 2, y - 36, rName);
      s += gl.svg + gr.svg;
      s += S.fx(gl.out[0] + 8, y + 5.5, lExpr, { size: 17 }) + S.fx(gr.out[0] + 8, y + 5.5, rExpr, { size: 17 });
      s += S.text(330, y + 9, '=', { size: 26, weight: 600, anchor: 'middle', color: ACC });
      s += cap(330, y + 30, 'same truth table', { size: 11.5, weight: 500 });
    };
    row(72, 'nand', 'or', 'NAND', 'OR with inverted inputs', '~{A·B}', '~A + ~B');
    s += S.line(30, 134, W - 30, 134, { color: 'var(--c-line)', width: 1 });
    row(204, 'nor', 'and', 'NOR', 'AND with inverted inputs', '~{A + B}', '~A · ~B');
    return s + S.close();
  }

  /* The majority function before and after simplification (worked example).
     given: only the circuit of the expression as the problem states it. */
  function majoritySvg(given) {
    const W = given ? 330 : 730;
    const H = 336;
    const yc = 168;
    let s = S.open(W, H, given
      ? 'The majority expression as a circuit: four 3-input AND gates for the terms NOT A B C, A NOT B C, A B NOT C and A B C feed a 4-input OR gate with output Y'
      : 'The majority circuit before and after simplification. Before: four 3-input AND gates for the terms NOT A B C, A NOT B C, A B NOT C and A B C feed a 4-input OR gate. After: three 2-input AND gates for B C, A C and A B feed a 3-input OR gate. Both give the same output Y.');
    // before
    const termsB = [['~A', 'B', 'C'], ['A', '~B', 'C'], ['A', 'B', '~C'], ['A', 'B', 'C']];
    const ys = [yc - 102, yc - 34, yc + 34, yc + 102];
    const orB = S.gateIO('or', 212, yc, { h: 64, n: 4, ins: [null, null, null, null], out: 'Y', outLead: 24 });
    termsB.forEach((t, i) => {
      const g = S.gateIO('and', 62, ys[i], { h: 58, n: 3, ins: t, lead: 20, out: null, size: 13.5 });
      s += g.svg + route(g.out, orB.ins[i], i === 0 || i === 3 ? 186 : 170);
    });
    s += orB.svg;
    s += S.text(160, 22, (given ? '' : 'Before: ') + '4 terms, 12 literals', { size: 13.5, weight: 700, anchor: 'middle' });
    s += cap(160, H - 10, '4 AND gates + 1 OR gate, 16 gate inputs', { weight: 500 });
    if (given) return s + S.close();
    // arrow
    s += S.arrow(344, yc, 396, yc, { color: ACC, width: 2.4, head: 10 });
    s += cap(370, yc - 12, 'simplify', { color: ACC });
    // after
    const termsA = [['B', 'C'], ['A', 'C'], ['A', 'B']];
    const ya = [yc - 66, yc, yc + 66];
    const orA = S.gateIO('or', 598, yc, { h: 56, n: 3, ins: [null, null, null], out: 'Y', outLead: 24 });
    termsA.forEach((t, i) => {
      const g = S.gateIO('and', 458, ya[i], { h: 42, ins: t, lead: 22, out: null });
      s += g.svg + (i === 1 ? S.wire([g.out, orA.ins[1]]) : route(g.out, orA.ins[i], 556));
    });
    s += orA.svg;
    s += S.text(560, 22, 'After: 3 terms, 6 literals', { size: 13.5, weight: 700, anchor: 'middle' });
    s += cap(560, H - 10, '3 AND gates + 1 OR gate, 9 gate inputs', { weight: 500 });
    return s + S.close();
  }

  /* Sum of products and product of sums as two-level circuits. */
  function sopPosSvg() {
    const W = 700;
    const H = 232;
    let s = S.open(W, H, 'Two-level circuits. Left, sum of products: two AND gates (A B and NOT A C) feed one OR gate, F = A B + NOT A C. Right, product of sums: two OR gates (A + B and NOT A + C) feed one AND gate, G = (A + B)(NOT A + C).');
    const half = (x, first, second, ins1, ins2, title, expr) => {
      const g1 = S.gateIO(first, x + 62, 80, { h: 40, ins: ins1, lead: 26, out: null });
      const g2 = S.gateIO(first, x + 62, 150, { h: 40, ins: ins2, lead: 26, out: null });
      const go = S.gateIO(second, x + 190, 115, { h: 44, ins: [null, null], out: expr[0], outLead: 28 });
      s += S.text(x + 150, 22, title, { size: 13.5, weight: 700, anchor: 'middle' });
      s += g1.svg + g2.svg + route(g1.out, go.ins[0], x + 150) + route(g2.out, go.ins[1], x + 150) + go.svg;
      s += cap(x + 62 + g1.w / 2, 46, 'level 1') + cap(x + 190 + go.w / 2, 46, 'level 2');
      s += S.fx(x + 150, 212, expr, { size: 17, anchor: 'middle' });
    };
    half(20, 'and', 'or', ['A', 'B'], ['~A', 'C'], 'Sum of products: ANDs, then one OR', 'F = A·B + ~A·C');
    s += S.line(350, 14, 350, H - 14, { color: 'var(--c-line)', width: 1 });
    half(370, 'or', 'and', ['A', 'B'], ['~A', 'C'], 'Product of sums: ORs, then one AND', 'G = (A + B)·(~A + C)');
    return s + S.close();
  }

  /* Canonical forms read off the truth table of F = Σm(1, 2, 5, 7). */
  function canonicalSvg() {
    const W = 700;
    const rh = 27;
    const y0 = 62;
    const H = y0 + 8 * rh + 74;
    const ones = [1, 2, 5, 7];
    const ONE = 'var(--c-digital)';
    const ZERO = 'var(--c-analog)';
    let s = S.open(W, H, 'Truth table of F = Σm(1, 2, 5, 7) with the canonical forms read from it. Each row where F is 1 gives a minterm: m1 = NOT A NOT B C, m2 = NOT A B NOT C, m5 = A NOT B C, m7 = A B C; ORed together they are the canonical sum of products. Each row where F is 0 gives a maxterm: M0 = A + B + C, M3 = A + NOT B + NOT C, M4 = NOT A + B + C, M6 = NOT A + NOT B + C; ANDed together they are the canonical product of sums.');
    const xRow = 46;
    const xA = 96;
    const xF = 196;
    s += cap(xRow, 28, 'row') + S.fx(xA + 24, 29, 'A B C', { size: 15, anchor: 'middle' }) + S.fx(xF, 29, 'F', { size: 15, anchor: 'middle' });
    s += cap(330, 20, 'F = 1: write a minterm', { color: ONE, weight: 700 }) + cap(330, 37, '(1 → plain, 0 → barred)', { size: 11.5, weight: 500 });
    s += cap(560, 20, 'F = 0: write a maxterm', { color: ZERO, weight: 700 }) + cap(560, 37, '(0 → plain, 1 → barred)', { size: 11.5, weight: 500 });
    s += S.line(20, 46, 222, 46, { color: S.MUTED, width: 1.2 });
    const names = ['A', 'B', 'C'];
    for (let i = 0; i < 8; i++) {
      const y = y0 + i * rh;
      const b = [(i >> 2) & 1, (i >> 1) & 1, i & 1];
      const one = ones.includes(i);
      const col = one ? ONE : ZERO;
      s += S.rect(20, y - 18, 202, rh - 3, { fill: one ? 'var(--c-panel)' : 'none', color: 'none', width: 0, rx: 5 });
      s += S.text(xRow, y, String(i), { size: 13, anchor: 'middle', color: S.MUTED, mono: true });
      b.forEach((v, k) => (s += S.text(xA + k * 24, y, String(v), { size: 14.5, weight: 600, anchor: 'middle', mono: true })));
      s += S.text(xF, y, one ? '1' : '0', { size: 15.5, weight: 700, anchor: 'middle', mono: true, color: col });
      if (one) {
        s += S.arrow(226, y - 5, 262, y - 5, { color: col, width: 1.6, head: 7 });
        s += S.fx(270, y, 'm_' + i + ' = ' + b.map((v, k) => (v ? names[k] : '~' + names[k])).join(''), { size: 15.5, color: col });
      } else {
        s += S.line(226, y - 5, 458, y - 5, { color: col, width: 1.4, dash: '2 5' }) + S.arrow(440, y - 5, 476, y - 5, { color: col, width: 1.6, head: 7 });
        s += S.fx(484, y, 'M_' + i + ' = ' + b.map((v, k) => (v ? '~' + names[k] : names[k])).join(' + '), { size: 15.5, color: col });
      }
    }
    const yb = y0 + 8 * rh + 8;
    s += S.line(20, yb - 12, W - 20, yb - 12, { color: 'var(--c-line)', width: 1 });
    s += S.text(20, yb + 12, 'OR the minterms:', { size: 12.5, weight: 600, color: ONE });
    s += S.fx(150, yb + 13, 'F = m_1 + m_2 + m_5 + m_7 = Σm(1, 2, 5, 7)', { size: 15.5 });
    s += S.text(20, yb + 42, 'AND the maxterms:', { size: 12.5, weight: 600, color: ZERO });
    s += S.fx(150, yb + 43, 'F = M_0 · M_3 · M_4 · M_6 = ΠM(0, 3, 4, 6)', { size: 15.5 });
    return s + S.close();
  }

  /* NOT, AND and OR built from 2-input NAND gates. */
  function nandBuildSvg() {
    const W = 720;
    const H = 206;
    let s = S.open(W, H, 'NOT, AND and OR built from 2-input NAND gates. NOT: one NAND with both inputs tied to A. AND: a NAND followed by a NAND wired as an inverter. OR: A and B each go through a NAND wired as an inverter, and a third NAND combines the results.');
    const h = 38;
    /** NAND wired as an inverter: its two inputs are joined at (x - 16, y) */
    const inv = (x, y) => {
      const g = S.gate('nand', x, y, { h });
      const sv = S.wire([[x - 16, g.ins[0][1]], g.ins[0]]) + S.wire([[x - 16, g.ins[1][1]], g.ins[1]]) + S.wire([[x - 16, g.ins[0][1]], [x - 16, g.ins[1][1]]]) + S.dot(x - 16, y) + g.svg;
      return { svg: sv, in: [x - 16, y], out: g.out };
    };
    const title = (x, t, sub) => S.text(x, 24, t, { size: 13.5, weight: 700, anchor: 'middle' }) + cap(x, 42, sub, { weight: 500 });
    // NOT
    let a = inv(72, 110);
    s += title(100, 'NOT', '1 gate') + S.wire([[30, 110], a.in]) + S.fx(24, 115, 'A', { anchor: 'end' }) + a.svg + S.wire([a.out, [a.out[0] + 22, 110]]) + S.fx(100, 186, '~{A·A} = ~A', { size: 16, anchor: 'middle' });
    s += S.line(172, 14, 172, H - 14, { color: 'var(--c-line)', width: 1 });
    // AND
    const g1 = S.gateIO('nand', 222, 110, { h, ins: ['A', 'B'], lead: 22, out: null });
    a = inv(344, 110);
    s += title(308, 'AND', '2 gates') + g1.svg + S.wire([g1.out, a.in]) + a.svg + S.wire([a.out, [a.out[0] + 22, 110]]);
    s += S.fx((g1.out[0] + a.in[0]) / 2, 100, '~{A·B}', { size: 13, anchor: 'middle', color: S.MUTED });
    s += S.fx(308, 186, '~{~{A·B}} = A·B', { size: 16, anchor: 'middle' });
    s += S.line(440, 14, 440, H - 14, { color: 'var(--c-line)', width: 1 });
    // OR
    const ia = inv(510, 82);
    const ib = inv(510, 138);
    const go = S.gate('nand', 620, 110, { h });
    s += title(588, 'OR', '3 gates') + S.wire([[476, 82], ia.in]) + S.wire([[476, 138], ib.in]) + S.fx(470, 87, 'A', { anchor: 'end' }) + S.fx(470, 143, 'B', { anchor: 'end' });
    s += ia.svg + ib.svg + route(ia.out, go.ins[0], 594) + route(ib.out, go.ins[1], 594) + go.svg + S.wire([go.out, [go.out[0] + 22, 110]]);
    s += S.fx(578, 72, '~A', { size: 13, anchor: 'middle', color: S.MUTED }) + S.fx(578, 160, '~B', { size: 13, anchor: 'middle', color: S.MUTED });
    s += S.fx(588, 186, '~{~A·~B} = A + B', { size: 16, anchor: 'middle' });
    return s + S.close();
  }

  /* AND–OR turned into NAND–NAND by adding pairs of bubbles. */
  function nandNandSvg() {
    const W = 756;
    const H = 226;
    let s = S.open(W, H, 'Turning the AND-OR circuit for A B + C D into NAND gates in three stages. Stage 1: two AND gates feed an OR gate. Stage 2: a bubble is added at each end of the two wires between the levels; the pairs cancel, so the function is unchanged. Stage 3: an OR gate with bubbles on its inputs is a NAND gate, so the circuit is three NAND gates.');
    const stage = (x, t1, t2, o1, o2, title, sub, expr) => {
      const g1 = S.gateIO(t1, x + 44, 84, Object.assign({ h: 36, ins: ['A', 'B'], lead: 18, out: null }, o1));
      const g2 = S.gateIO(t1, x + 44, 144, Object.assign({ h: 36, ins: ['C', 'D'], lead: 18, out: null }, o1));
      const go = S.gateIO(t2, x + 142, 114, Object.assign({ h: 40, ins: [null, null], out: 'Y', outLead: 18 }, o2));
      s += S.text(x + 108, 22, title, { size: 13.5, weight: 700, anchor: 'middle' }) + cap(x + 108, 40, sub, { weight: 500 });
      s += g1.svg + g2.svg + route(g1.out, go.ins[0], x + 116) + route(g2.out, go.ins[1], x + 116) + go.svg;
      s += S.fx(x + 108, 206, expr, { size: 16, anchor: 'middle' });
    };
    stage(4, 'and', 'or', {}, {}, '1. AND–OR', 'the sum of products', 'A·B + C·D');
    s += S.text(249, 122, '=', { size: 24, weight: 600, anchor: 'middle', color: ACC });
    stage(262, 'nand', 'or', { bubbleColor: ACC }, { inBubbles: true, bubbleColor: ACC }, '2. Add bubbles in pairs', 'two on a wire cancel', '~{~{A·B}}  + ~{~{C·D}}');
    s += S.text(507, 122, '=', { size: 24, weight: 600, anchor: 'middle', color: ACC });
    stage(520, 'nand', 'nand', {}, {}, '3. NAND–NAND', 'OR with bubbles = NAND', '~{~{A·B}·~{C·D}}');
    return s + S.close();
  }

  EL.lesson({
    id: 'boolean-algebra',
    subcategory: 'logic',
    title: 'Boolean algebra and De Morgan’s theorems',
    summary: 'The rules for calculating with 0 and 1, duality, De Morgan’s theorems, step-by-step simplification, sum-of-products and product-of-sums forms, minterms and maxterms, and building everything from NAND gates.',
    level: 'beginner',
    minutes: 45,
    objectives: [
      'Use the basic laws and theorems of Boolean algebra, and form the dual of a rule',
      'Apply De Morgan’s theorems to break or join inversion bars',
      'Simplify an expression step by step and check the result with a truth table',
      'Write a function in sum-of-products and product-of-sums form',
      'Write canonical forms with minterms (Σm) and maxterms (ΠM)',
      'Build NOT, AND and OR from NAND gates alone',
    ],
    references: [
      { book: 'mano', where: 'Chapter 2, sections 2-2 Boolean Algebra and 2-3 Standard Forms (minterms, maxterms, SOP, POS)' },
      { book: 'brown', where: 'Chapter 2, sections 2.5 Boolean Algebra, 2.6 Synthesis Using AND, OR and NOT Gates, 2.7 NAND and NOR Logic Networks' },
      { book: 'hwang', where: 'Chapter 2, sections 2.5 Boolean Algebra and Boolean Function, 2.6 Minterms and Maxterms, 2.7 Canonical, Standard and Non-standard Forms' },
      { book: 'merrick', where: 'Chapter 3, Boolean Algebra and the Look-Up Table' },
      { book: 'kleitz', where: 'Chapter 5, Boolean Algebra and Reduction Techniques (5-1 to 5-3, 5-5 De Morgan’s Theorem, 5-7 The Universal Capability of NAND and NOR Gates)' },
      { book: 'maini', where: 'Chapter 6, Boolean Algebra and Simplification Techniques (6.1 to 6.4)' },
      { book: 'sarkar', where: 'Chapter 1, Combinational Circuits (1.12 Boolean Algebra and Its Postulates to 1.15 Logical Expression in SSOP and SPOS Form)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.2.4 Combinational Logic)' },
    ],
    tags: ['Boolean algebra', 'De Morgan', 'duality', 'SOP', 'POS', 'minterm', 'maxterm', 'canonical form', 'NAND'],
    blocks: [
      {
        type: 'text',
        md:
          'A truth table tells you *what* a circuit does, but not *how cheaply* it can be built. Two quite different-looking expressions can have exactly the same truth table — and one of them may need half as many gates. [[Boolean algebra]] is the set of rules that lets you rewrite an expression into an equivalent one, so you can shrink a circuit, prove that two circuits are the same, or convert a design to use only one type of gate.\n\n' +
          'The variables can only be 0 or 1, and there are only three operations: AND (·), OR (+) and NOT (overbar). Many rules look like ordinary algebra; a few do not, and those are the useful surprises.',
      },
      { type: 'text', md: '## The basic rules' },
      {
        type: 'text',
        md:
          'Each rule below comes as a pair. The second of each pair is the [[Duality|dual]] of the first: swap every AND with OR and every 0 with 1 (leave the variables and their bars alone). **If a rule is true, its dual is true as well**, so you only ever need to remember half of them.',
      },
      {
        type: 'table',
        head: ['Rule', 'AND form', 'OR form (the dual)'],
        rows: [
          ['Identity', '$A \\cdot 1 = A$', '$A + 0 = A$'],
          ['Null (dominance)', '$A \\cdot 0 = 0$', '$A + 1 = 1$'],
          ['Idempotent', '$A \\cdot A = A$', '$A + A = A$'],
          ['Complement', '$A \\cdot \\overline{A} = 0$', '$A + \\overline{A} = 1$'],
          ['Involution', '$\\overline{\\overline{A}} = A$', '(its own dual)'],
          ['Commutative', '$A\\,B = B\\,A$', '$A + B = B + A$'],
          ['Associative', '$(A\\,B)\\,C = A\\,(B\\,C)$', '$(A + B) + C = A + (B + C)$'],
          ['Distributive', '$A\\,(B + C) = A\\,B + A\\,C$', '$A + B\\,C = (A + B)(A + C)$'],
          ['Absorption', '$A\\,(A + B) = A$', '$A + A\\,B = A$'],
          ['Redundant literal', '$A\\,(\\overline{A} + B) = A\\,B$', '$A + \\overline{A}\\,B = A + B$'],
        ],
        caption: 'Laws and theorems of Boolean algebra. Each row’s two forms are duals of each other.',
      },
      {
        type: 'figure',
        svg: lawsSvg(),
        caption: 'The first four rows of the table as gates. Each OR picture is the AND picture above it with the gate shape and the constants 0 and 1 swapped: that is duality.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Not quite ordinary algebra',
        md: '$A + A = A$, not $2A$; $A + 1 = 1$; and the OR form of the distributive law, $A + B\\,C = (A + B)(A + C)$, has no counterpart for ordinary numbers. Get used to these three — they do most of the work when simplifying.',
      },
      {
        type: 'text',
        md:
          'Because each variable has only two values, any rule can be **proved by perfect induction**: write the truth table of both sides and check that the columns are identical. For example, $A + \\overline{A}\\,B = A + B$:',
      },
      {
        type: 'table',
        head: ['A', 'B', '$\\overline{A}\\,B$', '$A + \\overline{A}\\,B$', '$A + B$'],
        rows: [
          ['0', '0', '0', '0', '0'],
          ['0', '1', '1', '1', '1'],
          ['1', '0', '0', '1', '1'],
          ['1', '1', '0', '1', '1'],
        ],
        caption: 'The last two columns match in every row, so the two expressions are equal.',
      },
      { type: 'text', md: '## De Morgan’s theorems' },
      {
        type: 'text',
        md:
          'The two most useful rules of all deal with a bar over a whole AND or OR. In words: *“not (A and B)” is the same as “not A or not B”*, and *“not (A or B)” is the same as “not A and not B”*. Think of a door that opens only if you have a key **and** a badge — it stays shut if you lack the key **or** lack the badge. These are [[De Morgan’s theorem|De Morgan’s theorems]].',
      },
      {
        type: 'formula',
        tex: '\\overline{A \\cdot B} = \\overline{A} + \\overline{B} \\quad \\quad \\overline{A + B} = \\overline{A}\\,\\cdot\\,\\overline{B}',
        caption: 'De Morgan’s theorems: break the bar, change the operator',
      },
      {
        type: 'text',
        md:
          'The recipe works for any number of variables and for whole sub-expressions: **break the bar into pieces over each term, and change AND to OR (or OR to AND)**. For example $\\overline{A + B + C} = \\overline{A}\\,\\overline{B}\\,\\overline{C}$, and $\\overline{A\\,B + C} = \\overline{A\\,B}\\cdot\\overline{C} = (\\overline{A} + \\overline{B})\\,\\overline{C}$.\n\n' +
          'For gates this means a NAND is the same as an OR with inverted inputs, and a NOR is the same as an AND with inverted inputs — the “bubbles” can be pushed from the output to the inputs if the gate shape is swapped.',
      },
      {
        type: 'figure',
        svg: deMorganSvg(),
        caption: 'De Morgan’s theorems as gates. Slide the bubble from the output to every input and swap the shape, AND ↔ OR: the two symbols in each row are the same gate.',
      },
      {
        type: 'table',
        head: ['A', 'B', '$\\overline{A \\cdot B}$', '$\\overline{A} + \\overline{B}$', '$\\overline{A + B}$', '$\\overline{A}\\,\\cdot\\,\\overline{B}$'],
        rows: [
          ['0', '0', '1', '1', '1', '1'],
          ['0', '1', '1', '1', '0', '0'],
          ['1', '0', '1', '1', '0', '0'],
          ['1', '1', '0', '0', '0', '0'],
        ],
        caption: 'Truth-table proof of both theorems.',
      },
      {
        type: 'sim',
        id: 'gate-playground',
        params: { gate: 'NAND', n: 2 },
        caption: 'The panel shows the NAND truth table. Check De Morgan yourself: the output is 1 whenever A is 0 **or** B is 0 — exactly $\\overline{A} + \\overline{B}$.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Which expression equals $\\overline{A + \\overline{B}}$?',
          choices: ['$\\overline{A}\\,B$', '$\\overline{A} + B$', '$A\\,\\overline{B}$', '$\\overline{A}\\,\\overline{B}$'],
          answer: 0,
          explain: 'Break the bar and change + to ·: $\\overline{A}\\cdot\\overline{\\overline{B}} = \\overline{A}\\,B$ (the double bar cancels).',
        },
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Two common slips with bars',
        md:
          '* **A long bar is not two short bars.** $\\overline{A\\,B}$ (NAND) and $\\overline{A}\\,\\overline{B}$ (NOR, by De Morgan) are different functions: for A = 0, B = 1 the first is 1 and the second is 0. The table above shows it — compare its third and last columns.\n' +
          '* **Breaking the bar without changing the operator.** $\\overline{A + B}$ is $\\overline{A}\\cdot\\overline{B}$, never $\\overline{A} + \\overline{B}$. Every time a bar is cut, the AND or OR under the cut flips.\n\n' +
          'When in doubt, try one row of the truth table: a single row where the two sides differ proves they are not equal.',
      },
      { type: 'text', md: '## Simplifying step by step' },
      {
        type: 'text',
        md:
          'Simplification means using the rules to reach an equivalent expression with fewer terms and fewer [[Literal|literals]] (a literal is one appearance of a variable, with or without a bar). Fewer literals means fewer gate inputs; fewer terms means fewer gates. Useful moves: factor out common parts, look for $X + \\overline{X} = 1$, use absorption, and — a surprising trick — duplicate a term with $X = X + X$ so that it can be combined twice.',
      },
      {
        type: 'example',
        title: 'The majority function',
        problem: 'A 3-input majority circuit outputs 1 when at least two inputs are 1: $Y = \\overline{A}\\,B\\,C + A\\,\\overline{B}\\,C + A\\,B\\,\\overline{C} + A\\,B\\,C$. Simplify it.',
        steps: [
          'Each of the first three terms differs from $A\\,B\\,C$ in one variable. Use $A\\,B\\,C = A\\,B\\,C + A\\,B\\,C + A\\,B\\,C$ (idempotent law) so it can pair with all three.',
          '$Y = (\\overline{A}\\,B\\,C + A\\,B\\,C) + (A\\,\\overline{B}\\,C + A\\,B\\,C) + (A\\,B\\,\\overline{C} + A\\,B\\,C)$',
          'Factor each pair: $B\\,C\\,(\\overline{A} + A) + A\\,C\\,(\\overline{B} + B) + A\\,B\\,(\\overline{C} + C)$',
          'Each sum in parentheses is 1 (complement law): $Y = B\\,C + A\\,C + A\\,B$.',
          'From 4 terms with 12 literals to 3 terms with 6 literals.',
        ],
        answer: '$Y = A\\,B + A\\,C + B\\,C$',
        figure: {
          svg: majoritySvg(true),
          caption: 'The expression as given, built from gates: one AND gate for each term.',
        },
        solved: {
          svg: majoritySvg(),
          caption: 'The majority circuit before and after. Both have the same truth table, but the simplified one needs one gate less and 9 gate inputs instead of 16.',
        },
      },
      {
        type: 'example',
        title: 'Using De Morgan first',
        problem: 'Simplify $Y = \\overline{A\\,\\overline{B}}\\cdot(A + B)$.',
        steps: [
          'De Morgan on the first factor: $\\overline{A\\,\\overline{B}} = \\overline{A} + B$.',
          '$Y = (\\overline{A} + B)(A + B)$',
          'Multiply out: $\\overline{A}\\,A + \\overline{A}\\,B + A\\,B + B\\,B$',
          '$\\overline{A}\\,A = 0$ and $B\\,B = B$, so $Y = \\overline{A}\\,B + A\\,B + B$.',
          'Absorption: any term that contains B is swallowed by the term B on its own, so $Y = B$.',
          'Check one row: A = 1, B = 0 gives $\\overline{1 \\cdot 1} \\cdot 1 = 0$ = B. ✓',
        ],
        answer: '$Y = B$ — the whole circuit is just a wire from B.',
      },
      { type: 'text', md: '## Standard forms: SOP and POS' },
      {
        type: 'text',
        md:
          'Two layouts are used so often that they have names:\n\n' +
          '* **[[Sum of products]] (SOP)** — an OR of AND terms, e.g. $A\\,B + \\overline{A}\\,C$. Built as a layer of AND gates feeding one OR gate.\n' +
          '* **[[Product of sums]] (POS)** — an AND of OR terms, e.g. $(A + B)(\\overline{A} + C)$. Built as a layer of OR gates feeding one AND gate.\n\n' +
          'Both are *two-level* circuits: every signal passes through at most two gates (plus input inverters), which keeps them fast.',
      },
      {
        type: 'figure',
        svg: sopPosSvg(),
        caption: 'The two standard layouts, drawn for the two example expressions. Follow any input to the output: it passes through one gate of the first level and the single gate of the second level.',
      },
      { type: 'text', md: '## Minterms and maxterms' },
      {
        type: 'text',
        md:
          'A [[Minterm|minterm]] is an AND term that contains **every** variable exactly once, either plain or barred. It is 1 for exactly **one** row of the truth table: $A\\,\\overline{B}\\,C$ is 1 only for ABC = 101. Minterms are numbered by that row: $A\\,\\overline{B}\\,C$ is $m_5$. The rule for writing one: a 1 in the row gives the plain variable, a 0 gives the barred variable.\n\n' +
          'A [[Maxterm|maxterm]] is the dual idea: an OR term containing every variable, which is **0** for exactly one row. For row 101 the maxterm is $\\overline{A} + B + \\overline{C}$ = $M_5$ — here a 1 gives the *barred* variable. Each maxterm is the complement of the minterm with the same number: $M_i = \\overline{m_i}$.',
      },
      {
        type: 'table',
        head: ['Row', 'ABC', 'Minterm', 'Maxterm'],
        rows: mmRows,
        caption: 'Minterms and maxterms of three variables.',
      },
      {
        type: 'text',
        md:
          'Any function can be written straight from its truth table in two **canonical** forms:\n\n' +
          '* **Canonical SOP** — OR together the minterms of the rows where F = 1, written $F = \\Sigma m(\\ldots)$.\n' +
          '* **Canonical POS** — AND together the maxterms of the rows where F = 0, written $F = $ ΠM(…).\n\n' +
          'The two lists of numbers are complementary: every row appears in exactly one of them. Canonical forms are easy to write but rarely minimal; they are the starting point for simplification.',
      },
      {
        type: 'formula',
        tex: 'F = \\Sigma m(1, 2, 5, 7) = \\text{Π}M(0, 3, 4, 6)',
        caption: 'One function, two canonical descriptions (three variables A, B, C)',
      },
      {
        type: 'example',
        title: 'From a minterm list to expressions',
        problem: 'Write $F(A,B,C) = \\Sigma m(1, 2, 5, 7)$ in canonical SOP and canonical POS form, then give a simplified SOP.',
        steps: [
          'Rows 1, 2, 5, 7 are 001, 010, 101, 111 → minterms $\\overline{A}\\,\\overline{B}\\,C$, $\\overline{A}\\,B\\,\\overline{C}$, $A\\,\\overline{B}\\,C$, $A\\,B\\,C$.',
          'Canonical SOP: $F = \\overline{A}\\,\\overline{B}\\,C + \\overline{A}\\,B\\,\\overline{C} + A\\,\\overline{B}\\,C + A\\,B\\,C$.',
          'The 0 rows are 0, 3, 4, 6 (000, 011, 100, 110) → maxterms $(A + B + C)$, $(A + \\overline{B} + \\overline{C})$, $(\\overline{A} + B + C)$, $(\\overline{A} + \\overline{B} + C)$.',
          'Canonical POS: $F = (A + B + C)(A + \\overline{B} + \\overline{C})(\\overline{A} + B + C)(\\overline{A} + \\overline{B} + C)$.',
          'Simplify the SOP: $\\overline{A}\\,\\overline{B}\\,C + A\\,\\overline{B}\\,C = \\overline{B}\\,C$ and $A\\,\\overline{B}\\,C + A\\,B\\,C = A\\,C$ (the term $A\\,\\overline{B}\\,C$ is used twice). $\\overline{A}\\,B\\,\\overline{C}$ has no partner.',
        ],
        answer: '$F = \\overline{B}\\,C + A\\,C + \\overline{A}\\,B\\,\\overline{C}$',
        solved: {
          svg: canonicalSvg(),
          caption: 'The truth table of the example. Every row contributes to exactly one of the two forms: a 1-row gives a minterm, a 0-row gives a maxterm with the bars the other way around.',
        },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Which minterm is $A\\,\\overline{B}\\,\\overline{C}$ (A is the most significant bit)?',
          choices: ['$m_4$', '$m_1$', '$m_3$', '$m_6$'],
          answer: 0,
          explain: 'Plain A → 1, barred B → 0, barred C → 0: row 100 = 4, so it is $m_4$.',
        },
      },
      { type: 'text', md: '## Everything from NAND' },
      {
        type: 'text',
        md:
          'NAND is called a [[Universal gate|universal gate]]: NOT, AND and OR — and therefore any function at all — can be built from NAND gates alone. NOR is universal too. This matters in practice because NAND and NOR are the simplest and fastest gates in CMOS, so real circuits are full of them.',
      },
      {
        type: 'steps',
        title: 'Building the basic gates from 2-input NANDs',
        items: [
          { title: 'NOT from one NAND', md: 'Tie both inputs together: $\\overline{A \\cdot A} = \\overline{A}$.' },
          { title: 'AND from two NANDs', md: 'A NAND followed by a NAND-inverter: $\\overline{\\overline{A\\,B}} = A\\,B$.' },
          { title: 'OR from three NANDs', md: 'Invert each input with a NAND, then NAND the results: $\\overline{\\overline{A}\\cdot\\overline{B}} = A + B$ by De Morgan.' },
          { title: 'Any SOP as NAND–NAND', md: 'An AND–OR circuit becomes NAND–NAND by adding two bubbles on every wire between the levels (they cancel), then reading each OR-with-input-bubbles as a NAND. So $A\\,B + C\\,D = \\overline{\\overline{A\\,B}\\cdot\\overline{C\\,D}}$: three NAND gates.' },
        ],
      },
      {
        type: 'figure',
        svg: nandBuildSvg(),
        caption: 'The three basic gates from NAND gates only. A NAND with its inputs tied together is an inverter; the OR circuit is De Morgan’s theorem in hardware.',
      },
      {
        type: 'figure',
        svg: nandNandSvg(),
        caption: 'From AND–OR to NAND–NAND. The bubbles are added two to a wire, so nothing changes; then each gate is read as a NAND. The gate count stays at three.',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: the consensus theorem',
        md: 'In $A\\,B + \\overline{A}\\,C + B\\,C$ the last term is redundant: $A\\,B + \\overline{A}\\,C + B\\,C = A\\,B + \\overline{A}\\,C$. Whenever $B\\,C = 1$, either A = 1 (so $A\\,B = 1$) or A = 0 (so $\\overline{A}\\,C = 1$) — the first two terms already cover it. $B\\,C$ is called the *consensus* of the other two. Its dual is $(A + B)(\\overline{A} + C)(B + C) = (A + B)(\\overline{A} + C)$. Spotting redundant terms like this by algebra is hard — the next lesson shows Karnaugh maps, which make them visible.',
      },
      {
        type: 'keypoints',
        items: [
          'Boolean algebra rewrites expressions without changing the truth table; each law has a dual (swap AND/OR and 0/1).',
          'Key non-ordinary rules: $A + A = A$, $A + 1 = 1$, $A + A\\,B = A$, $A + \\overline{A}\\,B = A + B$, $A + B\\,C = (A + B)(A + C)$.',
          'De Morgan: $\\overline{A\\,B} = \\overline{A} + \\overline{B}$ and $\\overline{A + B} = \\overline{A}\\,\\overline{B}$ — break the bar, change the operator.',
          'SOP = OR of AND terms; POS = AND of OR terms; both are two-level circuits.',
          'A minterm is 1 in one row; a maxterm is 0 in one row. $F = \\Sigma m$(rows with 1) = ΠM(rows with 0).',
          'NAND (and NOR) is universal: any circuit can be built from it alone.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Simplify $A + A\\,B$.',
        choices: ['$A$', '$A\\,B$', '$A + B$', '$B$'],
        answer: 0,
        explain: 'Absorption: $A + A\\,B = A\\,(1 + B) = A \\cdot 1 = A$. Whenever $A\\,B$ is 1, A is already 1.',
      },
      {
        type: 'tf',
        q: '$A + 1 = 1$ for both values of A.',
        answer: true,
        explain: 'An OR with any input at 1 outputs 1 (null law). Its dual is $A \\cdot 0 = 0$.',
      },
      {
        type: 'mcq',
        q: 'Which expression is equal to $\\overline{A + B + C}$?',
        choices: ['$\\overline{A}\\,\\overline{B}\\,\\overline{C}$', '$\\overline{A} + \\overline{B} + \\overline{C}$', '$\\overline{A\\,B\\,C}$', '$A\\,B\\,C$'],
        answer: 0,
        explain: 'De Morgan for three variables: break the bar into three and change every + into AND.',
      },
      {
        type: 'multi',
        q: 'Which expressions are equal to $\\overline{A\\,B}$? Select all that apply.',
        choices: ['$\\overline{A} + \\overline{B}$', '$\\overline{A}\\,\\overline{B}$', 'the output of a NAND gate with inputs A and B', 'an OR gate fed with $\\overline{A}$ and $\\overline{B}$'],
        answer: [0, 2, 3],
        explain: 'De Morgan gives $\\overline{A} + \\overline{B}$, which is also an OR of the inverted inputs, and $\\overline{A\\,B}$ is by definition a NAND. $\\overline{A}\\,\\overline{B}$ is NOR, a different function.',
      },
      {
        type: 'match',
        q: 'Match each identity with the name of the rule.',
        pairs: [
          ['$A + A\\,B = A$', 'Absorption'],
          ['$A + \\overline{A} = 1$', 'Complement'],
          ['$A + B\\,C = (A + B)(A + C)$', 'Distributive (OR form)'],
          ['$\\overline{A\\,B} = \\overline{A} + \\overline{B}$', 'De Morgan'],
        ],
        explain: 'These four do most of the work in hand simplification.',
      },
      {
        type: 'text',
        q: 'Write the **dual** of the identity $A + 0 = A$. (Use `·` or `*` for AND.)',
        answer: ['A·1 = A', 'A*1 = A', 'A · 1 = A', 'A * 1 = A', 'A.1 = A', 'A1 = A', 'A·1=A', 'A*1=A', 'A.1=A', 'A1=A', 'A 1 = A'],
        placeholder: 'an identity like X*0 = 0',
        explain: 'Swap + for · and 0 for 1, keep the variable: $A \\cdot 1 = A$ — the AND form of the identity law.',
      },
      {
        type: 'numeric',
        q: 'How many 2-input NAND gates are needed to make a 2-input **OR** gate?',
        answer: 3,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        calc: { expr: '2+1', label: 'Two NANDs wired as inverters (one for A, one for B), plus one NAND that combines them' },
        explain: 'Two NANDs wired as inverters give $\\overline{A}$ and $\\overline{B}$; a third NAND gives $\\overline{\\overline{A}\\,\\overline{B}} = A + B$.',
      },
      {
        type: 'numeric',
        q: 'A function of four variables is $F = A$. How many minterms does its canonical SOP contain?',
        answer: 8,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        calc: '2^3',
        explain: 'F = 1 in every row with A = 1. B, C and D are free, so there are $2^3 = 8$ such rows (minterms 8–15).',
      },
      { type: 'gen', exercise: 'boolean-evaluate' },
      { type: 'gen', exercise: 'minterm-list' },
    ],
  });
})();
