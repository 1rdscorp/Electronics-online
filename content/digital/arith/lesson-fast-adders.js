/* Digital → combinational building blocks — lesson: Carry-lookahead adders and multipliers */
(function () {
  'use strict';
  const R = String.raw;
  const A = EL.arithKit;
  const F = A.fig;
  const S = F.S;
  const C = F.COL;
  const bitOf = (v, i) => Math.floor(v / 2 ** i) % 2;

  /* Figure: a 4-bit ripple-carry adder at gate level adding 1111 + 0001, with the path of the carry marked.
   * The times are read from the unit-delay model of the kit (the one the carry-race simulation uses). */
  function rippleSvg() {
    const W = 760, H = 308, n = 4, a = 15, b = 1;
    const Rn = A.adders.ripple(n).run(A.addIn(0, 0, n), A.addIn(a, b, n));
    const tau = (name) => Rn.last(name) + ' τ';
    const h = 34, colW = 165, x0 = 50;
    const yG = 78, yc = 177, Yc = yc + h / 4, yo = yc - h / 4; // top gates, carry AND, incoming carry line, carry OR
    let s = S.open(W, H, 'A four-bit ripple-carry adder drawn with its gates, adding 1111 and 0001. Each column has an AND gate and an XOR gate on its two input bits, an AND gate and an OR gate that make its carry-out, and an XOR gate that makes its sum bit. The carry made in column 0 passes the AND gate and the OR gate of every higher column in turn and reaches the carry output after 8 gate delays.');
    const hot = { color: C.carry, width: 3.2 };
    for (let i = 0; i < n; i++) {
      const R = x0 + (n - i) * colW; // right edge of column i (bit 3 is on the left)
      const xa = R - 108.5, xb = R - 26.5, xg = R - 100, xp = R - 35, xs = R - 26.5, xt = R - 18;
      const gA = F.gate('and', xg, yG, 'd', { h, color: i === 0 ? C.carry : undefined });
      const gX = F.gate('xor', xp, yG, 'd', { h });
      const cA = F.gate('and', R - 50, yc, 'l', { h, color: i > 0 ? C.carry : undefined });
      const cO = F.gate('or', R - 112, yo, 'l', { h, color: C.carry });
      const sX = F.gate('xor', xs, 220, 'd', { h });
      // the two input bits, each to the AND and to the XOR
      s += S.text(xa, 19, 'a_' + i + ' = ' + bitOf(a, i), { size: 13, weight: 600, anchor: 'middle' });
      s += S.text(xb, 19, 'b_' + i + ' = ' + bitOf(b, i), { size: 13, weight: 600, anchor: 'middle' });
      s += S.wire([[xa, 27], gA.ins[0]]) + S.wire([[xa, 39], [gX.ins[0][0], 39]]) + F.hopV(gX.ins[0][0], 39, gX.ins[0][1], 53) + S.dot(xa, 39);
      s += S.wire([[xb, 27], gX.ins[1]]) + S.wire([[xb, 53], [gA.ins[1][0], 53], gA.ins[1]]) + S.dot(xb, 53);
      // g to the OR gate
      s += S.wire([gA.out, [xg, cO.ins[0][1]], cO.ins[0]], i === 0 ? hot : {});
      s += S.text(xg - 7, 139, 'g_' + i, { size: 13, weight: 700, anchor: 'end', color: C.gen });
      // p to the carry AND gate and to the sum XOR gate (it hops over the carry line)
      s += S.wire([gX.out, [xp, cA.ins[0][1]]]) + S.wire([[xp, cA.ins[0][1]], cA.ins[0]]) + F.hopV(xp, cA.ins[0][1], sX.ins[0][1], Yc) + S.dot(xp, cA.ins[0][1]);
      s += S.text(xp - 7, 139, 'p_' + i, { size: 13, weight: 700, anchor: 'end', color: C.prop });
      // the carry into the column: from the column on the right (or the carry input) to the AND gate and the sum XOR
      if (i === 0) {
        s += S.wire([[R + 38, Yc], cA.ins[1]]);
        s += S.text(R + 40, Yc - 9, 'c_0 = 0', { size: 13, weight: 600, anchor: 'end' });
      } else s += S.wire([[R + 14, yo], [R + 7, yo], [R + 7, Yc], cA.ins[1]], hot);
      s += S.wire([[xt, Yc], sX.ins[1]]) + S.dot(xt, Yc, i ? { color: C.carry } : {});
      // AND to OR, and the carry out of the column
      s += S.wire([cA.out, cO.ins[1]], i ? hot : {});
      if (i === n - 1) s += S.arrow(cO.out[0], yo, 16, yo, { color: C.carry, width: 3.2, head: 10 });
      s += S.text(R - 163, 144, 'c_' + (i + 1) + (i === n - 1 ? ' = 1' : ''), { size: 13, weight: 700, anchor: 'middle', color: C.carry });
      s += F.note(R - 163, 159, tau('c' + (i + 1)), { anchor: 'middle', weight: 600 });
      // the sum bit
      s += S.wire([sX.out, [xs, 270]]);
      s += S.text(xs, 287, 's_' + i + ' = ' + Rn.at('s' + i, 99), { size: 13, weight: 600, anchor: 'middle' });
      if (Rn.last('s' + i)) s += F.note(xs, 302, tau('s' + i), { anchor: 'middle', weight: 600 });
      s += gA.svg + gX.svg + cA.svg + cO.svg + sX.svg;
    }
    return s + S.close();
  }

  /* Figure: an addition read column by column. Every column is tagged generate, propagate or kill; an arrow runs
   * from each column that makes a carry, through the columns that pass it on, to the column where it ends.
   * o: {label} */
  function chainSvg(a, b, n, o = {}) {
    const pitch = 68, cw = 34, xL = 96;
    const xC = (i) => xL + 56 + (n - 1 - i) * pitch + pitch / 2;
    const xO = xL + 28; // the place of the carry out
    const W = Math.max(480, xL + 56 + n * pitch + 60), H = 312;
    const g = [], p = [], c = [0], sum = [];
    for (let i = 0; i < n; i++) {
      g.push(bitOf(a, i) & bitOf(b, i));
      p.push(bitOf(a, i) ^ bitOf(b, i));
      c.push(g[i] | (p[i] & c[i]));
      sum.push(p[i] ^ c[i]);
    }
    let s = S.open(W, H, o.label);
    const rowLab = (y, t, fx) => (fx ? S.fx(xL - 6, y, t, { size: 14, anchor: 'end' }) : S.text(xL - 6, y, t, { size: 13, weight: 600, anchor: 'end', color: S.MUTED }));
    s += rowLab(22, 'bit') + rowLab(53, 'A', true) + rowLab(91, 'B', true) + rowLab(134, 'g_i = a_i·b_i', true) + rowLab(166, 'p_i = a_i⊕b_i', true);
    s += rowLab(198, 'the column') + rowLab(231, 'a carry runs') + rowLab(261, 'carry in c_i') + rowLab(289, 's_i = p_i⊕c_i', true);
    for (let i = 0; i < n; i++) {
      const x = xC(i);
      const av = bitOf(a, i), bv = bitOf(b, i);
      s += S.text(x, 22, String(i), { size: 12.5, anchor: 'middle', color: S.MUTED });
      s += F.cell(x - cw / 2, 32, cw, 32, String(av), { size: 17, weight: 700, mono: true, color: av ? S.INK : S.MUTED });
      s += F.cell(x - cw / 2, 70, cw, 32, String(bv), { size: 17, weight: 700, mono: true, color: bv ? S.INK : S.MUTED });
      s += F.cell(x - 14, 116, 28, 26, String(g[i]), { size: 15, weight: 700, mono: true, color: g[i] ? C.gen : S.MUTED, stroke: g[i] ? C.gen : undefined });
      s += F.cell(x - 14, 148, 28, 26, String(p[i]), { size: 15, weight: 700, mono: true, color: p[i] ? C.prop : S.MUTED, stroke: p[i] ? C.prop : undefined });
      s += S.text(x, 198, g[i] ? 'generate' : p[i] ? 'propagate' : 'kill', { size: 12, weight: 700, anchor: 'middle', color: g[i] ? C.gen : p[i] ? C.prop : S.MUTED });
      s += S.text(x, 257, String(c[i]), { size: 15, weight: 700, mono: true, anchor: 'middle', color: c[i] ? C.carry : S.MUTED });
      s += F.cell(x - cw / 2, 268, cw, 32, String(sum[i]), { size: 17, weight: 700, mono: true });
      // a carry made here: follow it to the column where it ends
      if (g[i]) {
        let k = i + 1;
        while (k < n && p[k]) k++;
        s += S.circle(x - 7, 227, 4.2, { fill: C.carry, color: C.carry, width: 1 });
        s += S.arrow(x - 7, 227, (k < n ? xC(k) : xO) + 7, 227, { color: C.carry, width: 2.6, head: 10 });
      }
    }
    // carry out, shown as the extra bit in front of the sum
    s += S.text(xO, 257, String(c[n]), { size: 15, weight: 700, mono: true, anchor: 'middle', color: c[n] ? C.carry : S.MUTED });
    s += F.cell(xO - cw / 2, 268, cw, 32, String(c[n]), { size: 17, weight: 700, mono: true, dash: '4 3', color: c[n] ? S.INK : S.MUTED });
    s += F.note(xO, 198, 'carry out', { size: 12, weight: 700, anchor: 'middle' });
    const xr = xC(0) + cw / 2 + 10;
    s += F.note(xr, 53, '= ' + a) + F.note(xr, 91, '= ' + b) + F.note(xr, 289, '= ' + (a + b));
    return s + S.close();
  }

  /* Figure: a 4-bit carry-lookahead adder in three layers (g/p cells, lookahead logic, sum XORs). */
  function claSvg() {
    const W = 760, H = 342;
    const left = 128, colW = 142;
    const cx = (i) => left + (3 - i) * colW + colW / 2; // bit 3 on the left
    const yCell = 42, hCell = 50, yLA = 138, hLA = 54, yX = 244;
    let s = S.open(W, H, 'A four-bit carry-lookahead adder in three layers. A generate and propagate cell for each bit, ready after 1 gate delay; one block of AND-OR logic that makes all four carries from the g and p signals and the carry-in, ready after 3 gate delays; and an XOR gate for each sum bit, ready after 4 gate delays.');
    const x0 = left + 6, x1 = left + 4 * colW - 6;
    for (let i = 0; i < 4; i++) {
      const x = cx(i);
      s += S.text(x, 18, 'a_' + i + '  b_' + i, { size: 13.5, weight: 600, anchor: 'middle' });
      s += S.arrow(x, 25, x, yCell, { width: 1.8 });
      s += S.rect(x - 52, yCell, 104, hCell, { color: C.dig, width: 2, rx: 7 });
      s += S.fx(x, yCell + 21, 'g_' + i + ' = a_' + i + '·b_' + i, { size: 14.5, anchor: 'middle', color: C.gen });
      s += S.fx(x, yCell + 41, 'p_' + i + ' = a_' + i + '⊕b_' + i, { size: 14.5, anchor: 'middle', color: C.prop });
      // g and p into the lookahead block
      s += S.arrow(x - 14, yCell + hCell, x - 14, yLA, { color: C.gen, width: 2 });
      s += S.arrow(x + 14, yCell + hCell, x + 14, yLA, { color: C.prop, width: 2 });
      s += S.text(x - 21, yCell + hCell + 26, 'g_' + i, { size: 13, weight: 700, anchor: 'end', color: C.gen });
      s += S.text(x + 21, yCell + hCell + 26, 'p_' + i, { size: 13, weight: 700, color: C.prop });
      // sum XOR: p from the cell above (drawn as a stub), the carry from the lookahead logic
      const G = F.gate('xor', x, yX, 'd', { h: 36 });
      s += S.wire([[G.ins[0][0], yX - 22], G.ins[0]], { color: C.prop });
      s += S.text(G.ins[0][0] - 6, yX - 12, 'p_' + i, { size: 13, weight: 700, anchor: 'end', color: C.prop });
      if (i > 0) {
        s += S.wire([[G.ins[1][0], yLA + hLA], G.ins[1]], { color: C.carry, width: 2.4 });
        s += S.text(G.ins[1][0] + 7, yLA + hLA + 22, 'c_' + i, { size: 13, weight: 700, color: C.carry });
      }
      s += S.arrow(x, G.out[1], x, G.out[1] + 24, { width: 1.8 });
      s += S.text(x, H - 8, 's_' + i, { size: 14, weight: 700, anchor: 'middle' });
      s += G.svg;
      if (i === 0) {
        // the carry-in goes to the lookahead logic and to the XOR gate of bit 0
        const xb = x1 + 34;
        s += S.arrow(W - 10, yLA + hLA / 2, x1, yLA + hLA / 2, { color: C.carry, width: 2.2 });
        s += S.wire([[xb, yLA + hLA / 2], [xb, yX - 22], [G.ins[1][0], yX - 22], G.ins[1]], { color: C.carry, width: 2.2 }) + S.dot(xb, yLA + hLA / 2, { color: C.carry });
        s += S.text(W - 10, yLA + hLA / 2 - 9, 'c_0', { size: 13, weight: 700, anchor: 'end', color: C.carry });
      }
    }
    // lookahead block
    s += S.rect(x0, yLA, x1 - x0, hLA, { color: C.carry, width: 2, rx: 7 });
    s += S.text((x0 + x1) / 2, yLA + 24, 'carry-lookahead logic', { size: 14, weight: 700, anchor: 'middle', color: C.carry });
    s += F.note((x0 + x1) / 2, yLA + 43, 'every carry straight from g, p and c_0, in two gate levels: AND, then OR', { anchor: 'middle', size: 13 });
    s += S.arrow(x0, yLA + hLA / 2, x0 - 30, yLA + hLA / 2, { color: C.carry, width: 2.2 });
    s += S.text(x0 - 36, yLA + hLA / 2 + 4.5, 'c_4', { size: 13, weight: 700, anchor: 'end', color: C.carry });
    // when each layer is ready
    [[yCell + 22, 'after 1 τ', 'g and p'], [yLA + hLA + 30, 'after 3 τ', 'all carries'], [yX + 18, 'after 4 τ', 'all sum bits']].forEach(([y, t, what]) => {
      s += S.text(12, y, t, { size: 13.5, weight: 700 }) + F.note(12, y + 17, what);
    });
    return s + S.close();
  }

  /* Figure: the carry c3 of the lookahead logic as two levels of gates, one AND gate per sentence of the text. */
  function c3Svg() {
    const W = 760, H = 292;
    let s = S.open(W, H, 'The carry c3 as two-level logic: c3 = g2 + p2 g1 + p2 p1 g0 + p2 p1 p0 c0. Three AND gates with two, three and four inputs and the signal g2 feed one four-input OR gate.');
    const xg = 408, xo = 590;
    const rows = [
      { y: 52, ins: ['g_2'], say: 'column 2 generates a carry' },
      { y: 104, ins: ['p_2', 'g_1'], h: 36, say: 'column 1 generates, column 2 passes it on' },
      { y: 166, ins: ['p_2', 'p_1', 'g_0'], h: 48, say: 'column 0 generates, columns 1 and 2 pass it on' },
      { y: 238, ins: ['p_2', 'p_1', 'p_0', 'c_0'], h: 60, say: 'the carry-in is passed on by columns 0, 1 and 2' },
    ];
    const O = F.gate('or', xo, 145, 'r', { h: 68, n: 4 });
    const bend = [562, 544, 544, 562];
    s += S.text(xg + 26, 22, 'level 1: AND', { size: 13, weight: 700, anchor: 'middle', color: S.MUTED });
    s += S.text(xo + 34, 22, 'level 2: OR', { size: 13, weight: 700, anchor: 'middle', color: S.MUTED });
    rows.forEach((r, k) => {
      s += F.note(322, r.y + 4.5, r.say, { anchor: 'end' });
      let out;
      if (r.ins.length === 1) {
        s += S.fx(xg - 30, r.y + 5, r.ins[0], { size: 15, anchor: 'end', color: C.gen });
        out = [xg - 24, r.y];
      } else {
        const G = S.gateIO('and', xg, r.y, { h: r.h, n: r.ins.length, ins: r.ins, lead: 24, out: null, size: 15 });
        s += G.svg;
        out = G.out;
      }
      s += S.wire([out, [bend[k], r.y], [bend[k], O.ins[k][1]], O.ins[k]]);
    });
    s += O.svg + S.wire([O.out, [O.out[0] + 28, 145]]);
    s += S.fx(O.out[0] + 36, 150, 'c_3', { size: 17, color: C.carry });
    s += F.note(O.out[0] + 36, 172, 'after 3 τ');
    s += F.note(xg - 30, 22, 'inputs: ready after 1 τ', { anchor: 'end' });
    return s + S.close();
  }

  /* Figure: 16-bit adder with two levels of lookahead, and when its signals are ready (times from the kit's model). */
  function twoLevelSvg() {
    const W = 760, H = 356;
    const left = 70, colW = 157.5, bw = 145.5;
    const bx = (j) => left + (3 - j) * colW + 6;
    const yB = 44, hB = 62, yU = 178, hU = 48;
    let s = S.open(W, H, 'A 16-bit adder made of four 4-bit lookahead blocks. Each block sends a block generate G and a block propagate P down to a second-level lookahead unit, which returns the carries c4, c8 and c12 into the blocks and makes c16. A time line below shows g and p ready after 1 gate delay, G and P after 3, the block carries after 5, the carries inside the blocks after 7 and the sum bits after 8.');
    for (let j = 0; j < 4; j++) {
      const x = bx(j);
      s += F.note(x + bw / 2, 18, 'a, b bits ' + (4 * j + 3) + '–' + 4 * j, { anchor: 'middle', weight: 600 });
      s += S.arrow(x + bw / 2, 25, x + bw / 2, yB, { width: 1.8 });
      s += F.block(x, yB, bw, hB, ['4-bit CLA', 'block ' + j], { color: C.dig });
      const gx = x + bw * 0.24, px = x + bw * 0.5, cx = x + bw * 0.8;
      s += S.arrow(gx, yB + hB, gx, yU, { color: C.gen, width: 2 });
      s += S.arrow(px, yB + hB, px, yU, { color: C.prop, width: 2 });
      s += S.text(gx - 6, yB + hB + 26, 'G_' + j, { size: 13, weight: 700, anchor: 'end', color: C.gen });
      s += S.text(px + 6, yB + hB + 26, 'P_' + j, { size: 13, weight: 700, color: C.prop });
      if (j > 0) {
        s += S.arrow(cx, yU, cx, yB + hB, { color: C.carry, width: 2.4 });
        s += S.text(cx + 6, yB + hB + 52, 'c_' + (4 * j > 9 ? '{' + 4 * j + '}' : 4 * j), { size: 13, weight: 700, color: C.carry });
      }
    }
    // c0 into block 0 and into the unit
    const ux0 = left + 6, ux1 = left + 4 * colW - 6;
    const cb = ux1 + 24;
    s += S.wire([[W - 6, 132], [cb, 132]], { color: C.carry, width: 2.2 }) + S.wire([[cb, yB + hB / 2], [cb, yU + hU / 2]], { color: C.carry, width: 2.2 }) + S.dot(cb, 132, { color: C.carry });
    s += S.arrow(cb, yB + hB / 2, ux1, yB + hB / 2, { color: C.carry, width: 2.2 }) + S.arrow(cb, yU + hU / 2, ux1, yU + hU / 2, { color: C.carry, width: 2.2 });
    s += S.text(W - 6, 123, 'c_0', { size: 13, weight: 700, anchor: 'end', color: C.carry });
    // the second-level unit
    s += S.rect(ux0, yU, ux1 - ux0, hU, { color: C.carry, width: 2, rx: 7 });
    s += S.text((ux0 + ux1) / 2, yU + 21, 'second-level lookahead unit', { size: 14, weight: 700, anchor: 'middle', color: C.carry });
    s += F.note((ux0 + ux1) / 2, yU + 39, 'the same AND-OR logic as inside a block, working on G and P instead of g and p', { anchor: 'middle' });
    s += S.arrow(ux0, yU + hU / 2, 22, yU + hU / 2, { color: C.carry, width: 2.2 });
    s += S.text(46, yU + hU / 2 - 9, 'c_{16}', { size: 13, weight: 700, anchor: 'middle', color: C.carry });
    // time line, measured on the kit's 16-bit lookahead tree in its worst case
    const N = A.adders.cla(16, 'tree');
    const Rn = N.run(A.addIn(0, 0, 16), A.addIn(65535, 1, 16));
    const T = { gp: Rn.last('g0'), GP: Rn.last('GL1.0'), cb: Rn.last('c16'), ci: Rn.last('c15'), s: Rn.last('s15') };
    const yT = 300, tx0 = 150, tx1 = 690;
    const NL = F.numline({ x0: tx0, x1: tx1, y: yT, v0: 0, v1: 8, ticks: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((v) => ({ v, len: 5, color: S.MUTED })) });
    s += NL.svg + S.text(tx0 - 14, yT + 4.5, 'time', { size: 13, weight: 700, anchor: 'end' });
    const mark = (t, txt, col, up) => {
      s += S.circle(NL.X(t), yT, 4.5, { fill: col, color: col, width: 1 });
      s += S.text(NL.X(t), up ? yT - 30 : yT + 22, t + ' τ', { size: 13, weight: 700, anchor: 'middle' });
      s += S.text(NL.X(t), up ? yT - 14 : yT + 39, txt, { size: 12.5, weight: 600, anchor: 'middle', color: col });
    };
    mark(T.gp, 'g, p', C.dig, false);
    mark(T.GP, 'G_j, P_j', C.gen, true);
    mark(T.cb, 'c_4, c_8, c_{12}, c_{16}', C.carry, false);
    mark(T.ci, 'carries inside the blocks', C.carry, true);
    mark(T.s, 'sum bits', S.INK, false);
    return s + S.close();
  }

  /* Figure: worst-case delay against word length for the three adders of the table (values of the kit's gate model). */
  function delaySvg() {
    const W = 760, H = 392;
    let s = S.open(W, H, 'Worst-case delay in gate delays against the number of bits, from 4 to 64. Ripple carry is a straight line that reaches 128 gate delays at 64 bits; lookahead blocks with rippling carries reach 34; the lookahead tree stays almost flat and reaches 12.');
    const ns = [4, 8, 16, 32, 64];
    const P = F.plot({ x: 98, y: 22, w: 430, h: 300, xmin: 0, xmax: 68, ymin: 0, ymax: 136, xticks: ns, yticks: [0, 16, 32, 48, 64, 80, 96, 112, 128], xlabel: 'number of bits n', ylabel: 'worst-case delay in gate delays τ' });
    s += P.svg;
    const all = [];
    for (let k = 4; k <= 64; k += 4) all.push(k);
    const ser = [
      { f: A.delay.ripple, at: all, col: S.INK, name: 'ripple carry', rule: '2 τ per bit' },
      { f: A.delay.block, at: all, col: 'var(--c-analog)', name: 'CLA blocks, rippling carry', rule: '2 τ per block' },
      { f: A.delay.tree, at: ns, col: C.prop, name: 'lookahead tree', rule: 'about 4 τ per level' },
    ];
    ser.forEach((q) => {
      s += P.line(q.at.map((k) => [k, q.f(k)]), { color: q.col, width: 2.6 });
      ns.forEach((k) => (s += P.dot(k, q.f(k), { color: q.col, r: 4 })));
      const ye = P.Y(q.f(64));
      s += S.text(P.X(64) + 14, ye - 2, q.name, { size: 13, weight: 700, color: q.col });
      s += F.note(P.X(64) + 14, ye + 15, q.f(64) + ' τ at 64 bits (' + q.rule + ')');
    });
    return s + S.close();
  }

  /* Figure: 8-bit carry-select adder. */
  function carrySelectSvg() {
    const W = 760, H = 332;
    let s = S.open(W, H, 'An eight-bit carry-select adder. The upper four bits are added twice, once with a carry-in of 0 and once with a carry-in of 1; a multiplexer picks one of the two results when the real carry c4 arrives from the adder of the lower four bits.');
    const ax = 74, aw = 250, ah = 46, y0 = 48, y1 = 124;
    const lx = 506, lw = 196;
    const xm = ax + aw / 2;
    // the upper four bits feed both adders
    s += F.note(xm, 18, 'a, b bits 7–4', { anchor: 'middle', weight: 600 });
    s += S.arrow(xm, 25, xm, y0, { width: 1.8 });
    s += S.wire([[xm, 34], [ax - 24, 34], [ax - 24, y1 + ah / 2]], { width: 1.8, color: S.INK }) + S.arrow(ax - 24, y1 + ah / 2, ax, y1 + ah / 2, { width: 1.8 }) + S.dot(xm, 34, { color: S.INK, r: 3.2 });
    s += F.block(ax, y0, aw, ah, ['add bits 7–4, carry-in 0'], { color: C.dig });
    s += F.block(ax, y1, aw, ah, ['add bits 7–4, carry-in 1'], { color: C.dig });
    s += F.note(xm, y0 + ah + 19, 'both results are ready after 8 τ', { anchor: 'middle' });
    // multiplexer
    const my = 208, mh = 42, mx0 = ax + 34, mx1 = ax + aw - 34;
    const xi1 = ax + aw * 0.34, xi0 = ax + aw * 0.66;
    s += S.wire([[ax + aw, y0 + ah / 2], [ax + aw + 20, y0 + ah / 2], [ax + aw + 20, my - 18], [xi0, my - 18]], { color: C.dig });
    s += S.arrow(xi0, my - 18, xi0, my, { color: C.dig, width: 2 });
    s += S.arrow(xi1, y1 + ah, xi1, my, { color: C.dig, width: 2 });
    s += F.mux(mx0, my, mx1 - mx0, mh, 'd');
    s += S.text(xm, my + 33, 'MUX', { size: 13, weight: 700, anchor: 'middle', color: S.MUTED });
    s += S.text(xi1, my + 15, '1', { size: 12.5, weight: 700, anchor: 'middle', mono: true, color: S.MUTED });
    s += S.text(xi0, my + 15, '0', { size: 12.5, weight: 700, anchor: 'middle', mono: true, color: S.MUTED });
    s += S.arrow(xm, my + mh, xm, 278, { width: 1.8 });
    s += S.text(xm, 297, 'c_8 and s_7 … s_4', { size: 14, weight: 700, anchor: 'middle' });
    s += F.note(xm, 315, 'final after 8 + 2 = 10 τ', { anchor: 'middle' });
    // the lower four bits
    s += F.note(lx + lw / 2, 18, 'a, b bits 3–0', { anchor: 'middle', weight: 600 });
    s += S.arrow(lx + lw / 2, 25, lx + lw / 2, y0, { width: 1.8 });
    s += F.block(lx, y0, lw, ah, ['add bits 3–0'], { color: C.dig });
    s += S.arrow(lx + lw / 2, y0 + ah, lx + lw / 2, 278, { width: 1.8 });
    s += S.text(lx + lw / 2, 297, 's_3 … s_0', { size: 14, weight: 700, anchor: 'middle' });
    s += S.arrow(W - 8, y0 + ah / 2, lx + lw, y0 + ah / 2, { color: C.carry, width: 2.2 });
    s += S.text(W - 8, y0 + ah / 2 - 9, 'c_0', { size: 13, weight: 700, anchor: 'end', color: C.carry });
    // the real carry c4 only has to switch the multiplexer
    const xs = lx - 44;
    s += S.wire([[lx, y0 + ah / 2], [xs, y0 + ah / 2], [xs, my + mh / 2]], { color: C.carry, width: 2.6 });
    s += S.arrow(xs, my + mh / 2, mx1 - 5, my + mh / 2, { color: C.carry, width: 2.6 });
    s += S.text(xs + 22, y0 + ah / 2 - 9, 'c_4', { size: 13, weight: 700, anchor: 'middle', color: C.carry });
    s += F.note(xs + 10, y0 + ah + 40, 'the real carry,') + F.note(xs + 10, y0 + ah + 57, 'ready after 8 τ');
    s += S.text(xs - 10, my + mh / 2 - 9, 'select', { size: 13, weight: 700, anchor: 'end', color: C.carry });
    return s + S.close();
  }

  /* Figure: three blocks of a carry-skip adder; the carry made in block 0 skips block 1, whose columns all propagate. */
  function carrySkipSvg() {
    const W = 760, H = 300;
    const colW = 236, x0 = 26;
    const yBox = 46, hBox = 60, yT = 238; // adder boxes, the bypass track
    let s = S.open(W, H, 'Three four-bit blocks of a carry-skip adder. Each block is a ripple-carry adder with a multiplexer at its carry output, controlled by the block propagate P. In block 1 every column propagates, so P1 is 1 and the multiplexer passes the carry that enters the block straight to the next block, without waiting for the ripple inside.');
    const P = [0, 1, 0];
    const hot = { color: C.carry, width: 3.2 };
    for (let j = 0; j < 3; j++) {
      const R = x0 + (3 - j) * colW; // right edge of block j
      const bx = R - 206, bw = 160;
      const xm = R - 186, xco = R - 150, xr = R - 22;
      const skip = P[j] === 1;
      s += F.note(bx + bw / 2, 20, 'a, b bits ' + (4 * j + 3) + '–' + 4 * j, { anchor: 'middle', weight: 600 });
      s += S.arrow(bx + bw / 2, 27, bx + bw / 2, yBox, { width: 1.8 });
      s += F.block(bx, yBox, bw, hBox, ['4-bit ripple adder', skip ? 'every column propagates' : 'block ' + j], { color: C.dig });
      // carry into the block: up the riser into the adder, and along the bypass to the multiplexer
      const cin = j === 0 ? [[W - 4, yT], [xr, yT]] : [[R + 6, yT - 15], [R, yT - 15], [R, yT], [xr, yT]];
      s += S.wire(cin, j === 0 ? { width: 2.2 } : hot);
      s += S.wire([[xr, yT], [xr, yBox + hBox / 2]], j === 2 ? hot : { width: 2.2 }) + S.arrow(xr, yBox + hBox / 2, bx + bw, yBox + hBox / 2, j === 2 ? { color: C.carry, width: 3.2, head: 10 } : { width: 2.2, color: S.WIRE });
      s += S.wire([[xr, yT], [xm + 13, yT]], skip ? hot : { width: 2.2 }) + S.dot(xr, yT, j ? { color: C.carry } : {});
      // the block's own carry out, from the ripple inside
      s += S.wire([[xco, yBox + hBox], [xco, yT - 30], [xm + 13, yT - 30]], j === 0 ? hot : { width: 2.2 });
      s += F.note(xco + 8, yBox + hBox + 20, 'carry out of') + F.note(xco + 8, yBox + hBox + 36, 'the ripple');
      // multiplexer, switched by the block propagate
      s += F.mux(xm - 13, yT - 44, 26, 58, 'l');
      s += S.text(xm + 4, yT - 25.5, '0', { size: 12, weight: 700, anchor: 'middle', mono: true, color: S.MUTED }) + S.text(xm + 4, yT + 4.5, '1', { size: 12, weight: 700, anchor: 'middle', mono: true, color: S.MUTED });
      s += S.wire([[xm, yBox + hBox], [xm, yT - 38]], { color: skip ? C.prop : S.WIRE, width: skip ? 2.8 : 2 });
      s += S.text(xm - 8, yBox + hBox + 28, 'P_' + j + ' = ' + P[j], { size: 13, weight: 700, anchor: 'end', color: skip ? C.prop : S.MUTED });
      // out of the multiplexer
      if (j === 2) {
        s += S.arrow(xm - 13, yT - 15, 8, yT - 15, { width: 2.2, color: S.WIRE });
        s += S.text(10, yT - 24, 'c_{12}', { size: 13, weight: 700, color: C.carry });
      } else {
        s += S.wire([[xm - 13, yT - 15], [R - colW + 6, yT - 15]], hot);
        s += S.text(R - colW + 4, yT + 18, 'c_' + 4 * (j + 1), { size: 13, weight: 700, anchor: 'middle', color: C.carry });
      }
      s += S.text(bx + bw / 2, yT + 44, ['the carry is made here and ripples out', 'skipped: the carry takes the bypass', 'the carry ripples in until it is used up'][j], { size: 12.5, weight: 600, anchor: 'middle', color: skip ? C.prop : S.MUTED });
    }
    s += S.text(W - 6, yT - 9, 'c_0', { size: 13, weight: 700, anchor: 'end', color: C.carry });
    return s + S.close();
  }

  /* Figure: the sixteen partial-product bits of a 4 × 4 multiplication in their columns. */
  function partialSvg() {
    const W = 760, H = 330;
    const pitch = 62, cw = 56, ch = 30, xR = 716; // right edge of the weight-1 column
    const X = (k) => xR - (k + 1) * pitch + (pitch - cw) / 2; // left edge of the cell of weight 2^k
    let s = S.open(W, H, 'The partial products of a four-bit by four-bit multiplication. Four rows of four bits, each bit the AND of one bit of A and one bit of B; the row of b j is shifted j places to the left. Adding the eight columns gives the product bits p7 to p0.');
    for (let k = 0; k < 8; k++) s += F.pow(X(k) + cw / 2, 21, '2', String(k), { size: 13.5, anchor: 'middle', color: S.MUTED });
    s += F.note(X(7) - 12, 20, 'weight', { anchor: 'end', weight: 600 });
    for (let i = 0; i < 4; i++) {
      s += F.cell(X(i), 30, cw, ch, 'a_' + i, { size: 14, weight: 700 });
      s += F.cell(X(i), 66, cw, ch, 'b_' + i, { size: 14, weight: 700, color: C.prop });
    }
    s += S.text(X(3) - 12, 51, 'A', { size: 14, weight: 700, anchor: 'end' }) + S.text(X(3) - 12, 87, '× B', { size: 14, weight: 700, anchor: 'end', color: C.prop, raw: true });
    s += S.line(X(7), 104, xR - 3, 104, { width: 1.8 });
    for (let j = 0; j < 4; j++) {
      const y = 114 + j * 38;
      for (let i = 0; i < 4; i++) s += F.cell(X(i + j), y, cw, ch, 'a_' + i + 'b_' + j, { size: 13, fill: 'none', stroke: j === 1 && i === 2 ? C.carry : undefined, sw: j === 1 && i === 2 ? 2.4 : 1.4 });
      s += S.text(X(3 + j) - 12, y + 20, 'b_' + j + '·A' + (j ? ', shifted ' + j : ''), { size: 13, weight: 600, anchor: 'end', color: C.prop });
    }
    s += S.line(X(7), 270, xR - 3, 270, { width: 1.8 });
    for (let k = 0; k < 8; k++) s += F.cell(X(k), 280, cw, ch, 'p_' + k, { size: 14, weight: 700 });
    s += F.note(X(7) - 12, 300, 'add the columns', { anchor: 'end', weight: 600 });
    // one cell as a gate
    const G = S.gateIO('and', 78, 128, { h: 36, ins: ['a_2', 'b_1'], out: null, outLead: 0, size: 15 });
    s += G.svg + S.wire([G.out, [G.out[0] + 22, 128]]) + S.fx(G.out[0] + 28, 133, 'a_2·b_1', { size: 15, color: C.carry });
    s += S.text(20, 92, 'every cell is one AND gate', { size: 13, weight: 700, color: C.carry });
    return s + S.close();
  }

  /* Solved drawing: the registers of the shift-and-add multiplier at the start of every cycle (11 × 5). */
  function traceSvg() {
    const W = 760, H = 250;
    const Aval = 11, Bval = 5, n = 4;
    let s = S.open(W, H, 'The registers Q, M and P of a four-bit shift-and-add multiplier for 11 times 5 at the start of each of its four cycles and when it is done. Q shifts right and M shifts left every cycle; P takes P plus M in the cycles where the lowest bit of Q is 1, and ends at 55.');
    const cw = 20, ch = 26;
    const xQ = 96, xM = 206, xP = 430, xAct = 646;
    const bits = (v, w) => v.toString(2).padStart(w, '0').split('');
    s += S.text(xQ + 2 * cw, 22, 'Q (multiplier)', { size: 13, weight: 700, anchor: 'middle' });
    s += S.text(xM + 4 * cw + 3, 22, 'M (multiplicand)', { size: 13, weight: 700, anchor: 'middle' });
    s += S.text(xP + 4 * cw + 3, 22, 'P (product)', { size: 13, weight: 700, anchor: 'middle' });
    s += S.text(xAct, 22, 'in this cycle', { size: 13, weight: 700, color: S.MUTED });
    let Q = Bval, M = Aval, P = 0;
    for (let k = 0; k <= n; k++) {
      const y = 34 + k * 42;
      const q0 = Q & 1;
      const done = k === n;
      s += S.text(16, y + 18, done ? 'done' : 'cycle ' + (k + 1), { size: 13, weight: 700, color: done ? C.gen : S.INK });
      const cq = S.cells(xQ, y, bits(Q, 4), { w: cw, h: ch, size: 14, stroke: (i) => (!done && i === 3 ? C.carry : null), color: (i, v) => (!done && i === 3 ? C.carry : v === '1' ? S.INK : S.MUTED) });
      s += cq.svg;
      const cm = S.cells(xM, y, bits(M, 8), { w: cw, h: ch, size: 14, group: 4, gap: 6, color: (i, v) => (v === '1' ? S.INK : S.MUTED) });
      s += cm.svg + F.note(cm.x1 + 8, y + 18, '= ' + M, { weight: 600 });
      const cp = S.cells(xP, y, bits(P, 8), { w: cw, h: ch, size: 14, group: 4, gap: 6, color: (i, v) => (v === '1' ? (done ? C.gen : S.INK) : S.MUTED), stroke: () => (done ? C.gen : null) });
      s += cp.svg + S.text(cp.x1 + 8, y + 18, '= ' + P, { size: 12.5, weight: 700, color: done ? C.gen : S.MUTED });
      if (!done) {
        s += S.text(xAct, y + 18, 'Q_0 = ' + q0 + ': ' + (q0 ? 'P + M → P' : 'P stays'), { size: 13, weight: 600, color: q0 ? C.carry : S.MUTED });
        if (q0) P += M;
        M *= 2;
        Q >>= 1;
      }
    }
    return s + S.close();
  }

  EL.lesson({
    id: 'fast-adders',
    subcategory: 'combinational',
    title: 'Carry-lookahead adders and multipliers',
    summary: 'Why ripple-carry adders are slow, how generate and propagate signals let a carry-lookahead adder find every carry at once, how lookahead is built in levels, and how hardware multiplies — all at once in an array or one bit per clock in a shift-and-add multiplier.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Explain why the worst-case delay of a ripple-carry adder grows in proportion to the number of bits',
      'Compute generate and propagate signals and write the carry-lookahead equations for a 4-bit adder',
      'Build wide adders from lookahead blocks and compare their delay and gate count with ripple carry',
      'Multiply binary numbers with partial products and describe the array multiplier and its delay',
      'Trace a sequential shift-and-add multiplier cycle by cycle and explain the trade-off against an array multiplier',
    ],
    references: [
      { book: 'brown', where: 'Chapter 3, sections 3.4 Fast Adders (3.4.1 Carry-Lookahead Adder, including hierarchical lookahead) and 3.6 Multiplication (3.6.1 Array Multiplier for Unsigned Numbers, 3.6.2 Multiplication of Signed Numbers); Chapter 7, section 7.4 Shift-and-Add Multiplier' },
      { book: 'mano', where: 'Chapter 3, section 3-9 Binary Adders (half adder, full adder, ripple-carry adder) and section 3-12 Other Arithmetic Functions (multiplication by constants); Chapter 1, section 1-4 Arithmetic Operations (binary multiplication)' },
      { book: 'hwang', where: 'Chapter 4, sections 4.2.2 Ripple-carry Adder, 4.2.3 Carry-lookahead Adder and 4.13 Multiplier' },
      { book: 'maini', where: 'Chapter 7, Arithmetic Circuits (7.6 Carry Propagation–Look-Ahead Carry Generator, 7.8 Multipliers)' },
      { book: 'sarkar', where: 'Chapter 6, Application (6.5 Carry Look Ahead Adder)' },
    ],
    tags: ['carry lookahead', 'generate', 'propagate', 'fast adder', 'carry-select', 'carry-skip', 'multiplier', 'array multiplier', 'shift and add', 'partial product'],
    blocks: [
      {
        type: 'text',
        md:
          'When you add two long numbers on paper, you cannot write down the left-most digit until you know whether a carry arrives from the right. A [[Ripple-carry adder|ripple-carry adder]] has the same problem: every column waits for the [[Carry|carry]] of the column before it, so a carry born in bit 0 may have to crawl through every stage ([adders lesson](#lesson-adders)).\n\n' +
          'But look at a single column and you can often tell its carry-out **without waiting**. If both bits are 1, a carry leaves the column whatever arrives. If both bits are 0, no carry leaves, whatever arrives. Only when the bits differ does the column depend on its neighbor — and then it simply passes the incoming carry on. A **carry-lookahead adder** uses this to work out every carry directly from the input bits, in a fixed, small number of gate delays.',
      },
      { type: 'text', md: '## Why ripple carry is slow' },
      {
        type: 'text',
        md:
          R`To compare adders fairly we count **gate delays** $\tau$: every gate (AND, OR or XOR) takes one $\tau$ to respond, a simple model of [[Propagation delay|propagation delay]]. In a [[Full adder|full adder]] built as in the adders lesson, the carry-out is $c_{i+1} = a_i b_i + (a_i \oplus b_i)\,c_i$: an incoming carry passes one AND gate and one OR gate, **2 τ per bit**.` +
          '\n\n' +
          R`The worst case is a carry created in bit 0 that must travel all the way to the top, for example $0111\dots1 + 0000\dots1$. The [[Critical path|critical path]] is then about $2n$ gate delays for $n$ bits (one more if a carry-in $c_0$ must also be counted). Double the width and you double the wait: 32 τ for 16 bits, 128 τ for 64 bits.`,
      },
      {
        type: 'figure',
        svg: rippleSvg(),
        caption: R`A 4-bit ripple-carry adder with its gates, adding $1111 + 0001$. Follow the highlighted path: the carry made in column 0 has to pass an AND gate and an OR gate in every column, so $c_4$ is final only after eight gates, 8 τ. The times show when each carry and each sum bit settles: every sum bit waits for the carry from its right.`,
      },
      {
        type: 'sim',
        id: 'carry-race',
        params: { n: 16, mode: 'tree' },
        caption: 'The same addition in a ripple-carry adder and in a carry-lookahead adder, gate by gate. Press **Worst case** and watch the carry front crawl through the ripple adder while the lookahead adder finishes early. Try 4, 8 and 16 bits: the ripple time doubles each time, the lookahead time barely moves. Amber sum bits are not final yet.',
      },
      { type: 'text', md: '## Generate, propagate and kill' },
      {
        type: 'text',
        md: R`For each column $i$ define two signals that depend only on that column’s own input bits:` + '\n\n' +
          R`* **[[Carry generate|Generate]]** $g_i = a_i b_i$: the column makes a carry by itself.` + '\n' +
          R`* **[[Carry propagate|Propagate]]** $p_i = a_i \oplus b_i$: the column passes an incoming carry on.` + '\n\n' +
          'If neither is 1 (both bits 0) the column **kills** any carry that arrives. The [adders lesson](#lesson-adders) wrote these signals with capital letters; here we use lower case, as the simulations do.',
      },
      {
        type: 'table',
        caption: 'What one column does with the carry that arrives from the right',
        head: ['$a_i$', '$b_i$', '$g_i$', '$p_i$', 'the column…', '$c_{i+1}$'],
        rows: [
          ['0', '0', '0', '0', '**kills** the carry', '0'],
          ['0', '1', '0', '1', '**propagates** it', '$c_i$'],
          ['1', '0', '0', '1', '**propagates** it', '$c_i$'],
          ['1', '1', '1', '0', '**generates** a carry', '1'],
        ],
      },
      {
        type: 'formula',
        tex: R`g_i = a_i\,b_i \quad p_i = a_i \oplus b_i \quad c_{i+1} = g_i + p_i\,c_i \quad s_i = p_i \oplus c_i`,
        caption: 'Generate, propagate, the carry recurrence and the sum bit',
        where: [['g_i', 'generate: 1 when both input bits are 1'], ['p_i', 'propagate: 1 when exactly one input bit is 1'], ['c_i', 'carry into column i'], ['s_i', 'sum bit of column i']],
      },
      {
        type: 'figure',
        svg: chainSvg(101, 75, 8, { label: 'The addition of 0110 0101 and 0100 1011 read column by column. Columns 0 and 6 generate a carry, columns 1, 2, 3 and 5 propagate, columns 4 and 7 kill. The carry made in column 0 runs through columns 1, 2 and 3 and ends in column 4; the carry made in column 6 ends in column 7. The sum is 1011 0000 with no carry out.' }),
        caption: R`An 8-bit addition read column by column. A carry starts in every column that generates (the dots), runs left through the columns that propagate and ends in the first column that does not. Column 5 propagates too, but nothing arrives there to pass on. Every $c_i$, and with it every sum bit, can be read off the $g$ and $p$ rows alone.`,
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Propagate with OR',
        md: R`Some books define propagate as $p_i = a_i + b_i$ (OR). For the carries this works just as well — when both bits are 1 the generate term already makes the carry — and an OR gate is a little smaller than an XOR. The sum then still needs $a_i \oplus b_i$, so this course uses the XOR form for both.`,
      },
      { type: 'text', md: '## Unrolling the carry chain' },
      {
        type: 'text',
        md: R`The recurrence $c_{i+1} = g_i + p_i c_i$ still looks like a chain. The trick is to substitute each carry into the next, until only $g$, $p$ and $c_0$ remain:`,
      },
      {
        type: 'formula',
        tex: R`c_1 = g_0 + p_0 c_0 \\ c_2 = g_1 + p_1 g_0 + p_1 p_0 c_0 \\ c_3 = g_2 + p_2 g_1 + p_2 p_1 g_0 + p_2 p_1 p_0 c_0 \\ c_4 = g_3 + p_3 g_2 + p_3 p_2 g_1 \\ \quad\quad + p_3 p_2 p_1 g_0 + p_3 p_2 p_1 p_0 c_0`,
        caption: 'Carry-lookahead equations for four bits: each carry is a sum of products of g, p and c₀',
      },
      {
        type: 'text',
        md:
          R`Each line reads like a sentence. For $c_3$: *a carry enters column 3 if column 2 generates one, **or** column 1 generates one and column 2 passes it on, **or** column 0 generates one and columns 1 and 2 pass it on, **or** the carry-in $c_0$ is passed on by columns 0, 1 and 2.* No carry waits for another carry any more: every carry is a two-level AND-OR expression of signals that are ready after one gate delay.` +
          '\n\n' +
          'The timing of a 4-bit carry-lookahead adder (CLA) is therefore fixed: $g$ and $p$ after **1 τ**, all carries after **3 τ** (AND then OR), all sums after **4 τ** (one more XOR). The ripple-carry adder needs 8 τ for the same four bits.',
      },
      {
        type: 'figure',
        svg: c3Svg(),
        caption: R`The equation for $c_3$ as gates: one AND gate for each way a carry can reach column 3, and one OR gate that collects them. No gate waits for another carry, so $c_3$ is ready two gate delays after $g$ and $p$. Note how the gates grow: $c_4$ needs a 5-input AND and a 5-input OR.`,
      },
      {
        type: 'figure',
        svg: claSvg(),
        caption: R`A 4-bit carry-lookahead adder. Each bit has a small generate/propagate cell; one block of AND-OR logic computes $c_1 \dots c_4$ from all the $g$ and $p$ signals and $c_0$; an XOR gate per bit forms $s_i = p_i \oplus c_i$. Signals only ever move downward: nothing in the lookahead block waits for a neighbor.`,
      },
      {
        type: 'sim',
        id: 'carry-lookahead-inside',
        caption: 'Inside the lookahead logic. Click the bits of A and B (or the carry-in $c_0$). Pick a carry: its equation lights up the product terms that are 1, and the arrow shows which column generated the carry and which columns passed it along.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: R`A 4-bit CLA adds $a = 0101$ and $b = 0011$ with $c_0 = 0$. Which product term of the $c_3$ equation is 1?`,
          choices: ['$g_2$', '$p_2 g_1$', '$p_2 p_1 g_0$', '$p_2 p_1 p_0 c_0$'],
          answer: 2,
          explain: R`Bit 0 has $a_0 = b_0 = 1$, so $g_0 = 1$. Bits 1 and 2 have one 1 each, so $p_1 = p_2 = 1$ (and $g_1 = g_2 = 0$). The carry made in column 0 is passed on by columns 1 and 2: the term **$p_2 p_1 g_0$** is 1. Check: 5 + 3 = 8 = 1000, with carries into columns 1, 2 and 3.`,
        },
      },
      {
        type: 'example',
        title: 'A 4-bit lookahead addition',
        problem: R`Add $a = 1101$ (13) and $b = 0111$ (7) with a 4-bit carry-lookahead adder, $c_0 = 0$. Find every $g_i$, $p_i$, carry and sum bit.`,
        steps: [
          R`Column by column (bit 0 first): bit 0: $1,1$ → $g_0 = 1, p_0 = 0$. Bit 1: $0,1$ → $g_1 = 0, p_1 = 1$. Bit 2: $1,1$ → $g_2 = 1, p_2 = 0$. Bit 3: $1,0$ → $g_3 = 0, p_3 = 1$.`,
          R`$c_1 = g_0 + p_0 c_0 = 1$. $c_2 = g_1 + p_1 g_0 + \dots = 0 + 1 \cdot 1 = 1$.`,
          R`$c_3 = g_2 + \dots = 1$ (column 2 generates). $c_4 = g_3 + p_3 g_2 + \dots = 0 + 1 \cdot 1 = 1$ (column 2 generates, column 3 passes it on).`,
          R`Sums $s_i = p_i \oplus c_i$: $s_0 = 0 \oplus 0 = 0$, $s_1 = 1 \oplus 1 = 0$, $s_2 = 0 \oplus 1 = 1$, $s_3 = 1 \oplus 1 = 0$.`,
          R`Result: $c_4\,s_3 s_2 s_1 s_0 = 1\,0100_2 = 20$ ✓ (13 + 7 = 20). All carries were found in parallel, without waiting for each other.`,
        ],
        answer: 'g = 0101 and p = 1010 (bit 3 first); carries c₁ … c₄ are all 1; the sum is 0100 with carry-out 1, i.e. 10100₂ = 20.',
        solved: {
          svg: chainSvg(13, 7, 4, { label: 'The addition of 1101 and 0111 column by column: columns 0 and 2 generate, columns 1 and 3 propagate. The carry made in column 0 runs through column 1 into column 2; the carry made in column 2 runs through column 3 and leaves as the carry out. The sum is 0100 with carry out 1.' }),
          caption: R`The example column by column. Two carries are made, in columns 0 and 2; each is passed on by the propagating column to its left, so all four carries are 1.`,
        },
      },
      { type: 'text', md: '## The price: gates and fan-in' },
      {
        type: 'text',
        md:
          R`The lookahead equations grow quickly. The carry $c_k$ needs $k$ AND gates (with 2, 3, … up to $k+1$ inputs) and one OR gate with $k+1$ inputs. For four bits that is 10 AND gates and 4 OR gates, the largest with 5 inputs — affordable. A **flat** 32-bit lookahead would need $32 \cdot 33/2 = 528$ AND gates and OR gates with 33 inputs. Real gates with that many inputs are slow (a CMOS gate gets slower as its series transistor stacks grow, see [gate timing](#lesson-gate-timing)), so a flat lookahead over many bits defeats its own purpose.` +
          '\n\n' +
          'The way out is to keep lookahead units small — typically 4 bits — and to combine them in **levels**.',
      },
      { type: 'text', md: '## Lookahead in levels' },
      {
        type: 'text',
        md: R`Treat a whole 4-bit block like one big column. The block **generates** a carry if a carry is made somewhere inside and passed out of the top; it **propagates** a carry if every column inside propagates:`,
      },
      {
        type: 'formula',
        tex: R`G = g_3 + p_3 g_2 + p_3 p_2 g_1 + p_3 p_2 p_1 g_0 \quad P = p_3\,p_2\,p_1\,p_0 \quad c_4 = G + P\,c_0`,
        caption: 'Block generate and block propagate of a 4-bit group',
        where: [['G', 'block generate: a carry leaves the block even if none enters'], ['P', 'block propagate: a carry entering the block leaves it'], ['c_0', 'carry into the block']],
      },
      {
        type: 'text',
        md:
          R`The pair $(G, P)$ behaves exactly like $(g, p)$, so the **same** lookahead logic can be used one level up. Two ways of joining 4-bit CLA blocks into a wide adder:` + '\n\n' +
          R`* **Blocks with rippling carries.** Each block uses its $(G, P)$ to pass the carry on: $c_{4(j+1)} = G_j + P_j\,c_{4j}$, 2 τ per block instead of 2 τ per bit. Delay grows with $n/4$.` + '\n' +
          R`* **A lookahead tree.** A second-level unit takes the four $(G_j, P_j)$ pairs and $c_0$ and produces $c_4$, $c_8$, $c_{12}$ and $c_{16}$ at once. For 64 bits a third level combines four 16-bit groups. Each level adds about 4 τ (2 going up, 2 coming back down), so the delay grows with the number of levels, $\log_4 n$.`,
      },
      {
        type: 'figure',
        svg: twoLevelSvg(),
        caption: R`A 16-bit adder with two levels of lookahead. Each block sends its block generate $G_j$ and propagate $P_j$ down; the second-level unit returns the carries $c_4$, $c_8$, $c_{12}$ into the blocks and produces $c_{16}$. The time line shows the trip down and back up: the last sum bit is final after 8 τ, where a 16-bit ripple-carry adder needs 32 τ.`,
      },
      {
        type: 'table',
        caption: 'Worst-case time until every sum bit is final, in gate delays τ (each AND, OR or XOR = 1 τ, $c_0 = 0$), and the number of gates. Measured with the gate model of the carry-race simulation; the lab lets you repeat the measurements.',
        head: ['bits $n$', 'ripple carry', 'CLA blocks, carry ripples between blocks', 'lookahead tree', 'gates: ripple / blocks / tree'],
        rows: [
          ['4', '8', '4', '4', '20 / 26 / 26'],
          ['8', '16', '6', '7', '40 / 52 / 57'],
          ['16', '32', '10', '8', '80 / 104 / 118'],
          ['32', '64', '18', '11', '160 / 208 / 241'],
          ['64', '128', '34', '12', '320 / 416 / 486'],
        ],
      },
      {
        type: 'figure',
        svg: delaySvg(),
        caption: 'The delays of the table against the number of bits. Both rippling designs are straight lines, one four times less steep than the other; the lookahead tree gains only a few gate delays each time the width is multiplied by four.',
      },
      {
        type: 'text',
        md: 'Three things stand out. Ripple delay doubles with every doubling of $n$. Blocks with rippling carries are about four times faster but still grow in proportion to $n$. The lookahead tree grows only by a few τ per level: 64 bits in 12 τ instead of 128 τ — for less than twice the gates of the ripple adder. (At 8 bits the extra level does not pay off yet: two blocks rippling are a little faster than a tree.)',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: R`A 16-bit adder is built from four 4-bit CLA blocks, with the carry rippling from block to block. The carry out of block 0, $c_4$, is ready after 3 τ, and each further block passes the carry on in 2 τ. After how many gate delays is $c_{16}$ ready?`,
          answer: 9,
          tolerance: 0,
          calc: '3+2*(4-1)',
          explain: R`$c_4$ at 3 τ, $c_8$ at 5 τ, $c_{12}$ at 7 τ, $c_{16}$ at **9 τ**. A 16-bit ripple-carry adder needs 32 τ for its carry-out.`,
        },
      },
      { type: 'text', md: '## Carry-select and carry-skip adders' },
      {
        type: 'text',
        md:
          'Lookahead is not the only way to beat the ripple. A **[[Carry-select adder|carry-select adder]]** refuses to wait for the carry at all: it adds the upper part of the numbers **twice**, once assuming the carry-in will be 0 and once assuming 1. When the real carry finally arrives from the lower part, a [[Multiplexer|multiplexer]] simply picks the right answer. A mux needs only about 2 τ, so the upper half no longer adds its own ripple time. Take a 16-bit adder split into four 4-bit ripple sections: every section has both of its results ready after 8 τ, and the carry then only has to get through three multiplexers, about 8 + 3 × 2 = 14 τ instead of 32 τ. The worst-case delay is more than halved, at the cost of nearly doubling the adder hardware.\n\n' +
          'A **[[Carry-skip adder|carry-skip adder]]** keeps one ripple adder per block but adds a bypass: if every column in a block propagates ($P = 1$), the carry into the block is sent straight to its carry-out, skipping the ripple inside. A carry then ripples only inside the first and last blocks it touches.',
      },
      {
        type: 'figure',
        svg: carrySelectSvg(),
        caption: 'An 8-bit carry-select adder made of 4-bit ripple sections. Both possible results for bits 7–4 are ready at the same time as $c_4$; the carry then only has to switch the multiplexer, so the whole sum is final after about 10 τ instead of the 16 τ of an 8-bit ripple-carry adder.',
      },
      {
        type: 'figure',
        svg: carrySkipSvg(),
        caption: R`Three blocks of a carry-skip adder. The block propagate $P$ switches a multiplexer at each carry output. In block 1 every column propagates ($P_1 = 1$), so the carry that arrives as $c_4$ goes straight on as $c_8$ along the bypass instead of rippling through four columns.`,
      },
      {
        type: 'reveal',
        title: 'Dig deeper: parallel-prefix adders',
        md:
          R`The lookahead tree is one member of a family called **parallel-prefix adders**. They all combine $(g, p)$ pairs with the same rule — a group made of a left part $(G_1, P_1)$ and a right part $(G_0, P_0)$ has $G = G_1 + P_1 G_0$ and $P = P_1 P_0$ — but arrange the combining network differently. Some use only 2-input combining cells and reach all carries in $\log_2 n$ levels at the cost of many cells and long wires; others use fewer cells and a few extra levels. Processor designers pick the arrangement that best fits their delay, area and wiring budget. On an FPGA you rarely build any of this: FPGAs contain a dedicated, very fast **carry chain** next to their look-up tables, so the plain “+” of an HDL is already quick.`,
      },
      { type: 'text', md: '## Multiplying binary numbers' },
      {
        type: 'text',
        md:
          'Long multiplication in binary is easier than in decimal, because each digit of the multiplier is 0 or 1. Every row of the work — a **[[Partial product|partial product]]** — is therefore either 0 or a copy of the multiplicand, shifted left by the position of the multiplier bit. Multiplying $1101_2$ (13) by $1011_2$ (11):\n\n' +
          '```\n' +
          '    1101    A = 13\n' +
          '  × 1011    B = 11\n' +
          '  ------\n' +
          '    1101    b0 = 1: A\n' +
          '   1101     b1 = 1: 2A\n' +
          '  0000      b2 = 0: 0\n' +
          ' 1101       b3 = 1: 8A\n' +
          '--------\n' +
          '10001111    = 143\n' +
          '```\n\n' +
          R`Two facts follow. An $n$-bit multiplier gives $n$ partial products, and each bit of a partial product is just $a_i\,b_j$ — an **AND gate**. And the product of two $n$-bit numbers needs up to $2n$ bits ($15 \times 15 = 225$ needs 8 bits).`,
      },
      {
        type: 'figure',
        svg: partialSvg(),
        caption: R`The same long multiplication with letters instead of numbers. Four rows of four AND gates form the 16 partial-product bits; row $j$ is shifted $j$ places to the left, so the bits to be added line up in eight columns, one for each product bit.`,
      },
      {
        type: 'formula',
        tex: R`A \times B = b_0 A + b_1 (2A) + b_2 (4A) \\ \quad\quad + \dots + b_{n-1} (2^{n-1} A)`,
        caption: 'A product is a sum of shifted copies of the multiplicand, one for every 1 bit of the multiplier',
        where: [['b_j', 'bit j of the multiplier: selects whether the shifted copy is added'], ['2^{j} A', 'the multiplicand shifted left by j places']],
      },
      { type: 'text', md: '## The array multiplier' },
      {
        type: 'text',
        md:
          R`An **[[Array multiplier|array multiplier]]** builds the long multiplication directly in gates. A grid of $n^2$ AND gates forms every partial-product bit at once; rows of full adders then add the partial products, each row adding one more shifted copy to the running sum. For 4 × 4 bits that is 16 AND gates and 12 full adders; for $n \times n$ bits, $n^2$ AND gates and $n(n-1)$ adders.` +
          '\n\n' +
          'Nothing is clocked: the product simply appears after the signals have settled. The slowest path zig-zags through the adder rows and along the last row’s carry chain — in our gate model 17 τ for 4 × 4 bits, and about 6 τ more for every extra bit (41 τ for 8 × 8). Real multipliers add the partial products with faster adder trees, but the idea is the same.',
      },
      {
        type: 'sim',
        id: 'array-multiplier',
        caption: 'A 4 × 4 array multiplier settling gate by gate. AND gates (top of each cell) form the partial-product bits; full adders add the rows. Change A or B and watch the new product ripple through; **Slowest change** shows the critical path (17 τ). Amber product bits are not final yet.',
      },
      { type: 'text', md: '## The shift-and-add multiplier' },
      {
        type: 'text',
        md:
          R`If speed matters less than size, one adder can be used again and again, once per multiplier bit. A **[[Shift-and-add multiplier|shift-and-add multiplier]]** keeps three [[Register|registers]] — the multiplicand $M$, the multiplier $Q$ and the product $P$ — and repeats one step per clock cycle. It is a small **datapath** controlled by a small **control unit**, a state machine like those in the [state machines lesson](#lesson-fsm-intro).`,
      },
      {
        type: 'steps',
        title: 'One clock cycle of the shift-and-add multiplier',
        items: [
          { title: 'Test', md: R`Look at the lowest bit of the multiplier, $Q_0$.` },
          { title: 'Add (or not)', md: R`If $Q_0 = 1$, the product register loads $P + M$; if $Q_0 = 0$ it keeps $P$. A multiplexer in front of $P$ makes this choice.` },
          { title: 'Shift', md: R`$M$ shifts left one place (it doubles, ready for the next bit’s weight) and $Q$ shifts right one place, bringing the next multiplier bit into $Q_0$ — both are [shift registers](#lesson-shift-registers).` },
          { title: 'Count', md: R`A counter $k$ counts the cycles. After $n$ cycles every multiplier bit has been used: the control unit signals **Done** and $P$ holds the product.` },
        ],
      },
      {
        type: 'sim',
        id: 'shift-add-multiplier',
        caption: 'A sequential 4-bit (or 8-bit) shift-and-add multiplier. Press **Start**, then give clock edges one by one (or let the clock run). Watch $Q_0$ select the multiplexer input, P load at each edge, M shift left and Q shift right. The control unit on the right moves IDLE → MUL → DONE; the table logs every cycle.',
      },
      {
        type: 'example',
        title: 'Tracing the shift-and-add multiplier',
        problem: R`Multiply $A = 1011$ (11) by $B = 0101$ (5) with a 4-bit shift-and-add multiplier. Give $P$, $M$ and $Q$ after each clock cycle.`,
        steps: [
          R`Load: $M = 11$, $Q = 0101$, $P = 0$.`,
          R`Cycle 1: $Q_0 = 1$ → $P = 0 + 11 = 11$. Shift: $M = 22$, $Q = 0010$.`,
          R`Cycle 2: $Q_0 = 0$ → $P$ stays 11. Shift: $M = 44$, $Q = 0001$.`,
          R`Cycle 3: $Q_0 = 1$ → $P = 11 + 44 = 55$. Shift: $M = 88$, $Q = 0000$.`,
          R`Cycle 4: $Q_0 = 0$ → $P$ stays 55. After 4 cycles the control unit stops: $P = 0011\,0111_2 = 55$ ✓ (11 × 5).`,
        ],
        answer: 'P goes 11, 11, 55, 55; the product 55 = 00110111₂ is ready after 4 clock cycles.',
        solved: {
          svg: traceSvg(),
          caption: R`The three registers at the start of each cycle. $Q$ moves right one place per cycle, so its lowest bit $Q_0$ (outlined) is each multiplier bit in turn; $M$ moves left, doubling. $P$ takes in $M$ only in the cycles where $Q_0 = 1$: $11 + 44 = 55$.`,
        },
      },
      {
        type: 'compare',
        items: [
          { title: 'Array multiplier', md: '* Combinational: the product appears after one settling time\n* About $n^2$ AND gates and $n(n-1)$ full adders\n* Fast, but large; the delay grows with $n$\n* Used where a product is needed every clock cycle (DSP blocks, processors)' },
          { title: 'Shift-and-add multiplier', md: '* Sequential: $n$ clock cycles per product\n* One adder, three registers, a counter and a small control unit\n* Small, but $n$ times slower\n* Used in small controllers and wherever multiplications are rare' },
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Signed multiplication',
        md:
          R`Everything above multiplies **unsigned** numbers. For [[Two’s complement|two’s-complement]] numbers two changes are needed. A negative multiplicand is handled by **sign-extending** each partial product to the full $2n$ bits before adding. A negative multiplier is handled by remembering that its top bit has the weight $-2^{n-1}$: the last partial product is **subtracted** instead of added. (Alternatively, multiply the magnitudes and fix the sign at the end.) Faster designs recode the multiplier — Booth’s algorithm looks at pairs of bits and replaces runs of 1s by one subtraction and one addition.`,
      },
      {
        type: 'keypoints',
        items: [
          'A ripple-carry adder needs about 2 τ per bit: its worst-case delay grows in proportion to the number of bits.',
          R`Generate $g_i = a_i b_i$ and propagate $p_i = a_i \oplus b_i$ describe what a column does with a carry; $c_{i+1} = g_i + p_i c_i$ and $s_i = p_i \oplus c_i$.`,
          'Unrolling the recurrence makes every carry a two-level AND-OR function of g, p and c₀: a 4-bit CLA finishes in 4 τ instead of 8 τ.',
          R`Flat lookahead becomes too big and too slow beyond a few bits; block generate $G$ and propagate $P$ let the same logic work in levels, so delay grows with $\log_4 n$.`,
          'Carry-select adders compute both possible upper results and choose with a multiplexer; carry-skip adders bypass blocks whose columns all propagate.',
          'Binary multiplication adds one shifted copy of the multiplicand for every 1 bit of the multiplier; partial-product bits are AND gates and an n × n product needs 2n bits.',
          'An array multiplier is fast, but its hardware grows with n² (n² AND gates and n(n − 1) full adders); a shift-and-add multiplier uses one adder for n clock cycles under a small control unit.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: R`In one column of an adder, $a_i = 1$ and $b_i = 0$. What does the column do with a carry arriving from the right?`,
        choices: ['It propagates it: $p_i = 1$, $g_i = 0$', 'It generates a new carry: $g_i = 1$', 'It kills it: $g_i = p_i = 0$', 'It both generates and propagates: $g_i = p_i = 1$'],
        answer: 0,
        explain: R`With exactly one input bit set, $p_i = a_i \oplus b_i = 1$ and $g_i = a_i b_i = 0$: the column passes an incoming carry on but cannot make one by itself.`,
      },
      {
        type: 'multi',
        q: R`A 4-bit CLA adds $a = 0110$ and $b = 0011$ with $c_0 = 0$. Which carries are 1? Select all that apply.`,
        choices: ['$c_1$', '$c_2$', '$c_3$', '$c_4$'],
        answer: [1, 2],
        fixedOrder: true,
        explain: R`$g = 0010$ and $p = 0101$ (bit 3 first). $c_1 = g_0 = 0$; $c_2 = g_1 = 1$; $c_3 = g_2 + p_2 g_1 = 1$; $c_4 = g_3 + p_3 c_3 = 0$ because $p_3 = 0$. So **$c_2$ and $c_3$**. Check: 6 + 3 = 9 = 1001, no carry-out.`,
      },
      {
        type: 'tf',
        q: 'In a 4-bit carry-lookahead adder, $c_4$ cannot be computed until $c_3$ is known.',
        answer: false,
        explain: R`That is exactly what lookahead avoids. The $c_4$ equation contains only $g$, $p$ and $c_0$, so all four carries are computed in parallel by two levels of gates.`,
      },
      {
        type: 'numeric',
        q: 'Each full adder of a 64-bit ripple-carry adder passes a carry on in 2 gate delays. Roughly how many gate delays does a carry need to cross all 64 bits?',
        answer: 128,
        tolerance: 0.02,
        calc: '64*2',
        explain: '64 × 2 = **128** gate delays. A lookahead tree of 4-bit units finishes a 64-bit addition in about 12 gate delays.',
      },
      {
        type: 'match',
        q: 'Match each adder with how its worst-case delay grows with the number of bits $n$.',
        pairs: [
          ['Ripple-carry adder', 'in proportion to n (2 τ per bit)'],
          ['4-bit CLA blocks with rippling carries', 'in proportion to n/4 (2 τ per block)'],
          ['Multi-level lookahead tree', 'with log₄ n (a few τ per level)'],
          ['Single 4-bit CLA', 'fixed: 4 τ'],
        ],
        explain: 'Rippling — whether per bit or per block — grows linearly. Lookahead levels grow logarithmically, because each level covers four times as many bits as the one below.',
      },
      {
        type: 'mcq',
        q: 'Why is a 32-bit adder not built as one flat, two-level lookahead circuit?',
        choices: [
          'The equations would need hundreds of gates and OR gates with 33 inputs, which are slow and impractical',
          'Two-level logic cannot compute a carry',
          'Lookahead only works for numbers with 4 bits',
          'The sum bits would be wrong for negative numbers',
        ],
        answer: 0,
        explain: R`$c_k$ needs $k$ AND gates and a $(k+1)$-input OR gate, so a flat 32-bit lookahead needs 528 AND gates and huge fan-in. Building lookahead in levels of 4 keeps every gate small.`,
      },
      {
        type: 'numeric',
        q: 'How many AND gates does an 8 × 8-bit array multiplier need to form all its partial-product bits?',
        answer: 64,
        tolerance: 0,
        calc: '8*8',
        explain: 'Every pair of bits $a_i b_j$ needs one AND gate: 8 × 8 = **64**. The partial products are then added by 8 × 7 = 56 full adders.',
      },
      {
        type: 'order',
        q: 'Put the actions of one clock cycle of a shift-and-add multiplier in order.',
        items: ['Look at the multiplier bit $Q_0$', 'Add $M$ to $P$ if $Q_0 = 1$', 'Shift $M$ left and $Q$ right', 'Count the cycle; stop after $n$ cycles'],
        explain: 'The low multiplier bit decides whether the shifted multiplicand is added; the shifts prepare the next bit and its weight; the counter tells the control unit when all n bits have been used.',
      },
      { type: 'gen', exercise: 'cla-carry' },
      { type: 'gen', exercise: 'binary-multiplication' },
      {
        type: 'numeric',
        q: R`A 16-bit carry-select adder is split into four 4-bit ripple-carry sections. Every section has both of its possible results ready after 8 gate delays, and each multiplexer that passes the carry on adds 2 gate delays. After how many gate delays is the carry-out $c_{16}$ ready?`,
        answer: 14,
        tolerance: 0,
        calc: '8+3*2',
        explain: R`The real carry $c_4$ leaves the lowest section after 8 τ. It then selects the carry of each of the three upper sections in turn, 2 τ per multiplexer: $8 + 3 \times 2 =$ **14 τ**. A plain 16-bit ripple-carry adder needs 32 τ.`,
      },
    ],
  });
})();
