/* Digital → Microcontrollers — lesson: Microprocessor systems: buses, memory maps and address decoding */
(function () {
  'use strict';
  const R = String.raw;
  const MK = EL.mcuKit;
  const F = MK.fig;

  /* CPU, address decoder, ROM, RAM and I/O on three buses. */
  function systemFig() {
    const b = F(768, 372, 'Block diagram of a microprocessor system: the CPU drives a 16-line address bus to every chip, shares an 8-line bidirectional data bus with them, and sends read, write and timing signals on the control bus; an address decoder turns the top address lines into one chip-select signal per chip');
    const C = b.C;
    const xe = 752, yA = 78, yD = 142, yK = 206, yc = 276;
    b.block(16, 56, 112, 200, 'CPU', 'microprocessor', { sz: 17 });
    // address bus
    b.arrow(128, yA, xe, yA, { c: C.digital, w: 4, head: 12 });
    b.line(153, yA + 9, 163, yA - 9, { c: C.digital, w: 1.6 });
    b.text(158, yA - 14, '16', { sz: 12, mono: 1, c: C.digital });
    b.text(180, yA - 12, 'address bus A15–A0', { a: 'l', sz: 13, c: C.digital });
    b.text(180, yA + 20, 'from the CPU to every chip', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    // data bus
    b.arrow(128, yD, xe, yD, { c: C.analog, w: 4, head: 12, both: true });
    b.line(153, yD + 9, 163, yD - 9, { c: C.analog, w: 1.6 });
    b.text(158, yD - 14, '8', { sz: 12, mono: 1, c: C.analog });
    b.text(180, yD - 12, 'data bus D7–D0', { a: 'l', sz: 13, c: C.analog });
    b.text(180, yD + 20, 'both ways', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    // control bus
    [yK - 8, yK, yK + 8].forEach((y) => b.line(128, y, xe - 6, y, { c: C.ink, w: 1.5 }));
    b.text(180, yK - 18, 'control bus', { a: 'l', sz: 13 });
    b.text(180, yK + 26, 'RD, WR, clock, READY,', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    b.text(180, yK + 41, 'interrupts, reset', { a: 'l', sz: 11.5, b: 0, c: C.muted });
    // chips
    const chips = [['decoder', 'top address lines', 334, 108, C.ink], ['ROM', 'program', 454, 86, C.good], ['RAM', 'data', 552, 86, C.digital], ['I/O ports', 'switches, LEDs', 650, 102, C.analog]];
    chips.forEach(([a, sub, x, w, col], i) => {
      const xa = x + 16, xd = x + w / 2, xc = x + w - 16;
      b.line(xa, yc, xa, yA, { c: C.digital, w: 2.2 });
      b.dot(xa, yA, { c: C.digital, r: 4 });
      if (i) {
        b.line(xd, yc, xd, yD, { c: C.analog, w: 2.2 });
        b.dot(xd, yD, { c: C.analog, r: 4 });
        b.line(xc, yc, xc, yK, { c: C.ink, w: 1.5 });
        b.dot(xc, yK, { c: C.ink, r: 3 });
      }
      b.block(x, yc, w, 52, a, sub, { c: i ? col : C.muted, tc: col });
    });
    // chip selects from the decoder
    const dash = { c: C.muted, w: 1.6, dash: '5 4' };
    b.wire([[442, yc + 36], [448, yc + 36], [448, yc + 70], [701, yc + 70]], dash);
    [497, 595, 701].forEach((x) => b.arrow(x, yc + 70, x, yc + 55, { c: C.muted, w: 1.6, head: 7 }));
    b.text(574, yc + 88, 'chip-select lines, one per chip', { sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* A read cycle and a write cycle as timing diagrams. */
  function timingFig() {
    const b = F(740, 300, 'Timing diagrams of a read cycle and a write cycle, each three clock states long. In both the address appears early in T1. In the read cycle the read strobe goes low in T2 and the memory drives the data bus until the strobe rises at the end of T3, when the CPU latches the data. In the write cycle the CPU drives the data bus and pulls the write strobe low; the memory stores the data when the strobe rises.');
    const C = b.C;
    const yC = 54, yA = 104, yR = 150, yW = 194, yD = 244;
    b.text(14, yC + 4, 'CLK', { a: 'l', sz: 12.5, mono: 1 });
    b.text(14, yA + 4, 'address', { a: 'l', sz: 12.5, c: C.digital });
    b.bar(14, yR + 4, 'RD', { a: 'l' });
    b.bar(14, yW + 4, 'WR', { a: 'l' });
    b.text(14, yD + 4, 'data', { a: 'l', sz: 12.5, c: C.analog });
    const cyc = (x0, write) => {
      const T = 94;
      const X = (t) => x0 + t * T;
      for (let i = 0; i <= 3; i++) b.line(X(i), 32, X(i), 262, { c: C.grid, w: 1 });
      ['T1', 'T2', 'T3'].forEach((n, i) => b.text(X(i + 0.5), 24, n, { sz: 12.5, mono: 1 }));
      b.steps(X, yC + 12, yC - 12, [[0, 1], [0.5, 0], [1, 1], [1.5, 0], [2, 1], [2.5, 0]], 3, { c: C.ink, w: 2 });
      // address
      b.wire([[X(0), yA - 12], [X(0.1), yA - 12], [X(0.18), yA]], { c: C.muted, w: 1.5 });
      b.wire([[X(0), yA + 12], [X(0.1), yA + 12], [X(0.18), yA]], { c: C.muted, w: 1.5 });
      b.bus(X(0.18), X(3.04), yA, 'address valid', { c: C.digital });
      // strobes
      const strobe = (y, active) => (active ? b.steps(X, y + 11, y - 11, [[0, 1], [1.2, 0], [3, 1]], 3.08, { c: C.ink, w: 2.2 }) : b.line(X(0), y - 11, X(3.08), y - 11, { c: C.muted, w: 1.6 }));
      strobe(yR, !write);
      strobe(yW, write);
      // data
      if (!write) {
        b.line(X(0), yD, X(1.35), yD, { c: C.muted, w: 1.5, dash: '5 4' });
        b.bus(X(1.35), X(2.2), yD, 'settling', { c: C.warn, w: 1.6, sz: 11.5, b: 0 });
        b.bus(X(2.2), X(3.06), yD, 'valid', { c: C.analog });
      } else {
        b.line(X(0), yD, X(1.05), yD, { c: C.muted, w: 1.5, dash: '5 4' });
        b.bus(X(1.05), X(3.08), yD, 'data from the CPU', { c: C.analog });
      }
      b.line(X(3), 32, X(3), 264, { c: C.good, w: 1.8, dash: '4 3' });
      b.text(x0, 288, write ? 'Write cycle' : 'Read cycle', { a: 'l', sz: 13 });
      b.text(X(3) + 4, 288, write ? 'the memory stores the data' : 'the CPU latches the data', { a: 'r', sz: 12, c: C.good });
    };
    cyc(96, false);
    cyc(424, true);
    return b.svg();
  }

  /* The memory map of the example system (same as the sims' first design). */
  function mapFig() {
    const b = F(640, 344, 'Memory map of the example system drawn as a bar from 0000 at the bottom to FFFF at the top: RAM 0 at 0000 to 1FFF, RAM 1 at 2000 to 3FFF, free space from 4000 to 7FFF, the I/O port at 8000 to 8003 with copies up to 9FFF, free space from A000 to DFFF and the ROM at E000 to FFFF');
    const C = b.C;
    const x0 = 140, w = 150, top = 26, bot = 322;
    const Y = (a) => bot - (a / 65536) * (bot - top);
    const region = (a, e, name, col, dashed) => {
      b.rect(x0, Y(e), w, Y(a) - Y(e), { fill: col || C.panel, fop: col ? 0.2 : 1, c: col || C.line, w: col ? 1.8 : 1.3, dash: dashed ? '6 4' : null });
      b.text(x0 + w / 2, (Y(a) + Y(e)) / 2 + 4.5, name, { sz: 13, b: col ? 2 : 0, c: col || C.muted });
    };
    region(0x4000, 0x8000, 'free', null);
    region(0xa000, 0xe000, 'free', null);
    region(0x0000, 0x2000, 'RAM 0', C.digital);
    region(0x2000, 0x4000, 'RAM 1', C.field);
    region(0x8000, 0xa000, 'I/O port', C.analog, true);
    region(0xe000, 0x10000, 'ROM', C.good);
    [0x0000, 0x2000, 0x4000, 0x8000, 0xa000, 0xe000].forEach((a) => b.text(x0 - 10, Y(a) + 4, MK.hex(a, 4), { a: 'r', sz: 12, mono: 1, b: 0, c: C.muted }));
    b.text(x0 - 10, Y(0xffff) + 12, 'FFFF', { a: 'r', sz: 12, mono: 1, b: 0, c: C.muted });
    b.text(x0 - 10, 14, 'address', { a: 'r', sz: 12, c: C.muted });
    const note = (a, lines, col) => {
      b.line(x0 + w + 6, Y(a), x0 + w + 24, Y(a), { c: col, w: 1.5 });
      lines.forEach((t, i) => b.text(x0 + w + 30, Y(a) + 4 + i * 16, t, { a: 'l', sz: 12, b: 0, c: col }));
    };
    note(0xf800, ['program, constants, startup code'], C.good);
    note(0x9400, ['the real port is at 8000–8003;', 'the rest of the block repeats it'], C.analog);
    note(0x2000, ['variables and the stack'], C.digital);
    return b.svg();
  }

  /* The address 2C5Ah split into the bits the decoder reads and the bits the chip reads; the eight blocks. */
  function fieldsFig() {
    const b = F(740, 296, 'How a 3-to-8 decoder on A15, A14 and A13 reads the address 2C5A hexadecimal, 0010 1100 0101 1010 in binary. The top three bits, 001, go to the decoder inputs C, B and A and pull output Y1 low, which selects RAM 1 in the block 2000 to 3FFF. The other thirteen bits, A12 to A0, go to every chip and pick the byte at offset 0C5A inside the 8K block. Below, the eight blocks with their decoder outputs: Y0 0000 to 1FFF RAM 0, Y1 2000 to 3FFF RAM 1, Y2 and Y3 free, Y4 8000 to 9FFF I/O port, Y5 and Y6 free, Y7 E000 to FFFF ROM.');
    const C = b.C;
    const addr = 0x2c5a;
    const y = (addr >> 13) & 7;
    const bits = MK.bin(addr, 16).split('');
    b.rect(104, 44, 96, 34, { fill: C.accent, fop: 0.14, c: 'none', w: 0, r: 5 });
    const r = b.cells(104, 44, bits, { w: 32, h: 34, group: 4, gap: 10, fill: () => 'none', stroke: (i) => (i < 3 ? C.accent : C.line), color: (i) => (i < 3 ? C.accent : C.ink) });
    r.cx.forEach((x, i) => b.text(x, 36, 'A' + (15 - i), { sz: 11.5, mono: 1, b: 0, c: i < 3 ? C.accent : C.muted }));
    b.text(94, 58, 'address', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.text(94, 74, MK.hex(addr, 4) + 'h', { a: 'r', sz: 13, mono: 1 });
    const br = (xa, xb, col) => b.path('M' + xa + ',84 V90 H' + xb + ' V84', { c: col, w: 1.6 });
    br(r.cx[0] - 15, r.cx[2] + 15, C.accent);
    br(r.cx[3] - 15, r.cx[15] + 15, C.muted);
    b.text(r.cx[2] + 15, 108, 'to the decoder: C B A = ' + MK.bin(y, 3), { a: 'r', sz: 12.5, c: C.accent });
    b.text((r.cx[3] + r.cx[15]) / 2, 108, 'to every chip: byte ' + MK.hex(addr & 0x1fff, 4) + 'h inside its 8K block', { sz: 12.5, b: 0, c: C.muted });
    // the eight blocks
    const x0 = 34, bw = 84, yb = 172, bh = 82;
    const own = {};
    MK.presets.full.chips.forEach((c) => (own[c.out] = c));
    const cols = { ram0: C.digital, ram1: C.field, io: C.analog, rom: C.good };
    for (let i = 0; i < 8; i++) {
      const x = x0 + i * bw;
      const sel = i === y;
      const c = own[i];
      b.rect(x, yb, bw, bh, { fill: sel ? C.accent : C.panel, fop: sel ? 0.14 : 1, c: sel ? C.accent : C.line, w: sel ? 2.2 : 1.3 });
      b.bar(x + bw / 2, yb + 23, 'Y' + i, { sz: 13.5, c: sel ? C.accent : C.ink });
      b.text(x + bw / 2, yb + 44, MK.range(i << 13, ((i + 1) << 13) - 1), { sz: 11.5, mono: 1, b: 0, c: C.muted });
      b.text(x + bw / 2, yb + 66, c ? c.name : 'free', { sz: 12.5, b: c ? 2 : 0, c: c ? cols[c.id] : C.muted });
    }
    const xs = x0 + y * bw + bw / 2;
    b.arrow((r.cx[0] + r.cx[2]) / 2, 116, xs, yb - 4, { c: C.accent, w: 2 });
    b.text(xs + 16, 148, 'output Y' + y + ' goes low: RAM 1 is selected', { a: 'l', sz: 12.5, c: C.accent });
    b.text(370, 282, 'Each decoder output owns one block of 2¹³ = 8192 addresses.', { sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* The worked example on aliases: A15 ignored, a 4K RAM on Y3. */
  function aliasFig() {
    const b = F(740, 306, 'The alias example. The addresses 3123 and B123 hexadecimal differ only in bit A15, which is not connected, so both give the decoder inputs 011, output Y3, and the same twelve low bits 123 hexadecimal: they reach the same byte of the 4K RAM. On the map of the 64K space the RAM appears at 3000 to 3FFF, in the half where A15 is 0, and again at B000 to BFFF, in the half where A15 is 1.');
    const C = b.C;
    b.text(104, 18, 'A15 is not connected: the RAM answers whether it is 0 or 1', { a: 'l', sz: 12.5, c: C.warn });
    let r;
    [0x3123, 0xb123].forEach((addr, k) => {
      const yy = 48 + k * 40;
      b.rect(104, yy, 32, 34, { fill: C.warn, fop: 0.16, c: 'none', w: 0, r: 5 });
      b.rect(136, yy, 96, 34, { fill: C.accent, fop: 0.14, c: 'none', w: 0, r: 5 });
      r = b.cells(104, yy, MK.bin(addr, 16).split(''), { w: 32, h: 34, group: 4, gap: 10, fill: () => 'none', stroke: (i) => (i === 0 ? C.warn : i < 4 ? C.accent : C.line), color: (i) => (i === 0 ? C.warn : i < 4 ? C.accent : C.ink) });
      b.text(94, yy + 22, MK.hex(addr, 4) + 'h', { a: 'r', sz: 13, mono: 1 });
    });
    r.cx.forEach((x, i) => b.text(x, 40, 'A' + (15 - i), { sz: 11.5, mono: 1, b: 0, c: i === 0 ? C.warn : i < 4 ? C.accent : C.muted }));
    const br = (xa, xb, col) => b.path('M' + xa + ',126 V132 H' + xb + ' V126', { c: col, w: 1.6 });
    br(r.cx[1] - 15, r.cx[3] + 15, C.accent);
    br(r.cx[4] - 15, r.cx[15] + 15, C.muted);
    b.text(r.cx[3] + 15, 150, 'C B A = 011: output Y3', { a: 'r', sz: 12.5, c: C.accent });
    b.text(r.cx[4] - 13, 150, 'A11–A0 pick the byte inside the 4K RAM: offset 123h', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    b.path('M654,52 H662 V118 H654', { c: C.muted, w: 1.6 });
    b.text(670, 82, 'the same', { a: 'l', sz: 12, c: C.ink });
    b.text(670, 98, 'byte', { a: 'l', sz: 12, c: C.ink });
    // the 64K space in 4K blocks
    const x0 = 50, bw = 40, yb = 214, bh = 34;
    const X = (a) => x0 + (a / 65536) * 16 * bw;
    for (let i = 0; i < 16; i++) {
      const first = i === 3, copy = i === 11;
      b.rect(x0 + i * bw, yb, bw, bh, { fill: first || copy ? C.accent : C.panel, fop: first ? 0.3 : copy ? 0.1 : 1, c: first || copy ? C.accent : C.line, w: first || copy ? 2 : 1.2, dash: copy ? '5 3' : null });
    }
    b.text(X(0x3800), yb - 8, 'RAM', { sz: 12.5, b: 2, c: C.accent });
    b.text(X(0xb800), yb - 8, 'alias', { sz: 12.5, b: 2, c: C.accent });
    [[0, 'l'], [0x3000, ''], [0x4000, ''], [0x8000, ''], [0xb000, ''], [0xc000, '']].forEach(([a, al]) => b.text(X(a), yb + bh + 16, MK.hex(a, 4), { a: al || undefined, sz: 11.5, mono: 1, b: 0, c: C.muted }));
    b.text(X(0x10000), yb + bh + 16, 'FFFF', { a: 'r', sz: 11.5, mono: 1, b: 0, c: C.muted });
    const half = (a, e, t) => {
      b.path('M' + (X(a) + 3) + ',188 V182 H' + (X(e) - 3) + ' V188', { c: C.warn, w: 1.5 });
      b.text((X(a) + X(e)) / 2, 176, t, { sz: 12, c: C.warn });
    };
    half(0, 0x8000, 'A15 = 0');
    half(0x8000, 0x10000, 'A15 = 1');
    [0x3123, 0xb123].forEach((a) => {
      b.line(X(a), yb - 2, X(a), yb + bh + 2, { c: C.ink, w: 2 });
      b.arrow(X(a), yb + bh + 40, X(a), yb + bh + 22, { c: C.ink, w: 1.6, head: 6 });
      b.text(X(a), yb + bh + 56, MK.hex(a, 4) + 'h', { sz: 12.5, mono: 1 });
    });
    b.text(X(0x7200), yb + bh + 56, 'B123h − 3123h = 8000h: one A15 apart', { sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* The wait-state example as a time budget (computed from the example's numbers). */
  function waitFig() {
    const T = 125, addr = 30, dec = 20, setup = 20, acc = 350;
    const b = F(740, 340, 'Time budget of the wait-state example on a scale of nanoseconds. With no wait state the bus cycle lasts three clock periods, 375 nanoseconds: 50 nanoseconds go to the address and decoder delays and 20 to the setup time, leaving 305 nanoseconds, but the ROM needs 350 and is 45 nanoseconds late. With one wait state the cycle lasts 500 nanoseconds and leaves 430: the ROM is ready 80 nanoseconds early.');
    const C = b.C;
    const X = (ns) => 136 + ns * 1.14;
    const row = (y0, w, title, sub) => {
      const end = (3 + w) * T, start = addr + dec, dead = end - setup;
      b.text(14, y0 + 16, title, { a: 'l', sz: 13 });
      b.text(14, y0 + 33, sub, { a: 'l', sz: 11.5, b: 0, c: C.muted });
      const names = w ? ['T1', 'T2', 'Tw', 'T3'] : ['T1', 'T2', 'T3'];
      names.forEach((n, i) => {
        b.line(X(i * T), y0 - 8, X(i * T), y0 + 62, { c: C.grid, w: 1 });
        b.text(X((i + 0.5) * T), y0 - 10, n, { sz: 12.5, mono: 1, c: n === 'Tw' ? C.warn : C.ink });
      });
      // the CPU's budget
      b.rect(X(0), y0, X(start) - X(0), 24, { fill: C.panel, c: C.muted, w: 1.4, r: 3 });
      b.text((X(0) + X(start)) / 2, y0 + 16.5, String(start), { sz: 11.5, mono: 1, b: 0, c: C.muted });
      b.rect(X(start), y0, X(dead) - X(start), 24, { fill: C.accent, fop: 0.14, c: C.accent, w: 1.8, r: 3 });
      b.text((X(start) + X(dead)) / 2, y0 + 16.5, 'the chip gets ' + (dead - start) + ' ns', { sz: 12.5, c: C.accent });
      b.rect(X(dead), y0, X(end) - X(dead), 24, { fill: C.panel, c: C.muted, w: 1.4, r: 3 });
      b.text((X(dead) + X(end)) / 2, y0 + 16.5, String(setup), { sz: 11.5, mono: 1, b: 0, c: C.muted });
      b.line(X(end), y0 - 8, X(end), y0 + 64, { c: C.good, w: 1.8, dash: '4 3' });
      b.text(X(end) + 4, y0 + 80, 'the CPU latches here', { a: 'r', sz: 12, c: C.good });
      // what the ROM needs
      const ready = start + acc;
      const late = ready > dead;
      b.rect(X(start), y0 + 32, X(Math.min(ready, dead)) - X(start), 24, { fill: C.analog, fop: 0.18, c: C.analog, w: 1.8, r: 3 });
      b.text((X(start) + X(Math.min(ready, dead))) / 2, y0 + 48.5, 'the ROM needs ' + acc + ' ns', { sz: 12.5, c: C.analog });
      if (late) {
        b.rect(X(dead), y0 + 32, X(ready) - X(dead), 24, { fill: C.bad, fop: 0.3, c: C.bad, w: 1.8, r: 3 });
        b.text(X(ready) + 10, y0 + 48.5, (ready - dead) + ' ns too late', { a: 'l', sz: 12.5, c: C.bad });
      } else {
        b.dim(X(ready) + 1, X(dead), y0 + 44, (dead - ready) + ' ns to spare', { c: C.good, below: true, b: 1 });
      }
    };
    row(40, 0, 'No wait state', '3 × 125 = 375 ns');
    row(174, 1, 'One wait state', '4 × 125 = 500 ns');
    // time axis
    const ya = 276;
    b.line(X(0), ya, X(500), ya, { c: C.muted, w: 1.5 });
    [0, 125, 250, 375, 500].forEach((t) => {
      b.line(X(t), ya, X(t), ya + 5, { c: C.muted, w: 1.5 });
      b.text(X(t), ya + 19, t + ' ns', { sz: 11.5, mono: 1, b: 0, c: C.muted });
    });
    b.text(X(0), 326, (addr + dec) + ' ns: address delay (' + addr + ') + decoder delay (' + dec + ')  ·  ' + setup + ' ns: setup time before the latch', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* An input port (tri-state buffer) and an output port (latch). */
  function portFig() {
    const b = F(740, 304, 'Left: an input port. Eight switches connect to the data bus through an octal tri-state buffer whose active-low enable comes from an OR gate combining the port select and the read strobe. Right: an output port. The data bus feeds an octal D latch whose clock comes from an OR gate combining the port select and the write strobe; the latch outputs drive eight LEDs.');
    const C = b.C;
    const slash = (x, y, col) => {
      b.line(x - 5, y + 9, x + 5, y - 9, { c: col, w: 1.6 });
      b.text(x, y - 14, '8', { sz: 12, mono: 1, c: col });
    };
    // input port
    b.panel(10, 10, 355, 284, 'Input port: a tri-state buffer');
    b.block(28, 74, 88, 60, 'switches', '8 lines');
    b.line(116, 104, 168, 104, { c: C.muted, w: 4 });
    slash(142, 104, C.muted);
    const bf = b.buf(168, 104, { w: 54, h: 30, c: C.digital });
    b.text(184, 108.5, '×8', { sz: 12, c: C.digital });
    b.arrow(bf.out[0], 104, 348, 104, { c: C.analog, w: 4, head: 12 });
    slash(262, 104, C.analog);
    b.text(286, 128, 'to the data bus', { sz: 12, b: 0, c: C.analog });
    const g1 = b.gate('or', 96, 204, { h: 38 });
    b.wire([g1.out, [195, 204], [195, 127]]);
    b.circle(195, 123, 4, { fill: C.bg, c: C.ink, w: 1.8 });
    b.bar(204, 168, 'OE', { a: 'l', c: C.muted });
    g1.ins.forEach((p, i) => {
      b.line(72, p[1], p[0], p[1]);
      b.bar(66, p[1] + 4.5, i ? 'RD' : 'CS_IN', { a: 'r' });
    });
    b.text(26, 260, 'The buffer drives the bus only while this', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(26, 277, 'port is read: select and RD are both low.', { a: 'l', sz: 12, b: 0, c: C.muted });
    // output port
    b.panel(375, 10, 355, 284, 'Output port: a latch');
    b.arrow(390, 104, 500, 104, { c: C.analog, w: 4, head: 12 });
    slash(430, 104, C.analog);
    b.text(444, 128, 'from the data bus', { sz: 12, b: 0, c: C.analog });
    b.block(500, 62, 92, 84, 'D latch', '8 bits', { c: C.digital });
    b.poly([[538, 146], [546, 135], [554, 146]], { c: C.digital, w: 1.6 });
    b.line(592, 104, 636, 104, { c: C.muted, w: 4 });
    slash(614, 104, C.muted);
    b.block(636, 74, 78, 60, 'LEDs', '8 lines');
    const g2 = b.gate('or', 466, 204, { h: 38 });
    b.wire([g2.out, [546, 204], [546, 146]]);
    b.text(554, 172, 'clock', { a: 'l', sz: 12, b: 0, c: C.muted });
    g2.ins.forEach((p, i) => {
      b.line(446, p[1], p[0], p[1]);
      b.bar(440, p[1] + 4.5, i ? 'WR' : 'CS_OUT', { a: 'r' });
    });
    b.text(389, 260, 'The rising edge at the end of the write clocks', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(389, 277, 'the byte in; the latch holds it until the next write.', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  EL.lesson({
    id: 'microprocessor-systems',
    subcategory: 'microcontrollers',
    title: 'Microprocessor systems: buses, memory maps and address decoding',
    summary: 'How a CPU, its memory and its I/O chips share three buses: read and write bus cycles and wait states, the memory map, full and partial address decoding with a 3-to-8 decoder, memory-mapped and port-mapped I/O, the classic peripheral chips, and a short history from the 4004 to ARM.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Name the address, data and control buses and say which way each one carries information',
      'Follow a read and a write bus cycle on a timing diagram and work out when a slow chip needs wait states',
      'Design full and partial address decoding with a 3-to-8 decoder and find every address at which a chip answers',
      'Compare memory-mapped and port-mapped I/O and describe how an input or output port is built',
      'Place well-known processors and peripheral chips in the history that leads to today’s microcontrollers',
    ],
    references: [
      { book: 'kleitz', where: 'Chapter 17, Microprocessor Fundamentals (17-1 Introduction to System Components and Buses to 17-7 Survey of Microprocessors and Manufacturers)' },
      { book: 'kleitz', where: 'Chapter 16, section 16-5 Memory Expansion and Address Decoding Applications' },
      { book: 'maini', where: 'Chapter 13, Microprocessors (13.1–13.3 and 13.9–13.14: eight-, 16- and 32-bit processors, embedded processors, peripheral devices)' },
      { book: 'maini', where: 'Chapter 15, Computer Fundamentals (15.1–15.9: the CPU, memory, expanding memory capacity, I/O ports and interfacing)' },
      { book: 'sarkar', where: 'Chapter 3, section 3.14 Memory Interfacing by Fully Decoded Addressing' },
      { book: 'mano', where: 'Chapter 11, Input–Output and Communication (11-1 Computer I/O, 11-3 I/O Interfaces)' },
    ],
    tags: ['microprocessor', 'address bus', 'data bus', 'control bus', 'bus cycle', 'wait state', 'memory map', 'address decoding', '74HC138', 'chip select', 'partial decoding', 'aliasing', 'memory-mapped I/O', 'port-mapped I/O', 'peripheral', '8085', 'Z80', '6800', '8086', 'ARM'],
    blocks: [
      {
        type: 'text',
        md:
          'Think of an old office intercom. The boss presses a room number — every office hears it, but only the office with that number picks up. Then the boss either talks or listens on the one shared speech channel, and a lamp says which. Nobody else speaks while that call lasts.\n\n' +
          'A [[Microprocessor|microprocessor]] talks to its memory and its input/output chips in exactly that way. It puts a number — an **[[Address|address]]** — on a set of wires that reach every chip; a little logic called the **[[Address decoder|address decoder]]** wakes up the one chip that owns that number; and the data travels on a second set of wires that all chips share, in the direction the processor’s **read** or **write** signal says. This lesson takes that arrangement apart: the buses, one transfer on them, the map of who owns which addresses, and the decoder that enforces it.',
      },
      { type: 'text', md: '## Three buses' },
      {
        type: 'text',
        md:
          'A **bus** is a group of wires that carry related signals and connect to many chips at once. A classic 8-bit system has three:\n\n' +
          '* The **address bus** (here 16 lines, A15–A0) carries the address from the CPU to every memory and I/O chip. Only the CPU drives it, so it goes one way.\n' +
          '* The **[[Data bus|data bus]]** (8 lines, D7–D0) carries the byte being transferred. It goes **both ways**: the CPU drives it during a write, a memory or input chip during a read. Every chip connects to it through [[Tri-state buffer|tri-state]] outputs, so only the selected one drives it; two at once would be [[Bus contention|bus contention]].\n' +
          R`* The **[[Control bus|control bus]]** is a bundle of single signals: the read and write strobes ($\overline{RD}$, $\overline{WR}$), the clock, a READY input that lets slow chips ask for time, interrupt requests from the I/O chips, and reset.` +
          '\n\nThe width of the address bus sets how many locations the CPU can name; the width of the data bus sets how many bits move in one transfer.\n\n' +
          R`Memory sizes are counted in powers of two, and in them **K means 1024** ($2^{10}$), not 1000: an 8K chip holds 8192 bytes, the 16 address lines of this system name $2^{16}$ = 65,536 locations, written **64K**, and 1M is $2^{20}$ = 1,048,576. Addresses are written in hexadecimal with an **h** after them, so the 64K space runs from 0000h to FFFFh; the same numbers appear as 0x0000 to 0xFFFF in C programs and on the calculator.`,
      },
      {
        type: 'figure',
        svg: systemFig(),
        caption: 'A small microprocessor system. Every chip listens to the address bus; the decoder turns the top address lines into one chip-select per chip, and only the selected chip uses the shared data bus.',
      },
      {
        type: 'formula',
        tex: R`N = 2^{n}`,
        caption: 'Number of addresses a bus can name',
        where: [
          ['N', 'number of distinct addresses (locations)'],
          ['n', 'number of address lines'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A processor has a 20-line address bus and an 8-bit data bus. How many bytes of memory can it address directly?',
          answer: 1048576,
          tolerance: 0,
          calc: '2^20',
          explain: R`$2^{20}$ = **1,048,576** addresses, one byte each: 1 MB. (This was the 8086’s limit.) The data-bus width does not change the number of addresses.`,
        },
      },
      { type: 'text', md: '## One transfer: the bus cycle' },
      {
        type: 'text',
        md:
          'Each read or write is one **[[Bus cycle|bus cycle]]**, a few clock periods long. Processors name the clock periods of a cycle **T-states**. A typical cycle of three T-states (three clock periods: T1, T2, T3) runs like this:',
      },
      {
        type: 'steps',
        title: 'A read cycle',
        items: [
          { title: 'T1 — address out', md: 'Just after the clock edge the CPU puts the address on the address bus. The decoder sees the top lines settle and, a few nanoseconds later, pulls one chip-select low.' },
          { title: 'T2 — strobe', md: R`The CPU pulls $\overline{RD}$ low: “selected chip, put your byte on the data bus”. The chip turns its output drivers on; for a while the bus holds garbage while the chip looks the byte up.` },
          { title: 'Wait states, if needed', md: 'A slow chip (or the decoder on its behalf) holds READY low. The CPU checks READY near the end of T2 and inserts whole extra clock periods, **[[Wait state|wait states]]**, until READY goes high.' },
          { title: 'T3 — data in', md: R`At the end of T3 the CPU latches the data bus and lets $\overline{RD}$ go high. The chip lets go of the bus, and the next cycle can start.` },
        ],
      },
      {
        type: 'text',
        md:
          R`A **write cycle** looks the same from the address side, but now the CPU drives the data bus itself, from early in T2, and pulls $\overline{WR}$ low. The memory stores the byte when $\overline{WR}$ goes high again, so the data must be steady for a while before that edge. Some processors save pins by sending the low address bits and the data on the same wires at different times (the 8085’s AD7–AD0 lines, with an *address latch enable* signal telling an external latch to grab the address in T1).`,
      },
      {
        type: 'figure',
        svg: timingFig(),
        caption: R`A read cycle and a write cycle. The address is valid through the whole cycle; the strobe marks the transfer; the data is taken on the strobe’s rising edge.`,
      },
      {
        type: 'sim',
        id: 'bus-cycle',
        caption: 'One bus cycle at a time, slowed right down. The demo fetches from ROM, reads the switches, stores the byte in RAM and reads it back, shows it on the LEDs and finally reads an address where nothing answers. At 8 MHz the 350 ns ROM gets a wait state; switch to 4 MHz and it no longer needs one.',
      },
      {
        type: 'formula',
        tex: R`t_{avail} = (3 + w)\,T - t_{over} \qquad w = \left\lceil \frac{t_{acc} - (3T - t_{over})}{T} \right\rceil`,
        caption: 'Time a chip gets in a three-clock cycle (T1, T2, T3), and the wait states it needs (w = 0 if the fraction is negative)',
        where: [
          ['t_{avail}', 'time from the chip select to the moment the CPU latches the data'],
          ['T', 'clock period'],
          ['w', 'number of wait states'],
          ['t_{over}', 'fixed overheads: address delay, decoder delay and the CPU’s setup time'],
          ['t_{acc}', 'access time of the chip'],
        ],
      },
      {
        type: 'example',
        title: 'Does the ROM need a wait state?',
        problem: 'A CPU runs at 8 MHz with three-clock bus cycles (T1, T2, T3). The address is valid 30 ns into T1, the decoder adds 20 ns, and the CPU needs the data 20 ns before it latches at the end of T3. Will a ROM with a 350 ns access time work without wait states? If not, how many does it need?',
        steps: [
          R`Clock period: $T = 1/8\text{ MHz} = 125$ ns, so the three clock periods last 375 ns.`,
          R`Overheads: $t_{over} = 30 + 20 + 20 = 70$ ns. Time left for the ROM: $375 - 70 = 305$ ns.`,
          R`305 ns < 350 ns: too short. Missing time: 45 ns, so one extra clock period (125 ns) is enough: $w = \lceil 45/125 \rceil = 1$.`,
          R`With one wait state the ROM gets $4 \times 125 - 70 = 430$ ns. At 4 MHz ($T$ = 250 ns) it would get $750 - 70 = 680$ ns and need none.`,
        ],
        answer: 'No: it gets 305 ns but needs 350 ns, so it needs 1 wait state (then it gets 430 ns).',
      },
      {
        type: 'keys',
        title: 'Wait states for the 350 ns ROM at 8 MHz',
        calc: [{ expr: '1000/8', label: 'Clock period T in ns' }, { expr: '(350-(3*Ans-70))/Ans', label: 'Wait states needed', round: 'up' }],
        caption: 'The second line is negative when no wait state is needed.',
      },
      {
        type: 'figure',
        svg: waitFig(),
        caption: 'The example as a time budget. The chip gets what is left of the cycle after the address and decoder delays at the front and the setup time at the end; one more clock period turns 45 ns too little into 80 ns to spare.',
      },
      { type: 'text', md: '## The memory map' },
      {
        type: 'text',
        md:
          'A **[[Memory map|memory map]]** lists which chip answers at which addresses. It is the first thing to write down when you design a system, and the first thing a programmer looks up. The addresses are written in hexadecimal because the top digit then says which block of the map you are in.\n\n' +
          'Two places in the map are fixed by the processor itself. After reset it fetches its first instruction from a fixed spot, so non-volatile memory must sit there: the 8085 and Z80 start at 0000h, while the 6800 and 6502 read a *reset vector* — the start address — from two bytes near the very top (FFFEh–FFFFh on the 6800, FFFCh–FFFDh on the 6502). The 8086 starts at FFFF0h, 16 bytes below the top of its 1 MB. ARM Cortex-M chips read a table of vectors at address 0. A designer therefore puts ROM at the bottom or at the top, depending on the CPU, and the RAM and I/O around it.',
      },
      {
        type: 'figure',
        svg: mapFig(),
        caption: 'The memory map of the example system used in the simulations: two 8K RAMs at the bottom, an I/O port at 8000h and an 8K ROM at the top (for a processor that starts from a vector at FFFEh).',
      },
      { type: 'text', md: '## Address decoding with a 3-to-8 decoder' },
      {
        type: 'text',
        md:
          R`The decoder’s job is to turn “address in this range” into “this chip’s $\overline{CS}$ goes low”. The workhorse is the **74HC138**-type 3-to-8 [[Decoder|decoder]]: three select inputs C, B, A, eight active-low outputs $\overline{Y0}$–$\overline{Y7}$, and three enables — G1 must be high, $\overline{G2A}$ and $\overline{G2B}$ must be low — or every output stays high.` +
          '\n\n' +
          R`Connect C B A to A15 A14 A13 and the decoder splits the 64K space into eight 8K blocks: $\overline{Y0}$ for 0000–1FFF, $\overline{Y1}$ for 2000–3FFF, and so on up to $\overline{Y7}$ for E000–FFFF. An 8K chip uses the other 13 lines, A12–A0, to pick a byte inside its block. Every one of the 16 lines then plays a part in choosing a byte: this is **full address decoding**, and each byte has exactly one address.`,
      },
      {
        type: 'figure',
        svg: fieldsFig(),
        caption: 'One address, two readers. The decoder looks only at the top three bits and wakes one chip; the chip looks only at the other thirteen and finds the byte. Here 2C5Ah lands in RAM 1 of the example system.',
      },
      {
        type: 'table',
        caption: R`Function table of a 74HC138-type decoder with C B A on A15 A14 A13 (X = either)`,
        head: ['G1', R`$\overline{G2A}$`, R`$\overline{G2B}$`, 'C B A', 'Output low', 'Block selected'],
        rows: [
          ['0', 'X', 'X', 'X X X', 'none', '—'],
          ['X', '1', 'X', 'X X X', 'none', '—'],
          ['X', 'X', '1', 'X X X', 'none', '—'],
          ['1', '0', '0', '0 0 0', R`$\overline{Y0}$`, '0000–1FFF'],
          ['1', '0', '0', '0 0 1', R`$\overline{Y1}$`, '2000–3FFF'],
          ['1', '0', '0', '…', '…', '…'],
          ['1', '0', '0', '1 1 1', R`$\overline{Y7}$`, 'E000–FFFF'],
        ],
      },
      {
        type: 'text',
        md:
          R`The enables do more than switch the decoder on. Wire C B A to A13 A12 A11 instead, and A15 and A14 to $\overline{G2A}$ and $\overline{G2B}$: the decoder now works only when both are 0, i.e. in 0000–3FFF, and splits that quarter into eight 2K blocks. Decoders can be cascaded the same way to cut a block into smaller and smaller pieces.`,
      },
      {
        type: 'sim',
        id: 'address-decoder-designer',
        caption: 'Wire the decoder yourself. Change which lines drive C B A and the enables, give each chip a size and an output, and probe any address. The memory map hatches every alias.',
      },
      { type: 'text', md: '## Partial decoding and aliases' },
      {
        type: 'text',
        md:
          'Decoding every line costs gates, so small systems often skip some. In **[[Partial address decoding|partial decoding]]** an address line that neither the decoder nor the chip looks at is simply ignored — and a chip that ignores a line answers whether that line is 0 or 1. Each ignored line doubles the number of addresses at which the chip appears. The extra copies are called **aliases** (or *images*, or fold-back).\n\n' +
          'Aliases come from two places: a high line left off the decoder (every chip on that decoder repeats), and a chip smaller than its decoder block (a 4-byte I/O port in an 8K block repeats every 4 bytes). Aliases are harmless as long as the program uses only one copy, but they waste address space that could hold another chip. The cheapest scheme of all, **linear select**, wires single address lines straight to the chip selects — no decoder at all, at the price of huge numbers of aliases and the danger that one address selects two chips.',
      },
      {
        type: 'formula',
        tex: R`\text{copies} = 2^{u}`,
        caption: 'Number of addresses at which each byte of a chip answers',
        where: [['u', 'number of address lines that neither the decoder nor the chip itself uses']],
      },
      {
        type: 'example',
        title: 'Finding the aliases',
        problem: 'A system uses a 3-to-8 decoder with C B A on A14 A13 A12; G1 is tied high, both active-low enables are grounded, and A15 is not connected. A 4K RAM sits on output Y3. At which addresses does it answer, and where else can the byte at 3123h be reached?',
        steps: [
          R`Each output covers a 4K block (A11–A0 go to the chip). Y3 means A14 A13 A12 = 011.`,
          R`With A15 = 0 that is 0011 0000 0000 0000 to 0011 1111 1111 1111: **3000–3FFF**.`,
          R`A15 is ignored ($u = 1$), so the RAM answers again with A15 = 1: **B000–BFFF**. Copies $= 2^1 = 2$.`,
          'The byte at 3123h is also at 3123h + 8000h = **B123h**.',
        ],
        answer: 'The RAM answers at 3000–3FFF and again at B000–BFFF; 3123h and B123h are the same byte.',
      },
      {
        type: 'figure',
        svg: aliasFig(),
        caption: 'The example on the map. The two addresses differ only in the bit that nobody reads, so the whole upper half of the map is a copy of the lower half.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A decoder splits the 64K space into 8K blocks on A15 A14 A13 (fully decoded). A 2K RAM is put on one output. How many times does each of its bytes appear in that 8K block?',
          choices: ['4 times', 'Once', '2 times', '8 times'],
          answer: 0,
          explain: R`The RAM uses A10–A0 and the decoder uses A15–A13, so A12 and A11 are ignored: $u = 2$ and every byte appears $2^2$ = **4** times, at 2K steps.`,
        },
      },
      { type: 'text', md: '## Wider and deeper memory' },
      {
        type: 'text',
        md:
          R`Decoding is half of building a memory from chips; the other half is width. Chips **side by side** share the address and select lines and each supply a slice of the word — a 16-bit processor uses pairs of 8-bit chips, one for the even and one for the odd bytes. Rows of chips **stacked** in depth each get their own decoder output. [Memory basics](#lesson-memory-basics) works through both, with the formula for the number of chips.`,
      },
      { type: 'text', md: '## Talking to I/O: memory-mapped or port-mapped' },
      {
        type: 'text',
        md:
          'An I/O device needs a few addresses too — one for each of its registers. There are two ways to give them:',
      },
      {
        type: 'compare',
        items: [
          {
            title: '[[Memory-mapped I/O]]',
            md: 'Ports are given addresses **in the memory map** and are read and written with the ordinary load and store instructions. Every addressing mode works on them. The price: they take a slice of the address space, and the decoder must keep memory away from those addresses. The 6800, 6502, every ARM and the EO-8 teaching CPU work this way.',
          },
          {
            title: 'Port-mapped ([[Isolated I/O|isolated]]) I/O',
            md: R`A **separate, small I/O address space** reached only with special IN and OUT instructions; a control signal (IO/$\overline{M}$ on the 8085) tells the decoders which space a cycle is for. Memory keeps its whole range. The 8080, 8085 and Z80 have 256 port addresses (the 8-bit port number is sent on the address bus), x86 processors 65,536.`,
          },
        ],
      },
      {
        type: 'text',
        md:
          R`The simplest ports are just two chips. An **input port** is an octal tri-state buffer between the outside world and the data bus; it drives the bus only while its select and $\overline{RD}$ are both low. An **output port** is an octal D latch on the data bus; the rising edge at the end of a write clocks the byte in, and the latch holds it — lighting LEDs, say — until the next write.`,
      },
      {
        type: 'figure',
        svg: portFig(),
        caption: R`An input port and an output port. An OR gate with two active-low inputs gives a low output only when both are low — an AND of the active-low signals.`,
      },
      { type: 'text', md: '## Peripheral chips' },
      {
        type: 'text',
        md:
          'For anything more than a latch, the classic families offered programmable **[[Peripheral|peripheral]]** chips. Each sits on the buses like a tiny memory: a few registers at consecutive addresses, chosen by the low address lines. The program writes a *control word* to configure the chip and then reads and writes its data registers. Today these blocks live inside every microcontroller, but their names and ideas survive.',
      },
      {
        type: 'table',
        caption: 'Classic peripheral chips (Intel family names, Motorola equivalents in parentheses)',
        head: ['Function', 'Typical chips', 'What it does'],
        rows: [
          ['Parallel I/O', '8255 PPI (6821 PIA)', 'two or three 8-bit ports whose pins are set as inputs or outputs by writing to control registers; handshaking modes for printers and the like'],
          ['Timer / counter', '8253 / 8254', 'three 16-bit down-counters: delays, baud-rate clocks, square waves, counting events'],
          ['Interrupt controller', '8259', 'collects up to eight interrupt requests, ranks their priority and gives the CPU the matching vector'],
          ['Serial port', '8251 USART (6850 ACIA), 16550 UART', 'turns bytes into a serial bit stream and back (see the [interfacing lesson](#lesson-mcu-interfacing))'],
          ['DMA controller', '8237', 'moves blocks of data between I/O and memory without the CPU'],
          ['Keyboard / display', '8279', 'scans a key matrix and refreshes a multiplexed display by itself'],
        ],
      },
      { type: 'text', md: '## A short family history' },
      {
        type: 'table',
        caption: 'Some milestones (year of introduction; data / address bus widths)',
        head: ['Year', 'Processor', 'Bits (data / address)', 'Why it matters'],
        rows: [
          ['1971', 'Intel 4004', '4 / 12', 'the first single-chip microprocessor, made for a calculator'],
          ['1974', 'Intel 8080', '8 / 16', 'the processor of the first personal computer kits'],
          ['1974', 'Motorola 6800', '8 / 16', 'memory-mapped I/O only; ancestor of many microcontrollers'],
          ['1975', 'MOS 6502', '8 / 16', 'cheap and fast; home computers and game consoles'],
          ['1976', 'Zilog Z80', '8 / 16', 'runs 8080 programs, more registers, built-in DRAM refresh'],
          ['1976', 'Intel 8085', '8 / 16', '8080 on a single 5 V supply, multiplexed address/data bus'],
          ['1978', 'Intel 8086', '16 / 20', '1 MB address space; the start of the x86 line in today’s PCs'],
          ['1979', 'Motorola 68000', '16 / 24', '32-bit registers; early workstations and home computers'],
          ['1985', 'Intel 80386', '32 / 32', '32-bit x86 with memory protection'],
          ['1985', 'Acorn ARM1', '32 / 26', 'a small RISC design; ARM cores now run most phones and microcontrollers'],
        ],
      },
      {
        type: 'text',
        md:
          'The [EO-8 processor](#lesson-simple-processor) of this course is a deliberately tiny member of the same family: 8-bit data, but only 8 address lines, so its whole map is 256 bytes. It is a [[Von Neumann architecture|von Neumann]] machine with memory-mapped I/O: reading address F0h reads the switches, writing F1h lights the LEDs, and the interrupt vector lives at FFh. The program below reads the switches and copies them to the LEDs over and over — every pass through the loop is one read cycle on F0h and one write cycle on F1h.',
      },
      {
        type: 'sim',
        id: 'cpu-sim',
        params: { program: 'switches', panels: ['code', 'registers', 'io'], mode: 'instruction' },
        caption: 'The EO-8 copying its switches to its LEDs through memory-mapped I/O. Change the switches while it runs.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'From microprocessor to microcontroller',
        md: 'Everything on this page — buses, decoder, ROM, RAM, ports, timers — fits on one chip in a [[Microcontroller|microcontroller]]. The buses are still there, just inside. The [next lesson](#lesson-microcontrollers) opens one up.',
      },
      {
        type: 'keypoints',
        items: [
          'The address bus (CPU → chips) names a location, the data bus (both ways) carries the byte, the control bus says read or write and when. n address lines name $2^n$ locations.',
          R`A bus cycle has T-states: address out in T1, strobe ($\overline{RD}$ or $\overline{WR}$) in T2, data taken at the end of T3. A slow chip holds READY low to add wait states.`,
          'The memory map lists which chip owns which addresses; the CPU’s reset address fixes where ROM must go.',
          R`A 74HC138-type decoder on three high address lines splits the space into eight blocks and drives one $\overline{CS}$ per block; its enables can restrict it to part of the space.`,
          R`In full decoding every address line is used and each byte has one address. Every ignored line doubles the copies: $2^u$ aliases.`,
          'Memory-mapped I/O uses ordinary memory addresses and instructions; port-mapped I/O has its own small address space and IN/OUT instructions.',
          'An input port is a tri-state buffer, an output port a latch; peripheral chips (PPI, timer, interrupt controller, UART, DMA) are programmable register sets on the same buses.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which bus is driven only by the CPU in a simple microprocessor system?',
        choices: ['The address bus', 'The data bus', 'Both the address and the data bus', 'Neither — every chip can drive both'],
        answer: 0,
        explain: 'The CPU alone decides which location it wants, so it alone drives the address bus. The data bus is driven by the CPU in a write and by the selected chip in a read.',
      },
      {
        type: 'numeric',
        q: 'How many address lines does a processor need to address 256K bytes directly?',
        answer: 18,
        tolerance: 0,
        calc: { expr: 'log(256*1024)/log(2)', round: 'nearest' },
        explain: R`256K = $2^8 \times 2^{10} = 2^{18}$, so **18** lines.`,
      },
      {
        type: 'order',
        q: 'Put the events of a read bus cycle in order.',
        items: ['The CPU puts the address on the address bus', 'The decoder pulls one chip select low', 'The CPU pulls the read strobe low', 'The chip drives its byte onto the data bus', 'The CPU latches the data and releases the read strobe'],
        explain: 'Address first (T1), then the select follows from the decoder; the strobe in T2 tells the selected chip to drive the bus; the CPU takes the data at the end of T3.',
      },
      {
        type: 'numeric',
        q: 'A CPU runs at 10 MHz with three-clock bus cycles (T1, T2, T3), and the fixed overheads (address delay, decoder delay and the CPU’s setup time) add up to 50 ns. How many wait states does a memory with a 300 ns access time need?',
        answer: 1,
        tolerance: 0,
        calc: [{ expr: '1000/10', label: 'Clock period T in ns' }, { expr: '(300-(3*Ans-50))/Ans', label: 'Wait states', round: 'up' }],
        explain: R`$T$ = 100 ns, so the chip gets $300 - 50 = 250$ ns without waiting. It needs 50 ns more: one wait state (100 ns) gives 350 ns. **1** wait state.`,
      },
      {
        type: 'text',
        q: R`A 74HC138-type decoder has C B A on A15 A14 A13 and is always enabled. A ROM sits on output $\overline{Y6}$. Give its address range in hexadecimal, like 0000-1FFF.`,
        answer: EL.memKit.rangeAnswers(0xc000, 0xdfff, 4),
        placeholder: 'e.g. 2000-3FFF',
        explain: 'Y6 means A15 A14 A13 = 110, the seventh 8K block: **C000–DFFF**.',
      },
      {
        type: 'numeric',
        q: 'In a 64K system the decoder looks only at A15 and A14 (a 2-to-4 decoder; A13 goes nowhere). A 1K × 8 I/O chip is wired to one of its outputs. At how many different addresses does each of the chip’s bytes answer?',
        answer: 16,
        tolerance: 0,
        calc: '2^(16-2-10)',
        explain: R`The chip uses A9–A0 (10 lines) and the decoder 2 lines, so $u = 16 - 2 - 10 = 4$ lines are ignored and each byte answers at $2^4$ = **16** addresses — the 1K chip repeats through its whole 16K block.`,
      },
      {
        type: 'tf',
        q: 'With partial address decoding, writing to an alias address of a RAM changes the same byte as writing to its first address.',
        answer: true,
        explain: 'An alias is not extra memory: the chip ignores the lines that differ, so both addresses reach the same cell.',
      },
      {
        type: 'mcq',
        q: 'What is the main advantage of port-mapped (isolated) I/O over memory-mapped I/O?',
        choices: ['The whole memory address space stays free for memory', 'Any instruction can be used on a port', 'No address decoding is needed for the ports', 'Ports respond faster to interrupts'],
        answer: 0,
        explain: 'The ports live in their own small address space, selected by a separate control signal and reached with IN and OUT, so they take nothing from the memory map. Memory-mapped I/O has the advantage of using every ordinary instruction.',
      },
      {
        type: 'match',
        q: 'Match each peripheral chip with its job.',
        pairs: [
          ['8255 PPI', 'programmable parallel input/output ports'],
          ['8254', 'programmable timers and counters'],
          ['8259', 'priority interrupt controller'],
          ['8251 USART', 'serial communication'],
          ['8237', 'direct memory access'],
        ],
        explain: 'These are the classic Intel support chips; microcontrollers now carry all of these functions on the same chip as the CPU.',
      },
      { type: 'gen', exercise: 'mpsys-chip-range' },
    ],
  });
})();
