/* Number systems — lesson: Binary, octal and hexadecimal */
(function () {
  'use strict';

  // Counting table 0–15 in four bases.
  const countRows = [];
  for (let n = 0; n < 16; n++) {
    countRows.push([String(n), '`' + n.toString(2).padStart(4, '0') + '`', n.toString(8), n.toString(16).toUpperCase()]);
  }

  /* ------------------------------------------------------------------ figures (EL.dlogic.svg) */
  const S = EL.dlogic.svg;
  const ACC = 'var(--c-accent)';
  const note = (x, y, t, o = {}) => S.text(x, y, t, Object.assign({ size: 12.5, weight: 500, color: S.MUTED }, o));
  const SUP = ['⁰', '¹', '²', '³'];

  /* Place value in four bases: 407 in decimal, and the quantity eleven in binary, octal and hex. */
  function placeValueSvg() {
    const W = 700;
    const H = 226;
    const cw = 44;
    const panels = [
      { base: 10, digits: ['4', '0', '7'], title: 'base 10 (decimal)' },
      { base: 2, digits: ['1', '0', '1', '1'], title: 'base 2 (binary)' },
      { base: 8, digits: ['1', '3'], title: 'base 8 (octal)' },
      { base: 16, digits: ['B'], title: 'base 16 (hex)' },
    ];
    let s = S.open(W, H, 'Place value in four bases. Decimal 407: digits 4, 0, 7 under the place values 100, 10, 1 give 400 + 0 + 7 = 407. Binary 1011: place values 8, 4, 2, 1 give 8 + 0 + 2 + 1 = 11. Octal 13: place values 8 and 1 give 8 + 3 = 11. Hexadecimal B: place value 1 and digit value 11 give 11. The last three are the same number.');
    let x = 26;
    panels.forEach((p, k) => {
      const n = p.digits.length;
      const w = n * cw;
      const mid = x + w / 2;
      s += S.text(mid, 22, p.title, { size: 13, weight: 700, anchor: 'middle' });
      const cells = S.cells(x, 86, p.digits, { w: cw, h: 40, gap: 0, size: 20, fill: () => 'var(--c-panel)' });
      s += cells.svg;
      const terms = [];
      p.digits.forEach((d, i) => {
        const e = n - 1 - i;
        const pv = Math.pow(p.base, e);
        const dv = parseInt(d, 16);
        s += S.text(cells.cx[i], 52, p.base + SUP[e], { size: 12.5, anchor: 'middle', color: S.MUTED, raw: true });
        s += S.text(cells.cx[i], 74, String(pv), { size: 14, weight: 700, anchor: 'middle', color: ACC, raw: true });
        s += S.text(cells.cx[i], 146, dv + '×' + pv, { size: 12, anchor: 'middle', color: S.MUTED, raw: true });
        terms.push(String(dv * pv));
      });
      const total = terms.reduce((a, b) => a + Number(b), 0);
      s += S.text(mid, 172, (n > 1 ? terms.join(' + ') + ' = ' : '= ') + total, { size: 13.5, weight: 700, anchor: 'middle', raw: true });
      x += w + (k === 0 ? 70 : 48);
    });
    // the three ways of writing eleven
    const x1 = 26 + 3 * cw + 70;
    s += S.bracket(x1, x - 48, 190, { depth: 8, color: S.MUTED });
    s += note((x1 + x - 48) / 2, 216, 'three ways to write the same quantity, eleven', { anchor: 'middle' });
    s += note(26 + (3 * cw) / 2, 216, 'place values 100, 10, 1', { anchor: 'middle' });
    return s + S.close();
  }

  /* Why repeated division by 2 gives the bits: each division drops the last bit. Worked example 156. */
  function divisionSvg() {
    const W = 700;
    const H = 318;
    const cw = 28;
    const rh = 30;
    const x0 = 196;
    const y0 = 50;
    let s = S.open(W, H, 'Repeated division of 156 by 2, with each quotient written in binary. 156 is 10011100; dividing by 2 drops its last bit, 0, as the remainder and leaves 78 = 1001110; then 39 = 100111 with remainder 0, 19 with remainder 1, 9 with remainder 1, 4 with remainder 1, 2 with remainder 0, 1 with remainder 0, and finally 0 with remainder 1. Read from the last remainder to the first, the remainders are 10011100.');
    s += note(72, 30, 'number', { anchor: 'middle', weight: 600 }) + note(x0 + 4 * cw, 30, 'the same number in binary', { anchor: 'middle', weight: 600 }) + S.text(x0 + 8 * cw + 90, 30, 'remainder of ÷ 2', { size: 12.5, weight: 700, anchor: 'middle', color: ACC });
    let n = 156;
    const rems = [];
    for (let r = 0; r < 8; r++) {
      const y = y0 + r * rh;
      const bits = n.toString(2).split('');
      const off = 8 - bits.length;
      s += S.text(96, y + 19, String(n), { size: 15, weight: 700, anchor: 'end', mono: true, raw: true }) + note(104, y + 19, '÷ 2');
      bits.forEach((b, i) => {
        const x = x0 + (off + i) * cw;
        const last = i === bits.length - 1;
        s += S.rect(x + 1, y + 1, cw - 2, rh - 6, { rx: 4, fill: last ? 'var(--c-panel)' : 'none', color: last ? ACC : 'var(--c-line)', width: last ? 2.2 : 1.2 });
        s += S.text(x + cw / 2, y + 19, b, { size: 15, weight: 700, mono: true, anchor: 'middle', color: last ? ACC : S.INK, raw: true });
      });
      const rem = n % 2;
      rems.push(rem);
      s += S.arrow(x0 + 8 * cw + 6, y + 13, x0 + 8 * cw + 66, y + 13, { color: ACC, width: 1.8, head: 7 });
      s += S.text(x0 + 8 * cw + 90, y + 19, String(rem), { size: 16, weight: 700, mono: true, anchor: 'middle', color: ACC, raw: true });
      if (r === 0) s += note(x0 + 8 * cw + 112, y + 18, 'LSB');
      if (r === 7) s += note(x0 + 8 * cw + 112, y + 18, 'MSB');
      n = Math.floor(n / 2);
    }
    // read upward
    const xr = x0 + 8 * cw + 168;
    s += S.arrow(xr, y0 + 8 * rh - 12, xr, y0 + 4, { color: ACC, width: 2.4, head: 10 });
    s += S.text(xr + 14, y0 + 4 * rh - 12, 'read the', { size: 13, weight: 600, color: ACC }) + S.text(xr + 14, y0 + 4 * rh + 5, 'remainders', { size: 13, weight: 600, color: ACC }) + S.text(xr + 14, y0 + 4 * rh + 22, 'upward', { size: 13, weight: 600, color: ACC });
    s += S.text(W / 2, H - 10, '156 = ' + rems.slice().reverse().join('').replace(/(\d{4})(\d{4})/, '$1 $2') + ' in binary', { size: 14, weight: 700, anchor: 'middle', raw: true });
    return s + S.close();
  }

  /* Bit, nibble, byte and word on one 16-bit word. */
  function wordSvg() {
    const W = 700;
    const H = 232;
    const bits = '0011101011110000'.split('');
    const cw = 34;
    const x0 = 48;
    const y = 86;
    let s = S.open(W, H, 'A 16-bit word, 0011 1010 1111 0000, with its parts named. One cell is a bit. Bit 15 at the left is the most significant bit and bit 0 at the right is the least significant bit. Each group of four bits is a nibble and is written as one hex digit: 3, A, F, 0. Each group of eight bits is a byte, two hex digits: 3A and F0. All sixteen bits form the word 3AF0.');
    const cells = S.cells(x0, y, bits, { w: cw, h: 36, group: 4, gap: 10, fill: (i) => (i === 9 ? 'var(--c-panel)' : 'none'), stroke: (i) => (i === 9 ? ACC : null), color: (i) => (i === 9 ? ACC : S.INK) });
    s += cells.svg;
    cells.cx.forEach((cx, i) => (s += S.text(cx, y - 8, String(15 - i), { size: 11.5, anchor: 'middle', color: S.MUTED, raw: true })));
    s += note(cells.cx[0], 30, 'MSB', { anchor: 'middle', weight: 700, color: S.INK }) + note(cells.cx[15], 30, 'LSB', { anchor: 'middle', weight: 700, color: S.INK });
    s += S.arrow(cells.cx[0], 36, cells.cx[0], 62, { color: S.MUTED, width: 1.4, head: 6 }) + S.arrow(cells.cx[15], 36, cells.cx[15], 62, { color: S.MUTED, width: 1.4, head: 6 });
    s += note((cells.cx[7] + cells.cx[8]) / 2, 52, 'bit number', { anchor: 'middle' });
    // one bit
    s += S.arrow(cells.cx[9], 44, cells.cx[9], 62, { color: ACC, width: 1.6, head: 6 }) + S.text(cells.cx[9], 38, '1 bit', { size: 12.5, weight: 700, anchor: 'middle', color: ACC });
    // nibbles
    const hex = ['3', 'A', 'F', '0'];
    for (let k = 0; k < 4; k++) {
      const a = cells.cx[4 * k] - cw / 2 + 2;
      const b = cells.cx[4 * k + 3] + cw / 2 - 2;
      s += S.bracket(a, b, y + 42, { depth: 7 });
      s += S.text((a + b) / 2, y + 68, hex[k], { size: 16, weight: 700, mono: true, anchor: 'middle', color: ACC, raw: true });
    }
    s += note(cells.x1 + 8, y + 67, 'nibble', { weight: 600 });
    // bytes
    for (let k = 0; k < 2; k++) {
      const a = cells.cx[8 * k] - cw / 2 + 2;
      const b = cells.cx[8 * k + 7] + cw / 2 - 2;
      s += S.bracket(a, b, y + 80, { depth: 7 });
      s += S.text((a + b) / 2, y + 106, hex[2 * k] + hex[2 * k + 1], { size: 16, weight: 700, mono: true, anchor: 'middle', color: ACC, raw: true });
    }
    s += note(cells.x1 + 8, y + 105, 'byte', { weight: 600 });
    // word
    s += S.bracket(cells.cx[0] - cw / 2 + 2, cells.cx[15] + cw / 2 - 2, y + 118, { depth: 7 });
    s += S.text((cells.cx[0] + cells.cx[15]) / 2, y + 143, '3AF0', { size: 16, weight: 700, mono: true, anchor: 'middle', color: ACC, raw: true });
    s += note(cells.x1 + 8, y + 143, 'word', { weight: 600 });
    return s + S.close();
  }

  /* Worked example: the bits of 3AF grouped in fours (hex) and in threes (octal). */
  function groupingSvg() {
    const W = 660;
    const H = 232;
    const bits = '001110101111'.split('');
    const cw = 36;
    const x0 = 132;
    const y = 96;
    let s = S.open(W, H, 'The twelve bits 0011 1010 1111 grouped two ways, starting from the right. In groups of four they are the hex digits 3, A, F. The same bits in groups of three, 001 110 101 111, are the octal digits 1, 6, 5, 7. The two leftmost zeros are padding.');
    const cells = S.cells(x0, y, bits, { w: cw, h: 38, gap: 0, color: (i) => (i < 2 ? S.MUTED : S.INK), dash: (i) => i < 2 });
    s += cells.svg;
    const grp = (size, digits, up, col) => {
      for (let k = 0; k < 12 / size; k++) {
        const a = cells.cx[k * size] - cw / 2 + 3;
        const b = cells.cx[k * size + size - 1] + cw / 2 - 3;
        s += S.bracket(a, b, up ? y - 6 : y + 44, { depth: 8, up, color: col });
        s += S.text((a + b) / 2, up ? y - 24 : y + 74, digits[k], { size: 19, weight: 700, mono: true, anchor: 'middle', color: col, raw: true });
      }
    };
    grp(4, ['3', 'A', 'F'], true, ACC);
    grp(3, ['1', '6', '5', '7'], false, 'var(--c-analog)');
    s += S.text(x0 - 16, y - 24, 'hex', { size: 14, weight: 700, anchor: 'end', color: ACC }) + note(x0 - 16, y - 7, 'groups of 4', { anchor: 'end' });
    s += S.text(x0 - 16, y + 74, 'octal', { size: 14, weight: 700, anchor: 'end', color: 'var(--c-analog)' }) + note(x0 - 16, y + 56, 'groups of 3', { anchor: 'end' });
    s += note(x0 - 16, y + 24, 'binary', { anchor: 'end', weight: 600, color: S.INK });
    // start from the right
    s += S.arrow(cells.x1 + 78, y + 19, cells.x1 + 10, y + 19, { color: S.MUTED, width: 1.8, head: 8 });
    s += note(cells.x1 + 12, y + 44, 'start grouping') + note(cells.x1 + 12, y + 61, 'from the right');
    s += note(cells.cx[0] + cw / 2, 22, 'padding 0s', { anchor: 'middle' }) + S.arrow(cells.cx[0] + cw / 2, 28, cells.cx[0] + cw / 2, 46, { color: S.MUTED, width: 1.4, head: 6 });
    s += S.text(W / 2, H - 10, '3AF in hex = 0011 1010 1111 in binary = 1657 in octal', { size: 13.5, weight: 700, anchor: 'middle', raw: true });
    return s + S.close();
  }

  EL.lesson({
    id: 'binary-numbers',
    subcategory: 'numbers',
    title: 'Binary, octal and hexadecimal',
    summary: 'Positional notation in any base, counting in binary, converting between binary, decimal, octal and hex in both directions, and why engineers write hex.',
    level: 'beginner',
    minutes: 35,
    objectives: [
      'Explain positional notation and the role of the base (radix)',
      'Convert a binary number to decimal by adding place values',
      'Convert a decimal number to binary, octal or hex by repeated division',
      'Convert between binary, octal and hexadecimal by grouping bits',
      'Use the words bit, nibble, byte and word, and work out how many values $n$ bits can hold',
    ],
    references: [
      { book: 'mano', where: 'Chapter 1, sections 1-3 Number Systems and 1-4 Arithmetic Operations (conversion from decimal)' },
      { book: 'brown', where: 'Chapter 1, section 1.5 Digital Representation of Information (1.5.1 Binary Numbers, 1.5.2 Conversion between Decimal and Binary Systems); Chapter 3, section 3.1 Positional Number Representation' },
      { book: 'hwang', where: 'Chapter 2, section 2.1 Binary Numbers' },
      { book: 'merrick', where: 'Chapter 10, Numbers and Math (how numbers are stored in hardware)' },
      { book: 'kleitz', where: 'Chapter 1, Number Systems and Codes (1-1 to 1-9, 1-11, 1-13)' },
      { book: 'maini', where: 'Chapter 1, Number Systems (1.1 to 1.16)' },
      { book: 'sarkar', where: 'Chapter 1, Combinational Circuits (1.6 Number System)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.1.2 Number Codes Used in Digital Electronics)' },
    ],
    tags: ['binary', 'hexadecimal', 'octal', 'number systems', 'conversion', 'bit', 'byte'],
    blocks: [
      {
        type: 'text',
        md:
          'A digital circuit only has to tell two states apart: a voltage that is clearly **low** or clearly **high**, a transistor that is **off** or **on**. Telling two states apart is easy and reliable even when the signal is noisy; telling ten different voltage levels apart would not be. So digital hardware counts with just two symbols, 0 and 1 — the [[Binary|binary]] system — and every number, letter, color and machine instruction ends up as a pattern of [[Bit|bits]].\n\n' +
          'Binary is not a strange new kind of arithmetic. It is the same place-value idea you already use for decimal numbers, with a different number of digits per position. Once you see that, converting between bases becomes a mechanical routine.',
      },
      { type: 'text', md: '## Place value works in any base' },
      {
        type: 'text',
        md:
          'In the decimal number 407 the digit 4 is worth four *hundreds*, the 0 is worth no *tens* and the 7 is worth seven *ones*. Each position is worth ten times the position to its right because there are ten digit symbols (0–9). The number of symbols is called the **base** or **radix**.\n\n' +
          'Nothing forces the base to be ten. With a base of 2 there are only the digits 0 and 1, and each position is worth **twice** the one to its right: 1, 2, 4, 8, 16, 32 … With base 8 ([[Octal|octal]]) the place values are 1, 8, 64, 512 …, and with base 16 ([[Hexadecimal|hexadecimal]]) they are 1, 16, 256, 4096 … To say which base a number is written in, we add a subscript: $1011_2$, $13_8$, $\\text{B}_{16}$ and $11_{10}$ are all the same quantity.',
      },
      {
        type: 'formula',
        tex: 'N = d_{n-1}\\,r^{n-1} + \\ldots + d_2\\,r^2 + d_1\\,r + d_0',
        caption: 'Value of an n-digit whole number written in base r',
        where: [
          ['N', 'the value of the number'],
          ['r', 'the base (radix): 2, 8, 10 or 16'],
          ['d_i', 'the digit in position $i$ (position 0 is the rightmost), $0 \\le d_i < r$'],
        ],
      },
      {
        type: 'figure',
        svg: placeValueSvg(),
        caption: 'The same rule in four bases: multiply each digit by the place value above it and add. Only the place values change with the base. The last three numbers are all eleven.',
      },
      { type: 'text', md: '## Counting in binary, octal and hex' },
      {
        type: 'text',
        md:
          'Counting works like a car odometer whose wheels only carry the digits 0 and 1. The rightmost wheel goes 0, 1 — and then it has run out of symbols, so it returns to 0 and advances the next wheel by one. That is why binary counting goes 0, 1, 10, 11, 100 … Hexadecimal needs sixteen symbols, so after 9 it borrows the letters **A–F** for the values ten to fifteen.',
      },
      {
        type: 'table',
        head: ['Decimal', 'Binary (4 bits)', 'Octal', 'Hex'],
        rows: countRows,
        caption: 'The first sixteen whole numbers. Notice that one hex digit covers exactly the sixteen 4-bit patterns.',
      },
      {
        type: 'sim',
        id: 'number-converter',
        params: { bits: 8, value: 75 },
        caption: 'Click any bit to flip it, or type in any of the four fields. The place values above the bits show where the decimal value comes from, the brackets show how bits group into hex and octal digits, and the “Working” panel shows the repeated division.',
      },
      { type: 'text', md: '## Binary to decimal: add the place values' },
      {
        type: 'text',
        md:
          'To read a binary number, write the place values over the bits — 1, 2, 4, 8 … from the right — and add up the place values that sit over a **1**. Bits that are 0 contribute nothing. The rightmost bit is the [[Least significant bit|least significant bit]] (LSB) and the leftmost is the [[Most significant bit|most significant bit]] (MSB).',
      },
      {
        type: 'example',
        title: 'Reading an 8-bit number',
        problem: 'What is $11010110_2$ in decimal?',
        steps: [
          'Place values for 8 bits, from left to right: 128, 64, 32, 16, 8, 4, 2, 1.',
          'Line them up with the bits `1 1 0 1 0 1 1 0`: the 1s are under 128, 64, 16, 4 and 2.',
          'Add them: 128 + 64 + 16 + 4 + 2 = 214.',
        ],
        answer: '$11010110_2 = 214_{10}$',
      },
      { type: 'text', md: '## Decimal to binary: repeated division by 2' },
      {
        type: 'text',
        md:
          'Going the other way, divide the number by 2 and write down the **remainder**. The remainder is 1 exactly when the number is odd — and a binary number is odd exactly when its last bit is 1. So the first remainder *is* the LSB. Dividing by 2 throws that bit away and shifts the rest one place to the right, so the next remainder is the next bit, and so on until the quotient reaches 0. Reading the remainders from the **last to the first** gives the binary number.\n\n' +
          'The same routine converts to any base: divide by 8 for octal, by 16 for hex. Each remainder is one digit of the new base.',
      },
      {
        type: 'example',
        title: 'Converting 156 to binary',
        problem: 'Write $156_{10}$ in binary.',
        steps: [
          '156 ÷ 2 = 78, remainder **0**  ← LSB',
          '78 ÷ 2 = 39, remainder **0**',
          '39 ÷ 2 = 19, remainder **1**',
          '19 ÷ 2 = 9, remainder **1**',
          '9 ÷ 2 = 4, remainder **1**',
          '4 ÷ 2 = 2, remainder **0**',
          '2 ÷ 2 = 1, remainder **0**',
          '1 ÷ 2 = 0, remainder **1**  ← MSB (the quotient is 0, so stop)',
          'Read the remainders from the bottom up: `1001 1100`. Check: 128 + 16 + 8 + 4 = 156.',
        ],
        answer: '$156_{10} = 10011100_2$',
      },
      {
        type: 'figure',
        svg: divisionSvg(),
        caption: 'Why the method works. In binary, dividing by 2 just drops the last bit, and the bit that drops off is the remainder. So the bits come out one at a time, least significant first.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'A quicker way for small numbers',
        md: 'For numbers below a few hundred you can also work from the top: take away the largest power of 2 that fits, write a 1 in that position, and repeat with what is left. For 156: 156 − 128 = 28, 28 − 16 = 12, 12 − 8 = 4, 4 − 4 = 0, so the 1s are in the 128, 16, 8 and 4 positions.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'What is $101101_2$ in decimal?',
          answer: 45,
          tolerance: 1e-6,
          placeholder: 'a whole number',
          calc: { base: 'bin', value: '101101', to: 'dec' },
          explain: 'Place values of the 1s: 32 + 8 + 4 + 1 = **45**.',
        },
      },
      { type: 'text', md: '## Bits, nibbles, bytes and words' },
      {
        type: 'text',
        md:
          'Bits are grouped into units with their own names. Four bits make a [[Nibble|nibble]] (one hex digit), eight bits make a [[Byte|byte]], and a [[Word|word]] is the natural width a particular processor works with — 8, 16, 32 or 64 bits. With $n$ bits there are $2^n$ different patterns, so an unsigned $n$-bit number can hold every whole number from 0 up to $2^n - 1$.',
      },
      {
        type: 'formula',
        tex: '\\text{patterns} = 2^{n} \\quad \\quad N_{max} = 2^{n} - 1',
        caption: 'How much n bits can hold (unsigned)',
        where: [['n', 'number of bits']],
      },
      {
        type: 'table',
        head: ['Name', 'Bits', 'Different values', 'Unsigned range'],
        rows: [
          ['bit', '1', '2', '0 – 1'],
          ['nibble', '4', '16', '0 – 15 (one hex digit)'],
          ['byte', '8', '256', '0 – 255 (two hex digits)'],
          ['16-bit word', '16', '65,536', '0 – 65,535'],
          ['32-bit word', '32', '4,294,967,296', '0 – 4,294,967,295'],
        ],
        caption: 'Common groupings of bits.',
      },
      {
        type: 'figure',
        svg: wordSvg(),
        caption: 'One 16-bit word and the names of its parts. Each nibble is one hex digit, so a byte is two hex digits and this word is written 3AF0.',
      },
      { type: 'text', md: '## Octal and hex: shorthand for binary' },
      {
        type: 'text',
        md:
          'Long rows of 0s and 1s are hard for people to read and easy to miscopy. Because $8 = 2^3$ and $16 = 2^4$, every octal digit stands for exactly **three** bits and every hex digit for exactly **four**. Converting is therefore a matter of grouping — no arithmetic needed:\n\n' +
          '* **Binary → hex:** split the bits into groups of four starting from the right (pad the left with 0s) and replace each group by one hex digit.\n' +
          '* **Hex → binary:** replace each hex digit by its 4-bit pattern.\n' +
          '* Octal works the same way with groups of **three**.\n\n' +
          'Hex has won over octal in most of digital electronics because a byte is exactly two hex digits. Memory addresses, register contents, color codes such as `#3AF0C2` and the bytes in a file dump are all written in hex.',
      },
      {
        type: 'example',
        title: 'One number, four bases',
        problem: 'Write $\\text{3AF}_{16}$ in binary, decimal and octal.',
        steps: [
          'Hex → binary, one digit at a time: 3 → `0011`, A → `1010`, F → `1111`, so $\\text{3AF}_{16}$ = `0011 1010 1111`.',
          'Hex → decimal with place values 256, 16, 1: 3 × 256 + 10 × 16 + 15 × 1 = 768 + 160 + 15 = 943.',
          'Binary → octal: regroup the same bits in threes from the right: `001 110 101 111` → 1, 6, 5, 7.',
        ],
        answer: '$\\text{3AF}_{16} = 0011\\,1010\\,1111_2 = 943_{10} = 1657_8$',
      },
      {
        type: 'figure',
        svg: groupingSvg(),
        caption: 'The bits of the example grouped both ways. The bits themselves never change: hex and octal are only two ways of reading the same row in chunks.',
      },
      {
        type: 'example',
        title: 'Decimal to hex by repeated division',
        problem: 'Write $500_{10}$ in hexadecimal.',
        steps: [
          '500 ÷ 16 = 31, remainder 4 → digit **4** (least significant)',
          '31 ÷ 16 = 1, remainder 15 → digit **F**',
          '1 ÷ 16 = 0, remainder 1 → digit **1**',
          'Read upward: 1F4. Check: 1 × 256 + 15 × 16 + 4 = 500.',
        ],
        answer: '$500_{10} = \\text{1F4}_{16}$',
      },
      {
        type: 'keys',
        title: 'Checking a conversion on the calculator',
        caption: 'Do the conversion by hand first, then use the calculator only to check it. Start a hex number with `0x` and a binary number with `0B`, press =, and read HEX or BIN on the line under the result.',
        calc: [
          { base: 'hex', value: '3AF', to: 'dec', label: '3AF in decimal' },
          { base: 'hex', value: '3AF', to: 'bin', label: '3AF in binary' },
          { base: 'dec', value: '500', to: 'hex', label: '500 in hex' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Which binary pattern is $\\text{C5}_{16}$?',
          choices: ['`1100 0101`', '`1010 0101`', '`0101 1100`', '`1100 0011`'],
          answer: 0,
          explain: 'C = 12 = `1100` and 5 = `0101`; write the two nibbles side by side: `1100 0101`.',
        },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'How the base is written in practice',
        md: 'Subscripts are awkward to type, so software and hardware tools use prefixes or suffixes: `0x3AF` or `3AFh` for hex and `0b1101` for binary in C-like languages; `12\'h3AF` in Verilog; `X"3AF"` in VHDL. A number with no marking is normally decimal.\n\nThe course calculator converts between these bases, so you can check any conversion you do by hand: see [Number bases and logic](#lesson-calc-base-n).',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: fractions in binary',
        md:
          'Positions to the right of the binary point are worth ½, ¼, ⅛ … so $0.101_2 = 0.5 + 0.125 = 0.625$. To convert a decimal fraction, **multiply** by 2 repeatedly and collect the whole-number parts: 0.625 × 2 = **1**.25, 0.25 × 2 = **0**.5, 0.5 × 2 = **1**.0 → $0.101_2$.\n\n' +
          'Some simple decimal fractions never end in binary. 0.1 × 2 = 0.2, 0.4, 0.8, 1.6, 1.2, 0.4 … repeats forever, so 0.1 cannot be stored exactly in a finite number of bits — one reason computers show tiny rounding errors with decimal money values.',
      },
      {
        type: 'keypoints',
        items: [
          'In base $r$ each position is worth $r$ times the position to its right; binary uses $r = 2$ and the digits 0 and 1.',
          'Binary → decimal: add the place values (1, 2, 4, 8 …) of the 1 bits.',
          'Decimal → any base: divide repeatedly by the base and read the remainders from the last to the first.',
          'One hex digit = 4 bits (a nibble); one octal digit = 3 bits. Convert by grouping bits from the right.',
          '$n$ bits give $2^n$ patterns; unsigned they cover 0 to $2^n - 1$. A byte (8 bits) holds 0–255, written as two hex digits.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'Convert `1011 0011`₂ to decimal.',
        answer: 179,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        calc: { base: 'bin', value: '10110011', to: 'dec' },
        explain: '128 + 32 + 16 + 2 + 1 = **179**.',
      },
      {
        type: 'text',
        q: 'Write $77_{10}$ in binary.',
        answer: ['1001101', '01001101', '0100 1101', '100 1101', '0b1001101'],
        placeholder: 'e.g. 101 1100',
        calc: { base: 'dec', value: '77', to: 'bin' },
        explain: '77 ÷ 2 → remainders 1, 0, 1, 1, 0, 0, 1 (LSB first). Reading upward: `1001101` (64 + 8 + 4 + 1 = 77).',
      },
      {
        type: 'mcq',
        q: 'How many different values can a 10-bit binary number represent?',
        choices: ['10', '100', '1000', '1024'],
        answer: 3,
        calc: '2^10',
        explain: 'Each extra bit doubles the number of patterns: $2^{10} = 1024$ (from 0 to 1023 unsigned).',
      },
      {
        type: 'numeric',
        q: 'What is the largest unsigned number that fits in 12 bits?',
        answer: 4095,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        calc: '2^12-1',
        explain: '$2^{12} - 1 = 4096 - 1 = $ **4095** (hex FFF: three nibbles all 1).',
      },
      {
        type: 'tf',
        q: 'Every hexadecimal digit corresponds to exactly four bits.',
        answer: true,
        explain: 'Hex has 16 digits and $2^4 = 16$, so each digit is one 4-bit pattern (a nibble). That is what makes hex ↔ binary conversion so easy.',
      },
      {
        type: 'match',
        q: 'Match each hex digit with its 4-bit pattern.',
        pairs: [['A', '1010'], ['7', '0111'], ['F', '1111'], ['4', '0100']],
        explain: 'A = 10 = 8 + 2, 7 = 4 + 2 + 1, F = 15 = 8 + 4 + 2 + 1, 4 = 4.',
      },
      {
        type: 'order',
        q: 'Put these numbers in order from **smallest** to **largest**.',
        items: ['$10011_2$', '$15_{16}$', '$23_{10}$', '$30_8$'],
        explain: '$10011_2 = 19$, $15_{16} = 21$, $23_{10} = 23$, $30_8 = 24$.',
      },
      {
        type: 'multi',
        q: 'Which of these are **equal to 100 in decimal**? Select all that apply.',
        choices: ['$64_{16}$', '$1100100_2$', '$144_8$', '$100_{16}$'],
        answer: [0, 1, 2],
        explain: '$64_{16} = 6·16 + 4 = 100$; $1100100_2 = 64 + 32 + 4 = 100$; $144_8 = 64 + 32 + 4 = 100$. But $100_{16} = 256$.',
      },
      { type: 'gen', exercise: 'hex-binary-convert' },
      { type: 'gen', exercise: 'decimal-to-binary' },
    ],
  });
})();
