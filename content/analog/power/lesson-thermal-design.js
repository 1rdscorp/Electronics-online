/* Lesson: Heat, thermal resistance and heat sinks (Analog → Practical electronics, Stage 8). */
(function () {
  'use strict';
  const S = EL.powerKit.svg;
  const MUTED = 'var(--c-muted)';
  const ACC = 'var(--c-analog)';
  const HOT = 'var(--c-bad)';
  const BG = 'var(--c-sim-bg)';

  const F = EL.powerKit.fig; // the new figures; S (above) still draws the derating curve
  const two = (b, x, y, name, val, q) => {
    b.text(x, y, name, Object.assign({ sz: 12.5 }, q || {}));
    if (val) b.text(x, y + 15, val, Object.assign({ sz: 11.5, b: 0 }, q || {}, { c: (q && q.vc) || b.C.muted }));
  };
  const leader = (b, x1, y1, x2, y2) => b.line(x1, y1, x2, y2, { c: b.C.muted, w: 1.1 });

  // A TO-220 part on a finned heat sink, seen from the side, with the temperatures along the way.
  function stackSvg() {
    const b = F(720, 300, 'Side view of a TO-220 power device bolted to a finned heat sink: the silicon die inside the plastic body, the metal tab (the case), a thin layer of interface material, the heat sink base and its fins, and heat flowing from the fins into the ambient air');
    const C = b.C;
    for (let x = 62; x <= 322; x += 26) b.rect(x, 138, 13, 100, { fill: C.metal, c: C.wire, w: 1.2 });
    b.rect(54, 116, 290, 23, { fill: C.metal, c: C.wire, w: 1.4 });
    b.rect(90, 110, 218, 6, { fill: C.analog, c: 'none', w: 0, fop: 0.7 });
    b.rect(90, 94, 218, 16, { fill: C.copper, c: C.wire, w: 1.2 });
    b.rect(110, 48, 178, 46, { fill: C.ink, c: 'none', w: 0, r: 3, fop: 0.8 });
    b.rect(172, 80, 54, 14, { fill: C.bad, c: 'none', w: 0 });
    b.circle(101, 102, 3.5, { fill: C.bg, c: C.wire, w: 1.2 });
    [148, 199, 250].forEach((x) => b.line(x, 48, x, 18, { w: 2.6 }));
    [76, 154, 232, 310].forEach((x) => b.heat(x + 6, 244, x + 6, 280, { w: 1.8 }));
    const lab = (x, y, ty, name, sub, c) => {
      leader(b, x, y, 400, ty - 4);
      b.text(408, ty, name, { a: 'l', sz: 13, c: c || C.ink });
      if (sub) b.text(408, ty + 16, sub, { a: 'l', sz: 12, c: C.muted, b: 0 });
    };
    lab(226, 86, 46, 'junction: the silicon die', 'where the heat is made; temperature T_{J}', C.bad);
    lab(308, 101, 96, 'case: the metal tab', 'temperature T_{C}');
    lab(308, 113, 146, 'interface: grease, pad or washer', 'a thin layer between tab and heat sink', C.analog);
    lab(344, 128, 196, 'heat sink', 'temperature T_{S}');
    b.text(408, 262, 'ambient air', { a: 'l', sz: 13 });
    b.text(408, 278, 'carries the heat away; temperature T_{A}', { a: 'l', sz: 12, c: C.muted, b: 0 });
    leader(b, 330, 262, 400, 258);
    return b.svg();
  }

  /* A chain of thermal (or electrical) resistances from a source to a rail.
   * o: {src: [name, value], nodes: [[name, value], …], res: [[name, value, drop], …], rail, dx, unit} */
  function chain(b, ox, y, o) {
    const C = b.C, dx = o.dx || 96, yR = y + 96, x0 = ox + 100;
    const xs = ox + 30, n = o.res.length, xe = x0 + n * dx;
    b.isrc(xs, yR, xs, y, { c: C.analog });
    b.line(xs, y, x0, y);
    two(b, xs + 22, y + 44, o.src[0], o.src[1], { a: 'l', c: C.analog, vc: C.analog });
    o.res.forEach((r, k) => {
      const xa = x0 + k * dx;
      b.res(xa, y, xa + dx, y, { c: C.accent, len: 46 });
      b.text(xa + dx / 2, y + 27, r[0], { sz: 13, c: C.accent });
      if (r[1]) b.text(xa + dx / 2, y + 43, r[1], { sz: 12, c: C.accent, b: 0 });
      if (r[2]) b.text(xa + dx / 2, y + 60, r[2], { sz: 11.5, c: C.analog, b: 0 });
    });
    o.nodes.forEach((nd, k) => {
      const xa = x0 + k * dx;
      b.dot(xa, y, { r: 4.2 });
      b.text(xa, y - 28, nd[0], { sz: 13.5 });
      if (nd[1]) b.text(xa, y - 12, nd[1], { sz: 12.5, c: nd[2] || C.ink, b: 0 });
    });
    b.line(xe, y, xe, yR);
    b.line(ox + 10, yR, xe + 14, yR, { w: 3 });
    b.text(xe + 14, yR + 19, o.rail, { a: 'r', sz: 12.5 });
    return { xe, yR };
  }

  // The thermal circuit beside the electrical circuit with the same numbers.
  function circuitSvg() {
    const b = F(760, 262, 'Left, the thermal circuit: a heat flow of 10 watts drawn as a current source into the junction node, then thermal resistances of 2, 0.5 and 4 degrees per watt in series (junction to case, case to sink, sink to air) down to the ambient air at 25 degrees; the junction is at 90 degrees, the case at 70 and the heat sink at 65. Right, an electrical circuit with the same numbers: 10 amps through 2, 0.5 and 4 ohms above a 25 volt rail gives 90, 70 and 65 volts');
    const C = b.C;
    b.panel(8, 8, 368, 246, 'Thermal circuit');
    chain(b, 14, 104, { src: ['P', '10 W'], nodes: [['T_{J}', '90 °C', C.bad], ['T_{C}', '70 °C'], ['T_{S}', '65 °C']], res: [['θ_{JC}', '2 °C/W', 'drop 20 °C'], ['θ_{CS}', '0.5 °C/W', 'drop 5 °C'], ['θ_{SA}', '4 °C/W', 'drop 40 °C']], rail: 'ambient air, T_{A} = 25 °C', dx: 80 });
    b.text(192, 242, 'heat flows from hot to cold', { sz: 11.5, c: C.muted, b: 0 });
    b.panel(384, 8, 368, 246, 'The same numbers in volts, amps and ohms');
    chain(b, 390, 104, { src: ['I', '10 A'], nodes: [['', '90 V', C.bad], ['', '70 V'], ['', '65 V']], res: [['R_{1}', '2 Ω', 'drop 20 V'], ['R_{2}', '0.5 Ω', 'drop 5 V'], ['R_{3}', '4 Ω', 'drop 40 V']], rail: 'a rail held at 25 V', dx: 80 });
    b.text(568, 242, 'the working is ordinary Ohm’s law', { sz: 11.5, c: C.muted, b: 0 });
    return b.svg();
  }

  // Worked example: a regulator with no heat sink.
  function bareSvg() {
    const b = F(700, 210, 'The worked example as given: a regulator in a TO-220 package takes 9 volts in and gives 5 volts out at 0.25 or 0.5 amps; with no heat sink its junction-to-ambient thermal resistance is 62.5 degrees per watt, the air is at 40 degrees and the junction must stay below 125 degrees');
    const C = b.C;
    b.rail(30, 70, '9 V in', { dx: 8 });
    b.line(34.5, 70, 76, 70);
    b.block(76, 46, 150, 48, ['regulator', 'TO-220, no heat sink'], { sz: 12.5 });
    b.line(226, 70, 300, 70);
    b.rail(304.5, 70, '5 V out', { dx: -4 });
    b.line(151, 94, 151, 130);
    b.gnd(151, 130);
    b.cur(240, 86, 280, 86);
    b.text(262, 106, '0.25 A or 0.5 A', { sz: 12, c: C.analog });
    b.text(151, 186, 'heat P = (9 V − 5 V) × I', { sz: 12.5, c: C.analog });
    chain(b, 370, 84, { src: ['P', '?'], nodes: [['T_{J}', 'below 125 °C']], res: [['θ_{JA}', '62.5 °C/W']], rail: 'air in the box, 40 °C', dx: 150 });
    return b.svg();
  }
  function bareSolvedSvg() {
    const b = F(640, 310, 'Junction temperature of the regulator against the power it dissipates: a straight line from 40 degrees at 0 watts rising 62.5 degrees per watt. It crosses the 125 degree limit at 1.36 watts. At 1.0 watt (0.25 amps) the junction is at 102.5 degrees, inside the limit; at 2.0 watts (0.5 amps) it would be at 165 degrees');
    const C = b.C;
    const T = (p) => 40 + 62.5 * p;
    const P = b.plot({ x: 70, y: 40, w: 530, h: 210, x0: 0, x1: 2.5, y0: 0, y1: 200 });
    b.rect(P.X(0), P.Y(200), 530, P.Y(125) - P.Y(200), { fill: C.bad, c: 'none', w: 0, fop: 0.08 });
    P.frame({ xt: [0, 0.5, 1, 1.5, 2, 2.5], yt: [0, 40, 80, 125, 160, 200], yl: 'junction temperature (°C)', xl: 'power dissipated in the regulator (W)' });
    P.hline(125, { c: C.bad });
    P.text(0, 125, 'limit 125 °C', { a: 'l', sz: 12, c: C.bad, dy: -7, dx: 10 });
    P.hline(40);
    P.text(2.5, 40, 'air at 40 °C', { a: 'r', sz: 11.5, c: C.muted, dy: 15, b: 0 });
    P.curve(T, 0, 2.5, { c: C.analog, w: 2.8 });
    P.text(0.06, 104, 'T_{J} = 40 °C + 62.5 °C/W × P', { a: 'l', sz: 12.5, c: C.analog });
    const pt = (p, c, l1, l2, dx, dy, a) => {
      P.mark(p, T(p), { c });
      P.text(p, T(p), l1, { a, sz: 12.5, c, dx, dy });
      P.text(p, T(p), l2, { a, sz: 11.5, c: C.muted, b: 0, dx, dy: dy + 15 });
    };
    pt(1, C.good, '0.25 A: 1.0 W, 102.5 °C', 'safe, 22 °C of margin', 12, 16, 'l');
    pt(1.36, C.ink, '1.36 W: the most it can take', '', -10, -12, 'r');
    pt(2, C.bad, '0.5 A: 2.0 W, 165 °C', 'needs a heat sink', -12, -20, 'r');
    return b.svg();
  }

  // How big a heat sink for how much power: the formula plotted against the classes of the table.
  function sinkPlotSvg() {
    const b = F(700, 340, 'Largest allowed heat-sink thermal resistance against power, on logarithmic axes, for a junction limit of 125 degrees, air at 50 degrees and 2.5 degrees per watt inside the part and its interface. It falls from 72.5 degrees per watt at 1 watt through 12.5 at 5 watts and 5 at 10 watts to 1.25 at 20 watts, and reaches zero at 30 watts. Bands show clip-on heat sinks at 15 to 30, medium finned ones at 3 to 10 and large ones at 0.5 to 3 degrees per watt');
    const C = b.C;
    const th = (p) => 75 / p - 2.5;
    const P = b.plot({ x: 70, y: 40, w: 420, h: 228, x0: 1, x1: 40, y0: 0.3, y1: 100, logx: true, logy: true });
    const band = (lo, hi, name) => {
      b.rect(P.X(1), P.Y(hi), 420, P.Y(lo) - P.Y(hi), { fill: C.accent, c: 'none', w: 0, fop: 0.09 });
      b.text(P.X(40) + 10, (P.Y(lo) + P.Y(hi)) / 2 - 3, name, { a: 'l', sz: 12.5, c: C.accent });
      b.text(P.X(40) + 10, (P.Y(lo) + P.Y(hi)) / 2 + 13, lo + '–' + hi + ' °C/W', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    };
    band(15, 30, 'clip-on or stamped');
    band(3, 10, 'medium finned extrusion');
    band(0.5, 3, 'large finned extrusion');
    P.frame({ xt: [1, 2, 5, 10, 20, 40], yt: [0.3, 1, 3, 10, 30, 100], yl: 'largest allowed θ_{SA} (°C/W)', xl: 'power to get rid of (W)' });
    P.curve(th, 1, 29.6, { c: C.analog, w: 2.8, n: 400 });
    P.vline(30, { c: C.bad });
    b.text(P.X(30) - 8, P.Y(70), 'above 30 W no heat sink', { sz: 12, c: C.bad, a: 'r' });
    b.text(P.X(30) - 8, P.Y(70) + 15, 'is good enough', { sz: 12, c: C.bad, a: 'r' });
    [[2, 'l', 10, -8], [5, 'l', 10, -8], [10, 'l', 10, -8], [20, 'r', -10, 16]].forEach(([p, a, dx, dy]) => {
      P.mark(p, th(p), { c: C.analog, r: 4 });
      P.text(p, th(p), p + ' W: ' + th(p) + ' °C/W', { a, sz: 12, c: C.ink, dx, dy });
    });
    b.text(70, 328, 'T_{J} ≤ 125 °C, air at 50 °C, θ_{JC} + θ_{CS} = 2.5 °C/W:   θ_{SA} ≤ 75 °C / P − 2.5 °C/W', { a: 'l', sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  // Worked example: a heat sink for a 1 A linear regulator.
  function regSvg() {
    const b = F(700, 210, 'The worked example as given: a linear regulator takes 12 volts in and gives 5 volts at 1 amp, with 5 milliamps of quiescent current. Its thermal circuit: junction, at most 110 degrees, then 5 degrees per watt from junction to case, 0.5 from case to sink through grease, an unknown heat sink, and air at 45 degrees');
    const C = b.C;
    b.rail(26, 70, '12 V in', { dx: 10 });
    b.line(30.5, 70, 76, 70);
    b.block(76, 46, 96, 48, ['regulator'], { sz: 12.5 });
    b.line(172, 70, 232, 70);
    b.rail(236.5, 70, '5 V, 1 A', { dx: -6 });
    b.line(124, 94, 124, 130);
    b.gnd(124, 130);
    b.cur(112, 100, 112, 124);
    b.text(104, 116, '5 mA', { sz: 12, c: C.analog, a: 'r' });
    b.text(130, 186, 'heat P = ?', { sz: 12.5, c: C.analog });
    chain(b, 280, 84, { src: ['P', '?'], nodes: [['T_{J}', '≤ 110 °C'], ['T_{C}', ''], ['T_{S}', '']], res: [['θ_{JC}', '5 °C/W'], ['θ_{CS}', '0.5 °C/W'], ['θ_{SA}', '?']], rail: 'air, up to 45 °C', dx: 96 });
    return b.svg();
  }
  function regSolvedSvg() {
    const b = F(720, 356, 'The temperature budget of the example and its result. The budget of 65 degrees between 110 and 45 degrees divided by 7.06 watts allows 9.21 degrees per watt in all; 5 are used inside the part and 0.5 by the grease, which leaves 3.71 for the heat sink. With a 3 degree per watt heat sink the temperature falls in steps from 105 degrees at the junction to 69.7 at the case, 66.2 at the heat sink and 45 in the air');
    const C = b.C;
    // the budget as a bar: 9.21 °C/W to spend
    b.text(24, 34, 'The budget: (110 °C − 45 °C) / 7.06 W = 9.21 °C/W to spend', { a: 'l', sz: 13.5 });
    const x0 = 24, sc = 672 / 9.21, y = 48, h = 34;
    const seg = (a, w, c, l1, l2, op) => {
      b.rect(x0 + a * sc, y, w * sc, h, { fill: c, c: C.bg, w: 2, fop: op });
      b.text(x0 + (a + w / 2) * sc, y + h + 17, l1, { sz: 12.5, c });
      b.text(x0 + (a + w / 2) * sc, y + h + 32, l2, { sz: 11.5, c: C.muted, b: 0 });
    };
    seg(0, 5, C.ink, 'θ_{JC} = 5 °C/W', 'inside the part: fixed', 0.55);
    seg(5, 0.5, C.analog, 'θ_{CS} = 0.5', 'grease', 0.8);
    seg(5.5, 3.71, C.accent, 'left for the heat sink: θ_{SA} ≤ 3.71 °C/W', 'choose 3 °C/W or less', 0.75);
    // the result as a temperature staircase
    b.text(24, 150, 'With a 3 °C/W heat sink', { a: 'l', sz: 13.5 });
    const P = b.plot({ x: 80, y: 166, w: 610, h: 140, x0: 0, x1: 10, y0: 30, y1: 122 });
    P.frame({ yt: [45, 70, 95, 110], xt: [], fy: (v) => v + ' °C' });
    P.hline(110, { c: C.bad });
    P.text(10, 110, 'your limit, 110 °C', { a: 'r', sz: 11.5, c: C.bad, dy: -6 });
    const T = [105.0, 69.7, 66.2, 45];
    P.path([[0.3, T[0]], [1.9, T[0]], [3.5, T[1]], [5.1, T[1]], [5.6, T[2]], [7.2, T[2]], [8.8, T[3]], [10, T[3]]], { c: C.analog, w: 2.8 });
    P.text(1.1, T[0], 'junction 105 °C', { sz: 12.5, c: C.bad, dy: 18 });
    P.text(4.3, T[1], 'case 69.7 °C', { sz: 12.5, dy: -9 });
    P.text(6.4, T[2], 'heat sink 66.2 °C', { sz: 12.5, dy: -9 });
    P.text(9.4, T[3], 'air 45 °C', { sz: 12.5, dy: -9 });
    P.text(2.9, 90, '−35.3 °C in θ_{JC}', { sz: 12, c: C.analog, a: 'l', dx: 8 });
    P.text(7.9, 52, '−21.2 °C in θ_{SA}', { sz: 12, c: C.analog, a: 'r', dx: -8 });
    b.text(80, 340, 'each drop is 7.06 W times that thermal resistance; the 3.5 °C step across the grease is the small one in the middle', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    return b.svg();
  }

  // Why a thermal interface material helps: the gap between two flat-looking metal faces, much enlarged.
  function gapSvg() {
    const b = F(760, 250, 'Three enlarged views of the joint between a metal tab and a heat sink. Dry: the two rough faces touch only at a few high points and the gaps between them hold air, giving 1 to 1.5 degrees per watt. With a thin film of grease the gaps are filled and the joint has 0.2 to 0.5 degrees per watt. With too much grease the faces no longer touch and the thick layer adds resistance');
    const C = b.C;
    // two rough surfaces from fixed sums of sines, so that the drawing is the same every time
    const rough = (x, ph) => 5 * Math.sin(x * 0.11 + ph) + 3 * Math.sin(x * 0.29 + ph * 2.3) + 2 * Math.sin(x * 0.53 + ph * 1.7);
    const pan = (k, title, gap, fill, l1, l2, c) => {
      const ox = 8 + k * 250, x0 = ox + 16, x1 = ox + 228, ym = 124;
      b.panel(ox, 8, 244, 234, title);
      const top = [], bot = [];
      for (let x = x0; x <= x1; x += 2) {
        top.push([x, ym - gap / 2 + rough(x - ox, 1.3)]);
        bot.push([x, ym + gap / 2 + 9 + rough(x - ox, 4.1) * 0.9]);
      }
      // where the faces would overlap they touch: the lower one gives way
      bot.forEach((p, i) => { if (p[1] < top[i][1]) p[1] = top[i][1]; });
      if (fill) b.poly(top.concat(bot.slice().reverse()), { fill, c: 'none', w: 0, fop: 0.75 });
      b.poly([[x0, 62], [x1, 62]].concat(top.slice().reverse()), { fill: C.copper, c: C.wire, w: 1.3 });
      b.poly(bot.concat([[x1, 186], [x0, 186]]), { fill: C.metal, c: C.wire, w: 1.3 });
      b.text(x0 + 8, 80, 'tab', { a: 'l', sz: 12 });
      b.text(x0 + 8, 178, 'heat sink', { a: 'l', sz: 12 });
      b.text(ox + 122, 210, l1, { sz: 12.5, c });
      b.text(ox + 122, 227, l2, { sz: 11.5, c: C.muted, b: 0 });
      return { top, bot, x0 };
    };
    let g = pan(0, 'Dry joint', 0, null, 'θ_{CS} ≈ 1–1.5 °C/W', 'air in the gaps blocks the rest', C.bad);
    // heat arrows at the contact points only
    let last = -99;
    g.top.forEach((p, i) => {
      if (g.bot[i][1] - p[1] < 0.6 && p[0] - last > 34) { b.heat(p[0], p[1] - 24, p[0], p[1] + 22, { w: 1.6 }); last = p[0]; }
    });
    g = pan(1, 'Thin film of grease', 0, C.analog, 'θ_{CS} ≈ 0.2–0.5 °C/W', 'the gaps conduct too', C.good);
    for (let x = g.x0 + 22; x < g.x0 + 212; x += 36) b.heat(x, 100, x, 150, { w: 1.6 });
    g = pan(2, 'Too much grease', 16, C.analog, 'worse again', 'a thick layer is extra resistance', C.warn);
    for (let x = g.x0 + 40; x < g.x0 + 212; x += 62) b.heat(x, 100, x, 150, { w: 1.6 });
    return b.svg();
  }

  // Exploded side view of a TO-220 part mounted on a heat sink with an insulating pad.
  function mountSvg() {
    const b = F(720, 330, 'Exploded side view of a TO-220 part mounted on a heat sink, from top to bottom along the screw: the screw, an insulating shoulder washer that passes through the hole in the tab, the tab of the part with its plastic body and leads to one side, an insulating pad, the heat sink with its hole, and a washer and nut underneath');
    const C = b.C, cx = 320;
    b.line(cx, 18, cx, 316, { c: C.muted, w: 1.1, dash: '3 5' });
    // screw
    b.rect(cx - 13, 22, 26, 10, { fill: C.metal, c: C.wire, w: 1.4, r: 3 });
    b.rect(cx - 4.5, 32, 9, 36, { fill: C.metal, c: C.wire, w: 1.4 });
    // shoulder washer: a flange and a sleeve
    b.rect(cx - 17, 86, 34, 7, { fill: C.oxide, c: C.wire, w: 1.4 });
    b.rect(cx - 9, 93, 18, 9, { fill: C.oxide, c: C.wire, w: 1.4 });
    b.rect(cx - 4.5, 86, 9, 16, { fill: C.bg, c: C.wire, w: 1 });
    // the part: tab with a hole, body and leads
    b.rect(cx - 30, 124, 60, 11, { fill: C.copper, c: C.wire, w: 1.4 });
    b.rect(cx + 30, 124, 46, 11, { fill: C.copper, c: C.wire, w: 1.4 });
    b.rect(cx - 9, 124, 18, 11, { fill: C.bg, c: C.wire, w: 1 });
    b.rect(cx + 34, 100, 70, 24, { fill: C.ink, c: 'none', w: 0, r: 3, fop: 0.8 });
    b.wire([[cx + 104, 114], [cx + 150, 114], [cx + 150, 150]], { w: 2.6 });
    // insulating pad
    b.rect(cx - 36, 160, 124, 5, { fill: C.analog, c: 'none', w: 0, fop: 0.75 });
    b.rect(cx - 9, 159, 18, 7, { fill: C.bg, c: 'none', w: 0 });
    // heat sink
    b.rect(cx - 150, 190, 330, 22, { fill: C.metal, c: C.wire, w: 1.4 });
    b.rect(cx - 9, 190, 18, 22, { fill: C.bg, c: C.wire, w: 1 });
    for (let x = cx - 142; x <= cx + 160; x += 30) if (Math.abs(x + 6 - cx) > 22) b.rect(x, 212, 12, 44, { fill: C.metal, c: C.wire, w: 1.2 });
    // washer and nut
    b.rect(cx - 15, 270, 30, 5, { fill: C.metal, c: C.wire, w: 1.4 });
    b.rect(cx - 12, 286, 24, 13, { fill: C.metal, c: C.wire, w: 1.4, r: 2 });
    const lab = (x, y, ty, name, sub, left) => {
      const tx = left ? 156 : 528;
      leader(b, x, y, left ? tx + 6 : tx - 6, ty - 4);
      b.text(tx, ty, name, { a: left ? 'r' : 'l', sz: 12.5 });
      if (sub) b.text(tx, ty + 15, sub, { a: left ? 'r' : 'l', sz: 11.5, c: C.muted, b: 0 });
    };
    lab(cx + 13, 27, 30, 'screw', 'firm, but do not bend the tab');
    lab(cx - 17, 90, 84, 'shoulder washer', 'insulates the screw', true);
    lab(cx + 104, 106, 84, 'the part (TO-220)', 'its tab is usually live');
    lab(cx - 30, 130, 136, 'tab', '', true);
    lab(cx + 88, 163, 156, 'insulating pad', 'or a thin film of grease');
    lab(cx + 180, 200, 216, 'heat sink', 'hole deburred, faces clean');
    lab(cx - 15, 280, 284, 'washer and nut', '', true);
    return b.svg();
  }

  // Safe operating area of the 50 W transistor of the derating curve, on logarithmic axes.
  function soaSvg() {
    const b = F(680, 350, 'Safe operating area of a 50 watt transistor on logarithmic axes of collector current against collector-emitter voltage. The area is bounded by the maximum current of 10 amps, by the 50 watt power limit, which is a straight falling line, and by the maximum voltage of 100 volts. A dashed line shows the smaller area left at a case temperature of 100 degrees, where only 20 watts is allowed. The point 10 volts and 3 amps, 30 watts, is inside the area at 25 degrees and outside it at 100 degrees');
    const C = b.C;
    const P = b.plot({ x: 70, y: 40, w: 400, h: 250, x0: 1, x1: 200, y0: 0.1, y1: 20, logx: true, logy: true });
    const IM = 10, VM = 100;
    const area = (pw) => [[1, IM], [pw / IM, IM], [VM, pw / VM], [VM, 0.1], [1, 0.1]];
    P.area(area(50), { c: C.good, op: 0.12 });
    P.frame({ xt: [1, 2, 5, 10, 20, 50, 100, 200], yt: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20], yl: 'collector current I_{C} (A)', xl: 'collector–emitter voltage V_{CE} (V)' });
    P.path([[1, IM], [5, IM], [VM, 0.5], [VM, 0.1]], { c: C.analog, w: 2.8 });
    P.path([[2, IM], [VM, 0.2]], { c: C.accent, w: 2.2, dash: '6 4' });
    P.text(1.15, IM, 'current limit 10 A', { a: 'l', sz: 12, c: C.ink, dy: -7 });
    P.text(30, 50 / 30, 'P = 50 W, case at 25 °C', { a: 'l', sz: 12.5, c: C.analog, dx: 12, dy: -6 });
    P.text(6, 20 / 6, '20 W', { a: 'r', sz: 12.5, c: C.accent, dx: -8, dy: 10 });
    P.text(6, 20 / 6, 'case at 100 °C', { a: 'r', sz: 11.5, c: C.muted, dx: -8, dy: 25, b: 0 });
    P.text(VM, 0.14, 'voltage limit 100 V', { a: 'r', sz: 12, c: C.ink, dx: -8 });
    P.text(2.2, 0.3, 'safe operating area', { a: 'l', sz: 13, c: C.good });
    P.mark(10, 3, { c: C.ink, r: 4.5 });
    b.line(P.X(10) + 4, P.Y(3) - 4, P.X(17), P.Y(7.2), { c: C.muted, w: 1.1 });
    P.text(17, 7.6, '10 V × 3 A = 30 W', { a: 'l', sz: 12, dx: 2 });
    const x = 492;
    b.lines(x, 70, ['On these axes a constant', 'power is a straight line:', 'ten times the voltage,', 'a tenth of the current.'], { a: 'l', sz: 12, c: C.ink, b: 0, lh: 16 });
    b.lines(x, 160, ['The marked point is safe', 'with a cool case, but', 'outside the area once', 'the case is at 100 °C.'], { a: 'l', sz: 12, c: C.ink, b: 0, lh: 16 });
    b.lines(x, 250, ['Real datasheets cut the', 'corner at high voltage', 'further and add wider', 'areas for short pulses.'], { a: 'l', sz: 11.5, c: C.muted, b: 0, lh: 15 });
    return b.svg();
  }

  // A heat sink warming up: the thermal RC circuit and its exponential.
  function warmSvg() {
    const b = F(740, 300, 'A 100 gram aluminum heat sink of 2.5 degrees per watt and 90 joules per degree, heated by a steady 10 watts. Its thermal circuit is a heat source feeding a heat capacity in parallel with the thermal resistance to the air. Its temperature rise follows an exponential toward 25 degrees with a time constant of 225 seconds: 5.9 degrees after one minute, 15.8 degrees after 3.75 minutes and 24.8 degrees after 18.75 minutes');
    const C = b.C;
    b.panel(8, 8, 312, 284, 'Thermal circuit');
    const y = 96, yR = 216;
    b.isrc(46, yR, 46, y, { c: C.analog });
    two(b, 68, 150, 'P', '10 W', { a: 'l', c: C.analog, vc: C.analog });
    b.wire([[46, y], [240, y]]);
    b.cap(142, y, 142, yR, { c: C.accent, lead: C.wire });
    two(b, 160, 150, 'C_{th}', '90 J/°C', { a: 'l', c: C.accent, vc: C.accent });
    b.res(240, y, 240, yR, { c: C.accent, len: 46 });
    two(b, 256, 150, 'θ_{SA}', '2.5 °C/W', { a: 'l', c: C.accent, vc: C.accent });
    b.dot(142, y);
    b.dot(142, yR);
    b.text(142, y - 14, 'heat sink temperature T_{S}', { sz: 12.5 });
    b.line(30, yR, 256, yR, { w: 3 });
    b.text(256, yR + 19, 'ambient air', { a: 'r', sz: 12.5 });
    b.text(160, 268, 'τ = 2.5 °C/W × 90 J/°C = 225 s', { sz: 12.5, c: C.accent });
    b.panel(328, 8, 404, 284, 'Rise above the air, 10 W switched on at 0');
    const rise = (m) => 25 * (1 - Math.exp((-m * 60) / 225));
    const P = b.plot({ x: 372, y: 66, w: 344, h: 176, x0: 0, x1: 20, y0: 0, y1: 30 });
    P.frame({ xt: [0, 5, 10, 15, 20], yt: [0, 5, 10, 15, 20, 25, 30], yl: '°C', xl: 'time (minutes)' });
    P.hline(25);
    P.text(20, 25, 'final: 10 W × 2.5 °C/W = 25 °C', { a: 'r', sz: 12, c: C.muted, dy: -7 });
    P.curve(rise, 0, 20, { c: C.analog, w: 2.8 });
    const pt = (m, l1, l2, c) => {
      P.mark(m, rise(m), { c, r: 4.5 });
      P.text(m, rise(m), l1, { a: 'l', sz: 12, c, dx: 10, dy: 5 });
      P.text(m, rise(m), l2, { a: 'l', sz: 11.5, c: C.muted, b: 0, dx: 10, dy: 20 });
    };
    pt(1, 'after 1 minute: 5.9 °C', 'feels fine, but only 23 % there', C.bad);
    pt(3.75, 'after 225 s (one τ): 15.8 °C, 63 %', '', C.accent);
    P.mark(18.75, rise(18.75), { c: C.good, r: 4.5 });
    P.text(18.75, rise(18.75), 'after 5τ ≈ 19 min: settled', { a: 'r', sz: 12, c: C.good, dx: -4, dy: 20 });
    return b.svg();
  }

  // Transient thermal impedance of the 50 W transistor (θJC = 2.5 °C/W) for a single pulse.
  function zthSvg() {
    const b = F(720, 330, 'Transient thermal impedance from junction to case against the length of a single power pulse, on logarithmic axes, for a transistor whose steady junction-to-case thermal resistance is 2.5 degrees per watt. For a 100 microsecond pulse it is 0.13 degrees per watt, for 1 millisecond 0.5, for 10 milliseconds 1.3, and it levels off at 2.5 for pulses longer than about 0.2 seconds');
    const C = b.C;
    // three layers (die, die attach, tab), each a thermal resistance with its own time constant
    const R = [0.25, 0.75, 1.5], tau = [0.2e-3, 3e-3, 40e-3];
    const Z = (t) => R.reduce((a, r, i) => a + r * (1 - Math.exp(-t / tau[i])), 0);
    const P = b.plot({ x: 70, y: 40, w: 420, h: 230, x0: 1e-5, x1: 1, y0: 0.01, y1: 5, logx: true, logy: true });
    const nm = { '0.00001': '10 µs', '0.0001': '100 µs', '0.001': '1 ms', '0.01': '10 ms', '0.1': '0.1 s', '1': '1 s' };
    P.frame({ xt: [1e-5, 1e-4, 1e-3, 1e-2, 0.1, 1], yt: [0.01, 0.03, 0.1, 0.3, 1, 2.5], fx: (v) => nm[String(v)], yl: 'Z_{th(JC)} for one pulse (°C/W)', xl: 'length of the pulse' });
    P.hline(2.5);
    P.text(1e-5, 2.5, 'steady θ_{JC} = 2.5 °C/W', { a: 'l', sz: 12, c: C.muted, dx: 8, dy: -7 });
    P.curve(Z, 1e-5, 1, { c: C.analog, w: 2.8 });
    [[1e-4, 'r', -10, -8], [1e-3, 'r', -10, -8], [1e-2, 'l', 10, 14]].forEach(([t, a, dx, dy]) => {
      P.mark(t, Z(t), { c: C.analog, r: 4 });
      P.text(t, Z(t), Z(t).toFixed(t < 5e-4 ? 2 : 1) + ' °C/W', { a, sz: 12, dx, dy });
    });
    const x = 512;
    b.text(x, 66, 'A 200 W pulse', { a: 'l', sz: 13 });
    b.lines(x, 90, ['for 1 ms: the junction', 'rises 200 × 0.5 = 100 °C'], { a: 'l', sz: 12, c: C.good, lh: 16 });
    b.lines(x, 134, ['for 10 ms: 200 × 1.3', '= 260 °C: too much'], { a: 'l', sz: 12, c: C.bad, lh: 16 });
    b.lines(x, 178, ['steadily: 200 × 2.5', '= 500 °C: impossible'], { a: 'l', sz: 12, c: C.bad, lh: 16 });
    b.lines(x, 232, ['A short pulse heats only', 'the die; a long one has', 'to push its heat through', 'the whole package.'], { a: 'l', sz: 11.5, c: C.muted, b: 0, lh: 15 });
    return b.svg();
  }

  // A surface-mount power part cooled by the board: copper pad, thermal vias and a copper plane.
  function pcbSvg() {
    const b = F(720, 270, 'Cross-section of a surface-mount power transistor soldered by its metal tab to a copper pad on a circuit board. A row of plated holes, thermal vias, under the tab carries the heat down through the board to a copper plane on the other side; heat spreads sideways in both copper layers and leaves into the air from the top and the bottom');
    const C = b.C;
    const yT = 120, yB = 176;
    b.rect(40, yT, 440, yB - yT, { fill: C.oxide, c: C.wire, w: 1.2, fop: 0.6 });
    b.rect(110, yT - 7, 300, 7, { fill: C.copper, c: C.wire, w: 1.2 });
    b.rect(60, yB, 400, 7, { fill: C.copper, c: C.wire, w: 1.2 });
    for (let x = 196; x <= 316; x += 24) b.rect(x, yT, 9, yB - yT, { fill: C.copper, c: C.wire, w: 1 });
    // the part: tab, die, body, a lead
    b.rect(180, yT - 16, 150, 9, { fill: C.metal, c: C.wire, w: 1.2 });
    b.rect(196, yT - 54, 118, 38, { fill: C.ink, c: 'none', w: 0, r: 3, fop: 0.8 });
    b.rect(232, yT - 27, 46, 11, { fill: C.bad, c: 'none', w: 0 });
    b.wire([[196, yT - 36], [150, yT - 36], [150, yT - 7]], { w: 2.6 });
    [212.5, 260.5, 308.5].forEach((x) => b.heat(x, yT + 4, x, yB - 2, { w: 1.6 }));
    [90, 256, 430].forEach((x) => b.heat(x, yB + 14, x, yB + 46, { w: 1.6 }));
    [360, 396].forEach((x) => b.heat(x, yT - 12, x, yT - 44, { w: 1.6 }));
    const lab = (x, y, ty, name, sub) => {
      leader(b, x, y, 500, ty - 4);
      b.text(508, ty, name, { a: 'l', sz: 12.5 });
      if (sub) b.text(508, ty + 15, sub, { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    };
    lab(314, yT - 40, 52, 'power part (DPAK)', 'the die sits on a metal tab');
    lab(410, yT - 4, 98, 'top copper pad', 'as large as the layout allows');
    lab(325, yT + 28, 144, 'thermal vias', 'copper paths through the board');
    lab(480, yT + 44, 190, 'board material (FR-4)', 'a poor conductor of heat');
    lab(460, yB + 4, 236, 'copper plane underneath', 'spreads the heat into the air');
    return b.svg();
  }

  // Worked example: conduction loss of a MOSFET switch.
  function fetSvg() {
    const b = F(600, 230, 'The worked example as given: a MOSFET switch carries a steady 10 amps through a load. Its on-resistance is 8 milliohms at 25 degrees and about 1.6 times that when hot; on its board copper the junction-to-ambient thermal resistance is 40 degrees per watt and the air is at 40 degrees');
    const C = b.C, cx = 150;
    b.line(cx - 14, 30, cx + 14, 30, { w: 2.4 });
    b.text(cx - 20, 34, '+V', { sz: 12.5, c: C.pos, a: 'r' });
    b.line(cx, 30, cx, 46);
    b.block(cx - 34, 46, 68, 34, ['load'], { sz: 12.5 });
    const m = b.mos(cx - 20, 138);
    b.line(cx, 80, m.d[0], m.d[1]);
    b.line(m.s[0], m.s[1], cx, 190);
    b.gnd(cx, 190);
    b.cur(cx + 16, 86, cx + 16, 112);
    b.text(cx + 26, 104, '10 A', { sz: 12.5, c: C.analog, a: 'l' });
    b.text(m.g[0] - 4, m.g[1] - 8, 'on', { sz: 12, c: C.good, a: 'r' });
    b.lines(cx + 44, 136, ['R_{DS(on)} = 8 mΩ at 25 °C,', '1.6 times that when hot'], { a: 'l', sz: 12.5, lh: 17 });
    chain(b, 326, 96, { src: ['P', '?'], nodes: [['T_{J}', '?']], res: [['θ_{JA}', '40 °C/W']], rail: 'air at 40 °C', dx: 140 });
    return b.svg();
  }
  function fetSolvedSvg() {
    const b = F(640, 220, 'Junction temperature of the MOSFET worked out two ways, as bars starting at the 40 degree air temperature. With the hot on-resistance of 12.8 milliohms the loss is 1.28 watts and the junction reaches 91 degrees. With the 25 degree value of 8 milliohms the loss would be 0.8 watts and the junction 72 degrees, an optimistic answer. Both are below the 150 degree limit');
    const C = b.C;
    const P = b.plot({ x: 236, y: 44, w: 380, h: 120, x0: 0, x1: 160, y0: 0, y1: 2 });
    P.frame({ xt: [0, 40, 80, 120, 150], yt: [], xl: 'junction temperature (°C)' });
    P.vline(150, { c: C.bad });
    P.text(150, 2, 'limit 150 °C', { a: 'r', sz: 11.5, c: C.bad, dx: -6, dy: 12 });
    P.vline(40);
    P.text(40, 2, 'air 40 °C', { a: 'r', sz: 11.5, c: C.muted, dx: -6, dy: 12, b: 0 });
    const bar = (yv, tj, c, l1, l2, res) => {
      b.rect(P.X(40), P.Y(yv) - 13, P.X(tj) - P.X(40), 26, { fill: c, c: 'none', w: 0, fop: 0.75, r: 3 });
      b.text(P.X(tj) + 8, P.Y(yv) + 4.5, res, { a: 'l', sz: 13, c });
      b.text(222, P.Y(yv) - 2, l1, { a: 'r', sz: 12.5 });
      b.text(222, P.Y(yv) + 13, l2, { a: 'r', sz: 11.5, c: C.muted, b: 0 });
    };
    bar(1.35, 91.2, C.analog, 'hot, 12.8 mΩ: P = 1.28 W', '40 °C + 1.28 W × 40 °C/W', '91 °C');
    bar(0.5, 72, C.muted, 'at 25 °C, 8 mΩ: P = 0.8 W', '40 °C + 0.8 W × 40 °C/W', '72 °C: too optimistic');
    return b.svg();
  }

  // Where the power goes: the linear regulator and the buck converter of the comparison, to scale.
  function flowSvg() {
    const b = F(720, 220, 'Power drawn to scale for two ways of making 3.3 volts at 0.8 amps from 12 volts. The linear regulator takes 9.6 watts in, delivers 2.64 watts to the load and turns 6.96 watts into heat. A 90 percent efficient buck converter takes 2.93 watts in, delivers the same 2.64 watts and loses only 0.29 watts as heat');
    const C = b.C, x0 = 150, sc = 56;
    const row = (y, name, sub, out, loss, lossTxt) => {
      b.text(x0 - 14, y + 16, name, { a: 'r', sz: 13 });
      b.text(x0 - 14, y + 32, sub, { a: 'r', sz: 11.5, c: C.muted, b: 0 });
      b.rect(x0, y, out * sc, 40, { fill: C.good, c: C.bg, w: 2, fop: 0.75 });
      b.rect(x0 + out * sc, y, loss * sc, 40, { fill: C.bad, c: C.bg, w: 2, fop: 0.75 });
      b.text(x0 + (out * sc) / 2, y + 25, 'load ' + out + ' W', { sz: 12.5, c: C.ink });
      if (loss * sc > 120) b.text(x0 + (out + loss / 2) * sc, y + 25, lossTxt, { sz: 12.5, c: C.ink });
      else b.text(x0 + (out + loss) * sc + 10, y + 25, lossTxt, { a: 'l', sz: 12.5, c: C.bad });
      b.text(x0, y - 8, 'input ' + (out + loss).toFixed(2).replace(/0$/, '') + ' W', { a: 'l', sz: 12, c: C.muted, b: 0 });
    };
    row(40, 'Linear regulator', 'efficiency 27.5 %', 2.64, 6.96, 'heat 6.96 W');
    row(130, 'Buck converter', 'efficiency 90 %', 2.64, 0.29, 'heat 0.29 W');
    b.text(x0, 204, 'same load: 3.3 V at 0.8 A from 12 V, drawn to the same scale', { a: 'l', sz: 11.5, c: C.muted, b: 0 });
    return b.svg();
  }

  // Power derating curve of a 50 W transistor (rated at a case temperature of 25 °C, T_J(max) = 150 °C).
  function deratingSvg() {
    const x0 = 70, x1 = 520, y0 = 196, y1 = 30;
    const X = (t) => x0 + (t / 175) * (x1 - x0);
    const Y = (p) => y0 - (p / 60) * (y0 - y1);
    let b = '';
    for (let t = 0; t <= 175; t += 25) b += S.L(X(t), y0, X(t), y1, { color: 'var(--c-grid)', w: 1 }) + S.t(X(t), y0 + 18, String(t), { size: 11.5, weight: 500, color: MUTED });
    for (let p = 0; p <= 60; p += 10) b += S.L(x0, Y(p), x1, Y(p), { color: 'var(--c-grid)', w: 1 }) + S.t(x0 - 8, Y(p) + 4, String(p), { size: 11.5, anchor: 'end', weight: 500, color: MUTED });
    b += S.L(x0, y0, x1, y0, { color: 'var(--c-ink)', w: 1.6 }) + S.L(x0, y0, x0, y1, { color: 'var(--c-ink)', w: 1.6 });
    b += S.t((x0 + x1) / 2, y0 + 38, 'case temperature T_{C} (°C)', { size: 12.5 });
    b += '<g transform="translate(22 ' + (y0 + y1) / 2 + ') rotate(-90)">' + S.t(0, 0, 'allowed dissipation (W)', { size: 12.5 }) + '</g>';
    b += S.W([[X(0), Y(50)], [X(25), Y(50)], [X(150), Y(0)]], { color: ACC, w: 3 });
    b += S.L(X(100), y0, X(100), Y(20), { color: MUTED, w: 1.4, dash: '4 4' }) + S.L(x0, Y(20), X(100), Y(20), { color: MUTED, w: 1.4, dash: '4 4' }) + S.dot(X(100), Y(20), 4.5, HOT);
    b += S.t(X(100) + 10, Y(20) - 8, '20 W at 100 °C', { size: 12, anchor: 'start', color: HOT });
    b += S.t(X(92), Y(44), 'slope = −1/θ_{JC} = −0.4 W/°C', { size: 12, anchor: 'start', color: ACC });
    b += S.t(X(150) + 4, Y(0) - 10, 'T_{J(max)}', { size: 11.5, anchor: 'start', color: MUTED });
    return S.svg(560, 250, b, 'Power derating curve: a transistor rated 50 W keeps that rating up to a case temperature of 25 °C, then the allowed power falls in a straight line to zero at 150 °C; at 100 °C only 20 W is allowed');
  }

  EL.lesson({
    id: 'thermal-design',
    subcategory: 'practical',
    title: 'Heat, thermal resistance and heat sinks',
    summary: 'Treat heat like current and temperature like voltage: thermal resistances in series give the junction temperature, which tells you whether a part needs a heat sink, which one, and when it is time to switch to a more efficient circuit.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Draw the thermal circuit of a power device and calculate its junction temperature from the power and the thermal resistances',
      'Choose a heat sink by working back from the maximum junction temperature to the largest allowed $\\theta_{SA}$',
      'Read a power derating curve and explain thermal time constants',
      'Use PCB copper, interface materials and airflow sensibly, and recognize when a linear design wastes too much power',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 2, Theory (2.7 Heat and Power, 2.8 Thermal Heat Conduction and Thermal Resistance, 2.8.1 Importance of Heat Production)' },
      { book: 'scherz', where: 'Chapter 7, Hands-on Electronics (7.2.6 Special Pieces of Hardware Used in Circuit Construction, 7.2.9 Enclosing the Circuit)' },
      { book: 'scherz', where: 'Chapter 11, Voltage Regulators and Power Supplies (11.1.3 Regulator Specifications)' },
      { book: 'terrell', where: 'Appendix 10, Thermal Calculations for Transistors' },
      { book: 'floyd', where: 'Chapter 15, Diodes and Applications (15–5 Power Supplies: IC regulators and heat sinking)' },
    ],
    tags: ['heat sink', 'thermal resistance', 'junction temperature', 'derating', 'thermal interface material', 'thermal time constant', 'linear regulator', 'power dissipation'],
    blocks: [
      { type: 'text', md:
        'Every part that carries current and drops voltage turns power into heat: $P = VI$ watts, every second, for as long as it runs. A [[linear regulator]] dropping 7 V at 1 A makes 7 W of heat — as much as a night-light bulb, which is too hot to hold. That heat has to get out of a speck of silicon a few millimeters across, and on its way it meets resistance. If it cannot escape fast enough, the silicon gets hotter until it fails.\n\n' +
        'The good news is that heat flow behaves almost exactly like current in a circuit. Power is the current, temperature difference is the voltage, and every layer the heat crosses has a **thermal resistance** in degrees per watt. Once you see it that way, choosing a [[heat sink]] is an Ohm’s-law problem.' },
      { type: 'figure', svg: stackSvg(), caption: 'Where the heat goes. It is made in the silicon die (the junction), crosses into the metal tab (the case), through a thin interface layer into the heat sink, and finally from the fins into the air. Each crossing needs a temperature difference to push the heat along.' },

      { type: 'text', md: '## The thermal circuit' },
      { type: 'text', md:
        'A [[thermal resistance]] θ (theta) says how many degrees of temperature difference it takes to push one watt through a layer: 2 °C/W means a 10 W flow needs a 20 °C difference. Layers in series add, just like resistors. The hottest point is the junction, and its temperature is what the datasheet limits — typically $T_{J(max)}$ = 150 °C for silicon power parts, 125 °C for many ICs.' },
      { type: 'figure', svg: circuitSvg(), caption: 'The same path as a circuit, with numbers. The heat source is a current source of P watts and the bottom rail sits at the air temperature; every node is hotter than the rail by P times the thermal resistance between them. On the right, the electrical circuit that gives the same numbers in volts.' },
      { type: 'formula', tex: 'T_J = T_A + P\\,(\\theta_{JC} + \\theta_{CS} + \\theta_{SA}) = T_A + P\\,\\theta_{JA}', caption: 'Junction temperature: thermal “Ohm’s law”', where: [
        ['T_J', 'junction temperature (°C)'],
        ['T_A', 'ambient temperature: the air around the heat sink, inside the box if it is enclosed (°C)'],
        ['P', 'power dissipated in the part (W)'],
        ['\\theta_{JC}', 'junction-to-case thermal resistance, fixed by the part and its package (°C/W)'],
        ['\\theta_{CS}', 'case-to-sink thermal resistance of the interface: grease, pad or washer (°C/W)'],
        ['\\theta_{SA}', 'sink-to-ambient thermal resistance of the heat sink (°C/W)'],
        ['\\theta_{JA}', 'total junction-to-ambient thermal resistance (°C/W)'],
      ] },
      { type: 'table', head: ['Electrical circuit', 'Thermal circuit'], rows: [
        ['Current $I$ (A)', 'Heat flow $P$ (W)'],
        ['Voltage difference $V$ (V)', 'Temperature difference $\\Delta T$ (°C)'],
        ['Resistance $R = V/I$ (Ω)', 'Thermal resistance $\\theta = \\Delta T/P$ (°C/W)'],
        ['Resistors in series add', 'Layers in series add: $\\theta_{JA} = \\theta_{JC} + \\theta_{CS} + \\theta_{SA}$'],
        ['Ground (0 V)', 'Ambient air at $T_A$'],
        ['Capacitance $C$ (F), time constant $RC$', 'Heat capacity $C_{th}$ (J/°C), time constant $\\theta C_{th}$'],
      ], caption: 'The analogy that makes thermal design easy.' },
      { type: 'sim', id: 'thermal-circuit', caption: 'The thermal circuit of a power transistor dissipating P watts. Choose the heat sink, the interface material and the air temperature, and add a fan. The bars show each temperature climbing toward its steady value; the junction must stay below 150 °C. The default 15 W with a small heat sink is too hot: find two different fixes.' },
      { type: 'text', md:
        'Where do the numbers come from? $\\theta_{JC}$ is on the part’s datasheet; you cannot change it. Datasheets also give $\\theta_{JA}$ for the part alone in still air (or on a stated area of PCB copper); use it when there is no heat sink. $\\theta_{CS}$ depends on how the part is mounted, and $\\theta_{SA}$ comes from the heat-sink maker’s catalog — usually quoted for natural convection with the fins vertical. The values below are typical; always use the real datasheet figures for a design.' },
      { type: 'table', head: ['Item', 'Typical thermal resistance'], rows: [
        ['Small plastic part (TO-92, SOT-23), no heat sink', '$\\theta_{JA}$ ≈ 150–350 °C/W'],
        ['TO-220 part, no heat sink, still air', '$\\theta_{JA}$ ≈ 50–70 °C/W'],
        ['TO-220 or TO-247 power part, junction to case', '$\\theta_{JC}$ ≈ 0.5–5 °C/W'],
        ['Bare metal-to-metal contact, no grease', '$\\theta_{CS}$ ≈ 1–1.5 °C/W'],
        ['Thin layer of thermal grease', '$\\theta_{CS}$ ≈ 0.2–0.5 °C/W'],
        ['Insulating pad or mica washer (with grease)', '$\\theta_{CS}$ ≈ 0.4–2 °C/W'],
        ['Clip-on or small stamped heat sink', '$\\theta_{SA}$ ≈ 15–30 °C/W'],
        ['Medium finned extrusion (palm-sized)', '$\\theta_{SA}$ ≈ 3–10 °C/W'],
        ['Large finned extrusion', '$\\theta_{SA}$ ≈ 0.5–3 °C/W; a fan can halve it'],
      ], caption: 'Rough sizes, to build intuition. Real values depend on the exact product, its orientation and the airflow.' },

      { type: 'example', title: 'Does a regulator need a heat sink?', problem: 'A regulator in a TO-220 package has $\\theta_{JA}$ = 62.5 °C/W with no heat sink and must keep its junction below 125 °C. The air inside the box can reach 40 °C. (a) What is the most power it can dissipate without a heat sink? (b) Is a 9 V → 5 V regulator safe at 0.25 A? At 0.5 A?',
        figure: { svg: bareSvg(), caption: 'The regulator and its thermal circuit: with no heat sink there is a single thermal resistance, from the junction straight to the air.' },
        solved: { svg: bareSolvedSvg(), caption: 'Every watt raises the junction by 62.5 °C above the 40 °C air. The line crosses the 125 °C limit at 1.36 W: the 0.25 A load stays under it, the 0.5 A load lands 40 °C above it.' },
        steps: [
        'Allowed temperature rise: $125 - 40 = 85$ °C.',
        'Largest power: $P_{max} = 85/62.5$ = **1.36 W**.',
        'At 0.25 A: $P = (9 - 5) \\times 0.25 = 1.0$ W, so $T_J = 40 + 1.0 \\times 62.5 = 102.5$ °C. Below the limit, but only 22 °C of margin.',
        'At 0.5 A: $P$ = 2.0 W and $T_J = 40 + 2.0 \\times 62.5 = 165$ °C. Far too hot: the regulator would go into thermal shutdown (or fail, for a part without it). A heat sink is needed.',
      ], answer: '1.36 W without a heat sink: fine at 0.25 A (about 103 °C), too hot at 0.5 A (about 165 °C)' },

      { type: 'text', md: '## Choosing a heat sink' },
      { type: 'text', md:
        'Work backward. Decide the highest junction temperature you will accept — leave a margin below $T_{J(max)}$, because parts that run cooler last longer — and the highest ambient temperature the equipment will see. The difference divided by the power is the total thermal resistance you can afford. Subtract the parts you cannot change ($\\theta_{JC}$) and the interface ($\\theta_{CS}$); what is left is the largest $\\theta_{SA}$ the heat sink may have. Pick a heat sink with a **smaller** value.' },
      { type: 'formula', tex: '\\theta_{SA} \\le \\frac{T_{J} - T_{A(max)}}{P} - \\theta_{JC} - \\theta_{CS}', caption: 'The largest heat-sink thermal resistance you can use', where: [
        ['T_{J}', 'the highest junction temperature you will accept, below $T_{J(max)}$ (°C)'],
        ['T_{A(max)}', 'the hottest the surrounding air will get (°C)'],
        ['P', 'worst-case power dissipation (W)'],
        ['\\theta_{JC}, \\theta_{CS}', 'junction-to-case and case-to-sink thermal resistances (°C/W)'],
      ] },
      { type: 'figure', svg: sinkPlotSvg(), caption: 'The formula plotted for one part (2.5 °C/W inside it and its interface, a 75 °C budget). A few watts need only a clip-on heat sink; 10 W already needs a palm-sized extrusion; near 30 W the part’s own thermal resistance uses up the whole budget and no heat sink is good enough.' },
      { type: 'example', title: 'A heat sink for a 1 A linear regulator', problem: 'A linear regulator makes 5 V at 1 A from a 12 V input, and its own quiescent current is 5 mA. The datasheet gives $\\theta_{JC}$ = 5 °C/W. It is mounted with thermal grease ($\\theta_{CS}$ ≈ 0.5 °C/W), the air can reach 45 °C, and you want the junction no hotter than 110 °C. What heat sink do you need?',
        figure: { svg: regSvg(), caption: 'The regulator and its thermal circuit, with what is known. The power and the heat sink are to be found.' },
        solved: { svg: regSolvedSvg(), caption: 'Top: the 9.21 °C/W the budget allows, shared out; more than half is used up inside the part. Bottom: the temperatures with a 3 °C/W heat sink. The largest drop is from junction to case, which no heat sink can change.' },
        steps: [
        'Power: $P = (V_{in} - V_{out})I_{out} + V_{in}I_Q = (12 - 5) \\times 1 + 12 \\times 0.005 = 7.06$ W. The quiescent part is small but free to include.',
        'Total allowed: $(110 - 45)/7.06 = 9.21$ °C/W.',
        'Subtract the fixed parts: $\\theta_{SA} \\le 9.21 - 5 - 0.5 = 3.71$ °C/W.',
        'Choose a heat sink rated **3 °C/W or less**. Check: $T_J = 45 + 7.06 \\times (5 + 0.5 + 3) = 105$ °C. ✓',
      ], answer: 'A heat sink with $\\theta_{SA}$ below about 3.7 °C/W; a 3 °C/W part gives $T_J$ ≈ 105 °C' },
      { type: 'keys', calc: [{ expr: '(12-5)*1+12*0.005', label: 'Power $P$', store: 'A', unit: 'W' }, { expr: '(110-45)/A-5-0.5', label: 'Largest $\\theta_{SA}$' }], unit: '°C/W', title: 'Largest heat-sink rating for the 1 A regulator', caption: 'Store the power in memory A, then work back from the temperature budget.' },
      { type: 'check', question: { type: 'numeric', q: 'A MOSFET dissipates 3 W. It has $\\theta_{JC}$ = 1.2 °C/W, sits on a 6 °C/W heat sink through a pad of 0.5 °C/W, and the air is at 35 °C. What is its junction temperature?', answer: 58.1, unit: '°C', tolerance: 0.01, calc: '35+3*(1.2+0.5+6)', hint: 'Add the three thermal resistances, multiply by the power, add the ambient temperature.', explain: '$\\theta_{JA} = 1.2 + 0.5 + 6 = 7.7$ °C/W, so $T_J = 35 + 3 \\times 7.7 = 58.1$ °C — a comfortable margin.' } },
      { type: 'sim', id: 'regulator-heatsink-bench', caption: 'A 5 V linear regulator on the bench. Set the input voltage, the load current and the air temperature, then pick a heat sink and interface. The readouts give the power, the steady junction temperature and the largest $\\theta_{SA}$ that keeps the junction at or below 125 °C. Starve it of cooling and it hits its 160 °C thermal shutdown and cycles on and off.' },
      { type: 'callout', kind: 'safety', title: 'Hot and possibly energized', md:
        '- Heat sinks and the tabs of power parts often run at 60–100 °C, hot enough to burn. Let them cool before touching.\n- The metal tab of most power devices is connected to one of its terminals (the drain, collector or output). A heat sink bolted straight onto it is at that voltage. Use an insulating pad or washer and an insulating shoulder washer under the screw when the sink is shared or touchable, and check the isolation with a meter before power-up.\n- In line-powered equipment a heat sink can be at a dangerous voltage. Do not work on line-powered equipment unless you are trained and it is isolated from the AC line.' },

      { type: 'text', md: '## Interface materials and mounting' },
      { type: 'text', md:
        'Two flat metal faces pressed together touch only at their high points; the gaps hold air, which conducts heat poorly. A [[thermal interface material]] fills those gaps. A thin smear of thermal grease (just enough to cover, squeezed out to a film) cuts $\\theta_{CS}$ by a factor of two or three. Where the tab must be insulated, use a silicone pad, or a mica or polyimide washer with grease on both sides. More grease is not better: a thick layer adds resistance instead of removing it.\n\n' +
        'The heat sink only reaches its catalog rating if air can move past it. Mount it with the fins vertical so warm air rises out between them, leave space above and below, and keep it away from other hot parts. In a closed box the “ambient” is the air inside, which may be 15–25 °C warmer than the room — this trips up many designs. Above roughly 10 W in a small box, plan for ventilation slots or a fan.' },
      { type: 'figure', svg: gapSvg(), caption: 'The joint between tab and heat sink, greatly enlarged. Dry, the heat can cross only where the metal touches; a thin film of grease lets it cross everywhere; a thick layer pushes the faces apart and makes things worse again.' },
      { type: 'steps', title: 'Mounting a TO-220 part on a heat sink', items: [
        { title: 'Prepare', md: 'Check the hole positions, remove burrs from the heat-sink hole, and wipe both faces clean.' },
        { title: 'Interface', md: 'Spread a very thin film of grease, or place the insulating pad (with grease if it is mica).' },
        { title: 'Fix', md: 'Use the screw, an insulating shoulder washer if the tab must be isolated, and a flat washer. Tighten firmly but not so hard that the tab bends.' },
        { title: 'Check', md: 'Measure the resistance between tab and heat sink if they should be insulated, then run the circuit at full load and check the temperature with a thermometer or thermocouple after it has settled.' },
      ] },
      { type: 'figure', svg: mountSvg(), caption: 'The parts in the order they go together when the tab must be insulated from the heat sink. The pad insulates the tab’s face and the shoulder washer keeps the screw from bridging it; without them the heat sink is connected to the tab.' },

      { type: 'text', md: '## Derating and reliability' },
      { type: 'text', md:
        'A power transistor sold as “50 W” can only dissipate that much if its case is held at 25 °C — which would need an infinite heat sink. Datasheets show this with a **[[derating]] curve**: full power up to 25 °C, then a straight line down to zero at $T_{J(max)}$. The slope is $1/\\theta_{JC}$, the “derating factor” in W/°C. Resistors, capacitors and fuses have derating curves too: a resistor’s power rating typically holds only up to about 70 °C of ambient.' },
      { type: 'figure', svg: deratingSvg(), caption: 'Derating curve of a 50 W transistor with $T_{J(max)}$ = 150 °C. Its $\\theta_{JC}$ is $(150 - 25)/50 = 2.5$ °C/W. With the case at 100 °C it may dissipate only $(150 - 100)/2.5 = 20$ W.' },
      { type: 'formula', tex: 'P_{max}(T_C) = \\frac{T_{J(max)} - T_C}{\\theta_{JC}}', caption: 'Allowed power at a given case temperature (above 25 °C)', where: [
        ['P_{max}', 'largest allowed dissipation (W)'],
        ['T_{J(max)}', 'maximum junction temperature from the datasheet (°C)'],
        ['T_C', 'case temperature (°C)'],
        ['\\theta_{JC}', 'junction-to-case thermal resistance (°C/W)'],
      ] },
      { type: 'text', md: 'Datasheets of power transistors draw the same limit a second way, as current against voltage on logarithmic axes. Together with the part’s maximum current and maximum voltage, the power limit then encloses its **safe operating area** (SOA): every combination of voltage and current the part survives.' },
      { type: 'figure', svg: soaSvg(), caption: 'Safe operating area of the same 50 W transistor. The power limit is the sloping edge; derating moves it inward as the case warms, so a load that is safe on a cold part can be outside the area on a hot one.' },
      { type: 'callout', kind: 'tip', title: 'Leave margin', md: 'Heat ages parts. A common rule of thumb for electrolytic capacitors — and roughly for many semiconductors — is that life halves for every 10 °C rise. Designers therefore rate parts for two or three times the power they expect, and aim for junctions well below the absolute maximum.' },

      { type: 'text', md: '## Heat takes time: thermal capacitance' },
      { type: 'text', md:
        'A heat sink does not reach its final temperature at once. Its mass has a **heat capacity** $C_{th}$ (joules per °C) that must be filled first, just as a capacitor must charge through a resistor. The temperature rises along the familiar exponential with a [[thermal time constant]] $\\tau = \\theta C_{th}$, and settles after about five time constants.' },
      { type: 'formula', tex: '\\tau = \\theta\\,C_{th} \\qquad C_{th} = m\\,c', caption: 'Thermal time constant', where: [
        ['\\tau', 'thermal time constant (s)'],
        ['\\theta', 'thermal resistance the heat must cross to escape (°C/W)'],
        ['C_{th}', 'heat capacity of the mass being warmed (J/°C)'],
        ['m', 'mass (g)'],
        ['c', 'specific heat: about 0.9 J/(g·°C) for aluminum, 0.39 for copper'],
      ] },
      { type: 'text', md:
        'A 100 g aluminum heat sink holds $100 \\times 0.9 = 90$ J/°C. On a 2.5 °C/W rating its time constant is $2.5 \\times 90 = 225$ s, so it takes nearly 20 minutes to settle. Two lessons follow. First, **measure temperatures only after things have settled** — a heat sink that feels fine after one minute may be far too hot after twenty. Second, short bursts of power are much easier than steady power: the sink’s mass soaks them up. The junction itself has very little mass, though (a time constant of milliseconds), so a single long pulse can still overheat the die before any heat reaches the sink. Datasheets give a *transient thermal impedance* curve for exactly this case.' },
      { type: 'figure', svg: warmSvg(), caption: 'The 100 g heat sink of the text with a steady 10 W. After one minute it has made less than a quarter of its final 25 °C rise; it needs about 19 minutes (five time constants) to settle.' },
      { type: 'figure', svg: zthSvg(), caption: 'A transient thermal impedance curve for the 50 W transistor of the derating section, built from three layers with their own time constants. Multiply the pulse power by the value at the pulse length to get the junction’s rise: a 1 ms pulse heats the junction five times less than the same power applied steadily.' },
      { type: 'check', question: { type: 'mcq', q: 'A heat sink has $\\theta_{SA}$ = 4 °C/W and a heat capacity of 150 J/°C. You switch on a steady 10 W load. Roughly when is it sensible to read its final temperature?', choices: ['After about 50 minutes (five time constants of 10 minutes)', 'After about 1 minute', 'Immediately: thermal resistance sets the temperature at once', 'After about 4 seconds'], answer: 0, explain: '$\\tau = 4 \\times 150 = 600$ s = 10 minutes, and the rise is complete after about 5τ ≈ 50 minutes. After one time constant it has reached only 63 % of its final 40 °C rise.' } },

      { type: 'text', md: '## PCB copper as a heat sink' },
      { type: 'text', md:
        'Surface-mount power parts (SOT-223, DPAK, D²PAK, QFN with an exposed pad) are designed to dump their heat into the board. Their datasheets quote $\\theta_{JA}$ “on a minimum pad” and “on 1 square inch (6.5 cm²) of copper”, and the difference is large — often a factor of two. Practical habits: make the copper area under and around the tab as large as the layout allows, use thick (2 oz, 70 µm) copper for high currents, add a grid of **thermal vias** under the pad to carry heat to copper on the other layers, and keep heat-sensitive parts (references, electrolytic capacitors, sensors) away from the hot spot.' },
      { type: 'figure', svg: pcbSvg(), caption: 'A surface-mount power part cooled by its board. The board material itself conducts heat poorly, so the vias matter: they join the pad under the tab to the copper on the other side, which doubles the area that can pass heat to the air.' },
      { type: 'example', title: 'Conduction loss of a MOSFET switch', problem: 'A MOSFET switch carries a steady 10 A. Its datasheet gives $R_{DS(on)}$ = 8 mΩ at 25 °C, rising to about 1.6 times that when hot. On its PCB copper, $\\theta_{JA}$ ≈ 40 °C/W and the air is at 40 °C. Estimate its power and junction temperature.',
        figure: { svg: fetSvg(), caption: 'The switch and its thermal circuit. When it is on, the MOSFET is a small resistor carrying the whole load current.' },
        solved: { svg: fetSolvedSvg(), caption: 'The two answers side by side. The hot resistance gives 91 °C; the 25 °C figure from the first line of the datasheet would have hidden almost 20 °C of it.' },
        steps: [
        'Use the hot resistance: $R_{DS(on)} \\approx 1.6 \\times 8 = 12.8$ mΩ.',
        'Conduction loss: $P = I^2 R_{DS(on)} = 10^2 \\times 0.0128 = 1.28$ W.',
        '$T_J = 40 + 1.28 \\times 40 = 91$ °C. Acceptable for a 150 °C part, with margin.',
        'Note the trap: using the 25 °C resistance would give 0.8 W and 72 °C — an optimistic answer. Always use the value at the temperature you expect.',
      ], answer: 'About 1.3 W, giving $T_J$ ≈ 91 °C' },

      { type: 'text', md: '## When to stop fighting the heat' },
      { type: 'text', md:
        'A linear regulator always burns $(V_{in} - V_{out}) \\times I$. When that number grows, the heat sink grows with it — and at some point the right answer is not a bigger heat sink but a [[switching regulator]], which wastes only 5–15 % of the power it handles.' },
      { type: 'compare', items: [
        { title: 'Linear: 12 V → 3.3 V at 0.8 A', md: 'Loss $= (12 - 3.3) \\times 0.8 = 6.96$ W. Efficiency $= 3.3/12$ = 27.5 %. Needs a heat sink of a few °C/W and warms the whole box. Quiet and simple, with clean output.' },
        { title: 'Buck converter, 90 % efficient', md: 'Output 2.64 W, input 2.93 W, loss **0.29 W** — about 24 times less heat. Runs on PCB copper with no heat sink. Costs an inductor, more layout care and some switching noise.' },
      ] },
      { type: 'figure', svg: flowSvg(), caption: 'The two designs drawn to the same scale. Both deliver 2.64 W to the load; the linear regulator has to take in almost four times that and turn the difference into heat.' },
      { type: 'text', md: 'A practical guide: if a linear regulator would dissipate more than a watt or two, or its input is more than a few volts above its output at more than a few hundred milliamps, look at a switcher (see [voltage regulators](#lesson-voltage-regulators)). The same thinking applies to motor drives and amplifiers: switching designs (class D, PWM) run cool because their transistors are either fully on or fully off.' },
      { type: 'reveal', title: 'Dig deeper: why do thermal resistances add like resistors?', md: 'Heat conduction through a slab obeys the same law as current through a resistor: heat flow is proportional to temperature difference and to area, and inversely proportional to thickness. So a layer has $\\theta = L/(k A)$, where $L$ is the thickness, $A$ the area and $k$ the thermal conductivity (about 400 W/(m·°C) for copper, 200 for aluminum, 0.03 for still air). The same total heat crosses every layer in turn — the series circuit — so the temperature drops add. Convection from fins to air is messier (it depends on airflow and on the temperature itself), which is why heat-sink makers simply measure $\\theta_{SA}$ and publish it, sometimes as a graph against power or air speed.' },
      { type: 'keypoints', items: [
        'Heat flow is like current, temperature difference like voltage: $T_J = T_A + P\\,\\theta_{JA}$, with $\\theta_{JA} = \\theta_{JC} + \\theta_{CS} + \\theta_{SA}$.',
        'Size a heat sink backward: $\\theta_{SA} \\le (T_J - T_{A(max)})/P - \\theta_{JC} - \\theta_{CS}$, using the worst-case power and the hottest air inside the box.',
        'Use a thin layer of thermal interface material, fins vertical, and remember the tab is usually connected to a terminal, so a bare heat sink may be energized.',
        'Power ratings are derated above 25 °C case temperature by $1/\\theta_{JC}$ W/°C; leave a generous margin for long life.',
        'Thermal time constants ($\\tau = \\theta C_{th}$) are seconds to minutes for heat sinks, milliseconds for dies: measure after things settle.',
        'When a linear design dissipates more than a watt or two, a switching design is usually the better fix than a bigger heat sink.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'In the thermal–electrical analogy, which thermal quantity plays the part of electric current?', choices: ['The heat flow (power) in watts', 'The temperature in °C', 'The thermal resistance in °C/W', 'The heat capacity in J/°C'], answer: 0, explain: 'Power flows through the thermal resistances as current flows through resistors; temperature difference plays the voltage, °C/W the ohms, and heat capacity the capacitance.' },
      { type: 'numeric', q: 'A transistor dissipates 4 W. $\\theta_{JC}$ = 2 °C/W, $\\theta_{CS}$ = 0.5 °C/W, $\\theta_{SA}$ = 10 °C/W and the air is at 30 °C. What is the junction temperature?', answer: 80, unit: '°C', tolerance: 0.01, calc: '30+4*(2+0.5+10)', explain: '$\\theta_{JA} = 12.5$ °C/W, so $T_J = 30 + 4 \\times 12.5 = 80$ °C.' },
      { type: 'numeric', q: 'A part dissipates 6 W, has $\\theta_{JC}$ = 3 °C/W and is mounted with grease ($\\theta_{CS}$ = 0.5 °C/W). The air reaches 40 °C and the junction must stay at or below 100 °C. What is the largest heat-sink $\\theta_{SA}$ you can use?', answer: 6.5, unit: '°C/W', tolerance: 0.01, calc: '(100-40)/6-3-0.5', explain: 'Total allowed: $(100 - 40)/6 = 10$ °C/W. Subtract 3 and 0.5: $\\theta_{SA} \\le 6.5$ °C/W. Choose a sink rated lower than that.' },
      { type: 'tf', q: 'Fitting a bigger heat sink lowers a transistor’s junction-to-case thermal resistance $\\theta_{JC}$.', answer: false, explain: '$\\theta_{JC}$ is fixed by the die and the package. A bigger heat sink lowers $\\theta_{SA}$ — the last link in the chain — and so lowers every temperature, but the case will always be $P\\theta_{JC}$ cooler than the junction.' },
      { type: 'multi', q: 'For the same power, which of these lower the junction temperature of a part on a heat sink? Select all that apply.', choices: ['Replacing a dry joint with a thin layer of thermal grease', 'Turning the heat sink so its fins run vertically', 'Adding a small fan blowing across the fins', 'Using a thicker insulating washer', 'Closing the ventilation slots of the enclosure'], answer: [0, 1, 2], explain: 'Grease lowers $\\theta_{CS}$; vertical fins and a fan lower $\\theta_{SA}$. A thicker washer raises $\\theta_{CS}$, and closing the vents raises the air temperature inside the box.' },
      { type: 'order', q: 'Put the steps of choosing a heat sink in order.', items: ['Work out the worst-case power dissipation', 'Decide the highest junction temperature you will accept and the hottest ambient', 'Divide the temperature budget by the power to get the total allowed thermal resistance', 'Subtract $\\theta_{JC}$ and $\\theta_{CS}$ to find the largest allowed $\\theta_{SA}$', 'Pick a heat sink with a lower $\\theta_{SA}$ and check $T_J$ again'], explain: 'Power and temperature budget first, then the total thermal resistance, then subtract what you cannot change, and finally choose and check.' },
      { type: 'match', q: 'Match each thermal resistance to what sets it.', pairs: [['θ_JC', 'The die and the package'], ['θ_CS', 'The grease, pad or washer and how tightly it is clamped'], ['θ_SA', 'The heat sink’s size, fins and airflow'], ['θ_JA (no heat sink)', 'The bare package in still air, or on PCB copper']], explain: 'Only the last two are in the designer’s hands once a part is chosen: the interface and the heat sink (or the board copper).' },
      { type: 'numeric', q: 'An aluminum heat sink has a heat capacity of 120 J/°C and $\\theta_{SA}$ = 3 °C/W. What is its thermal time constant?', answer: 360, unit: 's', tolerance: 0.01, calc: '120*3', explain: '$\\tau = \\theta C_{th} = 3 \\times 120 = 360$ s — six minutes, so it needs about half an hour to settle.' },
      { type: 'text', q: 'What general name is given to the grease, pad or compound placed between a part’s case and its heat sink to fill the air gaps? (Three words.)', answer: ['thermal interface material', 'thermal interface materials', 'TIM'], explain: 'A **thermal interface material** (TIM) — grease, paste, silicone pad or phase-change film — replaces the air in the microscopic gaps between the two surfaces and lowers $\\theta_{CS}$.' },
      { type: 'gen', exercise: 'heatsink-theta' },
    ],
  });
})();
