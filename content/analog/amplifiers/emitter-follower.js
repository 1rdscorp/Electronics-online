/* Lesson: Common-collector and common-base amplifiers (Stage 2, transistor amplifiers). */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.ampKit;
  const fig = A.fig;
  const TAU = Math.PI * 2;

  /* -------------------------------------------------------------- figures */
  /* The emitter follower from its origin (ox, oy), in a cell about 420 wide (480 with o.rs) and 290 high.
   * v: value texts {vcc, r1, r2, re, rl, rs}; o: {rs: draw the source resistance, hl: color the collector wire}. */
  function efCkt(b, ox, oy, v, o) {
    v = v || {};
    o = o || {};
    const C = b.C;
    const dx = o.rs ? 64 : 0;
    const yR = oy + 38, yG = oy + 262, yq = oy + 124, xS = ox + 34, xL = ox + 138 + dx;
    const q = b.q(xL + 76, yq);
    const cx = q.c[0], yE = q.e[1] + 12, xO = cx + 140;
    b.vcc(xL - 14, cx + 22, yR, v.vcc || '+V_{CC}');
    b.wire([[xS, yG], [xO, yG]]);
    b.gnd((xL + cx) / 2, yG);
    b.line(xS, yq, xS, yq + 47);
    b.ac(xS, yq + 62);
    b.line(xS, yq + 77, xS, yG);
    if (o.rs) {
      b.res(xS, yq, xS + 78, yq, { len: 40 });
      b.lab(xS + 39, yq - 28, 'R_{s}', v.rs);
      b.cap(xS + 78, yq, xL, yq);
      b.text((xS + 78 + xL) / 2, yq + 32, 'C_{1}', { sz: 13 });
    } else {
      b.cap(xS, yq, xL, yq);
      b.text((xS + xL) / 2, yq - 20, 'C_{1}', { sz: 13 });
    }
    b.res(xL, yR, xL, yq, { len: 38 });
    b.lab(xL - 13, (yR + yq) / 2, 'R_{1}', v.r1, 'r');
    b.res(xL, yq, xL, yG, { len: 40 });
    b.lab(xL - 13, (yq + yG) / 2, 'R_{2}', v.r2, 'r');
    b.line(xL, yq, q.b[0], yq);
    b.dot(xL, yq);
    b.dot(xL, yG);
    b.line(cx, q.c[1], cx, yR, o.hl ? { c: C.accent, w: 2.8 } : null);
    b.line(cx, q.e[1], cx, yE);
    b.res(cx, yE, cx, yG, { len: 40 });
    b.lab(cx - 13, (yE + yG) / 2, 'R_{E}', v.re, 'r');
    b.dot(cx, yE);
    b.dot(cx, yG);
    b.line(cx, yE, cx + 40, yE);
    b.cap(cx + 40, yE, xO, yE);
    b.text((cx + 40 + xO) / 2, yE - 20, 'C_{2}', { sz: 13 });
    b.res(xO, yE, xO, yG, { len: 40 });
    b.lab(xO + 13, (yE + yG) / 2, 'R_{L}', v.rl, 'l');
    b.dot(xO, yE);
    return { q, cx, xS, xL, xO, yR, yG, yq, yE };
  }

  function followerSvg() {
    const b = fig(744, 322, 'Left: an emitter follower. A divider R1 and R2 biases the base, which the source drives through C1. The collector goes straight to the supply. The output is taken from the emitter, across the emitter resistor RE, through C2 to the load RL. Right: base voltage and emitter voltage against time. The emitter voltage is a copy of the base voltage, the same size and the same way up, 0.7 volts lower');
    const C = b.C;
    b.panel(4, 4, 440, 314, 'The circuit');
    b.panel(452, 4, 288, 314, 'The emitter follows the base');
    const k = efCkt(b, 30, 26, null, { hl: 1 });
    b.text(k.xS - 22, k.yq + 67, 'v_{in}', { a: 'r', sz: 13.5 });
    b.text(k.xO, k.yE - 13, 'v_{out}', { sz: 13.5 });
    b.text(k.cx + 12, k.yR + 24, 'collector to +V_{CC}:', { a: 'l', sz: 12.5, c: C.accent });
    b.text(k.cx + 12, k.yR + 40, 'an AC ground', { a: 'l', sz: 12.5, c: C.accent });
    const P = b.scale({ x: 486, y: 56, w: 228, h: 196 }, { x0: 0, x1: 2, y0: 0, y1: 9 });
    b.line(P.X(0), P.Y(0), P.X(2) + 6, P.Y(0), { c: C.muted, w: 1.5 });
    b.line(P.X(0), P.Y(0), P.X(0), P.Y(9), { c: C.muted, w: 1.5 });
    b.text(P.X(2) + 6, P.Y(0) + 18, 'time', { a: 'r', sz: 12.5 });
    b.text(P.X(0) + 8, P.Y(9) + 8, 'volts', { a: 'l', sz: 12.5 });
    const vb = (t) => 5.6 + 1.6 * Math.sin(TAU * t);
    b.curve(vb, P, 0, 2, { c: C.analog, w: 2.6 });
    b.curve((t) => vb(t) - 0.7, P, 0, 2, { c: C.accent, w: 2.6 });
    b.text(P.X(0.25), P.Y(vb(0.25)) - 9, 'base', { sz: 13, c: C.analog });
    b.text(P.X(0.75), P.Y(vb(0.75) - 0.7) + 20, 'emitter', { sz: 13, c: C.accent });
    b.arrow(P.X(1.25), P.Y(vb(1.25)) - 14, P.X(1.25), P.Y(vb(1.25)) - 1, { c: C.ink, w: 1.5, head: 6 });
    b.arrow(P.X(1.25), P.Y(vb(1.25) - 0.7) + 14, P.X(1.25), P.Y(vb(1.25) - 0.7) + 1, { c: C.ink, w: 1.5, head: 6 });
    b.text(P.X(1.25), P.Y(vb(1.25)) - 19, '0.7 V', { sz: 12.5 });
    b.text(596, 296, 'same shape, same size, 0.7 V lower', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  // The follower as the signal sees it: a divider, and the two "looking in" resistances.
  function viewsSvg() {
    const b = fig(744, 300, "Three views of the emitter follower for the signal. First, a divider: the input drives r prime e in series with r e, the emitter resistor in parallel with the load, and the output is taken across r e, so the gain is r e over r prime e plus r e. Second, looking into the base, the resistance is beta times r prime e plus r e. Third, looking back into the emitter from the load, the resistance is r prime e plus the source and bias resistances divided by beta");
    const C = b.C;
    b.panel(4, 4, 192, 292, 'A divider for the signal');
    b.panel(204, 4, 252, 292, 'From the base: × β');
    b.panel(464, 4, 276, 292, 'From the load: ÷ β');
    // divider
    let x = 78;
    b.term(x, 58);
    b.text(x - 12, 62, 'v_{in}', { a: 'r', sz: 13.5 });
    b.res(x, 62, x, 128, { len: 36, c: C.accent });
    b.text(x + 14, 100, "r'_{e}", { a: 'l', sz: 14, c: C.accent });
    b.res(x, 128, x, 206, { len: 40 });
    b.text(x + 14, 166, 'r_{e}', { a: 'l', sz: 14 });
    b.text(x + 14, 183, '= R_{E} ∥ R_{L}', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.gnd(x, 206);
    b.line(x, 128, x + 62, 128);
    b.dot(x, 128);
    b.term(x + 66, 128);
    b.text(x + 66, 115, 'v_{out}', { sz: 13.5 });
    b.text(100, 258, "A_{v} = r_{e} / (r'_{e} + r_{e})", { sz: 13, c: C.accent });
    b.text(100, 278, 'a little under 1', { sz: 12.5, c: C.muted });
    // into the base
    let q = b.q(338, 112);
    b.vcc(q.c[0] - 22, q.c[0] + 22, 60, '+V_{CC}');
    b.line(q.c[0], q.c[1], q.c[0], 60);
    b.res(q.e[0], q.e[1], q.e[0], 210, { len: 38 });
    b.text(q.e[0] + 14, 183, 'r_{e}', { a: 'l', sz: 14 });
    b.gnd(q.e[0], 210);
    b.term(q.b[0] - 4, 112);
    b.arrow(226, 112, 286, 112, { c: C.accent, w: 2.4, head: 9 });
    b.text(256, 98, 'looking in', { sz: 12.5, c: C.accent });
    b.text(330, 258, "Z_{in(base)} = β (r'_{e} + r_{e})", { sz: 13, c: C.accent });
    b.text(330, 278, 'the emitter side looks β times larger', { sz: 12.5, c: C.muted });
    // back into the emitter
    q = b.q(624, 104);
    b.vcc(q.c[0] - 22, q.c[0] + 22, 54, '+V_{CC}');
    b.line(q.c[0], q.c[1], q.c[0], 54);
    b.wire([q.b, [560, 104]]);
    b.res(560, 104, 560, 206, { len: 40 });
    b.text(547, 152, 'R_{s} ∥', { a: 'r', sz: 13 });
    b.text(547, 169, 'R_{1} ∥ R_{2}', { a: 'r', sz: 13 });
    b.gnd(560, 206);
    b.line(q.e[0], q.e[1], q.e[0], 156);
    b.term(q.e[0], 160);
    b.arrow(q.e[0], 214, q.e[0], 170, { c: C.accent, w: 2.4, head: 9 });
    b.text(q.e[0] + 12, 200, 'looking', { a: 'l', sz: 12.5, c: C.accent });
    b.text(q.e[0] + 12, 215, 'back in', { a: 'l', sz: 12.5, c: C.accent });
    b.text(602, 258, "r'_{e} + (R_{s} ∥ R_{1} ∥ R_{2}) / β", { sz: 13, c: C.accent });
    b.text(602, 278, 'the base side looks β times smaller', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  // Worked example: the follower as given (12 V, 10 kΩ / 12 kΩ, 1 kΩ, 470 Ω load, 600 Ω source).
  function exampleSvg() {
    const b = fig(600, 300, 'The example follower: a 12 volt supply, a divider of 10 kilohms over 12 kilohms, a 1 kilohm emitter resistor, a transistor with a beta of 100 and a 470 ohm load coupled to the emitter. The source gives 1 volt peak and has a resistance of 600 ohms');
    const k = efCkt(b, 62, 0, { vcc: '+12 V', r1: '10 kΩ', r2: '12 kΩ', re: '1 kΩ', rl: '470 Ω', rs: '600 Ω' }, { rs: 1 });
    b.lab(k.xS - 22, k.yq + 62, 'v_{s}', '1 V peak', 'r');
    b.text(k.cx + 26, k.yq + 5, 'β = 100', { a: 'l', sz: 12.5, c: b.C.muted });
    b.text(k.xO, k.yE - 13, 'v_{out}', { sz: 13.5 });
    return b.svg();
  }
  function exampleSolvedSvg() {
    const b = fig(760, 344, 'Left: the DC circuit of the example with 6.55 volts at the base, 5.85 volts at the emitter and an emitter current of 5.85 milliamps. Right: the signal results, a gain of 0.987, an input impedance of 4.67 kilohms and an output impedance of 9.6 ohms, and the output voltage against time. The 0.99 volt peak output fits easily. The output cannot fall below minus 1.9 volts, so a 2 volt peak signal would have its negative peaks cut flat');
    const C = b.C;
    b.panel(4, 4, 292, 336, 'DC first');
    b.panel(304, 4, 452, 336, 'Then the signal');
    // DC circuit
    const yR = 70, yG = 286, yq = 150, xL = 116;
    const q = b.q(192, yq);
    const cx = q.c[0];
    b.vcc(xL - 14, cx + 22, yR, '+12 V');
    b.res(xL, yR, xL, yq, { len: 38 });
    b.lab(xL - 13, (yR + yq) / 2, 'R_{1}', '10 kΩ', 'r');
    b.res(xL, yq, xL, yG, { len: 40 });
    b.lab(xL - 13, (yq + yG) / 2 + 8, 'R_{2}', '12 kΩ', 'r');
    b.gnd(xL, yG);
    b.line(xL, yq, q.b[0], yq);
    b.line(cx, q.c[1], cx, yR);
    b.res(cx, q.e[1], cx, yG, { len: 40 });
    b.lab(cx + 13, (q.e[1] + yG) / 2 + 12, 'R_{E}', '1 kΩ', 'l');
    b.gnd(cx, yG);
    b.node(xL, yq, 'V_{B} = 6.55 V', { a: 'r', dy: -8 });
    b.node(cx, q.e[1] + 4, 'V_{E} = 5.85 V', { dy: 9 });
    b.cur(cx - 13, q.e[1] + 30, cx - 13, q.e[1] + 58);
    b.text(cx - 21, q.e[1] + 42, 'I_{E}', { a: 'r', sz: 13, c: C.analog });
    b.text(cx - 21, q.e[1] + 58, '5.85 mA', { a: 'r', sz: 12.5, c: C.analog });
    b.text(140, 326, 'the emitter sits near half the supply', { sz: 12.5, c: C.good });
    // signal results
    const x = 322;
    b.text(x, 56, "r'_{e} = 25 mV / 5.85 mA = 4.3 Ω", { a: 'l', sz: 13 });
    b.text(x + 232, 56, 'r_{e} = 1 kΩ ∥ 470 Ω = 320 Ω', { a: 'l', sz: 13 });
    b.text(x, 79, 'A_{v} = 320 / (4.3 + 320) = 0.987: 0.99 V peak out, in phase', { a: 'l', sz: 13, c: C.accent });
    b.text(x, 102, 'Z_{in} = 10 kΩ ∥ 12 kΩ ∥ 32.4 kΩ = 4.67 kΩ', { a: 'l', sz: 13, c: C.accent });
    b.text(x, 125, 'Z_{out} = 1 kΩ ∥ (4.3 Ω + 540 Ω / 100) ≈ 9.6 Ω', { a: 'l', sz: 13, c: C.accent });
    const lim = 5.85 * 0.3197;
    const P = b.axes({ x: 356, y: 168, w: 226, h: 150 }, { x0: 0, x1: 2, y0: -2.6, y1: 2.6, yt: [-2, -1, 1, 2], yl: 'v_{out}, V' });
    b.line(P.X(0), P.Y(-lim), P.X(2), P.Y(-lim), { c: C.bad, w: 1.4, dash: '5 4' });
    b.curve((t) => 2 * Math.sin(TAU * t), P, 0, 2, { c: C.muted, w: 1.4, dash: '3 4' });
    b.curve((t) => Math.max(-lim, 2 * Math.sin(TAU * t)), P, 0, 2, { c: C.analog, w: 2.4, n: 400 });
    b.curve((t) => 0.987 * Math.sin(TAU * t), P, 0, 2, { c: C.good, w: 2.6 });
    const lx = 600;
    b.line(lx, 196, lx + 22, 196, { c: C.good, w: 2.6 });
    b.text(lx + 30, 200, '0.99 V peak: fits', { a: 'l', sz: 12.5 });
    b.line(lx, 226, lx + 22, 226, { c: C.analog, w: 2.4 });
    b.text(lx + 30, 230, '2 V peak: the', { a: 'l', sz: 12.5 });
    b.text(lx + 30, 246, 'bottom is cut flat', { a: 'l', sz: 12.5 });
    b.line(lx, 276, lx + 22, 276, { c: C.bad, w: 1.4, dash: '5 4' });
    b.text(lx + 30, 280, 'limit: −I_{E} r_{e}', { a: 'l', sz: 12.5, c: C.bad });
    b.text(lx + 30, 296, '= −' + lim.toFixed(1) + ' V', { a: 'l', sz: 12.5, c: C.bad });
    return b.svg();
  }

  // A 470 Ω load on a stage with R_C = 2.7 kΩ: straight, and through the follower of the worked example.
  function bufferSvg() {
    const RC = 2700, RL = 470, ZIN = 4670, AV = 0.987;
    const direct = RL / (RC + RL), vb = ZIN / (RC + ZIN), vo = vb * AV;
    const b = fig(744, 262, 'Left: a stage that gives 1 volt peak with no load and has an output resistance of 2.7 kilohms is connected straight to a 470 ohm load: only ' + direct.toFixed(2) + ' volts reaches the load. Right: the same stage drives an emitter follower with an input impedance of 4.67 kilohms and a gain of 0.987, which drives the load: ' + vb.toFixed(2) + ' volts reaches the follower and ' + vo.toFixed(2) + ' volts reaches the load');
    const C = b.C;
    b.panel(4, 4, 304, 254, 'Straight to the load');
    b.panel(316, 4, 424, 254, 'Through an emitter follower');
    const yT = 96, yG = 196;
    const src = (xS, xN) => {
      b.line(xS, yT, xS, yT + 35);
      b.ac(xS, yT + 50);
      b.line(xS, yT + 65, xS, yG);
      b.res(xS, yT, xN, yT, { len: 44 });
      b.lab((xS + xN) / 2, yT - 30, 'R_{C}', '2.7 kΩ');
      b.text((xS + xN) / 2, yT + 30, 'CE stage: 1 V peak', { sz: 12, c: C.muted, b: 0 });
      b.text((xS + xN) / 2, yT + 46, 'with no load', { sz: 12, c: C.muted, b: 0 });
    };
    // direct
    src(40, 190);
    b.wire([[40, yG], [226, yG]]);
    b.gnd(133, yG);
    b.line(190, yT, 226, yT);
    b.res(226, yT, 226, yG, { len: 40 });
    b.lab(239, (yT + yG) / 2, 'R_{L}', '470 Ω', 'l');
    b.node(226, yT, direct.toFixed(3) + ' V', { a: 'r', dx: 16, dy: -14, c: C.bad });
    b.text(156, 242, '470 / (2700 + 470): 85 % is lost in R_{C}', { sz: 12.5, c: C.muted });
    // through the follower
    src(352, 502);
    b.wire([[352, yG], [680, yG]]);
    b.gnd(600, yG);
    b.rect(520, 44, 138, 172, { c: C.muted, w: 1.3, r: 10, dash: '5 4' });
    b.text(532, 63, 'emitter follower', { a: 'l', sz: 12.5, c: C.muted });
    b.line(502, yT, 590, yT);
    b.res(546, yT, 546, yG, { len: 40 });
    b.lab(559, (yT + yG) / 2 + 6, 'Z_{in}', '4.67 kΩ', 'l');
    b.dot(546, yT);
    b.dot(546, yG);
    b.poly([[590, yT - 26], [590, yT + 26], [642, yT]], { c: C.ink, w: 2.2, fill: C.bg });
    b.text(618, yT + 46, '× 0.987', { sz: 12.5 });
    b.line(642, yT, 680, yT);
    b.res(680, yT, 680, yG, { len: 40 });
    b.lab(693, (yT + yG) / 2, 'R_{L}', '470 Ω', 'l');
    b.node(502, yT, vb.toFixed(3) + ' V', { a: 'r', dx: 12, dy: -14 });
    b.node(680, yT, vo.toFixed(3) + ' V', { a: 'r', dx: 44, dy: -14, c: C.good });
    b.text(528, 242, 'the stage works into 4.67 kΩ; the follower drives the 470 Ω', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  function darlingtonSvg() {
    const b = fig(640, 290, 'Darlington pair: the emitter of the first transistor Q1 drives the base of the second, Q2, and the two collectors are joined, so the pair has three terminals: base B, collector C and emitter E. A base current i B becomes beta one times i B at the base of Q2 and about beta one times beta two times i B at the emitter. There are two base–emitter junctions in series between B and E, about 1.4 volts');
    const C = b.C;
    b.rect(148, 34, 228, 218, { c: C.muted, w: 1.3, r: 10, dash: '5 4' });
    const q1 = b.q(214, 116), q2 = b.q(306, 182);
    b.wire([q1.c, [q1.c[0], 60], [q2.c[0], 60], q2.c]);
    b.dot(q2.c[0], 60);
    b.line(q2.c[0], 60, q2.c[0], 22);
    b.term(q2.c[0], 18);
    b.text(q2.c[0] + 14, 23, 'C', { a: 'l', sz: 14.5 });
    b.wire([q1.e, [q1.e[0], 182], q2.b]);
    b.line(q2.e[0], q2.e[1], q2.e[0], 266);
    b.term(q2.e[0], 270);
    b.text(q2.e[0] + 14, 275, 'E', { a: 'l', sz: 14.5 });
    b.line(104, 116, q1.b[0], 116);
    b.term(100, 116);
    b.text(86, 121, 'B', { a: 'r', sz: 14.5 });
    b.text(206, 88, 'Q_{1}', { a: 'r', sz: 13 });
    b.text(q2.c[0] + 22, 178, 'Q_{2}', { a: 'l', sz: 13 });
    b.cur(112, 104, 142, 104);
    b.text(127, 93, 'i_{B}', { sz: 13, c: C.analog });
    b.cur(q1.e[0] + 12, 172, q1.e[0] + 40, 172);
    b.text(q1.e[0] + 6, 204, 'β_{1} i_{B}', { a: 'l', sz: 13, c: C.analog });
    b.cur(q2.e[0] - 12, 224, q2.e[0] - 12, 250);
    b.text(q2.e[0] - 20, 242, '≈ β_{1} β_{2} i_{B}', { a: 'r', sz: 13, c: C.analog });
    const x = 408;
    b.text(x, 92, 'β_{D} ≈ β_{1} β_{2}', { a: 'l', sz: 15, c: C.accent });
    b.text(x, 114, 'the two gains multiply', { a: 'l', sz: 12.5, c: C.muted, b: 0 });
    b.text(x, 164, 'V_{BE} ≈ 0.7 V + 0.7 V = 1.4 V', { a: 'l', sz: 15, c: C.accent });
    b.text(x, 186, 'two junctions in series between', { a: 'l', sz: 12.5, c: C.muted, b: 0 });
    b.text(x, 202, 'B and E', { a: 'l', sz: 12.5, c: C.muted, b: 0 });
    return b.svg();
  }

  // Worked example: a Darlington follower driving an 8 Ω loudspeaker. solved: with the currents.
  function dfollowerSvg(solved) {
    const b = fig(600, 316, solved
      ? 'The Darlington follower with its results: 0.2 milliamps of base current becomes 20 milliamps into the base of the second transistor and 0.8 amps peak in the 8 ohm loudspeaker. To the driver the loudspeaker looks like 4000 times 8 ohms, 32 kilohms'
      : 'A Darlington pair wired as an emitter follower: both collectors go to the supply and the emitter of the second transistor drives an 8 ohm loudspeaker to ground with 0.8 amps peak. The first transistor has a beta of 100 and the second a beta of 40. The base current and the input impedance are to be found');
    const C = b.C;
    const q1 = b.q(230, 112), q2 = b.q(322, 178);
    b.vcc(q1.c[0] - 22, q2.c[0] + 22, 52, '+V_{CC}');
    b.line(q1.c[0], q1.c[1], q1.c[0], 52);
    b.line(q2.c[0], q2.c[1], q2.c[0], 52);
    b.wire([q1.e, [q1.e[0], 178], q2.b]);
    b.spk(q2.e[0], q2.e[1], 280);
    b.gnd(q2.e[0], 280);
    b.text(q2.e[0] + 30, 252, '8 Ω', { a: 'l', sz: 13 });
    b.line(120, 112, q1.b[0], 112);
    b.term(116, 112);
    b.text(q1.c[0] + 14, 90, 'Q_{1}', { a: 'l', sz: 13 });
    b.text(q1.c[0] + 14, 106, 'β_{1} = 100', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.text(q2.c[0] + 22, 172, 'Q_{2}', { a: 'l', sz: 13 });
    b.text(q2.c[0] + 22, 188, 'β_{2} = 40', { a: 'l', sz: 12, c: C.muted, b: 0 });
    b.cur(128, 100, 158, 100);
    b.cur(q2.e[0] - 12, 216, q2.e[0] - 12, 240);
    b.text(q2.e[0] - 20, 232, '0.8 A peak', { a: 'r', sz: 13, c: C.analog });
    if (solved) {
      b.text(143, 89, '0.2 mA', { sz: 13, c: C.accent });
      b.cur(q1.e[0] + 12, 168, q1.e[0] + 40, 168);
      b.text(q1.e[0] - 8, 172, '20 mA', { a: 'r', sz: 13, c: C.analog });
      b.text(116, 146, 'seen from here:', { sz: 12.5, c: C.muted });
      b.text(116, 164, '4000 × 8 Ω = 32 kΩ', { sz: 13, c: C.accent });
      b.text(430, 100, 'β_{D} = 100 × 40 = 4000', { a: 'l', sz: 13, c: C.accent });
      b.text(430, 122, '0.8 A / 4000 = 0.2 mA', { a: 'l', sz: 13, c: C.accent });
    } else {
      b.text(143, 89, 'i_{B} = ?', { sz: 13 });
      b.text(116, 146, 'Z_{in(base)} = ?', { sz: 13 });
    }
    return b.svg();
  }

  function cbSvg() {
    const b = fig(680, 296, 'Common-base amplifier: the signal source drives the emitter through C1, with the emitter resistor RE to ground. The base is held at AC ground by the capacitor CB. The output is taken from the collector, which has the resistor RC to the supply, through C2 to the load RL. A small input sine wave becomes a larger sine wave the same way up');
    const C = b.C;
    const yR = 50, yG = 252;
    const q = b.q(326, 116, { rot: 'down' });
    const yL = q.e[1], xS = 96, xE = 232, xC = 410, xO = 520;
    b.wire([[xS, yG], [xO, yG]]);
    b.gnd(xC, yG);
    b.line(xS, yL, xS, yL + 60);
    b.ac(xS, yL + 75);
    b.line(xS, yL + 90, xS, yG);
    b.text(xS - 22, yL + 80, 'v_{in}', { a: 'r', sz: 13.5 });
    b.cap(xS, yL, xE, yL);
    b.text((xS + xE) / 2, yL - 20, 'C_{1}', { sz: 13 });
    b.line(xE, yL, q.e[0], yL);
    b.res(xE, yL, xE, yG, { len: 40 });
    b.lab(xE - 13, (yL + yG) / 2, 'R_{E}', null, 'r');
    b.dot(xE, yL);
    b.dot(xE, yG);
    b.cap(q.b[0], q.b[1], q.b[0], yG, { c: C.accent, lead: C.accent });
    b.dot(q.b[0], yG);
    b.text(q.b[0] + 20, (q.b[1] + yG) / 2 - 2, 'C_{B}', { a: 'l', sz: 13 });
    b.text(q.b[0] + 20, (q.b[1] + yG) / 2 + 15, 'base: AC ground', { a: 'l', sz: 12.5, c: C.accent });
    b.line(q.c[0], yL, xC, yL);
    b.res(xC, yR, xC, yL, { len: 32 });
    b.lab(xC + 13, (yR + yL) / 2, 'R_{C}', null, 'l');
    b.vcc(xC - 22, xC + 22, yR, '+V_{CC}');
    b.dot(xC, yL);
    b.cap(xC, yL, xO, yL);
    b.text((xC + xO) / 2, yL - 20, 'C_{2}', { sz: 13 });
    b.res(xO, yL, xO, yG, { len: 40 });
    b.lab(xO + 13, (yL + yG) / 2, 'R_{L}', null, 'l');
    b.dot(xO, yL);
    b.text(xO, yL - 13, 'v_{out}', { sz: 13.5 });
    b.text(q.e[0] + 4, yL - 9, 'E', { sz: 12.5, c: C.muted });
    b.text(q.c[0] - 4, yL - 9, 'C', { sz: 12.5, c: C.muted });
    b.sig(22, 62, 56, 5);
    b.text(50, 88, 'small input', { sz: 12, c: C.muted, b: 0 });
    b.sig(578, 150, 80, 22);
    b.text(618, 196, 'larger, the', { sz: 12, c: C.muted, b: 0 });
    b.text(618, 212, 'same way up', { sz: 12, c: C.muted, b: 0 });
    return b.svg();
  }

  function configsSvg() {
    return A.configsFig({
      aria: 'The three transistor amplifier configurations with their bias parts left out. Common emitter: the signal goes in at the base and comes out at the collector, larger and upside down; the emitter is grounded. Common collector: in at the base, out at the emitter, the same size and the same way up; the collector goes straight to the supply. Common base: in at the emitter, out at the collector, larger and the same way up; the base is grounded',
      rail: '+V_{CC}', rTop: 'R_{C}', rBot: 'R_{E}',
      panels: [
        { title: 'Common emitter (CE)', notes: ['emitter grounded for the signal', 'high voltage gain, upside down'] },
        { title: 'Common collector (CC)', notes: ['collector grounded for the signal', 'gain ≈ 1, drives heavy loads'] },
        { title: 'Common base (CB)', notes: ['base grounded for the signal', 'high gain, very low Z_{in}'] },
      ],
    });
  }

  /* -------------------------------------------------------------- lesson */
  EL.lesson({
    id: 'emitter-follower',
    subcategory: 'amplifiers',
    title: 'Common-collector and common-base amplifiers',
    summary: 'The two other ways to wire a transistor amplifier: the emitter follower, a unity-gain buffer with high input and low output impedance (and its Darlington cousin), and the common-base stage with its very low input impedance.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain why an emitter follower has a voltage gain just under 1, a high input impedance and a low output impedance',
      'Calculate the gain, input impedance, output impedance and current gain of an emitter follower and use it as a buffer',
      'Find the current gain and base-emitter voltage of a Darlington pair',
      'Analyze a common-base stage and compare the CE, CC and CB configurations',
    ],
    references: [
      { book: 'grob', where: 'Chapter 29, sections 29-6 Common-Collector Amplifier, 29-7 AC Analysis of an Emitter Follower, 29-8 Emitter Follower Applications, 29-9 Common-Base Amplifier and 29-10 AC Analysis of a Common-Base Amplifier' },
      { book: 'floyd', where: 'Chapter 17, section 17-2 BJT Class A Amplifiers (the common-collector amplifier)' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.3.2 Bipolar Transistors: the emitter follower and the Darlington pair)' },
    ],
    tags: ['emitter follower', 'common collector', 'buffer', 'darlington', 'common base', 'output impedance', 'current gain'],
    blocks: [
      {
        type: 'text',
        md:
          'The [[common-emitter amplifier|common-emitter stage]] of ' + A.lessonLink('common-emitter-amp', 'the previous lesson') + ' has plenty of voltage gain, but look at its output: the signal comes from the collector, through $R_C$ — a few kilohms. Connect an 8 Ω loudspeaker or a 100 Ω cable and $r_c = R_C \\parallel R_L$ collapses, taking the gain with it. The stage cannot *drive* a heavy load.\n\n' +
          'What is needed is a circuit that leaves the voltage alone but can supply current: high impedance at the input (so it does not load the stage before it) and low impedance at the output (so the load does not drag it down). Wiring the same transistor a different way gives exactly that.',
      },
      { type: 'text', md: '## The emitter follower' },
      { type: 'figure', svg: followerSvg(), caption: 'A common-collector amplifier, better known as an emitter follower. The output is taken from the emitter; the collector is tied straight to the supply, which is AC ground. Whatever the base does, the emitter does too, one junction drop lower.' },
      {
        type: 'text',
        md:
          'In the [[emitter follower]] the collector goes straight to $V_{CC}$ and the output is taken from the **emitter**. Because the supply is an AC ground, the *collector* is the terminal common to input and output — hence its formal name, the **common-collector** amplifier.\n\n' +
          'Its behavior follows from one fact: a conducting base–emitter junction holds the emitter about 0.7 V below the base. Raise the base by 1 V and the emitter rises by (almost exactly) 1 V. The emitter *follows* the base — same size, same phase. The signal is not amplified in voltage at all; the gain is a little under 1.',
      },
      {
        type: 'formula',
        tex: "A_v = \\frac{r_e}{r'_e + r_e} \\approx 1 \\qquad r_e = R_E \\parallel R_L",
        caption: 'Voltage gain of an emitter follower',
        where: [
          ['A_v', 'voltage gain: slightly less than 1, no phase inversion'],
          ['r_e', 'AC emitter resistance of the circuit: $R_E$ in parallel with the load (Ω)'],
          ["r'_e", 'the junction’s own AC resistance, 25 mV / $I_E$ (Ω)'],
        ],
      },
      {
        type: 'text',
        md:
          'So what is it good for? Its **impedances**. Looking into the base, the whole emitter resistance appears β times larger, because the base supplies only $1/\\beta$ of the emitter current. Looking back into the emitter from the load, everything on the base side appears β times *smaller*, for the same reason in reverse:',
      },
      {
        type: 'formula',
        tex: "Z_{in(base)} = \\beta\\,(r'_e + r_e) \\qquad Z_{out} = R_E \\parallel \\left(r'_e + \\frac{R_s \\parallel R_1 \\parallel R_2}{\\beta}\\right)",
        caption: 'Input and output impedance of an emitter follower',
        where: [
          ['Z_{in(base)}', 'resistance looking into the base; the stage’s input impedance is $R_1 \\parallel R_2 \\parallel Z_{in(base)}$ (Ω)'],
          ['Z_{out}', 'output impedance seen by the load, looking back into the emitter (Ω)'],
          ['R_s', 'resistance of the source driving the base (Ω)'],
        ],
      },
      { type: 'figure', svg: viewsSvg(), caption: "Three views of the same follower. The signal meets a divider of $r'_e$ and $r_e$, so the gain is just under 1. Seen from the base, what hangs on the emitter looks β times larger. Seen from the load, what hangs on the base looks β times smaller ($R_E$ is in parallel with that)." },
      {
        type: 'callout',
        kind: 'key',
        title: 'Impedance transformation by β',
        md: 'The emitter follower is an **impedance converter**: resistance in the emitter looks β times larger from the base; resistance on the base side looks β times smaller from the emitter. A gain of 1 in voltage but β in current — that is why it can take a signal from a high-impedance source and deliver it to a low-impedance load. Op-amps do the same job as a [[voltage follower]]; the emitter follower is the one-transistor version.',
      },
      {
        type: 'example',
        title: 'An emitter follower driving 470 Ω',
        figure: { svg: exampleSvg(), caption: 'The follower as given.' },
        problem: 'An emitter follower has $V_{CC}$ = 12 V, $R_1$ = 10 kΩ, $R_2$ = 12 kΩ, $R_E$ = 1 kΩ, β = 100 and a 470 Ω load. A source with $R_s$ = 600 Ω puts a 1 V peak signal on its base. Find $I_E$, $A_v$, $Z_{in}$, $Z_{out}$ and the current gain, and check that the output is not clipped.',
        steps: [
          'DC: $V_B = 12 \\times \\frac{12}{10 + 12} = 6.55$ V, so $V_E = 5.85$ V and $I_E = 5.85\\text{ V}/1\\text{ kΩ} = 5.85$ mA. The emitter sits near half the supply — room to swing both ways.',
          "$r'_e = 25\\text{ mV}/5.85\\text{ mA} = 4.3$ Ω; $r_e = 1\\text{ k} \\parallel 470 = 320$ Ω.",
          '$A_v = 320/(4.3 + 320) = 0.987$: the output is 0.987 × 1 V ≈ 0.99 V peak, in phase.',
          '$Z_{in(base)} = 100 \\times 324 = 32.4$ kΩ, but $R_1 \\parallel R_2$ = 5.45 kΩ is in parallel: $Z_{in}$ = 4.67 kΩ. (The bias resistors, not the transistor, limit it.)',
          '$Z_{out}$: $R_s \\parallel R_1 \\parallel R_2 = 600 \\parallel 5450 = 540$ Ω; divided by β, 5.4 Ω; plus $r\'_e$ gives 9.7 Ω; in parallel with $R_E$, still about **9.6 Ω**.',
          'Current gain: $i_{out} = 0.987/470 = 2.10$ mA peak, $i_{in} = 1/4670 = 0.214$ mA peak, so $A_i \\approx 9.8$ — and the power gain is about the same.',
          'Room to swing: on the way down the transistor can only reduce its current to zero, and then $R_E$ alone pulls the load down. The output can therefore fall by at most $I_E r_e = 5.85\\text{ mA} \\times 320\\text{ Ω} \\approx 1.9$ V. A 0.99 V peak fits easily; a 2 V peak would have its negative half clipped.',
        ],
        answer: '$I_E$ ≈ 5.85 mA, $A_v$ ≈ 0.99, $Z_{in}$ ≈ 4.7 kΩ, $Z_{out}$ ≈ 9.6 Ω, $A_i$ ≈ 9.8; the 0.99 V peak output is well inside the 1.9 V limit',
        solved: { svg: exampleSolvedSvg(), caption: 'The DC results, then the signal. The output can rise a long way but fall only $I_E r_e$ ≈ 1.9 V: the 0.99 V peak signal fits, and a 2 V peak signal would lose its negative peaks.' },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: "An emitter follower runs at $I_E$ = 2.5 mA with $R_E$ = 2.2 kΩ and drives a 220 Ω load. What is its voltage gain? (three significant figures)",
          answer: 0.952,
          calc: [{ expr: '25e-3/2.5e-3', label: "$r'_e$", store: 'A' }, { expr: 'par(2.2e3,220)', label: '$r_e$ = 2.2 kΩ ∥ 220 Ω' }, { expr: 'Ans/(A+Ans)', label: '$A_v$' }],
          tolerance: 0.004,
          explain: "$r'_e = 25/2.5 = 10$ Ω; $r_e = 2200 \\parallel 220 = 200$ Ω; $A_v = 200/(10 + 200) = 0.952$.",
        },
      },
      { type: 'text', md: '## Buffers' },
      {
        type: 'text',
        md:
          'Put an emitter follower between a common-emitter stage and a heavy load and each part does what it is good at. The CE stage provides voltage gain and sees the follower’s *high* input impedance as its load, so its gain hardly drops. The follower provides current and presents a *low* output impedance to the load. A stage used this way is called a **buffer**.\n\n' +
          'Emitter followers turn up wherever a signal must be passed on without being loaded: output stages of audio amplifiers (as complementary pairs — see ' + A.lessonLink('power-amplifiers', 'power amplifiers') + '), the outputs of voltage regulators, and drivers for cables and LEDs.',
      },
      { type: 'figure', svg: bufferSvg(), caption: 'A stage with $R_C$ = 2.7 kΩ and a 470 Ω load. Connected straight to the load it loses 85 % of its output in its own collector resistor. With the follower of the example between them, the stage sees 4.67 kΩ instead of 470 Ω and about four times as much voltage reaches the load.' },
      {
        type: 'sim',
        id: 'amp-configurations',
        params: { config: 'cc', RL: 100 },
        caption: 'Here the load is only 100 Ω. The common-emitter stage’s gain collapses, while the emitter follower still delivers most of its input with a large current gain. Now pick **CB** and $R_s$ = 600 Ω — then 50 Ω — to see what a low input impedance does.',
      },
      { type: 'text', md: '## The Darlington pair' },
      {
        type: 'text',
        md:
          'Sometimes one β is not enough — a power transistor driving a loudspeaker may need an amp of emitter current, and with β = 50 that is 20 mA of base current, too much for a small driver stage. The fix is to let a second transistor supply that base current. In a [[Darlington pair]] the emitter of $Q_1$ feeds the base of $Q_2$ and the two collectors are joined:',
      },
      { type: 'figure', svg: darlingtonSvg(), caption: 'A Darlington pair behaves like a single transistor with an enormous current gain — and a base–emitter voltage of two junctions.' },
      {
        type: 'formula',
        tex: '\\beta_D = \\beta_1 \\beta_2 \\qquad V_{BE(D)} \\approx 1.4\\text{ V}',
        caption: 'Current gain and base–emitter voltage of a Darlington pair (the exact gain is $\\beta_1\\beta_2 + \\beta_1 + \\beta_2$, which is practically the same)',
        where: [
          ['\\beta_D', 'overall current gain'],
          ['\\beta_1, \\beta_2', 'current gains of the two transistors'],
          ['V_{BE(D)}', 'base–emitter voltage of the pair: two junction drops'],
        ],
      },
      {
        type: 'example',
        title: 'A Darlington follower for a loudspeaker',
        figure: { svg: dfollowerSvg(false), caption: 'The Darlington follower as given.' },
        problem: 'A Darlington pair with $\\beta_1$ = 100 and $\\beta_2$ = 40 is wired as an emitter follower and delivers 0.8 A peak into an 8 Ω loudspeaker. How much base current does the driver have to supply, and what input impedance does the pair present?',
        steps: [
          '$\\beta_D = 100 \\times 40 = 4000$.',
          'Base current at the peak: $0.8\\text{ A}/4000 = 0.2$ mA — easy for a small-signal stage.',
          '$Z_{in(base)} \\approx \\beta_D \\times R_L = 4000 \\times 8 = 32$ kΩ. The 8 Ω speaker looks like 32 kΩ to the driver.',
        ],
        answer: 'About 0.2 mA of base current; the speaker looks like about 32 kΩ',
        solved: { svg: dfollowerSvg(true), caption: 'Each transistor multiplies the current: 0.2 mA becomes 20 mA, and 20 mA becomes 0.8 A. The same factor of 4000 makes the 8 Ω loudspeaker look like 32 kΩ.' },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'The price of a Darlington',
        md: 'Two junctions in series mean $V_{BE}$ ≈ 1.4 V, and the pair can never saturate below about 0.7–1 V, so it wastes a little more voltage and power than a single transistor. It also switches off more slowly. Darlingtons are sold as single packages with three leads, both for small signals and for power.',
      },
      { type: 'text', md: '## The common-base amplifier' },
      { type: 'figure', svg: cbSvg(), caption: 'Common-base amplifier. The signal goes in at the emitter and out at the collector; $C_B$ holds the base at AC ground (its bias resistors are not shown).' },
      {
        type: 'text',
        md:
          'The third arrangement grounds the **base** for AC and feeds the signal into the **emitter**. In the [[common-base amplifier]] the input voltage appears across $r\'_e$ just as in the CE stage, so the collector current change — and the voltage gain — are the same size. But now raising the emitter voltage *reduces* $V_{BE}$, so the collector current falls and the collector voltage rises: the output is **in phase**.\n\n' +
          'The catch is the input. The source must supply the whole emitter current, not a base current, so it sees $r\'_e$ directly — a few ohms to a few tens of ohms.',
      },
      {
        type: 'formula',
        tex: "A_v = \\frac{r_c}{r'_e} \\qquad Z_{in} = R_E \\parallel r'_e \\approx r'_e \\qquad Z_{out} \\approx R_C \\qquad A_i \\approx \\alpha < 1",
        caption: 'Common-base stage (base at AC ground)',
        where: [
          ['r_c', '$R_C \\parallel R_L$ (Ω)'],
          ['Z_{in}', 'very low input impedance (Ω)'],
          ['\\alpha', 'fraction of emitter current that reaches the collector, just under 1'],
        ],
      },
      {
        type: 'text',
        md:
          'A gain of $r_c/r\'_e$ with an input impedance of $r\'_e$ is a poor match for most sources: with a 600 Ω source and a 25 Ω input, 96 % of the signal is lost before it arrives. Common-base stages are used where the source is itself low-impedance — a 50 Ω antenna or cable, or a current output — and at **high frequencies**, where the grounded base acts as a shield between output and input. You will meet it again in RF amplifiers and in the *cascode*, a CE stage stacked under a CB stage.',
      },
      { type: 'figure', svg: configsSvg(), caption: 'The same transistor wired three ways (bias parts left out). Each configuration is named after the terminal that is grounded for the signal, the one that is neither input nor output.' },
      {
        type: 'table',
        head: ['', 'Common emitter (CE)', 'Common collector (CC)', 'Common base (CB)'],
        rows: [
          ['Input → output', 'base → collector', 'base → emitter', 'emitter → collector'],
          ['Voltage gain', "high, $-r_c/r'_e$", 'just under 1', "high, $r_c/r'_e$"],
          ['Phase', '180° (inverted)', '0°', '0°'],
          ['Current gain', 'high (≈ β)', 'high (≈ β)', 'just under 1 (α)'],
          ['Power gain', 'highest', 'moderate', 'moderate'],
          ['Input impedance', 'medium (kΩ)', 'high (tens–hundreds of kΩ)', "very low (≈ $r'_e$)"],
          ['Output impedance', 'medium–high ($R_C$)', 'very low (ohms)', 'medium–high ($R_C$)'],
          ['Typical use', 'general voltage gain', 'buffer, output stage', 'RF, low-impedance sources'],
        ],
        caption: 'The three transistor amplifier configurations',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 50 Ω antenna must be connected to an amplifier with gain, matched as closely as possible to its impedance. Which configuration suits best?',
          choices: ['Common emitter', 'Common collector', 'Common base', 'Darlington follower'],
          answer: 2,
          explain: 'The common-base stage has an input impedance of only a few tens of ohms — close to 50 Ω — and still provides voltage gain. The follower has a high input impedance and no voltage gain.',
        },
      },
      {
        type: 'reveal',
        title: 'Why is the follower’s gain not exactly 1?',
        md: "The output is taken across $r_e$, but the input also has to drive the small junction resistance $r'_e$ in series with it. The two form a divider: $r_e/(r'_e + r_e)$. With a light load and a decent bias current $r'_e$ is a few ohms against hundreds, and the gain is 0.98–0.99. Heavy loads (small $r_e$) or tiny bias currents (large $r'_e$) pull it lower.",
      },
      { type: 'text', md: '## Build it yourself\n\nAn emitter follower is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'emitter-follower', height: 400 }, title: 'An emitter follower on the scope',
        caption: 'These are not the values of the worked example: here $V_{CC}$ = 12 V, $R_1$ = $R_2$ = 47 kΩ, $R_E$ (R3) = 4.7 kΩ and the load (R4) is 1 kΩ, so $I_E$ ≈ 1.1 mA and $r_e$ = 4.7 kΩ ∥ 1 kΩ = 825 Ω. The small-signal gain is 825/(23 + 825) ≈ 0.97, in phase. With the 0.5 V peak input the two traces match. Now set V1 to 1 V: the output reaches about +0.96 V but stops near −0.9 V, because $I_E r_e$ = 1.1 mA × 825 Ω ≈ 0.9 V. At 2 V the flat bottom is unmistakable; make R4 100 kΩ and the full swing passes again.' },
      {
        type: 'keypoints',
        items: [
          'Common collector = emitter follower: output from the emitter, $A_v = r_e/(r\'_e + r_e)$ ≈ 1, no phase inversion.',
          "$Z_{in(base)} = \\beta(r'_e + r_e)$ — high; $Z_{out} = R_E \\parallel \\left(r'_e + (R_s \\parallel R_1 \\parallel R_2)/\\beta\\right)$ — low. Current gain is large.",
          'A follower clips too: with an AC-coupled load its output can fall by no more than $I_E r_e$ before the transistor cuts off.',
          'Used as a buffer between a high-impedance stage and a low-impedance load.',
          'Darlington pair: $\\beta_D \\approx \\beta_1\\beta_2$, $V_{BE}$ ≈ 1.4 V; a tiny base current controls a large load current.',
          "Common base: input at the emitter, $A_v = r_c/r'_e$ in phase, $Z_{in} \\approx r'_e$ (very low), current gain ≈ α < 1; used for low-impedance sources and high frequencies.",
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why is the emitter follower also called a common-collector amplifier?',
        choices: [
          'Because the collector is connected to ground through a capacitor',
          'Because the collector is tied to the supply, which is an AC ground common to input and output',
          'Because the output is taken from the collector',
          'Because both transistors share one collector',
        ],
        answer: 1,
        explain: 'The collector goes straight to $V_{CC}$. An ideal supply has no AC voltage on it, so for the signal the collector is grounded — common to input and output.',
      },
      {
        type: 'tf',
        q: 'The output of an emitter follower is inverted relative to its input.',
        answer: false,
        explain: 'The emitter follows the base, 0.7 V lower: same phase, almost the same amplitude.',
      },
      {
        type: 'numeric',
        q: 'A Darlington pair is made from transistors with β = 120 and β = 25. What is its overall current gain (use $\\beta_1\\beta_2$)?',
        answer: 3000,
        calc: '120*25',
        tolerance: 0.01,
        explain: '$\\beta_D = 120 \\times 25 = 3000$.',
      },
      {
        type: 'numeric',
        q: "An emitter follower has $R_E$ = 1.5 kΩ, $I_E$ = 5 mA and β = 80, and is driven from a source whose resistance in parallel with the bias resistors is 2.4 kΩ. What is its output impedance?",
        answer: 34.2,
        calc: [{ expr: '25e-3/5e-3', label: "$r'_e$" }, { expr: 'Ans+2.4e3/80', label: "$r'_e$ + 2.4 kΩ/β" }, { expr: 'par(Ans,1.5e3)', label: '$Z_{out}$, in parallel with $R_E$' }],
        unit: 'Ω',
        tolerance: 0.02,
        explain: "$r'_e = 25/5 = 5$ Ω. $2400/80 = 30$ Ω, so $r'_e + 30 = 35$ Ω. In parallel with 1.5 kΩ: $35 \\times 1500/1535 = 34.2$ Ω.",
      },
      {
        type: 'multi',
        q: 'Which statements about the common-base amplifier are true? Select all that apply.',
        choices: ['Its input impedance is very low', 'Its current gain is slightly less than 1', 'It inverts the signal', 'Its voltage gain can be as large as a common-emitter stage’s'],
        answer: [0, 1, 3],
        explain: "Input impedance ≈ $r'_e$, current gain ≈ α, voltage gain $r_c/r'_e$ — but the output is **in phase**, not inverted.",
      },
      {
        type: 'match',
        q: 'Match each configuration with the property it is best known for.',
        pairs: [
          ['Common emitter', 'Voltage gain with phase inversion'],
          ['Common collector', 'Low output impedance, gain ≈ 1'],
          ['Common base', 'Very low input impedance'],
          ['Darlington pair', 'Current gain of $\\beta_1\\beta_2$'],
        ],
        explain: 'Compare the table in the lesson: each arrangement trades the same transistor’s properties differently.',
      },
      {
        type: 'mcq',
        q: 'A common-emitter stage with $R_C$ = 4.7 kΩ must drive a 50 Ω load. What is the best way to keep most of its gain?',
        choices: ['Add a swamping resistor', 'Remove the emitter bypass capacitor', 'Put an emitter follower between the stage and the load', 'Use a common-base stage as the load'],
        answer: 2,
        explain: 'The follower’s high input impedance barely loads the CE stage, and its low output impedance can drive the 50 Ω load.',
      },
      {
        type: 'order',
        q: 'Order these configurations from the **lowest** to the **highest** typical input impedance.',
        items: ['Common base', 'Common emitter (bypassed)', 'Emitter follower', 'Darlington emitter follower'],
        explain: "CB ≈ $r'_e$ (ohms); bypassed CE ≈ $\\beta r'_e$ (kΩ); follower ≈ $\\beta(r'_e + r_e)$; Darlington follower ≈ $\\beta_1\\beta_2 r_e$ — limited in practice by the bias resistors.",
      },
      { type: 'gen', exercise: 'amp-follower-zout' },
      { type: 'gen', exercise: 'amp-darlington' },
    ],
  });
})();
