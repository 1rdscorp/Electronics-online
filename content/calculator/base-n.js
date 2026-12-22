/* Calculator Skills — Lesson: Number bases and logic (calc-base-n): hex and binary entry, the HEX and BIN
 * read-out, and bitwise functions on the engineering calculator; with its practice generators. */
(function () {
  'use strict';
  const SUB = 'calc-circuits';
  const LESSON = 'calc-base-n';
  const X = EL.calc.expr;
  const B8 = (n) => n.toString(2).padStart(8, '0');
  const HX = (n, w) => n.toString(16).toUpperCase().padStart(w || 2, '0');
  const spaced = (b) => b.replace(/(.{4})(?=.)/g, '$1 ');
  const F = EL.calcFigs;

  /* Why the read-outs agree: 179 as eight bits and two hex digits, and 2F hex as sixteens and ones. */
  function placeValueSvg() {
    const b = F.start(720, 250, 'The number 179 as the eight bits 1011 0011 with the place values 128, 64, 32, 16, 8, 4, 2 and 1. The bits that are 1 add up to 179, and the two groups of four bits are the hex digits B and 3. Beside it, 2 F hex is 2 times 16 plus 15 times 1, which is 47');
    const C = b.C;
    b.panel(8, 8, 438, 234, '179 as bits and as hex digits');
    const bits = '10110011', wt = [128, 64, 32, 16, 8, 4, 2, 1];
    const xs = b.bits(40, 74, bits, { cw: 44, ch: 36, gap: 16, sz: 18 });
    xs.forEach((x, k) => b.text(x, 64, String(wt[k]), { sz: 12.5, b: bits[k] === '1', c: bits[k] === '1' ? C.accent : C.muted }));
    b.brace(xs[0] - 20, xs[3] + 20, 120, { label: '8 + 2 + 1 = 11: hex digit B', sz: 12.5, lc: C.ink });
    b.brace(xs[4] - 20, xs[7] + 20, 120, { label: '2 + 1 = 3: hex digit 3', sz: 12.5, lc: C.ink });
    b.text(227, 178, '128 + 32 + 16 + 2 + 1 = 179', { sz: 14.5, b: 1, c: C.accent });
    b.text(227, 206, 'B3 hex: 11 × 16 + 3 = 179', { sz: 14.5, b: 1 });
    b.text(227, 228, 'each bit is worth twice the one to its right', { sz: 12.5, c: C.muted });

    b.panel(456, 8, 256, 234, '2F hex in decimal');
    [['2', '16', '2 × 16 = 32', 522], ['F', '1', '15 × 1 = 15', 646]].forEach((d) => {
      b.box(d[3] - 24, 74, 48, 36, { r: 4, c: C.accent, fill: C.accent, op: 0.16, w: 1.6 });
      b.text(d[3], 99, d[0], { sz: 19, mono: true, b: 1, c: C.accent });
      b.text(d[3], 64, d[1], { sz: 12.5, b: 1, c: C.accent });
      b.text(d[3], 134, d[2], { sz: 12.5 });
    });
    b.text(584, 178, '32 + 15 = 47', { sz: 14.5, b: 1, c: C.accent });
    b.text(584, 206, 'F is the digit for 15', { sz: 12.5, c: C.muted });
    b.text(584, 228, 'each place is worth 16 times the next', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* 7A3 + 1C9 in hex, column by column with the carry. */
  function hexAddSvg() {
    const b = F.start(680, 250, 'The hex addition 7 A 3 plus 1 C 9 in columns. In the ones column 3 plus 9 is 12, the digit C. In the sixteens column A plus C is 22, which is 16 plus 6: write 6 and carry 1. In the 256s column 7 plus 1 plus the carry is 9. The sum is 9 6 C');
    const C = b.C;
    const cx = [118, 170, 222];
    ['256s', '16s', '1s'].forEach((t, k) => b.text(cx[k], 38, t, { sz: 12, c: C.muted }));
    b.text(cx[0], 70, '1', { sz: 15, mono: true, b: 1, c: C.analog });
    b.text(cx[0] - 22, 69, 'carry', { a: 'r', sz: 12, c: C.analog });
    ['7', 'A', '3'].forEach((t, k) => b.text(cx[k], 108, t, { sz: 25, mono: true, b: 1 }));
    b.text(72, 146, '+', { sz: 22, b: 1 });
    ['1', 'C', '9'].forEach((t, k) => b.text(cx[k], 146, t, { sz: 25, mono: true, b: 1 }));
    b.line(58, 160, 250, 160, { c: C.ink, w: 2 });
    ['9', '6', 'C'].forEach((t, k) => b.text(cx[k], 196, t, { sz: 25, mono: true, b: 1, c: C.accent }));
    b.text(cx[1], 226, '96C hex', { sz: 12.5, c: C.accent, b: 1 });
    const xt = 298;
    b.text(xt, 62, 'Work from the right, carrying at 16 instead of 10', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xt, 94, '1s:', { a: 'l', sz: 13.5, b: 1 });
    b.text(xt + 52, 94, '3 + 9 = 12, the digit C', { a: 'l', sz: 13.5 });
    b.text(xt, 124, '16s:', { a: 'l', sz: 13.5, b: 1 });
    b.text(xt + 52, 124, 'A + C = 10 + 12 = 22 = 16 + 6', { a: 'l', sz: 13.5 });
    b.text(xt + 52, 144, 'write 6, carry 1', { a: 'l', sz: 13.5, c: C.analog, b: 1 });
    b.text(xt, 174, '256s:', { a: 'l', sz: 13.5, b: 1 });
    b.text(xt + 52, 174, '7 + 1 + the carried 1 = 9', { a: 'l', sz: 13.5 });
    b.text(xt, 214, 'In decimal the same sum is 1955 + 457 = 2412', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* The three mask operations on B6, bit by bit. */
  function maskSvg() {
    const b = F.start(726, 250, 'Three bitwise operations on B 6 hex, 1011 0110. AND with 0 F, 0000 1111, clears the high four bits and gives 0000 0110, 06. OR with 01 sets bit 0 and gives 1011 0111, B 7. XOR with 80, 1000 0000, flips bit 7 and gives 0011 0110, 36');
    const C = b.C;
    const ops = [
      ['and: clear the high four bits', '00001111', '00000110', '0F', '06', [0, 1, 2, 3], [0, 1, 2, 3], 'a 0 in the mask clears the bit;', 'a 1 lets it through'],
      ['or: set bit 0', '00000001', '10110111', '01', 'B7', [7], [7], 'a 1 in the mask sets the bit;', 'a 0 leaves it as it was'],
      ['xor: toggle bit 7', '10000000', '00110110', '80', '36', [0], [0], 'a 1 in the mask flips the bit;', 'a 0 leaves it as it was'],
    ];
    ops.forEach((o, k) => {
      const px = 8 + k * 240;
      b.panel(px, 8, 230, 234, o[0]);
      const x0 = px + 16, cw = 20, gap = 8;
      const xs = b.bits(x0, 72, '10110110', { cw, ch: 26, gap, sz: 13.5 });
      xs.forEach((x, i) => b.text(x, 63, String(7 - i), { sz: 11.5, c: C.muted }));
      b.bits(x0, 108, o[1], { cw, ch: 26, gap, sz: 13.5, hl: o[5], hc: C.analog, dim: [0, 1, 2, 3, 4, 5, 6, 7] });
      b.line(x0 - 4, 143, x0 + 8 * cw + gap + 38, 143, { c: C.ink, w: 1.6 });
      b.bits(x0, 152, o[2], { cw, ch: 26, gap, sz: 13.5, hl: o[6], hc: C.analog });
      const xl = x0 + 8 * cw + gap + 10;
      b.text(xl, 90, 'B6', { a: 'l', sz: 14, mono: true, b: 1 });
      b.text(xl, 126, o[3], { a: 'l', sz: 14, mono: true, b: 1, c: C.analog });
      b.text(xl, 170, o[4], { a: 'l', sz: 14, mono: true, b: 1, c: C.accent });
      b.text(px + 115, 206, o[7], { sz: 12.5, c: C.muted });
      b.text(px + 115, 224, o[8], { sz: 12.5, c: C.muted });
    });
    return b.svg();
  }

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Number bases and logic',
    summary: 'Binary, hexadecimal and decimal on one screen: enter a number in any of them, read it in the other two on the line under the result, do hex arithmetic, and set, clear and test bits with and, or, xor and not.',
    level: 'intermediate',
    minutes: 15,
    objectives: [
      'Enter hex numbers with 0x and binary numbers with 0B',
      'Read any whole result in decimal, HEX and BIN at once',
      'Add and subtract hex values, such as addresses and checksums',
      'Mask, set and toggle bits with and( ), or( ) and xor( )',
    ],
    exercises: ['calc-base-convert', 'calc-base-mask', 'calc-adc-code'],
    tags: ['binary', 'hexadecimal', 'HEX', 'BIN', 'number bases', 'bitwise', 'mask', 'and', 'or', 'xor'],
    blocks: [
      { type: 'text', md:
        'There is no separate mode for number bases. The calculator shows every whole-number result three ways at once: the result line in decimal, and the small line under it in **HEX** and **BIN**. So a conversion is just "enter the number, press [[key:=]], read the line you need".\n\n' +
        'To **enter** a number in another base, start it with a marker:\n\n' +
        '- `0x` for hexadecimal: [[keys:0 x]], then the digits, with the letter keys A to F for the digits above 9\n' +
        '- `0B` for binary: [[keys:0 B]], then the ones and zeros\n\n' +
        'A number with no marker is decimal.' },
      { type: 'keys',
        title: 'Decimal to hex and binary',
        caption: 'Enter 179 and read the line under the result.',
        calc: [{ base: 'dec', value: '179', to: 'hex', label: '179 in hex (and binary)' }] },
      { type: 'keys',
        title: 'Hex to decimal, binary to decimal',
        calc: [{ base: 'hex', value: '2F', to: 'dec', label: '2F hex' }, { base: 'bin', value: '10110011', to: 'dec', label: '1011 0011 binary' }] },
      { type: 'figure', svg: placeValueSvg(),
        caption: 'Why the read-outs agree. Every binary place is worth twice the one to its right, and four bits make exactly one hex digit, so 1011 0011 reads B3 and both add up to 179. Going the other way, 2F is two sixteens and fifteen ones: 47.' },
      { type: 'callout', kind: 'note', title: 'Reading large results', md:
        'A result of 1000 or more is shown with a prefix, such as 2.412 k. The line under it starts with the plain number, 2412, followed by HEX and BIN. To see plain numbers on the main line, press the **SI** button until it reads **NORM**. ' +
        'The read-out covers whole numbers from 0 up to FFFF FFFF hex (32 bits). The calculator does not use two’s complement. A negative whole number is written with a minus sign, HEX −5 and BIN −101, so for the two’s complement pattern subtract from $2^n$ yourself, as the digital lessons do.' },
      { type: 'text', md:
        '## Hex arithmetic\n\n' +
        'Because a hex number is just a number, you can add and subtract them directly, and mix bases in one entry. Read the answer in HEX on the line under the result.' },
      { type: 'keys',
        title: 'Adding two addresses',
        calc: [{ hex: '7A3+1C9', label: '7A3 + 1C9 in hex' }] },
      { type: 'figure', svg: hexAddSvg(),
        caption: 'The same sum on paper: column by column from the right, carrying whenever a column reaches 16. The calculator does it in one entry, and the decimal check shows that both bases describe the same number.' },
      { type: 'text', md:
        '## Working on single bits\n\n' +
        'Microcontroller registers are changed one bit at a time with a **mask**. The bitwise functions are in the Menu under *Functions*, *Bits and bases*, or type their names:\n\n' +
        '- `and(a, b)` keeps the bits that are 1 in both: use it to **clear** or **test** bits\n' +
        '- `or(a, b)` gives 1 where either has a 1: use it to **set** bits\n' +
        '- `xor(a, b)` gives 1 where they differ: use it to **toggle** bits\n' +
        '- `not(a)` inverts all 32 bits; `shl(a, n)` and `shr(a, n)` shift left and right' },
      { type: 'keys',
        title: 'Masking the low four bits of B6 hex',
        caption: 'B6 is 1011 0110. ANDing with 0F keeps the low nibble: 0110, which is 6.',
        calc: [{ run: 'and(0xB6, 0x0F)', under: true, label: 'Keep the low nibble' }, { run: 'or(0xB6, 0x01)', under: true, label: 'Set bit 0' }, { run: 'xor(0xB6, 0x80)', under: true, label: 'Toggle bit 7' }] },
      { type: 'figure', svg: maskSvg(),
        caption: 'The three entries bit by bit: B6 on top, the mask under it, the result at the bottom. The mask decides which bits are touched. AND clears where the mask has a 0, OR sets where it has a 1, XOR flips where it has a 1, and every other bit of B6 passes through unchanged.' },
      { type: 'keypoints', items: [
        'Start hex with `0x` and binary with `0B`; the letter keys A to F are the hex digits.',
        'Every whole result shows decimal on the result line and HEX and BIN on the line under it.',
        'Hex values add and subtract like any numbers; read the answer in HEX.',
        '`and( )` clears or tests bits, `or( )` sets them, `xor( )` toggles them.',
      ] },
    ],
    quiz: [
      { type: 'text',
        q: 'Use the calculator: what is decimal 202 in hexadecimal?',
        answer: ['CA', '0xCA', 'CAh'],
        calc: [{ base: 'dec', value: '202', to: 'hex' }],
        explain: 'Enter 202, press =, and read HEX CA on the line under the result.' },
      { type: 'numeric',
        q: 'Use the calculator: what is 3E8 hex in decimal?',
        answer: 1000, tolerance: 0.001, calc: [{ base: 'hex', value: '3E8', to: 'dec' }],
        explain: '0x3E8 = 3 × 256 + 14 × 16 + 8 = 1000.' },
      { type: 'mcq',
        q: 'How do you enter the binary number 1010 1100?',
        choices: ['0 B 10101100', '10101100 SHIFT B', 'B 10101100', '10101100, then the SI button'],
        answer: 0,
        explain: 'The marker comes first: 0B for binary, 0x for hex. The B key is in the letter row.' },
      { type: 'mcq',
        q: 'A register holds 5C hex. Which entry sets bit 1 and leaves the other bits alone?',
        choices: ['or(0x5C, 0x02)', 'and(0x5C, 0x02)', 'xor(0x5C, 0xFF)', 'not(0x5C)'],
        answer: 0,
        explain: 'OR with a mask that has a 1 only in the wanted position sets that bit: 5C or 02 = 5E.' },
      { type: 'text',
        q: 'Use the calculator: add the hex numbers 2A7 and 1B9. Give the sum in hex.',
        answer: ['460', '0x460', '460h'],
        calc: [{ hex: '2A7+1B9' }],
        explain: '0x2A7 + 0x1B9 = 1120 in decimal, which the line under the result shows as HEX 460.' },
    ],
  });

  /* ---------- practice ---------- */
  EL.exercise({
    id: 'calc-base-convert',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Convert between bases on the calculator',
    description: 'Decimal, hex and binary, read from the result and the line under it.',
    difficulty: 1,
    generate(rng) {
      const n = rng.int(17, 250);
      const kind = rng.pick(['d2h', 'h2d', 'b2d', 'd2b']);
      if (kind === 'h2d') return { type: 'numeric', q: 'Use the calculator: what is ' + HX(n) + ' hex in decimal?', answer: n, tolerance: 0.001, calc: { base: 'hex', value: HX(n), to: 'dec' }, hint: 'Enter 0 x and then the hex digits.', solution: ['Key 0, x, the digits ' + HX(n) + ', then =.', 'The result line reads **' + n + '**.'] };
      if (kind === 'b2d') return { type: 'numeric', q: 'Use the calculator: what is binary ' + spaced(B8(n)) + ' in decimal?', answer: n, tolerance: 0.001, calc: { base: 'bin', value: B8(n), to: 'dec' }, hint: 'Enter 0 B and then the eight bits.', solution: ['Key 0, B, the bits, then =.', 'The result line reads **' + n + '**.'] };
      if (kind === 'd2b') return { type: 'text', q: 'Use the calculator: write decimal ' + n + ' as an 8-bit binary number.', answer: [B8(n), spaced(B8(n)), String(Number(B8(n)))], calc: { base: 'dec', value: String(n), to: 'bin' }, hint: 'Enter the number, press =, and read BIN under the result. Add leading zeros to make eight bits.', solution: ['Key ' + n + ' =.', 'BIN on the line under the result reads ' + spaced(n.toString(2)) + ': as eight bits, **' + spaced(B8(n)) + '**.'] };
      return { type: 'text', q: 'Use the calculator: what is decimal ' + n + ' in hexadecimal?', answer: [HX(n), '0x' + HX(n), HX(n) + 'h'], calc: { base: 'dec', value: String(n), to: 'hex' }, hint: 'Enter the number, press =, and read HEX under the result.', solution: ['Key ' + n + ' =.', 'HEX on the line under the result reads **' + HX(n) + '**.'] };
    },
  });

  EL.exercise({
    id: 'calc-base-mask',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Register masks with and, or and xor',
    description: 'Clear, set or toggle bits of an 8-bit register and give the result in hex.',
    difficulty: 2,
    generate(rng) {
      const reg = rng.int(0x11, 0xee);
      const mask = rng.pick([0x0f, 0xf0, 0x01, 0x80, 0x3c, 0x55, 0xaa, 0x18]);
      const op = rng.pick(['and', 'or', 'xor']);
      const res = op === 'and' ? reg & mask : op === 'or' ? reg | mask : reg ^ mask;
      const word = { and: 'ANDed', or: 'ORed', xor: 'XORed' }[op];
      return {
        type: 'text',
        q: 'A register holds ' + HX(reg) + ' hex (' + spaced(B8(reg)) + '). It is ' + word + ' with the mask ' + HX(mask) + ' hex. Use the calculator to find the new value in hex.',
        answer: [HX(res), '0x' + HX(res), HX(res) + 'h', HX(res, 1)],
        calc: [{ run: op + '(0x' + HX(reg) + ', 0x' + HX(mask) + ')', under: true, label: op.toUpperCase() + ' the register with the mask' }, { base: 'dec', value: String(res), to: 'hex', label: 'Read HEX under the result' }],
        hint: op + '( ) is in the Menu under Functions. Enter both values with 0x in front.',
        solution: [
          spaced(B8(reg)) + ' ' + op.toUpperCase() + ' ' + spaced(B8(mask)) + ' = ' + spaced(B8(res)) + ', bit by bit.',
          'On the calculator: ' + op + '(0x' + HX(reg) + ', 0x' + HX(mask) + '), then read HEX under the result.',
          'New value: **' + HX(res) + '** hex.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'calc-adc-code',
    subcategory: SUB,
    lesson: LESSON,
    title: 'ADC code (hex) to voltage',
    description: 'Turn a 10-bit converter reading given in hex into a voltage.',
    difficulty: 2,
    generate(rng) {
      const Vref = rng.pick([3.3, 5]);
      const code = rng.int(40, 1000);
      const v = (code * Vref) / 1024;
      const hx = HX(code, 3);
      return {
        type: 'numeric',
        q: 'A 10-bit ADC with a ' + Vref + ' V reference returns the code ' + hx + ' hex. Use the calculator to find the input voltage ($V = \\text{code} \\times V_{ref} \\div 1024$).',
        answer: v, unit: 'V',
        calc: [{ base: 'hex', value: hx, to: 'dec', label: hx + ' hex as a number' }, { expr: X`Ans*${Vref}/1024`, label: 'Code × $V_{ref}$ ÷ 1024' }],
        hint: 'Enter the code as 0x' + hx + ', press =, then carry on with × ' + Vref + ' ÷ 1024.',
        solution: ['0x' + hx + ' = ' + code + '.', 'Ans × ' + Vref + ' ÷ 1024: the code as a fraction of full scale, times the reference.', '$V$ = **' + EL.util.sig(v, 4) + ' V**.'],
      };
    },
  });
})();
