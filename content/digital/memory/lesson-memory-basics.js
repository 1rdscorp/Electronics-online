/* Digital → Memory — lesson: Memory basics: ROM and RAM */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.memKit.svg;
  const DIG = 'var(--c-digital)';
  const ACC = 'var(--c-accent)';
  const MUT = 'var(--c-muted)';

  const subs = (base, sb) => base + '<tspan dy="3" style="font-size:8.5px">' + sb + '</tspan><tspan dy="-3"> </tspan>';

  /* The memory chip as a block: address in, data in and out, three active-low control inputs. */
  function chipFig(nar) {
    const g = nar ? { W: 344, bx: 116, bw: 122, ax: 12, dx: 332, cx: 64 } : { W: 440, bx: 164, bw: 140, ax: 30, dx: 426, cx: 92 };
    const W = g.W, H = 214, bc = g.bx + g.bw / 2, br = g.bx + g.bw;
    let s = S.open(W, H, 'Symbol of a RAM chip with 2 to the k words of n bits: a k-line address bus enters on the left, an n-line bidirectional data bus leaves on the right, and three active-low control inputs chip select, write enable and output enable enter on the left');
    s += S.rect(g.bx, 22, g.bw, 176, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.8, rx: 8 });
    s += S.text(bc, 62, 'RAM', { anchor: 'middle', size: 16, weight: 700 });
    s += S.text(bc, 84, nar ? '2ᵏ × n bits' : '2ᵏ words × n bits', { anchor: 'middle', size: 11.5, color: MUT });
    // address bus
    s += S.bus([[g.ax, 46], [g.bx, 46]], 'k', { at: 0.62 });
    s += S.text(g.ax, 34, 'address', { size: 11.5, weight: 700, color: DIG });
    s += S.text(g.ax, 66, subs('A', 'k−1') + '… ' + subs('A', '0'), { size: 11, mono: true, color: MUT });
    // data bus (both ways)
    s += S.bus([[br, 46], [g.dx, 46]], 'n', { at: 0.5 });
    s += S.arrow(br + 12, 46, br + 1, 46, { color: DIG, width: 3.2, head: 10 });
    s += S.arrow(g.dx - 12, 46, g.dx + 1, 46, { color: DIG, width: 3.2, head: 10 });
    s += S.text(g.dx, 34, 'data', { anchor: 'end', size: 11.5, weight: 700, color: DIG });
    s += S.text(g.dx, 66, subs('D', 'n−1') + '… ' + subs('D', '0'), { anchor: 'end', size: 11, mono: true, color: MUT });
    // control inputs
    [['CS', 'chip select', 122], ['WE', 'write enable', 150], ['OE', 'output enable', 178]].forEach(([n, d, y]) => {
      s += S.line(g.cx, y, g.bx - 8, y, { width: 1.8 });
      s += S.circle(g.bx - 4, y, 4, { fill: 'var(--c-panel)', width: 1.6 });
      s += S.textBar(g.cx - 6, y + 4, n, { anchor: 'end', size: 12.5, weight: 700, mono: true });
      s += S.text(g.bx + 10, y + 4, d, { size: 10.5, color: MUT });
    });
    s += S.text(g.ax, 206, 'bubble = active low', { size: 10, color: MUT });
    return s + S.close();
  }

  /* Several chips on one data bus; only the enabled one drives it, the others are in Z. */
  function busFig(nar) {
    const W = nar ? 340 : 520, H = 214;
    let s = S.open(W, H, 'A processor and memory chips share one data bus. Each chip connects to the bus through a tri-state buffer; the enabled chip drives the bus while the others are in high impedance and are effectively disconnected');
    const px1 = nar ? 74 : 112;
    s += S.rect(12, 28, px1 - 12, 80, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.6 });
    s += S.text((12 + px1) / 2, 72, nar ? 'CPU' : 'processor', { anchor: 'middle', size: 12.5, weight: 700 });
    s += S.line(px1, 56, W - 12, 56, { color: DIG, width: 3.4 });
    s += S.arrow(px1 + 12, 56, px1 + 1, 56, { color: DIG, width: 3.4, head: 10 });
    s += S.text(W - 12, 44, 'data bus', { anchor: 'end', size: 11.5, weight: 700, color: DIG });
    const chips = nar ? [[150, 1], [270, 0]] : [[200, 1], [320, 0], [440, 0]];
    chips.forEach(([cx, on], i) => {
      const w = nar ? 92 : 100;
      s += S.rect(cx - w / 2, 150, w, 46, { fill: 'var(--c-panel)', color: on ? ACC : 'var(--c-ink)', width: on ? 2.2 : 1.5 });
      s += S.text(cx, 168, 'memory ' + i, { anchor: 'middle', size: 11.5, weight: 700 });
      s += S.textBar(cx - 8, 186, 'OE', { anchor: 'end', size: 10.5, mono: true, color: on ? ACC : MUT });
      s += S.text(cx - 6, 186, '= ' + (on ? '0' : '1'), { size: 10.5, mono: true, color: on ? ACC : MUT });
      // tri-state buffer pointing up
      const col = on ? ACC : MUT;
      s += S.line(cx, 150, cx, 130, { color: col, width: 2 });
      s += S.polygon([[cx - 14, 130], [cx + 14, 130], [cx, 102]], { fill: 'var(--c-panel)', color: col, width: 1.8 });
      s += S.line(cx + 7, 116, cx + 24, 116, { color: col, width: 1.6 });
      s += S.text(cx + 27, 120, 'en', { size: 10, color: col });
      s += S.line(cx, 102, cx, 56, { color: on ? ACC : MUT, width: on ? 2.6 : 1.6, dash: on ? null : '4 3' });
      s += S.dot(cx, 56, { color: on ? ACC : MUT, r: 3.6 });
      s += S.text(cx - 6, 84, on ? 'drives' : 'Z', { anchor: 'end', size: 11, weight: 700, color: on ? ACC : MUT });
    });
    return s + S.close();
  }

  /* 2K × 16 from eight 512 × 8 chips: width expansion inside a row, depth expansion with a decoder. */
  function expFig(nar) {
    const W = nar ? 340 : 540, H = 316;
    const g = nar
      ? { dx0: 30, dx1: 80, rx0: 100, rx1: 274, cw: 74, ab: 294, db: 324, fs: 9.5, in0: 4 }
      : { dx0: 62, dx1: 132, rx0: 170, rx1: 406, cw: 100, ab: 442, db: 504, fs: 11, in0: 14 };
    let s = S.open(W, H, 'A 2K by 16 memory built from eight 512 by 8 chips in four rows of two. Address bits A10 and A9 drive a 2-to-4 decoder whose four outputs select one row each; A8 to A0 go to every chip; the left chip of each row supplies data bits D15 to D8 and the right chip D7 to D0');
    // decoder
    s += S.rect(g.dx0, 28, g.dx1 - g.dx0, 266, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.7 });
    s += S.text((g.dx0 + g.dx1) / 2, 158, '2-to-4', { anchor: 'middle', size: g.fs + 0.5, weight: 700 });
    s += S.text((g.dx0 + g.dx1) / 2, 174, nar ? 'dec.' : 'decoder', { anchor: 'middle', size: g.fs + 0.5, weight: 700 });
    [['A10', 120], ['A9', 214]].forEach(([n, y]) => {
      s += S.line(g.in0, y, g.dx0, y, { width: 1.8, color: ACC });
      s += S.text(g.in0, y - 6, n, { size: g.fs + 0.5, weight: 700, mono: true, color: ACC });
    });
    const rows = [0, 1, 2, 3].map((i) => 30 + i * 68);
    const ranges = ['000–1FF', '200–3FF', '400–5FF', '600–7FF'];
    // address and data buses
    s += S.line(g.ab, 16, g.ab, rows[3] + 26, { color: DIG, width: 3 });
    s += S.text(g.ab, 11, nar ? 'A8–0' : 'A8–A0', { anchor: 'middle', size: g.fs, weight: 700, mono: true, color: DIG });
    s += S.line(g.db, 16, g.db, rows[3] + 40, { color: DIG, width: 3 });
    s += S.text(g.db, 11, nar ? 'D15–0' : 'D15–D0', { anchor: 'middle', size: g.fs, weight: 700, mono: true, color: DIG });
    rows.forEach((y, i) => {
      const cy = y + 26;
      // decoder output (active low) to the row's chip-select
      s += S.text(g.dx1 - 4, cy + 4, 'Y' + i, { anchor: 'end', size: g.fs, mono: true, color: MUT });
      s += S.circle(g.dx1 + 4, cy, 3.6, { fill: 'var(--c-panel)', width: 1.5 });
      s += S.line(g.dx1 + 8, cy, g.rx0, cy, { width: 1.8, color: ACC });
      s += S.rect(g.rx0, y, g.rx1 - g.rx0, 60, { fill: 'none', color: 'var(--c-line)', dash: '4 3', rx: 6 });
      s += S.textBar(g.rx0 + 4, cy - 2, 'CS', { size: g.fs - 1, mono: true, weight: 700, color: ACC });
      const c0 = g.rx0 + (nar ? 24 : 30);
      [0, 1].forEach((k) => {
        const x = c0 + k * (g.cw + (nar ? 2 : 6));
        s += S.rect(x, y + 6, g.cw, 34, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.4, rx: 4 });
        s += S.text(x + g.cw / 2, y + 20, '512 × 8', { anchor: 'middle', size: g.fs, weight: 700 });
        s += S.text(x + g.cw / 2, y + 34, k ? 'D7–D0' : 'D15–D8', { anchor: 'middle', size: g.fs - 1, mono: true, color: MUT });
      });
      s += S.text((g.rx0 + g.rx1) / 2 + (nar ? 10 : 12), y + 54, (nar ? '' : 'addresses ') + ranges[i], { anchor: 'middle', size: g.fs - 0.5, mono: true, color: MUT });
      // address in, data out
      s += S.arrow(g.ab, cy - 8, g.rx1 + 1, cy - 8, { color: DIG, width: 1.8, head: 7 });
      s += S.line(g.rx1, cy + 10, g.db, cy + 10, { color: DIG, width: 1.8 });
      s += S.dot(g.db, cy + 10, { color: DIG });
    });
    return s + S.close();
  }

  EL.lesson({
    id: 'memory-basics',
    subcategory: 'memory',
    title: 'Memory basics: ROM and RAM',
    summary: 'How a memory chip keeps thousands of words at numbered addresses: capacity and address lines, the chip-select, write-enable and output-enable inputs, read timing and access time, ROM as a lookup table, the ROM family from mask ROM to flash, how to build a big memory from small chips, and a look at magnetic and optical storage.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      R`Relate the number of address and data lines of a memory to its capacity, $2^k \times n$ bits`,
      R`Explain what $\overline{CS}$, $\overline{WE}$ and $\overline{OE}$ do and why memory outputs are tri-state`,
      'Read a memory timing diagram and find when the data is valid from the access times',
      'Use a ROM as a lookup table and compare mask ROM, PROM, EPROM, EEPROM and flash',
      'Combine memory chips into wider words or more words, and write down the address map',
    ],
    references: [
      { book: 'mano', where: 'Chapter 7, sections 7-1 Memory Definitions, 7-2 Random-Access Memory (write and read operations, timing waveforms, properties of memory) and 7-4 Array of SRAM ICs' },
      { book: 'mano', where: 'Chapter 5, section 5-2 Programmable Implementation Technologies (read-only memory)' },
      { book: 'brown', where: 'Appendix B, section B.9 Static Random Access Memory (SRAM)' },
      { book: 'hwang', where: 'Chapter 8, sections 8.5 Static Random Access Memory and 8.6 Larger Memories (8.6.1 More Memory Locations, 8.6.2 Wider Bit Width)' },
      { book: 'kleitz', where: 'Chapter 16, Semiconductor, Magnetic, and Optical Memory (16-5 Memory Expansion and Address Decoding Applications, 16-6 Magnetic and Optical Storage)' },
      { book: 'maini', where: 'Chapter 15, Computer Fundamentals (15.7 Expanding Memory Capacity, 15.10 Secondary Storage or Auxiliary Storage)' },
      { book: 'sarkar', where: 'Chapter 3, Memory (3.9 Ferrite Core Memories, 3.10 Compact Disc-Read Only Memory, 3.14 Memory Interfacing by Fully Decoded Addressing)' },
    ],
    tags: ['memory', 'ROM', 'RAM', 'address', 'word', 'capacity', 'chip select', 'output enable', 'write enable', 'tri-state', 'access time', 'EPROM', 'EEPROM', 'flash', 'memory map', 'memory expansion', 'hard disk', 'optical disc', 'storage hierarchy'],
    blocks: [
      {
        type: 'text',
        md:
          'Picture the wall of mailboxes in a big apartment building. Every box has a **number** painted on it, and every box holds the same amount of mail. To use one you need nothing but its number: walk to it, then put something in or take something out. Nobody cares *where* on the wall box 317 is — the number alone finds it.\n\n' +
          'A memory chip is exactly that wall, built from transistors. Each box holds one **[[Word|word]]** of bits, and its number is its **[[Address|address]]**. A [[Register|register]] holds one word and is always connected; a memory holds thousands to billions of words but lets you reach only the one you address. That restriction is the trick that makes memories so dense: the cells themselves can be tiny because all the wiring that reaches them is shared.',
      },
      { type: 'text', md: '## Words, addresses and capacity' },
      {
        type: 'text',
        md:
          R`A memory with $k$ address lines can name $2^k$ different addresses, so it holds $2^k$ words. If each word has $n$ bits, the chip has $n$ data lines and its **[[Memory capacity|capacity]]** is $2^k \times n$ bits. Datasheets write the organization as *words × bits*: a "64K × 8" chip has 65,536 words of 8 bits ([[Byte|bytes]]).` +
          '\n\nIn memory sizes the prefixes are powers of two: **K** = 2¹⁰ = 1024, **M** = 2²⁰ = 1,048,576 and **G** = 2³⁰. (So a "64K" memory has 64 × 1024 = 65,536 words, not 64,000.)',
      },
      {
        type: 'formula',
        tex: R`C = 2^{k} \times n`,
        caption: 'Capacity of a memory',
        where: [
          ['C', 'capacity in bits'],
          ['k', 'number of address lines (the memory holds $2^k$ words)'],
          ['n', 'number of bits per word = number of data lines'],
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'K is not always 1024',
        md:
          'On memory chips K, M and G always mean powers of two, because the number of words is a power of two. Elsewhere the same letters often mean powers of ten: the SI prefix k is exactly 1000, and disk makers sell a "1 TB" drive with 10¹² bytes, which a computer counting in powers of two reports as about 931 "GB". ' +
          'To end the confusion there are separate binary prefixes — **KiB** (kibibyte) = 2¹⁰ bytes, **MiB** = 2²⁰, **GiB** = 2³⁰ — but memory datasheets still mostly write K, M and G. In this lesson, and in every memory problem of this course, K = 1024.',
      },
      {
        type: 'example',
        title: 'Reading a part number',
        problem: 'A RAM chip is organized as **256K × 16**. How many address lines and data lines does it have, and what is its capacity in bits and in bytes?',
        steps: [
          R`256K = 256 × 1024 = 262,144 = $2^8 \times 2^{10} = 2^{18}$ words, so it needs $k$ = **18** address lines.`,
          'Each word has 16 bits, so there are **16** data lines.',
          R`Capacity: $2^{18} \times 16 = 2^{22}$ = 4,194,304 bits = **4 Mbit**; divided by 8 that is $2^{19}$ bytes = **512 KB**.`,
        ],
        answer: '18 address lines, 16 data lines, 4 Mbit = 512 KB.',
      },
      {
        type: 'figure',
        svg: chipFig(false),
        svgNarrow: chipFig(true),
        caption: R`The symbol of a $2^k \times n$ RAM. The data lines are used in both directions — inputs during a write, outputs during a read. The three control inputs are **active low** (the bubble and the bar over the name).`,
      },
      {
        type: 'table',
        caption: 'What the control inputs do (X = does not matter)',
        head: [R`$\overline{CS}$`, R`$\overline{WE}$`, R`$\overline{OE}$`, 'Operation', 'Data lines'],
        rows: [
          ['1', 'X', 'X', 'chip not selected — ignores everything', 'Z (high impedance)'],
          ['0', '0', 'X', '**write**: store the data at the address', 'inputs'],
          ['0', '1', '0', '**read**: put the stored word on the data lines', 'outputs'],
          ['0', '1', '1', 'selected, but outputs switched off', 'Z'],
        ],
      },
      {
        type: 'text',
        md:
          R`**[[Chip select]]** ($\overline{CS}$, often called $\overline{CE}$, chip enable) decides whether this chip takes part at all. **[[Write enable]]** ($\overline{WE}$) chooses write instead of read. **[[Output enable]]** ($\overline{OE}$) switches the output drivers on. Why have both $\overline{CS}$ and $\overline{OE}$? Because they come from different places: $\overline{CS}$ usually comes from the address decoding (*is this address mine?*), $\overline{OE}$ from the processor's read strobe (*the processor wants data now*).`,
      },
      { type: 'text', md: '## Inside: a decoder, word lines and bit lines' },
      {
        type: 'text',
        md:
          'Inside the chip the address goes into a **[[Decoder|decoder]]**, just like the one you built in the decoders lesson: it has one output per address and raises exactly one of them. That output is a **[[Word line|word line]]** running along one row of storage cells — one row per word. Each column of cells shares a **[[Bit line|bit line]]** that runs down through every row.\n\n' +
          '* **Read:** the word line of the addressed row connects its cells to the bit lines, the cells put their bits on them, and output buffers drive the bits onto the data pins.\n' +
          '* **Write:** strong data drivers force the bit lines to the new bits; the cells of the selected row are overwritten, all the others keep their values because their word lines stay low.\n\n' +
          'Watch both in slow motion. The narrow 1-D organization has one row per word. Real chips use the **2-D** organization, where one row holds several words and a column multiplexer picks one of them — switch the sim to 2-D to see why that saves decoder outputs.',
      },
      {
        type: 'sim',
        id: 'memory-array',
        params: { mode: '1d', address: 5 },
        caption: R`An 8 × 4 memory. Choose an address (click the address pads or use the slider) and press **Read cycle** or **Write cycle**: the decoder lights one word line, the bit lines carry the data, and the timing diagram shows $\overline{CS}$, $\overline{OE}$, $\overline{WE}$ and the data bus. Deselect the chip and read again — the data bus stays at Z.`,
      },
      { type: 'text', md: '## Sharing the data bus: tri-state outputs' },
      {
        type: 'text',
        md:
          R`A computer has many memory chips (and other devices) on **one** data bus. Only one of them may drive the bus at a time. If two drive it at once — one pulling a line to 1 and the other to 0 — a large current flows from supply to ground through both output transistors: this **bus contention** gives an undefined level, wastes power and can damage the chips.` +
          '\n\n' +
          R`The fix is the **[[Tri-state buffer|tri-state output]]**. Besides 0 and 1 it has a third state, **Z** or *high impedance*: both output transistors are off, and the pin behaves as if it were disconnected. A memory's data outputs are only enabled when $\overline{CS} = 0$, $\overline{WE} = 1$ and $\overline{OE} = 0$; the rest of the time they are in Z, so any number of chips can hang on the same wires.`,
      },
      {
        type: 'figure',
        svg: busFig(false),
        svgNarrow: busFig(true),
        caption: R`Several memories on one data bus. Only memory 0 has its output enabled ($\overline{OE} = 0$, selected); the outputs of the others are in Z and do not disturb the bus.`,
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: R`A memory chip sees $\overline{CS} = 0$, $\overline{WE} = 1$ and $\overline{OE} = 1$. What happens?`,
          choices: [
            'The chip is selected but neither reads onto the bus nor writes: its data lines are in high impedance',
            'The chip reads the addressed word onto the data lines',
            'The chip writes the data on the data lines into the addressed word',
            'The chip clears the addressed word to zero',
          ],
          answer: 0,
          explain: R`$\overline{WE} = 1$ rules out a write, and $\overline{OE} = 1$ keeps the output drivers off. The chip is selected (and ready), but its data lines float in **Z**.`,
        },
      },
      { type: 'text', md: '## Timing: how long does a read take?' },
      {
        type: 'text',
        md:
          'A memory does not answer instantly. After the address changes, the decoder has to settle, the word line has to rise along a long row, the cells have to move their bit lines and the output buffers have to switch. The datasheet sums this up in a few numbers:\n\n' +
          R`* **[[Access time]]** $t_{AA}$ — from a new, stable address to valid data at the outputs (the headline speed of the chip, e.g. "a 55 ns SRAM").` + '\n' +
          R`* **Output-enable time** $t_{OE}$ — from $\overline{OE}$ falling to valid data. It is much shorter than $t_{AA}$, but it starts later, so it can be the slower path.` + '\n' +
          R`* **[[Cycle time]]** $t_{RC}$ — the shortest time from the start of one read to the start of the next. It is at least the access time, longer for memories that need time to recover.` + '\n\n' +
          R`Before the data is valid the outputs are not "blank": they float (Z) while $\overline{OE}$ is high, and when they are on they may still show bits of the **previous** word, changing one by one to the new one. The datasheet only promises that *all* bits are right after the access time. A write has its own rules: the address must be stable before $\overline{WE}$ falls, and the data must be on the bus for a minimum *data setup time* before $\overline{WE}$ rises again, which is the moment the cells take it.`,
      },
      {
        type: 'formula',
        tex: R`t_{valid} = \max(t_{AA},\ t_{1} + t_{OE}) \qquad t_{s} - t_{su} \ge t_{valid}`,
        caption: 'When the read data is valid, and the condition for reading it safely',
        where: [
          ['t_{valid}', 'time after the address change from which the data is guaranteed'],
          ['t_{AA}', 'address access time of the memory'],
          ['t_{1}', R`moment $\overline{OE}$ goes low (after the address change)`],
          ['t_{OE}', R`output-enable access time ($\overline{OE}$ low → data valid)`],
          ['t_{s}', 'moment the processor latches the data bus'],
          ['t_{su}', 'setup time of the processor’s input latch'],
        ],
      },
      {
        type: 'sim',
        id: 'memory-timing',
        caption: R`A read of an asynchronous SRAM, bit by bit. Drag the sample line: before $t_{valid}$ the processor latches Z, unknown levels or a mix of the old word (C3h) and the new one (5Eh). Then switch to **Clocked processor** and find how many wait states a given clock needs.`,
      },
      {
        type: 'example',
        title: 'Wait states for a slow memory',
        problem: R`A processor runs at 100 MHz. It puts out the address on a clock edge and latches the data $(1 + w)$ clock periods later, where $w$ is the number of **wait states** the memory interface adds. The SRAM has $t_{AA}$ = 45 ns and $\overline{OE}$ is valid well before that; the processor needs $t_{su}$ = 4 ns. How many wait states are needed, and what margin is left?`,
        steps: [
          R`Clock period: $T = 1/(100\text{ MHz}) = 10$ ns.`,
          R`The data must be valid 4 ns before the latching edge: $t_s \ge 45 + 4 = 49$ ns after the address.`,
          R`Whole periods needed: $\lceil 49 / 10 \rceil = 5$, so the processor must latch at $5T = 50$ ns: $1 + w = 5$, $w$ = **4 wait states**.`,
          R`Margin: $50 - 4 - 45 = $ **1 ns**. With 3 wait states it would latch at 40 ns, before the data is valid.`,
        ],
        answer: '4 wait states (latch after 5 clock periods = 50 ns), leaving 1 ns of margin.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: R`An SRAM has $t_{AA}$ = 55 ns. A processor with a 40 MHz clock latches the data a whole number of clock periods after it puts out the address and needs 5 ns of setup time. What is the smallest number of clock periods between address and latching edge?`,
          answer: 3,
          tolerance: 0,
          calc: [{ expr: '1000/40', label: 'Clock period T in ns' }, { expr: '(55+5)/Ans', label: 'Periods needed: ($t_{AA}$ + setup) / T', round: 'up' }],
          explain: R`$T$ = 1/40 MHz = 25 ns. The data must be valid 5 ns before the edge: $t_s \ge 55 + 5 = 60$ ns. Two periods (50 ns) are too few, **3** periods (75 ns) leave 15 ns of margin.`,
        },
      },
      { type: 'text', md: '## ROM: a memory you only read' },
      {
        type: 'text',
        md:
          R`A **[[ROM]]** (read-only memory) gets its contents once and from then on is only read. Look at it from outside: an address goes in, a word comes out, and the same address always gives the same word. That is a **combinational circuit** with $k$ inputs and $n$ outputs — and any truth table with $k$ inputs and $n$ outputs fits into a $2^k \times n$ ROM. You write the truth table into the ROM, row by row.` +
          '\n\n' +
          R`Inside, the address decoder is a fixed AND array that makes all $2^k$ minterms, and the storage is an **OR array** where a connection at row $r$, column $j$ means "bit $j$ of word $r$ is 1". Compare it with the PLA from the programmable-logic lesson: a PLA builds only the product terms you need, a ROM always builds *every* minterm. That is wasteful for functions of many inputs, but it means a ROM never needs simplifying — it is a [[Look-up table|look-up table]], the same idea an FPGA uses for every one of its logic cells.`,
      },
      {
        type: 'sim',
        id: 'rom-lookup',
        params: { preset: 'seg7', address: 5 },
        caption: 'A 16 × 7 ROM that converts a hex digit into the seven segments of a display. Step through the addresses: the decoder selects one row and each dot on that row puts a 1 on its output column. Load other tables — Gray code, squares, a sine table, the multiplier from the example below — or clear the dots and program your own.',
      },
      {
        type: 'example',
        title: 'A multiplier made from a ROM',
        problem: R`Design a ROM that multiplies two 2-bit numbers $a = A_3A_2$ and $b = A_1A_0$. What size must it be, and what is stored at address 1011?`,
        steps: [
          'The ROM inputs are the four bits of a and b together: k = 4 address lines, 16 words.',
          R`The largest product is $3 \times 3 = 9 = 1001_2$, which needs 4 bits: n = 4. The ROM is **16 × 4** = 64 bits.`,
          R`Address 1011: $a = 10_2 = 2$, $b = 11_2 = 3$, product 6, so word 11 holds **0110**.`,
          'Every other word is filled the same way — the ROM is just the multiplication table written out. (Load the 2-bit × 2-bit multiplier into the sim above and check word 11.)',
        ],
        answer: 'A 16 × 4 ROM; address 1011 holds 0110 (2 × 3 = 6).',
      },
      { type: 'text', md: '## The ROM family: from mask ROM to flash' },
      {
        type: 'text',
        md:
          'How do the contents get in? That question splits the ROMs into a family. The later members can be rewritten, so "read-only" really means **[[Volatile memory|non-volatile]]**: the contents survive when the power is off, and writing is much slower than reading, or impossible.',
      },
      {
        type: 'table',
        caption: 'Non-volatile memories',
        head: ['Type', 'How the contents get in', 'Erase', 'Typical use'],
        rows: [
          ['**[[Mask ROM]]**', 'made into the chip by a photomask at the factory', 'never', 'huge volumes of identical chips (game cartridges, character tables)'],
          ['**[[PROM]]**', 'once, by the user: a programmer blows tiny fuses (or closes antifuses)', 'never — one-time programmable (OTP)', 'small runs, fixed tables'],
          ['**[[EPROM]]**', 'electrically, by trapping charge on a floating gate', 'whole chip, with ultraviolet light through a quartz window (minutes)', 'development of firmware (now historical)'],
          ['**[[EEPROM]]**', 'electrically, a byte at a time', 'electrically, byte by byte (milliseconds)', 'settings and calibration data, about 10⁵–10⁶ writes per byte'],
          ['**[[Flash memory|Flash]]**', 'electrically, a page at a time', 'electrically, in large blocks', 'firmware (NOR flash), SSDs, memory cards and phones (NAND flash)'],
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Floating gates',
        md: 'EPROM, EEPROM and flash all store a bit as electric charge on a *floating gate* — a conductor buried in insulation under the gate of a transistor. Charge on it shifts the transistor’s threshold voltage, which the read circuit detects. Because the floating gate is surrounded by insulator the charge stays put for years without power. Writing pushes electrons through the thin insulator with a high field, which slowly wears it out: that is why these memories survive only a limited number of erase/write cycles.',
      },
      { type: 'text', md: '## RAM: read and write at full speed, but volatile' },
      {
        type: 'text',
        md:
          R`A **[[RAM]]** (random-access memory) can be written as quickly as it is read. *Random access* means every address takes the same time to reach, unlike a tape that must wind to the right place — but a ROM is random access too, so the name is historical. The real difference is that a RAM is **[[Volatile memory|volatile]]**: switch the power off and the contents are gone.` +
          '\n\n' +
          '* **[[SRAM|Static RAM]]** stores each bit in a small latch of two inverters. It keeps its data as long as the power is on, and it is fast — but it needs six transistors per bit.\n' +
          '* **[[DRAM|Dynamic RAM]]** stores each bit as charge on a tiny capacitor behind one transistor. It is much denser and cheaper, but the charge leaks away, so every cell must be **refreshed** many times per second.\n\n' +
          'The next lesson opens both cells up. Here they are simply "RAM chips" with the interface you already know.',
      },
      { type: 'text', md: '## Building a bigger memory from smaller chips' },
      {
        type: 'text',
        md:
          'Often the memory you need is wider, deeper, or both, than any single chip:\n\n' +
          '* **Wider words** — put chips **side by side**. They share all address and control lines; each one supplies its own slice of the data word. Two 512 × 8 chips make 512 × 16.\n' +
          R`* **More words** — stack chips **one above the other**. The low address bits go to every chip; the extra high bits go to a **decoder** whose outputs drive the $\overline{CS}$ inputs, so exactly one chip (or one row of chips) is selected for each address. The data lines of all rows are joined — tri-state outputs make that legal.` +
          '\n\n' +
          R`Which address goes to which chip is written down in a **[[Memory map|memory map]]**: a table of address ranges, usually in hexadecimal, because the row number then sits in the first digit(s).`,
      },
      {
        type: 'formula',
        tex: R`N_{chips} = \frac{N}{N_c} \cdot \frac{n}{n_c} \qquad m = \log_2 \frac{N}{N_c}`,
        caption: 'Chips needed, and the number of decoder inputs (extra address bits)',
        where: [
          ['N,\\ n', 'words and bits per word of the memory you need'],
          ['N_c,\\ n_c', 'words and bits per word of one chip'],
          ['m', R`number of address bits that go to the decoder ($m$-to-$2^m$ decoder)`],
        ],
      },
      {
        type: 'figure',
        svg: expFig(false),
        svgNarrow: expFig(true),
        caption: R`A 2K × 16 memory from eight 512 × 8 chips. Within a row the two chips make the 16-bit word; the 2-to-4 decoder on $A_{10}A_9$ picks the row. $A_8$–$A_0$, $\overline{WE}$ and $\overline{OE}$ go to every chip.`,
      },
      {
        type: 'table',
        caption: 'Memory map of the 2K × 16 memory',
        head: [R`$A_{10}A_9$`, 'Row selected', 'Addresses (hex)', 'Addresses (decimal)'],
        rows: [
          ['00', 'row 0', '000 – 1FF', '0 – 511'],
          ['01', 'row 1', '200 – 3FF', '512 – 1023'],
          ['10', 'row 2', '400 – 5FF', '1024 – 1535'],
          ['11', 'row 3', '600 – 7FF', '1536 – 2047'],
        ],
      },
      {
        type: 'example',
        title: 'Placing memory in an address space',
        problem: 'A processor has a 16-bit address bus (64K addresses). Build 32K × 8 of RAM from 8K × 8 chips and place it at the bottom of the address space. How many chips and what decoder do you need, and what is the address range of each chip?',
        steps: [
          R`Chips: $\frac{32\text{K}}{8\text{K}} \cdot \frac{8}{8} = 4$ chips, one per row. Each 8K chip needs $2^{13}$ → 13 address lines, $A_{12}$–$A_0$.`,
          R`Two more bits pick one of the 4 chips: a 2-to-4 decoder on $A_{14}A_{13}$.`,
          R`$A_{15}$ is left over. The RAM must answer only for $A_{15} = 0$ (the bottom half), so $A_{15}$ drives the decoder's active-low **enable**: for $A_{15} = 1$ no chip is selected.`,
          'Ranges: chip 0 **0000–1FFF**, chip 1 **2000–3FFF**, chip 2 **4000–5FFF**, chip 3 **6000–7FFF**. Addresses 8000–FFFF are free for other devices.',
        ],
        answer: '4 chips; a 2-to-4 decoder on A14 A13, enabled when A15 = 0; ranges 0000–1FFF, 2000–3FFF, 4000–5FFF and 6000–7FFF.',
      },
      {
        type: 'keys',
        title: 'On the calculator: the last address of chip 1',
        calc: [
          { base: 'dec', value: '8192', to: 'hex', label: 'Size of an 8K chip (8 × 1024 = 8192 words) in hex' },
          { hex: '2000+2000-1', label: 'Last address = first address + size − 1' },
        ],
        caption: 'An 8K chip covers 2000h addresses. Chip 1 starts at 2000h, so it ends at 2000h + 2000h − 1 = 3FFFh; the next chip starts one higher, at 4000h. Forgetting the "− 1" makes two neighbors claim the same address.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes',
        md:
          '* **Mixing up address lines and data lines.** The address lines set how *many* words there are ($2^k$); the data lines set how *wide* each word is. A 32K × 8 chip has 15 address lines, not 8 and not 32.\n' +
          '* **Reading K as 1000.** 64K is 65,536 words = $2^{16}$, which is why it needs exactly 16 address lines.\n' +
          '* **Counting chips from the words only.** Going from 512 × 8 to 2K × 16 needs 4 times the words *and* 2 times the width: 8 chips, not 4.\n' +
          '* **Giving the high address bits to the chips.** The chips get the *low* bits (they pick the word inside a chip); the *high* bits go to the decoder (they pick the chip).\n' +
          R`* **Enabling two chips at once.** Every address must select at most one chip. If two tri-state outputs drive the same data line to different levels they fight, and the result is a wrong bit and a large current.`,
      },
      {
        type: 'text',
        md: 'A real processor system also needs room for ROM and I/O, and its designer may save gates by leaving some address lines out of the decoding. [Microprocessor systems](#lesson-microprocessor-systems) builds a complete memory map with a 3-to-8 decoder and shows the copies (aliases) that partial decoding creates.',
      },
      { type: 'text', md: '## Beyond chips: magnetic and optical storage' },
      {
        type: 'text',
        md:
          'Semiconductor memory is fast but, per bit, expensive. For decades the bulk of a computer’s data lived on spinning surfaces instead — and still does in data centers and archives.\n\n' +
          '* **Magnetic core memory**, the main memory of the 1950s and 1960s, stored each bit as the direction of magnetization of a tiny ferrite ring threaded with wires. It kept its data without power, but reading a bit erased it, so every read had to be followed by a write-back. Semiconductor RAM replaced it in the 1970s.\n' +
          '* A **[[Hard disk drive|hard disk drive]]** (HDD) stores bits as tiny magnetized regions in a thin film on rigid platters spinning at 5400–15,000 rpm. A head on a swinging arm flies a few nanometers above the surface; it writes by magnetizing regions one way or the other and reads by sensing where the magnetization changes. Data lies in concentric **tracks** divided into **sectors** of 512 bytes or 4 KB.\n' +
          '* An **[[Optical disc|optical disc]]** carries a single spiral track of microscopic **pits** in a reflective layer. A focused laser follows the track; the light returning from a pit differs from that returning from the flat **land** around it, and each change between pit and land marks a 1. Shorter wavelengths focus to smaller spots and pack the pits tighter: a CD (780 nm infrared) holds about 700 MB, a DVD (650 nm red) 4.7 GB per layer, a Blu-ray disc (405 nm violet) 25 GB per layer. Recordable discs replace the pressed pits with a dye that the laser darkens; rewritable ones use an alloy that the laser switches between a shiny crystalline and a dull amorphous state.\n\n' +
          'Both are non-volatile and cheap per bit, but slow to reach: before a sector can be read the head must move to its track (the **seek**, a few milliseconds on a hard disk) and then wait for the sector to come around under it (the **rotational latency**).',
      },
      {
        type: 'formula',
        tex: R`t_{rot} = \frac{60}{\text{rpm}} \qquad \bar t_{lat} = \frac{t_{rot}}{2} \qquad t_{access} \approx t_{seek} + \bar t_{lat} + t_{transfer}`,
        caption: 'Time to reach data on a spinning disk',
        where: [
          ['t_{rot}', 'time for one revolution, in seconds'],
          ['\\text{rpm}', 'speed in revolutions per minute'],
          ['\\bar t_{lat}', 'average rotational latency: on average the sector is half a turn away'],
          ['t_{seek}', 'time to move the head to the right track'],
          ['t_{transfer}', 'time to read the sector once it is under the head'],
        ],
      },
      {
        type: 'example',
        title: 'Waiting for a disk',
        problem: 'A 7200 rpm hard disk has an average seek time of 8.5 ms and reads 150 MB/s from the surface. Estimate the average time to read one random 4 KB sector, and compare it with a 60 ns DRAM access.',
        steps: [
          R`One revolution takes $60/7200 = 8.33$ ms, so the average latency is half of that: $4.17$ ms.`,
          R`Transfer: $4096\text{ B}/150\text{ MB/s} \approx 27\ \mu$s — negligible.`,
          R`Total: $8.5 + 4.17 + 0.03 \approx 12.7$ ms.`,
          R`$12.7\text{ ms}/60\text{ ns} \approx 210,000$: the disk is about a fifth of a million times slower than DRAM, which is why computers keep the data they are working on in RAM and why flash-based solid-state drives, with access times of tens of microseconds, have replaced hard disks in most laptops.`,
        ],
        answer: 'About 12.7 ms (8.5 ms seek + 4.17 ms latency), roughly 200,000 times a DRAM access.',
      },
      {
        type: 'keys',
        title: 'Average rotational latency at 7200 rpm',
        calc: { expr: '0.5*60/7200', unit: 's' },
      },
      {
        type: 'table',
        caption: 'The storage hierarchy (typical figures)',
        head: ['Storage', 'Typical access time', 'Keeps data without power?', 'Cost per bit'],
        rows: [
          ['SRAM (processor caches)', 'about 1 ns', 'no', 'highest'],
          ['DRAM (main memory)', '50–100 ns', 'no', 'high'],
          ['Flash (SSD, memory card)', '25–100 µs to read', 'yes', 'medium'],
          ['Hard disk drive', '5–15 ms', 'yes', 'low'],
          ['Optical disc', '100 ms or more', 'yes', 'low; good for distribution'],
          ['Magnetic tape', 'seconds to minutes (sequential)', 'yes', 'lowest; archives and backups'],
        ],
      },
      {
        type: 'keypoints',
        items: [
          R`A memory with $k$ address lines and $n$ data lines holds $2^k$ words of $n$ bits: capacity $2^k \times n$ bits. In memory sizes K = 1024, M = 2²⁰.`,
          R`$\overline{CS}$ selects the chip, $\overline{WE}$ chooses a write, $\overline{OE}$ switches the outputs on. A deselected chip's data lines are in Z.`,
          'Inside, a decoder turns the address into one word line; bit lines carry the data to and from the cells of the selected row.',
          'Tri-state outputs let many chips share one data bus — exactly one may drive it at a time.',
          R`Read data is guaranteed only after the access time: $t_{valid} = \max(t_{AA},\ t_1 + t_{OE})$. Sample earlier and you may read Z or a mix of old and new bits; a slow memory needs wait states.`,
          R`A ROM is a combinational circuit: a $2^k \times n$ ROM holds any truth table with $k$ inputs and $n$ outputs (fixed decoder + programmable OR array).`,
          'Mask ROM and PROM cannot be changed; EPROM (UV erase), EEPROM (byte erase) and flash (block erase) store charge on floating gates and survive a limited number of writes.',
          'RAM is volatile: SRAM keeps bits in latches, DRAM as charge on capacitors that must be refreshed.',
          R`Chips side by side make wider words; a decoder on the high address bits driving the $\overline{CS}$ inputs adds more words. The memory map lists each chip's address range.`,
          'Hard disks and optical discs store bits magnetically or as pits on a spinning surface: non-volatile and cheap per bit, but milliseconds away, because the head must seek and then wait for the data to rotate under it.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'How many address lines does a 128K × 32 memory need?',
        answer: 17,
        tolerance: 0,
        calc: 'log(128*1024)/log(2)',
        explain: R`128K = $2^7 \times 2^{10} = 2^{17}$ words, so **17** address lines. (The 32 is the word width: it sets the number of data lines, not address lines.)`,
      },
      {
        type: 'numeric',
        q: 'A memory chip has 12 address lines and 16 data lines. What is its capacity in Kbit (1 Kbit = 1024 bits)?',
        answer: 64,
        tolerance: 0,
        calc: '2^12*16/1024',
        explain: R`$2^{12} = 4096$ words × 16 bits = 65,536 bits = 65,536 / 1024 = **64 Kbit** (or 8 KB).`,
      },
      {
        type: 'mcq',
        q: R`What do the data lines of a RAM chip do while $\overline{CS} = 1$?`,
        choices: ['They are in high impedance (Z), whatever WE and OE are', 'They show the word at the current address', 'They are all driven to 0', 'They show the last word that was written'],
        answer: 0,
        explain: R`A deselected chip ignores its other inputs and turns its output drivers off, so another chip can use the bus.`,
      },
      {
        type: 'tf',
        q: R`Any combinational circuit with 5 inputs and 3 outputs can be built from a 32 × 3 ROM.`,
        answer: true,
        explain: R`A ROM with $2^5 = 32$ words of 3 bits can store the complete truth table: address = input combination, word = the 3 outputs.`,
      },
      {
        type: 'mcq',
        q: 'A processor latches the data bus before the memory’s access time has passed. What can it read?',
        choices: ['Floating levels or a mixture of bits of the previous word and the new word', 'Always the correct word, just with more noise', 'Always all zeros', 'Always the previous word, never a mixture'],
        answer: 0,
        explain: 'Before the access time the outputs may still be off (Z) or show the previous word, with each bit changing to its new value at its own moment. Only after the access time are all bits guaranteed.',
      },
      {
        type: 'match',
        q: 'Match each memory type with how it is erased or changed.',
        pairs: [
          ['Mask ROM', 'contents fixed by a photomask at the factory'],
          ['PROM', 'programmed once by blowing fuses'],
          ['EPROM', 'erased as a whole with ultraviolet light'],
          ['EEPROM', 'erased electrically, one byte at a time'],
          ['Flash', 'erased electrically, a large block at a time'],
        ],
        explain: 'All but the first two store charge on floating gates; they differ in how much is erased at once (whole chip, a byte, a block).',
      },
      {
        type: 'numeric',
        q: 'How many 16K × 4 chips are needed to build a 64K × 16 memory?',
        answer: 16,
        tolerance: 0,
        calc: '(16/4)*(64/16)',
        explain: R`Width: 16 / 4 = 4 chips side by side. Depth: 64K / 16K = 4 rows. $4 \times 4$ = **16** chips (with a 2-to-4 decoder selecting the row).`,
      },
      {
        type: 'text',
        q: 'A 16K address space (addresses 0000–3FFF) is filled with four 4K × 8 chips, chip 0 at the bottom. Give the address range of **chip 2** in hexadecimal, like 0000-0FFF.',
        answer: EL.memKit.rangeAnswers(0x2000, 0x2fff, 4),
        placeholder: 'e.g. 1000-1FFF',
        explain: 'Each chip covers 4K = 1000h addresses. Chip 0: 0000–0FFF, chip 1: 1000–1FFF, chip 2: **2000–2FFF**, chip 3: 3000–3FFF.',
      },
      {
        type: 'multi',
        q: 'Several memory chips share one data bus. Which statements are true? Select all that apply.',
        choices: [
          'Their outputs must be tri-state',
          'At most one chip may drive the bus at a time',
          'The chip-select inputs come from decoding the high address bits',
          'Every chip must store the same data',
        ],
        answer: [0, 1, 2],
        explain: 'Tri-state outputs let the deselected chips let go of the bus; two drivers at once would cause bus contention. A decoder on the high address bits selects one chip (row) per address. The chips store different parts of the address space, not copies.',
      },
      { type: 'gen', exercise: 'memory-map-range' },
    ],
  });
})();
