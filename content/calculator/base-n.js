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
      { type: 'callout', kind: 'note', title: 'Reading large results', md:
        'A result of 1000 or more is shown with a prefix, such as 2.412 k. The line under it starts with the plain number, 2412, followed by HEX and BIN. To see plain numbers on the main line, press the **SI** button until it reads **NORM**. ' +
        'The read-out covers whole numbers from 0 up to FFFF FFFF hex (32 bits). The calculator does not use two’s complement. A negative whole number is written with a minus sign, HEX −5 and BIN −101, so for the two’s complement pattern subtract from $2^n$ yourself, as the digital lessons do.' },
      { type: 'text', md:
        '## Hex arithmetic\n\n' +
        'Because a hex number is just a number, you can add and subtract them directly, and mix bases in one entry. Read the answer in HEX on the line under the result.' },
      { type: 'keys',
        title: 'Adding two addresses',
        calc: [{ hex: '7A3+1C9', label: '7A3 + 1C9 in hex' }] },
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
