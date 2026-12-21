/* Digital → Finite state machines — lesson: Designing a state machine step by step */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.fsmKit;
  const S = F.svg;

  /** Put a stand-alone SVG string inside another SVG at (x, y). */
  function nest(svg, x, y) {
    const m = svg.match(/^<svg viewBox="0 0 ([\d.]+) ([\d.]+)" width="[\d.]+"/);
    return svg.replace(m[0], '<svg x="' + x + '" y="' + y + '" width="' + m[1] + '" height="' + m[2] + '" viewBox="0 0 ' + m[1] + ' ' + m[2] + '"');
  }
  const size = (svg) => svg.match(/^<svg viewBox="0 0 ([\d.]+) ([\d.]+)"/).slice(1).map(Number);

  /* ------------------------------------------------------------------ the machines */
  const mooreSpike = F.detector('010', 'moore');
  const mealySpike = F.detector('010', 'mealy');
  const syMoore = F.synth(mooreSpike, { assign: 'binary', ff: 'D' });
  const crossing = F.presets.crossing();

  /* ------------------------------------------------------------------ figures */
  function mooreDiagram(narrow) {
    const r = narrow ? 24 : 28, dx = narrow ? 86 : 150, x0 = narrow ? 47 : 80, y = narrow ? 92 : 104;
    const X = (k) => x0 + k * dx;
    return S.diagram({
      W: narrow ? 360 : 620, H: narrow ? 210 : 236, r, size: 12.5,
      label: 'State diagram of the Moore detector for 010: states S0 to S3 in a row',
      states: [
        { x: X(0), y, label: 'S0', sub: 'z=0', initial: Math.PI / 2 },
        { x: X(1), y, label: 'S1', sub: 'z=0' },
        { x: X(2), y, label: 'S2', sub: 'z=0' },
        { x: X(3), y, label: 'S3', sub: 'z=1', col: 'var(--c-digital)', bold: true },
      ],
      edges: [
        { a: 0, b: 0, label: '1', loop: -Math.PI / 2 },
        { a: 0, b: 1, label: '0', labelSide: -1 },
        { a: 1, b: 1, label: '0', loop: -Math.PI / 2 },
        { a: 1, b: 2, label: '1', labelSide: -1 },
        { a: 2, b: 3, label: '0', bend: -0.2 },
        { a: 3, b: 2, label: '1', bend: -0.2 },
        { a: 2, b: 0, label: '1', bend: -0.3 },
        { a: 3, b: 1, label: '0', bend: -0.5 },
      ],
    });
  }
  function mealyDiagram() {
    return S.diagram({
      W: 420, H: 212, r: 28, size: 12.5,
      label: 'State diagram of the Mealy detector for 010 with three states',
      states: [
        { x: 70, y: 96, label: 'S0', initial: Math.PI / 2 },
        { x: 210, y: 96, label: 'S1' },
        { x: 350, y: 96, label: 'S2' },
      ],
      edges: [
        { a: 0, b: 0, label: '1/0', loop: -Math.PI / 2 },
        { a: 0, b: 1, label: '0/0', labelSide: -1 },
        { a: 1, b: 1, label: '0/0', loop: -Math.PI / 2 },
        { a: 1, b: 2, label: '1/0', bend: -0.2 },
        { a: 2, b: 1, label: '0/1', bend: -0.2, col: 'var(--c-digital)', labelCol: 'var(--c-digital)' },
        { a: 2, b: 0, label: '1/0', bend: -0.36 },
      ],
    });
  }
  /** K-maps of the Moore detector (D1, D0, z), side by side or stacked. */
  function mapsSvg(narrow) {
    const maps = ['D1', 'D0', 'z'].map((id) => {
      const f = syMoore.funcs.find((g) => g.id === id);
      return S.kmap(f.nv, f.names, f.values, f.terms, { title: f.tex + ' = ' + F.richExpr(f), label: 'Karnaugh map of ' + id });
    });
    const sz = maps.map(size);
    if (!narrow) {
      const W = sz.reduce((a, s) => a + s[0] + 14, 0), H = Math.max(...sz.map((s) => s[1]));
      let s = S.open(W, H, 'Karnaugh maps for D1, D0 and z of the Moore detector');
      let x = 0;
      maps.forEach((mp, k) => { s += nest(mp, x, 0); x += sz[k][0] + 14; });
      return s + '</svg>';
    }
    const W = Math.max(...sz.map((s) => s[0])), H = sz.reduce((a, s) => a + s[1] + 6, 0);
    let s = S.open(W, H, 'Karnaugh maps for D1, D0 and z of the Moore detector');
    let y = 0;
    maps.forEach((mp, k) => { s += nest(mp, (W - sz[k][0]) / 2, y); y += sz[k][1] + 6; });
    return s + '</svg>';
  }
  function crossingDiagram() {
    return S.diagram({
      W: 380, H: 300, r: 30, size: 13,
      label: 'State diagram of the crosswalk controller with states Go, Slow, Walk and Clear',
      states: [
        { x: 100, y: 86, label: 'Go', sub: 'G', initial: Math.PI },
        { x: 280, y: 86, label: 'Slow', sub: 'Y' },
        { x: 280, y: 224, label: 'Walk', sub: 'R W', col: 'var(--c-good)' },
        { x: 100, y: 224, label: 'Clear', sub: 'R' },
      ],
      edges: [
        { a: 0, b: 0, label: '~B', loop: -Math.PI / 2 },
        { a: 0, b: 1, label: 'B', labelSide: -1 },
        { a: 1, b: 2, label: '–', labelSide: -1 },
        { a: 2, b: 2, label: '~T', loop: 0 },
        { a: 2, b: 3, label: 'T', labelSide: -1 },
        { a: 3, b: 0, label: '–', labelSide: -1 },
      ],
    });
  }
  function serialAdderSvg() {
    return S.diagram({
      W: 440, H: 172, r: 30, size: 12,
      label: 'State diagram of a serial adder: two states, carry 0 and carry 1',
      states: [
        { x: 120, y: 112, label: 'C0', sub: 'c=0', initial: Math.PI },
        { x: 320, y: 112, label: 'C1', sub: 'c=1' },
      ],
      edges: [
        { a: 0, b: 0, label: '00/0, 01/1, 10/1', loop: -Math.PI / 2 },
        { a: 0, b: 1, label: '11/0', bend: -0.18 },
        { a: 1, b: 0, label: '00/1', bend: -0.18 },
        { a: 1, b: 1, label: '01/0, 10/0, 11/1', loop: -Math.PI / 2 },
      ],
    });
  }

  const B = F.bitAnswers;

  EL.lesson({
    id: 'fsm-design',
    subcategory: 'state-machines',
    title: 'Designing a state machine step by step',
    summary: 'The complete design procedure for synchronous state machines — from a specification in words to a state diagram, a state table, codes for the states, flip-flop input equations from Karnaugh maps and a verified circuit — worked through for an overlapping sequence detector in Moore and Mealy form and for a crosswalk signal controller, with D, JK and T flip-flops.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Follow the design procedure from a word specification to a verified circuit',
      'Draw Moore and Mealy state diagrams for an overlapping sequence detector',
      'Derive flip-flop input equations with D flip-flops, and with JK and T flip-flops using excitation tables',
      'Use unused state codes as don’t-cares and compare the cost of different choices',
      'Design a small controller with several inputs and outputs',
    ],
    references: [
      { book: 'brown', where: 'Chapter 6, sections 6.1 Basic Design Steps, 6.3 Mealy State Model, 6.5 Serial Adder Example and 6.7 Design of a Counter Using the Sequential Circuit Approach' },
      { book: 'mano', where: 'Chapter 4, sections 4-5 Sequential Circuit Design and 4-6 State-Machine Diagrams and Applications' },
      { book: 'hwang', where: 'Chapter 7, sections 7.4 Synthesis of Sequential Circuits and 7.5 Unused State Encodings and the Encoding of States' },
      { book: 'kleitz', where: 'Chapter 12, Counter Circuits and VHDL State Machines (12-11 Implementing State Machines in VHDL)' },
      { book: 'maini', where: 'Chapter 11, Counters and Registers (11.11 Designing Counters with Arbitrary Sequences)' },
    ],
    tags: ['state machine design', 'sequence detector', 'excitation table', 'state assignment', 'JK flip-flop', 'T flip-flop', 'controller'],
    blocks: [
      {
        type: 'text',
        md:
          'Analysis starts from a circuit and ends with a description in words. **Design** goes the other way: someone tells you what a circuit should do, and you have to build it. For combinational logic that means a truth table and a Karnaugh map. A state machine needs a few more steps, because first you must decide **what the circuit has to remember** — that is, which states it needs.\n\n' +
          'The procedure below is the same for a two-state toggle and for a traffic-light controller. We will run through it three times: for a small [[Sequence detector|sequence detector]] as a Moore machine, again as a Mealy machine, and for a controller with two inputs and four outputs.',
      },
      {
        type: 'steps',
        title: 'The design procedure',
        items: [
          { title: 'Understand the specification', md: 'List the inputs and outputs. Decide what the machine must remember, and whether outputs should belong to states (Moore) or to transitions (Mealy).' },
          { title: 'Draw the state diagram', md: 'Start with the reset state. Give every state a meaning in words (“has seen 01”). Check that every state has exactly one outgoing arrow for every input combination.' },
          { title: 'Write the state table', md: 'One row per state. If two states behave identically they can be merged — see [state minimization](#lesson-state-minimisation).' },
          { title: 'Assign codes to the states', md: 'With $N$ states you need at least $\\lceil \\log_2 N \\rceil$ flip-flops. Each state gets a code; unused codes become don’t-cares.' },
          { title: 'Choose the flip-flops and fill in their inputs', md: 'With D flip-flops the input is simply the next-state bit. With JK or T flip-flops use the [[Excitation table|excitation table]].' },
          { title: 'Simplify', md: 'One [[Karnaugh map|Karnaugh map]] for every flip-flop input and every output gives minimal [[Sum of products|sum-of-products]] equations.' },
          { title: 'Draw the circuit and verify it', md: 'Simulate input sequences and compare with the specification. Check what happens if the machine ever lands in an unused code.' },
        ],
      },
      { type: 'text', md: '## Example 1: a 010 detector as a Moore machine' },
      {
        type: 'text',
        md:
          '**Specification.** A serial input x delivers one bit per clock cycle. Output z must be 1 for one clock cycle each time the last three bits were **0, 1, 0** — a short positive spike in a signal that is otherwise steady. Patterns may **overlap**: in 01010 the middle 0 ends the first pattern and starts the second, so z must be 1 twice.\n\n' +
          '**States.** A detector only needs to remember how much of the pattern it has already seen — more exactly, the longest end of the input so far that is also a beginning of 010:\n\n' +
          '* **S0** — nothing useful (reset state; also after 11)\n' +
          '* **S1** — the input ends in 0\n' +
          '* **S2** — the input ends in 01\n' +
          '* **S3** — the input ends in 010: the pattern is complete, so z = 1 in this state.\n\n' +
          'For each state and each input, ask: *what is the longest useful ending now?* From S2 (seen 01) an input 1 gives …011 — no beginning of 010 is left, so back to S0. From S3 (seen 010) an input 1 gives …0101, whose ending 01 is already two thirds of a new pattern: go to S2. That arrow is what makes the detector **overlapping**.',
      },
      {
        type: 'figure',
        svg: mooreDiagram(false),
        svgNarrow: mooreDiagram(true),
        caption: 'Moore state diagram of the overlapping 010 detector. The output belongs to the states: only S3 has z = 1. Arrows are labeled with the input x.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The Moore detector is in **S3** (it has just seen 010) and the next input is **0**. Which state comes next?',
          choices: ['S1', 'S0', 'S3', 'S2'],
          answer: 0,
          explain: 'The input now ends in …0100. Its longest ending that starts the pattern is the single **0**, so the next state is **S1**.',
        },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Overlapping or not?',
        md: 'A specification must say whether the bits of one match may be used again for the next. In a **non-overlapping** detector they may not: after a match the machine starts from scratch, so from S3 an input 1 leads to S0 instead of S2 (an input 0 still leads to S1, because that 0 is a new bit). The two versions differ in this single arrow. For the input 0101010 the overlapping detector gives three pulses, the non-overlapping one only two (it finds bits 1–3 and 5–7).',
      },
      {
        type: 'text',
        md: '**State table and codes.** Four states need two flip-flops $Q_1Q_0$. The simplest assignment is the binary count: S0 = 00, S1 = 01, S2 = 10, S3 = 11. With D flip-flops, $D_1$ and $D_0$ must simply equal the bits of the next state, so the state table directly becomes the truth table of the next-state logic.',
      },
      {
        type: 'table',
        caption: 'State table of the Moore 010 detector with binary codes. The next-state code Q₁⁺Q₀⁺ is also what D₁D₀ must be.',
        head: ['Present state', 'Q₁Q₀', 'next, x = 0', 'next, x = 1', 'z'],
        rows: [
          ['S0', '00', 'S1 = 01', 'S0 = 00', '0'],
          ['S1', '01', 'S1 = 01', 'S2 = 10', '0'],
          ['S2', '10', 'S3 = 11', 'S0 = 00', '0'],
          ['S3', '11', 'S1 = 01', 'S2 = 10', '**1**'],
        ],
      },
      {
        type: 'figure',
        svg: mapsSvg(false),
        svgNarrow: mapsSvg(true),
        caption: 'Karnaugh maps for the two flip-flop inputs (variables Q₁, Q₀, x) and the Moore output (variables Q₁, Q₀ only). The small numbers are the minterm numbers.',
      },
      {
        type: 'formula',
        tex: R`D_1 = Q_0x + Q_1\overline{Q_0}\,\overline{x} \qquad D_0 = \overline{x} \qquad z = Q_1Q_0`,
        caption: 'Equations of the Moore 010 detector with binary codes and D flip-flops',
        where: [['D_1, D_0', 'flip-flop inputs = next-state bits'], ['Q_1, Q_0', 'present-state bits'], ['x', 'serial input'], ['z', 'output, 1 in S3 only']],
      },
      {
        type: 'text',
        md: 'Look at $D_0 = \\overline{x}$: the low bit of the next state is 1 for S1 and S3, and those are exactly the states the machine enters after a 0. Some simplifications like that fall out of a lucky code choice; others need a different code — the subject of state assignment.\n\nThe synthesis bench below does all of these steps for you. Step through the tabs, then switch the flip-flop type and see how the equations change.',
      },
      {
        type: 'sim',
        id: 'fsm-synthesis',
        params: { preset: 'spike-moore', ff: 'D', assign: 'binary', step: '3' },
        caption: 'From state table to circuit. The tabs follow the design procedure; the circuit underneath is built from the equations and can be run with the input buttons and the clock. Try JK and T flip-flops and compare the cost at step 4.',
      },
      { type: 'text', md: '## Example 2: the same detector as a Mealy machine' },
      {
        type: 'text',
        md:
          'A Mealy machine can put the output on the **arrow** that completes the pattern instead of in a state of its own. The state “seen 010” is then unnecessary: from S2 (seen 01), input 0 gives z = 1 and leads to S1, because the final 0 can start the next pattern. Three states remain, and the 1 on z appears in the **same** cycle as the last 0 instead of one cycle later.',
      },
      {
        type: 'figure',
        svg: mealyDiagram(),
        caption: 'Mealy state diagram of the 010 detector: three states, labels x / z. Only the arrow from S2 with x = 0 carries z = 1.',
      },
      {
        type: 'text',
        md:
          'With S0 = 00, S1 = 01, S2 = 10 the code 11 is never used. Its four rows (two inputs) in the transition table are **don’t-cares**: the machine never visits 11 in normal operation, so we may choose whatever simplifies the logic. The results are pleasantly small:',
      },
      {
        type: 'formula',
        tex: R`D_1 = Q_0x \qquad D_0 = \overline{x} \qquad z = Q_1\overline{x}`,
        caption: 'Mealy 010 detector, binary codes, D flip-flops (code 11 used as don’t-care)',
        where: [['Q_1\\overline{x}', 'in S2 with input 0: the pattern is complete in this very cycle']],
      },
      {
        type: 'sim',
        id: 'moore-mealy-detector',
        params: { pattern: '0110' },
        caption: 'The Moore and Mealy detectors side by side. Pick a pattern and count the states each version needs: for a pattern of n bits the Moore detector has n + 1 states and the Mealy detector n. Type your own bit string to test overlapping matches.',
      },
      { type: 'text', md: '## JK and T flip-flops: the excitation table' },
      {
        type: 'text',
        md:
          'A D flip-flop is easy to design with because its input **is** the next state. A JK or T flip-flop has to be **told** how to get there. The [[Characteristic table|characteristic table]] answers “what does the flip-flop do with these inputs?”. For design we need the opposite question: “which inputs make it go from Q to Q⁺?” The answer is the **excitation table**.',
      },
      {
        type: 'table',
        caption: 'Excitation tables: inputs needed for each change Q → Q⁺ (X = don’t care)',
        head: ['Q → Q⁺', 'D', 'J', 'K', 'T'],
        rows: [
          ['0 → 0', '0', '0', 'X', '0'],
          ['0 → 1', '1', '1', 'X', '1'],
          ['1 → 0', '0', 'X', '1', '1'],
          ['1 → 1', '1', 'X', '0', '0'],
        ],
      },
      {
        type: 'text',
        md: 'Read the JK row 0 → 1: J must be 1 to set the flip-flop, but K may be anything — with K = 0 the flip-flop **sets**, with K = 1 it **toggles**, and both give 1. Each JK input has an X in half of the rows, so the Karnaugh maps get many don’t-cares. That often makes the JK equations simpler, at the price of two functions per flip-flop instead of one.',
      },
      {
        type: 'example',
        title: 'The Mealy 010 detector with JK flip-flops',
        problem: 'Use the codes S0 = 00, S1 = 01, S2 = 10 (11 unused) and design the Mealy detector with JK flip-flops.',
        steps: [
          'Flip-flop 1 ($Q_1$) is 1 only in S2. From S2 the machine always leaves to S1 or S0, so $Q_1$ goes 1 → 0 in every row: $K_1 = 1$ (or X), never 0.',
          R`From the states with $Q_1 = 0$ (S0, S1), $Q_1$ must become 1 only for S1 → S2, which happens with $x = 1$: $J_1 = Q_0x$.`,
          R`Flip-flop 0: from S0 and S2 ($Q_0 = 0$) it must become 1 when $x = 0$ (next state S1): $J_0 = \overline{x}$.`,
          R`From S1 ($Q_0 = 1$) it must stay 1 with $x = 0$ and clear with $x = 1$: $K_0 = x$.`,
          R`The output does not depend on the flip-flop type: $z = Q_1\overline{x}$.`,
        ],
        answer: R`$J_1 = Q_0x,\; K_1 = 1,\; J_0 = \overline{x},\; K_0 = x,\; z = Q_1\overline{x}$ — the same two AND gates as with D flip-flops, and no OR gate.`,
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'For a JK flip-flop that must go from 0 to 1, J must be 1 and K does not matter.',
          answer: true,
          explain: 'With J = 1, K = 0 the flip-flop sets; with J = K = 1 it toggles from 0 to 1. Both work, so K is a don’t-care.',
        },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Which flip-flop is cheapest?',
        md: 'For the Moore 010 detector the synthesis bench counts 8 literals with D flip-flops, 10 with JK and 15 with T. For the Mealy version: 5, 6 and 9. T flip-flops suit machines that mostly count; D flip-flops are the default for everything else, and they are the only kind inside an FPGA, where the synthesis tool does all of this work.',
      },
      { type: 'text', md: '## Example 3: a crosswalk controller' },
      {
        type: 'text',
        md:
          '**Specification.** At a mid-block crosswalk, the traffic signal for the cars normally shows green (output **G**). A pedestrian presses a button (input **B**). At the next clock edge the signal changes to yellow (**Y**) for one clock period, then to red (**R**), and the WALK signal (**W**) comes on. A separate timer runs while W is on and sets its output **T** = 1 when the walking time is over. Then W goes off while R stays on for one more period so the crosswalk can clear, and the cars get green again. (The clock is slow here — a period of a few seconds — so that one period is a sensible yellow time.)\n\n' +
          '**States.** Four situations, each with its own outputs — a natural Moore machine: **Go** (G), **Slow** (Y), **Walk** (R and W) and **Clear** (R). Slow and Clear last exactly one clock period whatever the inputs are; Go waits for B, Walk waits for T.',
      },
      {
        type: 'figure',
        svg: crossingDiagram(),
        caption: 'Crosswalk controller. Outputs are written in the states; B̄ means B = 0, and “–” marks a transition taken whatever the inputs are.',
      },
      {
        type: 'example',
        title: 'Designing the crosswalk controller',
        problem: 'Choose codes for the four states, derive the D flip-flop equations and the output equations.',
        steps: [
          'The machine runs around a ring Go → Slow → Walk → Clear → Go. Give the ring a **Gray code**, so only one bit changes on each step: Go = 00, Slow = 01, Walk = 11, Clear = 10.',
          R`$D_1$ (the next $Q_1$) is 1 when the next state is Walk or Clear. That happens from Slow, and from Walk whatever T is. Both have $Q_0 = 1$, and no other state has: $D_1 = Q_0$.`,
          R`$D_0$ is 1 when the next state is Slow or Walk: from Go with $B = 1$ ($\overline{Q_1}\,\overline{Q_0}B$), from Slow ($\overline{Q_1}Q_0$) and from Walk with $T = 0$ ($Q_1Q_0\overline{T}$). A Karnaugh map in four variables merges them into $D_0 = \overline{Q_1}B + \overline{Q_1}Q_0 + Q_0\overline{T}$.`,
          R`Outputs, one per state or pair of states: $G = \overline{Q_1}\,\overline{Q_0}$, $Y = \overline{Q_1}Q_0$, $R = Q_1$ (Walk and Clear), $W = Q_1Q_0$.`,
          'Check one path: in Walk (11) with T = 1, $D_1 = Q_0 = 1$ and $D_0 = 0 + 0 + 1 \\cdot 0 = 0$, so the next state is 10 = Clear ✓.',
        ],
        answer: R`$D_1 = Q_0,\; D_0 = \overline{Q_1}B + \overline{Q_1}Q_0 + Q_0\overline{T}$; outputs $G = \overline{Q_1}\,\overline{Q_0},\; Y = \overline{Q_1}Q_0,\; R = Q_1,\; W = Q_1Q_0$.`,
      },
      {
        type: 'text',
        md: 'With the plain binary code (Go = 00, Slow = 01, Walk = 10, Clear = 11) the same controller needs $D_1 = \\overline{Q_1}Q_0 + Q_1\\overline{Q_0}$ and $D_0 = \\overline{Q_1}\\,\\overline{Q_0}B + Q_1\\overline{Q_0}T$: 17 literals instead of 14. The choice of codes changes the cost; [state assignment](#lesson-state-minimisation) looks at this systematically. Try both codes — and JK flip-flops — on the bench:',
      },
      {
        type: 'sim',
        id: 'fsm-synthesis',
        params: { preset: 'crossing', ff: 'D', assign: 'gray', step: '4' },
        caption: 'The crosswalk controller on the synthesis bench. Compare binary and Gray codes and D, JK and T flip-flops in the cost table, then run the circuit: press B, clock, and set T to finish the walk phase.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The crosswalk controller (Gray codes) is in **Go**, $Q_1Q_0 = 00$, with B = 1 and T = 0. What do the equations give for $D_1D_0$?',
          choices: ['01 — the next state is Slow', '00 — it stays in Go', '11 — the next state is Walk', '10 — the next state is Clear'],
          answer: 0,
          explain: '$D_1 = Q_0 = 0$. In $D_0 = \\overline{Q_1}B + \\overline{Q_1}Q_0 + Q_0\\overline{T}$ the first term is $1 \\cdot 1 = 1$, so $D_0 = 1$. The next code is **01**, Slow — the cars get yellow at the next clock edge, as the state diagram says.',
        },
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Unused codes and reset',
        md: 'Don’t-cares assume the machine never reaches an unused code. Noise or a power-up can still put it there. Check where the equations send each unused code: if it leads back into the normal states within a few clock cycles, the machine is **self-starting**; if it can circle among unused codes forever, it is locked out. Real designs add a reset input that forces the reset state, and safety-critical controllers send every unused code explicitly to a safe state.\n\nTry it on the Mealy detector of Example 2, where code 11 is unused. Its equations $D_1 = Q_0x$ and $D_0 = \\overline{x}$ send 11 to 01 (S1) when x = 0 and to 10 (S2) when x = 1, so the machine is back among its normal states after one clock edge: it is self-starting. But while it sits in 11 with x = 0, the output $z = Q_1\\overline{x}$ is 1 — one false detection. Whether that matters depends on what z drives.',
      },
      {
        type: 'reveal',
        title: 'A Mealy machine you already know: the serial adder',
        md:
          'To add two long binary numbers with very little hardware, feed them in **one bit pair per clock cycle**, least significant bit first, and produce one sum bit per cycle. The only thing to remember from one column to the next is the [[Carry|carry]] — so a [[Serial adder|serial adder]] is a state machine with just two states, *carry 0* and *carry 1*.\n\n' +
          'The sum bit $s = a \\oplus b \\oplus c$ depends on the inputs a, b **and** on the state c, so it is a Mealy output. The next state is the carry out of the column: 1 when at least two of a, b, c are 1. One full adder plus one D flip-flop is the whole circuit, whatever the word length. Each arrow below reads ab / s.',
      },
      {
        type: 'figure',
        svg: serialAdderSvg(),
        caption: 'The serial adder as a two-state Mealy machine. The state is the carry; labels show the input bits ab and the sum bit s.',
      },
      {
        type: 'keypoints',
        items: [
          'Design procedure: specification → state diagram → state table → codes → flip-flop input table → Karnaugh maps → circuit → verification.',
          'Give every state a meaning in words. For a sequence detector the state is the longest ending of the input that is also a beginning of the pattern — that also makes it overlapping.',
          'A Moore detector for an n-bit pattern needs n + 1 states; the Mealy version needs n and answers one cycle earlier.',
          R`With D flip-flops, $D_i$ = next-state bit $Q_i^{+}$. With JK or T, use the **excitation table**; JK inputs get many don’t-cares.`,
          'Unused state codes are don’t-cares, but check where they lead (self-starting) and provide a reset. The choice of codes changes the cost of the logic.',
        ],
      },
    ],
    quiz: [
      {
        type: 'order',
        q: 'Put the steps of designing a synchronous state machine in order.',
        items: [
          'Draw the state diagram from the specification',
          'Write the state table',
          'Assign a binary code to each state',
          'Derive the flip-flop input equations with Karnaugh maps',
          'Draw the circuit and simulate it',
        ],
        explain: 'Behavior first (diagram and table), then codes, then logic, then verification.',
      },
      {
        type: 'numeric',
        q: 'How many states does a **Moore** machine need to detect the overlapping pattern 1101 (output 1 for one cycle after the pattern)?',
        answer: 5,
        tolerance: 0,
        calc: { expr: '4+1', label: 'One state per bit of the pattern, plus the reset state' },
        explain: 'One state for each amount of the pattern seen: nothing, 1, 11, 110, 1101 → **5** states. The Mealy version needs 4, because “1101 complete” becomes an output on an arrow.',
      },
      {
        type: 'numeric',
        q: 'The overlapping Moore 010 detector receives x = 0, 1, 0, 1, 0, 1, 0 from its reset state. How many times does z become 1?',
        answer: 3,
        tolerance: 0,
        explain: '0101010 contains 010 starting at bit positions 1, 3 and 5; with overlapping allowed each counts, so z is 1 **three** times.',
      },
      {
        type: 'tf',
        q: 'With D flip-flops, the flip-flop input equations are the same as the next-state equations.',
        answer: true,
        explain: 'For a D flip-flop $Q^{+} = D$, so $D_i$ is simply the next-state bit $Q_i^{+}$.',
      },
      {
        type: 'match',
        q: 'Match each change of a JK flip-flop with the inputs it needs (X = don’t care).',
        pairs: [
          ['0 → 0', 'J = 0, K = X'],
          ['0 → 1', 'J = 1, K = X'],
          ['1 → 0', 'J = X, K = 1'],
          ['1 → 1', 'J = X, K = 0'],
        ],
        explain: 'From 0 only J matters (set or not); from 1 only K matters (reset or not).',
      },
      {
        type: 'mcq',
        q: 'Why may the next-state entries for unused state codes be treated as don’t-cares?',
        choices: [
          'Because the machine never reaches those codes in normal operation',
          'Because flip-flops cannot store unused codes',
          'Because the outputs are always 0 in unused states',
          'Because the clock is stopped in unused states',
        ],
        answer: 0,
        explain: 'If the machine is reset properly it only visits the assigned codes, so the logic may do anything for the others. It is still wise to check where an unused code leads.',
      },
      {
        type: 'text',
        q: R`The Mealy 010 detector has $D_1 = Q_0x$, $D_0 = \overline{x}$ and $z = Q_1\overline{x}$, and starts in $Q_1Q_0 = 00$. The input during five clock cycles is x = 0, 1, 0, 1, 0. Write z during the five cycles as a bit string.`,
        answer: B('00101'),
        explain: 'States 00 → 01 → 10 → 01 → 10 → 01. z = Q₁x̄ is 1 in cycles 3 and 5 (state 10 with x = 0): **00101**.',
      },
      {
        type: 'multi',
        q: 'Which checks belong to verifying a state machine design? Select all that apply.',
        choices: [
          'Every state has exactly one next state for every input combination',
          'The circuit’s next states and outputs agree with the state table',
          'Unused codes lead back into the normal states, or a reset covers them',
          'The number of states is a power of two',
        ],
        answer: [0, 1, 2],
        explain: 'Any number of states is fine; unused codes are simply don’t-cares that need checking.',
      },
      {
        type: 'mcq',
        q: 'In the crosswalk controller with Gray codes, why does $D_1 = Q_0$ come out so simple?',
        choices: [
          'The two states whose next state has Q₁ = 1 (Slow and Walk) are exactly the states with Q₀ = 1',
          'Because D flip-flops are used',
          'Because Q₁ never changes',
          'Because the outputs are Moore outputs',
        ],
        answer: 0,
        explain: 'Slow (01) always goes to Walk (11) and Walk (11) goes to Walk or Clear (10): Q₁⁺ = 1 exactly when Q₀ = 1. A good code makes such patterns appear.',
      },
      { type: 'gen', exercise: 'fsm-d-equation' },
    ],
  });
})();
