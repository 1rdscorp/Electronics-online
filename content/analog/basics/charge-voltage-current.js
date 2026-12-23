/* Lesson: Charge, voltage and current */
(function () {
  'use strict';

  const F = EL.basicsFigs;

  /* One copper atom (29 protons, shells 2 · 8 · 18 · 1, drawn flat and not to scale) and a piece of the metal:
   * the ions stay in place, the valence electrons roam between them. */
  function atomSvg() {
    const b = F.start(720, 292, 'Left: a simplified copper atom, a nucleus with 29 protons and shells holding 2, 8, 18 and 1 electrons. Right: a piece of copper, positive ions in a regular grid with free electrons scattered between them');
    const C = b.C;
    b.panel(10, 10, 425, 272, 'One copper atom');
    const cx = 122, cy = 160;
    const shells = [[30, 2], [50, 8], [73, 18], [100, 1]];
    shells.forEach(([r, n], k) => {
      const val = k === 3;
      b.disc(cx, cy, r, { c: val ? C.warn : C.line, w: val ? 1.6 : 1.3, dash: val ? '5 4' : '' });
      for (let i = 0; i < n; i++) {
        const a = val ? 0.12 : (i / n) * Math.PI * 2 + k * 0.5;
        const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        if (val) {
          b.disc(x, y, 12.5, { c: C.warn, w: 2.4, fill: C.bg });
          b.charge(x, y, '−', { r: 8.5 });
        } else b.disc(x, y, 5, { fill: C.electron });
      }
    });
    b.disc(cx, cy, 17, { fill: C.pos });
    b.text(cx, cy + 4.5, '+29', { b: 1, sz: 12.5, c: C.bg });
    const tx = 246;
    b.text(tx, 78, '29 electrons in four shells', { a: 'l', b: 1, sz: 13.5 });
    b.text(tx, 108, 'Inner shells: 2 + 8 + 18', { a: 'l', sz: 13 });
    b.text(tx, 126, 'held tightly by the nucleus', { a: 'l', sz: 13, c: C.muted });
    b.text(tx, 164, 'Outer (valence) shell: 1', { a: 'l', b: 1, sz: 13.5, c: C.warn });
    b.text(tx, 182, 'held so weakly that it', { a: 'l', sz: 13, c: C.muted });
    b.text(tx, 200, 'wanders off: a free electron', { a: 'l', sz: 13, c: C.muted });
    b.text(tx, 240, 'Nucleus: 29 protons (+)', { a: 'l', sz: 13, c: C.muted });
    b.panel(445, 10, 265, 272, 'A piece of copper');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) b.charge(484 + i * 58, 82 + j * 58, '+', { r: 14 });
    [[513, 111], [571, 104], [629, 116], [506, 168], [558, 172], [617, 162], [688, 112], [458, 110], [462, 170], [538, 54], [606, 58], [470, 226], [650, 222], [590, 228]].forEach(([x, y]) => b.disc(x, y, 4.6, { fill: C.electron }));
    b.text(577, 252, 'the ions (+) stay in place;', { sz: 12.5, c: C.muted });
    b.text(577, 269, 'free electrons roam between them', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* Forces between charges, and what makes an object charged. */
  function chargesSvg() {
    const b = F.start(720, 236, 'Left: two positive charges repel, two negative charges repel, a positive and a negative charge attract. Right: an object with 4 protons and 4 electrons is neutral, with 6 electrons it is negative, with 2 electrons it is positive');
    const C = b.C;
    b.panel(10, 10, 300, 216, 'Like repel, unlike attract');
    [['+', '+', 'repel'], ['−', '−', 'repel'], ['+', '−', 'attract']].forEach(([s1, s2, word], k) => {
      const y = 76 + k * 52;
      const xa = 112, xb = 190;
      b.charge(xa, y, s1, { r: 13 });
      b.charge(xb, y, s2, { r: 13 });
      if (word === 'repel') {
        b.arrow(xa - 18, y, xa - 52, y, { w: 2.4, head: 9 });
        b.arrow(xb + 18, y, xb + 52, y, { w: 2.4, head: 9 });
      } else {
        b.arrow(xa + 17, y, xa + 35, y, { w: 2.4, head: 8 });
        b.arrow(xb - 17, y, xb - 35, y, { w: 2.4, head: 8 });
      }
      b.text(296, y + 5, word, { a: 'r', b: 1, sz: 14, c: word === 'repel' ? C.muted : C.accent });
    });
    b.panel(320, 10, 390, 216, 'What makes an object charged');
    [[4, 'neutral', '4 (+) and 4 (−)', C.ink], [6, 'negative', '2 extra electrons', C.electron], [2, 'positive', '2 electrons missing', C.pos]].forEach(([ne, word, why, col], k) => {
      const x = 336 + k * 124;
      b.box(x, 48, 110, 100, { c: C.muted, fill: C.panel, r: 12 });
      for (let i = 0; i < 4; i++) b.charge(x + 19 + i * 24, 70, '+', { r: 8.5 });
      for (let i = 0; i < ne; i++) b.charge(x + 19 + (i % 4) * 24, 98 + Math.floor(i / 4) * 26, '−', { r: 8.5 });
      b.text(x + 55, 172, word, { b: 1, sz: 14, c: col });
      b.text(x + 55, 192, why, { sz: 12.5, c: C.muted });
    });
    return b.svg();
  }

  /* A battery and a lamp in a loop: the circuit of several figures. Returns the corner points.
   * o: {sw: 'closed' | 'open' (a switch in the top wire), on: lamp lit, label: battery voltage text} */
  function loop(b, x0, y0, o) {
    o = o || {};
    const xL = x0, xR = x0 + (o.w || 210), yT = y0, yB = y0 + (o.h || 124), ym = (yT + yB) / 2;
    b.wire([[xL, ym - 22], [xL, yT], o.sw ? [xL + 70, yT] : [xR, yT]]);
    if (o.sw) {
      b.sw(xL + 70, yT, xL + 140, yT, { open: o.sw === 'open' });
      b.wire([[xL + 140, yT], [xR, yT]]);
    }
    b.wire([[xR, yT], [xR, ym - 14]]);
    b.wire([[xR, ym + 14], [xR, yB], [xL, yB], [xL, ym + 22]]);
    b.bat(xL, ym - 22, xL, ym + 22, { minus: true });
    b.lamp(xR, ym, { on: o.on });
    if (o.label) b.text(xL - 24, ym + 5, o.label, { a: 'r', b: 1, sz: 14 });
    return { xL, xR, yT, yB, ym };
  }

  /* Voltage as a difference in height: the loop of a 9 V battery and a lamp, and the same loop drawn as levels. */
  function heightSvg() {
    const b = F.start(720, 292, 'Left: a 9 volt battery connected to a lamp; the top wire is 9 volts above the bottom wire. Right: the same loop drawn as heights: the battery lifts each coulomb of charge 9 volts, the wires are level, and the charge falls 9 volts through the lamp');
    const C = b.C;
    b.panel(10, 10, 300, 272, 'The circuit');
    const p = loop(b, 92, 88, { w: 150, h: 130, label: '9 V' });
    b.dot(p.xL + 75, p.yT, { c: C.accent, r: 4.5 });
    b.text(p.xL + 75, p.yT - 13, '9 V', { b: 1, sz: 14, c: C.accent });
    b.dot(p.xL + 75, p.yB, { c: C.accent, r: 4.5 });
    b.text(p.xL + 75, p.yB + 22, '0 V', { b: 1, sz: 14, c: C.accent });
    b.text(p.xR + 22, p.ym + 5, 'lamp', { a: 'l', sz: 13, c: C.muted });
    b.text(160, 266, 'measured from the − terminal', { sz: 12.5, c: C.muted });
    b.panel(320, 10, 390, 272, 'The same loop as heights');
    const yHi = 82, yLo = 222, xa = 420, xb = 610;
    b.box(xa, yHi, xb - xa, yLo - yHi, { c: 'none', fill: C.panel, r: 0, w: 0 });
    b.line(366, yHi - 20, 366, yLo + 8, { c: C.muted, w: 1.4 });
    [[yHi, '9 V'], [yLo, '0 V']].forEach(([y, t]) => {
      b.line(361, y, 371, y, { c: C.muted, w: 1.4 });
      b.text(355, y + 4.5, t, { a: 'r', sz: 13, c: C.muted });
    });
    b.line(xa, yHi, xb, yHi, { w: 2.4 });
    b.wire([[xb, yLo], [650, yLo]], { w: 2.4 });
    b.wire([[385, yLo], [xa, yLo]], { w: 2.4 });
    b.line(xa, yLo, xb, yLo, { w: 2.4, dash: '2 6' });
    b.arrow(xa, yLo, xa, yHi, { c: C.pos, w: 3, head: 11 });
    b.arrow(xb, yHi, xb, yLo, { c: C.analog, w: 3, head: 11 });
    b.text(xa + 14, 146, 'battery', { a: 'l', b: 1, sz: 14, c: C.pos });
    b.text(xa + 14, 165, 'lifts each', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xa + 14, 181, 'coulomb 9 V:', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xa + 14, 197, '+9 J', { a: 'l', b: 1, sz: 13, c: C.pos });
    b.text(xb - 14, 146, 'lamp', { a: 'r', b: 1, sz: 14, c: C.analog });
    b.text(xb - 14, 165, 'the charge', { a: 'r', sz: 12.5, c: C.muted });
    b.text(xb - 14, 181, 'falls 9 V:', { a: 'r', sz: 12.5, c: C.muted });
    b.text(xb - 14, 197, '−9 J', { a: 'r', b: 1, sz: 13, c: C.analog });
    b.text((xa + xb) / 2, yHi - 12, 'wire: level, no change', { sz: 12.5, c: C.muted });
    b.text((xa + xb) / 2, yLo + 22, 'wire back: level again', { sz: 12.5, c: C.muted });
    b.text(515, 266, 'a voltage is a difference between two levels', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* The phone-charging example as a graph of current against time; solved: the charge is the shaded area. */
  function phoneSvg(solved) {
    const b = F.start(600, 250, solved
      ? 'Current against time: a steady 0.5 amperes for 7200 seconds. The shaded rectangle is the charge, 0.5 amperes times 7200 seconds, 3600 coulombs; at 3.7 volts it carries 13,320 joules'
      : 'Current against time: a steady 0.5 amperes for 2 hours, into a 3.7 volt battery');
    const C = b.C;
    const P = b.plot({ x: 74, y: 30, w: 330, h: 160, x0: 0, x1: 2.4, y0: 0, y1: 0.75 });
    P.yticks([0, 0.25, 0.5], (v) => v + ' A');
    P.xticks([0, 1, 2], (v) => (v ? v + ' h' : '0'));
    [1, 2].forEach((v) => b.text(P.X(v), 226, v * 3600 + ' s', { sz: 12, c: C.muted }));
    if (solved) P.area(0, 0, 2, 0.5, { fill: C.analog, op: 0.2 });
    P.axes();
    P.path([[0, 0.5], [2, 0.5], [2, 0]], { c: C.analog, w: 2.6 });
    b.text(74, 20, 'current', { sz: 12.5, c: C.muted });
    b.text(P.X(2.4) + 8, P.Y(0) + 4, 'time', { a: 'l', sz: 12.5, c: C.muted });
    if (solved) {
      b.text(P.X(1), P.Y(0.27), 'Q = 0.5 A × 7200 s', { b: 1, sz: 14, c: C.analog });
      b.text(P.X(1), P.Y(0.27) + 21, '= 3600 C', { b: 1, sz: 15, c: C.analog });
      b.text(452, 76, 'every coulomb', { a: 'l', sz: 12.5, c: C.muted });
      b.text(452, 93, 'carries 3.7 J:', { a: 'l', sz: 12.5, c: C.muted });
      b.text(452, 120, 'W = 3.7 V × 3600 C', { a: 'l', b: 1, sz: 13.5, c: C.accent });
      b.text(452, 141, '= 13,320 J', { a: 'l', b: 1, sz: 14.5, c: C.accent });
    } else {
      b.text(P.X(1), P.Y(0.5) - 10, '0.5 A for 2 hours', { b: 1, sz: 14, c: C.analog });
      b.text(P.X(1), P.Y(0.24), 'Q = ?', { b: 1, sz: 15, c: C.accent });
      b.text(452, 93, 'battery: 3.7 V', { a: 'l', b: 1, sz: 13.5 });
      b.text(452, 120, 'W = ?', { a: 'l', b: 1, sz: 15, c: C.accent });
    }
    return b.svg();
  }

  /* The same flashlight circuit with its switch closed and open. */
  function closedOpenSvg() {
    const b = F.start(720, 252, 'Left: a closed circuit, a 9 volt battery, a closed switch and a lit lamp, with the same current everywhere in the loop. Right: the switch is open, the lamp is dark, no current flows anywhere, and the 9 volts of the battery appear across the gap in the switch');
    const C = b.C;
    b.panel(10, 10, 345, 232, 'Closed circuit: current flows');
    let p = loop(b, 84, 92, { sw: 'closed', on: true, label: '9 V' });
    b.flow(p.xL + 38, p.yT, 1, 0);
    b.flow(p.xL + 176, p.yT, 1, 0);
    b.flow(p.xL + 105, p.yB, -1, 0);
    b.text(p.xL + 105, p.yT - 16, 'switch closed', { sz: 12.5, c: C.muted });
    b.text(p.xL + 105, p.ym - 3, 'the same current', { b: 1, sz: 13, c: C.analog });
    b.text(p.xL + 105, p.ym + 15, 'all around the loop', { sz: 12.5, c: C.muted });
    b.text(p.xR + 28, p.ym + 5, 'lit', { a: 'l', b: 1, sz: 13, c: C.warn });
    b.panel(365, 10, 345, 232, 'Open circuit: no current');
    p = loop(b, 439, 92, { sw: 'open', label: '9 V' });
    b.text(p.xL + 112, p.yT - 30, 'switch open: 9 V across the gap', { b: 1, sz: 13, c: C.accent });
    b.text(p.xL + 105, p.ym - 3, 'no current anywhere', { b: 1, sz: 13, c: C.analog });
    b.text(p.xL + 105, p.ym + 15, '0 V across the lamp', { sz: 12.5, c: C.muted });
    b.text(p.xR + 21, p.ym + 5, 'dark', { a: 'l', b: 1, sz: 13, c: C.muted });
    return b.svg();
  }

  /* The two ways of marking the direction of current in the same loop. */
  function directionSvg() {
    const b = F.start(720, 252, 'The same loop of a battery and a lamp twice. Left: conventional current, arrows leaving the plus terminal, passing through the lamp and returning to the minus terminal. Right: electron flow, electrons leaving the minus terminal and drifting the other way around the loop to the plus terminal');
    const C = b.C;
    b.panel(10, 10, 345, 232, 'Conventional current: + to −');
    let p = loop(b, 84, 76);
    b.flow(p.xL + 105, p.yT, 1, 0);
    b.flow(p.xR, p.ym - 38, 0, 1);
    b.flow(p.xL + 105, p.yB, -1, 0);
    b.flow(p.xL, p.yT + 18, 0, -1);
    b.text(p.xL + 105, p.ym - 3, 'out of the + terminal,', { sz: 12.5, c: C.muted });
    b.text(p.xL + 105, p.ym + 14, 'back into the − terminal', { sz: 12.5, c: C.muted });
    b.text(182, 228, 'the direction used on schematics', { sz: 12.5, c: C.muted });
    b.panel(365, 10, 345, 232, 'Electron flow: − to +');
    p = loop(b, 439, 76);
    const e = C.electron;
    [[p.xL + 52, p.yB, 1, 0], [p.xL + 150, p.yB, 1, 0], [p.xR, p.ym + 40, 0, -1], [p.xL + 150, p.yT, -1, 0], [p.xL + 52, p.yT, -1, 0]].forEach(([x, y, dx, dy]) => {
      b.charge(x - dx * 12, y - dy * 12, '−', { r: 6.5 });
      b.arrow(x - dx * 2, y - dy * 2, x + dx * 17, y + dy * 17, { c: e, head: 8, w: 2 });
    });
    b.flow(p.xR, p.ym - 38, 0, -1, e);
    b.text(p.xL + 105, p.ym - 3, 'out of the − terminal,', { sz: 12.5, c: C.muted });
    b.text(p.xL + 105, p.ym + 14, 'back into the + terminal', { sz: 12.5, c: C.muted });
    b.text(537, 228, 'what the electrons in the wire do', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /* DC and AC as graphs of current against time; the AC curve is a 60 Hz sine. */
  function dcAcSvg() {
    const b = F.start(720, 250, 'Two graphs of current against time over 50 milliseconds. Direct current is a level line on one side of zero. Alternating current at 60 hertz is a sine wave that swings above and below zero, one cycle every 16.7 milliseconds');
    const C = b.C;
    const draw = (x0, title, ac) => {
      b.panel(x0, 10, 345, 230, title);
      const P = b.plot({ x: x0 + 58, y: 56, w: 262, h: 140, x0: 0, x1: 50, y0: -1.3, y1: 1.3 });
      P.xticks([10, 20, 30, 40, 50], (v) => v + ' ms');
      b.line(x0 + 58, 56, x0 + 58, 196, { c: C.ink, w: 1.6 });
      b.line(x0 + 58, P.Y(0), x0 + 320, P.Y(0), { c: C.ink, w: 1.6 });
      [[1, 'one way'], [0, '0'], [-1, 'other way']].forEach(([v, t]) => {
        b.line(x0 + 53, P.Y(v), x0 + 58, P.Y(v), { c: C.ink, w: 1.4 });
        b.text(x0 + 49, P.Y(v) + 4, t, { a: 'r', sz: 11.5, c: C.muted });
      });
      b.text(x0 + 189, 232, 'time', { sz: 12.5, c: C.muted });
      if (ac) {
        P.curve((t) => Math.sin(2 * Math.PI * 60 * t * 1e-3), 0, 50, { c: C.accent, w: 2.6, n: 240 });
        const t1 = 1000 / 60;
        b.arrow(P.X(0), 48, P.X(t1), 48, { c: C.muted, both: true, w: 1.4, head: 6 });
        b.line(P.X(t1), 44, P.X(t1), P.Y(0), { c: C.muted, w: 1.2, dash: '3 3' });
        b.text(P.X(t1) + 8, 52, 'one cycle: 1/60 s ≈ 16.7 ms', { a: 'l', sz: 12.5, c: C.muted });
      } else {
        P.path([[0, 1], [50, 1]], { c: C.analog, w: 2.6 });
        b.text(P.X(25), P.Y(1) - 10, 'always the same direction', { sz: 12.5, c: C.muted });
      }
    };
    draw(10, 'Direct current (DC)', false);
    draw(365, 'Alternating current (AC), 60 Hz', true);
    return b.svg();
  }

  /* Where the two meters go: the ammeter in the path, the voltmeter across the part. */
  function metersSvg() {
    const b = F.start(640, 250, 'A battery and a lamp with two meters: an ammeter inserted in the top wire, in series with the lamp, and a voltmeter connected across the two ends of the lamp');
    const C = b.C;
    const xL = 120, xR = 380, yT = 78, yB = 210, ym = 144;
    b.wire([[xL, ym - 22], [xL, yT], [226, yT]]);
    b.wire([[254, yT], [xR, yT], [xR, ym - 14]]);
    b.wire([[xR, ym + 14], [xR, yB], [xL, yB], [xL, ym + 22]]);
    b.bat(xL, ym - 22, xL, ym + 22, { minus: true });
    b.lamp(xR, ym, { on: true });
    b.meter(240, yT, 'A', { c: C.analog });
    b.text(240, 46, 'ammeter: in the path', { sz: 12.5, c: C.muted });
    b.text(240, 28, 'Current', { b: 1, sz: 13.5, c: C.analog });
    b.wire([[xR, yT + 14], [478, yT + 14], [478, ym - 14]], { c: C.accent });
    b.wire([[478, ym + 14], [478, yB - 14], [xR, yB - 14]], { c: C.accent });
    b.dot(xR, yT + 14, { c: C.accent });
    b.dot(xR, yB - 14, { c: C.accent });
    b.meter(478, ym, 'V');
    b.text(502, ym - 14, 'Voltage', { a: 'l', b: 1, sz: 13.5, c: C.accent });
    b.text(502, ym + 4, 'voltmeter: across', { a: 'l', sz: 12.5, c: C.muted });
    b.text(502, ym + 21, 'the two points', { a: 'l', sz: 12.5, c: C.muted });
    b.text(xL - 24, ym + 5, '9 V', { a: 'r', b: 1, sz: 14 });
    b.text(xR - 32, ym + 5, 'lamp', { a: 'r', sz: 13, c: C.muted });
    b.flow(170, yT, 1, 0);
    b.flow(312, yT, 1, 0);
    return b.svg();
  }

  EL.lesson({
    id: 'charge-voltage-current',
    subcategory: 'basics',
    title: 'Charge, voltage and current',
    summary: 'Free electrons, the coulomb, voltage as energy per charge, current as charge per second, and why a circuit must be closed.',
    level: 'beginner',
    minutes: 30,
    objectives: [
      'Explain where the free electrons in a metal come from',
      'Define the coulomb, the volt and the ampere in terms of charge, energy and time',
      'Use $I = Q/t$ and $V = W/Q$',
      'Describe what is needed for current to flow, and the difference between DC and AC',
      'Tell conventional current from electron flow',
    ],
    references: [
      { book: 'grob', where: 'Chapter 1, Electricity (1–1 to 1–10: charge, the coulomb, the volt, current, the closed circuit, direction of current, DC and AC)' },
      { book: 'floyd', where: 'Chapter 2, Voltage, Current, and Resistance (2–1 to 2–4 and 2–6)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.2 Electric Current, 2.3 Voltage, 2.4 A Microscopic View of Conduction)' },
    ],
    tags: ['charge', 'voltage', 'current', 'electron', 'coulomb', 'DC', 'AC'],
    blocks: [
      {
        type: 'text',
        md:
          'Switch on a flashlight and the bulb lights instantly. Nothing visible moves, yet energy has traveled from the battery to the lamp. ' +
          'To understand how, we need three ideas: **charge** (the "stuff" that moves), **voltage** (the push that gives it energy) and **current** (how fast it moves past a point).',
      },
      {
        type: 'text',
        md:
          '## Atoms and free electrons\n\n' +
          'Every atom has a small, heavy **nucleus** of positively charged protons (plus neutral neutrons), surrounded by much lighter, negatively charged **electrons**. ' +
          'Normally the number of electrons equals the number of protons, so the atom as a whole is neutral.\n\n' +
          'Electrons sit in shells. The ones in the inner shells are held firmly; the outermost ones — the [[valence electron|valence electrons]] — are held more loosely. ' +
          'In a metal such as copper, the single valence electron of each atom is held so weakly that it drifts away and roams through the solid. ' +
          'These **[[free electron|free electrons]]** — roughly one per atom, an enormous number in every cubic millimeter — are what make metals good conductors.',
      },
      { type: 'figure', svg: atomSvg(), caption: 'A simplified copper atom. Real electrons do not run on flat circular tracks, but the picture shows the key fact: one lonely outer electron per atom, easily set free. In the solid metal those electrons roam among the atoms they left, which are now positive ions fixed in place.' },
      {
        type: 'text',
        md:
          '## Charge and the coulomb\n\n' +
          '[[Charge]] is a property of particles, like mass. It comes in two kinds: **positive** (protons) and **negative** (electrons). ' +
          'Like charges repel, unlike charges attract — and that force is what drives everything in electricity.\n\n' +
          'A single electron carries a minute charge, so we count charge in a much bigger unit, the **[[coulomb]]** (C):',
      },
      {
        type: 'formula',
        tex: '1\\text{ C} \\approx 6.25 \\times 10^{18} \\text{ electrons} \\quad\\quad e = 1.602 \\times 10^{-19}\\text{ C}',
        caption: 'One coulomb is the charge of about six and a quarter billion billion electrons.',
        where: [
          ['\\text{C}', 'coulomb, the unit of charge (symbol for the quantity: *Q*)'],
          ['e', 'the charge of one electron (negative) or one proton (positive)'],
        ],
      },
      {
        type: 'text',
        md:
          'An object is **charged** when its electrons and protons no longer balance: extra electrons make it negative, missing electrons make it positive. ' +
          'Rubbing a balloon on your hair moves a tiny fraction of a microcoulomb — enough to make your hair stand up.',
      },
      { type: 'figure', svg: chargesSvg(), caption: 'Left: the force between two charges depends only on their signs. Right: an object is charged when its electrons and protons do not balance. Only electrons are added or removed; the protons stay where they are.' },
      {
        type: 'text',
        md:
          '## Voltage: energy per charge\n\n' +
          'Pulling positive and negative charges apart takes work, just as lifting a weight does. A battery uses a chemical reaction to do that work: it piles electrons up on its negative terminal and removes them from the positive one. ' +
          'The separated charges now store energy — they "want" to get back together.\n\n' +
          '[[Voltage]] (also called **potential difference**) measures how much energy each coulomb of charge gains or loses between two points:',
      },
      {
        type: 'formula',
        tex: 'V = \\frac{W}{Q}',
        caption: 'One volt is one joule of energy per coulomb of charge: 1 V = 1 J/C.',
        where: [
          ['V', 'voltage between two points, in volts (V)'],
          ['W', 'energy (work) given to or taken from the charge, in joules (J)'],
          ['Q', 'charge moved between the two points, in coulombs (C)'],
        ],
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Voltage is always between two points',
        md:
          'A voltage is like a difference in height: it only makes sense between *two* places. "The battery is 9 V" means its + terminal is 9 V above its − terminal. ' +
          'When someone gives the voltage "at" a single point, they mean measured from a shared reference point called [[ground]].',
      },
      { type: 'figure', svg: heightSvg(), caption: 'A 9 V battery and a lamp, and the same loop drawn as heights. The battery lifts every coulomb of charge 9 V, which gives it 9 J; in the lamp the charge falls the same 9 V and hands the energy over as light and heat.' },
      {
        type: 'text',
        md:
          '## Current: charge on the move\n\n' +
          'Join the two terminals through a lamp and its connecting wires, and the free electrons in the metal feel the push. They keep bumping into the metal’s atoms, but on top of their random jiggling they slowly **drift** from the − terminal toward the + terminal. ' +
          'This steady flow of charge is the [[current]]:',
      },
      {
        type: 'formula',
        tex: 'I = \\frac{Q}{t}',
        caption: 'One ampere is one coulomb of charge passing a point every second: 1 A = 1 C/s.',
        where: [
          ['I', 'current, in amperes (A)'],
          ['Q', 'charge passing a point, in coulombs (C)'],
          ['t', 'time taken, in seconds (s)'],
        ],
      },
      {
        type: 'sim',
        id: 'electron-drift',
        title: 'Inside a copper wire',
        caption: 'Raise the voltage and watch the zig-zag paths lean toward the + end. The net count on the dashed line is the current. Notice how small the drift is compared with the random motion.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Slow electrons, fast signal',
        md:
          'In a typical wire the electrons drift at well under a millimeter per second — yet the lamp lights the instant you close the switch. ' +
          'That is because the wire is already **full** of free electrons. Like water in a full hose, pushing at one end makes charge move everywhere along the loop almost at once; the push (the electric field) travels at close to the speed of light.',
      },
      {
        type: 'example',
        title: 'Charging a phone',
        problem: 'A charger pushes a steady 0.5 A into a phone battery for 2 hours. (a) How much charge is delivered? (b) If the battery voltage is 3.7 V, how much energy does that charge carry?',
        steps: [
          'Convert time to seconds: 2 h = 2 × 3600 s = 7200 s.',
          '(a) $Q = I \\cdot t$ = 0.5 A × 7200 s = **3600 C**.',
          '(b) Rearrange $V = W/Q$ to $W = V \\cdot Q$ = 3.7 V × 3600 C = **13,320 J** (about 13.3 kJ).',
        ],
        answer: '3600 C of charge, carrying about 13.3 kJ of energy.',
        figure: { svg: phoneSvg(false), caption: 'The charging as a graph: the current stays at 0.5 A for the whole two hours.' },
        solved: { svg: phoneSvg(true), caption: 'Half a coulomb passes every second for 7200 seconds, so the charge is the shaded rectangle: its height times its width.' },
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'In 4 seconds, 10 C of charge flows past a point in a wire. What is the current?',
          answer: 2.5,
          unit: 'A',
          calc: '10/4',
          explain: '$I = Q / t$ = 10 C / 4 s = **2.5 A** (2.5 coulombs every second).',
        },
      },
      {
        type: 'text',
        md:
          '## The closed circuit\n\n' +
          'Current only flows when there is a **complete loop** of conducting material from one terminal of the source, through the load, and back to the other terminal. ' +
          'Every working circuit has the same three parts:',
      },
      {
        type: 'steps',
        title: 'Three things every circuit needs',
        items: [
          { title: 'A source of voltage', md: 'A battery, a power supply or a generator: it gives energy to the charge.' },
          { title: 'A load', md: 'The part that uses the energy — a lamp, a heater, a motor, a resistor.' },
          { title: 'A closed conducting path', md: 'Wires (and usually a switch) that connect the load across the source, forming a [[closed circuit]].' },
        ],
      },
      {
        type: 'text',
        md:
          'Open a switch or break a wire and you have an [[open circuit]]: the current stops everywhere in the loop at once. The voltage of the source is still there — it now appears across the gap — but no charge can move. ' +
          'Charge is not used up in the load: the same current that leaves the source comes back to it. What the load uses is the **energy** the charge carries.',
      },
      { type: 'figure', svg: closedOpenSvg(), caption: 'One break is enough to stop the current in the whole loop. With the switch open, the battery still has its 9 V, and all of it appears across the gap. The arrows show the current as schematics draw it, from + to −; the next figure explains.' },
      {
        type: 'compare',
        items: [
          {
            title: 'Conventional current (+ → −)',
            md:
              'The direction in which **positive** charge would move: out of the + terminal, through the circuit, into the − terminal. ' +
              'It was chosen before the electron was discovered and is used on schematics, in semiconductor symbols and in most textbooks.',
          },
          {
            title: 'Electron flow (− → +)',
            md:
              'The direction the electrons in a metal actually drift: out of the − terminal, around the loop, into the + terminal. ' +
              'Some technician courses prefer it. Both give exactly the same answers — only the arrows are reversed.',
          },
        ],
      },
      { type: 'figure', svg: directionSvg(), caption: 'The same circuit marked both ways. The electrons, being negative, drift from − to +; conventional current points the opposite way, as if positive charge were moving.' },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Choose your direction',
        md: 'The animations on this site follow the setting **Direction of current in animations** (in Settings). Switch it and replay the copper-wire animation above: the arrow flips, the electrons do not.',
      },
      {
        type: 'text',
        md:
          '## Direct and alternating current\n\n' +
          '[[Direct current]] (DC) flows in **one direction** only, because the source keeps the same polarity — batteries, solar cells and the supplies inside electronic equipment give DC. ' +
          '[[Alternating current]] (AC) **reverses direction** periodically because the source keeps swapping its polarity; the power line in North America goes through 60 complete back-and-forth cycles every second (50 in much of the rest of the world).',
      },
      { type: 'figure', svg: dcAcSvg(), caption: 'DC stays on one side of zero. The current of a 60 Hz power line reverses 120 times a second: each cycle of 16.7 ms is one swing one way and one swing back. Electricity Fundamentals uses DC — AC gets its own section later.' },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Measuring voltage and current',
        md:
          'A **voltmeter** is connected *across* the two points you are comparing — nothing needs to be disconnected. ' +
          'An **ammeter** must be put *in* the path of the current, so the circuit is broken and the meter inserted into the gap. ' +
          'A [[multimeter]] does both; you will use one on the DC bench in the [Ohm’s law lesson](#lesson-ohms-law).',
      },
      { type: 'figure', svg: metersSvg(), caption: 'The ammeter sits in the loop, so the whole current passes through it. The voltmeter touches the two ends of the lamp and compares them; the circuit is left as it was.' },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A flashlight has a good battery and a good bulb, but the switch is off. Which statement is true?',
          choices: [
            'There is no voltage anywhere in the flashlight',
            'The battery voltage appears across the open switch, but no current flows',
            'A small current still flows through the bulb',
            'The battery slowly loses its charge through the bulb',
          ],
          answer: 1,
          explain: 'With the switch open the loop is broken, so the current is zero everywhere. The battery still has its voltage, and it appears across the gap in the switch.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Metals conduct because each atom gives up a loosely held valence electron, which becomes a free electron.',
          'Charge is measured in coulombs; 1 C is the charge of about $6.25 \\times 10^{18}$ electrons.',
          'Voltage is energy per unit charge between two points: $V = W/Q$, 1 V = 1 J/C.',
          'Current is the rate of flow of charge: $I = Q/t$, 1 A = 1 C/s.',
          'Current needs a closed circuit: a source, a load and a complete conducting path. Opening the path stops the current everywhere.',
          'Conventional current goes + → −; electron flow goes − → +. Both describe the same thing.',
          'DC keeps one direction; AC reverses periodically.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why is copper a good conductor?',
        choices: [
          'Its atoms have no electrons',
          'Each atom’s single outer electron is so weakly held that it becomes a free electron',
          'Its protons can move freely through the metal',
          'It is magnetic',
        ],
        answer: 1,
        explain: 'Copper atoms have one loosely held valence electron. These electrons leave their atoms and roam the metal as free electrons, ready to carry current. Protons stay locked in the nuclei.',
      },
      {
        type: 'tf',
        q: 'The voltage of a battery is a property of a single terminal.',
        answer: false,
        explain: 'Voltage is always a difference between two points — here between the + and − terminals. A "voltage at a point" really means measured from a reference point, usually ground.',
      },
      {
        type: 'numeric',
        q: 'A current of 20 mA flows for 5 minutes. How much charge passes? (answer in coulombs)',
        answer: 6,
        unit: 'C',
        calc: '20e-3*300',
        explain: '$Q = I \\cdot t$ = 0.020 A × 300 s = **6 C**. Remember to turn minutes into seconds and mA into A.',
      },
      {
        type: 'numeric',
        q: 'A source gives 36 J of energy to 4 C of charge. What is its voltage?',
        answer: 9,
        unit: 'V',
        calc: '36/4',
        explain: '$V = W / Q$ = 36 J / 4 C = **9 V** (9 joules for every coulomb).',
      },
      {
        type: 'match',
        q: 'Match each quantity with its unit and the definition of that unit.',
        pairs: [
          ['Charge', 'coulomb (≈ 6.25 × 10¹⁸ electrons)'],
          ['Voltage', 'volt (1 J per C)'],
          ['Current', 'ampere (1 C per s)'],
          ['Energy', 'joule'],
        ],
        explain: 'Charge → coulomb; voltage → volt = joule per coulomb; current → ampere = coulomb per second; energy → joule.',
      },
      {
        type: 'multi',
        q: 'Which of these are needed for a steady current to flow? (choose all that apply)',
        choices: ['A source of voltage', 'A complete, closed path', 'A load or other conducting route between the terminals', 'An ammeter in the circuit', 'Alternating voltage'],
        answer: [0, 1, 2],
        explain: 'Current needs a source and a closed conducting path through something connected between the terminals. Meters are optional, and DC works perfectly well.',
      },
      {
        type: 'mcq',
        q: 'In a metal wire carrying current, which way do the electrons drift?',
        choices: ['From the + terminal toward the − terminal', 'From the − terminal toward the + terminal', 'They do not move at all', 'Back and forth, even with DC'],
        answer: 1,
        explain: 'Electrons are negative, so they are pushed away from − and pulled toward +. Conventional current is drawn the other way, + → −.',
      },
      {
        type: 'order',
        q: 'Put these steps in order for what happens when you close the switch of a flashlight.',
        items: [
          'The switch completes the loop',
          'The electric field spreads around the circuit almost at the speed of light',
          'Free electrons everywhere in the loop start drifting together',
          'Charge passing through the lamp filament gives up its energy as heat and light',
        ],
        explain: 'Closing the switch completes the path; the push travels around the loop almost instantly; electrons all along the wire start drifting; energy is delivered in the lamp. No electron has to travel from the battery to the lamp first.',
      },
      { type: 'gen', exercise: 'charge-current-time' },
      { type: 'gen', exercise: 'voltage-energy-charge' },
    ],
  });
})();
