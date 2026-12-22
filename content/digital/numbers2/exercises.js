/* Practice generators: binary multiplication and division (Booth, restoring and non-restoring division,
   hexadecimal arithmetic), error-correcting codes (Hamming, CRC) and the Quine–McCluskey method. */
(function () {
  'use strict';
  const EL = window.EL;
  const N = EL.num2Kit;
  const code = (s) => '`' + s + '`';
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const sub = (k) => String(k).split('').map((d) => SUB[d]).join('');
  /** Accepted spellings of a bit pattern: padded to the register width, without leading zeros, in nibbles. */
  const binAns = (v, n) => {
    const set = new Set();
    const full = N.bits(v, n);
    set.add(N.nib(full));
    set.add(full);
    set.add(v.toString(2));
    set.add('0b' + full);
    return Array.from(set);
  };
  const signedText = (v, n) => code(N.nib(N.bits(v, n))) + ' (' + N.minus(v) + ')';

  /* --------------------------------------------------------- division */
  EL.exercise({
    id: 'binary-division-qr',
    subcategory: 'numbers',
    lesson: 'binary-multiply-divide',
    title: 'Quotient and remainder in binary',
    description: 'Divide two unsigned binary numbers the way the restoring or non-restoring divider does, and give the quotient, the remainder or the number of restores.',
    difficulty: 2,
    generate(rng) {
      const n = rng.pick([4, 4, 8]);
      const D = n === 4 ? rng.int(2, 7) : rng.int(3, 15);
      const X = rng.int(D + 1, 2 ** n - 1);
      const mode = rng.pick(['restoring', 'nonrestoring']);
      const kind = mode === 'restoring' ? rng.pick(['quotient', 'remainder', 'restores']) : rng.pick(['quotient', 'remainder']);
      const res = N.divide(X, D, n, mode);
      const q = res.quotient;
      const r = res.remainder;
      const zeros = n - N.popcount(q);
      const name = mode === 'restoring' ? 'restoring' : 'non-restoring';
      const intro = (n === 8 ? 'An ' : 'A ') + n + '-bit divider divides X = ' + code(N.nib(N.bits(X, n))) + ' by D = ' + code(N.nib(N.bits(D, n))) + ' (both unsigned) with **' + name + ' division**. ';
      const base = [
        'In decimal: X = ' + X + ', D = ' + D + ', and ' + X + ' = ' + q + ' × ' + D + ' + ' + r + '. So the quotient is ' + q + ' = ' + code(N.nib(N.bits(q, n))) + ' and the remainder ' + r + ' = ' + code(N.bits(r, 4)) + '.',
        mode === 'restoring'
          ? 'The divider finds the same thing one bit per cycle: it shifts A:Q left and subtracts D. In ' + N.popcount(q) + ' of the ' + n + ' cycles A stayed ≥ 0 (quotient bit 1); in the other ' + zeros + ' it went negative, was restored and gave a 0.'
          : 'The non-restoring divider makes one addition or subtraction per cycle (' + res.subs + ' subtractions and ' + (res.adds - (res.correction ? 1 : 0)) + ' additions)' + (res.correction ? '; A ended negative (' + N.minus(res.correction.before) + '), so a final correction adds D back: ' + N.minus(res.correction.before) + ' + ' + D + ' = ' + res.correction.after + '.' : ', and A ends ≥ 0, so no final correction is needed.'),
      ];
      if (kind === 'restores') {
        return {
          type: 'numeric',
          q: intro + 'In how many of the ' + n + ' cycles does the divider have to **restore** A (add D back)?',
          answer: zeros,
          tolerance: 0,
          calc: [
            { expr: X + '/' + D, round: 'down', label: 'Quotient: the whole part of X ÷ D' },
            { base: 'dec', value: String(q), to: 'bin', label: 'The quotient in binary: count its 0 bits (of ' + n + ')' },
            { expr: n + '-' + N.popcount(q), label: n + ' cycles minus the ' + N.popcount(q) + ' quotient bits that are 1' },
          ],
          hint: 'Each cycle that ends with a negative A gives a quotient bit of 0, and exactly those cycles are restored. Work out the quotient first.',
          solution: base.concat(['The quotient ' + code(N.bits(q, n)) + ' has **' + zeros + '** zeros, so A is restored ' + zeros + ' times.']),
        };
      }
      const isQ = kind === 'quotient';
      return {
        type: 'text',
        q: intro + 'What does the ' + (isQ ? '**Q register** (the quotient)' : '**A register** (the remainder)') + ' hold at the end? Give it in binary.',
        answer: isQ ? binAns(q, n) : Array.from(new Set(binAns(r, 4).concat(binAns(r, n), binAns(r, n + 1)))),
        calc: isQ
          ? [
            { expr: X + '/' + D, round: 'down', label: 'Quotient: the whole part of X ÷ D' },
            { base: 'dec', value: String(q), to: 'bin', label: 'The quotient in binary' },
          ]
          : [
            { expr: X + '-' + D + '*' + q, label: 'Remainder R = X − QD with Q = ' + q },
            { base: 'dec', value: String(r), to: 'bin', label: 'The remainder in binary' },
          ],
        hint: 'Whatever the algorithm, the divider ends with X = Q·D + R and 0 ≤ R < D. Check your answer in decimal.',
        solution: base.concat(['Answer: **' + (isQ ? code(N.nib(N.bits(q, n))) : code(N.bits(r, 4))) + '**.']),
      };
    },
  });

  /* --------------------------------------------------------- Booth */
  EL.exercise({
    id: 'booth-multiply',
    subcategory: 'numbers',
    lesson: 'binary-multiply-divide',
    title: 'Booth’s algorithm by hand',
    description: 'Trace Booth’s algorithm for signed multiplication: the register A after a given cycle, the final A:Q, or the number of additions and subtractions a multiplier needs.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['cycle', 'cycle', 'product', 'ops']);
      if (kind === 'ops') {
        // an 8-bit multiplier built from runs of 1s
        let Q = 0;
        while (!Q || Q === 255) {
          Q = 0;
          let i = rng.int(0, 2);
          while (i < 8) {
            const len = rng.int(1, 4);
            for (let j = i; j < Math.min(8, i + len); j++) Q |= 1 << j;
            i += len + rng.int(1, 3);
          }
        }
        const d = N.boothDigits(Q, 8);
        const subs = d.filter((x) => x === -1).length;
        const adds = d.filter((x) => x === 1).length;
        const where = (val) => d.map((x, i) => (x === val ? i : -1)).filter((i) => i >= 0);
        return {
          type: 'numeric',
          q: 'Booth’s algorithm multiplies by the 8-bit multiplier Q = ' + code(N.nib(N.bits(Q, 8))) + '. How many arithmetic operations (additions **plus** subtractions of M) does it make in its 8 cycles?',
          answer: adds + subs,
          tolerance: 0,
          calc: { expr: subs + '+' + adds, label: 'Subtractions (a run of 1s starts) + additions (a run ends)' },
          hint: 'Look at the bit pairs $q_i\\,q_{i-1}$ from the right, with $q_{-1} = 0$. Only the pairs 10 (start of a run of 1s: subtract) and 01 (end of a run: add) cost an operation.',
          solution: [
            'Pairs $q_i\\,q_{i-1}$ from $i$ = 0 to 7 ($q_{-1} = 0$): 10 at $i$ = ' + (where(-1).join(', ') || 'none') + ' (subtract M); 01 at $i$ = ' + (where(1).join(', ') || 'none') + ' (add M); every other pair is 00 or 11 (shift only).',
            'So **' + (adds + subs) + '** operations: ' + subs + ' subtraction' + (subs === 1 ? '' : 's') + ' and ' + adds + ' addition' + (adds === 1 ? '' : 's') + '. A plain shift-and-add multiplier would add M once per 1 bit: ' + N.popcount(Q) + ' additions.',
          ],
        };
      }
      const n = 4;
      const [lo, hi] = N.boothRange(n);
      let M = 0;
      let Q = 0;
      while (!M || !Q || Math.abs(M) === 1 || Math.abs(Q) === 1 || (M > 0 && Q > 0)) {
        M = rng.int(lo, hi);
        Q = rng.int(lo, hi);
      }
      const b = N.booth(M, Q, n);
      const R = (v) => N.bits(v, n);
      const lines = b.cycles.map((c) => {
        const opTxt = c.op === 'sub' ? 'A − M = ' + code(R(c.afterOp.A)) : c.op === 'add' ? 'A + M = ' + code(R(c.afterOp.A)) : 'no operation';
        return 'Cycle ' + c.k + ': pair q₀q₋₁ = ' + c.pair + ' → ' + opTxt + '; shift right → A = ' + code(R(c.after.A)) + ', Q = ' + code(R(c.after.Q)) + ', Q₋₁ = ' + c.after.q1 + '.';
      });
      const intro = 'Booth’s algorithm multiplies M = ' + signedText(M, n) + ' by Q = ' + signedText(Q, n) + ' in 4-bit two’s complement. It starts with A = `0000` and Q₋₁ = 0; −M = ' + code(R(-M)) + '. ';
      if (kind === 'cycle') {
        const k = rng.int(1, 3);
        const c = b.cycles[k - 1];
        return {
          type: 'text',
          q: intro + 'What does register **A** hold at the end of cycle ' + k + ' (after its shift)?',
          answer: binAns(c.after.A, n).filter((s) => s.replace(/^0b/, '').length >= n),
          hint: 'In each cycle look at q₀ and Q₋₁: 10 → A − M, 01 → A + M, 00 or 11 → nothing. Then shift A:Q:Q₋₁ right by one, copying the sign bit of A.',
          solution: lines.slice(0, k).concat(['Answer: A = **' + code(R(c.after.A)) + '**.']),
        };
      }
      const p = b.product;
      const pat = N.bits(p, 2 * n);
      return {
        type: 'text',
        q: intro + 'Which 8-bit pattern does A:Q hold after the four cycles?',
        answer: [N.nib(pat), pat, '0b' + pat].concat(p > 0 ? [p.toString(2)] : []),
        calc: p < 0
          ? [
            { expr: M + '*(' + Q + ')', label: 'The product M × Q' },
            { expr: 'Ans+256', label: 'Negative: add 2⁸ = 256 to get its 8-bit two’s complement pattern' },
            { base: 'dec', value: String(p + 256), to: 'bin', label: 'The pattern in binary' },
          ]
          : [
            { expr: M + '*(' + Q + ')', label: 'The product M × Q' },
            { base: 'dec', value: String(p), to: 'bin', label: 'The product in binary' },
          ],
        hint: 'Run the four cycles (or work out M × Q in decimal and write it as an 8-bit two’s complement number).',
        solution: lines.concat(['A:Q = **' + code(N.nib(pat)) + '** = ' + N.minus(p) + ' = ' + N.minus(M) + ' × ' + (Q < 0 ? '(' + N.minus(Q) + ')' : Q) + '.']),
      };
    },
  });

  /* --------------------------------------------------------- hexadecimal arithmetic */
  EL.exercise({
    id: 'hex-arithmetic',
    subcategory: 'numbers',
    lesson: 'binary-multiply-divide',
    title: 'Adding and subtracting in hexadecimal',
    description: 'Add or subtract two hexadecimal numbers column by column, carrying and borrowing sixteens.',
    difficulty: 1,
    generate(rng) {
      const digits = rng.pick([3, 3, 4]);
      const lo = 16 ** (digits - 1);
      const hi = 16 ** digits - 1;
      const op = rng.pick(['+', '−']);
      let a = rng.int(lo, hi);
      let b = rng.int(op === '+' ? lo / 2 : lo / 4, hi);
      if (op === '−' && b > a) [a, b] = [b, a];
      if (op === '−' && a === b) a = Math.min(hi, a + rng.int(17, 300));
      const v = op === '+' ? a + b : a - b;
      const A = a.toString(16).toUpperCase();
      const B = b.toString(16).toUpperCase();
      const V = v.toString(16).toUpperCase();
      const HD = '0123456789ABCDEF';
      const dec = (x) => (x >= 10000 ? x.toLocaleString('en-US') : String(x));
      // column by column, least significant first
      const steps = [];
      let carry = 0;
      for (let i = 0; i < Math.max(A.length, B.length); i++) {
        const da = (a >> (4 * i)) & 15;
        const db = (b >> (4 * i)) & 15;
        const nm = (x) => (x > 9 ? HD[x] + ' (' + x + ')' : String(x));
        if (op === '+') {
          const s = da + db + carry;
          steps.push(nm(da) + ' + ' + nm(db) + (carry ? ' + 1' : '') + ' = ' + s + (s >= 16 ? ' = 16 + ' + (s - 16) + ' → write ' + HD[s - 16] + ', carry 1' : ' → write ' + HD[s]));
          carry = s >= 16 ? 1 : 0;
        } else {
          let s = da - db - carry;
          const bor = s < 0;
          if (bor) s += 16;
          steps.push(nm(da) + ' − ' + nm(db) + (carry ? ' − 1' : '') + (bor ? ' is negative: borrow 16 → ' + (da + 16) + ' − ' + db + (carry ? ' − 1' : '') + ' = ' + s + ' → write ' + HD[s] + ', and take 1 from the next column' : ' = ' + s + ' → write ' + HD[s]));
          carry = bor ? 1 : 0;
        }
      }
      if (op === '+' && carry) steps.push('The last carry becomes a new digit 1.');
      return {
        type: 'text',
        q: 'Work out in hexadecimal: ' + code(A) + ' ' + op + ' ' + code(B) + '.',
        // also with leading zeros, up to one digit more than the longer operand (096C, 0x096C)
        answer: [V, '0x' + V, V + 'h', V + '₁₆'].concat(
          [...Array(Math.max(A.length, B.length) + 1 - V.length + 1).keys()].slice(1).flatMap((z) => {
            const P = '0'.repeat(z) + V;
            return [P, '0x' + P, P + 'h'];
          }),
        ),
        calc: [{ hex: A + (op === '+' ? '+' : '-') + B, label: A + ' ' + op + ' ' + B + ' in hex' }],
        hint: op === '+' ? 'Add column by column from the right. A column sum of 16 or more writes (sum − 16) and carries 1.' : 'Subtract column by column from the right. If the top digit is too small, borrow 16 from the next column (and take 1 off that column).',
        solution: steps.map((s, i) => 'Column ' + (i + 1) + ' (16' + (i ? '^' + i : '⁰') + '): ' + s + '.').map((s) => s.replace('16^1', '16¹').replace('16^2', '16²').replace('16^3', '16³'))
          .concat(['Result: **' + code(V) + '**. Check in decimal: ' + dec(a) + ' ' + op + ' ' + dec(b) + ' = ' + dec(v) + ' = ' + V + '₁₆.']),
      };
    },
  });

  /* --------------------------------------------------------- Hamming decoding */
  const HNAME = ['', 'p₁', 'p₂', 'd₃', 'p₄', 'd₅', 'd₆', 'd₇'];
  const checkLine = (r, c) => {
    const pos = [1, 2, 3, 4, 5, 6, 7].filter((p) => N.hamCovers(c, p));
    const bits = pos.map((p) => r[p]);
    const x = bits.reduce((s, b) => s ^ b, 0);
    return 'c' + sub(c) + ' = parity of positions ' + pos.join(', ') + ' = ' + bits.join(' ⊕ ') + ' = **' + x + '**';
  };
  EL.exercise({
    id: 'hamming-syndrome',
    subcategory: 'numbers',
    lesson: 'error-correcting-codes',
    title: 'Hamming (7,4): find and fix the error',
    description: 'Recompute the three parity checks of a received Hamming (7,4) word, read the syndrome and correct the word.',
    difficulty: 2,
    generate(rng) {
      const data = [0, 1, 2, 3].map(() => (rng.bool() ? 1 : 0)).join('');
      const word = N.ham74(data).word;
      const e = rng.bool(0.12) ? 0 : rng.int(1, 7);
      const r = word.slice();
      if (e) r[e] ^= 1;
      const dec = N.hamDecode(r, false);
      const recv = r.slice(1).join('');
      const kind = rng.pick(['syndrome', 'syndrome', 'data']);
      const intro = 'A Hamming (7,4) word arrives as ' + code(recv) + ' (positions 1 … 7 are p₁ p₂ d₃ p₄ d₅ d₆ d₇, even parity, at most one bit in error). ';
      const sol = [
        [1, 2, 4].map((c) => checkLine(r, c)).join('; ') + '.',
        dec.syndrome
          ? 'Syndrome c₄c₂c₁ = ' + N.bits(dec.syndrome, 3) + '₂ = **' + dec.syndrome + '**: bit ' + dec.syndrome + ' (' + HNAME[dec.syndrome] + ') is wrong. Corrected word ' + code(dec.corrected.slice(1).join('')) + '.'
          : 'Syndrome = **0**: every check passes, so the word is accepted as it is.',
      ];
      if (kind === 'syndrome') {
        return {
          type: 'numeric',
          q: intro + 'What is the syndrome c₄c₂c₁ as a decimal number (0 means no error)?',
          answer: dec.syndrome,
          tolerance: 0,
          calc: { expr: '4*' + dec.checks[4] + '+2*' + dec.checks[2] + '+' + dec.checks[1], label: 'Syndrome = 4c₄ + 2c₂ + c₁' },
          hint: 'c₁ checks positions 1, 3, 5, 7; c₂ checks 2, 3, 6, 7; c₄ checks 4, 5, 6, 7. A check is 1 when its positions hold an odd number of 1s.',
          solution: sol,
        };
      }
      return {
        type: 'text',
        q: intro + 'Which 4-bit data word d₃ d₅ d₆ d₇ does the decoder deliver after correcting it?',
        answer: [dec.data],
        hint: 'Find the syndrome first; it is the position of the wrong bit. Flip that bit, then read positions 3, 5, 6 and 7.',
        solution: sol.concat(['Data bits (positions 3, 5, 6, 7): **' + code(dec.data) + '**.']),
      };
    },
  });

  /* --------------------------------------------------------- Hamming encoding, distance, check bits */
  EL.exercise({
    id: 'hamming-encode',
    subcategory: 'numbers',
    lesson: 'error-correcting-codes',
    title: 'Code words and Hamming distance',
    description: 'Encode four data bits in Hamming (7,4), count the check bits a longer word needs, and work with the Hamming distance.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['encode', 'encode', 'checkbits', 'distance', 'dmin']);
      if (kind === 'encode') {
        // 0000 would give the all-zero code word, which teaches nothing
        let data = '0000';
        while (data === '0000') data = [0, 1, 2, 3].map(() => (rng.bool() ? 1 : 0)).join('');
        const h = N.ham74(data);
        const w = h.word;
        const lines = [1, 2, 4].map((c) => {
          const ds = N.HAM_DATA_POS.filter((p) => N.hamCovers(c, p));
          return 'p' + sub(c) + ' = ' + ds.map((p) => 'd' + sub(p)).join(' ⊕ ') + ' = ' + ds.map((p) => w[p]).join(' ⊕ ') + ' = ' + w[c];
        });
        return {
          type: 'text',
          q: 'Encode the data word d₃ d₅ d₆ d₇ = ' + code(data) + ' as a Hamming (7,4) code word p₁ p₂ d₃ p₄ d₅ d₆ d₇ (even parity). Give the 7 bits.',
          answer: [h.text],
          hint: 'Place the data in positions 3, 5, 6 and 7. p₁ covers positions 3, 5, 7; p₂ covers 3, 6, 7; p₄ covers 5, 6, 7.',
          solution: ['Data in positions 3, 5, 6, 7: d₃ = ' + w[3] + ', d₅ = ' + w[5] + ', d₆ = ' + w[6] + ', d₇ = ' + w[7] + '.', lines.join('; ') + '.', 'Code word: **' + code(h.text) + '**.'],
        };
      }
      if (kind === 'checkbits') {
        const m = rng.pick([5, 8, 11, 12, 16, 20, 26, 32, 40, 57, 64, 100, 120, 128]);
        let r = 1;
        while (2 ** r < m + r + 1) r++;
        return {
          type: 'numeric',
          q: 'A single-error-correcting Hamming code protects **' + m + '** data bits. How many check bits r does it need at least?',
          answer: r,
          tolerance: 0,
          calc: { expr: 'log(' + m + '+' + r + '+1)/log(2)', round: 'up', label: 'Check r = ' + r + ' in 2ʳ ≥ m + r + 1: log₂(' + (m + r + 1) + '), rounded up, must not be more than ' + r },
          hint: 'The $r$ check bits give $2^{r}$ syndromes. They must name every one of the $m + r$ bit positions, plus “no error”: $2^{r} \\ge m + r + 1$. Try $r$ = 1, 2, 3 … until it holds.',
          solution: [
            'r = ' + (r - 1) + ': 2' + '^' + (r - 1) + ' = ' + 2 ** (r - 1) + ' < ' + m + ' + ' + (r - 1) + ' + 1 = ' + (m + r) + ' — not enough.',
            'r = ' + r + ': 2^' + r + ' = ' + 2 ** r + ' ≥ ' + m + ' + ' + r + ' + 1 = ' + (m + r + 1) + '. So **' + r + '** check bits (a ' + (m + r) + '-bit code word; one more bit makes it SEC-DED).',
          ].map((s) => s.replace(/\^(\d+)/g, (x, d) => d.split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''))),
        };
      }
      if (kind === 'distance') {
        const L = 8;
        let a = 0;
        let b = 0;
        while (a === b) {
          a = rng.int(0, 255);
          b = a ^ [1, 2, 3, 4].map(() => 1 << rng.int(0, 7)).slice(0, rng.int(1, 4)).reduce((s, x) => s | x, 0);
        }
        const A = N.bits(a, L);
        const B = N.bits(b, L);
        const d = N.hamming(A, B);
        const x = N.bits(a ^ b, L);
        return {
          type: 'numeric',
          q: 'What is the Hamming distance between ' + code(N.nib(A)) + ' and ' + code(N.nib(B)) + '?',
          answer: d,
          tolerance: 0,
          calc: { expr: Array(d).fill('1').join('+'), label: 'One for each position where the words differ' },
          hint: 'XOR the two words bit by bit and count the 1s.',
          solution: [code(N.nib(A)) + ' ⊕ ' + code(N.nib(B)) + ' = ' + code(N.nib(x)) + ': the words differ in **' + d + '** position' + (d === 1 ? '' : 's') + '.'],
        };
      }
      const dmin = rng.int(2, 7);
      const want = rng.pick(['correct', 'detect']);
      const t = Math.floor((dmin - 1) / 2);
      const s = dmin - 1;
      return {
        type: 'numeric',
        q: 'A code has a minimum Hamming distance of **' + dmin + '** between its code words. How many bit errors per word can it always ' + (want === 'correct' ? '**correct**' : '**detect**') + ' (when used for ' + (want === 'correct' ? 'correction' : 'detection only') + ')?',
        answer: want === 'correct' ? t : s,
        tolerance: 0,
        calc: want === 'correct' ? { expr: '(' + dmin + '-1)/2', round: 'down', label: '$t = \\lfloor (d_{min} - 1)/2 \\rfloor$' } : { expr: dmin + '-1', label: '$s = d_{min} - 1$' },
        hint: 'Detecting $s$ errors needs $d_{min} \\ge s + 1$. Correcting $t$ errors needs $d_{min} \\ge 2t + 1$, so that the received word is still nearer to the word that was sent than to any other.',
        solution: [
          want === 'correct'
            ? '$d_{min} \\ge 2t + 1$ → $t$ = ⌊(' + dmin + ' − 1)/2⌋ = **' + t + '**' + (t === 0 ? ': this code cannot correct anything (it can only detect).' : '.')
            : '$d_{min} \\ge s + 1$ → $s$ = ' + dmin + ' − 1 = **' + s + '**: no pattern of ' + s + ' or fewer flipped bits can turn one code word into another.',
        ],
      };
    },
  });

  /* --------------------------------------------------------- CRC */
  EL.exercise({
    id: 'crc-remainder',
    subcategory: 'numbers',
    lesson: 'error-correcting-codes',
    title: 'CRC by modulo-2 division',
    description: 'Divide a message by a generator polynomial with XOR long division: find the CRC a sender appends, or the remainder a receiver gets.',
    difficulty: 2,
    generate(rng) {
      const gen = rng.pick(['1011', '1011', '10011', '11001']);
      const r = gen.length - 1;
      const len = rng.int(5, r === 3 ? 8 : 7);
      let msg = '1';
      for (let i = 1; i < len; i++) msg += rng.bool() ? '1' : '0';
      const send = N.crc(msg, gen);
      const kind = rng.pick(['sender', 'sender', 'receiver']);
      const layout = (res) => {
        const L = [res.dividend];
        res.rows.forEach((row) => {
          L.push(' '.repeat(row.at) + gen + '   XOR');
          L.push(row.after);
        });
        return '```\n' + L.join('\n') + '\n```';
      };
      const poly = N.polyText(gen);
      if (kind === 'sender') {
        return {
          type: 'text',
          q: 'A sender protects the message ' + code(msg) + ' with the generator G = ' + code(gen) + ' (' + poly + '). Which ' + r + '-bit CRC does it append?',
          answer: [send.remainder],
          hint: 'Append ' + r + ' zeros to the message and divide by G with XOR instead of subtraction (no borrows). Put G under every leading 1. The last ' + r + ' bits are the remainder.',
          solution: [
            'Dividend = message + ' + r + ' zeros = ' + code(send.dividend) + '. XOR G under each leading 1:',
            layout(send),
            'Remainder (last ' + r + ' bits): **' + code(send.remainder) + '**. The code word sent is ' + code(send.codeword) + '.',
          ],
        };
      }
      // receiver: the code word, sometimes with one or two bits flipped
      const cw = send.codeword.split('');
      const nerr = rng.pick([0, 1, 1, 2]);
      const flips = [];
      while (flips.length < nerr) {
        const p = rng.int(0, cw.length - 1);
        if (!flips.includes(p)) flips.push(p);
      }
      flips.forEach((p) => (cw[p] = cw[p] === '1' ? '0' : '1'));
      const recv = cw.join('');
      const chk = N.crc(recv, gen, { append: false });
      const ok = !/1/.test(chk.remainder);
      return {
        type: 'text',
        q: 'A receiver gets ' + code(recv) + ' (message followed by its ' + r + '-bit CRC) and divides it by G = ' + code(gen) + ' (' + poly + '). Which ' + r + '-bit remainder does it find?',
        answer: [chk.remainder],
        hint: 'Divide the received bits as they are (no zeros appended) with XOR long division. A remainder of all zeros means no error was detected.',
        solution: [
          'XOR G under each leading 1 of ' + code(recv) + ':',
          layout(chk),
          'Remainder **' + code(chk.remainder) + '**: ' + (ok ? 'all zeros, so the word is accepted.' + (nerr ? ' Yet ' + nerr + ' bits were flipped on the way: this error pattern is itself a multiple of G, so this short CRC cannot see it. Real links use 16- or 32-bit generators to make such misses very rare.' : '') : 'not zero, so the receiver knows the word was corrupted' + (nerr ? ' (here ' + nerr + ' bit' + (nerr > 1 ? 's were' : ' was') + ' flipped)' : '') + '.'),
        ],
      };
    },
  });

  /* --------------------------------------------------------- Quine–McCluskey */
  const LIST = (a) => a.join(', ');
  const fnText = (nv, ones, dcs) => '$F(' + N.VARS.slice(0, nv).join(',') + ') = $ Σm(' + LIST(ones) + ')' + (dcs.length ? ' + d(' + LIST(dcs) + ')' : '');
  const evalTerms = (terms, nv) => {
    const out = [];
    for (let x = 0; x < 2 ** nv; x++) out.push(terms.some((p) => N.covers(p.v, p.m, x)) ? 1 : 0);
    return out;
  };
  const sopTex = (terms, nv) => terms.map((p) => N.termText(p.v, p.m, nv, true)).join(' + ');
  /** A random function with a non-trivial minimal cover. */
  const randomFn = (rng, nv, o = {}) => {
    for (let tries = 0; tries < 400; tries++) {
      const all = rng.shuffle([...Array(2 ** nv).keys()]);
      const k = rng.int(o.min || (nv === 4 ? 5 : 6), o.max || (nv === 4 ? 9 : 11));
      const nd = rng.int(0, o.dcs == null ? 2 : o.dcs);
      const ones = all.slice(0, k).sort((a, b) => a - b);
      const dcs = all.slice(k, k + nd).sort((a, b) => a - b);
      const res = N.qm(nv, ones, dcs);
      if (res.constant != null || res.cost.terms < 2 || res.cost.terms > 4) continue;
      if (res.petrick && res.petrick.tooBig) continue;
      if (o.test && !o.test(res)) continue;
      return { ones, dcs, res };
    }
    return null;
  };

  EL.exercise({
    id: 'qm-minimal-sop',
    subcategory: 'logic',
    lesson: 'quine-mccluskey',
    title: 'Minimal SOP with Quine–McCluskey',
    description: 'Find a minimal sum of products of a four- or five-variable function (with don’t-cares) and pick it out from look-alikes.',
    difficulty: 3,
    generate(rng) {
      const nv = rng.pick([4, 4, 4, 5]);
      const { ones, dcs, res } = randomFn(rng, nv) || randomFn(rng, nv, { dcs: 0 });
      const care = (col) => {
        for (let x = 0; x < 2 ** nv; x++) if (!dcs.includes(x) && col[x] !== (ones.includes(x) ? 1 : 0)) return false;
        return true;
      };
      const right = sopTex(res.terms, nv);
      const seen = new Set([right]);
      const choices = ['$F = ' + right + '$'];
      for (let tries = 0; tries < 120 && choices.length < 4; tries++) {
        const terms = res.terms.map((p) => ({ v: p.v, m: p.m }));
        const k = rng.int(0, terms.length - 1);
        const p = terms[k];
        const fixed = [...Array(nv).keys()].filter((i) => !(p.m & (1 << i)));
        const free = [...Array(nv).keys()].filter((i) => p.m & (1 << i));
        const how = rng.int(0, 3);
        if (how === 0 && fixed.length) p.v ^= 1 << rng.pick(fixed);
        else if (how === 1 && fixed.length > 1) {
          const b = rng.pick(fixed);
          p.m |= 1 << b;
          p.v &= ~(1 << b);
        } else if (how === 2 && terms.length > 1) terms.splice(k, 1);
        else if (free.length) {
          const b = rng.pick(free);
          p.m &= ~(1 << b);
          if (rng.bool()) p.v |= 1 << b;
        } else continue;
        const uniq = terms.filter((t, i) => terms.findIndex((u) => u.v === t.v && u.m === t.m) === i);
        const t = sopTex(uniq, nv);
        if (seen.has(t) || care(evalTerms(uniq, nv))) continue;
        seen.add(t);
        choices.push('$F = ' + t + '$');
      }
      const P = res.primes;
      const primeList = P.filter((p) => !p.dcOnly).map((p) => p.label + ' = $' + N.termText(p.v, p.m, nv, true) + '$ (' + N.cubeText(p.v, p.m, nv) + ')').join(', ');
      const ess = res.essential.map((i) => P[i].label);
      const steps = res.log.filter((l) => l.kind !== 'essential' || l.pass).map((l) => l.text);
      return {
        type: 'mcq',
        q: 'Which expression is a minimal sum of products of ' + fnText(nv, ones, dcs) + '?',
        choices,
        answer: 0,
        hint: 'List the prime implicants (combine cubes that differ in one bit, don’t-cares included), mark the essential ones in the chart, then cover what is left as cheaply as possible.',
        solution: [
          'Prime implicants: ' + primeList + '.',
          ess.length ? 'Essential: ' + ess.join(', ') + ' (each is the only one covering some minterm).' : 'No prime implicant is essential: the chart is cyclic.',
        ]
          .concat(steps.length ? ['Then: ' + steps.join(' ')] : [])
          .concat(['Minimal SOP: **$F = ' + right + '$** (' + res.cost.terms + ' terms, ' + res.cost.literals + ' literals). Every other choice gives a wrong output for at least one minterm or maxterm.']),
      };
    },
  });

  EL.exercise({
    id: 'qm-prime-implicants',
    subcategory: 'logic',
    lesson: 'quine-mccluskey',
    title: 'Cubes, prime implicants and essentials',
    description: 'Combine two cubes, count the prime implicants of a function, or pick out its essential prime implicants.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['merge', 'count', 'essential']);
      const nv = 4;
      if (kind === 'merge') {
        const nd = rng.int(0, 2);
        let m = 0;
        while (N.popcount(m) !== nd) m = rng.int(0, 15);
        const free = [0, 1, 2, 3].filter((i) => !(m & (1 << i)));
        const bit = 1 << rng.pick(free);
        const v1 = rng.int(0, 15) & ~m & ~bit;
        const v2 = v1 | bit;
        const c1 = N.cubeText(v1, m, nv);
        const c2 = N.cubeText(v2, m, nv);
        const out = N.cubeText(v1, m | bit, nv);
        const [x, y] = rng.bool() ? [c1, c2] : [c2, c1];
        const mins = [];
        for (let z = 0; z < 16; z++) if (N.covers(v1, m | bit, z)) mins.push(z);
        return {
          type: 'text',
          q: 'In the Quine–McCluskey table the cubes ' + code(x) + ' and ' + code(y) + ' (variables A B C D) are combined. Which cube do they give? Write a dash for an eliminated variable.',
          answer: [out, out.replace(/−/g, '-'), out.replace(/−/g, '–'), out.replace(/−/g, 'x'), out.replace(/−/g, 'X')],
          hint: 'The two cubes have their dashes in the same places and differ in exactly one other bit. That bit becomes a dash.',
          solution: [
            'They differ only in the ' + 'ABCD'[3 - Math.log2(bit)] + ' position, so ' + 'ABCD'[3 - Math.log2(bit)] + ' is eliminated: **' + code(out) + '** = $' + N.termText(v1, m | bit, nv, true) + '$, covering m' + mins.join(', m') + '.',
          ],
        };
      }
      if (kind === 'count') {
        const f = randomFn(rng, nv, { test: (res) => !res.primes.some((p) => p.dcOnly) && res.primes.length >= 3 && res.primes.length <= 7 });
        const { ones, dcs, res } = f;
        const k = res.primes.length;
        const opts = [k, k + 1, k - 1, k + 2].filter((x) => x > 0);
        const choices = opts.slice(0, 4).map(String);
        return {
          type: 'mcq',
          q: 'How many prime implicants does ' + fnText(nv, ones, dcs) + ' have?',
          choices,
          answer: 0,
          hint: 'Combine cubes column by column (don’t-cares take part). The prime implicants are the cubes that never combine any further.',
          solution: [
            'Prime implicants: ' + res.primes.map((p) => p.label + ' = ' + code(N.cubeText(p.v, p.m, nv)) + ' = $' + N.termText(p.v, p.m, nv, true) + '$').join(', ') + '.',
            'So there are **' + k + '**' + (res.cost.terms < k ? '; the minimal cover needs only ' + res.cost.terms + ' of them.' : '.'),
          ],
        };
      }
      // essential
      const f = randomFn(rng, nv, {
        test: (res) => !res.primes.some((p) => p.dcOnly) && res.essential.length >= 1 && res.primes.length > res.essential.length && res.primes.length <= 6,
      });
      const { ones, dcs, res } = f;
      const P = res.primes;
      const T = (i) => '$' + N.termText(P[i].v, P[i].m, nv, true) + '$';
      const fmt = (idx) => idx.slice().sort((a, b) => a - b).map(T).join(', ');
      const ess = res.essential.slice();
      const non = P.map((p, i) => i).filter((i) => !ess.includes(i));
      const choices = [fmt(ess)];
      const add = (idx) => {
        if (!idx.length) return;
        const s = fmt(idx);
        if (!choices.includes(s)) choices.push(s);
      };
      add(ess.concat([rng.pick(non)]));
      if (ess.length > 1) add(ess.filter((i) => i !== rng.pick(ess)));
      add(P.map((p, i) => i));
      for (let t = 0; t < 20 && choices.length < 4; t++) add(rng.shuffle(P.map((p, i) => i)).slice(0, rng.int(1, P.length - 1)));
      return {
        type: 'mcq',
        q: fnText(nv, ones, dcs) + ' has the prime implicants ' + P.map((p, i) => T(i)).join(', ') + '. Which of them are **essential**?',
        choices,
        answer: 0,
        hint: 'Draw the prime-implicant chart (don’t-cares are not columns). A prime implicant is essential when it is the only one with a cross in some column.',
        solution: ess
          .map((i) => {
            const x = ones.find((mt) => P[i].cover.includes(mt) && P.filter((p) => p.cover.includes(mt)).length === 1);
            return T(i) + ' is the only prime implicant covering m' + x + '.';
          })
          .concat(['Every minterm covered by ' + non.map(T).join(', ') + ' is also covered by another prime implicant, so the essential ones are **' + fmt(ess) + '**.']),
      };
    },
  });
})();
