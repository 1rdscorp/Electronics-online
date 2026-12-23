/* EL.cpuFigs — the lesson figures of the EO-8 lessons (Building a simple processor, Instruction sets
 * and addressing modes). Built on EL.memKit.fig (the inline-SVG builder of the memory lessons), so the
 * figures share the look of the other digital lessons and follow the theme.
 *
 * Everything that is a fact about EO-8 is taken from the engine (EL.cpu), not typed in: machine code and
 * addresses come from EL.cpu.assemble, register and stack contents from running EL.cpu.machine. A figure
 * therefore cannot disagree with what the simulator shows for the same program.
 *
 * Colors by meaning: address bus and fetch cycle = digital blue, data bus and memory cycle = analog orange,
 * decode cycle = violet, ALU (execute) cycle = green; control unit and opcode fields = amber (warn),
 * address and constant bytes = green, register fields = blue; the thing being explained = accent,
 * secondary text = muted. */
(function () {
  'use strict';
  const EL = window.EL;
  const CPU = EL.cpu;
  const F = (EL.cpuFigs = {});
  const hex = CPU.hex2;

  /* ------------------------------------------------------------------ builder */
  function mk(W, H, aria) {
    const b = EL.memKit.fig(W, H, aria);
    const C = b.C;
    /** A box tinted with its own color (on the panel color, so it reads in every theme). */
    b.box = (x, y, w, h, c, q) => {
      q = q || {};
      const r = q.r == null ? 5 : q.r;
      b.rect(x, y, w, h, { fill: C.panel, c: 'none', w: 0, r });
      b.rect(x, y, w, h, { fill: c, fop: q.fop == null ? 0.13 : q.fop, c, w: q.w || 1.8, r, dash: q.dash });
    };
    /** A byte or bit cell: mono text in a small box. q: {c, tc, sz, hot (tinted), dash, mono, b, fill}. */
    b.cell = (x, y, w, h, t, q) => {
      q = q || {};
      const c = q.c || C.ink;
      if (q.hot) b.box(x, y, w, h, c, { r: 4, w: q.w || 2 });
      else b.rect(x, y, w, h, { r: 4, c, w: q.w || 1.6, fill: q.fill || C.panel, dash: q.dash });
      if (t != null && t !== '') {
        const sz = q.sz || 13;
        b.text(x + w / 2, y + h / 2 + sz * 0.36, t, { sz, mono: q.mono === false ? 0 : 1, b: q.b == null ? 2 : q.b, c: q.tc || c });
      }
    };
    /** A register: its name small at the top left, its value in the middle. q: {c, hot, dash, sz}. */
    b.reg = (x, y, w, h, name, val, q) => {
      q = q || {};
      const c = q.c || C.ink;
      if (q.hot) b.box(x, y, w, h, c, { r: 6, w: 2 });
      else b.rect(x, y, w, h, { r: 6, c, w: 1.8, fill: C.panel, dash: q.dash });
      b.text(x + 8, y + 15, name, { a: 'l', sz: 11.5, c: q.hot ? c : C.muted, b: 2 });
      if (val != null) b.text(x + w / 2, y + h - 9, val, { sz: q.sz || 15, mono: 1, b: 2, c: q.hot ? c : q.tc || C.ink });
    };
    /** A bracket under (or, with q.over, above) a run of cells, with a label. */
    b.under = (x1, x2, y, t, q) => {
      q = q || {};
      const c = q.c || C.muted;
      const d = q.over ? 5 : -5;
      b.wire([[x1, y + d], [x1, y], [x2, y], [x2, y + d]], { c, w: 1.5 });
      if (t) b.text((x1 + x2) / 2, y + (q.over ? -7 : 16), t, { sz: q.sz || 12, mono: q.mono === false ? 0 : 1, c: q.tc || C.ink, b: q.b == null ? 1 : q.b });
    };
    return b;
  }

  /* ------------------------------------------------------------------ the engine as the source of facts */
  /** Assemble a listing and return its lines that produce bytes: {addr, bytes, label, text, data}. */
  function rowsOf(src) {
    const a = CPU.assemble(src);
    const rows = a.listing.filter((l) => l.addr != null && l.bytes.length).map((l) => {
      let s = l.src.replace(/;.*$/, '').trim();
      if (l.label) s = s.replace(/^[A-Za-z_][A-Za-z0-9_]*\s*:\s*/, '');
      s = s.replace(/\s+/g, ' ');
      return { addr: l.addr, bytes: l.bytes.slice(), label: l.label, text: s, data: /^\./.test(s) };
    });
    return { rows, symbols: a.symbols, bytes: a.bytes, size: a.size, asm: a };
  }
  /** Run a program to HLT and record every clock cycle and every instruction. */
  function runOf(src, max) {
    const a = CPU.assemble(src);
    const m = CPU.machine();
    m.load(a.bytes);
    const snap = () => ({ PC: m.PC, IR: m.IR, MDR: m.MDR, SP: m.SP, R: m.R.slice(), F: Object.assign({}, m.F), mem: m.mem.slice() });
    const cycles = [];
    const ins = [];
    let cur = null;
    let before = snap();
    while (!m.halted && m.cycles < (max || 2000)) {
      const start = m.atBoundary();
      const addr = m.PC;
      const st = m.clock();
      if (start) {
        cur = { addr, first: m.cycles, text: '', steps: [], before };
        ins.push(cur);
      }
      const after = snap();
      cycles.push({ n: m.cycles, phase: st.phase, rtl: st.rtl, vals: st.vals, upd: st.upd, after });
      cur.steps.push(cycles[cycles.length - 1]);
      if (m.atBoundary()) {
        cur.after = after;
        cur.last = m.cycles;
        cur.text = CPU.disasm(a.bytes, cur.addr).text;
        before = after;
      }
    }
    return { m, asm: a, cycles, ins };
  }
  F._rowsOf = rowsOf;
  F._runOf = runOf;

  const PHASE = {
    fetch: { k: 'F', name: 'fetch' },
    decode: { k: 'D', name: 'decode' },
    execute: { k: 'E', name: 'execute' },
    memory: { k: 'M', name: 'memory' },
  };
  const FIELD = 'var(--c-field)'; // the fourth hue of the theme: the decode cycle
  const phaseCol = (C, p) => ({ fetch: C.digital, decode: FIELD, execute: C.good, memory: C.analog }[p] || C.muted);

  /* ================================================================== lesson: Building a simple processor */

  /** The stored-program computer: control unit and datapath, the two buses, one memory, I/O. */
  F.storedProgram = () => {
    const b = mk(720, 326, 'Block diagram of a stored-program computer: a processor made of a control unit and a datapath with the registers PC, IR, MDR, SP, R0 to R3, an ALU and the flags; an address bus and a data bus connect it to one memory that holds both the program and the data, and to the input and output ports');
    const C = b.C;
    b.rect(12, 12, 400, 302, { c: C.muted, w: 1.4, r: 10, dash: '6 4' });
    b.text(26, 35, 'Processor (CPU)', { a: 'l', sz: 13.5, c: C.muted, b: 2 });
    // control unit
    b.box(26, 72, 138, 100, C.warn, { r: 7 });
    b.text(95, 106, 'Control unit', { sz: 14, b: 2 });
    b.text(95, 127, 'decodes IR,', { sz: 12, b: 0, c: C.muted });
    b.text(95, 144, 'sequences the steps', { sz: 12, b: 0, c: C.muted });
    b.arrow(164, 104, 200, 104, { c: C.warn, w: 1.8, dash: '5 4', head: 8 });
    b.arrow(200, 142, 164, 142, { c: C.warn, w: 1.8, dash: '5 4', head: 8 });
    b.text(95, 200, 'control signals →', { sz: 12, c: C.warn });
    b.text(95, 219, '← opcode, flags', { sz: 12, c: C.warn });
    // datapath
    b.rect(200, 50, 198, 250, { c: C.digital, w: 2, r: 8, fill: C.bg });
    b.text(214, 72, 'Datapath', { a: 'l', sz: 13.5, c: C.digital, b: 2 });
    b.cell(214, 84, 54, 28, 'PC');
    b.cell(272, 84, 54, 28, 'IR');
    b.cell(330, 84, 56, 28, 'MDR');
    b.cell(214, 118, 54, 28, 'SP');
    b.cell(272, 118, 114, 28, 'R0 – R3');
    b.poly([[234, 166], [286, 166], [299, 180], [312, 166], [364, 166], [344, 218], [254, 218]], { fill: C.panel, c: C.ink, w: 1.8 });
    b.text(299, 206, 'ALU', { sz: 13.5, b: 2 });
    b.arrow(299, 218, 299, 248, { c: C.wire, w: 1.8, head: 7 });
    b.cell(246, 248, 106, 28, 'N Z C V');
    b.text(299, 292, 'flags', { sz: 12, b: 0, c: C.muted });
    // buses
    b.busline([[398, 64], [640, 64], [640, 140]], { c: C.digital, head: 'end', n: 8, at: 0.14 });
    b.busline([[484, 64], [484, 140]], { c: C.digital, head: 'end' });
    b.dot(484, 64, { c: C.digital, r: 4.5 });
    b.text(498, 54, 'address bus', { a: 'l', sz: 12.5, c: C.digital, b: 2 });
    b.busline([[398, 108], [684, 108], [684, 140]], { c: C.analog, head: 'both', n: 8, at: 0.12 });
    b.busline([[548, 108], [548, 140]], { c: C.analog, head: 'end' });
    b.dot(548, 108, { c: C.analog, r: 4.5 });
    b.text(498, 98, 'data bus', { a: 'l', sz: 12.5, c: C.analog, b: 2 });
    // memory
    b.rect(440, 140, 150, 174, { c: C.ink, w: 2, r: 8, fill: C.panel });
    b.text(515, 161, 'Memory', { sz: 13.5, b: 2 });
    b.box(450, 170, 130, 62, C.digital, { w: 1.5 });
    b.text(515, 190, 'program', { sz: 12.5, b: 2, c: C.digital });
    b.text(515, 207, 'instructions,', { sz: 12, b: 0, c: C.muted });
    b.text(515, 222, 'as numbers', { sz: 12, b: 0, c: C.muted });
    b.box(450, 240, 130, 46, C.good, { w: 1.5 });
    b.text(515, 259, 'data', { sz: 12.5, b: 2, c: C.good });
    b.text(515, 276, 'variables, results', { sz: 12, b: 0, c: C.muted });
    b.text(515, 304, 'the same kind of bytes', { sz: 11.5, b: 0, c: C.muted });
    // I/O
    b.rect(606, 140, 104, 174, { c: C.ink, w: 2, r: 8, fill: C.panel });
    b.text(658, 161, 'I/O ports', { sz: 13.5, b: 2 });
    b.text(658, 196, 'switches', { sz: 12, b: 0, c: C.muted });
    b.text(658, 214, 'LEDs', { sz: 12, b: 0, c: C.muted });
    b.text(658, 232, 'display', { sz: 12, b: 0, c: C.muted });
    b.text(658, 276, 'addressed', { sz: 11.5, b: 0, c: C.muted });
    b.text(658, 291, 'like memory', { sz: 11.5, b: 0, c: C.muted });
    return b.svg();
  };

  /** von Neumann (one memory, one bus) beside Harvard (two memories, two buses). */
  F.vnHarvard = () => {
    const b = mk(720, 236, 'Two ways to connect memory to a processor. von Neumann: one memory holds the program and the data and one pair of buses reaches it. Harvard: a program memory and a data memory, each with its own buses');
    const C = b.C;
    const pair = (x1, x2, y, both) => {
      b.busline([[x1, y], [x2, y]], { c: C.digital, head: 'end', w: 3 });
      b.busline([[x1, y + 22], [x2, y + 22]], { c: C.analog, head: both ? 'both' : 'start', w: 3 });
    };
    // von Neumann
    b.panel(10, 10, 346, 216, 'von Neumann', { sub: 'one memory, one pair of buses (EO-8)' });
    b.block(30, 76, 92, 96, 'CPU', null, { c: C.ink });
    pair(122, 216, 112, true);
    b.text(169, 103, 'address', { sz: 11.5, c: C.digital });
    b.text(169, 153, 'data', { sz: 11.5, c: C.analog });
    b.rect(216, 68, 120, 112, { c: C.ink, w: 1.8, r: 6, fill: C.panel });
    b.text(276, 88, 'Memory', { sz: 13, b: 2 });
    b.box(226, 98, 100, 32, C.digital, { w: 1.5 });
    b.text(276, 119, 'program', { sz: 12.5, c: C.digital });
    b.box(226, 138, 100, 32, C.good, { w: 1.5 });
    b.text(276, 159, 'data', { sz: 12.5, c: C.good });
    b.text(183, 208, 'A fetch and a data access take turns.', { sz: 12, b: 0, c: C.muted });
    // Harvard
    b.panel(364, 10, 346, 216, 'Harvard', { sub: 'two memories, each with its own buses' });
    b.block(384, 66, 92, 116, 'CPU', null, { c: C.ink });
    pair(476, 570, 76, false);
    pair(476, 570, 146, true);
    b.box(570, 66, 126, 44, C.digital, { w: 1.8, r: 6 });
    b.text(633, 93, 'Program memory', { sz: 12.5, b: 2, c: C.digital });
    b.box(570, 138, 126, 44, C.good, { w: 1.8, r: 6 });
    b.text(633, 165, 'Data memory', { sz: 12.5, b: 2, c: C.good });
    b.text(523, 124, 'both at once', { sz: 11.5, b: 0, c: C.muted });
    b.text(537, 208, 'A fetch and a data access in the same cycle.', { sz: 12, b: 0, c: C.muted });
    return b.svg();
  };

  /** EO-8 as the programmer sees it: the registers with their reset values, and the memory map. */
  F.model = () => {
    const b = mk(720, 416, 'The EO-8 processor as a programmer sees it. Registers, 8 bits each, with their values after reset: R0 to R3 hold 00, the program counter PC holds 00, the stack pointer SP holds F0, the flags N, Z, C, V and the interrupt enable IE are 0; IR and MDR are inside the processor. Memory map of 256 bytes: the program starts at address 00, the stack grows down from EF, F0 is the switch port, F1 the LEDs, F2 the display, FF the interrupt vector');
    const C = b.C;
    const m = CPU.machine();
    m.reset();
    // ---- registers
    b.panel(10, 10, 330, 396, 'Registers', { sub: '8 bits each, shown as they are after reset' });
    for (let i = 0; i < 4; i++) b.reg(24 + i * 76, 66, 68, 46, 'R' + i, hex(m.R[i]));
    b.text(24, 130, 'general-purpose registers: the data', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.reg(24, 148, 92, 46, 'PC', hex(m.PC), { c: C.digital, hot: 1 });
    b.text(128, 167, 'program counter:', { a: 'l', sz: 12.5 });
    b.text(128, 184, 'address of the next byte to fetch', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.reg(24, 204, 92, 46, 'SP', hex(m.SP), { c: C.analog, hot: 1 });
    b.text(128, 223, 'stack pointer:', { a: 'l', sz: 12.5 });
    b.text(128, 240, 'address of the last item pushed', { a: 'l', sz: 12, b: 0, c: C.muted });
    ['N', 'Z', 'C', 'V'].forEach((k, i) => b.reg(24 + i * 46, 262, 40, 46, k, String(m.F[k])));
    b.reg(220, 262, 44, 46, 'IE', String(m.IE));
    b.text(24, 326, 'flags, set by the ALU; IE enables interrupts', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.reg(24, 344, 92, 46, 'IR', hex(m.IR), { c: C.muted, dash: '5 4', tc: C.muted });
    b.reg(124, 344, 92, 46, 'MDR', hex(m.MDR), { c: C.muted, dash: '5 4', tc: C.muted });
    b.text(228, 363, 'inside: the two', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(228, 380, 'instruction bytes', { a: 'l', sz: 12, b: 0, c: C.muted });
    // ---- memory map (not to scale)
    b.panel(350, 10, 360, 396, 'Memory', { sub: '256 bytes, addresses 00 to FF (not to scale)' });
    const mx = 430, mw = 124;
    const io = Object.keys(CPU.IO).map((k) => [CPU.IO[k], k]).sort((p, q) => p[0] - q[0]);
    let y = 66;
    const band = (h, c, title, sub) => {
      if (c) b.box(mx, y, mw, h, c, { r: 0, w: 1.5 });
      else b.rect(mx, y, mw, h, { c: C.ink, w: 1.5, fill: C.panel });
      if (title) b.text(mx + mw / 2, y + h / 2 + (sub ? -3 : 4.5), title, { sz: 12.5, b: c ? 2 : 0, c: c || C.muted, mono: 0 });
      if (sub) b.text(mx + mw / 2, y + h / 2 + 13, sub, { sz: 11.5, b: 0, c: C.muted });
      const top = y;
      y += h;
      return top;
    };
    const addr = (yy, a) => b.text(mx - 8, yy + 4.5, a, { a: 'r', sz: 12, mono: 1, c: C.muted });
    const note = (yy, t, c) => b.text(mx + mw + 10, yy + 4.5, t, { a: 'l', sz: 12, b: 0, c: c || C.muted });
    let t = band(62, C.digital, 'program', 'and its variables');
    addr(t + 12, hex(0));
    b.arrow(376, t + 12, 400, t + 12, { c: C.digital, w: 2, head: 8 });
    b.text(372, t + 16.5, 'PC', { a: 'r', sz: 12.5, c: C.digital, b: 2 });
    note(t + 12, 'reset starts here', C.digital);
    t = band(40, null, 'free');
    t = band(62, C.analog, 'stack', 'CALL and PUSH');
    addr(t + 50, hex(CPU.SP0 - 1));
    b.arrow(mx + mw + 22, t + 52, mx + mw + 22, t + 12, { c: C.analog, w: 2, head: 8 });
    b.text(mx + mw + 34, t + 28, 'grows toward', { a: 'l', sz: 12, b: 0, c: C.analog });
    b.text(mx + mw + 34, t + 44, 'lower addresses', { a: 'l', sz: 12, b: 0, c: C.analog });
    const spY = y;
    const ioNote = { SW: 'the 8 switches (read)', LEDS: 'the 8 LEDs', DISP: 'two-digit display' };
    io.forEach(([a, k]) => {
      t = band(26, C.good, k);
      addr(t + 13, hex(a));
      note(t + 13, ioNote[k], C.good);
    });
    b.arrow(376, spY + 13, 400, spY + 13, { c: C.analog, w: 2, head: 8 });
    b.text(372, spY + 17.5, 'SP', { a: 'r', sz: 12.5, c: C.analog, b: 2 });
    t = band(30, null, 'free');
    t = band(26, C.accent, 'VEC');
    addr(t + 13, hex(CPU.VECTOR));
    note(t + 13, 'interrupt vector', C.accent);
    b.text(mx + mw / 2, y + 20, 'I/O is reached with LD and ST', { sz: 12, b: 0, c: C.muted });
    return b.svg();
  };

  /* The program of the instruction-cycle animation (its default; keep the two the same). */
  const CYCLE_SRC = ['        LD   R0, x', '        ADD  R0, #3', '        ST   R0, y', '        HLT', 'x:      .byte 4', 'y:      .byte 0'].join('\n');

  /** One instruction (the second one of the animation's program) followed through its three clock cycles. */
  F.trace = () => {
    const P = rowsOf(CYCLE_SRC);
    const R = runOf(CYCLE_SRC);
    const I = R.ins[1];
    const b = mk(720, 384, 'The instruction ' + I.text.replace('0x', '') + ' of the animation followed through its three clock cycles. Before: PC ' + hex(I.before.PC) + ', IR ' + hex(I.before.IR) + ', MDR ' + hex(I.before.MDR) + ', R0 ' + hex(I.before.R[0]) + '. The fetch loads IR with ' + hex(I.steps[0].after.IR) + ' and moves PC on; the decode cycle loads MDR with ' + hex(I.steps[1].after.MDR) + ' and moves PC on again; the execute cycle puts ' + hex(I.after.R[0]) + ' in R0 and updates the flags');
    const C = b.C;
    // the program in memory
    const x0 = 150, cw = 46, yM = 34;
    b.text(20, yM + 14, 'Memory', { a: 'l', sz: 13, b: 2 });
    b.text(20, yM + 31, 'address, byte', { a: 'l', sz: 12, b: 0, c: C.muted });
    P.rows.forEach((r) => {
      const hot = r.addr === I.addr;
      r.bytes.forEach((v, k) => {
        const x = x0 + (r.addr + k) * cw;
        b.text(x + cw / 2, yM - 6, hex(r.addr + k), { sz: 11.5, mono: 1, b: 0, c: hot ? C.accent : C.muted });
        b.cell(x + 2, yM, cw - 4, 30, hex(v), hot ? { c: C.accent, hot: 1 } : { tc: r.data ? C.muted : C.ink });
      });
      const xa = x0 + r.addr * cw + 4, xb = x0 + (r.addr + r.bytes.length) * cw - 4;
      b.under(xa, xb, yM + 38, r.data ? r.label : r.text, { c: hot ? C.accent : C.muted, tc: hot ? C.accent : C.muted, b: hot ? 2 : 0, sz: 12 });
    });
    // the four columns
    const cols = [
      { t: 'before', c: C.muted, l: ['after ' + R.ins[0].text.replace(/0x\w+/, 'x'), ''], s: I.before, v: '' },
      { t: 'cycle ' + I.steps[0].n + ': fetch', c: phaseCol(C, 'fetch'), l: ['IR ← M[PC]', 'PC ← PC + 1'], s: I.steps[0].after, v: 'M[' + hex(I.addr) + '] = ' + hex(I.steps[0].after.IR) },
      { t: 'cycle ' + I.steps[1].n + ': decode', c: phaseCol(C, 'decode'), l: ['MDR ← M[PC]', 'PC ← PC + 1'], s: I.steps[1].after, v: 'M[' + hex(I.addr + 1) + '] = ' + hex(I.steps[1].after.MDR) },
      { t: 'cycle ' + I.steps[2].n + ': execute', c: phaseCol(C, 'execute'), l: ['R0 ← R0 + MDR', 'flags ← N Z C V'], s: I.steps[2].after, v: hex(I.before.R[0]) + ' + ' + hex(I.steps[1].after.MDR) + ' = ' + hex(I.after.R[0]) },
    ];
    const names = ['PC', 'IR', 'MDR', 'R0', 'N Z C V'];
    const val = (s, k) => (k === 'PC' ? hex(s.PC) : k === 'IR' ? hex(s.IR) : k === 'MDR' ? hex(s.MDR) : k === 'R0' ? hex(s.R[0]) : [s.F.N, s.F.Z, s.F.C, s.F.V].join(' '));
    const cx = (i) => 92 + i * 158;
    const yH = 122, yR = 196, ph = 34;
    names.forEach((k, j) => b.text(78, yR + j * ph + 19, k, { a: 'r', sz: 13, b: 2, mono: 1 }));
    cols.forEach((col, i) => {
      const x = cx(i);
      if (i) b.rect(x, yH - 18, 150, 268, { c: col.c, w: 1.2, r: 8, fill: 'none', op: 0.55 });
      b.text(x + 75, yH, col.t, { sz: 13, b: 2, c: col.c });
      col.l.forEach((s, k) => s && b.text(x + 75, yH + 19 + k * 16, s, { sz: 12, mono: 1, b: i ? 1 : 0, c: i ? C.ink : C.muted }));
      if (col.v) b.text(x + 75, yH + 56, col.v, { sz: 12, mono: 1, b: 0, c: C.muted });
      names.forEach((k, j) => {
        const v = val(col.s, k);
        // a register is highlighted in the cycle that loads it (the flags are loaded by the execute cycle)
        const changed = i > 0 && (v !== val(cols[i - 1].s, k) || (k === 'N Z C V' && i === 3));
        b.cell(x + 28, yR + j * ph, 94, 28, v, changed ? { c: col.c, hot: 1, sz: 14 } : { sz: 14, tc: i ? C.ink : C.muted, c: i ? C.ink : C.muted, w: 1.3 });
      });
    });
    return b.svg();
  };

  /** A listing as source lines beside the bytes they become, with the address bytes pointing at their data. */
  F.inMemory = (src) => {
    const P = rowsOf(src);
    const code = P.rows.filter((r) => !r.data);
    const data = P.rows.filter((r) => r.data);
    const b = mk(720, 300, 'The add program as assembly source and as bytes in memory. ' + code.map((r) => r.text + ' is ' + r.bytes.map(hex).join(' ') + ' at ' + hex(r.addr)).join('; ') + '. Data: ' + data.map((r) => r.label + ' at ' + hex(r.addr) + ' holds ' + hex(r.bytes[0])).join(', ') + '. The second byte of each load and store is the address of its data byte');
    const C = b.C;
    const y0 = 58, ph = 34;
    b.text(20, 36, 'source', { a: 'l', sz: 12.5, c: C.muted });
    b.text(178, 36, 'address', { a: 'r', sz: 12.5, c: C.muted });
    b.text(190, 36, 'machine code', { a: 'l', sz: 12.5, c: C.muted });
    b.text(456, 36, 'address', { a: 'r', sz: 12.5, c: C.muted });
    b.text(468, 36, 'data bytes', { a: 'l', sz: 12.5, c: C.muted });
    // data rows and the display port on the right
    const dy = (j) => y0 + ph * (0.5 + j);
    const target = {};
    data.forEach((r, j) => {
      const y = dy(j);
      target[r.addr] = y + 13;
      b.text(456, y + 18, hex(r.addr), { a: 'r', sz: 12.5, mono: 1, b: 0, c: C.muted });
      b.cell(468, y, 46, 26, hex(r.bytes[0]), { c: C.digital, hot: 1 });
      b.text(526, y + 18, r.label, { a: 'l', sz: 13, mono: 1, b: 2 });
      const dec = r.bytes[0];
      b.text(526 + r.label.length * 7.9 + 10, y + 18, dec ? '= ' + dec + ' in decimal' : '(result goes here)', { a: 'l', sz: 12, b: 0, c: C.muted });
    });
    const yio = y0 + ph * 4;
    target[CPU.IO.DISP] = yio + 13;
    b.text(456, yio + 18, hex(CPU.IO.DISP), { a: 'r', sz: 12.5, mono: 1, b: 0, c: C.muted });
    b.cell(468, yio, 46, 26, 'DISP', { c: C.good, hot: 1, sz: 12 });
    b.text(526, yio + 18, 'the display port', { a: 'l', sz: 12, b: 0, c: C.muted });
    // code rows
    code.forEach((r, i) => {
      const y = y0 + i * ph;
      b.text(20, y + 18, r.text, { a: 'l', sz: 13, mono: 1, b: 2 });
      b.text(178, y + 18, hex(r.addr), { a: 'r', sz: 12.5, mono: 1, b: 0, c: C.muted });
      b.cell(190, y, 46, 26, hex(r.bytes[0]), { c: C.warn, hot: 1 });
      if (r.bytes.length > 1) {
        b.cell(240, y, 46, 26, hex(r.bytes[1]), { c: C.good, hot: 1 });
        const ty = target[r.bytes[1]];
        if (ty != null) b.arrow(290, y + 13, 426, ty, { c: C.good, w: 1.8, head: 8 });
      }
    });
    const yn = y0 + code.length * ph + 14;
    b.cell(20, yn - 4, 22, 18, '', { c: C.warn, hot: 1 });
    b.text(48, yn + 10, 'first byte: opcode and register', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.cell(262, yn - 4, 22, 18, '', { c: C.good, hot: 1 });
    b.text(290, yn + 10, 'second byte: an address', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.cell(468, yn - 4, 22, 18, '', { c: C.digital, hot: 1 });
    b.text(496, yn + 10, 'data, in the same memory', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  };

  /** A whole run as a strip of clock cycles, grouped by instruction, with what each instruction changed. */
  F.timeline = (src) => {
    const R = runOf(src);
    const n = R.cycles.length;
    const cpi = (n / R.ins.length).toFixed(2);
    const opnd = (I) => {
      // the source text of the instruction: the listing line at its address
      const l = R.asm.listing.find((q) => q.addr === I.addr);
      return l ? l.src.replace(/;.*$/, '').replace(/^[A-Za-z_]\w*\s*:/, '').trim().replace(/\s+/g, ' ') : I.text;
    };
    const b = mk(724, 236, 'The run of the add program as a strip of ' + n + ' clock cycles. ' + R.ins.map((I) => opnd(I) + ': cycles ' + I.first + ' to ' + I.last).join('; ') + '. ' + n + ' cycles for ' + R.ins.length + ' instructions is a CPI of ' + cpi);
    const C = b.C;
    const x0 = 66, cw = 38, yB = 62;
    const names = Object.keys(R.asm.symbols).reduce((o, k) => ((o[R.asm.symbols[k]] = k), o), {});
    b.text(x0 - 10, yB + 21, 'cycle', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.text(x0 - 10, yB + 86, 'result', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.text(x0 - 10, yB + 110, 'PC', { a: 'r', sz: 12, b: 0, c: C.muted });
    R.ins.forEach((I) => {
      const xa = x0 + (I.first - 1) * cw, xb = x0 + I.last * cw;
      b.under(xa + 3, xb - 3, yB - 10, opnd(I), { over: 1, c: C.muted, sz: 12, b: 2 });
      I.steps.forEach((s) => {
        const x = x0 + (s.n - 1) * cw;
        const c = phaseCol(C, s.phase);
        b.cell(x + 2, yB, cw - 4, 32, PHASE[s.phase].k, { c, hot: 1, sz: 14, mono: false });
        b.text(x + cw / 2, yB + 50, String(s.n), { sz: 11.5, mono: 1, b: 0, c: C.muted });
      });
      // what the instruction changed
      const last = I.steps[I.steps.length - 1].upd;
      let res = 'stop';
      if (last.R) res = 'R' + last.R[0] + ' = ' + hex(last.R[1]);
      else if (last.mem) res = (last.mem[0] === CPU.IO.DISP ? 'DISP' : last.mem[0] === CPU.IO.LEDS ? 'LEDS' : names[last.mem[0]] || 'M[' + hex(last.mem[0]) + ']') + ' = ' + hex(last.mem[1]);
      b.text((xa + xb) / 2, yB + 86, res, { sz: 12.5, mono: 1, b: 2, c: last.halt ? C.muted : C.accent });
      b.text((xa + xb) / 2, yB + 110, hex(I.after.PC), { sz: 12.5, mono: 1, b: 0, c: C.muted });
      if (I.last < n) b.line(xb, yB - 6, xb, yB + 116, { c: C.line, w: 1.2, dash: '3 4' });
    });
    // legend
    const yL = 204;
    let x = x0;
    [['fetch', 'fetch'], ['decode', 'decode (and the 2nd byte)'], ['execute', 'execute (ALU)'], ['memory', 'memory (read or write)']].forEach(([p, t]) => {
      b.cell(x, yL - 14, 20, 20, PHASE[p].k, { c: phaseCol(C, p), hot: 1, sz: 12, mono: false });
      b.text(x + 26, yL, t, { a: 'l', sz: 12, b: 0, c: C.muted });
      x += 26 + t.length * 6.1 + 24;
    });
    b.text(x0 + n * cw, yL + 24, n + ' cycles ÷ ' + R.ins.length + ' instructions: CPI = ' + cpi, { a: 'r', sz: 12.5, b: 2 });
    return b.svg();
  };

  /* The numbers of the worked example "Single-cycle or multi-cycle EO-8?" */
  const EX = {
    tMem: 20, tAlu: 12, tDec: 6,
    mix: [
      { n: 250, cyc: 3, name: 'ALU instructions', short: 'ALU', col: 'good' },
      { n: 100, cyc: 3, name: 'loads and stores', short: 'loads, stores', col: 'digital' },
      { n: 30, cyc: 3, name: 'branches taken', short: 'branches taken', col: 'warn' },
      { n: 20, cyc: 2, name: 'branches not taken', short: 'branches not taken', col: 'muted' },
    ],
  };
  EX.N = EX.mix.reduce((s, k) => s + k.n, 0);
  EX.cycles = EX.mix.reduce((s, k) => s + k.n * k.cyc, 0);
  EX.tSingle = 3 * EX.tMem + EX.tDec; // CALL: three memory accesses and one decode step in a row

  /** The example as given: the three step times, the CALL chain that sets the single-cycle period, the mix. */
  F.cpiGiven = () => {
    const b = mk(720, 272, 'The worked example as given. A memory access takes ' + EX.tMem + ' nanoseconds, an ALU step ' + EX.tAlu + ', a decode step ' + EX.tDec + '. A single-cycle CALL needs a memory access, a decode step and two more memory accesses in a row, ' + EX.tSingle + ' nanoseconds. The program executes ' + EX.N + ' instructions: ' + EX.mix.map((k) => k.n + ' ' + k.name + ' of ' + k.cyc + ' cycles').join(', '));
    const C = b.C;
    const s = 5; // px per ns
    b.text(20, 30, 'One step takes', { a: 'l', sz: 13, b: 2 });
    [['memory access', EX.tMem, C.digital], ['ALU step', EX.tAlu, C.good], ['decode step', EX.tDec, C.muted]].forEach(([t, v, c], i) => {
      const y = 44 + i * 30;
      b.text(122, y + 16, t, { a: 'r', sz: 12.5, b: 0 });
      b.box(130, y, v * s, 22, c, { r: 3 });
      b.text(130 + v * s + 8, y + 16, v + ' ns', { a: 'l', sz: 12.5, mono: 1, c });
    });
    b.text(330, 30, 'Single-cycle: one period must fit a whole CALL', { a: 'l', sz: 13, b: 2 });
    let x = 330;
    [['opcode', EX.tMem, C.digital], ['', EX.tDec, C.muted], ['address', EX.tMem, C.digital], ['stack', EX.tMem, C.digital]].forEach(([t, v, c]) => {
      b.box(x, 44, v * s, 30, c, { r: 3 });
      if (t) b.text(x + (v * s) / 2, 64, t, { sz: 12, c });
      x += v * s;
    });
    b.text(345 + EX.tMem * s, 92, 'decode', { sz: 11.5, b: 0, c: C.muted });
    b.text(330 + (EX.tMem * s) / 2, 92, 'read', { sz: 11.5, b: 0, c: C.muted });
    b.text(330 + EX.tMem * s + EX.tDec * s + (EX.tMem * s) / 2, 92, 'read', { sz: 11.5, b: 0, c: C.muted });
    b.text(330 + 2 * EX.tMem * s + EX.tDec * s + (EX.tMem * s) / 2, 92, 'write', { sz: 11.5, b: 0, c: C.muted });
    b.dim(330, x, 108, EX.tMem + ' + ' + EX.tDec + ' + ' + EX.tMem + ' + ' + EX.tMem + ' = ' + EX.tSingle + ' ns', { below: 1, sz: 12.5, c: C.ink, b: 1 });
    // the instruction mix
    b.text(20, 158, 'The program: ' + EX.N + ' instructions executed', { a: 'l', sz: 13, b: 2 });
    const w = 680 / EX.N;
    x = 20;
    EX.mix.forEach((k, i) => {
      const c = C[k.col];
      b.box(x, 170, k.n * w, 30, c, { r: 3 });
      const mid = x + (k.n * w) / 2;
      if (i < 2) {
        b.text(mid, 190, k.n + ' ' + k.name, { sz: 12.5, c });
        b.text(mid, 220, k.cyc + ' cycles each', { sz: 12, b: 0, c: C.muted });
      } else {
        const ty = i === 2 ? 240 : 258;
        b.line(mid, 200, mid, ty - 12, { c, w: 1.3 });
        b.text(mid + 6, ty, k.n + ' ' + k.name + ': ' + k.cyc + ' cycles', { a: 'r', sz: 12, b: 0, c: i === 2 ? c : C.muted });
      }
      x += k.n * w;
    });
    return b.svg();
  };

  /** The example solved: the two run times to scale, split by instruction class. */
  F.cpiSolved = () => {
    const tm = (EX.cycles * EX.tMem) / 1000, ts = (EX.N * EX.tSingle) / 1000; // µs
    const b = mk(720, 236, 'The two run times of the example to scale. Multi-cycle: ' + EX.cycles + ' cycles of ' + EX.tMem + ' nanoseconds, ' + tm.toFixed(1) + ' microseconds. Single-cycle: ' + EX.N + ' cycles of ' + EX.tSingle + ' nanoseconds, ' + ts.toFixed(1) + ' microseconds. The multi-cycle machine is ' + (ts / tm).toFixed(2) + ' times faster');
    const C = b.C;
    const x0 = 150, s = 18.5; // px per µs
    const row = (y, title, sub, parts, total, eq) => {
      b.text(x0 - 12, y + 14, title, { a: 'r', sz: 13, b: 2 });
      b.text(x0 - 12, y + 31, sub, { a: 'r', sz: 12, b: 0, c: C.muted });
      let x = x0;
      parts.forEach((v, i) => {
        const c = C[EX.mix[i].col];
        b.box(x, y, v * s, 36, c, { r: 3 });
        if (v * s > 70) b.text(x + (v * s) / 2, y + 23, v.toFixed(1) + ' µs', { sz: 12.5, mono: 1, c });
        x += v * s;
      });
      b.text(x + 8, y + 16, total.toFixed(1) + ' µs', { a: 'l', sz: 13.5, mono: 1, b: 2 });
      b.text(x0, y + 54, eq, { a: 'l', sz: 12, mono: 1, b: 0, c: C.muted });
      return x;
    };
    const xm = row(24, 'Multi-cycle', EX.tMem + ' ns clock', EX.mix.map((k) => (k.n * k.cyc * EX.tMem) / 1000), tm, EX.cycles + ' cycles × ' + EX.tMem + ' ns  (CPI = ' + (EX.cycles / EX.N).toFixed(2) + ')');
    const xs = row(102, 'Single-cycle', EX.tSingle + ' ns clock', EX.mix.map((k) => (k.n * EX.tSingle) / 1000), ts, EX.N + ' cycles × ' + EX.tSingle + ' ns  (CPI = 1)');
    b.line(xm, 20, xm, 150, { c: C.accent, w: 1.4, dash: '4 4' });
    b.dim(xm, xs, 92, '', { c: C.accent });
    b.text(xs + 8, 135, (ts / tm).toFixed(2) + ' times', { a: 'l', sz: 12.5, c: C.accent });
    b.text(xs + 8, 151, 'as long', { a: 'l', sz: 12.5, c: C.accent });
    // time axis
    const ya = 186;
    b.line(x0, ya, x0 + 27 * s, ya, { c: C.muted, w: 1.5 });
    for (let v = 0; v <= 25; v += 5) {
      b.line(x0 + v * s, ya, x0 + v * s, ya + 5, { c: C.muted, w: 1.5 });
      b.text(x0 + v * s, ya + 19, v + (v === 25 ? ' µs' : ''), { sz: 11.5, mono: 1, b: 0, c: C.muted });
    }
    // legend
    let x = x0;
    EX.mix.forEach((k) => {
      b.box(x, 216, 14, 14, C[k.col], { r: 2, w: 1.4 });
      b.text(x + 20, 228, k.short, { a: 'l', sz: 12, b: 0, c: C.muted });
      x += 20 + k.short.length * 6.2 + 24;
    });
    return b.svg();
  };

  /* ================================================================== lesson: Instruction sets */

  /** The ISA as the contract between programs above and the ways to build the hardware below. */
  F.isa = () => {
    const b = mk(720, 258, 'The instruction set architecture as a contract. Above it, programs in machine code rely on it. Below it, three ways to build the hardware, single-cycle, multi-cycle and pipelined, all implement it, so the same program runs on each of them');
    const C = b.C;
    b.block(210, 12, 300, 50, 'A program in EO-8 machine code', '61 03 91 45 09 FC 14 09 00', { submono: 1, sz: 13 });
    b.arrow(360, 62, 360, 90, { c: C.wire, w: 2, head: 9 });
    b.text(372, 81, 'relies on', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.box(40, 90, 640, 62, C.accent, { r: 8, w: 2.2 });
    b.text(360, 115, 'Instruction set architecture: what a programmer can rely on', { sz: 13.5, b: 2, c: C.accent });
    b.text(360, 137, 'registers · instructions and their encodings · addressing modes · flags · memory and I/O', { sz: 12, b: 0 });
    const impl = [['single-cycle', 'one long cycle per instruction'], ['multi-cycle', '2 to 4 short cycles (the simulator)'], ['pipelined', 'the steps of instructions overlap']];
    impl.forEach(([t, s], i) => {
      const x = 40 + i * 216;
      b.arrow(x + 104, 180, x + 104, 152, { c: C.wire, w: 2, head: 9 });
      b.block(x, 180, 208, 50, t, s, { sz: 13 });
    });
    b.text(360, 246, 'different hardware, the same programs: only the speed differs', { sz: 12, b: 0, c: C.muted });
    b.text(156, 171, 'implements', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  };

  /** Z = (A − B) + C on five machines, every instruction drawn byte by byte. */
  F.addressCount = () => {
    const eo = rowsOf(['LD R0, A', 'LD R1, B', 'SUB R0, R1', 'LD R1, C', 'ADD R0, R1', 'ST R0, Z', 'A: .byte 0', 'B: .byte 0', 'C: .byte 0', 'Z: .byte 0'].join('\n')).rows.filter((r) => !r.data);
    const M = [
      { name: 'three-address', ins: [['SUB', 'T', 'A', 'B'], ['ADD', 'Z', 'T', 'C']] },
      { name: 'two-address', ins: [['MOV', 'Z', 'A'], ['SUB', 'Z', 'B'], ['ADD', 'Z', 'C']] },
      { name: 'one-address', sub: 'accumulator machine', ins: [['LOAD', 'A'], ['SUB', 'B'], ['ADD', 'C'], ['STORE', 'Z']] },
      { name: 'zero-address', sub: 'stack machine', ins: [['PUSH', 'A'], ['PUSH', 'B'], ['SUB'], ['PUSH', 'C'], ['ADD'], ['POP', 'Z']] },
      // EO-8: the real instruction sizes, from the assembler
      { name: 'load/store', sub: 'EO-8', ins: eo.map((r) => {
        const m = /^(\w+) (R\d)(?:, (R\d|\w+))?$/.exec(r.text);
        const reg2 = m[3] && /^R\d$/.test(m[3]);
        const out = [{ op: m[1], regs: m[2] + (reg2 ? ', ' + m[3] : '') }];
        if (r.bytes.length > 1) out.push(m[3]);
        return out;
      }) },
    ];
    const count = (m) => m.ins.reduce((s, i) => s + i.length, 0);
    const b = mk(720, 346, 'The calculation Z = (A − B) + C on five kinds of machine, every instruction drawn as its bytes. ' + M.map((m) => m.name + ': ' + m.ins.length + ' instructions, ' + count(m) + ' bytes').join('; ') + '. Fewer addresses per instruction give shorter instructions but more of them');
    const C = b.C;
    const x0 = 166, bw = 50, gap = 8, y0 = 22, ph = 54, bh = 40;
    M.forEach((m, r) => {
      const y = y0 + r * ph;
      b.text(14, y + (m.sub ? 11 : 17), m.name, { a: 'l', sz: 13, b: 2 });
      if (m.sub) b.text(14, y + 26, m.sub, { a: 'l', sz: 12, b: 1 });
      b.text(14, y + (m.sub ? 41 : 34), m.ins.length + ' instructions, ' + count(m) + ' bytes', { a: 'l', sz: 11.5, b: 0, c: C.muted });
      let x = x0;
      m.ins.forEach((I) => {
        I.forEach((f, k) => {
          if (k === 0) {
            b.box(x, y, bw, bh, C.warn, { r: 4, w: 1.6 });
            if (typeof f === 'string') b.text(x + bw / 2, y + 25, f, { sz: 12, mono: 1, b: 2, c: C.warn });
            else {
              b.text(x + bw / 2, y + 16, f.op, { sz: 12, mono: 1, b: 2, c: C.warn });
              b.text(x + bw / 2, y + 33, f.regs, { sz: 11.5, mono: 1, b: 2, c: C.digital });
            }
          } else {
            b.box(x, y, bw, bh, C.good, { r: 4, w: 1.6 });
            b.text(x + bw / 2, y + 25, f, { sz: 13, mono: 1, b: 2, c: C.good });
          }
          x += bw;
        });
        x += gap;
      });
    });
    const yl = y0 + 5 * ph + 16;
    b.box(x0, yl - 13, 18, 18, C.warn, { r: 3, w: 1.4 });
    b.text(x0 + 26, yl + 1, 'opcode byte', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.box(x0 + 122, yl - 13, 18, 18, C.good, { r: 3, w: 1.4 });
    b.text(x0 + 148, yl + 1, 'one memory address', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(x0 + 300, yl + 1, 'R0, R1', { a: 'l', sz: 12, mono: 1, b: 2, c: C.digital });
    b.text(x0 + 350, yl + 1, 'registers, inside the opcode byte', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(x0, yl + 24, 'Drawn with one byte per opcode and per address; the EO-8 row shows its real sizes.', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  };

  /* The six formats of the opcode byte. Each example is assembled, so its bytes are the real ones. */
  const KIND = (C) => ({ fix: C.muted, op: C.warn, reg: C.digital });
  const FORMATS = [
    { name: 'Register ALU', fields: [[1, '1', 'fix'], [3, 'ooo', 'op'], [2, 'dd', 'reg'], [2, 'ss', 'reg']], ex: 'ADD R0, R1' },
    { name: 'ALU with a constant', fields: [[3, '011', 'fix'], [3, 'ooo', 'op'], [2, 'dd', 'reg']], byte2: 'n', ex: 'ADD R2, #20' },
    { name: 'One register', fields: [[3, '010', 'fix'], [3, 'uuu', 'op'], [2, 'dd', 'reg']], ex: 'INC R1' },
    { name: 'Load, store via [Ra]', fields: [[3, '001', 'fix'], [1, 's', 'op'], [2, 'rr', 'reg'], [2, 'aa', 'reg']], ex: 'LD R3, [R1]' },
    { name: 'Direct and stack', fields: [[4, '0001', 'fix'], [2, 'kk', 'op'], [2, 'rr', 'reg']], byte2: 'a', ex: 'ST R0, 0x80' },
    { name: 'Program control', fields: [[4, '0000', 'fix'], [4, 'cccc', 'op']], byte2: 'a or r', ex: 'JMP 0x20' },
  ];
  /** A row of bit fields: fields = [[bits, text, kind]…]; one box per field, the bits spaced one per cell. */
  function fieldRow(b, x, y, cw, h, fields, o) {
    const K = KIND(b.C);
    let bx = x;
    fields.forEach(([n, t, k]) => {
      const c = K[k];
      b.box(bx + 1, y, n * cw - 2, h, c, { r: 4, w: 1.7, fop: k === 'fix' ? 0.06 : 0.13 });
      String(t).split('').forEach((ch, i) => b.text(bx + (i + 0.5) * cw, y + h / 2 + 5, ch, { sz: (o && o.sz) || 14, mono: 1, b: 2, c: k === 'fix' ? b.C.muted : c }));
      bx += n * cw;
    });
  }
  F.formats = () => {
    const b = mk(720, 426, 'The six instruction formats of EO-8 as bit fields of the first byte, with the second byte where there is one and a real instruction of each. ' + FORMATS.map((f) => f.name + ': ' + f.fields.map((q) => q[1]).join(' ') + (f.byte2 ? ', then a byte ' + f.byte2 : '') + ', for example ' + f.ex + ' = ' + CPU.assemble(f.ex).bytes.slice(0, CPU.assemble(f.ex).size).map(hex).join(' ')).join('. '));
    const C = b.C;
    const x0 = 176, cw = 31, y0 = 40, ph = 44, h = 30;
    for (let k = 0; k < 8; k++) b.text(x0 + (k + 0.5) * cw, 28, String(7 - k), { sz: 11.5, mono: 1, b: 0, c: C.muted });
    b.text(x0 - 12, 28, 'bit', { a: 'r', sz: 11.5, b: 0, c: C.muted });
    b.text(x0 + 8 * cw + 14 + 38, 28, 'second byte', { sz: 11.5, b: 0, c: C.muted });
    b.text(546, 28, 'a real instruction', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    FORMATS.forEach((f, i) => {
      const y = y0 + i * ph;
      b.text(14, y + 20, f.name, { a: 'l', sz: 13, b: 2 });
      fieldRow(b, x0, y, cw, h, f.fields);
      if (f.byte2) {
        b.box(x0 + 8 * cw + 14, y, 76, h, C.good, { r: 4, w: 1.7 });
        b.text(x0 + 8 * cw + 52, y + 20, f.byte2, { sz: 13.5, mono: 1, b: 2, c: C.good });
      }
      const a = CPU.assemble(f.ex);
      b.text(546, y + 20, f.ex, { a: 'l', sz: 12.5, mono: 1, b: 1 });
      b.text(706, y + 20, a.bytes.slice(0, a.size).map(hex).join(' '), { a: 'r', sz: 13, mono: 1, b: 2, c: C.accent });
    });
    const yl = y0 + 6 * ph + 14;
    const leg = [
      ['ooo', C.warn, CPU.ALU_OPS.join(' ') + ' (000 with a constant is LD)'],
      ['uuu', C.warn, CPU.UNARY_OPS.join(' ')],
      ['s, kk', C.warn, 's: 0 LD, 1 ST · kk: 00 LD a, 01 ST a, 10 PUSH, 11 POP'],
      ['cccc', C.warn, 'HLT NOP RET RETI EI DI JMP CALL, then 1ffc: the eight branches'],
      ['dd ss rr aa', C.digital, 'a register number: 00 to 11 for R0 to R3'],
      ['n, a, r', C.good, 'a constant, an address, a branch offset (JMP, CALL and branches have a second byte)'],
    ];
    leg.forEach(([k, c, t], i) => {
      const y = yl + i * 19;
      b.text(14, y, k, { a: 'l', sz: 12, mono: 1, b: 2, c });
      b.text(112, y, t, { a: 'l', sz: 12, b: 0, c: C.muted });
    });
    return b.svg();
  };

  /** The example "Encode and decode by hand" solved: the four bytes with their fields named. */
  F.encodeSolved = () => {
    const enc = (s) => {
      const a = CPU.assemble(s);
      return a.bytes.slice(0, a.size);
    };
    const bits = (v, from, n) => CPU.bin8(v).slice(from, from + n);
    const sub = enc('SUB R1, R3'), cmp = enc('CMP R0, #10');
    const dA = CPU.disasm([0x2d, 0], 0), dB = CPU.disasm([0x1a, 0], 0);
    const items = [
      { t: 'SUB R1, R3', r: hex(sub[0]), v: sub[0], f: [[1, 'fix', ''], [3, 'op', 'SUB'], [2, 'reg', 'R1'], [2, 'reg', 'R3']], note: 'register ALU format: 1ooo ddss' },
      { t: 'CMP R0, #10', r: cmp.map(hex).join(' '), v: cmp[0], v2: cmp[1], f: [[3, 'fix', ''], [3, 'op', 'CMP'], [2, 'reg', 'R0']], note: 'constant format: 011o oodd, then n' },
      { t: hex(0x2d), r: dA.text, v: 0x2d, f: [[3, 'fix', ''], [1, 'op', 'LD'], [2, 'reg', 'R3'], [2, 'reg', '[R1]']], note: 'starts with 001: load or store via a register' },
      { t: hex(0x1a), r: dB.text, v: 0x1a, f: [[4, 'fix', ''], [2, 'op', 'PUSH'], [2, 'reg', 'R2']], note: 'starts with 0001: direct or stack' },
    ];
    const b = mk(720, 318, 'The worked example solved as bit fields. ' + items.map((q) => q.t + ' is ' + q.r + ': ' + CPU.bin8(q.v) + (q.v2 != null ? ' ' + CPU.bin8(q.v2) : '')).join('. '));
    const C = b.C;
    const K = KIND(C);
    b.panel(10, 10, 700, 144, 'Encode');
    b.panel(10, 164, 700, 144, 'Decode');
    const cw = 28;
    items.forEach((q, i) => {
      const x = 30 + (i % 2) * 350, y = (i < 2 ? 10 : 164) + 40;
      b.text(x, y + 6, q.t, { a: 'l', sz: 14, mono: 1, b: 2 });
      b.text(x + 318, y + 6, '= ' + q.r, { a: 'r', sz: 14, mono: 1, b: 2, c: C.accent });
      let from = 0;
      const fields = q.f.map(([n, k]) => {
        const f = [n, bits(q.v, from, n), k];
        from += n;
        return f;
      });
      fieldRow(b, x, y + 18, cw, 30, fields);
      let bx = x;
      q.f.forEach(([n, k, lab]) => {
        if (lab) b.text(bx + (n * cw) / 2, y + 66, lab, { sz: 12.5, mono: 1, b: 2, c: K[k] });
        else if (n > 1) b.text(bx + (n * cw) / 2, y + 66, 'format', { sz: 11.5, b: 0, c: C.muted });
        bx += n * cw;
      });
      if (q.v2 != null) {
        b.box(x + 8 * cw + 8, y + 18, 86, 30, C.good, { r: 4, w: 1.7 });
        b.text(x + 8 * cw + 51, y + 38, CPU.bin8(q.v2).replace(/(....)/, '$1 '), { sz: 12.5, mono: 1, b: 2, c: C.good });
        b.text(x + 8 * cw + 51, y + 66, 'n = ' + q.v2, { sz: 12.5, mono: 1, b: 2, c: C.good });
      }
      b.text(x, y + 90, q.note, { a: 'l', sz: 12, b: 0, c: C.muted });
    });
    return b.svg();
  };

  /* The numbers of the worked example "One instruction, six modes" (all hex). */
  const MODES = { at: 0x40, A: 0x30, R2: 0x05, mem: { 0x05: 0x6e, 0x30: 0x52, 0x35: 0x9a, 0x52: 0x17, 0x72: 0x44 } };

  /** The example as given: the instruction at 40–41, R2, and the five memory bytes. */
  F.modesGiven = () => {
    const keys = Object.keys(MODES.mem).map(Number).sort((p, q) => p - q);
    const b = mk(720, 232, 'The example as given: a two-byte LD R1 instruction at addresses ' + hex(MODES.at) + ' and ' + hex(MODES.at + 1) + ' with the address field A = ' + hex(MODES.A) + ', register R2 = ' + hex(MODES.R2) + ', and the memory bytes ' + keys.map((k) => 'M[' + hex(k) + '] = ' + hex(MODES.mem[k])).join(', '));
    const C = b.C;
    b.text(24, 34, 'The instruction', { a: 'l', sz: 13, b: 2 });
    b.text(94, 62, hex(MODES.at), { sz: 12, mono: 1, b: 0, c: C.muted });
    b.text(204, 62, hex(MODES.at + 1), { sz: 12, mono: 1, b: 0, c: C.muted });
    b.box(24, 70, 140, 40, C.warn, { r: 5 });
    b.text(94, 95, 'LD R1, mode', { sz: 13.5, mono: 1, b: 2, c: C.warn });
    b.box(168, 70, 72, 40, C.good, { r: 5 });
    b.text(204, 95, hex(MODES.A), { sz: 15, mono: 1, b: 2, c: C.good });
    b.text(94, 128, 'opcode, register, mode', { sz: 12, b: 0, c: C.muted });
    b.text(204, 128, 'field A', { sz: 12, b: 0, c: C.good });
    b.text(24, 172, 'Registers', { a: 'l', sz: 13, b: 2 });
    b.reg(110, 150, 84, 46, 'R2', hex(MODES.R2), { c: C.digital, hot: 1 });
    b.reg(214, 150, 84, 46, 'R1', '?', { c: C.accent, hot: 1 });
    b.text(256, 214, 'what does it receive?', { sz: 12, b: 0, c: C.muted });
    // memory
    b.text(430, 34, 'Memory (hex)', { a: 'l', sz: 13, b: 2 });
    const mx = 466;
    b.line(mx + 35, 46, mx + 35, 222, { c: C.line, w: 2, dash: '2 5' });
    keys.forEach((k, i) => {
      const y = 50 + i * 35;
      b.text(mx - 10, y + 19, hex(k), { a: 'r', sz: 12.5, mono: 1, b: 0, c: C.muted });
      b.cell(mx, y, 70, 28, hex(MODES.mem[k]), { sz: 14 });
    });
    b.text(mx + 86, 69, 'only these bytes', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(mx + 86, 86, 'matter; the rest of', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(mx + 86, 103, 'memory is not shown', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  };

  /** The example solved: for each of the six modes, where the operand comes from. */
  F.modesSolved = () => {
    const A = MODES.A, R2 = MODES.R2, M = MODES.mem, PC = MODES.at + 2;
    const modes = [
      { t: 'Immediate', acc: 'no data access', src: [['A', A]], ea: null, val: A },
      { t: 'Direct', acc: '1 data access', src: [['A', A]], ea: A },
      { t: 'Indirect', acc: '2 data accesses', src: [['A', A], '→', ['M[' + hex(A) + ']', M[A]]], ea: M[A] },
      { t: 'Register indirect', acc: '1 data access', src: [['R2', R2]], ea: R2 },
      { t: 'Indexed', acc: '1 data access', src: [['A', A], '+', ['R2', R2]], ea: (A + R2) & 255 },
      { t: 'PC-relative', acc: '1 data access', src: [['PC', PC], '+', ['A', A]], ea: (PC + A) & 255 },
    ];
    modes.forEach((m) => {
      if (m.ea != null) m.val = M[m.ea];
    });
    const b = mk(720, 356, 'The example solved, one small picture per addressing mode. ' + modes.map((m) => m.t + ': ' + (m.ea == null ? 'the operand is A itself' : 'effective address ' + hex(m.ea)) + ', R1 = ' + hex(m.val)).join('. '));
    const C = b.C;
    const pw = 228, phh = 164;
    const chip = (x, y, w, lab, v, c, hot) => {
      if (hot) b.box(x, y, w, 40, c, { r: 5, w: 2 });
      else b.rect(x, y, w, 40, { r: 5, c, w: 1.7, fill: C.panel });
      b.text(x + w / 2, y + 15, lab, { sz: 11.5, mono: 1, b: 1, c: hot ? c : C.muted });
      b.text(x + w / 2, y + 33, hex(v), { sz: 14, mono: 1, b: 2, c: hot ? c : C.ink });
    };
    modes.forEach((m, i) => {
      const x = 10 + (i % 3) * (pw + 8), y = 10 + Math.floor(i / 3) * (phh + 8);
      b.rect(x, y, pw, phh, { c: C.line, w: 1.2, r: 10 });
      b.text(x + 12, y + 22, m.t, { a: 'l', sz: 13.5, b: 2 });
      b.text(x + pw - 12, y + 22, m.acc, { a: 'r', sz: 11.5, b: 0, c: C.muted });
      // top row: what the effective address is made of
      let cx = x + 12;
      m.src.forEach((s) => {
        if (typeof s === 'string') {
          if (s === '→') b.arrow(cx + 2, y + 56, cx + 18, y + 56, { c: C.wire, w: 1.8, head: 7 });
          else b.text(cx + 10, y + 61, s, { sz: 15, b: 2 });
          cx += 20;
        } else {
          const w = s[0].length > 2 ? 62 : 46;
          const c = s[0] === 'A' ? C.good : s[0] === 'R2' ? C.digital : s[0] === 'PC' ? C.warn : C.ink;
          chip(cx, y + 36, w, s[0], s[1], c, s[0].length <= 2);
          cx += w + 2;
        }
      });
      if (m.ea != null) b.text(x + pw - 12, y + 61, 'EA = ' + hex(m.ea), { a: 'r', sz: 13, mono: 1, b: 2 });
      // bottom row: the operand and where it goes
      const yb = y + 104;
      if (m.ea != null) {
        chip(x + 12, yb, 70, 'M[' + hex(m.ea) + ']', M[m.ea], C.ink, false);
        b.arrow(x + 86, yb + 20, x + 150, yb + 20, { c: C.accent, w: 2, head: 9 });
      } else {
        b.text(x + 12, yb + 17, 'the operand is', { a: 'l', sz: 12, b: 0, c: C.muted });
        b.text(x + 12, yb + 33, 'in the instruction', { a: 'l', sz: 12, b: 0, c: C.muted });
        b.arrow(x + 122, yb + 20, x + 150, yb + 20, { c: C.accent, w: 2, head: 9 });
      }
      chip(x + 154, yb, 62, 'R1', m.val, C.accent, true);
    });
    return b.svg();
  };

  /** CMP sets the flags, BNE tests Z: the first and the last pass of the counting loop. */
  F.flagsBranch = (src) => {
    const R = runOf(src);
    const cmps = R.ins.filter((I) => /^CMP/.test(I.text));
    const brs = R.ins.filter((I) => /^BNE/.test(I.text));
    const first = { cmp: cmps[0], br: brs[0] }, last = { cmp: cmps[cmps.length - 1], br: brs[brs.length - 1] };
    const n = cmps.length;
    const desc = (q) => 'R0 = ' + hex(q.cmp.before.R[0]) + ': ' + hex(q.cmp.before.R[0]) + ' − 0A = ' + hex((q.cmp.before.R[0] - 10) & 255) + ', flags N Z C V = ' + ['N', 'Z', 'C', 'V'].map((k) => q.cmp.after.F[k]).join(' ') + ', the branch is ' + (q.br.after.PC === q.br.addr + 2 ? 'not taken' : 'taken') + ' and PC becomes ' + hex(q.br.after.PC);
    const b = mk(720, 262, 'How CMP and BNE decide, on the first and on the last pass of the counting loop. Pass 1, ' + desc(first) + '. Pass ' + n + ', ' + desc(last));
    const C = b.C;
    [first, last].forEach((q, i) => {
      const x = 10 + i * 354, y = 10;
      const r0 = q.cmp.before.R[0];
      const diff = (r0 - 10) & 255;
      const taken = q.br.after.PC !== q.br.addr + 2;
      b.panel(x, y, 346, 242, i ? 'Pass ' + n + ': R0 = ' + hex(r0) : 'Pass 1: R0 = ' + hex(r0), { sub: i ? 'the count has reached ten' : 'not yet ten' });
      // the subtraction
      const ys = y + 62;
      b.text(x + 14, ys + 19, 'CMP R0, #10', { a: 'l', sz: 13, mono: 1, b: 2 });
      b.cell(x + 122, ys, 44, 28, hex(r0), { c: C.digital, hot: 1 });
      b.text(x + 177, ys + 19, '−', { sz: 15, b: 2 });
      b.cell(x + 188, ys, 44, 28, '0A', { c: C.good, hot: 1 });
      b.text(x + 243, ys + 19, '=', { sz: 15, b: 2 });
      b.cell(x + 254, ys, 44, 28, hex(diff), { c: C.muted, dash: '4 3', tc: C.muted });
      b.text(x + 318, ys + 12, 'not', { sz: 11.5, b: 0, c: C.muted });
      b.text(x + 318, ys + 26, 'kept', { sz: 11.5, b: 0, c: C.muted });
      // the flags
      const yf = y + 132;
      b.text(x + 14, yf + 19, 'flags', { a: 'l', sz: 13, b: 2 });
      b.wire([[x + 276, ys + 29], [x + 276, ys + 40], [x + 142, ys + 40]], { c: C.wire, w: 1.6 });
      ['N', 'Z', 'C', 'V'].forEach((k, j) => {
        const fx = x + 122 + j * 45.3;
        const hot = k === 'Z';
        b.arrow(fx + 20, ys + 40, fx + 20, yf - 21, { c: C.wire, w: 1.6, head: 6 });
        b.text(fx + 20, yf - 6, k, { sz: 12, mono: 1, b: 2, c: hot ? C.accent : C.muted });
        b.cell(fx, yf, 40, 28, String(q.cmp.after.F[k]), hot ? { c: C.accent, hot: 1, sz: 14 } : { sz: 14, c: C.muted, tc: C.ink, w: 1.3 });
      });
      // the branch
      const yb = y + 196;
      const zx = x + 122 + 45.3 + 20;
      b.arrow(zx, yf + 30, zx, yb - 3, { c: C.accent, w: 1.8, head: 7 });
      const c = taken ? C.good : C.analog;
      b.box(x + 14, yb, 318, 32, c, { r: 6 });
      b.text(x + 173, yb + 21, 'BNE next: ' + (taken ? 'Z = 0, taken: PC ← ' + hex(q.br.addr + 2) + ' + ' + hex(q.br.steps[1].after.MDR) + ' = ' + hex(q.br.after.PC) : 'Z = 1, not taken: PC stays ' + hex(q.br.after.PC)), { sz: 12, mono: 1, b: 2, c });
    });
    return b.svg();
  };

  /** The counting loop as bytes in memory, with the jump that BNE makes. */
  F.loopBytes = (src) => {
    const P = rowsOf(src);
    const br = P.rows.find((r) => /^B[A-Z]{2} /.test(r.text));
    const off = br.bytes[1], pc = br.addr + 2, target = (pc + off) & 255;
    const signed = off > 127 ? off - 256 : off;
    const b = mk(720, 214, 'The counting loop as bytes in memory at addresses 00 to ' + hex(P.size - 1) + ': ' + P.rows.map((r) => r.text + ' = ' + r.bytes.map(hex).join(' ')).join(', ') + '. After both bytes of the branch are fetched the PC holds ' + hex(pc) + '; adding the offset ' + hex(off) + ', which is ' + String(signed).replace('-', '−') + ', gives the target ' + hex(target));
    const C = b.C;
    const x0 = 70, cw = 58, yc = 96;
    const X = (a) => x0 + a * cw;
    P.rows.forEach((r) => {
      const hot = r === br;
      r.bytes.forEach((v, k) => {
        const a = r.addr + k;
        b.text(X(a) + cw / 2, yc - 8, hex(a), { sz: 12, mono: 1, b: 0, c: C.muted });
        b.cell(X(a) + 2, yc, cw - 4, 34, hex(v), { c: k ? C.good : C.warn, hot: 1, sz: 14, w: hot ? 2.6 : 1.6 });
      });
      b.under(X(r.addr) + 5, X(r.addr + r.bytes.length) - 5, yc + 44, r.text, { sz: 12, b: hot ? 2 : 1, c: C.muted });
    });
    b.text(x0 - 10, yc + 22, 'byte', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.text(x0 - 10, yc - 8, 'address', { a: 'r', sz: 12, b: 0, c: C.muted });
    // the jump
    const xa = X(pc) + cw / 2, xb = X(target) + cw / 2;
    b.path('M' + xa + ',' + (yc - 24) + ' C' + xa + ',26 ' + xb + ',26 ' + xb + ',' + (yc - 32), { c: C.accent, w: 2.2 });
    b.poly([[xb, yc - 24], [xb - 5.5, yc - 35], [xb + 5.5, yc - 35]], { fill: C.accent, c: 'none', w: 0 });
    b.text((xa + xb) / 2, 22, 'taken: PC ← ' + hex(pc) + ' + ' + hex(off) + ' = ' + hex(target), { sz: 13, mono: 1, b: 2, c: C.accent });
    b.text(xb - 12, yc - 30, 'next', { a: 'r', sz: 12.5, mono: 1, b: 2, c: C.accent });
    b.text(xa + 12, yc - 30, 'PC', { a: 'l', sz: 12.5, mono: 1, b: 2, c: C.accent });
    b.text(x0, yc + 88, hex(off) + ' is ' + String(signed).replace('-', '−') + ' in two’s complement: ' + (-signed) + ' bytes back from ' + hex(pc) + ', the address after the branch.', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(x0, yc + 106, 'Not taken: the PC stays at ' + hex(pc) + ' and the next instruction is fetched from there.', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  };

  /** The counting loop pass by pass: what each of its four instructions leaves behind. */
  F.loopPasses = (src) => {
    const R = runOf(src);
    const of = (re) => R.ins.filter((I) => re.test(I.text));
    const st = of(/^ST/), inc = of(/^INC/), cmp = of(/^CMP/), br = of(/^BNE/);
    const n = st.length;
    const b = mk(720, 250, 'The counting loop pass by pass. The LEDs show ' + st.map((I) => hex(I.after.mem[CPU.IO.LEDS])).join(', ') + '. After INC, R0 holds ' + inc.map((I) => hex(I.after.R[0])).join(', ') + '. The Z flag after CMP is 0 on the first ' + (n - 1) + ' passes and 1 on pass ' + n + ', where the branch is not taken. ' + R.ins.length + ' instructions and ' + R.cycles.length + ' clock cycles in all');
    const C = b.C;
    const x0 = 178, cw = 52, y0 = 52, ph = 34;
    b.text(x0 - 12, 34, 'pass', { a: 'r', sz: 12.5, c: C.muted });
    const rows = [
      ['ST R0, LEDS', 'LEDs', (i) => hex(st[i].after.mem[CPU.IO.LEDS]), C.analog],
      ['INC R0', 'R0', (i) => hex(inc[i].after.R[0]), C.digital],
      ['CMP R0, #10', 'R0 − 0A', (i) => hex((cmp[i].before.R[0] - 10) & 255), C.muted],
      ['', 'Z', (i) => String(cmp[i].after.F.Z), C.accent],
      ['BNE next', 'taken?', (i) => (br[i].after.PC !== br[i].addr + 2 ? 'yes' : 'no'), C.good],
    ];
    for (let i = 0; i < n; i++) {
      b.text(x0 + (i + 0.5) * cw, 34, String(i + 1), { sz: 12.5, mono: 1, c: i === n - 1 ? C.accent : C.muted });
      if (i === n - 1) b.rect(x0 + i * cw, y0 - 6, cw, rows.length * ph + 6, { c: C.accent, w: 1.6, r: 6, fill: C.accent, fop: 0.07 });
    }
    rows.forEach(([ins, what, f, c], j) => {
      const y = y0 + j * ph;
      if (ins) b.text(14, y + 18, ins, { a: 'l', sz: 12.5, mono: 1, b: 2 });
      b.text(x0 - 12, y + 18, what, { a: 'r', sz: 12, b: 0, c: C.muted });
      for (let i = 0; i < n; i++) {
        const v = f(i);
        const lastNo = j === 4 && v === 'no';
        const hotZ = j === 3 && v === '1';
        b.cell(x0 + i * cw + 3, y, cw - 6, 26, v, { c: lastNo ? C.analog : c, tc: lastNo ? C.analog : j === 2 ? C.muted : hotZ ? C.accent : C.ink, hot: hotZ || lastNo, w: 1.3, sz: 13, mono: j < 4, b: j === 2 ? 0 : 2 });
      }
    });
    const first = R.ins[0], halt = R.ins[R.ins.length - 1];
    b.text(14, y0 + rows.length * ph + 22, 'In all: ' + first.text.replace('0x00', '0').replace(/0x/g, '') + ', then ' + n + ' passes of 4 instructions, then ' + halt.text + ': ' + R.ins.length + ' instructions, ' + R.cycles.length + ' clock cycles.', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  };

  /** The stack of the nested-calls program at six moments of the first call of double (drawn like the
   *  stack animation: F0 on top, the stack growing down the page toward lower addresses). */
  F.stackStrip = (src) => {
    const R = runOf(src);
    const P = rowsOf(src);
    const lab = (a) => {
      const r = P.rows.find((q) => q.addr === a);
      return r && r.label;
    };
    // the moments: before the first CALL, then after each instruction that moves SP, up to the first RET
    const moves = R.ins.filter((I) => I.after.SP !== I.before.SP);
    const firstRet = moves.findIndex((I) => /^RET/.test(I.text));
    const shown = [{ t: 'before ' + moves[0].text.replace(/0x(\w+)/, (m, a) => lab(parseInt(a, 16)) || a), s: moves[0].before, pc: moves[0].addr }].concat(moves.slice(0, firstRet + 1).map((I) => ({ t: 'after ' + I.text.replace(/0x(\w+)/, (m, a) => lab(parseInt(a, 16)) || a), s: I.after, I })));
    const lo = Math.min.apply(null, shown.map((q) => q.s.SP));
    const addrs = [];
    for (let a = CPU.SP0; a >= lo; a--) addrs.push(a); // F0 on top and lower addresses below it, as in the stack animation
    // what each stack byte is: a return address (written by CALL) or a saved register (written by PUSH)
    const kind = {};
    moves.forEach((I) => {
      const w = I.steps[I.steps.length - 1].upd.mem;
      if (w && kind[w[0]] == null) kind[w[0]] = /^CALL/.test(I.text) ? 'ret' : 'reg';
    });
    const b = mk(720, 312, 'The stack during the first call of the nested-calls program. ' + shown.map((q) => q.t.replace(/^\w/, (ch) => ch.toUpperCase()) + ': SP = ' + hex(q.s.SP) + addrs.filter((a) => a >= q.s.SP && a < CPU.SP0).map((a) => ', M[' + hex(a) + '] = ' + hex(q.s.mem[a])).join('')).join('. ') + '. A pop moves SP back but leaves the old byte in memory');
    const C = b.C;
    const x0 = 52, colW = 110, yT = 34, yC = 92, rh = 36;
    addrs.forEach((a, j) => b.text(x0 - 8, yC + j * rh + 21, hex(a), { a: 'r', sz: 12.5, mono: 1, b: 0, c: C.muted }));
    b.text(x0 - 8, yC - 14, 'address', { a: 'r', sz: 11.5, b: 0, c: C.muted });
    shown.forEach((q, i) => {
      const x = x0 + i * colW;
      const words = q.t.split(' ');
      b.text(x + colW / 2, yT, words[0], { sz: 12, b: 0, c: C.muted });
      b.text(x + colW / 2, yT + 17, words.slice(1).join(' '), { sz: 12.5, mono: 1, b: 2 });
      b.text(x + colW / 2, yT + 36, 'SP = ' + hex(q.s.SP), { sz: 12, mono: 1, b: 1, c: C.analog });
      addrs.forEach((a, j) => {
        const y = yC + j * rh;
        const cx = x + 40;
        if (a === CPU.SP0) b.cell(cx, y, 62, 30, 'SW', { c: C.muted, tc: C.muted, dash: '4 3', sz: 12, w: 1.3, b: 0 });
        else if (a >= q.s.SP) b.cell(cx, y, 62, 30, hex(q.s.mem[a]), { c: kind[a] === 'ret' ? C.digital : C.good, hot: 1, sz: 14 });
        else {
          const stale = q.s.mem[a] !== 0 || shown.slice(0, i).some((p) => p.s.SP <= a);
          b.cell(cx, y, 62, 30, stale ? hex(q.s.mem[a]) : '', { c: C.line, tc: C.muted, sz: 13, w: 1.3, b: 0 });
        }
        if (a === q.s.SP) {
          b.arrow(x + 12, y + 15, x + 37, y + 15, { c: C.analog, w: 2.2, head: 8 });
          b.text(x + 22, y + 8, 'SP', { sz: 11.5, mono: 1, b: 2, c: C.analog });
        }
      });
      const yb = yC + addrs.length * rh + 14;
      const pc = q.I ? q.s.PC : q.pc;
      b.text(x + colW / 2 + 9, yb, 'PC = ' + hex(pc), { sz: 12.5, mono: 1, b: 2 });
      if (q.I && /^POP/.test(q.I.text)) b.text(x + colW / 2 + 9, yb + 17, 'R1 = ' + hex(q.s.R[1]), { sz: 12, mono: 1, b: 1, c: C.good });
      if (q.I && /^RET/.test(q.I.text)) b.text(x + colW / 2 + 9, yb + 17, 'back in ' + (lab(P.rows.filter((r) => r.label && r.addr <= pc).pop().addr) || ''), { sz: 12, b: 0, c: C.muted });
    });
    const yl = 296;
    b.cell(x0, yl - 13, 18, 18, '', { c: C.digital, hot: 1 });
    b.text(x0 + 26, yl + 1, 'return address', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.cell(x0 + 136, yl - 13, 18, 18, '', { c: C.good, hot: 1 });
    b.text(x0 + 162, yl + 1, 'saved R1', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.cell(x0 + 240, yl - 13, 18, 18, '', { c: C.line, w: 1.3 });
    b.text(x0 + 266, yl + 1, 'free (an old value may remain)', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.cell(x0 + 462, yl - 13, 18, 18, '', { c: C.muted, dash: '4 3', w: 1.3 });
    b.text(x0 + 488, yl + 1, 'the switch port, not stack', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  };

  /* A small program with a forward reference, for the picture of the two passes. */
  const FWD_SRC = ['        LD   R0, SW', '        CMP  R0, #0', '        BEQ  done', '        ST   R0, LEDS', 'done:   HLT'].join('\n');

  /** The two passes of the assembler on a program with a forward reference. */
  F.twoPass = () => {
    const P = rowsOf(FWD_SRC);
    const br = P.rows.find((r) => /^BEQ/.test(r.text));
    const done = P.symbols.done;
    const b = mk(720, 296, 'The two passes of an assembler on a five-line program in which BEQ done comes before the label done. Pass 1 counts the bytes: the lines get the addresses ' + P.rows.map((r) => hex(r.addr)).join(', ') + ' and the symbol table records done = ' + hex(done) + '. Pass 2 encodes: ' + P.rows.map((r) => r.text + ' = ' + r.bytes.map(hex).join(' ')).join(', '));
    const C = b.C;
    const y0 = 78, ph = 34;
    b.text(20, 34, 'Source', { a: 'l', sz: 13.5, b: 2 });
    b.text(250, 34, 'Pass 1: addresses', { a: 'l', sz: 13.5, b: 2, c: C.digital });
    b.text(250, 52, 'count the bytes of each line', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(532, 34, 'Pass 2: encoding', { a: 'l', sz: 13.5, b: 2, c: C.warn });
    b.text(532, 52, 'labels are known now', { a: 'l', sz: 12, b: 0, c: C.muted });
    P.rows.forEach((r, i) => {
      const y = y0 + i * ph;
      const hot = r === br;
      if (r.label) b.text(20, y + 18, r.label + ':', { a: 'l', sz: 13, mono: 1, b: 2, c: C.accent });
      b.text(76, y + 18, r.text, { a: 'l', sz: 13, mono: 1, b: 2, c: hot ? C.accent : C.ink });
      if (hot) b.text(152, y + 18, 'not defined yet', { a: 'l', sz: 11.5, b: 0, c: C.accent });
      b.cell(250, y, 46, 26, hex(r.addr), { c: C.digital, hot: !!r.label, w: r.label ? 2 : 1.4 });
      b.text(306, y + 18, '+' + r.bytes.length, { a: 'l', sz: 12.5, mono: 1, b: 0, c: C.muted });
      b.cell(532, y, 46, 26, hex(r.bytes[0]), { c: C.warn, hot: 1 });
      if (r.bytes.length > 1) b.cell(582, y, 46, 26, hex(r.bytes[1]), { c: hot ? C.accent : C.good, hot: 1, w: hot ? 2.6 : 2 });
    });
    // the symbol table
    const yd = y0 + (P.rows.length - 1) * ph, yb = y0 + P.rows.indexOf(br) * ph;
    b.rect(352, 170, 150, 66, { c: C.ink, w: 1.8, r: 7, fill: C.panel });
    b.text(427, 190, 'Symbol table', { sz: 12.5, b: 2 });
    b.text(427, 209, 'done = ' + hex(done), { sz: 13, mono: 1, b: 2, c: C.accent });
    b.text(427, 226, 'SW = F0, LEDS = F1', { sz: 11.5, mono: 1, b: 0, c: C.muted });
    b.arrow(330, yd + 13, 352, yd + 13, { c: C.accent, w: 2, head: 8 });
    b.wire([[427, 170], [427, yb + 13], [516, yb + 13]], { c: C.accent, w: 2 });
    b.arrow(500, yb + 13, 528, yb + 13, { c: C.accent, w: 2, head: 8 });
    b.text(640, yb + 18, '= ' + hex(done) + ' − ' + hex(br.addr + 2), { a: 'l', sz: 12, mono: 1, b: 1, c: C.accent });
    b.text(20, y0 + P.rows.length * ph + 26, 'A branch stores an offset: target − (address of the branch + 2) = ' + hex(done) + ' − (' + hex(br.addr) + ' + 2) = ' + hex(br.bytes[1]) + '.', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  };

  /** The example "Assemble it by hand" solved: every line with its address and bytes, and the symbol table. */
  F.assembled = (src) => {
    const P = rowsOf(src);
    const br = P.rows.find((r) => /^B[A-Z]{2} /.test(r.text));
    const tgt = (br.addr + 2 + br.bytes[1]) & 255;
    const signed = br.bytes[1] > 127 ? br.bytes[1] - 256 : br.bytes[1];
    const syms = Object.keys(P.symbols).filter((k) => !(k.toUpperCase() in CPU.SYMBOLS)).map((k) => [P.rows.find((r) => r.label && r.label.toLowerCase() === k.toLowerCase()).label, P.symbols[k]]);
    const b = mk(720, 296, 'The listing assembled. ' + P.rows.map((r) => hex(r.addr) + ': ' + r.bytes.map(hex).join(' ') + ' for ' + (r.label ? r.label + ': ' : '') + r.text).join('; ') + '. Symbol table: ' + syms.map((s) => s[0] + ' = ' + hex(s[1])).join(', ') + '. The branch offset is ' + hex(tgt) + ' − ' + hex(br.addr + 2) + ' = ' + String(signed).replace('-', '−') + ' = ' + hex(br.bytes[1]));
    const C = b.C;
    const y0 = 56, ph = 30;
    b.text(20, 36, 'source', { a: 'l', sz: 12.5, c: C.muted });
    b.text(262, 36, 'address', { a: 'r', sz: 12.5, c: C.muted });
    b.text(274, 36, 'bytes', { a: 'l', sz: 12.5, c: C.muted });
    const rowY = {};
    P.rows.forEach((r, i) => {
      const y = y0 + i * ph;
      rowY[r.addr] = y;
      if (r.label) b.text(20, y + 17, r.label + ':', { a: 'l', sz: 13, mono: 1, b: 2, c: C.accent });
      b.text(84, y + 17, r.text, { a: 'l', sz: 13, mono: 1, b: 2 });
      b.cell(222, y, 40, 24, hex(r.addr), { c: r.label ? C.accent : C.muted, tc: r.label ? C.accent : C.muted, hot: !!r.label, w: 1.3, b: r.label ? 2 : 0 });
      b.cell(274, y, 44, 24, hex(r.bytes[0]), { c: r.data ? C.digital : C.warn, hot: 1 });
      if (r.bytes.length > 1) b.cell(322, y, 44, 24, hex(r.bytes[1]), { c: r === br ? C.accent : C.good, hot: 1, w: r === br ? 2.6 : 2 });
    });
    // the branch: from the address after it back to its target
    const ya = rowY[br.addr + 2], yt = rowY[tgt] + 12;
    b.wire([[372, ya], [396, ya], [396, yt]], { c: C.accent, w: 2 });
    b.arrow(396, yt, 274 + 48 * P.rows.find((r) => r.addr === tgt).bytes.length + 2, yt, { c: C.accent, w: 2, head: 8 });
    b.text(404, (ya + yt) / 2 + 4, String(signed).replace('-', '−') + ' bytes', { a: 'l', sz: 12.5, mono: 1, b: 2, c: C.accent });
    // symbol table and the offset
    b.rect(500, 50, 200, 26 + syms.length * 20, { c: C.ink, w: 1.8, r: 7, fill: C.panel });
    b.text(600, 70, 'Symbol table (pass 1)', { sz: 12.5, b: 2 });
    syms.forEach((s, i) => b.text(600, 90 + i * 20, s[0] + ' = ' + hex(s[1]), { sz: 13, mono: 1, b: 2, c: C.accent }));
    const yo = 150;
    b.text(500, yo, 'Offset of ' + br.text + ' (pass 2)', { a: 'l', sz: 12.5, b: 2 });
    b.text(500, yo + 20, 'target − (address + 2)', { a: 'l', sz: 12.5, mono: 1, b: 0, c: C.muted });
    b.text(500, yo + 39, '= ' + hex(tgt) + ' − (' + hex(br.addr) + ' + 2) = ' + String(signed).replace('-', '−'), { a: 'l', sz: 12.5, mono: 1, b: 1 });
    b.text(500, yo + 58, '= ' + hex(br.bytes[1]) + ' in two’s complement', { a: 'l', sz: 12.5, mono: 1, b: 2, c: C.accent });
    b.text(500, yo + 96, 'Memory from 00:', { a: 'l', sz: 12.5, b: 2 });
    const all = P.bytes.slice(0, P.size).map(hex);
    b.text(500, yo + 115, all.slice(0, 6).join(' '), { a: 'l', sz: 13, mono: 1, b: 2 });
    b.text(500, yo + 133, all.slice(6).join(' '), { a: 'l', sz: 13, mono: 1, b: 2 });
    return b.svg();
  };
})();
