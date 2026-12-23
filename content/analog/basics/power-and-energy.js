/* Lesson: Electric power and energy */
(function () {
  'use strict';
  const F = EL.basicsFigs;

  const oneR = F.oneR;

  /* Energy as power × time: two lamps that use the same energy, drawn as two rectangles of equal area. */
  function energySvg() {
    const b = F.start(720, 268, 'Two graphs of power against time with the same scales. A 100 watt lamp running for 1 hour is a tall narrow rectangle; a 10 watt lamp running for 10 hours is a low wide one. Both have the same area: 360,000 joules');
    const C = b.C;
    const draw = (x0, title, p, hours, l1, lx, ly) => {
      b.panel(x0, 10, 345, 248, title);
      const P = b.plot({ x: x0 + 62, y: 60, w: 258, h: 150, x0: 0, x1: 10.5, y0: 0, y1: 110 });
      P.xticks([0, 2, 4, 6, 8, 10], (v) => v + ' h');
      P.yticks([0, 50, 100], (v) => v + ' W');
      P.area(0, 0, hours, p, { fill: C.accent, op: 0.22, c: C.accent, w: 2.2 });
      P.axes();
      b.text(P.X(lx), P.Y(ly), l1, { a: 'l', sz: 13, c: C.muted });
      b.text(P.X(lx), P.Y(ly) + 19, '= 360,000 J', { a: 'l', b: 1, sz: 14.5, c: C.accent });
      b.text(x0 + 62, 50, 'power', { sz: 12.5, c: C.muted });
      b.text(x0 + 191, 246, 'time', { sz: 12.5, c: C.muted });
    };
    draw(10, '100 W lamp for 1 hour', 100, 1, '100 W × 3600 s', 1.5, 78);
    draw(365, '10 W lamp for 10 hours', 10, 10, '10 W × 36,000 s', 3, 52);
    return b.svg();
  }

  /* P = V × I for a 120 V, 12.5 A space heater: joules per coulomb times coulombs per second. */
  function heaterSvg() {
    const b = F.start(720, 226, 'A space heater on a 120 volt outlet draws 12.5 amperes. Each coulomb delivers 120 joules, and 12.5 coulombs pass every second, so the heater takes 1500 joules every second: 1500 watts');
    const C = b.C;
    const yT = 66, yB = 166;
    b.box(26, 78, 84, 76, { c: C.ink, fill: C.panel, r: 8 });
    b.text(68, 112, 'outlet', { b: 1, sz: 13.5 });
    b.text(68, 131, '120 V', { b: 1, sz: 13.5, c: C.accent });
    b.wire([[110, 94], [130, 94], [130, yT], [236, yT]]);
    b.wire([[236, yB], [130, yB], [130, 138], [110, 138]]);
    b.res(236, yT, 236, yB, { len: 54 });
    b.text(252, 121, 'heater', { a: 'l', sz: 13, c: C.muted });
    b.flow(180, yT, 1, 0);
    b.text(180, yT - 13, '12.5 A', { b: 1, sz: 14, c: C.analog });
    const boxes = [[330, 'V = 120 V', '120 joules', 'per coulomb', C.accent], [466, 'I = 12.5 A', '12.5 coulombs', 'per second', C.analog], [602, 'P = 1500 W', '1500 joules', 'per second', C.ink]];
    boxes.forEach(([x, head, l1, l2, col], k) => {
      b.box(x, 72, 108, 88, { c: col, fill: C.panel, r: 10, w: 2 });
      b.text(x + 54, 98, head, { b: 1, sz: 14.5, c: col });
      b.text(x + 54, 123, l1, { sz: 13 });
      b.text(x + 54, 141, l2, { sz: 13 });
      if (k < 2) b.text(x + 122, 123, k ? '=' : '×', { b: 1, sz: 20 });
    });
    b.text(520, 196, 'the coulombs cancel: joules per second are watts', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* One resistor, three formulas, the same answer; and P = V²/R for that resistor as a curve. */
  function threeWaysSvg() {
    const b = F.start(720, 306, 'Left: a 10 ohm resistor across 10 volts carries 1 ampere; V times I, I squared times R and V squared over R all give 10 watts. Right: the power in the 10 ohm resistor against the voltage across it, a curve that rises ever more steeply: 10 watts at 10 volts, 40 watts at 20 volts');
    const C = b.C;
    b.panel(10, 10, 330, 286, 'Three ways to the same power');
    oneR(b, 128, 78, { v: '10 V', r: '10 Ω', i: '1 A', h: 88 });
    [['P = V × I', '= 10 V × 1 A'], ['P = I^2 × R', '= (1 A)^2 × 10 Ω'], ['P = V^2 ÷ R', '= (10 V)^2 ÷ 10 Ω']].forEach(([f1, f2], k) => {
      const y = 212 + k * 28;
      b.text(30, y, f1, { a: 'l', b: 1, sz: 14 });
      b.text(124, y, f2, { a: 'l', sz: 14 });
      b.text(322, y, '= 10 W', { a: 'r', b: 1, sz: 14, c: C.accent });
    });
    b.panel(350, 10, 360, 286, 'Twice the voltage, four times the power');
    const P = b.plot({ x: 412, y: 66, w: 270, h: 176, x0: 0, x1: 21, y0: 0, y1: 44 });
    P.xticks([0, 5, 10, 15, 20], (v) => v + ' V');
    P.yticks([0, 10, 20, 30, 40], (v) => v + ' W');
    P.axes();
    [[10, 10], [20, 40]].forEach(([v, p]) => P.path([[v, 0], [v, p], [0, p]], { c: C.analog, w: 1.4, dash: '4 4' }));
    P.curve((v) => (v * v) / 10, 0, 21, { c: C.accent, w: 2.6 });
    [[10, 10], [20, 40]].forEach(([v, p]) => b.dot(P.X(v), P.Y(p), { c: C.accent, r: 4.5 }));
    b.text(P.X(10) - 8, P.Y(10) - 9, '10 V: 10 W', { a: 'r', b: 1, sz: 13, c: C.accent });
    b.text(P.X(20) - 10, P.Y(40) - 6, '20 V: 40 W', { a: 'r', b: 1, sz: 13, c: C.accent });
    b.text(412, 56, 'power', { sz: 12.5, c: C.muted });
    b.text(547, 284, 'voltage across the 10 Ω resistor', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* Leaded resistors of rising power rating, drawn to one scale (6 px per millimeter) from the sizes of the table. */
  function sizesSvg() {
    const b = F.start(720, 232, 'Six resistors drawn to the same scale: one-eighth watt, 3 millimeters long; quarter watt, 6 millimeters; half watt, 9 millimeters; 1 watt, 12 millimeters; 2 watts, 18 millimeters; and a 5 watt cement block about 22 millimeters long');
    const C = b.C;
    const mm = 6;
    const parts = [['⅛ W', 3, 1.7], ['¼ W', 6, 2.4], ['½ W', 9, 3.2], ['1 W', 12, 4.5], ['2 W', 18, 5.5], ['5 W', 22, 9.5]];
    const gap = 46;
    let x = 30;
    const y = 96;
    parts.forEach(([name, len, dia], k) => {
      const w = len * mm;
      const cx = x + w / 2;
      if (k < 5) b.rbody(cx, y, w, dia * mm, ['brown', 'black', 'brown', 'gold'], { lead: 15 });
      else {
        b.line(x - 15, y, x + w + 15, y, { c: C.metal, w: 3 });
        b.raw('<rect x="' + x + '" y="' + (y - (dia * mm) / 2) + '" width="' + w + '" height="' + dia * mm + '" rx="2" style="fill:#ecebe4;stroke:' + C.ink + ';stroke-opacity:.6;stroke-width:1.4"/>');
        b.raw('<text x="' + cx + '" y="' + (y + 4.5) + '" text-anchor="middle" style="font:600 12.5px var(--font-mono);fill:#2a2c33">5W 100ΩJ</text>');
      }
      b.text(cx, 158, name, { b: 1, sz: 14.5 });
      b.text(cx, 177, (k === 5 ? 'about ' : '') + len + ' mm', { sz: 12.5, c: C.muted });
      x += w + gap;
    });
    b.line(30, 208, 30 + 10 * mm, 208, { c: C.ink, w: 2 });
    [30, 30 + 10 * mm].forEach((xx) => b.line(xx, 203, xx, 213, { c: C.ink, w: 2 }));
    b.text(30 + 10 * mm + 10, 212.5, '10 mm', { a: 'l', sz: 12.5, c: C.muted });
    b.text(696, 212.5, 'all six drawn to the same scale; each is a 100 Ω resistor', { a: 'r', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* The resistor-choice example. Given: the circuit. Solved: the dissipation against the standard ratings. */
  function ratingGivenSvg() {
    const b = F.start(420, 176, 'A 12 volt supply connected across a 330 ohm resistor; the power in the resistor is to be found');
    const C = b.C;
    const p = oneR(b, 130, 44, { v: '12 V', r: '330 Ω', w: 120 });
    b.text(p.xR + 16, p.ym + 28, 'P = ?', { a: 'l', b: 1, sz: 14.5, c: C.accent });
    return b.svg();
  }
  function ratingSolvedSvg() {
    const b = F.start(720, 240, 'Bars for three standard ratings against the 0.436 watts the resistor dissipates. A quarter-watt part is too small. A half-watt part would run at 87 percent of its rating. A 1 watt part runs at 44 percent, and is the one that also clears twice the dissipation, 0.87 watts');
    const C = b.C;
    const X = (w) => 96 + w * 380;
    const P = 144 / 330;
    const rows = [['¼ W', 0.25, 'too small: it would burn', C.bad], ['½ W', 0.5, Math.round((P / 0.5) * 100) + ' % of its rating: hot', C.warn], ['1 W', 1, Math.round(P * 100) + ' % of its rating: the choice', C.good]];
    const yAx = 190;
    b.line(X(0), yAx, X(1.1), yAx, { c: C.ink, w: 1.6 });
    [0, 0.25, 0.5, 0.75, 1].forEach((w) => {
      b.line(X(w), yAx, X(w), yAx + 5, { c: C.ink, w: 1.4 });
      b.text(X(w), yAx + 21, w + ' W', { sz: 12, c: C.muted });
    });
    rows.forEach(([name, w, verdict, col], k) => {
      const y = 62 + k * 40;
      b.text(X(0) - 12, y + 16, name, { a: 'r', b: 1, sz: 14.5 });
      b.box(X(0), y, X(w) - X(0), 22, { c: col, fill: col, op: 0.22, r: 3, w: 1.8 });
      b.text(X(1.1) + 14, y + 16, verdict, { a: 'l', b: 1, sz: 13, c: col });
    });
    b.line(X(P), 40, X(P), yAx, { c: C.analog, w: 2.4 });
    b.text(X(P), 30, 'dissipated: 0.436 W', { b: 1, sz: 13, c: C.analog });
    b.line(X(2 * P), 40, X(2 * P), yAx, { c: C.analog, w: 1.6, dash: '5 4' });
    b.text(X(2 * P), 30, 'twice that: 0.87 W', { sz: 12.5, c: C.muted });
    b.text(X(0.55), 228, 'the bar is what each rating can dissipate', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* Kilowatt-hours of four household loads in a day, and what each costs at 20 cents per kWh. */
  function kwhSvg() {
    const b = F.start(720, 262, 'Energy used in a day by four loads, as bars in kilowatt-hours, with the cost at 20 cents per kilowatt-hour. A 10 watt LED lamp for 5 hours: 0.05 kilowatt-hours, 1 cent. A 100 watt television for 4 hours: 0.4 kilowatt-hours, 8 cents. A 1 kilowatt microwave oven for 30 minutes: 0.5 kilowatt-hours, 10 cents. A 3 kilowatt clothes dryer for 1 hour: 3 kilowatt-hours, 60 cents');
    const C = b.C;
    const rate = 20; // cents per kWh
    const X = (e) => 214 + e * 118;
    const rows = [['LED lamp', '10 W for 5 h', 0.01 * 5], ['Television', '100 W for 4 h', 0.1 * 4], ['Microwave oven', '1 kW for 30 min', 1 * 0.5], ['Clothes dryer', '3 kW for 1 h', 3 * 1]];
    b.text(24, 28, 'Energy used in one day, and its cost at ' + rate + ' ¢ per kWh', { a: 'l', b: 1, sz: 13.5 });
    const yAx = 222;
    [0, 1, 2, 3].forEach((e) => {
      b.line(X(e), 46, X(e), yAx, { c: C.grid, w: 1 });
      b.line(X(e), yAx, X(e), yAx + 5, { c: C.ink, w: 1.4 });
      b.text(X(e), yAx + 21, e + ' kWh', { sz: 12, c: C.muted });
    });
    b.line(X(0), yAx, X(3.25), yAx, { c: C.ink, w: 1.6 });
    b.line(X(0), 46, X(0), yAx, { c: C.ink, w: 1.6 });
    rows.forEach(([name, what, e], k) => {
      const y = 56 + k * 41;
      b.text(X(0) - 14, y + 10, name, { a: 'r', b: 1, sz: 13.5 });
      b.text(X(0) - 14, y + 27, what, { a: 'r', sz: 12.5, c: C.muted });
      b.box(X(0), y + 3, Math.max(2.5, X(e) - X(0)), 22, { c: C.accent, fill: C.accent, op: 0.25, r: 2, w: 1.8 });
      b.text(X(e) + 10, y + 19, Number(e.toPrecision(3)) + ' kWh', { a: 'l', b: 1, sz: 13.5, c: C.accent });
      b.text(X(e) + 10 + (String(Number(e.toPrecision(3))).length + 4) * 8 + 8, y + 19, Math.round(e * rate) + ' ¢', { a: 'l', b: 1, sz: 13.5, c: C.analog });
    });
    return b.svg();
  }

  /* Power flow through a device: input on the left, useful output to the right, loss turning down, with band
   * widths in proportion to the watts. o: {name, pin, pout (watts), given: show only what the problem states,
   * inNote, outNote} */
  function flowSvg(o) {
    const loss = o.pin - o.pout;
    const eta = Math.round((o.pout / o.pin) * 100);
    const b = F.start(680, 236, o.given
      ? 'A ' + o.name + ' as a block: ' + o.pin + ' watts go in and ' + o.outNote + ' comes out; the efficiency and the heat lost are to be found'
      : 'Power flow through a ' + o.name + ': ' + o.pin + ' watts in, ' + o.pout + ' watts of useful output and ' + loss + ' watts lost as heat, an efficiency of ' + eta + ' percent');
    const C = b.C;
    const T = 84; // width of the input band
    const yc = 96;
    const xb = 280, wb = 120;
    if (o.given) {
      b.arrow(96, yc, xb - 4, yc, { c: C.muted, w: 3, head: 11 });
      b.arrow(xb + wb + 4, yc, 580, yc, { c: C.accent, w: 3, head: 11 });
      b.text(184, yc - 14, o.pin + ' W in', { b: 1, sz: 14 });
      b.text(184, yc + 24, o.inNote, { sz: 12.5, c: C.muted });
      b.text(492, yc - 14, o.outNote, { b: 1, sz: 14, c: C.accent });
      b.text(492, yc + 24, 'useful output', { sz: 12.5, c: C.muted });
      b.arrow(xb + wb / 2, yc + 44, xb + wb / 2, 196, { c: C.analog, w: 3, head: 11, dash: '6 5' });
      b.text(xb + wb / 2 + 16, 178, 'heat = ?', { a: 'l', b: 1, sz: 14, c: C.analog });
      b.text(xb + wb / 2 - 16, 178, 'η = ?', { a: 'r', b: 1, sz: 14, c: C.accent });
    } else {
      const tOut = (T * o.pout) / o.pin, tLoss = T - tOut;
      const yTop = yc - T / 2;
      const yOut = yTop + tOut / 2, yLoss = yTop + tOut + tLoss / 2;
      const xTurn = xb + wb + 46;
      b.line(70, yc, xb + 20, yc, { c: C.muted, w: T, op: 0.4 });
      b.raw('<path d="M' + (xb + 20) + ',' + yOut.toFixed(1) + ' H592" style="fill:none;stroke:' + C.accent + ';stroke-width:' + tOut.toFixed(1) + ';opacity:.45"/>');
      b.raw('<polygon points="592,' + (yOut - tOut / 2 - 9).toFixed(1) + ' 592,' + (yOut + tOut / 2 + 9).toFixed(1) + ' 622,' + yOut.toFixed(1) + '" style="fill:' + C.accent + ';opacity:.45"/>');
      b.raw('<path d="M' + (xb + 20) + ',' + yLoss.toFixed(1) + ' H' + (xTurn - 26) + ' Q' + xTurn + ',' + yLoss.toFixed(1) + ' ' + xTurn + ',' + (yLoss + 26).toFixed(1) + ' V188" style="fill:none;stroke:' + C.analog + ';stroke-width:' + tLoss.toFixed(1) + ';opacity:.55"/>');
      b.raw('<polygon points="' + (xTurn - tLoss / 2 - 8).toFixed(1) + ',188 ' + (xTurn + tLoss / 2 + 8).toFixed(1) + ',188 ' + xTurn + ',' + (188 + Math.max(16, tLoss)).toFixed(1) + '" style="fill:' + C.analog + ';opacity:.55"/>');
      b.text(150, yc + 5, 'in: ' + o.pin + ' W', { b: 1, sz: 15 });
      b.text(516, yOut + 5, 'useful: ' + o.pout + ' W', { b: 1, sz: 15, c: C.accent });
      b.text(xTurn + tLoss / 2 + 18, 176, 'heat: ' + loss + ' W', { a: 'l', b: 1, sz: 14.5, c: C.analog });
      b.text(xTurn + tLoss / 2 + 18, 195, o.pin + ' W − ' + o.pout + ' W', { a: 'l', sz: 12.5, c: C.muted });
      b.text(150, 176, 'η = ' + o.pout + ' W ÷ ' + o.pin + ' W', { sz: 13.5, c: C.muted });
      b.text(150, 199, '= ' + eta + ' %', { b: 1, sz: 16, c: C.accent });
    }
    b.box(xb, yc - 52, wb, 104, { c: C.ink, fill: C.panel, r: 10, w: 2 });
    b.text(xb + wb / 2, yc + 5, o.name, { b: 1, sz: 14 });
    return b.svg();
  }

  /* What a current through the body does, on a logarithmic scale from 0.1 mA to 1 A. */
  function shockSvg() {
    const b = F.start(720, 196, 'A logarithmic scale of current through the body from 0.1 milliamperes to 1 ampere. Below about 1 milliampere: usually not felt. From 1 to 10 milliamperes: a tingle, then pain. From 10 to 100 milliamperes: muscles clamp and you cannot let go. Above about 100 milliamperes: the heart can stop');
    const C = b.C;
    const X = (mA) => 60 + ((Math.log(mA) / Math.LN10 + 1) / 4) * 600;
    const zones = [[0.1, 1, 'usually', 'not felt', C.good, 0.14], [1, 10, 'a tingle,', 'then pain', C.warn, 0.2], [10, 100, 'muscles clamp:', 'cannot let go', C.analog, 0.32], [100, 1000, 'through the chest:', 'the heart can stop', C.bad, 0.45]];
    b.text(24, 28, 'Current through the body, and what it does', { a: 'l', b: 1, sz: 13.5 });
    zones.forEach(([a, z, l1, l2, col, op]) => {
      b.box(X(a), 52, X(z) - X(a), 76, { c: 'none', fill: col, op, r: 0, w: 0 });
      b.text((X(a) + X(z)) / 2, 86, l1, { b: 1, sz: 13 });
      b.text((X(a) + X(z)) / 2, 104, l2, { b: 1, sz: 13 });
    });
    b.line(X(0.1), 128, X(1000), 128, { c: C.ink, w: 1.8 });
    [[0.1, '0.1 mA'], [1, '1 mA'], [10, '10 mA'], [100, '100 mA'], [1000, '1 A']].forEach(([v, t]) => {
      b.line(X(v), 52, X(v), 136, { c: C.ink, w: v === 0.1 || v === 1000 ? 1.4 : 2 });
      b.text(X(v), 154, t, { b: 1, sz: 13.5 });
    });
    b.text(360, 182, 'each step to the right is ten times more current; the limits are rough and differ from person to person', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  EL.lesson({
    id: 'power-and-energy',
    subcategory: 'basics',
    title: 'Electric power and energy',
    summary: 'How fast a circuit turns electrical energy into heat, light or motion — P = VI, I²R and V²/R — plus resistor wattage, kilowatt-hours, efficiency and shock safety.',
    level: 'beginner',
    minutes: 35,
    sims: ['ohms-law-wheel'],
    objectives: [
      'Tell energy (joules) from power (watts) and use $W = P \\cdot t$',
      'Calculate power with $P = V \\cdot I$, $P = I^{2}R$ and $P = V^{2}/R$ and choose the right form',
      'Pick a resistor power rating with a sensible safety margin',
      'Work out energy use in kilowatt-hours and its cost, and calculate efficiency',
      'Explain why current through the body is dangerous and follow basic bench-safety rules',
    ],
    references: [
      { book: 'grob', where: 'Chapter 3, Ohm’s Law (3–7 to 3–11: electric power, power dissipation in resistance, power formulas, choosing a resistor, electric shock)' },
      { book: 'floyd', where: 'Chapter 3, Ohm’s Law, Energy, and Power (3–3 to 3–6) and Chapter 1 section 1–5, Electrical Safety' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.7 Heat and Power, 2.12.1 Resistor Power Ratings)' },
    ],
    tags: ['power', 'energy', 'watt', 'kilowatt-hour', 'efficiency', 'power rating', 'safety'],
    blocks: [
      {
        type: 'text',
        md:
          'Every circuit exists to move energy somewhere: into the light of an LED, the heat of a toaster, the motion of a motor, the sound of a speaker. ' +
          'Two related ideas describe this:\n\n' +
          '* **[[Energy]]** is *how much* — the total amount of work done, in **[[joule|joules]]** (J).\n' +
          '* **[[Power]]** is *how fast* — the energy transferred each second, in **[[watt|watts]]** (W). One watt is one joule per second.\n\n' +
          'A 100 W lamp uses energy ten times as fast as a 10 W lamp: in one hour it uses as much as the 10 W lamp does in ten.',
      },
      {
        type: 'formula',
        tex: 'P = \\frac{W}{t} \\quad\\quad W = P \\cdot t',
        caption: 'Power is energy per unit time; energy is power multiplied by time.',
        where: [
          ['P', 'power, in watts (W = J/s)'],
          ['W', 'energy, in joules (J)'],
          ['t', 'time, in seconds (s)'],
        ],
      },
      { type: 'figure', svg: energySvg(), caption: 'Energy is power multiplied by time, so on a graph of power against time it is an area. The 100 W lamp for one hour and the 10 W lamp for ten hours make rectangles of the same area: the same 360,000 J.' },
      {
        type: 'text',
        md:
          '## Power in a circuit: P = V × I\n\n' +
          'Voltage tells you how many joules each coulomb delivers; current tells you how many coulombs pass each second. Multiply them and you get joules per second — watts:\n\n' +
          '$$\\frac{\\text{joules}}{\\text{coulomb}} \\times \\frac{\\text{coulombs}}{\\text{second}} = \\frac{\\text{joules}}{\\text{second}}$$',
      },
      {
        type: 'formula',
        tex: 'P = V \\cdot I',
        caption: 'The power taken by any part equals the voltage across it times the current through it.',
        where: [
          ['P', 'power, in watts (W)'],
          ['V', 'voltage across the part, in volts (V)'],
          ['I', 'current through the part, in amperes (A)'],
        ],
      },
      { type: 'figure', svg: heaterSvg(), caption: 'A space heater on a 120 V outlet. Each coulomb that passes through it delivers 120 J, and 12.5 of them pass every second: 120 × 12.5 = 1500 J every second, which is 1500 W.' },
      {
        type: 'text',
        md:
          'For a resistor, Ohm’s law lets you swap V or I for the other two quantities, which gives two more versions. Use whichever matches what you know:\n\n' +
          '* Replace V with $I \\cdot R$: $P = (I \\cdot R) \\cdot I = I^{2}R$\n' +
          '* Replace I with $V/R$: $P = V \\cdot (V/R) = V^{2}/R$',
      },
      {
        type: 'formula',
        tex: 'P = I^{2} R = \\frac{V^{2}}{R}',
        caption: 'Power dissipated in a resistance. The squares matter: double the current (or voltage) and the heat goes up four times.',
        where: [
          ['I', 'current through the resistance, in amperes'],
          ['V', 'voltage across the resistance, in volts'],
          ['R', 'resistance, in ohms'],
        ],
      },
      { type: 'figure', svg: threeWaysSvg(), caption: 'Left: all three formulas agree, so use the one whose two quantities you already know. Right: because the voltage is squared, the curve gets steeper as it rises: twice the voltage across the same resistor means four times the heat.' },
      {
        type: 'sim',
        id: 'dc-bench',
        params: { V: 3, R: 100, rating: 0.25 },
        title: 'Watch a ¼ W resistor warm up',
        caption: 'A 100 Ω, ¼ W resistor on the bench. Turn the supply up slowly and watch the power readout — and the resistor. Where does it start to overheat? What happens if you keep going? (**Replace part** fixes it.)',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'All the power in a resistor becomes heat',
        md:
          'A resistor does not store energy: every joule it receives leaves as heat. That heat must escape into the air (or the board) fast enough, or the resistor’s temperature keeps climbing. ' +
          'The **[[power rating]]** is the power a resistor can dissipate continuously without overheating. Exceed it and the resistor discolors, drifts in value and finally burns open.',
      },
      {
        type: 'text',
        md:
          '## Choosing a resistor’s wattage\n\n' +
          'Calculate the power the resistor will dissipate, then choose a standard rating that is comfortably **larger** — a margin of about **two** is the usual rule of thumb. ' +
          'The margin covers supply variations, resistor tolerance and a hot environment, and a resistor running at half its rating lives longer.',
      },
      {
        type: 'table',
        head: ['Rating', 'Typical body size (leaded)', 'Typical use'],
        rows: [
          ['⅛ W', 'about 3 mm long', 'signal circuits, LED resistors in low-power gear'],
          ['¼ W', 'about 6 mm long', 'the everyday general-purpose resistor'],
          ['½ W', 'about 9 mm long', 'small power circuits'],
          ['1 W, 2 W', '12–18 mm', 'supplies, LED strings'],
          ['5 W and up', 'cement-coated or metal-clad blocks', 'loads, current sensing, heaters'],
        ],
        caption: 'Power rating is mainly a question of size: a bigger body has more surface to shed heat.',
      },
      { type: 'figure', svg: sizesSvg(), caption: 'The same 100 Ω in six ratings. The color code is identical; only the size of the body, and so the heat it can shed, changes.' },
      {
        type: 'example',
        title: 'Picking the right resistor',
        problem: 'A 330 Ω resistor will be connected directly across a 12 V supply. How much power will it dissipate, and which rating should you use?',
        steps: [
          'You know V and R, so use $P = V^{2}/R$ = 12² / 330 = 144 / 330 = **0.436 W**.',
          'Check with the current: $I = V/R$ = 12 / 330 = 36.36 mA, and $P = V \\cdot I$ = 12 × 0.03636 = 0.436 W ✓',
          'A ¼ W part would burn; a ½ W part would run at 87 % of its rating — hot and short-lived.',
          'With a margin of two you need at least 0.87 W, so choose a **1 W** resistor.',
        ],
        answer: 'About 0.44 W — use a 1 W resistor.',
        figure: { svg: ratingGivenSvg(), caption: 'The resistor sits directly across the supply, so it has the full 12 V across it.' },
        solved: { svg: ratingSolvedSvg(), caption: 'The solid line is the power the resistor has to get rid of; the dashed line is twice that, the margin to aim for. Only the 1 W bar reaches past the dashed line.' },
      },
      {
        type: 'keys',
        calc: '12^2/330',
        unit: 'W',
        title: 'On the calculator: 12² ÷ 330 Ω',
        caption: 'The x² key squares the voltage before the division; the result comes with its prefix, so it reads 436.4 mW.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A current of 50 mA flows through a 220 Ω resistor. How much power does it dissipate?',
          answer: 0.55,
          unit: 'W',
          calc: '(50e-3)^2*220',
          explain: 'You know I and R, so $P = I^{2}R$ = (0.05 A)² × 220 Ω = 0.0025 × 220 = **0.55 W** — too much for a ½ W part.',
        },
      },
      {
        type: 'text',
        md:
          '## Energy and the kilowatt-hour\n\n' +
          'The joule is tiny on a household scale — an electric kettle uses hundreds of thousands of them to boil a quart of water. Electric utilities therefore bill in **[[kilowatt-hour|kilowatt-hours]]** (kWh): ' +
          'the energy used by a 1 kW load running for one hour.',
      },
      {
        type: 'formula',
        tex: '1\\text{ kWh} = 1000\\text{ W} \\times 3600\\text{ s} = 3.6 \\times 10^{6}\\text{ J} = 3.6\\text{ MJ}',
        caption: 'Energy in kWh = power in kilowatts × time in hours.',
        where: [
          ['\\text{kWh}', 'kilowatt-hour, a unit of energy (not of power!)'],
          ['\\text{W}', 'watt (here the unit, not the symbol for energy)'],
          ['\\text{J}', 'joule, the SI unit of energy'],
        ],
      },
      { type: 'figure', svg: kwhSvg(), caption: 'Kilowatts times hours. A small load that runs for a long time can use as much as a big one that runs briefly, but a heating appliance outweighs them all.' },
      {
        type: 'example',
        title: 'Running a heater',
        problem: 'A 1.5 kW space heater runs for 3 hours a day for 30 days. Electricity costs 20 cents per kWh. How much energy is used, and what does it cost?',
        steps: [
          'Total time: 3 h × 30 = 90 h.',
          'Energy: 1.5 kW × 90 h = **135 kWh** (that is 135 × 3.6 MJ ≈ 486 MJ).',
          'Cost: 135 kWh × 20 cents = **2700 cents**, which is \\$27.00.',
        ],
        answer: '135 kWh, costing 2700 cents (\\$27).',
      },
      {
        type: 'text',
        md:
          '## Efficiency\n\n' +
          'No real device turns all its input energy into the form we want. A power supply, a motor or a lamp always loses some as heat. ' +
          '**[[Efficiency]]** compares the useful output with the input:',
      },
      {
        type: 'formula',
        tex: '\\eta = \\frac{P_{out}}{P_{in}} \\times 100\\%',
        caption: 'Efficiency is always less than 100 %. The difference, $P_{in} - P_{out}$, is lost — almost always as heat.',
        where: [
          ['\\eta', 'efficiency (Greek letter eta), in percent'],
          ['P_{out}', 'useful output power, in watts'],
          ['P_{in}', 'input power, in watts'],
        ],
      },
      { type: 'figure', svg: flowSvg({ name: 'power supply', pin: 50, pout: 40 }), caption: 'Power flowing through a device, with the width of each band in proportion to the watts. What goes in must come out: 40 W as useful output and the other 10 W as heat, an efficiency of 80 %.' },
      {
        type: 'example',
        title: 'A phone charger',
        problem: 'A charger takes 12 W from the wall outlet and delivers 5 V at 2 A to a phone. What is its efficiency, and how much power is lost as heat?',
        steps: [
          'Output power: $P_{out} = V \\cdot I$ = 5 V × 2 A = 10 W.',
          'Efficiency: η = 10 / 12 × 100 % ≈ **83 %**.',
          'Losses: 12 W − 10 W = **2 W** of heat — which is why the charger feels warm.',
        ],
        answer: 'About 83 % efficient, with 2 W lost as heat.',
        figure: { svg: flowSvg({ name: 'charger', pin: 12, pout: 10, given: true, inNote: 'from the wall outlet', outNote: '5 V at 2 A' }), caption: 'What the problem gives: the power going in, and the voltage and current coming out.' },
        solved: { svg: flowSvg({ name: 'charger', pin: 12, pout: 10 }), caption: 'Ten of the twelve watts reach the phone; the two that do not are the heat you feel.' },
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Electric shock: it is the current that hurts',
        md:
          'Your body is a resistor. Touch two points at different voltages and Ohm’s law decides the current through you: $I = V / R_{body}$. ' +
          'Dry skin hand-to-hand is roughly tens of kilohms, but wet or broken skin can drop to around 1 kΩ — so the same voltage drives far more current.\n\n' +
          '* About **1 mA** can be felt as a tingle.\n' +
          '* Around **10 mA** or more makes muscles clamp, so you may be unable to let go.\n' +
          '* Around **100 mA** through the chest can stop the heart’s normal rhythm — often fatal.\n\n' +
          'Voltages above roughly 30 V should be treated as dangerous, and line voltage (the 120 V of a wall outlet) can kill. On the bench: switch off and unplug before touching a circuit, ' +
          'keep one hand away from the circuit (so current cannot pass across your chest), remove rings and watches, leave work on live line-voltage wiring to people trained for it (and never work on line-powered equipment alone), and remember that large capacitors can stay charged after power is removed.',
      },
      { type: 'figure', svg: shockSvg(), caption: 'The currents that matter for safety are small: thousandths of an ampere. Each zone starts at ten times the current of the one before, and the same voltage drives ten times the current through a tenth of the resistance.' },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Why is a 120 V shock with wet hands much more dangerous than with dry hands?',
          choices: [
            'Water raises the voltage of the supply',
            'Wet skin has much lower resistance, so a much larger current flows through the body',
            'Water stores electric charge like a battery',
            'It is not — only the voltage matters',
          ],
          answer: 1,
          explain: 'With the same voltage, $I = V/R$: dropping the body’s resistance from tens of kilohms to around 1 kΩ raises the current many times — at 120 V from around 5 mA, a painful shock, to roughly 120 mA, more than enough to stop the heart. Dry hands are no protection, though: at line voltage the skin’s resistance soon breaks down, so a 120 V shock can kill in any conditions.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Energy (J) is how much; power (W = J/s) is how fast. $W = P \\cdot t$.',
          'For any part, $P = V \\cdot I$; for a resistance also $P = I^{2}R$ and $P = V^{2}/R$ — pick the form that uses what you know.',
          'Power goes up with the **square** of current or voltage: double either one and the heat quadruples.',
          'All the power in a resistor becomes heat. Choose a rating at least about twice the calculated dissipation.',
          '1 kWh = 3.6 MJ; energy in kWh = kilowatts × hours, and cost = kWh × price per kWh.',
          'Efficiency η = $P_{out}/P_{in}$; the rest is lost as heat.',
          'Shock danger depends on the current through the body; treat anything above about 30 V with respect and work on circuits only when they are off.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What is the difference between energy and power?',
        choices: [
          'Energy is how much work is done; power is how fast it is done',
          'Power is how much work is done; energy is how fast it is done',
          'They are two names for the same thing',
          'Energy is only for AC, power is only for DC',
        ],
        answer: 0,
        explain: 'Energy (joules) is the total amount; power (watts) is the rate — joules per second.',
      },
      {
        type: 'numeric',
        q: 'A 12 V car headlamp draws 4.5 A. What is its power?',
        answer: 54,
        unit: 'W',
        calc: '12*4.5',
        explain: '$P = V \\cdot I$ = 12 V × 4.5 A = **54 W**.',
      },
      {
        type: 'numeric',
        q: 'A 1 kΩ resistor is connected across 20 V. What power does it dissipate?',
        answer: 0.4,
        unit: 'W',
        calc: '20^2/1e3',
        explain: 'You know V and R: $P = V^{2}/R$ = 400 / 1000 = **0.4 W** (400 mW).',
      },
      {
        type: 'mcq',
        q: 'The current through a resistor is tripled. By what factor does the power it dissipates change?',
        choices: ['× 3', '× 6', '× 9', '× 1/3'],
        answer: 2,
        calc: '3^2',
        explain: '$P = I^{2}R$: tripling I multiplies P by 3² = **9**.',
      },
      {
        type: 'tf',
        q: 'The kilowatt-hour is a unit of power.',
        answer: false,
        explain: 'A kilowatt-hour is **energy**: power (kW) multiplied by time (h). 1 kWh = 3.6 MJ.',
      },
      {
        type: 'match',
        q: 'Match the quantities you know with the most direct power formula.',
        pairs: [['V and I', 'P = V · I'], ['I and R', 'P = I² · R'], ['V and R', 'P = V² / R'], ['energy W and time t', 'P = W / t']],
        explain: 'Each form saves you a step: use the one built from the two quantities you already have.',
      },
      {
        type: 'multi',
        q: 'Which are good bench-safety habits? (choose all that apply)',
        choices: [
          'Switch off and unplug before touching a circuit',
          'Keep one hand away from the circuit when probing live equipment',
          'Remove rings and metal watch straps',
          'Assume a large capacitor is discharged as soon as the power is off',
          'Test a line-voltage circuit by touching it briefly with dry fingers',
        ],
        answer: [0, 1, 2],
        explain: 'Working dead, the one-hand rule and removing jewelry all reduce risk. Large capacitors can stay charged for a long time, and touching a live circuit is never a test.',
      },
      {
        type: 'numeric',
        q: 'A motor takes 400 W from the supply and delivers 340 W of mechanical power. What is its efficiency, in percent?',
        answer: 85,
        unit: '%',
        tolerance: 0.01,
        calc: '340/400*100',
        explain: 'η = 340 / 400 × 100 % = **85 %**; the other 60 W become heat.',
      },
      { type: 'gen', exercise: 'power-three-forms' },
      { type: 'gen', exercise: 'energy-cost-kwh' },
    ],
  });
})();
