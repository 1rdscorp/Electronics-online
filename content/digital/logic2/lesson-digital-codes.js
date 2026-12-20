/* Digital → Number systems — lesson: BCD, Gray code and ASCII */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.logic2Kit.svg;

  /* Counting 0 … 7 and back to 0 in binary and in Gray code; the bits that change are marked. */
  function grayFig(nar) {
    const W = nar ? 340 : 460;
    const rows = 9;
    const top = 50;
    const rh = 25;
    const H = top + rows * rh + 12;
    const cs = nar ? 21 : 23;
    const col = nar ? { n: 30, b: 46, bc: 128, g: 186, gc: 268 } : { n: 44, b: 74, bc: 168, g: 250, gc: 346 };
    const gray = (k) => k ^ (k >> 1);
    let s = S.open(W, H, 'Counting from 0 to 7 and back to 0 in 3-bit binary and in 3-bit Gray code, with the bits that change at each step highlighted');
    s += S.text(col.n, 22, 'count', { anchor: 'middle', size: 11.5, color: 'var(--c-muted)', weight: 600 });
    s += S.text(col.b + (3 * cs + 4) / 2, 22, 'binary', { anchor: 'middle', size: 12.5, weight: 700 });
    s += S.text(col.g + (3 * cs + 4) / 2, 22, 'Gray code', { anchor: 'middle', size: 12.5, weight: 700, color: 'var(--c-accent)' });
    [col.bc, col.gc].forEach((cx) => {
      // on a phone the label goes on two lines so it does not run into the column titles
      if (nar) s += S.text(cx + 10, 15, 'bits', { anchor: 'middle', size: 10, color: 'var(--c-muted)' }) + S.text(cx + 10, 27, 'changed', { anchor: 'middle', size: 10, color: 'var(--c-muted)' });
      else s += S.text(cx + 10, 22, 'bits changed', { anchor: 'middle', size: 10.5, color: 'var(--c-muted)' });
    });
    for (let r = 0; r < rows; r++) {
      const k = r % 8;
      const prev = r ? (r - 1) % 8 : null;
      const y = top + r * rh;
      s += S.text(col.n, y + 4, r === 8 ? '0' : String(k), { anchor: 'middle', size: 12.5, mono: true, weight: 700, color: r === 8 ? 'var(--c-muted)' : 'var(--c-ink)' });
      [['b', k, prev], ['g', gray(k), prev == null ? null : gray(prev)]].forEach(([c, v, pv]) => {
        let changed = 0;
        for (let i = 0; i < 3; i++) {
          const bit = (v >> (2 - i)) & 1;
          const ch = pv != null && ((pv >> (2 - i)) & 1) !== bit;
          if (ch) changed++;
          const x = col[c] + i * (cs + 2);
          s += S.rect(x, y - cs / 2 - 1, cs, cs, { rx: 4, fill: ch ? 'var(--c-accent)' : 'var(--c-panel)', color: ch ? 'var(--c-accent)' : 'var(--c-line)', width: 1.2 });
          s += S.text(x + cs / 2, y + 4, String(bit), { anchor: 'middle', size: 12.5, mono: true, weight: 700, color: ch ? 'var(--c-panel)' : 'var(--c-ink)' });
        }
        if (pv != null) {
          const good = changed === 1;
          s += S.text(col[c + 'c'] + 10, y + 4, String(changed), { anchor: 'middle', size: 12.5, weight: 700, mono: true, color: good ? 'var(--c-good)' : 'var(--c-bad)' });
        }
      });
    }
    s += S.line(8, top + 7.5 * rh, W - 8, top + 7.5 * rh, { color: 'var(--c-line)', width: 1, dash: '4 4' });
    return s + S.close();
  }

  /* Stage 8: a seven-segment digit with its segment names, the digit 4 lit, and the segment byte DP g f e d c b a. */
  function segFig() {
    const W = 470;
    const H = 206;
    const L = 62;
    const T = 11;
    const gap = 2;
    const hseg = (x, y, on) => {
      const a = x + gap;
      const b = x + L - gap;
      const pts = [[a, y], [a + T / 2, y - T / 2], [b - T / 2, y - T / 2], [b, y], [b - T / 2, y + T / 2], [a + T / 2, y + T / 2]];
      return '<polygon points="' + pts.map((q) => q.join(',')).join(' ') + '" style="fill:' + (on ? 'var(--c-accent)' : 'var(--c-panel)') + ';stroke:' + (on ? 'var(--c-accent)' : 'var(--c-line)') + ';stroke-width:1.3"/>';
    };
    const vseg = (x, y, on) => {
      const a = y + gap;
      const b = y + L - gap;
      const pts = [[x, a], [x + T / 2, a + T / 2], [x + T / 2, b - T / 2], [x, b], [x - T / 2, b - T / 2], [x - T / 2, a + T / 2]];
      return '<polygon points="' + pts.map((q) => q.join(',')).join(' ') + '" style="fill:' + (on ? 'var(--c-accent)' : 'var(--c-panel)') + ';stroke:' + (on ? 'var(--c-accent)' : 'var(--c-line)') + ';stroke-width:1.3"/>';
    };
    const digit = (X, Y, lit, labels) => {
      const on = (k) => lit.includes(k);
      let d = hseg(X, Y, on('a')) + hseg(X, Y + L, on('g')) + hseg(X, Y + 2 * L, on('d'));
      d += vseg(X, Y, on('f')) + vseg(X + L, Y, on('b')) + vseg(X, Y + L, on('e')) + vseg(X + L, Y + L, on('c'));
      d += S.circle(X + L + 14, Y + 2 * L + 2, 4.5, { fill: on('p') ? 'var(--c-accent)' : 'var(--c-panel)', color: 'var(--c-line)', width: 1.3 });
      if (labels) {
        const o = { anchor: 'middle', size: 12.5, weight: 700, color: 'var(--c-ink)', mono: true };
        d += S.text(X + L / 2, Y - 10, 'a', o) + S.text(X + L + 17, Y + L / 2 + 4, 'b', o) + S.text(X + L + 17, Y + 1.5 * L + 4, 'c', o);
        d += S.text(X + L / 2, Y + 2 * L + 22, 'd', o) + S.text(X - 17, Y + 1.5 * L + 4, 'e', o) + S.text(X - 17, Y + L / 2 + 4, 'f', o);
        d += S.text(X + L / 2, Y + L - 10, 'g', o) + S.text(X + L + 25, Y + 2 * L + 20, 'DP', Object.assign({}, o, { size: 10.5 }));
      }
      return d;
    };
    let s = S.open(W, H, 'A seven-segment digit with segments a to g and the decimal point labeled, the digit 4 lit (segments b, c, f, g), and the segment byte DP g f e d c b a = 0110 0110 = 0x66');
    s += digit(40, 34, [], true);
    s += digit(160, 34, ['b', 'c', 'f', 'g'], false);
    s += S.text(71, 196, 'segment names', { anchor: 'middle', size: 11.5, color: 'var(--c-muted)' });
    s += S.text(191, 196, 'digit 4', { anchor: 'middle', size: 11.5, color: 'var(--c-muted)' });
    // the byte: bit 7 … bit 0 = DP g f e d c b a
    const names = ['DP', 'g', 'f', 'e', 'd', 'c', 'b', 'a'];
    const bits = [0, 1, 1, 0, 0, 1, 1, 0];
    const cx = 268;
    const cw = 24;
    names.forEach((nm, i) => {
      const x = cx + i * cw;
      s += S.text(x + cw / 2, 70, nm, { anchor: 'middle', size: 11.5, weight: 700, mono: true, color: 'var(--c-muted)' });
      s += S.rect(x, 78, cw, 28, { rx: 3, fill: bits[i] ? 'var(--c-accent)' : 'var(--c-panel)', color: bits[i] ? 'var(--c-accent)' : 'var(--c-line)', width: 1.2 });
      s += S.text(x + cw / 2, 97, String(bits[i]), { anchor: 'middle', size: 13, weight: 700, mono: true, color: bits[i] ? 'var(--c-panel)' : 'var(--c-ink)' });
    });
    s += S.text(cx, 52, 'bit 7', { size: 10.5, color: 'var(--c-muted)' }) + S.text(cx + 8 * cw, 52, 'bit 0', { anchor: 'end', size: 10.5, color: 'var(--c-muted)' });
    s += S.text(cx + 4 * cw, 132, '0110 0110 = 0x66', { anchor: 'middle', size: 13, weight: 700, mono: true });
    s += S.text(cx + 4 * cw, 152, 'active-high (common cathode)', { anchor: 'middle', size: 11, color: 'var(--c-muted)' });
    s += S.text(cx + 4 * cw, 176, 'inverted: 1001 1001 = 0x99', { anchor: 'middle', size: 12, weight: 600, mono: true, color: 'var(--c-ink)' });
    s += S.text(cx + 4 * cw, 194, 'active-low (common anode)', { anchor: 'middle', size: 11, color: 'var(--c-muted)' });
    return s + S.close();
  }

  EL.lesson({
    id: 'digital-codes',
    subcategory: 'numbers',
    title: 'BCD, Gray code and ASCII',
    summary: 'Binary is not the only way to give meaning to bits: BCD for decimal digits (and its +6 correction when adding), excess-3, Gray code for sensors and K-maps, ASCII and UTF-8 for text, and parity bits that catch transmission errors.',
    level: 'beginner',
    minutes: 40,
    objectives: [
      'Encode and decode decimal numbers in BCD and excess-3, and add BCD numbers using the +6 correction',
      'Convert between binary and Gray code with XOR, and explain why rotary encoders and Karnaugh maps use Gray order',
      'Find the ASCII code of a character and explain how UTF-8 extends ASCII to all of Unicode',
      'Add an even or odd parity bit, say which errors it detects, and describe the idea behind Hamming codes',
    ],
    references: [
      { book: 'brown', where: 'Chapter 1, section 1.5.3 ASCII Character Code; Chapter 3, section 3.7.3 Binary-Coded-Decimal Representation; Chapter 2, section 2.11 Minimization and Karnaugh Maps (Gray-code order of rows and columns)' },
      { book: 'mano', where: 'Chapter 1, sections 1-5 Decimal Codes, 1-6 Alphanumeric Codes (including the parity bit) and 1-7 Gray Codes' },
      { book: 'mano', where: 'Chapter 2, section 2-6 Exclusive-OR Operator and Gates (odd function, parity generation and checking)' },
      { book: 'maini', where: 'Chapter 2, sections 2.1 Binary Coded Decimal (8421, 4221 and 5421 BCD), 2.2 Excess-3 Code, 2.5 Seven-segment Display Code and 2.6 Error Detection and Correction Codes' },
    ],
    tags: ['BCD', 'binary-coded decimal', 'excess-3', 'Gray code', 'ASCII', 'Unicode', 'UTF-8', 'parity', 'Hamming code', 'codes'],
    blocks: [
      {
        type: 'text',
        md:
          'A string of bits means nothing by itself. `0100 0001` is the number 65 if you read it as plain [[Binary|binary]], the letter **A** if a terminal reads it as text, and the decimal digits **4 1** if a pocket calculator reads it as two decimal digits. A **code** is simply an agreement about which bit pattern stands for which symbol.\n\n' +
          'Plain binary is the best agreement for arithmetic, but it is not the best for everything. Seven-segment displays want **decimal digits**. A position sensor wants a code where a reading taken *during* a change is never wildly wrong. A keyboard wants **letters**. A radio link wants to know when a bit was **damaged** on the way. This lesson shows the codes that solve each of these problems — and how little logic they need.',
      },
      { type: 'text', md: '## BCD: one nibble per decimal digit' },
      {
        type: 'text',
        md:
          'In **[[BCD|binary-coded decimal]]** (BCD) every decimal digit is written separately as a 4-bit [[Nibble|nibble]] with the weights 8, 4, 2, 1. The number 739 becomes three nibbles:\n\n' +
          '| decimal digit | 7 | 3 | 9 |\n|---|---|---|---|\n| BCD nibble | `0111` | `0011` | `1001` |\n\n' +
          'Compare that with plain binary: $739 = 1011100011_2$ needs only 10 bits, BCD needs 12. Four bits could count to 15, but BCD only uses the patterns 0000 to 1001 — the six patterns **1010 to 1111 are invalid** in BCD. That waste is the price for an easy conversion: to show a BCD number on displays you never need to divide by ten, you simply send each nibble to its own [[Seven-segment display|seven-segment decoder]].\n\n' +
          'You meet BCD in digital clocks and real-time-clock chips (which store seconds, minutes and hours as BCD), in meters with decimal displays, and in financial software, where amounts like 0.10 must be stored exactly — a value that plain binary fractions cannot represent.',
      },
      {
        type: 'table',
        caption: 'The ten decimal digits in BCD (8421) and in excess-3',
        head: ['Digit', 'BCD 8421', 'Excess-3', 'Digit', 'BCD 8421', 'Excess-3'],
        rows: [
          ['0', '`0000`', '`0011`', '5', '`0101`', '`1000`'],
          ['1', '`0001`', '`0100`', '6', '`0110`', '`1001`'],
          ['2', '`0010`', '`0101`', '7', '`0111`', '`1010`'],
          ['3', '`0011`', '`0110`', '8', '`1000`', '`1011`'],
          ['4', '`0100`', '`0111`', '9', '`1001`', '`1100`'],
        ],
      },
      {
        type: 'sim',
        id: 'code-explorer',
        params: { mode: 'codes', value: 73 },
        caption: 'One number, many codes. Move the slider and compare the plain binary, Gray, BCD, excess-3 and ASCII forms of the same value. Notice that BCD changes one nibble at a time as the decimal digits change, while binary changes in less obvious ways.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'How many of the 16 possible 4-bit patterns are **not** used as BCD digits?',
          answer: 6,
          tolerance: 0,
          calc: '2^4-10',
          explain: 'BCD uses 0000 … 1001 for the digits 0 … 9, so 16 − 10 = **6** patterns (1010 … 1111) are invalid.',
        },
      },
      { type: 'text', md: '## Adding in BCD: the +6 correction' },
      {
        type: 'text',
        md:
          'A BCD adder adds one digit at a time with an ordinary 4-bit binary adder. As long as the digit sum is 9 or less the result is already a valid BCD digit. When it is **10 or more**, the 4-bit result is wrong in one of two ways: it lands on one of the six invalid patterns (10 … 15), or it overflows past 15 and produces a carry out of the 4-bit adder (16 … 19).\n\n' +
          'Both problems have the same cure: **add 6** (`0110`). Adding 6 skips exactly the six unused patterns, so the lower four bits become the correct decimal digit and a carry of 1 goes to the next digit.',
      },
      {
        type: 'formula',
        tex: R`K = c_{4} + z_{3}\,z_{2} + z_{3}\,z_{1}`,
        caption: 'Add 0110 to the 4-bit digit sum (and send a carry to the next digit) whenever K = 1',
        where: [
          ['z_3 z_2 z_1 z_0', 'the 4-bit sum from the binary adder'],
          ['c_4', 'the carry out of the 4-bit binary adder (sum ≥ 16)'],
          ['z_3 z_2,\\; z_3 z_1', 'true for the invalid patterns 1100–1111 and 1010–1011'],
        ],
      },
      {
        type: 'example',
        title: 'Adding 58 + 67 in BCD',
        problem: 'Add the BCD numbers `0101 1000` (58) and `0110 0111` (67) and give the result in BCD.',
        steps: [
          'Units: 8 + 7 → `1000` + `0111` = `1111` (15). That is an invalid BCD pattern ($z_3 z_2 = 1$), so add 6: `1111` + `0110` = `1 0101`. Units digit **5**, carry 1.',
          'Tens: 5 + 6 + carry 1 → `0101` + `0110` + 1 = `1100` (12). Again invalid, so add 6: `1100` + `0110` = `1 0010`. Tens digit **2**, carry 1.',
          'Hundreds: only the carry is left → digit **1** = `0001`.',
          'Check in decimal: 58 + 67 = 125 ✓.',
        ],
        answer: '`0001 0010 0101` = 125',
      },
      {
        type: 'sim',
        id: 'code-explorer',
        params: { mode: 'bcd', X: 58, Y: 67 },
        caption: 'A two-digit BCD adder. Each digit stage adds in binary, checks “Z > 9?” and, if needed, adds 0110 and sends a carry to the next stage. Try sums that need no correction, one correction and two corrections.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Excess-3: a code that complements itself',
        md: 'In **[[Excess-3 code|excess-3]]** each digit is stored as its value plus 3 (see the table above). Its useful property: inverting all four bits gives the code of $9 - d$, the *nines’ complement* that old decimal adders used for subtraction. For example 2 is `0101`; inverted, `1010` is the excess-3 code of 7 = 9 − 2. Excess-3 is mostly of historical interest today, but it shows that a well-chosen code can make a later operation almost free.',
      },
      { type: 'text', md: '## Weighted and self-complementing codes' },
      {
        type: 'text',
        md:
          'BCD is more precisely the **8421 code**: the four bits carry the weights 8, 4, 2 and 1, and a digit is the sum of the weights of its 1 bits. Any code that works like this is a [[Weighted code|weighted code]], and 8421 is not the only one. With the weights 2, 4, 2, 1 (the *2421* or Aiken code) or 5, 4, 2, 1 some digits could be written in two ways — in 2421 the digit 2 is `0010` or `1000` — so each code simply fixes one pattern per digit, as in the table. Excess-3 is **not** weighted: `0011` standing for 0 would need $w_1 + w_0 = 0$, and `0100` standing for 1 needs $w_2 = 1$; but then `0111` would be worth $1 + 0 = 1$, while in excess-3 it stands for 4.\n\n' +
          'A code is [[Self-complementing code|self-complementing]] when inverting all four bits of the digit $d$ gives the code of $9 - d$, its nines’ complement. Excess-3 has this property, and so has 2421: 3 = `0011` inverts to `1100` = 2 + 4 = 6. 8421 has not: 3 = `0011` inverts to `1100`, which is not a BCD digit at all.\n\n' +
          'For a weighted code there is a quick test. Inverting every bit turns a value $d$ into (sum of the weights) − $d$, so the weights must add up to **9**: 2 + 4 + 2 + 1 = 9 works, 8 + 4 + 2 + 1 = 15 and 5 + 4 + 2 + 1 = 12 cannot. (The sum is necessary, not sufficient: the patterns must also be chosen in complementary pairs, as 2421 does.)\n\n' +
          'Why did anyone care? Decimal machines subtracted by adding the nines’ complement of the subtrahend and an end-around carry — the decimal cousin of [one’s complement arithmetic](#lesson-signed-numbers). With a self-complementing code that complement costs nothing but one inverter per bit.',
      },
      {
        type: 'formula',
        tex: R`d = w_{3}\,b_{3} + w_{2}\,b_{2} + w_{1}\,b_{1} + w_{0}\,b_{0}`,
        caption: 'The value of a digit in a weighted code',
        where: [
          ['d', 'the decimal digit the 4-bit pattern stands for'],
          ['w_3 \\ldots w_0', 'the fixed weights of the four bit positions (8, 4, 2, 1 for BCD; 2, 4, 2, 1 for the 2421 code)'],
          ['b_3 \\ldots b_0', 'the bits of the pattern, 0 or 1'],
        ],
      },
      {
        type: 'table',
        caption: 'The ten decimal digits in three weighted codes and in excess-3. Self-complementing codes pair 0 with 9, 1 with 8, 2 with 7, 3 with 6 and 4 with 5: each pair is the bitwise inverse of the other.',
        head: ['Digit', '8421 (BCD)', '2421', '5421', 'Excess-3'],
        rows: [
          ['0', '`0000`', '`0000`', '`0000`', '`0011`'],
          ['1', '`0001`', '`0001`', '`0001`', '`0100`'],
          ['2', '`0010`', '`0010`', '`0010`', '`0101`'],
          ['3', '`0011`', '`0011`', '`0011`', '`0110`'],
          ['4', '`0100`', '`0100`', '`0100`', '`0111`'],
          ['5', '`0101`', '`1011`', '`1000`', '`1000`'],
          ['6', '`0110`', '`1100`', '`1001`', '`1001`'],
          ['7', '`0111`', '`1101`', '`1010`', '`1010`'],
          ['8', '`1000`', '`1110`', '`1011`', '`1011`'],
          ['9', '`1001`', '`1111`', '`1100`', '`1100`'],
          ['weighted?', 'yes (sum 15)', 'yes (sum 9)', 'yes (sum 12)', 'no'],
          ['self-complementing?', 'no', 'yes', 'no', 'yes'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'In the 2421 code the digit 1 is `0001`. Without looking at the table, use the self-complementing property to write the code of 8.',
          answer: ['1110', '0b1110'],
          placeholder: '4 bits',
          explain: '8 = 9 − 1, so its code is the bitwise inverse of the code of 1: `0001` → **`1110`**. Check with the weights: 2 + 4 + 2 + 0 = 8 ✓.',
        },
      },
      { type: 'text', md: '## Gray code: only one bit changes' },
      {
        type: 'text',
        md:
          'Picture a rotary knob with a disc inside. Light sensors read a 4-bit pattern printed on the disc, and the pattern tells you the knob position. With plain binary, turning from position 7 (`0111`) to 8 (`1000`) flips **all four bits** at once. No two sensors are mounted in exactly the same place, so for a brief moment some bits show the old value and some the new one — the reading may be `1111` (15) or `0000` (0), wildly wrong.\n\n' +
          'The **[[Gray code]]** orders the patterns so that neighboring values differ in **exactly one bit**, including the wrap-around from the last value back to 0. Then a reading taken during a change can only be the old position or the new one — never a value somewhere else.',
      },
      {
        type: 'figure',
        svg: grayFig(false),
        svgNarrow: grayFig(true),
        caption: 'Counting 0 → 7 → 0 with 3 bits. The highlighted bits are those that change at each step. Binary changes up to 3 bits at once (3 → 4 and 7 → 0); Gray code always changes exactly one.',
      },
      {
        type: 'sim',
        id: 'gray-encoder',
        caption: 'Two encoder discs turn together under the same slightly crooked row of sensors. The binary disc produces false readings (red dots) at boundaries where several bits change; the Gray disc never does. Park the discs just before 7 → 8 and sweep slowly to see why.',
      },
      {
        type: 'text',
        md:
          'The code above is the *reflected* Gray code. You can build it for any number of bits by mirroring: write the $n$-bit list, write it again upside down underneath, then put a 0 in front of the top half and a 1 in front of the bottom half. Fortunately you never have to write out the list — a conversion takes one [[XOR gate|XOR]] per bit.',
      },
      {
        type: 'formula',
        tex: R`g_{n-1} = b_{n-1}, \qquad g_{i} = b_{i+1} \oplus b_{i}`,
        caption: 'Binary → Gray: keep the MSB, then XOR each pair of neighboring binary bits',
        where: [
          ['b_i', 'bit $i$ of the binary number ($i = 0$ is the least significant bit)'],
          ['g_i', 'bit $i$ of the Gray code'],
          ['\\oplus', 'exclusive OR: 1 when the two bits differ'],
        ],
      },
      {
        type: 'formula',
        tex: R`b_{n-1} = g_{n-1}, \qquad b_{i} = b_{i+1} \oplus g_{i}`,
        caption: 'Gray → binary: keep the MSB, then XOR each Gray bit with the binary bit you just found (work from left to right)',
        where: [
          ['b_{i+1}', 'the binary bit found in the previous step, one place to the left'],
          ['g_i', 'bit $i$ of the Gray code being converted'],
        ],
      },
      {
        type: 'example',
        title: 'Converting in both directions',
        problem: 'Convert the binary number 1011 to Gray code, and the Gray code 1101 back to binary.',
        steps: [
          'Binary → Gray, 1011: $g_3 = 1$, $g_2 = 1 \\oplus 0 = 1$, $g_1 = 0 \\oplus 1 = 1$, $g_0 = 1 \\oplus 1 = 0$ → **1110**.',
          'Gray → binary, 1101: $b_3 = 1$, $b_2 = b_3 \\oplus g_2 = 1 \\oplus 1 = 0$, $b_1 = b_2 \\oplus g_1 = 0 \\oplus 0 = 0$, $b_0 = b_1 \\oplus g_0 = 0 \\oplus 1 = 1$ → **1001**.',
          'Check the second one forward: 1001 → $g$ = 1, 1⊕0 = 1, 0⊕0 = 0, 0⊕1 = 1 → 1101 ✓.',
        ],
        answer: '1011₂ → Gray 1110; Gray 1101 → 1001₂ (= 9)',
      },
      {
        type: 'text',
        md:
          'Where else Gray code appears:\n\n' +
          '* **[[Karnaugh map|Karnaugh maps]]** label their rows and columns 00, 01, 11, 10 — the 2-bit Gray code — so that neighboring cells differ in one variable and can be grouped.\n' +
          '* **Counters read by a different clock.** When one part of a chip counts and another part, running on an unrelated clock, reads the count (for example the read and write pointers of a FIFO buffer between two clock domains), the count is kept in Gray code. A sample taken while the counter changes is then off by at most one step instead of being garbage.\n' +
          '* **Low-power counters and address buses**, because fewer bits switch per step and every switching bit costs energy.\n\n' +
          'Gray code is useless for arithmetic, though: to add or compare values you convert back to binary first.',
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'What is the Gray code of the binary number 0110?',
          answer: ['0101', '0b0101'],
          placeholder: 'e.g. 0011',
          explain: 'Keep the MSB 0, then XOR neighbors: 0⊕1 = 1, 1⊕1 = 0, 1⊕0 = 1 → **0101**.',
        },
      },
      { type: 'text', md: '## Text: ASCII and Unicode' },
      {
        type: 'text',
        md:
          '**[[ASCII]]** (American Standard Code for Information Interchange) assigns a 7-bit code, 0 to 127, to the characters of an English keyboard. The layout is cleverer than it first looks:\n\n' +
          '* Codes 0–31 and 127 are **control characters** that do not print: line feed (LF, 10), carriage return (CR, 13), tab (9), escape (27).\n' +
          '* The digits `0` … `9` are `0x30` … `0x39`. The low nibble is the digit itself, so converting a received digit character to its value is just “keep the low four bits”.\n' +
          '* Capital letters start at `A` = `0x41`, small letters at `a` = `0x61`. Upper and lower case differ only in **bit 5** (value 32), so changing case is a single bit flip.\n\n' +
          'Because computers store 8-bit bytes, an ASCII character usually sits in a byte with the top bit 0 — or, in older serial links, with a parity bit in that position (see below).',
      },
      {
        type: 'table',
        caption: 'Some ASCII codes',
        head: ['Character', 'Decimal', 'Hex', 'Binary (7 bits)'],
        rows: [
          ['space', '32', '`0x20`', '`010 0000`'],
          ['`0`', '48', '`0x30`', '`011 0000`'],
          ['`7`', '55', '`0x37`', '`011 0111`'],
          ['`A`', '65', '`0x41`', '`100 0001`'],
          ['`Z`', '90', '`0x5A`', '`101 1010`'],
          ['`a`', '97', '`0x61`', '`110 0001`'],
          ['line feed (LF)', '10', '`0x0A`', '`000 1010`'],
        ],
      },
      {
        type: 'text',
        md:
          '128 codes are not enough for the world’s scripts. **[[Unicode]]** gives every character — Latin, Greek, Chinese, mathematical symbols, emoji — a number called a *code point*, written like U+20AC (the euro sign). More than a million code points are possible.\n\n' +
          'Code points still have to be turned into bytes. The encoding used almost everywhere today, **UTF-8**, does it with a variable number of bytes. Its key trick is that the first 128 code points — exactly ASCII — are stored as the same single byte, so every ASCII file is automatically valid UTF-8. Larger code points use 2, 3 or 4 bytes, and the leading bits of each byte tell a receiver where a character starts:',
      },
      {
        type: 'table',
        caption: 'How UTF-8 packs a code point into bytes (x = bits of the code point)',
        head: ['Code points', 'Bytes', 'Bit pattern', 'Examples'],
        rows: [
          ['U+0000 … U+007F', '1', '`0xxxxxxx`', 'ASCII: A, 7, space'],
          ['U+0080 … U+07FF', '2', '`110xxxxx 10xxxxxx`', 'é, ß, Ω, Cyrillic'],
          ['U+0800 … U+FFFF', '3', '`1110xxxx 10xxxxxx 10xxxxxx`', '€, most Chinese characters'],
          ['U+10000 … U+10FFFF', '4', '`11110xxx 10xxxxxx 10xxxxxx 10xxxxxx`', 'emoji, rare scripts'],
        ],
      },
      {
        type: 'reveal',
        title: 'Worked example: the euro sign in UTF-8',
        md:
          'The euro sign is U+20AC = `0010 0000 1010 1100` (16 bits), which falls in the 3-byte range. Split the bits 4 + 6 + 6 and fill the pattern:\n\n' +
          '* `1110` + `0010` → `1110 0010` = `0xE2`\n' +
          '* `10` + `000010` → `1000 0010` = `0x82`\n' +
          '* `10` + `101100` → `1010 1100` = `0xAC`\n\n' +
          'So “€” is stored as the three bytes `E2 82 AC`. A program that wrongly assumes one byte per character would show three strange symbols instead — a familiar sight on badly configured web pages.',
      },
      { type: 'text', md: '## The seven-segment code' },
      {
        type: 'text',
        md:
          'A [[Seven-segment display|seven-segment display]] shows a digit by lighting some of its seven bars, named **a** to **g** clockwise from the top with **g** in the middle (figure). Seen from the logic side it is just one more code: every digit becomes a 7-bit word with one bit per segment, usually stored as a byte together with the decimal point. Software that drives a display directly keeps a ten-entry table of these bytes; hardware uses a BCD-to-seven-segment decoder, worked out segment by segment in [Decoders, encoders and seven-segment displays](#lesson-decoders-encoders).\n\n' +
          'As a code it has odd properties. Only 10 of the 128 patterns are needed for the digits (a few more for the hex letters A–F), it is not weighted, and neighboring digits often differ in several bits. Which level lights a segment depends on the display: with a common cathode a 1 lights it (active-high), with a common anode a 0 does, so every bit of the byte is inverted. Some decoders also draw 6, 7 and 9 with or without an extra “tail” segment, so check the data sheet. How the LEDs and LCDs themselves are built and multiplexed is the subject of [LED, seven-segment and LCD displays](#lesson-displays).\n\n' +
          'Seen with the eyes of the next section, the code is fragile: 8 and 0 differ only in segment **g**, so one dead segment silently turns 8 into 0 — the [[Hamming distance]] between those two code words is just 1.',
      },
      {
        type: 'figure',
        svg: segFig(),
        caption: 'Segment names and the byte for the digit 4. With the bit order DP g f e d c b a, an active-high display needs 0x66; a common-anode display needs the inverse, 0x99.',
      },
      {
        type: 'table',
        caption: 'The seven-segment code as bytes (bit 7 … bit 0 = DP g f e d c b a, decimal point off)',
        head: ['Digit', 'Segments lit', 'Active-high (common cathode)', 'Active-low (common anode)'],
        rows: [
          ['0', 'a b c d e f', '`0x3F`', '`0xC0`'],
          ['1', 'b c', '`0x06`', '`0xF9`'],
          ['2', 'a b d e g', '`0x5B`', '`0xA4`'],
          ['3', 'a b c d g', '`0x4F`', '`0xB0`'],
          ['4', 'b c f g', '`0x66`', '`0x99`'],
          ['5', 'a c d f g', '`0x6D`', '`0x92`'],
          ['6', 'a c d e f g', '`0x7D`', '`0x82`'],
          ['7', 'a b c', '`0x07`', '`0xF8`'],
          ['8', 'a b c d e f g', '`0x7F`', '`0x80`'],
          ['9', 'a b c d f g', '`0x6F`', '`0x90`'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'A common-anode display is wired DP g f e d c b a to an 8-bit port. Which byte (in hex) makes it show **7** with the decimal point off? Segments a, b and c must be 0, everything else 1.',
          answer: ['F8', '0xF8', 'f8', '0xf8', 'F8h'],
          placeholder: 'hex',
          calc: { base: 'bin', value: '11111000', to: 'hex', label: 'DP g f e d = 1 1 1 1 1 (off), c b a = 0 0 0 (lit): enter the eight bits after 0B and read HEX under the result' },
          explain: 'Active-low: lit segments a, b, c are 0, the rest (and DP) are 1: `1111 1000` = **0xF8** — the inverse of the common-cathode byte 0x07.',
        },
      },
      { type: 'text', md: '## Parity: catching a flipped bit' },
      {
        type: 'text',
        md:
          'Electrical noise, a scratch on a disc or a weak radio signal can turn a 1 into a 0. The cheapest way to notice is a **[[Parity bit|parity bit]]**: one extra bit chosen so that the total number of 1s in the word is **even** ([[Even parity|even parity]]) or **odd** ([[Odd parity|odd parity]]). Sender and receiver agree on which.\n\n' +
          'The receiver counts the 1s again. If one bit was flipped on the way, the count is off by one and the parity is wrong: **error detected**. The parity bit of a word is just the XOR of all its bits — a chain or tree of XOR gates, built in [NAND/NOR logic and XOR circuits](#lesson-universal-gates).',
      },
      {
        type: 'formula',
        tex: R`P_{even} = d_{6} \oplus d_{5} \oplus \cdots \oplus d_{0}, \qquad P_{odd} = \overline{P_{even}}`,
        caption: 'Parity bit for a 7-bit word: XOR of all data bits',
        where: [
          ['d_6 \\ldots d_0', 'the data bits'],
          ['P_{even}', 'makes the number of 1s in data + parity even'],
        ],
      },
      {
        type: 'example',
        title: 'Parity for the letter K',
        problem: 'The ASCII code of `K` is `0x4B`. Find the even and the odd parity bit, and say what a receiver using even parity concludes if it receives `1100 1011`.',
        steps: [
          '`0x4B` = `100 1011`: the 1s are at four positions, so the count is **4** (even).',
          'Even parity: the count is already even → $P = 0$; the 8-bit word sent is `0100 1011` (parity in front).',
          'Odd parity: one more 1 is needed → $P = 1$.',
          'Received `1100 1011`: now there are **five** 1s — odd, so the even-parity check fails: an error is detected (here the parity bit itself was flipped, but the receiver cannot tell which bit it was).',
        ],
        answer: 'Even parity bit 0, odd parity bit 1; the received word fails the even-parity check.',
      },
      {
        type: 'sim',
        id: 'code-explorer',
        params: { mode: 'codes', value: 75 },
        caption: 'Send a word with its parity bit through a noisy channel. Flip one bit in transit: the receiver detects it. Flip two bits: the count of 1s is even again and the damaged word is accepted as correct. Here the parity bit is sent after the data bits, in the worked example it stood in front: the position is only a convention, and the check counts the same 1s either way.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'What parity cannot do',
        md: 'A single parity bit detects any **odd** number of flipped bits, but two flipped bits cancel each other and pass unnoticed. It also cannot say **which** bit is wrong, so it cannot correct anything — the receiver can only ask for the data again. Where errors come in bursts (scratches, lightning, radio fading), systems use stronger checks such as CRCs.',
      },
      {
        type: 'text',
        md:
          '### A glimpse of Hamming codes\n\n' +
          'Richard Hamming’s idea was to use **several** parity bits, each covering a different, overlapping group of positions. When one bit flips, some checks fail and others pass, and the *pattern* of failed checks — the **syndrome** — is the binary number of the damaged position. The receiver flips that bit back: the code **corrects** single errors. The classic [[Hamming code]] (7,4) protects 4 data bits with 3 check bits; computer memory with ECC uses larger versions of the same idea. Hamming distance, SEC-DED memory, checksums and CRCs are worked out in full in [Error-detecting and error-correcting codes](#lesson-error-correcting-codes).',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: a Hamming (7,4) word, damaged and repaired',
        md:
          'Number the seven positions 1 to 7. The check bits sit at the powers of two (positions 1, 2 and 4), the data bits at 3, 5, 6 and 7. Check bit $p_1$ covers positions 1, 3, 5, 7 (all positions whose number has bit 0 set), $p_2$ covers 2, 3, 6, 7, and $p_4$ covers 4, 5, 6, 7 — each with even parity.\n\n' +
          '* Data 1, 0, 1, 1 in positions 3, 5, 6, 7. Then $p_1 = 1 \\oplus 0 \\oplus 1 = 0$, $p_2 = 1 \\oplus 1 \\oplus 1 = 1$, $p_4 = 0 \\oplus 1 \\oplus 1 = 0$.\n' +
          '* Code word, positions 1 → 7: `0 1 1 0 0 1 1`.\n' +
          '* Suppose position 6 flips: the receiver gets `0 1 1 0 0 0 1`.\n' +
          '* Recompute the three checks: group 1 (1, 3, 5, 7) = 0 ⊕ 1 ⊕ 0 ⊕ 1 = 0 ✓; group 2 (2, 3, 6, 7) = 1 ⊕ 1 ⊕ 0 ⊕ 1 = **1** ✗; group 4 (4, 5, 6, 7) = 0 ⊕ 0 ⊕ 0 ⊕ 1 = **1** ✗.\n' +
          '* Reading the failed checks as a binary number $c_4 c_2 c_1$ = 110 = **6** points straight at the damaged position. Flip it back and the data is repaired.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A link uses odd parity. Which received 8-bit word (data + parity) shows that an error has occurred?',
          choices: ['`1011 0111`', '`1000 0000`', '`0111 0011`', '`1111 1110`'],
          answer: 0,
          explain: 'With odd parity every correct word contains an odd number of 1s. `1011 0111` contains **six** 1s — even, so the check fails. The others contain 1, 5 and 7 ones.',
        },
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes',
        md:
          '* **Reading BCD as binary.** `0001 0010` is the BCD number 12, not 18. Always say which code a pattern is written in.\n' +
          '* **Skipping the +6 after a carry.** 9 + 8 gives `1 0001`: the low four bits look like a valid digit, but the carry out of the 4-bit adder means the sum was 17, so 6 must still be added (digit 7, carry 1).\n' +
          '* **Gray → binary with the wrong neighbor.** Each new binary bit is the XOR of the Gray bit with the **binary** bit just found, not with the Gray bit beside it: Gray `1101` is binary `1001`, not `1011`.\n' +
          '* **Leaving the parity bit out of the count.** The receiver counts the 1s of the whole word, data **and** parity bit.',
      },
      {
        type: 'keypoints',
        items: [
          'A code is an agreement between bit patterns and symbols; binary is only one such agreement.',
          'BCD stores each decimal digit in its own nibble (0000–1001); six patterns are unused. When a BCD digit sum exceeds 9, add 0110 and carry 1.',
          'Excess-3 stores digit + 3; inverting its bits gives the nines’ complement.',
          R`Gray code changes exactly one bit between neighbors. Binary → Gray: $g_i = b_{i+1} \oplus b_i$; Gray → binary: $b_i = b_{i+1} \oplus g_i$, starting from the MSB.`,
          'Gray code is used in rotary encoders, in the row and column labels of Karnaugh maps and for counters read across clock domains.',
          'ASCII is a 7-bit text code (A = 0x41, a = 0x61, 0 = 0x30); UTF-8 encodes all of Unicode in 1–4 bytes and keeps ASCII unchanged.',
          'An even or odd parity bit (the XOR of the data bits) detects any single-bit error but not two; Hamming codes use several overlapping parity bits to locate and correct a single error.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which bit pattern is the decimal number 47 in BCD?',
        choices: ['`0100 0111`', '`0010 1111`', '`0111 0100`', '`0100 1010`'],
        answer: 0,
        explain: 'Each digit gets its own nibble: 4 → `0100`, 7 → `0111`. `0010 1111` is 47 in plain binary.',
      },
      {
        type: 'numeric',
        q: 'Which decimal number does the BCD pattern `1001 0110 0011` represent?',
        answer: 963,
        tolerance: 0,
        calc: { expr: '9*100+6*10+3', label: 'Read each nibble as one decimal digit: 1001 = 9, 0110 = 6, 0011 = 3' },
        explain: 'Read one nibble at a time: `1001` = 9, `0110` = 6, `0011` = 3 → **963**.',
      },
      {
        type: 'tf',
        q: '`1100` is a valid BCD digit.',
        answer: false,
        explain: '`1100` is 12. BCD digits only go up to `1001` (9); the patterns 1010 to 1111 are invalid.',
      },
      {
        type: 'mcq',
        q: 'A BCD adder adds the digits 6 and 7 and the 4-bit binary adder outputs `1101`. What happens next?',
        choices: ['Add `0110`, which gives digit `0011` and a carry of 1', 'Nothing — `1101` is the correct digit', 'Subtract `0110`', 'Add `0011`, as in excess-3'],
        answer: 0,
        explain: '`1101` (13) is above 9, so the correction adds 6: `1101` + `0110` = `1 0011` → digit 3 with a carry: 6 + 7 = **13** ✓.',
      },
      {
        type: 'text',
        q: 'Convert the binary number `1100` to Gray code.',
        answer: ['1010', '0b1010'],
        placeholder: '4 bits',
        explain: 'Keep the MSB 1, then XOR neighbors: 1⊕1 = 0, 1⊕0 = 1, 0⊕0 = 0 → **1010**.',
      },
      {
        type: 'multi',
        q: 'Where is Gray code a good choice? Select all that apply.',
        choices: [
          'The track pattern of an absolute rotary encoder',
          'Row and column labels of a Karnaugh map',
          'A counter whose value is sampled by logic running on another clock',
          'The operands of a binary adder',
        ],
        answer: [0, 1, 2],
        explain: 'In all three, one bit changing per step is what matters. Gray code is unsuitable for arithmetic: an adder needs plain binary.',
      },
      {
        type: 'match',
        q: 'Match each character with its ASCII code.',
        pairs: [
          ['`A`', '`0x41`'],
          ['`a`', '`0x61`'],
          ['`0`', '`0x30`'],
          ['space', '`0x20`'],
        ],
        explain: 'Digits start at 0x30, capitals at 0x41 and small letters at 0x61; capitals and small letters differ by 0x20 (bit 5).',
      },
      {
        type: 'mcq',
        q: 'What is the **even** parity bit for the 7-bit word `111 0101`?',
        choices: ['1', '0'],
        fixedOrder: true,
        answer: 0,
        explain: 'The word contains five 1s. Even parity needs an even total, so the parity bit must be **1** (5 + 1 = 6).',
      },
      {
        type: 'tf',
        q: 'A single parity bit can detect that two bits of a word were flipped.',
        answer: false,
        explain: 'Two flips change the count of 1s by 0 or ±2, so the parity is unchanged and the error goes unnoticed. Parity detects any **odd** number of errors.',
      },
      { type: 'gen', exercise: 'bcd-addition' },
      {
        type: 'mcq',
        q: 'Which of these weighted codes can be self-complementing?',
        choices: ['2421', '8421', '5421', '7421'],
        answer: 0,
        explain: 'Inverting every bit of a weighted code turns $d$ into (sum of weights) − $d$, so the weights must add up to 9. Only **2421** does (2 + 4 + 2 + 1 = 9); 8421 sums to 15, 5421 to 12 and 7421 to 14.',
      },
    ],
  });
})();
