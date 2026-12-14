/* Digital → Computer design — lesson: Register transfers and microoperations */
(function () {
  'use strict';
  const R = String.raw;
  const X = EL.rtlKit;
  const SV = X.svg;
  const S = SV.S;

  /* ------------------------------------------------------------------ figures */
  /** Hardware for the conditional transfer K1: R2 ← R1. */
  function condHwSvg() {
    let s = S.open(440, 186, 'Register R1 drives the data inputs of register R2; the controller output K1 drives the load input of R2; both registers share the clock');
    s += SV.reg(30, 34, 110, 44, 'R1', { clk: true });
    s += SV.reg(290, 34, 110, 44, 'R2', { clk: true });
    s += S.arrow([[140, 56], [290, 56]], { w: 2.2, col: 'var(--c-digital)' });
    s += SV.slash(206, 56, 8, { horiz: true });
    s += S.text(246, 47, 'data', { anchor: 'middle', size: 10.5, w: 600, col: 'var(--c-muted)' });
    // controller and K1
    s += S.rect(30, 118, 110, 40, { r: 8, col: 'var(--c-accent)' });
    s += S.text(85, 142, 'Controller', { anchor: 'middle', size: 12.5, w: 700, col: 'var(--c-accent)' });
    s += S.arrow([[140, 138], [330, 138], [330, 78]], { col: 'var(--c-accent)' });
    s += S.text(236, 131, 'K_1', { anchor: 'middle', size: 12, w: 700, col: 'var(--c-accent)' });
    s += S.text(336, 72, 'LD', { size: 10, w: 700, col: 'var(--c-muted)' });
    // clock
    s += S.line([[20, 176], [420, 176], [420, 100], [380, 100], [380, 78]], { w: 1.4, col: 'var(--c-muted)' });
    s += S.text(24, 170, 'CLK', { size: 10.5, w: 700, col: 'var(--c-muted)' });
    return s + '</svg>';
  }

  /** Timing of K1: R2 ← R1. */
  function condTimingSvg(narrow) {
    return S.timing({
      W: narrow ? 360 : 600, x0: narrow ? 46 : 70, P: narrow ? 56 : 92, t1: 5.6, top: 24, rowH: narrow ? 32 : 36, size: narrow ? 11 : 12,
      label: 'Timing diagram: clock, control signal K1, register R1 and register R2',
      edges: [1, 2, 3, 4, 5],
      shade: [[2, 3, 'var(--c-accent)']],
      marks: [1, 2, 3, 4, 5].map((k) => ({ t: k, y: 13, text: String(k) })),
      rows: [
        { name: 'CLK', kind: 'clk', col: 'var(--c-muted)' },
        { name: 'K_1', kind: 'bit', col: 'var(--c-accent)', nameCol: 'var(--c-accent)', ch: [[0, 0], [2.1, 1], [3.1, 0]] },
        { name: 'R1', kind: 'bus', ch: [[0, '37'], [4.06, '50']] },
        { name: 'R2', kind: 'bus', col: 'var(--c-digital)', ch: [[0, '12'], [3.06, '37']] },
      ],
    });
  }

  /** One bit of a register with four microoperations: hold, load, increment, clear. */
  function cellSvg() {
    let s = S.open(480, 246, 'One bit of a register: a 4-to-1 multiplexer in front of a D flip-flop chooses hold, load, increment or clear');
    // rails
    s += S.line([[230, 22], [140, 22], [140, 186]], { col: 'var(--c-digital)' });
    s += S.text(132, 40, 'Q_i', { anchor: 'end', size: 11.5, w: 700, col: 'var(--c-digital)' });
    s += S.line([[30, 228], [112, 228], [112, 130]]);
    s += S.text(28, 220, 'c_i from bit i−1', { size: 10.5, w: 600, col: 'var(--c-muted)' });
    const xg = S.gate('XOR', 160, 106, 40, 34);
    const ag = S.gate('AND', 160, 162, 40, 34);
    s += xg.svg + ag.svg;
    s += S.line([[140, xg.ins[0][1]], xg.ins[0]], { col: 'var(--c-digital)' }) + S.dot(140, xg.ins[0][1], { col: 'var(--c-digital)' });
    s += S.line([[140, ag.ins[0][1]], ag.ins[0]], { col: 'var(--c-digital)' }) + S.dot(140, ag.ins[0][1], { col: 'var(--c-digital)' });
    s += S.line([[112, xg.ins[1][1]], xg.ins[1]]) + S.dot(112, xg.ins[1][1]);
    s += S.line([[112, ag.ins[1][1]], ag.ins[1]]);
    // multiplexer
    const m = SV.mux(250, 40, 36, 136, 4, { dir: 'right', inLabels: ['00', '01', '10', '11'] });
    s += m.svg;
    s += S.line([[230, 22], [230, m.ins[0][1]], m.ins[0]], { col: 'var(--c-digital)' });
    s += S.line([[20, m.ins[1][1]], m.ins[1]]);
    s += S.text(22, m.ins[1][1] - 6, 'IN_i (new data)', { size: 10.5, w: 600, col: 'var(--c-muted)' });
    s += S.line([xg.out, [228, xg.out[1]], [228, m.ins[2][1]], m.ins[2]]);
    s += S.line([[236, m.ins[3][1]], m.ins[3]]) + S.text(232, m.ins[3][1] + 4, '0', { anchor: 'end', size: 12, w: 700, mono: true });
    s += S.line([ag.out, [214, ag.out[1]], [214, 236], [300, 236]]);
    s += S.arrow([[300, 236], [330, 236]]);
    s += S.text(336, 240, 'c_{i+1} to bit i+1', { size: 10.5, w: 600, col: 'var(--c-muted)' });
    s += S.arrow([[268, 212], [268, 164]], { w: 1.5 });
    s += S.text(274, 206, 'S_1S_0', { size: 11, w: 700, col: 'var(--c-accent)' });
    // flip-flop
    const ff = S.ff(322, 76, 56, 76, ['D']);
    s += ff.svg;
    s += S.line([m.out, [304, m.out[1]], [304, ff.ins[0][1]], ff.ins[0]]);
    s += S.line([[300, ff.clk[1]], ff.clk], { w: 1.5 });
    s += S.text(311, ff.clk[1] + 17, 'CLK', { anchor: 'middle', size: 10, w: 600, col: 'var(--c-muted)' });
    s += S.line([ff.q, [410, ff.q[1]], [410, 22], [230, 22]], { col: 'var(--c-digital)' });
    s += S.dot(410, ff.q[1], { col: 'var(--c-digital)' });
    s += S.arrow([[410, ff.q[1]], [462, ff.q[1]]], { col: 'var(--c-digital)' });
    s += S.text(440, ff.q[1] - 8, 'Q_i', { anchor: 'middle', size: 12, w: 700, col: 'var(--c-digital)' });
    return s + '</svg>';
  }

  /** (a) a bus driven by one multiplexer, (b) a bus driven by tri-state buffers. */
  function busPanel(ox, oy, kind) {
    let s = '';
    const cx = (i) => ox + 45 + 82 * i;
    const regY = oy + 42;
    for (let i = 0; i < 4; i++) {
      s += S.rect(cx(i) - 30, regY, 60, 36, { r: 5 });
      s += S.text(cx(i), regY + 16, 'R' + i, { anchor: 'middle', size: 13, w: 700 });
      s += S.text(cx(i), regY + 30, 'LD_' + i, { anchor: 'middle', size: 9.5, w: 600, col: 'var(--c-muted)' });
    }
    if (kind === 'mux') {
      const busY = oy + 22;
      s += S.line([[ox + 10, busY], [ox + 335, busY]], { w: 3, col: 'var(--c-digital)' });
      s += S.text(ox + 12, busY - 7, 'bus', { size: 11, w: 700, col: 'var(--c-digital)' });
      for (let i = 0; i < 4; i++) s += S.arrow([[cx(i), busY], [cx(i), regY]], { col: 'var(--c-digital)', head: 7 }) + S.dot(cx(i), busY, { col: 'var(--c-digital)' });
      const m = SV.mux(ox + 60, oy + 132, 220, 30, 4, { dir: 'down', label: '4-to-1 MUX', inLabels: ['0', '1', '2', '3'] });
      for (let i = 0; i < 4; i++) s += S.line([[cx(i), regY + 36], [cx(i), oy + 104], [m.ins[i][0], oy + 104], m.ins[i]]);
      s += m.svg;
      s += S.line([m.out, [m.out[0], oy + 186], [ox + 335, oy + 186], [ox + 335, busY]], { w: 3, col: 'var(--c-digital)' });
      s += S.arrow([[ox + 312, m.side[1]], [m.side[0] + 2, m.side[1]]], { w: 1.4 });
      s += S.text(ox + 300, m.side[1] - 7, 'S_1S_0', { anchor: 'middle', size: 11, w: 700, col: 'var(--c-accent)' });
      s += S.text(ox + 172, oy + 214, '(a) one multiplexer chooses the source', { anchor: 'middle', size: 12, w: 600, col: 'var(--c-muted)' });
    } else {
      const busY = oy + 166;
      s += S.line([[ox + 10, busY], [ox + 335, busY]], { w: 3, col: 'var(--c-digital)' });
      s += S.text(ox + 12, busY + 18, 'bus', { size: 11, w: 700, col: 'var(--c-digital)' });
      for (let i = 0; i < 4; i++) {
        const xo = cx(i) - 12, xi = cx(i) + 14;
        const tb = SV.tri(xo, busY, 18, 'down');
        s += S.line([[xo, regY + 36], tb.base]) + tb.svg;
        s += S.line([[xo - 30, tb.en[1]], [xo - 6, tb.en[1]]], { w: 1.3, col: 'var(--c-accent)' });
        s += S.text(xo - 30, tb.en[1] - 4, 'OE_' + i, { size: 9.5, w: 700, col: 'var(--c-accent)' });
        s += S.arrow([[xi, busY], [xi, regY + 36]], { col: 'var(--c-digital)', head: 7 }) + S.dot(xi, busY, { col: 'var(--c-digital)' });
      }
      s += S.text(ox + 172, oy + 214, '(b) tri-state drivers take turns on the bus', { anchor: 'middle', size: 12, w: 600, col: 'var(--c-muted)' });
    }
    return s;
  }
  function busSvg(narrow) {
    if (!narrow) {
      let s = S.open(720, 226, 'Two ways to build a bus for four registers: a multiplexer that picks one register, or tri-state buffers with one enabled at a time');
      s += busPanel(0, 0, 'mux') + busPanel(370, 0, 'tri');
      s += S.line([[358, 10], [358, 216]], { col: 'var(--c-line)', w: 1.2 });
      return s + '</svg>';
    }
    let s = S.open(350, 460, 'Two ways to build a bus for four registers, one above the other');
    s += busPanel(0, 0, 'mux') + S.line([[10, 228], [340, 228]], { col: 'var(--c-line)', w: 1.2 }) + busPanel(0, 236, 'tri');
    return s + '</svg>';
  }

  EL.lesson({
    id: 'register-transfers',
    subcategory: 'computer',
    title: 'Register transfers and microoperations',
    summary: 'A digital system described as data moving between registers: register transfer notation, conditional and simultaneous transfers, the four kinds of microoperation, and transfers through multiplexers or a shared bus — all driven by load and select signals from a controller.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Read and write register transfer statements, including conditional and simultaneous transfers, and say what hardware each one implies',
      'Sort microoperations into transfer, arithmetic, logic and shift, and use logic microoperations with masks to set, clear and toggle bits',
      'Design one bit of a register that can hold, load, increment or clear',
      'Connect registers through dedicated multiplexers or through one shared bus, and explain bus contention',
      'Work out the select and load signals a controller must give for a sequence of transfers',
    ],
    references: [
      { book: 'mano', where: 'Chapter 6, sections 6-1 to 6-10 (registers, register transfers and microoperations)' },
      { book: 'brown', where: 'Chapter 7, section 7.1 (bus structure)' },
      { book: 'hwang', where: 'Chapter 8 (registers and register files)' },
    ],
    tags: ['register transfer', 'RTL', 'microoperation', 'bus', 'tri-state', 'bus contention', 'load enable', 'control signals'],
    blocks: [
      {
        type: 'text',
        md:
          'Type **27** on a pocket calculator, press **+**, type **15**, press **=**. Inside, the 27 first sits in the display register. Pressing + copies it into a second register that holds the running total. When you press =, the chip adds the display register to the total register and puts the result back — all on one tick of its clock.\n\n' +
          'Seen this way, the calculator is not a tangle of gates but a handful of **registers** and a list of **moves** between them: copy this register there, add these two and store the sum here, clear that one. Every processor, from a 4-bit calculator chip to a server CPU, can be described like that. This lesson gives you the notation for the moves and the hardware that carries them out.',
      },
      { type: 'text', md: '## Registers and the clock edge' },
      {
        type: 'text',
        md:
          'A [[Register|register]] is a row of flip-flops sharing one clock. In the [Shift registers](#lesson-shift-registers) lesson you met the [[Load enable|load enable]] input: at a rising clock edge the register takes the word at its inputs if LD = 1, and keeps its old contents if LD = 0. That one feature is what everything below is built on.\n\n' +
          'Registers are named after their job — R0 to R3 for general registers, or names like TOTAL and DISPLAY. The bits of an 8-bit register R1 are numbered 7 (left, most significant) down to 0; $R1(3{:}0)$ means its low four bits and $R1(7)$ its sign bit.',
      },
      { type: 'text', md: '## Register transfer language' },
      {
        type: 'text',
        md:
          'A [[Register transfer|register transfer]] copies the contents of one register into another, possibly changing it on the way. [[Register transfer language|Register transfer language (RTL)]] writes each transfer as a statement with an arrow pointing to the destination. The statement describes what happens **at one clock edge**; until that edge the destination keeps its old value.',
      },
      {
        type: 'table',
        caption: 'The basic statements of register transfer notation',
        head: ['Statement', 'Meaning'],
        rows: [
          ['$R2 \\leftarrow R1$', 'At the next clock edge, copy R1 into R2. R1 itself does not change.'],
          ['$R0 \\leftarrow R1 + R2$', 'Add R1 and R2 and load the sum into R0 at the edge.'],
          ['$K_1\\!: R2 \\leftarrow R1$', 'Conditional: only at edges where the control condition $K_1$ is 1. Otherwise R2 keeps its value.'],
          ['$R1 \\leftarrow R2,\\ R2 \\leftarrow R1$', 'Simultaneous: the comma means both happen at the same edge.'],
          ['$R1(3{:}0) \\leftarrow R2(7{:}4)$', 'Only part of a register takes part.'],
          ['$R3 \\leftarrow M[R0]$', 'Load the memory word whose address is in R0.'],
          ['$R1 \\leftarrow R1 \\wedge R2$', 'Logic operations use ∧ (AND), ∨ (OR), ⊕ (XOR) and ¬ or a bar (NOT), so that + always means addition.'],
        ],
      },
      {
        type: 'text',
        md:
          'A conditional transfer turns directly into hardware. The data inputs of R2 are wired to the outputs of R1, and the load enable of R2 is driven by the condition. The condition comes from a [[Control unit|controller]] — a state machine whose output is 1 in the cycles where the transfer should happen.',
      },
      {
        type: 'formula',
        tex: R`K_1\!:\ R2 \leftarrow R1 \quad\Leftrightarrow\quad D_{R2} = R1, \qquad LD_{R2} = K_1`,
        caption: 'A conditional transfer is a data connection plus a load enable',
        where: [
          ['K_1', 'control condition: a signal from the controller, 1 in the cycles where the transfer must happen'],
          [R`D_{R2}`, 'the data inputs of register R2'],
          [R`LD_{R2}`, 'the load enable of R2: 1 = load at the next rising edge, 0 = hold'],
        ],
      },
      {
        type: 'figure',
        svg: condHwSvg(),
        caption: 'Hardware for $K_1\\!: R2 \\leftarrow R1$. Eight data wires run from R1 to R2; the controller drives the load enable. Both registers get the same clock — nothing is ever done to the clock itself.',
      },
      {
        type: 'figure',
        svg: condTimingSvg(false),
        svgNarrow: condTimingSvg(true),
        caption: 'The controller raises $K_1$ just after edge 2 and drops it after edge 3. R2 samples R1 = 37 at **edge 3**, the only edge that sees $K_1 = 1$. When R1 changes later, R2 keeps 37.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A controller makes $K_1 = 1$ for exactly one clock cycle, from just after edge 6 until just after edge 7. At which edge does $K_1\\!: R2 \\leftarrow R1$ take place?',
          choices: ['Edge 6', 'Edge 7', 'Both edge 6 and edge 7', 'Edge 8'],
          answer: 1,
          explain: 'The load enable is sampled at the rising edge. At edge 6, $K_1$ is still 0 (it rises a moment later). At **edge 7** it is 1, so R2 loads R1. Just after edge 7 it falls again, so edge 8 does nothing.',
        },
      },
      { type: 'text', md: '## Simultaneous transfers' },
      {
        type: 'text',
        md:
          'All flip-flops sample their inputs at the same edge and only then change. So in a statement such as $R1 \\leftarrow R2,\\ R2 \\leftarrow R1$ both registers read the **old** values, and the two registers swap in a single clock — no temporary register needed. In a program the same lines would run one after the other and the second would copy the already-changed value.\n\n' +
          'There is one rule. A register can receive **at most one** value at an edge. $R1 \\leftarrow R2,\\ R1 \\leftarrow R3$ in the same cycle is a conflict, unless the two transfers have conditions that are never true together ($K_1\\!: R1 \\leftarrow R2,\\ \\overline{K_1}\\!: R1 \\leftarrow R3$ is fine — it describes a multiplexer in front of R1).',
      },
      {
        type: 'sim',
        id: 'rtl-stepper',
        params: { program: 'swap1' },
        caption: 'Register transfers clock by clock. The boxes above each register show the value waiting at its inputs, and the timing diagram the load signals. Try *Swap two registers in one clock*, *Rotate three registers* and *Conditional transfer*, then compare with *Swap over one bus*, which needs three clocks and a temporary register.',
      },
      { type: 'text', md: '## Four kinds of microoperation' },
      {
        type: 'text',
        md: 'An operation carried out on register contents in one clock cycle is a [[Microoperation|microoperation]]. Every one of them falls into one of four groups, and each group needs its own kind of hardware between the registers.',
      },
      {
        type: 'table',
        caption: 'The four kinds of microoperation and the hardware they need',
        head: ['Kind', 'Examples', 'Hardware'],
        rows: [
          ['Transfer', '$R2 \\leftarrow R1$', 'wires, a multiplexer or a bus'],
          ['Arithmetic', '$R0 \\leftarrow R1 + R2$, $R1 \\leftarrow R1 + 1$, $R2 \\leftarrow R2 - 1$, $R1 \\leftarrow \\overline{R1} + 1$', 'an adder, with a [[Controlled inverter|controlled inverter]] for subtraction'],
          ['Logic', '$R0 \\leftarrow R1 \\wedge R2$, $R0 \\leftarrow R1 \\oplus R2$, $R1 \\leftarrow \\overline{R1}$', 'one gate per bit — no carries between bits'],
          ['Shift', '$R1 \\leftarrow \\text{sl}\\ R1$, $R1 \\leftarrow \\text{sr}\\ R1$', 'wires shifted by one place, or a shift register'],
        ],
      },
      {
        type: 'text',
        md:
          'Logic microoperations are the tools for working on **single bits** of a word — the bits of a status register, the pixels of a display byte, the flags of a peripheral. The second operand is a **mask** that marks the bits to change:\n\n' +
          '* **Set** the marked bits: $R \\leftarrow R \\vee M$ (a 1 in the mask forces a 1).\n' +
          '* **Clear** them: $R \\leftarrow R \\wedge \\overline{M}$ (a 1 in the mask forces a 0).\n' +
          '* **Toggle** them: $R \\leftarrow R \\oplus M$ (a 1 in the mask inverts the bit).\n' +
          '* **Keep only** them: $R \\leftarrow R \\wedge M$ (everything else becomes 0).\n\n' +
          'In every case the bits where the mask is 0 pass through unchanged.',
      },
      {
        type: 'example',
        title: 'Setting, clearing and toggling bits',
        problem: 'A register CTRL = 0110 1010 holds the settings of a peripheral. Switch bit 0 on, switch bits 6 and 5 off and toggle bit 3. Write the microoperations with their masks and give the final value of CTRL.',
        steps: [
          'Set bit 0: $CTRL \\leftarrow CTRL \\vee 0000\\,0001$ gives 0110 1011.',
          'Clear bits 6 and 5: the mask marking them is 0110 0000, so AND with its complement 1001 1111: $CTRL \\leftarrow CTRL \\wedge 1001\\,1111$ gives 0000 1011.',
          'Toggle bit 3: $CTRL \\leftarrow CTRL \\oplus 0000\\,1000$ gives 0000 0011.',
          'Check the untouched bits: bits 7, 4, 2 and 1 had the values 0, 0, 0 and 1 at the start and still have them.',
        ],
        answer: 'Three logic microoperations (OR, AND with a complemented mask, XOR); CTRL = 0000 0011 = 3.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Which microoperation clears bits 3 to 0 of R1 and leaves bits 7 to 4 unchanged?',
          choices: ['$R1 \\leftarrow R1 \\wedge 1111\\,0000$', '$R1 \\leftarrow R1 \\vee 0000\\,1111$', '$R1 \\leftarrow R1 \\oplus 0000\\,1111$', '$R1 \\leftarrow R1 \\wedge 0000\\,1111$'],
          answer: 0,
          explain: 'AND with 0 gives 0 and AND with 1 passes the bit, so the mask needs 0s in the low four places and 1s elsewhere: 1111 0000. OR with 0000 1111 would **set** the low bits, XOR would toggle them, and AND with 0000 1111 would keep the low bits and clear the high ones.',
        },
      },
      { type: 'text', md: '## Microoperations on a single register' },
      {
        type: 'text',
        md:
          'Some registers carry their own microoperations: a counter can increment, a shift register can shift, many registers can clear themselves. Such a register is built from identical one-bit **cells**. Each cell has a [[Multiplexer|multiplexer]] in front of its flip-flop that chooses the next value of the bit — exactly like the load-enable multiplexer, only with more inputs.',
      },
      {
        type: 'figure',
        svg: cellSvg(),
        caption: 'Bit *i* of a register with four microoperations. The select inputs $S_1S_0$ choose hold (00: the bit feeds back), load (01), increment (10) or clear (11). For increment, the XOR adds the carry $c_i$ from the bit below and the AND passes a carry on to the bit above.',
      },
      {
        type: 'formula',
        tex: R`\text{increment: } Q_i^{+} = Q_i \oplus c_i, \qquad c_{i+1} = Q_i \cdot c_i, \qquad c_0 = 1`,
        caption: 'Adding 1 is a half adder per bit: the carry runs up the cells while it meets 1s',
        where: [['Q_i', 'bit i of the register now'], [R`Q_i^{+}`, 'bit i after the clock edge'], ['c_i', 'carry into bit i; the carry into bit 0 is the 1 being added']],
      },
      {
        type: 'table',
        caption: 'The select code of the cell and the microoperation it gives the whole register',
        head: ['$S_1S_0$', 'Next value of every bit', 'Register transfer'],
        rows: [
          ['00', '$Q_i$ (hold)', '(nothing changes)'],
          ['01', '$IN_i$', '$R \\leftarrow IN$'],
          ['10', '$Q_i \\oplus c_i$', '$R \\leftarrow R + 1$'],
          ['11', '0', '$R \\leftarrow 0$'],
        ],
      },
      {
        type: 'reveal',
        title: 'Serial transfers: one bit per clock',
        md:
          'When two shift registers are connected output to input, a word can move from one to the other one bit per clock — eight clocks for a byte instead of one, but over a single wire. This [[Serial transmission|serial transfer]] is what the [Shift registers](#lesson-shift-registers) lesson showed; in RTL it is written as a shift repeated $n$ times. Serial microoperations work the same way: a [[Serial adder|serial adder]] adds two words bit by bit with one full adder and a carry flip-flop, trading speed for hardware.',
      },
      { type: 'text', md: '## Moving data: dedicated multiplexers or a shared bus' },
      {
        type: 'text',
        md:
          'Now connect four registers so that any one can be copied into any other. There are two ways to do it.\n\n' +
          '**A multiplexer for every register.** Each register gets its own multiplexer that chooses which of the others it loads from. Every register can be loaded from a different source at the same edge, so many transfers happen at once. But the hardware grows quickly: with $n$ registers of $w$ bits, each of the $n$ multiplexers needs $n-1$ data inputs per bit.\n\n' +
          '**One shared bus.** A [[Bus|bus]] is a set of $w$ wires that all registers can read. A single multiplexer puts the chosen source register on it, and every register whose load enable is 1 takes the bus value at the edge. Only one source per clock — but any number of destinations.',
      },
      {
        type: 'formula',
        tex: R`\text{dedicated: } n\,(n-1)\,w \qquad \text{bus: } n\,w \quad \text{multiplexer data inputs}`,
        caption: 'Hardware cost, counted as data inputs of multiplexers',
        where: [['n', 'number of registers'], ['w', 'bits per register'], [R`n\,(n-1)\,w`, 'every register chooses among the other n − 1'], [R`n\,w`, 'one n-input multiplexer per bus wire']],
      },
      {
        type: 'text',
        md:
          'For four 8-bit registers that is 96 inputs against 32; for sixteen 32-bit registers, 7680 against 512. That is why processors connect their registers with a few buses rather than with every possible path.\n\n' +
          'The bus can also be built without a multiplexer: every register drives the bus wires through [[Tri-state buffer|tri-state buffers]], and only the one whose output enable is 1 actually drives them; the others are in high impedance. That is how chips share the data bus of a memory ([Memory basics](#lesson-memory-basics)). The danger is [[Bus contention|bus contention]]: if two drivers are enabled and disagree, one pulls a wire to 1 while the other pulls it to 0. The wire ends at an undefined level, a large current flows from supply to ground through both drivers, and the chips heat up. If no driver is enabled, the bus **floats** and its value is unknown.',
      },
      {
        type: 'figure',
        svg: busSvg(false),
        svgNarrow: busSvg(true),
        caption: 'A shared bus for four registers. In (a) the select inputs $S_1S_0$ of one multiplexer choose the source; in (b) at most one output enable $OE_i$ may be 1. In both, the registers with $LD_i = 1$ load the bus value at the clock edge.',
      },
      {
        type: 'sim',
        id: 'register-bus-transfer',
        params: {},
        caption: 'A bus between four registers. With the multiplexer, choose the source with $S_1S_0$; with tri-state buffers, switch the output enables yourself — and try enabling two drivers that disagree. Set the load enables and press *Clock ↑* to transfer.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Inside an FPGA there are no tri-state buses',
        md: 'Modern FPGAs and most chips use multiplexers for all internal buses; tri-state buffers survive only at the pins, where separate chips share wires. If you describe a tri-state bus inside an FPGA design, the synthesis tool quietly turns it into multiplexers.',
      },
      {
        type: 'example',
        title: 'Swapping two registers over one bus',
        problem: 'Four registers R0–R3 share the multiplexer bus of figure (a): $S_1S_0$ selects the source and $LD_3 \\dots LD_0$ are the load enables. Swap R1 and R2, using R0 as a temporary register. Give the RTL and the control signals for every clock.',
        steps: [
          'Only one value can be on the bus per clock, so a swap needs a temporary: three transfers, $R0 \\leftarrow R1$, then $R1 \\leftarrow R2$, then $R2 \\leftarrow R0$.',
          'Clock 1, $R0 \\leftarrow R1$: R1 on the bus, so $S_1S_0 = 01$; load R0, so $LD_3LD_2LD_1LD_0 = 0001$.',
          'Clock 2, $R1 \\leftarrow R2$: $S_1S_0 = 10$, $LD = 0010$. R1 is overwritten — but its old value is safe in R0.',
          'Clock 3, $R2 \\leftarrow R0$: $S_1S_0 = 00$, $LD = 0100$.',
        ],
        answer: 'Three clocks with the control signals (S₁S₀, LD₃…LD₀) = (01, 0001), (10, 0010), (00, 0100). With a multiplexer in front of each register the swap would take one clock.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'On a single shared bus, $R1 \\leftarrow R2$ and $R3 \\leftarrow R2$ can be done in the same clock cycle.',
          answer: true,
          explain: 'Both transfers have the same **source**. R2 is put on the bus once, and $LD_1 = LD_3 = 1$ load it into both registers at the same edge. What a single bus cannot do is carry two different sources in one cycle.',
        },
      },
      { type: 'text', md: '## Who drives the load and select signals?' },
      {
        type: 'text',
        md:
          'In the example the control signals were worked out by hand for each clock. In a real system a **controller** produces them: a state machine with one state (or one step) per clock, whose outputs are the [[Control signal|control signals]] — select codes for multiplexers, output enables, load enables. The set of all control-signal values for one clock is a [[Control word|control word]]. The registers, multiplexers and function units that the control word steers form the [[Datapath|datapath]].\n\n' +
          'This split — a datapath that can perform microoperations and a controller that decides which one happens in each cycle — is the subject of the next two lessons: [Datapaths, ALUs and shifters](#lesson-datapath-alu) builds a datapath with a control word, and [Control units](#lesson-control-unit) builds the controllers.',
      },
      {
        type: 'table',
        caption: 'The swap as a controller would produce it: one row per state, one column per control signal',
        head: ['State', 'RTL', '$S_1S_0$', '$LD_3$', '$LD_2$', '$LD_1$', '$LD_0$'],
        rows: [
          ['T1', '$R0 \\leftarrow R1$', '01', '0', '0', '0', '1'],
          ['T2', '$R1 \\leftarrow R2$', '10', '0', '0', '1', '0'],
          ['T3', '$R2 \\leftarrow R0$', '00', '0', '1', '0', '0'],
        ],
      },
      {
        type: 'text',
        md: 'Hardware description languages describe register transfers almost word for word. A clocked process (VHDL) or `always` block (Verilog) is the clock edge; an `if` around an assignment is the condition; and all assignments in the block take effect together at the edge, which is exactly the simultaneous transfer of RTL.',
      },
      {
        type: 'code',
        caption: 'Conditional and simultaneous transfers in VHDL and Verilog. The swap works because both assignments read the values from before the edge (VHDL signal assignment, Verilog non-blocking <=).',
        variants: [
          {
            lang: 'vhdl',
            code:
              '-- r1, r2 : std_logic_vector(7 downto 0)\n' +
              'process (clk)\n' +
              'begin\n' +
              '  if rising_edge(clk) then\n' +
              '    if swap = \'1\' then\n' +
              '      r1 <= r2;     -- R1 <- R2, R2 <- R1:\n' +
              '      r2 <= r1;     -- both read the old values\n' +
              '    elsif k1 = \'1\' then\n' +
              '      r2 <= r1;     -- K1: R2 <- R1\n' +
              '    end if;\n' +
              '  end if;\n' +
              'end process;',
            mark: [6, 7, 9],
          },
          {
            lang: 'verilog',
            code:
              '// reg [7:0] r1, r2;\n' +
              'always @(posedge clk)\n' +
              '  if (swap) begin\n' +
              '    r1 <= r2;   // R1 <- R2, R2 <- R1:\n' +
              '    r2 <= r1;   // both read the old values\n' +
              '  end\n' +
              '  else if (k1)\n' +
              '    r2 <= r1;   // K1: R2 <- R1',
            mark: [4, 5, 8],
          },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Blocking assignments break the swap',
        md: 'In Verilog, writing `r1 = r2; r2 = r1;` with the blocking `=` makes the second line read the **new** r1, so both registers end up with the old r2. Use `<=` for every register in a clocked block.',
      },
      {
        type: 'keypoints',
        title: 'Key points',
        items: [
          'A register transfer such as $R2 \\leftarrow R1$ happens at a clock edge; until then the destination keeps its value.',
          'A conditional transfer $K\\!: R2 \\leftarrow R1$ is a data connection plus the load enable $LD_{R2} = K$. The clock is never gated.',
          'Transfers separated by commas happen at the same edge and all read the old values, so two registers can swap in one clock. A register may receive only one value per edge.',
          'Microoperations are transfers, arithmetic (adder), logic (a gate per bit) or shifts. Masks with OR, AND and XOR set, clear and toggle chosen bits.',
          'A register cell puts a multiplexer in front of each flip-flop to choose hold, load, increment, clear or shift.',
          'Dedicated multiplexers allow many transfers per clock but cost about $n(n-1)w$ inputs; one bus costs $n\\,w$ but carries one source per clock.',
          'On a tri-state bus exactly one driver may be enabled: two enabled drivers that disagree cause bus contention, none leaves the bus floating.',
          'A controller drives the select and load signals; their values for one clock form a control word.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What does the statement $K_2\\!: R3 \\leftarrow R3 + 1$ describe?',
        choices: ['R3 is incremented at every clock edge at which $K_2 = 1$', 'R3 is incremented once, as soon as $K_2$ rises', 'R3 and $K_2$ are both incremented', 'R3 is incremented at every edge, and $K_2$ is set when it overflows'],
        answer: 0,
        explain: 'The part before the colon is a control condition. The transfer $R3 \\leftarrow R3 + 1$ happens at each clock edge where the condition is 1; at the other edges R3 holds. Nothing happens “as soon as” a control signal changes — only at edges.',
      },
      {
        type: 'tf',
        q: 'To carry out $R1 \\leftarrow R2,\\ R2 \\leftarrow R1$ in one clock, a temporary register is needed, just as in a program.',
        answer: false,
        explain: 'All flip-flops sample their inputs at the same edge, so both registers load the **old** value of the other. The swap takes one clock with two direct paths (or two multiplexers). A temporary is only needed when the data must pass through a single bus one value at a time.',
      },
      {
        type: 'multi',
        q: 'Which of these are **logic** microoperations?',
        choices: ['$R0 \\leftarrow R1 \\wedge R2$', '$R1 \\leftarrow \\overline{R1}$', '$R2 \\leftarrow R2 + 1$', '$R3 \\leftarrow R3 \\oplus R0$', '$R1 \\leftarrow \\text{sr}\\ R1$'],
        answer: [0, 1, 3],
        explain: 'AND, NOT and XOR work on each bit separately — logic microoperations. Adding 1 is arithmetic (carries run between bits), and sr is a shift.',
      },
      {
        type: 'numeric',
        q: 'R1 = 0110 1100. After $R1 \\leftarrow R1 \\oplus 0000\\,1111$ and then $R1 \\leftarrow R1 \\wedge 1111\\,1100$, what is R1 as an unsigned decimal number?',
        answer: 96,
        tolerance: 0,
        calc: { base: 'bin', value: '01100000', to: 'dec', label: 'The result 0110 0000 in decimal' },
        explain: 'XOR with 0000 1111 toggles the low four bits: 0110 1100 → 0110 0011. AND with 1111 1100 clears the two lowest bits: 0110 0000 = 64 + 32 = **96**.',
      },
      {
        type: 'mcq',
        q: 'Two registers drive a shared bus through tri-state buffers, and both output enables are 1. One register holds 1111 0000, the other 1010 1010. What happens on the bus?',
        choices: ['Bus contention: on the bits where they disagree the level is undefined and a large current flows between the drivers', 'The bus carries the OR of the two words', 'The bus carries the AND of the two words', 'The bus floats in high impedance'],
        answer: 0,
        explain: 'Tri-state drivers do not combine values. On bits 6, 4, 1 and 3 (where the words differ) one driver pulls high while the other pulls low — **bus contention**: an undefined level and a supply-to-ground current through both drivers. The bus floats only when **no** driver is enabled.',
      },
      {
        type: 'numeric',
        q: 'Eight 16-bit registers are to be connected so that any register can be loaded from any other. Counting multiplexer data inputs, how many does a single shared bus need?',
        answer: 128,
        tolerance: 0,
        calc: '8*16',
        explain: 'One 8-to-1 multiplexer per bus wire: $n\\,w = 8 \\times 16 = 128$ data inputs. Dedicated multiplexers would need $n(n-1)w = 8 \\times 7 \\times 16 = 896$.',
      },
      {
        type: 'order',
        q: 'Put the transfers in order to swap R1 and R2 over one shared bus, with R0 as the temporary register.',
        items: ['$R0 \\leftarrow R1$', '$R1 \\leftarrow R2$', '$R2 \\leftarrow R0$'],
        explain: 'First save R1 in R0, then overwrite R1 with R2, then copy the saved value into R2. Any other order destroys a value before it is saved.',
      },
      {
        type: 'match',
        q: 'Match each kind of microoperation with the hardware it needs.',
        pairs: [['Transfer', 'Wires, a multiplexer or a bus'], ['Arithmetic', 'An adder'], ['Logic', 'One gate per bit'], ['Shift', 'Connections moved by one bit position']],
        explain: 'A transfer only needs a path; arithmetic needs carries between bits (an adder); logic works bit by bit; a shift connects bit $i$ to bit $i \\pm 1$.',
      },
      { type: 'gen', exercise: 'rtl-sequence-result' },
      { type: 'gen', exercise: 'rtl-control-signals' },
    ],
  });
})();
