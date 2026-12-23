/* Sequential logic — lesson: Registers and shift registers */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.regKit.fig;
  const S = F.S;
  const C = F.C;

  /* One bit of a register with load enable: a multiplexer in front of D, next to the gated clock that should be avoided. */
  function loadEnableSvg() {
    const W = 740, H = 286;
    let s = '';
    s += F.title(190, 26, 'Load enable with a multiplexer', { color: C.good }) + F.title(562, 26, 'Gated clock: avoid', { color: C.bad }) + F.divider(384, 14, 384, H - 14);
    // left: the right way
    const m = F.mux(112, 90, { n: 2, w: 44, h: 80 });
    const f = F.stage(214, m.out[1] - 19, { w: 66, h: 72, name: 'FF_i' });
    s += S.wire([m.out, f.d]) + S.wire([[52, m.ins[1][1]], m.ins[1]]) + F.name(46, m.ins[1][1] + 5, 'IN_i', { anchor: 'end', size: 15.5 });
    s += S.wire([f.q, [306, f.q[1]], [306, 64], [84, 64], [84, m.ins[0][1]], m.ins[0]], { color: C.dig, width: 2.2 }) + S.dot(306, f.q[1], { color: C.dig });
    s += S.wire([[306, f.q[1]], [330, f.q[1]]]) + S.fx(336, f.q[1] + 5, 'Q_i', { size: 16 });
    s += S.head(250, 64, Math.PI, { color: C.dig }) + F.t(84, 56, 'keep the old bit', { size: 12.5, color: C.dig });
    const sel = m.sel(0.5);
    s += S.wire([sel, [sel[0], 208]]) + F.name(sel[0], 225, 'LD', { anchor: 'middle' });
    s += S.wire([[196, 208], [196, f.clk[1]], f.clk], { color: C.muted }) + F.name(196, 225, 'CLK', { anchor: 'middle', color: C.muted });
    s += m.svg + f.svg;
    s += F.note(190, 252, 'LD = 1 takes the new bit, LD = 0 stores the old one again;') + F.note(190, 270, 'every clock edge reaches the flip-flop on time');
    // right: gated clock
    const f2 = F.stage(590, m.out[1] - 19, { w: 66, h: 72, name: 'FF_i' });
    const a = S.gate('and', 486, f2.clk[1], { h: 38, color: C.bad });
    s += S.wire([[442, f2.d[1]], f2.d]) + F.name(436, f2.d[1] + 5, 'IN_i', { anchor: 'end', size: 15.5 });
    s += S.wire([f2.q, [680, f2.q[1]]]) + S.fx(686, f2.q[1] + 5, 'Q_i', { size: 16 });
    s += S.wire([[442, a.ins[0][1]], a.ins[0]]) + S.wire([[442, a.ins[1][1]], a.ins[1]]) + S.wire([a.out, f2.clk], { color: C.bad, width: 2.2 });
    s += F.name(436, a.ins[0][1] + 4, 'CLK', { anchor: 'end', color: C.muted }) + F.name(436, a.ins[1][1] + 6, 'LD', { anchor: 'end' });
    s += a.svg + f2.svg;
    s += F.t(562, 234, 'the gate delays this flip-flop’s clock (skew)', { size: 12.5, color: C.bad, anchor: 'middle' });
    s += F.t(562, 252, 'and LD changing while CLK = 1 makes', { size: 12.5, color: C.bad, anchor: 'middle' }) + F.t(562, 270, 'edges where the clock has none', { size: 12.5, color: C.bad, anchor: 'middle' });
    return F.fig(W, H, 'Left: one bit of a register with load enable. A 2-to-1 multiplexer in front of the D input passes the new bit IN when LD is 1 and the flip-flop’s own output Q when LD is 0; the clock goes straight to the flip-flop. Right: the same bit with the clock gated by an AND gate of CLK and LD, which delays the clock and can make false edges; this should be avoided.', s);
  }

  /* What the AND gate in the clock line does when LD changes while the clock is high. */
  function gatedClockSvg() {
    const W = 720, H = 258;
    let s = '';
    const clk = [[0, 0]];
    for (let k = 0; k < 5; k++) clk.push([1 + 2 * k, 1], [2 + 2 * k, 0]);
    const rows = [
      { name: 'CLK', ev: clk, color: C.ink, h: 46 },
      { name: 'LD', ev: [[0, 0], [3.5, 1], [7.6, 0]], color: C.good, h: 46 },
      { name: '', ev: [[0, 0], [3.5, 1], [4, 0], [5, 1], [6, 0], [7, 1], [7.6, 0]], color: C.bad, width: 2.8, h: 54 },
    ];
    const tm = F.timing(150, 40, rows, { sw: 52, T: 10.4, amp: 20 });
    s += tm.band(3.5, 4, { i0: 2, i1: 2, color: C.bad, opacity: 0.14 }) + tm.band(7, 7.6, { i0: 2, i1: 2, color: C.bad, opacity: 0.14 });
    for (let k = 0; k < 5; k++) s += tm.guide(1 + 2 * k, 0, 2, { color: C.line, dash: '3 4' });
    s += tm.guide(3.5, 1, 2, { color: C.bad }) + tm.guide(7.6, 1, 2, { color: C.bad });
    s += tm.svg;
    for (let k = 0; k < 5; k++) s += tm.edge(0, 1 + 2 * k);
    s += tm.edge(2, 3.5, { color: C.bad }) + tm.edge(2, 5, { color: C.bad }) + tm.edge(2, 7, { color: C.bad });
    s += S.text(138, tm.mid(2) - 2, 'CLK · LD', { anchor: 'end', color: C.bad, size: 13, weight: 700 }) + F.note(138, tm.mid(2) + 15, 'gated clock', { size: 12.5, anchor: 'end' });
    s += F.t(tm.X(3.5), 212, 'an edge between two clock edges:', { size: 12.5, color: C.bad, anchor: 'middle' }) + F.t(tm.X(3.5), 229, 'the register loads at the wrong time', { size: 12.5, color: C.bad, anchor: 'middle' });
    s += F.t(tm.X(8), 212, 'a pulse cut short: it may be', { size: 12.5, color: C.bad, anchor: 'middle' }) + F.t(tm.X(8), 229, 'too narrow for the flip-flop', { size: 12.5, color: C.bad, anchor: 'middle' });
    s += F.note(W / 2, 250, 'dotted: the real clock edges, the only moments at which a synchronous register should change', { size: 12.5 });
    return F.fig(W, H, 'Timing diagram of a gated clock. The clock CLK has five regular rising edges. LD rises in the middle of the second clock pulse and falls in the middle of the fourth. The gated clock, CLK AND LD, therefore gets a short pulse with a rising edge between two real clock edges, one normal pulse, and one pulse that is cut short.', s);
  }

  /* The four ways to use a shift register: which ends are serial and which are parallel. */
  function kindsSvg() {
    const W = 760, H = 262;
    let s = '';
    const kinds = [
      ['SISO', 'serial in, serial out', 1, 0, 1, 0, 'a delay of n clocks'],
      ['SIPO', 'serial in, parallel out', 1, 0, 0, 1, 'serial data becomes a word'],
      ['PISO', 'parallel in, serial out', 0, 1, 1, 0, 'a word goes out bit by bit'],
      ['PIPO', 'parallel in, parallel out', 0, 1, 0, 1, 'a plain register'],
    ];
    const cw = 26, yc = 110, hc = 30;
    kinds.forEach(([name, sub, si, pi, so, po, use], k) => {
      const cx = 95 + k * 190;
      if (k) s += F.divider(cx - 95, 14, cx - 95, H - 44);
      s += F.title(cx, 28, name) + F.note(cx, 46, sub, { size: 12.5 });
      const r = F.bits(cx - 2 * cw, yc, ['', '', '', ''], { w: cw, h: hc });
      s += r.svg;
      if (si) s += S.arrow(cx - 2 * cw - 34, yc + hc / 2, cx - 2 * cw - 3, yc + hc / 2, { color: C.ana, width: 2.2 });
      if (so) s += S.arrow(cx + 2 * cw + 3, yc + hc / 2, cx + 2 * cw + 34, yc + hc / 2, { color: C.ana, width: 2.2 });
      // inside: the bits move along when the register shifts
      if (si || so) s += S.arrow(cx - 2 * cw + 8, yc + hc / 2, cx + 2 * cw - 8, yc + hc / 2, { color: C.muted, width: 1.4, head: 6, dash: '3 3' });
      r.cx.forEach((x) => {
        if (pi) s += S.arrow(x, yc - 30, x, yc - 3, { color: C.acc, width: 2 });
        if (po) s += S.arrow(x, yc + hc + 3, x, yc + hc + 30, { color: C.acc, width: 2 });
      });
      s += F.note(cx, 190, use, { size: 12.5 });
    });
    s += F.t(W / 2 - 150, 240, 'orange: one bit per clock', { size: 12.5, color: C.ana, anchor: 'middle' }) + F.t(W / 2 + 130, 240, 'blue: all n bits at the same edge', { size: 12.5, color: C.acc, anchor: 'middle' });
    return F.fig(W, H, 'Four panels, each a row of four register stages. SISO: one arrow enters at the left end and one leaves at the right end. SIPO: one arrow enters at the left end and four arrows leave downward, one from each stage. PISO: four arrows enter from above and one arrow leaves at the right end. PIPO: four arrows enter from above and four leave downward.', s);
  }

  /* The worked example as given: a cleared 4-bit shift register and the four bits waiting at its serial input. */
  function clockInSvg() {
    const W = 740, H = 208;
    let s = '';
    const ch = F.chain(242, 56, 4, { pitch: 118, names: ['Q_3', 'Q_2', 'Q_1', 'Q_0'], vals: ['0', '0', '0', '0'] });
    const q = F.bits(44, ch.st[0].d[1] - 16, ['1', '1', '0', '1'], { w: 30, h: 32, tint: (i) => (i === 3 ? C.ana : C.dig) });
    s += S.arrow(q.x1 + 4, ch.st[0].d[1], ch.st[0].d[0] - 2, ch.st[0].d[1], { color: C.wire, width: 2.2 });
    s += q.svg + ch.svg;
    ['4th', '3rd', '2nd', '1st'].forEach((t, i) => (s += F.note(q.cx[i], q.y + q.h + 17, t, { size: 12, color: i === 3 ? C.ana : C.muted })));
    s += F.t(q.x0, q.y - 12, 'serial input', { size: 13 });
    const last = ch.st[3];
    s += S.wire([last.q, [last.q[0] + 26, last.q[1]]]) + F.note(last.q[0] + 4, last.q[1] + 22, 'serial', { anchor: 'start', size: 12 }) + F.note(last.q[0] + 4, last.q[1] + 37, 'out', { anchor: 'start', size: 12 });
    s += F.note(W / 2 + 40, 196, 'cleared to 0000; one waiting bit moves in at each rising clock edge', { size: 12.5 });
    return F.fig(W, H, 'A 4-bit shift register of four D flip-flops Q3 to Q0 in a row on one clock, each output wired to the next D input. All four hold 0. At the serial input on the left four bits wait in a row: the first to arrive is 1, the second 0, the third 1 and the fourth 1.', s);
  }

  /* The same example solved: the register after each of the four edges. */
  function clockInSolvedSvg() {
    const W = 720, H = 278;
    let s = '';
    const ins = ['', '1', '0', '1', '1'];
    const st = ['0000', '1000', '0100', '1010', '1101'];
    const cw = 44, x0 = 270, y0 = 52, dy = 42;
    ['Q_3', 'Q_2', 'Q_1', 'Q_0'].forEach((n, i) => (s += S.fx(x0 + i * cw + cw / 2, 40, n, { anchor: 'middle', size: 16 })));
    s += F.note(196, 38, 'bit that enters', { size: 12.5 });
    st.forEach((bits, r) => {
      const y = y0 + r * dy;
      // a cell holds a bit of the stream when it has been clocked in: stream bit number r - i (1-based) sits in stage i
      const row = F.bits(x0, y, bits, { w: cw, h: 32, tint: (i) => (r - i === 1 ? C.ana : r - i > 1 ? C.dig : null), color: (i) => (r - i >= 1 ? null : C.muted) });
      s += row.svg + F.note(60, y + 21, r ? 'after edge ' + r : 'cleared', { anchor: 'start', size: 13, color: C.ink });
      if (r) {
        s += F.bits(180, y, ins[r], { w: 32, h: 32, tint: () => (r === 1 ? C.ana : C.dig) }).svg + S.arrow(216, y + 16, x0 - 4, y + 16, { color: C.wire, width: 1.8 });
        // every stored bit came from the stage to its left one row above
        for (let i = 1; i < 4; i++) s += S.arrow(x0 + (i - 1) * cw + cw / 2 + 12, y - dy + 33, x0 + i * cw + cw / 2 - 12, y - 1, { color: r - i === 1 ? C.ana : C.line, width: 1.4, head: 6 });
      }
    });
    const xr = x0 + 4 * cw + 30;
    s += F.t(xr, y0 + dy + 14, 'the first bit (orange)', { color: C.ana }) + F.t(xr, y0 + dy + 32, 'moves one stage per edge', { color: C.ana });
    s += F.note(xr, y0 + 4 * dy + 14, 'after 4 edges: 1101', { anchor: 'start', size: 13, color: C.ink }) + F.note(xr, y0 + 4 * dy + 32, 'the first bit is at the far end', { anchor: 'start', size: 12.5 });
    return F.fig(W, H, 'The contents of the shift register row by row: cleared 0000; after edge 1, 1000; after edge 2, 0100; after edge 3, 1010; after edge 4, 1101. At each edge the waiting serial bit enters Q3 and every stored bit moves one stage to the right. The first bit that entered is followed in orange: it is in Q3 after edge 1, Q2 after edge 2, Q1 after edge 3 and Q0 after edge 4.', s);
  }

  /* One stage of a universal shift register: a 4-to-1 multiplexer in front of the flip-flop. */
  function uniStageSvg() {
    const W = 750, H = 296;
    let s = '';
    const m = F.mux(372, 62, { n: 4, w: 56, h: 148, labels: ['00', '01', '10', '11'], pad: 14 });
    const f = F.stage(494, m.out[1] - 19, { w: 68, h: 74, name: 'FF_i' });
    const xq = f.q[0] + 28;
    const rowsIn = [
      ['hold', 'its own output', null],
      ['shift right', 'from the left neighbor', 'Q_{i+1}'],
      ['shift left', 'from the right neighbor', 'Q_{i−1}'],
      ['parallel load', 'the data input', 'D_i'],
    ];
    rowsIn.forEach(([op, from, nm], k) => {
      const y = m.ins[k][1];
      s += F.t(24, y + 4.5, op, { color: k ? C.ink : C.dig }) + F.note(118, y + 4.5, from, { anchor: 'start', size: 12.5, color: k ? C.muted : C.dig });
      if (nm) s += S.wire([[334, y], m.ins[k]]) + S.fx(328, y + 5, nm, { anchor: 'end', size: 16 });
    });
    s += S.wire([f.q, [xq, f.q[1]], [xq, 36], [344, 36], [344, m.ins[0][1]], m.ins[0]], { color: C.dig, width: 2.2 }) + S.dot(xq, f.q[1], { color: C.dig }) + S.head(460, 36, Math.PI, { color: C.dig });
    s += S.wire([m.out, f.d]) + S.wire([[xq, f.q[1]], [xq + 30, f.q[1]]]) + S.fx(xq + 36, f.q[1] + 5, 'Q_i', { size: 16 });
    s += F.note(xq + 12, f.q[1] + 30, 'and on to the', { anchor: 'start', size: 12.5 }) + F.note(xq + 12, f.q[1] + 47, 'two neighbors', { anchor: 'start', size: 12.5 });
    const sel = m.sel(0.5);
    s += S.wire([sel, [sel[0], 248]], { color: C.ana, width: 3 }) + S.line(sel[0] - 6, 236, sel[0] + 6, 228, { color: C.ana, width: 1.6 }) + S.text(sel[0] + 12, 237, '2', { size: 12, weight: 700, color: C.ana, raw: true });
    s += S.fx(sel[0], 270, 'S_1S_0', { anchor: 'middle', size: 16, color: C.ana });
    s += F.t(sel[0] - 30, 268, 'the same two select lines go to every stage', { size: 12.5, color: C.ana, anchor: 'end' });
    s += S.wire([[f.clk[0] - 22, 248], [f.clk[0] - 22, f.clk[1]], f.clk], { color: C.muted }) + F.name(f.clk[0] - 22, 268, 'CLK', { anchor: 'middle', color: C.muted });
    s += m.svg + f.svg;
    s += F.note(24, 36, 'what the multiplexer passes to D', { anchor: 'start', size: 12.5 });
    return F.fig(W, H, 'One stage of a universal shift register: a 4-to-1 multiplexer feeds the D input of flip-flop i. Its input 00 is the flip-flop’s own output Q i (hold), input 01 is Q i+1 from the left neighbor (shift right), input 10 is Q i−1 from the right neighbor (shift left) and input 11 is the data input D i (parallel load). The two select lines S1 S0 are shared by all stages, and the clock goes straight to the flip-flop.', s);
  }

  /* The serial link of the worked example as given. */
  function spiSvg() {
    const W = 720, H = 178;
    let s = '';
    const a = F.block(60, 36, 200, 104, { title: ['temperature sensor', '16-bit PISO register'], titleSize: 13 });
    const b = F.block(460, 36, 200, 104, { title: ['microcontroller', '16-bit SIPO register'], titleSize: 13 });
    s += a.svg + b.svg;
    s += S.arrow(260, 66, 458, 66, { color: C.ana, width: 2.4 }) + F.t(360, 56, 'data: one wire, 1 bit per clock', { size: 12.5, color: C.ana, anchor: 'middle' });
    s += S.arrow(460, 112, 262, 112, { color: C.muted, width: 2.2 }) + F.t(360, 132, 'shift clock: 2 MHz', { size: 13, anchor: 'middle' });
    s += F.note(W / 2, 166, 'one reading = 16 bits', { size: 12.5 });
    return F.fig(W, H, 'A temperature sensor with a 16-bit parallel-in, serial-out register sends its reading over one data wire to a microcontroller with a 16-bit serial-in, parallel-out register. A shift clock of 2 megahertz from the microcontroller clocks both; one reading is 16 bits.', s);
  }

  /* The reading on a time axis: 16 clock periods of 0.5 µs. */
  function spiSolvedSvg() {
    const W = 740, H = 216;
    let s = '';
    const sw = 39, x0 = 70;
    const rows = [
      { name: 'CLK', ev: F.clock(16, { t0: 0.5 }), color: C.ink, h: 40 },
      { name: 'bit', bus: Array.from({ length: 16 }, (_, k) => [k, k + 1, String(15 - k), { fill: C.ana, opacity: 0.14, color: C.ana, stroke: C.ana, size: 12.5 }]), h: 36 },
    ];
    const tm = F.timing(x0, 56, rows, { sw, T: 16, amp: 16, nameSize: 13.5 });
    s += tm.svg;
    s += F.dim(tm.X(0.5), tm.X(1.5), 50, '', { color: C.acc }) + F.t(tm.X(1.5) + 8, 46, 'one clock period = 1 / 2 MHz = 0.5 µs = one bit', { color: C.acc });
    const ax = F.axis(x0, x0 + 16 * sw, 144, 0, 8, 1, { unit: 'µs' });
    s += ax.svg;
    s += F.dim(tm.X(0), tm.X(16), 184, '', { color: C.acc }) + F.t(tm.X(8), 205, '16 bits × 0.5 µs = 8 µs per reading, so at most 1 / 8 µs = 125,000 readings per second', { anchor: 'middle', color: C.acc });
    return F.fig(W, H, 'Timing of one reading. The 2 megahertz clock has a period of 0.5 microseconds and each clock period carries one bit, numbered 15 down to 0. Sixteen periods take 8 microseconds on the time axis, so at most 125,000 readings fit into one second.', s);
  }

  /* Ring counter and Johnson counter: the feedback and the state sequences, with the decoding of the Johnson states. */
  function ringJohnsonSvg() {
    const W = 760, H = 340;
    let s = '';
    s += F.title(180, 26, 'Ring counter: 4 flip-flops, 4 states') + F.title(570, 26, 'Johnson counter: 4 flip-flops, 8 states') + F.divider(372, 14, 372, H - 14);
    const loop = (x0, inv) => {
      const bw = 46, bh = 30, pitch = 66, y = 50;
      for (let i = 0; i < 4; i++) {
        const x = x0 + i * pitch;
        s += F.box(x, y, bw, bh, { rx: 4 }) + S.fx(x + bw / 2, y + 20, 'Q_' + (3 - i), { anchor: 'middle', size: 16 });
        if (i < 3) s += S.arrow(x + bw, y + bh / 2, x + pitch, y + bh / 2, { color: C.wire, width: 2, head: 7 });
      }
      const xr = x0 + 3 * pitch + bw, yb = y + bh + 24;
      const col = inv ? C.ana : C.acc;
      if (inv) {
        const g = F.gateLeft('not', x0 + 150, yb, { h: 22, color: col });
        s += S.wire([[xr, y + bh / 2], [xr + 16, y + bh / 2], [xr + 16, yb], g.ins[0]], { color: col, width: 2.2 }) + g.svg;
        s += S.wire([g.out, [x0 - 16, yb], [x0 - 16, y + bh / 2]], { color: col, width: 2.2 });
        s += F.t(x0 + 3 * pitch / 2 + bw / 2, yb + 24, 'inverted on the way back', { size: 12.5, color: col, anchor: 'middle' });
      } else {
        s += S.wire([[xr, y + bh / 2], [xr + 16, y + bh / 2], [xr + 16, yb], [x0 - 16, yb], [x0 - 16, y + bh / 2]], { color: col, width: 2.2 });
        s += F.t(x0 + 3 * pitch / 2 + bw / 2, yb + 18, 'straight back to the input', { size: 12.5, color: col, anchor: 'middle' });
      }
      s += S.arrow(x0 - 16, y + bh / 2, x0 - 1, y + bh / 2, { color: col, width: 2.2, head: 7 });
    };
    loop(70, false);
    loop(430, true);
    // ring states
    const y0 = 148, dy = 36;
    ['1000', '0100', '0010', '0001'].forEach((b, r) => {
      const row = F.bits(96, y0 + r * dy, b, { w: 30, h: 30, tint: (i, v) => (v === '1' ? C.acc : null), color: (i, v) => (v === '1' ? null : C.muted) });
      s += row.svg + F.note(84, y0 + r * dy + 20, 'step ' + (r + 1), { anchor: 'end', size: 12.5 }) + S.fx(row.x1 + 14, y0 + r * dy + 20, 'Q_' + (3 - r) + ' = 1', { size: 16, color: C.acc });
    });
    s += F.note(180, 308, 'a single 1 walks around: each output') + F.note(180, 325, 'marks one step, no decoder needed');
    // Johnson states with the two bits that single out each state
    const J = [['0000', '~{Q_3}~{Q_0}', [0, 3]], ['1000', 'Q_3~{Q_2}', [0, 1]], ['1100', 'Q_2~{Q_1}', [1, 2]], ['1110', 'Q_1~{Q_0}', [2, 3]], ['1111', 'Q_3Q_0', [0, 3]], ['0111', '~{Q_3}Q_2', [0, 1]], ['0011', '~{Q_2}Q_1', [1, 2]], ['0001', '~{Q_1}Q_0', [2, 3]]];
    J.forEach(([b, ex, pair], k) => {
      const x = k < 4 ? 394 : 578, y = y0 + (k % 4) * dy;
      const row = F.bits(x, y, b, { w: 25, h: 30, size: 15, tint: (i) => (pair.includes(i) ? C.ana : null), color: (i) => (pair.includes(i) ? null : C.muted) });
      s += row.svg + S.fx(row.x1 + 10, y + 21, ex, { size: 16, color: C.ana });
    });
    s += F.note(570, 308, 'fills with 1s, then empties. Orange: the two bits whose AND') + F.note(570, 325, 'is 1 in this state only: one 2-input gate decodes it');
    return F.fig(W, H, 'Left: a ring counter. Four stages Q3 to Q0 in a row with the output of Q0 wired straight back to the input of Q3; its four states are 1000, 0100, 0010 and 0001, each marked by one output being 1. Right: a Johnson counter, the same register with the bit inverted on its way back; its eight states are 0000, 1000, 1100, 1110, 1111, 0111, 0011 and 0001. Beside each state is the 2-input AND that decodes it: not Q3 and not Q0, Q3 and not Q2, Q2 and not Q1, Q1 and not Q0, Q3 and Q0, not Q3 and Q2, not Q2 and Q1, not Q1 and Q0.', s);
  }

  /* All 16 patterns of a 4-bit Johnson counter: the counting cycle and the cycle of the unused patterns. */
  function twoLoopsSvg() {
    const W = 740, H = 318;
    let s = '';
    const next = (b) => (b[3] === '1' ? '0' : '1') + b.slice(0, 3);
    const cyc = (start) => {
      const out = [start];
      for (let b = next(start); b !== start; b = next(b)) out.push(b);
      return out;
    };
    const ring = (cx, cy, list, a0, col, soft) => {
      const r = 104;
      const pos = list.map((_, i) => {
        const a = ((a0 + i * 45) * Math.PI) / 180;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a) * 0.92];
      });
      pos.forEach((p, i) => {
        const q = pos[(i + 1) % 8];
        const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
        const m = 0.34;
        s += S.arrow(p[0] + dx * m, p[1] + dy * m, q[0] - dx * m, q[1] - dy * m, { color: col, width: 1.8, head: 7 });
      });
      pos.forEach((p, i) => {
        s += '<rect x="' + (p[0] - 25) + '" y="' + (p[1] - 13) + '" width="50" height="26" rx="6" style="fill:' + C.panel + ';stroke:' + col + ';stroke-width:1.6"/>' + F.area(p[0] - 25, p[1] - 13, 50, 26, col, soft, 6);
        s += S.text(p[0], p[1] + 5, list[i], { size: 14, weight: 700, mono: true, anchor: 'middle', color: col, raw: true });
      });
      return pos;
    };
    const legal = cyc('0000'), bad = cyc('0101');
    const p1 = ring(186, 170, legal, -90, C.acc, 0.1);
    const p2 = ring(554, 170, bad, -45, C.bad, 0.08);
    s += F.title(186, 26, 'The counting cycle') + F.title(554, 26, 'The 8 unused patterns: a second cycle');
    s += F.note(186, 166, 'reset puts the', { size: 12.5 }) + F.note(186, 183, 'counter here', { size: 12.5 });
    s += F.t(554, 166, 'once inside, it', { size: 12.5, color: C.bad, anchor: 'middle' }) + F.t(554, 183, 'never gets out', { size: 12.5, color: C.bad, anchor: 'middle' });
    // 1100 (legal, rightmost) and 1101 (unused, leftmost) differ in one bit
    const a = p1[2], b = p2[5];
    s += S.arrow(a[0] + 28, a[1], b[0] - 28, b[1], { color: C.warn, width: 1.8, dash: '5 4' });
    s += F.t((a[0] + b[0]) / 2, a[1] - 12, 'one bit flipped', { size: 12.5, color: C.warn, anchor: 'middle' }) + F.t((a[0] + b[0]) / 2, a[1] + 22, 'by noise', { size: 12.5, color: C.warn, anchor: 'middle' });
    return F.fig(W, H, 'The 16 possible patterns of a 4-bit Johnson counter form two separate loops of eight. The counting cycle is 0000, 1000, 1100, 1110, 1111, 0111, 0011, 0001 and back to 0000. The unused patterns form a second cycle: 0101, 0010, 1001, 0100, 1010, 1101, 0110, 1011 and back to 0101. A single flipped bit, for example 1100 becoming 1101, moves the counter from the first loop into the second, where it stays.', s);
  }

  /* The LFSR of the worked example as given: four stages, XOR of stages 3 and 4 back into stage 1. */
  function lfsrSvg() {
    const W = 720, H = 222;
    let s = '';
    const ch = F.chain(150, 52, 4, { pitch: 124, names: ['stage 1', 'stage 2', 'stage 3', 'stage 4'], vals: ['1', '0', '0', '0'], clk: false, colors: [null, null, C.ana, C.ana], tints: [null, null, C.ana, C.ana] });
    const yq = ch.st[0].q[1];
    const x3 = ch.st[2].q[0] + 30, x4 = ch.st[3].q[0] + 30;
    const g = F.gateLeft('xor', 470, 164, { h: 36, color: C.ana });
    s += S.wire([ch.st[3].q, [x4 + 34, yq]]) + F.note(x4 + 40, yq + 4.5, 'out', { anchor: 'start', size: 12.5 });
    s += S.wire([[x3, yq], [x3, g.ins[1][1]], g.ins[1]], { color: C.ana, width: 2.2 }) + S.dot(x3, yq, { color: C.ana });
    s += S.wire([[x4, yq], [x4, g.ins[0][1]], g.ins[0]], { color: C.ana, width: 2.2 }) + S.dot(x4, yq, { color: C.ana });
    s += S.wire([g.out, [112, g.out[1]], [112, ch.st[0].d[1]], ch.st[0].d], { color: C.acc, width: 2.4 }) + S.head(ch.st[0].d[0], ch.st[0].d[1], 0, { color: C.acc });
    s += ch.svg + g.svg;
    s += F.t(g.out[0] - 12, g.out[1] - 10, 'new bit = stage 3 ⊕ stage 4', { color: C.acc, anchor: 'end' });
    s += F.note(W / 2, 212, 'at every clock edge all bits move one stage to the right and the new bit enters stage 1', { size: 12.5 });
    return F.fig(W, H, 'A 4-stage linear-feedback shift register. Four flip-flops in a row hold 1, 0, 0, 0 in stages 1 to 4 and shift toward stage 4. The outputs of stages 3 and 4 go to an XOR gate whose output is fed back as the new bit into stage 1.', s);
  }

  /* The five steps of the worked example. */
  function lfsrSolvedSvg() {
    const W = 720, H = 310;
    let s = '';
    const st = ['1000'];
    for (let k = 0; k < 5; k++) {
      const b = st[k];
      st.push(String(+b[2] ^ +b[3]) + b.slice(0, 3));
    }
    const cw = 44, x0 = 150, y0 = 54, dy = 38;
    ['s_1', 's_2', 's_3', 's_4'].forEach((n, i) => (s += S.fx(x0 + i * cw + cw / 2, 40, n, { anchor: 'middle', size: 16, color: i > 1 ? C.ana : C.ink })));
    s += F.t(x0 + 4 * cw + 18, 40, 'XOR of the taps', { size: 12.5, color: C.ana }) + F.t(x0 + 4 * cw + 211, 40, 'new bit', { size: 12.5, color: C.acc, anchor: 'middle' });
    st.forEach((b, r) => {
      const y = y0 + r * dy;
      const row = F.bits(x0, y, b, { w: cw, h: 30, tint: (i) => (r && i === 0 ? C.acc : r < 5 && i > 1 ? C.ana : null) });
      s += row.svg + F.note(x0 - 12, y + 20, r ? 'step ' + r : 'start', { anchor: 'end', size: 12.5 });
      if (r < 5) {
        const nb = +b[2] ^ +b[3];
        s += S.fx(row.x1 + 18, y + 21, 's_3 ⊕ s_4 = ' + b[2] + ' ⊕ ' + b[3] + ' = ' + nb, { size: 16 });
        s += F.bits(row.x1 + 196, y, String(nb), { w: 30, h: 30, tint: () => C.acc }).svg;
      }
    });
    s += F.note(W / 2, 298, 'orange: the two tapped stages · blue: the new bit, which enters stage 1 in the next row while the others move right', { size: 12.5 });
    return F.fig(W, H, 'The states of the LFSR row by row, starting from 1000. In each row the XOR of stages 3 and 4 gives the new bit, which enters stage 1 in the next row while the other bits move one place to the right: 1000, then 0100 (new bit 0), 0010 (0), 1001 (1), 1100 (1) and 0110 (0).', s);
  }

  /* Shifting a binary number one place left doubles it; one place right halves it. */
  function timesTwoSvg() {
    const W = 740, H = 236;
    let s = '';
    s += F.title(190, 26, 'One place left: × 2') + F.title(560, 26, 'One place right: ÷ 2') + F.divider(376, 14, 376, H - 14);
    const cw = 28, y1 = 62, y2 = 142;
    const panel = (x0, top, bot, left, v1, v2) => {
      const a = F.bits(x0, y1, top, { w: cw, h: 30, size: 15, tint: (i) => (!left && i === 7 ? C.ana : null) });
      const b = F.bits(x0, y2, bot, { w: cw, h: 30, size: 15, tint: (i) => (left ? i === 7 : i === 0) ? C.acc : null });
      s += a.svg + b.svg;
      for (let i = 0; i < 8; i++) {
        const j = left ? i - 1 : i + 1;
        if (j < 0 || j > 7) continue;
        s += S.arrow(a.cx[i], y1 + 33, b.cx[j], y2 - 3, { color: top[i] === '1' ? C.dig : C.line, width: top[i] === '1' ? 1.8 : 1.3, head: 6 });
      }
      s += S.text(a.x1 + 10, y1 + 20.5, '= ' + v1, { size: 14, weight: 700, mono: true, raw: true }) + S.text(b.x1 + 10, y2 + 20.5, '= ' + v2, { size: 14, weight: 700, mono: true, raw: true });
      return { a, b };
    };
    const L = panel(52, '00010110', '00101100', true, 22, 44);
    s += F.t(L.b.cx[7], y2 + 48, 'a 0 moves in', { size: 12.5, color: C.acc, anchor: 'middle' });
    s += F.note(190, 218, 'every 1 now stands on twice its old weight');
    const Rr = panel(408, '00010111', '00001011', false, 23, 11);
    s += F.t(Rr.b.cx[0], y2 + 48, 'a 0 moves in', { size: 12.5, color: C.acc, anchor: 'middle' });
    s += S.arrow(Rr.a.cx[7] + 4, y1 + 33, Rr.a.cx[7] + 20, y1 + 50, { color: C.ana, width: 1.6, head: 6 }) + F.t(Rr.a.cx[7] + 26, y1 + 56, 'drops out:', { size: 12.5, color: C.ana }) + F.t(Rr.a.cx[7] + 26, y1 + 72, 'remainder 1', { size: 12.5, color: C.ana });
    s += F.note(552, 218, '23 ÷ 2 = 11, remainder 1');
    return F.fig(W, H, 'Left: the 8-bit number 00010110, which is 22, shifted one place to the left becomes 00101100, which is 44; a 0 moves in at the right end. Right: 00010111, which is 23, shifted one place to the right becomes 00001011, which is 11; a 0 moves in at the left end and the lowest bit, a 1, drops out as the remainder.', s);
  }

  /* Two 74HC595 chips on three microcontroller pins. */
  function hc595Svg() {
    const W = 760, H = 300;
    let s = '';
    const cy = 64, chw = 200, chh = 172;
    const ySer = cy + 38, yLat = cy + 126;
    const chip = (x, n) => {
      s += F.box(x, cy, chw, chh, { rx: 8, color: C.ink }) + F.title(x + chw / 2 + 20, cy - 8, '74HC595 no. ' + n, { size: 13 });
      s += F.box(x + 20, cy + 16, 160, 44, { rx: 5, color: C.acc }) + F.t(x + 104, cy + 43, '8-bit shift register', { size: 12.5, color: C.acc, anchor: 'middle' });
      s += F.box(x + 20, cy + 104, 160, 44, { rx: 5, color: C.warn }) + F.t(x + 104, cy + 131, '8-bit output register', { size: 12.5, color: C.warn, anchor: 'middle' });
      s += '';
      s += S.arrow(x + 100, cy + 60, x + 100, cy + 103, { color: C.warn, width: 3, head: 9 }) + F.slash(x + 100, cy + 76, null, { color: C.warn }) + F.note(x + 112, cy + 86, '8 bits', { anchor: 'start', size: 12 });
      s += S.arrow(x + 100, cy + 148, x + 100, cy + chh + 26, { color: C.ink, width: 3, head: 9 }) + F.slash(x + 100, cy + chh + 4, null, { color: C.ink });
      s += F.note(x + 112, cy + chh + 18, '8 outputs', { anchor: 'start', size: 12.5 });
    };
    // microcontroller
    s += F.box(20, cy, 108, chh, { rx: 8 }) + F.title(74, cy + 80, 'micro-', { size: 13 }) + F.title(74, cy + 97, 'controller', { size: 13 });
    const x1 = 210, x2 = 500;
    // serial data
    s += S.arrow(128, ySer, x1 + 19, ySer, { color: C.acc, width: 2.2 }) + F.t(132, ySer - 7, 'data', { size: 12.5, color: C.acc });
    s += S.arrow(x1 + 180, ySer, x2 + 19, ySer, { color: C.acc, width: 2.2 }) + F.t((x1 + chw + x2) / 2, ySer - 8, 'serial out', { size: 12.5, color: C.acc, anchor: 'middle' });
    s += S.arrow(x2 + 180, ySer, x2 + chw + 44, ySer, { color: C.acc, width: 2.2, dash: '5 4' }) + F.note(x2 + chw + 8, ySer + 20, 'more', { anchor: 'start', size: 12 }) + F.note(x2 + chw + 8, ySer + 35, 'chips', { anchor: 'start', size: 12 });
    // shift clock: a rail above the chips
    s += S.wire([[128, cy + 16], [156, cy + 16], [156, 26], [x2 + 44, 26], [x2 + 44, cy + 16]], { color: C.muted }) + S.wire([[x1 + 44, 26], [x1 + 44, cy + 16]], { color: C.muted }) + S.dot(x1 + 44, 26, { color: C.muted });
    s += F.name(166, 20, 'SRCLK', { color: C.muted, size: 13 }) + F.note(222, 20, 'shift clock: one pulse per bit', { anchor: 'start', size: 12 });
    // latch clock: straight into the first chip, a rail below to the second
    s += S.wire([[128, yLat], [x1 + 20, yLat]], { color: C.warn }) + S.wire([[168, yLat], [168, 284], [x2 - 26, 284], [x2 - 26, yLat], [x2 + 20, yLat]], { color: C.warn }) + S.dot(168, yLat, { color: C.warn });
    s += F.name(132, yLat - 8, 'RCLK', { color: C.warn, size: 13 }) + F.t(300, 278, 'latch clock: one pulse after the last bit', { size: 12, color: C.warn, anchor: 'middle' });
    chip(x1, 1);
    chip(x2, 2);
    return F.fig(W, H, 'A microcontroller drives two 74HC595 chips with three wires. Each chip contains an 8-bit shift register and an 8-bit output register. The data wire enters the shift register of the first chip, whose serial output feeds the shift register of the second chip. The shift clock SRCLK goes to both shift registers and the latch clock RCLK to both output registers; on an RCLK pulse each output register copies the 8 bits of its shift register to the chip’s 8 outputs.', s);
  }

  EL.lesson({
    id: 'shift-registers',
    subcategory: 'sequential',
    title: 'Registers and shift registers',
    summary: 'Flip-flops working as a team: registers with a load enable, shift registers in their four serial/parallel forms, the universal shift register, serial data links, ring and Johnson counters, and the LFSR that turns a shift register into a pseudo-random sequence generator.',
    level: 'beginner',
    minutes: 50,
    objectives: [
      'Build a register with a load enable from D flip-flops and multiplexers, and explain why the clock should not be gated',
      'Trace the contents of SISO, SIPO, PISO and PIPO shift registers clock by clock',
      'Explain how a universal shift register chooses between hold, shift left, shift right and parallel load',
      'Calculate the time needed to move data serially and compare serial with parallel transfer',
      'Describe ring counters, Johnson counters and LFSRs, including their number of states',
    ],
    references: [
      { book: 'brown', where: 'Chapter 5, sections 5.8 Registers (5.8.1 Shift Register, 5.8.2 Parallel-Access Shift Register) and 5.11 Other Types of Counters (5.11.2 Ring Counter, 5.11.3 Johnson Counter); Chapter 11, section 11.7 Built-in Self-Test (pseudo-random sequences from an LFSR)' },
      { book: 'mano', where: 'Chapter 6, sections 6-1 Registers and Load Enable, 6-6 Microoperations on a Single Register (Shift Registers, Bidirectional Shift Register with Parallel Load), 6-9 Serial Transfer and Microoperations and 6-12 HDL Representation for Shift Registers and Counters—Verilog' },
      { book: 'hwang', where: 'Chapter 8, sections 8.1 Registers and 8.2 Shift Registers (8.2.1 Serial-to-Parallel, 8.2.2 Serial-to-Parallel and Parallel-to-Serial)' },
      { book: 'kleitz', where: 'Chapter 13, Shift Registers (13-7 Shift Register ICs, 13-8 System Design Applications for Shift Registers, 13-9 Driving a Stepper Motor with a Shift Register)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.8.6 Shift Register ICs, 12.8.7 Simple Shift Register Applications)' },
    ],
    tags: ['register', 'load enable', 'shift register', 'SISO', 'SIPO', 'PISO', 'PIPO', 'universal shift register', 'serial', 'ring counter', 'Johnson counter', 'LFSR', 'Verilog'],
    blocks: [
      {
        type: 'text',
        md:
          'One [[Flip-flop|flip-flop]] stores one bit. A processor needs to hold whole numbers — an 8-bit [[Byte|byte]], a 32-bit [[Word|word]] — so flip-flops are used in teams that share one [[Clock|clock]]. Such a team is a [[Register|register]]. Wire the team so that each flip-flop passes its bit to its neighbor on every clock edge, and you have a [[Shift register|shift register]], one of the most useful circuits in digital electronics: it turns parallel data into serial data and back, delays signals, counts, and even generates random-looking bit streams.',
      },
      { type: 'text', md: '## A register with a load enable' },
      {
        type: 'text',
        md:
          'A plain register of four D flip-flops loads new data on **every** clock edge. Usually we want it to keep a value for many clock cycles and take new data only when told to. That is the job of a **[[Load enable|load enable]]** input LD.\n\n' +
          'The tempting solution is to switch the clock off: feed CLK and LD into an AND gate and clock the flip-flops from its output. Don’t. The gate delays the clock of this register compared with all the others (clock skew, see [Setup, hold and metastability](#lesson-sequential-timing)), and if LD changes while CLK is high the gate output can produce an extra edge or swallow one. The safe solution keeps the clock untouched and puts a 2-to-1 [[Multiplexer|multiplexer]] in front of each D input: with LD = 1 it passes the new data, with LD = 0 it feeds the flip-flop’s own output back, so the edge simply stores the same bit again.',
      },
      {
        type: 'formula',
        tex: R`D_i = LD \cdot IN_i + \overline{LD} \cdot Q_i`,
        caption: 'Next-state input of bit i in a register with load enable',
        where: [['LD', 'load enable: 1 = take new data at the next edge, 0 = hold'], ['IN_i', 'new data for bit i'], ['Q_i', 'the bit currently stored']],
      },
      {
        type: 'figure',
        svg: loadEnableSvg(),
        caption: 'One bit of a register. With a multiplexer, the flip-flop recirculates $Q_i$ while LD = 0, and the clock reaches every flip-flop unchanged. Gating the clock with an AND gate instead saves the multiplexer but delays the clock and can create false edges.',
      },
      {
        type: 'figure',
        svg: gatedClockSvg(),
        caption: 'Why the AND gate is dangerous. Here LD changes twice while CLK is high. The first change makes a rising edge in the middle of a clock cycle, so this register loads when no other flip-flop does; the second cuts a pulse short.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Keep your hands off the clock',
        md: 'In FPGAs the flip-flops have a built-in **clock enable** input that does exactly what the multiplexer does, and the synthesis tool uses it when you write “if (ld) q <= in;” inside a clocked block. Gating the clock with logic is one of the classic mistakes in synchronous design.',
      },
      { type: 'text', md: '## Shifting bits along' },
      {
        type: 'text',
        md:
          'Now connect the flip-flops in a chain: $Q_3$ drives $D_2$, $Q_2$ drives $D_1$, $Q_1$ drives $D_0$, and a new bit from the **serial input** enters $D_3$. On every rising edge each flip-flop takes over the bit of its left neighbor, so the whole pattern moves one place to the right and the bit in $Q_0$ leaves through the **serial output**. This works only because flip-flops are edge-triggered: every stage samples its input at the same instant, before any of them has changed. A chain of transparent latches would let a bit race through several stages at once.\n\n' +
          'In this lesson the stages are drawn with $Q_3$ on the left, so “shift right” moves bits from $Q_3$ toward $Q_0$. Datasheets differ in how they name directions, so always check which end the serial input feeds.',
      },
      {
        type: 'sim',
        id: 'shift-register',
        params: { mode: 'sipo', op: 'right' },
        caption: 'A 4-bit shift register. Set the serial input, then press *Clock pulse* and watch every bit move one stage along. The history table and the waveforms record each edge. Under *Use as* you can switch between serial/parallel input and output.',
      },
      {
        type: 'example',
        title: 'Clocking a pattern in',
        problem: 'A 4-bit shift-right register is cleared to $Q_3Q_2Q_1Q_0 = 0000$. The bits 1, 0, 1, 1 arrive at the serial input, one before each of four clock edges. What does the register hold after each edge?',
        steps: [
          'Edge 1: the first bit (1) enters $Q_3$; the zeros move right → $1000$.',
          'Edge 2: the 0 enters $Q_3$, the 1 moves to $Q_2$ → $0100$.',
          'Edge 3: → $1010$.',
          'Edge 4: → $1101$.',
          'The bit that arrived **first** is now in $Q_0$, at the far end; the latest bit is in $Q_3$. Reading the parallel outputs gives the four serial bits at once.',
        ],
        answer: '1000, 0100, 1010, 1101. After four clocks the serial word sits in the register in parallel.',
        figure: {
          svg: clockInSvg(),
          caption: 'The register of the problem: four flip-flops in a chain on one clock, all holding 0, and the four bits waiting at the serial input in their order of arrival.',
        },
        solved: {
          svg: clockInSolvedSvg(),
          caption: 'One row per clock edge. Every bit comes from the stage to its left in the row above (arrows), and the waiting bit fills $Q_3$. Follow the first bit, in orange, down the diagonal to $Q_0$.',
        },
      },
      {
        type: 'text',
        md: 'Depending on how the data goes in and comes out, a shift register is used in four ways:',
      },
      {
        type: 'figure',
        svg: kindsSvg(),
        caption: 'The same chain of flip-flops, used four ways. A serial end (orange) passes one bit per clock edge; a parallel end (blue) reaches all stages at once. Each name gives the input first and the output second, S for serial and P for parallel.',
      },
      {
        type: 'table',
        caption: 'The four ways to use a shift register (n = number of stages)',
        head: ['Type', 'Data in', 'Data out', 'Typical use'],
        rows: [
          ['[[SISO]] — serial in, serial out', '1 bit per clock', '1 bit per clock, n clocks later', 'delaying a bit stream by n clock periods'],
          ['[[SIPO]] — serial in, parallel out', '1 bit per clock', 'all n bits at once', 'receiving serial data; driving many LEDs from 3 wires'],
          ['[[PISO]] — parallel in, serial out', 'all n bits in one load', '1 bit per clock', 'sending a word over one wire; reading many buttons'],
          ['[[PIPO]] — parallel in, parallel out', 'all n bits', 'all n bits', 'a plain register; with shifting: multiply or divide by 2'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 4-bit shift-right register holds $Q_3Q_2Q_1Q_0 = 1001$. The serial input is 0. What does it hold after one clock edge?',
          choices: ['0100', '0010', '1100', '0011'],
          answer: 0,
          explain: 'Every bit moves one place toward $Q_0$: the 0 from the serial input enters $Q_3$ and the old $Q_0$ (a 1) leaves through the serial output. $1001 \\to 0100$.',
        },
      },
      { type: 'text', md: '## The universal shift register' },
      {
        type: 'text',
        md:
          'A [[Universal shift register|universal shift register]] can hold, shift right, shift left or load in parallel, chosen by two control inputs $S_1S_0$. Each stage gets a 4-to-1 multiplexer in front of its D input; the control lines are the multiplexer’s select lines, the same for all stages. Everything still happens on the clock edge; the control inputs only decide **what** each flip-flop stores.',
      },
      {
        type: 'table',
        caption: 'What the multiplexer in front of stage i passes (4 stages, $Q_3$ on the left)',
        head: ['$S_1S_0$', 'Operation', 'Input to stage i', 'End stage gets'],
        rows: [
          ['00', 'hold', '$Q_i$ (its own output)', '—'],
          ['01', 'shift right', '$Q_{i+1}$ (left neighbor)', '$Q_3$ ← serial input SR'],
          ['10', 'shift left', '$Q_{i-1}$ (right neighbor)', '$Q_0$ ← serial input SL'],
          ['11', 'parallel load', '$D_i$ (data input)', '—'],
        ],
      },
      {
        type: 'figure',
        svg: uniStageSvg(),
        caption: 'One stage of the universal shift register. The select code $S_1S_0$ picks which of four sources reaches D; the flip-flop itself never changes. Every stage has the same multiplexer, wired to its own neighbors.',
      },
      {
        type: 'sim',
        id: 'shift-register',
        params: { mode: 'universal', op: 'load' },
        caption: 'The universal register: the four multiplexers in front of the flip-flops show which path is selected. Load a pattern with S₁S₀ = 11, then shift it left and right, or hold it.',
      },
      { type: 'text', md: '## Serial transfer: one wire instead of many' },
      {
        type: 'text',
        md:
          'Moving an 8-bit byte from one chip to another in parallel needs eight data wires. A PISO register at the sender and a SIPO register at the receiver, clocked by the **same** clock, need only one data wire (plus the clock). The price is time: one bit per clock period. This is how SPI and many other chip-to-chip links work. Each bit is put on the wire by one clock edge and captured by the receiver at the next edge of the same kind, so it has a whole clock period to settle. (SPI itself shifts a bit out on one clock edge and samples it on the opposite edge, half a period later.) Links without a shared clock, such as a UART, agree on the bit rate beforehand instead.\n\n' +
          '[[Serial data|Serial]] links win whenever wires are expensive — pins on a chip, cables, radio — while [[Parallel data|parallel]] buses win inside a chip where wires are cheap and speed matters.',
      },
      {
        type: 'formula',
        tex: R`t = \frac{n}{f_{clk}}`,
        caption: 'Time to shift n bits through a serial link that moves one bit per clock',
        where: [['n', 'number of bits sent'], ['f_{clk}', 'shift clock frequency']],
      },
      {
        type: 'sim',
        id: 'serial-link',
        caption: 'A byte travels from a PISO register over one wire into a SIPO register. The first edge loads the byte in parallel, each of the next eight edges moves one bit across. The timing diagram shows the whole frame; change the clock rate to see how long a byte takes.',
      },
      {
        type: 'example',
        title: 'Reading a sensor over SPI',
        problem: 'A temperature sensor sends a 16-bit reading over a serial link clocked at 2 MHz. How long does one reading take, and how many readings per second could the link carry if there were no gaps?',
        steps: [
          'One bit per clock period: $T = 1/2\\text{ MHz} = 0.5\\text{ µs}$.',
          '$t = 16 / 2\\text{ MHz} = 8\\text{ µs}$ per reading.',
          'Back to back: $1 / 8\\text{ µs}$ = 125,000 readings per second.',
        ],
        answer: '8 µs per reading, at most 125,000 readings per second.',
        figure: {
          svg: spiSvg(),
          caption: 'The link of the problem: one data wire and one clock wire between two shift registers.',
        },
        solved: {
          svg: spiSolvedSvg(),
          caption: 'Each clock period carries one bit, so the reading takes 16 periods. The clock frequency alone sets how many readings fit into a second.',
        },
      },
      { type: 'text', md: '## Ring and Johnson counters' },
      {
        type: 'text',
        md:
          'Feed the serial output back to the serial input and the bits circulate forever. Load a single 1 into a 4-stage register and it walks around: 1000, 0100, 0010, 0001, 1000 … This is a **[[Ring counter|ring counter]]**. It has only $n$ states for $n$ flip-flops (a binary counter would have $2^n$), but each state is marked by exactly one output being 1, so no decoder is needed and the outputs never glitch.\n\n' +
          'Invert the bit on its way back and you get a **[[Johnson counter|Johnson counter]]** (twisted ring). Starting from 0000 it fills up with 1s from the left and then empties again: 0000, 1000, 1100, 1110, 1111, 0111, 0011, 0001, back to 0000 — $2n$ states. Neighboring states differ in one bit, and every state can be decoded with a single 2-input AND gate.',
      },
      {
        type: 'figure',
        svg: ringJohnsonSvg(),
        caption: 'The same four flip-flops with two kinds of feedback. In the ring counter the single 1 itself marks the state. In the Johnson counter each state has one pair of neighboring bits (the first and the last count as neighbors) that no other state shares, so one 2-input AND gate recognizes it.',
      },
      {
        type: 'formula',
        tex: R`N_{ring} = n \qquad N_{Johnson} = 2n \qquad N_{binary} = 2^{n}`,
        caption: 'Number of states (modulus) of an n-flip-flop counter',
        where: [['n', 'number of flip-flops'], ['N', 'number of states in the counting cycle']],
      },
      {
        type: 'sim',
        id: 'ring-johnson',
        params: { type: 'johnson', n: 4 },
        caption: 'Ring and Johnson counters. Watch the decoded state outputs on the right: a ring counter needs none, a Johnson counter needs one 2-input AND gate per state. *Start in a wrong state* shows why these counters must be reset at power-up.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Ring counter', md: '* $n$ flip-flops, $n$ states\n* One output high at a time: no decoder\n* Must be loaded with exactly one 1 at start-up\n* Used for sequencing: step 1, step 2, …' },
          { title: 'Johnson counter', md: '* $n$ flip-flops, $2n$ states\n* One bit changes per clock (glitch-free decoding)\n* Each state decoded by one 2-input AND\n* Each output is a square wave at $f_{clk}/2n$' },
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Not self-starting',
        md: 'Of the $2^n$ possible patterns, a ring counter uses only $n$ and a Johnson counter $2n$. If noise or power-up leaves the register in an unused pattern, such as 0101 in a 4-bit Johnson counter, it runs around a **different**, illegal cycle forever. Practical designs reset the counter at start-up or add a small correcting gate.',
      },
      {
        type: 'figure',
        svg: twoLoopsSvg(),
        caption: 'Every one of the 16 patterns of a 4-bit Johnson counter belongs to one of two closed loops. A single flipped bit carries the counter from the counting cycle into the other loop, and no later clock edge brings it back.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'You need a counter with 10 states whose outputs can each be decoded with a single 2-input gate. How many flip-flops does a Johnson counter need?',
          answer: 5,
          tolerance: 0,
          calc: '10/2',
          explain: 'A Johnson counter with $n$ flip-flops has $2n$ states: $2n = 10$ gives **5** flip-flops (a ring counter would need 10, a binary counter only 4 but with 4-input decoding).',
        },
      },
      { type: 'text', md: '## The LFSR: pseudo-random bits from a shift register' },
      {
        type: 'text',
        md:
          'Instead of feeding back one stage, feed back the **XOR** of a few chosen stages (the *taps*). The result is a [[LFSR|linear-feedback shift register]]. Its state sequence jumps around in an order that looks random, but it is completely determined by the taps and the starting value (the *seed*).\n\n' +
          'With well-chosen taps an $n$-bit LFSR visits all $2^n - 1$ non-zero states before repeating — a **maximal-length** sequence. The all-zeros state is a trap: XOR of zeros is zero, so the register would stay there forever. The output bit stream of a maximal LFSR has almost exactly as many 1s as 0s and is used to generate test patterns for built-in self-test, to scramble data before transmission, to compute CRC check codes, and as cheap noise for games and audio.',
      },
      {
        type: 'formula',
        tex: R`s_1^{+} = s_a \oplus s_b \oplus \dots \qquad \text{period} \le 2^{n} - 1`,
        caption: 'LFSR: the new bit entering stage 1 is the XOR of the tapped stages; every other stage copies its neighbor',
        where: [['s_1^{+}', 'next value of stage 1'], ['s_a, s_b', 'the tapped stages'], ['n', 'number of stages']],
      },
      {
        type: 'sim',
        id: 'lfsr',
        params: { n: 4 },
        caption: 'A Fibonacci LFSR. Tapped stages are highlighted; click a stage to add or remove a tap. *Run until it repeats* measures the period: with the preset taps it is always $2^n - 1$. The wheel shows all $2^n$ states, visited in a scrambled order.',
      },
      {
        type: 'example',
        title: 'Stepping a 4-bit LFSR',
        problem: 'A 4-stage LFSR takes the XOR of stages 3 and 4 into stage 1 and shifts toward stage 4. It starts at $s_1s_2s_3s_4 = 1000$. Find the next five states.',
        steps: [
          'New bit = $s_3 \\oplus s_4 = 0 \\oplus 0 = 0$; shift: $0100$.',
          'New bit = $0 \\oplus 0 = 0$: $0010$.',
          'New bit = $1 \\oplus 0 = 1$: $1001$.',
          'New bit = $0 \\oplus 1 = 1$: $1100$.',
          'New bit = $0 \\oplus 0 = 0$: $0110$.',
          'Continuing, the register passes through all 15 non-zero states before 1000 comes back.',
        ],
        answer: '0100, 0010, 1001, 1100, 0110 — part of a maximal-length cycle of 15 states.',
        figure: {
          svg: lfsrSvg(),
          caption: 'The LFSR of the problem in its starting state 1000. The two tapped stages are drawn in orange.',
        },
        solved: {
          svg: lfsrSolvedSvg(),
          caption: 'Each row gives the new bit for the row below it: the XOR of the two orange cells. The 1 that started in stage 1 reaches the taps in the third row, and from then on the feedback starts producing 1s.',
        },
      },
      { type: 'text', md: '## More uses, and a register in VHDL and Verilog' },
      {
        type: 'text',
        md:
          '* **Time delay:** an $n$-stage SISO register delays a bit stream by exactly $n$ clock periods ($n / f_{clk}$ seconds).\n' +
          '* **Serial-to-parallel and back:** SIPO and PISO registers sit at both ends of every serial interface. A row of SIPO chips such as the 74HC595 lets a microcontroller drive dozens of LEDs from three pins.\n' +
          '* **Arithmetic:** shifting a binary number left one place doubles it, shifting right halves it (dropping the remainder).',
      },
      {
        type: 'figure',
        svg: timesTwoSvg(),
        caption: 'Shifting as arithmetic. One place to the left puts every 1 on twice its old weight; one place to the right halves every weight, and the bit that falls off the end is the remainder.',
      },
      {
        type: 'text',
        md:
          'In a [[HDL|hardware description language]] a shift is written as a re-arrangement of bits inside a clocked block. The concatenation braces `{ }` describe the wiring, and the synthesis tool builds the multiplexers:',
      },
      {
        type: 'code',
        caption: 'A 4-bit universal shift register: hold, shift right, shift left or load, chosen by s.',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            '\n' +
            'entity shift4 is\n' +
            '  port (\n' +
            '    clk   : in  std_logic;\n' +
            '    clr   : in  std_logic;  -- synchronous clear\n' +
            '    s     : in  std_logic_vector(1 downto 0);\n' +
            '                            -- 00 hold, 01 right, 10 left, 11 load\n' +
            '    sr_in : in  std_logic;  -- enters q(3) when shifting right\n' +
            '    sl_in : in  std_logic;  -- enters q(0) when shifting left\n' +
            '    d     : in  std_logic_vector(3 downto 0);  -- parallel data\n' +
            '    q     : out std_logic_vector(3 downto 0)\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of shift4 is\n' +
            '  signal r : std_logic_vector(3 downto 0) := "0000";\n' +
            'begin\n' +
            '  process (clk)\n' +
            '  begin\n' +
            '    if rising_edge(clk) then\n' +
            '      if clr = \'1\' then\n' +
            '        r <= "0000";\n' +
            '      else\n' +
            '        case s is\n' +
            '          when "00"   => null;                       -- hold\n' +
            '          when "01"   => r <= sr_in & r(3 downto 1); -- right\n' +
            '          when "10"   => r <= r(2 downto 0) & sl_in; -- left\n' +
            '          when others => r <= d;                     -- load\n' +
            '        end case;\n' +
            '      end if;\n' +
            '    end if;\n' +
            '  end process;\n' +
            '  q <= r;\n' +
            'end architecture;' },
          { lang: 'verilog', code:
            'module shift4 (\n' +
            '  input  wire       clk,\n' +
            '  input  wire       clr,     // synchronous clear\n' +
            '  input  wire [1:0] s,       // 00 hold, 01 right, 10 left, 11 load\n' +
            '  input  wire       sr_in,   // enters q[3] when shifting right\n' +
            '  input  wire       sl_in,   // enters q[0] when shifting left\n' +
            '  input  wire [3:0] d,       // parallel data\n' +
            '  output reg  [3:0] q\n' +
            ');\n' +
            '  always @(posedge clk)\n' +
            '    if (clr) q <= 4\'b0000;\n' +
            '    else case (s)\n' +
            '      2\'b00: q <= q;                 // hold\n' +
            '      2\'b01: q <= {sr_in, q[3:1]};   // shift right: q[0] drops out\n' +
            '      2\'b10: q <= {q[2:0], sl_in};   // shift left:  q[3] drops out\n' +
            '      2\'b11: q <= d;                 // parallel load\n' +
            '    endcase\n' +
            'endmodule' },
        ],
      },
      { type: 'text', md: '## Shift-register chips' },
      {
        type: 'text',
        md: 'Outside an FPGA, shift registers come as 8-bit chips. Three of them cover most jobs; a fourth, the 4-bit 74HC194, is the universal shift register described above in a single package:',
      },
      {
        type: 'table',
        caption: 'Common 8-bit shift-register ICs',
        head: ['Chip', 'Type', 'What makes it useful'],
        rows: [
          ['74HC164', 'SIPO', 'Two serial inputs ANDed together (one can act as an enable), asynchronous clear. The outputs change as the bits shift through.'],
          ['74HC165', 'PISO', 'Taking $\\overline{\\text{PL}}$ low copies all eight inputs at once (asynchronously); clock pulses then shift them out of $Q_7$. A serial input lets chips be chained.'],
          ['74HC595', 'SIPO with output latch', 'Bits shift in on SRCLK, but the outputs only change when RCLK copies the whole byte into a second register. Three-state outputs, and a serial output for chaining.'],
        ],
      },
      {
        type: 'text',
        md:
          '* **More outputs from three pins.** A microcontroller clocks 8 bits into a 74HC595 and then pulses RCLK once. Because the outputs are latched, the LEDs or relay drivers never show the bits rippling past. Chain the serial output of one chip into the next and the same three pins drive 16, 24 or more outputs; only the time to shift grows.\n' +
          '* **Many switches into one pin.** The mirror image uses 74HC165s: one pulse on $\\overline{\\text{PL}}$ takes a snapshot of every switch at the same instant, then the bits are clocked out one by one into a single input. Keyboards, DIP-switch banks and game controllers have long been read this way.\n' +
          '* **Driving a stepper motor.** The coils of a four-phase stepper must be energized in turn. A 4-bit register circulating 1100 → 0110 → 0011 → 1001 is exactly that sequence: every clock pulse is one step, and shifting the other way reverses the motor. The register supplies logic levels only; the coil currents go through a driver with flyback diodes (see [Motor drivers](#lesson-motor-drivers)).',
      },
      {
        type: 'figure',
        svg: hc595Svg(),
        caption: 'Sixteen outputs from three pins. The bits travel through both shift registers on SRCLK pulses while the outputs stay as they were; one RCLK pulse then copies all 16 bits to the outputs at the same moment.',
      },
      {
        type: 'keypoints',
        items: [
          'A register is a group of flip-flops with a common clock. A load enable is made with a multiplexer per bit — never by gating the clock.',
          'A shift register passes each bit to the next stage on every clock edge; edge-triggering makes all stages sample at the same instant.',
          'SISO delays, SIPO turns serial into parallel, PISO turns parallel into serial, PIPO is a plain (or shifting) register.',
          R`A universal shift register uses a 4-to-1 multiplexer per stage: $S_1S_0$ = 00 hold, 01 shift right, 10 shift left, 11 load.`,
          R`Serial transfer needs one data wire but $n$ clock periods: $t = n / f_{clk}$.`,
          R`Ring counter: $n$ states, no decoding. Johnson counter: $2n$ states, 2-input AND decoding. Both must be reset into a legal state.`,
          R`An LFSR feeds back the XOR of tapped stages; good taps give $2^n - 1$ states. All zeros is a trap.`,
          'Chips: 74HC164 (SIPO), 74HC165 (PISO with parallel load), 74HC595 (SIPO with an output latch). Chained, they expand outputs or inputs from a few microcontroller pins.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why is a load enable usually built with a multiplexer in front of each D input instead of an AND gate in the clock line?',
        choices: [
          'Gating the clock delays it and can create false clock edges',
          'Multiplexers are faster than AND gates',
          'An AND gate cannot pass a clock signal',
          'Flip-flops have no clock input',
        ],
        answer: 0,
        explain: 'The gate adds delay (skew) to this register’s clock and, if the enable changes while the clock is high, produces glitches that look like edges. The multiplexer leaves the clock alone and simply recirculates the stored bit.',
      },
      {
        type: 'text',
        q: 'A 4-bit shift-right register starts at $Q_3Q_2Q_1Q_0 = 0000$. The serial input receives 1, 1, 0 before three successive clock edges. What does the register hold after the third edge? (Write the four bits $Q_3Q_2Q_1Q_0$.)',
        answer: ['0110', '0 1 1 0', '01 10'],
        explain: 'Edge 1: 1000. Edge 2: 1100. Edge 3: the 0 enters $Q_3$ → **0110**.',
      },
      {
        type: 'numeric',
        q: 'How long does it take to shift 32 bits through a serial link clocked at 4 MHz?',
        answer: 8e-6,
        unit: 's',
        calc: '32/4e6',
        explain: '$t = n / f = 32 / 4\\text{ MHz} = 8\\text{ µs}$.',
      },
      {
        type: 'match',
        q: 'Match each shift-register type with a typical use.',
        pairs: [
          ['SISO', 'delay a bit stream by n clocks'],
          ['SIPO', 'receive serial data as a parallel word'],
          ['PISO', 'send a parallel word over one wire'],
          ['PIPO', 'hold a word (or multiply it by 2 with a shift)'],
        ],
        explain: 'The letters say how data goes in and comes out: serial or parallel.',
      },
      {
        type: 'tf',
        q: 'A Johnson counter made of 4 flip-flops counts through 8 states.',
        answer: true,
        explain: 'A Johnson (twisted-ring) counter has $2n$ states: 0000, 1000, 1100, 1110, 1111, 0111, 0011, 0001.',
      },
      {
        type: 'mcq',
        q: 'A universal shift register uses $S_1S_0 = 00$ hold, 01 shift right, 10 shift left, 11 load. Which input does the multiplexer of stage $Q_1$ pass when $S_1S_0 = 10$?',
        choices: ['$Q_0$', '$Q_2$', '$Q_1$', '$D_1$'],
        answer: 0,
        explain: 'Shift left moves bits from $Q_0$ toward $Q_3$, so each stage takes the bit of its **right** neighbor: stage 1 takes $Q_0$.',
      },
      {
        type: 'multi',
        q: 'Which statements about a maximal-length 5-bit LFSR are true? Select all that apply.',
        choices: [
          'It repeats after 31 clocks',
          'The all-zeros state must be avoided',
          'Its next state is a random choice made by the hardware',
          'The feedback is the XOR of some of the stages',
        ],
        answer: [0, 1, 3],
        explain: '$2^5 - 1 = 31$ non-zero states; all zeros would stay zero. The sequence only *looks* random: it is fixed by the taps and the seed.',
      },
      {
        type: 'order',
        q: 'A byte is sent from a PISO register to a SIPO register over one wire. Put the events in order.',
        items: [
          'The transmitter loads the byte in parallel',
          'Bit 0 appears on the data wire',
          'The next clock edge: the receiver captures bit 0 while the transmitter puts bit 1 out',
          'After eight shift edges the receiver holds the byte in parallel',
        ],
        explain: 'Load, then one bit per edge. Both registers use the same edge, so the receiver always samples a bit that has been on the wire for a whole clock period.',
      },
      {
        type: 'numeric',
        q: 'A ring counter must step through 12 states. How many flip-flops does it need?',
        answer: 12,
        tolerance: 0,
        explain: 'A ring counter has as many states as flip-flops: **12**. (A Johnson counter would need 6, a binary counter 4.)',
      },
      { type: 'gen', exercise: 'shift-register-contents' },
      {
        type: 'mcq',
        q: 'Why does the 74HC595 have a storage register clocked by RCLK as well as its shift register?',
        choices: [
          'So that its outputs change once, all together, after the new byte has been shifted in completely',
          'So that it can shift left as well as right',
          'So that it can count in binary',
          'So that its serial output can be read while it is being loaded',
        ],
        answer: 0,
        explain: 'Without the latch (as in the 74HC164) the outputs show every intermediate pattern while bits shift through — a visible flicker on LEDs, and false commands to relays or motors. The 595 shifts behind the scenes and copies the finished byte to its outputs with one RCLK pulse.',
      },
    ],
  });
})();
