/* Guided labs for Digital → Combinational building blocks and Sequential logic. */
(function () {
  'use strict';
  const EL = window.EL;

  /* ------------------------------------------------------------------ adder lab */
  EL.lab({
    id: 'adder-lab',
    subcategory: 'combinational',
    lesson: 'adders',
    title: 'Adding with gates: full adder, carry ripple and overflow',
    level: 'beginner',
    minutes: 25,
    intro:
      'In this lab you check the full adder against its truth table, then chain four of them into a ripple-carry adder. You will time how long the carries take to settle, push the adder into signed overflow, and finally turn it into a subtractor with a single control line.',
    objectives: [
      'Verify rows of the full-adder truth table on a gate-level circuit',
      'Add 4-bit numbers and observe the carry rippling from bit 0 to bit 3',
      'Compare settling times for additions with short and long carry chains',
      'Detect signed overflow with V = C₄ ⊕ C₃',
      'Subtract with the adder-subtractor and interpret the carry-out',
    ],
    equipment: ['Gate-level full adder with timing diagram', '4-bit ripple-carry adder-subtractor', 'Pencil and paper'],
    sim: { id: 'full-adder', params: { view: 'fa' } },
    steps: [
      {
        title: 'Take control of the full adder',
        md: 'The simulator shows one full adder built from two half adders and an OR gate. Make sure the **Full adder** view is selected and switch the automatic cycling **off**, so that the inputs stay where you put them.',
        check: { all: [{ key: 'view', op: 'eq', value: 'fa' }, { key: 'auto', op: 'eq', value: false }] },
        apply: { view: 'fa', auto: false },
        hint: 'Use the *View* buttons and the *Auto-cycle all 8 inputs* toggle under the simulator. Setting an input by hand also stops the cycling.',
      },
      {
        title: 'Set A = 1, B = 0, Cin = 1',
        md: 'Set the inputs to **A = 1, B = 0, $C_{in}$ = 1** and watch the new values travel through the gates. Wait until the timing diagram shows that S and $C_{out}$ have settled.',
        check: { all: [{ key: 'A', op: 'eq', value: 1 }, { key: 'B', op: 'eq', value: 0 }, { key: 'Cin', op: 'eq', value: 1 }] },
        apply: { A: 1, B: 0, Cin: 1 },
      },
      {
        title: 'Record the outputs',
        md: 'Read the sum S and the carry-out from the output pads. Does 1 + 0 + 1 = 2 come out as “carry 1, sum 0”?',
        record: [
          { key: 's101', label: 'Sum S for A, B, Cin = 1, 0, 1', expect: 0, tolerance: 0 },
          { key: 'c101', label: 'Carry-out for A, B, Cin = 1, 0, 1', expect: 1, tolerance: 0 },
        ],
      },
      {
        title: 'All three inputs at 1',
        md: 'Now set **A = B = $C_{in}$ = 1** — the largest possible input, 1 + 1 + 1.',
        check: { all: [{ key: 'A', op: 'eq', value: 1 }, { key: 'B', op: 'eq', value: 1 }, { key: 'Cin', op: 'eq', value: 1 }] },
        apply: { A: 1, B: 1, Cin: 1 },
      },
      {
        title: 'Record the outputs again',
        md: 'Record S and $C_{out}$. Notice which internal signals (P, G, T) are 1.',
        record: [
          { key: 's111', label: 'Sum S for 1, 1, 1', expect: 1, tolerance: 0 },
          { key: 'c111', label: 'Carry-out for 1, 1, 1', expect: 1, tolerance: 0 },
        ],
      },
      {
        title: 'When is there a carry?',
        md: 'Think about the rows you have tried (or let the adder cycle through all eight again).',
        question: {
          type: 'mcq',
          q: 'The carry-out of a full adder is 1 exactly when …',
          choices: ['at least two of the three inputs are 1', 'an odd number of inputs are 1', 'A and B are both 1', '$C_{in}$ is 1'],
          answer: 0,
          explain: '$C_{out} = AB + C_{in}(A \\oplus B)$ is the majority function: two or more inputs at 1 make a carry. (An odd number of 1s is the rule for the **sum**.)',
        },
      },
      {
        title: 'Switch to the 4-bit ripple adder',
        md: 'Select the **4-bit ripple-carry** view. Four full adders are chained: each carry-out feeds the carry-in of the next bit. Keep the **SUB** control at 0 for now (addition).',
        check: { all: [{ key: 'view', op: 'eq', value: 'ripple' }, { key: 'sub', op: 'eq', value: 0 }] },
        apply: { view: 'ripple', sub: 0 },
      },
      {
        title: 'Add 3 + 4',
        md: 'Choose **3 + 4** in the *Try* list: A = 3 (0011) and B = 4 (0100). A preset first clears the adder to 0 + 0, so the settling time it gives is that of a fresh addition. Watch the timing diagram: no column receives a carry.',
        check: { all: [{ key: 'rA', op: 'eq', value: 3 }, { key: 'rB', op: 'eq', value: 4 }, { key: 'sub', op: 'eq', value: 0 }] },
        apply: { clear: true, rA: 3, rB: 4, sub: 0 },
        latch: true,
        hint: 'The *Try* list is in the *Operation* group under the simulator. You can also set the bits by hand, but then the settling time counts only from your last change, and old carries that have to die away are timed too.',
      },
      {
        title: 'Record the result and the settling time',
        md: 'Wait until the timing diagram is flat again, then record the result, the carry-out $C_{4}$ and the time the adder needed to settle (the *Settled after* readout, in gate delays τ).',
        record: [
          { key: 'r34', label: 'Result of 3 + 4', expect: 7, tolerance: 0 },
          { key: 'c34', label: 'Carry-out C₄ of 3 + 4', expect: 0, tolerance: 0 },
          { key: 't34', label: 'Settling time of 3 + 4', unit: 'τ', expect: (s) => (s.settle == null ? NaN : s.settle), tolerance: 0.15 },
        ],
      },
      {
        title: 'Add 7 + 1',
        md: 'Now choose **7 + 1** in the *Try* list: A = 7 (0111) and B = 1 (0001). The adder again starts from 0 + 0, but this time a carry is born in bit 0 and must travel all the way to bit 3. Follow it in the drawing and in the timing diagram.',
        check: { all: [{ key: 'rA', op: 'eq', value: 7 }, { key: 'rB', op: 'eq', value: 1 }, { key: 'sub', op: 'eq', value: 0 }] },
        apply: { clear: true, rA: 7, rB: 1, sub: 0 },
        latch: true,
      },
      {
        title: 'Record the ripple',
        md: 'Wait until the adder has settled, then record the result and the settling time. (The overflow flag V lights up too: as a signed 4-bit number, +8 does not fit. More about that in a moment.)',
        record: [
          { key: 'r71', label: 'Result of 7 + 1', expect: 8, tolerance: 0 },
          { key: 't71', label: 'Settling time of 7 + 1', unit: 'τ', expect: (s) => (s.settle == null ? NaN : s.settle), tolerance: 0.15 },
        ],
      },
      {
        title: 'Why the difference?',
        md: 'Compare your two settling times.',
        question: {
          type: 'mcq',
          q: 'Why did 7 + 1 take longer to settle than 3 + 4?',
          choices: [
            'The carry created in bit 0 had to ripple through every stage before the upper sum bits were final',
            'Larger numbers always take longer to add',
            'The adder had to subtract first',
            'Bit 3 is built from slower gates',
          ],
          answer: 0,
          explain: 'In 3 + 4 no column produces a carry, so every column settles independently. In 7 + 1 each column must wait for the carry of the column before it. Only an addition such as 15 + 1, where the carry also has to pass bit 3 and come out as C₄, takes longer still: that is the worst case of a ripple-carry adder.',
        },
      },
      {
        title: 'Push it into overflow: 7 + 5',
        md: 'Set **A = 7** and **B = 5**. Treated as signed 4-bit numbers both are positive, but 12 is larger than the biggest 4-bit signed value, +7.',
        check: { all: [{ key: 'rA', op: 'eq', value: 7 }, { key: 'rB', op: 'eq', value: 5 }, { key: 'sub', op: 'eq', value: 0 }] },
        apply: { rA: 7, rB: 5, sub: 0 },
        latch: true,
      },
      {
        title: 'Record the overflow',
        md: 'Read the result as an unsigned number and as a signed (two’s-complement) number, and read the overflow flag V.',
        record: [
          { key: 'u75', label: 'Result of 7 + 5 as unsigned', expect: 12, tolerance: 0 },
          { key: 's75', label: 'Result of 7 + 5 as signed', expect: -4, tolerance: 0 },
          { key: 'v75', label: 'Overflow flag V for 7 + 5', expect: 1, tolerance: 0 },
        ],
      },
      {
        title: 'How the flag is made',
        md: 'Look at the carries $C_{3}$ (into bit 3) and $C_{4}$ (out of bit 3) for 7 + 5.',
        question: {
          type: 'mcq',
          q: 'Which expression produces the signed overflow flag of a 4-bit adder?',
          choices: ['V = C₄ ⊕ C₃', 'V = C₄', 'V = C₄ · C₃', 'V = S₃'],
          answer: 0,
          explain: 'Overflow happens when the carry into the sign bit differs from the carry out of it. For 7 + 5, C₃ = 1 and C₄ = 0, so V = 1.',
        },
      },
      {
        title: 'Subtract: 5 − 3',
        md: 'Switch **SUB (A − B)** on and set **A = 5**, **B = 3**. The XOR gates now invert B and the first carry-in becomes 1, so the adder computes A + B̄ + 1.',
        check: { all: [{ key: 'rA', op: 'eq', value: 5 }, { key: 'rB', op: 'eq', value: 3 }, { key: 'sub', op: 'eq', value: 1 }] },
        apply: { rA: 5, rB: 3, sub: 1 },
        latch: true,
      },
      {
        title: 'Record the difference',
        md: 'Record the result and the carry-out $C_{4}$.',
        record: [
          { key: 'r53', label: 'Result of 5 − 3', expect: 2, tolerance: 0 },
          { key: 'c53', label: 'Carry-out C₄ of 5 − 3', expect: 1, tolerance: 0 },
        ],
      },
      {
        title: 'What does the carry mean now?',
        md: 'Try 3 − 5 as well if you like, and compare $C_{4}$.',
        question: {
          type: 'mcq',
          q: 'After an unsigned subtraction A − B on the adder-subtractor, C₄ = 1 means …',
          choices: ['no borrow was needed: A ≥ B', 'the result overflowed', 'a borrow was needed: A < B', 'the result is negative'],
          answer: 0,
          explain: 'A + B̄ + 1 produces a carry-out exactly when A ≥ B. For 3 − 5 you would see C₄ = 0 and the result 1110, which is −2 in two’s complement.',
        },
      },
      {
        title: 'Your results',
        md: 'Here is what you measured.',
        table: {
          rows: [
            ['Full adder 1 + 0 + 1: sum S', 's101', ''],
            ['Full adder 1 + 0 + 1: carry-out', 'c101', ''],
            ['3 + 4 settling time', 't34', 'τ'],
            ['7 + 1 settling time', 't71', 'τ'],
            ['7 + 5 as signed', 's75', ''],
            ['5 − 3', 'r53', ''],
          ],
        },
      },
    ],
    conclusion:
      'You verified the full adder, saw that a ripple-carry adder is only as fast as its longest carry chain, met signed overflow and its flag V = C₄ ⊕ C₃, and turned the adder into a subtractor with XOR gates and a carry-in of 1. Carry-lookahead adders attack exactly the delay you measured.',
  });

  /* ---------------------------------------------------------------- counter lab */
  EL.lab({
    id: 'counter-lab',
    subcategory: 'sequential',
    lesson: 'counters',
    title: 'Clocking a counter: ripple delays, mod-10 and frequency division',
    level: 'beginner',
    minutes: 25,
    intro:
      'You will clock a 4-bit ripple counter by hand and record its states, watch a change ripple through the flip-flops, read frequency division off the timing diagram, and then cut the count short to build a decade (mod-10) counter — first with an asynchronous clear, then synchronously.',
    objectives: [
      'Clock a ripple counter step by step and relate the LEDs to the binary count',
      'Observe the staggered output changes of a ripple counter',
      'Read the frequency division of each stage from the timing diagram',
      'Build a mod-10 counter and observe the glitch of an asynchronous clear',
      'Explain why a synchronous reset avoids the glitch',
    ],
    equipment: ['4-bit counter built from T flip-flops (ripple or synchronous)', 'Clock generator with single-pulse button', 'Logic-analyzer timing view'],
    sim: { id: 'counter-sim', params: { mode: 'ripple', dir: 'up', modN: 16 } },
    steps: [
      {
        title: 'Set up a ripple up-counter',
        md: 'Choose **Ripple**, **Up** and **Modulus 16**, and switch the **auto clock off** so that you can give single clock pulses.',
        check: { all: [{ key: 'mode', op: 'eq', value: 'ripple' }, { key: 'dir', op: 'eq', value: 'up' }, { key: 'modN', op: 'eq', value: 16 }, { key: 'auto', op: 'eq', value: false }] },
        apply: { mode: 'ripple', dir: 'up', modN: 16, auto: false },
      },
      {
        title: 'Reset, then give five clock pulses',
        md: 'Press **Reset to 0**, then press **Clock pulse** five times. After each pulse, compare the LEDs Q₃…Q₀ with the binary number.',
        check: (s) => s.mode === 'ripple' && s.count === 5 && s.clocks === 5 && s.settled,
        apply: { reset: true, pulses: 5 },
        latch: true,
        hint: 'If you overshoot, press Reset to 0 and start again.',
      },
      {
        title: 'Record the state',
        md: 'Record the count and the individual outputs.',
        record: [
          { key: 'n5', label: 'Count after 5 pulses (decimal)', expect: 5, tolerance: 0 },
          { key: 'q0_5', label: 'Q₀ after 5 pulses', expect: 1, tolerance: 0 },
          { key: 'q1_5', label: 'Q₁ after 5 pulses', expect: 0, tolerance: 0 },
          { key: 'q2_5', label: 'Q₂ after 5 pulses', expect: 1, tolerance: 0 },
        ],
      },
      {
        title: 'Watch the ripple from 7 to 8',
        md: 'Give single pulses until the counter reaches **7**, then give **one more** pulse and watch the flip-flops and the timing diagram closely: FF₀ changes first, and each change clocks the next stage. The count row shows the in-between values.',
        check: (s) => s.mode === 'ripple' && s.count === 8 && s.settled,
        apply: { auto: false, goto: 8 },
        latch: true,
      },
      {
        title: 'Which output changed last?',
        md: '',
        question: {
          type: 'mcq',
          q: 'Going from 0111 to 1000, which output of the ripple counter changed **last**?',
          choices: ['Q₃', 'Q₀', 'Q₁', 'They all changed together'],
          answer: 0,
          explain: 'Q₀ falls first; that clocks FF₁, whose change clocks FF₂, which finally clocks FF₃. Q₃ changes three flip-flop delays after Q₀ — the ripple. On the way the counter briefly read 6, 4 and 0.',
        },
      },
      {
        title: 'Let it run',
        md: 'Switch the **auto clock on** and let the counter run through a few cycles. In the timing diagram, count how many clock periods each output takes for one full cycle.',
        check: { key: 'auto', op: 'eq', value: true },
        apply: { auto: true },
      },
      {
        title: 'Frequency division',
        md: 'Use what you see in the timing diagram.',
        question: {
          type: 'numeric',
          q: 'If the clock were 1 kHz, what would be the frequency of Q₂?',
          answer: 125,
          unit: 'Hz',
          tolerance: 0.01,
          calc: { expr: '1000/2^3', label: 'Q₂ is the third stage: divide by 2³' },
          explain: 'Q₀ repeats every 2 clock periods, Q₁ every 4, Q₂ every 8. 1000 Hz / 8 = **125 Hz**.',
        },
      },
      {
        title: 'Build a decade counter',
        md: 'Select **Modulus 10** and keep the auto clock running. Watch at least one full cycle: the detector on the right fires when the count reaches 10 (1010) and clears all flip-flops.',
        check: (s) => s.mode === 'ripple' && s.modN === 10 && s.auto && s.wraps >= 1,
        apply: { mode: 'ripple', modN: 10, auto: true },
        latch: true,
      },
      {
        title: 'Record the range',
        md: 'Record the largest count that stays on the display for a whole clock period, and the number of states in the cycle.',
        record: [
          { key: 'max10', label: 'Largest settled count', expect: 9, tolerance: 0 },
          { key: 'states10', label: 'Number of states in the cycle', expect: 10, tolerance: 0 },
        ],
      },
      {
        title: 'The glitch',
        md: 'Look at the count row of the timing diagram where the counter wraps.',
        question: {
          type: 'mcq',
          q: 'Which value appears only very briefly each time this ripple mod-10 counter wraps around?',
          choices: ['10 (1010)', '9 (1001)', '15 (1111)', '0 (0000)'],
          answer: 0,
          explain: 'The asynchronous clear needs the counter to actually reach 1010 before the detector fires; it then clears the flip-flops within a few gate delays, so 10 shows up as a short glitch.',
        },
      },
      {
        title: 'Do it synchronously',
        md: 'Switch the type to **Synchronous** (still modulus 10, auto clock on). Now the detector looks for **9** and asks for a reset at the next clock edge. Watch the count row through at least one full cycle.',
        check: (s) => s.mode === 'sync' && s.modN === 10 && s.auto,
        apply: { mode: 'sync', modN: 10, auto: true },
        latch: true,
      },
      {
        title: 'Why no glitch?',
        md: '',
        question: {
          type: 'mcq',
          q: 'Why does the synchronous mod-10 counter never show the value 10?',
          choices: [
            'It detects 9 and loads 0 at the next clock edge, so it never enters state 10',
            'Its flip-flops are faster',
            'The glitch is still there but too short to see',
            'It counts from 1 to 10 instead',
          ],
          answer: 0,
          explain: 'The synchronous reset acts at a clock edge like every other change, so the counter goes straight from 9 to 0 and each state lasts a full clock period.',
        },
      },
      {
        title: 'One more division',
        md: '',
        question: {
          type: 'numeric',
          q: 'A mod-10 counter is clocked at 1 kHz. How often does it wrap around (its output frequency)?',
          answer: 100,
          unit: 'Hz',
          tolerance: 0.01,
          calc: '1000/10',
          explain: 'It returns to 0 once every 10 clock periods: 1000 Hz / 10 = **100 Hz**. Two such counters in cascade would divide by 100.',
        },
      },
    ],
    conclusion:
      'You clocked a ripple counter by hand, saw its outputs change one after another, read off the divide-by-two of every stage, and built a decade counter — first with an asynchronous clear (and its glitch state 1010), then with a clean synchronous reset. Synchronous counters with synchronous resets are what FPGA designs use.',
  });
})();
