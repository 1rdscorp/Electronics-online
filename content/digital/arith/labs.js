/* Guided labs for fast adders and multipliers, and for floating-point numbers. */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.arithKit;

  /* ------------------------------------------------------------------ adder delay lab */
  EL.lab({
    id: 'adder-delay-lab',
    subcategory: 'combinational',
    lesson: 'fast-adders',
    title: 'Racing adders: ripple carry against carry lookahead',
    level: 'intermediate',
    minutes: 25,
    intro:
      'A ripple-carry adder and a carry-lookahead adder get the same worst-case addition at the same moment. You will time both for 4, 8 and 16 bits, plot the delay against the width, and compare two ways of joining lookahead blocks. Every gate counts as one gate delay τ.',
    objectives: [
      'Measure the worst-case delay of ripple-carry and carry-lookahead adders of several widths',
      'Show by a plot that ripple delay grows in proportion to the number of bits',
      'Explain why multi-level lookahead grows only slowly with the width',
      'Compare lookahead blocks joined by a rippling carry with a lookahead tree',
    ],
    equipment: ['Gate-level ripple-carry adder and carry-lookahead adder side by side', 'Pencil and paper'],
    sim: { id: 'carry-race', params: { n: 4, mode: 'tree' } },
    steps: [
      {
        title: 'Four bits, worst case',
        md: 'Choose **Bits n = 4**, lookahead groups joined by a **lookahead tree**, and press **Worst case**: the inputs change from 0 + 0 to 1111 + 0001, so a carry is born in bit 0 and must reach the top. Wait until both adders have settled (both timeline bars end).',
        check: { all: [{ key: 'n', op: 'eq', value: 4 }, { key: 'mode', op: 'eq', value: 'tree' }, { key: 'worst', op: 'eq', value: true }, { key: 'done', op: 'eq', value: true }] },
        apply: { n: 4, mode: 'tree', worst: true, t: 'end' },
        hint: 'The bit-width and grouping buttons are under the simulator; *Worst case* is in the Inputs group. *Replay* runs the race again.',
        record: [
          { key: 'R4', label: 'Ripple-carry delay, 4 bits', unit: 'τ', expect: 8, tolerance: 0, tolAbs: 0.2 },
          { key: 'C4', label: 'Carry-lookahead delay, 4 bits', unit: 'τ', expect: 4, tolerance: 0, tolAbs: 0.2 },
        ],
      },
      {
        title: 'Eight bits',
        md: 'Switch to **8 bits**, keep the lookahead tree and press **Worst case** again. Record both delays once the race is over.',
        check: { all: [{ key: 'n', op: 'eq', value: 8 }, { key: 'mode', op: 'eq', value: 'tree' }, { key: 'worst', op: 'eq', value: true }, { key: 'done', op: 'eq', value: true }] },
        apply: { n: 8, mode: 'tree', worst: true, t: 'end' },
        record: [
          { key: 'R8', label: 'Ripple-carry delay, 8 bits', unit: 'τ', expect: 16, tolerance: 0, tolAbs: 0.2 },
          { key: 'C8', label: 'Carry-lookahead delay, 8 bits', unit: 'τ', expect: 7, tolerance: 0, tolAbs: 0.2 },
        ],
      },
      {
        title: 'Sixteen bits',
        md: 'Now **16 bits**, lookahead tree, **Worst case**. Watch the carry front crawl along the ripple adder long after the lookahead adder has finished.',
        check: { all: [{ key: 'n', op: 'eq', value: 16 }, { key: 'mode', op: 'eq', value: 'tree' }, { key: 'worst', op: 'eq', value: true }, { key: 'done', op: 'eq', value: true }] },
        apply: { n: 16, mode: 'tree', worst: true, t: 'end' },
        record: [
          { key: 'R16', label: 'Ripple-carry delay, 16 bits', unit: 'τ', expect: 32, tolerance: 0, tolAbs: 0.2 },
          { key: 'C16', label: 'Carry-lookahead delay, 16 bits', unit: 'τ', expect: 8, tolerance: 0, tolAbs: 0.2 },
        ],
      },
      {
        title: 'Type in the widths',
        md: 'For the plots, record the three widths you used.',
        record: [
          { key: 'N4', label: 'Width of the first adder (bits)', expect: 4, tolerance: 0 },
          { key: 'N8', label: 'Width of the second adder (bits)', expect: 8, tolerance: 0 },
          { key: 'N16', label: 'Width of the third adder (bits)', expect: 16, tolerance: 0 },
        ],
      },
      {
        title: 'Plot the ripple delay',
        md: 'The plot shows the ripple-carry delay against the width, with a straight line through the origin.',
        plot: { x: ['N4', 'N8', 'N16'], y: ['R4', 'R8', 'R16'], xLabel: 'bits n', yLabel: 'ripple delay (τ)' },
        question: {
          type: 'numeric',
          q: 'The points lie on a line through the origin. Extend it: what worst-case delay, in gate delays, do you predict for a 64-bit ripple-carry adder?',
          answer: 128,
          tolerance: 0.02,
          explain: 'The slope is 2 τ per bit (one AND and one OR gate in every carry path), so 64 bits need **128 τ**. Doubling the width doubles the delay.',
        },
      },
      {
        title: 'Plot the lookahead delay',
        md: 'Now the lookahead adder (no fitted line this time).',
        plot: { x: ['N4', 'N8', 'N16'], y: ['C4', 'C8', 'C16'], xLabel: 'bits n', yLabel: 'lookahead delay (τ)', fit: false },
        question: {
          type: 'mcq',
          q: 'Going from 4 to 16 bits multiplied the ripple delay by 4. Why did the lookahead delay only go from 4 τ to 8 τ?',
          choices: [
            'The 16-bit adder has two levels of lookahead; each extra level adds only a few gate delays, however many bits it covers',
            'The lookahead adder uses faster gates',
            'The worst case of the lookahead adder is a different input pattern',
            'Lookahead adders ignore the carry into bit 0',
          ],
          answer: 0,
          explain: 'Four 4-bit blocks report their block generate and propagate to a second-level unit, which sends the carries back down: about 4 τ per level. The number of levels grows with log₄ n, so 64 bits need only one more level.',
        },
      },
      {
        title: 'Blocks with a rippling carry: 16 bits',
        md: 'Keep **16 bits** but choose lookahead groups joined by **carry ripple**: four 4-bit lookahead blocks, with the carry passed from block to block. Press **Worst case** and record the delay of the lookahead adder.',
        check: { all: [{ key: 'n', op: 'eq', value: 16 }, { key: 'mode', op: 'eq', value: 'block' }, { key: 'worst', op: 'eq', value: true }, { key: 'done', op: 'eq', value: true }] },
        apply: { n: 16, mode: 'block', worst: true, t: 'end' },
        record: [{ key: 'B16', label: 'Blocks with rippling carry, 16 bits', unit: 'τ', expect: 10, tolerance: 0, tolAbs: 0.2 }],
      },
      {
        title: 'Blocks with a rippling carry: 8 bits',
        md: 'Switch to **8 bits** (still carry ripple between groups), press **Worst case** and record the lookahead delay again.',
        check: { all: [{ key: 'n', op: 'eq', value: 8 }, { key: 'mode', op: 'eq', value: 'block' }, { key: 'worst', op: 'eq', value: true }, { key: 'done', op: 'eq', value: true }] },
        apply: { n: 8, mode: 'block', worst: true, t: 'end' },
        record: [{ key: 'B8', label: 'Blocks with rippling carry, 8 bits', unit: 'τ', expect: 6, tolerance: 0, tolAbs: 0.2 }],
        question: {
          type: 'mcq',
          q: 'At 8 bits the rippling blocks beat the tree (6 τ against 7 τ), at 16 bits the tree wins (8 τ against 10 τ). Why?',
          choices: [
            'With only two blocks, one 2 τ carry hop between them is quicker than going up and down a second lookahead level; with four blocks the hops add up',
            'The tree uses more gates, which always makes it slower',
            'The rippling blocks skip the generate and propagate signals',
            'The 8-bit tree has no second level',
          ],
          answer: 0,
          explain: 'Each block-to-block hop costs 2 τ, each extra lookahead level about 4 τ. Two blocks need one hop (2 τ); four blocks need three hops (6 τ) — now the level is cheaper. Real designs choose the structure that fits their width.',
        },
      },
      {
        title: 'Your results',
        md: 'Your measurements, in gate delays τ:',
        table: {
          rows: [
            ['Ripple carry, 4 bits', 'R4', 'τ'],
            ['Ripple carry, 8 bits', 'R8', 'τ'],
            ['Ripple carry, 16 bits', 'R16', 'τ'],
            ['Lookahead tree, 4 bits', 'C4', 'τ'],
            ['Lookahead tree, 8 bits', 'C8', 'τ'],
            ['Lookahead tree, 16 bits', 'C16', 'τ'],
            ['Rippling blocks, 8 bits', 'B8', 'τ'],
            ['Rippling blocks, 16 bits', 'B16', 'τ'],
          ],
        },
      },
    ],
    conclusion:
      'Ripple-carry delay grows by 2 τ for every bit, so wide ripple adders are slow. Carry lookahead computes carries from generate and propagate signals in two gate levels; built as a tree of 4-bit units, its delay grows only with the number of levels — 8 τ instead of 32 τ at 16 bits. Joining blocks with a rippling carry sits in between and is the better choice for small widths.',
  });

  /* ------------------------------------------------------------------ multiplier lab */
  EL.lab({
    id: 'multiplier-lab',
    subcategory: 'combinational',
    lesson: 'fast-adders',
    title: 'A shift-and-add multiplier, cycle by cycle',
    level: 'intermediate',
    minutes: 20,
    intro:
      'You will run a sequential multiplier one clock edge at a time: a multiplicand register that shifts left, a multiplier register that shifts right, a product register fed by an adder and a multiplexer, and a three-state control unit. You will follow 13 × 11, then try the largest 4-bit product and an 8-bit multiplication.',
    objectives: [
      'Load the registers of a shift-and-add multiplier and follow the control unit from IDLE to DONE',
      'Predict and record the product register after each clock cycle',
      'Explain why some cycles add and others do not',
      'Relate the number of clock cycles to the width of the multiplier',
    ],
    equipment: ['Shift-and-add multiplier: registers M, Q, P, adder, multiplexer, cycle counter and control unit', 'Pencil and paper'],
    sim: { id: 'shift-add-multiplier', params: { n: 4, A: 13, B: 11, autorun: false } },
    steps: [
      {
        title: 'Load 13 × 11',
        md: 'Keep **4 bits**, set **A = 13** and **B = 11**, press **Start** and give **one clock edge**. The control unit loads M ← A, Q ← B, P ← 0 and moves from IDLE to MUL.',
        check: { all: [{ key: 'n', op: 'eq', value: 4 }, { key: 'A', op: 'eq', value: 13 }, { key: 'B', op: 'eq', value: 11 }, { key: 'state', op: 'eq', value: 'mul' }, { key: 'cycle', op: 'eq', value: 0 }] },
        apply: { n: 4, A: 13, B: 11, cycle: 0 },
        hint: 'Press *Start* once, then *Clock edge ↑* once. If the clock is running (▶), pause it first.',
        record: [
          { key: 'M0', label: 'Multiplicand register M after loading', expect: 13, tolerance: 0 },
          { key: 'Q0', label: 'Multiplier register Q after loading (decimal)', expect: 11, tolerance: 0 },
        ],
      },
      {
        title: 'Predict the first cycle',
        md: 'Look at $Q_0$, the lowest bit of the multiplier register, and at the multiplexer.',
        question: {
          type: 'numeric',
          q: 'What will the product register P hold after the next clock edge?',
          answer: 13,
          tolerance: 0,
          explain: '$Q_0 = 1$ (11 = 1011₂), so the multiplexer passes the adder output P + M = 0 + 13 = **13**.',
        },
      },
      {
        title: 'Cycle 1',
        md: 'Give **one clock edge**. P loads 13, M shifts left (doubles) and Q shifts right.',
        check: { all: [{ key: 'A', op: 'eq', value: 13 }, { key: 'B', op: 'eq', value: 11 }, { key: 'cycle', op: 'eq', value: 1 }] },
        apply: { A: 13, B: 11, cycle: 1 },
        latch: true,
        record: [
          { key: 'P1', label: 'P after cycle 1', expect: 13, tolerance: 0 },
          { key: 'M1', label: 'M after cycle 1', expect: 26, tolerance: 0 },
        ],
      },
      {
        title: 'Cycle 2',
        md: 'Another clock edge. $Q_0$ was 1 again, so P adds the doubled multiplicand.',
        check: { all: [{ key: 'A', op: 'eq', value: 13 }, { key: 'B', op: 'eq', value: 11 }, { key: 'cycle', op: 'eq', value: 2 }] },
        apply: { A: 13, B: 11, cycle: 2 },
        latch: true,
        record: [{ key: 'P2', label: 'P after cycle 2', expect: 39, tolerance: 0 }],
      },
      {
        title: 'Cycle 3',
        md: 'Before you clock, look at $Q_0$ — then give the edge.',
        check: { all: [{ key: 'A', op: 'eq', value: 13 }, { key: 'B', op: 'eq', value: 11 }, { key: 'cycle', op: 'eq', value: 3 }] },
        apply: { A: 13, B: 11, cycle: 3 },
        latch: true,
        record: [{ key: 'P3', label: 'P after cycle 3', expect: 39, tolerance: 0 }],
        question: {
          type: 'mcq',
          q: 'Why did P not change in cycle 3?',
          choices: [
            'Bit 2 of the multiplier is 0, so the multiplexer kept P instead of P + M',
            'The adder was too slow for the clock',
            'M was zero',
            'The control unit skips every third cycle',
          ],
          answer: 0,
          explain: '11 = 1011₂: bit 2 is 0, so the shifted multiplicand 52 = 13 × 4 is not added. Only the shifts happen.',
        },
      },
      {
        title: 'Cycle 4: done',
        md: 'Give the last clock edge. After 4 cycles the counter has used every multiplier bit and the control unit enters **DONE**.',
        check: { all: [{ key: 'A', op: 'eq', value: 13 }, { key: 'B', op: 'eq', value: 11 }, { key: 'done', op: 'eq', value: true }] },
        apply: { A: 13, B: 11, cycle: 4 },
        latch: true,
        record: [{ key: 'P4', label: 'Final product P', expect: 143, tolerance: 0 }],
      },
      {
        title: 'The largest 4-bit product',
        md: 'Set **A = 15** and **B = 15**, press **Start** and clock until the multiplier is done (or press ▶ and let it run).',
        check: { all: [{ key: 'n', op: 'eq', value: 4 }, { key: 'A', op: 'eq', value: 15 }, { key: 'B', op: 'eq', value: 15 }, { key: 'done', op: 'eq', value: true }] },
        apply: { n: 4, A: 15, B: 15, cycle: 4 },
        record: [
          { key: 'P15', label: 'Product 15 × 15', expect: 225, tolerance: 0 },
          { key: 'adds15', label: 'Number of cycles that added M (count the log)', expect: 4, tolerance: 0 },
        ],
        question: {
          type: 'numeric',
          q: 'How many bits does the product register need so that 15 × 15 fits?',
          answer: 8,
          tolerance: 0,
          explain: '225 = 1110 0001₂ needs **8** bits: an n × n-bit product needs 2n bits.',
        },
      },
      {
        title: 'Eight bits',
        md: 'Switch to **8 bits**, set **A = 200** and **B = 155**, press **Start** and run the multiplier to the end.',
        check: { all: [{ key: 'n', op: 'eq', value: 8 }, { key: 'A', op: 'eq', value: 200 }, { key: 'B', op: 'eq', value: 155 }, { key: 'done', op: 'eq', value: true }] },
        apply: { n: 8, A: 200, B: 155, cycle: 8 },
        record: [
          { key: 'P200', label: 'Product 200 × 155', expect: 31000, tolerance: 0 },
          { key: 'cyc8', label: 'Clock cycles after loading', expect: 8, tolerance: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'A 32-bit shift-and-add multiplier and a 32 × 32 array multiplier are compared. Which statement is right?',
          choices: [
            'The sequential one needs 32 clock cycles but only one adder; the array needs about 32² AND gates and 32 × 31 full adders but no clock cycles',
            'Both need 32 clock cycles',
            'The array multiplier needs fewer gates',
            'The sequential multiplier is faster because it uses fewer gates',
          ],
          answer: 0,
          explain: 'The classic trade-off of hardware design: spend gates to save time (array) or spend time to save gates (sequential).',
        },
      },
      {
        title: 'Your results',
        md: 'The product register after each cycle of 13 × 11 (1101 × 1011), and the other products:',
        table: {
          rows: [
            ['after cycle 1 (Q₀ = 1, add 13)', 'P1', ''],
            ['after cycle 2 (Q₀ = 1, add 26)', 'P2', ''],
            ['after cycle 3 (Q₀ = 0, no add)', 'P3', ''],
            ['after cycle 4 (Q₀ = 1, add 104)', 'P4', ''],
            ['15 × 15', 'P15', ''],
            ['200 × 155 (8 bits)', 'P200', ''],
          ],
        },
      },
    ],
    conclusion:
      'A shift-and-add multiplier needs only one adder: each clock cycle it tests one multiplier bit, adds the suitably shifted multiplicand if the bit is 1, and shifts. A three-state control unit with a counter runs it for n cycles. The price is time — n clock cycles per product — which an array multiplier saves by spending n² AND gates and n(n − 1) full adders instead.',
  });

  /* ------------------------------------------------------------------ float lab */
  const F32 = A.FMT.single;
  const ulpS = (x) => 2 ** (Math.floor(Math.log2(x)) - 23);
  EL.lab({
    id: 'float-lab',
    subcategory: 'numbers',
    lesson: 'fixed-floating-point',
    title: 'Inside IEEE 754: fields, rounding and spacing',
    level: 'intermediate',
    minutes: 25,
    intro:
      'With the floating-point explorer you will take numbers apart into sign, exponent and fraction, see how much error storing 0.1 causes, measure how the spacing between floats grows, and visit the edges of the format: the largest number, infinity, the smallest subnormal and NaN.',
    objectives: [
      'Read the sign, the biased exponent and the fraction of single-precision numbers',
      'Measure the rounding error of a number that has no exact binary form',
      'Measure the ULP at several magnitudes and relate it to the exponent',
      'Find the largest, the smallest and the special values of single and half precision',
    ],
    equipment: ['IEEE 754 floating-point explorer (half and single precision)', 'Pencil and paper'],
    sim: { id: 'float-explorer', params: { fmt: 'single', x: 1 } },
    steps: [
      {
        title: 'The number 1',
        md: 'Choose **single precision** and type **1** in the decimal field. Look at the exponent field: 1 = 1.0 × 2⁰.',
        check: { all: [{ key: 'fmt', op: 'eq', value: 'single' }, { key: 'value', op: 'eq', value: 1 }] },
        apply: { fmt: 'single', x: 1 },
        record: [{ key: 'E1', label: 'Stored exponent field E of 1', expect: 127, tolerance: 0 }],
      },
      {
        title: 'Take −6.5 apart',
        md: 'Type **−6.5**. Read the sign bit and the stored exponent field.',
        check: { all: [{ key: 'fmt', op: 'eq', value: 'single' }, { key: 'value', op: 'eq', value: -6.5 }] },
        apply: { fmt: 'single', x: -6.5 },
        record: [
          { key: 'S65', label: 'Sign bit s', expect: 1, tolerance: 0 },
          { key: 'E65', label: 'Exponent field E', expect: 129, tolerance: 0 },
        ],
        question: {
          type: 'text',
          q: 'Which hex pattern does the explorer show for −6.5?',
          answer: A.hexAnswers('C0D00000'),
          explain: '6.5 = 1.101₂ × 2², so s = 1, E = 2 + 127 = 129 = 10000001₂ and f = 101000…: 1100 0000 1101 0000 … = **C0D00000**.',
        },
      },
      {
        title: 'Store 0.1',
        md: 'Type **0.1**. The explorer stores the nearest float and shows the exact value it really holds and the rounding error. Record the error; type powers of ten in e-notation, for example `2.5e-9`.',
        check: { all: [{ key: 'fmt', op: 'eq', value: 'single' }, { key: 'typed', op: 'approx', value: 0.1, tol: 1e-12 }] },
        apply: { fmt: 'single', x: 0.1 },
        record: [{ key: 'err01', label: 'Rounding error for 0.1 (stored − typed)', expect: (s) => s.error, tolerance: 0.02 }],
        question: {
          type: 'mcq',
          q: 'Why can’t single precision store 0.1 exactly?',
          choices: ['0.1 = 1/10 has the factor 5 in its denominator, so its binary fraction repeats forever', '23 fraction bits are too few for any decimal fraction', 'The exponent of 0.1 is negative', 'Single precision only stores integers exactly'],
          answer: 0,
          explain: 'Only fractions with a power-of-two denominator end in binary. 0.1 = 0.000110011…₂ is cut off after 24 significant bits, leaving an error of about 1.5 × 10⁻⁹.',
        },
      },
      {
        title: 'Spacing near 1',
        md: 'Type **1** again and read the spacing to the next float (**1 ULP here**). This is the machine epsilon of single precision. Record it in e-notation (such as `1.5e-7`).',
        check: { all: [{ key: 'fmt', op: 'eq', value: 'single' }, { key: 'value', op: 'eq', value: 1 }] },
        apply: { fmt: 'single', x: 1 },
        record: [{ key: 'U1', label: 'ULP at 1', expect: ulpS(1), tolerance: 0.01 }],
      },
      {
        title: 'Spacing near 1024',
        md: 'Type **1024** and read the ULP.',
        check: { all: [{ key: 'fmt', op: 'eq', value: 'single' }, { key: 'value', op: 'eq', value: 1024 }] },
        apply: { fmt: 'single', x: 1024 },
        record: [{ key: 'U1024', label: 'ULP at 1024', expect: ulpS(1024), tolerance: 0.01 }],
      },
      {
        title: 'Spacing near 2²⁴',
        md: 'Type **16777216** (that is 2²⁴) and read the ULP.',
        check: { all: [{ key: 'fmt', op: 'eq', value: 'single' }, { key: 'value', op: 'eq', value: 16777216 }] },
        apply: { fmt: 'single', x: 16777216 },
        record: [{ key: 'U24', label: 'ULP at 16,777,216', expect: ulpS(16777216), tolerance: 0.01 }],
        question: {
          type: 'tf',
          q: 'Single precision can store the integer 16,777,217 exactly.',
          answer: false,
          explain: 'Between 2²⁴ and 2²⁵ the gap between floats is 2, so 16,777,217 lies exactly halfway between two floats, 16,777,216 and 16,777,218. The tie goes to the one whose last bit is 0: 16,777,216. Try typing 16777217.',
        },
      },
      {
        title: 'How the spacing grows',
        md: 'Compare your three ULP readings.',
        table: { rows: [['ULP at 1', 'U1', ''], ['ULP at 1024 = 2¹⁰', 'U1024', ''], ['ULP at 16,777,216 = 2²⁴', 'U24', '']] },
        question: {
          type: 'mcq',
          q: 'From 1 to 1024 the value grew by 2¹⁰. By what factor did the ULP grow?',
          choices: ['2¹⁰ = 1024: the ULP is proportional to the size of the number (within a factor of 2)', '10', 'It stayed the same', '2²³'],
          answer: 0,
          explain: 'ULP = 2^(e − 23): every step up in the exponent doubles it. The relative spacing ULP/x stays between 2⁻²⁴ and 2⁻²³ — about 7 significant decimal digits everywhere.',
        },
      },
      {
        title: 'The largest single-precision number',
        md: 'Press **max finite** among the special values. The exponent field is 254 (all ones is reserved) and every fraction bit is 1. Record the value in e-notation (such as `3.1e38`).',
        check: { all: [{ key: 'fmt', op: 'eq', value: 'single' }, { key: 'kind', op: 'eq', value: 'normal' }, { key: 'E', op: 'eq', value: 254 }, { key: 'frac', op: 'eq', value: 8388607 }] },
        apply: { fmt: 'single', special: 'max' },
        record: [{ key: 'MAX', label: 'Largest finite value', expect: 3.4028234663852886e38, tolerance: 0.001 }],
      },
      {
        title: 'One step further',
        md: 'Press **Next up ▶**. What comes after the largest finite number?',
        check: { all: [{ key: 'fmt', op: 'eq', value: 'single' }, { key: 'kind', op: 'eq', value: 'inf' }, { key: 'sign', op: 'eq', value: 0 }] },
        apply: { fmt: 'single', special: 'max', step: 1 },
        question: {
          type: 'mcq',
          q: 'Which bit pattern is +∞?',
          choices: ['Sign 0, exponent field all ones, fraction 0', 'All 32 bits 1', 'Sign 0, exponent 254, fraction all ones', 'Exponent field 0 and fraction 0'],
          answer: 0,
          explain: 'E all ones with f = 0 is infinity. With f ≠ 0 the same exponent field means NaN; E = 254 with f all ones is the largest finite number you just saw.',
        },
      },
      {
        title: 'The smallest subnormal',
        md: 'Press **min subnormal**: only the last fraction bit is set and the exponent field is 0. Record its value in e-notation (such as `1.2e-45`).',
        check: { all: [{ key: 'fmt', op: 'eq', value: 'single' }, { key: 'kind', op: 'eq', value: 'subnormal' }, { key: 'code', op: 'eq', value: 1 }] },
        apply: { fmt: 'single', special: 'minsub' },
        record: [{ key: 'MINSUB', label: 'Smallest positive single-precision value', expect: 2 ** -149, tolerance: 0.01 }],
      },
      {
        title: 'Half precision',
        md: 'Switch to **half precision (16-bit)** and press **max finite**.',
        check: { all: [{ key: 'fmt', op: 'eq', value: 'half' }, { key: 'kind', op: 'eq', value: 'normal' }, { key: 'E', op: 'eq', value: 30 }, { key: 'frac', op: 'eq', value: 1023 }] },
        apply: { fmt: 'half', special: 'max' },
        record: [{ key: 'HMAX', label: 'Largest finite half-precision value', expect: 65504, tolerance: 0 }],
      },
      {
        title: '0.1 in half precision',
        md: 'Still in half precision, type **0.1** and record the rounding error (in e-notation, such as `-3.1e-5`).',
        check: { all: [{ key: 'fmt', op: 'eq', value: 'half' }, { key: 'typed', op: 'approx', value: 0.1, tol: 1e-12 }] },
        apply: { fmt: 'half', x: 0.1 },
        record: [{ key: 'herr01', label: 'Rounding error for 0.1 in half precision', expect: (s) => s.error, tolerance: 0.02 }],
        question: {
          type: 'mcq',
          q: 'The error is about 16,000 times larger than in single precision. Why?',
          choices: ['Half precision keeps 11 significant bits instead of 24, so its spacing near 0.1 is 2¹³ times wider', 'Half precision has no hidden bit', 'Half precision rounds by truncation', 'The exponent bias is smaller'],
          answer: 0,
          explain: 'Each bit fewer doubles the gap between neighbors: 24 − 11 = 13 bits fewer means gaps 2¹³ ≈ 8000 times wider, and the error of one particular number can be anything up to half a gap.',
        },
      },
      {
        title: 'Not a number',
        md: 'Press **NaN**. Its exponent field is all ones and its fraction is not zero.',
        check: { all: [{ key: 'kind', op: 'eq', value: 'nan' }] },
        apply: { special: 'nan' },
        question: {
          type: 'tf',
          q: 'In IEEE 754 arithmetic, comparing a NaN with itself (NaN = NaN) gives “true”.',
          answer: false,
          explain: 'NaN is unordered: it is not equal to anything, not even itself. Programs use exactly this to test for NaN (x ≠ x is true only for NaN).',
        },
      },
      {
        title: 'Your results',
        md: 'Your readings:',
        table: {
          rows: [
            ['E for 1 (= 0 + 127)', 'E1', ''],
            ['E for −6.5', 'E65', ''],
            ['error storing 0.1 (single)', 'err01', ''],
            ['error storing 0.1 (half)', 'herr01', ''],
            ['largest single', 'MAX', ''],
            ['smallest positive single', 'MINSUB', ''],
            ['largest half', 'HMAX', ''],
          ],
        },
      },
    ],
    conclusion:
      'A float is a sign, a biased exponent and a fraction with a hidden 1. Decimal fractions like 0.1 are rounded, with an error below half an ULP; the ULP doubles with each power of two, so floats keep about 7 significant digits (single) at every size. The exponent field’s extremes hold the special values: zeros and subnormals at E = 0, infinities and NaN at E all ones.',
  });
})();
