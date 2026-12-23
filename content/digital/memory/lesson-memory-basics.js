/* Digital → Memory — lesson: Memory basics: ROM and RAM */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.memKit.fig;
  const bin = EL.memKit.bin;

  /* A row of named cells (address or data lines). o: {w, h, fill, fop, c, tc} */
  function nameCells(b, x, y, names, o) {
    const w = o.w || 32, h = o.h || 30;
    names.forEach((n, i) => {
      b.rect(x + i * w, y, w, h, { fill: o.fill || b.C.panel, fop: o.fop, c: o.c || b.C.line, w: 1.4, r: 4 });
      b.text(x + i * w + w / 2, y + h / 2 + 4, n, { sz: 11.5, mono: 1, b: 0, c: o.tc || b.C.ink });
    });
    return { x0: x, x1: x + names.length * w };
  }
  /* Square bracket under a span, with a label below it. */
  function under(b, x1, x2, y, text, o) {
    o = o || {};
    b.path('M' + x1 + ',' + y + 'v6H' + x2 + 'v-6', { c: o.c || b.C.muted, w: 1.6 });
    if (text) b.text((x1 + x2) / 2, y + 23, text, { sz: o.sz || 12.5, c: o.c || b.C.ink, b: o.b });
  }

  /* A memory as numbered words: a 16 × 8 example with one word addressed. */
  function wordsFig() {
    const b = F(720, 372, 'A memory drawn as a list of 16 numbered words of 8 bits each. The 4 address bits 1010 pick word number 10, which holds 0101 1110. Four address lines give 2 to the power 4 = 16 words; each word has 8 bits, so the capacity is 16 times 8 = 128 bits.');
    const C = b.C;
    const rows = [[0, 0x3c], [1, 0xa7], [2, 0x19], null, [10, 0x5e], [11, 0xe2], null, [15, 0x80]];
    const y0 = 56, dy = 34, xa = 250, xc = 270;
    b.text(xa - 30, 40, 'address', { sz: 12.5, c: C.muted });
    b.text(xc + 124, 40, 'the word stored there', { sz: 12.5, c: C.muted });
    let ySel = 0;
    rows.forEach((r, i) => {
      const y = y0 + i * dy;
      if (!r) {
        b.text(xa - 30, y + 20, '⋮', { sz: 16, c: C.muted });
        b.text(xc + 124, y + 20, '⋮', { sz: 16, c: C.muted });
        return;
      }
      const sel = r[0] === 10;
      if (sel) ySel = y;
      b.text(xa - 8, y + 19, bin(r[0], 4), { a: 'r', sz: 13, mono: 1, b: sel ? 2 : 0, c: sel ? C.accent : C.muted });
      b.cells(xc, y, bin(r[1], 8).split(''), {
        w: 30, h: 28, group: 4, gap: 8, size: 15,
        stroke: () => (sel ? C.accent : C.line), color: () => (sel ? C.accent : C.ink),
      });
    });
    const xr = xc + 248;
    b.rect(xa - 58, ySel - 4, xr - xa + 62, 36, { c: C.accent, w: 2, r: 7 });
    // the address coming in
    b.text(92, ySel - 14, 'address lines', { sz: 12.5, c: C.digital });
    b.cells(40, ySel, ['1', '0', '1', '0'], { w: 26, h: 28, size: 15, stroke: () => C.accent, color: () => C.accent });
    b.text(92, ySel + 46, 'k = 4 bits', { sz: 12.5, b: 0, c: C.muted });
    b.arrow(150, ySel + 14, xa - 62, ySel + 14, { c: C.accent, w: 2.2, head: 9 });
    // how many words, how wide
    const yT = y0, yB = y0 + 7 * dy + 28;
    b.path('M' + (xr + 12) + ',' + yT + 'h7V' + yB + 'h-7', { c: C.muted, w: 1.6 });
    b.text(xr + 30, yT + 44, '2^{4} = 16 words,', { a: 'l', sz: 13 });
    b.text(xr + 30, yT + 62, 'one for each', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    b.text(xr + 30, yT + 79, 'address', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    b.text(xr + 30, ySel + 12, 'the addressed word:', { a: 'l', sz: 12.5, c: C.accent });
    b.text(xr + 30, ySel + 29, 'read it or write it', { a: 'l', sz: 12.5, b: 0, c: C.accent });
    under(b, xc, xr, yB + 6, 'n = 8 bits in every word');
    b.text(40, yB + 29, 'capacity = 16 × 8 = 128 bits', { a: 'l', sz: 13.5, b: 2 });
    return b.svg();
  }

  /* The 256K × 16 chip of the example: which address lines the 256 and the K account for. */
  function addrBitsFig() {
    const b = F(720, 262, 'The 256K by 16 memory of the example. Its 18 address lines A17 to A0 are drawn as cells: the lower ten lines, A9 to A0, count the K, 2 to the power 10 = 1024; the upper eight lines, A17 to A10, count the 256, 2 to the power 8. Below them are the 16 data lines D15 to D0, one for each bit of a word.');
    const C = b.C;
    const names = (p, hi, lo) => {
      const a = [];
      for (let i = hi; i >= lo; i--) a.push(p + i);
      return a;
    };
    const x0 = 96, y1 = 30, w = 32;
    b.text(x0 - 12, y1 + 20, 'address', { a: 'r', sz: 12.5, c: C.digital });
    const up = nameCells(b, x0, y1, names('A', 17, 10), { w, fill: C.accent, fop: 0.14, c: C.accent, tc: C.accent });
    const lo = nameCells(b, up.x1 + 10, y1, names('A', 9, 0), { w });
    under(b, up.x0, up.x1, y1 + 36, '256 = 2^{8}: 8 lines', { c: C.accent });
    under(b, lo.x0, lo.x1, y1 + 36, 'K = 2^{10} = 1024: 10 lines');
    b.text((up.x0 + lo.x1) / 2, y1 + 92, '256K = 2^{8} × 2^{10} = 2^{18} words, so 18 address lines', { sz: 13.5, b: 2 });
    const y2 = 150;
    b.text(x0 - 12, y2 + 20, 'data', { a: 'r', sz: 12.5, c: C.digital });
    const d = nameCells(b, x0, y2, names('D', 15, 0), { w });
    b.text(d.x1 + 12, y2 + 20, '16 data lines', { a: 'l', sz: 13, b: 2 });
    b.text(x0, 222, 'Every 10 more address lines multiply the number of words by 1024:', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    b.text(x0, 241, '10 lines address 1K words, 20 lines 1M, 30 lines 1G.', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    return b.svg();
  }

  /* The memory chip as a block: address in, data in and out, three active-low control inputs. */
  function chipFig() {
    const b = F(640, 286, 'Symbol of a RAM chip with 2 to the k words of n bits: a k-line address bus enters on the left, an n-line bidirectional data bus is on the right, and three active-low control inputs, chip select, write enable and output enable, enter on the left through inversion bubbles');
    const C = b.C;
    const bx = 240, bw = 180, by = 26, bh = 236;
    b.rect(bx, by, bw, bh, { fill: C.panel, c: C.ink, w: 2, r: 8 });
    b.text(bx + bw / 2, by + 42, 'RAM', { sz: 18, b: 2 });
    b.text(bx + bw / 2, by + 64, '2^{k} words × n bits', { sz: 12.5, b: 0, c: C.muted });
    // address
    b.busline([[70, 72], [bx, 72]], { n: 'k', at: 0.55, head: 'end' });
    b.text(70, 56, 'address', { a: 'l', sz: 13, c: C.digital });
    b.text(70, 96, 'A_{k−1} … A_{0}', { a: 'l', sz: 12.5, b: 0, mono: 1, c: C.muted });
    // data, both ways
    b.busline([[bx + bw, 72], [590, 72]], { n: 'n', at: 0.5, head: 'both' });
    b.text(590, 56, 'data', { a: 'r', sz: 13, c: C.digital });
    b.text(590, 96, 'D_{n−1} … D_{0}', { a: 'r', sz: 12.5, b: 0, mono: 1, c: C.muted });
    b.text(590, 114, 'in for a write, out for a read', { a: 'r', sz: 12, b: 0, c: C.muted });
    [['CS', 'chip select', 150], ['WE', 'write enable', 188], ['OE', 'output enable', 226]].forEach(([n, d, y]) => {
      b.line(128, y, bx - 10, y);
      b.circle(bx - 5, y, 5, { fill: C.bg, c: C.ink, w: 2 });
      b.bar(118, y + 5, n, { a: 'r', sz: 14, b: 2 });
      b.text(bx + 14, y + 4.5, d, { a: 'l', sz: 12.5, b: 0, c: C.muted });
    });
    b.text(70, 272, 'circle and overbar: active low', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* Two CMOS output stages on one data line: fighting, and with one of them in high impedance. */
  function contentionFig() {
    const b = F(724, 322, 'Two panels, each with the output stages of chip A and chip B on one data line. Left, bus contention: chip A has its PMOS on and drives 1 while chip B has its NMOS on and drives 0, so a large current flows from the supply through A, along the line and through B to ground, and the level is undefined. Right: chip B is in high impedance with both transistors off, so the line simply follows chip A and is 1.');
    const C = b.C;
    const yV = 86, yO = 172, yG = 252;
    const panel = (px, title, fight) => {
      b.panel(px, 8, 347, 306, title);
      const xa = px + 88, xb = px + 232;
      const stage = (x, name, pOn, nOn, hot) => {
        b.text(x - 8, 58, name, { sz: 13 });
        b.line(x - 30, yV, x + 30, yV, { c: C.pos, w: 2.6 });
        b.text(x + 36, yV + 4.5, 'V_{DD}', { a: 'l', sz: 12.5, c: C.pos });
        const hp = hot && pOn ? C.bad : C.wire, hn = hot && nOn ? C.bad : C.wire;
        b.line(x, yV, x, yV + 8, { c: hp });
        const p = b.mos('p', x, yV + 34, { on: pOn, c: hp, gc: C.wire });
        b.line(x, p.b[1], x, yO, { c: hp });
        b.line(x, yO, x, yO + 18, { c: hn });
        const n = b.mos('n', x, yO + 44, { on: nOn, c: hn, gc: C.wire });
        b.line(x, n.b[1], x, yG, { c: hn });
        b.gnd(x, yG, { c: hn });
        b.text(p.g[0] - 5, p.g[1] + 4.5, pOn ? '0' : '1', { a: 'r', sz: 13, mono: 1, c: C.muted });
        b.text(n.g[0] - 5, n.g[1] + 4.5, nOn ? '1' : '0', { a: 'r', sz: 13, mono: 1, c: C.muted });
        b.text(x + 9, p.g[1] + 4.5, pOn ? 'on' : 'off', { a: 'l', sz: 12.5, c: pOn ? C.good : C.muted });
        b.text(x + 9, n.g[1] + 4.5, nOn ? 'on' : 'off', { a: 'l', sz: 12.5, c: nOn ? C.good : C.muted });
        if (hot && pOn) b.flow(x, yO - 12, 0, 1, { c: C.bad });
        if (hot && nOn) b.flow(x, yO + 12, 0, 1, { c: C.bad });
      };
      b.line(xa, yO, px + 322, yO, { c: fight ? C.bad : C.wire, w: fight ? 2.6 : 2.2 });
      if (fight) b.line(xb, yO, px + 322, yO, { c: C.wire });
      stage(xa, 'chip A drives 1', true, false, fight);
      stage(xb, fight ? 'chip B drives 0' : 'chip B in Z', false, fight, fight);
      b.dot(xa, yO, { c: fight ? C.bad : C.wire });
      b.dot(xb, yO, { c: fight ? C.bad : C.wire });
      if (fight) b.flow((xa + xb) / 2 + 14, yO, 1, 0, { c: C.bad });
      b.text(px + 322, yO - 26, 'data line', { a: 'r', sz: 12, b: 0, c: C.muted });
      b.text(px + 322, yO - 9, fight ? 'undefined' : '= 1', { a: 'r', sz: 13, c: fight ? C.bad : C.good, mono: !fight });
      b.text(px + 174, 300, fight ? 'a large current runs from supply to ground' : 'B has let go: the line follows A, no current', { sz: 12.5, b: 0, c: fight ? C.bad : C.muted });
    };
    panel(8, 'Two outputs enabled: bus contention', true);
    panel(369, 'One of them in high impedance (Z)', false);
    return b.svg();
  }

  /* Several chips on one data bus; only the enabled one drives it, the others are in Z. */
  function busFig() {
    const b = F(700, 300, 'A processor and three memory chips share one data bus. Each chip connects to the bus through a tri-state buffer. Memory 0 is selected with its output enabled and drives the bus; the buffers of memory 1 and memory 2 are in high impedance, so those chips are effectively disconnected');
    const C = b.C;
    const yB = 74;
    b.block(26, 38, 124, 72, 'processor', null, { sz: 13.5 });
    b.busline([[150, yB], [676, yB]], { head: 'both' });
    b.text(676, yB - 14, 'data bus', { a: 'r', sz: 13, c: C.digital });
    [[260, 1], [420, 0], [580, 0]].forEach(([cx, on], i) => {
      const col = on ? C.accent : C.muted;
      b.rect(cx - 68, 212, 136, 62, { fill: C.panel, c: on ? C.accent : C.ink, w: on ? 2.4 : 1.8, r: 6 });
      b.text(cx, 236, 'memory ' + i, { sz: 13.5, b: 2 });
      b.bar(cx - 12, 258, 'OE', { a: 'r', sz: 12.5, c: on ? C.accent : C.muted });
      b.text(cx - 8, 258, '= ' + (on ? '0' : '1'), { a: 'l', sz: 12.5, mono: 1, c: on ? C.accent : C.muted });
      b.line(cx, 212, cx, 184, { c: col });
      const t = b.tri(cx, 184, 'up', { c: col, len: 34, hw: 18 });
      b.line(cx, t.out[1], cx, yB, { c: col, w: on ? 2.8 : 2, dash: on ? undefined : '5 4', cap: on ? 'round' : 'butt' });
      b.dot(cx, yB, { c: on ? C.accent : C.muted, r: 4 });
      b.text(cx + 24, 172, on ? 'enabled' : 'off', { a: 'l', sz: 12.5, b: 0, c: col });
      b.text(cx + 10, 122, on ? 'drives the bus' : 'Z', { a: 'l', sz: 13, c: col });
    });
    return b.svg();
  }

  /* The wait-state example to scale: 100 MHz clock, tAA = 45 ns, tsu = 4 ns. */
  function waitFig() {
    const b = F(724, 300, 'Timing of the wait-state example, to scale. The 100 megahertz clock has a rising edge every 10 nanoseconds. The address goes out at 0. The data is valid 45 nanoseconds later. The processor latches at 50 nanoseconds, after one normal period and four wait periods; its 4 nanosecond setup window starts at 46 nanoseconds, which leaves 1 nanosecond of margin. With three wait states it would latch at 40 nanoseconds, before the data is valid.');
    const C = b.C;
    const X = (t) => 112 + t * 9.6;
    const T = 10, tAA = 45, tsu = 4, tEnd = 61;
    const lab = (y, s) => b.text(88, y + 4.5, s, { a: 'r', sz: 12.5, mono: 1, b: 2 });
    b.dim(X(0), X(50), 30, '1 + w = 5 clock periods = 50 ns', { c: C.ink, sz: 12.5, b: 1 });
    // clock
    const ck = [[-1.5, 0]];
    for (let k = 0; k <= 6; k++) ck.push([k * T, 1], [k * T + T / 2, 0]);
    lab(66, 'CLK');
    b.steps(X, 78, 54, ck.filter((p) => p[0] < tEnd), tEnd, { c: C.ink });
    ['1', 'wait 1', 'wait 2', 'wait 3', 'wait 4'].forEach((s, k) => b.text(X(k * T + T / 2), 97, s, { sz: 12, b: 0, c: k ? C.warn : C.muted }));
    // address
    lab(126, 'ADDR');
    b.busv(X(-1.5), X(0), 126, '', { c: C.muted, h: 22 });
    b.busv(X(0), X(tEnd), 126, 'new address', { open: true, h: 22, b: 0 });
    // data
    lab(182, 'DATA');
    b.zline(X(-1.5), X(0), 182);
    b.hatch(X(0), X(tAA), 182, 22, {});
    b.busv(X(tAA), X(tEnd), 182, 'valid', { open: true, h: 22, c: C.good, fill: C.good, fop: 0.14 });
    b.text(X(18), 162, 'not valid yet', { sz: 12, b: 0, c: C.muted });
    // setup window and the latching edges
    b.rect(X(50 - tsu), 170, X(50) - X(50 - tsu), 24, { fill: C.warn, fop: 0.3, c: 'none', w: 0 });
    b.line(X(40), 46, X(40), 196, { c: C.bad, w: 1.8, dash: '5 4', cap: 'butt' });
    b.text(X(40) - 7, 162, '3 wait states: too early', { a: 'r', sz: 12, c: C.bad, halo: 1 });
    b.line(X(50), 46, X(50), 196, { c: C.good, w: 2.2 });
    b.text(X(50) + 7, 162, 'latch', { a: 'l', sz: 12.5, c: C.good, halo: 1 });
    b.dim(X(0), X(tAA), 216, 't_{AA} = 45 ns', { c: C.accent, sz: 12.5, b: 1 });
    b.dim(X(50 - tsu), X(50), 216, '', { c: C.warn });
    b.text(X(50) + 8, 220.5, 't_{su} = 4 ns', { a: 'l', sz: 12.5, c: C.warn });
    b.line(X(45.5), 222, X(45.5), 236, { c: C.muted, w: 1.4 });
    b.text(X(45.5), 250, 'margin 1 ns', { sz: 12, c: C.ink });
    // time axis
    b.line(X(0), 270, X(60), 270, { c: C.muted, w: 1.5 });
    for (let t = 0; t <= 60; t += 10) {
      b.line(X(t), 270, X(t), 275, { c: C.muted, w: 1.5 });
      b.text(X(t), 290, t + (t === 60 ? ' ns' : ''), { sz: 11.5, mono: 1, b: 0, c: C.muted });
    }
    return b.svg();
  }

  /* A write cycle: what must hold before and after the rising edge of WE. */
  function writeFig() {
    const b = F(724, 322, 'Timing diagram of a write cycle with four rows: address, chip select, write enable and data in. The address is stable before write enable falls (address setup). Write enable stays low for the write pulse width. The data to store is on the bus for the data setup time before write enable rises, the moment the cells take it, and is held a little longer (data hold).');
    const C = b.C;
    const X = (t) => 124 + t * 5.7;
    const tA0 = 10, tA1 = 94, tC0 = 16, tC1 = 86, tW0 = 34, tW1 = 72, tD0 = 46, tD1 = 82, tEnd = 100;
    const lab = (y, s, bar) => (bar ? b.bar(108, y + 4.5, s, { a: 'r', sz: 12.5, b: 2 }) : b.text(108, y + 4.5, s, { a: 'r', sz: 12.5, mono: 1, b: 2 }));
    // guides
    b.line(X(tW0), 44, X(tW0), 214, { c: C.muted, w: 1.2, dash: '3 4', cap: 'butt' });
    b.line(X(tW1), 34, X(tW1), 286, { c: C.accent, w: 1.8, dash: '5 4', cap: 'butt' });
    b.bar(X(tW1) - 104, 24, 'WE', { a: 'l', sz: 12.5, b: 2, c: C.accent });
    b.text(X(tW1) - 83, 24, 'rises: the cells take the data', { a: 'l', sz: 12.5, c: C.accent });
    lab(60, 'ADDR');
    b.busv(X(0), X(tA0), 60, '', { c: C.muted, h: 22 });
    b.busv(X(tA0), X(tA1), 60, 'address of the word', { h: 22, b: 0 });
    b.busv(X(tA1), X(tEnd), 60, '', { c: C.muted, h: 22, open: true });
    lab(100, 'CS', true);
    b.steps(X, 112, 88, [[0, 1], [tC0, 0], [tC1, 1]], tEnd, { sl: 6 });
    b.dim(X(tA0), X(tW0), 140, 'address setup', { sz: 12 });
    lab(170, 'WE', true);
    b.steps(X, 182, 158, [[0, 1], [tW0, 0], [tW1, 1]], tEnd, { sl: 6, c: C.accent, w: 2.6 });
    b.dim(X(tW0), X(tW1), 204, 'write pulse width', { below: true, sz: 12 });
    lab(250, 'DATA in');
    b.zline(X(0), X(tD0), 250);
    b.busv(X(tD0), X(tD1), 250, 'data to store', { h: 22, c: C.good, fill: C.good, fop: 0.14, b: 0 });
    b.zline(X(tD1), X(tEnd), 250);
    b.dim(X(tD0), X(tW1), 282, 'data setup', { below: true, sz: 12, c: C.good, b: 1 });
    b.dim(X(tW1), X(tD1), 282, '', { c: C.good });
    b.text(X(tD1) + 8, 286.5, 'data hold', { a: 'l', sz: 12, c: C.good });
    return b.svg();
  }

  /* The 2-bit × 2-bit multiplier of the example as a 16 × 4 ROM: the multiplication table is the contents. */
  function romMulFig() {
    const b = F(730, 300, 'The multiplier ROM of the example. Left: the 16 by 4 ROM with address bits A3 A2 = a = 10 and A1 A0 = b = 11 and the output word 0110, which is 6. Right: its 16 words laid out as a multiplication table with a row for each value of a and a column for each value of b; every cell holds the product in 4 bits, and the cell in row 10, column 11 holds 0110.');
    const C = b.C;
    // the ROM with the example's address
    b.text(62, 70, 'A_{3}A_{2} = a', { sz: 12.5, c: C.digital });
    b.cells(36, 80, ['1', '0'], { w: 26, h: 28, size: 15, stroke: () => C.accent, color: () => C.accent });
    b.text(62, 126, '= 2', { sz: 12.5, b: 0, c: C.muted });
    b.text(62, 166, 'A_{1}A_{0} = b', { sz: 12.5, c: C.digital });
    b.cells(36, 176, ['1', '1'], { w: 26, h: 28, size: 15, stroke: () => C.accent, color: () => C.accent });
    b.text(62, 222, '= 3', { sz: 12.5, b: 0, c: C.muted });
    b.block(124, 70, 96, 150, 'ROM', '16 × 4', { sz: 15 });
    b.arrow(92, 94, 122, 94, { c: C.accent, w: 2.2, head: 9 });
    b.arrow(92, 190, 122, 190, { c: C.accent, w: 2.2, head: 9 });
    b.arrow(222, 145, 252, 145, { c: C.accent, w: 2.2, head: 9 });
    b.text(310, 120, 'D_{3} … D_{0}', { sz: 12.5, c: C.digital });
    b.cells(258, 131, ['0', '1', '1', '0'], { w: 26, h: 28, size: 15, stroke: () => C.accent, color: () => C.accent });
    b.text(310, 178, '= 6 = 2 × 3', { sz: 12.5, b: 0, c: C.muted });
    // the contents as a multiplication table
    const gx = 462, gy = 84, cw = 64, ch = 46;
    b.text(gx + 2 * cw - 30, 30, 'the 16 words: address a b holds a × b', { sz: 12.5, c: C.muted });
    b.text(gx + 2 * cw, 54, 'b = A_{1}A_{0}', { sz: 12.5, c: C.digital });
    b.text(gx - 12, 74, 'a = A_{3}A_{2}', { a: 'r', sz: 12.5, c: C.digital });
    b.rect(gx, gy + 2 * ch, 4 * cw, ch, { fill: C.accent, fop: 0.09, c: 'none', w: 0 });
    b.rect(gx + 3 * cw, gy, cw, 4 * ch, { fill: C.accent, fop: 0.09, c: 'none', w: 0 });
    for (let a = 0; a < 4; a++) {
      b.text(gx - 12, gy + a * ch + ch / 2 + 4.5, bin(a, 2), { a: 'r', sz: 13, mono: 1, b: a === 2 ? 2 : 0, c: a === 2 ? C.accent : C.muted });
      for (let q = 0; q < 4; q++) {
        if (!a) b.text(gx + q * cw + cw / 2, 74, bin(q, 2), { sz: 13, mono: 1, b: q === 3 ? 2 : 0, c: q === 3 ? C.accent : C.muted });
        const hit = a === 2 && q === 3;
        b.rect(gx + q * cw, gy + a * ch, cw, ch, { c: C.line, w: 1.2 });
        b.text(gx + q * cw + cw / 2, gy + a * ch + 21, bin(a * q, 4), { sz: 14, mono: 1, b: 2, c: hit ? C.accent : C.ink });
        b.text(gx + q * cw + cw / 2, gy + a * ch + 38, String(a * q), { sz: 11.5, mono: 1, b: 0, c: hit ? C.accent : C.muted });
      }
    }
    b.rect(gx + 3 * cw, gy + 2 * ch, cw, ch, { c: C.accent, w: 2.4, r: 3 });
    return b.svg();
  }

  /* How one bit is stored in the three kinds of ROM: what sits where a word line crosses a bit line. */
  function bitStoreFig() {
    const b = F(724, 312, 'Three panels show what stores one bit where a word line crosses a bit line, each for a stored 1 and a stored 0. Mask ROM: a diode from the word line to the bit line is made for a 1 and left out for a 0. PROM: every crossing has a diode in series with a fuse; a whole fuse gives a 1 and a blown fuse a 0. EPROM, EEPROM and flash: a transistor with a floating gate; with no charge on the floating gate it conducts when the word line selects it and reads 1, with electrons trapped on the floating gate it stays off and reads 0.');
    const C = b.C;
    const yW = 100;
    const frame = (i, title, sub) => {
      const px = 8 + i * 238;
      b.panel(px, 8, 232, 296, title, { sub });
      b.line(px + 14, yW, px + 218, yW, { c: C.accent, w: 2.6 });
      b.text(px + 14, yW - 9, 'word line', { a: 'l', sz: 12, c: C.accent });
      return [px + 82, px + 178];
    };
    const result = (x, one, what) => {
      b.text(x - 12, 266, 'reads ' + (one ? '1' : '0'), { sz: 13, c: one ? C.good : C.ink });
      b.text(x - 12, 285, what, { sz: 12, b: 0, c: C.muted });
    };
    const bitline = (x, y1) => {
      b.line(x, 72, x, y1, { c: C.digital, w: 2.6 });
    };
    // diode (and fuse) from the word line to the bit line
    const link = (x, fuse) => {
      const xd = x - 38;
      b.dot(xd, yW, { c: C.accent });
      b.diode(xd, yW, xd, fuse == null ? 196 : 166, { s: 9, lead: C.wire });
      if (fuse != null) {
        b.line(xd, 166, xd, 172);
        b.rect(xd - 5, 172, 10, 22, { fill: C.bg, c: fuse ? C.ink : C.bad, w: 1.8, r: 2, dash: fuse ? undefined : '3 3' });
        if (fuse) b.line(xd, 172, xd, 194);
        else {
          b.line(xd, 172, xd, 177);
          b.line(xd, 189, xd, 194);
        }
        b.line(xd, 194, xd, 196);
      }
      b.wire([[xd, 196], [xd, 208], [x, 208]]);
      b.dot(x, 208, { c: C.digital });
    };
    let [x1, x0] = frame(0, 'Mask ROM', 'a diode made, or left out');
    bitline(x1, 240);
    bitline(x0, 240);
    link(x1);
    b.text(x0 + 8, 160, 'bit', { a: 'l', sz: 12, c: C.digital });
    b.text(x0 + 8, 175, 'line', { a: 'l', sz: 12, c: C.digital });
    result(x1, true, 'diode');
    result(x0, false, 'no diode');
    [x1, x0] = frame(1, 'PROM', 'a fuse left whole, or blown');
    bitline(x1, 240);
    bitline(x0, 240);
    link(x1, true);
    link(x0, false);
    result(x1, true, 'fuse whole');
    result(x0, false, 'fuse blown');
    [x1, x0] = frame(2, 'EPROM, EEPROM, flash', 'a floating gate, empty or charged');
    const fg = (x, charged) => {
      const y = 172;
      bitline(x, y - 34);
      b.wire([[x, y - 34], [x, y - 17], [x - 14, y - 17]]);
      b.wire([[x - 14, y + 17], [x, y + 17], [x, y + 34]]);
      b.gnd(x, y + 34);
      if (charged) b.line(x - 14, y - 21, x - 14, y + 21, { c: C.muted, w: 2.2, dash: '4 4', cap: 'butt' });
      else b.line(x - 14, y - 21, x - 14, y + 21, { c: C.good, w: 4.5 });
      b.rect(x - 29, y - 17, 8, 34, { fill: charged ? C.bg : C.panel, c: C.ink, w: 1.6, r: 2 }); // floating gate: connected to nothing
      b.line(x - 37, y - 17, x - 37, y + 17, { c: C.ink, w: 2.6 }); // control gate
      b.wire([[x - 37, y], [x - 56, y], [x - 56, yW]]);
      b.dot(x - 56, yW, { c: C.accent });
      if (charged) [-10, 0, 10].forEach((d) => b.circle(x - 25, y + d, 3, { fill: C.electron, c: 'none', w: 0 }));
    };
    fg(x1, false);
    fg(x0, true);
    result(x1, true, 'no charge');
    result(x0, false, 'electrons');
    return b.svg();
  }

  /* Cross-section of a floating-gate transistor, erased and programmed. */
  function floatGateFig() {
    const b = F(724, 300, 'Cross-section of a floating-gate memory transistor in two states. It is an N-channel MOS transistor with two gates stacked in the oxide: a floating gate completely surrounded by insulating oxide, and above it the control gate, which is the word line. Left, erased: no charge on the floating gate, so the read voltage on the control gate forms a channel between source and drain and the cell conducts, which reads as 1. Right, programmed: electrons trapped on the floating gate raise the threshold voltage, no channel forms at the read voltage, and the cell reads as 0.');
    const C = b.C;
    const cell = (px, title, charged) => {
      b.panel(px, 8, 347, 284, title);
      const x0 = px + 34, yS = 168;
      b.rect(x0, yS, 280, 76, { fill: C.ptype, c: C.ink, w: 1.5 });
      b.text(x0 + 140, yS + 60, 'P substrate', { sz: 12, b: 0, c: C.muted });
      b.rect(x0 + 16, yS, 76, 38, { fill: C.ntype, c: C.ink, w: 1.5 });
      b.rect(x0 + 188, yS, 76, 38, { fill: C.ntype, c: C.ink, w: 1.5 });
      b.text(x0 + 54, yS + 24, 'N^{+} source', { sz: 12 });
      b.text(x0 + 226, yS + 24, 'N^{+} drain', { sz: 12 });
      // oxide with the floating gate inside it, control gate on top
      b.rect(x0 + 84, yS - 58, 112, 58, { fill: C.oxide, c: C.ink, w: 1.5 });
      b.rect(x0 + 96, yS - 36, 88, 20, { fill: C.metal, c: C.ink, w: 1.5 });
      b.rect(x0 + 84, yS - 76, 112, 18, { fill: C.metal, c: C.ink, w: 1.5 });
      b.text(x0 + 140, yS - 84, 'control gate (word line)', { sz: 12.5 });
      b.line(x0 + 186, yS - 26, x0 + 214, yS - 26, { c: C.muted, w: 1.4 });
      b.text(x0 + 218, yS - 30, 'floating gate', { a: 'l', sz: 12, c: C.ink });
      b.text(x0 + 218, yS - 14, 'inside the oxide', { a: 'l', sz: 12, b: 0, c: C.muted });
      b.line(x0 + 62, yS - 8, x0 + 94, yS - 8, { c: C.muted, w: 1.4 });
      b.text(x0 + 58, yS - 18, 'thin', { a: 'r', sz: 12, b: 0, c: C.muted });
      b.text(x0 + 58, yS - 4, 'oxide', { a: 'r', sz: 12, b: 0, c: C.muted });
      if (charged) {
        [0, 1, 2, 3, 4, 5].forEach((k) => b.circle(x0 + 107 + k * 13.2, yS - 26, 4, { fill: C.electron, c: C.bg, w: 1 }));
        b.text(x0 + 140, 266, 'electrons trapped: threshold raised, stays off', { sz: 12.5, c: C.ink });
        b.text(x0 + 140, 284, 'reads 0', { sz: 13, b: 2, c: C.ink });
      } else {
        b.rect(x0 + 92, yS, 96, 6, { fill: C.electron, c: 'none', w: 0 });
        b.line(x0 + 140, yS + 12, x0 + 140, yS + 30, { c: C.muted, w: 1.4 });
        b.text(x0 + 140, yS + 44, 'channel', { sz: 12, c: C.electron });
        b.text(x0 + 140, 266, 'no charge: a channel forms at the read voltage', { sz: 12.5, c: C.ink });
        b.text(x0 + 140, 284, 'conducts: reads 1', { sz: 13, b: 2, c: C.good });
      }
    };
    cell(8, 'Erased', false);
    cell(369, 'Programmed', true);
    return b.svg();
  }

  /* 2K × 16 from eight 512 × 8 chips: width expansion inside a row, depth expansion with a decoder. */
  function expFig() {
    const b = F(740, 404, 'A 2K by 16 memory built from eight 512 by 8 chips in four rows of two. Address bits A10 and A9 drive a 2-to-4 decoder whose four active-low outputs go to the chip selects of one row each; A8 to A0 go to every chip; the left chip of each row supplies data bits D15 to D8 and the right chip D7 to D0, and all rows join the same data bus');
    const C = b.C;
    const dx = 104, dw = 92, rx0 = 252, rx1 = 546, xA = 600, xD = 690;
    const rows = [0, 1, 2, 3].map((i) => 42 + i * 88);
    b.rect(dx, rows[0], dw, rows[3] + 70 - rows[0], { fill: C.panel, c: C.ink, w: 2, r: 6 });
    b.text(dx + dw / 2 - 8, 208, '2-to-4', { sz: 13, b: 2 });
    b.text(dx + dw / 2 - 8, 226, 'decoder', { sz: 13, b: 2 });
    [['A_{10}', 168], ['A_{9}', 250]].forEach(([n, y]) => {
      b.line(40, y, dx, y, { c: C.accent });
      b.text(40, y - 8, n, { a: 'l', sz: 13, b: 2, mono: 1, c: C.accent });
    });
    b.line(xA, 26, xA, rows[3] + 24, { c: C.digital, w: 3.4, cap: 'butt' });
    b.text(xA, 18, 'A_{8}–A_{0}', { sz: 13, b: 2, mono: 1, c: C.digital });
    b.line(xD, 26, xD, rows[3] + 50, { c: C.digital, w: 3.4, cap: 'butt' });
    b.text(xD, 18, 'D_{15}–D_{0}', { sz: 13, b: 2, mono: 1, c: C.digital });
    const ranges = ['000–1FF', '200–3FF', '400–5FF', '600–7FF'];
    rows.forEach((y, i) => {
      const cy = y + 35;
      b.text(dx + dw - 8, cy + 4.5, 'Y' + i, { a: 'r', sz: 12.5, mono: 1, b: 0, c: C.muted });
      b.circle(dx + dw + 5, cy, 5, { fill: C.bg, c: C.ink, w: 2 });
      b.line(dx + dw + 10, cy, rx0, cy, { c: C.accent });
      b.bar((dx + dw + 10 + rx0) / 2, cy - 9, 'CS', { sz: 12.5, b: 2, c: C.accent });
      b.rect(rx0, y, rx1 - rx0, 70, { c: C.line, w: 1.4, dash: '5 4', r: 8 });
      [0, 1].forEach((k) => {
        const x = rx0 + 14 + k * 138;
        b.rect(x, y + 8, 128, 40, { fill: C.panel, c: C.ink, w: 1.8, r: 5 });
        b.text(x + 64, y + 25, '512 × 8', { sz: 13, b: 2 });
        b.text(x + 64, y + 41, k ? 'D7–D0' : 'D15–D8', { sz: 11.5, mono: 1, b: 0, c: C.muted });
      });
      b.text((rx0 + rx1) / 2, y + 63, 'row ' + i + ': addresses ' + ranges[i], { sz: 12, mono: 1, b: 0, c: C.muted });
      b.arrow(xA, cy - 12, rx1 + 1, cy - 12, { c: C.digital, w: 2.2, head: 9 });
      b.line(rx1, cy + 14, xD, cy + 14, { c: C.digital, w: 2.2 });
      b.dot(xD, cy + 14, { c: C.digital, r: 4 });
      b.dot(xA, cy - 12, { c: C.digital, r: 4 });
    });
    return b.svg();
  }

  /* The 32K × 8 RAM of the example in a 64K address space: who uses which address bits, and the map. */
  function mapFig() {
    const b = F(724, 300, 'The address-space example. Top: the 16 address bits as cells. A15 must be 0 and enables the decoder; A14 and A13 go to the 2-to-4 decoder and pick one of the four chips; A12 to A0, 13 lines, go to every chip and pick the word inside it. Bottom: the 64K address space as a bar of eight 8K blocks: chip 0 at 0000 to 1FFF, chip 1 at 2000 to 3FFF, chip 2 at 4000 to 5FFF, chip 3 at 6000 to 7FFF, and 8000 to FFFF free for other devices.');
    const C = b.C;
    const names = (hi, lo) => {
      const a = [];
      for (let i = hi; i >= lo; i--) a.push('A' + i);
      return a;
    };
    const w = 32, y1 = 26;
    const c15 = nameCells(b, 172, y1, names(15, 15), { w, fill: C.warn, fop: 0.16, c: C.warn });
    const c14 = nameCells(b, c15.x1 + 10, y1, names(14, 13), { w, fill: C.accent, fop: 0.14, c: C.accent, tc: C.accent });
    const c12 = nameCells(b, c14.x1 + 10, y1, names(12, 0), { w });
    b.text(c15.x0 - 12, y1 + 14, 'must be 0:', { a: 'r', sz: 12.5, c: C.warn });
    b.text(c15.x0 - 12, y1 + 31, 'enables the decoder', { a: 'r', sz: 12.5, b: 0, c: C.warn });
    under(b, c14.x0, c14.x1, y1 + 36, '', { c: C.accent });
    b.text(c14.x1, y1 + 59, 'pick the chip', { a: 'r', sz: 12.5, c: C.accent });
    b.text(c14.x1, y1 + 76, '(2-to-4 decoder)', { a: 'r', sz: 12.5, b: 0, c: C.accent });
    under(b, c12.x0, c12.x1, y1 + 36, '', {});
    b.text((c12.x0 + c12.x1) / 2, y1 + 59, '13 lines to every chip:', { sz: 12.5 });
    b.text((c12.x0 + c12.x1) / 2, y1 + 76, 'they pick the word inside the chip (8K = 2^{13})', { sz: 12.5, b: 0, c: C.muted });
    // the map
    const mx = 120, bw = 73, my = 190, mh = 46;
    b.text(mx, my - 34, 'the 64K address space', { a: 'l', sz: 12.5, c: C.muted });
    b.text(mx - 10, my - 9, 'A_{14}A_{13} =', { a: 'r', sz: 12.5, c: C.accent });
    for (let i = 0; i < 4; i++) {
      b.rect(mx + i * bw, my, bw, mh, { fill: C.accent, fop: 0.14, c: C.accent, w: 1.8 });
      b.text(mx + i * bw + bw / 2, my - 9, bin(i, 2), { sz: 13, mono: 1, b: 2, c: C.accent });
      b.text(mx + i * bw + bw / 2, my + 28, 'chip ' + i, { sz: 13, b: 2, c: C.accent });
    }
    b.rect(mx + 4 * bw, my, 4 * bw, mh, { fill: C.panel, c: C.line, w: 1.6, dash: '5 4' });
    b.text(mx + 6 * bw, my + 20, 'free for other devices', { sz: 13, c: C.muted });
    b.text(mx + 6 * bw, my + 37, 'A15 = 1: no chip selected', { sz: 11.5, b: 0, c: C.muted });
    for (let i = 0; i <= 4; i++) {
      b.line(mx + i * bw, my + mh, mx + i * bw, my + mh + 7, { c: C.muted, w: 1.5 });
      b.text(mx + i * bw, my + mh + 22, EL.memKit.hex(i * 0x2000, 4), { sz: 12.5, mono: 1, c: C.ink });
    }
    b.line(mx + 8 * bw, my + mh, mx + 8 * bw, my + mh + 7, { c: C.muted, w: 1.5 });
    b.text(mx + 8 * bw, my + mh + 22, 'FFFF', { a: 'r', sz: 12.5, mono: 1, c: C.ink });
    ['0000–1FFF', '2000–3FFF', '4000–5FFF', '6000–7FFF'].forEach((s, i) => b.text(mx + (i + 0.5) * bw, my + mh + 44, s, { sz: 11.5, mono: 1, b: 0, c: C.muted }));
    b.text(mx + 6 * bw, my + mh + 44, '8000–FFFF', { sz: 11.5, mono: 1, b: 0, c: C.muted });
    return b.svg();
  }

  /* Hard disk: seek, then wait for the sector. Optical disc: pits and lands, a change marks a 1. */
  function diskFig() {
    const b = F(724, 344, 'Two panels. Left, a hard disk platter seen from above with its concentric tracks, one sector on one track marked, and the head on its arm: first the arm moves the head to the right track, the seek; then the head waits until the spinning platter brings the sector under it, the rotational latency. Right, a stretch of the track of an optical disc seen from the side, with pits and flat land between them and the laser focused on it: each change between pit and land is read as a 1, each stretch without a change as 0s.');
    const C = b.C;
    // ---- hard disk
    b.panel(8, 8, 347, 328, 'Hard disk: seek, then wait');
    const cx = 150, cy = 172, rT = 72;
    const pol = (r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
    b.circle(cx, cy, 108, { fill: C.panel, c: C.ink, w: 1.8 });
    [92, 52, 32].forEach((r) => b.circle(cx, cy, r, { c: C.line, w: 1.3 }));
    b.circle(cx, cy, rT, { c: C.accent, w: 2 });
    b.circle(cx, cy, 13, { fill: C.bg, c: C.ink, w: 1.8 });
    // the sector wanted
    const arc = (r, d0, d1) => {
      const p0 = pol(r, d0), p1 = pol(r, d1);
      return 'M' + p0[0].toFixed(1) + ',' + p0[1].toFixed(1) + 'A' + r + ',' + r + ' 0 0 1 ' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1);
    };
    b.path(arc(rT, -158, -128), { c: C.accent, w: 9, cap: 'butt' });
    // arm and head, already on the track
    const hd = pol(rT, 18);
    b.line(318, 268, hd[0], hd[1], { c: C.metal, w: 7 });
    b.circle(318, 268, 9, { fill: C.metal, c: C.ink, w: 1.5 });
    b.rect(hd[0] - 7, hd[1] - 6, 14, 12, { fill: C.ink, c: C.ink, w: 1, r: 2 });
    // 1: seek along the radius
    const s0 = pol(34, 18), s1 = pol(rT - 10, 18);
    b.arrow(s0[0], s0[1], s1[0], s1[1], { c: C.analog, w: 2.4, head: 9 });
    b.num(pol(52, 4)[0], pol(52, 4)[1] - 2, 1, { c: C.analog });
    // 2: the sector comes around
    const e = pol(100, 13);
    b.path(arc(100, -122, 8), { c: C.analog, w: 2.4 });
    b.arrow(pol(100, 8)[0], pol(100, 8)[1], e[0], e[1], { c: C.analog, w: 2.4, head: 9 });
    b.num(pol(100, -62)[0], pol(100, -62)[1], 2, { c: C.analog });
    b.line(pol(rT, -143)[0] - 4, pol(rT, -143)[1] - 6, 44, 56, { c: C.muted, w: 1.3 });
    b.text(22, 52, 'sector', { a: 'l', sz: 12.5, c: C.accent });
    b.line(pol(rT, 150)[0], pol(rT, 150)[1], 40, 268, { c: C.muted, w: 1.3 });
    b.text(22, 284, 'track', { a: 'l', sz: 12.5, c: C.accent });
    b.text(318, 292, 'arm', { sz: 12, b: 0, c: C.muted });
    b.text(hd[0] - 6, hd[1] + 26, 'head', { sz: 12, b: 0, c: C.muted, halo: 1 });
    b.num(30, 306, 1, { c: C.analog });
    b.text(46, 310.5, 'seek: move the head to the track', { a: 'l', sz: 12, b: 0 });
    b.num(30, 327, 2, { c: C.analog });
    b.text(46, 331.5, 'latency: wait for the sector to come around', { a: 'l', sz: 12, b: 0 });
    // ---- optical disc
    const px = 369;
    b.panel(px, 8, 347, 328, 'Optical disc: pits along the track');
    const bits = [0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0];
    const x0 = px + 24, cw = 21.4, yL = 136, yP = 154, yB = 184;
    let lvl = 0;
    let d = 'M' + x0 + ',' + yL;
    const xs = [];
    bits.forEach((v, i) => {
      const x = x0 + i * cw;
      if (v) {
        lvl = 1 - lvl;
        d += 'H' + x.toFixed(1) + 'V' + (lvl ? yP : yL);
        xs.push(x);
      }
      b.text(x + cw / 2, 96, String(v), { sz: 14, mono: 1, b: v ? 2 : 0, c: v ? C.accent : C.muted });
    });
    const xe = x0 + bits.length * cw;
    b.path(d + 'H' + xe.toFixed(1) + 'V' + yB + 'H' + x0 + 'Z', { fill: C.panel, c: 'none', w: 0 });
    b.path(d + 'H' + xe.toFixed(1), { c: C.ink, w: 2.6 });
    xs.forEach((x) => b.line(x, 104, x, yL - 6, { c: C.accent, w: 1.4, dash: '3 3', cap: 'butt' }));
    b.text(x0, 72, 'bits read', { a: 'l', sz: 12.5, c: C.muted });
    b.text(x0 + 2.5 * cw, yP + 20, 'pit', { sz: 12, c: C.ink });
    b.text(x0 + 6 * cw, yL + 20 + 18, 'land', { sz: 12, c: C.ink });
    // laser focused on the track
    const xl = x0 + 9.5 * cw;
    b.poly([[xl - 30, 262], [xl + 30, 262], [xl, yP + 1]], { fill: C.bad, fop: 0.22, c: C.bad, w: 1.4 });
    b.rect(xl - 34, 262, 68, 10, { fill: C.metal, c: C.ink, w: 1.4, r: 3 });
    b.text(xl - 44, 271, 'laser and lens', { a: 'r', sz: 12, b: 0, c: C.muted });
    b.arrow(x0 + 40, 228, x0 + 4, 228, { c: C.muted, w: 1.6, head: 8 });
    b.text(x0 + 46, 232.5, 'track moves', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(px + 174, 300, 'a change between pit and land = 1', { sz: 12.5, c: C.accent });
    b.text(px + 174, 319, 'no change = 0', { sz: 12.5, b: 0, c: C.muted });
    return b.svg();
  }

  /* Access times of the storage hierarchy on a logarithmic time axis. */
  function hierarchyFig() {
    const b = F(724, 318, 'Typical access times of six kinds of storage on a logarithmic time axis from 1 nanosecond to 100 seconds. SRAM about 1 nanosecond and DRAM 50 to 100 nanoseconds lose their data without power. Flash 25 to 100 microseconds, hard disk 5 to 15 milliseconds, optical disc 100 milliseconds or more and magnetic tape seconds to minutes keep their data without power.');
    const C = b.C;
    const xa = 196, xb = 690;
    const X = (t) => xa + ((Math.log10(t) + 9) / 11) * (xb - xa);
    const rows = [
      ['SRAM (cache)', 0.8e-9, 1.25e-9, 'about 1 ns', 0],
      ['DRAM (main memory)', 50e-9, 100e-9, '50–100 ns', 0],
      ['Flash (SSD)', 25e-6, 100e-6, '25–100 µs', 1],
      ['Hard disk', 5e-3, 15e-3, '5–15 ms', 1],
      ['Optical disc', 0.1, 1, '100 ms or more', 1, 1],
      ['Magnetic tape', 1, 100, 'seconds to minutes', 1, 1],
    ];
    const y0 = 34, dy = 34, yAx = y0 + rows.length * dy + 8;
    for (let e = -9; e <= 2; e++) {
      const x = X(10 ** e);
      const major = e % 3 === 0;
      b.line(x, y0 - 8, x, yAx, { c: C.grid, w: major ? 1.6 : 1 });
      b.line(x, yAx, x, yAx + (major ? 7 : 4), { c: C.muted, w: 1.5 });
      if (major) b.text(x, yAx + 23, ['1 ns', '1 µs', '1 ms', '1 s'][(e + 9) / 3], { sz: 12.5, mono: 1, c: C.ink });
    }
    b.line(xa, yAx, xb, yAx, { c: C.muted, w: 1.5 });
    b.text(X(100), yAx + 23, '100 s', { sz: 12.5, mono: 1, c: C.ink });
    b.text((xa + xb) / 2, yAx + 44, 'access time (each mark is 10 times the one before)', { sz: 12.5, b: 0, c: C.muted });
    rows.forEach(([name, t0, t1, txt, keeps, more], i) => {
      const y = y0 + i * dy;
      const col = keeps ? C.good : C.accent;
      b.text(xa - 12, y + 15.5, name, { a: 'r', sz: 13 });
      const xs = X(t0), xe = X(t1);
      b.rect(xs, y + 2, Math.max(xe - xs, 8), 20, { fill: col, fop: 0.75, c: col, w: 1.4, r: 4 });
      if (more) b.text(xs - 8, y + 16.5, txt, { a: 'r', sz: 12.5, b: 0, c: C.ink, mono: 0 });
      else b.text(Math.max(xe, xs + 8) + 8, y + 16.5, txt, { a: 'l', sz: 12.5, b: 0, c: C.ink });
    });
    const yL = yAx + 68;
    b.rect(xa, yL - 11, 14, 14, { fill: C.accent, fop: 0.75, c: C.accent, w: 1.4, r: 3 });
    b.text(xa + 22, yL + 1, 'loses its data without power', { a: 'l', sz: 12.5, b: 0 });
    b.rect(xa + 236, yL - 11, 14, 14, { fill: C.good, fop: 0.75, c: C.good, w: 1.4, r: 3 });
    b.text(xa + 258, yL + 1, 'keeps its data without power', { a: 'l', sz: 12.5, b: 0 });
    return b.svg();
  }

  EL.lesson({
    id: 'memory-basics',
    subcategory: 'memory',
    title: 'Memory basics: ROM and RAM',
    summary: 'How a memory chip keeps thousands of words at numbered addresses: capacity and address lines, the chip-select, write-enable and output-enable inputs, read timing and access time, ROM as a lookup table, the ROM family from mask ROM to flash, how to build a big memory from small chips, and a look at magnetic and optical storage.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      R`Relate the number of address and data lines of a memory to its capacity, $2^k \times n$ bits`,
      R`Explain what $\overline{CS}$, $\overline{WE}$ and $\overline{OE}$ do and why memory outputs are tri-state`,
      'Read a memory timing diagram and find when the data is valid from the access times',
      'Use a ROM as a lookup table and compare mask ROM, PROM, EPROM, EEPROM and flash',
      'Combine memory chips into wider words or more words, and write down the address map',
    ],
    references: [
      { book: 'mano', where: 'Chapter 7, sections 7-1 Memory Definitions, 7-2 Random-Access Memory (write and read operations, timing waveforms, properties of memory) and 7-4 Array of SRAM ICs' },
      { book: 'mano', where: 'Chapter 5, section 5-2 Programmable Implementation Technologies (read-only memory)' },
      { book: 'brown', where: 'Appendix B, section B.9 Static Random Access Memory (SRAM)' },
      { book: 'hwang', where: 'Chapter 8, sections 8.5 Static Random Access Memory and 8.6 Larger Memories (8.6.1 More Memory Locations, 8.6.2 Wider Bit Width)' },
      { book: 'kleitz', where: 'Chapter 16, Semiconductor, Magnetic, and Optical Memory (16-5 Memory Expansion and Address Decoding Applications, 16-6 Magnetic and Optical Storage)' },
      { book: 'maini', where: 'Chapter 15, Computer Fundamentals (15.7 Expanding Memory Capacity, 15.10 Secondary Storage or Auxiliary Storage)' },
      { book: 'sarkar', where: 'Chapter 3, Memory (3.9 Ferrite Core Memories, 3.10 Compact Disc-Read Only Memory, 3.14 Memory Interfacing by Fully Decoded Addressing)' },
    ],
    tags: ['memory', 'ROM', 'RAM', 'address', 'word', 'capacity', 'chip select', 'output enable', 'write enable', 'tri-state', 'access time', 'EPROM', 'EEPROM', 'flash', 'memory map', 'memory expansion', 'hard disk', 'optical disc', 'storage hierarchy'],
    blocks: [
      {
        type: 'text',
        md:
          'Picture the wall of mailboxes in a big apartment building. Every box has a **number** painted on it, and every box holds the same amount of mail. To use one you need nothing but its number: walk to it, then put something in or take something out. Nobody cares *where* on the wall box 317 is — the number alone finds it.\n\n' +
          'A memory chip is exactly that wall, built from transistors. Each box holds one **[[Word|word]]** of bits, and its number is its **[[Address|address]]**. A [[Register|register]] holds one word and is always connected; a memory holds thousands to billions of words but lets you reach only the one you address. That restriction is the trick that makes memories so dense: the cells themselves can be tiny because all the wiring that reaches them is shared.',
      },
      { type: 'text', md: '## Words, addresses and capacity' },
      {
        type: 'text',
        md:
          R`A memory with $k$ address lines can name $2^k$ different addresses, so it holds $2^k$ words. If each word has $n$ bits, the chip has $n$ data lines and its **[[Memory capacity|capacity]]** is $2^k \times n$ bits. Datasheets write the organization as *words × bits*: a "64K × 8" chip has 65,536 words of 8 bits ([[Byte|bytes]]).` +
          '\n\nIn memory sizes the prefixes are powers of two: **K** = 2¹⁰ = 1024, **M** = 2²⁰ = 1,048,576 and **G** = 2³⁰. (So a "64K" memory has 64 × 1024 = 65,536 words, not 64,000.)',
      },
      {
        type: 'figure',
        svg: wordsFig(),
        caption: R`A small memory of 16 words of 8 bits ($k = 4$, $n = 8$). The address is nothing but the number of a word: put 1010 on the address lines and word 10 is the one you read or write. One more address line would double the number of words; one more data line would make every word one bit wider.`,
      },
      {
        type: 'formula',
        tex: R`C = 2^{k} \times n`,
        caption: 'Capacity of a memory',
        where: [
          ['C', 'capacity in bits'],
          ['k', 'number of address lines (the memory holds $2^k$ words)'],
          ['n', 'number of bits per word = number of data lines'],
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'K is not always 1024',
        md:
          'On memory chips K, M and G always mean powers of two, because the number of words is a power of two. Elsewhere the same letters often mean powers of ten: the SI prefix k is exactly 1000, and disk makers sell a "1 TB" drive with 10¹² bytes, which a computer counting in powers of two reports as about 931 "GB". ' +
          'To end the confusion there are separate binary prefixes — **KiB** (kibibyte) = 2¹⁰ bytes, **MiB** = 2²⁰, **GiB** = 2³⁰ — but memory datasheets still mostly write K, M and G. In this lesson, and in every memory problem of this course, K = 1024.',
      },
      {
        type: 'example',
        title: 'Reading a part number',
        problem: 'A RAM chip is organized as **256K × 16**. How many address lines and data lines does it have, and what is its capacity in bits and in bytes?',
        steps: [
          R`256K = 256 × 1024 = 262,144 = $2^8 \times 2^{10} = 2^{18}$ words, so it needs $k$ = **18** address lines.`,
          'Each word has 16 bits, so there are **16** data lines.',
          R`Capacity: $2^{18} \times 16 = 2^{22}$ = 4,194,304 bits = **4 Mbit**; divided by 8 that is $2^{19}$ bytes = **512 KB**.`,
        ],
        answer: '18 address lines, 16 data lines, 4 Mbit = 512 KB.',
      },
      {
        type: 'figure',
        svg: addrBitsFig(),
        caption: R`The lines of the 256K × 16 chip. Split the size into a power of two times K: the K always costs ten address lines, and the 256 in front of it costs eight more. The 16 has nothing to do with the address: it is the number of data lines.`,
      },
      {
        type: 'figure',
        svg: chipFig(),
        caption: R`The symbol of a $2^k \times n$ RAM. The data lines are used in both directions — inputs during a write, outputs during a read. The three control inputs are **active low** (the circle and the bar over the name).`,
      },
      {
        type: 'table',
        caption: 'What the control inputs do (X = does not matter)',
        head: [R`$\overline{CS}$`, R`$\overline{WE}$`, R`$\overline{OE}$`, 'Operation', 'Data lines'],
        rows: [
          ['1', 'X', 'X', 'chip not selected — ignores everything', 'Z (high impedance)'],
          ['0', '0', 'X', '**write**: store the data at the address', 'inputs'],
          ['0', '1', '0', '**read**: put the stored word on the data lines', 'outputs'],
          ['0', '1', '1', 'selected, but outputs switched off', 'Z'],
        ],
      },
      {
        type: 'text',
        md:
          R`**[[Chip select]]** ($\overline{CS}$, often called $\overline{CE}$, chip enable) decides whether this chip takes part at all. **[[Write enable]]** ($\overline{WE}$) chooses write instead of read. **[[Output enable]]** ($\overline{OE}$) switches the output drivers on. Why have both $\overline{CS}$ and $\overline{OE}$? Because they come from different places: $\overline{CS}$ usually comes from the address decoding (*is this address mine?*), $\overline{OE}$ from the processor's read strobe (*the processor wants data now*).`,
      },
      { type: 'text', md: '## Inside: a decoder, word lines and bit lines' },
      {
        type: 'text',
        md:
          'Inside the chip the address goes into a **[[Decoder|decoder]]**, just like the one you built in the decoders lesson: it has one output per address and raises exactly one of them. That output is a **[[Word line|word line]]** running along one row of storage cells — one row per word. Each column of cells shares a **[[Bit line|bit line]]** that runs down through every row.\n\n' +
          '* **Read:** the word line of the addressed row connects its cells to the bit lines, the cells put their bits on them, and output buffers drive the bits onto the data pins.\n' +
          '* **Write:** strong data drivers force the bit lines to the new bits; the cells of the selected row are overwritten, all the others keep their values because their word lines stay low.\n\n' +
          'Watch both in slow motion. The narrow 1-D organization has one row per word. Real chips use the **2-D** organization, where one row holds several words and a column multiplexer picks one of them — switch the sim to 2-D to see why that saves decoder outputs.',
      },
      {
        type: 'sim',
        id: 'memory-array',
        params: { mode: '1d', address: 5 },
        caption: R`An 8 × 4 memory. Choose an address (click the address pads or use the slider) and press **Read cycle** or **Write cycle**: the decoder lights one word line, the bit lines carry the data, and the timing diagram shows $\overline{CS}$, $\overline{OE}$, $\overline{WE}$ and the data bus. Deselect the chip and read again — the data bus stays at Z.`,
      },
      { type: 'text', md: '## Sharing the data bus: tri-state outputs' },
      {
        type: 'text',
        md:
          R`A computer has many memory chips (and other devices) on **one** data bus. Only one of them may drive the bus at a time. If two drive it at once — one pulling a line to 1 and the other to 0 — a large current flows from supply to ground through both output transistors: this **bus contention** gives an undefined level, wastes power and can damage the chips.`,
      },
      {
        type: 'figure',
        svg: contentionFig(),
        caption: R`One data line with the output transistors of two chips on it. Left: both outputs are enabled and disagree, so the PMOS of chip A and the NMOS of chip B make a path from the supply to ground. Right: chip B has switched both of its transistors off, and chip A alone sets the level.`,
      },
      {
        type: 'text',
        md:
          R`The fix is the **[[Tri-state buffer|tri-state output]]**. Besides 0 and 1 it has a third state, **Z** or *high impedance*: both output transistors are off, and the pin behaves as if it were disconnected. A memory's data outputs are only enabled when $\overline{CS} = 0$, $\overline{WE} = 1$ and $\overline{OE} = 0$; the rest of the time they are in Z, so any number of chips can hang on the same wires.`,
      },
      {
        type: 'figure',
        svg: busFig(),
        caption: R`Several memories on one data bus. Only memory 0 has its output enabled ($\overline{OE} = 0$, selected); the outputs of the others are in Z and do not disturb the bus.`,
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: R`A memory chip sees $\overline{CS} = 0$, $\overline{WE} = 1$ and $\overline{OE} = 1$. What happens?`,
          choices: [
            'The chip is selected but neither reads onto the bus nor writes: its data lines are in high impedance',
            'The chip reads the addressed word onto the data lines',
            'The chip writes the data on the data lines into the addressed word',
            'The chip clears the addressed word to zero',
          ],
          answer: 0,
          explain: R`$\overline{WE} = 1$ rules out a write, and $\overline{OE} = 1$ keeps the output drivers off. The chip is selected (and ready), but its data lines float in **Z**.`,
        },
      },
      { type: 'text', md: '## Timing: how long does a read take?' },
      {
        type: 'text',
        md:
          'A memory does not answer instantly. After the address changes, the decoder has to settle, the word line has to rise along a long row, the cells have to move their bit lines and the output buffers have to switch. The datasheet sums this up in a few numbers:\n\n' +
          R`* **[[Access time]]** $t_{AA}$ — from a new, stable address to valid data at the outputs (the headline speed of the chip, e.g. "a 55 ns SRAM").` + '\n' +
          R`* **Output-enable time** $t_{OE}$ — from $\overline{OE}$ falling to valid data. It is much shorter than $t_{AA}$, but it starts later, so it can be the slower path.` + '\n' +
          R`* **[[Cycle time]]** $t_{RC}$ — the shortest time from the start of one read to the start of the next. It is at least the access time, longer for memories that need time to recover.` + '\n\n' +
          R`Before the data is valid the outputs are not "blank": they float (Z) while $\overline{OE}$ is high, and when they are on they may still show bits of the **previous** word, changing one by one to the new one. The datasheet only promises that *all* bits are right after the access time.`,
      },
      {
        type: 'formula',
        tex: R`t_{valid} = \max(t_{AA},\ t_{1} + t_{OE}) \qquad t_{s} - t_{su} \ge t_{valid}`,
        caption: 'When the read data is valid, and the condition for reading it safely',
        where: [
          ['t_{valid}', 'time after the address change from which the data is guaranteed'],
          ['t_{AA}', 'address access time of the memory'],
          ['t_{1}', R`moment $\overline{OE}$ goes low (after the address change)`],
          ['t_{OE}', R`output-enable access time ($\overline{OE}$ low → data valid)`],
          ['t_{s}', 'moment the processor latches the data bus'],
          ['t_{su}', 'setup time of the processor’s input latch'],
        ],
      },
      {
        type: 'sim',
        id: 'memory-timing',
        caption: R`A read of an asynchronous SRAM, bit by bit. Drag the sample line: before $t_{valid}$ the processor latches Z, unknown levels or a mix of the old word (C3h) and the new one (5Eh). Then switch to **Clocked processor** and find how many wait states a given clock needs.`,
      },
      {
        type: 'example',
        title: 'Wait states for a slow memory',
        problem: R`A processor runs at 100 MHz. It puts out the address on a clock edge and latches the data $(1 + w)$ clock periods later, where $w$ is the number of **wait states** the memory interface adds. The SRAM has $t_{AA}$ = 45 ns and $\overline{OE}$ is valid well before that; the processor needs $t_{su}$ = 4 ns. How many wait states are needed, and what margin is left?`,
        steps: [
          R`Clock period: $T = 1/(100\text{ MHz}) = 10$ ns.`,
          R`The data must be valid 4 ns before the latching edge: $t_s \ge 45 + 4 = 49$ ns after the address.`,
          R`Whole periods needed: $\lceil 49 / 10 \rceil = 5$, so the processor must latch at $5T = 50$ ns: $1 + w = 5$, $w$ = **4 wait states**.`,
          R`Margin: $50 - 4 - 45 = $ **1 ns**. With 3 wait states it would latch at 40 ns, before the data is valid.`,
        ],
        answer: '4 wait states (latch after 5 clock periods = 50 ns), leaving 1 ns of margin.',
      },
      {
        type: 'figure',
        svg: waitFig(),
        caption: R`The example drawn to scale. The data becomes valid 45 ns after the address, and the processor's setup window (shaded) opens 4 ns before the edge it latches on. The edge at 40 ns comes too early; the one at 50 ns leaves 1 ns to spare.`,
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: R`An SRAM has $t_{AA}$ = 55 ns. A processor with a 40 MHz clock latches the data a whole number of clock periods after it puts out the address and needs 5 ns of setup time. What is the smallest number of clock periods between address and latching edge?`,
          answer: 3,
          tolerance: 0,
          calc: [{ expr: '1000/40', label: 'Clock period T in ns' }, { expr: '(55+5)/Ans', label: 'Periods needed: ($t_{AA}$ + setup) / T', round: 'up' }],
          explain: R`$T$ = 1/40 MHz = 25 ns. The data must be valid 5 ns before the edge: $t_s \ge 55 + 5 = 60$ ns. Two periods (50 ns) are too few, **3** periods (75 ns) leave 15 ns of margin.`,
        },
      },
      {
        type: 'text',
        md: R`A **write** has its own rules, and they all hang on $\overline{WE}$. The address must be stable before $\overline{WE}$ falls (otherwise the wrong word could be hit while the decoder is still settling), $\overline{WE}$ must stay low for a minimum pulse width, and the data must be on the bus for a minimum *data setup time* before $\overline{WE}$ rises again, which is the moment the cells take it, and stay there for a short *hold time* after.`,
      },
      {
        type: 'figure',
        svg: writeFig(),
        caption: R`A write cycle. Everything is measured from the edges of $\overline{WE}$: the address has to be there before it falls, the data before it rises. What the data bus carries earlier in the cycle does not matter.`,
      },
      { type: 'text', md: '## ROM: a memory you only read' },
      {
        type: 'text',
        md:
          R`A **[[ROM]]** (read-only memory) gets its contents once and from then on is only read. Look at it from outside: an address goes in, a word comes out, and the same address always gives the same word. That is a **combinational circuit** with $k$ inputs and $n$ outputs — and any truth table with $k$ inputs and $n$ outputs fits into a $2^k \times n$ ROM. You write the truth table into the ROM, row by row.` +
          '\n\n' +
          R`Inside, the address decoder is a fixed AND array that makes all $2^k$ minterms, and the storage is an **OR array** where a connection at row $r$, column $j$ means "bit $j$ of word $r$ is 1". Compare it with the PLA from the programmable-logic lesson: a PLA builds only the product terms you need, a ROM always builds *every* minterm. That is wasteful for functions of many inputs, but it means a ROM never needs simplifying — it is a [[Look-up table|look-up table]], the same idea an FPGA uses for every one of its logic cells.`,
      },
      {
        type: 'sim',
        id: 'rom-lookup',
        params: { preset: 'seg7', address: 5 },
        caption: 'A 16 × 7 ROM that converts a hex digit into the seven segments of a display. Step through the addresses: the decoder selects one row and each dot on that row puts a 1 on its output column. Load other tables — Gray code, squares, a sine table, the multiplier from the example below — or clear the dots and program your own.',
      },
      {
        type: 'example',
        title: 'A multiplier made from a ROM',
        problem: R`Design a ROM that multiplies two 2-bit numbers $a = A_3A_2$ and $b = A_1A_0$. What size must it be, and what is stored at address 1011?`,
        steps: [
          'The ROM inputs are the four bits of a and b together: k = 4 address lines, 16 words.',
          R`The largest product is $3 \times 3 = 9 = 1001_2$, which needs 4 bits: n = 4. The ROM is **16 × 4** = 64 bits.`,
          R`Address 1011: $a = 10_2 = 2$, $b = 11_2 = 3$, product 6, so word 11 holds **0110**.`,
          'Every other word is filled the same way — the ROM is just the multiplication table written out. (Load the 2-bit × 2-bit multiplier into the sim above and check word 11.)',
        ],
        answer: 'A 16 × 4 ROM; address 1011 holds 0110 (2 × 3 = 6).',
      },
      {
        type: 'figure',
        svg: romMulFig(),
        caption: R`The multiplier ROM of the example. The two halves of the address are the two numbers, so the 16 words are simply the multiplication table, one product per word. Nothing is calculated when you read it: the answer is looked up.`,
      },
      { type: 'text', md: '## The ROM family: from mask ROM to flash' },
      {
        type: 'text',
        md:
          'How do the contents get in? That question splits the ROMs into a family. The later members can be rewritten, so "read-only" really means **[[Volatile memory|non-volatile]]**: the contents survive when the power is off, and writing is much slower than reading, or impossible.',
      },
      {
        type: 'table',
        caption: 'Non-volatile memories',
        head: ['Type', 'How the contents get in', 'Erase', 'Typical use'],
        rows: [
          ['**[[Mask ROM]]**', 'made into the chip by a photomask at the factory', 'never', 'huge volumes of identical chips (game cartridges, character tables)'],
          ['**[[PROM]]**', 'once, by the user: a programmer blows tiny fuses (or closes antifuses)', 'never — one-time programmable (OTP)', 'small runs, fixed tables'],
          ['**[[EPROM]]**', 'electrically, by trapping charge on a floating gate', 'whole chip, with ultraviolet light through a quartz window (minutes)', 'development of firmware (now historical)'],
          ['**[[EEPROM]]**', 'electrically, a byte at a time', 'electrically, byte by byte (milliseconds)', 'settings and calibration data, about 10⁵–10⁶ writes per byte'],
          ['**[[Flash memory|Flash]]**', 'electrically, a page at a time', 'electrically, in large blocks', 'firmware (NOR flash), SSDs, memory cards and phones (NAND flash)'],
        ],
      },
      {
        type: 'figure',
        svg: bitStoreFig(),
        caption: R`One bit in each kind of ROM, where a word line crosses a bit line. In a mask ROM the connection (here a diode) is made or left out when the chip is manufactured; in a PROM every crossing has one, in series with a fuse that the programmer can blow; in EPROM, EEPROM and flash a transistor with a second, *floating* gate conducts or not, depending on the charge parked on that gate.`,
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Floating gates',
        md: 'EPROM, EEPROM and flash all store a bit as electric charge on a *floating gate* — a conductor buried in insulation under the gate of a transistor. Charge on it shifts the transistor’s threshold voltage, which the read circuit detects. Because the floating gate is surrounded by insulator the charge stays put for years without power. Writing pushes electrons through the thin insulator with a high field, which slowly wears it out: that is why these memories survive only a limited number of erase/write cycles.',
      },
      {
        type: 'figure',
        svg: floatGateFig(),
        caption: R`A floating-gate transistor cut through the middle. Left: with no charge on the floating gate the read voltage on the control gate turns the transistor on. Right: trapped electrons shield the channel from the control gate, so the same read voltage no longer turns it on. Erasing means pulling those electrons off again.`,
      },
      { type: 'text', md: '## RAM: read and write at full speed, but volatile' },
      {
        type: 'text',
        md:
          R`A **[[RAM]]** (random-access memory) can be written as quickly as it is read. *Random access* means every address takes the same time to reach, unlike a tape that must wind to the right place — but a ROM is random access too, so the name is historical. The real difference is that a RAM is **[[Volatile memory|volatile]]**: switch the power off and the contents are gone.` +
          '\n\n' +
          '* **[[SRAM|Static RAM]]** stores each bit in a small latch of two inverters. It keeps its data as long as the power is on, and it is fast — but it needs six transistors per bit.\n' +
          '* **[[DRAM|Dynamic RAM]]** stores each bit as charge on a tiny capacitor behind one transistor. It is much denser and cheaper, but the charge leaks away, so every cell must be **refreshed** many times per second.\n\n' +
          'The next lesson opens both cells up. Here they are simply "RAM chips" with the interface you already know.',
      },
      { type: 'text', md: '## Building a bigger memory from smaller chips' },
      {
        type: 'text',
        md:
          'Often the memory you need is wider, deeper, or both, than any single chip:\n\n' +
          '* **Wider words** — put chips **side by side**. They share all address and control lines; each one supplies its own slice of the data word. Two 512 × 8 chips make 512 × 16.\n' +
          R`* **More words** — stack chips **one above the other**. The low address bits go to every chip; the extra high bits go to a **decoder** whose outputs drive the $\overline{CS}$ inputs, so exactly one chip (or one row of chips) is selected for each address. The data lines of all rows are joined — tri-state outputs make that legal.` +
          '\n\n' +
          R`Which address goes to which chip is written down in a **[[Memory map|memory map]]**: a table of address ranges, usually in hexadecimal, because the row number then sits in the first digit(s).`,
      },
      {
        type: 'formula',
        tex: R`N_{chips} = \frac{N}{N_c} \cdot \frac{n}{n_c} \qquad m = \log_2 \frac{N}{N_c}`,
        caption: 'Chips needed, and the number of decoder inputs (extra address bits)',
        where: [
          ['N,\\ n', 'words and bits per word of the memory you need'],
          ['N_c,\\ n_c', 'words and bits per word of one chip'],
          ['m', R`number of address bits that go to the decoder ($m$-to-$2^m$ decoder)`],
        ],
      },
      {
        type: 'figure',
        svg: expFig(),
        caption: R`A 2K × 16 memory from eight 512 × 8 chips. Within a row the two chips make the 16-bit word; the 2-to-4 decoder on $A_{10}A_9$ picks the row. $A_8$–$A_0$, $\overline{WE}$ and $\overline{OE}$ go to every chip.`,
      },
      {
        type: 'table',
        caption: 'Memory map of the 2K × 16 memory',
        head: [R`$A_{10}A_9$`, 'Row selected', 'Addresses (hex)', 'Addresses (decimal)'],
        rows: [
          ['00', 'row 0', '000 – 1FF', '0 – 511'],
          ['01', 'row 1', '200 – 3FF', '512 – 1023'],
          ['10', 'row 2', '400 – 5FF', '1024 – 1535'],
          ['11', 'row 3', '600 – 7FF', '1536 – 2047'],
        ],
      },
      {
        type: 'example',
        title: 'Placing memory in an address space',
        problem: 'A processor has a 16-bit address bus (64K addresses). Build 32K × 8 of RAM from 8K × 8 chips and place it at the bottom of the address space. How many chips and what decoder do you need, and what is the address range of each chip?',
        steps: [
          R`Chips: $\frac{32\text{K}}{8\text{K}} \cdot \frac{8}{8} = 4$ chips, one per row. Each 8K chip needs $2^{13}$ → 13 address lines, $A_{12}$–$A_0$.`,
          R`Two more bits pick one of the 4 chips: a 2-to-4 decoder on $A_{14}A_{13}$.`,
          R`$A_{15}$ is left over. The RAM must answer only for $A_{15} = 0$ (the bottom half), so $A_{15}$ drives the decoder's active-low **enable**: for $A_{15} = 1$ no chip is selected.`,
          'Ranges: chip 0 **0000–1FFF**, chip 1 **2000–3FFF**, chip 2 **4000–5FFF**, chip 3 **6000–7FFF**. Addresses 8000–FFFF are free for other devices.',
        ],
        answer: '4 chips; a 2-to-4 decoder on A14 A13, enabled when A15 = 0; ranges 0000–1FFF, 2000–3FFF, 4000–5FFF and 6000–7FFF.',
      },
      {
        type: 'figure',
        svg: mapFig(),
        caption: R`The example as a picture. Read an address from the left: the top bit says whether the RAM answers at all, the next two pick the chip, and the last 13 pick the word inside it. That is why each chip's range starts at a round hexadecimal number.`,
      },
      {
        type: 'keys',
        title: 'On the calculator: the last address of chip 1',
        calc: [
          { base: 'dec', value: '8192', to: 'hex', label: 'Size of an 8K chip (8 × 1024 = 8192 words) in hex' },
          { hex: '2000+2000-1', label: 'Last address = first address + size − 1' },
        ],
        caption: 'An 8K chip covers 2000h addresses. Chip 1 starts at 2000h, so it ends at 2000h + 2000h − 1 = 3FFFh; the next chip starts one higher, at 4000h. Forgetting the "− 1" makes two neighbors claim the same address.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes',
        md:
          '* **Mixing up address lines and data lines.** The address lines set how *many* words there are ($2^k$); the data lines set how *wide* each word is. A 32K × 8 chip has 15 address lines, not 8 and not 32.\n' +
          '* **Reading K as 1000.** 64K is 65,536 words = $2^{16}$, which is why it needs exactly 16 address lines.\n' +
          '* **Counting chips from the words only.** Going from 512 × 8 to 2K × 16 needs 4 times the words *and* 2 times the width: 8 chips, not 4.\n' +
          '* **Giving the high address bits to the chips.** The chips get the *low* bits (they pick the word inside a chip); the *high* bits go to the decoder (they pick the chip).\n' +
          R`* **Enabling two chips at once.** Every address must select at most one chip. If two tri-state outputs drive the same data line to different levels they fight, and the result is a wrong bit and a large current.`,
      },
      {
        type: 'text',
        md: 'A real processor system also needs room for ROM and I/O, and its designer may save gates by leaving some address lines out of the decoding. [Microprocessor systems](#lesson-microprocessor-systems) builds a complete memory map with a 3-to-8 decoder and shows the copies (aliases) that partial decoding creates.',
      },
      { type: 'text', md: '## Beyond chips: magnetic and optical storage' },
      {
        type: 'text',
        md:
          'Semiconductor memory is fast but, per bit, expensive. For decades the bulk of a computer’s data lived on spinning surfaces instead — and still does in data centers and archives.\n\n' +
          '* **Magnetic core memory**, the main memory of the 1950s and 1960s, stored each bit as the direction of magnetization of a tiny ferrite ring threaded with wires. It kept its data without power, but reading a bit erased it, so every read had to be followed by a write-back. Semiconductor RAM replaced it in the 1970s.\n' +
          '* A **[[Hard disk drive|hard disk drive]]** (HDD) stores bits as tiny magnetized regions in a thin film on rigid platters spinning at 5400–15,000 rpm. A head on a swinging arm flies a few nanometers above the surface; it writes by magnetizing regions one way or the other and reads by sensing where the magnetization changes. Data lies in concentric **tracks** divided into **sectors** of 512 bytes or 4 KB.\n' +
          '* An **[[Optical disc|optical disc]]** carries a single spiral track of microscopic **pits** in a reflective layer. A focused laser follows the track; the light returning from a pit differs from that returning from the flat **land** around it, and each change between pit and land marks a 1. Shorter wavelengths focus to smaller spots and pack the pits tighter: a CD (780 nm infrared) holds about 700 MB, a DVD (650 nm red) 4.7 GB per layer, a Blu-ray disc (405 nm violet) 25 GB per layer. Recordable discs replace the pressed pits with a dye that the laser darkens; rewritable ones use an alloy that the laser switches between a shiny crystalline and a dull amorphous state.\n\n' +
          'Both are non-volatile and cheap per bit, but slow to reach: before a sector can be read the head must move to its track (the **seek**, a few milliseconds on a hard disk) and then wait for the sector to come around under it (the **rotational latency**).',
      },
      {
        type: 'figure',
        svg: diskFig(),
        caption: R`Left: reaching a sector on a hard disk takes two mechanical steps, the seek (1) and the wait for the platter to turn (2); on average the sector is half a turn away. Right: an optical disc does not store a 1 as a pit and a 0 as land; a 1 is each *edge* between the two.`,
      },
      {
        type: 'formula',
        tex: R`t_{rot} = \frac{60}{\text{rpm}} \qquad \bar t_{lat} = \frac{t_{rot}}{2} \qquad t_{access} \approx t_{seek} + \bar t_{lat} + t_{transfer}`,
        caption: 'Time to reach data on a spinning disk',
        where: [
          ['t_{rot}', 'time for one revolution, in seconds'],
          ['\\text{rpm}', 'speed in revolutions per minute'],
          ['\\bar t_{lat}', 'average rotational latency: on average the sector is half a turn away'],
          ['t_{seek}', 'time to move the head to the right track'],
          ['t_{transfer}', 'time to read the sector once it is under the head'],
        ],
      },
      {
        type: 'example',
        title: 'Waiting for a disk',
        problem: 'A 7200 rpm hard disk has an average seek time of 8.5 ms and reads 150 MB/s from the surface. Estimate the average time to read one random 4 KB sector, and compare it with a 60 ns DRAM access.',
        steps: [
          R`One revolution takes $60/7200 = 8.33$ ms, so the average latency is half of that: $4.17$ ms.`,
          R`Transfer: $4096\text{ B}/150\text{ MB/s} \approx 27\ \mu$s — negligible.`,
          R`Total: $8.5 + 4.17 + 0.03 \approx 12.7$ ms.`,
          R`$12.7\text{ ms}/60\text{ ns} \approx 210,000$: the disk is about a fifth of a million times slower than DRAM, which is why computers keep the data they are working on in RAM and why flash-based solid-state drives, with access times of tens of microseconds, have replaced hard disks in most laptops.`,
        ],
        answer: 'About 12.7 ms (8.5 ms seek + 4.17 ms latency), roughly 200,000 times a DRAM access.',
      },
      {
        type: 'keys',
        title: 'Average rotational latency at 7200 rpm',
        calc: { expr: '0.5*60/7200', unit: 's' },
      },
      {
        type: 'figure',
        svg: hierarchyFig(),
        caption: R`The access times of the table below on a logarithmic scale. From a cache to a hard disk the time grows about ten-million-fold; that gap is why a computer keeps several kinds of storage and moves data between them.`,
      },
      {
        type: 'table',
        caption: 'The storage hierarchy (typical figures)',
        head: ['Storage', 'Typical access time', 'Keeps data without power?', 'Cost per bit'],
        rows: [
          ['SRAM (processor caches)', 'about 1 ns', 'no', 'highest'],
          ['DRAM (main memory)', '50–100 ns', 'no', 'high'],
          ['Flash (SSD, memory card)', '25–100 µs to read', 'yes', 'medium'],
          ['Hard disk drive', '5–15 ms', 'yes', 'low'],
          ['Optical disc', '100 ms or more', 'yes', 'low; good for distribution'],
          ['Magnetic tape', 'seconds to minutes (sequential)', 'yes', 'lowest; archives and backups'],
        ],
      },
      {
        type: 'keypoints',
        items: [
          R`A memory with $k$ address lines and $n$ data lines holds $2^k$ words of $n$ bits: capacity $2^k \times n$ bits. In memory sizes K = 1024, M = 2²⁰.`,
          R`$\overline{CS}$ selects the chip, $\overline{WE}$ chooses a write, $\overline{OE}$ switches the outputs on. A deselected chip's data lines are in Z.`,
          'Inside, a decoder turns the address into one word line; bit lines carry the data to and from the cells of the selected row.',
          'Tri-state outputs let many chips share one data bus — exactly one may drive it at a time.',
          R`Read data is guaranteed only after the access time: $t_{valid} = \max(t_{AA},\ t_1 + t_{OE})$. Sample earlier and you may read Z or a mix of old and new bits; a slow memory needs wait states.`,
          R`A ROM is a combinational circuit: a $2^k \times n$ ROM holds any truth table with $k$ inputs and $n$ outputs (fixed decoder + programmable OR array).`,
          'Mask ROM and PROM cannot be changed; EPROM (UV erase), EEPROM (byte erase) and flash (block erase) store charge on floating gates and survive a limited number of writes.',
          'RAM is volatile: SRAM keeps bits in latches, DRAM as charge on capacitors that must be refreshed.',
          R`Chips side by side make wider words; a decoder on the high address bits driving the $\overline{CS}$ inputs adds more words. The memory map lists each chip's address range.`,
          'Hard disks and optical discs store bits magnetically or as pits on a spinning surface: non-volatile and cheap per bit, but milliseconds away, because the head must seek and then wait for the data to rotate under it.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'How many address lines does a 128K × 32 memory need?',
        answer: 17,
        tolerance: 0,
        calc: 'log(128*1024)/log(2)',
        explain: R`128K = $2^7 \times 2^{10} = 2^{17}$ words, so **17** address lines. (The 32 is the word width: it sets the number of data lines, not address lines.)`,
      },
      {
        type: 'numeric',
        q: 'A memory chip has 12 address lines and 16 data lines. What is its capacity in Kbit (1 Kbit = 1024 bits)?',
        answer: 64,
        tolerance: 0,
        calc: '2^12*16/1024',
        explain: R`$2^{12} = 4096$ words × 16 bits = 65,536 bits = 65,536 / 1024 = **64 Kbit** (or 8 KB).`,
      },
      {
        type: 'mcq',
        q: R`What do the data lines of a RAM chip do while $\overline{CS} = 1$?`,
        choices: ['They are in high impedance (Z), whatever WE and OE are', 'They show the word at the current address', 'They are all driven to 0', 'They show the last word that was written'],
        answer: 0,
        explain: R`A deselected chip ignores its other inputs and turns its output drivers off, so another chip can use the bus.`,
      },
      {
        type: 'tf',
        q: R`Any combinational circuit with 5 inputs and 3 outputs can be built from a 32 × 3 ROM.`,
        answer: true,
        explain: R`A ROM with $2^5 = 32$ words of 3 bits can store the complete truth table: address = input combination, word = the 3 outputs.`,
      },
      {
        type: 'mcq',
        q: 'A processor latches the data bus before the memory’s access time has passed. What can it read?',
        choices: ['Floating levels or a mixture of bits of the previous word and the new word', 'Always the correct word, just with more noise', 'Always all zeros', 'Always the previous word, never a mixture'],
        answer: 0,
        explain: 'Before the access time the outputs may still be off (Z) or show the previous word, with each bit changing to its new value at its own moment. Only after the access time are all bits guaranteed.',
      },
      {
        type: 'match',
        q: 'Match each memory type with how it is erased or changed.',
        pairs: [
          ['Mask ROM', 'contents fixed by a photomask at the factory'],
          ['PROM', 'programmed once by blowing fuses'],
          ['EPROM', 'erased as a whole with ultraviolet light'],
          ['EEPROM', 'erased electrically, one byte at a time'],
          ['Flash', 'erased electrically, a large block at a time'],
        ],
        explain: 'All but the first two store charge on floating gates; they differ in how much is erased at once (whole chip, a byte, a block).',
      },
      {
        type: 'numeric',
        q: 'How many 16K × 4 chips are needed to build a 64K × 16 memory?',
        answer: 16,
        tolerance: 0,
        calc: '(16/4)*(64/16)',
        explain: R`Width: 16 / 4 = 4 chips side by side. Depth: 64K / 16K = 4 rows. $4 \times 4$ = **16** chips (with a 2-to-4 decoder selecting the row).`,
      },
      {
        type: 'text',
        q: 'A 16K address space (addresses 0000–3FFF) is filled with four 4K × 8 chips, chip 0 at the bottom. Give the address range of **chip 2** in hexadecimal, like 0000-0FFF.',
        answer: EL.memKit.rangeAnswers(0x2000, 0x2fff, 4),
        placeholder: 'e.g. 1000-1FFF',
        explain: 'Each chip covers 4K = 1000h addresses. Chip 0: 0000–0FFF, chip 1: 1000–1FFF, chip 2: **2000–2FFF**, chip 3: 3000–3FFF.',
      },
      {
        type: 'multi',
        q: 'Several memory chips share one data bus. Which statements are true? Select all that apply.',
        choices: [
          'Their outputs must be tri-state',
          'At most one chip may drive the bus at a time',
          'The chip-select inputs come from decoding the high address bits',
          'Every chip must store the same data',
        ],
        answer: [0, 1, 2],
        explain: 'Tri-state outputs let the deselected chips let go of the bus; two drivers at once would cause bus contention. A decoder on the high address bits selects one chip (row) per address. The chips store different parts of the address space, not copies.',
      },
      { type: 'gen', exercise: 'memory-map-range' },
    ],
  });
})();
