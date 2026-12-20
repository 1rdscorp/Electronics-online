/* Practice generators for Digital → Number systems, Logic gates & Boolean algebra, Implementation technology. */
(function () {
  'use strict';
  const EL = window.EL;
  const DL = EL.dlogic;

  const nib = (n, bits) => DL.bin(n, bits);
  const code = (s) => '`' + s + '`';
  const HEXD = '0123456789ABCDEF';
  const sn = (v) => (v < 0 ? '−' + -v : String(v)); // proper minus sign

  /* ------------------------------------------------------------------ numbers */

  EL.exercise({
    id: 'binary-to-decimal',
    subcategory: 'numbers',
    lesson: 'binary-numbers',
    title: 'Binary to decimal',
    description: 'Add up the place values of the 1 bits of an 8-bit number.',
    difficulty: 1,
    generate(rng) {
      const n = rng.int(9, 255);
      const parts = [];
      for (let i = 7; i >= 0; i--) if (n & (1 << i)) parts.push(1 << i);
      return {
        type: 'numeric',
        q: 'Convert the unsigned binary number ' + code(nib(n, 8)) + '₂ to decimal.',
        answer: n,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        calc: { base: 'bin', value: nib(n, 8), to: 'dec' },
        hint: 'Write the place values 128, 64, 32, 16, 8, 4, 2, 1 above the bits and add those that sit over a 1.',
        solution: [
          'Place values of the 1 bits: ' + parts.join(', ') + '.',
          'Sum: ' + parts.join(' + ') + ' = **' + n + '**',
        ],
      };
    },
  });

  EL.exercise({
    id: 'decimal-to-binary',
    subcategory: 'numbers',
    lesson: 'binary-numbers',
    title: 'Decimal to binary (repeated division)',
    description: 'Divide by 2 repeatedly and read the remainders from the last to the first.',
    difficulty: 1,
    generate(rng) {
      const n = rng.int(11, 250);
      const ladder = [];
      let x = n;
      while (x > 0) {
        ladder.push(x + ' ÷ 2 = ' + Math.floor(x / 2) + ' remainder **' + (x % 2) + '**');
        x = Math.floor(x / 2);
      }
      return {
        type: 'text',
        q: 'Write the decimal number **' + n + '** in binary (spaces between groups of four bits are allowed).',
        answer: DL.binAnswers(n, 8),
        placeholder: 'e.g. 1011 0010',
        calc: { base: 'dec', value: String(n), to: 'bin' },
        hint: 'Keep dividing by 2. Each remainder is one bit, starting with the least significant bit.',
        solution: ladder.concat(['Read the remainders from the bottom up: **' + nib(n, Math.ceil(n.toString(2).length / 4) * 4) + '**₂']),
      };
    },
  });

  EL.exercise({
    id: 'hex-binary-convert',
    subcategory: 'numbers',
    lesson: 'binary-numbers',
    title: 'Hexadecimal ↔ binary',
    description: 'Each hex digit is exactly four bits — convert one digit (nibble) at a time.',
    difficulty: 1,
    generate(rng) {
      const digits = rng.pick([2, 2, 3, 4]);
      const n = rng.int(16 ** (digits - 1), 16 ** digits - 1);
      const hx = n.toString(16).toUpperCase();
      const map = hx.split('').map((d) => d + ' → ' + parseInt(d, 16).toString(2).padStart(4, '0'));
      if (rng.bool()) {
        return {
          type: 'text',
          q: 'Convert ' + code('0x' + hx) + ' to binary.',
          answer: DL.binAnswers(n, digits * 4),
          placeholder: 'e.g. 1011 0010',
          calc: { base: 'hex', value: hx, to: 'bin' },
          hint: 'Replace every hex digit by its 4-bit pattern (8 4 2 1).',
          solution: ['One nibble per hex digit: ' + map.join(', ') + '.', 'Result: **' + nib(n, digits * 4) + '**₂'],
        };
      }
      return {
        type: 'text',
        q: 'Convert ' + code(nib(n, digits * 4)) + '₂ to hexadecimal.',
        answer: DL.hexAnswers(n, digits),
        placeholder: 'e.g. 3F',
        calc: { base: 'bin', value: nib(n, digits * 4), to: 'hex' },
        hint: 'Split the bits into groups of four from the right and convert each group to one hex digit.',
        solution: ['Groups of four bits: ' + map.map((s) => s.split(' → ').reverse().join(' → ')).join(', ') + '.', 'Result: **0x' + hx + '**'],
      };
    },
  });

  EL.exercise({
    id: 'hex-decimal-convert',
    subcategory: 'numbers',
    lesson: 'binary-numbers',
    title: 'Hexadecimal ↔ decimal',
    description: 'Use powers of 16, or divide by 16 repeatedly.',
    difficulty: 2,
    generate(rng) {
      if (rng.bool()) {
        const digits = rng.pick([2, 3]);
        const n = rng.int(16 ** (digits - 1), 16 ** digits - 1);
        const hx = n.toString(16).toUpperCase();
        const terms = hx.split('').map((d, k) => {
          const p = hx.length - 1 - k;
          return parseInt(d, 16) + ' × ' + 16 ** p;
        });
        return {
          type: 'numeric',
          q: 'What is ' + code('0x' + hx) + ' in decimal?',
          answer: n,
          tolerance: 1e-6,
          placeholder: 'a whole number',
          calc: { base: 'hex', value: hx, to: 'dec' },
          hint: 'The place values of hex digits are 1, 16, 256, 4096 … (A = 10 … F = 15).',
          solution: [
            'Digit values: ' + hx.split('').map((d) => d + ' = ' + parseInt(d, 16)).join(', ') + '.',
            terms.join(' + ') + ' = **' + n + '**',
          ],
        };
      }
      const n = rng.int(40, 4000);
      const ladder = [];
      let x = n;
      while (x > 0) {
        ladder.push(x + ' ÷ 16 = ' + Math.floor(x / 16) + ' remainder ' + (x % 16) + ' → **' + HEXD[x % 16] + '**');
        x = Math.floor(x / 16);
      }
      return {
        type: 'text',
        q: 'Write the decimal number **' + n + '** in hexadecimal.',
        answer: DL.hexAnswers(n),
        placeholder: 'e.g. 3F',
        calc: { base: 'dec', value: String(n), to: 'hex' },
        hint: 'Divide by 16 repeatedly; each remainder (0–15) is one hex digit, least significant first.',
        solution: ladder.concat(['Read the digits from the bottom up: **0x' + n.toString(16).toUpperCase() + '**']),
      };
    },
  });

  EL.exercise({
    id: 'twos-complement-value',
    subcategory: 'numbers',
    lesson: 'signed-numbers',
    title: 'Value of a two’s complement number',
    description: 'Read an 8-bit pattern as a signed (two’s complement) number.',
    difficulty: 2,
    generate(rng) {
      const neg = rng.bool(0.75);
      const u = neg ? rng.int(128, 255) : rng.int(1, 127);
      const v = DL.signed(u, 8);
      const rest = u & 127;
      const sol = neg
        ? [
            'The MSB is 1, so the number is negative. Its place value is −128.',
            'The other seven bits are worth ' + rest + ', so the value is −128 + ' + rest + ' = **' + sn(v) + '**.',
            v === -128
              ? 'This is the most negative 8-bit value. Negating it (invert and add 1) gives ' + nib(128, 8) + ' again: +128 does not fit in 8 bits.'
              : 'Check by negating: invert and add 1 → ' + nib(DL.unsigned(-v, 8), 8) + '₂ = ' + -v + '.',
          ]
        : ['The MSB is 0, so the number is positive and reads exactly like an unsigned number: **' + v + '**.'];
      return {
        type: 'numeric',
        q: 'The 8-bit pattern ' + code(nib(u, 8)) + ' holds a signed number in two’s complement. What is its decimal value?',
        answer: v,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        calc: neg
          ? [{ base: 'bin', value: nib(u, 8), to: 'dec', label: 'Read the pattern as unsigned' }, { expr: 'Ans-256', label: 'The MSB is 1, so subtract 2⁸ = 256' }]
          : { base: 'bin', value: nib(u, 8), to: 'dec' },
        hint: 'In two’s complement the MSB has the place value −128 (for 8 bits); all other bits are positive.',
        solution: sol,
      };
    },
  });

  EL.exercise({
    id: 'twos-complement-negate',
    subcategory: 'numbers',
    lesson: 'signed-numbers',
    title: 'Write a negative number in two’s complement',
    description: 'Write the magnitude in binary, invert every bit, add 1.',
    difficulty: 2,
    generate(rng) {
      const x = rng.int(3, 127);
      const u = DL.unsigned(-x, 8);
      const inv = ~x & 255;
      return {
        type: 'text',
        q: 'Write **−' + x + '** as an 8-bit two’s complement number.',
        answer: DL.binAnswers(u, 8),
        placeholder: '8 bits',
        calc: [{ expr: EL.calc.expr`256-${x}`, label: '2⁸ − ' + x + ': the pattern read as unsigned' }, { base: 'dec', value: String(u), to: 'bin' }],
        hint: 'Start from +' + x + ' in 8 bits, flip every bit, then add 1.',
        solution: [
          '+' + x + ' = ' + nib(x, 8),
          'Invert every bit: ' + nib(inv, 8),
          'Add 1: **' + nib(u, 8) + '**',
          'Check: −128 + ' + (u & 127) + ' = −' + x + '.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'binary-add-overflow',
    subcategory: 'numbers',
    lesson: 'signed-numbers',
    title: 'Signed addition and overflow',
    description: 'Add two two’s complement numbers and decide whether the result overflowed.',
    difficulty: 3,
    generate(rng) {
      const bits = rng.pick([4, 8, 8]);
      const max = 2 ** (bits - 1) - 1;
      const min = -(2 ** (bits - 1));
      let a;
      let b;
      if (rng.bool(0.5)) {
        // force an overflow: same signs, large magnitudes
        const pos = rng.bool();
        a = pos ? rng.int(Math.ceil(max / 2), max) : rng.int(min, Math.floor(min / 2));
        const lo = pos ? max - a + 1 : min;
        const hi = pos ? max : min - a - 1;
        b = rng.int(Math.min(lo, hi), Math.max(lo, hi));
      } else {
        a = rng.int(min, max);
        const lo = Math.max(min, min - a);
        const hi = Math.min(max, max - a);
        b = rng.int(lo, hi);
      }
      const ua = DL.unsigned(a, bits);
      const ub = DL.unsigned(b, bits);
      const s = (ua + ub) % 2 ** bits;
      const cout = ua + ub >= 2 ** bits ? 1 : 0;
      const V = a + b > max || a + b < min;
      const flip1 = s ^ (1 << (bits - 1));
      const flip2 = s ^ (1 << rng.int(0, bits - 2));
      const label = (bitsVal, ov) => code(nib(bitsVal, bits)) + (ov ? ' — overflow' : ' — no overflow');
      const choices = [label(s, V), label(s, !V), label(flip1, V), label(flip2, !V)];
      return {
        type: 'mcq',
        q: 'Add the ' + bits + '-bit two’s complement numbers ' + code(nib(ua, bits)) + ' (' + sn(a) + ') and ' + code(nib(ub, bits)) + ' (' + sn(b) + '). What are the ' + bits + ' result bits, and does signed overflow occur?',
        choices,
        answer: 0,
        hint: 'Add column by column and keep only ' + bits + ' bits. Overflow happens when two numbers of the same sign give a result of the other sign.',
        solution: [
          'Binary sum: ' + nib(ua, bits) + ' + ' + nib(ub, bits) + ' = ' + (cout ? '1 ' : '') + nib(s, bits) + (cout ? ' (the carry out of the MSB is dropped)' : '') + '.',
          'The true sum is ' + sn(a) + ' + ' + (b < 0 ? '(' + sn(b) + ')' : b) + ' = ' + sn(a + b) + '; ' + bits + ' bits hold ' + sn(min) + ' … ' + max + '.',
          V
            ? 'Both operands have the same sign but the result bits read as ' + sn(DL.signed(s, bits)) + ' — the sign is wrong: **overflow**.'
            : 'The result ' + sn(DL.signed(s, bits)) + ' is in range: **no overflow**' + (cout ? ' (a carry out of the MSB alone is not an overflow for signed numbers).' : '.'),
        ],
      };
    },
  });

  /* ------------------------------------------------------------------ gates */

  EL.exercise({
    id: 'logic-gate-output',
    subcategory: 'logic',
    lesson: 'logic-gates',
    title: 'Output of a logic gate',
    description: 'Apply the rule of AND, OR, NOT, NAND, NOR, XOR or XNOR to given inputs.',
    difficulty: 1,
    generate(rng) {
      const type = rng.pick(['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR', 'NOT', 'NAND', 'NOR']);
      const n = type === 'NOT' ? 1 : rng.pick([2, 2, 3, 4]);
      const ins = [];
      for (let i = 0; i < n; i++) ins.push(rng.int(0, 1));
      const y = DL.gateEval(type, ins);
      const list = ins.map((v, i) => DL.NAMES[i] + ' = ' + v).join(', ');
      const what = type === 'NOT' ? 'An inverter (NOT gate)' : 'A ' + n + '-input ' + type + ' gate';
      const ones = ins.filter((v) => v).length;
      return {
        type: 'mcq',
        q: what + ' has the input' + (n > 1 ? 's ' : ' ') + list + '. What is its output Y?',
        choices: ['Y = 0', 'Y = 1'],
        fixedOrder: true,
        answer: y,
        solution: [
          'Rule: ' + DL.gateRule[type] + (type === 'XOR' || type === 'XNOR' ? ' Here ' + ones + ' input' + (ones === 1 ? ' is' : 's are') + ' 1.' : ''),
          'Expression: $Y = ' + DL.gateTex(type, n) + '$ → **Y = ' + y + '**',
        ],
      };
    },
  });

  // Expression templates: tex, function, and the parts shown in the solution.
  const EXPRS = [
    { tex: '\\overline{A}\\,B + A\\,\\overline{C}', f: (a, b, c) => (!a && b) || (a && !c), parts: [['\\overline{A}\\,B', (a, b) => !a && b], ['A\\,\\overline{C}', (a, b, c) => a && !c]], join: '+' },
    { tex: '(A + B)\\cdot\\overline{C}', f: (a, b, c) => (a || b) && !c, parts: [['A + B', (a, b) => a || b], ['\\overline{C}', (a, b, c) => !c]], join: '·' },
    { tex: '\\overline{A\\,B} + C', f: (a, b, c) => !(a && b) || c, parts: [['\\overline{A\\,B}', (a, b) => !(a && b)], ['C', (a, b, c) => c]], join: '+' },
    { tex: 'A \\oplus B \\oplus C', f: (a, b, c) => a ^ b ^ c, parts: [['A \\oplus B', (a, b) => a ^ b], ['C', (a, b, c) => c]], join: '⊕' },
    { tex: '\\overline{A + \\overline{B}\\,C}', f: (a, b, c) => !(a || (!b && c)), parts: [['A', (a) => a], ['\\overline{B}\\,C', (a, b, c) => !b && c]], join: '+', not: true },
    { tex: '(A + \\overline{B})(\\overline{A} + C)', f: (a, b, c) => (a || !b) && (!a || c), parts: [['A + \\overline{B}', (a, b) => a || !b], ['\\overline{A} + C', (a, b, c) => !a || c]], join: '·' },
    { tex: 'A\\,B + \\overline{B}\\,C + \\overline{A}\\,\\overline{C}', f: (a, b, c) => (a && b) || (!b && c) || (!a && !c), parts: [['A\\,B', (a, b) => a && b], ['\\overline{B}\\,C', (a, b, c) => !b && c], ['\\overline{A}\\,\\overline{C}', (a, b, c) => !a && !c]], join: '+' },
    { tex: '\\overline{\\overline{A} + B}\\cdot C', f: (a, b, c) => !(!a || b) && c, parts: [['\\overline{\\overline{A} + B}', (a, b) => !(!a || b)], ['C', (a, b, c) => c]], join: '·' },
    { tex: 'A\\,\\overline{D} + B\\,C\\,D', vars: 4, f: (a, b, c, d) => (a && !d) || (b && c && d), parts: [['A\\,\\overline{D}', (a, b, c, d) => a && !d], ['B\\,C\\,D', (a, b, c, d) => b && c && d]], join: '+' },
    { tex: '(A \\oplus B) + \\overline{C}\\,D', vars: 4, f: (a, b, c, d) => (a ^ b) || (!c && d), parts: [['A \\oplus B', (a, b) => a ^ b], ['\\overline{C}\\,D', (a, b, c, d) => !c && d]], join: '+' },
  ];

  EL.exercise({
    id: 'boolean-evaluate',
    subcategory: 'logic',
    lesson: 'boolean-algebra',
    title: 'Evaluate a Boolean expression',
    description: 'Substitute 0s and 1s into an expression and work it out term by term.',
    difficulty: 1,
    generate(rng) {
      const e = rng.pick(EXPRS);
      const nv = e.vars || 3;
      const v = [];
      for (let i = 0; i < nv; i++) v.push(rng.int(0, 1));
      const y = e.f(...v) ? 1 : 0;
      const pv = e.parts.map(([tex, fn]) => [tex, fn(...v) ? 1 : 0]);
      let inner;
      if (e.join === '+') inner = pv.some((p) => p[1]) ? 1 : 0;
      else if (e.join === '·') inner = pv.every((p) => p[1]) ? 1 : 0;
      else inner = pv.reduce((s, p) => s ^ p[1], 0);
      const assign = v.map((x, i) => DL.NAMES[i] + ' = ' + x).join(', ');
      const sol = [
        'Substitute ' + assign + '.',
        pv.map((p) => '$' + p[0] + '$ = ' + p[1]).join(', ') + '.',
      ];
      if (e.not) sol.push('Inside the bar: ' + pv.map((p) => p[1]).join(' + ') + ' = ' + inner + '; the bar inverts it → **Y = ' + y + '**');
      else sol.push('Combine: ' + pv.map((p) => p[1]).join(' ' + e.join + ' ') + ' = **' + y + '**');
      return {
        type: 'mcq',
        q: 'Evaluate $Y = ' + e.tex + '$ for ' + assign + '.',
        choices: ['Y = 0', 'Y = 1'],
        fixedOrder: true,
        answer: y,
        hint: 'Work out each product (AND) term or group in parentheses first, then combine. A bar inverts everything under it.',
        solution: sol,
      };
    },
  });

  // Random product term over nv variables with `free` don't-care positions.
  function randomCube(rng, nv, free) {
    const pos = rng.shuffle([...Array(nv).keys()]).slice(0, free);
    let m = 0;
    pos.forEach((p) => { m |= 1 << p; });
    const v = rng.int(0, (1 << nv) - 1) & ~m;
    return { v, m };
  }
  const listOf = (arr) => arr.slice().sort((x, y) => x - y).join(', ');
  const bitrev = (x, nv) => {
    let r = 0;
    for (let i = 0; i < nv; i++) if (x & (1 << i)) r |= 1 << (nv - 1 - i);
    return r;
  };

  EL.exercise({
    id: 'minterm-list',
    subcategory: 'logic',
    lesson: 'boolean-algebra',
    title: 'Which minterms does an expression contain?',
    description: 'Expand a sum of products into its canonical list of minterms Σm(…).',
    difficulty: 2,
    generate(rng) {
      const nv = 3;
      let terms;
      let ones;
      for (let tries = 0; tries < 50; tries++) {
        terms = [randomCube(rng, nv, rng.pick([1, 1, 2])), randomCube(rng, nv, rng.pick([0, 1]))];
        ones = DL.evalTerms(terms, nv).map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
        if (ones.length >= 3 && ones.length <= 6 && terms[0].v !== terms[1].v) break;
      }
      const tex = terms.map((p) => DL.termTex(p, nv)).join(' + ');
      const zeros = [...Array(8).keys()].filter((i) => !ones.includes(i));
      const cands = [ones, zeros, ones.map((x) => bitrev(x, nv))];
      // one minterm too many or too few
      const extra = zeros.length ? ones.concat([rng.pick(zeros)]) : ones.slice(1);
      cands.push(rng.bool() && ones.length > 3 ? ones.slice(0, -1) : extra);
      const seen = new Set();
      const choices = [];
      const offer = (list) => {
        const s = 'Σm(' + listOf([...new Set(list)]) + ')';
        if (!seen.has(s)) {
          seen.add(s);
          choices.push(s);
        }
      };
      cands.forEach(offer);
      for (let k = 0; k < 40 && choices.length < 4; k++) {
        const drop = rng.pick(ones);
        offer(ones.filter((x) => x !== drop).concat([rng.pick(zeros)]));
      }
      const expand = terms.map((p) => {
        const cells = DL.cells(p, nv);
        return '$' + DL.termTex(p, nv) + '$ covers ' + cells.map((m) => m.toString(2).padStart(nv, '0') + ' (m' + m + ')').join(', ');
      });
      return {
        type: 'mcq',
        q: 'Which list gives the minterms of $F(A,B,C) = ' + tex + '$? (A is the most significant bit.)',
        choices,
        answer: 0,
        hint: 'A product term with a missing variable covers both values of that variable. Write each covered input as ABC and convert to decimal.',
        solution: expand.concat(['Together (each minterm once): **Σm(' + listOf(ones) + ')**']),
      };
    },
  });

  // A random function with a non-trivial minimal SOP (≥ 2 terms) built from random cubes.
  function randomFunction(rng, nv, opts = {}) {
    for (let tries = 0; tries < 200; tries++) {
      const k = rng.int(2, nv === 4 ? 4 : 3);
      const cubes = [];
      for (let i = 0; i < k; i++) cubes.push(randomCube(rng, nv, rng.pick(nv === 4 ? [1, 2, 2, 3] : [1, 1, 2])));
      const col = DL.evalTerms(cubes, nv);
      let ones = col.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
      let dcs = [];
      if (opts.dontCares) {
        const zeros = col.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
        const nd = rng.int(1, 3);
        dcs = rng.shuffle(zeros).slice(0, nd);
        // some of the cube cells become don't-cares too
        if (rng.bool(0.5) && ones.length > 4) {
          const moved = rng.pick(ones);
          ones = ones.filter((x) => x !== moved);
          dcs.push(moved);
        }
      }
      if (ones.length < 3 || ones.length > (1 << nv) - 3) continue;
      const res = DL.minimize(nv, ones, dcs);
      if (res.constant != null || res.terms.length < (opts.minTerms || 2)) continue;
      if (opts.maxTerms && res.terms.length > opts.maxTerms) continue;
      return { ones: ones.sort((a, b) => a - b), dcs: dcs.sort((a, b) => a - b), res };
    }
    return { ones: [0, 2, 5, 7], dcs: [], res: DL.minimize(nv, [0, 2, 5, 7], []) };
  }
  const sameCol = (x, y) => x.every((v, i) => v === y[i]);

  EL.exercise({
    id: 'simplify-sop',
    subcategory: 'logic',
    lesson: 'karnaugh-maps',
    title: 'Pick the minimal sum of products',
    description: 'Find the simplest SOP expression of a function given by its minterms.',
    difficulty: 2,
    generate(rng) {
      const nv = rng.pick([3, 3, 4]);
      const { ones, res } = randomFunction(rng, nv, { maxTerms: 3 });
      const col = DL.evalTerms(res.terms, nv);
      const right = DL.exprTex(res, nv);
      const seen = new Set([right]);
      const choices = ['$F = ' + right + '$'];
      const add = (list) => {
        const terms = list.filter((p, i) => list.findIndex((q) => q.v === p.v && q.m === p.m) === i);
        if (!terms.length) return;
        const fake = { terms, constant: null };
        const t = DL.exprTex(fake, nv);
        if (seen.has(t) || sameCol(DL.evalTerms(terms, nv), col)) return;
        seen.add(t);
        choices.push('$F = ' + t + '$');
      };
      for (let tries = 0; tries < 80 && choices.length < 4; tries++) {
        const terms = res.terms.map((p) => ({ v: p.v, m: p.m }));
        const k = rng.int(0, terms.length - 1);
        const p = terms[k];
        const kind = rng.int(0, 3);
        if (kind === 0) {
          // complement one literal
          const fixed = [...Array(nv).keys()].filter((i) => !(p.m & (1 << i)));
          if (fixed.length) p.v ^= 1 << rng.pick(fixed);
        } else if (kind === 1) {
          // drop one literal (term too big)
          const fixed = [...Array(nv).keys()].filter((i) => !(p.m & (1 << i)));
          if (fixed.length > 1) {
            const b = rng.pick(fixed);
            p.m |= 1 << b;
            p.v &= ~(1 << b);
          }
        } else if (kind === 2 && terms.length > 1) {
          terms.splice(k, 1);
        } else {
          // add one literal (term too small)
          const free = [...Array(nv).keys()].filter((i) => p.m & (1 << i));
          if (free.length) {
            const b = rng.pick(free);
            p.m &= ~(1 << b);
            if (rng.bool()) p.v |= 1 << b;
          }
        }
        add(terms);
      }
      const names = DL.NAMES.slice(0, nv).join(',');
      return {
        type: 'mcq',
        q: 'Which expression is the minimal sum of products of $F(' + names + ') = $ Σm(' + ones.join(', ') + ')?',
        choices,
        answer: 0,
        hint: 'Plot the 1s on a Karnaugh map and loop them in the largest possible groups of 1, 2, 4 or 8 cells.',
        solution: [
          res.terms.map((p) => '$' + DL.termTex(p, nv) + '$ covers m' + DL.cells(p, nv).filter((m) => ones.includes(m)).join(', m')).join('; ') + '.',
          'Minimal SOP: **$F = ' + right + '$** (' + res.cost.terms + ' terms, ' + res.cost.literals + ' literals). The other choices give a different truth table.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'kmap-term-count',
    subcategory: 'logic',
    lesson: 'karnaugh-maps',
    title: 'How many terms in the minimal SOP?',
    description: 'Loop a 4-variable Karnaugh map (with don’t-cares) and count the product terms.',
    difficulty: 3,
    generate(rng) {
      const withDc = rng.bool(0.7);
      const { ones, dcs, res } = randomFunction(rng, 4, { dontCares: withDc });
      const fig = DL.kmapSvg(4, (m) => (ones.includes(m) ? '1' : dcs.includes(m) ? 'X' : ''), { label: 'Four-variable Karnaugh map' });
      return {
        type: 'numeric',
        q: 'The Karnaugh map shows $F(A,B,C,D)$ = Σm(' + ones.join(', ') + ')' + (dcs.length ? ' + d(' + dcs.join(', ') + ')' : '') + '. Empty cells are 0' + (dcs.length ? ', X marks a don’t-care' : '') + '. How many product terms does the minimal sum of products have?',
        figure: fig,
        answer: res.cost.terms,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        hint: 'Every 1 must be inside a loop. Make loops as large as possible (don’t-cares may be included), then use as few loops as possible. Remember that the map wraps around.',
        solution: [
          'The largest possible loop' + (res.nPrimes === 1 ? '' : 's') + ' (prime implicant' + (res.nPrimes === 1 ? '' : 's') + '): $' + res.primes.map((p) => DL.termTex(p, 4)).join('$, $') + '$.',
          res.nPrimes === 1
            ? 'It covers every 1, so it is the whole answer.'
            : res.nEssential === 0
              ? 'None of them is essential (every 1 can be covered in more than one way), so pick the smallest set that covers every 1.'
              : (res.nEssential === res.nPrimes ? 'All ' + res.nPrimes + ' are' : res.nEssential === 1 ? 'One of them is' : res.nEssential + ' of them are') + ' essential: ' + (res.nEssential === 1 ? 'it covers' : 'each covers') + ' a 1 that no other loop covers.',
          'Minimal cover: $F = ' + DL.exprTex(res, 4) + '$',
          '→ **' + res.cost.terms + ' terms** (' + res.cost.literals + ' literals).',
        ],
      };
    },
  });

  /* ------------------------------------------------------------------ CMOS */

  EL.exercise({
    id: 'cmos-noise-margin',
    subcategory: 'logic-families',
    lesson: 'cmos-logic',
    title: 'Noise margins from datasheet levels',
    description: 'Compute $NM_H = V_{OH} - V_{IH}$ or $NM_L = V_{IL} - V_{OL}$.',
    difficulty: 2,
    generate(rng) {
      const fam = rng.pick([
        { vdd: 3.3, VIH: 2.0, VIL: 0.8, VOH: [2.4, 2.9, 3.1, 3.2], VOL: [0.1, 0.2, 0.4, 0.5] },
        { vdd: 5, VIH: 3.5, VIL: 1.5, VOH: [4.4, 4.6, 4.9], VOL: [0.1, 0.3, 0.5] },
        { vdd: 1.8, VIH: 1.17, VIL: 0.63, VOH: [1.35, 1.45, 1.55], VOL: [0.2, 0.25, 0.45] },
      ]);
      const VOH = rng.pick(fam.VOH);
      const VOL = rng.pick(fam.VOL);
      const high = rng.bool();
      const ans = high ? VOH - fam.VIH : fam.VIL - VOL;
      const r = (x) => Math.round(x * 100) / 100;
      return {
        type: 'numeric',
        q: 'A ' + fam.vdd + ' V CMOS family guarantees $V_{OH} = ' + VOH + '\\text{ V}$ and $V_{OL} = ' + VOL + '\\text{ V}$ at its outputs, and needs $V_{IH} = ' + fam.VIH + '\\text{ V}$ and $V_{IL} = ' + fam.VIL + '\\text{ V}$ at its inputs. What is the **' + (high ? 'high' : 'low') + '-level** noise margin?',
        answer: r(ans),
        unit: 'V',
        tolerance: 0.01,
        placeholder: 'e.g. 0.75',
        calc: high ? EL.calc.expr`${VOH}-${fam.VIH}` : EL.calc.expr`${fam.VIL}-${VOL}`,
        hint: high ? 'High level: the worst output high minus the smallest input voltage still accepted as high.' : 'Low level: the largest input voltage still accepted as low minus the worst output low.',
        solution: high
          ? ['$NM_H = V_{OH} - V_{IH}$', '= ' + VOH + ' V − ' + fam.VIH + ' V = **' + r(ans) + ' V**']
          : ['$NM_L = V_{IL} - V_{OL}$', '= ' + fam.VIL + ' V − ' + VOL + ' V = **' + r(ans) + ' V**'],
      };
    },
  });

  EL.exercise({
    id: 'cmos-transistor-count',
    subcategory: 'logic-families',
    lesson: 'cmos-logic',
    title: 'Transistors in a CMOS gate',
    description: 'Count the transistors of static CMOS gates (one PMOS and one NMOS per input, plus an inverter for AND/OR).',
    difficulty: 1,
    generate(rng) {
      const type = rng.pick(['NOT', 'NAND', 'NOR', 'AND', 'OR', 'NAND', 'NOR']);
      const n = type === 'NOT' ? 1 : rng.int(2, 4);
      const inv = type === 'AND' || type === 'OR';
      const count = 2 * n + (inv ? 2 : 0);
      const name = type === 'NOT' ? 'an inverter (NOT gate)' : 'a ' + n + '-input ' + type + ' gate';
      const sol = type === 'NOT'
        ? ['One PMOS pull-up and one NMOS pull-down: **2 transistors**.']
        : type === 'NAND' || type === 'NOR'
          ? ['Each input drives one PMOS and one NMOS: ' + n + ' + ' + n + ' = **' + count + ' transistors** (' + (type === 'NAND' ? 'PMOS in parallel, NMOS in series' : 'PMOS in series, NMOS in parallel') + ').']
          : ['Static CMOS gates invert, so ' + type + ' is built as ' + (type === 'AND' ? 'NAND' : 'NOR') + ' followed by an inverter.', 2 * n + ' + 2 = **' + count + ' transistors**.'];
      return {
        type: 'numeric',
        q: 'How many transistors does a standard static CMOS implementation of ' + name + ' use?',
        answer: count,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        calc: inv
          ? { expr: EL.calc.expr`2*${n}+2`, label: 'Two transistors for each input, plus two for the inverter on the output' }
          : { expr: EL.calc.expr`2*${n}`, label: 'Two transistors for each input: one PMOS and one NMOS' },
        hint: 'Every input goes to one PMOS (pull-up) and one NMOS (pull-down). A single CMOS stage always inverts.',
        solution: sol,
      };
    },
  });
})();
