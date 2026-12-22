/* Practice generators for the lesson "Simulation and testbenches": clock generators and timescales,
 * the size and duration of exhaustive tests, and reading a stimulus listing. */
(function () {
  'use strict';
  const EL = window.EL;
  const fence = (lang, code) => '\n\n```' + lang + '\n' + code + '\n```\n\n';
  const num = (v) => String(Math.round(v * 1e6) / 1e6);
  // whole numbers in the worked solutions: commas from five digits on (4096, 65,536)
  const spaced = (n) => (Math.abs(n) >= 10000 ? n.toLocaleString('en-US') : String(n));
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const pow2 = (k) => '2' + String(k).split('').map((d) => SUP[d]).join('');

  /* --------------------------------------------------------- clock generators */
  EL.exercise({
    id: 'tb-clock-period',
    subcategory: 'hdl-fpga',
    lesson: 'testbenches',
    title: 'Clock generators and timescales',
    description: 'Read a testbench clock generator in VHDL or Verilog and find its period, its frequency, the delay it needs, or how many rising edges happen in a given time.',
    difficulty: 1,
    generate(rng) {
      const kind = rng.pick(['vhdlF', 'vlogT', 'vlogF', 'delay', 'edges']);
      if (kind === 'vhdlF') {
        const half = rng.pick([1, 2, 2.5, 4, 5, 10, 20, 25, 50]);
        const T = 2 * half, f = 1000 / T;
        return {
          type: 'numeric',
          q: 'A VHDL testbench makes its clock like this:' + fence('vhdl', "signal clk : std_logic := '0';\n...\nclk <= not clk after " + half + ' ns;') + 'What is the clock frequency in MHz?',
          answer: f,
          tolerance: 0.001,
          unit: 'MHz',
          calc: { expr: EL.calc.expr`1/(2*${half}e-9)`, label: 'f = 1 / T with T = 2 × ' + half + ' ns' },
          hint: 'The signal inverts every ' + half + ' ns. A full period has a high half and a low half.',
          solution: [
            'clk changes every ' + half + ' ns, so one period is T = 2 × ' + half + ' ns = ' + num(T) + ' ns.',
            'f = 1 / T = 1 / ' + num(T) + ' ns = 1000 / ' + num(T) + ' MHz = **' + num(f) + ' MHz**.',
          ],
        };
      }
      const units = [['1ns', 1], ['10ns', 10], ['100ps', 0.1], ['1us', 1000]];
      if (kind === 'vlogT' || kind === 'vlogF') {
        const [uName, u] = rng.pick(units);
        const n = rng.pick([1, 2, 3, 4, 5, 8, 10, 12, 20, 25, 50]);
        const prec = uName === '1us' ? '1ns' : uName === '100ps' ? '1ps' : '1ps';
        const T = 2 * n * u; // ns
        const code = '`timescale ' + uName + '/' + prec + '\n...\nreg clk = 1\'b0;\nalways #' + n + ' clk = ~clk;';
        if (kind === 'vlogT') {
          return {
            type: 'numeric',
            q: 'What is the period of this Verilog clock, in nanoseconds?' + fence('verilog', code),
            answer: T,
            tolerance: 0.001,
            unit: 'ns',
            calc: { expr: EL.calc.expr`2*${n}*${u}`, label: 'Period in ns: two toggles of ' + n + ' units' },
            hint: 'One time unit is the first value of the timescale. #' + n + ' waits ' + n + ' units, and the clock toggles once per wait.',
            solution: [
              'Time unit = ' + uName.replace(/(\d+)/, '$1 ') + ', so #' + n + ' = ' + n + ' × ' + num(u) + ' ns = ' + num(n * u) + ' ns between toggles.',
              'Period = two toggles = 2 × ' + num(n * u) + ' ns = **' + num(T) + ' ns**.',
            ],
          };
        }
        const f = 1000 / T; // MHz
        return {
          type: 'numeric',
          q: 'What is the frequency of this Verilog clock, in MHz?' + fence('verilog', code),
          answer: f,
          tolerance: 0.001,
          unit: 'MHz',
          calc: { expr: EL.calc.expr`1/(2*${n}*${u}e-9)`, label: 'f = 1 / T with T = 2 × ' + n + ' units' },
          hint: 'First find the time between toggles from the timescale, then the period, then f = 1/T.',
          solution: [
            '#' + n + ' with a time unit of ' + uName.replace(/(\d+)/, '$1 ') + ' waits ' + num(n * u) + ' ns, so T = 2 × ' + num(n * u) + ' = ' + num(T) + ' ns.',
            'f = 1000 / ' + num(T) + ' MHz = **' + num(f) + ' MHz**.',
          ],
        };
      }
      if (kind === 'delay') {
        const f = rng.pick([10, 20, 25, 40, 50, 100, 125, 200, 250]);
        const half = 1000 / f / 2; // ns
        const lang = rng.pick(['vhdl', 'verilog']);
        return {
          type: 'numeric',
          q: lang === 'vhdl'
            ? 'You need a **' + f + ' MHz** clock in a VHDL testbench: `clk <= not clk after D;`. What must D be, in ns?'
            : 'You need a **' + f + ' MHz** clock in a Verilog testbench with a timescale of 1ns/1ps: `always #D clk = ~clk;`. What number must D be?',
          answer: half,
          tolerance: 0.001,
          unit: lang === 'vhdl' ? 'ns' : '',
          calc: { expr: EL.calc.expr`1000/${f}/2`, label: 'Half the period, in ns' },
          hint: 'The delay is half the period: the clock toggles twice per period.',
          solution: [
            'T = 1 / ' + f + ' MHz = ' + num(1000 / f) + ' ns.',
            'The clock toggles every half period: D = ' + num(1000 / f) + ' / 2 = **' + num(half) + (lang === 'vhdl' ? ' ns' : '') + '**' + (lang === 'verilog' ? ' (time units of 1 ns; the 1 ps precision allows fractions such as 2.5).' : '.'),
          ],
        };
      }
      // rising edges in a run
      const half = rng.pick([2, 4, 5, 10, 20, 25]);
      const T = 2 * half;
      const run = T * rng.int(4, 30) + rng.pick([0, half, Math.floor(half / 2), T - 1]);
      const edges = Math.floor((run - half) / T) + 1;
      return {
        type: 'numeric',
        q: 'A testbench clock starts at 0 and toggles every ' + half + ' ns (`clk <= not clk after ' + half + ' ns;` with `clk` starting at \'0\'). The simulation runs from 0 to **' + run + ' ns**. How many rising edges does the DUT see (an edge exactly at ' + run + ' ns counts)?',
        answer: edges,
        tolerance: 0,
        calc: { expr: '(' + run + '-' + half + ')/' + T + '+1', label: 'Edges = ⌊(end − first edge) / T⌋ + 1', round: 'down' },
        hint: 'The first rising edge is at ' + half + ' ns, then one every ' + T + ' ns.',
        solution: [
          'Rising edges come at ' + half + ', ' + (half + T) + ', ' + (half + 2 * T) + ' … ns, that is at ' + half + ' + k × ' + T + ' ns.',
          'The last one not after ' + run + ' ns has k = ⌊(' + run + ' − ' + half + ') / ' + T + '⌋ = ' + (edges - 1) + ', so there are k + 1 = **' + edges + '** rising edges.',
        ],
      };
    },
  });

  /* --------------------------------------------------------- exhaustive tests */
  const BLOCKS = [
    { d: 'a 3-input AND gate', n: 3, why: '3 inputs' },
    { d: 'a full adder (a, b, carry in)', n: 3, why: '3 inputs' },
    { d: 'a 4-to-1 multiplexer with single-bit data (4 data bits + 2 select bits)', n: 6, why: '4 + 2 = 6 bits' },
    { d: 'an 8-to-1 multiplexer with single-bit data (8 data bits + 3 select bits)', n: 11, why: '8 + 3 = 11 bits' },
    { d: 'a 3-to-8 decoder with an enable input', n: 4, why: '3 + 1 = 4 bits' },
    { d: 'a 4-bit magnitude comparator (two 4-bit inputs)', n: 8, why: '4 + 4 = 8 bits' },
    { d: 'an 8-bit comparator (two 8-bit inputs)', n: 16, why: '8 + 8 = 16 bits' },
    { d: 'a 4-bit adder with carry in', n: 9, why: '4 + 4 + 1 = 9 bits' },
    { d: 'a 6-bit adder with carry in', n: 13, why: '6 + 6 + 1 = 13 bits' },
    { d: 'an 8-bit adder without carry in', n: 16, why: '8 + 8 = 16 bits' },
    { d: 'a 4-bit × 4-bit multiplier', n: 8, why: '4 + 4 = 8 bits' },
    { d: 'a 5-bit × 5-bit multiplier', n: 10, why: '5 + 5 = 10 bits' },
    { d: 'a 7-segment decoder for a 4-bit digit', n: 4, why: '4 bits' },
    { d: 'a 10-bit parity generator', n: 10, why: '10 bits' },
    { d: 'a 12-bit priority encoder', n: 12, why: '12 bits' },
    { d: 'a 16-to-1 multiplexer with single-bit data (16 data + 4 select bits)', n: 20, why: '16 + 4 = 20 bits' },
  ];
  const fmtTime = (ns) => {
    if (ns >= 1e6) return { v: ns / 1e6, u: 'ms' };
    if (ns >= 1e3) return { v: ns / 1e3, u: 'µs' };
    return { v: ns, u: 'ns' };
  };
  EL.exercise({
    id: 'tb-exhaustive-time',
    subcategory: 'hdl-fpga',
    lesson: 'testbenches',
    title: 'Exhaustive tests: vectors and time',
    description: 'How many input combinations an exhaustive test of a combinational block needs, how much simulated time it takes, and how many inputs fit in a time budget.',
    difficulty: 1,
    generate(rng) {
      const kind = rng.pick(['vectors', 'time', 'time', 'budget']);
      const b = rng.pick(BLOCKS);
      const N = 2 ** b.n;
      if (kind === 'vectors') {
        return {
          type: 'numeric',
          q: 'An exhaustive testbench for **' + b.d + '** applies every input combination once. How many test vectors is that?',
          answer: N,
          tolerance: 0,
          calc: '2^' + b.n,
          hint: 'Count all the input bits n; there are 2ⁿ combinations.',
          solution: ['Input bits: ' + b.why + '.', 'Vectors = ' + pow2(b.n) + ' = **' + spaced(N) + '**.'],
        };
      }
      if (kind === 'time') {
        const tv = rng.pick([2, 4, 5, 8, 10, 16, 20, 25, 40, 50, 100]);
        const tot = N * tv;
        const ft = fmtTime(tot);
        return {
          type: 'numeric',
          q: 'An exhaustive testbench for **' + b.d + '** holds each vector for ' + tv + ' ns. How long does the whole test take in simulated time, in ' + ft.u + '?',
          answer: ft.v,
          tolerance: 0.001,
          unit: ft.u,
          calc: { expr: EL.calc.expr`2^${b.n}*${tv}e-9`, label: '$2^{' + b.n + '}$ vectors × ' + tv + ' ns' },
          hint: 'Vectors = 2ⁿ, where n counts all input bits. Multiply by the time per vector.',
          solution: [
            'Input bits: ' + b.why + ', so ' + pow2(b.n) + ' = ' + spaced(N) + ' vectors.',
            spaced(N) + ' × ' + tv + ' ns = ' + (ft.u === 'ns' ? '' : spaced(tot) + ' ns = ') + '**' + num(ft.v) + ' ' + ft.u + '**.',
          ],
        };
      }
      // budget: largest n whose exhaustive test fits
      const tv = rng.pick([2, 5, 10, 20, 50, 100]);
      const budgetNs = rng.pick([1e4, 2e4, 5e4, 1e5, 2e5, 5e5, 1e6, 2e6, 5e6, 1e7]);
      const n = Math.floor(Math.log2(budgetNs / tv) + 1e-9);
      const fb = fmtTime(budgetNs);
      return {
        type: 'numeric',
        q: 'Your simulator run may last at most **' + num(fb.v) + ' ' + fb.u + '** of simulated time and each test vector takes ' + tv + ' ns. What is the largest number of input bits a combinational block can have so that an exhaustive test still fits?',
        answer: n,
        tolerance: 0,
        calc: { expr: 'log(' + EL.calc.n(budgetNs) + '/' + tv + ')/log(2)', label: '$\\log_2$ (vectors that fit), rounded down', round: 'down' },
        hint: 'You can afford budget / time-per-vector vectors. Find the largest n with 2ⁿ not above that.',
        solution: [
          'Vectors that fit: ' + spaced(budgetNs) + ' ns / ' + tv + ' ns = ' + spaced(budgetNs / tv) + '.',
          pow2(n) + ' = ' + spaced(2 ** n) + ' fits but ' + pow2(n + 1) + ' = ' + spaced(2 ** (n + 1)) + ' does not, so at most **' + n + '** input bits.',
        ],
      };
    },
  });

  /* --------------------------------------------------------- reading a stimulus listing */
  EL.exercise({
    id: 'tb-value-at-time',
    subcategory: 'hdl-fpga',
    lesson: 'testbenches',
    title: 'Value of a signal at a given time',
    description: 'Follow a short stimulus process in VHDL or Verilog, adding up the waits and delays, and say what value a signal has at a given simulation time.',
    difficulty: 2,
    generate(rng) {
      const lang = rng.pick(['vhdl', 'verilog']);
      const steps = rng.int(4, 6);
      const vals = [];
      const waits = [];
      let prev = -1;
      for (let k = 0; k < steps; k++) {
        let v;
        do v = rng.int(0, 15); while (v === prev);
        prev = v;
        vals.push(v);
        waits.push(rng.pick([5, 10, 10, 15, 20, 25, 30]));
      }
      // change times: value k is applied at sum of waits before it
      const at = [];
      let t = 0;
      for (let k = 0; k < steps; k++) { at.push(t); t += waits[k]; }
      // ask at a time strictly between two changes (or after the last)
      const k = rng.int(0, steps - 1);
      const lo = at[k], hi = k + 1 < steps ? at[k + 1] : at[k] + waits[k];
      const q = lo + 1 + rng.int(0, Math.max(0, hi - lo - 2));
      const viaAfter = lang === 'vhdl' && rng.bool(0.35);
      let code;
      let ans = vals[k];
      let extra = '';
      if (lang === 'vhdl') {
        const lines = ['stimulus: process', 'begin'];
        for (let j = 0; j < steps; j++) lines.push('  x <= ' + vals[j] + ';' + (j < steps - 1 ? ' wait for ' + waits[j] + ' ns;' : ' wait;'));
        lines.push('end process;');
        if (viaAfter) {
          // y follows x 3 ns later
          lines.push('', 'y <= x after 3 ns;   -- concurrent');
          extra = 'y';
        }
        code = 'signal x, y : integer := 0;\n...\n' + lines.join('\n');
      } else {
        const lines = ['initial begin', '  x = ' + vals[0] + ';'];
        for (let j = 1; j < steps; j++) lines.push('  #' + waits[j - 1] + ' x = ' + vals[j] + ';');
        lines.push('end');
        code = '`timescale 1ns/1ps\n...\ninteger x;\n' + lines.join('\n');
      }
      let tq = q;
      if (extra) {
        // ask about y: y(t) = x(t − 3), 0 before 3 ns
        tq = q + 3;
        ans = vals[k];
      }
      const name = extra || 'x';
      const timeline = at.map((tt, j) => tt + ' ns: x = ' + vals[j]).join(', ');
      return {
        type: 'numeric',
        q: 'What is the value of **' + name + '** at t = ' + tq + ' ns?' + fence(lang, code) + (extra ? 'The value of y is a copy of x, delayed by 3 ns.' : ''),
        answer: ans,
        tolerance: 0,
        hint: lang === 'vhdl' ? 'Each assignment takes effect at the current time; each `wait for` moves time on. Add up the waits.' : 'Each `#d` waits d time units (1 ns here) before the assignment after it. Add up the delays.',
        solution: [
          'Changes of x: ' + timeline + '.',
          extra ? 'y repeats x 3 ns later, so y at ' + tq + ' ns equals x at ' + q + ' ns.' : 'At ' + tq + ' ns the latest change before it is the one at ' + at[k] + ' ns.',
          'So ' + name + ' = **' + ans + '**.',
        ].filter(Boolean),
      };
    },
  });
})();
