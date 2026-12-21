/* Combinational building blocks — lesson: Adders and subtractors */
(function () {
  'use strict';
  const R = String.raw;

  /* A 4-bit adder–subtractor: XOR gates on B, SUB as carry-in. */
  function addSubSvg() {
    const W = 600, H = 250;
    const txt = (x, y, s, o = '', col = 'var(--c-ink)', size = 12, w = 600) =>
      '<text x="' + x + '" y="' + y + '" ' + o + ' style="font:' + w + ' ' + size + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    const line = (pts, col = 'var(--c-ink)', wd = 1.7) =>
      '<polyline points="' + pts.map((p) => p.join(',')).join(' ') + '" style="fill:none;stroke:' + col + ';stroke-width:' + wd + ';stroke-linejoin:round"/>';
    const dot = (x, y, col) => '<circle cx="' + x + '" cy="' + y + '" r="3.2" style="fill:' + col + '"/>';
    // XOR gate pointing down, centered at (cx, cy): drawn pointing right, then rotated
    const xor = (cx, cy) =>
      '<g transform="translate(' + cx + ',' + cy + ') rotate(90)">' +
      '<path d="M-19,-14 q 9,14 0,28" style="fill:none;stroke:var(--c-ink);stroke-width:1.6"/>' +
      '<path d="M-15,-14 q 9,14 0,28 q 22,-2 30,-14 q -8,-12 -30,-14 z" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:1.6"/></g>';
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="A four-bit adder-subtractor: each B bit passes through an XOR gate controlled by SUB, and SUB is also the carry into the first full adder">';
    const fx = (i) => 436 - i * 128; // full adder x (bit 0 on the right)
    const subY = 50, faY = 136, faH = 56, fw = 84;
    // SUB line first so that the gates are drawn on top of it
    s += line([[fx(3) + 67, subY], [572, subY], [572, faY + 34], [fx(0) + fw, faY + 34]], 'var(--c-warn)', 1.8);
    s += txt(568, subY - 8, 'SUB', 'text-anchor="end"', 'var(--c-warn)', 12, 700);
    s += txt(566, faY + 28, 'C₀', 'text-anchor="end"', 'var(--c-warn)', 11.5);
    for (let i = 0; i < 4; i++) {
      const x = fx(i), cx = x + 60, cy = 84;
      s += line([[x + 18, 24], [x + 18, faY]]); // A_i
      s += txt(x + 18, 16, 'A' + '₀₁₂₃'[i], 'text-anchor="middle"');
      s += line([[cx - 7, 24], [cx - 7, cy - 13]]); // B_i into the XOR
      s += txt(cx - 7, 16, 'B' + '₀₁₂₃'[i], 'text-anchor="middle"');
      s += line([[cx + 7, subY], [cx + 7, cy - 13]], 'var(--c-warn)', 1.6); // SUB tap
      s += dot(cx + 7, subY, 'var(--c-warn)');
      s += line([[cx, cy + 15], [cx, faY]], 'var(--c-digital)', 1.8); // B_i ⊕ SUB
      s += xor(cx, cy);
      s += '<rect x="' + x + '" y="' + faY + '" width="' + fw + '" height="' + faH + '" rx="7" style="fill:var(--c-panel);stroke:var(--c-digital);stroke-width:2"/>';
      s += txt(x + fw / 2, faY + faH / 2 + 5, 'FA', 'text-anchor="middle"', 'var(--c-digital)', 14, 700);
      s += line([[x + fw / 2, faY + faH], [x + fw / 2, 222]], 'var(--c-good)', 2);
      s += txt(x + fw / 2, 238, 'S' + '₀₁₂₃'[i], 'text-anchor="middle"', 'var(--c-good)', 12.5, 700);
      if (i < 3) {
        s += line([[x, faY + 34], [fx(i + 1) + fw, faY + 34]], 'var(--c-accent)', 2);
        s += txt((x + fx(i + 1) + fw) / 2, faY + 27, 'C' + '₀₁₂₃₄'[i + 1], 'text-anchor="middle"', 'var(--c-accent)', 11.5);
      }
    }
    s += line([[fx(3), faY + 34], [14, faY + 34]], 'var(--c-accent)', 2);
    s += txt(16, faY + 27, 'C₄', '', 'var(--c-accent)', 11.5, 700);
    return s + '</svg>';
  }

  EL.lesson({
    id: 'adders',
    subcategory: 'combinational',
    title: 'Adders and subtractors',
    summary: 'How gates add: the half adder, the full adder, ripple-carry adders and their carry delay, subtraction with two’s complement in an adder-subtractor, the overflow flag, and a first look at carry lookahead.',
    level: 'beginner',
    minutes: 45,
    objectives: [
      'Write the truth tables and equations of the half adder and the full adder',
      'Build a multi-bit ripple-carry adder from full adders and add binary numbers column by column',
      'Estimate the worst-case delay of a ripple-carry adder',
      'Subtract with an adder using two’s complement, and explain the adder-subtractor circuit',
      'Detect signed overflow with V = C₄ ⊕ C₃ and tell it apart from an unsigned carry',
      'Explain the idea of generate, propagate and carry lookahead',
    ],
    references: [
      { book: 'brown', where: 'Chapter 3, sections 3.2 Addition of Unsigned Numbers, 3.3 Signed Numbers (adder and subtractor unit, arithmetic overflow) and 3.4 Fast Adders' },
      { book: 'mano', where: 'Chapter 3, sections 3-9 Binary Adders, 3-10 Binary Subtraction and 3-11 Binary Adder-Subtractors' },
      { book: 'hwang', where: 'Chapter 4, sections 4.2 Adder (full adder, ripple-carry adder, carry-lookahead adder), 4.3 Two’s Complement Binary Numbers, 4.4 Subtractor and 4.5 Adder-Subtractor Combination' },
      { book: 'merrick', where: 'Chapter 10, Numbers and Math: addition, subtraction and how FPGAs implement math operations' },
      { book: 'kleitz', where: 'Chapter 7, Arithmetic Operations and Circuits (7-6 Arithmetic Circuits, 7-7 Four-Bit Full-Adder ICs)' },
      { book: 'maini', where: 'Chapter 7, Arithmetic Circuits (7.3 Arithmetic Circuits – Basic Building Blocks, 7.4 Adder–Subtractor, 7.5 BCD Adder)' },
      { book: 'sarkar', where: 'Chapter 1, Combinational Circuits (1.24 Digital Arithmetic Half Adder/Half Subtractor to 1.27 n Bit Parallel Full Adder)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.3.4 Binary Adders, 12.3.5 Binary Adder/Subtractor)' },
    ],
    tags: ['adder', 'half adder', 'full adder', 'ripple carry', 'subtractor', 'two’s complement', 'overflow', 'carry lookahead'],
    blocks: [
      {
        type: 'text',
        md:
          'Adding in [[Binary|binary]] works exactly like adding on paper in decimal, only with two digits. Line the numbers up, add each column from the right, and whenever a column overflows, write down the low digit and **carry** a 1 into the next column. In binary a column overflows very easily: $1 + 1 = 10_2$ — sum 0, carry 1.\n\n' +
          'So a hardware adder needs a small circuit for **one column**, repeated once per bit. Each copy adds two bits plus the [[Carry|carry]] that arrives from the column on its right, and passes its own carry to the left. This lesson builds that column circuit from gates and then chains it.',
      },
      { type: 'text', md: '## The half adder' },
      {
        type: 'text',
        md: R`The rightmost column has no incoming carry, so it adds just two bits $A$ and $B$. Look at the four cases: the **sum** bit is 1 when exactly one input is 1 — that is XOR — and the **carry** is 1 only when both are 1 — that is AND. This two-gate circuit is a [[Half adder|half adder]].`,
      },
      {
        type: 'table',
        caption: 'Half adder',
        head: ['A', 'B', 'Carry C', 'Sum S', 'A + B in decimal'],
        rows: [['0', '0', '0', '0', '0'], ['0', '1', '0', '1', '1'], ['1', '0', '0', '1', '1'], ['1', '1', '1', '0', '2']],
      },
      {
        type: 'formula',
        tex: R`S = A \oplus B \quad\quad C = A\,B`,
        caption: 'Half adder: one XOR gate and one AND gate',
      },
      { type: 'text', md: '## The full adder' },
      {
        type: 'text',
        md:
          R`Every other column has **three** bits to add: $A_i$, $B_i$ and the carry-in $C_i$. The result is between 0 and 3, which fits in two bits: a sum bit $S_i$ and a carry-out $C_{i+1}$. A circuit that does this is a [[Full adder|full adder]]. The sum is 1 when an **odd** number of inputs are 1 (a 3-input XOR); the carry is 1 when **at least two** inputs are 1 (the *majority* function).` +
          '\n\n' +
          R`A tidy way to build it is from two half adders. The first adds $A$ and $B$ and produces $P = A \oplus B$ and $G = A B$. The second adds $P$ and the carry-in: the sum is $P \oplus C_{in}$, and its carry $T = P\,C_{in}$. A carry leaves the column if either half adder made one: $C_{out} = G + T$. The labels P, G and T in the animation are these three internal signals.`,
      },
      {
        type: 'formula',
        tex: R`S = A \oplus B \oplus C_{in}`,
        caption: 'Full adder, sum bit: 1 when an odd number of the three inputs are 1',
      },
      {
        type: 'formula',
        tex: R`C_{out} = A\,B + C_{in}\,(A \oplus B)`,
        caption: R`Full adder, carry out: 1 when at least two inputs are 1. Multiplied out it is $A\,B + A\,C_{in} + B\,C_{in}$.`,
        where: [['C_{in}', 'carry into this column'], ['C_{out}', 'carry to the next column']],
      },
      {
        type: 'sim',
        id: 'full-adder',
        params: { view: 'fa' },
        caption: 'The full adder built from two half adders and an OR gate. It steps through all eight input combinations by itself; switch *auto* off and set A, B and Cin by hand. Watch new values travel through the gates (orange rings show a gate whose output is about to change) and compare the timing diagram: S and Cout settle a few gate delays after the inputs change.',
      },
      {
        type: 'table',
        caption: 'Full adder truth table',
        head: ['A', 'B', '$C_{in}$', '$C_{out}$', 'S', 'total'],
        rows: [
          ['0', '0', '0', '0', '0', '0'],
          ['0', '0', '1', '0', '1', '1'],
          ['0', '1', '0', '0', '1', '1'],
          ['0', '1', '1', '1', '0', '2'],
          ['1', '0', '0', '0', '1', '1'],
          ['1', '0', '1', '1', '0', '2'],
          ['1', '1', '0', '1', '0', '2'],
          ['1', '1', '1', '1', '1', '3'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A full adder has $A = 1$, $B = 0$, $C_{in} = 1$. What are $C_{out}$ and $S$?',
          choices: ['$C_{out} = 1$, $S = 0$', '$C_{out} = 0$, $S = 1$', '$C_{out} = 1$, $S = 1$', '$C_{out} = 0$, $S = 0$'],
          answer: 0,
          explain: '1 + 0 + 1 = 2 = 10₂, so the carry-out is **1** and the sum bit is **0**.',
        },
      },
      { type: 'text', md: '## The ripple-carry adder' },
      {
        type: 'text',
        md: R`To add two $n$-bit numbers, place $n$ full adders side by side and connect each carry-out to the carry-in of the next column on the left. The first carry-in $C_0$ is 0 for plain addition; the last carry-out $C_n$ is the extra bit of the result. This is a [[Ripple-carry adder|ripple-carry adder]] — the name describes what the carries do.`,
      },
      {
        type: 'example',
        title: 'Adding two 4-bit numbers',
        problem: 'Add $A = 1011_2$ (11) and $B = 0110_2$ (6) with a 4-bit ripple-carry adder ($C_0 = 0$). Give every carry and the result.',
        steps: [
          'Column 0: $1 + 0 + C_0(0) = 1$ → $S_0 = 1$, $C_1 = 0$.',
          'Column 1: $1 + 1 + 0 = 2 = 10_2$ → $S_1 = 0$, $C_2 = 1$.',
          'Column 2: $0 + 1 + 1 = 2$ → $S_2 = 0$, $C_3 = 1$.',
          'Column 3: $1 + 0 + 1 = 2$ → $S_3 = 0$, $C_4 = 1$.',
          'The four sum bits are $S_3S_2S_1S_0 = 0001$ and the carry-out is $C_4 = 1$. Together: $1\\,0001_2 = 17$ ✓ (11 + 6 = 17).',
        ],
        answer: 'Sum bits 0001 with carry-out 1, i.e. the 5-bit result 10001₂ = 17. With only 4 bits available, the carry-out says the unsigned result did not fit.',
      },
      {
        type: 'text',
        md:
          'The price of this simple structure is **time**. Column 3 cannot produce its final answer until its carry-in is final, which waits for column 2, which waits for column 1… In the worst case a carry created in column 0 must ripple through every stage — for example $1111 + 0001$, where it passes all four columns and comes out as $C_4$. If each full adder needs about two gate delays to pass a carry on, an $n$-bit ripple-carry adder needs roughly $2n$ gate delays: 8 for 4 bits, 64 for 32 bits.\n\n' +
          'Until the carries have settled, the sum outputs may show wrong, temporary values. Try it below: choose the preset 7 + 1 and watch the carry crawl from right to left, then compare with 3 + 4, where no carry is created at all, and with 15 + 1, the longest ripple a 4-bit adder can have.',
      },
      {
        type: 'sim',
        id: 'full-adder',
        params: { view: 'ripple' },
        caption: 'A 4-bit ripple-carry adder-subtractor. Pick a preset (each one starts from a cleared adder, 0 + 0, so the *Settled after* times can be compared) or set A and B bit by bit; the trace shows when each sum bit and carry settles. The flags show the carry-out $C_4$ and the signed overflow V.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'In a ripple-carry adder each full adder passes a carry on after 2 gate delays. How many gate delays does the carry need, in the worst case, to travel through a 16-bit adder?',
          answer: 32,
          placeholder: 'a whole number',
          tolerance: 0,
          calc: '16*2',
          explain: 'The carry may have to pass all 16 stages, 2 gate delays each: 16 × 2 = **32** gate delays. Doubling the width doubles the delay — the reason fast adders exist.',
        },
      },
      { type: 'text', md: '## Subtraction with an adder' },
      {
        type: 'text',
        md: R`Computers almost never contain a separate subtractor. Instead they use **two’s complement** (see [Binary arithmetic and two’s complement](#lesson-signed-numbers)): the negative of $B$ is found by inverting all its bits and adding 1, so $A - B = A + \overline{B} + 1$. An adder already has a spare input for the “+1”: the first carry-in $C_0$.` + '\n\n' +
          'The **adder-subtractor** puts an XOR gate in front of every B input. All the XOR gates share a control line **SUB**, which also drives $C_0$. Remember that $B \\oplus 0 = B$ and $B \\oplus 1 = \\overline{B}$:\n\n' +
          '* SUB = 0: the B bits pass unchanged and $C_0 = 0$ → the circuit computes $A + B$.\n' +
          '* SUB = 1: the B bits are inverted and $C_0 = 1$ → the circuit computes $A + \\overline{B} + 1 = A - B$.',
      },
      {
        type: 'figure',
        svg: addSubSvg(),
        caption: 'A 4-bit adder-subtractor. The SUB line both inverts B (through the XOR gates) and supplies the +1 as the carry into the rightmost full adder.',
      },
      {
        type: 'example',
        title: 'Subtracting 3 from 5',
        problem: 'Compute $0101_2 - 0011_2$ (5 − 3) with a 4-bit adder-subtractor.',
        steps: [
          'SUB = 1, so the XOR gates invert B: $\\overline{0011} = 1100$, and $C_0 = 1$.',
          'Add: $0101 + 1100 + 1$. Column by column from the right: $1+0+1 = 10_2$ (S=0, carry 1); $0+0+1 = 1$ (S=1, carry 0); $1+1+0 = 10_2$ (S=0, carry 1); $0+1+1 = 10_2$ (S=0, carry 1).',
          'Result bits $S_3S_2S_1S_0 = 0010 = 2$ ✓ and carry-out $C_4 = 1$.',
          'For subtraction of unsigned numbers, $C_4 = 1$ means **no borrow** was needed ($A \\ge B$). If $A < B$, $C_4$ would be 0 and the result would be the negative difference in two’s complement.',
        ],
        answer: '0101 − 0011 = 0010 (2), with C₄ = 1 meaning “no borrow”.',
      },
      { type: 'text', md: '## Overflow' },
      {
        type: 'text',
        md:
          'A 4-bit two’s-complement number can hold values from −8 to +7. If the true result of an addition is outside that range, the 4 bits cannot represent it and the answer “wraps around”: $0111 + 0101$ (7 + 5 = 12) gives $1100$, which as a signed number means −4. This is [[Overflow|overflow]], and an adder signals it with an **overflow flag** $V$.\n\n' +
          'Overflow can only happen when both operands have the **same sign** and the result comes out with the **other** sign. In terms of the carries there is an even simpler test: overflow occurred exactly when the carry **into** the sign column differs from the carry **out of** it.',
      },
      {
        type: 'formula',
        tex: R`V = C_n \oplus C_{n-1}`,
        caption: R`Signed overflow flag: one XOR gate on the last two carries (for 4 bits, $V = C_4 \oplus C_3$)`,
      },
      {
        type: 'compare',
        items: [
          { title: 'Carry-out $C_n$', md: 'Matters for **unsigned** numbers. $C_n = 1$ after an addition means the result is too big for $n$ bits (11 + 6 = 17 > 15).' },
          { title: 'Overflow $V$', md: 'Matters for **signed** (two’s-complement) numbers. $V = 1$ means the result is outside −2ⁿ⁻¹ … 2ⁿ⁻¹ − 1 (7 + 5 = 12 > 7). The same bits are added either way — only the interpretation differs.' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'Adding two 4-bit signed numbers with **opposite** signs can never overflow.',
          answer: true,
          explain: 'With one positive and one negative operand the result lies between the two operands, so it always fits. Overflow needs two operands of the same sign.',
        },
      },
      { type: 'text', md: '## A first look at carry lookahead' },
      {
        type: 'text',
        md:
          R`The ripple adder is slow because each carry waits for the previous one. **Carry lookahead** computes the carries directly from the inputs instead. For each column define a *generate* signal $G_i = A_i B_i$ (this column makes a carry by itself) and a *propagate* signal $P_i = A_i \oplus B_i$ (this column passes an incoming carry on). Then $C_{i+1} = G_i + P_i\,C_i$, and substituting repeatedly removes the chain:` + '\n\n' +
          R`$$C_2 = G_1 + P_1 G_0 + P_1 P_0 C_0$$` + '\n\n' +
          'Every carry becomes a two-level AND-OR expression of the inputs, so all carries are ready after a few gate delays no matter how wide the adder is — at the cost of many more, and wider, gates. Real adders mix the two ideas (lookahead inside blocks of 4 or 8 bits, rippling or lookahead between blocks). FPGAs take another route: they contain dedicated, very fast **carry-chain** wiring next to their look-up tables, so a plain ripple adder described in an [[HDL]] is already quick.\n\n' +
          'On a circuit board the usual 4-bit adder chip, the 74HC283, already has lookahead for its four bits built in; wider adders chain several chips from $C_4$ to the next $C_0$, so the carry still ripples from chip to chip. [Carry-lookahead adders and multipliers](#lesson-fast-adders) works the lookahead equations out in full and compares the delays.',
      },
      {
        type: 'code',
        caption: 'In an HDL you simply write “+”; the synthesis tool builds the adder (on an FPGA, using the carry chain). The 5-bit result keeps the carry-out.',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            'use ieee.numeric_std.all;\n' +
            '\n' +
            'entity add4 is\n' +
            '  port (\n' +
            '    a, b : in  unsigned(3 downto 0);\n' +
            '    cin  : in  std_logic;\n' +
            '    s    : out unsigned(3 downto 0);\n' +
            '    cout : out std_logic\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of add4 is\n' +
            '  signal sum : unsigned(4 downto 0);  -- 5 bits keep the carry\n' +
            'begin\n' +
            '  sum  <= (\'0\' & a) + b + cin;  -- adding the std_logic cin needs VHDL-2008\n' +
            '  s    <= sum(3 downto 0);\n' +
            '  cout <= sum(4);\n' +
            'end architecture;' },
          { lang: 'verilog', code:
            'module add4 (\n' +
            '  input  wire [3:0] a, b,\n' +
            '  input  wire       cin,\n' +
            '  output wire [3:0] s,\n' +
            '  output wire       cout\n' +
            ');\n' +
            '  assign {cout, s} = a + b + cin;\n' +
            'endmodule' },
        ],
      },
      { type: 'text', md: '## Build it yourself' },
      {
        type: 'sim',
        id: 'logic-builder',
        params: { preset: 'half-adder', height: 380, panels: ['truth'] },
        caption: 'A half adder in the logic circuit builder. Click A and B, then add an OR gate and a second half adder to turn it into a full adder — the truth table shows when your circuit is right. *Open in builder* takes it to the full page; the guided lab [Build an adder from gates](#lab-build-full-adder-lab) walks you through it.',
      },
      {
        type: 'keypoints',
        items: [
          R`Half adder: $S = A \oplus B$, $C = AB$. Full adder: $S = A \oplus B \oplus C_{in}$, $C_{out} = AB + C_{in}(A \oplus B)$ — the majority of the three inputs.`,
          'A ripple-carry adder chains $n$ full adders; it is simple but its worst-case delay grows with $n$ (about 2 gate delays per bit).',
          R`Subtraction: $A - B = A + \overline{B} + 1$. An adder-subtractor uses XOR gates on B and feeds SUB into $C_0$.`,
          'The carry-out $C_n$ flags unsigned overflow (or, after subtraction, “no borrow”); $V = C_n \\oplus C_{n-1}$ flags signed overflow.',
          R`Carry lookahead uses generate $G_i = A_iB_i$ and propagate $P_i = A_i \oplus B_i$ to compute all carries in parallel.`,
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which pair of gates forms a half adder?',
        choices: ['XOR for the sum, AND for the carry', 'OR for the sum, AND for the carry', 'AND for the sum, XOR for the carry', 'XNOR for the sum, OR for the carry'],
        answer: 0,
        explain: 'The sum of two bits is 1 when they differ (XOR); the carry is 1 only when both are 1 (AND).',
      },
      {
        type: 'multi',
        q: 'For which input combinations $A\\,B\\,C_{in}$ is the carry-out of a full adder equal to 1? Select all that apply.',
        choices: ['0 1 1', '1 0 0', '1 0 1', '1 1 0', '0 0 1', '1 1 1'],
        answer: [0, 2, 3, 5],
        explain: 'The carry-out is the majority function: it is 1 whenever **two or more** inputs are 1 — 011, 101, 110 and 111.',
      },
      {
        type: 'numeric',
        q: 'What is the 4-bit sum $S_3S_2S_1S_0$ of $0110 + 0111$, written as a decimal number? (Ignore the carry-out, which is 0 here.)',
        answer: 13,
        placeholder: 'a whole number',
        tolerance: 0,
        calc: '6+7',
        explain: '6 + 7 = 13 = 1101₂, which fits in 4 bits, so the carry-out is 0 and the sum bits read **13**.',
      },
      {
        type: 'tf',
        q: 'In a ripple-carry adder, the most significant sum bit can show a wrong value for a short time after the inputs change.',
        answer: true,
        explain: 'The top column computes with whatever carry it currently receives. Until the carry chain has settled, its sum bit may be temporarily wrong — the adder must be given enough time (a clock period) before its result is used.',
      },
      {
        type: 'mcq',
        q: 'In a 4-bit adder-subtractor the control line SUB = 1. What does the circuit compute?',
        choices: [R`$A + \overline{B} + 1$, which equals $A - B$`, '$A + B + 1$', R`$\overline{A} + B + 1$, which equals $B - A$`, R`$A + \overline{B}$, which equals $A - B$`],
        answer: 0,
        explain: 'SUB = 1 makes every XOR gate invert its B bit and sets the first carry-in to 1, so the adder computes A + B̄ + 1 = A − B in two’s complement.',
      },
      {
        type: 'mcq',
        q: 'Two 4-bit signed numbers are added: $0110 + 0011$ (6 + 3). What is the result and is there overflow?',
        choices: ['1001 with V = 1 (overflow: 9 does not fit)', '1001 with V = 0', '0101 with V = 1', '1001 with C₄ = 1 and V = 0'],
        answer: 0,
        explain: '6 + 3 = 9, but the largest 4-bit signed value is +7. The bits come out as 1001, which would mean −7. C₃ = 1 and C₄ = 0, so V = C₄ ⊕ C₃ = **1**.',
      },
      {
        type: 'match',
        q: 'Match each signal with its meaning.',
        pairs: [
          ['$G_i = A_iB_i$', 'column i creates a carry by itself'],
          ['$P_i = A_i \\oplus B_i$', 'column i passes an incoming carry on'],
          ['$C_4$ after an unsigned addition', 'the result needed a fifth bit'],
          ['$V = C_4 \\oplus C_3$', 'the signed result is out of range'],
        ],
        explain: 'Generate and propagate are the lookahead signals; the carry-out flags unsigned overflow and V flags signed overflow.',
      },
      {
        type: 'order',
        q: 'A carry is created in bit 0 of a 4-bit ripple-carry adder. Put the events in the order they happen.',
        items: ['$C_1$ becomes valid', '$C_2$ becomes valid', '$C_3$ becomes valid', '$S_3$ and $C_4$ become valid'],
        explain: 'Each stage waits for the carry of the stage before it, so the carries settle from right to left and the top sum bit is the last to be correct.',
      },
      { type: 'gen', exercise: 'four-bit-addition' },
      { type: 'gen', exercise: 'twos-complement-subtract' },
    ],
  });
})();
