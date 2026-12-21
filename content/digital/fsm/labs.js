/* Guided labs: Moore and Mealy sequence detectors, the design procedure on the synthesis bench, and an ASMD chart that runs. */
(function () {
  'use strict';
  const EL = window.EL;

  /* ------------------------------------------------------------ sequence detectors */
  EL.lab({
    id: 'sequence-detector-lab',
    subcategory: 'state-machines',
    lesson: 'fsm-design',
    title: 'Sequence detectors: Moore against Mealy, bit by bit',
    level: 'intermediate',
    minutes: 25,
    intro:
      'Two detectors watch the same serial input: a Moore machine and a Mealy machine, both built to find the pattern 010, overlaps included. You will clock bits in by hand, catch the moment each output goes to 1, count detections in longer sequences and then switch to a four-bit pattern.',
    objectives: [
      'Count the states that the Moore and the Mealy detector need for a given pattern',
      'Observe that the Mealy output responds within the cycle and the Moore output one cycle later',
      'Check how overlapping matches are counted',
      'Predict and measure the detections in a longer input sequence',
    ],
    equipment: ['Moore and Mealy sequence detectors fed by one serial input x', 'Clock with single-step button', 'Typed-sequence input', 'Cycle strip and timing view'],
    sim: { id: 'moore-mealy-detector', params: { pattern: '010' } },
    steps: [
      {
        title: 'Set up the 010 detectors',
        md: 'Choose the pattern **010**, make sure **auto run** is off and press **Reset**. Both machines are now in their reset state S0 and no clock edge has been given.',
        check: (s) => s.pattern === '010' && !s.auto && s.cycles === 0,
        apply: { pattern: '010', reset: true },
      },
      {
        title: 'Count the states',
        md: 'Look at the two state diagrams. Each state stands for “how much of 010 has been seen”.',
        record: [
          { key: 'nMoore', label: 'States of the Moore detector', expect: 4, tolerance: 0 },
          { key: 'nMealy', label: 'States of the Mealy detector', expect: 3, tolerance: 0 },
        ],
      },
      {
        title: 'Clock in 0 and 1, then set x = 0',
        md: 'Set **x = 0** and press **Clock ↑**; set **x = 1** and press **Clock ↑** again. Now set **x = 0** but do **not** clock yet. Watch both outputs and the timing view.',
        hint: 'If a wrong bit went in, press Reset and start again.',
        check: (s) => s.pattern === '010' && s.inputs.endsWith('01') && s.x === 0 && s.zMealy === 1,
        apply: { pattern: '010', reset: true, feed: '01', x: 0 },
        latch: true,
      },
      {
        title: 'Which output saw the pattern first?',
        md: 'The last bit of 010 is present at the input but has not been clocked in yet.',
        question: {
          type: 'mcq',
          q: 'Right now — before the third clock edge — which outputs are 1?',
          choices: ['Only the Mealy output', 'Only the Moore output', 'Both', 'Neither: outputs only change at clock edges'],
          answer: 0,
          explain: 'The Mealy machine is in S2 (“seen 01”) and its output logic sees x = 0, so z = 1 **at once**. The Moore output belongs to a state, and the Moore machine only enters its “found” state at the next edge.',
        },
      },
      {
        title: 'Give the third clock edge',
        md: 'Press **Clock ↑** with x = 0.',
        check: (s) => s.pattern === '010' && s.inputs.endsWith('010') && s.zMoore === 1,
        apply: { pattern: '010', reset: true, feed: '010' },
        latch: true,
      },
      {
        title: 'One cycle apart',
        md: 'Compare the two output rows in the cycle strip.',
        question: {
          type: 'mcq',
          q: 'In which clock cycle is each output 1 for the input 0, 1, 0?',
          choices: [
            'Mealy: the cycle in which the last 0 is applied; Moore: the cycle after it',
            'Both in the cycle after the last 0 is clocked in',
            'Moore: the cycle in which the last 0 is applied; Mealy: the cycle after it',
            'Both during the same cycle, because they detect the same pattern',
          ],
          answer: 0,
          explain: 'The Mealy output reacts to the input inside the cycle; the Moore output waits until the state changes at the edge. The Moore pulse therefore comes **one cycle later** — but it lasts a whole cycle and cannot glitch.',
        },
      },
      {
        title: 'An overlapping match',
        md: 'Continue with **x = 1**, clock, then **x = 0**, clock. The input so far is 01010.',
        check: (s) => s.pattern === '010' && s.inputs.endsWith('01010') && s.detMoore >= 2 && s.detMealy >= 2,
        apply: { pattern: '010', reset: true, feed: '01010' },
        latch: true,
      },
      {
        title: 'Record the detections',
        md: 'Read the readout **Found (Moore / Mealy)**. The middle 0 of 01010 belongs to both matches.',
        record: [
          { key: 'ovMoore', label: 'Detections by the Moore machine', expect: 2, tolerance: 0 },
          { key: 'ovMealy', label: 'Detections by the Mealy machine', expect: 2, tolerance: 0 },
        ],
      },
      {
        title: 'Predict a longer sequence',
        md: 'Next you will feed in the ten bits **0100101010**.',
        question: {
          type: 'numeric',
          q: 'How many times does the overlapping 010 detector find the pattern in 0100101010?',
          answer: 4,
          tolerance: 0,
          explain: '010 starts at bit positions 1, 4, 6 and 8 (counting from 1): **4** matches. The matches at 4, 6 and 8 overlap: each shares its last 0 with the next one.',
        },
      },
      {
        title: 'Feed the sequence',
        md: 'Press **Reset**. Under *Auto run*, choose **typed** bits, type **0100101010** and switch **auto run** on (or press Enter in the text box). Wait until the sequence is finished.',
        check: (s) => s.pattern === '010' && s.inputs === '0100101010',
        apply: { pattern: '010', reset: true, typed: '0100101010', source: 'typed', feed: '0100101010' },
        latch: true,
      },
      {
        title: 'Record the result',
        md: 'Read both counters again.',
        record: [
          { key: 'lnMoore', label: 'Moore detections', expect: 4, tolerance: 0 },
          { key: 'lnMealy', label: 'Mealy detections', expect: 4, tolerance: 0 },
        ],
      },
      {
        title: 'A four-bit pattern',
        md: 'Choose the pattern **0110**. The diagrams are redrawn for the new pattern.',
        check: (s) => s.pattern === '0110',
        apply: { pattern: '0110' },
        record: [
          { key: 'n4Moore', label: 'States of the Moore detector', expect: 5, tolerance: 0 },
          { key: 'n4Mealy', label: 'States of the Mealy detector', expect: 4, tolerance: 0 },
        ],
      },
      {
        title: 'Overlap with 0110',
        md: 'Reset and feed **0110110** — type it and run it, or step it in by hand.',
        check: (s) => s.pattern === '0110' && s.inputs === '0110110',
        apply: { pattern: '0110', reset: true, typed: '0110110', source: 'typed', feed: '0110110' },
        latch: true,
        record: [{ key: 'ov4', label: 'Detections (either machine)', expect: 2, tolerance: 0 }],
      },
      {
        title: 'What makes a detector overlapping?',
        md: 'Look at the arrows that leave the Moore state S4 (“found 0110”).',
        question: {
          type: 'mcq',
          q: 'Where does the Moore 0110 detector go from S4 (“found 0110”) when the next input is 1?',
          choices: ['To S2, “seen 01”', 'To S0, because a match has just been completed', 'To S1, “seen 0”', 'To S3, “seen 011”'],
          answer: 0,
          explain: 'The input now ends in …0110 1. The longest ending of it that is also a beginning of 0110 is **01**, so the machine continues from “seen 01”: the 0 that finished one match is the first bit of the next one. That is why 0110110 gives two detections; a jump to S0 would lose the second.',
        },
      },
    ],
  });

  /* ------------------------------------------------------------ the design procedure */
  EL.lab({
    id: 'fsm-design-lab',
    subcategory: 'state-machines',
    lesson: 'fsm-design',
    title: 'From state table to circuit: comparing designs',
    level: 'intermediate',
    minutes: 30,
    intro:
      'The synthesis bench carries out the design procedure — state table, codes, flip-flop input table, Karnaugh maps, equations — and builds and runs the circuit. You will design the 010 detector as a Moore and as a Mealy machine with D, JK and T flip-flops, compare the cost, and then work on the crosswalk controller with two different state codes.',
    objectives: [
      'Follow the design steps from the state table to the equations',
      'Compare the cost of D, JK and T flip-flops for the same machine',
      'See unused state codes turn into don’t-cares',
      'Run a synthesized Mealy and a Moore circuit and check them against the specification',
      'See how the choice of state codes changes the logic',
    ],
    equipment: ['State-machine synthesis worksheet (state table, codes, Karnaugh maps, equations)', 'Gate-level circuit built from the equations', 'Input switches and single-step clock'],
    sim: { id: 'fsm-synthesis', params: { preset: 'spike-moore', ff: 'D', assign: 'binary', step: '1' } },
    steps: [
      {
        title: 'Start with the Moore 010 detector',
        md: 'Choose the machine **Spike detector 010 (Moore)**, **D** flip-flops and **binary** codes, and open worksheet step **1 · State table**.',
        check: (s) => s.preset === 'spike-moore' && s.ff === 'D' && s.assign === 'binary',
        apply: { preset: 'spike-moore', ff: 'D', assign: 'binary', step: '1' },
        record: [
          { key: 'mStates', label: 'Number of states', expect: 4, tolerance: 0 },
          { key: 'mFF', label: 'Flip-flops needed', expect: 2, tolerance: 0 },
        ],
      },
      {
        title: 'The flip-flop input table',
        md: 'Open step **3**. With D flip-flops each D input is simply the matching bit of the next-state code. Look at the Karnaugh map of $D_0$.',
        check: (s) => s.preset === 'spike-moore' && s.step === '3',
        apply: { preset: 'spike-moore', step: '3' },
        question: {
          type: 'mcq',
          q: 'Why does $D_0$ come out as simply $\\overline{x}$?',
          choices: [
            'The next state has Q₀ = 1 (S1 or S3) exactly when the input is 0',
            'Because Q₀ is never 1',
            'Because the D flip-flop inverts its input',
            'Because the output z only depends on Q₁',
          ],
          answer: 0,
          explain: 'After a 0 the detector is always in S1 (01) or S3 (11); after a 1 in S0 (00) or S2 (10). So the low code bit simply remembers the last input, inverted.',
        },
      },
      {
        title: 'Cost with D flip-flops',
        md: 'Open step **4**: the equations, the check against the state table and a cost table for all three flip-flop types.',
        check: (s) => s.preset === 'spike-moore' && s.ff === 'D' && s.step === '4',
        apply: { preset: 'spike-moore', ff: 'D', step: '4' },
        record: [{ key: 'litD', label: 'Literals with D flip-flops', expect: 8, tolerance: 0 }],
      },
      {
        title: 'Try JK and T flip-flops',
        md: 'Read the JK and T rows of the cost table, or switch the flip-flop type and watch the equations change. Leave **T** selected.',
        check: (s) => s.preset === 'spike-moore' && s.ff === 'T',
        apply: { preset: 'spike-moore', ff: 'T', step: '4' },
        record: [
          { key: 'litJK', label: 'Literals with JK flip-flops', expect: 10, tolerance: 0 },
          { key: 'litT', label: 'Literals with T flip-flops', expect: 15, tolerance: 0 },
        ],
      },
      {
        title: 'The Mealy version',
        md: 'Choose **Spike detector 010 (Mealy)** with **D** flip-flops and binary codes. Three states fit into two flip-flops, so code 11 is never used; step 3 shows its entries as don’t-cares.',
        check: (s) => s.preset === 'spike-mealy' && s.ff === 'D' && s.assign === 'binary',
        apply: { preset: 'spike-mealy', ff: 'D', assign: 'binary', step: '4' },
        record: [
          { key: 'litMealy', label: 'Literals (Mealy, D flip-flops)', expect: 5, tolerance: 0 },
          { key: 'dcMealy', label: 'Don’t-care entries in the flip-flop input maps', expect: 4, tolerance: 0 },
        ],
      },
      {
        title: 'Run the Mealy circuit',
        md: 'Open step **5** and press **Reset state**. Then set **x = 0** and press **Clock ↑**; set **x = 1** and press **Clock ↑**; finally set **x = 0** without clocking. Watch the output z.',
        check: (s) => s.preset === 'spike-mealy' && s.state === 'S2' && s.x === 0 && s.z === 1,
        apply: { preset: 'spike-mealy', ff: 'D', assign: 'binary', reset: true, sequence: [{ x: 0 }, { x: 1 }], x: 0, step: '5' },
        latch: true,
      },
      {
        title: 'Why is z already 1?',
        md: '',
        question: {
          type: 'mcq',
          q: 'The Mealy circuit shows z = 1 although only two clock edges have happened. Why?',
          choices: [
            'z = Q₁x̄ is computed from the state S2 (Q₁ = 1) and the present input x = 0, without waiting for an edge',
            'The circuit has an error',
            'z is stored in a flip-flop that was set at the second edge',
            'The circuit counts clock edges',
          ],
          answer: 0,
          explain: 'A Mealy output is combinational in the inputs. The match is reported during the cycle in which its last bit is present.',
        },
      },
      {
        title: 'The crosswalk controller with Gray codes',
        md: 'Choose the machine **Crosswalk signal (Moore)**, **D** flip-flops and **Gray** codes. Open step **4**.',
        check: (s) => s.preset === 'crossing' && s.ff === 'D' && s.assign === 'gray',
        apply: { preset: 'crossing', ff: 'D', assign: 'gray', step: '4' },
        record: [{ key: 'litGray', label: 'Literals (Gray codes, D)', expect: 14, tolerance: 0 }],
      },
      {
        title: 'The same controller with binary codes',
        md: 'Switch the codes to **binary** and compare.',
        check: (s) => s.preset === 'crossing' && s.ff === 'D' && s.assign === 'binary',
        apply: { preset: 'crossing', ff: 'D', assign: 'binary', step: '4' },
        record: [{ key: 'litBin', label: 'Literals (binary codes, D)', expect: 17, tolerance: 0 }],
        question: {
          type: 'mcq',
          q: 'Why do the Gray codes give simpler logic here?',
          choices: [
            'The machine goes around a ring, and with Gray codes only one flip-flop changes on each step',
            'Gray codes need fewer flip-flops',
            'Gray codes make all outputs Mealy outputs',
            'Binary codes cannot be used with D flip-flops',
          ],
          answer: 0,
          explain: 'Go → Slow → Walk → Clear → Go is a cycle. With Go = 00, Slow = 01, Walk = 11, Clear = 10 each transition flips one bit, and $D_1 = Q_0$ becomes trivial.',
        },
      },
      {
        title: 'Walk the controller around the ring',
        md: 'Switch back to **Gray** codes and open step **5**. Press **Reset state** (Go). Set **B = 1** and clock (Slow); set **B = 0** and clock (Walk); set **T = 1** and clock.',
        check: (s) => s.preset === 'crossing' && s.assign === 'gray' && s.state === 'Clear' && s.R === 1 && s.W === 0,
        apply: { preset: 'crossing', ff: 'D', assign: 'gray', reset: true, sequence: [{ B: 1, T: 0 }, { B: 0 }, { T: 1 }], step: '5' },
        latch: true,
        question: {
          type: 'multi',
          q: 'Which outputs were 1 during the cycle spent in **Walk**?',
          choices: ['R', 'W', 'G', 'Y'],
          answer: [0, 1],
          explain: 'Walk = 11 gives $R = Q_1 = 1$ and $W = Q_1Q_0 = 1$; G and Y need $Q_1 = 0$.',
        },
      },
      {
        title: 'The cheapest crosswalk controller',
        md: 'With **Gray** codes, switch to **JK** flip-flops and look at the cost table.',
        check: (s) => s.preset === 'crossing' && s.assign === 'gray' && s.ff === 'JK',
        apply: { preset: 'crossing', ff: 'JK', assign: 'gray', step: '4' },
        record: [
          { key: 'gJK', label: 'Gates (Gray codes, JK)', expect: 5, tolerance: 0 },
          { key: 'lJK', label: 'Literals (Gray codes, JK)', expect: 13, tolerance: 0 },
        ],
      },
      {
        title: 'Check the result',
        md: 'Step **4** also verifies the equations against the state table for every state and input.',
        question: {
          type: 'multi',
          q: 'Which of these belong to a complete check of a state machine design?',
          choices: [
            'The next state from the equations equals the state table for every state and every input',
            'The outputs from the equations equal the specification',
            'Unused codes, if any, lead back into the normal states (or reset covers them)',
            'The design uses the same flip-flop type for every state machine on the chip',
          ],
          answer: [0, 1, 2],
          explain: 'The flip-flop type can be chosen freely per design; the other three checks catch real errors.',
        },
      },
    ],
  });

  /* ------------------------------------------------------------ ASMD chart */
  EL.lab({
    id: 'asm-chart-lab',
    subcategory: 'state-machines',
    lesson: 'asm-charts',
    title: 'Running an ASMD chart: a GCD machine cycle by cycle',
    level: 'intermediate',
    minutes: 25,
    intro:
      'The GCD machine of the lesson is controlled by an ASMD chart with the states Idle, Test and Done. You will single-step it, predict each ASM block before the clock edge, watch the conditional output boxes and the registers, and measure how many cycles different inputs take.',
    objectives: [
      'Follow the token through one ASM block per clock cycle',
      'Predict the path, the active control signals and the register transfers before each edge',
      'Relate the one-hot flip-flops to the state boxes',
      'Measure the run time of the algorithm for different inputs',
    ],
    equipment: ['ASMD chart of a subtractive GCD controller', 'Datapath with registers A and B, subtractors and a comparator', 'One-hot controller flip-flops', 'Single-step clock and Start button'],
    sim: { id: 'asm-chart-runner', params: { a: 12, b: 18 } },
    steps: [
      {
        title: 'Take control of the clock',
        md: 'Turn **auto clock** off and **repeat** off, then press the **reset** button of the play bar (↺). The machine waits in Idle.',
        check: (s) => !s.auto && !s.repeat && s.state === 'Idle' && s.runs === 0,
        apply: { reset: true, auto: false, repeat: false },
      },
      {
        title: 'Idle without Start',
        md: 'Press **Clock ↑** twice without pressing Start. Watch the token in the Idle block.',
        check: (s) => !s.auto && s.state === 'Idle' && s.cycles >= 2 && s.runs === 0 && s.start === 0,
        apply: { reset: true, auto: false, repeat: false, clock: 2 },
        latch: true,
        question: {
          type: 'mcq',
          q: 'Which one-hot code do the controller flip-flops (Idle, Test, Done) hold now?',
          choices: ['100', '010', '001', '000'],
          answer: 0,
          explain: 'Exactly one flip-flop is 1: the one of the present state, Idle. With Start = 0 the decision box sends the token back to Idle at every edge.',
        },
      },
      {
        title: 'Load new numbers',
        md: 'Set $A_{in}$ = **20** and $B_{in}$ = **8**.',
        check: (s) => s.Ain === 20 && s.Bin === 8,
        apply: { a: 20, b: 8 },
      },
      {
        title: 'Press Start',
        md: 'Press **Start** but do not clock yet. Look at the Idle block: which path does the token take now?',
        check: (s) => s.Ain === 20 && s.Bin === 8 && s.state === 'Idle' && s.start === 1,
        apply: { a: 20, b: 8, start: true },
        latch: true,
        question: {
          type: 'mcq',
          q: 'What happens at the next clock edge?',
          choices: [
            'A and B are loaded with 20 and 8, and the state becomes Test — both at the same edge',
            'The state becomes Test; A and B are loaded one cycle later',
            'A and B are loaded; the state stays Idle until the following edge',
            'Nothing until Start returns to 0',
          ],
          answer: 0,
          explain: 'The conditional box A ← Aᵢₙ, B ← Bᵢₙ and the exit to Test belong to the same ASM block, so they happen together at the edge that ends it.',
        },
      },
      {
        title: 'First edge',
        md: 'Press **Clock ↑** once.',
        check: (s) => s.state === 'Test' && s.A === 20 && s.B === 8 && s.runCycles === 0,
        apply: { reset: true, auto: false, repeat: false, a: 20, b: 8, start: true, clock: 1 },
        latch: true,
        question: {
          type: 'mcq',
          q: 'The machine is in Test with A = 20, B = 8. Which conditional output box will the token pass in this cycle?',
          choices: ['A ← A − B (SubA)', 'B ← B − A (SubB)', 'None: A = B, so it goes to Done', 'A ← Aᵢₙ, B ← Bᵢₙ'],
          answer: 0,
          explain: 'A ≠ B and A > B, so the path goes through **A ← A − B**. The comparator’s status signals Eq = 0 and Gt = 1 select it.',
        },
      },
      {
        title: 'Second edge',
        md: 'Press **Clock ↑** once more and read the registers.',
        check: (s) => s.state === 'Test' && s.A === 12 && s.B === 8,
        apply: { reset: true, auto: false, repeat: false, a: 20, b: 8, start: true, clock: 2 },
        latch: true,
        record: [{ key: 'A2', label: 'Register A after the second edge', expect: 12, tolerance: 0 }],
      },
      {
        title: 'Run to Done',
        md: 'Keep clocking until the controller reaches **Done**. Count the cycles spent in Test (the readout counts them too).',
        check: (s) => s.resultA === 20 && s.resultB === 8,
        apply: { reset: true, auto: false, repeat: false, a: 20, b: 8, start: true, run: true },
        latch: true,
        record: [
          { key: 'gcd208', label: 'Result (GCD of 20 and 8)', expect: 4, tolerance: 0 },
          { key: 'cyc208', label: 'Clock cycles in Test', expect: 4, tolerance: 0 },
        ],
      },
      {
        title: 'The Done block',
        md: 'Look at the controller panel and the one-hot equations.',
        question: {
          type: 'mcq',
          q: 'In the last Test cycle the comparator reported Eq = 1. With $D_{Done} = Test\\cdot Eq$ and $D_{Test} = Idle\\cdot Start + Test\\cdot\\overline{Eq}$, which flip-flop received D = 1 at that edge?',
          choices: ['Done', 'Test', 'Idle', 'Test and Done'],
          answer: 0,
          explain: 'Test·Eq = 1, so $D_{Done} = 1$; $D_{Test} = 0 + 1 \\cdot 0 = 0$ and $D_{Idle} = 0$. Exactly one flip-flop is set — the code stays one-hot.',
        },
      },
      {
        title: 'Equal numbers',
        md: 'Set $A_{in} = B_{in}$ = **9**, press **Start** and clock until Done.',
        check: (s) => s.resultA === 9 && s.resultB === 9,
        apply: { reset: true, auto: false, repeat: false, a: 9, b: 9, start: true, run: true },
        latch: true,
        record: [{ key: 'cyc99', label: 'Clock cycles in Test', expect: 1, tolerance: 0 }],
      },
      {
        title: 'Predict a slow case',
        md: 'The next run uses $A_{in}$ = 1 and $B_{in}$ = 30.',
        question: {
          type: 'numeric',
          q: 'How many clock cycles will the machine spend in Test for A = 1, B = 30?',
          answer: 30,
          tolerance: 0,
          explain: 'Each cycle subtracts 1 from B: 29 subtractions bring B down to 1, and one more cycle finds A = B. **30** cycles.',
        },
      },
      {
        title: 'Measure it',
        md: 'Set $A_{in}$ = **1**, $B_{in}$ = **30**, press **Start** and run to Done — clock by hand or switch **auto clock** on and wait.',
        check: (s) => s.resultA === 1 && s.resultB === 30,
        apply: { reset: true, auto: false, repeat: false, a: 1, b: 30, start: true, run: true },
        latch: true,
        record: [{ key: 'cyc130', label: 'Clock cycles in Test', expect: 30, tolerance: 0 }],
      },
      {
        title: 'Speed of the algorithm',
        md: '',
        question: {
          type: 'mcq',
          q: 'Why is subtractive GCD slow for inputs like 1 and 30?',
          choices: [
            'Each ASM block does only one subtraction, and a small number is subtracted many times from a large one',
            'The clock frequency has to be lowered for large numbers',
            'The controller needs extra states for large numbers',
            'The comparator needs more time when the numbers differ a lot',
          ],
          answer: 0,
          explain: 'One subtraction per clock cycle: the run time grows with the ratio of the inputs. A divider (remainder instead of repeated subtraction) would need fewer, but more complex, cycles — a typical datapath trade-off.',
        },
      },
    ],
  });

})();
