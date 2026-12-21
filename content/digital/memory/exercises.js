/* Practice generators for memory basics (ROM and RAM) and the inside of SRAM and DRAM cells. */
(function () {
  'use strict';
  const EL = window.EL;
  const M = EL.memKit;
  const code = (s) => '`' + s + '`';
  const lg = (n) => Math.round(Math.log2(n));
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const pow2 = (k) => '2' + String(k).split('').map((d) => SUP[d]).join('');
  const fmtN = (v) => String(Math.round(v * 1000) / 1000);
  /** A whole number as it is written in the lessons: 8192, 65,536, 1,048,576 (US commas from five digits on). */
  const num = (v) => (Math.abs(v) >= 10000 ? v.toLocaleString('en-US') : String(v));
  /** Size of a memory organization as text: 2048 → '2K', 512 → '512'. */
  const W = (n) => M.words(n);
  /** 'A' or 'An' in front of a number word: an 8K…, an 11…, an 18… */
  const an = (s) => (/^(8|11|18)/.test(String(s)) ? 'An ' : 'A ');
  /** A power-of-two word count as calculator text the way it is written: 128K → 128*1024, 4M → 4*1024^2. */
  const wordsCalc = (n) => (n >= 2 ** 20 && n % 2 ** 20 === 0 ? n / 2 ** 20 + '*1024^2' : n >= 1024 && n % 1024 === 0 ? n / 1024 + '*1024' : String(n));

  /* --------------------------------------------------------- capacity and address lines */
  EL.exercise({
    id: 'memory-capacity',
    subcategory: 'memory',
    lesson: 'memory-basics',
    title: 'Capacity and address lines',
    description: 'From a memory’s organization ($2^k$ words × $n$ bits) find the number of address lines, or from its lines find its capacity.',
    difficulty: 1,
    generate(rng) {
      const kind = rng.pick(['lines', 'lines', 'capacity', 'fromBits']);
      if (kind === 'lines') {
        const k = rng.int(8, 24);
        const n = rng.pick([1, 4, 8, 16, 32]);
        return {
          type: 'numeric',
          q: 'How many address lines does a **' + W(2 ** k) + ' × ' + n + '** memory need?',
          answer: k,
          tolerance: 0,
          calc: 'log(' + wordsCalc(2 ** k) + ')/log(2)',
          hint: 'Write the number of words as a power of two (K = 2¹⁰, M = 2²⁰). The word width does not matter.',
          solution: [
            W(2 ** k) + ' words = ' + num(2 ** k) + ' = ' + pow2(k) + ' words.',
            'Each address line doubles the number of words, so it needs **' + k + '** address lines. (The ' + n + ' is the word width: ' + n + ' data lines.)',
          ],
        };
      }
      if (kind === 'capacity') {
        const k = rng.int(10, 22);
        const n = rng.pick([1, 4, 8, 16]);
        const bits = 2 ** k * n;
        const inM = bits / 1024 >= 10000;
        const ans = inM ? bits / 2 ** 20 : bits / 1024;
        const unit = inM ? 'Mbit' : 'Kbit';
        return {
          type: 'numeric',
          q: 'A memory chip has **' + k + '** address lines and **' + n + '** data line' + (n > 1 ? 's' : '') + '. What is its capacity in ' + unit + ' (1 ' + unit + ' = ' + (inM ? '2²⁰' : '1024') + ' bits)?',
          answer: ans,
          tolerance: 0,
          calc: '2^' + k + '*' + n + '/' + (inM ? '1024^2' : '1024'),
          hint: 'Capacity = 2ᵏ words × n bits.',
          solution: [
            pow2(k) + ' = ' + num(2 ** k) + ' words of ' + n + ' bit' + (n > 1 ? 's' : '') + ' = ' + num(bits) + ' bits.',
            'Divide by ' + (inM ? '2²⁰ = 1,048,576' : '1024') + ': **' + fmtN(ans) + ' ' + unit + '**.',
          ],
        };
      }
      // address lines from the capacity in bits and the word width
      const n = rng.pick([4, 8, 16, 32]);
      const k = rng.int(10, 22);
      const bits = 2 ** k * n;
      const cap = bits >= 2 ** 20 ? bits / 2 ** 20 + ' Mbit' : bits / 1024 + ' Kbit';
      return {
        type: 'numeric',
        q: an(cap) + cap + ' memory chip has ' + n + ' data lines. How many address lines does it have?',
        answer: k,
        tolerance: 0,
        calc: 'log(' + wordsCalc(bits) + '/' + n + ')/log(2)',
        hint: 'Words = capacity / word width. Then write the words as a power of two.',
        solution: [
          cap + ' = ' + num(bits) + ' bits; with ' + n + '-bit words that is ' + num(2 ** k) + ' = ' + pow2(k) + ' words.',
          'So it needs **' + k + '** address lines.',
        ],
      };
    },
  });

  /* --------------------------------------------------------- memory expansion */
  EL.exercise({
    id: 'memory-expansion-chips',
    subcategory: 'memory',
    lesson: 'memory-basics',
    title: 'Building a memory from smaller chips',
    description: 'Count the chips needed to make a memory wider and deeper, and the decoder that selects the rows.',
    difficulty: 2,
    generate(rng) {
      for (;;) {
        const Nc = 2 ** rng.int(8, 16);
        const nc = rng.pick([1, 4, 8]);
        const m = rng.int(0, 3);
        const w = rng.pick([1, 2, 4]);
        const N = Nc * 2 ** m, n = nc * w;
        if (n > 32 || (m === 0 && w === 1)) continue;
        const chips = 2 ** m * w;
        const askDec = m > 0 && rng.bool(0.4);
        const head = 'You need a **' + W(N) + ' × ' + n + '** memory and have **' + W(Nc) + ' × ' + nc + '** chips.';
        if (askDec) {
          const kc = lg(Nc), kt = lg(N);
          return {
            type: 'numeric',
            q: head + ' The extra high address bits go to a decoder that drives the chip-select inputs. How many inputs does that decoder have?',
            answer: m,
            tolerance: 0,
            calc: [{ expr: N + '/' + Nc, label: 'Rows of chips' }, { expr: 'log(Ans)/log(2)', label: 'Decoder inputs: log₂ of the rows' }],
            hint: 'How many rows of chips are there? The decoder needs one output per row.',
            solution: [
              'Rows of chips (depth): ' + W(N) + ' / ' + W(Nc) + ' = ' + 2 ** m + '.',
              'The memory needs ' + kt + ' address bits, each chip uses ' + kc + ' of them, so ' + kt + ' − ' + kc + ' = ' + m + ' bits are left for the decoder: a **' + m + '**-to-' + 2 ** m + ' decoder.',
            ],
          };
        }
        return {
          type: 'numeric',
          q: head + ' How many chips are needed?',
          answer: chips,
          tolerance: 0,
          calc: '(' + n + '/' + nc + ')*(' + N + '/' + Nc + ')',
          hint: 'Chips side by side for the word width, rows of chips for the number of words.',
          solution: [
            'Width: ' + n + ' / ' + nc + ' = ' + w + (w > 1 ? ' chips side by side in each row.' : ': one chip per row is already wide enough.'),
            'Depth: ' + W(N) + ' / ' + W(Nc) + ' = ' + 2 ** m + ' row' + (m ? 's' : '') + (m ? ', selected by a ' + m + '-to-' + 2 ** m + ' decoder' : ' — no decoder needed') + '.',
            w + ' × ' + 2 ** m + ' = **' + chips + '** chips.',
          ],
        };
      }
    },
  });

  /* --------------------------------------------------------- memory map */
  EL.exercise({
    id: 'memory-map-range',
    subcategory: 'memory',
    lesson: 'memory-basics',
    title: 'Address ranges in a memory map',
    description: 'Find the hexadecimal address range of one chip in a memory map, or which chip answers a given address.',
    difficulty: 2,
    generate(rng) {
      let c, nChips, size, total;
      do {
        c = rng.int(10, 14); // chip of 2^c words
        nChips = rng.pick([2, 4, 4, 8]);
        size = 2 ** c;
        total = size * nChips;
      } while (total > 65536);
      const base = rng.int(0, 65536 / total - 1) * total;
      const i = rng.int(0, nChips - 1);
      const start = base + i * size, end = start + size - 1;
      const dec = lg(nChips);
      const head = 'A processor has a 16-bit address bus. **' + nChips + '** RAM chips of **' + W(size) + ' × 8** fill the addresses from ' + code(M.hex(base, 4) + 'h') + ' upward, chip 0 first.';
      if (rng.bool(0.65)) {
        return {
          type: 'text',
          q: head + ' What is the address range of **chip ' + i + '**? Write it in hexadecimal, like ' + code('0000-03FF') + '.',
          answer: M.rangeAnswers(start, end, 4),
          placeholder: 'e.g. 0400-07FF',
          hint: 'Each chip covers ' + W(size) + ' = ' + M.hex(size) + 'h addresses. Start at the base and add that once per chip.',
          solution: [
            W(size) + ' = ' + size + ' = ' + M.hex(size) + 'h addresses per chip.',
            'Chip ' + i + ' starts at ' + M.hex(base, 4) + 'h + ' + i + ' × ' + M.hex(size) + 'h = ' + M.hex(start, 4) + 'h and ends ' + M.hex(size - 1) + 'h later.',
            'Range: **' + M.hex(start, 4) + '–' + M.hex(end, 4) + '**. (The ' + dec + ' address bit' + (dec > 1 ? 's' : '') + ' A' + (c + dec - 1) + (dec > 1 ? '–A' + c : '') + ' drive the chip-select decoder.)',
          ],
        };
      }
      const addr = start + rng.int(0, size - 1);
      return {
        type: 'numeric',
        q: head + ' Which chip (0–' + (nChips - 1) + ') answers address ' + code(M.hex(addr, 4) + 'h') + '?',
        answer: i,
        tolerance: 0,
        calc: [{ base: 'hex', value: M.hex(addr, 4), to: 'dec' }, { expr: (base ? '(Ans-' + base + ')' : 'Ans') + '/' + size, label: 'Minus the base address, divided by the chip size, rounded down', round: 'down' }],
        hint: 'Subtract the base address and divide by the size of one chip.',
        solution: [
          M.hex(addr, 4) + 'h − ' + M.hex(base, 4) + 'h = ' + M.hex(addr - base, 4) + 'h = ' + (addr - base) + '.',
          (addr - base) + ' / ' + size + ' = ' + ((addr - base) / size).toFixed(3) + ' → chip **' + i + '**, whose range is ' + M.hex(start, 4) + '–' + M.hex(end, 4) + '.',
        ],
      };
    },
  });

  /* --------------------------------------------------------- ROM contents */
  const ROMS = [
    { name: 'squares', k: 3, n: 6, f: (x) => x * x, what: 'stores the square of its 3-bit address $x$ (the word is $x^2$)', how: (x) => x + '² = ' + x * x },
    { name: 'mult', k: 4, n: 4, f: (x) => (x >> 2) * (x & 3), what: 'multiplies two 2-bit numbers: $a = A_3A_2$, $b = A_1A_0$, word $= a \\times b$', how: (x) => (x >> 2) + ' × ' + (x & 3) + ' = ' + (x >> 2) * (x & 3) },
    { name: 'add', k: 4, n: 3, f: (x) => (x >> 2) + (x & 3), what: 'adds two 2-bit numbers: $a = A_3A_2$, $b = A_1A_0$, word $= a + b$', how: (x) => (x >> 2) + ' + ' + (x & 3) + ' = ' + ((x >> 2) + (x & 3)) },
    { name: 'gray', k: 4, n: 4, f: (x) => x ^ (x >> 1), what: 'converts its 4-bit address from binary to Gray code', how: (x) => M.bin(x, 4) + ' XOR ' + M.bin(x >> 1, 4) + ' = ' + M.bin(x ^ (x >> 1), 4) },
    { name: 'ones', k: 4, n: 3, f: (x) => (x & 1) + ((x >> 1) & 1) + ((x >> 2) & 1) + ((x >> 3) & 1), what: 'counts the 1s in its 4-bit address', how: (x) => M.bin(x, 4) + ' has ' + EL.blocksKit.bits(x, 4).reduce((a, b) => a + b, 0) + ' ones' },
    { name: 'triple', k: 3, n: 5, f: (x) => 3 * x, what: 'stores three times its 3-bit address $x$', how: (x) => '3 × ' + x + ' = ' + 3 * x },
  ];
  const SIZES = [
    { what: 'the square of a 4-bit number', k: 4, n: 8, why: 'the largest result is 15² = 225, which needs 8 bits' },
    { what: 'the product of two 3-bit numbers', k: 6, n: 6, why: 'the largest result is 7 × 7 = 49, which needs 6 bits' },
    { what: 'the sum of two 4-bit numbers', k: 8, n: 5, why: 'the largest result is 15 + 15 = 30, which needs 5 bits' },
    { what: 'a 6-bit binary number converted to two BCD digits', k: 6, n: 7, why: 'the largest value 63 has tens digit 6 (3 bits suffice) and a units digit of 4 bits' },
    { what: 'the 8-bit sine value for each of 32 phase steps', k: 5, n: 8, why: '32 steps need 5 address bits and each value has 8 bits' },
    { what: 'a 3-bit number converted to its 7-segment pattern', k: 3, n: 7, why: 'each of the 8 digits needs a word of 7 segment bits' },
  ];
  /** The calculation behind each lookup ROM's word (gray is an XOR, which these keys cannot show). */
  const ROMCALC = {
    squares: (x) => x + '^2',
    mult: (x) => (x >> 2) + '*' + (x & 3),
    add: (x) => (x >> 2) + '+' + (x & 3),
    triple: (x) => '3*' + x,
  };
  EL.exercise({
    id: 'rom-contents-lookup',
    subcategory: 'memory',
    lesson: 'memory-basics',
    title: 'ROM as a lookup table',
    description: 'Read the word a function ROM stores at an address, or size a ROM for a function.',
    difficulty: 1,
    generate(rng) {
      if (rng.bool(0.7)) {
        const R = rng.pick(ROMS);
        const x = rng.int(0, 2 ** R.k - 1);
        const v = R.f(x);
        return {
          type: 'text',
          q: an(2 ** R.k) + 2 ** R.k + ' × ' + R.n + ' ROM ' + R.what + '. Which ' + R.n + '-bit word is stored at address ' + code(M.bin(x, R.k)) + '? Answer in binary.',
          answer: M.bitAnswers(M.bin(v, R.n)),
          calc: R.name === 'gray' ? undefined : (ROMCALC[R.name] ? [{ expr: ROMCALC[R.name](x), label: 'The function of the address' }] : []).concat([{ base: 'dec', value: String(v), to: 'bin' }]),
          placeholder: 'e.g. ' + '0'.repeat(R.n),
          hint: 'Read the address as the input of the function, work out the result and write it with ' + R.n + ' bits.',
          solution: [
            'Address ' + M.bin(x, R.k) + ': ' + R.how(x) + '.',
            'As a ' + R.n + '-bit word: **' + M.bin(v, R.n) + '**.',
          ],
        };
      }
      const s = rng.pick(SIZES);
      return {
        type: 'numeric',
        q: 'A ROM must provide ' + s.what + '. How many bits of storage does the smallest such ROM have?',
        answer: 2 ** s.k * s.n,
        tolerance: 0,
        calc: '2^' + s.k + '*' + s.n,
        hint: 'Address bits = number of input bits; word width = number of output bits; size = 2ᵏ × n.',
        solution: [
          'The ROM needs ' + s.k + ' address bits (' + 2 ** s.k + ' words) and ' + s.n + ' output bits: ' + s.why + '.',
          2 ** s.k + ' × ' + s.n + ' = **' + 2 ** s.k * s.n + '** bits.',
        ],
      };
    },
  });

  /* --------------------------------------------------------- read timing and wait states */
  EL.exercise({
    id: 'memory-access-cycles',
    subcategory: 'memory',
    lesson: 'memory-basics',
    title: 'Access time, clock and wait states',
    description: 'Find how many clock periods (wait states) a processor must wait before it may latch data from a memory.',
    difficulty: 2,
    generate(rng) {
      const f = rng.pick([20, 25, 40, 50, 80, 100]);
      const T = 1000 / f;
      const tAA = rng.range(15, 120, 5);
      const tsu = rng.pick([2, 3, 4, 5]);
      const useOE = rng.bool(0.35);
      const t1 = useOE ? rng.pick([5, 10, 15]) : 0;
      const tOE = useOE ? rng.range(10, 60, 5) : 0;
      const tValid = Math.max(tAA, t1 + tOE);
      const p = Math.max(1, Math.ceil((tValid + tsu) / T - 1e-9));
      const head =
        'A processor clocked at **' + f + ' MHz** puts out an address on a clock edge and latches the data (1 + w) clock periods later, where w is the number of wait states. ' +
        'The memory has $t_{AA}$ = ' + tAA + ' ns' + (useOE ? '; the processor pulls $\\overline{OE}$ low ' + t1 + ' ns after the address and $t_{OE}$ = ' + tOE + ' ns' : '') + '. The processor needs a setup time of ' + tsu + ' ns.';
      const steps = [
        'Clock period: T = 1 / ' + f + ' MHz = ' + fmtN(T) + ' ns.',
        useOE ? 'Data valid at max(' + tAA + ', ' + t1 + ' + ' + tOE + ') = ' + tValid + ' ns' + (t1 + tOE > tAA ? ' — the output-enable path is slower here.' : '.') : 'Data valid ' + tAA + ' ns after the address.',
        'Latch no earlier than ' + tValid + ' + ' + tsu + ' = ' + (tValid + tsu) + ' ns: ' + (tValid + tsu) + ' / ' + fmtN(T) + ' = ' + fmtN((tValid + tsu) / T) + ' → ' + p + ' clock period' + (p > 1 ? 's' : '') + ' (' + fmtN(p * T) + ' ns, margin ' + fmtN(p * T - tValid - tsu) + ' ns).',
      ];
      const periodsStep = { expr: '(' + tValid + '+' + tsu + ')/(1000/' + f + ')', label: 'Clock periods needed: $(t_{valid} + t_{su})/T$, with $T = 1000/f$ in ns ($f$ in MHz)', round: 'up' };
      if (rng.bool(0.6)) {
        return {
          type: 'numeric',
          q: head + ' What is the smallest number of wait states w?',
          answer: p - 1,
          tolerance: 0,
          calc: [periodsStep, { expr: p + '-1', label: 'Wait states: one period less' }],
          hint: 'The latching edge must come at least $t_{valid} + t_{su}$ after the address. Round the number of clock periods up.',
          solution: steps.concat(['1 + w = ' + p + ' → **w = ' + (p - 1) + '**.']),
        };
      }
      return {
        type: 'numeric',
        q: head + ' With the fewest wait states that work, how many nanoseconds after the address does the processor latch the data?',
        answer: p * T,
        unit: 'ns',
        tolerance: 0.005,
        calc: [periodsStep, { expr: p + '*1000/' + f, label: p + ' period' + (p > 1 ? 's' : '') + ' of $T$ = 1000 / ' + f + ' ns' }],
        hint: 'Find the smallest whole number of clock periods that covers $t_{valid} + t_{su}$.',
        solution: steps.concat(['So it latches at **' + fmtN(p * T) + ' ns** (' + p + ' × ' + fmtN(T) + ' ns).']),
      };
    },
  });

  /* --------------------------------------------------------- DRAM refresh */
  EL.exercise({
    id: 'dram-refresh-interval',
    subcategory: 'memory',
    lesson: 'sram-dram',
    title: 'DRAM refresh interval and overhead',
    description: 'From the retention time and the number of rows, find how often refresh commands come and how much time they take.',
    difficulty: 1,
    generate(rng) {
      const tret = rng.pick([32, 64, 64, 128]);
      const rows = rng.pick([4096, 8192, 8192, 16384, 32768]);
      const tREFI = (tret * 1000) / rows; // µs
      let kind = rng.pick(['interval', 'interval', 'overhead', 'rate']);
      if (kind === 'overhead' && tREFI < 3) kind = 'interval';
      const head = 'A DRAM must refresh all its rows within **' + tret + ' ms**. It is refreshed with **' + num(rows) + '** evenly spaced refresh commands, one row each.';
      if (kind === 'interval') {
        return {
          type: 'numeric',
          q: head + ' How much time may pass between two refresh commands?',
          answer: tREFI,
          unit: 'µs',
          tolerance: 0.01,
          calc: tret + 'e-3/' + rows,
          hint: 'Divide the retention time by the number of refresh commands.',
          solution: [tret + ' ms / ' + num(rows) + ' = ' + num(tret * 1000) + ' µs / ' + num(rows) + ' = **' + fmtN(tREFI) + ' µs**.'],
        };
      }
      if (kind === 'rate') {
        const rate = rows / (tret / 1000);
        return {
          type: 'numeric',
          q: head + ' How many refresh commands per second does the memory controller send?',
          answer: rate,
          tolerance: 0.005,
          calc: rows + '/' + tret + 'e-3',
          hint: 'All rows once per retention time.',
          solution: [num(rows) + ' commands every ' + tret + ' ms = ' + num(rows) + ' / ' + tret / 1000 + ' s = **' + num(rate) + '** per second.'],
        };
      }
      const tRFC = rng.pick([110, 160, 260, 350]);
      const ov = (tRFC / (tREFI * 1000)) * 100;
      return {
        type: 'numeric',
        q: head + ' Each refresh command keeps the chip busy for **' + tRFC + ' ns**. What percentage of the time is the DRAM busy refreshing? (Answer in %.)',
        answer: ov,
        tolerance: 0.02,
        calc: [{ expr: tret + 'e-3/' + rows, label: 'Interval between refresh commands' }, { expr: '100*' + tRFC + 'e-9/Ans', label: 'Busy fraction, in %' }],
        hint: 'First find the interval between refresh commands, then divide the busy time by it.',
        solution: [
          'Interval: ' + tret + ' ms / ' + num(rows) + ' = ' + fmtN(tREFI) + ' µs = ' + fmtN(tREFI * 1000) + ' ns.',
          tRFC + ' / ' + fmtN(tREFI * 1000) + ' = **' + ov.toFixed(2) + ' %**.',
        ],
      };
    },
  });

  /* --------------------------------------------------------- DRAM charge sharing */
  EL.exercise({
    id: 'dram-charge-sharing',
    subcategory: 'memory',
    lesson: 'sram-dram',
    title: 'DRAM read: charge sharing',
    description: 'Use $\\Delta V = (V_{cell} - V_{DD}/2)\\,C_s/(C_s + C_{BL})$ to find the bit-line signal of a DRAM read, or the cell capacitance a sense amplifier needs.',
    difficulty: 2,
    generate(rng) {
      const VDD = rng.pick([1.0, 1.1, 1.2, 1.35, 1.5, 1.8]);
      const Cs = rng.pick([15, 20, 24, 25, 30, 40]);
      const r = rng.int(3, 12);
      const Cbl = Cs * r;
      if (rng.bool(0.75)) {
        const st = rng.pick(['one', 'one', 'zero', 'leaked']);
        const frac = st === 'leaked' ? rng.pick([0.6, 0.7, 0.75, 0.8, 0.9]) : st === 'one' ? 1 : 0;
        const Vc = Math.round(VDD * frac * 1000) / 1000;
        const dV = (Vc - VDD / 2) * (Cs / (Cs + Cbl)) * 1000; // mV
        const what = st === 'one' ? 'holding a full 1 (' + VDD + ' V)' : st === 'zero' ? 'holding a 0 (0 V)' : 'that stored a 1 but has leaked down to ' + Vc + ' V';
        return {
          type: 'numeric',
          q: 'A DRAM with $V_{DD}$ = ' + VDD + ' V precharges its bit lines to $V_{DD}/2$. A cell of $C_s$ = ' + Cs + ' fF ' + what + ' is read onto a bit line of $C_{BL}$ = ' + Cbl + ' fF. By how many millivolts does the bit line change? (Give a fall as a negative number.)',
          answer: dV,
          unit: 'mV',
          tolerance: 0.02,
          calc: EL.calc.expr`(${Vc}-${VDD}/2)*${Cs}/(${Cs}+${Cbl})`,
          hint: '$\\Delta V = (V_{cell} - V_{DD}/2) \\cdot C_s/(C_s + C_{BL})$.',
          solution: [
            'Precharge level: ' + VDD + ' / 2 = ' + fmtN(VDD / 2) + ' V; ratio ' + Cs + ' / (' + Cs + ' + ' + Cbl + ') = ' + Cs + ' / ' + (Cs + Cbl) + ' = ' + (Cs / (Cs + Cbl)).toFixed(4) + '.',
            'ΔV = (' + Vc + ' − ' + fmtN(VDD / 2) + ') × ' + (Cs / (Cs + Cbl)).toFixed(4) + ' = **' + (dV > 0 ? '+' : '−') + Math.abs(dV).toFixed(1) + ' mV**.',
          ],
        };
      }
      const half = VDD / 2;
      // keep the result a believable DRAM cell (at most about 60 fF): a big bit line gets the smaller signals
      const need = rng.pick([50, 60, 75, 80, 100].filter((mv) => ((mv / 1000) * Cbl) / (half - mv / 1000) <= 60));
      const CsMin = ((need / 1000) * Cbl) / (half - need / 1000);
      return {
        type: 'numeric',
        q: 'A DRAM runs at $V_{DD}$ = ' + VDD + ' V with bit lines precharged to $V_{DD}/2$ and $C_{BL}$ = ' + Cbl + ' fF. To read a full 1 reliably, the sense amplifier needs the bit line to rise by at least ' + need + ' mV. What is the smallest cell capacitance $C_s$?',
        answer: CsMin,
        unit: 'fF',
        tolerance: 0.02,
        calc: EL.calc.expr`${need * 1e-3}*${Cbl * 1e-15}/(${VDD}/2-${need * 1e-3})`,
        hint: 'Solve $\\Delta V = (V_{DD}/2) \\cdot C_s/(C_s + C_{BL})$ for $C_s$.',
        solution: [
          'A full 1 is $V_{DD}$, so $V_{cell} - V_{DD}/2$ = ' + fmtN(half) + ' V. Need ' + fmtN(half) + ' V × $C_s$ / ($C_s$ + ' + Cbl + ' fF) ≥ ' + need / 1000 + ' V.',
          '$C_s$ (' + fmtN(half) + ' − ' + need / 1000 + ') ≥ ' + need / 1000 + ' × ' + Cbl + ' fF → $C_s$ ≥ ' + fmtN((need / 1000) * Cbl) + ' / ' + fmtN(half - need / 1000) + ' = **' + CsMin.toFixed(1) + ' fF**.',
        ],
      };
    },
  });

  /* --------------------------------------------------------- array organization */
  EL.exercise({
    id: 'sram-array-organisation',
    subcategory: 'memory',
    lesson: 'sram-dram',
    title: 'Rows and columns of a memory array',
    description: 'Split the address of a memory between the row decoder and the column multiplexer.',
    difficulty: 2,
    generate(rng) {
      const c = rng.int(12, 20);
      const rb = Math.floor(c / 2); // rows = 2^rb, columns = 2^(c - rb) ≥ 64, always wider than a word
      const cols = 2 ** (c - rb);
      const w = rng.pick([1, 4, 8, 16]);
      const cb = lg(cols / w);
      const words = 2 ** c / w;
      const kind = rng.pick(['row', 'col', 'col', 'total']);
      const head = an(W(2 ** c)) + W(2 ** c).replace(/([KM])$/, ' $1') + 'bit memory is built as an array of ' + num(2 ** rb) + ' rows × ' + num(cols) + ' columns of cells and delivers ' + w + '-bit words.';
      const steps = [
        'Words: ' + num(2 ** c) + ' / ' + w + ' = ' + num(words) + ' = ' + pow2(c - lg(w)) + ' → ' + (c - lg(w)) + ' address bits in all.',
        'Rows: ' + pow2(rb) + ' → ' + rb + ' row address bits.',
        'Each row holds ' + cols + ' / ' + w + ' = ' + cols / w + ' words → ' + cb + ' column address bits (' + rb + ' + ' + cb + ' = ' + (rb + cb) + ' ✓).',
      ];
      const ask = { row: ['row address bits does the row decoder get', rb], col: ['column address bits does the column multiplexer get', cb], total: ['address bits does the memory have in total', rb + cb] }[kind];
      return {
        type: 'numeric',
        q: head + ' How many ' + ask[0] + '?',
        answer: ask[1],
        tolerance: 0,
        calc: { row: 'log(' + 2 ** rb + ')/log(2)', col: 'log(' + cols + '/' + w + ')/log(2)', total: 'log(' + wordsCalc(2 ** c) + '/' + w + ')/log(2)' }[kind],
        hint: 'The row decoder selects one of the rows; the column multiplexer selects one word out of the row.',
        solution: steps,
      };
    },
  });
})();
