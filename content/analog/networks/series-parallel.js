/* Network analysis (DC) — lesson: Series-parallel circuits */
(function () {
  'use strict';
  const EL = window.EL;

  const N = EL.netSvg;
  const NC = { S: N.C.analog, A: N.C.accent, B: N.C.field, G: N.C.good }; // one color per node

  /* The lesson's circuit: source, R1 in series, R2 from node A to ground, R3 + R4 as a second branch.
     q: {dx1, dx2, h, nc: node colors, vals, lab: 'full' | 'name', r2: 'left', open: k, short: k, hl: {k: color}} -> geometry */
  function ckt(b, xS, yT, q) {
    q = q || {};
    const C = b.C;
    const xA = xS + (q.dx1 || 150);
    const xB = xA + (q.dx2 || 130);
    const yB = yT + (q.h || 140);
    const ym = (yT + yB) / 2;
    const nc = q.nc || {};
    const wire = (pts, n) => b.wire(pts, { c: nc[n] || C.ink, w: q.nc ? 2.8 : 2 });
    const vals = q.vals || ['1 kΩ', '3 kΩ', '1 kΩ', '2 kΩ'];
    const g = { xS, xA, xB, yT, yB, ym, xm1: (xS + xA) / 2, xm3: (xA + xB) / 2 };
    const part = (k, x1, y1, x2, y2, lab) => {
      const hor = y1 === y2;
      const xm = (x1 + x2) / 2;
      const yc = (y1 + y2) / 2;
      const fault = q.open === k ? 'open' : q.short === k ? 'shorted' : '';
      if (fault === 'open') {
        b.line(x1, y1, hor ? xm - 13 : x1, hor ? y1 : yc - 13);
        b.line(hor ? xm + 13 : x2, hor ? y2 : yc + 13, x2, y2);
        b.cross(xm, yc);
      } else if (fault) {
        b.res(x1, y1, x2, y2, { c: C.muted, len: 48, w: 2 });
        b.raw('<path d="M' + x1 + ',' + y1 + ' Q' + (hor ? xm + ',' + (yc + 36) : xm - 36 + ',' + yc) + ' ' + x2 + ',' + y2 + '" style="fill:none;stroke:' + C.bad + ';stroke-width:2.8"/>');
      }
      if (fault) {
        if (hor) b.text(xm, yc + (fault === 'open' ? 30 : -15), 'R_' + k + ' ' + fault, { b: 1, sz: 14.5, c: C.bad });
        else b.lab2(xm + 16, yc, 'R_' + k, fault, { c: C.bad, vc: C.bad });
        return;
      }
      b.rl(x1, y1, x2, y2, 'R_' + k, q.lab === 'name' ? '' : vals[k - 1], { c: (q.hl || {})[k], len: 48, lab: lab || (hor && q.lab === 'name' ? 'up' : null) });
    };
    b.cell(xS, yT, yB, 'V_S', q.vs || '12 V', { wt: nc.S, wb: nc.G });
    wire([[xS, yT], [g.xm1 - 30, yT]], 'S');
    wire([[g.xm1 + 30, yT], [xA, yT], [g.xm3 - 30, yT]], 'A');
    wire([[xA, yT], [xA, ym - 30]], 'A');
    wire([[g.xm3 + 30, yT], [xB, yT], [xB, ym - 30]], 'B');
    wire([[xS, yB], [xB, yB], [xB, ym + 30]], 'G');
    wire([[xA, ym + 30], [xA, yB]], 'G');
    if (q.nc) { // the cell's leads are thin: redraw them at the node weight
      wire([[xS, yT], [xS, ym - 22]], 'S');
      wire([[xS, ym + 22], [xS, yB]], 'G');
    }
    part(1, g.xm1 - 30, yT, g.xm1 + 30, yT);
    part(3, g.xm3 - 30, yT, g.xm3 + 30, yT);
    part(2, xA, ym - 30, xA, ym + 30, q.r2);
    part(4, xB, ym - 30, xB, ym + 30);
    b.dot(xA, yT, { c: nc.A });
    b.dot(xA, yB, { c: nc.G });
    b.gnd(xA, yB, { c: nc.G });
    return g;
  }

  /* Figure 1: the circuit with one color per node, and each part listed by the two nodes it joins. */
  function nodesSvg() {
    const b = N.fig(740, 300, 'The example circuit with its four nodes colored: S at the source, A where R1, R2 and R3 meet, B between R3 and R4, and ground. Beside it each resistor is listed by the two nodes it joins.');
    const C = b.C;
    const g = ckt(b, 80, 84, { dx1: 160, dx2: 140, h: 150, nc: NC });
    b.dot(g.xS, g.yT, { c: NC.S });
    b.dot(g.xB, g.yT, { c: NC.B });
    b.text(g.xS, g.yT - 14, 'S', { b: 1, sz: 15, c: NC.S });
    b.text(g.xA, g.yT - 14, 'A', { b: 1, sz: 15, c: NC.A });
    b.text(g.xB, g.yT - 14, 'B', { b: 1, sz: 15, c: NC.B });
    b.text(g.xA + 18, g.yB + 22, '0 (ground)', { a: 'l', b: 1, sz: 13, c: NC.G });
    const x0 = 474;
    b.text(x0, 62, 'Each part, by the two nodes it joins', { a: 'l', b: 1, sz: 13.5 });
    const chip = (x, y, s, c) => {
      b.box(x - 14, y - 13, 28, 26, { r: 7, c, fill: c, op: 0.16, w: 1.6 });
      b.text(x, y + 5, s, { b: 1, sz: 14, c });
    };
    [['S', 'A'], ['A', '0'], ['A', 'B'], ['B', '0']].forEach((nn, k) => {
      const y = 98 + 34 * k;
      b.text(x0 + 6, y + 5, 'R_' + (k + 1), { a: 'l', b: 1, sz: 15 });
      chip(x0 + 76, y, nn[0], NC[nn[0]]);
      b.line(x0 + 96, y, x0 + 110, y, { c: C.muted, w: 1.6 });
      chip(x0 + 130, y, nn[1], NC[nn[1] === '0' ? 'G' : nn[1]]);
    });
    b.raw('<path d="M' + (x0 + 156) + ',154 h8 v84 h-8" style="fill:none;stroke:' + C.muted + ';stroke-width:1.4"/>');
    b.note(x0 + 172, 192, ['B: only these', 'two, so series'], { c: C.ink });
    b.note(x0, 252, ['A to 0 twice: R_2 and the pair R_3 + R_4,', 'so those two branches are in parallel.'], { c: C.ink });
    return b.svg();
  }

  /* Figure 2: the same circuit as usually drawn, and redrawn so that its groups are obvious. */
  function redrawSvg() {
    const b = N.fig(740, 312, 'Two drawings of the same circuit. As usually drawn, R1 and R3 sit in a line and R2 and R4 side by side. Redrawn by its nodes, R3 and R4 form one branch in a row, beside R2.');
    const C = b.C;
    b.panel(10, 10, 355, 292, 'As it is usually drawn');
    b.panel(375, 10, 355, 292, 'Redrawn by its nodes');
    b.note(24, 54, 'R_1, R_3 in a line and R_2, R_4 side by side', { c: C.muted });
    b.note(389, 54, 'R_3 and R_4 in a row, beside R_2', { c: C.muted });
    const g = ckt(b, 80, 106, { dx1: 124, dx2: 110, h: 150, nc: NC, lab: 'name' });
    b.dot(g.xS, g.yT, { c: NC.S });
    b.dot(g.xB, g.yT, { c: NC.B });
    b.text(g.xA, g.yT - 12, 'A', { b: 1, sz: 15, c: NC.A });
    b.text(g.xB + 14, g.yT + 5, 'B', { a: 'l', b: 1, sz: 15, c: NC.B });
    // the redrawn circuit: R1 on top, then two branches from the bar A down to ground
    const xS = 445;
    const yT = 106;
    const yB = 256;
    const ym = (yT + yB) / 2;
    const x2 = 569;
    const x34 = 669;
    const xm1 = (xS + x2) / 2;
    const w = (pts, n) => b.wire(pts, { c: NC[n], w: 2.8 });
    b.cell(xS, yT, yB, 'V_S', '12 V', { wt: NC.S, wb: NC.G });
    w([[xS, ym - 22], [xS, yT], [xm1 - 30, yT]], 'S');
    w([[xS, ym + 22], [xS, yB], [x34, yB], [x34, yB - 10]], 'G');
    w([[xm1 + 30, yT], [x34, yT], [x34, yT + 10]], 'A');
    w([[x2, yT], [x2, ym - 30]], 'A');
    w([[x2, ym + 30], [x2, yB]], 'G');
    w([[x34, yT + 68], [x34, yB - 68]], 'B');
    b.rl(xm1 - 30, yT, xm1 + 30, yT, 'R_1', '', { len: 48, lab: 'up' });
    b.rl(x2, ym - 30, x2, ym + 30, 'R_2', '', { len: 48 });
    b.rl(x34, yT + 10, x34, yT + 68, 'R_3', '', { len: 46 });
    b.rl(x34, yB - 68, x34, yB - 10, 'R_4', '', { len: 46 });
    b.dot(x2, yT, { c: NC.A });
    b.dot(x2, yB, { c: NC.G });
    b.dot(x34, ym, { c: NC.B });
    b.dot(xS, yT, { c: NC.S });
    b.gnd(x2, yB, { c: NC.G });
    b.text((x2 + x34) / 2, yT - 12, 'A', { b: 1, sz: 15, c: NC.A });
    b.text(x34 + 14, ym + 5, 'B', { a: 'l', b: 1, sz: 15, c: NC.B });
    return b.svg();
  }

  /* The worked example as given. */
  function givenSvg() {
    const b = N.fig(520, 262, 'The example circuit: a 12 volt source, R1 of 1 kilohm in series, R2 of 3 kilohms from node A to ground, and R3 of 1 kilohm with R4 of 2 kilohms from node A through node B to ground');
    const C = b.C;
    const g = ckt(b, 104, 66, { dx1: 160, dx2: 140, h: 140 });
    b.text(g.xA, g.yT - 14, 'A', { b: 1, sz: 15, c: C.field });
    b.text(g.xB, g.yT - 14, 'B', { b: 1, sz: 15, c: C.field });
    b.dot(g.xB, g.yT, { r: 3.5 });
    b.cur(g.xS, g.yT + 26, 'u', 'I_T', { at: 'left' });
    b.text(g.xA + 18, g.yB + 22, '0 V (ground)', { a: 'l', sz: 13, c: C.muted });
    return b.svg();
  }

  /* The worked example solved: three reductions, each with the new resistor highlighted, then the full circuit with every value. */
  function solvedSvg() {
    const b = N.fig(760, 512, 'The example reduced in three steps: R3 and R4 become R34 of 3 kilohms, R2 with R34 becomes R234 of 1.5 kilohms, and R1 with R234 becomes RT of 2.5 kilohms, so the source delivers 4.8 milliamps. Then the full circuit with its results: node A at 7.2 volts, node B at 4.8 volts, 2.4 milliamps in each branch.');
    const C = b.C;
    const mini = (px, n, title, formula, draw) => {
      b.panel(px, 10, 240, 214);
      b.step(px + 24, 30, n);
      b.text(px + 42, 35, title, { a: 'l', b: 1, sz: 13.5 });
      b.text(px + 14, 60, formula, { a: 'l', b: 1, sz: 12.5, c: C.accent });
      const xS = px + 38;
      const yT = 108;
      const yB = 190;
      b.cell(xS, yT, yB, '', '', { lab: 'none' });
      b.text(xS + 12, 180, '12 V', { a: 'l', sz: 12.5, c: C.muted });
      draw(xS, yT, yB);
    };
    mini(10, 1, 'Series pair', 'R_{34} = R_3 + R_4 = 3 kΩ', (xS, yT, yB) => {
      const xA = xS + 82;
      const xB = xS + 148;
      b.wire([[xA, yT], [xB, yT]]);
      b.wire([[xS, yB], [xB, yB]]);
      b.rl(xS, yT, xA, yT, 'R_1', '1 kΩ', { len: 40, lab: 'line' });
      b.rl(xA, yT, xA, yB, 'R_2', '3 kΩ', { len: 40 });
      b.rl(xB, yT, xB, yB, 'R_{34}', '3 kΩ', { len: 40, c: C.accent, w: 2.6 });
      b.dot(xA, yT);
      b.dot(xA, yB);
    });
    mini(260, 2, 'Parallel pair', 'R_{234} = R_2 ∥ R_{34} = 1.5 kΩ', (xS, yT, yB) => {
      const xA = xS + 110;
      b.wire([[xS, yB], [xA, yB]]);
      b.rl(xS, yT, xA, yT, 'R_1', '1 kΩ', { len: 40, lab: 'line' });
      b.rl(xA, yT, xA, yB, 'R_{234}', '1.5 kΩ', { len: 40, c: C.accent, w: 2.6 });
    });
    mini(510, 3, 'One resistance', 'R_T = R_1 + R_{234} = 2.5 kΩ', (xS, yT, yB) => {
      const xA = xS + 110;
      b.wire([[xS, yT], [xA, yT]]);
      b.wire([[xS, yB], [xA, yB]]);
      b.rl(xA, yT, xA, yB, 'R_T', '2.5 kΩ', { len: 40, c: C.accent, w: 2.6 });
      b.cur(xS + 55, yT, 'r', 'I_T = 12 V / 2.5 kΩ = 4.8 mA', { dx: 30 });
    });
    b.panel(10, 234, 740, 268);
    b.step(34, 254, 4);
    b.text(52, 259, 'Work back out: every current and voltage', { a: 'l', b: 1, sz: 13.5 });
    const g = ckt(b, 136, 330, { dx1: 190, dx2: 170, h: 130 });
    b.tag(g.xA, g.yT - 24, 'A  7.2 V');
    b.tag(g.xB, g.yT - 24, 'B  4.8 V');
    b.dot(g.xB, g.yT, { r: 3.5 });
    b.cur(g.xS, g.yT + 24, 'u', 'I_T = 4.8 mA', { at: 'left' });
    b.text(g.xm1, g.yT + 45, 'drops 4.8 V', { b: 1, sz: 12.5, c: C.analog });
    b.text(g.xm3, g.yT + 45, 'drops 2.4 V', { b: 1, sz: 12.5, c: C.analog });
    b.text(g.xB + 16, g.ym + 34, 'drops 4.8 V', { a: 'l', b: 1, sz: 12.5, c: C.analog });
    b.cur(g.xA, g.yB - 22, 'd', 'I_2 = 2.4 mA');
    b.cur(g.xB, g.yT + 22, 'd', 'I_3 = I_4 = 2.4 mA');
    b.text(g.xA + 18, g.yB + 22, '0 V', { a: 'l', sz: 13, c: C.muted });
    b.text(606, 398, 'Checks', { a: 'l', b: 1, sz: 13 });
    b.note(606, 418, ['KCL at A:', '2.4 + 2.4 = 4.8 mA ✓', 'KVL, outer loop:', '4.8 + 2.4 + 4.8 = 12 V ✓'], { c: C.good, b: 1 });
    return b.svg();
  }

  /* Node voltages with ground on the bottom rail and with ground moved to the + terminal. */
  function groundSvg() {
    const b = N.fig(760, 310, 'The example circuit twice. With ground on the bottom rail the nodes read 12, 7.2, 4.8 and 0 volts. With ground moved to the positive terminal they read 0, minus 4.8, minus 7.2 and minus 12 volts. The voltage across R3 is 2.4 volts both times.');
    const C = b.C;
    const draw = (px, title, tags, line, top) => {
      b.panel(px, 10, 365, 290, title);
      const g = ckt(b, px + 68, 110, { dx1: 130, dx2: 112, h: 126, r2: 'left' });
      b.tag(g.xS, g.yT - 44, tags[0]);
      b.tag(g.xA, g.yT - 44, tags[1]);
      b.tag(g.xB, g.yT - 44, tags[2]);
      [g.xS, g.xA, g.xB].forEach((x) => b.line(x, g.yT - 33, x, g.yT - 6, { c: C.field, w: 1.2, dash: '2 3' }));
      b.tag(g.xm3, g.yB, tags[3]);
      b.dot(g.xB, g.yT, { r: 3.5 });
      b.text(g.xm3, g.yT + 47, 'drop: 2.4 V', { b: 1, sz: 12.5, c: C.analog });
      if (top) {
        b.line(g.xS, g.yT, g.xS - 30, g.yT);
        b.gnd(g.xS - 30, g.yT);
      }
      b.text(px + 182, 284, line, { b: 1, sz: 13, c: C.analog });
    };
    draw(10, 'Ground on the bottom rail', ['12 V', 'A  7.2 V', 'B  4.8 V', '0 V'], '7.2 V − 4.8 V = 2.4 V across R_3');
    draw(385, 'Ground moved to the + terminal', ['0 V', 'A  −4.8 V', 'B  −7.2 V', '−12 V'], '−4.8 V − (−7.2 V) = 2.4 V across R_3', true);
    return b.svg();
  }

  /* A divider alone, and the same divider with a second section hanging on it. Values differ from the ladder example. */
  function loadedSvg() {
    const b = N.fig(760, 304, 'A 10 volt source with a 1 kilohm rail and a 3 kilohm rung gives 7.5 volts at node A. With a second section of 1 kilohm and 2 kilohms connected to node A, node A falls to 6 volts and node B reads 4 volts.');
    const C = b.C;
    const sec = (px, w, title, second) => {
      b.panel(px, 10, w, 284, title);
      const xS = px + 70;
      const xA = px + 200;
      const xB = px + 320;
      const yT = 98;
      const yB = 224;
      b.cell(xS, yT, yB, '10 V', '');
      b.wire([[xS, yB], [second ? xB : xA, yB]]);
      b.rl(xS, yT, xA, yT, '', '1 kΩ', { lab: 'up', vc: C.ink });
      b.rl(xA, yT, xA, yB, '', '3 kΩ', { vc: C.ink });
      if (second) {
        b.rl(xA, yT, xB, yT, '', '1 kΩ', { lab: 'up', c: C.accent, vc: C.accent });
        b.rl(xB, yT, xB, yB, '', '2 kΩ', { c: C.accent, vc: C.accent });
        b.tag(xB, yT - 24, 'B  4 V');
        b.dot(xA, yB);
      }
      b.dot(xA, yT);
      b.gnd(xA, yB);
      b.tag(xA, yT - 24, second ? 'A  6 V' : 'A  7.5 V');
    };
    sec(10, 300, 'A divider on its own');
    b.note(24, 262, ['V_A = 10 V × 3 / (1 + 3) = 7.5 V'], { c: C.ink });
    sec(320, 430, 'A second section loads it', true);
    b.note(334, 262, ['From A to ground: 3 kΩ ∥ (1 kΩ + 2 kΩ) = 1.5 kΩ', 'V_A = 10 V × 1.5 / (1 + 1.5) = 6 V,   V_B = 6 V × 2 / 3 = 4 V'], { c: C.ink });
    return b.svg();
  }

  /* Three-section ladder: as given, or solved with its node voltages and currents. */
  function ladderSvg(solved) {
    const b = N.fig(680, solved ? 256 : 266, solved
      ? 'The ladder solved: 6 milliamps leave the source; node A is at 6 volts, node B at 3 volts and node C at 1.5 volts; the current halves at each node'
      : 'Three-section ladder network: a 12 volt source, three 1 kilohm rails along the top and rungs of 2 kilohms, 2 kilohms and 1 kilohm down to ground at nodes A, B and C');
    const C = b.C;
    const xs = [96, 246, 396, 546];
    const yT = 84;
    const yB = 210;
    const ym = (yT + yB) / 2;
    b.wire([[xs[0], yB], [xs[3], yB]]);
    b.cell(xs[0], yT, yB, '12 V', '');
    const sh = ['2 kΩ', '2 kΩ', '1 kΩ'];
    for (let k = 0; k < 3; k++) {
      b.rl(xs[k], yT, xs[k + 1], yT, '', '1 kΩ', { lab: 'up', vc: C.ink });
      b.rl(xs[k + 1], yT, xs[k + 1], yB, '', sh[k], { vc: C.ink });
      b.dot(xs[k + 1], yT);
      if (k < 2) b.dot(xs[k + 1], yB);
      if (solved) {
        b.tag(xs[k + 1], yT - 26, 'ABC'[k] + '  ' + ['6 V', '3 V', '1.5 V'][k]);
        b.cur(xs[k] + 30, yT, 'r', ['I_T = 6 mA', '3 mA', '1.5 mA'][k], { at: 'below', dx: k ? 0 : 14 });
        b.cur(xs[k + 1], yB - 26, 'd', ['3 mA', '1.5 mA', '1.5 mA'][k]);
      } else b.text(xs[k + 1], yT - 16, 'ABC'[k], { b: 1, sz: 15, c: C.field });
    }
    b.gnd(xs[1], yB);
    if (!solved) {
      b.text((xs[0] + xs[1]) / 2, yT + 26, 'rail', { sz: 12.5, c: C.muted, it: 1 });
      b.text(xs[1] - 14, ym + 5, 'rung', { a: 'r', sz: 12.5, c: C.muted, it: 1 });
      b.arrow(xs[3] + 26, yB + 34, xs[3] + 26, yB + 4, { c: C.accent, head: 8 });
      b.text(xs[3] + 14, yB + 38, 'start at the far end', { a: 'r', b: 1, sz: 12.5, c: C.accent });
    }
    return b.svg();
  }

  /* Four faults in the example circuit with the readings they leave at nodes A and B. */
  function faultsSvg() {
    const b = N.fig(760, 552, 'Four faults in the example circuit. R3 open: node A 9 volts, node B 0 volts. R4 open: both nodes 9 volts. R2 shorted: both nodes 0 volts with 12 milliamps from the source. R4 shorted: node A 5.14 volts, node B 0 volts.');
    const C = b.C;
    const one = (px, py, q, title, sub, a, bb, note) => {
      b.panel(px, py, 365, 261, title);
      b.text(px + 14, py + 44, sub, { a: 'l', sz: 12.5, c: C.muted });
      const g = ckt(b, px + 68, py + 100, Object.assign({ dx1: 130, dx2: 112, h: 110, lab: 'name' }, q));
      b.tag(g.xA, g.yT - 26, 'A  ' + a);
      b.tag(g.xB, g.yT - 26, 'B  ' + bb);
      b.dot(g.xB, g.yT, { r: 3.5 });
      b.text(px + 14, py + 248, note, { a: 'l', sz: 12.5 });
    };
    one(10, 10, { open: 3 }, 'R_3 open', 'R_T = 4 kΩ, I_T = 3 mA', '9 V', '0 V', 'B is cut off from A: 0 V. The break holds 9 V.');
    one(385, 10, { open: 4 }, 'R_4 open', 'R_T = 4 kΩ, I_T = 3 mA', '9 V', '9 V', 'No current in R_3, so B follows A up to 9 V.');
    one(10, 281, { short: 2 }, 'R_2 shorted', 'R_T = 1 kΩ, I_T = 12 mA', '0 V', '0 V', 'A is tied to ground: R_1 takes all 12 V.');
    one(385, 281, { short: 4 }, 'R_4 shorted', 'R_T = 1.75 kΩ, I_T = 6.86 mA', '5.14 V', '0 V', 'B is tied to ground; R_3 now pulls A down.');
    return b.svg();
  }

  EL.lesson({
    id: 'series-parallel',
    subcategory: 'dc-circuits',
    title: 'Series-parallel circuits',
    summary: 'Real circuits mix series and parallel parts. Learn to see which is which, reduce a network to one equivalent resistance, work back out to every current and node voltage, handle ladder networks, and find faults from voltage readings.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Decide which resistors in a network are in series, which are in parallel, and which are neither',
      'Reduce a series-parallel network step by step to a single equivalent resistance',
      'Work back out from the total current to every branch current and every node voltage measured from ground',
      'Solve a ladder network from the far end and recognize the halving ladder',
      'Predict the readings an open or a shorted resistor produces, and use them to locate the fault',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 6, Series-Parallel Circuits, sections 6–1 (Identifying series-parallel relationships), 6–2 (Analysis of series-parallel resistive circuits) and 6–9 (Troubleshooting)' },
      { book: 'grob', where: 'Chapter 6, Series-Parallel Circuits, sections 6–1 to 6–5 and 6–7 (Troubleshooting: opens and shorts)' },
      { book: 'terrell', where: 'Chapter 8, section 8.3 (the R-2R ladder in a D/A converter)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.12.4 Reducing a Complex Resistor Network)' },
    ],
    tags: ['series-parallel', 'equivalent resistance', 'ladder', 'node voltage', 'troubleshooting', 'open', 'short'],
    blocks: [
      {
        type: 'text',
        md:
          'In the DC circuits lessons you met [[series circuit|series]] strings, where one current flows through everything, and [[parallel circuit|parallel]] banks, where every branch sees the same voltage. Almost no useful circuit is purely one or the other. A transistor stage, a sensor interface or a battery charger is a **[[series-parallel circuit]]**: some parts in series, some in parallel, and groups of parts nested inside other groups.\n\n' +
          'The good news is that you do not need any new laws. Ohm’s law, KVL and KCL (from [Kirchhoff’s laws](#lesson-kirchhoffs-laws)) still do all the work. What you need is a **method** — a reliable way to break the network into pieces you already know how to handle, and then to put the answers back together.',
      },
      { type: 'text', md: '## Seeing series and parallel' },
      {
        type: 'text',
        md:
          'Do not judge by how a drawing *looks*. Two resistors drawn side by side are not necessarily in parallel, and two drawn in a line are not necessarily in series. Judge by the **connections**:\n\n' +
          '- Two parts are in **series** when they share one [[node]] and **nothing else** is connected to that node. Then the same current must pass through both.\n' +
          '- Two parts are in **parallel** when they are connected between the **same two nodes**. Then they must have the same voltage across them.\n' +
          '- Many pairs are **neither**. In the circuit below, $R_1$ and $R_2$ are not in series, because $R_3$ also connects to node A; and they are not in parallel, because they do not share both ends.',
      },
      {
        type: 'figure',
        svg: nodesSvg(),
        caption: 'The example circuit for this lesson, with each node in its own color: every wire of one color is one node. $R_3$ and $R_4$ are in series (only they touch node B). That pair is in parallel with $R_2$ (both run from node A to ground). The whole group is in series with $R_1$.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Name the nodes first',
        md: 'Put a letter on every junction and on ground. Every wire, however long or bent, is part of one node. Then list each resistor by the two nodes it joins — $R_1$: S–A, $R_2$: A–0, $R_3$: A–B, $R_4$: B–0. Parts with identical node pairs are in parallel; a node that appears in exactly two parts joins them in series.',
      },
      {
        type: 'figure',
        svg: redrawSvg(),
        caption: 'One circuit, two drawings. On the left $R_1$ and $R_3$ sit in a line without being in series, and $R_2$ and $R_4$ sit side by side without being in parallel. Redraw the circuit node by node and the groups show themselves.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In the example circuit, which statement is true?',
          choices: [
            '$R_1$ and $R_2$ are in series',
            '$R_2$ and $R_4$ are in parallel',
            '$R_3$ and $R_4$ are in series',
            '$R_1$ and $R_3$ are in series',
          ],
          answer: 2,
          explain: 'Node B joins only $R_3$ and $R_4$, so the same current flows through both: they are in series. $R_2$ and $R_4$ share ground but not their top ends (A and B differ), and node A has three parts on it, so $R_1$ is in series with neither $R_2$ nor $R_3$.',
        },
      },
      { type: 'text', md: '## Reduce, then work back out' },
      {
        type: 'steps',
        title: 'The method',
        items: [
          { title: 'Find the innermost group', md: 'Look for the simplest pure series or pure parallel combination — usually the part farthest from the source.' },
          { title: 'Replace it with one resistor', md: 'Series: add. Parallel: product over sum for two, or add conductances. Give the new resistor a name such as $R_{34}$.' },
          { title: 'Redraw and repeat', md: 'Each replacement makes a new series or parallel pair appear. Keep going until one [[equivalent resistance]] $R_T$ is left.' },
          { title: 'Find the total current', md: '$I_T = V_S / R_T$. This is the current the source delivers.' },
          { title: 'Work back out', md: 'Undo the reductions in reverse order. In a series part the current is known, so use $V = I R$. In a parallel part the voltage is known, so use $I = V / R$. Check each step with KVL or KCL.' },
        ],
      },
      {
        type: 'formula',
        tex: 'R_T = R_1 + R_2 \\parallel (R_3 + R_4) \\\\ R_a \\parallel R_b = \\frac{R_a \\cdot R_b}{R_a + R_b}',
        caption: 'The equivalent resistance of the example circuit, and the two-resistor parallel rule',
        where: [
          ['R_T', 'total (equivalent) resistance seen by the source, Ω'],
          ['\\parallel', 'read “in parallel with”; it is worked out before the addition, like multiplication'],
          ['R_a, R_b', 'any two resistances in parallel'],
        ],
      },
      {
        type: 'sim',
        id: 'network-reducer',
        params: { preset: 'two' },
        caption: 'The reduction, animated. Each step merges one series or parallel pair (highlighted) until only $R_T$ is left; then the animation expands the network again, filling in currents and node voltages. Use **Back** and **Next** to go at your own pace, or **New values** for fresh numbers.',
      },
      {
        type: 'example',
        title: 'Every current and voltage in the example circuit',
        problem: 'For the circuit above ($V_S$ = 12 V, $R_1$ = 1 kΩ, $R_2$ = 3 kΩ, $R_3$ = 1 kΩ, $R_4$ = 2 kΩ), find $R_T$, the total current, every resistor current and the node voltages $V_A$ and $V_B$.',
        steps: [
          '**Innermost group.** $R_3$ and $R_4$ are in series: $R_{34}$ = 1 kΩ + 2 kΩ = 3 kΩ.',
          '**Next group.** $R_{34}$ is in parallel with $R_2$: two equal 3 kΩ resistors give $R_{234}$ = 1.5 kΩ.',
          '**Total.** $R_{234}$ is in series with $R_1$: $R_T$ = 1 kΩ + 1.5 kΩ = 2.5 kΩ.',
          '**Total current.** $I_T$ = 12 V / 2.5 kΩ = 4.8 mA. It all flows through $R_1$, so $V_1$ = 4.8 mA × 1 kΩ = 4.8 V.',
          '**Back out to node A.** By KVL, $V_A$ = 12 V − 4.8 V = 7.2 V. (Or: 4.8 mA × 1.5 kΩ = 7.2 V across $R_{234}$ — the same thing.)',
          '**Parallel branches.** Both branches see 7.2 V: $I_2$ = 7.2 V / 3 kΩ = 2.4 mA and $I_{34}$ = 7.2 V / 3 kΩ = 2.4 mA. KCL check: 2.4 + 2.4 = 4.8 mA ✓.',
          '**Inside the series pair.** $V_3$ = 2.4 mA × 1 kΩ = 2.4 V and $V_4$ = 2.4 mA × 2 kΩ = 4.8 V, so $V_B$ = 4.8 V. KVL check around the branch: 2.4 + 4.8 = 7.2 V ✓.',
        ],
        answer: '$R_T$ = 2.5 kΩ, $I_T$ = 4.8 mA; $I_2$ = $I_3$ = $I_4$ = 2.4 mA; $V_A$ = 7.2 V, $V_B$ = 4.8 V',
        figure: { svg: givenSvg(), caption: 'The circuit as given. Start with the pair farthest from the source.' },
        solved: { svg: solvedSvg(),
          caption: 'Steps 1 to 3 shrink the circuit, each time replacing one group by a single resistor (blue). Step 4 goes back the other way: the total current gives the drop across $R_1$, the rest of the voltage sits at node A, and node A’s voltage gives both branch currents.' },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'In the same circuit, $R_4$ is replaced by a 6 kΩ resistor. What is the new total current $I_T$?',
          answer: 0.003871,
          unit: 'A',
          tolerance: 0.02,
          calc: [{ expr: '1e3+6e3', label: '$R_{34}$', unit: 'Ω' }, { expr: 'par(Ans,3e3)', label: 'In parallel with 3 kΩ', unit: 'Ω' }, { expr: '1e3+Ans', label: '$R_T$', unit: 'Ω' }, { expr: '12/Ans', label: '$I_T$' }],
          explain: '$R_{34}$ = 1 k + 6 k = 7 kΩ. In parallel with 3 kΩ: 7 × 3 / 10 = 2.1 kΩ. $R_T$ = 1 k + 2.1 k = 3.1 kΩ, so $I_T$ = 12 V / 3.1 kΩ ≈ 3.87 mA. (Answers within 2 % are accepted.)',
        },
      },
      { type: 'text', md: '## Node voltages measured from ground' },
      {
        type: 'text',
        md:
          'In a bigger network it is easier to describe the circuit by its **node voltages**: the voltage of each node measured from one reference node, the [[ground]]. You measure them with the black lead of the meter left on ground and the red lead moved from node to node. A resistor’s own voltage is then simply the **difference** between the node voltages at its two ends:\n\n' +
          '$$V_{R3} = V_A - V_B = 7.2\\text{ V} - 4.8\\text{ V} = 2.4\\text{ V}$$\n\n' +
          'Ground is a choice, not a property of the circuit. Had we grounded the positive terminal of the source instead, every node voltage would be 12 V lower — $V_A$ = −4.8 V, $V_B$ = −7.2 V — yet every difference, every current and every resistor voltage would be unchanged. A negative [[node voltage]] just means the node is below the reference.',
      },
      {
        type: 'figure',
        svg: groundSvg(),
        caption: 'The same circuit with the meter’s black lead on two different reference nodes. Every node voltage shifts by 12 V; the voltage across each resistor, the difference between its two ends, does not change.',
      },
      {
        type: 'table',
        head: ['Node', 'Voltage to ground', 'How we got it'],
        rows: [
          ['+ terminal', '12 V', 'the source'],
          ['A', '7.2 V', '12 V minus the 4.8 V drop across $R_1$'],
          ['B', '4.8 V', '7.2 V minus the 2.4 V drop across $R_3$ (= the voltage across $R_4$)'],
          ['ground', '0 V', 'the reference'],
        ],
        caption: 'Node voltages of the example circuit. Walking from the source toward ground, each resistor’s drop is subtracted.',
      },
      { type: 'text', md: '## Ladder networks' },
      {
        type: 'text',
        md:
          'A **[[ladder network]]** is a chain of sections, each made of a series resistor (a “rail”) followed by a shunt resistor to ground (a “rung”). Ladders appear in attenuators, in long cables modeled section by section, and in digital-to-analog converters.\n\n' +
          'The rule for a ladder is simple: **start at the far end**. The last rung and the last rail are in series; that pair is in parallel with the rung before it; that is in series with the rail before it — and so on back to the source. Then work forward again: each node voltage is the previous one minus the drop on the rail between them.',
      },
      {
        type: 'figure',
        svg: loadedSvg(),
        caption: 'Why a ladder cannot be solved one section at a time: each section loads the one before it. Alone, the first divider gives 7.5 V. With a second section (blue) connected, the rung at A has 3 kΩ more in parallel with it and node A falls to 6 V.',
      },
      {
        type: 'figure',
        svg: ladderSvg(false),
        caption: 'A three-section ladder: rails along the top, rungs down to ground. Only at the far end are two resistors plainly in series, so that is where the reduction starts.',
      },
      {
        type: 'example',
        title: 'Solving the ladder',
        problem: 'Find the total current and the node voltages A, B and C of the ladder above.',
        steps: [
          'Far end: 1 kΩ rail + 1 kΩ rung = 2 kΩ. In parallel with the 2 kΩ rung at B: 1 kΩ.',
          'Add the rail before it: 1 kΩ + 1 kΩ = 2 kΩ. In parallel with the 2 kΩ rung at A: 1 kΩ.',
          'Add the first rail: $R_T$ = 2 kΩ, so $I_T$ = 12 V / 2 kΩ = 6 mA.',
          'Forward: the first rail drops 6 mA × 1 kΩ = 6 V, so $V_A$ = 6 V.',
          'At A the current splits equally between the 2 kΩ rung and the 2 kΩ that the rest of the ladder presents: 3 mA each. The second rail drops 3 V, so $V_B$ = 3 V.',
          'Same again: 1.5 mA flows on, the last rail drops 1.5 V, and $V_C$ = 1.5 V.',
        ],
        answer: '$I_T$ = 6 mA; $V_A$ = 6 V, $V_B$ = 3 V, $V_C$ = 1.5 V',
        solved: { svg: ladderSvg(true),
          caption: 'From nodes A and B, everything to the right looks like 1 kΩ to ground (2 kΩ ∥ 2 kΩ), and the last rung is 1 kΩ too: the same as the rail feeding it. So each rail drops exactly as much as is left after it, the current splits in two at A and at B, and each node voltage is half of the one before.' },
      },
      {
        type: 'sim',
        id: 'network-reducer',
        title: 'Reducing a ladder',
        params: { preset: 'ladder' },
        caption: 'The same ladder, reduced from the far end and expanded again. Watch the node voltages appear: 6 V, 3 V, 1.5 V.',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: the R-2R ladder in a D/A converter',
        md:
          'The halving you just saw is no accident. A ladder of rails $R$ and rungs $2R$, ended with $2R$, presents exactly $R$ when you look into it from any node, so the current divides in two at every node. A **digital-to-analog converter** uses this: each bit of a binary number switches one rung between ground and the output line, and each rung carries half the current of the rung before it. The output is then proportional to the binary number — and the converter needs only two resistor values, which are easy to match on a chip. You will meet it again with the op-amp circuits that turn the current into a voltage, in [Digital-to-analog converters](#lesson-dac).',
      },
      { type: 'text', md: '## Troubleshooting: opens and shorts' },
      {
        type: 'text',
        md:
          'A resistor can fail **[[open circuit|open]]** (cracked, burned or with a broken joint: infinite resistance) or **[[short circuit|shorted]]** (bridged by a solder splash or a damaged part: almost zero resistance). Because a series-parallel circuit has groups inside groups, each fault leaves a different fingerprint on the node voltages. The table compares them for the example circuit.',
      },
      {
        type: 'table',
        head: ['Fault', '$R_T$', '$I_T$', '$V_A$', '$V_B$'],
        rows: [
          ['none (normal)', '2.5 kΩ', '4.8 mA', '7.2 V', '4.8 V'],
          ['$R_1$ open', '∞', '0', '0 V', '0 V'],
          ['$R_2$ open', '4 kΩ', '3 mA', '9 V', '6 V'],
          ['$R_3$ open', '4 kΩ', '3 mA', '9 V', '0 V'],
          ['$R_4$ open', '4 kΩ', '3 mA', '9 V', '9 V'],
          ['$R_1$ shorted', '1.5 kΩ', '8 mA', '12 V', '8 V'],
          ['$R_2$ shorted', '1 kΩ', '12 mA', '0 V', '0 V'],
          ['$R_3$ shorted', '2.2 kΩ', '5.45 mA', '6.55 V', '6.55 V'],
          ['$R_4$ shorted', '1.75 kΩ', '6.86 mA', '5.14 V', '0 V'],
        ],
        caption: 'Fault fingerprints for the example circuit ($V_S$ = 12 V). With $R_1$ open the full 12 V appears across the break. An open $R_3$ and an open $R_4$ look the same at node A; only $V_B$ tells them apart.',
      },
      {
        type: 'figure',
        svg: faultsSvg(),
        caption: 'Four of the faults in the table. An open (red cross) stops the current in its branch and collects that branch’s voltage; a short (red bridge) puts the same voltage on both of its ends. Compare the two opens: node A reads 9 V both times, and only node B tells them apart.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'An open resistor',
            md: '- Total resistance **rises**, total current falls.\n- Its own branch current stops, and the voltage that the rest of that branch used to drop now appears **across the break**: the full 12 V when $R_1$ opens, but only the 9 V at node A when $R_3$ or $R_4$ opens.\n- Parallel parts next to it get **more** voltage (the divider shifts toward them).\n- With no current in the branch, a node takes the voltage of the side it is still connected to: $V_B$ rises to 9 V (the same as $V_A$) when $R_4$ opens, but falls to 0 V when $R_3$ opens. The break lies between the last node that reads right and the first that reads wrong.',
          },
          {
            title: 'A shorted resistor',
            md: '- Total resistance **falls**, total current rises — sometimes enough to overheat another part.\n- Its own voltage drops to **zero**: the nodes at its two ends read the same.\n- Anything in parallel with it is shorted too and loses its voltage.\n- Series parts upstream take **more** voltage and dissipate more power.',
          },
        ],
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Measure safely',
        md: 'Measure **voltages** with the circuit powered, one lead on ground. Measure **resistance** only with the power **off** and, if possible, one end of the part lifted — in circuit, the ohmmeter also sees every parallel path. A shorted part can make the supply deliver far more current than normal: if something smells hot, switch off first and investigate afterward.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In the example circuit you measure $V_A$ = 9 V and $V_B$ = 6 V. Which fault fits?',
          choices: ['$R_1$ open', '$R_2$ open', '$R_4$ open', '$R_3$ shorted'],
          answer: 1,
          explain: 'With $R_2$ open only the $R_3$–$R_4$ branch is left: $R_T$ = 4 kΩ, 3 mA, $V_A$ = 9 V, and $R_3$, $R_4$ divide it into 6 V at B. An open $R_4$ gives the same 9 V at A but 9 V at B as well, because no current flows through $R_3$; an open $R_3$ leaves B at 0 V. Measuring two nodes tells these faults apart.',
        },
      },
      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'series-parallel', height: 400 }, title: 'A series-parallel network to measure',
        caption: 'Hover over any part to read its voltage, current and power. Reduce the network by hand first, then check each of your values against the readings.' },
      {
        type: 'keypoints',
        items: [
          'Judge series and parallel by **nodes**, not by the drawing: series parts share a node with nothing else on it; parallel parts share both nodes.',
          'Reduce from the part farthest from the source, redraw after each step, and name the combinations ($R_{34}$, $R_{234}$…).',
          '$I_T = V_S / R_T$; then work back out: series parts share a current ($V = IR$), parallel parts share a voltage ($I = V/R$). Check with KVL and KCL.',
          'Node voltages are measured from ground; a resistor’s voltage is the difference of the node voltages at its ends. Moving ground changes node voltages, never differences.',
          'Solve ladders from the far end. A rail-$R$ / rung-$2R$ ladder halves the voltage at each node.',
          'An open raises $R_T$ and puts the whole voltage of its branch across the break; a short lowers $R_T$ and makes the voltage across itself zero. Measure several nodes to locate a fault.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Two resistors are connected so that both ends of one go to the same two nodes as both ends of the other. They are…',
        choices: ['in series', 'in parallel', 'neither', 'in series only if they are equal'],
        answer: 1,
        explain: 'Sharing both nodes is the definition of parallel: they must have the same voltage across them.',
      },
      {
        type: 'numeric',
        q: 'A 470 Ω resistor is in series with the parallel combination of 1 kΩ and 1.5 kΩ. What is the total resistance?',
        answer: 1070,
        unit: 'Ω',
        tolerance: 0.01,
        calc: [{ expr: 'par(1e3,1.5e3)', label: '1 kΩ ∥ 1.5 kΩ', unit: 'Ω' }, { expr: 'Ans+470', label: 'Add the series 470 Ω' }],
        explain: '1 kΩ ∥ 1.5 kΩ = 1.5 / 2.5 kΩ = 600 Ω. Adding the series 470 Ω gives 1070 Ω.',
      },
      {
        type: 'order',
        q: 'Put the steps of analyzing a series-parallel circuit in order.',
        items: [
          'Label the nodes',
          'Combine the innermost series or parallel group',
          'Redraw and repeat until one resistance $R_T$ is left',
          'Calculate $I_T = V_S / R_T$',
          'Work back out to each branch current and node voltage',
        ],
        explain: 'Reduce first, find the total current, then expand the network again in reverse order.',
      },
      {
        type: 'numeric',
        q: 'In a circuit, node A is at 9.0 V and node B at 3.5 V, both measured from ground. A 2.2 kΩ resistor connects A and B. What current flows through it?',
        answer: 0.0025,
        unit: 'A',
        tolerance: 0.02,
        calc: [{ expr: '9-3.5', label: 'Voltage across the resistor', unit: 'V' }, { expr: 'Ans/2.2e3', label: 'Current' }],
        explain: 'The resistor’s voltage is the difference: 9.0 − 3.5 = 5.5 V. $I$ = 5.5 V / 2.2 kΩ = 2.5 mA, from A to B.',
      },
      {
        type: 'tf',
        q: 'If you move the ground reference to a different node, the current in every resistor changes.',
        answer: false,
        explain: 'Ground is only the reference for measuring. Node voltages shift by the same amount, so every difference — and therefore every current — stays the same.',
      },
      {
        type: 'multi',
        q: 'In the lesson’s example circuit, $R_2$ (between node A and ground) fails **open**. What happens? Select all that apply.',
        choices: ['The total current falls', '$V_A$ rises', 'The current through $R_4$ rises', 'The voltage across $R_1$ rises'],
        answer: [0, 1, 2],
        explain: '$R_T$ rises from 2.5 kΩ to 4 kΩ, so $I_T$ falls from 4.8 to 3 mA and $R_1$ drops only 3 V instead of 4.8 V. $V_A$ rises from 7.2 to 9 V, so the $R_3$–$R_4$ branch carries 3 mA instead of 2.4 mA.',
      },
      {
        type: 'match',
        q: 'Match each symptom with the most likely fault in a series-parallel circuit.',
        pairs: [
          ['0 V across a resistor that should drop several volts, and higher total current', 'that resistor is shorted'],
          ['The full supply voltage across one series resistor, no current anywhere', 'that resistor is open'],
          ['One parallel branch carries no current; the others carry more than normal', 'a resistor in that branch is open'],
          ['Two adjacent nodes read exactly the same voltage', 'the part between them is shorted (or carries no current)'],
        ],
        explain: 'Opens stop current and collect voltage; shorts pass current and lose their voltage.',
      },
      {
        type: 'mcq',
        q: 'A ladder has 1 kΩ rails and 2 kΩ rungs and is ended with a 2 kΩ resistor. Looking into the first node from the source, the rest of the ladder is…',
        choices: ['0.5 kΩ', '1 kΩ', '2 kΩ', 'it depends on the number of sections'],
        answer: 1,
        calc: [{ expr: 'par(2e3,2e3)', label: 'Far end: 2 kΩ ∥ 2 kΩ', unit: 'Ω' }, { expr: 'Ans+1e3', label: 'Add a 1 kΩ rail', unit: 'Ω' }, { expr: 'par(Ans,2e3)', label: 'In parallel with the next 2 kΩ rung', unit: 'Ω' }],
        explain: 'At the far end 2 kΩ ∥ 2 kΩ = 1 kΩ; add a 1 kΩ rail to get 2 kΩ, in parallel with the next 2 kΩ rung gives 1 kΩ again — however many sections there are.',
      },
      { type: 'gen', exercise: 'sp-equivalent-resistance' },
      { type: 'gen', exercise: 'ladder-voltage' },
    ],
  });
})();
