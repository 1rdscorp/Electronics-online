/* Number systems — lesson: Binary arithmetic and two's complement */
(function () {
  'use strict';
  const R = String.raw;

  const minus = (v) => (v < 0 ? '−' + -v : v === 0 && Object.is(v, -0) ? '−0' : String(v));

  // All 4-bit patterns read four different ways.
  const repRows = [];
  for (let u = 0; u < 16; u++) {
    const neg = u >= 8;
    const mag = u & 7;
    const sm = neg ? (mag === 0 ? '−0' : '−' + mag) : String(mag);
    const oc = neg ? ((~u & 7) === 0 ? '−0' : '−' + (~u & 7)) : String(u);
    const tc = neg ? u - 16 : u;
    repRows.push(['`' + u.toString(2).padStart(4, '0') + '`', String(u), sm, oc, minus(tc)]);
  }

  EL.lesson({
    id: 'signed-numbers',
    subcategory: 'numbers',
    title: 'Binary arithmetic and two’s complement',
    summary: 'Adding binary numbers with carries, three ways to store negative numbers, why two’s complement won, subtraction by adding, overflow detection and sign extension.',
    level: 'beginner',
    minutes: 40,
    objectives: [
      'Add binary numbers column by column, including carries',
      'Compare sign-magnitude, one’s complement and two’s complement representations',
      'Negate a number in two’s complement and read the value of a two’s complement pattern',
      'State the range of an $n$-bit two’s complement number',
      'Subtract by adding the two’s complement, and detect overflow',
      'Sign-extend a number to a wider word',
    ],
    references: [
      { book: 'mano', where: 'Chapter 1, section 1-4 Arithmetic Operations; Chapter 3, sections 3-10 and 3-11 Binary Subtraction, Signed Binary Numbers and overflow' },
      { book: 'brown', where: 'Chapter 3, sections 3.2 Addition of Unsigned Numbers and 3.3 Signed Numbers' },
      { book: 'hwang', where: 'Chapter 4, section 4.3 Two’s Complement Binary Numbers' },
      { book: 'merrick', where: 'Chapter 10, Numbers and Math — signed vs unsigned and two’s complement' },
      { book: 'maini', where: 'Chapter 3, sections 3.1 Basic Rules of Binary Addition and Subtraction, 3.2 Addition of Larger-Bit Binary Numbers and 3.3 Subtraction of Larger-Bit Binary Numbers (the 2’s complement method)' },
      { book: 'kleitz', where: 'Chapter 7, sections 7-1 Binary Arithmetic, 7-2 Two’s-Complement Representation and 7-3 Two’s-Complement Arithmetic' },
    ],
    tags: ['binary addition', 'carry', 'two’s complement', 'one’s complement', 'sign-magnitude', 'overflow', 'sign extension'],
    blocks: [
      {
        type: 'text',
        md:
          'Picture an old mechanical counter with four wheels showing `0000`. Turn it **back** by one step and it shows `9999`. If we agree that `9999` *means* −1, `9998` means −2 and so on, then the counter does arithmetic with negative numbers without any special minus sign — adding 1 to `9999` rolls it over to `0000`, exactly as −1 + 1 = 0 should.\n\n' +
          'Binary hardware uses the same trick. A 4-bit register that steps back from `0000` shows `1111`, so `1111` is taken to mean −1. That idea, called [[Two’s complement|two’s complement]], lets a single adder circuit handle positive numbers, negative numbers and subtraction. This lesson builds it up step by step, starting with plain addition.',
      },
      { type: 'text', md: '## Adding binary numbers' },
      {
        type: 'text',
        md:
          'Binary addition follows the same column method you use on paper, with very few facts to learn. In each column you add the two bits plus the [[Carry|carry]] coming in from the right. Because the largest possible column total is 1 + 1 + 1 = 3 = `11`₂, the result is always one **sum bit** for this column and one **carry bit** for the next column.',
      },
      {
        type: 'table',
        head: ['Bits in the column', 'Total', 'Sum bit written', 'Carry to the next column'],
        rows: [
          ['0 + 0 (+ 0)', '0', '0', '0'],
          ['0 + 1 or 1 + 0', '1', '1', '0'],
          ['1 + 1', '2 = `10`₂', '0', '1'],
          ['1 + 1 + carry 1', '3 = `11`₂', '1', '1'],
        ],
        caption: 'All the facts needed for binary addition.',
      },
      {
        type: 'sim',
        id: 'binary-adder-visual',
        params: { bits: 8, a: 45, b: 30, op: 'add' },
        caption: 'Press Play (or Step) and watch the addition move from right to left. The small traveling token is the carry; the bubble shows the arithmetic in the current column.',
      },
      {
        type: 'example',
        title: 'Adding two bytes',
        problem: 'Add $91 + 54$ in 8-bit binary.',
        steps: [
          '91 = `0101 1011` and 54 = `0011 0110`.',
          'Bit 0: 1 + 0 = 1. Bit 1: 1 + 1 = 10 → write 0, carry 1. Bit 2: 0 + 1 + 1 = 10 → write 0, carry 1.',
          'Bit 3: 1 + 0 + 1 = 10 → write 0, carry 1. Bit 4: 1 + 1 + 1 = 11 → write 1, carry 1.',
          'Bit 5: 0 + 1 + 1 = 10 → write 0, carry 1. Bit 6: 1 + 0 + 1 = 10 → write 0, carry 1. Bit 7: 0 + 0 + 1 = 1.',
          'Result `1001 0001` = 128 + 16 + 1 = 145. ✓',
        ],
        answer: '`0101 1011` + `0011 0110` = `1001 0001` (145)',
      },
      { type: 'text', md: '## Three ways to write a negative number' },
      {
        type: 'text',
        md:
          'A register only holds bits — there is no room for a “−” sign — so one of the bits has to carry the sign information. In every common scheme the **MSB is 0 for positive numbers**. They differ in how the remaining bits of a negative number are formed:\n\n' +
          '* **[[Sign-magnitude]]** — the MSB is the sign and the other bits are the size, just like writing −5 on paper: −5 = `1101`. Simple to read, but there are two zeros (`0000` and `1000`), and an adder cannot use it directly: adding needs to compare signs and maybe subtract instead.\n' +
          '* **[[One’s complement]]** — a negative number is the positive one with **every bit inverted**: −5 = `1010`. Negating is trivial, but there are still two zeros (`0000` and `1111`) and the adder needs an extra “end-around carry”.\n' +
          '* **[[Two’s complement]]** — invert every bit **and add 1**: −5 = `1011`. There is only one zero, and an ordinary binary adder gives correct results for positive and negative numbers alike. This is what essentially all computers use.',
      },
      {
        type: 'table',
        head: ['Pattern', 'Unsigned', 'Sign-magnitude', 'One’s complement', 'Two’s complement'],
        rows: repRows,
        caption: 'Every 4-bit pattern read four ways. Only two’s complement has a single zero, and it runs neatly from −8 to +7.',
      },
      {
        type: 'text',
        md:
          'There is another way to see two’s complement: the MSB simply has a **negative** place value. In 4 bits the place values are −8, 4, 2, 1, so `1011` = −8 + 2 + 1 = −5. In 8 bits the MSB is worth −128. This view is the fastest way to read a negative pattern.',
      },
      {
        type: 'formula',
        tex: 'N = -b_{n-1}\\,2^{n-1} + b_{n-2}\\,2^{n-2} + \\ldots + b_1\\,2 + b_0',
        caption: 'Value of an n-bit two’s complement number',
        where: [
          ['N', 'the signed value'],
          ['b_i', 'bit $i$ ($b_{n-1}$ is the MSB, the sign bit)'],
        ],
      },
      {
        type: 'formula',
        tex: '-X = \\overline{X} + 1 \\quad \\quad (\\text{the same as } 2^{n} - X)',
        caption: 'Negating in two’s complement: invert every bit, then add 1',
        where: [['\\overline{X}', 'X with every bit inverted (the one’s complement)']],
      },
      {
        type: 'example',
        title: 'Writing −45 in 8 bits',
        problem: 'Find the 8-bit two’s complement pattern of −45.',
        steps: [
          'Write +45 in 8 bits: `0010 1101` (32 + 8 + 4 + 1).',
          'Invert every bit: `1101 0010`.',
          'Add 1: `1101 0011`.',
          'Check with the negative place value: −128 + 64 + 16 + 2 + 1 = −45. ✓',
        ],
        answer: '−45 = `1101 0011`',
      },
      {
        type: 'example',
        title: 'Reading a negative pattern',
        problem: 'The byte `1110 0110` is a two’s complement number. What is its value?',
        steps: [
          'The MSB is 1, so the number is negative.',
          'Method 1 — negative place value: −128 + 64 + 32 + 4 + 2 = −26.',
          'Method 2 — negate it: invert to `0001 1001`, add 1 → `0001 1010` = 26, so the original is −26.',
        ],
        answer: '`1110 0110` = −26',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'A shortcut for negating by hand',
        md: 'Start at the right. Copy every bit up to **and including the first 1**, then invert all the bits to the left of it. For +20 = `0001 0100`: copy `100`, invert the rest `00010` → `11101`, giving −20 = `1110 1100`.',
      },
      {
        type: 'sim',
        id: 'number-converter',
        params: { bits: 8, signed: true, value: -45 },
        caption: 'Signed mode is on, so the MSB has the place value −128. Try **Invert all** followed by **+1** to negate the number, and type negative values into the decimal field.',
      },
      {
        type: 'text',
        md:
          'Half of the patterns have MSB = 1, so half of the range is negative. Because zero takes one of the “positive” patterns, there is one more negative value than positive: 8 bits run from −128 to +127. Trying to negate −128 gives −128 again — there is no +128 in 8 bits.',
      },
      {
        type: 'formula',
        tex: '-2^{n-1} \\le N \\le 2^{n-1} - 1',
        caption: 'Range of an n-bit two’s complement number',
        where: [['N', 'the signed value'], ['n', 'number of bits']],
      },
      {
        type: 'table',
        head: ['Bits $n$', 'Unsigned range', 'Two’s complement range'],
        rows: [
          ['4', '0 … 15', '−8 … +7'],
          ['8', '0 … 255', '−128 … +127'],
          ['16', '0 … 65,535', '−32,768 … +32,767'],
          ['32', '0 … 4,294,967,295', '−2,147,483,648 … +2,147,483,647'],
        ],
        caption: 'The same number of patterns, shifted to center on zero.',
      },
      { type: 'text', md: '## Subtraction is addition' },
      {
        type: 'text',
        md:
          'Since $A - B = A + (-B)$ and $-B = \\overline{B} + 1$, a subtractor is just an adder with inverters on the B inputs and the carry into the LSB forced to 1. No separate “borrow” hardware is needed — one of the biggest reasons two’s complement is used everywhere.',
      },
      {
        type: 'formula',
        tex: 'A - B = A + \\overline{B} + 1',
        caption: 'Subtraction with an adder: invert B, set the carry-in to 1',
      },
      {
        type: 'example',
        title: 'Subtracting a bigger number',
        problem: 'Work out $7 - 12$ in 8-bit two’s complement.',
        steps: [
          '7 = `0000 0111`, 12 = `0000 1100`.',
          'Invert 12: `1111 0011`. Add it to 7 with a carry-in of 1:',
          '`0000 0111` + `1111 0011` + 1 = `1111 1011`.',
          'The MSB is 1, so the result is negative: −128 + 64 + 32 + 16 + 8 + 2 + 1 = −5. ✓',
        ],
        answer: '7 − 12 = `1111 1011` = −5',
      },
      {
        type: 'sim',
        id: 'binary-adder-visual',
        params: { bits: 4, a: 3, b: 5, op: 'sub' },
        caption: 'Subtract mode: the B row is shown inverted and a 1 enters as the first carry. 3 − 5 should give `1110` = −2.',
      },
      { type: 'text', md: '## One’s complement arithmetic: the end-around carry' },
      {
        type: 'text',
        md:
          'One’s complement lost the race inside processors, but its arithmetic is still in daily use: the checksum in every IPv4, TCP and UDP header is a one’s complement sum, and several early computers calculated this way. Negating is just inverting every bit. Adding uses an ordinary binary adder with one twist: a carry out of the MSB is **not thrown away but added back in at the LSB**. This is the **end-around carry**.\n\n' +
          'Why is it needed? Inverting $n$ bits turns $x$ into $2^{n} - 1 - x$, one less than the two’s complement $2^{n} - x$. When a sum runs past $2^{n}$, the carry out removes $2^{n}$, but one’s complement only wanted $2^{n} - 1$ removed — so the 1 has to be put back. In hardware the carry-out wire simply loops around to the carry-in of the LSB.\n\n' +
          'The price is the second zero. $3 + (-3)$ gives `0011` + `1100` = `1111`, which is −0: every comparison with zero has to accept both `0000` and `1111`. Overflow is detected as in two’s complement: two operands of the same sign must not give a result of the other sign.',
      },
      {
        type: 'formula',
        tex: R`S = \left(A + \overline{B}\right) \;\mathrm{mod}\; 2^{n} + c_{n}`,
        caption: 'A − B in n-bit one’s complement: add the inverted B, then add the carry out back in at the LSB',
        where: [
          ['\\overline{B}', 'B with every bit inverted (the one’s complement of B, which stands for −B)'],
          ['c_n', 'the carry out of the MSB of the first addition (0 or 1): the end-around carry'],
          ['S', 'the n-bit result, read as a one’s complement number'],
        ],
      },
      {
        type: 'example',
        title: 'Subtracting in 4-bit one’s complement',
        problem: 'Work out $6 - 2$ and $2 - 6$ with 4-bit one’s complement numbers.',
        steps: [
          '6 = `0110`, 2 = `0010`, so −2 = `1101` and −6 = `1001` (invert every bit).',
          '6 − 2: `0110` + `1101` = `1 0011`. A carry comes out of the MSB, so add it back at the LSB: `0011` + 1 = `0100` = **4** ✓.',
          '2 − 6: `0010` + `1001` = `1011` with no carry out, so nothing is added back.',
          '`1011` has MSB 1, so it is negative; inverting gives `0100` = 4, so the result is **−4** ✓.',
        ],
        answer: '6 − 2 = `0100` (after the end-around carry), 2 − 6 = `1011` = −4',
      },
      {
        type: 'compare',
        items: [
          { title: 'Two’s complement', md: 'Negate: invert and add 1. One zero. A carry out of the MSB is **discarded**; subtraction feeds a 1 into the carry-in once.' },
          { title: 'One’s complement', md: 'Negate: invert only. Two zeros (`0000`, `1111`). A carry out of the MSB is **added back** at the LSB, which can ripple through the adder a second time.' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'Add `0101` (+5) and `1011` (−4) in 4-bit one’s complement. Give the 4-bit result after the end-around carry.',
          answer: ['0001', '1'],
          placeholder: '4 bits',
          explain: '`0101` + `1011` = `1 0000`: the carry out goes around to the LSB, `0000` + 1 = **`0001`** = +1 ✓. Without the end-around carry the result would be `0000` — one too small, the typical one’s complement error.',
        },
      },
      { type: 'text', md: '## Overflow: when the answer does not fit' },
      {
        type: 'text',
        md:
          'An $n$-bit adder always produces $n$ result bits. If the true answer lies outside the range those bits can show, the result is wrong — this is called [[Overflow|overflow]].\n\n' +
          '* For **unsigned** numbers, overflow means the carry out of the MSB is 1: the answer needed one more bit.\n' +
          '* For **signed** (two’s complement) numbers, the carry out is *not* the test. Overflow happens only when two numbers of the **same sign** produce a result of the **opposite sign** — two positives giving a “negative”, or two negatives giving a “positive”. Adding numbers of different signs can never overflow.\n\n' +
          'Inside the adder there is a neat equivalent test: signed overflow occurs exactly when the carry **into** the MSB differs from the carry **out of** it.',
      },
      {
        type: 'formula',
        tex: 'V = c_{n} \\oplus c_{n-1}',
        caption: 'Signed overflow flag of an n-bit adder',
        where: [
          ['V', 'overflow flag: 1 when the signed result does not fit and is therefore wrong'],
          ['c_n', 'carry out of the MSB'],
          ['c_{n-1}', 'carry into the MSB'],
        ],
      },
      {
        type: 'example',
        title: 'A 4-bit overflow',
        problem: 'Add 6 + 3 in 4-bit two’s complement.',
        steps: [
          '`0110` + `0011`: bit 0: 0 + 1 = 1; bit 1: 1 + 1 = 10 (carry); bit 2: 1 + 0 + 1 = 10 (carry); bit 3: 0 + 0 + 1 = 1.',
          'Result bits `1001`, carry out 0.',
          'Read as signed, `1001` is −8 + 1 = −7. Two positives gave a negative: **overflow**. (The true answer 9 is above the 4-bit maximum of +7.)',
          'Carry test: the carry into the MSB is 1, the carry out is 0, and 1 ⊕ 0 = 1.',
          'Read as **unsigned**, `1001` = 9 is correct — there is no carry out, so no unsigned overflow. The same bits, two different verdicts.',
        ],
        answer: 'Signed overflow (V = 1); the unsigned result 9 is fine.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'When two 8-bit two’s complement numbers are added and the carry out of the MSB is 1, the signed result is always wrong.',
          answer: false,
          explain: 'Not at all: −1 + 1 = `1111 1111` + `0000 0001` = `1 0000 0000`. The carry out is 1, but the 8 result bits `0000 0000` = 0 are correct. Signed overflow is detected by the sign rule (or carry-in ≠ carry-out of the MSB), not by the carry out.',
        },
      },
      { type: 'text', md: '## Sign extension' },
      {
        type: 'text',
        md:
          'To move a two’s complement number into a wider register, copy its sign bit into all the new positions on the left. This is [[Sign extension|sign extension]]. Positive numbers get extra 0s (nothing changes), negative numbers get extra 1s: −5 is `1011` in 4 bits and `1111 1011` in 8 bits. Padding a negative number with 0s instead would turn it into a large positive number (`0000 1011` = 11).',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'The bits do not know whether they are signed',
        md: 'The pattern `1111 1011` is 251 if you treat it as unsigned and −5 if you treat it as two’s complement. The adder produces the same bits either way; only the **interpretation** — and things like overflow checks, comparisons and widening — differ. That is why hardware description languages make you declare a signal as *signed* or *unsigned*: `>` and sign extension behave differently for the two.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Multiplying and dividing',
        md: 'Addition, subtraction and sign extension are all an adder needs. Shifting, multiplying signed numbers with Booth’s algorithm and dividing with the restoring and non-restoring methods build on them in [Binary multiplication and division](#lesson-binary-multiply-divide).',
      },
      {
        type: 'keypoints',
        items: [
          'Binary addition: each column adds two bits plus a carry, producing one sum bit and one carry bit.',
          'Two’s complement negation: invert every bit and add 1. The MSB has a negative place value ($-2^{n-1}$).',
          'Two’s complement has one zero and the range $-2^{n-1}$ to $2^{n-1} - 1$ (−128 … +127 for a byte).',
          'Subtract by adding: $A - B = A + \\overline{B} + 1$ — the same adder does both.',
          'Unsigned overflow = carry out. Signed overflow = two same-sign operands give an opposite-sign result, i.e. $c_n \\oplus c_{n-1} = 1$.',
          'Sign extension copies the MSB into the new upper bits.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'The byte `1111 1000` is a two’s complement number. What is its decimal value?',
        answer: -8,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        calc: [{ base: 'bin', value: '11111000', to: 'dec', label: 'Read the byte as unsigned' }, { expr: 'Ans-256', label: 'The MSB is 1, so subtract 2⁸ = 256' }],
        explain: '−128 + 64 + 32 + 16 + 8 = **−8**. Check: invert → `0000 0111`, add 1 → `0000 1000` = 8.',
      },
      {
        type: 'text',
        q: 'Write **−20** as an 8-bit two’s complement number.',
        answer: ['11101100', '1110 1100', '0b11101100'],
        placeholder: '8 bits',
        calc: [{ expr: '256-20', label: '2⁸ − 20: the pattern read as unsigned' }, { base: 'dec', value: '236', to: 'bin' }],
        explain: '+20 = `0001 0100`; invert → `1110 1011`; add 1 → **`1110 1100`**. Check: −128 + 64 + 32 + 8 + 4 = −20.',
      },
      {
        type: 'mcq',
        q: 'What range of values can a **6-bit** two’s complement number hold?',
        choices: ['−32 … +31', '−31 … +31', '−32 … +32', '0 … 63'],
        answer: 0,
        explain: '$-2^{5} = -32$ up to $2^{5} - 1 = 31$. There is one more negative value than positive because zero uses a pattern with MSB = 0.',
      },
      {
        type: 'tf',
        q: 'Like sign-magnitude, two’s complement has two different patterns for zero.',
        answer: false,
        explain: 'Two’s complement has exactly **one** zero (all bits 0). Sign-magnitude and one’s complement both have a +0 and a −0.',
      },
      {
        type: 'multi',
        q: 'Which of these **4-bit two’s complement** additions overflow? Select all that apply.',
        choices: ['`0101` + `0100`', '`1100` + `1110`', '`0111` + `1001`', '`1000` + `1111`'],
        answer: [0, 3],
        explain: '5 + 4 = 9 > 7 → overflow (result `1001` reads −7). −4 + (−2) = −6 is in range. 7 + (−7) = 0: different signs never overflow. −8 + (−1) = −9 < −8 → overflow (result `0111` reads +7).',
      },
      {
        type: 'match',
        q: 'Match each representation with its description.',
        pairs: [
          ['Sign-magnitude', 'MSB is the sign, the rest is the size'],
          ['One’s complement', 'Negative = every bit inverted'],
          ['Two’s complement', 'Negative = invert every bit, then add 1'],
          ['Unsigned', 'All bits have positive place values'],
        ],
        explain: 'Only two’s complement lets a plain adder work for signed numbers, which is why it is the standard.',
      },
      {
        type: 'order',
        q: 'Put the steps for computing $A - B$ with an adder in order.',
        items: ['Write A and B as n-bit two’s complement numbers', 'Invert every bit of B', 'Add A and the inverted B, with the carry into the LSB set to 1', 'Check for overflow: compare the carries into and out of the MSB'],
        explain: 'Both numbers must be in n-bit form before anything else. Inverting B and adding 1 (through the carry-in) forms −B, so the adder computes A + (−B). The overflow check comes last, on the finished sum.',
      },
      {
        type: 'numeric',
        q: 'The 4-bit two’s complement number `1010` is sign-extended to 8 bits. What decimal value does the 8-bit result have?',
        answer: -6,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        calc: [{ base: 'bin', value: '11111010', to: 'dec', label: 'Read the 8-bit result as unsigned' }, { expr: 'Ans-256', label: 'The MSB is 1, so subtract 2⁸ = 256' }],
        explain: '`1010` = −8 + 2 = −6. Sign extension copies the 1 into the new bits: `1111 1010` = −128 + 64 + 32 + 16 + 8 + 2 = **−6** — the value is unchanged, which is the whole point.',
      },
      { type: 'gen', exercise: 'twos-complement-value' },
      { type: 'gen', exercise: 'binary-add-overflow' },
      {
        type: 'mcq',
        q: 'In 8-bit one’s complement, `1111 1100` + `0000 0110` gives `1 0000 0010` in the adder. What is the correct 8-bit result?',
        choices: ['`0000 0011` (+3)', '`0000 0010` (+2)', '`1111 1101` (−2)', 'Overflow: the result is invalid'],
        answer: 0,
        explain: '`1111 1100` is −3 (invert: `0000 0011`) and `0000 0110` is +6. The carry out of the MSB goes around to the LSB: `0000 0010` + 1 = **`0000 0011`** = +3 = −3 + 6 ✓. Operands of opposite sign can never overflow.',
      },
    ],
  });
})();
