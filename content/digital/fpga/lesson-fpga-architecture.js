/* HDL & FPGA design — lesson: Inside an FPGA (logic elements, routing, I/O, block RAM, DSP, clocking, configuration) */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.fpgaKit.svg;
  const C = { ink: 'var(--c-ink)', mut: 'var(--c-muted)', acc: 'var(--c-accent)', dig: 'var(--c-digital)', good: 'var(--c-good)', warn: 'var(--c-warn)', field: 'var(--c-field)', an: 'var(--c-analog)', line: 'var(--c-line)' };

  /* One logic element: a 6-input LUT, carry logic, a flip-flop with clock enable and the output multiplexers. */
  function leFig(narrow) {
    if (!narrow) {
      const W = 600, H = 262;
      let s = S.open(W, H, 'A logic element: six inputs feed a 6-input look-up table; its output goes to the carry logic and to a multiplexer that chooses between the plain LUT output and the sum from the carry logic; that signal feeds a D flip-flop with clock enable and set/reset, and an output multiplexer chooses the registered or the combinational value. Carry in enters from the element below and carry out leaves to the element above. Small squares mark configuration bits.');
      // inputs
      ['A', 'B', 'C', 'D', 'E', 'F'].forEach((n, i) => {
        const y = 66 + i * 18;
        s += S.text(26, y + 4, n, { size: 11, anchor: 'end', mono: true, color: C.mut });
        s += S.line([[30, y], [62, y]], { color: C.ink, width: 1.4 });
      });
      s += S.rect(62, 52, 104, 120, { fill: 'var(--c-digital)', opacity: 0.12, color: C.dig });
      s += S.text(114, 100, '6-input LUT', { anchor: 'middle', size: 12, weight: 700, color: C.dig });
      s += S.text(114, 117, '64 memory bits', { anchor: 'middle', size: 10.5, color: C.mut, weight: 500 });
      for (let i = 0; i < 6; i++) s += S.cfg(76 + i * 15, 150, null);
      // LUT out
      s += S.line([[166, 112], [214, 112]], { color: C.ink });
      s += S.dot(196, 112);
      // carry logic
      s += S.rect(214, 92, 74, 76, { fill: 'var(--c-good)', opacity: 0.12, color: C.good });
      s += S.text(251, 124, 'carry', { anchor: 'middle', size: 11.5, weight: 700, color: C.good });
      s += S.text(251, 139, 'mux + XOR', { anchor: 'middle', size: 10, color: C.mut, weight: 500 });
      s += S.path([[251, 246], [251, 168]], { color: C.good, width: 2 });
      s += S.text(258, 240, 'carry in (from below)', { size: 10.5, color: C.good });
      s += S.path([[251, 92], [251, 18]], { color: C.good, width: 2 });
      s += S.text(258, 24, 'carry out (to the element above)', { size: 10.5, color: C.good });
      // mux 1: LUT or sum
      s += S.line([[196, 112], [196, 70], [318, 70]], { color: C.ink, width: 1.4 });
      s += S.line([[288, 130], [318, 130]], { color: C.ink, width: 1.4 });
      s += S.text(300, 145, 'sum', { size: 9.5, anchor: 'middle', color: C.mut });
      s += S.mux(318, 56, 22, 88);
      s += S.cfg(329, 40, null);
      s += S.line([[329, 45], [329, 58]], { color: C.warn, width: 1.2 });
      // flip-flop
      const ff = S.ff(384, 74, 72, 84, { label: 'flip-flop' });
      s += ff.svg;
      s += S.line([[340, 100], [362, 100], [362, ff.d[1]], ff.d], { color: C.ink });
      s += S.dot(362, 100);
      s += S.text(392, 116, 'CE', { size: 10, color: C.acc, weight: 700 });
      s += S.text(392, 132, 'S/R', { size: 10, color: C.mut, weight: 700 });
      s += S.line([[352, 112], [384, 112]], { color: C.acc, width: 1.3 });
      s += S.text(348, 116, 'CE', { size: 10, anchor: 'end', color: C.acc });
      s += S.line([[352, ff.clk[1]], [384, ff.clk[1]]], { color: C.field, width: 1.3 });
      s += S.text(348, ff.clk[1] + 4, 'clk', { size: 10, anchor: 'end', color: C.field });
      // output mux: registered or combinational
      s += S.line([[362, 100], [362, 196], [486, 196], [486, 150], [500, 150]], { color: C.ink, width: 1.4 });
      s += S.line([ff.q, [500, ff.q[1]]], { color: C.ink });
      s += S.mux(500, 70, 22, 96);
      s += S.text(496, 82, 'Q', { size: 9.5, anchor: 'end', color: C.mut });
      s += S.text(478, 190, 'combinational', { size: 9.5, anchor: 'end', color: C.mut });
      s += S.cfg(511, 178, null);
      s += S.line([[511, 164], [511, 173]], { color: C.warn, width: 1.2 });
      s += S.path([[522, 118], [578, 118]], { color: C.ink });
      s += S.text(574, 106, 'to routing', { size: 10.5, anchor: 'end', color: C.mut });
      s += S.cfg(28, 214, null) + S.text(40, 218, '= configuration bit', { size: 10.5, color: C.mut });
      return s + S.close();
    }
    const W = 360, H = 440;
    let s = S.open(W, H, 'A logic element drawn top to bottom: six inputs feed a 6-input LUT; its output goes to the carry logic (carry in from the left, carry out to the right) and to a multiplexer that chooses the LUT output or the sum; a D flip-flop with clock enable follows, and an output multiplexer chooses the registered or the combinational value. Small squares mark configuration bits.');
    ['A', 'B', 'C', 'D', 'E', 'F'].forEach((n, i) => {
      const x = 92 + i * 22;
      s += S.text(x, 16, n, { size: 11, anchor: 'middle', mono: true, color: C.mut });
      s += S.line([[x, 22], [x, 40]], { color: C.ink, width: 1.4 });
    });
    s += S.rect(76, 40, 142, 76, { fill: 'var(--c-digital)', opacity: 0.12, color: C.dig });
    s += S.text(147, 70, '6-input LUT', { anchor: 'middle', size: 12, weight: 700, color: C.dig });
    s += S.text(147, 86, '64 memory bits', { anchor: 'middle', size: 10.5, color: C.mut, weight: 500 });
    for (let i = 0; i < 6; i++) s += S.cfg(100 + i * 18, 102, null);
    s += S.line([[147, 116], [147, 150]], { color: C.ink });
    s += S.dot(147, 132);
    s += S.rect(110, 150, 74, 52, { fill: 'var(--c-good)', opacity: 0.12, color: C.good });
    s += S.text(147, 172, 'carry', { anchor: 'middle', size: 11.5, weight: 700, color: C.good });
    s += S.text(147, 188, 'mux + XOR', { anchor: 'middle', size: 10, color: C.mut, weight: 500 });
    s += S.path([[22, 176], [110, 176]], { color: C.good, width: 2 });
    s += S.text(22, 166, 'carry in', { size: 10.5, color: C.good });
    s += S.path([[184, 176], [340, 176]], { color: C.good, width: 2 });
    s += S.text(338, 166, 'carry out', { size: 10.5, anchor: 'end', color: C.good });
    // mux 1 (pointing down): drawn as a rotated trapezoid
    s += '<polygon points="110,222 184,222 172,240 122,240" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:1.5"/>';
    s += S.line([[147, 132], [232, 132], [232, 212], [166, 212], [166, 222]], { color: C.ink, width: 1.4 });
    s += S.line([[147, 202], [128, 212], [128, 222]], { color: C.ink, width: 1.4 });
    s += S.text(112, 214, 'sum', { size: 9.5, anchor: 'end', color: C.mut });
    s += S.cfg(196, 232, null);
    s += S.line([[147, 240], [147, 270]], { color: C.ink });
    s += S.dot(147, 254);
    const ff = S.ff(110, 270, 74, 70, { label: '' });
    s += ff.svg;
    s += S.text(212, 296, 'flip-flop', { size: 10.5, color: C.mut });
    s += S.text(212, 312, 'CE, clk, S/R', { size: 10, color: C.acc });
    s += S.line([[147, 254], [96, 254], [96, ff.d[1]], ff.d], { color: C.ink, width: 1.4 });
    s += S.line([[60, 312], [110, 312]], { color: C.acc, width: 1.3 }) + S.text(56, 316, 'CE', { size: 10, anchor: 'end', color: C.acc });
    s += S.line([[60, ff.clk[1]], [110, ff.clk[1]]], { color: C.field, width: 1.3 }) + S.text(56, ff.clk[1] + 4, 'clk', { size: 10, anchor: 'end', color: C.field });
    // output mux
    s += S.line([ff.q, [200, ff.q[1]], [200, 362], [166, 362], [166, 370]], { color: C.ink, width: 1.4 });
    s += S.line([[96, 254], [80, 254], [80, 362], [128, 362], [128, 370]], { color: C.ink, width: 1.4 });
    s += '<polygon points="110,370 184,370 172,388 122,388" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:1.5"/>';
    s += S.text(70, 358, 'comb.', { size: 9.5, anchor: 'end', color: C.mut });
    s += S.text(206, 358, 'Q', { size: 9.5, color: C.mut });
    s += S.cfg(196, 380, null);
    s += S.path([[147, 388], [147, 420]], { color: C.ink });
    s += S.text(156, 416, 'to routing', { size: 10.5, color: C.mut });
    s += S.cfg(250, 420, null) + S.text(262, 424, '= config bit', { size: 10.5, color: C.mut });
    return s + S.close();
  }

  /* Routing: logic blocks, connection boxes, switch boxes and one routed net. */
  function routingFig(narrow) {
    const cols = narrow ? 3 : 4, rows = 3;
    const pitch = narrow ? 104 : 118, blk = narrow ? 52 : 58, ox = 34, oy = 34;
    const W = ox * 2 + cols * pitch - (pitch - blk) + 12, H = oy + rows * pitch + (narrow ? 64 : 48);
    let s = S.open(W, H, 'A corner of the routing fabric: a grid of logic blocks with routing channels between them. Connection boxes join block pins to the channel wires; switch boxes join channel wires where channels cross. One highlighted net leaves a logic block, passes through a connection box, three switch boxes and another connection box, and enters a distant logic block.');
    const bx = (c) => ox + c * pitch, by = (r) => oy + r * pitch;
    const gap = (pitch - blk) / 2;
    // channels (two tracks each)
    for (let r = -1; r < rows; r++) {
      const y = by(r) + blk + gap;
      if (r < 0) continue;
      [-5, 5].forEach((d) => (s += S.line([[ox - 18, y + d], [bx(cols - 1) + blk + 18, y + d]], { color: C.line, width: 1.2 })));
    }
    for (let c = 0; c < cols; c++) {
      const x = bx(c) + blk + gap;
      if (c === cols - 1) continue;
      [-5, 5].forEach((d) => (s += S.line([[x + d, oy - 18], [x + d, by(rows - 1) + blk + 18]], { color: C.line, width: 1.2 })));
    }
    // switch boxes at crossings
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) s += S.rect(bx(c) + blk + gap - 12, by(r) + blk + gap - 12, 24, 24, { rx: 4, fill: 'var(--c-warn)', opacity: 0.16, color: C.warn, width: 1.2 });
    // logic blocks with connection boxes
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        s += S.rect(bx(c), by(r), blk, blk, { fill: 'var(--c-digital)', opacity: 0.1, color: C.dig, width: 1.4 });
        s += S.text(bx(c) + blk / 2, by(r) + blk / 2 + 4, 'CLB', { anchor: 'middle', size: 10.5, color: C.dig });
        if (c < cols - 1) s += S.rect(bx(c) + blk + 2, by(r) + blk / 2 - 8, gap - 16, 16, { rx: 3, fill: 'var(--c-field)', opacity: 0.18, color: C.field, width: 1 });
      }
    // the routed net: CLB(0,0) → CB → SB(0,0) → SB(0,1) → SB(1,1)… → CB → CLB(cols-1, 2)
    const sx = (c) => bx(c) + blk + gap, sy = (r) => by(r) + blk + gap;
    const c2 = cols - 2;
    const pts = [[bx(0) + blk, by(0) + blk / 2], [sx(0) - 5, by(0) + blk / 2], [sx(0) - 5, sy(0) - 5], [sx(c2) + 5, sy(0) - 5], [sx(c2) + 5, sy(1) + 5], [sx(c2) + 5, by(2) + blk / 2], [bx(cols - 1), by(2) + blk / 2]];
    s += S.path(pts, { color: C.acc, width: 3 });
    for (let c = 0; c <= c2; c++) s += S.circle(sx(c), sy(0), 4, { fill: C.acc, color: C.acc });
    s += S.circle(sx(c2), sy(1), 4, { fill: C.acc, color: C.acc });
    const ly = oy + rows * pitch - (pitch - blk) + 30;
    s += S.rect(ox, ly - 9, 14, 12, { rx: 3, fill: 'var(--c-warn)', opacity: 0.16, color: C.warn, width: 1.2 }) + S.text(ox + 20, ly + 1, 'switch box', { size: 10.5, color: C.mut });
    s += S.rect(ox + (narrow ? 104 : 120), ly - 9, 14, 12, { rx: 3, fill: 'var(--c-field)', opacity: 0.18, color: C.field, width: 1 }) + S.text(ox + (narrow ? 124 : 140), ly + 1, 'connection box', { size: 10.5, color: C.mut });
    if (narrow) s += S.line([[ox, ly + 20], [ox + 20, ly + 20]], { color: C.acc, width: 3 }) + S.text(ox + 26, ly + 24, 'a routed net: every dot is a switch hop', { size: 10.5, color: C.mut });
    else s += S.line([[ox + 262, ly - 3], [ox + 282, ly - 3]], { color: C.acc, width: 3 }) + S.text(ox + 288, ly + 1, 'routed net (dots = switch hops)', { size: 10.5, color: C.mut });
    return s + S.close();
  }

  /* DDR output: one bit on the rising edge and one on the falling edge. */
  function ddrFig() {
    const W = 360, H = 150;
    let s = S.open(W, H, 'Double data rate: the clock and a data line that changes on every rising and every falling edge, carrying D0 to D7 in four clock periods.');
    const x0 = 64, sw = 34;
    s += S.text(10, 42, 'clk', { size: 11, mono: true, color: C.field });
    s += S.wave(x0, 28, 22, sw, [1, 0, 1, 0, 1, 0, 1, 0], { color: C.field });
    s += S.text(10, 92, 'data', { size: 11, mono: true, color: C.dig });
    s += S.bus(x0, 78, 22, sw, ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7'], { color: C.dig, size: 10 });
    for (let i = 0; i <= 8; i++) s += S.line([[x0 + i * sw, 20], [x0 + i * sw, 108]], { color: C.mut, width: 0.8, dash: '2 3' });
    s += S.text(x0 + 4 * sw, 132, 'two bits per clock period, one per edge', { size: 11, anchor: 'middle', color: C.mut, weight: 500 });
    return s + S.close();
  }

  EL.lesson({
    id: 'fpga-architecture',
    subcategory: 'hdl-fpga',
    title: 'Inside an FPGA: LUTs, flip-flops, block RAM, DSP, PLL',
    summary: 'A guided tour of a modern FPGA: the logic element and its carry chain, slices and the routing fabric, configurable I/O with DDR and SerDes, true dual-port block RAM, DSP blocks, global clocks and PLLs, and how the chip configures itself at power-up.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Describe a logic element — LUT, carry logic, flip-flop and output multiplexers — and why the carry chain makes adders fast',
      'Explain how the routing fabric connects blocks and why routing often dominates the delay',
      'Choose a block RAM configuration, count the blocks a memory needs and predict its read latency',
      R`Use a clock enable instead of a gated clock, and calculate a PLL output frequency from $f_{in}$, N, M and O`,
      'Outline how an SRAM FPGA configures itself, and when an FPGA beats an ASIC or a microcontroller',
    ],
    references: [
      { book: 'merrick', where: 'Chapter 1 (meet the FPGA), Chapter 3 (the look-up table) and Chapter 4 (LUTs and flip-flops on a real FPGA)' },
      { book: 'merrick', where: 'Chapter 9 (FPGA primitives: block RAM, DSP block, PLL) and Chapter 11 (I/O, DDR and SerDes)' },
      { book: 'brown', where: 'Appendix B, section B.10 (implementation details for SPLDs, CPLDs and FPGAs)' },
      { book: 'kleitz', where: 'Chapter 4, Programmable Logic Devices: CPLDs and FPGAs with VHDL Design (4-2 PLD Architecture); Chapter 9, Logic Families and Their Characteristics (9-9 FPGA Electrical Characteristics)' },
      { book: 'maini', where: 'Chapter 9, Programmable Logic Devices (9.7 Complex Programmable Logic Devices to 9.9 Programmable Interconnect Technologies)' },
      { book: 'scherz', where: 'Chapter 14, Programmable Logic (14.2 FPGAs)' },
    ],
    tags: ['FPGA', 'logic element', 'slice', 'carry chain', 'routing', 'switch box', 'I/O block', 'DDR', 'SerDes', 'block RAM', 'DSP', 'PLL', 'clock enable', 'bitstream', 'configuration'],
    blocks: [
      {
        type: 'text',
        md:
          'Picture a city laid out on a perfect grid: identical houses on every block, a few big factories, roads everywhere, and a power station at the edge. Nothing in the city does anything until a planner decides who lives where and which roads connect which houses. An [[FPGA]] is that city, and the bitstream is the plan.\n\n' +
          'In [Programmable logic devices](#lesson-programmable-logic) you met the key idea — a [[Look-up table|look-up table]] stores a truth table — and the overall floor plan of logic blocks, routing, I/O and hard blocks. This lesson walks into each building. Knowing what is inside helps you write HDL that maps well, read the reports the tools give you, and understand why one design runs at 400 MHz and another at 80 MHz.',
      },
      { type: 'text', md: '## The logic element' },
      {
        type: 'text',
        md:
          'The smallest repeated unit is the **logic element** (vendors say *logic cell*, *LE* or *ALM*). In a current mid-range FPGA it holds:\n\n' +
          '* a **6-input LUT** — 64 configuration bits addressed by the inputs. Most families can split it into two 5-input LUTs that share their inputs, so two small functions can live in one element;\n' +
          '* **carry logic** — a multiplexer and an XOR gate wired to the neighboring elements (next section);\n' +
          '* a **D flip-flop** with a [[Clock enable|clock enable]] (CE) and a set/reset input. It can capture the LUT output, the sum from the carry logic, or a signal arriving directly from the routing;\n' +
          '* **output multiplexers** that send the combinational value, the registered value, or both, out to the routing.\n\n' +
          'Every multiplexer select line in the drawing is a configuration bit: the bitstream decides, for each of the hundreds of thousands of elements, which paths are used.',
      },
      {
        type: 'figure',
        svg: leFig(false),
        svgNarrow: leFig(true),
        caption: 'One logic element (simplified). The LUT computes any function of up to six inputs; the carry logic links the element to its neighbors; the flip-flop has a clock enable; small squares are configuration bits that set the multiplexers.',
      },
      { type: 'text', md: '### The carry chain' },
      {
        type: 'text',
        md:
          'An adder built from LUTs alone would pass the carry from bit to bit through a LUT **and the general routing** each time — the [ripple-carry adder](#lesson-fast-adders) at its slowest. So FPGAs add a dedicated [[Carry chain|carry chain]]: a vertical line of carry multiplexers that runs straight from each element to the one above it, with no switches in between.\n\n' +
          'The LUT in each bit computes the **propagate** signal $P_i = A_i \\oplus B_i$; the carry multiplexer passes $C_{in}$ on when $P_i = 1$ and generates a new carry from $A_i$ when $P_i = 0$; the XOR gate forms the sum $S_i = P_i \\oplus C_i$. One bit of carry costs only tens of picoseconds, so a 32-bit add fits comfortably in a few nanoseconds. Synthesis uses the chain automatically for `+`, `-`, comparisons and counters.',
      },
      {
        type: 'example',
        title: 'Why the carry chain matters',
        problem: 'Estimate the carry delay of a 32-bit adder (a) with a dedicated carry chain: 0.30 ns for the first LUT, then 0.05 ns per bit; (b) built from LUTs and general routing: 0.30 ns per LUT plus 0.50 ns of routing for each of the 32 carry stages. (Typical-order numbers.)',
        steps: [
          '(a) The LUTs compute all propagate signals in parallel: 0.30 ns. Then the carry ripples up the chain: $32 \\times 0.05 = 1.60$ ns.',
          '(a) total: $0.30 + 1.60 =$ **1.90 ns**.',
          '(b) Each carry stage costs $0.30 + 0.50 = 0.80$ ns: $32 \\times 0.80 =$ **25.6 ns**.',
          'The chain is about $25.6 / 1.9 \\approx 13$ times faster — the difference between a 40 MHz design and a fast one.',
        ],
        answer: '1.9 ns with the carry chain, 25.6 ns without',
      },
      { type: 'text', md: '## Slices and CLBs' },
      {
        type: 'text',
        md:
          'Logic elements come in groups. A [[Slice|slice]] typically holds four elements, one carry-chain segment and some extra multiplexers that combine LUTs into wider functions (two 6-input LUTs and a multiplexer give any 7-input function, four give an 8-input one). Two slices, or a group of 8–16 elements in other families, form a [[CLB|CLB]] or *logic array block*, which shares one connection to the routing.\n\n' +
          'Two consequences show up in real designs:\n\n' +
          '* **Control sets.** The flip-flops of a slice share their clock, clock-enable and reset wires. Registers with different clocks or enables cannot be packed into the same slice, so a design with hundreds of different enable signals wastes flip-flops.\n' +
          '* **LUTs as memory.** Because a LUT *is* a small RAM, some slices let the design write to their LUTs while running. They become **distributed RAM** (64 bits per LUT) or 32-bit **shift registers** — handy for small buffers and delay lines without spending a block RAM.',
      },
      { type: 'text', md: '## The routing fabric' },
      {
        type: 'text',
        md:
          'Between the blocks run **routing channels** full of wire segments of several lengths: short ones that reach the next block, longer ones that skip four or more blocks, and a few that cross the whole chip. Two kinds of programmable junction connect them:\n\n' +
          '* a [[Connection box|connection box]] joins a block’s input or output pin to some of the wires in the neighboring channel;\n' +
          '* a [[Switch box|switch box]] sits where channels cross and joins wires to wires — straight on, around a corner, or onto a longer segment.\n\n' +
          'Each junction is a pass transistor or a small multiplexer controlled by a configuration bit. Together they form the [[Routing fabric|routing fabric]], and it takes up most of the silicon.',
      },
      {
        type: 'figure',
        svg: routingFig(false),
        svgNarrow: routingFig(true),
        caption: 'Routing fabric (simplified, two tracks per channel). A net leaves one CLB through a connection box, hops through switch boxes and enters another CLB. Every hop adds the resistance and capacitance of a transistor and a wire.',
      },
      {
        type: 'text',
        md:
          '**Why routing delay dominates.** A signal inside a LUT travels a few micrometers; a signal between blocks passes through a chain of switches, each adding resistance and capacitance, and must charge every wire and input pin it is connected to. One LUT costs a few tenths of a nanosecond; a route across a busy region can cost several times that, and a net that drives fifty inputs (high [[Fan-out|fan-out]]) is slower still. In a well-pipelined FPGA design, typically half or more of each register-to-register delay is routing.\n\n' +
          'That is why the placer tries to put connected logic close together, why timing reports list net delays next to LUT delays, and why the same design can gain or lose 20 % of its speed between two runs of the tools. The sim below, from the programmable-logic lesson, lets you route nets by hand and watch the channels fill up.',
      },
      {
        type: 'sim',
        id: 'fpga-lut',
        params: { mode: 'fabric' },
        caption: 'Route a few nets through the fabric. Each lit switch box is a set of configuration bits — and a delay. Route several nets through the same area and watch them detour.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In a fast FPGA design, a register-to-register path has two LUTs on it. Where does most of its delay usually come from?',
          choices: ['The routing between the registers and the LUTs', 'The two LUTs', 'The clock-to-Q delay of the first register', 'The setup time of the second register'],
          answer: 0,
          explain: 'Each LUT costs a few tenths of a nanosecond, but every connection passes through connection boxes, switch boxes and wire segments. Typically half or more of the delay is routing — which is why placement matters so much.',
        },
      },
      { type: 'text', md: '## I/O blocks' },
      {
        type: 'text',
        md:
          'Around the edge sit [[I/O block|I/O blocks]], grouped into **banks** that share a supply voltage. Each one can be set by the bitstream to be an input, an output or both, and to follow one of many [[I/O standard|I/O standards]] — the agreed voltage levels, thresholds and termination of a signal:',
      },
      {
        type: 'table',
        caption: 'Some common I/O standards (not every bank of a device supports every standard)',
        head: ['Standard', 'Kind', 'Typical use'],
        rows: [
          ['LVCMOS 3.3 V, 2.5 V, 1.8 V', 'single-ended, rail-to-rail', 'LEDs, buttons, SPI, slow parallel buses'],
          ['SSTL / HSTL', 'single-ended with a reference voltage and termination', 'DDR memory interfaces'],
          ['LVDS', 'differential pair, about 350 mV swing', 'fast links to ADCs, displays, other FPGAs'],
          ['High-speed transceiver (CML)', 'differential, multi-gigabit', 'PCI Express, Ethernet, video links'],
        ],
      },
      {
        type: 'text',
        md:
          'Each I/O block also contains **input and output flip-flops**. Using them puts the register right at the pin, so the delay between pin and register is short and the same on every build — essential for meeting the timing of an external chip. Options for drive strength, slew rate, pull-up resistors and on-chip termination complete the picture.\n\n' +
          '**DDR I/O.** To move data faster without a faster clock, an I/O block can send or receive a bit on **both** clock edges: [[DDR I/O]] uses two flip-flops, one clocked on each edge, and a multiplexer (or two input flip-flops) at the pin. A 200 MHz clock then carries 400 Mbit/s per pin.',
      },
      { type: 'figure', svg: ddrFig(), caption: 'Double data rate: the data line changes on every clock edge, so each clock period carries two bits.' },
      {
        type: 'text',
        md:
          '**SerDes.** For gigabits per second, a [[SerDes]] (serializer/deserializer) takes a wide word at a modest internal clock and shifts it out one bit at a time at a much higher rate — for example 10 bits at 125 MHz become a 1.25 Gbit/s serial stream — and does the reverse on the receiving side, recovering the clock from the data itself. Dedicated transceivers reach tens of Gbit/s per lane.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 16-bit bus uses DDR I/O with a 250 MHz clock. What is its total data rate?',
          answer: 8e9,
          unit: 'bit/s',
          tolerance: 0.01,
          calc: { expr: '16*2*250e6', label: '16 pins × 2 bits per clock × 250 MHz' },
          explain: 'Each pin carries two bits per clock: $2 \\times 250\\text{ MHz} = 500$ Mbit/s. Sixteen pins carry $16 \\times 500 = 8000$ Mbit/s $= 8$ Gbit/s.',
        },
      },
      { type: 'text', md: '## Block RAM' },
      {
        type: 'text',
        md:
          'Memories bigger than a few hundred bits go into [[Block RAM|block RAM]]: dedicated SRAM blocks of 18 or 36 Kbit (sizes vary by family) placed in columns through the fabric. A typical block is **true dual-port** — two completely independent ports, A and B, each with its own clock, address, data in, data out and write enable. You can write on one side and read on the other, even from two different clock domains, which is exactly what a FIFO needs.\n\n' +
          'Four properties matter when you use them:\n\n' +
          '1. **Width and depth trade off.** The same 18 Kbit block can be 16K × 1, 8K × 2, 4K × 4, 2K × 9, 1K × 18 or 512 × 36. (The ×9, ×18 and ×36 shapes include one extra bit per byte, often used for parity. In several families the widest shape is available only with one write port and one read port.)\n' +
          '2. **Reads are synchronous.** The address is captured at a clock edge and the data appears after it: **one clock of read latency**, two if you switch on the optional output register for a higher clock speed.\n' +
          '3. **Read during write.** When a port writes, its own output can show the new word (*write-first*), the old word (*read-first*) or keep its last value (*no-change*). If the other port reads the same address in the same cycle, the result may be undefined.\n' +
          '4. **Initial contents.** The bitstream can preload every block — a ROM is just a block RAM that is never written.',
      },
      {
        type: 'formula',
        tex: R`N_{blocks} = \left\lceil \frac{\text{width}}{w} \right\rceil \cdot \left\lceil \frac{\text{depth}}{d} \right\rceil`,
        caption: 'Blocks needed for a memory, for one configuration w (bits wide) × d (words deep); try every configuration and keep the smallest',
        where: [
          ['N_{blocks}', 'number of block RAMs'],
          ['w,\\ d', 'width and depth of one block in the chosen configuration'],
          ['\\lceil x \\rceil', 'round up to the next whole number'],
        ],
      },
      {
        type: 'sim',
        id: 'block-ram-port',
        caption: 'Write through port A, read through port B and step the clock. DOUT always lags the address by one edge; try the output register, the three read-during-write modes and a same-address collision.',
      },
      {
        type: 'example',
        title: 'How many block RAMs?',
        problem: 'A design needs a buffer of 3000 words of 12 bits. Using 18 Kbit blocks with the configurations above, how many blocks does it take?',
        steps: [
          '16K × 1: 12 blocks side by side, depth fits → 12 blocks. 8K × 2: 6 blocks.',
          '4K × 4: $\\lceil 12/4 \\rceil = 3$ blocks wide, $\\lceil 3000/4096 \\rceil = 1$ deep → **3 blocks**.',
          '2K × 9: 2 wide × 2 deep = 4. 1K × 18: 1 wide × $\\lceil 3000/1024 \\rceil = 3$ deep → 3. 512 × 36: 1 × 6 = 6.',
          'The minimum is **3 blocks**, either as 4K × 4 (no wasted width) or as 1K × 18 (6 bits of every word unused, plus a small address decoder to pick the block).',
        ],
        answer: '3 blocks of 18 Kbit',
      },
      {
        type: 'text',
        md:
          'You rarely instantiate a block RAM by hand. Describe an array with a **clocked** read, and synthesis *infers* the block. The registered read is the important part: an array read without a clock cannot go into block RAM and ends up in LUTs or registers. Checked with the open-source synthesizer Yosys (0.33): its Xilinx 7-series flow (`synth_xilinx`) maps the listing below to exactly one 18 Kbit block, since 1024 × 16 fits the 1K × 18 shape. Its Lattice ECP5 flow also uses one block, plus a few dozen LUTs and flip-flops so that reading the address that is being written still returns the old word, as the listing says; its iCE40 flow needs four of that family’s smaller 4 Kbit blocks, with the same kind of extra logic.',
      },
      {
        type: 'code',
        caption: 'A 1024 × 16 RAM that synthesis turns into one block RAM. The read is inside the clocked process: one clock of latency. Both versions start with all words at zero, as a block RAM does after configuration.',
        variants: [
          {
            lang: 'vhdl',
            mark: [26],
            code:
              'library ieee;\nuse ieee.std_logic_1164.all;\nuse ieee.numeric_std.all;\n\nentity ram_1k16 is\n  port (\n    clk   : in  std_logic;\n    we    : in  std_logic;\n    waddr : in  unsigned(9 downto 0);\n    din   : in  std_logic_vector(15 downto 0);\n    raddr : in  unsigned(9 downto 0);\n    dout  : out std_logic_vector(15 downto 0)\n  );\nend entity;\n\narchitecture rtl of ram_1k16 is\n  type mem_t is array (0 to 1023) of std_logic_vector(15 downto 0);\n  signal mem : mem_t := (others => (others => \'0\'));\nbegin\n  process (clk)\n  begin\n    if rising_edge(clk) then\n      if we = \'1\' then\n        mem(to_integer(waddr)) <= din;\n      end if;\n      dout <= mem(to_integer(raddr));  -- read is registered: one clock of latency\n    end if;\n  end process;\nend architecture;',
          },
          {
            lang: 'verilog',
            mark: [19],
            code:
              'module ram_1k16 (\n  input  wire        clk,\n  input  wire        we,\n  input  wire [9:0]  waddr,\n  input  wire [15:0] din,\n  input  wire [9:0]  raddr,\n  output reg  [15:0] dout\n);\n  reg [15:0] mem [0:1023];\n  integer i;\n\n  initial                              // contents after configuration: all zeros\n    for (i = 0; i < 1024; i = i + 1)\n      mem[i] = 16\'h0000;\n\n  always @(posedge clk) begin\n    if (we)\n      mem[waddr] <= din;\n    dout <= mem[raddr];  // read is registered: one clock of latency\n  end\nendmodule',
          },
        ],
      },
      { type: 'text', md: '## DSP blocks' },
      {
        type: 'text',
        md:
          'Multiplication is expensive in LUTs: an 18 × 18-bit multiplier built from the fabric needs several hundred 6-input LUTs (about 650 in a Yosys 0.33 run for a Xilinx 7-series part with the DSP blocks switched off) and many levels of logic. A [[DSP slice|DSP block]] does it in hardened silicon. A typical one contains:\n\n' +
          '* a **pre-adder** that can add two inputs before the multiplication — useful for symmetric filters;\n' +
          '* a **multiplier** of about 18 × 18 to 27 × 18 bits;\n' +
          '* a wide **adder/accumulator** (often 48 bits) after it, so the block computes multiply–accumulate in one go;\n' +
          '* optional **pipeline registers** between the stages, and cascade connections to the neighboring DSP block.',
      },
      {
        type: 'formula',
        tex: R`P \leftarrow P + (A + D) \cdot B`,
        caption: 'The multiply–accumulate (MAC) a DSP block performs every clock: pre-add, multiply, accumulate',
        where: [
          ['A,\\ D', 'pre-adder inputs'],
          ['B', 'multiplier input (e.g. a filter coefficient)'],
          ['P', 'accumulator register, much wider than the product'],
        ],
      },
      {
        type: 'text',
        md:
          'The wide accumulator exists so that sums do not overflow. Two 18-bit signed numbers give a 36-bit product; a 48-bit accumulator has 12 bits to spare and can add $2^{12} = 4096$ worst-case products before it can overflow — enough for a 4096-tap filter. The pipeline registers matter just as much: with all of them switched on the block runs at its full rated speed, at the price of a few clocks of latency. Write `p <= p + a * b;` in a clocked process and synthesis uses the DSP block and its registers for you.',
      },
      { type: 'text', md: '## Clocking: global networks, clock enables and PLLs' },
      {
        type: 'text',
        md:
          'A clock reaches thousands of flip-flops and must arrive at all of them at almost the same moment. FPGAs therefore have a separate [[Global clock network|global clock network]]: dedicated buffers and balanced trees of wire that reach every region with very small [[Clock skew|skew]]. There are only a limited number of them — a few dozen global and some regional clocks — so a design should use few clocks.\n\n' +
          'That leads to a rule that surprises software engineers: **do not gate or divide clocks in logic.** If part of the design must run at one quarter of the rate, keep the same clock and give those registers a **clock enable** that is high one cycle in four.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Gated or divided clock — avoid',
            md: '`clk_slow <= clk and en;` or a counter bit used as a clock.\n\n* The new clock leaves the global network and travels on general routing: large, unpredictable skew.\n* A glitch on `en` is a spurious clock edge.\n* Signals between the two "clocks" become a clock-domain crossing the tools cannot easily check.',
          },
          {
            title: 'Clock enable — use',
            md: 'Same `clk` everywhere; `if tick = \'1\' then …` inside the clocked process.\n\n* The flip-flops’ dedicated CE input does the work, no extra logic on the clock.\n* One clock domain: timing analysis covers every path.\n* A glitch on `tick` between edges is harmless — it is only sampled at the edge.',
          },
        ],
      },
      {
        type: 'code',
        caption: 'A counter that advances once every eight clocks, with a clock enable instead of a divided clock.',
        variants: [
          {
            lang: 'vhdl',
            mark: [26, 27],
            code:
              'library ieee;\nuse ieee.std_logic_1164.all;\nuse ieee.numeric_std.all;\n\nentity slow_count is\n  port (\n    clk   : in  std_logic;\n    count : out unsigned(7 downto 0)\n  );\nend entity;\n\narchitecture rtl of slow_count is\n  signal prescale : unsigned(2 downto 0) := (others => \'0\');\n  signal tick     : std_logic := \'0\';\n  signal cnt      : unsigned(7 downto 0) := (others => \'0\');\nbegin\n  process (clk)\n  begin\n    if rising_edge(clk) then\n      prescale <= prescale + 1;\n      if prescale = 7 then\n        tick <= \'1\';                 -- high for one clock in every eight\n      else\n        tick <= \'0\';\n      end if;\n      if tick = \'1\' then             -- clock enable: same clock, fewer updates\n        cnt <= cnt + 1;\n      end if;\n    end if;\n  end process;\n  count <= cnt;\nend architecture;',
          },
          {
            lang: 'verilog',
            mark: [11, 12],
            code:
              'module slow_count (\n  input  wire       clk,\n  output reg  [7:0] count = 8\'d0\n);\n  reg [2:0] prescale = 3\'d0;\n  reg       tick     = 1\'b0;\n\n  always @(posedge clk) begin\n    prescale <= prescale + 3\'d1;\n    tick     <= (prescale == 3\'d7);  // high for one clock in every eight\n    if (tick)                         // clock enable: same clock, fewer updates\n      count <= count + 8\'d1;\n  end\nendmodule',
          },
        ],
      },
      {
        type: 'text',
        md:
          'When you genuinely need a different frequency — a 100 MHz system clock from a 25 MHz crystal, a pixel clock, a fast clock for DDR I/O — you use a [[PLL|PLL]] (phase-locked loop). It **multiplies** frequency, which logic cannot do. Inside:\n\n' +
          '* an input divider ÷N sets the reference frequency $f_{in}/N$;\n' +
          '* a [[Phase detector|phase-frequency detector]] compares that reference with the feedback signal and outputs *up* or *down* pulses;\n' +
          '* a charge pump and **loop filter** turn the pulses into a smooth control voltage;\n' +
          '* a [[VCO]] (voltage-controlled oscillator) runs at a frequency set by that voltage, typically somewhere from several hundred MHz to over a GHz;\n' +
          '* a feedback divider ÷M brings the VCO frequency back down to the reference for comparison, and output dividers ÷O give the clocks you use.\n\n' +
          'The loop settles when the divided VCO matches the reference in frequency **and** phase — the PLL is then *locked*. So the VCO must run at M times the reference:',
      },
      {
        type: 'formula',
        tex: R`f_{PFD} = \frac{f_{in}}{N} \qquad f_{VCO} = f_{in} \cdot \frac{M}{N} \qquad f_{out} = f_{in} \cdot \frac{M}{N \cdot O}`,
        caption: 'Frequencies in a PLL; each must stay inside the range the device allows',
        where: [
          ['f_{in}', 'input (reference) clock frequency'],
          ['N', 'input divider'],
          ['M', 'feedback divider: the multiplication factor'],
          ['O', 'output divider (one per output clock)'],
          ['f_{PFD}', 'frequency at the phase detector'],
          ['f_{VCO}', 'oscillator frequency'],
        ],
      },
      {
        type: 'sim',
        id: 'pll-lock',
        caption: 'A PLL locking after power-up. Watch the phase detector push the control voltage until the divided VCO lines up with the reference. Change N, M and O, and try a setting that pushes the VCO out of its range.',
      },
      {
        type: 'example',
        title: 'Two clocks from one crystal',
        problem: 'A board has a 25 MHz oscillator. The design needs 100 MHz for its logic and 40 MHz for a display. The example device allows a phase-detector frequency of 10–100 MHz and a VCO range of 600–1200 MHz. Choose N, M and the two output dividers.',
        steps: [
          'Both outputs must divide the VCO frequency exactly: $f_{VCO}$ must be a common multiple of 100 and 40 MHz, i.e. a multiple of 200 MHz, inside 600–1200 MHz: 600, 800, 1000 or 1200 MHz.',
          'Choose $N = 1$: $f_{PFD} = 25$ MHz (inside 10–100). Then $M = f_{VCO}/25$. For 1000 MHz, $M = 40$.',
          '$O_1 = 1000/100 =$ **10** gives 100 MHz; $O_2 = 1000/40 =$ **25** gives 40 MHz.',
          'Check: $f_{out} = 25 \\cdot 40 / (1 \\cdot 10) = 100$ MHz and $25 \\cdot 40 / (1 \\cdot 25) = 40$ MHz.',
        ],
        answer: 'N = 1, M = 40 (VCO 1000 MHz), O = 10 for 100 MHz and O = 25 for 40 MHz',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'More than frequency',
        md: 'A PLL can also shift the phase of an output (to center a sampling clock in a data eye), remove the delay of the clock tree by putting it inside the feedback loop, and clean up jitter. Until its **locked** output goes high, its clocks are not trustworthy — hold the logic in reset until then.',
      },
      { type: 'text', md: '## Configuration: waking up' },
      {
        type: 'text',
        md:
          'Most FPGAs keep their configuration in **SRAM** cells — fast and built in the same process as the logic, but volatile. Every power-up therefore starts with configuration:',
      },
      {
        type: 'steps',
        title: 'Power-up of an SRAM-based FPGA',
        items: [
          { title: 'Power-on reset', md: 'The supplies come up; the chip clears its configuration memory and holds all user I/O pins inactive.' },
          { title: 'Load the bitstream', md: 'The FPGA reads the [[Bitstream|bitstream]] — typically from a small SPI flash next to it, or from a processor or a JTAG cable — and writes it into the configuration cells: LUT contents, routing switches, I/O settings, block RAM initial contents.' },
          { title: 'Check', md: 'A CRC over the data catches a corrupted image; encrypted bitstreams are decrypted on the fly.' },
          { title: 'Start up', md: 'The global reset is released, flip-flops take their initial values, clocks start and the I/O pins are enabled. A DONE pin goes high: the design is running.' },
        ],
      },
      {
        type: 'example',
        title: 'How long does it take?',
        problem: 'A bitstream of 32 Mbit is read from a quad-SPI flash (4 data lines) at 50 MHz. How long does configuration take, ignoring overheads?',
        steps: [
          'Data rate: $4\\text{ bits} \\times 50\\text{ MHz} = 200$ Mbit/s.',
          'Time: $32\\text{ Mbit} / 200\\text{ Mbit/s} =$ **0.16 s**.',
          'For a board that must respond within a few milliseconds of power-up, this matters — one reason to choose a flash-based FPGA.',
        ],
        answer: '0.16 s',
      },
      {
        type: 'text',
        md:
          '**Flash-based FPGAs** store their configuration in non-volatile cells on the chip itself. They are *instant-on*, use less standby power and keep no bitstream on an external chip where it could be read, but they are smaller and slower than the largest SRAM devices. (Older *antifuse* devices were programmed once, permanently — still used where radiation could upset SRAM cells.)',
      },
      { type: 'text', md: '## FPGA, ASIC or microcontroller?' },
      {
        type: 'text',
        md:
          'The [earlier comparison](#lesson-programmable-logic) set out the trade-offs. Two numbers make them concrete. Because every function passes through LUTs and programmable switches, the same logic in an FPGA is typically **several times slower**, takes **an order of magnitude or more silicon area**, and uses more power than in an [[ASIC]]. In return there is no mask set to pay for and the design can change after shipping. A microcontroller is cheaper still, but does one thing at a time; an FPGA does thousands of things at once with exact, cycle-level timing.',
      },
      {
        type: 'example',
        title: 'Where does the ASIC become cheaper?',
        problem: 'An ASIC costs \\$2,000,000 in design and mask charges (NRE) and \\$3 per chip. An FPGA solution costs \\$50,000 in development and \\$40 per chip. Above what volume is the ASIC cheaper?',
        steps: [
          'Total cost: ASIC $= 2,000,000 + 3N$; FPGA $= 50,000 + 40N$.',
          'Equal when $2,000,000 + 3N = 50,000 + 40N$, so $37N = 1,950,000$.',
          '$N \\approx$ **52,700 units**. Below that the FPGA is cheaper — and available a year earlier.',
        ],
        answer: 'About 52,700 units',
      },
      {
        type: 'keypoints',
        items: [
          'A logic element = 6-input LUT + carry logic + flip-flop with clock enable + output multiplexers; every multiplexer is set by configuration bits.',
          'The dedicated carry chain makes adders, counters and comparators fast — tens of picoseconds per bit instead of a LUT and a route per bit.',
          'Slices group elements and share clock, enable and reset; LUTs can also act as distributed RAM and shift registers.',
          'Routing = wire segments + connection boxes + switch boxes. It takes most of the area and often most of the delay.',
          'I/O blocks support many I/O standards, have flip-flops at the pin, and offer DDR I/O and SerDes for higher data rates.',
          R`Block RAM is true dual-port with selectable width × depth; reads are synchronous (one clock of latency); count blocks with $\lceil \text{width}/w \rceil \cdot \lceil \text{depth}/d \rceil$.`,
          'DSP blocks do pre-add, multiply and accumulate with pipeline registers.',
          R`Use global clocks and clock enables, never gated clocks; a PLL makes new frequencies: $f_{out} = f_{in} M / (N O)$.`,
          'SRAM FPGAs load their bitstream at every power-up; flash FPGAs are instant-on.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What does the dedicated carry chain between logic elements provide?',
        choices: [
          'A fast path for carries from bit to bit that bypasses the general routing',
          'Extra LUT inputs for wide functions',
          'A second clock network for arithmetic',
          'Storage for the carry flag of a processor',
        ],
        answer: 0,
        explain: 'The carry multiplexers of neighboring elements are wired directly to each other, so a carry costs tens of picoseconds per bit instead of a LUT plus a trip through the routing.',
      },
      {
        type: 'numeric',
        q: 'A 24-bit counter uses the carry chain: 0.25 ns for the first LUT, then 0.04 ns per bit of carry. Estimate the carry delay through all 24 bits.',
        answer: 1.21,
        unit: 'ns',
        tolerance: 0.02,
        calc: '0.25+24*0.04',
        explain: '$0.25 + 24 \\times 0.04 = 0.25 + 0.96 = 1.21$ ns.',
      },
      {
        type: 'mcq',
        q: 'Part of a design must update only once every 4 clock cycles. What is the recommended way?',
        choices: [
          'Keep the same clock and drive those registers’ clock enable high one cycle in four',
          'Divide the clock by 4 with a counter and use the counter bit as their clock',
          'AND the clock with an enable signal',
          'Use a PLL to make a separate clock four times slower',
        ],
        answer: 0,
        explain: 'A clock enable keeps one clock domain on the low-skew global network, uses the flip-flops’ dedicated CE input and is fully covered by timing analysis. Divided and gated clocks travel on general routing and create a new clock domain. A PLL would work, but creates an unnecessary clock-domain crossing.',
      },
      {
        type: 'numeric',
        q: 'A PLL has $f_{in} = 50$ MHz, $N = 2$, $M = 36$ and $O = 9$. What is $f_{out}$?',
        answer: 100e6,
        unit: 'Hz',
        tolerance: 0.005,
        calc: { expr: '50e6/2*36/9', label: '$f_{in} / N \\cdot M / O$' },
        explain: '$f_{PFD} = 50/2 = 25$ MHz, $f_{VCO} = 25 \\times 36 = 900$ MHz, $f_{out} = 900/9 = 100$ MHz.',
      },
      {
        type: 'numeric',
        q: 'How many 18 Kbit block RAMs (configurations 16K × 1 … 512 × 36) does a 2048 × 36 memory need?',
        answer: 4,
        tolerance: 0,
        calc: { expr: '2048*36/(18*1024)', label: 'Bits needed / 18 Kbit per block', round: 'up' },
        explain: '512 × 36 needs 1 wide × 4 deep; 1K × 18 needs 2 × 2; 2K × 9 needs 4 × 1 — all **4** blocks. It holds $2048 \\times 36 = 73,728$ bits, exactly four full blocks of 18,432 bits.',
      },
      {
        type: 'tf',
        q: 'A block RAM returns the data for an address in the same clock cycle the address is applied, like a combinational read.',
        answer: false,
        explain: 'Block RAM reads are synchronous: the address is captured at a clock edge and the data appears after that edge — one clock of latency, two with the output register.',
      },
      {
        type: 'multi',
        q: 'Which of these are set by the bitstream of an SRAM FPGA? Select all that apply.',
        choices: [
          'The contents of every LUT',
          'Which routing switches are on',
          'The I/O standard of each pin',
          'The initial contents of a block RAM',
          'The data a block RAM holds after an hour of running',
        ],
        answer: [0, 1, 2, 3],
        explain: 'Configuration sets the structure and the initial state. What the RAM holds later depends on what the running design writes into it.',
      },
      {
        type: 'match',
        q: 'Match each I/O feature with what it is for.',
        pairs: [
          ['LVDS', 'differential pair for fast point-to-point links'],
          ['SSTL', 'interfacing to DDR memory'],
          ['DDR I/O', 'two bits per clock, one on each edge'],
          ['SerDes', 'turning a wide word into a multi-gigabit serial stream'],
        ],
        explain: 'I/O standards set the electrical levels; DDR I/O and SerDes raise the data rate per pin.',
      },
      {
        type: 'order',
        q: 'Put the power-up of an SRAM-based FPGA in order.',
        items: [
          'Supplies rise; configuration memory is cleared and the user pins are held inactive',
          'The bitstream is read from the external flash',
          'A CRC check confirms the data is intact',
          'Global reset is released and the I/O pins are enabled',
          'The DONE pin goes high and the design runs',
        ],
        explain: 'Configuration must complete and be verified before the design is allowed to drive any pin.',
      },
      { type: 'gen', exercise: 'pll-output-frequency' },
    ],
  });
})();
