/* Calculator Skills — Number bases and logic: BASE mode (fx-115MS) and the Base-N app (fx-991EX), conversions,
 * word size and two's complement, and/or/xor/Not masks, and electronics uses (registers, addresses, ADC codes).
 * Practice: base conversions, register masks, ADC codes. */
(function () {
  'use strict';
  const SUB = 'calc-circuits';
  const LESSON = 'calc-base-n';

  /** Written-out keys for a hex number: letters on their own keys, digit runs typed: 'B6' -> '[B] 6'. */
  const hexKeys = (s) => String(s).toUpperCase().replace(/[A-F]/g, (c) => ' [' + c + '] ').replace(/\s+/g, ' ').trim();
  const H = (v) => v.toString(16).toUpperCase();
  const B8 = (v) => v.toString(2).padStart(8, '0');
  const spaced = (bits) => bits.replace(/(\d{4})(?=\d)/g, '$1 ');
  const NAME = { bin: 'binary', oct: 'octal', dec: 'decimal', hex: 'hexadecimal' };
  const RADIX = { bin: 2, oct: 8, dec: 10, hex: 16 };

  EL.lesson({
    id: LESSON,
    subcategory: SUB,
    title: 'Number bases and logic',
    summary: 'Convert between decimal, hex, binary and octal, see how the calculators store negative numbers, and use and, or, xor and Not on register values, masks, addresses and ADC codes.',
    level: 'intermediate',
    minutes: 30,
    objectives: [
      'Switch the fx-115MS to BASE mode and the fx-991EX to the Base-N app, and choose DEC, HEX, BIN or OCT',
      'Type the hex digits A–F and convert values between the four bases',
      'Explain the fx-115MS’s 10-digit binary limit and work around it with hex',
      'Read negative numbers in two’s complement and find the 8-bit pattern of a negative value',
      'Use and, or, xor and Not with a mask to clear, set, flip and test bits',
      'Convert register values, address ranges and ADC codes on the calculator',
    ],
    references: [
      { book: 'casio-ms', where: 'Calculation modes; Error messages (BASE mode itself is covered in the separate User’s Guide 2 for these models)' },
      { book: 'casio-ex', where: 'Base-N calculations' },
    ],
    tags: ['BASE mode', 'Base-N', 'hexadecimal', 'binary', 'octal', 'two’s complement', 'logic operations', 'bit mask', 'ADC code', 'address range'],
    blocks: [
      {
        type: 'text',
        md:
          'Datasheets and debuggers speak in binary and hex. A sensor’s register reads `0xB6`, a memory chip sits at `0x2000`–`0x2FFF`, an ADC returns `0x2C4`. ' +
          'Converting these by hand is slow and error-prone, and both calculators have a mode for exactly this job — [[BASE mode]] on the fx-115MS, the Base-N app on the fx-991EX: whole numbers in four bases, plus the bitwise logic that firmware uses on them.',
      },
      {
        type: 'table',
        caption: 'The four bases. In electronics you will mostly use hex and binary.',
        head: ['Base', 'Key', 'Digits', 'Where you meet it'],
        rows: [
          ['Decimal (10)', '[[key:DEC]]', '0–9', 'counts, sizes, ADC readings in a formula'],
          ['[[Hexadecimal]] (16)', '[[key:HEX]]', '0–9, A–F', 'register values, addresses, colour codes, memory dumps'],
          ['[[Binary]] (2)', '[[key:BIN]]', '0, 1', 'individual bits, masks, logic signals'],
          ['[[Octal]] (8)', '[[key:OCT]]', '0–7', 'rarely today: file permissions, some older systems'],
        ],
      },
      {
        type: 'compare',
        items: [
          {
            title: 'fx-115MS: BASE mode',
            md:
              '* Press [[keys:MODE MODE 3]] to reach BASE (it is on the second mode screen).\n' +
              '* Four keys have **DEC**, **HEX**, **BIN** and **OCT** printed next to them; in BASE mode they choose the base. An indicator on the display shows which base is active.\n' +
              '* The letters **A–F** are printed next to six keys (the same keys that hold the variables A–F). In BASE mode with HEX chosen, press them directly — no ALPHA.\n' +
              '* [[keys:MODE 1]] returns to COMP for ordinary calculations.',
          },
          {
            title: 'fx-991EX: the Base-N app',
            md:
              '* Press [[key:MENU]] and choose **Base-N**.\n' +
              '* The same four base keys work here, and the display names the base you are in.\n' +
              '* Type A–F with the keys that show those letters, directly.\n' +
              '* The logic operators (and, or, xor, xnor, Not, Neg) are in [[key:OPTN]].\n' +
              '* [[key:MENU]] Calculate takes you back to ordinary calculations.',
          },
        ],
      },
      {
        type: 'text',
        md:
          '## Converting\n\n' +
          'Conversion is always the same three moves: press the key of the base you are **typing in**, type the number and press [[key:=]], then press the key of the base you **want**. ' +
          'The value stays the same; only the way it is written changes. Press another base key and the same value appears in that base too.',
      },
      {
        type: 'keys',
        title: 'A register value in binary',
        caption: 'A status register reads B6 (hex). Which bits are set? Type it in HEX, then press BIN.',
        calc: { base: 'hex', value: 'B6', to: 'bin', label: 'B6 hex → binary' },
      },
      {
        type: 'text',
        md: 'The answer, `10110110`, shows bits 7, 5, 4, 2 and 1 set (counting from bit 0 on the right). Leading zeros are not shown: `110` on the display is the byte `0000 0110`.',
      },
      {
        type: 'keys',
        title: 'A 10-bit ADC’s full-scale code in decimal',
        caption: 'Ten 1s in binary, 3FF in hex: what count is that?',
        calc: { base: 'hex', value: '3FF', to: 'dec', label: '3FF hex → decimal' },
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'A datasheet gives a configuration byte as **2C** (hex). What is it in binary? (Leading zeros are optional.)',
          answer: ['101100', '00101100'],
          calc: { base: 'hex', value: '2C', to: 'bin', label: '2C hex → binary' },
          explain: 'HEX, type 2 [[key:C]], [[key:=]], then [[key:BIN]]: **101100**, or `0010 1100` as a full byte.',
        },
      },
      {
        type: 'text',
        md:
          '## How many digits fit?\n\n' +
          'The calculators work with a fixed **word size**, like a register in a microcontroller. The fx-115MS shows at most **10 binary digits**. ' +
          'Because the top digit is used for the sign (see the next section), the largest positive binary number it shows is `111111111` = 511. Ask it for 600 in binary and it gives an error:',
      },
      {
        type: 'keys',
        title: 'Past the fx-115MS’s binary limit',
        caption: 'The same conversion on both models. The fx-991EX uses a longer word and copes.',
        calc: { base: 'dec', value: '600', to: 'bin', label: '600 decimal → binary' },
      },
      {
        type: 'table',
        caption: 'Word sizes as usually given for these models. The fx-991EX figure is not from its guide here: test it on your own unit (below).',
        head: ['', 'fx-115MS', 'fx-991EX'],
        rows: [
          ['Binary digits shown', '10', 'many more (a 32-bit word is the figure usually quoted)'],
          ['Largest positive binary value', '111111111 (511)', 'far beyond 511'],
          ['Binary patterns starting with 1 in the full word', 'negative numbers, −512 to −1', 'negative numbers'],
          ['Hex and decimal', 'a much larger range (8 hex digits)', 'a much larger range'],
        ],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Over 511 on the fx-115MS? Go through hex',
        md:
          'Each hex digit is exactly four bits, so convert to **HEX** and write each digit as four bits from the table below. 600 = `258` hex = `0010 0101 1000`. ' +
          'To see how wide your fx-991EX’s word is, convert 65536 to binary: if it shows a 1 followed by sixteen 0s, it works with more than 16 bits.',
      },
      {
        type: 'table',
        caption: 'Hex digit ↔ four bits. Worth knowing by heart.',
        head: ['Hex', 'Binary', 'Hex', 'Binary', 'Hex', 'Binary', 'Hex', 'Binary'],
        rows: [
          ['0', '0000', '4', '0100', '8', '1000', 'C', '1100'],
          ['1', '0001', '5', '0101', '9', '1001', 'D', '1101'],
          ['2', '0010', '6', '0110', 'A', '1010', 'E', '1110'],
          ['3', '0011', '7', '0111', 'B', '1011', 'F', '1111'],
        ],
      },
      {
        type: 'text',
        md:
          '## Negative numbers: two’s complement\n\n' +
          'In BASE mode the calculators store negative numbers the way processors do, in [[two’s complement]] across the whole word. On the fx-115MS that word is 10 bits, so −1 is `1111111111` and −5 is `1111111011`. ' +
          'On the fx-991EX the row of 1s is longer, because its word is longer.\n\n' +
          'To negate a value, use **Neg** from the logic operators: it is there on both models. ([[key:(−)]] is meant for ordinary calculations.)',
      },
      {
        type: 'keys',
        title: 'The 8-bit pattern of −5',
        caption: 'Neg gives the full-word pattern; for an 8-bit register keep the last 8 bits. The second step gets the same 8 bits another way: add 2⁸ = 256, then convert.',
        calc: [
          {
            keys: { ms: '[MODE] [MODE] 3 [BIN] [LOGIC] {Neg} 101 [=]', ex: '[MENU] {Base-N} [BIN] [OPTN] {Neg} 101 [=]' },
            shows: { ms: '1111111011', ex: '11111111111111111111111111111011' },
            label: 'Neg 101 (that is, −5) in binary',
            note: {
              ms: 'LOGIC is printed next to one of the keys; on many units you press SHIFT first. Its menu has more than one page: look for Neg with ▶ or by pressing LOGIC again.',
              ex: 'OPTN lists the logic operators; scroll with ▼ if Neg is not on the first page. The row of 1s fills the whole word.',
            },
          },
          { keys: { ms: '[DEC] 256 [−] 5 [=]', ex: '[DEC] 256 [−] 5 [=]' }, shows: { ms: '251', ex: '251' }, label: 'Switch to DEC: 256 − 5' },
          { base: 'dec', value: '251', to: 'bin', label: '251 → binary: the 8-bit pattern of −5' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'A signed 8-bit temperature register must hold −20. Which bit pattern goes into it?',
          answer: ['11101100', '1110 1100'],
          calc: [
            { expr: '256-20', label: 'In DEC: 256 − 20' },
            { base: 'dec', value: '236', to: 'bin', label: '236 → binary' },
          ],
          explain: '256 − 20 = 236, and 236 in binary is **11101100** (EC in hex). Neg 10100 gives the same last 8 bits with a row of 1s in front.',
        },
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Reading a calculator pattern as a byte',
        md:
          'The fx-115MS shows −5 as `1111111011` — ten digits. Do not read that as a positive 10-bit number (1019): in BASE mode a pattern that starts with 1 in the full word is negative. ' +
          'For a byte, keep the last eight digits: `11111011`.',
      },
      {
        type: 'text',
        md:
          '## Logic: and, or, xor, Not\n\n' +
          'Firmware changes single bits of a register with a **[[bit mask]]**: a value with 1s exactly where you want something to happen. The calculators do the same bitwise operations, so you can check a mask before you put it in code.',
      },
      {
        type: 'table',
        caption: 'The four mask jobs. Examples on the byte B6 = 1011 0110.',
        head: ['Job', 'Operation', 'The mask has…', 'Example (hex)'],
        rows: [
          ['Clear bits (keep the rest)', '**and**', '0s on the bits to clear, 1s elsewhere', 'B6 and 0F = 06'],
          ['Set bits', '**or**', '1s on the bits to set', 'B6 or 01 = B7'],
          ['Flip bits', '**xor**', '1s on the bits to flip', 'B6 xor FF = 49'],
          ['Test one bit', '**and**', 'a single 1; a non-zero result means the bit is set', 'B6 and 04 = 04 (bit 2 is set)'],
          ['Invert every bit', '**Not**', '(no mask: the whole word flips)', 'see the warning below'],
        ],
      },
      {
        type: 'keys',
        title: 'Keep the low nibble: B6 and 0F',
        caption: 'The operator goes between the two values, as you would write it. The leading 0 of 0F can be left out.',
        calc: [
          {
            keys: { ms: '[MODE] [MODE] 3 [HEX] [B] 6 [LOGIC] {and} [F] [=]', ex: '[MENU] {Base-N} [HEX] [B] 6 [OPTN] {and} [F] [=]' },
            shows: { ms: '6', ex: '6' },
            label: 'B6 and F in HEX',
          },
          { base: 'hex', value: '6', to: 'bin', label: 'In binary: only the low four bits survive' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'A control register holds **5A** (hex). You OR it with the mask **81** to set bits 7 and 0. What value do you write back, in hex?',
          answer: ['DB', '0xDB'],
          calc: [
            {
              keys: { ms: '[HEX] 5 [A] [LOGIC] {or} 81 [=]', ex: '[HEX] 5 [A] [OPTN] {or} 81 [=]' },
              shows: { ms: 'DB', ex: 'DB' },
              label: '5A or 81 in HEX',
            },
            { base: 'bin', value: '11011011', to: 'hex', label: 'Check bit by bit: 0101 1010 or 1000 0001 = 1101 1011' },
          ],
          explain: '0101 1010 or 1000 0001 = 1101 1011 = **DB**. The bits that were already 1 stay 1.',
        },
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Not flips the whole word',
        md:
          'Not inverts **every** bit of the calculator’s word, not just the eight you care about. In HEX, Not 0F does **not** give F0: it gives a long run of Fs ending in F0, which is a negative number. ' +
          'To invert exactly one byte, use **xor FF** instead (xor FFFF for 16 bits).',
      },
      {
        type: 'text',
        md:
          '## Electronics uses\n\n' +
          '**ADC codes.** An $n$-bit ADC with reference $V_{ref}$ turns a code into a voltage as $V = \\text{code} \\times V_{ref} / 2^n$ (some datasheets divide by $2^n - 1$; use what yours says). ' +
          'The code usually arrives in hex. BASE / Base-N works only with **whole numbers** — a division there drops the fraction — so convert the code, then go back to COMP or Calculate for the voltage.',
      },
      {
        type: 'keys',
        title: 'ADC code to voltage',
        caption: 'A 10-bit ADC with a 3.3 V reference returns 2C4. Convert, switch back to ordinary calculations, then scale.',
        unit: 'V',
        calc: [
          { base: 'hex', value: '2C4', to: 'dec', label: '2C4 hex → decimal' },
          { keys: { ms: '[MODE] 1', ex: '[MENU] {Calculate}' }, shows: { ms: '0.', ex: '0' }, label: 'Back to ordinary calculations' },
          { expr: '708*3.3/1024', label: '$V = \\text{code} \\times 3.3 / 2^{10}$' },
        ],
      },
      {
        type: 'example',
        title: 'An address range',
        problem: 'A 4 KB RAM chip is mapped from address 2000 (hex). What is its last address, and how many addresses does the range 2000–2FFF hold?',
        steps: [
          '4 KB = 4 × 1024 = 4096 bytes = 1000 in hex (convert 4096 from DEC to HEX).',
          'In HEX: 2000 + 1000 − 1 [[key:=]] gives **2FFF** — the −1 is there because the first address is 2000 itself.',
          'Check the other way: in HEX type 2FFF − 2000 + 1 [[key:=]], then [[key:DEC]]: 4096 addresses.',
        ],
        answer: 'The last address is **2FFF**; the range holds 4096 addresses (4 KB).',
      },
      {
        type: 'text',
        md:
          '**Register fields.** To read bits 4–6 of a register, mask them and shift them down. With B6: B6 and 70 = 30, and 30 ÷ 10 (hex, that is ÷ 16) = **3**. ' +
          'Dividing by 10 in HEX shifts one hex digit right — the whole-number division of BASE mode is exactly what you want here.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common slips in BASE mode',
        md:
          '* **Typing in the wrong base.** Press the base key *before* typing: `10` in DEC is ten, in BIN it is two.\n' +
          '* **Fractions vanish.** BASE / Base-N keeps whole numbers only; do scaling in COMP / Calculate.\n' +
          '* **Leaving BASE mode on.** sin, log and decimals do not work there: [[keys:MODE 1]] or [[key:MENU]] Calculate first.\n' +
          '* **Reading a negative pattern as positive**, and **Not** on the whole word (both above).',
      },
      {
        type: 'keypoints',
        items: [
          'fx-115MS: MODE MODE 3 (BASE). fx-991EX: MENU → Base-N. Back with MODE 1 / MENU → Calculate.',
          'To convert: base key, type, =, then the target base key. Type A–F with the lettered keys, no ALPHA.',
          'The fx-115MS shows 10 binary digits: positive values only up to 511. Above that, go through hex (four bits per digit).',
          'Negative values are two’s complement across the calculator’s whole word; for a byte keep the last 8 bits, or add 256 and convert.',
          'and clears bits, or sets them, xor flips them, and with a single 1 tests one; Not flips the whole word, so use xor FF for one byte.',
          'BASE mode is whole numbers only: convert codes there, then scale ADC voltages in COMP / Calculate.',
        ],
      },
    ],
    quiz: [
      {
        type: 'text',
        q: 'Convert the hex value **A7** to binary.',
        answer: ['10100111', '1010 0111'],
        calc: { base: 'hex', value: 'A7', to: 'bin' },
        explain: 'HEX, [[key:A]] 7, [[key:=]], [[key:BIN]]: **1010 0111** (A = 1010, 7 = 0111).',
      },
      {
        type: 'text',
        q: 'A logic analyser shows the byte **1101 0110**. What is it in hex?',
        answer: ['D6', '0xD6'],
        calc: { base: 'bin', value: '11010110', to: 'hex' },
        explain: 'BIN, type 11010110, [[key:=]], [[key:HEX]]: **D6** (1101 = D, 0110 = 6).',
      },
      {
        type: 'numeric',
        q: 'What decimal count is the hex code **3FF**?',
        answer: 1023,
        calc: { base: 'hex', value: '3FF', to: 'dec' },
        explain: 'HEX, 3 [[key:F]] [[key:F]], [[key:=]], [[key:DEC]]: **1023**, the full-scale code of a 10-bit ADC.',
      },
      {
        type: 'mcq',
        q: 'On the fx-115MS in BASE mode you type 700 in DEC and press BIN. What happens?',
        choices: [
          'An error: 700 needs more than the 10 binary digits the fx-115MS shows for a positive number',
          'It shows 1010111100',
          'It shows the last 10 bits of 700',
          'It switches to the fx-991EX’s longer word',
        ],
        answer: 0,
        explain: 'The largest positive binary value on the fx-115MS is 111111111 = 511. For 700, convert to HEX (2BC) and write each digit as four bits: 0010 1011 1100.',
      },
      {
        type: 'tf',
        q: 'In HEX on either calculator, Not 0F gives F0.',
        answer: false,
        explain: 'Not flips every bit of the calculator’s whole word, giving a run of Fs ending in F0. To invert just one byte use xor FF: 0F xor FF = F0.',
      },
      {
        type: 'multi',
        q: 'Which statements about BASE mode (fx-115MS) and Base-N (fx-991EX) are true? (choose all that apply)',
        choices: [
          'Only whole numbers are kept',
          'A–F are typed with the lettered keys, without ALPHA',
          'sin and log work as usual',
          'Pressing a base key after a result shows the same value in that base',
          'Negative values are shown in two’s complement',
        ],
        answer: [0, 1, 3, 4],
        explain: 'BASE / Base-N is for whole numbers and bitwise logic; scientific functions belong to COMP / Calculate.',
      },
      {
        type: 'match',
        q: 'Match each job on a register with the operation you use.',
        pairs: [
          ['Clear selected bits', 'and (0s in the mask where bits are cleared)'],
          ['Set selected bits', 'or'],
          ['Flip selected bits', 'xor'],
          ['Invert every bit of the word', 'Not'],
        ],
        explain: 'and with 0 clears, or with 1 sets, xor with 1 flips; Not has no mask and flips everything.',
      },
      {
        type: 'order',
        q: 'Put the fx-115MS keystrokes for converting 7E (hex) to binary in order.',
        items: ['MODE MODE 3 (BASE)', 'HEX', '7 E', '=', 'BIN'],
        explain: 'Mode first, then the base you are typing in, the number, =, and finally the base you want.',
      },
      {
        type: 'numeric',
        q: 'A 12-bit ADC with a 5 V reference returns the code **9C4** (hex). What voltage is that? Use $V = \\text{code} \\times V_{ref}/2^{12}$.',
        answer: 3.052,
        unit: 'V',
        calc: [
          { base: 'hex', value: '9C4', to: 'dec', label: '9C4 hex → decimal' },
          { keys: { ms: '[MODE] 1', ex: '[MENU] {Calculate}' }, shows: { ms: '0.', ex: '0' }, label: 'Back to ordinary calculations' },
          { expr: '2500*5/4096', label: '$V = 2500 \\times 5 / 4096$' },
        ],
        explain: '9C4 hex = 2500, and 2500 × 5 / 4096 ≈ **3.052 V**. Do the division in COMP / Calculate: BASE mode would drop the fraction.',
      },
      {
        type: 'text',
        q: 'Which 8-bit pattern stores −100 in two’s complement?',
        answer: ['10011100', '1001 1100'],
        calc: [
          { expr: '256-100', label: 'In DEC: 256 − 100' },
          { base: 'dec', value: '156', to: 'bin', label: '156 → binary' },
        ],
        explain: '256 − 100 = 156 = **1001 1100** (9C hex). Neg 1100100 shows the same last 8 bits.',
      },
      {
        type: 'numeric',
        q: 'How many address bits are needed to give every one of 3000 locations its own address?',
        answer: 12,
        tolerance: 0,
        calc: { expr: 'log(3000)/log(2)', round: 'up', label: '$\\log_2 3000$, rounded up' },
        explain: '$\\log_2 3000$ ≈ 11.55, so 11 bits (2048 addresses) are too few and **12** bits (4096) are enough.',
      },
      { type: 'gen', exercise: 'calc-base-convert' },
      { type: 'gen', exercise: 'calc-base-mask' },
      { type: 'gen', exercise: 'calc-adc-code' },
    ],
  });

  /* ------------------------------------------------------------ practice */
  const MODE_KEYS = 'fx-115MS: [[keys:MODE MODE 3]] (BASE); fx-991EX: [[key:MENU]] Base-N';
  const shown = (v, base) => (base === 'bin' ? spaced(v.toString(2)) : v.toString(RADIX[base]).toUpperCase());

  EL.exercise({
    id: 'calc-base-convert',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Convert between bases on the calculator',
    description: 'Hex, binary, decimal and octal conversions in BASE mode or Base-N.',
    difficulty: 1,
    generate(rng) {
      const pairs = [['hex', 'bin'], ['bin', 'hex'], ['dec', 'bin'], ['bin', 'dec'], ['hex', 'dec'], ['dec', 'hex'], ['oct', 'dec'], ['dec', 'oct']];
      const [from, to] = rng.pick(pairs);
      const v = from === 'bin' || to === 'bin' ? rng.int(20, 511) : rng.int(256, 65535);
      const src = v.toString(RADIX[from]).toUpperCase();
      const out = v.toString(RADIX[to]).toUpperCase();
      const answers = [out];
      if (to === 'bin' && out.length < 8) answers.push(out.padStart(8, '0'));
      if (to === 'hex') answers.push('0x' + out);
      const typed = from === 'hex' ? src.split('').map((c) => (/[A-F]/.test(c) ? '[[key:' + c + ']]' : c)).join(' ') : src;
      return {
        type: 'text',
        q: 'Convert **' + (from === 'bin' ? spaced(src) : src) + '** (' + NAME[from] + ') to ' + NAME[to] + '.',
        answer: answers,
        calc: { base: from, value: src, to, label: src + ' ' + from + ' → ' + NAME[to] },
        hint: 'Press the key of the base you are typing in (' + from.toUpperCase() + '), type the number, press =, then press ' + to.toUpperCase() + '.',
        solution: [
          MODE_KEYS + '.',
          'Press [[key:' + from.toUpperCase() + ']], type ' + typed + ', press [[key:=]], then press [[key:' + to.toUpperCase() + ']].',
          'The display shows **' + shown(v, to) + '**' + (from !== 'dec' && to !== 'dec' ? ' (that is ' + v + ' in decimal).' : '.'),
        ],
      };
    },
  });

  const MASKS = [0x0f, 0xf0, 0x80, 0x01, 0x3c, 0x55, 0xaa, 0x7f, 0x18, 0x0c, 0xc0, 0x03];
  const OPS = {
    and: { f: (a, b) => a & b, job: 'clear every bit where the mask has a 0 (keep the others)' },
    or: { f: (a, b) => a | b, job: 'set every bit where the mask has a 1' },
    xor: { f: (a, b) => a ^ b, job: 'flip every bit where the mask has a 1' },
  };
  EL.exercise({
    id: 'calc-base-mask',
    subcategory: SUB,
    lesson: LESSON,
    title: 'Register masks with and, or and xor',
    description: 'Apply a mask to an 8-bit register value on the calculator and give the result in hex.',
    difficulty: 2,
    generate(rng) {
      const reg = rng.int(0x10, 0xff);
      const op = rng.pick(Object.keys(OPS));
      let mask = rng.pick(MASKS);
      if (OPS[op].f(reg, mask) === reg) mask = rng.pick(MASKS.filter((m) => OPS[op].f(reg, m) !== reg)) || mask;
      const res = OPS[op].f(reg, mask);
      const hr = H(reg), hm = H(mask).padStart(2, '0'), out = H(res);
      return {
        type: 'text',
        q: 'An 8-bit register reads **' + hr + '** (hex). Your code does `reg ' + (op === 'and' ? '&' : op === 'or' ? '|' : '^') + ' 0x' + hm + '` — the calculator’s **' + op + '**. ' +
          'What value results, in hex?',
        answer: Array.from(new Set([out, out.padStart(2, '0'), '0x' + out])),
        calc: [
          {
            keys: {
              ms: '[MODE] [MODE] 3 [HEX] ' + hexKeys(hr) + ' [LOGIC] {' + op + '} ' + hexKeys(hm) + ' [=]',
              ex: '[MENU] {Base-N} [HEX] ' + hexKeys(hr) + ' [OPTN] {' + op + '} ' + hexKeys(hm) + ' [=]',
            },
            shows: { ms: out, ex: out },
            label: hr + ' ' + op + ' ' + hm + ' in HEX',
          },
          { base: 'bin', value: B8(res), to: 'hex', label: 'Check bit by bit: ' + spaced(B8(reg)) + ' ' + op + ' ' + spaced(B8(mask)) + ' = ' + spaced(B8(res)) },
        ],
        hint: op + ' with this mask will ' + OPS[op].job + '. Write both bytes in binary if you want to check the calculator.',
        solution: [
          MODE_KEYS + ', then [[key:HEX]].',
          'Type ' + hr + ', choose **' + op + '** (fx-115MS: the LOGIC menu; fx-991EX: [[key:OPTN]]), type ' + hm + ' and press [[key:=]].',
          'Bit by bit: `' + spaced(B8(reg)) + '` ' + op + ' `' + spaced(B8(mask)) + '` = `' + spaced(B8(res)) + '`.',
          'Result: **' + out + '** hex.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'calc-adc-code',
    subcategory: SUB,
    lesson: LESSON,
    title: 'ADC code (hex) to voltage',
    description: 'Convert a hex ADC reading to decimal in BASE mode, then scale it to volts in COMP / Calculate.',
    difficulty: 2,
    generate(rng) {
      const n = rng.pick([8, 10, 12]);
      const vref = rng.pick([2.5, 3.3, 4.096, 5]);
      const full = Math.pow(2, n);
      const code = rng.int(Math.round(full * 0.05), full - 1);
      const hx = H(code);
      const V = (code * vref) / full;
      return {
        type: 'numeric',
        q: 'A ' + n + '-bit ADC with a ' + vref + ' V reference returns the code **' + hx + '** (hex). What input voltage does that stand for? Use $V = \\text{code} \\times V_{ref}/2^{' + n + '}$.',
        answer: Number(V.toPrecision(6)),
        unit: 'V',
        tolerance: 0.01,
        calc: [
          { base: 'hex', value: hx, to: 'dec', label: hx + ' hex → decimal' },
          { keys: { ms: '[MODE] 1', ex: '[MENU] {Calculate}' }, shows: { ms: '0.', ex: '0' }, label: 'Back to ordinary calculations' },
          { expr: EL.calc.expr`${code}*${vref}/${full}`, label: '$V = ' + code + ' \\times ' + vref + ' / ' + full + '$' },
        ],
        hint: 'Convert the code to decimal first (HEX, type it, =, DEC). Then leave BASE mode, because it would drop the fraction, and multiply by ' + vref + '/' + full + '.',
        solution: [
          MODE_KEYS + ': [[key:HEX]] ' + hx + ' [[key:=]] [[key:DEC]] gives ' + code + '.',
          'Back to [[keys:MODE 1]] (COMP) or [[key:MENU]] Calculate.',
          code + ' × ' + vref + ' ÷ ' + full + ' [[key:=]] → **' + EL.util.sig(V, 4) + ' V**.',
        ],
      };
    },
  });

  EL.glossary([
    {
      term: 'Bit mask',
      see: LESSON,
      aliases: ['bitmask', 'bit masks', 'bitmasks'],
      def: 'A binary value with 1s on the bits an operation should affect. AND with a mask that has 0s clears those bits, OR with 1s sets them, XOR with 1s flips them, and AND with a single 1 tests one bit.',
    },
  ]);
})();
