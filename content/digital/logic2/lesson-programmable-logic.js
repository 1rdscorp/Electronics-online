/* Digital → Implementation technology — lesson: PLAs, CPLDs and FPGAs */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.logic2Kit.svg;

  /* CPLD: four PAL-like function blocks with macrocells around a programmable interconnect matrix. */
  function cpldFig(nar) {
    const W = nar ? 340 : 540;
    const H = nar ? 292 : 236;
    let s = S.open(W, H, 'A CPLD: four function blocks, each with an AND array and a column of macrocells, connected through a central programmable interconnect matrix, with I/O pins on the outside');
    const fb = (x, y, w, h, name, ioLeft) => {
      let t = S.rect(x, y, w, h, { fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1.6 });
      t += S.text(x + 8, y + 16, name, { size: 11.5, weight: 700 });
      const ax = ioLeft ? x + w - 88 : x + 10;
      const ch = h - 44; // the column of cells leaves room for its label inside the block
      t += S.rect(ax, y + 24, 46, ch, { fill: 'none', color: 'var(--c-accent)', dash: '3 3', rx: 3 });
      t += S.text(ax + 23, y + 24 + ch / 2 + 4, 'AND', { anchor: 'middle', size: 10, weight: 700, color: 'var(--c-accent)' });
      const mx = ioLeft ? x + w - 36 : x + 62;
      for (let k = 0; k < 4; k++) {
        t += S.rect(mx, y + 24 + k * (ch / 4), 26, ch / 4 - 3, { rx: 2, fill: 'var(--c-panel)', color: 'var(--c-ink)', width: 1 });
      }
      t += ioLeft
        ? S.text(x + w - 6, y + h - 8, 'macrocells', { anchor: 'end', size: 9.5, color: 'var(--c-muted)' })
        : S.text(mx + 13, y + h - 8, 'macrocells', { anchor: 'middle', size: 9.5, color: 'var(--c-muted)' });
      // I/O pins on the outer edge
      for (let k = 0; k < 4; k++) {
        const py = y + 24 + (k + 0.5) * (ch / 4);
        const px = ioLeft ? x - 12 : x + w + 2;
        t += S.rect(px, py - 4, 10, 8, { rx: 1, fill: 'var(--c-ink)', color: 'var(--c-ink)', width: 1 });
      }
      return t;
    };
    if (!nar) {
      s += fb(28, 16, 170, 92, 'Function block 1', true);
      s += fb(28, 126, 170, 92, 'Function block 2', true);
      s += fb(342, 16, 170, 92, 'Function block 3', false);
      s += fb(342, 126, 170, 92, 'Function block 4', false);
      s += S.rect(222, 16, 96, 202, { fill: 'var(--c-panel)', color: 'var(--c-accent)', width: 1.8 });
      ['programmable', 'interconnect', 'matrix'].forEach((t, i) => (s += S.text(270, 102 + i * 15, t, { anchor: 'middle', size: 11, weight: 700, color: 'var(--c-accent)' })));
      [62, 172].forEach((y) => {
        s += S.arrow(198, y - 8, 222, y - 8, { color: 'var(--c-accent)', head: 6 });
        s += S.arrow(222, y + 8, 198, y + 8, { color: 'var(--c-accent)', head: 6 });
        s += S.arrow(318, y - 8, 342, y - 8, { color: 'var(--c-accent)', head: 6 });
        s += S.arrow(342, y + 8, 318, y + 8, { color: 'var(--c-accent)', head: 6 });
      });
      s += S.text(14, 120, 'I/O', { anchor: 'middle', size: 10, color: 'var(--c-muted)', weight: 700 });
      s += S.text(528, 120, 'I/O', { anchor: 'middle', size: 10, color: 'var(--c-muted)', weight: 700 });
    } else {
      s += fb(16, 10, 148, 96, 'Block 1', true);
      s += fb(178, 10, 148, 96, 'Block 3', false);
      s += fb(16, 186, 148, 96, 'Block 2', true);
      s += fb(178, 186, 148, 96, 'Block 4', false);
      s += S.rect(16, 126, 310, 40, { fill: 'var(--c-panel)', color: 'var(--c-accent)', width: 1.8 });
      s += S.text(171, 150, 'programmable interconnect matrix', { anchor: 'middle', size: 11, weight: 700, color: 'var(--c-accent)' });
      [90, 252].forEach((x) => {
        s += S.arrow(x - 8, 108, x - 8, 126, { color: 'var(--c-accent)', head: 5 });
        s += S.arrow(x + 8, 126, x + 8, 108, { color: 'var(--c-accent)', head: 5 });
        s += S.arrow(x - 8, 166, x - 8, 184, { color: 'var(--c-accent)', head: 5 });
        s += S.arrow(x + 8, 184, x + 8, 166, { color: 'var(--c-accent)', head: 5 });
      });
    }
    return s + S.close();
  }

  /* FPGA floor plan: columns of logic blocks, block RAM and DSP slices inside a ring of I/O blocks. */
  function fpgaFig(nar) {
    const cols = nar ? ['clb', 'clb', 'ram', 'clb', 'dsp', 'clb'] : ['clb', 'clb', 'ram', 'clb', 'clb', 'dsp', 'clb', 'clb', 'ram', 'clb'];
    const rows = 5;
    const cw = 40;
    const ch = 30;
    const gap = 8;
    const ox = 34;
    const oy = 30;
    const gw = cols.length * (cw + gap) - gap;
    const gh = rows * (ch + gap) - gap;
    const W = gw + 2 * ox;
    const H = gh + 2 * oy + 34;
    let s = S.open(W, H, 'Floor plan of an FPGA: a grid of configurable logic blocks with columns of block RAM and DSP slices, surrounded by a ring of I/O blocks');
    // I/O ring
    s += S.rect(10, 8, W - 20, gh + 2 * oy - 16, { fill: 'none', color: 'var(--c-line)', width: 1.4 });
    for (let x = ox; x < W - ox; x += 22) {
      s += S.rect(x, 12, 12, 10, { rx: 2, fill: 'var(--c-warn)', color: 'var(--c-warn)', width: 1 });
      s += S.rect(x, gh + 2 * oy - 22, 12, 10, { rx: 2, fill: 'var(--c-warn)', color: 'var(--c-warn)', width: 1 });
    }
    for (let y = oy; y < oy + gh; y += 22) {
      s += S.rect(14, y, 10, 12, { rx: 2, fill: 'var(--c-warn)', color: 'var(--c-warn)', width: 1 });
      s += S.rect(W - 24, y, 10, 12, { rx: 2, fill: 'var(--c-warn)', color: 'var(--c-warn)', width: 1 });
    }
    const style = {
      clb: { fill: 'var(--c-panel)', color: 'var(--c-ink)', label: 'CLB' },
      ram: { fill: 'var(--c-accent)', color: 'var(--c-accent)', label: 'RAM' },
      dsp: { fill: 'var(--c-good)', color: 'var(--c-good)', label: 'DSP' },
    };
    cols.forEach((k, ci) => {
      const x = ox + ci * (cw + gap);
      if (k === 'clb') {
        for (let r = 0; r < rows; r++) {
          const y = oy + r * (ch + gap);
          s += S.rect(x, y, cw, ch, { rx: 4, fill: style.clb.fill, color: style.clb.color, width: 1.2 });
          s += S.text(x + cw / 2, y + ch / 2 + 4, 'CLB', { anchor: 'middle', size: 9.5, color: 'var(--c-muted)', weight: 600 });
        }
      } else {
        // tall hard blocks spanning two rows
        for (let r = 0; r + 1 < rows; r += 2) {
          const y = oy + r * (ch + gap);
          s += S.rect(x, y, cw, 2 * ch + gap, { rx: 4, fill: style[k].fill, color: style[k].color, width: 1.2 });
          s += S.text(x + cw / 2, y + ch + gap / 2 + 4, style[k].label, { anchor: 'middle', size: 10, color: 'var(--c-panel)', weight: 700 });
        }
        const y = oy + 4 * (ch + gap);
        s += S.rect(x, y, cw, ch, { rx: 4, fill: style[k].fill, color: style[k].color, width: 1.2 });
      }
    });
    // routing hint: faint channel lines
    for (let ci = 1; ci < cols.length; ci++) {
      const x = ox + ci * (cw + gap) - gap / 2;
      s += S.line(x, oy - 4, x, oy + gh + 4, { color: 'var(--c-muted)', width: 0.8, dash: '2 3' });
    }
    // legend
    const ly = H - 14;
    const items = [['var(--c-panel)', 'var(--c-ink)', 'logic block (LUTs + FFs)'], ['var(--c-accent)', 'var(--c-accent)', 'block RAM'], ['var(--c-good)', 'var(--c-good)', 'DSP'], ['var(--c-warn)', 'var(--c-warn)', 'I/O']];
    let lx = 14;
    items.forEach(([f, c, t]) => {
      s += S.rect(lx, ly - 9, 12, 12, { rx: 2, fill: f, color: c, width: 1.2 });
      s += S.text(lx + 17, ly + 1, t, { size: 10.5, color: 'var(--c-muted)', weight: 600 });
      lx += 30 + t.length * 5.6;
    });
    return s + S.close();
  }

  EL.lesson({
    id: 'programmable-logic',
    subcategory: 'logic-families',
    title: 'PLAs, CPLDs and FPGAs',
    summary: 'Logic you can rewire without a soldering iron: PLA and PAL arrays that implement sums of products, CPLDs built from macrocells, and FPGAs whose look-up tables are tiny memories holding truth tables — plus the bitstream, the design flow and when to choose an FPGA, a microcontroller or an ASIC.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain why programmable logic replaced boards full of fixed-function chips',
      'Program a PLA or a PAL from sum-of-products expressions and explain how the two differ',
      'Describe a CPLD with macrocells and the parts of an FPGA: LUTs, flip-flops, CLBs, routing, I/O blocks, block RAM and DSP slices',
      'Work out the contents of a look-up table and explain how an SRAM bitstream configures an FPGA',
      'Outline the FPGA design flow and choose between an FPGA, a microcontroller and an ASIC for a task',
    ],
    references: [
      { book: 'brown', where: 'Appendix B, sections B.6 Programmable Logic Devices (B.6.1 PLA, B.6.2 PAL, B.6.3 Programming of PLAs and PALs, B.6.4 CPLDs, B.6.5 FPGAs), B.7 Custom Chips, Standard Cells, and Gate Arrays and B.10 Implementation Details for SPLDs, CPLDs, and FPGAs' },
      { book: 'brown', where: 'Chapter 10, sections 10.1 Synthesis and 10.2 Physical Design (placement, routing, timing analysis)' },
      { book: 'mano', where: 'Chapter 5, section 5-2 Programmable Implementation Technologies (read-only memory, PLA, PAL devices, field-programmable gate array)' },
      { book: 'hwang', where: 'Chapter 5, sections 5.7 Using PLAs to Implement a Function, 5.8 Using PALs to Implement a Function, 5.9 Complex Programmable Logic Device (CPLD) and 5.10 Field Programmable Gate Array (FPGA)' },
      { book: 'merrick', where: 'Chapter 1, Meet the FPGA (FPGAs vs. microcontrollers vs. ASICs); Chapter 3, Boolean Algebra and the Look-Up Table; Chapter 7, Synthesis, Place and Route, and Crossing Clock Domains; Chapter 9, Useful FPGA Primitives (block RAM, DSP blocks)' },
      { book: 'kleitz', where: 'Chapter 4, Programmable Logic Devices: CPLDs and FPGAs with VHDL Design (4-1 PLD Design Flow, 4-2 PLD Architecture, 4-5 FPGA Applications)' },
      { book: 'maini', where: 'Chapter 9, Programmable Logic Devices (9.1 to 9.10)' },
      { book: 'sarkar', where: 'Chapter 6, Application (6.15 Programmable Logic Array)' },
      { book: 'scherz', where: 'Chapter 14, Programmable Logic (14.1 Programmable Logic, 14.2 FPGAs)' },
    ],
    tags: ['programmable logic', 'PLA', 'PAL', 'GAL', 'CPLD', 'macrocell', 'FPGA', 'LUT', 'CLB', 'bitstream', 'synthesis', 'place and route', 'ASIC'],
    blocks: [
      {
        type: 'text',
        md:
          'Open a computer from around 1980 and you find a board covered with dozens of small logic chips — gates, flip-flops, multiplexers — joined by copper traces. Every change to the logic meant cutting traces and soldering wires. **[[Programmable logic device|Programmable logic]]** puts a large amount of *uncommitted* logic and a large number of *switchable* connections into one chip. You decide what it does by programming those switches, and you can usually change your mind later.\n\n' +
          'Think of it as a breadboard inside a chip: the components are already there, and instead of pushing wires into holes you load a pattern of bits that says which connections exist. This lesson goes from the simplest such chips, which implement a [[Sum of products|sum of products]] directly, to [[FPGA|FPGAs]] with millions of logic cells.',
      },
      { type: 'text', md: '## PLA and PAL: sums of products in silicon' },
      {
        type: 'text',
        md:
          'Every Boolean function can be written as a sum of products, so a chip that offers **AND gates followed by OR gates** with programmable connections can implement any function — as long as it has enough of them. In a **[[PLA|programmable logic array]]** (PLA):\n\n' +
          '* every input enters as a true and a complemented line;\n' +
          '* the **AND plane** is a grid where each horizontal *product line* can be connected to any of these input lines — the connections chosen form one product term;\n' +
          '* the **OR plane** is a second grid where each output can be connected to any of the product lines.\n\n' +
          'In drawings a cross (×) marks a connection that is made. In early devices every crosspoint was a tiny fuse, and programming meant blowing the fuses that were *not* wanted; later devices use EEPROM or flash cells that can be erased and reprogrammed.',
      },
      {
        type: 'sim',
        id: 'pla-array',
        params: { mode: 'pla', preset: 'fa' },
        caption: 'A PLA with 3 inputs, 8 product terms and 2 outputs, programmed as a full adder (F1 = sum, F2 = carry). Click crosspoints to change the connections and watch the expressions and the truth table update. Load the shared-term example, then switch to PAL and compare how many products each needs.',
      },
      {
        type: 'text',
        md:
          'Two programmable planes make a PLA flexible but also slow and large. The **[[PAL]]** (programmable array logic) keeps the programmable AND plane but **fixes the OR plane**: each output is wired to its own small group of product terms. A PAL is faster and cheaper, but a product that two outputs need must be programmed twice, and no output can use more products than its group has.\n\n' +
          'Practical PALs, and their erasable successors called GALs, add a **[[Macrocell|macrocell]]** after each OR gate: a [[Flip-flop|flip-flop]] that can be used or bypassed, a choice of output polarity and an output enable. With registered outputs fed back into the AND plane, one small chip could hold a complete state machine. For years such chips were the standard “glue logic” between processors, memories and peripherals.',
      },
      {
        type: 'formula',
        tex: R`N_{PLA} = 2n \cdot p + p \cdot m \qquad\qquad N_{PAL} = 2n \cdot p`,
        caption: 'Number of programmable crosspoints',
        where: [
          ['n', 'number of inputs (each gives a true and a complemented line)'],
          ['p', 'number of product terms'],
          ['m', 'number of outputs (OR plane, programmable only in a PLA)'],
        ],
      },
      {
        type: 'example',
        title: 'Sharing a product term',
        problem: R`Implement $F_1 = AB + A\overline{C}$ and $F_2 = AB + BC$ in a PLA and in a PAL with four products per output. How many product terms and AND-plane connections does each use?`,
        steps: [
          R`The distinct products are $AB$, $A\overline{C}$ and $BC$ — two literals each.`,
          R`PLA: program the three products once and connect $AB$ to both outputs in the OR plane: **3 products**, 6 AND-plane connections, 4 OR-plane connections.`,
          R`PAL: $F_1$ gets $AB$ and $A\overline{C}$ in its own group, $F_2$ gets a second copy of $AB$ and $BC$ in its group: **4 products**, 8 AND-plane connections; the OR plane is fixed.`,
        ],
        answer: 'PLA: 3 products (one shared). PAL: 4 products, because AB must appear in both output groups.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A PLA has 4 inputs, 10 product terms and 3 outputs. How many programmable crosspoints does it have in total?',
          answer: 110,
          tolerance: 0,
          calc: '2*4*10+10*3',
          explain: 'AND plane: 2 × 4 = 8 input lines × 10 products = 80. OR plane: 10 products × 3 outputs = 30. Total **110**.',
        },
      },
      { type: 'text', md: '## CPLDs: many PALs and a switch matrix' },
      {
        type: 'text',
        md:
          'A single PAL is small. Making one huge AND array would be slow and wasteful, so a **[[CPLD]]** (complex programmable logic device) puts several PAL-like **function blocks** — each with its own AND array and typically 16 macrocells — on one chip and joins them with a **programmable interconnect matrix** that can bring any output or input pin to any block.\n\n' +
          'CPLDs keep their configuration in on-chip flash, so they work the instant power is applied, and because every signal crosses the same matrix their timing is predictable from the data sheet. Sizes range from a few dozen to several hundred macrocells — enough for address decoders, power-up sequencers, bus interfaces and other glue logic, but not for large designs.',
      },
      {
        type: 'figure',
        svg: cpldFig(false),
        svgNarrow: cpldFig(true),
        caption: 'Structure of a CPLD. Each function block is a PAL-like AND array feeding macrocells (OR gate, flip-flop, output control); the central matrix routes signals between blocks and pins.',
      },
      { type: 'text', md: '## FPGAs: truth tables in memory' },
      {
        type: 'text',
        md:
          'An [[FPGA]] (field-programmable gate array) takes a different approach. Instead of building functions from AND and OR gates, it **stores truth tables**. A **[[Look-up table|look-up table]]** (LUT) with $k$ inputs is a tiny memory of $2^k$ bits followed by a tree of multiplexers. The inputs act as the **address**: they select one stored bit, and that bit is the output. Fill the memory with the truth table of a function and the LUT *is* that function — any function of $k$ inputs, with the same delay whatever the function.\n\n' +
          'Older FPGAs used 4-input LUTs (16 bits); most current ones use 6-input LUTs (64 bits), which can often also be split into two smaller LUTs.',
      },
      {
        type: 'formula',
        tex: R`\text{bits} = 2^{k} \qquad\qquad \text{functions} = 2^{2^{k}}`,
        caption: 'Size of a k-input LUT and the number of different functions it can hold',
        where: [
          ['k', 'number of LUT inputs'],
          ['2^k', 'rows of the truth table = memory cells'],
          ['2^{2^k}', 'different truth tables, e.g. 65,536 for $k = 4$'],
        ],
      },
      {
        type: 'sim',
        id: 'fpga-lut',
        params: { mode: 'lut', preset: 'maj3' },
        caption: 'A 4-input LUT holding the majority function of A, B and C. Click the input pads to change the address and follow the highlighted path through the multiplexer tree. Click cells to change the stored truth table, or choose another preset and read its INIT value.',
      },
      {
        type: 'example',
        title: 'Filling a LUT',
        problem: R`Find the 8-bit contents (INIT value) of a 3-input LUT for $F = A\,B + C$. Address bit 0 is A, bit 1 is B and bit 2 is C; cell 7 is the most significant bit of INIT.`,
        steps: [
          R`Address $k = 4C + 2B + A$. $F = 1$ when $C = 1$ (addresses 4, 5, 6, 7) or when $A = B = 1$ (addresses 3 and 7).`,
          'Cells 3, 4, 5, 6, 7 hold 1; cells 0, 1, 2 hold 0.',
          'Written from cell 7 down to cell 0: `1111 1000`.',
          'In hexadecimal: **0xF8**.',
        ],
        answer: 'INIT = 1111 1000 = 0xF8',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 2-input LUT (address = 2B + A) holds INIT = `0x8` (binary 1000). Which gate does it implement?',
          choices: ['AND', 'OR', 'XOR', 'NAND'],
          answer: 0,
          explain: 'Only cell 3 (A = B = 1) holds a 1, so the output is 1 only when both inputs are 1: an **AND** gate. OR would be 0xE, XOR 0x6 and NAND 0x7.',
        },
      },
      {
        type: 'text',
        md:
          '### Logic blocks, routing and hard blocks\n\n' +
          'LUTs come in groups. A **[[CLB|configurable logic block]]** (vendors also say *slice*, *logic element* or *logic cell*) holds several LUTs, a [[Flip-flop|flip-flop]] after each LUT output that can be used or bypassed, multiplexers to combine LUTs into wider functions, and a fast **carry chain** for adders and counters. A design of thousands of gates becomes thousands of LUTs and flip-flops spread over a grid of CLBs.\n\n' +
          'Between the CLBs run **routing channels** full of wire segments, joined at **switch boxes**. Each switch is a transistor controlled by one memory bit. Routing takes up most of the chip area and, in fast designs, often more of the delay than the logic itself — the [[Critical path|critical path]] of an FPGA design is usually a mix of LUT delays and wire delays.\n\n' +
          'Around the edge sit **I/O blocks** that can be configured for many electrical standards (3.3 V or 1.8 V LVCMOS, differential LVDS and more), with programmable drive strength, pull-up resistors and input/output flip-flops. And spread through the grid are **hard blocks** that would be wasteful to build from LUTs:',
      },
      {
        type: 'table',
        caption: 'Building blocks of a typical FPGA',
        head: ['Block', 'What it is', 'Typical use'],
        rows: [
          ['LUT + flip-flop', 'small truth-table memory plus a register', 'all general logic and state'],
          ['[[CLB]]', 'a group of LUTs, flip-flops, muxes and carry logic', 'the repeated tile of the logic fabric'],
          ['Routing', 'wire segments and switch boxes set by memory bits', 'connecting everything to everything'],
          ['I/O block', 'configurable pin driver and receiver', 'interfacing to other chips and voltage standards'],
          ['[[Block RAM]]', 'dedicated memory, kilobits per block', 'buffers, FIFOs, large tables'],
          ['[[DSP slice]]', 'hard multiplier with adder/accumulator', 'filters, signal and image processing'],
          ['Clock manager (PLL)', 'frequency synthesis and clock clean-up', 'creating the internal clocks'],
        ],
      },
      {
        type: 'figure',
        svg: fpgaFig(false),
        svgNarrow: fpgaFig(true),
        caption: 'Floor plan of an FPGA (simplified): columns of logic blocks interleaved with columns of block RAM and DSP slices, surrounded by I/O blocks. Routing channels run between all columns.',
      },
      {
        type: 'sim',
        id: 'fpga-lut',
        params: { mode: 'fabric' },
        caption: 'Zoom out to the fabric: logic blocks, routing channels with two tracks each, switch boxes and I/O pads. Click a source and a destination to route a signal; each lit switch box is a set of configuration bits. Route several nets through the same area and watch it run out of tracks.',
      },
      { type: 'text', md: '## The bitstream' },
      {
        type: 'text',
        md:
          'Every LUT bit, every routing switch, every I/O setting and the initial contents of every block RAM are set by configuration memory. Together these bits form the **[[Bitstream|bitstream]]** — from a few hundred kilobytes for a small FPGA to hundreds of megabytes for the largest.\n\n' +
          'In most FPGAs the configuration memory is **SRAM**, which is fast and built with the same process as the logic, but **volatile**: it forgets everything when the power goes off. So at every power-up the FPGA first loads its bitstream, usually from a small flash memory chip next to it (or from a processor, or over a JTAG cable during development). This takes from milliseconds to a second, and it means the design can be replaced simply by storing a new file — even in a product already in the field. Some FPGA families keep their configuration in on-chip flash and start instantly, and one-time-programmable *antifuse* devices are used where radiation could corrupt SRAM, for example in space.',
      },
      { type: 'text', md: '## From idea to bitstream: the design flow' },
      {
        type: 'steps',
        title: 'FPGA design flow',
        items: [
          { title: 'Describe the hardware', md: 'Write the design in a hardware description language ([[HDL]]) such as Verilog or VHDL. You describe circuits that all work at the same time, not a list of instructions.' },
          { title: 'Simulate', md: 'Run the HDL in a simulator with a testbench that applies inputs and checks outputs. Most bugs are found here, where every internal signal is visible.' },
          { title: 'Synthesize', md: '**[[Synthesis]]** translates the HDL into a netlist of the FPGA’s primitives — LUTs, flip-flops, block RAM, DSP slices — and optimizes the logic.' },
          { title: 'Place and route', md: '**[[Place and route]]** assigns every primitive to a real site on the chip and chooses the wires and switches between them.' },
          { title: 'Check the timing', md: 'Static timing analysis adds up LUT and wire delays along every path between flip-flops and compares them with the clock period. A failing critical path means changing the design or the constraints.' },
          { title: 'Generate and load the bitstream', md: 'The tools write the bitstream; you load it into the FPGA (or its flash chip) and test the design on real hardware.' },
        ],
      },
      {
        type: 'code',
        caption: 'A registered 2-out-of-3 majority voter. Synthesis turns the line that computes m into a single 3-input LUT, and the clocked process (the always block in Verilog) into one flip-flop.',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            '\n' +
            'entity vote3 is\n' +
            '  port (\n' +
            '    clk     : in  std_logic;\n' +
            '    a, b, c : in  std_logic;\n' +
            '    y       : out std_logic\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of vote3 is\n' +
            '  signal m : std_logic;\n' +
            'begin\n' +
            '  m <= (a and b) or (a and c) or (b and c);  -- one LUT\n' +
            '  process (clk)\n' +
            '  begin\n' +
            '    if rising_edge(clk) then\n' +
            '      y <= m;                                -- one flip-flop\n' +
            '    end if;\n' +
            '  end process;\n' +
            'end architecture;' },
          { lang: 'verilog', code:
            'module vote3 (\n' +
            '  input  wire clk,\n' +
            '  input  wire a, b, c,\n' +
            '  output reg  y\n' +
            ');\n' +
            '  wire m = (a & b) | (a & c) | (b & c);  // one LUT\n' +
            '  always @(posedge clk)\n' +
            '    y <= m;                              // one flip-flop\n' +
            'endmodule' },
        ],
      },
      { type: 'text', md: '## FPGA, microcontroller or ASIC?' },
      {
        type: 'table',
        caption: 'Three ways to put logic into a product',
        head: ['', 'Microcontroller', 'FPGA', 'ASIC'],
        rows: [
          ['How it works', 'a processor runs a program, one instruction after another', 'configurable hardware; everything runs in parallel', 'custom hardware fixed at manufacture'],
          ['Timing', 'microseconds, depends on the software', 'nanoseconds, exact to the clock cycle', 'fastest'],
          ['Development', 'easiest (C, Python…)', 'harder: HDL, timing closure', 'hardest: months to years'],
          ['One-time cost', 'very low', 'low', 'very high (masks, verification)'],
          ['Cost per unit', 'low', 'medium to high', 'lowest at high volume'],
          ['Change after shipping', 'new firmware', 'new bitstream', 'impossible — new chip'],
          ['Typical uses', 'control, user interfaces, most gadgets', 'video, radio, fast interfaces, prototypes of ASICs', 'phones, graphics, mass-market products'],
        ],
      },
      {
        type: 'text',
        md: 'A useful rule: if the job is a sequence of decisions that a processor can do fast enough, use a microcontroller. If it needs many things to happen at once with exact timing — processing every sample of a fast signal, driving many pins in lock-step, custom high-speed interfaces — use an FPGA. Only when the volumes are huge, or power and speed requirements cannot be met any other way, is an **[[ASIC]]** worth its enormous one-time cost; FPGAs are then often used to prototype it. Many systems combine them: FPGAs with built-in processor cores are common.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A product must take in 100 million samples per second from a fast converter, filter them and drive a custom serial link with exact timing. About 2,000 units will be built, and the filter may need updates after delivery. Which is the most sensible choice?',
          choices: ['An FPGA', 'A small microcontroller', 'An ASIC', 'A CPLD'],
          answer: 0,
          explain: 'The rates and exact timing call for parallel hardware, the volume is far too small to pay for an ASIC, and updates are easy with a new bitstream. A CPLD is far too small for a digital filter, and a small microcontroller is far too slow.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Programmable logic replaces many fixed-function chips with one chip whose connections are set by programming.',
          R`A PLA has programmable AND and OR planes, so products can be shared; a PAL has a fixed OR plane and is simpler and faster. Crosspoints: $2n \cdot p + p \cdot m$ for a PLA.`,
          'A CPLD combines several PAL-like function blocks with macrocells (OR gate + flip-flop + output control) through an interconnect matrix; it is non-volatile and has predictable timing.',
          R`An FPGA implements logic in look-up tables: a $k$-input LUT is a $2^k$-bit memory addressed by its inputs, so it can hold any of $2^{2^k}$ functions.`,
          'CLBs (LUTs, flip-flops, carry logic) sit in a sea of programmable routing, surrounded by I/O blocks, with block RAM, DSP slices and clock managers as hard blocks.',
          'An SRAM-based FPGA loads its bitstream (LUT contents, routing switches, I/O settings) at every power-up.',
          'Design flow: HDL → simulation → synthesis → place and route → timing analysis → bitstream → hardware test.',
          'Microcontroller for sequential control, FPGA for parallel, precisely timed hardware at moderate volume, ASIC for huge volumes or extreme performance.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'In a PLA, which parts are programmable?',
        choices: ['Both the AND plane and the OR plane', 'Only the AND plane', 'Only the OR plane', 'Neither — only the output flip-flops'],
        answer: 0,
        explain: 'Both planes of a PLA are programmable. A PAL has a programmable AND plane and a fixed OR plane; a PROM is the opposite (fixed AND decoder, programmable OR).',
      },
      {
        type: 'numeric',
        q: 'How many programmable crosspoints does a PLA with 5 inputs, 12 product terms and 4 outputs have?',
        answer: 168,
        tolerance: 0,
        calc: '2*5*12+12*4',
        explain: 'AND plane: 2 × 5 × 12 = 120. OR plane: 12 × 4 = 48. Total **168**.',
      },
      {
        type: 'tf',
        q: 'In a PAL, one product term can be shared by two outputs.',
        answer: false,
        explain: 'The OR plane of a PAL is fixed: each product line belongs to exactly one output. A product both outputs need has to be programmed twice.',
      },
      {
        type: 'mcq',
        q: 'What is stored in the 16 memory cells of a 4-input LUT?',
        choices: ['The truth table of the function, one output bit per input combination', 'The 16 most recent input values', 'The routing switches around the LUT', 'The four input values and their complements'],
        answer: 0,
        explain: 'The inputs address the memory; cell $k$ holds the output for input combination $k$. The 16 cells are the truth table.',
      },
      {
        type: 'numeric',
        q: 'How many different Boolean functions can a 3-input LUT implement?',
        answer: 256,
        tolerance: 0,
        calc: '2^(2^3)',
        explain: 'It has $2^3 = 8$ cells, each 0 or 1, so $2^8 = $ **256** different truth tables.',
      },
      {
        type: 'text',
        q: 'A 2-input LUT uses address = 2B + A and INIT bit $k$ = output for address $k$. Give the INIT value in hexadecimal for an XOR gate.',
        answer: ['0x6', '6', '0x06', '06', '6h', '0110', '6₁₆'],
        calc: { base: 'bin', value: '0110', to: 'hex' },
        placeholder: 'e.g. 0x9',
        explain: 'XOR is 1 for addresses 1 (A = 1, B = 0) and 2 (A = 0, B = 1): bits 1 and 2 set → `0110` = **0x6**.',
      },
      {
        type: 'match',
        q: 'Match each device with its description.',
        pairs: [
          ['PLA', 'programmable AND plane and programmable OR plane'],
          ['PAL', 'programmable AND plane, fixed OR plane'],
          ['CPLD', 'PAL-like function blocks with macrocells and an interconnect matrix, non-volatile'],
          ['FPGA', 'LUT-based logic blocks in programmable routing, usually configured from SRAM'],
        ],
        explain: 'The devices grow from single SOP arrays (PLA, PAL) to collections of them (CPLD) to the LUT-based fabric of an FPGA.',
      },
      {
        type: 'order',
        q: 'Put the steps of the FPGA design flow in order.',
        items: ['Write the design in an HDL', 'Simulate it with a testbench', 'Synthesize it into LUTs and flip-flops', 'Place and route it', 'Run timing analysis and generate the bitstream', 'Load the bitstream and test on hardware'],
        explain: 'Describe, verify in simulation, map to primitives, place them and wire them up, check timing and write the configuration, then test on the real chip.',
      },
      {
        type: 'multi',
        q: 'What does an FPGA bitstream contain? Select all that apply.',
        choices: ['The contents of every LUT', 'The settings of the routing switches', 'The electrical standard of each I/O pin', 'The HDL source code of the design'],
        answer: [0, 1, 2],
        explain: 'The bitstream is the complete configuration: LUT contents, routing switches, I/O settings and memory initial values. The HDL source is not in it — the tools translated it long before.',
      },
      { type: 'gen', exercise: 'lut-contents' },
    ],
  });
})();
