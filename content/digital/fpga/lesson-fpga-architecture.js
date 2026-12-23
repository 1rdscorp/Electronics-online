/* HDL & FPGA design — lesson: Inside an FPGA (logic elements, routing, I/O, block RAM, DSP, clocking, configuration) */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.fpgaKit.svg;
  const C = S.C;

  /* One logic element: a 6-input LUT, carry logic, a flip-flop with clock enable and the output multiplexers. */
  function leFig() {
    const W = 750, H = 336;
    let s = S.open(W, H, 'A logic element. Six inputs A to F feed a 6-input look-up table of 64 memory bits. Its output goes to the carry logic and to a multiplexer that chooses between the plain LUT output and the sum from the carry logic. That signal feeds a D flip-flop with clock enable, clock and set/reset inputs, and an output multiplexer chooses the combinational value or the registered one and sends it to the routing. Carry in enters from the element below and carry out leaves to the element above. Small squares mark configuration bits: the LUT contents and the select line of each multiplexer.');
    ['A', 'B', 'C', 'D', 'E', 'F'].forEach((n, i) => {
      const y = 90 + i * 22;
      s += S.text(30, y + 4.5, n, { mono: true, anchor: 'end', color: C.mut, weight: 600 });
      s += S.wire([[36, y], [72, y]]);
    });
    s += S.rect(72, 72, 128, 146, { tint: C.dig });
    s += S.text(136, 128, '6-input LUT', { anchor: 'middle', size: 14, weight: 700, color: C.dig });
    s += S.note(136, 147, '64 memory bits', { anchor: 'middle' });
    for (let i = 0; i < 6; i++) s += S.cfg(96 + i * 16, 190);
    // LUT output: to the carry logic and, around it, straight to the first multiplexer
    s += S.wire([[226, 145], [226, 84], [378, 84]]);
    s += S.wire([[200, 145], [250, 145]]) + S.dot(226, 145);
    s += S.rect(250, 105, 90, 80, { tint: C.good });
    s += S.text(295, 141, 'carry', { anchor: 'middle', size: 14, weight: 700, color: C.good });
    s += S.note(295, 160, 'mux + XOR', { anchor: 'middle' });
    s += S.arrow(295, 322, 295, 186, { color: C.good, width: 2.6, head: 10 });
    s += S.text(306, 316, 'carry in (from the element below)', { size: 12.5, color: C.good, weight: 600 });
    s += S.arrow(295, 104, 295, 20, { color: C.good, width: 2.6, head: 10 });
    s += S.text(306, 32, 'carry out (to the element above)', { size: 12.5, color: C.good, weight: 600 });
    s += S.wire([[340, 160], [378, 160]]) + S.note(359, 153, 'sum', { anchor: 'middle', size: 12 });
    s += S.line([[390, 50], [390, 80]], { color: C.warn, width: 1.6 }) + S.cfg(390, 44);
    s += S.mux(378, 70, 24, 106);
    // flip-flop
    s += S.wire([[402, 123], [466, 123]]);
    const ff = S.ff(466, 105, 82, 100, { label: 'flip-flop' });
    s += ff.svg;
    s += S.wire([[446, 157], [466, 157]], { color: C.acc }) + S.text(442, 161.5, 'CE', { anchor: 'end', size: 12.5, weight: 700, color: C.acc });
    s += S.text(473, 161.5, 'CE', { size: 12, weight: 600, color: C.mut });
    s += S.wire([[446, ff.clk[1]], ff.clk], { color: C.field }) + S.text(442, ff.clk[1] + 4.5, 'clk', { anchor: 'end', size: 12.5, weight: 700, color: C.field });
    s += S.wire([[507, 205], [507, 224]]) + S.note(507, 241, 'set / reset', { anchor: 'middle', size: 12 });
    // around the flip-flop to the output multiplexer
    s += S.wire([[432, 123], [432, 48], [610, 48], [610, 107], [632, 107]]) + S.dot(432, 123);
    s += S.note(521, 66, 'combinational', { anchor: 'middle', size: 12 });
    s += S.wire([ff.q, [578, 123], [578, 175], [632, 175]]);
    s += S.note(626, 194, 'registered', { anchor: 'end', size: 12 });
    s += S.line([[644, 181], [644, 210]], { color: C.warn, width: 1.6 }) + S.cfg(644, 216);
    s += S.mux(632, 92, 24, 98);
    s += S.arrow(656, 141, 724, 141, { width: 2, color: C.wire });
    s += S.note(691, 128, 'to routing', { anchor: 'middle' });
    s += S.cfg(44, 300) + S.note(58, 304.5, '= configuration bit');
    return s + S.close();
  }

  /* The carry chain: three bits of an adder, with the delays of the worked example. */
  function carryFig() {
    const W = 740, H = 420;
    let s = S.open(W, H, 'Two ways to pass a carry from bit to bit. Left, the dedicated carry chain, three bits drawn: in each bit a LUT computes the propagate signal P as A XOR B; a carry multiplexer selected by P passes the incoming carry upward when P is 1 and takes A when P is 0; an XOR gate of P and the incoming carry gives the sum bit. The carry runs straight up from multiplexer to multiplexer, 0.05 nanoseconds per bit. Right, the same carry built from LUTs and general routing: each bit is one LUT, 0.30 nanoseconds, and its carry travels through switch boxes to the next LUT, 0.50 nanoseconds.');
    s += S.title(215, 24, 'With the dedicated carry chain');
    s += S.note(215, 43, 'the carry climbs from mux to mux: 0.05 ns per bit', { anchor: 'middle' });
    s += S.divider(452, 14, H - 14);
    s += S.title(596, 24, 'Without it: LUTs and general routing');
    s += S.note(596, 43, 'per bit: LUT 0.30 ns + routing 0.50 ns', { anchor: 'middle' });
    const Y = (i) => 338 - i * 100;
    const cx = 250;
    // the carry line (drawn first, under the multiplexers)
    s += S.line([[cx, 404], [cx, Y(2) - 20]], { color: C.good, width: 2.8 });
    s += S.arrow(cx, Y(2) - 20, cx, 62, { color: C.good, width: 2.8, head: 10 });
    s += S.text(cx + 12, 76, 'C_{3}: to the next bit', { size: 12.5, weight: 600, color: C.good });
    s += S.text(cx - 9, 402, 'carry in C_{0}', { size: 12.5, weight: 600, color: C.good, anchor: 'end' });
    for (let i = 0; i < 3; i++) {
      const y = Y(i);
      s += S.text(40, y - 9.5, 'B_{' + i + '}', { anchor: 'end', weight: 600 }) + S.wire([[46, y - 14], [70, y - 14]]);
      s += S.text(40, y + 18.5, 'A_{' + i + '}', { anchor: 'end', weight: 600 }) + S.wire([[46, y + 14], [70, y + 14]]);
      s += S.wire([[56, y + 14], [56, y + 42], [234, y + 42], [234, y + 22]]) + S.dot(56, y + 14);
      s += S.block(70, y - 28, 90, 56, 'LUT', { tint: C.dig, sub: 'A ⊕ B' });
      // propagate: to the multiplexer select and to the XOR gate
      s += S.wire([[176, y], [176, y - 36], [290, y - 36], [290, y - 8]]);
      s += S.wire([[160, y], [228, y]]) + S.dot(176, y);
      s += S.text(202, y - 7, 'P_{' + i + '}', { anchor: 'middle', weight: 600, color: C.dig });
      s += S.mux(222, y - 20, 56, 42, { dir: 'up' });
      s += S.text(234, y + 16, '0', { size: 11.5, anchor: 'middle', color: C.mut, weight: 600 }) + S.text(cx, y + 16, '1', { size: 11.5, anchor: 'middle', color: C.mut, weight: 600 });
      // incoming carry: tap to the XOR gate
      s += S.wire([[cx, y + 52], [304, y + 52], [304, y + 8]]) + S.dot(cx, y + 52, { color: C.good });
      const g = S.gate('xor', 314, y, { h: 32 });
      s += S.wire([[290, y - 8], g.ins[0]]) + S.wire([[304, y + 8], g.ins[1]]) + g.svg;
      s += S.wire([g.out, [372, y]]) + S.text(378, y + 4.5, 'S_{' + i + '}', { weight: 600 });
      if (i) s += S.text(cx + 8, y + 45, 'C_{' + i + '}', { size: 12.5, weight: 600, color: C.good });
    }
    // right: every carry goes through a LUT and the routing
    const rx = 540;
    const net = { color: C.acc, width: 2.6 };
    const sb = (x, y) => S.rect(x - 9, y - 9, 18, 18, { rx: 4, tint: C.warn, width: 1.4, opacity: 0.2 }) + S.dot(x, y, { color: C.acc, r: 3.4 });
    s += S.line([[506, 404], [506, Y(0)], [rx, Y(0)]], net);
    s += S.text(516, 402, 'carry in', { size: 12.5, weight: 600, color: C.acc });
    for (let i = 0; i < 3; i++) {
      const y = Y(i);
      if (i < 2) s += S.line([[rx + 90, y], [668, y], [668, y - 50], [506, y - 50], [506, y - 100], [rx, y - 100]], net) + sb(668, y) + sb(668, y - 50) + sb(506, y - 50) + sb(506, y - 100);
      else s += S.line([[rx + 90, y], [668, y]], net) + S.arrow(668, y, 668, 62, { color: C.acc, width: 2.6, head: 10 }) + sb(668, y);
      s += S.block(rx, y - 28, 90, 56, 'LUT', { tint: C.dig, sub: 'carry of bit ' + i });
    }
    s += S.rect(700 - 9, 399 - 9, 18, 18, { rx: 4, tint: C.warn, width: 1.4, opacity: 0.2 }) + S.note(686, 403.5, 'routing switch', { anchor: 'end', size: 12 });
    return s + S.close();
  }

  /* A slice: four logic elements, one carry-chain segment and one shared set of control signals. */
  function sliceFig() {
    const W = 740, H = 410;
    let s = S.open(W, H, 'A slice of four logic elements stacked one above the other. In each element a 6-input LUT feeds a carry cell and a flip-flop. The carry chain runs straight up through the four carry cells. Three vertical wires, clock, set/reset and clock enable, connect to all four flip-flops: the control set that the flip-flops of one slice must share.');
    s += S.rect(96, 42, 426, 318, { rx: 12, fill: 'none', color: C.mut, width: 1.6, dash: '6 5' });
    s += S.text(108, 62, 'slice', { weight: 700, color: C.mut });
    const Y = (i) => 314 - i * 72;
    const xs = { clk: 332, sr: 360, ce: 388 };
    s += S.line([[245, 392], [245, Y(3) - 14]], { color: C.good, width: 2.8 }) + S.arrow(245, Y(3) - 14, 245, 14, { color: C.good, width: 2.8, head: 10 });
    s += S.text(256, 28, 'carry out, to the slice above', { size: 12.5, weight: 600, color: C.good });
    s += S.text(256, 396, 'carry in', { size: 12.5, weight: 600, color: C.good });
    s += S.line([[xs.clk, 378], [xs.clk, Y(3) + 22]], { color: C.field, width: 1.8 }) + S.text(xs.clk, 396, 'clk', { size: 12.5, weight: 700, anchor: 'middle', color: C.field });
    s += S.line([[xs.sr, 378], [xs.sr, Y(3) + 8]], { color: C.bad, width: 1.8 }) + S.text(xs.sr, 396, 'S/R', { size: 12.5, weight: 700, anchor: 'middle', color: C.bad });
    s += S.line([[xs.ce, 378], [xs.ce, Y(3) - 6]], { color: C.acc, width: 1.8 }) + S.text(xs.ce, 396, 'CE', { size: 12.5, weight: 700, anchor: 'middle', color: C.acc });
    for (let i = 0; i < 4; i++) {
      const y = Y(i);
      s += S.arrow(52, y, 122, y, { color: C.wire, width: 2 });
      s += S.line([[66, y + 6], [74, y - 6]], { color: C.wire, width: 1.6 }) + S.text(70, y - 11, '6', { size: 12, anchor: 'middle', color: C.mut });
      s += S.block(122, y - 22, 78, 44, 'LUT', { tint: C.dig });
      s += S.wire([[200, y], [228, y]]);
      s += S.rect(228, y - 14, 34, 28, { rx: 4, tint: C.good, opacity: 0.25 });
      s += S.wire([[262, y], [306, y], [306, y - 20], [410, y - 20]]);
      // flip-flop with its control pins
      s += S.rect(410, y - 31, 62, 62, { rx: 5 });
      s += S.text(417, y - 15.5, 'D', { size: 11.5, weight: 600, color: C.mut }) + S.text(465, y - 15.5, 'Q', { size: 11.5, weight: 600, color: C.mut, anchor: 'end' });
      s += S.text(417, y - 1.5, 'CE', { size: 11.5, weight: 600, color: C.acc }) + S.text(417, y + 12.5, 'S/R', { size: 11.5, weight: 600, color: C.bad });
      s += S.line([[410, y + 16], [418, y + 22], [410, y + 28]], { width: 1.8 });
      s += S.line([[xs.ce, y - 6], [410, y - 6]], { color: C.acc, width: 1.8 }) + S.dot(xs.ce, y - 6, { color: C.acc, r: 3 });
      s += S.line([[xs.sr, y + 8], [410, y + 8]], { color: C.bad, width: 1.8 }) + S.dot(xs.sr, y + 8, { color: C.bad, r: 3 });
      s += S.line([[xs.clk, y + 22], [410, y + 22]], { color: C.field, width: 1.8 }) + S.dot(xs.clk, y + 22, { color: C.field, r: 3 });
      s += S.arrow(472, y - 20, 548, y - 20, { color: C.wire, width: 2 });
    }
    // notes on the right
    s += S.line([[560, Y(3) - 31], [566, Y(3) - 31], [566, Y(3) + 31], [560, Y(3) + 31]], { color: C.mut, width: 1.6 });
    s += S.text(576, Y(3) - 4, 'one logic element:', { weight: 700 }) + S.note(576, Y(3) + 14, 'LUT, carry cell, flip-flop');
    s += S.text(576, Y(1) - 22, 'four elements', { weight: 700 }) + S.note(576, Y(1) - 4, 'share one carry chain');
    s += S.note(576, Y(1) + 14, 'and one control set:') + S.note(576, Y(1) + 32, 'the same clk, CE and S/R');
    s += S.note(576, Y(1) + 50, 'for all four flip-flops.');
    return s + S.close();
  }

  /* Routing: logic blocks, connection boxes, switch boxes and one routed net; beside it, what one switch is. */
  function routingFig() {
    const cols = 4, rows = 3, pitch = 112, blk = 62, ox = 30, oy = 34;
    const W = 750, H = 392;
    let s = S.open(W, H, 'Left: a corner of the routing fabric, a grid of logic blocks with routing channels between them. Connection boxes join block pins to the channel wires; switch boxes join channel wires where channels cross. One highlighted net leaves a logic block through a connection box, passes four switch boxes and enters a distant logic block. Right: one routing switch is a pass transistor between two wire segments, with a configuration bit on its gate: a stored 1 joins the wires, a stored 0 leaves them apart.');
    const bx = (c) => ox + c * pitch, by = (r) => oy + r * pitch;
    const gap = (pitch - blk) / 2;
    const sx = (c) => bx(c) + blk + gap, sy = (r) => by(r) + blk + gap;
    for (let r = 0; r < rows - 1; r++) [-6, 6].forEach((d) => (s += S.line([[ox - 14, sy(r) + d], [bx(cols - 1) + blk + 14, sy(r) + d]], { color: C.line, width: 1.6 })));
    for (let c = 0; c < cols - 1; c++) [-6, 6].forEach((d) => (s += S.line([[sx(c) + d, oy - 14], [sx(c) + d, by(rows - 1) + blk + 14]], { color: C.line, width: 1.6 })));
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) s += S.rect(sx(c) - 14, sy(r) - 14, 28, 28, { rx: 5, tint: C.warn, opacity: 0.2, width: 1.6 });
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        s += S.rect(bx(c), by(r), blk, blk, { tint: C.dig, width: 1.8 });
        s += S.text(bx(c) + blk / 2, by(r) + blk / 2 + 4.5, 'CLB', { anchor: 'middle', size: 12.5, weight: 700, color: C.dig });
        if (c < cols - 1) s += S.rect(bx(c) + blk + 2, by(r) + blk / 2 - 9, gap - 12, 18, { rx: 3, tint: C.field, opacity: 0.22, width: 1.4 });
        if (c > 0) s += S.rect(bx(c) - gap + 10, by(r) + blk / 2 - 9, gap - 12, 18, { rx: 3, tint: C.field, opacity: 0.22, width: 1.4 });
      }
    // the routed net: CLB (row 0, column 0) to CLB (row 2, column 3)
    const c2 = cols - 2;
    const ym = by(0) + blk / 2, ye = by(2) + blk / 2;
    s += S.line([[bx(0) + blk, ym], [sx(0) - 6, ym], [sx(0) - 6, sy(0) - 6], [sx(c2) + 6, sy(0) - 6], [sx(c2) + 6, ye], [bx(cols - 1) - 8, ye]], { color: C.acc, width: 3.2 });
    s += S.arrow(bx(cols - 1) - 12, ye, bx(cols - 1), ye, { color: C.acc, width: 3.2, head: 10 });
    for (let c = 0; c <= c2; c++) s += S.dot(sx(c) + (c === 0 ? -6 : c === c2 ? 6 : 0), sy(0) - 6, { color: C.acc, r: 4.6 });
    s += S.dot(sx(c2) + 6, sy(1), { color: C.acc, r: 4.6 });
    const ly = by(rows - 1) + blk + 42;
    s += S.rect(ox, ly - 10, 16, 14, { rx: 3, tint: C.warn, opacity: 0.2, width: 1.4 }) + S.note(ox + 23, ly + 2, 'switch box', { size: 12 });
    s += S.rect(ox + 104, ly - 10, 16, 14, { rx: 3, tint: C.field, opacity: 0.22, width: 1.4 }) + S.note(ox + 127, ly + 2, 'connection box', { size: 12 });
    s += S.line([[ox + 236, ly - 3], [ox + 258, ly - 3]], { color: C.acc, width: 3.2 }) + S.dot(ox + 247, ly - 3, { color: C.acc, r: 4.6 }) + S.note(ox + 266, ly + 2, 'a routed net (dots: switches)', { size: 12 });
    // right: one switch
    s += S.divider(486, 14, H - 14);
    const mx = 618;
    s += S.title(mx, 30, 'One routing switch');
    const sw = (y, bit) => {
      const on = bit === 1;
      const col = on ? C.acc : C.wire;
      let t = S.line([[mx - 100, y], [mx - 14, y], [mx - 14, y - 14]], { color: col, width: 2.4 }) + S.line([[mx + 14, y - 14], [mx + 14, y], [mx + 100, y]], { color: col, width: 2.4 });
      t += on ? S.line([[mx - 18, y - 14], [mx + 18, y - 14]], { color: C.good, width: 4.6 }) : S.line([[mx - 18, y - 14], [mx + 18, y - 14]], { color: C.mut, width: 2.4, dash: '4 4', cap: 'butt' });
      t += S.line([[mx - 13, y - 23], [mx + 13, y - 23]], { width: 2.6 }) + S.wire([[mx, y - 23], [mx, y - 44]]);
      t += S.cfg(mx, y - 54, bit, { r: 10 });
      t += S.note(mx + 18, y - 49.5, on ? 'stored 1' : 'stored 0', { size: 12 });
      t += S.text(mx, y + 24, on ? 'the two wire segments are joined' : 'the segments stay apart', { anchor: 'middle', size: 12.5, weight: 600, color: on ? C.good : C.mut });
      return t;
    };
    s += sw(140, 1) + sw(282, 0);
    s += S.note(mx, 336, 'a pass transistor with a', { anchor: 'middle', size: 12 }) + S.note(mx, 353, 'configuration bit on its gate', { anchor: 'middle', size: 12 });
    return s + S.close();
  }

  /* One I/O block: output and input paths with their flip-flops, the three-state driver, pull-up and pad. */
  function iobFig() {
    const W = 750, H = 340;
    let s = S.open(W, H, 'An I/O block. Output path: data from the fabric passes an output flip-flop and a three-state output driver to the pad; a second flip-flop holds the output enable that switches the driver on or off. Input path: the pad feeds an input buffer and an input flip-flop, whose output goes to the fabric. An optional pull-up resistor connects the pad to the bank supply V CCO. Configuration bits set the drive strength and slew rate of the driver, the I/O standard and threshold of the input buffer, and the pull-up. One clock feeds the three flip-flops.');
    s += S.rect(128, 18, 470, 304, { rx: 12, fill: 'none', color: C.mut, width: 1.6, dash: '6 5' });
    s += S.text(140, 38, 'I/O block', { weight: 700, color: C.mut });
    const oe = S.ff(190, 46, 60, 58, { label: '' }), out = S.ff(190, 130, 60, 58), inn = S.ff(190, 232, 60, 58, { d: 'Q', q: 'D' });
    // clock
    s += S.line([[166, 308], [166, oe.clk[1]], oe.clk], { color: C.field, width: 1.8 });
    [out, inn].forEach((f) => (s += S.line([[166, f.clk[1]], f.clk], { color: C.field, width: 1.8 }) + S.dot(166, f.clk[1], { color: C.field, r: 3 })));
    s += S.text(158, 312, 'clk', { size: 12.5, weight: 700, anchor: 'end', color: C.field });
    s += oe.svg + out.svg + inn.svg;
    // from and to the fabric
    s += S.text(20, oe.d[1] + 4.5, 'output enable', { weight: 600 }) + S.arrow(110, oe.d[1], 190, oe.d[1], { color: C.wire, width: 2 });
    s += S.text(20, out.d[1] + 4.5, 'data out', { weight: 600 }) + S.arrow(110, out.d[1], 190, out.d[1], { color: C.wire, width: 2 });
    s += S.text(20, inn.d[1] + 4.5, 'data in', { weight: 600 }) + S.arrow(190, inn.d[1], 110, inn.d[1], { color: C.wire, width: 2 });
    s += S.note(20, 286, 'to and from', { size: 12 }) + S.note(20, 302, 'the fabric', { size: 12 });
    // output driver (three-state) and its enable
    const oy = out.q[1], iy = inn.q[1];
    s += S.wire([out.q, [372, oy]]);
    s += S.wire([oe.q, [394, oe.q[1]], [394, oy - 11]]);
    s += '<polygon points="372,' + (oy - 22) + ' 372,' + (oy + 22) + ' 416,' + oy + '" style="fill:' + C.panel + ';stroke:' + C.ink + ';stroke-width:2;stroke-linejoin:round"/>';
    s += S.note(322, oe.q[1] - 8, 'driver on / off', { anchor: 'middle', size: 12 });
    s += S.wire([[416, oy], [626, oy]]);
    s += S.cfg(394, oy + 34) + S.note(406, oy + 38.5, 'drive strength, slew rate', { size: 12 });
    // input buffer
    s += S.wire([[572, oy], [572, iy], [416, iy]]) + S.dot(572, oy);
    s += '<polygon points="416,' + (iy - 22) + ' 416,' + (iy + 22) + ' 372,' + iy + '" style="fill:' + C.panel + ';stroke:' + C.ink + ';stroke-width:2;stroke-linejoin:round"/>';
    s += S.wire([[372, iy], inn.q]);
    s += S.cfg(394, iy + 34) + S.note(406, iy + 38.5, 'I/O standard, threshold', { size: 12 });
    // pull-up to the bank supply
    const px = 474;
    s += S.line([[px - 16, 52], [px + 16, 52]], { color: 'var(--c-pos)', width: 2.6 }) + S.text(px, 44, 'V_{CCO}', { anchor: 'middle', weight: 700, color: 'var(--c-pos)' });
    const zz = [[px, 52], [px, 68]];
    for (let k = 0; k < 6; k++) zz.push([px + (k % 2 ? 7 : -7), 71 + k * 6]);
    zz.push([px, 104], [px, oy]);
    s += S.wire(zz) + S.dot(px, oy);
    s += S.cfg(px + 22, 86) + S.note(px + 34, 82, 'optional', { size: 12 }) + S.note(px + 34, 98, 'pull-up', { size: 12 });
    // pad
    s += S.rect(626, oy - 26, 52, 52, { rx: 6, tint: 'var(--c-copper)', opacity: 0.3 });
    s += S.text(652, oy + 4.5, 'pad', { anchor: 'middle', weight: 700 });
    s += S.arrow(686, oy, 734, oy, { color: C.wire, width: 2, both: true });
    s += S.note(676, oy + 46, 'to the', { anchor: 'middle', size: 12 }) + S.note(676, oy + 62, 'package pin', { anchor: 'middle', size: 12 });
    return s + S.close();
  }

  /* Single-ended against differential signaling, on one voltage scale. */
  function ioStdFig() {
    const W = 740, H = 262;
    let s = S.open(W, H, 'Two kinds of I/O standard carrying the same bits, on the same voltage scale. Left, single-ended LVCMOS 3.3 volts: one wire swings all the way between 0 and 3.3 volts and is measured against ground. Right, differential LVDS: two wires, P and N, each swing only about 350 millivolts around 1.2 volts, always in opposite directions, and the receiver looks at the difference between them.');
    const bits = [1, 0, 1, 1, 0, 1, 0, 0];
    const y0 = 206, kv = 44; // y of 0 V, pixels per volt
    const Y = (v) => y0 - v * kv;
    const panel = (px, title, sub, diff) => {
      const x0 = px + 76, sw = 31;
      let t = S.title(px + 185, 24, title) + S.note(px + 185, 42, sub, { anchor: 'middle' });
      const ticks = diff ? [[0, '0 V'], [1.2, '1.2 V'], [3.3, '3.3 V']] : [[0, '0 V'], [3.3, '3.3 V']];
      ticks.forEach(([v, l]) => {
        t += S.line([[x0 - 5, Y(v)], [x0, Y(v)]], { width: 1.6 }) + S.text(x0 - 9, Y(v) + 4.5, l, { size: 12, anchor: 'end', color: C.mut });
        t += S.line([[x0, Y(v)], [x0 + 8 * sw + 10, Y(v)]], { color: C.grid, width: 1 });
      });
      t += S.line([[x0, Y(3.3) - 12], [x0, y0], [x0 + 8 * sw + 10, y0]], { width: 1.8 });
      const wave = (hi, lo, inv, col) => {
        const pts = [];
        bits.forEach((b, i) => {
          const v = (inv ? !b : b) ? hi : lo;
          pts.push([x0 + i * sw + (i ? 3 : 0), Y(v)], [x0 + (i + 1) * sw - (i < 7 ? 3 : 0), Y(v)]);
        });
        return S.line(pts, { color: col, width: 2.4 });
      };
      if (diff) {
        t += wave(1.375, 1.025, false, C.acc) + wave(1.375, 1.025, true, C.an);
        t += S.text(x0 + 8 * sw + 14, Y(1.375) - 3, 'P', { weight: 700, color: C.acc }) + S.text(x0 + 8 * sw + 14, Y(1.025) + 11, 'N', { weight: 700, color: C.an });
        t += S.line([[x0 + 1.5 * sw, Y(1.375) - 8], [x0 + 1.5 * sw, Y(1.375) - 34]], { color: C.mut, width: 1.2 });
        t += S.note(x0 + 1.5 * sw - 30, Y(1.375) - 40, 'each wire swings about 350 mV', { size: 12 });
      } else {
        t += wave(3.3, 0, false, C.acc);
      }
      bits.forEach((b, i) => (t += S.text(x0 + (i + 0.5) * sw, y0 + 20, String(b), { mono: true, size: 12.5, anchor: 'middle', weight: 600, color: C.mut })));
      t += S.note(px + 185, y0 + 44, diff ? 'the receiver compares P with N' : 'the receiver compares the wire with ground', { anchor: 'middle', size: 12 });
      return t;
    };
    s += panel(0, 'Single-ended: LVCMOS 3.3 V', 'one wire, rail to rail', false) + S.divider(370, 14, H - 14) + panel(370, 'Differential: LVDS', 'a pair of wires, a small swing', true);
    return s + S.close();
  }

  /* The global clock network as a balanced tree, against a clock that wanders through general routing. */
  function clockTreeFig() {
    const W = 740, H = 356;
    let s = S.open(W, H, 'Two ways to bring a clock to sixteen flip-flops arranged in a four by four grid. Left, a global clock network: the clock enters a buffer in the middle and spreads through a balanced tree shaped like nested letters H, so the wire from the buffer to every flip-flop has exactly the same length and the edge arrives everywhere at the same moment. Right, a clock on general routing: it enters at one corner and reaches the flip-flops through branches of very different lengths, so the edge arrives early at the nearest flip-flop and much later at the farthest: clock skew.');
    const L = 208, top = 58;
    const leaves = (cx, cy) => {
      const out = [];
      [-1, 1].forEach((a) => [-1, 1].forEach((b) => [-1, 1].forEach((c) => [-1, 1].forEach((d) => out.push([cx + (a * L) / 4 + (c * L) / 8, cy + (b * L) / 4 + (d * L) / 8])))));
      return out;
    };
    const ffs = (pts, col) => pts.map((p) => S.rect(p[0] - 7, p[1] - 7, 14, 14, { rx: 3, width: 1.6, color: col })).join('');
    const strip = (px, arrivals, label, col) => {
      // when the edge arrives at each flip-flop: one tick per flip-flop on a short time axis
      const x0 = px + 96, x1 = px + 330, y = 318;
      let t = S.text(x0 - 10, y + 4.5, 'edge arrives', { size: 12, anchor: 'end', color: C.mut }) + S.arrow(x0, y, x1, y, { color: C.mut, width: 1.4, head: 6 });
      const max = 400; // a little more than the longest path of the two drawings, in px of wire
      arrivals.forEach((a) => (t += S.line([[x0 + 10 + (a / max) * 200, y - 9], [x0 + 10 + (a / max) * 200, y + 9]], { color: col, width: 2.2 })));
      t += S.text((x0 + x1) / 2, y + 28, label, { size: 12.5, anchor: 'middle', weight: 700, color: col });
      return t;
    };
    // ---- left: balanced H tree
    let cx = 185, cy = top + L / 2 + 14;
    s += S.title(185, 24, 'Global clock network: a balanced tree');
    const clk = { color: C.field, width: 2.2 };
    s += S.line([[cx, top - 8], [cx, cy - 12]], clk) + S.text(cx + 8, top, 'clk', { size: 12.5, weight: 700, color: C.field });
    s += S.line([[cx - L / 4, cy], [cx + L / 4, cy]], clk);
    [-1, 1].forEach((a) => {
      const x = cx + (a * L) / 4;
      s += S.line([[x, cy - L / 4], [x, cy + L / 4]], clk);
      [-1, 1].forEach((b) => {
        const y = cy + (b * L) / 4;
        s += S.line([[x - L / 8, y], [x + L / 8, y]], clk);
        [-1, 1].forEach((c) => (s += S.line([[x + (c * L) / 8, y - L / 8], [x + (c * L) / 8, y + L / 8]], clk)));
      });
    });
    s += ffs(leaves(cx, cy), C.ink);
    s += '<polygon points="' + (cx - 9) + ',' + (cy - 14) + ' ' + (cx + 9) + ',' + (cy - 14) + ' ' + cx + ',' + (cy + 2) + '" style="fill:' + C.panel + ';stroke:' + C.field + ';stroke-width:2;stroke-linejoin:round"/>';
    const eq = (3 * L) / 4;
    s += strip(0, leaves(cx, cy).map(() => eq), 'all sixteen at the same moment', C.good);
    s += S.divider(370, 14, H - 14);
    // ---- right: a trunk along the bottom and branches of unequal length
    cx = 555;
    s += S.title(555, 24, 'A clock on general routing: skew');
    const pts = leaves(cx, cy);
    const xs = Array.from(new Set(pts.map((p) => p[0]))).sort((a, b) => a - b);
    const ys = Array.from(new Set(pts.map((p) => p[1]))).sort((a, b) => a - b);
    const yb = ys[3] + 22, xin = xs[0] - 34;
    s += S.line([[xin, yb], [xs[3] - 14, yb]], { color: C.bad, width: 2.2 }) + S.text(xin, yb + 17, 'clk', { size: 12.5, weight: 700, color: C.bad });
    const arr = [];
    xs.forEach((x) => {
      s += S.line([[x - 14, yb], [x - 14, ys[0]]], { color: C.bad, width: 2.2 });
      ys.forEach((y) => {
        s += S.line([[x - 14, y], [x - 7, y]], { color: C.bad, width: 2.2 });
        arr.push(x - 14 - xin + (yb - y) + 7);
      });
    });
    s += ffs(pts, C.ink);
    s += S.text(xs[0] - 22, ys[3] + 4.5, 'early', { size: 12, weight: 700, anchor: 'end', color: C.bad }) + S.text(xs[3] + 14, ys[0] + 4.5, 'late', { size: 12, weight: 700, color: C.bad });
    s += strip(370, arr, 'spread out: clock skew', C.bad);
    return s + S.close();
  }

  /* DDR output: one flip-flop per clock edge and a multiplexer at the pin; the waveforms beside it. */
  function ddrFig() {
    const W = 740, H = 262;
    let s = S.open(W, H, 'Double data rate output. Left: two flip-flops, one clocked on the rising edge that holds the even bits and one clocked on the falling edge that holds the odd bits, feed a multiplexer selected by the clock, which drives the pin. Right: waveforms over four clock periods. The rising-edge flip-flop holds D0, D2, D4, D6 for one period each; the falling-edge flip-flop holds D1, D3, D5 half a period later; the pin carries D0 to D7, one bit per half period.');
    const fr = S.ff(104, 42, 60, 58, { label: 'rising edge' }), ffl = S.ff(104, 150, 60, 58, { label: 'falling edge' });
    s += fr.svg + ffl.svg;
    s += S.text(18, fr.d[1] - 5, 'D0, D2,', { size: 12, mono: true, weight: 600 }) + S.text(18, fr.d[1] + 11, 'D4 …', { size: 12, mono: true, weight: 600 }) + S.wire([[76, fr.d[1]], fr.d]);
    s += S.text(18, ffl.d[1] - 5, 'D1, D3,', { size: 12, mono: true, weight: 600 }) + S.text(18, ffl.d[1] + 11, 'D5 …', { size: 12, mono: true, weight: 600 }) + S.wire([[76, ffl.d[1]], ffl.d]);
    // clock: straight to the first flip-flop, inverted (circle) at the second, and to the multiplexer select
    s += S.line([[84, 240], [84, fr.clk[1]], fr.clk], { color: C.field, width: 1.8 });
    s += S.line([[84, ffl.clk[1]], [ffl.clk[0] - 9, ffl.clk[1]]], { color: C.field, width: 1.8 }) + S.dot(84, ffl.clk[1], { color: C.field, r: 3 });
    s += S.circle(ffl.clk[0] - 4.5, ffl.clk[1], 4.2, { color: C.field, width: 1.8 });
    s += S.line([[84, 232], [215, 232], [215, 158]], { color: C.field, width: 1.8 }) + S.dot(84, 232, { color: C.field, r: 3 });
    s += S.text(76, 244, 'clk', { size: 12.5, weight: 700, anchor: 'end', color: C.field });
    s += S.wire([fr.q, [184, fr.q[1]], [184, 96], [204, 96]]) + S.wire([ffl.q, [184, ffl.q[1]], [184, 144], [204, 144]]);
    s += S.mux(204, 76, 22, 88);
    s += S.text(210, 100, '1', { size: 11.5, color: C.mut, weight: 600 }) + S.text(210, 148, '0', { size: 11.5, color: C.mut, weight: 600 });
    s += S.arrow(226, 120, 270, 120, { color: C.wire, width: 2 }) + S.text(250, 110, 'pin', { anchor: 'middle', weight: 700 });
    // waveforms
    const x0 = 380, sw = 42, hh = 24;
    const rowY = [34, 84, 134, 184];
    ['clk', 'rising-edge FF', 'falling-edge FF', 'pin'].forEach((n, i) => (s += S.text(x0 - 10, rowY[i] + hh / 2 + 4.5, n, { size: 12.5, weight: 600, anchor: 'end', color: i === 0 ? C.field : i === 3 ? C.ink : C.mut })));
    for (let i = 0; i <= 8; i++) {
      // dashed time marks, left out where a value is held across the mark
      const gx = x0 + i * sw;
      const cut = i % 2 ? rowY[1] : rowY[2];
      s += S.line([[gx, 24], [gx, cut - 3]], { color: C.mut, width: 1, dash: '2 4' }) + S.line([[gx, cut + hh + 3], [gx, 216]], { color: C.mut, width: 1, dash: '2 4' });
    }
    s += S.wave(x0, rowY[0], hh, sw, [1, 0, 1, 0, 1, 0, 1, 0], { color: C.field });
    s += S.bus(x0, rowY[1], hh, sw, ['D0', 'D0', 'D2', 'D2', 'D4', 'D4', 'D6', 'D6'], { color: C.mut, textColor: C.ink });
    s += S.bus(x0, rowY[2], hh, sw, [null, 'D1', 'D1', 'D3', 'D3', 'D5', 'D5', 'D7'], { color: C.mut, textColor: C.ink });
    s += S.bus(x0, rowY[3], hh, sw, ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7'], { color: C.dig, fill: C.dig });
    s += S.dim(x0, x0 + 2 * sw, 236, 'one clock period: two bits', { below: true, color: C.mut, weight: 500 });
    return s + S.close();
  }

  /* SerDes: a 10-bit word at 125 MHz leaves as a 1.25 Gbit/s serial stream (the numbers of the text). */
  function serdesFig() {
    const W = 740, H = 236;
    let s = S.open(W, H, 'A serializer on a time axis, two words shown. The word clock has a period of 8 nanoseconds (125 megahertz) and the parallel data holds one 10-bit word per period. The bit clock is ten times faster, and the serial output carries the ten bits b0 to b9 of each word one after another, 0.8 nanoseconds per bit: 1.25 gigabits per second.');
    const x0 = 196, bw = 26, hh = 22;
    const rows = [['word clock, 125 MHz', C.field], ['parallel data, 10 bits wide', C.ink], ['bit clock, 10 times faster', C.field], ['serial output, 1 wire', C.dig]];
    const rowY = [42, 84, 126, 168];
    rows.forEach(([n, col], i) => (s += S.text(x0 - 12, rowY[i] + hh / 2 + 4.5, n, { size: 12.5, weight: 600, anchor: 'end', color: col })));
    [0, 10, 20].forEach((k) => (s += S.line([[x0 + k * bw, 30], [x0 + k * bw, 198]], { color: C.mut, width: 1, dash: '2 4' })));
    s += S.wave(x0, rowY[0], hh, bw * 5, [1, 0, 1, 0], { color: C.field });
    s += S.span(x0, x0 + 10 * bw, rowY[1], hh, 'word 1', { color: C.mut, textColor: C.ink }) + S.span(x0 + 10 * bw, x0 + 20 * bw, rowY[1], hh, 'word 2', { color: C.mut, textColor: C.ink });
    const bits = [];
    for (let i = 0; i < 40; i++) bits.push(i % 2 ? 0 : 1);
    s += S.wave(x0, rowY[2], hh, bw / 2, bits, { color: C.field, width: 1.8 });
    for (let k = 0; k < 20; k++) s += S.span(x0 + k * bw, x0 + (k + 1) * bw, rowY[3], hh, 'b' + (k % 10), { color: C.dig, fill: k < 10 ? C.dig : 'none', size: 11.5 });
    s += S.dim(x0, x0 + 10 * bw, 26, 'one word: 8 ns', { color: C.mut, weight: 500, dy: 1 });
    s += S.dim(x0 + 10 * bw, x0 + 11 * bw, 208, '', { color: C.dig, head: 5 });
    s += S.text(x0 + 11 * bw + 8, 212.5, 'one bit: 0.8 ns, so 1.25 Gbit/s', { size: 12.5, weight: 600, color: C.dig });
    return s + S.close();
  }

  /* The block RAM example: a 3000 × 12 buffer covered with 18 Kbit blocks in three configurations (to scale). */
  function bramFig() {
    const W = 740, H = 338;
    let s = S.open(W, H, 'The 3000-word, 12-bit buffer of the example drawn to scale on three sets of 18 kilobit blocks. Three 4K by 4 blocks side by side are exactly 12 bits wide and 4096 words deep: 3 blocks, with 1096 words spare. Three 1K by 18 blocks stacked are 18 bits wide and 3072 words deep: 3 blocks, with 6 bits of every word unused. Four 2K by 9 blocks, two wide and two deep, are 18 bits wide and 4096 words deep: 4 blocks.');
    const kx = 6.4, ky = 190 / 4096, top = 90;
    const panel = (cx, title, w, d, colsN, rowsN, verdict, good) => {
      const tw = colsN * w * kx, th = rowsN * d * ky;
      const x = cx - tw / 2;
      let t = S.title(cx, 24, title) + S.note(cx, 42, colsN * rowsN + ' blocks: ' + colsN + ' wide, ' + rowsN + ' deep', { anchor: 'middle', color: good ? C.good : C.mut, weight: 600 });
      t += '<rect x="' + x + '" y="' + top + '" width="' + (12 * kx).toFixed(1) + '" height="' + (3000 * ky).toFixed(1) + '" style="fill:' + C.acc + ';fill-opacity:0.3"/>';
      for (let r = 0; r < rowsN; r++) for (let c = 0; c < colsN; c++) t += S.rect(x + c * w * kx, top + r * d * ky, w * kx, d * ky, { rx: 2, fill: 'none', color: C.dig, width: 1.8 });
      t += S.dim(x, x + tw, top - 12, colsN * w + ' bits', { color: C.mut, weight: 500, head: 6 });
      t += S.line([[x - 10, top], [x - 16, top], [x - 16, top + th], [x - 10, top + th]], { color: C.mut, width: 1.4 });
      t += S.text(x - 24, top + th / 2 + 4.5, rowsN * d + ' words', { size: 12.5, anchor: 'end', color: C.mut });
      t += S.note(cx, top + 190 + 26, verdict, { anchor: 'middle', size: 12 });
      return t;
    };
    s += panel(150, '4K × 4', 4, 4096, 3, 1, 'no unused width', true);
    s += panel(400, '1K × 18', 18, 1024, 1, 3, '6 bits of every word unused', true);
    s += panel(650, '2K × 9', 9, 2048, 2, 2, 'one block more', false);
    s += '<rect x="250" y="318" width="16" height="12" style="fill:' + C.acc + ';fill-opacity:0.3"/>' + S.note(273, 329, 'the buffer: 3000 words of 12 bits', { size: 12 });
    return s + S.close();
  }

  /* The data path of a DSP block: pre-adder, multiplier, accumulator. */
  function dspFig() {
    const W = 740, H = 262;
    let s = S.open(W, H, 'The data path of a DSP block, left to right. Inputs A and D, 18 bits each, enter a pre-adder. Its sum and the 18-bit input B enter a multiplier, which gives a 36-bit product. An adder adds the product to the fed-back value of the 48-bit register P and stores the result in P at each clock: P becomes P plus A plus D, times B. Dashed bars mark the optional pipeline registers between the stages.');
    const y = 112;
    const op = (x, sym) => S.circle(x, y, 21, { width: 2 }) + S.text(x, y + (sym === '×' ? 8 : 8), sym, { size: 24, anchor: 'middle', weight: 600 });
    const bus = (x, yy, n) => S.line([[x - 4, yy + 6], [x + 4, yy - 6]], { color: C.wire, width: 1.6 }) + S.text(x, yy - 10, String(n), { size: 12, anchor: 'middle', color: C.mut });
    const reg = (x, yy) => S.rect(x - 6, yy - 17, 12, 34, { rx: 3, fill: C.bg, color: C.mut, width: 1.6, dash: '4 3' });
    // inputs
    s += S.text(24, 72.5, 'A', { weight: 700, size: 14 }) + S.wire([[42, 68], [150, 68], [150, y - 21]]) + bus(64, 68, 18) + reg(104, 68);
    s += S.text(24, 160.5, 'D', { weight: 700, size: 14 }) + S.wire([[42, 156], [150, 156], [150, y + 21]]) + bus(64, 156, 18) + reg(104, 156);
    s += S.text(24, 226.5, 'B', { weight: 700, size: 14 }) + S.wire([[42, 222], [300, 222], [300, y + 21]]) + bus(64, 222, 18) + reg(104, 222);
    s += S.note(124, 240, 'for example a filter coefficient', { size: 12 });
    s += op(150, '+') + S.wire([[171, y], [279, y]]) + reg(226, y);
    s += op(300, '×') + S.wire([[321, y], [429, y]]) + bus(346, y, 36) + reg(384, y);
    s += op(450, '+') + S.wire([[471, y], [530, y]]);
    // P register and its feedback
    s += S.rect(530, y - 30, 70, 60, { rx: 5 }) + S.text(565, y + 1, 'P', { anchor: 'middle', weight: 700, size: 15 }) + S.note(565, y + 18, 'register', { anchor: 'middle', size: 12 });
    s += S.line([[530, y + 14], [538, y + 20], [530, y + 26]], { width: 1.8 });
    s += S.wire([[600, y], [640, y]]) + S.arrow(640, y, 716, y, { color: C.wire, width: 2 }) + bus(668, y, 48) + S.text(704, y - 12, 'P', { weight: 700, size: 14, anchor: 'middle' });
    s += S.wire([[640, y], [640, 36], [450, 36]]) + S.arrow(450, 36, 450, y - 21, { color: C.wire, width: 2 }) + S.dot(640, y);
    s += S.note(545, 28, 'the running total, fed back', { anchor: 'middle', size: 12 });
    // stage names
    s += S.text(150, 196, 'pre-adder', { anchor: 'middle', weight: 700, size: 12.5 }) + S.note(150, 212, 'A + D', { anchor: 'middle', size: 12 });
    s += S.text(326, 196, 'multiplier', { anchor: 'start', weight: 700, size: 12.5 }) + S.note(326, 212, '18 × 18 → 36 bits', { size: 12 });
    s += S.text(450, 164, 'accumulator', { anchor: 'middle', weight: 700, size: 12.5 }) + S.note(450, 180, '48 bits wide', { anchor: 'middle', size: 12 });
    s += reg(560, 232) + S.note(574, 236.5, 'optional pipeline register', { size: 12 });
    return s + S.close();
  }

  /* Gated clock against clock enable: the same enable signal, with a glitch, in both circuits. */
  function gatedFig() {
    const W = 750, H = 342;
    let s = S.open(W, H, 'The same enable signal used in two ways; it has a short glitch while the clock is high and is then properly high across one rising clock edge. Left, gated clock: an AND gate of the clock and the enable drives the counter clock, so the glitch becomes an extra, narrow clock pulse and the counter counts twice, from n to n plus 2. Right, clock enable: the counter keeps the plain clock and the enable goes to its clock-enable input, which is only looked at on rising clock edges, so the glitch is ignored and the counter counts once, from n to n plus 1.');
    const T = 4, t0 = 0, t1 = 20, hh = 20;
    const glitch = [6.8, 7.6], en = [9, 13];
    const panel = (px, gated) => {
      const x0 = px + 86;
      const X = (t) => x0 + (t / (t1 - t0)) * 262;
      const mid = px + 185;
      let t = S.title(mid, 24, gated ? 'Gated clock: avoid' : 'Clock enable: use', { color: gated ? C.bad : C.good });
      // circuit
      const ffx = px + 232, ffy = 58;
      const f = S.ff(ffx, ffy, 64, 62, { label: 'counter' });
      t += f.svg + S.arrow(f.q[0], f.q[1], f.q[0] + 40, f.q[1], { color: C.wire, width: 2 }) + S.text(f.q[0] + 22, f.q[1] - 8, 'count', { size: 12, anchor: 'middle', color: C.mut });
      if (gated) {
        const g = S.gate('and', px + 120, f.clk[1], { h: 30 });
        t += S.text(px + 84, g.ins[0][1] + 4.5, 'clk', { size: 12.5, weight: 700, anchor: 'end', color: C.field }) + S.line([[px + 90, g.ins[0][1]], g.ins[0]], { color: C.field, width: 1.8 });
        t += S.text(px + 84, g.ins[1][1] + 4.5, 'en', { size: 12.5, weight: 700, anchor: 'end', color: C.an }) + S.line([[px + 90, g.ins[1][1]], g.ins[1]], { color: C.an, width: 1.8 });
        t += g.svg + S.line([g.out, f.clk], { color: C.bad, width: 1.8 });
        t += S.text((g.out[0] + f.clk[0]) / 2, f.clk[1] - 8, 'clk_g', { size: 12, anchor: 'middle', color: C.bad, weight: 600 });
      } else {
        t += S.text(px + 150, f.clk[1] + 4.5, 'clk', { size: 12.5, weight: 700, anchor: 'end', color: C.field }) + S.line([[px + 156, f.clk[1]], f.clk], { color: C.field, width: 1.8 });
        t += S.text(px + 150, ffy + 34 + 4.5, 'en', { size: 12.5, weight: 700, anchor: 'end', color: C.an }) + S.line([[px + 156, ffy + 34], [ffx, ffy + 34]], { color: C.an, width: 1.8 });
        t += S.text(ffx + 7, ffy + 38.5, 'CE', { size: 12, weight: 600, color: C.an });
      }
      // waveforms
      const rows = gated ? ['clk', 'en', 'clk_g', 'count'] : ['clk', 'en', 'count'];
      const ry = (i) => 158 + i * 42;
      [2, 6, 10, 14, 18].forEach((e) => (t += S.line([[X(e), 150], [X(e), ry(rows.length - 2) + hh + 8]], { color: C.mut, width: 1, dash: '2 4' })));
      rows.forEach((n, i) => (t += S.text(x0 - 10, ry(i) + hh / 2 + 4.5, n, { size: 12.5, weight: 600, anchor: 'end', color: n === 'clk' ? C.field : n === 'en' ? C.an : n === 'clk_g' ? C.bad : C.ink })));
      t += S.clock(X, ry(0), hh, T, 2, t0, t1);
      t += S.sig(X, ry(1), hh, 0, glitch.concat(en), t0, t1, { color: C.an });
      t += S.text(X(6.3), ry(1) - 6, 'glitch', { size: 12, color: C.an, weight: 600 });
      if (gated) {
        t += S.sig(X, ry(2), hh, 0, [6.8, 7.6, 10, 12], t0, t1, { color: C.bad });
        t += S.span(X(0), X(6.8), ry(3), hh, 'n', { color: C.mut, textColor: C.ink }) + S.span(X(6.8), X(10), ry(3), hh, 'n+1', { color: C.bad, fill: C.bad, textColor: C.bad }) + S.span(X(10), X(20), ry(3), hh, 'n+2', { color: C.mut, textColor: C.ink });
        t += S.note(mid, ry(3) + hh + 26, 'the glitch is an extra clock pulse: two counts', { anchor: 'middle', color: C.bad, weight: 600 });
      } else {
        t += S.span(X(0), X(10), ry(2), hh, 'n', { color: C.mut, textColor: C.ink }) + S.span(X(10), X(20), ry(2), hh, 'n+1', { color: C.mut, textColor: C.ink });
        [2, 6, 10, 14, 18].forEach((e) => (t += S.dot(X(e), e === 10 ? ry(1) : ry(1) + hh, { color: e === 10 ? C.good : C.mut, r: 3.4 })));
        t += S.note(mid, ry(2) + hh + 26, 'en is read only at the rising edges (dots): one count', { anchor: 'middle', color: C.good, weight: 600 });
      }
      return t;
    };
    s += panel(0, true) + S.divider(375, 14, H - 14) + panel(375, false);
    return s + S.close();
  }

  /* The PLL of the worked example: one VCO, two output dividers; and the choice of the VCO frequency. */
  function pllFig() {
    const W = 750, H = 306;
    let s = S.open(W, H, 'The PLL of the example. The 25 megahertz input passes the input divider N equals 1 to the phase detector, charge pump and loop filter, which steer the VCO to 1000 megahertz. The feedback divider M equals 40 brings 1000 megahertz back down to 25 megahertz at the phase detector. Two output dividers follow the VCO: divide by 10 gives 100 megahertz for the logic, divide by 25 gives 40 megahertz for the display. Below, a frequency axis shows the allowed VCO range, 600 to 1200 megahertz, with the common multiples of 100 and 40 megahertz marked at 600, 800, 1000 and 1200; 1000 is the one chosen.');
    const y = 62, bh = 46;
    const blk = (x, w, t, sub, o) => S.block(x, y - bh / 2, w, bh, t, Object.assign({ sub, size: 13 }, o || {}));
    const f = (x, yy, t, o) => S.text(x, yy, t, Object.assign({ size: 12, anchor: 'middle', mono: true, weight: 600, color: C.acc }, o || {}));
    s += S.text(16, y - 4, 'crystal', { size: 12.5, weight: 600 }) + f(40, y + 14, '25 MHz');
    s += S.arrow(72, y, 96, y, { color: C.wire, width: 2 });
    s += blk(96, 64, '÷ N', 'N = 1');
    s += S.arrow(160, y, 222, y, { color: C.wire, width: 2 }) + f(191, y - 9, '25 MHz');
    s += blk(222, 136, 'phase detector', 'charge pump, filter');
    s += S.arrow(358, y, 392, y, { color: C.wire, width: 2 });
    s += blk(392, 96, 'VCO', '1000 MHz', { tint: C.acc });
    // outputs
    s += S.wire([[488, y], [520, y]]) + S.dot(520, y);
    s += S.wire([[520, y], [520, 34], [546, 34]]) + S.wire([[520, y], [520, 92], [546, 92]]);
    s += S.block(546, 16, 70, 36, '÷ 10', { size: 13 }) + S.arrow(616, 34, 650, 34, { color: C.wire, width: 2 }) + f(654, 30, '100 MHz', { anchor: 'start', color: C.good }) + S.note(654, 46, 'logic', { size: 12 });
    s += S.block(546, 74, 70, 36, '÷ 25', { size: 13 }) + S.arrow(616, 92, 650, 92, { color: C.wire, width: 2 }) + f(654, 88, '40 MHz', { anchor: 'start', color: C.good }) + S.note(654, 104, 'display', { size: 12 });
    // feedback
    s += S.wire([[504, y], [504, 150], [356, 150]]) + S.dot(504, y);
    s += S.block(292, 132, 64, 36, '÷ M', { size: 13 }) + S.note(324, 184, 'M = 40', { anchor: 'middle', size: 12 });
    s += S.wire([[292, 150], [250, 150]]) + S.arrow(250, 150, 250, y + bh / 2, { color: C.wire, width: 2 });
    s += f(430, 143, '1000 MHz') + f(228, 124, '25 MHz', { anchor: 'end' });
    // the choice of the VCO frequency
    const ax = 96, aw = 560, ay = 252;
    const X = (v) => ax + ((v - 500) / 800) * aw;
    s += S.rect(X(600), ay - 16, X(1200) - X(600), 16, { rx: 0, tint: C.good, width: 0.01, opacity: 0.2 });
    s += S.line([[ax, ay], [ax + aw, ay]], { width: 1.8 });
    for (let v = 500; v <= 1300; v += 100) s += S.line([[X(v), ay], [X(v), ay + 5]], { width: 1.6 }) + S.text(X(v), ay + 20, String(v), { size: 12, anchor: 'middle', color: C.mut });
    s += S.note(ax + aw + 22, ay + 20, 'MHz', { size: 12 });
    s += S.text(X(600) + 6, ay - 22, 'allowed VCO range: 600 to 1200 MHz', { size: 12.5, weight: 600, color: C.good });
    [600, 800, 1000, 1200].forEach((v) => {
      const pick = v === 1000;
      s += S.circle(X(v), ay, pick ? 6.5 : 5, { fill: pick ? C.acc : C.bg, color: C.acc, width: 2 });
    });
    s += S.text(X(1000), ay - 22, 'chosen', { size: 12.5, weight: 700, anchor: 'middle', color: C.acc });
    s += S.note(ax + aw / 2, ay + 44, 'circles: the multiples of 200 MHz, which divide exactly into both 100 MHz and 40 MHz', { anchor: 'middle', size: 12 });
    s += S.text(16, ay - 4, 'f_{VCO}', { weight: 700 });
    return s + S.close();
  }

  /* Power-up of an SRAM FPGA as a time line: what the chip does, its user pins and DONE. */
  function configFig(given) { // given: without the loading time that the worked example finds
    const W = 740, H = 280;
    let s = S.open(W, H, given
      ? 'Power-up of an SRAM-based FPGA on a time axis that is not to scale. The supply rises. The FPGA first clears its configuration memory, then loads the bitstream from the flash, then checks the CRC and starts up. During all of that the user I/O pins are held inactive and the DONE pin is low. At the end DONE goes high, the pins are driven by the design, and the design runs.'
      : 'Power-up of an SRAM-based FPGA on a time axis that is not to scale. The supply rises. The FPGA first clears its configuration memory, then loads the bitstream from the flash, which takes 0.16 seconds in the example, then checks the CRC and starts up. During all of that the user I/O pins are held inactive and the DONE pin is low. At the end DONE goes high, the pins are driven by the design, and the design runs.');
    const x0 = 150, x1 = 720, hh = 24;
    const ph = [[x0 + 40, 'clear'], [x0 + 100, 'load the bitstream'], [x0 + 324, 'CRC'], [x0 + 374, 'start'], [x0 + 428, 'design runs']];
    const rowY = [34, 84, 162, 212];
    ['supply', 'the FPGA', 'user I/O pins', 'DONE'].forEach((n, i) => (s += S.text(x0 - 12, rowY[i] + hh / 2 + 4.5, n, { size: 12.5, weight: 600, anchor: 'end' })));
    // supply ramp
    s += S.line([[x0, rowY[0] + hh], [x0 + 12, rowY[0] + hh], [x0 + 40, rowY[0]], [x1, rowY[0]]], { color: 'var(--c-pos)', width: 2.2 });
    // phases
    s += S.line([[x0, rowY[1] + hh / 2], [ph[0][0], rowY[1] + hh / 2]], { color: C.mut, width: 1.8 });
    ph.forEach(([x, name], i) => {
      const xe = i < ph.length - 1 ? ph[i + 1][0] : x1;
      const last = i === ph.length - 1;
      s += S.span(x, xe, rowY[1], hh, name, { color: last ? C.good : C.acc, fill: last ? C.good : C.acc, textColor: last ? C.good : C.ink, size: 12, plain: true });
    });
    if (!given) s += S.dim(ph[1][0], ph[2][0], rowY[1] + hh + 14, '0.16 s in the example (32 Mbit at 200 Mbit/s)', { below: true, color: C.mut, weight: 500, size: 12 });
    // pins and DONE
    const xd = ph[4][0];
    s += S.span(x0, xd, rowY[2], hh, null) + S.text((x0 + xd) / 2, rowY[2] + hh / 2 + 4.5, 'held inactive', { size: 12, anchor: 'middle', weight: 600 });
    s += S.span(xd, x1, rowY[2], hh, 'driven by the design', { color: C.good, fill: C.good, textColor: C.good, size: 12, plain: true });
    s += S.line([[x0, rowY[3] + hh], [xd, rowY[3] + hh], [xd, rowY[3]], [x1, rowY[3]]], { color: C.good, width: 2.4 });
    s += S.line([[xd, 26], [xd, rowY[3] + hh + 8]], { color: C.mut, width: 1, dash: '2 4' });
    s += S.arrow(x0, 264, x1, 264, { color: C.mut, width: 1.4, head: 7 }) + S.note(x0 + 6, 257, 'time (not to scale)', { size: 12 });
    return s + S.close();
  }

  /* Total cost of the ASIC and of the FPGA against the number of units (the numbers of the worked example). */
  function costFig() {
    const W = 700, H = 330;
    const asic = (n) => 2e6 + 3 * n, fpga = (n) => 5e4 + 40 * n;
    const nx = (2e6 - 5e4) / (40 - 3); // break-even volume
    let s = S.open(W, H, 'Total cost against the number of units, from 0 to 100,000. The FPGA line starts at 50,000 dollars and rises steeply, 40 dollars per unit, to 4.05 million dollars at 100,000 units. The ASIC line starts at 2 million dollars and rises slowly, 3 dollars per unit. The lines cross at about 52,700 units and 2.16 million dollars: to the left the FPGA is cheaper, to the right the ASIC.');
    const px = 86, py = 30, pw = 560, phh = 236;
    const X = (n) => px + (n / 1e5) * pw, Y = (c) => py + phh - (c / 4.5e6) * phh;
    s += S.rect(px, py, X(nx) - px, phh, { rx: 0, tint: C.dig, width: 0.01, opacity: 0.07 });
    s += S.rect(X(nx), py, px + pw - X(nx), phh, { rx: 0, tint: C.an, width: 0.01, opacity: 0.07 });
    s += S.axes({ x: px, y: py, w: pw, h: phh, X, Y, xt: [0, 20000, 40000, 60000, 80000, 100000].map((v) => [v, v ? v / 1000 + ',000' : '0']), yt: [0, 1e6, 2e6, 3e6, 4e6].map((v) => [v, v ? '$' + v / 1e6 + 'M' : '$0']), xl: 'units made', yl: 'total cost' });
    s += S.line([[X(0), Y(fpga(0))], [X(1e5), Y(fpga(1e5))]], { color: C.dig, width: 2.6 });
    s += S.line([[X(0), Y(asic(0))], [X(1e5), Y(asic(1e5))]], { color: C.an, width: 2.6 });
    s += S.line([[X(nx), Y(asic(nx))], [X(nx), py + phh]], { color: C.mut, width: 1.4, dash: '4 4' });
    s += S.circle(X(nx), Y(asic(nx)), 5, { fill: C.bg, width: 2 });
    s += S.text(X(nx) + 10, Y(asic(nx)) + 22, 'break-even: about 52,700 units', { size: 12.5, weight: 700 });
    s += S.text(X(8000), Y(asic(8000)) - 10, 'ASIC: $2,000,000 + $3 per unit', { size: 12.5, weight: 600, color: C.an });
    s += S.text(X(64000), Y(fpga(64000)) - 2, 'FPGA: $50,000 + $40 per unit', { size: 12.5, weight: 600, color: C.dig, anchor: 'end' });
    s += S.text((px + X(nx)) / 2, py + phh - 12, 'FPGA cheaper', { anchor: 'middle', size: 12.5, weight: 700, color: C.dig });
    s += S.text((X(nx) + px + pw) / 2, py + phh - 12, 'ASIC cheaper', { anchor: 'middle', size: 12.5, weight: 700, color: C.an });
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
        svg: leFig(),
        caption: 'One logic element (simplified). Follow a signal from the inputs to the routing: the LUT computes any function of up to six inputs, the first multiplexer picks that or the sum from the carry logic, and the output multiplexer picks the value before or after the flip-flop. The small squares are configuration bits: they hold the LUT contents and set the multiplexers.',
      },
      { type: 'text', md: '### The carry chain' },
      {
        type: 'text',
        md:
          'An adder built from LUTs alone would pass the carry from bit to bit through a LUT **and the general routing** each time — the [ripple-carry adder](#lesson-fast-adders) at its slowest. So FPGAs add a dedicated [[Carry chain|carry chain]]: a vertical line of carry multiplexers that runs straight from each element to the one above it, with no switches in between.\n\n' +
          'The LUT in each bit computes the **propagate** signal $P_i = A_i \\oplus B_i$; the carry multiplexer passes $C_{in}$ on when $P_i = 1$ and generates a new carry from $A_i$ when $P_i = 0$; the XOR gate forms the sum $S_i = P_i \\oplus C_i$. One bit of carry costs only tens of picoseconds, so a 32-bit add fits comfortably in a few nanoseconds. Synthesis uses the chain automatically for `+`, `-`, comparisons and counters.',
      },
      {
        type: 'figure',
        svg: carryFig(),
        caption: 'Three bits of an adder, built both ways (the delays are those of the example below). Left: each LUT only computes its propagate signal, all of them at the same time, and the carry itself climbs a dedicated column of multiplexers with nothing but wire between them. Right: without that column every carry leaves its LUT through the routing switches before it reaches the next bit.',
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
      {
        type: 'figure',
        svg: sliceFig(),
        caption: 'One slice (simplified). The carry chain runs straight up through the four elements, and one set of clock, clock-enable and set/reset wires serves all four flip-flops, which is why registers with different control signals cannot share a slice.',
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
        svg: routingFig(),
        caption: 'Left: routing fabric (simplified, two tracks per channel). A net leaves one CLB through a connection box, hops through switch boxes and enters another CLB. Right: each of those hops is a pass transistor switched by one configuration bit, and it adds its resistance and capacitance to the path.',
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
        type: 'figure',
        svg: ioStdFig(),
        caption: 'The first and the third row of the table, carrying the same eight bits on the same voltage scale. The differential pair moves about a tenth as far, which is one reason it can switch so much faster; and noise that reaches both wires alike does not change their difference.',
      },
      {
        type: 'text',
        md:
          'Each I/O block also contains **input and output flip-flops**. Using them puts the register right at the pin, so the delay between pin and register is short and the same on every build — essential for meeting the timing of an external chip. Options for drive strength, slew rate, pull-up resistors and on-chip termination complete the picture.',
      },
      {
        type: 'figure',
        svg: iobFig(),
        caption: 'One I/O block (simplified). The output driver can be switched off, which turns the pin into an input; all three signals have a flip-flop right at the pin. The small squares are settings made by the bitstream.',
      },
      {
        type: 'text',
        md:
          '**DDR I/O.** To move data faster without a faster clock, an I/O block can send or receive a bit on **both** clock edges: [[DDR I/O]] uses two flip-flops, one clocked on each edge, and a multiplexer (or two input flip-flops) at the pin. A 200 MHz clock then carries 400 Mbit/s per pin.',
      },
      {
        type: 'figure',
        svg: ddrFig(),
        caption: 'A DDR output. One flip-flop loads a bit on every rising edge, the other on every falling edge, and the clock itself switches the multiplexer between them: the pin changes on every clock edge, so each clock period carries two bits.',
      },
      {
        type: 'text',
        md:
          '**SerDes.** For gigabits per second, a [[SerDes]] (serializer/deserializer) takes a wide word at a modest internal clock and shifts it out one bit at a time at a much higher rate — for example 10 bits at 125 MHz become a 1.25 Gbit/s serial stream — and does the reverse on the receiving side, recovering the clock from the data itself. Dedicated transceivers reach tens of Gbit/s per lane.',
      },
      {
        type: 'figure',
        svg: serdesFig(),
        caption: 'The serializer of the text on a time axis. Each 10-bit word is held for one 8 ns period of the word clock; in the same 8 ns the single output wire carries its ten bits one after another.',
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
        solved: {
          svg: bramFig(),
          caption: 'The three best candidates of the example, drawn to scale: each outlined rectangle is one 18 Kbit block and the shaded area is the 3000 × 12 buffer. A shape wastes blocks when the buffer leaves much of them empty.',
        },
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
        type: 'figure',
        svg: dspFig(),
        caption: 'The data path of a DSP block (simplified), with the widths used in the text. The slashes give the number of bits; each dashed bar is a pipeline register that can be switched on.',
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
        type: 'figure',
        svg: clockTreeFig(),
        caption: 'Sixteen flip-flops, clocked two ways. In the balanced tree every path from the buffer to a flip-flop has the same length, so the edge arrives everywhere together. A clock that travels on ordinary routing reaches near flip-flops early and far ones late; the strips under the drawings show the arrival times, computed from the wire lengths drawn.',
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
        type: 'figure',
        svg: gatedFig(),
        caption: 'The same enable signal in both circuits: it glitches once while the clock is high, then is properly high across one rising edge. The AND gate passes the glitch on as an extra clock pulse, so the counter counts twice. The clock-enable input is only looked at on the rising edges, so the glitch does nothing.',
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
        solved: {
          svg: pllFig(),
          caption: 'The PLL of the example with its frequencies. Both output dividers hang on the same VCO, so the VCO frequency has to be a multiple of both outputs and lie inside the allowed range. That leaves four candidates, and the example picks 1000 MHz.',
        },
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
        figure: {
          svg: configFig(true),
          caption: 'Power-up as a time line. Until DONE goes high the user pins are held inactive, so for that long the circuits around the FPGA get no signals from it.',
        },
        solved: {
          svg: configFig(),
          caption: 'The same time line with the loading time: the circuits around the FPGA wait at least 0.16 s for its pins.',
        },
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
        solved: {
          svg: costFig(),
          caption: 'The two cost lines of the example. The FPGA starts almost at zero but climbs steeply; the ASIC starts two million dollars up and climbs slowly. They cross at the break-even volume.',
        },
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
