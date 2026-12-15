/* Number systems — lesson: Binary multiplication and division (paper methods, shifts, Booth’s algorithm,
 * restoring and non-restoring division, hexadecimal arithmetic). Register tables are computed by EL.num2Kit,
 * the same code the steppers run, so the lesson and the sims always agree. */
(function () {
  'use strict';
  const N = EL.num2Kit;
  const S = EL.logic2Kit.svg;
  const b = N.bits;
  const sgn = (v) => (v > 0 ? '+' + v : N.minus(v));
  const code = (s) => '`' + s + '`';

  /** Booth register table: one row for each add/subtract and one for each shift. */
  function boothRows(M, Q, n) {
    const r = N.booth(M, Q, n);
    const rows = [['load', '—', 'A ← 0, Q ← ' + sgn(Q) + ', Q₋₁ ← 0', code(b(0, n)), code(b(Q, n)), '0']];
    r.cycles.forEach((c) => {
      if (c.op !== 'none') rows.push([String(c.k), c.pair, c.op === 'add' ? 'A ← A + M' : 'A ← A − M', code(b(c.afterOp.A, n)), code(b(c.afterOp.Q, n)), String(c.afterOp.q1)]);
      rows.push([c.op === 'none' ? String(c.k) : '', c.op === 'none' ? c.pair : '', c.op === 'none' ? 'shift only' : 'shift right', code(b(c.after.A, n)), code(b(c.after.Q, n)), String(c.after.q1)]);
    });
    return rows;
  }
  /** Division register table for restoring or non-restoring division. */
  function divRows(X, D, n, mode) {
    const r = N.divide(X, D, n, mode);
    const a = (v) => code(b(v, n + 1)) + ' (' + sgn(v) + ')';
    const rows = [['load', 'A ← 0, Q ← ' + X + ', M ← ' + D, a(0), code(b(X, n))]];
    r.cycles.forEach((c) => {
      const q = b(c.shifted.Q, n).slice(0, n - 1) + '?';
      rows.push([String(c.k), 'shift A:Q left', a(c.shifted.A), code(q)]);
      rows.push(['', c.op === 'add' ? 'A ← A + M' : 'A ← A − M', a(c.afterOp.A), code(q)]);
      rows.push(['', 'Q₀ ← ' + c.q0 + (c.restored ? ', restore A ← A + M' : ''), a(c.after.A), code(b(c.after.Q, n))]);
    });
    if (r.correction) rows.push(['end', 'A < 0, so A ← A + M', a(r.correction.after), code(b(r.quotient, n))]);
    return rows;
  }

  // Booth’s datapath: registers, adder/subtractor and a control unit that looks at Q₀ Q₋₁.
  const datapathSvg = (() => {
    let s = S.open(600, 236, 'Datapath for Booth’s algorithm: registers M, A, Q and Q minus 1, an adder-subtractor and a control unit');
    s += S.rect(40, 12, 160, 34, { color: 'var(--c-analog)' }) + S.text(120, 34, 'M  (multiplicand)', { anchor: 'middle', size: 13, weight: 600 });
    s += S.rect(40, 80, 160, 40, { color: 'var(--c-digital)' }) + S.text(120, 105, 'adder / subtractor', { anchor: 'middle', size: 13, weight: 600, color: 'var(--c-digital)' });
    s += S.arrow(90, 46, 90, 79, { color: 'var(--c-ink)' });
    // A feeds back into the adder
    s += S.poly([[40, 173], [20, 173], [20, 62], [160, 62]], { color: 'var(--c-ink)' }) + S.arrow(160, 62, 160, 79, { color: 'var(--c-ink)' });
    s += S.arrow(120, 120, 120, 155, { color: 'var(--c-ink)' });
    s += S.rect(40, 156, 160, 34, { color: 'var(--c-ink)' }) + S.text(120, 178, 'A', { anchor: 'middle', size: 14, weight: 700 });
    s += S.rect(210, 156, 160, 34, { color: 'var(--c-ink)' }) + S.text(290, 178, 'Q  (multiplier)', { anchor: 'middle', size: 13, weight: 600 });
    s += S.rect(380, 156, 44, 34, { color: 'var(--c-accent)' }) + S.text(402, 178, 'Q₋₁', { anchor: 'middle', size: 13, weight: 700, color: 'var(--c-accent)' });
    s += S.rect(346, 158, 22, 30, { rx: 4, color: 'var(--c-accent)', fill: 'none', dash: '3 3' }) + S.text(357, 151, 'Q₀', { anchor: 'middle', size: 11, weight: 700, color: 'var(--c-accent)' });
    // control unit
    s += S.rect(458, 66, 128, 70, { color: 'var(--c-muted)' }) + S.text(522, 88, 'control', { anchor: 'middle', size: 13, weight: 700 }) + S.text(522, 106, 'counts n cycles,', { anchor: 'middle', size: 11, color: 'var(--c-muted)' }) + S.text(522, 121, 'reads Q₀ Q₋₁', { anchor: 'middle', size: 11, color: 'var(--c-muted)' });
    s += S.poly([[357, 145], [357, 128], [458, 128]], { color: 'var(--c-accent)' }) + S.poly([[402, 156], [402, 140], [440, 140], [440, 128]], { color: 'var(--c-accent)' });
    s += S.arrow(458, 92, 202, 92, { color: 'var(--c-ink)', dash: '5 4' }) + S.text(330, 86, 'add / subtract / nothing', { anchor: 'middle', size: 11.5, color: 'var(--c-muted)' });
    s += S.arrow(40, 214, 424, 214, { color: 'var(--c-accent)' }) + S.text(232, 230, 'then shift A, Q, Q₋₁ right as one register (sign of A copied)', { anchor: 'middle', size: 11.5, color: 'var(--c-accent)' });
    return s + S.close();
  })();

  const boothTable = boothRows(6, -5, 4);
  const restTable = divRows(11, 3, 4, 'restoring');
  const nonTable = divRows(11, 3, 4, 'nonrestoring');
  const rest = N.divide(11, 3, 4, 'restoring');
  const non = N.divide(11, 3, 4, 'nonrestoring');

  EL.lesson({
    id: 'binary-multiply-divide',
    subcategory: 'numbers',
    title: 'Binary multiplication and division',
    summary: 'Long multiplication and division in binary, shifts as quick ×2ⁿ and ÷2ⁿ, Booth’s algorithm for signed numbers, restoring and non-restoring division, and adding and subtracting in hexadecimal.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Multiply and divide unsigned binary numbers with the paper-and-pencil methods',
      'Multiply and divide by powers of two with shifts, choosing an arithmetic or a logical shift for signed numbers',
      'Multiply two’s complement numbers with Booth’s algorithm and trace its registers cycle by cycle',
      'Divide with the restoring and non-restoring algorithms and say why non-restoring is faster',
      'Add and subtract hexadecimal numbers column by column',
    ],
    references: [
      { book: 'maini', where: 'Chapter 3, sections 3.1 Basic Rules of Binary Addition and Subtraction, 3.5 Binary Multiplication (3.5.1 repeated left-shift and add, 3.5.2 repeated add and right-shift) and 3.6 Binary Division (3.6.1 repeated right-shift and subtract, 3.6.2 repeated subtract and left-shift)' },
      { book: 'sarkar', where: 'Chapter 6, sections 6.17 Binary Multiplication and Division Algorithm and 6.18 Booth’s Multiplication Algorithm' },
      { book: 'kleitz', where: 'Chapter 7, sections 7-1 Binary Arithmetic, 7-2 Two’s-Complement Representation, 7-3 Two’s-Complement Arithmetic and 7-4 Hexadecimal Arithmetic' },
      { book: 'brown', where: 'Chapter 3, section 3.6 Multiplication (3.6.2 Multiplication of Signed Numbers); Chapter 7, sections 7.4 Shift-and-Add Multiplier and 7.5 Divider' },
      { book: 'mano', where: 'Chapter 1, section 1-4 Arithmetic Operations; Chapter 3, section 3-12 Other Arithmetic Functions (multiplying and dividing by constants with shifts)' },
    ],
    tags: ['binary multiplication', 'binary division', 'Booth’s algorithm', 'restoring division', 'non-restoring division', 'arithmetic shift', 'logical shift', 'hexadecimal arithmetic'],
    blocks: [
      {
        type: 'text',
        md:
          'Multiplying in binary is the long multiplication you learned at school, with the easiest times table there is: every digit of the multiplier is 0 or 1, so each row is either **nothing** or a **copy of the multiplicand**, shifted left. Dividing is long division in which every “how many times does it go?” has only two possible answers: once, or not at all.\n\n' +
          'A processor does exactly this, one row per clock, with an adder and a few shift registers. This lesson starts from the paper methods, then shows the three tricks that make the hardware faster or able to handle signs: **shifts** for powers of two, **Booth’s algorithm** for signed multiplication and **non-restoring division**. The circuits that multiply in one go (array multipliers) and the plain shift-and-add multiplier are in [Fast adders and multipliers](#lesson-fast-adders); here the focus is on the algorithms.',
      },
      { type: 'text', md: '## Multiplication on paper' },
      {
        type: 'text',
        md:
          'Write the multiplicand once for every **1** in the multiplier, each copy shifted left to line up with that bit, and add the copies. Each copy is a [[Partial product|partial product]]; a 0 in the multiplier gives a row of zeros, which you can simply skip. The product of an $n$-bit and an $m$-bit unsigned number always fits in $n + m$ bits (15 × 15 = 225 still fits in 8 bits).',
      },
      {
        type: 'example',
        title: 'Multiplying 1110 × 1011',
        problem: 'Multiply the unsigned numbers `1110` (14) and `1011` (11) in binary.',
        steps: [
          'Read the multiplier from the right: its bits are 1, 1, 0, 1.',
          'Bit 0 is 1 → copy `1110`. Bit 1 is 1 → copy shifted once: `11100`. Bit 2 is 0 → nothing. Bit 3 is 1 → copy shifted three times: `1110000`.',
          'Add the copies: `1110` + `11100` = `101010`; `101010` + `1110000` = `10011010`.',
          'Check: `1001 1010` = 128 + 16 + 8 + 2 = 154, and 14 × 11 = 154. ✓ The 8-bit result fits in 4 + 4 bits.',
        ],
        answer: '`1110` × `1011` = `1001 1010` (154)',
      },
      { type: 'text', md: '## Multiplying and dividing by powers of two' },
      {
        type: 'text',
        md:
          'Shifting a binary number one place left doubles it, just as appending a 0 multiplies a decimal number by ten. Shifting $k$ places left multiplies by $2^{k}$; bits pushed out of the left end are lost, which is overflow. Shifting right divides by $2^{k}$ and drops the bits that fall off the right end — the remainder.\n\n' +
          'For signed numbers the right shift needs care. A [[Logical shift|logical shift]] fills the empty positions with 0s, which is right for unsigned numbers. An [[Arithmetic shift|arithmetic shift]] right copies the **sign bit** into the empty positions, so a negative two’s complement number stays negative.',
      },
      {
        type: 'table',
        head: ['Operation on `1110 1100` (−20 signed, 236 unsigned)', 'Result', 'Signed reading', 'Unsigned reading'],
        rows: [
          ['shift left 1 (×2)', '`1101 1000`', '−40 ✓', '216 (✗: 472 does not fit, overflow)'],
          ['logical shift right 2 (0s in)', '`0011 1011`', '+59 ✗', '59 ✓ (236 ÷ 4)'],
          ['arithmetic shift right 2 (sign copied)', '`1111 1011`', '−5 ✓ (−20 ÷ 4)', '251 ✗'],
        ],
        caption: 'The same pattern shifted three ways. Which shift is right depends on whether the number is signed.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'An arithmetic shift rounds down, not towards zero',
        md: 'Shifting −7 (`1111 1001`) one place right arithmetically gives `1111 1100` = **−4**, not −3: the shift rounds towards −∞. Integer division in most programming languages rounds towards zero instead (−7 / 2 = −3), so a compiler that replaces a division by a shift must add a correction for negative numbers. For positive numbers both agree.',
      },
      {
        type: 'text',
        md: 'Multiplying by a constant that is not a power of two is a sum of shifts: $10x = 8x + 2x$ = (x shifted left 3) + (x shifted left 1). Small processors without a multiplier, and synthesis tools building hardware for a constant multiply, use exactly this.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'An 8-bit register holds −36 = `1101 1100` (two’s complement). Which operation leaves −9 in it?',
          choices: ['Arithmetic shift right by 2', 'Logical shift right by 2', 'Shift left by 2', 'Arithmetic shift right by 4'],
          answer: 0,
          explain: 'Dividing by 4 is a shift right by 2, and the sign bit must be copied: `1111 0111` = −9. A logical shift gives `0011 0111` = 55; shifting left multiplies instead.',
        },
      },
      { type: 'text', md: '## Signed multiplication: Booth’s algorithm' },
      {
        type: 'text',
        md:
          'The shift-and-add method treats every 1 in the multiplier separately. Booth’s idea is to treat a **run** of 1s as one unit. The multiplier `0111 1100` (124) has five 1s, so shift-and-add needs five additions. But 124 = 128 − 4: the run from bit 2 to bit 6 is worth $2^{7} - 2^{2}$. So: **subtract** the multiplicand (shifted) where a run of 1s **starts**, and **add** it just past where the run **ends**. Two operations instead of five.\n\n' +
          '[[Booth’s algorithm]] spots the start and end of each run by looking at two neighbouring bits of the multiplier at a time: the current bit $Q_0$ and the bit to its right, $Q_{-1}$ (an extra flip-flop that starts at 0). And it works for **two’s complement** multipliers too, with no special treatment of the sign.',
      },
      {
        type: 'table',
        head: ['$Q_0$ $Q_{-1}$', 'Meaning', 'Action this cycle'],
        rows: [
          ['0 0', 'inside a run of 0s', 'nothing'],
          ['1 0', 'a run of 1s starts here', 'A ← A − M'],
          ['1 1', 'inside a run of 1s', 'nothing'],
          ['0 1', 'a run of 1s ended just before this bit', 'A ← A + M'],
        ],
        caption: 'Booth’s rule. After the action, A, Q and $Q_{-1}$ are shifted right one place as one long register, copying the sign bit of A (an arithmetic shift).',
      },
      {
        type: 'formula',
        tex: 'Q = \\sum_{i=0}^{n-1} \\left(q_{i-1} - q_i\\right) 2^{i}, \\quad q_{-1} = 0',
        caption: 'Why Booth works: every two’s complement number can be rewritten with digits 0, +1 and −1',
        where: [
          ['Q', 'the multiplier, read as an $n$-bit two’s complement number'],
          ['q_i', 'bit $i$ of the multiplier ($q_{n-1}$ is the sign bit)'],
          ['q_{i-1} - q_i', 'the Booth digit for bit $i$: −1 (subtract), 0 (nothing) or +1 (add)'],
        ],
      },
      {
        type: 'text',
        md:
          'The sum telescopes: all the middle terms cancel and what is left is $-q_{n-1}2^{n-1} + q_{n-2}2^{n-2} + \\ldots + q_0$ — exactly the value of a two’s complement number, negative MSB weight included. That is why the same rule multiplies positive and negative numbers alike.\n\n' +
          'The hardware needs an $n$-bit adder/subtractor, the registers **A** (starts at 0), **Q** (the multiplier), $Q_{-1}$ (starts at 0) and **M** (the multiplicand), and a counter. After $n$ cycles the $2n$-bit product sits in **A:Q**.',
      },
      { type: 'figure', svg: datapathSvg, caption: 'The datapath for Booth’s algorithm. The control unit reads the two bits $Q_0$ and $Q_{-1}$, tells the adder/subtractor what to do with M, then shifts A, Q and $Q_{-1}$ right together.' },
      {
        type: 'example',
        title: 'Booth’s algorithm: (+6) × (−5) in 4 bits',
        problem: 'Multiply M = +6 = `0110` by Q = −5 = `1011` with Booth’s algorithm, $n = 4$.',
        steps: [
          'Load: A = `0000`, Q = `1011`, $Q_{-1}$ = 0. Also note −M = `1010` (subtracting M means adding `1010`).',
          'Cycle 1: $Q_0Q_{-1}$ = 10 → A ← A − M = `0000` + `1010` = `1010`. Shift A:Q:$Q_{-1}$ right, copying A’s sign: `1101 0101 1`.',
          'Cycle 2: $Q_0Q_{-1}$ = 11 → no arithmetic. Shift: `1110 1010 1`.',
          'Cycle 3: $Q_0Q_{-1}$ = 01 → A ← A + M = `1110` + `0110` = `0100` (the carry out of the MSB is dropped). Shift: `0010 0101 0`.',
          'Cycle 4: $Q_0Q_{-1}$ = 10 → A ← A − M = `0010` + `1010` = `1100`. Shift: `1110 0010 1`.',
          'Read A:Q = `1110 0010` = −128 + 64 + 32 + 2 = −30. ✓ (6 × −5 = −30)',
        ],
        answer: 'A:Q = `1110 0010` = −30',
      },
      {
        type: 'table',
        head: ['Cycle', '$Q_0Q_{-1}$', 'Operation', 'A', 'Q', '$Q_{-1}$'],
        rows: boothTable,
        caption: 'The register log of the example: one row for each addition or subtraction and one for each shift. Compare it with the stepper below.',
      },
      {
        type: 'sim',
        id: 'booth-multiplier',
        params: { n: 4, M: 6, Q: -5 },
        caption: 'Step through the example above, then try your own numbers. Watch for the pair that is examined, the add or subtract, and the sign bit copied during the shift. With n = 8, try the multiplier 124 (`0111 1100`): only two operations.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'When Booth helps — and when it does not',
        md: 'Booth saves work on long runs of 1s, but a multiplier like `0101 0101` has a run start or end at every bit, so it needs *more* operations than shift-and-add. Its real value is that it handles **signed** numbers with no extra steps. Fast multipliers use **radix-4 (modified) Booth recoding**, which looks at three bits at a time and halves the number of partial products. One caution for the radix-2 version shown here: with an $n$-bit A, the multiplicand must not be the most negative number ($-2^{n-1}$), because −M would not fit; real designs give A one extra bit.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In one cycle of Booth’s algorithm the bits examined are $Q_0 = 0$ and $Q_{-1} = 1$. What happens?',
          choices: ['A ← A + M, then an arithmetic shift right', 'A ← A − M, then an arithmetic shift right', 'Only an arithmetic shift right', 'A ← A + M, then a logical shift right'],
          answer: 0,
          explain: '01 means a run of 1s has just ended, so the multiplicand is **added**. The shift is always arithmetic (the sign of A is copied), because A holds a signed partial product.',
        },
      },
      { type: 'text', md: '## Division on paper' },
      {
        type: 'text',
        md:
          'Binary long division works like decimal long division, but each quotient digit is found with a single comparison: does the divisor fit into the current partial remainder? If yes, write 1 and subtract; if no, write 0. Then bring down the next dividend bit.\n\n' +
          'Dividing 29 by 5 (`11101` ÷ `101`): `1` and `11` are smaller than `101`, so the first two quotient bits are 0. `111` ≥ `101`: write 1, remainder `10`. Bring down 0: `100` < `101`, write 0. Bring down 1: `1001` ≥ `101`, write 1, remainder `100`. Quotient `00101` = 5, remainder `100` = 4. Check: 5 × 5 + 4 = 29. ✓',
      },
      {
        type: 'formula',
        tex: 'X = Q \\times D + R, \\quad 0 \\le R < D',
        caption: 'What every division algorithm must produce',
        where: [
          ['X', 'the dividend'],
          ['D', 'the divisor'],
          ['Q', 'the quotient'],
          ['R', 'the remainder'],
        ],
      },
      { type: 'text', md: '## Restoring division' },
      {
        type: 'text',
        md:
          'A divider circuit cannot “look and see” whether the divisor fits. It just **subtracts** and looks at the sign of the result. If the result went negative, the divisor did not fit: the quotient bit is 0, and the subtraction must be undone by adding the divisor back. That undoing gives [[Restoring division]] its name.\n\n' +
          'Registers: **A** ($n + 1$ bits, so it can hold a negative partial remainder), **Q** (starts as the dividend and fills up with quotient bits from the right) and **M** (the divisor). Each of the $n$ cycles:',
      },
      {
        type: 'steps',
        title: 'One cycle of restoring division',
        items: [
          { title: 'Shift', md: 'Shift A:Q one place left. The top bit of the dividend moves into A — this is “bring down the next bit”.' },
          { title: 'Subtract', md: 'A ← A − M (in hardware: add the two’s complement of M).' },
          { title: 'Test the sign', md: 'If A ≥ 0 (sign bit 0), the divisor fitted: set $Q_0$ ← 1.' },
          { title: 'Restore if needed', md: 'If A < 0 (sign bit 1), it did not fit: set $Q_0$ ← 0 and restore A ← A + M.' },
        ],
      },
      {
        type: 'table',
        head: ['Cycle', 'Operation', 'A (5 bits)', 'Q'],
        rows: restTable,
        caption: 'Restoring division of 11 by 3 with $n = 4$. A “?” is the empty quotient bit waiting for the sign test. Result: quotient Q = `' + b(rest.quotient, 4) + '` = ' + rest.quotient + ', remainder A = ' + rest.remainder + '. It took ' + rest.subs + ' subtractions and ' + rest.adds + ' restoring additions.',
      },
      { type: 'text', md: '## Non-restoring division' },
      {
        type: 'text',
        md:
          'Restoring wastes time: whenever A goes negative, the circuit adds M back and then, in the very next cycle, doubles A and subtracts M again. But adding M, doubling and subtracting M gives $2(A + M) - M = 2A + M$. So the restore can be skipped: **leave A negative, shift it, and add M instead of subtracting it.** That is [[Non-restoring division]]. Every cycle does exactly one addition or subtraction, chosen by the sign of A.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Restoring', md: '* Shift A:Q left, A ← A − M.\n* A < 0: $Q_0$ = 0 and **restore** A ← A + M.\n* A ≥ 0: $Q_0$ = 1.\n* Up to **two** operations per cycle; the number of cycles with a restore depends on the data.' },
          { title: 'Non-restoring', md: '* If A ≥ 0: shift A:Q left, A ← A − M.\n* If A < 0: shift A:Q left, A ← A + M.\n* Then $Q_0$ = 1 if A ≥ 0, else 0.\n* Exactly **one** operation per cycle, plus one final correction (A ← A + M) if the last A is negative.' },
        ],
      },
      {
        type: 'table',
        head: ['Cycle', 'Operation', 'A (5 bits)', 'Q'],
        rows: nonTable,
        caption: 'Non-restoring division of the same numbers, 11 ÷ 3. The quotient (' + non.quotient + ') and remainder (' + non.remainder + ') are the same, but it took only ' + (non.adds + non.subs) + ' additions and subtractions instead of ' + (rest.adds + rest.subs) + '.',
      },
      {
        type: 'sim',
        id: 'binary-divider',
        params: { mode: 'restoring', n: 4, X: 11, D: 3 },
        caption: 'Step through 11 ÷ 3 with restoring division, then switch to non-restoring and compare the operation counts at the bottom. Try a dividend and divisor that leave A negative at the end to see the final correction.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Signed division',
        md: 'The algorithms above divide unsigned numbers. A simple way to divide signed numbers is to divide the magnitudes, then fix the signs: the quotient is negative when exactly one operand is negative (the XOR of the two sign bits), and the remainder takes the sign of the dividend, so that $X = Q \\times D + R$ still holds: −29 ÷ 5 gives Q = −5, R = −4.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'In non-restoring division, when A becomes negative the circuit adds M back to A straight away, before the next shift.',
          answer: false,
          explain: 'That is restoring division. Non-restoring division leaves A negative and, in the next cycle, shifts it and **adds** M instead of subtracting it, which has the same effect with one operation fewer.',
        },
      },
      { type: 'text', md: '## Hexadecimal arithmetic' },
      {
        type: 'text',
        md:
          'Memory addresses and register contents are usually written in [[Hexadecimal|hexadecimal]], so it is handy to add and subtract in hex directly. The method is ordinary column arithmetic in base 16:\n\n' +
          '* **Adding:** add the column (A = 10 … F = 15). If the total is 16 or more, subtract 16, write the rest and carry 1.\n' +
          '* **Subtracting:** if the top digit is smaller, borrow: add 16 to it and take 1 from the next column.\n\n' +
          'Each hex digit is four bits, so this is exactly what a binary adder does, four columns at a time.',
      },
      {
        type: 'example',
        title: 'Adding and subtracting in hex',
        problem: 'Work out `7A3` + `1C9` and `5B2` − `2E7` in hexadecimal.',
        steps: [
          'Add, right column: 3 + 9 = 12 = C, no carry.',
          'Middle: A + C = 10 + 12 = 22 ≥ 16 → 22 − 16 = 6, carry 1. Left: 7 + 1 + 1 = 9. Sum = **96C**.',
          'Subtract, right column: 2 − 7 needs a borrow: 2 + 16 − 7 = 11 = B.',
          'Middle: B − 1 (lent) = A = 10; 10 − E (14) needs a borrow: 10 + 16 − 14 = 12 = C. Left: 5 − 1 − 2 = 2. Difference = **2CB**.',
          'Check in decimal: 1955 + 457 = 2412 = 96C₁₆, and 1458 − 743 = 715 = 2CB₁₆. ✓',
        ],
        answer: '`7A3` + `1C9` = `96C`; `5B2` − `2E7` = `2CB`',
      },
      {
        type: 'keys',
        title: 'Hex arithmetic on the calculator',
        caption: 'Base-N mode adds and subtracts in hex directly. Hex digits A to F are on the keys marked A … F in this mode.',
        calc: [
          {
            keys: { ms: '[MODE] [MODE] 3 [HEX] 7 [A] 3 [+] 1 [C] 9 [=]', ex: '[MENU] {Base-N} [HEX] 7 [A] 3 [+] 1 [C] 9 [=]' },
            shows: { ms: '96C', ex: '96C' },
            label: '7A3 + 1C9 in HEX',
          },
          {
            keys: { ms: '5 [B] 2 [−] 2 [E] 7 [=]', ex: '5 [B] 2 [−] 2 [E] 7 [=]' },
            shows: { ms: '2CB', ex: '2CB' },
            label: '5B2 − 2E7 in HEX',
          },
          { base: 'hex', value: '2CB', to: 'dec', label: 'Check: 2CB in decimal' },
        ],
      },
      {
        type: 'keypoints',
        items: [
          'Binary long multiplication adds one shifted copy of the multiplicand for each 1 in the multiplier; an $n$-bit × $m$-bit product needs $n + m$ bits.',
          'Shifting left $k$ places multiplies by $2^{k}$; shifting right divides by $2^{k}$. Signed numbers need an **arithmetic** right shift (sign copied), which rounds towards −∞.',
          'Booth’s algorithm looks at $Q_0Q_{-1}$: 10 → subtract M, 01 → add M, 00 or 11 → nothing; then A, Q, $Q_{-1}$ shift right arithmetically. It multiplies two’s complement numbers directly.',
          'Division hardware subtracts and tests the sign. Restoring division adds M back after a failed subtraction; non-restoring division instead adds M in the next cycle, so every cycle has exactly one operation.',
          'After $n$ cycles Q holds the quotient and A the remainder (non-restoring division may need one final A ← A + M).',
          'Hex arithmetic is column arithmetic in base 16: carry when a column reaches 16, borrow 16 when a column is too small.',
        ],
      },
    ],
    quiz: [
      {
        type: 'text',
        q: 'Multiply the unsigned binary numbers `1011` × `110`. Give the product in binary.',
        answer: ['1000010', '0100 0010', '01000010', '100 0010'],
        calc: [{ expr: '11*6', label: '`1011` = 11 and `110` = 6' }, { base: 'dec', value: '66', to: 'bin', label: 'The product in binary' }],
        explain: 'Copies of `1011` for the 1s in bits 1 and 2: `10110` + `101100` = **`1000010`** (66 = 11 × 6).',
      },
      {
        type: 'mcq',
        q: 'The 8-bit two’s complement number `1110 1000` (−24) is shifted **three** places right arithmetically. What is the result?',
        choices: ['`1111 1101` (−3)', '`0001 1101` (+29)', '`1111 0100` (−12)', '`0100 0000` (+64)'],
        answer: 0,
        explain: 'An arithmetic shift copies the sign bit into each empty position: `1110 1000` → `1111 1101` = −3 = −24 ÷ 8. The logical shift would give `0001 1101`.',
      },
      {
        type: 'tf',
        q: 'A logical right shift by one place halves a negative two’s complement number.',
        answer: false,
        explain: 'A logical shift puts a 0 into the sign position, so the result is a large **positive** number. Signed numbers need an arithmetic shift, which copies the sign bit.',
      },
      {
        type: 'numeric',
        q: 'Booth’s algorithm multiplies M = −3 by Q = +5 with $n = 4$. What decimal value does the 8-bit register pair A:Q hold at the end?',
        answer: -15,
        tolerance: 0,
        calc: '-3*5',
        explain: 'Booth’s algorithm gives the full two’s complement product, A:Q = `1111 0001` = **−15**.',
      },
      {
        type: 'mcq',
        q: 'How many additions and subtractions does Booth’s algorithm make for the 8-bit multiplier `0111 0000`?',
        choices: ['2', '3', '4', '8'],
        answer: 0,
        explain: 'There is one run of 1s (bits 4 to 6): one subtraction where it starts (pair 10 at bit 4) and one addition just past its end (pair 01 at bit 7). Shift-and-add would need 3 additions.',
      },
      {
        type: 'order',
        q: 'Put one cycle of **restoring** division in order.',
        items: [
          'Shift A:Q one place left',
          'Subtract the divisor: A ← A − M',
          'Look at the sign bit of A',
          'If A is negative: set Q₀ = 0 and add M back; otherwise set Q₀ = 1',
        ],
        explain: 'Shift (bring down the next bit), subtract, test the sign, then set the quotient bit — restoring A only if the subtraction went negative.',
      },
      {
        type: 'multi',
        q: 'Which statements about **non-restoring** division are true? Select all that apply.',
        choices: [
          'Each cycle does exactly one addition or one subtraction',
          'When A is negative, the next cycle adds M instead of subtracting it',
          'A final correction A ← A + M may be needed if the last A is negative',
          'It gives a different quotient from restoring division',
        ],
        answer: [0, 1, 2],
        explain: 'Non-restoring division replaces “restore, shift, subtract” (2A + 2M − M) by “shift, add” (2A + M). The quotient and remainder are the same as with restoring division; only the remainder may need one final correction.',
      },
      {
        type: 'text',
        q: 'Add the hexadecimal numbers `4B7` + `3C9`.',
        answer: ['880', '0x880', '880h'],
        calc: [
          {
            keys: { ms: '[MODE] [MODE] 3 [HEX] 4 [B] 7 [+] 3 [C] 9 [=]', ex: '[MENU] {Base-N} [HEX] 4 [B] 7 [+] 3 [C] 9 [=]' },
            shows: { ms: '880', ex: '880' },
            label: '4B7 + 3C9 in HEX',
          },
        ],
        explain: '7 + 9 = 16 → 0 carry 1; B + C + 1 = 11 + 12 + 1 = 24 → 8 carry 1; 4 + 3 + 1 = 8. Sum **880** (1207 + 969 = 2176).',
      },
      {
        type: 'mcq',
        q: 'Restoring division of 13 by 4 (`1101` ÷ `0100`, $n = 4$). How many times does A have to be restored?',
        choices: ['2', '0', '1', '4'],
        answer: 0,
        explain: 'The quotient is 3 = `0011`: two quotient bits are 0, and each 0 comes from a subtraction that went negative and had to be restored. So **2** restores (and 4 subtractions).',
      },
      { type: 'gen', exercise: 'binary-division-qr' },
    ],
  });
})();
