/* Op-amp circuits III — figures of the lesson "Active filters", under EL.oa3Figs (builder: EL.oa3Kit.fig).
 * Every curve is computed from the transfer function of the circuit it belongs to.
 */
(function () {
  'use strict';
  const K = EL.oa3Kit;
  const F = (EL.oa3Figs = EL.oa3Figs || {});
  const dB = (m) => 20 * Math.log10(Math.max(1e-9, m));
  /* magnitudes of the standard sections at x = f / f0 */
  const lp1 = (x) => 1 / Math.hypot(1, x);
  const lp2 = (x, Q) => 1 / Math.hypot(1 - x * x, x / Q);
  const hp2 = (x, Q) => (x * x) / Math.hypot(1 - x * x, x / Q);
  const bp2 = (x, Q) => x / Q / Math.hypot(1 - x * x, x / Q);
  const BW = Math.SQRT1_2; // Q of a second-order Butterworth stage
  /* edges of a second-order band (−3 dB) for a center of 1 */
  const edges = (Q) => [Math.sqrt(1 + 1 / (4 * Q * Q)) - 1 / (2 * Q), Math.sqrt(1 + 1 / (4 * Q * Q)) + 1 / (2 * Q)];
  const hz = (v) => (v >= 1000 ? v / 1000 + ' kHz' : v + ' Hz');
  const dBl = (v) => (v + ' dB').replace('-', '−');
  /* a short line sample with a text beside it (legend entry) */
  const key = (b, x, y, text, q) => {
    b.line(x, y - 4, x + 26, y - 4, { c: q.c, w: q.w || 2.5, dash: q.dash });
    b.text(x + 34, y, text, { a: 'l', sz: 12, b: 0, c: q.tc || b.C.ink });
  };
  F.key = key;

  /* ------------------------------------------------------------------ the four kinds of filter */
  F.filterTypes = function () {
    const b = K.fig(724, 444, 'Gain against frequency for the four kinds of filter: low-pass, high-pass, band-pass and band-stop, each with its minus 3 decibel points marked');
    const C = b.C;
    const Q = 0.25;
    const e = edges(Q);
    const kinds = [
      { t: 'Low-pass', sub: 'passes everything below f_{c}', fn: (x) => lp2(x, BW), pass: [0.01, 1], pts: [1] },
      { t: 'High-pass', sub: 'passes everything above f_{c}', fn: (x) => hp2(x, BW), pass: [1, 100], pts: [1] },
      { t: 'Band-pass', sub: 'passes a band around f_{0}', fn: (x) => bp2(x, Q), pass: e, pts: e },
      { t: 'Band-stop (notch)', sub: 'rejects a band around f_{0}', fn: (x) => Math.abs(1 - x * x) / Math.hypot(1 - x * x, x / Q), stop: e, pts: e },
    ];
    kinds.forEach((k, i) => {
      const px = (i % 2) * 368, py = Math.floor(i / 2) * 226;
      b.panel(px, py, 356, 218, k.t);
      b.text(px + 342, py + 23, k.sub, { a: 'r', sz: 12, b: 0, c: C.muted });
      const P = b.plot({ x: px + 58, y: py + 44, w: 280, h: 124, x0: 0.01, x1: 100, y0: -48, y1: 12, logx: true });
      if (k.pass) P.band(k.pass[0], k.pass[1], { c: C.accent, op: 0.09 });
      if (k.stop) P.band(k.stop[0], k.stop[1], { c: C.bad, op: 0.09 });
      P.frame().yt([0, -20, -40], dBl);
      P.h(-3.01, { c: C.muted });
      k.pts.forEach((x) => P.v(x, { c: C.muted, from: -48, to: -3.01 }));
      P.curve((x) => dB(k.fn(x)), { c: C.accent, w: 2.6, n: 300 });
      k.pts.forEach((x) => P.ring(x, -3.01));
      b.text(px + 58 + 280, py + 44 + 124 + 36, 'frequency (log scale)', { a: 'r', sz: 12, b: 0, c: C.muted });
      const ax = py + 44 + 124 + 18, y3 = P.Y(-3.01) + 17;
      if (i < 2) {
        const sg = i ? 1 : -1; // the side of f_c on which the passband lies
        b.text(P.X(1), ax, 'f_{c}', { sz: 13 });
        b.text(P.X(1) + sg * 9, y3, '−3 dB', { sz: 12, b: 0, c: C.muted, a: i ? 'l' : 'r' });
        b.text(P.X(i ? 12 : 0.08), P.Y(-36), 'passband', { sz: 12.5, c: C.accent });
        b.text(i ? px + 64 : px + 332, P.Y(0) + 19, 'stopband', { sz: 12.5, c: C.muted, a: i ? 'l' : 'r' });
        b.text(i ? px + 64 : px + 332, P.Y(0) + 35, '40 dB/decade', { sz: 12, b: 0, c: C.muted, a: i ? 'l' : 'r' });
      } else {
        b.text(P.X(e[0]) - 3, ax, 'f_{c1}', { sz: 13, a: 'r' });
        b.text(P.X(1), ax, 'f_{0}', { sz: 13 });
        b.text(P.X(e[1]) + 3, ax, 'f_{c2}', { sz: 13, a: 'l' });
        if (i === 2) {
          b.text(P.X(e[0]) + 8, y3, '−3 dB', { sz: 12, b: 0, c: C.muted, a: 'l' });
          b.dim(P.X(e[0]), P.Y(-21), P.X(e[1]), P.Y(-21), 'bandwidth', { c: C.accent, off: -6, sz: 12.5 });
          b.text(P.X(1), P.Y(-42), 'passband', { sz: 12.5, c: C.accent });
        } else {
          b.text(P.X(e[0]) - 8, y3, '−3 dB', { sz: 12, b: 0, c: C.muted, a: 'r' });
          b.text(P.X(1), P.Y(4), 'stopband', { sz: 12.5, c: C.bad });
        }
      }
    });
    return b.svg();
  };

  /* ------------------------------------------------------------------ a load on a passive and on an active filter */
  F.loading = function () {
    const b = K.fig(752, 336, 'A passive RC low-pass filter with a load, the same filter with a follower in front of the load, and the gain of both against frequency');
    const C = b.C;
    const rc = (oy) => {
      b.term(28, oy + 78);
      b.text(28, oy + 64, 'in', { sz: 12.5, c: C.muted });
      b.res(34, oy + 78, 112, oy + 78);
      b.named(73, oy + 62, 'R', '10 kΩ');
      b.cap(120, oy + 78, 120, oy + 122);
      b.gnd(120, oy + 122);
      b.named(138, oy + 98, 'C', '16 nF', { a: 'l' });
      b.dot(120, oy + 78);
    };
    b.panel(0, 0, 336, 160, 'Passive: the load joins the divider');
    rc(0);
    b.wire([[112, 78], [262, 78]]);
    b.wire([[262, 78], [292, 78]]);
    b.res(236, 78, 236, 122, { c: C.analog, len: 40 });
    b.gnd(236, 122);
    b.named(252, 98, 'R_{L}', '10 kΩ', { a: 'l', c: C.analog });
    b.dot(236, 78);
    b.term(298, 78);
    b.text(298, 64, 'out', { sz: 12.5, c: C.muted });
    b.panel(0, 176, 336, 160, 'Active: a follower isolates the load');
    rc(176);
    const A = b.oa(186, 176 + 94, { h: 60, plusTop: true });
    b.wire([[112, 254], [186, 254]]);
    b.wire([A.out, [292, 270]]);
    b.wire([[258, 270], [258, 318], [174, 318], [174, A.inv[1]], A.inv]);
    b.dot(258, 270);
    b.res(280, 270, 280, 306, { c: C.analog, len: 34 });
    b.gnd(280, 306);
    b.dot(280, 270);
    b.named(294, 294, 'R_{L}', '', { a: 'l', c: C.analog });
    b.wire([[292, 270], [306, 270]]);
    b.term(312, 270);
    b.text(312, 256, 'out', { sz: 12.5, c: C.muted });
    // gain of both, from the circuit values
    const R = 10e3, Cf = 16e-9, RL = 10e3;
    const fc = 1 / (2 * Math.PI * R * Cf), k = RL / (R + RL), fl = fc / k; // the loaded corner: R ∥ RL
    const P = b.plot({ x: 410, y: 46, w: 316, h: 232, x0: 100, x1: 100000, y0: -40, y1: 4, logx: true });
    P.frame().xt([100, 1000, 10000, 100000], hz).yt([0, -10, -20, -30, -40], dBl).xl('frequency');
    b.text(410, 28, 'Gain of the two filters', { a: 'l', sz: 13.5 });
    P.curve((f) => dB(lp1(f / fc)), { c: C.accent });
    P.curve((f) => dB(k * lp1(f / fl)), { c: C.analog });
    P.ring(fc, dB(lp1(1)));
    P.ring(fl, dB(k * lp1(1)), { c: C.analog });
    b.text(P.X(fc) + 12, P.Y(-3) - 8, 'buffered: f_{c} = 1 kHz', { a: 'l', sz: 12.5, c: C.accent, halo: 1 });
    b.lines(P.X(140), P.Y(-13), ['with the load:', '6 dB lower, and the', 'corner moves to 2 kHz'], { a: 'l', sz: 12.5, c: C.analog, lh: 16 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ first-order active filters */
  /* RC section, then a non-inverting amplifier; 364 × 240 at (ox, oy). */
  function firstOrder(b, ox, oy, hp) {
    const C = b.C;
    const X = (v) => ox + v, Y = (v) => oy + v;
    const A = b.oa(X(196), Y(122));
    const xn = X(170), xo = X(298), yT = Y(60);
    b.wire([A.inv, [xn, A.inv[1]], [xn, yT]]);
    b.res(xn, yT, xo, yT);
    b.wire([[xo, yT], [xo, A.out[1]]]);
    b.wire([A.out, [X(330), A.out[1]]]);
    b.res(X(76), A.inv[1], xn, A.inv[1]);
    b.wire([[X(76), A.inv[1]], [X(64), A.inv[1]]]);
    b.gnd(X(64), A.inv[1]);
    b.dot(xn, A.inv[1]);
    b.dot(xo, A.out[1]);
    b.term(X(336), A.out[1]);
    b.text(X(336), A.out[1] - 13, 'out', { sz: 12.5, c: C.muted });
    b.named((xn + xo) / 2, yT - 14, 'R_{f}');
    b.named(X(123), A.inv[1] - 14, 'R_{i}');
    // the RC section on the + input, in the accent color: it sets the cutoff
    const yP = A.non[1], xa = X(136);
    const ser = hp ? b.cap : b.res, sh = hp ? b.res : b.cap;
    b.term(X(28), yP);
    b.text(X(28), yP - 13, 'in', { sz: 12.5, c: C.muted });
    ser(X(34), yP, xa, yP, { c: C.accent });
    sh(xa, yP, xa, yP + 48, { c: C.accent, len: 40 });
    b.gnd(xa, yP + 48);
    b.wire([[xa, yP], A.non]);
    b.dot(xa, yP);
    b.named(X(85), yP + 26, hp ? 'C' : 'R', '', { c: C.accent });
    b.named(xa + 16, yP + 30, hp ? 'R' : 'C', '', { a: 'l', c: C.accent });
    b.text(X(250), Y(190), 'gain 1 + R_{f}/R_{i}', { sz: 12.5, b: 0, c: C.muted });
    b.text(X(250), Y(207), hp ? 'above f_{c}' : 'below f_{c}', { sz: 12.5, b: 0, c: C.muted });
  }
  F.firstOrder = function () {
    const b = K.fig(740, 240, 'First-order active low-pass and high-pass filters: an RC section on the plus input of a non-inverting amplifier');
    b.panel(0, 0, 364, 240, 'Low-pass: R in series, C to ground');
    firstOrder(b, 0, 0, false);
    b.panel(376, 0, 364, 240, 'High-pass: C in series, R to ground');
    firstOrder(b, 376, 0, true);
    return b.svg();
  };

  /* ------------------------------------------------------------------ one pole and two poles */
  F.orders = function () {
    const b = K.fig(744, 332, 'Bode plots of a first-order and a second-order low-pass filter: the slopes of 20 and 40 decibels per decade, and the corner enlarged for four circuits');
    const C = b.C;
    b.text(52, 24, 'The slope: 20 dB per decade for each pole', { a: 'l', sz: 13.5 });
    const P = b.plot({ x: 62, y: 44, w: 290, h: 200, x0: 0.1, x1: 100, y0: -80, y1: 10, logx: true });
    P.frame().xt([0.1, 1, 10, 100], (v) => (v === 1 ? 'f_{c}' : v + ' f_{c}')).yt([0, -20, -40, -60, -80], dBl);
    P.curve((x) => dB(lp1(x)), { c: C.analog });
    P.curve((x) => dB(lp2(x, BW)), { c: C.accent });
    P.v(10, { c: C.muted });
    P.mark(10, dB(lp1(10)), { c: C.analog });
    P.mark(10, dB(lp2(10, BW)));
    b.text(P.X(10) + 9, P.Y(-20) - 7, '−20 dB', { a: 'l', sz: 12.5, c: C.analog, halo: 1 });
    b.text(P.X(10) + 9, P.Y(-40) - 7, '−40 dB', { a: 'l', sz: 12.5, c: C.accent, halo: 1 });
    b.text(P.X(0.13), P.Y(-52), 'one pole (first order)', { a: 'l', sz: 12.5, c: C.analog });
    b.text(P.X(0.13), P.Y(-52) + 17, 'two poles (second order)', { a: 'l', sz: 12.5, c: C.accent });
    b.text(430, 24, 'The corner, enlarged', { a: 'l', sz: 13.5 });
    const Z = b.plot({ x: 440, y: 44, w: 286, h: 200, x0: 0.3, x1: 3, y0: -14, y1: 2, logx: true });
    Z.frame().xt([0.3, 0.5, 1, 2, 3], (v) => (v === 1 ? 'f_{c}' : v + ' f_{c}')).yt([0, -3, -6, -9.5, -12], dBl);
    [-3.01, dB(0.5), dB(1 / 3)].forEach((v) => Z.h(v, { to: 1, c: C.muted }));
    Z.curve((x) => dB(lp2(x, 1 / 3)), { c: C.ink, w: 2, dash: '2 4' });
    Z.curve((x) => dB(lp2(x, 0.5)), { c: C.ink, w: 2, dash: '7 4' });
    Z.curve((x) => dB(lp1(x)), { c: C.analog });
    Z.curve((x) => dB(lp2(x, BW)), { c: C.accent });
    Z.mark(1, -3.01);
    Z.mark(1, dB(0.5), { c: C.ink });
    Z.mark(1, dB(1 / 3), { c: C.ink });
    key(b, 62, 292, 'first order: one RC section', { c: C.analog });
    key(b, 62, 312, 'Sallen-Key stage, Q = 0.707', { c: C.accent });
    key(b, 440, 292, 'two RC sections with a buffer between', { c: C.ink, dash: '7 4', w: 2 });
    key(b, 440, 312, 'two RC sections, no buffer', { c: C.ink, dash: '2 4', w: 2 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ Sallen-Key stages */
  /* Unity-gain Sallen-Key low-pass (hp: high-pass); 364 × 236 at (ox, oy). lab: {s1, s2, fb, sh} = [name, value, color]. */
  function sallenKey(b, ox, oy, hp, lab) {
    const C = b.C;
    const X = (v) => ox + v, Y = (v) => oy + v;
    const A = b.oa(X(222), Y(138));
    const xA = X(104), xB = X(186), xo = X(322), yS = A.non[1], yT = Y(48), yL = Y(86);
    const ser = hp ? b.cap : b.res, oth = hp ? b.res : b.cap;
    const L = Object.assign({ s1: [(hp ? 'C' : 'R') + '_{1}'], s2: [(hp ? 'C' : 'R') + '_{2}'], fb: [(hp ? 'R' : 'C') + '_{1}'], sh: [(hp ? 'R' : 'C') + '_{2}'] }, lab || {});
    b.term(X(26), yS);
    b.text(X(26), yS - 13, 'in', { sz: 12.5, c: C.muted });
    ser(X(32), yS, xA, yS, { c: L.s1[2] });
    ser(xA, yS, xB, yS, { c: L.s2[2] });
    b.wire([[xB, yS], A.non]);
    oth(xB, yS, xB, yS + 46, { c: L.sh[2], len: 40 });
    b.gnd(xB, yS + 46);
    // the part returned to the output, over the top
    b.wire([[xA, yS], [xA, yT]]);
    oth(xA, yT, xo, yT, { c: L.fb[2] });
    b.wire([[xo, yT], [xo, A.out[1]]]);
    // follower: the output straight back to the − input
    b.wire([[xo, yL], [X(204), yL], [X(204), A.inv[1]], A.inv]);
    b.wire([A.out, [X(342), A.out[1]]]);
    b.term(X(348), A.out[1]);
    b.text(X(348), A.out[1] - 13, 'out', { sz: 12.5, c: C.muted });
    [[xA, yS], [xB, yS], [xo, yL], [xo, A.out[1]]].forEach((p) => b.dot(p[0], p[1]));
    const up = hp ? 19 : 14, upF = hp ? 14 : 19; // a capacitor's plates are taller than a resistor's zig-zag
    b.named(X(66), yS - up, L.s1[0], L.s1[1], { c: L.s1[2], vc: L.s1[3] });
    b.named(X(146), yS - up, L.s2[0], L.s2[1], { c: L.s2[2], vc: L.s2[3] });
    b.named((xA + xo) / 2, yT - upF, L.fb[0], L.fb[1], { c: L.fb[2], vc: L.fb[3] });
    b.named(xB + (hp ? 14 : 19), yS + 36, L.sh[0], L.sh[1], { a: 'l', c: L.sh[2], vc: L.sh[3] });
    b.text(X(300), Y(196), 'follower:', { sz: 12.5, b: 0, c: C.muted });
    b.text(X(300), Y(212), 'gain 1', { sz: 12.5, b: 0, c: C.muted });
  }
  F.sallenKey = function () {
    const b = K.fig(740, 236, 'Unity-gain Sallen-Key second-order low-pass and high-pass filters');
    const C = b.C;
    b.panel(0, 0, 364, 236, 'Low-pass');
    sallenKey(b, 0, 0, false, { fb: ['C_{1}', '', C.accent] });
    b.panel(376, 0, 364, 236, 'High-pass');
    sallenKey(b, 376, 0, true, { fb: ['R_{1}', '', C.accent] });
    return b.svg();
  };

  /* the worked example: a 1 kHz Butterworth low-pass with two 10 kΩ resistors */
  F.sallenKeyGiven = function () {
    const b = K.fig(520, 250, 'The Sallen-Key low-pass filter of the example: two 10 kilohm resistors, the two capacitors to be found');
    const C = b.C;
    sallenKey(b, 16, 0, false, { s1: ['R_{1}', '10 kΩ'], s2: ['R_{2}', '10 kΩ'], fb: ['C_{1}', '= ?', C.accent, C.accent], sh: ['C_{2}', '= ?', C.accent, C.accent] });
    b.lines(396, 60, ['wanted:', 'Butterworth,', 'Q = 0.707', 'f_{c} = 1 kHz'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    return b.svg();
  };
  F.sallenKeySolved = function () {
    const b = K.fig(748, 268, 'The example filter with 22 nanofarads and 10 nanofarads, and its gain near the corner compared with the ideal Butterworth response');
    const C = b.C;
    sallenKey(b, 0, 10, false, { s1: ['R_{1}', '10 kΩ'], s2: ['R_{2}', '10 kΩ'], fb: ['C_{1}', '22 nF', C.accent, C.accent], sh: ['C_{2}', '10 nF', C.accent, C.accent] });
    const R = 10e3, C1 = 22e-9, C2 = 10e-9;
    const f0 = 1 / (2 * Math.PI * R * Math.sqrt(C1 * C2)), Q = 0.5 * Math.sqrt(C1 / C2);
    const P = b.plot({ x: 440, y: 42, w: 280, h: 176, x0: 300, x1: 3000, y0: -15, y1: 3, logx: true });
    P.frame().xt([300, 500, 1000, 2000, 3000], hz).yt([0, -3, -6, -9, -12, -15], dBl).xl('frequency');
    b.text(440, 24, 'Gain near the corner', { a: 'l', sz: 13.5 });
    P.h(-3.01);
    P.curve((f) => dB(lp2(f / 1000, BW)), { c: C.muted, w: 2, dash: '6 4' });
    P.curve((f) => dB(lp2(f / f0, Q)), { c: C.accent });
    // the −3 dB frequency of the real filter, by bisection
    let lo = f0 / 2, hi = f0 * 3;
    for (let i = 0; i < 50; i++) {
      const m = Math.sqrt(lo * hi);
      if (dB(lp2(m / f0, Q)) > -3.0103) lo = m;
      else hi = m;
    }
    P.mark(lo, -3.01);
    P.ring(f0, dB(Q));
    b.text(P.X(lo) + 9, P.Y(-3) - 7, '−3 dB at ' + (lo / 1000).toFixed(2) + ' kHz', { a: 'l', sz: 12.5, c: C.accent, halo: 1 });
    b.lines(P.X(320), P.Y(-8.2), ['f_{c} = ' + (f0 / 1000).toFixed(2) + ' kHz', 'Q = ' + Q.toFixed(2)], { a: 'l', sz: 12.5, c: C.accent, lh: 17 });
    b.text(P.X(320), P.Y(-8.2) + 38, 'dashed: the ideal', { a: 'l', sz: 12, b: 0, c: C.muted });
    b.text(P.X(320), P.Y(-8.2) + 53, '1 kHz Butterworth', { a: 'l', sz: 12, b: 0, c: C.muted });
    return b.svg();
  };

  /* ------------------------------------------------------------------ what Q does to the corner */
  F.qFamily = function () {
    const b = K.fig(736, 322, 'Gain of a second-order low-pass stage for Q of 0.5, 0.707, 1 and 2: at the natural frequency the gain equals Q');
    const C = b.C;
    const P = b.plot({ x: 62, y: 36, w: 380, h: 232, x0: 0.1, x1: 10, y0: -40, y1: 10, logx: true });
    P.frame().xt([0.1, 0.2, 0.5, 1, 2, 5, 10], (v) => (v === 1 ? 'f_{0}' : v === 0.1 || v === 10 ? v + ' f_{0}' : String(v))).yt([10, 0, -10, -20, -30, -40], dBl).xl('frequency');
    const qs = [[0.5, C.ink, '7 4'], [BW, C.accent, null], [1, C.good, null], [2, C.bad, null]];
    P.v(1, { c: C.muted });
    qs.forEach((q) => P.curve((x) => dB(lp2(x, q[0])), { c: q[1], dash: q[2], w: q[0] === BW ? 2.8 : 2.2 }));
    qs.forEach((q) => P.mark(1, dB(q[0]), { c: q[1], r: 4.5 }));
    b.text(470, 58, 'At f_{0} the gain equals Q:', { a: 'l', sz: 13.5 });
    const rows = [['Q = 2', '+6 dB, a peak', C.bad, null], ['Q = 1', '0 dB', C.good, null], ['Q = 0.707', '−3 dB, Butterworth:', C.accent, null], ['Q = 0.5', '−6 dB, like two', C.ink, '7 4']];
    let y = 86;
    rows.forEach((r, i) => {
      b.line(470, y - 4, 496, y - 4, { c: r[2], w: 2.5, dash: r[3] });
      b.text(504, y, r[0], { a: 'l', sz: 12.5, c: r[2] });
      b.text(576, y, r[1], { a: 'l', sz: 12, b: 0 });
      if (i === 2) b.text(576, (y += 16), 'flat, then straight down', { a: 'l', sz: 12, b: 0 });
      if (i === 3) b.text(576, (y += 16), 'buffered RC sections', { a: 'l', sz: 12, b: 0 });
      y += 26;
    });
    b.lines(470, 236, ['Far above f_{0} all four fall', 'at the same 40 dB per decade.'], { a: 'l', sz: 12, b: 0, c: C.muted, lh: 16 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ Bessel, Butterworth, Chebyshev */
  F.responses = function () {
    const b = K.fig(744, 316, 'Second-order Bessel, Butterworth and 1 decibel Chebyshev low-pass filters with the same cutoff: gain against frequency, and the response to a step');
    const C = b.C;
    const kinds = [['cheby', 'Chebyshev (1 dB)', C.analog], ['butter', 'Butterworth', C.accent], ['bessel', 'Bessel', C.good]];
    const st = kinds.map((k) => K.prototype(2, k[0])[0]); // {k: f0 / fc, Q}, all with the same −3 dB frequency
    b.text(52, 24, 'Gain: the same −3 dB frequency', { a: 'l', sz: 13.5 });
    const P = b.plot({ x: 62, y: 44, w: 290, h: 214, x0: 0.1, x1: 10, y0: -40, y1: 4, logx: true });
    P.frame().xt([0.1, 0.2, 0.5, 1, 2, 5, 10], (v) => (v === 1 ? 'f_{c}' : v === 0.1 || v === 10 ? v + ' f_{c}' : String(v))).yt([0, -10, -20, -30, -40], dBl).xl('frequency');
    P.h(-3.01);
    kinds.forEach((k, i) => P.curve((x) => dB(lp2(x / st[i].k, st[i].Q)), { c: k[2] }));
    P.ring(1, -3.01, { c: C.ink });
    kinds.forEach((k, i) => key(b, P.X(0.115), P.Y(-24) + i * 19, k[1] + ', Q = ' + st[i].Q.toFixed(2), { c: k[2], tc: k[2] }));
    b.text(430, 24, 'Step response: the overshoot', { a: 'l', sz: 13.5 });
    const T = b.plot({ x: 440, y: 44, w: 286, h: 214, x0: 0, x1: 3, y0: 0, y1: 1.25 });
    T.frame().xt([0, 1, 2, 3], (v) => (v ? v + '/f_{c}' : '0')).yt([0, 0.5, 1], (v) => (v === 1 ? 'input' : String(v))).xl('time');
    T.h(1);
    const step = (s, t) => {
      const z = 1 / (2 * s.Q), w = 2 * Math.PI * s.k, wd = w * Math.sqrt(1 - z * z);
      return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t));
    };
    const over = (s) => {
      const z = 1 / (2 * s.Q);
      return 100 * Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z));
    };
    kinds.forEach((k, i) => T.curve((t) => step(st[i], t), { c: k[2] }));
    kinds.forEach((k, i) => {
      const o = over(st[i]);
      key(b, T.X(0.92), T.Y(0.62) + i * 19, k[1].replace(' (1 dB)', '') + ': ' + (o < 1 ? o.toFixed(1) : Math.round(o)) + ' % overshoot', { c: k[2], tc: k[2] });
    });
    return b.svg();
  };

  /* ------------------------------------------------------------------ two stages in cascade */
  F.cascade = function () {
    const b = K.fig(744, 420, 'A fourth-order Butterworth low-pass filter made of two second-order stages with Q of 0.54 and 1.31: the two stage responses add, in decibels, to a flat response that falls 80 decibels per decade');
    const C = b.C;
    const Q1 = 0.5412, Q2 = 1.3066;
    b.term(96, 38);
    b.text(96, 24, 'in', { sz: 12.5, c: C.muted });
    b.arrow(102, 38, 150, 38, { c: C.wire });
    b.block(152, 8, 190, 60, 'Stage 1: Q = 0.54', 'second order, f_{0} = f_{c}', { c: C.analog });
    b.arrow(344, 38, 398, 38, { c: C.wire });
    b.block(400, 8, 190, 60, 'Stage 2: Q = 1.31', 'second order, f_{0} = f_{c}', { c: C.good });
    b.arrow(592, 38, 640, 38, { c: C.wire });
    b.term(646, 38);
    b.text(646, 24, 'out', { sz: 12.5, c: C.muted });
    b.text(52, 102, 'The decibels of the stages add', { a: 'l', sz: 13.5 });
    const P = b.plot({ x: 62, y: 120, w: 290, h: 210, x0: 0.1, x1: 10, y0: -90, y1: 10, logx: true });
    P.frame().xt([0.1, 1, 10], (v) => (v === 1 ? 'f_{c}' : v + ' f_{c}')).yt([0, -20, -40, -60, -80], dBl);
    const s1 = (x) => dB(lp2(x, Q1)), s2 = (x) => dB(lp2(x, Q2));
    P.curve(s1, { c: C.analog, w: 2 });
    P.curve(s2, { c: C.good, w: 2 });
    P.curve((x) => s1(x) + s2(x), { c: C.accent, w: 2.8 });
    P.mark(10, s1(10) + s2(10));
    b.text(P.X(10) - 9, P.Y(-80) + 4, '−80 dB', { a: 'r', sz: 12.5, c: C.accent, halo: 1 });
    b.text(P.X(0.13), P.Y(-58), 'both stages together:', { a: 'l', sz: 12.5, c: C.accent });
    b.text(P.X(0.13), P.Y(-58) + 16, '80 dB per decade', { a: 'l', sz: 12.5, c: C.accent });
    b.text(430, 102, 'The corner, enlarged', { a: 'l', sz: 13.5 });
    const Z = b.plot({ x: 440, y: 120, w: 286, h: 210, x0: 0.3, x1: 3, y0: -14, y1: 4, logx: true });
    Z.frame().xt([0.3, 0.5, 1, 2, 3], (v) => (v === 1 ? 'f_{c}' : v + ' f_{c}')).yt([3, 0, -3, -6, -9, -12], (v) => (v > 0 ? '+' : '') + dBl(v));
    Z.curve((x) => 2 * dB(lp2(x, BW)), { c: C.ink, w: 2, dash: '6 4' });
    Z.curve(s1, { c: C.analog, w: 2 });
    Z.curve(s2, { c: C.good, w: 2 });
    Z.curve((x) => s1(x) + s2(x), { c: C.accent, w: 2.8 });
    Z.mark(1, s2(1), { c: C.good, r: 4.5 });
    Z.mark(1, s1(1), { c: C.analog, r: 4.5 });
    Z.mark(1, s1(1) + s2(1), { r: 4.5 });
    Z.mark(1, 2 * dB(BW), { c: C.ink, r: 4.5 });
    b.text(Z.X(1) + 9, Z.Y(s2(1)) - 7, '+2.3 dB', { a: 'l', sz: 12.5, c: C.good, halo: 1 });
    b.text(Z.X(1) + 10, Z.Y(-3) - 5, '−3 dB', { a: 'l', sz: 12.5, c: C.accent, halo: 1 });
    key(b, 62, 378, 'stage 1 alone (Q = 0.54): −5.3 dB at f_{c}', { c: C.analog, w: 2 });
    key(b, 62, 398, 'stage 2 alone (Q = 1.31): +2.3 dB at f_{c}', { c: C.good, w: 2 });
    key(b, 396, 378, 'the two together: −3 dB at f_{c}, fourth-order Butterworth', { c: C.accent, w: 2.8 });
    key(b, 396, 398, 'two identical Q = 0.707 stages instead: −6 dB at f_{c}', { c: C.ink, w: 2, dash: '6 4' });
    return b.svg();
  };

  /* ------------------------------------------------------------------ band-pass: wide and narrow */
  F.bandpass = function () {
    const b = K.fig(744, 300, 'Two band-pass responses: a wide band from 300 hertz to 3.4 kilohertz made by a high-pass and a low-pass filter in cascade, and narrow bands around 1 kilohertz for Q of 2 and 10');
    const C = b.C;
    b.text(52, 24, 'Wide: a high-pass, then a low-pass', { a: 'l', sz: 13.5 });
    const f1 = 300, f2 = 3400, fm = Math.sqrt(f1 * f2);
    const P = b.plot({ x: 62, y: 44, w: 290, h: 200, x0: 50, x1: 20000, y0: -40, y1: 6, logx: true });
    P.band(f1, f2, { c: C.accent, op: 0.09 });
    P.frame().xt([100, 300, 1000, 3400, 10000], (v) => (v === 10000 ? '' : hz(v))).yt([0, -10, -20, -30, -40], dBl).xl('frequency');
    P.h(-3.01);
    const wide = (f) => dB(hp2(f / f1, BW) * lp2(f / f2, BW));
    [f1, f2].forEach((f) => P.v(f, { c: C.muted, from: -40, to: -3.01 }));
    P.curve(wide);
    P.v(fm, { c: C.muted });
    P.ring(f1, wide(f1));
    P.ring(f2, wide(f2));
    b.text(P.X(f1) + 8, P.Y(-3) + 18, 'f_{c1}', { a: 'l', sz: 13, halo: 1 });
    b.text(P.X(f2) - 8, P.Y(-3) + 18, 'f_{c2}', { a: 'r', sz: 13, halo: 1 });
    b.text(P.X(fm) + 7, P.Y(-27), 'f_{0} = ' + (fm / 1000).toFixed(2) + ' kHz', { a: 'l', sz: 12.5, c: C.accent, halo: 1 });
    b.text(P.X(fm) + 7, P.Y(-27) + 16, 'geometric mean', { a: 'l', sz: 12, b: 0, c: C.muted, halo: 1 });
    b.text(430, 24, 'Narrow: one stage, BW = f_{0}/Q', { a: 'l', sz: 13.5 });
    const N = b.plot({ x: 440, y: 44, w: 286, h: 200, x0: 300, x1: 3000, y0: -30, y1: 10, logx: true });
    N.frame().xt([300, 500, 1000, 2000, 3000], hz).yt([0, -10, -20, -30], dBl).xl('frequency');
    N.h(-3.01);
    [[2, C.analog], [10, C.accent]].forEach((q) => {
      N.curve((f) => dB(bp2(f / 1000, q[0])), { c: q[1], n: 400 });
      const e = edges(q[0]);
      e.forEach((x) => N.ring(1000 * x, -3.01, { c: q[1], r: 3.5 }));
    });
    b.text(N.X(1000), N.Y(0) - 10, 'f_{0} = 1 kHz', { sz: 12.5, halo: 1 });
    b.lines(722, N.Y(10) + 16, ['Q = 2:', 'BW = 500 Hz'], { a: 'r', sz: 12.5, c: C.analog, lh: 16 });
    b.lines(N.X(1000), N.Y(-23), ['Q = 10:', 'BW = 100 Hz'], { sz: 12.5, c: C.accent, lh: 16 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ multiple-feedback band-pass */
  /* 384 × 222 at (ox, oy); lab: {r1, r2, r3, c1, c2} = [value, valueColor] */
  function mfb(b, ox, oy, lab) {
    const C = b.C;
    const X = (v) => ox + v, Y = (v) => oy + v;
    const L = lab || {};
    const v = (k) => (L[k] ? L[k][0] : '');
    const vc = (k) => (L[k] ? L[k][1] : null);
    const A = b.oa(X(240), Y(152));
    const yI = A.inv[1], xA = X(118), xM = X(208), xo = X(340);
    b.term(X(26), yI);
    b.text(X(26), yI - 13, 'in', { sz: 12.5, c: C.muted });
    b.res(X(32), yI, xA, yI);
    b.res(xA, yI, xA, yI + 54, { len: 40 });
    b.gnd(xA, yI + 54);
    b.cap(xA, yI, xM, yI);
    b.wire([[xM, yI], A.inv]);
    b.wire([[xM, yI], [xM, Y(90)]]);
    b.res(xM, Y(90), xo, Y(90));
    b.wire([[xA, yI], [xA, Y(46)]]);
    b.cap(xA, Y(46), xo, Y(46));
    b.wire([[xo, Y(46)], [xo, A.out[1]]]);
    b.wire([A.non, [X(226), A.non[1]], [X(226), A.non[1] + 12]]);
    b.gnd(X(226), A.non[1] + 12);
    b.wire([A.out, [X(358), A.out[1]]]);
    b.term(X(364), A.out[1]);
    b.text(X(364), A.out[1] - 13, 'out', { sz: 12.5, c: C.muted });
    [[xA, yI], [xM, yI], [xo, Y(90)], [xo, A.out[1]]].forEach((p) => b.dot(p[0], p[1]));
    b.named(X(75), yI - 14, 'R_{1}');
    if (v('r1')) b.text(X(75), yI + 24, v('r1'), { sz: 12, b: 0, c: vc('r1') || C.muted });
    b.named(xA + 16, yI + 36, 'R_{2}', v('r2'), { a: 'l', vc: vc('r2') });
    b.named(X(163), yI - 19, 'C_{2}', v('c2'), { vc: vc('c2') });
    b.named((xM + xo) / 2, Y(76), 'R_{3}', v('r3'), { vc: vc('r3') });
    b.named((xA + xo) / 2, Y(27), 'C_{1}', v('c1'), { vc: vc('c1') });
  }
  F.mfb = function () {
    const b = K.fig(560, 226, 'Multiple-feedback band-pass filter: R1 in, R2 to ground, C2 to the minus input, and two feedback paths from the output, C1 and R3');
    const C = b.C;
    mfb(b, 20, 0);
    b.lines(416, 52, ['two feedback', 'paths from the', 'output: C_{1} to the', 'junction, R_{3} to', 'the − input'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    return b.svg();
  };
  F.mfbGiven = function () {
    const b = K.fig(560, 226, 'The band-pass filter of the example: two 10 nanofarad capacitors, the three resistors to be found');
    const C = b.C;
    const u = ['= ?', C.accent];
    mfb(b, 20, 0, { c1: ['10 nF'], c2: ['10 nF'], r1: u, r2: u, r3: u });
    b.lines(416, 60, ['wanted:', 'f_{0} = 1 kHz', 'Q = 5', 'gain 1 at f_{0}'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    return b.svg();
  };
  F.mfbSolved = function () {
    const b = K.fig(744, 262, 'The example band-pass filter with its three resistors, and its gain: 0 decibels at 1 kilohertz, 3 decibels down at 905 and 1105 hertz');
    const C = b.C;
    mfb(b, -8, 8, { c1: ['10 nF'], c2: ['10 nF'], r1: ['79.6 kΩ', C.accent], r2: ['1.62 kΩ', C.accent], r3: ['159 kΩ', C.accent] });
    const f0 = 1000, Q = 5, A0 = 1; // the design values, which the three resistors realize
    const e = edges(Q).map((x) => x * f0);
    const P = b.plot({ x: 440, y: 42, w: 288, h: 170, x0: 600, x1: 1500, y0: -20, y1: 3 });
    P.band(e[0], e[1], { c: C.accent, op: 0.1 });
    P.frame().xt([600, 800, 1000, 1200, 1400], (v) => v + (v === 1400 ? ' Hz' : '')).yt([0, -5, -10, -15, -20], dBl).xl('frequency');
    b.text(440, 24, 'Gain of the filter', { a: 'l', sz: 13.5 });
    P.h(-3.01);
    P.curve((f) => dB(A0 * bp2(f / f0, Q)));
    e.forEach((x) => P.ring(x, -3.01));
    b.text(P.X(e[0]) - 7, P.Y(-3) - 7, Math.round(e[0]) + ' Hz', { a: 'r', sz: 12.5, c: C.accent, halo: 1 });
    b.text(P.X(e[1]) + 7, P.Y(-3) - 7, Math.round(e[1]) + ' Hz', { a: 'l', sz: 12.5, c: C.accent, halo: 1 });
    b.dim(P.X(e[0]), P.Y(-11), P.X(e[1]), P.Y(-11), null, { c: C.accent });
    b.text(P.X(f0), P.Y(-11) + 17, 'BW = ' + Math.round(e[1] - e[0]) + ' Hz', { sz: 12.5, c: C.accent, halo: 1 });
    return b.svg();
  };

  /* ------------------------------------------------------------------ twin-T notch */
  /* 392 × 240 at (ox, oy); lab: {R, C, C2, Rh} values; colors: low-pass T accent, high-pass T analog */
  function twinT(b, ox, oy, lab) {
    const C = b.C;
    const X = (v) => ox + v, Y = (v) => oy + v;
    const L = lab || {};
    const yM = Y(118), yT = Y(66), yB = Y(170), xL = X(54), xC = X(140), xR = X(226);
    b.term(X(26), yM);
    b.text(X(26), yM - 13, 'in', { sz: 12.5, c: C.muted });
    b.wire([[X(32), yM], [xL, yM]]);
    b.wire([[xL, yT], [xL, yB]]);
    b.wire([[xR, yT], [xR, yB]]);
    // low-pass T: R, R and 2C to ground
    b.res(xL, yT, xC, yT, { c: C.accent });
    b.res(xC, yT, xR, yT, { c: C.accent });
    b.cap(xC, yT, xC, yT + 36, { c: C.accent });
    b.gnd(xC, yT + 36);
    // high-pass T: C, C and R/2 to ground
    b.cap(xL, yB, xC, yB, { c: C.analog });
    b.cap(xC, yB, xR, yB, { c: C.analog });
    b.res(xC, yB, xC, yB + 44, { c: C.analog, len: 38 });
    b.gnd(xC, yB + 44);
    [[xL, yM], [xC, yT], [xC, yB], [xR, yM]].forEach((p) => b.dot(p[0], p[1]));
    b.named((xL + xC) / 2, yT - 14, 'R', L.R, { c: C.accent, vc: L.vc });
    b.named((xC + xR) / 2, yT - 14, 'R', L.R ? ' ' : '', { c: C.accent });
    b.named(xC + 18, yT + 22, '2C', L.C2, { a: 'l', c: C.accent, vc: L.vc2 });
    b.named((xL + xC) / 2, yB - 18, 'C', L.C, { c: C.analog, vc: L.vc2 });
    b.named((xC + xR) / 2, yB - 18, 'C', L.C ? ' ' : '', { c: C.analog });
    b.named(xC + 16, yB + 26, 'R/2', L.Rh, { a: 'l', c: C.analog, vc: L.vc });
    // follower
    const A = b.oa(X(262), yM + 21, { plusTop: true });
    b.wire([[xR, yM], A.non]);
    b.wire([A.out, [X(378), A.out[1]]]);
    b.wire([[X(356), A.out[1]], [X(356), yM + 76], [X(248), yM + 76], [X(248), A.inv[1]], A.inv]);
    b.dot(X(356), A.out[1]);
    b.term(X(384), A.out[1]);
    b.text(X(384), A.out[1] - 13, 'out', { sz: 12.5, c: C.muted });
  }
  F.twinT = function () {
    const b = K.fig(640, 250, 'Twin-T notch network followed by a voltage follower: a low-pass T of two resistors R with a capacitor 2C to ground, in parallel with a high-pass T of two capacitors C with a resistor R/2 to ground');
    const C = b.C;
    twinT(b, 0, 0);
    b.lines(420, 60, ['low-pass T:', 'R, R and 2C'], { a: 'l', sz: 12.5, c: C.accent, lh: 17 });
    b.lines(420, 108, ['high-pass T:', 'C, C and R/2'], { a: 'l', sz: 12.5, c: C.analog, lh: 17 });
    b.lines(420, 172, ['At f_{0} = 1/(2πRC) the two', 'paths deliver equal and', 'opposite signals: they cancel.'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    return b.svg();
  };
  F.twinTGiven = function () {
    const b = K.fig(640, 250, 'The twin-T notch of the example: 100 nanofarad capacitors and 200 nanofarads in the 2C position, the resistors to be found');
    const C = b.C;
    twinT(b, 0, 0, { C: '100 nF', C2: '200 nF', R: '= ?', Rh: '= ?', vc: C.accent });
    b.lines(420, 100, ['wanted:', 'a notch at 60 Hz'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    return b.svg();
  };
  F.twinTSolved = function () {
    const b = K.fig(640, 250, 'The 60 hertz twin-T notch with its values: 26.5 kilohm resistors and 13.3 kilohms to ground; for 50 hertz, 31.8 and 15.9 kilohms');
    const C = b.C;
    twinT(b, 0, 0, { C: '100 nF', C2: '200 nF', R: '26.5 kΩ', Rh: '13.3 kΩ', vc: C.accent });
    b.lines(420, 64, ['notch at 60 Hz:', 'R = 26.5 kΩ, R/2 = 13.3 kΩ'], { a: 'l', sz: 12.5, c: C.accent, lh: 17 });
    b.lines(420, 118, ['for a 50 Hz line:', 'R = 31.8 kΩ, R/2 = 15.9 kΩ'], { a: 'l', sz: 12.5, c: C.ink, lh: 17 });
    b.lines(420, 172, ['1 % parts: 26.7 kΩ and', '13.3 kΩ put it at 59.6 Hz'], { a: 'l', sz: 12.5, b: 0, c: C.muted, lh: 17 });
    return b.svg();
  };

  /* response of a 60 Hz notch: the plain twin-T (Q = 1/4) and one sharpened by feeding 90 % of the output back
   * to the foot of the network (Q = 1/(4(1 − 0.9)) = 2.5); the depth is limited to about 50 dB, as real parts do */
  F.notch = function () {
    const b = K.fig(700, 316, 'Gain of a 60 hertz notch filter against frequency: the plain twin-T is broad, with feedback the notch is narrow; both are about 50 decibels deep at 60 hertz');
    const C = b.C;
    const P = b.plot({ x: 62, y: 30, w: 400, h: 234, x0: 6, x1: 600, y0: -60, y1: 5, logx: true });
    P.frame().xt([6, 10, 20, 60, 100, 200, 600], (v) => v + (v === 600 ? ' Hz' : '')).yt([0, -10, -20, -30, -40, -50, -60], dBl).xl('frequency');
    P.h(-3.01);
    const H = (Q) => (f) => K.dB(K.stageH({ kind: 'notch', f0: 60, Q }, f));
    P.curve(H(0.25), { c: C.analog, n: 500 });
    P.curve(H(2.5), { c: C.accent, n: 500 });
    edges(0.25).forEach((x) => P.ring(60 * x, -3.01, { c: C.analog, r: 3.5 }));
    edges(2.5).forEach((x) => P.ring(60 * x, -3.01, { c: C.accent, r: 3.5 }));
    b.text(P.X(60) + 10, P.Y(-50) + 4, 'about 50 dB down at 60 Hz', { a: 'l', sz: 12.5, halo: 1 });
    b.text(P.X(60) + 10, P.Y(-50) + 20, '(limited by how well the parts match)', { a: 'l', sz: 12, b: 0, c: C.muted, halo: 1 });
    key(b, 486, 60, 'plain twin-T: Q = 0.25', { c: C.analog, tc: C.analog });
    b.lines(520, 78, ['3 dB down from 14 Hz', 'to 254 Hz: it also cuts', 'wanted signal'], { a: 'l', sz: 12, b: 0, c: C.muted, lh: 16 });
    key(b, 486, 150, 'with feedback: Q = 2.5', { c: C.accent, tc: C.accent });
    b.lines(520, 168, ['90 % of the output returned', 'to the foot of the network:', '3 dB down only from', '49 Hz to 73 Hz'], { a: 'l', sz: 12, b: 0, c: C.muted, lh: 16 });
    return b.svg();
  };
})();
