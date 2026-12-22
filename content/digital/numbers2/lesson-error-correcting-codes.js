/* Number systems — lesson: Error-detecting and error-correcting codes (parity, Hamming distance, Hamming
 * (7,4), SEC-DED, checksums, CRC and its shift register). Code words and remainders are computed with
 * EL.num2Kit, the code behind the hamming-74 and crc-lfsr sims. */
(function () {
  'use strict';
  const N = EL.num2Kit;
  const S = EL.logic2Kit.svg;
  const code = (s) => '`' + s + '`';

  // the 3-bit cube: code words 000 and 111 of the triple-repetition code are three edges apart
  const cubeSvg = (() => {
    const P = (v) => {
      const a = (v >> 2) & 1;
      const bb = (v >> 1) & 1;
      const c = v & 1;
      return [70 + 150 * c + 70 * a, 226 - 130 * bb - 50 * a];
    };
    let s = S.open(520, 262, 'A cube whose corners are the eight 3-bit words; 000 and 111 are at opposite corners');
    for (let v = 0; v < 8; v++) for (let k = 0; k < 3; k++) {
      const w = v ^ (1 << k);
      if (w > v) {
        const p = P(v);
        const q = P(w);
        s += S.line(p[0], p[1], q[0], q[1], { color: 'var(--c-line)', width: 2 });
      }
    }
    for (let v = 0; v < 8; v++) {
      const p = P(v);
      const cw = v === 0 || v === 7;
      const near0 = [1, 2, 4].includes(v);
      const col = cw ? 'var(--c-accent)' : near0 ? 'var(--c-digital)' : 'var(--c-analog)';
      s += S.rect(p[0] - 24, p[1] - 13, 48, 26, { rx: 8, color: col, width: cw ? 2.4 : 1.4, fill: 'var(--c-bg)' });
      s += S.text(p[0], p[1] + 5, N.bits(v, 3), { anchor: 'middle', size: 13, weight: 700, mono: true, color: col });
    }
    // key: a swatch drawn like the boxes, so it reads the same in every theme
    [
      ['var(--c-accent)', 2.4, 'the two code words'],
      ['var(--c-digital)', 1.4, 'one error away from 000'],
      ['var(--c-analog)', 1.4, 'one error away from 111'],
    ].forEach((k, i) => {
      const y = 210 + 20 * i;
      s += S.rect(326, y - 10, 18, 12, { rx: 4, color: k[0], width: k[1], fill: 'var(--c-bg)' });
      s += S.text(352, y, k[2], { size: 12, color: 'var(--c-ink)', weight: 600 });
    });
    return s + S.close();
  })();

  // Venn diagram of Hamming (7,4): each circle is one parity check and must hold an even number of 1s
  const vennSvg = (() => {
    const w = N.ham74('1101').word;
    let s = S.open(460, 300, 'Three overlapping circles, one per parity check of the Hamming (7,4) code, with the seven bit positions in the regions');
    const C = [[160, 112, 'p₁ check: 1, 3, 5, 7', 36, 20], [260, 112, 'p₂ check: 2, 3, 6, 7', 290, 20], [210, 198, 'p₄ check: 4, 5, 6, 7', 300, 288]];
    C.forEach(([x, y, t, tx, ty]) => {
      s += S.circle(x, y, 86, { color: 'var(--c-muted)', fill: 'none', width: 1.8 });
      s += S.text(tx, ty, t, { size: 12, weight: 600, color: 'var(--c-muted)' });
    });
    const R = { 1: [112, 88], 2: [308, 88], 4: [210, 258], 3: [210, 72], 5: [160, 172], 6: [260, 172], 7: [210, 136] };
    Object.keys(R).forEach((k) => {
      const p = Number(k);
      const [x, y] = R[k];
      const par = [1, 2, 4].includes(p);
      const col = par ? 'var(--c-analog)' : 'var(--c-digital)';
      s += S.text(x, y + 4, String(w[p]), { anchor: 'middle', size: 20, weight: 700, mono: true, color: col });
      s += S.text(x, y + 20, (par ? 'p' : 'd') + '<tspan dy="3" style="font-size:9px">' + p + '</tspan>', { anchor: 'middle', size: 11.5, weight: 600, color: col });
    });
    return s + S.close();
  })();

  // CRC long division of 110101 by 1011, from the kit
  const crcEx = N.crc('110101', '1011');
  const crcRows = (() => {
    const L = crcEx.dividend.length;
    const rows = [['start', code(crcEx.dividend), 'message 110101 with r = 3 zeros appended']];
    let prev = crcEx.dividend;
    crcEx.rows.forEach((r, i) => {
      const gRow = '·'.repeat(r.at) + crcEx.gen + '·'.repeat(L - r.at - crcEx.gen.length);
      const skipped = r.at - (i ? crcEx.rows[i - 1].at + 1 : 0);
      rows.push(['⊕ G', code(gRow), 'leading 1 at bit ' + r.at + (skipped > 0 ? ' (the bits before it are already 0: just shift)' : '')]);
      rows.push(['=', code(r.after), '']);
      prev = r.after;
    });
    void prev;
    rows.push(['remainder', code(crcEx.remainder), 'the last r = 3 bits: the CRC']);
    return rows;
  })();

  EL.lesson({
    id: 'error-correcting-codes',
    subcategory: 'numbers',
    title: 'Error-detecting and error-correcting codes',
    summary: 'Why bits flip, Hamming distance, the Hamming (7,4) code and its syndrome, SEC-DED for ECC memory, checksums, and cyclic redundancy checks computed by long division and by a shift register.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Explain why bits get corrupted and the difference between detecting and correcting an error',
      'Find the Hamming distance between words and say how many errors a code can detect or correct from its minimum distance',
      'Encode a Hamming (7,4) word, use the syndrome to correct a single error, and extend it to SEC-DED',
      'Compute a checksum and a CRC by modulo-2 division, and describe the shift-register circuit that computes a CRC',
      'Name the codes that protect memory, storage, networks and QR codes',
    ],
    references: [
      { book: 'maini', where: 'Chapter 2, section 2.6 Error Detection and Correction Codes (2.6.1 Parity Code, 2.6.2 Repetition Code, 2.6.3 Cyclic Redundancy Check Code, 2.6.4 Hamming Code)' },
      { book: 'sarkar', where: 'Chapter 4, section 4.11 Error Detection and Correction Codes (4.11.1 parity check, 4.11.2 block parity, 4.11.3 Hamming code, 4.11.4 checksum method, 4.11.5 cyclic redundancy code)' },
      { book: 'kleitz', where: 'Chapter 6, section 6-3 Parity Generator/Checker' },
      { book: 'mano', where: 'Chapter 1, section 1-6 Alphanumeric Codes (the parity bit); Chapter 2, section 2-6 Exclusive-OR Operator and Gates (parity generation and checking)' },
    ],
    tags: ['error detection', 'error correction', 'parity', 'Hamming distance', 'Hamming code', 'syndrome', 'SEC-DED', 'ECC memory', 'checksum', 'CRC', 'LFSR'],
    blocks: [
      {
        type: 'text',
        md:
          'Every stored or transmitted bit can be wrong. Noise on a cable pushes a voltage across the threshold; a charged particle from space or from the chip package upsets a memory cell; a scratch hides a pit on a disc; a flash cell slowly leaks its charge. Errors are rare, but a computer moves billions of bits a second, so rare is not rare enough.\n\n' +
          'The cure is **redundancy**: send a few extra check bits computed from the data. The receiver recomputes them and compares. There are two ways to use them:\n\n' +
          '* **Detect and ask again.** A network card that finds a damaged frame simply drops it and the data is sent again. Cheap: a few check bits catch almost every error.\n' +
          '* **Correct on the spot.** Memory, disks, deep-space probes and QR codes cannot ask again — the original is gone, or too far away. An [[Error-correcting code|error-correcting code]] carries enough redundancy to work out *which* bits are wrong and flip them back.',
      },
      { type: 'text', md: '## Parity, and why it is not enough' },
      {
        type: 'text',
        md:
          'The simplest check is one [[Parity bit|parity bit]] that makes the number of 1s even (or odd) — see [Digital codes](#lesson-digital-codes). It catches any **odd** number of flipped bits, misses any even number, and cannot say *which* bit flipped. A parity generator is just a tree of XOR gates; ICs such as the 74280 compute 9-bit parity for a byte bus.\n\n' +
          'Two simple ways to go further: **block parity** arranges the data in rows and columns with a parity bit for each; a single error makes one row check and one column check fail, and their crossing is the bad bit. A **repetition code** sends every bit three times and lets the receiver take a majority vote: it corrects any single error, at the price of tripling the data. Better codes get the same power far more cheaply. To compare them we need a way to measure how different two words are.',
      },
      { type: 'text', md: '## Hamming distance' },
      {
        type: 'text',
        md:
          'The [[Hamming distance]] between two words of equal length is the number of positions in which they differ: XOR them and count the 1s. `1011 0010` and `1001 0111` differ in three places (XOR = `0010 0101`), so their distance is 3.\n\n' +
          'A code is a chosen set of valid words, the **code words**. Its **minimum distance** $d_{min}$ is the smallest distance between any two of them. That one number says what the code can do: an error pattern that flips fewer than $d_{min}$ bits can never turn one code word into another, so it is always noticed; and if fewer than half of $d_{min}$ bits flip, the damaged word is still closer to the code word that was sent than to any other, so the receiver can pick the nearest one.',
      },
      {
        type: 'formula',
        tex: 's = d_{min} - 1, \\quad t = \\left\\lfloor \\frac{d_{min} - 1}{2} \\right\\rfloor',
        caption: 'Errors a code can always detect (s, when it only detects) or always correct (t)',
        where: [
          ['d_{min}', 'the minimum Hamming distance between any two code words'],
          ['s', 'number of bit errors that are always detected, if the code is used for detection only'],
          ['t', 'number of bit errors that can always be corrected'],
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Detect or correct: not both to the full',
        md: 'The two numbers are alternatives. A decoder that corrects moves every word within $t$ bits of a code word onto it, so a heavier error that lands there is “corrected” into the **wrong** code word instead of being reported. To correct $t$ errors and still detect up to $s$ errors (with $s \\ge t$) in the same decoder, the code needs $d_{min} \\ge t + s + 1$. With $d_{min} = 3$ that allows *correct 1* **or** *detect 2*; with $d_{min} = 4$ it allows *correct 1 and detect 2* together, which is exactly what SEC-DED does below.',
      },
      { type: 'figure', svg: cubeSvg, caption: 'The eight 3-bit words on the corners of a cube: neighbors along an edge differ in one bit. The repetition code uses only 000 and 111, which are three edges apart ($d_{min} = 3$). A single error moves the word one edge, and it is still nearer the word that was sent: correct to the nearest code word.' },
      {
        type: 'table',
        head: ['Code', 'Check bits for 4 data bits', '$d_{min}$', 'Always detects', 'Always corrects'],
        rows: [
          ['Single parity bit', '1', '2', '1 error', 'none'],
          ['Repetition ×3', '8', '3', '2 errors (if not correcting)', '1 error'],
          ['Hamming (7,4)', '3', '3', '2 errors (if not correcting)', '1 error'],
          ['Hamming + overall parity (SEC-DED)', '4', '4', '2 errors while correcting 1', '1 error'],
        ],
        caption: 'Minimum distance and power of the codes in this lesson. Hamming (7,4) corrects single errors with 3 check bits where the repetition code needs 8.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A code has minimum distance 4. Which is true?',
          choices: ['It can correct 1 error and, in the same decoder, still detect 2 errors', 'It can correct 2 errors', 'It can always detect 4 errors', 'It can only detect errors, never correct them'],
          answer: 0,
          explain: '$t = \\lfloor 3/2 \\rfloor = 1$ error can be corrected, and because $d_{min} = 4 \\ge 1 + 2 + 1$ a double error is still told apart from a single one. Used for detection only, the code catches up to $d_{min} - 1 = 3$ errors; four errors can turn one code word into another. Correcting 2 errors needs $d_{min} \\ge 5$.',
        },
      },
      { type: 'text', md: '## The Hamming (7,4) code' },
      {
        type: 'text',
        md:
          'Richard Hamming’s idea was to use several parity bits, each checking an overlapping group of positions, arranged so that the pattern of failed checks spells out *where* the error is. Number the seven positions 1 to 7 and write each number in binary:\n\n' +
          '* The **check bits** go in the positions that are powers of two: 1, 2 and 4. The 4 data bits fill positions 3, 5, 6 and 7.\n' +
          '* Check bit $p_1$ makes the positions whose number has **bit 0** set (1, 3, 5, 7) even; $p_2$ covers positions with **bit 1** set (2, 3, 6, 7); $p_4$ covers positions with **bit 2** set (4, 5, 6, 7).\n\n' +
          'At the receiver, recompute the three checks over the received word. Each failed check gives a 1. Written as $c_4c_2c_1$ they form the [[Syndrome|syndrome]]: 0 means no error, and any other value **is the binary position of the flipped bit**, because a bit in position $k$ belongs to exactly the checks that match the 1s of $k$ in binary.',
      },
      {
        type: 'table',
        head: ['Position', '1', '2', '3', '4', '5', '6', '7'],
        rows: [
          ['In binary', '`001`', '`010`', '`011`', '`100`', '`101`', '`110`', '`111`'],
          ['Holds', '$p_1$', '$p_2$', '$d_3$', '$p_4$', '$d_5$', '$d_6$', '$d_7$'],
          ['Checked by $c_1$', '✓', '', '✓', '', '✓', '', '✓'],
          ['Checked by $c_2$', '', '✓', '✓', '', '', '✓', '✓'],
          ['Checked by $c_4$', '', '', '', '✓', '✓', '✓', '✓'],
        ],
        caption: 'Which check covers which position: exactly where the position number has a 1 in binary. The 4-bit data word $d_3d_5d_6d_7$ is written left to right.',
      },
      { type: 'figure', svg: vennSvg, caption: 'The same code drawn as three circles, one per check. Data 1101 is encoded as `1010101`: every circle holds an even number of 1s. Flip any single bit and the circles that contain it — a different set for every position — go odd.' },
      {
        type: 'example',
        title: 'Encode 1101, damage it, repair it',
        problem: 'Encode the data word 1101 with the Hamming (7,4) code. The bit in position 5 flips on the way. Find the syndrome and the corrected data.',
        steps: [
          'Place the data: $d_3 = 1$, $d_5 = 1$, $d_6 = 0$, $d_7 = 1$.',
          '$p_1 = d_3 \\oplus d_5 \\oplus d_7 = 1 \\oplus 1 \\oplus 1 = 1$; $p_2 = d_3 \\oplus d_6 \\oplus d_7 = 1 \\oplus 0 \\oplus 1 = 0$; $p_4 = d_5 \\oplus d_6 \\oplus d_7 = 1 \\oplus 0 \\oplus 1 = 0$.',
          'Code word, positions 1 to 7: ' + code(N.ham74('1101').text) + '.',
          'Received with bit 5 flipped: `1010001`.',
          '$c_1$ = bits 1, 3, 5, 7 = 1 ⊕ 1 ⊕ 0 ⊕ 1 = 1 (fails). $c_2$ = bits 2, 3, 6, 7 = 0 ⊕ 1 ⊕ 0 ⊕ 1 = 0 (passes). $c_4$ = bits 4, 5, 6, 7 = 0 ⊕ 0 ⊕ 0 ⊕ 1 = 1 (fails).',
          'Syndrome $c_4c_2c_1$ = `101` = 5: flip bit 5 back → `1010101`, data 1101. ✓',
        ],
        answer: 'Code word `1010101`; syndrome `101` = 5; corrected data 1101',
      },
      {
        type: 'sim',
        id: 'hamming-74',
        params: { data: '1101', secded: false, flip: [] },
        caption: 'Click a received bit to flip it and watch the checks: the failed ones spell its position. Then flip two bits: the (7,4) decoder “corrects” the wrong bit. Switch on SEC-DED and repeat.',
      },
      {
        type: 'formula',
        tex: '2^{r} \\ge m + r + 1',
        caption: 'Check bits needed by a single-error-correcting Hamming code',
        where: [
          ['m', 'number of data bits'],
          ['r', 'number of check bits'],
          ['m + r + 1', 'the syndrome must name every one of the $m + r$ positions, plus “no error”'],
        ],
      },
      {
        type: 'text',
        md: 'So 3 check bits protect 4 data bits (7,4), 4 protect up to 11 (15,11), 5 up to 26, 6 up to 57 and 7 up to 120. The overhead shrinks as the word grows: a 64-bit memory word needs only 7 check bits.',
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'A Hamming (7,4) receiver gets `0110111` (positions 1 to 7). What is the syndrome $c_4c_2c_1$? (Three bits.)',
          answer: ['101'],
          explain: '$c_1$ = bits 1, 3, 5, 7 = 0 ⊕ 1 ⊕ 1 ⊕ 1 = 1; $c_2$ = bits 2, 3, 6, 7 = 1 ⊕ 1 ⊕ 1 ⊕ 1 = 0; $c_4$ = bits 4, 5, 6, 7 = 0 ⊕ 1 ⊕ 1 ⊕ 1 = 1. Syndrome **101** = 5: bit 5 is wrong, and the sent word was `0110011`.',
        },
      },
      { type: 'text', md: '## SEC-DED: correct one, detect two' },
      {
        type: 'text',
        md:
          'A (7,4) decoder trusts the syndrome blindly. If **two** bits flip, the syndrome is not zero, it points at some third position, and the decoder flips a good bit: three bits are now wrong. Adding one more parity bit, $p_0$, over the whole word raises the minimum distance to 4. The decoder now looks at both the syndrome and this overall check:',
      },
      {
        type: 'table',
        head: ['Syndrome', 'Overall parity check', 'Diagnosis', 'Action'],
        rows: [
          ['0', 'passes', 'no error', 'use the data'],
          ['not 0', 'fails', 'single error at the syndrome position', 'flip that bit'],
          ['0', 'fails', 'single error in $p_0$ itself', 'data is fine'],
          ['not 0', 'passes', 'double error', 'report it: not correctable'],
        ],
        caption: 'The SEC-DED decision table: single error correction, double error detection.',
      },
      {
        type: 'text',
        md: '[[SEC-DED]] is what **ECC memory** uses: each 64-bit word is stored with 8 check bits (7 Hamming bits plus overall parity), which is why ECC memory modules are 72 bits wide. The memory controller corrects single-bit upsets silently, logs them, and stops the machine on a double error rather than let it compute with bad data. Background on the memory itself is in [SRAM and DRAM](#lesson-sram-dram).',
      },
      { type: 'text', md: '## Checksums' },
      {
        type: 'text',
        md:
          'A [[Checksum|checksum]] treats the data as numbers and adds them up. The sender appends the sum, or more often its negative so that everything adds to zero; the receiver adds every word including the check and expects zero. It is quick in software and catches most random errors, but it is blind to some simple ones: swapping two bytes does not change their sum, and two errors that cancel slip through.\n\n' +
          'Example with 8-bit words: the bytes `47`, `9C` and `21` (hex) add up to `104`. Keep the low byte, `04`; the check byte is its two’s complement, `100` − `04` = `FC`. The receiver adds `47` + `9C` + `21` + `FC` = `200`, whose low byte is `00`: no error seen. The Internet checksum used in IP, TCP and UDP headers works on 16-bit words with **one’s complement** addition (the carry out of the top bit is added back in), described in [Binary arithmetic and two’s complement](#lesson-signed-numbers).',
      },
      {
        type: 'keys',
        title: 'An 8-bit checksum on the calculator',
        caption: 'Start each hex byte with 0x and read HEX on the line under the result. Add the bytes, keep the low two digits, then subtract them from 100 (hex) for the check byte.',
        calc: [
          { hex: '47+9C+21', label: 'Sum of the bytes 47, 9C and 21' },
          { hex: '100-4', label: 'Check byte: 100 − 04 (the low byte of the sum)' },
        ],
      },
      { type: 'text', md: '## Cyclic redundancy check (CRC)' },
      {
        type: 'text',
        md:
          'A [[Cyclic redundancy check|cyclic redundancy check]] is the workhorse of networks and storage. It treats the bits of the message as the coefficients of a polynomial — `110101` is $x^{5} + x^{4} + x^{2} + 1$ — and divides it by a fixed [[Generator polynomial|generator polynomial]] $G(x)$ of degree $r$, using **modulo-2 arithmetic**: there are no carries or borrows, so adding and subtracting are both XOR.\n\n' +
          'The sender appends $r$ zeros to the message, divides, and replaces the zeros by the $r$-bit **remainder**: that is the CRC. The transmitted word is then an exact multiple of $G(x)$. The receiver divides the whole received word by $G(x)$; a remainder of zero means no error was detected.',
      },
      {
        type: 'formula',
        tex: 'T(x) = M(x)\\,x^{r} + R(x), \\quad R(x) = \\left(M(x)\\,x^{r}\\right) \\;\\mathrm{mod}\\; G(x)',
        caption: 'Building a CRC code word',
        where: [
          ['M(x)', 'the message as a polynomial'],
          ['G(x)', 'the generator polynomial, of degree r'],
          ['R(x)', 'the remainder: the r CRC bits'],
          ['T(x)', 'the transmitted word, divisible by G(x)'],
        ],
      },
      {
        type: 'table',
        head: ['Step', 'Bits', 'Note'],
        rows: crcRows,
        caption: 'Modulo-2 long division of `110101` by G = `1011` ($x^{3} + x + 1$). At each leading 1, XOR the generator underneath; zeros are skipped. The code word sent is ' + code(crcEx.codeword) + '.',
      },
      {
        type: 'text',
        md:
          'In hardware, this division needs no divider at all: an $r$-bit shift register with a few XOR gates does it, one message bit per clock. The register holds the current $r$-bit window of the long division. When the bit leaving the top stage is 1, the generator is “subtracted” by feeding that bit back into XOR gates placed wherever $G(x)$ has a 1. It is a close relative of the [[LFSR]] used to make pseudo-random sequences, which is why CRC circuits run at the full line rate of a network port.',
      },
      {
        type: 'sim',
        id: 'crc-lfsr',
        params: { gen: '1011', message: '110101', mode: 'sender' },
        caption: 'The same division as the table, clocked bit by bit: the shaded window in the long division and the shift register always hold the same bits. Then switch to Receiver, flip a bit or two and divide again. To see a CRC miss an error, keep G = `1011` and flip the 1st and the 8th received bit: two errors exactly seven places apart are a multiple of this small generator, so the remainder stays 000.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'What a CRC catches',
        md: 'With a well-chosen generator of degree $r$, a CRC detects every single-bit error, every error burst no longer than $r$ bits, every odd number of errors when $(x + 1)$ is a factor of $G(x)$, every double error in a frame shorter than the generator’s cycle length ($2^{r} - 1$ bits at best), and all but about one in $2^{r}$ of the remaining error patterns. CRC-32, used for every Ethernet frame and in ZIP and PNG files, misses about one random error pattern in four billion. A CRC only **detects**: correction is left to retransmission or to stronger codes.',
      },
      {
        type: 'table',
        head: ['Name', 'Generator polynomial', 'Hex (top term left out)', 'Used in'],
        rows: [
          ['CRC-5-USB', '$x^{5} + x^{2} + 1$', '`0x05`', 'USB token packets'],
          ['CRC-8', '$x^{8} + x^{2} + x + 1$', '`0x07`', 'ATM cell headers, SMBus'],
          ['CRC-16-CCITT', '$x^{16} + x^{12} + x^{5} + 1$', '`0x1021`', 'X.25, HDLC, Bluetooth'],
          ['CRC-16-IBM', '$x^{16} + x^{15} + x^{2} + 1$', '`0x8005`', 'Modbus, USB data packets'],
          ['CRC-32', '$x^{32} + x^{26} + x^{23} + \\ldots + x + 1$', '`0x04C11DB7`', 'Ethernet, ZIP, PNG'],
        ],
        caption: 'Some standard generators. The hex form lists the coefficients below the top term, which is always 1 and is left out: `0x1021` = `0001 0000 0010 0001` has 1s at $x^{12}$, $x^{5}$ and $x^{0}$. The small generators of the stepper are written out in full instead: `1011` is $x^{3} + x + 1$ with its top term.',
      },
      { type: 'text', md: '## Where these codes work' },
      {
        type: 'table',
        head: ['Where', 'Code', 'What happens on an error'],
        rows: [
          ['Serial links, simple memories', 'parity bit', 'detected (odd numbers of errors only)'],
          ['ECC server memory (DRAM)', 'SEC-DED Hamming-type code, 8 check bits per 64', 'single errors corrected, double errors reported'],
          ['Ethernet frames, USB packets', 'CRC-32 (Ethernet), CRC-5 and CRC-16 (USB)', 'frame dropped and sent again'],
          ['IP, TCP and UDP headers', '16-bit one’s complement checksum', 'packet dropped'],
          ['Flash SSDs, hard disks, CDs', 'BCH, LDPC and Reed–Solomon codes', 'many errors per block corrected'],
          ['QR codes', 'Reed–Solomon, four levels (about 7 %, 15 %, 25 %, 30 % of the symbol recoverable)', 'a dirty or torn code still scans'],
        ],
        caption: 'Detection where a retry is cheap, correction where it is impossible.',
      },
      {
        type: 'keypoints',
        items: [
          'Check bits computed from the data let the receiver **detect** errors (and ask again) or **correct** them (when it cannot ask again).',
          'The Hamming distance is the number of differing bits; a code with minimum distance $d_{min}$ detects $d_{min} - 1$ errors (when it only detects) or corrects $\\lfloor (d_{min} - 1)/2 \\rfloor$.',
          'Hamming (7,4): check bits at positions 1, 2, 4, each covering the positions with that bit set in binary; the syndrome $c_4c_2c_1$ is the position of a single error.',
          'SEC-DED adds an overall parity bit ($d_{min} = 4$): single errors are corrected, double errors detected. ECC memory stores 64 data bits with 8 check bits.',
          'A checksum adds the data words; it is simple but misses swapped words.',
          'A CRC is the remainder of modulo-2 division by a generator polynomial; a shift register with XOR feedback computes it one bit per clock, and the receiver expects a remainder of zero.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A code has a minimum Hamming distance of 5. How many bit errors per word can it always **correct**?',
        answer: 2,
        tolerance: 0,
        calc: { expr: '(5-1)/2', round: 'down', label: '⌊(d − 1)/2⌋' },
        explain: '$t = \\lfloor (5 - 1)/2 \\rfloor = 2$. It could instead detect up to 4 errors if used for detection only.',
      },
      {
        type: 'text',
        q: 'Encode the data word **0110** ($d_3d_5d_6d_7$) with the Hamming (7,4) code. Give the 7-bit code word, positions 1 to 7.',
        answer: [N.ham74('0110').text],
        explain: '$p_1 = d_3 \\oplus d_5 \\oplus d_7 = 0 \\oplus 1 \\oplus 0 = 1$, $p_2 = d_3 \\oplus d_6 \\oplus d_7 = 0 \\oplus 1 \\oplus 0 = 1$, $p_4 = d_5 \\oplus d_6 \\oplus d_7 = 1 \\oplus 1 \\oplus 0 = 0$. Positions 1–7: 1, 1, 0, 0, 1, 1, 0 → **`' + N.ham74('0110').text + '`**.',
      },
      {
        type: 'numeric',
        q: 'A Hamming (7,4) decoder finds that checks $c_4$ and $c_1$ fail and $c_2$ passes. Which bit position does it flip?',
        answer: 5,
        tolerance: 0,
        calc: { expr: '4+1', label: 'Add the weights of the failed checks' },
        explain: 'Syndrome $c_4c_2c_1$ = `101` = 4 + 1 = **5**.',
      },
      {
        type: 'numeric',
        q: 'How many check bits does a single-error-correcting Hamming code need for **32** data bits?',
        answer: 6,
        tolerance: 0,
        calc: { expr: 'log(32+6+1)/log(2)', round: 'up', label: 'With r = 6: is 2ʳ ≥ m + r + 1 = 39? log₂ 39 → round up' },
        explain: '$2^{5} = 32 < 32 + 5 + 1 = 38$, so 5 is not enough; $2^{6} = 64 \\ge 32 + 6 + 1 = 39$. **6** check bits (7 with SEC-DED).',
      },
      {
        type: 'mcq',
        q: 'A SEC-DED decoder finds a syndrome that is **not zero** while the overall parity check **passes**. What does it conclude?',
        choices: ['Two bits are wrong: report an uncorrectable error', 'One bit is wrong: flip it', 'Only the overall parity bit is wrong', 'No error'],
        answer: 0,
        explain: 'A single error always makes the overall check fail. A non-zero syndrome with a passing overall check means an even number of errors — two — which cannot be corrected.',
      },
      {
        type: 'text',
        q: 'Find the CRC of the message `1001` with the generator `1011` ($x^{3} + x + 1$). Give the 3-bit remainder.',
        answer: [N.crc('1001', '1011').remainder],
        explain: 'Append three zeros: `1001000`. XOR `1011` under the first 1 → `0010000`; XOR `1011` under the next 1 (bit 2) → `0000110`. Remainder **`' + N.crc('1001', '1011').remainder + '`**; the code word is `' + N.crc('1001', '1011').codeword + '`.',
      },
      {
        type: 'tf',
        q: 'A receiver that finds a CRC remainder of zero can be certain that the frame has no errors.',
        answer: false,
        explain: 'An error pattern that is itself a multiple of the generator leaves the remainder at zero. With good generators this is very rare (about one in $2^{r}$ random patterns), but not impossible.',
      },
      {
        type: 'multi',
        q: 'Which of these can **correct** errors, not only detect them? Select all that apply.',
        choices: ['Hamming (7,4) code', 'Triple repetition code', 'A single parity bit', 'CRC-32', 'An 8-bit checksum'],
        answer: [0, 1],
        explain: 'Hamming (7,4) and the repetition code have $d_{min} = 3$ and correct one error. Parity ($d_{min} = 2$), checksums and CRCs are used to detect errors; the fix is to send the data again.',
      },
      {
        type: 'match',
        q: 'Match each use with the code it relies on.',
        pairs: [
          ['ECC server memory', 'SEC-DED Hamming code'],
          ['Ethernet frame check', 'CRC-32'],
          ['QR code', 'Reed–Solomon code'],
          ['TCP header', 'One’s complement checksum'],
        ],
        explain: 'Memory corrects single errors in every word; Ethernet detects and drops bad frames; QR codes rebuild missing parts of the symbol; TCP and IP use a fast 16-bit checksum.',
      },
      { type: 'gen', exercise: 'hamming-syndrome' },
    ],
  });
})();
