/* Guided labs: Booth’s algorithm register by register, and finding and correcting errors with a Hamming (7,4) / SEC-DED code. */
(function () {
  'use strict';
  const EL = window.EL;

  /* ------------------------------------------------------------ Booth's algorithm */
  const isB = (s, n, M, Q) => s.n === n && s.M === M && s.Q === Q;
  EL.lab({
    id: 'booth-multiplier-lab',
    subcategory: 'numbers',
    lesson: 'binary-multiply-divide',
    title: 'Booth’s algorithm, register by register',
    level: 'intermediate',
    minutes: 25,
    intro:
      'With the Booth multiplier stepper you will multiply a positive by a negative number one cycle at a time, recording the A register and the bit Q₋₁ after every arithmetic shift. Then you will switch to 8 bits and count how many additions and subtractions different multipliers cost: a long run of 1s, and the worst case, alternating bits.',
    objectives: [
      'Apply the Booth rule (10 → subtract M, 01 → add M, 00/11 → shift only) cycle by cycle',
      'Follow the arithmetic shift of A:Q:Q₋₁ and see the sign bit of A being copied',
      'Read a signed 2n-bit product from A:Q without any sign correction',
      'Compare the number of operations of Booth’s algorithm and plain shift-and-add for different multipliers',
    ],
    equipment: ['Booth multiplier stepper (4, 6 or 8 bits) with registers A, Q, Q₋₁, M and a cycle log', 'Pencil and paper'],
    sim: { id: 'booth-multiplier', params: { n: 4, M: 7, Q: -3 } },
    steps: [
      {
        title: 'Load 7 × (−3)',
        md: 'Choose **4 bits**, set the multiplicand **M = 7** (`0111`) and the multiplier **Q = −3** (`1101`), and press **Reset**. A starts at `0000` and Q₋₁ at 0.',
        check: (s) => isB(s, 4, 7, -3) && s.frame === 0,
        apply: { n: 4, M: 7, Q: -3, reset: true },
        question: {
          type: 'mcq',
          q: 'The first cycle looks at the pair Q₀ Q₋₁ = 1 0. What does it do before shifting?',
          choices: ['A ← A − M (a run of 1s starts)', 'A ← A + M (a run of 1s ends)', 'Nothing, it only shifts', 'It adds M twice'],
          answer: 0,
          explain: 'q₀ = 1 and Q₋₁ = 0: bit 0 is the first 1 of a run, so Booth **subtracts** M. A = 0000 − 0111 = `1001` (−7).',
        },
      },
      {
        title: 'Cycle 1',
        md: 'Press **Step ▶** until the end of cycle 1 (examine, subtract, shift). Watch the shift: every bit of A:Q:Q₋₁ moves one place right, and the sign bit of A is copied into the new top bit.',
        check: (s) => isB(s, 4, 7, -3) && s.cycle === 1 && s.phase === 'shift',
        apply: { n: 4, M: 7, Q: -3, cycle: 1 },
        latch: true,
        record: [
          { key: 'A1', label: 'A after cycle 1, as a signed number', expect: -4, tolerance: 0 },
          { key: 'q1c1', label: 'Q₋₁ after cycle 1', expect: 1, tolerance: 0 },
        ],
      },
      {
        title: 'Cycle 2',
        md: 'Step through cycle 2. The pair is now Q₀ Q₋₁ = 0 1: the run of 1s that started at bit 0 has ended.',
        check: (s) => isB(s, 4, 7, -3) && s.cycle === 2 && s.phase === 'shift',
        apply: { n: 4, M: 7, Q: -3, cycle: 2 },
        latch: true,
        record: [{ key: 'A2', label: 'A after cycle 2, as a signed number', expect: 1, tolerance: 0 }],
      },
      {
        title: 'Cycle 3',
        md: 'Step through cycle 3. Bits 2 and 3 of the multiplier are both 1: a new run starts here.',
        check: (s) => isB(s, 4, 7, -3) && s.cycle === 3 && s.phase === 'shift',
        apply: { n: 4, M: 7, Q: -3, cycle: 3 },
        latch: true,
        record: [{ key: 'A3', label: 'A after cycle 3, as a signed number', expect: -3, tolerance: 0 }],
      },
      {
        title: 'Cycle 4 and the product',
        md: 'Step through the last cycle (or press **Finish**). Read the 8-bit product from A:Q.',
        check: (s) => isB(s, 4, 7, -3) && s.done,
        apply: { n: 4, M: 7, Q: -3, finish: true },
        latch: true,
        record: [
          { key: 'A4', label: 'A after cycle 4, as a signed number', expect: -2, tolerance: 0 },
          { key: 'P73', label: 'Product A:Q, as a signed number', expect: -21, tolerance: 0 },
          { key: 'ops73', label: 'Additions + subtractions made', expect: 3, tolerance: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'In cycle 4 the pair was 1 1 and nothing was added, although the run of 1s in bits 2–3 never “ended”. Why is the product still right?',
          choices: [
            'The top bit has weight −2³; a run that reaches the sign bit is worth −2² and needs only its subtraction',
            'Booth’s algorithm adds M once more after the last cycle',
            'The error is cancelled by the arithmetic shift',
            'It is not right: the product has to be corrected afterwards',
          ],
          answer: 0,
          explain: 'In two’s complement 1101 = −8 + 4 + 1 = −3. Booth recodes it as −1 (bit 0) + 2 (bit 1) − 4 (bit 2) = −3: the run in bits 2–3 together with the sign weight is just −2². That is why Booth needs **no** sign correction.',
        },
      },
      {
        title: 'Both numbers negative',
        md: 'Set **M = −7** and **Q = −6** (still 4 bits) and run to the end.',
        check: (s) => isB(s, 4, -7, -6) && s.done,
        apply: { n: 4, M: -7, Q: -6, finish: true },
        record: [{ key: 'P76', label: 'Product A:Q, as a signed number', expect: 42, tolerance: 0 }],
        question: {
          type: 'text',
          q: 'Which 8-bit pattern does A:Q hold?',
          answer: ['0010 1010', '00101010', '101010'],
          explain: '42 = 32 + 8 + 2 = **0010 1010**. The two negative operands needed no special handling.',
        },
      },
      {
        title: 'A long run of 1s',
        md: 'Switch to **8 bits**. Set **M = 3** and **Q = 120** (`0111 1000`) and press **Finish**. Read **additions/subtractions so far** under the registers, and the log.',
        check: (s) => isB(s, 8, 3, 120) && s.done,
        apply: { n: 8, M: 3, Q: 120, finish: true },
        record: [
          { key: 'P120', label: 'Product 3 × 120', expect: 360, tolerance: 0 },
          { key: 'ops120', label: 'Additions + subtractions made', expect: 2, tolerance: 0 },
        ],
        question: {
          type: 'numeric',
          q: 'How many additions would a plain shift-and-add multiplier make for the same multiplier `0111 1000`?',
          answer: 4,
          tolerance: 0,
          explain: 'Shift-and-add adds M once for every 1 bit: **4** additions. Booth subtracts at the start of the run (cycle 4) and adds at its end (cycle 8): 120 = 128 − 8.',
        },
      },
      {
        title: 'The worst case: alternating bits',
        md: 'Keep 8 bits and M = 3, and set **Q = 85** (`0101 0101`). Press **Finish**.',
        check: (s) => isB(s, 8, 3, 85) && s.done,
        apply: { n: 8, M: 3, Q: 85, finish: true },
        record: [
          { key: 'P85', label: 'Product 3 × 85', expect: 255, tolerance: 0 },
          { key: 'ops85', label: 'Additions + subtractions made', expect: 8, tolerance: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'What does this show about plain radix-2 Booth recoding?',
          choices: [
            'Isolated 1s cost two operations each, so it can be slower than shift-and-add; it only pays off on runs of 1s',
            'It always needs fewer operations than shift-and-add',
            'It cannot multiply by odd numbers',
            'The number of operations depends on M, not on Q',
          ],
          answer: 0,
          explain: 'Every bit pair of 0101 0101 is 10 or 01, so all 8 cycles add or subtract, against 4 additions for shift-and-add. Its real advantages are signed operands without correction and cheap runs of 1s; faster multipliers use radix-4 (modified) Booth recoding, which never needs more than n/2 operations.',
        },
      },
      {
        title: 'Your results',
        md: 'The A register after each cycle of 7 × (−3), and the operation counts:',
        table: {
          rows: [
            ['A after cycle 1 (pair 10: A − M, shift)', 'A1', ''],
            ['A after cycle 2 (pair 01: A + M, shift)', 'A2', ''],
            ['A after cycle 3 (pair 10: A − M, shift)', 'A3', ''],
            ['A after cycle 4 (pair 11: shift only)', 'A4', ''],
            ['Product 7 × (−3)', 'P73', ''],
            ['Product (−7) × (−6)', 'P76', ''],
            ['Operations for Q = 0111 1000', 'ops120', ''],
            ['Operations for Q = 0101 0101', 'ops85', ''],
          ],
        },
      },
    ],
    conclusion:
      'Booth’s algorithm examines the multiplier bit pairs Q₀ Q₋₁ and subtracts M where a run of 1s begins, adds M where it ends and otherwise only shifts A:Q:Q₋₁ arithmetically to the right. Because the shift keeps the sign of A and the recoding uses the negative weight of the top bit, signed operands give the right 2n-bit product without any correction. A run of 1s costs two operations whatever its length, but isolated 1s cost two each — the reason faster multipliers use radix-4 recoding.',
  });

  /* ------------------------------------------------------------ Hamming / SEC-DED */
  const isH = (s, sec, flips) => s.data === '1001' && s.secded === sec && s.flipped.join(',') === flips.join(',');
  EL.lab({
    id: 'hamming-correction-lab',
    subcategory: 'numbers',
    lesson: 'error-correcting-codes',
    title: 'Hamming code: find the error, fix the error',
    level: 'intermediate',
    minutes: 25,
    intro:
      'You will send four data bits through a channel that you can disturb yourself. With one flipped bit the three parity checks of the Hamming (7,4) code point straight at it; with two flipped bits the plain code goes wrong, and you will see how one extra parity bit (SEC-DED) turns the wrong “correction” into a reported error.',
    objectives: [
      'Encode a data word into a Hamming (7,4) code word',
      'Record the three checks and the syndrome for single errors in data and parity bits',
      'Show that a double error misleads the plain (7,4) decoder',
      'Explain how the overall parity bit of SEC-DED tells single and double errors apart',
    ],
    equipment: ['Hamming (7,4) / SEC-DED encoder, channel and decoder with clickable bits', 'Pencil and paper'],
    sim: { id: 'hamming-74', params: { data: '1001', secded: false, flip: [] } },
    steps: [
      {
        title: 'Encode 1001',
        md: 'Choose the **(7,4)** code, set the data bits to **1001** (click the data cells) and press **Clear errors**. The encoder places the data in positions 3, 5, 6 and 7 and works out p₁, p₂ and p₄.',
        check: (s) => isH(s, false, []),
        apply: { secded: false, data: '1001', clear: true },
        question: {
          type: 'text',
          q: 'Which 7-bit code word p₁ p₂ d₃ p₄ d₅ d₆ d₇ is sent?',
          answer: ['0011001', '001 1001', '0011 001'],
          explain: 'p₁ = d₃ ⊕ d₅ ⊕ d₇ = 1 ⊕ 0 ⊕ 1 = 0, p₂ = d₃ ⊕ d₆ ⊕ d₇ = 1 ⊕ 0 ⊕ 1 = 0, p₄ = d₅ ⊕ d₆ ⊕ d₇ = 0 ⊕ 0 ⊕ 1 = 1: **0011001**.',
        },
      },
      {
        title: 'Flip a data bit',
        md: 'Click bit **6** (d₆) in the received word to flip it. Watch the three checks run and read the syndrome.',
        check: (s) => isH(s, false, [6]),
        apply: { secded: false, data: '1001', flip: [6] },
        record: [
          { key: 'c1a', label: 'Check c₁', expect: 0, tolerance: 0 },
          { key: 'c2a', label: 'Check c₂', expect: 1, tolerance: 0 },
          { key: 'c4a', label: 'Check c₄', expect: 1, tolerance: 0 },
          { key: 'syn6', label: 'Syndrome c₄c₂c₁ as a decimal number', expect: 6, tolerance: 0 },
        ],
      },
      {
        title: 'Does the correction work?',
        md: 'Look at the corrected word and the delivered data.',
        question: {
          type: 'tf',
          q: 'The decoder flips bit 6 back and delivers the data 1001 that was sent.',
          answer: true,
          explain: 'Position 6 = 110₂ is checked by c₂ and c₄ but not by c₁, so exactly those two checks fail and the syndrome 110₂ = 6 names the bit. Flipping it back restores 0011001 and the data **1001**.',
        },
      },
      {
        title: 'Flip a parity bit',
        md: 'Click bit 6 again to undo it, then flip bit **4** (p₄) instead.',
        check: (s) => isH(s, false, [4]),
        apply: { secded: false, data: '1001', flip: [4] },
        record: [{ key: 'syn4', label: 'Syndrome as a decimal number', expect: 4, tolerance: 0 }],
        question: {
          type: 'mcq',
          q: 'Which data does the decoder deliver now?',
          choices: ['1001: only a check bit was hit, and it is corrected too', '0001', '1101', 'None: parity-bit errors cannot be found'],
          answer: 0,
          explain: 'Only c₄ fails, so the syndrome is 100₂ = 4: the decoder corrects p₄. The data bits were never touched, so it delivers **1001**.',
        },
      },
      {
        title: 'Flip bit 1',
        md: 'Undo bit 4 and flip bit **1** (p₁).',
        check: (s) => isH(s, false, [1]),
        apply: { secded: false, data: '1001', flip: [1] },
        record: [{ key: 'syn1', label: 'Syndrome as a decimal number', expect: 1, tolerance: 0 }],
      },
      {
        title: 'Two errors in the plain code',
        md: 'Now flip **two** bits: undo bit 1 and flip bits **2** and **5**.',
        check: (s) => isH(s, false, [2, 5]),
        apply: { secded: false, data: '1001', flip: [2, 5] },
        record: [{ key: 'syn25', label: 'Syndrome as a decimal number', expect: 7, tolerance: 0 }],
        question: {
          type: 'mcq',
          q: 'What does the (7,4) decoder do with this word?',
          choices: [
            'It “corrects” bit 7, which was right, and delivers wrong data (1100)',
            'It corrects both bits 2 and 5',
            'It reports a double error',
            'It finds no error',
          ],
          answer: 0,
          explain: 'The syndrome is the XOR of the two positions: 2 ⊕ 5 = 010 ⊕ 101 = 111 = 7. A single-error-correcting code has no way to know that two bits flipped, so it flips bit 7 and the data becomes **1100** — three bits wrong instead of two.',
        },
      },
      {
        title: 'Switch on SEC-DED',
        md: 'Keep bits 2 and 5 flipped and choose the **SEC-DED** code. An overall parity bit p₀ over all seven bits is added in position 0.',
        check: (s) => isH(s, true, [2, 5]),
        apply: { secded: true, data: '1001', flip: [2, 5] },
        record: [
          { key: 'syn25s', label: 'Syndrome as a decimal number', expect: 7, tolerance: 0 },
          { key: 'ov25', label: 'Overall parity check P (0 = passes)', expect: 0, tolerance: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'Syndrome ≠ 0 but the overall parity check passes. What does the SEC-DED decoder conclude?',
          choices: ['A double error: it reports it and corrects nothing', 'A single error at position 7', 'No error', 'An error in p₀ only'],
          answer: 0,
          explain: 'Two flipped bits leave the total parity even, so P = 0, while the syndrome shows that something is wrong. Only an even number of errors (at least two) does that: **double error detected**.',
        },
      },
      {
        title: 'A single error with SEC-DED',
        md: 'Clear the errors and flip only bit **6** again.',
        check: (s) => isH(s, true, [6]),
        apply: { secded: true, data: '1001', flip: [6] },
        record: [
          { key: 'syn6s', label: 'Syndrome as a decimal number', expect: 6, tolerance: 0 },
          { key: 'ov6', label: 'Overall parity check P', expect: 1, tolerance: 0 },
        ],
      },
      {
        title: 'Hit the extra parity bit',
        md: 'Undo bit 6 and flip bit **0** (the overall parity bit p₀).',
        check: (s) => isH(s, true, [0]),
        apply: { secded: true, data: '1001', flip: [0] },
        record: [
          { key: 'syn0', label: 'Syndrome as a decimal number', expect: 0, tolerance: 0 },
          { key: 'ov0', label: 'Overall parity check P', expect: 1, tolerance: 0 },
        ],
        question: {
          type: 'mcq',
          q: 'Syndrome = 0 and P = 1. What happened?',
          choices: ['Only p₀ itself was flipped; the data is fine', 'Bit 0 of the data was flipped', 'A double error', 'Three errors'],
          answer: 0,
          explain: 'All three Hamming checks pass, so bits 1 … 7 are right; only the total parity is odd. The one bit outside the checks is **p₀** itself.',
        },
      },
      {
        title: 'Three errors',
        md: 'Back to the **(7,4)** code: flip bits **3, 5 and 6** together.',
        check: (s) => isH(s, false, [3, 5, 6]),
        apply: { secded: false, data: '1001', flip: [3, 5, 6] },
        record: [{ key: 'syn356', label: 'Syndrome as a decimal number', expect: 0, tolerance: 0 }],
        question: {
          type: 'mcq',
          q: 'The syndrome is 0, yet three bits are wrong. Why?',
          choices: [
            '0011001 with bits 3, 5, 6 flipped is another valid code word: the minimum distance of the code is 3',
            'The decoder is broken',
            'Errors in data bits are never detected',
            'Three errors always cancel out in any code',
          ],
          answer: 0,
          explain: '3 ⊕ 5 ⊕ 6 = 011 ⊕ 101 ⊕ 110 = 000. The received 0001111 is itself a code word (data 0111), so no check can fail. A code with d_min = 3 corrects 1 error or detects 2, but not 3.',
        },
      },
      {
        title: 'Your results',
        md: 'Syndromes and overall parity for the errors you injected into the code word 0011001:',
        table: {
          rows: [
            ['(7,4), bit 6 flipped: syndrome', 'syn6', ''],
            ['(7,4), bit 4 flipped: syndrome', 'syn4', ''],
            ['(7,4), bit 1 flipped: syndrome', 'syn1', ''],
            ['(7,4), bits 2 and 5 flipped: syndrome', 'syn25', ''],
            ['SEC-DED, bits 2 and 5: overall parity P', 'ov25', ''],
            ['SEC-DED, bit 6: overall parity P', 'ov6', ''],
            ['SEC-DED, p₀ flipped: syndrome', 'syn0', ''],
            ['(7,4), bits 3, 5, 6 flipped: syndrome', 'syn356', ''],
          ],
        },
      },
    ],
    conclusion:
      'In a Hamming (7,4) code each parity bit checks the positions whose number has a particular binary digit set, so the failed checks spell out the position of a single wrong bit — the syndrome — whether it is a data bit or a check bit. Two errors give the XOR of their positions and mislead the decoder; three can even give another valid code word. Adding one overall parity bit (SEC-DED, minimum distance 4) separates the cases: syndrome ≠ 0 with odd parity is a correctable single error, syndrome ≠ 0 with even parity is a reported double error.',
  });
})();
