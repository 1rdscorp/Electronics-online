/* Lesson: The MOSFET (Analog → Semiconductor devices). */
(function () {
  'use strict';

  // Symbols: n-channel enhancement, p-channel enhancement, n-channel depletion.
  function symbolsSvg() {
    const t = (x, y, s, col, anchor, size, weight) =>
      '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" style="font:' + (weight || 600) + ' ' + (size || 13) + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    const L = (x1, y1, x2, y2, col, w) => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="stroke:' + (col || 'var(--c-ink)') + ';stroke-width:' + (w || 2.5) + ';stroke-linecap:round"/>';
    const sym = (ox, kind, title, sub) => {
      const gx = ox + 50, cx = gx + 12, rx = gx + 46;
      let s = '';
      // gate
      s += L(ox, 128, gx, 128, 'var(--c-wire)') + L(gx, 62, gx, 128, 'var(--c-ink)', 3);
      // channel
      if (kind === 'dep') s += L(cx, 58, cx, 132, 'var(--c-ink)', 4);
      else s += L(cx, 58, cx, 76, 'var(--c-ink)', 4) + L(cx, 86, cx, 104, 'var(--c-ink)', 4) + L(cx, 114, cx, 132, 'var(--c-ink)', 4);
      // drain, source, body
      s += L(cx, 67, rx, 67) + L(rx, 67, rx, 28, 'var(--c-wire)');
      s += L(cx, 123, rx, 123) + L(rx, 123, rx, 162, 'var(--c-wire)');
      s += L(cx, 95, rx, 95) + L(rx, 95, rx, 123);
      // body arrow: into the channel for n-channel, out of it for p-channel
      if (kind === 'p') s += '<polygon points="' + (cx + 24) + ',95 ' + (cx + 14) + ',89 ' + (cx + 14) + ',101" style="fill:var(--c-ink)"/>';
      else s += '<polygon points="' + (cx + 3) + ',95 ' + (cx + 13) + ',89 ' + (cx + 13) + ',101" style="fill:var(--c-ink)"/>';
      s += t(ox - 4, 133, 'G', 'var(--c-ink)', 'end', 14, 700);
      s += t(rx + 9, 36, 'D', 'var(--c-ink)', 'start', 14, 700);
      s += t(rx + 9, 160, 'S', 'var(--c-ink)', 'start', 14, 700);
      if (Array.isArray(title)) {
        s += t(ox + 60, 186, title[0], 'var(--c-ink)', 'middle', 13, 700);
        s += t(ox + 60, 202, title[1], 'var(--c-ink)', 'middle', 13, 700);
        s += t(ox + 60, 219, sub, 'var(--c-muted)', 'middle', 12, 500);
      } else {
        s += t(ox + 60, 188, title, 'var(--c-ink)', 'middle', 13, 700);
        s += t(ox + 60, 205, sub, 'var(--c-muted)', 'middle', 12, 500);
      }
      return s;
    };
    const vgs0 = 'V<tspan dy="3" font-size="9">GS</tspan><tspan dy="-3"> = 0</tspan>';
    const label = 'role="img" aria-label="MOSFET symbols: n-channel enhancement, p-channel enhancement and n-channel depletion"';
    return EL.semiKit.figPair(
      '<svg viewBox="0 0 600 215" width="600" ' + label + '>' +
        sym(30, 'n', 'n-channel enhancement', 'off at ' + vgs0) +
        sym(230, 'p', 'p-channel enhancement', 'everything reversed') +
        sym(430, 'dep', 'n-channel depletion', 'on at ' + vgs0) + '</svg>',
      '<svg viewBox="0 0 420 228" width="420" ' + label + '>' +
        sym(16, 'n', ['n-channel', 'enhancement'], 'off at ' + vgs0) +
        sym(152, 'p', ['p-channel', 'enhancement'], 'reversed') +
        sym(288, 'dep', ['n-channel', 'depletion'], 'on at ' + vgs0) + '</svg>'
    );
  }

  const K = EL.semiKit;

  // The channel at four drain voltages (V_GS = 4 V, V_T = 2 V): its thickness follows the local
  // gate-to-channel voltage, from the gradual-channel model the two formulas come from.
  function channelSvg() {
    const b = K.fig(720, 404, 'Four cross-sections of an n-channel MOSFET with 4 volts on the gate and a 2 volt threshold. At 0.2 volts from drain to source the channel is even. At 1 volt it is thinner at the drain end. At 2 volts it just pinches off at the drain. At 6 volts the pinch-off point has moved a little toward the source and the current stays the same');
    const C = b.C;
    const Vov = 2;
    b.text(360, 20, 'The same transistor in all four: V_{GS} = 4 V, V_{T} = 2 V', { sz: 13.5 });
    const panel = (ox, oy, title, vds, vEnd, note) => {
      b.text(ox + 175, oy + 15, title, { sz: 13.5 });
      b.rect(ox + 20, oy + 62, 310, 84, { fill: C.ptype, c: 'none', w: 0 });
      b.rect(ox + 36, oy + 62, 76, 40, { fill: C.ntype, c: C.ink, w: 1.2 });
      b.rect(ox + 238, oy + 62, 76, 40, { fill: C.ntype, c: C.ink, w: 1.2 });
      b.rect(ox + 20, oy + 62, 310, 84, { c: C.ink, w: 1.4 });
      b.rect(ox + 108, oy + 53, 134, 9, { fill: C.oxide, c: C.ink, w: 1 });
      b.rect(ox + 108, oy + 41, 134, 12, { fill: C.metal, c: C.ink, w: 1 });
      b.rect(ox + 50, oy + 54, 44, 8, { fill: C.metal, c: C.ink, w: 1 });
      b.rect(ox + 256, oy + 54, 44, 8, { fill: C.metal, c: C.ink, w: 1 });
      b.text(ox + 72, oy + 48, 'S', { sz: 13, b: 2 });
      b.text(ox + 175, oy + 37, 'G', { sz: 13, b: 2 });
      b.text(ox + 278, oy + 48, 'D', { sz: 13, b: 2 });
      b.text(ox + 74, oy + 87, 'N⁺', { sz: 13 });
      b.text(ox + 276, oy + 87, 'N⁺', { sz: 13 });
      b.text(ox + 175, oy + 138, 'P body', { sz: 12, c: C.muted, b: 0 });
      // the channel: thickness in proportion to the local overdrive
      const x0 = ox + 112, L = 126;
      const sat = vds > Vov;
      const Lc = sat ? L * 0.84 : L; // beyond pinch-off the channel ends short of the drain
      const ve = Math.min(vds, Vov);
      const pts = [[x0, oy + 62]];
      for (let k = 0; k <= 40; k++) {
        const u = k / 40;
        const t = 13 * Math.sqrt(Math.max(0, 1 - (u * (2 * Vov * ve - ve * ve)) / (Vov * Vov)));
        pts.push([x0 + u * Lc, oy + 62 + t]);
      }
      pts.push([x0 + Lc, oy + 62]);
      b.poly(pts, { fill: C.electron, c: 'none', w: 0, fop: 0.85 });
      if (sat) {
        b.arrow(x0 + Lc + 2, oy + 67, x0 + L - 1, oy + 67, { c: C.electron, w: 1.6, head: 6 });
        b.line(x0 + Lc, oy + 76, x0 + Lc, oy + 84, { c: C.accent, w: 1.4 });
      }
      b.text(x0 + 4, oy + 98, '4 V', { a: 'l', sz: 12.5, c: C.accent });
      b.text(sat ? x0 + Lc + 8 : x0 + L - 4, oy + 98, vEnd, { a: 'r', sz: 12.5, c: C.accent });
      b.text(ox + 175, oy + 166, note, { sz: 12.5, c: C.muted, b: 0 });
    };
    panel(5, 30, 'V_{DS} = 0.2 V: ohmic', 0.2, '3.8 V', 'an even channel, like a resistor: I_{D} = 0.38 mA');
    panel(365, 30, 'V_{DS} = 1 V: still ohmic', 1, '3 V', 'thinner toward the drain: I_{D} = 1.5 mA');
    panel(5, 216, 'V_{DS} = 2 V: pinch-off', 2, '2 V = V_{T}', 'the drain end just closes: I_{D} = 2 mA');
    panel(365, 216, 'V_{DS} = 6 V: saturation', 6, '2 V = V_{T}', 'the pinch-off point moves back a little: I_{D} ≈ 2 mA');
    return b.svg();
  }

  // The two formulas as graphs (V_T = 2 V, k = 0.5 mA/V², the values of the worked example).
  function curvesSvg() {
    const b = K.fig(740, 340, 'Left: drain current against gate voltage in saturation, zero up to the 2 volt threshold and then rising as the square of the overdrive, 2 milliamps at 4 volts. Right: drain current against drain voltage for gate voltages of 3, 4, 5 and 6 volts; each curve rises in the ohmic region and goes level beyond the pinch-off line. The two example points are marked on the 4 volt curve');
    const C = b.C;
    const VT = 2, k = 0.5; // V, mA/V²
    const sq = (vgs) => (vgs > VT ? k * (vgs - VT) * (vgs - VT) : 0);
    const id = (vgs, vds) => {
      const ov = vgs - VT;
      return ov <= 0 ? 0 : vds < ov ? k * (2 * ov * vds - vds * vds) : k * ov * ov;
    };
    b.text(158, 20, 'Saturation current against V_{GS}', { sz: 13.5 });
    b.text(515, 20, 'I_{D} against V_{DS} at four gate voltages', { sz: 13.5 });
    const R1 = { x: 58, y: 52, w: 200, h: 226 }, R2 = { x: 340, y: 52, w: 350, h: 226 };
    // regions of the output characteristics
    const X2 = (v) => R2.x + (v / 8) * R2.w, Y2 = (i) => R2.y + R2.h - (i / 9) * R2.h;
    const par = [];
    for (let j = 0; j <= 40; j++) {
      const v = (Math.sqrt(9 / k) * j) / 40;
      par.push([X2(v), Y2(k * v * v)]);
    }
    b.poly(par.concat([[X2(0), Y2(9)]]), { fill: C.accent, c: 'none', w: 0, fop: 0.1 });
    b.poly(par.concat([[X2(8), Y2(9)], [X2(8), Y2(0)]]), { fill: C.analog, c: 'none', w: 0, fop: 0.07 });
    const P1 = b.axes(R1, { x0: 0, x1: 6, y0: 0, y1: 9, xt: [2, 4, 6], yt: [2, 4, 6, 8], xl: 'V_{GS}, V', yl: 'I_{D}, mA' });
    const P2 = b.axes(R2, { x0: 0, x1: 8, y0: 0, y1: 9, xt: [2, 4, 6, 8], yt: [2, 4, 6, 8], xl: 'V_{DS}, V', yl: 'I_{D}, mA' });
    // each gate voltage: a level on the left graph is the flat part of a curve on the right
    [3, 4, 5, 6].forEach((vgs) => {
      const hot = vgs === 4;
      b.line(P1.X(vgs), P1.Y(sq(vgs)), R2.x, P1.Y(sq(vgs)), { c: C.muted, w: 1.2, dash: '3 4' });
      b.curve((v) => id(vgs, v), P2, 0, 8, { c: hot ? C.analog : C.ink, w: hot ? 2.8 : 1.8, n: 200 });
      b.text(R2.x + R2.w + 7, P2.Y(sq(vgs)) + 4, vgs + ' V', { a: 'l', sz: 12.5, c: hot ? C.analog : C.ink });
    });
    b.text(R2.x + R2.w + 7, R2.y + 2, 'V_{GS}', { a: 'l', sz: 12.5 });
    b.wire(par, { c: C.muted, w: 1.6, dash: '6 4' });
    b.curve(sq, P1, 0, 6, { c: C.analog, w: 2.8 });
    [3, 4, 5, 6].forEach((vgs) => b.circle(P1.X(vgs), P1.Y(sq(vgs)), 3.6, { fill: C.bg, c: C.analog, w: 2 }));
    b.text(P1.X(1), P1.Y(0) - 9, 'off', { sz: 12.5, c: C.muted, b: 0 });
    b.text(P1.X(2), P1.Y(0) - 26, 'V_{T}', { sz: 12.5 });
    b.line(P1.X(2), P1.Y(0) - 20, P1.X(2), P1.Y(0) - 4, { c: C.ink, w: 1.4 });
    b.text(P1.X(3.9), P1.Y(4.4), 'I_{D} = k (V_{GS} − V_{T})^{2}', { a: 'r', sz: 12.5, halo: 1 });
    b.text(P2.X(1.15), P2.Y(8.2), 'OHMIC', { sz: 12, c: C.accent });
    b.text(P2.X(6.1), P2.Y(6.2), 'SATURATION', { sz: 12, c: C.analog });
    b.text(P2.X(3.25), P2.Y(3.7), 'pinch-off line:', { a: 'l', sz: 12, c: C.muted, b: 0, halo: 1 });
    b.text(P2.X(3.25), P2.Y(3.7) + 15, 'V_{DS} = V_{GS} − V_{T}', { a: 'l', sz: 12, c: C.muted, b: 0, halo: 1 });
    // the two points of the worked example
    b.circle(P2.X(6), P2.Y(2), 5, { fill: C.analog, c: C.bg, w: 1.5 });
    b.text(P2.X(6), P2.Y(2) - 11, '(a) 6 V, 2 mA', { sz: 12.5, halo: 1 });
    b.circle(P2.X(1), P2.Y(1.5), 5, { fill: C.analog, c: C.bg, w: 1.5 });
    b.text(P2.X(1) + 9, P2.Y(1.5) + 16, '(b) 1 V, 1.5 mA', { a: 'l', sz: 12.5, halo: 1 });
    return b.svg();
  }

  // A low-side MOSFET switch, off and on, with the numbers of the worked example.
  // given: without the voltage across the switch and the power in it when on.
  function switchSvg(given) {
    const b = K.fig(720, 264, given
      ? 'A MOSFET switching a load. The load is between the supply and the drain and the source is grounded. With the gate at 0 volts the MOSFET acts as an open switch: no current, and the whole supply voltage across it. With the gate at 10 volts it acts as a 0.04 ohm resistor that carries 5 amperes'
      : 'A MOSFET switching a load. The load is between the supply and the drain and the source is grounded. With the gate at 0 volts the MOSFET acts as an open switch: no current, and the whole supply voltage across it. With the gate at 10 volts it acts as a 0.04 ohm resistor: 5 amperes flow and only 0.2 volts is lost across it');
    const C = b.C;
    const one = (ox, on) => {
      b.text(ox + 204, 22, on ? 'Gate at 10 V: on' : 'Gate at 0 V: off', { sz: 14 });
      const p = b.nmos(ox + 150, 176, { lead: 62 });
      const dx = p.d[0];
      b.line(dx, 49, dx, 64);
      b.rect(dx - 34, 64, 68, 40, { fill: C.panel, c: C.ink, w: 1.6, r: 6 });
      b.text(dx, 89, 'load', { sz: 13 });
      b.line(dx, 104, dx, p.d[1]);
      b.line(dx, p.s[1], dx, 232);
      b.gnd(dx, 232);
      b.term(dx, 44);
      b.text(dx + 12, 48, 'V_{DD}', { a: 'l', sz: 13, c: C.pos });
      // gate drive and the resistor that keeps the gate from floating
      b.term(p.g[0] - 5, 176);
      b.text(p.g[0] - 6, 158, on ? '10 V' : '0 V', { sz: 13, c: on ? C.pos : C.muted });
      b.res(p.g[0] + 26, 176, p.g[0] + 26, 232, { len: 34 });
      b.dot(p.g[0] + 26, 176);
      b.gnd(p.g[0] + 26, 232);
      b.text(ox + 128, 168, 'G', { sz: 13, b: 2 });
      b.text(dx + 10, 142, 'D', { a: 'l', sz: 13, b: 2 });
      b.text(dx + 10, 220, 'S', { a: 'l', sz: 13, b: 2 });
      // what it amounts to
      b.text(ox + 222, 172, 'acts', { sz: 12.5, c: C.muted, b: 0 });
      b.text(ox + 222, 188, 'as', { sz: 12.5, c: C.muted, b: 0 });
      const ex = ox + 264;
      if (on) b.res(ex, 136, ex, 216, { len: 40, c: C.analog, lead: C.analog });
      else b.sw(ex, 136, ex, 216, { open: 1, c: C.analog, lead: C.analog });
      b.text(ex + 8, 124, on ? 'R_{DS(on)} = 0.04 Ω' : 'an open switch', { sz: 12.5, c: C.analog });
      b.text(ex + 22, 162, on ? 'I_{D} = 5 A' : 'I_{D} ≈ 0', { a: 'l', sz: 13 });
      if (!(on && given)) b.text(ex + 22, 182, on ? 'V_{DS} = 0.2 V' : 'V_{DS} = V_{DD}', { a: 'l', sz: 13 });
      if (on && !given) b.text(ex + 22, 202, 'P = 1.0 W', { a: 'l', sz: 13 });
      if (on) {
        b.arrow(dx - 14, 110, dx - 14, 134, { c: C.analog, w: 2, head: 8 });
        b.text(dx - 22, 127, '5 A', { a: 'r', sz: 13, c: C.analog });
      }
    };
    one(-30, false);
    one(322, true);
    return b.svg();
  }

  // Drain current against gate voltage for the three kinds of n-channel FET, from their square laws.
  function transferSvg() {
    const b = K.fig(736, 268, 'Three graphs of drain current against gate voltage. Enhancement MOSFET: no current until the gate is above a positive threshold. Depletion MOSFET: current flows at zero gate voltage, falls to zero at a negative gate voltage and rises further for positive gate voltage. JFET: the same shape as the depletion MOSFET, but only for zero and negative gate voltage');
    const C = b.C;
    const sqr = (x) => x * x;
    const list = [
      ['Enhancement MOSFET', 'off at V_{GS} = 0', (v) => (v > 2 ? 0.5 * sqr(v - 2) : 0), -5, 6],
      ['Depletion MOSFET', 'on at V_{GS} = 0', (v) => (v > -4 ? 0.25 * sqr(v + 4) : 0), -5, 6],
      ['JFET', 'on at V_{GS} = 0', (v) => (v > -4 ? 4 * sqr(1 + v / 4) : 0), -5, 0],
    ];
    list.forEach((it, j) => {
      const ox = 4 + j * 244;
      const r = { x: ox + 34, y: 70, w: 190, h: 150 };
      b.text(ox + 129, 22, it[0], { sz: 14 });
      b.text(ox + 129, 40, it[1], { sz: 12.5, c: C.muted, b: 0 });
      if (j === 2) {
        b.rect(r.x + (5 / 11) * r.w, r.y, (6 / 11) * r.w, r.h, { fill: C.bad, c: 'none', w: 0, fop: 0.1 });
      }
      const P = b.axes(r, { x0: -5, x1: 6, y0: 0, y1: 10, xt: [-4, -2, 2, 4], yt: j ? [8] : [4, 8], xl: 'V_{GS}, V', yl: 'I_{D}, mA', ylx: 6 });
      b.curve(it[2], P, it[3], it[4], { c: C.analog, w: 2.8 });
      if (j === 0) {
        b.text(P.X(2), P.Y(0) - 26, 'V_{T}', { sz: 12.5 });
        b.line(P.X(2), P.Y(0) - 20, P.X(2), P.Y(0) - 4, { c: C.ink, w: 1.4 });
        b.circle(P.X(0), P.Y(0), 4.5, { fill: C.bg, c: C.analog, w: 2 });
      } else {
        b.circle(P.X(0), P.Y(4), 4.5, { fill: C.bg, c: C.analog, w: 2 });
        b.text(P.X(0) - 9, P.Y(4) - 8, j === 2 ? 'I_{DSS}' : 'on', { a: 'r', sz: 12.5, halo: 1 });
        b.text(P.X(-4), P.Y(0) - 26, j === 2 ? 'V_{GS(off)}' : 'cut off', { sz: 12.5, halo: 1 });
        b.line(P.X(-4), P.Y(0) - 20, P.X(-4), P.Y(0) - 4, { c: C.ink, w: 1.4 });
      }
      if (j === 2) {
        b.text(P.X(3), P.Y(6.6), 'keep out:', { sz: 12, c: C.bad });
        b.text(P.X(3), P.Y(6.6) + 15, 'the gate', { sz: 12, c: C.bad, b: 0 });
        b.text(P.X(3), P.Y(6.6) + 30, 'junction', { sz: 12, c: C.bad, b: 0 });
        b.text(P.X(3), P.Y(6.6) + 45, 'would conduct', { sz: 12, c: C.bad, b: 0 });
      }
    });
    return b.svg();
  }

  EL.lesson({
    id: 'mosfet',
    subcategory: 'semiconductors',
    title: 'The MOSFET',
    summary: 'A transistor controlled by voltage alone: how a gate voltage creates a conducting channel, the ohmic and saturation regions, and why MOSFETs need careful handling.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Describe the structure of an n-channel enhancement MOSFET and why its gate draws no current',
      'Explain how a gate voltage above the threshold $V_T$ creates an inversion-layer channel',
      'Tell the ohmic region from the saturation region using $V_{GS}$, $V_{DS}$ and $V_T$',
      'Calculate drain current in saturation with the square law $I_D = k(V_{GS} - V_T)^2$',
      'Use a MOSFET as a switch and compare depletion-mode MOSFETs and JFETs',
      'Handle MOSFETs safely to avoid static damage',
    ],
    references: [
      { book: 'grob', where: 'Chapter 30, sections 30-1 JFETs and Their Characteristics, 30-4 MOSFETs and Their Characteristics and 30-6 Handling MOSFETs' },
      { book: 'floyd', where: 'Chapter 17, section 17-5 DC Operation of Field-Effect Transistors (FETs)' },
      { book: 'brown', where: 'Appendix B, section B.1 Transistor Switches (NMOS and PMOS transistors as switches)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.4 Metal Oxide Semiconductor Field-Effect Transistors)' },
    ],
    tags: ['MOSFET', 'FET', 'threshold voltage', 'inversion layer', 'pinch-off', 'ESD', 'JFET'],
    blocks: [
      { type: 'text', md:
        'A [BJT](#lesson-bjt) is controlled by a *current* into its base. A **field-effect transistor** (FET) is controlled by a *voltage*: an electric field from the gate decides how well a channel between two other terminals conducts. The most important FET — and in fact the most manufactured object in history, with billions in every processor and memory chip — is the [[MOSFET]], the metal-oxide-semiconductor field-effect transistor.\n\n' +
        'Its gate is separated from everything else by a thin layer of glass (silicon dioxide). No current can flow through glass, so the gate draws practically **zero** steady current. A tiny voltage signal can control a large current without loading whatever drives it.' },

      { type: 'text', md:
        '## Structure of an n-channel enhancement MOSFET\n\n' +
        '* The **body** (or substrate) is a block of lightly doped **P-type** silicon.\n' +
        '* Two heavily doped **N⁺** islands are made in its surface: the **source** and the **drain**.\n' +
        '* Between them, the surface is covered by a very thin layer of **silicon dioxide** (the oxide) — from about a nanometer in modern chips to around 100 nm in power devices.\n' +
        '* On top of the oxide sits the **gate** electrode (originally metal, nowadays often heavily doped polysilicon).\n\n' +
        'The body is usually connected to the source, leaving three terminals: gate (G), drain (D) and source (S). With no gate voltage, the path from source to drain is N–P–N: two PN junctions back to back. Whichever way you connect a drain supply, one of them is reverse-biased, so no current flows. The transistor is **normally off** — that is what *enhancement* mode means.' },
      { type: 'sim', id: 'mosfet-inside', params: { VGS: 0, VDS: 2 }, title: 'Inside an n-channel MOSFET',
        caption: 'Raise $V_{GS}$ slowly. First the positive gate pushes holes away (a depletion layer of bare acceptor ions). At the threshold, electrons gather under the oxide and form an n-type channel joining source and drain. Then raise $V_{DS}$ and watch the channel thin out at the drain end until it pinches off.' },

      { type: 'text', md:
        '## The threshold voltage and the inversion layer\n\n' +
        'The gate, the oxide and the body form a capacitor. Make the gate positive and the capacitor charges: positive charge on the gate, negative charge in the silicon just under the oxide.\n\n' +
        '1. At small $V_{GS}$ the field repels the holes (the majority carriers of the P body) from the surface, leaving a **depletion layer** of fixed negative acceptor ions. Still no channel.\n' +
        '2. As $V_{GS}$ rises further, the field also attracts **electrons** — the minority carriers of the body, plus plenty supplied by the N⁺ source and drain — to the surface.\n' +
        '3. At the [[threshold voltage]] $V_T$ (also written $V_{GS(th)}$), the thin surface layer holds more electrons than holes: it has been turned from P-type into N-type. This **[[inversion layer]]** is an N-type channel connecting source to drain, and current can flow.\n' +
        '4. Above $V_T$, every extra volt adds more electrons to the channel, so it conducts better and better.\n\n' +
        'Typical thresholds are 2–4 V for power MOSFETs, 1–2 V for “logic-level” parts that a 5 V or 3.3 V signal can drive, and a few tenths of a volt for transistors inside modern chips. The amount by which $V_{GS}$ exceeds $V_T$ is called the **overdrive**, $V_{GS} - V_T$.' },
      { type: 'check', question: { type: 'tf',
        q: 'An n-channel enhancement MOSFET with $V_T$ = 2 V conducts when $V_{GS}$ = 0 V.',
        answer: false,
        explain: 'With $V_{GS}$ below the threshold there is no inversion layer: source and drain are separated by P-type silicon (two back-to-back junctions). Enhancement MOSFETs are **normally off**.' } },

      { type: 'text', md:
        '## Ohmic and saturation regions\n\n' +
        'Once the channel exists, what happens depends on the drain–source voltage.\n\n' +
        '**Ohmic region (small $V_{DS}$).** The channel is the same thickness all along, and it behaves like a resistor: double $V_{DS}$ and $I_D$ doubles. The resistance is set by the gate voltage — more overdrive, more electrons, lower resistance. This makes the MOSFET a **voltage-controlled resistor**, and it is the region a MOSFET switch uses when it is fully on.\n\n' +
        '**Pinch-off.** The voltage between the gate and the channel is $V_{GS}$ at the source end but only $V_{GS} - V_{DS}$ at the drain end. So as $V_{DS}$ grows, the channel gets thinner near the drain. When $V_{DS}$ reaches $V_{GS} - V_T$ the gate-to-channel voltage at the drain end falls to the threshold and the channel [[pinch-off|pinches off]] there.\n\n' +
        '**Saturation region ($V_{DS} \\ge V_{GS} - V_T$).** Raising $V_{DS}$ further just moves the pinch-off point a little; the extra voltage is dropped across a short depleted zone near the drain, whose field shoots the arriving electrons across (watch the spray in the animation). The current now depends almost only on $V_{GS}$: the characteristic curves go flat. This is the region used for amplifiers.' },
      { type: 'figure', svg: channelSvg(), caption: 'One transistor at four drain voltages. The blue layer under the oxide is the channel, and the number at each end is the voltage from the gate to the channel there. The channel is thick where that voltage is well above $V_T$ and closes where it has fallen to $V_T$. Once the channel has pinched off, more $V_{DS}$ hardly changes the current.' },
      { type: 'formula', tex: 'I_D = k \\left( V_{GS} - V_T \\right)^2 \\quad \\text{for } V_{DS} \\ge V_{GS} - V_T', caption: 'Square law: drain current in saturation (enhancement MOSFET).',
        where: [['I_D', 'drain current, A'], ['k', 'device constant, A/V² (set by channel width, length and oxide thickness)'], ['V_{GS}', 'gate–source voltage, V'], ['V_T', 'threshold voltage, V']] },
      { type: 'formula', tex: 'I_D = k \\left[ 2 \\left( V_{GS} - V_T \\right) V_{DS} - V_{DS}^2 \\right] \\quad \\text{for } V_{DS} < V_{GS} - V_T', caption: 'Ohmic (triode) region. At the boundary $V_{DS} = V_{GS} - V_T$ both formulas give the same current; when $V_{GS} \\le V_T$, $I_D \\approx 0$ (cutoff).',
        where: [['V_{DS}', 'drain–source voltage, V']] },
      { type: 'callout', kind: 'warning', title: 'Same word, different meaning', md:
        'For a **BJT**, “saturation” means fully on with $V_{CE}$ ≈ 0.2 V — a closed switch. For a **MOSFET**, “saturation” means the flat part of the curves where current is set by the gate voltage — what a BJT calls the *active* region. A MOSFET switch that is fully on is in the **ohmic** region. Some books avoid the confusion by calling the MOSFET regions “triode” and “active”.' },
      { type: 'example', title: 'Which region, and how much current?',
        problem: 'An n-channel MOSFET has $V_T$ = 2 V and $k$ = 0.5 mA/V². With $V_{GS}$ = 4 V, find $I_D$ for (a) $V_{DS}$ = 6 V and (b) $V_{DS}$ = 1 V.',
        steps: [
          'Overdrive: $V_{GS} - V_T$ = 4 − 2 = 2 V. So the boundary between the regions is at $V_{DS}$ = 2 V.',
          '(a) $V_{DS}$ = 6 V ≥ 2 V → **saturation**. $I_D = 0.5\\text{ mA/V}^2 \\times (2\\text{ V})^2$ = **2 mA**, and it would stay about 2 mA at 4 V or 10 V too. (Set these values on the animation above and it reads 2.08 mA: in a real device the pinch-off point creeps toward the source as $V_{DS}$ rises, which adds about 1 % per volt. The square law leaves that out.)',
          '(b) $V_{DS}$ = 1 V < 2 V → **ohmic**. $I_D = 0.5 \\times [2 \\times 2 \\times 1 - 1^2] = 0.5 \\times 3$ = **1.5 mA**.',
          'In (b) the channel acts like a resistance of roughly $V_{DS}/I_D$ = 1 V/1.5 mA ≈ 670 Ω.',
        ],
        answer: '(a) 2 mA in saturation; (b) 1.5 mA in the ohmic region.',
        solved: { svg: curvesSvg(),
          caption: 'The two formulas as graphs, for the transistor of the example ($V_T$ = 2 V, $k$ = 0.5 mA/V²). Left: the square law. Right: each curve climbs through the ohmic region, meets the dashed pinch-off line at $V_{DS} = V_{GS} - V_T$ and then stays level at the square-law current. Points (a) and (b) are the two answers of the example.' } },
      { type: 'keys', calc: '0.5e-3*sq(4-2)', unit: 'A', title: 'On the calculator: $I_D = k(V_{GS} - V_T)^2$',
        caption: 'Put the overdrive in parentheses so that it is subtracted first and then squared; 0.5 mA/V² goes in as 0.5 SHIFT m.' },
      { type: 'check', question: { type: 'mcq',
        q: 'An n-channel MOSFET has $V_T$ = 1.5 V. It operates at $V_{GS}$ = 3 V and $V_{DS}$ = 0.5 V. Which region is it in?',
        choices: ['Ohmic (triode)', 'Saturation', 'Cutoff', 'Breakdown'], answer: 0,
        explain: '$V_{GS} > V_T$, so a channel exists. $V_{GS} - V_T$ = 1.5 V, and $V_{DS}$ = 0.5 V is **less** than that, so the channel is not pinched off: **ohmic** region.' } },

      { type: 'text', md:
        '## The MOSFET as a switch\n\n' +
        'Drive the gate to 0 V and the MOSFET is off: only a tiny leakage flows. Drive it well above the threshold — typically 10 V for a standard power MOSFET, or 4.5–5 V for a logic-level one — and it is fully on in the ohmic region, behaving like a small resistance called $R_{DS(on)}$. Power MOSFETs reach a few milliohms, so they can switch tens of amperes while losing very little power.\n\n' +
        'The gate needs no current to *stay* on, but it is a capacitor, so each switching event needs a brief pulse of current to charge or discharge it. Fast switching circuits use a gate driver that can supply those pulses.' },
      { type: 'example', title: 'Heat in a MOSFET switch',
        problem: 'A MOSFET with $R_{DS(on)}$ = 0.04 Ω switches a 5 A load. How much voltage is lost across it, and how much power does it dissipate when on?',
        steps: [
          '$V_{DS} = I_D R_{DS(on)} = 5 \\times 0.04$ = **0.2 V**.',
          '$P = I_D^2 R_{DS(on)} = 25 \\times 0.04$ = **1.0 W**.',
          'A BJT switch carrying 5 A with $V_{CE(sat)}$ = 0.3 V would dissipate 1.5 W — and would need hundreds of milliamps of base current, whereas the MOSFET gate draws none.',
        ],
        answer: '0.2 V across it and 1.0 W of heat.',
        figure: { svg: switchSvg(true), caption: 'The switch as given: off it is an open switch, on it is a 0.04 Ω resistor in series with the 5 A load.' },
        solved: { svg: switchSvg(),
          caption: 'The usual way to switch a load: the load goes between the supply and the drain, and the source is grounded. Off, the MOSFET is an open switch and the whole supply voltage appears across it. On, it is the 0.04 Ω resistor of the example. The resistor from gate to ground keeps the gate at 0 V if the drive signal is ever disconnected.' } },
      { type: 'check', question: { type: 'mcq',
        q: 'A power MOSFET with $V_T$ = 3 V is switched on with $V_{GS}$ = 10 V, and its drain–source voltage measures 0.15 V. Which region is it in?',
        choices: ['Ohmic: it is behaving as a small resistance $R_{DS(on)}$', 'Saturation: the channel is pinched off', 'Cutoff: there is no channel', 'Breakdown'], answer: 0,
        explain: 'The overdrive is $V_{GS} - V_T$ = 7 V and $V_{DS}$ = 0.15 V is far below it, so the channel is complete from source to drain: the **ohmic** region. A MOSFET switch that is fully on is never in “saturation” — that word means something else for a MOSFET than for a BJT.' } },
      { type: 'text', md:
        'One watt in a small package is already a lot of heat; [thermal design](#lesson-thermal-design) shows how to check whether a heatsink is needed, and [driving motors](#lesson-motor-drivers) uses MOSFET switches in H-bridges.' },
      { type: 'text', md:
        'Digital chips are built almost entirely from MOSFET switches. An n-channel transistor closes when its gate is **high**; a **p-channel** transistor (the same structure with every doping reversed, conducting by holes, with negative $V_{GS}$ and $V_T$) closes when its gate is **low**. Pairing them so that one is always off gives **CMOS** logic, which draws almost no current except while switching (see [transistor switches and CMOS gates](#lesson-cmos-logic)).' },
      { type: 'figure', svg: symbolsSvg(), caption: 'Common MOSFET symbols. A broken channel line means enhancement (no channel until the gate creates one); a solid line means depletion (a channel is built in). The body arrow points into the channel for n-channel and out for p-channel.' },

      { type: 'text', md:
        '## Depletion-mode MOSFETs and JFETs\n\n' +
        'A **depletion-mode** MOSFET is made with a thin N-type channel already in place between source and drain, so it conducts at $V_{GS}$ = 0. A negative gate voltage pushes electrons out of the channel (depletes it) and reduces the current until it is cut off; a positive gate voltage adds electrons and increases it. They are much less common than enhancement types.\n\n' +
        'The older **junction FET** (JFET) works like a depletion device too, but its gate is a **reverse-biased PN junction** along the side of the channel instead of an oxide layer. Making the gate more negative widens the depletion region into the channel until, at the gate–source cutoff voltage $V_{GS(off)}$, the channel closes completely. The current at $V_{GS}$ = 0 is called $I_{DSS}$, and in between $I_D \\approx I_{DSS}(1 - V_{GS}/V_{GS(off)})^2$. A JFET gate draws only junction leakage (nanoamps) — very small, but not as small as a MOSFET’s — and it must never be forward-biased. The JFET has [a lesson of its own](#lesson-jfet), and both kinds are used as amplifiers in [FET amplifiers](#lesson-fet-amplifiers).' },
      { type: 'figure', svg: transferSvg(), caption: 'Drain current against gate voltage for the three kinds of n-channel FET (typical shapes; each is a square law). The enhancement MOSFET needs a positive gate voltage before anything flows. The other two conduct at $V_{GS}$ = 0 and are turned off by a negative gate voltage; only the depletion MOSFET may also be driven positive.' },

      { type: 'text', md:
        '## Handling MOSFETs: static electricity\n\n' +
        'The gate oxide is so thin that a few tens of volts can puncture it — and walking across a carpet can charge your body to thousands of volts. A spark you never feel can destroy a MOSFET or, worse, damage it so that it fails weeks later. This is [[electrostatic discharge]] (ESD). Sensible precautions:\n\n' +
        '* Keep MOSFETs in their **antistatic packaging** (conductive foam or bags) until you fit them; some come with their leads shorted together by a ring or clip.\n' +
        '* **Ground yourself** with a wrist strap connected to the bench’s ground point, and work on a grounded mat; use a grounded soldering iron.\n' +
        '* Touch a grounded surface before picking a device up, and hold it by the body rather than the leads.\n' +
        '* Never insert or remove a MOSFET while the circuit is powered.\n' +
        '* In a circuit, never leave a gate **floating**: a resistor from gate to source keeps it defined. Many MOSFETs also have built-in Zener protection diodes on the gate, which help but do not make them immune.' },
      { type: 'callout', kind: 'safety', title: 'ESD habits protect every part', md:
        'CMOS logic chips, microcontrollers and many op-amps have MOSFET inputs too. Treat all of them as static-sensitive.' },

      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'mosfet-switch', height: 400 }, title: 'A MOSFET switching a lamp',
        caption: 'Click the switch to raise the gate above the threshold voltage and the lamp lights. Notice that no current flows in the gate wire: only the gate voltage matters.' },
      { type: 'keypoints', items: [
        'A MOSFET is voltage-controlled: the gate is insulated by oxide, so the steady gate current is essentially zero.',
        'n-channel enhancement: P body with N⁺ source and drain; no channel and no current until $V_{GS} > V_T$.',
        'Above the threshold, the gate field creates an **inversion layer** — an N-type channel under the oxide.',
        'Ohmic region ($V_{DS} < V_{GS} - V_T$): a gate-controlled resistor; used for switching.',
        'Saturation ($V_{DS} \\ge V_{GS} - V_T$): the channel is pinched off at the drain end and $I_D = k(V_{GS} - V_T)^2$; used for amplifiers.',
        'Depletion MOSFETs and JFETs are normally on; a negative gate voltage turns them off.',
        'MOSFET gates are destroyed by static: use antistatic packaging, wrist straps, and never leave gates floating.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'Why is the gate current of a MOSFET practically zero?',
        choices: ['The gate is insulated from the channel by a layer of silicon dioxide', 'The gate junction is always reverse-biased', 'The gate is very small', 'The body is connected to the source'],
        answer: 0,
        explain: 'The oxide is an insulator, so no steady current can flow into the gate. (A reverse-biased junction — as in a JFET — still leaks a little.)' },
      { type: 'order', q: 'An n-channel enhancement MOSFET has its gate voltage raised from 0 V. Put the events in order.',
        items: ['Holes are pushed away from the surface, leaving a depletion layer', 'Electrons are attracted to the surface under the oxide', 'At $V_T$ the surface inverts to N-type and a channel forms', 'Further increases in $V_{GS}$ make the channel conduct better'],
        explain: 'Depletion first, then electrons gather; at the threshold the inversion layer links source and drain; beyond it, more overdrive means more electrons and less resistance.' },
      { type: 'numeric', q: 'A MOSFET has $k$ = 0.25 mA/V² and $V_T$ = 1 V. In saturation with $V_{GS}$ = 5 V, what is $I_D$?',
        answer: 0.004, unit: 'A', tolerance: 0.02,
        calc: '0.25e-3*(5-1)^2',
        explain: '$I_D = k(V_{GS}-V_T)^2 = 0.25\\text{ mA/V}^2 \\times (4\\text{ V})^2$ = **4 mA**.' },
      { type: 'numeric', q: 'An n-channel MOSFET has $V_T$ = 2.5 V and runs at $V_{GS}$ = 6 V. Above what drain–source voltage is it in saturation?',
        answer: 3.5, unit: 'V', tolerance: 0.01,
        calc: '6-2.5',
        explain: 'Pinch-off happens at $V_{DS} = V_{GS} - V_T$ = 6 − 2.5 = **3.5 V**.' },
      { type: 'tf', q: 'For a MOSFET, the “saturation” region is where it acts as a closed switch with almost no voltage across it.',
        answer: false,
        explain: 'That describes the **ohmic** region. MOSFET saturation is the flat part of the curves, where $I_D$ is set by $V_{GS}$ — the equivalent of a BJT’s active region.' },
      { type: 'multi', q: 'Which of these help protect MOSFETs from electrostatic damage? (Select all that apply.)',
        choices: ['Wearing a grounded wrist strap', 'Storing parts in conductive foam', 'Fitting a resistor from gate to source', 'Plugging the device in while the circuit is powered', 'Carrying parts loose in a plastic bag'],
        answer: [0, 1, 2],
        explain: 'Grounding yourself, conductive packaging and a gate resistor all keep static voltages off the thin oxide. Hot-plugging and ordinary plastic bags (which charge up) do the opposite.' },
      { type: 'match', q: 'Match each device with how it behaves at $V_{GS}$ = 0.',
        pairs: [['n-channel enhancement MOSFET', 'Off — no channel'], ['n-channel depletion MOSFET', 'On — built-in channel'], ['n-channel JFET', 'On — current is $I_{DSS}$']],
        explain: 'Enhancement devices need a gate voltage to create a channel. Depletion MOSFETs and JFETs have a channel already and are turned **off** by a negative gate voltage.' },
      { type: 'mcq', q: 'A power MOSFET with $R_{DS(on)}$ = 0.1 Ω carries 3 A while fully on. How much power does it dissipate?',
        choices: ['0.3 W', '0.9 W', '3 W', '30 W'], answer: 1, fixedOrder: true,
        calc: '3^2*0.1',
        explain: '$P = I^2 R_{DS(on)} = 9 \\times 0.1$ = **0.9 W**.' },
      { type: 'gen', exercise: 'mosfet-region' },
      { type: 'gen', exercise: 'mosfet-square-law' },
    ],
  });
})();
