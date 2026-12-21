/* Digital → Finite state machines — lesson: State machines: Moore and Mealy */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.fsmKit;
  const S = F.svg;

  /* ------------------------------------------------------------------ figures */
  /** The three parts of every state machine (wide: left to right; narrow: top to bottom). */
  function structureSvg(narrow) {
    const box = (x, y, w, h, title, sub, col) =>
      S.rect(x, y, w, h, { r: 8, col: col || 'var(--c-ink)' }) +
      S.text(x + w / 2, y + h / 2 - 3, title, { anchor: 'middle', size: 13, w: 700 }) +
      S.text(x + w / 2, y + h / 2 + 15, sub, { anchor: 'middle', size: 11.5, w: 500, col: 'var(--c-muted)' });
    const clkTri = (x, y, dir) => (dir === 'up' ? S.line([[x - 7, y], [x, y - 9], [x + 7, y]], { w: 1.6 }) : S.line([[x, y - 7], [x + 9, y], [x, y + 7]], { w: 1.6 }));
    const mealy = { col: 'var(--c-warn)', dash: '6 4', w: 1.8 };
    if (!narrow) {
      let s = S.open(700, 250, 'Block diagram of a state machine: next-state logic, state register and output logic, with the present state fed back');
      s += S.arrow([[14, 100], [120, 100]]);
      s += S.text(16, 92, 'inputs x', { size: 12.5, w: 700 });
      s += box(120, 55, 150, 90, 'Next-state logic', 'S⁺ = δ(S, x)');
      s += S.arrow([[270, 100], [340, 100]]);
      s += S.text(305, 92, 'S⁺', { anchor: 'middle', size: 12, w: 700, col: 'var(--c-accent)' });
      s += box(340, 60, 110, 80, 'State register', 'n flip-flops', 'var(--c-digital)');
      s += clkTri(395, 140, 'up');
      s += S.line([[395, 140], [395, 232]], { w: 1.6 });
      s += S.text(403, 236, 'CLK', { size: 11.5, w: 700, col: 'var(--c-muted)' });
      s += S.arrow([[450, 100], [520, 100]]);
      s += S.text(472, 92, 'S', { anchor: 'middle', size: 12, w: 700, col: 'var(--c-accent)' });
      s += box(520, 55, 120, 90, 'Output logic', 'z = λ(S) or λ(S, x)');
      s += S.arrow([[640, 100], [692, 100]]);
      s += S.text(690, 88, 'z', { anchor: 'end', size: 12.5, w: 700 });
      // feedback with a hop over the clock line
      s += S.dot(488, 100);
      s += '<path d="M488 100 V196 H401 A6 6 0 0 0 389 196 H86 V125" style="fill:none;stroke:var(--c-ink);stroke-width:1.8;stroke-linejoin:round"/>';
      s += S.arrow([[86, 125], [120, 125]]);
      s += S.text(250, 214, 'present state S fed back', { anchor: 'middle', size: 11.5, w: 600, col: 'var(--c-muted)' });
      // Mealy path
      s += S.dot(104, 100);
      s += S.line([[104, 100], [104, 26], [580, 26]], mealy);
      s += S.arrow([[580, 26], [580, 55]], mealy);
      s += S.text(320, 19, 'Mealy only: inputs also reach the output logic', { anchor: 'middle', size: 11.5, w: 600, col: 'var(--c-warn)' });
      return s + '</svg>';
    }
    let s = S.open(360, 440, 'Block diagram of a state machine, drawn top to bottom');
    s += S.arrow([[180, 8], [180, 44]]);
    s += S.text(188, 22, 'inputs x', { size: 12.5, w: 700 });
    s += box(95, 44, 170, 72, 'Next-state logic', 'S⁺ = δ(S, x)');
    s += S.arrow([[180, 116], [180, 166]]);
    s += S.text(188, 145, 'S⁺', { size: 12, w: 700, col: 'var(--c-accent)' });
    s += box(115, 166, 130, 70, 'State register', 'n flip-flops', 'var(--c-digital)');
    s += clkTri(115, 222, 'right');
    s += S.line([[62, 222], [115, 222]], { w: 1.6 });
    s += S.text(64, 214, 'CLK', { size: 11.5, w: 700, col: 'var(--c-muted)' });
    s += S.arrow([[180, 236], [180, 300]]);
    s += S.text(188, 262, 'S', { size: 12, w: 700, col: 'var(--c-accent)' });
    s += box(95, 300, 170, 72, 'Output logic', 'z = λ(S) or λ(S, x)');
    s += S.arrow([[180, 372], [180, 420]]);
    s += S.text(188, 404, 'outputs z', { size: 12.5, w: 700 });
    s += S.dot(180, 272);
    s += S.line([[180, 272], [318, 272], [318, 80]]);
    s += S.arrow([[318, 80], [265, 80]]);
    s += S.text(322, 180, 'S', { size: 11.5, w: 700, col: 'var(--c-muted)' });
    s += S.dot(180, 28);
    s += S.line([[180, 28], [36, 28], [36, 336]], mealy);
    s += S.arrow([[36, 336], [95, 336]], mealy);
    s += S.text(42, 300, 'Mealy', { size: 11.5, w: 700, col: 'var(--c-warn)' });
    s += S.text(42, 315, 'only', { size: 11.5, w: 700, col: 'var(--c-warn)' });
    return s + '</svg>';
  }

  /** Moore and Mealy rising-edge detectors. */
  function edgeDiagramsSvg(narrow) {
    const moore = (ox, oy) => S.diagram({
      r: 28, size: 12.5,
      states: [
        { x: ox + 60, y: oy, label: 'Low', sub: 'z=0', initial: Math.PI },
        { x: ox + 180, y: oy, label: 'Rise', sub: 'z=1', col: 'var(--c-digital)', bold: true },
        { x: ox + 300, y: oy, label: 'High', sub: 'z=0' },
      ],
      edges: [
        { a: 0, b: 0, label: '0', loop: -Math.PI / 2 },
        { a: 0, b: 1, label: '1', bend: -0.2 },
        { a: 1, b: 0, label: '0', bend: -0.2 },
        { a: 1, b: 2, label: '1', labelSide: -1 },
        { a: 2, b: 2, label: '1', loop: -Math.PI / 2 },
        { a: 2, b: 0, label: '0', bend: -0.42 },
      ],
    }, true);
    const mealy = (ox, oy) => S.diagram({
      r: 28, size: 12.5,
      states: [
        { x: ox + 60, y: oy, label: 'Low', initial: Math.PI },
        { x: ox + 190, y: oy, label: 'High' },
      ],
      edges: [
        { a: 0, b: 0, label: '0/0', loop: -Math.PI / 2 },
        { a: 0, b: 1, label: '1/1', bend: -0.22, labelCol: 'var(--c-digital)' },
        { a: 1, b: 0, label: '0/0', bend: -0.22 },
        { a: 1, b: 1, label: '1/0', loop: -Math.PI / 2 },
      ],
    }, true);
    if (!narrow) {
      let s = S.open(660, 232, 'State diagrams of a rising-edge detector: a Moore machine with three states and a Mealy machine with two');
      s += S.text(190, 18, 'Moore: output written in the state', { anchor: 'middle', size: 12.5, w: 700, col: 'var(--c-muted)' });
      s += S.text(535, 18, 'Mealy: output written on the arrow', { anchor: 'middle', size: 12.5, w: 700, col: 'var(--c-muted)' });
      s += S.line([[392, 10], [392, 222]], { col: 'var(--c-line)', w: 1.2 });
      s += moore(10, 120) + mealy(420, 120);
      return s + '</svg>';
    }
    let s = S.open(360, 430, 'State diagrams of a rising-edge detector: Moore above, Mealy below');
    s += S.text(180, 18, 'Moore: output written in the state', { anchor: 'middle', size: 12.5, w: 700, col: 'var(--c-muted)' });
    s += moore(0, 118);
    s += S.line([[10, 228], [350, 228]], { col: 'var(--c-line)', w: 1.2 });
    s += S.text(180, 250, 'Mealy: output written on the arrow', { anchor: 'middle', size: 12.5, w: 700, col: 'var(--c-muted)' });
    s += mealy(55, 350);
    return s + '</svg>';
  }

  /** Timing of both detectors for the same input, including a short pulse between two edges. */
  function timingSvg(narrow) {
    const short = narrow ? (v) => v[0] : (v) => v;
    return S.timing({
      W: narrow ? 360 : 660, x0: narrow ? 66 : 110, P: narrow ? 33 : 62, t1: 8.6, top: 24, rowH: narrow ? 34 : 36, size: narrow ? 11 : 12,
      label: 'Timing diagram: clock, input x, the Moore state and output, the Mealy state and output',
      edges: [1, 2, 3, 4, 5, 6, 7, 8],
      shade: [[2, 3, 'var(--c-good)'], [7, 8, 'var(--c-good)']],
      marks: [1, 2, 3, 4, 5, 6, 7, 8].map((k) => ({ t: k, y: 13, text: String(k) })),
      rows: [
        { name: 'CLK', kind: 'clk', col: 'var(--c-muted)' },
        { name: 'x', kind: 'bit', ch: [[0, 0], [1.6, 1], [4.4, 0], [5.3, 1], [5.6, 0], [6.7, 1]] },
        { name: narrow ? 'Moore S' : 'Moore state', kind: 'bus', col: 'var(--c-digital)', fmt: short, ch: [[0, 'Low'], [2.06, 'Rise'], [3.06, 'High'], [5.06, 'Low'], [7.06, 'Rise'], [8.06, 'High']] },
        { name: 'Moore z', kind: 'bit', col: 'var(--c-good)', nameCol: 'var(--c-good)', ch: [[0, 0], [2.1, 1], [3.1, 0], [7.1, 1], [8.1, 0]] },
        { name: narrow ? 'Mealy S' : 'Mealy state', kind: 'bus', col: 'var(--c-digital)', fmt: short, ch: [[0, 'Low'], [2.06, 'High'], [5.06, 'Low'], [7.06, 'High']] },
        { name: 'Mealy z', kind: 'bit', col: 'var(--c-warn)', nameCol: 'var(--c-warn)', ch: [[0, 0], [1.65, 1], [2.1, 0], [5.35, 1], [5.65, 0], [6.75, 1], [7.1, 0]] },
      ],
    });
  }

  /** A clocked circuit to analyze: D0 = Q0 ⊕ x, D1 = Q1 ⊕ Q0·x, z = Q1·Q0·x. */
  function analysisSvg() {
    let s = S.open(420, 296, 'Circuit with two D flip-flops, two XOR gates and two AND gates');
    const RX = 30, R0 = 48, R1 = 66, top = 30;
    s += S.text(RX, 18, 'x', { anchor: 'middle', size: 12.5, w: 700 });
    s += S.text(R0, 18, 'Q_0', { anchor: 'middle', size: 12, w: 700, col: 'var(--c-digital)' });
    s += S.text(R1, 18, 'Q_1', { anchor: 'middle', size: 12, w: 700, col: 'var(--c-digital)' });
    s += S.line([[RX, top], [RX, 250]]);
    s += S.line([[R0, top], [R0, 276]], { col: 'var(--c-digital)' });
    s += S.line([[R1, top], [R1, 264]], { col: 'var(--c-digital)' });
    const tap = (rx, p, col) => S.dot(rx, p[1], { col }) + S.line([[rx, p[1]], p], { col });
    // z = Q1 Q0 x
    const g3 = S.gate('AND', 150, 34, 38, 36, { inputs: 3 });
    s += g3.svg + tap(R1, g3.ins[0], 'var(--c-digital)') + tap(R0, g3.ins[1], 'var(--c-digital)') + tap(RX, g3.ins[2]);
    s += S.arrow([g3.out, [392, g3.out[1]]]);
    s += S.text(398, g3.out[1] + 4.5, 'z', { size: 13, w: 700, col: 'var(--c-warn)' });
    // D0 = Q0 xor x
    const x0 = S.gate('XOR', 184, 90, 38, 36);
    s += x0.svg + tap(RX, x0.ins[0]) + tap(R0, x0.ins[1], 'var(--c-digital)');
    // Q0·x
    const a1 = S.gate('AND', 112, 160, 36, 32);
    s += a1.svg + tap(RX, a1.ins[0]) + tap(R0, a1.ins[1], 'var(--c-digital)');
    // D1 = Q1 xor Q0x
    const x1 = S.gate('XOR', 184, 186, 38, 36);
    s += x1.svg;
    s += S.line([a1.out, [164, a1.out[1]], [164, x1.ins[0][1]], x1.ins[0]]);
    s += tap(R1, x1.ins[1], 'var(--c-digital)');
    // flip-flops
    const f0 = S.ff(262, x0.out[1] - 20, 50, 60, ['D'], { name: 'FF0' });
    const f1 = S.ff(262, x1.out[1] - 20, 50, 60, ['D'], { name: 'FF1' });
    s += f0.svg + f1.svg;
    s += S.line([x0.out, f0.ins[0]]) + S.line([x1.out, f1.ins[0]]);
    s += S.text(240, x0.out[1] - 6, 'D_0', { anchor: 'middle', size: 11, w: 700, col: 'var(--c-muted)' });
    s += S.text(240, x1.out[1] - 6, 'D_1', { anchor: 'middle', size: 11, w: 700, col: 'var(--c-muted)' });
    [f0, f1].forEach((f) => {
      s += S.line([[f.clk[0] - 20, f.clk[1]], f.clk], { w: 1.5 });
      s += S.text(f.clk[0] - 23, f.clk[1] + 4, 'CLK', { anchor: 'end', size: 10, w: 600, col: 'var(--c-muted)' });
    });
    // feedback
    s += S.line([f0.q, [352, f0.q[1]], [352, 276], [R0, 276]], { col: 'var(--c-digital)' });
    s += S.line([f1.q, [338, f1.q[1]], [338, 264], [R1, 264]], { col: 'var(--c-digital)' });
    s += S.text(318, f0.q[1] - 6, 'Q_0', { size: 11.5, w: 700, col: 'var(--c-digital)' });
    s += S.text(318, f1.q[1] - 6, 'Q_1', { size: 11.5, w: 700, col: 'var(--c-digital)' });
    return s + '</svg>';
  }

  /** State diagram of the analyzed circuit. */
  function analysisDiagramSvg() {
    const q = Math.PI / 4;
    return S.diagram({
      W: 360, H: 290, r: 26, size: 12, label: 'State diagram with four states 00, 01, 10, 11 in a ring',
      states: [
        { x: 95, y: 82, label: '00' },
        { x: 265, y: 82, label: '01' },
        { x: 265, y: 212, label: '10' },
        { x: 95, y: 212, label: '11' },
      ],
      edges: [
        { a: 0, b: 0, label: '0/0', loop: -3 * q },
        { a: 1, b: 1, label: '0/0', loop: -q },
        { a: 2, b: 2, label: '0/0', loop: q },
        { a: 3, b: 3, label: '0/0', loop: 3 * q },
        { a: 0, b: 1, label: '1/0', labelSide: -1 },
        { a: 1, b: 2, label: '1/0', labelSide: -1 },
        { a: 2, b: 3, label: '1/0', labelSide: -1 },
        { a: 3, b: 0, label: '1/1', labelSide: -1, col: 'var(--c-warn)', labelCol: 'var(--c-warn)' },
      ],
    });
  }

  const B = F.bitAnswers;

  EL.lesson({
    id: 'fsm-intro',
    subcategory: 'state-machines',
    title: 'State machines: Moore and Mealy',
    summary: 'What the state of a sequential circuit is, the three-part structure every synchronous state machine shares, state diagrams and state tables, the timing difference between Moore and Mealy outputs, and how to work out what an unknown clocked circuit does.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Explain what the state of a circuit is and why a finite number of states can summarize an endless input history',
      'Draw the structure of a synchronous state machine — next-state logic, state register, output logic — and say what happens at a clock edge',
      'Read and write state diagrams and state tables for Moore and Mealy machines',
      'Compare the output timing of Moore and Mealy machines, including glitches on Mealy outputs',
      'Analyze a clocked circuit: flip-flop input equations → next-state equations → state table → state diagram',
    ],
    references: [
      { book: 'brown', where: 'Chapter 6, sections 6.3 Mealy State Model and 6.9 Analysis of Synchronous Sequential Circuits' },
      { book: 'mano', where: 'Chapter 4, sections 4-1 Sequential Circuit Definitions and 4-4 Sequential Circuit Analysis' },
      { book: 'hwang', where: 'Chapter 7, sections 7.1 Finite-State-Machine (FSM) Models, 7.2 State Diagrams and 7.3 Analysis of Sequential Circuits' },
      { book: 'kleitz', where: 'Chapter 12, Counter Circuits and VHDL State Machines (12-1 Analysis of Sequential Circuits, 12-11 Implementing State Machines in VHDL)' },
    ],
    tags: ['state machine', 'FSM', 'Moore machine', 'Mealy machine', 'state diagram', 'state table', 'sequential circuit analysis'],
    blocks: [
      {
        type: 'text',
        md:
          'A push button is read by a circuit on every tick of a 1 kHz [[Clock|clock]]. Each press should add **one** to a counter — but a finger stays on the button for a few hundred clock cycles. A plain gate cannot tell the first cycle of a press from the two-hundredth; it only sees “the button is pressed now”.\n\n' +
          'What the circuit needs is a little **memory of the past**: “was the button already pressed at the previous tick?” With that one bit of history the problem becomes easy — produce a pulse only when the button is pressed now **and** was not pressed before. That bit of history is the circuit’s **state**.',
      },
      { type: 'text', md: '## The state: a summary of the past' },
      {
        type: 'text',
        md:
          'The complete input history of a running circuit grows without end. A useful circuit never needs all of it — only the part that matters for what it must do next. The **state** is exactly that summary. For the button, “pressed at the last tick” or “not pressed” is all there is to know; for a circuit that recognizes a code, the state says how much of the code has been seen so far.\n\n' +
          'When the number of different situations is finite, the circuit is a [[Finite state machine|finite state machine]] (FSM). Its state is held in [[Flip-flop|flip-flops]]: with $n$ flip-flops there are $2^{n}$ different codes, so up to $2^{n}$ states. Counters, shift registers, traffic-light controllers, the control unit of a processor and a USB interface are all state machines.',
      },
      {
        type: 'formula',
        tex: R`2^{n} \ge N \quad\Rightarrow\quad n = \lceil \log_{2} N \rceil`,
        caption: 'The smallest number of flip-flops for N states (with one code per state)',
        where: [['N', 'number of states the machine needs'], ['n', 'number of flip-flops in the state register'], [R`\lceil\;\rceil`, 'round up to the next whole number']],
      },
      {
        type: 'text',
        md: 'For example, a machine with 5 states needs $\\lceil \\log_{2} 5 \\rceil = 3$ flip-flops: two give only 4 codes, three give 8 — and 3 of those 8 codes are never used. That is the **minimum**. A designer may also spend more flip-flops to make the logic around them simpler; the extreme is a [[One-hot encoding|one-hot]] code with one flip-flop per state ($n = N$), which you will meet in [ASM charts](#lesson-asm-charts).',
      },
      { type: 'text', md: '## Three blocks and a loop' },
      {
        type: 'text',
        md:
          'Every synchronous state machine is built from the same three parts:\n\n' +
          '* The [[State register|state register]] — $n$ [[Edge-triggered|edge-triggered]] flip-flops sharing one clock. It holds the **present state** $S$.\n' +
          '* The [[Next-state logic|next-state logic]] — a combinational circuit that looks at the present state and the inputs and works out the **next state** $S^{+}$. Its outputs drive the flip-flop inputs.\n' +
          '* The [[Output logic|output logic]] — a combinational circuit that produces the outputs.\n\n' +
          'Between two clock edges the next-state logic has a whole clock period to settle. At the active edge the register loads $S^{+}$, which becomes the new present state, and the loop starts again. The state can therefore change **only at clock edges**, once per cycle.',
      },
      {
        type: 'figure',
        svg: structureSvg(false),
        svgNarrow: structureSvg(true),
        caption: 'The structure of a synchronous state machine. The present state is fed back to the next-state logic. In a Mealy machine (dashed path) the inputs also go directly to the output logic.',
      },
      {
        type: 'formula',
        tex: R`S^{+} = \delta(S,\,x) \qquad z = \lambda(S)\ \text{(Moore)} \qquad z = \lambda(S,\,x)\ \text{(Mealy)}`,
        caption: 'What the two blocks of logic compute',
        where: [
          ['S', 'present state (the contents of the state register)'],
          ['S^{+}', 'next state, loaded at the next active clock edge'],
          ['x, z', 'inputs and outputs'],
          [R`\delta`, 'next-state function, built as the next-state logic'],
          [R`\lambda`, 'output function, built as the output logic'],
        ],
      },
      {
        type: 'text',
        md:
          'The last two formulas are the only difference between the two kinds of state machine:\n\n' +
          '* In a [[Moore machine|Moore machine]] the outputs depend **only on the present state**.\n' +
          '* In a [[Mealy machine|Mealy machine]] the outputs depend on the present state **and the present inputs**.',
      },
      {
        type: 'sim',
        id: 'fsm-inside',
        params: { preset: 'edge', kind: 'moore' },
        caption: 'Inside a state machine: the rising-edge detector for a push button. Watch the next-state logic choose a new state during the cycle (dashed arrow) and the register take it at the clock edge. Switch between *Moore* and *Mealy*, and turn auto input off to set x yourself between edges.',
      },
      { type: 'text', md: '## State diagrams and state tables' },
      {
        type: 'text',
        md:
          'A [[State diagram|state diagram]] draws each state as a circle and each possible transition as an arrow, labeled with the input value that causes it. An arrow from a state back to itself means “stay”. A short arrow from nowhere marks the **reset state** the machine starts in.\n\n' +
          'Here is the button edge detector in both forms. The Moore version needs **three** states: *Low* (button not pressed), *Rise* (just pressed — the only state with output 1) and *High* (still held). The Mealy version gets away with **two**, *Low* and *High*, because its output can look at x directly: it gives 1 on the arrow from Low with x = 1. Labels on Mealy arrows read **input / output**.',
      },
      {
        type: 'figure',
        svg: edgeDiagramsSvg(false),
        svgNarrow: edgeDiagramsSvg(true),
        caption: 'The rising-edge detector as a Moore machine (output z inside each state) and as a Mealy machine (x / z on each arrow). Both start in Low.',
      },
      {
        type: 'text',
        md: 'A [[State table|state table]] holds the same information as a list: one row per present state, one column per input value. It is the form you need for designing the logic.',
      },
      {
        type: 'table',
        caption: 'State tables of the edge detector. Moore: next state per input, one output per state. Mealy: next state / output for each input.',
        head: ['Present state', 'Moore: next, x = 0', 'next, x = 1', 'z', 'Mealy: x = 0', 'x = 1'],
        rows: [
          ['Low', 'Low', 'Rise', '0', 'Low / 0', 'High / 1'],
          ['Rise', 'Low', 'High', '**1**', '—', '—'],
          ['High', 'Low', 'High', '0', 'Low / 0', 'High / 0'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The Moore edge detector is in state **Rise**. At the next clock edge x is still 1. Which state follows, and what is z during the following clock cycle?',
          choices: ['High, z = 0', 'Rise, z = 1', 'Low, z = 0', 'High, z = 1'],
          answer: 0,
          explain: 'From Rise with x = 1 the arrow goes to **High**, and High has z = 0. So the output pulse lasts exactly one clock cycle, however long the button is held.',
        },
      },
      { type: 'text', md: '## Moore and Mealy: when does the output change?' },
      {
        type: 'text',
        md:
          'Both detectors give one pulse per press, but not at the same moment. Follow the timing diagram below, in which x goes to 1 between edges 1 and 2:\n\n' +
          '* The **Moore** output belongs to a state, so it can only change when the state changes — just after a clock edge. The register samples x = 1 at edge 2 and enters Rise; z is 1 for the whole cycle from edge 2 to edge 3.\n' +
          '* The **Mealy** output is computed from the state and x. It becomes 1 as soon as x rises (after a gate delay) and returns to 0 when the register moves to High at edge 2.\n\n' +
          'If another circuit on the same clock samples z, it sees the Mealy pulse at **edge 2** and the Moore pulse at **edge 3**: the Mealy machine reacts **one clock cycle earlier**. The price shows between edges 5 and 6, where x has a short spike that is gone before the next edge. The Moore machine never notices it. The Mealy output copies it — a [[Hazard|glitch]] on z. The same thing happens if x itself has glitches, or if it is an asynchronous signal that changes at any moment. (A signal from outside the clocked system, such as the push button, should first pass through a [[Synchronizer|synchronizer]]; [Setup, hold and metastability](#lesson-sequential-timing) explains why.)',
      },
      {
        type: 'figure',
        svg: timingSvg(false),
        svgNarrow: timingSvg(true),
        caption: 'Edge detectors fed with the same input. Numbers mark rising clock edges; green bands show the Moore pulses. The Mealy pulses come one cycle earlier and are shorter, and the short pulse on x between edges 5 and 6 appears on the Mealy output only.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Moore machine', md: '* Outputs depend on the state only: $z = \\lambda(S)$\n* Outputs change only just after a clock edge and stay steady for a whole cycle\n* Input glitches cannot reach the outputs\n* Often needs more states, and reacts one cycle later' },
          { title: 'Mealy machine', md: '* Outputs depend on the state and the inputs: $z = \\lambda(S, x)$\n* Outputs can change at any time when an input changes\n* Fewer states, and the response comes in the same cycle\n* Input changes and glitches pass straight to the outputs' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes',
        md:
          '* **Reading a Mealy label x / z as “move, then output”.** The output on an arrow is present while the machine is still in the state the arrow **leaves**, as soon as x has that value — before the clock edge, not after it.\n' +
          '* **Giving a Moore output one cycle too early.** A Moore machine shows the output of the state it is in now. An input that is sampled at a clock edge can change z only after that edge.\n' +
          '* **Letting the state follow x between edges.** Only the next-state logic (and a Mealy output) follows x at once. The state register waits for the clock.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Getting the best of both',
        md: 'A common trick is to pass a Mealy output through one more flip-flop. The extra flip-flop removes the glitches and gives a steady output for a whole cycle — but it also adds back the cycle of delay, so the result behaves like a Moore output. Many FPGA designers register every output of a state machine for this reason.',
      },
      {
        type: 'sim',
        id: 'moore-mealy-detector',
        params: { pattern: '010' },
        caption: 'Two detectors for the input pattern 010 fed with the same bits: a Moore machine (four states) and a Mealy machine (three states). Step the clock by hand and compare when each z goes to 1. Change x between edges and watch the Mealy output react at once.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'A Moore machine’s output can change in the middle of a clock cycle if an input changes.',
          answer: false,
          explain: 'A Moore output is a function of the state only, and the state changes only at clock edges. (Strictly, it changes a short delay **after** the edge, while the output logic settles.)',
        },
      },
      { type: 'text', md: '## Analyzing a clocked circuit' },
      {
        type: 'text',
        md: 'Often you are given a circuit and must find out what it does. Analysis is the design procedure run backward. The flip-flops are the state register; everything else is next-state or output logic.',
      },
      {
        type: 'steps',
        title: 'From circuit to behavior',
        items: [
          { title: 'Name the state variables', md: 'Call the flip-flop outputs $Q_1, Q_0, \\dots$; the present state is the code $Q_1Q_0$. Mark the inputs and outputs.' },
          { title: 'Write the flip-flop input equations', md: 'Read the logic in front of every flip-flop input, for example $D_0 = Q_0 \\oplus x$. Write the output equations too.' },
          { title: 'Turn them into next-state equations', md: 'Use the [[Characteristic table|characteristic equation]] of the flip-flop. For a D flip-flop $Q^{+} = D$, so $Q_0^{+} = D_0$. For JK: $Q^{+} = J\\overline{Q} + \\overline{K}Q$; for T: $Q^{+} = T \\oplus Q$.' },
          { title: 'Fill in the state table', md: 'For every present state and every input combination, evaluate the next-state and output equations.' },
          { title: 'Draw the state diagram and describe it', md: 'Draw circles for the states and arrows from the table. Then look at the diagram and say in words what the machine does.' },
        ],
      },
      {
        type: 'figure',
        svg: analysisSvg(),
        caption: 'A circuit to analyze: two D flip-flops, two XOR gates and two AND gates. The rails on the left carry the input x and the fed-back flip-flop outputs. Output z comes from an AND gate that also looks at x.',
      },
      {
        type: 'example',
        title: 'What does this circuit do?',
        problem: 'Analyze the circuit above: find its state table and state diagram and describe its behavior. Is it a Moore or a Mealy machine?',
        steps: [
          R`Input equations, read from the gates: $D_0 = Q_0 \oplus x$, $D_1 = Q_1 \oplus Q_0x$, and the output $z = Q_1Q_0x$.`,
          R`D flip-flops, so $Q_0^{+} = Q_0 \oplus x$ and $Q_1^{+} = Q_1 \oplus Q_0x$.`,
          R`With $x = 0$: $Q_0^{+} = Q_0$ and $Q_1^{+} = Q_1$ — every state stays where it is, and $z = 0$.`,
          R`With $x = 1$: $Q_0^{+} = \overline{Q_0}$, and $Q_1$ flips only when $Q_0 = 1$. So 00 → 01 → 10 → 11 → 00: the code counts up in binary.`,
          R`Output: $z = 1$ only in state 11 with $x = 1$, which is exactly the step from 11 back to 00.`,
          'Because z depends on x as well as on the state, it is a **Mealy** machine.',
        ],
        answer: 'A 2-bit binary up-counter with a count enable x: it counts when x = 1 and holds when x = 0. The Mealy output z is the carry: it is 1 during the cycle in which the counter wraps from 11 to 00.',
      },
      {
        type: 'table',
        caption: 'State table of the analyzed circuit (next state Q₁⁺Q₀⁺ / output z)',
        head: ['Present Q₁Q₀', 'x = 0', 'x = 1'],
        rows: [
          ['00', '00 / 0', '01 / 0'],
          ['01', '01 / 0', '10 / 0'],
          ['10', '10 / 0', '11 / 0'],
          ['11', '11 / 0', '00 / **1**'],
        ],
      },
      {
        type: 'figure',
        svg: analysisDiagramSvg(),
        caption: 'State diagram of the analyzed circuit. With x = 0 every state loops on itself; with x = 1 the states follow the ring 00 → 01 → 10 → 11 → 00. The carry output is 1 only on the arrow that wraps around.',
      },
      {
        type: 'reveal',
        title: 'Where does the machine start?',
        md: 'The table says nothing about where the machine starts. After power-up, flip-flops can hold any code, so real designs add a **reset** that forces the register to a known state — the one marked with the short entry arrow in the state diagram. In this counter any start state would do; in a controller, starting in the wrong state could switch on the wrong outputs.',
      },
      {
        type: 'keypoints',
        items: [
          'The **state** is the part of the past a circuit must remember to decide what to do next. With $n$ flip-flops a machine can have up to $2^{n}$ states.',
          'Every synchronous FSM = **next-state logic** + **state register** + **output logic**, with the present state fed back. The state changes only at clock edges.',
          '**Moore:** outputs depend on the state only — steady for a whole cycle, glitch-free, one cycle later. **Mealy:** outputs depend on state and inputs — earlier and often with fewer states, but input changes and glitches reach the outputs.',
          'A **state diagram** shows states as circles and transitions as labeled arrows (Moore: output in the circle; Mealy: input/output on the arrow). A **state table** lists the same information row by row.',
          'Analysis: flip-flop input equations → next-state equations (characteristic equations) → state table → state diagram → a description in words.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What does the state of a sequential circuit represent?',
        choices: [
          'The part of the input history the circuit needs to decide its future behavior',
          'The complete list of all inputs since power-up',
          'The value of the outputs at the last clock edge',
          'The number of clock edges since reset',
        ],
        answer: 0,
        explain: 'The state is a **summary** of the past — just enough to decide the next state and the outputs. Storing the full history would need unlimited memory.',
      },
      {
        type: 'numeric',
        q: 'A controller needs 12 different states. What is the smallest number of flip-flops it needs with a binary state code?',
        answer: 4,
        tolerance: 0,
        calc: { expr: 'log(12)/log(2)', label: 'log₂ 12, rounded up', round: 'up' },
        explain: '$2^{3} = 8 < 12 \\le 16 = 2^{4}$, so **4** flip-flops.',
      },
      {
        type: 'tf',
        q: 'In a Mealy machine the outputs depend on the present state and the present inputs.',
        answer: true,
        explain: 'Yes — that is the definition. In a Moore machine they depend on the present state only.',
      },
      {
        type: 'mcq',
        q: 'The Mealy edge detector is in state Low. Half-way through a clock cycle x changes from 0 to 1. When does z become 1?',
        choices: ['Right away, after the delay of the output logic', 'At the next rising clock edge', 'One clock cycle after the next edge', 'Never: Mealy outputs only change at edges'],
        answer: 0,
        explain: 'A Mealy output is combinational in the inputs: $z = \\overline{Q}\\,x$ becomes 1 as soon as x does. At the next edge the machine moves to High and z drops again.',
      },
      {
        type: 'multi',
        q: 'Which statements compare Moore and Mealy machines correctly? Select all that apply.',
        choices: [
          'A Mealy machine often needs fewer states for the same task',
          'A short glitch on an input can appear on a Mealy output',
          'Moore outputs stay constant for a whole clock cycle',
          'A Moore machine reacts to an input in the same clock cycle',
        ],
        answer: [0, 1, 2],
        explain: 'Moore outputs wait for the state to change, so the reaction comes **one cycle later**. The other three statements are true.',
      },
      {
        type: 'match',
        q: 'Match each part of a state machine with its job.',
        pairs: [
          ['Next-state logic', 'Works out the next state from the present state and the inputs'],
          ['State register', 'Holds the present state and loads the next state at the clock edge'],
          ['Output logic', 'Produces the outputs from the state (and, in a Mealy machine, the inputs)'],
        ],
        explain: 'Two combinational blocks and one register: the register is the only part with memory.',
      },
      {
        type: 'text',
        q: 'The **Moore** edge detector starts in Low. At five successive clock edges the input is x = 0, 1, 1, 0, 1. Write the output z during the cycle after each edge as a 5-bit string (for example 00000).',
        answer: B('01001'),
        explain: 'States after the edges: Low, Rise, High, Low, Rise. Only Rise has z = 1, so z = **01001**.',
      },
      {
        type: 'order',
        q: 'Put the steps of analyzing a clocked circuit in order.',
        items: [
          'Write the flip-flop input equations and the output equations',
          'Turn them into next-state equations with the characteristic equations',
          'Fill in the state table for every state and input',
          'Draw the state diagram and describe the behavior',
        ],
        explain: 'Equations first, then the table, then the diagram — the design procedure in reverse.',
      },
      {
        type: 'mcq',
        q: R`A circuit has two D flip-flops with $D_1 = Q_0$ and $D_0 = x$. It is in state $Q_1Q_0 = 10$ and $x = 1$. What is the state after the next clock edge?`,
        choices: ['01', '11', '10', '00'],
        answer: 0,
        explain: R`$Q_1^{+} = D_1 = Q_0 = 0$ and $Q_0^{+} = D_0 = x = 1$, so the next state is **01**. (This circuit is a 2-bit shift register for x.)`,
      },
      { type: 'gen', exercise: 'moore-mealy-output-string' },
    ],
  });
})();
