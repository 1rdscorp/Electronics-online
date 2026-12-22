/* Digital → HDL & FPGA design — lesson: VHDL basics (entity and architecture, std_logic, numeric_std,
 * concurrent statements, processes, registers, signals versus variables, hierarchy, common mistakes). */
(function () {
  'use strict';
  const R = String.raw;
  const H = EL.hdlKit;
  const S = H.svg;

  /* ------------------------------------------------------------------ listings */
  const MUX_VHDL = `library ieee;
use ieee.std_logic_1164.all;

-- Choose one of four 4-bit words.
entity mux4x4 is
  port (
    a, b, c, d : in  std_logic_vector(3 downto 0);
    sel        : in  std_logic_vector(1 downto 0);
    y          : out std_logic_vector(3 downto 0)
  );
end entity mux4x4;

architecture rtl of mux4x4 is
begin
  with sel select
    y <= a when "00",
         b when "01",
         c when "10",
         d when others;
end architecture rtl;`;

  const WHEN_VHDL = `architecture priority of mux4x4 is
begin
  y <= a when sel = "00" else
       b when sel = "01" else
       c when sel = "10" else
       d;
end architecture priority;`;

  const PROC_VHDL = `architecture proc of mux4x4 is
begin
  process (all)                -- VHDL-2008
  begin
    case sel is
      when "00"   => y <= a;
      when "01"   => y <= b;
      when "10"   => y <= c;
      when others => y <= d;
    end case;
  end process;
end architecture proc;`;

  const ADD_VHDL = `library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity add8 is
  port (
    a, b : in  std_logic_vector(7 downto 0);
    sum  : out std_logic_vector(7 downto 0);
    cout : out std_logic
  );
end entity add8;

architecture rtl of add8 is
  signal s9 : unsigned(8 downto 0);
begin
  -- widen to 9 bits so the carry is kept
  s9   <= ('0' & unsigned(a)) + ('0' & unsigned(b));
  sum  <= std_logic_vector(s9(7 downto 0));
  cout <= s9(8);
end architecture rtl;`;

  const REG_VHDL = `library ieee;
use ieee.std_logic_1164.all;

entity reg8 is
  port (
    clk, rst, en : in  std_logic;
    d            : in  std_logic_vector(7 downto 0);
    q            : out std_logic_vector(7 downto 0)
  );
end entity reg8;

architecture rtl of reg8 is
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then              -- synchronous
        q <= (others => '0');
      elsif en = '1' then
        q <= d;
      end if;                        -- else: keep q
    end if;
  end process;
end architecture rtl;`;

  const AREG_VHDL = `architecture async_rst of reg8 is
begin
  process (clk, rst)
  begin
    if rst = '1' then                -- at once
      q <= (others => '0');
    elsif rising_edge(clk) then
      if en = '1' then
        q <= d;
      end if;
    end if;
  end process;
end architecture async_rst;`;

  const SWAP_VHDL = `-- a and b are signals. Both assignments read
-- the values from before the clock edge.
process (clk)
begin
  if rising_edge(clk) then
    a <= b;
    b <= a;          -- a and b swap places
  end if;
end process;`;

  const CNT_VHDL = `library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity updown is
  generic (WIDTH : positive := 4);
  port (
    clk, rst : in  std_logic;
    up       : in  std_logic;
    count    : out unsigned(WIDTH - 1 downto 0)
  );
end entity updown;

architecture rtl of updown is
  signal n : unsigned(WIDTH - 1 downto 0);
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        n <= (others => '0');
      elsif up = '1' then
        n <= n + 1;
      else
        n <= n - 1;
      end if;
    end if;
  end process;

  count <= n;
end architecture rtl;`;

  const INST_VHDL = `-- in the architecture of the parent design:
-- an 8-bit counter driven by the signal dir
u_level : entity work.updown
  generic map (WIDTH => 8)
  port map (
    clk   => clk,
    rst   => rst,
    up    => dir,
    count => level
  );`;

  const COMP_VHDL = `architecture rtl of top is
  component updown is
    generic (WIDTH : positive := 4);
    port (
      clk, rst : in  std_logic;
      up       : in  std_logic;
      count    : out unsigned(WIDTH - 1 downto 0)
    );
  end component updown;

  signal level : unsigned(7 downto 0);
begin
  u_level : updown
    generic map (WIDTH => 8)
    port map (clk => clk, rst => rst,
              up => dir, count => level);
end architecture rtl;`;

  const SENS_VHDL = `-- Wrong: b is missing from the list.
process (a)
begin
  y <= a and b;
end process;`;

  const DRV_VHDL = `-- Wrong: y has two drivers.
y <= a and b;
y <= a or c;`;

  const REG_VLOG = `module reg8 (
  input  wire       clk, rst, en,
  input  wire [7:0] d,
  output reg  [7:0] q
);
  always @(posedge clk) begin
    if (rst)
      q <= 8'd0;
    else if (en)
      q <= d;
  end
endmodule`;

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

  /* ------------------------------------------------------------------ figures */
  /** The numeric_std conversion map: std_logic_vector ⇄ unsigned / signed ⇄ integer. */
  function convSvg(narrow) {
    const label = 'Conversions: std_logic_vector to unsigned or signed by a type cast and back with std_logic_vector(); unsigned or signed to integer with to_integer, and back with to_unsigned or to_signed, which need a width.';
    const box = (x, y, w, h, t, sub, col) => S.boxMono(x, y, w, h, t, sub, { col: col || 'var(--c-ink)', size: 13 });
    const lab = (x, y, s, o = {}) => S.mono(x, y, s, Object.assign({ size: 11.5, w: 600, col: 'var(--c-ink)' }, o));
    if (!narrow) {
      const W = 680, Hh = 232;
      let s = S.open(W, Hh, label);
      s += box(8, 16, 132, 196, 'std_logic_vector', 'just bits', 'var(--c-muted)');
      s += box(296, 16, 104, 72, 'unsigned', '0 … 2ⁿ − 1', 'var(--c-digital)');
      s += box(296, 140, 104, 72, 'signed', '−2ⁿ⁻¹ … 2ⁿ⁻¹ − 1', 'var(--c-digital)');
      s += box(560, 16, 112, 196, 'integer', 'a number', 'var(--c-accent)');
      [[52, 'u', 'unsigned'], [176, 's', 'signed']].forEach(([y, v, ty]) => {
        // left pair: casts
        s += S.arrow([[142, y - 8], [294, y - 8]], { w: 1.6 });
        s += S.arrow([[294, y + 8], [142, y + 8]], { w: 1.6 });
        s += lab(218, y - 15, ty + '(v)', { anchor: 'middle' });
        s += lab(218, y + 27, 'std_logic_vector(' + v + ')', { anchor: 'middle' });
        // right pair: conversion functions
        s += S.arrow([[402, y - 8], [558, y - 8]], { w: 1.6, col: 'var(--c-accent)' });
        s += S.arrow([[558, y + 8], [402, y + 8]], { w: 1.6, col: 'var(--c-accent)' });
        s += lab(480, y - 15, 'to_integer(' + v + ')', { anchor: 'middle' });
        s += lab(480, y + 27, 'to_' + ty + '(n, 8)', { anchor: 'middle' });
      });
      s += S.text(218, 118, 'type casts: same bits', { anchor: 'middle', size: 11, w: 600, col: 'var(--c-muted)' });
      s += S.text(480, 118, 'functions: need a width', { anchor: 'middle', size: 11, w: 600, col: 'var(--c-accent)' });
      return s + '</svg>';
    }
    const W = 340, Hh = 380;
    let s = S.open(W, Hh, label);
    s += box(8, 8, 324, 50, 'std_logic_vector', 'just bits', 'var(--c-muted)');
    s += box(8, 162, 150, 56, 'unsigned', '0 … 2ⁿ − 1', 'var(--c-digital)');
    s += box(182, 162, 150, 56, 'signed', '−2ⁿ⁻¹ … 2ⁿ⁻¹ − 1', 'var(--c-digital)');
    s += box(8, 322, 324, 50, 'integer', 'a number', 'var(--c-accent)');
    [[8, 'u', 'unsigned'], [182, 's', 'signed']].forEach(([x, v, ty]) => {
      const a = x + 14, b = x + 28;
      s += S.arrow([[a, 60], [a, 160]], { w: 1.6 });
      s += S.arrow([[b, 160], [b, 60]], { w: 1.6 });
      s += lab(b + 8, 98, '↓ ' + ty + '(v)', { size: 10.5 });
      s += lab(b + 8, 126, '↑ std_logic_', { size: 10.5 });
      s += lab(b + 8, 140, '  vector(' + v + ')', { size: 10.5 });
      s += S.arrow([[a, 220], [a, 320]], { w: 1.6, col: 'var(--c-accent)' });
      s += S.arrow([[b, 320], [b, 220]], { w: 1.6, col: 'var(--c-accent)' });
      s += lab(b + 8, 260, '↓ to_integer(' + v + ')', { size: 10.5 });
      s += lab(b + 8, 288, '↑ to_' + ty + '(n, 8)', { size: 10.5 });
    });
    return s + '</svg>';
  }

  /** Synchronous against asynchronous reset. */
  function resetSvg(narrow) {
    const P = narrow ? 44 : 84, x0 = narrow ? 92 : 150;
    return S.timing({
      W: x0 + 6 * P + 10, x0, P, t1: 6, top: 14, rowH: narrow ? 34 : 38, size: narrow ? 11 : 12,
      label: 'Timing diagram: rst goes high between clock edges. The asynchronous register clears at once, the synchronous one at the next rising edge. Both load d again at the first edge after rst has gone low.',
      edges: [1, 2, 3, 4, 5, 6],
      shade: [[1.3, 2, 'var(--c-warn)']],
      rows: [
        { name: 'clk', kind: 'clk' },
        { name: 'rst', kind: 'bit', ch: [[0, 0], [1.3, 1], [2.6, 0]] },
        { name: narrow ? 'q sync' : 'q (sync)', kind: 'bus', ch: [[0, 'A5'], [2, '00'], [3, 'A5']], col: 'var(--c-digital)' },
        { name: narrow ? 'q async' : 'q (async)', kind: 'bus', ch: [[0, 'A5'], [1.3, '00'], [3, 'A5']], col: 'var(--c-accent)' },
      ],
    });
  }

  EL.lesson({
    id: 'vhdl-basics',
    subcategory: 'hdl-fpga',
    title: 'VHDL basics',
    summary: 'Read and write synthesizable VHDL: entities and architectures, std_logic and numeric_std, concurrent statements, processes, registers, signals against variables, and hierarchy.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Write an entity and architecture with typed ports, and convert correctly between std_logic_vector, unsigned, signed and integer',
      'Describe combinational logic with concurrent assignments (when…else, with…select) and with processes',
      'Describe registers with rising_edge, an enable and a synchronous or asynchronous reset',
      'Explain why a signal assigned in a process changes only after a delta cycle while a variable changes at once',
      'Build a hierarchy with entity instantiation, port maps and generics, and avoid incomplete sensitivity lists, inferred latches and multiple drivers',
    ],
    references: [
      { book: 'brown', where: 'Sections 2.10 and 4.6 (VHDL for combinational circuits)' },
      { book: 'brown', where: 'Sections 5.12–5.13 and Appendix A (VHDL reference, A.11 common errors)' },
      { book: 'mano', where: 'Sections 2-9, 4-7 and 6-11 (VHDL)' },
      { book: 'hwang', where: 'Appendix D, VHDL summary' },
      { book: 'kleitz', where: 'VHDL is taught by example through the book: 4-3, 5-6 Entering a Truth Table in VHDL Using a Vector Signal, 8-2, 8-4, 10-4, 10-5, 12-10, 13-6, 13-12; Appendix E VHDL Language Reference' },
    ],
    tags: ['vhdl', 'std_logic', 'numeric_std', 'process', 'delta cycle'],
    blocks: [
      {
        type: 'text',
        md:
          'Think of a chip’s datasheet: the first page shows the pins — names, directions, widths — and the rest explains what happens inside. A VHDL design is written the same way. The [[Entity|entity]] is the pin page; the [[Architecture (VHDL)|architecture]] is the inside.\n\n' +
          'You met a first VHDL design in [hardware description languages](#lesson-hdl-intro). This lesson goes through the language piece by piece, always with the hardware each line becomes. [[VHDL]] is strict — it checks types and widths before it will simulate anything — which feels slow at first and saves hours of debugging later.',
      },
      { type: 'text', md: '## The skeleton: library, entity, architecture' },
      {
        type: 'code',
        lang: 'vhdl',
        caption: 'A 4-to-1 multiplexer for 4-bit words: the three parts of every VHDL design file.',
        code: MUX_VHDL,
        mark: [1, 2, 5, 11, 13, 20],
      },
      {
        type: 'text',
        md:
          '* **`library ieee; use ieee.std_logic_1164.all;`** makes the standard logic types visible. Almost every file starts with these lines; add `use ieee.numeric_std.all;` when you do arithmetic.\n' +
          '* **The entity** names the design and lists its [[Port|ports]]: each has a name, a [[Port mode|mode]] and a type. `std_logic_vector(3 downto 0)` is a 4-bit bus whose bit 3 is the most significant.\n' +
          '* **The architecture** says what the design does. Declarations (inner signals, constants, types) go between `is` and `begin`; the statements go between `begin` and `end`. One entity may have several architectures — the [hdl-intro](#lesson-hdl-intro) voter had three.\n\n' +
          'VHDL ignores capital letters (`SEL` and `sel` are the same name), comments run from `--` to the end of the line, and every statement ends with a semicolon.',
      },
      {
        type: 'table',
        caption: 'Port modes',
        head: ['Mode', 'Direction', 'Use it for'],
        rows: [
          ['**in**', 'into the design', 'inputs: clocks, data, control'],
          ['**out**', 'out of the design', 'outputs. Before VHDL-2008 an `out` port could not be read inside the architecture — copy it from an inner signal'],
          ['**inout**', 'both ways', 'bidirectional pins with a tri-state driver (a data bus to a memory chip)'],
          ['**buffer**', 'out, readable inside', 'rarely used; an inner signal plus `out` does the same job'],
        ],
      },
      { type: 'text', md: '## std_logic: nine values for one wire' },
      {
        type: 'text',
        md:
          'A real wire is not just 0 or 1. It can be undriven, driven by two outputs that disagree, pulled weakly by a resistor, or not yet initialized. [[std_logic]] (from the standard IEEE 1164) has a value for each of these, so a simulation can show you what a real board would do.',
      },
      {
        type: 'table',
        caption: 'The nine std_logic values',
        head: ['Value', 'Name', 'Where you meet it'],
        rows: [
          ["`'0'` `'1'`", 'forcing 0 and 1', 'normal logic levels from a driving output'],
          ["`'Z'`", 'high impedance', 'a tri-state output that is switched off; one driver of a shared bus'],
          ["`'U'`", 'uninitialized', 'a signal that has never been assigned — a register without reset at the start of simulation'],
          ["`'X'`", 'forcing unknown', 'two drivers fighting (0 against 1), or a calculation from an unknown value'],
          ["`'L'` `'H'`", 'weak 0 and 1', 'pull-down and pull-up resistors: any forcing value wins over them'],
          ["`'W'`", 'weak unknown', 'a pull-up against a pull-down'],
          ["`'-'`", 'don’t care', 'in comparisons and truth tables, to let synthesis choose'],
        ],
      },
      {
        type: 'text',
        md:
          'Synthesis only builds `0`, `1` and `Z` (and uses `-` for optimization); the others exist for simulation. When several drivers share one signal, a [[Resolution function|resolution function]] combines them using the table in the bench below: a strong value beats a weak one beats `Z`, and two different strong values give `X`. Try a bus conflict and a pull-up.',
      },
      {
        type: 'sim',
        id: 'std-logic-resolution',
        params: { n: 2, d1: '1', d2: 'Z' },
        caption: 'Set the drivers and read the resolved value from the IEEE 1164 table — and what a 3.3 V board would show: voltage on the wire and the current between the drivers.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: "A tri-state bus has three drivers: `'Z'`, `'0'` and `'H'` (a pull-up resistor). What value does the signal resolve to?",
          choices: ["`'0'`", "`'H'`", "`'X'`", "`'W'`"],
          answer: 0,
          explain: "`'Z'` does not drive at all, and the forcing `'0'` beats the weak `'H'` of the pull-up. On the board the output transistor pulls the line low against the resistor.",
        },
      },
      { type: 'text', md: '## Numbers: numeric_std' },
      {
        type: 'text',
        md:
          'A `std_logic_vector` is just a row of bits; VHDL will not add two of them, because it cannot know whether `"1111"` means 15 or −1. The package `ieee.numeric_std` adds two types with the same bits but a number meaning: `unsigned` and `signed` ([two’s complement](#lesson-signed-numbers)). For counting and indexing there is also `integer` (with a range, such as `natural range 0 to 255`).\n\n' +
          'Moving between them is explicit. Between vectors of the same width you write a **type cast** — the bits stay the same, only the meaning changes. To and from `integer` you call a **conversion function**, and going to a vector needs the width.',
      },
      {
        type: 'figure',
        svg: convSvg(false),
        svgNarrow: convSvg(true),
        caption: 'The numeric_std conversion map. Type casts between std_logic_vector and unsigned or signed keep the bits and change only their meaning; the functions to_integer, to_unsigned and to_signed compute a number, and the last two need the number of bits.',
      },
      {
        type: 'formula',
        tex: R`N_{u} = b_{7}2^{7} + b_{6}2^{6} + \dots + b_{0} \qquad N_{s} = -b_{7}2^{7} + b_{6}2^{6} + \dots + b_{0}`,
        caption: 'What to_integer returns for an 8-bit unsigned and an 8-bit signed value',
        where: [[R`b_{7} \dots b_{0}`, 'the bits; b₇ is the most significant, the leftmost in a literal such as "11001000"'], ['N_{u}', 'value of unsigned(v): 0 to 255'], ['N_{s}', 'value of signed(v): −128 to 127; the top bit counts −128']],
      },
      {
        type: 'code',
        lang: 'vhdl',
        caption: 'An 8-bit adder with carry out. The ports stay std_logic_vector (the usual style at the edge of a design); the arithmetic is done in unsigned, one bit wider so the carry survives.',
        code: ADD_VHDL,
        mark: [3, 17, 18, 19],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Use numeric_std, not std_logic_arith',
        md: 'Older code and some textbooks use `ieee.std_logic_arith` and `std_logic_unsigned`. Despite the `ieee` name they are not IEEE standards, and mixing them with `numeric_std` causes confusing type clashes. Write new code with `ieee.numeric_std` only.',
      },
      {
        type: 'example',
        title: 'Reading one byte four ways',
        problem: 'A signal `v : std_logic_vector(7 downto 0)` holds `"11001000"`. What is `to_integer(unsigned(v))`? `to_integer(signed(v))`? And what bits does `unsigned(v) + 100` give in 8 bits?',
        steps: [
          R`As unsigned, add the place values of the 1 bits: $128 + 64 + 8 = 200$.`,
          R`As signed, the top bit counts $-128$ instead of $+128$: $-128 + 64 + 8 = -56$. (Check: $200 - 256 = -56$.)`,
          R`$200 + 100 = 300$ does not fit in 8 bits. numeric_std keeps the low 8 bits: $300 - 256 = 44$.`,
          '$44 = 32 + 8 + 4$ = `"00101100"`. The carry is lost unless you widen first, as the adder above does.',
        ],
        answer: 'unsigned: **200**; signed: **−56**; `unsigned(v) + 100` = `"00101100"` (44), because the sum wraps around modulo 256.',
      },
      { type: 'text', md: '## Concurrent statements' },
      {
        type: 'text',
        md:
          'Every statement directly inside an architecture is a [[Concurrent statement|concurrent statement]]: a piece of hardware that is always active. Besides the plain `y <= a and b;` there are two conditional forms.\n\n' +
          '* **`with sel select`** (the selected signal assignment, in the listing above) lists every value of one selector — a plain [multiplexer](#lesson-multiplexers). Every possible value must be covered, so end with `when others`.\n' +
          '* **`when … else`** (the conditional signal assignment) tests conditions in order, and the first true one wins. Conditions may test different signals, so it describes priority logic.',
      },
      {
        type: 'code',
        lang: 'vhdl',
        caption: 'The same multiplexer with when…else. With mutually exclusive conditions it gives the same hardware; with overlapping conditions the first one listed has priority.',
        code: WHEN_VHDL,
        mark: [3, 4, 5, 6],
      },
      { type: 'text', md: '## Processes' },
      {
        type: 'text',
        md:
          'A [[Process|process]] lets you write logic as a little algorithm with `if`, `case` and variables. Inside it the statements are [[Sequential statement|sequential]]: they are read from top to bottom. The process as a whole is still one concurrent statement — one block of hardware next to all the others.\n\n' +
          'A process wakes up when a signal in its [[Sensitivity list|sensitivity list]] changes, runs to its end and goes to sleep again. For combinational logic every signal the process reads must be in the list; VHDL-2008 lets you write `process (all)` and never forget one.',
      },
      {
        type: 'code',
        lang: 'vhdl',
        caption: 'The multiplexer once more, as a process with a case statement. Each branch assigns y, so this is pure combinational logic.',
        code: PROC_VHDL,
        mark: [3, 5, 9],
      },
      { type: 'text', md: '## Registers' },
      {
        type: 'text',
        md:
          'A process that only reacts to a clock edge describes [flip-flops](#lesson-flip-flops). `rising_edge(clk)` is true exactly at the moment the clock goes from 0 to 1; everything assigned inside that `if` is stored in a register and changes only then.',
      },
      {
        type: 'code',
        lang: 'vhdl',
        caption: 'An 8-bit register with a load enable and a synchronous reset. When neither rst nor en is 1 the process assigns nothing, so q keeps its value — exactly what a register should do.',
        code: REG_VHDL,
        mark: [14, 16, 17, 18, 19, 20],
      },
      {
        type: 'text',
        md:
          'The reset above is **synchronous**: it is just another condition checked at the clock edge. An **asynchronous** reset acts at once, without waiting for the clock. It must then be in the sensitivity list and be tested *before* the clock edge:',
      },
      {
        type: 'code',
        lang: 'vhdl',
        caption: 'The same register with an asynchronous reset. Synthesis maps it to the clear input of the flip-flops.',
        code: AREG_VHDL,
        mark: [3, 5, 7],
      },
      {
        type: 'figure',
        svg: resetSvg(false),
        svgNarrow: resetSvg(true),
        caption: 'Reset pulse between two clock edges, with en = 1 and d = A5. The asynchronous register clears at once (shaded); the synchronous one waits for the next rising edge. Both load A5 again at the first edge after rst falls.',
      },
      {
        type: 'text',
        md: 'Inside the synthesis tool, the enable and the synchronous reset turn into multiplexers in front of the flip-flops’ D inputs. Choose the “Register with enable and reset” snippet below to see it, and give the clock a few pulses.',
      },
      {
        type: 'sim',
        id: 'code-to-hardware',
        params: { snippet: 'enrst', lang: 'vhdl' },
        caption: 'The register’s process and the hardware synthesis infers from it: two multiplexers and a D flip-flop, with q fed back to hold its value.',
      },
      { type: 'text', md: '## Signals and variables' },
      {
        type: 'text',
        md:
          'This is the rule that surprises everyone coming from software. A [[Signal (HDL)|signal]] assigned in a process does **not** change while the process runs: `s <= x + 1;` only *schedules* the new value. The signal takes it after the process has suspended, one [[Delta cycle|delta cycle]] later — a step of zero simulated time. Any line after the assignment still reads the old value.\n\n' +
          'A [[Variable (VHDL)|variable]], declared inside a process and assigned with `:=`, changes immediately, like a variable in C. Use it for intermediate results inside one process; use signals to connect processes and to make registers.\n\n' +
          'The animation runs one process with both kinds side by side. Change x and follow the delta cycles.',
      },
      {
        type: 'sim',
        id: 'delta-cycles',
        params: { full: true },
        caption: 'One process, a variable v and a signal s. Watch y1 use the new v at once while y2 still sees the old s — then remove s from the sensitivity list and see y2 go stale.',
      },
      {
        type: 'code',
        lang: 'vhdl',
        caption: 'Because signals update together after the process, these two lines swap a and b on every clock edge — the same as two registers wired crosswise. With variables the second line would see the new a, and both would end up equal.',
        code: SWAP_VHDL,
        mark: [6, 7],
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A clocked process contains `s <= s + 1;` followed by `y <= s;` (both signals). Before the clock edge s = 4 and y = 0. What is y after the edge?',
          answer: 4,
          tolerance: 0,
          explain: 'Both assignments read the values from before the edge: s becomes 5, and y gets the *old* s, **4**. In hardware y is a second register fed from the output of register s.',
        },
      },
      { type: 'text', md: '## Hierarchy: generics, instances and port maps' },
      {
        type: 'text',
        md:
          'Big designs are trees of small ones. A [[Generic / parameter|generic]] makes a design adjustable — a width, a depth, a timeout — and each copy can choose its own value. Here is an up/down [counter](#lesson-counters) whose width is a generic:',
      },
      {
        type: 'code',
        lang: 'vhdl',
        caption: 'A WIDTH-bit up/down counter. The generic sets the width of the port and of the inner signal n; n + 1 and n − 1 wrap around at the ends, like the hardware.',
        code: CNT_VHDL,
        mark: [6, 10, 15, 23, 25],
      },
      {
        type: 'text',
        md: 'To use it, the parent architecture places an [[Instantiation|instance]]. The `generic map` sets WIDTH for this copy, and the [[Port map|port map]] connects each port (left of `=>`) to a signal of the parent (right). Connect by name like this, not by position: it survives reordered ports and reads like a wiring list.',
      },
      {
        type: 'code',
        lang: 'vhdl',
        caption: 'Entity instantiation of an 8-bit counter. u_level is the instance label; work is the library your own design units are compiled into.',
        code: INST_VHDL,
        mark: [3, 4, 5],
      },
      {
        type: 'reveal',
        title: 'Component instantiation: the older style',
        md: 'Before VHDL-93 you had to declare a **component** — a copy of the entity’s interface — in the parent before you could instantiate it. You will see this style in older code and in many textbooks; it does the same thing:\n\n```vhdl\n' + COMP_VHDL + '\n```',
      },
      { type: 'text', md: '## Common mistakes' },
      {
        type: 'table',
        caption: 'Three classic mistakes',
        head: ['Mistake', 'What happens', 'Fix'],
        rows: [
          ['Incomplete sensitivity list in a combinational process', 'simulation ignores changes of the missing signal; synthesis builds the full logic anyway — simulation and hardware disagree', '`process (all)`'],
          ['An output not assigned on every path of a combinational process (`if` without `else`, `case` without a value in every branch)', 'the output must remember its old value, so synthesis builds an [[Inferred latch|inferred latch]]', 'assign a default at the top of the process, or cover every branch'],
          ['Two processes (or two concurrent statements) drive the same signal', 'a std_logic signal resolves to `X`; synthesis reports multiple drivers', 'drive each signal from exactly one place; use a multiplexer'],
        ],
      },
      {
        type: 'code',
        lang: 'vhdl',
        caption: 'Incomplete sensitivity list: in simulation y ignores changes of b, while the synthesized AND gate does not. VHDL-2008’s process (all) prevents it.',
        code: SENS_VHDL,
        mark: [2],
      },
      {
        type: 'code',
        lang: 'vhdl',
        caption: 'Multiple drivers: legal VHDL for std_logic (it resolves), but whenever the two disagree y reads X, and no FPGA can build it.',
        code: DRV_VHDL,
        mark: [2, 3],
      },
      {
        type: 'sim',
        id: 'code-to-hardware',
        params: { snippet: 'if', lang: 'vhdl' },
        caption: 'The latch in action: with en = 0 the output holds whatever it last had. Press the fix to add an else branch and watch the latch become an AND gate. Then try “case with a missing branch” and “Two assignments to one signal”.',
      },
      {
        type: 'example',
        title: 'Tracing the up/down counter',
        problem: 'The 4-bit counter (WIDTH = 4) has just been reset, so count = 0. On the next six rising clock edges rst = 0 and up is 1, 1, 0, 0, 0, 1. What is count after each edge?',
        steps: [
          'Edges 1 and 2, up = 1: n + 1 each time → **1**, then **2**.',
          'Edges 3 and 4, up = 0: n − 1 → **1**, then **0**.',
          'Edge 5, up = 0 with n = 0: $0 - 1$ wraps around in 4-bit unsigned to $2^{4} - 1 = 15$ (`"1111"`). No error, no negative number — the same as the hardware counter.',
          'Edge 6, up = 1: 15 + 1 wraps around to **0**.',
        ],
        answer: 'count = 1, 2, 1, 0, **15**, 0.',
      },
      {
        type: 'reveal',
        title: 'The register and the counter in Verilog',
        md: 'For comparison, the same two designs in Verilog — the [Verilog basics](#lesson-verilog-basics) lesson explains them line by line:\n\n```verilog\n' + REG_VLOG + '\n```\n\n```verilog\n' + CNT_VLOG + '\n```',
      },
      { type: 'text', md: '## Try it: run VHDL in the simulator\n\nThe [HDL simulator](#hdl) runs VHDL and Verilog right in the browser. Below it holds a 4-bit counter like the one above, with a testbench that clocks it and checks every value. Press **Run** and read the waveform. Then break the design on purpose (make it count by 2) and run again: the testbench, which still expects 0, 1, 2, …, reports each wrong value in the console. Catching that is its whole job. The [Testbenches](#lesson-testbenches) lesson explains how the testbench half works.' },
      {
        type: 'sim',
        id: 'hdl-sim',
        params: { example: 'counter4', lang: 'vhdl' },
        caption: 'A counter and its self-checking testbench. Edit the Design tab and press Run; the full simulator is on the Tools page.',
      },
      {
        type: 'keypoints',
        items: [
          'A VHDL design is an entity (ports: name, mode, type) and an architecture (declarations, then concurrent statements). Start with `library ieee;` and `use ieee.std_logic_1164.all;`.',
          "std_logic has nine values. Hardware builds '0', '1' and 'Z'; 'U', 'X', 'W' and the weak values tell you in simulation what a board would do. A resolution function combines several drivers.",
          'Do arithmetic in `unsigned` or `signed` from `ieee.numeric_std`. Cast between vectors of equal width; use `to_integer`, `to_unsigned(n, w)` and `to_signed(n, w)` for integers.',
          '`with … select` and `when … else` are concurrent; a process holds sequential statements and wakes on its sensitivity list — use `process (all)` for combinational logic.',
          'A register is a process with `if rising_edge(clk)`; a synchronous reset is tested inside that `if`, an asynchronous one before it and in the sensitivity list.',
          'A signal assigned in a process changes one delta cycle later, after the process suspends; a variable (`:=`) changes at once.',
          'Instantiate with `entity work.name`, a `generic map` and a named `port map`. Watch for incomplete sensitivity lists, inferred latches and multiple drivers.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which package do you need to add two `unsigned` numbers in standard VHDL?',
        choices: ['`ieee.numeric_std`', '`ieee.std_logic_arith`', '`ieee.std_logic_1164` alone', '`std.textio`'],
        answer: 0,
        explain: '`ieee.numeric_std` defines `unsigned`, `signed` and their arithmetic. `std_logic_arith` is an old vendor package, not an IEEE standard; `std_logic_1164` only defines the logic types.',
      },
      {
        type: 'tf',
        q: 'A variable assigned with `:=` inside a process has its new value on the very next line of that process.',
        answer: true,
        explain: 'Variables update immediately. Signals assigned with `<=` keep their old value until the process suspends and the delta cycle ends.',
      },
      {
        type: 'text',
        q: "Two drivers on one std_logic signal: one drives `'1'`, the other `'L'` (a weak 0 from a pull-down). What does the signal resolve to? (Type the single character.)",
        answer: H.stdAnswers('1'),
        explain: "A forcing value beats a weak one, so the result is **'1'**. Electrically, the output pulls the line high against the pull-down resistor.",
      },
      {
        type: 'numeric',
        q: 'What is `to_integer(signed(v))` for `v = "11110110"`?',
        answer: -10,
        tolerance: 0,
        calc: [{ base: 'bin', value: '11110110', to: 'dec', label: 'Unsigned value of the bits' }, { expr: 'Ans-256', label: 'The top bit is 1, so subtract 2⁸ = 256' }],
        explain: 'As unsigned the bits are 246; as signed the top bit counts −128 instead of +128: 246 − 256 = **−10**.',
      },
      {
        type: 'mcq',
        q: 'What does synthesis build from `process (clk) begin if rising_edge(clk) then q <= d; end if; end process;`?',
        choices: ['A D flip-flop', 'A D latch', 'A wire from d to q', 'A 2-to-1 multiplexer'],
        answer: 0,
        explain: 'q changes only at the rising edge of clk and holds its value otherwise: an edge-triggered D flip-flop.',
      },
      {
        type: 'multi',
        q: 'Which of these combinational processes infer a latch on y?',
        choices: [
          '`if en = \'1\' then y <= d; end if;`',
          '`if en = \'1\' then y <= d; else y <= \'0\'; end if;`',
          '`y <= \'0\'; if en = \'1\' then y <= d; end if;`',
          '`case s is when "00" => y <= a; when "01" => y <= b; when others => null; end case;`',
        ],
        answer: [0, 3],
        explain: 'y must keep its value when en = 0 in the first process, and for s = "10" or "11" in the last one — both need memory, so both infer a latch. The second covers every path, and the third assigns a default before the `if`, so y is always assigned.',
      },
      {
        type: 'order',
        q: 'Put the parts of a VHDL design file in order.',
        items: ['`library ieee;`', '`use ieee.std_logic_1164.all;`', '`entity … is port (…); end entity;`', '`architecture … of … is` (declarations)', '`begin` (concurrent statements)', '`end architecture;`'],
        explain: 'Libraries and use clauses first, then the entity (the interface), then the architecture: declarations between `is` and `begin`, statements between `begin` and `end`.',
      },
      {
        type: 'match',
        q: 'Match each port mode with its use.',
        pairs: [
          ['in', 'an input such as a clock or data'],
          ['out', 'an output driven by the design'],
          ['inout', 'a bidirectional pin with a tri-state driver'],
        ],
        explain: '`in` and `out` cover almost every port; `inout` is for pins that both drive and read, such as a shared data bus.',
      },
      { type: 'gen', exercise: 'std-logic-resolve' },
      { type: 'gen', exercise: 'numeric-std-conversion' },
    ],
  });
})();
