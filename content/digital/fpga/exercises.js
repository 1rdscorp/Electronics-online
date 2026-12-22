/* Practice generators for FPGA architecture (PLL settings, block RAM), synthesis and timing (LUT counts,
 * slack and Fmax, pipelining) and clock-domain crossing (synchronizer MTBF, Gray pointers, FIFO depth). */
(function () {
  'use strict';
  const EL = window.EL;
  const F = EL.fpgaKit;
  const R = String.raw;
  const code = (s) => '`' + s + '`';
  /** Up to 4 significant figures, no trailing zeros. */
  const n4 = (v) => String(Number(v.toPrecision(4)));
  /** Hundredths of a nanosecond (integers, so sums stay exact) → "1.35". */
  const ns = (h) => (h / 100).toFixed(2).replace(/\.?0+$/, '') || '0';
  const nsS = (h) => (h < 0 ? '−' : '') + ns(Math.abs(h));
  const near = (x) => Math.abs(x - Math.round(x)) < 1e-9;
  /** Whole numbers for prose: a comma from five digits on (16,384), four digits plain (4096). */
  const big = (v) => (v >= 10000 ? v.toLocaleString('en-US') : String(v));
  const P = F.PLL;
  const RANGES = 'phase detector ' + P.pfd[0] + '–' + P.pfd[1] + ' MHz, VCO ' + P.vco[0] + '–' + P.vco[1] + ' MHz';

  /* ============================================================ PLL settings */
  EL.exercise({
    id: 'pll-output-frequency',
    subcategory: 'hdl-fpga',
    lesson: 'fpga-architecture',
    title: 'PLL dividers and output frequency',
    description: R`Work out $f_{out} = f_{in} \cdot M/(N \cdot O)$ for a PLL, choose a divider for a wanted frequency, and spot settings that break the phase-detector or VCO range.`,
    difficulty: 2,
    generate(rng) {
      const FINS = [10, 12, 20, 24, 25, 27, 40, 50, 100];
      const kind = rng.pick(['fout', 'fout', 'O', 'M', 'legal']);
      const steps = (s) => [
        R`Phase detector: $f_{PFD} = f_{in}/N$ = ` + s.fin + ' / ' + s.N + ' = ' + n4(s.fpfd) + ' MHz (inside ' + P.pfd[0] + '–' + P.pfd[1] + ' MHz).',
        R`VCO: $f_{VCO} = f_{PFD} \cdot M$ = ` + n4(s.fpfd) + ' × ' + s.M + ' = ' + n4(s.fvco) + ' MHz (inside ' + P.vco[0] + '–' + P.vco[1] + ' MHz).',
      ];
      if (kind === 'fout') {
        for (;;) {
          const fin = rng.pick(FINS), N = rng.int(1, 4), M = rng.int(4, 64), O = rng.int(2, 40);
          const s = F.pll(fin, N, M, O);
          if (!s.valid || !near(s.fout * 1000)) continue;
          return {
            type: 'numeric',
            q: 'A PLL is fed with $f_{in}$ = **' + fin + ' MHz** and set to input divider **N = ' + N + '**, feedback divider **M = ' + M + '** and output divider **O = ' + O + '**. What is $f_{out}$?',
            answer: s.fout,
            unit: 'MHz',
            tolerance: 0.005,
            calc: { expr: EL.calc.expr`${fin}e6/${N}*${M}/${O}`, label: R`$f_{in} / N \cdot M / O$` },
            hint: R`The loop makes $f_{VCO}/M$ equal to $f_{in}/N$; the output divider sits after the VCO.`,
            solution: steps(s).concat(['Output: $f_{out} = f_{VCO}/O$ = ' + n4(s.fvco) + ' / ' + O + ' = **' + String(s.fout) + ' MHz**.']),
          };
        }
      }
      if (kind === 'O') {
        for (;;) {
          const fin = rng.pick(FINS), N = rng.int(1, 3), M = rng.int(4, 64), O = rng.int(2, 30);
          const s = F.pll(fin, N, M, O);
          if (!s.valid || !near(s.fout * 1000)) continue;
          return {
            type: 'numeric',
            q: 'A PLL with $f_{in}$ = **' + fin + ' MHz**, **N = ' + N + '** and **M = ' + M + '** is locked. Which output divider O gives $f_{out}$ = **' + String(s.fout) + ' MHz**?',
            answer: O,
            tolerance: 0,
            calc: { expr: fin + '/' + N + '*' + M + '/' + String(s.fout), label: R`$O = f_{VCO} / f_{out}$, with $f_{VCO} = f_{in} \cdot M / N$ in MHz` },
            hint: 'Find the VCO frequency first; the output divider only divides it.',
            solution: steps(s).concat(['$O = f_{VCO}/f_{out}$ = ' + n4(s.fvco) + ' / ' + String(s.fout) + ' = **' + O + '**.']),
          };
        }
      }
      if (kind === 'M') {
        for (;;) {
          const fin = rng.pick(FINS), N = rng.int(1, 2), O = rng.int(2, 16);
          const fout = rng.pick([40, 50, 60, 66, 74.25, 75, 80, 90, 100, 108, 120, 125, 133, 148.5, 150, 160, 200, 250, 300, 400]);
          const M = (fout * O * N) / fin;
          if (!near(M)) continue;
          const s = F.pll(fin, N, Math.round(M), O);
          if (!s.valid) continue;
          return {
            type: 'numeric',
            q: 'You need **' + fout + ' MHz** from a **' + fin + ' MHz** crystal. The PLL is set to **N = ' + N + '** and **O = ' + O + '**. Which feedback divider M do you need?',
            answer: s.M,
            tolerance: 0,
            calc: { expr: fout + '*' + O + '*' + N + '/' + fin, label: R`$M = f_{out} \cdot O \cdot N / f_{in}$` },
            hint: R`The VCO must run at $f_{out} \cdot O$, and $f_{VCO} = f_{in} \cdot M/N$.`,
            solution: [
              R`The VCO must run at $f_{out} \cdot O$ = ` + fout + ' × ' + O + ' = ' + n4(s.fvco) + ' MHz — inside ' + P.vco[0] + '–' + P.vco[1] + ' MHz.',
              R`$M = f_{VCO} \cdot N / f_{in}$ = ` + n4(s.fvco) + ' × ' + N + ' / ' + fin + ' = **' + s.M + '**.',
              'Check the phase detector: ' + fin + ' / ' + N + ' = ' + n4(s.fpfd) + ' MHz, inside ' + P.pfd[0] + '–' + P.pfd[1] + ' MHz.',
            ],
          };
        }
      }
      // which of four settings is legal?
      for (;;) {
        const fin = rng.pick([12, 20, 25, 27, 50]);
        const pick = (test) => {
          for (let k = 0; k < 400; k++) {
            const s = F.pll(fin, rng.int(1, 8), rng.int(2, 64), rng.int(1, 12));
            if (test(s)) return s;
          }
          return null;
        };
        const good = pick((s) => s.valid);
        const lowPfd = pick((s) => s.fpfd < P.pfd[0]);
        const hiVco = pick((s) => s.fpfd >= P.pfd[0] && s.fvco > P.vco[1]);
        const loVco = pick((s) => s.fpfd >= P.pfd[0] && s.fvco < P.vco[0]);
        const all = [good, lowPfd, hiVco, loVco];
        if (all.some((s) => !s)) continue;
        const label = (s) => 'N = ' + s.N + ', M = ' + s.M + ', O = ' + s.O;
        if (new Set(all.map(label)).size < 4) continue;
        const why = (s) => (s.valid ? 'legal' : /phase/.test(s.reason) ? 'phase detector too slow' : s.fvco > P.vco[1] ? 'VCO too fast' : 'VCO too slow');
        return {
          type: 'mcq',
          q: 'The PLL runs from a **' + fin + ' MHz** reference. Its limits: ' + RANGES + '. Which setting can the tools accept?',
          choices: all.map(label),
          answer: 0,
          hint: R`Check $f_{in}/N$ against the phase-detector range and $f_{in} \cdot M/N$ against the VCO range.`,
          solution: all.map((s) => label(s) + ': $f_{PFD}$ = ' + n4(s.fpfd) + ' MHz, $f_{VCO}$ = ' + n4(s.fvco) + ' MHz → ' + (s.valid ? '**legal**, $f_{out}$ = ' + n4(s.fout) + ' MHz.' : why(s) + '.')),
        };
      }
    },
  });

  /* ============================================================ block RAM */
  EL.exercise({
    id: 'bram-blocks',
    subcategory: 'hdl-fpga',
    lesson: 'fpga-architecture',
    title: 'How many block RAMs?',
    description: 'Fit a memory of a given depth and width into 18 Kbit block RAMs: try each width × depth shape and count the blocks.',
    difficulty: 2,
    generate(rng) {
      for (;;) {
        const words = rng.pick([rng.int(2, 40) * 100, 2 ** rng.int(8, 14), rng.int(3, 30) * 128 + rng.pick([0, 0, 64])]);
        const width = rng.pick([1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 16, 18, 20, 24, 27, 32, 36, 40, 48, 64, 72]);
        const r = F.bramCount(words, width);
        if (r.blocks > 64 || words * width < 2048) continue;
        const shapes = F.BRAM.map(F.bramLabel).join(', ');
        return {
          type: 'numeric',
          q: 'A design needs a memory of **' + big(words) + ' words × ' + width + ' bits**. One 18 Kbit block RAM can be set to ' + shapes + ' (words × bits), and every block of this memory uses the same shape. What is the fewest number of blocks?',
          answer: r.blocks,
          tolerance: 0,
          calc: [
            { expr: width + '/' + r.cfg.w, label: 'Best shape ' + F.bramLabel(r.cfg) + ': blocks side by side', round: 'up' },
            { expr: words + '/' + r.cfg.d, label: 'Blocks stacked', round: 'up' },
            { expr: r.cols + '*' + r.rows, label: 'Blocks in all' },
          ],
          hint: 'For each shape: blocks side by side = ⌈width ÷ block width⌉, blocks stacked = ⌈words ÷ block depth⌉. Multiply, then take the smallest.',
          solution: r.all
            .map((a) => F.bramLabel(a.cfg) + ': ⌈' + width + '/' + a.cfg.w + '⌉ = ' + a.cols + ' wide × ⌈' + big(words) + '/' + big(a.cfg.d) + '⌉ = ' + a.rows + ' deep = ' + a.blocks + (a === r.all.find((b) => b.cfg === r.cfg) ? ' ✓' : ''))
            .concat(['Fewest: **' + r.blocks + '** block' + (r.blocks > 1 ? 's' : '') + ' (' + F.bramLabel(r.cfg) + '). The memory holds ' + big(words * width) + ' bits; the blocks offer ' + big(r.blocks * r.cfg.w * r.cfg.d) + '.']),
        };
      }
    },
  });

  /* ============================================================ LUT counting */
  EL.exercise({
    id: 'fpga-lut-count',
    subcategory: 'hdl-fpga',
    lesson: 'synthesis-timing',
    title: 'LUTs and logic levels for a wide gate',
    description: 'Count the fewest k-input LUTs, or the fewest LUT levels, that synthesis needs for a wide AND, OR or parity function.',
    difficulty: 2,
    generate(rng) {
      const k = rng.pick([4, 6]);
      const n = rng.int(k + 1, 64);
      const fn = rng.pick([['AND', 'an AND of'], ['OR', 'an OR of'], ['XOR', 'the parity (XOR) of']]);
      const t = F.lutTree(n, k);
      if (rng.bool(0.55)) {
        return {
          type: 'numeric',
          q: 'Synthesis maps ' + fn[1] + ' **' + n + ' inputs** into **' + k + '-input LUTs**. What is the fewest number of LUTs?',
          answer: t.luts,
          tolerance: 0,
          calc: { expr: '(' + n + '-1)/(' + k + '-1)', label: '$(n - 1) / (k - 1)$, rounded up', round: 'up' },
          hint: 'Each LUT takes ' + k + ' signals and gives back one, so every LUT removes ' + (k - 1) + ' signals.',
          solution: [
            'Start with ' + n + ' signals and finish with 1: ' + (n - 1) + ' signals have to disappear.',
            'Each ' + k + '-input LUT replaces ' + k + ' signals by 1, removing ' + (k - 1) + '. (A LUT may mix outputs of other LUTs with spare raw inputs.)',
            '⌈' + (n - 1) + ' / ' + (k - 1) + '⌉ = **' + t.luts + '** LUTs.',
          ],
        };
      }
      const chain = [n];
      while (chain[chain.length - 1] > 1) chain.push(Math.ceil(chain[chain.length - 1] / k));
      return {
        type: 'numeric',
        q: 'Synthesis maps ' + fn[1] + ' **' + n + ' inputs** into **' + k + '-input LUTs**, aiming for the shortest delay. How many LUT levels does the slowest input pass through?',
        answer: t.levels,
        tolerance: 0,
        calc: { expr: 'log(' + n + ')/log(' + k + ')', label: R`$\log_{` + k + '} ' + n + '$, rounded up', round: 'up' },
        hint: 'One level of LUTs cuts the number of signals by up to ' + k + ' times.',
        solution: [
          'Each level turns up to ' + k + ' signals into one: ' + chain.join(' → ') + '.',
          'That takes **' + t.levels + '** levels: ' + k + ' to the power ' + (t.levels - 1) + ' = ' + k ** (t.levels - 1) + ' inputs are too few, ' + k + ' to the power ' + t.levels + ' = ' + k ** t.levels + R` are enough. In one line: $\lceil \log_{` + k + '} ' + n + R` \rceil$ = ` + t.levels + '.',
        ],
      };
    },
  });

  /* ============================================================ slack and Fmax */
  const PERIODS = [[1000, '100'], [800, '125'], [625, '160'], [500, '200'], [400, '250'], [320, '312.5'], [250, '400']]; // hundredths of ns
  /** A random register-to-register path in hundredths of a nanosecond. */
  function randomPath(rng) {
    const cells = [];
    const L = rng.int(1, 4);
    cells.push(['net', rng.range(20, 90, 5)]);
    for (let i = 0; i < L; i++) {
      if (i === L - 1 && rng.bool(0.3)) cells.push(['carry chain', rng.range(30, 90, 5)]);
      else cells.push(['LUT', rng.range(20, 40, 5)]);
      cells.push(['net', rng.range(20, 90, 5)]);
    }
    return { tcq: rng.range(30, 50, 5), tsu: rng.range(5, 15, 5), skew: rng.range(-15, 15, 5), cells };
  }
  const pathText = (p) => p.cells.map((c) => c[0] + ' ' + ns(c[1])).join(' → ');
  const skewText = (s) => (s === 0 ? '0' : (s > 0 ? '+' : '−') + ns(Math.abs(s)));
  /** " + 0.15" or " − 0.1" (adds a signed term to a sum written out in text). */
  const plusMinus = (h) => (h < 0 ? ' − ' : ' + ') + ns(Math.abs(h));

  EL.exercise({
    id: 'sta-slack-fmax',
    subcategory: 'hdl-fpga',
    lesson: 'synthesis-timing',
    title: 'Setup slack and Fmax of a path',
    description: 'Add up a timing path — clock-to-Q, LUTs, routing, setup time and clock skew — to find its setup slack at a given clock, or the highest clock it can run at.',
    difficulty: 2,
    generate(rng) {
      for (;;) {
        const p = randomPath(rng);
        const [T, fTxt] = rng.pick(PERIODS);
        const logic = p.cells.reduce((s, c) => s + c[1], 0);
        const arrival = p.tcq + logic;
        const required = T + p.skew - p.tsu;
        const slack = required - arrival;
        const minT = arrival + p.tsu - p.skew;
        if (slack < -150 || slack > 350 || Math.abs(slack) < 5) continue;
        const head =
          'A register-to-register path: clock-to-Q **' + ns(p.tcq) + ' ns**, then ' + pathText(p) + ' (ns), into a flip-flop with setup time **' + ns(p.tsu) + ' ns**. ' +
          'Clock skew (capture clock arrival minus launch clock arrival): **' + skewText(p.skew) + ' ns**.';
        const sumE = [p.tcq].concat(p.cells.map((c) => c[1])).map(ns).join('+');
        const sgn = (h) => (h < 0 ? '-' : '+') + ns(Math.abs(h));
        const s1 = 'Arrival = $t_{cq}$ + cells = ' + ns(p.tcq) + ' + ' + p.cells.map((c) => ns(c[1])).join(' + ') + ' = ' + ns(arrival) + ' ns.';
        if (rng.bool(0.5)) {
          return {
            type: 'numeric',
            q: head + ' What is the setup slack at **' + fTxt + ' MHz** (T = ' + ns(T) + ' ns)?',
            answer: slack / 100,
            unit: 'ns',
            tolerance: 0.001,
            calc: { expr: '(' + ns(T) + sgn(p.skew) + '-' + ns(p.tsu) + ')-(' + sumE + ')', label: 'Required − arrival, in ns' },
            hint: R`Slack = required − arrival, with required = $T$ + skew − $t_{su}$. A negative answer means the path fails.`,
            solution: [
              s1,
              'Required = $T$ + skew − $t_{su}$ = ' + ns(T) + plusMinus(p.skew) + ' − ' + ns(p.tsu) + ' = ' + ns(required) + ' ns.',
              'Slack = ' + ns(required) + ' − ' + ns(arrival) + ' = **' + nsS(slack) + ' ns** — ' + (slack >= 0 ? 'the path meets timing.' : 'a violation: the data arrives too late.'),
            ],
          };
        }
        return {
          type: 'numeric',
          q: head + ' What is the highest clock frequency this path allows ($F_{max}$)?',
          answer: 100000 / minT,
          unit: 'MHz',
          tolerance: 0.005,
          calc: [{ expr: sumE + '+' + ns(p.tsu) + sgn(-p.skew), label: '$T_{min}$ = arrival + $t_{su}$ − skew, in ns' }, { expr: '1/(Ans*1e-9)' }],
          hint: R`The slack is zero when $T$ = arrival + $t_{su}$ − skew.`,
          solution: [
            s1,
            'Smallest period: $T_{min}$ = arrival + $t_{su}$ − skew = ' + ns(arrival) + ' + ' + ns(p.tsu) + plusMinus(-p.skew) + ' = ' + ns(minT) + ' ns.',
            R`$F_{max} = 1/T_{min}$ = 1000 / ` + ns(minT) + ' = **' + n4(100000 / minT) + ' MHz**.',
          ],
        };
      }
    },
  });

  /* ============================================================ pipelining */
  EL.exercise({
    id: 'pipeline-fmax',
    subcategory: 'hdl-fpga',
    lesson: 'synthesis-timing',
    title: 'Pipelining a slow path',
    description: 'Decide where one pipeline register helps most and what $F_{max}$ becomes, or how many registers a long path needs to reach a target clock.',
    difficulty: 3,
    generate(rng) {
      if (rng.bool(0.55)) {
        for (;;) {
          const n = rng.int(4, 6);
          const blocks = [];
          for (let i = 0; i < n; i++) blocks.push(rng.range(40, 250, 10));
          const ov = rng.range(40, 70, 5); // t_cq + t_su, hundredths
          const total = blocks.reduce((a, b) => a + b, 0);
          const cuts = [];
          for (let i = 1; i < n; i++) {
            const a = blocks.slice(0, i).reduce((x, y) => x + y, 0);
            cuts.push({ i, a, b: total - a, worst: Math.max(a, total - a) });
          }
          const best = cuts.reduce((m, c) => (c.worst < m.worst ? c : m), cuts[0]);
          const nBest = cuts.filter((c) => c.worst === best.worst).length;
          if (nBest > 1) continue; // one clear best place
          const T1 = best.worst + ov;
          const names = 'ABCDEF'.slice(0, n).split('');
          return {
            type: 'numeric',
            q: 'A path between two registers runs through blocks ' + names.map((x, i) => x + ' (' + ns(blocks[i]) + ' ns)').join(', ') + ' in that order. Each register adds $t_{cq} + t_{su}$ = **' + ns(ov) + ' ns**. You may add **one** pipeline register between two blocks. What is the best $F_{max}$ you can reach?',
            answer: 100000 / T1,
            unit: 'MHz',
            tolerance: 0.005,
            calc: [
              { expr: (best.a >= best.b ? blocks.slice(0, best.i) : blocks.slice(best.i)).map(ns).join('+') + '+' + ns(ov), label: '$T_{min}$: the slower half plus the register overhead, in ns' },
              { expr: '1/(Ans*1e-9)' },
            ],
            hint: 'Try every boundary: the clock period is set by the slower of the two halves, plus the register overhead.',
            solution: [
              'Now: ' + ns(total) + ' + ' + ns(ov) + ' = ' + ns(total + ov) + ' ns → ' + n4(100000 / (total + ov)) + ' MHz.',
              'Possible cuts (first half | second half): ' + cuts.map((c) => names.slice(0, c.i).join('') + '|' + names.slice(c.i).join('') + ' = ' + ns(c.a) + ' | ' + ns(c.b)).join('; ') + '.',
              'Best: after ' + names[best.i - 1] + ', slower half ' + ns(best.worst) + ' ns. $T_{min}$ = ' + ns(best.worst) + ' + ' + ns(ov) + ' = ' + ns(T1) + ' ns, $F_{max}$ = **' + n4(100000 / T1) + ' MHz** — and the result comes out one clock later.',
            ],
          };
        }
      }
      for (;;) {
        const L = rng.range(400, 2400, 50); // hundredths of ns of logic
        const ov = rng.range(40, 70, 5);
        const f = rng.pick([150, 200, 250, 300, 400, 500]);
        const T = 100000 / f;
        const avail = T - ov;
        if (avail <= 60) continue;
        const ratio = L / avail;
        if (Math.abs(ratio - Math.round(ratio)) < 0.03) continue; // not on a knife edge
        const stages = Math.ceil(ratio);
        if (stages < 2 || stages > 12) continue;
        return {
          type: 'numeric',
          q: 'A datapath has **' + ns(L) + ' ns** of logic between its input and output registers, which can be split into equal parts. Every register adds $t_{cq} + t_{su}$ = **' + ns(ov) + ' ns**. How many pipeline registers must you add so that it runs at **' + f + ' MHz**?',
          answer: stages - 1,
          tolerance: 0,
          calc: [
            { expr: '1000/' + f + '-' + ns(ov), label: 'Logic allowed per stage, in ns' },
            { expr: ns(L) + '/Ans', label: 'Stages needed', round: 'up' },
            { expr: stages + '-1', label: 'Registers between the stages' },
          ],
          hint: 'At ' + f + ' MHz each stage may hold the clock period minus the register overhead. Count the stages, then the registers between them.',
          solution: [
            'Period: 1000 / ' + f + ' = ' + n4(T / 100) + ' ns. Logic allowed per stage: ' + n4(T / 100) + ' − ' + ns(ov) + ' = ' + n4(avail / 100) + ' ns.',
            'Stages needed: ⌈' + ns(L) + ' / ' + n4(avail / 100) + '⌉ = ⌈' + n4(ratio) + '⌉ = ' + stages + '.',
            stages + ' stages need **' + (stages - 1) + '** extra register' + (stages > 2 ? 's' : '') + ' — and the result arrives ' + (stages - 1) + ' clock' + (stages > 2 ? 's' : '') + ' later.',
          ],
        };
      }
    },
  });

  /* ============================================================ synchronizer MTBF */
  const YEAR = 3.156e7;
  const timeText = (s) => (s >= YEAR ? F.sci(s / YEAR, 3) + ' years' : s >= 86400 ? F.sci(s / 86400, 3) + ' days' : s >= 3600 ? F.sci(s / 3600, 3) + ' hours' : F.sci(s, 3) + ' s');

  EL.exercise({
    id: 'cdc-mtbf',
    subcategory: 'hdl-fpga',
    lesson: 'clock-domains',
    title: 'Synchronizer MTBF',
    description: R`Use $\text{MTBF} = e^{t_r/\tau} / (T_w \, f_{clk} \, f_{data})$ to rate a synchronizer, or to choose how many flip-flops it needs.`,
    difficulty: 3,
    generate(rng) {
      for (;;) {
        const fclk = rng.pick([100, 125, 200, 250, 400, 500]);
        const fdata = rng.pick([1, 2, 5, 10, 20, 50].filter((f) => f <= fclk / 4));
        const tau = rng.pick([0.05, 0.08, 0.1, 0.15, 0.2]);
        const tw = rng.pick([0.02, 0.05, 0.1]);
        const ov = rng.pick([0.3, 0.4, 0.5, 0.6]);
        const T = 1000 / fclk;
        const per = T - ov; // resolution time per added stage
        const mt = (n) => F.mtbf({ tr: (n - 1) * per * 1e-9, tau: tau * 1e-9, tw: tw * 1e-9, fclk: fclk * 1e6, fdata: fdata * 1e6 });
        const head =
          'Clock **' + fclk + ' MHz** (T = ' + n4(T) + ' ns), data changing **' + fdata + ' million** times a second, flip-flops with τ = **' + tau + ' ns**, $T_w$ = **' + tw + R` ns** and $t_{cq} + t_{su}$ = **` + ov + ' ns**.';
        const denom = R`$T_w f_{clk} f_{data}$ = ` + tw + 'e-9 × ' + fclk + 'e6 × ' + fdata + 'e6 = ' + F.sci(tw * 1e-9 * fclk * 1e6 * fdata * 1e6, 3) + ' per second.';
        if (rng.bool(0.55)) {
          const n = rng.pick([2, 2, 3]);
          const tr = (n - 1) * per;
          const m = mt(n);
          if (m < 1e-3 || m > 1e22 || tr / tau > 60) continue;
          return {
            type: 'numeric',
            q: head + ' What is the MTBF of a **' + n + '-flip-flop** synchronizer, in seconds? (Each added flip-flop gives $t_r$ one more period minus $t_{cq} + t_{su}$.)',
            answer: m,
            tolerance: 0.03,
            calc: { expr: EL.calc.expr`exp(${n - 1}*(1000/${fclk}-${ov})/${tau})/(${tw}e-9*${fclk}e6*${fdata}e6)`, label: R`$e^{t_r/\tau} / (T_w \, f_{clk} \, f_{data})$` },
            hint: R`$t_r = (n-1)(T - t_{cq} - t_{su})$. Then evaluate $e^{t_r/\tau}$ and divide by $T_w f_{clk} f_{data}$.`,
            solution: [
              '$t_r$ = (' + n + ' − 1) × (' + n4(T) + ' − ' + ov + ') = ' + n4(tr) + ' ns, so $t_r/\\tau$ = ' + n4(tr) + ' / ' + tau + ' = ' + n4(tr / tau) + '.',
              '$e^{' + n4(tr / tau) + '}$ = ' + F.sci(Math.exp(tr / tau), 3) + '; ' + denom,
              'MTBF = ' + F.sci(Math.exp(tr / tau), 3) + ' / ' + F.sci(tw * 1e-9 * fclk * 1e6 * fdata * 1e6, 3) + ' = **' + F.sci(m, 3) + ' s**' + (m >= 3600 ? ' (' + timeText(m) + ').' : '.'),
            ],
          };
        }
        const target = rng.pick([[YEAR * 10, '10 years'], [YEAR * 100, '100 years'], [YEAR * 1000, '1000 years'], [YEAR * 1e6, 'a million years']]);
        let n = 2;
        while (mt(n) < target[0] && n < 8) n++;
        if (n > 5) continue;
        if (mt(n) / target[0] < 3 || (n > 2 && target[0] / mt(n - 1) < 3)) continue; // keep clear of the boundary
        return {
          type: 'numeric',
          q: head + ' How many flip-flops (at least 2) must the synchronizer have for an MTBF of at least **' + target[1] + '**? (Each added flip-flop gives $t_r$ one more period minus $t_{cq} + t_{su}$.)',
          answer: n,
          tolerance: 0,
          calc: [
            { expr: '3.156e7*' + { '10 years': '10', '100 years': '100', '1000 years': '1000', 'a million years': '1e6' }[target[1]], label: 'Target MTBF in seconds (one year ≈ 3.156e7 s)' },
            { expr: EL.calc.expr`1+${tau}*ln(Ans*${tw}e-9*${fclk}e6*${fdata}e6)/(1000/${fclk}-${ov})`, label: R`$n = 1 + \tau \ln(\text{MTBF} \cdot T_w f_{clk} f_{data}) / (T - t_{cq} - t_{su})$, rounded up`, round: 'up' },
          ],
          hint: R`Each extra flip-flop multiplies the MTBF by $e^{(T - t_{cq} - t_{su})/\tau}$.`,
          solution: [
            denom,
            'Each extra stage adds ' + n4(per) + ' ns of resolution time, a factor $e^{' + n4(per / tau) + '}$ = ' + F.sci(Math.exp(per / tau), 3) + '.',
            Array.from({ length: n - 1 }, (_, i) => i + 2).map((k) => k + ' flip-flops: ' + timeText(mt(k))).join('; ') + '.',
            'The target is ' + target[1] + ' (' + F.sci(target[0], 3) + ' s), so **' + n + '** flip-flops.',
          ],
        };
      }
    },
  });

  /* ============================================================ Gray pointers */
  EL.exercise({
    id: 'gray-pointer',
    subcategory: 'hdl-fpga',
    lesson: 'clock-domains',
    title: 'Gray-code pointers and FIFO flags',
    description: 'Convert FIFO pointers between binary and Gray code, and read full or empty from two Gray pointers.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['toGray', 'toBin', 'flags', 'flags']);
      if (kind === 'toGray' || kind === 'toBin') {
        const w = rng.int(4, 6);
        const b = rng.int(1, 2 ** w - 1);
        const g = F.gray(b);
        const B = F.bin(b, w), G = F.bin(g, w);
        const ans = kind === 'toGray' ? G : B;
        const answers = [ans];
        const trimmed = ans.replace(/^0+(?=.)/, '');
        if (trimmed !== ans) answers.push(trimmed);
        if (kind === 'toGray') {
          return {
            type: 'text',
            q: 'A ' + w + '-bit FIFO pointer holds ' + b + ' (binary ' + code(B) + '). What does it send across the clock boundary in Gray code? Give all ' + w + ' bits.',
            answer: answers,
            hint: 'Gray = binary XOR (binary shifted right by one): keep the top bit, then each Gray bit is the XOR of two neighboring binary bits.',
            solution: [
              'Binary ' + code(B) + ', shifted right one place: ' + code(F.bin(b >>> 1, w)) + '.',
              'XOR bit by bit: **' + code(G) + '**.',
            ],
          };
        }
        const run = [];
        let acc = 0;
        for (let i = w - 1; i >= 0; i--) {
          acc ^= (g >> i) & 1;
          run.push(acc);
        }
        return {
          type: 'text',
          q: 'The synchronized Gray pointer reads ' + code(G) + '. Convert it back to binary (' + w + ' bits) so the receiving side can subtract.',
          answer: answers,
          hint: 'Keep the top bit; each next binary bit is the previous binary bit XOR the next Gray bit.',
          solution: [
            'Binary bit = previous binary bit XOR Gray bit, from the left: ' + run.join(', ') + '.',
            code(G) + ' (Gray) = **' + code(B) + '** = ' + b + '.',
          ],
        };
      }
      // full / empty / neither, depth 8 (4-bit pointers) or 16 (5-bit pointers)
      const w = rng.pick([4, 5]);
      const depth = 2 ** (w - 1);
      const which = rng.pick(['full', 'empty', 'neither']);
      const r = rng.int(0, 2 ** w - 1);
      const fill = which === 'full' ? depth : which === 'empty' ? 0 : rng.int(1, depth - 1);
      const wp = (r + fill) % 2 ** w;
      const gw = F.gray(wp), gr = F.gray(r);
      const mask = 3 << (w - 2);
      const choices = ['Full', 'Empty', 'Neither full nor empty'];
      return {
        type: 'mcq',
        q: 'An asynchronous FIFO of depth ' + depth + ' uses ' + w + '-bit Gray pointers. The write pointer is ' + code(F.bin(gw, w)) + ' and the read pointer is ' + code(F.bin(gr, w)) + '. Is the FIFO full, empty or neither?',
        choices,
        fixedOrder: true,
        answer: choices.indexOf(which === 'full' ? 'Full' : which === 'empty' ? 'Empty' : 'Neither full nor empty'),
        hint: 'Empty: the pointers are equal. Full: they are equal except the top two bits, which are inverted.',
        solution: [
          'Write pointer ' + code(F.bin(gw, w)) + ' = binary ' + wp + '; read pointer ' + code(F.bin(gr, w)) + ' = binary ' + r + '.',
          'Read pointer with the top two bits inverted: ' + code(F.bin(gr ^ mask, w)) + (which === 'full' ? ' — equal to the write pointer.' : '.'),
          'Words stored = (' + wp + ' − ' + r + ') mod ' + 2 ** w + ' = ' + fill + ' → **' + (which === 'full' ? 'full' : which === 'empty' ? 'empty' : 'neither') + '**.',
        ],
      };
    },
  });

  /* ============================================================ FIFO depth */
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  EL.exercise({
    id: 'async-fifo-depth',
    subcategory: 'hdl-fpga',
    lesson: 'clock-domains',
    title: 'How deep must the FIFO be?',
    description: 'A burst arrives faster than the other clock domain can read it: find how many words pile up, and the FIFO depth to build.',
    difficulty: 2,
    generate(rng) {
      for (;;) {
        const fw = rng.pick([100, 125, 150, 200, 250, 300]);
        const fr = rng.pick([50, 75, 80, 100, 125, 150, 200].filter((f) => f < fw));
        const every = rng.pick([1, 1, 2, 3]); // the reader takes a word every `every` read cycles
        if (!fr) continue;
        const num = fr, den = fw * every;
        const g = gcd(num, den);
        const q = den / g, p = num / g;
        const m = rng.int(1, Math.max(1, Math.floor(4096 / q)));
        const B = q * m;
        if (B < 32 || B > 4096) continue;
        const reads = (B * p) / q;
        const depth = B - reads;
        if (depth < 4) continue;
        const pow = 2 ** Math.ceil(Math.log2(depth));
        const askPow = rng.bool(0.35);
        const readTxt = every === 1 ? 'reads one word every clock cycle' : 'reads one word every ' + every + ' clock cycles';
        return {
          type: 'numeric',
          q:
            'A writer at **' + fw + ' MHz** sends bursts of **' + B + '** words, one per clock. The reader at **' + fr + ' MHz** ' + readTxt + ', and the bursts are far enough apart for the FIFO to drain. ' +
            (askPow ? 'Ignoring the few cycles of synchronizer delay, what is the smallest power-of-two depth that never overflows?' : 'Ignoring the few cycles of synchronizer delay, how many words must the FIFO hold at least?'),
          answer: askPow ? pow : depth,
          tolerance: 0,
          calc: [{ expr: B + '-' + B + '*' + fr + '/' + (every > 1 ? '(' + fw + '*' + every + ')' : fw), label: 'Burst minus the words read during it' }].concat(
            askPow ? [{ expr: 'log(Ans)/log(2)', label: '$\\log_2$ of the depth, rounded up', round: 'up' }, { expr: '2^' + Math.log2(pow), label: 'Next power of two' }] : []
          ),
          hint: 'The burst lasts (burst length) / (write clock). Count how many words the reader removes in that time; the rest must wait in the FIFO.',
          solution: [
            'Burst length: ' + B + ' words / ' + fw + ' MHz = ' + n4(B / fw) + ' µs.',
            'Reader rate: ' + fr + ' MHz' + (every > 1 ? ' / ' + every + ' = ' + n4(fr / every) : '') + ' words per µs, so it takes ' + n4(B / fw) + ' × ' + n4(fr / every) + ' = ' + reads + ' words during the burst.',
            'Left in the FIFO: ' + B + ' − ' + reads + ' = ' + (askPow ? depth + ' words; the next power of two is **' + pow + '**.' : '**' + depth + '** words (in practice round up to ' + pow + ').'),
          ],
        };
      }
    },
  });
})();
