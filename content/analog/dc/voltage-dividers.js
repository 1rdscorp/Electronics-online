/* Lesson: Voltage and current dividers (Analog → DC circuits). */
(function () {
  'use strict';
  const EL = window.EL;

  const F = EL.dcFigs;

  /* The divider rule on a three-resistor string: each resistor takes its fraction of the total. */
  function ruleSvg() {
    const b = F.start(540, 330, 'Three resistors of 1, 2 and 3 kilohms in series across 12 volts, with a bar showing their shares: 2, 4 and 6 volts, one sixth, two sixths and three sixths of the supply');
    const C = b.C;
    const xS = 76, xR = 214, ys = [40, 82, 166, 292];
    const col = [C.analog, C.accent, C.field], val = ['1 kΩ', '2 kΩ', '3 kΩ'], volts = [2, 4, 6];
    b.wire([[xS, 144], [xS, ys[0]], [xR, ys[0]]]);
    b.wire([[xR, ys[3]], [xS, ys[3]], [xS, 188]]);
    b.bat(xS, 144, xS, 188);
    b.text(xS - 22, 163, 'V_S', { a: 'r', b: 1, sz: 15 });
    b.text(xS - 22, 181, '12 V', { a: 'r', sz: 13, c: C.muted });
    b.text((xS + xR) / 2, ys[3] + 24, 'R_T = 1 + 2 + 3 = 6 kΩ', { sz: 13.5, b: 1 });
    for (let k = 0; k < 3; k++) {
      const y0 = ys[k], y1 = ys[k + 1], ym = (y0 + y1) / 2;
      b.res(xR, y0, xR, y1, { len: k ? 52 : 30, c: col[k], w: 2.4 });
      b.text(xR - 58, ym + 5, 'R_' + (k + 1), { a: 'r', b: 1, sz: 15, c: col[k] });
      b.text(xR - 16, ym + 5, val[k], { a: 'r', sz: 13, c: C.muted });
      b.box(300, y0, 22, y1 - y0, { r: 3, c: col[k], fill: col[k], op: 0.28, w: 1.6 });
      b.text(334, ym + 5, 'V_' + (k + 1) + ' = 12 V × ' + (k + 1) + '/6 = ' + volts[k] + ' V', { a: 'l', b: 1, sz: 13.5, c: col[k] });
    }
    ys.forEach((y) => b.line(xR + 10, y, 300, y, { c: C.muted, w: 1, dash: '3 4' }));
    [1, 2].forEach((k) => b.dot(xR, ys[k]));
    return b.svg();
  }

  /* A rotary potentiometer seen from the front, beside its symbol: 10 kΩ with the wiper 30 % of the way up. */
  function potSvg() {
    const b = F.start(680, 316, 'A rotary potentiometer and its symbol: a resistive track between terminals 1 and 3, and a wiper on terminal 2 that splits the track into R1 above it and R2 below it');
    const C = b.C;
    const rad = (d) => (d * Math.PI) / 180;
    // the part: body, track (two colors, split at the wiper), wiper arm, three terminals
    const cx = 170, cy = 128, rt = 66, aLo = 125, aHi = 415, aW = aLo + 0.3 * (aHi - aLo);
    const pt = (r, a) => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];
    const arc = (a0, a1, c) => {
      const p0 = pt(rt, a0), p1 = pt(rt, a1);
      b.raw('<path d="M' + p0[0].toFixed(1) + ',' + p0[1].toFixed(1) + ' A' + rt + ',' + rt + ' 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + '" style="fill:none;stroke:' + c + ';stroke-width:13"/>');
    };
    [-40, 0, 40].forEach((dx, k) => {
      b.box(cx + dx - 7, cy + 84, 14, 44, { r: 3, c: C.ink, w: 2, fill: C.bg });
      b.text(cx + dx, cy + 148, String(k + 1), { b: 1, sz: 15 });
    });
    b.raw('<circle cx="' + cx + '" cy="' + cy + '" r="92" style="fill:' + C.panel + ';stroke:' + C.ink + ';stroke-width:2.2"/>');
    arc(aLo, aW, C.accent);
    arc(aW, aHi, C.analog);
    [aLo, aHi].forEach((a, k) => {
      const p = pt(rt, a);
      b.line(p[0], p[1], cx + (k ? 40 : -40), cy + 90, { c: C.ink, w: 3 });
    });
    b.line(cx, cy, cx, cy + 90, { c: C.ink, w: 3, dash: '5 4' });
    const pw = pt(rt, aW);
    b.line(cx, cy, pw[0], pw[1], { c: C.ink, w: 5 });
    b.dot(pw[0], pw[1], { r: 6.5 });
    b.raw('<circle cx="' + cx + '" cy="' + cy + '" r="15" style="fill:' + C.bg + ';stroke:' + C.ink + ';stroke-width:2.2"/>');
    b.loop(cx, cy, 30, { c: C.muted, from: -70, sweep: 110, w: 1.8, head: 7 });
    b.text(cx - 8, cy + 40, 'shaft', { a: 'r', sz: 12.5, c: C.muted });
    b.line(pw[0] - 8, pw[1] - 8, 44, 40, { c: C.muted, w: 1.2 });
    b.text(8, 32, 'wiper', { a: 'l', sz: 13, b: 1 });
    b.line(cx + 76, cy - 60, 268, 40, { c: C.muted, w: 1.2 });
    b.text(250, 32, 'resistive track', { a: 'l', sz: 13, b: 1 });
    // the symbol, with the same colors
    const x = 520, y0 = 52, y1 = 92, y2 = 212, y3 = 252, n = 10, yw = y1 + 0.7 * (y2 - y1);
    const top = [[x, y0], [x, y1]], bot = [[x, yw]];
    for (let k = 0; k < n; k++) (k < 7 ? top : bot).push([x + (k % 2 ? 8 : -8), y1 + ((y2 - y1) * (k + 0.5)) / n]);
    top.push([x, yw]);
    bot.push([x, y2], [x, y3]);
    b.wire(top, { c: C.analog, w: 2.6 });
    b.wire(bot, { c: C.accent, w: 2.6 });
    b.arrow(x + 62, yw, x + 12, yw, { head: 10, w: 2.2 });
    b.line(x + 62, yw, x + 88, yw);
    b.term(x, y0); b.term(x, y3); b.term(x + 88, yw);
    b.text(x + 14, y0 + 5, '3', { a: 'l', b: 1, sz: 15 });
    b.text(x + 30, y0 + 5, 'V_{in} = 10 V', { a: 'l', sz: 13, c: C.muted });
    b.text(x + 14, y3 + 5, '1', { a: 'l', b: 1, sz: 15 });
    b.text(x + 30, y3 + 5, '0 V', { a: 'l', sz: 13, c: C.muted });
    b.text(x + 88, yw - 14, '2', { b: 1, sz: 15 });
    b.text(x + 88, yw + 26, 'V_{out}', { sz: 13.5, b: 1, c: C.accent });
    b.text(x + 88, yw + 44, '= 3 V', { sz: 13, c: C.muted });
    b.text(x - 22, 126, 'R_1', { a: 'r', b: 1, sz: 15, c: C.analog });
    b.text(x - 22, 144, '7 kΩ', { a: 'r', sz: 13, c: C.muted });
    b.text(x - 22, 190, 'R_2', { a: 'r', b: 1, sz: 15, c: C.accent });
    b.text(x - 22, 208, '3 kΩ', { a: 'r', sz: 13, c: C.muted });
    b.text(x + 20, 304, 'its symbol (10 kΩ, wiper 30 % of the way up)', { sz: 13, c: C.muted });
    b.text(cx, 304, 'the part, seen from the front', { sz: 13, c: C.muted });
    return b.svg();
  }

  /* The same two resistors as a voltage divider (series) and as a current divider (parallel). */
  function twoDividersSvg() {
    const b = F.start(724, 322, 'A 1 kilohm and a 3 kilohm resistor in series across 12 volts take 3 and 9 volts; the same two resistors in parallel share 12 milliamps as 9 and 3 milliamps');
    const C = b.C;
    const share = (x, y, w, h, c, label, lx, ly, a) => {
      b.box(x, y, w, h, { r: 3, c, fill: c, op: 0.28, w: 1.6 });
      b.text(lx, ly, label, { a, b: 1, sz: 13.5, c });
    };
    // voltage divider
    b.panel(4, 8, 352, 306, 'Voltage divider: the resistors in series');
    b.text(18, 52, 'V_1 = 12 V × 1 / (1 + 3) = 3 V', { a: 'l', sz: 13, c: C.muted });
    {
      const xS = 70, xR = 186, yT = 84, yM = 134, yB = 284;
      b.wire([[xS, 162], [xS, yT], [xR, yT]]);
      b.wire([[xR, yB], [xS, yB], [xS, 206]]);
      b.bat(xS, 162, xS, 206);
      b.text(xS - 22, 189, '12 V', { a: 'r', b: 1, sz: 14 });
      b.res(xR, yT, xR, yM, { len: 36, c: C.analog, w: 2.4 });
      b.res(xR, yM, xR, yB, { len: 52, c: C.accent, w: 2.4 });
      b.dot(xR, yM);
      b.text(xR - 16, 106, 'R_1', { a: 'r', b: 1, sz: 15, c: C.analog });
      b.text(xR - 16, 124, '1 kΩ', { a: 'r', sz: 13, c: C.muted });
      b.text(xR - 16, 206, 'R_2', { a: 'r', b: 1, sz: 15, c: C.accent });
      b.text(xR - 16, 224, '3 kΩ', { a: 'r', sz: 13, c: C.muted });
      b.line(xR + 8, yT, 262, yT, { c: C.muted, w: 1, dash: '3 4' });
      b.line(xR + 8, yM, 262, yM, { c: C.muted, w: 1, dash: '3 4' });
      b.line(xR + 8, yB, 262, yB, { c: C.muted, w: 1, dash: '3 4' });
      share(262, yT, 22, yM - yT, C.analog, 'V_1 = 3 V', 292, (yT + yM) / 2 + 5, 'l');
      share(262, yM, 22, yB - yM, C.accent, 'V_2 = 9 V', 292, (yM + yB) / 2 + 5, 'l');
    }
    // current divider
    b.panel(368, 8, 352, 306, 'Current divider: the resistors in parallel');
    b.text(382, 52, 'I_1 = 12 mA × 3 / (1 + 3) = 9 mA', { a: 'l', sz: 13, c: C.muted });
    {
      const xI = 404, x1 = 520, x2 = 630, yT = 98, yB = 234;
      b.wire([[xI, yT], [x2, yT], [x2, yT + 30]]);
      b.wire([[xI, yB], [x2, yB]]);
      b.term(xI, yT); b.term(xI, yB);
      b.flow(456, yT, 1, 0, C.ink);
      b.text(456, yT - 13, '12 mA', { b: 1, sz: 13.5 });
      b.flow(456, yB, -1, 0, C.ink);
      b.line(x1, yT, x1, yT + 30);
      b.res(x1, yT + 30, x1, yB, { len: 50, c: C.analog, w: 2.4 });
      b.res(x2, yT + 30, x2, yB, { len: 50, c: C.accent, w: 2.4 });
      b.dot(x1, yT); b.dot(x1, yB);
      b.arrow(x1, yT + 6, x1, yT + 31, { c: C.analog, w: 4.5, head: 12 });
      b.arrow(x2, yT + 10, x2, yT + 30, { c: C.accent, w: 2, head: 8 });
      b.text(x1 + 15, yT + 28, '9 mA', { a: 'l', b: 1, sz: 13.5, c: C.analog });
      b.text(x2 + 13, yT + 28, '3 mA', { a: 'l', b: 1, sz: 13.5, c: C.accent });
      b.text(x1 + 16, 186, 'R_1', { a: 'l', b: 1, sz: 15, c: C.analog });
      b.text(x1 + 16, 204, '1 kΩ', { a: 'l', sz: 13, c: C.muted });
      b.text(x2 + 16, 186, 'R_2', { a: 'l', b: 1, sz: 15, c: C.accent });
      b.text(x2 + 16, 204, '3 kΩ', { a: 'l', sz: 13, c: C.muted });
      const bx = 414, bw = 280, by = 262;
      share(bx, by, bw * 0.75, 22, C.analog, 'I_1 = 9 mA', bx + bw * 0.375, by + 42, 'm');
      share(bx + bw * 0.75, by, bw * 0.25, 22, C.accent, 'I_2 = 3 mA', bx + bw * 0.875, by + 42, 'm');
    }
    return b.svg();
  }

  /* Why the load lowers the output: R_L is in parallel with R_2, so the bottom of the divider shrinks. */
  function loadedSvg() {
    const b = F.start(724, 300, 'A divider with a load resistor across R2, and the same circuit with R2 and the load replaced by one smaller resistor, R2 in parallel with RL');
    const C = b.C;
    const base = (x0, title) => {
      const xS = x0 + 66, xR = x0 + 158, yT = 76, yM = 156, yB = 250;
      b.panel(x0, 8, 336, 284, title);
      b.wire([[xS, 141], [xS, yT], [xR, yT]]);
      b.wire([[xR, yB], [xS, yB], [xS, 185]]);
      b.bat(xS, 141, xS, 185);
      b.text(xS - 22, 168, 'V_{in}', { a: 'r', b: 1, sz: 15 });
      b.res(xR, yT, xR, yM, { len: 48 });
      b.text(xR - 16, (yT + yM) / 2 + 5, 'R_1', { a: 'r', b: 1, sz: 15 });
      b.gnd(xR, yB);
      return { xS, xR, yT, yM, yB };
    };
    {
      const g = base(4, 'A load across the output');
      const xL = g.xR + 78, xO = g.xR + 132;
      b.res(g.xR, g.yM, g.xR, g.yB, { len: 48 });
      b.wire([[g.xR, g.yM], [xO, g.yM]]);
      b.res(xL, g.yM, xL, g.yB, { len: 48, c: C.field, w: 2.4 });
      b.line(g.xR, g.yB, xL, g.yB);
      b.dot(g.xR, g.yM); b.dot(xL, g.yM); b.dot(g.xR, g.yB);
      b.term(xO, g.yM);
      b.text(xO, g.yM - 14, 'V_{out}', { b: 1, sz: 15, c: C.accent });
      b.text(g.xR - 16, (g.yM + g.yB) / 2 + 5, 'R_2', { a: 'r', b: 1, sz: 15 });
      b.text(xL + 16, (g.yM + g.yB) / 2 + 5, 'R_L', { a: 'l', b: 1, sz: 15, c: C.field });
      b.box(g.xR - 50, g.yM + 12, xL - g.xR + 100, g.yB - g.yM - 22, { c: C.field, dash: '6 5', r: 12 });
      b.text((g.xR + xL) / 2, g.yM + 31, 'same two', { sz: 12.5, c: C.field });
      b.text((g.xR + xL) / 2, g.yM + 47, 'nodes', { sz: 12.5, c: C.field });
    }
    b.arrow(346, 150, 370, 150, { c: C.muted, head: 9, w: 2.4 });
    {
      const g = base(376, 'What the divider now is');
      const xO = g.xR + 132;
      b.res(g.xR, g.yM, g.xR, g.yB, { len: 48, c: C.field, w: 2.4 });
      b.wire([[g.xR, g.yM], [xO, g.yM]]);
      b.dot(g.xR, g.yM);
      b.term(xO, g.yM);
      b.text(xO, g.yM - 14, 'V_{out}', { b: 1, sz: 15, c: C.accent });
      b.text(g.xR + 18, (g.yM + g.yB) / 2 - 4, 'R_2 ∥ R_L', { a: 'l', b: 1, sz: 15, c: C.field });
      b.text(g.xR + 18, (g.yM + g.yB) / 2 + 15, 'smaller than R_2,', { a: 'l', sz: 13, c: C.muted });
      b.text(g.xR + 18, (g.yM + g.yB) / 2 + 32, 'so V_{out} is lower', { a: 'l', sz: 13, c: C.muted });
    }
    return b.svg();
  }

  /* Output of the 12 V, 2 kΩ / 1 kΩ divider of the example against the load resistance (from the loaded-divider formula). */
  function loadPlotSvg() {
    const b = F.start(640, 330, 'Plot of the output of the 12 volt, 2 kilohm over 1 kilohm divider against load resistance from 100 ohms to 100 kilohms: 2.4 volts with a 1 kilohm load, 3.75 volts with 10 kilohms, approaching the unloaded 4 volts');
    const C = b.C;
    const Vin = 12, R1 = 2000, R2 = 1000;
    const vout = (RL) => { const p = (R2 * RL) / (R2 + RL); return (Vin * p) / (R1 + p); };
    const P = b.plot({ x: 70, y: 34, w: 520, h: 232, x0: 100, x1: 100000, y0: 0, y1: 4.5, log: true });
    b.raw('<rect x="' + P.X(10000).toFixed(1) + '" y="34" width="' + (P.X(100000) - P.X(10000)).toFixed(1) + '" height="232" style="fill:' + C.good + ';opacity:0.12"/>');
    P.yticks([0, 1, 2, 3, 4], (v) => v + ' V');
    P.xticks([100, 1000, 10000, 100000], (v) => (v < 1000 ? v + ' Ω' : v / 1000 + ' kΩ'));
    P.axes();
    P.curve(() => (Vin * R2) / (R1 + R2), 100, 100000, { c: C.muted, w: 1.8, dash: '6 5', n: 2 });
    P.curve(vout, 100, 100000, { c: C.accent, w: 2.8 });
    b.text(P.X(100) + 12, P.Y(4) - 9, 'no load: 4.0 V', { a: 'l', sz: 13, c: C.muted });
    b.text(P.X(31600), P.Y(0.45), 'R_L ≥ 10 R_2', { sz: 13, b: 1, c: C.good });
    b.text(P.X(31600), P.Y(0.45) + 17, 'a stiff divider', { sz: 13, c: C.good });
    [[1000, '1 kΩ load: 2.4 V', '40 % low'], [10000, '10 kΩ load: 3.75 V', 'about 6 % low']].forEach((p, k) => {
      const v = vout(p[0]);
      b.dot(P.X(p[0]), P.Y(v), { c: C.accent, r: 5 });
      b.text(P.X(p[0]) + 12, P.Y(v) + 22, p[1], { a: k ? 'm' : 'l', sz: 13, b: 1, c: C.accent });
      b.text(P.X(p[0]) + 12, P.Y(v) + 39, p[2], { a: k ? 'm' : 'l', sz: 12.5, c: C.muted });
    });
    b.text(70, 20, 'V_{out}', { a: 'l', sz: 13.5, b: 1 });
    b.text(P.X(3162), 312, 'load resistance R_L', { sz: 13 });
    return b.svg();
  }

  EL.lesson({
    id: 'voltage-dividers',
    subcategory: 'dc-circuits',
    title: 'Voltage and current dividers',
    summary: 'Get any fraction of a voltage from two resistors — and see why a load pulls it down.',
    level: 'beginner',
    minutes: 35,
    objectives: [
      'Use the voltage-divider rule to find the voltage across any series resistor without finding the current first',
      'Design a two-resistor divider for a wanted output voltage',
      'Explain how a potentiometer works as an adjustable divider',
      'Use the current-divider rule for two parallel branches',
      'Calculate the output of a loaded divider and explain the loading effect',
    ],
    references: [
      { book: 'grob', where: 'Chapter 7, Voltage Dividers and Current Dividers (sections 7-1 to 7-5)' },
      { book: 'floyd', where: 'Chapter 4, section 4-7 Voltage Dividers; Chapter 5, section 5-6 Current Dividers; Chapter 6, sections 6-3 and 6-4 (resistive loads and voltmeter loading)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.12.2 to 2.12.5, including 2.12.5 Multiple Voltage Dividers)' },
    ],
    tags: ['voltage divider', 'current divider', 'potentiometer', 'loading'],
    blocks: [
      { type: 'text', md:
        'In the series-circuit lesson you saw that a string of resistors shares the supply voltage **in proportion to the resistances**. That is not just a side effect — it is one of the most useful tricks in electronics. Two resistors in series, with a connection taken from the point between them, give you a fixed fraction of the input voltage. That is a [[voltage divider]].\n\n' +
        'Dividers set bias voltages for transistors, scale a 12 V signal down to what a microcontroller can read, and sit inside every volume knob.' },
      { type: 'sim', id: 'voltage-divider', params: { mode: 'fixed', loaded: false }, title: 'A two-resistor divider',
        caption: 'The tank on the right shows the potential at each point: the input is shared between R₁ and R₂, and the output is the level at the tap between them. Change R₂ and watch the share move.' },

      { type: 'text', md:
        '## The voltage-divider rule\n\n' +
        'You could find the current first and then multiply — but the ratio does it in one step. The voltage across any series resistor is the supply voltage times that resistor’s **fraction of the total resistance**:' },
      { type: 'formula', tex: 'V_x = V_S \\times \\frac{R_x}{R_T}', caption: 'Voltage-divider rule — any number of series resistors.',
        where: [['V_x', 'voltage across resistor x, V'], ['V_S', 'total voltage across the string, V'], ['R_x', 'the resistor you want, Ω'], ['R_T', 'sum of all the series resistors, Ω']] },
      { type: 'figure', svg: ruleSvg(),
        caption: 'The rule on a string of three. The supply is shared like the resistance: $R_3$ is three sixths of the 6 kΩ total, so it takes three sixths of the 12 V. No current had to be calculated.' },
      { type: 'text', md:
        'For the usual two-resistor divider, the output is taken across the **bottom** resistor $R_2$:' },
      { type: 'formula', tex: 'V_{out} = V_{in} \\times \\frac{R_2}{R_1 + R_2}', caption: 'Two-resistor (unloaded) voltage divider.',
        where: [['V_{out}', 'output, measured across $R_2$, V'], ['V_{in}', 'input voltage, V'], ['R_1', 'top resistor, Ω'], ['R_2', 'bottom resistor, Ω']] },
      { type: 'callout', kind: 'tip', title: 'Ratios, not values', md:
        'Only the **ratio** matters for an unloaded divider: 1 kΩ + 1 kΩ and 100 kΩ + 100 kΩ both give exactly half. The values decide how much current the divider wastes — and, as you will see below, how easily a load pulls it down.' },

      { type: 'example', title: 'Designing a 3 V reference from 9 V',
        problem: 'You need about 3 V from a 9 V battery. Choose $R_1$ and $R_2$, with $R_2$ = 10 kΩ.',
        steps: [
          'You want $V_{out}/V_{in}$ = 3/9 = 1/3, so $R_2$ must be one third of the total: $R_1 + R_2 = 3R_2$, i.e. $R_1 = 2R_2$.',
          'With $R_2$ = 10 kΩ, $R_1$ = **20 kΩ**.',
          'Check: $V_{out}$ = 9 × 10/(20 + 10) = **3.0 V** ✓. The divider draws 9 V / 30 kΩ = 0.3 mA from the battery.',
          'If you only stock E12 values, 22 kΩ gives 9 × 10/32 = 2.81 V; 18 kΩ gives 3.21 V. Pick whichever error is acceptable, or use two resistors in series for $R_1$.',
        ],
        answer: '$R_1$ = 20 kΩ, $R_2$ = 10 kΩ gives 3.0 V.' },
      { type: 'check', question: { type: 'numeric',
        q: 'A divider has $R_1$ = 6.8 kΩ on top and $R_2$ = 3.2 kΩ on the bottom, fed from 15 V. What is $V_{out}$?',
        answer: 4.8, unit: 'V', tolerance: 0.02,
        calc: '15*3.2/(6.8+3.2)',
        explain: '$V_{out}$ = 15 × 3.2/(6.8 + 3.2) = 15 × 0.32 = **4.8 V**.' } },

      { type: 'text', md:
        '## The potentiometer: an adjustable divider\n\n' +
        'A [[potentiometer]] is a resistive track with a sliding contact (the **wiper**) between its ends. Connect the ends across $V_{in}$ and the wiper splits the track into two parts — a top part and a bottom part. They are $R_1$ and $R_2$ of a divider whose ratio you set by turning the knob. With the wiper at the bottom the output is 0 V; at the top it is the full input; in between it is proportional to the wiper position (for a linear track).' },
      { type: 'figure', svg: potSvg(),
        caption: 'Inside a rotary potentiometer. The wiper (terminal 2) rides on the track between the end terminals 1 and 3 and splits it in two. The two colors are the same pieces of track in the part and in the symbol: $R_1$ above the wiper, $R_2$ below it.' },
      { type: 'sim', id: 'voltage-divider', params: { mode: 'pot', Rpot: 10000, wiper: 0.3 }, title: 'A potentiometer as a divider',
        caption: 'Drag the wiper position: the track above the wiper (R₁) and the track below it (R₂) always add up to the full potentiometer resistance, and the output follows the wiper. Then connect the load: the output sags, and it is no longer simply proportional to the wiper position.' },

      { type: 'text', md:
        '## The current divider\n\n' +
        'Parallel branches share a total current in the same way series resistors share a voltage — but **upside down**: the smaller resistance takes the larger share, because it is the easier path. For two branches, each branch gets the total times the **other** resistor over the sum:' },
      { type: 'formula', tex: 'I_1 = I_T \\times \\frac{R_2}{R_1 + R_2}', caption: 'Two-branch current divider — note the *opposite* resistor on top. Likewise $I_2 = I_T R_1/(R_1 + R_2)$.',
        where: [['I_1', 'current in the branch with $R_1$, A'], ['I_T', 'total current entering the pair, A'], ['R_1, R_2', 'branch resistances, Ω']] },
      { type: 'figure', svg: twoDividersSvg(),
        caption: 'The same two resistors, connected both ways. In series the 3 kΩ resistor takes three quarters of the voltage. In parallel the shares swap: the 1 kΩ resistor, the easier path, takes three quarters of the current.' },
      { type: 'text', md:
        'With more than two branches it is cleaner to use conductances: each branch takes its share of the total conductance, $I_x = I_T \\, G_x / G_T$.' },
      { type: 'example', title: 'Splitting 30 mA',
        problem: 'A current of 30 mA enters a 1 kΩ resistor in parallel with a 2 kΩ resistor. How does it divide?',
        steps: [
          '$I_{1k}$ = 30 mA × 2 kΩ/(1 kΩ + 2 kΩ) = **20 mA**.',
          '$I_{2k}$ = 30 mA × 1 kΩ/(3 kΩ) = **10 mA**.',
          'Check: 20 + 10 = 30 mA (KCL) ✓, and both branches have the same voltage: 20 mA × 1 kΩ = 10 mA × 2 kΩ = 20 V ✓.',
        ],
        answer: '20 mA through the 1 kΩ, 10 mA through the 2 kΩ.' },
      { type: 'callout', kind: 'warning', title: 'The classic slip: the wrong resistor on top', md:
        'In the **voltage** divider, the resistor you measure across goes on top of the fraction. In the **current** divider it is the *other* resistor. Mix them up and you get the share of the wrong part.\n\n' +
        'A ten-second check catches it: in series the **larger** resistor takes the larger voltage; in parallel the **smaller** resistor takes the larger current. If your answer says the opposite, the fraction is upside down.' },

      { type: 'text', md:
        '## The loaded divider\n\n' +
        'The divider rule assumes nothing is connected to the output. In real life you connect *something* — a load resistor $R_L$, a transistor base, a meter — and it draws current. Electrically, $R_L$ is **in parallel with $R_2$**. That parallel pair is smaller than $R_2$ alone, so it gets a smaller share of the input, and the output **drops**. This is the [[loading effect]].' },
      { type: 'figure', svg: loadedSvg(),
        caption: '$R_2$ and $R_L$ are joined at both ends, so they are in parallel. Replace the pair by one resistor and you have an ordinary divider again, with a smaller bottom resistor.' },
      { type: 'formula', tex: 'V_{out} = V_{in} \\times \\frac{R_2 \\parallel R_L}{R_1 + R_2 \\parallel R_L}', caption: 'Loaded voltage divider.',
        where: [['R_L', 'load resistance connected across the output, Ω'], ['R_2 \\parallel R_L', '$R_2$ and $R_L$ in parallel $= R_2R_L/(R_2 + R_L)$, Ω']] },
      { type: 'sim', id: 'voltage-divider', params: { mode: 'fixed', Vin: 10, R1: 10000, R2: 10000, RL: 10000, loaded: true }, title: 'Loading a divider',
        caption: 'Switch the load in and out. The dashed line marks the unloaded output; the red arrow is the sag. Now make the load ten times bigger than R₂ and see how small the sag becomes.' },
      { type: 'example', title: 'How much does a load pull it down?',
        problem: 'A divider of $R_1$ = 2 kΩ and $R_2$ = 1 kΩ runs from 12 V. Find $V_{out}$ unloaded, with a 1 kΩ load, and with a 10 kΩ load.',
        steps: [
          'Unloaded: 12 × 1/(2 + 1) = **4.0 V**.',
          '1 kΩ load: $R_2 \\parallel R_L$ = 1k ∥ 1k = 500 Ω. $V_{out}$ = 12 × 0.5/(2 + 0.5) = **2.4 V** — 40 % low.',
          '10 kΩ load: 1k ∥ 10k = 909 Ω. $V_{out}$ = 12 × 0.909/(2 + 0.909) = **3.75 V** — about 6 % low.',
        ],
        answer: '4.0 V unloaded; 2.4 V with 1 kΩ; 3.75 V with 10 kΩ.' },
      { type: 'figure', svg: loadPlotSvg(),
        caption: 'The divider of the example with every load from 100 Ω to 100 kΩ. A small load resistance drags the output far below 4 V; in the shaded region, where the load is at least ten times $R_2$, the output is nearly the unloaded value.' },
      { type: 'callout', kind: 'key', title: 'The ten-times rule', md:
        'Keep the load at least **ten times larger** than the bottom resistor ($R_L \\ge 10R_2$) and the output stays within about 10 % of the unloaded value. A divider that holds its voltage like this is called *stiff*. (What the load really works against is $R_1 \\parallel R_2$; that is never more than $R_2$, so the ten-times rule is always on the safe side.) If the load is too small, use smaller divider resistors (more wasted current) or put a buffer — an op-amp [[voltage follower]] — between divider and load.' },
      { type: 'callout', kind: 'note', title: 'Meters load circuits too', md:
        'A voltmeter is a load. A digital multimeter typically has about 10 MΩ of input resistance, which hardly disturbs a divider made of kilohms — but across a 1 MΩ resistor it causes a noticeable error.' },
      { type: 'check', question: { type: 'mcq',
        q: 'A 10 kΩ / 10 kΩ divider gives 5.0 V unloaded. Which load changes the output the **least**?',
        choices: ['1 kΩ', '10 kΩ', '47 kΩ', '1 MΩ'], answer: 3,
        explain: 'The larger the load, the less current it draws and the less it lowers $R_2 \\parallel R_L$. 1 MΩ is 100× $R_2$, so the output is only about 0.5 % low (4.98 V).' } },

      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'loaded-divider', height: 400 }, title: 'A loaded divider you can rewire',
        caption: 'Select the potentiometer and drag its slider, then click the switch to connect the 10 kΩ load and watch the output sag. Every part can be changed, moved or replaced.' },
      { type: 'keypoints', items: [
        'Voltage-divider rule: $V_x = V_S\\,R_x/R_T$; two resistors: $V_{out} = V_{in}R_2/(R_1+R_2)$.',
        'Only the ratio sets an unloaded divider’s output; the values set its current and stiffness.',
        'A potentiometer is a divider whose ratio is set by the wiper position.',
        'Current divider: the smaller resistance takes the bigger share; $I_1 = I_T R_2/(R_1+R_2)$.',
        'A load sits in parallel with $R_2$ and pulls the output down — the loading effect.',
        'Keep $R_L \\ge 10R_2$ for a stiff divider, or buffer the output.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'A divider has $R_1$ = 3 kΩ and $R_2$ = 1 kΩ across 20 V. What is the voltage across $R_2$?',
        answer: 5, unit: 'V', tolerance: 0.02,
        calc: '20*1/(3+1)',
        explain: '$V_{out}$ = 20 × 1/(3 + 1) = **5 V**.' },
      { type: 'numeric', q: 'Three resistors of 1 kΩ, 2 kΩ and 7 kΩ are in series across 50 V. Using the divider rule, what is the voltage across the 2 kΩ resistor?',
        answer: 10, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '1+2+7', label: '$R_T$ in kΩ' }, { expr: '50*2/Ans', label: 'Divider rule' }],
        explain: '$R_T$ = 10 kΩ, so $V$ = 50 × 2/10 = **10 V**. No need to find the current first.' },
      { type: 'tf', q: 'A 1 kΩ + 1 kΩ divider and a 1 MΩ + 1 MΩ divider give the same unloaded output.',
        answer: true, explain: 'Both have the ratio 1/2. They differ in current drawn (1000× different) and in how easily a load pulls them down.' },
      { type: 'numeric', q: 'A total of 12 mA divides between 3 kΩ and 6 kΩ in parallel. How much current flows in the 3 kΩ branch?',
        answer: 0.008, unit: 'A', tolerance: 0.02,
        calc: '12e-3*6/(3+6)',
        explain: '$I_{3k}$ = 12 mA × 6/(3 + 6) = **8 mA** (the smaller resistor takes the bigger share). The 6 kΩ branch carries 4 mA.' },
      { type: 'mcq', q: 'A load resistor is connected across the output of a voltage divider. What happens to $V_{out}$?',
        choices: ['It rises', 'It falls', 'It stays the same', 'It reverses polarity'], answer: 1,
        explain: 'The load is in parallel with $R_2$, which lowers the bottom resistance and its share of the input voltage.' },
      { type: 'numeric', q: 'A 10 kΩ / 10 kΩ divider runs from 10 V. What is the output with a 10 kΩ load connected?',
        answer: 3.333, unit: 'V', tolerance: 0.02,
        calc: [{ expr: 'par(10e3,10e3)', label: '10 kΩ ∥ 10 kΩ', unit: 'Ω' }, { expr: '10*Ans/(10e3+Ans)', label: 'Loaded output' }],
        explain: '10k ∥ 10k = 5 kΩ, so $V_{out}$ = 10 × 5/(10 + 5) = **3.33 V** — down from 5 V unloaded.' },
      { type: 'multi', q: 'Which of these make a divider’s output **less** sensitive to its load? (Select all that apply.)',
        choices: ['Using smaller values for R₁ and R₂ with the same ratio', 'Using a larger load resistance', 'Adding a voltage follower between the divider and the load', 'Using larger values for R₁ and R₂ with the same ratio'],
        answer: [0, 1, 2], explain: 'Smaller divider resistors (or a bigger load) make $R_L$ relatively large compared with $R_2$. A follower draws almost no current from the divider. Bigger divider resistors make loading **worse**.' },
      { type: 'match', q: 'A potentiometer is connected across 10 V. Match each wiper position (measured from the bottom end) with the output.',
        pairs: [['Bottom end', '0 V'], ['One quarter up', '2.5 V'], ['Half way', '5 V'], ['Top end', '10 V']],
        explain: 'With no load, a linear potentiometer is a divider whose ratio equals the wiper position.' },
      { type: 'gen', exercise: 'voltage-divider-output' },
      { type: 'gen', exercise: 'loaded-divider-output' },
    ],
  });
})();
