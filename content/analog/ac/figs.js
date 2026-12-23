/* AC & Reactive Circuits — the lesson figures of content/analog/ac, as theme-aware inline SVG.
 * Exposed as EL.acFigs: one function per figure, each returning an <svg> string. They are drawn with the
 * DC-circuits builder (EL.dcFigs, content/analog/dc/figs.js, loaded earlier), so they share its look: ink for the
 * circuit, accent blue for the thing being explained, analog orange for currents and drops, muted gray for
 * secondary text. Every color is a CSS variable. Plots are computed from the formulas in the lessons.
 * A function that takes `solved` draws a worked example: without it the circuit or plot as given, with it the
 * same drawing with the results (for the example's `figure` and `solved` fields).
 *
 *   EL.acFigs.start(W, H, ariaLabel)   the EL.dcFigs builder plus the parts this area needs:
 *     b.cap, b.coil, b.diode, b.sw (x1, y1, x2, y2, o)   capacitor, inductor, diode, switch between two points
 *     b.circle, b.rect, b.poly, b.path                   plain shapes
 *     b.dim(x1, y1, x2, y2, o)                           dimension line with a head at both ends
 *     b.guide(x1, y1, x2, y2, o)                         thin dashed helper line
 *
 *   sine-wave:             angleExample, sizes, rmsHeating, periodFrequency, timeExample, scopeExample,
 *                          waveShapes, lineVoltage
 *   capacitors:            chargeLine, homeMade, construction, typesAndSymbols, seriesParallel, seriesExample,
 *                          energyTriangle, ohmmeterTest
 *   rc-time-constant:      chargeStages, slowCharge, discharge, unequalPaths, squareResponse
 *   capacitive-reactance:  sourceAndPart, reactanceChart, leadWaves, rcPhasors, seriesRcExample,
 *                          couplingBypass, couplingExample
 *   inductors:             lenzPolarity, inducedExample, coilFactors, airCoil, inductorTypes, seriesParallelL,
 *                          energyParabola, rlExample, kick  (and sourceAndPart for the choke)
 */
(function () {
  'use strict';
  const EL = window.EL;
  const F = EL.dcFigs;
  const A = (EL.acFigs = {});

  const r1 = (v) => (Math.round(v * 10) / 10).toString();
  const sinD = (deg) => Math.sin((deg * Math.PI) / 180);
  const X = {
    scopeBg: 'var(--c-scope-bg)', scopeGrid: 'var(--c-scope-grid)', scopeText: 'var(--c-scope-text)',
    trace1: 'var(--c-trace1)', trace2: 'var(--c-trace2)', metal: 'var(--c-metal)', oxide: 'var(--c-oxide)',
    copper: 'var(--c-copper)', glow: 'var(--c-glow)', silicon: 'var(--c-silicon)',
  };

  /* the DC builder with the extra parts */
  function start(W, H, aria) {
    const b = F.start(W, H, aria);
    const C = b.C;
    const geo = (x1, y1, x2, y2) => {
      const L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      return { L, ux, uy, nx: -uy, ny: ux, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
    };
    /* leads from both ends to a body of length `len` in the middle; returns the body's end points */
    const leads = (x1, y1, x2, y2, len, c) => {
      const g = geo(x1, y1, x2, y2);
      const P = [g.mx - (g.ux * len) / 2, g.my - (g.uy * len) / 2];
      const Q = [g.mx + (g.ux * len) / 2, g.my + (g.uy * len) / 2];
      b.line(x1, y1, P[0], P[1], { c });
      b.line(Q[0], Q[1], x2, y2, { c });
      return { g, P, Q };
    };
    const style = (o) => 'fill:' + (o.fill || 'none') + ';stroke:' + (o.c || 'none') + ';stroke-width:' + (o.w == null ? 2 : o.w) +
      (o.dash ? ';stroke-dasharray:' + o.dash : '') + (o.op != null ? ';fill-opacity:' + o.op : '') + (o.sop != null ? ';stroke-opacity:' + o.sop : '') +
      ';stroke-linejoin:round;stroke-linecap:' + (o.cap || 'round');
    b.circle = (x, y, r, o) => b.raw('<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r1(r) + '" style="' + style(o || {}) + '"/>');
    b.ellipse = (x, y, rx, ry, o) => b.raw('<ellipse cx="' + r1(x) + '" cy="' + r1(y) + '" rx="' + r1(rx) + '" ry="' + r1(ry) + '" style="' + style(o || {}) + '"/>');
    b.rect = (x, y, w, h, o) => b.raw('<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="' + ((o && o.r) || 0) + '" style="' + style(o || {}) + '"/>');
    b.poly = (pts, o) => b.raw('<polygon points="' + pts.map((p) => r1(p[0]) + ',' + r1(p[1])).join(' ') + '" style="' + style(o || {}) + '"/>');
    b.path = (d, o) => b.raw('<path d="' + d + '" style="' + style(Object.assign({ c: C.ink }, o || {})) + '"/>');
    /* capacitor; o: {c, pl (half plate length), gap, pol: the plate at (x1, y1) is +, the other is drawn curved, plusSide} */
    b.cap = (x1, y1, x2, y2, o) => {
      o = o || {};
      const c = o.c || C.ink;
      const pl = o.pl || 13;
      const { g, P, Q } = leads(x1, y1, x2, y2, o.gap || 9, o.wire);
      b.line(P[0] - g.nx * pl, P[1] - g.ny * pl, P[0] + g.nx * pl, P[1] + g.ny * pl, { c, w: 2.6 });
      if (o.pol) {
        const e1 = [Q[0] - g.nx * pl + g.ux * 4, Q[1] - g.ny * pl + g.uy * 4];
        const e2 = [Q[0] + g.nx * pl + g.ux * 4, Q[1] + g.ny * pl + g.uy * 4];
        b.path('M' + r1(e1[0]) + ',' + r1(e1[1]) + ' Q' + r1(Q[0] - g.ux * 4) + ',' + r1(Q[1] - g.uy * 4) + ' ' + r1(e2[0]) + ',' + r1(e2[1]), { c, w: 2.6 });
        const s = o.plusSide || 1;
        b.text(P[0] - g.ux * 9 + g.nx * (pl - 2) * s, P[1] - g.uy * 9 + g.ny * (pl - 2) * s + 5, '+', { sz: 14, b: 1, c: C.pos });
      } else b.line(Q[0] - g.nx * pl, Q[1] - g.ny * pl, Q[0] + g.nx * pl, Q[1] + g.ny * pl, { c, w: 2.6 });
    };
    /* inductor: n half-circle bumps; o: {c, n, r, flip, core: 'iron' | 'ferrite'} */
    b.coil = (x1, y1, x2, y2, o) => {
      o = o || {};
      const n = o.n || 4;
      const r = o.r || 7;
      const c = o.c || C.ink;
      const { g, P, Q } = leads(x1, y1, x2, y2, n * 2 * r, o.wire);
      let d = 'M' + r1(P[0]) + ',' + r1(P[1]);
      for (let k = 1; k <= n; k++) d += ' A' + r + ',' + r + ' 0 0 ' + (o.flip ? 0 : 1) + ' ' + r1(P[0] + g.ux * 2 * r * k) + ',' + r1(P[1] + g.uy * 2 * r * k);
      b.path(d, { c, w: 2.2 });
      if (o.core) {
        // the bumps of an unflipped coil rise on the side of (uy, -ux)
        const s = o.flip ? -1 : 1;
        [r + 5, r + 10].forEach((off) => b.line(P[0] + g.uy * off * s, P[1] - g.ux * off * s, Q[0] + g.uy * off * s, Q[1] - g.ux * off * s, { c, w: 2, dash: o.core === 'ferrite' ? '5 4' : null }));
      }
    };
    /* diode pointing from (x1, y1) to (x2, y2): the bar (cathode) is on the (x2, y2) side */
    b.diode = (x1, y1, x2, y2, o) => {
      o = o || {};
      const s = o.s || 9;
      const c = o.c || C.ink;
      const { g, P, Q } = leads(x1, y1, x2, y2, s * 1.8, o.wire || o.c);
      b.poly([[P[0] + g.nx * s, P[1] + g.ny * s], [P[0] - g.nx * s, P[1] - g.ny * s], Q], { fill: o.fill || C.bg, c, w: 2 });
      b.line(Q[0] + g.nx * s, Q[1] + g.ny * s, Q[0] - g.nx * s, Q[1] - g.ny * s, { c, w: 2.8 });
    };
    /* switch; o: {open, c}: the lever is hinged at the (x1, y1) end */
    b.sw = (x1, y1, x2, y2, o) => {
      o = o || {};
      const c = o.c || C.ink;
      const { g, P, Q } = leads(x1, y1, x2, y2, 30, o.wire);
      const a = o.open ? -0.52 : 0;
      const ex = g.ux * Math.cos(a) - g.uy * Math.sin(a);
      const ey = g.ux * Math.sin(a) + g.uy * Math.cos(a);
      b.line(P[0], P[1], P[0] + ex * 30, P[1] + ey * 30, { c, w: 2.4 });
      b.circle(P[0], P[1], 3.4, { fill: C.bg, c, w: 1.8 });
      b.circle(Q[0], Q[1], 3.4, { fill: C.bg, c, w: 1.8 });
    };
    b.dim = (x1, y1, x2, y2, o) => b.arrow(x1, y1, x2, y2, Object.assign({ c: C.analog, both: true, w: 1.6, head: 7 }, o || {}));
    b.guide = (x1, y1, x2, y2, o) => b.line(x1, y1, x2, y2, Object.assign({ c: C.muted, w: 1.2, dash: '4 4' }, o || {}));
    return b;
  }
  A.start = start;

  /* ====================================================================== the sine wave */

  /* Worked example: a 40 V peak wave read at 30°, 135° and 250°. */
  A.angleExample = function (solved) {
    const b = start(640, 266, solved
      ? 'One cycle of a sine wave with a 40 volt peak; at 30 degrees it is at 20 volts, at 135 degrees at 28.3 volts and at 250 degrees at minus 37.6 volts'
      : 'One cycle of a sine wave with a 40 volt peak, plotted against angle, with the angles 30, 135 and 250 degrees marked');
    const C = b.C;
    const P = b.plot({ x: 86, y: 30, w: 500, h: 188, x0: 0, x1: 360, y0: -50, y1: 50 });
    P.xticks([0, 90, 180, 270, 360], (v) => v + '°');
    P.yticks([-40, -20, 0, 20, 40], (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' V');
    P.axes({ zero: true });
    P.curve((th) => 40 * sinD(th), 0, 360);
    [[30, '20 V', 12, 15, 'l'], [135, '28.3 V', 11, -5, 'l'], [250, '−37.6 V', -11, 6, 'r']].forEach((m) => {
      const th = m[0];
      const v = 40 * sinD(th);
      const x = P.X(th);
      const y = P.Y(v);
      b.line(x, P.Y(0), x, y, { c: C.analog, w: 1.6, dash: '4 4' });
      b.text(x, v > 0 ? P.Y(0) + 17 : P.Y(0) - 8, th + '°', { sz: 13, b: 1, c: C.analog });
      if (solved) b.dot(x, y, { c: C.analog, r: 4.5 });
      else b.circle(x, y, 4.5, { fill: C.bg, c: C.analog, w: 2 });
      b.text(x + m[2], y + m[3], solved ? m[1] : 'v = ?', { sz: 13, b: 1, c: solved ? C.analog : C.muted, a: m[4] });
    });
    b.text(P.X(90), P.Y(40) - 8, 'V_p = 40 V', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* The four measures of a sine wave's size, in terms of the peak value. */
  A.sizes = function () {
    const b = start(700, 304, 'One cycle of a sine wave with four measures of its size marked: the peak value V p from zero to the top, the peak-to-peak value 2 V p from bottom to top, the rms value at 0.707 of the peak, and the half-cycle average at 0.637 of the peak, drawn as a rectangle with the same area as the half cycle');
    const C = b.C;
    const P = b.plot({ x: 92, y: 26, w: 440, h: 230, x0: 0, x1: 360, y0: -1.22, y1: 1.22 });
    b.rect(P.X(0), P.Y(0.637), P.X(180) - P.X(0), P.Y(0) - P.Y(0.637), { fill: C.field, op: 0.13 });
    P.xticks([0, 90, 180, 270, 360], (v) => v + '°');
    P.yticks([-1, 0, 1], (v) => (v > 0 ? '+V_p' : v < 0 ? '−V_p' : '0'));
    P.axes({ zero: true });
    b.line(P.X(0), P.Y(0.707), P.X(360), P.Y(0.707), { c: C.good, w: 1.8, dash: '6 4' });
    b.line(P.X(0), P.Y(0.637), P.X(360), P.Y(0.637), { c: C.field, w: 1.8, dash: '2 4' });
    P.curve((th) => sinD(th), 0, 360, { w: 2.6 });
    b.text(P.X(196), P.Y(0.707) - 8, 'V_{rms} = 0.707 V_p', { a: 'l', sz: 13.5, b: 1, c: C.good });
    b.text(P.X(196), P.Y(0.637) + 19, 'half-cycle average = 0.637 V_p', { a: 'l', sz: 13, b: 1, c: C.field });
    b.dim(P.X(90), P.Y(0), P.X(90), P.Y(1));
    b.text(P.X(90) + 9, P.Y(0.3), 'V_p', { a: 'l', sz: 14, b: 1, c: C.analog });
    const xr = 560;
    b.guide(P.X(90), P.Y(1), xr + 8, P.Y(1));
    b.guide(P.X(270), P.Y(-1), xr + 8, P.Y(-1));
    b.dim(xr, P.Y(1), xr, P.Y(-1));
    b.text(xr + 12, P.Y(0) - 3, 'V_{pp} = 2 V_p', { a: 'l', sz: 14, b: 1, c: C.analog });
    b.text(xr + 12, P.Y(0) + 15, 'bottom to top', { a: 'l', sz: 12, c: C.muted });
    return b.svg();
  };

  /* Why 0.707: the square of the wave averages half the peak squared; the same heating from a sine and from DC. */
  A.rmsHeating = function () {
    const b = start(748, 300, 'Left: a sine wave and its square over one cycle; the square is never negative and its mean is half the peak squared, whose root is 0.707 of the peak. Right: a sine wave of 170 volts peak and a steady 120 volts each produce 100 watts of heat in the same 144 ohm resistor');
    const C = b.C;
    b.panel(8, 8, 446, 284, 'Square the wave, take the mean, then the root');
    const P = b.plot({ x: 70, y: 46, w: 240, h: 196, x0: 0, x1: 360, y0: -1.15, y1: 1.15 });
    P.xticks([0, 180, 360], (v) => v + '°');
    P.yticks([-1, 0, 1], (v) => (v > 0 ? '+V_p' : v < 0 ? '−V_p' : '0'));
    P.axes({ zero: true });
    b.line(P.X(0), P.Y(0.5), P.X(360) + 8, P.Y(0.5), { c: C.analog, w: 1.6, dash: '5 4' });
    b.line(P.X(0), P.Y(0.707), P.X(360) + 8, P.Y(0.707), { c: C.good, w: 1.6, dash: '5 4' });
    P.curve((th) => sinD(th), 0, 360, { w: 2.4 });
    P.curve((th) => sinD(th) * sinD(th), 0, 360, { c: C.analog, w: 2.4 });
    b.text(P.X(360) + 13, P.Y(0.707) - 3, 'root: 0.707 V_p', { a: 'l', sz: 12.5, b: 1, c: C.good });
    b.text(P.X(360) + 13, P.Y(0.5) + 12, 'mean of v²: ½ V_p²', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.line(P.X(360) + 13, P.Y(-0.45), P.X(360) + 33, P.Y(-0.45), { c: C.accent, w: 2.4 });
    b.text(P.X(360) + 39, P.Y(-0.45) + 4, 'the wave v', { a: 'l', sz: 12.5 });
    b.line(P.X(360) + 13, P.Y(-0.7), P.X(360) + 33, P.Y(-0.7), { c: C.analog, w: 2.4 });
    b.text(P.X(360) + 39, P.Y(-0.7) + 4, 'its square v²,', { a: 'l', sz: 12.5 });
    b.text(P.X(360) + 39, P.Y(-0.7) + 20, 'never negative', { a: 'l', sz: 12.5 });

    b.panel(464, 8, 276, 284, 'The same heat in the same resistor');
    const loop = (y, dc) => {
      const xl = 500;
      const xr = 606;
      b.wire([[xl, y + 30], [xl, y], [xr, y]]);
      b.wire([[xl, y + 30], [xl, y + 64], [xr, y + 64]]);
      b.res(xr, y, xr, y + 64, { len: 44, c: C.analog });
      if (dc) {
        b.rect(xl - 18, y + 20, 36, 24, { fill: C.bg });
        b.bat(xl, y + 14, xl, y + 50, { plusSide: 1 });
      } else b.acsrc(xl, y + 32);
      b.text(553, y + 29, dc ? 'steady' : 'sine wave,', { sz: 12.5, c: C.muted });
      b.text(553, y + 46, dc ? '120 V' : '170 V peak', { sz: 13, b: 1 });
      b.text(xr + 16, y + 28, '144 Ω', { a: 'l', sz: 12.5, c: C.muted });
      b.text(xr + 16, y + 46, '100 W of heat', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    };
    loop(52, false);
    loop(174, true);
    b.text(602, 152, 'so 170 V peak is 120 V rms', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Period against frequency: 60 Hz and 120 Hz on the same 50 ms time axis. */
  A.periodFrequency = function () {
    const b = start(700, 322, 'Two sine waves on the same 50 millisecond time axis: at 60 hertz one cycle takes 16.7 milliseconds and three cycles fit; at 120 hertz one cycle takes 8.33 milliseconds and six cycles fit');
    const C = b.C;
    const row = (y, f, last) => {
      const T = 1000 / f;
      const P = b.plot({ x: 76, y, w: 560, h: 92, x0: 0, x1: 50, y0: -1.25, y1: 1.25 });
      P.xticks([0, 10, 20, 30, 40, 50], (v) => (last ? (v === 50 ? '50 ms' : String(v)) : ''), { zero: true });
      P.axes({ zero: true });
      P.curve((t) => Math.sin((2 * Math.PI * t) / T), 0, 50, { n: 400 });
      const ya = y - 7;
      b.guide(P.X(T / 4), ya - 6, P.X(T / 4), P.Y(1));
      b.guide(P.X(1.25 * T), ya - 6, P.X(1.25 * T), P.Y(1));
      b.dim(P.X(T / 4), ya, P.X(1.25 * T), ya);
      b.text(P.X(0.75 * T), ya - 8, 'T = ' + (f === 60 ? '16.7' : '8.33') + ' ms', { sz: 13, b: 1, c: C.analog });
      b.text(P.X(50), ya - 8, 'f = ' + f + ' Hz: ' + (f === 60 ? '3' : '6') + ' cycles in 50 ms', { a: 'r', sz: 13, b: 1, c: C.accent });
    };
    row(46, 60, false);
    row(194, 120, true);
    b.text(356, 318, 'time', { sz: 12, c: C.muted });
    return b.svg();
  };

  /* Worked example: 170 V peak, 60 Hz, read 2 ms after the upward zero crossing. */
  A.timeExample = function (solved) {
    const b = start(640, 272, solved
      ? 'One cycle of the 60 hertz line voltage against time; 2 milliseconds after the zero crossing the wave is 43.2 degrees into its cycle and at 116 volts'
      : 'One cycle of the 60 hertz line voltage, 170 volts peak, plotted against time in milliseconds, with the instant 2 milliseconds after the zero crossing marked');
    const C = b.C;
    const T = 1000 / 60;
    const P = b.plot({ x: 88, y: 32, w: 492, h: 190, x0: 0, x1: T, y0: -208, y1: 208 });
    P.xticks([0, 2, 4, 6, 8, 10, 12, 14, 16], (v) => (v % 4 ? '' : v === 16 ? '16 ms' : String(v)));
    P.yticks([-170, 0, 170], (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' V');
    P.axes({ zero: true });
    b.guide(P.X(T), P.Y(208), P.X(T), P.Y(-208));
    b.text(P.X(T) - 6, P.Y(208) + 14, 'T = 16.67 ms', { a: 'r', sz: 12.5, c: C.muted });
    P.curve((t) => 170 * Math.sin((2 * Math.PI * t) / T), 0, T);
    const v = 170 * Math.sin((2 * Math.PI * 2) / T);
    const x = P.X(2);
    const y = P.Y(v);
    b.line(x, P.Y(0), x, y, { c: C.analog, w: 1.6, dash: '4 4' });
    b.text(x, P.Y(0) + 17, 't = 2 ms', { sz: 13, b: 1, c: C.analog });
    if (solved) {
      b.dot(x, y, { c: C.analog, r: 4.5 });
      b.text(x + 12, y + 14, 'v = 116 V', { a: 'l', sz: 13, b: 1, c: C.analog });
      b.text(x + 12, y + 31, 'θ = 43.2°', { a: 'l', sz: 12.5, c: C.muted });
    } else {
      b.circle(x, y, 4.5, { fill: C.bg, c: C.analog, w: 2 });
      b.text(x + 12, y + 14, 'v = ?', { a: 'l', sz: 13, b: 1, c: C.muted });
    }
    return b.svg();
  };

  /* Worked example: a sine wave on an oscilloscope screen at 0.5 ms/div and 2 V/div. */
  A.scopeExample = function (solved) {
    const b = start(664, 366, solved
      ? 'The oscilloscope screen of the example with its measurements: one cycle spans 4 divisions, 2 milliseconds, so the frequency is 500 hertz; the peak is 3.2 divisions, 6.4 volts, 12.8 volts peak to peak and 4.53 volts rms'
      : 'An oscilloscope screen of 10 by 8 divisions showing a sine wave; one cycle spans 4 divisions and the peaks are 3.2 divisions above and below the center line; the settings are 0.5 milliseconds per division and 2 volts per division');
    const C = b.C;
    const d = 40;
    const sx = 26;
    const sy = 22;
    const cy = sy + 4 * d;
    b.rect(sx - 8, sy - 8, 10 * d + 16, 8 * d + 16, { fill: X.scopeBg, c: C.line, w: 1.5, r: 10 });
    for (let i = 0; i <= 10; i++) b.line(sx + i * d, sy, sx + i * d, sy + 8 * d, { c: i === 5 ? X.scopeText : X.scopeGrid, w: i === 5 ? 1.1 : 1, op: i === 5 ? 0.6 : 1 });
    for (let j = 0; j <= 8; j++) b.line(sx, sy + j * d, sx + 10 * d, sy + j * d, { c: j === 4 ? X.scopeText : X.scopeGrid, w: j === 4 ? 1.1 : 1, op: j === 4 ? 0.6 : 1 });
    for (let k = 1; k < 50; k++) if (k % 5) b.line(sx + k * 8, cy - 3, sx + k * 8, cy + 3, { c: X.scopeText, w: 1, op: 0.6 });
    for (let k = 1; k < 40; k++) if (k % 5) b.line(sx + 5 * d - 3, sy + k * 8, sx + 5 * d + 3, sy + k * 8, { c: X.scopeText, w: 1, op: 0.6 });
    const pts = [];
    for (let k = 0; k <= 400; k++) {
      const xd = (k / 400) * 10;
      pts.push([sx + xd * d, cy - 3.2 * d * Math.sin((2 * Math.PI * xd) / 4)]);
    }
    b.wire(pts, { c: X.trace1, w: 2.4 });
    const tx = sx + 10 * d + 30;
    b.text(tx, 40, 'Settings', { a: 'l', sz: 13.5, b: 1 });
    b.text(tx, 62, 'time base: 0.5 ms/div', { a: 'l', sz: 13 });
    b.text(tx, 82, 'vertical: 2 V/div', { a: 'l', sz: 13 });
    if (solved) {
      // one period between the troughs at 3 and 7 divisions; the peak height beside the first trough
      const ya = cy + 3.62 * d;
      b.arrow(sx + 3 * d, ya, sx + 7 * d, ya, { c: X.trace2, both: true, w: 1.6, head: 7 });
      b.text(sx + 5 * d, ya - 9, '4 div', { sz: 13, b: 1, c: X.trace2 });
      const xa = sx + 3 * d;
      b.line(sx + 1 * d, cy - 3.2 * d, sx + 5 * d, cy - 3.2 * d, { c: X.trace2, w: 1.2, dash: '4 4' });
      b.arrow(xa, cy, xa, cy - 3.2 * d, { c: X.trace2, both: true, w: 1.6, head: 7 });
      b.text(xa, cy - 3.2 * d - 9, '3.2 div', { sz: 13, b: 1, c: X.trace2 });
      b.text(tx, 124, 'Readings', { a: 'l', sz: 13.5, b: 1 });
      ['T = 4 × 0.5 ms = 2 ms', 'f = 1/T = 500 Hz', 'V_p = 3.2 × 2 V = 6.4 V', 'V_{pp} = 2 V_p = 12.8 V', 'V_{rms} = 0.707 V_p = 4.53 V'].forEach((s, i) =>
        b.text(tx, 146 + i * 22, s, { a: 'l', sz: 13, c: i < 2 ? C.ink : C.ink }));
    } else {
      b.text(tx, 124, 'one cycle: 4 divisions wide', { a: 'l', sz: 12.5, c: C.muted });
      b.text(tx, 142, 'peaks: 3.2 divisions above', { a: 'l', sz: 12.5, c: C.muted });
      b.text(tx, 158, 'and below the center line', { a: 'l', sz: 12.5, c: C.muted });
    }
    return b.svg();
  };

  /* Square, pulse, triangle and sawtooth waves. */
  A.waveShapes = function () {
    const b = start(720, 316, 'Four repeating waves that are not sines, each with one period marked: a square wave, a train of rectangular pulses that are high for a quarter of each period, a triangle wave and a sawtooth with a slow ramp and a fast return');
    const C = b.C;
    const shapes = [
      { t: 'Square wave', note: 'rms = V_p, not 0.707 V_p', fn: (u) => (u % 1 < 0.5 ? 1 : -1), pts: (k) => [[k, 1], [k + 0.5, 1], [k + 0.5, -1], [k + 1, -1], [k + 1, 1]] },
      { t: 'Rectangular pulses', note: 'high for only part of each period', uni: true, pts: (k) => [[k, 1], [k + 0.25, 1], [k + 0.25, -1], [k + 1, -1], [k + 1, 1]] },
      { t: 'Triangle wave', note: 'rms = 0.577 V_p', pts: (k) => [[k, -1], [k + 0.5, 1], [k + 1, -1]] },
      { t: 'Sawtooth', note: 'a slow ramp and a fast return', pts: (k) => [[k, -1], [k + 0.96, 1], [k + 1, -1]] },
    ];
    shapes.forEach((s, i) => {
      const x0 = 8 + (i % 2) * 356;
      const y0 = 8 + Math.floor(i / 2) * 152;
      b.panel(x0, y0, 348, 144, s.t);
      const xa = x0 + 64;
      const wPer = 104;
      const yc = y0 + 86;
      const amp = 26;
      const Xp = (u) => xa + u * wPer;
      const Yp = (v) => yc - v * amp;
      b.line(xa - 6, s.uni ? Yp(-1) : yc, xa + 2.5 * wPer + 6, s.uni ? Yp(-1) : yc, { c: C.muted, w: 1.2, dash: s.uni ? null : '4 4' });
      b.text(xa - 12, Yp(1) + 4, s.uni ? 'V_p' : '+V_p', { a: 'r', sz: 12, c: C.muted });
      b.text(xa - 12, Yp(-1) + 4, s.uni ? '0' : '−V_p', { a: 'r', sz: 12, c: C.muted });
      let pts = [];
      for (let k = 0; k < 3; k++) pts = pts.concat(s.pts(k));
      pts = pts.filter((p) => p[0] <= 2.5001);
      if (pts[pts.length - 1][0] < 2.5) {
        // close the last half period with the point interpolated at 2.5
        const nxt = s.pts(2).find((p) => p[0] > 2.5);
        const lst = pts[pts.length - 1];
        const f = (2.5 - lst[0]) / (nxt[0] - lst[0]);
        pts.push([2.5, lst[1] + (nxt[1] - lst[1]) * f]);
      }
      b.wire(pts.map((p) => [Xp(p[0]), Yp(p[1])]), { c: C.accent, w: 2.4 });
      const ya = Yp(1) - 11;
      const u0 = i === 2 ? 0.5 : 0;
      b.dim(Xp(u0), ya, Xp(u0 + 1), ya, { w: 1.4, head: 6 });
      b.text(Xp(u0 + 0.5), ya - 6, 'T', { sz: 12.5, b: 1, c: C.analog });
      b.text(x0 + 334, y0 + 23, s.note, { a: 'r', sz: 12, c: C.muted });
    });
    return b.svg();
  };

  /* The US line voltage with its numbers. */
  A.lineVoltage = function () {
    const b = start(700, 318, 'Two cycles of the US line voltage against time: a sine wave that peaks at plus and minus 170 volts, 340 volts peak to peak, with the rms value of 120 volts marked and a period of 16.7 milliseconds');
    const C = b.C;
    const T = 1000 / 60;
    const P = b.plot({ x: 96, y: 50, w: 470, h: 222, x0: 0, x1: 2 * T, y0: -205, y1: 205 });
    P.xticks([0, T / 2, T, 1.5 * T, 2 * T], (v) => ['0', '8.3', '16.7', '25', '33.3 ms'][Math.round(v / (T / 2))]);
    P.yticks([-170, 0, 170], (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' V');
    P.axes({ zero: true });
    b.line(P.X(0), P.Y(120), P.X(2 * T), P.Y(120), { c: C.good, w: 1.8, dash: '6 4' });
    b.line(P.X(0) - 5, P.Y(120), P.X(0), P.Y(120), { c: C.good, w: 1.6 });
    b.text(P.X(0) - 9, P.Y(120) + 4, '120 V', { a: 'r', sz: 12, b: 1, c: C.good });
    P.curve((t) => 170 * Math.sin((2 * Math.PI * t) / T), 0, 2 * T, { n: 320, w: 2.6 });
    b.text(P.X(0.75 * T), P.Y(120) - 8, '120 V rms', { sz: 13.5, b: 1, c: C.good });
    b.text(P.X(0.75 * T), P.Y(120) + 18, 'the value on the label', { sz: 12, c: C.muted });
    const ya = P.Y(170) - 13;
    b.guide(P.X(T / 4), ya - 6, P.X(T / 4), P.Y(170));
    b.guide(P.X(1.25 * T), ya - 6, P.X(1.25 * T), P.Y(170));
    b.dim(P.X(T / 4), ya, P.X(1.25 * T), ya);
    b.text(P.X(0.75 * T), ya - 8, 'T = 1/60 s = 16.7 ms', { sz: 13, b: 1, c: C.analog });
    const xr = 590;
    b.guide(P.X(1.25 * T), P.Y(170), xr + 8, P.Y(170));
    b.guide(P.X(1.75 * T), P.Y(-170), xr + 8, P.Y(-170));
    b.dim(xr, P.Y(170), xr, P.Y(-170));
    b.text(xr + 12, P.Y(0) - 3, '340 V', { a: 'l', sz: 14, b: 1, c: C.analog });
    b.text(xr + 12, P.Y(0) + 15, 'peak to peak', { a: 'l', sz: 12, c: C.muted });
    return b.svg();
  };

  /* ====================================================================== capacitors */

  /* Q = CV: charge against voltage for two capacitors. */
  A.chargeLine = function () {
    const b = start(620, 304, 'Charge stored against voltage for a 10 microfarad and a 22 microfarad capacitor: two straight lines through zero; at 5 volts they hold 50 and 110 microcoulombs, at 10 volts 100 and 220 microcoulombs');
    const C = b.C;
    const P = b.plot({ x: 96, y: 36, w: 380, h: 216, x0: 0, x1: 11, y0: 0, y1: 250 });
    P.xticks([0, 2, 4, 6, 8, 10], (v) => (v === 10 ? '10 V' : String(v)));
    P.yticks([0, 50, 100, 150, 200, 250], (v) => (v === 250 ? '250 µC' : String(v)));
    P.axes();
    [5, 10].forEach((v) => b.guide(P.X(v), P.Y(0), P.X(v), P.Y(22 * v)));
    P.path([[0, 0], [11, 242]], { c: C.accent, w: 2.6 });
    P.path([[0, 0], [11, 110]], { c: C.analog, w: 2.6 });
    [[5, 22, C.accent], [10, 22, C.accent], [5, 10, C.analog], [10, 10, C.analog]].forEach((m) => {
      b.dot(P.X(m[0]), P.Y(m[0] * m[1]), { c: m[2], r: 4.5 });
      b.text(P.X(m[0]) - 9, P.Y(m[0] * m[1]) - 8, m[0] * m[1] + ' µC', { a: 'r', sz: 13, b: 1, c: m[2] });
    });
    b.text(P.X(11) + 10, P.Y(242) + 5, 'C = 22 µF', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(P.X(11) + 10, P.Y(110) + 5, 'C = 10 µF', { a: 'l', sz: 13.5, b: 1, c: C.analog });
    b.text(96, 22, 'charge on each plate, Q', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(5.5), 296, 'voltage across the capacitor, V', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: two 10 cm sheets with a 0.1 mm plastic film between them. */
  A.homeMade = function () {
    const b = start(700, 248, 'The home-made capacitor of the example: two metal sheets, each 10 centimeters by 10 centimeters, face to face with a plastic film between them; seen edge-on and magnified, the film is 0.1 millimeters thick and has a dielectric constant of 3; 50 volts is applied');
    const C = b.C;
    const sq = (x, y, fill, op) => b.rect(x, y, 128, 128, { fill, op, c: C.ink, w: 1.8, r: 2 });
    b.wire([[84, 76], [36, 76]]);
    sq(84, 34, X.metal, 1);
    sq(96, 46, X.oxide, 1);
    b.wire([[108, 170], [36, 170]]);
    sq(108, 58, X.metal, 1);
    b.term(36, 76);
    b.term(36, 170);
    b.text(36, 128, '50 V', { sz: 13, b: 1 });
    b.text(172, 126, 'metal sheet', { sz: 12.5 });
    b.dim(108, 204, 236, 204);
    b.text(172, 224, '10 cm', { sz: 13, b: 1, c: C.analog });
    b.dim(252, 58, 252, 186);
    b.text(261, 127, '10 cm', { a: 'l', sz: 13, b: 1, c: C.analog });
    // the edge, magnified
    const x0 = 372;
    b.guide(236, 186, x0, 174, { w: 1 });
    b.guide(236, 186, x0, 78, { w: 1 });
    b.text(x0 + 70, 56, 'the edge, magnified', { sz: 12.5, c: C.muted });
    b.rect(x0, 78, 140, 26, { fill: X.metal, c: C.ink, w: 1.8 });
    b.rect(x0, 104, 140, 44, { fill: X.oxide, c: C.ink, w: 1.8 });
    b.rect(x0, 148, 140, 26, { fill: X.metal, c: C.ink, w: 1.8 });
    b.dim(x0 + 154, 104, x0 + 154, 148, { c: C.accent });
    b.text(x0 + 168, 95, 'metal sheet', { a: 'l', sz: 12.5 });
    b.text(x0 + 168, 122, 'plastic film, ε_r = 3', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(x0 + 168, 140, 'd = 0.1 mm thick', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(x0 + 168, 166, 'metal sheet', { a: 'l', sz: 12.5 });
    return b.svg();
  };

  /* How real capacitors get their capacitance: rolled film, stacked ceramic, the electrolytic's oxide. */
  A.construction = function () {
    const b = start(748, 300, 'Three ways of building a capacitor. Film: two long foil strips separated by plastic film, rolled into a tube. Multilayer ceramic: many thin electrodes stacked in ceramic and joined alternately to the two end caps. Aluminum electrolytic: an etched aluminum foil carrying a very thin oxide film as the dielectric, with a liquid electrolyte as the negative plate and a second foil making contact with it');
    const C = b.C;
    // 1. rolled film
    b.panel(8, 8, 226, 284, 'Film: two foils, rolled up');
    const cx = 121;
    const cy = 126;
    b.circle(cx, cy, 79, { fill: X.oxide, op: 0.6 });
    const spiral = (r0, turns) => {
      const pts = [];
      const n = Math.round(turns * 72);
      for (let k = 0; k <= n; k++) {
        const th = (k / 72) * 2 * Math.PI;
        const r = r0 + (14 * th) / (2 * Math.PI);
        pts.push([cx + r * Math.cos(th), cy + r * Math.sin(th)]);
      }
      return pts;
    };
    const sa = spiral(12, 4.5);
    const sb = spiral(19, 4);
    b.wire(sa.concat([[cx - 75, cy + 96]]), { c: C.pos, w: 3 });
    b.wire(sb.concat([[cx + 75, cy + 96]]), { c: C.neg, w: 3 });
    b.text(cx - 62, cy + 100, 'foil A', { a: 'l', sz: 12, b: 1, c: C.pos });
    b.text(cx + 62, cy + 100, 'foil B', { a: 'r', sz: 12, b: 1, c: C.neg });
    b.text(cx, 256, 'long strips of foil with plastic', { sz: 12, c: C.muted });
    b.text(cx, 272, 'film between: a large plate area', { sz: 12, c: C.muted });
    // 2. multilayer ceramic
    b.panel(242, 8, 226, 284, 'Ceramic: thin layers, stacked');
    const mx = 262;
    b.rect(mx, 62, 186, 132, { fill: X.oxide, op: 0.6, c: C.ink, w: 1.8, r: 3 });
    for (let k = 0; k < 9; k++) {
      const y = 76 + k * 13;
      if (k % 2) b.line(mx + 40, y, mx + 168, y, { c: C.neg, w: 3 });
      else b.line(mx + 18, y, mx + 146, y, { c: C.pos, w: 3 });
    }
    b.rect(mx, 62, 18, 132, { fill: X.metal, c: C.ink, w: 1.8, r: 3 });
    b.rect(mx + 168, 62, 18, 132, { fill: X.metal, c: C.ink, w: 1.8, r: 3 });
    b.text(mx + 9, 214, 'end cap', { a: 'l', sz: 12, c: C.muted });
    b.text(mx + 177, 214, 'end cap', { a: 'r', sz: 12, c: C.muted });
    b.text(355, 256, 'layers joined alternately to the', { sz: 12, c: C.muted });
    b.text(355, 272, 'two ends: their areas add up', { sz: 12, c: C.muted });
    // 3. aluminum electrolytic
    b.panel(476, 8, 264, 284, 'Electrolytic: an oxide film');
    const ex = 492;
    const ew = 84;
    const zig = [];
    for (let k = 0; k <= 12; k++) zig.push([ex + (ew * k) / 12, k % 2 ? 106 : 92]);
    b.rect(ex, 106, ew, 62, { fill: 'var(--c-ntype)', c: 'none' });
    b.poly([[ex, 60]].concat([[ex + ew, 60]], zig.slice().reverse()), { fill: C.pos, op: 0.45, c: 'none' });
    b.poly(zig.concat([[ex + ew, 106], [ex, 106]]), { fill: 'var(--c-ntype)', c: 'none' });
    b.wire(zig, { c: X.glow, w: 3.4 });
    b.rect(ex, 168, ew, 28, { fill: C.neg, op: 0.45, c: 'none' });
    b.rect(ex, 60, ew, 136, { c: C.ink, w: 1.8 });
    const lx = ex + ew + 12;
    b.text(lx, 74, 'etched aluminum', { a: 'l', sz: 12.5, b: 1, c: C.pos });
    b.text(lx, 90, 'foil: the + plate', { a: 'l', sz: 12.5, b: 1, c: C.pos });
    b.text(lx, 110, 'oxide film:', { a: 'l', sz: 12.5, b: 1, c: C.warn });
    b.text(lx, 126, 'the dielectric', { a: 'l', sz: 12.5, b: 1, c: C.warn });
    b.text(lx, 146, 'liquid electrolyte:', { a: 'l', sz: 12.5, b: 1 });
    b.text(lx, 162, 'the real − plate', { a: 'l', sz: 12.5, b: 1 });
    b.text(lx, 182, 'second foil: contact', { a: 'l', sz: 12.5, b: 1, c: C.neg });
    b.text(lx, 198, 'to the electrolyte', { a: 'l', sz: 12.5, b: 1, c: C.neg });
    b.text(608, 240, 'a dielectric far thinner than any film,', { sz: 12, c: C.muted });
    b.text(608, 256, 'on a rough, etched surface: a lot of', { sz: 12, c: C.muted });
    b.text(608, 272, 'capacitance, but for one polarity only', { sz: 12, c: C.muted });
    return b.svg();
  };

  /* Packages with their markings, and the schematic symbols. */
  A.typesAndSymbols = function () {
    const b = start(748, 336, 'Capacitor packages and symbols. A ceramic disc marked 104, which is 100 nanofarads; an unmarked ceramic chip; a plastic film capacitor marked 100n J 100V; an aluminum electrolytic marked 470 microfarads 25 volts, whose stripe and shorter lead are the negative side; a tantalum bead whose mark is on the positive lead. Symbols: non-polarized, polarized with a plus sign, and variable');
    const C = b.C;
    const name = (x, s1, s2) => {
      b.text(x, 180, s1, { sz: 13, b: 1 });
      b.text(x, 197, s2, { sz: 12, c: C.muted });
    };
    const lead = (x, y1, y2) => b.line(x, y1, x, y2, { c: C.wire, w: 2.2 });
    // ceramic disc
    lead(70, 100, 154);
    lead(92, 100, 154);
    b.circle(81, 80, 28, { fill: X.copper, op: 0.55, c: C.ink, w: 1.8 });
    b.text(81, 85, '104', { sz: 14, b: 1, mono: 1 });
    name(81, 'ceramic disc', '“104” is 100 nF');
    // ceramic chip
    b.rect(196, 68, 64, 28, { fill: X.oxide, op: 0.7, c: C.ink, w: 1.8, r: 2 });
    b.rect(196, 68, 14, 28, { fill: X.metal, c: C.ink, w: 1.8, r: 2 });
    b.rect(246, 68, 14, 28, { fill: X.metal, c: C.ink, w: 1.8, r: 2 });
    name(228, 'ceramic chip', 'no marking at all');
    // film
    lead(352, 100, 154);
    lead(396, 100, 154);
    b.rect(336, 50, 76, 54, { fill: C.panel, c: C.ink, w: 1.8, r: 5 });
    b.text(374, 73, '100n J', { sz: 13, b: 1, mono: 1 });
    b.text(374, 92, '100V', { sz: 13, b: 1, mono: 1 });
    name(374, 'plastic film', '100 nF, ±5 %, 100 V');
    // aluminum electrolytic
    lead(504, 112, 162);
    lead(536, 112, 148);
    b.rect(488, 30, 64, 86, { fill: C.panel, c: C.ink, w: 1.8, r: 6 });
    b.rect(536, 31, 15, 84, { fill: C.muted, c: 'none', r: 5 });
    [48, 72, 96].forEach((y) => b.line(539.5, y, 547.5, y, { c: C.bg, w: 2.4 }));
    b.text(512, 68, '470µF', { sz: 12.5, b: 1, mono: 1 });
    b.text(512, 86, '25V', { sz: 12.5, b: 1, mono: 1 });
    b.text(498, 160, '+', { a: 'r', sz: 14, b: 1, c: C.pos });
    b.text(543, 146, '−', { a: 'l', sz: 14, b: 1, c: C.neg });
    name(520, 'aluminum electrolytic', 'stripe and short lead: −');
    // tantalum bead
    lead(655, 96, 162);
    lead(677, 96, 148);
    b.path('M640,84 Q640,48 666,48 Q692,48 692,84 Q692,104 666,104 Q640,104 640,84 Z', { fill: X.glow, op: 0.6, c: C.ink, w: 1.8 });
    b.text(652, 84, '+', { sz: 15, b: 1, c: C.pos });
    b.text(673, 74, '10', { sz: 12.5, b: 1, mono: 1 });
    b.text(673, 90, '16V', { sz: 12.5, b: 1, mono: 1 });
    name(666, 'tantalum bead', 'the mark is on the + lead');
    // symbols
    b.line(24, 216, 724, 216, { c: C.line, w: 1.2 });
    const sym = (x, s1, s2, kind) => {
      const y = 254;
      b.cap(x - 52, y, x + 52, y, { pol: kind === 'pol', pl: 15, plusSide: -1 });
      b.term(x - 52, y);
      b.term(x + 52, y);
      if (kind === 'var') b.arrow(x - 22, y + 20, x + 23, y - 21, { c: C.accent, w: 2, head: 8 });
      b.text(x, 298, s1, { sz: 13, b: 1 });
      b.text(x, 315, s2, { sz: 12, c: C.muted });
    };
    sym(140, 'non-polarized', 'ceramic, film, mica');
    sym(374, 'polarized: the + is marked', 'electrolytic, tantalum', 'pol');
    sym(608, 'variable', 'tuning capacitor, trimmer', 'var');
    return b.svg();
  };

  /* Capacitors in parallel and in series: 20 µF and 30 µF. */
  A.seriesParallel = function () {
    const b = start(748, 300, 'Left: a 20 microfarad and a 30 microfarad capacitor in parallel share the same voltage and act as one 50 microfarad capacitor with larger plates. Right: the same two in series carry the same charge and act as one 12 microfarad capacitor with a wider gap');
    const C = b.C;
    const lab = (x, y, s1, s2) => {
      b.text(x, y - 3, s1, { a: 'l', sz: 14, b: 1 });
      b.text(x, y + 14, s2, { a: 'l', sz: 12.5, c: C.muted });
    };
    // parallel
    b.panel(8, 8, 362, 284, 'Parallel: the plate areas add');
    b.wire([[40, 72], [176, 72], [176, 132]]);
    b.wire([[40, 208], [176, 208], [176, 148]]);
    b.cap(104, 72, 104, 208);
    b.cap(176, 72, 176, 208);
    b.dot(104, 72);
    b.dot(104, 208);
    b.term(40, 72);
    b.term(40, 208);
    lab(122, 140, 'C_1', '20 µF');
    lab(194, 140, 'C_2', '30 µF');
    b.arrow(242, 140, 268, 140, { c: C.muted, head: 8 });
    b.cap(298, 72, 298, 208, { pl: 26, c: C.accent });
    b.term(298, 72);
    b.term(298, 208);
    b.text(298, 232, '50 µF', { sz: 14, b: 1, c: C.accent });
    b.text(189, 258, 'the same voltage across both', { sz: 12.5, c: C.muted });
    b.text(189, 278, 'C_T = 20 + 30 = 50 µF', { sz: 13.5, b: 1 });
    // series
    b.panel(378, 8, 362, 284, 'Series: the gaps add');
    b.cap(450, 56, 450, 138);
    b.cap(450, 138, 450, 220);
    b.term(450, 56);
    b.term(450, 220);
    lab(470, 97, 'C_1', '20 µF');
    lab(470, 179, 'C_2', '30 µF');
    b.arrow(560, 138, 586, 138, { c: C.muted, head: 8 });
    b.cap(636, 56, 636, 220, { gap: 26, c: C.accent });
    b.term(636, 56);
    b.term(636, 220);
    b.text(656, 143, '12 µF', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(559, 258, 'the same charge on both', { sz: 12.5, c: C.muted });
    b.text(559, 278, 'C_T = (20 × 30) / (20 + 30) = 12 µF', { sz: 13.5, b: 1 });
    return b.svg();
  };

  /* Worked example: 10 µF and 40 µF in series across 100 V. */
  A.seriesExample = function (solved) {
    const b = start(560, 246, solved
      ? 'The series circuit solved: the total is 8 microfarads and each capacitor holds 800 microcoulombs; the 10 microfarad capacitor has 80 volts across it and the 40 microfarad capacitor 20 volts'
      : 'A 100 volt source across a 10 microfarad capacitor and a 40 microfarad capacitor connected in series');
    const C = b.C;
    b.wire([[110, 110], [110, 46], [330, 46]]);
    b.wire([[110, 150], [110, 206], [330, 206]]);
    b.bat(110, 106, 110, 154, { plusSide: 1 });
    b.cap(330, 46, 330, 126);
    b.cap(330, 126, 330, 206);
    b.text(84, 127, 'V_S', { a: 'r', sz: 14, b: 1 });
    b.text(84, 144, '100 V', { a: 'r', sz: 12.5, c: C.muted });
    b.text(352, solved ? 80 : 90, 'C_1 = 10 µF', { a: 'l', sz: 13.5, b: 1 });
    b.text(352, solved ? 160 : 170, 'C_2 = 40 µF', { a: 'l', sz: 13.5, b: 1 });
    if (solved) {
      b.text(352, 99, 'V_1 = 80 V', { a: 'l', sz: 13.5, b: 1, c: C.analog });
      b.text(352, 179, 'V_2 = 20 V', { a: 'l', sz: 13.5, b: 1, c: C.analog });
      b.text(220, 112, 'C_T = 8 µF', { sz: 13.5, b: 1, c: C.accent });
      b.text(220, 134, 'Q = 800 µC', { sz: 13.5, b: 1, c: C.accent });
      b.text(220, 151, 'on each capacitor', { sz: 12, c: C.muted });
    }
    return b.svg();
  };

  /* Energy as the area under the voltage-charge line: 100 µF charged to 10 V and to 20 V. */
  A.energyTriangle = function () {
    const b = start(712, 312, 'Voltage against the charge moved for a 100 microfarad capacitor: a straight line. The energy stored is the triangular area under it: 5 millijoules at 10 volts and 1 millicoulomb, 20 millijoules at 20 volts and 2 millicoulombs');
    const C = b.C;
    const P = b.plot({ x: 84, y: 38, w: 380, h: 214, x0: 0, x1: 2.3, y0: 0, y1: 23 });
    b.poly([[P.X(0), P.Y(0)], [P.X(2), P.Y(0)], [P.X(2), P.Y(20)]], { fill: C.accent, op: 0.12 });
    b.poly([[P.X(0), P.Y(0)], [P.X(1), P.Y(0)], [P.X(1), P.Y(10)]], { fill: C.accent, op: 0.26 });
    P.xticks([0, 0.5, 1, 1.5, 2], (v) => (v === 2 ? '2 mC' : String(v)));
    P.yticks([0, 5, 10, 15, 20], (v) => (v === 20 ? '20 V' : String(v)));
    P.axes();
    b.guide(P.X(0), P.Y(10), P.X(1), P.Y(10));
    b.guide(P.X(0), P.Y(20), P.X(2), P.Y(20));
    b.line(P.X(1), P.Y(0), P.X(1), P.Y(10), { c: C.accent, w: 1.4 });
    b.line(P.X(2), P.Y(0), P.X(2), P.Y(20), { c: C.accent, w: 1.4 });
    P.path([[0, 0], [2.3, 23]], { c: C.accent, w: 2.6 });
    b.dot(P.X(1), P.Y(10), { c: C.accent, r: 4.5 });
    b.dot(P.X(2), P.Y(20), { c: C.accent, r: 4.5 });
    b.text(P.X(0.7), P.Y(2.4), '5 mJ', { sz: 14, b: 1, c: C.accent });
    b.text(P.X(1.62), P.Y(5.2), '20 mJ in all', { sz: 14, b: 1, c: C.accent });
    b.text(84, 24, 'voltage across the capacitor, v', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(1.15), 304, 'charge moved onto the plates, q', { sz: 12.5, c: C.muted });
    const tx = 486;
    b.text(tx, 62, 'C = 100 µF', { a: 'l', sz: 14, b: 1 });
    b.text(tx, 90, 'Each bit of charge is lifted', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 107, 'through the voltage already there.', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 136, 'energy = area under the line', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(tx, 164, 'to 10 V:  ½ × 1 mC × 10 V = 5 mJ', { a: 'l', sz: 12.5 });
    b.text(tx, 184, 'to 20 V:  ½ × 2 mC × 20 V = 20 mJ', { a: 'l', sz: 12.5 });
    b.text(tx, 212, 'twice the voltage,', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 229, 'four times the energy', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* What an ohmmeter shows on a good, a shorted, an open and a leaky capacitor (series-resistor meter model). */
  A.ohmmeterTest = function () {
    const b = start(748, 232, 'The reading of an ohmmeter against time on four capacitors. Good: the reading starts near zero and climbs until it is off the scale. Shorted: it stays near zero ohms. Open: it is off the scale from the start. Leaky: it climbs and then stops at a finite resistance');
    const C = b.C;
    // the meter is a source in series with Rm = 1; the reading is V/i - Rm, plotted as a fraction of the range
    const reading = (t, tau, leak) => {
      const i = leak ? 1 / (1 + leak) + (1 - 1 / (1 + leak)) * Math.exp(-t / tau) : Math.exp(-t / tau);
      return Math.min(1, 0.045 * (1 / i - 1));
    };
    const cases = [
      { t: 'Good', fn: (t) => reading(t, 0.2), n1: 'starts low, then climbs', n2: 'until it is off the scale' },
      { t: 'Shorted', fn: () => 0.012, n1: 'stays near 0 Ω', n2: 'however long you wait' },
      { t: 'Open', fn: () => 1, n1: 'off the scale at once,', n2: 'even on a large capacitor' },
      { t: 'Leaky', fn: (t) => reading(t, 0.15, 10), n1: 'climbs, then stops at', n2: 'a finite resistance' },
    ];
    cases.forEach((s, k) => {
      const x0 = 8 + k * 185;
      b.panel(x0, 8, 177, 216, s.t);
      const P = b.plot({ x: x0 + 40, y: 50, w: 120, h: 96, x0: 0, x1: 1, y0: 0, y1: 1.08 });
      b.guide(P.X(0), P.Y(1), P.X(1), P.Y(1));
      P.axes();
      b.text(x0 + 33, P.Y(1) + 4, 'OL', { a: 'r', sz: 12, c: C.muted });
      b.text(x0 + 33, P.Y(0) + 4, '0 Ω', { a: 'r', sz: 12, c: C.muted });
      P.curve(s.fn, 0, 1, { w: 2.6, n: 120 });
      b.text(P.X(0.5), 164, 'time', { sz: 12, c: C.muted });
      b.text(x0 + 88, 190, s.n1, { sz: 12, c: C.muted });
      b.text(x0 + 88, 207, s.n2, { sz: 12, c: C.muted });
    });
    return b.svg();
  };

  /* ====================================================================== the RC time constant */

  /* The charging circuit at three instants: 10 V, 10 kΩ, 10 µF (τ = 0.1 s). */
  A.chargeStages = function () {
    const b = start(748, 316, 'A 10 volt source charging a 10 microfarad capacitor through 10 kilohms, at three instants. As the switch closes the capacitor is empty: all 10 volts are across the resistor and 1 milliamp flows. A tenth of a second later the capacitor is at 6.32 volts, 3.68 volts are left across the resistor and the current is 0.37 milliamps. Fully charged, the capacitor is at 10 volts and no current flows');
    const C = b.C;
    const stages = [
      { t: 'The instant the switch closes', vr: 10, vc: 0, i: 'i = 1 mA', note: 'an empty capacitor acts like a short' },
      { t: '0.1 s later', vr: 3.68, vc: 6.32, i: 'i = 0.37 mA', note: 'less voltage left for R: less current' },
      { t: 'Fully charged', vr: 0, vc: 10, i: 'i = 0', note: 'a full capacitor acts like an open circuit' },
    ];
    stages.forEach((s, k) => {
      const x0 = 8 + k * 247;
      b.panel(x0, 8, 238, 300, s.t);
      const xb = x0 + 30;
      const xc = x0 + 132;
      b.wire([[xb, 104], [xb, 72], [xb + 14, 72]]);
      b.res(xb + 14, 72, xc - 10, 72, { c: C.analog });
      b.wire([[xc - 10, 72], [xc, 72]]);
      b.cap(xc, 72, xc, 180, { c: C.accent, wire: C.ink });
      b.wire([[xc, 180], [xb, 180], [xb, 148]]);
      b.bat(xb, 98, xb, 154);
      b.text(xb + 20, 142, '10 V', { a: 'l', sz: 12.5, c: C.muted });
      b.text((xb + xc) / 2 + 2, 56, 'v_R = ' + s.vr + ' V', { sz: 13, b: 1, c: C.analog });
      b.text((xb + xc) / 2 + 2, 96, '10 kΩ', { sz: 12, c: C.muted });
      b.text(xc + 20, 122, 'v_C = ' + s.vc + ' V', { a: 'l', sz: 13, b: 1, c: C.accent });
      b.text(xc + 20, 139, '10 µF', { a: 'l', sz: 12, c: C.muted });
      if (s.vr) b.flow(xb + 52, 180, -1, 0);
      b.text(xb + 52, 202, s.i, { sz: 13, b: 1, c: s.vr ? C.analog : C.muted });
      // how the 10 V is shared
      const bx = x0 + 24;
      const bw = 190;
      const wr = (bw * s.vr) / 10;
      if (s.vr) b.rect(bx, 222, wr, 16, { fill: C.analog, op: 0.6 });
      if (s.vc) b.rect(bx + wr, 222, bw - wr, 16, { fill: C.accent, op: 0.6 });
      b.rect(bx, 222, bw, 16, { c: C.ink, w: 1.4 });
      b.text(bx, 256, 'R: ' + s.vr + ' V', { a: 'l', sz: 12.5, b: 1, c: C.analog });
      b.text(bx + bw, 256, 'C: ' + s.vc + ' V', { a: 'r', sz: 12.5, b: 1, c: C.accent });
      b.text(x0 + 119, 288, s.note, { sz: 12, c: C.muted });
    });
    return b.svg();
  };

  /* an exponential plot with marked points; pts: [t, v, label, dx, dy, anchor] */
  const expPlot = (b, g, fn, pts, o) => {
    const C = b.C;
    const P = b.plot(g);
    P.xticks(o.xt, o.xf);
    P.yticks(o.yt, o.yf);
    P.axes();
    if (o.level != null) {
      b.guide(P.X(g.x0), P.Y(o.level), P.X(g.x1), P.Y(o.level));
      b.text(P.X(g.x1) - 4, P.Y(o.level) - 7, o.levelText, { a: 'r', sz: 12.5, c: C.muted });
    }
    pts.forEach((p) => b.guide(P.X(p[0]), P.Y(g.y0), P.X(p[0]), P.Y(p[1]), { c: C.analog }));
    // a label that a later guide would cross gets a patch of background under it
    if (o.mask) pts.forEach((p) => b.rect(P.X(p[0]) + p[3] - 4, P.Y(p[1]) + p[4] - 13, p[2].length * 7.3 + 8, 18, { fill: C.bg }));
    P.curve(fn, g.x0, g.x1, { w: 2.6 });
    pts.forEach((p) => {
      b.dot(P.X(p[0]), P.Y(p[1]), { c: C.analog, r: 4.5 });
      b.text(P.X(p[0]) + p[3], P.Y(p[1]) + p[4], p[2], { a: p[5] || 'l', sz: 13, b: 1, c: C.analog });
    });
    return P;
  };

  /* Worked example: 47 µF charging from 12 V through 22 kΩ. */
  A.slowCharge = function (solved) {
    if (!solved) {
      const b = start(560, 226, 'A 12 volt source, a switch that closes at time zero, a 22 kilohm resistor and a 47 microfarad capacitor in one loop');
      const C = b.C;
      b.wire([[120, 100], [120, 56], [140, 56]]);
      b.sw(140, 56, 216, 56, { open: true });
      b.res(216, 56, 340, 56);
      b.wire([[340, 56], [370, 56]]);
      b.cap(370, 56, 370, 186);
      b.wire([[370, 186], [120, 186], [120, 148]]);
      b.bat(120, 96, 120, 152, { plusSide: 1 });
      b.text(94, 121, 'V_S', { a: 'r', sz: 14, b: 1 });
      b.text(94, 138, '12 V', { a: 'r', sz: 12.5, c: C.muted });
      b.text(178, 86, 'closes at t = 0', { sz: 12.5, c: C.muted });
      b.text(278, 36, 'R = 22 kΩ', { sz: 13.5, b: 1 });
      b.text(392, 118, 'C = 47 µF', { a: 'l', sz: 13.5, b: 1 });
      b.text(392, 135, 'empty at the start', { a: 'l', sz: 12.5, c: C.muted });
      return b.svg();
    }
    const b = start(660, 300, 'The capacitor voltage of the example against time, rising toward 12 volts with a time constant of 1.03 seconds: 63 percent after one time constant, 9 volts at 1.43 seconds and 10.26 volts at 2 seconds, when the current has fallen from 545 to 78.8 microamps');
    const C = b.C;
    const tau = 22e3 * 47e-6;
    const P = expPlot(b, { x: 80, y: 30, w: 500, h: 216, x0: 0, x1: 5.6, y0: 0, y1: 13 }, (t) => 12 * (1 - Math.exp(-t / tau)), [
      [tau, 12 * (1 - Math.exp(-1)), 'after 1τ = 1.03 s: 63 % of 12 V', 11, 16],
      [1.43, 9, '9 V at 1.43 s', 11, 16],
      [2, 10.26, '10.26 V at 2 s', 11, 17],
    ], { xt: [0, 1, 2, 3, 4, 5], xf: (v) => (v === 5 ? '5 s' : String(v)), yt: [0, 3, 6, 9, 12], yf: (v) => (v === 12 ? '12 V' : String(v)), level: 12, levelText: 'V_S = 12 V', mask: true });
    b.text(P.X(5.6), P.Y(0) - 28, 'current: 545 µA at switch-on,', { a: 'r', sz: 12.5, c: C.muted });
    b.text(P.X(5.6), P.Y(0) - 11, '78.8 µA at 2 s', { a: 'r', sz: 12.5, c: C.muted });
    b.text(80, 18, 'capacitor voltage v_C', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(2.8), 292, 'time since the switch closed', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: 100 µF charged to 50 V, discharged through 10 kΩ. */
  A.discharge = function (solved) {
    if (!solved) {
      const b = start(560, 226, 'A 100 microfarad capacitor charged to 50 volts, a switch that closes at time zero and a 10 kilohm resistor in one loop');
      const C = b.C;
      b.wire([[180, 56], [210, 56]]);
      b.sw(210, 56, 286, 56, { open: true });
      b.wire([[286, 56], [380, 56]]);
      b.cap(180, 56, 180, 186);
      b.res(380, 56, 380, 186);
      b.wire([[380, 186], [180, 186]]);
      b.text(168, 100, '+', { a: 'r', sz: 15, b: 1, c: C.pos });
      b.text(168, 152, '−', { a: 'r', sz: 15, b: 1, c: C.neg });
      b.text(146, 118, 'C = 100 µF', { a: 'r', sz: 13.5, b: 1 });
      b.text(146, 135, 'charged to 50 V', { a: 'r', sz: 12.5, c: C.muted });
      b.text(248, 86, 'closes at t = 0', { sz: 12.5, c: C.muted });
      b.text(400, 126, 'R = 10 kΩ', { a: 'l', sz: 13.5, b: 1 });
      return b.svg();
    }
    const b = start(660, 300, 'The capacitor voltage of the example against time, falling from 50 volts with a time constant of 1 second: 18.4 volts after one time constant, 10 volts at 1.61 seconds and 2.49 volts at 3 seconds');
    const C = b.C;
    const P = expPlot(b, { x: 80, y: 30, w: 500, h: 216, x0: 0, x1: 5.6, y0: 0, y1: 55 }, (t) => 50 * Math.exp(-t), [
      [1, 50 * Math.exp(-1), 'after 1τ = 1 s: 18.4 V, 37 % of 50 V', 11, -6],
      [1.61, 10, '10 V at 1.61 s', 11, -7],
      [3, 2.49, '2.49 V at 3 s = 3τ', 6, -11],
    ], { xt: [0, 1, 2, 3, 4, 5], xf: (v) => (v === 5 ? '5 s' : String(v)), yt: [0, 10, 20, 30, 40, 50], yf: (v) => (v === 50 ? '50 V' : String(v)) });
    b.text(80, 18, 'capacitor voltage v_C', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(2.8), 292, 'time since the switch closed', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Charge through 10 kΩ, discharge through 1 kΩ: two time constants in one circuit. */
  A.unequalPaths = function () {
    const b = start(748, 300, 'A capacitor of 1 microfarad with a changeover switch. In position A it charges from 10 volts through 10 kilohms, with a time constant of 10 milliseconds; in position B it discharges through 1 kilohm, with a time constant of 1 millisecond. The plot shows the slow rise over 50 milliseconds and then a fall ten times as fast');
    const C = b.C;
    // circuit
    b.wire([[50, 118], [50, 70], [68, 70]]);
    b.res(68, 70, 176, 70, { c: C.analog });
    b.wire([[176, 70], [196, 70]]);
    b.wire([[50, 166], [50, 226], [300, 226]]);
    b.bat(50, 114, 50, 170);
    b.text(72, 147, '10 V', { a: 'l', sz: 12.5, c: C.muted });
    b.text(122, 50, 'R_1 = 10 kΩ', { sz: 13, b: 1, c: C.analog });
    // changeover switch: common at (240, 100), contacts A (200, 70) and B (200, 130)
    b.line(240, 100, 203, 72, { w: 2.4 });
    b.line(240, 100, 203, 128, { w: 1.6, dash: '4 4', c: C.muted });
    b.circle(200, 70, 3.6, { fill: C.bg, c: C.ink, w: 1.8 });
    b.circle(200, 130, 3.6, { fill: C.bg, c: C.ink, w: 1.8 });
    b.circle(240, 100, 3.6, { fill: C.bg, c: C.ink, w: 1.8 });
    b.text(200, 58, 'A', { sz: 13, b: 1 });
    b.text(187, 135, 'B', { a: 'r', sz: 13, b: 1 });
    b.wire([[200, 134], [200, 146]]);
    b.res(200, 146, 200, 226, { c: C.field, len: 44 });
    b.dot(200, 226);
    b.text(216, 184, 'R_2', { a: 'l', sz: 13, b: 1, c: C.field });
    b.text(216, 201, '1 kΩ', { a: 'l', sz: 12.5, b: 1, c: C.field });
    b.wire([[244, 100], [300, 100]]);
    b.cap(300, 100, 300, 226, { c: C.accent, wire: C.ink });
    b.text(318, 160, 'C', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(318, 177, '1 µF', { a: 'l', sz: 12.5, c: C.muted });
    b.text(175, 258, 'A: charge through R_1', { sz: 12.5, c: C.analog, b: 1 });
    b.text(175, 276, 'B: discharge through R_2', { sz: 12.5, c: C.field, b: 1 });
    // plot
    const g = { x: 420, y: 44, w: 300, h: 196, x0: 0, x1: 80, y0: 0, y1: 11.5 };
    const P = b.plot(g);
    P.xticks([0, 20, 40, 60, 80], (v) => (v === 80 ? '80 ms' : String(v)));
    P.yticks([0, 5, 10], (v) => (v === 10 ? '10 V' : String(v)));
    P.axes();
    b.guide(P.X(50), P.Y(0), P.X(50), P.Y(11.5));
    const v50 = 10 * (1 - Math.exp(-5));
    P.curve((t) => 10 * (1 - Math.exp(-t / 10)), 0, 50, { c: C.analog, w: 2.6 });
    P.curve((t) => v50 * Math.exp(-(t - 50)), 50, 80, { c: C.field, w: 2.6, n: 300 });
    b.text(P.X(25), P.Y(4.2), 'τ = R_1 C', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(P.X(25), P.Y(4.2) + 17, '= 10 ms', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(P.X(54), P.Y(6.4), 'τ = R_2 C', { a: 'l', sz: 13, b: 1, c: C.field });
    b.text(P.X(54), P.Y(6.4) + 17, '= 1 ms', { a: 'l', sz: 13, b: 1, c: C.field });
    b.text(P.X(25), 30, 'switch at A', { sz: 12.5, c: C.muted });
    b.text(P.X(65), 30, 'switch at B', { sz: 12.5, c: C.muted });
    b.text(420, 18, 'v_C', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(P.X(40), 288, 'time', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* A square wave into an RC circuit with a short and a long time constant (steady state, computed). */
  A.squareResponse = function () {
    const b = start(748, 438, 'A square wave between zero and V driving an RC circuit, for a short and a long time constant. Short, a tenth of the pulse width: the capacitor voltage is the square wave with rounded edges and the resistor voltage is a sharp spike at each edge, positive then negative. Long, five pulse widths: the capacitor voltage is a small triangle wave around half of V and the resistor voltage is nearly the square wave shifted to swing equally above and below zero');
    const C = b.C;
    const col = (x, tau, title, notes) => {
      const a = Math.exp(-1 / tau);
      const vmin = a / (1 + a);
      const vmax = 1 / (1 + a);
      const vin = (t) => (Math.floor(t) % 2 === 0 ? 1 : 0);
      const vc = (t) => {
        const k = Math.floor(t);
        const dt = t - k;
        return k % 2 === 0 ? 1 - (1 - vmin) * Math.exp(-dt / tau) : vmax * Math.exp(-dt / tau);
      };
      b.text(x + 142, 26, title, { sz: 13.5, b: 1 });
      const rows = [
        { y: 62, h: 46, y0: -0.12, y1: 1.15, name: 'input', c: C.ink, fn: vin, ticks: [0, 1] },
        { y: 152, h: 70, y0: -0.12, y1: 1.15, name: 'v_C', c: C.accent, fn: vc, ticks: tau > 1 ? [0, 0.5, 1] : [0, 1] },
        { y: 268, h: 104, y0: -1.25, y1: 1.25, name: 'v_R', c: C.analog, fn: (t) => vin(t) - vc(t), ticks: [-1, 0, 1] },
      ];
      rows.forEach((r, i) => {
        const P = b.plot({ x, y: r.y, w: 284, h: r.h, x0: 0, x1: 5, y0: r.y0, y1: r.y1 });
        P.yticks(r.ticks, (v) => (v === 0 ? '0' : v === 0.5 ? 'V/2' : (i === 2 ? (v > 0 ? '+' : '−') : '') + 'V'));
        P.axes({ zero: true });
        // sample each half-cycle separately so that the jumps stay vertical
        const pts = [];
        for (let k = 0; k < 5; k++) for (let j = 0; j <= 60; j++) {
          const t = k + (j / 60) * 0.99999;
          pts.push([t, r.fn(t)]);
        }
        P.path(pts, { c: r.c, w: 2.4 });
        b.text(x, r.y - 10, r.name, { a: 'l', sz: 13.5, b: 1, c: r.c });
        b.text(x + 284, r.y - 10, notes[i], { a: 'r', sz: 12.5, c: C.muted });
        if (i === 0) {
          b.dim(P.X(1), P.Y(0.55), P.X(2), P.Y(0.55), { w: 1.4, head: 6, c: C.muted });
          b.text(P.X(1.5), P.Y(0.55) - 6, 'T/2', { sz: 12, c: C.muted });
        }
        if (i === 2) b.text(x + 142, r.y + r.h + 22, 'time', { sz: 12.5, c: C.muted });
      });
    };
    col(70, 0.1, 'Short time constant: τ = a tenth of T/2', ['a square wave from 0 to V', 'the edges are rounded off', 'a spike at each edge']);
    col(436, 5, 'Long time constant: τ = 5 × T/2', ['the same square wave', 'a small triangle around V/2', 'the square wave, centered on zero']);
    return b.svg();
  };

  /* ====================================================================== capacitive reactance */

  /* Worked examples: an AC source across one capacitor ('C') or one inductor ('L'). */
  A.sourceAndPart = function (kind, solved) {
    const d = kind === 'L'
      ? { v: '5 V rms', f: '2 kHz', part: 'L = 30 mH', x: 'X_L = 377 Ω', i: 'I = 13.3 mA rms',
        aria: ['A 5 volt rms, 2 kilohertz source connected across a 30 millihenry inductor', 'The inductor circuit solved: the reactance is 377 ohms and the current 13.3 milliamps rms'] }
      : { v: '12 V rms', f: '400 Hz', part: 'C = 0.47 µF', x: 'X_C = 847 Ω', i: 'I = 14.2 mA rms',
        aria: ['A 12 volt rms, 400 hertz source connected across a 0.47 microfarad capacitor', 'The capacitor circuit solved: the reactance is 847 ohms and the current 14.2 milliamps rms'] };
    const b = start(540, 216, d.aria[solved ? 1 : 0]);
    const C = b.C;
    b.wire([[150, 110], [150, 50], [350, 50]]);
    b.wire([[150, 110], [150, 178], [350, 178]]);
    b.acsrc(150, 114);
    if (kind === 'L') b.coil(350, 50, 350, 178, { c: C.accent, wire: C.ink });
    else b.cap(350, 50, 350, 178, { c: C.accent, wire: C.ink });
    b.text(124, 110, d.v, { a: 'r', sz: 13.5, b: 1 });
    b.text(124, 128, d.f, { a: 'r', sz: 13.5, b: 1 });
    b.text(372, solved ? 108 : 118, d.part, { a: 'l', sz: 13.5, b: 1 });
    if (solved) {
      b.text(372, 128, d.x, { a: 'l', sz: 13.5, b: 1, c: C.accent });
      b.dim(214, 50, 286, 50, { w: 2, head: 8 });
      b.text(250, 34, d.i, { sz: 13.5, b: 1, c: C.analog });
    }
    return b.svg();
  };

  /* Reactance against frequency on logarithmic axes: 1 µF (the lesson's table) and 100 µF. */
  A.reactanceChart = function () {
    const b = start(672, 392, 'Capacitive reactance against frequency on logarithmic axes, from 10 hertz to 10 megahertz. For 1 microfarad it is a straight line falling one decade for each decade of frequency: 2.65 kilohms at 60 hertz, 159 ohms at 1 kilohertz, 1.59 ohms at 100 kilohertz and 0.016 ohms at 10 megahertz. The line for 100 microfarads is parallel, a hundred times lower');
    const C = b.C;
    const lg = (v) => Math.log(v) / Math.LN10;
    const P = b.plot({ x: 88, y: 28, w: 500, h: 296, x0: 10, x1: 1e7, y0: -3, y1: 5, log: true });
    P.xticks([10, 100, 1e3, 1e4, 1e5, 1e6, 1e7], (v) => ['10 Hz', '100 Hz', '1 kHz', '10 kHz', '100 kHz', '1 MHz', '10 MHz'][Math.round(lg(v)) - 1]);
    P.yticks([-3, -2, -1, 0, 1, 2, 3, 4, 5], (v) => ['0.001 Ω', '0.01 Ω', '0.1 Ω', '1 Ω', '10 Ω', '100 Ω', '1 kΩ', '10 kΩ', '100 kΩ'][v + 3]);
    P.axes();
    const xc = (f, cap) => 1 / (2 * Math.PI * f * cap);
    P.curve((f) => lg(xc(f, 100e-6)), 10, xc(0.001, 100e-6), { c: C.muted, w: 2.2, n: 40 });
    P.curve((f) => lg(xc(f, 1e-6)), 10, 1e7, { c: C.accent, w: 2.6, n: 40 });
    b.text(P.X(13), P.Y(lg(xc(13, 1e-6))) - 10, '1 µF', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(P.X(13), P.Y(lg(xc(13, 100e-6))) + 38, '100 µF', { a: 'l', sz: 14, b: 1, c: C.muted });
    [[60, '60 Hz: 2.65 kΩ'], [1e3, '1 kHz: 159 Ω'], [1e5, '100 kHz: 1.59 Ω'], [1e7, '10 MHz: 0.016 Ω']].forEach((m, k) => {
      const x = P.X(m[0]);
      const y = P.Y(lg(xc(m[0], 1e-6)));
      b.dot(x, y, { c: C.accent, r: 4.5 });
      if (k < 3) b.text(x + 10, y - 8, m[1], { a: 'l', sz: 13, b: 1, c: C.accent });
      else b.text(x - 10, y + 20, m[1], { a: 'r', sz: 13, b: 1, c: C.accent });
    });
    b.text(P.X(1e7) - 6, P.Y(5) + 20, 'ten times the frequency:', { a: 'r', sz: 12.5, c: C.muted });
    b.text(P.X(1e7) - 6, P.Y(5) + 37, 'one tenth of the reactance', { a: 'r', sz: 12.5, c: C.muted });
    b.text(88, 16, 'reactance X_C', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(1e4), 384, 'frequency (each step is ten times the one before)', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Why the current leads: v and i against angle, and the same thing as phasors. */
  A.leadWaves = function () {
    const b = start(748, 318, 'Left: the voltage across a capacitor and the current into it, plotted over one and a quarter cycles. The current is at its peak where the voltage crosses zero at its steepest and is zero where the voltage is flat at its peak, so the current wave is a quarter cycle, 90 degrees, ahead. Right: the same as two phasors turning counterclockwise, the current phasor 90 degrees ahead of the voltage phasor');
    const C = b.C;
    b.panel(8, 8, 500, 302, 'Against time: the current peaks a quarter-cycle early');
    const P = b.plot({ x: 62, y: 62, w: 420, h: 168, x0: 0, x1: 450, y0: -1.2, y1: 1.2 });
    P.xticks([0, 90, 180, 270, 360, 450], (v) => v + '°');
    P.axes({ zero: true });
    P.curve((th) => sinD(th), 0, 450, { c: C.accent, w: 2.6 });
    P.curve((th) => sinD(th + 90), 0, 450, { c: C.analog, w: 2.6 });
    b.text(P.X(124), P.Y(0.98), 'v', { sz: 15, b: 1, it: 1, c: C.accent });
    b.text(P.X(332), P.Y(1.0), 'i', { sz: 15, b: 1, it: 1, c: C.analog });
    b.dim(P.X(0), P.Y(1) - 11, P.X(90), P.Y(1) - 11, { c: C.ink, w: 1.4, head: 6 });
    b.text(P.X(45), P.Y(1) - 17, '90°', { sz: 12.5, b: 1 });
    const mark = (th, v, n) => {
      b.circle(P.X(th), P.Y(v), 9, { fill: C.bg, c: C.ink, w: 1.6 });
      b.text(P.X(th), P.Y(v) + 4.5, n, { sz: 12.5, b: 1 });
    };
    mark(180, -1, '1');
    mark(270, 0, '2');
    const note = (y, n, s) => {
      b.circle(34, y - 4.5, 9, { c: C.ink, w: 1.6 });
      b.text(34, y, n, { sz: 12.5, b: 1 });
      b.text(52, y, s, { a: 'l', sz: 12.5 });
    };
    note(268, '1', 'v crosses zero, changing at its fastest: i is at a peak');
    note(292, '2', 'v is flat at its peak, not changing at all: i is zero');
    // phasors
    b.panel(516, 8, 224, 302, 'As phasors');
    const ox = 590;
    const oy = 200;
    b.line(ox - 40, oy, ox + 130, oy, { c: C.line, w: 1.2 });
    b.line(ox, oy + 40, ox, oy - 130, { c: C.line, w: 1.2 });
    b.arrow(ox, oy, ox + 112, oy, { c: C.accent, w: 3, head: 11 });
    b.arrow(ox, oy, ox, oy - 112, { c: C.analog, w: 3, head: 11 });
    b.text(ox + 116, oy + 20, 'V', { sz: 15, b: 1, c: C.accent });
    b.text(ox - 14, oy - 100, 'I', { sz: 15, b: 1, c: C.analog });
    b.path('M' + (ox + 30) + ',' + oy + ' A30,30 0 0 0 ' + ox + ',' + (oy - 30), { c: C.ink, w: 1.4 });
    b.text(ox + 36, oy - 26, '90°', { a: 'l', sz: 12.5, b: 1 });
    b.loop(ox + 62, oy - 74, 22, { c: C.muted, ccw: true, from: 30, sweep: 250, w: 1.6, head: 7 });
    b.text(628, 270, 'both turn counterclockwise,', { sz: 12, c: C.muted });
    b.text(628, 287, 'I a quarter-turn ahead of V', { sz: 12, c: C.muted });
    return b.svg();
  };

  /* Series RC: the voltages and the oppositions combine at right angles (redrawn impedance triangle). */
  A.rcPhasors = function () {
    const b = start(748, 310, 'Two right-angled triangles for a series RC circuit. Voltages: the resistor voltage lies along the current, the capacitor voltage points 90 degrees behind it, and the source voltage is the diagonal, an angle theta behind the current. Oppositions: resistance R along the top, capacitive reactance X C down the side, and the impedance Z along the diagonal, with the same angle theta');
    const C = b.C;
    const tri = (x0, title, top, side, hyp, foot, volt) => {
      b.panel(x0, 8, 362, 294, title);
      const O = [x0 + 44, 84];
      const P1 = [O[0] + 186, 84];
      const P2 = [P1[0], 84 + 128];
      b.poly([O, P1, P2], { fill: C.accent, op: 0.07 });
      if (volt) {
        b.arrow(O[0], O[1], P1[0], P1[1], { c: C.analog, w: 3, head: 10 });
        b.arrow(P1[0], P1[1], P2[0], P2[1] - 9, { c: C.field, w: 3, head: 10 });
        b.arrow(O[0], O[1], P2[0], P2[1], { c: C.accent, w: 3, head: 10 });
        b.arrow(P1[0] + 14, O[1], P1[0] + 70, O[1], { c: C.muted, w: 1.6, head: 8, dash: '5 4' });
        b.text(P1[0] + 80, O[1] + 5, 'I', { a: 'l', sz: 14, b: 1, c: C.muted });
      } else {
        b.line(O[0], O[1], P1[0], P1[1], { c: C.analog, w: 3 });
        b.line(P1[0], P1[1], P2[0], P2[1], { c: C.field, w: 3 });
        b.line(O[0], O[1], P2[0], P2[1], { c: C.accent, w: 3 });
      }
      b.wire([[P1[0] - 13, P1[1] + 2], [P1[0] - 13, P1[1] + 13], [P1[0] - 2, P1[1] + 13]], { c: C.muted, w: 1.3 });
      const ang = Math.atan2(128, 186);
      b.path('M' + (O[0] + 58) + ',' + O[1] + ' A58,58 0 0 1 ' + r1(O[0] + 58 * Math.cos(ang)) + ',' + r1(O[1] + 58 * Math.sin(ang)), { c: C.ink, w: 1.4 });
      b.text(O[0] + 74, O[1] + 26, 'θ', { sz: 15, b: 1 });
      b.text((O[0] + P1[0]) / 2, O[1] - 26, top[0], { sz: 14, b: 1, c: C.analog });
      b.text((O[0] + P1[0]) / 2, O[1] - 10, top[1], { sz: 12, c: C.muted });
      b.text(P1[0] + 12, 142, side[0], { a: 'l', sz: 14, b: 1, c: C.field });
      b.text(P1[0] + 12, 159, side[1], { a: 'l', sz: 12, c: C.muted });
      b.text(P1[0] + 12, 174, side[2] || '', { a: 'l', sz: 12, c: C.muted });
      b.text(O[0] + 70, 178, hyp[0], { a: 'r', sz: 14, b: 1, c: C.accent });
      b.text(O[0] + 70, 195, hyp[1], { a: 'r', sz: 12, c: C.muted });
      b.text(x0 + 181, 252, foot[0], { sz: 13.5, b: 1 });
      b.text(x0 + 181, 276, foot[1], { sz: 12.5, c: C.muted });
    };
    tri(8, 'The voltages add at right angles', ['V_R = I R', 'in step with the current'], ['V_C = I X_C', '90° behind', 'the current'], ['V_S', 'the source'],
      ['V_S = √(V_R² + V_C²)', 'the current leads the source voltage by θ'], true);
    tri(378, 'So do the oppositions: the impedance triangle', ['R', 'resistance'], ['X_C', 'reactance'], ['Z', 'impedance'],
      ['Z = √(R² + X_C²)   and   tan θ = X_C / R', 'the same triangle, with every side divided by I'], false);
    return b.svg();
  };

  /* Worked example: 1.5 kΩ and 0.1 µF in series across 10 V rms at 1 kHz. */
  A.seriesRcExample = function (solved) {
    const b = start(solved ? 748 : 560, solved ? 292 : 226, solved
      ? 'The series RC circuit solved. The current is 4.57 milliamps; the resistor has 6.86 volts across it and the capacitor, with a reactance of 1.59 kilohms, 7.28 volts. Drawn to scale as a right-angled triangle, 6.86 volts along the top and 7.28 volts down the side give a diagonal of 10 volts at 46.7 degrees; the matching oppositions are 1.5 kilohms, 1.59 kilohms and an impedance of 2.19 kilohms'
      : 'A 10 volt rms, 1 kilohertz source in series with a 1.5 kilohm resistor and a 0.1 microfarad capacitor');
    const C = b.C;
    const xs = solved ? 96 : 150;
    const xr = xs + 190;
    b.wire([[xs, 110], [xs, 56], [xs + 30, 56]]);
    b.res(xs + 30, 56, xr - 30, 56, { c: solved ? C.analog : C.ink });
    b.wire([[xr - 30, 56], [xr, 56]]);
    b.cap(xr, 56, xr, 186, { c: solved ? C.field : C.ink, wire: C.ink });
    b.wire([[xr, 186], [xs, 186], [xs, 130]]);
    b.acsrc(xs, 121);
    b.text(xs - 24, 117, '10 V rms', { a: 'r', sz: 13.5, b: 1 });
    b.text(xs - 24, 135, '1 kHz', { a: 'r', sz: 13.5, b: 1 });
    b.text(xs + 95, solved ? 22 : 34, 'R = 1.5 kΩ', { sz: 13.5, b: 1 });
    b.text(xr + 20, solved ? 106 : 126, 'C = 0.1 µF', { a: 'l', sz: 13.5, b: 1 });
    if (solved) {
      b.text(xs + 95, 40, 'V_R = 6.86 V', { sz: 13.5, b: 1, c: C.analog });
      b.text(xr + 20, 124, 'X_C = 1.59 kΩ', { a: 'l', sz: 13, c: C.muted });
      b.text(xr + 20, 143, 'V_C = 7.28 V', { a: 'l', sz: 13.5, b: 1, c: C.field });
      b.dim(xs + 60, 186, xs + 130, 186, { w: 2, head: 8 });
      b.text(xs + 95, 208, 'I = 4.57 mA', { sz: 13.5, b: 1, c: C.analog });
      // the triangle, to scale: 20 px per volt
      const O = [468, 62];
      const P1 = [O[0] + 137.2, 62];
      const P2 = [P1[0], 62 + 145.6];
      b.poly([O, P1, P2], { fill: C.accent, op: 0.07 });
      b.arrow(O[0], O[1], P1[0], P1[1], { c: C.analog, w: 3, head: 11 });
      b.arrow(P1[0], P1[1], P2[0], P2[1] - 9, { c: C.field, w: 3, head: 10 });
      b.arrow(O[0], O[1], P2[0], P2[1], { c: C.accent, w: 3, head: 10 });
      b.wire([[P1[0] - 13, P1[1] + 2], [P1[0] - 13, P1[1] + 13], [P1[0] - 2, P1[1] + 13]], { c: C.muted, w: 1.3 });
      const ang = (46.7 * Math.PI) / 180;
      b.path('M' + (O[0] + 46) + ',' + O[1] + ' A46,46 0 0 1 ' + r1(O[0] + 46 * Math.cos(ang)) + ',' + r1(O[1] + 46 * Math.sin(ang)), { c: C.ink, w: 1.4 });
      b.text(O[0] + 54, O[1] + 24, '46.7°', { a: 'l', sz: 13, b: 1 });
      b.text((O[0] + P1[0]) / 2, O[1] - 28, 'V_R = 6.86 V', { sz: 13.5, b: 1, c: C.analog });
      b.text((O[0] + P1[0]) / 2, O[1] - 11, 'R = 1.5 kΩ', { sz: 12.5, c: C.muted });
      b.text(P1[0] + 12, 132, 'V_C = 7.28 V', { a: 'l', sz: 13.5, b: 1, c: C.field });
      b.text(P1[0] + 12, 150, 'X_C = 1.59 kΩ', { a: 'l', sz: 12.5, c: C.muted });
      b.text(O[0] + 52, 152, 'V_S = 10 V', { a: 'r', sz: 13.5, b: 1, c: C.accent });
      b.text(O[0] + 52, 170, 'Z = 2.19 kΩ', { a: 'r', sz: 12.5, c: C.muted });
      b.text(P1[0] - 30, 250, 'drawn to scale: 6.86 V and 7.28 V', { sz: 12.5, c: C.muted });
      b.text(P1[0] - 30, 267, 'at right angles make 10 V, not 14.1 V', { sz: 12.5, c: C.muted });
    }
    return b.svg();
  };

  /* small waveform box for the coupling and bypass panels; fn(u) for u in 0..1, value in -1..1 */
  const mini = (b, x, y, w, h, fn, c, zero) => {
    const C = b.C;
    b.rect(x, y, w, h, { fill: C.panel, c: C.line, w: 1.2, r: 5 });
    const yz = y + h * zero;
    b.line(x + 4, yz, x + w - 4, yz, { c: C.muted, w: 1 });
    b.text(x + w + 5, yz + 4, '0 V', { a: 'l', sz: 12, c: C.muted });
    const pts = [];
    for (let k = 0; k <= 120; k++) pts.push([x + 6 + ((w - 12) * k) / 120, yz - fn(k / 120) * h]);
    b.wire(pts, { c, w: 2.2 });
    return yz;
  };

  /* Coupling and bypass capacitors. */
  A.couplingBypass = function () {
    const b = start(748, 306, 'Left, a coupling capacitor in series between two stages: the input is a signal riding on a 6 volt DC level; after the capacitor the same signal swings around 0 volts across the next stage’s input resistance. Right, a bypass capacitor of 100 nanofarads from a chip’s 5 volt supply pin to ground: the fast spikes on the rail flow through it to ground while the steady 5 volts stays on the rail');
    const C = b.C;
    b.panel(8, 8, 362, 290, 'Coupling: in series with the signal');
    const wave = (u) => 0.16 * Math.sin(2 * Math.PI * 2.5 * u);
    const yz1 = mini(b, 44, 46, 96, 62, (u) => 0.52 + wave(u), C.accent, 0.9);
    b.guide(48, yz1 - 0.52 * 62, 136, yz1 - 0.52 * 62, { w: 1 });
    b.text(145, yz1 - 0.52 * 62 + 4, '6 V', { a: 'l', sz: 12, c: C.muted });
    mini(b, 222, 46, 96, 62, wave, C.accent, 0.5);
    b.text(92, 126, 'in: signal on a DC level', { sz: 12, c: C.muted });
    b.text(270, 126, 'out: the signal alone', { sz: 12, c: C.muted });
    const y = 170;
    b.cap(40, y, 230, y, { c: C.accent, wire: C.ink, pl: 15 });
    b.wire([[230, y], [300, y]]);
    b.term(40, y);
    b.term(300, y);
    b.dot(230, y);
    b.res(230, y, 230, y + 76, { len: 44 });
    b.gnd(230, y + 76);
    b.text(135, y - 24, 'C', { sz: 14, b: 1, c: C.accent });
    b.text(135, y + 36, 'blocks the DC,', { sz: 12.5, c: C.muted });
    b.text(135, y + 53, 'passes the signal', { sz: 12.5, c: C.muted });
    b.text(246, y + 36, 'R_{in}: the next', { a: 'l', sz: 12.5, c: C.muted });
    b.text(246, y + 53, 'stage’s input', { a: 'l', sz: 12.5, c: C.muted });

    b.panel(378, 8, 362, 290, 'Bypass: in parallel, to ground');
    const spikes = (u) => {
      const p = (u * 5) % 1;
      return 0.5 + (p < 0.08 ? -0.26 * (1 - p / 0.08) : p > 0.5 && p < 0.56 ? 0.18 * (1 - (p - 0.5) / 0.06) : 0);
    };
    mini(b, 414, 46, 96, 62, spikes, C.analog, 0.9);
    b.text(462, 126, 'the rail: 5 V with spikes', { sz: 12, c: C.muted });
    const yr = 170;
    b.wire([[410, yr], [634, yr]]);
    b.term(410, yr);
    b.text(410, yr - 13, '+5 V', { sz: 13, b: 1 });
    b.dot(540, yr);
    b.cap(540, yr, 540, yr + 70, { c: C.accent, wire: C.ink });
    b.gnd(540, yr + 70);
    b.rect(634, 138, 90, 104, { fill: C.panel, c: C.ink, w: 2, r: 6 });
    b.text(679, 186, 'chip', { sz: 14, b: 1 });
    b.text(679, 203, 'supply pin', { sz: 12, c: C.muted });
    b.gnd(679, 242);
    b.text(524, yr + 32, '100 nF', { a: 'r', sz: 13, b: 1, c: C.accent });
    b.arrow(556, yr + 14, 556, yr + 56, { c: C.analog, w: 2, head: 8 });
    b.text(566, yr + 32, 'spikes', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(566, yr + 48, 'to ground', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.arrow(562, yr - 12, 620, yr - 12, { c: C.muted, w: 1.8, head: 8 });
    b.text(591, yr - 22, 'steady 5 V', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: a coupling capacitor feeding a 10 kΩ amplifier input, down to 20 Hz. */
  A.couplingExample = function (solved) {
    const b = start(600, 226, solved
      ? 'The coupling circuit solved: a 10 microfarad capacitor, whose reactance is 796 ohms at 20 hertz and smaller at every higher frequency, feeding the 10 kilohm input'
      : 'A signal source feeding an amplifier input of 10 kilohms through a series coupling capacitor of unknown value; the lowest signal frequency is 20 hertz');
    const C = b.C;
    b.wire([[130, 112], [130, 60], [180, 60]]);
    b.cap(180, 60, 300, 60, { c: C.accent, wire: C.ink, pl: 15 });
    b.wire([[300, 60], [390, 60]]);
    b.res(390, 60, 390, 180);
    b.wire([[390, 180], [130, 180], [130, 132]]);
    b.acsrc(130, 122);
    b.text(106, 118, 'signal:', { a: 'r', sz: 13, c: C.muted });
    b.text(106, 136, '20 Hz and up', { a: 'r', sz: 13.5, b: 1 });
    b.text(408, 116, 'R_{in} = 10 kΩ', { a: 'l', sz: 13.5, b: 1 });
    b.text(408, 134, 'the amplifier’s input', { a: 'l', sz: 12.5, c: C.muted });
    b.text(240, 32, solved ? 'C = 10 µF' : 'C = ?', { sz: 14, b: 1, c: C.accent });
    if (solved) {
      b.text(240, 98, 'X_C = 796 Ω at 20 Hz,', { sz: 13, b: 1, c: C.accent });
      b.text(240, 116, 'less at every higher frequency', { sz: 12.5, c: C.muted });
    }
    return b.svg();
  };

  /* ====================================================================== inductors */

  /* Lenz's law at the terminals: the coil's voltage while its current rises, holds steady and falls. */
  A.lenzPolarity = function () {
    const b = start(748, 268, 'An inductor carrying current from left to right in three cases. Current rising: the voltage across the coil is positive at the end where the current enters, opposing the rise. Current steady: no voltage across an ideal coil. Current falling: the voltage reverses, positive at the end where the current leaves, pushing the current on');
    const C = b.C;
    const cases = [
      { t: 'Current rising', trend: [0.15, 0.9], word: 'rising', left: '+', right: '−', n1: 'the voltage pushes against the rise:', n2: 'energy goes into the field' },
      { t: 'Current steady', trend: [0.8, 0.8], word: 'steady', n1: 'no change, so no voltage:', n2: 'an ideal coil is just a wire' },
      { t: 'Current falling', trend: [0.9, 0.15], word: 'falling', left: '−', right: '+', n1: 'the voltage reverses and pushes the', n2: 'current on: energy comes back out' },
    ];
    cases.forEach((s, k) => {
      const x0 = 8 + k * 247;
      b.panel(x0, 8, 238, 252, s.t);
      // trend of the current
      const tx = x0 + 84;
      b.wire([[tx, 48], [tx, 96], [tx + 70, 96]], { c: C.ink, w: 1.4 });
      b.line(tx + 4, 96 - s.trend[0] * 44, tx + 66, 96 - s.trend[1] * 44, { c: C.analog, w: 2.6 });
      b.text(tx - 8, 76, 'i', { a: 'r', sz: 14, b: 1, it: 1, c: C.analog });
      b.text(tx + 78, 76, s.word, { a: 'l', sz: 12.5, c: C.muted });
      // the coil
      const y = 168;
      b.coil(x0 + 36, y, x0 + 202, y, { n: 5, r: 8, c: C.accent, wire: C.ink });
      b.term(x0 + 36, y);
      b.term(x0 + 202, y);
      b.flow(x0 + 62, y, 1, 0);
      b.text(x0 + 62, y + 22, 'i', { sz: 14, b: 1, it: 1, c: C.analog });
      if (s.left) {
        b.text(x0 + 84, y - 22, s.left, { sz: 17, b: 1, c: s.left === '+' ? C.pos : C.neg });
        b.text(x0 + 154, y - 22, s.right, { sz: 17, b: 1, c: s.right === '+' ? C.pos : C.neg });
        b.text(x0 + 119, y - 23, 'v_L', { sz: 14, b: 1, c: C.accent });
      } else b.text(x0 + 119, y - 23, 'v_L = 0', { sz: 14, b: 1, c: C.muted });
      b.text(x0 + 119, 222, s.n1, { sz: 12, c: C.muted });
      b.text(x0 + 119, 239, s.n2, { sz: 12, c: C.muted });
    });
    return b.svg();
  };

  /* Worked example: 200 mH, current ramping from 0 to 300 mA in 15 ms. */
  A.inducedExample = function (solved) {
    const b = start(640, solved ? 372 : 214, solved
      ? 'The current of the example and, below it, the voltage it induces in the 200 millihenry coil: 4 volts for as long as the current rises at 20 amps per second, and zero once the current is steady'
      : 'The current in a 200 millihenry coil against time: it rises in a straight line from zero to 300 milliamps in 15 milliseconds and then stays there');
    const C = b.C;
    const P = b.plot({ x: 92, y: 36, w: 400, h: 124, x0: 0, x1: 25, y0: 0, y1: 350 });
    P.xticks([0, 5, 10, 15, 20, 25], (v) => (v === 25 ? '25 ms' : String(v)));
    P.yticks([0, 100, 200, 300], (v) => (v === 300 ? '300 mA' : String(v)));
    P.axes();
    P.path([[0, 0], [15, 300], [25, 300]], { c: C.analog, w: 2.6 });
    b.text(92, 22, 'current i', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(512, 64, 'L = 200 mH', { a: 'l', sz: 14, b: 1 });
    if (!solved) return b.svg();
    b.text(P.X(7.7), P.Y(92), 'rising at 20 A/s', { a: 'l', sz: 12.5, b: 1, c: C.analog });
    b.text(P.X(7.7), P.Y(92) + 16, '(300 mA in 15 ms)', { a: 'l', sz: 12.5, c: C.muted });
    const Q = b.plot({ x: 92, y: 228, w: 400, h: 96, x0: 0, x1: 25, y0: 0, y1: 5.2 });
    Q.xticks([0, 5, 10, 15, 20, 25], (v) => (v === 25 ? '25 ms' : String(v)));
    Q.yticks([0, 2, 4], (v) => (v === 4 ? '4 V' : String(v)));
    Q.axes();
    b.guide(P.X(15), P.Y(300), P.X(15), P.Y(0));
    b.guide(Q.X(15), Q.Y(5.2), Q.X(15), Q.Y(0));
    Q.path([[0, 0], [0, 4], [15, 4], [15, 0], [25, 0]], { c: C.accent, w: 2.6 });
    b.text(92, 214, 'induced voltage v_L', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(Q.X(7.5), Q.Y(1.8), '0.2 H × 20 A/s = 4 V', { sz: 13, b: 1, c: C.accent });
    b.text(Q.X(20), Q.Y(1.8), 'steady current:', { sz: 12.5, c: C.muted });
    b.text(Q.X(20), Q.Y(1.8) + 16, 'no voltage', { sz: 12.5, c: C.muted });
    b.text(Q.X(12.5), 364, 'time', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* a coil wound on a bar, seen from the side; returns the x of the first and last turn */
  const coilBody = (b, x, y, len, h, n, o) => {
    const C = b.C;
    const m = 22;
    const pitch = (len - 2 * m) / (n - 1);
    const xk = (k) => x + m + k * pitch;
    b.wire([[xk(0) - 4, y + h / 2 + 5], [xk(0) - 4, y + h / 2 + 34]], { c: X.copper, w: 3.4 });
    b.wire([[xk(n - 1) + 4, y - h / 2 - 5], [xk(n - 1) + 14, y - h / 2 - 5], [xk(n - 1) + 14, y + h / 2 + 34]], { c: X.copper, w: 3.4, op: 0.45 });
    b.rect(x, y - h / 2, len, h, { fill: o.fill, op: o.op == null ? 1 : o.op, c: C.ink, w: 1.6, r: 3 });
    if (o.face) b.ellipse(x + len, y, h / 7, h / 2, { fill: C.accent, op: 0.3, c: C.accent, w: 2 });
    b.wire([[xk(n - 1) + 14, y + h / 2 + 2], [xk(n - 1) + 14, y + h / 2 + 34]], { c: X.copper, w: 3.4 });
    for (let k = 0; k < n; k++) b.line(xk(k) - 4, y + h / 2 + 5, xk(k) + 4, y - h / 2 - 5, { c: X.copper, w: o.tw || 5 });
    return [xk(0), xk(n - 1)];
  };

  /* What sets the inductance: turns, area, length and core. */
  A.coilFactors = function () {
    const b = start(700, 262, 'A coil wound on a core, with the four things that set its inductance: the number of turns N, the cross-section area A of the coil, the length l of the winding, and the core material');
    const C = b.C;
    const x = 196;
    const y = 120;
    const ends = coilBody(b, x, y, 300, 64, 12, { fill: X.metal, face: true });
    b.dim(ends[0] - 6, 62, ends[1] + 6, 62);
    b.text((ends[0] + ends[1]) / 2, 34, 'N turns', { sz: 14, b: 1, c: C.analog });
    b.text((ends[0] + ends[1]) / 2, 51, 'twice the turns, four times the inductance', { sz: 12.5, c: C.muted });
    b.dim(ends[0] - 6, 206, ends[1] + 6, 206, { c: C.ink });
    b.text((ends[0] + ends[1]) / 2, 228, 'length l of the winding', { sz: 14, b: 1 });
    b.text((ends[0] + ends[1]) / 2, 245, 'the same turns spread over a longer coil: less inductance', { sz: 12.5, c: C.muted });
    b.line(x + 300 + 12, y, x + 300 + 32, y, { c: C.accent, w: 1.4 });
    b.text(x + 338, y - 12, 'area A', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(x + 338, y + 5, 'a fatter coil holds', { a: 'l', sz: 12.5, c: C.muted });
    b.text(x + 338, y + 21, 'more field: more L', { a: 'l', sz: 12.5, c: C.muted });
    b.text(x - 16, y - 12, 'core', { a: 'r', sz: 14, b: 1 });
    b.text(x - 16, y + 5, 'iron or ferrite gives', { a: 'r', sz: 12.5, c: C.muted });
    b.text(x - 16, y + 21, 'far more L than air', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: 100 turns in one layer on a 1 cm plastic tube, winding 2 cm long. */
  A.airCoil = function () {
    const b = start(640, 232, 'The coil of the example: 100 turns of wire in a single layer on a plastic tube 1 centimeter in diameter, the winding 2 centimeters long');
    const C = b.C;
    const x = 176;
    const y = 112;
    const ends = coilBody(b, x, y, 280, 58, 22, { fill: C.panel, tw: 4.2 });
    b.dim(ends[0] - 6, 58, ends[1] + 6, 58);
    b.text((ends[0] + ends[1]) / 2, 44, '100 turns, in one layer', { sz: 13.5, b: 1, c: C.analog });
    b.dim(ends[0] - 6, 194, ends[1] + 6, 194, { c: C.ink });
    b.text((ends[0] + ends[1]) / 2, 216, 'winding: 2 cm long', { sz: 13.5, b: 1 });
    b.dim(x + 280 + 20, y - 29, x + 280 + 20, y + 29, { c: C.accent });
    b.text(x + 312, y - 3, '1 cm', { a: 'l', sz: 13.5, b: 1, c: C.accent });
    b.text(x + 312, y + 14, 'diameter', { a: 'l', sz: 12.5, c: C.muted });
    b.text(x - 16, y - 3, 'plastic tube:', { a: 'r', sz: 13, b: 1 });
    b.text(x - 16, y + 14, 'not magnetic', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Inductor types and their symbols. */
  A.inductorTypes = function () {
    const b = start(748, 336, 'Four kinds of inductor and the symbols. An air-core coil, a ferrite toroid wound with wire, a laminated iron-core choke and a chip inductor. Symbols: the coil alone for an air core, the coil with two solid lines for an iron core, with two dashed lines for a ferrite core, and with an arrow through it for a variable inductor');
    const C = b.C;
    const name = (x, s1, s2) => {
      b.text(x, 168, s1, { sz: 13, b: 1 });
      b.text(x, 185, s2, { sz: 12, c: C.muted });
    };
    // air core: a helix seen slightly from one end; the half-turns at the back are drawn first, thinner and paler
    const hx = (t) => 58 + 13 * t + 6 * Math.sin(2 * Math.PI * t);
    const hy = (t) => 86 + 27 * Math.cos(2 * Math.PI * t);
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < 12; k++) {
      // half-turn k runs from t = k/2; the even ones (sin >= 0) are at the front
      if ((k % 2 === 0) !== (pass === 1)) continue;
      const seg = [];
      for (let j = 0; j <= 12; j++) seg.push([hx(k / 2 + j / 24), hy(k / 2 + j / 24)]);
      b.wire(seg, pass ? { c: X.copper, w: 4.4 } : { c: X.copper, w: 2.6, op: 0.5 });
    }
    b.wire([[hx(0), hy(0)], [hx(0), 142]], { c: X.copper, w: 3.4 });
    b.wire([[hx(6), hy(6)], [hx(6), 142]], { c: X.copper, w: 3.4 });
    name(100, 'air core', 'nH to tens of µH');
    // ferrite toroid
    const tx = 282;
    const ty = 88;
    b.circle(tx, ty, 29, { c: X.silicon, w: 22 });
    b.circle(tx, ty, 40, { c: C.ink, w: 1.6 });
    b.circle(tx, ty, 18, { c: C.ink, w: 1.6 });
    for (let a = 150; a <= 390; a += 20) {
      const ca = Math.cos((a * Math.PI) / 180);
      const sa = Math.sin((a * Math.PI) / 180);
      b.line(tx + 14 * ca, ty + 14 * sa, tx + 44 * ca, ty + 44 * sa, { c: X.copper, w: 4.4 });
    }
    b.wire([[tx + 44 * Math.cos((150 * Math.PI) / 180), ty + 44 * Math.sin((150 * Math.PI) / 180)], [tx - 44, ty + 50]], { c: X.copper, w: 3.4 });
    b.wire([[tx + 44 * Math.cos((390 * Math.PI) / 180), ty + 44 * Math.sin((390 * Math.PI) / 180)], [tx + 44, ty + 50]], { c: X.copper, w: 3.4 });
    name(tx, 'ferrite toroid', 'µH to tens of mH');
    // laminated iron core
    b.wire([[443, 110], [443, 138]], { c: X.copper, w: 3.4 });
    b.wire([[485, 110], [485, 138]], { c: X.copper, w: 3.4 });
    b.rect(418, 50, 92, 72, { fill: X.metal, c: C.ink, w: 1.6, r: 2 });
    for (let yy = 56; yy < 122; yy += 6) b.line(419, yy, 509, yy, { c: C.bg, w: 1, op: 0.55 });
    b.rect(434, 62, 18, 48, { fill: X.copper, c: C.ink, w: 1.4 });
    b.rect(476, 62, 18, 48, { fill: X.copper, c: C.ink, w: 1.4 });
    name(464, 'laminated iron core', '0.1 H to 10 H');
    // chip
    b.poly([[612, 76], [624, 64], [692, 64], [680, 76]], { fill: C.panel, c: C.ink, w: 1.6 });
    b.poly([[680, 76], [692, 64], [692, 98], [680, 110]], { fill: X.metal, c: C.ink, w: 1.6 });
    b.rect(612, 76, 68, 34, { fill: C.panel, c: C.ink, w: 1.6 });
    b.rect(612, 76, 14, 34, { fill: X.metal, c: C.ink, w: 1.6 });
    b.rect(666, 76, 14, 34, { fill: X.metal, c: C.ink, w: 1.6 });
    name(646, 'chip inductor', 'nH to hundreds of µH');
    // symbols
    b.line(24, 204, 724, 204, { c: C.line, w: 1.2 });
    const sym = (x, s1, s2, core, arrow) => {
      const y = 254;
      b.coil(x - 52, y, x + 52, y, { n: 4, r: 8, core });
      b.term(x - 52, y);
      b.term(x + 52, y);
      if (arrow) b.arrow(x - 26, y + 16, x + 28, y - 26, { c: C.accent, w: 2, head: 8 });
      b.text(x, 296, s1, { sz: 13, b: 1 });
      b.text(x, 313, s2, { sz: 12, c: C.muted });
    };
    sym(100, 'air core', 'the coil alone');
    sym(282, 'iron core', 'two solid lines', 'iron');
    sym(464, 'ferrite core', 'two dashed lines', 'ferrite');
    sym(646, 'variable', 'the arrow: adjustable', null, true);
    return b.svg();
  };

  /* Inductors in series and in parallel: the lesson's 10 mH and 40 mH. */
  A.seriesParallelL = function () {
    const b = start(748, 246, 'Left: a 10 millihenry and a 40 millihenry inductor in series act as one 50 millihenry inductor. Right: the same two in parallel act as one 8 millihenry inductor');
    const C = b.C;
    b.panel(8, 8, 362, 230, 'Series: the inductances add');
    b.coil(36, 104, 126, 104);
    b.coil(126, 104, 216, 104);
    b.term(36, 104);
    b.term(216, 104);
    b.text(81, 80, 'L_1', { sz: 14, b: 1 });
    b.text(81, 130, '10 mH', { sz: 12.5, c: C.muted });
    b.text(171, 80, 'L_2', { sz: 14, b: 1 });
    b.text(171, 130, '40 mH', { sz: 12.5, c: C.muted });
    b.arrow(232, 104, 256, 104, { c: C.muted, head: 8 });
    b.coil(270, 104, 350, 104, { c: C.accent });
    b.term(270, 104);
    b.term(350, 104);
    b.text(310, 130, '50 mH', { sz: 14, b: 1, c: C.accent });
    b.text(189, 178, 'the same changing current in both: their back-emfs add', { sz: 12.5, c: C.muted });
    b.text(189, 214, 'L_T = 10 + 40 = 50 mH', { sz: 13.5, b: 1 });

    b.panel(378, 8, 362, 230, 'Parallel: less than the smallest');
    b.wire([[402, 104], [424, 104]]);
    b.wire([[424, 104], [424, 76], [444, 76]]);
    b.wire([[424, 104], [424, 132], [444, 132]]);
    b.coil(444, 76, 544, 76);
    b.coil(444, 132, 544, 132, { flip: true });
    b.wire([[544, 76], [564, 76], [564, 132], [544, 132]]);
    b.wire([[564, 104], [586, 104]]);
    b.dot(424, 104);
    b.dot(564, 104);
    b.term(402, 104);
    b.term(586, 104);
    b.text(494, 56, 'L_1 = 10 mH', { sz: 13, b: 1 });
    b.text(494, 160, 'L_2 = 40 mH', { sz: 13, b: 1 });
    b.arrow(602, 104, 626, 104, { c: C.muted, head: 8 });
    b.coil(640, 104, 720, 104, { c: C.accent });
    b.term(640, 104);
    b.term(720, 104);
    b.text(680, 130, '8 mH', { sz: 14, b: 1, c: C.accent });
    b.text(559, 190, 'the current divides between the two coils', { sz: 12.5, c: C.muted });
    b.text(559, 214, 'L_T = (10 × 40) / (10 + 40) = 8 mH', { sz: 13.5, b: 1 });
    return b.svg();
  };

  /* Energy against current for a 100 mH inductor. */
  A.energyParabola = function () {
    const b = start(660, 306, 'Energy stored in a 100 millihenry inductor against its current: a curve that steepens, 50 millijoules at 1 amp and 200 millijoules at 2 amps');
    const C = b.C;
    const P = b.plot({ x: 92, y: 38, w: 360, h: 212, x0: 0, x1: 2.3, y0: 0, y1: 265 });
    P.xticks([0, 0.5, 1, 1.5, 2], (v) => (v === 2 ? '2 A' : String(v)));
    P.yticks([0, 50, 100, 150, 200, 250], (v) => (v === 250 ? '250 mJ' : String(v)));
    P.axes();
    [[1, 50], [2, 200]].forEach((m) => {
      b.guide(P.X(m[0]), P.Y(0), P.X(m[0]), P.Y(m[1]));
      b.guide(P.X(0), P.Y(m[1]), P.X(m[0]), P.Y(m[1]));
    });
    P.curve((i) => 50 * i * i, 0, 2.3, { w: 2.6 });
    b.dot(P.X(1), P.Y(50), { r: 4.5, c: C.accent });
    b.dot(P.X(2), P.Y(200), { r: 4.5, c: C.accent });
    b.text(P.X(1) + 10, P.Y(50) + 17, '50 mJ at 1 A', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(P.X(2) - 10, P.Y(200) - 9, '200 mJ at 2 A', { a: 'r', sz: 13, b: 1, c: C.accent });
    b.text(92, 24, 'energy in the field, W', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(1.15), 298, 'current through the coil, I', { sz: 12.5, c: C.muted });
    const tx = 478;
    b.text(tx, 70, 'L = 100 mH', { a: 'l', sz: 14, b: 1 });
    b.text(tx, 98, 'W = ½ L I²', { a: 'l', sz: 14, b: 1, c: C.accent });
    b.text(tx, 132, 'twice the current,', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 149, 'four times the energy', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* Worked example: 0.5 H and 25 Ω switched onto 10 V. */
  A.rlExample = function (solved) {
    if (!solved) {
      const b = start(560, 226, 'A 10 volt source, a switch that closes at time zero, 25 ohms of total resistance and a 0.5 henry inductor in one loop');
      const C = b.C;
      b.wire([[120, 100], [120, 56], [140, 56]]);
      b.sw(140, 56, 216, 56, { open: true });
      b.res(216, 56, 340, 56);
      b.wire([[340, 56], [370, 56]]);
      b.coil(370, 56, 370, 186, { c: C.accent, wire: C.ink });
      b.wire([[370, 186], [120, 186], [120, 148]]);
      b.bat(120, 96, 120, 152, { plusSide: 1 });
      b.text(94, 121, 'V', { a: 'r', sz: 14, b: 1 });
      b.text(94, 138, '10 V', { a: 'r', sz: 12.5, c: C.muted });
      b.text(178, 86, 'closes at t = 0', { sz: 12.5, c: C.muted });
      b.text(278, 36, 'R = 25 Ω in all', { sz: 13.5, b: 1 });
      b.text(392, 126, 'L = 0.5 H', { a: 'l', sz: 13.5, b: 1 });
      return b.svg();
    }
    const b = start(660, 300, 'The current of the example against time, rising toward 0.4 amps with a time constant of 20 milliseconds: 0.253 amps after one time constant and 0.397 amps after 100 milliseconds, five time constants; the field then stores 40 millijoules');
    const C = b.C;
    const P = expPlot(b, { x: 84, y: 30, w: 500, h: 216, x0: 0, x1: 130, y0: 0, y1: 0.44 }, (t) => 0.4 * (1 - Math.exp(-t / 20)), [
      [20, 0.4 * (1 - Math.exp(-1)), 'after 1τ = 20 ms: 0.253 A', 11, 16],
      [100, 0.4 * (1 - Math.exp(-5)), '0.397 A at 100 ms = 5τ', -10, 26, 'r'],
    ], { xt: [0, 20, 40, 60, 80, 100, 120], xf: (v) => (v === 120 ? '120 ms' : String(v)), yt: [0, 0.1, 0.2, 0.3, 0.4], yf: (v) => (v === 0.4 ? '0.4 A' : String(v)), level: 0.4, levelText: 'V/R = 0.4 A' });
    b.text(P.X(60), P.Y(0) - 30, 'energy in the field at the end:', { sz: 12.5, c: C.muted });
    b.text(P.X(60), P.Y(0) - 12, '½ × 0.5 H × (0.4 A)² = 40 mJ', { sz: 12.5, b: 1 });
    b.text(84, 18, 'current i', { a: 'l', sz: 12.5, c: C.muted });
    b.text(P.X(65), 292, 'time since the switch closed', { sz: 12.5, c: C.muted });
    return b.svg();
  };

  /* The inductive kick and the flyback diode. */
  A.kick = function () {
    const b = start(748, 318, 'A coil switched from a 12 volt supply, in three situations. No diode, switch opening: the current has nowhere to go, the coil voltage rises to thousands of volts with its lower end positive, and the switch arcs. With a diode across the coil and the switch closed: the diode is reverse-biased and carries nothing. With the diode and the switch opening: the coil current circulates through the diode and dies away, and there is no spark');
    const C = b.C;
    const draw = (k, title, o) => {
      const x0 = 8 + k * 247;
      b.panel(x0, 8, 238, 302, title);
      const xt = x0 + 24;
      const xk = x0 + 70;
      const xd = x0 + 136;
      b.wire([[xt, 76], [o.diode ? xd : xk, 76]]);
      b.term(xt, 76);
      b.text(xt + 2, 62, '+12 V', { a: 'l', sz: 12.5, b: 1 });
      b.coil(xk, 76, xk, 156, { c: C.accent, wire: C.ink, flip: true });
      b.sw(xk, 156, xk, 214, { open: o.open });
      b.wire([[xk, 214], [xk, 238]]);
      b.gnd(xk, 238);
      if (o.diode) {
        b.wire([[xk, 156], [xd, 156]]);
        b.diode(xd, 156, xd, 76, { c: o.open ? C.analog : C.muted, wire: C.ink });
        b.dot(xk, 76);
        b.dot(xk, 156);
      }
      if (o.signs) {
        b.text(xk - 18, 96, '−', { sz: 17, b: 1, c: C.neg });
        b.text(xk - 18, 146, '+', { sz: 17, b: 1, c: C.pos });
      }
      if (o.spark) {
        const sx = xk + 12;
        const sy = 192;
        const star = [];
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6;
          const r = j % 2 ? 5 : 12;
          star.push([sx + r * Math.cos(a), sy + r * Math.sin(a)]);
        }
        b.poly(star, { fill: X.glow, c: C.warn, w: 1.4 });
      }
      (o.flows || []).forEach((f) => b.flow(f[0] + x0, f[1], f[2], f[3]));
      (o.texts || []).forEach((t) => b.text(x0 + t[0], t[1], t[2], { a: 'l', sz: t[4] || 12.5, b: t[3] ? 1 : 0, c: t[3] || C.muted }));
      b.text(x0 + 119, 280, o.n1, { sz: 12, c: C.muted });
      b.text(x0 + 119, 297, o.n2, { sz: 12, c: C.muted });
    };
    draw(0, 'No diode: the switch opens', {
      open: true, signs: true, spark: true,
      texts: [[92, 106, 'v_L = L Δi/Δt', C.accent, 13.5], [92, 126, 'Δt is tiny, so v_L is'], [92, 143, 'thousands of volts'], [98, 196, 'the gap arcs over', C.warn]],
      n1: 'the current has nowhere to go, so', n2: 'the voltage soars until the gap arcs',
    });
    draw(1, 'With a diode: switch closed', {
      diode: true, flows: [[48, 76, 1, 0], [70, 225, 0, 1]],
      texts: [[152, 106, 'reverse-'], [152, 123, 'biased:'], [152, 140, 'no current']],
      n1: 'normal running: the current flows', n2: 'through the coil and the switch',
    });
    draw(2, 'With a diode: the switch opens', {
      diode: true, open: true, signs: true, flows: [[103, 156, 1, 0], [103, 76, -1, 0]],
      texts: [[152, 106, 'conducts:', C.analog], [152, 123, 'the current', C.analog], [152, 140, 'goes around', C.analog]],
      n1: 'the current circulates through the', n2: 'diode and dies away: no spark',
    });
    return b.svg();
  };
})();
