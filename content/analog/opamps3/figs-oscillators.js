/* Op-amp circuits III — figures of the lesson "Oscillators", under EL.oa3Figs (builder: EL.oa3Kit.fig).
 * Every waveform and curve is computed from the formula of the circuit it belongs to.
 */
(function () {
  'use strict';
  const K = EL.oa3Kit;
  const F = (EL.oa3Figs = EL.oa3Figs || {});
  const deg = (r) => (r * 180) / Math.PI;
  const key = (b, x, y, text, q) => {
    b.line(x, y - 4, x + 26, y - 4, { c: q.c, w: q.w || 2.5, dash: q.dash });
    b.text(x + 34, y, text, { a: 'l', sz: 12, b: 0, c: q.tc || b.C.ink });
  };

  /* ------------------------------------------------------------------ the loop and the two conditions */
  F.oscLoop = function () {
    const b = K.fig(660, 262, 'An oscillator: an amplifier of gain A whose output returns to its own input through a feedback network of gain beta; around the loop the gain must be 1 and the phase 0 or 360 degrees');
    const C = b.C;
    const xL = 150, xR = 500, yT = 70, yB = 196;
    b.wire([[362, yT], [xR, yT], [xR, yB], [382, yB]]);
    b.wire([[270, yB], [xL, yB], [xL, yT], [292, yT]]);
    b.poly([[292, yT - 32], [292, yT + 32], [362, yT]], { fill: C.panel, c: C.ink, w: 2.2 });
    b.text(316, yT + 6, 'A', { sz: 17 });
    b.rect(270, yB - 24, 112, 48, { c: C.field, fill: C.panel, r: 8, w: 2.2 });
    b.text(326, yB + 6, 'β', { sz: 17, c: C.field });
    [[430, yT, 1, 0], [xR, 136, 0, 1], [440, yB, -1, 0], [210, yB, -1, 0], [xL, 130, 0, -1], [222, yT, 1, 0]].forEach((a) => b.arrow(a[0] - a[2] * 9, a[1] - a[3] * 9, a[0] + a[2] * 8, a[1] + a[3] * 8, { c: C.accent, head: 9 }));
    b.dot(xR, yT);
    b.arrow(xR, yT, 592, yT, { c: C.wire });
    b.text(598, yT + 5, 'output', { a: 'l', sz: 13 });
    b.text(326, yT - 42, 'amplifier: gain A', { sz: 12.5, b: 0, c: C.muted });
    b.text(326, yB + 44, 'frequency-selective network: gain β', { sz: 12.5, b: 0, c: C.field });
    b.lines(326, 122, ['once around the loop the signal must return', 'the same size:  |Aβ| = 1', 'and in step:  phase 0° (or 360°)'], { sz: 12.5, c: C.accent, lh: 17 });
    b.lines(136, 118, ['no input signal:', 'it starts from', 'its own noise'], { a: 'r', sz: 12.5, b: 0, c: C.muted, lh: 16 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ loop gain below, at and above 1 */
  F.loopGain = function () {
    const b = K.fig(744, 388, 'Three waveforms: with a loop gain of 0.9 the oscillation dies away, with exactly 1 it keeps its size, with 1.1 it grows from a small start until the amplitude limit holds it');
    const C = b.C;
    const N = 30;
    const rows = [
      { g: 0.9, a0: 1, c: C.bad, t: ['A\u03b2 = 0.9', 'each trip around the', 'loop returns 90 %:', 'it dies away'] },
      { g: 1, a0: 0.55, c: C.good, t: ['A\u03b2 = 1', 'it returns exactly as', 'it left: the size', 'stays as it is'] },
      { g: 1.1, a0: 0.1, c: C.accent, t: ['A\u03b2 = 1.1', 'it grows 10 % each', 'cycle, until something', 'limits the amplitude'] },
    ];
    rows.forEach((r, i) => {
      const y = 14 + i * 114;
      const P = b.plot({ x: 176, y, w: 550, h: 96, x0: 0, x1: N, y0: -1.3, y1: 1.3 });
      b.rect(176, y, 550, 96, { c: C.line, w: 1.2, fill: C.panel, r: 4 });
      b.line(176, P.Y(0), 726, P.Y(0), { c: C.muted, w: 1.2 });
      const env = (t) => Math.min(1, r.a0 * Math.pow(r.g, t));
      if (i === 2) {
        P.h(1, { c: C.muted });
        P.h(-1, { c: C.muted });
        b.text(184, P.Y(1) + 15, 'amplitude limit', { a: 'l', sz: 12, b: 0, c: C.muted, halo: 1 });
        P.curve(env, { c: C.muted, w: 1.4, dash: '3 3' });
      }
      P.curve((t) => env(t) * Math.sin(2 * Math.PI * t), { c: r.c, w: 2, n: 1500 });
      b.text(14, y + 22, r.t[0], { a: 'l', sz: 14, c: r.c });
      b.lines(14, y + 42, r.t.slice(1), { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 16 });
      if (i === 2) {
        P.xt([0, 10, 20, 30], (v) => String(v), { grid: false });
        b.text(726, y + 96 + 34, 'time, in cycles', { a: 'r', sz: 12.5 });
        b.text(184, P.Y(-1) - 7, 'starts small', { a: 'l', sz: 12, b: 0, c: C.muted, halo: 1 });
      }
    });
    return b.svg();
  };

  /* ------------------------------------------------------------------ Wien-bridge oscillator */
  /* 400 × 286 at (ox, oy); lab: {R, C, Ri, Rf} = [value, valueColor]; o.diodes: R_f in two parts with a limiter */
  function wien(b, ox, oy, lab, o) {
    const C = b.C;
    o = o || {};
    const L = lab || {};
    const v = (k) => (L[k] ? L[k][0] : '');
    const vc = (k) => (L[k] ? L[k][1] : null);
    const X = (q) => ox + q, Y = (q) => oy + q;
    const A = b.oa(X(230), Y(116));
    const xn = X(204), xo = X(332), yT = Y(52), yN = Y(206);
    b.wire([A.inv, [xn, A.inv[1]], [xn, yT]]);
    if (o.diodes) {
      const xm = X(262);
      b.res(xn, yT, xm, yT, { len: 40 });
      b.res(xm, yT, xo, yT, { len: 40 });
      b.wire([[xm, yT], [xm, yT - 52]]);
      b.wire([[xo, yT], [xo, yT - 52]]);
      b.dio(xm, yT - 26, xo, yT - 26, { c: C.analog });
      b.dio(xo, yT - 52, xm, yT - 52, { c: C.analog });
      b.dot(xm, yT);
      b.dot(xm, yT - 26);
      b.dot(xo, yT - 26);
    } else b.res(xn, yT, xo, yT);
    b.wire([[xo, yT], [xo, yN]]);
    b.wire([A.out, [X(366), A.out[1]]]);
    b.term(X(372), A.out[1]);
    b.text(X(372), A.out[1] - 13, 'out', { sz: 12.5, c: C.muted });
    b.res(X(112), A.inv[1], xn, A.inv[1]);
    b.wire([[X(112), A.inv[1]], [X(100), A.inv[1]]]);
    b.gnd(X(100), A.inv[1]);
    // the lead-lag network (accent): series R and C from the output, parallel R and C to ground
    const xP = X(196);
    b.res(xo, yN, X(268), yN, { c: C.accent, len: 40 });
    b.cap(X(268), yN, xP, yN, { c: C.accent });
    b.wire([[xP, yN], [xP, A.non[1]], A.non]);
    b.res(xP, yN, xP, yN + 52, { c: C.accent, len: 40 });
    b.wire([[xP, yN], [X(146), yN]]);
    b.cap(X(146), yN, X(146), yN + 52, { c: C.accent });
    b.wire([[X(146), yN + 52], [xP, yN + 52]]);
    b.gnd(X(171), yN + 52);
    [[xn, A.inv[1]], [xo, A.out[1]], [xP, yN], [X(171), yN + 52]].forEach((p) => b.dot(p[0], p[1]));
    b.named(X(158), A.inv[1] - 14, 'R_{i}', v('Ri'), { vc: vc('Ri') });
    if (o.diodes) {
      b.named(X(232), yT - 15, 'R_{f}');
      b.text(X(196), yT - 34, v('Rf'), { sz: 12, b: 0, c: vc('Rf') || C.muted, a: 'r' });
    } else b.named((xn + xo) / 2, yT - 14, 'R_{f}', v('Rf'), { vc: vc('Rf') });
    b.named(X(300), yN + 26, 'R', v('R'), { c: C.accent, vc: vc('R') });
    b.named(X(234), yN - 19, 'C', v('C'), { c: C.accent, vc: vc('C') });
    b.named(xP + 16, yN + 26, 'R', v('R'), { a: 'l', c: C.accent, vc: vc('R') });
    b.named(X(130), yN + 26, 'C', v('C'), { a: 'r', c: C.accent, vc: vc('C') });
  }
  F.wien = function () {
    const b = K.fig(640, 290, 'Wien-bridge oscillator: a non-inverting amplifier with Rf and Ri, and a lead-lag network of a series RC and a parallel RC from the output to the plus input');
    const C = b.C;
    wien(b, 0, 0);
    b.lines(408, 60, ['negative feedback:', 'R_{f} and R_{i} set the', 'gain, 1 + R_{f}/R_{i} = 3'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    b.lines(408, 196, ['positive feedback:', 'the lead-lag network', 'returns 1/3 of the output,', 'in phase, at f_{r} = 1/(2πRC)'], { a: 'l', sz: 12.5, c: C.accent, lh: 17 });
    return b.svg();
  };
  F.wienGiven = function () {
    const b = K.fig(640, 290, 'The Wien-bridge oscillator of the example: 10 kilohms and 10 nanofarads in the network, Ri of 10 kilohms, Rf to be found');
    const C = b.C;
    wien(b, 0, 0, { R: ['10 kΩ'], C: ['10 nF'], Ri: ['10 kΩ'], Rf: ['= ?', C.accent] });
    b.lines(418, 150, ['find f_{r} and the', 'smallest R_{f} that', 'keeps it oscillating'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    return b.svg();
  };
  F.wienSolved = function () {
    const b = K.fig(660, 330, 'The example oscillator as built: Rf of 22 kilohms in two parts with a pair of diodes across one part, oscillating at 1.59 kilohertz');
    const C = b.C;
    wien(b, 0, 40, { R: ['10 kΩ'], C: ['10 nF'], Ri: ['10 kΩ'], Rf: ['22 kΩ in all', C.accent] }, { diodes: true });
    b.lines(408, 44, ['small signal: gain', '1 + 22/10 = 3.2, so it starts'], { a: 'l', sz: 12.5, c: C.accent, lh: 17 });
    b.lines(408, 88, ['at a few volts the diodes', 'conduct and bypass part of', 'R_{f}: the gain eases down to 3'], { a: 'l', sz: 12.5, c: C.analog, lh: 17 });
    b.lines(408, 246, ['f_{r} = 1/(2π × 10 kΩ × 10 nF)', '= 1.59 kHz'], { a: 'l', sz: 12.5, c: C.accent, lh: 17 });
    return b.svg();
  };

  /* the lead-lag network alone: gain and phase against frequency, beta = 1/(3 + j(x − 1/x)), x = f/f_r */
  F.leadLag = function () {
    const b = K.fig(744, 330, 'The lead-lag network of the Wien bridge and its response: the gain peaks at one third and the phase passes through zero at the frequency 1 over 2 pi RC');
    const C = b.C;
    // the network
    b.panel(0, 0, 250, 330, 'The lead-lag network');
    b.term(26, 96);
    b.lines(18, 52, ['from the', 'output'], { a: 'l', sz: 12, b: 0, c: C.muted, lh: 14 });
    b.res(32, 96, 92, 96, { c: C.accent, len: 40 });
    b.cap(92, 96, 138, 96, { c: C.accent });
    b.wire([[138, 96], [222, 96]]);
    b.term(228, 96);
    b.lines(232, 52, ['to the', '+ input'], { a: 'r', sz: 12, b: 0, c: C.muted, lh: 14 });
    b.res(150, 96, 150, 156, { c: C.accent, len: 40 });
    b.cap(196, 96, 196, 156, { c: C.accent });
    b.wire([[150, 156], [196, 156]]);
    b.gnd(173, 156);
    [[150, 96], [196, 96], [173, 156]].forEach((p) => b.dot(p[0], p[1]));
    b.named(62, 122, 'R', '', { c: C.accent });
    b.named(106, 126, 'C', '', { c: C.accent });
    b.named(166, 134, 'R', '', { a: 'l', c: C.accent });
    b.named(212, 132, 'C', '', { a: 'l', c: C.accent });
    b.lines(16, 214, ['low f: the series C blocks,', 'the output leads', 'high f: the parallel C shorts', 'it, the output lags', 'at f_{r}: no shift at all'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    const mag = (x) => 1 / Math.hypot(3, x - 1 / x);
    const ph = (x) => -deg(Math.atan((x - 1 / x) / 3));
    const tick = (v) => (v === 1 ? 'f_{r}' : v + ' f_{r}');
    b.text(318, 24, 'Gain β of the network', { a: 'l', sz: 13.5 });
    const G = b.plot({ x: 328, y: 40, w: 398, h: 96, x0: 0.01, x1: 100, y0: 0, y1: 0.4, logx: true });
    G.frame().xt([0.01, 0.1, 1, 10, 100], () => '').yt([0, 0.1, 0.2, 0.3], (v) => (v ? String(v) : '0'));
    G.v(1);
    G.curve(mag, { n: 300 });
    G.mark(1, 1 / 3);
    b.text(G.X(1) + 10, G.Y(1 / 3) - 3, '1/3 at f_{r}', { a: 'l', sz: 12.5, c: C.accent });
    b.text(318, 172, 'Phase shift of the network', { a: 'l', sz: 13.5 });
    const P = b.plot({ x: 328, y: 188, w: 398, h: 96, x0: 0.01, x1: 100, y0: -90, y1: 90, logx: true });
    P.frame({ zero: true }).xt([0.01, 0.1, 1, 10, 100], tick).yt([90, 0, -90], (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '°');
    P.v(1);
    P.curve(ph, { n: 300 });
    P.mark(1, 0);
    b.text(P.X(1) + 10, P.Y(0) - 8, '0° at f_{r}', { a: 'l', sz: 12.5, c: C.accent, halo: 1 });
    b.text(P.X(0.012), P.Y(40) + 4, 'leads', { a: 'l', sz: 12.5, b: 0, c: C.muted });
    b.text(P.X(80), P.Y(-40) + 4, 'lags', { a: 'r', sz: 12.5, b: 0, c: C.muted });
    b.text(726, 188 + 96 + 35, 'frequency', { a: 'r', sz: 12.5 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ RC phase-shift oscillator */
  F.phaseShift = function () {
    const b = K.fig(744, 262, 'RC phase-shift oscillator: three capacitor-resistor sections feed an inverting amplifier; the phase lead of the three sections is 180 degrees at one frequency');
    const C = b.C;
    const A = b.oa(300, 112);
    const yI = A.inv[1], xn = 274, xo = 400, yT = 48, yB = 200, xs = 30;
    b.wire([A.non, [286, A.non[1]], [286, A.non[1] + 10]]);
    b.gnd(286, A.non[1] + 10);
    b.wire([A.inv, [xn, yI], [xn, yT]]);
    b.res(xn, yT, xo, yT);
    b.wire([[xo, yT], [xo, yB], [xs, yB], [xs, yI]]);
    b.wire([A.out, [424, A.out[1]]]);
    b.term(430, A.out[1]);
    b.text(430, A.out[1] - 13, 'out', { sz: 12.5, c: C.muted });
    const xc = [xs, 94, 158, 222];
    for (let i = 0; i < 3; i++) {
      b.cap(xc[i], yI, xc[i + 1], yI, { c: C.accent });
      b.named((xc[i] + xc[i + 1]) / 2, yI - 19, 'C', '', { c: C.accent });
      if (i < 2) {
        b.res(xc[i + 1], yI, xc[i + 1], yI + 54, { c: C.accent, len: 40 });
        b.gnd(xc[i + 1], yI + 54);
        b.named(xc[i + 1] + 15, yI + 32, 'R', '', { a: 'l', c: C.accent });
        b.dot(xc[i + 1], yI);
      }
    }
    b.res(222, yI, xn, yI, { c: C.accent, len: 40 });
    b.named(248, yI - 14, 'R', '', { c: C.accent });
    b.dot(xn, yI);
    b.dot(xo, A.out[1]);
    b.named((xn + xo) / 2, yT - 14, 'R_{f}', '= 29R');
    b.lines(349, 166, ['amplifier:', '180°, gain 29'], { sz: 12.5, b: 0, c: C.muted, lh: 16 });
    b.lines(30, 228, ['three RC sections (blue): another 180° at f_{r} = 1/(2π√6·RC),', 'where they pass only 1/29 of the signal'], { a: 'l', sz: 12.5, c: C.accent, lh: 17 });
    // phase lead of the ladder: beta = 1 / (1 − 5a² − j(6a − a³)), a = 1/(ωRC) = √6 / x with x = f / f_r
    const lead = (x) => {
      const a = Math.sqrt(6) / x;
      const p = deg(Math.atan2(6 * a - a * a * a, 1 - 5 * a * a));
      return p < 0 ? p + 360 : p;
    };
    b.text(486, 24, 'Phase lead of the three sections', { a: 'l', sz: 13.5 });
    const P = b.plot({ x: 508, y: 42, w: 218, h: 150, x0: 0.1, x1: 10, y0: 0, y1: 270, logx: true });
    P.frame().xt([0.1, 1, 10], (v) => (v === 1 ? 'f_{r}' : v + ' f_{r}')).yt([0, 90, 180, 270], (v) => v + '°').xl('frequency');
    P.h(180, { to: 1 });
    P.v(1, { from: 0, to: 180 });
    P.curve(lead, { n: 300 });
    P.mark(1, 180);
    b.text(P.X(1) + 10, P.Y(180) - 6, '180° at f_{r}', { a: 'l', sz: 12.5, c: C.accent });
    return b.svg();
  };

  /* ------------------------------------------------------------------ LC and crystal oscillators */
  /* inverting amplifier with a three-part network; 240 × h panel at (ox, oy). kind: colpitts | hartley | crystal */
  function tank(b, ox, oy, kind, lab) {
    const C = b.C;
    const L = lab || {};
    const X = (q) => ox + q, Y = (q) => oy + q;
    const yA = Y(78), yN = Y(150), xI = X(46), xO = X(194);
    b.wire([[xI, yN], [xI, yA], [X(90), yA]]);
    b.poly([[X(90), yA - 26], [X(90), yA + 26], [X(142), yA]], { fill: C.panel, c: C.ink, w: 2.2 });
    b.circle(X(148), yA, 5, { fill: C.bg, c: C.ink, w: 2 });
    b.wire([[X(153), yA], [X(214), yA]]);
    b.wire([[xO, yA], [xO, yN]]);
    b.dot(xO, yA);
    b.term(X(220), yA);
    b.text(X(220), yA - 13, 'out', { sz: 12.5, c: C.muted });
    b.text(X(116), yA - 34, 'inverting amplifier', { sz: 12, b: 0, c: C.muted });
    const q = { c: C.accent };
    if (kind === 'hartley') {
      b.cap(xI, yN, xO, yN, q);
      b.coil(xI, yN, xI, yN + 56, { c: C.accent, flip: true });
      b.coil(xO, yN, xO, yN + 56, { c: C.accent });
      b.named(X(120), yN - 19, 'C', L.C, q);
      b.named(xI + 18, yN + 32, 'L_{2}', L.L2, { a: 'l', c: C.accent });
      b.named(xO - 18, yN + 32, 'L_{1}', L.L1, { a: 'r', c: C.accent });
    } else {
      if (kind === 'crystal') b.xtal(xI, yN, xO, yN, q);
      else b.coil(xI, yN, xO, yN, q);
      b.cap(xI, yN, xI, yN + 56, q);
      b.cap(xO, yN, xO, yN + 56, q);
      b.named(X(120), yN - (kind === 'crystal' ? 22 : 17), kind === 'crystal' ? 'crystal' : 'L', L.L, q);
      b.named(xI + 20, yN + 32, 'C_{2}', L.C2, { a: 'l', c: C.accent });
      b.named(xO - 20, yN + 32, 'C_{1}', L.C1, { a: 'r', c: C.accent });
    }
    b.gnd(xI, yN + 56);
    b.gnd(xO, yN + 56);
    b.dot(xI, yN);
    b.dot(xO, yN);
  }
  F.lcOscillators = function () {
    const b = K.fig(744, 296, 'Colpitts, Hartley and crystal oscillators drawn the same way: an inverting amplifier with a three-part resonant network; Colpitts uses a coil and two capacitors, Hartley a capacitor and two coils, the crystal oscillator a quartz crystal in place of the coil');
    const C = b.C;
    const kinds = [
      ['colpitts', 'Colpitts: capacitive divider', ['f_{r} = 1/(2π√(L·C_{T}))', 'C_{T} = C_{1}C_{2}/(C_{1} + C_{2})']],
      ['hartley', 'Hartley: tapped coil', ['f_{r} = 1/(2π√(L_{T}·C))', 'L_{T} = L_{1} + L_{2}']],
      ['crystal', 'Crystal instead of the coil', ['f_{r}: the crystal’s own', 'frequency, very stable']],
    ];
    kinds.forEach((k, i) => {
      const ox = i * 252;
      b.panel(ox, 0, 240, 296, k[1]);
      tank(b, ox, 6, k[0]);
      b.lines(ox + 120, 262, k[2], { sz: 12.5, c: C.accent, lh: 17 });
    });
    return b.svg();
  };
  F.colpitts = function (solved) {
    const b = K.fig(560, 262, solved ? 'The Colpitts oscillator of the example: the two capacitors in series make 0.909 nanofarads across the 47 microhenry coil, which resonates at about 770 kilohertz' : 'The Colpitts oscillator of the example: a 47 microhenry coil with 1 nanofarad and 10 nanofarad capacitors');
    const C = b.C;
    tank(b, 20, 0, 'colpitts', { L: '47 µH', C1: '1 nF', C2: '10 nF' });
    if (solved) {
      b.lines(300, 84, ['around the tank the two', 'capacitors are in series:'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
      b.text(300, 126, 'C_{T} = (1 × 10)/(1 + 10) nF = 0.909 nF', { a: 'l', sz: 12.5, c: C.accent });
      b.text(300, 160, 'f_{r} = 1/(2π√(47 µH × 0.909 nF))', { a: 'l', sz: 12.5, c: C.accent });
      b.text(300, 180, '≈ 770 kHz', { a: 'l', sz: 12.5, c: C.accent });
    } else b.lines(300, 120, ['the coil and the two', 'capacitors set the frequency:', 'f_{r} = ?'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ op-amp astable */
  /* 372 × 276 at (ox, oy); lab: {R, C, R1, R2} values; o.duty: two diode-steered paths in place of R */
  function astable(b, ox, oy, lab, o) {
    const C = b.C;
    o = o || {};
    const L = lab || {};
    const X = (q) => ox + q, Y = (q) => oy + q;
    const A = b.oa(X(190), Y(120));
    const xc = X(120), xo = X(296), yT = Y(52), yP = Y(196), xp = X(170);
    b.wire([A.inv, [xc, A.inv[1]], [xc, yT]]);
    if (o.duty) {
      b.wire([[xc, yT], [xc, yT - 40]]);
      b.wire([[xo, yT], [xo, yT - 40]]);
      b.res(xc, yT, X(232), yT, { c: C.accent, len: 44 });
      b.dio(xo, yT, X(232), yT, { c: C.accent });
      b.res(xc, yT - 40, X(232), yT - 40, { c: C.analog, len: 44 });
      b.dio(X(232), yT - 40, xo, yT - 40, { c: C.analog });
      b.dot(xc, yT);
      b.dot(xo, yT);
      b.named(X(176), yT - 13, 'R_{a}', '', { c: C.accent });
      b.named(X(176), yT - 53, 'R_{b}', '', { c: C.analog });
    } else {
      b.res(xc, yT, xo, yT, { c: C.accent });
      b.named((xc + xo) / 2, yT - 14, 'R', L.R, { c: C.accent });
    }
    b.wire([[xo, yT], [xo, yP]]);
    b.cap(xc, A.inv[1], xc, A.inv[1] + 56, { c: C.accent });
    b.gnd(xc, A.inv[1] + 56);
    b.named(xc - 20, A.inv[1] + 26, 'C', L.C, { a: 'r', c: C.accent });
    b.res(xo, yP, xp, yP, { len: 44 });
    b.wire([[xp, yP], [xp, A.non[1]], A.non]);
    b.res(xp, yP, xp, yP + 54, { len: 40 });
    b.gnd(xp, yP + 54);
    b.named((xo + xp) / 2, yP - 14, 'R_{1}', L.R1);
    b.named(xp + 15, yP + 30, 'R_{2}', L.R2, { a: 'l' });
    b.wire([A.out, [X(334), A.out[1]]]);
    b.term(X(340), A.out[1]);
    b.text(X(340), A.out[1] - 13, 'out', { sz: 12.5, c: C.muted });
    [[xc, A.inv[1]], [xo, A.out[1]], [xp, yP]].forEach((p) => b.dot(p[0], p[1]));
  }
  F.astable = function () {
    const b = K.fig(640, 280, 'Op-amp astable multivibrator: R from the output charges C on the minus input; R1 and R2 feed a fraction of the output back to the plus input');
    const C = b.C;
    astable(b, 0, 0);
    b.lines(376, 64, ['timing: R charges C', 'toward the output voltage'], { a: 'l', sz: 12.5, c: C.accent, lh: 17 });
    b.lines(376, 190, ['thresholds: R_{1} and R_{2} put', 'β·v_{out} on the + input,', 'β = R_{2}/(R_{1} + R_{2}).', 'The output flips when v_{C}', 'reaches it.'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    return b.svg();
  };
  F.astableGiven = function () {
    const b = K.fig(640, 280, 'The astable of the example: R of 10 kilohms, C of 100 nanofarads, R1 and R2 of 10 kilohms, output swinging to plus and minus 13 volts');
    const C = b.C;
    astable(b, 0, 0, { R: '10 kΩ', C: '100 nF', R1: '10 kΩ', R2: '10 kΩ' });
    b.lines(376, 110, ['the output swings', 'to +13 V and −13 V'], { a: 'l', sz: 12.5, c: C.ink, lh: 17 });
    b.lines(376, 160, ['thresholds, T and f = ?'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    return b.svg();
  };
  /* waveforms of the example, from v_C(t) = V_target − (V_target − V_start)·e^(−t/RC) */
  F.astableSolved = function () {
    const b = K.fig(720, 316, 'Waveforms of the example astable: the output is a square wave of plus and minus 13 volts; the capacitor voltage runs exponentially between the thresholds of plus and minus 6.5 volts; the period is 2.20 milliseconds');
    const C = b.C;
    const RC = 1, Vs = 13, beta = 0.5, th = RC * Math.log((1 + beta) / (1 - beta)); // times in ms (RC = 1 ms)
    const P = b.plot({ x: 78, y: 34, w: 620, h: 216, x0: 0, x1: 5.6, y0: -16, y1: 16 });
    P.frame({ zero: true }).xt([0, 1, 2, 3, 4, 5], (v) => v + (v === 5 ? ' ms' : ''), { grid: false }).yt([13, 6.5, 0, -6.5, -13], (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' V');
    P.h(6.5, { c: C.accent });
    P.h(-6.5, { c: C.accent });
    const out = [], vc = [];
    let t = 0, hi = true;
    while (t < 5.6) {
      const te = Math.min(5.6, t + th), s = hi ? 1 : -1;
      out.push([t, s * Vs], [te, s * Vs]);
      for (let k = 0; k <= 40; k++) {
        const u = ((te - t) * k) / 40;
        vc.push([t + u, s * (Vs - (Vs + beta * Vs) * Math.exp(-u / RC))]);
      }
      t = te;
      hi = !hi;
    }
    P.pts(out, { c: C.analog, w: 2.4 });
    P.pts(vc, { c: C.accent, w: 2.6 });
    b.text(P.X(0.1), P.Y(13) - 7, 'v_{out}', { a: 'l', sz: 13, c: C.analog });
    b.text(P.X(0.55), P.Y(-2.2), 'v_{C}', { a: 'l', sz: 13, c: C.accent, halo: 1 });
    b.text(P.X(5.6) - 4, P.Y(6.5) - 6, 'upper threshold', { a: 'r', sz: 12, b: 0, c: C.accent, halo: 1 });
    b.text(P.X(5.6) - 4, P.Y(-6.5) + 15, 'lower threshold', { a: 'r', sz: 12, b: 0, c: C.accent, halo: 1 });
    b.dim(P.X(0), P.Y(-16) + 34, P.X(2 * th), P.Y(-16) + 34, null, { c: C.ink });
    b.text(P.X(th), P.Y(-16) + 52, 'T = 2.20 ms, so f = 455 Hz', { sz: 12.5 });
    b.dim(P.X(2 * th), P.Y(-16) + 34, P.X(3 * th), P.Y(-16) + 34, null, { c: C.muted });
    b.text(P.X(2.5 * th), P.Y(-16) + 52, '1.10 ms', { sz: 12, b: 0, c: C.muted });
    return b.svg();
  };

  /* ------------------------------------------------------------------ triangle and square: Schmitt trigger + integrator */
  F.functionGenerator = function () {
    const b = K.fig(752, 300, 'Function generator: a Schmitt trigger whose square-wave output drives an integrator; the triangle wave from the integrator returns through R2 to the trigger; waveforms of the square and triangle outputs');
    const C = b.C;
    const A1 = b.oa(130, 112), A2 = b.oa(314, 112);
    // Schmitt trigger: − input grounded, + input fed by R1 (its own output) and R2 (the triangle)
    b.wire([A1.inv, [110, A1.inv[1]]]);
    b.gnd(110, A1.inv[1]);
    const xP = 92, yF = 184, yB = 240, xq = 224, xt = 428;
    b.wire([A1.non, [xP, A1.non[1]], [xP, yF]]);
    b.wire([A1.out, [xq, A1.out[1]]]);
    b.wire([[xq, 62], [xq, yF]]);
    b.res(xq, yF, xP, yF, { len: 44 });
    b.res(xP, yF, xP, yB, { len: 40 });
    b.wire([[xP, yB], [xt, yB], [xt, A2.out[1]]]);
    b.term(xq, 56);
    b.text(xq - 10, 60, 'square', { a: 'r', sz: 12.5, c: C.analog });
    // integrator
    const xn = 290, yT = 50;
    b.res(xq, A2.inv[1], xn, A2.inv[1], { c: C.accent, len: 40 });
    b.wire([[xn, A2.inv[1]], A2.inv]);
    b.wire([[xn, A2.inv[1]], [xn, yT]]);
    b.cap(xn, yT, xt, yT, { c: C.accent });
    b.wire([[xt, yT], [xt, A2.out[1]]]);
    b.wire([A2.non, [300, A2.non[1]], [300, A2.non[1] + 8]]);
    b.gnd(300, A2.non[1] + 8);
    b.wire([A2.out, [452, A2.out[1]]]);
    b.term(458, A2.out[1]);
    b.text(458, A2.out[1] - 13, 'triangle', { sz: 12.5, c: C.accent });
    [[xq, A1.out[1]], [xq, A2.inv[1]], [xP, yF], [xn, A2.inv[1]], [xt, A2.out[1]]].forEach((p) => b.dot(p[0], p[1]));
    b.named((xq + xP) / 2, yF - 14, 'R_{1}');
    b.named(xP - 14, yF + 32, 'R_{2}', '', { a: 'r' });
    b.named((xq + xn) / 2, A2.inv[1] - 14, 'R', '', { c: C.accent });
    b.named((xn + xt) / 2, yT - 19, 'C', '', { c: C.accent });
    b.text(160, 272, 'Schmitt trigger', { sz: 12.5, b: 0, c: C.muted });
    b.text(350, 272, 'integrator', { sz: 12.5, b: 0, c: C.muted });
    // waveforms in units of V_sat and of the period; R2/R1 = 0.5 for the drawing
    const k = 0.5;
    const sq = (u) => (u - Math.floor(u) < 0.5 ? 1 : -1);
    const tri = (u) => {
      const p = u - Math.floor(u);
      return p < 0.5 ? k * (1 - 4 * p) : k * (-1 + 4 * (p - 0.5));
    };
    const S = b.plot({ x: 548, y: 30, w: 190, h: 72, x0: 0, x1: 2.25, y0: -1.4, y1: 1.4 });
    b.rect(548, 30, 190, 72, { c: C.line, w: 1.2, fill: C.panel, r: 4 });
    S.yt([1, -1], (v) => (v > 0 ? '+V_{sat}' : '−V_{sat}'), { grid: false });
    S.h(0, { dash: 0, c: C.line });
    const pts = [];
    for (let u = 0; u < 2.25; u += 0.5) pts.push([u, sq(u + 0.01)], [Math.min(2.25, u + 0.5), sq(u + 0.01)]);
    S.pts(pts, { c: C.analog, w: 2.4 });
    const T = b.plot({ x: 548, y: 128, w: 190, h: 86, x0: 0, x1: 2.25, y0: -1.4, y1: 1.4 });
    b.rect(548, 128, 190, 86, { c: C.line, w: 1.2, fill: C.panel, r: 4 });
    T.yt([k, -k], (v) => (v > 0 ? '+V_{p}' : '−V_{p}'), { grid: false });
    T.h(0, { dash: 0, c: C.line });
    T.h(k, { c: C.muted });
    T.h(-k, { c: C.muted });
    T.curve(tri, { c: C.accent, w: 2.6, n: 450 });
    b.dim(T.X(0), 232, T.X(1), 232, null, { c: C.ink });
    b.text(T.X(0.5), 250, 'T', { sz: 13 });
    b.text(738, 270, 'V_{p} = V_{sat}·R_{2}/R_{1},   T = 4RC·R_{2}/R_{1}', { a: 'r', sz: 12.5 });
    b.text(738, 289, 'the triangle falls while the square is high', { a: 'r', sz: 12, b: 0, c: C.muted });
    return b.svg();
  };

  /* ------------------------------------------------------------------ adjustable duty cycle */
  F.dutyCycle = function () {
    const b = K.fig(748, 332, 'Astable with an adjustable duty cycle: two diodes steer the charging current through Ra and the discharging current through Rb; with Ra a quarter of the total the output is high for 25 percent of the period, with three quarters for 75 percent');
    const C = b.C;
    astable(b, 0, 40, {}, { duty: true });
    b.lines(14, 20, ['R_{a} and R_{b}: the two parts of one potentiometer'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 16 });
    const beta = 0.5, ln = Math.log((1 + beta) / (1 - beta));
    const wave = (y, d, title) => {
      // times in units of (R_a + R_b)·C; the output is high while C charges through R_a
      const tH = d * ln, tL = (1 - d) * ln, T = tH + tL, end = 2.6 * T;
      const P = b.plot({ x: 438, y, w: 292, h: 96, x0: 0, x1: end, y0: -1.3, y1: 1.3 });
      b.rect(438, y, 292, 96, { c: C.line, w: 1.2, fill: C.panel, r: 4 });
      P.h(0, { dash: 0, c: C.line });
      P.h(beta, { c: C.muted });
      P.h(-beta, { c: C.muted });
      const out = [], vc = [];
      let t = 0, hi = true;
      while (t < end - 1e-9) {
        const dur = hi ? tH : tL, tau = hi ? d : 1 - d, s = hi ? 1 : -1, te = Math.min(end, t + dur);
        out.push([t, s], [te, s]);
        for (let k = 0; k <= 30; k++) {
          const u = ((te - t) * k) / 30;
          vc.push([t + u, s * (1 - (1 + beta) * Math.exp(-u / tau))]);
        }
        t = te;
        hi = !hi;
      }
      P.pts(out, { c: C.analog, w: 2.4 });
      P.pts(vc, { c: C.accent, w: 2.2 });
      b.text(438, y - 8, title, { a: 'l', sz: 13 });
      b.dim(P.X(0), y + 108, P.X(T), y + 108, null, { c: C.ink });
      b.text(P.X(T / 2), y + 125, 'T', { sz: 13 });
    };
    wave(34, 0.25, 'R_{a} = ¼ of the total: high 25 % of the time');
    wave(196, 0.75, 'R_{a} = ¾ of the total: high 75 % of the time');
    key(b, 560, 152, 'output', { c: C.analog });
    key(b, 650, 152, 'v_{C}', { c: C.accent });
    key(b, 560, 314, 'output', { c: C.analog });
    key(b, 650, 314, 'v_{C}', { c: C.accent });
    return b.svg();
  };

  /* ------------------------------------------------------------------ the 555 as an astable */
  F.timer555 = function () {
    const b = K.fig(748, 306, 'A 555 timer wired as an astable with RA of 10 kilohms, RB of 47 kilohms and 10 nanofarads on 9 volts, and its waveforms: the capacitor voltage runs between 3 and 6 volts while the output switches between 9 volts and 0');
    const C = b.C;
    const pin = (x, y, n, name, side) => {
      if (side === 'l') b.text(x + 7, y + 4, n + (name ? '  ' + name : ''), { a: 'l', sz: 12, b: 0 });
      else if (side === 'r') b.text(x - 7, y + 4, (name ? name + '  ' : '') + n, { a: 'r', sz: 12, b: 0 });
      else b.text(x, side === 't' ? y + 17 : y - 8, n + (name ? ' ' + name : ''), { sz: 12, b: 0 });
    };
    b.ic(160, 66, 132, 152, '');
    b.text(258, 172, '555', { sz: 15 });
    b.wire([[52, 30], [262, 30]]);
    b.term(46, 30);
    b.text(46, 16, '+9 V', { sz: 13, c: C.pos, a: 'l' });
    b.wire([[190, 30], [190, 66]]);
    b.wire([[262, 30], [262, 66]]);
    b.dot(190, 30);
    pin(190, 66, '8', 'V_{CC}', 't');
    pin(256, 66, '4', 'reset', 't');
    const xr = 92;
    b.res(xr, 30, xr, 104, { c: C.accent });
    b.res(xr, 104, xr, 166, { c: C.accent });
    b.cap(xr, 166, xr, 222, { c: C.accent });
    b.gnd(xr, 222);
    b.dot(xr, 30);
    b.wire([[xr, 104], [160, 104]]);
    b.wire([[xr, 166], [130, 166]]);
    b.wire([[130, 150], [130, 182]]);
    b.wire([[130, 150], [160, 150]]);
    b.wire([[130, 182], [160, 182]]);
    [[xr, 104], [xr, 166], [130, 166]].forEach((p) => b.dot(p[0], p[1]));
    pin(160, 104, '7', 'discharge', 'l');
    pin(160, 150, '6', 'threshold', 'l');
    pin(160, 182, '2', 'trigger', 'l');
    b.wire([[190, 218], [190, 230]]);
    b.gnd(190, 230);
    pin(190, 218, '1', '', 'b');
    b.line(262, 218, 262, 232);
    pin(256, 218, '5', '', 'b');
    b.text(270, 246, 'pin 5 not used', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.wire([[292, 120], [326, 120]]);
    b.term(332, 120);
    b.text(332, 107, 'out', { sz: 12.5, c: C.analog });
    pin(292, 120, '3', '', 'r');
    b.named(xr - 16, 64, 'R_{A}', '10 kΩ', { a: 'r', c: C.accent });
    b.named(xr - 16, 132, 'R_{B}', '47 kΩ', { a: 'r', c: C.accent });
    b.named(xr - 20, 192, 'C', '10 nF', { a: 'r', c: C.accent });
    b.lines(30, 276, ['C charges through R_{A} + R_{B} and', 'discharges through R_{B} into pin 7'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 16 });
    // waveforms: thresholds at 1/3 and 2/3 of the supply (times in ms)
    const V = 9, RA = 10e3, RB = 47e3, Cc = 10e-9;
    const t1 = (RA + RB) * Cc * 1e3, t2 = RB * Cc * 1e3, tH = Math.LN2 * t1, tL = Math.LN2 * t2;
    const end = 2;
    const P = b.plot({ x: 424, y: 34, w: 306, h: 186, x0: 0, x1: end, y0: 0, y1: 10.5 });
    P.frame().xt([0, 0.5, 1, 1.5, 2], (v) => v + (v === 2 ? ' ms' : ''), { grid: false }).yt([0, 3, 6, 9], (v) => v + ' V');
    P.h(3, { c: C.accent });
    P.h(6, { c: C.accent });
    const out = [], vc = [];
    let t = 0, hi = true;
    while (t < end - 1e-9) {
      const dur = hi ? tH : tL, te = Math.min(end, t + dur);
      out.push([t, hi ? V : 0], [te, hi ? V : 0]);
      for (let k = 0; k <= 30; k++) {
        const u = ((te - t) * k) / 30;
        vc.push([t + u, hi ? V - (V - 3) * Math.exp(-u / t1) : 6 * Math.exp(-u / t2)]);
      }
      t = te;
      hi = !hi;
    }
    P.pts(out, { c: C.analog, w: 2.4 });
    P.pts(vc, { c: C.accent, w: 2.6 });
    b.text(P.X(0.03), P.Y(9) - 7, 'output', { a: 'l', sz: 12.5, c: C.analog });
    b.text(P.X(1.98), P.Y(6) - 6, '⅔ of the supply', { a: 'r', sz: 12, b: 0, c: C.accent, halo: 1 });
    b.text(P.X(1.98), P.Y(3) + 15, '⅓ of the supply', { a: 'r', sz: 12, b: 0, c: C.accent, halo: 1 });
    b.text(P.X(0.06), P.Y(4.3), 'v_{C}', { a: 'l', sz: 12.5, c: C.accent, halo: 1 });
    b.dim(P.X(0), 250, P.X(tH), 250, null, { c: C.ink });
    b.dim(P.X(tH), 250, P.X(tH + tL), 250, null, { c: C.ink });
    b.text(P.X(0), 268, 'high ' + tH.toFixed(2) + ' ms, then low ' + tL.toFixed(2) + ' ms', { sz: 12, b: 0, a: 'l' });
    b.text(730, 294, 'f = 1/(' + tH.toFixed(2) + ' ms + ' + tL.toFixed(2) + ' ms) ≈ ' + (1 / (tH + tL)).toFixed(2) + ' kHz', { a: 'r', sz: 12.5 });
    return b.svg();
  };
})();
