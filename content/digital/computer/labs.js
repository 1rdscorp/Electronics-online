/* Guided labs for Digital → Computer design: a shared bus, programming a datapath, a microprogrammed controller. */
(function () {
  'use strict';
  const EL = window.EL;
  const ones = (v) => {
    let n = 0;
    for (let i = 0; i < 8; i++) n += (v >> i) & 1;
    return n;
  };

  /* ------------------------------------------------------------ register transfers over a bus */
  EL.lab({
    id: 'bus-transfer-lab',
    subcategory: 'computer',
    lesson: 'register-transfers',
    title: 'Register transfers over a shared bus',
    level: 'intermediate',
    minutes: 20,
    intro:
      'Four 8-bit registers share one bus. You will move values between them with a multiplexer bus — one source, any number of destinations — swap two registers through a third, and then switch to a tri-state bus to see what a floating bus and two fighting drivers do.',
    objectives: [
      'Set the select and load-enable signals for a register transfer and see it happen at the clock edge',
      'Load several registers from one source in a single clock',
      'Swap two registers over one bus and count the clocks it needs',
      'Recognise a floating bus and bus contention on a tri-state bus',
    ],
    equipment: ['Four 8-bit registers R0–R3 with load enables', 'Shared 8-bit bus: 4-to-1 multiplexer or four tri-state buffers', 'Single-step clock and transfer log'],
    sim: { id: 'register-bus-transfer', params: { mode: 'mux' } },
    steps: [
      {
        title: 'Start with the multiplexer bus',
        md: 'Choose the **multiplexer** bus and press **Reset**. The registers hold R0 = 12, R1 = 45, R2 = 200 and R3 = 7, and no clock edge has been given.',
        check: (s) => s.mode === 'mux' && s.clocks === 0 && s.R0 === 12 && s.R1 === 45 && s.R2 === 200 && s.R3 === 7,
        apply: { reset: true, mode: 'mux' },
      },
      {
        title: 'One transfer: R3 ← R1',
        md: 'Select **R1** as the bus source ($S_1S_0 = 01$), switch on **LD3** only, and press **Clock ↑**. Watch the value leave R1, travel along the bus and load into R3 at the edge.',
        check: (s) => s.mode === 'mux' && s.R3 === 45 && s.R1 === 45 && s.R0 === 12 && s.R2 === 200,
        apply: { reset: true, mode: 'mux', ops: [{ src: 1, ld: [0, 0, 0, 1] }] },
        latch: true,
        record: [{ key: 'r3a', label: 'R3 after the edge', expect: 45, tolAbs: 0 }],
      },
      {
        title: 'One source, two destinations',
        md: 'Now carry out $R0 \\leftarrow R2,\\ R1 \\leftarrow R2$ in **one** clock: select **R2**, switch on **LD0** and **LD1** (and LD3 off), then clock.',
        check: (s) => s.mode === 'mux' && s.R0 === 200 && s.R1 === 200 && s.R2 === 200 && s.R3 === 45,
        apply: { reset: true, mode: 'mux', ops: [{ src: 1, ld: [0, 0, 0, 1] }, { src: 2, ld: [1, 1, 0, 0] }] },
        latch: true,
        record: [
          { key: 'r0b', label: 'R0 after the edge', expect: 200, tolAbs: 0 },
          { key: 'r1b', label: 'R1 after the edge', expect: 200, tolAbs: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'Which pair of transfers can this single bus **not** carry out in one clock?',
          choices: ['$R0 \\leftarrow R1,\\ R2 \\leftarrow R3$', '$R0 \\leftarrow R1,\\ R2 \\leftarrow R1$', '$R3 \\leftarrow R0$ alone', '$R0 \\leftarrow R1,\\ R1 \\leftarrow R1$ (R1 keeps its value)'],
          answer: 0,
          explain: 'The bus carries one value per clock. Two transfers with **different sources** need two clocks (or a second bus); any number of destinations can take the same value at once.',
        },
      },
      {
        title: 'Swap R1 and R2 through R0',
        md: 'Press **Reset**. Swap the contents of R1 and R2, using **R0** as the temporary register. Plan the three transfers first, then clock them one by one.',
        hint: 'First save R1 in R0. Then R2 can overwrite R1. Last, the saved value goes from R0 to R2.',
        check: (s) => s.mode === 'mux' && s.R1 === 200 && s.R2 === 45 && ((s.R0 === 45 && s.R3 === 7) || (s.R3 === 45 && s.R0 === 12)),
        apply: { reset: true, mode: 'mux', ops: [{ src: 1, ld: [1, 0, 0, 0] }, { src: 2, ld: [0, 1, 0, 0] }, { src: 0, ld: [0, 0, 1, 0] }] },
        latch: true,
        record: [
          { key: 'r1s', label: 'R1 after the swap', expect: 200, tolAbs: 0 },
          { key: 'r2s', label: 'R2 after the swap', expect: 45, tolAbs: 0 },
        ],
        question: {
          type: 'numeric',
          q: 'How many clocks does a swap through a temporary register take on one bus?',
          answer: 3,
          tolerance: 0,
          explain: '$R0 \\leftarrow R1$, $R1 \\leftarrow R2$, $R2 \\leftarrow R0$: three different sources, so three clocks. With two dedicated paths, $R1 \\leftarrow R2,\\ R2 \\leftarrow R1$ would take only one.',
        },
      },
      {
        title: 'Switch to the tri-state bus',
        md: 'Choose the **tri-state** bus. Each register now has its own buffer with an output enable **OE**; the select code is gone.',
        check: (s) => s.mode === 'tri',
        apply: { reset: true, mode: 'tri' },
      },
      {
        title: 'Nobody drives the bus',
        md: 'Switch **all four OE off**, switch on **LD0** only, and press **Clock ↑**.',
        check: (s) => s.mode === 'tri' && s.floating && s.unknown[0] === 1,
        apply: { reset: true, mode: 'tri', oe: [0, 0, 0, 0], ld: [1, 0, 0, 0], clock: 1 },
        latch: true,
        question: {
          type: 'mcq',
          q: 'What did R0 load from the floating bus?',
          choices: ['An unknown value — the inputs of R0 were not driven to any level', 'Zero, because a bus with no driver is at 0 V', 'Its old value, because no register drove the bus', 'The value of R1, the last register on the bus'],
          answer: 0,
          explain: 'A floating (high-impedance, Z) bus has no defined level: it drifts and picks up noise. A register that loads it ends up with unknown bits, shown as X. Real designs never load a floating bus, and some add weak pull-up resistors so it rests at a known value.',
        },
      },
      {
        title: 'Two drivers at once',
        md: 'Switch off LD0. Now switch on **OE1 and OE2** together. Look at the bus value: where R1 and R2 disagree, the two buffers fight.',
        check: (s) => s.mode === 'tri' && s.contention && s.drivers === 2 && s.conflict === 1,
        apply: { reset: true, mode: 'tri', oe: [0, 1, 1, 0], ld: [0, 0, 0, 0] },
        latch: true,
        record: [{ key: 'xb', label: 'Number of bus bits shown as X', expect: (s) => (s.R1 == null || s.R2 == null ? NaN : ones(s.R1 ^ s.R2)), tolAbs: 0 }],
        question: {
          type: 'tf',
          q: 'Bus contention is only a logic problem: the circuit itself is not at risk.',
          answer: false,
          explain: 'Where one buffer drives 1 and the other drives 0, a large current flows from the supply through both output stages. It wastes power, heats the drivers and can destroy them. The controller must enable **exactly one** driver.',
        },
      },
      {
        title: 'One driver: R3 ← R2',
        md: 'Fix it: leave only **OE2** on, switch on **LD3**, and clock. R3 should now hold R2’s value.',
        check: (s) => s.mode === 'tri' && s.drivers === 1 && s.oe[2] === 1 && s.R3 != null && s.R3 === s.R2 && s.last === 'R3 ← R2',
        apply: { reset: true, mode: 'tri', oe: [0, 0, 1, 0], ld: [0, 0, 0, 1], clock: 1 },
        latch: true,
        record: [{ key: 'r3t', label: 'R3 after the edge', expect: (s) => s.R2, tolAbs: 0 }],
      },
      {
        title: 'Your results',
        md: 'Your readings:',
        table: {
          rows: [
            ['R3 ← R1 (multiplexer bus)', 'r3a', ''],
            ['R0 ← R2 in the double transfer', 'r0b', ''],
            ['R1 ← R2 in the double transfer', 'r1b', ''],
            ['R1 after the swap', 'r1s', ''],
            ['R2 after the swap', 'r2s', ''],
            ['X bits with OE1 and OE2 on', 'xb', ''],
            ['R3 ← R2 (tri-state bus)', 'r3t', ''],
          ],
        },
      },
    ],
    conclusion:
      'A register transfer is a source on the bus plus load enables on the destinations, carried out at the clock edge. One bus carries one value per clock, so transfers from different sources need separate clocks — a swap through a temporary register takes three — while any number of registers can load the same value at once. A multiplexer bus can never have two drivers; a tri-state bus relies on the controller to enable exactly one, or the bus floats (Z) or the drivers fight (X).',
  });

  /* ------------------------------------------------------------ programming a datapath */
  EL.lab({
    id: 'datapath-program-lab',
    subcategory: 'computer',
    lesson: 'datapath-alu',
    title: 'Programming a datapath with control words',
    level: 'advanced',
    minutes: 30,
    intro:
      'Our 8-bit datapath obeys a 16-bit control word: register addresses, operand selects, shifter and ALU codes, write enables. You will set words field by field, read the combinational results before the clock edge, store to and load from memory, and then solve three challenges in as few clocks as possible.',
    objectives: [
      'Decode a control word into the register transfer it performs',
      'Read the ALU result and flags before the clock edge, and see them stored at the edge',
      'Use the constant input, the shifter and the memory port',
      'Write short control-word programs and check them against any start values',
    ],
    equipment: ['4 × 8-bit register file with two read ports and one write port', 'Constant input K and one-place shifter', '8-bit ALU with flags Z N C V', '16-byte memory', 'Single-step clock, program log and challenge checker'],
    sim: { id: 'datapath-control-word', params: { challenge: 'free' } },
    steps: [
      {
        title: 'A first control word',
        md: 'Choose **Free play** and press **Reset**: R0 = 12, R1 = 45, R2 = 30, R3 = 7. Set the word `01 10 0 01 0100 0 0 11 1` (hex 6287) — or check that it is already set. Do not clock yet.',
        check: (s) => s.challenge === 'free' && s.word === 0x6287 && s.clocks === 0 && s.R1 === 45 && s.R2 === 30,
        apply: { challenge: 'free', reset: true, word: 0x6287 },
      },
      {
        title: 'Before the clock edge',
        md: 'The word reads $R3 \\leftarrow R1 + \\text{sl}\\ R2$. The lit wires already carry the results — the datapath is combinational up to the registers. Read the **write data** arriving at the register file.',
        record: [{ key: 'wd', label: 'Write data before the edge', expect: 105, tolAbs: 0 }],
      },
      {
        title: 'Clock it',
        md: 'Press **Clock ↑**. The write data is stored in R3 at the edge and the transfer appears in the log.',
        check: (s) => s.challenge === 'free' && s.R3 === 105 && s.clocks >= 1,
        apply: { challenge: 'free', reset: true, word: 0x6287, clock: 1 },
        latch: true,
        record: [{ key: 'r3', label: 'R3 after the edge', expect: 105, tolAbs: 0 }],
      },
      {
        title: 'A subtraction and its flags',
        md: 'Set $R0 \\leftarrow R2 - R3$: SA = 10, SB = 11, BK = 0, SH = 00, FN = 0111, MR = 0, MW = 0, DST = 00, WE = 1 (hex B0E1). Read the ALU result and the flags, then clock.',
        check: (s) => s.challenge === 'free' && s.R0 === 181 && s.R2 === 30 && s.R3 === 105 && s.fn === 7 && s.sa === 2 && s.sb === 3,
        apply: { challenge: 'free', regs: [12, 45, 30, 105], word: 0xb0e1, clock: 1 },
        latch: true,
        record: [
          { key: 'f2', label: 'ALU result F (unsigned)', expect: 181, tolAbs: 0 },
          { key: 'n2', label: 'N flag', expect: 1, tolAbs: 0 },
          { key: 'c2', label: 'C flag', expect: 0, tolAbs: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'After $30 - 105$ the carry flag is 0. What does that tell you?',
          choices: ['A borrow occurred: as unsigned numbers R2 < R3', 'The signed result overflowed', 'The result is zero', 'Nothing: C is only meaningful after an addition'],
          answer: 0,
          explain: 'The ALU computes $A + \\overline{B} + 1$. Its carry out is 1 exactly when no borrow is needed ($A \\ge B$). Here C = 0, so R2 < R3. As a signed number 181 is −75, which is correct, so V = 0.',
        },
      },
      {
        title: 'A constant: R1 ← 200',
        md: 'The constant input K reaches the ALU through the B multiplexer. Set **BK = 1**, **K = 200**, **FN = 1000** (pass B), **DST = 01**, **WE = 1** and clock.',
        check: (s) => s.challenge === 'free' && s.R1 === 200 && s.R0 === 181 && s.bk === 1 && s.k === 200,
        apply: { challenge: 'free', regs: [181, 45, 30, 105], word: 0xc903, k: 200, clock: 1 },
        latch: true,
      },
      {
        title: 'Store to memory: M[R0] ← R2',
        md: 'Set SA = 00 (R0 on bus A gives the address), SB = 10 (R2 is the data), **MW = 1** and **WE = 0** (hex 2008). Clock, and find which memory cell changed.',
        hint: 'The address is only the low 4 bits of bus A: 181 = 1011 0101.',
        check: (s) => s.challenge === 'free' && s.R0 === 181 && s.mem[5] === 30 && s.mw === 1 && s.we === 0,
        apply: { challenge: 'free', regs: [181, 200, 30, 105], word: 0x2008, clock: 1 },
        latch: true,
        record: [{ key: 'adr', label: 'Address of the cell that was written', expect: 5, tolAbs: 0 }],
      },
      {
        title: 'Challenge: R1 ← 3 × R1 in one clock',
        md: 'Choose the challenge **R1 ← 3 × R1**. Find a single control word that does it, and clock it. The checker replays your word on random register values.',
        hint: 'Both read ports may address the same register, and the shifter on the B side doubles.',
        check: (s) => s.challenge === 'triple' && s.solved && s.solvedIn === 1,
        apply: { challenge: 'triple', program: [{ sa: 1, sb: 1, sh: 1, fn: 4, dst: 1, we: 1 }] },
        latch: true,
        question: {
          type: 'mcq',
          q: 'Which word solves it?',
          choices: ['SA = 01, SB = 01, SH = 01, FN = 0100, DST = 01, WE = 1', 'SA = 01, SB = 01, SH = 00, FN = 0100, DST = 01, WE = 1', 'SA = 01, BK = 1, K = 3, FN = 0100, DST = 01, WE = 1', 'SA = 01, SB = 01, SH = 01, FN = 1000, DST = 01, WE = 1'],
          answer: 0,
          explain: 'R1 + sl R1 = R1 + 2·R1 = 3·R1. Option B gives 2·R1, option C gives R1 + 3, and option D passes only the shifted B input (2·R1).',
        },
      },
      {
        title: 'Challenge: R2 ← −R2 in one clock',
        md: 'Choose **R2 ← −R2**. Two clocks are easy (complement, then add 1). Find a one-clock word.',
        hint: 'What is R2 − 2 × R2?',
        check: (s) => s.challenge === 'neg' && s.solved && s.solvedIn === 1,
        apply: { challenge: 'neg', program: [{ sa: 2, sb: 2, sh: 1, fn: 7, dst: 2, we: 1 }] },
        latch: true,
        question: {
          type: 'numeric',
          q: 'With R2 = 20, what unsigned value does $R2 - \\text{sl}\\ R2$ store in R2?',
          answer: 236,
          tolerance: 0,
          explain: '$20 - 40 = -20$, which is $256 - 20 = 236$ as an 8-bit pattern (1110 1100) — the two’s complement of 20.',
        },
      },
      {
        title: 'Challenge: swap R1 and R2',
        md: 'Choose **Swap R1 and R2**. R0, R3 and the memory must keep their values, so there is no spare register. Solve it with ALU operations.',
        hint: 'XOR three times: R1 ← R1 ⊕ R2, then R2 ← R1 ⊕ R2, then R1 ← R1 ⊕ R2.',
        check: (s) => s.challenge === 'swap' && s.solved,
        apply: { challenge: 'swap', program: [{ sa: 1, sb: 2, fn: 11, dst: 1, we: 1 }, { sa: 1, sb: 2, fn: 11, dst: 2, we: 1 }, { sa: 1, sb: 2, fn: 11, dst: 1, we: 1 }] },
        latch: true,
        record: [{ key: 'swc', label: 'Clocks in your best solution', expect: (s) => (s.solvedIn > 0 ? s.solvedIn : NaN), tolAbs: 0 }],
        question: {
          type: 'numeric',
          q: 'What is the smallest number of clocks for this swap on our datapath?',
          answer: 3,
          tolerance: 0,
          explain: 'The register file has one write port, so each clock changes one register; both R1 and R2 must change, and the first write destroys a value that is still needed unless it is combined with the other (XOR, or add then subtract). Three clocks is the minimum.',
        },
      },
      {
        title: 'Your results',
        md: 'Your readings:',
        table: {
          rows: [
            ['Write data for R3 ← R1 + sl R2', 'wd', ''],
            ['R3 after the edge', 'r3', ''],
            ['F for R2 − R3', 'f2', ''],
            ['N flag', 'n2', ''],
            ['C flag', 'c2', ''],
            ['Memory address from R0 = 181', 'adr', ''],
            ['Clocks for the swap', 'swc', ''],
          ],
        },
      },
    ],
    conclusion:
      'Each control word makes the datapath carry out one microoperation: the read addresses put operands on the buses, the multiplexers, shifter and ALU compute combinationally, and only the clock edge stores the result. Choosing fields cleverly — the same register on both buses, the shifter on the B side, the constant input — packs more work into one clock, while the single write port limits each clock to one register. A sequence of control words is already a program; a controller that issues them is the next step.',
  });

  /* ------------------------------------------------------------ a microprogrammed controller */
  EL.lab({
    id: 'microprogram-lab',
    subcategory: 'computer',
    lesson: 'control-unit',
    title: 'Inside a microprogrammed controller',
    level: 'advanced',
    minutes: 25,
    intro:
      'The square-root processor of the lesson is controlled by four microinstructions in a control memory. You will step through the microprogram, measure how the number of clock cycles grows with the result, compare the two microinstruction formats, and then break the microprogram on purpose — and repair it without touching any wiring.',
    objectives: [
      'Follow CAR, the condition multiplexer and the next-address choice clock by clock',
      'Measure the cycle count for several inputs and confirm the formula 2R + 3',
      'Compare the size of two-address and increment-or-branch microprograms',
      'See that changing the control memory changes the behaviour',
    ],
    equipment: ['Control memory with four microinstructions', 'Control address register (CAR) and next-address logic', 'Datapath with registers N, D, R', 'Start button, single-step clock'],
    sim: { id: 'microprogram-sequencer', params: { format: 'two', nin: 30 } },
    steps: [
      {
        title: 'Set up',
        md: 'Choose the **two-address** format, press **Restore microprogram**, set **Nin = 30** and press the reset button of the play bar. CAR = 00 (WAIT).',
        check: (s) => s.format === 'two' && s.nin === 30 && s.edges === 0 && !s.edited,
        apply: { format: 'two', restore: true, reset: true, nin: 30 },
      },
      {
        title: 'The size of the microprogram',
        md: 'Read the control memory: four words, each with READY, INIT, STEP, a 2-bit COND and two 2-bit addresses.',
        record: [
          { key: 'w9', label: 'Bits per microinstruction', expect: 9, tolAbs: 0 },
          { key: 'm36', label: 'Bits in the control memory', expect: 36, tolAbs: 0 },
        ],
      },
      {
        title: 'Start and two clocks',
        md: 'Press **Start**, then **Clock ↑** twice. The first edge leaves WAIT, the second performs INIT. CAR is now 10 (TEST).',
        check: (s) => s.format === 'two' && s.car === 2 && s.N === 30 && s.D === 1 && s.R === 0 && s.nin === 30,
        apply: { format: 'two', restore: true, reset: true, nin: 30, start: true, edges: 2 },
        latch: true,
        question: {
          type: 'mcq',
          q: 'CAR = 10 holds `0 0 0 10 11 00`. Which address comes next?',
          choices: ['11, because COND = 10 selects GE and GE = 1 (30 ≥ 1)', '00, because COND = 10 selects GE and GE = 0', '11, because the next address is always CAR + 1', '10, because TEST waits for Start'],
          answer: 0,
          explain: 'COND = 10 routes GE through the condition multiplexer. N = 30 ≥ D = 1, so GE = 1 and the next-address multiplexer takes A1 = 11 (STEP).',
        },
      },
      {
        title: 'Run to the end: Nin = 30',
        md: 'Keep clocking (or press Play) until Ready returns. Read the result, the clock cycles of this run, and count how often CAR visited 11 in the CAR sequence.',
        check: (s) => s.format === 'two' && s.nin === 30 && s.done && s.result === 5 && !s.edited,
        apply: { format: 'two', restore: true, reset: true, nin: 30, run: true },
        latch: true,
        record: [
          { key: 'r30', label: 'Result R', expect: 5, tolAbs: 0 },
          { key: 'c30', label: 'Clock cycles', expect: 13, tolAbs: 0 },
          { key: 's30', label: 'Visits to STEP (CAR = 11)', expect: 5, tolAbs: 0 },
        ],
      },
      {
        title: 'Nin = 100',
        md: 'Set **Nin = 100**, press **Start** and run to the end.',
        check: (s) => s.format === 'two' && s.nin === 100 && s.done && s.result === 10 && !s.edited,
        apply: { format: 'two', restore: true, reset: true, nin: 100, run: true },
        latch: true,
        record: [
          { key: 'r100', label: 'Result R', expect: 10, tolAbs: 0 },
          { key: 'c100', label: 'Clock cycles', expect: 23, tolAbs: 0 },
        ],
      },
      {
        title: 'Nin = 200',
        md: 'Now **Nin = 200**: Start and run.',
        check: (s) => s.format === 'two' && s.nin === 200 && s.done && s.result === 14 && !s.edited,
        apply: { format: 'two', restore: true, reset: true, nin: 200, run: true },
        latch: true,
        record: [
          { key: 'r200', label: 'Result R', expect: 14, tolAbs: 0 },
          { key: 'c200', label: 'Clock cycles', expect: 31, tolAbs: 0 },
        ],
      },
      {
        title: 'Cycles against the result',
        md: 'The plot shows your three runs: clock cycles against the result R.',
        plot: { x: ['r30', 'r100', 'r200'], y: ['c30', 'c100', 'c200'], xLabel: 'result R', yLabel: 'clock cycles' },
        question: {
          type: 'numeric',
          q: 'The points lie on a straight line. Predict the clock cycles for **Nin = 255**.',
          answer: 33,
          tolerance: 0,
          explain: 'The line is $2R + 3$ (slope 2: TEST and STEP for every odd number; 3: WAIT, INIT and the last TEST). $\\lfloor\\sqrt{255}\\rfloor = 15$, so $2 \\times 15 + 3 = 33$.',
        },
      },
      {
        title: 'The increment-or-branch format',
        md: 'Switch the format to **increment-or-branch**, set **Nin = 200** and run again.',
        check: (s) => s.format === 'inc' && s.nin === 200 && s.done && s.result === 14 && !s.edited,
        apply: { format: 'inc', restore: true, reset: true, nin: 200, run: true },
        latch: true,
        record: [
          { key: 'w7', label: 'Bits per microinstruction', expect: 7, tolAbs: 0 },
          { key: 'm28', label: 'Bits in the control memory', expect: 28, tolAbs: 0 },
          { key: 'c200i', label: 'Clock cycles', expect: 31, tolAbs: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'Why does the narrower format need exactly as many clock cycles?',
          choices: ['Both microprograms step through the same four states in the same order; only the way the next address is coded differs', 'The incrementer is faster than the address multiplexer', 'Because the datapath limits the speed', 'It is a coincidence for Nin = 200'],
          answer: 0,
          explain: 'Each microinstruction is one state of the same ASM chart, so the sequence of CAR values is identical. Increment-or-branch saves an address field by making “go to CAR + 1” the default, which suits this chart because INIT → TEST → STEP are in address order.',
        },
      },
      {
        title: 'Break the microprogram',
        md: 'Back to the **two-address** format with Nin = 30. In the STEP word (address 11), click bits of the **A0** field to make it **00** instead of 10. Then Start and run to the end.',
        check: (s) => s.format === 'two' && s.nin === 30 && s.edited && s.done && s.result === 1,
        apply: { format: 'two', restore: true, reset: true, nin: 30, poke: { addr: 3, field: 'A0', value: 0 }, run: true },
        latch: true,
        record: [{ key: 'rbad', label: 'Result with the edited microprogram', expect: 1, tolAbs: 0 }],
        question: {
          type: 'mcq',
          q: 'Why is the result now 1?',
          choices: ['After one STEP the controller goes back to WAIT instead of TEST', 'The STEP word no longer activates STEP', 'GE is now ignored in TEST', 'INIT is skipped'],
          answer: 0,
          explain: 'The STEP word has COND = 00, so it always takes A0. With A0 = 00 every computation stops after the first subtraction. The panel’s hardwired comparison disagrees at that edge — the gates were never changed, only the memory.',
        },
      },
      {
        title: 'Repair it',
        md: 'Press **Restore microprogram**. Run any input to check that the results are right again.',
        check: (s) => s.format === 'two' && !s.edited,
        apply: { format: 'two', restore: true, reset: true },
        question: {
          type: 'tf',
          q: 'A hardwired controller with the same fault would have to be repaired by changing its logic circuit.',
          answer: true,
          explain: 'In a hardwired controller the next-state behaviour is built into gates. In a microprogrammed one it is data in a memory — which is why processors with microcode can receive fixes after they have been built.',
        },
      },
      {
        title: 'Your results',
        md: 'Your readings:',
        table: {
          rows: [
            ['Two-address format: bits per word', 'w9', ''],
            ['Two-address format: bits in memory', 'm36', ''],
            ['Nin = 30: result R', 'r30', ''],
            ['Nin = 30: clock cycles', 'c30', ''],
            ['Nin = 100: result R', 'r100', ''],
            ['Nin = 100: clock cycles', 'c100', ''],
            ['Nin = 200: result R', 'r200', ''],
            ['Nin = 200: clock cycles', 'c200', ''],
            ['Increment-or-branch: bits per word', 'w7', ''],
            ['Increment-or-branch: bits in memory', 'm28', ''],
            ['Increment-or-branch: clock cycles, Nin = 200', 'c200i', ''],
            ['Result with the broken STEP word', 'rbad', ''],
          ],
        },
      },
    ],
    conclusion:
      'A microprogrammed controller is a state machine whose next-state and output logic is a memory: CAR is the state register, each word holds the control signals of one state, and the condition and address fields choose the next state. The cycle count, 2R + 3, comes from the ASM chart, not from the format; the format only decides how many bits the memory needs. And because the behaviour is data, a wrong word can be fixed by rewriting the memory.',
  });
})();
