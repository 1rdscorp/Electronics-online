/* Lesson: IGBTs, UJTs and power switching (Analog → Semiconductor devices, Stage 8). */
(function () {
  'use strict';
  const F = EL.powerKit.fig;
  const two = (b, x, y, name, val, q) => {
    b.text(x, y, name, Object.assign({ sz: 12.5 }, q || {}));
    if (val) b.text(x, y + 15, val, Object.assign({ sz: 11.5, b: 0 }, q || {}, { c: (q && q.vc) || b.C.muted }));
  };
  const leader = (b, x1, y1, x2, y2) => b.line(x1, y1, x2, y2, { c: b.C.muted, w: 1.1 });

  // The IGBT three ways: its layers, its simplified equivalent circuit and its symbol.
  function igbtSvg() {
    const b = F(760, 340, 'The IGBT drawn three ways. Its structure: an emitter contact and an insulated gate on top of a p-type body with a small n-plus emitter region, a thick lightly doped n-minus drift region underneath, and at the bottom an extra p-plus collector layer; electrons flow from the emitter through the channel under the gate into the drift region, and the collector layer injects holes up into it. Its simplified equivalent circuit: an N-channel MOSFET whose drain supplies the base current of a PNP transistor connected between collector and emitter. Its symbol, with collector, gate and emitter');
    const C = b.C;
    b.panel(8, 8, 330, 324, 'Structure (one cell, in section)');
    const xL = 34, xR = 244, yS = 106;
    b.rect(xL, yS, xR - xL, 150, { fill: C.ntype, c: C.wire, w: 1.2 });
    b.rect(xL, 256, xR - xL, 26, { fill: C.ptype, c: C.wire, w: 1.2 });
    b.rect(xL, 282, xR - xL, 10, { fill: C.metal, c: C.wire, w: 1.2 });
    b.path('M124,' + yS + ' L' + xR + ',' + yS + ' L' + xR + ',166 L146,166 Q124,166 124,144 Z', { fill: C.ptype, c: C.wire, w: 1.2 });
    b.rect(146, yS, 56, 20, { fill: C.ntype, c: C.wire, w: 1.2 });
    b.rect(xL, yS - 8, 128, 8, { fill: C.oxide, c: C.wire, w: 1 });
    b.rect(xL, yS - 22, 128, 14, { fill: C.metal, c: C.wire, w: 1.2 });
    b.rect(176, yS - 14, xR - 176, 14, { fill: C.metal, c: C.wire, w: 1.2 });
    b.text(174, yS + 15, 'n+', { sz: 12 });
    b.text(214, yS + 46, 'p body', { sz: 12 });
    b.text(139, 272, 'p+ collector layer: the extra one', { sz: 12, c: C.hole });
    b.text(134, 222, 'n− drift region (thick)', { sz: 12.5 });
    b.text(134, 238, 'it blocks the voltage', { sz: 11.5, c: C.muted, b: 0 });
    // electrons: emitter → channel under the gate → down the drift region
    b.route([[150, yS + 6], [96, yS + 6], [58, yS + 26], [58, 246]], { c: C.electron, at: [0.3, 0.72, 1], dash: false, w: 2 });
    b.text(66, 186, 'electrons', { sz: 12, c: C.electron, a: 'l' });
    [212, 232].forEach((x) => b.arrow(x, 252, x, 178, { c: C.hole, w: 2, head: 8 }));
    b.text(204, 200, 'holes', { sz: 12, c: C.hole, a: 'r' });
    b.line(98, yS - 22, 98, yS - 40);
    b.text(98, yS - 46, 'G (gate)', { sz: 12.5 });
    b.line(212, yS - 14, 212, yS - 40);
    b.text(212, yS - 46, 'E (emitter)', { sz: 12.5 });
    b.line(139, 292, 139, 306);
    b.text(139, 322, 'C (collector)', { sz: 12.5 });
    leader(b, 252, yS - 4, 262, yS - 4);
    b.text(266, yS, 'oxide', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    leader(b, 252, yS + 4, 262, yS + 18);
    b.text(266, yS + 24, 'channel', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    b.text(266, yS + 38, 'under the', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    b.text(266, yS + 52, 'gate', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    b.line(124, yS + 2, 146, yS + 2, { c: C.electron, w: 3 });
    leader(b, 135, yS + 2, 252, yS + 4);
    // equivalent circuit
    b.panel(346, 8, 230, 324, 'Simplified equivalent');
    const p = b.pnp(502, 128);
    b.line(p.e[0], p.e[1], p.e[0], 64);
    b.term(p.e[0], 60);
    b.text(p.e[0] + 14, 64, 'C', { sz: 13.5, a: 'l' });
    const m = b.mos(416, 214, { lead: 16 });
    b.wire([m.d, [m.d[0], 128], p.b]);
    b.wire([p.c, [p.c[0], 276]]);
    b.wire([m.s, [m.s[0], 276], [p.c[0], 276]]);
    b.dot(p.c[0], 276);
    b.line(p.c[0], 276, p.c[0], 292);
    b.term(p.c[0], 296);
    b.text(p.c[0] + 14, 300, 'E', { sz: 13.5, a: 'l' });
    b.term(m.g[0] - 4, m.g[1]);
    b.text(m.g[0] - 4, m.g[1] - 12, 'G', { sz: 13.5 });
    b.text(532, 132, 'PNP', { sz: 12, c: C.muted, a: 'l', b: 0 });
    b.text(404, 262, 'MOSFET', { sz: 12, c: C.muted, b: 0 });
    b.cur(m.d[0] + 10, 176, m.d[0] + 10, 150);
    b.text(m.d[0] + 18, 168, 'base', { sz: 11.5, c: C.analog, a: 'l' });
    b.text(m.d[0] + 18, 182, 'current', { sz: 11.5, c: C.analog, a: 'l' });
    // symbol
    b.panel(584, 8, 168, 324, 'Symbol');
    const q = b.igbt(660, 178, { s: 1.25, lead: 22 });
    b.line(q.c[0], q.c[1], q.c[0], 100);
    b.term(q.c[0], 96);
    two(b, q.c[0], 68, 'C', 'collector');
    b.line(q.e[0], q.e[1], q.e[0], 256);
    b.term(q.e[0], 260);
    two(b, q.e[0], 282, 'E', 'emitter');
    b.term(q.g[0] - 4, q.g[1]);
    two(b, q.g[0] - 4, q.g[1] + 22, 'G', 'gate');
    return b.svg();
  }

  // Output characteristics of an IGBT for four gate voltages, with a MOSFET's on-state line for contrast.
  function outSvg() {
    const b = F(700, 330, 'Collector current against collector-emitter voltage of an IGBT for gate voltages of 9, 11, 13 and 15 volts. No current flows until the voltage passes a knee of about 0.7 volts; the curves then rise steeply together along one on-state line and each levels off at a current set by its gate voltage: about 8, 22 and 44 amps for 9, 11 and 13 volts. A dashed straight line through the origin shows a 120 milliohm MOSFET, which carries current from zero volts but needs far more voltage at high current');
    const C = b.C;
    const V0 = 0.7, r = 0.028, VTH = 6, K = 0.9;
    const ic = (v, vge) => {
      const sat = K * (vge - VTH) ** 2;
      const on = v <= V0 ? 0 : (v - V0) / r;
      return sat * Math.tanh(on / sat); // follows the on-state line, then levels off at the gate's limit
    };
    const P = b.plot({ x: 64, y: 40, w: 420, h: 230, x0: 0, x1: 5, y0: 0, y1: 60 });
    P.frame({ xt: [0, 1, 2, 3, 4, 5], yt: [0, 10, 20, 30, 40, 50, 60], yl: 'collector current I_{C} (A)', xl: 'collector–emitter voltage V_{CE} (V)' });
    P.curve((v) => v / 0.12, 0, 5, { c: C.muted, w: 2, dash: '6 4' });
    [9, 11, 13, 15].forEach((vg) => {
      P.curve((v) => ic(v, vg), 0, 5, { c: C.analog, w: 2.6, n: 400 });
      const iEnd = Math.min(ic(5, vg), 58);
      if (vg < 15) P.text(5, iEnd, 'V_{GE} = ' + vg + ' V', { a: 'r', sz: 12, c: C.analog, dy: -7 });
    });
    P.text(3.2, 56.5, 'V_{GE} = 15 V', { a: 'l', sz: 12, c: C.analog });
    P.vline(V0, { to: 18 });
    P.text(V0, 18, 'knee 0.7 V', { sz: 12, c: C.ink, dy: -7, dx: -8 });
    P.text(2.1, 12.4, 'MOSFET, 120 mΩ', { a: 'l', sz: 12, c: C.muted });
    const x = 506;
    b.lines(x, 60, ['Fully driven (15 V) the', 'IGBT sits on the steep', 'left edge: a knee, then', 'about 28 mΩ of slope.'], { a: 'l', sz: 12, c: C.ink, b: 0, lh: 16 });
    b.lines(x, 146, ['With less gate voltage', 'the current levels off:', 'the gate, not the load,', 'then sets the current.'], { a: 'l', sz: 12, c: C.ink, b: 0, lh: 16 });
    b.lines(x, 232, ['Dashed: a MOSFET has', 'no knee, so it wins at', 'small currents only.'], { a: 'l', sz: 11.5, c: C.muted, b: 0, lh: 15 });
    return b.svg();
  }

  // On-state voltage against current: MOSFET line through the origin, IGBT knee plus a shallow slope.
  function viSvg() {
    const b = F(620, 310, 'On-state voltage against current for two 650 volt devices when hot: the MOSFET is a straight line through the origin reaching 4.8 volts at 40 amps; the IGBT starts at a knee of 0.7 volts and rises slowly to 1.8 volts at 40 amps; they are equal at 7.6 amps, and at 30 amps the IGBT drops 1.5 volts against 3.6 volts for the MOSFET');
    const C = b.C;
    const P = b.plot({ x: 64, y: 40, w: 520, h: 210, x0: 0, x1: 40, y0: 0, y1: 5 });
    P.frame({ xt: [0, 10, 20, 30, 40], yt: [0, 1, 2, 3, 4, 5], yl: 'on-state voltage (V)', xl: 'current (A)' });
    P.path([[0, 0], [40, 4.8]], { c: C.accent, w: 2.8 });
    P.path([[0, 0], [0, 0.7], [40, 0.7 + 0.028 * 40]], { c: C.analog, w: 2.8 });
    const ix = 0.7 / (0.12 - 0.028);
    P.mark(ix, 0.12 * ix, { c: C.ink, r: 4.5 });
    P.text(ix, 0.12 * ix, 'equal at ' + ix.toFixed(1) + ' A', { a: 'l', sz: 12, dx: 8, dy: 17 });
    P.text(22, 0.12 * 22, 'MOSFET: V = I R_{DS(on)}, 120 mΩ', { a: 'r', sz: 12.5, c: C.accent, dx: -10, dy: -6 });
    P.text(39.5, 1.8, 'IGBT: V = 0.7 V + I × 28 mΩ', { a: 'r', sz: 12.5, c: C.analog, dy: 31 });
    P.vline(30, { from: 1.54, to: 3.6 });
    P.mark(30, 3.6, { c: C.accent, r: 4 });
    P.mark(30, 1.54, { c: C.analog, r: 4 });
    P.text(30, 3.6, '3.6 V', { a: 'l', sz: 12, c: C.accent, dx: 8, dy: 12 });
    P.text(30, 1.54, '1.5 V at 30 A', { a: 'l', sz: 12, c: C.analog, dx: 8, dy: -8 });
    return b.svg();
  }

  // Turn-off of an IGBT: voltage and current overlap, and the tail adds to the lost energy.
  function tailSvg() {
    const b = F(720, 370, 'An IGBT switching off 30 amps against 400 volts. In the upper plot the voltage across it rises to 400 volts in 60 nanoseconds while the full 30 amps still flows, the current then drops quickly to about 4 amps and dies away slowly in a tail lasting about half a microsecond. In the lower plot the power, voltage times current, peaks at 12 kilowatts; the area under it is the turn-off energy, about 0.8 millijoules, of which the tail contributes about a quarter');
    const C = b.C;
    const V = 400, I = 30, T0 = 0.1, TRV = 0.06, TF = 0.03, IT = 4, TAUT = 0.14; // times in µs
    const v = (t) => (t < T0 ? 1.5 : t < T0 + TRV ? 1.5 + ((V - 1.5) * (t - T0)) / TRV : V);
    const i = (t) => (t < T0 + TRV ? I : t < T0 + TRV + TF ? I - ((I - IT) * (t - T0 - TRV)) / TF : IT * Math.exp(-(t - T0 - TRV - TF) / TAUT));
    const N = 1000, T = 1;
    let e = 0, eTail = 0;
    const pw = [];
    for (let k = 0; k <= N; k++) {
      const t = (T * k) / N, p = v(t) * i(t);
      pw.push([t, p / 1000]);
      e += p * (T / N) * 1e-6;
      if (t > T0 + TRV + TF) eTail += p * (T / N) * 1e-6;
    }
    let P = b.plot({ x: 70, y: 44, w: 430, h: 130, x0: 0, x1: 1, y0: 0, y1: 440 });
    P.frame({ xt: [0, 0.2, 0.4, 0.6, 0.8, 1], yt: [0, 200, 400], yl: 'voltage (V), with the current drawn to the same height', ylx: -34, fx: () => '' });
    const sc = V / I;
    P.path(Array.from({ length: N + 1 }, (_, k) => [(T * k) / N, v((T * k) / N)]), { c: C.accent, w: 2.6 });
    P.path(Array.from({ length: N + 1 }, (_, k) => [(T * k) / N, i((T * k) / N) * sc]), { c: C.analog, w: 2.6 });
    P.text(1, 400, 'v_{CE}: up to the 400 V supply', { a: 'r', sz: 12, c: C.accent, dy: -7 });
    P.text(0.01, 400, '30 A', { a: 'l', sz: 12, c: C.analog, dy: 17 });
    P.text(0.36, 110, 'i_{C}: the tail, stored holes still recombining', { a: 'l', sz: 12, c: C.analog });
    P = b.plot({ x: 70, y: 216, w: 430, h: 100, x0: 0, x1: 1, y0: 0, y1: 14 });
    P.frame({ xt: [0, 0.2, 0.4, 0.6, 0.8, 1], yt: [0, 6, 12], yl: 'power lost in the IGBT (kW)', ylx: -34, xl: 'time (µs)' });
    P.area([[0, 0]].concat(pw, [[1, 0]]), { c: C.bad, op: 0.2 });
    P.path(pw, { c: C.bad, w: 2.4 });
    P.text(0.24, 8, 'area = E_{off} ≈ ' + (e * 1000).toFixed(1) + ' mJ', { a: 'l', sz: 13, c: C.bad });
    P.text(0.24, 8, 'the tail alone: ' + (eTail * 1000).toFixed(1) + ' mJ', { a: 'l', sz: 12, c: C.muted, dy: 17, b: 0 });
    const x = 522;
    b.lines(x, 60, ['While the voltage rises', 'the full current still', 'flows: both are large', 'at once, for an instant.'], { a: 'l', sz: 12, c: C.ink, b: 0, lh: 16 });
    b.lines(x, 146, ['The channel then shuts,', 'but the tail carries on', 'with all 400 V across', 'the device.'], { a: 'l', sz: 12, c: C.ink, b: 0, lh: 16 });
    b.lines(x, 240, ['A MOSFET has no stored', 'holes and no tail: it', 'loses less at each edge.'], { a: 'l', sz: 11.5, c: C.muted, b: 0, lh: 15 });
    return b.svg();
  }

  // Worked example: one switch of a 400 V motor drive.
  function driveSvg() {
    const b = F(640, 230, 'The worked example as given: one switch of a 400 volt motor drive, either an IGBT or a MOSFET, carries 30 amps for half of each 50 microsecond period, switching at 20 kilohertz');
    const C = b.C, cx = 110;
    b.line(cx - 14, 30, cx + 14, 30, { w: 2.4 });
    b.text(cx - 20, 34, '+400 V', { sz: 12.5, c: C.pos, a: 'r' });
    b.line(cx, 30, cx, 48);
    b.block(cx - 56, 48, 112, 34, ['motor winding'], { sz: 12 });
    b.line(cx, 82, cx, 108);
    b.block(cx - 50, 108, 100, 56, ['IGBT or', 'MOSFET?'], { sz: 12.5, same: 1, c: C.accent, tc: C.accent });
    b.line(cx, 164, cx, 186);
    b.gnd(cx, 186);
    b.cur(cx + 16, 86, cx + 16, 104);
    b.text(cx + 26, 100, '30 A when on', { sz: 12, c: C.analog, a: 'l' });
    const P = b.plot({ x: 300, y: 56, w: 310, h: 96, x0: 0, x1: 150, y0: 0, y1: 36 });
    P.frame({ xt: [0, 50, 100, 150], yt: [0, 30], yl: 'current in the switch (A)', xl: 'time (µs): 20 kHz, on for half of each period' });
    const pts = [[0, 0]];
    for (let k = 0; k < 3; k++) pts.push([k * 50, 30], [k * 50 + 25, 30], [k * 50 + 25, 0], [k * 50 + 50, 0]);
    P.path(pts, { c: C.analog, w: 2.4 });
    P.text(12.5, 30, 'on', { sz: 12, c: C.ink, dy: 22 });
    P.text(37.5, 0, 'off', { sz: 12, c: C.muted, dy: -8, b: 0 });
    return b.svg();
  }
  function driveSolvedSvg() {
    const b = F(680, 200, 'Losses of the two devices in the example as stacked bars. The IGBT loses 23.1 watts in conduction and 24 watts in switching, 47.1 watts in all. The MOSFET loses 54 watts in conduction and 5 watts in switching, 59 watts in all');
    const C = b.C, x0 = 110, sc = 8;
    const row = (y, name, cond, sw, tot) => {
      b.text(x0 - 12, y + 24, name, { a: 'r', sz: 13 });
      b.rect(x0, y, cond * sc, 38, { fill: C.analog, c: C.bg, w: 2, fop: 0.8 });
      b.rect(x0 + cond * sc, y, sw * sc, 38, { fill: C.accent, c: C.bg, w: 2, fop: 0.8 });
      b.text(x0 + (cond * sc) / 2, y + 24, 'conduction ' + cond + ' W', { sz: 12.5, c: C.ink });
      if (sw * sc > 110) b.text(x0 + (cond + sw / 2) * sc, y + 24, 'switching ' + sw + ' W', { sz: 12.5, c: C.ink });
      else b.text(x0 + (cond + sw / 2) * sc, y - 7, 'switching ' + sw + ' W', { sz: 12, c: C.accent });
      b.text(x0 + (cond + sw) * sc + 10, y + 24, tot, { a: 'l', sz: 13.5 });
    };
    row(36, 'IGBT', 23.1, 24, '47.1 W');
    row(110, 'MOSFET', 54, 5, '59 W');
    b.text(x0, 180, 'conduction: while it is on (half the time); switching: 20,000 on–off cycles a second', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    return b.svg();
  }

  // Where each power switch is used, by voltage rating and switching frequency.
  function mapSvg() {
    const b = F(720, 360, 'A map of voltage rating against switching frequency, both on logarithmic axes. Silicon MOSFETs cover ratings up to about 200 volts at any frequency up to a megahertz, and superjunction MOSFETs reach 600 to 900 volts at moderate current. IGBTs cover 600 volts to several kilovolts at frequencies below about 50 kilohertz. Older bipolar power transistors covered up to about 1 kilovolt at a few kilohertz. Silicon-carbide MOSFETs cover about 650 to 1700 volts at tens to hundreds of kilohertz. The 650 volt, 20 kilohertz drive of the worked example lies where the IGBT and the superjunction MOSFET overlap');
    const C = b.C;
    const P = b.plot({ x: 74, y: 40, w: 480, h: 250, x0: 100, x1: 1e6, y0: 10, y1: 1e4, logx: true, logy: true });
    const fn = { 100: '100 Hz', 1000: '1 kHz', 10000: '10 kHz', 100000: '100 kHz', 1000000: '1 MHz' };
    const vn = { 10: '10 V', 100: '100 V', 1000: '1 kV', 10000: '10 kV' };
    P.frame({ xt: [100, 1e3, 1e4, 1e5, 1e6], yt: [10, 100, 1e3, 1e4], fx: (v) => fn[v], fy: (v) => vn[v], yl: 'voltage rating', ylx: -40, xl: 'switching frequency' });
    const zone = (f0, f1, v0, v1, c, op, dash) => b.rect(P.X(f0), P.Y(v1), P.X(f1) - P.X(f0), P.Y(v0) - P.Y(v1), { fill: op ? c : 'none', c, w: dash ? 1.8 : 1.4, fop: op, r: 6, dash });
    zone(100, 1e6, 10, 200, C.accent, 0.14);
    zone(100, 3e5, 200, 900, C.accent, 0.06, '5 4');
    zone(100, 5e4, 600, 6500, C.analog, 0.16);
    zone(2e4, 5e5, 650, 1700, C.good, 0, '2 4');
    zone(100, 5e3, 60, 1000, C.muted, 0, '7 4');
    P.text(3e4, 45, 'MOSFET', { sz: 14, c: C.accent });
    P.text(3e4, 45, 'a plain resistance when on; fast', { sz: 11.5, c: C.muted, dy: 16, b: 0 });
    P.text(4e4, 330, 'superjunction MOSFET', { sz: 12, c: C.accent });
    P.text(1500, 3200, 'IGBT', { sz: 14, c: C.analog });
    P.text(1500, 3200, 'low on-voltage at high voltage; tail', { sz: 11.5, c: C.muted, dy: 16, b: 0 });
    P.text(1.6e5, 1300, 'SiC MOSFET', { sz: 12, c: C.good, dy: 4 });
    P.text(130, 140, 'bipolar power', { sz: 12, c: C.muted, a: 'l' });
    P.text(130, 140, 'transistor (older)', { sz: 12, c: C.muted, a: 'l', dy: 15 });
    P.mark(2e4, 650, { c: C.ink, r: 4.5 });
    const x = 578;
    b.mark(x + 5, 156, { c: C.ink, r: 4.5 });
    b.lines(x + 16, 160, ['the example:'], { a: 'l', sz: 12, c: C.ink });
    b.lines(x, 178, ['650 V parts at 20 kHz,', 'where two regions', 'overlap: compare the', 'losses of both'], { a: 'l', sz: 12, c: C.ink, b: 0, lh: 16 });
    b.lines(x, 60, ['Rough regions for', 'silicon parts; the', 'edges move every', 'year.'], { a: 'l', sz: 11.5, c: C.muted, b: 0, lh: 15 });
    return b.svg();
  }

  // UJT: the bar, the equivalent circuit and the symbol.
  function ujtSvg() {
    const b = F(760, 310, 'The unijunction transistor drawn three ways. Its structure: a bar of n-type silicon with base contacts B2 at the top and B1 at the bottom and a small p-type emitter region on its side, nearer B2, which divides the bar into resistances RB2 above and RB1 below. Its equivalent circuit: RB2 and RB1 in series between B2 and B1, with a diode from the emitter to their junction; RB1 falls when emitter current flows. Its symbol: a bar with two base leads and a slanted emitter arrow');
    const C = b.C;
    b.panel(8, 8, 244, 294, 'The silicon bar');
    b.rect(104, 86, 46, 164, { fill: C.ntype, c: C.wire, w: 1.4 });
    b.text(127, 204, 'n', { sz: 15 });
    b.rect(150, 122, 20, 26, { fill: C.ptype, c: C.wire, w: 1.4 });
    b.text(160, 140, 'p', { sz: 13 });
    b.rect(112, 78, 30, 8, { fill: C.metal, c: C.wire, w: 1.2 });
    b.rect(112, 250, 30, 8, { fill: C.metal, c: C.wire, w: 1.2 });
    b.line(127, 78, 127, 66);
    b.text(127, 60, 'B2', { sz: 13.5 });
    b.line(127, 258, 127, 270);
    b.text(127, 288, 'B1', { sz: 13.5 });
    b.line(170, 135, 198, 135);
    b.text(204, 140, 'E', { sz: 13.5, a: 'l' });
    b.arrow(90, 90, 90, 131, { c: C.accent, both: true, w: 1.5, head: 6 });
    b.arrow(90, 139, 90, 246, { c: C.accent, both: true, w: 1.5, head: 6 });
    b.text(82, 114, 'R_{B2}', { sz: 13, a: 'r', c: C.accent });
    b.text(82, 198, 'R_{B1}', { sz: 13, a: 'r', c: C.accent });
    b.text(200, 204, 'one junction,', { sz: 11.5, c: C.muted, b: 0 });
    b.text(200, 219, 'hence the name', { sz: 11.5, c: C.muted, b: 0 });
    b.panel(260, 8, 262, 294, 'Equivalent circuit');
    const x = 420;
    b.term(x, 52);
    b.text(x + 14, 56, 'B2', { sz: 13.5, a: 'l' });
    b.res(x, 56.5, x, 136, { c: C.accent });
    b.text(x + 18, 100, 'R_{B2}', { sz: 13, a: 'l', c: C.accent });
    b.dot(x, 136);
    b.res(x, 136, x, 250, { c: C.accent });
    b.arrow(x - 24, 216, x + 22, 170, { w: 1.7, head: 7 });
    b.text(x + 28, 196, 'R_{B1}', { sz: 13, a: 'l', c: C.accent });
    b.text(x + 28, 212, 'falls when', { sz: 11.5, a: 'l', c: C.muted, b: 0 });
    b.text(x + 28, 226, 'I_{E} flows', { sz: 11.5, a: 'l', c: C.muted, b: 0 });
    b.term(x, 254.5);
    b.text(x + 14, 272, 'B1', { sz: 13.5, a: 'l' });
    b.term(290, 136);
    b.text(290, 122, 'E', { sz: 13.5 });
    b.dio(294.5, 136, x, 136);
    b.text(350, 164, 'the emitter', { sz: 11.5, c: C.muted, b: 0 });
    b.text(350, 178, 'junction', { sz: 11.5, c: C.muted, b: 0 });
    b.text(x + 12, 141, 'tap: ηV_{BB}', { sz: 12, a: 'l', c: C.ink });
    b.panel(530, 8, 222, 294, 'Symbol');
    const u = b.ujt(636, 156, { s: 1.3, lead: 22 });
    b.line(u.b2[0], u.b2[1], u.b2[0], 84);
    b.term(u.b2[0], 80);
    two(b, u.b2[0], 50, 'B2', 'base 2');
    b.line(u.b1[0], u.b1[1], u.b1[0], 228);
    b.term(u.b1[0], 232);
    two(b, u.b1[0], 256, 'B1', 'base 1');
    b.term(u.e[0] - 4, u.e[1]);
    two(b, u.e[0] - 4, u.e[1] - 28, 'E', 'emitter');
    return b.svg();
  }

  /* The UJT emitter characteristic from one set of formulas, on a compressed current axis (the peak current
   * is microamps, the valley current milliamps). d: {VP, VV, IP, IV}. Returns the plot and the curve. */
  const RSAT = 57;
  function ujtCurve(b, g, d, o) {
    const C = b.C;
    const I0 = 1e-6, IMAX = 20e-3;
    const as = (v) => Math.log(v + Math.sqrt(v * v + 1));
    const W = (i) => as(i / I0) / as(IMAX / I0); // 0…1 across the plot
    const vE = (i) => {
      if (i <= d.IP) return d.VP * (1 - Math.pow(1 - i / d.IP, 3));
      if (i <= d.IV) return d.VV + (d.VP - d.VV) * Math.pow(1 - (W(i) - W(d.IP)) / (W(d.IV) - W(d.IP)), 2); // steep at first, flat into the valley
      const k = 1e-3;
      return d.VV + RSAT * (Math.sqrt((i - d.IV) ** 2 + k * k) - k);
    };
    const P = b.plot({ x: g.x, y: g.y, w: g.w, h: g.h, x0: 0, x1: 1, y0: 0, y1: g.vmax });
    const iAt = (u) => I0 * Math.sinh(u * as(IMAX / I0));
    const pts = [];
    for (let k = 0; k <= 600; k++) { const i = iAt(k / 600); pts.push([k / 600, vE(i)]); }
    if (o.shade) b.rect(P.X(W(d.IP)), g.y, P.X(W(d.IV)) - P.X(W(d.IP)), g.h, { fill: C.accent, c: 'none', w: 0, fop: 0.08 });
    return { P, W, pts, vE, iAt };
  }
  // UJT emitter characteristic: peak point, negative resistance, valley point.
  function charSvg() {
    const b = F(640, 330, 'Emitter characteristic of a UJT, emitter voltage against emitter current with the current axis compressed. Almost no current flows until the emitter voltage reaches the peak voltage VP at the peak current IP; then comes a negative-resistance region in which the voltage falls as the current rises, down to the valley point at current IV and voltage VV, followed by a saturation region in which the voltage rises slowly again');
    const C = b.C;
    const d = { VP: 9.9, VV: 2, IP: 5e-6, IV: 4e-3 };
    const { P, W, pts } = ujtCurve(b, { x: 70, y: 44, w: 520, h: 210, vmax: 12 }, d, { shade: true });
    P.frame({ xt: [], yt: [], yl: 'emitter voltage V_{E}' });
    b.text(P.X(0.5), P.Y(0) + 38, 'emitter current I_{E} (axis compressed: I_{P} is microamps, I_{V} milliamps)', { sz: 12.5 });
    P.path(pts, { c: C.analog, w: 2.8 });
    P.hline(d.VP, { to: W(d.IP) });
    P.hline(d.VV, { to: W(d.IV) });
    P.vline(W(d.IP), { to: d.VP });
    P.vline(W(d.IV), { to: d.VV });
    b.text(62, P.Y(d.VP) + 4, 'V_{P}', { a: 'r', sz: 13 });
    b.text(62, P.Y(d.VV) + 4, 'V_{V}', { a: 'r', sz: 13 });
    b.text(P.X(W(d.IP)), P.Y(0) + 17, 'I_{P}', { sz: 13 });
    b.text(P.X(W(d.IV)), P.Y(0) + 17, 'I_{V}', { sz: 13 });
    P.mark(W(d.IP), d.VP, { c: C.bad });
    P.mark(W(d.IV), d.VV, { c: C.bad });
    P.text(W(d.IP), d.VP, 'peak point: it fires', { a: 'l', sz: 12.5, c: C.bad, dx: 10, dy: -6 });
    P.text(W(d.IV), d.VV, 'valley point', { sz: 12.5, c: C.bad, dy: -10, dx: 8 });
    b.text((P.X(W(d.IP)) + P.X(W(d.IV))) / 2 + 40, P.Y(8.6), 'negative resistance', { sz: 13, c: C.accent });
    b.text((P.X(W(d.IP)) + P.X(W(d.IV))) / 2 + 40, P.Y(8.6) + 16, 'more current, less voltage', { sz: 12, c: C.muted, b: 0 });
    b.text((P.X(0) + P.X(W(d.IP))) / 2 + 22, P.Y(3.4), 'cutoff', { sz: 12.5, c: C.muted });
    b.text((P.X(W(d.IV)) + P.X(1)) / 2, P.Y(6), 'saturation', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  // The relaxation oscillator: values in o for the worked example.
  function oscDraw(b, ox, oy, o) {
    const C = b.C, yR = oy + 30, yG = oy + 226, xT = ox + 70;
    b.line(ox + 40, yR, ox + 220, yR, { w: 2.6 });
    b.text(ox + 40, yR - 9, o.vbb || '+V_{BB}', { sz: 12.5, a: 'l', c: C.pos });
    b.res(xT, yR, xT, oy + 128, { c: C.accent });
    two(b, xT - 16, oy + 76, 'R_{T}', o.rt, { a: 'r', c: C.accent });
    b.dot(xT, oy + 128);
    b.cap(xT, oy + 128, xT, yG, { c: C.accent, lead: C.wire });
    two(b, xT - 18, oy + 176, 'C_{T}', o.ct, { a: 'r', c: C.accent });
    const u = b.ujt(ox + 176, oy + 140, { lead: 16 });
    b.wire([[xT, oy + 128], u.e]);
    b.res(u.b2[0], yR, u.b2[0], u.b2[1], { len: 40 });
    b.text(u.b2[0] + 15, oy + 72, 'R_{2}', { sz: 12.5, a: 'l' });
    b.res(u.b1[0], u.b1[1] + 8, u.b1[0], yG, { len: 36 });
    b.line(u.b1[0], u.b1[1], u.b1[0], u.b1[1] + 8);
    b.text(u.b1[0] + 15, oy + 208, 'R_{1}', { sz: 12.5, a: 'l' });
    b.text(ox + 150, oy + 104, o.ujt || 'UJT', { sz: 12, c: C.muted, b: 0, a: 'r' });
    b.text(xT + 10, oy + 120, 'v_{E}', { sz: 12.5, a: 'l', c: C.analog });
    b.line(ox + 40, yG, ox + (o.wide || 220), yG, { w: 2.6 });
    b.gnd(ox + 130, yG);
    return { u, yR, yG };
  }
  // UJT relaxation oscillator triggering an SCR, with its two waveforms.
  function oscSvg() {
    const b = F(760, 330, 'UJT relaxation oscillator. Resistor RT charges capacitor CT from the supply VBB; the UJT emitter connects to the capacitor, base 2 goes to VBB through R2 and base 1 to ground through R1; the pulses across R1 drive the gate of an SCR that switches a lamp load from a separate AC or rectified supply. Beside it the waveforms: the emitter voltage is a sawtooth that climbs along an exponential from the valley voltage to the peak voltage and then drops suddenly; at each drop a narrow pulse appears across R1');
    const C = b.C;
    b.panel(8, 8, 396, 314, 'The circuit');
    const { u, yG } = oscDraw(b, 2, 44, { wide: 360 });
    const xs = 330;
    const scr = b.scr(xs, 150, xs, yG, { side: 1, glen: 0 });
    b.dot(u.b1[0], u.b1[1] + 4);
    b.wire([[u.b1[0], u.b1[1] + 4], [scr.g[0], u.b1[1] + 4], scr.g]);
    b.text(266, u.b1[1] - 4, 'v_{B1}', { sz: 12.5, c: C.analog });
    b.text(xs + 16, 196, 'SCR', { sz: 12, c: C.muted, a: 'l', b: 0 });
    b.lamp(xs, 122);
    b.line(xs, 135, xs, 150);
    b.line(xs, 109, xs, 78);
    b.term(xs, 74);
    b.text(xs + 20, 126, 'load', { sz: 12, c: C.muted, a: 'l', b: 0 });
    b.text(xs, 48, 'load supply', { sz: 12 });
    b.text(xs, 63, '(AC or rectified)', { sz: 11.5, c: C.muted, b: 0 });
    b.panel(412, 8, 340, 314, 'The waveforms');
    // charge from the valley voltage toward the supply, fire at the peak voltage (η = 0.63)
    const VV = 0.13, VP = 0.67, TC = Math.log((1 - VV) / (1 - VP)), TD = 0.05;
    const per = TC + TD;
    const vE = (t) => {
      const tt = t % per;
      return tt < TC ? 1 - (1 - VV) * Math.exp(-tt) : VV + (VP - VV) * Math.exp(-(tt - TC) / (TD / 4));
    };
    let P = b.plot({ x: 462, y: 64, w: 270, h: 110, x0: 0, x1: 3.3, y0: 0, y1: 1.05 });
    P.frame({ xt: [], yt: [], yl: 'v_{E}: the capacitor', ylc: C.analog, ylx: -34 });
    P.hline(1);
    P.hline(VP);
    P.hline(VV);
    b.text(456, P.Y(1) + 4, 'V_{BB}', { a: 'r', sz: 12 });
    b.text(456, P.Y(VP) + 4, 'V_{P}', { a: 'r', sz: 12 });
    b.text(456, P.Y(VV) + 4, 'V_{V}', { a: 'r', sz: 12 });
    P.curve(vE, 0, 3.3, { c: C.analog, w: 2.6, n: 1200 });
    b.arrow(P.X(TC), P.Y(0.02) + 12, P.X(TC + per), P.Y(0.02) + 12, { c: C.muted, both: true, w: 1.4, head: 6 });
    P.text(TC + per / 2, 0.02, 'T ≈ R_{T}C_{T} ln(1/(1 − η))', { sz: 12, dy: 28 });
    P = b.plot({ x: 462, y: 242, w: 270, h: 44, x0: 0, x1: 3.3, y0: 0, y1: 1.1 });
    P.frame({ xt: [], yt: [], yl: 'v_{B1}: pulses across R_{1}', ylc: C.analog, ylx: -34, xl: 'time' });
    const pulse = (t) => { const tt = t % per; return tt < TC ? 0.02 : Math.exp(-(tt - TC) / (TD / 4)); };
    P.curve(pulse, 0, 3.3, { c: C.analog, w: 2.6, n: 1800 });
    return b.svg();
  }
  // Worked example: a 100 Hz trigger oscillator.
  function oscGivenSvg() {
    const b = F(420, 290, 'The worked example as given: a UJT relaxation oscillator on a 15 volt supply with a 47 kilohm timing resistor, a 0.22 microfarad timing capacitor and a UJT whose intrinsic standoff ratio is 0.62');
    oscDraw(b, 60, 20, { vbb: '+15 V', rt: '47 kΩ', ct: '0.22 µF', ujt: 'η = 0.62' });
    return b.svg();
  }
  function oscSolvedSvg() {
    const b = F(760, 340, 'Left: the emitter characteristic of the example with three load lines from the 15 volt supply. The line for the largest allowed timing resistor, 1.02 megohms, passes through the peak point at 9.9 volts and 5 microamps; the line for the smallest, 3.25 kilohms, passes through the valley point at 2 volts and 4 milliamps; the line for 47 kilohms crosses the curve in the negative-resistance region between them, so the circuit oscillates. Right: the emitter voltage over 30 milliseconds, a sawtooth climbing from 2 volts to 9.9 volts every 9.7 milliseconds');
    const C = b.C;
    const d = { VP: 9.9, VV: 2, IP: 5e-6, IV: 4e-3 };
    b.panel(8, 8, 400, 324, 'Is 47 kΩ inside the window?');
    const { P, W, pts, iAt } = ujtCurve(b, { x: 58, y: 62, w: 330, h: 200, vmax: 16 }, d, { shade: true });
    P.frame({ xt: [W(d.IP), W(d.IV)], yt: [0, 2, 9.9, 15], fx: (v) => (v < 0.5 ? '5 µA' : '4 mA'), fy: (v) => v + ' V', yl: 'v_{E}', xl: 'emitter current (axis compressed)', grid: false });
    const load = (R, c, w, dash) => {
      const lp = [];
      for (let k = 0; k <= 400; k++) { const i = iAt(k / 400); lp.push([k / 400, 15 - i * R]); }
      P.path(lp, { c, w, dash });
    };
    load(1.02e6, C.muted, 1.8, '5 4');
    load(3250, C.muted, 1.8, '5 4');
    load(47e3, C.accent, 2.4);
    P.path(pts, { c: C.analog, w: 2.8 });
    P.mark(W(d.IP), d.VP, { c: C.bad, r: 4.5 });
    P.mark(W(d.IV), d.VV, { c: C.bad, r: 4.5 });
    P.vline(W(d.IP), { to: d.VP });
    P.vline(W(d.IV), { to: d.VV });
    P.text(W(d.IP), d.VP, 'peak', { a: 'l', sz: 12, c: C.bad, dx: 9, dy: -5 });
    P.text(W(d.IV), d.VV, 'valley', { a: 'r', sz: 12, c: C.bad, dx: -10, dy: 17 });
    P.text(W(9e-6), 15 - 9e-6 * 1.02e6, '1.02 MΩ', { a: 'r', sz: 11.5, c: C.muted, dx: -6, dy: 4 });
    P.text(W(1.6e-3), 15 - 1.6e-3 * 3250, '3.25 kΩ', { a: 'l', sz: 11.5, c: C.muted, dx: 8, dy: -2 });
    P.text(W(120e-6), 15 - 120e-6 * 47e3, '47 kΩ', { a: 'l', sz: 12.5, c: C.accent, dx: 8, dy: -2 });
    b.text(208, 316, 'it crosses the curve only in the shaded region: it oscillates', { sz: 11.5, c: C.muted, b: 0 });
    b.panel(416, 8, 336, 324, 'The capacitor voltage');
    // charge from the valley voltage toward 15 V; the discharge takes about 50 µs
    const RC = 47e3 * 0.22e-6, TC = RC * Math.log((15 - d.VV) / (15 - d.VP)), per = TC + 46e-6;
    const vE = (ms) => { const tt = (ms / 1000) % per; return tt < TC ? 15 - (15 - d.VV) * Math.exp(-tt / RC) : d.VV; };
    const Q = b.plot({ x: 470, y: 62, w: 262, h: 200, x0: 0, x1: 30, y0: 0, y1: 16 });
    Q.frame({ xt: [0, 10, 20, 30], yt: [0, 2, 9.9, 15], fy: (v) => v + ' V', yl: 'v_{E}', xl: 'time (ms)' });
    Q.hline(15);
    Q.hline(d.VP, { c: C.bad });
    Q.curve(vE, 0, 30, { c: C.analog, w: 2.6, n: 3000 });
    Q.text(30, 15, 'heading for 15 V', { a: 'r', sz: 11.5, c: C.muted, dy: -6, b: 0 });
    Q.text(30, d.VP, 'fires at V_{P}', { a: 'r', sz: 12, c: C.bad, dy: -6 });
    b.arrow(Q.X(per * 1e3), Q.Y(0.9), Q.X(2 * per * 1e3), Q.Y(0.9), { c: C.muted, both: true, w: 1.4, head: 6 });
    Q.text(1.5 * per * 1e3, 0.9, (per * 1e3).toFixed(1) + ' ms', { sz: 12, dy: -6 });
    b.text(584, 316, 'the simple formula gives 10.0 ms: within 3 %', { sz: 11.5, c: C.muted, b: 0 });
    return b.svg();
  }

  // Four-layer relatives: which layers of the PNPN stack are brought out, and the symbols.
  function familySvg() {
    const b = F(760, 300, 'Four PNPN devices, each drawn as its stack of four layers with its terminals, beside its symbol. The SCR has an anode on the top p layer, a cathode on the bottom n layer and a gate on the lower p layer, next to the cathode. The Shockley diode has only anode and cathode. The silicon-controlled switch has both a cathode gate on the lower p layer and an anode gate on the upper n layer. The programmable unijunction transistor has only the anode gate, on the upper n layer');
    const C = b.C;
    const col = (k, title, sub, gk, ga, sym) => {
      const ox = 8 + k * 188, xs = ox + 62, y0 = 76, h = 30;
      b.panel(ox, 8, 181, 284, title);
      ['p', 'n', 'p', 'n'].forEach((t, i) => {
        b.rect(xs - 24, y0 + i * h, 48, h, { fill: t === 'p' ? C.ptype : C.ntype, c: C.wire, w: 1.3 });
        b.text(xs, y0 + i * h + 20, t, { sz: 13 });
      });
      b.line(xs, y0, xs, y0 - 16);
      b.text(xs, y0 - 22, 'A', { sz: 13 });
      b.line(xs, y0 + 4 * h, xs, y0 + 4 * h + 16);
      b.text(xs, y0 + 4 * h + 32, 'K', { sz: 13 });
      if (gk) {
        b.line(xs - 24, y0 + 2.5 * h, xs - 40, y0 + 2.5 * h, { c: C.accent });
        b.text(xs - 44, y0 + 2.5 * h + 4.5, gk, { sz: 12.5, a: 'r', c: C.accent });
      }
      if (ga) {
        b.line(xs - 24, y0 + 1.5 * h, xs - 40, y0 + 1.5 * h, { c: C.accent });
        b.text(xs - 44, y0 + 1.5 * h + 4.5, ga, { sz: 12.5, a: 'r', c: C.accent });
      }
      sym(ox + 140, y0 + 14, y0 + 4 * h - 14);
      b.text(ox + 140, y0 - 4, 'A', { sz: 12, c: C.muted });
      b.text(ox + 140, y0 + 4 * h + 14, 'K', { sz: 12, c: C.muted });
      b.text(ox + 90, 256, sub[0], { sz: 12, c: C.ink });
      b.text(ox + 90, 272, sub[1], { sz: 11.5, c: C.muted, b: 0 });
    };
    col(0, 'SCR', ['gate on the cathode side', 'a pulse turns it on'], 'G', '', (x, ya, yk) => {
      const q = b.scr(x, ya, x, yk, { side: 1, glen: 6 });
      b.text(q.g[0] - 4, q.g[1] + 4, 'G', { sz: 12, a: 'r', c: C.accent });
    });
    col(1, 'Shockley diode', ['no gate', 'fires at its breakover voltage'], '', '', (x, ya, yk) => {
      b.dio(x, ya, x, yk);
      const ym = (ya + yk) / 2;
      b.wire([[x - 10, ym + 9], [x - 10, ym - 1]], { c: C.ink, w: 2.6 });
    });
    col(2, 'SCS', ['two gates', 'either one can trigger it'], 'G_{K}', 'G_{A}', (x, ya, yk) => {
      const q = b.scr(x, ya, x, yk, { side: 1, glen: 6 });
      b.text(q.g[0] - 4, q.g[1] + 16, 'G_{K}', { sz: 12, a: 'r', c: C.accent });
      const ym = (ya + yk) / 2;
      b.wire([[x + 5, ym - 9], [x + 17, ym - 21], [x + 17, ym - 30]], { c: C.ink });
      b.text(x + 22, ym - 22, 'G_{A}', { sz: 12, a: 'l', c: C.accent });
    });
    col(3, 'PUT', ['gate on the anode side', 'two resistors set its η'], '', 'G', (x, ya, yk) => {
      const q = b.put(x, ya, x, yk, { side: -1, glen: 6 });
      b.text(q.g[0] + 2, q.g[1] - 5, 'G', { sz: 12, c: C.accent });
    });
    return b.svg();
  }

  // The PUT as a UJT with a programmable standoff ratio.
  function putSvg() {
    const b = F(720, 300, 'A relaxation oscillator built with a programmable unijunction transistor on a 12 volt supply. A timing resistor charges a capacitor connected to the anode of the PUT; the gate is held at 7.7 volts by a divider of 15 kilohms from the supply and 27 kilohms to ground; the cathode goes to ground through a small resistor across which the output pulses appear. The PUT fires when the capacitor reaches 8.3 volts, 0.6 volts above the gate, which corresponds to a standoff ratio of 0.64');
    const C = b.C, yR = 50, yG = 250;
    b.line(40, yR, 330, yR, { w: 2.6 });
    b.text(40, yR - 9, '+12 V', { sz: 12.5, a: 'l', c: C.pos });
    b.res(80, yR, 80, 140);
    two(b, 64, 92, 'R_{T}', '', { a: 'r' });
    b.dot(80, 140);
    b.cap(80, 140, 80, yG);
    two(b, 62, 196, 'C_{T}', '', { a: 'r' });
    const q = b.put(190, 120, 190, 180, { side: -1, glen: 0, c: C.accent });
    b.wire([[80, 140], [150, 140], [150, 112], [190, 112], [190, 120]]);
    b.res(190, 186, 190, yG, { len: 34 });
    b.line(190, 180, 190, 186);
    two(b, 176, 216, 'R_{K}', '', { a: 'r' });
    b.text(206, 190, 'pulses out', { sz: 11.5, c: C.muted, a: 'l', b: 0 });
    b.res(290, yR, 290, 130, { c: C.accent });
    b.res(290, 130, 290, yG, { c: C.accent });
    b.dot(290, 130);
    b.wire([q.g, [q.g[0], 130], [290, 130]]);
    two(b, 306, 86, 'R_{A}', '15 kΩ', { a: 'l', c: C.accent });
    two(b, 306, 190, 'R_{B}', '27 kΩ', { a: 'l', c: C.accent });
    b.text(250, 124, '7.7 V', { sz: 12.5, c: C.analog });
    b.text(120, 132, 'A', { sz: 12, c: C.muted });
    b.text(226, 108, 'G', { sz: 12, c: C.muted });
    b.text(202, 176, 'K', { sz: 12, c: C.muted, a: 'l' });
    b.line(40, yG, 330, yG, { w: 2.6 });
    b.gnd(150, yG);
    const x = 396;
    b.text(x, 66, 'The divider plays the part of the bar', { a: 'l', sz: 13.5 });
    b.lines(x, 96, ['η = R_{B} / (R_{A} + R_{B}) = 27 / 42 = 0.64', 'gate voltage = 0.64 × 12 V = 7.7 V'], { a: 'l', sz: 12.5, c: C.accent, lh: 20 });
    b.lines(x, 152, ['The PUT fires when its anode (the', 'capacitor) is 0.6 V above the gate:', 'V_{P} = 7.7 V + 0.6 V = 8.3 V'], { a: 'l', sz: 12.5, c: C.ink, b: 0, lh: 18 });
    b.lines(x, 224, ['Change the two resistors and you change η;', 'make them larger and the peak and valley', 'currents fall, which suits long delays.'], { a: 'l', sz: 11.5, c: C.muted, b: 0, lh: 15 });
    return b.svg();
  }

  EL.lesson({
    id: 'igbt-ujt',
    subcategory: 'semiconductors',
    title: 'IGBTs, UJTs and power switching',
    summary: 'The IGBT joins a MOSFET’s easy gate to a bipolar transistor’s low on-voltage and rules high-voltage power switching; the unijunction transistor and its four-layer cousins make simple timing and trigger circuits.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Explain how an IGBT combines an insulated gate with a bipolar output, and why its on-voltage stays low at high voltage ratings',
      'Compare the conduction and switching losses of an IGBT and a MOSFET and say where each wins',
      'Describe the UJT’s intrinsic standoff ratio, peak point and negative-resistance region',
      'Calculate the frequency of a UJT relaxation oscillator and use it to trigger an SCR',
      'Recognize the PUT, the SCS and the Shockley diode and what each is used for',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.5 Insulated Gate Bipolar Transistors (IGBTs), 4.3.6 Unijunction Transistors, 4.4.3 Silicon-Controlled Switches, 4.4.5 Four-Layer Diodes and Diacs)' },
      { book: 'grob', where: 'Chapter 32, section 32-4 Unijunction Transistors (the UJT relaxation oscillator)' },
    ],
    tags: ['IGBT', 'UJT', 'PUT', 'SCS', 'Shockley diode', 'four-layer diode', 'relaxation oscillator', 'negative resistance', 'power switching', 'switching loss'],
    blocks: [
      { type: 'text', md:
        'Power MOSFETs and bipolar transistors cover most switching jobs, and [[thyristor|thyristors]] handle AC line power. Two more devices fill the gaps. The **insulated-gate bipolar transistor** switches hundreds of amps at hundreds of volts in motor drives, induction cooktops, welders and electric-car inverters. The **unijunction transistor** is an older, humbler part, but its strange negative-resistance behavior makes a one-transistor oscillator, and with its four-layer cousins it shows how simple trigger circuits work.' },

      { type: 'text', md: '## The IGBT: a MOSFET’s gate, a bipolar’s output' },
      { type: 'text', md:
        'A high-voltage MOSFET has a problem. To block 650 V its drain region must be thick and lightly doped, and that region is a resistor in series with the channel. The higher the voltage rating, the worse it gets — the resistance rises much faster than the voltage — so a 650 V MOSFET has far more on-resistance than a 60 V one of the same size.\n\n' +
        'The [[insulated-gate bipolar transistor]] (IGBT) adds one extra layer: a p-type collector under the MOSFET’s drain region. When the gate turns the channel on, electrons flow down through the channel as in a MOSFET, but the new p layer now injects **holes** up into the thick drift region. Flooded with both kinds of carrier, the drift region conducts far better — this is called *conductivity modulation*. The result behaves like a bipolar power transistor whose base current is supplied by a MOSFET: driven like a MOSFET (voltage on the gate, almost no gate current), conducting like a bipolar transistor.' },
      { type: 'figure', svg: igbtSvg(), caption: 'Left: the layers. Electrons take the MOSFET’s route through the channel under the gate, and the extra p+ layer at the bottom answers by injecting holes into the thick drift region. Middle: the same thing as a circuit, a MOSFET supplying the base current of a PNP transistor (the real device is one piece of silicon, not two parts). Right: the symbol, with terminals named like a bipolar transistor’s.' },
      { type: 'text', md:
        'The on-state voltage therefore looks like a diode’s: a knee of roughly 0.7–1 V (the injecting junction), plus a small resistance $r$. A MOSFET has no knee but a larger resistance. At small currents the MOSFET wins; above a crossover current the IGBT wins, and the gap grows with current.' },
      { type: 'figure', svg: outSvg(), caption: 'Output curves of an IGBT. Nothing flows until $V_{CE}$ passes the knee; then all the curves climb the same steep on-state line until the gate voltage limits the current. A switch is always driven hard enough (typically 15 V) to stay on that steep line.' },
      { type: 'formula', tex: 'V_{CE(on)} \\approx V_0 + I\\,r \\qquad V_{DS(on)} = I\\,R_{DS(on)} \\qquad I_{cross} = \\frac{V_0}{R_{DS(on)} - r}', caption: 'On-state voltages, and the current at which they are equal', where: [
        ['V_{CE(on)}', 'IGBT collector–emitter voltage when on (V)'],
        ['V_0', 'the IGBT’s knee voltage, about 0.7–1 V'],
        ['r', 'the IGBT’s slope resistance (Ω)'],
        ['V_{DS(on)}, R_{DS(on)}', 'MOSFET drain–source voltage and on-resistance (V, Ω)'],
        ['I_{cross}', 'current above which the IGBT has the lower voltage (A)'],
      ] },
      { type: 'figure', svg: viSvg(), caption: 'Two 650 V devices of similar size, hot. The MOSFET (120 mΩ) is a straight line; the IGBT has a knee of 0.7 V and a slope of 28 mΩ. Above about 7.6 A the IGBT drops less voltage, and at 30 A it drops 1.5 V against the MOSFET’s 3.6 V.' },
      { type: 'check', question: { type: 'numeric', q: 'An IGBT has $V_0$ = 0.8 V and $r$ = 20 mΩ. A MOSFET for the same job has $R_{DS(on)}$ = 100 mΩ. Above what current does the IGBT have the lower on-state voltage?', answer: 10, unit: 'A', tolerance: 0.01, calc: '0.8/(0.1-0.02)', hint: 'Set $V_0 + I r = I R_{DS(on)}$ and solve for $I$.', explain: '$I = V_0/(R_{DS(on)} - r) = 0.8/(0.1 - 0.02) = 10$ A. Both drop 1.0 V there; above 10 A the IGBT is better.' } },
      { type: 'text', md:
        'There is a price. The holes that make the IGBT conduct so well must disappear before it can block again. At turn-off the channel stops at once, but the stored holes keep a **tail current** flowing for a fraction of a microsecond to a few microseconds while they recombine — with the full voltage already across the device. Each turn-off therefore costs an energy $E_{off}$, and switching losses grow in proportion to frequency. That is why IGBTs usually switch at a few kHz to a few tens of kHz, while MOSFETs run at hundreds of kHz.' },
      { type: 'figure', svg: tailSvg(), caption: 'One turn-off, computed for 30 A against 400 V. Loss is made only while voltage and current are both large: during the voltage rise, and then all through the tail. The shaded area is the energy $E_{off}$ lost at every turn-off.' },
      { type: 'formula', tex: 'P_{cond} = D\\,I\\,(V_0 + I\\,r) \\qquad P_{sw} = (E_{on} + E_{off})\\,f', caption: 'IGBT losses for a current I switched at frequency f with duty cycle D', where: [
        ['P_{cond}', 'average conduction loss (W)'],
        ['D', 'fraction of the time the device is on (duty cycle)'],
        ['E_{on}, E_{off}', 'energy lost in each turn-on and turn-off at that current and voltage (J), from the datasheet'],
        ['P_{sw}', 'switching loss (W)'],
        ['f', 'switching frequency (Hz)'],
      ] },
      { type: 'example', title: 'IGBT or MOSFET for a 400 V motor drive?', problem: 'One switch of a 400 V motor drive carries 30 A for half of each cycle ($D$ = 0.5) at 20 kHz. The IGBT (hot) has $V_0$ = 0.7 V, $r$ = 28 mΩ and loses 1.2 mJ per on–off cycle. A 650 V MOSFET of similar size has $R_{DS(on)}$ = 120 mΩ when hot and loses 0.25 mJ per cycle. Compare the total losses.',
        figure: { svg: driveSvg(), caption: 'The switch and the current it carries: 30 A for half of every 50 µs period.' },
        solved: { svg: driveSolvedSvg(), caption: 'The two totals to the same scale. The IGBT’s loss is split evenly between conduction and switching; the MOSFET’s is almost all conduction, the price of its 120 mΩ at 30 A.' },
        steps: [
        'IGBT conduction: $0.5 \\times 30 \\times (0.7 + 30 \\times 0.028) = 0.5 \\times 30 \\times 1.54 = 23.1$ W.',
        'IGBT switching: $1.2\\ \\text{mJ} \\times 20,000 = 24$ W. Total **47.1 W**.',
        'MOSFET conduction: $0.5 \\times 30^2 \\times 0.12 = 54$ W. Switching: $0.25\\ \\text{mJ} \\times 20,000 = 5$ W. Total **59 W**.',
        'The IGBT wins here, but only just — at higher frequency its switching loss would take over, and at lower current the MOSFET’s conduction loss falls fast ($\\propto I^2$).',
      ], answer: 'IGBT about 47 W, MOSFET about 59 W: the IGBT wins at 30 A and 20 kHz' },
      { type: 'keys', calc: [{ expr: '0.5*30*(0.7+30*0.028)', label: 'IGBT conduction loss', store: 'A', unit: 'W' }, { expr: 'A+1.2e-3*20e3', label: 'IGBT total' }], unit: 'W', title: 'Total IGBT loss in the motor-drive example' },
      { type: 'sim', id: 'igbt-vs-mosfet', caption: 'Conduction and switching losses of an IGBT and a MOSFET of the same voltage class. Change the voltage class, the current and the switching frequency, and watch where the crossover falls. At 100 V the MOSFET wins almost everywhere; at 1200 V the IGBT wins unless the frequency is high.' },
      { type: 'table', head: ['', 'Power MOSFET', 'IGBT'], rows: [
        ['Gate drive', 'voltage, tiny current', 'the same: typically +15 V on, 0 V or negative off'],
        ['On-state', 'resistor: $I R_{DS(on)}$', 'knee + small resistance: $V_0 + I r$'],
        ['Best voltage range', 'up to about 200 V (ordinary silicon); superjunction parts reach 600–900 V at moderate current', '600 V to several kV'],
        ['Switching speed', 'fast: tens of ns, hundreds of kHz', 'slower: tail current, usually below 50 kHz'],
        ['Reverse conduction', 'built-in body diode', 'none: a separate diode is packed beside it'],
        ['Typical uses', 'DC–DC converters, low-voltage motor drives, battery switches', 'line-powered motor drives, inverters, induction heating, welders, traction'],
      ], caption: 'Where each one wins. Silicon-carbide MOSFETs now push into the IGBT’s territory, switching high voltages fast with low loss — at a higher price.' },
      { type: 'figure', svg: mapSvg(), caption: 'The table as a map. Low voltage or high frequency: a MOSFET. High voltage at modest frequency: an IGBT. Where the regions overlap, as in the worked example, the losses have to be worked out for both.' },
      { type: 'callout', kind: 'safety', title: 'IGBT circuits work at lethal voltages', md: 'IGBTs are used where the voltages are hundreds of volts and the energies stored in DC-link capacitors are large enough to kill. These capacitors stay charged long after switch-off. Experiment with IGBTs only on low-voltage supplies (a bench supply below 30 V shows all of the behavior in this lesson), and leave line-powered drives to trained people.' },

      { type: 'text', md: '## The unijunction transistor' },
      { type: 'text', md:
        'Despite its name, the [[unijunction transistor]] (UJT) does not amplify like a normal transistor. It is a bar of lightly doped n-type silicon with a contact at each end — base 1 (B1) and base 2 (B2) — and a single p-type emitter (E) alloyed into the side, nearer B2. With the emitter disconnected, the bar is simply a resistor $R_{BB}$ of a few kilohms, and the emitter sits at a fixed fraction of the voltage across it. That fraction is the [[intrinsic standoff ratio]] η.' },
      { type: 'figure', svg: ujtSvg(), caption: 'The bar is a divider: $R_{B1}$ (emitter to B1) and $R_{B2}$ (emitter to B2), so with no emitter current its tap sits at $\\eta V_{BB}$. The emitter is a diode into that tap. Once emitter current flows, holes flood the B1 end of the bar and $R_{B1}$ collapses.' },
      { type: 'formula', tex: '\\eta = \\frac{R_{B1}}{R_{B1} + R_{B2}} \\qquad V_P = \\eta\\,V_{BB} + V_D', caption: 'Intrinsic standoff ratio and peak-point voltage', where: [
        ['\\eta', 'intrinsic standoff ratio, typically 0.5–0.8, fixed when the UJT is made'],
        ['R_{B1}, R_{B2}', 'bar resistance from the emitter tap to B1 and to B2, with no emitter current (Ω)'],
        ['V_P', 'peak-point voltage: the emitter voltage at which the UJT fires (V)'],
        ['V_{BB}', 'voltage between B2 and B1 (V)'],
        ['V_D', 'forward voltage of the emitter junction, about 0.5–0.7 V'],
      ] },
      { type: 'text', md:
        'Below $V_P$ the emitter diode is reverse-biased and almost no current flows. When the emitter voltage passes $V_P$, the diode conducts and injects holes into the bar between the emitter and B1. Those extra carriers lower $R_{B1}$, so the tap voltage falls, so the diode conducts harder, so more holes arrive — a runaway in which the emitter current rises while its voltage *falls*. That is a **negative resistance**, and it ends only at the **valley point**, where the bar is saturated with carriers and the voltage starts to rise again.' },
      { type: 'figure', svg: charSvg(), caption: 'The emitter characteristic. Between the peak point and the valley point, more current means less voltage. To stay on, the UJT needs at least the valley current $I_V$ (a few mA); below that it switches off again.' },

      { type: 'text', md: '## A one-transistor oscillator' },
      { type: 'text', md:
        'Put a capacitor on the emitter and charge it through a resistor, and the negative resistance makes a [[relaxation oscillator]]. The capacitor charges toward $V_{BB}$ until it reaches $V_P$; the UJT fires and dumps the capacitor through B1 and the small resistor $R_1$, making a sharp pulse; when the current falls below the valley current the UJT switches off, and the capacitor starts charging again. The emitter shows a sawtooth, $R_1$ shows a train of narrow pulses — just right for firing an [[SCR]].' },
      { type: 'figure', svg: oscSvg(), caption: 'UJT relaxation oscillator driving an SCR, and its two waveforms. $R_T$ and $C_T$ set the timing, $R_2$ (a few hundred ohms) stabilizes $V_P$ against temperature, and the pulses across $R_1$ (tens of ohms) fire the SCR. On a steady DC load supply the SCR would latch on after the first pulse; in phase control the load supply is AC or rectified AC, so the SCR turns off at every zero crossing (120 times a second on a 60 Hz line).' },
      { type: 'formula', tex: 'T \\approx R_T C_T \\ln\\frac{1}{1 - \\eta} \\qquad f = \\frac{1}{T}', caption: 'Period of the relaxation oscillator (discharge time neglected)', where: [
        ['T', 'period (s)'],
        ['R_T, C_T', 'timing resistor (Ω) and capacitor (F)'],
        ['\\eta', 'intrinsic standoff ratio'],
        ['f', 'frequency (Hz)'],
      ] },
      { type: 'text', md:
        'The formula comes from the capacitor’s charging curve: it reaches the fraction η of the supply after $RC\\ln(1/(1 - \\eta))$ seconds (the diode drop is ignored). For η ≈ 0.63, $\\ln(1/0.37) \\approx 1$ and the period is simply $R_TC_T$.\n\n' +
        '$R_T$ must lie in a window. Too large, and it cannot supply the small peak current $I_P$ at $V_P$ — the capacitor creeps up and never fires: $R_T < (V_{BB} - V_P)/I_P$. Too small, and after firing it supplies more than the valley current, so the UJT never switches off and stays latched: $R_T > (V_{BB} - V_V)/I_V$. Because $I_P$ is microamps and $I_V$ milliamps, the window is wide — a few kilohms to around a megohm.' },
      { type: 'example', title: 'A 100 Hz trigger oscillator', problem: 'A UJT with η = 0.62 runs from $V_{BB}$ = 15 V with $R_T$ = 47 kΩ and $C_T$ = 0.22 µF. Take $V_D$ = 0.6 V. Find the peak-point voltage, the period and the frequency. With $I_P$ = 5 µA, $I_V$ = 4 mA and $V_V$ = 2 V, check that $R_T$ is inside the working window.',
        figure: { svg: oscGivenSvg(), caption: 'The oscillator with the example’s values ($R_1$ and $R_2$ are small and do not enter the timing).' },
        solved: { svg: oscSolvedSvg(), caption: 'Left: the window as load lines. A line from 15 V with the slope of $R_T$ must cross the characteristic between the peak and the valley; the lines for 1.02 MΩ and 3.25 kΩ just touch those two points, and 47 kΩ lies well between. Right: the sawtooth, computed with the valley voltage included, repeats every 9.7 ms.' },
        steps: [
        '$V_P = 0.62 \\times 15 + 0.6 = 9.9$ V.',
        '$T = 47\\ \\text{k}\\Omega \\times 0.22\\ \\mu\\text{F} \\times \\ln(1/0.38) = 10.34\\ \\text{ms} \\times 0.968 = 10.0$ ms, so $f$ ≈ **100 Hz**.',
        'Largest $R_T$: $(15 - 9.9)/5\\ \\mu\\text{A} = 1.02$ MΩ. Smallest: $(15 - 2)/4\\ \\text{mA} = 3.25$ kΩ.',
        '47 kΩ sits comfortably inside the window, so the circuit oscillates.',
      ], answer: '$V_P$ ≈ 9.9 V, $T$ ≈ 10 ms, $f$ ≈ 100 Hz; $R_T$ must lie between about 3.3 kΩ and 1 MΩ' },
      { type: 'keys', calc: '1/(47e3*0.22e-6*ln(1/(1-0.62)))', unit: 'Hz', title: 'Frequency of the UJT oscillator' },
      { type: 'sim', id: 'ujt-oscillator', caption: 'A UJT relaxation oscillator. Watch the emitter sawtooth and the pulses at B1, and the operating point moving around the emitter characteristic. Change $R_T$, $C_T$, η and $V_{BB}$ and compare the measured frequency with the formula. Push $R_T$ outside its window in either direction to see the two ways the oscillator stops.' },
      { type: 'check', question: { type: 'mcq', q: 'A UJT oscillator stops when $R_T$ is made very small: the emitter sits at a low, steady voltage. What has happened?', choices: ['$R_T$ supplies more than the valley current, so the UJT stays on instead of switching off', '$R_T$ cannot supply the peak-point current, so the capacitor never reaches $V_P$', 'The capacitor has been charged past $V_{BB}$', 'η has fallen to zero'], answer: 0, explain: 'After the UJT fires, $R_T$ alone keeps feeding the emitter. If that current exceeds $I_V$, the UJT never leaves the conducting region and the circuit latches at the low on-voltage. A too-large $R_T$ fails the other way: the voltage creeps toward $V_P$ but there is not enough current to fire.' } },

      { type: 'text', md: '## The four-layer family: PUT, SCS and Shockley diode' },
      { type: 'text', md:
        'The [[SCR]] is a four-layer PNPN device with a gate on the cathode side. Change which layers have connections and you get its relatives, all of which latch on once triggered and stay on until their current falls below the [[holding current]].' },
      { type: 'figure', svg: familySvg(), caption: 'Four-layer devices. Each is the same PNPN sandwich (left of each panel) with its symbol beside it; what differs is which inner layers are brought out as gates.' },
      { type: 'table', head: ['Device', 'Terminals', 'How it turns on', 'Typical use'], rows: [
        ['[[Programmable unijunction transistor]] (PUT)', 'anode, cathode, anode gate', 'when the anode rises about 0.6 V above the gate; the gate voltage comes from a resistor divider', 'relaxation oscillators and timers like a UJT, with η, $I_P$ and $I_V$ set by two resistors; very low peak current suits long time delays'],
        ['[[Silicon-controlled switch]] (SCS)', 'anode, cathode, anode gate, cathode gate', 'a pulse on either gate; small ones can also be turned off through a gate', 'low-current logic-like switching, counters, lamp drivers (now rare)'],
        ['[[Shockley diode]] (four-layer diode)', 'anode, cathode', 'when the anode–cathode voltage exceeds its breakover voltage', 'trigger pulses for SCRs; a one-way relative of the [[diac]]'],
      ], caption: 'Relatives of the SCR.' },
      { type: 'text', md:
        'The PUT is worth a second look. Its gate is held by a divider $R_A$ (top) and $R_B$ (bottom), so its “η” is $R_B/(R_A + R_B)$ and its peak voltage is $\\eta V_{BB} + 0.6$ V — just like a UJT, but you choose η with two resistors and can change the peak and valley currents with their values. In the sim above you can picture the PUT as a UJT whose η you are free to set anywhere.\n\n' +
        'In new designs most of these trigger jobs are done by a microcontroller, a 555 timer or an optotriac. The devices survive in simple, robust circuits such as dimmers, chargers and flashers — and as the clearest illustration of negative resistance you will meet (see also [thyristors](#lesson-thyristors)).' },
      { type: 'figure', svg: putSvg(), caption: 'A PUT relaxation oscillator. It works like the UJT circuit above, except that the firing voltage comes from the divider $R_A$, $R_B$ on the gate instead of from the bar: here η is 0.64 because you chose 15 kΩ and 27 kΩ.' },
      { type: 'keypoints', items: [
        'An IGBT is a MOSFET-gated bipolar device: voltage-driven gate, on-voltage $V_0 + I r$ with a knee of about 0.7–1 V, thanks to conductivity modulation.',
        'IGBTs beat high-voltage MOSFETs at high current; MOSFETs win at low voltage, low current and high frequency. The IGBT’s tail current makes its switching loss $(E_{on} + E_{off})f$ grow with frequency.',
        'A UJT is a resistive bar with an emitter tap at the fraction η; it fires at $V_P = \\eta V_{BB} + V_D$ and shows negative resistance down to its valley point.',
        'A UJT relaxation oscillator has $T \\approx R_TC_T\\ln(1/(1 - \\eta))$ and works only if $(V_{BB} - V_V)/I_V < R_T < (V_{BB} - V_P)/I_P$; its pulses at B1 fire SCRs.',
        'PUT (anode gate, programmable η), SCS (two gates) and Shockley diode (no gate, fires at breakover) are four-layer relatives of the SCR.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'What does an IGBT combine?', choices: ['The insulated gate of a MOSFET with the low on-voltage of a bipolar output', 'The current gain of a BJT with the reverse blocking of a diode', 'The latching of an SCR with the gate turn-off of a MOSFET', 'Two MOSFETs in series for a higher voltage rating'], answer: 0, explain: 'The gate is insulated like a MOSFET’s, so it is driven by voltage; the extra p layer injects holes and gives the output a bipolar-like on-voltage that stays low even in 600–1200 V parts.' },
      { type: 'numeric', q: 'A UJT with η = 0.58 has $V_{BB}$ = 20 V. Taking the emitter diode drop as 0.6 V, what is its peak-point voltage?', answer: 12.2, unit: 'V', tolerance: 0.01, calc: '0.58*20+0.6', explain: '$V_P = \\eta V_{BB} + V_D = 0.58 \\times 20 + 0.6 = 12.2$ V.' },
      { type: 'numeric', q: 'A UJT oscillator has $R_T$ = 33 kΩ, $C_T$ = 0.1 µF and η = 0.65. Estimate its frequency.', answer: 288.6, unit: 'Hz', tolerance: 0.02, calc: '1/(33e3*0.1e-6*ln(1/(1-0.65)))', explain: '$T = 33\\ \\text{k}\\Omega \\times 0.1\\ \\mu\\text{F} \\times \\ln(1/0.35) = 3.3\\ \\text{ms} \\times 1.050 = 3.46$ ms, so $f$ ≈ 289 Hz.' },
      { type: 'tf', q: 'An IGBT’s turn-off is slowed by a tail current, which flows while the stored carriers in its drift region recombine.', answer: true, explain: 'The holes that give the IGBT its low on-voltage must disappear before it can block. While they do, current keeps flowing with high voltage across the device, which costs switching energy at every turn-off.' },
      { type: 'multi', q: 'In which of these would an IGBT usually be preferred to a silicon MOSFET? Select all that apply.', choices: ['A 400 V, 50 A inverter for an industrial motor switching at 10 kHz', 'An induction cooktop running from the rectified AC line', 'A 12 V phone charger converter switching at 500 kHz', 'A 1200 V traction inverter in a train', 'A 3.3 V, 2 A buck converter on a computer board'], answer: [0, 1, 3], explain: 'High voltage, high current and modest frequency favor the IGBT. Low-voltage converters and anything switching at hundreds of kHz use MOSFETs.' },
      { type: 'match', q: 'Match each device to its description.', pairs: [['UJT', 'A resistive bar with one emitter; η fixed when made'], ['PUT', 'A four-layer device whose η is set by two external resistors'], ['SCS', 'A four-layer device with both an anode gate and a cathode gate'], ['Shockley diode', 'A two-terminal four-layer device that fires at its breakover voltage']], explain: 'Only the UJT has a single junction. The other three are PNPN devices like the SCR, differing in which layers are connected.' },
      { type: 'numeric', q: 'An IGBT with $V_0$ = 0.8 V and $r$ = 20 mΩ carries 40 A for half of every cycle. What is its average conduction loss?', answer: 32, unit: 'W', tolerance: 0.01, calc: '0.5*40*(0.8+0.02*40)', explain: '$V_{CE} = 0.8 + 40 \\times 0.02 = 1.6$ V, so the loss while on is 64 W and the average over the 50 % duty cycle is 32 W.' },
      { type: 'order', q: 'Put one cycle of a UJT relaxation oscillator in order, starting just after the UJT has switched off.', items: ['$C_T$ charges through $R_T$', 'The emitter voltage reaches $V_P$', 'The emitter junction conducts and $R_{B1}$ collapses', '$C_T$ discharges through B1 and $R_1$, giving a pulse', 'The current falls below the valley current and the UJT switches off'], explain: 'Charge slowly, fire at $V_P$, discharge quickly through the negative-resistance region, switch off below $I_V$ — and repeat.' },
      { type: 'mcq', q: 'Why does the UJT’s emitter voltage fall as its current rises, just after the peak point?', choices: ['Holes injected by the emitter lower the resistance of the bar between the emitter and B1', 'The emitter diode breaks down like a Zener', 'The capacitor’s voltage rises faster than the supply', 'The B2 resistance increases with temperature'], answer: 0, explain: 'The injected holes add carriers to the B1 end of the bar, so $R_{B1}$ drops, the tap voltage drops, and the diode conducts even harder — a negative resistance.' },
      { type: 'gen', exercise: 'ujt-frequency' },
    ],
  });
})();
