/* Guided labs on the logic circuit builder: build a full adder, build a 2-bit synchronous counter.
 * Every check reads the builder's state(): truth (combinational truth table per LED label),
 * trace (LED values after each of 8 clock edges from reset), inputs/outputs, types, edges, running,
 * drivers (what each LED is wired to) and clocked (flip-flops wired to a clock).
 * Every "Do it for me" loads a finished circuit for that step, in the same layout as the presets.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const B = EL.builder;

  const sw = (id, x, y, label) => ({ id, type: 'SWITCH', x, y, label: label || id, value: 0 });
  const led = (id, x, y, label) => ({ id, type: 'LED', x, y, label: label || id });
  const part = (id, type, x, y, extra) => Object.assign({ id, type, x, y }, extra || {});
  const W = (from, to) => ({ from, to });
  const circuit = (name, parts, wires) => ({ v: 1, name, parts, wires: wires || [] });
  const has = (list, ...names) => Array.isArray(list) && names.every((n) => list.includes(n));

  /* ================================================================ full adder lab */
  const HA_PARTS = [sw('A', 4, 4), sw('B', 4, 11), part('x1', 'XOR', 16, 4), part('a1', 'AND', 16, 11)];
  const HA_WIRES = [W('A.out', 'x1.in0'), W('B.out', 'x1.in1'), W('B.out', 'a1.in0'), W('A.out', 'a1.in1')];
  const FA = {
    inputs: circuit('Half adder: inputs', [sw('A', 4, 4), sw('B', 4, 11)]),
    gates: circuit('Half adder: gates', HA_PARTS.slice()),
    leds: circuit('Half adder: outputs', HA_PARTS.concat([led('S', 30, 5), led('C', 30, 12)])),
    half: circuit('Half adder', HA_PARTS.concat([led('S', 30, 5), led('C', 30, 12)]), HA_WIRES.concat([W('x1.out', 'S.in'), W('a1.out', 'C.in')])),
    cin: circuit('Half adder + carry in', HA_PARTS.concat([led('S', 30, 5), led('C', 30, 12), sw('Cin', 4, 24)]), HA_WIRES.concat([W('x1.out', 'S.in'), W('a1.out', 'C.in')])),
    sum: circuit('Full adder: sum', HA_PARTS.concat([sw('Cin', 4, 24), part('x2', 'XOR', 32, 5), led('S', 60, 6), led('C', 60, 12)]),
      HA_WIRES.concat([W('x1.out', 'x2.in0'), W('Cin.out', 'x2.in1'), W('x2.out', 'S.in'), W('a1.out', 'C.in')])),
  };
  const fullAdder = () => {
    const p = B.getPreset('full-adder');
    return p ? p.circuit : null;
  };

  EL.lab({
    id: 'build-full-adder-lab',
    subcategory: 'combinational',
    lesson: 'adders',
    title: 'Build an adder from gates',
    level: 'beginner',
    minutes: 30,
    intro:
      'In this lab you start from an empty grid and build a working adder yourself in the logic circuit builder: first a half adder from one XOR and one AND gate, then a full adder that also takes a carry in. The builder fills in the truth table for you as you wire, so you can see at once whether your circuit adds correctly.',
    objectives: [
      'Place switches, gates and LEDs and wire them together',
      'Build a half adder and check it against the truth table of 1-bit addition',
      'Extend it to a full adder with a carry input',
      'Read the minimal sum of products of the carry and recognize the majority function',
    ],
    equipment: ['Logic circuit builder (empty grid)', 'Pencil and paper for the truth tables'],
    sim: { id: 'logic-builder', params: { preset: 'empty' } },
    steps: [
      {
        title: 'Two input switches',
        md: 'The grid is empty. Add **two toggle switches** from the palette (drag them onto the grid, or click/tap *Switch* and the part appears in the view). The builder names them **A** and **B** for you — keep those names, the checks below use them.',
        check: (s) => has(s.inputOrder, 'A', 'B'),
        apply: { circuit: FA.inputs },
        hint: 'If a switch got another name, select it and type the name in the *Signal name* box under the drawing.',
      },
      {
        title: 'An XOR gate and an AND gate',
        md: 'One-bit addition has two outputs: the **sum** bit is 1 when exactly one input is 1 — that is XOR — and the **carry** bit is 1 when both are 1 — that is AND. Add **one XOR gate and one AND gate**, to the right of the switches.',
        check: (s) => !!s.types && s.types.XOR >= 1 && s.types.AND >= 1,
        apply: { circuit: FA.gates },
      },
      {
        title: 'Two LEDs called S and C',
        md: 'Add **two LEDs** at the right. Select each one and rename it in the *Signal name* box under the drawing: the sum LED **S** and the carry LED **C**. LED names become the column names of the truth table.',
        check: (s) => has(s.outputOrder, 'S', 'C'),
        apply: { circuit: FA.leds },
        hint: 'Click an LED to select it; its settings appear under the drawing. Type the new name and press Enter.',
      },
      {
        title: 'Wire the half adder',
        md: 'Now draw six wires: drag from an **output pin** (on the right of a part) to an **input pin** (on the left), or click one pin and then the other. Each switch feeds **both** gates; the XOR drives S and the AND drives C.\n\nWatch the *Truth table* panel fill in as the circuit takes shape. The step is done when it shows S = 0110 and C = 0001 down the four rows.',
        check: (s) => !!s.truth && s.truth.S === '0110' && s.truth.C === '0001',
        apply: { circuit: FA.half },
        hint: 'A dashed wire or an LED with an unknown value means an input pin is still unconnected. Selecting a gate lists where each of its inputs comes from.',
      },
      {
        title: 'Add 1 + 1',
        md: 'Click the switches (or click the last row of the truth table) so that **A = 1 and B = 1**. One plus one is two, which in binary is **10**.',
        check: (s) => !!s.inputs && s.inputs.A === 1 && s.inputs.B === 1,
        apply: { inputs: { A: 1, B: 1 } },
      },
      {
        title: 'Read the two output bits',
        md: 'Read the two LEDs for A = B = 1.',
        record: [
          { key: 'c11', label: 'Carry C for A = B = 1', expect: 1, tolerance: 0 },
          { key: 's11', label: 'Sum S for A = B = 1', expect: 0, tolerance: 0 },
        ],
      },
      {
        title: 'What is missing?',
        md: 'To add two numbers of several bits you add column by column, and every column after the first also has to add the carry coming from the column to its right.',
        question: {
          type: 'mcq',
          q: 'Why can a half adder not be used for bit 1 of a 4-bit adder?',
          choices: ['It has no input for the carry from bit 0', 'Its sum output is wrong when both inputs are 1', 'XOR gates are too slow for that', 'It cannot produce a carry'],
          answer: 0,
          explain: 'The half adder adds only two bits. Bit 1 must add $A_{1}$, $B_{1}$ **and** the carry from bit 0 — three bits — so it needs a full adder.',
        },
      },
      {
        title: 'A third switch for the carry in',
        md: 'Add a **third switch** below the others and rename it **Cin** (carry in). The truth table now has eight rows, with A as the most significant input column and Cin as the least.',
        check: (s) => has(s.inputOrder, 'A', 'B', 'Cin'),
        apply: { circuit: FA.cin },
      },
      {
        title: 'The sum of three bits',
        md: 'The sum bit of three inputs is 1 when an **odd** number of them is 1: $S = A \\oplus B \\oplus C_{in}$. Add a **second XOR gate** fed by the first XOR and by Cin, and move the wire of LED S so that the new XOR drives it. You may need to move the LEDs further right — drag them.\n\nThe step is done when the S column reads 01101001.',
        check: (s) => !!s.truth && s.truth.S === '01101001',
        apply: { circuit: FA.sum },
        hint: 'To move a wire end, drag it off the input pin it is plugged into and drop it on another one. An input takes only one wire, so plugging in a new wire replaces the old one.',
      },
      {
        title: 'The carry out',
        md: 'There is a carry out when A and B are both 1, **or** when exactly one of them is 1 and Cin is 1: $C_{out} = AB + C_{in}(A \\oplus B)$. Add a second **AND** gate (inputs: the first XOR and Cin) and an **OR** gate that combines the two ANDs. Drive LED C from the OR gate and rename it **Cout**.\n\nThe step is done when the table shows S = 01101001 and Cout = 00010111.',
        check: (s) => !!s.truth && s.truth.S === '01101001' && s.truth.Cout === '00010111',
        apply: { circuit: fullAdder() },
        hint: 'Rename the LED in its *Signal name* box. If a column reads X, an input pin somewhere is not connected yet.',
      },
      {
        title: 'Add 1 + 1 + 1',
        md: 'Set **A = B = Cin = 1** — the largest sum a full adder ever sees.',
        check: (s) => !!s.inputs && s.inputs.A === 1 && s.inputs.B === 1 && s.inputs.Cin === 1 && !!s.outputs && s.outputs.Cout != null,
        apply: { inputs: { A: 1, B: 1, Cin: 1 } },
      },
      {
        title: 'Read the result',
        md: 'Three ones add up to three, binary **11**. Read the LEDs.',
        record: [
          { key: 'cout111', label: 'Cout for A = B = Cin = 1', expect: 1, tolerance: 0 },
          { key: 's111', label: 'S for A = B = Cin = 1', expect: 1, tolerance: 0 },
        ],
      },
      {
        title: 'The carry is a majority vote',
        md: 'Under the truth table the builder lists the **minimal sum of products** of every output, found from the table alone — it does not look at how you wired the gates.',
        question: {
          type: 'mcq',
          q: 'The builder shows the minimal SOP of Cout as $BC_{in} + AC_{in} + AB$. In words, Cout is 1 when …',
          choices: ['at least two of the three inputs are 1', 'an odd number of inputs are 1', 'all three inputs are 1', 'Cin is 1'],
          answer: 0,
          explain: 'Each product term covers one pair of inputs, so any two 1s make a carry: the carry out is the **majority** function of A, B and Cin. (The odd-number rule belongs to S.) Your circuit computes the same function in a different form, reusing the XOR of the sum.',
        },
      },
    ],
    conclusion:
      'You built a half adder from an XOR and an AND gate and checked it against the table of 1-bit addition, then turned it into a full adder: $S = A \\oplus B \\oplus C_{in}$ and $C_{out} = AB + C_{in}(A \\oplus B)$. Chain four full adders, each carry out feeding the next carry in, and you have a 4-bit ripple-carry adder. Open the builder from the Simulators page to try that, or compare your circuit with the *Full adder* preset.',
  });

  /* ================================================================ counter lab */
  const clk = () => part('clk', 'CLOCK', 4, 14, { label: 'CLK', period: 24 });
  const ffs = () => [part('f0', 'DFF', 18, 4, { label: 'FF0' }), part('f1', 'DFF', 48, 14, { label: 'FF1' })];
  const leds = () => [led('Q1', 64, 15), led('Q0', 64, 4)];
  const base = [W('clk.out', 'f0.CLK'), W('clk.out', 'f1.CLK'), W('f0.Q', 'Q0.in'), W('f1.Q', 'Q1.in')];
  const K = {
    clock: circuit('Counter: clock', [clk()]),
    ffs: circuit('Counter: flip-flops', [clk()].concat(ffs())),
    leds: circuit('Counter: clock and outputs', [clk()].concat(ffs(), leds()), base),
    bit0: circuit('Counter: bit 0', [clk()].concat(ffs(), leds()), base.concat([W('f0.nQ', 'f0.D')])),
    full: circuit('2-bit counter', [clk()].concat(ffs(), leds(), [part('x1', 'XOR', 34, 15)]),
      base.concat([W('f0.nQ', 'f0.D'), W('f0.Q', 'x1.in0'), W('f1.Q', 'x1.in1'), W('x1.out', 'f1.D')])),
  };
  K.tc = circuit('2-bit counter with terminal count',
    K.full.parts.concat([part('tc', 'AND', 64, 22), led('TC', 76, 23)]),
    K.full.wires.concat([W('f1.Q', 'tc.in0'), W('f0.Q', 'tc.in1'), W('tc.out', 'TC.in')]));

  EL.lab({
    id: 'build-counter-lab',
    subcategory: 'sequential',
    lesson: 'counters',
    title: 'Build a 2-bit synchronous counter',
    level: 'intermediate',
    minutes: 30,
    intro:
      'A counter is a register that steps through a fixed sequence on every clock edge. In this lab you build the smallest useful one — a 2-bit synchronous counter from two D flip-flops and one XOR gate — in the logic circuit builder, then watch it count on the timing view, single-step it, and add a terminal-count output.',
    objectives: [
      'Clock two D flip-flops from one clock and display their outputs',
      'Make a flip-flop toggle by feeding its $\\overline{Q}$ back to D',
      'Derive the next-state logic of bit 1: $D_{1} = Q_{1} \\oplus Q_{0}$',
      'Single-step the counter from reset and read the count after each edge',
      'Decode the last state of the count with an AND gate',
    ],
    equipment: ['Logic circuit builder (empty grid)', 'Timing view of the builder'],
    sim: { id: 'logic-builder', params: { preset: 'empty' } },
    steps: [
      {
        title: 'A clock',
        md: 'Drag a **Clock** from the palette onto the empty grid. It is a square-wave source (1 Hz at first); its output is what the flip-flops will count.',
        check: (s) => !!s.clocks && Object.keys(s.clocks).length >= 1,
        apply: { circuit: K.clock },
      },
      {
        title: 'Two D flip-flops',
        md: 'Add **two D flip-flops** (*D FF* in the palette), one for each bit of the count. A D flip-flop copies its D input to Q at the **rising** edge of its clock input (the pin marked with a triangle) and holds it until the next rising edge.',
        check: (s) => !!s.types && s.types.DFF >= 2,
        apply: { circuit: K.ffs },
      },
      {
        title: 'One clock for both, and two LEDs',
        md: 'Wire the clock to the **CLK** input of **both** flip-flops — that shared clock is what makes the counter *synchronous*. Then add two LEDs named **Q0** and **Q1** and connect each to the **Q** output of its own flip-flop.\n\nThe D inputs are still open, so after the first clock edge the flip-flops hold an unknown value and the wires from Q turn dashed. That is expected; the next steps give each D input its signal.',
        // The wiring is checked, not the LED values: with D still open a flip-flop stores "unknown" at the first clock edge.
        check: (s) => {
          const d = s.drivers || {}, isQ = (x) => !!x && x.type === 'DFF' && x.pin === 'Q';
          return has(s.outputOrder, 'Q0', 'Q1') && isQ(d.Q0) && isQ(d.Q1) && d.Q0.id !== d.Q1.id && s.clocked >= 2;
        },
        apply: { circuit: K.leds },
        hint: 'One output may feed many inputs: drag a second wire from the same clock pin. Rename an LED by selecting it and typing in the *Signal name* box under the drawing.',
      },
      {
        title: 'Bit 0 toggles on every edge',
        md: 'Bit 0 of a binary count changes on **every** step. A D flip-flop toggles if its D input is its own inverted output, so wire **$\\overline{Q}$ of flip-flop 0 back to its D input**.\n\nThe builder works out what your circuit does on the next eight clock edges after a reset. The step is done when Q0 gives 1, 0, 1, 0, … (trace 10101010).',
        check: (s) => !!s.trace && s.trace.Q0 === '10101010',
        apply: { circuit: K.bit0 },
        hint: 'Make sure the wire goes from the $\\overline{Q}$ pin (lower right) to D (upper left), not from Q.',
      },
      {
        title: 'Look at the timing view',
        md: 'Open the **Timing** tab of the analysis panel. It works like a logic analyzer: CLK at the top, the LEDs below, with a dashed line at every rising clock edge.',
        question: {
          type: 'mcq',
          q: 'How does the frequency of Q0 compare with the clock frequency?',
          choices: ['Half the clock frequency', 'The same as the clock', 'Twice the clock frequency', 'A quarter of the clock frequency'],
          answer: 0,
          explain: 'Q0 changes once per rising edge, so one full period of Q0 (a rise and a fall) takes two clock periods: a toggle flip-flop **divides the frequency by 2**.',
        },
      },
      {
        title: 'Bit 1: toggle when bit 0 is 1',
        md: 'Bit 1 must change exactly when bit 0 is 1 (01 → 10 and 11 → 00) and keep its value otherwise. "Change when the other bit is 1" is an XOR: $D_{1} = Q_{1} \\oplus Q_{0}$.\n\nAdd an **XOR** gate with inputs Q0 and Q1, and drive **D of flip-flop 1** with it. The step is done when the trace of Q1 is 01100110 and Q0 is still 10101010.',
        check: (s) => !!s.trace && s.trace.Q1 === '01100110' && s.trace.Q0 === '10101010',
        apply: { circuit: K.full },
        hint: 'Q1 feeds back into its own XOR. That is fine: the flip-flop breaks the loop, so the circuit is stable between clock edges.',
      },
      {
        title: 'Pause the clock',
        md: 'Press **Pause** (the ❚❚ button in the toolbar) so the counter stops at its current value. While paused, the *Single step* button gives exactly one clock pulse.',
        check: (s) => s.running === false,
        apply: { running: false },
      },
      {
        title: 'Reset and give three clock pulses',
        md: 'Press **Reset** (every flip-flop goes to 0, so the count is 00), then press **Single step** three times. Watch the LEDs after each pulse.',
        check: (s) => s.edges === 3 && !!s.outputs && s.outputs.Q1 === 1 && s.outputs.Q0 === 1,
        apply: { reset: true, step: 3 },
        hint: 'If you overshoot, press Reset and start again: the check wants exactly three edges after the reset.',
      },
      {
        title: 'Read the count',
        md: 'After three pulses the counter should show binary 11.',
        record: [
          { key: 'q1', label: 'Q1 after 3 pulses', expect: 1, tolerance: 0 },
          { key: 'q0', label: 'Q0 after 3 pulses', expect: 1, tolerance: 0 },
          { key: 'modulus', label: 'Number of different states before the count repeats', expect: 4, tolerance: 0 },
        ],
      },
      {
        title: 'One more pulse',
        md: 'Think before you press *Single step* a fourth time.',
        question: {
          type: 'mcq',
          q: 'The counter shows Q1 Q0 = 11. What does it show after the next rising edge?',
          choices: ['00', '10', '11', '01'],
          answer: 0,
          explain: 'Q0 toggles (1 → 0) and, because Q0 was 1, Q1 toggles too (1 → 0): 3 + 1 = 4 wraps around to 0 in two bits. The counter counts **modulo 4**.',
        },
      },
      {
        title: 'Detect the last count',
        md: 'Many counters have a **terminal count** output that is 1 in the last state (here 11), for example to clock the next counter stage. Add an **AND** gate with inputs Q1 and Q0 and an LED named **TC** on its output.\n\nThe step is done when TC is 1 after every fourth edge: trace 00100010.',
        check: (s) => !!s.trace && s.trace.TC === '00100010' && s.trace.Q0 === '10101010',
        apply: { circuit: K.tc },
      },
      {
        title: 'Synchronous or not?',
        md: 'Press **Run** again and watch all three LEDs for a while, or compare with the *4-bit ripple counter* preset, where each flip-flop is clocked by the one before it.',
        question: {
          type: 'mcq',
          q: 'What makes your counter *synchronous*?',
          choices: ['Both flip-flops are clocked by the same clock edge', 'It uses D flip-flops rather than T flip-flops', 'It has an XOR gate', 'It counts up rather than down'],
          answer: 0,
          explain: 'In a synchronous counter every flip-flop sees the same clock edge, so all bits change together, one flip-flop delay after the edge. In a ripple counter each stage waits for the one before, so the delays add up and wrong counts appear briefly.',
        },
      },
    ],
    conclusion:
      'Your counter has two flip-flops on one clock and next-state logic $D_{0} = \\overline{Q_{0}}$, $D_{1} = Q_{1} \\oplus Q_{0}$; it steps 00 → 01 → 10 → 11 → 00, and AND(Q1, Q0) flags the last state. The same pattern grows to any width: bit $k$ toggles when all lower bits are 1, so $D_{k} = Q_{k} \\oplus (Q_{k-1} \\cdots Q_{0})$.',
  });
})();
