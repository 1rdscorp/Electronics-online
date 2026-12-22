/* Digital → HDL & FPGA design — lesson: Verilog basics (modules and ports, wire/reg/logic, numbers and
 * vectors, four-state logic, assign and always blocks, blocking against non-blocking assignment,
 * parameters and instantiation, common mistakes). */
(function () {
  'use strict';
  const R = String.raw;
  const H = EL.hdlKit;

  /* ------------------------------------------------------------------ listings */
  const ADD_VLOG = `// 8-bit adder with carry out.
module add8 (
  input  wire [7:0] a, b,
  output wire [7:0] sum,
  output wire       cout
);
  // {cout, sum} is 9 bits wide, so the
  // addition is done in 9 bits: no carry lost
  assign {cout, sum} = a + b;
endmodule`;

  const TRI_VLOG = `// Drive the shared bus only when oe = 1;
// otherwise let go (high impedance).
assign bus = oe ? data_out : 8'bz;`;

  const MUX_VLOG = `// Choose one of four 4-bit words.
module mux4x4 (
  input  wire [3:0] a, b, c, d,
  input  wire [1:0] sel,
  output reg  [3:0] y
);
  always @(*) begin
    case (sel)
      2'b00:   y = a;
      2'b01:   y = b;
      2'b10:   y = c;
      default: y = d;
    endcase
  end
endmodule`;

  const REG_VLOG = `module reg8 (
  input  wire       clk, rst, en,
  input  wire [7:0] d,
  output reg  [7:0] q
);
  always @(posedge clk) begin
    if (rst)               // synchronous
      q <= 8'd0;
    else if (en)
      q <= d;
    // otherwise q keeps its value
  end
endmodule`;

  const AREG_VLOG = `// Asynchronous reset: the block also wakes
// on the rising edge of rst.
always @(posedge clk or posedge rst) begin
  if (rst)
    q <= 8'd0;
  else if (en)
    q <= d;
end`;

  const NBA_VLOG = `// Right: three flip-flops
// in a row.
always @(posedge clk) begin
  q1 <= d;
  q2 <= q1;
  q3 <= q2;
end`;

  const BA_VLOG = `// Wrong: q1 takes d at once,
// q2 copies the new q1, q3 the
// new q2: all three equal d.
always @(posedge clk) begin
  q1 = d;
  q2 = q1;
  q3 = q2;
end`;

  const CNT_VLOG = `module updown #(
  parameter WIDTH = 4
) (
  input  wire             clk, rst, up,
  output reg  [WIDTH-1:0] count
);
  always @(posedge clk) begin
    if (rst)
      count <= {WIDTH{1'b0}};
    else if (up)
      count <= count + 1'b1;
    else
      count <= count - 1'b1;
  end
endmodule`;

  const INST_VLOG = `// in the parent module: an 8-bit counter
// driven by the signal dir
updown #(.WIDTH(8)) u_level (
  .clk   (clk),
  .rst   (rst),
  .up    (dir),
  .count (level)
);`;

  const NET_VLOG = `module parity (
  input  wire [7:0] data,
  output wire       odd
);
  wire p;
  assign pp  = ^data;   // typo: pp, not p
  assign odd = p;       // p is never driven
endmodule`;

  const NETTYPE_VLOG = `\`default_nettype none   // no implicit nets`;

  const FSM_VHDL = `library ieee;
use ieee.std_logic_1164.all;

entity traffic is
  port (
    clk, rst, car : in  std_logic;
    light : out std_logic_vector(2 downto 0)
  );                         -- red, yellow, green
end entity traffic;

architecture rtl of traffic is
  type state_t is (GREEN, YELLOW, RED);
  signal state, nxt : state_t;
begin
  -- state register
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        state <= GREEN;
      else
        state <= nxt;
      end if;
    end if;
  end process;

  -- next-state logic
  process (all)
  begin
    nxt <= state;                -- default: stay
    case state is
      when GREEN =>
        if car = '1' then nxt <= YELLOW; end if;
      when YELLOW =>
        nxt <= RED;
      when RED =>
        if car = '0' then nxt <= GREEN; end if;
    end case;
  end process;

  -- outputs (Moore: from the state only)
  with state select
    light <= "001" when GREEN,
             "010" when YELLOW,
             "100" when RED;
end architecture rtl;`;

  const FSM_VLOG = `module traffic (
  input  wire       clk, rst, car,
  output reg  [2:0] light    // {red, yellow, green}
);
  localparam GREEN  = 2'd0,
             YELLOW = 2'd1,
             RED    = 2'd2;
  reg [1:0] state, nxt;

  // state register
  always @(posedge clk) begin
    if (rst) state <= GREEN;
    else     state <= nxt;
  end

  // next-state logic
  always @(*) begin
    nxt = state;                 // default: stay
    case (state)
      GREEN:  if (car)  nxt = YELLOW;
      YELLOW:           nxt = RED;
      RED:    if (!car) nxt = GREEN;
      default:          nxt = GREEN;
    endcase
  end

  // outputs (Moore: from the state only)
  always @(*) begin
    case (state)
      GREEN:   light = 3'b001;
      YELLOW:  light = 3'b010;
      default: light = 3'b100;
    endcase
  end
endmodule`;

  EL.lesson({
    id: 'verilog-basics',
    subcategory: 'hdl-fpga',
    title: 'Verilog basics',
    summary: 'Read and write synthesizable Verilog: modules and ports, wire and reg, sized numbers and vectors, four-state logic, assign and always blocks, blocking against non-blocking assignment, and parameters.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Write a module with typed ports, and use sized literals, vectors, concatenation and replication with the right widths',
      'Choose between wire and reg, and explain the four-state values x and z',
      'Describe combinational logic with assign and always @(*), and registers with always @(posedge clk)',
      'Explain why registers are written with non-blocking (<=) and combinational blocks with blocking (=) assignments',
      'Parameterize a module, instantiate it with named ports, and avoid latches, mixed assignments, multiple drivers and implicit nets',
    ],
    references: [
      { book: 'mano', where: 'Sections 2-10, 4-8 and 6-12 (Verilog)' },
      { book: 'merrick', where: 'Chapters 1, 3–6 and 8 (every example in Verilog and VHDL)' },
      { book: 'merrick', where: 'Chapter 10, “Blocking vs. non-blocking assignments”' },
      { book: 'scherz', where: 'Chapter 14, Programmable Logic (14.7 Verilog, 14.8 Describing Your FPGA Design in Verilog, 14.9 Modular Design)' },
    ],
    tags: ['verilog', 'systemverilog', 'always', 'non-blocking', 'parameter'],
    blocks: [
      {
        type: 'text',
        md:
          '[[Verilog]] looks so much like C that it is easy to read it as a program. Resist that: each `assign` is a piece of logic and each `always` block a little circuit, all running at once, exactly as in [hardware description languages](#lesson-hdl-intro). The C look helps you read the operators; the rest is hardware.\n\n' +
          'This lesson covers the synthesizable core of Verilog-2005, with a few words on [[SystemVerilog]], its modern successor. If you know [VHDL](#lesson-vhdl-basics), you will see the same ideas in fewer words — and fewer safety nets.',
      },
      { type: 'text', md: '## Modules and ports' },
      {
        type: 'code',
        lang: 'verilog',
        caption: 'An 8-bit adder with carry out: a complete module.',
        code: ADD_VLOG,
        mark: [2, 3, 4, 5, 6, 9, 10],
      },
      {
        type: 'text',
        md:
          '* A design is a [[Module (Verilog)|module]]: `module name ( ports ); … endmodule`. The port list in the header (the “ANSI style” of Verilog-2001) gives each [[Port|port]] a direction — `input`, `output` or `inout` — a kind and a width.\n' +
          '* `[7:0]` makes a vector of 8 bits, bit 7 the most significant. Without a range a port is one bit.\n' +
          '* Verilog is **case-sensitive** (`Sum` and `sum` are different names), comments are `//` and `/* … */`, statements end with `;`.\n\n' +
          'Notice what the adder does *not* need: no library, no type conversion. Verilog treats every vector as a number when you do arithmetic — convenient, and the reason Verilog catches fewer mistakes than VHDL.',
      },
      { type: 'text', md: '## wire, reg and logic' },
      {
        type: 'table',
        caption: 'The three kinds of signal',
        head: ['Kind', 'Assigned by', 'Think of it as'],
        rows: [
          ['`wire`', '`assign` statements and outputs of instances', 'a real wire: it shows whatever drives it, and holds nothing'],
          ['`reg`', 'assignments inside `always` (and `initial`) blocks', 'a variable of a procedural block — a flip-flop **only** if the block is clocked'],
          ['`logic` (SystemVerilog)', 'either, as long as there is one driver', 'the modern replacement for both; catches two drivers as an error'],
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'reg does not mean register',
        md: 'The name is a historical accident. `output reg [3:0] y` in the multiplexer below is pure combinational logic; the same declaration in a clocked block becomes flip-flops. What decides is the kind of `always` block, not the word `reg`.',
      },
      { type: 'text', md: '## Numbers, vectors and operators' },
      {
        type: 'text',
        md:
          'A Verilog literal can carry its width and base: `<width>\'<base><digits>`. Write sizes on every constant you put into a vector — an unsized number is at least 32 bits wide and is cut down silently.',
      },
      {
        type: 'table',
        caption: 'Literals and vector expressions (a is 8 bits, x is 4 bits)',
        head: ['Write', 'Width', 'Value / meaning'],
        rows: [
          ["`4'b1010`", '4', 'binary 1010 = 10'],
          ["`8'hFF`", '8', 'hexadecimal FF = 255'],
          ["`8'd200`", '8', 'decimal 200'],
          ["`8'b1010_0101`", '8', 'underscores are ignored, for reading: A5'],
          ['`12`', '32 (at least)', 'unsized decimal — avoid in vectors'],
          ["`4'b10x1`, `8'hzz`", '4, 8', 'bits may be x (unknown) or z (high impedance)'],
          ['`a[7]`, `a[3:0]`', '1, 4', 'bit select, part select'],
          ['`{a, x}`', '12', 'concatenation: a on the left (high bits), x on the right'],
          ["`{4{1'b1}}`", '4', "replication: 4'b1111"],
          ['`{{4{x[3]}}, x}`', '8', 'x sign-extended to 8 bits: four copies of its top bit in front'],
        ],
      },
      {
        type: 'formula',
        tex: R`W_{\{a,\,b\}} = W_{a} + W_{b} \qquad W_{\{n\{x\}\}} = n \cdot W_{x}`,
        caption: 'Widths of a concatenation and of a replication',
        where: [['W', 'width in bits'], ['a, b, x', 'the parts being joined'], ['n', 'the repeat count, a constant']],
      },
      {
        type: 'table',
        caption: 'Operators you will use most',
        head: ['Group', 'Operators', 'Note'],
        rows: [
          ['Bitwise', '`~a`  `a & b`  `a | b`  `a ^ b`', 'bit by bit, result as wide as the operands'],
          ['Logical', '`!a`  `a && b`  `a || b`', 'treat a whole vector as true (not 0) or false; result is 1 bit'],
          ['Reduction', '`&a`  `|a`  `^a`', 'combine all bits of one vector into 1 bit (`^a` is the parity)'],
          ['Arithmetic', '`+`  `-`  `*`', 'unsigned by default; `signed` declarations make them two’s complement'],
          ['Compare', '`==`  `!=`  `<`  `>=`', '1-bit result. `<` and `>=` give x if any bit is x or z; `==` and `!=` give x when the unknown bits could change the answer'],
          ['Shift', '`<<`  `>>`  `>>>`', '`>>>` keeps the sign of a signed value'],
          ['Conditional', '`s ? a : b`', 'a 2-to-1 multiplexer'],
        ],
      },
      { type: 'text', md: '## Four-state logic: x and z' },
      {
        type: 'text',
        md:
          'Every bit in Verilog is one of four values — [[Four-state logic|four-state logic]]: `0`, `1`, `x` (unknown: never assigned, or two drivers disagree) and `z` (high impedance: nobody drives). A simulator starts every `reg` at `x`, so a register without reset shows up as `x` in the waveform until something loads it — a helpful warning.\n\n' +
          'Comparisons are pessimistic: `4\'b10x1 == 4\'b1001` gives `x`, not 0 or 1, because the unknown bit could go either way. The case equality `===` compares x and z literally; it is for testbenches, since hardware cannot detect an x.\n\n' +
          '`z` is how you describe a [[Tri-state buffer|tri-state]] output in synthesizable code:',
      },
      {
        type: 'code',
        lang: 'verilog',
        caption: 'A tri-state driver onto a shared 8-bit bus. Only one device may drive at a time; when two drive different values, the simulator shows x — the same rule as VHDL’s std_logic.',
        code: TRI_VLOG,
        mark: [3],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: "How many bits wide is `{2'b10, {3{2'b01}}}`?",
          answer: 8,
          tolerance: 0,
          calc: { expr: '2+3*2', label: '2 bits, plus 3 copies of 2 bits' },
          explain: "The replication `{3{2'b01}}` is three copies of a 2-bit value: 6 bits, 010101. Add the 2 bits of `2'b10`: **8** bits, `10010101`.",
        },
      },
      { type: 'text', md: '## Combinational logic: assign and always @(*)' },
      {
        type: 'text',
        md:
          'Simple logic goes in an `assign`, as in the adder. For anything with `if` or `case`, use an `always @(*)` block. The `@(*)` is its sensitivity list: “wake up whenever anything I read changes”, which is what combinational logic needs. Inside, use blocking assignments (`=`) and make sure **every output gets a value on every path** — the `default` below does that.',
      },
      {
        type: 'code',
        lang: 'verilog',
        caption: 'The 4-to-1 multiplexer for 4-bit words. y is declared reg because it is assigned in an always block, but the hardware is a multiplexer — no storage anywhere.',
        code: MUX_VLOG,
        mark: [5, 7, 12],
      },
      { type: 'text', md: '## Registers: always @(posedge clk)' },
      {
        type: 'code',
        lang: 'verilog',
        caption: 'An 8-bit register with load enable and synchronous reset — the same circuit as the VHDL reg8. Clocked blocks use non-blocking assignments (<=).',
        code: REG_VLOG,
        mark: [6, 7, 8, 9, 10],
      },
      {
        type: 'text',
        md: 'For an **asynchronous** reset, add the reset edge to the sensitivity list. The block then also runs the moment rst rises, and the `if (rst)` must come first:',
      },
      {
        type: 'code',
        lang: 'verilog',
        caption: 'The same register with an asynchronous, active-high reset.',
        code: AREG_VLOG,
        mark: [3],
      },
      { type: 'text', md: '## Blocking and non-blocking assignments' },
      {
        type: 'text',
        md:
          'Inside an `always` block Verilog has two assignments, and choosing the wrong one is the classic Verilog bug.\n\n' +
          '* A [[Blocking assignment|blocking assignment]] `a = b;` takes effect at once: the next statement already sees the new a. It behaves like C.\n' +
          '* A [[Non-blocking assignment|non-blocking assignment]] `a <= b;` reads b now but writes a later: the simulator queues the update and applies all queued updates together, after every block triggered by this clock edge has run. That is exactly how flip-flops behave — they all sample their inputs at the edge, then all change together.\n\n' +
          'The animation shows both on the same code. Watch the values travel straight into the registers (blocking) or into the update queue first (non-blocking).',
      },
      {
        type: 'sim',
        id: 'blocking-nonblocking',
        params: { scenario: 'shift', mode: 'blocking' },
        caption: 'Clock the shift register in both modes. With blocking assignments d races through all three registers in one edge; with non-blocking ones it moves one place per edge. Try the swap example too.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Non-blocking: a shift register', md: '```verilog\n' + NBA_VLOG + '\n```\nEach `<=` reads the value from before the edge, so d moves one flip-flop per clock. The order of the lines does not matter.' },
          { title: 'Blocking: the bug', md: '```verilog\n' + BA_VLOG + '\n```\nEach `=` sees the line above it, so q1, q2 and q3 all get d. Synthesis builds three flip-flops fed from d (or merges them into one) — not a shift register.' },
        ],
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Four rules that prevent most Verilog bugs',
        md: '1. In a clocked `always @(posedge clk)` block, use `<=` only.\n2. In a combinational `always @(*)` block, use `=` only.\n3. Never mix the two in one block.\n4. Assign each variable in exactly one `always` block.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Registers a = 5 and b = 9. On a clock edge this block runs: `always @(posedge clk) begin a = b; b = a; end`. What is b afterward?',
          answer: 9,
          tolerance: 0,
          explain: 'With blocking assignments, `a = b` makes a = 9 at once, and `b = a` then copies that new 9. Both end up **9** — no swap. With `<=` both would read the old values and swap to a = 9, b = 5.',
        },
      },
      { type: 'text', md: '## Parameters and instantiation' },
      {
        type: 'text',
        md: 'A [[Generic / parameter|parameter]] makes a module adjustable, like a VHDL generic. Declare it in `#( … )` before the ports; each instance can override it. (`localparam` declares a constant that cannot be overridden — handy for state codes.)',
      },
      {
        type: 'code',
        lang: 'verilog',
        caption: 'A WIDTH-bit up/down counter. {WIDTH{1\'b0}} is a zero of the right width; count − 1 wraps around from 0 to all ones, like the hardware.',
        code: CNT_VLOG,
        mark: [1, 2, 5, 9],
      },
      {
        type: 'code',
        lang: 'verilog',
        caption: '[[Instantiation]] with a parameter override and named port connections: .port (signal). Positional connection also exists, but breaks silently when someone reorders the ports.',
        code: INST_VLOG,
        mark: [3, 4, 5, 6, 7],
      },
      { type: 'text', md: '## Common mistakes' },
      {
        type: 'table',
        caption: 'Mistakes the compiler will not always catch',
        head: ['Mistake', 'Symptom', 'Fix'],
        rows: [
          ['An output not assigned on every path of `always @(*)` (if without else, case without default)', 'an [[Inferred latch|inferred latch]]; synthesis warns, simulation may look fine', 'assign defaults at the top of the block, or add `else` / `default`'],
          ['Blocking assignments in a clocked block, or `=` and `<=` mixed', 'registers vanish or merge; simulation depends on block order', 'the four rules above'],
          ['The same signal assigned in two `always` blocks or two `assign`s', 'x in simulation, a “multiple drivers” error in synthesis', 'one driver per signal'],
          ['A sensitivity list like `@(a or b)` that misses an input', 'simulation ignores that input, hardware does not', '`@(*)`'],
          ['A misspelled name on the left of an `assign` or in a port connection', 'Verilog quietly creates a new 1-bit wire; the real signal floats (z)', 'put the directive default_nettype none (listing below) at the top of every file'],
          ['Widths that do not match', 'extra bits cut off or zero-filled without an error', 'size every literal, read the lint warnings'],
        ],
      },
      {
        type: 'code',
        lang: 'verilog',
        caption: 'An implicit net. pp is not declared, so Verilog creates it as a new wire; p is never driven and odd reads z — and the compiler only warns. (The site’s HDL simulator is stricter: it reports the undeclared name as an error.)',
        code: NET_VLOG,
        mark: [6, 7],
      },
      {
        type: 'code',
        lang: 'verilog',
        caption: 'With this directive at the top of the file, an undeclared name is a compile error instead of a new wire, and the typo above is caught at once.',
        code: NETTYPE_VLOG,
      },
      {
        type: 'sim',
        id: 'code-to-hardware',
        params: { snippet: 'case', lang: 'verilog' },
        caption: 'A case without default inside always @(*): for sel = 11 y must keep its old value, so a latch appears behind the multiplexer. Press the fix to add the default.',
      },
      { type: 'text', md: '## Putting it together: a traffic-light controller' },
      {
        type: 'text',
        md:
          'A main road has green until a car waits on the side road (input car = 1). Then the lights go yellow for one clock, then red; they stay red while cars keep coming and return to green when the side road is clear. It is a three-state Moore [state machine](#lesson-fsm-design), written in the usual three blocks: state register, next-state logic, output logic. The VHDL version is on the other tab.',
      },
      {
        type: 'code',
        caption: 'A small traffic-light controller. In both languages: a clocked block for the state register, a combinational block for the next state (with a default “stay”), and the outputs decoded from the state.',
        variants: [
          { lang: 'vhdl', code: FSM_VHDL, mark: [12, 13, 30] },
          { lang: 'verilog', code: FSM_VLOG, mark: [5, 6, 7, 8, 18] },
        ],
      },
      {
        type: 'example',
        title: 'Tracing the traffic light',
        problem: 'After reset the controller is in GREEN. On the next six rising clock edges the input car is 0, 1, 0, 1, 1, 0. Which state follows each edge, and what is `light` (red, yellow, green) after the last edge?',
        steps: [
          'Edge 1, car = 0: GREEN stays GREEN (the default “stay”).',
          'Edge 2, car = 1: GREEN → **YELLOW**.',
          'Edge 3, car = 0: YELLOW always goes to **RED** — the input is not even looked at.',
          'Edges 4 and 5, car = 1: RED stays RED while cars come.',
          "Edge 6, car = 0: RED → **GREEN**, so `light` = 001 (`3'b001`, `\"001\"`).",
        ],
        answer: 'GREEN, YELLOW, RED, RED, RED, GREEN; after the last edge light = **001** (green).',
      },
      { type: 'text', md: '## Try it: run Verilog in the simulator\n\nThe [HDL simulator](#hdl) runs Verilog and VHDL right in the browser. Below it holds another small state machine, one that spots the pattern 1-0-1 in a stream of bits (overlaps count, so 1-0-1-0-1 holds two), with a testbench that feeds it bits and checks the output. Press **Run** and read the waveform. Then break it on purpose: change the `GOT101` line to `GOT101: state <= IDLE;` and run again. The detector now misses the second 1-0-1 hidden in 1-0-1-0-1, and the testbench reports each miss in the console. Catching that is its whole job. The [Testbenches](#lesson-testbenches) lesson explains how the testbench half works.' },
      {
        type: 'sim',
        id: 'hdl-sim',
        params: { example: 'fsm', lang: 'verilog' },
        caption: 'A Moore state machine and its testbench. Edit the Design tab and press Run; the full simulator is on the Tools page.',
      },
      {
        type: 'keypoints',
        items: [
          'A module declares its ports in the header (`input`/`output`, `wire`/`reg`, `[msb:lsb]`) and ends with `endmodule`. Verilog is case-sensitive.',
          '`wire` is driven by `assign` or an instance; `reg` is assigned in an `always` block and is a flip-flop only in a clocked block. SystemVerilog’s `logic` replaces both.',
          "Size your literals (`8'hFF`, `4'b1010`). Concatenation `{a, b}` adds widths; replication `{n{x}}` multiplies them.",
          'Every bit is 0, 1, x or z. x means unknown, z undriven; `==` gives x when an unknown bit could change the answer.',
          'Combinational: `assign`, or `always @(*)` with `=` and a value for every output on every path. Registers: `always @(posedge clk)` with `<=`.',
          'Blocking `=` updates at once; non-blocking `<=` updates after all blocks for the edge have run — which is why registers use it.',
          'Parameters (`#(parameter WIDTH = 4)`) make modules reusable; instantiate with `#(.WIDTH(8))` and named ports. The default_nettype none directive turns typos into errors.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: "What is the decimal value of the Verilog literal `8'hA5`?",
        answer: 165,
        tolerance: 0,
        calc: { base: 'hex', value: 'A5', to: 'dec' },
        explain: 'A = 10 and 5: $10 \\cdot 16 + 5 = $ **165** (binary 1010 0101).',
      },
      {
        type: 'numeric',
        q: "How many bits wide is `{4'hF, {2{3'b101}}}`?",
        answer: 10,
        tolerance: 0,
        calc: { expr: '4+2*3', label: '4 bits, plus 2 copies of 3 bits' },
        explain: "4'hF is 4 bits; the replication `{2{3'b101}}` is 2 × 3 = 6 bits. Together **10** bits: 1111 101101.",
      },
      {
        type: 'mcq',
        q: 'Which assignment should you use inside `always @(posedge clk)`?',
        choices: ['Non-blocking, `<=`', 'Blocking, `=`', 'Either; they synthesize to the same thing', '`assign`'],
        answer: 0,
        explain: 'Non-blocking assignments model flip-flops: every register samples its input before any of them changes, so the order of the statements does not matter.',
      },
      {
        type: 'tf',
        q: 'A signal declared as `reg` always becomes a flip-flop in hardware.',
        answer: false,
        explain: '`reg` only means “assigned in a procedural block”. In an `always @(*)` block it becomes combinational logic; only a clocked block makes flip-flops.',
      },
      {
        type: 'multi',
        q: 'Which of these `always @(*)` blocks infer a latch on y?',
        choices: [
          '`if (en) y = d;`',
          '`if (en) y = d; else y = 1\'b0;`',
          '`y = 1\'b0; if (en) y = d;`',
          '`case (s) 2\'b00: y = a; 2\'b01: y = b; endcase`',
        ],
        answer: [0, 3],
        explain: 'In the first and last block y keeps its old value on some paths (en = 0; s = 10 or 11), so it needs storage: a latch. The other two assign y on every path.',
      },
      {
        type: 'mcq',
        q: 'A designer writes a 3-stage shift register with **blocking** assignments in order `q1 = d; q2 = q1; q3 = q2;` inside `always @(posedge clk)`. What does the circuit do?',
        choices: [
          'All three outputs load d on the same edge — it is not a shift register',
          'A correct shift register, because the lines are in the right order',
          'A shift register that moves two places per clock',
          'Nothing: the block is rejected by synthesis',
        ],
        answer: 0,
        explain: 'Each blocking assignment sees the line above it, so q2 and q3 copy the new q1, which is d. Written in the reverse order (q3 first) it would happen to work — which is exactly why you use `<=` and never rely on the order.',
      },
      {
        type: 'match',
        q: 'Match each literal with its meaning.',
        pairs: [
          ["4'b1010", 'four bits, value ten'],
          ["8'hFF", 'eight ones'],
          ["1'bz", 'one bit, high impedance'],
          ["4'bx", 'four unknown bits'],
        ],
        explain: "The number before the apostrophe is the width, the letter the base (b, h, d, o), and x / z may stand in any bit position.",
      },
      {
        type: 'text',
        q: "In simulation, a = 4'b10x1 and b = 4'b1001. What does `a == b` evaluate to? (One character.)",
        answer: ['x', "1'bx"],
        explain: 'Bit 1 of a is unknown, so a could equal b or not: `==` returns **x**. Only `===` would compare the x literally (and return 0).',
      },
      { type: 'gen', exercise: 'verilog-literal-width' },
      { type: 'gen', exercise: 'blocking-nonblocking-result' },
    ],
  });
})();
