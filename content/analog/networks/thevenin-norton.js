/* Network analysis (DC) — lesson: Thevenin’s and Norton’s theorems */
(function () {
  'use strict';
  const EL = window.EL;

  const N = EL.netSvg;

  /* A source (or the short that replaces it), a series resistor, a shunt resistor and, if given, a second series
     resistor out to the terminals A and B. q: {dx, dx3, h, ab: 'vert', vs: [name, value] | null for a short, r: [[name, value] × 2 or 3], c: {k: color}} */
  function net(b, xs, yT, q) {
    const C = b.C;
    const xm = xs + (q.dx || 110);
    const xT = xm + (q.dx3 || 100);
    const yB = yT + (q.h || 100);
    const ym = (yT + yB) / 2;
    const col = q.c || {};
    if (q.vs) b.cell(xs, yT, yB, q.vs[0], q.vs[1]);
    else {
      b.line(xs, yT, xs, yB, { c: C.warn, w: 3.4 });
      b.lab2(xs - 12, ym, 'short', '0 V', { a: 'r', c: C.warn, vc: C.warn });
    }
    b.wire([[xs, yB], [xT, yB]]);
    b.rl(xs, yT, xm, yT, q.r[0][0], q.r[0][1], { lab: 'line', len: 44, c: col[1] });
    b.rl(xm, yT, xm, yB, q.r[1][0], q.r[1][1], { len: 44, c: col[2] });
    if (q.r[2]) b.rl(xm, yT, xT, yT, q.r[2][0], q.r[2][1], { lab: 'line', len: 44, c: col[3] });
    else b.line(xm, yT, xT, yT);
    b.dot(xm, yT);
    b.dot(xm, yB);
    b.term(xT, yT);
    b.term(xT, yB);
    if (q.ab === 'vert') { // a load hangs on the terminals: the letters go above and below
      b.text(xT, yT - 13, 'A', { b: 1, sz: 14.5 });
      b.text(xT, yB + 23, 'B', { b: 1, sz: 14.5 });
    } else {
      b.text(xT + 12, yT + 5, 'A', { a: 'l', b: 1, sz: 14.5 });
      b.text(xT + 12, yB + 5, 'B', { a: 'l', b: 1, sz: 14.5 });
    }
    return { xs, xm, xT, yT, yB, ym };
  }
  /* A load hung on the terminals at (xT, yT) and (xT, yB). */
  function load(b, xT, xL, yT, yB, name, val, q) {
    q = q || {};
    b.wire([[xT + 4.5, yT], [xL, yT]], { c: q.c, dash: q.dash });
    b.wire([[xT + 4.5, yB], [xL, yB]], { c: q.c, dash: q.dash });
    b.rl(xL, yT, xL, yB, name, val, { len: 44, c: q.c, vc: q.c, dash: q.dash, lab: q.lab });
  }
  const EX = [['R_1', '2 kΩ'], ['R_2', '2 kΩ'], ['R_3', '2.2 kΩ']];

  /* Any network = Thevenin equivalent = Norton equivalent. */
  function ideaSvg() {
    const b = N.fig(720, 236, 'Seen from terminals A and B, any linear network of resistors and sources equals a Thevenin equivalent, a voltage source in series with a resistor, and a Norton equivalent, a current source in parallel with a resistor');
    const C = b.C;
    const panel = (px, title, kind) => {
      b.panel(px, 10, 220, 216, title);
      const xT = px + 176;
      const yA = 80;
      const yB = 180;
      if (kind === 'box') {
        b.box(px + 22, 62, 110, 136, { c: C.muted, fill: C.panel });
        b.note(px + 77, 118, ['any linear', 'network of', 'R, V and I'], { a: 'm', sz: 13, lh: 18 });
        b.line(px + 132, yA, xT, yA);
        b.line(px + 132, yB, xT, yB);
      } else if (kind === 'th') {
        const xs = px + 44;
        b.cell(xs, yA, yB, 'V_{TH}', '', { lab: 'right', c: C.accent });
        b.line(xs, yB, xT, yB);
        b.rl(xs, yA, xT, yA, 'R_{TH}', '', { lab: 'up', c: C.accent, w: 2.4 });
      } else {
        const xs = px + 44;
        const xr = px + 118;
        b.line(xs, yA, xT, yA);
        b.line(xs, yB, xT, yB);
        b.isv(xs, yA, yB, 'I_N', '', { lab: 'right', c: C.accent });
        b.rl(xr, yA, xr, yB, 'R_N', '', { c: C.accent, w: 2.4 });
        b.dot(xr, yA);
        b.dot(xr, yB);
      }
      b.term(xT, yA);
      b.term(xT, yB);
      b.text(xT + 12, yA + 5, 'A', { a: 'l', b: 1, sz: 14.5 });
      b.text(xT + 12, yB + 5, 'B', { a: 'l', b: 1, sz: 14.5 });
    };
    panel(10, 'The network', 'box');
    panel(250, 'Thevenin equivalent', 'th');
    panel(490, 'Norton equivalent', 'nt');
    b.text(240, 128, '=', { sz: 26, b: 1, c: C.muted });
    b.text(480, 128, '=', { sz: 26, b: 1, c: C.muted });
    return b.svg();
  }

  /* The terminal line of any linear network, in symbols. */
  function lineIdeaSvg() {
    const b = N.fig(640, 306, 'Terminal voltage against the current drawn: a straight line from the open-circuit voltage at zero current down to zero volts at the short-circuit current. A load is one point on the line.');
    const C = b.C;
    const P = b.plot({ x: 112, y: 40, w: 300, h: 204, x0: 0, x1: 1.2, y0: 0, y1: 1.2 });
    P.axes();
    b.text(104, 26, 'terminal voltage V_{AB}', { a: 'l', sz: 13, c: C.muted });
    b.text(P.X(1.2), P.Y(0) + 44, 'current drawn, I', { a: 'r', sz: 13, c: C.muted });
    [[0.4, 0.6]].forEach(([i, v]) => {
      b.line(P.X(0), P.Y(v), P.X(i), P.Y(v), { c: C.muted, w: 1.2, dash: '4 4' });
      b.line(P.X(i), P.Y(0), P.X(i), P.Y(v), { c: C.muted, w: 1.2, dash: '4 4' });
    });
    P.curve((i) => 1 - i, 0, 1, { n: 2, w: 2.6 });
    b.dot(P.X(0), P.Y(1), { r: 5.5, c: C.field });
    b.dot(P.X(1), P.Y(0), { r: 5.5, c: C.analog });
    b.dot(P.X(0.4), P.Y(0.6), { r: 5 });
    b.text(P.X(0) - 10, P.Y(1) + 5, 'V_{oc}', { a: 'r', b: 1, sz: 14, c: C.field });
    b.text(P.X(0) - 10, P.Y(0.6) + 5, 'V_L', { a: 'r', b: 1, sz: 14 });
    b.text(P.X(0) - 10, P.Y(0) + 5, '0', { a: 'r', sz: 13, c: C.muted });
    b.text(P.X(1), P.Y(0) + 21, 'I_{sc}', { b: 1, sz: 14, c: C.analog });
    b.text(P.X(0.4), P.Y(0) + 21, 'I_L', { b: 1, sz: 14 });
    b.note(P.X(0) + 14, P.Y(1) - 12, 'open circuit: no current, the full V_{oc}', { c: C.field, b: 1 });
    b.note(P.X(1) + 14, P.Y(0) - 22, ['short circuit: all of I_{sc},', 'no voltage left'], { c: C.analog, b: 1 });
    b.note(P.X(0.4) + 12, P.Y(0.6) - 10, 'a load R_L', { c: C.ink, b: 1 });
    b.note(P.X(0.72) + 12, P.Y(0.28) - 22, ['slope = −R_{TH}:', 'volts lost per ampere drawn'], { c: C.accent, b: 1 });
    return b.svg();
  }

  /* The recipe as four stages, on a divider that is not the worked example. */
  function recipeSvg() {
    const b = N.fig(760, 450, 'Thevenizing a 12 volt source with a 3 kilohm and a 6 kilohm divider in four stages: remove the load, find the open-circuit voltage of 8 volts, replace the source by a short and find 2 kilohms looking in, then redraw as 8 volts in series with 2 kilohms and reconnect the load');
    const C = b.C;
    const R = [['R_1', '3 kΩ'], ['R_2', '6 kΩ']];
    const head = (px, py, n, title, sub) => {
      b.panel(px, py, 365, 210);
      b.step(px + 24, py + 20, n);
      b.text(px + 42, py + 25, title, { a: 'l', b: 1, sz: 13.5 });
      b.text(px + 14, py + 50, sub, { a: 'l', sz: 12.5, c: C.muted });
    };
    head(10, 10, 1, 'Remove the load', 'Take R_L out and mark the terminals A and B.');
    let g = net(b, 76, 104, { dx: 110, dx3: 76, h: 80, vs: ['12 V', ''], r: R, ab: 'vert' });
    load(b, g.xT, g.xT + 64, g.yT, g.yB, 'R_L', '', { c: C.muted, dash: '5 4' });
    b.cross(g.xT + 34, g.yT, { r: 6 });
    b.cross(g.xT + 34, g.yB, { r: 6 });
    head(385, 10, 2, 'Find the open-circuit voltage', 'No load current, so a plain divider: 12 V × 6 / (3 + 6).');
    g = net(b, 451, 100, { dx: 110, dx3: 76, h: 86, vs: ['12 V', ''], r: R });
    b.arrow(g.xT + 36, g.yB - 4, g.xT + 36, g.yT + 4, { c: C.accent, head: 8 });
    b.lab2(g.xT + 46, g.ym, 'V_{TH}', '= 8 V', { c: C.accent, vc: C.accent });
    head(10, 230, 3, 'Zero the source, look back in', 'From A–B the two resistors are side by side: 3 kΩ ∥ 6 kΩ.');
    g = net(b, 76, 320, { dx: 110, dx3: 76, h: 86, vs: null, r: R, c: { 1: C.accent, 2: C.accent } });
    b.arrow(g.xT + 50, g.ym, g.xT + 14, g.ym, { c: C.accent, head: 8 });
    b.lab2(g.xT + 56, g.ym, 'R_{TH}', '= 2 kΩ', { c: C.accent, vc: C.accent });
    head(385, 230, 4, 'Redraw: one source, one resistor', 'Any load now makes one loop: I_L = V_{TH} / (R_{TH} + R_L).');
    const xs = 451;
    const xT = 600;
    b.cell(xs, 320, 406, 'V_{TH}', '8 V', { c: C.accent });
    b.line(xs, 406, xT, 406);
    b.rl(xs, 320, xT, 320, 'R_{TH}', '2 kΩ', { lab: 'line', c: C.accent, w: 2.4 });
    b.term(xT, 320);
    b.term(xT, 406);
    b.text(xT, 304, 'A', { b: 1, sz: 14.5 });
    b.text(xT, 428, 'B', { b: 1, sz: 14.5 });
    load(b, xT, xT + 62, 320, 406, 'R_L', '');
    return b.svg();
  }

  /* The worked example as given: the divider, R3 out to the terminals and the load to be tried. */
  function givenSvg() {
    const b = N.fig(560, 236, 'The example circuit: a 15 volt source, R1 of 2 kilohms and R2 of 2 kilohms as a divider, R3 of 2.2 kilohms from the middle of the divider to terminal A, and a load across terminals A and B');
    const C = b.C;
    const g = net(b, 96, 70, { dx: 140, dx3: 140, h: 110, vs: ['V_S', '15 V'], r: EX, ab: 'vert' });
    load(b, g.xT, g.xT + 70, g.yT, g.yB, 'R_L', 'the load', { c: C.analog });
    return b.svg();
  }

  /* The worked example solved: open-circuit voltage, resistance with the source shorted, the equivalent with the three loads, and the terminal line. */
  function solvedSvg() {
    const b = N.fig(760, 560, 'The example solved. With the terminals open the divider gives 7.5 volts. With the source shorted, 2.2 kilohms plus 1 kilohm gives 3.2 kilohms. The equivalent of 7.5 volts and 3.2 kilohms drives 1.5 milliamps into 1.8 kilohms, 0.75 milliamps into 6.8 kilohms and 0.493 milliamps into 12 kilohms; the three loads lie on one straight line from 7.5 volts to 2.34 milliamps.');
    const C = b.C;
    const head = (px, py, w, h, n, title, sub) => {
      b.panel(px, py, w, h);
      b.step(px + 24, py + 20, n);
      b.text(px + 42, py + 25, title, { a: 'l', b: 1, sz: 13.5 });
      if (sub) b.text(px + 14, py + 50, sub, { a: 'l', sz: 12.5, c: C.muted });
    };
    head(10, 10, 365, 224, 1, 'Terminals open: V_{TH}', 'V_{oc} = 15 V × 2 / (2 + 2) = 7.5 V');
    let g = net(b, 70, 106, { dx: 104, dx3: 104, h: 100, vs: ['15 V', ''], r: EX });
    b.arrow(g.xT + 36, g.yB - 4, g.xT + 36, g.yT + 4, { c: C.accent, head: 8 });
    b.lab2(g.xT + 46, g.ym, 'V_{TH}', '= 7.5 V', { c: C.accent, vc: C.accent });
    b.text((g.xm + g.xT) / 2 + 8, g.yT + 24, '0 mA: no drop', { sz: 12.5, c: C.muted, it: 1 });
    b.text(g.xm - 14, g.ym + 5, '7.5 V', { a: 'r', b: 1, sz: 12.5, c: C.analog });
    head(385, 10, 365, 224, 2, 'Source shorted: R_{TH}', 'R_3 + R_1 ∥ R_2 = 2.2 kΩ + 1 kΩ = 3.2 kΩ');
    g = net(b, 455, 106, { dx: 100, dx3: 104, h: 100, vs: null, r: EX, c: { 1: C.accent, 2: C.accent, 3: C.accent } });
    b.arrow(g.xT + 56, g.ym + 12, g.xT + 16, g.ym + 12, { c: C.accent, head: 8 });
    b.lab2(g.xT + 48, g.ym - 16, 'R_{TH}', '= 3.2 kΩ', { a: 'm', c: C.accent, vc: C.accent });
    head(10, 244, 300, 306, 3, 'The equivalent, with each load');
    const xs = 76;
    const xT = 206;
    b.cell(xs, 316, 400, 'V_{TH}', '7.5 V', { c: C.accent });
    b.line(xs, 400, xT, 400);
    b.rl(xs, 316, xT, 316, 'R_{TH}', '3.2 kΩ', { lab: 'line', c: C.accent, w: 2.4 });
    b.term(xT, 316);
    b.term(xT, 400);
    load(b, xT, xT + 50, 316, 400, 'R_L', '', { c: C.analog });
    const cols = [70, 160, 250];
    ['R_L', 'I_L', 'V_L'].forEach((t, k) => b.text(cols[k], 446, t, { b: 1, sz: 13, c: k ? C.ink : C.analog }));
    b.line(30, 455, 290, 455, { c: C.line, w: 1.2 });
    [['1.8 kΩ', '1.5 mA', '2.7 V'], ['6.8 kΩ', '0.75 mA', '5.1 V'], ['12 kΩ', '0.493 mA', '5.92 V']].forEach((r, n) => r.forEach((t, k) => b.text(cols[k], 477 + 24 * n, t, { sz: 13, c: k ? C.ink : C.analog })));
    head(320, 244, 430, 306, 4, 'Every load is a point on one line');
    const P = b.plot({ x: 378, y: 296, w: 340, h: 204, x0: 0, x1: 2.5, y0: 0, y1: 9 });
    P.xticks([0, 0.5, 1, 1.5, 2, 2.5]);
    P.yticks([0, 2, 4, 6, 8]);
    P.axes();
    b.text(718, 536, 'I (mA)', { a: 'r', sz: 12.5, c: C.muted });
    b.text(350, 290, 'V_{AB} (V)', { a: 'l', sz: 12.5, c: C.muted });
    const isc = 7.5 / 3.2;
    P.curve((i) => 7.5 - 3.2 * i, 0, isc, { n: 2, w: 2.6 });
    b.dot(P.X(0), P.Y(7.5), { r: 5, c: C.field });
    b.dot(P.X(isc), P.Y(0), { r: 5, c: C.field });
    b.text(P.X(0) + 10, P.Y(7.5) - 8, 'V_{oc} = 7.5 V', { a: 'l', b: 1, sz: 12.5, c: C.field });
    b.text(P.X(2.5), P.Y(2.9), 'I_{sc} = 2.34 mA', { a: 'r', b: 1, sz: 12.5, c: C.field });
    b.line(P.X(2.4), P.Y(2.6), P.X(isc) + 1, P.Y(0) - 8, { c: C.field, w: 1.2 });
    [1.8, 6.8, 12].forEach((r) => {
      const i = 7.5 / (3.2 + r);
      b.dot(P.X(i), P.Y(i * r), { r: 4.5, c: C.analog });
      if (r < 2) b.text(P.X(i) - 9, P.Y(i * r) + 17, r + ' kΩ', { a: 'r', b: 1, sz: 12.5, c: C.analog });
      else b.text(P.X(i) + 9, P.Y(i * r) - 7, r + ' kΩ', { a: 'l', b: 1, sz: 12.5, c: C.analog });
    });
    b.text(P.X(1.2), P.Y(6.6), 'slope = −R_{TH} = −3.2 kΩ', { a: 'l', b: 1, sz: 12.5, c: C.accent });
    return b.svg();
  }

  /* The example circuit, its Thevenin and its Norton equivalent, with the same result for two loads. */
  function threeSvg() {
    const b = N.fig(760, 336, 'The example circuit, its Thevenin equivalent of 7.5 volts and 3.2 kilohms and its Norton equivalent of 2.34 milliamps and 3.2 kilohms, each with a load. A 1.8 kilohm load gets 2.7 volts and 1.5 milliamps from all three; a 6.8 kilohm load gets 5.1 volts and 0.75 milliamps from all three.');
    const C = b.C;
    const yT = 100;
    const yB = 186;
    const ld = (xT) => {
      b.term(xT, yT);
      b.term(xT, yB);
      b.wire([[xT + 4.5, yT], [xT + 34, yT]]);
      b.wire([[xT + 4.5, yB], [xT + 34, yB]]);
      b.res(xT + 34, yT, xT + 34, yB, { len: 44, c: C.analog, w: 2.4 });
      b.text(xT + 34, yT - 12, 'R_L', { b: 1, sz: 14.5, c: C.analog });
    };
    const head = (px, title, sub) => {
      b.panel(px, 10, 240, 214, title);
      b.text(px + 14, 54, sub, { a: 'l', sz: 12.5, c: C.muted });
    };
    head(10, 'The circuit', '15 V, R_1 = R_2 = 2 kΩ, R_3 = 2.2 kΩ');
    let xs = 40;
    const xm = 118;
    let xT = 190;
    b.cell(xs, yT, yB, 'V_S', '', { lab: 'right' });
    b.line(xs, yB, xT, yB);
    b.rl(xs, yT, xm, yT, 'R_1', '', { lab: 'up', len: 40 });
    b.rl(xm, yT, xT, yT, 'R_3', '', { lab: 'up', len: 40 });
    b.rl(xm, yT, xm, yB, 'R_2', '', { len: 40 });
    b.dot(xm, yT);
    b.dot(xm, yB);
    ld(xT);
    head(260, 'Thevenin equivalent', 'V_{TH} = 7.5 V, R_{TH} = 3.2 kΩ');
    xs = 300;
    xT = 440;
    b.cell(xs, yT, yB, 'V_{TH}', '', { lab: 'right', c: C.accent });
    b.line(xs, yB, xT, yB);
    b.rl(xs, yT, xT, yT, 'R_{TH}', '', { lab: 'up', c: C.accent, w: 2.4 });
    ld(xT);
    head(510, 'Norton equivalent', 'I_N = 2.34 mA, R_N = 3.2 kΩ');
    xs = 550;
    xT = 690;
    const xr = 626;
    b.line(xs, yT, xT, yT);
    b.line(xs, yB, xT, yB);
    b.isv(xs, yT, yB, 'I_N', '', { lab: 'right', c: C.accent });
    b.rl(xr, yT, xr, yB, 'R_N', '', { c: C.accent, w: 2.4 });
    b.dot(xr, yT);
    b.dot(xr, yB);
    ld(xT);
    b.box(10, 234, 740, 92, { c: C.line, w: 1.2 });
    const cols = [130, 330, 500];
    ['Load R_L', 'Load voltage', 'Load current'].forEach((t, k) => b.text(cols[k], 256, t, { b: 1, sz: 13, c: k ? C.ink : C.analog }));
    b.line(30, 265, 590, 265, { c: C.line, w: 1.2 });
    [['1.8 kΩ', '2.70 V', '1.50 mA'], ['6.8 kΩ', '5.10 V', '0.75 mA']].forEach((r, n) => r.forEach((t, k) => b.text(cols[k], 286 + 24 * n, t, { sz: 13, c: k ? C.ink : C.analog })));
    b.note(676, 284, ['the same from', 'all three'], { a: 'm', c: C.good, b: 1, sz: 13, lh: 18 });
    return b.svg();
  }

  /* The source-conversion example: as given (Thevenin form with its load), or both forms with their currents. */
  function convertSvg(solved) {
    const b = N.fig(solved ? 760 : 440, solved ? 282 : 226, solved
      ? 'The 9 volt, 1.5 kilohm source and its Norton form, 6 milliamps in parallel with 1.5 kilohms. Both put 1.875 milliamps and 6.19 volts on the 3.3 kilohm load; in the Norton form the other 4.125 milliamps flow in the parallel resistor.'
      : 'A 9 volt source with 1.5 kilohms in series, driving a 3.3 kilohm load across terminals A and B');
    const C = b.C;
    const ends = (xT, yT, yB) => {
      b.term(xT, yT);
      b.term(xT, yB);
      b.text(xT, yT - 13, 'A', { b: 1, sz: 14.5 });
      b.text(xT, yB + 23, 'B', { b: 1, sz: 14.5 });
    };
    const th = (xs, yT, yB, dx) => {
      const xT = xs + dx;
      b.cell(xs, yT, yB, 'V_{TH}', '9 V');
      b.line(xs, yB, xT, yB);
      b.rl(xs, yT, xT, yT, 'R_{TH}', '1.5 kΩ', { lab: 'line' });
      ends(xT, yT, yB);
      return xT;
    };
    if (!solved) {
      const xT = th(110, 62, 172, 150);
      load(b, xT, xT + 70, 62, 172, 'R_L', '3.3 kΩ');
      return b.svg();
    }
    b.panel(10, 10, 305, 262, 'Thevenin form');
    b.panel(445, 10, 305, 262, 'Norton form');
    const yT = 100;
    const yB = 204;
    const ym = (yT + yB) / 2;
    const out = (xT, xL) => { // the load with what it gets
      load(b, xT, xL, yT, yB, 'R_L', '3.3 kΩ', { lab: 'left' });
      b.cur(xT + 24, yT, 'r', '1.875 mA', { dx: 24 });
      b.text(xL - 16, ym + 34, '6.19 V', { a: 'r', b: 1, sz: 12.5, c: C.field });
    };
    let xT = th(80, yT, yB, 130);
    out(xT, xT + 52);
    b.text(162, 256, 'I_L = 9 V / (1.5 kΩ + 3.3 kΩ)', { sz: 12.5, c: C.muted });
    // Norton form
    const xs = 511;
    const xr = 591;
    xT = 671;
    b.line(xs, yT, xT, yT);
    b.line(xs, yB, xT, yB);
    b.isv(xs, yT, yB, 'I_N', '6 mA');
    b.rl(xr, yT, xr, yB, 'R_N', '1.5 kΩ', { lab: 'left' });
    b.dot(xr, yT);
    b.dot(xr, yB);
    ends(xT, yT, yB);
    out(xT, xT + 52);
    b.cur(xr, yT + 16, 'd', '4.125 mA');
    b.text(597, 256, 'I_L = 6 mA × 1.5 kΩ / (1.5 kΩ + 3.3 kΩ)', { sz: 12.5, c: C.muted });
    // the conversion between the panels
    b.note(380, 106, 'I_N = V_{TH} / R_{TH}', { a: 'm', c: C.accent, b: 1 });
    b.arrow(326, 120, 434, 120, { c: C.accent, head: 9 });
    b.note(380, 158, 'R_N = R_{TH}', { a: 'm', c: C.accent, b: 1 });
    b.arrow(434, 186, 326, 186, { c: C.accent, head: 9 });
    b.note(380, 210, 'V_{TH} = I_N R_N', { a: 'm', c: C.accent, b: 1 });
    return b.svg();
  }

  /* Load power as the area under the operating point on the terminal line of a 12 V, 2 kΩ source (not the example's source). */
  function powerSvg() {
    const VTH = 12;
    const RTH = 2; // kΩ
    const b = N.fig(740, 356, 'The terminal line of a 12 volt, 2 kilohm source with the operating points of three loads. The rectangle from the origin to each point has an area equal to the load power: 11.5 milliwatts for 500 ohms, 18 milliwatts for the matched 2 kilohms at the middle of the line, and 11.5 milliwatts for 8 kilohms.');
    const C = b.C;
    const P = b.plot({ x: 70, y: 44, w: 360, h: 250, x0: 0, x1: 6.5, y0: 0, y1: 13 });
    P.xticks([0, 1, 2, 3, 4, 5, 6]);
    P.yticks([0, 2, 4, 6, 8, 10, 12]);
    b.text(430, 334, 'load current I_L (mA)', { a: 'r', sz: 12.5, c: C.muted });
    b.text(44, 28, 'load voltage V_L (V)', { a: 'l', sz: 12.5, c: C.muted });
    const loads = [[0.5, C.analog, '500 Ω'], [8, C.field, '8 kΩ'], [2, C.accent, '2 kΩ = R_{TH}']];
    const pt = (r) => {
      const i = VTH / (RTH + r);
      return [i, i * r];
    };
    loads.forEach(([r, c]) => {
      const [i, v] = pt(r);
      b.box(P.X(0), P.Y(v), P.X(i) - P.X(0), P.Y(0) - P.Y(v), { r: 0, c, fill: c, op: r === 2 ? 0.26 : 0.1, w: r === 2 ? 2 : 1.6 });
    });
    P.axes();
    P.curve((i) => VTH - RTH * i, 0, VTH / RTH, { n: 2, c: C.ink, w: 2.4 });
    loads.forEach(([r, c]) => {
      const [i, v] = pt(r);
      b.dot(P.X(i), P.Y(v), { r: 5, c });
    });
    b.text(P.X(0) + 10, P.Y(12) - 8, 'open: 12 V, no current', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(6) + 4, P.Y(0) - 10, 'short', { a: 'l', sz: 12.5, c: C.muted });
    // the legend, computed from the same formula
    b.text(464, 62, 'Area = V_L × I_L = load power', { a: 'l', b: 1, sz: 13.5 });
    [[0.5, C.analog, 'R_L = 500 Ω'], [2, C.accent, 'R_L = 2 kΩ = R_{TH}'], [8, C.field, 'R_L = 8 kΩ']].forEach(([r, c, name], k) => {
      const [i, v] = pt(r);
      const y = 96 + 62 * k;
      b.box(464, y - 11, 16, 16, { r: 3, c, fill: c, op: r === 2 ? 0.26 : 0.1, w: 1.6 });
      b.text(490, y + 2, name, { a: 'l', b: 1, sz: 13, c });
      b.text(490, y + 21, v.toFixed(1) + ' V × ' + i.toFixed(1) + ' mA = ' + (v * i).toFixed(1) + ' mW', { a: 'l', sz: 13 });
    });
    b.note(464, 286, ['The largest rectangle has its corner', 'at the middle of the line: half of V_{TH},', 'half of the short-circuit current.'], { c: C.ink });
    return b.svg();
  }

  EL.lesson({
    id: 'thevenin-norton',
    subcategory: 'dc-circuits',
    title: 'Thevenin’s and Norton’s theorems',
    summary: 'Any linear network seen from two terminals behaves like one source and one resistor. Find the Thevenin and Norton equivalents, use them to handle changing loads in one line, and see when a load gets the most power.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain what a Thevenin equivalent is and why every linear two-terminal network has one',
      'Find $V_{TH}$ as the open-circuit voltage and $R_{TH}$ by killing the sources or from $V_{oc}/I_{sc}$',
      'Convert between Thevenin and Norton equivalents',
      'Use an equivalent circuit to find the load current and voltage for any load',
      'State the maximum power transfer theorem and explain why matching wastes half the power',
    ],
    references: [
      { book: 'floyd', where: 'Chapter 6, sections 6–6 (Thevenin’s theorem) and 6–7 (Maximum power transfer theorem); Appendix C (Norton’s theorem)' },
      { book: 'grob', where: 'Chapter 10, Network Theorems, sections 10–2 (Thevenin’s theorem), 10–5 (Norton’s theorem), 10–6 and 10–7 (conversions)' },
      { book: 'grob', where: 'Chapter 12, section 12–10 (Matching a load resistance to the generator)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.19 Thevenin’s and Norton’s Theorems, 2.29 Thevenin’s Theorem in AC Form)' },
    ],
    tags: ['thevenin', 'norton', 'equivalent circuit', 'open-circuit voltage', 'short-circuit current', 'maximum power transfer', 'source conversion'],
    blocks: [
      {
        type: 'text',
        md:
          'Picture a sensor amplifier feeding a meter, or a battery pack feeding a motor, or the output of one circuit feeding the input of the next. In every case there is a **load** connected to two terminals of something more complicated. Often the load changes — a different meter, a different motor speed — and you want to know what happens to it, not to every resistor inside the source.\n\n' +
          '**[[Thevenin’s theorem]]** makes this easy. It says that, seen from two terminals, any [[linear circuit]] of resistors and sources behaves exactly like **one voltage source in series with one resistor**. Find those two numbers once, and every load becomes a simple series circuit.',
      },
      {
        type: 'figure',
        svg: ideaSvg(),
        caption: 'Seen from terminals A and B, the three are indistinguishable: any load gets the same voltage and current from each. The Thevenin form is a voltage source with series resistance; the Norton form is a current source with parallel resistance.',
      },
      {
        type: 'text',
        md:
          'Why should this be true? In a linear network, the terminal voltage can only fall **in proportion** to the current you draw. So its terminal voltage–current graph is a **straight line**. A straight line is fixed by two numbers: where it starts (the voltage with no current drawn) and how steeply it falls (volts lost per ampere — a resistance). A source $V_{TH}$ with a series resistor $R_{TH}$ has exactly that line, so it is indistinguishable from the original network.',
      },
      {
        type: 'figure',
        svg: lineIdeaSvg(),
        caption: 'The terminal line of any linear network. Two measurements fix it: the voltage with nothing connected and the current into a short. Every load sits somewhere on the line between them.',
      },
      {
        type: 'formula',
        tex: 'V_{TH} = V_{oc} \\\\ R_{TH} = \\frac{V_{oc}}{I_{sc}} \\\\ V_{AB} = V_{TH} - I \\cdot R_{TH}',
        caption: 'The Thevenin equivalent and the straight terminal line it describes',
        where: [
          ['V_{TH}', 'Thevenin voltage: the [[open-circuit voltage]] $V_{oc}$ between A and B with no load'],
          ['R_{TH}', 'Thevenin resistance: the resistance looking back into A–B with all sources killed'],
          ['I_{sc}', '[[short-circuit current]]: the current that would flow in a wire joining A and B'],
          ['I', 'current drawn by the load, out of terminal A'],
        ],
      },
      { type: 'text', md: '## Finding $V_{TH}$ and $R_{TH}$' },
      {
        type: 'steps',
        title: 'Thevenizing a circuit',
        items: [
          { title: 'Mark the terminals and remove the load', md: 'Decide which part is the load; take it out and label the terminals A and B.' },
          { title: 'Find $V_{TH}$', md: 'Calculate (or measure) the voltage between A and B with nothing connected. No current flows out of the terminals, which usually makes this a simple divider problem.' },
          { title: 'Kill the sources', md: 'Replace every ideal **voltage source by a short** (it keeps zero volts) and every ideal **current source by an open** (it keeps zero amperes). Keep any internal resistances.' },
          { title: 'Find $R_{TH}$', md: 'Work out the resistance looking back into A–B. Alternatively, calculate the short-circuit current and use $R_{TH} = V_{oc}/I_{sc}$ — both must agree.' },
          { title: 'Reconnect the load', md: 'Put the load across $V_{TH}$ and $R_{TH}$: $I_L = V_{TH}/(R_{TH} + R_L)$.' },
        ],
      },
      {
        type: 'figure',
        svg: recipeSvg(),
        caption: 'The recipe on a plain divider. The open-circuit voltage becomes the source; the resistance seen from the terminals with the source replaced by a short becomes the series resistor. After that the original circuit is no longer needed.',
      },
      {
        type: 'example',
        title: 'Thevenizing a divider and trying three loads',
        problem: 'A 15 V source feeds $R_1$ = 2 kΩ and $R_2$ = 2 kΩ as a divider; $R_3$ = 2.2 kΩ connects the middle of the divider to terminal A (B is the bottom rail). Find the Thevenin equivalent, then the load current for loads of 1.8 kΩ, 6.8 kΩ and 12 kΩ.',
        steps: [
          '**$V_{TH}$:** with A–B open, no current flows in $R_3$, so it drops nothing. $V_{TH}$ is the divider voltage: 15 V × 2 k / (2 k + 2 k) = **7.5 V**.',
          '**$R_{TH}$:** short the 15 V source. Looking in from A: $R_3$ in series with $R_1 \\parallel R_2$ = 2.2 k + 1 k = **3.2 kΩ**.',
          '**Cross-check with $I_{sc}$:** shorting A–B puts $R_3 \\parallel R_2$ = 1.048 kΩ under $R_1$. The source current is 15 V / 3.048 kΩ = 4.92 mA, the middle node sits at 4.92 mA × 1.048 kΩ = 5.16 V, and $I_{sc}$ = 5.16 V / 2.2 kΩ = 2.34 mA. Then $V_{oc}/I_{sc}$ = 7.5 / 2.34 mA = 3.2 kΩ ✓.',
          '**Loads:** $I_L = 7.5\\text{ V}/(3.2\\text{ k} + R_L)$. For 1.8 kΩ: 7.5/5.0 k = **1.5 mA** (2.7 V across the load). For 6.8 kΩ: 7.5/10 k = **0.75 mA** (5.1 V). For 12 kΩ: 7.5/15.2 k = **0.493 mA** (5.92 V).',
          'Without the theorem, each load would have needed a fresh series-parallel analysis of the whole circuit.',
        ],
        answer: '$V_{TH}$ = 7.5 V, $R_{TH}$ = 3.2 kΩ; load currents 1.5 mA, 0.75 mA and 0.493 mA',
        figure: { svg: givenSvg(), caption: 'The circuit as given. The load is the part that changes; everything to the left of A and B is to be replaced.' },
        solved: { svg: solvedSvg(),
          caption: 'With A–B open no current flows in $R_3$, so $V_{oc}$ is the voltage across $R_2$. With the source replaced by a short, $R_1$ and $R_2$ are in parallel, in series with $R_3$. Each load is then one point on the terminal line, whose ends are the open circuit and the short circuit and whose slope is $-R_{TH}$.' },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 4 mA current source is connected across a 2.2 kΩ resistor. A 1 kΩ resistor joins the top of that resistor to terminal A; terminal B is the bottom. What is $R_{TH}$ between A and B?',
          answer: 3200,
          unit: 'Ω',
          tolerance: 0.01,
          calc: '1e3+2.2e3',
          explain: 'Kill the current source by **opening** it. Looking in from A you see 1 kΩ in series with 2.2 kΩ = 3.2 kΩ. (Shorting it instead would be wrong — an ideal current source has infinite internal resistance.) For the record, $V_{TH}$ = 4 mA × 2.2 kΩ = 8.8 V.',
        },
      },
      {
        type: 'sim',
        id: 'thevenin-box',
        params: { box: '1', hidden: false, meter: 'volt' },
        caption: 'Treat the network as a black box: read $V_{oc}$ with the voltmeter, $I_{sc}$ with the ammeter, try a few loads and watch the points fall on a straight line. Set your own $V_{TH}$ and $R_{TH}$ until the equivalent gives the same readings. Untick **Show inside** for a real black-box challenge, or try the mystery box.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Measuring $R_{TH}$ on the bench',
        md: 'On paper $I_{sc}$ is harmless; on the bench, shorting a battery, a bench supply or a wall adapter can deliver a large current, melt wires and damage the source. Measure $V_{oc}$ with a voltmeter, then connect a **variable load** and turn it until the load voltage is exactly $V_{oc}/2$. At that point $R_L = R_{TH}$ — measure the load (power off) and you have $R_{TH}$ without ever shorting anything.',
      },
      { type: 'text', md: '## Norton’s theorem' },
      {
        type: 'text',
        md:
          '**[[Norton’s theorem]]** describes the same straight line from its other end. Instead of a voltage source with a series resistor, it uses a **[[ideal current source|current source]] $I_N$ in parallel with a resistor $R_N$**. With the terminals shorted, all of $I_N$ flows through the short, so $I_N$ is the short-circuit current; with them open, all of $I_N$ flows through $R_N$, giving $I_N R_N$ — which must be $V_{oc}$. The resistance is the same one you found for Thevenin.\n\n' +
          'Converting between the two forms — a **[[source conversion]]** — needs only Ohm’s law:',
      },
      {
        type: 'formula',
        tex: 'I_N = \\frac{V_{TH}}{R_{TH}} \\\\ R_N = R_{TH} \\\\ V_{TH} = I_N \\cdot R_N',
        caption: 'Thevenin ↔ Norton conversion',
        where: [
          ['I_N', 'Norton current = short-circuit current $I_{sc}$'],
          ['R_N', 'Norton resistance, in parallel with the current source; equal to $R_{TH}$'],
        ],
      },
      {
        type: 'figure',
        svg: threeSvg(),
        caption: 'The circuit of the first worked example and its two equivalents, each with the same load. Whatever load you connect, all three give it the same voltage and the same current.',
      },
      {
        type: 'example',
        title: 'Converting a source',
        problem: 'A 9 V source with 1.5 kΩ of internal resistance drives a 3.3 kΩ load. Convert it to a Norton equivalent and find the load current both ways.',
        steps: [
          '$I_N$ = 9 V / 1.5 kΩ = 6 mA, with $R_N$ = 1.5 kΩ in parallel.',
          'Norton: the 6 mA divides between $R_N$ and the load. Current divider: $I_L$ = 6 mA × 1.5 k / (1.5 k + 3.3 k) = **1.875 mA**.',
          'Thevenin: $I_L$ = 9 V / (1.5 k + 3.3 k) = 9 / 4.8 k = **1.875 mA** ✓. The load voltage is 1.875 mA × 3.3 kΩ = 6.19 V either way.',
          'Inside the two equivalents things differ — the Norton resistor dissipates power even with no load, the Thevenin one does not — but at the terminals they are identical. The theorems only promise equivalence **at the terminals**.',
        ],
        answer: '$I_N$ = 6 mA ∥ 1.5 kΩ; the load current is 1.875 mA',
        figure: { svg: convertSvg(false), caption: 'The source as given, in Thevenin form, with its load.' },
        solved: { svg: convertSvg(true),
          caption: 'The same source in both forms. The load cannot tell them apart: 1.875 mA and 6.19 V either way. Inside they differ: the Norton resistor carries the 4.125 mA that the load does not take.' },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A Norton equivalent is 2.5 mA in parallel with 4.7 kΩ. What is its Thevenin voltage?',
          answer: 11.75,
          unit: 'V',
          tolerance: 0.01,
          calc: '2.5e-3*4.7e3',
          explain: '$V_{TH} = I_N R_N$ = 2.5 mA × 4.7 kΩ = 11.75 V, with $R_{TH}$ = 4.7 kΩ in series.',
        },
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Thevenin form',
            md: '- Voltage source + series resistance.\n- Natural when $R_{TH}$ is **small** compared with the loads: the output is nearly a constant voltage, like a battery or a regulated supply.\n- Easy for series loads and voltage dividers.',
          },
          {
            title: 'Norton form',
            md: '- Current source + parallel resistance.\n- Natural when $R_N$ is **large** compared with the loads: the output is nearly a constant current, like a transistor’s collector or a photodiode.\n- Easy when several loads or sources are in **parallel**: currents simply add.',
          },
        ],
      },
      { type: 'text', md: '## Maximum power transfer' },
      {
        type: 'text',
        md:
          'How much power can a source deliver to a load? With $R_L$ = 0 the current is large but the load voltage is zero; with $R_L$ = ∞ the voltage is full but there is no current. Both give zero power, so there is a best load in between. The **[[maximum power transfer|maximum power transfer theorem]]** says it is the load that equals the source’s own resistance:',
      },
      {
        type: 'figure',
        svg: powerSvg(),
        caption: 'Load power on the terminal line of a 12 V, 2 kΩ source. A small load resistance gives a wide, low rectangle, a large one a tall, narrow rectangle; the matched load, at the middle of the line, gives the largest area.',
      },
      {
        type: 'formula',
        tex: 'P_L = \\frac{V_{TH}^2 \\cdot R_L}{(R_{TH} + R_L)^2} \\\\ P_{max} = \\frac{V_{TH}^2}{4 R_{TH}} \\quad \\text{when } R_L = R_{TH}',
        caption: 'Load power, and its maximum',
        where: [
          ['P_L', 'power delivered to the load, W'],
          ['P_{max}', 'the largest possible load power, reached with a matched load'],
        ],
      },
      {
        type: 'sim',
        id: 'max-power-transfer',
        params: { VTH: 7.5, RTH: 3200, RL: 1800 },
        caption: 'The source is the Thevenin equivalent found earlier (7.5 V, 3.2 kΩ), starting with the 1.8 kΩ load. Sweep $R_L$ and watch the operating point climb to the peak at $R_L = R_{TH}$ and fall again. The glows show where the heat goes: at the peak, the source’s own resistance gets exactly as much as the load.',
      },
      {
        type: 'example',
        title: 'Matching the example circuit',
        problem: 'For the Thevenin equivalent found earlier (7.5 V, 3.2 kΩ), find the maximum load power and compare it with the 1.8 kΩ and 6.8 kΩ loads.',
        steps: [
          'Matched load: $R_L$ = 3.2 kΩ, $P_{max}$ = 7.5² / (4 × 3.2 k) = 56.25 / 12.8 k = **4.39 mW**.',
          '1.8 kΩ: $I_L$ = 1.5 mA, so $P_L$ = (1.5 mA)² × 1.8 kΩ = **4.05 mW**.',
          '6.8 kΩ: $I_L$ = 0.75 mA, so $P_L$ = (0.75 mA)² × 6.8 kΩ = **3.83 mW**.',
          'The peak is broad: any load from half to twice $R_{TH}$ still gets at least 89 % of the maximum (exactly 8/9 at either end).',
        ],
        answer: '$P_{max}$ ≈ 4.39 mW at 3.2 kΩ; 4.05 mW at 1.8 kΩ and 3.83 mW at 6.8 kΩ',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Maximum power is not maximum efficiency',
        md: 'At the matched point the load and $R_{TH}$ carry the same current and have the same resistance, so they dissipate **equal** power: the efficiency is only 50 %. Matching is used where the signal is weak and every microwatt counts — antennas, RF links, some sensors and transducers. Where energy matters, the rule is the opposite: a power station, a battery or a bench supply is designed with $R_{TH}$ **much smaller** than the load, so nearly all the power reaches the load.',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: why the theorems hold, and where they stop',
        md:
          'Thevenin’s theorem rests on [[superposition theorem|superposition]]: in a linear network, the terminal voltage is the sum of a part caused by the internal sources (that is $V_{oc}$) and a part caused by the current you draw (that is $-I R_{TH}$, the voltage the dead network develops when you push current into it). Neither part depends on the load. The same idea works for AC networks with impedances, which you will use for amplifiers and filters.\n\n' +
          'It stops working when the network is **not linear**. A diode, a lamp whose filament resistance rises with temperature, or a supply that goes into current limiting has a terminal line that is not straight, so no single $V_{TH}$ and $R_{TH}$ fit all loads. You can still use a Thevenin model **around one operating point** — that is exactly what small-signal transistor models do.',
      },
      {
        type: 'keypoints',
        items: [
          'Seen from two terminals, a linear network is equivalent to $V_{TH}$ in series with $R_{TH}$ (Thevenin) or $I_N$ in parallel with $R_N$ (Norton).',
          '$V_{TH}$ is the open-circuit voltage. $R_{TH}$ is the resistance looking in with sources killed: voltage sources shorted, current sources opened. Or $R_{TH} = V_{oc}/I_{sc}$.',
          '$I_N = I_{sc} = V_{TH}/R_{TH}$ and $R_N = R_{TH}$. The equivalents match only at the terminals.',
          'For any load: $I_L = V_{TH}/(R_{TH} + R_L)$ and $V_L = V_{TH} R_L/(R_{TH} + R_L)$.',
          'Bench method: measure $V_{oc}$, then adjust a load until $V_L = V_{oc}/2$; then $R_L = R_{TH}$. Do not short real sources.',
          'Load power peaks at $R_L = R_{TH}$ with $P_{max} = V_{TH}^2/4R_{TH}$ — at 50 % efficiency. Power systems avoid matching; signal systems use it.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'When finding $R_{TH}$ by “killing” the sources, what do you do with an ideal current source?',
        choices: ['Replace it with a short circuit', 'Replace it with an open circuit', 'Replace it with its Thevenin resistance', 'Leave it in place'],
        answer: 1,
        explain: 'A killed source must deliver zero of whatever it controls. A current source set to zero amperes passes no current at all — an open circuit. A killed voltage source holds zero volts — a short.',
      },
      {
        type: 'numeric',
        q: 'A 24 V source feeds a divider of 10 kΩ (top) and 5.6 kΩ (bottom). The output terminals are across the 5.6 kΩ resistor. What is $V_{TH}$?',
        answer: 8.615,
        unit: 'V',
        tolerance: 0.01,
        calc: '24*5.6/(10+5.6)',
        explain: 'With the terminals open it is a plain divider: 24 V × 5.6 / 15.6 = 8.62 V.',
      },
      {
        type: 'numeric',
        q: 'For the same divider (10 kΩ top, 5.6 kΩ bottom), what is $R_{TH}$?',
        answer: 3590,
        unit: 'Ω',
        tolerance: 0.01,
        calc: 'par(10e3,5.6e3)',
        explain: 'Short the source: the two resistors are now in parallel as seen from the output. 10 k ∥ 5.6 k = 56 / 15.6 kΩ ≈ 3.59 kΩ.',
      },
      {
        type: 'numeric',
        q: 'A circuit has $V_{TH}$ = 6 V and $R_{TH}$ = 1.2 kΩ. What current flows in a 3.3 kΩ load?',
        answer: 0.0013333,
        unit: 'A',
        tolerance: 0.01,
        calc: '6/(1.2e3+3.3e3)',
        explain: '$I_L$ = 6 V / (1.2 k + 3.3 k) = 6 / 4.5 k = 1.33 mA.',
      },
      {
        type: 'tf',
        q: 'The Norton resistance of a network is equal to its Thevenin resistance.',
        answer: true,
        explain: 'Both are the resistance looking into the terminals with the sources killed, or $V_{oc}/I_{sc}$. Only the source and its connection differ.',
      },
      {
        type: 'match',
        q: 'Match each quantity with the way to find it.',
        pairs: [
          ['$V_{TH}$', 'voltage across the open terminals'],
          ['$I_N$', 'current through a short across the terminals'],
          ['$R_{TH}$', 'resistance looking in with the sources killed'],
          ['The load for maximum power', '$R_L = R_{TH}$'],
        ],
        explain: 'Open-circuit voltage, short-circuit current, and their ratio $R_{TH}$ describe the whole straight terminal line.',
      },
      {
        type: 'multi',
        q: 'A source with $R_{TH}$ = 50 Ω drives a load. Which statements are true? Select all that apply.',
        choices: [
          'A 50 Ω load receives the most power',
          'With a 50 Ω load the efficiency is 50 %',
          'A 500 Ω load gives higher efficiency than a 50 Ω load',
          'A 5 Ω load receives more power than a 50 Ω load',
        ],
        answer: [0, 1, 2],
        explain: 'Matching (50 Ω) gives maximum load power at 50 % efficiency. A larger load raises the efficiency ($R_L/(R_L + R_{TH})$ = 91 % at 500 Ω) but gets less power. A 5 Ω load gets much less power: most of the voltage is lost inside the source.',
      },
      {
        type: 'mcq',
        q: 'On the bench, a circuit reads 9.0 V with no load. You adjust a variable resistor across its output until the output reads 4.5 V, then measure the resistor: 680 Ω. What is $R_{TH}$?',
        choices: ['340 Ω', '680 Ω', '1.36 kΩ', 'It cannot be found without the short-circuit current'],
        answer: 1,
        explain: 'Half of $V_{oc}$ appears across the load when the load equals $R_{TH}$: the two resistances form an equal divider. So $R_{TH}$ = 680 Ω — no short circuit needed.',
      },
      { type: 'gen', exercise: 'thevenin-resistance' },
      { type: 'gen', exercise: 'norton-conversion' },
    ],
  });
})();
