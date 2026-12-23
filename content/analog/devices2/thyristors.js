/* Lesson: SCRs, triacs and diacs (Analog → Semiconductor devices, Stage 2). */
(function () {
  'use strict';
  const F = EL.dev2Kit.fig;
  const r2 = (v, d) => v.toFixed(d == null ? 2 : d);
  const DEG = Math.PI / 180;

  // The SCR four ways: its layers, the layers split into two transistors, the two-transistor model and the symbol.
  function scrFigure() {
    const b = F(744, 318, 'An SCR drawn four ways. Its four layers, P, N, P, N from anode to cathode, with the gate on the inner P layer. The same layers split into a PNP transistor Q1 and an NPN transistor Q2 that share the two middle layers. The two-transistor model: the collector of Q1 feeds the base of Q2 and the collector of Q2 feeds the base of Q1, so the two hold each other on. The schematic symbol: a diode with a gate lead at the cathode end');
    const C = b.C;
    const P = [C.ptype, C.hole, 'P'], N = [C.ntype, C.electron, 'N'];
    const layer = (x, y, w, h, t) => {
      b.rect(x, y, w, h, { fill: t[0], c: C.ink, w: 1.2 });
      b.text(x + w / 2, y + h / 2 + 5, t[2], { sz: 14, c: t[1], b: 2 });
    };
    const y0 = 86, lh = 36;
    // 1: the four layers
    b.panel(4, 4, 150, 310, 'Four layers');
    [P, N, P, N].forEach((t, i) => layer(44, y0 + i * lh, 64, lh, t));
    b.line(76, y0, 76, 62);
    b.term(76, 58);
    b.text(88, 62, 'A', { a: 'l', sz: 13.5 });
    b.line(76, y0 + 4 * lh, 76, y0 + 4 * lh + 24);
    b.term(76, y0 + 4 * lh + 28);
    b.text(88, y0 + 4 * lh + 33, 'K', { a: 'l', sz: 13.5 });
    b.line(44, y0 + 2.5 * lh, 26, y0 + 2.5 * lh);
    b.term(22, y0 + 2.5 * lh);
    b.text(22, y0 + 2.5 * lh - 11, 'G', { sz: 13.5 });
    b.lines(79, 282, ['anode, gate,', 'cathode'], { sz: 12, c: C.muted, b: 0, lh: 15 });
    // 2: split into two overlapping three-layer stacks
    b.panel(162, 4, 196, 310, 'Split in two');
    const xa = 196, xb = 272, w2 = 56;
    [P, N, P].forEach((t, i) => layer(xa, y0 + i * lh, w2, lh, t));
    [N, P, N].forEach((t, i) => layer(xb, y0 + (i + 1) * lh, w2, lh, t));
    b.line(xa + w2, y0 + 1.5 * lh, xb, y0 + 1.5 * lh, { c: C.analog, w: 2.4 });
    b.line(xa + w2, y0 + 2.5 * lh, xb, y0 + 2.5 * lh, { c: C.accent, w: 2.4 });
    b.line(xa + w2 / 2, y0, xa + w2 / 2, 62);
    b.term(xa + w2 / 2, 58);
    b.text(xa + w2 / 2 + 12, 62, 'A', { a: 'l', sz: 13.5 });
    b.line(xb + w2 / 2, y0 + 4 * lh, xb + w2 / 2, y0 + 4 * lh + 24);
    b.term(xb + w2 / 2, y0 + 4 * lh + 28);
    b.text(xb + w2 / 2 + 12, y0 + 4 * lh + 33, 'K', { a: 'l', sz: 13.5 });
    b.line(xb + w2, y0 + 2.5 * lh, xb + w2 + 10, y0 + 2.5 * lh);
    b.term(xb + w2 + 14, y0 + 2.5 * lh);
    b.text(xb + w2 + 14, y0 + 2.5 * lh - 11, 'G', { sz: 13.5 });
    b.text(xa + w2 / 2, y0 + 3 * lh + 19, 'Q1: PNP', { sz: 12.5 });
    b.text(xb + w2 / 2, y0 + lh - 9, 'Q2: NPN', { sz: 12.5 });
    b.lines(260, 282, ['the middle N and P', 'belong to both'], { sz: 12, c: C.muted, b: 0, lh: 15 });
    // 3: two-transistor model
    b.panel(366, 4, 236, 310, 'Two-transistor model');
    const x1 = 452, y1 = 116, x2 = x1 + 46, y2 = y1 + 84;
    b.raw('<g transform="rotate(180 ' + x1 + ' ' + y1 + ')">');
    b.bjt(x1, y1, { pnp: 1, s: 20 });
    b.raw('</g>');
    const q2 = b.bjt(x2, y2, { s: 20 });
    b.line(x1 - 9, y1 - 32, x1 - 9, 62);
    b.term(x1 - 9, 58);
    b.text(x1 + 3, 62, 'A', { a: 'l', sz: 13.5 });
    b.line(q2.e[0], q2.e[1], q2.e[0], 250);
    b.term(q2.e[0], 254);
    b.text(q2.e[0] + 12, 259, 'K', { a: 'l', sz: 13.5 });
    b.wire([[x1 - 9, y1 + 32], [x1 - 9, y2], q2.b], { c: C.accent, w: 2.4 });
    b.wire([[x1 + 32, y1], [q2.c[0], y1], q2.c], { c: C.analog, w: 2.4 });
    b.arrow(x1 - 9, y1 + 44, x1 - 9, y1 + 62, { c: C.accent, w: 2.4, head: 9 });
    b.arrow(q2.c[0], y1 + 14, q2.c[0], y1 + 32, { c: C.analog, w: 2.4, head: 9 });
    b.dot(x1 - 9, y2, { c: C.accent });
    b.line(x1 - 9, y2, 398, y2);
    b.term(394, y2);
    b.text(394, y2 - 11, 'G', { sz: 13.5 });
    b.text(x1 - 28, y1 - 2, 'Q1', { a: 'r', sz: 13 });
    b.text(x1 - 28, y1 + 14, 'PNP', { a: 'r', sz: 12, c: C.muted, b: 0 });
    b.text(x2 + 28, y2 + 2, 'Q2', { a: 'l', sz: 13 });
    b.text(x2 + 28, y2 + 18, 'NPN', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.lines(484, 282, ['each collector drives', 'the other’s base'], { sz: 12, c: C.muted, b: 0, lh: 15 });
    // 4: symbol
    b.panel(610, 4, 130, 310, 'Symbol');
    const s = b.scr(684, 62, 684, 250, { side: 1, glen: 14 });
    b.term(684, 58);
    b.term(684, 254);
    b.text(696, 62, 'A', { a: 'l', sz: 13.5 });
    b.text(696, 259, 'K', { a: 'l', sz: 13.5 });
    b.term(s.g[0] - 4, s.g[1]);
    b.text(s.g[0] - 4, s.g[1] - 11, 'G', { sz: 13.5 });
    b.lines(675, 282, ['a diode with', 'a gate'], { sz: 12, c: C.muted, b: 0, lh: 15 });
    return b.svg();
  }

  /* Shapes of the thyristor characteristic, in arbitrary units (the real scales differ too much to draw:
   * hundreds of volts blocked, 1–2 V when on). Used for the SCR and, mirrored, for the triac. */
  const TH = {
    IH: 1.4, IL: 2.4,
    block: (vbo) => (v) => (0.3 * v) / 8 + 0.45 * Math.exp((v - vbo) / 0.45), // off state up to breakover at vbo
    von: (i) => 0.75 + 0.07 * i, // on state: voltage at current i
    reverse: (v) => -(0.3 * v) / 8 - 0.45 * Math.exp((v - 8.6) / 0.4), // v = reverse voltage (positive)
  };
  // points of one off-state branch, of its dashed jump to the on state, and of the on-state line
  function thPaths(P, vbo, sgn) {
    const blk = [], jump = [], on = [];
    for (let k = 0; k <= 80; k++) { const v = (vbo * k) / 80; blk.push([P.X(sgn * v), P.Y(sgn * TH.block(vbo)(v))]); }
    const ib = TH.block(vbo)(vbo), ve = TH.von(TH.IH);
    for (let k = 0; k <= 30; k++) { const u = k / 30; jump.push([P.X(sgn * (vbo + (ve - vbo) * u)), P.Y(sgn * (ib + (TH.IH - ib) * Math.pow(u, 1.6)))]); }
    for (let k = 0; k <= 20; k++) { const i = TH.IH + ((9.6 - TH.IH) * k) / 20; on.push([P.X(sgn * TH.von(i)), P.Y(sgn * i)]); }
    return { blk, jump, on };
  }

  // SCR anode characteristic.
  function ivSvg() {
    const b = F(744, 372, 'The SCR characteristic, anode current against anode-to-cathode voltage, not to scale. Forward: with no gate current almost no current flows until the breakover voltage, where the SCR jumps to the on state; with gate current the jump happens at a much lower voltage. In the on state only 1 to 2 volts are across the SCR and the current is set by the load; it must reach the latching current to stay on, and the SCR turns off when it falls below the holding current. Reverse: it blocks like a diode up to the reverse breakdown voltage');
    const C = b.C;
    const R = { x: 40, y: 34, w: 664, h: 300 };
    const P = b.axes(R, { x0: -10, x1: 10.6, y0: -5, y1: 10, xt: [], yt: [], grid: false });
    b.text(R.x + R.w, P.Y(0) - 9, 'V_{AK}', { a: 'r', sz: 13 });
    b.text(P.X(0) - 9, R.y + 8, 'I_{A}', { a: 'r', sz: 13 });
    // reverse side
    const rev = [];
    for (let k = 0; k <= 120; k++) { const v = (9.6 * k) / 120; const i = TH.reverse(v); if (i < -5) break; rev.push([P.X(-v), P.Y(i)]); }
    b.wire(rev, { c: C.analog, w: 2.6 });
    // forward: with gate current, then without
    const g1 = thPaths(P, 3.6, 1), g0 = thPaths(P, 8, 1);
    b.wire(g1.blk, { c: C.accent, w: 2.2 });
    b.wire(g1.jump, { c: C.accent, w: 1.6, dash: '5 4' });
    b.wire(g0.blk, { c: C.analog, w: 2.6 });
    b.wire(g0.jump, { c: C.analog, w: 1.6, dash: '5 4' });
    b.wire(g0.on, { c: C.analog, w: 2.8 });
    // breakover voltages on the axis
    [[8, 'V_{BR(F)}', 'I_{G} = 0', C.analog], [3.6, 'breakover', 'with gate current', C.accent]].forEach(([v, l1, l2, col]) => {
      b.line(P.X(v), P.Y(0) - 5, P.X(v), P.Y(0) + 5, { c: col, w: 1.8 });
      b.text(P.X(v), P.Y(0) + 21, l1, { sz: 12.5, c: col });
      b.text(P.X(v), P.Y(0) + 37, l2, { sz: 12, c: col, b: 0 });
    });
    b.arrow(P.X(7), P.Y(0) + 56, P.X(4.6), P.Y(0) + 56, { c: C.accent, w: 1.8, head: 7 });
    b.text(P.X(5.8), P.Y(0) + 74, 'more gate current', { sz: 12, c: C.accent, b: 0 });
    // holding and latching currents
    [[TH.IL, 'I_{L}: it must reach this to latch', C.ink], [TH.IH, 'I_{H}: below this it turns off', C.bad]].forEach(([i, l, col]) => {
      b.line(P.X(0) - 5, P.Y(i), P.X(TH.von(i)), P.Y(i), { c: col, w: 1.3, dash: '2 3' });
      b.text(P.X(0) - 10, P.Y(i) + 4, l, { a: 'r', sz: 12.5, c: col });
    });
    b.mark(P.X(TH.von(TH.IH)), P.Y(TH.IH), { c: C.bad, r: 4.5 });
    b.text(P.X(2.1), P.Y(8.6), 'ON STATE', { a: 'l', sz: 12.5, c: C.analog });
    b.text(P.X(2.1), P.Y(8.6) + 17, 'only 1–2 V across the SCR;', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(P.X(2.1), P.Y(8.6) + 33, 'the load sets the current', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(P.X(5.9), P.Y(3.4), 'FORWARD BLOCKING', { sz: 12.5 });
    b.text(P.X(5.9), P.Y(3.4) + 17, 'off: only a small leakage current,', { sz: 12, c: C.muted, b: 0 });
    b.text(P.X(5.9), P.Y(3.4) + 33, 'until breakover (the dashed jump)', { sz: 12, c: C.muted, b: 0 });
    b.text(P.X(-4.6), P.Y(0) + 24, 'REVERSE BLOCKING', { sz: 12.5 });
    b.text(P.X(-4.6), P.Y(0) + 41, 'like a diode', { sz: 12, c: C.muted, b: 0 });
    b.text(P.X(-8.5), P.Y(-3.6), 'reverse', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(P.X(-8.5), P.Y(-3.6) + 15, 'breakdown', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(R.x + R.w, R.y + R.h + 30, 'not to scale: blocking voltages are hundreds of volts, the on-state drop 1–2 V', { a: 'r', sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  // Half-wave phase control on a 120 V, 60 Hz line at three firing angles, with the average load voltage.
  function phaseSvg() {
    const VM = 120 * Math.SQRT2;
    const b = F(744, 392, 'Left: an SCR in series with a load on a 120 volt, 60 hertz line, fired by a trigger circuit at the angle alpha. Right: the load voltage over two cycles for three firing angles. Fired at 30 degrees the SCR passes most of each positive half-cycle and the average load voltage is 50 volts. Fired at 90 degrees it passes half of it: 27 volts. Fired at 150 degrees only the tail is left: 3.6 volts. The negative half-cycles are always blocked');
    const C = b.C;
    b.panel(4, 4, 200, 384, 'Half-wave control');
    b.panel(212, 4, 528, 384, 'Load voltage at three firing angles');
    // circuit: source, load, SCR in one loop; the trigger circuit drives the gate
    const xs = 44, xr = 160, yT = 86, yB = 262;
    b.ac(xs, 174);
    b.wire([[xs, 159], [xs, yT], [84, yT]]);
    b.rect(84, yT - 17, 56, 34, { fill: C.panel, c: C.ink, w: 1.6, r: 6 });
    b.text(112, yT + 5, 'load', { sz: 13 });
    b.wire([[140, yT], [xr, yT], [xr, 104]]);
    b.wire([[xs, 189], [xs, yB], [xr, yB]]);
    const s = b.scr(xr, 104, xr, 200, { side: 1, glen: 4 });
    b.line(xr, 200, xr, yB);
    b.rect(78, 196, 54, 36, { fill: C.bg, c: C.accent, w: 1.6, r: 6 });
    b.text(105, 211, 'trigger', { sz: 12, c: C.accent });
    b.text(105, 226, 'at α', { sz: 12, c: C.accent });
    b.wire([s.g, [105, s.g[1]], [105, 196]], { c: C.accent });
    b.text(102, 58, '120 V, 60 Hz line', { sz: 12.5 });
    b.text(xr + 14, 122, 'A', { a: 'l', sz: 12.5 });
    b.text(xr + 14, 192, 'K', { a: 'l', sz: 12.5 });
    b.text(s.g[0] - 2, s.g[1] - 8, 'G', { a: 'r', sz: 12.5 });
    b.lines(104, 310, ['α: the firing angle, counted', 'from the zero crossing.', 'Conduction angle = 180° − α'], { sz: 12, c: C.muted, b: 0, lh: 17 });
    // waveforms: two cycles, 33.3 ms
    const x0 = 262, w = 446;
    const X = (deg) => x0 + (deg / 720) * w;
    [30, 90, 150].forEach((al, k) => {
      const yc = 96 + k * 104, amp = 34;
      const Y = (v) => yc - (v / VM) * amp;
      const avg = (VM / (2 * Math.PI)) * (1 + Math.cos(al * DEG));
      b.line(x0, yc, x0 + w, yc, { c: C.muted, w: 1.3 });
      b.line(x0, yc - amp - 6, x0, yc + amp + 6, { c: C.muted, w: 1.3 });
      const line = [];
      for (let d = 0; d <= 720; d += 3) line.push([X(d), Y(VM * Math.sin(d * DEG))]);
      b.wire(line, { c: C.muted, w: 1.4, dash: '4 4' });
      [0, 360].forEach((o) => {
        const seg = [[X(o + al), yc]];
        for (let d = al; d <= 180; d += 2) seg.push([X(o + d), Y(VM * Math.sin(d * DEG))]);
        b.area(seg.concat([[X(o + 180), yc]]), { c: C.analog, op: 0.22 });
        b.wire(seg, { c: C.analog, w: 2.6 });
        b.line(X(o + al), yc + 3, X(o + al), yc + 20, { c: C.accent, w: 1.6 });
        if (!o) b.text(X(al) + (al > 90 ? -6 : 6), yc + 17, 'fired', { a: al > 90 ? 'r' : 'l', sz: 12, c: C.accent });
      });
      b.line(x0, Y(avg), x0 + w, Y(avg), { c: C.good, w: 1.6, dash: '7 4' });
      b.text(x0 - 6, Y(VM) + 4, '170 V', { a: 'r', sz: 11.5, c: C.muted, b: 0, mono: 1 });
      b.text(x0 + 6, yc - amp - 12, 'α = ' + al + '°: conducts for ' + (180 - al) + '° of each cycle', { a: 'l', sz: 13 });
      b.text(x0 + w, yc - amp - 12, 'average ' + (avg >= 10 ? Math.round(avg) : r2(avg, 1)) + ' V', { a: 'r', sz: 13, c: C.good });
    });
    [0, 180, 360, 540, 720].forEach((d) => {
      b.line(X(d), 338, X(d), 344, { c: C.muted, w: 1.3 });
      b.text(X(d), 358, r2(d / 21.6, d % 360 ? 1 : d === 0 ? 0 : 1) + (d === 720 ? ' ms' : ''), { sz: 11.5, c: C.muted, b: 0, mono: 1 });
    });
    b.line(x0, 338, x0 + w, 338, { c: C.muted, w: 1.3 });
    b.text(x0, 378, 'dashed: the line voltage', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(x0 + 170, 378, 'orange: what the load gets', { a: 'l', sz: 12, c: C.analog, b: 0 });
    b.text(x0 + w, 378, 'green: its average', { a: 'r', sz: 12, c: C.good, b: 0 });
    return b.svg();
  }

  // A triac as two SCRs in inverse parallel, its symbol, and its characteristic (the SCR's forward curve, both ways).
  function triacSvg() {
    const b = F(744, 330, 'Left: two SCRs connected in inverse parallel between the terminals MT2 and MT1 with their gates joined behave like one triac, shown beside them as its symbol with terminals MT2, MT1 and gate. Right: the triac characteristic, not to scale. It is the same in both directions: it blocks until breakover or until a gate pulse fires it, then conducts with only 1 to 2 volts across it, whichever main terminal is positive');
    const C = b.C;
    b.panel(4, 4, 330, 322, 'Two SCRs back to back, in one chip');
    b.panel(342, 4, 398, 322, 'The same curve in both directions');
    // two SCRs in inverse parallel
    const xa = 74, xb = 138, yT = 84, yB = 240, xm = (xa + xb) / 2;
    const s1 = b.scr(xa, yT, xa, yB, { side: 1, glen: 8 });
    const s2 = b.scr(xb, yB, xb, yT, { side: -1, glen: 2 });
    b.wire([[xa, yT], [xb, yT]]);
    b.wire([[xa, yB], [xb, yB]]);
    b.dot(xm, yT);
    b.dot(xm, yB);
    b.line(xm, yT, xm, 64);
    b.term(xm, 60);
    b.text(xm + 12, 64, 'MT2', { a: 'l', sz: 13 });
    b.line(xm, yB, xm, 262);
    b.term(xm, 266);
    b.text(xm + 12, 271, 'MT1', { a: 'l', sz: 13 });
    b.wire([s2.g, [s2.g[0], 216], [28, 216]], { c: C.accent, w: 1.8 });
    b.wire([s1.g, [s1.g[0], 216]], { c: C.accent, w: 1.8 });
    b.dot(s1.g[0], 216, { c: C.accent, r: 3 });
    b.term(24, 216);
    b.text(24, 205, 'G', { sz: 13, c: C.accent });
    b.text(196, 168, '=', { sz: 22 });
    const t = b.triac(266, 84, 266, 240, { side: 1, glen: 12 });
    b.line(266, 84, 266, 64);
    b.term(266, 60);
    b.text(278, 64, 'MT2', { a: 'l', sz: 13 });
    b.line(266, 240, 266, 262);
    b.term(266, 266);
    b.text(278, 271, 'MT1', { a: 'l', sz: 13 });
    b.term(t.g[0] - 4, t.g[1]);
    b.text(t.g[0] - 4, t.g[1] + 20, 'G', { sz: 13, c: C.accent });
    b.text(266, 302, 'triac', { sz: 13 });
    b.text(106, 302, 'one conducts each way', { sz: 12, c: C.muted, b: 0 });
    // characteristic
    const R = { x: 362, y: 50, w: 358, h: 236 };
    const P = b.axes(R, { x0: -10.4, x1: 10.4, y0: -10.4, y1: 10.4, xt: [], yt: [], grid: false });
    b.text(R.x + R.w, P.Y(0) - 8, 'V', { a: 'r', sz: 13 });
    b.text(R.x, R.y + R.h + 26, 'V: MT2 measured from MT1', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(P.X(0) - 8, R.y + 8, 'I', { a: 'r', sz: 13 });
    [1, -1].forEach((sg) => {
      const g1 = thPaths(P, 3.6, sg), g0 = thPaths(P, 8, sg);
      b.wire(g1.blk, { c: C.accent, w: 2 });
      b.wire(g1.jump, { c: C.accent, w: 1.5, dash: '5 4' });
      b.wire(g0.blk, { c: C.analog, w: 2.6 });
      b.wire(g0.jump, { c: C.analog, w: 1.5, dash: '5 4' });
      b.wire(g0.on, { c: C.analog, w: 2.8 });
      b.line(P.X(sg * 8), P.Y(0) - 5, P.X(sg * 8), P.Y(0) + 5, { c: C.analog, w: 1.8 });
      b.text(P.X(sg * 8), P.Y(0) + (sg > 0 ? 21 : -12), (sg > 0 ? '+' : '−') + 'V_{BO}', { sz: 12.5, c: C.analog });
    });
    b.text(P.X(2.2), P.Y(8.4), 'ON, MT2 positive', { a: 'l', sz: 12.5, c: C.analog });
    b.text(P.X(-2.2), P.Y(-8.4) + 8, 'ON, MT2 negative', { a: 'r', sz: 12.5, c: C.analog });
    b.text(P.X(3.2), P.Y(3.6), 'a gate pulse fires it', { a: 'l', sz: 12, c: C.accent });
    b.text(P.X(3.2), P.Y(3.6) + 16, 'far below V_{BO}', { a: 'l', sz: 12, c: C.accent });
    b.text(P.X(-3.2), P.Y(-3.6) - 10, 'the same with', { a: 'r', sz: 12, c: C.accent });
    b.text(P.X(-3.2), P.Y(-3.6) + 6, 'the voltage reversed', { a: 'r', sz: 12, c: C.accent });
    b.text(R.x + R.w, R.y + R.h + 26, 'not to scale', { a: 'r', sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  // The diac, and how it times the gate pulse in a dimmer: capacitor voltage v_C from RC·dv/dt + v = V_m sin ωt,
  // starting each half-cycle at zero; the diac fires when v_C reaches ±32 V.
  function diacSvg() {
    const VM = 120 * Math.SQRT2, VBO = 32, W = 2 * Math.PI * 60, CAP = 0.1e-6;
    const vc = (tau) => (deg) => {
      const t = (deg * DEG) / W, x = W * tau, phi = Math.atan(x);
      return (VM / Math.sqrt(1 + x * x)) * (Math.sin(W * t - phi) + Math.sin(phi) * Math.exp(-t / tau));
    };
    const fire = (tau) => { let d = 0; while (d < 180 && vc(tau)(d) < VBO) d += 0.1; return d; };
    const b = F(744, 392, 'Left: the diac symbol, two terminals and no gate, and its characteristic, the same in both directions: almost no current until the breakover voltage of about 32 volts, then the voltage snaps back by several volts while the current rises. Right: one cycle of a 120 volt dimmer for two knob settings. The capacitor voltage rises behind the line voltage; when it reaches plus or minus 32 volts the diac fires the triac, and the lamp gets the rest of the half-cycle. With 20 kilohms the diac fires at about 35 degrees; with 200 kilohms the capacitor charges more slowly and it fires at about 126 degrees');
    const C = b.C;
    b.panel(4, 4, 250, 384, 'The diac');
    b.panel(262, 4, 478, 384, 'Timing the gate pulse: one cycle at two knob settings');
    // symbol
    b.triac(52, 50, 52, 130, { diac: 1 });
    b.term(52, 50);
    b.term(52, 130);
    b.lines(92, 80, ['two terminals,', 'no gate: it fires', 'on voltage alone'], { a: 'l', sz: 12, c: C.muted, b: 0, lh: 16 });
    // characteristic: leakage up to breakover, snap back by 6 V, then a steep on-state line (volts, mA)
    const R = { x: 24, y: 166, w: 214, h: 176 };
    const P = b.axes(R, { x0: -44, x1: 44, y0: -22, y1: 22, xt: [], yt: [], grid: false });
    b.text(R.x + R.w, P.Y(0) - 8, 'V', { a: 'r', sz: 13 });
    b.text(P.X(0) + 8, R.y + 8, 'I', { a: 'l', sz: 13 });
    [1, -1].forEach((sg) => {
      const pts = [[0, 0], [VBO, 0.8]].map((p) => [P.X(sg * p[0]), P.Y(sg * p[1])]);
      b.wire(pts, { c: C.analog, w: 2.6 });
      const jump = [];
      for (let k = 0; k <= 20; k++) { const u = k / 20; jump.push([P.X(sg * (VBO - 6 * u)), P.Y(sg * (0.8 + 3.2 * u * u))]); }
      b.wire(jump, { c: C.analog, w: 1.6, dash: '4 3' });
      b.wire([[P.X(sg * 26), P.Y(sg * 4)], [P.X(sg * 29), P.Y(sg * 20)]], { c: C.analog, w: 2.6 });
      b.line(P.X(sg * VBO), P.Y(0) - 5, P.X(sg * VBO), P.Y(0) + 5, { c: C.ink, w: 1.6 });
      b.text(P.X(sg * VBO), P.Y(0) + (sg > 0 ? 20 : -11), (sg > 0 ? '+' : '−') + '32 V', { sz: 12.5 });
    });
    b.text(P.X(-4), P.Y(13), 'snaps back', { a: 'r', sz: 12, c: C.muted, b: 0 });
    b.text(P.X(-4), P.Y(13) + 15, 'and conducts', { a: 'r', sz: 12, c: C.muted, b: 0 });
    b.text(R.x + R.w / 2, 366, 'breakover V_{BO} ≈ 32 V, either way', { sz: 12.5 });
    // timing
    const x0 = 318, w = 392;
    const X = (deg) => x0 + (deg / 360) * w;
    [[20e3, 'Knob toward bright: R = 20 kΩ'], [200e3, 'Knob toward dim: R = 200 kΩ']].forEach(([res, title], k) => {
      const tau = res * CAP, al = fire(tau);
      const yc = 118 + k * 152, amp = 50;
      const Y = (v) => yc - (v / VM) * amp;
      b.line(x0, yc, x0 + w, yc, { c: C.muted, w: 1.3 });
      b.line(x0, yc - amp - 6, x0, yc + amp + 6, { c: C.muted, w: 1.3 });
      const line = [];
      for (let d = 0; d <= 360; d += 2) line.push([X(d), Y(VM * Math.sin(d * DEG))]);
      b.wire(line, { c: C.muted, w: 1.4, dash: '4 4' });
      [VBO, -VBO].forEach((v) => b.line(x0, Y(v), x0 + w, Y(v), { c: C.field, w: 1.2, dash: '2 4' }));
      [1, -1].forEach((sg) => {
        const o = sg > 0 ? 0 : 180;
        const seg = [[X(o + al), yc]];
        for (let d = al; d <= 180; d += 2) seg.push([X(o + d), Y(sg * VM * Math.sin(d * DEG))]);
        seg.push([X(o + 180), yc]);
        b.area(seg, { c: C.analog, op: 0.2 });
        b.wire(seg, { c: C.analog, w: 2.4 });
        const cap = [];
        for (let d = 0; d <= al; d += 1) cap.push([X(o + d), Y(sg * vc(tau)(d))]);
        cap.push([X(o + al), Y(sg * VBO)]);
        // after the diac fires the capacitor is discharged through it and the triac
        cap.push([X(o + al) + 2, Y(sg * 6)]);
        for (let d = al + 2; d <= 180; d += 2) cap.push([X(o + d), Y(sg * 6 * Math.exp(-((d - al) * DEG) / W / tau))]);
        b.wire(cap, { c: C.accent, w: 2.4 });
        b.ring(X(o + al), Y(sg * VBO), { c: C.accent, r: 3.6 });
      });
      b.text(x0 + 4, yc - amp - 14, title, { a: 'l', sz: 13 });
      b.text(x0 + w, yc - amp - 14, 'fires at ' + Math.round(al) + '°', { a: 'r', sz: 13, c: C.accent });
      b.text(x0 - 6, Y(VM) + 4, '170 V', { a: 'r', sz: 11.5, c: C.muted, b: 0, mono: 1 });
      b.text(x0 + w + 4, Y(VBO) + 1, '+32', { a: 'l', sz: 11.5, c: C.field, b: 0, mono: 1 });
      b.text(x0 + w + 4, Y(-VBO) + 8, '−32', { a: 'l', sz: 11.5, c: C.field, b: 0, mono: 1 });
      [0, 90, 180, 270, 360].forEach((d) => {
        b.line(X(d), yc - 3, X(d), yc + 3, { c: C.muted, w: 1.3 });
        if (k === 1) b.text(X(d), yc + amp + 22, d + '°', { sz: 11.5, c: C.muted, b: 0, mono: 1 });
      });
    });
    b.text(x0, 372, 'dashed: line voltage', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(x0 + 150, 372, 'blue: capacitor', { a: 'l', sz: 12, c: C.accent, b: 0 });
    b.text(x0 + w, 372, 'orange: lamp', { a: 'r', sz: 12, c: C.analog, b: 0 });
    return b.svg();
  }

  // Lamp dimmer: triac + RC + diac, with snubber and interference choke.
  function dimmerSvg() {
    const b = F(700, 300, 'A lamp dimmer: AC line, interference choke and lamp in series with a triac; an RC network of resistor, potentiometer and capacitor across the triac drives its gate through a diac; an RC snubber sits across the triac');
    const C = b.C;
    const xs = 52, xr = 330, xtr = 500, xsn = 606, yT = 62, yB = 250, yN = 158;
    b.ac(xs, 156);
    b.wire([[xs, 141], [xs, yT], [96, yT]]);
    b.wire([[xs, 171], [xs, yB], [xsn, yB]]);
    b.text(xs + 22, 152, '120 V', { a: 'l', sz: 12.5 });
    b.text(xs + 22, 168, 'AC line', { a: 'l', sz: 12.5 });
    b.coil(96, yT, 152, yT, { n: 4, r: 7 });
    b.text(124, yT - 16, 'choke L', { sz: 12.5 });
    b.line(152, yT, 196, yT);
    b.lamp(210, yT, { r: 14 });
    b.text(210, yT + 34, 'lamp', { sz: 12.5 });
    b.wire([[224, yT], [xsn, yT]]);
    // timing network: resistor with potentiometer, then the capacitor
    b.dot(xr, yT);
    b.res(xr, yT, xr, yN - 22, { len: 44 });
    b.arrow(xr - 20, 126, xr + 20, 86, { c: C.accent, w: 1.8, head: 7 });
    b.text(xr - 26, 104, 'R + knob', { a: 'r', sz: 12.5 });
    b.line(xr, yN - 22, xr, yN);
    b.dot(xr, yN);
    b.cap(xr, yN, xr, yB);
    b.text(xr - 20, (yN + yB) / 2 + 5, 'C', { a: 'r', sz: 13 });
    b.dot(xr, yB);
    // diac from the capacitor to the gate
    b.triac(xr, yN, xr + 96, yN, { diac: 1 });
    b.text(xr + 48, yN - 24, 'diac', { sz: 12.5 });
    // triac across the line side of the lamp
    const t = b.triac(xtr, yT, xtr, yB, { side: 1, glen: 8 });
    b.dot(xtr, yT);
    b.dot(xtr, yB);
    b.wire([[xr + 96, yN], [t.g[0] - 16, yN], [t.g[0] - 16, t.g[1]], t.g]);
    b.text(xtr + 26, 142, 'MT2', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(xtr + 26, 178, 'MT1', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(xtr + 26, 216, 'triac', { a: 'l', sz: 12.5 });
    // snubber
    b.dot(xsn, yT);
    b.res(xsn, yT, xsn, 150, { len: 40 });
    b.cap(xsn, 150, xsn, yB);
    b.dot(xsn, yB);
    b.text(xsn + 16, 112, 'R_{s}', { a: 'l', sz: 13 });
    b.text(xsn + 20, 205, 'C_{s}', { a: 'l', sz: 13 });
    b.text(xsn, yB + 24, 'snubber', { sz: 12.5, c: C.muted });
    b.text(xr + 20, yB + 24, 'timing network', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  EL.lesson({
    id: 'thyristors',
    subcategory: 'semiconductors',
    title: 'SCRs, triacs and diacs',
    summary: 'Thyristors are four-layer switches that latch: one gate pulse turns them on and they stay on until the current stops. They control AC line power in dimmers, motor speed controls, heaters and protection circuits.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Explain how an SCR latches using its PNPN structure and the two-transistor model, and define gate trigger, latching and holding current',
      'Describe the ways to turn an SCR off, including natural commutation on AC',
      'Calculate the average output of a half-wave SCR phase controller and the power delivered by a triac controller from the firing angle',
      'Explain how a triac and a diac work together in a lamp dimmer, and why snubbers and filters are added',
      'Recognize the hazards of line-voltage thyristor circuits and the precautions they need',
    ],
    references: [
      { book: 'grob', where: 'Chapter 32, sections 32-1 Diacs, 32-2 SCRs and Their Characteristics and 32-3 Triacs' },
      { book: 'floyd', where: 'Chapter 21, section 21-6 Power-Control Circuits (SCR, triac, phase control)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.4 Thyristors: 4.4.1 Introduction, 4.4.2 Silicon-Controlled Rectifiers, 4.4.3 Silicon-Controlled Switches, 4.4.4 Triacs, 4.4.5 Four-Layer Diodes and Diacs)' },
    ],
    tags: ['thyristor', 'SCR', 'triac', 'diac', 'phase control', 'holding current', 'snubber', 'dimmer'],
    blocks: [
      { type: 'text', md:
        'A transistor switch needs its base or gate drive for as long as it stays on. A [[thyristor]] needs only a nudge. Give its gate a short pulse and it switches on — and then it **stays on by itself** until the current through it falls to almost nothing. It behaves like a latch, the electronic cousin of a mechanical toggle switch that clicks over and stays.\n\n' +
        'That makes thyristors ideal for controlling **AC power**. The line current falls to zero 120 times a second anyway (100 times where the line frequency is 50 Hz), so a thyristor switched on part-way through each half-cycle turns itself off at the end of it, ready to be fired again. Lamp dimmers, the speed controls of power tools and kitchen mixers, electric heater controls and battery chargers all work this way. This lesson covers the three most common members of the family: the [[SCR]], the [[triac]] and the [[diac]].' },

      { type: 'text', md:
        '## The SCR: four layers that latch\n\n' +
        'A **silicon-controlled rectifier** is a sandwich of four alternating layers, P–N–P–N, with three terminals: the **anode** (outer P), the **cathode** (outer N) and the **gate** (the inner P layer). The symbol is a diode with a gate lead: it conducts only from anode to cathode, like a rectifier — but only once it has been told to.\n\n' +
        'The neat way to see why it latches is to split the four layers into two overlapping transistors. The top three layers (P–N–P) form a PNP transistor Q1; the bottom three (N–P–N) an NPN transistor Q2. Each transistor’s collector drives the other’s base.' },
      { type: 'figure', svg: scrFigure(), caption: 'The SCR. The middle N and P layers are shared, so the PNPN stack behaves like a PNP transistor (Q1) and an NPN transistor (Q2) connected in a loop: the collector of each feeds the base of the other (the blue and orange wires).' },
      { type: 'steps', title: 'Regeneration: how a gate pulse turns it on', items: [
        { title: 'Off', md: 'With no gate current, both transistors are cut off. The middle junction is reverse-biased and blocks: the SCR is in its **forward blocking** state with almost the whole supply across it.' },
        { title: 'Gate pulse', md: 'A gate current flows into the base of Q2. Q2 conducts, and its collector current is drawn out of the base of Q1.' },
        { title: 'Feedback', md: 'Q1 now conducts too, and its collector current flows into the base of Q2 — adding to the gate current.' },
        { title: 'Latched', md: 'Within about a microsecond both transistors are driven into saturation. Each now supplies the other’s base current, so the gate is no longer needed: the SCR is **latched** on, with only about 1–2 V across it.' },
      ] },
      { type: 'sim', id: 'scr-latch', caption: 'A DC latching circuit. Press **Trigger**: the lamp lights and stays lit after the pulse ends. Press **Reset** to break the anode current. Then lower the supply slowly while it is on to find the holding current, or raise the lamp resistance until the SCR can no longer latch.' },
      { type: 'text', md:
        '## Turning on, staying on, turning off\n\n' +
        'Three currents describe the behavior, all on the datasheet:\n\n' +
        '* [[Gate trigger current]] $I_{GT}$ — the gate current needed to fire the SCR (from a few microamps for sensitive-gate types to tens of milliamps for big ones), at a gate voltage $V_{GT}$ of about 0.7–1.5 V.\n' +
        '* **Latching current** $I_L$ — the anode current that must be reached *while the gate pulse lasts* for the SCR to stay on afterward.\n' +
        '* [[Holding current]] $I_H$ — the smallest anode current that keeps it on once latched. It is a little less than $I_L$.\n\n' +
        'Once latched, the gate has lost control. The only way to turn an SCR off is to make the anode current fall below $I_H$ for long enough — this is called [[commutation]]:\n\n' +
        '* **Anode current interruption**: open a switch in series with the anode, or short the SCR briefly with a switch across it.\n' +
        '* **Forced commutation**: a charged capacitor is switched across the SCR to reverse-bias it for a few microseconds (used in DC inverters and choppers).\n' +
        '* **Natural (line) commutation**: on AC the current falls to zero at the end of every half-cycle, so the SCR turns itself off automatically. This is why thyristors are at home on the AC line.' },
      { type: 'figure', svg: ivSvg(), caption: 'SCR characteristic. In forward blocking almost no current flows until the [[breakover voltage]] $V_{BR(F)}$; gate current lowers it dramatically, which is how the gate fires the SCR at a safe, low voltage. Once on, the voltage drops to 1–2 V; if the current falls below $I_H$ it turns off. In reverse it blocks like a diode.' },
      { type: 'callout', kind: 'warning', title: 'Unwanted triggering', md: 'Gate current is the proper way to fire an SCR, but not the only one. Exceeding the forward breakover voltage, a very fast-rising anode voltage (high **dv/dt**, which pushes current through the junction capacitance into the gate region) and high temperature can all fire it by themselves. A resistor from gate to cathode and a [[snubber]] across the device guard against false triggering.' },
      { type: 'check', question: { type: 'mcq', q: 'An SCR in a DC circuit is latched on with 50 mA flowing. Its holding current is 6 mA. Which action turns it off?', choices: [
        'Briefly opening a switch in series with the anode',
        'Removing the gate current',
        'Applying a larger gate current',
        'Reducing the load current from 50 mA to 20 mA',
      ], answer: 0, explain: 'Once latched, the gate has no control, so changing the gate current does nothing. 20 mA is still above the 6 mA holding current. Interrupting the anode current — even for a moment — drops it below $I_H$ and the SCR turns off.' } },
      { type: 'reveal', title: 'Dig deeper: two classic DC circuits', md:
        '**Latching alarm.** A door or window sensor feeds a small current into the gate of an SCR whose anode circuit contains a buzzer. A burglar who closes the door again cannot stop the alarm: the SCR has latched. Only a key-operated reset switch in the anode circuit silences it — exactly the circuit in the sim above.\n\n' +
        '**Crowbar protection.** An SCR is connected straight across a power-supply output, with a Zener diode and resistor driving its gate. If a fault makes the output rise above the Zener voltage, the SCR fires and short-circuits the rail like a crowbar thrown across it, blowing a fuse within milliseconds and saving the expensive circuits downstream.' },

      { type: 'text', md:
        '## AC phase control\n\n' +
        'On AC, an SCR can only conduct in the half-cycles when its anode is positive. If it is fired at the very start of each positive half-cycle it acts as a plain half-wave rectifier. If the gate pulse is delayed, the SCR blocks for part of the half-cycle and conducts for the rest.\n\n' +
        'The delay, measured in degrees of the AC cycle from the zero crossing, is the [[firing angle]] α. The part of the half-cycle during which it conducts is the **conduction angle**, $180° - α$. Change α and you change how much of each half-cycle reaches the load: that is [[phase control]]. Fire early (small α) for full power, late (α near 180°) for very little.' },
      { type: 'formula', tex: 'V_{avg} = \\frac{V_m}{2\\pi}(1 + \\cos\\alpha) \\qquad \\text{conduction angle} = 180° - \\alpha', caption: 'Average (DC) load voltage of a half-wave SCR phase controller, resistive load', where: [['V_{avg}', 'average voltage across the load (V)'], ['V_m', 'peak value of the AC supply (V); $V_m = \\sqrt{2}\\,V_{rms}$'], ['\\alpha', 'firing angle (degrees or radians)']] },
      { type: 'figure', svg: phaseSvg(), caption: 'Half-wave phase control on a 120 V, 60 Hz line (peak 170 V). The SCR blocks until it is fired, then conducts to the end of the positive half-cycle and turns itself off at the zero crossing. The later it is fired, the smaller the piece of each cycle the load gets, and the lower the average voltage.' },
      { type: 'example', title: 'Speed control for a 24 V DC motor', problem: 'An SCR feeds a small DC motor (treat it as resistive) from a 24 V RMS transformer winding. Find the average voltage for firing angles of 0°, 60° and 90°.', steps: [
        'Peak voltage: $V_m = \\sqrt{2} \\times 24 = 33.9$ V.',
        'α = 0°: $V_{avg} = \\frac{33.9}{2\\pi}(1 + 1) = 10.8$ V — the same as a half-wave rectifier ($V_m/\\pi$).',
        'α = 60°: $\\cos 60° = 0.5$, so $V_{avg} = 5.40 \\times 1.5$ = **8.1 V**.',
        'α = 90°: $\\cos 90° = 0$, so $V_{avg} = 5.40 \\times 1$ = **5.4 V** — exactly half the maximum.',
      ], answer: '10.8 V, 8.1 V and 5.4 V: delaying the firing angle smoothly reduces the average voltage.' },

      { type: 'text', md:
        '## Triacs: conducting both ways\n\n' +
        'An SCR wastes the negative half-cycles. A **triac** is, in effect, two SCRs connected in inverse parallel on one chip, with a single gate. Its main terminals are called **MT1** and **MT2** (not anode and cathode, because current flows both ways), and the gate is referred to MT1. A gate pulse of either polarity fires it in either direction, so one triac controls both half-cycles: **full-wave phase control**. Like the SCR, it turns off by itself whenever the current passes through zero.\n\n' +
        'A lamp or heater does not care about the average voltage of a symmetrical waveform (it is zero); it cares about the [[RMS value]], which sets the power.' },
      { type: 'figure', svg: triacSvg(), caption: 'A triac behaves like two SCRs in inverse parallel sharing one gate, so its characteristic is the SCR’s forward curve repeated in both directions. In either direction, a gate pulse switches it on and it stays on until the current falls to zero.' },
      { type: 'formula', tex: 'P = P_{full} \\left( 1 - \\frac{\\alpha}{\\pi} + \\frac{\\sin 2\\alpha}{2\\pi} \\right) \\qquad V_{rms(load)} = V_{rms}\\sqrt{1 - \\frac{\\alpha}{\\pi} + \\frac{\\sin 2\\alpha}{2\\pi}}', caption: 'Power in a resistive load with full-wave (triac) phase control; α in radians', where: [['P', 'power delivered to the load (W)'], ['P_{full}', 'power with the load connected directly to the AC line, $V_{rms}^2/R$ (W)'], ['\\alpha', 'firing angle in radians (π rad = 180°)'], ['V_{rms(load)}', 'RMS voltage across the load (V)']] },
      { type: 'sim', id: 'phase-control', caption: 'Phase control. Drag the firing angle and watch the shaded part of each half-cycle — that is what reaches the lamp. Switch between triac (full-wave) and SCR (half-wave), and try the dimmer-knob mode, where a pot and capacitor delay the trigger.' },
      { type: 'example', title: 'Dimming a lamp', problem: 'A triac dimmer controls a 60 W, 120 V lamp (assume its resistance stays at $120^2/60 = 240\\ \\Omega$). Find the lamp power at α = 90° and α = 120°.', steps: [
        'α = 90° = π/2: $1 - 0.5 + \\sin(180°)/(2\\pi) = 0.5$, so $P = 0.5 \\times 60$ = **30 W**. The load RMS voltage is $120\\sqrt{0.5}$ = 84.9 V.',
        'α = 120° = 2π/3: $1 - 0.667 + \\sin(240°)/(2\\pi) = 0.333 - 0.866/6.283 = 0.333 - 0.138 = 0.195$.',
        '$P = 0.195 \\times 60$ = **11.7 W**.',
        'Notice the S-shaped curve: from 0° to 30° the power barely changes (it is still 97 %), while the middle range changes quickly.',
      ], answer: '30 W at 90°, about 11.7 W at 120°. (A real filament’s resistance falls as it cools, so the dim settings give a little more power than this.)' },
      { type: 'check', question: { type: 'numeric', q: 'A triac controls a 1000 W heater (rated at the line voltage) with a firing angle of 60°. What power does the heater take? (Assume the heater’s resistance is constant.)', answer: 804, unit: 'W', tolerance: 0.02, calc: [{ expr: '1-60/180+sin(2*60)/(2*pi)', label: 'Power fraction', eng: false }, { expr: '1000*Ans', label: '$P$' }], hint: 'Convert 60° to radians (π/3) and use the power fraction formula.', explain: 'Fraction $= 1 - \\frac{1}{3} + \\frac{\\sin 120°}{2\\pi} = 0.667 + 0.138 = 0.804$, so $P = 0.804 \\times 1000 = 804$ W.' } },

      { type: 'text', md:
        '## Diacs and the lamp dimmer\n\n' +
        'A triac needs a sharp, well-defined gate pulse at the same angle in every half-cycle. The cheap way to make one is a **diac**: a two-terminal, bidirectional trigger device with no gate. It blocks in both directions until the voltage across it reaches its breakover voltage $V_{BO}$ (about 30–35 V), then snaps on, its voltage dropping by several volts. That sudden drop dumps the charge of a capacitor into the triac gate as a clean pulse.\n\n' +
        'In a household dimmer a resistor and potentiometer charge a capacitor from the AC line. The capacitor voltage lags behind the line voltage; the more resistance, the bigger the lag and the smaller its peak. Each half-cycle, when the capacitor reaches $\\pm V_{BO}$ the diac fires the triac. Turning the knob toward dim adds resistance, delays the firing and dims the lamp; turning it toward bright removes resistance, so the diac fires earlier in each half-cycle.' },
      { type: 'figure', svg: diacSvg(), caption: 'Left: the diac passes almost no current until $\\pm V_{BO}$, then snaps back to a lower voltage while the current rises. Right: in a dimmer the capacitor voltage creeps up behind the line voltage and the diac fires the triac when it reaches 32 V. More resistance means slower charging and a later pulse. (Simplified: the capacitor is taken to start each half-cycle empty, with C = 0.1 µF.)' },
      { type: 'figure', svg: dimmerSvg(), caption: 'A complete lamp dimmer. The RC network sets the firing angle, the diac turns the capacitor voltage into a sharp gate pulse, the snubber $R_s C_s$ slows down voltage changes across the triac, and the choke L softens the sudden current steps that would otherwise radiate radio interference.' },
      { type: 'table', head: ['', 'SCR', 'Triac', 'Diac'], rows: [
        ['Layers / terminals', 'PNPN; anode, cathode, gate', 'two SCR structures in inverse parallel; MT1, MT2, gate', 'three layers, the same in both directions (like a transistor with no base lead); two terminals, no gate'],
        ['Conducts', 'anode → cathode only', 'both directions', 'both directions, above $V_{BO}$'],
        ['Turned on by', 'gate current (positive)', 'gate current of either polarity', 'voltage reaching $\\pm V_{BO}$ (≈ 30 V)'],
        ['Turned off by', 'anode current < $I_H$', 'main current < $I_H$ (each zero crossing)', 'current falling below holding value'],
        ['Typical use', 'controlled rectifiers, chargers, DC motor drives, crowbars, alarms', 'AC dimmers, heaters, motor speed, solid-state relays', 'triggering triacs'],
      ], caption: 'The three thyristors compared.' },

      { type: 'text', md:
        '## Practical matters\n\n' +
        '* **Snubbers.** With inductive loads (motors, transformers) the current lags the voltage, so when the triac turns off at current zero the voltage across it jumps up suddenly. That high dv/dt can re-fire the triac by itself. An RC [[snubber]] across the triac (typically 47–100 Ω in series with 47–100 nF, rated for line voltage) slows the rise.\n' +
        '* **Interference.** Switching on part-way through the cycle creates steep current steps full of harmonics that buzz in the lamp and hiss in radios. A series choke and a capacitor across the line reduce it.\n' +
        '* **Zero-crossing switching.** For heaters, which react slowly, it is better to switch whole cycles on and off, always at the zero crossing — no interference at all. Solid-state relays do this.\n' +
        '* **Isolation.** A microcontroller should drive a line-voltage triac through an optocoupler made for the job (an LED inside a package with a light-triggered triac). See [optocouplers](#lesson-special-diodes).\n' +
        '* **Heat.** With 1–2 V across it, a triac carrying 5 A dissipates 5–10 W and needs a heatsink. On many packages the metal tab is connected to MT2 — and therefore at line voltage.' },
      { type: 'callout', kind: 'safety', title: 'Line voltage can kill', md: 'Thyristor circuits usually run directly from the AC line, with **no isolation**: every part of a dimmer — the knob shaft, the heatsink, the triac tab — may be at line voltage, even when the lamp is off (a triac in its off state still connects one side of the lamp to the line). Never work on or build line-voltage circuits unless you are qualified and the circuit is disconnected. To experiment safely, use a low-voltage AC transformer (12–24 V) and a low-voltage lamp, or stay with the simulations.' },
      { type: 'text', md:
        '## The rest of the family\n\n' +
        'SCRs and triacs are the thyristors you will meet most, but there are relatives worth recognizing:\n\n' +
        '* A [[Shockley diode]] (four-layer diode) is an SCR with no gate. It stays off until its forward voltage reaches a fixed breakover value, then snaps on and latches — a one-way diac, used as a trigger.\n' +
        '* A [[silicon-controlled switch]] (SCS) brings out *both* inner layers as gates. A pulse on one gate turns it on, and at small currents a pulse on the other can turn it off again.\n' +
        '* A **gate turn-off thyristor** (GTO) can be switched off by pulling a large negative current out of its gate, which made it the workhorse of high-power inverters for years.\n' +
        '* The [[unijunction transistor]] (UJT) and the [[programmable unijunction transistor]] (PUT) are not latching power switches but pulse generators. A capacitor charges through a resistor until the device fires and dumps the charge into the gate of an SCR, giving clean, repeatable trigger pulses.\n\n' +
        'Where a switch must turn off on command many thousands of times a second — inverters, motor drives, induction cookers — the [[insulated-gate bipolar transistor]] (IGBT) has taken over from the GTO. Thyristors still rule at the very highest powers and in simple AC line phase control. [IGBTs, UJTs and power switching](#lesson-igbt-ujt) covers the IGBT, the UJT relaxation oscillator that fires an SCR, and the SCS, Shockley diode and PUT side by side.' },
      { type: 'keypoints', items: [
        'A thyristor is a four-layer PNPN switch that latches: once on, it stays on until its current falls below the holding current $I_H$.',
        'The two-transistor model explains latching: Q1 and Q2 each supply the other’s base current, so a gate pulse starts a self-sustaining loop.',
        'An SCR fires when the gate supplies $I_{GT}$ and the anode current reaches $I_L$. It turns off only by commutation: interrupting the anode current, forcing it off, or natural commutation at an AC zero crossing.',
        'Phase control delays the firing by α: half-wave SCR average $V_{avg} = (V_m/2\\pi)(1 + \\cos\\alpha)$; full-wave triac power $P = P_{full}(1 - \\alpha/\\pi + \\sin 2\\alpha/2\\pi)$.',
        'A triac conducts both ways with one gate; a diac is a gateless bidirectional trigger that breaks over at about 30 V and gives the triac a sharp gate pulse.',
        'Snubbers prevent false triggering by dv/dt; chokes reduce interference; line-voltage thyristor circuits are not isolated and are dangerous.',
        'Relatives: the Shockley diode (no gate), the SCS (two gates, gate turn-off at small currents), the GTO (turned off by its gate) and UJT or PUT trigger oscillators; the IGBT has replaced thyristors where fast turn-off is needed.',
      ] },
    ],
    quiz: [
      { type: 'tf', q: 'Once an SCR has latched on in a DC circuit, removing the gate current turns it off.', answer: false, explain: 'After latching, the two internal transistors keep each other on and the gate has no further control. The SCR stays on until the anode current falls below the holding current.' },
      { type: 'mcq', q: 'What is the holding current of an SCR?', choices: [
        'The minimum anode current that keeps it on once it is conducting',
        'The gate current needed to turn it on',
        'The largest anode current it can carry continuously',
        'The leakage current in the forward blocking state',
      ], answer: 0, explain: 'If the anode current falls below the holding current $I_H$, the regenerative loop can no longer sustain itself and the SCR turns off. The gate current needed to fire it is $I_{GT}$.' },
      { type: 'multi', q: 'Which of these can switch an SCR on? (Select all.)', choices: [
        'A gate current above $I_{GT}$',
        'Forward voltage above the breakover voltage',
        'A very fast rise of the anode voltage (high dv/dt)',
        'Reverse-biasing the anode',
        'Reducing the anode current below $I_H$',
      ], answer: [0, 1, 2], explain: 'Gate current is the intended trigger. Exceeding breakover and a high dv/dt can also fire it — usually unwanted, which is why snubbers are used. Reverse bias or a current below $I_H$ turn it *off*.' },
      { type: 'numeric', q: 'A half-wave SCR controller runs from the 120 V RMS AC line into a resistive load with a firing angle of 90°. What is the average load voltage?', answer: 27.0, unit: 'V', tolerance: 0.02, calc: [{ expr: 'sqrt(2)*120', label: '$V_m$' }, { expr: 'Ans/(2*pi)*(1+cos(90))', label: '$V_{avg}$' }], explain: '$V_m = \\sqrt{2} \\times 120 = 169.7$ V. $V_{avg} = \\frac{169.7}{2\\pi}(1 + \\cos 90°) = 27.0 \\times 1 = 27.0$ V.' },
      { type: 'numeric', q: 'A triac dimmer controls a 100 W lamp (assume constant resistance) with a firing angle of 150°. What power does the lamp take?', answer: 2.88, unit: 'W', tolerance: 0.04, calc: [{ expr: '1-150/180+sin(2*150)/(2*pi)', label: 'Power fraction', eng: false }, { expr: '100*Ans', label: '$P$' }], explain: 'α = 150° = 5π/6 rad. Fraction $= 1 - 0.8333 + \\sin(300°)/(2\\pi) = 0.1667 - 0.866/6.283 = 0.1667 - 0.1378 = 0.0288$, so $P$ ≈ 2.9 W — very dim.' },
      { type: 'match', q: 'Match each device with its description.', pairs: [
        ['SCR', 'Conducts one way, fired by its gate'],
        ['Triac', 'Conducts both ways, one gate'],
        ['Diac', 'Two terminals, breaks over at about ±30 V'],
        ['Snubber', 'RC network that limits dv/dt'],
      ], explain: 'The SCR is a controlled rectifier; the triac is a bidirectional SCR; the diac has no gate and triggers at its breakover voltage; the snubber protects against false triggering.' },
      { type: 'order', q: 'Put the events of one half-cycle in a triac lamp dimmer in order.', items: [
        'The line voltage starts a new half-cycle and the triac is blocking',
        'The capacitor charges through the resistor and pot, lagging the line voltage',
        'The capacitor voltage reaches the diac’s breakover voltage',
        'The diac snaps on and fires the triac',
        'The lamp conducts until the current reaches zero at the end of the half-cycle',
      ], explain: 'Each half-cycle repeats this sequence. The pot sets how long the capacitor takes to reach $V_{BO}$, which is the firing angle.' },
      { type: 'mcq', q: 'A triac controlling a motor keeps switching on by itself just after each zero crossing, even with no gate pulse. What is the usual cure?', choices: [
        'Add an RC snubber across the triac to limit the rate of voltage rise',
        'Remove the diac',
        'Use a larger lamp',
        'Increase the gate trigger current by using a larger triac with no other change',
      ], answer: 0, explain: 'With an inductive load the voltage across the triac jumps up as it turns off at current zero. That high dv/dt can re-trigger it. An RC snubber slows the voltage rise and stops the false triggering.' },
      { type: 'text', q: 'What is the general name for the four-layer PNPN family of latching switches that includes SCRs and triacs?', answer: ['thyristor', 'thyristors'], explain: '**Thyristor** is the family name. SCRs, triacs, diacs (and others such as GTOs) are all thyristors.' },
      { type: 'gen', exercise: 'scr-average-voltage' },
      { type: 'multi', q: 'Which of these thyristor-family devices can be switched *off* by a signal on a gate? (Select all.)', choices: ['A silicon-controlled switch (SCS), at small currents', 'A gate turn-off thyristor (GTO)', 'An ordinary SCR', 'A triac', 'A Shockley diode'], answer: [0, 1], explain: 'An SCS has a second gate that can turn it off while the current is small, and a GTO is turned off by drawing a large negative current from its gate. An SCR or triac, once latched, ignores its gate until the current falls below the holding current, and a Shockley diode has no gate at all.' },
      { type: 'numeric', q: 'A triac dimmer on the 120 V RMS line fires at α = 90°. What RMS voltage does the lamp get?', answer: 84.9, unit: 'V', tolerance: 0.02, calc: [{ expr: '1-90/180+sin(2*90)/(2*pi)', label: 'Power fraction', eng: false }, { expr: '120*sqrt(Ans)', label: '$V_{rms(load)}$' }], hint: 'Half of each half-cycle is passed, so the power is halved — but voltage goes with the square root of power.', explain: 'At 90° the power fraction is $1 - 0.5 + 0 = 0.5$. RMS voltage follows the square root: $120\\sqrt{0.5}$ = 84.9 V, not 60 V. Half the power needs 71 % of the voltage, which is why a dimmer set to the middle still leaves an incandescent lamp fairly bright.' },
    ],
  });
})();
