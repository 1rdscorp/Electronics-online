/* Practice generators: digital codes, universal gates, gate timing, programmable logic (Stage 2). */
(function () {
  'use strict';
  /** Indefinite article for a number written in digits: an 8, an 11, an 18, a 12. */
  const art = (n) => (/^(8|11|18)(\d{3})*$/.test(String(n)) || /^8/.test(String(n)) ? 'an' : 'a');
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
  const EL = window.EL;
  const L2 = EL.logic2Kit;

  const code = (s) => '`' + s + '`';
  const r2 = (x) => Math.round(x * 100) / 100;
  const sig = (x, n = 3) => Number(Number(x).toPrecision(n));
  const sn = (v) => (v < 0 ? '−' + Math.abs(v) : String(v));
  const VARS = ['A', 'B', 'C', 'D'];

  /** All accepted spellings of a bit string, with and without leading zeros. */
  function bitForms(s) {
    const plain = String(s).replace(/\s+/g, '');
    const out = new Set(L2.bitAnswers(plain));
    const trimmed = plain.replace(/^0+(?=.)/, '');
    L2.bitAnswers(trimmed).forEach((x) => out.add(x));
    out.add(String(s));
    return Array.from(out);
  }
  /** Accepted spellings of a hex value (digits = minimum width). */
  function hexForms(v, digits) {
    const out = new Set();
    for (let w = 1; w <= Math.max(digits, 1); w++) {
      const hx = v.toString(16).toUpperCase().padStart(w, '0');
      if (parseInt(hx, 16) !== v || hx.length < v.toString(16).length) continue;
      ['0x' + hx, hx, hx + 'h', hx + '₁₆'].forEach((x) => out.add(x));
    }
    return Array.from(out);
  }
  /** TeX for a product given as [[var, negated], …]. */
  function prodTex(p) {
    return p
      .map(([v, n], i) => (n ? (i && p[i - 1][1] ? '\\,' : '') + '\\overline{' + v + '}' : v))
      .join('');
  }
  const sopTex = (ps) => ps.map(prodTex).join(' + ');

  /** A random sum of products over `vars` with `np` distinct, non-contradictory products. */
  function randomSop(rng, vars, np, minLits, maxLits) {
    const seen = new Set();
    const ps = [];
    let guard = 0;
    while (ps.length < np && guard++ < 200) {
      const k = rng.int(minLits, maxLits);
      const vs = rng.shuffle(vars.slice()).slice(0, k).sort();
      const p = vs.map((v) => [v, rng.bool()]);
      const key = p.map(([v, n]) => (n ? '~' : '') + v).join('');
      if (seen.has(key)) continue;
      seen.add(key);
      ps.push(p);
    }
    return ps;
  }

  /** Truth table of a sum of products as a bit mask (bit k = input combination k, vars[0] is the MSB). */
  function sopMask(ps, vars) {
    const n = vars.length;
    let m = 0;
    for (let k = 0; k < 1 << n; k++) {
      const val = (v) => (k >> (n - 1 - vars.indexOf(v))) & 1;
      if (ps.some((p) => p.every(([v, neg]) => val(v) === (neg ? 0 : 1)))) m |= 1 << k;
    }
    return m;
  }
  /** True when no product can be left out and no literal can be dropped without changing the function
   *  (so not A + AB, AB + A·B̄ or A + Ā·B): only then is "count the products as written" the one fair answer. */
  function sopIsTight(ps, vars) {
    const f = sopMask(ps, vars);
    for (let i = 0; i < ps.length; i++) {
      const rest = ps.filter((_, j) => j !== i);
      if (sopMask(rest, vars) === f) return false;
      for (let l = 0; l < ps[i].length; l++) {
        if (sopMask(rest.concat([ps[i].filter((_, j) => j !== l)]), vars) === f) return false;
      }
    }
    return true;
  }

  /* ================================================================ codes */

  EL.exercise({
    id: 'bcd-encode',
    subcategory: 'numbers',
    lesson: 'digital-codes',
    title: 'Decimal ↔ BCD',
    description: 'Write each decimal digit as its own 4-bit group, or read a BCD pattern one nibble at a time.',
    difficulty: 1,
    generate(rng) {
      const nd = rng.pick([2, 3, 3, 4]);
      const n = rng.int(10 ** (nd - 1), 10 ** nd - 1);
      const digits = L2.digits(n, nd);
      const map = digits.map((d) => d + ' → ' + L2.bits(d, 4));
      if (rng.bool(0.55)) {
        return {
          type: 'text',
          q: 'Write the decimal number **' + n + '** in BCD (8421 code). Spaces between the 4-bit groups are allowed.',
          answer: bitForms(L2.bcd(n, nd)),
          calc: { base: 'hex', value: String(n), to: 'bin', label: 'Check: enter the decimal digits as a hex number (after 0x) and read BIN under the result — every hex digit turns into its own 4 bits, just like BCD (the calculator drops leading zeros; write them to fill the first group)' },
          hint: 'Do not convert the whole number to binary — convert each decimal digit separately into 4 bits.',
          solution: ['One nibble per decimal digit: ' + map.join(', ') + '.', 'Result: ' + code(L2.bcd(n, nd)) + '.'],
        };
      }
      return {
        type: 'numeric',
        q: 'Which decimal number is stored in the BCD pattern ' + code(L2.bcd(n, nd)) + '?',
        answer: n,
        tolerance: 0,
        calc: { base: 'bin', value: L2.bcd(n, nd).replace(/\s/g, ''), to: 'hex', label: 'Check: enter the pattern after 0B and read HEX under the result — each 4-bit group becomes one hex digit, so the HEX line shows the decimal number' },
        hint: 'Read the pattern four bits at a time; each group is one decimal digit (8, 4, 2, 1 weights).',
        solution: ['Split into nibbles and convert each: ' + digits.map((d) => L2.bits(d, 4) + ' = ' + d).join(', ') + '.', 'The number is **' + n + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'bcd-addition',
    subcategory: 'numbers',
    lesson: 'digital-codes',
    title: 'BCD addition with the +6 correction',
    description: 'Add two BCD numbers digit by digit and correct every digit sum above 9 by adding 0110.',
    difficulty: 2,
    generate(rng) {
      let X;
      let Y;
      do {
        X = rng.int(12, 98);
        Y = rng.int(12, 98);
      } while (rng.bool(0.75) && (X % 10) + (Y % 10) < 10 && Math.floor(X / 10) + Math.floor(Y / 10) < 10);
      const sum = X + Y;
      const steps = [];
      let carry = 0;
      const xs = L2.digits(X, 2).reverse();
      const ys = L2.digits(Y, 2).reverse();
      ['Units', 'Tens'].forEach((name, i) => {
        const z = xs[i] + ys[i] + carry;
        const zb = z.toString(2).padStart(4, '0');
        let line = name + ': ' + xs[i] + ' + ' + ys[i] + (carry ? ' + carry 1' : '') + ' = ' + z + ' → binary ' + code(zb.length > 4 ? zb[0] + ' ' + zb.slice(1) : zb) + '. ';
        if (z > 9) {
          const c = (z + 6).toString(2).padStart(5, '0');
          line += (z > 15 ? 'A carry left the 4-bit adder' : 'That is above 9 (invalid BCD)') + ', so add `0110`: result ' + code(c[0] + ' ' + c.slice(1)) + ' → digit **' + (z - 10) + '**, carry 1.';
          carry = 1;
        } else {
          line += 'No correction needed: digit **' + z + '**, no carry.';
          carry = 0;
        }
        steps.push(line);
      });
      if (carry) steps.push('Hundreds: the final carry gives digit **1** = `0001`.');
      const nd = sum >= 100 ? 3 : 2;
      const ans = new Set(bitForms(L2.bcd(sum, nd)));
      bitForms(L2.bcd(sum, 3)).forEach((a) => ans.add(a));
      steps.push('Result: ' + code(L2.bcd(sum, nd)) + ' = ' + sum + ' (check: ' + X + ' + ' + Y + ' = ' + sum + ').');
      return {
        type: 'text',
        q: 'Add the BCD numbers ' + code(L2.bcd(X, 2)) + ' and ' + code(L2.bcd(Y, 2)) + '. Give the sum in BCD (one 4-bit group per decimal digit).',
        answer: Array.from(ans),
        calc: [
          { expr: EL.calc.expr`${X}+${Y}`, label: 'Check: add the two numbers in decimal' },
          { base: 'hex', value: String(sum), to: 'bin', label: 'Enter the sum’s digits as a hex number (after 0x) and read BIN under the result: every digit turns into its own 4-bit BCD group (the calculator drops leading zeros; write them to fill the first group)' },
        ],
        hint: 'Add one digit (nibble) at a time, starting with the units. If a digit sum is more than 9, add 0110 and carry 1 into the next digit.',
        solution: steps,
      };
    },
  });

  EL.exercise({
    id: 'binary-to-gray',
    subcategory: 'numbers',
    lesson: 'digital-codes',
    title: 'Binary to Gray code',
    description: 'Keep the most significant bit, then XOR each pair of neighboring bits.',
    difficulty: 1,
    generate(rng) {
      const w = rng.pick([4, 4, 5, 6]);
      const b = rng.int(1, (1 << w) - 1);
      const bs = L2.bits(b, w);
      const gs = L2.bits(L2.gray(b), w);
      const parts = ['$g_{' + (w - 1) + '} = b_{' + (w - 1) + '}$ = ' + bs[0]];
      for (let i = 1; i < w; i++) parts.push(bs[i - 1] + ' ⊕ ' + bs[i] + ' = ' + gs[i]);
      return {
        type: 'text',
        q: 'Convert the ' + w + '-bit binary number ' + code(bs) + ' to Gray code.',
        answer: bitForms(gs),
        hint: 'The first Gray bit equals the first binary bit; every other Gray bit is the XOR of a binary bit and its left neighbor.',
        solution: ['From left to right: ' + parts.join(', ') + '.', 'Gray code: ' + code(gs) + '.'],
      };
    },
  });

  EL.exercise({
    id: 'gray-to-binary',
    subcategory: 'numbers',
    lesson: 'digital-codes',
    title: 'Gray code to binary',
    description: 'Keep the MSB, then XOR each Gray bit with the binary bit just found.',
    difficulty: 2,
    generate(rng) {
      const w = rng.pick([4, 4, 5, 6]);
      const b = rng.int(1, (1 << w) - 1);
      const g = L2.gray(b);
      const gs = L2.bits(g, w);
      const bs = L2.bits(b, w);
      const parts = ['$b_{' + (w - 1) + '} = g_{' + (w - 1) + '}$ = ' + gs[0]];
      for (let i = 1; i < w; i++) parts.push(bs[i - 1] + ' ⊕ ' + gs[i] + ' = ' + bs[i]);
      return {
        type: 'text',
        q: 'The Gray code ' + code(gs) + ' was read from a position sensor. Convert it to plain binary.',
        answer: bitForms(bs),
        hint: 'Work from the left. The first binary bit is the first Gray bit; each next binary bit = previous binary bit ⊕ the Gray bit in that position.',
        solution: ['Running XOR from the left: ' + parts.join(', ') + '.', 'Binary: ' + code(bs) + ' (= ' + b + ').'],
      };
    },
  });

  EL.exercise({
    id: 'ascii-code',
    subcategory: 'numbers',
    lesson: 'digital-codes',
    title: 'ASCII codes',
    description: 'Digits start at 0x30, capital letters at 0x41 and small letters at 0x61.',
    difficulty: 1,
    generate(rng) {
      const kind = rng.pick(['upper', 'lower', 'digit', 'upper', 'lower']);
      let c;
      let why;
      let from;
      let off;
      if (kind === 'upper') {
        const i = rng.int(0, 25);
        c = 65 + i;
        [from, off] = [65, i];
        why = '`A` is 0x41 = 65, and ' + code(String.fromCharCode(c)) + ' is letter number ' + (i + 1) + ', so its code is 65 + ' + i + ' = ' + c + '.';
      } else if (kind === 'lower') {
        const i = rng.int(0, 25);
        c = 97 + i;
        [from, off] = [97, i];
        why = '`a` is 0x61 = 97, and ' + code(String.fromCharCode(c)) + ' is letter number ' + (i + 1) + ', so its code is 97 + ' + i + ' = ' + c + '.';
      } else {
        const d = rng.int(0, 9);
        c = 48 + d;
        [from, off] = [48, d];
        why = 'Digits start at `0` = 0x30 = 48, so ' + code(String(d)) + ' is 48 + ' + d + ' = ' + c + '.';
      }
      const ch = String.fromCharCode(c);
      const hx = c.toString(16).toUpperCase();
      const v = rng.int(0, 2);
      if (v === 0) {
        return {
          type: 'text',
          q: 'What is the ASCII code of the character ' + code(ch) + ' in **hexadecimal**?',
          answer: hexForms(c, 2),
          calc: [EL.calc.expr`${from}+${off}`, { base: 'dec', value: String(c), to: 'hex' }],
          hint: 'Remember three anchors: `0` = 0x30, `A` = 0x41, `a` = 0x61. Count on from the nearest one.',
          solution: [why, c + ' = 16 × ' + (c >> 4) + ' + ' + (c & 15) + ' → **0x' + hx + '**.'],
        };
      }
      if (v === 1) {
        return {
          type: 'numeric',
          q: 'What is the ASCII code of the character ' + code(ch) + ' as a **decimal** number?',
          answer: c,
          tolerance: 0,
          calc: EL.calc.expr`${from}+${off}`,
          hint: 'Anchors: `0` = 48, `A` = 65, `a` = 97.',
          solution: [why, 'Answer: **' + c + '**.'],
        };
      }
      return {
        type: 'text',
        q: 'A terminal receives the byte `0x' + hx + '`. Which character does it show (ASCII)?',
        answer: [ch],
        caseSensitive: true,
        hint: '`0x30` … `0x39` are digits, `0x41` … `0x5A` capital letters, `0x61` … `0x7A` small letters.',
        solution: ['0x' + hx + ' = ' + c + '.', why, 'The character is ' + code(ch) + '.'],
      };
    },
  });

  EL.exercise({
    id: 'parity-bit',
    subcategory: 'numbers',
    lesson: 'digital-codes',
    title: 'Parity bits',
    description: 'Count the 1s: even parity makes the total even, odd parity makes it odd.',
    difficulty: 1,
    generate(rng) {
      const kind = rng.pick(['even', 'odd']);
      if (rng.bool(0.6)) {
        const d = rng.int(1, 126);
        const ones = L2.popcount(d);
        const p = L2.parityBit(d, kind);
        return {
          type: 'mcq',
          q: 'Which **' + kind + '** parity bit belongs to the 7-bit word ' + code(L2.bits(d, 7)) + '?',
          choices: ['0', '1'],
          fixedOrder: true,
          answer: p,
          hint: 'Count the 1s in the word. The parity bit is chosen so that the total count (word + parity bit) is ' + kind + '.',
          solution: ['The word contains **' + ones + '** ones (' + (ones % 2 ? 'odd' : 'even') + ').', kind === 'even' ? 'For an even total the parity bit must be ' + p + '.' : 'For an odd total the parity bit must be ' + p + '.', 'Parity bit: **' + p + '**.'],
        };
      }
      // received word: detect or not
      const w = rng.int(1, 254);
      const ones = L2.popcount(w);
      const ok = kind === 'even' ? ones % 2 === 0 : ones % 2 === 1;
      return {
        type: 'mcq',
        q: 'A link uses **' + kind + '** parity. The receiver gets the 8-bit word (7 data bits + parity bit) ' + code(L2.bits(w, 8)) + '. What does the parity check say?',
        choices: ['No error detected', 'Error detected'],
        fixedOrder: true,
        answer: ok ? 0 : 1,
        hint: 'Count all eight 1s and compare the count with the agreed parity.',
        solution: ['The word contains **' + ones + '** ones, an ' + (ones % 2 ? 'odd' : 'even') + ' number.', ok ? 'That matches ' + kind + ' parity: **no error detected** (an even number of flipped bits would also pass unnoticed).' : 'With ' + kind + ' parity the count should be ' + kind + ': **error detected**.'],
      };
    },
  });

  /* ================================================================ universal gates */

  const BASIC = {
    NAND: { NOT: 1, AND: 2, OR: 3, NOR: 4, XOR: 4, XNOR: 5 },
    NOR: { NOT: 1, OR: 2, AND: 3, NAND: 4, XNOR: 4, XOR: 5 },
  };
  // the same constructions as sums, for the calculator-keys box: [expression, what the terms are]
  const BASIC_SUM = {
    NAND: { AND: ['1+1', 'one NAND, then one NAND used as an inverter'], OR: ['2+1', 'two NANDs used as inverters for A and B, then one NAND'], NOR: ['3+1', 'OR from three NANDs, then one NAND used as an inverter'], XOR: ['1+2+1', 'G1, then G2 and G3, then the output NAND'], XNOR: ['4+1', 'the four-gate XOR, then one NAND used as an inverter'] },
    NOR: { OR: ['1+1', 'one NOR, then one NOR used as an inverter'], AND: ['2+1', 'two NORs used as inverters for A and B, then one NOR'], NAND: ['3+1', 'AND from three NORs, then one NOR used as an inverter'], XNOR: ['1+2+1', 'G1, then G2 and G3, then the output NOR'], XOR: ['4+1', 'the four-gate XNOR, then one NOR used as an inverter'] },
  };
  const BASIC_HOW = {
    NAND: { NOT: 'tie the inputs together', AND: 'NAND followed by a NAND used as an inverter', OR: 'invert A and B with one NAND each, then NAND them', NOR: 'OR from 3 NANDs, then one more NAND as an inverter', XOR: 'G1 = NAND(A,B), G2 = NAND(A,G1), G3 = NAND(B,G1), Y = NAND(G2,G3)', XNOR: 'the 4-gate XOR followed by a NAND inverter' },
    NOR: { NOT: 'tie the inputs together', OR: 'NOR followed by a NOR used as an inverter', AND: 'invert A and B with one NOR each, then NOR them', NAND: 'AND from 3 NORs, then one more NOR as an inverter', XNOR: 'G1 = NOR(A,B), G2 = NOR(A,G1), G3 = NOR(B,G1), Y = NOR(G2,G3)', XOR: 'the 4-gate XNOR followed by a NOR inverter' },
  };

  EL.exercise({
    id: 'nand-gate-count',
    subcategory: 'logic',
    lesson: 'universal-gates',
    title: 'Counting NAND (or NOR) gates',
    description: 'Gate counts for basic functions built from one gate type, and for two-level NAND–NAND circuits.',
    difficulty: 2,
    generate(rng) {
      if (rng.bool(0.35)) {
        const type = rng.pick(['NAND', 'NOR']);
        const fn = rng.pick(Object.keys(BASIC[type]).filter((f) => f !== 'NOT' && f !== type));
        return {
          type: 'numeric',
          q: 'What is the smallest number of 2-input **' + type + '** gates needed to build a 2-input **' + fn + '** gate?',
          answer: BASIC[type][fn],
          tolerance: 0,
          calc: { expr: BASIC_SUM[type][fn][0], label: cap(BASIC_SUM[type][fn][1]) },
          hint: type === 'NAND' ? 'A NAND inverts the AND; inverting the inputs of a NAND gives OR (De Morgan).' : 'A NOR inverts the OR; inverting the inputs of a NOR gives AND (De Morgan).',
          solution: ['Construction: ' + BASIC_HOW[type][fn] + '.', 'Minimum: **' + BASIC[type][fn] + '** gates.'],
        };
      }
      const np = rng.int(2, 4);
      let ps;
      let tries = 0;
      // no expression that simplifies (A + AB, AB + A·B̄ …): there the gate count "as written" is not the only fair answer
      do ps = randomSop(rng, VARS, np, 1, 3);
      while ((ps.filter((p) => p.length >= 2).length < 1 || !sopIsTight(ps, VARS)) && ++tries < 80);
      if (tries >= 80) ps = [[['A', false], ['B', false]], [['C', true], ['D', false]]];
      const multi = ps.filter((p) => p.length >= 2);
      const singles = ps.filter((p) => p.length === 1);
      const compl = rng.bool(0.5);
      let count = multi.length + 1;
      const inv = new Set();
      multi.forEach((p) => p.forEach(([v, n]) => n && inv.add(v)));
      singles.forEach((p) => !p[0][1] && inv.add(p[0][0]));
      if (!compl) count += inv.size;
      const sol = [
        'One NAND per product with two or more literals: ' + multi.length + ' gate' + (multi.length > 1 ? 's' : '') + '.',
        'One output NAND that combines all ' + ps.length + ' products.',
      ];
      if (singles.length) sol.push('Single-literal products (' + singles.map((p) => '$' + prodTex(p) + '$').join(', ') + ') go straight to the output NAND, but **inverted** — e.g. $X$ enters as $\\overline{X}$.');
      if (!compl) sol.push(inv.size ? 'Without complemented inputs, each needed complement costs one NAND inverter: ' + Array.from(inv).sort().map((v) => '$\\overline{' + v + '}$').join(', ') + ' → ' + inv.size + ' more gate' + (inv.size > 1 ? 's' : '') + '.' : 'No complements are needed, so no inverters.');
      sol.push('Total: **' + count + '** NAND gates.');
      return {
        type: 'numeric',
        q: 'The function $F = ' + sopTex(ps) + '$ is built exactly as written as a two-level NAND–NAND circuit (gates may have as many inputs as needed). ' + (compl ? 'Both true and **complemented** inputs are available.' : 'Only the **true** inputs A, B, C, D are available, so any complement needs its own NAND used as an inverter.') + ' How many NAND gates are needed in total?',
        answer: count,
        tolerance: 0,
        calc: {
          expr: multi.length + '+1' + (!compl && inv.size ? '+' + inv.size : ''),
          label: 'One NAND per product with two or more literals, plus one output NAND' + (!compl && inv.size ? ', plus one NAND inverter for each complement needed (' + Array.from(inv).sort().map((v) => '$\\overline{' + v + '}$').join(', ') + ')' : ''),
        },
        hint: 'AND–OR becomes NAND–NAND gate for gate. Watch single-literal products: their bubble has no partner.',
        solution: sol,
      };
    },
  });

  EL.exercise({
    id: 'sop-to-nand',
    subcategory: 'logic',
    lesson: 'universal-gates',
    title: 'Sum of products → NAND–NAND',
    description: 'Recognize the NAND–NAND form of a sum of products.',
    difficulty: 2,
    generate(rng) {
      const np = rng.int(2, 3);
      // Skip sums that simplify (AB + A·B̄ = A): for those the NOR–NOR distractor can compute the very same function.
      const pos = (q) => q.map((p) => p.map(([v, n]) => [[v, n]])); // (a + b) as a "sum" of single literals
      const posMask = (q) => pos(q).reduce((m, sum) => m & sopMask(sum, VARS), 0xffff);
      let ps;
      let tries = 0;
      do ps = randomSop(rng, ['A', 'B', 'C', 'D'], np, 2, 2);
      while ((!sopIsTight(ps, VARS) || posMask(ps) === sopMask(ps, VARS)) && ++tries < 80);
      if (tries >= 80) ps = [[['A', false], ['B', false]], [['C', true], ['D', false]]];
      // Gate-function notation keeps every bar on a single literal: nested overlines
      // are drawn on top of each other by the formula renderer and become unreadable.
      const lit = ([v, n]) => (n ? '\\overline{' + v + '}' : v);
      const gate = (name, args) => '\\text{' + name + '}(' + args.join(',\\, ') + ')';
      const nandP = ps.map((p) => gate('NAND', p.map(lit)));
      const right = '$' + gate('NAND', nandP) + '$';
      const noBar = '$' + gate('AND', nandP) + '$';
      const norNor = '$' + gate('NOR', ps.map((p) => gate('NOR', p.map(lit)))) + '$';
      const norNand = '$' + gate('NOR', nandP) + '$';
      return {
        type: 'mcq',
        q: 'Which gate network is the two-level NAND–NAND circuit for $F = ' + sopTex(ps) + '$? ($\\text{NAND}(X, Y)$ means $\\overline{X\\,Y}$.)',
        choices: [right, noBar, norNor, norNand],
        answer: 0,
        hint: 'First level: one NAND per product. Second level: a NAND of the first-level outputs. Check the result with De Morgan.',
        solution: [
          'First level, one NAND per product: ' + nandP.map((x) => '$' + x + '$').join(', ') + '. Each output is the **complement** of its product.',
          'Second level: NAND them → ' + right + '.',
          'De Morgan: a NAND of complemented signals is an OR, $\\text{NAND}(\\overline{X}, \\overline{Y}) = X + Y$. So the output is the OR of the products — the original sum of products ✓.',
          'An AND at the output would give $\\overline{F}$; NOR–NOR builds a product of sums, and a NOR of the NANDs gives the AND of the products — both different functions.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'parity-tree',
    subcategory: 'logic',
    lesson: 'universal-gates',
    title: 'XOR parity trees',
    description: 'n − 1 two-input XOR gates; ⌈log₂ n⌉ levels as a balanced tree, n − 1 levels as a chain.',
    difficulty: 2,
    generate(rng) {
      const n = rng.pick([5, 6, 7, 8, 9, 10, 12, 16, 20, 24, 32]);
      const levels = Math.ceil(Math.log2(n));
      const v = rng.int(0, 2);
      if (v === 0) {
        return {
          type: 'numeric',
          q: 'A parity generator for ' + art(n) + ' **' + n + '-bit** word is built from 2-input XOR gates. How many XOR gates does it need?',
          answer: n - 1,
          tolerance: 0,
          calc: EL.calc.expr`${n}-1`,
          hint: 'Each 2-input XOR combines two signals into one, so it reduces the number of signals by one.',
          solution: ['Start with ' + n + ' signals and end with 1: every gate removes one signal.', 'Gates needed: ' + n + ' − 1 = **' + (n - 1) + '** (in a chain or a tree alike).'],
        };
      }
      if (v === 1) {
        return {
          type: 'numeric',
          q: 'The XOR gates of ' + art(n) + ' **' + n + '-bit** parity generator are arranged as a balanced tree. How many gate delays does the longest path through the tree have?',
          answer: levels,
          tolerance: 0,
          calc: { expr: 'log(' + n + ')/log(2)', round: 'up' },
          hint: 'Each level of the tree halves the number of signals (rounding up).',
          solution: ['Signals per level: ' + (() => { const a = [n]; let m = n; while (m > 1) { m = Math.ceil(m / 2); a.push(m); } return a.join(' → '); })() + '.', 'That is $\\lceil \\log_2 ' + n + ' \\rceil$ = **' + levels + '** levels.'],
        };
      }
      const t = rng.pick([0.4, 0.5, 0.6, 0.8, 1.2, 1.5, 2]);
      const chain = r2((n - 1) * t);
      const tree = r2(levels * t);
      return {
        type: 'numeric',
        q: cap(art(n)) + ' **' + n + '-bit** parity generator uses 2-input XOR gates with a delay of ' + t + ' ns each. How much **faster** (in ns) is a balanced tree than a chain of the same gates?',
        answer: r2(chain - tree),
        unit: 'ns',
        tolerance: 0.01,
        calc: { expr: EL.calc.expr`(${n}-1)*${t}-${levels}*${t}` }, // in ns
        hint: 'A chain has n − 1 gate delays; a tree has ⌈log₂ n⌉.',
        solution: ['Chain: (' + n + ' − 1) × ' + t + ' ns = ' + chain + ' ns.', 'Tree: ' + levels + ' × ' + t + ' ns = ' + tree + ' ns.', 'Difference: **' + r2(chain - tree) + ' ns**.'],
      };
    },
  });

  /* ================================================================ gate timing */

  const TEMPLATES = [
    {
      gates: [['G1', 'NAND', ['A', 'B']], ['G2', 'XOR', ['C', 'D']], ['G3', 'NOR', ['G1', 'G2']], ['G4', 'NAND', ['G3', 'E']]],
      out: 'G4',
    },
    {
      gates: [['G1', 'NOT', ['A']], ['G2', 'AND', ['G1', 'B']], ['G3', 'AND', ['A', 'C']], ['G4', 'OR', ['G2', 'G3']], ['G5', 'XOR', ['G4', 'D']]],
      out: 'G5',
    },
    {
      gates: [['G1', 'NOR', ['A', 'B']], ['G2', 'NAND', ['B', 'C']], ['G3', 'NOT', ['G2']], ['G4', 'AND', ['G1', 'G3', 'D']], ['G5', 'OR', ['G4', 'E']]],
      out: 'G5',
    },
    {
      gates: [['G1', 'XOR', ['A', 'B']], ['G2', 'XOR', ['G1', 'C']], ['G3', 'AND', ['A', 'B']], ['G4', 'AND', ['G1', 'C']], ['G5', 'OR', ['G3', 'G4']]],
      out: 'G5',
      note: 'a full adder; G2 is the sum, G5 the carry',
    },
  ];
  const DELAY = { NOT: [0.4, 1.0], NAND: [0.6, 1.4], NOR: [0.7, 1.8], AND: [0.9, 2.0], OR: [1.0, 2.2], XOR: [1.4, 2.8] };

  EL.exercise({
    id: 'critical-path-delay',
    subcategory: 'logic-families',
    lesson: 'gate-timing',
    title: 'Critical path delay',
    description: 'Add gate delays along every path; the largest total is the critical path.',
    difficulty: 2,
    generate(rng) {
      if (rng.bool(0.25)) {
        const n = rng.int(3, 8);
        const tplh = r2(rng.range(0.8, 3, 0.1));
        const tphl = r2(rng.range(0.6, 2.6, 0.1));
        const tpd = r2((tplh + tphl) / 2);
        return {
          type: 'numeric',
          q: 'A chain of **' + n + '** identical gates is used, each with $t_{PLH} = ' + tplh + '\\text{ ns}$ and $t_{PHL} = ' + tphl + '\\text{ ns}$. Using the average propagation delay, how long does a signal take to pass through the chain?',
          answer: r2(n * tpd),
          unit: 'ns',
          tolerance: 0.01,
          calc: { expr: EL.calc.expr`${n}*(${tplh}+${tphl})/2` }, // in ns
          hint: '$t_{pd} = (t_{PLH} + t_{PHL})/2$, and delays add along the chain.',
          solution: ['$t_{pd} = (' + tplh + ' + ' + tphl + ') / 2 = ' + tpd + '\\text{ ns}$.', n + ' × ' + tpd + ' ns = **' + r2(n * tpd) + ' ns**.'],
        };
      }
      const T = rng.pick(TEMPLATES);
      const d = {};
      T.gates.forEach(([g, type]) => (d[g] = r2(rng.range(DELAY[type][0], DELAY[type][1], 0.1))));
      const at = {};
      const from = {};
      const sol = [];
      T.gates.forEach(([g, type, ins]) => {
        let best = -1;
        let src = null;
        ins.forEach((s) => {
          const a = at[s] || 0;
          if (a > best) {
            best = a;
            src = s;
          }
        });
        at[g] = r2(best + d[g]);
        from[g] = src;
        const inner = ins.filter((s) => s[0] === 'G');
        sol.push(g + ' (' + type + ', ' + d[g] + ' ns): ' + (inner.length ? 'latest input ' + src + ' at ' + (at[src] || 0) + ' ns → ' : 'inputs at 0 ns → ') + 'output settles at **' + at[g] + ' ns**.');
      });
      // trace back the critical path
      const path = [];
      let g = T.out;
      while (g && g[0] === 'G') {
        path.unshift(g);
        g = from[g];
      }
      path.unshift(g);
      sol.push('Critical path: ' + path.join(' → ') + ' = **' + at[T.out] + ' ns**.');
      const desc = T.gates.map(([gg, type, ins]) => gg + ' = ' + type + '(' + ins.join(', ') + ') — ' + d[gg] + ' ns').join('\n* ');
      return {
        type: 'numeric',
        q: 'A circuit is built from these gates (worst-case delay of each gate given):\n\n* ' + desc + '\n\nThe output is F = ' + T.out + '. What is the worst-case delay from any input to F?',
        answer: at[T.out],
        unit: 'ns',
        tolerance: 0.01,
        calc: { expr: path.slice(1).map((gg) => EL.calc.n(d[gg])).join('+'), label: 'Add the delays along the critical path ' + path.join(' → ') },
        hint: 'Work through the gates in order: a gate’s output settles at (latest input arrival) + (its own delay). Inputs arrive at 0 ns.',
        solution: sol,
      };
    },
  });

  // driver/receiver levels, as in the noise-margin sim
  const FAMS = {
    ttl: { name: '5 V TTL (74xx)', vcc: 5, voh: 2.4, vol: 0.4, vih: 2.0, vil: 0.8, top: 3.4 },
    hc: { name: '5 V CMOS 74HC', vcc: 5, voh: 4.4, vol: 0.1, vih: 3.15, vil: 1.35, top: 5 },
    hct: { name: '5 V CMOS 74HCT', vcc: 5, voh: 4.4, vol: 0.1, vih: 2.0, vil: 0.8, top: 5 },
    lv33: { name: '3.3 V LVCMOS', vcc: 3.3, voh: 2.9, vol: 0.4, vih: 2.0, vil: 0.8, top: 3.3 },
    lv18: { name: '1.8 V LVCMOS', vcc: 1.8, voh: 1.35, vol: 0.45, vih: 1.17, vil: 0.63, top: 1.8 },
  };

  EL.exercise({
    id: 'noise-margin-interface',
    subcategory: 'logic-families',
    lesson: 'gate-timing',
    title: 'Connecting two logic families',
    description: 'Compare the driver’s output levels with the receiver’s input thresholds (and its maximum input voltage).',
    difficulty: 2,
    generate(rng) {
      const keys = Object.keys(FAMS);
      const dk = rng.pick(keys);
      const rk = rng.pick(keys);
      const d = FAMS[dk];
      const r = FAMS[rk];
      const nmh = r2(d.voh - r.vih);
      const nml = r2(r.vil - d.vol);
      const absMax = r2(r.vcc + 0.5);
      const over = d.top > absMax;
      const levels = 'Driver, ' + d.name + ': $V_{OH} = ' + d.voh + '\\text{ V}$, $V_{OL} = ' + d.vol + '\\text{ V}$. Receiver, ' + r.name + ': $V_{IH} = ' + r.vih + '\\text{ V}$, $V_{IL} = ' + r.vil + '\\text{ V}$.';
      if (rng.bool(0.55)) {
        const high = rng.bool();
        const ans = high ? nmh : nml;
        return {
          type: 'numeric',
          q: levels + ' What is the **' + (high ? 'high' : 'low') + '-level** noise margin of this connection? (It may be negative.)',
          answer: ans,
          unit: 'V',
          tolerance: 0.01,
          calc: high ? EL.calc.expr`${d.voh}-${r.vih}` : EL.calc.expr`${r.vil}-${d.vol}`,
          hint: high ? '$NM_H = V_{OH(driver)} - V_{IH(receiver)}$' : '$NM_L = V_{IL(receiver)} - V_{OL(driver)}$',
          solution: high
            ? ['$NM_H = V_{OH} - V_{IH} = ' + d.voh + ' - ' + r.vih + ' = ' + sn(nmh) + '\\text{ V}$.', nmh < 0 ? 'Negative: a guaranteed high output may not be recognized as high.' : 'Positive: noise up to ' + nmh + ' V on a high level is tolerated.']
            : ['$NM_L = V_{IL} - V_{OL} = ' + r.vil + ' - ' + d.vol + ' = ' + sn(nml) + '\\text{ V}$.', nml < 0 ? 'Negative: a guaranteed low output may not be recognized as low.' : 'Positive: noise up to ' + nml + ' V on a low level is tolerated.'],
        };
      }
      const choices = ['Yes — both noise margins are positive', 'No — the high-level noise margin is negative', 'No — the low-level noise margin is negative', 'No — the driver’s high level exceeds the receiver’s maximum input voltage'];
      const ans = over ? 3 : nmh < 0 ? 1 : nml < 0 ? 2 : 0;
      return {
        type: 'mcq',
        q: levels + ' The driver’s high output actually reaches about ' + d.top + ' V; the receiver runs from ' + r.vcc + ' V and its inputs must stay below ' + absMax + ' V. Can the driver be connected directly to the receiver?',
        choices,
        answer: ans,
        hint: 'Check the absolute maximum first, then $NM_H = V_{OH} - V_{IH}$ and $NM_L = V_{IL} - V_{OL}$.',
        solution: [
          'Maximum input: the high level ≈ ' + d.top + ' V ' + (over ? '> ' + absMax + ' V — **over-voltage**, a level shifter is needed.' : '≤ ' + absMax + ' V — safe.'),
          '$NM_H = ' + d.voh + ' - ' + r.vih + ' = ' + sn(nmh) + '\\text{ V}$, $NM_L = ' + r.vil + ' - ' + d.vol + ' = ' + sn(nml) + '\\text{ V}$.',
          'Answer: **' + choices[ans] + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'dynamic-power',
    subcategory: 'logic-families',
    lesson: 'gate-timing',
    title: 'Dynamic power and power–delay product',
    description: 'P = αCV²f; scaling the supply voltage; energy per switching event P·t_pd.',
    difficulty: 2,
    generate(rng) {
      const v = rng.int(0, 2);
      if (v === 0) {
        const a = rng.pick([0.05, 0.1, 0.15, 0.2, 0.25, 0.3]);
        const CpF = rng.pick([20, 50, 100, 200, 400, 800, 1500, 2000]);
        const V = rng.pick([0.9, 1.0, 1.2, 1.8, 2.5, 3.3, 5]);
        // realistic clock rates for each supply: old 5 V logic is slow, low-voltage CMOS is fast
        const fM = rng.pick(V >= 5 ? [8, 10, 16, 25] : V >= 3.3 ? [25, 50, 100] : V >= 2.5 ? [50, 100, 150] : V >= 1.8 ? [100, 200, 300] : [200, 400, 800]);
        const P = a * CpF * 1e-12 * V * V * fM * 1e6;
        const mW = P * 1e3;
        const unit = sig(mW, 3) < 1 ? 'µW' : 'mW';
        const val = sig(unit === 'µW' ? P * 1e6 : mW, 3);
        return {
          type: 'numeric',
          q: 'A CMOS circuit switches a total capacitance of ' + CpF + ' pF with activity factor $\\alpha = ' + a + '$ at ' + fM + ' MHz from a ' + V + ' V supply. What is its dynamic power in ' + unit + '?',
          answer: val,
          unit,
          tolerance: 0.02,
          calc: EL.calc.expr`${a}*${CpF * 1e-12}*${V}^2*${fM * 1e6}`,
          hint: '$P = \\alpha\\,C\\,V_{DD}^2\\,f$ — use base units (F, V, Hz) and convert at the end.',
          solution: ['$P = ' + a + ' \\times ' + CpF + '\\times 10^{-12} \\times ' + V + '^2 \\times ' + fM + '\\times 10^{6}$', '= ' + sig(P, 3) + ' W = **' + val + ' ' + unit + '**.'],
        };
      }
      if (v === 1) {
        let V1;
        let V2;
        do {
          V1 = rng.pick([5, 3.3, 2.5, 1.8, 1.5]);
          V2 = rng.pick([3.3, 2.5, 1.8, 1.2, 1.0, 0.9]);
        } while (V2 >= V1);
        const k = sig((V1 / V2) ** 2, 3);
        return {
          type: 'numeric',
          q: 'A design is moved from a ' + V1 + ' V supply to ' + V2 + ' V with the same capacitance, activity and clock frequency. By what **factor** does its dynamic power fall?',
          answer: k,
          tolerance: 0.02,
          calc: EL.calc.expr`(${V1}/${V2})^2`,
          hint: 'Dynamic power is proportional to $V_{DD}^2$.',
          solution: ['$P_1 / P_2 = (V_1 / V_2)^2 = (' + V1 + ' / ' + V2 + ')^2$', '= **' + k + '** times less power.'],
        };
      }
      const PmW = rng.pick([0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10]);
      const tns = rng.pick([0.2, 0.5, 1, 2, 5, 10]);
      const pJ = sig(PmW * 1e-3 * tns * 1e-9 * 1e12, 3);
      return {
        type: 'numeric',
        q: 'A gate uses an average power of ' + PmW + ' mW and has a propagation delay of ' + tns + ' ns. What is its power–delay product in picojoules?',
        answer: pJ,
        unit: 'pJ',
        tolerance: 0.02,
        calc: EL.calc.expr`${PmW * 1e-3}*${tns * 1e-9}`,
        hint: '$PDP = P \\cdot t_{pd}$; mW × ns = pJ.',
        solution: ['$PDP = ' + PmW + '\\text{ mW} \\times ' + tns + '\\text{ ns}$', '= ' + PmW + ' × ' + tns + ' pJ = **' + pJ + ' pJ**.'],
      };
    },
  });

  EL.exercise({
    id: 'dc-fanout',
    subcategory: 'logic-families',
    lesson: 'gate-timing',
    title: 'DC fan-out from data-sheet currents',
    description: 'Fan-out = the smaller of I_OL/I_IL and I_OH/I_IH (whole inputs only).',
    difficulty: 2,
    generate(rng) {
      const IOL = rng.pick([4, 8, 12, 16, 20, 24]);
      const IIL = rng.pick([0.1, 0.2, 0.4, 0.5, 0.8, 1.0, 1.6]);
      const IOH = rng.pick([0.4, 0.8, 1, 2, 4]);
      const IIHuA = rng.pick([20, 40, 50, 80, 100]);
      const lo = IOL / IIL;
      const hi = IOH / (IIHuA / 1000);
      const F = Math.floor(Math.min(lo, hi) + 1e-9);
      return {
        type: 'numeric',
        q: 'An output can sink $I_{OL} = ' + IOL + '\\text{ mA}$ and source $I_{OH} = ' + IOH + '\\text{ mA}$ while staying within its guaranteed levels. Each input it drives draws $I_{IL} = ' + IIL + '\\text{ mA}$ when low and $I_{IH} = ' + IIHuA + '\\text{ µA}$ when high. How many inputs can it drive (DC fan-out)?',
        answer: F,
        tolerance: 0,
        // both ratios, the smaller one last, rounded down to whole inputs
        calc: (() => {
          const low = { expr: IOL + '/' + IIL, label: 'Low state: $I_{OL} / I_{IL}$' };
          const high = { expr: IOH + 'e-3/' + IIHuA + 'e-6', label: 'High state: $I_{OH} / I_{IH}$' };
          return lo <= hi ? [high, Object.assign(low, { round: 'down' })] : [low, Object.assign(high, { round: 'down' })];
        })(),
        hint: 'Work out how many inputs the output can handle in the low state and in the high state; the smaller number wins. Only whole inputs count.',
        solution: ['Low state: ' + IOL + ' mA / ' + IIL + ' mA = ' + r2(lo) + '.', 'High state: ' + IOH + ' mA / ' + IIHuA + ' µA = ' + r2(hi) + '.', 'Fan-out = the smaller, rounded down: **' + F + '**.'],
      };
    },
  });

  /* ================================================================ programmable logic */

  const LUTFN = [
    { name: 'AND', n: 2, tex: 'A\\,B', f: (a, b) => a & b },
    { name: 'OR', n: 2, tex: 'A + B', f: (a, b) => a | b },
    { name: 'XOR', n: 2, tex: 'A \\oplus B', f: (a, b) => a ^ b },
    { name: 'NAND', n: 2, tex: '\\overline{A\\,B}', f: (a, b) => 1 - (a & b) },
    { name: 'NOR', n: 2, tex: '\\overline{A + B}', f: (a, b) => 1 - (a | b) },
    { name: 'XNOR', n: 2, tex: '\\overline{A \\oplus B}', f: (a, b) => 1 - (a ^ b) },
    { name: 'A·B̄', n: 2, tex: 'A\\,\\overline{B}', f: (a, b) => a & (1 - b) },
    { name: '3-input AND', n: 3, tex: 'A\\,B\\,C', f: (a, b, c) => a & b & c },
    { name: '3-input OR', n: 3, tex: 'A + B + C', f: (a, b, c) => a | b | c },
    { name: 'parity', n: 3, tex: 'A \\oplus B \\oplus C', f: (a, b, c) => a ^ b ^ c },
    { name: 'majority', n: 3, tex: 'AB + AC + BC', f: (a, b, c) => (a & b) | (a & c) | (b & c) },
    { name: 'multiplexer', n: 3, tex: '\\overline{C}A + CB', f: (a, b, c) => (c ? b : a) },
    { name: 'AB + C', n: 3, tex: 'A\\,B + C', f: (a, b, c) => (a & b) | c },
    { name: 'A(B + C)', n: 3, tex: 'A\\,(B + C)', f: (a, b, c) => a & (b | c) },
    { name: 'AB̄ + BC', n: 3, tex: 'A\\,\\overline{B} + B\\,C', f: (a, b, c) => (a & (1 - b)) | (b & c) },
  ];
  const lutInit = (fn) => {
    let v = 0;
    for (let k = 0; k < 1 << fn.n; k++) if (fn.f(k & 1, (k >> 1) & 1, (k >> 2) & 1)) v |= 1 << k;
    return v;
  };

  EL.exercise({
    id: 'lut-contents',
    subcategory: 'logic-families',
    lesson: 'programmable-logic',
    title: 'Look-up table contents',
    description: 'Fill a LUT with a truth table, write its INIT value, or read the output for given inputs.',
    difficulty: 2,
    generate(rng) {
      const v = rng.int(0, 2);
      if (v === 0) {
        const fn = rng.pick(LUTFN);
        const init = lutInit(fn);
        const nbits = 1 << fn.n;
        const addr = fn.n === 2 ? '2B + A' : '4C + 2B + A';
        const ones = [];
        for (let k = 0; k < nbits; k++) if ((init >> k) & 1) ones.push(k);
        const answers = hexForms(init, Math.max(2, nbits / 4)).concat(bitForms(L2.bits(init, nbits))); // a 4-bit INIT may also be typed as a byte: 0x06
        return {
          type: 'text',
          q: 'A ' + fn.n + '-input LUT uses the address ' + addr + ' (A is bit 0), and bit $k$ of its INIT value is the output for address $k$. Give the INIT value in **hexadecimal** for $F = ' + fn.tex + '$.',
          answer: answers,
          calc: { base: 'bin', value: L2.bits(init, nbits), to: 'hex', label: 'Enter the outputs of cells ' + (nbits - 1) + ' … 0 after 0B and read HEX under the result' },
          hint: 'Write the truth table in address order 0 … ' + (nbits - 1) + ', then read the outputs from address ' + (nbits - 1) + ' down to 0 as a binary number.',
          solution: [
            'F = 1 at address' + (ones.length === 1 ? ' ' : 'es ') + (ones.length ? ones.join(', ') : 'none') + '.',
            'Cells ' + (nbits - 1) + ' … 0: ' + code(L2.bits(init, nbits)) + '.',
            'INIT = **0x' + init.toString(16).toUpperCase().padStart(nbits / 4, '0') + '**.',
          ],
        };
      }
      if (v === 1) {
        const init = rng.int(1, 254);
        const a = rng.int(0, 1);
        const b = rng.int(0, 1);
        const c = rng.int(0, 1);
        const k = 4 * c + 2 * b + a;
        const y = (init >> k) & 1;
        const hx = init.toString(16).toUpperCase().padStart(2, '0');
        return {
          type: 'mcq',
          q: 'A 3-input LUT holds INIT = `0x' + hx + '` (bit $k$ = output for address $k = 4C + 2B + A$). What is its output for A = ' + a + ', B = ' + b + ', C = ' + c + '?',
          choices: ['0', '1'],
          fixedOrder: true,
          answer: y,
          hint: 'Find the address first, then pick that bit out of the INIT value written in binary.',
          solution: ['Address $k = 4 \\cdot ' + c + ' + 2 \\cdot ' + b + ' + ' + a + ' = ' + k + '$.', '0x' + hx + ' = ' + code(L2.bits(init, 8)) + ' (bit 7 on the left).', 'Bit ' + k + ' is **' + y + '**.'],
        };
      }
      const two = LUTFN.filter((f) => ['AND', 'OR', 'XOR', 'NAND', 'NOR', 'XNOR'].includes(f.name));
      const fn = rng.pick(two);
      const init = lutInit(fn);
      return {
        type: 'mcq',
        q: 'A 2-input LUT (address $2B + A$, bit $k$ = output for address $k$) holds INIT = `0x' + init.toString(16).toUpperCase() + '`. Which gate does it implement?',
        choices: two.map((f) => f.name),
        answer: two.indexOf(fn),
        hint: 'Write the INIT value as four bits (cell 3 on the left) and read off when the output is 1.',
        solution: ['0x' + init.toString(16).toUpperCase() + ' = ' + code(L2.bits(init, 4)) + ': cells 3, 2, 1, 0 = outputs for (B, A) = 11, 10, 01, 00.', 'That is the truth table of **' + fn.name + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'lut-size',
    subcategory: 'logic-families',
    lesson: 'programmable-logic',
    title: 'LUT sizes and LUT counts',
    description: 'A k-input LUT has 2^k cells and holds any of 2^(2^k) functions; wide functions need trees of LUTs.',
    difficulty: 2,
    generate(rng) {
      const v = rng.int(0, 2);
      if (v === 0) {
        const k = rng.int(3, 7);
        return {
          type: 'numeric',
          q: 'How many memory cells (bits) does a **' + k + '-input** look-up table contain?',
          answer: 2 ** k,
          tolerance: 0,
          calc: EL.calc.expr`2^${k}`,
          hint: 'One cell per row of the truth table.',
          solution: ['A ' + k + '-input truth table has $2^{' + k + '}$ rows, one stored bit each: **' + 2 ** k + '** bits.'],
        };
      }
      if (v === 1) {
        const k = rng.int(2, 5);
        const n = 2 ** (2 ** k);
        const plain = String(n);
        const grouped = (sep) => plain.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
        return {
          type: 'text',
          q: 'How many different Boolean functions can a **' + k + '-input** LUT implement? (Give the exact number, or write it as a power of two, such as 2^20.)',
          calc: EL.calc.expr`2^(2^${k})`,
          answer: Array.from(new Set([plain, grouped(' '), grouped(','), grouped('\u202f'), '2^' + 2 ** k, '2^{' + 2 ** k + '}', '2**' + 2 ** k])),
          hint: 'The LUT has $2^k$ cells, and each can be 0 or 1 independently.',
          solution: ['$2^{' + k + '}$ = ' + 2 ** k + ' cells, each 0 or 1.', 'Number of different contents: $2^{' + 2 ** k + '}$ = **' + n.toLocaleString('en-US') + '**.'],
        };
      }
      const K = rng.pick([4, 6]);
      const n = rng.int(K + 1, K === 4 ? 25 : 40);
      const luts = Math.ceil((n - 1) / (K - 1));
      return {
        type: 'numeric',
        q: cap(art(n)) + ' **' + n + '-input AND** function must be built from **' + K + '-input** LUTs. What is the smallest number of LUTs needed?',
        answer: luts,
        tolerance: 0,
        calc: { expr: '(' + n + '-1)/(' + K + '-1)', round: 'up' },
        hint: 'Each LUT combines up to ' + K + ' signals into one, so it reduces the number of signals by ' + (K - 1) + '. You start with ' + n + ' signals and need 1.',
        solution: ['Each LUT turns ' + K + ' signals into 1: a reduction of ' + (K - 1) + '.', 'From ' + n + ' signals to 1 needs a reduction of ' + (n - 1) + ': $\\lceil ' + (n - 1) + ' / ' + (K - 1) + ' \\rceil$ = **' + luts + '** LUTs.'],
      };
    },
  });

  const POOL3 = [
    [['A', 0], ['B', 0]],
    [['B', 0], ['C', 0]],
    [['A', 0], ['C', 1]],
    [['A', 1], ['C', 0]],
    [['B', 1], ['C', 0]],
    [['A', 0], ['B', 1]],
    [['A', 1], ['B', 0], ['C', 0]],
    [['A', 0], ['B', 0], ['C', 1]],
  ];

  EL.exercise({
    id: 'pla-size',
    subcategory: 'logic-families',
    lesson: 'programmable-logic',
    title: 'PLA and PAL resources',
    description: 'Count crosspoints (2n·p + p·m) and product terms with and without sharing.',
    difficulty: 1,
    generate(rng) {
      const v = rng.int(0, 2);
      if (v < 2) {
        const n = rng.int(3, 12);
        const p = rng.pick([6, 8, 10, 12, 16, 20, 24, 32, 48]);
        const m = rng.int(2, 8);
        const pla = v === 0;
        const ans = pla ? 2 * n * p + p * m : 2 * n * p;
        return {
          type: 'numeric',
          q: 'A ' + (pla ? 'PLA' : 'PAL') + ' has ' + n + ' inputs, ' + p + ' product terms and ' + m + ' outputs. How many **programmable** crosspoints does it have?',
          answer: ans,
          tolerance: 0,
          calc: pla ? EL.calc.expr`2*${n}*${p}+${p}*${m}` : EL.calc.expr`2*${n}*${p}`,
          hint: pla ? 'AND plane: (true + complemented input lines) × products. OR plane: products × outputs. Both are programmable in a PLA.' : 'Only the AND plane of a PAL is programmable: (true + complemented input lines) × products.',
          solution: pla ? ['AND plane: 2 × ' + n + ' × ' + p + ' = ' + 2 * n * p + '.', 'OR plane: ' + p + ' × ' + m + ' = ' + p * m + '.', 'Total: **' + ans + '**.'] : ['AND plane: 2 × ' + n + ' × ' + p + ' = **' + ans + '**.', 'The OR plane of a PAL is fixed, so it adds no programmable crosspoints.'],
        };
      }
      let f1;
      let f2;
      let shared;
      // each sum must be one that cannot be shortened (not AB + A·B̄ = A, not AB + ABC̄ = AB),
      // otherwise the number of products "needed" would be smaller than the number written
      const tight3 = (f) => sopIsTight(f, ['A', 'B', 'C']);
      do {
        f1 = rng.shuffle(POOL3.slice()).slice(0, rng.int(2, 3));
        f2 = rng.shuffle(POOL3.slice()).slice(0, rng.int(2, 3));
        shared = f1.filter((p) => f2.includes(p)).length;
      } while (!tight3(f1) || !tight3(f2) || (shared === f1.length && shared === f2.length) || (rng.bool(0.7) && shared === 0)); // and never twice the same function
      const distinct = new Set(f1.concat(f2)).size;
      const pla = rng.bool();
      const ans = pla ? distinct : f1.length + f2.length;
      return {
        type: 'numeric',
        q: 'How many product terms are needed to implement $F_1 = ' + sopTex(f1) + '$ and $F_2 = ' + sopTex(f2) + '$, exactly as written, in a **' + (pla ? 'PLA' : 'PAL') + '**?',
        answer: ans,
        tolerance: 0,
        calc: pla ? f1.length + '+' + f2.length + '-' + shared : f1.length + '+' + f2.length,
        hint: pla ? 'In a PLA a product can feed several outputs, so count each different product once.' : 'In a PAL every output has its own products, so a product used by both outputs is counted twice.',
        solution: [
          '$F_1$ uses ' + f1.length + ' products, $F_2$ uses ' + f2.length + '; ' + (shared === 0 ? 'none of them appears' : shared === 1 ? 'one of them appears' : shared + ' of them appear') + ' in both.',
          pla ? 'PLA: count distinct products: ' + f1.length + ' + ' + f2.length + ' − ' + shared + ' = **' + ans + '**.' : 'PAL: no sharing: ' + f1.length + ' + ' + f2.length + ' = **' + ans + '**.',
        ],
      };
    },
  });
})();
