/* AC networks, resonance, filters and the oscilloscope — the lesson figures of content/analog/ac2, as
 * theme-aware inline SVG. Exposed as EL.ac2Figs: one function per figure, each returning an <svg> string.
 * They are drawn with the builder of the AC basics lessons (EL.acFigs.start, content/analog/ac/figs.js, which is
 * the EL.dcFigs builder plus capacitor, coil, switch and plain shapes), so they share its look: ink for the
 * circuit, accent blue for the source or the total, analog orange for resistance and current, purple for the
 * inductive part and green for the capacitive part, muted gray for secondary text. Every color is a CSS variable;
 * the scope-trace colors are used on the dark scope screen only. All curves, waveforms and triangles are computed
 * from the formulas and values of the lessons.
 * A function that takes `solved` draws a worked example: without it the circuit or plot as given, with it the
 * same drawing with the results (for the example's `figure` and `solved` fields).
 *
 *   inductive-reactance:  lagWaves, xlChart, rlSeries, rlSeriesExample, rlParallel, rlParallelExample,
 *                         rlCrossover, realCoil, coilQExample
 *   phasors-impedance:    rotating, addition, plane, convertExample, quadrant, zPlane, rlcExample,
 *                         parallelExample, admittance, powerWaves, powerTriangle, motorExample
 *   resonance:            cross, frExample, threeCases, magnification, magExample, qCurves, bwExample,
 *                         tank, tankExample, energySwap, selectivity, radioExample
 *   passive-filters:      dbRuler, chainExample, firstOrder, bode, lowpassExample, cascade, secondOrder,
 *                         crossover, couplingExample, loading, pads, padExample
 *   oscilloscope:         frontPanel, reading, trigger, coupling, probe, compensation, phase, phaseExample,
 *                         lissajous, groundClip, blocks, riseExample, alias
 */
(function () {
  'use strict';
  const EL = window.EL;
  const start = EL.acFigs.start;
  const G = (EL.ac2Figs = {});
  const TAU = 2 * Math.PI;
  const RAD = Math.PI / 180;
  const r1 = (v) => (Math.round(v * 10) / 10).toString();
  const lg = (v) => Math.log(v) / Math.LN10;
  const SC = {
    bg: 'var(--c-scope-bg)', grid: 'var(--c-scope-grid)', text: 'var(--c-scope-text)',
    t1: 'var(--c-trace1)', t2: 'var(--c-trace2)', t3: 'var(--c-trace3)', t4: 'var(--c-trace4)',
  };

  /* ------------------------------------------------------------------ shared drawing helpers */

  /* phasor: an arrow of length len at angle deg (counterclockwise from +x) from (x, y); returns its tip */
  const ph = (b, x, y, len, deg, o) => {
    const tx = x + len * Math.cos(deg * RAD);
    const ty = y - len * Math.sin(deg * RAD);
    b.arrow(x, y, tx, ty, Object.assign({ w: 3, head: 10 }, o || {}));
    return [tx, ty];
  };
  /* arc of radius r around (x, y) from angle a0 to a1 (degrees, counterclockwise positive) */
  const arc = (b, x, y, r, a0, a1, o) => {
    const p0 = [x + r * Math.cos(a0 * RAD), y - r * Math.sin(a0 * RAD)];
    const p1 = [x + r * Math.cos(a1 * RAD), y - r * Math.sin(a1 * RAD)];
    b.path('M' + r1(p0[0]) + ',' + r1(p0[1]) + ' A' + r + ',' + r + ' 0 ' + (Math.abs(a1 - a0) > 180 ? 1 : 0) + ' ' + (a1 > a0 ? 0 : 1) + ' ' + r1(p1[0]) + ',' + r1(p1[1]),
      Object.assign({ c: b.C.ink, w: 1.4 }, o || {}));
  };
  /* right-angle mark at (x, y) with its legs toward (sx, 0) and (0, sy) */
  const corner = (b, x, y, sx, sy) => b.wire([[x + sx * 12, y], [x + sx * 12, y + sy * 12], [x, y + sy * 12]], { c: b.C.muted, w: 1.3 });
  /* one to three lines of text: the first bold in color c, the rest muted; o: {a, sz, dy} */
  const lines = (b, x, y, arr, c, o) => {
    o = o || {};
    (Array.isArray(arr) ? arr : [arr]).forEach((s, k) => {
      if (s) b.text(x, y + k * (o.dy || 17), s, k ? { a: o.a, sz: 12.5, c: b.C.muted } : { a: o.a, sz: o.sz || 13.5, b: 1, c: c || b.C.ink });
    });
  };
  /*
   * Right-angled triangle: leg A runs right from O (length w), leg B up (h > 0) or down (h < 0) from its end,
   * and the hypotenuse closes it from O. o: {arrows, cA, cB, cH, ang, r, la, lb, lh} (labels: string or array).
   */
  const tri = (b, O, w, h, o) => {
    const C = b.C;
    const up = h > 0;
    const P1 = [O[0] + w, O[1]];
    const P2 = [P1[0], O[1] - h];
    const cA = o.cA || C.analog;
    const cB = o.cB || C.field;
    const cH = o.cH || C.accent;
    b.poly([O, P1, P2], { fill: C.accent, op: 0.07 });
    if (o.arrows === false) {
      b.line(O[0], O[1], P1[0], P1[1], { c: cA, w: 3 });
      b.line(P1[0], P1[1], P2[0], P2[1], { c: cB, w: 3 });
      b.line(O[0], O[1], P2[0], P2[1], { c: cH, w: 3 });
    } else {
      b.arrow(O[0], O[1], P1[0], P1[1], { c: cA, w: 3, head: 10 });
      if (Math.abs(h) > 24) b.arrow(P1[0], P1[1], P2[0], P2[1] + (up ? 9 : -9), { c: cB, w: 3, head: 10 });
      else b.line(P1[0], P1[1], P2[0], P2[1], { c: cB, w: 3 });
      b.arrow(O[0], O[1], P2[0], P2[1], { c: cH, w: 3, head: 10 });
    }
    if (Math.abs(h) > 30 && w > 30) corner(b, P1[0], P1[1], -1, up ? -1 : 1);
    const deg = Math.atan2(h, w) / RAD;
    const r = o.r || 46;
    if (o.ang) {
      arc(b, O[0], O[1], r, 0, deg);
      const rr = r + (o.angOff || 20);
      b.text(O[0] + rr * Math.cos((deg / 2) * RAD) + (o.angDx || 0), O[1] - rr * Math.sin((deg / 2) * RAD) + 5, o.ang, { sz: 13.5, b: 1 });
    }
    const la = [].concat(o.la || []);
    if (up) lines(b, O[0] + w / 2, O[1] + 23, la, cA);
    else lines(b, O[0] + w / 2, O[1] - 12 - (la.length - 1) * 17, la, cA);
    const lb = [].concat(o.lb || []);
    lines(b, P1[0] + 12, O[1] - h / 2 + 5 - ((lb.length - 1) * 17) / 2, lb, cB, { a: 'l' });
    const lh = [].concat(o.lh || []);
    lines(b, O[0] + w / 2 - 14 + (o.lhDx || 0), O[1] - h / 2 + (up ? -10 - (lh.length - 1) * 17 : 20), lh, cH, { a: 'r' });
    return { P1, P2, deg };
  };
  /* a two-terminal part by kind: 'R', 'L' or 'C' */
  const part = (b, kind, x1, y1, x2, y2, o) => {
    o = o || {};
    if (kind === 'R') b.res(x1, y1, x2, y2, { c: o.c, len: o.len });
    else if (kind === 'L') b.coil(x1, y1, x2, y2, { c: o.c, wire: b.C.ink, flip: o.flip, n: o.n });
    else b.cap(x1, y1, x2, y2, { c: o.c, wire: b.C.ink });
  };
  /* a numbered marker */
  const badge = (b, x, y, n, o) => {
    b.circle(x, y, 9, { fill: (o && o.fill) || b.C.bg, c: b.C.ink, w: 1.6 });
    b.text(x, y + 4.5, n, { sz: 12.5, b: 1 });
  };
  /* text on a scope screen, with a halo in the screen color so that it stays readable over the graticule */
  const stext = (b, x, y, s, o) => {
    o = o || {};
    b.raw('<text x="' + r1(x) + '" y="' + r1(y) + '" text-anchor="' + ({ l: 'start', r: 'end' }[o.a] || 'middle') + '" style="font:600 ' + (o.sz || 12.5) + 'px var(--font-body);fill:' + (o.c || SC.text) +
      ';stroke:' + SC.bg + ';stroke-width:4;stroke-linejoin:round;paint-order:stroke">' + String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</text>');
  };
  /*
   * An oscilloscope screen: nx by ny divisions of d pixels, the top-left corner of the graticule at (x, y).
   * o: {nx, ny, foot (room for a line of settings under the graticule), ticks}. Returns {X, Y (divisions from
   * the center line to pixels), trace(fn(div) -> div, color), pts, foot(left, right, cl, cr)}.
   */
  const scope = (b, x, y, d, o) => {
    o = o || {};
    const nx = o.nx || 10;
    const ny = o.ny || 8;
    const cy = y + (ny * d) / 2;
    b.rect(x - 8, y - 8, nx * d + 16, ny * d + 16 + (o.foot ? 22 : 0), { fill: SC.bg, c: b.C.line, w: 1.5, r: 8 });
    for (let i = 0; i <= nx; i++) b.line(x + i * d, y, x + i * d, y + ny * d, { c: i === nx / 2 ? SC.text : SC.grid, w: 1, op: i === nx / 2 ? 0.55 : null });
    for (let j = 0; j <= ny; j++) b.line(x, y + j * d, x + nx * d, y + j * d, { c: j === ny / 2 ? SC.text : SC.grid, w: 1, op: j === ny / 2 ? 0.55 : null });
    if (o.ticks !== false && d >= 24) {
      for (let k = 1; k < nx * 5; k++) if (k % 5) b.line(x + (k * d) / 5, cy - 3, x + (k * d) / 5, cy + 3, { c: SC.text, w: 1, op: 0.55 });
      for (let k = 1; k < ny * 5; k++) if (k % 5) b.line(x + (nx * d) / 2 - 3, y + (k * d) / 5, x + (nx * d) / 2 + 3, y + (k * d) / 5, { c: SC.text, w: 1, op: 0.55 });
    }
    const S = { x, y, d, nx, ny, cy, X: (dv) => x + dv * d, Y: (dv) => cy - dv * d };
    const lim = (v) => Math.max(-ny / 2, Math.min(ny / 2, v));
    S.pts = (arr, c, q) => b.wire(arr.map((p) => [S.X(p[0]), S.Y(lim(p[1]))]), Object.assign({ c: c || SC.t1, w: 2.2 }, q || {}));
    S.trace = (fn, c, q) => {
      const n = (q && q.n) || 400;
      const arr = [];
      for (let k = 0; k <= n; k++) arr.push([(k / n) * nx, fn((k / n) * nx)]);
      S.pts(arr, c, q);
    };
    S.foot = (left, right, cl, cr) => {
      if (left) b.text(x, y + ny * d + 21, left, { a: 'l', sz: 12.5, b: 1, c: cl || SC.t1 });
      if (right) b.text(x + nx * d, y + ny * d + 21, right, { a: 'r', sz: 12.5, b: 1, c: cr || SC.text });
    };
    /* a dimension arrow on the screen between two points given in divisions, with a label */
    S.dim = (x1, y1, x2, y2, s, q) => {
      q = q || {};
      b.arrow(S.X(x1), S.Y(y1), S.X(x2), S.Y(y2), { c: q.c || SC.t3, both: true, w: 1.6, head: 7 });
      if (s) stext(b, (S.X(x1) + S.X(x2)) / 2 + (q.dx || 0), (S.Y(y1) + S.Y(y2)) / 2 + (q.dy == null ? -8 : q.dy), s, { c: q.c || SC.t3, a: q.a, sz: q.sz });
    };
    S.guide = (x1, y1, x2, y2, c) => b.line(S.X(x1), S.Y(y1), S.X(x2), S.Y(y2), { c: c || SC.t3, w: 1.2, dash: '4 4' });
    return S;
  };
  const kHz = (v) => (v >= 1e6 ? v / 1e6 + ' MHz' : v >= 1000 ? v / 1000 + ' kHz' : v + ' Hz');

  /* ====================================================================== inductive reactance and RL circuits */

  /* Why the coil voltage leads: i and v_L against angle, and the same thing as phasors. */
  G.lagWaves = function () {
    const b = start(748, 318, 'Left: the current through an inductor and the voltage across it, plotted over one and a quarter cycles. The voltage is at its peak where the current crosses zero at its steepest and is zero where the current is flat at its peak, so the voltage wave is a quarter cycle, 90 degrees, ahead of the current. Right: the same as two phasors turning counterclockwise, the voltage phasor 90 degrees ahead of the current phasor');
    const C = b.C;
    b.panel(8, 8, 500, 302, 'Against time: the voltage peaks a quarter-cycle early');
    const P = b.plot({ x: 62, y: 62, w: 420, h: 168, x0: 0, x1: 450, y0: -1.2, y1: 1.2 });
    P.xticks([0, 90, 180, 270, 360, 450], (v) => v + '°');
    P.axes({ zero: true });
    P.curve((th) => Math.sin(th * RAD), 0, 450, { c: C.analog, w: 2.6 });
    P.curve((th) => Math.cos(th * RAD), 0, 450, { c: C.field, w: 2.6 });
    b.text(P.X(124), P.Y(0.98), 'i', { sz: 15, b: 1, it: 1, c: C.analog });
    b.text(P.X(318), P.Y(0.98), 'v_L', { sz: 15, b: 1, it: 1, c: C.field });
    b.dim(P.X(0), P.Y(1) - 11, P.X(90), P.Y(1) - 11, { c: C.ink, w: 1.4, head: 6 });
    b.text(P.X(45), P.Y(1) - 17, '90°', { sz: 12.5, b: 1 });
    badge(b, P.X(180), P.Y(-1), '1');
    badge(b, P.X(270), P.Y(0), '2');
    const note = (y, n, s) => {
      badge(b, 34, y - 4.5, n, { fill: 'none' });
      b.text(52, y, s, { a: 'l', sz: 12.5 });
    };
    note(268, '1', 'i crosses zero, changing at its fastest: v_L is at a peak');
    note(292, '2', 'i is flat at its peak, not changing at all: v_L is zero');
    b.panel(516, 8, 224, 302, 'As phasors');
    const ox = 590;
    const oy = 200;
    b.line(ox - 40, oy, ox + 130, oy, { c: C.line, w: 1.2 });
    b.line(ox, oy + 40, ox, oy - 130, { c: C.line, w: 1.2 });
    ph(b, ox, oy, 112, 0, { c: C.analog, head: 11 });
    ph(b, ox, oy, 112, 90, { c: C.field, head: 11 });
    b.text(ox + 116, oy + 20, 'I', { sz: 15, b: 1, c: C.analog });
    b.text(ox - 18, oy - 100, 'V_L', { sz: 15, b: 1, c: C.field });
    arc(b, ox, oy, 30, 0, 90);
    b.text(ox + 36, oy - 26, '90°', { a: 'l', sz: 12.5, b: 1 });
    b.loop(ox + 62, oy - 74, 22, { c: C.muted, ccw: true, from: 30, sweep: 250, w: 1.6, head: 7 });
    b.text(628, 270, 'both turn counterclockwise,', { sz: 12, c: C.muted });
    b.text(628, 287, 'V_L a quarter-turn ahead of I', { sz: 12, c: C.muted });
    return b.svg();
  };

  /* X_L of the 10 mH coil of the table against frequency on log axes, with a capacitor's X_C for contrast. */
  G.xlChart = function () {
    const b = start(672, 392, 'Reactance against frequency on logarithmic axes, from 10 hertz to 10 megahertz. The inductive reactance of a 10 millihenry coil is a straight line rising one decade for each decade of frequency: 3.77 ohms at 60 hertz, 62.8 ohms at 1 kilohertz, 628 ohms at 10 kilohertz, 6.28 kilohms at 100 kilohertz and 62.8 kilohms at 1 megahertz. For contrast, the capacitive reactance of a 1 microfarad capacitor is a line falling at the same rate');
    const C = b.C;
    const P = b.plot({ x: 88, y: 28, w: 500, h: 296, x0: 10, x1: 1e7, y0: -1, y1: 6, log: true });
    P.xticks([10, 100, 1e3, 1e4, 1e5, 1e6, 1e7], (v) => ['10 Hz', '100 Hz', '1 kHz', '10 kHz', '100 kHz', '1 MHz', '10 MHz'][Math.round(lg(v)) - 1]);
    P.yticks([-1, 0, 1, 2, 3, 4, 5, 6], (v) => ['0.1 Ω', '1 Ω', '10 Ω', '100 Ω', '1 kΩ', '10 kΩ', '100 kΩ', '1 MΩ'][v + 1]);
    P.axes();
    const xl = (f) => TAU * f * 0.01;
    const xc = (f) => 1 / (TAU * f * 1e-6);
    P.curve((f) => lg(xc(f)), 10, 1 / (TAU * 0.1 * 1e-6), { c: C.muted, w: 2.2, n: 40, dash: '7 5' });
    P.curve((f) => lg(xl(f)), 10, 1e7, { c: C.accent, w: 2.6, n: 40 });
    b.text(P.X(4e6), P.Y(lg(xl(4e6))) - 12, 'X_L of 10 mH', { a: 'r', sz: 14, b: 1, c: C.accent });
    b.text(P.X(13), P.Y(lg(xc(13))) - 10, 'X_C of 1 µF, for contrast', { a: 'l', sz: 13, b: 1, c: C.muted });
    [[60, '60 Hz: 3.77 Ω'], [1e3, '1 kHz: 62.8 Ω'], [1e4, '10 kHz: 628 Ω'], [1e5, '100 kHz: 6.28 kΩ'], [1e6, '1 MHz: 62.8 kΩ']].forEach((m) => {
      const x = P.X(m[0]);
      const y = P.Y(lg(xl(m[0])));
      b.dot(x, y, { c: C.accent, r: 4.5 });
      if (m[0] === 1e3) b.text(x - 10, y - 9, m[1], { a: 'r', sz: 13, b: 1, c: C.accent });
      else b.text(x + 11, y + 17, m[1], { a: 'l', sz: 13, b: 1, c: C.accent });
    });
    b.text(P.X(10) + 12, P.Y(6) + 20, 'ten times the frequency:', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(10) + 12, P.Y(6) + 37, 'ten times the reactance', { a: 'l', sz: 12.5, c: C.muted });
    b.text(88, 16, 'reactance', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(1e4), 384, 'frequency (each step is ten times the one before)', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Series RL: the voltage triangle and the impedance triangle. */
  G.rlSeries = function () {
    const b = start(748, 326, 'Two right-angled triangles for a series RL circuit. Voltages: the resistor voltage lies along the current, the coil voltage points 90 degrees ahead of it, and the source voltage is the diagonal, an angle theta ahead of the current. Oppositions: resistance R along the bottom, inductive reactance X L up the side, and the impedance Z along the diagonal, with the same angle theta');
    const C = b.C;
    const one = (x0, title, la, lb, lh, foot, volt) => {
      b.panel(x0, 8, 362, 310, title);
      const O = [x0 + 50, 206];
      const t = tri(b, O, 186, 128, { arrows: volt, ang: 'θ', r: 52, la, lb, lh });
      if (volt) {
        b.arrow(t.P1[0] + 16, O[1], t.P1[0] + 72, O[1], { c: C.muted, w: 1.6, head: 8, dash: '5 4' });
        b.text(t.P1[0] + 82, O[1] + 5, 'I', { a: 'l', sz: 14, b: 1, c: C.muted });
      }
      b.text(x0 + 181, 278, foot[0], { sz: 13.5, b: 1 });
      b.text(x0 + 181, 299, foot[1], { sz: 12.5, c: C.muted });
    };
    one(8, 'The voltages add at right angles', ['V_R = I R', 'in step with the current'], ['V_L = I X_L', '90° ahead of', 'the current'], ['V_S', 'the source'],
      ['V_S = √(V_R² + V_L²)', 'the source voltage leads the current by θ'], true);
    one(378, 'So do the oppositions: the impedance triangle', ['R', 'resistance'], ['X_L', 'reactance'], ['Z', 'impedance'],
      ['Z = √(R² + X_L²)   and   tan θ = X_L / R', 'the same triangle, with every side divided by I'], false);
    return b.svg();
  };

  /* Worked example: 680 Ω and 100 mH in series across 10 V rms at 1 kHz. */
  G.rlSeriesExample = function (solved) {
    const b = start(solved ? 748 : 560, solved ? 286 : 226, solved
      ? 'The series RL circuit solved. The current is 10.8 milliamps; the resistor has 7.34 volts across it and the coil, with a reactance of 628 ohms, 6.79 volts. Drawn to scale as a right-angled triangle, 7.34 volts along the bottom and 6.79 volts up the side give a diagonal of 10 volts at 42.7 degrees; the matching oppositions are 680 ohms, 628 ohms and an impedance of 926 ohms'
      : 'A 10 volt rms, 1 kilohertz source in series with a 680 ohm resistor and a 100 millihenry coil');
    const C = b.C;
    const xs = solved ? 96 : 150;
    const xr = xs + 190;
    b.wire([[xs, 110], [xs, 56], [xs + 30, 56]]);
    b.res(xs + 30, 56, xr - 30, 56, { c: solved ? C.analog : C.ink });
    b.wire([[xr - 30, 56], [xr, 56]]);
    b.coil(xr, 56, xr, 186, { c: solved ? C.field : C.ink, wire: C.ink });
    b.wire([[xr, 186], [xs, 186], [xs, 130]]);
    b.acsrc(xs, 121);
    b.text(xs - 24, 117, '10 V rms', { a: 'r', sz: 13.5, b: 1 });
    b.text(xs - 24, 135, '1 kHz', { a: 'r', sz: 13.5, b: 1 });
    b.text(xs + 95, solved ? 22 : 34, 'R = 680 Ω', { sz: 13.5, b: 1 });
    b.text(xr + 22, solved ? 106 : 126, 'L = 100 mH', { a: 'l', sz: 13.5, b: 1 });
    if (solved) {
      b.text(xs + 95, 40, 'V_R = 7.34 V', { sz: 13.5, b: 1, c: C.analog });
      b.text(xr + 22, 124, 'X_L = 628 Ω', { a: 'l', sz: 13, c: C.muted });
      b.text(xr + 22, 143, 'V_L = 6.79 V', { a: 'l', sz: 13.5, b: 1, c: C.field });
      b.dim(xs + 60, 186, xs + 130, 186, { w: 2, head: 8 });
      b.text(xs + 95, 208, 'I = 10.8 mA', { sz: 13.5, b: 1, c: C.analog });
      // the triangle, to scale: 20 px per volt
      tri(b, [462, 196], 146.8, 135.8, { ang: '42.7°', r: 44, angOff: 26, la: ['V_R = 7.34 V', 'R = 680 Ω'], lb: ['V_L = 6.79 V', 'X_L = 628 Ω'], lh: ['V_S = 10 V', 'Z = 926 Ω'] });
      b.text(540, 262, 'drawn to scale: 7.34 V and 6.79 V at right angles make 10 V, not 14.1 V', { sz: 12.5, c: C.muted });
    }
    return b.svg();
  };

  /* the parallel RL circuit: source, R and L side by side */
  const rlPar = (b, xs, xr, xl, yt, yb, o) => {
    const C = b.C;
    const ym = (yt + yb) / 2;
    b.wire([[xs, ym - 14], [xs, yt], [xl, yt], [xl, yt + 8]]);
    b.wire([[xs, ym + 14], [xs, yb], [xl, yb], [xl, yb - 8]]);
    b.acsrc(xs, ym);
    b.res(xr, yt, xr, yb, { c: o.color ? C.analog : C.ink });
    b.coil(xl, yt + 8, xl, yb - 8, { c: o.color ? C.field : C.ink, wire: C.ink });
    b.dot(xr, yt);
    b.dot(xr, yb);
  };

  /* Parallel RL: the branch currents and the current triangle. */
  G.rlParallel = function () {
    const b = start(748, 326, 'Left: a source across a resistor and a coil in parallel; the source current I T splits into the resistor current I R and the coil current I L. Right: the current triangle. The resistor current lies along the shared voltage, the coil current points 90 degrees behind it, and the total current is the diagonal, an angle theta behind the voltage');
    const C = b.C;
    b.panel(8, 8, 362, 310, 'One voltage across both branches');
    rlPar(b, 70, 196, 290, 76, 216, { color: true });
    b.text(46, 150, 'V', { a: 'r', sz: 15, b: 1, c: C.accent });
    b.flow(128, 76, 1, 0, C.accent);
    b.text(128, 62, 'I_T', { sz: 14, b: 1, c: C.accent });
    b.flow(196, 104, 0, 1, C.analog);
    b.flow(290, 104, 0, 1, C.field);
    b.text(214, 109, 'I_R', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text(214, 188, 'R', { a: 'l', sz: 14, b: 1 });
    b.text(308, 109, 'I_L', { a: 'l', sz: 13.5, b: 1, c: C.field });
    b.text(308, 151, 'L', { a: 'l', sz: 14, b: 1 });
    b.text(118, 258, 'I_R = V / R', { sz: 13.5, b: 1, c: C.analog });
    b.text(262, 258, 'I_L = V / X_L', { sz: 13.5, b: 1, c: C.field });
    b.text(189, 284, 'each branch draws its own current from the same V', { sz: 12.5, c: C.muted });
    b.panel(378, 8, 362, 310, 'The currents add at right angles');
    const O = [424, 78];
    const t = tri(b, O, 172, -124, { ang: 'θ', r: 52, la: ['I_R', 'in step with the voltage'], lb: ['I_L', '90° behind', 'the voltage'], lh: ['I_T', 'from the source'] });
    b.arrow(t.P1[0] + 16, O[1], t.P1[0] + 72, O[1], { c: C.muted, w: 1.6, head: 8, dash: '5 4' });
    b.text(t.P1[0] + 82, O[1] + 5, 'V', { a: 'l', sz: 14, b: 1, c: C.muted });
    b.text(559, 258, 'I_T = √(I_R² + I_L²)   and   tan θ = I_L / I_R', { sz: 13.5, b: 1 });
    b.text(559, 284, 'the total current lags the voltage by θ', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: 1 kΩ and 50 mH in parallel across 12 V rms at 2 kHz. */
  G.rlParallelExample = function (solved) {
    const b = start(solved ? 748 : 560, solved ? 300 : 226, solved
      ? 'The parallel RL circuit solved. The resistor takes 12.0 milliamps and the coil, with a reactance of 628 ohms, 19.1 milliamps. Drawn to scale as a right-angled triangle, 12.0 milliamps along the top and 19.1 milliamps down the side give a total of 22.6 milliamps, 57.9 degrees behind the voltage; the impedance is 532 ohms'
      : 'A 12 volt rms, 2 kilohertz source across a 1 kilohm resistor in parallel with a 50 millihenry coil');
    const C = b.C;
    const xs = solved ? 96 : 150;
    rlPar(b, xs, xs + 120, xs + 226, 56, 186, { color: solved });
    b.text(xs - 24, 117, '12 V rms', { a: 'r', sz: 13.5, b: 1 });
    b.text(xs - 24, 135, '2 kHz', { a: 'r', sz: 13.5, b: 1 });
    b.text(xs + 138, solved ? 144 : 126, 'R = 1 kΩ', { a: 'l', sz: 13.5, b: 1 });
    b.text(xs + 246, solved ? 144 : 126, 'L = 50 mH', { a: 'l', sz: 13.5, b: 1 });
    if (solved) {
      b.flow(xs + 120, 84, 0, 1, C.analog);
      b.flow(xs + 226, 84, 0, 1, C.field);
      b.text(xs + 138, 90, '12.0 mA', { a: 'l', sz: 13.5, b: 1, c: C.analog });
      b.text(xs + 246, 90, '19.1 mA', { a: 'l', sz: 13.5, b: 1, c: C.field });
      b.text(xs + 246, 162, 'X_L = 628 Ω', { a: 'l', sz: 13, c: C.muted });
      b.flow(xs + 58, 56, 1, 0, C.accent);
      b.text(xs + 58, 40, 'I_T = 22.6 mA', { sz: 13.5, b: 1, c: C.accent });
      b.text(xs + 113, 222, 'Z = 12 V / 22.6 mA = 532 Ω', { sz: 13.5, b: 1 });
      b.text(xs + 113, 242, 'smaller than either branch', { sz: 12.5, c: C.muted });
      // the current triangle, to scale: 7 px per milliamp
      const O = [500, 66];
      const t = tri(b, O, 84, -133.7, { ang: '57.9°', r: 38, angOff: 24, angDx: 8, la: ['I_R = 12.0 mA'], lb: ['I_L = 19.1 mA', '90° behind V'], lh: ['I_T = 22.6 mA'] });
      b.arrow(t.P1[0] + 16, O[1], t.P1[0] + 66, O[1], { c: C.muted, w: 1.6, head: 8, dash: '5 4' });
      b.text(t.P1[0] + 76, O[1] + 5, 'V', { a: 'l', sz: 14, b: 1, c: C.muted });
      b.text(552, 242, 'drawn to scale: 12.0 mA and 19.1 mA', { sz: 12.5, c: C.muted });
      b.text(552, 259, 'at right angles make 22.6 mA, not 31.1 mA', { sz: 12.5, c: C.muted });
    }
    return b.svg();
  };

  /* The frequency where X_L = R: the shares of the voltage and the phase angle against frequency (680 Ω, 100 mH). */
  G.rlCrossover = function () {
    const b = start(720, 404, 'Two plots against frequency on a logarithmic axis for 680 ohms in series with 100 millihenrys. Top: the resistor voltage, as a fraction of the source voltage, falls from nearly 1 toward 0 while the coil voltage rises from nearly 0 toward 1; they cross at 1.08 kilohertz, where each is 0.707 of the source voltage. Bottom: the phase angle rises from near 0 degrees to near 90 degrees and is 45 degrees at 1.08 kilohertz');
    const C = b.C;
    const fc = 680 / (TAU * 0.1);
    const xt = [100, 200, 500, 1000, 2000, 5000, 10000];
    const P = b.plot({ x: 84, y: 34, w: 500, h: 170, x0: 100, x1: 10000, y0: 0, y1: 1.2, log: true });
    P.xticks(xt, () => '');
    P.yticks([0, 0.5, 0.707, 1], (v) => String(v));
    P.axes();
    b.guide(P.X(fc), 34, P.X(fc), 372);
    P.curve((f) => 1 / Math.hypot(1, f / fc), 100, 10000, { c: C.analog, w: 2.6 });
    P.curve((f) => (f / fc) / Math.hypot(1, f / fc), 100, 10000, { c: C.field, w: 2.6 });
    b.dot(P.X(fc), P.Y(0.707), { c: C.ink, r: 4.5 });
    b.text(P.X(130), P.Y(0.99) + 22, 'V_R / V_S', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text(P.X(190), P.Y(0.05), 'V_L / V_S', { a: 'l', sz: 13.5, b: 1, c: C.field });
    b.text(P.X(fc) + 9, P.Y(1.08), 'X_L = R: each has 0.707 of V_S', { a: 'l', sz: 13, b: 1 });
    b.text(84, 22, 'share of the source voltage', { a: 'l', sz: 12.5, c: C.muted });
    const Q = b.plot({ x: 84, y: 244, w: 500, h: 110, x0: 100, x1: 10000, y0: 0, y1: 96, log: true });
    Q.xticks(xt, (v) => kHz(v));
    Q.yticks([0, 45, 90], (v) => v + '°');
    Q.axes();
    Q.curve((f) => Math.atan(f / fc) / RAD, 100, 10000, { c: C.accent, w: 2.6 });
    b.dot(Q.X(fc), Q.Y(45), { c: C.accent, r: 4.5 });
    b.text(Q.X(fc) + 12, Q.Y(45) + 18, 'θ = 45°', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(84, 232, 'phase angle θ', { a: 'l', sz: 12.5, c: C.muted });
    b.text(Q.X(fc), 396, 'f = R / (2πL) = 1.08 kHz', { sz: 13, b: 1 });
    b.text(Q.X(8000), 396, 'frequency', { sz: 12.5, c: C.muted });
    const tx = 600;
    b.text(tx, 62, 'R = 680 Ω', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 80, 'L = 100 mH', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 98, 'τ = 147 µs', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 132, 'below: nearly', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 149, 'resistive', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 178, 'above: the coil', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 195, 'takes over', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* a real coil drawn as L in series with its winding resistance, inside a dashed outline */
  const realCoilPart = (b, x, y, w, o) => {
    const C = b.C;
    b.box(x + 34, y - 30, w - 68, 60, { c: C.muted, dash: '6 5', w: 1.4, r: 10 });
    b.coil(x, y, x + w / 2, y, { c: o.c ? C.field : C.ink, wire: C.ink });
    b.res(x + w / 2, y, x + w, y, { c: o.c ? C.analog : C.ink, len: 44 });
  };

  /* A real coil is L in series with its winding resistance; Q is the slope of its impedance triangle. */
  G.realCoil = function () {
    const b = start(748, 300, 'Left: a real coil drawn as an ideal inductance L in series with the resistance r s of its winding. Middle and right: its impedance triangle to scale for two coils. With Q equal to 2 the reactance is twice the resistance and the angle is 63.4 degrees; with Q equal to 10 the triangle is tall and thin and the angle is 84.3 degrees, close to the 90 degrees of an ideal inductor');
    const C = b.C;
    b.panel(8, 8, 280, 284, 'What a real coil is');
    realCoilPart(b, 38, 130, 220, { c: true });
    b.term(38, 130);
    b.term(258, 130);
    b.text(93, 88, 'L', { sz: 14, b: 1, c: C.field });
    b.text(203, 88, 'r_s', { sz: 14, b: 1, c: C.analog });
    b.text(93, 184, 'the inductance', { sz: 12.5, c: C.muted });
    b.text(203, 184, 'the wire’s', { sz: 12.5, c: C.muted });
    b.text(203, 201, 'resistance', { sz: 12.5, c: C.muted });
    b.text(148, 246, 'Q = X_L / r_s', { sz: 14, b: 1 });
    b.text(148, 268, 'both inside one component', { sz: 12.5, c: C.muted });
    const one = (x0, w, title, q, ang, note) => {
      b.panel(x0, 8, w, 284, title);
      const hh = 160;
      const ww = hh / q;
      const O = [x0 + w / 2 - ww / 2 - 18, 232];
      tri(b, O, ww, hh, { arrows: false, ang, r: q > 5 ? 34 : 40, angOff: q > 5 ? 30 : 22, angDx: q > 5 ? 22 : 6, la: ['r_s'], lb: ['X_L'], lh: ['Z'], lhDx: q > 5 ? 6 : 0 });
      b.text(x0 + w / 2, 278, note, { sz: 12.5, c: C.muted });
    };
    one(296, 218, 'Q = 2: a lossy coil', 2, '63.4°', 'X_L is only twice r_s');
    one(522, 218, 'Q = 10: close to ideal', 10, '84.3°', 'X_L is ten times r_s');
    return b.svg();
  };

  /* Worked example: a 50 mH coil with 12 Ω of winding resistance at 1 kHz. */
  G.coilQExample = function (solved) {
    const b = start(solved ? 700 : 520, solved ? 262 : 190, solved
      ? 'The coil solved: at 1 kilohertz its reactance is 314 ohms, 26.2 times its 12 ohm resistance, so Q is 26.2. Its impedance triangle drawn to scale is a thin sliver, 12 ohms wide and 314 ohms tall, with an angle of 87.8 degrees'
      : 'A 50 millihenry coil with 12 ohms of winding resistance, drawn as an inductance in series with a resistance, measured at 1 kilohertz');
    const C = b.C;
    const x0 = solved ? 40 : 130;
    realCoilPart(b, x0, 96, 260, { c: solved });
    b.term(x0, 96);
    b.term(x0 + 260, 96);
    b.text(x0 + 65, 54, 'L = 50 mH', { sz: 13.5, b: 1 });
    b.text(x0 + 195, 54, 'r_s = 12 Ω', { sz: 13.5, b: 1 });
    b.text(x0 + 130, 152, 'at f = 1 kHz', { sz: 13.5, b: 1 });
    if (solved) {
      b.text(x0 + 130, 190, 'X_L = 2π × 1 kHz × 50 mH = 314 Ω', { sz: 13.5, b: 1, c: C.field });
      b.text(x0 + 130, 214, 'Q = 314 / 12 = 26.2', { sz: 13.5, b: 1 });
      // to scale: 0.6 px per ohm
      tri(b, [500, 222], 7.2, 188.5, { arrows: false, la: ['r_s = 12 Ω'], lb: ['X_L = 314 Ω', 'drawn to scale'], lh: ['Z = 314.4 Ω', 'θ = 87.8°'] });
    }
    return b.svg();
  };
  /* ====================================================================== phasors, complex numbers, impedance */

  /* A rotating phasor and the sine wave that the height of its tip traces, at three instants. */
  G.rotating = function () {
    const b = start(748, 306, 'Left: a phasor of length V p turning counterclockwise, shown at 50, 130 and 250 degrees. Right: the height of its tip plotted against the angle turned through is one cycle of a sine wave; the three positions of the arrow give the three marked points of the wave');
    const C = b.C;
    const cx = 128;
    const cy = 146;
    const R = 88;
    b.line(cx - R - 14, cy, cx + R + 14, cy, { c: C.line, w: 1.2 });
    b.line(cx, cy - R - 14, cx, cy + R + 14, { c: C.line, w: 1.2 });
    b.circle(cx, cy, R, { c: C.muted, w: 1.2, dash: '3 5' });
    const P = b.plot({ x: 296, y: cy - 1.25 * R, w: 420, h: 2.5 * R, x0: 0, x1: 360, y0: -1.25, y1: 1.25 });
    P.xticks([0, 90, 180, 270, 360], (v) => v + '°');
    P.axes({ zero: true });
    P.curve((th) => Math.sin(th * RAD), 0, 360, { c: C.accent, w: 2.6 });
    [[130, '2'], [250, '3'], [50, '1']].forEach((m) => {
      const main = m[0] === 50;
      const v = Math.sin(m[0] * RAD);
      const t = ph(b, cx, cy, R, m[0], { c: main ? C.accent : C.muted, w: main ? 3 : 1.8, head: main ? 11 : 8 });
      b.guide(t[0], t[1], P.X(m[0]), P.Y(v));
      b.dot(P.X(m[0]), P.Y(v), { c: C.accent, r: 4.5 });
      badge(b, t[0] + 15 * Math.cos(m[0] * RAD), t[1] - 15 * Math.sin(m[0] * RAD), m[1]);
      badge(b, P.X(m[0]) + (m[0] === 250 ? -15 : 15), P.Y(v) + (v > 0 ? -12 : 12), m[1]);
    });
    arc(b, cx, cy, 30, 0, 50);
    b.text(cx + 40, cy - 11, 'ωt', { a: 'l', sz: 13.5, b: 1 });
    b.text(cx + 12, cy - 46, 'V_p', { a: 'r', sz: 14, b: 1, c: C.accent });
    b.line(P.X(50), P.Y(0), P.X(50), P.Y(Math.sin(50 * RAD)), { c: C.analog, w: 2 });
    b.text(P.X(50) - 7, P.Y(0.36), 'v', { a: 'r', sz: 15, b: 1, it: 1, c: C.analog });
    b.text(cx, 290, 'the arrow turns counterclockwise at ω', { sz: 12.5, c: C.muted });
    b.text(P.X(180), 290, 'v = V_p sin(ωt): the height of the arrow’s tip', { sz: 13, b: 1 });
    b.text(P.X(360), P.Y(1.25) + 12, 'angle turned through, ωt', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Two 5 V waves added in phase, 90° apart and 180° apart: phasors tip to tail above, the waves below. */
  G.addition = function () {
    const b = start(748, 336, 'Two 5 volt sine waves added three ways, each shown as phasors placed tip to tail and as waveforms. In phase they add to 10 volts. With one 90 degrees ahead of the other they add to 7.07 volts, at 45 degrees. With one 180 degrees from the other they cancel to zero');
    const C = b.C;
    const u = 11; // px per volt in the phasor drawings
    const cases = [
      { t: 'In phase', phi: 0, sum: '10 V', note: '5 + 5 = 10 V' },
      { t: '90° apart', phi: 90, sum: '7.07 V', note: '√(5² + 5²) = 7.07 V' },
      { t: '180° apart', phi: 180, sum: '0 V', note: '5 − 5 = 0: they cancel' },
    ];
    cases.forEach((s, k) => {
      const x0 = 8 + k * 247;
      b.panel(x0, 8, 238, 320, s.t);
      const ox = x0 + 52;
      const oy = 118;
      const a = ph(b, ox, oy, 5 * u, 0, { c: C.analog });
      b.text(ox + 26, oy + 19, 'A', { sz: 13.5, b: 1, c: C.analog });
      if (s.phi === 0) {
        ph(b, a[0], a[1], 5 * u, 0, { c: C.field });
        b.text(a[0] + 28, oy + 19, 'B', { sz: 13.5, b: 1, c: C.field });
        ph(b, ox, oy - 18, 10 * u, 0, { c: C.accent });
        b.text(ox + 55, oy - 28, 'A + B = 10 V', { sz: 13.5, b: 1, c: C.accent });
      } else if (s.phi === 90) {
        ph(b, a[0], a[1], 5 * u, 90, { c: C.field });
        b.text(a[0] + 12, oy - 24, 'B', { a: 'l', sz: 13.5, b: 1, c: C.field });
        ph(b, ox, oy, 5 * u * Math.SQRT2, 45, { c: C.accent });
        b.text(ox + 14, oy - 40, '7.07 V', { a: 'r', sz: 13.5, b: 1, c: C.accent });
        arc(b, ox, oy, 24, 0, 45);
        b.text(ox + 30, oy - 7, '45°', { a: 'l', sz: 12.5, b: 1 });
      } else {
        ph(b, a[0], a[1] - 18, 5 * u, 180, { c: C.field });
        b.text(ox + 26, oy - 28, 'B', { sz: 13.5, b: 1, c: C.field });
        b.guide(a[0], a[1], a[0], a[1] - 18);
        b.dot(ox, oy, { c: C.accent, r: 5 });
        b.text(ox + 72, oy + 5, 'A + B = 0', { a: 'l', sz: 13.5, b: 1, c: C.accent });
      }
      const P = b.plot({ x: x0 + 44, y: 158, w: 176, h: 112, x0: 0, x1: 360, y0: -11.5, y1: 11.5 });
      P.yticks([-10, 0, 10], (v) => (v ? (v > 0 ? '+10' : '−10') : '0'));
      P.axes({ zero: true });
      P.curve((th) => 5 * Math.sin(th * RAD), 0, 360, { c: C.analog, w: 1.8 });
      P.curve((th) => 5 * Math.sin((th + s.phi) * RAD), 0, 360, { c: C.field, w: 1.8, dash: s.phi ? null : '6 5' });
      P.curve((th) => 5 * Math.sin(th * RAD) + 5 * Math.sin((th + s.phi) * RAD), 0, 360, { c: C.accent, w: 2.8 });
      b.text(x0 + 119, 300, s.note, { sz: 13, b: 1 });
      b.text(x0 + 119, 318, k === 0 ? 'the sum wave peaks at ' + s.sum : k === 1 ? 'the sum wave peaks at ' + s.sum : 'the sum wave is flat', { sz: 12.5, c: C.muted });
    });
    return b.svg();
  };

  /* axes of a complex plane with unit u and its origin at (ox, oy); nx, ny: [min, max] in units */
  const cplane = (b, ox, oy, u, nx, ny, o) => {
    const C = b.C;
    o = o || {};
    b.arrow(ox + nx[0] * u - 10, oy, ox + nx[1] * u + 16, oy, { c: C.muted, w: 1.4, head: 8 });
    b.arrow(ox, oy - ny[0] * u + 10, ox, oy - ny[1] * u - 16, { c: C.muted, w: 1.4, head: 8 });
    const st = o.step || 1;
    for (let k = Math.ceil(nx[0] / st) * st; k <= nx[1]; k += st) {
      if (!k) continue;
      b.line(ox + k * u, oy - 4, ox + k * u, oy + 4, { c: C.muted, w: 1.2 });
      if (o.labels !== false) b.text(ox + k * u, oy + (o.xBelow === false ? -9 : 19), String(k).replace('-', '−'), { sz: 12, c: C.muted });
    }
    for (let k = Math.ceil(ny[0] / st) * st; k <= ny[1]; k += st) {
      if (!k) continue;
      b.line(ox - 4, oy - k * u, ox + 4, oy - k * u, { c: C.muted, w: 1.2 });
      if (o.labels !== false) b.text(ox - 9, oy - k * u + 4, (k < 0 ? '−j' : 'j') + Math.abs(k), { a: 'r', sz: 12, c: C.muted });
    }
    b.text(ox + nx[1] * u + 18, oy + (o.xBelow === false ? 19 : -9), o.re || 'real', { a: 'r', sz: 12.5, c: C.muted });
    b.text(ox + 10, oy - ny[1] * u - 8, o.im || 'j', { a: 'l', sz: 12.5, c: C.muted });
  };

  /* The complex plane with 4 + j3, and j as a quarter turn. */
  G.plane = function () {
    const b = start(748, 318, 'Left: the complex plane, with the real axis across and the j axis up. The number 4 plus j 3 is the point 4 units along the real axis and 3 units up the j axis: an arrow of length 5 at 36.9 degrees. Right: an arrow A along the real axis and the results of multiplying it by j once, twice and three times; each multiplication turns it a further 90 degrees counterclockwise, so j squared times A is minus A');
    const C = b.C;
    b.panel(8, 8, 432, 302, 'A number with two parts is a point on a plane');
    const ox = 66;
    const oy = 252;
    const u = 44;
    cplane(b, ox, oy, u, [0, 6], [0, 4], { im: 'j (imaginary)' });
    const px = ox + 4 * u;
    const py = oy - 3 * u;
    b.line(px, py, px, oy, { c: C.field, w: 1.8, dash: '5 4' });
    b.line(ox, py, px, py, { c: C.analog, w: 1.8, dash: '5 4' });
    b.text(px + 8, (oy + py) / 2 + 5, 'b = 3', { a: 'l', sz: 13, b: 1, c: C.field });
    b.text((ox + px) / 2 + 36, py - 8, 'a = 4', { sz: 13, b: 1, c: C.analog });
    b.arrow(ox, oy, px, py, { c: C.accent, w: 3, head: 11 });
    arc(b, ox, oy, 44, 0, 36.87);
    b.text(ox + 52, oy - 13, '36.9°', { a: 'l', sz: 13, b: 1 });
    b.text((ox + px) / 2 - 16, (oy + py) / 2 - 12, 'M = 5', { a: 'r', sz: 13.5, b: 1, c: C.accent });
    b.text(px + 10, py - 2, '4 + j3', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(px + 10, py + 16, '= 5 ∠ 36.9°', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.panel(448, 8, 292, 302, 'Each × j is a quarter turn');
    const qx = 594;
    const qy = 158;
    const L = 82;
    b.line(qx - L - 16, qy, qx + L + 16, qy, { c: C.line, w: 1.2 });
    b.line(qx, qy - L - 16, qx, qy + L + 16, { c: C.line, w: 1.2 });
    ph(b, qx, qy, L, 0, { c: C.analog });
    ph(b, qx, qy, L, 90, { c: C.field });
    ph(b, qx, qy, L, 180, { c: C.good });
    ph(b, qx, qy, L, 270, { c: C.warn });
    b.text(qx + L + 4, qy - 9, 'A', { a: 'r', sz: 14, b: 1, c: C.analog });
    b.text(qx + 10, qy - L + 2, 'jA', { a: 'l', sz: 14, b: 1, c: C.field });
    b.text(qx - L, qy + 21, 'j²A = −A', { a: 'l', sz: 14, b: 1, c: C.good });
    b.text(qx + 10, qy + L + 4, 'j³A = −jA', { a: 'l', sz: 14, b: 1, c: C.warn });
    b.loop(qx, qy, 40, { c: C.ink, ccw: true, from: -12, sweep: 62, w: 1.6, head: 7 });
    b.text(qx + 40, qy - 36, '× j', { a: 'l', sz: 13.5, b: 1 });
    b.text(594, 292, 'four quarter turns bring it back: j⁴ = 1', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: 3 + j4 to polar form, and 10 ∠ −30° to rectangular form. */
  G.convertExample = function (solved) {
    const b = start(720, 300, solved
      ? 'The two conversions solved. Left: 3 plus j 4 is an arrow of length 5 at 53.1 degrees. Right: 10 at minus 30 degrees reaches 8.66 along the real axis and 5.00 below it, so it is 8.66 minus j 5.00'
      : 'Two phasors on the complex plane. Left: the point 3 plus j 4, whose length and angle are wanted. Right: an arrow of length 10 pointing 30 degrees below the real axis, whose real and j parts are wanted');
    const C = b.C;
    const q = (s, v) => (solved ? v : s + ' = ?');
    b.panel(8, 8, 330, 284, 'Rectangular to polar: 3 + j4');
    let ox = 64;
    let oy = 240;
    let u = 40;
    cplane(b, ox, oy, u, [0, 5], [0, 4]);
    let px = ox + 3 * u;
    let py = oy - 4 * u;
    b.line(px, py, px, oy, { c: C.field, w: 1.8, dash: '5 4' });
    b.line(ox, py, px, py, { c: C.analog, w: 1.8, dash: '5 4' });
    b.arrow(ox, oy, px, py, { c: C.accent, w: 3, head: 11 });
    b.text(px + 8, oy - 2 * u + 5, 'b = 4', { a: 'l', sz: 13, b: 1, c: C.field });
    b.text(ox + 1.5 * u + 30, py - 8, 'a = 3', { sz: 13, b: 1, c: C.analog });
    arc(b, ox, oy, 40, 0, 53.13);
    b.text(ox + 46, oy - 22, q('θ', '53.1°'), { a: 'l', sz: 13.5, b: 1, c: solved ? C.ink : C.muted });
    b.text(ox + 1.5 * u - 14, oy - 2 * u - 14, q('M', 'M = 5'), { a: 'r', sz: 13.5, b: 1, c: solved ? C.accent : C.muted });
    if (solved) b.text(px + 12, py + 8, '= 5 ∠ 53.1°', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.panel(346, 8, 366, 284, 'Polar to rectangular: 10 ∠ −30°');
    ox = 400;
    oy = 120;
    u = 22;
    cplane(b, ox, oy, u, [0, 11], [-6, 2], { step: 2, xBelow: false });
    px = ox + 8.66 * u;
    py = oy + 5 * u;
    b.line(px, py, px, oy, { c: C.field, w: 1.8, dash: '5 4' });
    b.line(ox, py, px, py, { c: C.analog, w: 1.8, dash: '5 4' });
    b.arrow(ox, oy, px, py, { c: C.accent, w: 3, head: 11 });
    arc(b, ox, oy, 56, 0, -30);
    b.text(ox + 64, oy + 21, '−30°', { a: 'l', sz: 13, b: 1 });
    b.text(ox + 4.33 * u + 22, oy + 2.5 * u - 6, 'M = 10', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(px + 8, oy + 2.5 * u + 5, q('b', 'b = −5.00'), { a: 'l', sz: 13, b: 1, c: solved ? C.field : C.muted });
    b.text(ox + 4.33 * u, py + 19, q('a', 'a = 8.66'), { sz: 13, b: 1, c: solved ? C.analog : C.muted });
    if (solved) b.text(ox + 4.33 * u, py + 40, '= 8.66 − j5.00', { sz: 14, b: 1, c: C.accent });
    return b.svg();
  };

  /* Check the quadrant: −4 + j3 lies at 143.1°, not at the −36.9° that arctan returns. */
  G.quadrant = function () {
    const b = start(720, 316, 'The complex plane with the number minus 4 plus j 3: an arrow of length 5 pointing up and to the left, at 143.1 degrees from the positive real axis. A dashed arrow shows where the calculator’s arctangent answer of minus 36.9 degrees points: down and to the right, the opposite direction, which is the number 4 minus j 3. The two differ by 180 degrees');
    const C = b.C;
    const ox = 236;
    const oy = 160;
    const u = 34;
    cplane(b, ox, oy, u, [-5, 5], [-4, 4], { labels: false });
    [-4, 4].forEach((k) => b.text(ox + k * u, oy + 19, String(k).replace('-', '−'), { sz: 12, c: C.muted }));
    [-3, 3].forEach((k) => b.text(ox + 9, oy - k * u + 4, (k < 0 ? '−j' : 'j') + 3, { a: 'l', sz: 12, c: C.muted }));
    b.guide(ox - 4 * u, oy, ox - 4 * u, oy - 3 * u);
    b.guide(ox, oy - 3 * u, ox - 4 * u, oy - 3 * u);
    b.arrow(ox, oy, ox + 4 * u, oy + 3 * u, { c: C.bad, w: 2.2, head: 9, dash: '6 5' });
    b.arrow(ox, oy, ox - 4 * u, oy - 3 * u, { c: C.accent, w: 3, head: 11 });
    arc(b, ox, oy, 46, 0, 143.13);
    arc(b, ox, oy, 62, 0, -36.87, { c: C.bad });
    b.text(ox + 20, oy - 54, '143.1°', { a: 'l', sz: 13.5, b: 1 });
    b.text(ox + 70, oy + 24, '−36.9°', { a: 'l', sz: 13.5, b: 1, c: C.bad });
    b.text(ox - 4 * u - 4, oy - 3 * u - 10, '−4 + j3', { sz: 14, b: 1, c: C.accent });
    b.text(ox + 4 * u + 6, oy + 3 * u + 18, '4 − j3', { sz: 14, b: 1, c: C.bad });
    const tx = 452;
    b.text(tx, 70, 'What arctan gives', { a: 'l', sz: 13.5, b: 1, c: C.bad });
    b.text(tx, 90, 'arctan(3 / −4) = −36.9°', { a: 'l', sz: 13 });
    b.text(tx, 108, 'the direction of 4 − j3,', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 125, 'which has the same b / a', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 164, 'Where the arrow really is', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(tx, 184, 'up and to the left:', { a: 'l', sz: 13 });
    b.text(tx, 203, '−36.9° + 180° = 143.1°', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 242, 'Real part negative?', { a: 'l', sz: 13.5, b: 1 });
    b.text(tx, 262, 'Add or subtract 180°.', { a: 'l', sz: 13 });
    return b.svg();
  };

  /* R, +jX_L and −jX_C on the impedance plane, and a series RLC impedance built tip to tail. */
  G.zPlane = function () {
    const b = start(748, 318, 'Left: the three kinds of impedance as arrows on the complex plane. Resistance R points along the real axis, an inductive reactance plus j X L points straight up, and a capacitive reactance minus j X C points straight down. Right: in a series circuit the three are placed tip to tail; the reactances point in opposite directions, so only their difference X L minus X C is left standing on the end of R, and the impedance Z runs from the start to the end');
    const C = b.C;
    b.panel(8, 8, 362, 302, 'Each part has its own direction');
    let ox = 150;
    let oy = 168;
    b.line(ox - 70, oy, ox + 176, oy, { c: C.line, w: 1.2 });
    b.line(ox, oy - 118, ox, oy + 118, { c: C.line, w: 1.2 });
    ph(b, ox, oy, 120, 0, { c: C.analog });
    ph(b, ox, oy, 100, 90, { c: C.field });
    ph(b, ox, oy, 80, -90, { c: C.good });
    b.text(ox + 126, oy - 12, 'R = R ∠ 0°', { sz: 13.5, b: 1, c: C.analog });
    b.text(ox + 126, oy + 22, 'resistor', { sz: 12.5, c: C.muted });
    b.text(ox + 14, oy - 86, '+jX_L = X_L ∠ 90°', { a: 'l', sz: 13.5, b: 1, c: C.field });
    b.text(ox + 14, oy - 68, 'inductor', { a: 'l', sz: 12.5, c: C.muted });
    b.text(ox + 14, oy + 74, '−jX_C = X_C ∠ −90°', { a: 'l', sz: 13.5, b: 1, c: C.good });
    b.text(ox + 14, oy + 92, 'capacitor', { a: 'l', sz: 12.5, c: C.muted });
    b.text(ox - 66, oy - 8, 'real', { a: 'l', sz: 12.5, c: C.muted });
    b.text(ox - 8, oy - 106, 'j', { a: 'r', sz: 12.5, c: C.muted });
    b.panel(378, 8, 362, 302, 'In series: tip to tail');
    ox = 430;
    oy = 226;
    const t1 = ph(b, ox, oy, 110, 0, { c: C.analog });
    ph(b, t1[0], t1[1], 150, 90, { c: C.field });
    ph(b, t1[0] + 14, t1[1] - 150, 84, -90, { c: C.good });
    b.guide(t1[0], oy - 66, t1[0] + 30, oy - 66);
    b.arrow(ox, oy, t1[0] - 2, oy - 66, { c: C.accent, w: 3, head: 11 });
    arc(b, ox, oy, 46, 0, Math.atan2(66, 110) / RAD);
    b.text(ox + 56, oy - 10, 'θ', { a: 'l', sz: 14, b: 1 });
    b.text(ox + 55, oy + 22, 'R', { sz: 14, b: 1, c: C.analog });
    b.text(t1[0] - 10, oy - 112, '+jX_L', { a: 'r', sz: 14, b: 1, c: C.field });
    b.text(t1[0] + 24, oy - 112, '−jX_C', { a: 'l', sz: 14, b: 1, c: C.good });
    b.text(ox + 40, oy - 46, 'Z', { a: 'r', sz: 15, b: 1, c: C.accent });
    b.dim(t1[0] + 36, oy, t1[0] + 36, oy - 66, { c: C.ink, w: 1.4, head: 6 });
    b.text(t1[0] + 44, oy - 37, 'what is left:', { a: 'l', sz: 12.5, c: C.muted });
    b.text(t1[0] + 44, oy - 19, 'X_L − X_C', { a: 'l', sz: 13.5, b: 1 });
    b.text(559, 268, 'Z = R + j(X_L − X_C)', { sz: 14, b: 1 });
    b.text(559, 290, 'above the axis: inductive; below it: capacitive', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* the series RLC circuit: source at the left (xs), R and L along the top, C down the right side */
  const rlcLoop = (b, xs, o) => {
    const C = b.C;
    b.wire([[xs, 112], [xs, 60], [xs + 34, 60]]);
    b.res(xs + 34, 60, xs + 134, 60, { c: o.color ? C.analog : C.ink });
    b.coil(xs + 134, 60, xs + 254, 60, { c: o.color ? C.field : C.ink, wire: C.ink });
    b.wire([[xs + 254, 60], [xs + 290, 60]]);
    b.cap(xs + 290, 60, xs + 290, 190, { c: o.color ? C.good : C.ink, wire: C.ink });
    b.wire([[xs + 290, 190], [xs, 190], [xs, 136]]);
    b.acsrc(xs, 124);
  };

  /* Worked example: 100 Ω, X_L = 300 Ω and X_C = 200 Ω in series across 10 V rms. */
  G.rlcExample = function (solved) {
    if (!solved) {
      const b = start(600, 232, 'A 10 volt rms source at 0 degrees in series with a 100 ohm resistor, a coil with a reactance of 300 ohms and a capacitor with a reactance of 200 ohms');
      rlcLoop(b, 130, {});
      b.text(106, 120, '10 V rms', { a: 'r', sz: 13.5, b: 1 });
      b.text(106, 138, '∠ 0°', { a: 'r', sz: 13.5, b: 1 });
      b.text(214, 36, 'R = 100 Ω', { sz: 13.5, b: 1 });
      b.text(324, 36, 'X_L = 300 Ω', { sz: 13.5, b: 1 });
      b.text(442, 130, 'X_C = 200 Ω', { a: 'l', sz: 13.5, b: 1 });
      return b.svg();
    }
    const b = start(748, 336, 'The series RLC circuit solved, in two diagrams. Impedances placed tip to tail: 100 ohms along the real axis, plus j 300 ohms up and minus j 200 ohms back down leave plus j 100 ohms, so Z is 100 plus j 100 ohms, 141.4 ohms at 45 degrees. Voltages as phasors: the current of 70.7 milliamps lags the 10 volt source by 45 degrees; the resistor voltage of 7.07 volts lies along the current, the coil voltage of 21.2 volts is 90 degrees ahead of it and the capacitor voltage of 14.1 volts 90 degrees behind it, pointing opposite to the coil voltage');
    const C = b.C;
    b.panel(8, 8, 342, 320, 'The impedances, tip to tail');
    let ox = 84;
    let oy = 238;
    const k = 0.6; // px per ohm
    const t1 = ph(b, ox, oy, 100 * k, 0, { c: C.analog });
    ph(b, t1[0], t1[1], 300 * k, 90, { c: C.field });
    ph(b, t1[0] + 14, t1[1] - 300 * k, 200 * k, -90, { c: C.good });
    b.guide(t1[0], oy - 100 * k, t1[0] + 30, oy - 100 * k);
    b.arrow(ox, oy, t1[0] - 2, oy - 100 * k, { c: C.accent, w: 3, head: 10 });
    arc(b, ox, oy, 24, 0, 45);
    b.text(ox - 8, oy - 14, '45°', { a: 'r', sz: 12.5, b: 1 });
    b.text(ox + 30, oy + 21, '100 Ω', { sz: 13.5, b: 1, c: C.analog });
    b.text(t1[0] - 10, oy - 130, '+j300 Ω', { a: 'r', sz: 13.5, b: 1, c: C.field });
    b.text(t1[0] + 26, oy - 130, '−j200 Ω', { a: 'l', sz: 13.5, b: 1, c: C.good });
    b.dim(t1[0] + 36, oy, t1[0] + 36, oy - 100 * k, { c: C.ink, w: 1.4, head: 6 });
    b.text(t1[0] + 44, oy - 20, 'left over: +j100 Ω', { a: 'l', sz: 13, b: 1 });
    b.text(179, 284, 'Z = 100 + j100 Ω = 141.4 Ω ∠ 45°', { sz: 13.5, b: 1, c: C.accent });
    b.text(179, 306, 'net reactance positive: inductive', { sz: 12.5, c: C.muted });
    b.panel(358, 8, 382, 320, 'The voltages, each as I × Z');
    ox = 500;
    oy = 190;
    const v = 5.5; // px per volt
    b.line(ox - 110, oy, ox + 150, oy, { c: C.line, w: 1.2 });
    b.line(ox, oy - 120, ox, oy + 96, { c: C.line, w: 1.2 });
    ph(b, ox, oy, 104, -45, { c: C.muted, w: 1.6, head: 8, dash: '5 4' });
    const tl = ph(b, ox, oy, 21.2 * v, 45, { c: C.field });
    const tc = ph(b, ox, oy, 14.1 * v, -135, { c: C.good });
    const tr = ph(b, ox, oy, 7.07 * v, -45, { c: C.analog });
    const ts = ph(b, ox, oy, 10 * v, 0, { c: C.accent });
    b.text(tl[0] + 4, tl[1] - 10, 'V_L = 21.2 V ∠ 45°', { sz: 13.5, b: 1, c: C.field });
    b.text(tc[0] + 2, tc[1] + 22, 'V_C = 14.1 V ∠ −135°', { sz: 13.5, b: 1, c: C.good });
    b.text(tr[0] + 12, tr[1] - 2, 'V_R = 7.07 V ∠ −45°', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text(ts[0] + 8, ts[1] - 8, 'V_S = 10 V ∠ 0°', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(ox + 82, oy + 92, 'I = 70.7 mA ∠ −45°', { a: 'l', sz: 13, b: 1, c: C.muted });
    b.text(549, 306, 'V_L and V_C point opposite ways and mostly cancel', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* two terminals with a resistor and a coil in parallel between them, at x0 */
  const parPair = (b, x0, yt, yb, o) => {
    const C = b.C;
    const xl = x0 + 60 + (o.gap || 90);
    b.wire([[x0, yt], [xl, yt], [xl, yt + 8]]);
    b.wire([[x0, yb], [xl, yb], [xl, yb - 8]]);
    b.res(x0 + 60, yt, x0 + 60, yb, { c: o.color ? C.analog : C.ink });
    b.coil(xl, yt + 8, xl, yb - 8, { c: o.color ? C.field : C.ink, wire: C.ink });
    b.dot(x0 + 60, yt);
    b.dot(x0 + 60, yb);
    b.term(x0, yt);
    b.term(x0, yb);
  };

  /* Worked example: 50 Ω in parallel with a coil of 100 Ω reactance. */
  G.parallelExample = function (solved) {
    const b = start(solved ? 748 : 480, solved ? 268 : 212, solved
      ? 'The parallel pair solved. At this frequency it behaves like 40 ohms in series with an inductive reactance of 20 ohms; on the complex plane 40 along the real axis and j 20 up give an impedance of 44.7 ohms at 26.6 degrees'
      : 'Two terminals with a 50 ohm resistor and a coil of 100 ohms reactance connected in parallel between them');
    const C = b.C;
    const x0 = solved ? 36 : 130;
    parPair(b, x0, 56, 176, { color: solved });
    b.text(x0 + 78, 121, '50 Ω', { a: 'l', sz: 13.5, b: 1 });
    b.text(x0 + 170, 112, 'X_L =', { a: 'l', sz: 13.5, b: 1 });
    b.text(x0 + 170, 130, '100 Ω', { a: 'l', sz: 13.5, b: 1 });
    b.text(x0 + 4, 121, 'Z = ?', { a: 'l', sz: 13.5, b: 1, c: solved ? C.bg : C.muted });
    if (solved) {
      b.text(x0 + 110, 212, 'the parallel pair', { sz: 12.5, c: C.muted });
      b.arrow(270, 116, 304, 116, { c: C.muted, head: 8 });
      b.text(287, 100, '=', { sz: 15, b: 1, c: C.muted });
      const xa = 330;
      b.wire([[xa, 56], [xa + 60, 56]]);
      b.res(xa + 60, 56, xa + 60, 116, { c: C.analog, len: 40 });
      b.coil(xa + 60, 116, xa + 60, 176, { c: C.field, wire: C.ink, r: 6 });
      b.wire([[xa + 60, 176], [xa, 176]]);
      b.term(xa, 56);
      b.term(xa, 176);
      b.text(xa + 80, 91, '40 Ω', { a: 'l', sz: 13.5, b: 1, c: C.analog });
      b.text(xa + 80, 151, '+j20 Ω', { a: 'l', sz: 13.5, b: 1, c: C.field });
      b.text(xa + 50, 212, 'acts like this series pair', { sz: 12.5, c: C.muted });
      b.text(xa + 50, 229, 'at this one frequency', { sz: 12.5, c: C.muted });
      // to scale: 3.6 px per ohm
      tri(b, [520, 176], 144, 72, { ang: '26.6°', r: 58, angOff: 24, la: ['40 Ω'], lb: ['+j20 Ω'], lh: ['Z = 44.7 Ω'] });
      b.text(606, 229, 'Z = 40 + j20 Ω = 44.7 Ω ∠ 26.6°', { sz: 13.5, b: 1, c: C.accent });
    }
    return b.svg();
  };

  /* Admittances of the parallel pair: G and −jB_L add to Y, and Z is its reciprocal. */
  G.admittance = function () {
    const b = start(748, 300, 'Left: the 50 ohm resistor and the coil of 100 ohms reactance in parallel, each relabeled with its admittance: a conductance G of 20 millisiemens and an inductive susceptance B L of 10 millisiemens. Right: the admittances added at right angles, 20 millisiemens along the real axis and 10 millisiemens straight down, give Y equal to 22.4 millisiemens at minus 26.6 degrees; its reciprocal is the impedance, 44.7 ohms at plus 26.6 degrees');
    const C = b.C;
    b.panel(8, 8, 342, 284, 'Turn each branch over');
    parPair(b, 36, 70, 190, { color: true, gap: 122 });
    b.text(114, 126, 'G = 20 mS', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text(114, 144, '1 / 50 Ω', { a: 'l', sz: 12.5, c: C.muted });
    b.text(238, 126, 'B_L = 10 mS', { a: 'l', sz: 13.5, b: 1, c: C.field });
    b.text(238, 144, '1 / 100 Ω', { a: 'l', sz: 12.5, c: C.muted });
    b.text(179, 240, 'conductance G and susceptance B,', { sz: 12.5, c: C.muted });
    b.text(179, 257, 'both in siemens', { sz: 12.5, c: C.muted });
    b.panel(358, 8, 382, 284, 'In parallel, admittances simply add');
    // to scale: 9 px per millisiemens
    tri(b, [398, 82], 180, -90, { ang: '−26.6°', r: 62, angOff: 26, la: ['G = 20 mS'], lb: ['−jB_L', '= −j10 mS'], lh: ['Y = 22.4 mS'] });
    b.text(549, 226, 'Y = 0.02 − j0.01 S = 22.4 mS ∠ −26.6°', { sz: 13.5, b: 1, c: C.accent });
    b.text(549, 250, 'Z = 1 / Y = 44.7 Ω ∠ +26.6°', { sz: 13.5, b: 1 });
    b.text(549, 272, 'the reciprocal flips the sign of the angle', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Instantaneous power p = v i for a resistor, a pure inductance and a load with a power factor of 0.8. */
  G.powerWaves = function () {
    const b = start(748, 318, 'Voltage, current and their product, the instantaneous power, over one cycle for three loads. Resistor: voltage and current are in phase and the power is never negative. Pure inductance: the current lags by 90 degrees; the power is positive for a quarter cycle and negative for the next, and averages zero. A load with a power factor of 0.8: the current lags by 36.9 degrees; the power is mostly positive with a short negative part, and its average is 0.8 of the resistor’s');
    const C = b.C;
    const cases = [
      { t: 'Resistor: in phase', phi: 0, n1: 'p is never negative:', n2: 'energy only flows in' },
      { t: 'Pure inductance: 90° apart', phi: 90, n1: 'taken, then given back:', n2: 'the average is zero' },
      { t: 'Power factor 0.8: 36.9° apart', phi: 36.87, n1: 'mostly taken, a little returned:', n2: 'the average is V I cos θ' },
    ];
    cases.forEach((s, k) => {
      const x0 = 8 + k * 247;
      b.panel(x0, 8, 238, 280, s.t);
      const P = b.plot({ x: x0 + 20, y: 46, w: 200, h: 176, x0: 0, x1: 360, y0: -1.15, y1: 1.15 });
      const i = (th) => 0.75 * Math.sin((th - s.phi) * RAD);
      const p = (th) => Math.sin(th * RAD) * i(th);
      const pos = [[0, 0]];
      const neg = [[0, 0]];
      for (let th = 0; th <= 360; th += 3) {
        pos.push([th, Math.max(0, p(th))]);
        neg.push([th, Math.min(0, p(th))]);
      }
      pos.push([360, 0]);
      neg.push([360, 0]);
      b.poly(pos.map((q) => [P.X(q[0]), P.Y(q[1])]), { fill: C.good, op: 0.28 });
      b.poly(neg.map((q) => [P.X(q[0]), P.Y(q[1])]), { fill: C.bad, op: 0.3 });
      P.axes({ zero: true });
      P.curve((th) => Math.sin(th * RAD), 0, 360, { c: C.accent, w: 1.8 });
      P.curve(i, 0, 360, { c: C.analog, w: 1.8 });
      P.curve(p, 0, 360, { c: C.ink, w: 2.6 });
      const avg = (0.75 * Math.cos(s.phi * RAD)) / 2;
      b.line(P.X(0), P.Y(avg), P.X(360), P.Y(avg), { c: C.ink, w: 1.4, dash: '6 4' });
      b.text(x0 + 119, 246, s.n1, { sz: 12.5, c: C.muted });
      b.text(x0 + 119, 263, s.n2, { sz: 12.5, c: C.muted });
    });
    const leg = (x, c, s, w, dash) => {
      b.line(x, 304, x + 26, 304, { c, w, dash });
      b.text(x + 34, 308.5, s, { a: 'l', sz: 12.5 });
    };
    leg(40, C.accent, 'voltage v', 1.8);
    leg(160, C.analog, 'current i', 1.8);
    leg(280, C.ink, 'power p = v × i', 2.6);
    leg(440, C.ink, 'its average: the true power P', 1.4, '6 4');
    return b.svg();
  };

  /* The power triangle of an inductive load. */
  G.powerTriangle = function () {
    const b = start(720, 286, 'The power triangle of an inductive load: true power P in watts along the bottom, reactive power Q in volt-amperes reactive up the side, and apparent power S in volt-amperes along the diagonal, with the phase angle theta between P and S. The power factor is the cosine of theta, P divided by S');
    const C = b.C;
    tri(b, [70, 214], 250, 150, { arrows: false, ang: 'θ', r: 56, la: ['True power P, in W', 'does the work'], lb: ['Reactive power Q, in VAR', 'swaps back and forth', 'between source and load'], lh: ['Apparent power S, in VA', 'what the wiring must carry'] });
    const tx = 540;
    b.text(tx, 172, 'S = V I', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(tx, 194, 'P = S cos θ', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text(tx, 216, 'Q = S sin θ', { a: 'l', sz: 13.5, b: 1, c: C.field });
    b.text(tx, 246, 'power factor', { a: 'l', sz: 13.5, b: 1 });
    b.text(tx, 265, '= P / S = cos θ', { a: 'l', sz: 13.5, b: 1 });
    return b.svg();
  };

  /* Worked example: a motor taking 10 A at 120 V, 60 Hz with a power factor of 0.8 lagging. */
  G.motorExample = function (solved) {
    const b = start(solved ? 748 : 520, solved ? 300 : 232, solved
      ? 'The motor circuit solved. The power triangle drawn to scale: 960 watts of true power, 720 volt-amperes reactive and 1200 volt-amperes apparent, at 36.9 degrees. A 133 microfarad capacitor across the motor draws 6 amperes and supplies the 720 volt-amperes reactive, so the triangle closes to the 960 watt side alone: the line current falls to 8.0 amperes while the motor still takes its 10 amperes'
      : 'A 120 volt, 60 hertz source feeding a motor that draws 10 amperes at a power factor of 0.8 lagging');
    const C = b.C;
    const xs = solved ? 76 : 150;
    const xm = xs + 190;
    const yt = 58;
    const yb = 200;
    b.wire([[xs, 116], [xs, yt], [xm, yt], [xm, 108]]);
    b.wire([[xs, 142], [xs, yb], [xm, yb], [xm, 150]]);
    b.acsrc(xs, 129);
    b.circle(xm, 129, 21, { fill: C.bg, c: C.ink, w: 2 });
    b.text(xm, 134.5, 'M', { sz: 15, b: 1 });
    b.text(xs - 24, 125, '120 V', { a: 'r', sz: 13.5, b: 1 });
    b.text(xs - 24, 143, '60 Hz', { a: 'r', sz: 13.5, b: 1 });
    b.text(xm + 32, 116, 'motor: 10 A', { a: 'l', sz: 13.5, b: 1 });
    b.text(xm + 32, 134, 'PF = 0.8', { a: 'l', sz: 13.5, b: 1 });
    b.text(xm + 32, 152, 'lagging', { a: 'l', sz: 13.5, b: 1 });
    if (solved) {
      const xc = xs + 108;
      b.cap(xc, yt, xc, yb, { c: C.good, wire: C.ink });
      b.dot(xc, yt);
      b.dot(xc, yb);
      b.text(xc - 20, 122, '133 µF', { a: 'r', sz: 13.5, b: 1, c: C.good });
      b.text(xc - 20, 140, '6 A', { a: 'r', sz: 13, c: C.muted });
      b.flow(xs + 52, yt, 1, 0, C.accent);
      b.text(xs + 52, yt - 14, '8.0 A', { sz: 13.5, b: 1, c: C.accent });
      b.flow(xm - 40, yt, 1, 0, C.analog);
      b.text(xm - 40, yt - 14, '10 A', { sz: 13.5, b: 1, c: C.analog });
      b.text(xs + 95, 232, 'with the capacitor the line carries 8.0 A', { sz: 12.5, c: C.muted });
      b.text(xs + 95, 249, 'instead of 10 A; the motor is unchanged', { sz: 12.5, c: C.muted });
      // to scale: 0.15 px per volt-ampere
      const O = [452, 196];
      const t = tri(b, O, 144, 108, { arrows: false, ang: '36.9°', r: 50, angOff: 24, la: ['P = 960 W'], lb: [], lh: ['S = 1200 VA', 'before'] });
      b.arrow(t.P1[0] + 14, t.P2[1], t.P1[0] + 14, O[1] - 2, { c: C.good, w: 3, head: 10 });
      b.text(t.P1[0] + 28, O[1] - 82, 'motor:', { a: 'l', sz: 13, b: 1, c: C.field });
      b.text(t.P1[0] + 28, O[1] - 65, 'Q = +720 VAR', { a: 'l', sz: 13, b: 1, c: C.field });
      b.text(t.P1[0] + 28, O[1] - 38, 'capacitor:', { a: 'l', sz: 13, b: 1, c: C.good });
      b.text(t.P1[0] + 28, O[1] - 21, '−720 VAR', { a: 'l', sz: 13, b: 1, c: C.good });
      b.text(560, 249, 'after: Q = 0, so S = P = 960 VA and PF = 1', { sz: 13, b: 1 });
    }
    return b.svg();
  };
  /* ====================================================================== RLC circuits and resonance */

  const L0 = 0.01; // the lesson's coil and capacitor: 10 mH and 100 nF
  const C0 = 100e-9;
  const FR = 1 / (TAU * Math.sqrt(L0 * C0)); // 5033 Hz
  const X0 = Math.sqrt(L0 / C0); // 316.2 Ω: each reactance at resonance
  const zSer = (f, R) => Math.hypot(R, TAU * f * L0 - 1 / (TAU * f * C0));

  /* X_L, X_C and |Z| of the series circuit against frequency on log axes (10 mH, 100 nF, 47 Ω). */
  G.cross = function () {
    const b = start(720, 404, 'Reactance and impedance of a series RLC circuit against frequency on logarithmic axes, for 10 millihenrys, 100 nanofarads and 47 ohms. The inductive reactance is a rising straight line and the capacitive reactance a falling one; they cross at the resonant frequency. Below it the capacitive reactance is the larger and the circuit is capacitive, above it the inductive reactance is the larger and the circuit is inductive. The impedance follows the larger reactance on either side and dips sharply to the resistance, 47 ohms, at the resonant frequency');
    const C = b.C;
    const P = b.plot({ x: 84, y: 40, w: 500, h: 290, x0: 500, x1: 50000, y0: 1, y1: 4, log: true });
    b.rect(P.X(500), P.Y(4), P.X(FR) - P.X(500), 290, { fill: C.good, op: 0.07 });
    b.rect(P.X(FR), P.Y(4), P.X(50000) - P.X(FR), 290, { fill: C.field, op: 0.07 });
    P.xticks([500, 1000, 2000, 5000, 10000, 20000, 50000], (v) => kHz(v));
    P.yticks([1, 2, 3, 4], (v) => ['10 Ω', '100 Ω', '1 kΩ', '10 kΩ'][v - 1]);
    P.axes();
    b.guide(P.X(FR), P.Y(4) - 14, P.X(FR), P.Y(lg(X0)) - 38);
    b.guide(P.X(FR), P.Y(lg(X0)) - 16, P.X(FR), P.Y(1));
    P.curve((f) => lg(TAU * f * L0), 500, 50000, { c: C.field, w: 2.2 });
    P.curve((f) => lg(1 / (TAU * f * C0)), 500, 50000, { c: C.good, w: 2.2 });
    P.curve((f) => lg(zSer(f, 47)), 500, 50000, { c: C.accent, w: 3, n: 400 });
    b.dot(P.X(FR), P.Y(lg(X0)), { c: C.ink, r: 4.5 });
    b.dot(P.X(FR), P.Y(lg(47)), { c: C.accent, r: 4.5 });
    b.text(P.X(FR), P.Y(4) - 20, 'f_r', { sz: 14, b: 1 });
    b.text(P.X(FR) + 10, P.Y(lg(47)) + 16, 'Z = R = 47 Ω', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(P.X(FR), P.Y(lg(X0)) - 22, 'X_L = X_C', { sz: 13, b: 1 });
    b.text(P.X(50000) + 10, P.Y(lg(TAU * 50000 * L0)) + 5, 'X_L = 2πfL', { a: 'l', sz: 13.5, b: 1, c: C.field });
    b.text(P.X(50000) + 10, P.Y(lg(1 / (TAU * 50000 * C0))) + 5, 'X_C = 1 / (2πfC)', { a: 'l', sz: 13.5, b: 1, c: C.good });
    b.text(P.X(900), P.Y(lg(zSer(900, 47))) - 12, '|Z|', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(P.X(560), P.Y(1) - 12, 'capacitive: X_C is larger', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(45000), P.Y(1) - 12, 'inductive: X_L is larger', { a: 'r', sz: 12.5, c: C.muted });
    b.text(84, 28, 'ohms', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(5000), 392, 'frequency', { sz: 12.5, c: C.muted });
    b.text(712, 392, 'L = 10 mH, C = 100 nF, R = 47 Ω', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: the resonant frequency of 10 mH and 100 nF. */
  G.frExample = function (solved) {
    const b = start(600, solved ? 262 : 232, solved
      ? 'The series circuit solved: it resonates at 5.03 kilohertz, where the coil and the capacitor each have a reactance of 316 ohms'
      : 'A source in series with a resistor, a 10 millihenry coil and a 100 nanofarad capacitor; the frequency at which the circuit resonates is wanted');
    const C = b.C;
    rlcLoop(b, 150, { color: solved });
    b.text(126, solved ? 120 : 129, solved ? 'f_r =' : 'f_r = ?', { a: 'r', sz: 13.5, b: 1, c: solved ? C.accent : C.muted });
    if (solved) b.text(126, 138, '5.03 kHz', { a: 'r', sz: 13.5, b: 1, c: C.accent });
    b.text(234, 36, 'R', { sz: 13.5, b: 1 });
    b.text(344, solved ? 22 : 36, 'L = 10 mH', { sz: 13.5, b: 1 });
    b.text(462, solved ? 120 : 130, 'C = 100 nF', { a: 'l', sz: 13.5, b: 1 });
    if (solved) {
      b.text(344, 40, 'X_L = 316 Ω', { sz: 13.5, b: 1, c: C.field });
      b.text(462, 139, 'X_C = 316 Ω', { a: 'l', sz: 13.5, b: 1, c: C.good });
      b.text(300, 236, 'equal and opposite at this one frequency: they cancel and only R is left', { sz: 12.5, c: C.muted });
    }
    return b.svg();
  };

  /* The impedances tip to tail below, at and above resonance (10 mH, 100 nF, 47 Ω; drawn to scale). */
  G.threeCases = function () {
    const b = start(748, 368, 'The impedances of the series circuit with 10 millihenrys, 100 nanofarads and 47 ohms, placed tip to tail to scale at three frequencies. At 4.03 kilohertz, below resonance, the capacitive reactance of 395 ohms outweighs the inductive 253 ohms and the impedance is 150 ohms at minus 71.7 degrees. At the resonant frequency, 5.03 kilohertz, both are 316 ohms, they cancel, and the impedance is the 47 ohms of the resistor at 0 degrees. At 6.29 kilohertz, above resonance, the inductive 395 ohms outweighs the capacitive 253 ohms and the impedance is 150 ohms at plus 71.7 degrees');
    const C = b.C;
    const k = 0.44; // px per ohm
    const cases = [
      { t: 'Below f_r: capacitive', f: 0.8 * FR, n1: 'at 4.03 kHz: X_C = 395 Ω, X_L = 253 Ω', n2: 'Z = 150 Ω ∠ −71.7°' },
      { t: 'At f_r: purely resistive', f: FR, n1: 'at 5.03 kHz: X_L = X_C = 316 Ω', n2: 'Z = 47 Ω ∠ 0°' },
      { t: 'Above f_r: inductive', f: 1.25 * FR, n1: 'at 6.29 kHz: X_L = 395 Ω, X_C = 253 Ω', n2: 'Z = 150 Ω ∠ +71.7°' },
    ];
    cases.forEach((s, n) => {
      const x0 = 8 + n * 247;
      b.panel(x0, 8, 238, 352, s.t);
      const xl = TAU * s.f * L0;
      const xc = 1 / (TAU * s.f * C0);
      const ox = x0 + 96;
      const oy = 232;
      b.line(ox - 30, oy, ox + 96, oy, { c: C.line, w: 1.2 });
      const t1 = ph(b, ox, oy, 47 * k, 0, { c: C.analog, head: 8 });
      ph(b, t1[0], oy, xl * k, 90, { c: C.field });
      ph(b, t1[0] + 13, oy - xl * k, xc * k, -90, { c: C.good });
      const ye = oy - (xl - xc) * k;
      b.text(ox - 8, oy + 5, 'R = 47 Ω', { a: 'r', sz: 13, b: 1, c: C.analog });
      b.text(t1[0] - 9, oy - xl * k + 26, '+jX_L', { a: 'r', sz: 13.5, b: 1, c: C.field });
      b.text(t1[0] + 24, oy - xl * k + 26, '−jX_C', { a: 'l', sz: 13.5, b: 1, c: C.good });
      if (n === 1) {
        b.arrow(ox, oy + 24, t1[0], oy + 24, { c: C.accent, w: 3, head: 8 });
        b.text(t1[0] + 10, oy + 29, 'Z = R', { a: 'l', sz: 13.5, b: 1, c: C.accent });
      } else {
        b.guide(t1[0], ye, t1[0] + 22, ye);
        b.arrow(ox, oy, t1[0] - 1, ye, { c: C.accent, w: 3, head: 9 });
        b.text(ox - 8, (oy + ye) / 2 + (n ? -8 : 20), 'Z', { a: 'r', sz: 14, b: 1, c: C.accent });
      }
      b.text(x0 + 119, 320, s.n1, { sz: 12.5, c: C.muted });
      b.text(x0 + 119, 342, s.n2, { sz: 13.5, b: 1, c: C.accent });
    });
    return b.svg();
  };

  /* Voltages across R, L and C against frequency for a 1 V source (10 mH, 100 nF, 47 Ω: Q = 6.7). */
  G.magnification = function () {
    const b = start(720, 372, 'The voltages across the resistor, the coil and the capacitor of a series RLC circuit against frequency, for a 1 volt source with 10 millihenrys, 100 nanofarads and 47 ohms. The resistor voltage peaks at the 1 volt of the source at the resonant frequency. The coil and capacitor voltages are equal there, at 6.7 volts each: Q times the source voltage, with Q equal to 316 divided by 47');
    const C = b.C;
    const R = 47;
    const P = b.plot({ x: 80, y: 34, w: 470, h: 280, x0: 2000, x1: 12000, y0: 0, y1: 7.6, log: true });
    P.xticks([2000, 3000, 4000, 5000, 6000, 8000, 12000], (v) => (v === 12000 ? '12 kHz' : String(v / 1000)));
    P.yticks([0, 1, 2, 3, 4, 5, 6, 7], (v) => (v === 7 ? '7 V' : String(v)));
    P.axes();
    b.guide(P.X(FR), P.Y(7.6), P.X(FR), P.Y(0));
    b.line(P.X(2000), P.Y(1), P.X(12000), P.Y(1), { c: C.accent, w: 1.6, dash: '6 4' });
    P.curve((f) => (TAU * f * L0) / zSer(f, R), 2000, 12000, { c: C.field, w: 2.4, n: 300 });
    P.curve((f) => 1 / (TAU * f * C0) / zSer(f, R), 2000, 12000, { c: C.good, w: 2.4, n: 300 });
    P.curve((f) => R / zSer(f, R), 2000, 12000, { c: C.analog, w: 2.4, n: 300 });
    b.dot(P.X(FR), P.Y(X0 / R), { c: C.ink, r: 4.5 });
    b.text(P.X(FR) - 12, P.Y(X0 / R) + 2, 'V_L = V_C = 6.7 V', { a: 'r', sz: 13.5, b: 1 });
    b.text(P.X(11800), P.Y(1) + 16, 'source: 1 V', { a: 'r', sz: 12.5, b: 1, c: C.accent });
    b.text(P.X(3900), P.Y(2.6), 'V_C', { a: 'r', sz: 14, b: 1, c: C.good });
    b.text(P.X(6500), P.Y(2.6), 'V_L', { a: 'l', sz: 14, b: 1, c: C.field });
    b.text(P.X(4000), P.Y(0.52), 'V_R', { a: 'r', sz: 14, b: 1, c: C.analog });
    b.text(P.X(FR), 364, 'f_r', { sz: 13.5, b: 1 });
    b.text(P.X(9500), 364, 'frequency', { sz: 12.5, c: C.muted });
    const tx = 568;
    b.text(tx, 60, 'R = 47 Ω', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 79, 'X_L = X_C = 316 Ω', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 98, 'at f_r', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 130, 'Q = 316 / 47 = 6.7', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 162, 'At f_r the coil and', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 179, 'the capacitor each', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 196, 'carry Q times the', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 213, 'source voltage.', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: the 10 mH / 100 nF circuit with 10 Ω, driven by 1 V at resonance. */
  G.magExample = function (solved) {
    const b = start(solved ? 748 : 600, solved ? 280 : 232, solved
      ? 'The circuit solved at resonance: 100 milliamps flow, the resistor has the whole 1 volt of the source across it, and the coil and the capacitor each have 31.6 volts. Drawn to scale as phasors, the coil and capacitor voltages are long arrows pointing in opposite directions and the 1 volt of the source is a short stub between them'
      : 'A 1 volt rms source at the resonant frequency in series with 10 ohms, a 10 millihenry coil and a 100 nanofarad capacitor');
    const C = b.C;
    const xs = solved ? 110 : 150;
    rlcLoop(b, xs, { color: solved });
    b.text(xs - 24, 120, '1 V rms', { a: 'r', sz: 13.5, b: 1 });
    b.text(xs - 24, 138, 'at f_r', { a: 'r', sz: 13.5, b: 1 });
    b.text(xs + 84, solved ? 22 : 36, 'R = 10 Ω', { sz: 13.5, b: 1 });
    b.text(xs + 194, solved ? 22 : 36, 'L = 10 mH', { sz: 13.5, b: 1 });
    b.text(xs + 312, solved ? 112 : 130, 'C = 100 nF', { a: 'l', sz: 13.5, b: 1 });
    if (solved) {
      b.text(xs + 84, 40, 'V_R = 1 V', { sz: 13.5, b: 1, c: C.analog });
      b.text(xs + 194, 40, 'V_L = 31.6 V', { sz: 13.5, b: 1, c: C.field });
      b.text(xs + 312, 131, 'V_C = 31.6 V', { a: 'l', sz: 13.5, b: 1, c: C.good });
      b.dim(xs + 110, 190, xs + 180, 190, { w: 2, head: 8 });
      b.text(xs + 145, 212, 'I = 1 V / 10 Ω = 100 mA', { sz: 13.5, b: 1, c: C.analog });
      b.text(xs + 145, 244, 'Q = 316 / 10 = 31.6, and V_C = Q × 1 V', { sz: 13.5, b: 1 });
      // to scale: 3.4 px per volt
      const ox = 640;
      const oy = 140;
      b.line(ox - 40, oy, ox + 70, oy, { c: C.line, w: 1.2 });
      ph(b, ox, oy, 31.6 * 3.4, 90, { c: C.field });
      ph(b, ox, oy, 31.6 * 3.4, -90, { c: C.good });
      b.line(ox, oy, ox + 3.4, oy, { c: C.accent, w: 5, cap: 'butt' });
      b.text(ox + 12, oy - 76, '31.6 V', { a: 'l', sz: 13, b: 1, c: C.field });
      b.text(ox + 12, oy + 84, '31.6 V', { a: 'l', sz: 13, b: 1, c: C.good });
      b.text(ox + 12, oy - 7, 'source: 1 V', { a: 'l', sz: 13, b: 1, c: C.accent });
      b.text(ox + 12, oy + 16, '(to scale)', { a: 'l', sz: 12.5, c: C.muted });
    }
    return b.svg();
  };

  const half = (Q) => {
    const k = Math.sqrt(1 + 1 / (4 * Q * Q));
    return [k - 1 / (2 * Q), k + 1 / (2 * Q)];
  };

  /* The current of a series resonant circuit for Q = 3 and Q = 12, with the half-power points. */
  G.qCurves = function () {
    const b = start(720, 380, 'The current of a series resonant circuit as a fraction of its peak, against frequency from 0.6 to 1.4 times the resonant frequency, for Q equal to 3 and Q equal to 12. Both curves peak at the resonant frequency. A dashed line at 0.707 of the peak marks the half-power points; the bandwidth between them is a twelfth of the resonant frequency for Q equal to 12 and a third of it for Q equal to 3');
    const C = b.C;
    const P = b.plot({ x: 84, y: 40, w: 520, h: 270, x0: 0.6, x1: 1.4, y0: 0, y1: 1.08 });
    P.xticks([0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4], (v) => (v === 1 ? 'f_r' : v + ' f_r'));
    P.yticks([0, 0.5, 0.707, 1], (v) => String(v));
    P.axes();
    b.line(P.X(0.6), P.Y(0.707), P.X(1.4), P.Y(0.707), { c: C.warn, w: 1.8, dash: '6 4' });
    const cur = (Q) => (r) => 1 / Math.sqrt(1 + Q * Q * Math.pow(r - 1 / r, 2));
    P.curve(cur(3), 0.6, 1.4, { c: C.analog, w: 2.6, n: 300 });
    P.curve(cur(12), 0.6, 1.4, { c: C.accent, w: 2.6, n: 300 });
    const band = (Q, c, yv, s) => {
      const h = half(Q);
      b.line(P.X(h[0]), P.Y(0.707), P.X(h[0]), P.Y(yv) + 6, { c, w: 1.4, dash: '3 4' });
      b.line(P.X(h[1]), P.Y(0.707), P.X(h[1]), P.Y(yv) + 6, { c, w: 1.4, dash: '3 4' });
      b.dot(P.X(h[0]), P.Y(0.707), { c, r: 4 });
      b.dot(P.X(h[1]), P.Y(0.707), { c, r: 4 });
      b.dim(P.X(h[0]), P.Y(yv), P.X(h[1]), P.Y(yv), { c });
      b.text(P.X(1), P.Y(yv) - 7, s, { sz: 13, b: 1, c });
    };
    band(3, C.analog, 0.1, 'BW = f_r / 3');
    band(12, C.accent, 0.28, 'f_r / 12');
    b.text(P.X(0.62), P.Y(0.707) - 8, '0.707: half power', { a: 'l', sz: 12.5, b: 1, c: C.warn });
    b.text(P.X(1.03), P.Y(1.0), 'Q = 12: tall and narrow', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(P.X(1.25), P.Y(0.38), 'Q = 3: broad', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text(84, 28, 'current, as a fraction of its peak', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(1), 368, 'frequency', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: the bandwidth of the 10 Ω circuit (and of the 47 Ω one), on a linear frequency axis. */
  G.bwExample = function (solved) {
    const b = start(720, 372, solved
      ? 'The resonance curve solved. With 10 ohms the current peaks at 100 milliamps and its half-power points, at 70.7 milliamps, are at 4954 and 5113 hertz: a bandwidth of 159 hertz. With 47 ohms the peak is only 21 milliamps and the half-power points are about 750 hertz apart'
      : 'The current of the series circuit with 10 ohms against frequency from 4.5 to 5.6 kilohertz: a sharp peak of 100 milliamps at 5.03 kilohertz. A dashed line marks 0.707 of the peak, 70.7 milliamps; the width of the curve at that level is wanted');
    const C = b.C;
    const P = b.plot({ x: 80, y: 36, w: 500, h: 270, x0: 4500, x1: 5600, y0: 0, y1: 110 });
    P.xticks([4600, 4800, 5000, 5200, 5400, 5600], (v) => (v === 5600 ? '5.6 kHz' : String(v / 1000)));
    P.yticks([0, 25, 50, 70.7, 100], (v) => (v === 100 ? '100 mA' : String(v)));
    P.axes();
    const i = (R) => (f) => 1000 / zSer(f, R);
    const h10 = half(X0 / 10).map((r) => r * FR);
    b.line(P.X(4500), P.Y(70.7), P.X(5600), P.Y(70.7), { c: C.warn, w: 1.8, dash: '6 4' });
    if (solved) P.curve(i(47), 4500, 5600, { c: C.analog, w: 2.4, n: 300 });
    P.curve(i(10), 4500, 5600, { c: C.accent, w: 2.6, n: 500 });
    h10.forEach((f) => {
      b.line(P.X(f), P.Y(70.7), P.X(f), P.Y(0), { c: C.accent, w: 1.4, dash: '3 4' });
      b.dot(P.X(f), P.Y(70.7), { c: C.accent, r: 4 });
    });
    b.text(P.X(FR) + 14, P.Y(100) + 2, 'peak at f_r = 5033 Hz', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(P.X(4520), P.Y(70.7) - 8, '0.707 of the peak', { a: 'l', sz: 12.5, b: 1, c: C.warn });
    if (solved) {
      b.text(P.X(h10[0]) - 10, P.Y(84) + 5, 'f_1 = 4954 Hz', { a: 'r', sz: 13, b: 1, c: C.accent });
      b.text(P.X(h10[1]) + 10, P.Y(84) + 5, 'f_2 = 5113 Hz', { a: 'l', sz: 13, b: 1, c: C.accent });
      b.dim(P.X(h10[0]), P.Y(70.7), P.X(h10[1]), P.Y(70.7), { c: C.accent, w: 2.4 });
      const h47 = half(X0 / 47).map((r) => r * FR);
      const y47 = 21.3 * 0.707;
      b.dim(P.X(h47[0]), P.Y(y47), P.X(h47[1]), P.Y(y47), { c: C.analog });
      b.text(P.X(5300), P.Y(y47) + 17, 'with R = 47 Ω: about 750 Hz', { sz: 13, b: 1, c: C.analog });
    }
    b.text(80, 24, 'current', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(5050), 364, 'frequency', { sz: 12.5, c: C.muted });
    const tx = 596;
    b.text(tx, 62, 'R = 10 Ω', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 80, 'L = 10 mH', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 98, 'C = 100 nF', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 116, 'V = 1 V rms', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 142, 'Q = 31.6', { a: 'l', sz: 13, b: 1 });
    if (solved) {
      b.text(tx, 176, 'BW = f_2 − f_1', { a: 'l', sz: 13, b: 1, c: C.accent });
      b.text(tx, 194, '= 159 Hz', { a: 'l', sz: 13, b: 1, c: C.accent });
      b.text(tx, 228, 'With 47 Ω:', { a: 'l', sz: 13, b: 1, c: C.analog });
      b.text(tx, 246, 'Q = 6.7,', { a: 'l', sz: 13, b: 1, c: C.analog });
      b.text(tx, 264, 'peak 21 mA', { a: 'l', sz: 13, b: 1, c: C.analog });
    } else b.text(tx, 176, 'BW = ?', { a: 'l', sz: 13.5, b: 1, c: C.muted });
    return b.svg();
  };

  /* a tank: the coil with its resistance in one branch (at xa), the capacitor in the other (at xb) */
  const tankPair = (b, xa, xb, yt, yb, o) => {
    const C = b.C;
    const ym = (yt + yb) / 2;
    b.coil(xa, yt, xa, ym + 8, { c: o.color ? C.field : C.ink, wire: C.ink, r: 6 });
    b.res(xa, ym + 8, xa, yb, { c: o.color ? C.analog : C.ink, len: 34 });
    b.cap(xb, yt, xb, yb, { c: o.color ? C.good : C.ink, wire: C.ink });
  };

  /* Parallel resonance: the tank circuit with its circulating current, and its impedance peak (Q = 10). */
  G.tank = function () {
    const b = start(748, 320, 'Left: a tank circuit. A source is connected across a coil, drawn with its winding resistance r, in parallel with a capacitor. A small line current comes from the source while a current Q times larger circulates around the loop formed by the coil and the capacitor. Right: the impedance of the tank against frequency for Q equal to 10: a peak at the resonant frequency, close to Q squared times r, falling away on both sides');
    const C = b.C;
    b.panel(8, 8, 362, 304, 'The tank circuit at resonance');
    const yt = 66;
    const yb = 206;
    b.wire([[64, 122], [64, yt], [290, yt]]);
    b.wire([[64, 150], [64, yb], [290, yb]]);
    b.acsrc(64, 136);
    tankPair(b, 190, 290, yt, yb, { color: true });
    b.dot(190, yt);
    b.dot(190, yb);
    b.flow(124, yt, 1, 0, C.accent);
    b.text(124, yt - 14, 'I_{line}: small', { sz: 13.5, b: 1, c: C.accent });
    b.loop(240, 136, 27, { c: C.analog, from: -150, sweep: 300, w: 2.4, head: 9 });
    b.text(240, 141, 'I_{circ}', { sz: 13.5, b: 1, c: C.analog });
    b.text(174, 108, 'L', { a: 'r', sz: 14, b: 1, c: C.field });
    b.text(174, 182, 'r', { a: 'r', sz: 14, b: 1 });
    b.text(310, 141, 'C', { a: 'l', sz: 14, b: 1, c: C.good });
    b.text(189, 250, 'I_{circ} ≈ Q × I_{line}', { sz: 13.5, b: 1 });
    b.text(189, 274, 'the charge swings between L and C;', { sz: 12.5, c: C.muted });
    b.text(189, 291, 'the source only makes up the loss in r', { sz: 12.5, c: C.muted });
    b.panel(378, 8, 362, 304, 'Its impedance: a peak, not a dip');
    const Q = 10;
    const z = (x) => {
      // (r + jX_L) in parallel with −jX_C, with r = 1 and both reactances Q at x = 1
      const a = [1, Q * x];
      const c = [0, -Q / x];
      const num = [a[0] * c[0] - a[1] * c[1], a[0] * c[1] + a[1] * c[0]];
      const den = [a[0] + c[0], a[1] + c[1]];
      return Math.hypot(num[0], num[1]) / Math.hypot(den[0], den[1]) / (Q * Q);
    };
    const P = b.plot({ x: 452, y: 56, w: 264, h: 190, x0: 0.6, x1: 1.4, y0: 0, y1: 1.12 });
    P.xticks([0.6, 0.8, 1, 1.2, 1.4], (v) => (v === 1 ? 'f_r' : v + ' f_r'));
    P.yticks([0, 0.5, 1], (v) => (v === 1 ? 'Q²r' : v === 0.5 ? '½ Q²r' : '0'));
    P.axes();
    P.curve(z, 0.6, 1.4, { c: C.accent, w: 2.6, n: 300 });
    b.dot(P.X(1), P.Y(z(1)), { c: C.accent, r: 4.5 });
    b.text(P.X(1) + 10, P.Y(z(1)) + 2, 'Z_{max} ≈ Q²r', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(559, 291, 'impedance against frequency, for Q = 10', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: the tank made of the 10 mH coil (10 Ω) and 100 nF. */
  G.tankExample = function (solved) {
    const b = start(solved ? 700 : 520, 246, solved
      ? 'The tank solved with a 1 volt source: its impedance at resonance is about 10 kilohms, so the source supplies only 0.1 milliamps, while about 3.2 milliamps, Q times as much, circulates between the coil and the capacitor'
      : 'A tank circuit between two terminals: a 10 millihenry coil with 10 ohms of resistance in one branch and a 100 nanofarad capacitor in the other; its impedance at the resonant frequency of 5.03 kilohertz is wanted');
    const C = b.C;
    const x0 = solved ? 80 : 130;
    const yt = 50;
    const yb = 190;
    b.wire([[x0, solved ? 106 : yt], [x0, yt], [x0 + 226, yt]]);
    b.wire([[x0, solved ? 134 : yb], [x0, yb], [x0 + 226, yb]]);
    if (solved) b.acsrc(x0, 120);
    else {
      b.term(x0, yt);
      b.term(x0, yb);
      b.text(x0 + 6, 125, 'Z = ?', { a: 'l', sz: 13.5, b: 1, c: C.muted });
    }
    tankPair(b, x0 + 126, x0 + 226, yt, yb, { color: solved });
    b.dot(x0 + 126, yt);
    b.dot(x0 + 126, yb);
    b.text(x0 + 110, 92, '10 mH', { a: 'r', sz: 13.5, b: 1 });
    b.text(x0 + 110, 166, '10 Ω', { a: 'r', sz: 13.5, b: 1 });
    b.text(x0 + 246, 125, '100 nF', { a: 'l', sz: 13.5, b: 1 });
    b.text(x0 + 113, 226, 'at f_r = 5.03 kHz', { sz: 13, b: 1 });
    if (solved) {
      b.text(x0 - 22, 116, '1 V', { a: 'r', sz: 13.5, b: 1 });
      b.text(x0 - 22, 134, 'rms', { a: 'r', sz: 13.5, b: 1 });
      b.flow(x0 + 50, yt, 1, 0, C.accent);
      b.text(x0 + 50, yt - 14, '0.1 mA', { sz: 13.5, b: 1, c: C.accent });
      b.loop(x0 + 176, 120, 25, { c: C.analog, from: -150, sweep: 300, w: 2.4, head: 9 });
      b.text(x0 + 176, 116, '3.2', { sz: 12.5, b: 1, c: C.analog });
      b.text(x0 + 176, 131, 'mA', { sz: 12.5, b: 1, c: C.analog });
      const tx = 440;
      b.text(tx, 76, 'Q = 316 / 10 = 31.6', { a: 'l', sz: 13.5, b: 1 });
      b.text(tx, 104, 'Z_{max} ≈ Q² r = 10 kΩ', { a: 'l', sz: 13.5, b: 1, c: C.accent });
      b.text(tx, 132, 'I_{line} = 1 V / 10 kΩ = 0.1 mA', { a: 'l', sz: 13.5, b: 1, c: C.accent });
      b.text(tx, 160, 'I_{circ} ≈ Q × I_{line} = 3.2 mA', { a: 'l', sz: 13.5, b: 1, c: C.analog });
      b.text(tx, 188, 'the same parts in series', { a: 'l', sz: 12.5, c: C.muted });
      b.text(tx, 205, 'would look like only 10 Ω', { a: 'l', sz: 12.5, c: C.muted });
    }
    return b.svg();
  };

  /* Energy swapping in a tank: four instants of one cycle, and v_C and i against the angle. */
  G.energySwap = function () {
    const b = start(748, 438, 'One cycle of a tank circuit in four stages, with the capacitor voltage and the loop current plotted below. Stage 1: the capacitor is fully charged, all the energy is in its electric field and no current flows. Stage 2, a quarter cycle later: the capacitor is empty, the current is at its peak and all the energy is in the magnetic field of the coil. Stage 3: the capacitor is fully charged the other way around and the current is zero again. Stage 4: the current is at its peak in the opposite direction. The voltage is a cosine wave and the current a sine wave, a quarter cycle apart');
    const C = b.C;
    const st = [
      { t: 'Capacitor full', v: 1, i: 0 },
      { t: 'Current at its peak', v: 0, i: 1 },
      { t: 'Full the other way', v: -1, i: 0 },
      { t: 'Peak, reversed', v: 0, i: -1 },
    ];
    st.forEach((s, k) => {
      const x0 = 8 + k * 185;
      b.panel(x0, 8, 177, 222, '');
      badge(b, x0 + 22, 28, String(k + 1));
      b.text(x0 + 38, 33, s.t, { a: 'l', sz: 13.5, b: 1 });
      const xc = x0 + 52;
      const xl = x0 + 126;
      const yt = 62;
      const yb = 150;
      b.wire([[xc, yt + 14], [xc, yt], [xl, yt]]);
      b.wire([[xc, yb - 14], [xc, yb], [xl, yb]]);
      b.cap(xc, yt + 14, xc, yb - 14, { gap: 24, pl: 16, c: s.v ? C.good : C.ink, wire: C.ink });
      b.coil(xl, yt, xl, yb, { c: s.i ? C.field : C.ink, wire: C.ink });
      if (s.v) {
        [-9, 0, 9].forEach((dx) => b.arrow(xc + dx, 106 - s.v * 8, xc + dx, 106 + s.v * 8, { c: C.good, w: 1.6, head: 6 }));
        b.text(xc - 26, 99, s.v > 0 ? '+' : '−', { sz: 16, b: 1, c: s.v > 0 ? C.pos : C.neg });
        b.text(xc - 26, 124, s.v > 0 ? '−' : '+', { sz: 16, b: 1, c: s.v > 0 ? C.neg : C.pos });
      }
      if (s.i) {
        b.ellipse(xl + 6, 106, 22, 40, { c: C.field, w: 1.6, sop: 0.75, dash: '5 4' });
        b.ellipse(xl + 6, 106, 34, 52, { c: C.field, w: 1.4, sop: 0.45, dash: '5 4' });
        b.flow(x0 + 89, yt, s.i, 0, C.analog);
        b.flow(x0 + 89, yb, -s.i, 0, C.analog);
      }
      const bar = (y, frac, c, name) => {
        b.rect(x0 + 78, y, 84, 11, { c: C.muted, w: 1.2 });
        if (frac) b.rect(x0 + 78, y, 84 * frac, 11, { fill: c, op: 0.75 });
        b.text(x0 + 72, y + 10, name, { a: 'r', sz: 12, c: C.muted });
      };
      bar(180, s.v * s.v, C.good, 'electric');
      bar(202, s.i * s.i, C.field, 'magnetic');
    });
    const P = b.plot({ x: 84, y: 262, w: 580, h: 120, x0: 0, x1: 360, y0: -1.25, y1: 1.25 });
    P.xticks([0, 90, 180, 270, 360], (v) => v + '°');
    P.axes({ zero: true });
    P.curve((th) => Math.cos(th * RAD), 0, 360, { c: C.good, w: 2.6 });
    P.curve((th) => Math.sin(th * RAD), 0, 360, { c: C.analog, w: 2.6 });
    [[0, 1], [90, 1], [180, -1], [270, -1]].forEach((m, k) => {
      b.dot(P.X(m[0]), P.Y(m[1]), { c: k % 2 ? C.analog : C.good, r: 4.5 });
      badge(b, P.X(m[0]) + 16, P.Y(m[1]) + (m[1] > 0 ? -2 : 2), String(k + 1));
    });
    b.text(P.X(38), P.Y(0.9), 'v_C', { a: 'l', sz: 14, b: 1, c: C.good });
    b.text(P.X(128), P.Y(0.9), 'i', { a: 'l', sz: 15, b: 1, it: 1, c: C.analog });
    b.text(P.X(360) + 12, P.Y(0) - 14, 'one', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(360) + 12, P.Y(0) + 3, 'cycle', { a: 'l', sz: 12.5, c: C.muted });
    b.text(374, 428, 'capacitor voltage and loop current, a quarter cycle apart: when one is at its peak the other is zero', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Selectivity: a circuit tuned to 1000 kHz with three values of Q, against stations 10 kHz apart. */
  G.selectivity = function () {
    const b = start(720, 380, 'The response of a tuned circuit set to 1000 kilohertz, against frequency from 960 to 1040 kilohertz, for three values of Q, with five broadcast stations 10 kilohertz apart drawn as bands. With Q equal to 25 the curve is so broad that the neighboring stations at 990 and 1010 kilohertz come through at more than 0.8 of full strength. With Q equal to 100 the wanted station passes and its neighbors are cut to less than half. With Q equal to 400 the curve is narrower than the wanted station itself, so the edges of its signal are cut off');
    const C = b.C;
    const P = b.plot({ x: 80, y: 40, w: 520, h: 262, x0: 960, x1: 1040, y0: 0, y1: 1.1 });
    [980, 990, 1000, 1010, 1020].forEach((f) => {
      b.rect(P.X(f - 4), P.Y(1.1), P.X(f + 4) - P.X(f - 4), 262, { fill: f === 1000 ? C.good : C.muted, op: f === 1000 ? 0.2 : 0.13 });
    });
    P.xticks([960, 970, 980, 990, 1000, 1010, 1020, 1030, 1040], (v) => (v === 1040 ? '1040 kHz' : String(v)), { grid: false });
    P.yticks([0, 0.5, 1], (v) => String(v));
    P.axes();
    const res = (Q) => (f) => 1 / Math.sqrt(1 + Q * Q * Math.pow(f / 1000 - 1000 / f, 2));
    P.curve(res(25), 960, 1040, { c: C.analog, w: 2.4, n: 300 });
    P.curve(res(400), 960, 1040, { c: C.field, w: 2.4, n: 600 });
    P.curve(res(100), 960, 1040, { c: C.accent, w: 2.8, n: 400 });
    b.text(P.X(1000), P.Y(1.1) - 8, 'the wanted station', { sz: 12.5, b: 1, c: C.good });
    b.text(P.X(980), P.Y(1.1) - 8, 'neighbors', { sz: 12.5, c: C.muted });
    b.text(P.X(1020), P.Y(1.1) - 8, 'neighbors', { sz: 12.5, c: C.muted });
    b.text(80, 28, 'response', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(1000), 370, 'frequency: the tuned circuit is set to 1000 kHz; stations sit 10 kHz apart', { sz: 12.5, c: C.muted });
    const tx = 612;
    b.text(tx, 70, 'BW = f_r / Q', { a: 'l', sz: 13, b: 1 });
    [['Q = 25', C.analog, '40 kHz wide:', 'too broad'], ['Q = 100', C.accent, '10 kHz wide:', 'about right'], ['Q = 400', C.field, '2.5 kHz wide:', 'too narrow']].forEach((m, k) => {
      const y = 104 + k * 66;
      b.line(tx, y - 5, tx + 22, y - 5, { c: m[1], w: 2.6 });
      b.text(tx + 30, y, m[0], { a: 'l', sz: 13, b: 1, c: m[1] });
      b.text(tx, y + 19, m[2], { a: 'l', sz: 12.5, c: C.muted });
      b.text(tx, y + 36, m[3], { a: 'l', sz: 12.5, c: C.muted });
    });
    return b.svg();
  };

  /* Worked example: tuning 540 to 1600 kHz with a 240 µH coil. */
  G.radioExample = function (solved) {
    const C1 = (f) => 1 / (Math.pow(TAU * f, 2) * 240e-6);
    if (!solved) {
      const b = start(560, 232, 'A tuned circuit for a radio: an antenna feeds a 240 microhenry coil in parallel with a variable capacitor, whose range is wanted for tuning from 540 to 1600 kilohertz');
      const C = b.C;
      b.wire([[150, 60], [150, 34]]);
      b.wire([[136, 20], [150, 34], [164, 20]]);
      b.line(150, 34, 150, 16);
      b.wire([[150, 60], [330, 60], [330, 68]]);
      b.wire([[230, 190], [330, 190], [330, 182]]);
      b.coil(230, 60, 230, 190);
      b.cap(330, 68, 330, 182);
      b.arrow(306, 150, 356, 100, { c: C.accent, w: 2, head: 8 });
      b.dot(230, 60);
      b.gnd(280, 190);
      b.dot(280, 190);
      b.text(150, 82, 'antenna', { sz: 12.5, c: C.muted });
      b.text(212, 130, 'L = 240 µH', { a: 'r', sz: 13.5, b: 1 });
      b.text(366, 122, 'C = ?', { a: 'l', sz: 13.5, b: 1, c: C.accent });
      b.text(366, 141, 'variable', { a: 'l', sz: 12.5, c: C.muted });
      b.text(366, 176, 'to tune 540 kHz', { a: 'l', sz: 13, b: 1 });
      b.text(366, 194, 'to 1600 kHz', { a: 'l', sz: 13, b: 1 });
      return b.svg();
    }
    const b = start(720, 372, 'The resonant frequency of a 240 microhenry coil against the capacitance across it, from 30 to 400 picofarads: a falling curve. 362 picofarads tunes 540 kilohertz and 41.2 picofarads tunes 1600 kilohertz, so a capacitance range of about 9 to 1 covers a frequency range of 3 to 1');
    const C = b.C;
    const P = b.plot({ x: 84, y: 36, w: 480, h: 270, x0: 0, x1: 400, y0: 0, y1: 2000 });
    P.xticks([0, 100, 200, 300, 400], (v) => (v === 400 ? '400 pF' : String(v)));
    P.yticks([0, 500, 1000, 1500, 2000], (v) => (v === 2000 ? '2000 kHz' : String(v)));
    P.axes();
    P.curve((c) => 1 / (TAU * Math.sqrt(240e-6 * c * 1e-12)) / 1000, 26.4, 400, { c: C.accent, w: 2.6, n: 300 });
    [[540, '362 pF', '540 kHz'], [1600, '41.2 pF', '1600 kHz']].forEach((m) => {
      const c = C1(m[0] * 1000) * 1e12;
      b.line(P.X(c), P.Y(m[0]), P.X(c), P.Y(0), { c: C.analog, w: 1.6, dash: '4 4' });
      b.line(P.X(0), P.Y(m[0]), P.X(c), P.Y(m[0]), { c: C.analog, w: 1.6, dash: '4 4' });
      b.dot(P.X(c), P.Y(m[0]), { c: C.analog, r: 4.5 });
      b.text(P.X(c) + 10, P.Y(m[0]) - 8, m[2] + ' needs ' + m[1], { a: 'l', sz: 13.5, b: 1, c: C.analog });
    });
    b.text(84, 24, 'resonant frequency', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(200), 364, 'capacitance across the 240 µH coil', { sz: 12.5, c: C.muted });
    const tx = 584;
    b.text(tx, 110, 'frequency: 3 to 1', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 132, 'capacitance:', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 150, 'about 9 to 1', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 180, 'because f goes', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 197, 'as 1 / √C', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  };
  /* ====================================================================== passive filters and decibels */

  const dB = (v) => 20 * lg(Math.max(v, 1e-6));
  const lp = (x) => 1 / Math.hypot(1, x); // first-order low-pass and high-pass gains at x = f / f_c
  const hp = (x) => x / Math.hypot(1, x);

  /* A decibel scale with the voltage and power ratios worth knowing. */
  G.dbRuler = function () {
    const b = start(748, 262, 'A decibel scale from minus 40 to plus 20 decibels with the matching voltage ratios above it and power ratios below it. 0 decibels is a ratio of 1. Plus 3 decibels is 1.41 times the voltage and twice the power; plus 6 decibels is twice the voltage and 4 times the power; plus 20 decibels is 10 times the voltage and 100 times the power. Minus 3 decibels is 0.707 of the voltage and half the power; minus 6 decibels is half the voltage and a quarter of the power; minus 20 decibels is a tenth of the voltage and a hundredth of the power; minus 40 decibels is a hundredth of the voltage and a ten-thousandth of the power');
    const C = b.C;
    const X = (d) => 164 + (d + 40) * 9.2;
    const y = 128;
    b.rect(X(-40), y - 9, X(0) - X(-40), 18, { fill: C.bad, op: 0.1 });
    b.rect(X(0), y - 9, X(20) - X(0), 18, { fill: C.good, op: 0.13 });
    b.line(X(-40), y, X(20), y, { c: C.ink, w: 2 });
    for (let d = -40; d <= 20; d += 2) b.line(X(d), y - (d % 10 ? 4 : 8), X(d), y + (d % 10 ? 4 : 8), { c: C.ink, w: d % 10 ? 1 : 1.6 });
    const marks = [[-40, '0.01', '0.0001', 0], [-20, '0.1', '0.01', 0], [-6, '0.5', '0.25', 1], [-3, '0.707', '0.5', 0], [0, '1', '1', 1], [3, '1.41', '2', 0], [6, '2', '4', 1], [20, '10', '100', 0]];
    marks.forEach((m) => {
      const hi = m[3] ? 22 : 0;
      b.line(X(m[0]), y - 12, X(m[0]), y - 40 - hi, { c: C.accent, w: 1.4 });
      b.line(X(m[0]), y + 12, X(m[0]), y + 34 + hi, { c: C.analog, w: 1.4 });
      b.dot(X(m[0]), y, { c: C.ink, r: 3.5 });
      b.text(X(m[0]), y - 46 - hi, '×' + m[1], { sz: 13.5, b: 1, c: C.accent });
      b.text(X(m[0]), y + 50 + hi, '×' + m[2], { sz: 13.5, b: 1, c: C.analog });
    });
    [-40, -30, -20, -10, 10, 20].forEach((d) => b.text(X(d) + (d % 20 ? 0 : 5), y + 27, (d > 0 ? '+' : '−') + Math.abs(d), { a: d % 20 ? null : 'l', sz: 12.5, c: C.muted }));
    b.text(X(0) + 5, y + 27, '0 dB', { a: 'l', sz: 12.5, b: 1 });
    b.text(16, y - 46, 'voltage ratio', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(16, y + 5, 'decibels', { a: 'l', sz: 13, b: 1 });
    b.text(16, y + 50, 'power ratio', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(X(-30), 26, 'loss: negative decibels', { sz: 12.5, c: C.muted });
    b.text(X(11), 26, 'gain: positive', { sz: 12.5, c: C.muted });
    b.dim(X(-40), 238, X(-20), 238, { c: C.muted, w: 1.4, head: 6 });
    b.dim(X(-20), 238, X(0), 238, { c: C.muted, w: 1.4, head: 6 });
    b.text(X(-30), 256, 'another 20 dB: ÷10 again', { sz: 12.5, c: C.muted });
    b.text(X(-10), 256, '20 dB: voltage ÷10', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: a filter that passes 0.5 V of 5 V, followed by an amplifier with a gain of 20. */
  G.chainExample = function (solved) {
    const b = start(700, solved ? 216 : 150, solved
      ? 'The chain solved: the filter’s gain is minus 20 decibels and the amplifier’s plus 26 decibels, which add to plus 6 decibels overall, a voltage gain of 2: the 5 volt input leaves as 10 volts'
      : 'A signal chain: 5 volts enters a filter, 0.5 volts leaves it and enters an amplifier with a voltage gain of 20');
    const C = b.C;
    const y = 70;
    const box = (x, s1, s2) => {
      b.box(x, y - 34, 150, 68, { c: C.ink, w: 2, fill: C.panel, r: 8 });
      b.text(x + 75, y - 3, s1, { sz: 14, b: 1 });
      b.text(x + 75, y + 17, s2, { sz: 12.5, c: C.muted });
    };
    b.arrow(70, y, 138, y, { head: 9 });
    box(140, 'filter', 'passes a tenth');
    b.arrow(290, y, 398, y, { head: 9 });
    box(400, 'amplifier', 'voltage gain 20');
    b.arrow(550, y, 628, y, { head: 9 });
    b.text(60, y + 5, '5 V', { a: 'r', sz: 14, b: 1 });
    b.text(344, y - 12, '0.5 V', { sz: 14, b: 1 });
    b.text(638, y + 5, solved ? '10 V' : '?', { a: 'l', sz: 14, b: 1, c: solved ? C.accent : C.muted });
    if (solved) {
      b.text(215, 136, '−20 dB', { sz: 14, b: 1, c: C.analog });
      b.text(475, 136, '+26 dB', { sz: 14, b: 1, c: C.analog });
      b.text(345, 136, '+', { sz: 15, b: 1, c: C.muted });
      b.line(140, 152, 550, 152, { c: C.muted, w: 1.4 });
      b.text(345, 178, 'overall: −20 + 26 = +6 dB, a voltage gain of 2', { sz: 14, b: 1, c: C.accent });
      b.text(345, 200, 'multiplying the ratios (0.1 × 20 = 2) is adding the decibels', { sz: 12.5, c: C.muted });
    }
    return b.svg();
  };

  /*
   * A filter drawn as a ladder: input terminals at x, parts in series along the top to a node, parts in shunt
   * from the node to the bottom line, output terminals at x + w. o: {sl, hl (labels), plain, side, term}
   */
  const ladder = (b, x, yt, yb, w, series, shunt, o) => {
    const C = b.C;
    o = o || {};
    const col = (k) => (o.plain ? C.ink : k === 'R' ? C.analog : k === 'L' ? C.field : C.good);
    const xn = x + w - (o.tail == null ? 44 : o.tail);
    const seg = (xn - x) / series.length;
    series.forEach((k, i) => {
      part(b, k, x + i * seg, yt, x + (i + 1) * seg, yt, { c: col(k), len: 40, n: 3 });
      if (o.sl) b.text(x + (i + 0.5) * seg, yt - 17, o.sl[i], { sz: o.sz || 13.5, b: 1, c: o.plain ? C.ink : col(k) });
    });
    b.line(xn, yt, x + w, yt);
    b.line(x, yb, x + w, yb);
    const hs = (yb - yt) / shunt.length;
    shunt.forEach((k, i) => {
      part(b, k, xn, yt + i * hs, xn, yt + (i + 1) * hs, { c: col(k), len: 36, n: 3, r: 6 });
      if (o.hl) b.text(xn + (o.side === 'l' ? -18 : 18), yt + (i + 0.5) * hs + 5, o.hl[i], { a: o.side === 'l' ? 'r' : 'l', sz: o.sz || 13.5, b: 1, c: o.plain ? C.ink : col(k) });
    });
    b.dot(xn, yt);
    b.dot(xn, yb);
    if (o.term !== false) {
      b.term(x, yt);
      b.term(x, yb);
    }
    b.term(x + w, yt);
    b.term(x + w, yb);
    return { xn };
  };

  /* The four first-order filters, each with its computed gain against frequency. */
  G.firstOrder = function () {
    const b = start(748, 446, 'The four first-order filters, each drawn as a voltage divider with its gain plotted against frequency. RC low-pass: a series resistor with the output across a capacitor; the gain is flat up to the cutoff frequency and falls above it. RC high-pass: a series capacitor with the output across a resistor; the gain rises up to the cutoff frequency and is flat above it. RL low-pass: a series coil with the output across a resistor. RL high-pass: a series resistor with the output across a coil');
    const C = b.C;
    const list = [
      { t: 'RC low-pass', se: 'R', sh: 'C', fn: lp, fc: 'f_c = 1 / (2πRC)', note: 'C shorts the high frequencies to ground' },
      { t: 'RC high-pass', se: 'C', sh: 'R', fn: hp, fc: 'f_c = 1 / (2πRC)', note: 'C blocks the low frequencies' },
      { t: 'RL low-pass', se: 'L', sh: 'R', fn: lp, fc: 'f_c = R / (2πL)', note: 'L blocks the high frequencies' },
      { t: 'RL high-pass', se: 'R', sh: 'L', fn: hp, fc: 'f_c = R / (2πL)', note: 'L shorts the low frequencies to ground' },
    ];
    list.forEach((s, n) => {
      const x0 = 8 + (n % 2) * 370;
      const y0 = 8 + Math.floor(n / 2) * 218;
      b.panel(x0, y0, 362, 212, s.t);
      ladder(b, x0 + 26, y0 + 76, y0 + 146, 150, [s.se], [s.sh], { sl: [s.se], hl: [s.sh] });
      b.text(x0 + 26, y0 + 168, 'in', { sz: 12.5, c: C.muted });
      b.text(x0 + 176, y0 + 168, 'out', { sz: 12.5, c: C.muted });
      const P = b.plot({ x: x0 + 220, y: y0 + 52, w: 126, h: 86, x0: 0.01, x1: 100, y0: -44, y1: 5, log: true });
      b.line(P.X(1), P.Y(5), P.X(1), P.Y(-44), { c: C.muted, w: 1.2, dash: '4 4' });
      P.axes();
      P.curve((x) => dB(s.fn(x)), 0.01, 100, { c: C.accent, w: 2.6, n: 80 });
      b.text(P.X(1), P.Y(-44) + 17, 'f_c', { sz: 12.5, b: 1 });
      b.text(P.X(100), P.Y(-44) + 17, 'f', { a: 'r', sz: 12.5, c: C.muted });
      b.text(P.X(0.01) - 6, P.Y(0) + 4, '0 dB', { a: 'r', sz: 12, c: C.muted });
      b.text(x0 + 283, y0 + 176, s.fc, { sz: 13, b: 1 });
      b.text(x0 + 181, y0 + 200, s.note, { sz: 12.5, c: C.muted });
    });
    return b.svg();
  };

  /* Bode plot of the first-order low-pass and high-pass sections: gain and phase against f / f_c. */
  G.bode = function () {
    const b = start(748, 486, 'The Bode plot of a first-order filter: gain in decibels and phase in degrees against frequency on a logarithmic axis from a hundredth of the cutoff frequency to a hundred times it. Low-pass: the gain is flat at 0 decibels, is 3 decibels down at the cutoff frequency and then falls along a straight line at 20 decibels per decade, reaching minus 20 decibels at ten times the cutoff and minus 40 at a hundred times; the phase runs from 0 through minus 45 degrees at the cutoff to minus 90 degrees. High-pass: the mirror image, rising at 20 decibels per decade up to the cutoff, with a phase running from plus 90 degrees through plus 45 to 0. Dashed straight lines show the asymptotes, which meet at the cutoff frequency');
    const C = b.C;
    const xt = [0.01, 0.1, 1, 10, 100];
    const xn = (v) => (v === 1 ? 'f_c' : v + ' f_c');
    const P = b.plot({ x: 92, y: 40, w: 500, h: 236, x0: 0.01, x1: 100, y0: -46, y1: 6, log: true });
    P.xticks(xt, () => '');
    P.yticks([0, -10, -20, -30, -40], (v) => (v ? '−' + -v : '0 dB'));
    P.axes();
    b.guide(P.X(1), P.Y(6), P.X(1), 450);
    // asymptotes of the low-pass: flat, then −20 dB per decade from the corner
    b.wire([[P.X(0.01), P.Y(0)], [P.X(1), P.Y(0)], [P.X(100), P.Y(-40)]], { c: C.muted, w: 1.6, dash: '6 5' });
    P.curve((x) => dB(hp(x)), 0.01, 100, { c: C.analog, w: 2.4 });
    P.curve((x) => dB(lp(x)), 0.01, 100, { c: C.accent, w: 2.8 });
    [0.1, 0.5, 1, 2, 10, 100].forEach((x) => b.dot(P.X(x), P.Y(dB(lp(x))), { c: C.accent, r: 4 }));
    b.text(P.X(1) + 9, P.Y(0) - 9, '−3 dB at f_c', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(P.X(0.012), P.Y(0) - 9, 'low-pass', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(P.X(0.03), P.Y(-33), 'high-pass', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    // one decade of the roll-off
    b.wire([[P.X(10), P.Y(-20)], [P.X(100), P.Y(-20)], [P.X(100), P.Y(-40)]], { c: C.ink, w: 1.4 });
    b.text(P.X(31.6), P.Y(-20) - 8, 'one decade', { sz: 12.5, b: 1 });
    b.text(P.X(100) + 8, P.Y(-30) + 4, '20 dB', { a: 'l', sz: 12.5, b: 1 });
    b.text(P.X(0.09), P.Y(0) + 20, 'passband', { sz: 12.5, c: C.muted });
    b.text(P.X(7), P.Y(-40) + 4, 'roll-off', { a: 'r', sz: 12.5, c: C.muted });
    b.text(92, 28, 'gain', { a: 'l', sz: 12.5, c: C.muted });
    const Q = b.plot({ x: 92, y: 312, w: 500, h: 130, x0: 0.01, x1: 100, y0: -100, y1: 100, log: true });
    Q.xticks(xt, xn);
    Q.yticks([-90, -45, 0, 45, 90], (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '°');
    Q.axes();
    Q.curve((x) => 90 - Math.atan(x) / RAD, 0.01, 100, { c: C.analog, w: 2.4 });
    Q.curve((x) => -Math.atan(x) / RAD, 0.01, 100, { c: C.accent, w: 2.8 });
    b.dot(Q.X(1), Q.Y(-45), { c: C.accent, r: 4 });
    b.dot(Q.X(1), Q.Y(45), { c: C.analog, r: 4 });
    b.text(Q.X(1) + 10, Q.Y(-45) - 7, '−45° at f_c', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(Q.X(1) + 10, Q.Y(45) - 8, '+45° at f_c', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(92, 300, 'phase of the output', { a: 'l', sz: 12.5, c: C.muted });
    b.text(Q.X(1), 478, 'frequency (each step is ten times the one before)', { sz: 12.5, c: C.muted });
    const tx = 612;
    b.text(tx, 96, 'dots: the rows', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 113, 'of the table', { a: 'l', sz: 12.5, c: C.muted });
    b.line(tx, 142, tx + 26, 142, { c: C.muted, w: 1.6, dash: '6 5' });
    b.text(tx, 164, 'the straight-line', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 181, 'approximation', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: an RC low-pass filter, 1 kΩ and 100 nF, at 10 kHz. */
  G.lowpassExample = function (solved) {
    if (!solved) {
      const b = start(560, 226, 'An RC low-pass filter: the input signal at 10 kilohertz feeds a 1 kilohm resistor in series, and the output is taken across a 100 nanofarad capacitor');
      b.wire([[150, 108], [150, 66], [190, 66]]);
      b.wire([[150, 134], [150, 176], [190, 176]]);
      b.acsrc(150, 121);
      ladder(b, 190, 66, 176, 190, ['R'], ['C'], { plain: true, sl: ['R = 1 kΩ'], hl: ['C = 100 nF'], side: 'l', term: false, tail: 40 });
      b.text(126, 117, 'V_{in}', { a: 'r', sz: 13.5, b: 1 });
      b.text(126, 135, '10 kHz', { a: 'r', sz: 13.5, b: 1 });
      b.text(394, 126, 'V_{out} = ?', { a: 'l', sz: 13.5, b: 1, c: b.C.muted });
      return b.svg();
    }
    const b = start(720, 356, 'The gain of the filter in decibels against frequency from 100 hertz to 100 kilohertz. It is flat near 0 decibels at low frequencies, 3 decibels down at the cutoff frequency of 1.59 kilohertz and falling beyond it. At 10 kilohertz, 6.28 times the cutoff, the gain is minus 16.1 decibels: the output is 0.157 of the input and lags it by 81 degrees');
    const C = b.C;
    const fc = 1 / (TAU * 1000 * 100e-9);
    const P = b.plot({ x: 84, y: 36, w: 470, h: 256, x0: 100, x1: 100000, y0: -42, y1: 5, log: true });
    P.xticks([100, 1000, 10000, 100000], (v) => kHz(v));
    P.yticks([0, -10, -20, -30, -40], (v) => (v ? '−' + -v : '0 dB'));
    P.axes();
    P.curve((f) => dB(lp(f / fc)), 100, 100000, { c: C.accent, w: 2.6 });
    b.guide(P.X(fc), P.Y(5), P.X(fc), P.Y(-42));
    b.dot(P.X(fc), P.Y(-3.01), { c: C.accent, r: 4.5 });
    b.text(P.X(fc) - 10, P.Y(-3) + 22, 'f_c = 1.59 kHz', { a: 'r', sz: 13, b: 1, c: C.accent });
    b.text(P.X(fc) - 10, P.Y(-3) + 39, '−3 dB', { a: 'r', sz: 12.5, c: C.muted });
    const g = dB(lp(10000 / fc));
    b.line(P.X(10000), P.Y(g), P.X(10000), P.Y(-42), { c: C.analog, w: 1.6, dash: '4 4' });
    b.line(P.X(100), P.Y(g), P.X(10000), P.Y(g), { c: C.analog, w: 1.6, dash: '4 4' });
    b.dot(P.X(10000), P.Y(g), { c: C.analog, r: 4.5 });
    b.text(P.X(10000) + 10, P.Y(g) - 6, 'at 10 kHz: −16.1 dB', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text(84, 24, 'gain', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(3162), 348, 'frequency', { sz: 12.5, c: C.muted });
    const tx = 572;
    b.text(tx, 130, 'f / f_c = 6.28', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 156, 'V_{out} / V_{in}', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(tx, 174, '= 0.157', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(tx, 200, 'φ = −81°:', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 218, 'the output lags', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* One RC section against two in a row: 20 dB and 40 dB per decade (two identical sections, the second loading the first). */
  G.cascade = function () {
    const b = start(748, 392, 'The gain of one RC low-pass section and of two identical sections connected one after the other, against frequency from a tenth of the cutoff of one section to a hundred times it. One section falls at 20 decibels per decade and is 3 decibels down at its cutoff frequency. Two sections fall at 40 decibels per decade, reaching minus 80 decibels at a hundred times the cutoff; at the cutoff of one section the pair is already 9.5 decibels down, because the second section loads the first');
    const C = b.C;
    const two = (x) => 1 / Math.hypot(1 - x * x, 3 * x); // two identical RC sections, unbuffered
    const P = b.plot({ x: 84, y: 36, w: 440, h: 290, x0: 0.1, x1: 100, y0: -86, y1: 6, log: true });
    P.xticks([0.1, 1, 10, 100], (v) => (v === 1 ? 'f_c' : v + ' f_c'));
    P.yticks([0, -20, -40, -60, -80], (v) => (v ? '−' + -v : '0 dB'));
    P.axes();
    b.guide(P.X(1), P.Y(6), P.X(1), P.Y(-86));
    P.curve((x) => dB(lp(x)), 0.1, 100, { c: C.accent, w: 2.6 });
    P.curve((x) => dB(two(x)), 0.1, 100, { c: C.field, w: 2.6 });
    b.dot(P.X(1), P.Y(-3.01), { c: C.accent, r: 4.5 });
    b.dot(P.X(1), P.Y(dB(two(1))), { c: C.field, r: 4.5 });
    b.text(P.X(1) + 10, P.Y(-3) - 7, '−3 dB', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(P.X(1) - 10, P.Y(-9.5) + 16, '−9.5 dB', { a: 'r', sz: 13, b: 1, c: C.field });
    b.text(P.X(12), P.Y(-8), 'one section:', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(P.X(12), P.Y(-8) + 17, '20 dB per decade', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(P.X(24), P.Y(dB(two(24))) + 26, 'two sections:', { a: 'r', sz: 13, b: 1, c: C.field });
    b.text(P.X(24), P.Y(dB(two(24))) + 43, '40 dB per decade', { a: 'r', sz: 13, b: 1, c: C.field });
    b.text(84, 24, 'gain', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(3.16), 384, 'frequency, in multiples of the cutoff of one section', { sz: 12.5, c: C.muted });
    const mini = (y, n, c, s) => {
      b.text(548, y - 34, s, { a: 'l', sz: 13, b: 1, c });
      for (let k = 0; k < n; k++) {
        const x = 560 + k * 76;
        b.res(x, y, x + 60, y, { len: 30 });
        b.cap(x + 60, y, x + 60, y + 54, { pl: 9 });
        b.line(x + 60, y, x + 76, y);
        b.dot(x + 60, y, { r: 3 });
        b.dot(x + 60, y + 54, { r: 3 });
      }
      b.line(560, y + 54, 560 + n * 76, y + 54);
      b.term(560, y);
      b.term(560, y + 54);
      b.term(560 + n * 76, y);
      b.term(560 + n * 76, y + 54);
    };
    mini(96, 1, C.accent, 'one section');
    mini(232, 2, C.field, 'two in a row');
    return b.svg();
  };

  /* Band-pass and band-stop filters from a series LC circuit and a resistor (100 Ω, 10 mH, 100 nF), with their gains. */
  G.secondOrder = function () {
    const b = start(748, 372, 'Two filters built from a series LC circuit and a resistor, each with its gain plotted against frequency for 100 ohms, 10 millihenrys and 100 nanofarads. Band-pass: the coil and capacitor are in series with the signal and the output is taken across the resistor; the gain peaks at 0 decibels at the center frequency of 5.03 kilohertz and falls on both sides, with a bandwidth of 1.59 kilohertz. Band-stop, or notch: a series resistor, with the coil and capacitor in series across the output; the gain is near 0 decibels away from the center frequency and plunges in a narrow notch at it');
    const C = b.C;
    const X = (f) => TAU * f * L0 - 1 / (TAU * f * C0);
    const list = [
      { t: 'Band-pass: the LC lets f_0 through', se: ['L', 'C'], sh: ['R'], fn: (f) => 100 / Math.hypot(100, X(f)), note: 'near f_0 the LC pair is almost a short circuit' },
      { t: 'Band-stop (notch): the LC shorts out f_0', se: ['R'], sh: ['L', 'C'], fn: (f) => Math.abs(X(f)) / Math.hypot(100, X(f)), note: 'near f_0 the LC pair shorts the output to ground' },
    ];
    list.forEach((s, n) => {
      const x0 = 8 + n * 370;
      b.panel(x0, 8, 362, 356, s.t);
      ladder(b, x0 + 70, 70, n ? 164 : 150, 220, s.se, s.sh, { sl: s.se, hl: s.sh, tail: 50 });
      b.text(x0 + 70, n ? 186 : 172, 'in', { sz: 12.5, c: C.muted });
      b.text(x0 + 290, n ? 186 : 172, 'out', { sz: 12.5, c: C.muted });
      const P = b.plot({ x: x0 + 62, y: 206, w: 276, h: 96, x0: 500, x1: 50000, y0: -42, y1: 4, log: true });
      P.xticks([500, FR, 50000], (v) => (v === FR ? 'f_0 = 5.03 kHz' : kHz(v)));
      P.yticks([0, -20, -40], (v) => (v ? '−' + -v : '0 dB'));
      P.axes();
      P.curve((f) => Math.max(-42, dB(s.fn(f))), 500, 50000, { c: C.accent, w: 2.6, n: 600 });
      if (!n) {
        const h = half(X0 / 100).map((r) => r * FR);
        b.dim(P.X(h[0]) - 1, P.Y(-3) + 1, P.X(h[1]) + 1, P.Y(-3) + 1, { c: C.analog, head: 5, w: 1.4 });
        b.text(P.X(50000), P.Y(4) + 13, 'BW = 1.59 kHz', { a: 'r', sz: 12.5, b: 1, c: C.analog });
      }
      b.text(x0 + 181, 350, s.note, { sz: 12.5, c: C.muted });
    });
    return b.svg();
  };

  /* A two-way loudspeaker crossover at 3 kHz: 0.42 mH to the woofer, 6.6 µF to the tweeter (8 Ω each). */
  G.crossover = function () {
    const b = start(748, 330, 'Left: a two-way loudspeaker crossover. The amplifier feeds the woofer through a 0.42 millihenry coil, a low-pass filter, and the tweeter through a 6.6 microfarad capacitor, a high-pass filter; each loudspeaker is 8 ohms. Right: the gain of the two branches against frequency. The woofer branch is flat at low frequencies and falls above 3 kilohertz, the tweeter branch rises up to 3 kilohertz and is flat above it; they cross at 3 kilohertz, where each is 3 decibels down');
    const C = b.C;
    b.panel(8, 8, 330, 314, 'One amplifier, two loudspeakers');
    const spk = (x, y, c) => {
      b.rect(x - 9, y - 12, 12, 24, { c, w: 2, fill: C.bg });
      b.poly([[x + 3, y - 12], [x + 19, y - 24], [x + 19, y + 24], [x + 3, y + 12]], { c, w: 2, fill: C.bg });
    };
    b.wire([[52, 150], [52, 80], [250, 80]]);
    b.wire([[52, 178], [52, 268], [250, 268]]);
    b.acsrc(52, 164);
    b.wire([[120, 80], [120, 190], [150, 190]]);
    b.dot(120, 80);
    b.coil(150, 80, 230, 80, { c: C.accent, wire: C.ink });
    b.cap(150, 190, 230, 190, { c: C.analog, wire: C.ink });
    b.wire([[230, 80], [250, 80], [250, 104]]);
    b.wire([[250, 128], [250, 150], [290, 150], [290, 268], [250, 268]]);
    b.wire([[230, 190], [250, 190], [250, 204]]);
    b.wire([[250, 228], [250, 268]]);
    b.dot(250, 268);
    spk(254, 116, C.accent);
    spk(254, 216, C.analog);
    b.text(52, 204, 'amplifier', { sz: 12.5, c: C.muted });
    b.text(190, 58, '0.42 mH', { sz: 13, b: 1, c: C.accent });
    b.text(190, 222, '6.6 µF', { sz: 13, b: 1, c: C.analog });
    b.text(282, 104, 'woofer', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(282, 121, '8 Ω', { a: 'l', sz: 12.5, c: C.muted });
    b.text(296, 214, 'tweeter', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(296, 231, '8 Ω', { a: 'l', sz: 12.5, c: C.muted });
    b.text(173, 300, 'f_c = R / (2πL) = 1 / (2πRC) = 3 kHz', { sz: 13, b: 1 });
    b.panel(346, 8, 394, 314, 'Each gets its own part of the band');
    const P = b.plot({ x: 410, y: 56, w: 306, h: 200, x0: 100, x1: 20000, y0: -32, y1: 4, log: true });
    P.xticks([100, 300, 1000, 3000, 10000, 20000], (v) => (v === 20000 ? '20 kHz' : v >= 1000 ? v / 1000 + 'k' : String(v)));
    P.yticks([0, -10, -20, -30], (v) => (v ? '−' + -v : '0 dB'));
    P.axes();
    b.guide(P.X(3000), P.Y(4), P.X(3000), P.Y(-32));
    P.curve((f) => dB(lp(f / 3000)), 100, 20000, { c: C.accent, w: 2.6 });
    P.curve((f) => Math.max(-32, dB(hp(f / 3000))), 100, 20000, { c: C.analog, w: 2.6 });
    b.dot(P.X(3000), P.Y(-3.01), { c: C.ink, r: 4.5 });
    b.text(P.X(3000) + 9, P.Y(-15), '−3 dB each', { a: 'l', sz: 12.5, b: 1 });
    b.text(P.X(130), P.Y(0) + 20, 'woofer: lows', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(P.X(19000), P.Y(-25), 'tweeter: highs', { a: 'r', sz: 13, b: 1, c: C.analog });
    b.text(P.X(1400), 300, 'frequency, in Hz; the crossover is at 3 kHz', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: a coupling capacitor into 10 kΩ with the lowest signal frequency at 20 Hz. */
  G.couplingExample = function (solved) {
    if (!solved) {
      const b = start(560, 226, 'A coupling capacitor of unknown value in series between a signal source and the 10 kilohm input resistance of an amplifier; the lowest signal frequency is 20 hertz');
      const C = b.C;
      b.wire([[150, 108], [150, 66], [190, 66]]);
      b.wire([[150, 134], [150, 176], [190, 176]]);
      b.acsrc(150, 121);
      ladder(b, 190, 66, 176, 190, ['C'], ['R'], { plain: true, sl: ['C = ?'], hl: ['R_{in} = 10 kΩ'], side: 'l', term: false, tail: 40 });
      b.text(126, 117, 'signal,', { a: 'r', sz: 13, b: 1 });
      b.text(126, 135, '20 Hz up', { a: 'r', sz: 13, b: 1 });
      b.text(394, 117, 'into the', { a: 'l', sz: 12.5, c: C.muted });
      b.text(394, 134, 'amplifier', { a: 'l', sz: 12.5, c: C.muted });
      return b.svg();
    }
    const b = start(720, 356, 'The gain of the coupling circuit against frequency from 1 hertz to 1 kilohertz for three capacitors feeding 10 kilohms. With 0.8 microfarads the cutoff is at 20 hertz, so 20 hertz itself is 3 decibels down. With 1 microfarad the cutoff is 15.9 hertz and 20 hertz is 2.1 decibels down. With 10 microfarads the cutoff is 1.6 hertz and 20 hertz passes essentially untouched');
    const C = b.C;
    const P = b.plot({ x: 84, y: 36, w: 470, h: 256, x0: 1, x1: 1000, y0: -22, y1: 3, log: true });
    P.xticks([1, 10, 100, 1000], (v) => (v === 1000 ? '1 kHz' : v + ' Hz'));
    P.yticks([0, -3, -10, -20], (v) => (v ? '−' + -v : '0 dB'));
    P.axes();
    b.rect(P.X(20), P.Y(3), P.X(1000) - P.X(20), 256, { fill: C.good, op: 0.08 });
    b.line(P.X(20), P.Y(3), P.X(20), P.Y(-22), { c: C.good, w: 1.6, dash: '5 4' });
    const cs = [[0.796e-6, C.analog, '0.8 µF'], [1e-6, C.field, '1 µF'], [10e-6, C.accent, '10 µF']];
    cs.forEach((m) => {
      const fc = 1 / (TAU * 10000 * m[0]);
      P.curve((f) => Math.max(-22, dB(hp(f / fc))), 1, 1000, { c: m[1], w: 2.6 });
      b.dot(P.X(20), P.Y(dB(hp(20 / fc))), { c: m[1], r: 4.5 });
    });
    b.text(P.X(20) + 8, P.Y(-22) - 10, 'the signal band: 20 Hz and up', { a: 'l', sz: 12.5, b: 1, c: C.good });
    b.text(P.X(1.12), P.Y(-9), '10 µF', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(P.X(3.5), P.Y(-12), '1 µF', { a: 'r', sz: 13.5, b: 1, c: C.field });
    b.text(P.X(6.6), P.Y(-12), '0.8 µF', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text(84, 24, 'gain', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(31.6), 348, 'frequency', { sz: 12.5, c: C.muted });
    const tx = 572;
    b.text(tx, 70, 'at 20 Hz:', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 98, '0.8 µF: −3 dB', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(tx, 115, 'f_c = 20 Hz', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 143, '1 µF: −2.1 dB', { a: 'l', sz: 13, b: 1, c: C.field });
    b.text(tx, 160, 'f_c = 15.9 Hz', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 188, '10 µF: −0.03 dB', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(tx, 205, 'f_c = 1.6 Hz', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Output and input impedance as a voltage divider: the general case, bridging and matching. */
  G.loading = function () {
    const b = start(748, 300, 'Three drawings of one stage driving another. General: the driving stage is a signal source V S in series with its output impedance Z out; the driven stage is its input impedance Z in; together they form a voltage divider and only part of V S arrives. Bridging: 100 ohms driving 10 kilohms delivers 0.99 of the signal, a loss of 0.09 decibels. Matched: 50 ohms driving 50 ohms delivers half the signal, a loss of 6 decibels, but the most power');
    const C = b.C;
    const one = (x0, w, title, zo, zi, r1, r2, r3) => {
      b.panel(x0, 8, w, 284, title);
      const xs = x0 + 44;
      const xz = x0 + w - 82;
      b.box(x0 + 14, 50, xz - 30 - (x0 + 14), 138, { c: C.muted, dash: '6 5', w: 1.2, r: 8 });
      b.box(xz - 22, 50, x0 + w - 14 - (xz - 22), 138, { c: C.muted, dash: '6 5', w: 1.2, r: 8 });
      b.wire([[xs, 106], [xs, 82], [xs + 16, 82]]);
      b.res(xs + 16, 82, xz - 36, 82, { c: C.analog, len: 40 });
      b.line(xz - 36, 82, xz, 82);
      b.res(xz, 82, xz, 170, { c: C.accent, len: 40 });
      b.wire([[xz, 170], [xs, 170], [xs, 134]]);
      b.acsrc(xs, 120);
      b.dot(xz, 82, { r: 3.5 });
      b.text(xs + 20, 126, 'V_S', { a: 'l', sz: 13.5, b: 1 });
      b.text((xs + 16 + xz - 36) / 2, 68, zo, { sz: 13.5, b: 1, c: C.analog });
      b.text(xz + 16, 122, zi, { a: 'l', sz: 13.5, b: 1, c: C.accent });
      b.text(xz + 16, 140, 'V_{in}', { a: 'l', sz: 12.5, c: C.muted });
      b.text(x0 + w / 2, 216, r1, { sz: 13.5, b: 1 });
      b.text(x0 + w / 2, 242, r2, { sz: 12.5, c: C.muted });
      b.text(x0 + w / 2, 259, r3, { sz: 12.5, c: C.muted });
    };
    one(8, 264, 'Two stages make a divider', 'Z_{out}', 'Z_{in}', 'V_{in} = V_S × Z_{in} / (Z_{out} + Z_{in})', 'driving stage on the left,', 'driven stage on the right');
    one(280, 226, 'Bridging: low out, high in', '100 Ω', '10 kΩ', 'V_{in} = 0.99 V_S: −0.09 dB', 'for voltage signals: almost', 'nothing is lost');
    one(514, 226, 'Matched: equal', '50 Ω', '50 Ω', 'V_{in} = 0.5 V_S: −6 dB', 'for power and for cables: half', 'the voltage, the most power');
    return b.svg();
  };

  /* the resistors of a π pad between x1 and x2 */
  const piPad = (b, x1, x2, yt, yb, o) => {
    b.res(x1, yt, x1, yb, { c: o.c });
    b.res(x1, yt, x2, yt, { c: o.c });
    b.res(x2, yt, x2, yb, { c: o.c });
    b.dot(x1, yt);
    b.dot(x2, yt);
    b.dot(x1, yb);
    b.dot(x2, yb);
  };

  /* T, π and L attenuator pads. */
  G.pads = function () {
    const b = start(748, 250, 'Three resistive attenuator pads. A T pad: two equal series resistors R 1 with a shunt resistor R 2 from their junction to the common line. A pi pad: a series resistor R s with equal shunt resistors R p at each end. An L pad: one series resistor R s and one shunt resistor R p across the output');
    const C = b.C;
    const yt = 84;
    const yb = 164;
    const frame = (x0, title, note) => {
      b.panel(x0, 8, 238, 234, title);
      b.line(x0 + 26, yb, x0 + 212, yb);
      b.term(x0 + 26, yt);
      b.term(x0 + 26, yb);
      b.term(x0 + 212, yt);
      b.term(x0 + 212, yb);
      b.text(x0 + 26, yb + 22, 'in', { sz: 12.5, c: C.muted });
      b.text(x0 + 212, yb + 22, 'out', { sz: 12.5, c: C.muted });
      b.text(x0 + 119, 222, note, { sz: 12.5, c: C.muted });
    };
    let x0 = 8;
    frame(x0, 'T pad', 'matches Z_0 at both ends');
    b.res(x0 + 26, yt, x0 + 119, yt);
    b.res(x0 + 119, yt, x0 + 212, yt);
    b.res(x0 + 119, yt, x0 + 119, yb);
    b.dot(x0 + 119, yt);
    b.dot(x0 + 119, yb);
    b.text(x0 + 72, yt - 17, 'R_1', { sz: 14, b: 1 });
    b.text(x0 + 166, yt - 17, 'R_1', { sz: 14, b: 1 });
    b.text(x0 + 135, 129, 'R_2', { a: 'l', sz: 14, b: 1 });
    x0 = 255;
    frame(x0, 'π pad', 'matches Z_0 at both ends');
    b.line(x0 + 26, yt, x0 + 60, yt);
    b.line(x0 + 178, yt, x0 + 212, yt);
    piPad(b, x0 + 60, x0 + 178, yt, yb, {});
    b.text(x0 + 119, yt - 17, 'R_s', { sz: 14, b: 1 });
    b.text(x0 + 76, 129, 'R_p', { a: 'l', sz: 14, b: 1 });
    b.text(x0 + 162, 129, 'R_p', { a: 'r', sz: 14, b: 1 });
    x0 = 502;
    frame(x0, 'L pad', 'matches Z_0 at its input only');
    b.res(x0 + 26, yt, x0 + 150, yt);
    b.line(x0 + 150, yt, x0 + 212, yt);
    b.res(x0 + 150, yt, x0 + 150, yb);
    b.dot(x0 + 150, yt);
    b.dot(x0 + 150, yb);
    b.text(x0 + 88, yt - 17, 'R_s', { sz: 14, b: 1 });
    b.text(x0 + 166, 129, 'R_p', { a: 'l', sz: 14, b: 1 });
    return b.svg();
  };

  /* Worked example: a 10 dB π pad in a 50 Ω system. */
  G.padExample = function (solved) {
    const b = start(720, solved ? 288 : 240, solved
      ? 'The pad solved: shunt resistors of 96.2 ohms at each end and a series resistor of 71.2 ohms. Terminated in 50 ohms it presents 50 ohms to the source, and its output is 0.316 of its input, exactly minus 10 decibels'
      : 'A pi pad between a 50 ohm source and a 50 ohm load: two shunt resistors R p and a series resistor R s, to be chosen for a loss of 10 decibels');
    const C = b.C;
    const yt = 76;
    const yb = 176;
    b.wire([[70, 112], [70, yt], [96, yt]]);
    b.res(96, yt, 196, yt, { len: 40 });
    b.wire([[70, 140], [70, yb], [560, yb]]);
    b.acsrc(70, 126);
    b.line(196, yt, 270, yt);
    b.box(238, 40, 244, 168, { c: C.muted, dash: '6 5', w: 1.2, r: 10 });
    piPad(b, 270, 450, yt, yb, { c: C.accent });
    b.wire([[450, yt], [560, yt]]);
    b.res(560, yt, 560, yb, { len: 40 });
    b.text(146, yt - 17, '50 Ω source', { sz: 13, b: 1 });
    b.text(578, 122, '50 Ω', { a: 'l', sz: 13, b: 1 });
    b.text(578, 140, 'load', { a: 'l', sz: 13, b: 1 });
    b.text(360, 32, 'the pad: a loss of 10 dB', { sz: 13, b: 1 });
    const q = (s, v) => (solved ? s + ' = ' + v : s + ' = ?');
    b.text(360, yt - 17, q('R_s', '71.2 Ω'), { sz: 13.5, b: 1, c: C.accent });
    b.text(288, 131, q('R_p', '96.2 Ω'), { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(432, 131, solved ? '96.2 Ω' : 'R_p = ?', { a: 'r', sz: 13.5, b: 1, c: C.accent });
    if (solved) {
      b.arrow(216, 232, 240, 212, { c: C.analog, head: 8 });
      b.text(210, 250, 'looking in: 50.0 Ω', { sz: 13, b: 1, c: C.analog });
      b.text(210, 268, 'the source sees its own impedance', { sz: 12.5, c: C.muted });
      b.text(520, 250, 'V_{out} = 0.316 V_{in}: −10 dB', { sz: 13, b: 1, c: C.analog });
      b.text(520, 268, '32.9 Ω of the 104.1 Ω after R_s', { sz: 12.5, c: C.muted });
    }
    return b.svg();
  };
  /* ====================================================================== the oscilloscope */

  /* The front panel of a two-channel scope. */
  G.frontPanel = function () {
    const b = start(748, 352, 'The front panel of a two-channel oscilloscope. On the left the screen with its graticule, showing a sine wave, with the settings 2 volts per division and 0.5 milliseconds per division along its bottom edge, and under it the two channel inputs and the probe-adjust terminal. On the right the controls in groups: vertical, with volts per division, position, coupling and probe buttons; horizontal, with time per division and position; trigger, with level, source, slope and mode; and buttons for cursors, automatic measurements and run or stop');
    const C = b.C;
    b.box(4, 4, 740, 344, { c: C.line, fill: C.panel, r: 14, w: 1.5 });
    const S = scope(b, 34, 34, 26, { foot: true });
    S.trace((x) => 2.2 * Math.sin((TAU * x) / 5), SC.t1);
    S.foot('CH1  2 V/div  DC', '0.5 ms/div');
    const knob = (x, y, label, c) => {
      b.circle(x, y, 17, { fill: C.bg, c: C.muted, w: 1.8 });
      b.line(x, y, x + 9, y - 11, { c: c || C.accent, w: 3 });
      b.text(x, y + 36, label, { sz: 12, b: 1 });
    };
    const btn = (x, y, w, s) => {
      b.box(x, y, w, 24, { c: C.muted, fill: C.bg, r: 5, w: 1.2 });
      b.text(x + w / 2, y + 16.5, s, { sz: 12, b: 1 });
    };
    const sec = (x, y, w, h, s) => {
      b.box(x, y, w, h, { c: C.line, r: 8, w: 1.2, fill: C.bg, op: 0.5 });
      b.text(x + 10, y + 19, s, { a: 'l', sz: 12.5, b: 1, c: C.muted });
    };
    sec(322, 26, 200, 158, 'VERTICAL (each channel)');
    knob(372, 82, 'VOLTS/DIV', C.analog);
    knob(470, 82, 'POSITION', C.analog);
    btn(332, 146, 36, 'DC');
    btn(374, 146, 36, 'AC');
    btn(416, 146, 40, 'GND');
    btn(462, 146, 50, 'PROBE');
    sec(530, 26, 200, 158, 'HORIZONTAL');
    knob(580, 82, 'TIME/DIV');
    knob(678, 82, 'POSITION');
    b.text(630, 162, 'the time base', { sz: 12, c: C.muted });
    sec(322, 192, 284, 110, 'TRIGGER');
    knob(368, 244, 'LEVEL', C.warn);
    btn(416, 222, 80, 'SOURCE');
    btn(504, 222, 92, 'SLOPE  ↑ ↓');
    btn(416, 258, 50, 'AUTO');
    btn(472, 258, 66, 'NORMAL');
    btn(544, 258, 54, 'SINGLE');
    sec(614, 192, 116, 110, '');
    btn(624, 202, 96, 'CURSORS');
    btn(624, 235, 96, 'MEASURE');
    btn(624, 268, 96, 'RUN / STOP');
    [['CH1', 60], ['CH2', 150]].forEach((m) => {
      b.circle(m[1], 316, 11, { fill: C.bg, c: C.muted, w: 2.4 });
      b.circle(m[1], 316, 4, { c: C.muted, w: 1.6 });
      b.text(m[1] + 18, 320.5, m[0], { a: 'l', sz: 12.5, b: 1 });
    });
    b.wire([[248, 324], [248, 310], [258, 310], [258, 324], [268, 324], [268, 310], [278, 310], [278, 324]], { w: 1.8 });
    b.text(288, 321, 'probe adjust', { a: 'l', sz: 12.5, b: 1 });
    return b.svg();
  };

  /* Reading a sine wave from the graticule: 4.4 divisions tall at 2 V/div, 5 divisions per cycle at 0.2 ms/div. */
  G.reading = function (solved) {
    const b = start(748, 344, solved
      ? 'The screen of the example with its readings: 4.4 divisions at 2 volts per division is 8.8 volts peak to peak, 4.4 volts peak and 3.11 volts rms; 5 divisions at 0.2 milliseconds per division is a period of 1 millisecond, a frequency of 1 kilohertz'
      : 'An oscilloscope screen of 10 by 8 divisions showing a sine wave. The trace is 4.4 divisions tall from its lowest to its highest point, and one cycle, between two rising zero crossings, is 5 divisions long. The settings are 2 volts per division and 0.2 milliseconds per division');
    const C = b.C;
    const S = scope(b, 30, 28, 34, { foot: true });
    S.trace((x) => 2.2 * Math.sin((TAU * (x - 1)) / 5), SC.t1);
    S.foot('CH1  2 V/div', '0.2 ms/div');
    S.guide(2.25, 2.2, 4.75, 2.2);
    S.guide(2.25, -2.2, 4.75, -2.2);
    S.dim(3.9, -2.2, 3.9, 2.2, '4.4 div', { a: 'l', dx: 8, dy: -30 });
    S.guide(1, 0, 1, -3.5);
    S.guide(6, 0, 6, -3.5);
    S.dim(1, -3.3, 6, -3.3, '5 div');
    const tx = 404;
    b.text(tx, 52, 'Settings', { a: 'l', sz: 13.5, b: 1 });
    b.text(tx, 74, 'vertical: 2 V/div', { a: 'l', sz: 13 });
    b.text(tx, 94, 'time base: 0.2 ms/div', { a: 'l', sz: 13 });
    b.text(tx, 132, 'Counted on the screen', { a: 'l', sz: 13.5, b: 1 });
    b.text(tx, 154, 'bottom to top: 4.4 divisions', { a: 'l', sz: 13 });
    b.text(tx, 174, 'one cycle: 5 divisions', { a: 'l', sz: 13 });
    if (solved) {
      b.text(tx, 212, 'Readings', { a: 'l', sz: 13.5, b: 1, c: C.accent });
      ['V_{pp} = 4.4 × 2 V = 8.8 V', 'V_p = 4.4 V,  V_{rms} = 3.11 V', 'T = 5 × 0.2 ms = 1 ms', 'f = 1 / T = 1 kHz'].forEach((t, k) => b.text(tx, 234 + k * 21, t, { a: 'l', sz: 13, b: 1 }));
    } else {
      b.text(tx, 212, 'Count along the center lines,', { a: 'l', sz: 12.5, c: C.muted });
      b.text(tx, 229, 'where the small ticks mark', { a: 'l', sz: 12.5, c: C.muted });
      b.text(tx, 246, 'fifths of a division.', { a: 'l', sz: 12.5, c: C.muted });
    }
    return b.svg();
  };

  /* The trigger: sweeps that start at a rising crossing of the level, and the screens that result. */
  G.trigger = function () {
    const b = start(748, 430, 'Top: a sine wave running on in time with a dashed trigger level drawn across it. Each sweep starts where the wave rises through the level and lasts two and a half cycles; rising crossings that come while a sweep is in progress are ignored, and the next sweep starts at the first one after it ends, so every sweep begins at the same point of the wave. Bottom: three screens. Triggered on the rising slope, the sweeps lie exactly on top of each other and the trace stands still, starting on its way up. Triggered on the falling slope, it stands still starting on its way down. Not triggered, each sweep starts at a different point and the screen shows several displaced copies: the trace rolls');
    const C = b.C;
    b.panel(8, 8, 732, 178, 'Each sweep waits for the signal to rise through the trigger level');
    const x0 = 40;
    const per = 95;
    const ym = 106;
    const amp = 40;
    const ph0 = Math.asin(0.4);
    const xr = (k) => x0 + (ph0 / TAU + k) * per; // rising crossings of the level
    [[0, 2.5], [3, 2.5], [6, 0.92]].forEach((m, k) => {
      b.rect(xr(m[0]), ym - amp - 8, m[1] * per, 2 * amp + 16, { fill: C.accent, op: 0.07 });
      b.dim(xr(m[0]), ym + amp + 20, xr(m[0]) + m[1] * per, ym + amp + 20, { c: C.accent, head: 6, w: 1.4 });
      b.text(xr(m[0]) + (m[1] * per) / 2, ym + amp + 16, 'sweep ' + (k + 1), { sz: 12.5, b: 1, c: C.accent });
    });
    const pts = [];
    for (let x = x0; x <= 708; x += 2) pts.push([x, ym - amp * Math.sin((TAU * (x - x0)) / per)]);
    b.wire(pts, { c: C.ink, w: 2.2 });
    b.line(x0, ym - 0.4 * amp, 708, ym - 0.4 * amp, { c: C.warn, w: 1.6, dash: '6 4' });
    b.text(712, ym - 0.4 * amp - 7, 'level', { a: 'r', sz: 12.5, b: 1, c: C.warn });
    for (let k = 0; k < 7; k++) {
      if (k % 3 === 0) b.dot(xr(k), ym - 0.4 * amp, { c: C.warn, r: 5 });
      else b.circle(xr(k), ym - 0.4 * amp, 4.5, { fill: C.bg, c: C.muted, w: 1.6 });
    }
    b.dot(430, 46, { c: C.warn, r: 5 });
    b.text(440, 50.5, 'starts a sweep', { a: 'l', sz: 12.5 });
    b.circle(556, 46, 4.5, { fill: C.bg, c: C.muted, w: 1.6 });
    b.text(566, 50.5, 'ignored: a sweep is running', { a: 'l', sz: 12.5 });
    const lv = 1;
    const p0 = Math.asin(lv / 2.5);
    const screens = [
      { t: 'Triggered, rising slope', n: 'every sweep lands on the last one', ph: [p0], op: null },
      { t: 'Triggered, falling slope', n: 'still steady, starting on the way down', ph: [Math.PI - p0], op: null },
      { t: 'Not triggered', n: 'sweeps start anywhere: the trace rolls', ph: [0.3, 1.5, 2.9, 4.1, 5.4], op: 0.55 },
    ];
    screens.forEach((s, k) => {
      const xp = 8 + k * 247;
      b.panel(xp, 194, 238, 228, s.t);
      const S = scope(b, xp + 29, 238, 18);
      if (k < 2) {
        S.guide(0, lv, 10, lv, SC.t3);
        b.poly([[S.X(0) - 7, S.Y(lv) - 6], [S.X(0) + 3, S.Y(lv)], [S.X(0) - 7, S.Y(lv) + 6]], { fill: SC.t3 });
      }
      s.ph.forEach((p) => S.trace((x) => 2.5 * Math.sin((TAU * x) / 4 + p), SC.t1, { op: s.op, w: s.op ? 1.8 : 2.2 }));
      b.text(xp + 119, 410, s.n, { sz: 12.5, c: C.muted });
    });
    return b.svg();
  };

  /* DC against AC coupling: the ripple on a 15 V supply at 5 V/div and at 0.1 V/div. */
  G.coupling = function () {
    const b = start(748, 366, 'Two screens showing the same 15 volt supply with 0.3 volts of ripple. DC coupled at 5 volts per division, the trace is a level line three divisions above the 0 volt marker and the ripple cannot be seen. AC coupled at 0.1 volts per division, a capacitor in series with the input blocks the 15 volts, the trace is centered on the 0 volt marker and the ripple fills three divisions');
    const C = b.C;
    const T = 1 / 120; // full-wave rectified 60 Hz
    const Vp = 15.15;
    const RC = 0.39;
    const v = (t) => {
      const u = ((t % T) + T) % T;
      return Math.max(Vp * Math.exp(-u / RC), Vp * Math.abs(Math.cos(TAU * 60 * u)));
    };
    let mean = 0;
    for (let k = 0; k < 400; k++) mean += v((k / 400) * T) / 400;
    const one = (x0, title, foot, fn, zero, ac, n1, n2) => {
      b.panel(x0, 8, 362, 350, title);
      const S = scope(b, x0 + 61, 46, 24, { foot: true });
      S.trace(fn, SC.t1, { n: 600 });
      S.foot(foot, '2 ms/div');
      b.poly([[S.X(0) - 7, S.Y(zero) - 6], [S.X(0) + 3, S.Y(zero)], [S.X(0) - 7, S.Y(zero) + 6]], { fill: SC.t3 });
      stext(b, S.X(0) + 8, S.Y(zero) + 16, '0 V', { a: 'l', c: SC.t3 });
      const y = 296;
      b.term(x0 + 52, y);
      if (ac) b.cap(x0 + 56, y, x0 + 190, y, { c: C.accent, wire: C.ink });
      else b.line(x0 + 56, y, x0 + 190, y);
      b.arrow(x0 + 190, y, x0 + 214, y, { head: 8 });
      b.text(x0 + 48, y - 14, 'input', { sz: 12.5, c: C.muted });
      b.text(x0 + 222, y + 4.5, 'to the amplifier', { a: 'l', sz: 12.5, c: C.muted });
      b.text(x0 + 181, 328, n1, { sz: 12.5, b: 1 });
      b.text(x0 + 181, 346, n2, { sz: 12.5, c: C.muted });
    };
    one(8, 'DC coupling: everything', 'CH1  5 V/div  DC', (x) => -3 + v(x * 0.002) / 5, -3, false, 'the 15 V level, three divisions up', 'the 0.3 V of ripple is a twentieth of a division: invisible');
    one(378, 'AC coupling: only what changes', 'CH1  0.1 V/div  AC', (x) => (v(x * 0.002) - mean) / 0.1, 0, true, 'the ripple, three divisions tall', 'a series capacitor has taken the 15 V away');
    return b.svg();
  };

  /* The ×10 probe and the scope input as a compensated divider. */
  G.probe = function () {
    const b = start(748, 332, 'The circuit of a times-ten probe connected to a scope input. In the probe tip a 9 megohm resistor sits in parallel with a small adjustable capacitor of about 10 picofarads. The cable leads to the scope input, which is 1 megohm to ground in parallel with about 90 picofarads of input and cable capacitance. The resistors divide the signal by ten at low frequencies and the capacitors divide it by ten at high frequencies, provided R 1 times C 1 equals R 2 times C 2; the circuit under test sees 10 megohms');
    const C = b.C;
    b.box(96, 44, 230, 160, { c: C.muted, dash: '6 5', w: 1.2, r: 10 });
    b.text(211, 34, '×10 probe', { sz: 13.5, b: 1 });
    b.box(412, 44, 250, 206, { c: C.muted, dash: '6 5', w: 1.2, r: 10 });
    b.text(537, 34, 'scope input', { sz: 13.5, b: 1 });
    const y = 118;
    b.term(44, y);
    b.text(44, y - 16, 'signal', { sz: 12.5, c: C.muted });
    b.line(48, y, 126, y);
    b.wire([[126, y], [126, 86], [146, 86]]);
    b.wire([[126, y], [126, 150], [146, 150]]);
    b.res(146, 86, 276, 86, { c: C.analog });
    b.cap(146, 150, 276, 150, { c: C.accent, wire: C.ink });
    b.arrow(190, 170, 232, 130, { c: C.accent, w: 2, head: 8 });
    b.wire([[276, 86], [296, 86], [296, y]]);
    b.wire([[276, 150], [296, 150], [296, y]]);
    b.dot(126, y);
    b.dot(296, y);
    b.line(296, y, 446, y, { w: 2 });
    b.text(369, y - 12, 'cable', { sz: 12.5, c: C.muted });
    b.line(446, y, 560, y);
    b.res(446, y, 446, 216, { c: C.analog });
    b.cap(540, y, 540, 216, { c: C.accent, wire: C.ink });
    b.line(446, 216, 540, 216);
    b.dot(446, y);
    b.dot(540, y);
    b.dot(493, 216);
    b.gnd(493, 216);
    b.arrow(560, y, 600, y, { head: 8 });
    b.text(606, y - 4, 'to the', { a: 'l', sz: 12.5, c: C.muted });
    b.text(606, y + 13, 'amplifier', { a: 'l', sz: 12.5, c: C.muted });
    b.text(211, 66, 'R_1 = 9 MΩ', { sz: 13.5, b: 1, c: C.analog });
    b.text(211, 190, 'C_1: trimmer, about 10 pF', { sz: 13, b: 1, c: C.accent });
    b.text(424, 160, 'R_2 =', { a: 'r', sz: 13.5, b: 1, c: C.analog });
    b.text(424, 178, '1 MΩ', { a: 'r', sz: 13.5, b: 1, c: C.analog });
    b.text(558, 166, 'C_2: input and', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(558, 183, 'cable, about', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(558, 200, '90 pF', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(30, 246, 'Slow signals: the resistors divide,', { a: 'l', sz: 12.5 });
    b.text(30, 264, '1 MΩ / (9 MΩ + 1 MΩ) = 1/10.', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(30, 290, 'Fast edges: the capacitors divide. The two agree when', { a: 'l', sz: 12.5 });
    b.text(30, 308, 'R_1 C_1 = R_2 C_2,  so  C_1 = C_2 / 9.', { a: 'l', sz: 12.5, b: 1, c: C.accent });
    b.text(718, 290, 'the circuit under test sees 10 MΩ', { a: 'r', sz: 12.5, c: C.muted });
    b.text(718, 308, 'and only about 9 pF', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Probe compensation: the probe-adjust square wave with C_1 too small, correct and too large (9 MΩ, 1 MΩ, C_2 = 90 pF). */
  G.compensation = function () {
    const b = start(748, 270, 'The 1 kilohertz probe-adjust square wave seen through a times-ten probe with three settings of its trimmer. Under-compensated, with the trimmer capacitance too small, each edge jumps only part of the way and creeps up to the flat level: rounded corners. Correctly compensated, the tops and bottoms are flat. Over-compensated, with too much capacitance, each edge overshoots and settles back: spikes at the corners');
    const C = b.C;
    const list = [
      { t: 'Under-compensated', c1: 7, c: C.warn, n: 'C_1 too small: rounded corners' },
      { t: 'Correct', c1: 10, c: C.good, n: 'C_1 = C_2 / 9: flat tops' },
      { t: 'Over-compensated', c1: 13, c: C.bad, n: 'C_1 too large: overshoot' },
    ];
    list.forEach((s, k) => {
      const x0 = 8 + k * 247;
      b.panel(x0, 8, 238, 254, s.t, { c: s.c });
      const S = scope(b, x0 + 19, 44, 20, { foot: true });
      const k0 = s.c1 / (s.c1 + 90) / 0.1; // the fraction of the step that arrives at once, relative to the final tenth
      const tau = (0.9e6 * (s.c1 + 90) * 1e-12) / 200e-6; // in divisions at 0.2 ms/div
      const pts = [];
      for (let h = 0; h < 4; h++) {
        const up = h % 2 === 0;
        const lvl = up ? 1.5 : -1.5;
        const stp = up ? 3 : -3;
        for (let j = 0; j <= 50; j++) {
          const t = (j / 50) * 2.5;
          pts.push([h * 2.5 + t, lvl + (k0 - 1) * stp * Math.exp(-t / tau)]);
        }
      }
      S.pts(pts, SC.t1);
      S.foot('CH1  ×10', '0.2 ms/div');
      b.text(x0 + 119, 250, s.n, { sz: 12.5, c: C.muted });
    });
    return b.svg();
  };

  /* Two channels: CH2 crosses zero one division after CH1, and a period is eight divisions. */
  G.phase = function () {
    const b = start(748, 344, 'An oscilloscope screen with two sine waves of the same frequency. The taller wave, channel 1, crosses zero going up at the first division; the smaller wave, channel 2, crosses zero going up one division later. One period of either wave is eight divisions. The time base is 125 microseconds per division');
    const C = b.C;
    const S = scope(b, 30, 28, 34, { foot: true });
    S.trace((x) => 2.4 * Math.sin((TAU * (x - 1)) / 8), SC.t1);
    S.trace((x) => 1.8 * Math.sin((TAU * (x - 2)) / 8), SC.t2);
    S.foot('CH1', '125 µs/div');
    b.text(S.X(0) + 46, S.Y(-4) + 21, 'CH2', { a: 'l', sz: 12.5, b: 1, c: SC.t2 });
    S.guide(1, 0, 1, 3.5);
    S.guide(2, 0, 2, 3.5);
    S.dim(1, 3.2, 2, 3.2, 'Δt = 1 div', { a: 'l', dx: 24, dy: 4.5 });
    S.guide(1, 0, 1, -3.5);
    S.guide(9, 0, 9, -3.5);
    S.dim(1, -3.3, 9, -3.3, 'T = 8 div');
    stext(b, S.X(3.3), S.Y(2.55), 'CH1', { c: SC.t1 });
    stext(b, S.X(6.7), S.Y(-1.25), 'CH2', { c: SC.t2 });
    const tx = 404;
    b.text(tx, 52, 'Two channels, one time base', { a: 'l', sz: 13.5, b: 1 });
    b.text(tx, 74, 'time base: 125 µs/div', { a: 'l', sz: 13 });
    b.text(tx, 94, 'trigger: CH1, rising slope', { a: 'l', sz: 13 });
    b.text(tx, 132, 'Counted on the screen', { a: 'l', sz: 13.5, b: 1 });
    b.text(tx, 154, 'CH2 crosses zero 1 division', { a: 'l', sz: 13 });
    b.text(tx, 172, 'after CH1 does', { a: 'l', sz: 13 });
    b.text(tx, 194, 'one period: 8 divisions', { a: 'l', sz: 13 });
    b.text(tx, 232, 'Compare matching points:', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 249, 'both crossings going up.', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 266, 'The later wave lags.', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example, part (b): a pulse wave that is high for 2 divisions of a 5-division period. */
  G.phaseExample = function (solved) {
    const b = start(748, 300, solved
      ? 'The results of the example. Part a: the period is 8 times 125 microseconds, 1 millisecond, so the frequency is 1 kilohertz; the delay of 125 microseconds is an eighth of a period, 45 degrees, and channel 2 lags. Part b: the pulse wave on the screen is high for 2 of every 5 divisions, a duty cycle of 40 percent'
      : 'An oscilloscope screen showing a pulse wave for part b of the example: in each period of 5 divisions it is high for 2 divisions and low for 3');
    const C = b.C;
    const S = scope(b, 30, 28, 28, { foot: true });
    const pts = [[0, -1.5]];
    for (let k = 0; k < 2; k++) {
      const x = 0.5 + k * 5;
      pts.push([x, -1.5], [x, 1.5], [x + 2, 1.5], [x + 2, -1.5]);
    }
    pts.push([10, -1.5]);
    S.pts(pts, SC.t1);
    S.foot('CH1', 'part (b)');
    S.guide(0.5, 1.5, 0.5, 3);
    S.guide(2.5, 1.5, 2.5, 3);
    S.dim(0.5, 2.6, 2.5, 2.6, 'high: 2 div');
    S.guide(0.5, -1.5, 0.5, -3.2);
    S.guide(5.5, -1.5, 5.5, -3.2);
    S.dim(0.5, -2.8, 5.5, -2.8, 'T = 5 div');
    const tx = 344;
    if (solved) {
      b.text(tx, 52, '(a) The two sine waves', { a: 'l', sz: 13.5, b: 1, c: C.accent });
      ['T = 8 × 125 µs = 1 ms,  f = 1 kHz', 'Δt = 1 × 125 µs = 125 µs', 'φ = 125 µs / 1 ms × 360° = 45°', 'CH2 is later, so it lags by 45°'].forEach((t, k) => b.text(tx, 76 + k * 21, t, { a: 'l', sz: 13, b: k < 3 ? 1 : 0, c: k < 3 ? C.ink : C.muted }));
      b.text(tx, 184, '(b) The pulse wave', { a: 'l', sz: 13.5, b: 1, c: C.accent });
      b.text(tx, 208, 'duty cycle = 2 div / 5 div = 40 %', { a: 'l', sz: 13, b: 1 });
      b.text(tx, 229, 'a ratio of two counts: the time base', { a: 'l', sz: 13, c: C.muted });
      b.text(tx, 247, 'setting cancels out', { a: 'l', sz: 13, c: C.muted });
    } else {
      b.text(tx, 52, 'Part (b): a pulse wave', { a: 'l', sz: 13.5, b: 1 });
      b.text(tx, 76, 'high for 2 divisions', { a: 'l', sz: 13 });
      b.text(tx, 96, 'in every period of 5 divisions', { a: 'l', sz: 13 });
      b.text(tx, 134, 'duty cycle = ?', { a: 'l', sz: 13.5, b: 1, c: C.muted });
    }
    return b.svg();
  };

  /* XY mode: Lissajous figures of two equal sine waves 0°, 45°, 90° and 135° apart. */
  G.lissajous = function () {
    const b = start(748, 276, 'Four screens in XY mode, where channel 1 moves the spot sideways and channel 2 moves it up and down, for two sine waves of the same frequency and size. In phase they draw a straight line sloping up to the right. At 45 degrees they draw a slanted ellipse that crosses the vertical center line at 0.71 of its full height. At 90 degrees they draw a circle, crossing the center line at its full height. At 135 degrees the ellipse slants the other way');
    const C = b.C;
    const list = [
      { p: 0, t: '0°: a line', n: 'crosses the center at 0' },
      { p: 45, t: '45°: a slanted ellipse', n: 'sin φ = 2.1 / 3 = 0.71' },
      { p: 90, t: '90°: a circle', n: 'sin φ = 3 / 3 = 1' },
      { p: 135, t: '135°: the other slant', n: 'sin φ = 0.71 again' },
    ];
    list.forEach((s, k) => {
      const x0 = 8 + k * 185;
      b.panel(x0, 8, 177, 260, s.t);
      const S = scope(b, x0 + 16, 46, 18, { nx: 8, ny: 8 });
      const pts = [];
      for (let j = 0; j <= 240; j++) {
        const th = (j / 240) * TAU;
        pts.push([4 + 3 * Math.sin(th), 3 * Math.sin(th + s.p * RAD)]);
      }
      S.pts(pts, SC.t1);
      const y0 = 3 * Math.sin(s.p * RAD);
      if (s.p) {
        b.dot(S.X(4), S.Y(y0), { c: SC.t3, r: 3.5 });
        b.dot(S.X(4), S.Y(-y0), { c: SC.t3, r: 3.5 });
      }
      if (k === 1) {
        S.dim(4.5, 0, 4.5, y0, '2.1', { a: 'l', dx: 6, dy: 4.5 });
        S.guide(4, y0, 4.5, y0);
        S.dim(7.3, 0, 7.3, 3, '3', { a: 'r', dx: -6, dy: 4.5 });
        S.guide(4, 3, 7.3, 3);
      }
      b.text(x0 + 88, 226, s.n, { sz: 12.5, b: 1 });
      b.text(x0 + 88, 250, k === 0 ? 'CH1 across, CH2 up' : k === 1 ? 'crossing ÷ full height' : k === 2 ? 'as open as it gets' : '180° − 45°: it leans back', { sz: 12.5, c: C.muted });
    });
    return b.svg();
  };

  /* Why the ground clip must go to ground: clipped to a live point it shorts the line through the scope. */
  G.groundClip = function () {
    const b = start(748, 338, 'A drawing of the fault that the ground-clip rule prevents. The power line has a hot wire at 120 volts, a neutral wire and a safety ground wire, with neutral and ground joined at the service panel. A line-powered circuit under test is connected between hot and neutral. The oscilloscope’s chassis, and with it the probe’s ground clip, is connected to the safety ground through its power cord. With the ground clip attached to a point of the circuit at line voltage, a heavy current flows from the hot wire through that point, the clip lead, the scope chassis and the ground wire back to the panel: a short circuit');
    const C = b.C;
    const yh = 70;
    const yn = 190;
    const yg = 280;
    // supply and the bond between neutral and ground at the panel
    b.wire([[60, 116], [60, yh], [300, yh]], { c: C.bad, w: 3 });
    b.wire([[60, 144], [60, yn], [220, yn]], { w: 2 });
    b.acsrc(60, 130);
    b.line(100, yn, 100, yg, { c: C.bad, w: 3 });
    b.dot(100, yn);
    b.dot(100, yg, { c: C.bad });
    b.text(112, 240, 'joined at', { a: 'l', sz: 12.5, c: C.muted });
    b.text(112, 257, 'the panel', { a: 'l', sz: 12.5, c: C.muted });
    b.line(60, yn, 100, yn, { c: C.bad, w: 3 });
    b.text(84, 126, '120 V', { a: 'l', sz: 13, b: 1 });
    b.text(84, 143, '60 Hz', { a: 'l', sz: 13, b: 1 });
    b.text(150, yh - 10, 'hot', { sz: 13, b: 1, c: C.bad });
    b.text(170, yn - 10, 'neutral', { sz: 13, b: 1 });
    b.text(330, yg + 21, 'safety ground: the third prong of every plug', { sz: 13, b: 1, c: C.good });
    // the circuit under test
    b.box(220, 36, 180, 184, { c: C.muted, dash: '6 5', w: 1.2, r: 10 });
    b.text(310, 28, 'line-powered circuit under test', { sz: 13, b: 1 });
    b.res(300, yh, 300, yn, { len: 48 });
    b.line(220, yn, 300, yn, { w: 2 });
    b.dot(300, yh, { c: C.bad, r: 5 });
    b.text(288, 134, 'load', { a: 'r', sz: 12.5, c: C.muted });
    b.text(310, yh + 22, 'a point at', { a: 'l', sz: 12.5, c: C.muted });
    b.text(310, yh + 39, 'line voltage', { a: 'l', sz: 12.5, c: C.muted });
    // the scope
    b.box(540, 60, 180, 150, { c: C.ink, w: 2, fill: C.panel, r: 10 });
    b.text(630, 96, 'oscilloscope', { sz: 13.5, b: 1 });
    b.text(630, 116, 'chassis and ground clip', { sz: 12.5, c: C.muted });
    b.text(630, 133, 'are tied to ground', { sz: 12.5, c: C.muted });
    b.wire([[300, yh], [440, yh], [540, 160]], { c: C.bad, w: 3 });
    b.wire([[540, 160], [630, 160], [630, 210]], { c: C.bad, w: 3, dash: '2 6' });
    b.wire([[630, 210], [630, yg], [100, yg]], { c: C.bad, w: 3 });
    b.line(100, yg, 40, yg, { c: C.good, w: 2.4 });
    b.gnd(40, yg, { c: C.good });
    b.flow(200, yh, 1, 0, C.bad);
    b.flow(380, yh, 1, 0, C.bad);
    b.flow(480, yg, -1, 0, C.bad);
    b.flow(220, yg, -1, 0, C.bad);
    b.text(458, 60, 'ground clip lead', { sz: 13, b: 1, c: C.bad });
    b.text(646, 250, 'power cord', { a: 'l', sz: 12.5, c: C.muted });
    b.text(374, 326, 'Red: the path of the fault current. Nothing in it limits the current except the wiring itself.', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Block diagram of a digital storage oscilloscope. */
  G.blocks = function () {
    const b = start(748, 268, 'Block diagram of a digital storage oscilloscope. The signal passes from the input and probe through the attenuator and coupling, set by volts per division, and the vertical amplifier to the analog-to-digital converter, usually 8 bits, which fills the memory with samples; the display draws the trace from the memory. A second path taps the amplified signal for the trigger, which compares it with the level and slope and tells the time base, set by time per division, when to start; the time base supplies the sample clock to the converter and the memory');
    const C = b.C;
    const w = 104;
    const gap = 20;
    const X = (k) => 14 + k * (w + gap);
    const box = (x, y, s1, s2, c) => {
      b.box(x, y, w, 58, { c: c || C.ink, w: 2, fill: C.panel, r: 8 });
      b.text(x + w / 2, y + 25, s1, { sz: 13.5, b: 1 });
      b.text(x + w / 2, y + 44, s2, { sz: 12, c: C.muted });
    };
    const top = [['input', 'probe ×1, ×10'], ['attenuator', 'VOLTS/DIV'], ['amplifier', 'vertical'], ['ADC', 'usually 8 bits'], ['memory', 'the record'], ['display', 'draws the trace']];
    top.forEach((m, k) => {
      box(X(k), 44, m[0], m[1]);
      if (k) b.arrow(X(k) - gap, 73, X(k), 73, { c: C.accent, w: 2.4, head: 8 });
    });
    b.text(X(0), 30, 'the signal path', { a: 'l', sz: 12.5, b: 1, c: C.accent });
    const xg = X(2) - 20; // the trigger box
    const xb = X(3) + 50; // the time-base box
    box(xg, 176, 'trigger', 'level, slope', C.analog);
    box(xb, 176, 'time base', 'TIME/DIV', C.analog);
    const xt = X(3) - gap / 2;
    b.dot(xt, 73, { c: C.accent, r: 4 });
    b.wire([[xt, 73], [xt, 146], [xg + w / 2, 146]], { c: C.analog, w: 2.2 });
    b.arrow(xg + w / 2, 146, xg + w / 2, 176, { c: C.analog, w: 2.2, head: 8 });
    b.arrow(xg + w, 205, xb, 205, { c: C.analog, w: 2.2, head: 8 });
    const xa = X(3) + 70;
    b.arrow(xa, 176, xa, 102, { c: C.analog, w: 2.2, head: 8 });
    const xm = X(4) + 20;
    b.arrow(xm, 176, xm, 102, { c: C.analog, w: 2.2, head: 8 });
    b.text((xg + w + xb) / 2, 196, 'start', { sz: 12.5, b: 1, c: C.analog });
    b.text(xa + 8, 144, 'sample', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(xa + 8, 161, 'clock', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(X(0), 196, 'the timing path:', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(X(0), 213, 'when to start and', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(X(0), 230, 'how fast to sample', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(X(5) + w, 196, 'sample rate used =', { a: 'r', sz: 12.5, c: C.muted });
    b.text(X(5) + w, 213, 'record length', { a: 'r', sz: 12.5, c: C.muted });
    b.text(X(5) + w, 230, '÷ (10 × time/div)', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  };

  const erf = (x) => {
    const t = 1 / (1 + 0.3275911 * Math.abs(x));
    const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return x < 0 ? -y : y;
  };

  /* Worked example: a 5 ns edge as shown by a 100 MHz and a 500 MHz scope (Gaussian edges, rise times add in squares). */
  G.riseExample = function (solved) {
    const b = start(720, 340, solved
      ? 'The edge of the example as three curves against time. The true edge rises from 10 to 90 percent in 5 nanoseconds. Through a 500 megahertz scope it is shown with a rise time of 5.05 nanoseconds, almost on top of the true edge. Through a 100 megahertz scope it is visibly slower, with a rise time of 6.1 nanoseconds'
      : 'A rising edge plotted against time, with its 10 percent and 90 percent levels marked: it takes 5 nanoseconds to get from one to the other');
    const C = b.C;
    const P = b.plot({ x: 80, y: 36, w: 460, h: 240, x0: 0, x1: 20, y0: -0.08, y1: 1.12 });
    P.xticks([0, 5, 10, 15, 20], (v) => (v === 20 ? '20 ns' : String(v)));
    P.yticks([0, 0.1, 0.5, 0.9, 1], (v) => (v === 0 ? '0' : v * 100 + ' %'));
    P.axes();
    const edge = (tr) => (t) => 0.5 * (1 + erf((t - 10) / ((tr / 2.563) * Math.SQRT2)));
    b.line(P.X(0), P.Y(0.1), P.X(20), P.Y(0.1), { c: C.muted, w: 1.2, dash: '4 4' });
    b.line(P.X(0), P.Y(0.9), P.X(20), P.Y(0.9), { c: C.muted, w: 1.2, dash: '4 4' });
    if (solved) {
      P.curve(edge(6.103), 0, 20, { c: C.analog, w: 2.6 });
      P.curve(edge(5.049), 0, 20, { c: C.accent, w: 2.6 });
    }
    P.curve(edge(5), 0, 20, { c: C.ink, w: solved ? 1.8 : 2.6, dash: solved ? '6 4' : null });
    b.dim(P.X(7.5), P.Y(0.1) + 16, P.X(12.5), P.Y(0.1) + 16, { c: C.ink, w: 1.4, head: 6 });
    b.line(P.X(7.5), P.Y(0.1), P.X(7.5), P.Y(0.1) + 22, { c: C.ink, w: 1.2 });
    b.line(P.X(12.5), P.Y(0.9), P.X(12.5), P.Y(0.1) + 22, { c: C.ink, w: 1.2, dash: '3 4' });
    b.text(P.X(13), P.Y(0.1) + 20, 'true rise time: 5 ns', { a: 'l', sz: 13, b: 1 });
    b.text(80, 24, 'height of the edge', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(10), 332, 'time', { sz: 12.5, c: C.muted });
    const tx = 558;
    const leg = (y, c, s1, s2, dash) => {
      b.line(tx, y - 5, tx + 26, y - 5, { c, w: 2.6, dash });
      b.text(tx + 34, y, s1, { a: 'l', sz: 13, b: 1, c });
      b.text(tx, y + 18, s2, { a: 'l', sz: 12.5, c: C.muted });
    };
    leg(70, C.ink, 'the real edge', 't_r = 5 ns', solved ? '6 4' : null);
    if (solved) {
      leg(130, C.accent, '500 MHz scope', 'shows 5.05 ns: within 1 %');
      leg(190, C.analog, '100 MHz scope', 'shows 6.1 ns: 22 % slow');
    } else {
      b.text(tx, 130, 'What will a 100 MHz', { a: 'l', sz: 12.5, c: C.muted });
      b.text(tx, 147, 'and a 500 MHz scope', { a: 'l', sz: 12.5, c: C.muted });
      b.text(tx, 164, 'show?', { a: 'l', sz: 12.5, c: C.muted });
    }
    return b.svg();
  };

  /* Aliasing: 4.2 cycles per division sampled 4 times per division looks like 0.2 cycles per division. */
  G.alias = function () {
    const b = start(748, 300, 'An oscilloscope screen showing a fast sine wave of 4.2 cycles per division as a faint line, the samples taken from it 4 times per division as dots, and the line the scope draws through the samples: a slow sine wave of only 0.2 cycles per division that is not really there, an alias');
    const C = b.C;
    const S = scope(b, 30, 28, 30);
    const f = 4.2;
    const fs = 4;
    S.trace((x) => 2.6 * Math.sin(TAU * f * x), SC.text, { n: 2400, w: 1, op: 0.55 });
    const sp = [];
    for (let k = 0; k <= 10 * fs; k++) sp.push([k / fs, 2.6 * Math.sin((TAU * f * k) / fs)]);
    S.pts(sp, SC.t1, { w: 2.6 });
    sp.forEach((p) => b.dot(S.X(p[0]), S.Y(p[1]), { c: SC.t2, r: 3.5 }));
    const tx = 364;
    const chip = (y, draw) => {
      b.rect(tx, y - 13, 40, 18, { fill: SC.bg, r: 4 });
      draw(tx, y - 4);
    };
    chip(60, (x, y) => b.wire([[x + 5, y + 4], [x + 9, y - 5], [x + 13, y + 5], [x + 17, y - 5], [x + 21, y + 5], [x + 25, y - 5], [x + 29, y + 5], [x + 33, y - 5]], { c: SC.text, w: 1, op: 0.8 }));
    b.text(tx + 50, 60, 'the real signal: 4.2 cycles per division', { a: 'l', sz: 13, b: 1 });
    chip(96, (x, y) => [10, 20, 30].forEach((d) => b.dot(x + d, y, { c: SC.t2, r: 3.5 })));
    b.text(tx + 50, 96, 'the samples: only 4 per division', { a: 'l', sz: 13, b: 1 });
    chip(132, (x, y) => b.line(x + 6, y, x + 34, y, { c: SC.t1, w: 2.6 }));
    b.text(tx + 50, 132, 'what the scope draws through them:', { a: 'l', sz: 13, b: 1 });
    b.text(tx + 50, 150, '0.2 cycles per division, a wave that is not there', { a: 'l', sz: 13, b: 1 });
    b.text(tx, 196, 'Every sample is a true reading. The mistake is in', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 213, 'joining them: there are fewer than two per cycle.', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 246, 'Cure: a faster time/div (more samples per cycle),', { a: 'l', sz: 12.5 });
    b.text(tx, 263, 'more memory, or peak detect.', { a: 'l', sz: 12.5 });
    return b.svg();
  };
})(); // EL.ac2Figs
