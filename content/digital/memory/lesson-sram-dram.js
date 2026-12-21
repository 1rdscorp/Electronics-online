/* Digital → Memory — lesson: Inside SRAM and DRAM cells */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.memKit.svg;
  const DIG = 'var(--c-digital)';
  const ACC = 'var(--c-accent)';
  const MUT = 'var(--c-muted)';
  const sub = (a, b, size) => a + '<tspan dy="3" style="font-size:' + (size || 9) + 'px">' + b + '</tspan>';

  /* The 6T cell drawn as two cross-coupled inverters with two access transistors. */
  function sixTFig(nar) {
    // nar: a narrower drawing for phones (bit lines closer together, smaller transistors)
    const g = nar ? { W: 344, bl0: 22, bl1: 322, a0: 72, a1: 272, len: 100, q0: 122, q1: 222, iw: 30 } : { W: 460, bl0: 50, bl1: 410, a0: 110, a1: 350, len: 120, q0: 170, q1: 290, iw: 42 };
    const W = g.W, H = 248, mid = (g.q0 + g.q1) / 2;
    let s = S.open(W, H, 'A six-transistor SRAM cell: two inverters connected in a loop store Q and its complement; two access transistors controlled by the word line connect Q to the bit line BL and the complement node to the bit line BL-bar');
    s += S.line(g.bl0, 18, g.bl0, 226, { color: DIG, width: 2.6 });
    s += S.line(g.bl1, 18, g.bl1, 226, { color: DIG, width: 2.6 });
    s += S.text(g.bl0, 242, 'BL', { anchor: 'middle', size: 12, weight: 700, mono: true, color: DIG });
    s += S.textBar(g.bl1, 242, 'BL', { anchor: 'middle', size: 12, weight: 700, mono: true, color: DIG });
    s += S.line(g.bl0 - 14, 40, g.bl1 + 14, 40, { color: ACC, width: 2.6 });
    s += S.text(g.bl0 + 10, 30, 'WL (word line)', { size: 11.5, weight: 700, color: ACC });
    const a1 = S.mos(g.a0, 140, { orient: 'h', len: g.len, gateSide: 'top', lead: 86, name: 'access' });
    const a2 = S.mos(g.a1, 140, { orient: 'h', len: g.len, gateSide: 'top', lead: 86, name: 'access' });
    s += a1.svg + a2.svg;
    s += S.dot(g.a0, 40, { color: ACC }) + S.dot(g.a1, 40, { color: ACC });
    s += S.dot(g.bl0, 140, { color: DIG }) + S.dot(g.bl1, 140, { color: DIG });
    // storage nodes and the inverter loop
    s += S.line(g.q0, 100, g.q0, 180, { width: 1.8 }) + S.line(g.q1, 100, g.q1, 180, { width: 1.8 });
    s += S.dot(g.q0, 140) + S.dot(g.q1, 140);
    const x1 = mid - (g.iw + 8) / 2;
    s += S.line(g.q0, 100, x1, 100, { width: 1.8 });
    const i1 = S.inv(x1, 100, 1, { w: g.iw, h: 15 });
    s += i1.svg + S.line(i1.out[0], 100, g.q1, 100, { width: 1.8 });
    const x2 = mid + (g.iw + 8) / 2;
    s += S.line(g.q1, 180, x2, 180, { width: 1.8 });
    const i2 = S.inv(x2, 180, -1, { w: g.iw, h: 15 });
    s += i2.svg + S.line(i2.out[0], 180, g.q0, 180, { width: 1.8 });
    s += S.text(g.q0 - 6, 96, 'Q', { anchor: 'end', size: 13, weight: 700, mono: true });
    s += S.textBar(g.q1 + 8, 96, 'Q', { size: 13, weight: 700, mono: true });
    s += S.text(mid, 145, 'latch', { anchor: 'middle', size: 11, color: MUT });
    s += S.text(mid, 222, nar ? 'inverter = PMOS + NMOS' : 'each inverter = one PMOS + one NMOS', { anchor: 'middle', size: 10.5, color: MUT });
    return s + S.close();
  }

  /* 2-D organization: row decoder, cell array, precharge, sense amplifiers and column multiplexer. */
  function arrayFig(nar) {
    const nC = nar ? 10 : 16, nR = 8;
    const cw = nar ? 20 : 20, ch = 20;
    const x0 = nar ? 92 : 126, y0 = 74;
    const W = x0 + nC * cw + (nar ? 16 : 120), H = 350;
    const xR = x0 + nC * cw;
    let s = S.open(W, H, 'Two-dimensional memory organization: a row decoder selects one word line; all cells of that row drive their bit lines; precharge circuits sit above the array, sense amplifiers below it, and a column multiplexer picks one word of the row');
    // row decoder
    const dx0 = nar ? 14 : 30, dx1 = nar ? 66 : 96;
    s += S.rect(dx0, y0, dx1 - dx0, nR * ch, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.6 });
    s += S.text((dx0 + dx1) / 2, y0 + nR * ch / 2 - 4, 'row', { anchor: 'middle', size: 11, weight: 700 });
    s += S.text((dx0 + dx1) / 2, y0 + nR * ch / 2 + 11, nar ? 'dec.' : 'decoder', { anchor: 'middle', size: 11, weight: 700 });
    s += S.bus([[(dx0 + dx1) / 2, 24], [(dx0 + dx1) / 2, y0]], null);
    s += S.text(dx0 - 4, 18, 'row address', { size: 10.5, weight: 700, color: DIG });
    // precharge strip
    s += S.rect(x0, 44, nC * cw, 18, { fill: 'var(--c-panel)', color: 'var(--c-line)', rx: 3 });
    s += S.text(x0 + (nC * cw) / 2, 57, 'precharge', { anchor: 'middle', size: 10.5, color: MUT });
    // cells
    const sel = 3;
    for (let r = 0; r < nR; r++) {
      const y = y0 + r * ch;
      const on = r === sel;
      s += S.line(dx1, y + ch / 2, xR, y + ch / 2, { color: on ? ACC : 'var(--c-line)', width: on ? 2.6 : 1 });
      for (let c = 0; c < nC; c++) {
        s += S.rect(x0 + c * cw + 4, y + 4, cw - 8, ch - 8, { rx: 2, fill: on ? 'var(--c-panel)' : 'var(--c-panel)', color: on ? ACC : 'var(--c-line)', width: on ? 1.6 : 1 });
      }
    }
    for (let c = 0; c <= nC; c++) s += S.line(x0 + c * cw, 62, x0 + c * cw, y0 + nR * ch + 6, { color: DIG, width: 0.9 });
    s += S.text(dx1 + 4, y0 + sel * ch + ch / 2 - 4, 'WL', { size: 9.5, weight: 700, color: ACC });
    // sense amps and column mux
    const ys = y0 + nR * ch + 6;
    s += S.rect(x0, ys, nC * cw, 20, { fill: 'var(--c-panel)', color: 'var(--c-ink)', rx: 3, width: 1.4 });
    s += S.text(x0 + (nC * cw) / 2, ys + 14, 'sense amplifiers', { anchor: 'middle', size: 10.5, weight: 700 });
    const ym = ys + 32;
    s += S.polygon([[x0, ym], [xR, ym], [xR - 30, ym + 34], [x0 + 30, ym + 34]], { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.5 });
    s += S.text(x0 + (nC * cw) / 2, ym + 21, 'column multiplexer', { anchor: 'middle', size: 10.5, weight: 700 });
    s += S.line(x0 + (nC * cw) / 2, ys + 20, x0 + (nC * cw) / 2, ym, { color: DIG, width: 2.4 });
    s += S.arrow(x0 + (nC * cw) / 2, ym + 34, x0 + (nC * cw) / 2, H - 12, { color: DIG, width: 2.6, head: 8 });
    s += S.text(x0 + (nC * cw) / 2 + 8, H - 16, 'data (one word)', { size: 10.5, weight: 700, color: DIG });
    s += S.bus([[x0 - 34, ym + 17], [x0 + 15, ym + 17]], null);
    s += S.text(dx0 - 4, ym + 4, nar ? 'column' : 'column address', { size: 10.5, weight: 700, color: DIG });
    if (nar) s += S.text(dx0 - 4, ym + 17 + 14, 'address', { size: 10.5, weight: 700, color: DIG });
    if (!nar) {
      s += S.text(xR + 12, y0 + sel * ch + ch / 2 + 4, 'selected row', { size: 10.5, weight: 700, color: ACC });
      s += S.text(xR + 12, 82, 'bit lines', { size: 10.5, weight: 700, color: DIG });
      s += S.text(xR + 12, 96, '(one pair per', { size: 10, color: MUT });
      s += S.text(xR + 12, 109, 'column)', { size: 10, color: MUT });
    }
    return s + S.close();
  }

  /* The 1T1C DRAM cell with the bit-line capacitance. */
  function dramFig() {
    const W = 340, H = 232;
    let s = S.open(W, H, 'A one-transistor, one-capacitor DRAM cell: the word line drives the gate of an access transistor that connects the bit line to a small storage capacitor; the long bit line has its own, much larger capacitance to ground');
    s += S.line(14, 44, 330, 44, { color: ACC, width: 2.6 });
    s += S.text(106, 34, 'WL (word line)', { size: 11.5, weight: 700, color: ACC });
    s += S.line(96, 18, 96, 206, { color: DIG, width: 2.6 });
    s += S.text(96, 224, 'BL (bit line)', { anchor: 'middle', size: 11.5, weight: 700, color: DIG });
    const a = S.mos(166, 116, { orient: 'h', len: 140, gateSide: 'top', lead: 58, name: 'access' });
    s += a.svg + S.dot(166, 44, { color: ACC }) + S.dot(96, 116, { color: DIG });
    s += S.cap(236, 116, 170, { plate: 14 }) + S.ground(236, 170);
    s += S.dot(236, 116);
    s += S.text(256, 148, sub('C', 's', 10), { size: 13, weight: 700 });
    s += S.text(244, 108, 'storage node', { size: 10.5, color: MUT });
    // bit-line capacitance (not a component: the wire itself)
    s += S.line(96, 150, 44, 150, { width: 1.6, dash: '4 3' });
    s += S.cap(44, 150, 190, { plate: 12, color: MUT }) + S.ground(44, 190, { color: MUT });
    s += S.text(60, 178, sub('C', 'BL', 9), { size: 12, weight: 700, color: MUT });
    return s + S.close();
  }

  EL.lesson({
    id: 'sram-dram',
    subcategory: 'memory',
    title: 'Inside SRAM and DRAM cells',
    summary: 'Open up a RAM chip: the six-transistor SRAM cell with its precharged bit lines and sense amplifier, the two-dimensional cell array, the one-transistor DRAM cell that shares a tiny charge with a long bit line and must be refreshed, RAS/CAS addressing, SDRAM and DDR — and how SRAM, DRAM and flash compare.',
    level: 'advanced',
    minutes: 50,
    objectives: [
      'Explain how a 6T SRAM cell holds a bit and how it is read with precharge and a sense amplifier, and written by overpowering it',
      'Describe the 2-D organization of a memory array with row decoder, sense amplifiers and column multiplexer',
      R`Calculate the bit-line voltage change of a DRAM read with $\Delta V = (V_{cell} - V_{DD}/2)\,C_s/(C_s + C_{BL})$ and explain why a DRAM read is destructive`,
      'Work out refresh intervals and explain RAS/CAS addressing, SDRAM and DDR',
      'Compare SRAM, DRAM and flash in speed, density, volatility and use',
    ],
    references: [
      { book: 'mano', where: 'Chapter 7, sections 7-3 SRAM Integrated Circuits (the static RAM cell, bit slices, coincident selection), 7-5 DRAM ICs (DRAM cell, bit slice, refresh), 7-6 DRAM Types (SDRAM, DDR SDRAM, RDRAM) and 7-7 Arrays of Dynamic RAM ICs' },
      { book: 'brown', where: 'Appendix B, section B.9 Static Random Access Memory (SRAM), with B.9.1 SRAM Blocks in PLDs' },
      { book: 'hwang', where: 'Chapter 8, section 8.5 Static Random Access Memory' },
      { book: 'kleitz', where: 'Chapter 16, Semiconductor, Magnetic, and Optical Memory (16-2 Static RAMs, 16-3 Dynamic RAMs)' },
      { book: 'maini', where: 'Chapter 15, Computer Fundamentals (15.5 Random Access Memory)' },
      { book: 'sarkar', where: 'Chapter 3, Memory (3.4 Different Semiconductor Memories)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.11.6 RAM)' },
    ],
    tags: ['SRAM', 'DRAM', '6T cell', '1T1C cell', 'bit line', 'word line', 'sense amplifier', 'precharge', 'charge sharing', 'refresh', 'RAS', 'CAS', 'SDRAM', 'DDR', 'flash'],
    blocks: [
      {
        type: 'text',
        md:
          'Your laptop has two very different kinds of RAM. Inside the processor are a few megabytes of **cache** that answer in about a nanosecond. On the circuit board are 16 GB of **main memory** that take tens of nanoseconds. Why not build all of it from the fast kind? Because the fast kind needs six transistors for every bit, and the slow kind needs one transistor and one tiny capacitor. That factor in size is the whole story of this lesson.\n\n' +
          'In the previous lesson a memory was a box with address, data and control pins. Now we open the box and look at a single bit: first the static cell (**[[SRAM]]**), then the dynamic cell (**[[DRAM]]**).',
      },
      { type: 'text', md: '## The six-transistor SRAM cell' },
      {
        type: 'text',
        md:
          'You already know a circuit that remembers a bit with no clock at all: two inverters in a loop, the heart of every [[Latch|latch]]. If $Q = 1$, the first inverter makes $\\overline{Q} = 0$, the second turns that back into $Q = 1$ — the loop holds itself up for as long as the power is on. Built in [[CMOS]], each inverter is one PMOS and one NMOS transistor: four transistors.\n\n' +
          'A memory needs to reach the cell, so the **[[6T SRAM cell]]** adds two NMOS **access transistors**. Their gates are on the **[[Word line|word line]]** of the row. When the word line is high they connect the two storage nodes to a pair of **[[Bit line|bit lines]]**, BL and $\\overline{\\text{BL}}$, which run down the whole column. When it is low, the cell is isolated and just keeps its bit.',
      },
      {
        type: 'figure',
        svg: sixTFig(false),
        svgNarrow: sixTFig(true),
        caption: R`The 6T SRAM cell: a latch of two cross-coupled inverters (four transistors) plus two access transistors controlled by the word line. The cell always holds both $Q$ and $\overline{Q}$, and it uses both bit lines.`,
      },
      {
        type: 'steps',
        title: 'Reading an SRAM cell',
        items: [
          { title: 'Precharge', md: R`Both bit lines are charged to $V_{DD}$ and left floating. They are long wires with a large capacitance.` },
          { title: 'Open the word line', md: R`The access transistors turn on. On the side where the cell stores 0, current flows from the bit line through the access transistor and the inverter's NMOS to ground, so that bit line starts to fall — slowly, because it has a large capacitance and the cell transistors are tiny. The other bit line stays at $V_{DD}$.` },
          { title: 'Sense', md: R`After a short time the difference between BL and $\overline{\text{BL}}$ is only about a hundred millivolts. A **[[Sense amplifier|sense amplifier]]** — itself a latch that is very sensitive to a small difference — tips to the side of the lower bit line and produces a full logic level.` },
          { title: 'Close and precharge again', md: 'The word line goes low, the precharge circuit pulls both bit lines back to the supply, ready for the next access. The cell still holds its bit: an SRAM read is **not destructive**.' },
        ],
      },
      {
        type: 'text',
        md:
          R`There is a delicate balance here. During the read the node storing 0 is pulled *up* a little by the precharged bit line. If it rose too far, past the switching point of the other inverter, the cell would flip and the read would destroy the bit. To prevent that, the cell's pull-down NMOS transistors are made stronger than the access transistors. Writing needs the opposite balance: the **write drivers** pull one bit line hard to 0 (and keep the other at $V_{DD}$), and the access transistor must be stronger than the cell's weak PMOS pull-up, so the node storing 1 is dragged below the switching point and the loop flips to the new value.`,
      },
      {
        type: 'sim',
        id: 'sram-cell-inside',
        caption: R`A 6T cell at transistor level with its bit lines, precharge, sense amplifier and write drivers. Press **Read** and watch one bit line sag by about a hundred millivolts while the other stays up, and the small bump on the node that stores 0. Then **Write 0** / **Write 1**: the drivers overpower the cell and the loop flips. Use **Step by step** to stop after every phase.`,
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Why are both bit lines precharged to the supply voltage before an SRAM read?',
          choices: [
            'So the cell only has to pull one of them down a little, and the sense amplifier can detect the small difference quickly',
            'So the cell receives the energy it needs to keep its data',
            'Because the cell can only drive its bit lines high, never low',
            'To erase the cell before it is read',
          ],
          answer: 0,
          explain: 'The tiny cell cannot drive a long bit line quickly through a full swing. Starting from a known level, the cell only has to discharge one line slightly; the sense amplifier turns that small difference into a full logic level.',
        },
      },
      { type: 'text', md: '## Thousands of cells in a 2-D array' },
      {
        type: 'text',
        md:
          'A memory of 64 Kbit could in principle be 65,536 rows of one bit — but that needs a decoder with 65,536 outputs and bit lines tens of millimeters long. Instead the cells are arranged in a **square-ish array**. The address is split into two parts:\n\n' +
          '* the **row address** goes to the row decoder and raises one word line — the whole row of cells is read at once into the sense amplifiers;\n' +
          '* the **column address** drives a **column multiplexer** that picks the word you asked for out of that row.\n\n' +
          'Precharge circuits sit at the top of each column, sense amplifiers at the bottom. Writing works the same way in reverse: the column multiplexer connects the write drivers to the chosen columns only.',
      },
      {
        type: 'figure',
        svg: arrayFig(false),
        svgNarrow: arrayFig(true),
        caption: 'The 2-D organization. The row decoder raises one word line; every cell of that row drives its bit lines; the sense amplifiers resolve the whole row and the column multiplexer passes one word to the data pins.',
      },
      {
        type: 'example',
        title: 'Organizing a 64 Kbit SRAM',
        problem: 'A 64 Kbit SRAM is built as a square array of 256 × 256 cells and delivers 8-bit words. How many words does it hold, how many address bits are there, and how are they split between rows and columns?',
        steps: [
          R`Words: 65,536 bits / 8 = 8192 = $2^{13}$, so **13** address bits — it is an 8K × 8 memory.`,
          R`256 rows need $\log_2 256 = $ **8 row address bits** (an 8-to-256 row decoder).`,
          R`Each row holds 256 bits = 256 / 8 = 32 words, so the column multiplexer chooses 1 of 32: **5 column address bits** (8 + 5 = 13 ✓).`,
          'One read lights one word line, all 256 cells of that row reach the sense amplifiers, and 32-to-1 multiplexers (one for each of the 8 output bits) pick the word.',
        ],
        answer: '8K × 8: 13 address bits, 8 for the row and 5 for the column.',
      },
      {
        type: 'sim',
        id: 'memory-array',
        params: { mode: '2d', address: 6 },
        caption: 'The same idea at a size you can watch: 8 words of 4 bits stored as 4 rows of 8 cells. A₂A₁ choose the row, A₀ controls the column multiplexers. Bits of neighboring words are interleaved along the row. One difference from the figure above: here the column multiplexers come *before* the sense amplifiers, so four amplifiers serve all eight columns. Both arrangements are used — small SRAMs often share the amplifiers like this, while a DRAM needs one on every column, because every cell of the row must be restored.',
      },
      { type: 'text', md: '## The one-transistor DRAM cell' },
      {
        type: 'text',
        md:
          R`A DRAM cell throws away the latch. All that is left is a small [[Capacitor|capacitor]] $C_s$ — the **storage node** — and one access transistor between it and the bit line: the **[[1T1C DRAM cell]]**. A charged capacitor ($V_{DD}$) is a 1, an empty one (0 V) a 0. Because the capacitor is built as a deep trench or a tall cylinder above the transistor, a DRAM cell takes a fraction of the area of an SRAM cell.`,
      },
      {
        type: 'figure',
        svg: dramFig(),
        caption: R`The 1T1C DRAM cell. $C_s$ is a few tens of femtofarads; the bit line, shared by hundreds of cells, has a capacitance $C_{BL}$ that is several times larger.`,
      },
      {
        type: 'text',
        md:
          R`Reading is where the price is paid. The capacitor cannot drive anything: it is far smaller than the bit line it must talk to. So the bit line is precharged to **$V_{DD}/2$**, exactly between a 1 and a 0, and left floating. When the word line opens the transistor, the cell and the bit line become one node and **share their charge**. The total charge stays the same, so the common voltage settles at a weighted average — and since $C_{BL}$ is much bigger, it lands only a little away from $V_{DD}/2$:`,
      },
      {
        type: 'formula',
        tex: R`\Delta V = \left(V_{cell} - \frac{V_{DD}}{2}\right) \frac{C_s}{C_s + C_{BL}}`,
        caption: 'Bit-line change after charge sharing',
        where: [
          ['\\Delta V', 'change of the bit-line voltage from $V_{DD}/2$ (positive for a stored 1, negative for a 0)'],
          ['V_{cell}', 'voltage on the storage capacitor before the read'],
          ['V_{DD}/2', 'precharge level of the bit line'],
          ['C_s', 'storage capacitance of the cell'],
          ['C_{BL}', 'capacitance of the bit line'],
        ],
      },
      {
        type: 'example',
        title: 'How big is the signal?',
        problem: R`A DRAM runs at $V_{DD}$ = 1.2 V. A cell of $C_s$ = 24 fF holding a full 1 is read onto a bit line of $C_{BL}$ = 120 fF. What is $\Delta V$? What would it be for a stored 0, and for a 1 that has leaked down to 0.8 V?`,
        steps: [
          R`Precharge level: $V_{DD}/2 = 0.6$ V. Ratio: $\frac{C_s}{C_s + C_{BL}} = \frac{24}{144} = \frac{1}{6}$.`,
          R`Full 1: $\Delta V = (1.2 - 0.6) \cdot \frac{1}{6} = $ **+100 mV**.`,
          R`Stored 0: $\Delta V = (0 - 0.6) \cdot \frac{1}{6} = $ **−100 mV**.`,
          R`Leaked 1 at 0.8 V: $\Delta V = (0.8 - 0.6) \cdot \frac{1}{6} \approx $ **+33 mV** — a third of the signal. Leak a bit more and the sense amplifier can no longer tell it from noise.`,
        ],
        answer: '+100 mV for a 1, −100 mV for a 0, only +33 mV for a 1 that has leaked to 0.8 V.',
      },
      {
        type: 'keys',
        title: 'On the calculator: the full 1 of the example',
        unit: 'V',
        calc: '(1.2-1.2/2)*24e-15/(24e-15+120e-15)',
        caption: R`The f after 24 and 120 is the prefix femto (10⁻¹⁵). The display shows 100 m, that is 100 mV, the +100 mV of the example. Because only the *ratio* of the two capacitances matters, keying 24 and 120 without the prefix gives the same answer. For the leaked 1 change the first 1.2 into 0.8.`,
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes with charge sharing',
        md:
          R`* **Dividing by $C_{BL}$ alone.** The charge spreads over *both* capacitors, so the ratio is $C_s/(C_s + C_{BL})$, not $C_s/C_{BL}$. With 24 fF and 120 fF that is 1/6, not 1/5.` + '\n' +
          R`* **Using the cell voltage instead of the difference.** Only the distance from the precharge level counts: a full 1 at 1.2 V is 0.6 V above $V_{DD}/2$, and that 0.6 V is what gets divided down.` + '\n' +
          R`* **Mixing up the two precharge levels.** SRAM bit lines are precharged to $V_{DD}$ and one of the pair is pulled *down* by the cell. A DRAM bit line is precharged to $V_{DD}/2$, so that a 1 can move it up and a 0 can move it down.` + '\n' +
          R`* **Thinking a bigger bit line gives a bigger signal.** It is the other way around: more cells on a bit line mean a larger $C_{BL}$ and a smaller $\Delta V$. That is why long bit lines are split into short sections, each with its own sense amplifier.`,
      },
      {
        type: 'text',
        md:
          R`Notice what happened to the cell: after charge sharing it sits at the same voltage as the bit line, close to $V_{DD}/2$. Its bit is gone — a **DRAM read is destructive**. The fix is built into every read: the **[[Sense amplifier|sense amplifier]]** amplifies $\Delta V$ until the bit line is at a full 0 or $V_{DD}$, and because the word line is still open, that full level flows back into the cell. Reading a row *restores* the row.` +
          '\n\n' +
          R`And even when nobody reads it, the cell does not keep its charge: tiny leakage currents through the transistor and the junctions drain it within milliseconds to seconds. So every row must be read and restored — **[[Refresh|refreshed]]** — before any of its cells leaks too far. Standard DRAM guarantees retention for **64 ms**, so the memory controller sends refresh commands that work through all rows in that time.`,
      },
      {
        type: 'sim',
        id: 'dram-cell-inside',
        caption: R`One DRAM cell in slow motion (left) and a row of eight leaking cells (right). Press **Read selected cell**: charge sharing gives a small $\Delta V$, the sense amplifier restores a full level. Change $C_{BL}$ and see $\Delta V$ follow the formula. Then switch refresh off, or pick a refresh interval longer than the weakest cell's retention time, and watch the stored 1s turn into errors.`,
      },
      {
        type: 'formula',
        tex: R`t_{REFI} = \frac{t_{ret}}{N_{rows}} \qquad \text{overhead} = \frac{t_{RFC}}{t_{REFI}}`,
        caption: 'Refresh rate and the share of time the memory is busy refreshing',
        where: [
          ['t_{REFI}', 'interval between two refresh commands (one row, or one group of rows, each)'],
          ['t_{ret}', 'guaranteed retention time, e.g. 64 ms'],
          ['N_{rows}', 'number of rows (or row groups) to refresh in that time'],
          ['t_{RFC}', 'time one refresh command keeps the memory busy'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A DRAM must refresh all of its rows within 64 ms and is refreshed in 8192 steps, evenly spread. How many microseconds apart are the refresh commands?',
          answer: 7.8125,
          tolerance: 0.01,
          calc: { expr: '64000/8192', label: '64 ms = 64,000 µs, shared out over 8192 steps' },
          explain: R`$t_{REFI} = 64\text{ ms} / 8192 = $ **7.8 µs**. If each refresh keeps the chip busy for 350 ns, it spends $350 / 7812.5 \approx 4.5\,\%$ of its time refreshing.`,
        },
      },
      { type: 'text', md: '## Addressing a DRAM: RAS, CAS, SDRAM and DDR' },
      {
        type: 'text',
        md:
          'DRAM chips are huge — billions of cells — and their packages are small, so they save pins by sending the address **in two halves over the same pins**. This is **[[RAS/CAS]]** addressing:\n\n' +
          R`1. The row address is put on the pins and latched with $\overline{\text{RAS}}$ (*row address strobe*). The chip opens that row: the word line rises and thousands of sense amplifiers read and restore the whole row. They now hold it — the **row buffer** or *open page*.` + '\n' +
          R`2. The column address follows on the same pins, latched with $\overline{\text{CAS}}$ (*column address strobe*), and selects data from the row buffer.` + '\n' +
          '3. Before another row can be opened, the current one is closed and the bit lines are **precharged** again.\n\n' +
          'Accesses to the row that is already open skip step 1 and are much faster — memory controllers try hard to keep using the open row.\n\n' +
          'Modern chips are **[[SDRAM]]** (synchronous DRAM): instead of strobes they take *commands* (activate, read, write, precharge, refresh) on the edges of a clock, have several independent **banks** that can each hold an open row, and deliver a **burst** of several words per read command. The delay from the read command to the first data is a fixed number of clock cycles, the *CAS latency*. **[[DDR]]** SDRAM (double data rate) transfers data on **both edges** of the clock. A DDR4-3200 module has a 1600 MHz clock and makes 3200 million transfers per second; on its 64-bit (8-byte) bus that is a peak of 3200 × 10⁶ × 8 B = 25.6 GB/s. Each generation lowered the supply voltage: DDR 2.5 V, DDR2 1.8 V, DDR3 1.5 V, DDR4 1.2 V, DDR5 1.1 V.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Latency versus bandwidth',
        md: 'DDR generations multiplied the **bandwidth** (bytes per second once a burst is running), but the time to reach a random new row has stayed at a few tens of nanoseconds for decades: it is set by charge sharing on long bit lines, not by the interface. That is why processors need SRAM caches.',
      },
      { type: 'text', md: '## SRAM, DRAM and flash compared' },
      {
        type: 'table',
        caption: 'Three ways to store a bit (typical figures, rounded)',
        head: ['', 'SRAM', 'DRAM', 'NAND flash'],
        rows: [
          ['Cell', '6 transistors (a latch)', '1 transistor + 1 capacitor', '1 floating-gate transistor, often 3–4 bits per cell'],
          ['Keeps data without power?', 'no', 'no', '**yes**, for years'],
          ['Needs refresh?', 'no', 'yes, every row within 64 ms', 'no'],
          ['Read', '≈ 1 ns (on-chip)', 'tens of ns', 'tens of µs per page'],
          ['Write', 'as fast as a read', 'as fast as a read', 'slow; must erase a whole block first'],
          ['Wear', 'none', 'none', 'about 10³–10⁵ erase cycles'],
          ['Cost per bit', 'highest', 'medium', 'lowest'],
          ['Used for', 'caches, register files, FPGA [[Block RAM|block RAM]]', 'main memory (DDR SDRAM)', 'SSDs, memory cards, phone storage'],
        ],
      },
      {
        type: 'keypoints',
        items: [
          'A 6T SRAM cell is a latch of two inverters plus two access transistors on the word line; it holds its bit as long as the power is on and is read without being disturbed.',
          'SRAM read: precharge both bit lines, open the word line, let the 0 side pull its bit line down a little, and let the sense amplifier resolve the small difference. Write: drivers overpower the cell through the access transistors.',
          'Memories are 2-D arrays: the row address selects a word line, the column address picks one word of the row through a column multiplexer.',
          R`A DRAM cell is one transistor and one tiny capacitor. A read shares its charge with a large bit line: $\Delta V = (V_{cell} - V_{DD}/2) \cdot C_s/(C_s + C_{BL})$, typically around 100 mV.`,
          'A DRAM read is destructive; the sense amplifier restores the row. Leakage forces a refresh of every row within 64 ms — a few percent of the time.',
          'DRAMs take the row and column addresses in turn on the same pins (RAS/CAS); SDRAM adds a clock, banks and bursts; DDR transfers on both clock edges.',
          'SRAM is fast and expensive (caches), DRAM dense and volatile (main memory), flash non-volatile, slow to write and cheapest (storage).',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'How many transistors does a standard SRAM cell have, and what are they for?',
        choices: [
          'Six: four make two cross-coupled inverters, two connect the cell to the bit lines',
          'One transistor and one capacitor',
          'Four: two NAND gates',
          'Six: one per bit of a 6-bit word',
        ],
        answer: 0,
        explain: 'The 6T cell is a latch of two CMOS inverters (2 × 2 transistors) plus two access transistors controlled by the word line.',
      },
      {
        type: 'numeric',
        q: R`A DRAM with $V_{DD}$ = 1.0 V reads a cell of 25 fF holding a full 1 onto a bit line of 225 fF precharged to $V_{DD}/2$. By how many millivolts does the bit line rise?`,
        answer: 50,
        unit: 'mV',
        tolerance: 0.01,
        calc: '(1-0.5)*25/(25+225)',
        explain: R`$\Delta V = (1.0 - 0.5) \cdot \frac{25}{25 + 225} = 0.5 \cdot 0.1 = $ **50 mV**.`,
      },
      {
        type: 'tf',
        q: 'After a DRAM cell has been read, its data is lost unless it is written back.',
        answer: true,
        explain: 'Charge sharing leaves the cell at almost the bit-line voltage. The sense amplifier drives the bit line to a full level and, with the word line still open, recharges the cell — that write-back is part of every DRAM read.',
      },
      {
        type: 'numeric',
        q: 'A DRAM chip must refresh 16,384 rows (one per refresh command) within 64 ms. How many microseconds may pass between two refresh commands?',
        answer: 3.90625,
        tolerance: 0.01,
        calc: { expr: '64000/16384', label: '64 ms = 64,000 µs, shared out over 16,384 rows' },
        explain: R`$64\text{ ms} / 16,384 = 3.906$ µs ≈ **3.9 µs**.`,
      },
      {
        type: 'mcq',
        q: 'During a write, the write drivers must flip an SRAM cell that stores the opposite value. What must be true of the transistor sizes?',
        choices: [
          'The access transistor must be stronger than the PMOS pull-up of the cell',
          'The PMOS pull-up must be stronger than the access transistor',
          'All six transistors must be the same size',
          'The sense amplifier must be weaker than the cell',
        ],
        answer: 0,
        explain: 'The driver pulls the bit line to 0 through the access transistor, while the cell’s PMOS tries to hold the node at 1. The node only falls below the switching point if the access path wins.',
      },
      {
        type: 'order',
        q: 'Put the steps of a DRAM row read in order.',
        items: [
          'Precharge the bit lines to VDD/2',
          'Raise the word line of the row',
          'Charge sharing moves each bit line slightly up or down',
          'Sense amplifiers drive the bit lines to full levels',
          'The full levels flow back into the cells (restore)',
          'Lower the word line and precharge again',
        ],
        explain: 'Precharge, open the row, share charge, amplify, restore through the still-open transistors, close and precharge.',
      },
      {
        type: 'match',
        q: 'Match each memory with the description that fits it best.',
        pairs: [
          ['SRAM', 'fastest, six transistors per bit, used for caches'],
          ['DRAM', 'one capacitor per bit, must be refreshed, used for main memory'],
          ['NAND flash', 'keeps data without power, erased in blocks, used for SSDs'],
        ],
        explain: 'Speed, density and volatility trade against each other: SRAM is fast but large, DRAM dense but leaky, flash non-volatile but slow to write.',
      },
      {
        type: 'numeric',
        q: 'What is the peak transfer rate, in GB/s, of a DDR4-2400 module with a 64-bit data bus? (2400 million transfers per second.)',
        answer: 19.2,
        tolerance: 0.01,
        calc: { expr: '2400e6*8/1e9', label: 'Bytes per second, divided by 10⁹ for GB/s' },
        explain: R`64 bits = 8 bytes per transfer: $2400 \times 10^6 \times 8 = 19.2 \times 10^9$ B/s = **19.2 GB/s**. (The clock is 1200 MHz; data moves on both edges.)`,
      },
      {
        type: 'multi',
        q: 'Which statements about DRAM addressing are true? Select all that apply.',
        choices: [
          'The row and column addresses share the same pins, one after the other',
          'Opening a row reads the whole row into the sense amplifiers',
          'A second access to the already open row is faster than one to a new row',
          'DDR doubles the data rate by doubling the number of address pins',
        ],
        answer: [0, 1, 2],
        explain: 'RAS/CAS multiplexing sends the row, then the column, over the same pins. Activating a row fills the row buffer, so further column accesses to it are fast. DDR doubles the data rate by transferring on both clock edges, not by adding pins.',
      },
      { type: 'gen', exercise: 'dram-charge-sharing' },
    ],
  });
})();
