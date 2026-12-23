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
  const C = S.C;

  /**
   * The gate network of the voter: three AND gates on the rails a, b, c and a 3-input OR.
   * o: {rx: [x of the rails a, b, c], ys: [y of the three AND gates], gx, gh (AND back x and height), ox, oh (OR),
   *     mx (x where p and r turn toward the OR), from: {a, b, c} (y where each rail is fed), ports: true when a
   *     horizontal wire feeds the rail at that height, names: show p, q, r}
   * Returns {svg, out: [x, y] of the OR output}.
   */
  function voterNet(o) {
    const rail = { a: o.rx[0], b: o.rx[1], c: o.rx[2] };
    const pairs = [['a', 'b'], ['a', 'c'], ['b', 'c']];
    const gates = pairs.map((pr, k) => S.lgate('and', o.gx, o.ys[k], { h: o.gh }));
    const og = S.lgate('or', o.ox, o.ys[1], { h: o.oh, n: 3 });
    const taps = { a: [], b: [], c: [] }; // heights at which a horizontal wire meets the rail
    gates.forEach((G, k) => pairs[k].forEach((nm, i) => taps[nm].push(G.ins[i][1])));
    let s = '';
    Object.keys(rail).forEach((nm) => {
      const all = taps[nm].concat([o.from[nm]]);
      const lo = Math.min(...all), hi = Math.max(...all);
      s += S.wire([[rail[nm], lo], [rail[nm], hi]]);
      const count = {};
      taps[nm].forEach((y) => (count[y] = (count[y] || 0) + 1));
      if (o.ports) count[o.from[nm]] = (count[o.from[nm]] || 0) + 1;
      Object.keys(count).forEach((k) => {
        const y = +k;
        if (count[k] + (y > lo ? 1 : 0) + (y < hi ? 1 : 0) >= 3) s += S.dot(rail[nm], y, { r: 3.6, col: C.wire });
      });
    });
    gates.forEach((G, k) => {
      pairs[k].forEach((nm, i) => (s += S.wire([[rail[nm], G.ins[i][1]], G.ins[i]])));
      s += k === 1 ? S.wire([G.out, og.ins[1]]) : S.wire([G.out, [o.mx, G.out[1]], [o.mx, og.ins[k][1]], og.ins[k]]);
      if (o.names) s += S.sig(G.out[0] + 5, G.out[1] - 7, 'pqr'[k], { col: C.acc, size: 13, w: 700 });
    });
    gates.forEach((G) => (s += G.svg));
    return { svg: s + og.svg, out: og.out };
  }

  /** The majority voter as a schematic and as one line of text. */
  function voterSvg(narrow) {
    const W = narrow ? 340 : 700, Hh = narrow ? 426 : 232;
    let s = S.open(W, Hh, 'The majority voter drawn as three AND gates and an OR gate with the inner wires p, q and r, and the same circuit written as one line of VHDL and one line of Verilog');
    s += S.title(narrow ? 170 : 186, 20, 'As a schematic');
    const ox = narrow ? 2 : 14;
    const rx = [ox + 32, ox + 52, ox + 72];
    'abc'.split('').forEach((nm, k) => (s += S.sig(rx[k], 46, nm, { anchor: 'middle', size: 13.5, w: 700 })));
    const net = voterNet({ rx, ys: [84, 138, 192], gx: ox + 118, gh: 36, ox: ox + 222, oh: 58, mx: ox + 190, from: { a: 53, b: 53, c: 53 }, names: true });
    s += net.svg;
    s += S.wire([net.out, [net.out[0] + 26, net.out[1]]]);
    s += S.sig(net.out[0] + 33, net.out[1] + 4.5, 'y', { size: 13.5, w: 700 });
    const px = narrow ? 8 : 372, py = narrow ? 252 : 40, pw = narrow ? 324 : 314;
    if (!narrow) s += S.title(px + pw / 2, 20, 'As text');
    const size = narrow ? 12.5 : 13;
    const l1 = S.listing(px, py, ['y <= (a and b) or (a and c)', '     or (b and c);'], { title: 'VHDL', w: pw, size });
    const l2 = S.listing(px, py + l1.h + 12, ['assign y = (a & b) | (a & c)', '         | (b & c);'], { title: 'Verilog', w: pw, size });
    return s + l1.svg + l2.svg + S.close();
  }

  /** A design as a box: the ports on the outline (entity / module header), the circuit inside (architecture / body). */
  function boxSvg() {
    let s = S.open(640, 284, 'The majority voter as a box. The outline with the ports a, b, c and y is the entity in VHDL and the module header in Verilog; the gates inside the box are the architecture in VHDL and the module body in Verilog.');
    const bx = 200, by = 30, bw = 264, bh = 178;
    s += S.rect(bx, by, bw, bh, { r: 10, w: 2.2, fill: 'var(--c-sim-bg)' });
    s += S.tint(bx + 16, by + 30, bw - 32, bh - 44, C.acc, { w: 1.4, dash: '5 4', op: 0.09 });
    s += S.sig(bx + 16, by + 20, 'majority', { size: 13.5, w: 700 });
    const net = voterNet({ rx: [bx + 36, bx + 50, bx + 64], ys: [92, 130, 168], gx: bx + 96, gh: 26, ox: bx + 160, oh: 42, mx: bx + 142, from: { a: 85.5, b: 130, c: 174.5 }, ports: true });
    [['a', 85.5, bx + 36], ['b', 130, bx + 50], ['c', 174.5, bx + 64]].forEach(([nm, y, x]) => {
      s += S.wire([[bx - 54, y], [x, y]]);
      s += S.head(bx - 14, y, 0, { col: C.wire, head: 9 });
      s += S.sig(bx - 62, y + 4.5, nm, { anchor: 'end', size: 13.5, w: 700 });
    });
    s += net.svg;
    s += S.arrow([net.out, [bx + bw + 54, net.out[1]]], { col: C.wire, w: 2, head: 9 });
    s += S.sig(bx + bw + 62, net.out[1] + 4.5, 'y', { size: 13.5, w: 700 });
    s += S.note(bx - 34, 66, 'in', { anchor: 'middle' });
    s += S.note(bx + bw + 30, net.out[1] - 12, 'out', { anchor: 'middle' });
    // legend
    const lx = 62;
    s += S.rect(lx, 228, 24, 15, { r: 4, w: 2.2, fill: 'var(--c-sim-bg)' });
    s += S.lbl(lx + 34, 240, 'Outside: the ports.', { w: 700 });
    s += S.note(lx + 168, 240, 'VHDL: the entity. Verilog: the module header.');
    s += S.tint(lx, 254, 24, 15, C.acc, { w: 1.4, dash: '5 4', r: 4, op: 0.09 });
    s += S.lbl(lx + 34, 266, 'Inside: what it does.', { w: 700 });
    s += S.note(lx + 168, 266, 'VHDL: the architecture. Verilog: the rest of the module.');
    return s + S.close();
  }

  /** Structural, dataflow and behavioral descriptions of the voter, and the one circuit synthesis makes of all three. */
  function stylesSvg() {
    const W = 760;
    let s = S.open(W, 334, 'Three descriptions of the majority voter. Structural: four instances g1 to g4 wired by p, q and r. Dataflow: the equation y = ab + ac + bc. Behavioral: count the ones among a, b and c, then compare the count with 2. Synthesis turns all three into the same 3-input look-up table, whose output is 1 for the inputs 011, 101, 110 and 111.');
    const cx = [136, 376, 620];
    ['Structural', 'Dataflow', 'Behavioral'].forEach((t, k) => (s += S.title(cx[k], 22, t)));
    ['parts and the wires between them', 'an equation for each output', 'an algorithm: what should happen'].forEach((t, k) => (s += S.note(cx[k], 41, t, { anchor: 'middle' })));
    s += S.divider(270, 10, 200) + S.divider(482, 10, 200);
    // structural: four instances
    const ins = [['a', 'b'], ['a', 'c'], ['b', 'c']];
    const by = [62, 108, 154];
    by.forEach((y, k) => {
      s += S.blk(64, y, 74, 34, 'g' + (k + 1) + ': and2', { mono: true, size: 12.5 });
      ins[k].forEach((nm, i) => {
        const yy = y + 9 + i * 16;
        s += S.wire([[36, yy], [64, yy]]) + S.sig(30, yy + 4.3, nm, { anchor: 'end' });
      });
      s += S.sig(142, y + 11, 'pqr'[k], { col: C.acc, w: 700 });
    });
    s += S.blk(172, 100, 66, 50, 'g4: or3', { mono: true, size: 12.5 });
    s += S.wire([[138, 79], [156, 79], [156, 111], [172, 111]]) + S.wire([[138, 125], [172, 125]]) + S.wire([[138, 171], [156, 171], [156, 139], [172, 139]]);
    s += S.wire([[238, 125], [252, 125]]) + S.sig(256, 129.3, 'y');
    // dataflow: the equation
    s += EL.dlogic.svg.fx(cx[1], 122, 'y = a·b + a·c + b·c', { size: 20, anchor: 'middle' });
    s += S.note(cx[1], 158, 'no gate is named:', { anchor: 'middle' });
    s += S.note(cx[1], 175, 'the tools choose them', { anchor: 'middle' });
    // behavioral: count, then compare
    'abc'.split('').forEach((nm, k) => {
      const yy = 108 + k * 17;
      s += S.wire([[508, yy], [524, yy]]) + S.sig(502, yy + 4.3, nm, { anchor: 'end' });
    });
    s += S.blk(524, 98, 104, 54, 'count the 1s', { size: 12.5 });
    s += S.arrow([[628, 125], [676, 125]], { col: C.wire, w: 2 });
    s += S.sig(651, 117, 'votes', { anchor: 'middle', col: C.acc, w: 700 });
    s += S.note(651, 143, '0 … 3', { anchor: 'middle', size: 12 });
    s += S.blk(676, 98, 50, 54, '≥ 2 ?', { size: 12.5 });
    s += S.wire([[726, 125], [738, 125]]) + S.sig(742, 129.3, 'y');
    // synthesis: one look-up table
    cx.forEach((x) => (s += S.wire([[x, 200], [x, 214]], { col: C.mut, w: 1.6 })));
    s += S.wire([[cx[0], 214], [cx[2], 214]], { col: C.mut, w: 1.6 });
    s += S.arrow([[cx[1], 214], [cx[1], 248]], { col: C.mut, w: 1.6 });
    s += S.lbl(cx[1] + 12, 236, 'synthesis', { w: 700, size: 12.5, col: C.mut });
    s += S.tint(130, 250, 500, 74, C.acc, {});
    s += S.lbl(150, 283, 'The same hardware:', { w: 700, col: C.acc });
    s += S.lbl(150, 302, 'one 3-input look-up table', { size: 12.5 });
    const yv = [0, 0, 0, 1, 0, 1, 1, 1];
    const cells = S.bits(396, 284, yv.map(String), { w: 27, h: 26, size: 14, fill: (i, v) => (v === '1' ? 'var(--c-accent)' : 'var(--c-sim-bg)'), color: (i, v) => (v === '1' ? 'var(--c-bg)' : C.mut), stroke: () => C.acc });
    s += cells.svg;
    cells.cx.forEach((x, i) => (s += S.sig(x, 276, i.toString(2).padStart(3, '0'), { anchor: 'middle', size: 12, w: 500, col: C.ink })));
    s += S.sig(386, 276, 'abc', { anchor: 'end' }) + S.sig(386, 302, 'y', { anchor: 'end' });
    return s + S.close();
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
    const label = 'Design flow: write the HDL, simulate it with a testbench, synthesize it to a netlist, place and route it, then program the device. Bugs found in simulation and failed timing lead back to the text.';
    if (!narrow) {
      const W = 744, Hh = 210, bw = 128, bh = 60, gap = 24, y = 34;
      let s = S.open(W, Hh, label);
      const xs = steps.map((_, k) => 4 + k * (bw + gap));
      steps.forEach(([t, sub], k) => {
        s += S.blk(xs[k], y, bw, bh, t, { sub, col: k === 0 ? C.acc : null, size: 13.5, subSize: 12.5 });
        if (k > 0) s += S.arrow([[xs[k - 1] + bw + 2, y + bh / 2], [xs[k] - 2, y + bh / 2]], { w: 2 });
        s += S.lbl(xs[k] + bw / 2, y - 10, String(k + 1), { anchor: 'middle', size: 12.5, w: 700, col: C.mut });
      });
      const wx = xs[0] + bw / 2;
      // simulation loop
      const sx = xs[1] + bw / 2;
      s += S.arrow([[sx, y + bh + 2], [sx, y + bh + 34], [wx + 14, y + bh + 34], [wx + 14, y + bh + 4]], { w: 1.8, col: C.acc, dash: '5 4' });
      s += S.lbl((sx + wx) / 2 + 7, y + bh + 52, 'wrong behavior: fix the text', { anchor: 'middle', size: 12.5, w: 600, col: C.acc });
      // timing loop
      const tx = xs[3] + bw / 2;
      s += S.arrow([[tx, y + bh + 2], [tx, y + bh + 80], [wx - 14, y + bh + 80], [wx - 14, y + bh + 4]], { w: 1.8, col: C.warn, dash: '5 4' });
      s += S.lbl((tx + wx) / 2, y + bh + 98, 'too slow or too big: change the design', { anchor: 'middle', size: 12.5, w: 600, col: C.warn });
      return s + S.close();
    }
    const W = 340, bw = 176, bh = 52, gap = 26, x = 82;
    const Hh = 10 + steps.length * (bh + gap);
    let s = S.open(W, Hh, label);
    const ys = steps.map((_, k) => 8 + k * (bh + gap));
    steps.forEach(([t, sub], k) => {
      s += S.blk(x, ys[k], bw, bh, t, { sub, col: k === 0 ? C.acc : null });
      if (k > 0) s += S.arrow([[x + bw / 2, ys[k - 1] + bh + 2], [x + bw / 2, ys[k] - 2]], { w: 2 });
    });
    // simulation loop on the right
    const r1 = x + bw + 30;
    s += S.arrow([[x + bw + 2, ys[1] + bh / 2], [r1, ys[1] + bh / 2], [r1, ys[0] + bh / 2], [x + bw + 4, ys[0] + bh / 2]], { w: 1.8, col: C.acc, dash: '5 4' });
    s += '<text x="' + (r1 + 16) + '" y="' + (ys[0] + bh) + '" text-anchor="middle" transform="rotate(90 ' + (r1 + 16) + ' ' + (ys[0] + bh) + ')" style="font:600 12px var(--font-body);fill:var(--c-accent)">fix the text</text>';
    // timing loop on the left
    const l1 = x - 30;
    s += S.arrow([[x - 2, ys[3] + bh / 2], [l1, ys[3] + bh / 2], [l1, ys[0] + bh / 2], [x - 4, ys[0] + bh / 2]], { w: 1.8, col: C.warn, dash: '5 4' });
    const ly = (ys[0] + ys[3]) / 2 + bh / 2;
    s += '<text x="' + (l1 - 14) + '" y="' + ly + '" text-anchor="middle" transform="rotate(-90 ' + (l1 - 14) + ' ' + ly + ')" style="font:600 12px var(--font-body);fill:var(--c-warn)">too slow or too big: change the design</text>';
    return s + S.close();
  }

  /** A testbench around the design under test: only the design goes on to synthesis. */
  function benchSvg() {
    let s = S.open(700, 268, 'A testbench is a frame of simulation-only code around the design under test: a clock generator and a stimulus block drive the design, a checker reads its outputs. Only the design under test goes on to synthesis and into the chip.');
    s += S.rect(14, 34, 672, 150, { r: 10, w: 1.8, col: C.mut, dash: '6 5', fill: 'none' });
    s += S.lbl(28, 24, 'Testbench: simulation only', { w: 700, size: 13.5 });
    s += S.blk(34, 58, 160, 46, 'clock generator', { sub: 'toggles after a delay' });
    s += S.blk(34, 122, 160, 46, 'stimulus', { sub: 'reset, input values' });
    s += S.blk(300, 58, 160, 110, 'design under test', { col: C.acc, sub: 'synthesizable code' });
    s += S.blk(540, 84, 128, 58, 'checker', { sub: 'compares, reports' });
    s += S.arrow([[194, 81], [298, 81]], { col: C.wire, w: 2 }) + S.sig(246, 73, 'clk', { anchor: 'middle', col: C.clk });
    s += S.arrow([[194, 145], [298, 145]], { col: C.wire, w: 2 }) + S.sig(246, 137, 'rst, inputs', { anchor: 'middle' });
    s += S.arrow([[460, 113], [538, 113]], { col: C.wire, w: 2 }) + S.sig(499, 105, 'outputs', { anchor: 'middle' });
    s += S.arrow([[380, 168], [380, 216]], { col: C.acc, w: 2 });
    s += S.blk(270, 218, 220, 40, 'synthesis → the chip', { col: C.acc });
    s += S.note(256, 243, 'stays in the simulator', { anchor: 'end' });
    s += S.note(504, 243, 'becomes hardware');
    return s + S.close();
  }

  /** The waveforms the simulation-only listing produces: a 100 MHz clock and a 20 ns reset pulse. */
  function stimulusSvg() {
    const x0 = 96, P = 12.5, t1 = 40;
    let s = S.open(640, 196, 'Timing diagram from 0 to 40 ns. The clock starts at 0 and toggles every 5 ns, so one period is 10 ns. The reset is 1 from the start and falls to 0 at 20 ns, when the message “reset released” is printed.');
    const wv = S.waves({ x0, y: 40, P, t1, rowH: 48, amp: 12, edges: [20], rows: [{ name: 'clk', kind: 'clk', rise: 5, period: 10 }, { name: 'rst', kind: 'bit', ch: [[0, 1], [20, 0]] }] });
    s += wv.svg;
    const X = wv.X;
    // one period
    s += S.arrow([[X(10), 30], [X(5), 30]], { col: C.mut, w: 1.6, head: 7 }) + S.arrow([[X(10), 30], [X(15), 30]], { col: C.mut, w: 1.6, head: 7 });
    s += S.lbl(X(15) + 10, 34.5, 'one period: 10 ns, so 100 MHz', { size: 12.5, w: 600, col: C.mut });
    s += S.lbl(X(20) + 10, wv.hi(1) + 6, '“reset released” is printed', { size: 12.5, w: 600, col: C.mut });
    // time axis
    const ay = wv.bot + 8;
    s += S.wire([[X(0), ay], [X(t1), ay]], { col: C.ink, w: 1.6 });
    for (let t = 0; t <= t1; t += 5) {
      s += S.wire([[X(t), ay], [X(t), ay + 5]], { col: C.ink, w: 1.6 });
      s += S.sig(X(t), ay + 21, String(t), { anchor: 'middle', w: 500, size: 12 });
    }
    s += S.note(X(t1) + 16, ay + 21, 'ns', { size: 12 });
    return s + S.close();
  }

  /** The AND-OR-INVERT circuit of the worked example with its values, before and after a falls. */
  function aoiSvg() {
    let s = S.open(720, 196, 'The three statements drawn as an AND gate, an OR gate and an inverter in a chain. With a = 1, b = 1 and c = 0 the wires carry u = 1, t = 1 and y = 0. After a falls to 0 the change ripples along the chain: u becomes 0, then t becomes 0, then y becomes 1.');
    const panel = (ox, title, v, hot) => {
      const col = (nm) => (hot.includes(nm) ? C.acc : C.ink);
      let p = S.title(ox + 175, 22, title);
      const and = S.lgate('and', ox + 72, 86, { h: 36 });
      const or = S.lgate('or', ox + 160, 98, { h: 48 });
      const inv = S.lgate('not', ox + 248, 98, { h: 30 });
      p += S.wire([[ox + 54, and.ins[0][1]], and.ins[0]], { col: hot.includes('a') ? C.acc : C.wire }) + S.wire([[ox + 54, and.ins[1][1]], and.ins[1]]);
      p += S.wire([[ox + 54, 136], [ox + 140, 136], [ox + 140, or.ins[1][1]], or.ins[1]]);
      p += S.wire([and.out, or.ins[0]], { col: hot.includes('u') ? C.acc : C.wire });
      p += S.wire([or.out, inv.ins[0]], { col: hot.includes('t') ? C.acc : C.wire });
      p += S.wire([inv.out, [ox + 300, 98]], { col: hot.includes('y') ? C.acc : C.wire });
      p += and.svg + or.svg + inv.svg;
      p += S.sig(ox + 48, and.ins[0][1] + 4.5, 'a = ' + v.a, { anchor: 'end', col: col('a'), size: 13 });
      p += S.sig(ox + 48, and.ins[1][1] + 4.5, 'b = ' + v.b, { anchor: 'end', size: 13 });
      p += S.sig(ox + 48, 140.5, 'c = ' + v.c, { anchor: 'end', size: 13 });
      p += S.sig(ox + 136, 62, 'u = ' + v.u, { anchor: 'middle', col: col('u'), size: 13 });
      p += S.sig(ox + 231, 72, 't = ' + v.t, { anchor: 'middle', col: col('t'), size: 13 });
      p += S.sig(ox + 306, 102.5, 'y = ' + v.y, { col: col('y'), size: 13, w: 700 });
      return p;
    };
    s += panel(0, 'a = 1, b = 1, c = 0', { a: 1, b: 1, c: 0, u: 1, t: 1, y: 0 }, []);
    s += S.divider(360, 12, 184);
    s += panel(370, 'Then a falls to 0', { a: 0, b: 1, c: 0, u: 0, t: 0, y: 1 }, ['a', 'u', 't', 'y']);
    s += S.note(175, 176, 'settled: nothing changes', { anchor: 'middle' });
    s += S.lbl(545, 176, 'the change ripples: u, then t, then y', { anchor: 'middle', size: 12.5, w: 600, col: C.acc });
    return s + S.close();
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
        type: 'figure',
        svg: boxSvg(),
        caption: 'A design is a box. Other circuits see only the outline and its ports; the gates inside can be rewritten without touching anything that connects to the box.',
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
        type: 'figure',
        svg: stylesSvg(),
        caption: 'What each style puts on the page, and what synthesis makes of it. The structural text names four parts, the dataflow text one equation, the behavioral text a count and a comparison; all three end as the same table of eight output bits.',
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
        type: 'figure',
        svg: benchSvg(),
        caption: 'A testbench wraps the design in simulation-only code: something to make the clock, something to feed the inputs, something to check the outputs. Only the block in the middle is synthesized.',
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
        type: 'figure',
        svg: stimulusSvg(),
        caption: 'What the listing does in a simulator (clk starts at 0). The delays are the whole description: toggle every 5 ns, hold the reset for 20 ns. No gate can be told to wait 5 ns, which is why none of this can be synthesized.',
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
        solved: {
          svg: aoiSvg(),
          caption: 'The three lines as the three gates they describe, in the order the signals flow, not the order of the text. On the right, the wires that change after a falls are shown in blue.',
        },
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
