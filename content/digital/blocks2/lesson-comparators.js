/* Combinational building blocks — lesson: Magnitude comparators and code converters */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.regKit.fig;
  const S = F.S;
  const C = F.C;

  /* A comparator at work: the thermostat of the opening text, with 8-bit temperatures. */
  function inUseSvg() {
    const W = 720, H = 226;
    let s = '';
    const tint = (i) => (i === 5 ? C.acc : null);
    const a = F.bits(148, 46, '01000010', { w: 24, h: 30, size: 15, group: 4, gap: 6, tint });
    const b = F.bits(148, 122, '01000110', { w: 24, h: 30, size: 15, group: 4, gap: 6, tint });
    s += F.t(136, 59, 'room temperature', { anchor: 'end' }) + F.note(136, 76, 'A = 66 °F', { anchor: 'end' });
    s += F.t(136, 135, 'set point', { anchor: 'end' }) + F.note(136, 152, 'B = 70 °F', { anchor: 'end' });
    const blk = F.block(396, 30, 196, 138, {
      title: ['magnitude', 'comparator'], titleX: 396 + 84,
      left: [{ n: 'A', at: (a.mid - 30) / 138, len: 396 - a.x1, w: 3 }, { n: 'B', at: (b.mid - 30) / 138, len: 396 - b.x1, w: 3 }],
      right: [{ n: 'A > B', at: 0.2, len: 34 }, { n: 'A = B', at: 0.5, len: 34 }, { n: 'A < B', at: 0.8, len: 34, color: C.acc, nameColor: C.acc }],
    });
    s += a.svg + b.svg + blk.svg + F.slash(372, a.mid, 8) + F.slash(372, b.mid, 8);
    s += F.val(blk.R[0][0] + 12, blk.R[0][1] + 5, '0', { color: C.muted }) + F.val(blk.R[1][0] + 12, blk.R[1][1] + 5, '0', { color: C.muted }) + F.val(blk.R[2][0] + 12, blk.R[2][1] + 5, '1');
    s += F.t(blk.R[2][0] + 26, blk.R[2][1] + 5, 'heat on', { color: C.acc, weight: 700 });
    s += S.path('M' + a.cx[5] + ',' + (a.y + a.h + 4) + ' V' + (b.y - 4), { color: C.acc, width: 1.4, dash: '3 3' });
    s += F.t(a.x0, 190, 'the first bit from the left where they differ decides: B has the 1 there', { size: 12.5, color: C.acc });
    s += F.note(a.x0, 208, 'for any two numbers exactly one of the three outputs is 1', { size: 12.5, anchor: 'start' });
    return F.fig(W, H, 'A magnitude comparator used in a thermostat. Input A is the room temperature, 66 degrees Fahrenheit, binary 0100 0010; input B is the set point, 70 degrees, binary 0100 0110. The numbers first differ at bit 2, where B has the 1, so the output A less than B is 1 and turns the heat on; the outputs A greater than B and A equal to B are 0.', s);
  }

  /* A 4-bit equality comparator as gates, with one unequal pair. */
  function equalSvg() {
    const W = 720, H = 306;
    let s = '';
    const A = '0110', B = '0100';
    const and = S.gate('and', 486, 150, { n: 4, h: 76 });
    const xv = [452, 426, 426, 452];
    for (let i = 0; i < 4; i++) {
      const bit = 3 - i;
      const y = 54 + i * 64;
      const eq = A[i] === B[i];
      const col = eq ? C.dig : C.ana;
      if (!eq) s += F.area(96, y - 27, 316, 54, C.ana, 0.09, 8);
      const g = S.gate('xnor', 250, y, { h: 40 });
      s += S.wire([[208, g.ins[0][1]], g.ins[0]]) + S.wire([[208, g.ins[1][1]], g.ins[1]]);
      s += S.fx(200, g.ins[0][1] + 3, 'A_' + bit + ' = ' + A[i], { anchor: 'end', size: 16 }) + S.fx(200, g.ins[1][1] + 7, 'B_' + bit + ' = ' + B[i], { anchor: 'end', size: 16 });
      s += S.wire([g.out, [xv[i], y], [xv[i], and.ins[i][1]], and.ins[i]], { color: col, width: 2.2 });
      s += S.fx(g.out[0] + 10, y - 8, 'x_' + bit + ' = ' + (eq ? 1 : 0), { size: 16, color: col });
      s += g.svg;
    }
    s += and.svg + S.wire([and.out, [and.out[0] + 40, and.out[1]]], { color: C.ana, width: 2.4 });
    s += S.fx(and.out[0] + 48, and.out[1] + 5, 'E = 0', { size: 16, color: C.ana });
    s += F.t(and.out[0] + 48, and.out[1] + 28, 'not equal', { color: C.ana, size: 12.5 });
    s += F.note(104, 290, 'one XNOR per pair of bits', { anchor: 'start' }) + F.note(and.x + 40, 290, 'E = 1 only if all four are 1', {});
    return F.fig(W, H, 'A 4-bit equality comparator comparing A = 0110 with B = 0100. Four XNOR gates compare the bit pairs: bits 3, 2 and 0 are equal and give 1, bit 1 differs and gives 0. A 4-input AND gate combines the four results, so its output E is 0: the numbers are not equal.', s);
  }

  /* One bit of a magnitude comparator: XNOR for "equal", two ANDs with one inverted input for "bigger" and "smaller". */
  function cellSvg() {
    const W = 720, H = 256;
    let s = '';
    const xA = 126, xB = 160, xg = 250;
    const g1 = S.gate('and', xg, 56, { h: 40, inBubbles: [1] });
    const g2 = S.gate('xnor', xg, 128, { h: 40 });
    const g3 = S.gate('and', xg, 200, { h: 40, inBubbles: [0] });
    const yA = g1.ins[0][1], yB = g3.ins[1][1];
    s += S.fx(64, yA + 5, 'A_i', { anchor: 'end', size: 16 }) + S.fx(64, yB + 5, 'B_i', { anchor: 'end', size: 16 });
    s += S.wire([[72, yA], g1.ins[0]]) + S.wire([[xA, yA], [xA, g3.ins[0][1]], g3.ins[0]]) + S.wire([[xA, g2.ins[0][1]], g2.ins[0]]);
    s += S.dot(xA, yA) + S.dot(xA, g2.ins[0][1]);
    s += S.wire([[72, yB], g3.ins[1]]) + S.wire([[xB, yB], [xB, g1.ins[1][1]], g1.ins[1]]) + S.wire([[xB, g2.ins[1][1]], g2.ins[1]]);
    s += S.dot(xB, yB) + S.dot(xB, g2.ins[1][1]);
    const outs = [
      [g1, 'g_i = A_i~{B_i}', 'this bit says A is bigger', C.good],
      [g2, 'x_i = ~{A_i ⊕ B_i}', 'the two bits are equal', C.dig],
      [g3, 'l_i = ~{A_i}B_i', 'this bit says B is bigger', C.ana],
    ];
    outs.forEach(([g, fx, note, col]) => {
      s += S.wire([g.out, [344, g.out[1]]], { color: col, width: 2.4 }) + g.svg;
      s += S.fx(354, g.out[1] + 1, fx, { size: 16, color: col }) + F.note(354, g.out[1] + 20, note, { anchor: 'start' });
    });
    // truth table of the three outputs
    const tx = [566, 590, 632, 660, 688];
    const head = ['A_i', 'B_i', 'g_i', 'x_i', 'l_i'];
    const cols = [C.ink, C.ink, C.good, C.dig, C.ana];
    s += F.divider(538, 20, 538, H - 20);
    head.forEach((hd, k) => (s += S.fx(tx[k], 58, hd, { anchor: 'middle', size: 16, color: cols[k] })));
    s += S.line(552, 68, 704, 68, { color: C.line, width: 1.2 }) + S.line(611, 40, 611, 190, { color: C.line, width: 1.2 });
    [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([a, b], r) => {
      const row = [a, b, a & (1 - b), a === b ? 1 : 0, (1 - a) & b];
      row.forEach((v, k) => (s += S.text(tx[k], 94 + r * 28, String(v), { size: 15, weight: 700, mono: true, anchor: 'middle', color: k < 2 ? C.ink : v ? cols[k] : C.muted, raw: true })));
    });
    s += F.note(628, 216, 'in every row exactly') + F.note(628, 233, 'one output is 1');
    return F.fig(W, H, 'One bit position of a magnitude comparator. An AND gate with its B input inverted gives g, which is 1 when A has a 1 and B a 0. An XNOR gate gives x, which is 1 when the two bits are equal. An AND gate with its A input inverted gives l, which is 1 when B has a 1 and A a 0. A truth table shows that for each of the four input pairs exactly one of g, x and l is 1.', s);
  }

  /* Two 4-bit numbers compared from the most significant bit down. o.x adds the row of x signals and the three outputs. */
  function scanSvg(A, B, o = {}) {
    const W = 720, H = o.x ? 262 : 226;
    let s = '';
    const first = [0, 1, 2, 3].find((i) => A[i] !== B[i]);
    const aWins = A[first] === '1';
    const cw = 54, x0 = 150, yA = 62, yB = 104;
    const tint = (i) => (i === first ? C.acc : null);
    const dim = (i) => (i > first ? C.muted : null);
    const ra = F.bits(x0, yA, A, { w: cw, h: 34, size: 17, tint, color: dim, dash: (i) => i > first });
    const rb = F.bits(x0, yB, B, { w: cw, h: 34, size: 17, tint, color: dim, dash: (i) => i > first });
    s += ra.svg + rb.svg;
    s += S.fx(x0 - 12, yA + 23, 'A = ' + parseInt(A, 2), { anchor: 'end', size: 16 }) + S.fx(x0 - 12, yB + 23, 'B = ' + parseInt(B, 2), { anchor: 'end', size: 16 });
    for (let i = 0; i < 4; i++) s += F.note(ra.cx[i], 50, 'bit ' + (3 - i), { size: 12.5, color: i === first ? C.acc : C.muted });
    s += S.arrow(x0 + 6, 24, x0 + 4 * cw - 6, 24, { color: C.muted, width: 1.6 }) + F.note(x0 + 2 * cw, 16, 'start at the most significant bit', { size: 12.5 });
    let y = yB + 34 + 8;
    if (o.x) {
      const xs = [0, 1, 2, 3].map((i) => (A[i] === B[i] ? '1' : '0'));
      const rx = F.bits(x0, y + 4, xs, { w: cw, h: 30, size: 16, color: (i, v) => (v === '1' ? C.dig : C.ana) });
      s += rx.svg + S.fx(x0 - 12, y + 25, 'x_i', { anchor: 'end', size: 16, color: C.dig });
      y += 40;
    }
    for (let i = 0; i < 4; i++) {
      const cx = ra.cx[i];
      if (i < first) s += F.tag(cx, y + 16, 'tie', C.muted, { size: 12 });
      else if (i === first) s += F.tag(cx, y + 16, (aWins ? 'A' : 'B') + ' wins', C.acc, { size: 12, pad: 5 });
    }
    if (first < 3) {
      const xa = ra.cx[first + 1] - cw / 2 + 10, xb = ra.cx[3] + cw / 2 - 4;
      s += S.bracket(xa, xb, y + 6, { color: C.muted }) + F.note((xa + xb) / 2, y + 30, first === 2 ? 'not asked' : 'not asked any more', { size: 12 });
    }
    // the verdict
    const xr = 414;
    s += F.divider(xr - 22, 20, xr - 22, H - 20);
    const wt = 1 << (3 - first);
    if (o.x) {
      const e = A === B ? 1 : 0, g = aWins ? 1 : 0, l = aWins ? 0 : 1;
      [['E', e, 'A = B'], ['G', g, 'A > B'], ['L', l, 'A < B']].forEach(([n, v, m], k) => {
        const yy = 70 + k * 40;
        s += S.fx(xr + 8, yy, n + ' = ' + v, { size: 17, color: v ? C.acc : C.muted }) + F.note(xr + 86, yy - 1, m, { anchor: 'start', size: 13, color: v ? C.acc : C.muted });
      });
      s += F.t(xr + 8, 198, 'bit ' + (3 - first) + ' decides: there ' + (aWins ? 'A' : 'B') + ' has the 1', { color: C.acc });
      s += F.note(xr + 8, 218, parseInt(A, 2) + (aWins ? ' > ' : ' < ') + parseInt(B, 2) + ', whatever the bits to its right are', { anchor: 'start', size: 12.5 });
    } else {
      s += S.fx(xr + 8, 78, aWins ? 'A > B' : 'A < B', { size: 22, color: C.acc }) + F.note(xr + 100, 76, parseInt(A, 2) + (aWins ? ' > ' : ' < ') + parseInt(B, 2), { anchor: 'start', size: 14 });
      s += F.t(xr + 8, 116, 'decided at bit ' + (3 - first) + ': ' + (aWins ? 'A' : 'B') + ' has a 1, ' + (aWins ? 'B' : 'A') + ' a 0', { color: C.acc });
      s += F.note(xr + 8, 150, 'Bit ' + (3 - first) + ' is worth ' + wt + '. The bits to its right', { anchor: 'start', size: 12.5 });
      s += F.note(xr + 8, 168, 'are worth at most ' + (wt - 1) + ' together, so they', { anchor: 'start', size: 12.5 });
      s += F.note(xr + 8, 186, 'cannot turn the result around.', { anchor: 'start', size: 12.5 });
    }
    const say = 'Comparing A = ' + A + ' (' + parseInt(A, 2) + ') with B = ' + B + ' (' + parseInt(B, 2) + ') from the most significant bit down. ' +
      (first ? 'The bits above bit ' + (3 - first) + ' are equal. ' : '') + 'At bit ' + (3 - first) + ' ' + (aWins ? 'A' : 'B') + ' has a 1 and ' + (aWins ? 'B' : 'A') + ' a 0, which decides that A is ' + (aWins ? 'greater' : 'less') + ' than B; the lower bits cannot change the result.' +
      (o.x ? ' The equality signals x are ' + [0, 1, 2, 3].map((i) => (A[i] === B[i] ? 1 : 0)).join(', ') + ' for bits 3 to 0, and the outputs are E = 0, G = ' + (aWins ? 1 : 0) + ', L = ' + (aWins ? 0 : 1) + '.' : '');
    return F.fig(W, H, say, s);
  }

  /* A subtractor used as a comparator: A + not B + 1 and the four flags. */
  function flagsSvg() {
    const W = 720, H = 290;
    let s = '';
    const bx = 236, by = 40, bw = 150, bh = 164;
    const yA = 78, yB = 150, yC = 70, yR = 136, yV = 186;
    s += S.fx(48, yA + 5, 'A', { anchor: 'end', size: 16 }) + S.wire([[56, yA], [bx, yA]], { width: 3 }) + F.slash(96, yA, 4);
    const inv = S.gate('not', 118, yB, { h: 30 });
    s += S.fx(48, yB + 5, 'B', { anchor: 'end', size: 16 }) + S.wire([[56, yB], inv.ins[0]], { width: 3 }) + F.slash(86, yB, 4) + S.wire([inv.out, [bx, yB]], { width: 3 }) + inv.svg;
    s += S.fx(196, yB - 9, '~B', { anchor: 'middle', size: 15 }) + F.note(132, yB + 34, 'every bit inverted', { size: 12.5 });
    s += F.box(bx, by, bw, bh, { rx: 6 }) + F.title(bx + bw / 2, by + 74, '4-bit adder') + S.fx(bx + bw / 2, by + 98, 'A + ~B + 1', { anchor: 'middle', size: 15, color: C.muted });
    s += S.wire([[bx + bw / 2, by + bh], [bx + bw / 2, by + bh + 22]], { color: C.ana }) + F.val(bx + bw / 2, by + bh + 40, '1', { color: C.ana });
    s += F.t(bx + bw / 2 + 12, by + bh + 40, 'carry in: the “+ 1”', { color: C.ana, size: 12.5 });
    const fx0 = 500, fw = 34;
    const flags = [['C', yC, 'carry out of the top bit', C.ana], ['Z', 114, '1 when the result is 0000', C.dig], ['N', 158, 'top bit of the result (sign)', C.dig], ['V', 202, 'signed overflow', C.dig]];
    s += S.wire([[bx + bw, yC], [fx0, yC]], { color: C.ana }) + F.note(bx + bw + 8, yC - 8, 'carry out', { anchor: 'start', size: 12.5, color: C.ana });
    s += S.wire([[bx + bw, yR], [456, yR]], { color: C.dig, width: 3 }) + F.slash(416, yR, 4, { color: C.dig }) + F.note(bx + bw + 8, yR + 20, 'result', { anchor: 'start', size: 12.5, color: C.dig });
    s += S.wire([[fx0, 114], [456, 114], [456, 158], [fx0, 158]], { color: C.dig }) + S.dot(456, yR, { color: C.dig });
    s += S.wire([[bx + bw, yV], [440, yV], [440, 202], [fx0, 202]], { color: C.dig });
    flags.forEach(([n, y, txt, col]) => {
      s += F.seg(fx0, y - 16, fw, 32, '', col, { opacity: 0.12 }) + S.fx(fx0 + fw / 2, y + 5.5, n, { anchor: 'middle', size: 17, color: col });
      s += F.note(fx0 + fw + 10, y + 4.5, txt, { anchor: 'start', size: 12.5 });
    });
    s += F.title(fx0 + 90, 30, 'the flags') + F.note(W / 2, 276, 'one subtraction A − B, no comparator: the flags already hold the answer', { size: 12.5 });
    return F.fig(W, H, 'A comparison made with a subtractor. A 4-bit adder receives A, the inverted bits of B and a carry-in of 1, so it computes A minus B. Four flags are taken from it: C is the carry out of the top bit, Z is 1 when the result is 0000, N is the top bit of the result and V signals signed overflow.', s);
  }

  /* The worked subtraction 0101 − 1101 in columns, its flags and the two readings. */
  function subSolvedSvg() {
    const W = 720, H = 268;
    let s = '';
    const x0 = 150, cw = 36;
    const car = F.bits(x0, 34, '1111', { w: cw, h: 26, size: 14, color: () => C.ana, tint: () => C.ana, tintOpacity: 0.08 });
    const ra = F.bits(x0, 70, '0101', { w: cw, h: 32 });
    const rb = F.bits(x0, 108, '0010', { w: cw, h: 32 });
    const rr = F.bits(x0, 158, '1000', { w: cw, h: 32, tint: (i) => (i === 0 ? C.acc : null) });
    s += car.svg + ra.svg + rb.svg + rr.svg;
    s += F.note(x0 - 12, 52, 'carries', { anchor: 'end', color: C.ana, size: 12.5 }) + S.fx(x0 - 12, 92, 'A', { anchor: 'end', size: 16 }) + S.fx(x0 - 12, 130, '~B', { anchor: 'end', size: 16 });
    s += S.text(x0 - 64, 130, '+', { size: 17, weight: 700, anchor: 'middle' }) + F.note(x0 + 4 * cw + 10, 179, 'result', { anchor: 'start', size: 12.5 });
    s += S.line(x0 - 78, 149, x0 + 4 * cw + 4, 149, { color: C.ink, width: 1.6 });
    s += F.note(x0 + 4 * cw + 10, 52, '← the + 1', { anchor: 'start', color: C.ana, size: 12.5 });
    // carry out of the top bit
    s += F.seg(x0 - 66, 158, cw, 32, '0', C.ana, { size: 16, mono: true, opacity: 0.1, dash: '4 3', raw: true });
    s += F.note(x0 - 48, 208, 'no carry:', { color: C.ana, size: 12.5 }) + S.fx(x0 - 48, 228, 'C = 0', { anchor: 'middle', size: 16, color: C.ana });
    s += F.note(rr.cx[0] + 8, 208, 'top bit:', { color: C.acc, size: 12.5 }) + S.fx(rr.cx[0] + 8, 228, 'N = 1', { anchor: 'middle', size: 16, color: C.acc });
    s += F.note(x0 + 2 * cw - 20, 254, 'the second row is B = 1101 with every bit inverted', { size: 12.5 });
    // flags and readings
    const xr = 404;
    s += F.divider(xr - 24, 20, xr - 24, H - 20);
    [['Z', '0'], ['C', '0'], ['N', '1'], ['V', '1']].forEach(([n, v], k) => {
      const x = xr + k * 74;
      s += S.fx(x, 52, n + ' = ' + v, { size: 17, color: v === '1' ? C.acc : C.muted });
    });
    s += F.note(xr, 76, 'V = 1: (+5) − (−3) = +8 does not fit in 4 signed bits', { anchor: 'start', size: 12 });
    s += F.seg(xr, 96, 296, 66, '', C.ana, { opacity: 0.08, rx: 8 }) + F.t(xr + 12, 118, 'read as unsigned numbers', { color: C.ana });
    s += S.fx(xr + 12, 146, 'C = 0', { size: 16 }) + F.t(xr + 66, 145, '(a borrow), so A < B:  5 < 13', {});
    s += F.seg(xr, 176, 296, 66, '', C.acc, { opacity: 0.08, rx: 8 }) + F.t(xr + 12, 198, 'read as signed numbers', { color: C.acc });
    s += S.fx(xr + 12, 226, 'N ⊕ V = 0, Z = 0', { size: 16 }) + F.t(xr + 150, 225, 'so A > B:  +5 > −3', {});
    return F.fig(W, H, 'The subtraction 0101 minus 1101 done as 0101 plus 0010 plus 1 in columns. Every column produces a carry into the next, the result is 1000 and there is no carry out of the top bit. The flags are Z = 0, C = 0, N = 1 and V = 1. Read as unsigned numbers, C = 0 is a borrow, so A is less than B: 5 is less than 13. Read as signed numbers, N exclusive-or V is 0 and Z is 0, so A is greater than B: plus 5 is greater than minus 3.', s);
  }

  /* Binary → Gray (one XOR per output, all side by side) and Gray → binary (a chain of XORs). */
  function graySvg() {
    const W = 760, H = 296;
    let s = '';
    const yTop = 62, yOut = 236;
    s += F.title(190, 26, 'Binary → Gray: gates side by side') + F.title(570, 26, 'Gray → binary: a chain of gates') + F.divider(380, 14, 380, H - 14);
    // left
    const xs = [70, 150, 230, 310];
    xs.forEach((x, k) => (s += S.fx(x, yTop - 8, 'B_' + (3 - k), { anchor: 'middle', size: 16 })));
    s += S.wire([[xs[0], yTop], [xs[0], yOut]], { color: C.dig, width: 2.4 }) + S.fx(xs[0], yOut + 20, 'G_3', { anchor: 'middle', size: 16, color: C.dig });
    for (let k = 1; k < 4; k++) {
      const g = F.gateDown('xor', xs[k] - 9, 130, { h: 36 });
      s += S.wire([[xs[k], yTop], [xs[k], 110], [g.ins[0][0], 110], g.ins[0]]);
      s += S.wire([[xs[k - 1], 88], [g.ins[1][0], 88], g.ins[1]]) + S.dot(xs[k - 1], 88);
      s += S.wire([g.out, [g.out[0], yOut]], { color: C.dig, width: 2.4 }) + g.svg;
      s += S.fx(g.out[0], yOut + 20, 'G_' + (3 - k), { anchor: 'middle', size: 16, color: C.dig });
    }
    s += F.note(190, 280, 'every output is ready after one gate delay');
    // right
    const xg = [450, 530, 610, 690];
    const yg = [0, 96, 142, 188];
    xg.forEach((x, k) => (s += S.fx(x, yTop - 8, 'G_' + (3 - k), { anchor: 'middle', size: 16 })));
    s += S.wire([[xg[0], yTop], [xg[0], yOut]], { color: C.dig, width: 2.4 }) + S.fx(xg[0], yOut + 20, 'B_3', { anchor: 'middle', size: 16, color: C.dig });
    let px = xg[0];
    for (let k = 1; k < 4; k++) {
      const g = F.gateDown('xor', xg[k] - 9, yg[k], { h: 36 });
      s += S.wire([[xg[k], yTop], [xg[k], yg[k] - 12], [g.ins[0][0], yg[k] - 12], g.ins[0]]);
      s += S.wire([[px, yg[k] - 22], [g.ins[1][0], yg[k] - 22], g.ins[1]], { color: C.ana, width: 2.4 }) + S.dot(px, yg[k] - 22, { color: C.ana });
      s += S.wire([g.out, [g.out[0], yOut]], { color: k === 3 ? C.ana : C.dig, width: 2.4 });
      if (k < 3) s += S.wire([g.out, [g.out[0], yg[k + 1] - 22]], { color: C.ana, width: 2.4 });
      s += g.svg + S.fx(g.out[0], yOut + 20, 'B_' + (3 - k), { anchor: 'middle', size: 16, color: k === 3 ? C.ana : C.dig });
      px = g.out[0];
    }
    s += S.wire([[xg[0], yTop], [xg[0], yg[1] - 22]], { color: C.ana, width: 2.4 }) + S.dot(xg[0], yg[1] - 22, { color: C.ana });
    s += F.t(570, 280, 'the last output has to wait for three gates in a row', { anchor: 'middle', color: C.ana, size: 12.5 });
    return F.fig(W, H, 'Left: a 4-bit binary-to-Gray converter. G3 is a copy of B3, and three XOR gates side by side each combine two neighboring binary bits, so every output is ready after one gate delay. Right: a 4-bit Gray-to-binary converter. B3 is a copy of G3, and each of three XOR gates combines one Gray bit with the binary bit produced by the gate before it, so the gates form a chain and B0 waits for three gate delays.', s);
  }

  /* The worked conversion 1101 → 1011 → 1101, bit by bit. */
  function graySolvedSvg() {
    const W = 720, H = 246;
    let s = '';
    const cw = 38, pitch = 66, y1 = 56, y2 = 164, yx = 124;
    s += F.title(180, 26, '1101 to Gray code') + F.title(540, 26, 'and back to binary') + F.divider(360, 14, 360, H - 14);
    const row = (x0, y, bits, col) => bits.split('').map((v, k) => {
      const x = x0 + k * pitch;
      s += F.bits(x, y, v, { w: cw, h: 34, size: 17, tint: col ? () => col : null }).svg;
      return x + cw / 2;
    });
    // to Gray
    const xb = row(72, y1, '1101');
    row(72, y2, '1011', C.dig);
    s += S.fx(58, y1 + 23, 'B', { anchor: 'end', size: 16 }) + S.fx(58, y2 + 23, 'G', { anchor: 'end', size: 16, color: C.dig });
    s += S.arrow(xb[0], y1 + 38, xb[0], y2 - 5, { color: C.dig }) + F.note(xb[0] - 8, yx + 5, 'copy', { anchor: 'end', size: 12 });
    for (let k = 1; k < 4; k++) {
      s += S.wire([[xb[k - 1] + 10, y1 + 37], [xb[k] - 8, yx - 6]], { color: C.wire, width: 1.8 }) + S.wire([[xb[k], y1 + 37], [xb[k], yx - 9]], { color: C.wire, width: 1.8 });
      s += S.arrow(xb[k], yx + 9, xb[k], y2 - 5, { color: C.dig }) + F.xor(xb[k], yx);
    }
    s += F.note(180, 226, 'each Gray bit: do two neighbors differ?');
    // back
    const xg = row(432, y1, '1011', C.dig);
    row(432, y2, '1101');
    s += S.fx(418, y1 + 23, 'G', { anchor: 'end', size: 16, color: C.dig }) + S.fx(418, y2 + 23, 'B', { anchor: 'end', size: 16 });
    s += S.arrow(xg[0], y1 + 38, xg[0], y2 - 5, { color: C.ink }) + F.note(xg[0] - 8, yx + 5, 'copy', { anchor: 'end', size: 12 });
    for (let k = 1; k < 4; k++) {
      const xm = xg[k - 1] + cw / 2 + (pitch - cw) / 2;
      s += S.wire([[xg[k - 1] + cw / 2 + 2, y2 + 17], [xm, y2 + 17], [xm, yx], [xg[k] - 9, yx]], { color: C.ana, width: 2 });
      s += S.wire([[xg[k], y1 + 37], [xg[k], yx - 9]], { color: C.wire, width: 1.8 });
      s += S.arrow(xg[k], yx + 9, xg[k], y2 - 5, { color: C.ink }) + F.xor(xg[k], yx);
    }
    s += F.t(540, 226, 'each binary bit needs the one before it', { anchor: 'middle', size: 12.5, color: C.ana });
    return F.fig(W, H, 'The conversion of binary 1101 to Gray code and back, bit by bit. To Gray: the top bit 1 is copied, and each further Gray bit is the XOR of two neighboring binary bits: 1 XOR 1 = 0, 1 XOR 0 = 1, 0 XOR 1 = 1, giving 1011. Back to binary: the top bit 1 is copied, and each further binary bit is the XOR of the binary bit just found and the next Gray bit: 1 XOR 0 = 1, 1 XOR 1 = 0, 0 XOR 1 = 1, giving 1101 again.', s);
  }

  /* BCD 47 to binary: 10·T + U as two shifted copies of T plus U. */
  function bcdSvg() {
    const W = 720, H = 292;
    let s = '';
    const cw = 34, x0 = 316;
    const T = '0100', U = '0111';
    // the BCD number
    const t = F.bits(156, 26, T, { w: 28, h: 30, size: 15, tint: () => C.acc });
    const u = F.bits(430, 26, U, { w: 28, h: 30, size: 15, tint: () => C.ana });
    s += t.svg + u.svg + F.t(146, 46, 'tens digit T = 4', { anchor: 'end', color: C.acc }) + F.t(420, 46, 'units digit U = 7', { anchor: 'end', color: C.ana });
    s += F.note(u.x1 + 14, 46, 'BCD 47', { anchor: 'start', size: 13 });
    // the three rows to add
    const wts = [64, 32, 16, 8, 4, 2, 1];
    wts.forEach((w, k) => (s += F.note(x0 + k * cw + cw / 2, 96, String(w), { size: 12.5 })));
    const mk = (label, bits, from, to, col, val, y) => {
      const r = F.bits(x0, y, bits, { w: cw, h: 30, size: 16, tint: (i) => (i >= from && i <= to ? col : null), color: (i) => (i >= from && i <= to ? null : C.muted) });
      s += r.svg + F.t(x0 - 12, y + 20, label, { anchor: 'end' }) + S.text(r.x1 + 14, y + 20.5, val, { size: 14, weight: 700, mono: true, raw: true });
    };
    mk('8 × T: T moved 3 places left', '0100000', 0, 3, C.acc, '= 32', 104);
    mk('2 × T: T moved 1 place left', '0001000', 2, 5, C.acc, '=  8', 140);
    mk('U as it is', '0000111', 3, 6, C.ana, '=  7', 176);
    s += S.line(x0 - 236, 216, x0 + 7 * cw + 60, 216, { color: C.ink, width: 1.6 }) + S.text(x0 - 226, 196, '+', { size: 17, weight: 700 });
    const sum = F.bits(x0, 226, '0101111', { w: cw, h: 30, size: 16 });
    s += sum.svg + F.t(x0 - 12, 246, 'sum: the binary number', { anchor: 'end' }) + S.text(sum.x1 + 14, 246.5, '= 47', { size: 14, weight: 700, mono: true, raw: true });
    s += F.note(W / 2, 280, '10 × T = 8 × T + 2 × T, and multiplying by 8 or by 2 is only a shift: wires, no gates', { size: 12.5 });
    return F.fig(W, H, 'BCD 47 converted to binary. The tens digit T is 0100 and the units digit U is 0111. Three rows are added in columns weighted 64 to 1: T shifted left three places, 0100000 = 32; T shifted left one place, 0001000 = 8; and U, 0000111 = 7. The sum is 0101111, which is 47.', s);
  }

  /* The nine's-complement converter: Karnaugh maps of W and X and the finished circuit. */
  function ninesSvg() {
    const W = 760, H = 300;
    let s = '';
    const cell = (ones) => (m) => (m > 9 ? 'X' : ones.includes(m) ? '1' : '0');
    const kw = S.kmap(4, cell([0, 1]), { x: 6, y: 8, cs: 40, title: 'W', loops: [{ cells: [0, 1], color: C.acc }] });
    const kx = S.kmap(4, cell([2, 3, 4, 5]), { x: 246, y: 8, cs: 40, title: 'X', loops: [{ cells: [2, 3, 10, 11], color: C.acc }, { cells: [4, 5, 12, 13], color: C.ana }] });
    s += kw.svg + kx.svg;
    s += S.fx(kw.x0 + kw.w / 2, 264, 'W = ~A ~B ~C', { anchor: 'middle', size: 16, color: C.acc });
    let px = kx.x0 + kx.w / 2 - S.fxW('X = ~BC + B~C', 16) / 2;
    [['X = ', C.ink], ['~BC', C.acc], [' + ', C.ink], ['B~C', C.ana]].forEach(([t, col]) => {
      s += S.fx(px, 264, t, { size: 16, color: col });
      px += S.fxW(t, 16);
    });
    s += F.note(kw.x0 + kw.w / 2, 286, '8 and 9 are real 0s: A stays') + F.note(kx.x0 + kx.w / 2, 286, 'the X cells widen both groups');
    s += F.divider(492, 14, 492, H - 14) + F.title(626, 30, 'The circuit');
    const gx = 592;
    const gw = S.gateIO('and', gx, 80, { n: 3, h: 58, inBubbles: true, ins: ['A', 'B', 'C'], out: 'W', lead: 26, outLead: 30 });
    const gxo = S.gateIO('xor', gx, 148, { h: 40, ins: ['B', 'C'], out: 'X', lead: 34, outLead: 30 });
    const gz = S.gateIO('not', gx, 254, { h: 30, ins: ['D'], out: 'Z', lead: 34, outLead: 38 });
    s += gw.svg + gxo.svg + gz.svg;
    s += S.wire([[gx - 34, 204], [gxo.out[0], 204]]) + S.fx(gx - 40, 209, 'C', { anchor: 'end' }) + S.fx(gxo.out[0] + 6, 209, 'Y');
    return F.fig(W, H, 'Karnaugh maps for two outputs of the nine’s-complement converter, with don’t-cares in the cells 10 to 15. In the map of W the 1s in cells 0 and 1 form one group of two: W = not A and not B and not C. In the map of X the 1s in cells 2, 3 and in cells 4, 5 each grow with two don’t-care cells into a group of four: X = not B and C, or B and not C, which is B XOR C. The finished circuit: a 3-input AND gate with inverted inputs A, B, C gives W, an XOR gate of B and C gives X, Y is the wire C and an inverter on D gives Z.', s);
  }

  EL.lesson({
    id: 'comparators-digital',
    subcategory: 'combinational',
    title: 'Magnitude comparators and code converters',
    summary: 'How logic decides whether one binary number equals, exceeds or falls below another — XNOR equality, the MSB-first magnitude comparator, cascading and the subtractor shortcut — and how code converters translate between binary, Gray and BCD, designed from a truth table with Karnaugh maps.',
    level: 'beginner',
    minutes: 40,
    objectives: [
      'Build an equality comparator from XNOR gates and an AND gate',
      'Explain why a magnitude comparator decides from the most significant bit down, and write its A > B and A < B equations',
      'Cascade 4-bit comparators to compare wider numbers, or use a subtractor’s flags instead',
      'Convert between binary and Gray code with XOR gates and outline a BCD-to-binary conversion',
      'Design a code converter from its truth table using Karnaugh maps and don’t-cares',
    ],
    references: [
      { book: 'brown', where: 'Chapter 4, sections 4.4 Code Converters and 4.5 Arithmetic Comparison Circuits; Chapter 3, section 3.8 (Example 3.9: a comparator built from a subtractor and its flags)' },
      { book: 'mano', where: 'Chapter 1, section 1-7 Gray Codes; Chapter 3, section 3-1 (Example 3-1, a 4-bit equality comparator) and section 3-7 (Example 3-18, BCD-to-seven-segment decoder)' },
      { book: 'hwang', where: 'Chapter 4, section 4.11 Comparator' },
      { book: 'kleitz', where: 'Chapter 8, Code Converters, Multiplexers, and Demultiplexers (8-1 Comparators, 8-6 Code Converters)' },
      { book: 'maini', where: 'Chapter 7, Arithmetic Circuits (7.9 Magnitude Comparator)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.3.3 Encoders and Code Converters, 12.3.6 Comparators and Magnitude Comparator ICs)' },
    ],
    tags: ['comparator', 'magnitude comparator', 'equality', 'XNOR', 'cascading', 'code converter', 'Gray code', 'BCD', '74HC85'],
    blocks: [
      {
        type: 'text',
        md:
          'A thermostat asks “is the room colder than the setting?”, a counter that should count from 0 to 59 asks “have I reached 59?”, and every `if (a < b)` in a program becomes a question asked by hardware. A circuit that answers such questions about two binary numbers is a [[Magnitude comparator|magnitude comparator]]. It has three outputs, and for any pair of inputs exactly one of them is 1:\n\n' +
          '* $A > B$ (often called GT),\n* $A = B$ (EQ),\n* $A < B$ (LT).\n\n' +
          'The same lesson also covers [[Code converter|code converters]] — combinational circuits that translate a number from one binary code into another. Both are good examples of how a clear idea about numbers turns into a regular, repeating gate structure.',
      },
      {
        type: 'figure',
        svg: inUseSvg(),
        caption: 'The thermostat as a comparator. Both temperatures arrive as 8-bit numbers; the block answers with three outputs, of which exactly one is 1. Here $A < B$ is 1: the room is colder than the setting, so the heat goes on.',
      },
      { type: 'text', md: '## Equal or not? One XNOR per bit' },
      {
        type: 'text',
        md:
          'Two numbers are equal when **every** pair of bits is equal. For a single pair of bits the test is the XNOR gate — an [[XOR gate|XOR]] followed by an inverter. XOR gives 1 when its inputs differ, so XNOR gives 1 when they are the same. Call this signal $x_i$ for bit position $i$. An [[Equality comparator|equality comparator]] then ANDs all the $x_i$ together:',
      },
      {
        type: 'formula',
        tex: R`x_i = \overline{A_i \oplus B_i} \qquad E = x_3\,x_2\,x_1\,x_0`,
        caption: 'Equality of two 4-bit numbers',
        where: [['x_i', R`1 when bit $i$ of A equals bit $i$ of B`], ['E', R`1 when $A = B$`]],
      },
      {
        type: 'figure',
        svg: equalSvg(),
        caption: 'A 4-bit equality comparator at work on 0110 and 0100. Three pairs of bits agree, but the pair at bit 1 does not: its XNOR gives 0, and a single 0 is enough to hold the AND output $E$ at 0.',
      },
      { type: 'text', md: '## Which one is bigger? Decide from the top' },
      {
        type: 'text',
        md:
          'You compare two decimal numbers of the same length by reading from the left: 4**7**15 and 4**6**98 agree in the first digit, differ in the second, and that settles it — the remaining digits cannot change the answer. Binary works the same way, because each bit is worth more than all the bits to its right together ($2^3 = 8$ is more than $4 + 2 + 1 = 7$).\n\n' +
          'So a 4-bit comparator looks at the [[Most significant bit|most significant bit]] first. If $A_3 = 1$ and $B_3 = 0$, A is bigger, whatever the other bits are. If $A_3 = B_3$ ($x_3 = 1$) the decision passes to bit 2, and so on.',
      },
      {
        type: 'figure',
        svg: scanSvg('1101', '1011'),
        caption: 'Comparing 1101 with 1011 from the left. Bit 3 is a tie, so bit 2 decides: A has the 1 there. B has more 1s in the two lowest bits, but they are worth too little to matter.',
      },
      {
        type: 'text',
        md: 'Each bit position therefore needs three small signals: “these bits are equal” ($x_i$, the XNOR from above), “A wins here” and “B wins here”.',
      },
      {
        type: 'figure',
        svg: cellSvg(),
        caption: 'One bit position of a comparator. The XNOR output $x_i$ says “these two bits are equal”; $g_i = A_i\\overline{B_i}$ says “this bit alone would make A bigger” and $l_i = \\overline{A_i}B_i$ says “this bit alone would make B bigger”. For any pair of bits exactly one of the three is 1.',
      },
      {
        type: 'text',
        md: 'The whole comparator is a sum of products of these signals, one product for each bit position that could decide:',
      },
      {
        type: 'formula',
        tex: R`G = A_3\overline{B_3} + x_3 A_2\overline{B_2} + x_3 x_2 A_1\overline{B_1} + x_3 x_2 x_1 A_0\overline{B_0}`,
        caption: 'A > B: “A wins at bit 3, or bit 3 ties and A wins at bit 2, or …”',
        where: [['G', R`1 when $A > B$`], ['x_i', R`equality of bit $i$ (XNOR)`], [R`A_i\overline{B_i}`, R`A has a 1 and B a 0 at bit $i$`]],
      },
      {
        type: 'formula',
        tex: R`L = \overline{A_3}B_3 + x_3\overline{A_2}B_2 + x_3 x_2\overline{A_1}B_1 + x_3 x_2 x_1\overline{A_0}B_0`,
        caption: 'A < B: the same pattern with the roles of A and B swapped',
        where: [['L', R`1 when $A < B$`]],
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Saving gates',
        md: 'Because exactly one of G, E and L is 1, the third output can be made from the other two: $L = \\overline{G + E}$. Chips usually build all three directly so that every output has the same short delay.',
      },
      {
        type: 'sim',
        id: 'magnitude-comparator',
        params: { view: 'four', A: 11, B: 9 },
        caption: 'A 4-bit magnitude comparator. Each column compares one bit pair with an XNOR gate; the product terms on the right are tried from the top (bit 3) down, and the scan stops at the first column where the bits differ. Try A = B, then change only bit 0, then only bit 3.',
      },
      {
        type: 'example',
        title: 'Comparing 1010 with 1100',
        problem: 'A 4-bit comparator receives $A = 1010_2$ (10) and $B = 1100_2$ (12). Work out the $x_i$ signals and the three outputs.',
        steps: [
          'Bit by bit: $x_3 = \\overline{1 \\oplus 1} = 1$, $x_2 = \\overline{0 \\oplus 1} = 0$, $x_1 = \\overline{1 \\oplus 0} = 0$, $x_0 = \\overline{0 \\oplus 0} = 1$.',
          '$E = x_3x_2x_1x_0 = 0$ — the numbers differ.',
          'G: bit 3 gives $A_3\\overline{B_3} = 1 \\cdot 0 = 0$. Bit 2 gives $x_3A_2\\overline{B_2} = 1 \\cdot 0 \\cdot 0 = 0$. All later terms contain $x_2 = 0$, so $G = 0$.',
          'L: the second term is $x_3\\overline{A_2}B_2 = 1 \\cdot 1 \\cdot 1 = 1$, so $L = 1$.',
          'Bit 2 is the first position (from the top) where the numbers differ, and there B has the 1.',
        ],
        answer: '$E = 0$, $G = 0$, $L = 1$: A < B (10 < 12), decided at bit 2.',
        solved: {
          svg: scanSvg('1010', '1100', { x: true }),
          caption: 'The four $x_i$ signals and the verdict. Bit 3 ties ($x_3 = 1$); at bit 2 the bits differ and B has the 1, so $L = 1$. Bits 1 and 0 are never asked.',
        },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 4-bit comparator compares $A = 0111_2$ with $B = 1000_2$. Which bit position decides the result?',
          choices: ['Bit 3 (the MSB)', 'Bit 2', 'Bit 0 (the LSB)', 'All bits are needed equally'],
          answer: 0,
          explain: 'The bits already differ at bit 3, where B has the 1. That alone gives A < B (7 < 8); the three 1s of A in lower positions are worth only 7 together.',
        },
      },
      { type: 'text', md: '## Wider numbers: cascading' },
      {
        type: 'text',
        md:
          'Comparator chips such as the classic 74HC85 compare 4 bits and have three extra **cascade inputs** ($A>B_{in}$, $A=B_{in}$, $A<B_{in}$). They mean “here is what the *less* significant bits decided”. The chip uses them only when its own four bits are all equal — exactly like the next column in the scan above.\n\n' +
          'To compare two 8-bit numbers, the comparator for bits 3…0 feeds its outputs into the cascade inputs of the comparator for bits 7…4. The lowest comparator gets $A=B_{in} = 1$ and the other two inputs 0, meaning “no lower bits — treat them as equal”. Comparing $n$ bits takes $\\lceil n/4 \\rceil$ chips in a chain.',
      },
      {
        type: 'sim',
        id: 'magnitude-comparator',
        params: { view: 'eight' },
        caption: 'Two 4-bit comparators compare 8-bit numbers. The high nibble decides on its own whenever its bits differ; only when the high nibbles are equal does the answer come from the low comparator through the cascade inputs.',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: chains are slow, trees are fast',
        md: 'In a chain the decision may have to ripple through every comparator, so the delay grows with the number of chips, like the carry in a [[Ripple-carry adder|ripple-carry adder]]. A faster arrangement compares all nibbles **at the same time** and then feeds the per-nibble results (“greater”, “equal”, “less”) into one more comparator-like stage that again decides from the top. With $k$ levels of such a tree you can compare $4^k$ bits in only $k$ comparator delays — the same idea as carry lookahead.',
      },
      { type: 'text', md: '## The subtractor shortcut' },
      {
        type: 'text',
        md:
          'If a circuit already contains an adder-subtractor ([adders lesson](#lesson-adders)), it can compare numbers for free: compute $A - B$ and look at the flags.\n\n' +
          '* **Zero flag** Z = 1 when every result bit is 0, i.e. $A = B$.\n' +
          '* For **unsigned** numbers: the subtraction $A + \\overline{B} + 1$ produces a carry-out $C = 1$ when $A \\ge B$ and $C = 0$ (a *borrow*) when $A < B$.\n' +
          '* For **signed** ([[Two’s complement|two’s complement]]) numbers the sign bit alone is not enough because the subtraction can [[Overflow|overflow]]: $A < B$ exactly when $N \\oplus V = 1$, where N is the sign bit of the result and V the overflow flag.\n\n' +
          'This is how a processor implements `if (a < b)`: one subtraction, then a branch that tests the flags.',
      },
      {
        type: 'figure',
        svg: flagsSvg(),
        caption: 'The subtractor as a comparator. The adder computes $A + \\overline{B} + 1 = A - B$; nobody needs the difference itself, only the four flags it leaves behind. The table below says which flags to test.',
      },
      {
        type: 'table',
        caption: 'Reading a comparison from the flags of A − B',
        head: ['Relation', 'Unsigned numbers', 'Signed numbers'],
        rows: [
          ['$A = B$', '$Z = 1$', '$Z = 1$'],
          ['$A < B$', '$C = 0$ (borrow)', '$N \\oplus V = 1$'],
          ['$A \\ge B$', '$C = 1$', '$N \\oplus V = 0$'],
          ['$A > B$', '$C = 1$ and $Z = 0$', '$N \\oplus V = 0$ and $Z = 0$'],
        ],
      },
      {
        type: 'example',
        title: 'One subtraction, read twice',
        problem: 'A 4-bit adder-subtractor computes $A - B$ for $A = 0101$ and $B = 1101$. What do the flags say when the numbers are unsigned, and what when they are signed (two’s complement)?',
        steps: [
          'Subtract by adding the complement: $A + \\overline{B} + 1 = 0101 + 0010 + 1 = 1000$. There is no carry out of bit 3 (5 + 2 + 1 = 8 still fits in four bits).',
          'Flags: $Z = 0$ (the result is not zero), $C = 0$, $N = 1$ (the top bit of the result).',
          'Overflow: read as signed numbers this was $(+5) - (-3) = (+5) + (+3)$. Two positive numbers gave a result with the sign bit set, so $V = 1$.',
          'Unsigned reading: $C = 0$ is a borrow, so $A < B$ — and indeed 5 < 13.',
          'Signed reading: $N \\oplus V = 1 \\oplus 1 = 0$ and $Z = 0$, so $A > B$ — and indeed +5 > −3.',
        ],
        answer: 'The same bits give $A < B$ as unsigned numbers (5 < 13) and $A > B$ as signed numbers (+5 > −3). The subtraction is the same; only the flags that are tested differ.',
        solved: {
          svg: subSolvedSvg(),
          caption: 'The addition in columns and its flags. The same four flag bits are read in two ways: the carry flag alone for unsigned numbers, N, V and Z for signed ones.',
        },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'How many 4-bit comparator chips are needed, in a cascade, to compare two 20-bit unsigned numbers?',
          answer: 5,
          tolerance: 0,
          calc: '20/4',
          explain: '$\\lceil 20 / 4 \\rceil = 5$ chips: one per nibble, each passing its decision up to the next more significant one.',
        },
      },
      { type: 'text', md: '## Code converters' },
      {
        type: 'text',
        md:
          'The same number can be written in several binary codes, each good for something: plain binary for arithmetic, [[Gray code]] for position encoders and counters that must change only one bit at a time, BCD for decimal displays, seven-segment patterns for driving the display itself. The [digital codes lesson](#lesson-digital-codes) explains the codes; here we build the circuits that translate between them.\n\n' +
          '**Binary → Gray.** Each Gray bit says whether two neighboring binary bits differ — an XOR. The top bit is copied.\n\n' +
          '**Gray → binary.** Going back, each binary bit is the XOR of the Gray bit with the binary bit *above* it, which must be worked out first. The XORs form a chain.',
      },
      {
        type: 'formula',
        tex: R`G_{n-1} = B_{n-1}, \quad G_i = B_{i+1} \oplus B_i \qquad\qquad B_{n-1} = G_{n-1}, \quad B_i = B_{i+1} \oplus G_i`,
        caption: 'Binary ↔ Gray for an n-bit number (i runs from n − 2 down to 0)',
        where: [['B_i', 'bit i of the binary number'], ['G_i', 'bit i of the Gray-code word']],
      },
      {
        type: 'figure',
        svg: graySvg(),
        caption: 'The two directions look alike but behave differently. Binary → Gray needs one XOR per bit, all working in parallel. Gray → binary is a chain: each output feeds the next gate, so the lowest bit waits for $n-1$ gate delays.',
      },
      {
        type: 'example',
        title: 'Both directions with 4 bits',
        problem: 'Convert the binary number $1101_2$ to Gray code, then convert the result back.',
        steps: [
          'To Gray: $G_3 = B_3 = 1$; $G_2 = 1 \\oplus 1 = 0$; $G_1 = 1 \\oplus 0 = 1$; $G_0 = 0 \\oplus 1 = 1$ → $1011$.',
          'Back: $B_3 = G_3 = 1$; $B_2 = B_3 \\oplus G_2 = 1 \\oplus 0 = 1$; $B_1 = B_2 \\oplus G_1 = 1 \\oplus 1 = 0$; $B_0 = B_1 \\oplus G_0 = 0 \\oplus 1 = 1$ → $1101$ ✓.',
        ],
        answer: '$1101_2$ (13) is $1011$ in Gray code.',
        solved: {
          svg: graySolvedSvg(),
          caption: 'To Gray code, every XOR looks at two bits of the given number, so all of them can work at once. On the way back each XOR needs the binary bit to its left, which has to be found first (orange).',
        },
      },
      {
        type: 'text',
        md:
          '**BCD → binary.** A two-digit BCD number holds a tens digit $T$ and a units digit $U$, four bits each. Its value is $10T + U$, and since $10T = 8T + 2T$, the converter only needs shifted copies of T and two additions: $T$ shifted left by three places, plus $T$ shifted left by one, plus $U$. For BCD $0100\\;0111$ (47): $32 + 8 + 7 = 47 = 101111_2$. Wider BCD numbers repeat the idea with more adders. (The well-known shift-and-add-3 method, “double dabble”, goes the **other** way, from binary to BCD. Run backward — shift right, then subtract 3 from every digit that is 8 or more — it also turns BCD into binary, one bit per clock, in a sequential circuit.)\n\n' +
          '**BCD → seven segments** is the decoder you met in the [decoders lesson](#lesson-decoders-encoders): one output per segment, each a function of the four BCD bits.',
      },
      {
        type: 'figure',
        svg: bcdSvg(),
        caption: 'BCD 47 to binary. The four bits of the tens digit appear twice, moved three places and one place to the left, and the units digit is added as it is. The shifts cost nothing; the converter is just the adders.',
      },
      { type: 'text', md: '## Designing a converter from its truth table' },
      {
        type: 'steps',
        title: 'Recipe for any code converter',
        items: [
          { title: 'Write the truth table', md: 'One row for every legal input code, one column for every output bit. Input codes that can never occur (for BCD: 1010 to 1111) get **don’t-cares** (×) in every output.' },
          { title: 'One Karnaugh map per output', md: 'Each output bit is its own Boolean function of the inputs. Fill its [[Karnaugh map|K-map]] with 1s, 0s and ×s.' },
          { title: 'Group, using the don’t-cares', md: 'Treat a × as 1 when it makes a group bigger, as 0 otherwise. Bigger groups mean fewer literals.' },
          { title: 'Read off and draw', md: 'Write each output as a minimal sum of products. Look for XOR patterns (checkerboards in the map) and for shared terms between outputs.' },
        ],
      },
      {
        type: 'example',
        title: 'A BCD nine’s-complement converter',
        problem: 'Design a circuit whose input is a BCD digit $N = ABCD$ (A is the MSB) and whose output $WXYZ$ is the BCD digit $9 - N$. (Nine’s complements are used for decimal subtraction.)',
        steps: [
          'Truth table for the ten legal inputs: 0→1001, 1→1000, 2→0111, 3→0110, 4→0101, 5→0100, 6→0011, 7→0010, 8→0001, 9→0000. Inputs 10…15 are don’t-cares.',
          '**Z:** the output is odd exactly when N is even, so $Z = \\overline{D}$.',
          '**Y:** the column Y is 1 for N = 2, 3, 6, 7 — exactly the inputs with $C = 1$ (8 and 9 have C = 0). So $Y = C$.',
          '**X:** 1 for N = 2, 3, 4, 5. In the K-map these are the cells $\\overline{B}C$ (2, 3) and $B\\overline{C}$ (4, 5); the don’t-cares 10, 11 and 12, 13 let both groups grow to four cells without A. So $X = \\overline{B}C + B\\overline{C} = B \\oplus C$.',
          '**W:** 1 only for N = 0 and 1. The neighbors 8 and 9 are real 0s, so the group cannot drop A: $W = \\overline{A}\\,\\overline{B}\\,\\overline{C}$.',
          'Check one row: N = 6 = 0110 → $W = 0$, $X = 1 \\oplus 1 = 0$, $Y = 1$, $Z = 1$ → 0011 = 3 = 9 − 6 ✓.',
        ],
        answer: '$W = \\overline{A}\\,\\overline{B}\\,\\overline{C}$, $X = B \\oplus C$, $Y = C$, $Z = \\overline{D}$ — one 3-input AND (with inverted inputs), one XOR and one inverter.',
        solved: {
          svg: ninesSvg(),
          caption: 'The two outputs that need a map. In the map of X the don’t-cares (X) widen both groups to four cells, which removes A; in the map of W they are no help, because cells 8 and 9 hold real 0s. On the right, the whole converter.',
        },
      },
      {
        type: 'keypoints',
        items: [
          R`Equality: one XNOR per bit, $x_i = \overline{A_i \oplus B_i}$, then $E = $ AND of all $x_i$.`,
          'A magnitude comparator decides at the most significant bit where A and B differ: whoever has the 1 there is bigger.',
          R`$G = A_3\overline{B_3} + x_3A_2\overline{B_2} + \dots$ and $L$ the same with A and B swapped; exactly one of G, E, L is 1.`,
          R`4-bit comparators cascade through their $>, =, <$ inputs (lowest stage: “=” tied to 1); $n$ bits need $\lceil n/4 \rceil$ of them.`,
          'A subtractor compares too: Z = 1 means equal; unsigned A < B shows as a borrow (C = 0); signed A < B as N ⊕ V = 1.',
          R`Binary → Gray: $G_i = B_{i+1} \oplus B_i$ (parallel). Gray → binary: $B_i = B_{i+1} \oplus G_i$ (a chain).`,
          'Any code converter can be designed from its truth table with one K-map per output; unused input codes are don’t-cares.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What does a 2-input XNOR gate output when its inputs are 1 and 0?',
        choices: ['0', '1', 'It depends on which input is 1', 'The previous value'],
        answer: 0,
        explain: 'XNOR is 1 only when its inputs are **equal**. 1 and 0 differ, so the output is 0 — which is why XNOR is the one-bit equality test.',
      },
      {
        type: 'numeric',
        q: 'An equality comparator for two 12-bit numbers is built from 2-input XNOR gates and one wide AND gate. How many XNOR gates does it need?',
        answer: 12,
        tolerance: 0,
        explain: 'One XNOR per bit pair: **12** XNOR gates, whose outputs all go into a 12-input AND.',
      },
      {
        type: 'mcq',
        q: 'A comparator receives $A = 1001_2$ and $B = 0111_2$. Which outputs are 1?',
        choices: ['Only A > B', 'Only A < B', 'Only A = B', 'A > B and A < B'],
        answer: 0,
        explain: 'At bit 3, A has a 1 and B a 0, so A > B immediately (9 > 7). Exactly one output is ever 1.',
      },
      {
        type: 'tf',
        q: 'In a cascade of 4-bit comparators, the comparator handling the most significant bits uses its cascade inputs only when its own four bit pairs are all equal.',
        answer: true,
        explain: 'If any of its own bit pairs differ, the highest differing bit decides and the lower bits are irrelevant. Only a tie passes the decision down to the cascade inputs.',
      },
      {
        type: 'multi',
        q: 'An unsigned subtraction $A - B$ is done with a 4-bit adder ($A + \\overline{B} + 1$). Which statements are correct? Select all that apply.',
        choices: [
          'If all result bits are 0, then A = B',
          'If the carry-out is 0, then A < B',
          'If the carry-out is 1 and the result is not zero, then A > B',
          'The sign bit of the result alone tells whether A < B for unsigned numbers',
        ],
        answer: [0, 1, 2],
        explain: 'Zero result means equal; for unsigned numbers the carry-out is 0 exactly when a borrow was needed (A < B). The top result bit is only meaningful as a sign for signed numbers, and even then overflow must be considered.',
      },
      {
        type: 'text',
        q: 'Convert the binary number $1011_2$ to 4-bit Gray code.',
        answer: ['1110', '1 1 1 0', '11 10'],
        explain: '$G_3 = 1$, $G_2 = 1 \\oplus 0 = 1$, $G_1 = 0 \\oplus 1 = 1$, $G_0 = 1 \\oplus 1 = 0$ → **1110**.',
      },
      {
        type: 'order',
        q: 'Put the steps for designing a code converter in order.',
        items: [
          'Write the truth table, with don’t-cares for input codes that never occur',
          'Draw one Karnaugh map for each output bit',
          'Group the 1s, using don’t-cares where they make groups bigger',
          'Write the minimal expressions and draw the circuit',
        ],
        explain: 'The truth table defines the converter; each output is then minimized separately in its own K-map before the circuit is drawn.',
      },
      {
        type: 'match',
        q: 'Match each circuit with its typical structure.',
        pairs: [
          ['Equality comparator', 'XNOR per bit, then one AND'],
          ['Binary → Gray converter', 'one XOR per bit pair, all in parallel'],
          ['Gray → binary converter', 'a chain of XOR gates'],
          ['BCD → seven-segment', 'seven outputs, each a function of four inputs'],
        ],
        explain: 'Equality ANDs the per-bit XNOR results; binary → Gray needs only neighboring bits; Gray → binary needs the binary bit above, hence a chain; the seven-segment decoder has one function per segment.',
      },
      {
        type: 'numeric',
        q: 'Two 4-bit comparators are cascaded to compare 8-bit numbers. The low comparator’s cascade inputs are tied off. What constant goes into its $A=B_{in}$ input (0 or 1)?',
        answer: 1,
        tolerance: 0,
        explain: 'There are no lower bits, so the lowest stage must be told “everything below me is **equal**”: $A=B_{in} = 1$, the other two cascade inputs 0.',
      },
      { type: 'gen', exercise: 'comparator-output' },
      {
        type: 'numeric',
        q: 'A Gray-to-binary converter for 8-bit words is a chain of 2-input XOR gates, each with a delay of 2 ns. In the worst case, how long after the Gray word changes is the lowest binary bit $B_0$ valid?',
        answer: 14,
        unit: 'ns',
        tolerance: 0.01,
        calc: '(8-1)*2e-9',
        explain: '$B_7$ is a copy of $G_7$ and needs no gate. Every lower bit adds one XOR to the chain, so $B_0$ waits for $8 - 1 = 7$ gates: $7 \\times 2\\text{ ns} = $ **14 ns**. In the other direction, binary → Gray, every bit is ready after one gate delay (2 ns).',
      },
    ],
  });
})();
