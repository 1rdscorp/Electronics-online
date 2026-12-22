/* Digital → HDL & FPGA design — lesson: Hardware description languages (why text, describing hardware
 * versus writing software, the three description styles, the design flow, synthesizable code, VHDL
 * against Verilog). */
(function () {
  'use strict';
  const R = String.raw;
  const H = EL.hdlKit;
  const S = H.svg;

  /* ------------------------------------------------------------------ listings */
  const MAJ_VHDL = `library ieee;
use ieee.std_logic_1164.all;

-- Majority voter: y is '1' when at least
-- two of the three inputs are '1'.
entity majority is
  port (
    a, b, c : in  std_logic;
    y       : out std_logic
  );
end entity majority;

architecture dataflow of majority is
begin
  y <= (a and b) or (a and c) or (b and c);
end architecture dataflow;`;

  const MAJ_VLOG = `// Majority voter: y is 1 when at least
// two of the three inputs are 1.
module majority (
  input  wire a, b, c,
  output wire y
);
  assign y = (a & b) | (a & c) | (b & c);
endmodule`;

  const STRUCT_VHDL = `architecture structural of majority is
  signal p, q, r : std_logic;   -- inner wires
begin
  g1 : entity work.and2 port map (a, b, p);
  g2 : entity work.and2 port map (a, c, q);
  g3 : entity work.and2 port map (b, c, r);
  g4 : entity work.or3  port map (p, q, r, y);
end architecture structural;`;

  const STRUCT_VLOG = `module majority (
  input  wire a, b, c,
  output wire y
);
  wire p, q, r;          // inner wires

  and g1 (p, a, b);      // built-in gates:
  and g2 (q, a, c);      // output first,
  and g3 (r, b, c);      // then the inputs
  or  g4 (y, p, q, r);
endmodule`;

  const BEH_VHDL = `architecture behavioral of majority is
begin
  process (a, b, c)
    variable votes : natural range 0 to 3;
  begin
    votes := 0;
    if a = '1' then votes := votes + 1; end if;
    if b = '1' then votes := votes + 1; end if;
    if c = '1' then votes := votes + 1; end if;
    if votes >= 2 then
      y <= '1';
    else
      y <= '0';
    end if;
  end process;
end architecture behavioral;`;

  const BEH_VLOG = `module majority (
  input  wire a, b, c,
  output reg  y
);
  reg [1:0] votes;

  always @(*) begin
    votes = 2'd0;
    if (a) votes = votes + 2'd1;
    if (b) votes = votes + 2'd1;
    if (c) votes = votes + 2'd1;
    y = (votes >= 2'd2);
  end
endmodule`;

  const GATES_VHDL = `library ieee;
use ieee.std_logic_1164.all;

entity and2 is
  port (i0, i1 : in std_logic; o : out std_logic);
end entity and2;

architecture rtl of and2 is
begin
  o <= i0 and i1;
end architecture rtl;

library ieee;
use ieee.std_logic_1164.all;

entity or3 is
  port (i0, i1, i2 : in  std_logic;
        o          : out std_logic);
end entity or3;

architecture rtl of or3 is
begin
  o <= i0 or i1 or i2;
end architecture rtl;`;

  const ORDER_VHDL = `-- inside an architecture: the order of
-- these three lines does not matter
y <= not t;
t <= u or c;
u <= a and b;`;

  const ORDER_VLOG = `// inside a module: the order of these
// three lines does not matter
assign y = ~t;
assign t = u | c;
assign u = a & b;`;

  const SIMONLY_VHDL = `-- Simulation only: a 100 MHz clock and a
-- reset pulse, as a testbench makes them.
clk <= not clk after 5 ns;

stimulus : process
begin
  rst <= '1';
  wait for 20 ns;
  rst <= '0';
  report "reset released";
  wait;                    -- stop here
end process;`;

  const SIMONLY_VLOG = `// Simulation only: a 100 MHz clock and a
// reset pulse, as a testbench makes them.
// (\`timescale 1ns/1ps: #5 means 5 ns)
always #5 clk = ~clk;

initial begin
  rst = 1'b1;
  #20 rst = 1'b0;
  $display("reset released");
end`;

  /* ------------------------------------------------------------------ figures */
  /** The majority voter as a schematic and as one line of text. */
  function voterSvg(narrow) {
    const W = narrow ? 340 : 668, Hh = narrow ? 396 : 214;
    let s = S.open(W, Hh, 'The majority voter drawn as three AND gates and an OR gate, and the same circuit written as one line of VHDL and one line of Verilog');
    const ox = narrow ? 6 : 4, oy = 8;
    const X = (x) => ox + x, Y = (y) => oy + y;
    // input rails
    const rails = { a: 40, b: 58, c: 76 };
    Object.keys(rails).forEach((k) => {
      s += S.text(X(rails[k]), Y(12), k, { anchor: 'middle', size: 13, w: 700, mono: true });
      s += S.line([[X(rails[k]), Y(18)], [X(rails[k]), Y(178)]], { w: 1.6 });
    });
    const gates = [
      { y: 22, ins: ['a', 'b'], out: 'p' },
      { y: 84, ins: ['a', 'c'], out: 'q' },
      { y: 146, ins: ['b', 'c'], out: 'r' },
    ];
    const outs = [];
    gates.forEach((gt) => {
      const gg = S.gate('AND', X(112), Y(gt.y), 52, 36);
      gt.ins.forEach((nm, k) => {
        const p = gg.ins[k];
        s += S.line([[X(rails[nm]), p[1]], p], { w: 1.6 });
        s += S.dot(X(rails[nm]), p[1], { r: 3 });
      });
      s += gg.svg;
      outs.push(gg.out);
      s += S.text(gg.out[0] + 7, gg.out[1] - 5, gt.out, { size: 11.5, w: 700, mono: true, col: 'var(--c-digital)' });
    });
    const og = S.gate('OR', X(214), Y(74), 58, 60, { inputs: 3 });
    s += S.line([outs[0], [X(190), outs[0][1]], [X(190), og.ins[0][1]], og.ins[0]], { w: 1.6 });
    s += S.line([outs[1], og.ins[1]], { w: 1.6 });
    s += S.line([outs[2], [X(190), outs[2][1]], [X(190), og.ins[2][1]], og.ins[2]], { w: 1.6 });
    s += og.svg;
    s += S.line([og.out, [X(300), og.out[1]]], { w: 1.8 });
    s += S.text(X(306), og.out[1] + 5, 'y', { size: 13, w: 700, mono: true });
    // the text
    const px = narrow ? 8 : 338, py = narrow ? 206 : 14, pw = narrow ? 324 : 322;
    s += S.rect(px, py, pw, 180, { r: 10, col: 'var(--c-line)', w: 1.2 });
    s += S.text(px + 14, py + 24, 'VHDL', { size: 11.5, w: 700, col: 'var(--c-muted)' });
    s += S.mono(px + 14, py + 48, 'y <= (a and b) or (a and c)', { size: 12.5 });
    s += S.mono(px + 14, py + 68, '     or (b and c);', { size: 12.5 });
    s += S.text(px + 14, py + 106, 'Verilog', { size: 11.5, w: 700, col: 'var(--c-muted)' });
    s += S.mono(px + 14, py + 130, 'assign y = (a & b) | (a & c)', { size: 12.5 });
    s += S.mono(px + 14, py + 150, '         | (b & c);', { size: 12.5 });
    return s + '</svg>';
  }

  /** The design flow: write, simulate, synthesize, place and route, program — with the two loops back. */
  function flowSvg(narrow) {
    const steps = [
      ['Write', 'VHDL / Verilog'],
      ['Simulate', 'testbench'],
      ['Synthesize', 'netlist'],
      ['Place & route', 'fit to the chip'],
      ['Program', 'bitstream / masks'],
    ];
    if (!narrow) {
      const W = 700, Hh = 204, bw = 118, bh = 62, gap = 22, y = 34;
      let s = S.open(W, Hh, 'Design flow: write the HDL, simulate it with a testbench, synthesize it to a netlist, place and route it, then program the device. Bugs found in simulation and failed timing lead back to the text.');
      const xs = steps.map((_, k) => 8 + k * (bw + gap));
      steps.forEach(([t, sub], k) => {
        const hi = k === 0;
        s += S.box(xs[k], y, bw, bh, t, sub, { col: hi ? 'var(--c-digital)' : 'var(--c-ink)' });
        if (k > 0) s += S.arrow([[xs[k - 1] + bw + 2, y + bh / 2], [xs[k] - 2, y + bh / 2]], { w: 1.8 });
        s += S.text(xs[k] + bw / 2, y - 10, String(k + 1), { anchor: 'middle', size: 11.5, w: 700, col: 'var(--c-muted)' });
      });
      const wx = xs[0] + bw / 2;
      // simulation loop
      const sx = xs[1] + bw / 2;
      s += S.arrow([[sx, y + bh + 2], [sx, y + bh + 34], [wx + 12, y + bh + 34], [wx + 12, y + bh + 4]], { w: 1.5, col: 'var(--c-accent)', dash: '5 4' });
      s += S.text((sx + wx) / 2 + 6, y + bh + 50, 'wrong behavior: fix the text', { anchor: 'middle', size: 11, w: 600, col: 'var(--c-accent)' });
      // timing loop
      const tx = xs[3] + bw / 2;
      s += S.arrow([[tx, y + bh + 2], [tx, y + bh + 76], [wx - 12, y + bh + 76], [wx - 12, y + bh + 4]], { w: 1.5, col: 'var(--c-warn)', dash: '5 4' });
      s += S.text((tx + wx) / 2, y + bh + 92, 'too slow or too big: change the design', { anchor: 'middle', size: 11, w: 600, col: 'var(--c-warn)' });
      return s + '</svg>';
    }
    const W = 340, bw = 176, bh = 50, gap = 26, x = 82;
    const Hh = 10 + steps.length * (bh + gap);
    let s = S.open(W, Hh, 'Design flow: write the HDL, simulate it with a testbench, synthesize it to a netlist, place and route it, then program the device. Bugs found in simulation and failed timing lead back to the text.');
    const ys = steps.map((_, k) => 8 + k * (bh + gap));
    steps.forEach(([t, sub], k) => {
      s += S.box(x, ys[k], bw, bh, t, sub, { col: k === 0 ? 'var(--c-digital)' : 'var(--c-ink)' });
      if (k > 0) s += S.arrow([[x + bw / 2, ys[k - 1] + bh + 2], [x + bw / 2, ys[k] - 2]], { w: 1.8 });
    });
    // simulation loop on the right
    const r1 = x + bw + 30;
    s += S.arrow([[x + bw + 2, ys[1] + bh / 2], [r1, ys[1] + bh / 2], [r1, ys[0] + bh / 2], [x + bw + 4, ys[0] + bh / 2]], { w: 1.5, col: 'var(--c-accent)', dash: '5 4' });
    s += '<text x="' + (r1 + 16) + '" y="' + (ys[0] + bh) + '" text-anchor="middle" transform="rotate(90 ' + (r1 + 16) + ' ' + (ys[0] + bh) + ')" style="font:600 11px var(--font-body);fill:var(--c-accent)">fix the text</text>';
    // timing loop on the left
    const l1 = x - 30;
    s += S.arrow([[x - 2, ys[3] + bh / 2], [l1, ys[3] + bh / 2], [l1, ys[0] + bh / 2], [x - 4, ys[0] + bh / 2]], { w: 1.5, col: 'var(--c-warn)', dash: '5 4' });
    const ly = (ys[0] + ys[3]) / 2 + bh / 2;
    s += '<text x="' + (l1 - 14) + '" y="' + ly + '" text-anchor="middle" transform="rotate(-90 ' + (l1 - 14) + ' ' + ly + ')" style="font:600 11px var(--font-body);fill:var(--c-warn)">too slow or too big: change the design</text>';
    return s + '</svg>';
  }

  EL.lesson({
    id: 'hdl-intro',
    subcategory: 'hdl-fpga',
    title: 'Hardware description languages',
    summary: 'Why digital hardware is designed as text, how describing a circuit differs from writing a program, and what happens between the text and a working chip.',
    level: 'intermediate',
    minutes: 35,
    objectives: [
      'Explain why a list of HDL statements describes circuits that all work at the same time, and why their order does not matter',
      'Recognize structural, dataflow and behavioral descriptions of the same circuit',
      'Name the steps from HDL text to a programmed FPGA or a fabricated chip, and what each step checks',
      'Tell synthesizable code from simulation-only code',
      'Compare VHDL and Verilog and read a first small design in both',
    ],
    references: [
      { book: 'mano', where: 'Section 2-8, HDLs overview and logic synthesis' },
      { book: 'brown', where: 'Sections 2.9 (introduction to CAD tools) and 2.10 (introduction to VHDL)' },
      { book: 'merrick', where: 'Chapter 1, Meet the FPGA (Verilog and VHDL)' },
      { book: 'kleitz', where: 'Chapter 4, Programmable Logic Devices: CPLDs and FPGAs with VHDL Design (4-1 PLD Design Flow, 4-3 Using PLDs to Solve Basic Logic Designs)' },
      { book: 'maini', where: 'Chapter 9, Programmable Logic Devices (9.11 Programming Languages)' },
      { book: 'scherz', where: 'Chapter 14, Programmable Logic (14.7 Verilog, 14.11 VHDL)' },
    ],
    tags: ['hdl', 'vhdl', 'verilog', 'synthesis', 'fpga'],
    blocks: [
      {
        type: 'text',
        md:
          'A modern graphics chip holds tens of billions of transistors. Nobody draws that. Even a modest FPGA design — a UART, a small processor, a video controller — would fill hundreds of schematic sheets, and changing a bus from 8 to 16 bits would mean redrawing all of them.\n\n' +
          'So engineers write circuits down as **text** in a [[HDL|hardware description language]] (HDL). A short line can stand for a gate, a 32-bit adder or a whole state machine; a number in the text can set a bus width; and a computer can check the text, simulate it and turn it into real gates. The two HDLs you will meet everywhere are [[VHDL]] and [[Verilog]].\n\n' +
          'Here is the idea in miniature: the [majority voter](#lesson-logic-gates) — output 1 when at least two of three inputs are 1 — as a schematic and as text.',
      },
      {
        type: 'figure',
        svg: voterSvg(false),
        svgNarrow: voterSvg(true),
        caption: 'One circuit, two descriptions. The schematic needs four gates and ten wire connections; the text needs one line. The inner wires p, q, r only get names if you want them.',
      },
      {
        type: 'formula',
        tex: R`y = a\,b + a\,c + b\,c`,
        caption: 'The majority function of three inputs',
        where: [['a, b, c', 'the three votes, 0 or 1'], ['y', '1 when at least two votes are 1']],
      },
      { type: 'text', md: '## Describing hardware is not programming' },
      {
        type: 'text',
        md:
          'HDL text *looks* like a program, and that is the trap. A processor runs a program one instruction after another: line 2 starts when line 1 has finished. An HDL describes a circuit, and **every part of a circuit works at the same time**.\n\n' +
          'Each [[Concurrent statement|concurrent statement]] in an HDL becomes a piece of hardware — a gate, a multiplexer, an adder — permanently wired to its inputs. Whenever an input changes, that piece reacts, whatever line of the file it sits on. Swap two lines and you get the same wires, so the same circuit.\n\n' +
          'The animation runs the same three lines both ways. On the left a processor executes them as a program, one statement at a time, in an endless loop. On the right they are three gates, and a change ripples through them as fast as the gates allow.',
      },
      {
        type: 'sim',
        id: 'hdl-concurrency',
        params: { program: 'chain' },
        caption: 'Toggle an input and watch both sides. Then reverse the statement order: the program now needs extra trips around the loop to get the right answer, the hardware does not care.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In a VHDL architecture (or a Verilog module) you move the last concurrent assignment to the top. What changes in the circuit that synthesis builds?',
          choices: [
            'Nothing — the same gates are connected the same way',
            'The moved statement now runs first, so its output is ready earlier',
            'The output is delayed by one clock cycle',
            'The circuit only works if the statements are in dependency order',
          ],
          answer: 0,
          explain: 'Concurrent statements are pieces of hardware, not steps. Their order in the file changes neither the gates nor the wires between them, so it changes nothing in the circuit (or in simulation results).',
        },
      },
      { type: 'text', md: '## A first design in both languages' },
      {
        type: 'text',
        md:
          'Every HDL design has two parts: the **outside** — the [[Port|ports]] other circuits connect to — and the **inside**, what the circuit does. In VHDL the outside is the [[Entity|entity]] and the inside is the [[Architecture (VHDL)|architecture]]; in Verilog both live in one [[Module (Verilog)|module]]. Here is the majority voter in both languages; the tabs switch between them, and your choice is remembered across the site.',
      },
      {
        type: 'code',
        caption: 'The majority voter. The highlighted lines are the circuit itself; everything else is the interface.',
        variants: [
          { lang: 'vhdl', code: MAJ_VHDL, mark: [15] },
          { lang: 'verilog', code: MAJ_VLOG, mark: [7] },
        ],
      },
      {
        type: 'table',
        caption: 'The same pieces in both languages',
        head: ['Piece', 'VHDL', 'Verilog'],
        rows: [
          ['Libraries', '`library ieee;` and `use ieee.std_logic_1164.all;` bring in the `std_logic` type', 'nothing needed: every net is a four-state bit'],
          ['Interface', '`entity majority is` with a `port (…);` list, up to `end entity;`', '`module majority ( … );` — the port list in the header'],
          ['Port directions', '`in`, `out`, `inout`, `buffer`', '`input`, `output`, `inout`'],
          ['Body', '`architecture dataflow of majority is`, then `begin` … `end architecture;`', 'the statements after the header, up to `endmodule`'],
          ['A combinational output', '`y <= …;` (a concurrent signal assignment)', '`assign y = …;` (a continuous assignment)'],
          ['Operators', '`and`, `or`, `not`, `xor` (words)', '`&`, `|`, `~`, `^` (symbols, as in C)'],
          ['Comments', '`-- to the end of the line`', '`// to the end of the line` and `/* … */`'],
        ],
      },
      { type: 'text', md: '## Three ways to describe the same circuit' },
      {
        type: 'text',
        md:
          'The voter above is a **dataflow** description: it states the equation and lets the tools pick the gates. There are two other styles, and real designs mix all three.\n\n' +
          '* A [[Structural description|structural description]] is a netlist in words: it places sub-circuits and wires them together, like the schematic. Placing a sub-circuit is called [[Instantiation|instantiation]].\n' +
          '* A [[Dataflow description|dataflow description]] writes each output as an expression of its inputs.\n' +
          '* A [[Behavioral description|behavioral description]] states *what* the circuit should do as a small algorithm — counting votes, say — inside a [[Process|process]] (VHDL) or an `always` block (Verilog). The synthesis tool works out the gates.',
      },
      {
        type: 'code',
        caption: 'Structural: four gates and the wires p, q, r between them, exactly as in the schematic. The VHDL version uses two small entities, and2 and or3 (shown below); Verilog has gates built in.',
        variants: [
          { lang: 'vhdl', code: STRUCT_VHDL, mark: [4, 5, 6, 7] },
          { lang: 'verilog', code: STRUCT_VLOG, mark: [7, 8, 9, 10] },
        ],
      },
      {
        type: 'reveal',
        title: 'The two gate entities the structural VHDL uses',
        md: 'VHDL has no built-in gate components, so the structural version needs small entities for them. Both can sit in the same file, each with its own `library` and `use` lines:\n\n```vhdl\n' + GATES_VHDL + '\n```\n\nThe port map in the structural architecture connects by **position**: `port map (a, b, p)` joins `a` to `i0`, `b` to `i1` and `p` to `o`. In larger designs you connect by name instead (`i0 => a`) — the [VHDL basics](#lesson-vhdl-basics) lesson shows how.',
      },
      {
        type: 'code',
        caption: 'Behavioral: count the votes, then compare with 2. No gate is named anywhere — the synthesis tool derives them.',
        variants: [
          { lang: 'vhdl', code: BEH_VHDL, mark: [6, 7, 8, 9, 10] },
          { lang: 'verilog', code: BEH_VLOG, mark: [8, 9, 10, 11, 12] },
        ],
      },
      {
        type: 'table',
        caption: 'The three styles side by side',
        head: ['Style', 'You write', 'Good for'],
        rows: [
          ['Structural', 'instances of components and the wires between them', 'joining big blocks together (the top level of a design), using a ready-made block'],
          ['Dataflow', 'equations: `y <= a and b;` / `assign y = a & b;`', 'small combinational logic, buses, multiplexers'],
          ['Behavioral', 'an algorithm in a process / `always` block, with `if`, `case` and variables', 'state machines, counters, registers, anything easier to say than to draw'],
        ],
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Same circuit, three texts',
        md: 'Run all three voters through a synthesis tool and you get the same function: the four input combinations with two or more 1s reduce to $ab + ac + bc$, or one 3-input look-up table on an FPGA. Style is about how clearly you express the idea, not about which hardware you get.',
      },
      { type: 'text', md: '## From text to a working chip' },
      {
        type: 'text',
        md: 'The text goes through a chain of tools — the design flow. You met it briefly in [programmable logic](#lesson-programmable-logic); here is the whole loop.',
      },
      {
        type: 'figure',
        svg: flowSvg(false),
        svgNarrow: flowSvg(true),
        caption: 'The design flow. Most of the work happens in the first loop: write, simulate, fix. The second loop comes back when the placed design is too slow or does not fit.',
      },
      {
        type: 'steps',
        title: 'The design flow step by step',
        items: [
          { title: 'Write the HDL', md: 'Describe the design in VHDL or Verilog, split into entities or modules. A design for an FPGA and one for a custom chip ([[ASIC]]) start the same way.' },
          { title: 'Simulate', md: 'A simulator runs the description on a computer. A second piece of HDL — a testbench — feeds it inputs and checks the outputs; you look at waveforms. Bugs are cheap here: fix the text and run again. The [testbenches](#lesson-testbenches) lesson and the [HDL simulator](#sim-hdl-sim) cover this.' },
          { title: 'Synthesize', md: '[[Synthesis]] reads the synthesizable part of the description and builds a netlist: gates and flip-flops for a chip, look-up tables and flip-flops for an FPGA. Read the warnings — an unintended latch shows up here.' },
          { title: 'Place and route', md: '[[Place and route]] puts every netlist element on a real site of the chip and wires them up. Then timing analysis checks every path against the clock period ([synthesis and timing](#lesson-synthesis-timing)).' },
          { title: 'Program or fabricate', md: 'For an FPGA the tools write a [[Bitstream|bitstream]] and you load it in seconds ([FPGA architecture](#lesson-fpga-architecture)). For an ASIC the layout becomes photo masks and the chip is manufactured — months later, and with no second chance.' },
        ],
      },
      { type: 'text', md: '## Synthesizable or simulation-only?' },
      {
        type: 'text',
        md:
          'HDLs were first made to *document and simulate* hardware; turning them into gates came later. So both languages contain constructs that a simulator understands but no circuit can do — wait 20 ns, print a message, read a file. A testbench is full of them, and that is fine: a testbench never becomes hardware.\n\n' +
          'The part of the language that synthesis accepts is called [[Synthesizable code|synthesizable code]]. Everything you want on the chip must be written in it.',
      },
      {
        type: 'code',
        caption: 'Typical simulation-only code: a free-running clock and a reset pulse with fixed delays. A simulator runs it happily; a synthesis tool rejects it or ignores the delays.',
        variants: [
          { lang: 'vhdl', code: SIMONLY_VHDL, mark: [3, 8, 10] },
          { lang: 'verilog', code: SIMONLY_VLOG, mark: [4, 8, 9] },
        ],
      },
      {
        type: 'compare',
        items: [
          { title: 'Synthesizable — becomes hardware', md: '* Concurrent assignments, `if`, `case`, `for` loops of fixed length\n* Processes / `always` blocks triggered by a clock edge (registers) or by all their inputs (logic)\n* Arithmetic and comparison on fixed-width numbers\n* Entities / modules and their instances' },
          { title: 'Simulation only', md: '* Delays: `after 5 ns`, `wait for 20 ns`, `#5`\n* Printing and files: `report`, `$display`, file I/O\n* Clock generators like `always #5 clk = ~clk;`\n* `initial` blocks (except that many FPGA tools accept them to set power-up values)' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Delays are ignored, not obeyed',
        md: 'Synthesis drops delays silently: `y <= a after 5 ns;` becomes a plain wire from a to y, and `#5` vanishes. Real delays come from the gates and wires the tools choose, and you control them with timing constraints, not with numbers in the code.',
      },
      {
        type: 'text',
        md: 'Synthesis is also strict about what a description *means*. Leave a case unhandled in combinational logic and the tool must make the output remember its old value — it builds a latch. Pick a snippet below and see what each one turns into.',
      },
      {
        type: 'sim',
        id: 'code-to-hardware',
        params: { snippet: 'assign' },
        caption: 'Each snippet next to the hardware synthesis infers. Try “case with a missing branch” and “if without else”, then switch on the fix.',
      },
      {
        type: 'check',
        question: {
          type: 'multi',
          q: 'Which of these lines can only be used in simulation (a synthesis tool cannot build them as written)?',
          choices: ['`wait for 20 ns;`', '`$display("done");`', '`assign y = a & b;`', '`always #5 clk = ~clk;`', '`y <= a when s = \'1\' else b;`'],
          answer: [0, 1, 3],
          explain: 'Waiting for a time, printing and a self-toggling clock with a delay describe what a *simulator* should do; no circuit can do them. The AND assignment and the conditional assignment (a 2-to-1 multiplexer) are ordinary synthesizable logic.',
        },
      },
      { type: 'text', md: '## VHDL and Verilog' },
      {
        type: 'text',
        md:
          '**VHDL** grew out of the US Department of Defense VHSIC program (Very High Speed Integrated Circuits) in the early 1980s — the name means *VHSIC Hardware Description Language*. It borrowed its look from the Ada language: words instead of symbols, and strict types. It became IEEE standard 1076 in 1987 and has been revised several times since; this course uses VHDL-2008. The nine-valued `std_logic` type comes from a companion standard, IEEE 1164.\n\n' +
          '**Verilog** was created in the mid-1980s at a company called Gateway Design Automation as the language of its simulator, and looks like C. It became IEEE standard 1364 in 1995, with revisions in 2001 and 2005. [[SystemVerilog]] (IEEE 1800) extended it with features for verification and has since absorbed it, so today’s Verilog tools are SystemVerilog tools.',
      },
      {
        type: 'table',
        caption: 'VHDL and Verilog compared',
        head: ['', 'VHDL', 'Verilog'],
        rows: [
          ['Looks like', 'Ada / Pascal: `entity`, `begin`, `end`, `and`, `or`', 'C: operators `&`, `|`, `~`, `?:`; `begin`/`end` around blocks'],
          ['Typing', 'strong: `std_logic`, `unsigned` and `integer` do not mix without a conversion', 'weak: everything is a vector of bits; widths are padded or cut silently'],
          ['Capital letters', 'ignored: `RxDone` and `rxdone` are the same name', 'significant: `RxDone` and `rxDone` are two different signals'],
          ['Length', 'longer, more explicit', 'shorter, more terse'],
          ['Errors found', 'many at compile time, by the type checker', 'more of them in simulation, or not at all'],
          ['Where it is common', 'US defense and aerospace, much of European industry, many universities', 'most commercial chip design, ASIC flows'],
        ],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Which one should you learn?',
        md: 'Whichever your course, company or target project uses — the ideas are the same, and once you know one, reading the other takes days, not months. Both [VHDL basics](#lesson-vhdl-basics) and [Verilog basics](#lesson-verilog-basics) follow in this course; every design here is shown in both.',
      },
      {
        type: 'code',
        caption: 'Three concurrent statements written “backward”: each line uses a signal that is only defined further down.',
        variants: [
          { lang: 'vhdl', code: ORDER_VHDL, mark: [3, 4, 5] },
          { lang: 'verilog', code: ORDER_VLOG, mark: [3, 4, 5] },
        ],
      },
      {
        type: 'example',
        title: 'Reading statements in the “wrong” order',
        problem: 'The three statements above sit in an architecture (or module) in exactly this order. Which circuit do they describe? With $a = 1$, $b = 1$, $c = 0$, what is $y$? What happens when $a$ then changes to 0?',
        steps: [
          'Order does not matter, so read each line as a gate: `u` is an AND of a and b, `t` an OR of u and c, `y` an inverter on t.',
          'Chain them: $y = \\overline{a\\,b + c}$ — an AND-OR-INVERT circuit. In C, the same lines in this order would use `t` and `u` before they were computed; in an HDL there is no “before”.',
          R`With $a = b = 1$, $c = 0$: $u = 1$, $t = 1 + 0 = 1$, $y = \overline{1} = 0$.`,
          R`When $a$ falls to 0, only the AND gate sees the change: $u$ becomes 0. That change reaches the OR gate: $t$ becomes 0. That reaches the inverter: $y$ becomes 1. A simulator does exactly this — it re-evaluates each statement whose inputs changed, as often as needed, in no particular order.`,
        ],
        answer: R`The circuit is $y = \overline{a\,b + c}$. With $a = b = 1$, $c = 0$ the output is $y = 0$; after $a$ falls, the change ripples through u and t and $y$ becomes **1**.`,
      },
      {
        type: 'keypoints',
        items: [
          'An HDL describes hardware as text. Each concurrent statement becomes a piece of circuit, and all of them work at the same time — their order in the file does not matter.',
          'VHDL splits a design into an entity (ports) and an architecture (insides); Verilog puts both in a module.',
          'Structural code wires instances together, dataflow code writes equations, behavioral code states an algorithm in a process or `always` block. Synthesis gives the same hardware for all three.',
          'The design flow: write → simulate with a testbench → synthesize to a netlist → place and route → program the FPGA (bitstream) or fabricate the ASIC.',
          'Only synthesizable code becomes hardware. Delays, printing, file access and self-toggling clocks are for simulation; synthesis ignores or rejects them.',
          'VHDL is strongly typed, wordy and case-insensitive; Verilog is weakly typed, terse, C-like and case-sensitive. The hardware ideas are the same.',
        ],
      },
    ],
    quiz: [
      {
        type: 'tf',
        q: 'The concurrent statements of a VHDL architecture are executed one after another, from the top of the file to the bottom.',
        answer: false,
        explain: 'Each concurrent statement is a separate piece of hardware that reacts whenever one of its inputs changes. There is no top-to-bottom order; the simulator evaluates whichever statements have changed inputs.',
      },
      {
        type: 'match',
        q: 'Match each description style with what you write in it.',
        pairs: [
          ['Structural', 'instances of components wired together'],
          ['Dataflow', 'an equation for each output'],
          ['Behavioral', 'an algorithm in a process or always block'],
        ],
        explain: 'Structural code is a netlist in words, dataflow code gives equations (`y <= a and b;`), and behavioral code describes what should happen with `if`, `case` and variables.',
      },
      {
        type: 'order',
        q: 'Put the steps of the design flow in order, for an FPGA.',
        items: ['Write the VHDL or Verilog', 'Simulate it with a testbench', 'Synthesize it to a netlist', 'Place and route', 'Load the bitstream into the FPGA'],
        explain: 'Write, check in simulation, then turn the text into a netlist, fit the netlist to the chip, and finally program the device. Simulation comes before synthesis because bugs are cheapest there.',
      },
      {
        type: 'multi',
        q: 'Which of these are simulation-only constructs?',
        choices: ['`report "done";`', '`#10;`', '`y <= a or b;`', '`wait for 5 ns;`', '`assign y = s ? a : b;`'],
        answer: [0, 1, 3],
        explain: 'Printing (`report`) and waiting for a time (`#10`, `wait for`) only make sense to a simulator. The OR assignment and the conditional (a multiplexer) are synthesizable.',
      },
      {
        type: 'mcq',
        q: 'You write `y <= a and b after 3 ns;` in a design for an FPGA. What does synthesis build?',
        choices: ['An AND gate; the 3 ns is ignored', 'An AND gate followed by a 3 ns delay line', 'Nothing: the statement is rejected', 'An AND gate clocked every 3 ns'],
        answer: 0,
        explain: 'Synthesis ignores `after` clauses (they matter only in simulation). The real delay is whatever the chosen LUT and routing give, and you control it with timing constraints.',
      },
      {
        type: 'text',
        q: 'Which of the two languages treats `RxDone` and `rxdone` as two **different** names? (Type VHDL or Verilog.)',
        answer: ['verilog', 'systemverilog'],
        explain: 'Verilog (and SystemVerilog) is case-sensitive, like C. VHDL ignores case, so both spellings name the same signal.',
      },
      {
        type: 'numeric',
        q: 'The majority voter $y = ab + ac + bc$ has 8 possible input combinations. For how many of them is $y = 1$?',
        calc: { expr: '3+1', label: 'Three combinations with exactly two 1s, plus 111' },
        answer: 4,
        tolerance: 0,
        explain: 'y is 1 when at least two inputs are 1: 011, 101, 110 and 111 — **4** combinations.',
      },
      {
        type: 'mcq',
        q: 'What does a synthesis tool produce from synthesizable HDL?',
        choices: [
          'A netlist: gates or look-up tables, flip-flops and the connections between them',
          'A waveform of every signal over time',
          'A machine-code program for the FPGA’s processor',
          'A testbench that checks the design',
        ],
        answer: 0,
        explain: 'Synthesis turns the description into a netlist of hardware primitives. Waveforms come from simulation, and place and route then maps the netlist onto the chip.',
      },
      { type: 'gen', exercise: 'hdl-concurrent-statements' },
      { type: 'gen', exercise: 'hdl-description-style' },
    ],
  });
})();
