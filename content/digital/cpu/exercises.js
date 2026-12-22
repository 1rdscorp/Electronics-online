/* Practice generators for the computer lessons: EO-8 timing, tracing, encoding, decoding, addressing. */
(function () {
  'use strict';
  const EL = window.EL;
  const C = EL.cpu;
  const hex2 = C.hex2;
  const code = (s) => '`' + s + '`';
  const r2 = (v) => Math.round(v * 100) / 100;
  const num = (v) => String(r2(v));
  /** '=' when the value is exact to two decimals, '≈' when num() rounds it. */
  const eq = (v) => (Math.abs(v - r2(v)) < 1e-9 ? '=' : '≈');
  /** Counts take US thousands separators from five digits on (12,500; 5000 stays plain). */
  const cnt = (n) => (Math.abs(n) >= 10000 ? Number(n).toLocaleString('en-US') : String(n));
  /** Accepted spellings of a sequence of hex bytes: '64 03', '0x64 0x03', '$64 $03', '64h 03h'. */
  const hexAnswers = (bytes) => {
    const h = bytes.map(hex2);
    return [h.join(' '), h.map((b) => '0x' + b).join(' '), h.map((b) => '$' + b).join(' '), h.map((b) => b + 'h').join(' ')];
  };
  const listing = (lines) => '```asm\n' + lines.join('\n') + '\n```';

  /* ------------------------------------------------------------ execution time */
  EL.exercise({
    id: 'cpu-exec-time',
    subcategory: 'computer',
    lesson: 'simple-processor',
    title: 'Execution time from N, CPI and the clock',
    description: 'Use $T = N \\cdot CPI \\cdot t_{clk}$: find the run time of a program, its CPI from an instruction mix, or the CPI that fits a measured time.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['time', 'time', 'mix', 'cpi']);
      const f = rng.pick([20, 25, 40, 50, 80, 100, 125, 200]);
      if (kind === 'time') {
        const N = rng.pick([800, 1200, 1500, 2000, 2400, 3000, 4000, 5000, 6000]);
        const cpi = rng.pick([2.2, 2.4, 2.5, 2.8, 3, 3.2, 3.5, 4]);
        const T = (N * cpi) / f; // µs
        return {
          type: 'numeric',
          q: 'A program executes **' + N + '** instructions with an average CPI of **' + cpi + '** on a processor clocked at **' + f + ' MHz**. How long does it take to run?',
          answer: r2(T),
          unit: 'µs',
          tolerance: 0.01,
          calc: EL.calc.expr`${N}*${cpi}/${f}e6`,
          hint: '$T = N \\cdot CPI / f_{clk}$.',
          solution: [
            '$t_{clk} = 1/f_{clk} = 1/(' + f + ' \\text{ MHz}) = ' + num(1000 / f) + ' \\text{ ns}$.',
            '$T = N \\cdot CPI \\cdot t_{clk} = ' + N + ' \\cdot ' + cpi + ' \\cdot ' + num(1000 / f) + ' \\text{ ns}$ ' + eq(T) + ' **' + num(T) + ' µs**.',
          ],
        };
      }
      if (kind === 'mix') {
        const nAlu = rng.int(4, 20) * 10, nMem = rng.int(2, 12) * 10, nTk = rng.int(1, 6) * 10, nNt = rng.int(1, 4) * 10, nCall = rng.int(0, 3) * 5;
        const N = nAlu + nMem + nTk + nNt + nCall;
        const cyc = 3 * nAlu + 3 * nMem + 3 * nTk + 2 * nNt + 4 * nCall;
        const askCpi = rng.bool(0.5);
        const T = cyc / f;
        const rows = [['ALU instructions', nAlu, 3], ['loads and stores', nMem, 3], ['branches taken', nTk, 3], ['branches not taken', nNt, 2]];
        if (nCall) rows.push(['CALL instructions', nCall, 4]);
        return {
          type: 'numeric',
          q: 'An EO-8 program executes this mix of instructions' + (askCpi ? '' : ' on a ' + f + ' MHz clock') + ':\n\n| class | executed | cycles each |\n|---|---|---|\n' + rows.map((r) => '| ' + r[0] + ' | ' + r[1] + ' | ' + r[2] + ' |').join('\n') + '\n\n' + (askCpi ? 'What is its average CPI?' : 'How long does it run?'),
          answer: askCpi ? Math.round((cyc / N) * 1000) / 1000 : r2(T),
          unit: askCpi ? undefined : 'µs',
          tolerance: 0.01,
          calc: (() => {
            const cycE = '(' + rows.map((r) => r[1] + '*' + r[2]).join('+') + ')';
            return askCpi ? { expr: cycE + '/(' + rows.map((r) => r[1]).join('+') + ')', label: 'CPI = cycles / N' } : { expr: cycE + '/' + f + 'e6', label: 'T = cycles / $f_{clk}$' };
          })(),
          hint: 'Clock cycles = Σ (count × cycles each); CPI = cycles / N.',
          solution: [
            'Clock cycles: ' + rows.map((r) => r[1] + ' · ' + r[2]).join(' + ') + ' = ' + cyc + '.',
            'N = ' + rows.map((r) => r[1]).join(' + ') + ' = ' + N + ', so CPI = ' + cyc + ' / ' + N + ' = ' + (Math.round((cyc / N) * 1000) / 1000) + '.',
            askCpi ? 'CPI ≈ **' + (Math.round((cyc / N) * 1000) / 1000) + '**.' : '$T = ' + cyc + ' \\cdot t_{clk} = ' + cyc + ' / (' + f + ' \\text{ MHz})$ ' + eq(T) + ' **' + num(T) + ' µs**.',
          ],
        };
      }
      const N = rng.pick([1000, 1500, 2000, 2500, 4000, 5000]);
      const cpi = rng.pick([2.4, 2.5, 2.6, 2.75, 2.8, 3, 3.25, 3.5]);
      const T = (N * cpi) / f;
      return {
        type: 'numeric',
        q: 'A program of **' + N + '** executed instructions runs in **' + num(T) + ' µs** on a **' + f + ' MHz** processor. What is the average CPI?',
        answer: cpi,
        tolerance: 0.01,
        calc: { expr: num(T) + 'e-6*' + f + 'e6/' + N, label: 'CPI = $T \\cdot f_{clk} / N$' },
        hint: 'Rearrange $T = N \\cdot CPI / f_{clk}$ for CPI.',
        solution: ['Clock cycles = $T \\cdot f_{clk}$ = ' + num(T) + ' µs · ' + f + ' MHz ' + eq(T) + ' ' + cnt(Math.round(T * f)) + '.', 'CPI = cycles / N = ' + cnt(Math.round(T * f)) + ' / ' + N + ' = **' + cpi + '**.'],
      };
    },
  });

  /* ------------------------------------------------------------ cycle counting with a loop */
  const BODIES = [
    ['INC  R1'],
    ['ADD  R1, R0'],
    ['ADD  R1, #3'],
    ['ADD  R1, R0', 'ST   R1, LEDS'],
    ['SHL  R1', 'INC  R1'],
    ['ST   R0, LEDS'],
  ];
  EL.exercise({
    id: 'cpu-cycle-count',
    subcategory: 'computer',
    lesson: 'simple-processor',
    title: 'Count the clock cycles of a loop',
    description: 'Count how many instructions an EO-8 loop executes and how many clock cycles it takes (fetch, decode, execute; branches take 3 cycles when taken, 2 when not).',
    difficulty: 2,
    generate(rng) {
      const n = rng.int(2, 12);
      const body = rng.pick(BODIES);
      const src = ['        LD   R0, #' + n, '        LD   R1, #0', 'loop:   ' + body[0]].concat(body.slice(1).map((b) => '        ' + b), ['        DEC  R0', '        BNE  loop', '        ST   R1, DISP', '        HLT']);
      const m = C.run(src.join('\n'));
      const ask = rng.pick(['cycles', 'cycles', 'instructions', 'cpi']);
      const per = body.length + 2; // instructions per pass
      const ins = 2 + n * per + 2;
      const cyc = 6 + n * (3 * body.length + 3) + (n - 1) * 3 + 2 + 3 + 2;
      if (m.cycles !== cyc || m.instructions !== ins) throw new Error('cpu-cycle-count: model and engine disagree');
      const ans = ask === 'cycles' ? cyc : ask === 'instructions' ? ins : Math.round((cyc / ins) * 1000) / 1000;
      return {
        type: 'numeric',
        q: 'How many ' + (ask === 'cycles' ? '**clock cycles**' : ask === 'instructions' ? '**instructions**' : 'clock cycles per instruction (**CPI**, average)') + ' does EO-8 need to run this program, up to and including `HLT`?\n\n' + listing(src) + '\n\nEvery instruction here takes 3 cycles, except `HLT` (2) and `BNE` when it is *not* taken (2).',
        answer: ans,
        tolerance: ask === 'cpi' ? 0.01 : 0,
        calc: (() => {
          const cycE = '6+' + n + '*' + (3 * body.length + 3) + '+' + (n - 1) + '*3+2+3+2';
          const insE = '2+' + n + '*' + per + '+2';
          if (ask === 'cycles') return { expr: cycE, label: 'Before the loop, the passes, BNE taken and not taken, ST and HLT' };
          if (ask === 'instructions') return { expr: insE, label: '2 before the loop, ' + per + ' per pass, 2 after' };
          return { expr: '(' + cycE + ')/(' + insE + ')', label: 'CPI = cycles / instructions' };
        })(),
        hint: 'The loop body runs ' + n + ' times; BNE jumps back ' + (n - 1) + ' times and falls through once.',
        solution: [
          'Before the loop: 2 instructions, 6 cycles. Each pass: ' + per + ' instructions (' + body.length + ' in the body, DEC, BNE).',
          'Passes: ' + n + '. Cycles in the loop: ' + n + ' · ' + (3 * body.length + 3) + ' (body and DEC) + ' + (n - 1) + ' · 3 (BNE taken) + 2 (BNE not taken) = ' + (n * (3 * body.length + 3) + (n - 1) * 3 + 2) + '.',
          'After the loop: ST (3) and HLT (2). Total: **' + cyc + ' cycles**, **' + ins + ' instructions**, CPI = ' + cyc + ' / ' + ins + ' = **' + (Math.round((cyc / ins) * 1000) / 1000) + '**.',
        ],
      };
    },
  });

  /* ------------------------------------------------------------ trace a short program */
  const OPS = [
    (rng) => 'ADD  R0, #' + rng.int(1, 40),
    (rng) => 'SUB  R0, #' + rng.int(1, 20),
    (rng) => 'ADD  R0, R1',
    (rng) => 'SUB  R0, R1',
    (rng) => 'AND  R0, #' + rng.pick([15, 31, 63, 0x3c, 0xf0]),
    (rng) => 'OR   R0, #' + rng.pick([1, 2, 4, 8, 16, 128]),
    (rng) => 'XOR  R0, R1',
    () => 'SHL  R0',
    () => 'SHR  R0',
    () => 'INC  R0',
    () => 'DEC  R0',
    () => 'NOT  R0',
    () => 'MOV  R1, R0',
    (rng) => 'ADD  R1, #' + rng.int(1, 9),
  ];
  EL.exercise({
    id: 'eo8-trace',
    subcategory: 'computer',
    lesson: 'simple-processor',
    title: 'Trace an EO-8 program',
    description: 'Follow a short EO-8 program instruction by instruction and give the final value of R0 (8-bit arithmetic: results wrap around at 256).',
    difficulty: 2,
    generate(rng) {
      for (let tries = 0; tries < 50; tries++) {
        const a = rng.int(2, 60), b = rng.int(1, 25);
        const lines = ['        LD   R0, #' + a, '        LD   R1, #' + b];
        const k = rng.int(3, 5);
        for (let i = 0; i < k; i++) lines.push('        ' + rng.pick(OPS)(rng));
        lines.push('        HLT');
        const m = C.run(lines.join('\n'));
        const v = m.R[0];
        if (v === 0 || v === a) continue;
        // the step-by-step values
        const mm = C.machine();
        const asm = C.assemble(lines.join('\n'));
        mm.load(asm.bytes);
        const steps = [];
        while (!mm.halted) {
          const at = mm.PC;
          mm.step();
          const ln = asm.listing.find((l) => l.addr === at && l.bytes && l.bytes.length);
          if (ln && !/HLT/.test(ln.src)) steps.push(code(ln.src.trim().replace(/\s+/g, ' ')) + ' → R0 = ' + mm.R[0] + ', R1 = ' + mm.R[1]);
        }
        return {
          type: 'numeric',
          q: 'What is in **R0** (as an unsigned decimal number) when this EO-8 program halts?\n\n' + listing(lines) + '\n\n`SHL` shifts left (the top bit is lost), `SHR` shifts right filling with 0, `NOT` inverts all 8 bits.',
          answer: v,
          tolerance: 0,
          hint: 'Keep both registers on paper and reduce every result modulo 256.',
          solution: steps.concat(['R0 = **' + v + '** (' + hex2(v) + ' hex).']),
        };
      }
      return { type: 'numeric', q: 'What is in R0 after `LD R0, #7` and `ADD R0, #5`?', answer: 12, tolerance: 0, solution: ['7 + 5 = **12**.'] };
    },
  });

  /* ------------------------------------------------------------ encoding */
  const ALU = C.ALU_OPS; // ['MOV','ADD','ADC','SUB','CMP','AND','OR','XOR']
  const UN = C.UNARY_OPS; // ['INC','DEC','NOT','SHL','SHR','ASR','ROL','ROR']
  const bits = (v, n) => v.toString(2).padStart(n, '0');
  const ALU_TABLE = ALU.map((o, i) => o + ' ' + bits(i, 3)).join(', ');
  const UN_TABLE = UN.map((o, i) => o + ' ' + bits(i, 3)).join(', ');
  function randomInstruction(rng) {
    const R = () => rng.int(0, 3);
    const kind = rng.pick(['alu', 'alu', 'imm', 'imm', 'un', 'lddir', 'stdir', 'ldind', 'stind', 'push', 'pop', 'jmp', 'call']);
    const d = R(), s = R();
    const n = rng.int(1, 250);
    const a = rng.int(0x10, 0xef);
    switch (kind) {
      case 'alu': {
        const o = rng.int(0, 7);
        return { kind, text: ALU[o] + ' R' + d + ', R' + s, fmt: '1ooo ddss', fields: 'ooo = ' + bits(o, 3) + ' (' + ALU[o] + '), dd = ' + bits(d, 2) + ', ss = ' + bits(s, 2), table: 'ooo: ' + ALU_TABLE };
      }
      case 'imm': {
        const o = rng.int(0, 7);
        const mn = o === 0 ? 'LD' : ALU[o];
        return { kind, text: mn + ' R' + d + ', #' + n, fmt: '011o oodd, then n', fields: 'ooo = ' + bits(o, 3) + ' (' + (o === 0 ? 'LD #' : ALU[o]) + '), dd = ' + bits(d, 2) + ', second byte n = ' + n + ' = ' + hex2(n) + ' hex', table: 'ooo: ' + ALU_TABLE.replace('MOV 000', 'LD # 000') };
      }
      case 'un': {
        const u = rng.int(0, 7);
        return { kind, text: UN[u] + ' R' + d, fmt: '010u uudd', fields: 'uuu = ' + bits(u, 3) + ' (' + UN[u] + '), dd = ' + bits(d, 2), table: 'uuu: ' + UN_TABLE };
      }
      case 'lddir':
        return { kind, text: 'LD R' + d + ', 0x' + hex2(a), fmt: '0001 00dd, then a', fields: 'dd = ' + bits(d, 2) + ', second byte a = ' + hex2(a) };
      case 'stdir':
        return { kind, text: 'ST R' + d + ', 0x' + hex2(a), fmt: '0001 01ss, then a', fields: 'ss = ' + bits(d, 2) + ', second byte a = ' + hex2(a) };
      case 'ldind':
        return { kind, text: 'LD R' + d + ', [R' + s + ']', fmt: '0010 ddaa', fields: 'dd = ' + bits(d, 2) + ' (destination), aa = ' + bits(s, 2) + ' (address register)' };
      case 'stind':
        return { kind, text: 'ST R' + d + ', [R' + s + ']', fmt: '0011 ssaa', fields: 'ss = ' + bits(d, 2) + ' (source), aa = ' + bits(s, 2) + ' (address register)' };
      case 'push':
        return { kind, text: 'PUSH R' + d, fmt: '0001 10ss', fields: 'ss = ' + bits(d, 2) };
      case 'pop':
        return { kind, text: 'POP R' + d, fmt: '0001 11dd', fields: 'dd = ' + bits(d, 2) };
      case 'jmp':
        return { kind, text: 'JMP 0x' + hex2(a), fmt: '0000 0110, then a', fields: 'second byte a = ' + hex2(a) };
      default:
        return { kind, text: 'CALL 0x' + hex2(a), fmt: '0000 0111, then a', fields: 'second byte a = ' + hex2(a) };
    }
  }
  const encode = (text) => {
    const a = C.assemble('        ' + text);
    if (!a.ok) throw new Error('eo8: cannot assemble ' + text + ': ' + a.errors.map((e) => e.msg).join('; '));
    return a.listing.find((l) => l.bytes && l.bytes.length).bytes.slice();
  };

  EL.exercise({
    id: 'eo8-encode',
    subcategory: 'computer',
    lesson: 'instruction-sets',
    title: 'Encode an EO-8 instruction',
    description: 'Turn an EO-8 assembly instruction into machine code: pick the format, fill in the opcode and register fields, and add the second byte.',
    difficulty: 2,
    generate(rng) {
      const ins = randomInstruction(rng);
      const bytes = encode(ins.text);
      const b0 = bytes[0];
      return {
        type: 'text',
        q: 'Write the machine code of ' + code(ins.text) + ' in hex (one or two bytes, e.g. `6A 05`).\n\nFormat: `' + ins.fmt + '`' + (ins.table ? ' with ' + ins.table : '') + '. Register numbers: R0 = 00, R1 = 01, R2 = 10, R3 = 11.',
        answer: hexAnswers(bytes),
        calc: bytes.length === 1 ? { base: 'bin', value: bits(b0, 8), to: 'hex', label: 'The byte from the format, read in hex' } : undefined,
        hint: 'Write the first byte in binary from the format, then convert each group of four bits to a hex digit.',
        solution: [
          'Format `' + ins.fmt + '`: ' + ins.fields + '.',
          'First byte: ' + bits(b0, 8).slice(0, 4) + ' ' + bits(b0, 8).slice(4) + ' = ' + hex2(b0) + ' hex.',
          'Machine code: **' + bytes.map(hex2).join(' ') + '**.',
        ],
      };
    },
  });

  /* ------------------------------------------------------------ decoding */
  EL.exercise({
    id: 'eo8-decode',
    subcategory: 'computer',
    lesson: 'instruction-sets',
    title: 'Decode EO-8 machine code',
    description: 'Read one or two bytes of EO-8 machine code and find the assembly instruction they stand for.',
    difficulty: 2,
    generate(rng) {
      const ins = randomInstruction(rng);
      const bytes = encode(ins.text);
      const right = C.disasm(bytes.concat(new Array(256 - bytes.length).fill(0)), 0).text;
      // distractors: change one field at a time
      const cands = new Set();
      const tryBytes = (bs) => {
        const t = C.disasm(bs.concat(new Array(256 - bs.length).fill(0)), 0).text;
        if (t !== right) cands.add(t);
      };
      const b0 = bytes[0];
      [b0 ^ 0x01, b0 ^ 0x02, b0 ^ 0x04, b0 ^ 0x08, b0 ^ 0x10, b0 ^ 0x20, b0 ^ 0x40, b0 ^ 0x80].forEach((x) => tryBytes([x].concat(bytes.slice(1))));
      if (bytes.length === 2) tryBytes([b0, (bytes[1] + 16) & 0xff]);
      const choices = rng.shuffle(Array.from(cands)).slice(0, 3).concat([right]);
      const shuffled = rng.shuffle(choices);
      return {
        type: 'mcq',
        q: 'Which EO-8 instruction is stored as **' + bytes.map(hex2).join(' ') + '** (hex)?\n\nHint table — first byte `1ooo ddss`: register ALU op; `011o oodd`: ALU op with #n; `010u uudd`: one-register op; `0011 ssaa` / `0010 ddaa`: ST / LD with [Ra]; `0001 xxrr`: LD a, ST a, PUSH, POP; `0000 ....`: program control. ALU ooo: ' + ALU_TABLE + '; uuu: ' + UN_TABLE + '.',
        choices: shuffled.map((c) => code(c)),
        answer: shuffled.indexOf(right),
        explain: 'First byte ' + hex2(b0) + ' = ' + bits(b0, 8).slice(0, 4) + ' ' + bits(b0, 8).slice(4) + ': format `' + ins.fmt + '`, ' + ins.fields + '. So the instruction is ' + code(right) + '.',
      };
    },
  });

  /* ------------------------------------------------------------ effective address */
  const MODE_TEXT = {
    direct: 'direct: EA = A',
    indirect: 'indirect: EA = M[A]',
    regind: 'register indirect: EA = R',
    indexed: 'indexed: EA = A + R',
    relative: 'PC-relative: EA = PC + A, where PC already points at the next instruction',
    autoinc: 'autoincrement: EA = R, then R ← R + 1',
  };
  EL.exercise({
    id: 'effective-address',
    subcategory: 'computer',
    lesson: 'instruction-sets',
    title: 'Effective address and operand',
    description: 'A two-byte instruction LD R1 with address field A, a register R and a little memory: find the effective address or the operand for a given addressing mode.',
    difficulty: 2,
    generate(rng) {
      const mode = rng.pick(Object.keys(MODE_TEXT));
      let at, PC, A, R, mem;
      // fill the cells the modes could touch; draw again if one of them would land on the
      // instruction's own two bytes (their contents are the opcode and A, not free data)
      do {
        at = rng.int(0x10, 0x60);
        PC = at + 2;
        A = rng.int(0x20, 0x7f);
        R = rng.int(0x04, 0x30);
        mem = {};
        const put = (a, v) => {
          if (mem[a & 0xff] == null) mem[a & 0xff] = v & 0xff;
        };
        put(A, rng.int(0x80, 0xc0));
        put(R, rng.int(0x10, 0xff));
        put(A + R, rng.int(0x10, 0xff));
        put(PC + A, rng.int(0x10, 0xff));
        put(mem[A], rng.int(0x10, 0xff));
      } while (mem[at] != null || mem[at + 1] != null);
      let ea;
      if (mode === 'direct') ea = A;
      else if (mode === 'indirect') ea = mem[A];
      else if (mode === 'regind' || mode === 'autoinc') ea = R;
      else if (mode === 'indexed') ea = (A + R) & 0xff;
      else ea = (PC + A) & 0xff;
      const operand = mem[ea];
      const askOp = rng.bool(0.5);
      const cells = Object.keys(mem).map(Number).sort((x, y) => x - y);
      const table = '| address | ' + cells.map(hex2).join(' | ') + ' |\n|---|' + cells.map(() => '---').join('|') + '|\n| contents | ' + cells.map((a) => hex2(mem[a])).join(' | ') + ' |';
      const ans = askOp ? operand : ea;
      const steps = {
        direct: 'EA = A = ' + hex2(A) + '.',
        indirect: 'EA = M[A] = M[' + hex2(A) + '] = ' + hex2(ea) + '.',
        regind: 'EA = R = ' + hex2(R) + '.',
        autoinc: 'EA = R = ' + hex2(R) + ' (R becomes ' + hex2(R + 1) + ' afterward).',
        indexed: 'EA = A + R = ' + hex2(A) + ' + ' + hex2(R) + ' = ' + hex2(ea) + '.',
        relative: 'PC = ' + hex2(at) + ' + 2 = ' + hex2(PC) + '; EA = PC + A = ' + hex2(PC) + ' + ' + hex2(A) + ' = ' + hex2(ea) + '.',
      }[mode];
      return {
        type: 'text',
        q: 'The two-byte instruction `LD R1` with address field **A = ' + hex2(A) + '** is stored at address **' + hex2(at) + '**. Register **R = ' + hex2(R) + '**. All numbers are hex. Part of memory:\n\n' + table + '\n\nMode — ' + MODE_TEXT[mode] + '. What is the **' + (askOp ? 'operand loaded into R1' : 'effective address') + '** (two hex digits)?',
        answer: [hex2(ans), '0x' + hex2(ans), '$' + hex2(ans), hex2(ans) + 'h'],
        hint: askOp ? 'Find the effective address first, then read memory there.' : 'Apply the formula of the mode; add in hex.',
        solution: [steps].concat(askOp ? ['Operand = M[EA] = M[' + hex2(ea) + '] = **' + hex2(operand) + '**.'] : ['Effective address = **' + hex2(ea) + '**.']),
      };
    },
  });

  /* ------------------------------------------------------------ branch offsets */
  EL.exercise({
    id: 'branch-offset',
    subcategory: 'computer',
    lesson: 'instruction-sets',
    title: 'Branch offsets (PC-relative)',
    description: 'EO-8 branches are PC-relative: the second byte is added to the PC, which already points past the branch. Find the offset byte for a target, or the target of an offset.',
    difficulty: 2,
    generate(rng) {
      const at = rng.int(0x08, 0xd0);
      let target;
      do target = at + rng.int(-40, 40);
      while (target < 0 || target > 0xef || (target >= at && target <= at + 2));
      const off = (target - (at + 2)) & 0xff;
      const br = rng.pick(['BNE', 'BEQ', 'BCC', 'BMI', 'BCS', 'BPL']);
      const fwd = rng.bool(0.5);
      // check with the assembler
      const src = '        .org 0x' + hex2(Math.min(at, target)) + '\n' + (target < at ? 'there:  NOP\n        .org 0x' + hex2(at) + '\n        ' + br + ' there\n' : '        .org 0x' + hex2(at) + '\n        ' + br + ' there\n        .org 0x' + hex2(target) + '\nthere:  NOP\n');
      const asm = C.assemble(src);
      if (!asm.ok || asm.bytes[at + 1] !== off) throw new Error('branch-offset: assembler disagrees');
      if (fwd) {
        return {
          type: 'text',
          q: 'An EO-8 ' + code(br + ' there') + ' is stored at address **' + hex2(at) + '** (two bytes), and `there` is at address **' + hex2(target) + '**. What is the offset byte, in hex?',
          answer: [hex2(off), '0x' + hex2(off), '$' + hex2(off), hex2(off) + 'h'],
          hint: 'When the offset is added, PC already points at the byte after the branch: ' + hex2(at) + ' + 2.',
          solution: [
            'PC after fetching the branch = ' + hex2(at) + ' + 2 = ' + hex2(at + 2) + '.',
            'Offset = target − PC = ' + hex2(target) + ' − ' + hex2(at + 2) + ' (hex) = ' + (target - at - 2 < 0 ? '−' + (at + 2 - target) + ' in decimal. As an 8-bit two’s-complement byte that is 256 − ' + (at + 2 - target) + ' = ' + off : (target - at - 2) + ' in decimal') + '.',
            'Offset byte = ' + off + ' in hex = **' + hex2(off) + '**.',
          ],
        };
      }
      return {
        type: 'text',
        q: 'An EO-8 ' + code(br) + ' stored at address **' + hex2(at) + '** is the two bytes `' + hex2(asm.bytes[at]) + ' ' + hex2(off) + '`. If the branch is taken, where does the program continue (hex address)?',
        answer: [hex2(target), '0x' + hex2(target), '$' + hex2(target), hex2(target) + 'h'],
        hint: 'Add the offset to the address after the branch (' + hex2(at) + ' + 2), modulo 256.',
        solution: [
          'PC after the branch = ' + hex2(at + 2) + '.',
          'Offset ' + hex2(off) + (off >= 0x80 ? ' has bit 7 set, so it is negative in two’s complement: ' + off + ' − 256 = −' + (256 - off) + ' in decimal' : ' = ' + off + ' in decimal (positive: a jump forward)') + '.',
          'Target = ' + hex2(at + 2) + ' + ' + hex2(off) + ' (mod 256) = **' + hex2(target) + '**.',
        ],
      };
    },
  });
})();
