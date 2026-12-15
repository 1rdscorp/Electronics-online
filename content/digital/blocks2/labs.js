/* Guided labs: shift registers (serial in, parallel out, ring and Johnson) and the register-to-register timing budget. */
(function () {
  'use strict';
  const EL = window.EL;
  // true when the edges recorded so far contain this run of states (extra pulses or the auto clock do not matter)
  const ran = (s, seq) => (',' + (s.history || []).join(',') + ',').includes(',' + seq + ',');

  EL.lab({
    id: 'shift-register-lab',
    subcategory: 'sequential',
    lesson: 'shift-registers',
    title: 'Shift registers: serial in, parallel out, and counters that go round in circles',
    level: 'beginner',
    minutes: 25,
    intro:
      'You will clock a 4-bit pattern into a shift register one bit at a time, read it in parallel, shift it back out, load a word in parallel, and finally close the loop to build a ring counter and a Johnson counter. Record the register contents after every clock edge — the history table and the waveforms in the simulator help you.',
    objectives: [
      'Load a pattern serially and read it in parallel (SIPO)',
      'Shift a word out serially and see that it leaves first in, first out',
      'Load a word in parallel (PISO) with the universal register controls',
      'Build a ring counter and a Johnson counter and count their states',
    ],
    equipment: ['4-bit universal shift register (D flip-flops with a 4-to-1 multiplexer per stage)', 'Clock with single-pulse button', 'Serial-input switch, four parallel-data switches', 'Logic-analyser timing view'],
    sim: { id: 'shift-register', params: { mode: 'sipo', op: 'right' } },
    steps: [
      {
        title: 'Set up a serial-in, parallel-out register',
        md: 'Under **Use as** choose **SIPO**, make sure the next edge will **shift right** (S₁S₀ = 01), the **auto clock is off** and the feedback is **none**. Then press **Clear** so the register reads 0000.',
        check: { all: [{ key: 'mode', op: 'eq', value: 'sipo' }, { key: 'op', op: 'eq', value: 'right' }, { key: 'auto', op: 'eq', value: false }, { key: 'feedback', op: 'eq', value: 'none' }, { key: 'clocks', op: 'eq', value: 0 }, { key: 'Q', op: 'eq', value: 0 }] },
        apply: { mode: 'sipo', op: 'right', auto: false, feedback: 'none', clear: true },
      },
      {
        title: 'Clock in the pattern 1, 1, 0, 1',
        md: 'Send the four bits **1, 1, 0, 1** in that order: set **Serial in**, press **Clock pulse**, set the next bit, press again … four times in all. After each edge look at which flip-flop the new bit entered.',
        hint: 'If you make a mistake, press Clear and start again from 0000.',
        check: (s) => s.mode === 'sipo' && s.op === 'right' && s.clocks === 4 && s.bits === '1011',
        apply: { clear: true, op: 'right', feedback: 'none', shiftIn: [1, 1, 0, 1] },
        latch: true,
      },
      {
        title: 'Record the contents after every edge',
        md: 'Use the history table. Read $Q_3Q_2Q_1Q_0$ as a 4-bit binary number and record its **decimal** value after each of the four clock edges.',
        record: [
          { key: 'c1', label: 'SIPO: contents after edge 1', expect: 8, tolerance: 0 },
          { key: 'c2', label: 'SIPO: contents after edge 2', expect: 12, tolerance: 0 },
          { key: 'c3', label: 'SIPO: contents after edge 3', expect: 6, tolerance: 0 },
          { key: 'c4', label: 'SIPO: contents after edge 4', expect: 11, tolerance: 0 },
        ],
      },
      {
        title: 'Where did the first bit go?',
        md: 'Now all four bits are available at once on the parallel outputs.',
        question: {
          type: 'mcq',
          q: 'Which output holds the bit that was sent **first**?',
          choices: ['Q₀ (the far end)', 'Q₃ (next to the serial input)', 'Q₁', 'It has already left the register'],
          answer: 0,
          explain: 'Every edge pushes the bits one place towards Q₀, so the first bit has travelled furthest: after four edges it is in **Q₀**, and the last bit sent sits in Q₃.',
        },
      },
      {
        title: 'Shift the word back out',
        md: 'Switch **Use as** to **SISO**, set **Serial in** to 0 and give **four** more clock pulses. Before each pulse, note the **serial output** (the bit at Q₀ that is about to leave).',
        check: (s) => s.mode === 'siso' && s.op === 'right' && s.Q === 0 && ran(s, '5,2,1,0'),
        apply: { mode: 'siso', op: 'right', feedback: 'none', Q: 11, shiftIn: [0, 0, 0, 0] },
        latch: true,
      },
      {
        title: 'In which order did the bits come out?',
        md: '',
        question: {
          type: 'mcq',
          q: 'The bits 1, 1, 0, 1 went in. In which order did they leave through the serial output?',
          choices: ['1, 1, 0, 1 — first in, first out', '1, 0, 1, 1 — reversed', 'All at the same time', '0, 0, 0, 0'],
          answer: 0,
          explain: 'The first bit in reached Q₀ first, so it is also the first to leave: a shift register is a **first-in, first-out** queue. A receiver at the other end of a wire sees the bits in the order they were sent.',
        },
      },
      {
        title: 'Load a word in parallel',
        md: 'Switch **Use as** to **PISO**: the next edge now does a **parallel load** (S₁S₀ = 11). Set the data switches to $D_3D_2D_1D_0$ = **0110** and press **Clock pulse** once.',
        check: (s) => s.mode === 'piso' && s.D === 6 && s.Q === 6,
        apply: { mode: 'piso', feedback: 'none', D: 6, pulses: 1 },
        latch: true,
      },
      {
        title: 'Serial transfer',
        md: 'From here a PISO register would shift the word out one bit per clock to a receiver.',
        question: {
          type: 'numeric',
          q: 'This 4-bit PISO register sends its word to a SIPO receiver over one wire, using the same clock. How many shift edges does it take until the receiver holds all four bits?',
          answer: 4,
          tolerance: 0,
          explain: 'Each edge moves one bit across the wire into the receiver: **4** edges for 4 bits. At a 1 MHz clock that is 4 µs; in parallel it would take one edge but four wires.',
        },
      },
      {
        title: 'Build a ring counter',
        md: 'Choose **Universal** under *Use as* and set **Feedback** to **Ring** (the serial output goes straight back to the serial input). Load **1000**: data switches 1000, S₁S₀ = 11, one clock pulse. Then select **shift right** (S₁S₀ = 01).',
        check: (s) => s.feedback === 'ring' && s.op === 'right' && s.Q === 8,
        apply: { mode: 'universal', op: 'right', feedback: 'ring', auto: false, Q: 8 },
        latch: true,
      },
      {
        title: 'Clock the ring four times',
        md: 'Give **four** clock pulses and watch the single 1 walk round the ring.',
        check: (s) => s.feedback === 'ring' && ran(s, '4,2,1,8'),
        apply: { mode: 'universal', op: 'right', feedback: 'ring', Q: 8, pulses: 4 },
        latch: true,
      },
      {
        title: 'Record the ring counter',
        md: 'Look at the last four rows of the history table. Record the contents (decimal) after the **second** of your four pulses, and the number of different states before the pattern repeats.',
        record: [
          { key: 'ring2', label: 'Ring: contents after edge 2 (decimal)', expect: 2, tolerance: 0 },
          { key: 'ringN', label: 'Ring: number of states (modulus)', expect: 4, tolerance: 0 },
        ],
      },
      {
        title: 'Twist the ring: a Johnson counter',
        md: 'Set **Feedback** to **Johnson** (the *inverted* serial output goes back in), press **Clear**, and give **eight** clock pulses (or switch the auto clock on for a while and off again).',
        check: (s) => s.feedback === 'johnson' && ran(s, '8,12,14,15,7,3,1,0'),
        apply: { mode: 'universal', op: 'right', feedback: 'johnson', auto: false, clear: true, pulses: 8 },
        latch: true,
      },
      {
        title: 'Record the Johnson counter',
        md: 'Read the history table: the register fills with 1s from the left and then empties again.',
        record: [
          { key: 'j4', label: 'Johnson: contents after edge 4 (decimal)', expect: 15, tolerance: 0 },
          { key: 'jN', label: 'Johnson: number of states (modulus)', expect: 8, tolerance: 0 },
          { key: 'jBits', label: 'Johnson: bits that change at each edge', expect: 1, tolerance: 0 },
        ],
      },
      {
        title: 'Ring or Johnson?',
        md: '',
        question: {
          type: 'mcq',
          q: 'You need a sequencer with 10 steps whose outputs never glitch. How many flip-flops do a ring counter and a Johnson counter need?',
          choices: ['Ring: 10, Johnson: 5', 'Ring: 5, Johnson: 10', 'Both need 4', 'Ring: 10, Johnson: 10'],
          answer: 0,
          explain: 'A ring counter has n states and a Johnson counter 2n states, so 10 and 5 flip-flops. The ring counter needs no decoder at all — each flip-flop output *is* one step. The Johnson counter changes exactly one bit per edge, so the 2-input AND gates that decode its states cannot glitch. A 4-bit binary counter would be smaller, but its decoder can glitch when several bits change at once.',
        },
      },
    ],
    conclusion:
      'You turned four serial bits into a parallel word and back, saw that a shift register is a first-in, first-out queue, loaded a word in parallel, and closed the loop: with straight feedback a single 1 circulates through 4 states (ring counter), with inverted feedback the register fills and empties through 8 states (Johnson counter). The same few flip-flops and multiplexers do all of it — only the control inputs and the feedback change.',
  });

  EL.lab({
    id: 'timing-budget-lab',
    subcategory: 'sequential',
    lesson: 'sequential-timing',
    title: 'The timing budget: minimum clock period, slack and a hold violation',
    level: 'intermediate',
    minutes: 25,
    intro:
      'A flip-flop feeds a block of logic whose result is captured by a second flip-flop. You will find the shortest clock period this path can handle, measure the setup slack at several periods, then add clock skew to create a hold violation — and discover that no clock frequency fixes it, but a little extra delay does.',
    objectives: [
      'Read setup and hold slack from a timing diagram',
      'Find the minimum clock period and the maximum clock frequency of a path',
      'Show that setup slack grows one-for-one with the clock period',
      'Create a hold violation with clock skew and fix it with extra delay in the short path',
    ],
    equipment: ['Two D flip-flops with a block of combinational logic between them', 'Adjustable clock generator', 'Adjustable clock-buffer delay (skew)', 'Timing-diagram view'],
    sim: { id: 'timing-budget', params: {} },
    steps: [
      {
        title: 'A comfortable path',
        md: 'Set the clock period to **10 ns**, $t_{cq}$ = **1 ns**, the longest logic path to **6 ns**, the shortest to **2 ns**, $t_{su}$ = **1 ns**, $t_h$ = **0.5 ns** and the skew to **0** (the preset *A comfortable path* does all of this).',
        check: { all: [
          { key: 'T', op: 'approx', value: 10, tol: 0.05 }, { key: 'tcq', op: 'approx', value: 1, tol: 0.05 }, { key: 'tlmax', op: 'approx', value: 6, tol: 0.05 },
          { key: 'tlmin', op: 'approx', value: 2, tol: 0.05 }, { key: 'tsu', op: 'approx', value: 1, tol: 0.05 }, { key: 'th', op: 'approx', value: 0.5, tol: 0.05 }, { key: 'skew', op: 'approx', value: 0, tol: 0.05 },
        ] },
        apply: { T: 10, tcq: 1, tlmax: 6, tlmin: 2, tsu: 1, th: 0.5, skew: 0 },
      },
      {
        title: 'Read both slacks',
        md: 'In the timing diagram, the green bracket below the rows is the setup slack (from the slow data’s arrival to the start of the setup window); the bracket on the D row is the hold slack (from the end of the hold window to the fast data’s arrival). Record both.',
        record: [
          { key: 'su10', label: 'Setup slack at T = 10 ns', unit: 'ns', expect: 2, tolerance: 0.03 },
          { key: 'ho10', label: 'Hold slack', unit: 'ns', expect: 2.5, tolerance: 0.03 },
        ],
      },
      {
        title: 'Find the minimum clock period',
        md: 'Shorten the clock period step by step until the setup slack is exactly **0**.',
        check: (s) => Math.abs(s.T - 8) < 0.06 && Math.abs(s.tlmax - 6) < 0.06 && Math.abs(s.skew) < 0.06,
        apply: { T: 8 },
      },
      {
        title: 'Record T_min and f_max',
        md: 'The readouts show the same result. Record the minimum period and the corresponding maximum clock frequency.',
        record: [
          { key: 'Tmin', label: 'Minimum clock period', unit: 'ns', expect: 8, tolerance: 0.02 },
          { key: 'fmax', label: 'Maximum clock frequency', unit: 'MHz', expect: 125, tolerance: 0.02 },
        ],
      },
      {
        title: 'One nanosecond too fast',
        md: 'Set the clock period to **7 ns** and watch the slow data front arrive after the setup window has started.',
        check: (s) => Math.abs(s.T - 7) < 0.06 && !s.setupOK,
        apply: { T: 7 },
        question: {
          type: 'numeric',
          q: 'What is the setup slack now?',
          answer: -1,
          unit: 'ns',
          tolerance: 0.02,
          explain: '7 − (1 + 6 + 1) = **−1 ns**: the data arrives 1 ns too late. FF₂ may capture the old value or go metastable.',
        },
      },
      {
        title: 'Slack against clock period',
        md: 'Set the period to **9, 10, 12 and 15 ns** in turn and record the setup slack for each (type the period too).',
        record: [
          { key: 'Ta', label: 'Clock period, reading 1', unit: 'ns', expect: 9, tolerance: 0.01 },
          { key: 'Sa', label: 'Setup slack at 9 ns', unit: 'ns', expect: 1, tolerance: 0.03 },
          { key: 'Tb', label: 'Clock period, reading 2', unit: 'ns', expect: 10, tolerance: 0.01 },
          { key: 'Sb', label: 'Setup slack at 10 ns', unit: 'ns', expect: 2, tolerance: 0.03 },
          { key: 'Tc', label: 'Clock period, reading 3', unit: 'ns', expect: 12, tolerance: 0.01 },
          { key: 'Sc', label: 'Setup slack at 12 ns', unit: 'ns', expect: 4, tolerance: 0.03 },
          { key: 'Td', label: 'Clock period, reading 4', unit: 'ns', expect: 15, tolerance: 0.01 },
          { key: 'Sd', label: 'Setup slack at 15 ns', unit: 'ns', expect: 7, tolerance: 0.03 },
        ],
      },
      {
        title: 'Your results',
        md: 'Your four points lie on a straight line with a slope of 1: every extra nanosecond of clock period is one more nanosecond of slack.',
        table: { rows: [['T = 9 ns', 'Sa', 'ns'], ['T = 10 ns', 'Sb', 'ns'], ['T = 12 ns', 'Sc', 'ns'], ['T = 15 ns', 'Sd', 'ns']] },
        plot: { x: ['Ta', 'Tb', 'Tc', 'Td'], y: ['Sa', 'Sb', 'Sc', 'Sd'], xLabel: 'clock period T (ns)', yLabel: 'setup slack (ns)', fit: false },
        question: {
          type: 'numeric',
          q: 'Extend the line down to zero slack. At which clock period does it cross the axis?',
          answer: 8,
          unit: 'ns',
          tolerance: 0.02,
          explain: 'Slack = T − 8 ns, so it is zero at **T = 8 ns** — the minimum period you found before. Below it the slack is negative.',
        },
      },
      {
        title: 'Delay the clock at FF₂',
        md: 'Set the period back to **10 ns** and the clock skew to **+3 ns**: the clock now reaches the capturing flip-flop 3 ns after the launching one (as if it went through a long clock buffer).',
        check: (s) => Math.abs(s.T - 10) < 0.06 && Math.abs(s.skew - 3) < 0.06,
        apply: { T: 10, skew: 3 },
      },
      {
        title: 'Record the new slacks',
        md: 'One slack got better, the other worse.',
        record: [
          { key: 'suSk', label: 'Setup slack with 3 ns skew', unit: 'ns', expect: 5, tolerance: 0.03 },
          { key: 'hoSk', label: 'Hold slack with 3 ns skew', unit: 'ns', expect: -0.5, tolerance: 0.05 },
        ],
      },
      {
        title: 'Try a slow clock',
        md: 'Set the clock period to **20 ns** — a very slow clock. Look at the hold slack.',
        check: (s) => s.T >= 19.9 && Math.abs(s.skew - 3) < 0.06,
        apply: { T: 20 },
        question: {
          type: 'mcq',
          q: 'What happened to the hold violation when the clock was slowed down from 10 ns to 20 ns?',
          choices: ['Nothing — the hold slack is still −0.5 ns', 'It disappeared', 'It got worse', 'It turned into a setup violation'],
          answer: 0,
          explain: 'The hold check compares the earliest arrival of new data with the end of the hold window after the **same** edge. The clock period is not part of it, so no clock frequency can fix a hold violation.',
        },
      },
      {
        title: 'Fix it with extra delay',
        md: 'Keep the skew at 3 ns. Make the **shortest** logic path slower, as if you added buffers to it: raise it from 2 ns to **3 ns** and watch the hold slack turn positive.',
        check: (s) => Math.abs(s.skew - 3) < 0.06 && s.holdOK && s.tlmin >= 2.95 && s.setupOK,
        apply: { tlmin: 3 },
        latch: true,
      },
      {
        title: 'Record the fix',
        md: 'Record the hold slack with the shortest path at 3 ns.',
        record: [{ key: 'hoFix', label: 'Hold slack after the fix', unit: 'ns', expect: 0.5, tolerance: 0.03 }],
      },
      {
        title: 'Why not speed up the long path instead?',
        md: '',
        question: {
          type: 'multi',
          q: 'Which changes would also have removed this hold violation? Select all that apply.',
          choices: [
            'Reducing the clock skew to 0',
            'Using flip-flops with a longer minimum clock-to-Q delay',
            'Halving the clock frequency',
            'Making the longest logic path faster',
          ],
          answer: [0, 1],
          explain: 'Hold slack = $t_{cq,min} + t_{logic,min} − t_h − t_{skew}$. Less skew or a slower minimum clock-to-Q both help. The clock frequency and the *longest* path only appear in the setup check.',
        },
      },
    ],
    conclusion:
      'You measured the setup slack of a register-to-register path, found its minimum period of 8 ns (125 MHz), and saw the slack grow one-for-one with the clock period. Clock skew of 3 ns gave the slow path 3 ns more — but pushed the fast path into a hold violation that stayed at −0.5 ns at any clock frequency. Only extra delay in the short path (or less skew) fixed it. Timing tools do exactly these checks on every path of a chip, and insert delay buffers wherever a hold check fails.',
  });
})();
