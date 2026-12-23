/* Digital → Memory — lesson: Inside SRAM and DRAM cells */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.memKit.fig;

  /* The 6T cell drawn as two cross-coupled inverters with two access transistors. */
  function sixTFig() {
    const b = F(660, 338, 'A six-transistor SRAM cell holding a 1: two inverters connected in a loop keep Q at 1 and its complement at 0; two access transistors, their gates on the word line, connect Q to the bit line BL and the complement node to the bit line BL-bar');
    const C = b.C;
    const xL = 70, xR = 590, yW = 56, yA = 190, q0 = 250, q1 = 410, mid = 330;
    b.line(xL, 34, xL, 296, { c: C.digital, w: 2.6 });
    b.line(xR, 34, xR, 296, { c: C.digital, w: 2.6 });
    b.text(xL, 318, 'BL', { sz: 13.5, mono: 1, b: 2, c: C.digital });
    b.bar(xR, 318, 'BL', { sz: 13.5, b: 2, c: C.digital });
    b.text(xL + 12, 284, 'bit line', { a: 'l', sz: 12, b: 0, c: C.digital });
    b.text(xR - 12, 284, 'bit line', { a: 'r', sz: 12, b: 0, c: C.digital });
    b.line(36, yW, 624, yW, { c: C.accent, w: 2.6 });
    b.text(mid, yW - 12, 'WL (word line)', { sz: 13, c: C.accent });
    [160, 500].forEach((x) => {
      const a = b.mos('n', x, yA, { orient: 'h', gateSide: 'top', len: 90, lead: yA - 22 - yW });
      b.dot(x, yW, { c: C.accent });
      b.line(x < mid ? xL : xR, yA, x < mid ? a.a[0] : a.b[0], yA);
      b.line(x < mid ? a.b[0] : a.a[0], yA, x < mid ? q0 : q1, yA);
      b.text(x, yA + 24, 'access', { sz: 12.5, c: C.digital });
      b.text(x, yA + 40, 'transistor', { sz: 12.5, c: C.digital });
    });
    b.dot(xL, yA, { c: C.digital });
    b.dot(xR, yA, { c: C.digital });
    // the latch
    b.line(q0, 148, q0, 232);
    b.line(q1, 148, q1, 232);
    const i1 = b.inv(mid - 20, 148);
    b.line(q0, 148, mid - 20, 148);
    b.line(i1.out[0], 148, q1, 148);
    const i2 = b.inv(mid + 20, 232, { left: true });
    b.line(q1, 232, mid + 20, 232);
    b.line(i2.out[0], 232, q0, 232);
    b.dot(q0, yA);
    b.dot(q1, yA);
    b.text(q0 - 2, 136, 'Q = 1', { a: 'r', sz: 13.5, mono: 1, b: 2 });
    b.bar(q1 + 2, 136, 'Q', { a: 'l', sz: 13.5, b: 2 });
    b.text(q1 + 15, 136, '= 0', { a: 'l', sz: 13.5, mono: 1, b: 2 });
    b.text(mid, yA - 2, 'latch: two inverters', { sz: 12.5, b: 0, c: C.muted });
    b.text(mid, yA + 14, 'in a loop', { sz: 12.5, b: 0, c: C.muted });
    b.text(mid, 272, 'each inverter = one PMOS + one NMOS', { sz: 12.5, b: 0, c: C.muted });
    return b.svg();
  }

  /* One half of the cell at transistor level: who wins during a read, and during a write. */
  function rwFig() {
    const b = F(724, 406, 'Two panels, each showing one half of an SRAM cell at transistor level: a PMOS pull-up to V DD, an NMOS pull-down to ground, the storage node between them, and the access transistor from the node to the bit line. Left, a read of the side that stores 0: the bit line was precharged to V DD, so current flows from the bit line through the access transistor and the pull-down NMOS to ground; the pull-down is stronger than the access transistor, so the node rises only a little and the 0 survives. Right, writing a 0 over a stored 1: the write driver holds the bit line at 0 volts, so current flows from V DD through the weak PMOS pull-up and the access transistor into the bit line; the access transistor is stronger than the pull-up, so the node is dragged below the switching point and the cell flips.');
    const C = b.C;
    const half = (px, read) => {
      b.panel(px, 8, 347, 390, read ? 'Read: the side that stores 0' : 'Write: a 0 over a stored 1');
      const xB = px + 44, xT = px + 118, xN = px + 216, yA = 196, yV = 78, yG = 324;
      const hot = C.analog;
      b.line(xB, 62, xB, 246, { c: C.digital, w: 2.6 });
      b.text(xB, 54, 'BL', { sz: 13, mono: 1, b: 2, c: C.digital });
      b.text(xB + 10, 78, read ? 'starts at V_{DD},' : 'held at 0 V by', { a: 'l', sz: 12.5, c: C.digital });
      b.text(xB + 10, 95, read ? 'sags about 100 mV' : 'the write driver', { a: 'l', sz: 12.5, c: C.digital });
      // access transistor
      const a = b.mos('n', xT, yA, { orient: 'h', gateSide: 'top', len: 80, lead: 16, on: true, c: hot, gc: C.wire });
      b.text(xT - 9, a.g[1] + 4, 'WL = 1', { a: 'r', sz: 12.5, mono: 1, b: 2, c: C.accent });
      b.line(xB, yA, a.a[0], yA, { c: hot });
      b.line(a.b[0], yA, xN, yA, { c: hot });
      b.text(xT, yA + 24, 'access NMOS', { sz: 12.5, c: C.digital });
      b.text(xT, yA + 40, read ? 'weaker than' : 'stronger than', { sz: 12, b: 0, c: C.ink });
      b.text(xT, yA + 55, read ? 'the pull-down' : 'the pull-up', { sz: 12, b: 0, c: C.ink });
      // pull-up and pull-down
      b.line(xN - 28, yV, xN + 28, yV, { c: C.pos, w: 2.6 });
      b.text(xN, yV - 8, 'V_{DD}', { sz: 12.5, c: C.pos });
      const p = b.mos('p', xN, 126, { gateSide: 'right', lead: 24.8, on: !read, c: read ? C.wire : hot, gc: C.wire });
      b.line(xN, yV, xN, p.a[1], { c: read ? C.wire : hot });
      b.line(xN, p.b[1], xN, yA, { c: read ? C.wire : hot });
      const n = b.mos('n', xN, 284, { gateSide: 'right', lead: 34, on: read, c: read ? hot : C.wire, gc: C.wire });
      b.line(xN, yA, xN, n.a[1], { c: read ? hot : C.wire });
      b.line(xN, n.b[1], xN, yG, { c: read ? hot : C.wire });
      b.gnd(xN, yG, { c: read ? hot : C.wire });
      b.line(p.g[0], p.g[1], n.g[0], n.g[1]);
      b.line(p.g[0], yA, p.g[0] + 14, yA);
      b.dot(p.g[0], yA);
      b.bar(p.g[0] + 19, yA + 4.5, 'Q', { a: 'l', sz: 13, b: 2 });
      b.text(p.g[0] + 31, yA + 4.5, read ? '= 1' : '= 0', { a: 'l', sz: 13, mono: 1, b: 2 });
      b.dot(xN, yA, { c: hot });
      b.text(xN - 8, yA - 9, read ? 'Q = 0' : 'Q = 1', { a: 'r', sz: 13, mono: 1, b: 2 });
      b.text(xN - 12, 124, 'pull-up PMOS', { a: 'r', sz: 12.5, c: C.analog });
      b.text(xN - 12, 140, read ? 'off' : 'on, but weak', { a: 'r', sz: 12, b: 0, c: read ? C.muted : C.ink });
      b.text(xN - 12, 290, 'pull-down NMOS', { a: 'r', sz: 12.5, c: C.digital });
      b.text(xN - 12, 306, read ? 'on, the strongest' : 'off', { a: 'r', sz: 12, b: 0, c: read ? C.ink : C.muted });
      // the current
      if (read) {
        b.flow(xB, 156, 0, 1);
        b.flow((a.b[0] + xN) / 2, yA, 1, 0);
        b.flow(xN, 232, 0, 1);
        b.text(px + 174, 366, 'The node is lifted a little, but stays below the', { sz: 12.5, b: 0 });
        b.text(px + 174, 383, 'switching point: the 0 survives the read.', { sz: 12.5, b: 0 });
      } else {
        b.flow(xN, 172, 0, 1);
        b.flow((a.b[0] + xN) / 2, yA, -1, 0);
        b.flow(xB, 228, 0, 1);
        b.text(px + 174, 366, 'The node is dragged below the switching point:', { sz: 12.5, b: 0 });
        b.text(px + 174, 383, 'the latch flips and now holds 0.', { sz: 12.5, b: 0 });
      }
      b.dot(xB, yA, { c: hot });
    };
    half(8, true);
    half(369, false);
    return b.svg();
  }

  /* 2-D organization: row decoder, cell array, precharge, sense amplifiers and column multiplexer. */
  function arrayFig() {
    const nC = 12, nR = 8, cw = 26, ch = 26, x0 = 190, y0 = 100, sel = 3;
    const b = F(720, 436, 'Two-dimensional memory organization: the row address goes to a row decoder that raises one word line; all cells of that row drive their bit lines; precharge circuits sit above the array and sense amplifiers below it; a column multiplexer, steered by the column address, passes one word of the row to the data pins');
    const C = b.C;
    const xR = x0 + nC * cw, yB = y0 + nR * ch, xm = x0 + (nC * cw) / 2;
    // row decoder
    b.rect(44, y0, 96, nR * ch, { fill: C.panel, c: C.ink, w: 2, r: 6 });
    b.text(92, y0 + (nR * ch) / 2 - 4, 'row', { sz: 13, b: 2 });
    b.text(92, y0 + (nR * ch) / 2 + 13, 'decoder', { sz: 13, b: 2 });
    b.busline([[92, 40], [92, y0]], { head: 'end' });
    b.text(92, 30, 'row address', { sz: 13, c: C.digital });
    // precharge
    b.rect(x0, 54, nC * cw, 24, { fill: C.panel, c: C.ink, w: 1.6, r: 4 });
    b.text(xm, 70.5, 'precharge', { sz: 12.5 });
    // bit lines behind the cells
    for (let c = 0; c < nC; c++) [-4.5, 4.5].forEach((d) => b.line(x0 + c * cw + cw / 2 + d, 78, x0 + c * cw + cw / 2 + d, yB + 12, { c: C.digital, w: 1.3, cap: 'butt' }));
    for (let r = 0; r < nR; r++) {
      const y = y0 + r * ch, on = r === sel;
      b.line(140, y + ch / 2, xR + 6, y + ch / 2, { c: on ? C.accent : C.line, w: on ? 2.8 : 1.2 });
      for (let c = 0; c < nC; c++) b.rect(x0 + c * cw + 5, y + 5, cw - 10, ch - 10, { fill: on ? C.accent : C.panel, fop: on ? 0.25 : 1, c: on ? C.accent : C.muted, w: on ? 2 : 1.2, r: 3 });
    }
    b.text(165, y0 + sel * ch + ch / 2 - 7, 'WL', { sz: 12.5, mono: 1, b: 2, c: C.accent });
    // sense amplifiers and column multiplexer
    b.rect(x0, yB + 12, nC * cw, 26, { fill: C.panel, c: C.ink, w: 1.6, r: 4 });
    b.text(xm, yB + 29.5, 'sense amplifiers', { sz: 12.5 });
    const ym = yB + 52;
    b.line(xm, yB + 38, xm, ym, { c: C.digital, w: 3.4, cap: 'butt' });
    b.poly([[x0, ym], [xR, ym], [xR - 38, ym + 40], [x0 + 38, ym + 40]], { fill: C.panel, c: C.ink, w: 2 });
    b.text(xm, ym + 25, 'column multiplexer', { sz: 12.5 });
    b.busline([[xm, ym + 40], [xm, ym + 74]], { head: 'end' });
    b.text(xm + 14, ym + 66, 'data: one word', { a: 'l', sz: 13, c: C.digital });
    b.busline([[44, ym + 20], [x0 + 18, ym + 20]], { head: 'end' });
    b.text(44, ym + 8, 'column address', { a: 'l', sz: 13, c: C.digital });
    // notes on the right
    const xn = xR + 22;
    b.text(xn, 96, 'bit lines:', { a: 'l', sz: 12.5, c: C.digital });
    b.text(xn, 113, 'every cell of a column', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    b.text(xn, 130, 'hangs on the same pair', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    const ys = y0 + sel * ch + ch / 2;
    b.text(xn, ys + 4.5, 'the selected row:', { a: 'l', sz: 12.5, c: C.accent });
    b.text(xn, ys + 21.5, 'all of its cells drive', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    b.text(xn, ys + 38.5, 'their bit lines at once', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    b.text(xn, yB + 29.5, 'one for each column', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    return b.svg();
  }

  /* The 1T1C DRAM cell with the bit-line capacitance. */
  function dramFig() {
    const b = F(620, 310, 'A one-transistor, one-capacitor DRAM cell: the word line drives the gate of an access transistor that connects the bit line to a small storage capacitor C s; the long bit line has its own, several times larger capacitance C BL to ground, drawn dashed because it is the wire itself and not a component');
    const C = b.C;
    const xB = 190, yW = 56, yA = 150, xS = 420;
    b.line(60, yW, 560, yW, { c: C.accent, w: 2.6 });
    b.text(310, yW - 12, 'WL (word line)', { sz: 13, c: C.accent });
    b.line(xB, 34, xB, 262, { c: C.digital, w: 2.6 });
    b.text(xB, 284, 'BL (bit line)', { sz: 13, c: C.digital });
    const a = b.mos('n', 300, yA, { orient: 'h', gateSide: 'top', len: 100, lead: yA - 22 - yW });
    b.dot(300, yW, { c: C.accent });
    b.line(xB, yA, a.a[0], yA);
    b.dot(xB, yA, { c: C.digital });
    b.line(a.b[0], yA, xS, yA);
    b.text(300, yA + 24, 'access transistor', { sz: 12.5, c: C.digital });
    b.cap(xS, yA, xS, 232, { lead: C.wire });
    b.gnd(xS, 232);
    b.dot(xS, yA);
    b.text(xS + 10, yA - 10, 'storage node', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    b.text(xS + 22, 190, 'C_{s}', { a: 'l', sz: 14, b: 2 });
    b.text(xS + 22, 208, 'a few tens of fF', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    // the capacitance of the bit line: the wire itself, not a part
    b.wire([[xB, 206], [112, 206]], { c: C.muted, w: 1.8, dash: '5 4' });
    b.cap(112, 206, 112, 250, { c: C.muted, lead: C.muted });
    b.gnd(112, 250, { c: C.muted });
    b.text(96, 222, 'C_{BL}', { a: 'r', sz: 14, b: 2, c: C.muted });
    b.text(96, 240, 'several', { a: 'r', sz: 12.5, b: 0, c: C.muted });
    b.text(96, 256, 'times C_{s}', { a: 'r', sz: 12.5, b: 0, c: C.muted });
    return b.svg();
  }

  /* Charge sharing of the example as two tanks: width = capacitance, level = voltage, area = charge. */
  function shareFig(given) { // given: only the state before the read
    const VDD = 1.2, Cs = 24, CBL = 120, Vc = 1.2;
    const Vf = (Cs * Vc + (CBL * VDD) / 2) / (Cs + CBL); // 0.7 V
    const b = given
      ? F(363, 334, 'The cell and the bit line before the read, drawn as two tanks whose width is the capacitance and whose level is the voltage: the wide bit-line tank of 120 femtofarads stands at 0.6 volts, half of V DD, and the narrow cell tank of 24 femtofarads at 1.2 volts; the word line is off')
      : F(724, 334, 'Charge sharing in the example, drawn as two tanks whose width is the capacitance and whose level is the voltage. Before: the wide bit-line tank of 120 femtofarads stands at 0.6 volts, half of V DD, and the narrow cell tank of 24 femtofarads at 1.2 volts; the word line is off. After the word line turns on, both stand at the same level of 0.7 volts: the bit line has risen by only 100 millivolts and the cell has fallen from 1.2 to 0.7 volts.');
    const C = b.C;
    const yB = 252, pxV = 132;
    const Y = (v) => yB - v * pxV;
    const panel = (px, title, after) => {
      b.panel(px, 8, 347, 318, title);
      const gap = 46, x1 = px + 58, w1 = CBL * 1.45, x2 = x1 + w1 + gap, w2 = Cs * 1.45, yT = Y(1.32);
      // voltage scale
      b.line(px + 48, yT, px + 48, yB, { c: C.muted, w: 1.5 });
      [[0, '0'], [0.6, '0.6 V'], [1.2, '1.2 V']].forEach(([v, s]) => {
        b.line(px + 43, Y(v), px + 48, Y(v), { c: C.muted, w: 1.5 });
        b.text(px + 40, Y(v) + 4, s, { a: 'r', sz: 11.5, mono: 1, b: 0, c: C.muted });
      });
      const v1 = after ? Vf : VDD / 2, v2 = after ? Vf : Vc;
      b.rect(x1, Y(v1), w1, yB - Y(v1), { fill: C.accent, fop: 0.28, c: 'none', w: 0 });
      b.rect(x2, Y(v2), w2, yB - Y(v2), { fill: C.accent, fop: 0.28, c: 'none', w: 0 });
      b.line(x1, Y(v1), x1 + w1, Y(v1), { c: C.accent, w: 2.2, cap: 'butt' });
      b.line(x2, Y(v2), x2 + w2, Y(v2), { c: C.accent, w: 2.2, cap: 'butt' });
      // the pipe between them with the access transistor as a valve
      const yp = yB - 16;
      if (after) b.rect(x1 + w1, yp, gap, 16, { fill: C.accent, fop: 0.28, c: 'none', w: 0 });
      b.wire([[x1, yT], [x1, yB], [x2 + w2, yB], [x2 + w2, yT]], { c: C.ink, w: 2.2 });
      b.wire([[x1 + w1, yT], [x1 + w1, yp], [x2, yp], [x2, yT]], { c: C.ink, w: 2.2 });
      const xv = x1 + w1 + gap / 2;
      if (!after) b.line(xv, yp - 5, xv, yB, { c: C.bad, w: 4, cap: 'butt' });
      b.text(xv, yp - 26, 'WL', { sz: 12.5, mono: 1, b: 2, c: after ? C.good : C.bad });
      b.text(xv, yp - 11, after ? 'on' : 'off', { sz: 12.5, c: after ? C.good : C.bad });
      // names
      b.text(x1 + w1 / 2, yB + 21, 'bit line: C_{BL} = 120 fF', { sz: 12.5 });
      b.text(x2 + w2 / 2, yB + 21, 'cell:', { sz: 12.5 });
      b.text(x2 + w2 / 2, yB + 38, 'C_{s} = 24 fF', { sz: 12.5 });
      if (!after) {
        b.text(x1 + w1 / 2, Y(v1) - 8, '0.6 V = V_{DD}/2', { sz: 13, c: C.accent });
        b.text(x2 - 6, Y(v2) + 4.5, '1.2 V', { a: 'r', sz: 13, c: C.accent });
        b.text(x1 + w1 / 2, yB + 55, 'precharged, then left floating', { sz: 12, b: 0, c: C.muted });
      } else {
        b.line(x1, Y(0.6), x1 + w1, Y(0.6), { c: C.muted, w: 1.4, dash: '4 4', cap: 'butt' });
        b.text(x1 + w1 / 2, Y(v1) - 9, '0.7 V: up by ΔV = 100 mV', { sz: 13, c: C.accent });
        b.arrow(x2 + w2 / 2, Y(Vc) + 2, x2 + w2 / 2, Y(v2) - 4, { c: C.bad, w: 2, head: 8 });
        b.text(x2 - 6, Y(v2) + 4.5, '0.7 V', { a: 'r', sz: 13, c: C.bad });
        b.text(x1 + w1 / 2, yB + 55, 'the same charge, spread over both', { sz: 12, b: 0, c: C.muted });
      }
    };
    panel(8, 'Before: word line off', false);
    if (given) return b.svg();
    panel(369, 'After: word line on, the charge is shared', true);
    return b.svg();
  }

  /* Refresh: a leaking 1 restored every 64 ms, and the refresh commands that work through the rows. */
  function refreshFig() {
    const VDD = 1.2, tau = 180, tR = 64;
    const b = F(724, 372, 'Top: the voltage of a DRAM cell that stores a 1, plotted against time for 200 milliseconds. It leaks down exponentially from 1.2 volts and is restored to 1.2 volts by a refresh every 64 milliseconds, so it never gets near 0.6 volts, half of V DD, where the read signal would be zero. A dashed curve shows the same cell without refresh: it reaches 0.6 volts after about 125 milliseconds and the 1 is lost. Bottom: the refresh commands inside one 64 millisecond interval for a memory of 4096 rows: one row every 15.6 microseconds, row 0, row 1, row 2 and so on up to row 4095, then row 0 again.');
    const C = b.C;
    const P = b.axes({ x: 76, y: 34, w: 600, h: 132 }, { x0: 0, x1: 200, y0: 0, y1: 1.32, xt: [0, 64, 128, 192], yt: [0, 0.6, 1.2], fy: (v) => (v ? v.toFixed(1) + ' V' : '0'), fx: (v) => v + (v === 192 ? ' ms' : '') });
    b.text(76, 20, 'voltage of a cell that stores a 1', { a: 'l', sz: 12.5 });
    b.line(P.X(0), P.Y(0.6), P.X(200), P.Y(0.6), { c: C.muted, w: 1.5, dash: '5 4', cap: 'butt' });
    b.text(P.X(4), P.Y(0.6) + 17, 'V_{DD}/2: at this level the read signal is zero', { a: 'l', sz: 12, b: 0, c: C.muted });
    // without refresh
    b.curve((t) => VDD * Math.exp(-t / tau), P, tR, 200, { c: C.bad, w: 2, dash: '6 5' });
    const tx = tau * Math.log(2);
    b.circle(P.X(tx), P.Y(0.6), 4, { fill: C.bad, c: 'none', w: 0 });
    b.text(P.X(tx) + 10, P.Y(0.6) - 9, 'without refresh: the 1 is lost', { a: 'l', sz: 12.5, c: C.bad, halo: 1 });
    // with refresh every 64 ms
    for (let k = 0; k * tR < 200; k++) {
      const t0 = k * tR, t1 = Math.min(200, t0 + tR);
      b.curve((t) => VDD * Math.exp(-(t - t0) / tau), P, t0, t1, { c: C.accent, w: 2.6, n: 60 });
      if (t1 < 200) {
        b.line(P.X(t1), P.Y(VDD * Math.exp(-tR / tau)), P.X(t1), P.Y(VDD), { c: C.accent, w: 2.6 });
        b.text(P.X(t1), P.Y(VDD) - 9, 'refresh', { sz: 12.5, c: C.accent });
      }
    }
    // the refresh commands of one interval
    const y2 = 300;
    const X2 = (us) => 96 + us * 5.6;
    const tI = (64000 / 4096);
    b.text(76, 232, 'inside one 64 ms interval: 4096 rows, refreshed one after the other', { a: 'l', sz: 12.5 });
    b.line(X2(-3), y2, X2(88), y2, { c: C.muted, w: 1.5 });
    for (let k = 0; k <= 5; k++) {
      const x = X2(k * tI);
      b.rect(x - 4, y2 - 22, 8, 22, { fill: C.accent, fop: 0.8, c: C.accent, w: 1.2, r: 2 });
      b.text(x, y2 + 18, 'row ' + k, { sz: 12, b: 0, c: C.ink });
      b.text(x, y2 + 35, (k * tI).toFixed(1).replace(/\.0$/, '') + (k === 5 ? ' µs' : ''), { sz: 11.5, mono: 1, b: 0, c: C.muted });
    }
    b.dim(X2(0), X2(tI), y2 - 34, '', { c: C.accent });
    b.text(X2(tI) + 10, y2 - 30, 't_{REFI} = 64 ms / 4096 = 15.6 µs', { a: 'l', sz: 12.5, c: C.accent });
    b.text(X2(88) + 8, y2 - 6, '… row 4095,', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(X2(88) + 8, y2 + 11, 'then row 0 again', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  /* RAS/CAS: the address in two halves over the same pins. */
  function rasCasFig() {
    const b = F(724, 326, 'Timing diagram of a DRAM access with multiplexed address. The address pins first carry the row address, then the column address. Step 1: RAS-bar falls and latches the row address; the row is opened and read into the sense amplifiers. Step 2: CAS-bar falls and latches the column address; one word of the row appears on the data pins. Step 3: both strobes rise; the row is closed and the bit lines are precharged for the next access.');
    const C = b.C;
    const X = (t) => 124 + t * 5.7;
    const t1 = 26, t2 = 60, t3 = 90, tEnd = 100;
    const lab = (y, s, bar) => (bar ? b.bar(108, y + 4.5, s, { a: 'r', sz: 12.5, b: 2 }) : b.text(108, y + 4.5, s, { a: 'r', sz: 12.5, mono: 1, b: 2 }));
    [[t1, 1], [t2, 2], [t3, 3]].forEach(([t, n]) => {
      b.line(X(t), 40, X(t), 212, { c: C.accent, w: 1.4, dash: '4 4', cap: 'butt' });
      b.num(X(t), 26, n);
    });
    lab(62, 'ADDR');
    b.zline(X(0), X(6), 62);
    b.busv(X(6), X(30), 62, '', { h: 22 });
    b.text(X(15.5), 66.3, 'row address', { sz: 12.5, b: 0 });
    b.zline(X(30), X(36), 62);
    b.busv(X(36), X(64), 62, '', { h: 22 });
    b.text(X(47.5), 66.3, 'column address', { sz: 12.5, b: 0 });
    b.zline(X(64), X(tEnd), 62);
    lab(104, 'RAS', true);
    b.steps(X, 116, 92, [[0, 1], [t1, 0], [t3, 1]], tEnd, { sl: 6, c: C.accent, w: 2.6 });
    lab(146, 'CAS', true);
    b.steps(X, 158, 134, [[0, 1], [t2, 0], [t3, 1]], tEnd, { sl: 6, c: C.accent, w: 2.6 });
    lab(192, 'DATA');
    b.zline(X(0), X(70), 192);
    b.busv(X(70), X(t3 + 3), 192, '', { h: 22, c: C.good, fill: C.good, fop: 0.14 });
    b.text(X(79.5), 196.3, 'data out', { sz: 12.5, b: 0, c: C.good });
    b.zline(X(t3 + 3), X(tEnd), 192);
    const leg = (y, n, name, s) => {
      b.num(134, y - 4.5, n);
      let x = 152;
      if (name) {
        b.bar(x, y, name, { a: 'l', sz: 12.5, b: 2 });
        x += name.length * 7.5 + 6;
      }
      b.text(x, y, s, { a: 'l', sz: 12.5, b: 0 });
    };
    leg(246, 1, 'RAS', 'falls: the row address is latched, the row is read into the sense amplifiers');
    leg(272, 2, 'CAS', 'falls: the column address is latched, one word of the row goes out');
    leg(298, 3, '', 'both rise: the row is closed and the bit lines are precharged again');
    return b.svg();
  }

  /* SDRAM and DDR: a read command, the CAS latency, and data on one or on both clock edges. */
  function ddrFig() {
    const b = F(724, 282, 'Timing diagram with a clock, a command line and two data lines. A READ command is taken on a rising clock edge. After the CAS latency, drawn here as 2 clock cycles, the data burst starts. SDRAM puts out one word per clock cycle: D0 to D3 in four cycles. DDR SDRAM puts out a word on every clock edge, rising and falling: D0 to D7 in the same four cycles.');
    const C = b.C;
    const X = (t) => 156 + t * 84;
    const tEnd = 6.2;
    const lab = (y, s) => b.text(104, y + 4.5, s, { a: 'r', sz: 12.5, b: 2 });
    for (let k = 0; k <= 6; k++) b.line(X(k), 34, X(k), 262, { c: C.grid, w: 1.2 });
    lab(56, 'clock');
    const ck = [[-0.5, 0]];
    for (let k = 0; k <= 6; k++) ck.push([k, 1], [k + 0.5, 0]);
    b.steps(X, 68, 44, ck.filter((p) => p[0] < tEnd), tEnd, { c: C.ink });
    lab(104, 'command');
    b.zline(X(-0.5), X(-0.3), 104);
    b.busv(X(-0.3), X(0.3), 104, 'READ', { h: 22, c: C.accent, fill: C.accent, fop: 0.14, mono: 1 });
    b.zline(X(0.3), X(tEnd), 104);
    b.dim(X(0), X(2), 140, 'CAS latency (here 2 cycles)', { c: C.ink, sz: 12.5 });
    lab(180, 'SDRAM data');
    b.zline(X(-0.5), X(2), 180);
    for (let k = 0; k < 4; k++) b.busv(X(2 + k), X(3 + k), 180, 'D' + k, { h: 22, mono: 1, c: C.ink, b: 0 });
    b.zline(X(6), X(tEnd), 180);
    lab(236, 'DDR data');
    b.zline(X(-0.5), X(2), 236);
    for (let k = 0; k < 8; k++) b.busv(X(2 + k / 2), X(2.5 + k / 2), 236, 'D' + k, { h: 22, mono: 1, c: C.good, fill: C.good, fop: 0.14, b: 0 });
    b.zline(X(6), X(tEnd), 236);
    b.text(X(4), 208, 'one word per clock cycle', { sz: 12, b: 0, c: C.muted, halo: 1 });
    b.text(X(4), 266, 'one word on every edge, rising and falling', { sz: 12, c: C.good, halo: 1 });
    return b.svg();
  }

  /* Cell areas to scale, in units of F² (F = smallest feature of the process). */
  function densityFig() {
    const b = F(704, 300, 'Three squares of the same size, each 12 F on a side, where F is the smallest feature the manufacturing process can make. The first is filled by a single six-transistor SRAM cell of about 140 F squared. The second holds 24 DRAM cells of 6 F squared each. The third holds 36 NAND flash cells of 4 F squared each.');
    const C = b.C;
    const f = 13, s = 12 * f, y0 = 62;
    const box = (x, title, sub, cols, rows, col, note) => {
      b.text(x + s / 2, 30, title, { sz: 13.5, b: 2 });
      b.text(x + s / 2, 48, sub, { sz: 12.5, b: 0, c: C.muted });
      const cw = s / cols, chh = s / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) b.rect(x + c * cw + 1.5, y0 + r * chh + 1.5, cw - 3, chh - 3, { fill: col, fop: 0.22, c: col, w: 1.5, r: 3 });
      b.rect(x, y0, s, s, { c: C.ink, w: 1.6 });
      b.text(x + s / 2, y0 + s + 21, note, { sz: 12.5 });
    };
    box(36, '6T SRAM', 'about 140 F^{2} per cell', 1, 1, C.accent, '1 cell');
    b.text(36 + s / 2, y0 + s / 2 - 4, 'one cell:', { sz: 12.5, c: C.accent });
    b.text(36 + s / 2, y0 + s / 2 + 13, '6 transistors', { sz: 12.5, c: C.accent });
    box(274, 'DRAM', '6 F^{2} per cell', 4, 6, C.analog, '24 cells');
    box(512, 'NAND flash', '4 F^{2} per cell', 6, 6, C.good, '36 cells, 3 or 4 bits in each');
    // the scale
    b.dim(36, 36 + s, y0 + s + 46, '12 F', { c: C.muted, below: true, sz: 12 });
    b.text(228, y0 + s + 62, 'F = the smallest feature the manufacturing process can make', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  }

  EL.lesson({
    id: 'sram-dram',
    subcategory: 'memory',
    title: 'Inside SRAM and DRAM cells',
    summary: 'Open up a RAM chip: the six-transistor SRAM cell with its precharged bit lines and sense amplifier, the two-dimensional cell array, the one-transistor DRAM cell that shares a tiny charge with a long bit line and must be refreshed, RAS/CAS addressing, SDRAM and DDR — and how SRAM, DRAM and flash compare.',
    level: 'advanced',
    minutes: 50,
    objectives: [
      'Explain how a 6T SRAM cell holds a bit and how it is read with precharge and a sense amplifier, and written by overpowering it',
      'Describe the 2-D organization of a memory array with row decoder, sense amplifiers and column multiplexer',
      R`Calculate the bit-line voltage change of a DRAM read with $\Delta V = (V_{cell} - V_{DD}/2)\,C_s/(C_s + C_{BL})$ and explain why a DRAM read is destructive`,
      'Work out refresh intervals and explain RAS/CAS addressing, SDRAM and DDR',
      'Compare SRAM, DRAM and flash in speed, density, volatility and use',
    ],
    references: [
      { book: 'mano', where: 'Chapter 7, sections 7-3 SRAM Integrated Circuits (the static RAM cell, bit slices, coincident selection), 7-5 DRAM ICs (DRAM cell, bit slice, refresh), 7-6 DRAM Types (SDRAM, DDR SDRAM, RDRAM) and 7-7 Arrays of Dynamic RAM ICs' },
      { book: 'brown', where: 'Appendix B, section B.9 Static Random Access Memory (SRAM), with B.9.1 SRAM Blocks in PLDs' },
      { book: 'hwang', where: 'Chapter 8, section 8.5 Static Random Access Memory' },
      { book: 'kleitz', where: 'Chapter 16, Semiconductor, Magnetic, and Optical Memory (16-2 Static RAMs, 16-3 Dynamic RAMs)' },
      { book: 'maini', where: 'Chapter 15, Computer Fundamentals (15.5 Random Access Memory)' },
      { book: 'sarkar', where: 'Chapter 3, Memory (3.4 Different Semiconductor Memories)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.11.6 RAM)' },
    ],
    tags: ['SRAM', 'DRAM', '6T cell', '1T1C cell', 'bit line', 'word line', 'sense amplifier', 'precharge', 'charge sharing', 'refresh', 'RAS', 'CAS', 'SDRAM', 'DDR', 'flash'],
    blocks: [
      {
        type: 'text',
        md:
          'Your laptop has two very different kinds of RAM. Inside the processor are a few megabytes of **cache** that answer in about a nanosecond. On the circuit board are 16 GB of **main memory** that take tens of nanoseconds. Why not build all of it from the fast kind? Because the fast kind needs six transistors for every bit, and the slow kind needs one transistor and one tiny capacitor. That factor in size is the whole story of this lesson.\n\n' +
          'In the previous lesson a memory was a box with address, data and control pins. Now we open the box and look at a single bit: first the static cell (**[[SRAM]]**), then the dynamic cell (**[[DRAM]]**).',
      },
      { type: 'text', md: '## The six-transistor SRAM cell' },
      {
        type: 'text',
        md:
          'You already know a circuit that remembers a bit with no clock at all: two inverters in a loop, the heart of every [[Latch|latch]]. If $Q = 1$, the first inverter makes $\\overline{Q} = 0$, the second turns that back into $Q = 1$ — the loop holds itself up for as long as the power is on. Built in [[CMOS]], each inverter is one PMOS and one NMOS transistor: four transistors.\n\n' +
          'A memory needs to reach the cell, so the **[[6T SRAM cell]]** adds two NMOS **access transistors**. Their gates are on the **[[Word line|word line]]** of the row. When the word line is high they connect the two storage nodes to a pair of **[[Bit line|bit lines]]**, BL and $\\overline{\\text{BL}}$, which run down the whole column. When it is low, the cell is isolated and just keeps its bit.',
      },
      {
        type: 'figure',
        svg: sixTFig(),
        caption: R`The 6T SRAM cell, here holding a 1: a latch of two cross-coupled inverters (four transistors) plus two access transistors controlled by the word line. The cell always holds both $Q$ and $\overline{Q}$, and it uses both bit lines.`,
      },
      {
        type: 'steps',
        title: 'Reading an SRAM cell',
        items: [
          { title: 'Precharge', md: R`Both bit lines are charged to $V_{DD}$ and left floating. They are long wires with a large capacitance.` },
          { title: 'Open the word line', md: R`The access transistors turn on. On the side where the cell stores 0, current flows from the bit line through the access transistor and the inverter's NMOS to ground, so that bit line starts to fall — slowly, because it has a large capacitance and the cell transistors are tiny. The other bit line stays at $V_{DD}$.` },
          { title: 'Sense', md: R`After a short time the difference between BL and $\overline{\text{BL}}$ is only about a hundred millivolts. A **[[Sense amplifier|sense amplifier]]** — itself a latch that is very sensitive to a small difference — tips to the side of the lower bit line and produces a full logic level.` },
          { title: 'Close and precharge again', md: 'The word line goes low, the precharge circuit pulls both bit lines back to the supply, ready for the next access. The cell still holds its bit: an SRAM read is **not destructive**.' },
        ],
      },
      {
        type: 'text',
        md:
          R`There is a delicate balance here. During the read the node storing 0 is pulled *up* a little by the precharged bit line. If it rose too far, past the switching point of the other inverter, the cell would flip and the read would destroy the bit. To prevent that, the cell's pull-down NMOS transistors are made stronger than the access transistors. Writing needs the opposite balance: the **write drivers** pull one bit line hard to 0 (and keep the other at $V_{DD}$), and the access transistor must be stronger than the cell's weak PMOS pull-up, so the node storing 1 is dragged below the switching point and the loop flips to the new value.`,
      },
      {
        type: 'figure',
        svg: rwFig(),
        caption: R`One half of the cell in each case, with the path of the current in orange. A read and a write use the same access transistor, so its strength must sit *between* the two transistors of the inverter: weaker than the pull-down NMOS (or a read would flip the cell), stronger than the pull-up PMOS (or a write could not).`,
      },
      {
        type: 'sim',
        id: 'sram-cell-inside',
        caption: R`A 6T cell at transistor level with its bit lines, precharge, sense amplifier and write drivers. Press **Read** and watch one bit line sag by about a hundred millivolts while the other stays up, and the small bump on the node that stores 0. Then **Write 0** / **Write 1**: the drivers overpower the cell and the loop flips. Use **Step by step** to stop after every phase.`,
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Why are both bit lines precharged to the supply voltage before an SRAM read?',
          choices: [
            'So the cell only has to pull one of them down a little, and the sense amplifier can detect the small difference quickly',
            'So the cell receives the energy it needs to keep its data',
            'Because the cell can only drive its bit lines high, never low',
            'To erase the cell before it is read',
          ],
          answer: 0,
          explain: 'The tiny cell cannot drive a long bit line quickly through a full swing. Starting from a known level, the cell only has to discharge one line slightly; the sense amplifier turns that small difference into a full logic level.',
        },
      },
      { type: 'text', md: '## Thousands of cells in a 2-D array' },
      {
        type: 'text',
        md:
          'A memory of 64 Kbit could in principle be 65,536 rows of one bit — but that needs a decoder with 65,536 outputs and bit lines tens of millimeters long. Instead the cells are arranged in a **square-ish array**. The address is split into two parts:\n\n' +
          '* the **row address** goes to the row decoder and raises one word line — the whole row of cells is read at once into the sense amplifiers;\n' +
          '* the **column address** drives a **column multiplexer** that picks the word you asked for out of that row.\n\n' +
          'Precharge circuits sit at the top of each column, sense amplifiers at the bottom. Writing works the same way in reverse: the column multiplexer connects the write drivers to the chosen columns only.',
      },
      {
        type: 'figure',
        svg: arrayFig(),
        caption: 'The 2-D organization. The row decoder raises one word line; every cell of that row drives its bit lines; the sense amplifiers resolve the whole row and the column multiplexer passes one word to the data pins.',
      },
      {
        type: 'example',
        title: 'Organizing a 64 Kbit SRAM',
        problem: 'A 64 Kbit SRAM is built as a square array of 256 × 256 cells and delivers 8-bit words. How many words does it hold, how many address bits are there, and how are they split between rows and columns?',
        steps: [
          R`Words: 65,536 bits / 8 = 8192 = $2^{13}$, so **13** address bits — it is an 8K × 8 memory.`,
          R`256 rows need $\log_2 256 = $ **8 row address bits** (an 8-to-256 row decoder).`,
          R`Each row holds 256 bits = 256 / 8 = 32 words, so the column multiplexer chooses 1 of 32: **5 column address bits** (8 + 5 = 13 ✓).`,
          'One read lights one word line, all 256 cells of that row reach the sense amplifiers, and 32-to-1 multiplexers (one for each of the 8 output bits) pick the word.',
        ],
        answer: '8K × 8: 13 address bits, 8 for the row and 5 for the column.',
      },
      {
        type: 'sim',
        id: 'memory-array',
        params: { mode: '2d', address: 6 },
        caption: 'The same idea at a size you can watch: 8 words of 4 bits stored as 4 rows of 8 cells. A₂A₁ choose the row, A₀ controls the column multiplexers. Bits of neighboring words are interleaved along the row. One difference from the figure above: here the column multiplexers come *before* the sense amplifiers, so four amplifiers serve all eight columns. Both arrangements are used — small SRAMs often share the amplifiers like this, while a DRAM needs one on every column, because every cell of the row must be restored.',
      },
      { type: 'text', md: '## The one-transistor DRAM cell' },
      {
        type: 'text',
        md:
          R`A DRAM cell throws away the latch. All that is left is a small [[Capacitor|capacitor]] $C_s$ — the **storage node** — and one access transistor between it and the bit line: the **[[1T1C DRAM cell]]**. A charged capacitor ($V_{DD}$) is a 1, an empty one (0 V) a 0. Because the capacitor is built as a deep trench or a tall cylinder above the transistor, a DRAM cell takes a fraction of the area of an SRAM cell.`,
      },
      {
        type: 'figure',
        svg: dramFig(),
        caption: R`The 1T1C DRAM cell. $C_s$ is a few tens of femtofarads; the bit line, shared by hundreds of cells, has a capacitance $C_{BL}$ that is several times larger. $C_{BL}$ is drawn dashed because it is not a part: it is the capacitance of the long wire itself.`,
      },
      {
        type: 'text',
        md:
          R`Reading is where the price is paid. The capacitor cannot drive anything: it is far smaller than the bit line it must talk to. So the bit line is precharged to **$V_{DD}/2$**, exactly between a 1 and a 0, and left floating. When the word line opens the transistor, the cell and the bit line become one node and **share their charge**. The total charge stays the same, so the common voltage settles at a weighted average — and since $C_{BL}$ is much bigger, it lands only a little away from $V_{DD}/2$:`,
      },
      {
        type: 'formula',
        tex: R`\Delta V = \left(V_{cell} - \frac{V_{DD}}{2}\right) \frac{C_s}{C_s + C_{BL}}`,
        caption: 'Bit-line change after charge sharing',
        where: [
          ['\\Delta V', 'change of the bit-line voltage from $V_{DD}/2$ (positive for a stored 1, negative for a 0)'],
          ['V_{cell}', 'voltage on the storage capacitor before the read'],
          ['V_{DD}/2', 'precharge level of the bit line'],
          ['C_s', 'storage capacitance of the cell'],
          ['C_{BL}', 'capacitance of the bit line'],
        ],
      },
      {
        type: 'example',
        title: 'How big is the signal?',
        problem: R`A DRAM runs at $V_{DD}$ = 1.2 V. A cell of $C_s$ = 24 fF holding a full 1 is read onto a bit line of $C_{BL}$ = 120 fF. What is $\Delta V$? What would it be for a stored 0, and for a 1 that has leaked down to 0.8 V?`,
        steps: [
          R`Precharge level: $V_{DD}/2 = 0.6$ V. Ratio: $\frac{C_s}{C_s + C_{BL}} = \frac{24}{144} = \frac{1}{6}$.`,
          R`Full 1: $\Delta V = (1.2 - 0.6) \cdot \frac{1}{6} = $ **+100 mV**.`,
          R`Stored 0: $\Delta V = (0 - 0.6) \cdot \frac{1}{6} = $ **−100 mV**.`,
          R`Leaked 1 at 0.8 V: $\Delta V = (0.8 - 0.6) \cdot \frac{1}{6} \approx $ **+33 mV** — a third of the signal. Leak a bit more and the sense amplifier can no longer tell it from noise.`,
        ],
        answer: '+100 mV for a 1, −100 mV for a 0, only +33 mV for a 1 that has leaked to 0.8 V.',
        figure: {
          svg: shareFig(true),
          caption: 'Before the read, as two tanks: the width of a tank is its capacitance and the level is its voltage. The bit line waits at half the supply; the cell holds a full 1.',
        },
        solved: {
          svg: shareFig(),
          caption: R`The full 1 of the example as two connected tanks: the width of a tank is its capacitance, the level is its voltage, and the colored area is the charge. The bit-line tank is five times wider, so pouring the cell into it lifts the level by only 100 mV, and the cell itself ends at the same 0.7 V.`,
        },
      },
      {
        type: 'keys',
        title: 'On the calculator: the full 1 of the example',
        unit: 'V',
        calc: '(1.2-1.2/2)*24e-15/(24e-15+120e-15)',
        caption: R`The f after 24 and 120 is the prefix femto (10⁻¹⁵). The display shows 100 m, that is 100 mV, the +100 mV of the example. Because only the *ratio* of the two capacitances matters, keying 24 and 120 without the prefix gives the same answer. For the leaked 1 change the first 1.2 into 0.8.`,
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes with charge sharing',
        md:
          R`* **Dividing by $C_{BL}$ alone.** The charge spreads over *both* capacitors, so the ratio is $C_s/(C_s + C_{BL})$, not $C_s/C_{BL}$. With 24 fF and 120 fF that is 1/6, not 1/5.` + '\n' +
          R`* **Using the cell voltage instead of the difference.** Only the distance from the precharge level counts: a full 1 at 1.2 V is 0.6 V above $V_{DD}/2$, and that 0.6 V is what gets divided down.` + '\n' +
          R`* **Mixing up the two precharge levels.** SRAM bit lines are precharged to $V_{DD}$ and one of the pair is pulled *down* by the cell. A DRAM bit line is precharged to $V_{DD}/2$, so that a 1 can move it up and a 0 can move it down.` + '\n' +
          R`* **Thinking a bigger bit line gives a bigger signal.** It is the other way around: more cells on a bit line mean a larger $C_{BL}$ and a smaller $\Delta V$. That is why long bit lines are split into short sections, each with its own sense amplifier.`,
      },
      {
        type: 'text',
        md:
          R`Notice what happened to the cell: after charge sharing it sits at the same voltage as the bit line, close to $V_{DD}/2$. Its bit is gone — a **DRAM read is destructive**. The fix is built into every read: the **[[Sense amplifier|sense amplifier]]** amplifies $\Delta V$ until the bit line is at a full 0 or $V_{DD}$, and because the word line is still open, that full level flows back into the cell. Reading a row *restores* the row.` +
          '\n\n' +
          R`And even when nobody reads it, the cell does not keep its charge: tiny leakage currents through the transistor and the junctions drain it within milliseconds to seconds. So every row must be read and restored — **[[Refresh|refreshed]]** — before any of its cells leaks too far. Standard DRAM guarantees retention for **64 ms**, so the memory controller sends refresh commands that work through all rows in that time.`,
      },
      {
        type: 'sim',
        id: 'dram-cell-inside',
        caption: R`One DRAM cell in slow motion (left) and a row of eight leaking cells (right). Press **Read selected cell**: charge sharing gives a small $\Delta V$, the sense amplifier restores a full level. Change $C_{BL}$ and see $\Delta V$ follow the formula. Then switch refresh off, or pick a refresh interval longer than the weakest cell's retention time, and watch the stored 1s turn into errors.`,
      },
      {
        type: 'formula',
        tex: R`t_{REFI} = \frac{t_{ret}}{N_{rows}} \qquad \text{overhead} = \frac{t_{RFC}}{t_{REFI}}`,
        caption: 'Refresh rate and the share of time the memory is busy refreshing',
        where: [
          ['t_{REFI}', 'interval between two refresh commands (one row, or one group of rows, each)'],
          ['t_{ret}', 'guaranteed retention time, e.g. 64 ms'],
          ['N_{rows}', 'number of rows (or row groups) to refresh in that time'],
          ['t_{RFC}', 'time one refresh command keeps the memory busy'],
        ],
      },
      {
        type: 'figure',
        svg: refreshFig(),
        caption: R`Top: a stored 1 leaks away and is topped up at every refresh (drawn for a cell that leaks with a time constant of 180 ms; real cells differ widely, and the weakest one sets the limit). Bottom: the controller does not refresh the whole chip at once. It spreads the rows evenly over the 64 ms, here 4096 of them, one every 15.6 µs.`,
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A DRAM must refresh all of its rows within 64 ms and is refreshed in 8192 steps, evenly spread. How many microseconds apart are the refresh commands?',
          answer: 7.8125,
          tolerance: 0.01,
          calc: { expr: '64000/8192', label: '64 ms = 64,000 µs, shared out over 8192 steps' },
          explain: R`$t_{REFI} = 64\text{ ms} / 8192 = $ **7.8 µs**. If each refresh keeps the chip busy for 350 ns, it spends $350 / 7812.5 \approx 4.5\,\%$ of its time refreshing.`,
        },
      },
      { type: 'text', md: '## Addressing a DRAM: RAS, CAS, SDRAM and DDR' },
      {
        type: 'text',
        md:
          'DRAM chips are huge — billions of cells — and their packages are small, so they save pins by sending the address **in two halves over the same pins**. This is **[[RAS/CAS]]** addressing:\n\n' +
          R`1. The row address is put on the pins and latched with $\overline{\text{RAS}}$ (*row address strobe*). The chip opens that row: the word line rises and thousands of sense amplifiers read and restore the whole row. They now hold it — the **row buffer** or *open page*.` + '\n' +
          R`2. The column address follows on the same pins, latched with $\overline{\text{CAS}}$ (*column address strobe*), and selects data from the row buffer.` + '\n' +
          '3. Before another row can be opened, the current one is closed and the bit lines are **precharged** again.\n\n' +
          'Accesses to the row that is already open skip step 1 and are much faster — memory controllers try hard to keep using the open row.',
      },
      {
        type: 'figure',
        svg: rasCasFig(),
        caption: R`One access with a multiplexed address. The same pins carry the row address first and the column address second; the falling edge of each strobe tells the chip which half it is looking at.`,
      },
      {
        type: 'text',
        md:
          'Modern chips are **[[SDRAM]]** (synchronous DRAM): instead of strobes they take *commands* (activate, read, write, precharge, refresh) on the edges of a clock, have several independent **banks** that can each hold an open row, and deliver a **burst** of several words per read command. The delay from the read command to the first data is a fixed number of clock cycles, the *CAS latency*. **[[DDR]]** SDRAM (double data rate) transfers data on **both edges** of the clock. A DDR4-3200 module has a 1600 MHz clock and makes 3200 million transfers per second; on its 64-bit (8-byte) bus that is a peak of 3200 × 10⁶ × 8 B = 25.6 GB/s. Each generation lowered the supply voltage: DDR 2.5 V, DDR2 1.8 V, DDR3 1.5 V, DDR4 1.2 V, DDR5 1.1 V.',
      },
      {
        type: 'figure',
        svg: ddrFig(),
        caption: R`A read burst (simplified). The command is taken on a clock edge and the first word follows a fixed number of cycles later, the CAS latency. From then on SDRAM delivers one word per clock cycle; DDR delivers one on the rising *and* one on the falling edge, twice as many with the same clock.`,
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Latency versus bandwidth',
        md: 'DDR generations multiplied the **bandwidth** (bytes per second once a burst is running), but the time to reach a random new row has stayed at a few tens of nanoseconds for decades: it is set by charge sharing on long bit lines, not by the interface. That is why processors need SRAM caches.',
      },
      { type: 'text', md: '## SRAM, DRAM and flash compared' },
      {
        type: 'figure',
        svg: densityFig(),
        caption: R`Why main memory is not built from SRAM. Chip designers measure a cell in squares of the smallest feature $F$ their process can make. A 6T SRAM cell needs about 140 of them; a DRAM cell, with its capacitor stacked above or dug below the transistor, needs 6, so about 24 DRAM cells fit where one SRAM cell goes. NAND flash is denser still (typical figures).`,
      },
      {
        type: 'table',
        caption: 'Three ways to store a bit (typical figures, rounded)',
        head: ['', 'SRAM', 'DRAM', 'NAND flash'],
        rows: [
          ['Cell', '6 transistors (a latch)', '1 transistor + 1 capacitor', '1 floating-gate transistor, often 3–4 bits per cell'],
          ['Keeps data without power?', 'no', 'no', '**yes**, for years'],
          ['Needs refresh?', 'no', 'yes, every row within 64 ms', 'no'],
          ['Read', '≈ 1 ns (on-chip)', 'tens of ns', 'tens of µs per page'],
          ['Write', 'as fast as a read', 'as fast as a read', 'slow; must erase a whole block first'],
          ['Wear', 'none', 'none', 'about 10³–10⁵ erase cycles'],
          ['Cost per bit', 'highest', 'medium', 'lowest'],
          ['Used for', 'caches, register files, FPGA [[Block RAM|block RAM]]', 'main memory (DDR SDRAM)', 'SSDs, memory cards, phone storage'],
        ],
      },
      {
        type: 'keypoints',
        items: [
          'A 6T SRAM cell is a latch of two inverters plus two access transistors on the word line; it holds its bit as long as the power is on and is read without being disturbed.',
          'SRAM read: precharge both bit lines, open the word line, let the 0 side pull its bit line down a little, and let the sense amplifier resolve the small difference. Write: drivers overpower the cell through the access transistors.',
          'Memories are 2-D arrays: the row address selects a word line, the column address picks one word of the row through a column multiplexer.',
          R`A DRAM cell is one transistor and one tiny capacitor. A read shares its charge with a large bit line: $\Delta V = (V_{cell} - V_{DD}/2) \cdot C_s/(C_s + C_{BL})$, typically around 100 mV.`,
          'A DRAM read is destructive; the sense amplifier restores the row. Leakage forces a refresh of every row within 64 ms — a few percent of the time.',
          'DRAMs take the row and column addresses in turn on the same pins (RAS/CAS); SDRAM adds a clock, banks and bursts; DDR transfers on both clock edges.',
          'SRAM is fast and expensive (caches), DRAM dense and volatile (main memory), flash non-volatile, slow to write and cheapest (storage).',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'How many transistors does a standard SRAM cell have, and what are they for?',
        choices: [
          'Six: four make two cross-coupled inverters, two connect the cell to the bit lines',
          'One transistor and one capacitor',
          'Four: two NAND gates',
          'Six: one per bit of a 6-bit word',
        ],
        answer: 0,
        explain: 'The 6T cell is a latch of two CMOS inverters (2 × 2 transistors) plus two access transistors controlled by the word line.',
      },
      {
        type: 'numeric',
        q: R`A DRAM with $V_{DD}$ = 1.0 V reads a cell of 25 fF holding a full 1 onto a bit line of 225 fF precharged to $V_{DD}/2$. By how many millivolts does the bit line rise?`,
        answer: 50,
        unit: 'mV',
        tolerance: 0.01,
        calc: '(1-0.5)*25/(25+225)',
        explain: R`$\Delta V = (1.0 - 0.5) \cdot \frac{25}{25 + 225} = 0.5 \cdot 0.1 = $ **50 mV**.`,
      },
      {
        type: 'tf',
        q: 'After a DRAM cell has been read, its data is lost unless it is written back.',
        answer: true,
        explain: 'Charge sharing leaves the cell at almost the bit-line voltage. The sense amplifier drives the bit line to a full level and, with the word line still open, recharges the cell — that write-back is part of every DRAM read.',
      },
      {
        type: 'numeric',
        q: 'A DRAM chip must refresh 16,384 rows (one per refresh command) within 64 ms. How many microseconds may pass between two refresh commands?',
        answer: 3.90625,
        tolerance: 0.01,
        calc: { expr: '64000/16384', label: '64 ms = 64,000 µs, shared out over 16,384 rows' },
        explain: R`$64\text{ ms} / 16,384 = 3.906$ µs ≈ **3.9 µs**.`,
      },
      {
        type: 'mcq',
        q: 'During a write, the write drivers must flip an SRAM cell that stores the opposite value. What must be true of the transistor sizes?',
        choices: [
          'The access transistor must be stronger than the PMOS pull-up of the cell',
          'The PMOS pull-up must be stronger than the access transistor',
          'All six transistors must be the same size',
          'The sense amplifier must be weaker than the cell',
        ],
        answer: 0,
        explain: 'The driver pulls the bit line to 0 through the access transistor, while the cell’s PMOS tries to hold the node at 1. The node only falls below the switching point if the access path wins.',
      },
      {
        type: 'order',
        q: 'Put the steps of a DRAM row read in order.',
        items: [
          'Precharge the bit lines to VDD/2',
          'Raise the word line of the row',
          'Charge sharing moves each bit line slightly up or down',
          'Sense amplifiers drive the bit lines to full levels',
          'The full levels flow back into the cells (restore)',
          'Lower the word line and precharge again',
        ],
        explain: 'Precharge, open the row, share charge, amplify, restore through the still-open transistors, close and precharge.',
      },
      {
        type: 'match',
        q: 'Match each memory with the description that fits it best.',
        pairs: [
          ['SRAM', 'fastest, six transistors per bit, used for caches'],
          ['DRAM', 'one capacitor per bit, must be refreshed, used for main memory'],
          ['NAND flash', 'keeps data without power, erased in blocks, used for SSDs'],
        ],
        explain: 'Speed, density and volatility trade against each other: SRAM is fast but large, DRAM dense but leaky, flash non-volatile but slow to write.',
      },
      {
        type: 'numeric',
        q: 'What is the peak transfer rate, in GB/s, of a DDR4-2400 module with a 64-bit data bus? (2400 million transfers per second.)',
        answer: 19.2,
        tolerance: 0.01,
        calc: { expr: '2400e6*8/1e9', label: 'Bytes per second, divided by 10⁹ for GB/s' },
        explain: R`64 bits = 8 bytes per transfer: $2400 \times 10^6 \times 8 = 19.2 \times 10^9$ B/s = **19.2 GB/s**. (The clock is 1200 MHz; data moves on both edges.)`,
      },
      {
        type: 'multi',
        q: 'Which statements about DRAM addressing are true? Select all that apply.',
        choices: [
          'The row and column addresses share the same pins, one after the other',
          'Opening a row reads the whole row into the sense amplifiers',
          'A second access to the already open row is faster than one to a new row',
          'DDR doubles the data rate by doubling the number of address pins',
        ],
        answer: [0, 1, 2],
        explain: 'RAS/CAS multiplexing sends the row, then the column, over the same pins. Activating a row fills the row buffer, so further column accesses to it are fast. DDR doubles the data rate by transferring on both clock edges, not by adding pins.',
      },
      { type: 'gen', exercise: 'dram-charge-sharing' },
    ],
  });
})();
