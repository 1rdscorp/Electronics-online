/* Network analysis (DC) — lesson: Superposition and Millman’s theorem */
(function () {
  'use strict';
  const EL = window.EL;

  const N = EL.netSvg;

  /* A source that has been set to zero: a thick wire for a voltage source, a gap for a current source. */
  function shortAt(b, x, yT, yB, side) {
    b.line(x, yT, x, yB, { c: b.C.warn, w: 3.4 });
    b.lab2(x + side * 12, (yT + yB) / 2, 'short', '0 V', { a: side > 0 ? 'l' : 'r', c: b.C.warn, vc: b.C.warn });
  }
  function openAt(b, x, yT, yB, side) {
    const ym = (yT + yB) / 2;
    b.line(x, yT, x, ym - 17);
    b.line(x, ym + 17, x, yB);
    b.term(x, ym - 17, { c: b.C.warn });
    b.term(x, ym + 17, { c: b.C.warn });
    b.lab2(x + side * 14, ym, 'open', '0 A', { a: side > 0 ? 'l' : 'r', c: b.C.warn, vc: b.C.warn });
  }

  /* The first example: V1 with R1 on the left, V2 with R3 on the right, R2 from node A to ground.
     q: {dx, h, lab, len, v1: false, v2: false (that source is replaced by a short)} -> geometry */
  function two(b, xL, yT, q) {
    const xA = xL + q.dx;
    const xR = xA + q.dx;
    const yB = yT + q.h;
    b.wire([[xL, yB], [xR, yB]]);
    if (q.v1 === false) shortAt(b, xL, yT, yB, -1);
    else b.cell(xL, yT, yB, 'V_1', '18 V');
    if (q.v2 === false) shortAt(b, xR, yT, yB, 1);
    else b.cell(xR, yT, yB, 'V_2', '9 V', { lab: 'right' });
    b.rl(xL, yT, xA, yT, 'R_1', '2 kΩ', { lab: q.lab, len: q.len || 46 });
    b.rl(xA, yT, xR, yT, 'R_3', '1 kΩ', { lab: q.lab, len: q.len || 46 });
    b.rl(xA, yT, xA, yB, 'R_2', '1 kΩ', { len: q.len || 46 });
    b.dot(xA, yT);
    b.dot(xA, yB);
    b.gnd(xA, yB);
    return { xL, xA, xR, yT, yB, ym: (yT + yB) / 2 };
  }

  /* The second example: a 10 V source with R1, R2 from node A to ground, and a 2 mA source pushing current into A.
     q: {dx, dx2, h, v: false (shorted), i: false (opened)} */
  function mix(b, xL, yT, q) {
    const xA = xL + q.dx;
    const xR = xA + q.dx2;
    const yB = yT + q.h;
    b.wire([[xL, yB], [xR, yB]]);
    b.line(xA, yT, xR, yT);
    if (q.v === false) shortAt(b, xL, yT, yB, -1);
    else b.cell(xL, yT, yB, 'V_S', '10 V');
    if (q.i === false) openAt(b, xR, yT, yB, 1);
    else b.isv(xR, yT, yB, 'I_S', '2 mA', { lab: 'right' });
    b.rl(xL, yT, xA, yT, 'R_1', '1 kΩ', { lab: q.lab, len: q.len || 46 });
    b.rl(xA, yT, xA, yB, 'R_2', '4 kΩ', { len: q.len || 46 });
    b.dot(xA, yT);
    b.dot(xA, yB);
    b.gnd(xA, yB);
    return { xL, xA, xR, yT, yB, ym: (yT + yB) / 2 };
  }

  /* How each kind of source is set to zero. */
  function zeroSvg() {
    const b = N.fig(740, 262, 'Setting a source to zero: an ideal voltage source becomes a short circuit, an ideal current source becomes an open circuit, and a real source leaves its internal resistance in the circuit');
    const C = b.C;
    const yT = 96;
    const yB = 196;
    const ym = (yT + yB) / 2;
    const frame = (px, title, sub, was, now) => {
      b.panel(px, 10, 233, 242, title);
      b.text(px + 14, 54, sub, { a: 'l', sz: 12.5, c: C.muted });
      b.arrow(px + 92, ym, px + 142, ym, { c: C.accent, head: 9, w: 2.2 });
      [px + 58, px + 176].forEach((x) => {
        b.term(x, yT);
        b.term(x, yB);
      });
      b.text(px + 58, 232, was, { b: 1, sz: 13 });
      b.text(px + 176, 232, now, { b: 1, sz: 13, c: C.warn });
    };
    frame(10, 'Ideal voltage source', 'holds 0 V, still passes current', 'V', 'a short');
    b.cell(68, yT + 4.5, yB - 4.5, '', '', { lab: 'none' });
    b.line(186, yT + 4.5, 186, yB - 4.5, { c: C.warn, w: 3.4 });
    frame(253, 'Ideal current source', 'passes 0 A: no path at all', 'I', 'an open');
    b.isv(311, yT + 4.5, yB - 4.5, '', '', { lab: 'none' });
    b.line(429, yT + 4.5, 429, ym - 16, { c: C.warn, w: 2.2 });
    b.line(429, ym + 16, 429, yB - 4.5, { c: C.warn, w: 2.2 });
    b.cross(429, ym, { c: C.warn, r: 6 });
    frame(496, 'Real source', 'only its ideal part goes to zero', 'V and r', 'r stays');
    b.line(554, yT + 4.5, 554, yT + 8);
    b.bat(554, yT + 8, 554, yT + 46, { plusSide: 1 });
    b.rl(554, yT + 46, 554, yB - 4.5, 'r', '', { len: 40, lab: 'left' });
    b.line(672, yT + 4.5, 672, yT + 46, { c: C.warn, w: 3.4 });
    b.rl(672, yT + 46, 672, yB - 4.5, 'r', '', { len: 40 });
    return b.svg();
  }

  /* The first example as given, with its reference arrows. */
  function givenSvg() {
    const b = N.fig(600, 262, 'The two-source example: V1 of 18 volts feeds node A through R1 of 2 kilohms, V2 of 9 volts feeds node A through R3 of 1 kilohm, and R2 of 1 kilohm connects node A to ground. Reference arrows: I1 and I3 toward node A, I2 down through R2.');
    const C = b.C;
    const g = two(b, 110, 84, { dx: 190, h: 120 });
    b.text(g.xA, g.yT - 14, 'A', { b: 1, sz: 15, c: C.field });
    b.cur(g.xA - 34, g.yT, 'r', 'I_1');
    b.cur(g.xA + 34, g.yT, 'l', 'I_3');
    b.cur(g.xA, g.yT + 20, 'd', 'I_2', { at: 'left' });
    return b.svg();
  }

  /* The first example solved: each source alone, then the sums. */
  function solvedSvg() {
    const b = N.fig(760, 512, 'Superposition on the two-source circuit. With V1 alone: 7.2 milliamps through R1, 3.6 milliamps down R2 and 3.6 milliamps through R3 toward the shorted V2. With V2 alone: 5.4 milliamps through R3, 3.6 milliamps down R2 and 1.8 milliamps through R1 toward the shorted V1. Added with their signs: I1 5.4, I2 7.2 and I3 1.8 milliamps, node A at 7.2 volts.');
    const C = b.C;
    const part = (px, title, sub, q, tag, c1, c3, c2) => {
      b.panel(px, 10, 365, 240, title);
      b.text(px + 14, 54, sub, { a: 'l', sz: 12.5, c: C.muted });
      const g = two(b, px + 66, 118, Object.assign({ dx: 120, h: 104, lab: 'line', len: 40 }, q));
      b.tag(g.xA, g.yT - 40, tag);
      b.cur(g.xA - 22, g.yT, c1[0], c1[1], { at: 'below', dx: -32 });
      b.cur(g.xA + 22, g.yT, c3[0], c3[1], { at: 'below', dx: 46 });
      b.cur(g.xA, g.yB - 18, 'd', c2);
    };
    part(10, 'V_1 alone, V_2 shorted', '18 V into 2 kΩ + 1 kΩ ∥ 1 kΩ = 2.5 kΩ', { v2: false }, 'V_A′ = 3.6 V', ['r', 'I_1′ = 7.2 mA'], ['r', 'I_3′ = −3.6 mA'], 'I_2′ = 3.6 mA');
    part(385, 'V_2 alone, V_1 shorted', '9 V into 1 kΩ + 2 kΩ ∥ 1 kΩ = 1.667 kΩ', { v1: false }, 'V_A″ = 3.6 V', ['l', 'I_1″ = −1.8 mA'], ['l', 'I_3″ = 5.4 mA'], 'I_2″ = 3.6 mA');
    b.panel(10, 260, 740, 242, 'Both sources: add the two results, signs included');
    const g = two(b, 76, 362, { dx: 124, h: 104, lab: 'line', len: 40 });
    b.tag(g.xA, g.yT - 40, 'V_A = 7.2 V', { c: C.good });
    b.cur(g.xA - 22, g.yT, 'r', 'I_1 = 5.4 mA', { at: 'below', dx: -34, c: C.good });
    b.cur(g.xA + 22, g.yT, 'l', 'I_3 = 1.8 mA', { at: 'below', dx: 44, c: C.good });
    b.cur(g.xA, g.yB - 18, 'd', 'I_2 = 7.2 mA', { c: C.good });
    const cols = [452, 528, 616, 704];
    ['V_1 alone', 'V_2 alone', 'both'].forEach((t, k) => b.text(cols[k + 1], 316, t, { b: 1, sz: 13 }));
    b.line(436, 326, 740, 326, { c: C.line, w: 1.2 });
    [['I_1', '7.2 mA', '−1.8 mA', '5.4 mA'], ['I_2', '3.6 mA', '3.6 mA', '7.2 mA'], ['I_3', '−3.6 mA', '5.4 mA', '1.8 mA'], ['V_A', '3.6 V', '3.6 V', '7.2 V']].forEach((r, n) => {
      const y = 350 + 28 * n;
      b.text(cols[0], y, r[0], { b: 1, sz: 14 });
      b.text(cols[1], y, r[1], { sz: 13, c: C.analog });
      b.text((cols[1] + cols[2]) / 2, y, '+', { sz: 13, c: C.muted });
      b.text(cols[2], y, r[2], { sz: 13, c: C.analog });
      b.text((cols[2] + cols[3]) / 2, y, '=', { sz: 13, c: C.muted });
      b.text(cols[3], y, r[3], { b: 1, sz: 13, c: C.good });
    });
    b.note(436, 464, ['A minus sign: that source alone drives the', 'current against its reference arrow.'], { c: C.muted });
    return b.svg();
  }

  /* The second example: as given, or one source at a time with the sums. */
  function mixSvg(solved) {
    if (!solved) {
      const b = N.fig(560, 250, 'A 10 volt source feeds node A through R1 of 1 kilohm; R2 of 4 kilohms connects node A to ground; a 2 milliamp current source pushes current from ground into node A');
      const g = mix(b, 110, 80, { dx: 170, dx2: 140, h: 120 });
      b.text(g.xA, g.yT - 14, 'A', { b: 1, sz: 15, c: b.C.field });
      b.cur(g.xA - 34, g.yT, 'r', 'I_{R1}');
      return b.svg();
    }
    const b = N.fig(760, 326, 'The 10 volt source alone, with the current source opened, puts 8 volts on node A and 2 milliamps through R1. The 2 milliamp source alone, with the voltage source shorted, puts 1.6 volts on node A and drives 1.6 milliamps back through R1. Together: 9.6 volts and 0.4 milliamps.');
    const C = b.C;
    const part = (px, title, sub, q, tag, c1, c2) => {
      b.panel(px, 10, 365, 240, title);
      b.text(px + 14, 54, sub, { a: 'l', sz: 12.5, c: C.muted });
      const g = mix(b, px + 72, 118, Object.assign({ dx: 124, dx2: 96, h: 104, lab: 'line', len: 40 }, q));
      b.tag(g.xA, g.yT - 40, tag);
      b.cur(g.xA - 22, g.yT, c1[0], c1[1], { at: 'below', dx: -34 });
      b.cur(g.xA, g.yB - 18, 'd', c2);
      return g;
    };
    part(10, '10 V alone, current source opened', 'a plain divider: 10 V × 4 / (1 + 4)', { i: false }, 'V_A′ = 8 V', ['r', 'I_{R1}′ = 2 mA'], '2 mA');
    const g = part(385, '2 mA alone, voltage source shorted', '2 mA into 1 kΩ ∥ 4 kΩ = 800 Ω', { v: false }, 'V_A″ = 1.6 V', ['l', 'I_{R1}″ = −1.6 mA'], '0.4 mA');
    b.cur(g.xA + 52, g.yT, 'l', '2 mA', { at: 'below' });
    b.panel(10, 260, 740, 56);
    b.text(28, 293, 'Add:', { a: 'l', b: 1, sz: 13.5 });
    b.text(230, 293, 'V_A = 8 V + 1.6 V = 9.6 V', { b: 1, sz: 13.5, c: C.good });
    b.text(560, 293, 'I_{R1} = 2 mA + (−1.6 mA) = 0.4 mA', { b: 1, sz: 13.5, c: C.good });
    return b.svg();
  }

  /* Power in R2 as the area of a square whose side is the current: the two partial squares do not fill the whole one. */
  function powerSvg() {
    const i1 = 3.6;
    const i2 = 3.6; // mA through R2 from each source; R2 = 1 kΩ, so mA² × kΩ = mW
    const b = N.fig(740, 330, 'A square with a side of 7.2 milliamps, the total current in R2, divided into four equal parts. Two parts are the powers of each source alone, 12.96 milliwatts each; the other two are cross terms that adding the powers leaves out. The whole square is 51.8 milliwatts.');
    const C = b.C;
    const k = 33; // px per mA
    const x0 = 80;
    const y0 = 268;
    const cell = (xa, ya, w, h, c, op, lines) => {
      b.box(x0 + xa * k, y0 - (ya + h) * k, w * k, h * k, { r: 0, c, fill: c, op, w: 1.8 });
      b.note(x0 + (xa + w / 2) * k, y0 - (ya + h / 2) * k - (lines.length - 1) * 8.5 + 4, lines, { a: 'm', c, b: 1, sz: 12.5 });
    };
    const p = (a, c) => (a * c).toFixed(2) + ' mW';
    cell(0, 0, i1, i1, C.analog, 0.22, ['V_1 alone', p(i1, i1)]);
    cell(i1, i1, i2, i2, C.accent, 0.22, ['V_2 alone', p(i2, i2)]);
    cell(i1, 0, i2, i1, C.muted, 0.08, ['cross term', p(i1, i2)]);
    cell(0, i1, i1, i2, C.muted, 0.08, ['cross term', p(i1, i2)]);
    b.box(x0, y0 - (i1 + i2) * k, (i1 + i2) * k, (i1 + i2) * k, { r: 0, c: C.ink, w: 2.2 });
    b.text(x0 + (i1 * k) / 2, y0 + 20, i1 + ' mA from V_1', { sz: 12.5, c: C.analog, b: 1 });
    b.text(x0 + (i1 + i2 / 2) * k, y0 + 20, i2 + ' mA from V_2', { sz: 12.5, c: C.accent, b: 1 });
    b.text(x0 + ((i1 + i2) * k) / 2, y0 + 42, 'current in R_2: ' + (i1 + i2).toFixed(1) + ' mA', { sz: 12.5, b: 1 });
    b.text(x0 - 12, y0 - ((i1 + i2) * k) / 2 + 4, (i1 + i2).toFixed(1) + ' mA', { a: 'r', sz: 12.5, b: 1 });
    const x1 = 364;
    b.text(x1, 62, 'Power in R_2 = I² × 1 kΩ: the area of the square', { a: 'l', b: 1, sz: 13.5 });
    b.note(x1, 98, ['Adding the two powers counts only the', 'two colored squares:'], { c: C.ink, sz: 13, lh: 18 });
    b.text(x1, 144, p(i1, i1) + ' + ' + p(i2, i2) + ' = ' + (i1 * i1 + i2 * i2).toFixed(1) + ' mW', { a: 'l', b: 1, sz: 13.5, c: C.bad });
    b.note(x1, 184, ['The real current fills the whole square,', 'cross terms included:'], { c: C.ink, sz: 13, lh: 18 });
    b.text(x1, 230, '(' + (i1 + i2).toFixed(1) + ' mA)² × 1 kΩ = ' + ((i1 + i2) * (i1 + i2)).toFixed(1) + ' mW', { a: 'l', b: 1, sz: 13.5, c: C.good });
    b.text(x1, 272, '(a + b)² = a² + b² + 2ab', { a: 'l', sz: 13, c: C.muted });
    return b.svg();
  }

  /* Millman's theorem as three Norton sources added up, in symbols. */
  function nortonSvg() {
    const b = N.fig(760, 282, 'Millman’s theorem in three stages: parallel branches with sources; each branch turned into a Norton source, a current V over R in parallel with R; then the currents added into one source and the resistors combined into one, which gives the node voltage');
    const C = b.C;
    const yT = 84;
    const yB = 196;
    const rails = (xa, xb) => {
      b.line(xa, yT, xb, yT);
      b.line(xa, yB, xb, yB);
    };
    const under = (x, s, c) => b.text(x, yB + 22, s, { b: 1, sz: 12.5, c });
    b.panel(10, 10, 230, 262, 'Parallel branches');
    rails(54, 194);
    [54, 124, 194].forEach((x, k) => {
      if (k < 2) {
        b.rl(x, yT, x, yT + 56, 'R_' + (k + 1), '', { len: 40 });
        b.cell(x, yT + 56, yB, 'V_' + (k + 1), '', { lab: 'right' });
      } else b.rl(x, yT, x, yB, 'R_3', '', { len: 44 });
    });
    b.dot(124, yT);
    b.dot(124, yB);
    b.text(124, yT - 12, 'V_M', { b: 1, sz: 14.5, c: C.field });
    b.panel(250, 10, 310, 262, 'Each branch as a Norton source');
    const xs = [288, 344, 410, 466, 522];
    rails(xs[0], xs[4]);
    [0, 2].forEach((n, k) => {
      b.isv(xs[n], yT, yB, '', '', { lab: 'none', c: C.accent });
      under(xs[n], 'V_' + (k + 1) + '/R_' + (k + 1), C.accent);
      b.rl(xs[n + 1], yT, xs[n + 1], yB, '', '', { len: 44, lab: 'none' });
      under(xs[n + 1], 'R_' + (k + 1));
    });
    b.rl(xs[4], yT, xs[4], yB, '', '', { len: 44, lab: 'none' });
    under(xs[4], 'R_3');
    [1, 2, 3].forEach((n) => {
      b.dot(xs[n], yT);
      b.dot(xs[n], yB);
    });
    b.text(405, yT - 12, 'V_M', { b: 1, sz: 14.5, c: C.field });
    b.note(264, 248, 'A branch with no source adds no current.', { c: C.muted });
    b.panel(570, 10, 180, 262, 'Added up');
    rails(612, 700);
    b.isv(612, yT, yB, '', '', { lab: 'none', c: C.accent });
    b.rl(700, yT, 700, yB, '', '', { len: 44, lab: 'none' });
    under(612, 'I', C.accent);
    under(700, 'R');
    b.text(656, yT - 12, 'V_M = I × R', { b: 1, sz: 14.5, c: C.field });
    b.note(584, 244, ['I = V_1/R_1 + V_2/R_2', 'R = R_1 ∥ R_2 ∥ R_3'], { c: C.ink });
    return b.svg();
  }

  /* The Millman example: three branches between one node and ground; solved, with the weighted-average picture. */
  function millmanSvg(solved) {
    const b = N.fig(solved ? 760 : 520, 300, solved
      ? 'The three branches solved: the common node sits at 7.5 volts; branch 1 delivers 4.5 milliamps, 0.75 milliamps flow into the 6 volt source of branch 2 and 3.75 milliamps flow in the load. Beside it a beam with weights of 1, 0.5 and 0.5 millisiemens at 12, 6 and 0 volts balances at 7.5 volts.'
      : 'Three parallel branches between one node and ground: 12 volts in series with 1 kilohm, 6 volts in series with 2 kilohms, and a 2 kilohm load');
    const C = b.C;
    const px = solved ? 10 : 30;
    if (solved) b.panel(10, 10, 430, 280, 'The circuit solved');
    const xs = [px + 64, px + 184, px + 304];
    const yT = 92;
    const yB = 244;
    b.wire([[xs[0], yT], [xs[2] + 50, yT]]);
    b.wire([[xs[0], yB], [xs[2], yB]]);
    b.term(xs[2] + 50, yT);
    const V = ['12 V', '6 V'];
    const R = ['1 kΩ', '2 kΩ', '2 kΩ'];
    xs.forEach((x, k) => {
      if (k < 2) {
        b.rl(x, yT, x, yT + 66, 'R_' + (k + 1), R[k], { len: 44 });
        b.line(x, yT + 66, x, yT + 86);
        b.cell(x, yT + 86, yB, V[k], '', { lab: 'right' });
      } else b.rl(x, yT, x, yB, 'R_3', R[k], { len: 46 });
      if (!solved) b.text(x, yT - 14, 'branch ' + (k + 1), { sz: 12.5, c: C.muted });
    });
    b.dot(xs[1], yT);
    b.dot(xs[2], yT);
    b.dot(xs[1], yB);
    b.gnd(xs[1], yB);
    if (!solved) {
      b.text(xs[2] + 62, yT + 5, 'V_M', { a: 'l', b: 1, sz: 14.5, c: C.field });
      return b.svg();
    }
    b.tag(xs[2] + 50, yT - 26, 'V_M = 7.5 V');
    b.cur(xs[0], yT + 76, 'u', '4.5 mA');
    b.cur(xs[1], yT + 76, 'd', '0.75 mA');
    b.cur(xs[2], yB - 24, 'd', '3.75 mA');
    // the weighted average: a beam with one weight per branch, sized by its conductance
    b.panel(450, 10, 300, 280, 'A weighted average');
    const X = (v) => 492 + (v / 12) * 216;
    const yBeam = 178;
    const br = [[12, 1, 'branch 1'], [6, 0.5, 'branch 2'], [0, 0.5, 'branch 3']];
    const vm = br.reduce((a, r) => a + r[0] * r[1], 0) / br.reduce((a, r) => a + r[1], 0);
    b.line(X(0) - 16, yBeam, X(12) + 16, yBeam, { c: C.ink, w: 3 });
    br.forEach(([v, gS, name]) => {
      const r = 16 * Math.sqrt(gS);
      b.raw('<circle cx="' + X(v).toFixed(1) + '" cy="' + (yBeam - r - 2).toFixed(1) + '" r="' + r.toFixed(1) + '" style="fill:' + C.analog + ';fill-opacity:0.3;stroke:' + C.analog + ';stroke-width:1.8"/>');
      b.text(X(v), yBeam - 2 * r - 30, name, { sz: 12.5, c: C.muted });
      b.text(X(v), yBeam - 2 * r - 12, gS + ' mS', { b: 1, sz: 12.5, c: C.analog });
      b.text(X(v), yBeam + 20, v + ' V', { sz: 12.5 });
    });
    b.raw('<polygon points="' + X(vm).toFixed(1) + ',' + (yBeam + 3) + ' ' + (X(vm) - 12).toFixed(1) + ',' + (yBeam + 26) + ' ' + (X(vm) + 12).toFixed(1) + ',' + (yBeam + 26) + '" style="fill:' + C.field + '"/>');
    b.text(X(vm), yBeam + 44, 'V_M = ' + vm + ' V', { b: 1, sz: 13, c: C.field });
    b.note(464, 252, ['pull = conductance × distance from V_M', '= the branch current'], { c: C.ink });
    return b.svg();
  }

  EL.lesson({
    id: 'superposition',
    subcategory: 'dc-circuits',
    title: 'Superposition and Millman’s theorem',
    summary: 'Circuits with several sources: let one source act at a time and add the results, with the right signs. See exactly when superposition fails, and use Millman’s theorem for parallel branches with sources.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Explain why the superposition theorem works for linear circuits',
      'Analyze a circuit with two sources one source at a time, killing the others correctly',
      'Add partial currents and voltages with consistent reference directions and signs',
      'Recognize that power, and circuits with non-linear parts, cannot be superposed',
      'Use Millman’s theorem to find the common voltage of parallel branches containing sources',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 6, section 6–8 (The superposition theorem); Appendix C (Millman’s theorem)' },
      { book: 'grob', where: 'Chapter 10, Network Theorems, sections 10–1 (Superposition) and 10–8 (Millman’s theorem); Chapter 9, sections 9–4 and 9–5 (node-voltage and mesh analysis)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.18 Superposition Theorem)' },
    ],
    tags: ['superposition', 'millman', 'multiple sources', 'linear circuit', 'node voltage', 'mesh'],
    blocks: [
      {
        type: 'text',
        md:
          'A charger and a battery feeding the same load. A sensor bias supply plus the signal riding on it. Two supplies sharing a ground return. Whenever a circuit contains **more than one source**, the series-parallel method stops working: you cannot combine resistors through a source.\n\n' +
          'The **[[superposition theorem]]** turns one hard problem into several easy ones. Let each source act **on its own**, with the others switched off, and solve each simple circuit. The real current in any part is the **sum** of the currents each source causes on its own.',
      },
      { type: 'text', md: '## Why it works: linear circuits' },
      {
        type: 'text',
        md:
          'Superposition is a property of **[[linear circuit|linear circuits]]** — circuits built from resistors and ideal sources, in which every current is proportional to the source that causes it. Double a source and every current it causes doubles. In such a circuit each source pushes its own pattern of currents through the network, and these patterns simply **overlap** without disturbing each other, like two ripples crossing on a pond.\n\n' +
          'To let a source act alone, the others must contribute **nothing** while still leaving the circuit’s paths intact:\n\n' +
          '- an ideal **voltage source** is replaced by a **short circuit** — zero volts, but current can still pass;\n' +
          '- an ideal **current source** is replaced by an **open circuit** — zero amperes;\n' +
          '- any internal resistance of a real source **stays** in the circuit.',
      },
      {
        type: 'figure',
        svg: zeroSvg(),
        caption: 'Setting a source to zero. A voltage source at 0 V is a plain wire; a current source at 0 A is a break in the circuit; the internal resistance of a real source stays where it is.',
      },
      {
        type: 'steps',
        title: 'Superposition, step by step',
        items: [
          { title: 'Choose reference directions', md: 'Draw an arrow for every current you want (and a + for every voltage) **before** you start. Keep the same arrows for every partial circuit.' },
          { title: 'Keep one source, kill the rest', md: 'Short the other voltage sources and open the other current sources.' },
          { title: 'Solve the simpler circuit', md: 'It is now an ordinary series-parallel circuit. Find each wanted current; give it a **minus sign** if it flows against your reference arrow.' },
          { title: 'Repeat for every source', md: 'One partial circuit per source.' },
          { title: 'Add the partial results', md: 'Add algebraically, signs included. Check the totals with KCL and KVL.' },
        ],
      },
      {
        type: 'example',
        title: 'Two voltage sources and a shared resistor',
        problem: '$V_1$ = 18 V feeds node A through $R_1$ = 2 kΩ; $V_2$ = 9 V feeds node A through $R_3$ = 1 kΩ; $R_2$ = 1 kΩ connects A to ground. Reference directions: $I_1$ flows from $V_1$ toward A, $I_3$ from $V_2$ toward A, $I_2$ down through $R_2$. Find all three currents and $V_A$.',
        steps: [
          '**$V_1$ alone** ($V_2$ shorted): $R_2 \\parallel R_3$ = 1 k ∥ 1 k = 500 Ω, in series with $R_1$: 2.5 kΩ. $I_1′$ = 18 V / 2.5 kΩ = 7.2 mA, and $V_A′$ = 7.2 mA × 500 Ω = 3.6 V.',
          'So $I_2′$ = 3.6 V / 1 kΩ = 3.6 mA, and the other 3.6 mA flows through $R_3$ **from A toward the shorted $V_2$** — against the $I_3$ arrow: $I_3′$ = **−3.6 mA**.',
          '**$V_2$ alone** ($V_1$ shorted): $R_1 \\parallel R_2$ = 2 k ∥ 1 k = 667 Ω, in series with $R_3$: 1.667 kΩ. $I_3″$ = 9 V / 1.667 kΩ = 5.4 mA, and $V_A″$ = 5.4 mA × 667 Ω = 3.6 V.',
          'So $I_2″$ = 3.6 mA, and 1.8 mA flows through $R_1$ from A back toward $V_1$: $I_1″$ = **−1.8 mA**.',
          '**Add:** $I_1$ = 7.2 − 1.8 = **5.4 mA**; $I_3$ = −3.6 + 5.4 = **1.8 mA**; $I_2$ = 3.6 + 3.6 = **7.2 mA**; $V_A$ = 3.6 + 3.6 = **7.2 V**.',
          '**Check:** KCL at A: $I_1 + I_3$ = 5.4 + 1.8 = 7.2 mA = $I_2$ ✓. KVL through $R_1$: 18 V − 5.4 mA × 2 kΩ = 7.2 V = $V_A$ ✓.',
        ],
        answer: '$I_1$ = 5.4 mA, $I_2$ = 7.2 mA, $I_3$ = 1.8 mA, $V_A$ = 7.2 V',
        figure: { svg: givenSvg(), caption: 'The circuit as given, with the three reference arrows. They stay the same in every partial circuit.' },
        solved: { svg: solvedSvg(),
          caption: 'The circuit once per source, with the other source replaced by a wire, then the sums. Each source alone drives 3.6 mA down through $R_2$, so together they drive 7.2 mA. In $R_1$ and $R_3$ the two contributions flow in opposite directions and partly cancel.' },
      },
      {
        type: 'sim',
        id: 'superposition-explorer',
        params: { mode: 'v1' },
        caption: 'Switch between **Both**, **$V_1$ only** and **Source 2 only** and watch the table fill in. The killed voltage source turns into a short (or the current source into a gap). The “Sum” column always equals “Both on” for currents and voltages — but not for power.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'In the example, $V_2$ is raised from 9 V to 18 V while $V_1$ stays 18 V. Using superposition, what is the new current $I_2$ through $R_2$?',
          answer: 0.0108,
          unit: 'A',
          tolerance: 0.01,
          calc: [{ expr: '2*3.6e-3', label: '$V_2$ part, doubled', unit: 'A' }, { expr: '3.6e-3+Ans', label: '$I_2$' }],
          explain: 'The $V_1$ part is unchanged: 3.6 mA. The $V_2$ part is proportional to $V_2$, so doubling it doubles its contribution: 7.2 mA. $I_2$ = 3.6 + 7.2 = 10.8 mA. Linearity lets you rescale one contribution without recalculating the others.',
        },
      },
      { type: 'text', md: '## Signs, and a current source' },
      {
        type: 'text',
        md:
          'The sign of each partial result is where most mistakes happen. In the example, $V_1$ alone pushes current through $R_3$ **toward** $V_2$, while $V_2$ alone pushes current through $R_3$ **away** from it. The two contributions partly cancel: the 1.8 mA that finally flows is the **difference** of 5.4 mA and 3.6 mA. If you drop the signs you get 9 mA — and a KCL check would show at once that something is wrong.',
      },
      {
        type: 'example',
        title: 'A voltage source and a current source',
        problem: 'A 10 V source feeds node A through $R_1$ = 1 kΩ. $R_2$ = 4 kΩ connects A to ground, and a 2 mA current source pushes current from ground into A. Find $V_A$ and the current in $R_1$ (reference: from the source toward A).',
        steps: [
          '**10 V alone** (current source **opened**): a plain divider. $V_A′$ = 10 V × 4 k / 5 k = 8 V, and $I_{R1}′$ = 10 V / 5 kΩ = 2 mA.',
          '**2 mA alone** (voltage source **shorted**): the 2 mA sees $R_1 \\parallel R_2$ = 800 Ω to ground, so $V_A″$ = 2 mA × 800 Ω = 1.6 V. $R_1$ now carries 1.6 V / 1 kΩ = 1.6 mA from A back into the shorted source: $I_{R1}″$ = −1.6 mA.',
          '**Add:** $V_A$ = 8 + 1.6 = **9.6 V**; $I_{R1}$ = 2 − 1.6 = **0.4 mA**.',
          '**Check:** $R_1$ drops 10 − 9.6 = 0.4 V, and 0.4 V / 1 kΩ = 0.4 mA ✓. KCL at A: 0.4 mA + 2 mA in, 9.6 V / 4 kΩ = 2.4 mA out ✓.',
        ],
        answer: '$V_A$ = 9.6 V; $I_{R1}$ = 0.4 mA',
        figure: { svg: mixSvg(false), caption: 'The circuit as given. The current source pushes its 2 mA up into node A.' },
        solved: { svg: mixSvg(true),
          caption: 'Opening the current source leaves a plain divider. Shorting the voltage source puts $R_1$ in parallel with $R_2$, and most of the 2 mA goes back through $R_1$, against its reference arrow.' },
      },
      { type: 'text', md: '## When superposition does not apply' },
      {
        type: 'text',
        md:
          '**Power does not superpose.** Power depends on the **square** of the current, $P = I^2 R$, and $(a + b)^2$ is not $a^2 + b^2$. In the first example each source alone heats $R_2$ with $(3.6\\text{ mA})^2 \\times 1\\text{ kΩ}$ = 12.96 mW, so adding powers would give 25.9 mW. The real current is 7.2 mA, and the real power is $(7.2\\text{ mA})^2 \\times 1\\text{ kΩ}$ = **51.8 mW** — twice as much. Always add **currents and voltages first**, then calculate power from the totals.',
      },
      {
        type: 'figure',
        svg: powerSvg(),
        caption: 'Why power does not superpose, with the numbers of the first example. The side of the square is the current in $R_2$ and its area is the power. Each source alone accounts for one small square; the two cross terms appear only when both currents flow together.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Superposition applies',
            md: '- Resistors with fixed values, ideal and real (linear) sources.\n- Currents and voltages anywhere in the circuit.\n- Mixed DC and AC sources — the basis of analyzing amplifiers as “DC bias plus small signal”.',
          },
          {
            title: 'Superposition fails',
            md: '- **Power**, energy, heating — anything that depends on $I^2$ or $V^2$.\n- Circuits with **non-linear** parts: diodes, transistors driven over a wide range, lamps whose resistance changes with temperature, a supply in current limit.\n- Components whose value depends on the current through them.',
          },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'Source A alone heats a resistor with 20 mW, and source B alone heats it with 20 mW, both driving current the same way through it. With both sources on, the resistor dissipates 40 mW.',
          answer: false,
          explain: 'Equal powers mean equal currents, $I$ each. Together the current is $2I$, so the power is $(2I)^2 R = 4 I^2 R$ — **80 mW**, not 40 mW. Add currents, then square.',
        },
      },
      { type: 'text', md: '## Millman’s theorem' },
      {
        type: 'text',
        md:
          'A common special case: several branches, each a source in series with a resistor (or just a resistor), all connected **in parallel** between one node and ground. Batteries in parallel, a charger and a battery sharing a load, or several sensor outputs mixed through resistors all look like this. **[[Millman’s theorem]]** gives the common voltage in one step:',
      },
      {
        type: 'formula',
        tex: 'V_M = \\frac{\\frac{V_1}{R_1} + \\frac{V_2}{R_2} + \\frac{V_3}{R_3} + \\dots}{\\frac{1}{R_1} + \\frac{1}{R_2} + \\frac{1}{R_3} + \\dots}',
        caption: 'Millman’s theorem for parallel branches',
        where: [
          ['V_M', 'voltage of the common node, measured from the other common node (ground)'],
          ['V_k', 'source voltage in branch $k$, with its sign (0 for a branch with no source)'],
          ['R_k', 'total resistance of branch $k$; $1/R_k$ is its [[conductance]]'],
        ],
      },
      {
        type: 'text',
        md:
          'Read it as a **weighted average**: each branch pulls the node toward its own source voltage, with a strength equal to its conductance. A branch with a low resistance pulls hard; a resistor-only branch pulls toward 0 V. Each fraction $V_k/R_k$ is the short-circuit current of that branch — Millman is just every branch turned into its Norton equivalent, the currents added, the resistors combined in parallel, and the result turned back into a voltage. A current source in parallel can be included by adding its current to the top line.',
      },
      {
        type: 'figure',
        svg: nortonSvg(),
        caption: 'Where the formula comes from. Turn every branch into its Norton form, add the source currents (the top line of the formula) and combine the parallel resistors (one over the bottom line). The node voltage is their product.',
      },
      {
        type: 'example',
        title: 'A charger, a battery and a load',
        problem: 'Branch 1 is 12 V with 1 kΩ, branch 2 is 6 V with 2 kΩ, and branch 3 is a 2 kΩ load, all between the same two nodes. Find the common voltage and the current in each branch.',
        steps: [
          'Top line: 12 V / 1 kΩ + 6 V / 2 kΩ + 0 = 12 mA + 3 mA = 15 mA.',
          'Bottom line: 1/1 kΩ + 1/2 kΩ + 1/2 kΩ = 1 mS + 0.5 mS + 0.5 mS = 2 mS.',
          '$V_M$ = 15 mA / 2 mS = **7.5 V**.',
          'Branch 1 delivers (12 − 7.5) V / 1 kΩ = **4.5 mA** into the node.',
          'Branch 2: (6 − 7.5) V / 2 kΩ = **−0.75 mA** — negative, so 0.75 mA flows *into* the 6 V source.',
          'Load: 7.5 V / 2 kΩ = **3.75 mA**. KCL: 4.5 − 0.75 = 3.75 mA ✓.',
        ],
        answer: '$V_M$ = 7.5 V; 4.5 mA from branch 1, 0.75 mA into branch 2, 3.75 mA in the load',
        figure: { svg: millmanSvg(false), caption: 'Two sources and a load in parallel, all between the node $V_M$ and ground.' },
        solved: { svg: millmanSvg(true),
          caption: 'The weaker 6 V branch is pulled up to 7.5 V, so current flows **into** it: it is being charged. On the beam each branch is a weight equal to its conductance, placed at its own source voltage (0 V for the load); the node voltage is the balance point.' },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Two car batteries are connected in parallel with no load: one at 12.6 V with 0.05 Ω internal resistance, one at 12.0 V with 0.1 Ω. What is the common terminal voltage?',
          answer: 12.4,
          unit: 'V',
          tolerance: 0.005,
          calc: [{ expr: '12.6/0.05+12/0.1', label: 'Top', store: 'A', unit: 'A' }, { expr: '1/0.05+1/0.1', label: 'Bottom', unit: 'S' }, { expr: 'A/Ans', label: '$V_M$' }],
          explain: 'Top: 12.6/0.05 + 12.0/0.1 = 252 + 120 = 372 A. Bottom: 20 + 10 = 30 S. $V_M$ = 372/30 = 12.4 V. The current circulating from one battery to the other is (12.6 − 12.4)/0.05 = **4 A** — with no load at all. This is why batteries in different states of charge should not simply be connected in parallel.',
        },
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Paralleling sources',
        md: 'Connecting sources in parallel makes current flow from the higher one into the lower one, limited only by their small internal resistances. With car batteries or lithium cells that current can be tens or hundreds of amperes: enough to melt wires, overheat a cell or make a lead-acid battery vent explosive gas. Match voltages first, or use proper isolation (diodes, a charge controller).',
      },
      {
        type: 'table',
        head: ['Method', 'Best for'],
        rows: [
          ['Series-parallel reduction', 'one source, resistors that can be combined'],
          ['Superposition', 'several sources; understanding what each source contributes'],
          ['Thevenin / Norton', 'one load that changes, or a circuit seen from two terminals'],
          ['Millman', 'parallel branches with sources between two nodes'],
          ['Node-voltage method', 'any network: KCL at each unknown node, solve the equations'],
          ['Mesh method', 'planar networks: KVL around each window, solve the equations'],
        ],
        caption: 'Choosing a method. They all rest on Ohm’s law, KVL and KCL, and always give the same answer.',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: superposition versus node and mesh analysis',
        md:
          'The [[node-voltage method]] and [[mesh current|mesh analysis]] you met with [Kirchhoff’s laws](#lesson-kirchhoffs-laws) handle any number of sources in one go. Millman’s theorem is the node-voltage method for a circuit with only **one** unknown node: KCL at that node, $\\sum (V_k - V_M)/R_k = 0$, rearranged for $V_M$.\n\n' +
          'For two or more unknown nodes the node method gives simultaneous equations, which a calculator or a computer solves easily — circuit simulators do exactly this. Superposition takes more steps but each one is a simple circuit, and it shows **how much each source contributes**. That insight matters when a source is unwanted: hum from the power line, or noise from a digital supply leaking into an analog signal. You ask “what does this one source do on its own?” — a superposition question.',
      },
      {
        type: 'keypoints',
        items: [
          'In a linear circuit, the current or voltage anywhere is the sum of the contributions of each source acting alone.',
          'To let one source act alone, replace other voltage sources by shorts and current sources by opens; keep internal resistances.',
          'Fix reference directions first; a partial current against the arrow is negative. Add algebraically and check with KCL/KVL.',
          'Power does not superpose ($P = I^2R$), and nothing superposes in non-linear circuits.',
          'Millman: $V_M = \\sum(V_k/R_k) / \\sum(1/R_k)$ — a conductance-weighted average of the branch voltages.',
          'A branch whose source is below $V_M$ has current forced into it: parallel sources circulate current even with no load.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'When you analyze the effect of one source using superposition, an ideal voltage source that is switched off is replaced by…',
        choices: ['an open circuit', 'a short circuit', 'a resistor equal to the load', 'a current source'],
        answer: 1,
        explain: 'A voltage source set to zero holds zero volts across itself but still lets current through: a short circuit. Current sources are replaced by open circuits.',
      },
      {
        type: 'order',
        q: 'Put the superposition procedure in order.',
        items: [
          'Choose reference directions for the wanted currents',
          'Keep one source and kill all the others',
          'Solve the resulting series-parallel circuit',
          'Repeat for each of the other sources',
          'Add the partial results with their signs',
        ],
        explain: 'Directions first — otherwise the signs of the partial results cannot be compared.',
      },
      {
        type: 'numeric',
        q: 'Acting alone, source A drives 5 mA through a resistor from left to right. Acting alone, source B drives 2 mA through it from right to left. What current flows with both sources on (positive = left to right)?',
        answer: 0.003,
        unit: 'A',
        tolerance: 0.01,
        calc: '5e-3+(-2e-3)',
        explain: 'Take left to right as positive: +5 mA + (−2 mA) = +3 mA, left to right.',
      },
      {
        type: 'tf',
        q: 'Superposition can be used to find the current in a circuit containing a silicon diode, by treating each source separately.',
        answer: false,
        explain: 'A diode is non-linear: its current is not proportional to the voltage across it, so the contributions of separate sources do not add.',
      },
      {
        type: 'multi',
        q: 'In a linear circuit with two sources, which quantities can be found by adding the contributions of each source? Select all that apply.',
        choices: ['The current in a resistor', 'The voltage at a node', 'The power in a resistor', 'The voltage across a resistor'],
        answer: [0, 1, 3],
        explain: 'Currents and voltages superpose. Power depends on the square of the current, so it must be calculated from the total current.',
      },
      {
        type: 'numeric',
        q: 'Three branches share two nodes: 10 V in series with 1 kΩ, 4 V in series with 1 kΩ, and a 2 kΩ load. What is the common voltage?',
        answer: 5.6,
        unit: 'V',
        tolerance: 0.01,
        calc: [{ expr: '10/1e3+4/1e3', label: 'Top: source currents', store: 'A', unit: 'A' }, { expr: '1/1e3+1/1e3+1/2e3', label: 'Bottom: conductances', unit: 'S' }, { expr: 'A/Ans', label: 'Common voltage' }],
        explain: 'Millman: (10/1k + 4/1k + 0) / (1/1k + 1/1k + 1/2k) = 14 mA / 2.5 mS = 5.6 V.',
      },
      {
        type: 'mcq',
        q: 'In a Millman calculation, one branch comes out with a **negative** current (defined as flowing out of its source into the common node). What does that mean?',
        choices: [
          'The calculation is wrong',
          'Current flows into that branch’s source — it is being charged (or driven backward)',
          'That branch is open-circuited',
          'That branch has no source',
        ],
        answer: 1,
        explain: 'Its source voltage is below the common node voltage, so the other branches push current into it — like a charger feeding a battery.',
      },
      {
        type: 'match',
        q: 'Match each situation with the most direct method.',
        pairs: [
          ['Several batteries with internal resistances in parallel', 'Millman’s theorem'],
          ['A sensor network feeding loads of different values', 'Thevenin’s theorem'],
          ['How much of the hum at a node comes from one supply', 'Superposition'],
          ['One source and resistors in nested groups', 'Series-parallel reduction'],
        ],
        explain: 'Each tool fits a shape of problem: parallel branches with sources (Millman), a changing load (Thevenin), the contribution of one source (superposition), a single source (reduction).',
      },
      { type: 'gen', exercise: 'superposition-current' },
      { type: 'gen', exercise: 'millman-voltage' },
    ],
  });
})();
