/* AC & Reactive Circuits — lesson: Transformers (written in the magnetism pack, which owns the transformer sim) */
(function () {
  'use strict';
  const S = EL.magKit.svg;

  /** Vertical winding with n loops between y1 and y2. side −1 bulges right, +1 bulges left. */
  const wind = (x, y1, y2, n, side) => S.coil(x, y1, x, y2, n, { side, col: 'copper', w: 2.6 });
  const core = (x, y1, y2) => S.line(x, y1, x, y2, { col: 'ink', w: 2.2 }) + S.line(x + 6, y1, x + 6, y2, { col: 'ink', w: 2.2 });
  const dot = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="3.2" style="fill:var(--c-ink)"/>';

  /** Schematic symbols for four kinds of transformer. */
  function symbolsSvg() {
    let s = S.open(600, 210, 'Schematic symbols: iron-core transformer, center-tapped secondary, two secondaries, and an autotransformer');
    // 1: step-down
    let a = 40;
    s += S.line(a - 26, 40, a, 40) + wind(a, 40, 136, 6, -1) + S.line(a - 26, 136, a, 136);
    s += core(a + 26, 34, 142);
    s += S.line(a + 58, 64, a + 84, 64) + wind(a + 58, 64, 112, 3, 1) + S.line(a + 58, 112, a + 84, 112);
    s += dot(a + 8, 34) + dot(a + 50, 58);
    s += S.t(a + 30, 172, 'iron core,', { size: 12.5 }) + S.t(a + 30, 188, 'step-down', { size: 12.5 });
    // 2: center-tapped
    a = 190;
    s += S.line(a - 26, 40, a, 40) + wind(a, 40, 136, 6, -1) + S.line(a - 26, 136, a, 136);
    s += core(a + 26, 34, 142);
    s += S.line(a + 58, 40, a + 84, 40) + wind(a + 58, 40, 136, 6, 1) + S.line(a + 58, 136, a + 84, 136);
    s += S.line(a + 58, 88, a + 84, 88, { col: 'accent' }) + S.t(a + 88, 92, 'CT', { col: 'accent', size: 12, anchor: 'start' });
    s += S.t(a + 30, 172, 'center-tapped', { size: 12.5 }) + S.t(a + 30, 188, 'secondary', { size: 12.5 });
    // 3: two secondaries
    a = 345;
    s += S.line(a - 26, 40, a, 40) + wind(a, 40, 136, 6, -1) + S.line(a - 26, 136, a, 136);
    s += core(a + 26, 34, 142);
    s += S.line(a + 58, 34, a + 84, 34) + wind(a + 58, 34, 82, 3, 1) + S.line(a + 58, 82, a + 84, 82);
    s += S.line(a + 58, 94, a + 84, 94) + wind(a + 58, 94, 142, 3, 1) + S.line(a + 58, 142, a + 84, 142);
    s += S.t(a + 30, 172, 'two separate', { size: 12.5 }) + S.t(a + 30, 188, 'secondaries', { size: 12.5 });
    // 4: autotransformer
    a = 520;
    s += wind(a, 34, 142, 7, -1);
    s += S.line(a - 30, 34, a, 34) + S.line(a - 30, 142, a + 40, 142);
    s += S.line(a + 14, 80, a + 40, 80, { col: 'accent' });
    s += S.head(a + 15, 80, Math.PI, 'accent', 8);
    s += S.t(a + 6, 172, 'autotransformer', { size: 12.5 }) + S.t(a + 6, 188, '(one tapped winding)', { size: 12, col: 'muted', weight: 500 });
    return s + S.close();
  }

  const K = EL.magKit;
  const fig = K.fig;

  /**
   * Source, transformer and load (or open secondary terminals) around a transformer symbol centered on (x, y).
   * o: {np, ns: humps; vp, vs, tp, ts, ip, is: labels (omit to leave out); load: label of the load resistor, or
   * false for open terminals; vsC, ipC: colors of the secondary voltage and primary current labels}
   */
  function circuit(b, x, y, o) {
    const C = b.C;
    const t = b.xfmr(x, y, { np: o.np, ns: o.ns, lead: 30, dots: o.dots });
    const xs = x - 122, xl = x + 122;
    b.wire([t.p1, [xs, t.p1[1]], [xs, y - 14]]);
    b.wire([[xs, y + 14], [xs, t.p2[1]], t.p2]);
    b.acsrc(xs, y);
    if (o.vp) b.text(xs - 22, y + 4.5, o.vp, { a: 'r', sz: 13, b: 1 });
    if (o.load === false) {
      b.term(t.s1[0], t.s1[1]);
      b.term(t.s2[0], t.s2[1]);
      if (o.vs) b.text(t.s1[0] + 14, y + 4.5, o.vs, { a: 'l', sz: 13, b: 1, c: o.vsC || C.ink });
    } else {
      b.wire([t.s1, [xl, t.s1[1]]]);
      b.wire([t.s2, [xl, t.s2[1]]]);
      b.res(xl, t.s1[1], xl, t.s2[1], { len: Math.min(40, t.hs * 2 - 6) });
      if (o.load) b.text(xl + 16, y - 6, o.load, { a: 'l', sz: 12.5, c: C.muted });
      if (o.vs) b.text(xl + 16, y + (o.load ? 13 : 4.5), o.vs, { a: 'l', sz: 13, b: 1, c: o.vsC || C.ink });
    }
    if (o.tp) b.text(x - 8, t.bot + 22, o.tp, { a: 'r', sz: 12.5, c: C.copper, b: 1 });
    if (o.ts) b.text(x + 8, t.bot + 22, o.ts, { a: 'l', sz: 12.5, c: C.copper, b: 1 });
    if (o.ip) {
      b.flow(x - 84, t.p1[1], 1, 0);
      b.text(x - 84, t.p1[1] - 12, o.ip, { sz: 12.5, b: 1, c: o.ipC || C.analog });
    }
    if (o.is) {
      b.flow(x + 86, t.s1[1], 1, 0);
      b.text(x + 86, t.s1[1] - 12, o.is, { sz: 12.5, b: 1, c: C.analog });
    }
    return t;
  }

  /** Loosely and tightly coupled coils: how much of the flux of one links the other. */
  function couplingSvg() {
    const b = fig(700, 268, 'Two air-cored coils side by side are loosely coupled: only a third of the flux of the first coil passes through the second. Two coils on one closed iron core are tightly coupled: nearly all the flux links both');
    const C = b.C;
    // coil 1 as two sheets of current (out of the page along the top, into it along the bottom): its field
    // lines are traced from that model, and the ones that pass through coil 2 are counted
    const cy = 140, xl = 74, len = 100, h = 52, x2 = xl + len + 14, len2 = 64, nw = 48, n = 8;
    const field = (x, y) => {
      let bx = 0, by = 0;
      for (let k = 0; k < nw; k++) {
        const dx = x - (xl + (len * (k + 0.5)) / nw);
        const d1 = y - (cy - h / 2), d2 = y - (cy + h / 2);
        bx += d1 / (dx * dx + d1 * d1 + 1) - d2 / (dx * dx + d2 * d2 + 1);
        by += -dx / (dx * dx + d1 * d1 + 1) + dx / (dx * dx + d2 * d2 + 1);
      }
      return [bx, by];
    };
    const xm = xl + len / 2, x2c = x2 + len2 / 2;
    const outside = (x, y) => x < 17 || x > 403 || y < 58 || y > 222;
    let linked = 0;
    const lines = [];
    for (let k = 0; k < n; k++) {
      const y0 = cy - h / 2 + (h * (k + 0.5)) / n;
      let steps = 0;
      const stop = (x, y) => outside(x, y) || (++steps > 30 && Math.hypot(x - xm, y - y0) < 2.6);
      let pts = K.traceLine(field, xm, y0, { step: 2.5, maxSteps: 700, stop });
      const end = pts[pts.length - 1];
      if (outside(end[0], end[1])) {
        steps = 0;
        pts = K.traceLine(field, xm, y0, { step: 2.5, maxSteps: 700, dir: -1, stop }).reverse().concat(pts.slice(1));
      }
      let yc = null;
      for (let q = 1; q < pts.length; q++) if ((pts[q - 1][0] - x2c) * (pts[q][0] - x2c) <= 0 && Math.abs(pts[q][1] - cy) < h / 2 - 2) yc = pts[q][1];
      if (yc != null) linked++;
      lines.push([pts, yc, y0]);
    }
    b.panel(10, 10, 400, 248, 'Side by side in air: k ≈ ' + String(Math.round((linked / n) * 100) / 100));
    lines.forEach(([pts, yc, y0]) => {
      b.path(pts.map((q, k) => (k ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(''), { c: C.field, w: yc != null ? 2.6 : 1.4, op: yc != null ? 1 : 0.75 });
      b.tri(xm + 4, y0, 0, { s: yc != null ? 9 : 7 });
      if (yc != null) b.tri(x2c + 4, yc, 0, { s: 9 });
    });
    // the windings in cross-section: coil 1 carries the current (out of the page along the top, into it
    // along the bottom); coil 2 is only a pick-up
    for (let k = 0; k < 9; k++) {
      b.out(xl + (len * (k + 0.5)) / 9, cy - h / 2, 4.6, C.copper);
      b.into(xl + (len * (k + 0.5)) / 9, cy + h / 2, 4.6, C.copper);
    }
    for (let k = 0; k < 6; k++) {
      [cy - h / 2, cy + h / 2].forEach((y) => b.circle(x2 + (len2 * (k + 0.5)) / 6, y, 4.6, { fill: C.bg, c: C.copper, w: 2 }));
    }
    b.text(xl + 2, cy + h / 2 + 22, 'coil 1', { a: 'l', sz: 12.5, b: 1, c: C.copper, halo: true });
    b.text(x2 + len2 - 2, cy + h / 2 + 22, 'coil 2', { a: 'r', sz: 12.5, b: 1, c: C.copper, halo: true });
    b.text(210, 247, 'only ' + linked + ' of coil 1’s ' + n + ' flux lines (the bold ones) pass through coil 2', { sz: 12.5, c: C.muted });
    b.panel(420, 10, 270, 248, 'On one iron core: k ≈ 1');
    const cx0 = 478, cx1 = 632, cy0 = 62, cy1 = 198, t = 32;
    b.path('M' + cx0 + ',' + cy0 + ' H' + cx1 + ' V' + cy1 + ' H' + cx0 + ' Z M' + (cx0 + t) + ',' + (cy0 + t) + ' V' + (cy1 - t) + ' H' + (cx1 - t) + ' V' + (cy0 + t) + ' Z', { fill: C.metal, fop: 0.5, c: C.ink, w: 1.6 });
    [8, 16, 24].forEach((m) => {
      b.path('M' + (cx0 + m) + ',' + (cy0 + m) + ' H' + (cx1 - m) + ' V' + (cy1 - m) + ' H' + (cx0 + m) + ' Z', { c: C.field, w: 1.8, dash: '6 4' });
    });
    b.tri((cx0 + cx1) / 2, cy0 + 16, 0, { s: 10 });
    b.tri((cx0 + cx1) / 2, cy1 - 16, Math.PI, { s: 10 });
    b.turnsV(cx0, cy0 + t + 8, t, cy1 - cy0 - 2 * t - 16, { n: 5, w: 3.4, lean: 6 });
    b.turnsV(cx1 - t, cy0 + t + 8, t, cy1 - cy0 - 2 * t - 16, { n: 5, w: 3.4, lean: 6 });
    b.text(cx0 - 10, 134, 'coil 1', { a: 'r', sz: 12.5, b: 1, c: C.copper });
    b.text(cx1 + 10, 134, 'coil 2', { a: 'l', sz: 12.5, b: 1, c: C.copper });
    b.text(555, 127, 'all the flux', { sz: 12.5, b: 1, c: C.field });
    b.text(555, 144, 'links both', { sz: 12.5, b: 1, c: C.field });
    b.text(555, 229, 'the iron path keeps nearly', { sz: 12.5, c: C.muted });
    b.text(555, 247, 'all the flux in both coils', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Step-down and step-up: the same volts per turn on both windings. */
  function turnsSvg() {
    const b = fig(700, 290, 'Two transformers with 600 turns on a 120 volt primary, so 0.2 volts on every turn: a 60-turn secondary gives 12 volts, a step-down; a 1200-turn secondary gives 240 volts, a step-up');
    const C = b.C;
    b.panel(10, 10, 335, 270, 'Step-down, 10 : 1');
    circuit(b, 212, 126, { np: 7, ns: 3, vp: '120 V', vs: '12 V', vsC: C.accent, tp: '600 turns', ts: '60 turns', load: false });
    b.text(177, 240, '120 V across 600 turns: 0.2 V on every turn', { sz: 12.5, c: C.muted });
    b.text(177, 260, '60 turns × 0.2 V = 12 V', { sz: 13, b: 1, c: C.accent });
    b.panel(355, 10, 335, 270, 'Step-up, 1 : 2');
    circuit(b, 557, 126, { np: 4, ns: 8, vp: '120 V', vs: '240 V', vsC: C.accent, tp: '600 turns', ts: '1200 turns', load: false });
    b.text(522, 240, 'the same 0.2 V on every turn', { sz: 12.5, c: C.muted });
    b.text(522, 260, '1200 turns × 0.2 V = 240 V', { sz: 13, b: 1, c: C.accent });
    return b.svg();
  }

  /** The worked example "Secondary voltage". */
  function secondarySvg(solved) {
    const b = fig(520, solved ? 222 : 200, solved
      ? 'The power transformer of the example: 1000 turns on the 120 volt primary and 200 turns on the secondary give 24 volts, a 5 to 1 step-down'
      : 'A power transformer with 1000 turns on its 120 volt primary and 200 turns on its secondary; the secondary voltage is to be found');
    const C = b.C;
    circuit(b, 250, 96, { np: 7, ns: 3, vp: '120 V', vs: solved ? 'V_s = 24 V' : 'V_s = ?', vsC: C.accent, tp: '1000 turns', ts: '200 turns', load: false });
    if (solved) b.text(260, 208, 'a fifth of the turns: a fifth of the voltage (5 : 1)', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** The worked example "Primary current". */
  function currentSvg(solved) {
    const b = fig(580, solved ? 236 : 208, solved
      ? 'The 120 volt to 12 volt transformer delivering 2 amperes: the primary draws 0.2 amperes, so 24 watts go in and 24 watts come out'
      : 'A 120 volt to 12 volt transformer supplying 2 amperes to a load; the primary current is to be found');
    const C = b.C;
    circuit(b, 284, 104, { np: 7, ns: 3, vp: '120 V', vs: '12 V', load: 'load', ip: solved ? 'I_p = 0.2 A' : 'I_p = ?', ipC: C.accent, is: 'I_s = 2 A' });
    if (solved) {
      b.text(196, 216, 'in: 120 V × 0.2 A = 24 W', { sz: 13, b: 1, c: C.accent });
      b.text(396, 216, 'out: 12 V × 2 A = 24 W', { sz: 13, b: 1 });
    }
    return b.svg();
  }

  /** Matching a loudspeaker to an amplifier: the circuit, and what the amplifier sees. */
  function matchSvg() {
    const b = fig(700, 262, 'An output transformer with a 10 to 1 turns ratio between an amplifier and an 8 ohm loudspeaker: the amplifier supplies 80 volts at 0.1 amperes, the loudspeaker gets 8 volts at 1 ampere, so the amplifier sees 800 ohms');
    const C = b.C;
    b.panel(10, 10, 410, 242, 'The circuit: N_p : N_s = 10 : 1');
    const t = b.xfmr(214, 126, { np: 7, ns: 3, lead: 30 });
    b.box(34, 86, 96, 80, { c: C.ink, fill: C.panel, r: 8 });
    b.text(82, 122, 'amplifier', { sz: 13, b: 1 });
    b.text(82, 140, 'output', { sz: 12.5, c: C.muted });
    b.wire([t.p1, [112, t.p1[1]], [112, 86]]);
    b.wire([t.p2, [112, t.p2[1]], [112, 166]]);
    b.flow(150, t.p1[1], 1, 0);
    b.text(150, t.p1[1] - 12, '0.1 A', { sz: 12.5, b: 1, c: C.analog });
    b.text(150, 131, '80 V', { sz: 13, b: 1 });
    // loudspeaker
    const lx = 336;
    b.wire([t.s1, [lx, t.s1[1]]]);
    b.wire([t.s2, [lx, t.s2[1]]]);
    b.rect(lx, 102, 14, 48, { fill: C.panel, c: C.ink, w: 2 });
    b.path('M' + (lx + 14) + ',102 L' + (lx + 40) + ',80 V172 L' + (lx + 14) + ',150', { c: C.ink, w: 2 });
    b.flow(302, t.s1[1], 1, 0);
    b.text(302, t.s1[1] - 12, '1 A', { sz: 12.5, b: 1, c: C.analog });
    b.text(296, 131, '8 V', { sz: 13, b: 1 });
    b.text(lx + 20, 196, '8 Ω', { sz: 13, b: 1 });
    b.text(214, 232, 'voltage ÷ 10, current × 10', { sz: 12.5, c: C.muted });
    b.panel(430, 10, 260, 242, 'What the amplifier sees');
    b.box(452, 86, 96, 80, { c: C.ink, fill: C.panel, r: 8 });
    b.text(500, 122, 'amplifier', { sz: 13, b: 1 });
    b.text(500, 140, 'output', { sz: 12.5, c: C.muted });
    b.wire([[530, 86], [530, 70], [620, 70], [620, 96]]);
    b.wire([[530, 166], [530, 182], [620, 182], [620, 156]]);
    b.res(620, 96, 620, 156, { c: C.accent });
    b.text(636, 131, '800 Ω', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(560, 212, '80 V / 0.1 A = 800 Ω', { sz: 12.5, b: 1 });
    b.text(560, 232, '= 10² × 8 Ω', { sz: 12.5, b: 1, c: C.accent });
    return b.svg();
  }

  /** Power flow of the efficiency example, band widths to scale (2 px per watt). */
  function lossesSvg(solved) {
    const b = fig(620, 250, solved
      ? 'Power flow through the transformer: 52 watts enter, 1.5 watts are lost in the core and 2.5 watts in the windings, and 48 watts reach the load: an efficiency of 92.3 percent'
      : 'Power flow through a transformer: an unknown input power enters, 1.5 watts are lost in the core and 2.5 watts in the windings, and 48 watts reach the load');
    const C = b.C;
    const y0 = 46;
    b.poly([[36, y0], [500, y0], [500, y0 - 12], [546, y0 + 48], [500, y0 + 108], [500, y0 + 96], [312, y0 + 96], [306, y0 + 101], [262, y0 + 101], [256, y0 + 104], [36, y0 + 104]], { fill: C.analog, fop: 0.22, c: C.analog, w: 1.6 });
    b.box(206, y0 - 14, 150, 132, { c: C.ink, w: 1.6, r: 10 });
    b.text(281, y0 + 53, 'transformer', { sz: 13, b: 1 });
    b.text(120, y0 + 46, 'from the supply', { sz: 12.5, c: C.muted });
    b.text(120, y0 + 66, solved ? 'P_{in} = 52 W' : 'P_{in} = ?', { sz: 14, b: 1, c: solved ? C.accent : C.ink });
    b.text(436, y0 + 46, 'to the load', { sz: 12.5, c: C.muted });
    b.text(436, y0 + 66, 'P_{out} = 48 W', { sz: 14, b: 1 });
    b.arrow(258, y0 + 103, 222, y0 + 160, { c: C.bad, w: 3, head: 9 });
    b.arrow(308, y0 + 99, 344, y0 + 160, { c: C.bad, w: 5, head: 11 });
    b.text(226, y0 + 180, 'core loss 1.5 W', { a: 'r', sz: 12.5, b: 1, c: C.bad });
    b.text(340, y0 + 180, 'copper loss 2.5 W', { a: 'l', sz: 12.5, b: 1, c: C.bad });
    if (solved) b.text(520, y0 + 150, 'η = 48 / 52 = 92.3 %', { sz: 13.5, b: 1, c: C.accent });
    return b.svg();
  }

  /** What the dots mean, and the two antiphase halves of a center-tapped secondary. */
  function dotsSvg() {
    const b = fig(700, 296, 'The dot convention and the center tap: the dotted ends of the two windings go positive at the same moment, so the voltages measured at the dots are in phase; the two ends of a center-tapped secondary, measured from the tap, give equal voltages in antiphase');
    const C = b.C;
    const sine = (g, amp, ph, c) => {
      const P = b.plot(g);
      b.line(g.x, P.Y(0), g.x + g.w, P.Y(0), { c: C.ink, w: 1.4 });
      P.curve((x) => amp * Math.sin((x * Math.PI) / 180 + ph), 0, 720, { n: 160, w: 2.4, c });
      return P;
    };
    b.panel(10, 10, 335, 276, 'Dots mark ends of the same polarity');
    const t = b.xfmr(104, 144, { np: 6, ns: 4, lead: 26, dots: true });
    [t.p1, t.p2, t.s1, t.s2].forEach((q) => b.term(q[0], q[1]));
    b.text(98, t.bot + 22, 'primary', { a: 'r', sz: 12, c: C.muted });
    b.text(110, t.bot + 22, 'secondary', { a: 'l', sz: 12, c: C.muted });
    const g1 = { x: 204, y: 70, w: 122, h: 58, x0: 0, x1: 720, y0: -1.3, y1: 1.3 };
    const g2 = { x: 204, y: 160, w: 122, h: 58, x0: 0, x1: 720, y0: -1.3, y1: 1.3 };
    const P1 = sine(g1, 1, 0, C.accent);
    sine(g2, 0.62, 0, C.analog);
    [90, 450].forEach((x) => b.line(P1.X(x), g1.y, P1.X(x), g2.y + g2.h, { c: C.muted, w: 1.2, dash: '4 4' }));
    b.text(204, 62, 'primary, at its dot', { a: 'l', sz: 12, b: 1, c: C.accent, halo: true });
    b.text(204, 152, 'secondary, at its dot', { a: 'l', sz: 12, b: 1, c: C.analog, halo: true });
    b.text(177, 254, 'both dotted ends peak positive together;', { sz: 12.5, c: C.muted });
    b.text(177, 272, 'swap one winding’s leads and the output inverts', { sz: 12.5, c: C.muted });
    b.panel(355, 10, 335, 276, 'Center tap: two halves in antiphase');
    const u = b.xfmr(445, 144, { np: 6, ns: 6, lead: 26 });
    b.term(u.p1[0], u.p1[1]);
    b.term(u.p2[0], u.p2[1]);
    b.term(u.s1[0], u.s1[1]);
    b.term(u.s2[0], u.s2[1]);
    b.line(u.ct[0], u.ct[1], u.s1[0], u.ct[1], { c: C.ink });
    b.term(u.s1[0], u.ct[1]);
    b.text(u.s1[0] + 10, u.s1[1] + 4, 'A', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(u.s1[0] + 10, u.ct[1] + 4, 'CT', { a: 'l', sz: 12.5, b: 1 });
    b.text(u.s2[0] + 10, u.s2[1] + 4, 'B', { a: 'l', sz: 13, b: 1, c: C.analog });
    const g3 = { x: 556, y: 78, w: 116, h: 132, x0: 0, x1: 720, y0: -1.3, y1: 1.3 };
    sine(g3, 1, 0, C.accent);
    sine(g3, 1, Math.PI, C.analog);
    b.text(g3.x + 22, g3.y + 8, 'A', { sz: 12.5, b: 1, c: C.accent });
    b.text(g3.x + 22, g3.y + g3.h - 2, 'B', { sz: 12.5, b: 1, c: C.analog });
    b.text(g3.x + g3.w / 2, 62, 'measured from CT', { sz: 12, c: C.muted });
    b.text(522, 254, 'a 24 V center-tapped secondary gives 12 V – 0 – 12 V:', { sz: 12.5, c: C.muted });
    b.text(522, 272, 'when A is positive, B is equally negative', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Separate windings isolate; an autotransformer's single winding does not. */
  function autoSvg() {
    const b = fig(700, 280, 'An isolation transformer has two separate windings, so its 120 volt output has no electrical connection to the power line. An autotransformer has one winding with a tap: 90 volts are taken from three quarters of the winding, and the output shares a wire with the power line, so there is no isolation');
    const C = b.C;
    b.panel(10, 10, 335, 260, 'Isolation transformer, 1 : 1');
    const t = circuit(b, 190, 124, { np: 5, ns: 5, vp: '120 V', vs: '120 V', load: false });
    b.gnd(68, t.p2[1]);
    b.dot(68, t.p2[1]);
    b.line(190, 60, 190, 196, { c: C.good, w: 1.6, dash: '5 4' });
    b.text(190, 216, 'no electrical connection', { sz: 12.5, b: 1, c: C.good });
    b.text(177, 240, 'the output floats: neither terminal', { sz: 12.5, c: C.muted });
    b.text(177, 258, 'has a path to the grounded power line', { sz: 12.5, c: C.muted });
    b.panel(355, 10, 335, 260, 'Autotransformer');
    const wx = 520, y1 = 68, y2 = 196, yt = y1 + (y2 - y1) / 4;
    b.coil(wx, y1, wx, y2, { n: 8, r: 8 });
    b.wire([[wx, y1], [424, y1], [424, 118]]);
    b.acsrc(424, 132);
    b.text(402, 136.5, '120 V', { a: 'r', sz: 13, b: 1 });
    // the shared wire: supply return, bottom of the winding and one output terminal
    b.wire([[424, 146], [424, y2], [620, y2]], { c: C.bad, w: 2.6 });
    b.dot(wx, y2, { c: C.bad });
    b.gnd(424, y2, { c: C.bad });
    b.arrow(566, yt, wx + 12, yt, { c: C.accent, w: 2, head: 8 });
    b.wire([[566, yt], [620, yt]], { c: C.accent });
    b.term(620, yt, { c: C.accent });
    b.term(620, y2, { c: C.bad });
    b.text(634, (yt + y2) / 2 + 4.5, '90 V', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(572, yt - 10, 'tap', { sz: 12.5, b: 1, c: C.accent });
    b.text(wx - 16, (yt + y2) / 2 + 4, '¾ of', { a: 'r', sz: 12, c: C.muted });
    b.text(wx - 16, (yt + y2) / 2 + 20, 'the turns', { a: 'r', sz: 12, c: C.muted });
    b.text(522, 240, 'input and output share a wire:', { sz: 12.5, b: 1, c: C.bad });
    b.text(522, 258, 'the output is tied to the power line', { sz: 12.5, b: 1, c: C.bad });
    return b.svg();
  }

  EL.lesson({
    id: 'transformers',
    subcategory: 'ac-circuits',
    title: 'Transformers',
    summary: 'Two windings sharing one magnetic core: mutual inductance, the turns ratio and what it does to voltage, current and impedance, losses and efficiency, isolation, center-tapped and multi-winding transformers, and working safely with line voltage.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain how mutual induction lets a transformer pass energy between windings that are not connected',
      'Use the turns ratio to find secondary voltage and current, and apply power in = power out',
      'Calculate the impedance a load presents through a transformer and use it for matching',
      'Identify transformer losses and calculate efficiency',
      'Describe isolation, center-tapped, multi-winding and autotransformers and use line-voltage transformers safely',
    ],
    references: [
      { book: 'grob', where: 'Chapter 19, Inductance (sections 19-5 to 19-10: mutual inductance, transformers, transformer ratings, impedance transformation, core losses, types of cores)' },
      { book: 'scherz', where: 'Chapter 3, Basic Electronic Circuit Components (3.8 Transformers, 3.8.1 to 3.8.6)' },
    ],
    tags: ['transformer', 'turns ratio', 'mutual inductance', 'step-up', 'step-down', 'impedance matching', 'isolation', 'center tap', 'efficiency'],
    blocks: [
      {
        type: 'text',
        md:
          'Wind two separate coils on the same iron core and feed an alternating current into one of them. The alternating flux it creates runs around the core and passes through the second coil too, so — by [Faraday’s law](#lesson-electromagnetic-induction) — a voltage is induced in the second coil. Energy crosses from one circuit to the other with **no electrical connection** between them, only shared flux. That is a [[transformer]].\n\n' +
          'The coil connected to the source is the **primary**; the one connected to the load is the **secondary**. Because the coupling relies on the flux *changing*, a transformer only works on AC (or on varying, pulsed currents). On steady DC the flux is constant, nothing is induced, and the primary is just a coil of wire with a low resistance across the supply.',
      },
      {
        type: 'sim',
        id: 'transformer-inside',
        caption: 'Change the turns on each winding and watch V2, then add a load and watch both currents. Compare the ideal and real models, and see what happens with too few primary turns.',
      },
      { type: 'text', md: '## Mutual inductance' },
      {
        type: 'text',
        md:
          'When a changing current in one coil induces a voltage in another, the two coils have [[mutual inductance]] $M$. Like self-inductance it is measured in henrys: two coils have 1 H of mutual inductance if a current changing at 1 A/s in one induces 1 V in the other. How much of one coil’s flux actually reaches the other is given by the [[coefficient of coupling]] $k$, from 0 (no shared flux) to 1 (all of it).',
      },
      { type: 'figure', svg: couplingSvg(), caption: 'The coefficient of coupling is the share of one coil’s flux that passes through the other. In air (left, both coils cut through the middle) most of coil 1’s flux curls back around its own turns without reaching coil 2; an iron core carries nearly all of it through both.' },
      {
        type: 'formula',
        tex: 'M = k\\sqrt{L_1 L_2}',
        caption: 'Mutual inductance of two coupled coils',
        where: [
          ['M', 'mutual inductance (H)'],
          ['k', 'coefficient of coupling, 0 to 1 — above 0.99 for windings on a closed iron core, much less for air-cored RF coils'],
          ['L_1, L_2', 'self-inductances of the two coils (H)'],
        ],
      },
      {
        type: 'example',
        title: 'Mutual inductance',
        problem: 'Two coils of 0.4 H and 0.1 H are wound so that 90 % of the flux of each links the other. What is their mutual inductance?',
        steps: ['$\\sqrt{L_1 L_2} = \\sqrt{0.4 \\times 0.1} = \\sqrt{0.04} = 0.2$ H.', '$M = k\\sqrt{L_1 L_2} = 0.9 \\times 0.2 = 0.18$ H.'],
        answer: '0.18 H',
      },
      { type: 'text', md: '## Voltage and the turns ratio' },
      {
        type: 'text',
        md:
          'In a well-made transformer practically all the flux links both windings, so **every turn of either winding has the same voltage induced in it**. The winding voltages are therefore in proportion to their numbers of turns. Fewer turns on the secondary give a lower voltage — a **step-down** transformer; more turns give a higher voltage — **step-up**.',
      },
      { type: 'figure', svg: turnsSvg(), caption: 'The same primary with two different secondaries. The primary sets the volts per turn; the secondary voltage is simply that figure times its own number of turns.' },
      {
        type: 'formula',
        tex: '\\frac{V_s}{V_p} = \\frac{N_s}{N_p} \\qquad V_s = V_p \\cdot \\frac{N_s}{N_p}',
        caption: 'The voltage ratio equals the turns ratio',
        where: [
          ['V_p, V_s', 'primary and secondary voltages (both rms, or both peak)'],
          ['N_p, N_s', 'numbers of turns on the primary and secondary'],
        ],
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'Which way up is the turns ratio?',
        md: 'Books differ. Grob writes the [[turns ratio]] as $N_p : N_s$ (so a 10 : 1 transformer steps 120 V down to 12 V). Floyd defines it as $n = N_s/N_p$ (so the same transformer has $n = 0.1$, and a step-up transformer has $n > 1$). Neither is wrong — always check which one a datasheet or textbook means. In this course we say “$N_p : N_s$” and write the fraction out in full.',
      },
      {
        type: 'example',
        title: 'Secondary voltage',
        problem: 'A power transformer has 1000 turns on its 120 V primary and 200 turns on its secondary. What is the secondary voltage?',
        figure: { svg: secondarySvg(false), caption: 'The transformer of the example, with nothing connected to its secondary.' },
        solved: { svg: secondarySvg(true), caption: 'One fifth of the turns gives one fifth of the voltage.' },
        steps: ['$V_s = V_p \\cdot N_s/N_p = 120 \\times 200 / 1000$.', '$V_s = 24$ V. The turns ratio is 1000 : 200, or 5 : 1, step-down. Set the simulation above to 200 secondary turns and V2 reads the same.'],
        answer: '24 V',
      },
      {
        type: 'example',
        title: 'Choosing a turns ratio',
        problem: 'You need 9 V rms from a 120 V supply. What turns ratio is needed, and how many secondary turns if the primary has 800?',
        steps: ['$N_p/N_s = V_p/V_s = 120/9 = 13.3$, a 13.3 : 1 step-down.', '$N_s = N_p \\cdot V_s/V_p = 800 \\times 9/120 = 60$ turns.'],
        answer: '13.3 : 1; 60 turns',
      },
      { type: 'text', md: '## Current and power' },
      {
        type: 'text',
        md:
          'A transformer cannot create energy. If it steps the voltage down it must step the current **up** in the same proportion, so that (ideally) the power taken from the primary equals the power delivered by the secondary. The currents are in the **inverse** ratio of the turns.\n\n' +
          'This also explains how the primary “knows” about the load. With nothing connected, an ideal transformer draws no primary current at all. Connect a load and the secondary current sets up its own flux, which by Lenz’s law opposes the core flux; the primary immediately draws extra current to restore it. The primary current follows the load.',
      },
      {
        type: 'formula',
        tex: '\\frac{I_p}{I_s} = \\frac{N_s}{N_p} \\qquad V_p I_p = V_s I_s',
        caption: 'Current ratio of an ideal transformer: power in = power out',
        where: [
          ['I_p, I_s', 'primary and secondary currents (A)'],
          ['V_p I_p', 'power (or volt-amperes) into the primary'],
          ['V_s I_s', 'power (or volt-amperes) out of the secondary'],
        ],
      },
      {
        type: 'example',
        title: 'Primary current',
        problem: 'A 120 V to 12 V transformer supplies 2 A to a load. Ignoring losses, what current does the primary draw, and what power is transferred?',
        figure: { svg: currentSvg(false), caption: 'The load sets the secondary current; the primary current follows from it.' },
        solved: { svg: currentSvg(true), caption: 'The voltage steps down ten times, so the current steps up ten times, and the power is the same on both sides.' },
        steps: [
          'Power out: $P = V_s I_s = 12 \\times 2 = 24$ W.',
          'Power in is the same: $I_p = 24 / 120 = 0.2$ A.',
          'Check with the ratio: $I_p = I_s \\cdot N_s/N_p = 2 \\times 12/120 = 0.2$ A = 200 mA.',
        ],
        answer: '200 mA; 24 W',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'A step-up transformer delivers more power from its secondary than it takes in at its primary.',
          answer: false,
          explain: 'It steps the voltage up but the current down by the same ratio. At best (an ideal transformer) power out equals power in; real transformers lose a little as heat.',
        },
      },
      { type: 'text', md: '## Impedance transformation and matching' },
      {
        type: 'text',
        md:
          'Seen from the primary, a load on the secondary looks like a different resistance. The voltage is multiplied by $N_p/N_s$ and the current divided by it, so the ratio $V/I$ — the resistance the source sees — is multiplied by $(N_p/N_s)^2$. This [[reflected impedance]] lets a transformer **match** a load to a source: maximum power transfer needs the load the source sees to equal the source’s own internal resistance.',
      },
      {
        type: 'formula',
        tex: 'Z_p = \\left(\\frac{N_p}{N_s}\\right)^2 Z_L \\qquad \\frac{N_p}{N_s} = \\sqrt{\\frac{Z_p}{Z_L}}',
        caption: 'Impedance seen at the primary, and the turns ratio needed to match',
        where: [
          ['Z_p', 'impedance seen looking into the primary (Ω)'],
          ['Z_L', 'load impedance connected to the secondary (Ω)'],
        ],
      },
      { type: 'figure', svg: matchSvg(), caption: 'Impedance matching with a 10 : 1 transformer. The amplifier supplies ten times the loudspeaker’s voltage at a tenth of its current, so the 8 Ω speaker looks to it like 800 Ω: the turns ratio squared.' },
      {
        type: 'example',
        title: 'Matching a loudspeaker',
        problem: 'An amplifier delivers its maximum power into 2 kΩ. What turns ratio is needed to drive an 8 Ω loudspeaker from it?',
        steps: ['$N_p/N_s = \\sqrt{Z_p/Z_L} = \\sqrt{2000/8} = \\sqrt{250}$.', '$N_p/N_s \\approx 15.8$, so a 15.8 : 1 step-down.', 'Check: $8 \\times 15.8^2 \\approx 2000$ Ω.'],
        answer: 'about 15.8 : 1',
      },
      {
        type: 'keys',
        calc: 'sqrt(2000/8)',
        title: 'On the calculator: the matching ratio, $N_p/N_s = \\sqrt{Z_p/Z_L}$',
        caption: 'Close the parenthesis after the 8, so the square root covers the whole fraction.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistake: forgetting the square',
        md: 'Voltage goes with the turns ratio, current goes against it, and impedance goes with its **square**. A 10 : 1 transformer turns 120 V into 12 V, and makes an 8 Ω load look like 800 Ω, not 80 Ω. Check which way you are looking, too: seen from the high-voltage side a load always looks **larger**; seen from the low-voltage side it looks smaller.',
      },
      { type: 'text', md: '## Losses and efficiency' },
      {
        type: 'table',
        head: ['Loss', 'Cause', 'Grows with', 'Reduced by'],
        rows: [
          ['[[Copper loss]]', 'Resistance of the windings: $I^2 R$', 'The square of the load current', 'Thicker wire'],
          ['Hysteresis loss', 'Taking the core around its B-H loop every cycle', 'Frequency, and the loop area', 'Soft steel or ferrite with a narrow loop'],
          ['Eddy-current loss', 'Currents induced in the core itself', 'The square of frequency and of lamination thickness', 'Thin insulated laminations, ferrite cores'],
          ['Leakage flux (costs voltage, not energy)', 'Flux that links only one winding acts as a small reactance in series, so the output voltage sags under load', 'Poor coupling', 'Winding the coils over each other on a closed core'],
        ],
        caption: 'Where the energy goes. Hysteresis and eddy-current losses together are the [[core loss]], present even with no load. Leakage flux turns nothing into heat, but it is one more reason a real transformer falls short of the ideal one.',
      },
      {
        type: 'formula',
        tex: '\\eta = \\frac{P_{out}}{P_{in}} \\times 100\\,\\% = \\frac{P_{out}}{P_{out} + P_{losses}} \\times 100\\,\\%',
        caption: 'Efficiency',
        where: [
          ['\\eta', 'efficiency (%)'],
          ['P_{out}', 'power delivered to the load (W)'],
          ['P_{losses}', 'copper loss + core loss (W)'],
        ],
      },
      {
        type: 'example',
        title: 'Efficiency',
        problem: 'A transformer delivers 48 W to its load. Its core loss is 1.5 W and its copper loss at this load is 2.5 W. What is its efficiency, and what power does it draw?',
        figure: { svg: lossesSvg(false), caption: 'Where the power goes, with the widths drawn to scale: the two losses are thin slivers beside the power that reaches the load.' },
        solved: { svg: lossesSvg(true), caption: 'The input has to supply the load and both losses: 52 W in for 48 W out.' },
        steps: ['$P_{in} = 48 + 1.5 + 2.5 = 52$ W.', '$\\eta = 48/52 \\times 100 = 92.3$ %.'],
        answer: '92.3 %; 52 W',
      },
      {
        type: 'text',
        md:
          'Large power transformers reach 99 % or better; small ones are typically 80–95 % efficient. Transformers are rated in **volt-amperes** (VA) rather than watts, because the heating of the windings depends on the current whatever the power factor of the load. A 50 VA, 12 V transformer can supply up to $50/12 \\approx 4.2$ A.',
      },
      {
        type: 'check',
        question: {
          type: 'multi',
          q: 'Which losses are present in a transformer even when **no load** is connected? Select all that apply.',
          choices: ['Hysteresis loss in the core', 'Eddy-current loss in the core', 'Copper loss due to the load current', 'Power dissipated in the load'],
          answer: [0, 1],
          explain: 'The core is magnetized back and forth whenever the primary is connected, so the core losses are always there. Copper loss due to the load current only appears when a load draws current (a tiny amount flows from the magnetizing current alone).',
        },
      },
      { type: 'text', md: '## Kinds of transformer' },
      { type: 'figure', svg: symbolsSvg(), caption: 'Circuit symbols. The two straight lines mean an iron core; the dots mark winding ends that go positive at the same moment.' },
      {
        type: 'text',
        md:
          '- **Isolation transformer** — usually 1 : 1. Its secondary has no connection to the power line’s ground or neutral, so touching one side of its output does not complete a path to ground. Service benches use one when working on line-powered equipment; [Electrical safety, grounding and ESD](#lesson-electrical-safety) explains what it does and does not protect you from.\n' +
          '- **Center-tapped** — the secondary has a connection halfway along it, giving two equal voltages in antiphase. Used in [full-wave rectifiers](#lesson-rectifiers) and for ± (split) supplies.\n' +
          '- **Multi-winding** — several separate secondaries on one core, for example 5 V and ±15 V from one power transformer.\n' +
          '- **Autotransformer** — a single winding with a tap. Part of the winding is shared by input and output, so it is smaller and cheaper, and an adjustable version (a variac) gives a variable AC supply — but it provides **no isolation**.\n' +
          '- **Cores**: laminated silicon steel at line frequency (60 Hz); ferrite in switch-mode supplies at tens or hundreds of kilohertz, where a much smaller transformer can pass the same power; air cores for radio frequencies.',
      },
      { type: 'figure', svg: dotsSvg(), caption: 'Left: the dots tell you which ends of the windings rise and fall together. Right: measured from its center tap, the two ends of the secondary give equal voltages that are always opposite, which is what a full-wave rectifier or a split supply needs.' },
      { type: 'figure', svg: autoSvg(), caption: 'Why only separate windings isolate. The isolation transformer’s output has no wire in common with the power line; the autotransformer’s output (here 90 V from three quarters of the turns) shares one, so its output is live with respect to ground.' },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Transformers and line voltage',
        md:
          '- The primary of a power transformer is at line voltage, 120 V: insulate and fuse it properly, keep fingers off its terminals, and unplug it before touching the wiring.\n' +
          '- A transformer works backward too. Feed 12 V into the secondary of a 120 V : 12 V transformer and the primary produces 120 V — never back-feed an unknown transformer.\n' +
          '- An **autotransformer** (variac) gives **no** isolation: its output is connected directly to the power line.\n' +
          '- An isolation transformer removes the ground path through you from one side, but touching **both** output terminals is still lethal.\n' +
          '- A current transformer (used to measure large currents) must never have its secondary open-circuited while current flows — it can generate a dangerously high voltage.',
      },
      {
        type: 'keypoints',
        items: [
          'A transformer couples two windings through a shared, changing flux: it works on AC, not on steady DC.',
          'Mutual inductance $M = k\\sqrt{L_1 L_2}$; iron-cored windings have $k$ close to 1.',
          'Voltage ratio = turns ratio: $V_s/V_p = N_s/N_p$. Step-down if $N_s < N_p$, step-up if $N_s > N_p$.',
          'Current ratio is the inverse: $I_p/I_s = N_s/N_p$; ideally power in = power out. The primary current follows the load.',
          'A load $Z_L$ seen through the transformer looks like $(N_p/N_s)^2 Z_L$ — used for impedance matching.',
          'Losses: copper ($I^2R$) and core (hysteresis and eddy currents); leakage flux costs output voltage, not energy. $\\eta = P_{out}/P_{in}$; ratings are in VA.',
          'Isolation, center-tapped, multi-winding and autotransformers serve different jobs; only a separate-winding transformer isolates.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why will a transformer not work on a steady DC supply?',
        choices: [
          'A steady current gives a steady flux, and an unchanging flux induces no voltage in the secondary',
          'DC cannot flow through a coil of wire',
          'The core would block the DC',
          'DC would make the turns ratio zero',
        ],
        answer: 0,
        explain: 'Induction needs a changing flux. On DC the primary is just a low resistance across the supply and may overheat.',
      },
      {
        type: 'numeric',
        q: 'A transformer has 500 primary turns and 2000 secondary turns. The primary is connected to 24 V AC. What is the secondary voltage?',
        answer: 96,
        unit: 'V',
        calc: '24*2000/500',
        explain: '$V_s = V_p \\cdot N_s/N_p = 24 \\times 2000/500 = 96$ V — a 1 : 4 step-up.',
      },
      {
        type: 'numeric',
        q: 'What turns ratio $N_p/N_s$ is needed to obtain 6 V from a 120 V supply?',
        answer: 20,
        tolerance: 0.01,
        calc: '120/6',
        explain: '$N_p/N_s = V_p/V_s = 120/6 = 20$, a 20 : 1 step-down.',
      },
      {
        type: 'numeric',
        q: 'An ideal 10 : 1 step-down transformer supplies 3 A to its load. What current flows in the primary?',
        answer: 0.3,
        unit: 'A',
        calc: '3*1/10',
        explain: '$I_p = I_s \\cdot N_s/N_p = 3 \\times 1/10 = 0.3$ A. The current goes down as the voltage goes up on the primary side.',
      },
      {
        type: 'numeric',
        q: 'A 4 Ω loudspeaker is connected to the secondary of a 12 : 1 transformer. What resistance does the amplifier see at the primary?',
        answer: 576,
        unit: 'Ω',
        calc: '12^2*4',
        explain: '$Z_p = (N_p/N_s)^2 Z_L = 12^2 \\times 4 = 576$ Ω.',
      },
      {
        type: 'tf',
        q: 'An ideal transformer with no load connected to its secondary draws no primary current.',
        answer: true,
        explain: 'With no secondary current there is nothing to supply, so an ideal transformer draws nothing. A real one draws a small magnetizing current and supplies its core losses.',
      },
      {
        type: 'numeric',
        q: 'A transformer takes 120 W from the power line and delivers 111 W to its load. What is its efficiency?',
        answer: 92.5,
        unit: '%',
        calc: '111/120*100',
        explain: '$\\eta = 111/120 \\times 100 = 92.5$ %. The missing 9 W heats the windings and the core.',
      },
      {
        type: 'match',
        q: 'Match each transformer with what it is used for.',
        pairs: [
          ['Isolation transformer', 'Separating equipment from the power line’s ground reference'],
          ['Center-tapped transformer', 'Full-wave rectifier or split ± supply'],
          ['Autotransformer (variac)', 'Adjustable AC voltage, with no isolation'],
          ['Ferrite-cored transformer', 'High-frequency switch-mode power supply'],
        ],
        explain: 'Only transformers with separate windings isolate; the autotransformer shares one winding between input and output.',
      },
      {
        type: 'mcq',
        q: 'Laminating the iron core of a transformer mainly reduces…',
        choices: ['eddy-current loss', 'copper loss', 'leakage inductance', 'the turns ratio'],
        answer: 0,
        explain: 'Thin insulated sheets confine the eddy currents to small loops. Copper loss depends on the winding resistance; hysteresis loss on the core material.',
      },
      { type: 'gen', exercise: 'transformer-secondary-voltage' },
      { type: 'gen', exercise: 'transformer-primary-current' },
      { type: 'gen', exercise: 'reflected-impedance' },
    ],
  });
})();
