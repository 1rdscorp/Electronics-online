/* Digital → Microcontrollers — lesson: Microprocessor systems: buses, memory maps and address decoding */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.memKit.svg;
  const DIG = 'var(--c-digital)';
  const ANA = 'var(--c-analog)';
  const MUT = 'var(--c-muted)';
  const GOOD = 'var(--c-good)';
  const WARN = 'var(--c-warn)';

  /* CPU, address decoder, ROM, RAM and I/O on three buses. */
  function systemFig() {
    const W = 700, H = 282;
    let s = S.open(W, H, 'Block diagram of a microprocessor system: the CPU drives a 16-line address bus to every chip, shares an 8-line bidirectional data bus with them, and sends read, write and timing signals on the control bus; an address decoder turns the top address lines into one chip-select signal per chip');
    s += S.rect(14, 54, 110, 150, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.8, rx: 8 });
    s += S.text(69, 118, 'CPU', { anchor: 'middle', size: 16, weight: 700 });
    s += S.text(69, 138, 'micro-', { anchor: 'middle', size: 11, color: MUT });
    s += S.text(69, 152, 'processor', { anchor: 'middle', size: 11, color: MUT });
    // buses
    const xe = 686;
    s += S.bus([[124, 74], [xe, 74]], 16, { at: 0.04 });
    s += S.arrow(xe - 16, 74, xe + 2, 74, { color: DIG, width: 3.2, head: 9 });
    s += S.text(176, 64, 'address bus A15–A0', { size: 11.5, weight: 700, color: DIG });
    s += S.text(176, 90, 'CPU → every chip', { size: 10, color: MUT });
    s += S.bus([[124, 114], [xe, 114]], 8, { at: 0.04, color: ANA });
    s += S.arrow(140, 114, 125, 114, { color: ANA, width: 3.2, head: 9 });
    s += S.arrow(xe - 16, 114, xe + 2, 114, { color: ANA, width: 3.2, head: 9 });
    s += S.text(176, 104, 'data bus D7–D0', { size: 11.5, weight: 700, color: ANA });
    s += S.text(176, 130, 'both ways', { size: 10, color: MUT });
    [150, 160, 170].forEach((y) => (s += S.line(124, y, xe, y, { color: 'var(--c-ink)', width: 1.4 })));
    s += S.text(176, 188, 'control bus', { size: 11.5, weight: 700 });
    s += S.text(176, 202, 'RD, WR, clock, READY,', { size: 10, color: MUT });
    s += S.text(176, 215, 'interrupts, reset', { size: 10, color: MUT });
    // chips
    const chips = [['address', 'decoder', 300, 96, MUT], ['ROM', 'program', 408, 80, GOOD], ['RAM', 'data', 500, 80, DIG], ['I/O ports', 'switches, LEDs…', 592, 94, ANA]];
    chips.forEach(([a, b, x, w, col], i) => {
      s += S.rect(x, 196, w, 46, { fill: 'var(--c-panel)', color: col, width: 1.8 });
      s += S.text(x + w / 2, 215, a, { anchor: 'middle', size: 12.5, weight: 700, color: i ? col : 'var(--c-ink)' });
      s += S.text(x + w / 2, 232, b, { anchor: 'middle', size: 10.5, color: MUT });
      const xa = x + 14, xd = x + w * 0.45, xc = x + w - 14;
      s += S.line(xa, 196, xa, 74, { color: DIG, width: 2 }) + S.dot(xa, 74, { color: DIG });
      if (i) s += S.line(xd, 196, xd, 114, { color: ANA, width: 2 }) + S.dot(xd, 114, { color: ANA });
      s += S.line(xc, 196, xc, 160, { color: 'var(--c-ink)', width: 1.4 }) + S.dot(xc, 160, { r: 2.6 });
    });
    // chip selects from the decoder
    const dash = { color: MUT, width: 1.4, dash: '4 3' };
    s += S.poly([[396, 230], [402, 230], [402, 262], [654, 262], [654, 242]], dash);
    s += S.poly([[448, 262], [448, 242]], dash) + S.poly([[548, 262], [548, 242]], dash);
    s += S.text(472, 276, 'chip-select lines (one per chip)', { size: 10.5, color: MUT });
    return s + S.close();
  }

  /* A read cycle and a write cycle as timing diagrams. */
  function timingFig() {
    const W = 600, H = 236;
    let s = S.open(W, H, 'Timing diagrams of a read cycle and a write cycle, each three clock states long. In both the address appears early in T1. In the read cycle the read strobe goes low in T2 and the memory drives the data bus until the strobe rises at the end of T3, when the CPU latches the data. In the write cycle the CPU drives the data bus and pulls the write strobe low; the memory stores the data when the strobe rises.');
    const rows = [['CLK', 40], ['address', 82], ['RD', 120], ['WR', 156], ['data', 198]];
    rows.forEach(([n, y]) => {
      if (n === 'RD' || n === 'WR') s += S.textBar(12, y + 4, n, { size: 12, weight: 700, mono: true });
      else s += S.text(12, y + 4, n, { size: 12, weight: 700, mono: n === 'CLK', color: n === 'data' ? ANA : n === 'address' ? DIG : 'var(--c-ink)' });
    });
    const cyc = (x0, write) => {
      const T = 78;
      const X = (t) => x0 + t * T;
      let o = '';
      // T-state labels and clock
      ['T1', 'T2', 'T3'].forEach((n, i) => (o += S.text(X(i + 0.5), 18, n, { anchor: 'middle', size: 11.5, weight: 700, mono: true })));
      const ck = [];
      for (let i = 0; i < 3; i++) ck.push([X(i), 50], [X(i), 30], [X(i + 0.5), 30], [X(i + 0.5), 50], [X(i + 1), 50]);
      o += S.poly(ck, { color: 'var(--c-accent)', width: 1.6 });
      // address
      const yA = 82, h = 10;
      o += S.poly([[X(0), yA - h], [X(0.15), yA - h], [X(0.22), yA + h], [X(0), yA + h]], { color: MUT, width: 1.2 });
      o += S.polygon([[X(0.15), yA], [X(0.22), yA - h], [X(2.95), yA - h], [X(3.02), yA], [X(2.95), yA + h], [X(0.22), yA + h]], { fill: 'none', color: DIG, width: 1.8 });
      o += S.text(X(1.5), yA + 4, 'address valid', { anchor: 'middle', size: 10.5, weight: 600, color: DIG });
      // strobes
      const strobe = (y, active) => (active ? S.poly([[X(0), y - 10], [X(1.15), y - 10], [X(1.15), y + 10], [X(3), y + 10], [X(3), y - 10], [X(3.1), y - 10]], { width: 1.8 }) : S.line(X(0), y - 10, X(3.1), y - 10, { width: 1.8, color: MUT }));
      o += strobe(120, !write);
      o += strobe(156, write);
      // data
      const yD = 198;
      if (!write) {
        o += S.line(X(0), yD, X(1.3), yD, { color: MUT, width: 1.4, dash: '4 3' });
        o += S.polygon([[X(1.3), yD], [X(1.37), yD - h], [X(2.2), yD - h], [X(2.27), yD], [X(2.2), yD + h], [X(1.37), yD + h]], { fill: 'none', color: WARN, width: 1.4 });
        o += S.text(X(1.78), yD + 4, 'settling', { anchor: 'middle', size: 9.5, color: WARN });
        o += S.polygon([[X(2.2), yD], [X(2.27), yD - h], [X(3.02), yD - h], [X(3.09), yD], [X(3.02), yD + h], [X(2.27), yD + h]], { fill: 'none', color: ANA, width: 1.8 });
        o += S.text(X(2.66), yD + 4, 'valid', { anchor: 'middle', size: 10.5, weight: 600, color: ANA });
        o += S.line(X(3), 26, X(3), 214, { color: GOOD, width: 1.4, dash: '3 3' });
        o += S.text(X(3) - 4, 228, 'CPU latches data', { anchor: 'end', size: 10.5, weight: 700, color: GOOD });
      } else {
        o += S.line(X(0), yD, X(0.95), yD, { color: MUT, width: 1.4, dash: '4 3' });
        o += S.polygon([[X(0.95), yD], [X(1.02), yD - h], [X(3.02), yD - h], [X(3.09), yD], [X(3.02), yD + h], [X(1.02), yD + h]], { fill: 'none', color: ANA, width: 1.8 });
        o += S.text(X(2), yD + 4, 'data from the CPU', { anchor: 'middle', size: 10.5, weight: 600, color: ANA });
        o += S.line(X(3), 26, X(3), 214, { color: GOOD, width: 1.4, dash: '3 3' });
        o += S.text(X(3) - 4, 228, 'memory stores data', { anchor: 'end', size: 10.5, weight: 700, color: GOOD });
      }
      o += S.text(x0, 228, write ? 'write cycle' : 'read cycle', { size: 11.5, weight: 700 });
      return o;
    };
    s += cyc(70, false);
    s += cyc(330, true);
    return s + S.close();
  }

  /* The memory map of the example system (same as the sims' first design). */
  function mapFig() {
    const W = 520, H = 300;
    let s = S.open(W, H, 'Memory map of the example system drawn as a bar from 0000 at the bottom to FFFF at the top: RAM 0 at 0000 to 1FFF, RAM 1 at 2000 to 3FFF, free space from 4000 to 7FFF, the I/O port at 8000 to 8003 with copies up to 9FFF, free space from A000 to DFFF and the ROM at E000 to FFFF');
    const x0 = 120, w = 120, top = 16, bot = 284;
    const Y = (a) => bot - (a / 65536) * (bot - top);
    const region = (a, b, name, col, hatch) => {
      let o = S.rect(x0, Y(b), w, Y(a) - Y(b), { fill: col ? 'color-mix(in srgb, ' + col + ' 22%, transparent)' : 'var(--c-panel)', color: col || 'var(--c-line)', width: 1.4, rx: 0, dash: hatch ? '5 3' : null });
      if (name) o += S.text(x0 + w / 2, (Y(a) + Y(b)) / 2 + 4, name, { anchor: 'middle', size: 12, weight: 700, color: col || MUT });
      return o;
    };
    s += region(0x0000, 0x2000, 'RAM 0', DIG);
    s += region(0x2000, 0x4000, 'RAM 1', 'var(--c-field)');
    s += region(0x4000, 0x8000, 'free', null);
    s += region(0x8000, 0xa000, 'I/O port', ANA, true);
    s += region(0xa000, 0xe000, 'free', null);
    s += region(0xe000, 0x10000, 'ROM', GOOD);
    [0x0000, 0x2000, 0x4000, 0x8000, 0xa000, 0xe000].forEach((a) => (s += S.text(x0 - 10, Y(a) + 4, a.toString(16).toUpperCase().padStart(4, '0'), { anchor: 'end', size: 11, mono: true, color: MUT })));
    s += S.text(x0 - 10, Y(0xffff) + 10, 'FFFF', { anchor: 'end', size: 11, mono: true, color: MUT });
    const note = (a, txt, col) => S.line(x0 + w + 6, Y(a), x0 + w + 24, Y(a), { color: col || MUT, width: 1.2 }) + S.text(x0 + w + 28, Y(a) + 4, txt, { size: 11, color: col || MUT });
    s += note(0xf800, 'program, constants, startup code', GOOD);
    s += note(0x9000, 'real port at 8000–8003; the rest', ANA);
    s += S.text(x0 + w + 28, Y(0x9000) + 18, 'of the block repeats it', { size: 11, color: ANA });
    s += note(0x3000, 'variables, stack', DIG);
    s += S.text(x0 - 10, 10, 'address', { anchor: 'end', size: 10.5, weight: 700, color: MUT });
    return s + S.close();
  }

  /* An input port (tri-state buffer) and an output port (latch). */
  function portFig() {
    const W = 650, H = 232;
    let s = S.open(W, H, 'Left: an input port. Eight switches connect to the data bus through an octal tri-state buffer whose active-low enable comes from an OR gate combining the port select and the read strobe. Right: an output port. The data bus feeds an octal D latch whose clock comes from an OR gate combining the port select and the write strobe; the latch outputs drive eight LEDs.');
    // left: input port
    s += S.text(12, 18, 'input port', { size: 12.5, weight: 700 });
    s += S.rect(30, 40, 70, 90, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.4 });
    s += S.text(65, 80, '8', { anchor: 'middle', size: 12, weight: 700 });
    s += S.text(65, 96, 'switches', { anchor: 'middle', size: 10.5, color: MUT });
    s += S.bus([[100, 85], [150, 85]], 8, { at: 0.5, color: MUT });
    s += S.polygon([[150, 55], [150, 115], [204, 85]], { fill: 'var(--c-panel)', color: DIG, width: 1.8 });
    s += S.text(166, 89, '×8', { size: 10.5, weight: 700, color: DIG });
    s += S.bus([[204, 85], [292, 85]], 8, { at: 0.45, color: ANA });
    s += S.text(292, 104, 'to the data bus', { anchor: 'end', size: 10.5, color: ANA });
    s += S.line(177, 101, 177, 150, { width: 1.6 }) + S.circle(177, 105, 4, { width: 1.4 });
    s += S.textBar(186, 136, 'OE', { size: 10.5, mono: true, color: MUT });
    s += S.rect(150, 150, 54, 40, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.6, rx: 3 });
    s += S.text(177, 175, '≥1', { anchor: 'middle', size: 12, weight: 700 });
    s += S.line(110, 162, 150, 162, { width: 1.6 }) + S.line(110, 180, 150, 180, { width: 1.6 });
    s += S.textBar(106, 166, 'CS_IN', { anchor: 'end', size: 10.5, mono: true });
    s += S.textBar(106, 184, 'RD', { anchor: 'end', size: 10.5, mono: true });
    s += S.text(30, 214, 'buffer drives the bus only while', { size: 10.5, color: MUT });
    s += S.text(30, 228, 'this port is read: select AND read both low', { size: 10.5, color: MUT });
    // right: output port
    const ox = 330, lx = ox + 96;
    s += S.text(ox, 18, 'output port', { size: 12.5, weight: 700 });
    s += S.bus([[ox, 85], [lx, 85]], 8, { at: 0.55, color: ANA });
    s += S.text(ox, 104, 'from the data bus', { size: 10.5, color: ANA });
    s += S.rect(lx, 44, 84, 84, { fill: 'var(--c-panel)', color: DIG, width: 1.8 });
    s += S.text(lx + 42, 78, 'octal', { anchor: 'middle', size: 11, weight: 700, color: DIG });
    s += S.text(lx + 42, 94, 'D latch', { anchor: 'middle', size: 11, weight: 700, color: DIG });
    s += S.polygon([[lx + 34, 128], [lx + 42, 118], [lx + 50, 128]], { fill: 'none', color: 'var(--c-ink)', width: 1.3 });
    s += S.bus([[lx + 84, 85], [lx + 140, 85]], 8, { at: 0.5, color: MUT });
    for (let i = 0; i < 4; i++) {
      s += S.circle(lx + 152 + i * 16, 85, 6, { fill: i % 2 ? 'var(--c-panel)' : 'var(--c-bad)', color: 'var(--c-bad)', width: 1.4 });
    }
    s += S.text(lx + 176, 106, 'LEDs', { anchor: 'middle', size: 10.5, color: MUT });
    s += S.line(lx + 42, 128, lx + 42, 150, { width: 1.6 });
    s += S.text(lx + 50, 142, 'clock', { size: 10.5, color: MUT });
    s += S.rect(lx + 15, 150, 54, 40, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.6, rx: 3 });
    s += S.text(lx + 42, 175, '≥1', { anchor: 'middle', size: 12, weight: 700 });
    s += S.line(lx - 26, 162, lx + 15, 162, { width: 1.6 }) + S.line(lx - 26, 180, lx + 15, 180, { width: 1.6 });
    s += S.textBar(lx - 30, 166, 'CS_OUT', { anchor: 'end', size: 10.5, mono: true });
    s += S.textBar(lx - 30, 184, 'WR', { anchor: 'end', size: 10.5, mono: true });
    s += S.text(ox, 214, 'the rising edge at the end of the write', { size: 10.5, color: MUT });
    s += S.text(ox, 228, 'clocks the byte in; the LEDs keep it', { size: 10.5, color: MUT });
    return s + S.close();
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
