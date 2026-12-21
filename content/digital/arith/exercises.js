/* Practice generators for fast adders and multipliers, and for fixed-point and floating-point numbers. */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.arithKit;
  const sub = A.sub;
  const code = (s) => '`' + s + '`';
  const bin = A.bin;
  const minus = A.minus;
  /** 'An 8-bit', 'A 16-bit' … */
  const an = (n, cap) => ((/^(8|11|18)/.test(String(n)) ? 'an ' : 'a ').replace(/^a/, cap ? 'A' : 'a'));
  /** Accepted spellings of an exact decimal answer typed as text. */
  const decAnswers = (v) => {
    const s = String(v);
    const out = [minus(s), s];
    if (v > 0) out.push('+' + s);
    if (/^-?0\./.test(s)) out.push(s.replace('0.', '.'), minus(s.replace('0.', '.')));
    return Array.from(new Set(out));
  };
  /** Bit-string answers, also with a binary point after `point` integer bits. */
  const bitPointAnswers = (s, point) => {
    const out = A.bitAnswers(s);
    if (point != null && point > 0 && point < s.length) out.push(s.slice(0, point) + '.' + s.slice(point));
    if (point === 0) out.push('.' + s, '0.' + s);
    return Array.from(new Set(out));
  };

  /* ===================================================== carry lookahead */
  EL.exercise({
    id: 'cla-carry',
    subcategory: 'combinational',
    lesson: 'fast-adders',
    title: 'Generate, propagate and a lookahead carry',
    description: 'For two 4-bit numbers, find the generate or propagate bits, or one carry of a carry-lookahead adder.',
    difficulty: 2,
    generate(rng) {
      const a = rng.int(1, 15), b = rng.int(1, 15), c0 = rng.bool(0.25) ? 1 : 0;
      const g = a & b, p = a ^ b;
      const carry = [c0];
      for (let i = 0; i < 4; i++) carry.push(((g >> i) & 1) | (((p >> i) & 1) & carry[i]));
      const gs = bin(g, 4), ps = bin(p, 4);
      const intro = 'A 4-bit carry-lookahead adder adds a = ' + code(bin(a, 4)) + ' and b = ' + code(bin(b, 4)) + ' with carry-in c' + sub(0) + ' = ' + c0 + '. ';
      const kind = rng.pick(['g', 'p', 'c', 'c']);
      if (kind === 'g' || kind === 'p') {
        const ans = kind === 'g' ? gs : ps;
        return {
          type: 'text',
          q: intro + 'Write the ' + (kind === 'g' ? 'generate' : 'propagate') + ' bits ' + (kind === 'g' ? 'g₃g₂g₁g₀' : 'p₃p₂p₁p₀') + ' as a 4-bit string (bit 3 first).',
          answer: A.bitAnswers(ans).concat([ans.split('').join(' ')]),
          hint: kind === 'g' ? 'gᵢ = aᵢ · bᵢ: a 1 wherever both numbers have a 1.' : 'pᵢ = aᵢ ⊕ bᵢ: a 1 wherever exactly one of the numbers has a 1.',
          solution: [
            kind === 'g' ? 'Generate is the bitwise AND: ' + code(bin(a, 4)) + ' AND ' + code(bin(b, 4)) + ' = **' + gs + '**.' : 'Propagate is the bitwise XOR: ' + code(bin(a, 4)) + ' XOR ' + code(bin(b, 4)) + ' = **' + ps + '**.',
            kind === 'g' ? 'These columns produce a carry whatever arrives from the right.' : 'These columns pass an incoming carry on to the left.',
          ],
        };
      }
      const k = rng.int(2, 4);
      const terms = [];
      for (let j = k - 1; j >= -1; j--) {
        // term: p_{k-1} … p_{j+1} g_j  (j = −1 means … p_0 c_0)
        const ps2 = [];
        for (let i = k - 1; i > j; i--) ps2.push(i);
        const last = j >= 0 ? 'g' + sub(j) : 'c' + sub(0);
        const val = ps2.every((i) => (p >> i) & 1) && (j >= 0 ? (g >> j) & 1 : c0);
        terms.push({ txt: ps2.map((i) => 'p' + sub(i)).join('') + last, val: val ? 1 : 0 });
      }
      const on = terms.filter((t) => t.val);
      const lowA = a % 2 ** k, lowB = b % 2 ** k; // the bits below column k, for the calculator check
      return {
        type: 'numeric',
        q: intro + 'What is the carry c' + sub(k) + ' (0 or 1)?',
        answer: carry[k],
        tolerance: 0,
        calc: { expr: '(' + lowA + '+' + lowB + (c0 ? '+1' : '') + ')/2^' + k, label: 'Check: add the lowest ' + k + ' bits of a and b' + (c0 ? ' and the carry-in' : '') + ' in decimal (' + bin(lowA, k) + '₂ = ' + lowA + ', ' + bin(lowB, k) + '₂ = ' + lowB + '). A carry leaves them when the sum reaches 2' + A.sup(k) + ' = ' + 2 ** k, round: 'down' },
        hint: 'Find gᵢ = aᵢbᵢ and pᵢ = aᵢ ⊕ bᵢ for every bit, then check each product term of the lookahead equation.',
        solution: [
          'g = ' + code(gs) + ' and p = ' + code(ps) + ' (bit 3 first).',
          'c' + sub(k) + ' = ' + terms.map((t) => t.txt).join(' + '),
          on.length ? 'The term' + (on.length > 1 ? 's ' : ' ') + on.map((t) => t.txt).join(' and ') + (on.length > 1 ? ' are' : ' is') + ' 1, so c' + sub(k) + ' = **1**.' : 'Every product term is 0, so c' + sub(k) + ' = **0**.',
          'Check: ' + a + ' + ' + b + (c0 ? ' + 1' : '') + ' = ' + (a + b + c0) + ' = ' + bin(a + b + c0, 5) + '₂.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'adder-delay-compare',
    subcategory: 'combinational',
    lesson: 'fast-adders',
    title: 'Ripple-carry and lookahead delay',
    description: 'Estimate the worst-case carry delay of a ripple-carry adder or of an adder made of 4-bit lookahead blocks.',
    difficulty: 2,
    generate(rng) {
      const n = rng.pick([8, 12, 16, 20, 24, 32, 48, 64]);
      const tg = rng.pick([0.05, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25]); // ns per gate
      const kind = rng.pick(['ripple', 'block', 'ripple-ns', 'block-ns']);
      const blocks = n / 4;
      const blocksWord = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 8: 'eight', 12: 'twelve', 16: 'sixteen' }[blocks];
      const tRipple = 2 * n, tBlock = 3 + 2 * (blocks - 1);
      const ns = /ns$/.test(kind);
      const isR = /^ripple/.test(kind);
      const gates = isR ? tRipple : tBlock;
      const setup = isR
        ? an(n, true) + n + '-bit ripple-carry adder passes a carry through each full adder in 2 gate delays.'
        : an(n, true) + n + '-bit adder is built from ' + blocksWord + ' 4-bit carry-lookahead blocks; the carry ripples from block to block. The carry out of the first block is ready 3 gate delays after the inputs change, and every further block adds 2 gate delays.';
      const ask = ns ? ' One gate delay is ' + tg + ' ns. How long, in ns, does the carry need in the worst case to reach c' + sub(n) + '?' : ' How many gate delays does the carry need in the worst case to reach c' + sub(n) + '?';
      const val = ns ? Math.round(gates * tg * 1e6) / 1e6 : gates;
      return {
        type: 'numeric',
        q: setup + ask,
        answer: val,
        unit: ns ? 'ns' : undefined,
        tolerance: ns ? 0.01 : 0,
        calc: { expr: (isR ? EL.calc.expr`2*${n}` : EL.calc.expr`(3+2*(${blocks}-1))`) + (ns ? EL.calc.expr`*${tg}` : '') }, // ns stay ns
        hint: isR ? 'The carry may have to pass every full adder.' : 'Count 3 gate delays for the first block and 2 for each block after it.',
        solution: [
          isR ? 'Worst case: the carry crosses all ' + n + ' stages, 2 gate delays each: 2 × ' + n + ' = ' + tRipple + ' gate delays.' : n + ' bits make ' + blocks + ' blocks: 3 + 2 × (' + blocks + ' − 1) = ' + tBlock + ' gate delays.',
          ns ? gates + ' × ' + tg + ' ns = **' + EL.util.sig(val, 4) + ' ns**.' : 'Answer: **' + gates + '** gate delays.',
          isR ? 'With 4-bit lookahead blocks the same adder would need ' + tBlock + ' gate delays.' : 'A ripple-carry adder of the same width would need ' + tRipple + ' gate delays.',
        ],
      };
    },
  });

  /* ===================================================== multiplication */
  EL.exercise({
    id: 'binary-multiplication',
    subcategory: 'combinational',
    lesson: 'fast-adders',
    title: 'Binary multiplication with partial products',
    description: 'Multiply two small binary numbers by adding shifted copies of the multiplicand.',
    difficulty: 1,
    generate(rng) {
      const wa = rng.pick([3, 4, 4]), wb = rng.pick([3, 4]);
      let a = rng.int(2 ** (wa - 1), 2 ** wa - 1);
      let b = rng.int(2 ** (wb - 1) + 1, 2 ** wb - 1);
      const p = a * b;
      const ps = p.toString(2);
      const rows = [];
      for (let j = 0; j < wb; j++) rows.push('b' + sub(j) + ' = ' + ((b >> j) & 1) + ': ' + ((b >> j) & 1 ? code((a << j).toString(2)) + ' (' + a + ' × ' + 2 ** j + ' = ' + (a << j) + ')' : 'nothing added'));
      const w2 = wa + wb;
      const padded = ps.padStart(w2, '0');
      const answers = A.bitAnswers(ps).concat(A.bitAnswers(padded));
      return {
        type: 'text',
        q: 'Multiply ' + code(a.toString(2)) + '₂ by ' + code(b.toString(2)) + '₂. Give the product in binary.',
        answer: Array.from(new Set(answers)),
        calc: [{ expr: EL.calc.expr`${a}*${b}`, label: 'Check: multiply in decimal (' + a + ' × ' + b + ')' }, { base: 'dec', value: String(p), to: 'bin' }],
        hint: 'Write down the multiplicand, shifted left, for every 1 bit of the multiplier, and add these partial products.',
        solution: [
          'Multiplicand ' + a.toString(2) + '₂ = ' + a + ', multiplier ' + b.toString(2) + '₂ = ' + b + '.',
          'Partial products: ' + rows.join('; ') + '.',
          'Sum: ' + rows.filter((r, j) => (b >> j) & 1).length + ' partial products add up to ' + p + ' = **' + ps + '₂** (' + a + ' × ' + b + ' = ' + p + ').',
        ],
      };
    },
  });

  EL.exercise({
    id: 'multiplier-size',
    subcategory: 'combinational',
    lesson: 'fast-adders',
    title: 'Size of a multiplier',
    description: 'Count AND gates, partial products, product bits, full adders or clock cycles of array and shift-and-add multipliers.',
    difficulty: 1,
    generate(rng) {
      const n = rng.pick([4, 6, 8, 12, 16, 24, 32]);
      const m = rng.bool(0.5) ? n : rng.pick([4, 8, 16].filter((x) => x !== n));
      const kind = rng.pick(['and', 'pp', 'bits', 'fa', 'cycles']);
      if (kind === 'fa' || kind === 'cycles') {
        const isFa = kind === 'fa';
        return {
          type: 'numeric',
          q: isFa ? an(n, true) + n + ' × ' + n + '-bit array multiplier adds its partial products with rows of full adders, n − 1 rows of n adders. How many full adders does it use?' : 'A shift-and-add multiplier handles one multiplier bit per clock cycle. How many cycles does it need (after loading) to multiply two ' + n + '-bit numbers?',
          answer: isFa ? n * (n - 1) : n,
          tolerance: 0,
          calc: isFa ? EL.calc.expr`(${n}-1)*${n}` : undefined,
          hint: isFa ? 'Multiply the number of adder rows by the adders per row.' : 'Count the bits of the multiplier.',
          solution: isFa ? ['(n − 1) rows × n adders = ' + (n - 1) + ' × ' + n + ' = **' + n * (n - 1) + '** full adders.', 'Together with ' + n * n + ' AND gates for the partial-product bits.'] : ['One cycle per multiplier bit: **' + n + '** cycles.', 'An array multiplier would produce the product in one (longer) settling time instead.'],
        };
      }
      const q = {
        and: 'How many 2-input AND gates does an array multiplier need to form all partial-product bits of ' + an(n) + n + '-bit × ' + m + '-bit product?',
        pp: 'How many partial products are added when ' + an(n) + n + '-bit multiplicand is multiplied by ' + an(m) + m + '-bit multiplier?',
        bits: 'How many bits does the product of ' + an(n) + n + '-bit and ' + an(m) + m + '-bit unsigned number need, so that it can never overflow?',
      }[kind];
      const ans = { and: n * m, pp: m, bits: n + m }[kind];
      const sol = {
        and: ['Every multiplicand bit is ANDed with every multiplier bit: ' + n + ' × ' + m + ' = **' + n * m + '** AND gates.'],
        pp: ['One partial product per multiplier bit: **' + m + '**.', 'Each is either zero or the multiplicand shifted to that bit’s position.'],
        bits: ['The largest product is (2^' + n + ' − 1)(2^' + m + ' − 1) < 2^' + (n + m) + ', so **' + (n + m) + '** bits are enough.'],
      }[kind];
      const calc = { and: EL.calc.expr`${n}*${m}`, pp: undefined, bits: EL.calc.expr`${n}+${m}` }[kind];
      const hint = kind === 'bits' ? 'An n-bit number is less than 2ⁿ. What is the product of two such limits?' : 'Think of binary long multiplication: one row per multiplier bit, one AND gate per bit of each row.';
      return { type: 'numeric', q, answer: ans, tolerance: 0, calc, hint, solution: sol };
    },
  });

  /* ===================================================== fixed point */
  const qn = (m, n, s) => (s ? 'Q' : 'UQ') + m + '.' + n;
  EL.exercise({
    id: 'q-format-range',
    subcategory: 'numbers',
    lesson: 'fixed-floating-point',
    title: 'Range and resolution of a Q format',
    description: 'Find the resolution, the largest or smallest value of a Qm.n fixed-point format, or the fraction bits a resolution needs.',
    difficulty: 1,
    generate(rng) {
      const signed = rng.bool(0.7);
      const n = rng.int(2, 10);
      const m = rng.int(signed ? 1 : 1, Math.min(10, 16 - n));
      const res = 2 ** -n;
      const max = (signed ? 2 ** (m - 1) : 2 ** m) - res;
      const min = signed ? -(2 ** (m - 1)) : 0;
      const kind = rng.pick(signed ? ['res', 'max', 'min', 'bits'] : ['res', 'max', 'bits']);
      const F = qn(m, n, signed) + ' (' + (signed ? 'signed, two’s complement, ' : 'unsigned, ') + (m + n) + ' bits: ' + m + (m === 1 ? ' integer bit' : ' integer bits') + (signed ? (m === 1 ? ', the sign bit' : ' including the sign bit') : '') + ', ' + n + ' fraction bits)';
      if (kind === 'res') {
        return {
          type: 'numeric',
          q: 'What is the resolution (the step between neighboring values) of ' + F + '?',
          answer: res,
          tolerance: 0.005,
          calc: '2^(-' + n + ')',
          hint: 'The resolution is the weight of the last fraction bit.',
          solution: ['Resolution = 2⁻ⁿ with n = ' + n + ' fraction bits.', '2' + A.sup(-n) + ' = **' + res + '**.'],
        };
      }
      if (kind === 'bits') {
        const target = rng.pick([0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005, 0.0001]);
        const nb = Math.ceil(-Math.log2(target) - 1e-12);
        return {
          type: 'numeric',
          q: 'A sensor value must be stored in fixed point with a resolution of ' + target + ' or better. How many fraction bits are needed at least?',
          answer: nb,
          tolerance: 0,
          calc: { expr: 'log(1/' + target + ')/log(2)', label: 'n ≥ log₂(1 / resolution), rounded up', round: 'up' },
          hint: 'Find the smallest n with 2⁻ⁿ ≤ the required resolution.',
          solution: ['2' + A.sup(-(nb - 1)) + ' = ' + 2 ** -(nb - 1) + ' is still larger than ' + target + ', but 2' + A.sup(-nb) + ' = ' + 2 ** -nb + ' is not.', 'So **' + nb + '** fraction bits are needed.'],
        };
      }
      if (kind === 'min') {
        return {
          type: 'numeric',
          q: 'What is the most negative value of ' + F + '?',
          answer: min,
          tolerance: 0,
          calc: '-2^' + (m - 1),
          hint: 'Only the sign bit is set: it weighs −2^(m−1).',
          solution: ['The pattern 1000…0 has only the sign bit set, weight −2' + A.sup(m - 1) + '.', 'Minimum = **' + minus(min) + '**.'],
        };
      }
      return {
        type: 'text',
        q: 'What is the largest value of ' + F + '? Give the exact decimal value.',
        answer: decAnswers(max),
        calc: '2^' + (signed ? m - 1 : m) + '-2^(-' + n + ')',
        hint: signed ? 'All bits 1 except the sign bit: 2^(m−1) − 2⁻ⁿ.' : 'All bits 1: 2^m − 2⁻ⁿ.',
        solution: [
          (signed ? 'Largest = 2' + A.sup(m - 1) : 'Largest = 2' + A.sup(m)) + ' − 2' + A.sup(-n) + ' = ' + (signed ? 2 ** (m - 1) : 2 ** m) + ' − ' + res + '.',
          '= **' + max + '** (the pattern ' + code((signed ? '0' : '') + '1'.repeat(m + n - (signed ? 1 : 0))) + ').',
        ],
      };
    },
  });

  EL.exercise({
    id: 'decimal-to-fixed',
    subcategory: 'numbers',
    lesson: 'fixed-floating-point',
    title: 'Decimal to fixed-point bits',
    description: 'Store a decimal value in an 8-bit fixed-point format with round-to-nearest and give the bits.',
    difficulty: 2,
    generate(rng) {
      const fmt = rng.pick([[4, 4, true], [2, 6, true], [3, 5, true], [1, 7, true], [0, 8, false], [4, 4, false], [5, 3, true]]);
      const [m, n, signed] = fmt;
      let x, r;
      for (let tries = 0; tries < 50; tries++) {
        const lo = signed ? -(2 ** (m - 1)) : 0, hi = (signed ? 2 ** (m - 1) : 2 ** m) - 2 ** -n;
        x = Math.round((lo + rng.next() * (hi - lo)) * 1000) / 1000;
        r = A.fixed(x, m, n, signed, 'nearest', 'wrap');
        // avoid exact halves (ambiguous rounding), zero and overflow
        const frac = Math.abs(x * 2 ** n - Math.round(x * 2 ** n));
        if (!r.overflow && Math.abs(frac - 0.5) > 1e-9 && x !== 0) break;
      }
      const w = m + n;
      const bits = bin(r.u, w);
      const scaled = Math.round(x * 2 ** n * 1e6) / 1e6;
      return {
        type: 'text',
        q: 'Store ' + minus(x) + ' in ' + qn(m, n, signed) + ' (' + w + ' bits, ' + n + ' fraction bits' + (signed ? ', two’s complement' : '') + ') with round-to-nearest. Give the ' + w + ' stored bits.',
        answer: bitPointAnswers(bits, m),
        calc: [{ expr: EL.calc.expr`${x}*2^${n}`, label: '× 2' + A.sup(n) + ', then round to the nearest whole number: q = ' + minus(r.q) }]
          .concat(r.q < 0 ? [{ expr: '2^' + w + '-' + -r.q, label: 'Negative: 2' + A.sup(w) + ' − ' + -r.q + ' is the pattern read as unsigned' }] : [])
          .concat([{ base: 'dec', value: String(r.u), to: 'bin' }]),
        hint: 'Multiply by 2ⁿ, round to an integer, then write that integer in ' + w + '-bit ' + (signed ? 'two’s complement' : 'binary') + '.',
        solution: [
          minus(x) + ' × 2' + A.sup(n) + ' = ' + minus(scaled) + ', which rounds to q = ' + minus(r.q) + '.',
          r.q < 0 ? 'Negative: in ' + w + '-bit two’s complement, ' + minus(r.q) + ' is 2' + A.sup(w) + ' − ' + -r.q + ' = ' + r.u + '.' : 'q = ' + r.q + ' in binary.',
          'Bits: **' + A.nib(bits) + '** (read as ' + (m > 0 ? bits.slice(0, m) + '.' + bits.slice(m) : '.' + bits) + '₂ = ' + minus(r.value) + ', an error of ' + A.num(r.value - x, 3) + ').',
        ],
      };
    },
  });

  /* ===================================================== floating point */
  /** A value with a short significand that both formats hold exactly. */
  function niceValue(rng, F) {
    const fbits = rng.pick([1, 2, 3, 3, 4]);
    const frac = rng.int(1, 2 ** fbits - 1) / 2 ** fbits; // 0.f with up to fbits bits
    const e = F.id === 'half' ? rng.int(-5, 9) : rng.int(-8, 12);
    const s = rng.bool(0.35) ? -1 : 1;
    return s * (1 + (rng.bool(0.15) ? 0 : frac)) * 2 ** e;
  }

  EL.exercise({
    id: 'ieee-encode',
    subcategory: 'numbers',
    lesson: 'fixed-floating-point',
    title: 'Encode a number in IEEE 754',
    description: 'Write a decimal number as an IEEE 754 single- or half-precision bit pattern in hex, or give its exponent field.',
    difficulty: 2,
    generate(rng) {
      const F = rng.bool(0.65) ? A.FMT.single : A.FMT.half;
      const x = niceValue(rng, F);
      const u = A.encode(x, F);
      const d = A.decode(u, F);
      const hex = A.hex(u, F.bits);
      const fbits = A.bin(d.f, F.fb);
      const sigBin = '1.' + (fbits.replace(/0+$/, '') || '0');
      const steps = [
        A.num(Math.abs(x), 10) + ' = ' + sigBin + '₂ × 2' + A.sup(d.e) + ', so s = ' + d.s + ', e = ' + minus(d.e) + '.',
        'E = e + ' + F.bias + ' = ' + d.E + ' = ' + bin(d.E, F.eb) + '₂ (' + F.eb + ' bits); f = ' + (fbits.replace(/0+$/, '') || '0') + ' followed by zeros (' + F.fb + ' bits).',
      ];
      const name = F.id === 'half' ? 'half precision (16 bits: 1 sign, 5 exponent, 10 fraction bits, bias 15)' : 'single precision (32 bits: 1 sign, 8 exponent, 23 fraction bits, bias 127)';
      if (rng.bool(0.3)) {
        return {
          type: 'numeric',
          q: 'What is the stored exponent field E (as a decimal number) when ' + minus(A.num(x, 10)) + ' is written in IEEE 754 ' + name + '?',
          answer: d.E,
          tolerance: 0,
          calc: EL.calc.expr`${d.e}+${F.bias}`,
          hint: 'Normalize to 1.f × 2ᵉ, then add the bias to e.',
          solution: steps.slice(0, 1).concat(['E = ' + minus(d.e) + ' + ' + F.bias + ' = **' + d.E + '**.']),
        };
      }
      return {
        type: 'text',
        q: 'Write ' + minus(A.num(x, 10)) + ' in IEEE 754 ' + name + '. Give the bit pattern in hex.',
        answer: A.hexAnswers(hex),
        calc: { base: 'bin', value: bin(u, F.bits), to: 'hex', label: 'Check: enter the ' + F.bits + ' bits (sign, exponent, fraction) after 0B and read HEX under the result' },
        hint: 'Normalize to 1.f × 2ᵉ, store e + bias in the exponent field, drop the leading 1, then group the bits in fours.',
        solution: steps.concat([
          'Bits: ' + d.s + ' ' + bin(d.E, F.eb) + ' ' + fbits + ' → grouped in fours ' + A.nib(bin(u, F.bits)) + ' = hex **' + hex + '**.',
        ]),
      };
    },
  });

  EL.exercise({
    id: 'ieee-decode',
    subcategory: 'numbers',
    lesson: 'fixed-floating-point',
    title: 'Decode an IEEE 754 bit pattern',
    description: 'Find the decimal value of a single- or half-precision bit pattern given in hex.',
    difficulty: 2,
    generate(rng) {
      const F = rng.bool(0.65) ? A.FMT.single : A.FMT.half;
      const x = niceValue(rng, F);
      const u = A.encode(x, F);
      const d = A.decode(u, F);
      const hex = A.hex(u, F.bits);
      const fbits = A.bin(d.f, F.fb);
      return {
        type: 'numeric',
        q: 'The ' + (F.id === 'half' ? 'half-precision (16-bit)' : 'single-precision (32-bit)') + ' IEEE 754 pattern ' + code(hex) + ' (hex) holds which decimal number?',
        answer: d.value,
        tolerance: 0.005,
        calc: [
          { base: 'hex', value: hex, to: 'bin', label: 'Enter the pattern after 0x and read BIN under the result' + (u < 2 ** (F.bits - 1) ? ' (it drops leading zeros: write 0s in front to make ' + F.bits + ' bits)' : '') },
          { expr: (d.s ? '-' : '') + EL.calc.n(d.sig / 2 ** F.fb) + '*2^(' + d.E + '-' + F.bias + ')', label: 'Sign, significand × 2^(E − ' + F.bias + ')' },
        ],
        hint: 'Write the hex digits as bits, split them into sign, exponent and fraction, subtract the bias from the exponent and put the hidden 1 in front of the fraction.',
        solution: [
          'Bits: ' + A.nib(bin(u, F.bits)) + ' → s = ' + d.s + ', E = ' + bin(d.E, F.eb) + '₂ = ' + d.E + ', f = ' + fbits + '.',
          'e = ' + d.E + ' − ' + F.bias + ' = ' + minus(d.e) + '; significand 1.' + (fbits.replace(/0+$/, '') || '0') + '₂ = ' + d.sig / 2 ** F.fb + '.',
          'Value = ' + (d.s ? '−' : '+') + d.sig / 2 ** F.fb + ' × 2' + A.sup(d.e) + ' = **' + minus(String(d.value)) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'float-ulp',
    subcategory: 'numbers',
    lesson: 'fixed-floating-point',
    title: 'Spacing of floats (ULP)',
    description: 'Find the gap between a floating-point number and the next larger one.',
    difficulty: 2,
    generate(rng) {
      const F = rng.bool(0.6) ? A.FMT.single : A.FMT.half;
      const e = F.id === 'half' ? rng.int(-6, 14) : rng.int(-10, 30);
      const lead = rng.pick([1, 1.25, 1.5, 1.75, 1.1, 1.3, 1.9]);
      let x = Math.round(lead * 2 ** e * 1000) / 1000;
      if (x === 0) x = 2 ** e;
      if (x >= 1000) x = Math.round(x); // large values are whole numbers, shown in full: a rounded 2²⁹ would read as less than 2²⁹
      const show = (v) => (v >= 1000 && Number.isInteger(v) ? v.toLocaleString('en-US') : A.num(v, 8));
      const ex = Math.floor(Math.log2(x));
      const ulp = 2 ** (ex - F.fb);
      const name = F.id === 'half' ? 'half precision (10 fraction bits)' : 'single precision (23 fraction bits)';
      return {
        type: 'numeric',
        q: 'In IEEE 754 ' + name + ', what is the gap (one ULP) between the float nearest to ' + show(x) + ' and the next larger float?',
        answer: ulp,
        tolerance: 0.005,
        calc: '2^(' + ex + '-' + F.fb + ')',
        hint: 'Find the largest power of two that is not above the number: 2ᵉ ≤ x < 2ᵉ⁺¹. The gap is 2^(e − fraction bits).',
        solution: [
          '2' + A.sup(ex) + ' = ' + show(2 ** ex) + ' ≤ ' + show(x) + ' < 2' + A.sup(ex + 1) + ', so e = ' + minus(ex) + '.',
          'ULP = 2' + A.sup(ex) + ' × 2' + A.sup(-F.fb) + ' = 2' + A.sup(ex - F.fb) + ' ≈ **' + A.num(ulp, 4) + '**.',
        ],
      };
    },
  });
})();
