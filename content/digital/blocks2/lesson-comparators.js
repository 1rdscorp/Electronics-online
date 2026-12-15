/* Combinational building blocks — lesson: Magnitude comparators and code converters */
(function () {
  'use strict';
  const R = String.raw;
  const SV = EL.regKit.svg;

  /* One bit of a comparator: XNOR for "equal", two ANDs with one inverted input for "bigger"/"smaller". */
  function cellSvg() {
    const W = 600, H = 222;
    let s = SV.open(W, H, 'A one-bit comparator: an XNOR gate signals equal bits, an AND gate with B inverted signals A bigger, an AND gate with A inverted signals B bigger');
    const aX = 118, bX = 152;
    s += SV.text(24, 65, 'Aᵢ', { size: 14, w: 700 });
    s += SV.text(24, 145, 'Bᵢ', { size: 14, w: 700 });
    s += SV.line([[46, 60], [aX, 60]]) + SV.line([[46, 140], [bX, 140]]);
    const g1 = SV.gate('AND', 260, 18, 54, 46);
    const g2 = SV.gate('XNOR', 260, 88, 54, 46);
    const g3 = SV.gate('AND', 260, 158, 54, 46);
    const nB = SV.gate('NOT', 184, g1.ins[1][1] - 9, 30, 18);
    const nA = SV.gate('NOT', 184, g3.ins[0][1] - 9, 30, 18);
    // A bus
    s += SV.line([[aX, g1.ins[0][1]], [aX, nA.ins[0][1]]]);
    s += SV.line([[aX, g1.ins[0][1]], g1.ins[0]]) + SV.dot(aX, 60);
    s += SV.line([[aX, g2.ins[0][1]], g2.ins[0]]) + SV.dot(aX, g2.ins[0][1]);
    s += SV.line([[aX, nA.ins[0][1]], nA.ins[0]]) + SV.line([nA.out, g3.ins[0]]);
    // B bus
    s += SV.line([[bX, g1.ins[1][1]], [bX, g3.ins[1][1]]]);
    s += SV.line([[bX, g1.ins[1][1]], nB.ins[0]]) + SV.line([nB.out, g1.ins[1]]);
    s += SV.line([[bX, g2.ins[1][1]], g2.ins[1]]) + SV.dot(bX, g2.ins[1][1]);
    s += SV.line([[bX, g3.ins[1][1]], g3.ins[1]]) + SV.dot(bX, 140);
    s += g1.svg + g2.svg + g3.svg + nB.svg + nA.svg;
    // outputs
    const outs = [
      [g1.out, 'g', 'A', 'B̄', '1 when this bit says A > B', 'var(--c-good)'],
      [g2.out, 'x', '', '', 'XNOR: 1 when the bits are equal', 'var(--c-digital)'],
      [g3.out, 'l', 'Ā', 'B', '1 when this bit says A < B', 'var(--c-analog)'],
    ];
    outs.forEach(([p, nm, a, b, txt, col]) => {
      s += SV.line([p, [p[0] + 36, p[1]]], { col });
      s += SV.text(p[0] + 42, p[1] + 5, nm + 'ᵢ' + (a ? ' = ' + a + 'ᵢ' + b + 'ᵢ' : ''), { size: 14, w: 700, col });
      s += SV.text(p[0] + 42, p[1] + 23, txt, { size: 11, w: 500, col: 'var(--c-muted)' });
    });
    return s + '</svg>';
  }

  /* Binary → Gray (one XOR per output, all in parallel) and Gray → binary (a chain of XORs). */
  function graySvg() {
    const W = 600, H = 256;
    let s = SV.open(W, H, 'Left: a 4-bit binary-to-Gray converter made of three XOR gates side by side. Right: a Gray-to-binary converter in which the XOR gates form a chain');
    const down = (cx, cy) => {
      // XOR gate pointing down, centre (cx, cy): body 34 long, 30 wide. ins[0] is the right input, ins[1] the left one.
      const g = SV.gate('XOR', -17, -15, 34, 30);
      const tr = ([lx, ly]) => [cx - ly, cy + lx];
      return { svg: '<g transform="translate(' + cx + ' ' + cy + ') rotate(90)">' + g.svg + '</g>', ins: g.ins.map(tr), out: tr(g.out) };
    };
    const yOut = 214, digit = '₃₂₁₀';
    const blue = { col: 'var(--c-digital)' };
    // ---------- left: binary → Gray
    s += SV.text(150, 16, 'binary → Gray', { anchor: 'middle', size: 12.5, w: 700, col: 'var(--c-muted)' });
    const xs = [60, 124, 188, 252];
    xs.forEach((x, k) => (s += SV.text(x, 40, 'B' + digit[k], { anchor: 'middle', size: 13, w: 700 })));
    s += SV.line([[xs[0], 46], [xs[0], yOut]], blue);
    s += SV.text(xs[0], yOut + 18, 'G' + digit[0], { anchor: 'middle', size: 13, w: 700, col: 'var(--c-digital)' });
    for (let k = 1; k < 4; k++) {
      const cx = xs[k] - 14, g = down(cx, 124);
      s += SV.line([[xs[k], 46], [xs[k], 76], [g.ins[0][0], 76], g.ins[0]]);
      s += SV.line([[xs[k - 1], 62], [g.ins[1][0], 62], g.ins[1]]) + SV.dot(xs[k - 1], 62);
      s += g.svg + SV.line([g.out, [cx, yOut]], blue);
      s += SV.text(cx, yOut + 18, 'G' + digit[k], { anchor: 'middle', size: 13, w: 700, col: 'var(--c-digital)' });
    }
    s += SV.text(150, yOut + 38, 'one gate delay for every output', { anchor: 'middle', size: 11, w: 500, col: 'var(--c-muted)' });
    s += SV.line([[300, 26], [300, H - 8]], { col: 'var(--c-line)', w: 1, dash: '4 4' });
    // ---------- right: Gray → binary
    s += SV.text(450, 16, 'Gray → binary', { anchor: 'middle', size: 12.5, w: 700, col: 'var(--c-muted)' });
    const xg = [350, 414, 478, 542], ys = [0, 80, 126, 172];
    xg.forEach((x, k) => (s += SV.text(x, 40, 'G' + digit[k], { anchor: 'middle', size: 13, w: 700 })));
    s += SV.line([[xg[0], 46], [xg[0], yOut]], blue);
    s += SV.text(xg[0], yOut + 18, 'B' + digit[0], { anchor: 'middle', size: 13, w: 700, col: 'var(--c-digital)' });
    let prevX = xg[0];
    for (let k = 1; k < 4; k++) {
      const cx = xg[k] - 14, g = down(cx, ys[k]);
      const tapY = ys[k] - 26;
      s += SV.line([[xg[k], 46], [xg[k], ys[k] - 31], [g.ins[0][0], ys[k] - 31], g.ins[0]]);
      s += SV.line([[prevX, tapY], [g.ins[1][0], tapY], g.ins[1]]) + SV.dot(prevX, tapY);
      s += g.svg + SV.line([g.out, [cx, yOut]], blue);
      s += SV.text(cx, yOut + 18, 'B' + digit[k], { anchor: 'middle', size: 13, w: 700, col: 'var(--c-digital)' });
      prevX = cx;
    }
    s += SV.text(450, yOut + 38, 'B₀ waits for three gates in a row', { anchor: 'middle', size: 11, w: 500, col: 'var(--c-muted)' });
    return s + '</svg>';
  }

  EL.lesson({
    id: 'comparators-digital',
    subcategory: 'combinational',
    title: 'Magnitude comparators and code converters',
    summary: 'How logic decides whether one binary number equals, exceeds or falls below another — XNOR equality, the MSB-first magnitude comparator, cascading and the subtractor shortcut — and how code converters translate between binary, Gray and BCD, designed from a truth table with Karnaugh maps.',
    level: 'beginner',
    minutes: 40,
    objectives: [
      'Build an equality comparator from XNOR gates and an AND gate',
      'Explain why a magnitude comparator decides from the most significant bit down, and write its A > B and A < B equations',
      'Cascade 4-bit comparators to compare wider numbers, or use a subtractor’s flags instead',
      'Convert between binary and Gray code with XOR gates and outline a BCD-to-binary conversion',
      'Design a code converter from its truth table using Karnaugh maps and don’t-cares',
    ],
    references: [
      { book: 'brown', where: 'Chapter 4, sections 4.4 Code Converters and 4.5 Arithmetic Comparison Circuits; Chapter 3, section 3.8 (Example 3.9: a comparator built from a subtractor and its flags)' },
      { book: 'mano', where: 'Chapter 1, section 1-7 Gray Codes; Chapter 3, section 3-1 (Example 3-1, a 4-bit equality comparator) and section 3-7 (Example 3-18, BCD-to-seven-segment decoder)' },
      { book: 'hwang', where: 'Chapter 4, section 4.11 Comparator' },
      { book: 'kleitz', where: 'Chapter 8, Code Converters, Multiplexers, and Demultiplexers (8-1 Comparators, 8-6 Code Converters)' },
      { book: 'maini', where: 'Chapter 7, Arithmetic Circuits (7.9 Magnitude Comparator)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.3.3 Encoders and Code Converters, 12.3.6 Comparators and Magnitude Comparator ICs)' },
    ],
    tags: ['comparator', 'magnitude comparator', 'equality', 'XNOR', 'cascading', 'code converter', 'Gray code', 'BCD', '74HC85'],
    blocks: [
      {
        type: 'text',
        md:
          'A thermostat asks “is the room colder than the setting?”, a counter that should count from 0 to 59 asks “have I reached 59?”, and every `if (a < b)` in a program becomes a question asked by hardware. A circuit that answers such questions about two binary numbers is a [[Magnitude comparator|magnitude comparator]]. It has three outputs, and for any pair of inputs exactly one of them is 1:\n\n' +
          '* $A > B$ (often called GT),\n* $A = B$ (EQ),\n* $A < B$ (LT).\n\n' +
          'The same lesson also covers [[Code converter|code converters]] — combinational circuits that translate a number from one binary code into another. Both are good examples of how a clear idea about numbers turns into a regular, repeating gate structure.',
      },
      { type: 'text', md: '## Equal or not? One XNOR per bit' },
      {
        type: 'text',
        md:
          'Two numbers are equal when **every** pair of bits is equal. For a single pair of bits the test is the XNOR gate — an [[XOR gate|XOR]] followed by an inverter. XOR gives 1 when its inputs differ, so XNOR gives 1 when they are the same. Call this signal $x_i$ for bit position $i$. An [[Equality comparator|equality comparator]] then ANDs all the $x_i$ together:',
      },
      {
        type: 'formula',
        tex: R`x_i = \overline{A_i \oplus B_i} \qquad E = x_3\,x_2\,x_1\,x_0`,
        caption: 'Equality of two 4-bit numbers',
        where: [['x_i', R`1 when bit $i$ of A equals bit $i$ of B`], ['E', R`1 when $A = B$`]],
      },
      {
        type: 'figure',
        svg: cellSvg(),
        caption: 'One bit position of a comparator. The XNOR output $x_i$ says “these two bits are equal”; $g_i = A_i\\overline{B_i}$ says “this bit alone would make A bigger” and $l_i = \\overline{A_i}B_i$ says “this bit alone would make B bigger”. For any pair of bits exactly one of the three is 1.',
      },
      { type: 'text', md: '## Which one is bigger? Decide from the top' },
      {
        type: 'text',
        md:
          'You compare two decimal numbers of the same length by reading from the left: 4**7**15 and 4**6**98 agree in the first digit, differ in the second, and that settles it — the remaining digits cannot change the answer. Binary works the same way, because each bit is worth more than all the bits to its right together ($2^3 = 8$ is more than $4 + 2 + 1 = 7$).\n\n' +
          'So a 4-bit comparator looks at the [[Most significant bit|most significant bit]] first. If $A_3 = 1$ and $B_3 = 0$, A is bigger, whatever the other bits are. If $A_3 = B_3$ ($x_3 = 1$) the decision passes to bit 2, and so on. Written as a sum of products:',
      },
      {
        type: 'formula',
        tex: R`G = A_3\overline{B_3} + x_3 A_2\overline{B_2} + x_3 x_2 A_1\overline{B_1} + x_3 x_2 x_1 A_0\overline{B_0}`,
        caption: 'A > B: “A wins at bit 3, or bit 3 ties and A wins at bit 2, or …”',
        where: [['G', R`1 when $A > B$`], ['x_i', R`equality of bit $i$ (XNOR)`], [R`A_i\overline{B_i}`, R`A has a 1 and B a 0 at bit $i$`]],
      },
      {
        type: 'formula',
        tex: R`L = \overline{A_3}B_3 + x_3\overline{A_2}B_2 + x_3 x_2\overline{A_1}B_1 + x_3 x_2 x_1\overline{A_0}B_0`,
        caption: 'A < B: the same pattern with the roles of A and B swapped',
        where: [['L', R`1 when $A < B$`]],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Saving gates',
        md: 'Because exactly one of G, E and L is 1, the third output can be made from the other two: $L = \\overline{G + E}$. Chips usually build all three directly so that every output has the same short delay.',
      },
      {
        type: 'sim',
        id: 'magnitude-comparator',
        params: { view: 'four', A: 11, B: 9 },
        caption: 'A 4-bit magnitude comparator. Each column compares one bit pair with an XNOR gate; the product terms on the right are tried from the top (bit 3) down, and the scan stops at the first column where the bits differ. Try A = B, then change only bit 0, then only bit 3.',
      },
      {
        type: 'example',
        title: 'Comparing 1010 with 1100',
        problem: 'A 4-bit comparator receives $A = 1010_2$ (10) and $B = 1100_2$ (12). Work out the $x_i$ signals and the three outputs.',
        steps: [
          'Bit by bit: $x_3 = \\overline{1 \\oplus 1} = 1$, $x_2 = \\overline{0 \\oplus 1} = 0$, $x_1 = \\overline{1 \\oplus 0} = 0$, $x_0 = \\overline{0 \\oplus 0} = 1$.',
          '$E = x_3x_2x_1x_0 = 0$ — the numbers differ.',
          'G: bit 3 gives $A_3\\overline{B_3} = 1 \\cdot 0 = 0$. Bit 2 gives $x_3A_2\\overline{B_2} = 1 \\cdot 0 \\cdot 0 = 0$. All later terms contain $x_2 = 0$, so $G = 0$.',
          'L: the second term is $x_3\\overline{A_2}B_2 = 1 \\cdot 1 \\cdot 1 = 1$, so $L = 1$.',
          'Bit 2 is the first position (from the top) where the numbers differ, and there B has the 1.',
        ],
        answer: '$E = 0$, $G = 0$, $L = 1$: A < B (10 < 12), decided at bit 2.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 4-bit comparator compares $A = 0111_2$ with $B = 1000_2$. Which bit position decides the result?',
          choices: ['Bit 3 (the MSB)', 'Bit 2', 'Bit 0 (the LSB)', 'All bits are needed equally'],
          answer: 0,
          explain: 'The bits already differ at bit 3, where B has the 1. That alone gives A < B (7 < 8); the three 1s of A in lower positions are worth only 7 together.',
        },
      },
      { type: 'text', md: '## Wider numbers: cascading' },
      {
        type: 'text',
        md:
          'Comparator chips such as the classic 74HC85 compare 4 bits and have three extra **cascade inputs** ($A>B_{in}$, $A=B_{in}$, $A<B_{in}$). They mean “here is what the *less* significant bits decided”. The chip uses them only when its own four bits are all equal — exactly like the next column in the scan above.\n\n' +
          'To compare two 8-bit numbers, the comparator for bits 3…0 feeds its outputs into the cascade inputs of the comparator for bits 7…4. The lowest comparator gets $A=B_{in} = 1$ and the other two inputs 0, meaning “no lower bits — treat them as equal”. Comparing $n$ bits takes $\\lceil n/4 \\rceil$ chips in a chain.',
      },
      {
        type: 'sim',
        id: 'magnitude-comparator',
        params: { view: 'eight' },
        caption: 'Two 4-bit comparators compare 8-bit numbers. The high nibble decides on its own whenever its bits differ; only when the high nibbles are equal does the answer come from the low comparator through the cascade inputs.',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: chains are slow, trees are fast',
        md: 'In a chain the decision may have to ripple through every comparator, so the delay grows with the number of chips, like the carry in a [[Ripple-carry adder|ripple-carry adder]]. A faster arrangement compares all nibbles **at the same time** and then feeds the per-nibble results (“greater”, “equal”, “less”) into one more comparator-like stage that again decides from the top. With $k$ levels of such a tree you can compare $4^k$ bits in only $k$ comparator delays — the same idea as carry lookahead.',
      },
      { type: 'text', md: '## The subtractor shortcut' },
      {
        type: 'text',
        md:
          'If a circuit already contains an adder-subtractor ([adders lesson](#lesson-adders)), it can compare numbers for free: compute $A - B$ and look at the flags.\n\n' +
          '* **Zero flag** Z = 1 when every result bit is 0, i.e. $A = B$.\n' +
          '* For **unsigned** numbers: the subtraction $A + \\overline{B} + 1$ produces a carry-out $C = 1$ when $A \\ge B$ and $C = 0$ (a *borrow*) when $A < B$.\n' +
          '* For **signed** ([[Two’s complement|two’s complement]]) numbers the sign bit alone is not enough because the subtraction can [[Overflow|overflow]]: $A < B$ exactly when $N \\oplus V = 1$, where N is the sign bit of the result and V the overflow flag.\n\n' +
          'This is how a processor implements `if (a < b)`: one subtraction, then a branch that tests the flags.',
      },
      {
        type: 'table',
        caption: 'Reading a comparison from the flags of A − B',
        head: ['Relation', 'Unsigned numbers', 'Signed numbers'],
        rows: [
          ['$A = B$', '$Z = 1$', '$Z = 1$'],
          ['$A < B$', '$C = 0$ (borrow)', '$N \\oplus V = 1$'],
          ['$A \\ge B$', '$C = 1$', '$N \\oplus V = 0$'],
          ['$A > B$', '$C = 1$ and $Z = 0$', '$N \\oplus V = 0$ and $Z = 0$'],
        ],
      },
      {
        type: 'example',
        title: 'One subtraction, read twice',
        problem: 'A 4-bit adder-subtractor computes $A - B$ for $A = 0101$ and $B = 1101$. What do the flags say when the numbers are unsigned, and what when they are signed (two’s complement)?',
        steps: [
          'Subtract by adding the complement: $A + \\overline{B} + 1 = 0101 + 0010 + 1 = 1000$. There is no carry out of bit 3 (5 + 2 + 1 = 8 still fits in four bits).',
          'Flags: $Z = 0$ (the result is not zero), $C = 0$, $N = 1$ (the top bit of the result).',
          'Overflow: read as signed numbers this was $(+5) - (-3) = (+5) + (+3)$. Two positive numbers gave a result with the sign bit set, so $V = 1$.',
          'Unsigned reading: $C = 0$ is a borrow, so $A < B$ — and indeed 5 < 13.',
          'Signed reading: $N \\oplus V = 1 \\oplus 1 = 0$ and $Z = 0$, so $A > B$ — and indeed +5 > −3.',
        ],
        answer: 'The same bits give $A < B$ as unsigned numbers (5 < 13) and $A > B$ as signed numbers (+5 > −3). The subtraction is the same; only the flags that are tested differ.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'How many 4-bit comparator chips are needed, in a cascade, to compare two 20-bit unsigned numbers?',
          answer: 5,
          tolerance: 0,
          calc: '20/4',
          explain: '$\\lceil 20 / 4 \\rceil = 5$ chips: one per nibble, each passing its decision up to the next more significant one.',
        },
      },
      { type: 'text', md: '## Code converters' },
      {
        type: 'text',
        md:
          'The same number can be written in several binary codes, each good for something: plain binary for arithmetic, [[Gray code]] for position encoders and counters that must change only one bit at a time, BCD for decimal displays, seven-segment patterns for driving the display itself. The [digital codes lesson](#lesson-digital-codes) explains the codes; here we build the circuits that translate between them.\n\n' +
          '**Binary → Gray.** Each Gray bit says whether two neighbouring binary bits differ — an XOR. The top bit is copied.\n\n' +
          '**Gray → binary.** Going back, each binary bit is the XOR of the Gray bit with the binary bit *above* it, which must be worked out first. The XORs form a chain.',
      },
      {
        type: 'formula',
        tex: R`G_{n-1} = B_{n-1}, \quad G_i = B_{i+1} \oplus B_i \qquad\qquad B_{n-1} = G_{n-1}, \quad B_i = B_{i+1} \oplus G_i`,
        caption: 'Binary ↔ Gray for an n-bit number (i runs from n − 2 down to 0)',
        where: [['B_i', 'bit i of the binary number'], ['G_i', 'bit i of the Gray-code word']],
      },
      {
        type: 'figure',
        svg: graySvg(),
        caption: 'The two directions look alike but behave differently. Binary → Gray needs one XOR per bit, all working in parallel. Gray → binary is a chain: each output feeds the next gate, so the lowest bit waits for $n-1$ gate delays.',
      },
      {
        type: 'example',
        title: 'Both directions with 4 bits',
        problem: 'Convert the binary number $1101_2$ to Gray code, then convert the result back.',
        steps: [
          'To Gray: $G_3 = B_3 = 1$; $G_2 = 1 \\oplus 1 = 0$; $G_1 = 1 \\oplus 0 = 1$; $G_0 = 0 \\oplus 1 = 1$ → $1011$.',
          'Back: $B_3 = G_3 = 1$; $B_2 = B_3 \\oplus G_2 = 1 \\oplus 0 = 1$; $B_1 = B_2 \\oplus G_1 = 1 \\oplus 1 = 0$; $B_0 = B_1 \\oplus G_0 = 0 \\oplus 1 = 1$ → $1101$ ✓.',
        ],
        answer: '$1101_2$ (13) is $1011$ in Gray code.',
      },
      {
        type: 'text',
        md:
          '**BCD → binary.** A two-digit BCD number holds a tens digit $T$ and a units digit $U$, four bits each. Its value is $10T + U$, and since $10T = 8T + 2T$, the converter only needs shifted copies of T and two additions: $T$ shifted left by three places, plus $T$ shifted left by one, plus $U$. For BCD $0100\\;0111$ (47): $32 + 8 + 7 = 47 = 101111_2$. Wider BCD numbers repeat the idea with more adders. (The well-known shift-and-add-3 method, “double dabble”, goes the **other** way, from binary to BCD. Run backwards — shift right, then subtract 3 from every digit that is 8 or more — it also turns BCD into binary, one bit per clock, in a sequential circuit.)\n\n' +
          '**BCD → seven segments** is the decoder you met in the [decoders lesson](#lesson-decoders-encoders): one output per segment, each a function of the four BCD bits.',
      },
      { type: 'text', md: '## Designing a converter from its truth table' },
      {
        type: 'steps',
        title: 'Recipe for any code converter',
        items: [
          { title: 'Write the truth table', md: 'One row for every legal input code, one column for every output bit. Input codes that can never occur (for BCD: 1010 to 1111) get **don’t-cares** (×) in every output.' },
          { title: 'One Karnaugh map per output', md: 'Each output bit is its own Boolean function of the inputs. Fill its [[Karnaugh map|K-map]] with 1s, 0s and ×s.' },
          { title: 'Group, using the don’t-cares', md: 'Treat a × as 1 when it makes a group bigger, as 0 otherwise. Bigger groups mean fewer literals.' },
          { title: 'Read off and draw', md: 'Write each output as a minimal sum of products. Look for XOR patterns (checkerboards in the map) and for shared terms between outputs.' },
        ],
      },
      {
        type: 'example',
        title: 'A BCD nine’s-complement converter',
        problem: 'Design a circuit whose input is a BCD digit $N = ABCD$ (A is the MSB) and whose output $WXYZ$ is the BCD digit $9 - N$. (Nine’s complements are used for decimal subtraction.)',
        steps: [
          'Truth table for the ten legal inputs: 0→1001, 1→1000, 2→0111, 3→0110, 4→0101, 5→0100, 6→0011, 7→0010, 8→0001, 9→0000. Inputs 10…15 are don’t-cares.',
          '**Z:** the output is odd exactly when N is even, so $Z = \\overline{D}$.',
          '**Y:** the column Y is 1 for N = 2, 3, 6, 7 — exactly the inputs with $C = 1$ (8 and 9 have C = 0). So $Y = C$.',
          '**X:** 1 for N = 2, 3, 4, 5. In the K-map these are the cells $\\overline{B}C$ (2, 3) and $B\\overline{C}$ (4, 5); the don’t-cares 10, 11 and 12, 13 let both groups grow to four cells without A. So $X = \\overline{B}C + B\\overline{C} = B \\oplus C$.',
          '**W:** 1 only for N = 0 and 1. The neighbours 8 and 9 are real 0s, so the group cannot drop A: $W = \\overline{A}\\,\\overline{B}\\,\\overline{C}$.',
          'Check one row: N = 6 = 0110 → $W = 0$, $X = 1 \\oplus 1 = 0$, $Y = 1$, $Z = 1$ → 0011 = 3 = 9 − 6 ✓.',
        ],
        answer: '$W = \\overline{A}\\,\\overline{B}\\,\\overline{C}$, $X = B \\oplus C$, $Y = C$, $Z = \\overline{D}$ — one 3-input AND (with inverted inputs), one XOR and one inverter.',
      },
      {
        type: 'keypoints',
        items: [
          R`Equality: one XNOR per bit, $x_i = \overline{A_i \oplus B_i}$, then $E = $ AND of all $x_i$.`,
          'A magnitude comparator decides at the most significant bit where A and B differ: whoever has the 1 there is bigger.',
          R`$G = A_3\overline{B_3} + x_3A_2\overline{B_2} + \dots$ and $L$ the same with A and B swapped; exactly one of G, E, L is 1.`,
          R`4-bit comparators cascade through their $>, =, <$ inputs (lowest stage: “=” tied to 1); $n$ bits need $\lceil n/4 \rceil$ of them.`,
          'A subtractor compares too: Z = 1 means equal; unsigned A < B shows as a borrow (C = 0); signed A < B as N ⊕ V = 1.',
          R`Binary → Gray: $G_i = B_{i+1} \oplus B_i$ (parallel). Gray → binary: $B_i = B_{i+1} \oplus G_i$ (a chain).`,
          'Any code converter can be designed from its truth table with one K-map per output; unused input codes are don’t-cares.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What does a 2-input XNOR gate output when its inputs are 1 and 0?',
        choices: ['0', '1', 'It depends on which input is 1', 'The previous value'],
        answer: 0,
        explain: 'XNOR is 1 only when its inputs are **equal**. 1 and 0 differ, so the output is 0 — which is why XNOR is the one-bit equality test.',
      },
      {
        type: 'numeric',
        q: 'An equality comparator for two 12-bit numbers is built from 2-input XNOR gates and one wide AND gate. How many XNOR gates does it need?',
        answer: 12,
        tolerance: 0,
        explain: 'One XNOR per bit pair: **12** XNOR gates, whose outputs all go into a 12-input AND.',
      },
      {
        type: 'mcq',
        q: 'A comparator receives $A = 1001_2$ and $B = 0111_2$. Which outputs are 1?',
        choices: ['Only A > B', 'Only A < B', 'Only A = B', 'A > B and A < B'],
        answer: 0,
        explain: 'At bit 3, A has a 1 and B a 0, so A > B immediately (9 > 7). Exactly one output is ever 1.',
      },
      {
        type: 'tf',
        q: 'In a cascade of 4-bit comparators, the comparator handling the most significant bits uses its cascade inputs only when its own four bit pairs are all equal.',
        answer: true,
        explain: 'If any of its own bit pairs differ, the highest differing bit decides and the lower bits are irrelevant. Only a tie passes the decision down to the cascade inputs.',
      },
      {
        type: 'multi',
        q: 'An unsigned subtraction $A - B$ is done with a 4-bit adder ($A + \\overline{B} + 1$). Which statements are correct? Select all that apply.',
        choices: [
          'If all result bits are 0, then A = B',
          'If the carry-out is 0, then A < B',
          'If the carry-out is 1 and the result is not zero, then A > B',
          'The sign bit of the result alone tells whether A < B for unsigned numbers',
        ],
        answer: [0, 1, 2],
        explain: 'Zero result means equal; for unsigned numbers the carry-out is 0 exactly when a borrow was needed (A < B). The top result bit is only meaningful as a sign for signed numbers, and even then overflow must be considered.',
      },
      {
        type: 'text',
        q: 'Convert the binary number $1011_2$ to 4-bit Gray code.',
        answer: ['1110', '1 1 1 0', '11 10'],
        explain: '$G_3 = 1$, $G_2 = 1 \\oplus 0 = 1$, $G_1 = 0 \\oplus 1 = 1$, $G_0 = 1 \\oplus 1 = 0$ → **1110**.',
      },
      {
        type: 'order',
        q: 'Put the steps for designing a code converter in order.',
        items: [
          'Write the truth table, with don’t-cares for input codes that never occur',
          'Draw one Karnaugh map for each output bit',
          'Group the 1s, using don’t-cares where they make groups bigger',
          'Write the minimal expressions and draw the circuit',
        ],
        explain: 'The truth table defines the converter; each output is then minimised separately in its own K-map before the circuit is drawn.',
      },
      {
        type: 'match',
        q: 'Match each circuit with its typical structure.',
        pairs: [
          ['Equality comparator', 'XNOR per bit, then one AND'],
          ['Binary → Gray converter', 'one XOR per bit pair, all in parallel'],
          ['Gray → binary converter', 'a chain of XOR gates'],
          ['BCD → seven-segment', 'seven outputs, each a function of four inputs'],
        ],
        explain: 'Equality ANDs the per-bit XNOR results; binary → Gray needs only neighbouring bits; Gray → binary needs the binary bit above, hence a chain; the seven-segment decoder has one function per segment.',
      },
      {
        type: 'numeric',
        q: 'Two 4-bit comparators are cascaded to compare 8-bit numbers. The low comparator’s cascade inputs are tied off. What constant goes into its $A=B_{in}$ input (0 or 1)?',
        answer: 1,
        tolerance: 0,
        explain: 'There are no lower bits, so the lowest stage must be told “everything below me is **equal**”: $A=B_{in} = 1$, the other two cascade inputs 0.',
      },
      { type: 'gen', exercise: 'comparator-output' },
      {
        type: 'numeric',
        q: 'A Gray-to-binary converter for 8-bit words is a chain of 2-input XOR gates, each with a delay of 2 ns. In the worst case, how long after the Gray word changes is the lowest binary bit $B_0$ valid?',
        answer: 14,
        unit: 'ns',
        tolerance: 0.01,
        calc: '(8-1)*2e-9',
        explain: '$B_7$ is a copy of $G_7$ and needs no gate. Every lower bit adds one XOR to the chain, so $B_0$ waits for $8 - 1 = 7$ gates: $7 \\times 2\\text{ ns} = $ **14 ns**. In the other direction, binary → Gray, every bit is ready after one gate delay (2 ns).',
      },
    ],
  });
})();
