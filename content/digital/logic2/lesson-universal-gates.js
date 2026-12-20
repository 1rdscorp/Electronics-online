/* Digital → Logic gates & Boolean algebra — lesson: NAND/NOR logic and XOR circuits */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.logic2Kit.svg;

  /* F = AB + CD in three steps: AND–OR, bubble pairs added, NAND–NAND. */
  function bubbleFig(nar) {
    const PW = 206;
    const PH = 158;
    const W = nar ? PW + 20 : 3 * PW + 20;
    const H = nar ? 3 * PH + 10 : PH + 10;
    let s = S.open(W, H, 'Converting the AND-OR circuit for F = AB + CD into a NAND-NAND circuit by adding pairs of inversion bubbles');
    const titles = ['① AND–OR', '② add a bubble pair', '③ read as NAND–NAND'];
    for (let p = 0; p < 3; p++) {
      const ox = nar ? 10 : 10 + p * PW;
      const oy = nar ? 5 + p * PH : 5;
      const X = (x) => ox + x;
      const Y = (y) => oy + y;
      s += S.rect(X(2), Y(2), PW - 10, PH - 8, { fill: 'none', color: 'var(--c-line)', dash: '4 4' });
      s += S.text(X(12), Y(20), titles[p], { size: 12, weight: 700, color: p === 2 ? 'var(--c-accent)' : 'var(--c-ink)' });
      const g1 = S.gate(p === 0 ? 'and' : 'nand', X(46), Y(58), 34, 30);
      const g2 = S.gate(p === 0 ? 'and' : 'nand', X(46), Y(116), 34, 30);
      const g3 = p === 0 ? S.gate('or', X(124), Y(87), 38, 38) : p === 1 ? S.gate('or', X(124), Y(87), 38, 38, { inBubbles: [0, 1] }) : S.gate('nand', X(124), Y(87), 34, 38);
      // inputs
      [['A', 0, g1], ['B', 1, g1], ['C', 0, g2], ['D', 1, g2]].forEach(([n, i, gg]) => {
        const [x, y] = gg.ins[i];
        s += S.line(X(20), y, x, y);
        s += S.text(X(16), y + 4, n, { anchor: 'end', size: 12, weight: 700 });
      });
      // inner wires
      [[g1, 0], [g2, 1]].forEach(([gg, i]) => {
        const [x1, y1] = gg.out;
        const [x2, y2] = g3.ins[i];
        const xm = (x1 + x2) / 2 + 2;
        s += S.poly([[x1, y1], [xm, y1], [xm, y2], [x2, y2]], { color: p === 1 ? 'var(--c-accent)' : 'var(--c-ink)' });
      });
      s += g1.svg + g2.svg + g3.svg;
      s += S.line(g3.out[0], g3.out[1], X(PW - 22), g3.out[1]);
      s += S.text(X(PW - 18), g3.out[1] + 4, 'F', { size: 12.5, weight: 700 });
      if (p === 1) s += S.text(X(PW / 2 - 4), Y(PH - 14), 'each pair cancels', { anchor: 'middle', size: 10.5, color: 'var(--c-accent)', weight: 600 });
      if (p === 2) s += S.text(X(PW / 2 - 4), Y(PH - 14), '3 NAND gates, 2 levels', { anchor: 'middle', size: 10.5, color: 'var(--c-muted)', weight: 600 });
    }
    return s + S.close();
  }

  /* An 8-bit even-parity generator as a tree of XOR gates. */
  function treeFig() {
    const W = 430;
    const H = 268;
    let s = S.open(W, H, 'Eight data bits feed four XOR gates, their outputs two XOR gates and those one final XOR gate that produces the even parity bit');
    const iy = (i) => 30 + i * 28;
    const lvx = [74, 184, 294];
    const ys = [[0, 1, 2, 3].map((j) => (iy(2 * j) + iy(2 * j + 1)) / 2)];
    ys.push([0, 1].map((j) => (ys[0][2 * j] + ys[0][2 * j + 1]) / 2));
    ys.push([(ys[1][0] + ys[1][1]) / 2]);
    const gates = ys.map((col, L) => col.map((y) => S.gate('xor', lvx[L], y, 40, 32)));
    // inputs
    for (let i = 0; i < 8; i++) {
      const gg = gates[0][i >> 1];
      const [x, y] = gg.ins[i & 1];
      s += S.poly([[34, iy(i)], [x - 12, iy(i)], [x - 12, y], [x, y]]);
      s += S.text(28, iy(i) + 4, 'd<tspan dy="3" style="font-size:9px">' + (7 - i) + '</tspan>', { anchor: 'end', size: 12, weight: 700, mono: true });
    }
    // between levels
    for (let L = 1; L < 3; L++) {
      gates[L].forEach((gg, j) => {
        [0, 1].forEach((k) => {
          const src = gates[L - 1][2 * j + k].out;
          const dst = gg.ins[k];
          const xm = (src[0] + dst[0]) / 2;
          s += S.poly([src, [xm, src[1]], [xm, dst[1]], dst]);
        });
      });
    }
    gates.forEach((col) => col.forEach((gg) => (s += gg.svg)));
    const o = gates[2][0].out;
    s += S.line(o[0], o[1], 372, o[1]);
    s += S.text(378, o[1] + 4, 'P', { size: 13, weight: 700 });
    ['level 1', 'level 2', 'level 3'].forEach((t, L) => (s += S.text(lvx[L] + 16, 258, t, { anchor: 'middle', size: 11, color: 'var(--c-muted)', weight: 600 })));
    return s + S.close();
  }

  EL.lesson({
    id: 'universal-gates',
    subcategory: 'logic',
    title: 'NAND/NOR logic and XOR circuits',
    summary: 'Why real circuits are built from NAND and NOR gates, how bubble pushing turns any sum of products into NAND–NAND and any product of sums into NOR–NOR, and what XOR and XNOR are good for: parity, equality and controlled inversion.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Build NOT, AND and OR — and from them any function — using only NAND gates or only NOR gates',
      'Convert a sum of products to a NAND–NAND circuit and a product of sums to a NOR–NOR circuit by bubble pushing',
      'Count the gates and gate levels of a NAND-only or NOR-only implementation',
      'Use the properties of XOR and XNOR to design parity generators and checkers, equality comparators and controlled inverters',
    ],
    references: [
      { book: 'brown', where: 'Chapter 2, section 2.7 NAND and NOR Logic Networks; Chapter 4, section 4.5 Arithmetic Comparison Circuits' },
      { book: 'mano', where: 'Chapter 2, section 2-6 Exclusive-OR Operator and Gates; Chapter 3, section 3-2 Technology Mapping' },
      { book: 'hwang', where: 'Chapter 3, section 3.3 Technology Mapping; Chapter 4, section 4.11 Comparator; Chapter 5, section 5.4.7 CMOS XOR and XNOR Gates' },
      { book: 'kleitz', where: 'Chapter 5, Boolean Algebra and Reduction Techniques (5-7 The Universal Capability of NAND and NOR Gates, 5-8 AND–OR–INVERT Gates); Chapter 6, Exclusive-OR and Exclusive-NOR Gates (6-1 to 6-4)' },
      { book: 'maini', where: 'Chapter 4, Logic Gates and Related Devices (4.4 Universal Gates, 4.7 AND-OR-INVERT Gates)' },
      { book: 'sarkar', where: 'Chapter 1, Combinational Circuits (1.16 NAND as a Universal Gate to 1.18 AND-OR Logic)' },
    ],
    tags: ['NAND', 'NOR', 'universal gate', 'bubble pushing', 'NAND-NAND', 'NOR-NOR', 'XOR', 'XNOR', 'parity generator', 'equality comparator', 'controlled inverter'],
    blocks: [
      {
        type: 'text',
        md:
          'In the [Boolean algebra lesson](#lesson-boolean-algebra) you saw that a [[NAND gate]] on its own can make NOT, AND and OR. That makes NAND a **[[Universal gate|universal gate]]**: give someone a box of nothing but NAND gates and they can build any digital circuit — even a whole computer.\n\n' +
          'This is not only a curiosity. In [[CMOS]] every single transistor stage inverts, so NAND and NOR are the **cheapest and fastest** gates: a 2-input NAND needs 4 transistors and one stage, while AND is a NAND plus an inverter — 6 transistors and two stages. Chip designers and synthesis tools therefore express logic in NAND, NOR and inverting cells whenever they can. In this lesson you learn to do the same by hand, and then meet the gate that is *not* universal but turns up everywhere: XOR.',
      },
      { type: 'text', md: '## Everything from NAND — or from NOR' },
      {
        type: 'text',
        md:
          'The tricks for NOR mirror those for NAND, thanks to [[De Morgan’s theorem]]. A NAND with its inputs tied together is an inverter, and so is a NOR. Inverting the output of a NAND gives AND; inverting the output of a NOR gives OR. And inverting the **inputs** swaps the operation: a NAND of $\\overline{A}$ and $\\overline{B}$ is $A + B$, and a NOR of $\\overline{A}$ and $\\overline{B}$ is $A \\cdot B$. Below, $\\text{NAND}(X, Y)$ is short for $\\overline{X\\,Y}$ and $\\text{NOR}(X, Y)$ for $\\overline{X + Y}$ — writing gates as functions keeps the bars from piling up.',
      },
      {
        type: 'table',
        caption: 'Smallest number of 2-input gates needed for each function',
        head: ['Function', 'NAND gates only', 'NOR gates only'],
        rows: [
          ['NOT', '1 (inputs tied)', '1 (inputs tied)'],
          ['AND', '2: NAND, then NAND as inverter', '3: invert A and B, then NOR'],
          ['OR', '3: invert A and B, then NAND', '2: NOR, then NOR as inverter'],
          ['NAND', '1', '4: AND from NORs, then invert'],
          ['NOR', '4: OR from NANDs, then invert', '1'],
          ['XOR', '4', '5'],
          ['XNOR', '5', '4'],
        ],
      },
      {
        type: 'formula',
        tex: R`\text{NOR}(\overline{A}, \overline{B}) = A\cdot B \qquad\qquad \text{NAND}(\overline{A}, \overline{B}) = A + B`,
        caption: 'NOR of the inverted inputs is AND; NAND of the inverted inputs is OR (De Morgan)',
        where: [
          ['\\overline{A}', 'A inverted: a NAND (or NOR) with both inputs tied to A'],
          ['\\text{NOR}(X, Y)', '$\\overline{X + Y}$: one NOR gate'],
          ['\\text{NAND}(X, Y)', '$\\overline{X \\cdot Y}$: one NAND gate'],
        ],
      },
      {
        type: 'sim',
        id: 'nand-builder',
        params: { mode: 'NAND', target: 'OR' },
        caption: 'Wire up to five gates of one kind. The wire-level truth table shows every internal signal and checks off each row that matches the target. Build OR from NANDs, then switch the gate type to NOR and build AND. Can you reach the minimum counts in the table?',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Using only 2-input NOR gates, how many gates do you need for a 2-input NAND?',
          answer: 4,
          tolerance: 0,
          calc: [{ expr: '2+1', label: 'AND from NORs: two NORs as inverters for A and B, one NOR that combines them' }, { expr: 'Ans+1', label: 'NAND = inverted AND: one more NOR used as an inverter' }],
          explain: 'First make AND: invert A and B with two NORs and NOR the results (3 gates). A NAND is an inverted AND, so one more NOR used as an inverter: **4** gates.',
        },
      },
      { type: 'text', md: '## Bubble pushing: from AND–OR to NAND–NAND' },
      {
        type: 'text',
        md:
          'A [[Sum of products|sum of products]] is naturally an AND–OR circuit: one AND gate per product, one OR gate collecting them. To turn it into NANDs you do not need algebra, only two facts about the little inversion circles (“bubbles”) on gate symbols. This technique is called **[[Bubble pushing|bubble pushing]]**.',
      },
      {
        type: 'steps',
        title: 'Bubble-pushing rules',
        items: [
          { title: 'A NAND is an OR with inverted inputs', md: 'De Morgan: $\\overline{A B} = \\overline{A} + \\overline{B}$. So the same gate can be drawn as an AND with an output bubble or as an OR with bubbles on its inputs. Likewise a NOR is an AND with inverted inputs.' },
          { title: 'Two bubbles on one wire cancel', md: 'Inverting twice changes nothing, so you may add a pair of bubbles to any wire — one at each end — without changing the function.' },
          { title: 'Add pairs between the levels', md: 'Put a bubble at the output of every AND gate and one at the matching input of the OR gate.' },
          { title: 'Watch out for single literals', md: 'A product with only one literal, such as $D$, has no AND gate: it goes straight into the OR gate, so the bubble on that OR input has no partner. Feed that input with $\\overline{D}$ instead — or add a NAND used as an inverter.' },
          { title: 'Read off the new gates', md: 'Each AND with an output bubble is a NAND; the OR with bubbles on all inputs is also a NAND. The circuit is now NAND–NAND, with the same number of gates and levels (plus any inverters from the step before).' },
        ],
      },
      {
        type: 'figure',
        svg: bubbleFig(false),
        svgNarrow: bubbleFig(true),
        caption: 'F = AB + CD. Adding a bubble at both ends of each inner wire changes nothing; reading the result gives three NAND gates in the same two levels.',
      },
      {
        type: 'text',
        md:
          'The dual rule works for a [[Product of sums|product of sums]]: an OR–AND circuit becomes **NOR–NOR**. Add bubble pairs between the OR gates and the AND gate; an OR with an output bubble is a NOR, and an AND with inverted inputs is also a NOR. In circuits with more than two levels you push bubbles level by level: wherever two bubbles meet on a wire they vanish, and wherever one is left over you need an inverter. Synthesis tools do exactly this when they *map* a design onto the gates available in a chip.',
      },
      {
        type: 'example',
        title: 'NAND–NAND with a single-literal term',
        problem: R`Implement $F = A\,\overline{B} + B\,C + D$ with 2- and 3-input NAND gates. How many gates are needed if (a) complemented inputs are available, (b) only $A, B, C, D$ are available?`,
        steps: [
          R`One NAND per product with two or more literals: $G_1 = \text{NAND}(A, \overline{B})$, $G_2 = \text{NAND}(B, C)$.`,
          R`The output gate is a 3-input NAND. The single literal $D$ enters it inverted: $F = \text{NAND}(G_1, G_2, \overline{D})$.`,
          R`Check with De Morgan: a NAND is an OR of the complemented inputs, so $F = \overline{G_1} + \overline{G_2} + D = A\overline{B} + BC + D$ ✓.`,
          R`(a) With $\overline{B}$ and $\overline{D}$ available: 3 gates in 2 levels.`,
          R`(b) Otherwise $\overline{B}$ and $\overline{D}$ each need one NAND as an inverter: 5 gates, and the slowest path now passes through 3 gates.`,
        ],
        answer: '(a) 3 NAND gates; (b) 5 NAND gates.',
      },
      {
        type: 'example',
        title: 'NOR–NOR from a product of sums',
        problem: R`Draw $F = (A + B)(\overline{B} + \overline{C})$ with NOR gates only (complements available).`,
        steps: [
          R`One NOR per sum: $G_1 = \text{NOR}(A, B)$, $G_2 = \text{NOR}(\overline{B}, \overline{C})$.`,
          R`A NOR of these two gives $F = \overline{G_1 + G_2} = \overline{G_1}\cdot\overline{G_2} = (A + B)(\overline{B} + \overline{C})$ ✓.`,
        ],
        answer: '3 NOR gates in two levels.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: R`Which gate network is the NAND–NAND form of $F = A\,B + \overline{C}\,D$?`,
          choices: [
            R`$\text{NAND}(\text{NAND}(A, B),\, \text{NAND}(\overline{C}, D))$`,
            R`$\text{AND}(\text{NAND}(A, B),\, \text{NAND}(\overline{C}, D))$`,
            R`$\text{NOR}(\text{NOR}(A, B),\, \text{NOR}(\overline{C}, D))$`,
            R`$\text{NOR}(\text{NAND}(A, B),\, \text{NAND}(\overline{C}, D))$`,
          ],
          answer: 0,
          explain: R`First level: one NAND per product; each output is the complement of its product. Second level: NAND them; a NAND of complements is an OR, so the output is $AB + \overline{C}D$. The AND version gives $\overline{F}$, NOR–NOR is the form for a product of sums, and the NOR of the NANDs gives $AB\cdot\overline{C}D$.`,
        },
      },
      { type: 'text', md: '## XOR and XNOR' },
      {
        type: 'text',
        md:
          'The [[XOR gate|exclusive OR]] outputs 1 when its inputs **differ**; the **[[XNOR gate]]** outputs 1 when they are **equal**. Neither is universal (you cannot make AND from XORs alone), but their algebra is so useful that they get their own symbols:',
      },
      {
        type: 'formula',
        tex: R`A \oplus B = A\,\overline{B} + \overline{A}\,B \qquad\qquad \overline{A \oplus B} = A \odot B = A\,B + \overline{A}\,\overline{B}`,
        caption: 'XOR and XNOR as sums of products',
        where: [
          ['\\oplus', 'XOR: 1 when the inputs differ'],
          ['\\odot', 'XNOR (equivalence): 1 when the inputs are equal'],
        ],
      },
      {
        type: 'table',
        caption: 'Rules for XOR — each of the first four can be checked with a two-row truth table (A = 0 and A = 1)',
        head: ['Rule', 'Meaning'],
        rows: [
          ['$A \\oplus 0 = A$', 'XOR with 0 passes the signal unchanged'],
          ['$A \\oplus 1 = \\overline{A}$', 'XOR with 1 inverts it'],
          ['$A \\oplus A = 0$', 'a value XORed with itself vanishes'],
          ['$A \\oplus \\overline{A} = 1$', 'a value XORed with its own complement always gives 1'],
          ['$A \\oplus B = B \\oplus A$, $(A \\oplus B) \\oplus C = A \\oplus (B \\oplus C)$', 'order and grouping do not matter, so a many-input XOR is well defined'],
          ['$A \\oplus B \\oplus C \\oplus \\ldots = 1$', 'exactly when an **odd** number of inputs is 1'],
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'XOR is an expensive gate',
        md: 'From the sum of products above, an XOR needs two ANDs, two inverters and an OR — or four NANDs. In CMOS a straightforward static XOR takes 12 transistors (designs with transmission gates manage with fewer), against 4 for a NAND, and it is slower. Large XOR trees therefore deserve some care with timing.',
      },
      {
        type: 'text',
        md:
          '### XOR as a controlled inverter\n\n' +
          'The first two rules say that an XOR with one input used as a **control** $K$ is a **[[Controlled inverter|controlled inverter]]**: $K = 0$ lets the data through, $K = 1$ inverts it. A row of XORs sharing one control line inverts a whole word on demand. The classic use is an adder that can also subtract: to compute $A - B$ in [[Two’s complement|two’s complement]] you add $\\overline{B} + 1$. Feed each bit of $B$ through an XOR controlled by a SUB signal and connect SUB to the adder’s carry-in as well — SUB = 0 adds, SUB = 1 subtracts.',
      },
      {
        type: 'example',
        title: 'Subtracting with XORs and an adder',
        problem: 'A 4-bit adder with XORs on its B inputs gets A = 0110 (6), B = 0010 (2) and SUB = 1. What does it output?',
        steps: [
          'The XORs invert B because SUB = 1: 0010 → 1101.',
          'The carry-in is SUB = 1, so the adder computes 0110 + 1101 + 1 = 1 0100.',
          'Ignore the carry out of the 4-bit result: 0100 = **4** = 6 − 2 ✓.',
        ],
        answer: '0100 (= 4)',
      },
      {
        type: 'text',
        md:
          '### Parity generators and checkers\n\n' +
          'The last rule in the table makes XOR the natural **[[Parity generator|parity generator]]**: the XOR of all data bits is the even [[Parity bit|parity bit]], and its inverse the odd one. At the receiver, XOR the data **and** the received parity bit: with even parity a correct word gives 0, and a 1 means an error was detected.\n\n' +
          'For $n$ bits you always need $n - 1$ two-input XOR gates, but how you connect them matters. In a **chain** each gate waits for the previous one: $n - 1$ gate delays. In a balanced **tree** the bits are combined in pairs, then pairs of pairs: only $\\lceil \\log_2 n \\rceil$ gate delays.',
      },
      {
        type: 'figure',
        svg: treeFig(),
        caption: 'An 8-bit parity generator: 7 XOR gates arranged as a tree have a delay of only 3 gate delays; the same 7 gates in a chain would take 7.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'The receiver checks the 8 data bits **and** the parity bit, so its tree of 2-input XOR gates has 9 inputs. How many gate delays does its longest path have?',
          answer: 4,
          tolerance: 0,
          calc: { expr: 'log(9)/log(2)', round: 'up' },
          explain: 'Signals per level: 9 → 5 → 3 → 2 → 1, so $\\lceil \\log_2 9 \\rceil = $ **4** levels — one more than the 8-input generator in the figure, although only one gate was added (8 gates for 9 inputs).',
        },
      },
      {
        type: 'sim',
        id: 'gate-playground',
        params: { gate: 'XOR', n: 3 },
        caption: 'A 3-input XOR. Try all eight input combinations: the output is 1 exactly when an odd number of inputs is 1 — the even parity bit of the three inputs.',
      },
      {
        type: 'text',
        md:
          '### Equality comparators\n\n' +
          'Two binary numbers are equal when every pair of corresponding bits is equal. One XNOR per bit pair tests that, and an AND gate combines the results; or, equivalently, XOR each pair and NOR the results (any 1 means a difference):',
      },
      {
        type: 'formula',
        tex: R`E = (a_3 \odot b_3)\cdots(a_0 \odot b_0) = \overline{(a_3 \oplus b_3) + \cdots + (a_0 \oplus b_0)}`,
        caption: '4-bit equality comparator: E = 1 when a = b',
        where: [
          ['a_i, b_i', 'bit $i$ of the two numbers'],
          ['\\odot', 'XNOR (1 when the two bits are equal)'],
        ],
      },
      {
        type: 'text',
        md: 'For $a = 1011$ and $b = 1001$ the bitwise XORs are 0, 0, 1, 0 — one difference, so the NOR outputs $E = 0$. Deciding which number is *larger* needs more logic; that is the job of the magnitude comparators in [Magnitude comparators and code converters](#lesson-comparators-digital).',
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'A row of four XOR gates acts as a controlled inverter with control K = 1. The data input is `1011`. What is the output?',
          answer: ['0100', '0b0100'],
          placeholder: '4 bits',
          explain: 'With K = 1 each XOR inverts its data bit: 1011 → **0100**. With K = 0 the output would be 1011 again.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'NAND and NOR are universal: NOT, AND and OR — and therefore any function — can be built from either alone. In CMOS they are also the cheapest gates.',
          'Minimum 2-input gate counts: NOT 1; from NANDs AND 2, OR 3, XOR 4; from NORs OR 2, AND 3, XNOR 4.',
          'Bubble pushing: a NAND is an OR with inverted inputs, a NOR an AND with inverted inputs, and two bubbles on a wire cancel.',
          'Any sum of products becomes NAND–NAND (one NAND per product plus one output NAND; single literals enter inverted); any product of sums becomes NOR–NOR.',
          R`$A \oplus 0 = A$, $A \oplus 1 = \overline{A}$, $A \oplus A = 0$; a many-input XOR is 1 when an odd number of inputs is 1.`,
          R`XOR uses: controlled inverters (adder/subtractor), parity generators and checkers ($n - 1$ gates, $\lceil \log_2 n \rceil$ levels as a tree) and, with XNOR or XOR + NOR, equality comparators.`,
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What is the smallest number of 2-input NAND gates that can make a 2-input OR gate?',
        choices: ['3', '2', '1', '4'],
        answer: 0,
        explain: 'Invert A and B with one NAND each, then NAND the results: $\\text{NAND}(\\overline{A}, \\overline{B}) = A + B$ — **3** gates.',
      },
      {
        type: 'tf',
        q: 'Any Boolean function can be built from NOR gates only.',
        answer: true,
        explain: 'NOR is universal, just like NAND: NOT, OR and AND can all be made from NORs.',
      },
      {
        type: 'mcq',
        q: 'Seen through bubble pushing, a NAND gate is the same as …',
        choices: ['an OR gate with inverted inputs', 'an AND gate with inverted inputs', 'a NOR gate with inverted inputs', 'an OR gate with an inverted output'],
        answer: 0,
        explain: R`De Morgan: $\overline{A B} = \overline{A} + \overline{B}$. (An AND with inverted inputs is a NOR.)`,
      },
      {
        type: 'numeric',
        q: R`$F = A\overline{B} + B\,C + \overline{A}\,\overline{C}$ is built as a two-level NAND–NAND circuit. Complemented inputs are available. How many NAND gates are needed?`,
        answer: 4,
        tolerance: 0,
        calc: { expr: '3+1', label: 'Three products with two literals each: one NAND per product, plus one output NAND' },
        explain: 'One NAND per product (three products with two literals each) plus one output NAND: **4** gates.',
      },
      {
        type: 'match',
        q: 'Match each XOR expression with its simplest form.',
        pairs: [
          [R`$A \oplus 0$`, R`$A$`],
          [R`$A \oplus 1$`, R`$\overline{A}$`],
          [R`$A \oplus A$`, '0'],
          [R`$A \oplus \overline{A}$`, '1'],
        ],
        explain: 'XOR with 0 passes, XOR with 1 inverts, and a signal XORed with itself or its complement gives a constant.',
      },
      {
        type: 'numeric',
        q: 'A parity generator for a 16-bit word is built as a balanced tree of 2-input XOR gates. How many gate delays does the longest path have?',
        answer: 4,
        tolerance: 0,
        calc: 'log(16)/log(2)',
        explain: 'Each level halves the number of signals: 16 → 8 → 4 → 2 → 1, so $\\log_2 16 = $ **4** levels (with 15 gates). A chain of the same 15 gates would take 15 gate delays.',
      },
      {
        type: 'multi',
        q: 'Which statements about the XNOR gate are true?',
        choices: [
          'Its output is 1 when both inputs are equal',
          'It is an XOR followed by an inverter',
          'Four XNORs and one 4-input AND gate test two 4-bit numbers for equality',
          'It is a universal gate like NAND',
        ],
        answer: [0, 1, 2],
        explain: 'XNOR is the equality gate, the complement of XOR, and the basis of equality comparators. Like XOR it is not universal: constant inputs and XNORs alone cannot make AND.',
      },
      {
        type: 'order',
        q: 'Put the steps for turning a sum of products into a NAND–NAND circuit in order.',
        items: [
          'Draw the AND–OR circuit: one AND per product, one OR gate',
          'Add a bubble at each AND output and at the matching OR input',
          'Replace single-literal inputs of the OR gate by their complements',
          'Read every gate as a NAND',
        ],
        explain: 'Start from AND–OR, add canceling bubble pairs, fix the unpaired bubbles of single literals, then read the gates as NANDs.',
      },
      {
        type: 'mcq',
        q: 'An adder/subtractor feeds each B bit through an XOR gate controlled by SUB. Where else must SUB be connected so that SUB = 1 gives A − B?',
        choices: ['To the carry-in of the adder', 'To the carry-out of the adder', 'To every A input through a second XOR', 'Nowhere else'],
        answer: 0,
        explain: R`Two’s complement subtraction is $A + \overline{B} + 1$: the XORs make $\overline{B}$, and the **+1** comes from setting the carry-in to SUB.`,
      },
      { type: 'gen', exercise: 'nand-gate-count' },
    ],
  });
})();
