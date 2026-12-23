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
  const C = S.C;

  /** The multiplexer as a box: the entity is the outline with its ports, the architecture is what sits inside. */
  function entitySvg() {
    let s = S.open(660, 316, 'The design mux4x4 as a box. The entity is the outline with the 4-bit input ports a, b, c and d, the 2-bit input sel and the 4-bit output y; the architecture rtl is the 4-to-1 multiplexer inside. One port declaration reads: name sel, mode in, type std_logic_vector(1 downto 0), a 2-bit bus.');
    const bx = 196, by = 30, bw = 226, bh = 200;
    s += S.rect(bx, by, bw, bh, { r: 10, w: 2.2, fill: 'var(--c-sim-bg)' });
    s += S.tint(bx + 14, by + 30, bw - 28, bh - 44, C.acc, { w: 1.4, dash: '5 4', op: 0.09 });
    s += S.sig(bx + 14, by + 20, 'mux4x4', { size: 13.5, w: 700 });
    const m = S.sel(bx + 84, by + 42, 84, 112, 4, { labels: ['00', '01', '10', 'others'], k: 10 });
    'abcd'.split('').forEach((nm, k) => {
      const y = m.ins[k][1];
      s += S.wire([[bx - 70, y], m.ins[k]]) + S.head(bx - 12, y, 0, { col: C.wire, head: 9 });
      s += S.busmark(bx - 42, y, 4);
      s += S.sig(bx - 78, y + 4.5, nm, { anchor: 'end', size: 13.5, w: 700 });
    });
    const ys = by + bh - 28;
    s += S.wire([[bx - 70, ys], [m.sel[0], ys], m.sel]) + S.head(bx - 12, ys, 0, { col: C.wire, head: 9 });
    s += S.busmark(bx - 42, ys, 2);
    s += S.sig(bx - 78, ys + 4.5, 'sel', { anchor: 'end', size: 13.5, w: 700 });
    s += m.svg;
    s += S.arrow([m.out, [bx + bw + 62, m.out[1]]], { col: C.wire, w: 2, head: 9 });
    s += S.busmark(bx + bw + 28, m.out[1], 4);
    s += S.sig(bx + bw + 70, m.out[1] + 4.5, 'y', { size: 13.5, w: 700 });
    s += S.sig(bx + bw + 20, by + 22, 'entity mux4x4', { w: 700, size: 13 });
    s += S.note(bx + bw + 20, by + 40, 'the outline and its ports');
    s += S.sig(bx + bw + 20, by + bh - 34, 'architecture rtl', { w: 700, size: 13, col: C.acc });
    s += S.note(bx + bw + 20, by + bh - 16, 'what is inside the box');
    // one port declaration, piece by piece
    const line = 'sel : in  std_logic_vector(1 downto 0)';
    const cw = 13 * 0.6, x0 = 330 - (line.length * cw) / 2;
    s += S.sig(x0, 262, line, { size: 13, w: 700 });
    s += S.under(x0, x0 + 3 * cw, 268, 'name', { gap: 18 });
    s += S.under(x0 + 6 * cw, x0 + 8 * cw, 268, 'mode', { gap: 18 });
    s += S.under(x0 + 10 * cw, x0 + line.length * cw, 268, 'type: a bus of 2 bits', { gap: 18 });
    return s + S.close();
  }

  /** Index direction of a vector: 7 downto 0 against 0 to 7, with the same eight bits. */
  function vectorSvg() {
    let s = S.open(680, 262, 'The bits 11001000 in two vectors. In v, declared 7 downto 0, the leftmost bit is v(7) and the slice v(7 downto 4) is the left half, 1100. In w, declared 0 to 7, the leftmost bit is w(0) and the left half is the slice w(0 to 3).');
    const bits = '11001000'.split('');
    const row = (y, name, decl, idx, sl, note) => {
      let r = S.sig(24, y, 'signal ' + name + ' : std_logic_vector(' + decl + ') := "11001000";', { size: 12.5, w: 600 });
      const c = S.bits(64, y + 30, bits, { w: 34, h: 34, group: 4, fill: (i) => (i === 0 ? 'var(--c-accent)' : C.panel), color: (i) => (i === 0 ? 'var(--c-bg)' : C.ink), stroke: (i) => (i === 0 ? C.acc : C.line) });
      r += c.svg;
      c.cx.forEach((x, i) => (r += S.sig(x, y + 24, String(idx[i]), { anchor: 'middle', size: 12, w: i === 0 ? 700 : 500, col: i === 0 ? C.acc : C.mut })));
      r += S.sig(54, y + 52, name, { anchor: 'end', size: 13.5, w: 700 });
      r += S.under(c.cx[0] - 15, c.cx[3] + 15, y + 69, sl[0], { mono: true, size: 12, gap: 17 });
      r += S.under(c.cx[4] - 15, c.cx[7] + 15, y + 69, sl[1], { mono: true, size: 12, gap: 17 });
      note.forEach((t, k) => (r += S.lbl(372, y + 42 + k * 18, t, { size: 12.5, w: k === 0 ? 700 : 500, col: k === 0 ? C.ink : C.mut })));
      return r;
    };
    s += row(22, 'v', '7 downto 0', [7, 6, 5, 4, 3, 2, 1, 0], ['v(7 downto 4)', 'v(3 downto 0)'], ['downto: the leftmost bit is v(7)', 'The index counts down, as in a binary', 'number. The usual choice for a bus.']);
    s += row(152, 'w', '0 to 7', [0, 1, 2, 3, 4, 5, 6, 7], ['w(0 to 3)', 'w(4 to 7)'], ['to: the leftmost bit is w(0)', 'The index counts up. Common for', 'arrays such as the words of a memory.']);
    return s + S.close();
  }

  /** The nine std_logic values ordered by strength. */
  function strengthSvg() {
    let s = S.open(690, 262, 'The std_logic values by strength. Forcing values 0, X and 1 come from a driving output; weak values L, W and H from a resistor; Z means nothing drives. A stronger value wins over a weaker one, and two different values of the same strength give the unknown of that strength: X or W. U, uninitialized, wins over everything, and the don’t-care value resolves like X.');
    const cell = (x, y, v, col, dash) => S.tint(x, y, 46, 36, col, { op: col === C.bad ? 0.14 : 0.08, dash, w: 2, r: 6 }) + S.sig(x + 23, y + 23.5, "'" + v + "'", { anchor: 'middle', size: 15, w: 700, col: col === C.mut ? C.ink : col });
    const xs = [196, 256, 316];
    ['low', 'unknown', 'high'].forEach((t, k) => (s += S.note(xs[k] + 23, 24, t, { anchor: 'middle' })));
    const tiers = [
      [36, 'Forcing', 'an output drives the wire', ['0', 'X', '1'], null],
      [92, 'Weak', 'a resistor pulls the wire', ['L', 'W', 'H'], '5 3'],
      [148, 'High impedance', 'nothing drives the wire', [null, 'Z', null], '2 4'],
    ];
    tiers.forEach(([y, name, sub, vals, dash]) => {
      s += S.lbl(20, y + 17, name, { w: 700, size: 13.5 }) + S.note(20, y + 34, sub, { size: 12 });
      vals.forEach((v, k) => { if (v) s += cell(xs[k], y, v, v === 'X' || v === 'W' ? C.bad : v === 'Z' ? C.mut : C.acc, dash); });
    });
    s += S.arrow([[392, 184], [392, 38]], { col: C.ink, w: 2, head: 9 });
    s += S.lbl(404, 100, 'the stronger', { w: 700, size: 12.5 }) + S.lbl(404, 117, 'value wins', { w: 700, size: 12.5 });
    s += S.divider(498, 20, 190);
    s += cell(514, 36, 'U', C.warn) + S.lbl(570, 53, 'uninitialized', { w: 700, size: 12.5 }) + S.note(570, 70, 'wins over all', { size: 12 });
    s += cell(514, 92, '-', C.mut) + S.lbl(570, 109, 'don’t care', { w: 700, size: 12.5 }) + S.note(570, 126, 'resolves like X', { size: 12 });
    // four pairs of drivers, from the IEEE 1164 table
    s += S.lbl(20, 222, 'Two drivers:', { w: 700 });
    [['1', 'Z'], ['0', '1'], ['L', 'H'], ['1', 'L']].forEach(([d1, d2], k) => {
      const r = H.resolve(d1, d2);
      const x = 116 + k * 144;
      s += S.rect(x, 204, 132, 28, { r: 14, w: 1.4, col: C.line });
      s += S.sig(x + 66, 222.5, "'" + d1 + "' + '" + d2 + "' → '" + r + "'", { anchor: 'middle', size: 12.5, col: r === 'X' || r === 'W' ? C.bad : C.ink });
    });
    s += S.note(20, 252, 'Same strength, different values: the unknown of that strength. Otherwise the stronger one.', { size: 12 });
    return s + S.close();
  }

  /** The numeric_std conversion map: std_logic_vector ⇄ unsigned / signed ⇄ integer. */
  function convSvg(narrow) {
    const label = 'Conversions: std_logic_vector to unsigned or signed by a type cast and back with std_logic_vector(); unsigned or signed to integer with to_integer, and back with to_unsigned or to_signed, which need a width.';
    if (!narrow) {
      let s = S.open(736, 244, label);
      s += S.blk(8, 16, 152, 208, 'std_logic_vector', { mono: true, sub: 'just bits' });
      s += S.blk(326, 16, 116, 76, 'unsigned', { mono: true, col: C.acc, sub: '0 … 2ⁿ − 1' });
      s += S.blk(326, 148, 116, 76, 'signed', { mono: true, col: C.acc, sub: '−2ⁿ⁻¹ … 2ⁿ⁻¹ − 1' });
      s += S.blk(608, 16, 120, 208, 'integer', { mono: true, sub: 'a number' });
      [[54, 'u', 'unsigned'], [186, 's', 'signed']].forEach(([y, v, ty]) => {
        // left pair: casts
        s += S.arrow([[162, y - 9], [324, y - 9]], { w: 1.8 });
        s += S.arrow([[324, y + 9], [162, y + 9]], { w: 1.8 });
        s += S.sig(243, y - 17, ty + '(v)', { anchor: 'middle' });
        s += S.sig(243, y + 29, 'std_logic_vector(' + v + ')', { anchor: 'middle' });
        // right pair: conversion functions
        s += S.arrow([[444, y - 9], [606, y - 9]], { w: 1.8, col: C.an });
        s += S.arrow([[606, y + 9], [444, y + 9]], { w: 1.8, col: C.an });
        s += S.sig(525, y - 17, 'to_integer(' + v + ')', { anchor: 'middle' });
        s += S.sig(525, y + 29, 'to_' + ty + '(n, 8)', { anchor: 'middle' });
      });
      s += S.note(243, 125, 'type casts: same bits', { anchor: 'middle', w: 600 });
      s += S.lbl(525, 125, 'functions: need a width', { anchor: 'middle', size: 12.5, w: 600, col: C.an });
      return s + S.close();
    }
    const box = (x, y, w, h, t, sub, col) => S.boxMono(x, y, w, h, t, sub, { col: col || 'var(--c-ink)', size: 13 });
    const lab = (x, y, t) => S.mono(x, y, t, { size: 11.5, w: 600, col: 'var(--c-ink)' });
    let s = S.open(340, 380, label);
    s += box(8, 8, 324, 50, 'std_logic_vector', 'just bits', 'var(--c-muted)');
    s += box(8, 162, 150, 56, 'unsigned', '0 … 2ⁿ − 1', 'var(--c-digital)');
    s += box(182, 162, 150, 56, 'signed', '−2ⁿ⁻¹ … 2ⁿ⁻¹ − 1', 'var(--c-digital)');
    s += box(8, 322, 324, 50, 'integer', 'a number', 'var(--c-analog)');
    [[8, 'u', 'unsigned'], [182, 's', 'signed']].forEach(([x, v, ty]) => {
      const a = x + 12, b = x + 24;
      s += S.arrow([[a, 60], [a, 160]], { w: 1.6 });
      s += S.arrow([[b, 160], [b, 60]], { w: 1.6 });
      s += lab(b + 6, 98, '↓ ' + ty + '(v)');
      s += lab(b + 6, 126, '↑ std_logic_');
      s += lab(b + 6, 141, '  vector(' + v + ')');
      s += S.arrow([[a, 220], [a, 320]], { w: 1.6, col: 'var(--c-analog)' });
      s += S.arrow([[b, 320], [b, 220]], { w: 1.6, col: 'var(--c-analog)' });
      s += lab(b + 6, 260, '↓ to_integer(' + v + ')');
      s += lab(b + 6, 288, '↑ to_' + ty + '(n, 8)');
    });
    return s + S.close();
  }

  /** The 8-bit adder: both operands get a ninth bit, so the sum keeps its carry. Values 240 + 32. */
  function adderSvg() {
    const a = 240, b = 32, sum = a + b;
    const bin = (n) => n.toString(2).padStart(9, '0').split('');
    let s = S.open(720, 206, 'The addition of the listing with a = 240 and b = 32. Each operand gets a 0 in front, making 9 bits; the 9-bit sum s9 is 1 0001 0000, which is 272. Its top bit s9(8) is the carry out, its low eight bits s9(7 downto 0) are the sum output, 16.');
    const x0 = 250;
    const rowAt = (y, vals, top) => S.bits(x0, y, vals, { w: 28, h: 30, size: 15, group: 4, fill: (i) => (i === 0 ? top : C.panel), stroke: (i) => (i === 0 ? (top === 'var(--c-sim-bg)' ? C.acc : C.an) : C.line), color: (i) => (i === 0 ? (top === 'var(--c-sim-bg)' ? C.acc : 'var(--c-bg)') : C.ink) });
    const r1 = rowAt(34, bin(a), 'var(--c-sim-bg)'), r2 = rowAt(72, bin(b), 'var(--c-sim-bg)'), r3 = rowAt(120, bin(sum), 'var(--c-analog)');
    s += r1.svg + r2.svg + r3.svg;
    r1.cx.forEach((x, i) => (s += S.sig(x, 26, String(8 - i), { anchor: 'middle', size: 12, w: 500, col: C.mut })));
    s += S.sig(24, 54, "'0' & unsigned(a)") + S.sig(24, 92, "'0' & unsigned(b)") + S.sig(24, 140, 's9', { w: 700 });
    s += S.lbl(x0 - 12, 93, '+', { anchor: 'end', size: 17, w: 600 });
    s += S.wire([[x0 - 30, 111], [r1.x1, 111]], { col: C.ink, w: 1.6 });
    [[a, 54], [b, 92], [sum, 140]].forEach(([n, y]) => (s += S.sig(r1.x1 + 48, y, String(n), { anchor: 'end', size: 13.5, w: 700 })));
    s += S.note(r1.x1 + 58, 54, 'the extra 0', { col: C.acc, w: 600 }) + S.note(r1.x1 + 58, 71, 'in front', { col: C.acc, w: 600 });
    s += S.note(r1.x1 + 58, 140, '9 bits: no carry lost');
    s += S.under(r3.cx[0] - 13, r3.cx[0] + 13, 156, 'cout <= s9(8)', { mono: true, size: 12.5, anchor: 'end', dx: 13, col: C.an, gap: 18 });
    s += S.under(r3.cx[1] - 13, r3.cx[8] + 13, 156, 'sum <= s9(7 downto 0)', { mono: true, size: 12.5, gap: 18 });
    return s + S.close();
  }

  /** with … select (one multiplexer) against when … else (a priority chain). */
  function selectSvg() {
    let s = S.open(740, 262, 'Left: with sel select is one 4-to-1 multiplexer; sel picks a for 00, b for 01, c for 10 and d otherwise. Right: when … else is a chain of three 2-to-1 multiplexers. The one nearest the output passes a when sel = "00"; otherwise the next passes b when sel = "01"; otherwise the last passes c when sel = "10", else d.');
    s += S.title(150, 22, 'with … select: one multiplexer');
    const m = S.sel(118, 48, 84, 132, 4, { labels: ['00', '01', '10', 'others'], k: 10 });
    'abcd'.split('').forEach((nm, k) => (s += S.wire([[74, m.ins[k][1]], m.ins[k]]) + S.sig(66, m.ins[k][1] + 4.5, nm, { anchor: 'end', size: 13, w: 700 })));
    s += S.wire([[m.sel[0], 206], m.sel]) + S.sig(m.sel[0], 222, 'sel', { anchor: 'middle', size: 13, w: 700 });
    s += m.svg;
    s += S.arrow([m.out, [246, m.out[1]]], { col: C.wire, w: 2 }) + S.sig(254, m.out[1] + 4.5, 'y', { size: 13, w: 700 });
    s += S.note(150, 248, 'every value of sel has its own input', { anchor: 'middle' });
    s += S.divider(300, 12, 250);
    s += S.title(520, 22, 'when … else: the first true condition wins');
    const stage = (x, y, cond, top, col) => {
      const q = S.sel(x, y, 46, 68, 2, { labels: ['1', '0'], selTop: true, col });
      let r = S.wire([[x - 30, q.ins[0][1]], q.ins[0]]) + S.sig(x - 37, q.ins[0][1] + 4.5, top, { anchor: 'end', size: 13, w: 700 });
      r += S.wire([[q.sel[0], y - 12], q.sel]) + S.sig(q.sel[0], y - 18, cond, { anchor: 'middle', size: 12.5 });
      return { svg: r + q.svg, q };
    };
    const m1 = stage(374, 136, 'sel = "10"', 'c'), m2 = stage(492, 104, 'sel = "01"', 'b'), m3 = stage(610, 72, 'sel = "00"', 'a', C.acc);
    s += S.wire([[344, m1.q.ins[1][1]], m1.q.ins[1]]) + S.sig(337, m1.q.ins[1][1] + 4.5, 'd', { anchor: 'end', size: 13, w: 700 });
    s += S.wire([m1.q.out, [448, m1.q.out[1]], [448, m2.q.ins[1][1]], m2.q.ins[1]]);
    s += S.wire([m2.q.out, [566, m2.q.out[1]], [566, m3.q.ins[1][1]], m3.q.ins[1]]);
    s += m1.svg + m2.svg + m3.svg;
    s += S.arrow([m3.q.out, [690, m3.q.out[1]]], { col: C.wire, w: 2 }) + S.sig(698, m3.q.out[1] + 4.5, 'y', { size: 13, w: 700 });
    s += S.lbl(633, 160, 'tested first', { anchor: 'middle', size: 12.5, w: 700, col: C.acc });
    s += S.note(397, 224, 'tested last', { anchor: 'middle' });
    s += S.note(560, 248, 'a later condition counts only if every earlier one is false', { anchor: 'middle' });
    return s + S.close();
  }

  /** Concurrent statements as pieces of hardware, and a process: woken by its sensitivity list, sequential inside. */
  function processSvg() {
    let s = S.open(740, 348, 'An architecture with three concurrent statements, each a piece of hardware that is always active: an AND gate, a multiplexer, and a process. The process is shown enlarged: it wakes when a, b or s changes, runs its statements in order from top to bottom, where a later assignment to y3 replaces an earlier one, then suspends, and only then y3 takes its new value.');
    s += S.title(370, 22, 'Concurrent statements: three pieces of hardware, all active at the same time');
    const chip = (cx, t) => { const w = t.length * 7.5 + 20; return S.listing(cx - w / 2, 34, [t], { pad: 8, w }).svg; };
    // 1: an AND gate
    s += chip(118, 'y1 <= a and b;');
    const g = S.lgate('and', 100, 104, { h: 34 });
    ['a', 'b'].forEach((nm, k) => (s += S.wire([[78, g.ins[k][1]], g.ins[k]]) + S.sig(71, g.ins[k][1] + 4.5, nm, { anchor: 'end' })));
    s += g.svg + S.wire([g.out, [162, 104]]) + S.sig(168, 108.5, 'y1');
    // 2: a multiplexer
    s += chip(370, "y2 <= b when s = '1' else a;");
    const m = S.sel(352, 78, 38, 52, 2, { labels: ['1', '0'] });
    ['b', 'a'].forEach((nm, k) => (s += S.wire([[330, m.ins[k][1]], m.ins[k]]) + S.sig(323, m.ins[k][1] + 4.5, nm, { anchor: 'end' })));
    s += S.wire([[m.sel[0], 142], m.sel]) + S.sig(m.sel[0] + 7, 144, 's');
    s += m.svg + S.wire([m.out, [412, m.out[1]]]) + S.sig(418, m.out[1] + 4.5, 'y2');
    // 3: a process
    s += chip(622, 'process (a, b, s) …');
    s += S.blk(580, 80, 84, 48, 'process', { col: C.acc });
    ['a', 'b', 's'].forEach((nm, k) => (s += S.wire([[558, 90 + k * 14], [580, 90 + k * 14]]) + S.sig(551, 94.5 + k * 14, nm, { anchor: 'end' })));
    s += S.wire([[664, 104], [686, 104]]) + S.sig(692, 108.5, 'y3');
    s += S.divider(244, 34, 148) + S.divider(496, 34, 148);
    // the process enlarged
    const L = S.listing(516, 166, ['process (a, b, s)', 'begin', '  y3 <= a;', "  if s = '1' then", '    y3 <= b;', '  end if;', 'end process;'], { w: 204, hi: { 0: C.clk, 2: C.acc, 3: C.acc, 4: C.acc, 5: C.acc, 6: C.mut } });
    s += S.wire([[580, 128], [516, 166]], { col: C.acc, w: 1.2, dash: '4 4' }) + S.wire([[664, 128], [720, 166]], { col: C.acc, w: 1.2, dash: '4 4' });
    s += L.svg;
    const note = (i0, i1, col, t1, t2) => {
      const ya = L.mid(i0), yb = L.mid(i1), ym = (ya + yb) / 2;
      let r = i0 === i1 ? S.wire([[492, ym], [510, ym]], { col, w: 1.6 }) : '<path d="M510,' + (ya - 6) + ' H502 V' + (yb + 6) + ' H510" style="fill:none;stroke:' + col + ';stroke-width:1.6;stroke-linejoin:round"/>' + S.wire([[492, ym], [502, ym]], { col, w: 1.6 });
      r += S.lbl(484, ym + (t2 ? -4.5 : 4.5), t1, { anchor: 'end', size: 12.5, w: 700, col });
      if (t2) r += S.note(484, ym + 13, t2, { anchor: 'end' });
      return r;
    };
    s += note(0, 0, C.clk, '1. Wakes when a signal in the sensitivity list changes', 'here a, b or s');
    s += note(2, 5, C.acc, '2. Runs its statements in order, top to bottom', 'a later assignment to y3 replaces an earlier one');
    s += note(6, 6, C.ink, '3. Suspends until the next change', 'only now does y3 take its new value');
    return s + S.close();
  }

  /** Two assignments in a clocked process, with signals and with variables: hardware and values (a = 3, b = 7). */
  function swapSvg() {
    let s = S.open(740, 336, 'Left, signals: a <= b and b <= a describe two flip-flops wired crosswise; starting from a = 3 and b = 7 the two values swap at every rising clock edge. Right, variables: after a := b the line b := a reads the new a, so b keeps 7 and a becomes a copy of it at the first edge.');
    const panel = (ox, sig) => {
      let p = S.title(ox + 180, 22, sig ? 'Signals: both lines read the old values' : 'Variables: the second line reads the new a');
      p += S.listing(ox + 16, 54, sig ? ['a <= b;', 'b <= a;'] : ['a := b;', 'b := a;'], { pad: 9, w: 96 }).svg;
      const col = sig ? C.acc : C.an;
      if (sig) {
        const fa = S.dff(ox + 168, 50, 56, 62, { inside: 'a', col }), fb = S.dff(ox + 264, 50, 56, 62, { inside: 'b', col });
        p += S.wire([fa.q, fb.d]);
        p += S.wire([fb.q, [ox + 338, fb.q[1]], [ox + 338, 38], [ox + 150, 38], [ox + 150, fa.d[1]], fa.d]);
        p += S.wire([[ox + 140, 128], [ox + 250, 128], [ox + 250, fb.clk[1]], fb.clk], { col: C.clk }) + S.wire([[ox + 154, 128], [ox + 154, fa.clk[1]], fa.clk], { col: C.clk });
        p += S.dot(ox + 154, 128, { col: C.clk, r: 3.4 });
        p += fa.svg + fb.svg;
      } else {
        const fb = S.dff(ox + 180, 50, 56, 62, { inside: 'b', col });
        p += S.wire([fb.q, [ox + 256, fb.q[1]], [ox + 256, 38], [ox + 162, 38], [ox + 162, fb.d[1]], fb.d]);
        p += S.wire([[ox + 256, fb.q[1]], [ox + 290, fb.q[1]]]) + S.dot(ox + 256, fb.q[1], { col: C.wire, r: 3.6 });
        p += S.sig(ox + 297, fb.q[1] + 4.5, 'a', { size: 13.5, w: 700 });
        p += S.note(ox + 297, fb.q[1] + 24, 'a copy', { size: 12 }) + S.note(ox + 297, fb.q[1] + 40, 'of b', { size: 12 });
        p += S.wire([[ox + 140, 128], [ox + 166, 128], [ox + 166, fb.clk[1]], fb.clk], { col: C.clk });
        p += fb.svg;
      }
      p += S.sig(ox + 134, 132.5, 'clk', { anchor: 'end', col: C.clk });
      const wv = S.waves({
        x0: ox + 70, y: 156, P: 62, t1: 4.5, rowH: 38, amp: 10, edges: [1, 2, 3, 4],
        rows: [
          { name: 'clk', kind: 'clk' },
          { name: 'a', kind: 'bus', col, ch: sig ? [[0, '3'], [1, '7'], [2, '3'], [3, '7'], [4, '3']] : [[0, '3'], [1, '7']] },
          { name: 'b', kind: 'bus', col, ch: sig ? [[0, '7'], [1, '3'], [2, '7'], [3, '3'], [4, '7']] : [[0, '7']] },
        ],
      });
      p += wv.svg;
      (sig ? ['The two values swap at every rising edge;', 'both change together, one delta cycle after it.'] : ['b reloads its own value, so it never changes;', 'a becomes a copy of b at the first edge.'])
        .forEach((t, k) => (p += S.note(ox + 180, 294 + k * 17, t, { anchor: 'middle' })));
      return p;
    };
    return s + panel(0, true) + S.divider(370, 12, 324) + panel(380, false) + S.close();
  }

  /** Two of the classic mistakes: a process that misses a signal in its sensitivity list, and two drivers on one signal. */
  function mistakesSvg() {
    let s = S.open(740, 250, 'Left: timing of the process with only a in its sensitivity list. When b falls while a is 1, the hardware output falls at once, but the simulated y stays 1 until a changes. Right: an AND gate and an OR gate both drive y; with a = 1, b = 0 and c = 0 the AND gate drives 0 and the OR gate drives 1, so y resolves to X.');
    s += S.title(222, 22, 'Sensitivity list without b: process (a)');
    const wv = S.waves({
      x0: 156, y: 34, P: 36, t1: 7.6, rowH: 40, amp: 10, shade: [[3, 5, C.bad, 2, 3]],
      rows: [
        { name: 'a', kind: 'bit', ch: [[0, 0], [1, 1], [5, 0], [7, 1]] },
        { name: 'b', kind: 'bit', ch: [[0, 1], [3, 0], [6, 1]] },
        { name: 'y in simulation', body: true, kind: 'bit', col: C.bad, ch: [[0, 0], [1, 1], [5, 0], [7, 1]] },
        { name: 'y in hardware', body: true, kind: 'bit', col: C.good, ch: [[0, 0], [1, 1], [3, 0], [7, 1]] },
      ],
    });
    s += wv.svg;
    s += S.lbl(222, 216, 'b falls, but the process sleeps:', { anchor: 'middle', size: 12.5, w: 600, col: C.bad });
    s += S.lbl(222, 233, 'the simulated y is stale until a changes', { anchor: 'middle', size: 12.5, w: 600, col: C.bad });
    s += S.divider(446, 12, 238);
    s += S.title(594, 22, 'Two drivers on y');
    const g1 = S.lgate('and', 528, 82, { h: 36 }), g2 = S.lgate('or', 528, 156, { h: 36 });
    [[g1, ['a = 1', 'b = 0']], [g2, ['a = 1', 'c = 0']]].forEach(([G, names]) => names.forEach((nm, k) => (s += S.wire([[512, G.ins[k][1]], G.ins[k]]) + S.sig(506, G.ins[k][1] + 4.5, nm, { anchor: 'end' }))));
    s += S.wire([g1.out, [612, 82], [612, 119]], { col: C.bad }) + S.wire([g2.out, [612, 156], [612, 119]], { col: C.bad });
    s += S.wire([[612, 119], [660, 119]], { col: C.bad }) + S.dot(612, 119, { col: C.bad, r: 3.8 });
    s += g1.svg + g2.svg;
    s += S.sig(586, 74, '0', { anchor: 'middle', w: 700 }) + S.sig(586, 174, '1', { anchor: 'middle', w: 700 });
    s += S.sig(666, 123.5, "y = 'X'", { w: 700, col: C.bad });
    s += S.lbl(594, 216, '0 against 1 on one wire:', { anchor: 'middle', size: 12.5, w: 600, col: C.bad });
    s += S.lbl(594, 233, 'y resolves to X, and no FPGA can build it', { anchor: 'middle', size: 12.5, w: 600, col: C.bad });
    return s + S.close();
  }

  /** The traced up/down counter: clk and up as given; count filled in only in the solved drawing. */
  function counterSvg(solved) {
    const vals = [0, 1, 2, 1, 0, 15, 0];
    let s = S.open(700, 176, solved
      ? 'Timing diagram of the 4-bit up/down counter. With up = 1, 1, 0, 0, 0, 1 at the six rising clock edges, count goes 0, 1, 2, 1, 0, 15, 0: it wraps from 0 to 15 at edge 5 and from 15 to 0 at edge 6.'
      : 'Timing diagram of the 4-bit up/down counter as given: count starts at 0, and up is 1, 1, 0, 0, 0, 1 at the six rising clock edges. The values of count after each edge are to be found.');
    const wv = S.waves({
      x0: 104, y: 30, P: 84, t1: 6.8, rowH: 44, amp: 11, edges: [1, 2, 3, 4, 5, 6],
      rows: [
        { name: 'clk', kind: 'clk' },
        { name: 'up', kind: 'bit', ch: [[0, 1], [2.5, 0], [5.5, 1]] },
        { name: 'count', kind: 'bus', col: C.acc, cols: { 15: C.an, '?': C.mut }, size: 13, ch: vals.map((v, k) => [k, solved || k === 0 ? String(v) : '?']) },
      ],
    });
    s += wv.svg;
    for (let k = 1; k <= 6; k++) s += S.lbl(wv.X(k), 20, 'edge ' + k, { anchor: 'middle', size: 12, w: 600, col: C.mut });
    return s + S.close();
  }

  /** The byte 11001000 of the worked example: the bits as given, or with their place values and the 9-bit sum. */
  function byteSvg(solved) {
    const bits = '11001000'.split('');
    const x0 = 210;
    let s = S.open(680, solved ? 232 : 82, solved
      ? 'The byte 11001000 with its place values. As unsigned the 1 bits count 128 + 64 + 8 = 200. As signed the top bit counts −128, giving −128 + 64 + 8 = −56. Adding 100 to 200 gives 300, which is 1 0010 1100 in nine bits; the eight bits that are kept, 0010 1100, are 44.'
      : 'The signal v as given: eight bits 1 1 0 0 1 0 0 0, numbered from v(7) on the left to v(0) on the right.');
    const c = S.bits(x0, 30, bits, { w: 34, h: 34, group: 4 });
    s += c.svg;
    c.cx.forEach((x, i) => (s += S.sig(x, 22, 'v(' + (7 - i) + ')', { anchor: 'middle', size: 12, w: 500, col: C.mut })));
    s += S.sig(x0 - 14, 52, 'v', { anchor: 'end', size: 13.5, w: 700 });
    if (!solved) return s + S.close();
    const row = (y, name, top, total) => {
      let r = S.lbl(x0 - 14, y, name, { anchor: 'end', size: 12.5, w: 600 });
      c.cx.forEach((x, i) => {
        const wgt = i === 0 ? top : 1 << (7 - i);
        r += S.sig(x, y, String(wgt).replace('-', '−'), { anchor: 'middle', size: 12.5, w: bits[i] === '1' ? 700 : 500, col: bits[i] === '1' ? (i === 0 && top < 0 ? C.an : C.ink) : C.mut });
      });
      return r + S.sig(c.x1 + 14, y, total, { size: 12.5, w: 700 });
    };
    s += row(88, 'as unsigned', 128, '= 128 + 64 + 8 = 200');
    s += row(112, 'as signed', -128, '= −128 + 64 + 8 = −56');
    s += S.wire([[24, 128], [656, 128]], { col: C.line, w: 1.2 });
    const sum = (300).toString(2).padStart(9, '0').split('');
    const c2 = S.bits(x0, 146, sum.slice(1), { w: 34, h: 34, group: 4, fill: () => 'var(--c-accent)', stroke: () => C.acc, color: () => 'var(--c-bg)' });
    s += S.bits(x0 - 42, 146, [sum[0]], { w: 34, h: 34, fill: () => 'none', stroke: () => C.bad, color: () => C.bad, dash: () => true }).svg + c2.svg;
    s += S.sig(x0 - 54, 168, 'unsigned(v) + 100', { anchor: 'end', size: 12.5 });
    s += S.sig(c.x1 + 14, 168, '200 + 100 = 300', { size: 12.5, w: 700 });
    s += S.under(x0 - 42, x0 - 8, 186, 'the ninth bit, 256, is lost', { anchor: 'end', dx: 17, col: C.bad, gap: 18 });
    s += S.under(c2.cx[0] - 17, c2.cx[7] + 17, 186, 'kept: 32 + 8 + 4 = 44', { col: C.acc, gap: 18 });
    return s + S.close();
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
        type: 'figure',
        svg: entitySvg(),
        caption: 'The listing as hardware. The entity is everything another design can see: six ports, each with a name, a mode and a type. The architecture is the multiplexer behind them. The slashes mark buses and give their widths.',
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
      {
        type: 'text',
        md: 'The range of a vector gives every bit its index. With `7 downto 0` the leftmost bit of a literal is bit 7; the other direction, `0 to 7`, numbers the same bits from the left. A slice such as `v(7 downto 4)` picks a run of neighboring bits and must run in the direction of the declaration.',
      },
      {
        type: 'figure',
        svg: vectorSvg(),
        caption: 'The same eight bits in both directions. Only the numbering differs: the leftmost bit (blue) is v(7) in one vector and w(0) in the other. numeric_std always treats the leftmost bit as the most significant, so stay with downto for anything that is a number.',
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
        type: 'figure',
        svg: strengthSvg(),
        caption: 'The nine values sorted by strength. Read a clash of two drivers off the rows: the higher row wins, and two different values in the same row give the unknown in its middle column.',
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
        type: 'figure',
        svg: adderSvg(),
        caption: 'The three highlighted lines with a = 240 and b = 32. Without the extra bit in front, the addition would be done in 8 bits and the 1 on the left would have nowhere to go.',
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
        figure: {
          svg: byteSvg(false),
          caption: 'The eight bits of v. The leftmost, v(7), is the most significant.',
        },
        solved: {
          svg: byteSvg(true),
          caption: 'The same bits with their place values. Only the weight of the top bit differs between unsigned and signed. The sum needs a ninth bit, which an 8-bit result does not have.',
        },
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
      {
        type: 'figure',
        svg: selectSvg(),
        caption: 'What the two forms mean as hardware. A selected assignment is one multiplexer. A conditional assignment is a chain: the first condition sits nearest the output and overrides everything behind it. Here the conditions exclude one another, so synthesis can flatten the chain into the multiplexer on the left.',
      },
      { type: 'text', md: '## Processes' },
      {
        type: 'text',
        md:
          'A [[Process|process]] lets you write logic as a little algorithm with `if`, `case` and variables. Inside it the statements are [[Sequential statement|sequential]]: they are read from top to bottom. The process as a whole is still one concurrent statement — one block of hardware next to all the others.\n\n' +
          'A process wakes up when a signal in its [[Sensitivity list|sensitivity list]] changes, runs to its end and goes to sleep again. For combinational logic every signal the process reads must be in the list; VHDL-2008 lets you write `process (all)` and never forget one.',
      },
      {
        type: 'figure',
        svg: processSvg(),
        caption: 'A process among other concurrent statements, and the same process enlarged. From outside it is one more block that is always there. Inside, the order of the lines matters: y3 first gets a, then b if s is 1. That is the multiplexer of the second statement, written as an algorithm.',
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
        svg: H.fig.reset(false),
        svgNarrow: H.fig.reset(true),
        caption: 'Reset pulse between two clock edges, with en = 1 and d = A5. The asynchronous register clears at once (the shaded time is what it gains); the synchronous one waits for the next rising edge, edge 2. Both load A5 again at edge 3, the first edge after rst falls.',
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
        type: 'figure',
        svg: swapSvg(),
        caption: 'The same two lines with signals and with variables, starting from a = 3 and b = 7. With signals each flip-flop loads the other one’s old value. With variables the second line reads the value the first line has just written, and the swap is gone.',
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
        type: 'figure',
        svg: H.fig.instance('vhdl'),
        caption: 'The instance as a part on the parent’s schematic. Each line of the port map is one wire: the port name is on the box, the parent’s signal on the wire. The generic map makes this copy 8 bits wide, so count and level are 8-bit buses.',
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
        type: 'figure',
        svg: mistakesSvg(),
        caption: 'The two listings as pictures. Left: between the fall of b and the next change of a, the simulation shows a y that the real AND gate never has. Right: two outputs tied together; whenever they disagree the wire is neither 0 nor 1.',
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
        figure: {
          svg: counterSvg(false),
          caption: 'The inputs as a timing diagram. The counter looks at up only at the rising edges, the dashed lines.',
        },
        solved: {
          svg: counterSvg(true),
          caption: 'The trace filled in. At edge 5 the count steps down from 0 and wraps around to 15; at edge 6 it steps up from 15 and wraps around to 0.',
        },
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
