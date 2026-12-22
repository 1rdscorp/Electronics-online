/* Practice generators for pipelining, I/O and interrupts, caches and virtual memory.
 * Pipeline and cache answers come from the same models as the sims (EL.archKit). */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.archKit;
  const r2 = (v) => Math.round(v * 100) / 100;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const num = (v, d = 3) => String(+v.toFixed(d));
  const listing = (lines) => '```asm\n' + lines.join('\n') + '\n```';
  /** Accepted spellings of a hex value: 0FFE, 0x0FFE, FFE, 0xFFE, $0FFE, 0FFEh. */
  const hexAns = (n, d = 4) => {
    const full = A.hex(n, d), short = A.hex(n, 1);
    return Array.from(new Set([full, '0x' + full, '$' + full, full + 'h', short, '0x' + short, '$' + short, short + 'h']));
  };
  const hx = (n, d = 4) => '0x' + A.hex(n, d);
  const cyc = (n) => n + (n === 1 ? ' cycle' : ' cycles');
  /** Large numbers with US thousands separators from five digits on (115,200), smaller ones plain (4096). */
  const big = (v) => (Math.abs(v) >= 10000 ? Number(v).toLocaleString('en-US', { maximumFractionDigits: 3 }) : String(v));
  /** 'A' or 'An' before a size such as "8 KB" or "128-byte". */
  const an = (t) => (/^(8|11|18)\b|^8\d\b|^8\d\d\b/.test(String(t)) ? 'An' : 'A');

  /* ================================================================ pipelining */
  EL.exercise({
    id: 'pipeline-timing',
    subcategory: 'computer',
    lesson: 'pipelining',
    title: 'Pipeline clock period, latency, total time and speedup',
    description: 'Given the stage delays and the pipeline-register overhead, find $T_{clk}$, the latency of one instruction, the time for $N$ instructions or the speedup over the unpipelined design.',
    difficulty: 2,
    generate(rng) {
      const k = rng.int(3, 6);
      const d = Array.from({ length: k }, () => rng.int(8, 40) * 10);
      const treg = rng.pick([10, 20, 25, 30, 40, 50]);
      const N = rng.pick([10, 20, 50, 100, 200, 1000]);
      const sum = d.reduce((a, b) => a + b, 0);
      const mx = Math.max(...d);
      const T1 = sum + treg, T = mx + treg;
      const kind = rng.pick(['clk', 'latency', 'total', 'total', 'speedup', 'speedup']);
      const intro = 'A ' + k + '-stage pipeline has stage delays of **' + d.join(', ') + ' ps**; each pipeline register adds **' + treg + ' ps** (clock-to-Q + setup). ';
      const s1 = R`$T_{clk} = \max(t_i) + t_{reg} = ` + mx + ' + ' + treg + ' = ' + T + '$ ps.';
      if (kind === 'clk')
        return { type: 'numeric', q: intro + 'What is the shortest clock period?', answer: T, unit: 'ps', tolerance: 0, calc: { expr: mx + '+' + treg }, hint: 'The clock must cover the slowest stage plus one register.', solution: [s1] };
      if (kind === 'latency')
        return {
          type: 'numeric',
          q: intro + 'What is the latency of one instruction (from the start of its fetch to the end of its last stage)?',
          answer: k * T,
          unit: 'ps',
          tolerance: 0,
          calc: { expr: k + '*(' + mx + '+' + treg + ')' }, // in ps
          hint: 'Every stage takes a whole clock period.',
          solution: [s1, R`Latency $= k \cdot T_{clk} = ` + k + R` \times ` + T + ' = $ **' + k * T + ' ps** (the unpipelined design needs only ' + T1 + ' ps).'],
        };
      if (kind === 'total') {
        const t = (k + N - 1) * T;
        return {
          type: 'numeric',
          q: intro + 'How long does the pipeline take to execute **' + N + '** instructions, with no stalls? Give the answer in ns.',
          answer: r3(t / 1000),
          unit: 'ns',
          tolerance: 0.001,
          calc: '(' + k + '+' + N + '-1)*' + T + 'e-12',
          hint: R`$t_N = (k + N - 1) \cdot T_{clk}$.`,
          solution: [s1, R`$t_N = (k + N - 1) \cdot T_{clk} = (` + k + ' + ' + N + R` - 1) \times ` + T + ' = ' + big(t) + '$ ps = **' + num(t / 1000) + ' ns**.'],
        };
      }
      const S = (N * T1) / ((k + N - 1) * T);
      return {
        type: 'numeric',
        q: intro + 'Without pipelining the same logic plus one register takes one long clock period per instruction. What is the speedup of the pipeline for **' + N + '** instructions?',
        answer: r2(S),
        tolerance: 0.01,
        calc: [{ expr: d.join('+') + '+' + treg, label: '$T_1$ in ps' }, { expr: N + '*Ans/((' + k + '+' + N + '-1)*' + T + ')', label: 'Speedup' }],
        hint: R`$S = N \cdot T_1 / ((k + N - 1) \cdot T_{clk})$ with $T_1$ = all stage delays + one register.`,
        solution: [
          R`$T_1 = ` + d.join(' + ') + ' + ' + treg + ' = ' + T1 + '$ ps; ' + s1,
          R`$S = \frac{` + N + R` \times ` + T1 + '}{(' + k + ' + ' + N + R` - 1) \times ` + T + '} = $ **' + num(S, 2) + '** (limit for very many instructions: ' + num(T1 / T, 2) + ').',
        ],
      };
    },
  });
  function R(s, ...v) {
    return String.raw(s, ...v);
  }

  /* random short programs with dependences, run through the pipeline model */
  function randomProgram(rng) {
    const regs = [1, 2, 3, 4, 5, 6, 7];
    const ops = ['ADD', 'SUB', 'AND', 'OR'];
    const n = rng.int(3, 4);
    const lines = [];
    const dests = [];
    for (let i = 0; i < n; i++) {
      const isLoad = rng.bool(i === 0 ? 0.6 : 0.3);
      let d = rng.pick(regs.filter((r) => !dests.includes(r)));
      // a source: the result of a recent instruction (most of the time) or another register
      const pickSrc = () => {
        if (dests.length && rng.bool(0.75)) return dests[dests.length - 1 - (rng.bool(0.7) ? 0 : Math.min(1, dests.length - 1))];
        return rng.pick(regs.filter((r) => r !== d));
      };
      if (isLoad) {
        const a = pickSrc();
        lines.push('LOAD  R' + d + ', [R' + a + ']');
      } else {
        const a = pickSrc();
        let b = rng.pick(regs.filter((r) => r !== d && r !== a));
        if (rng.bool(0.3) && dests.length > 1) b = dests[0] !== a ? dests[0] : b;
        lines.push(rng.pick(ops).padEnd(5) + ' R' + d + ', R' + a + ', R' + b);
      }
      dests.push(d);
    }
    return lines;
  }
  EL.exercise({
    id: 'pipeline-stalls',
    subcategory: 'computer',
    lesson: 'pipelining',
    title: 'Stalls and total cycles of a short program',
    description: 'Find the read-after-write dependences in a few instructions and count the clock cycles in the five-stage pipeline, with or without forwarding.',
    difficulty: 2,
    generate(rng) {
      let lines, res, fwd;
      for (let tries = 0; tries < 30; tries++) {
        lines = randomProgram(rng);
        fwd = rng.bool(0.5);
        res = A.pipeline(A.asm(lines), { forwarding: fwd });
        if (res.dataBubbles > 0 || tries > 20) break;
      }
      const askTotal = rng.bool(0.5);
      const n = lines.length;
      const sol = [];
      sol.push('Without hazards ' + n + ' instructions take $4 + ' + n + ' = ' + (4 + n) + '$ cycles. ' + (fwd ? 'With forwarding only a load followed at once by a user of its result stalls (1 cycle).' : 'Without forwarding a user must wait until the producer’s WB: 2 stalls if adjacent, 1 if one instruction lies between.'));
      res.rows.forEach((r, i) => {
        if (i === 0) {
          sol.push('`' + r.ins.text + '`: EX in cycle ' + r.first.EX + '.');
          return;
        }
        const b = r.first.EX - res.rows[i - 1].first.EX - 1;
        sol.push('`' + r.ins.text + '`: EX in cycle ' + r.first.EX + (b ? ' — **' + b + ' bubble' + (b > 1 ? 's' : '') + '** before it' : ' — no stall') + '.');
      });
      sol.push('Bubbles: ' + res.dataBubbles + '; last write-back in cycle **' + res.total + '**.');
      // calculator keys: the bubbles in front of each instruction after the first, and 4 + n + bubbles for the total
      const perIns = res.rows.slice(1).map((r, i) => r.first.EX - res.rows[i].first.EX - 1);
      const calc = askTotal
        ? [{ expr: perIns.join('+'), label: 'Bubbles: the stall cycles in front of each instruction after the first' }, { expr: '4+' + n + '+Ans', label: 'Cycles: 4 to fill the pipeline + ' + n + ' instructions + bubbles' }]
        : { expr: perIns.join('+'), label: 'The stall cycles in front of each instruction after the first' };
      return {
        type: 'numeric',
        q: 'The five-stage pipeline (IF ID EX MEM WB) runs ' + (fwd ? '**with forwarding**' : '**without forwarding**') + ' (registers are written in the first half of WB and read in the second half of ID):\n\n' + listing(lines) + '\n\n' + (askTotal ? 'How many clock cycles pass from the first fetch to the last write-back?' : 'How many stall cycles (bubbles) are inserted in total?'),
        answer: askTotal ? res.total : res.dataBubbles,
        tolerance: 0,
        calc,
        hint: fwd ? 'Look for a LOAD whose result is used by the very next instruction.' : 'Each user must read its operand in or after the producer’s WB cycle.',
        solution: sol,
      };
    },
  });

  EL.exercise({
    id: 'pipeline-cpi',
    subcategory: 'computer',
    lesson: 'pipelining',
    title: 'Effective CPI with load-use stalls and branches',
    description: 'From an instruction mix, the branch strategy and the penalties, find the average CPI and the time per instruction of a pipeline.',
    difficulty: 2,
    generate(rng) {
      const fl = rng.pick([20, 25, 30]);
      const lu = rng.pick([20, 30, 40, 50, 60]);
      const fb = rng.pick([10, 15, 20]);
      const tk = rng.pick([50, 60, 70, 80]);
      const P = rng.pick([1, 2, 3]);
      const strat = rng.pick(['nt', 'nt', 'stall', 'pred']);
      const acc = rng.pick([85, 90, 95]);
      const Tclk = rng.pick([250, 300, 400, 500]);
      const m = strat === 'nt' ? tk / 100 : strat === 'stall' ? 1 : 1 - acc / 100;
      const cpi = 1 + (fl / 100) * (lu / 100) * 1 + (fb / 100) * m * P;
      const askTime = rng.bool(0.4);
      const stratTxt = strat === 'nt' ? 'predicts every branch **not taken** (a taken branch costs ' + cyc(P) + ')' : strat === 'stall' ? '**stalls on every branch** until it is resolved (' + cyc(P) + ' each)' : 'uses a dynamic predictor that is right **' + acc + ' %** of the time (a misprediction costs ' + cyc(P) + ')';
      const mTxt = strat === 'nt' ? 'only taken branches pay: $m = ' + tk / 100 + '$' : strat === 'stall' ? 'every branch pays: $m = 1$' : 'mispredicted branches pay: $m = ' + r2(1 - acc / 100) + '$';
      return {
        type: 'numeric',
        q: 'In a program, **' + fl + ' %** of the instructions are loads, and **' + lu + ' %** of the loads are followed at once by an instruction that uses the loaded value (1 stall each, with forwarding). **' + fb + ' %** of the instructions are branches, **' + tk + ' %** of them taken. The pipeline ' + stratTxt + '.' + (askTime ? ' The clock period is ' + Tclk + ' ps. What is the average time per instruction, in ps?' : ' What is the average CPI?'),
        answer: askTime ? r2(cpi * Tclk) : r3(cpi),
        unit: askTime ? 'ps' : undefined,
        tolerance: 0.005,
        calc: (() => {
          const mE = strat === 'nt' ? EL.calc.n(tk / 100) : strat === 'stall' ? '1' : '(1-' + EL.calc.n(acc / 100) + ')';
          const c = '1+' + EL.calc.n(fl / 100) + '*' + EL.calc.n(lu / 100) + '+' + EL.calc.n(fb / 100) + '*' + mE + '*' + P;
          return askTime ? [{ expr: c, label: 'CPI' }, { expr: 'Ans*' + Tclk, label: 'Time per instruction in ps' }] : { expr: c, label: 'CPI' };
        })(),
        hint: R`$CPI = 1 + f_{lu} \cdot s_{lu} + f_{br} \cdot m \cdot P_{br}$.`,
        solution: [
          'Load-use: $' + fl / 100 + R` \times ` + lu / 100 + R` \times 1 = ` + r3((fl / 100) * (lu / 100)) + '$.',
          'Branches: ' + mTxt + ', so $' + fb / 100 + R` \times ` + r2(m) + R` \times ` + P + ' = ' + r3((fb / 100) * m * P) + '$.',
          '$CPI = 1 + ' + r3((fl / 100) * (lu / 100)) + ' + ' + r3((fb / 100) * m * P) + ' = $ **' + num(cpi) + '**' + (askTime ? R`; time per instruction $= CPI \cdot T_{clk} = ` + num(cpi) + R` \times ` + Tclk + ' = $ **' + num(cpi * Tclk, 2) + ' ps**.' : '.'),
        ],
      };
    },
  });

  /* ================================================================ I/O and interrupts */
  EL.exercise({
    id: 'interrupt-stack',
    subcategory: 'computer',
    lesson: 'io-interrupts',
    title: 'What the interrupt leaves on the stack',
    description: 'Follow the stack pointer through interrupt entry and the pushes of a service routine: return address, where it is stored, and SP afterward (hex).',
    difficulty: 2,
    generate(rng) {
      const sp0 = rng.int(0x0400, 0x7ff0) & 0xfff0 || 0x1000;
      const pc = rng.int(0x0100, 0x3ff0);
      const m = rng.int(1, 3);
      const kind = rng.pick(['ret', 'where', 'spEntry', 'spIsr', 'flags']);
      const rules = 'Word-addressed memory; every instruction is one word. The stack grows toward **lower** addresses and SP points at the last word pushed (a push does SP ← SP − 1, then M[SP] ← value). On an interrupt the CPU finishes the current instruction, then pushes the **PC** (the return address) and then the **flags**, and jumps to the service routine.';
      const setup = ' Before the interrupt, SP = `' + hx(sp0) + '`. The interrupt request arrives while the instruction at `' + hx(pc) + '` is executing.';
      const base = rules + setup;
      const ret = pc + 1;
      const steps = [
        'After the instruction at ' + hx(pc) + ' finishes, PC = ' + hx(ret) + ': that is the **return address**.',
        'Push PC: SP = ' + hx(sp0) + ' − 1 = ' + hx(sp0 - 1) + ', M[' + hx(sp0 - 1) + '] = ' + hx(ret) + '.',
        'Push flags: SP = ' + hx(sp0 - 2) + ', M[' + hx(sp0 - 2) + '] = flags.',
      ];
      if (kind === 'ret') return { type: 'text', q: base + '\n\nWhich return address does the CPU push? (hex)', answer: hexAns(ret), solution: steps.slice(0, 1), hint: 'The PC already points past the instruction that was executing.' };
      if (kind === 'where') return { type: 'text', q: base + '\n\nAt which memory address is the return address stored? (hex)', answer: hexAns(sp0 - 1), solution: steps.slice(0, 2), hint: 'The first push goes to SP − 1.' };
      if (kind === 'flags') return { type: 'text', q: base + '\n\nAt which memory address are the flags stored? (hex)', answer: hexAns(sp0 - 2), solution: steps, hint: 'The flags are pushed after the PC.' };
      if (kind === 'spEntry') return { type: 'text', q: base + '\n\nWhat is SP when the first instruction of the service routine starts? (hex)', answer: hexAns(sp0 - 2), solution: steps, hint: 'Two words were pushed.' };
      const regs = ['R1', 'R2', 'R3'].slice(0, m);
      return {
        type: 'text',
        q: base + ' The service routine starts with ' + regs.map((r) => '`PUSH ' + r + '`').join(', ') + '.\n\nWhat is SP after ' + (m > 1 ? 'these pushes' : 'this push') + '? (hex)',
        answer: hexAns(sp0 - 2 - m),
        solution: steps.concat(['Then ' + m + ' more push' + (m > 1 ? 'es' : '') + ': SP = ' + hx(sp0 - 2) + ' − ' + m + ' = **' + hx(sp0 - 2 - m) + '**. (They are popped again, in reverse order, before the return.)']),
        hint: 'Each push lowers SP by one word.',
      };
    },
  });

  EL.exercise({
    id: 'interrupt-latency',
    subcategory: 'computer',
    lesson: 'io-interrupts',
    title: 'Worst-case interrupt latency',
    description: 'Add up the time interrupts may be disabled, the longest instruction and the entry sequence, and convert cycles to time.',
    difficulty: 2,
    generate(rng) {
      const f = rng.pick([8, 16, 20, 25, 40, 50, 100]);
      const L = rng.int(3, 20);
      const E = rng.int(5, 14);
      const D = rng.pick([0, rng.int(2, 30) * 10]);
      const cyc = D + L + E;
      const askTime = rng.bool(0.6);
      const tUs = cyc / f;
      return {
        type: 'numeric',
        q: 'A processor runs at **' + f + ' MHz**. Its longest instruction takes **' + L + ' cycles**, and entering an interrupt (saving PC and flags, fetching the vector) takes **' + E + ' cycles**. ' + (D ? 'Somewhere in the main program interrupts are disabled for up to **' + D + ' cycles**. ' : 'Interrupts are never disabled by the main program. ') + 'What is the worst-case interrupt latency' + (askTime ? ', in µs?' : ', in clock cycles?'),
        answer: askTime ? r3(tUs) : cyc,
        unit: askTime ? 'µs' : undefined,
        tolerance: askTime ? 0.01 : 0,
        calc: askTime ? '(' + (D ? D + '+' : '') + L + '+' + E + ')/' + f + 'e6' : (D ? D + '+' : '') + L + '+' + E,
        hint: R`$t_{lat,max} = t_{disabled} + t_{longest\ instr} + t_{entry}$.`,
        solution: [
          D ? 'Worst case: the request arrives just after the main program has disabled interrupts, so it waits ' + D + ' cycles; then the longest instruction (' + L + ' cycles) may still have to finish, and entry takes ' + E + ' cycles.' : 'Worst case: the request arrives just after the longest instruction has started, so it waits all ' + L + ' cycles for it to finish; entry then takes ' + E + ' cycles.',
          'Cycles: ' + (D ? D + ' + ' : '') + L + ' + ' + E + ' = **' + cyc + '**' + (askTime ? '; at ' + f + ' MHz one cycle is ' + num(1000 / f, 2) + ' ns, so **' + num(tUs) + ' µs**.' : '.'),
        ],
      };
    },
  });

  EL.exercise({
    id: 'io-overhead',
    subcategory: 'computer',
    lesson: 'io-interrupts',
    title: 'CPU time spent on I/O: interrupts versus DMA',
    description: 'How much of the processor does a serial port or a disk transfer eat up — one interrupt per character, or DMA with one interrupt per block?',
    difficulty: 2,
    generate(rng) {
      const f = rng.pick([16, 25, 50, 100, 200]);
      if (rng.bool(0.5)) {
        const baud = rng.pick([9600, 19200, 38400, 57600, 115200]);
        const C = rng.int(5, 40) * 10;
        const cps = baud / 10;
        const pct = ((cps * C) / (f * 1e6)) * 100;
        return {
          type: 'numeric',
          q: 'A UART receives a continuous stream at **' + big(baud) + ' bit/s**, 10 bits per character (start bit, 8 data bits, stop bit). Each character causes one interrupt that costs **' + C + ' clock cycles** in total (entry, service routine, return). The processor runs at **' + f + ' MHz**. What percentage of the processor’s time goes into these interrupts?',
          answer: +pct.toPrecision(4),
          unit: '%',
          tolerance: 0.01,
          calc: [{ expr: baud + '/10*' + C, label: 'I/O cycles per second' }, { expr: '100*Ans/' + f + 'e6', label: 'Share of the clock cycles, in %' }],
          hint: 'Characters per second × cycles per interrupt, divided by the clock frequency.',
          solution: ['Characters per second: ' + big(baud) + ' / 10 = ' + big(cps) + '.', 'Cycles per second for I/O: ' + big(cps) + ' × ' + C + ' = ' + big(cps * C) + '.', 'Share: ' + big(cps * C) + ' / (' + f + ' × 10⁶) = **' + +pct.toPrecision(4) + ' %**.'],
        };
      }
      // MB/s; at most a quarter of the clock rate, so that the stolen bus cycles (one per byte) leave the CPU most of its time
      const rate = rng.pick([1, 2, 4, 5, 10, 20].filter((r) => r <= f / 4));
      const B = rng.pick([512, 1024, 2048, 4096]);
      const S = rng.int(2, 10) * 10;
      const I = rng.int(10, 40) * 10;
      const bytes = rate * 1e6;
      const cycles = (bytes / B) * (S + I) + bytes * 1;
      const pct = (cycles / (f * 1e6)) * 100;
      return {
        type: 'numeric',
        q: 'A disk delivers **' + rate + ' MB/s** (1 MB = 10⁶ bytes) by DMA in blocks of **' + B + ' bytes**. For each block the CPU spends **' + S + ' cycles** programming the DMA controller and **' + I + ' cycles** in the end-of-block interrupt; in cycle-stealing mode the controller also takes **one bus cycle per byte**, during which the CPU waits. The processor runs at **' + f + ' MHz**. What percentage of the processor’s cycles does the transfer cost?',
        answer: +pct.toPrecision(4),
        unit: '%',
        tolerance: 0.01,
        calc: [{ expr: rate + 'e6/' + B + '*(' + S + '+' + I + ')+' + rate + 'e6', label: 'Cycles per second: blocks × (setup + interrupt) + one stolen cycle per byte' }, { expr: '100*Ans/' + f + 'e6', label: 'Share of the clock cycles, in %' }],
        hint: 'Count per second: blocks × (setup + interrupt) cycles, plus one stolen cycle per byte.',
        solution: [
          'Blocks per second: ' + big(bytes) + ' / ' + B + ' = ' + big(+(bytes / B).toFixed(2)) + '; their cost: × ' + (S + I) + ' = ' + big(+((bytes / B) * (S + I)).toFixed(1)) + ' cycles/s.',
          'Stolen cycles: ' + big(bytes) + ' per second.',
          'Total ' + big(+cycles.toFixed(1)) + ' cycles/s out of ' + f + ' × 10⁶: **' + +pct.toPrecision(4) + ' %**' + (bytes > (bytes / B) * (S + I) ? ' — most of it is the stolen bus cycles; the per-block software cost is small.' : ' — here the per-block software cost outweighs the stolen bus cycles.'),
        ],
      };
    },
  });

  /* ================================================================ caches and virtual memory */
  const sizeTxt = (n) => (n < 1024 ? n + '-byte' : A.bytes(n)); // '256-byte', '8 KB'
  const bitsTxt = (n) => n + (n === 1 ? ' bit' : ' bits');
  EL.exercise({
    id: 'cache-address-split',
    subcategory: 'memory',
    lesson: 'memory-hierarchy',
    title: 'Tag, index and offset bits',
    description: 'From the address width, cache size, block size and associativity, find how many bits are offset, index and tag — or how many sets there are.',
    difficulty: 2,
    generate(rng) {
      const aBits = rng.pick([16, 20, 24, 32, 32]);
      let size, block, ways;
      for (;;) {
        size = 2 ** rng.int(8, aBits >= 24 ? 16 : 13);
        block = rng.pick([4, 8, 16, 32, 64]);
        ways = rng.pick([1, 1, 2, 4, 8, 'full']);
        const lines = size / block;
        if (lines >= 4 && (ways === 'full' || lines >= ways * 2) && size * 8 <= 2 ** aBits) break;
      }
      const G = A.cacheGeometry(size, block, ways, aBits);
      const kind = rng.pick(['off', 'idx', 'idx', 'tag', 'tag', 'sets']);
      const org = G.ways === 1 ? 'direct-mapped' : G.full ? 'fully associative' : G.ways + '-way set-associative';
      const q = an(sizeTxt(size)) + ' **' + sizeTxt(size) + '** ' + org + ' cache with **' + block + '-byte** blocks serves a byte-addressed memory with **' + aBits + '-bit** addresses. ';
      const ask = { off: 'How many address bits form the block offset?', idx: 'How many address bits form the index?', tag: 'How many bits is the tag?', sets: 'How many sets does the cache have?' }[kind];
      const ans = { off: G.offBits, idx: G.idxBits, tag: G.tagBits, sets: G.sets }[kind];
      const setsE = G.full ? '1' : size + '/' + block + (G.ways > 1 ? '/' + G.ways : '');
      const offStep = { expr: 'log(' + block + ')/log(2)', label: 'Offset bits: log₂ of the block size' };
      const idxSteps = G.full ? [{ expr: 'log(1)/log(2)', label: 'Fully associative: one set, so no index bits' }] : [{ expr: setsE, label: 'Sets: lines / ways' }, { expr: 'log(Ans)/log(2)', label: 'Index bits: log₂ of the sets' }];
      const calc = {
        off: offStep,
        idx: idxSteps,
        tag: [offStep, { expr: G.full ? 'log(1)/log(2)' : 'log(' + setsE + ')/log(2)', label: 'Index bits: log₂ of the sets (' + G.sets + ')' }, { expr: aBits + '-' + G.idxBits + '-' + G.offBits, label: 'Tag: the rest of the address' }],
        sets: { expr: setsE, label: 'Sets: lines / ways' },
      }[kind];
      return {
        type: 'numeric',
        q: q + ask,
        answer: ans,
        tolerance: 0,
        calc,
        hint: 'offset = log₂(block size); sets = lines / ways; index = log₂(sets); tag = the rest.',
        solution: [
          'Offset: $\\log_2 ' + block + ' = ' + G.offBits + '$ bits.',
          'Lines: ' + big(size) + ' / ' + block + ' = ' + big(G.lines) + '; sets: ' + big(G.lines) + ' / ' + big(G.ways) + ' = ' + big(G.sets) + (G.full ? ' (fully associative: one set, no index)' : '') + '; index: $\\log_2 ' + big(G.sets) + ' = ' + G.idxBits + '$ ' + (G.idxBits === 1 ? 'bit' : 'bits') + '.',
          'Tag: ' + aBits + ' − ' + G.idxBits + ' − ' + G.offBits + ' = ' + G.tagBits + ' bits.',
          'Answer: **' + big(ans) + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'cache-trace',
    subcategory: 'memory',
    lesson: 'memory-hierarchy',
    title: 'Hits and misses of an address trace',
    description: 'Run a short list of addresses through a small direct-mapped or two-way cache and mark each access hit (H) or miss (M).',
    difficulty: 3,
    generate(rng) {
      const cfgs = [
        { size: 64, block: 16, ways: 1 },
        { size: 64, block: 8, ways: 1 },
        { size: 128, block: 16, ways: 1 },
        { size: 64, block: 16, ways: 2 },
        { size: 128, block: 16, ways: 2 },
      ];
      const cfg = rng.pick(cfgs);
      const G = A.cacheGeometry(cfg.size, cfg.block, cfg.ways, 16);
      let addrs, out;
      for (let tries = 0; tries < 40; tries++) {
        const n = rng.int(6, 8);
        const baseHi = rng.int(1, 0x3f) << 8;
        addrs = [];
        for (let i = 0; i < n; i++) {
          const r = rng.next();
          if (i > 0 && r < 0.3) addrs.push((addrs[rng.int(0, i - 1)] & ~(cfg.block - 1)) + rng.int(0, cfg.block / 4 - 1) * 4); // same block again
          else if (i > 0 && r < 0.55) addrs.push((addrs[rng.int(0, i - 1)] + cfg.size * rng.int(1, 3)) & 0xfffc); // same index, other tag
          else addrs.push(baseHi + rng.int(0, cfg.size / 4 - 1) * 4 + (rng.bool(0.3) ? cfg.size : 0));
        }
        const C = A.Cache({ size: cfg.size, block: cfg.block, ways: cfg.ways, policy: 'lru', write: 'wb', allocate: true });
        out = addrs.map((a) => C.access(a, false));
        const h = out.filter((o) => o.hit).length;
        if (h >= 1 && h <= n - 2) break;
      }
      const hm = out.map((o) => (o.hit ? 'H' : 'M')).join('');
      const org = G.ways === 1 ? 'direct-mapped' : '2-way set-associative (LRU replacement)';
      const rows = out.map((o) => '| `' + A.hex(o.addr, 4) + '` | 0x' + A.hex(o.tag, 1) + ' | ' + o.idx + ' | ' + o.off + ' | ' + (o.hit ? '**H**' : 'M' + (o.victim ? ' (evicts tag 0x' + A.hex(o.victim.tag, 1) + ')' : '')) + ' |').join('\n');
      return {
        type: 'text',
        q: an(cfg.size) + ' **' + cfg.size + '-byte ' + org + '** cache has **' + cfg.block + '-byte** blocks; addresses are 16 bits. It starts empty. The processor reads these addresses (hex), in order:\n\n`' + addrs.map((a) => A.hex(a, 4)).join('  ') + '`\n\nWrite H for a hit and M for a miss for each access, as one string (for example `MMHM…`).',
        answer: [hm, hm.split('').join(' '), hm.split('').join(','), hm.split('').join(', ')],
        hint: 'Offset = ' + bitsTxt(G.offBits) + ', index = ' + bitsTxt(G.idxBits) + ', the rest is the tag. A hit needs the same tag in the indexed set.',
        solution: [
          'Split: offset ' + bitsTxt(G.offBits) + ', index ' + bitsTxt(G.idxBits) + ' (' + G.sets + ' sets), tag ' + bitsTxt(G.tagBits) + '.',
          '| address | tag | set | offset | result |\n|---|---|---|---|---|\n' + rows,
          'Answer: **' + hm + '**.',
        ],
      };
    },
  });

  EL.exercise({
    id: 'amat',
    subcategory: 'memory',
    lesson: 'memory-hierarchy',
    title: 'Average memory access time',
    description: R`Use $t_{avg} = t_{hit} + (1 - h) \cdot t_{miss}$ — for one cache, for two levels, or backward to find the hit ratio a target needs.`,
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['one', 'one', 'two', 'need']);
      if (kind === 'one') {
        const th = rng.pick([1, 1, 2, 3]);
        const h = rng.int(80, 99) / 100;
        const tm = rng.pick([40, 50, 60, 80, 100, 120]);
        const t = th + (1 - h) * tm;
        return {
          type: 'numeric',
          q: 'A cache has a hit time of **' + th + ' ns** and a hit ratio of **' + Math.round(h * 100) + ' %**. A miss costs an extra **' + tm + ' ns** (miss penalty). What is the average memory access time?',
          answer: r3(t),
          unit: 'ns',
          tolerance: 0.005,
          calc: { expr: th + '+(1-' + EL.calc.n(h) + ')*' + tm }, // in ns
          hint: R`$t_{avg} = t_{hit} + (1 - h) \cdot t_{miss}$.`,
          solution: ['$t_{avg} = ' + th + ' + (1 - ' + h + R`) \times ` + tm + ' = ' + th + ' + ' + num((1 - h) * tm) + '$ = **' + num(t) + ' ns**.'],
        };
      }
      if (kind === 'two') {
        const t1 = 1, m1 = rng.pick([3, 4, 5, 8, 10]) / 100, t2 = rng.pick([8, 10, 12, 15]), m2 = rng.pick([10, 20, 25, 30, 40]) / 100, tm = rng.pick([60, 80, 100]);
        const t = t1 + m1 * (t2 + m2 * tm);
        return {
          type: 'numeric',
          q: 'The L1 cache answers in **' + t1 + ' ns** and misses **' + Math.round(m1 * 100) + ' %** of the accesses. Those go to the L2 cache, which answers in **' + t2 + ' ns** and itself misses **' + Math.round(m2 * 100) + ' %** of them. Main memory adds **' + tm + ' ns** on an L2 miss. What is the average access time?',
          answer: r3(t),
          unit: 'ns',
          tolerance: 0.005,
          calc: { expr: t1 + '+' + EL.calc.n(m1) + '*(' + t2 + '+' + EL.calc.n(m2) + '*' + tm + ')' }, // in ns
          hint: R`$t_{avg} = t_{L1} + m_1 \cdot (t_{L2} + m_2 \cdot t_{mem})$.`,
          solution: ['Penalty of an L1 miss: $' + t2 + ' + ' + m2 + R` \times ` + tm + ' = ' + num(t2 + m2 * tm) + '$ ns.', '$t_{avg} = ' + t1 + ' + ' + m1 + R` \times ` + num(t2 + m2 * tm) + '$ = **' + num(t) + ' ns**.'],
        };
      }
      const th = rng.pick([1, 2]);
      const tm = rng.pick([50, 60, 80, 100]);
      const target = th + rng.pick([1, 2, 3, 4, 5]) * (tm / 100);
      const need = 1 - (target - th) / tm;
      return {
        type: 'numeric',
        q: 'A cache has a hit time of **' + th + ' ns** and a miss penalty of **' + tm + ' ns**. What hit ratio (in %) does it need for an average access time of **' + num(target) + ' ns**?',
        answer: r2(need * 100),
        unit: '%',
        tolerance: 0.002,
        calc: '100*(1-(' + EL.calc.n(target) + '-' + th + ')/' + tm + ')',
        hint: R`Solve $t_{avg} = t_{hit} + (1 - h) \cdot t_{miss}$ for $h$.`,
        solution: ['$1 - h = (' + num(target) + ' - ' + th + ') / ' + tm + ' = ' + num((target - th) / tm, 4) + '$.', '$h$ = **' + num(need * 100, 2) + ' %**.'],
      };
    },
  });

  EL.exercise({
    id: 'vm-translate',
    subcategory: 'memory',
    lesson: 'memory-hierarchy',
    title: 'Translate a virtual address',
    description: 'Split a virtual address into page number and offset, look the page up in the page table and form the physical address — or recognize a page fault.',
    difficulty: 2,
    generate(rng) {
      const pageKB = rng.pick([1, 2, 4]);
      const offBits = 10 + A.log2(pageKB);
      const vpnBits = 16 - offBits;
      const frames = 32 / pageKB; // 32 KB of physical memory
      const vpns = rng.shuffle(Array.from({ length: 2 ** vpnBits }, (_, i) => i)).slice(0, 5).sort((a, b) => a - b);
      const fr = rng.shuffle(Array.from({ length: frames }, (_, i) => i));
      const table = vpns.map((v, i) => ({ vpn: v, valid: i !== 2 || rng.bool(0.3), frame: fr[i] }));
      // one entry is invalid most of the time
      if (table.every((e) => e.valid)) table[rng.int(0, 4)].valid = false;
      const e = rng.bool(0.8) ? rng.pick(table.filter((x) => x.valid)) : rng.pick(table.filter((x) => !x.valid));
      const off = rng.int(0, 2 ** offBits - 1);
      const va = (e.vpn << offBits) | off;
      const pa = (e.frame << offBits) | off;
      const tab = '| page | valid | frame |\n|---|---|---|\n' + table.map((x) => '| ' + x.vpn + ' | ' + (x.valid ? 1 : 0) + ' | ' + (x.valid ? x.frame : '—') + ' |').join('\n');
      const sol = [
        pageKB + ' KB pages: offset = ' + offBits + ' bits, page number = 16 − ' + offBits + ' = ' + vpnBits + ' bits.',
        '`' + A.hex(va, 4) + '` = ' + A.bin(va, 16).replace(new RegExp('(.{' + vpnBits + '})'), '$1 ') + ': page ' + e.vpn + ', offset 0x' + A.hex(off, 3) + '.',
      ];
      if (!e.valid)
        return {
          type: 'text',
          q: 'A system has 16-bit virtual addresses, **' + pageKB + ' KB** pages and 32 KB of physical memory. Part of the page table (page numbers in decimal):\n\n' + tab + '\n\nWhat physical address does virtual address `' + hx(va) + '` map to? Give it in hex, or answer *page fault*.',
          answer: ['page fault', 'fault', 'pagefault', 'page-fault', 'a page fault'],
          hint: 'Find the page number, then check its valid bit.',
          solution: sol.concat(['Page ' + e.vpn + ' is **not valid**: it is not in memory — a **page fault**. The OS must load it from disk first.']),
        };
      return {
        type: 'text',
        q: 'A system has 16-bit virtual addresses, **' + pageKB + ' KB** pages and 32 KB of physical memory. Part of the page table (page numbers in decimal):\n\n' + tab + '\n\nWhat physical address does virtual address `' + hx(va) + '` map to? Give it in hex, or answer *page fault*.',
        answer: hexAns(pa),
        calc: [{ expr: e.frame + '*' + pageKB * 1024 + '+' + off, label: 'PA = frame × page size + offset' }, { base: 'dec', value: String(pa), to: 'hex' }],
        hint: 'Keep the offset; replace the page number by the frame number.',
        solution: sol.concat(['Page ' + e.vpn + ' is in frame ' + e.frame + ': PA = frame × ' + pageKB * 1024 + ' + offset = ' + e.frame + ' × ' + pageKB * 1024 + ' + ' + off + ' = ' + pa + ' = **' + hx(pa) + '**.']),
      };
    },
  });
})();
