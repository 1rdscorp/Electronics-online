/* Practice generators for Digital → Combinational building blocks and Sequential logic. */
(function () {
  'use strict';
  const EL = window.EL;

  const SUBS = '₀₁₂₃₄₅₆₇₈₉';
  const sub = (n) => String(n).split('').map((d) => SUBS[d]).join('');
  const bin = (n, w) => (n >>> 0).toString(2).padStart(w, '0').slice(-w);
  const code = (s) => '`' + s + '`';
  /** Accept a bit string with or without spaces between groups. */
  const bitAnswers = (s) => {
    const out = [s];
    if (s.length > 4) out.push(s.slice(0, s.length - 4) + ' ' + s.slice(-4));
    out.push(s.split('').join(' '));
    return out;
  };
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };

  /* --------------------------------------------------------- multiplexers */
  EL.exercise({
    id: 'mux-output',
    subcategory: 'combinational',
    lesson: 'multiplexers',
    title: 'Output of a multiplexer',
    description: 'Given the data inputs and the select lines of a 4-to-1 or 8-to-1 multiplexer, find the output.',
    difficulty: 1,
    generate(rng) {
      const n = rng.pick([2, 2, 3]); // select lines
      const N = 1 << n;
      const data = Array.from({ length: N }, () => rng.int(0, 1));
      if (data.every((d) => d === data[0])) data[rng.int(0, N - 1)] ^= 1;
      const sel = rng.int(0, N - 1);
      const dStr = data.slice().reverse().join('');
      const sNames = Array.from({ length: n }, (_, i) => 'S' + sub(n - 1 - i)).join('');
      return {
        type: 'numeric',
        q: 'A ' + N + '-to-1 multiplexer has the data inputs D' + sub(N - 1) + '…D' + sub(0) + ' = ' + code(dStr) + ' and the select lines ' + sNames + ' = ' + code(bin(sel, n)) + '. What is the output Y (0 or 1)?',
        answer: data[sel],
        tolerance: 0,
        placeholder: '0 or 1',
        hint: 'Read the select lines as a binary number; the output copies the data input with that number.',
        solution: [
          sNames + ' = ' + bin(sel, n) + '₂ = ' + sel + ', so the multiplexer passes D' + sub(sel) + '.',
          'Counting from the right of ' + code(dStr) + ' (D' + sub(0) + ' is the rightmost bit), D' + sub(sel) + ' = **' + data[sel] + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'mux-select-lines',
    subcategory: 'combinational',
    lesson: 'multiplexers',
    title: 'Select lines and decoder outputs',
    description: 'How many select lines does a multiplexer need, or how many outputs does a decoder have?',
    difficulty: 1,
    generate(rng) {
      if (rng.bool(0.5)) {
        const N = rng.pick([4, 8, 16, 32, 64, 128, 6, 10, 12, 20, 24, 48]);
        const n = Math.ceil(Math.log2(N));
        return {
          type: 'numeric',
          q: 'How many select lines does a multiplexer with **' + N + '** data inputs need?',
          answer: n,
          tolerance: 0,
          placeholder: 'a whole number',
          calc: { expr: 'log(' + N + ')/log(2)', round: 'up' },
          hint: 'n select lines can name 2ⁿ inputs.',
          solution: [
            'We need the smallest n with 2ⁿ ≥ ' + N + '.',
            '2' + String(n - 1).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]) + ' = ' + (1 << (n - 1)) + ' is too small' + ', 2' + String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]) + ' = ' + (1 << n) + ' is enough → **' + n + '** select lines.',
          ],
        };
      }
      const n = rng.int(2, 6);
      return {
        type: 'numeric',
        q: 'A decoder has **' + n + '** input lines. How many output lines does it have?',
        answer: 1 << n,
        tolerance: 0,
        placeholder: 'a whole number',
        calc: EL.calc.expr`2^${n}`,
        hint: 'One output for every possible input code.',
        solution: ['An n-to-2ⁿ decoder has one output per input code.', '2^' + n + ' = **' + (1 << n) + '** outputs.'],
      };
    },
  });

  /* ---------------------------------------------------- decoders, encoders */
  EL.exercise({
    id: 'decoder-active-output',
    subcategory: 'combinational',
    lesson: 'decoders-encoders',
    title: 'Which decoder output is active?',
    description: 'Find the active output of a decoder with enable, with active-high or active-low outputs.',
    difficulty: 1,
    generate(rng) {
      const n = rng.pick([2, 3, 3, 4]);
      const N = 1 << n;
      const a = rng.int(0, N - 1);
      const en = rng.bool(0.85) ? 1 : 0;
      const low = rng.bool(0.4);
      const aNames = Array.from({ length: n }, (_, i) => 'A' + sub(n - 1 - i)).join('');
      const others = rng.shuffle(Array.from({ length: N }, (_, i) => i).filter((i) => i !== a)).slice(0, 2);
      const opts = rng.shuffle([a].concat(others)).map((k) => 'Y' + sub(k));
      const none = 'None — every output is inactive';
      const choices = opts.concat([none]);
      const answer = en ? choices.indexOf('Y' + sub(a)) : choices.length - 1;
      return {
        type: 'mcq',
        fixedOrder: true,
        q: 'A ' + n + '-to-' + N + ' decoder with **active-' + (low ? 'low' : 'high') + '** outputs has its enable input EN = ' + en + ' (EN is active-high) and the inputs ' + aNames + ' = ' + code(bin(a, n)) + '. Which output is active (' + (low ? 'at 0' : 'at 1') + ')?',
        choices,
        answer,
        hint: 'First check the enable; then read the inputs as a binary number.',
        solution: en
          ? [aNames + ' = ' + bin(a, n) + '₂ = ' + a + ', so output Y' + sub(a) + ' is selected.', low ? 'With active-low outputs, Y' + sub(a) + ' is the only output at **0**; all others are 1.' : 'Y' + sub(a) + ' is the only output at **1**.']
          : ['EN = 0 disables the decoder: no output is active, whatever the inputs are (' + (low ? 'all outputs stay at 1' : 'all outputs stay at 0') + ').'],
      };
    },
  });

  EL.exercise({
    id: 'priority-encoder-output',
    subcategory: 'combinational',
    lesson: 'decoders-encoders',
    title: 'Output of a priority encoder',
    description: 'Several request lines are active — what does a priority encoder output?',
    difficulty: 2,
    generate(rng) {
      const n = rng.pick([2, 3]);
      const N = 1 << n;
      let pattern = 0;
      while (pattern === 0) pattern = rng.int(1, (1 << N) - 1);
      // make it interesting: usually more than one active input
      if (rng.bool(0.7)) pattern |= 1 << rng.int(0, N - 1);
      const top = 31 - Math.clz32(pattern);
      const iNames = 'I' + sub(N - 1) + '…I' + sub(0);
      const aNames = Array.from({ length: n }, (_, i) => 'A' + sub(n - 1 - i)).join('');
      const active = Array.from({ length: N }, (_, i) => i).filter((i) => (pattern >> i) & 1);
      return {
        type: 'text',
        q: 'A priority encoder with ' + N + ' inputs gives the **highest-numbered** active input the highest priority. Its inputs are ' + iNames + ' = ' + code(bin(pattern, N)) + ' (active-high). What are its outputs ' + aNames + '? Answer with ' + n + ' bits.',
        answer: bitAnswers(bin(top, n)),
        placeholder: n + ' bits',
        calc: { base: 'dec', value: String(top), to: 'bin', label: 'The number of the highest active input, in binary' },
        hint: 'Find the leftmost 1 in the input pattern and write its index in binary.',
        solution: [
          'Active inputs: ' + active.map((i) => 'I' + sub(i)).join(', ') + '.',
          'The highest-numbered one is I' + sub(top) + ', so the output is ' + top + ' = **' + bin(top, n) + '** (and the valid output V = 1).',
        ],
      };
    },
  });

  EL.exercise({
    id: 'seven-seg-segments',
    subcategory: 'combinational',
    lesson: 'decoders-encoders',
    title: 'Seven-segment patterns',
    description: 'Which segments a–g are lit for a given decimal digit?',
    difficulty: 1,
    generate(rng) {
      const d = rng.int(0, 9);
      const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
      const lit = SEG[d];
      return {
        type: 'multi',
        fixedOrder: true,
        q: 'A BCD-to-seven-segment decoder receives ' + code(bin(d, 4)) + '. Which segments are lit? (a = top, then clockwise b, c, d, e, f; g = middle.) Select all that apply.',
        choices: letters,
        answer: letters.map((l, i) => (lit.indexOf(l) >= 0 ? i : -1)).filter((i) => i >= 0),
        hint: 'Convert the code to a decimal digit and picture how it is drawn with seven bars.',
        solution: [code(bin(d, 4)) + ' is the digit **' + d + '**.', 'It is drawn with the segments **' + lit.split('').join(', ') + '**' + (lit.length === 7 ? ' — all of them.' : ' (dark: ' + letters.filter((l) => lit.indexOf(l) < 0).join(', ') + ').')],
      };
    },
  });

  /* ---------------------------------------------------------------- adders */
  EL.exercise({
    id: 'full-adder-bits',
    subcategory: 'combinational',
    lesson: 'adders',
    title: 'Full adder outputs',
    description: 'Find the sum and carry-out of a full adder for given inputs.',
    difficulty: 1,
    generate(rng) {
      const A = rng.int(0, 1), B = rng.int(0, 1), C = rng.int(0, 1);
      const t = A + B + C;
      const S = t & 1, Co = t >> 1;
      const choices = ['S = 0, Cout = 0', 'S = 1, Cout = 0', 'S = 0, Cout = 1', 'S = 1, Cout = 1'];
      return {
        type: 'mcq',
        fixedOrder: true,
        q: 'A full adder has the inputs A = ' + A + ', B = ' + B + ', C' + 'in = ' + C + '. What are its outputs?',
        choices,
        answer: S + 2 * Co,
        hint: 'Add the three bits as numbers; write the total in binary as (Cout, S).',
        solution: [A + ' + ' + B + ' + ' + C + ' = ' + t + ' = ' + bin(t, 2) + '₂.', 'The low bit is the sum, the high bit the carry: **S = ' + S + ', Cout = ' + Co + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'four-bit-addition',
    subcategory: 'combinational',
    lesson: 'adders',
    title: 'Adding two 4-bit numbers',
    description: 'Add two 4-bit binary numbers with a ripple-carry adder and give the carry-out with the sum.',
    difficulty: 2,
    generate(rng) {
      const A = rng.int(1, 15), B = rng.int(1, 15);
      const t = A + B;
      // the carries C1..C4
      const carries = [];
      let c = 0;
      for (let i = 0; i < 4; i++) {
        const s = ((A >> i) & 1) + ((B >> i) & 1) + c;
        c = s >> 1;
        carries.push(c);
      }
      const r = bin(t, 5);
      return {
        type: 'text',
        q: 'A 4-bit ripple-carry adder adds A = ' + code(bin(A, 4)) + ' and B = ' + code(bin(B, 4)) + ' with C' + sub(0) + ' = 0. Write the 5-bit result C' + sub(4) + 'S' + sub(3) + 'S' + sub(2) + 'S' + sub(1) + 'S' + sub(0) + '.',
        answer: bitAnswers(r),
        placeholder: '5 bits',
        calc: [{ expr: EL.calc.expr`${A}+${B}`, label: 'Check: add the numbers in decimal' }, { base: 'dec', value: String(t), to: 'bin' }],
        hint: 'Add column by column from the right, carrying 1 whenever a column adds up to 2 or 3.',
        solution: [
          'Carries from the right: C' + sub(1) + ' = ' + carries[0] + ', C' + sub(2) + ' = ' + carries[1] + ', C' + sub(3) + ' = ' + carries[2] + ', C' + sub(4) + ' = ' + carries[3] + '.',
          'Result: **' + r.slice(0, 1) + ' ' + r.slice(1) + '** — check: ' + A + ' + ' + B + ' = ' + t + (t > 15 ? ', more than 15, so the carry-out is 1.' : ', which fits in 4 bits, so the carry-out is 0.'),
        ],
      };
    },
  });

  EL.exercise({
    id: 'twos-complement-subtract',
    subcategory: 'combinational',
    lesson: 'adders',
    title: 'Subtracting with an adder',
    description: 'Compute A − B on a 4-bit adder-subtractor (A + B̄ + 1) and give the 4-bit result.',
    difficulty: 2,
    generate(rng) {
      const A = rng.int(0, 15), B = rng.int(1, 15);
      const nb = ~B & 15;
      const tot = A + nb + 1;
      const res = tot & 15, c4 = tot >> 4;
      const signed = res & 8 ? res - 16 : res;
      return {
        type: 'text',
        q: 'A 4-bit adder-subtractor with SUB = 1 computes A − B for A = ' + code(bin(A, 4)) + ' and B = ' + code(bin(B, 4)) + '. What are the four result bits S' + sub(3) + 'S' + sub(2) + 'S' + sub(1) + 'S' + sub(0) + '?',
        answer: bitAnswers(bin(res, 4)),
        placeholder: '4 bits',
        calc: [
          A >= B ? { expr: EL.calc.expr`${A}-${B}`, label: 'Check: subtract in decimal' } : { expr: EL.calc.expr`${A}-${B}+16`, label: 'Check: A − B is negative, so add 2⁴ = 16 for the 4-bit pattern' },
          { base: 'dec', value: String(res), to: 'bin' },
        ],
        hint: 'Invert every bit of B, add it to A, and add 1 through the carry-in.',
        solution: [
          'B̄ = ' + bin(nb, 4) + ', and C' + sub(0) + ' = 1.',
          bin(A, 4) + ' + ' + bin(nb, 4) + ' + 1 = ' + bin(tot, 5) + ' → result bits **' + bin(res, 4) + '**, carry-out C' + sub(4) + ' = ' + c4 + '.',
          c4 ? 'C₄ = 1: no borrow, A ≥ B. Check: ' + A + ' − ' + B + ' = ' + (A - B) + '.'
            : 'C₄ = 0: a borrow was needed (A < B). The true difference is ' + A + ' − ' + B + ' = −' + (B - A) + ', and the four bits hold −' + (B - A) + ' + 16 = ' + res +
              (signed === A - B ? ', which is the two’s-complement code for −' + (B - A) + '.' : '. (−' + (B - A) + ' is below −8, so it has no 4-bit two’s-complement code: the bits are only right modulo 16.)'),
        ],
      };
    },
  });

  /* ------------------------------------------------------------- latches */
  EL.exercise({
    id: 'sr-latch-next',
    subcategory: 'sequential',
    lesson: 'latches',
    title: 'Next state of an SR latch',
    description: 'Given the present state and the inputs of a NOR or NAND SR latch, find what it does.',
    difficulty: 1,
    generate(rng) {
      const nand = rng.bool(0.4);
      const q = rng.int(0, 1);
      const S = rng.int(0, 1), R = rng.int(0, 1); // logical (active) meaning
      // each choice names both outputs, so that the forbidden input (Q = Q̄) has exactly one right answer
      const choices = ['Q = 0 and Q̄ = 1', 'Q = 1 and Q̄ = 0', 'Not allowed — Q and Q̄ are forced to the same value'];
      let answer, why;
      if (S && R) {
        answer = 2;
        why = nand ? 'S̄ = R̄ = 0 forces both NAND outputs to 1, so Q = Q̄ = 1: the forbidden input.' : 'S = R = 1 forces both NOR outputs to 0, so Q = Q̄ = 0: the forbidden input.';
      } else if (S) {
        answer = 1;
        why = 'This is the **set** command, so Q ' + (q ? 'stays' : 'becomes') + ' 1 (and Q̄ is 0).';
      } else if (R) {
        answer = 0;
        why = 'This is the **reset** command, so Q ' + (q ? 'becomes' : 'stays') + ' 0 (and Q̄ is 1).';
      } else {
        answer = q;
        why = 'No input is active, so the latch **holds**: Q stays ' + q + ' and Q̄ stays ' + (1 - q) + '.';
      }
      const inStr = nand ? 'S̄ = ' + (S ? 0 : 1) + ', R̄ = ' + (R ? 0 : 1) : 'S = ' + S + ', R = ' + R;
      return {
        type: 'mcq',
        fixedOrder: true,
        q: 'A **' + (nand ? 'NAND' : 'NOR') + '** SR latch' + (nand ? ' (active-low inputs S̄ and R̄)' : '') + ' holds Q = ' + q + '. Now ' + inStr + ' is applied. What are the outputs once the latch has settled?',
        choices,
        answer,
        hint: nand ? 'The NAND latch’s inputs act when they are 0; 1 on both means hold.' : 'S sets, R resets, neither holds, both is forbidden.',
        solution: [(nand ? 'Active inputs (at 0): ' : 'Active inputs (at 1): ') + ([S ? 'set' : null, R ? 'reset' : null].filter(Boolean).join(' and ') || 'none') + '.', why],
      };
    },
  });

  /* ---------------------------------------------------------- flip-flops */
  EL.exercise({
    id: 'flip-flop-next',
    subcategory: 'sequential',
    lesson: 'flip-flops',
    title: 'Flip-flop outputs over three clock edges',
    description: 'Follow a D, JK or T flip-flop through three active clock edges.',
    difficulty: 2,
    generate(rng) {
      const type = rng.pick(['D', 'JK', 'T']);
      let q = rng.int(0, 1);
      const q0 = q;
      const steps = [];
      const inputs = [];
      const outs = [];
      for (let e = 0; e < 3; e++) {
        let ins, next, why;
        if (type === 'D') {
          const d = rng.int(0, 1);
          ins = 'D = ' + d;
          next = d;
          why = 'Q⁺ = D = ' + d;
        } else if (type === 'T') {
          const t = rng.int(0, 1);
          ins = 'T = ' + t;
          next = t ? q ^ 1 : q;
          why = t ? 'toggle → ' + next : 'hold → ' + next;
        } else {
          const j = rng.int(0, 1), k = rng.int(0, 1);
          ins = 'J = ' + j + ', K = ' + k;
          next = j && k ? q ^ 1 : j ? 1 : k ? 0 : q;
          why = (j && k ? 'toggle' : j ? 'set' : k ? 'reset' : 'hold') + ' → ' + next;
        }
        steps.push('Edge ' + (e + 1) + ' (' + ins + '): ' + why + '.');
        outs.push(next);
        q = next;
        inputs.push(ins);
      }
      const seq = outs.join('');
      return {
        type: 'text',
        q: 'A rising-edge **' + type + '** flip-flop starts with Q = ' + q0 + '. Before each of the next three rising edges its inputs are: ' + inputs.map((s, i) => '(' + (i + 1) + ') ' + s).join('; ') + '. Write Q after edges 1, 2 and 3 as three bits (for example 101).',
        answer: [seq, seq.split('').join(' '), seq.split('').join(',')],
        placeholder: '3 bits',
        hint: type === 'D' ? 'A D flip-flop copies D at each edge.' : type === 'T' ? 'T = 1 toggles, T = 0 holds.' : 'JK: 00 hold, 01 reset, 10 set, 11 toggle.',
        solution: steps.concat(['So Q = **' + seq + '**.']),
      };
    },
  });

  /* ------------------------------------------------------------ counters */
  EL.exercise({
    id: 'counter-after-n',
    subcategory: 'sequential',
    lesson: 'counters',
    title: 'Counter state after n clock pulses',
    description: 'Where does an up or down counter (binary or modulo-N) end up after a number of clock pulses?',
    difficulty: 1,
    generate(rng) {
      const mod = rng.pick([8, 16, 16, 10, 6, 12]);
      const up = rng.bool(0.65);
      const start = rng.int(0, mod - 1);
      const n = rng.int(3, 3 * mod);
      const end = up ? (start + n) % mod : (((start - n) % mod) + mod) % mod;
      const kind = mod === 8 ? '3-bit binary' : mod === 16 ? '4-bit binary' : mod === 10 ? 'BCD (mod-10)' : 'mod-' + mod;
      return {
        type: 'numeric',
        q: 'A ' + kind + ' ' + (up ? 'up' : 'down') + '-counter (it cycles through ' + mod + ' states, 0 to ' + (mod - 1) + ') holds the value ' + start + '. What is its value (in decimal) after ' + n + ' more clock pulses?',
        answer: end,
        tolerance: 0,
        placeholder: 'a whole number',
        calc: (() => {
          const raw = up ? start + n : start - n;
          const W = Math.abs(raw - end) / mod; // whole cycles to take away (up) or add (down)
          const first = { expr: up ? EL.calc.expr`${start}+${n}` : EL.calc.expr`${start}-${n}`, label: up ? 'Count on without wrapping' : 'Count down without wrapping' };
          if (!W) return [first];
          return [first, up ? { expr: EL.calc.expr`Ans-${W}*${mod}`, label: 'Take away ' + W + ' whole cycle' + (W > 1 ? 's' : '') + ' of ' + mod } : { expr: EL.calc.expr`Ans+${W}*${mod}`, label: 'Add ' + W + ' whole cycle' + (W > 1 ? 's' : '') + ' of ' + mod }];
        })(),
        hint: 'Every ' + mod + ' pulses the counter is back where it started, so only the remainder of ' + n + ' ÷ ' + mod + ' matters.',
        solution: [
          n + ' = ' + Math.floor(n / mod) + ' × ' + mod + ' + ' + (n % mod) + ', so the full cycles change nothing and ' + (n % mod) + ' steps remain.',
          (up ? start + ' + ' + (n % mod) : start + ' − ' + (n % mod)) + ' → wrapped into 0…' + (mod - 1) + ': **' + end + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'flipflops-for-modn',
    subcategory: 'sequential',
    lesson: 'counters',
    title: 'Flip-flops needed for a modulo-N counter',
    description: 'Find the smallest number of flip-flops for a counter with a given modulus.',
    difficulty: 1,
    generate(rng) {
      const N = rng.pick([3, 5, 6, 7, 9, 10, 12, 16, 17, 24, 32, 50, 60, 64, 100, 128, 200, 1000]);
      const n = Math.ceil(Math.log2(N));
      const sup = (k) => String(k).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
      return {
        type: 'numeric',
        q: 'What is the smallest number of flip-flops needed to build a **modulo-' + N + '** counter?',
        answer: n,
        tolerance: 0,
        placeholder: 'a whole number',
        calc: { expr: 'log(' + N + ')/log(2)', round: 'up' },
        hint: 'n flip-flops give 2ⁿ different states; you need at least N of them.',
        solution: [
          'Find the smallest n with 2ⁿ ≥ ' + N + '.',
          (n > 1 ? '2' + sup(n - 1) + ' = ' + (1 << (n - 1)) + ' < ' + N + ' ≤ ' : '') + '2' + sup(n) + ' = ' + (1 << n) + ' → **' + n + '** flip-flops' + ((1 << n) > N ? ' (' + ((1 << n) - N) + ' states stay unused).' : '.'),
        ],
      };
    },
  });

  EL.exercise({
    id: 'divide-by-2n-freq',
    subcategory: 'sequential',
    lesson: 'counters',
    title: 'Frequency at a counter output',
    description: 'A binary counter divides by two at every stage: find the frequency at the output of a given stage.',
    difficulty: 1,
    generate(rng, { fmt }) {
      const f = rng.pick([1e3, 8e3, 32768, 1e6, 12e6, 25e6, 50e6, 100e6]);
      const k = rng.int(0, 9);
      const div = 2 ** (k + 1);
      const out = f / div;
      return {
        type: 'numeric',
        q: 'A free-running binary counter is clocked at ' + fmt(f, 'Hz', { digits: 5 }) + '. What is the frequency of its output Q' + sub(k) + ' (Q' + sub(0) + ' is the first stage)?',
        answer: out,
        unit: 'Hz',
        tolerance: 0.01,
        calc: EL.calc.expr`${f}/2^${k + 1}`,
        hint: 'Each stage halves the frequency: Q₀ = f/2, Q₁ = f/4, …',
        solution: ['Q' + sub(k) + ' is stage number ' + (k + 1) + ', so it divides by 2^' + (k + 1) + ' = ' + div + '.', 'f = ' + fmt(f, 'Hz', { digits: 5 }) + ' / ' + div + ' = **' + fmt(out, 'Hz', { digits: 4 }) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'ripple-delay',
    subcategory: 'sequential',
    lesson: 'counters',
    title: 'Settling time of a ripple counter',
    description: 'Worst-case time for an n-bit ripple counter to settle after a clock edge.',
    difficulty: 2,
    generate(rng, { fmt }) {
      const n = rng.pick([4, 6, 8, 10, 12, 16]);
      const t = rng.pick([2, 3, 5, 8, 10, 12, 15, 20]) * 1e-9;
      const total = n * t;
      return {
        type: 'numeric',
        q: (n === 8 ? 'An ' : 'A ') + n + '-bit ripple counter uses flip-flops with a clock-to-Q delay of ' + fmt(t, 's') + '. What is the worst-case time after a clock edge until all outputs are correct?',
        answer: total,
        unit: 's',
        tolerance: 0.01,
        calc: EL.calc.expr`${n}*${t}`,
        hint: 'In the worst case (for example …0111 → …1000 or all ones → all zeros) the change has to pass every flip-flop one after the other.',
        solution: ['The change ripples through all ' + n + ' flip-flops, each adding ' + fmt(t, 's') + '.', n + ' × ' + fmt(t, 's') + ' = **' + fmt(total, 's') + '**.'],
      };
    },
  });
})();
