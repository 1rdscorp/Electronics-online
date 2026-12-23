/* Digital → HDL & FPGA design — lesson: Verilog basics (modules and ports, wire/reg/logic, numbers and
 * vectors, four-state logic, assign and always blocks, blocking against non-blocking assignment,
 * parameters and instantiation, common mistakes). */
(function () {
  'use strict';
  const R = String.raw;
  const H = EL.hdlKit;
  const S = H.svg;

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

  /* ------------------------------------------------------------------ figures */
  const C = S.C;
  const bin = (n, w) => n.toString(2).padStart(w, '0').split('');

  /** The adder module as a box with its ports, and {cout, sum} as nine bits (240 + 32). */
  function moduleSvg() {
    const a = 240, b = 32;
    let s = S.open(680, 268, 'The module add8 as a box: 8-bit inputs a and b, an adder inside, a 1-bit output cout and an 8-bit output sum. Below it, the concatenation {cout, sum} drawn as nine bits for a = 240 and b = 32: the sum 272 is 1 0001 0000, so cout is 1 and sum is 0001 0000.');
    const bx = 214, by = 28, bw = 196, bh = 122;
    s += S.rect(bx, by, bw, bh, { r: 10, w: 2.2, fill: 'var(--c-sim-bg)' });
    s += S.sig(bx + 14, by + 20, 'add8', { size: 13.5, w: 700 });
    s += S.blk(bx + 58, by + 38, 80, 66, 'a + b', { col: C.acc, mono: true, sub: 'in 9 bits' });
    [['a', by + 56], ['b', by + 86]].forEach(([nm, y]) => {
      s += S.wire([[bx - 70, y], [bx + 58, y]]) + S.head(bx - 12, y, 0, { col: C.wire, head: 9 });
      s += S.busmark(bx - 42, y, 8) + S.sig(bx - 78, y + 4.5, nm, { anchor: 'end', size: 13.5, w: 700 });
    });
    s += S.arrow([[bx + 138, by + 56], [bx + bw + 62, by + 56]], { col: C.an, w: 2, head: 9 }) + S.sig(bx + bw + 70, by + 60.5, 'cout', { size: 13.5, w: 700, col: C.an });
    s += S.arrow([[bx + 138, by + 86], [bx + bw + 62, by + 86]], { col: C.wire, w: 2, head: 9 }) + S.busmark(bx + bw + 28, by + 86, 8) + S.sig(bx + bw + 70, by + 90.5, 'sum', { size: 13.5, w: 700 });
    // the concatenation as bits
    const x0 = 160;
    const c = S.bits(x0, 184, bin(a + b, 9), { w: 28, h: 30, size: 15, group: 4, fill: (i) => (i === 0 ? 'var(--c-analog)' : C.panel), stroke: (i) => (i === 0 ? C.an : C.line), color: (i) => (i === 0 ? 'var(--c-bg)' : C.ink) });
    s += c.svg;
    s += S.sig(x0 - 14, 204, '{cout, sum}', { anchor: 'end', size: 13, w: 700 });
    s += S.sig(c.x1 + 14, 204, '= a + b = ' + a + ' + ' + b + ' = ' + (a + b), { size: 13 });
    s += S.under(c.cx[0] - 13, c.cx[0] + 13, 220, 'cout', { mono: true, col: C.an, gap: 18 });
    s += S.under(c.cx[1] - 13, c.cx[8] + 13, 220, 'sum[7:0]', { mono: true, gap: 18 });
    return s + S.close();
  }

  /** wire against reg: what decides between logic and storage is the kind of block, not the keyword. */
  function regSvg() {
    let s = S.open(744, 244, 'Three declarations and the hardware each becomes. A wire driven by assign is an AND gate: combinational. A reg assigned in always @(*) is a multiplexer: still combinational, no storage. A reg assigned in always @(posedge clk) is a flip-flop: storage.');
    const cx = [124, 372, 620];
    ['wire + assign', 'reg in always @(*)', 'reg in always @(posedge clk)'].forEach((t, k) => (s += S.title(cx[k], 22, t)));
    s += S.divider(248, 10, 232) + S.divider(496, 10, 232);
    const code = [['wire y;', 'assign y = a & b;'], ['reg y;', 'always @(*)', '  y = s ? a : b;'], ['reg q;', 'always @(posedge clk)', '  q <= d;']];
    code.forEach((ln, k) => (s += S.listing(cx[k] - 96, 36, ln, { pad: 9, w: 192, hi: { 0: k === 0 ? C.mut : C.acc } }).svg));
    // 1: AND gate
    const g = S.lgate('and', 104, 160, { h: 34 });
    ['a', 'b'].forEach((nm, k) => (s += S.wire([[82, g.ins[k][1]], g.ins[k]]) + S.sig(75, g.ins[k][1] + 4.5, nm, { anchor: 'end' })));
    s += g.svg + S.wire([g.out, [166, 160]]) + S.sig(172, 164.5, 'y', { w: 700 });
    // 2: multiplexer
    const m = S.sel(352, 132, 40, 56, 2, { labels: ['1', '0'] });
    ['a', 'b'].forEach((nm, k) => (s += S.wire([[330, m.ins[k][1]], m.ins[k]]) + S.sig(323, m.ins[k][1] + 4.5, nm, { anchor: 'end' })));
    s += S.wire([[m.sel[0], 198], m.sel]) + S.sig(m.sel[0] + 7, 201, 's');
    s += m.svg + S.wire([m.out, [414, m.out[1]]]) + S.sig(420, m.out[1] + 4.5, 'y', { w: 700 });
    // 3: flip-flop
    const f = S.dff(594, 130, 54, 60, { col: C.acc });
    s += S.wire([[572, f.d[1]], f.d]) + S.sig(565, f.d[1] + 4.5, 'd', { anchor: 'end' });
    s += S.wire([[572, f.clk[1]], f.clk], { col: C.clk }) + S.sig(565, f.clk[1] + 4.5, 'clk', { anchor: 'end', col: C.clk });
    s += f.svg + S.wire([f.q, [670, f.q[1]]]) + S.sig(676, f.q[1] + 4.5, 'q', { w: 700 });
    s += S.note(cx[0], 228, 'logic: nothing is stored', { anchor: 'middle' });
    s += S.lbl(cx[1], 228, 'a reg, but still only logic', { anchor: 'middle', size: 12.5, w: 700, col: C.acc });
    s += S.note(cx[2], 228, 'a reg that is a flip-flop', { anchor: 'middle' });
    return s + S.close();
  }

  /** A sized literal piece by piece, the eight bits it makes, and a bit select and a part select. */
  function literalSvg() {
    let s = S.open(680, 232, 'The literal 8\'b1010_0101 taken apart: 8 is the width in bits, b the base, 1010_0101 the digits. It is the same eight bits as 8\'hA5 and 8\'d165. Stored in a vector a declared [7:0], bit 7 is on the left; a[7] selects that one bit and a[3:0] the four bits on the right.');
    const lit = "8'b1010_0101";
    const cw = 22 * 0.6, x0 = 150;
    s += S.sig(x0, 62, lit, { size: 22, w: 700 });
    s += S.under(x0, x0 + cw, 40, 'width: 8 bits', { up: true, anchor: 'end', dx: cw / 2, gap: 7 });
    s += S.under(x0 + 2 * cw, x0 + 3 * cw, 71, 'base: b, o, d or h', { anchor: 'end', dx: -cw / 2 - 6, gap: 18 });
    s += S.under(x0 + 3 * cw + 3, x0 + lit.length * cw, 71, 'the digits; _ is only there for reading', { anchor: 'start', dx: -(lit.length - 3) * cw / 2 + 4, gap: 18 });
    s += S.sig(x0 + lit.length * cw + 20, 60, "=  8'hA5  =  8'd165", { size: 15, w: 600, col: C.mut });
    const c = S.bits(214, 132, bin(0xa5, 8), { w: 34, h: 34, group: 4, stroke: (i) => (i === 0 || i > 3 ? C.acc : C.line) });
    s += c.svg;
    c.cx.forEach((x, i) => (s += S.sig(x, 126, String(7 - i), { anchor: 'middle', size: 12, w: 500, col: C.mut })));
    s += S.sig(200, 154, 'wire [7:0] a', { anchor: 'end', size: 13, w: 700 });
    s += S.under(c.cx[0] - 15, c.cx[0] + 15, 172, 'a[7]', { mono: true, col: C.acc, gap: 18 }) + S.note(c.cx[0], 212, 'bit select', { anchor: 'middle', size: 12 });
    s += S.under(c.cx[4] - 15, c.cx[7] + 15, 172, 'a[3:0]', { mono: true, col: C.acc, gap: 18 }) + S.note((c.cx[4] + c.cx[7]) / 2, 212, 'part select: 4 bits', { anchor: 'middle', size: 12 });
    s += S.lbl(c.x1 + 18, 146, 'bit 7, on the left,', { size: 12.5, w: 600 }) + S.note(c.x1 + 18, 163, 'is the most significant');
    return s + S.close();
  }

  /** Concatenation, replication and sign extension as rows of bits (a = 8'hA5, x = 4'b1001). */
  function concatSvg() {
    const A = bin(0xa5, 8), X = bin(9, 4);
    let s = S.open(700, 236, 'Three vector expressions as rows of bits, with a = 1010 0101 and x = 1001. {a, x} is 12 bits: a on the left, x on the right. {4{1\'b1}} is 1111. {{4{x[3]}}, x} is 1111 1001: four copies of the top bit of x in front of x, which is x sign-extended to 8 bits.');
    const x0 = 214;
    const row = (y, expr, parts, note) => {
      const vals = [], cols = [];
      parts.forEach(([bits, col]) => bits.forEach((v) => { vals.push(v); cols.push(col); }));
      const c = S.bits(x0, y, vals, { w: 26, h: 28, size: 14.5, group: 4, stroke: (i) => cols[i], color: (i) => cols[i] });
      let r = c.svg + S.sig(x0 - 14, y + 19, expr, { anchor: 'end', size: 13, w: 700 });
      let k = 0;
      parts.forEach(([bits, col, name]) => {
        if (name) r += S.under(c.cx[k] - 12, c.cx[k + bits.length - 1] + 12, y - 5, name, { up: true, col, mono: true, size: 12, gap: 6 });
        k += bits.length;
      });
      note.forEach((t, i) => (r += S.lbl(574, y + 12 + i * 16, t, { size: 12.5, w: i === 0 ? 700 : 500, col: i === 0 ? C.ink : C.mut })));
      return r;
    };
    s += row(34, '{a, x}', [[A, C.acc, 'a'], [X, C.an, 'x']], ['8 + 4 = 12 bits', 'a in the high bits']);
    s += row(106, "{4{1'b1}}", [[['1', '1', '1', '1'], C.good, "1'b1, four times"]], ['4 × 1 = 4 bits']);
    s += row(178, '{{4{x[3]}}, x}', [[['1', '1', '1', '1'], C.good, '4 copies of x[3]'], [X, C.an, 'x']], ['4 + 4 = 8 bits', 'x, sign-extended']);
    return s + S.close();
  }

  /** Bitwise, logical and reduction operators on a = 4'b1010 and b = 4'b0110. */
  function opsSvg() {
    const A = bin(10, 4), B = bin(6, 4);
    let s = S.open(744, 214, 'Three kinds of operator on a = 1010 and b = 0110. Bitwise a & b works column by column and gives the 4 bits 0010. Logical a && b treats each vector as true because it is not zero, and gives the single bit 1. The reduction operators combine the bits of a alone: &a is 0, |a is 1 and ^a is 0.');
    const cx = [124, 372, 620];
    ['Bitwise: a & b', 'Logical: a && b', 'Reduction: &a, |a, ^a'].forEach((t, k) => (s += S.title(cx[k], 22, t)));
    s += S.divider(248, 10, 204) + S.divider(496, 10, 204);
    const cells = (x, y, v, col) => S.bits(x, y, v, { w: 27, h: 27, size: 14.5, stroke: () => col || C.line, color: () => col || C.ink });
    const lab = (x, y, t) => S.sig(x, y, t, { anchor: 'end', size: 13, w: 700 });
    // bitwise
    let x = 106;
    s += lab(x - 12, 62, 'a') + cells(x, 44, A).svg + lab(x - 12, 95, 'b') + cells(x, 77, B).svg;
    s += S.wire([[x - 66, 113], [x + 108, 113]], { col: C.ink, w: 1.6 });
    s += lab(x - 12, 140, 'a & b') + cells(x, 122, A.map((v, i) => String(+v & +B[i])), C.acc).svg;
    s += S.note(cx[0], 190, 'column by column: 4 bits', { anchor: 'middle' });
    // logical
    x = 322;
    s += lab(x - 12, 62, 'a') + cells(x, 44, A).svg + lab(x - 12, 95, 'b') + cells(x, 77, B).svg;
    s += S.lbl(x + 118, 62, 'true', { size: 12.5, w: 700 }) + S.lbl(x + 118, 95, 'true', { size: 12.5, w: 700 });
    s += S.wire([[x - 66, 113], [x + 152, 113]], { col: C.ink, w: 1.6 });
    s += lab(x - 12, 140, 'a && b') + cells(x, 122, ['1'], C.acc).svg + S.note(x + 37, 140, 'true and true');
    s += S.note(cx[1], 190, 'not 0 counts as true: 1 bit', { anchor: 'middle' });
    // reduction
    x = 566;
    s += lab(x - 12, 62, 'a') + cells(x, 44, A).svg;
    [['&a', '&', A.reduce((r, v) => r & +v, 1)], ['|a', '|', A.reduce((r, v) => r | +v, 0)], ['^a', '^', A.reduce((r, v) => r ^ +v, 0)]].forEach(([nm, op, r], k) => {
      const y = 98 + k * 24;
      s += S.sig(x - 46, y, nm + ' = ' + A.join(' ' + op + ' ') + ' =', { size: 13, w: 500 }) + S.sig(x + 118, y, String(r), { size: 13.5, w: 700, col: C.acc });
    });
    s += S.note(cx[2], 190, 'all the bits of one vector: 1 bit', { anchor: 'middle' });
    return s + S.close();
  }

  /** A tri-state bus with one active driver, and the table for two drivers on one wire. */
  function fourStateSvg() {
    let s = S.open(724, 262, 'Left: two tri-state drivers on a shared bus. Device A has oe = 1 and drives 3C; device B has oe = 0 and its output is z, so the bus carries 3C. Right: the value of a wire with two drivers. Equal values stay, z gives way to the other driver, 0 against 1 gives x, and x with anything gives x.');
    s += S.title(210, 22, 'A shared bus: one driver at a time');
    const dev = (y, name, oe, val, on) => {
      const t = S.tri(170, y, { h: 34, col: on ? C.acc : C.mut, tint: on });
      let r = S.wire([[120, y], t.in]) + S.sig(113, y + 4.5, val, { anchor: 'end', w: 700 });
      r += S.wire([[t.en[0], y - 32], t.en], { col: on ? C.acc : C.mut }) + S.sig(t.en[0], y - 38, 'oe = ' + oe, { anchor: 'middle', col: on ? C.acc : C.mut });
      r += S.wire([t.out, [270, y]], on ? { col: C.acc, w: 2.4 } : { col: C.mut, dash: '5 4' });
      r += S.sig(236, y - 8, on ? val : 'z', { anchor: 'middle', w: 700, col: on ? C.acc : C.mut });
      r += S.note(36, y - 6, 'device', { size: 12 }) + S.lbl(36, y + 11, name, { w: 700, size: 13.5 });
      return r + t.svg;
    };
    s += dev(92, 'A', 1, '3C', true) + dev(180, 'B', 0, '5F', false);
    s += S.wire([[270, 72], [270, 200]], { col: C.acc, w: 3 }) + S.arrow([[270, 136], [330, 136]], { col: C.acc, w: 2.4, head: 9 });
    s += S.sig(338, 140.5, 'bus = 3C', { w: 700, col: C.acc });
    s += S.note(210, 244, 'B has let go, so A alone sets the bus', { anchor: 'middle' });
    s += S.divider(436, 12, 250);
    s += S.title(584, 22, 'Two drivers on one wire');
    const V = ['0', '1', 'x', 'z'];
    const res = (p, q) => (p === q ? p : p === 'z' ? q : q === 'z' ? p : 'x');
    const gx = 520, gy = 74, cw = 42, ch = 34;
    s += S.note(gx + 2 * cw, 44, 'driver 2', { anchor: 'middle' }) + S.note(gx - 62, gy + 2 * ch - 4, 'driver', { anchor: 'middle' }) + S.note(gx - 62, gy + 2 * ch + 12, '1', { anchor: 'middle' });
    V.forEach((v, k) => {
      s += S.sig(gx + k * cw + cw / 2, gy - 9, v, { anchor: 'middle', size: 14, w: 700 }) + S.sig(gx - 14, gy + k * ch + ch / 2 + 5, v, { anchor: 'end', size: 14, w: 700 });
      V.forEach((u, j) => {
        const r = res(v, u);
        const col = r === 'x' ? C.bad : r === 'z' ? C.mut : C.ink;
        s += '<rect x="' + (gx + j * cw) + '" y="' + (gy + k * ch) + '" width="' + cw + '" height="' + ch + '" style="fill:' + (r === 'x' ? C.bad : C.panel) + ';fill-opacity:' + (r === 'x' ? 0.12 : 1) + ';stroke:var(--c-line);stroke-width:1.2"/>';
        s += S.sig(gx + j * cw + cw / 2, gy + k * ch + ch / 2 + 5, r, { anchor: 'middle', size: 14, w: r === 'x' ? 700 : 600, col });
      });
    });
    s += S.note(584, 244, 'z gives way; 0 against 1 is x', { anchor: 'middle' });
    return s + S.close();
  }

  /** The two kinds of always block: what wakes each one, and the hardware it becomes. */
  function alwaysSvg() {
    let s = S.open(744, 332, 'Left: always @(*) of the multiplexer wakes when any of a, b, c, d or sel changes, and becomes a 4-to-1 multiplexer with no storage. Right: always @(posedge clk) of the register wakes only on the rising edge of clk; rst, en and d are read but do not wake it. It becomes two multiplexers in front of a flip-flop: en chooses between holding q and loading d, rst then chooses 0.');
    const chips = (x, y, names, col, dash) => {
      let r = '', xx = x;
      names.forEach((nm) => {
        const w = nm.length * 7.5 + 18;
        r += S.tint(xx, y, w, 24, col, { r: 12, w: 1.6, dash, op: dash ? 0.05 : 0.14 }) + S.sig(xx + w / 2, y + 16.5, nm, { anchor: 'middle', col: col === C.mut ? C.ink : col });
        xx += w + 8;
      });
      return r;
    };
    // combinational block
    s += S.sig(186, 22, 'always @(*)', { anchor: 'middle', size: 14, w: 700 });
    s += S.lbl(20, 67, 'wakes on:', { w: 700, size: 12.5 }) + chips(96, 50, ['a', 'b', 'c', 'd', 'sel'], C.acc);
    s += S.note(20, 101, 'any signal the block reads: that is what (*) means', { size: 12 });
    const m = S.sel(150, 132, 80, 140, 4, { labels: ['00', '01', '10', 'default'], k: 10 });
    'abcd'.split('').forEach((nm, k) => (s += S.wire([[108, m.ins[k][1]], m.ins[k]]) + S.sig(101, m.ins[k][1] + 4.5, nm, { anchor: 'end', w: 700 })));
    s += S.wire([[m.sel[0], 292], m.sel]) + S.sig(m.sel[0] + 8, 296, 'sel', { w: 700 });
    s += m.svg + S.arrow([m.out, [276, m.out[1]]], { col: C.wire, w: 2 }) + S.sig(284, m.out[1] + 4.5, 'y', { w: 700 });
    s += S.note(186, 322, 'a multiplexer: y follows its inputs, nothing is stored', { anchor: 'middle' });
    s += S.divider(372, 12, 322);
    // clocked block
    const ox = 384;
    s += S.sig(ox + 180, 22, 'always @(posedge clk)', { anchor: 'middle', size: 14, w: 700 });
    s += S.lbl(ox + 8, 67, 'wakes on:', { w: 700, size: 12.5 }) + chips(ox + 84, 50, ['posedge clk'], C.clk);
    s += S.lbl(ox + 8, 101, 'only read:', { w: 700, size: 12.5, col: C.mut }) + chips(ox + 84, 84, ['rst', 'en', 'd'], C.mut, '4 3');
    const m1 = S.sel(ox + 86, 178, 40, 60, 2, { labels: ['0', '1'] });
    const m2 = S.sel(ox + 172, 193, 40, 60, 2, { labels: ['0', '1'] });
    const f = S.dff(ox + 252, 205, 56, 64, { col: C.acc });
    s += S.wire([[ox + 52, m1.ins[1][1]], m1.ins[1]]) + S.sig(ox + 45, m1.ins[1][1] + 4.5, 'd', { anchor: 'end', w: 700 });
    s += S.wire([m1.out, m2.ins[0]]);
    s += S.wire([[ox + 152, m2.ins[1][1]], m2.ins[1]]) + S.sig(ox + 146, m2.ins[1][1] + 4.5, '0', { anchor: 'end', w: 700 });
    s += S.wire([m2.out, f.d]);
    s += S.wire([f.q, [ox + 338, f.q[1]]]) + S.sig(ox + 344, f.q[1] + 4.5, 'q', { w: 700 });
    s += S.wire([[ox + 322, f.q[1]], [ox + 322, 152], [ox + 66, 152], [ox + 66, m1.ins[0][1]], m1.ins[0]]) + S.dot(ox + 322, f.q[1], { col: C.wire, r: 3.6 });
    s += S.wire([[m1.sel[0], 258], m1.sel]) + S.sig(m1.sel[0], 273, 'en', { anchor: 'middle', w: 700 });
    s += S.wire([[m2.sel[0], 273], m2.sel]) + S.sig(m2.sel[0], 288, 'rst', { anchor: 'middle', w: 700 });
    s += S.wire([[ox + 236, 284], [ox + 236, f.clk[1]], f.clk], { col: C.clk }) + S.sig(ox + 236, 299, 'clk', { anchor: 'middle', col: C.clk, w: 700 });
    s += m1.svg + m2.svg + f.svg;
    s += S.note(ox + 196, 168, 'q fed back: keep the value', { anchor: 'middle', size: 12 });
    s += S.note(ox + 180, 322, 'flip-flops: q changes only at a rising clock edge', { anchor: 'middle' });
    return s + S.close();
  }

  /** The three-register listing with non-blocking and with blocking assignments: hardware and waveforms. */
  function shiftSvg() {
    let s = S.open(744, 338, 'Left, non-blocking assignments: three flip-flops in a row, d into q1, q1 into q2, q2 into q3; after d rises, q1 rises at the first clock edge, q2 at the second and q3 at the third. Right, blocking assignments: all three flip-flops are fed from d, so q1, q2 and q3 all rise at the first edge.');
    const panel = (ox, nb) => {
      const col = nb ? C.acc : C.bad;
      let p = S.title(ox + 180, 22, nb ? 'Non-blocking <=: a shift register' : 'Blocking =: three copies of d');
      const xs = [ox + 76, ox + 168, ox + 260];
      const ff = xs.map((x) => S.dff(x, 56, 52, 58, { col }));
      p += S.sig(ox + 40, ff[0].d[1] + 4.5, 'd', { anchor: 'end', w: 700 });
      if (nb) {
        p += S.wire([[ox + 46, ff[0].d[1]], ff[0].d]) + S.wire([ff[0].q, ff[1].d]) + S.wire([ff[1].q, ff[2].d]) + S.wire([ff[2].q, [xs[2] + 70, ff[2].q[1]]]);
      } else {
        p += S.wire([[ox + 46, ff[0].d[1]], [ox + 60, ff[0].d[1]], [ox + 60, 40], [xs[2] - 14, 40], [xs[2] - 14, ff[2].d[1]], ff[2].d]);
        p += S.wire([[ox + 60, ff[0].d[1]], ff[0].d]) + S.dot(ox + 60, ff[0].d[1], { col: C.wire, r: 3.6 });
        p += S.wire([[xs[1] - 14, 40], [xs[1] - 14, ff[1].d[1]], ff[1].d]) + S.dot(xs[1] - 14, 40, { col: C.wire, r: 3.6 });
        ff.forEach((f, k) => (p += S.wire([f.q, [xs[k] + 66, f.q[1]]])));
      }
      ff.forEach((f, k) => (p += S.sig(xs[k] + 56, f.q[1] - 8, 'q' + (k + 1), { w: 700, col })));
      p += S.wire([[ox + 46, 132], [xs[2] - 26, 132], [xs[2] - 26, ff[2].clk[1]], ff[2].clk], { col: C.clk });
      [0, 1].forEach((k) => (p += S.wire([[xs[k] - 26, 132], [xs[k] - 26, ff[k].clk[1]], ff[k].clk], { col: C.clk }) + S.dot(xs[k] - 26, 132, { col: C.clk, r: 3.4 })));
      p += S.sig(ox + 40, 136.5, 'clk', { anchor: 'end', col: C.clk });
      ff.forEach((f) => (p += f.svg));
      const at = nb ? [1, 2, 3] : [1, 1, 1];
      const wv = S.waves({
        x0: ox + 76, y: 152, P: 60, t1: 4.5, rowH: 30, amp: 8, edges: [1, 2, 3, 4],
        rows: [{ name: 'clk', kind: 'clk' }, { name: 'd', kind: 'bit', ch: [[0, 0], [0.5, 1]] }].concat(at.map((t, k) => ({ name: 'q' + (k + 1), kind: 'bit', col, ch: [[0, 0], [t, 1]] }))),
      });
      p += wv.svg;
      p += S.note(ox + 180, 324, nb ? 'd moves one flip-flop further at each clock edge' : 'd reaches all three flip-flops at the first edge', { anchor: 'middle' });
      return p;
    };
    return s + panel(0, true) + S.divider(372, 12, 328) + panel(384, false) + S.close();
  }

  /** Widths that do not match: the extra bits are cut off, the missing ones filled with 0. */
  function widthSvg() {
    let s = S.open(720, 196, 'Two assignments with mismatched widths. Assigning 8\'hA5, 1010 0101, to the 4-bit wire x keeps only the low four bits, 0101; the top four are cut off. Assigning 4\'b1010 to the 8-bit wire a fills the top four bits with 0, giving 0000 1010.');
    const row = (y, code, vals, bad, res, note) => {
      const c = S.bits(232, y, vals, {
        w: 28, h: 30, size: 15, group: 4,
        fill: (i) => (i < 4 ? 'none' : C.panel), dash: (i) => i < 4,
        stroke: (i) => (i < 4 ? (bad ? C.bad : C.warn) : C.acc), color: (i) => (i < 4 ? (bad ? C.bad : C.warn) : C.ink),
      });
      let r = S.sig(24, y + 20, code, { size: 12.5 }) + c.svg;
      r += S.under(c.cx[0] - 13, c.cx[3] + 13, y + 36, bad ? 'cut off' : 'filled with 0', { col: bad ? C.bad : C.warn, gap: 17 });
      r += S.under(c.cx[4] - 13, c.cx[7] + 13, y + 36, bad ? 'kept' : 'the value', { col: C.acc, gap: 17 });
      return r + S.sig(c.x1 + 18, y + 14, res, { size: 13, w: 700 }) + S.note(c.x1 + 18, y + 31, note, { size: 12 });
    };
    s += row(22, "wire [3:0] x = 8'hA5;", bin(0xa5, 8), true, "x = 4'b0101", 'A5 has become 5');
    s += row(112, "wire [7:0] a = 4'b1010;", bin(10, 8), false, "a = 8'b0000_1010", 'still 10, in 8 bits');
    return s + S.close();
  }

  /** The implicit net of the parity listing: what was meant and what Verilog built. */
  function netSvg() {
    let s = S.open(744, 232, 'Left, what was meant: the XOR of the eight bits of data drives the wire p, and p drives the output odd. Right, what the listing builds: the XOR drives a new 1-bit wire pp that nothing reads, while p has no driver, so p and the output odd are z.');
    const blockAt = (ox, y) => S.wire([[ox + 62, y], [ox + 118, y]]) + S.busmark(ox + 90, y, 8) + S.sig(ox + 56, y + 4.5, 'data', { anchor: 'end', w: 700 }) + S.blk(ox + 118, y - 25, 92, 50, '^data', { mono: true, sub: 'XOR of 8 bits' });
    s += S.title(186, 22, 'What you meant');
    s += blockAt(0, 110);
    s += S.arrow([[210, 110], [318, 110]], { col: C.good, w: 2.2, head: 9 }) + S.sig(262, 101, 'p', { anchor: 'middle', w: 700, col: C.good });
    s += S.sig(326, 114.5, 'odd', { w: 700 });
    s += S.note(186, 214, 'one wire, p, carries the parity to odd', { anchor: 'middle' });
    s += S.divider(372, 12, 222);
    const ox = 384;
    s += S.title(ox + 180, 22, 'What Verilog built');
    s += blockAt(ox, 80);
    s += S.wire([[ox + 210, 80], [ox + 252, 80]], { col: C.bad, w: 2.2 }) + S.wire([[ox + 252, 72], [ox + 252, 88]], { col: C.bad, w: 2.2 });
    s += S.sig(ox + 230, 71, 'pp', { anchor: 'middle', w: 700, col: C.bad });
    s += S.lbl(ox + 262, 76, 'a new wire that', { size: 12, col: C.bad, w: 600 }) + S.lbl(ox + 262, 92, 'nothing reads', { size: 12, col: C.bad, w: 600 });
    s += '<circle cx="' + (ox + 124) + '" cy="160" r="5" style="fill:var(--c-sim-bg);stroke:var(--c-muted);stroke-width:2"/>';
    s += S.wire([[ox + 129, 160], [ox + 302, 160]], { col: C.mut, dash: '5 4' }) + S.head(ox + 312, 160, 0, { col: C.mut, head: 9 });
    s += S.sig(ox + 216, 151, 'p = z', { anchor: 'middle', w: 700, col: C.mut });
    s += S.note(ox + 116, 164.5, 'no driver', { anchor: 'end', size: 12 });
    s += S.sig(ox + 320, 164.5, 'odd', { w: 700 });
    s += S.note(ox + 180, 214, 'the typo made a second wire, and odd floats', { anchor: 'middle' });
    return s + S.close();
  }

  /** The traffic-light controller: its state diagram and the three blocks of the code. */
  function fsmSvg() {
    let s = S.open(744, 300, 'Left: the state diagram. GREEN (light 001) stays while car = 0 and goes to YELLOW (010) when car = 1; YELLOW always goes to RED (100); RED stays while car = 1 and returns to GREEN when car = 0. Reset leads to GREEN. Right: the three blocks of the code. Next-state logic computes nxt from car and state; the state register loads nxt at each rising clock edge; output logic decodes state into light.');
    s += S.title(178, 22, 'The state diagram');
    s += S.diagram({
      r: 36, size: 12.5,
      states: [
        { x: 78, y: 162, label: 'GREEN', sub: '001', initial: true, col: C.good },
        { x: 238, y: 96, label: 'YELLOW', sub: '010', col: C.warn },
        { x: 238, y: 232, label: 'RED', sub: '100', col: C.bad },
      ],
      edges: [
        { a: 0, b: 1, label: 'car = 1', lx: 166, ly: 100 },
        { a: 1, b: 2, label: 'always', labelSide: -1 },
        { a: 2, b: 0, label: 'car = 0', lx: 148, ly: 226 },
        { a: 0, b: 0, loop: -Math.PI / 2, label: 'car = 0' },
        { a: 2, b: 2, loop: 0, label: 'car = 1' },
      ],
    }, true);
    s += S.note(30, 196, 'reset', { size: 12, anchor: 'middle' });
    s += S.divider(360, 12, 288);
    s += S.title(552, 22, 'The three blocks of the code');
    const bx = 468, bw = 168;
    s += S.blk(bx, 44, bw, 52, 'next-state logic', { sub: 'combinational block' });
    s += S.blk(bx, 130, bw, 52, 'state register', { col: C.acc, sub: 'clocked block' });
    s += S.blk(bx, 216, bw, 52, 'output logic', { sub: 'combinational block' });
    s += S.arrow([[bx + bw / 2, 96], [bx + bw / 2, 128]], { col: C.wire, w: 2 }) + S.sig(bx + bw / 2 - 10, 117, 'nxt', { anchor: 'end' });
    s += S.arrow([[bx + bw / 2, 182], [bx + bw / 2, 214]], { col: C.wire, w: 2 }) + S.sig(bx + bw / 2 - 10, 203, 'state', { anchor: 'end' });
    s += S.arrow([[bx + bw / 2, 198], [bx + bw + 40, 198], [bx + bw + 40, 70], [bx + bw + 2, 70]], { col: C.wire, w: 2 }) + S.dot(bx + bw / 2, 198, { col: C.wire, r: 3.6 });
    s += S.note(bx + bw + 48, 130, 'state,', { size: 12 }) + S.note(bx + bw + 48, 146, 'fed back', { size: 12 });
    s += S.arrow([[bx - 50, 70], [bx - 2, 70]], { col: C.wire, w: 2 }) + S.sig(bx - 57, 74.5, 'car', { anchor: 'end', w: 700 });
    s += S.arrow([[bx - 50, 146], [bx - 2, 146]], { col: C.clk, w: 2 }) + S.sig(bx - 57, 150.5, 'clk', { anchor: 'end', w: 700, col: C.clk });
    s += S.arrow([[bx - 50, 168], [bx - 2, 168]], { col: C.wire, w: 2 }) + S.sig(bx - 57, 172.5, 'rst', { anchor: 'end', w: 700 });
    s += S.arrow([[bx + bw, 242], [bx + bw + 46, 242]], { col: C.wire, w: 2 }) + S.wire([[bx + bw + 16, 248], [bx + bw + 24, 236]], { w: 1.6 }) + S.lbl(bx + bw + 20, 264, '3', { size: 12, anchor: 'middle', col: C.mut });
    s += S.sig(bx + bw + 53, 246.5, 'light', { w: 700 });
    return s + S.close();
  }

  /** The traced traffic light: clk and car as given; the states and the light only in the solved drawing. */
  function trafficSvg(solved) {
    const cols = { GREEN: C.good, YELLOW: C.warn, RED: C.bad, '001': C.good, '010': C.warn, '100': C.bad, '?': C.mut };
    const rows = [
      { name: 'clk', kind: 'clk' },
      { name: 'car', kind: 'bit', ch: [[0, 0], [1.5, 1], [2.5, 0], [3.5, 1], [5.5, 0]] },
      { name: 'state', kind: 'bus', cols, ch: solved ? [[0, 'GREEN'], [2, 'YELLOW'], [3, 'RED'], [6, 'GREEN']] : [[0, 'GREEN'], [1, '?'], [2, '?'], [3, '?'], [4, '?'], [5, '?'], [6, '?']] },
    ];
    if (solved) rows.push({ name: 'light', kind: 'bus', cols, ch: [[0, '001'], [2, '010'], [3, '100'], [6, '001']] });
    let s = S.open(700, solved ? 220 : 176, solved
      ? 'Timing diagram of the traffic-light controller. With car = 0, 1, 0, 1, 1, 0 at the six rising clock edges the state is GREEN after edge 1, YELLOW after edge 2, RED after edges 3, 4 and 5, and GREEN again after edge 6. The output light follows the state: 001, 010, 100, 001.'
      : 'Timing diagram of the traffic-light controller as given: the state starts as GREEN, and car is 0, 1, 0, 1, 1, 0 at the six rising clock edges. The state after each edge is to be found.');
    const wv = S.waves({ x0: 104, y: 30, P: 84, t1: 6.8, rowH: 44, amp: 11, edges: [1, 2, 3, 4, 5, 6], rows });
    s += wv.svg;
    for (let k = 1; k <= 6; k++) s += S.lbl(wv.X(k), 20, 'edge ' + k, { anchor: 'middle', size: 12, w: 600, col: C.mut });
    return s + S.close();
  }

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
      {
        type: 'figure',
        svg: moduleSvg(),
        caption: 'The module as hardware, and the left side of its assign as bits. Because {cout, sum} is 9 bits wide, the ninth bit of the sum lands in cout instead of being dropped.',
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
      {
        type: 'figure',
        svg: regSvg(),
        caption: 'Three signals and what each becomes. The middle and the right one are both declared reg; only the one assigned at a clock edge stores anything.',
      },
      { type: 'text', md: '## Numbers, vectors and operators' },
      {
        type: 'text',
        md:
          'A Verilog literal can carry its width and base: `<width>\'<base><digits>`. Write sizes on every constant you put into a vector — an unsized number is at least 32 bits wide and is cut down silently.',
      },
      {
        type: 'figure',
        svg: literalSvg(),
        caption: 'A sized literal read piece by piece, and the same value in three bases. In a vector declared [7:0] the first index is the leftmost, most significant bit.',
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
        type: 'figure',
        svg: concatSvg(),
        caption: 'The last three rows of the table as bits, with a = 8’hA5 and x = 4’b1001. Braces glue vectors together left to right; a count in front of an inner brace repeats what is inside.',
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
      {
        type: 'figure',
        svg: opsSvg(),
        caption: 'One symbol, three meanings. A single & works on pairs of bits, a double && on whole vectors as true or false, and a & in front of one vector combines all of its bits.',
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
        type: 'figure',
        svg: fourStateSvg(),
        caption: 'Left: the listing twice on one bus. The device with oe = 0 puts out z, which leaves the bus to the other one. Right: what the simulator shows for every pair of drivers.',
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
        type: 'figure',
        svg: alwaysSvg(),
        caption: 'The two always blocks of this lesson. The sensitivity list says what wakes the block, and that decides the hardware: a block that wakes on every input is logic, a block that wakes only on a clock edge is a row of flip-flops with logic in front.',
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
      {
        type: 'figure',
        svg: H.fig.reset(false),
        svgNarrow: H.fig.reset(true),
        caption: 'Reset pulse between two clock edges, with en = 1 and d = A5. The register with the asynchronous reset clears at once (the shaded time is what it gains); the synchronous one waits for the next rising edge, edge 2. Both load A5 again at edge 3, the first edge after rst falls.',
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
        type: 'figure',
        svg: shiftSvg(),
        caption: 'The two listings as hardware and as waveforms. The only difference in the text is = for <=; the difference in the circuit is a chain against three flip-flops side by side.',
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
      {
        type: 'figure',
        svg: H.fig.instance('verilog'),
        caption: 'The instance as a part on the parent’s schematic. Each named connection is one wire: the port name is on the box, the parent’s signal on the wire. The override makes this copy 8 bits wide, so count and level are 8-bit buses.',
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
        type: 'figure',
        svg: widthSvg(),
        caption: 'The last row of the table. Verilog makes the widths fit by itself: bits that do not fit are dropped from the left, missing bits are filled in on the left. Neither is an error.',
      },
      {
        type: 'code',
        lang: 'verilog',
        caption: 'An implicit net. pp is not declared, so Verilog creates it as a new wire; p is never driven and odd reads z — and the compiler only warns. (The site’s HDL simulator is stricter: it reports the undeclared name as an error.)',
        code: NET_VLOG,
        mark: [6, 7],
      },
      {
        type: 'figure',
        svg: netSvg(),
        caption: 'The listing as wires. The misspelled name is not an error to Verilog: it becomes a wire of its own, and the wire that was meant is left without a driver.',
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
        type: 'figure',
        svg: fsmSvg(),
        caption: 'The controller as a state diagram (under each state the value of light: red, yellow, green) and as the three blocks the listing is made of. Only the state register is clocked; the two logic blocks around it are combinational.',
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
        figure: {
          svg: trafficSvg(false),
          caption: 'The input as a timing diagram. The controller looks at car only at the rising edges, the dashed lines.',
        },
        solved: {
          svg: trafficSvg(true),
          caption: 'The trace filled in. YELLOW lasts exactly one clock period whatever car does, and RED lasts as long as car is 1 at the clock edges.',
        },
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
