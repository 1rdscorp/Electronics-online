/* Practice generators: comparators and code converters, registers and shift registers, sequential timing. */
(function () {
  'use strict';
  const EL = window.EL;

  const SUBS = '₀₁₂₃₄₅₆₇₈₉';
  const sub = (n) => String(n).split('').map((d) => SUBS[d]).join('');
  const bin = (n, w) => (n >>> 0).toString(2).padStart(w, '0').slice(-w);
  const code = (s) => '`' + s + '`';
  /** Accept a bit string with or without spaces. */
  const bitAnswers = (s) => {
    const out = [s, s.split('').join(' ')];
    if (s.length > 4) out.push(s.slice(0, s.length - 4) + ' ' + s.slice(-4));
    if (s.length === 8) out.push(s.slice(0, 4) + ' ' + s.slice(4));
    return Array.from(new Set(out));
  };
  const art = (n) => ([8, 11, 18, 80].includes(n) ? 'An' : 'A');
  const ord = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
  const r1 = (v) => Math.round(v * 10) / 10;
  const r2 = (v) => Math.round(v * 100) / 100;
  /** A number of ns as text, e.g. 0.3 ns or −1.25 ns. */
  const nsT = (v) => String(r2(v)).replace('-', '−') + ' ns';
  const fmtHz = (f) => EL.util.fmt(f, 'Hz', { digits: 3 });
  const fmtS = (t) => EL.util.fmt(t, 's', { digits: 3 });
  /** A large plain number for a solution line: 500, 40 000, 6.98 × 10⁹. */
  const big = (v) => {
    if (v < 1e6) return EL.util.group(EL.util.sig(v, 3));
    let e = Math.floor(Math.log10(v));
    let m = Number((v / Math.pow(10, e)).toPrecision(3));
    if (m >= 10) {
      m /= 10;
      e++;
    }
    return m + ' × 10' + EL.util.sup(e);
  };

  /* ================================================================= comparators */
  EL.exercise({
    id: 'comparator-output',
    subcategory: 'combinational',
    lesson: 'comparators-digital',
    title: 'Output of a magnitude comparator',
    description: 'Given two 4-bit or 8-bit numbers, decide which comparator output (A > B, A = B, A < B) is active and which bit decides it.',
    difficulty: 1,
    generate(rng) {
      const n = rng.pick([4, 4, 8]);
      const A = rng.int(0, (1 << n) - 1);
      let B;
      let k = -1; // deciding bit
      if (rng.bool(0.15)) B = A;
      else {
        k = rng.int(0, n - 1);
        const above = A & ~((1 << (k + 1)) - 1); // bits above k copied from A
        const bitK = ((A >> k) & 1) ^ 1;
        const below = rng.int(0, (1 << k) - 1);
        B = above | (bitK << k) | below;
      }
      const choices = ['A > B', 'A = B', 'A < B'];
      const answer = A > B ? 0 : A === B ? 1 : 2;
      const solution = ['Compare from the most significant bit (bit ' + (n - 1) + ') downwards: A = ' + code(bin(A, n)) + ', B = ' + code(bin(B, n)) + '.'];
      if (k < 0) solution.push('Every bit pair is equal, so every $x_i = 1$ and **A = B** (' + A + ' = ' + B + ').');
      else {
        if (k === n - 2) solution.push('Bit ' + (n - 1) + ' is the same in both numbers ($x_' + (n - 1) + ' = 1$), so the decision passes down to bit ' + k + '.');
        else if (k < n - 1) solution.push('Bits ' + (n - 1) + ' to ' + (k + 1) + ' are equal ($x_i = 1$), so the decision passes down to bit ' + k + '.');
        solution.push('Bit ' + k + ' is the first position where the numbers differ: A' + sub(k) + ' = ' + ((A >> k) & 1) + ', B' + sub(k) + ' = ' + ((B >> k) & 1) + '. The number with the 1 there is larger, whatever the lower bits are.');
        solution.push('So **' + choices[answer] + '** (' + A + (answer === 0 ? ' > ' : ' < ') + B + ').');
      }
      return {
        type: 'mcq',
        fixedOrder: true,
        q: art(n) + ' ' + n + '-bit magnitude comparator receives A = ' + code(bin(A, n)) + ' and B = ' + code(bin(B, n)) + '. Which output is 1?',
        choices,
        answer,
        hint: 'Find the most significant bit position where A and B differ.',
        solution,
      };
    },
  });

  EL.exercise({
    id: 'comparator-size',
    subcategory: 'combinational',
    lesson: 'comparators-digital',
    title: 'Sizing a comparator',
    description: 'How many 2-input gates does an equality comparator need, or how many comparator chips must be cascaded for wide numbers?',
    difficulty: 1,
    generate(rng) {
      if (rng.bool(0.6)) {
        const k = rng.pick([4, 4, 4, 8]);
        let n = rng.int(5, 64);
        if (n === k) n++;
        const chips = Math.ceil(n / k);
        return {
          type: 'numeric',
          q: 'Comparator chips that each compare **' + k + '-bit** numbers are cascaded through their “>, =, <” inputs. How many chips are needed to compare two **' + n + '-bit** numbers?',
          answer: chips,
          tolerance: 0,
          calc: { expr: n + '/' + k, round: 'up' },
          hint: 'Each chip handles ' + k + ' bits; a partly used chip still counts (unused inputs are tied equal, e.g. to 0).',
          solution: [n + ' ÷ ' + k + ' = ' + r2(n / k) + ', rounded up: ⌈' + n + '/' + k + '⌉ = **' + chips + '** chips.', n % k ? 'The top chip has ' + (k - (n % k)) + ' unused bit pairs; tie both A and B inputs of those to 0 so that they always compare equal.' : 'Every chip is fully used.'],
        };
      }
      const n = rng.int(3, 32);
      return {
        type: 'numeric',
        q: 'An equality comparator for two **' + n + '-bit** numbers is built only from 2-input gates: XNOR gates that test the bit pairs, and AND gates that combine their outputs into the single output A = B. How many gates does it need **in all**?',
        answer: 2 * n - 1,
        tolerance: 0,
        calc: EL.calc.expr`${n}+${n}-1`,
        hint: 'One XNOR gate tests one pair of bits. Every 2-input AND gate turns two signals into one.',
        solution: [
          'Each bit position needs its own equality test $x_i = \\overline{A_i \\oplus B_i}$: **' + n + '** XNOR gates.',
          'Their ' + n + ' outputs must all be 1. Each 2-input AND gate reduces the number of signals by one, so going from ' + n + ' signals to 1 takes ' + n + ' − 1 = **' + (n - 1) + '** AND gates (one ' + n + '-input AND gate would do the same job).',
          'In all: ' + n + ' + ' + (n - 1) + ' = **' + (2 * n - 1) + '** gates.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'gray-code-convert',
    subcategory: 'combinational',
    lesson: 'comparators-digital',
    title: 'Binary ↔ Gray code conversion',
    description: 'Convert a binary number to Gray code with XOR gates, or a Gray-code word back to binary.',
    difficulty: 2,
    generate(rng) {
      const n = rng.int(4, 8);
      const toGray = rng.bool(0.5);
      const v = rng.int(1, (1 << n) - 1);
      const g = v ^ (v >> 1);
      const bits = (x) => bin(x, n).split('').map(Number); // MSB first
      const solution = [];
      if (toGray) {
        const b = bits(v);
        solution.push('Copy the top bit: G' + sub(n - 1) + ' = B' + sub(n - 1) + ' = ' + b[0] + '.');
        const parts = [];
        for (let i = 1; i < n; i++) parts.push('G' + sub(n - 1 - i) + ' = ' + b[i - 1] + ' ⊕ ' + b[i] + ' = ' + (b[i - 1] ^ b[i]));
        solution.push('Each other bit is the XOR of neighbouring binary bits: ' + parts.join(', ') + '.');
        solution.push('Gray code: **' + bin(g, n) + '**.');
        return {
          type: 'text',
          q: 'Convert the ' + n + '-bit binary number ' + code(bin(v, n)) + ' to Gray code. (Write all ' + n + ' bits.)',
          answer: bitAnswers(bin(g, n)),
          hint: 'G of the top bit = B of the top bit; every other Gᵢ = Bᵢ₊₁ ⊕ Bᵢ.',
          solution,
        };
      }
      const gb = bits(g);
      const b = bits(v);
      solution.push('Copy the top bit: B' + sub(n - 1) + ' = G' + sub(n - 1) + ' = ' + gb[0] + '.');
      const parts = [];
      for (let i = 1; i < n; i++) parts.push('B' + sub(n - 1 - i) + ' = ' + b[i - 1] + ' ⊕ ' + gb[i] + ' = ' + b[i]);
      solution.push('Work downwards, each binary bit = the binary bit above it ⊕ the Gray bit: ' + parts.join(', ') + '.');
      solution.push('Binary: **' + bin(v, n) + '** (' + v + ').');
      return {
        type: 'text',
        q: 'The Gray-code word ' + code(bin(g, n)) + ' (' + n + ' bits) comes from a position encoder. Convert it to binary. (Write all ' + n + ' bits.)',
        answer: bitAnswers(bin(v, n)),
        hint: 'Bₙ₋₁ = Gₙ₋₁; then each Bᵢ = Bᵢ₊₁ ⊕ Gᵢ, working from the top bit down.',
        solution,
      };
    },
  });

  /* ================================================================= shift registers */
  EL.exercise({
    id: 'shift-register-contents',
    subcategory: 'sequential',
    lesson: 'shift-registers',
    title: 'Shift register contents after n clocks',
    description: 'Trace a 4-bit or 8-bit shift register, shifting left or right, as serial bits arrive.',
    difficulty: 1,
    generate(rng) {
      const n = rng.pick([4, 4, 8]);
      const right = rng.bool(0.6);
      let q = rng.int(0, (1 << n) - 1);
      const m = rng.int(2, n === 4 ? 5 : 6);
      const ser = Array.from({ length: m }, () => rng.int(0, 1));
      const names = 'Q' + sub(n - 1) + '…Q' + sub(0);
      const steps = [];
      const q0 = q;
      ser.forEach((s, i) => {
        q = right ? (s << (n - 1)) | (q >> 1) : ((q << 1) | s) & ((1 << n) - 1);
        steps.push('Edge ' + (i + 1) + ' (serial in ' + s + '): ' + code(bin(q, n)));
      });
      return {
        type: 'text',
        q: art(n) + ' ' + n + '-bit shift register holds ' + names + ' = ' + code(bin(q0, n)) + '. It shifts **' + (right ? 'right' : 'left') + '** (the serial input enters ' + (right ? 'Q' + sub(n - 1) : 'Q' + sub(0)) + '). Before each of the next ' + m + ' clock edges the serial input is ' + ser.join(', ') + ' (in that order). What does the register hold after the ' + ord(m) + ' edge? (Write ' + names + '.)',
        answer: bitAnswers(bin(q, n)),
        hint: 'At every edge each bit moves one place ' + (right ? 'towards Q₀' : 'towards Q' + sub(n - 1)) + '; the serial bit fills the empty end and the bit at the far end drops out.',
        solution: steps.concat(['Contents: **' + bin(q, n) + '**.']),
      };
    },
  });

  EL.exercise({
    id: 'serial-transfer-time',
    subcategory: 'sequential',
    lesson: 'shift-registers',
    title: 'Serial transfer time',
    description: 'How long does it take to shift a word or a block of data through a serial link, one bit per clock?',
    difficulty: 1,
    generate(rng) {
      const fs = [[100e3, '100 kHz'], [400e3, '400 kHz'], [1e6, '1 MHz'], [2e6, '2 MHz'], [5e6, '5 MHz'], [10e6, '10 MHz'], [25e6, '25 MHz'], [50e6, '50 MHz']];
      const [f, fT] = rng.pick(fs);
      if (rng.bool(0.6)) {
        const n = rng.pick([8, 12, 16, 24, 32, 48, 64]);
        const t = n / f;
        return {
          type: 'numeric',
          q: 'A PISO register sends a **' + n + '-bit** word to a SIPO register over one data wire, one bit per clock. The shift clock is **' + fT + '**. How long does the transfer take (ignore the load edge)?',
          answer: t,
          unit: 's',
          tolerance: 0.01,
          calc: EL.calc.expr`${n}/${f}`,
          hint: 'One bit per clock period, T = 1/f.',
          solution: ['One bit takes one clock period: T = 1 / ' + fT + ' = ' + fmtS(1 / f) + '.', 't = n / f = ' + n + ' / ' + fT + ' = **' + fmtS(t) + '**.'],
        };
      }
      const bytes = rng.pick([16, 64, 128, 256, 512, 1024, 4096]);
      const t = (bytes * 8) / f;
      return {
        type: 'numeric',
        q: 'A microcontroller reads **' + bytes + ' bytes** from a memory chip over a serial link that moves one bit per clock at **' + fT + '** (ignore command bytes and gaps). How long does it take?',
        answer: t,
        unit: 's',
        tolerance: 0.01,
        calc: EL.calc.expr`${bytes}*8/${f}`,
        hint: 'Count the bits first: 8 bits per byte.',
        solution: [bytes + ' bytes × 8 = ' + bytes * 8 + ' bits.', 't = ' + bytes * 8 + ' / ' + fT + ' = **' + fmtS(t) + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'ring-johnson-counter',
    subcategory: 'sequential',
    lesson: 'shift-registers',
    title: 'Ring and Johnson counters',
    description: 'States, flip-flops, unused states and output frequency of ring and Johnson counters.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.int(0, 3);
      const johnson = rng.bool(0.6);
      const name = johnson ? 'Johnson (twisted-ring) counter' : 'ring counter';
      if (kind === 3) {
        const n = rng.int(3, 8);
        const N = johnson ? 2 * n : n;
        const all = 1 << n;
        return {
          type: 'numeric',
          q: 'A ' + name + ' is built from **' + n + '** flip-flops. How many of the $2^{' + n + '}$ bit patterns that the flip-flops can hold are **not** part of its counting cycle?',
          answer: all - N,
          tolerance: 0,
          calc: johnson ? EL.calc.expr`2^${n}-2*${n}` : EL.calc.expr`2^${n}-${n}`,
          hint: 'Count the states of the cycle first: ' + (johnson ? '2n for a Johnson counter.' : 'n for a ring counter.'),
          solution: [
            n + ' flip-flops can hold $2^{' + n + '}$ = ' + all + ' different patterns.',
            'The counting cycle uses ' + (johnson ? '2 × ' + n + ' = ' + N : 'only ' + N + ' (one for each position of the single 1)') + ' of them.',
            all + ' − ' + N + ' = **' + (all - N) + '** unused patterns. If noise or power-up puts the counter into one of them it never returns to the proper cycle by itself, so real designs reset the counter or add a self-correcting gate.',
          ],
        };
      }
      if (kind === 0) {
        const n = rng.int(3, 10);
        const N = johnson ? 2 * n : n;
        return {
          type: 'numeric',
          q: 'A ' + name + ' is built from **' + n + '** flip-flops. How many states does its counting cycle have?',
          answer: N,
          tolerance: 0,
          calc: johnson ? EL.calc.expr`2*${n}` : undefined,
          hint: johnson ? 'The register fills with 1s, then empties again.' : 'A single 1 walks round the ring.',
          solution: johnson ? ['A Johnson counter has 2n states: it takes n clocks to fill with 1s and n clocks to fill with 0s.', '2 × ' + n + ' = **' + N + '** states.'] : ['A ring counter has one state per flip-flop: the single 1 can sit in any of the n stages.', '**' + N + '** states.'],
        };
      }
      if (kind === 1) {
        const n = rng.int(3, 12);
        const N = johnson ? 2 * n : n;
        return {
          type: 'numeric',
          q: 'You need a counter with **' + N + '** states and want to use a ' + name + '. How many flip-flops does it need?',
          answer: n,
          tolerance: 0,
          calc: johnson ? EL.calc.expr`${N}/2` : undefined,
          hint: johnson ? 'A Johnson counter with n flip-flops has 2n states.' : 'A ring counter with n flip-flops has n states.',
          solution: johnson ? [N + ' states = 2n → n = ' + N + ' / 2 = **' + n + '** flip-flops.', 'A binary counter would need only ' + Math.ceil(Math.log2(N)) + ', but each Johnson state is decoded with one 2-input AND gate and the outputs never glitch.'] : ['n flip-flops give n states, so **' + n + '** flip-flops.', 'A binary counter would need only ' + Math.ceil(Math.log2(N)) + ', but a ring counter needs no decoder at all.'],
        };
      }
      const n = rng.int(3, 8);
      const [f, fT] = rng.pick([[1e6, '1 MHz'], [4e6, '4 MHz'], [10e6, '10 MHz'], [12e6, '12 MHz'], [16e6, '16 MHz'], [48e6, '48 MHz'], [100e6, '100 MHz']]);
      const N = johnson ? 2 * n : n;
      return {
        type: 'numeric',
        q: art(n) + ' ' + n + '-stage ' + name + ' runs from a **' + fT + '** clock. What is the frequency of the ' + (johnson ? 'square wave at any one flip-flop output' : 'pulses at any one flip-flop output (each output is high for one clock in every cycle)') + '?',
        answer: f / N,
        unit: 'Hz',
        tolerance: 0.01,
        calc: johnson ? EL.calc.expr`${f}/(2*${n})` : EL.calc.expr`${f}/${n}`,
        hint: 'Each output repeats once per counting cycle.',
        solution: ['The counting cycle has ' + N + ' states, so every output pattern repeats every ' + N + ' clocks.', 'f = ' + fT + ' / ' + N + ' = **' + fmtHz(f / N) + '**.' + (johnson ? ' (High for ' + n + ' clocks and low for ' + n + ': a 50 % square wave.)' : ' (A narrow pulse: high for 1 clock out of ' + N + '.)')],
      };
    },
  });

  // Maximal-length taps (stages counted from 1 at the input end; the new bit enters stage 1)
  const TAPS = { 3: [3, 2], 4: [4, 3], 5: [5, 3], 6: [6, 5], 7: [7, 6] };
  EL.exercise({
    id: 'lfsr-next-state',
    subcategory: 'sequential',
    lesson: 'shift-registers',
    title: 'Next states of an LFSR',
    description: 'Step a linear-feedback shift register by one to three clocks.',
    difficulty: 2,
    generate(rng) {
      const n = rng.int(3, 7);
      const taps = TAPS[n];
      let st = Array.from({ length: n }, () => rng.int(0, 1));
      if (st.every((b) => b === 0)) st[rng.int(0, n - 1)] = 1;
      const k = rng.int(1, 3);
      const start = st.join('');
      const steps = [];
      for (let c = 0; c < k; c++) {
        const fb = taps.reduce((a, t) => a ^ st[t - 1], 0);
        const expr = taps.map((t) => 's' + sub(t)).join(' ⊕ ') + ' = ' + taps.map((t) => st[t - 1]).join(' ⊕ ') + ' = ' + fb;
        st = [fb].concat(st.slice(0, n - 1));
        steps.push('Clock ' + (c + 1) + ': new bit ' + expr + '; shift → ' + code(st.join('')));
      }
      const end = st.join('');
      return {
        type: 'text',
        q: art(n) + ' ' + n + '-stage LFSR has stages s' + sub(1) + '…s' + sub(n) + '. At each clock every stage takes the bit of the stage before it, and s' + sub(1) + ' takes ' + taps.map((t) => 's' + sub(t)).join(' ⊕ ') + '. It holds s' + sub(1) + '…s' + sub(n) + ' = ' + code(start) + '. What does it hold after **' + k + '** clock' + (k > 1 ? 's' : '') + '? (Write s' + sub(1) + '…s' + sub(n) + '.)',
        answer: bitAnswers(end),
        hint: 'Compute the XOR of the tapped stages from the present state first, then shift everything one place and put the new bit into s₁.',
        solution: steps.concat(['Result: **' + end + '**.']),
      };
    },
  });

  /* ================================================================= timing */
  EL.exercise({
    id: 'fmax-from-timing',
    subcategory: 'sequential',
    lesson: 'sequential-timing',
    title: 'Maximum clock frequency of a path',
    description: 'Find the minimum clock period and f_max of a register-to-register path from t_cq, the logic delay, t_su and (sometimes) clock skew.',
    difficulty: 2,
    generate(rng) {
      const tcq = r1(rng.range(0.2, 1.5, 0.1));
      const tl = r1(rng.range(1, 12, 0.1));
      const tsu = r1(rng.range(0.1, 1.0, 0.1));
      const useSkew = rng.bool(0.35);
      const skew = useSkew ? r1(rng.range(-0.8, 0.8, 0.1)) || 0.3 : 0;
      const Tmin = r2(tcq + tl + tsu - skew);
      const f = 1e9 / Tmin;
      const sk = useSkew ? (skew > 0 ? ' The clock reaches the capturing flip-flop **' + nsT(skew) + ' later** than the launching one.' : ' The clock reaches the capturing flip-flop **' + nsT(-skew) + ' earlier** than the launching one.') : '';
      return {
        type: 'numeric',
        q: 'A register-to-register path has $t_{cq} = ' + tcq + '\\text{ ns}$, a slowest logic path of $' + tl + '\\text{ ns}$ and $t_{su} = ' + tsu + '\\text{ ns}$.' + sk + ' What is the maximum clock frequency?',
        answer: f,
        unit: 'Hz',
        tolerance: 0.01,
        calc: [
          { expr: EL.calc.expr`${tcq}+${tl}+${tsu}` + (useSkew ? EL.calc.expr`-${skew}` : ''), label: '$T_{min}$ in ns' },
          { expr: '1/(Ans*1e-9)', label: '$f_{max} = 1/T_{min}$ (ns → s with ×10⁻⁹)' },
        ],
        hint: useSkew ? 'T ≥ t_cq + t_logic + t_su − t_skew, with t_skew positive when the capturing clock is late.' : 'The period must hold t_cq + t_logic + t_su.',
        solution: [
          useSkew
            ? 'T_min = t_cq + t_logic,max + t_su − t_skew = ' + tcq + ' + ' + tl + ' + ' + tsu + ' − (' + nsT(skew) + ') = ' + nsT(Tmin) + '.'
            : 'T_min = t_cq + t_logic,max + t_su = ' + tcq + ' + ' + tl + ' + ' + tsu + ' = ' + nsT(Tmin) + '.',
          'f_max = 1 / T_min = 1 / ' + nsT(Tmin) + ' = **' + fmtHz(f) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'setup-slack',
    subcategory: 'sequential',
    lesson: 'sequential-timing',
    title: 'Setup slack at a given clock frequency',
    description: 'Compute the setup slack of a path at a given clock frequency and decide whether it meets timing.',
    difficulty: 2,
    generate(rng) {
      const [f, fT] = rng.pick([[50e6, '50 MHz'], [100e6, '100 MHz'], [125e6, '125 MHz'], [150e6, '150 MHz'], [200e6, '200 MHz'], [250e6, '250 MHz'], [80e6, '80 MHz']]);
      const T = 1e9 / f;
      const tcq = r1(rng.range(0.2, 1.2, 0.1));
      const tsu = r1(rng.range(0.1, 0.8, 0.1));
      let skew = rng.bool(0.3) ? r1(rng.range(-0.6, 0.6, 0.1)) : 0;
      // logic delay chosen so that the slack lands between −1.5 and +2.5 ns and at least 0.5 ns from 0,
      // so an answer rounded to 0.01 ns is always within the 2 % tolerance
      let slack;
      let tl;
      for (let i = 0; i < 40; i++) {
        tl = r1(T - tcq - tsu + skew - rng.range(-1.5, 2.5, 0.1));
        if (tl < 0.3) tl = 0.3;
        slack = r2(T + skew - tcq - tl - tsu);
        if (Math.abs(slack) >= 0.5) break;
        if (i > 20) skew = 0;
      }
      if (Math.abs(slack) < 0.5) {
        tl = Math.max(0.3, r1(tl - 1));
        slack = r2(T + skew - tcq - tl - tsu);
      }
      const sk = skew ? (skew > 0 ? ' The capturing flip-flop’s clock arrives **' + nsT(skew) + ' later** than the launching one’s.' : ' The capturing flip-flop’s clock arrives **' + nsT(-skew) + ' earlier** than the launching one’s.') : '';
      return {
        type: 'numeric',
        q: 'A design is clocked at **' + fT + '**. One path has $t_{cq} = ' + tcq + '\\text{ ns}$, $t_{logic,max} = ' + tl + '\\text{ ns}$ and $t_{su} = ' + tsu + '\\text{ ns}$.' + sk + ' What is the setup slack (negative if the path fails)?',
        answer: T + skew - tcq - tl - tsu,
        unit: 'ns',
        tolerance: 0.02,
        calc: [
          { expr: EL.calc.expr`1000/${f / 1e6}`, label: 'T in ns = 1000 / f in MHz' },
          { expr: 'Ans' + (skew ? EL.calc.expr`+${skew}` : '') + EL.calc.expr`-(${tcq}+${tl}+${tsu})`, label: 'Slack in ns' },
        ],
        hint: 'Slack = T + t_skew − (t_cq + t_logic,max + t_su), with T = 1/f.',
        solution: [
          'T = 1 / ' + fT + ' = ' + nsT(T) + '.',
          'Slack = ' + nsT(T) + (skew ? ' + (' + nsT(skew) + ')' : '') + ' − (' + tcq + ' + ' + tl + ' + ' + tsu + ') ns = **' + nsT(slack) + '**.',
          slack >= 0 ? 'Positive: the path meets timing with ' + nsT(slack) + ' to spare.' : 'Negative: the data arrives ' + nsT(-slack) + ' too late — a setup violation at this frequency.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'hold-check',
    subcategory: 'sequential',
    lesson: 'sequential-timing',
    title: 'Hold slack with clock skew',
    description: 'Compute the hold slack of a short path, including clock skew, and decide whether it is safe.',
    difficulty: 2,
    generate(rng) {
      let tcq, tl, th, skew, slack;
      for (let i = 0; i < 30; i++) {
        tcq = r1(rng.range(0.1, 0.8, 0.1));
        tl = rng.bool(0.35) ? 0 : r1(rng.range(0.1, 1.5, 0.1));
        th = r1(rng.range(0, 0.5, 0.1));
        skew = r1(rng.range(-0.5, 1.5, 0.1));
        slack = r2(tcq + tl - th - skew);
        if (Math.abs(slack) >= 0.05) break;
      }
      const path = tl === 0 ? 'The flip-flops are connected directly, with no logic between them (as in a shift register).' : 'The fastest logic path between them takes $' + tl + '\\text{ ns}$.';
      const sk = skew === 0 ? 'Both flip-flops see the clock edge at the same time.' : skew > 0 ? 'The clock reaches the capturing flip-flop **' + nsT(skew) + ' later** than the launching flip-flop.' : 'The clock reaches the capturing flip-flop **' + nsT(-skew) + ' earlier** than the launching flip-flop.';
      return {
        type: 'numeric',
        q: 'Two flip-flops have $t_{cq,min} = ' + tcq + '\\text{ ns}$ and hold time $t_h = ' + th + '\\text{ ns}$. ' + path + ' ' + sk + ' What is the hold slack (negative if the hold check fails)?',
        answer: slack,
        unit: 'ns',
        tolerance: 0.02,
        calc: { expr: EL.calc.expr`${tcq}` + (tl ? EL.calc.expr`+${tl}` : '') + EL.calc.expr`-${th}` + (skew ? EL.calc.expr`-${skew}` : '') }, // in ns
        hint: 'Hold slack = t_cq,min + t_logic,min − t_h − t_skew. The clock period plays no part.',
        solution: [
          'Hold slack = ' + tcq + ' + ' + tl + ' − ' + th + ' − (' + nsT(skew) + ') = **' + nsT(slack) + '**.',
          slack >= 0 ? 'Positive: the new data arrives safely after the hold window has closed.' : 'Negative: new data reaches the capturing flip-flop while it still needs its old input — a hold violation at **every** clock frequency. Add delay to the short path or reduce the skew.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'synchronizer-mtbf',
    subcategory: 'sequential',
    lesson: 'sequential-timing',
    title: 'Synchronizer MTBF',
    description: 'Use MTBF = e^(t_r/τ) / (T_w · f_clk · f_data) for a single flip-flop, or find how much extra resolution time multiplies the MTBF by a given factor.',
    difficulty: 3,
    generate(rng) {
      const tau = rng.pick([0.1, 0.15, 0.2, 0.25, 0.3]); // ns
      if (rng.bool(0.5)) {
        const Tw = rng.pick([0.05, 0.1, 0.2]); // ns
        const [fc, fcT] = rng.pick([[50e6, '50 MHz'], [100e6, '100 MHz'], [200e6, '200 MHz']]);
        const [fd, fdT] = rng.pick([[1e4, '10 kHz'], [1e5, '100 kHz'], [1e6, '1 MHz']]);
        const fdQ = { 1e4: '10 000', 1e5: '100 000', 1e6: '1 000 000' }[fd];
        const den = Tw * 1e-9 * fc * fd;
        // choose t_r so that the MTBF lies between about 30 s and 3 × 10^5 s
        let tr = 0, m = 0;
        for (let u = rng.range(0, 4, 0.1); tr < 0.3; u += 0.5) {
          tr = r1(tau * Math.log(den * Math.pow(10, u) * 30));
        }
        m = Math.exp(tr / tau) / den;
        return {
          type: 'numeric',
          q: 'A flip-flop samples an asynchronous input that changes about **' + fdQ + ' times per second**. The clock is **' + fcT + '**, the flip-flop has $T_w = ' + Tw + '\\text{ ns}$ and $\\tau = ' + tau + '\\text{ ns}$, and the logic after it leaves $t_r = ' + tr + '\\text{ ns}$ for resolving. What is the MTBF?',
          answer: m,
          unit: 's',
          tolerance: 0.03,
          calc: EL.calc.expr`exp(${tr}/${tau})/(${Tw * 1e-9}*${fc}*${fd})`,
          hint: 'MTBF = e^(t_r/τ) / (T_w · f_clk · f_data). Keep all times in seconds.',
          solution: [
            'T_w · f_clk · f_data = ' + Tw + ' ns × ' + fcT + ' × ' + fdT + ' = ' + big(den) + ' per second.',
            'e^(t_r/τ) = e^(' + tr + '/' + tau + ') = e^' + r2(tr / tau) + ' ≈ ' + big(Math.exp(tr / tau)) + '.',
            'MTBF = ' + big(Math.exp(tr / tau)) + ' / ' + big(den) + ' ≈ **' + fmtS(m) + '**' + (m >= 60 ? ' (' + EL.regKit.human(m) + ')' : '') + (m < 3600 ? ' — far too short for a real product; add a second flip-flop.' : ' — still only hours or days, where a product needs many years; a second flip-flop provides them.'),
          ],
        };
      }
      const k = rng.int(3, 15);
      const dt = tau * k * Math.log(10);
      return {
        type: 'numeric',
        q: 'A synchronizer flip-flop has a resolution time constant $\\tau = ' + tau + '\\text{ ns}$. How much **extra resolution time** $\\Delta t_r$ makes its MTBF $10^{' + k + '}$ times longer?',
        answer: dt,
        unit: 'ns',
        tolerance: 0.02,
        calc: { expr: EL.calc.expr`${tau}*ln(10^${k})` }, // in ns
        hint: 'The MTBF grows by the factor e^(Δt_r / τ). Solve e^(Δt_r / τ) = 10^' + k + ' with a logarithm.',
        solution: [
          'e^(Δt_r/τ) = 10^' + k + ' → Δt_r = τ · ln(10^' + k + ') = τ · ' + k + ' · ln 10.',
          'Δt_r = ' + tau + ' ns × ' + k + ' × 2.303 ≈ **' + nsT(dt) + '**' + (dt < 10 ? ' — less than one period of a 100 MHz clock, which is why one extra synchronizer flip-flop helps so much.' : '.'),
        ],
      };
    },
  });
})();
