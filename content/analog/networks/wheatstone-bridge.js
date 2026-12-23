/* Network analysis (DC) — lesson: The Wheatstone bridge */
(function () {
  'use strict';
  const EL = window.EL;

  const N = EL.netSvg;

  /* The bridge drawn as a diamond. arms: {1, x, 2, 3} each [name, value, color]; q: {hw, hh, xs, vs: [name, value],
     vsLab: 'left', short: the source is replaced by a short, det: 'G' | 'out' | 'ends', tags: {A, B}} -> geometry */
  function diamond(b, xc, yt, arms, q) {
    const C = b.C;
    const hw = q.hw || 112;
    const hh = q.hh || 95;
    const yb = yt + 2 * hh;
    const ym = yt + hh;
    const xl = xc - hw;
    const xr = xc + hw;
    const xs = q.xs;
    if (q.short) {
      b.wire([[xc, yt], [xc, yt - 18], [xs, yt - 18], [xs, yb + 18], [xc, yb + 18], [xc, yb]], { c: C.warn, w: 3.4 });
      b.lab2(xs + 12, ym, 'short', '0 V', { c: C.warn, vc: C.warn });
    } else {
      b.wire([[xc, yt], [xc, yt - 18], [xs, yt - 18]]);
      b.wire([[xs, yb + 18], [xc, yb + 18], [xc, yb]]);
      b.cell(xs, yt - 18, yb + 18, q.vs[0], q.vs[1], { lab: q.vsLab || 'right' });
    }
    const arm = (k, x1, y1, x2, y2, sx, sy) => {
      const a = arms[k];
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      b.rl(x1, y1, x2, y2, a[0], a[1], { c: a[2], vc: a[3], w: a[2] ? 2.5 : 2.2, len: 48, at: [mx + sx * 27, my + (sy < 0 ? -18 : 16), sx < 0 ? 'r' : 'l'] });
    };
    arm(1, xc, yt, xl, ym, -1, -1);
    arm('x', xl, ym, xc, yb, -1, 1);
    arm(2, xc, yt, xr, ym, 1, -1);
    arm(3, xr, ym, xc, yb, 1, 1);
    if (q.det === 'G') {
      b.line(xl, ym, xr, ym);
      b.meter(xc, ym, 'G', { r: 15 });
    } else if (q.det) {
      b.line(xl, ym, xc - 36, ym);
      b.line(xc + 36, ym, xr, ym);
      b.term(xc - 36, ym);
      b.term(xc + 36, ym);
    }
    [[xc, yt], [xc, yb], [xl, ym], [xr, ym]].forEach(([x, y]) => b.dot(x, y));
    if (q.tags) {
      const wa = b.tw(q.tags.A, 12.5, 1) + 16;
      const wb = b.tw(q.tags.B, 12.5, 1) + 16;
      b.tag(xl - wa / 2 - 8, ym, q.tags.A);
      b.tag(xr + wb / 2 + 8, ym, q.tags.B);
    } else if (q.det === 'ends') {
      b.text(xc - 36, ym - 13, 'A', { b: 1, sz: 15, c: C.field });
      b.text(xc + 36, ym - 13, 'B', { b: 1, sz: 15, c: C.field });
    } else {
      b.text(xl - 5, ym - 12, 'A', { a: 'r', b: 1, sz: 15, c: C.field });
      b.text(xr + 5, ym - 12, 'B', { a: 'l', b: 1, sz: 15, c: C.field });
    }
    return { xc, xl, xr, yt, yb, ym };
  }

  /* The same bridge drawn as two dividers side by side. arms as above; q: {dxA, dxB, h, vs, det: 'G'} -> geometry */
  function dividers(b, xs, yT, arms, q) {
    const C = b.C;
    const xA = xs + q.dxA;
    const xB = xA + q.dxB;
    const yB = yT + q.h;
    const ym = (yT + yB) / 2;
    b.wire([[xs, yT], [xB, yT]]);
    b.wire([[xs, yB], [xB, yB]]);
    b.cell(xs, yT, yB, '', '', { lab: 'none' });
    b.text(xs, yT - 12, q.vs, { b: 1, sz: 14.5 });
    const arm = (k, x, y1, y2, lab) => {
      const a = arms[k];
      b.rl(x, y1, x, y2, a[0], a[1], { c: a[2], vc: a[3], w: a[2] ? 2.5 : 2.2, len: 44, lab });
    };
    arm(1, xA, yT, ym, 'left');
    arm('x', xA, ym, yB, 'left');
    arm(2, xB, yT, ym);
    arm(3, xB, ym, yB);
    if (q.det === 'G') {
      b.line(xA, ym, xB, ym);
      b.meter((xA + xB) / 2, ym, 'G', { r: 14 });
    }
    [[xA, yT], [xA, yB], [xA, ym], [xB, ym]].forEach(([x, y]) => b.dot(x, y));
    return { xs, xA, xB, yT, yB, ym, xg: (xA + xB) / 2 };
  }

  const MEASURE = { 1: ['R_1', 'ratio arm'], x: ['R_x', 'unknown', N.C.analog], 2: ['R_2', 'ratio arm'], 3: ['R_3', 'decade box', N.C.accent] };

  /* The measuring bridge as a diamond and as two dividers. */
  function twoViewsSvg() {
    const b = N.fig(760, 330, 'A Wheatstone bridge drawn two ways. As a diamond: R1 and Rx on the left, R2 and R3 on the right, a galvanometer between nodes A and B. As two voltage dividers across one source: R1 over Rx with node A in the middle, R2 over R3 with node B in the middle, and the galvanometer joining A and B.');
    const C = b.C;
    b.panel(10, 10, 365, 310, 'Drawn as a diamond');
    b.panel(385, 10, 365, 310, 'The same circuit as two dividers');
    diamond(b, 218, 76, MEASURE, { xs: 42, vs: ['V_S', ''], det: 'G' });
    const g = dividers(b, 435, 86, MEASURE, { dxA: 90, dxB: 130, h: 190, vs: 'V_S', det: 'G' });
    b.text(g.xA + 10, g.ym - 10, 'A', { a: 'l', b: 1, sz: 15, c: C.field });
    b.text(g.xB - 10, g.ym - 10, 'B', { a: 'r', b: 1, sz: 15, c: C.field });
    return b.svg();
  }

  /* A balanced bridge and the same bridge with R3 too small, as dividers with their node voltages. */
  function balanceSvg() {
    const b = N.fig(760, 326, 'Two bridges on 10 volts with R1 of 1 kilohm over Rx of 2 kilohms. With R2 of 5 kilohms over R3 of 10 kilohms both nodes sit at 6.67 volts and the galvanometer carries no current. With R3 reduced to 8 kilohms node B falls to 6.15 volts and current flows from A to B.');
    const C = b.C;
    const one = (px, title, r3, lines) => {
      b.panel(px, 10, 365, 306, title);
      const arms = { 1: ['R_1', '1 kΩ'], x: ['R_x', '2 kΩ', C.analog], 2: ['R_2', '5 kΩ'], 3: ['R_3', r3 + ' kΩ', C.accent] };
      const g = dividers(b, px + 44, 78, arms, { dxA: 76, dxB: 180, h: 160, vs: '10 V', det: 'G' });
      const vb = (10 * r3) / (5 + r3);
      b.tag(g.xA + 46, g.ym - 27, ((10 * 2) / 3).toFixed(2) + ' V');
      b.tag(g.xB - 46, g.ym - 27, vb.toFixed(2) + ' V');
      b.text(g.xA + 10, g.ym + 19, 'A', { a: 'l', b: 1, sz: 15, c: C.field });
      b.text(g.xB - 10, g.ym + 19, 'B', { a: 'r', b: 1, sz: 15, c: C.field });
      if (r3 === 10) b.text(g.xg, g.ym + 32, 'no current', { b: 1, sz: 12.5, c: C.good });
      else {
        b.cur(g.xg + 40, g.ym, 'r', '');
        b.cur(g.xg - 40, g.ym, 'r', '');
        b.text(g.xg, g.ym + 32, 'current A → B', { b: 1, sz: 12.5, c: C.analog });
      }
      b.note(px + 182, 274, lines, { a: 'm', c: C.ink, lh: 18 });
    };
    one(10, 'Balanced', 10, ['R_x / R_1 = 2 and R_3 / R_2 = 2: the same ratio,', 'so the same voltage at A and at B']);
    one(385, 'R_3 too small', 8, ['R_3 / R_2 = 1.6: the right divider gives less,', 'so B sits below A']);
    return b.svg();
  }

  /* The first worked example as given: ratio arms, the decade box at balance, the unknown. */
  function measureSvg() {
    const b = N.fig(520, 316, 'A balanced bridge: ratio arms R1 of 100 ohms and R2 of 1 kilohm, the decade box R3 at 3,476 ohms, the unknown Rx, and the galvanometer reading zero');
    const C = b.C;
    const g = diamond(b, 268, 62, { 1: ['R_1', '100 Ω'], x: ['R_x', '?', C.analog, C.analog], 2: ['R_2', '1 kΩ'], 3: ['R_3', '3,476 Ω', C.accent] }, { hw: 120, xs: 76, vs: ['V_S', ''], det: 'G' });
    b.text(g.xc, g.ym + 34, 'reads zero', { b: 1, sz: 12.5, c: C.good });
    return b.svg();
  }

  /* Output of a bridge of four 1 kΩ arms on 5 V against the change of one arm: exact curve and the straight-line formula. */
  function sensSvg() {
    const VS = 5000; // mV
    const exact = (pc) => (VS * (pc / 100)) / (2 * (2 + pc / 100));
    const lin = (pc) => (VS * (pc / 100)) / 4;
    const b = N.fig(760, 350, 'Output voltage of a bridge with four 1 kilohm arms on 5 volts against the change of one arm from minus 20 to plus 20 percent. The exact curve follows the straight line V S times delta R over 4 R closely for small changes and bends away for large ones: at plus 10 percent it gives 119 millivolts where the line gives 125.');
    const C = b.C;
    const P = b.plot({ x: 84, y: 44, w: 360, h: 240, x0: -20, x1: 20, y0: -300, y1: 300 });
    b.box(P.X(-1), 44, P.X(1) - P.X(-1), 240, { r: 0, c: C.accent, fill: C.accent, op: 0.14, w: 0 });
    const sgn = (v, u) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + (u || '');
    P.xticks([-20, -10, 0, 10, 20], (v) => sgn(v, ' %'));
    P.yticks([-300, -200, -100, 0, 100, 200, 300], (v) => sgn(v));
    P.axes();
    b.line(P.X(-20), P.Y(0), P.X(20), P.Y(0), { c: C.muted, w: 1.2 });
    b.line(P.X(0), P.Y(-300), P.X(0), P.Y(300), { c: C.muted, w: 1.2 });
    P.curve(lin, -20, 20, { c: C.muted, w: 2, dash: '6 5', n: 2 });
    P.curve(exact, -20, 20, { w: 2.6 });
    [-10, 10].forEach((pc) => b.dot(P.X(pc), P.Y(exact(pc)), { r: 4.5, c: C.accent }));
    b.text(444, 324, 'change of one arm, ΔR / R', { a: 'r', sz: 12.5, c: C.muted });
    b.text(50, 28, 'V_{out} (mV)', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(1) + 8, 62, 'sensors stay in this band', { a: 'l', sz: 12.5, c: C.accent });
    const x1 = 478;
    b.text(x1, 62, 'V_S = 5 V, four 1 kΩ arms', { a: 'l', b: 1, sz: 13.5 });
    b.line(x1, 88, x1 + 30, 88, { c: C.accent, w: 2.6 });
    b.text(x1 + 40, 92, 'exact output', { a: 'l', sz: 13 });
    b.line(x1, 112, x1 + 30, 112, { c: C.muted, w: 2, dash: '6 5' });
    b.text(x1 + 40, 116, 'the line V_S ΔR / 4R', { a: 'l', sz: 13 });
    const cols = [x1, x1 + 190, x1 + 262];
    b.text(cols[0], 158, 'one arm rises by', { a: 'l', b: 1, sz: 12.5 });
    b.text(cols[1], 158, 'exact', { a: 'r', b: 1, sz: 12.5, c: C.accent });
    b.text(cols[2], 158, 'line', { a: 'r', b: 1, sz: 12.5, c: C.muted });
    b.line(x1, 167, x1 + 262, 167, { c: C.line, w: 1.2 });
    const mv = (v) => (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0)) + ' mV';
    [0.1, 1, 10, 20].forEach((pc, n) => {
      const y = 190 + 26 * n;
      b.text(cols[0], y, pc * 10 + ' Ω  (' + pc + ' %)', { a: 'l', sz: 13 });
      b.text(cols[1], y, mv(exact(pc)), { a: 'r', sz: 13, c: C.accent });
      b.text(cols[2], y, mv(lin(pc)), { a: 'r', sz: 13, c: C.muted });
    });
    return b.svg();
  }

  /* A foil strain gauge, and where it sits in a quarter bridge. */
  function gaugeSvg() {
    const b = N.fig(760, 330, 'A foil strain gauge: a zig-zag of thin metal foil on a backing with two solder tabs, stretched along its long lines. Beside it a quarter bridge: the gauge of resistance R plus delta R in one arm, three fixed resistors R in the others, and the output voltage taken between nodes A and B.');
    const C = b.C;
    b.panel(10, 10, 330, 310, 'A foil strain gauge');
    b.box(70, 76, 216, 140, { r: 8, c: C.muted, fill: C.panel, w: 1.4 });
    const xa = 122;
    const xb = 262;
    const pts = [[96, 94], [xa, 94]];
    for (let k = 0; k < 8; k++) {
      const y = 94 + 15 * k;
      pts.push(k % 2 ? [xb, y] : [xa, y], k % 2 ? [xa, y] : [xb, y]);
    }
    pts.push([96, 199]);
    const cu = 'var(--c-copper)';
    b.wire(pts, { c: cu, w: 3 });
    [94, 199].forEach((y) => {
      b.box(84, y - 9, 22, 18, { r: 3, c: cu, fill: cu, w: 1.2 });
      b.line(84, y, 36, y, { c: C.ink, w: 2 });
    });
    b.text(36, 152, 'leads', { a: 'l', sz: 12.5, c: C.muted });
    b.line(232, 132, 300, 60, { c: C.muted, w: 1.2 });
    b.text(318, 54, 'foil grid', { a: 'r', sz: 12.5, b: 1 });
    b.arrow(150, 240, 84, 240, { c: C.analog, head: 9, w: 2.2 });
    b.arrow(206, 240, 272, 240, { c: C.analog, head: 9, w: 2.2 });
    b.text(178, 245, 'strain', { b: 1, sz: 13, c: C.analog });
    b.note(175, 276, ['Stretched along its lines the foil gets', 'longer and thinner: its resistance rises.'], { a: 'm', c: C.ink });
    b.panel(350, 10, 400, 310, 'One gauge in a bridge: a quarter bridge');
    const g = diamond(b, 580, 76, { 1: ['R_1', 'R'], x: ['gauge', 'R + ΔR', C.warn], 2: ['R_2', 'R'], 3: ['R_3', 'R'] }, { xs: 406, vs: ['V_S', ''], vsLab: 'left', det: 'out' });
    b.text(g.xc, g.ym + 5, 'V_{out}', { b: 1, sz: 14, c: C.field });
    b.text(g.xc - 36, g.ym - 12, '+', { b: 1, sz: 14, c: C.pos });
    b.text(g.xc + 36, g.ym - 12, '−', { b: 1, sz: 14, c: C.muted });
    return b.svg();
  }

  /* The strain-gauge example solved. */
  function strainSolvedSvg() {
    const va = (10 * 350.35) / 700.35;
    const b = N.fig(660, 316, 'The quarter bridge of the example on 10 volts: the gauge at 350.35 ohms lifts node A to 5.0025 volts while node B stays at 5 volts, so the output is 2.499 millivolts');
    const C = b.C;
    const g = diamond(b, 336, 62, { 1: ['R_1', '350 Ω'], x: ['gauge', '350.35 Ω', C.warn], 2: ['R_2', '350 Ω'], 3: ['R_3', '350 Ω'] }, { hw: 116, xs: 66, vs: ['V_S', '10 V'], vsLab: 'left', det: 'out', tags: { A: 'A  ' + va.toFixed(4) + ' V', B: 'B  5.0000 V' } });
    b.text(g.xc, g.ym - 4, 'V_{out}', { b: 1, sz: 13, c: C.field });
    b.text(g.xc, g.ym + 14, ((va - 5) * 1000).toFixed(3) + ' mV', { b: 1, sz: 12.5, c: C.field });
    return b.svg();
  }

  /* What the detector sees with the source shorted: the diamond, and the same four resistors redrawn. vals adds the example's numbers. */
  function pairs(b, x0, ym, vals) {
    const C = b.C;
    const xs = [x0 + 34, x0 + 138, x0 + 166, x0 + 270];
    const dy = 34;
    b.term(x0, ym);
    b.term(xs[3] + 34, ym);
    b.line(x0 + 4.5, ym, xs[0], ym);
    b.line(xs[3], ym, xs[3] + 29.5, ym);
    b.line(xs[1], ym, xs[2], ym, { c: C.warn, w: 3.4 });
    [[xs[0], xs[1], 'R_1', 'R_x', C.analog], [xs[2], xs[3], 'R_2', 'R_3', C.accent]].forEach(([xa, xb, top, bot, c], k) => {
      b.wire([[xa, ym - dy], [xa, ym + dy]]);
      b.wire([[xb, ym - dy], [xb, ym + dy]]);
      b.rl(xa, ym - dy, xb, ym - dy, top, vals ? vals[2 * k] : '', { c, lab: vals ? 'line' : 'up', len: 46, w: 2.5 });
      b.rl(xa, ym + dy, xb, ym + dy, bot, vals ? vals[2 * k + 1] : '', { c, lab: 'down', len: 46, w: 2.5 });
      b.dot(xa, ym);
      b.dot(xb, ym);
    });
    b.text(x0, ym - 13, 'A', { b: 1, sz: 15, c: C.field });
    b.text(xs[3] + 34, ym - 13, 'B', { b: 1, sz: 15, c: C.field });
    return xs;
  }
  function foldSvg() {
    const b = N.fig(760, 330, 'The bridge with the detector removed and the source replaced by a short, which joins the top and the bottom corner. Redrawn from terminals A and B: R1 in parallel with Rx, then R2 in parallel with R3, the two pairs in series.');
    const C = b.C;
    b.panel(10, 10, 365, 310, 'Detector removed, source shorted');
    b.panel(385, 10, 365, 310, 'Redrawn from A and B');
    diamond(b, 222, 76, { 1: ['R_1', '', C.analog], x: ['R_x', '', C.analog], 2: ['R_2', '', C.accent], 3: ['R_3', '', C.accent] }, { xs: 50, short: true, det: 'ends' });
    const xs = pairs(b, 400, 150);
    b.text((xs[1] + xs[2]) / 2, 244, 'top and bottom corners,', { sz: 12.5, c: C.warn, b: 1 });
    b.text((xs[1] + xs[2]) / 2, 261, 'joined by the short', { sz: 12.5, c: C.warn, b: 1 });
    b.line((xs[1] + xs[2]) / 2, 228, (xs[1] + xs[2]) / 2, 158, { c: C.warn, w: 1.2 });
    b.text(567, 298, 'R_{TH} = R_1 ∥ R_x + R_2 ∥ R_3', { b: 1, sz: 14, c: C.ink });
    return b.svg();
  }

  /* The galvanometer example: as given, or its Thevenin equivalent with the detector reconnected. */
  function galvoSvg(solved) {
    const arms = { 1: ['R_1', '1 kΩ'], x: ['R_x', '1.1 kΩ', N.C.analog], 2: ['R_2', '1 kΩ'], 3: ['R_3', '1 kΩ'] };
    if (!solved) {
      const b = N.fig(520, 322, 'An unbalanced bridge on 10 volts: R1, R2 and R3 of 1 kilohm, Rx of 1.1 kilohms, and a 100 ohm galvanometer between nodes A and B');
      const g = diamond(b, 268, 62, arms, { hw: 120, xs: 76, vs: ['V_S', '10 V'], vsLab: 'left', det: 'G' });
      b.text(g.xc, g.ym + 34, 'R_G = 100 Ω', { b: 1, sz: 12.5, c: b.C.accent });
      return b.svg();
    }
    const va = (10 * 1.1) / 2.1;
    const vth = va - 5;
    const rth = (1000 * 1100) / 2100 + 500;
    const ig = (vth / (rth + 100)) * 1e6;
    const num = (v) => v.toFixed(1).replace(/^(\d)(\d{3})/, '$1,$2');
    const b = N.fig(760, 446, 'The bridge Thevenized. With the detector removed, node A is at 5.238 volts and node B at 5 volts: 0.238 volts between them. With the source shorted, 523.8 ohms plus 500 ohms gives 1,023.8 ohms. On that equivalent the 100 ohm galvanometer carries 212 microamps.');
    const C = b.C;
    const head = (px, py, w, h, n, title, sub) => {
      b.panel(px, py, w, h);
      b.step(px + 24, py + 20, n);
      b.text(px + 42, py + 25, title, { a: 'l', b: 1, sz: 13.5 });
      if (sub) b.text(px + 14, py + 50, sub, { a: 'l', sz: 12.5, c: C.muted });
    };
    head(10, 10, 365, 250, 1, 'Detector removed: V_{TH}', 'V_A − V_B = ' + va.toFixed(3) + ' V − 5 V = ' + vth.toFixed(3) + ' V');
    const g = dividers(b, 46, 100, arms, { dxA: 80, dxB: 190, h: 140, vs: '10 V' });
    b.line(g.xA, g.ym, g.xA + 14, g.ym, { c: C.field, w: 1.4 });
    b.line(g.xB - 18, g.ym, g.xB, g.ym, { c: C.field, w: 1.4 });
    b.tag(g.xA + 56, g.ym, 'A  ' + va.toFixed(3) + ' V');
    b.tag(g.xB - 46, g.ym, 'B  5 V');
    head(385, 10, 365, 250, 2, 'Source shorted: R_{TH}', '1 kΩ ∥ 1.1 kΩ + 1 kΩ ∥ 1 kΩ = ' + num(rth) + ' Ω');
    const xs = pairs(b, 414, 148, ['1 kΩ', '1.1 kΩ', '1 kΩ', '1 kΩ']);
    b.text((xs[0] + xs[1]) / 2, 242, ((1000 * 1100) / 2100).toFixed(1) + ' Ω', { b: 1, sz: 13 });
    b.text((xs[1] + xs[2]) / 2, 242, '+', { b: 1, sz: 13, c: C.muted });
    b.text((xs[2] + xs[3]) / 2, 242, '500 Ω', { b: 1, sz: 13 });
    head(10, 270, 740, 166, 3, 'The detector on the equivalent');
    const yT = 342;
    const yB = 398;
    b.cell(130, yT, yB, 'V_{TH}', vth.toFixed(3) + ' V', { c: C.accent });
    b.rl(130, yT, 330, yT, 'R_{TH}', num(rth) + ' Ω', { lab: 'line', c: C.accent, w: 2.4 });
    b.wire([[130, yB], [430, yB], [430, yT + 43]]);
    b.wire([[330, yT], [430, yT], [430, yT + 13]]);
    b.meter(430, (yT + yB) / 2, 'G', { r: 15 });
    b.lab2(454, (yT + yB) / 2, 'R_G', '100 Ω');
    b.term(330, yT);
    b.term(330, yB);
    b.text(330, yT - 13, 'A', { b: 1, sz: 15, c: C.field });
    b.text(330, yB + 24, 'B', { b: 1, sz: 15, c: C.field });
    b.cur(380, yT, 'r', 'I_G');
    b.note(500, 340, ['I_G = ' + vth.toFixed(3) + ' V / (' + num(rth) + ' Ω + 100 Ω)', '= ' + ig.toFixed(0) + ' µA, from A to B'], { c: C.good, b: 1, sz: 13, lh: 20 });
    b.text(500, 396, 'more than 4 times the 50 µA full scale', { a: 'l', sz: 12.5, c: C.bad, b: 1 });
    return b.svg();
  }

  EL.lesson({
    id: 'wheatstone-bridge',
    subcategory: 'dc-circuits',
    title: 'The Wheatstone bridge',
    summary: 'Two voltage dividers side by side and a sensitive detector between them. Balance the bridge to measure an unknown resistance precisely, then use the unbalanced bridge to turn the tiny resistance changes of strain gauges and thermistors into a voltage.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Explain the bridge as two voltage dividers and find its output voltage $V_A - V_B$',
      'Derive and use the balance condition $R_x = R_3 \\cdot R_1/R_2$',
      'Choose a ratio and use a decade box and galvanometer to balance a bridge',
      'Estimate the output of a slightly unbalanced bridge, including a strain-gauge quarter bridge',
      'Find the Thevenin equivalent a bridge presents to its detector',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 6, sections 6–5 (The Wheatstone bridge, including the unbalanced bridge and strain gauges) and 6–6 (Thevenizing a bridge circuit)' },
      { book: 'grob', where: 'Chapter 6, section 6–6 (The Wheatstone bridge); Chapter 10, section 10–4 (Thevenizing a bridge circuit)' },
    ],
    tags: ['wheatstone bridge', 'balanced bridge', 'galvanometer', 'null method', 'strain gauge', 'thermistor', 'decade box'],
    blocks: [
      {
        type: 'text',
        md:
          'How would you measure a resistor to four significant figures? An ordinary ohmmeter reads perhaps ±1 %. The **[[Wheatstone bridge]]**, popularized by Charles Wheatstone in the 1840s, does far better with a clever trick: instead of *reading* a value off a meter, it **compares** the unknown with accurate standard resistors, and the meter only has to say “zero” or “not zero”. That is called a **null method**, and it is the reason the bridge is still the heart of precision resistance measurement and of most strain, pressure and weight sensors.',
      },
      { type: 'text', md: '## Two dividers side by side' },
      {
        type: 'figure',
        svg: twoViewsSvg(),
        caption: 'The bridge used in this lesson, drawn in the usual diamond shape and again with the same parts stood upright. $R_1$ and $R_x$ form a divider whose middle is node A; $R_2$ and $R_3$ form a second divider with middle B. The [[galvanometer]] G compares the two.',
      },
      {
        type: 'text',
        md:
          'Look past the diamond shape: the bridge is just **two [[voltage divider|voltage dividers]] connected across the same source**. The left divider ($R_1$ over $R_x$) sets node A, the right divider ($R_2$ over $R_3$) sets node B. The detector sits between A and B and responds to their **difference**:',
      },
      {
        type: 'formula',
        tex: 'V_A = V_S \\cdot \\frac{R_x}{R_1 + R_x} \\\\ V_B = V_S \\cdot \\frac{R_3}{R_2 + R_3} \\\\ V_{out} = V_A - V_B',
        caption: 'Node voltages and output of an unloaded bridge',
        where: [
          ['V_A, V_B', 'node voltages measured from the bottom of the bridge'],
          ['V_{out}', 'output voltage across the detector terminals (with no detector current)'],
          ['R_1, R_2', 'the ratio arms; $R_3$ is the adjustable arm; $R_x$ is the unknown'],
        ],
      },
      { type: 'text', md: '## Balance' },
      {
        type: 'text',
        md:
          'The bridge is **balanced** when $V_A = V_B$. Then there is no voltage across the detector and no current through it — the galvanometer needle sits on zero. Setting the two divider fractions equal and cross-multiplying gives the **[[balanced bridge|balance condition]]**:',
      },
      {
        type: 'formula',
        tex: '\\frac{R_x}{R_1} = \\frac{R_3}{R_2} \\\\ R_x = R_3 \\cdot \\frac{R_1}{R_2}',
        caption: 'Balance condition of the Wheatstone bridge',
        where: [
          ['R_1/R_2', 'the ratio (or multiplier), usually a switch with steps of 0.01, 0.1, 1, 10, 100'],
          ['R_3', 'the reading of the adjustable standard (a decade box) at balance'],
        ],
      },
      {
        type: 'figure',
        svg: balanceSvg(),
        caption: 'Balance is about ratios, not values: the right divider uses five times the resistance of the left one and still gives the same voltage. Make $R_3$ too small and node B sinks below node A, so current flows through the galvanometer from A to B; too large and it flows the other way.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Why balance is so powerful',
        md: 'The balance condition contains **no $V_S$ and no detector resistance**. A drifting supply or an uncalibrated meter does not matter: at balance there is no current in the detector, so it cannot load anything. The accuracy depends only on $R_1$, $R_2$ and $R_3$ — and precision resistors are far easier to make than precision meters. An easy way to remember the condition: the **products of opposite arms are equal**, $R_x R_2 = R_1 R_3$.',
      },
      {
        type: 'example',
        title: 'Measuring an unknown',
        problem: 'A bridge has ratio arms $R_1$ = 100 Ω and $R_2$ = 1 kΩ. It balances with the decade box at 3,476 Ω. What is $R_x$, and why was this ratio a good choice?',
        steps: [
          'Ratio: $R_1/R_2$ = 100 Ω / 1 kΩ = 0.1.',
          '$R_x$ = 3,476 Ω × 0.1 = **347.6 Ω**.',
          'With a ratio of 1 the decade box would have balanced near 348 Ω, using only three of its four decades. The 0.1 ratio makes $R_3$ ten times larger and adds a significant figure.',
          'Check the arithmetic the other way: $R_x R_2$ = 347.6 × 1000 = 347,600, and $R_1 R_3$ = 100 × 3476 = 347,600 ✓.',
        ],
        answer: '$R_x$ = 347.6 Ω',
        figure: { svg: measureSvg(), caption: 'The bridge at balance, with the decade box reading 3,476 Ω.' },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A bridge balances with $R_1$ = 10 kΩ, $R_2$ = 1 kΩ and the decade box $R_3$ at 1,562 Ω. What is the unknown $R_x$?',
          answer: 15620,
          unit: 'Ω',
          tolerance: 0.001,
          calc: '1562*10e3/1e3',
          explain: '$R_x = R_3 R_1/R_2$ = 1,562 Ω × 10 = 15,620 Ω = 15.62 kΩ.',
        },
      },
      {
        type: 'steps',
        title: 'Balancing a bridge on the bench',
        items: [
          { title: 'Estimate the unknown', md: 'A quick ohmmeter reading tells you roughly where you are.' },
          { title: 'Choose the ratio', md: 'Pick $R_1/R_2$ so that $R_x$ divided by the ratio lands between 1,000 and 9,999 Ω on the decade box: all four decades in use.' },
          { title: 'Protect the galvanometer', md: 'Switch the **shunt** in. Far from balance the detector current can be many times full scale.' },
          { title: 'Coarse to fine', md: 'Set the ×1000 decade for the smallest deflection, then ×100, ×10, ×1. Needle to one side means $R_3$ is too small, to the other side too large.' },
          { title: 'Remove the shunt and finish', md: 'Near balance, take the shunt out for full sensitivity and touch up the last decade. Then $R_x = R_3 \\cdot R_1/R_2$.' },
        ],
      },
      {
        type: 'sim',
        id: 'wheatstone-bridge',
        params: { mode: 'unknown', unknown: 'B', ratio: 1, R3: 2000, Vs: 5, shunt: true },
        caption: 'A bench bridge with a four-decade box. Balance unknown B: start with the shunt in and the ×1000 decade, watch which way the needle swings, and work down the decades. Then try unknowns C and D — they need a different ratio — and the mystery resistor.',
      },
      { type: 'text', md: '## Sensitivity' },
      {
        type: 'text',
        md:
          'Near balance, how much does the output change when $R_x$ changes a little? For a bridge with all four arms close to the same value $R$, a small change $\\Delta R$ in one arm gives an output of about',
      },
      {
        type: 'formula',
        tex: 'V_{out} \\approx V_S \\cdot \\frac{\\Delta R}{4 R}',
        caption: 'Output of a nearly balanced bridge with four equal arms (one arm changed by ΔR)',
        where: [
          ['\\Delta R', 'the small change of one arm, with $\\Delta R \\ll R$'],
          ['R', 'the nominal value of every arm'],
        ],
      },
      {
        type: 'figure',
        svg: sensSvg(),
        caption: 'The output of a bridge of four 1 kΩ arms on 5 V as one arm changes. Close to balance the exact curve and the straight-line formula cannot be told apart; by a 10 % change the formula is already 5 % too high, and the curve bends more for a falling resistance than for a rising one.',
      },
      {
        type: 'text',
        md:
          'With 1 kΩ arms and 5 V, a 1 Ω step (0.1 %) gives only 1.25 mV. That is why the detector must be **sensitive** rather than accurate, and why a higher supply voltage helps — up to the point where the current starts to heat the resistors. A galvanometer reading microamperes, or an electronic null detector, makes such small differences visible.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Watch the power in each arm',
        md: 'A low-value unknown with a low ratio arm takes a lot of current: 10 Ω in series with 82 Ω across 12 V passes 130 mA and puts about 1.4 W into the 82 Ω resistor. A small resistor gets hot, its value drifts while you measure, and it may be damaged. Keep $V_S$ low for low resistances, and never exceed the rated current of a sensor — strain gauges are typically run from only a few volts.',
      },
      { type: 'text', md: '## The unbalanced bridge: sensors' },
      {
        type: 'text',
        md:
          'Turn the idea around: balance the bridge once, then let one arm be a **sensor** whose resistance changes. The output voltage now measures the change, and because the bridge starts at zero, a very small change gives a clean signal that is not buried under a large steady voltage.\n\n' +
          'A **[[strain gauge]]** is a fine metal-foil zig-zag glued to a beam or a diaphragm. When the part stretches, the foil gets longer and thinner and its resistance rises in proportion to the strain $\\varepsilon$ (the fractional change in length; 1 µε = $10^{-6}$):',
      },
      {
        type: 'formula',
        tex: '\\frac{\\Delta R}{R} = GF \\cdot \\varepsilon \\\\ V_{out} \\approx V_S \\cdot \\frac{GF \\cdot \\varepsilon}{4}',
        caption: 'Strain-gauge resistance change, and the output of a quarter bridge (one active gauge)',
        where: [
          ['GF', '[[gauge factor]], about 2 for metal-foil gauges'],
          ['\\varepsilon', 'strain, dimensionless (often given in µε)'],
          ['V_S', 'bridge supply (excitation) voltage'],
        ],
      },
      {
        type: 'figure',
        svg: gaugeSvg(),
        caption: 'A strain gauge and its place in a quarter bridge: one active gauge and three fixed resistors of the same nominal value $R$. At zero strain all four arms are equal and the output is zero.',
      },
      {
        type: 'example',
        title: 'A strain-gauge quarter bridge',
        problem: 'A 350 Ω gauge with a gauge factor of 2.0 forms a quarter bridge with three 350 Ω resistors and a 10 V supply. The beam is strained by 500 µε. Find the gauge resistance and the output voltage.',
        steps: [
          '$\\Delta R$ = 350 Ω × 2.0 × 500 × 10⁻⁶ = 0.35 Ω, so the gauge reads **350.35 Ω**.',
          'Exact: $V_A$ = 10 V × 350.35 / 700.35 = 5.002499 V; $V_B$ = 5 V; $V_{out}$ = **2.499 mV**.',
          'Quick formula: 10 V × 2.0 × 500 × 10⁻⁶ / 4 = 2.500 mV — within 0.05 %.',
          'A 0.1 % change of resistance gives a few millivolts. In practice an **instrumentation amplifier** raises it to volts for a converter or a display (see [Instrumentation, log and special amplifiers](#lesson-instrumentation-amps)).',
        ],
        answer: 'Gauge 350.35 Ω; $V_{out}$ ≈ 2.50 mV',
        solved: { svg: strainSolvedSvg(),
          caption: 'A change of one part in a thousand moves node A by 2.5 mV out of 5 V. Measured from ground it would be lost in the 5 V; measured against node B it is the whole signal.' },
      },
      {
        type: 'sim',
        id: 'wheatstone-bridge',
        title: 'Strain gauge and thermistor bridges',
        params: { mode: 'strain', strain: 500, Vs: 10, detector: 'mV' },
        caption: 'Drag the strain and compare the exact output (solid) with the $V_S \\cdot GF \\cdot \\varepsilon/4$ line (dashed): almost the same. Then switch to **Thermistor**: an NTC thermistor changes by several percent per degree, so the output is large — and clearly curved.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A quarter bridge with a gauge factor of 2.1 is run from 5 V. The output is 1.05 mV. What is the strain, in microstrain (µε)?',
          answer: 400,
          unit: 'µε',
          tolerance: 0.01,
          calc: [{ expr: '4*1.05e-3/(5*2.1)', label: 'Strain ε' }, { expr: 'Ans*1e6', label: 'In microstrain' }],
          explain: '$\\varepsilon = 4 V_{out} / (V_S \\cdot GF)$ = 4 × 1.05 mV / (5 V × 2.1) = 4.2 mV / 10.5 V = 4 × 10⁻⁴ = 400 µε.',
        },
      },
      {
        type: 'reveal',
        title: 'Dig deeper: temperature compensation, half and full bridges, thermistors',
        md:
          '- **Temperature.** A gauge’s resistance also changes with temperature, which would look like strain. Put an identical, unstrained “dummy” gauge in the arm **next to** the active one ($R_1$ here). Both change equally with temperature, node A does not move, and only strain shows.\n' +
          '- **Half and full bridges.** Two active gauges, one stretched and one compressed (top and bottom of a bending beam), double the output. Four active gauges — a full bridge — give four times the quarter-bridge output and good temperature cancellation. Load cells in kitchen and industrial scales use full bridges.\n' +
          '- **Thermistors.** A [[thermistor]] in one arm makes a temperature bridge: balanced at the set temperature, with the sign of $V_{out}$ saying “too hot” or “too cold”. A comparator on the output makes a thermostat. Because an NTC thermistor’s resistance falls roughly exponentially with temperature, the output is not proportional to temperature away from the balance point.\n' +
          '- **Very small resistances.** Below about 1 Ω the resistance of the leads and contacts spoils the measurement; the Kelvin double bridge (and four-wire measurement) avoids it.',
      },
      { type: 'text', md: '## What the detector sees: the Thevenin view' },
      {
        type: 'text',
        md:
          'How much current actually flows in the galvanometer of an unbalanced bridge? The detector connects to A and B, so [[Thevenin’s theorem]] (from [Thevenin’s and Norton’s theorems](#lesson-thevenin-norton)) answers directly. With the detector removed, the voltage between A and B is $V_{out}$ — that is $V_{TH}$. With the source shorted, the top and bottom of the bridge are joined, so from A you see $R_1 \\parallel R_x$ and from B you see $R_2 \\parallel R_3$, in series:',
      },
      {
        type: 'figure',
        svg: foldSvg(),
        caption: 'Finding $R_{TH}$. The short that replaces the source ties the top corner to the bottom corner, so $R_1$ and $R_x$ both run from A to that joined node, and $R_2$ and $R_3$ both run from it to B.',
      },
      {
        type: 'formula',
        tex: 'V_{TH} = V_A - V_B \\\\ R_{TH} = R_1 \\parallel R_x + R_2 \\parallel R_3 \\\\ I_G = \\frac{V_{TH}}{R_{TH} + R_G}',
        caption: 'Thevenin equivalent of a bridge seen from the detector',
        where: [
          ['R_G', 'resistance of the galvanometer (or any detector or load across A–B)'],
          ['I_G', 'current through the detector, from A to B when positive'],
        ],
      },
      {
        type: 'example',
        title: 'Galvanometer current in an unbalanced bridge',
        problem: 'A bridge has $R_1 = R_2 = R_3$ = 1 kΩ, $R_x$ = 1.1 kΩ and $V_S$ = 10 V. The galvanometer has $R_G$ = 100 Ω and a full scale of 50 µA. Find the galvanometer current.',
        steps: [
          '$V_A$ = 10 × 1.1 / 2.1 = 5.238 V, $V_B$ = 10 × 1 / 2 = 5 V, so $V_{TH}$ = 0.238 V.',
          '$R_{TH}$ = 1 k ∥ 1.1 k + 1 k ∥ 1 k = 523.8 + 500 = 1,023.8 Ω.',
          '$I_G$ = 0.238 V / (1,023.8 + 100) Ω = **212 µA**, from A to B.',
          'That is more than four times full scale: the needle would hit the stop. This is exactly why the galvanometer shunt stays in until the bridge is close to balance.',
        ],
        answer: '$I_G$ ≈ 212 µA (off scale on a 50 µA meter)',
        figure: { svg: galvoSvg(false), caption: 'The unbalanced bridge as given: $R_x$ is 10 % above the value that would balance it.' },
        solved: { svg: galvoSvg(true),
          caption: 'The three steps of the Thevenin view. The whole bridge shrinks to 0.238 V behind 1,023.8 Ω, and the galvanometer is simply the load on that source.' },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A bridge is balanced with a 5 V supply. The supply is changed to 10 V. What happens?',
          choices: [
            'It stays balanced; the balance condition does not contain $V_S$',
            'It becomes unbalanced with $V_A > V_B$',
            'It becomes unbalanced with $V_A < V_B$',
            '$R_3$ must be doubled to restore balance',
          ],
          answer: 0,
          explain: 'Both dividers scale by the same factor, so $V_A$ and $V_B$ stay equal. Only the **sensitivity** changes: away from balance, a higher supply gives a larger output.',
        },
      },
      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'wheatstone', height: 400 }, title: 'A bridge to balance',
        caption: 'The meter between the two dividers reads zero only when the ratios match. Select R4 and change it until the bridge balances, then unbalance it a little and see how sensitive the reading is.' },
      {
        type: 'keypoints',
        items: [
          'A Wheatstone bridge is two voltage dividers across one source; the detector responds to $V_A - V_B$.',
          'Balance: $V_A = V_B$, no detector current, $R_x = R_3 \\cdot R_1/R_2$ (products of opposite arms equal). It does not depend on $V_S$ or the detector.',
          'Choose the ratio so the adjustable arm uses all its digits; protect the galvanometer with a shunt until you are near balance.',
          'Near balance, one arm changing by $\\Delta R$ gives $V_{out} \\approx V_S \\Delta R / 4R$: small, so the detector must be sensitive.',
          'Quarter bridge strain gauge: $\\Delta R/R = GF \\cdot \\varepsilon$ and $V_{out} \\approx V_S \\cdot GF \\cdot \\varepsilon/4$ — millivolts, which are then amplified.',
          'Seen from the detector, a bridge is a Thevenin source: $V_{TH} = V_A - V_B$, $R_{TH} = R_1 \\parallel R_x + R_2 \\parallel R_3$.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A Wheatstone bridge balances with $R_1$ = 1 kΩ, $R_2$ = 10 kΩ and $R_3$ = 4,270 Ω (labeling as in the lesson). What is $R_x$?',
        answer: 427,
        unit: 'Ω',
        tolerance: 0.001,
        calc: '4270*1e3/10e3',
        explain: '$R_x = R_3 \\cdot R_1/R_2$ = 4,270 × 0.1 = 427.0 Ω.',
      },
      {
        type: 'tf',
        q: 'At balance, the reading of a Wheatstone bridge is only as accurate as the galvanometer’s calibration.',
        answer: false,
        explain: 'At balance the galvanometer only has to show zero. The result depends on the ratio arms and the adjustable standard, not on the meter’s scale — that is the advantage of a null method.',
      },
      {
        type: 'mcq',
        q: 'At balance, how much current flows through the galvanometer?',
        choices: ['None', 'The same as through $R_x$', 'Half of the supply current', 'It depends on $V_S$'],
        answer: 0,
        explain: 'At balance $V_A = V_B$, so there is no voltage across the galvanometer and no current through it.',
      },
      {
        type: 'numeric',
        q: 'A bridge has $R_1 = R_2 = R_3$ = 2 kΩ and $R_x$ = 2.2 kΩ, fed from 12 V. What is the open-circuit output $V_A - V_B$?',
        answer: 0.2857,
        unit: 'V',
        tolerance: 0.01,
        calc: [{ expr: '12*2.2/4.2', label: '$V_A$', store: 'A', unit: 'V' }, { expr: '12*2/4', label: '$V_B$', unit: 'V' }, { expr: 'A-Ans', label: '$V_A - V_B$' }],
        explain: '$V_A$ = 12 × 2.2/4.2 = 6.286 V, $V_B$ = 6 V, so $V_{out}$ = 0.286 V.',
      },
      {
        type: 'mcq',
        q: 'An unknown of roughly 56 Ω is to be measured with a decade box that goes up to 9,999 Ω. Which ratio $R_1/R_2$ gives the most significant figures?',
        choices: ['0.01', '0.1', '1', '10'],
        answer: 0,
        explain: 'With 0.01 the decade box balances near 5,600 Ω — four digits. With 0.1 it would read about 560 Ω (three digits), with 1 only about 56 Ω (two digits).',
      },
      {
        type: 'multi',
        q: 'Which changes make the output voltage $V_{out}$ of a slightly unbalanced bridge **larger**? Select all that apply.',
        choices: ['A higher supply voltage', 'A larger resistance change in the sensor arm', 'A galvanometer with a smaller full-scale current', 'Putting an identical sensor that changes the same way in the arm next to it'],
        answer: [0, 1],
        explain: 'The open-circuit output $V_S \\Delta R/4R$ grows with $V_S$ and with $\\Delta R$. A more sensitive galvanometer shows a small output more clearly but does not change it. An identical sensor in the **adjacent** arm, changing the same way, cancels the change — that is how temperature compensation works.',
      },
      {
        type: 'numeric',
        q: 'A 120 Ω strain gauge with a gauge factor of 2.0 is in a quarter bridge with a 6 V supply. What output does a strain of 800 µε produce? (Use the approximation.)',
        answer: 0.0024,
        unit: 'V',
        tolerance: 0.01,
        calc: '6*2*800e-6/4',
        explain: '$V_{out} \\approx V_S \\cdot GF \\cdot \\varepsilon/4$ = 6 × 2.0 × 800 × 10⁻⁶ / 4 = 2.4 mV. (The gauge’s nominal resistance does not appear.)',
      },
      {
        type: 'match',
        q: 'Match each part of a bench bridge with its job.',
        pairs: [
          ['Ratio arms $R_1$, $R_2$', 'set the multiplier'],
          ['Decade box $R_3$', 'adjusted until balance'],
          ['Galvanometer', 'shows zero at balance'],
          ['Galvanometer shunt', 'protects the meter far from balance'],
        ],
        explain: 'The ratio arms and the decade box define the result; the galvanometer only detects balance, and its shunt keeps it safe while you search.',
      },
      { type: 'gen', exercise: 'bridge-unknown' },
      { type: 'gen', exercise: 'bridge-output' },
    ],
  });
})();
