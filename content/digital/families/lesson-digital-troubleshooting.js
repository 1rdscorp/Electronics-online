/* Digital → Implementation technology — lesson: Troubleshooting digital circuits (Stage 8) */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.famKit;

  /* Half-splitting along a chain of eight stages, with the suspects left after each test. */
  function splitFig() {
    const b = F.fig(760, 312, 'A chain of eight stages with a fault in stage 6. Test 1 at the output of stage 4 is good, so the fault is in stages 5 to 8. Test 2 at the output of stage 6 is bad, so it is in stage 5 or 6. Test 3 at the output of stage 5 is good, so stage 6 is faulty. Bars under the chain show the suspects shrinking from eight stages to four, two and one.');
    const C = b.C;
    const bx = (i) => 150 + i * 68;
    const bw = 44;
    b.arrow(112, 82, bx(0), 82, { c: C.wire, w: 2, head: 7 });
    b.note(106, 86.5, 'signal in', { a: 'r' });
    for (let i = 0; i < 8; i++) {
      const bad = i === 5;
      b.rect(bx(i), 60, bw, 44, { r: 6, c: bad ? C.bad : C.ink, w: 2, fill: bad ? C.bad : C.panel, fop: bad ? 0.14 : 1 });
      b.t(bx(i) + bw / 2, 87, String(i + 1), { b: 2, sz: 15, c: bad ? C.bad : C.ink });
      if (i < 7) b.arrow(bx(i) + bw, 82, bx(i + 1), 82, { c: C.wire, w: 2, head: 7 });
    }
    b.arrow(bx(7) + bw, 82, bx(7) + bw + 28, 82, { c: C.wire, w: 2, head: 7 });
    b.t(bx(5) + bw / 2, 48, 'the fault', { b: 2, c: C.bad, sz: 12.5 });
    const test = (n, after, ok) => {
      const x = bx(after) + bw + 12;
      const col = ok ? C.good : C.bad;
      b.line(x, 84, x, 122, { c: col, w: 2, dash: '4 3' });
      b.circle(x, 136, 13, { fill: col, c: col, w: 1 });
      b.t(x, 141, String(n), { b: 2, c: C.bg, sz: 14 });
      b.t(x, 168, ok ? 'good' : 'bad', { b: 2, c: col, sz: 12.5 });
    };
    test(1, 3, true);
    test(2, 5, false);
    test(3, 4, true);
    [['suspects at first', 0, 7], ['after test 1', 4, 7], ['after test 2', 4, 5], ['after test 3', 5, 5]].forEach(([lab, a, z], k) => {
      const y = 196 + k * 27;
      b.note(138, y + 13, lab, { a: 'r' });
      b.rect(bx(a), y, bx(z) + bw - bx(a), 17, { r: 4, fill: C.bad, fop: k === 3 ? 0.5 : 0.2, c: C.bad, w: 1.5 });
      b.t(bx(z) + bw + 10, y + 13, z - a + 1 === 1 ? 'stage 6' : z - a + 1 + ' stages', { a: 'l', sz: 12.5, c: C.bad, b: 2 });
    });
    return b.svg();
  }

  /* The worked example: twenty stages, the suspects after each of the five tests (worst case). */
  function split20Fig() {
    const b = F.fig(740, 266, 'Twenty stages in a row, drawn six times. At the start all twenty are suspects. A test after stage 10 leaves ten suspects, a test after stage 15 leaves five, a test after stage 13 leaves three, a test after stage 12 leaves two, and a test after stage 11 leaves one: stage 12. Five tests, against nineteen when testing stage by stage.');
    const C = b.C;
    const x0 = 150, cw = 25;
    // [test after stage, result good?, first suspect, last suspect]
    const rows = [[0, null, 1, 20], [10, true, 11, 20], [15, false, 11, 15], [13, false, 11, 13], [12, false, 11, 12], [11, true, 12, 12]];
    rows.forEach(([after, good, a, z], k) => {
      const y = 44 + k * 36;
      b.note(x0 - 12, y + 16, k ? 'test ' + k + ': ' + (good ? 'good' : 'bad') : 'start', { a: 'r', c: k ? (good ? C.good : C.bad) : C.muted, b: k ? 2 : 1 });
      for (let i = 1; i <= 20; i++) {
        const s = i >= a && i <= z;
        b.rect(x0 + (i - 1) * cw, y, cw - 3, 22, { r: 3, fill: s ? C.bad : C.panel, fop: s ? 0.22 : 1, c: s ? C.bad : C.line, w: 1.4 });
        if (k === 0 || s) b.t(x0 + (i - 1) * cw + (cw - 3) / 2, y + 15.5, String(i), { sz: 11.5, c: s ? C.ink : C.muted, b: 1 });
      }
      if (after) {
        const x = x0 + after * cw - 1.5;
        b.path('M' + (x - 6) + ',' + (y - 9) + ' L' + (x + 6) + ',' + (y - 9) + ' L' + x + ',' + (y - 1) + 'Z', { fill: good ? C.good : C.bad, c: 'none', w: 0 });
      }
      b.t(x0 + 20 * cw + 8, y + 16, z - a + 1 + (z === a ? ' suspect' : ' suspects'), { a: 'l', sz: 12.5, c: C.muted });
    });
    b.note(x0 + 10 * cw, 24, 'each test (▼) is made in the middle of the stages still suspected');
    return b.svg();
  }

  /* What a logic probe shows for four kinds of node. */
  function probeFig() {
    const b = F.fig(760, 262, 'Four kinds of node and what the three lamps of a logic probe show on each. A steady voltage above 2.0 volts lights the HIGH lamp. A steady voltage below 0.8 volts lights the LOW lamp. A pulsing signal flashes the PULSE lamp and lights both level lamps. A voltage between 0.8 and 2.0 volts, or an open node, lights no lamp at all.');
    const C = b.C;
    const cases = [
      { t: 'Valid HIGH', wave: () => 3.4, lamps: [1, 0, 0], note: 'above 2.0 V' },
      { t: 'Valid LOW', wave: () => 0.25, lamps: [0, 1, 0], note: 'below 0.8 V' },
      { t: 'Pulsing', wave: (x) => (Math.floor(x / 17) % 2 ? 3.4 : 0.25), lamps: [1, 1, 1], note: 'PULSE flashes' },
      { t: 'Bad level or open', wave: () => 1.5, lamps: [0, 0, 0], note: '0.8 V to 2.0 V: no lamp' },
    ];
    const names = ['HIGH', 'LOW', 'PULSE'];
    const cols = [C.bad, C.good, C.warn];
    cases.forEach((c, i) => {
      const x0 = 6 + i * 188;
      b.panel(x0, 8, 182, 246, c.t);
      const Y = (v) => 130 - v * 22;
      const xa = x0 + 44, xb = x0 + 168;
      [[2.0, '2.0 V'], [0.8, '0.8 V']].forEach(([v, lab]) => {
        b.line(xa, Y(v), xb, Y(v), { c: C.muted, w: 1.2, dash: '4 4' });
        b.t(xa - 5, Y(v) + 4, lab, { a: 'r', sz: 11.5, c: C.muted });
      });
      const pts = [];
      let prev = null;
      for (let x = 0; x <= xb - xa; x++) {
        const y = Y(c.wave(x));
        if (prev != null && prev !== y) pts.push([xa + x, prev]);
        pts.push([xa + x, y]);
        prev = y;
      }
      b.wire(pts, { c: C.analog, w: 2.4 });
      c.lamps.forEach((on, k) => {
        const lx = x0 + 36 + k * 55;
        b.lamp(lx, 174, on, cols[k]);
        b.t(lx, 203, names[k], { sz: 11.5, b: 2, c: on ? C.ink : C.muted });
      });
      b.note(x0 + 91, 238, c.note);
    });
    return b.svg();
  }

  /* Pulser and current tracer on a node that is shorted inside one of the loads. */
  function tracerFig() {
    const b = F.fig(740, 318, 'A node driven by gate U3 and feeding inputs of U4, U5 and U6. The input of U4 is shorted to ground inside the chip, so the whole node is stuck LOW. A pulser on the trace forces current pulses into the node; they flow along the trace and up the branch to the shorted pin of U4. The current tracer lights brightly anywhere along that path and stays dark at the output of U3 and on the branch to U5 and U6.');
    const C = b.C;
    const yn = 160, xb = 520;
    b.flow([[290, yn], [xb, yn], [xb, 76], [600, 76]], { heads: [0, 1], at: { 0: 0.5, 1: 0.6 } });
    const d = b.gate('nand', 70, yn, { h: 44 });
    d.ins.forEach((p) => b.wire([[50, p[1]], p]));
    b.t(92, yn + 44, 'U3', { b: 2 });
    b.wire([d.out, [xb, yn]]);
    b.wire([[xb, 76], [xb, 244]]);
    b.dot(xb, yn);
    [[76, 'U4'], [yn, 'U5'], [244, 'U6']].forEach(([y, n]) => {
      const g = b.gate('nand', 600, y + 9, { h: 36 });
      b.wire([[xb, y], g.ins[0]]);
      b.wire([[580, g.ins[1][1]], g.ins[1]]);
      b.wire([g.out, [g.out[0] + 22, g.out[1]]]);
      b.t(684, y + 14, n, { a: 'l', b: 2 });
    });
    // the short inside U4
    b.wire([[592, 76], [592, 112]], { c: C.bad, w: 2.4 });
    b.gnd(592, 108, { c: C.bad });
    b.t(608, 122, 'shorted to ground', { c: C.bad, b: 2, sz: 12.5, a: 'l' });
    b.t(608, 138, 'inside U4', { c: C.bad, b: 2, sz: 12.5, a: 'l' });
    // the pulser
    b.path('M290,' + (yn - 3) + ' L281,' + (yn - 30) + ' L299,' + (yn - 30) + 'Z', { fill: C.accent, c: C.accent, w: 1.5 });
    b.rect(279, yn - 78, 22, 48, { r: 4, fill: C.accent, fop: 0.18, c: C.accent, w: 1.8 });
    b.t(290, yn - 88, 'pulser', { b: 2, c: C.accent });
    // tracer readings
    const lamp = (x, y, on, side) => {
      b.lamp(x, y, on, C.warn, { r: 8 });
      const q = { sz: 12.5, b: 2, c: on ? C.warn : C.muted };
      if (side === 'l') b.t(x - 16, y + 4.5, on ? 'bright' : 'dark', Object.assign({ a: 'r' }, q));
      else b.t(x, y + 28, on ? 'bright' : 'dark', q);
    };
    lamp(190, yn + 26, false);
    lamp(410, yn + 26, true);
    lamp(xb - 22, 116, true, 'l');
    lamp(xb - 22, 206, false, 'l');
    b.note(190, yn + 72, 'tracer');
    b.note(240, 290, 'the probe reads LOW everywhere on this node, so the driver U3 looks faulty;', { a: 'l' });
    b.note(240, 307, 'the tracer shows that the pulse current goes to U4', { a: 'l' });
    b.t(40, 290, 'What the tools say:', { a: 'l', b: 2 });
    return b.svg();
  }

  /* An IC package with one gate inside and a bond from a pin to the gate; returns the pin positions. */
  function pkg(b, x, y, name, type) {
    const C = b.C;
    b.rect(x, y, 96, 84, { r: 6, c: C.muted, w: 1.6, dash: '5 4' });
    b.t(x + 48, y + 100, name, { b: 2 });
    const g = b.gate(type || 'nand', x + 34, y + 42, { h: 34 });
    return { g, pinA: [x, g.ins[0][1]], pinB: [x, g.ins[1][1]], pinY: [x + 96, y + 42] };
  }
  const cross = (b, x, y) => {
    b.line(x - 6, y - 6, x + 6, y + 6, { c: b.C.bad, w: 2.6 });
    b.line(x - 6, y + 6, x + 6, y - 6, { c: b.C.bad, w: 2.6 });
  };

  /* Three faults inside a chip and where their symptoms show. */
  function insideFig() {
    const b = F.fig(760, 344, 'Three faults inside a chip, on a trace from the output of U3 to an input of U4. Input open inside U4: the trace still carries the normal signal, but it never reaches the gate, which behaves as if that input were HIGH. Output open inside U3: nothing drives the trace, so the TTL input on it floats near 1.5 volts and the probe shows no lamp. Input of U4 shorted to ground inside the chip: the whole trace is stuck LOW, including the output pin of the healthy driver U3.');
    const C = b.C;
    const sq = (p) => b.rect(p[0] - 4, p[1] - 4, 8, 8, { r: 1, fill: C.wire, c: C.wire, w: 1 });
    const scene = (X0, title, kind) => {
      b.panel(X0, 8, 244, 328, title);
      const u1 = pkg(b, X0 + 14, 62, 'U3');
      const u2 = pkg(b, X0 + 136, 62, 'U4');
      const col = kind === 'short' ? C.bad : kind === 'outOpen' ? C.warn : C.good;
      // the driver: gate to its output pin
      if (kind === 'outOpen') {
        b.wire([u1.g.out, [u1.g.out[0] + 2, u1.g.out[1]]]);
        cross(b, u1.pinY[0] - 7, u1.pinY[1]);
      } else b.wire([u1.g.out, u1.pinY]);
      u1.g.ins.forEach((p) => b.wire([[X0 + 14, p[1]], p]));
      // the trace between the chips
      b.wire([u1.pinY, [X0 + 123, 104], [X0 + 123, u2.pinB[1]], u2.pinB], { c: col, w: 2.6 });
      sq(u1.pinY);
      sq(u2.pinB);
      // U2: the pin to its gate
      if (kind === 'inOpen') {
        b.wire([[u2.g.ins[1][0] - 6, u2.pinB[1]], u2.g.ins[1]]);
        cross(b, u2.pinB[0] + 14, u2.pinB[1]);
      } else b.wire([u2.pinB, u2.g.ins[1]]);
      b.wire([u2.pinA, u2.g.ins[0]]);
      b.wire([u2.g.out, u2.pinY]);
      if (kind === 'short') {
        b.wire([[u2.pinB[0] + 12, u2.pinB[1]], [u2.pinB[0] + 12, 122]], { c: C.bad, w: 2.4 });
        b.gnd(u2.pinB[0] + 12, 118, { c: C.bad });
      }
      const lines = kind === 'inOpen'
        ? [['on the trace: the normal signal', C.good], ['inside U4 it never arrives:', C.ink], ['the gate acts as if this', C.ink], ['input were always HIGH', C.ink]]
        : kind === 'outOpen'
          ? [['on the trace: no driver at all', C.warn], ['the TTL input on it floats', C.ink], ['near 1.5 V: the probe', C.ink], ['lights no lamp', C.ink]]
          : [['on the trace: stuck LOW', C.bad], ['every pin on the node reads', C.ink], ['LOW, the good output', C.ink], ['of U3 included', C.ink]];
      lines.forEach(([t, c], i) => b.t(X0 + 122, 204 + i * 19 + (i ? 8 : 0), t, { c, b: i ? 1 : 2, sz: i ? 12.5 : 13 }));
      b.note(X0 + 122, 316, kind === 'inOpen' ? 'found by: the output ignores it' : kind === 'outOpen' ? 'found by: probe and pulser' : 'found by: pulser and tracer');
    };
    scene(6, 'Input open inside U4', 'inOpen');
    scene(258, 'Output open inside U3', 'outOpen');
    scene(510, 'U4 input shorted to ground', 'short');
    return b.svg();
  }

  /* A solder bridge between two signals: right when they agree, a bad level when they differ. */
  function bridgeFig() {
    const b = F.fig(740, 300, 'Two gate outputs X and Y whose traces are joined by a solder bridge. A timing diagram shows what X should be, what Y should be, and the voltage actually measured on the bridged traces: a valid LOW where both should be LOW, a valid HIGH where both should be HIGH, and a level between the 0.8 volt and 2.0 volt thresholds wherever one should be HIGH and the other LOW.');
    const C = b.C;
    // the circuit
    const g1 = b.gate('nand', 46, 96, { h: 38 }), g2 = b.gate('nand', 46, 196, { h: 38 });
    [g1, g2].forEach((g) => g.ins.forEach((p) => b.wire([[28, p[1]], p])));
    b.wire([g1.out, [190, 96]]);
    b.wire([g2.out, [190, 196]]);
    b.t(180, 84, 'X', { b: 2, sz: 14 });
    b.t(180, 222, 'Y', { b: 2, sz: 14 });
    b.wire([[136, 96], [136, 196]], { c: C.bad, w: 5 });
    b.t(126, 142, 'solder', { a: 'r', b: 2, c: C.bad, sz: 12.5 });
    b.t(126, 158, 'bridge', { a: 'r', b: 2, c: C.bad, sz: 12.5 });
    // the timing diagram
    const x0 = 300, sw = 62;
    const X = [0, 1, 1, 0, 1, 0], Yv = [0, 0, 1, 1, 1, 0];
    b.t(x0 - 12, 64, 'X should be', { a: 'r', b: 2 });
    b.t(x0 - 12, 122, 'Y should be', { a: 'r', b: 2 });
    b.t(x0 - 12, 196, 'measured', { a: 'r', b: 2 });
    b.t(x0 - 12, 213, 'on both', { a: 'r', b: 2 });
    b.wave(x0, sw, 78, 48, X, { color: C.accent, width: 2.4 });
    b.wave(x0, sw, 136, 106, Yv, { color: C.accent, width: 2.4 });
    const V = (v) => 244 - v * 20;
    [[2.0, '2.0 V'], [0.8, '0.8 V']].forEach(([v, lab]) => {
      b.line(x0, V(v), x0 + 6 * sw, V(v), { c: C.muted, w: 1.2, dash: '4 4' });
      b.t(x0 + 6 * sw + 6, V(v) + 4, lab, { a: 'l', sz: 12, c: C.muted });
    });
    const lv = X.map((x, i) => (x === Yv[i] ? (x ? 3.4 : 0.25) : 1.4));
    const pts = [];
    lv.forEach((v, i) => {
      pts.push([x0 + i * sw, V(v)], [x0 + (i + 1) * sw, V(v)]);
      if (v === 1.4) {
        b.rect(x0 + i * sw + 1, V(2.0), sw - 2, V(0.8) - V(2.0), { r: 0, fill: C.bad, fop: 0.14, c: 'none', w: 0 });
        b.t(x0 + (i + 0.5) * sw, V(1.4) - 8, 'fight', { sz: 12, b: 2, c: C.bad });
      }
    });
    b.wire(pts, { c: C.analog, w: 2.6 });
    for (let i = 1; i < 6; i++) b.line(x0 + i * sw, 40, x0 + i * sw, 248, { c: C.grid, w: 1 });
    b.note(x0 + 3 * sw, 282, 'right when X and Y agree, a bad level whenever they differ');
    return b.svg();
  }

  /* An open input: TTL against CMOS. */
  function openInputFig() {
    const b = F.fig(740, 330, 'An open input on TTL and on CMOS. TTL: the base resistor of the input transistor still supplies current, and since none can leave through the open emitter it flows on into the gate, which behaves as if the input were HIGH; the pin itself sits at about 1.4 to 1.8 volts, where a probe lights no lamp. CMOS: the pin leads only to the gates of two MOSFETs, with no path to set its voltage; it drifts to a middle level where both transistors partly conduct, so current flows from the supply to ground and the output is unpredictable.');
    const C = b.C;
    const G = b.G;
    // TTL
    b.panel(8, 8, 356, 314, 'TTL: acts HIGH, but floats');
    b.flow([[196, 66], [196, 150], [222, 176], [270, 176]], { heads: [0, 2], at: { 0: 0.8, 2: 0.5 }, w: 7 });
    b.vcc(196, 66, '+5 V', { sz: 12.5 });
    const q1 = b.npn(196, 167.9, { s: 18, lead: 10, rot: 90 });
    b.res(196, 66, q1.b[0], q1.b[1], { len: 38 });
    b.t(210, 100, 'R_{1}', { a: 'l', b: 2 });
    b.wire([q1.e[0], [110, 176]]);
    b.circle(104, 176, 5, { fill: C.bg, c: C.warn, w: 2 });
    b.t(92, 181, 'open', { a: 'r', b: 2, c: C.warn });
    b.wire([q1.c, [272, 176]]);
    b.note(304, 180.5, 'to Q_{2}');
    b.t(104, 208, 'about 1.4 V to 1.8 V', { c: C.warn, sz: 12.5, b: 2 });
    b.note(104, 225, 'probe: no lamp');
    b.note(186, 278, 'no current can leave by the pin, so it flows');
    b.note(186, 296, 'on into the gate, just as for a HIGH input');
    // CMOS
    b.panel(376, 8, 356, 314, 'CMOS: undefined');
    const xm = 580;
    b.flow([[xm, 66], [xm, 258]], { heads: [], w: 7 });
    b.raw(G.vdd(xm, 66, { label: 'V_{DD}' }));
    const p = G.mos('p', xm, 108, { lead: 30 });
    const n = G.mos('n', xm, 204, { lead: 30 });
    b.raw(p.svg + n.svg);
    b.wire([[xm, 66], p.top]);
    b.wire([p.bot, n.top]);
    b.wire([n.bot, [xm, 258]]);
    b.raw(G.gnd(xm, 258));
    b.wire([p.g, [p.g[0], n.g[1]]]);
    b.wire([[470, 156], [p.g[0], 156]]);
    b.dot(p.g[0], 156);
    b.circle(464, 156, 5, { fill: C.bg, c: C.warn, w: 2 });
    b.t(452, 161, 'open', { a: 'r', b: 2, c: C.warn });
    b.wire([[xm, 156], [650, 156]]);
    b.dot(xm, 156);
    b.t(660, 161, 'Y = ?', { a: 'l', b: 2, c: C.warn });
    b.t(516, 186, 'drifts to mid-supply', { a: 'r', c: C.warn, sz: 12.5, b: 2 });
    b.t(xm + 16, 112, 'partly on', { a: 'l', sz: 12.5, c: C.analog, b: 2 });
    b.t(xm + 16, 208, 'partly on', { a: 'l', sz: 12.5, c: C.analog, b: 2 });
    b.note(554, 290, 'nothing sets the gate voltage: both transistors');
    b.note(554, 308, 'conduct a little and current flows straight through');
    return b.svg();
  }

  /* Timing mode against state mode on a logic analyzer. */
  function analyzerFig() {
    const b = F.fig(760, 338, 'Four channels of a logic analyzer: the clock and the signals A, B and Y. A dashed line marks the trigger, the moment A is 1 and B is 0. In timing mode the analyzer samples at its own fast rate, shown by a row of close tick marks, and so shows the edges where they really are and catches a narrow glitch on Y. In state mode it samples only on the rising edges of the clock, shown by dots, and lists one word per clock: 000, 000, 101, 101, 110, 110, 010, 010, 000; the glitch falls between two clock edges and is missed.');
    const C = b.C;
    const x0 = 86, per = 54, n = 9, x1 = x0 + n * per;
    const hi = 13;
    const clk = (x) => ((x - x0) % per < per / 2 ? 1 : 0);
    const A = (x) => (x >= x0 + 2 * per + 8 && x < x0 + 6 * per + 8 ? 1 : 0);
    const B = (x) => (x >= x0 + 4 * per + 8 && x < x0 + 8 * per + 8 ? 1 : 0);
    const gl = (x) => x >= x0 + 8 * per + 8 && x < x0 + 8 * per + 15;
    const Yf = (x) => ((A(x) && !B(x)) || gl(x) ? 1 : 0);
    const rows = [['CLK', 52, clk, C.ink], ['A', 100, A, C.accent], ['B', 148, B, C.accent], ['Y', 196, Yf, C.analog]];
    rows.forEach(([name, y, fn, col]) => {
      b.t(x0 - 12, y + 5, name, { a: 'r', b: 2, sz: 14 });
      const pts = [];
      let prev = null;
      for (let x = x0; x <= x1; x++) {
        const yy = y + (fn(x) ? -hi : hi);
        if (prev != null && prev !== yy) pts.push([x, prev]);
        pts.push([x, yy]);
        prev = yy;
      }
      b.wire(pts, { c: col, w: 2.2 });
    });
    const gx = x0 + 8 * per + 11.5;
    b.raw('<ellipse cx="' + gx + '" cy="196" rx="14" ry="23" style="fill:none;stroke:' + C.bad + ';stroke-width:2"/>');
    b.t(gx - 20, 232, 'glitch', { a: 'r', b: 2, c: C.bad });
    const tx = x0 + 2 * per + 8;
    b.line(tx, 26, tx, 222, { c: C.good, w: 1.6, dash: '6 4' });
    b.t(tx + 6, 24, 'trigger: A = 1 and B = 0', { a: 'l', b: 2, c: C.good, sz: 12.5 });
    for (let x = x0; x <= x1; x += 6) b.line(x, 256, x, 264, { c: C.muted, w: 1.2 });
    b.t(x0 - 12, 265, 'timing', { a: 'r', b: 2, sz: 12.5 });
    b.note(x0, 284, 'timing mode: its own fast clock, a sample at every mark', { a: 'l' });
    for (let k = 1; k <= n; k++) b.circle(x0 + k * per, 304, 4.5, { fill: C.ink, c: 'none', w: 0 });
    b.t(x0 - 12, 309, 'state', { a: 'r', b: 2, sz: 12.5 });
    b.note(x0, 328, 'state mode: one sample at each rising clock edge', { a: 'l' });
    // the state listing
    const tx0 = 628;
    b.t(tx0 + 54, 40, 'state listing', { b: 2 });
    ['clock', 'A', 'B', 'Y'].forEach((h, i) => b.t(tx0 + [10, 52, 78, 104][i], 62, h, { sz: 12.5, c: C.muted, b: 2 }));
    b.line(tx0 - 14, 70, tx0 + 118, 70, { c: C.line, w: 1.4 });
    for (let k = 1; k <= n; k++) {
      const x = x0 + k * per - 1;
      const y = 70 + k * 19;
      b.t(tx0 + 10, y, String(k), { sz: 12.5, c: C.muted, mono: 1 });
      [A(x), B(x), Yf(x)].forEach((v, i) => b.t(tx0 + [52, 78, 104][i], y, String(v), { sz: 13, mono: 1, c: i === 2 ? C.analog : C.accent, b: 2 }));
    }
    b.note(tx0 + 54, 264, 'no glitch here:', { sz: 12 });
    b.note(tx0 + 54, 280, 'it fell between', { sz: 12 });
    b.note(tx0 + 54, 296, 'two clock edges', { sz: 12 });
    return b.svg();
  }

  /* The same node on a logic analyzer and on an oscilloscope. */
  function scopeFig() {
    const b = F.fig(740, 342, 'The same signal seen two ways. The logic analyzer shows only ones and zeros: two clean pulses and a narrow one between them. The oscilloscope shows the real voltage on a 0 to 4 volt scale with the 0.8 volt and 2.0 volt thresholds: the first pulse overshoots and rings after each edge, the narrow pulse is a runt that reaches only about 1.7 volts, and the last rising edge is slow, spending a long time between the thresholds.');
    const C = b.C;
    const x0 = 110, w = 586;
    const X = (t) => x0 + (t / 100) * w;
    // the real voltage: steps with ringing, a runt, a slow edge (each piece is an RC or damped-cosine response)
    const ring = (t, t0, v0, v1) => v1 + (v0 - v1) * Math.exp(-(t - t0) / 1.3) * Math.cos((2 * Math.PI * (t - t0)) / 3.6);
    const v = (t) => {
      if (t < 8) return 0.2;
      if (t < 34) return ring(t, 8, 0.2, 3.6);
      if (t < 52) return ring(t, 34, ring(34, 8, 0.2, 3.6), 0.2);
      if (t < 55) return 3.6 + (0.2 - 3.6) * Math.exp(-(t - 52) / 5);
      if (t < 74) return 0.2 + (3.6 + (0.2 - 3.6) * Math.exp(-3 / 5) - 0.2) * Math.exp(-(t - 55) / 2.5);
      return 3.6 + (0.2 - 3.6) * Math.exp(-(t - 74) / 9);
    };
    // analyzer row
    b.t(x0 - 14, 52, 'logic', { a: 'r', b: 2 });
    b.t(x0 - 14, 69, 'analyzer', { a: 'r', b: 2 });
    const pts = [];
    let prev = null;
    for (let t = 0; t <= 100; t += 0.125) {
      const y = v(t) > 1.4 ? 42 : 72;
      if (prev != null && prev !== y) pts.push([X(t), prev]);
      pts.push([X(t), y]);
      prev = y;
    }
    b.wire(pts, { c: C.accent, w: 2.4 });
    b.note(x0 + w, 28, 'sees only 1 or 0 (threshold 1.4 V)', { a: 'r' });
    // scope
    const ys = 104, hs = 200;
    const Y = (u) => ys + hs - 10 - ((u + 0.8) / 5.4) * (hs - 20);
    b.t(x0 - 14, ys + hs / 2 - 4, 'oscillo-', { a: 'r', b: 2 });
    b.t(x0 - 14, ys + hs / 2 + 13, 'scope', { a: 'r', b: 2 });
    b.rect(x0, ys, w, hs, { r: 8, fill: 'var(--c-scope-bg)', c: C.line, w: 1.4 });
    for (let u = 0; u <= 4; u++) {
      b.line(x0, Y(u), x0 + w, Y(u), { c: 'var(--c-scope-grid)', w: 1 });
      b.t(x0 + w + 7, Y(u) + 4, u + ' V', { a: 'l', sz: 12, c: C.muted });
    }
    for (let t = 10; t < 100; t += 10) b.line(X(t), ys, X(t), ys + hs, { c: 'var(--c-scope-grid)', w: 1 });
    [[2.0, 'V_{IH} 2.0 V'], [0.8, 'V_{IL} 0.8 V']].forEach(([u, lab]) => {
      b.line(x0, Y(u), x0 + w, Y(u), { c: 'var(--c-trace2)', w: 1.3, dash: '6 5' });
      b.t(x0 + w - 8, Y(u) - 5, lab, { a: 'r', sz: 12.5, c: 'var(--c-trace2)' });
    });
    const sp = [];
    for (let t = 0; t <= 100; t += 0.125) sp.push([X(t), Y(v(t))]);
    b.wire(sp, { c: 'var(--c-trace1)', w: 2.2 });
    const tag = (t, u, lab, dy) => b.t(X(t), Y(u) + (dy || 0), lab, { sz: 12, b: 2, c: 'var(--c-trace4)' });
    tag(22, 4.05, 'ringing');
    tag(55, 2.5, 'runt pulse');
    tag(88, 0.2, 'slow edge', 4);
    b.note(x0 + w / 2, ys + hs + 24, 'time');
    return b.svg();
  }

  /* The counter that skips: what the LEDs show under the count they should show; solved: the bits. */
  function counterFig(solved) {
    const b = F.fig(740, solved ? 250 : 150, solved
      ? 'The sixteen counts 0 to 15 written in binary as rows Q3, Q2, Q1 and Q0, with the value the LEDs show underneath. The Q2 row is marked: wherever it should be 1, in counts 4 to 7 and 12 to 15, the LED stays dark, and the value shown is 4 less than the count.'
      : 'Two rows of sixteen values. The count as it should be: 0 to 15. What the LEDs show: 0, 1, 2, 3, 0, 1, 2, 3, 8, 9, 10, 11, 8, 9, 10, 11.');
    const C = b.C;
    const x0 = 196, cw = 32;
    const shown = (k) => k & ~4;
    const row = (y, lab, f, o) => {
      b.t(x0 - 14, y + 17, lab, { a: 'r', b: 2, c: (o && o.lc) || C.ink });
      for (let k = 0; k < 16; k++) {
        const q = f(k);
        b.rect(x0 + k * cw, y, cw - 3, 25, { r: 4, fill: q.fill || C.panel, fop: q.fop == null ? 1 : q.fop, c: q.stroke || C.line, w: 1.4 });
        b.t(x0 + k * cw + (cw - 3) / 2, y + 17.5, q.t, { mono: 1, sz: 13, b: 2, c: q.c || C.ink });
      }
    };
    row(26, 'count should be', (k) => ({ t: String(k) }));
    if (!solved) {
      row(76, 'the LEDs show', (k) => ({ t: String(shown(k)), c: shown(k) === k ? C.ink : C.bad, stroke: shown(k) === k ? C.line : C.bad, fill: shown(k) === k ? C.panel : C.bad, fop: shown(k) === k ? 1 : 0.12 }));
      b.note(x0 + 8 * cw, 132, 'the values in red are wrong');
      return b.svg();
    }
    [3, 2, 1, 0].forEach((bit, i) => {
      const isQ2 = bit === 2;
      row(64 + i * 30, 'Q_{' + bit + '}', (k) => {
        const v = (k >> bit) & 1;
        if (isQ2 && v) return { t: '1', c: C.bad, stroke: C.bad, fill: C.bad, fop: 0.14 };
        return { t: String(v), c: v ? C.ink : C.muted };
      }, { lc: isQ2 ? C.bad : C.ink });
    });
    row(196, 'the LEDs show', (k) => ({ t: String(shown(k)), c: shown(k) === k ? C.ink : C.bad }));
    b.note(x0 + 8 * cw, 242, 'every red 1 of Q_{2} is missing on the display, and the value shown is 4 too small there');
    return b.svg();
  }

  /* Memory test patterns: walking ones, checkerboard, and what an address fault does. */
  function memFig() {
    const b = F.fig(760, 322, 'Three memory tests. Walking ones: eight words, each with a single 1 that moves one bit position per word, from 0000 0001 to 1000 0000. Checkerboard: a grid of cells filled with alternating 0s and 1s, so that every cell differs from its neighbors. Address test: addresses 02 hex and 0A hex differ only in address bit A3; with A3 stuck LOW both select the same cell, so the value written last, AA hex, is read back at both addresses.');
    const C = b.C;
    const grid = (xg, yg, rows, cols, f, cs) => {
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const v = f(r, c);
        b.rect(xg + c * cs, yg + r * cs, cs - 2, cs - 2, { r: 3, fill: v ? C.accent : C.panel, fop: v ? 0.22 : 1, c: v ? C.accent : C.line, w: 1.3 });
        b.t(xg + c * cs + (cs - 2) / 2, yg + r * cs + cs / 2 + 3.5, String(v), { mono: 1, sz: 12, b: v ? 2 : 1, c: v ? C.accent : C.muted });
      }
    };
    b.panel(6, 8, 244, 306, 'Walking ones');
    grid(44, 50, 8, 8, (r, c) => (7 - c === r ? 1 : 0), 22);
    b.note(128, 250, 'one 1 steps through every bit:');
    b.note(128, 268, 'a stuck or shorted data line');
    b.note(128, 286, 'shows up at once');
    ['D7', 'D0'].forEach((t, i) => b.t(44 + (i ? 7 : 0) * 22 + 10, 44, t, { sz: 11.5, c: C.muted }));
    b.panel(258, 8, 244, 306, 'Checkerboard');
    grid(296, 50, 8, 8, (r, c) => (r + c) % 2, 22);
    b.note(380, 250, 'every cell differs from its');
    b.note(380, 268, 'neighbors: a short between');
    b.note(380, 286, 'two cells breaks the pattern');
    b.panel(510, 8, 244, 306, 'Address test');
    // two addresses that differ in A3 reach one cell
    const bits = (v) => v.toString(2).padStart(4, '0').split('');
    [[2, 66, '02h'], [10, 126, '0Ah']].forEach(([a, y, name]) => {
      b.t(530, y + 16, name, { a: 'l', b: 2, mono: 1 });
      bits(a).forEach((d, i) => {
        const hit = i === 0;
        b.rect(572 + i * 22, y, 20, 24, { r: 3, fill: hit ? C.bad : C.panel, fop: hit ? 0.14 : 1, c: hit ? C.bad : C.line, w: 1.3 });
        b.t(582 + i * 22, y + 17, d, { mono: 1, sz: 13, b: 2, c: hit ? C.bad : C.ink });
      });
      b.arrow(664, y + 12, 694, 108 + (y < 100 ? -4 : 4), { c: C.wire, w: 1.8, head: 7 });
    });
    b.t(582, 58, 'A3', { sz: 11.5, c: C.bad, b: 2 });
    b.rect(696, 92, 44, 32, { r: 4, fill: C.panel, c: C.ink, w: 1.8 });
    b.t(718, 113, 'AAh', { mono: 1, sz: 13, b: 2 });
    b.note(718, 142, 'one cell', { sz: 12 });
    b.t(632, 190, 'write 55h to 02h, then AAh to 0Ah', { sz: 12 });
    b.t(632, 208, 'read 02h: AAh comes back', { sz: 12, c: C.bad, b: 2 });
    b.note(632, 250, 'with A3 stuck LOW both');
    b.note(632, 268, 'addresses select the same cell:');
    b.note(632, 286, 'the line in which they differ');
    return b.svg();
  }

  EL.lesson({
    id: 'digital-troubleshooting',
    subcategory: 'logic-families',
    title: 'Troubleshooting digital circuits',
    summary: 'A systematic way to find faults in logic circuits: check power and clock first, compare with the truth table, and half-split. What faults inside and outside ICs look like, how to read a logic probe, pulser and current tracer, when to use a logic analyzer, and how to test sequential, arithmetic and memory circuits.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Follow a systematic troubleshooting method: observe, check power, ground and clock, compare with the expected behavior, and half-split',
      'Recognize the symptoms of open and shorted pins inside ICs and of open traces, bridges, missing supplies and floating inputs outside them',
      'Interpret the readings of a logic probe, logic pulser and current tracer',
      'Choose between timing and state mode on a logic analyzer and set a useful trigger',
      'Plan tests for counters, adders and memories, including walking-ones and checkerboard RAM tests',
    ],
    references: [
      { book: 'maini', where: 'Chapter 16, sections 16.1 General Troubleshooting Guidelines (16.1.1 Faults Internal to Digital Integrated Circuits, 16.1.2 Faults External to Digital Integrated Circuits), 16.2 Troubleshooting Sequential Logic Circuits, 16.3 Troubleshooting Arithmetic Circuits, 16.4 Troubleshooting Memory Devices, 16.16 Logic Probe and 16.17 Logic Analyser' },
      { book: 'kleitz', where: 'Chapter 3, section 3-6 Introduction to Troubleshooting Techniques, and the Troubleshooting Exercises at the end of later chapters' },
      { book: 'scherz', where: 'Chapter 12, section 12.5.3 Logic Probes and Logic Pulsers; Chapter 7, section 7.2.11 Troubleshooting the Circuits You Build' },
    ],
    tags: ['troubleshooting', 'fault finding', 'logic probe', 'logic pulser', 'current tracer', 'logic analyzer', 'half-splitting', 'stuck-at fault', 'open input', 'solder bridge', 'walking ones', 'checkerboard', 'memory test'],
    blocks: [
      {
        type: 'text',
        md:
          'When a car will not start, a good mechanic does not begin by taking the transmission apart. First: is there fuel, is the battery charged, does the starter turn? Most faults are simple, and checking the simple things first is quick. A doctor works the same way — pulse, temperature, blood pressure — before ordering a scan.\n\n' +
          'Digital circuits reward the same habit. A large share of faults on a board are a missing supply, a missing clock, a floating input, a bad solder joint or a short between traces; only a minority are failed chips. This lesson gives you a **method**, shows what the common faults **look like** on your instruments, and practices it on a bench where the fault is hidden from you.',
      },
      { type: 'text', md: '## A systematic method' },
      {
        type: 'steps',
        title: 'Finding a fault',
        items: [
          { title: 'Observe and define the symptom', md: 'What exactly is wrong, and what still works? Does it fail always, or only when warm, at one input combination, or after a while? Write it down. A good description often points straight at a block of the circuit.' },
          { title: 'Look and feel', md: 'With the power off: chips inserted backward or in the wrong socket, bent pins, solder bridges, cracked traces, burned parts. With the power on, carefully: a chip that is too hot to touch is a strong clue.' },
          { title: 'Check power, ground and clock first', md: 'Measure $V_{CC}$ and ground **at the pins of each chip**, not just at the supply. Check that the clock is present with the right level and frequency, and that reset lines are not stuck active.' },
          { title: 'Compare with the expected behavior', md: 'Apply known inputs and compare each output with the truth table or timing diagram. Note which input combinations fail — the pattern of failures is a fingerprint of the fault.' },
          { title: 'Half-split', md: 'Test in the middle of the suspect signal path. If the signal is good there, the fault is after that point; if it is bad, before. Repeat on the half that is wrong.' },
          { title: 'Repair, then verify', md: 'Fix the fault, then test the whole circuit again under the conditions in which it failed. Note what you found: the same fault often comes back on other boards.' },
        ],
      },
      { type: 'figure', svg: splitFig(), caption: '[[Half-splitting]] along a chain of eight stages. Each test is made in the middle of the stages still suspected and halves them, so three tests find the faulty stage among eight.' },
      {
        type: 'formula',
        tex: R`m = \lceil \log_2 N \rceil`,
        caption: 'Number of measurements half-splitting needs to locate one faulty stage',
        where: [
          ['N', 'the number of stages (or test points) in the suspect path'],
          ['m', 'the number of measurements, rounded up to a whole number'],
          ['\\lceil\\;\\rceil', 'round up: 9 stages need 4 tests, not 3.17'],
        ],
      },
      {
        type: 'example',
        title: 'Testing stage by stage or half-splitting',
        problem: 'A signal passes through 20 stages of logic and arrives wrong at the end. How many measurements does it take, in the worst case, to find the bad stage by testing from the input onward, and by half-splitting?',
        steps: [
          'Stage by stage: in the worst case the fault is in the last stage, so you test the output of 19 stages (the 20th is already known to be bad): **19** measurements.',
          'Half-splitting: $\\log_2 20 = 4.32$, rounded up gives **5** measurements (20 → 10 → 5 → 3 → 2 → 1 suspects).',
        ],
        answer: '19 measurements stage by stage; 5 by half-splitting.',
        solved: { svg: split20Fig(), caption: 'The worst case for twenty stages: after every test the larger half is left. Five tests end at a single stage, here stage 12.' },
      },
      { type: 'keys', calc: 'log(20)/log(2)', title: 'log₂ 20 on the calculator', caption: 'Then round up to the next whole number.' },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A shift-register chain has 40 stages. What is the largest number of measurements half-splitting can need to find a single faulty stage?',
          answer: 6,
          tolerance: 0,
          calc: [{ expr: 'log(40)/log(2)', label: 'log₂ 40' }, { expr: 'Ans', round: 'up', label: 'round up' }],
          explain: '$\\log_2 40 = 5.32$, so 6 measurements: 40 → 20 → 10 → 5 → 3 → 2 → 1. Five would only cover 32 stages.',
        },
      },
      { type: 'text', md: '## Logic probe, pulser and current tracer' },
      {
        type: 'text',
        md:
          'A **[[Logic probe|logic probe]]** clips to the circuit’s own supply and has a tip you touch on a node. It lights one lamp for a valid HIGH, another for a valid LOW and a third that flashes for pulses — even single pulses only nanoseconds wide, which it stretches so you can see them. Crucially, it lights **nothing** for a voltage between the thresholds: a floating TTL input, two outputs fighting, or a node with no driver at all. A meter would show you a number there; the probe tells you directly that the level is not a valid logic level.',
      },
      { type: 'figure', svg: probeFig(), caption: 'What a logic probe shows. The dashed lines are the TTL thresholds 0.8 V and 2.0 V; many probes have a switch to use CMOS thresholds instead. The last case is the telling one: no lamp at all.' },
      {
        type: 'compare',
        items: [
          { title: 'Logic pulser', md: 'A **[[Logic pulser|logic pulser]]** forces short pulses into a node, briefly overpowering whatever drives it. Probe the next stage: if the pulses come through, that path works. A node that **will not move** under the pulser is shorted to $V_{CC}$ or ground.' },
          { title: 'Current tracer', md: 'A **[[Current tracer|current tracer]]** senses the magnetic field of current pulses through a trace or pin, without contact. With the pulser driving a shorted node, the tracer lights strongly along the path to the short and goes dark past it — it finds **which** pin or trace on a node takes the current.' },
        ],
      },
      { type: 'figure', svg: tracerFig(), caption: 'Pulser and tracer on a node that is stuck LOW. The probe cannot tell which chip is at fault, because every pin on the node reads the same. The tracer can: it is bright only along the way from the pulser to the pin that swallows the current.' },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Low-voltage logic only',
        md: 'These techniques are for low-voltage logic boards. Switch off before you remove chips, solder or cut traces. Equipment that plugs into a 120 V AC wall outlet has dangerous voltages in its power supply: leave troubleshooting there to qualified people, and never probe live line-voltage wiring.',
      },
      { type: 'text', md: '## Faults inside ICs' },
      {
        type: 'table',
        caption: 'Internal IC faults and their symptoms (TTL; with CMOS an open input floats unpredictably instead of acting HIGH).',
        head: ['Fault', 'What you see on the node', 'With pulser and tracer'],
        rows: [
          ['Input open inside the chip', 'The node outside follows its driver normally, but the gate acts as if that input were HIGH', 'Pulses on the input pin do not reach the output'],
          ['Output open inside the chip', 'The node has no driver: the inputs it feeds float — the probe shows a bad level (about 1.5 V with TTL loads)', 'Tracer shows no current at the output pin'],
          ['Input or output shorted to ground', 'The whole node is stuck LOW, whatever drives it ([[Stuck-at fault|stuck-at-0]])', 'The pulser cannot move it; the tracer leads to the shorted pin'],
          ['Input or output shorted to $V_{CC}$', 'The whole node is stuck HIGH (stuck-at-1)', 'As above'],
          ['Short between two pins', 'Correct when the two signals agree, a bad level (a fight) when they differ', 'Tracer follows the current between the two pins'],
        ],
      },
      {
        type: 'text',
        md:
          'Two points are easy to miss. First, a **short on a node affects every pin on it**: when an input of U4 is shorted to ground, the output of U3 that drives it reads LOW too, and U3 looks guilty. Only the tracer (or lifting pins one at a time) tells the two apart. Second, an **open input does not show on the node at all** — the signal is there on the pin; it just never gets into the chip. You find it by noticing that the output ignores that input.',
      },
      { type: 'figure', svg: insideFig(), caption: 'Three internal faults and where their symptoms appear. An open input leaves the trace looking healthy; an open output leaves it with no driver; a short puts the same wrong level on every pin of the node, so the chip that looks guilty may be the good one.' },
      { type: 'text', md: '## Faults outside ICs' },
      {
        type: 'text',
        md:
          'Most faults on a new board are outside the chips:\n\n' +
          '* **Open traces, cracked solder joints, broken wires** — the signal is good at the source pin and missing at the far end; the far inputs float.\n' +
          '* **Shorts between traces**, often solder bridges between neighboring pins — two signals fight whenever they differ.\n' +
          '* **Missing supply or ground** on one chip — every gate on it misbehaves; inputs may even back-feed a little voltage onto the supply pin.\n' +
          '* **[[Floating input|Floating inputs]]** — unused inputs left open, or a pull-up forgotten on an open-collector line.\n' +
          '* **Poor [[Decoupling capacitor|decoupling]]** — random, timing-dependent errors that change when you touch the board or move the probe.\n' +
          '* **[[Bus contention]]** — two tri-state drivers enabled together: hot chips and bad levels on the bus (see [Gate outputs and interfacing](#lesson-gate-outputs-interfacing)).\n' +
          '* **Too slow or too heavily loaded signals** — fan-out exceeded, long lines, clock edges too slow.',
      },
      { type: 'figure', svg: bridgeFig(), caption: 'A solder bridge between two signals. The fault hides whenever X and Y happen to agree and shows as a level between the thresholds (no lamp on the probe) whenever they differ, so test with input combinations that make the two signals different.' },
      { type: 'figure', svg: openInputFig(), caption: 'Why an open input behaves differently in the two technologies. A TTL input supplies its own current and acts as a HIGH, though the pin sits at a bad level; a CMOS input has nothing to hold it, and the gate may do anything, including drawing extra supply current.' },
      {
        type: 'sim',
        id: 'logic-fault-bench',
        params: {},
        caption: 'A 2-to-1 multiplexer built from a 74LS00 (U1) and a 74LS04 (U2) has one hidden fault. Set A, B and S and compare F with the truth table, then use the probe, pulser and tracer on the pads. When you know the fault, name it and press Check. “New fault” hides another one.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A node joining the output of gate U5 to inputs of U6 and U7 stays LOW whatever U5’s inputs are. The logic pulser on the node cannot make it pulse. With the pulser still on the node, the current tracer is bright at U6’s input pin and dark at U5’s output pin and at U7. What is the most likely fault?',
          choices: [
            'U6’s input is shorted to ground inside U6',
            'U5’s output is shorted to ground inside U5',
            'U5’s output is open inside U5',
            'The trace to U7 is open',
          ],
          answer: 0,
          explain: 'A node the pulser cannot move is shorted to a rail. The pulse current flows to where the short is — here into U6’s input pin — so U6 must be replaced, even though U5’s output looked faulty.',
        },
      },
      { type: 'text', md: '## The logic analyzer' },
      {
        type: 'text',
        md:
          'A logic probe looks at one node at a time and cannot show *when* things happen. A **[[Logic analyzer|logic analyzer]]** records 8 to hundreds of channels at once into memory and displays them afterward. It has two ways of sampling:\n\n' +
          '* **Timing mode** (asynchronous): it samples every channel on its own fast internal clock and draws timing diagrams. Use it to see the order of edges, delays, missing pulses and glitches. Sample at least four times faster than the fastest signal — better ten — or narrow pulses fall between samples. Many analyzers have a **glitch-capture** mode that marks any extra transition between two samples.\n' +
          '* **State mode** (synchronous): it samples on the edges of a clock taken *from the circuit under test* and lists one word per clock, like a table of what the circuit saw. Use it to follow a counter, a state machine or the data on a processor bus.\n\n' +
          'Because memory is limited, the **trigger** decides what is recorded: a word on several channels, an edge, a sequence of events, or a glitch. The analyzer can also keep data from *before* the trigger, so you can see what led up to a fault. It shows only logic levels, though: for slow edges, ringing or a bad level, use an oscilloscope (see [Using the oscilloscope](#lesson-oscilloscope)).',
      },
      { type: 'figure', svg: analyzerFig(), caption: 'Timing mode samples continuously (ticks) and can catch the short glitch on Y; state mode samples only on the circuit’s rising clock edges (dots) and lists one word per clock, so the glitch never appears in its listing. The dashed line is the trigger.' },
      { type: 'figure', svg: scopeFig(), caption: 'What the analyzer cannot show. It turns every sample into a 1 or a 0, so ringing, a runt pulse that never reaches a valid HIGH, and a slow edge all look like clean logic. When the levels themselves are in doubt, look at the same node with an oscilloscope.' },
      { type: 'text', md: '## Sequential, arithmetic and memory circuits' },
      {
        type: 'text',
        md:
          '**Sequential circuits** add the clock and memory to everything above. Check the clock *at each flip-flop* — level, frequency and clean edges — and check that asynchronous clear and preset inputs are inactive. Then step through the sequence (single-step the clock, or use a state-mode analyzer) and compare with the [state diagram](#lesson-state-machines). The pattern of wrong states tells you which bit is at fault. Faults that come and go with temperature or supply voltage often point to timing: setup and hold violations, clock skew or a slow edge (see [Sequential timing](#lesson-sequential-timing)).\n\n' +
          '**Arithmetic circuits** are tested with patterns chosen to exercise each part: all zeros, all ones, a single 1 walked through every bit of each operand, and sums that make a carry ripple the whole length (0111 + 0001). A wrong bit that appears only when a carry ripples points at the carry path of that stage.',
      },
      {
        type: 'example',
        title: 'A counter that skips',
        problem: 'A synchronous 4-bit counter drives four LEDs. They show 0, 1, 2, 3, 0, 1, 2, 3, 8, 9, 10, 11, 8, 9, 10, 11, then 0 again. What does this tell you, and what do you measure next?',
        figure: { svg: counterFig(false), caption: 'What the LEDs show, under the count they should show.' },
        steps: [
          'The pattern is the correct count with the weight-4 bit ($Q_2$) always 0: 4–7 appear as 0–3 and 12–15 as 8–11.',
          'The counter still reaches 8 after 7, and the counter’s own logic needs $Q_2$ to get there, so the count inside the chip is right. The fault is between the chip’s internal $Q_2$ and the LED.',
          'Probe the $Q_2$ pin: if it pulses (at one eighth of the clock rate), the fault is after it — the LED, its resistor or the trace. If it is a steady LOW, the output stage or something on that node is shorted to ground; use the pulser and tracer to find which.',
        ],
        answer: 'Bit $Q_2$ never reaches the display; probe the $Q_2$ pin to tell a chip fault from a display-path fault.',
        solved: { svg: counterFig(true), caption: 'The same sixteen counts in binary. The wrong values are exactly those where $Q_2$ should be 1, and each is 4 too small: the weight of the missing bit.' },
      },
      {
        type: 'text',
        md:
          '**Memories** have too many cells to check one by one, so test programs write patterns and read them back:\n\n' +
          '* **Walking ones** — write a word with a single 1 and move it through every bit position (and the same with a single 0). A data line stuck at 0 or 1, or two data lines shorted, shows up at once.\n' +
          '* **Checkerboard** — fill the memory with alternating 0s and 1s (01010101 then 10101010 in neighboring cells) and read it back; then the inverse. Shorts between neighboring cells or lines show up as a broken pattern.\n' +
          '* **Address test** — write a different value to every address, then read them all. If two addresses return the same value, an address line is stuck or open: the two addresses differ only in that line, so they reach the same cell.\n' +
          '* **ROMs** are checked by reading every location and comparing a checksum (or the whole contents) with the known-good data.',
      },
      { type: 'figure', svg: memFig(), caption: 'Three test patterns. Walking ones exercises each data line on its own; the checkerboard makes every cell differ from its neighbors; the address test catches two addresses that land on the same cell, and the bit in which those addresses differ names the faulty line.' },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A test program writes 0x11 to address 0x0000 and then 0x22 to address 0x0040 of a RAM. Reading address 0x0000 gives back 0x22. Which line is most likely faulty?',
          choices: ['Address line A6', 'Address line A4', 'Data line D1', 'Data line D5'],
          answer: 0,
          explain: '0x0000 and 0x0040 differ only in bit 6 (0x40 = 0100 0000). If A6 is stuck LOW (or open), both addresses select the same cell, so the second write overwrites the first. The data itself came back intact, so the data lines are not the problem.',
        },
      },
      {
        type: 'reveal',
        title: 'Why “check power first” is not a cliché',
        md: 'An unpowered chip is still connected to signals from its powered neighbors. Current flows from their HIGH outputs into its inputs and on through the protection structures to its supply pin, which can then sit at a volt or two. The chip may half-work, its outputs may sit at odd levels, and it can be damaged. Every symptom looks like a logic fault — until you measure $V_{CC}$ on the chip’s own pin.',
      },
      {
        type: 'keypoints',
        items: [
          'Work systematically: define the symptom, look for obvious damage, check power, ground and clock at the chip pins, compare with the truth table or timing diagram, then half-split.',
          'Half-splitting needs only $\\lceil \\log_2 N \\rceil$ measurements to find one bad stage among $N$.',
          'A logic probe shows valid HIGH, valid LOW and pulses — and no lamp for a bad level or an open node. A pulser injects pulses; a current tracer follows the current to a short.',
          'A node stuck at a level that the pulser cannot move is shorted to a rail; the short may be in the driver or in any input on that node.',
          'An open output leaves its inputs floating (bad level); an open input leaves the node normal but the gate ignores that input (a TTL input acts HIGH).',
          'Timing mode on a logic analyzer samples on its own fast clock and catches glitches; state mode samples on the circuit’s clock and lists words. The trigger chooses what is recorded.',
          'Test memories with walking ones, checkerboard and address patterns; two addresses that return the same data point to the address line in which they differ.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'A board that worked yesterday is completely dead today: no output changes at all. What should you check first?',
        choices: ['The supply voltage at the chips’ $V_{CC}$ and ground pins, and the clock', 'Replace the most complex chip', 'The truth table of each gate', 'The logic analyzer’s trigger settings'],
        answer: 0,
        explain: 'When nothing works, the cause is almost always something everything shares: power, ground, clock or reset. Check those at the chip pins before anything else.',
      },
      {
        type: 'tf',
        q: 'A logic probe that lights neither its HIGH nor its LOW lamp on a TTL node shows that the node is at a voltage between the valid levels or not connected to any output.',
        answer: true,
        explain: 'True. The probe lights a level lamp only for a valid HIGH or LOW. Between the thresholds — a floating input, an open output, two outputs fighting — it lights nothing.',
      },
      {
        type: 'numeric',
        q: 'A signal path has 100 test points. How many measurements does half-splitting need in the worst case to locate one faulty stage?',
        answer: 7,
        tolerance: 0,
        calc: [{ expr: 'log(100)/log(2)', label: 'log₂ 100' }, { expr: 'Ans', round: 'up', label: 'round up' }],
        explain: '$\\log_2 100 = 6.64$, rounded up to 7. Six measurements cover only 64 points.',
      },
      {
        type: 'multi',
        q: 'Which of these would make a logic probe show a bad level (no lamp) on a TTL node? (Select all that apply.)',
        choices: ['The output driving the node is open inside its chip', 'Two outputs on the node fight, one HIGH and one LOW', 'The node is shorted to ground', 'A trace break separates the node from its driver', 'The node carries a 1 kHz square wave'],
        answer: [0, 1, 3],
        explain: 'An open output or a broken trace leaves TTL inputs floating at about 1.5 V, and two fighting outputs settle between the levels: no lamp. A short to ground gives a valid LOW; a square wave gives PULSE.',
      },
      {
        type: 'order',
        q: 'Put these troubleshooting steps in a sensible order.',
        items: ['Define the symptom and what still works', 'Inspect for damage, bridges and wrongly installed chips', 'Check power, ground and clock at the chip pins', 'Compare outputs with the truth table or timing diagram', 'Half-split to locate the faulty stage', 'Repair and re-test the whole circuit'],
        explain: 'Start with the cheapest, most likely causes and narrow down; finish by checking that the repair really cured the original symptom.',
      },
      {
        type: 'match',
        q: 'Match each tool with the job it does best.',
        pairs: [
          ['Logic probe', 'Shows whether one node is HIGH, LOW, pulsing or at a bad level'],
          ['Logic pulser', 'Injects pulses into a node to test the path that follows it'],
          ['Current tracer', 'Follows the current along a shorted node to the pin that takes it'],
          ['Logic analyzer', 'Records many channels at once around a trigger event'],
        ],
        explain: 'Probe and pulser work together on one node; the tracer finds where a short is; the analyzer shows timing and sequences across many signals.',
      },
      {
        type: 'mcq',
        q: 'You need to see a 15 ns glitch on a control line that sometimes resets a counter. Which logic-analyzer setting is right?',
        choices: ['Timing mode with a fast sample rate (or glitch capture), triggered on the glitch or the reset', 'State mode clocked by the counter’s clock', 'State mode clocked by the glitch', 'Any mode: every sample shows every edge'],
        answer: 0,
        explain: 'State mode samples only once per circuit clock and would miss a short glitch between clock edges. Timing mode sampling much faster than 15 ns — or a glitch-capture mode — records it, and triggering on it shows what happened just before.',
      },
      {
        type: 'mcq',
        q: 'A NAND gate’s output stays LOW. Its input pin 1 shows PULSE on the probe and pin 2 shows a steady HIGH. When the pulser drives the output pin, the probe on the next stage shows PULSE. What is the most likely fault?',
        choices: ['Input pin 1 is open inside the chip', 'The output is shorted to ground', 'The output is open inside the chip', 'The gate has no supply'],
        answer: 0,
        explain: 'The output can be pulsed, so it is not shorted; the next stage follows it, so the path is fine. The gate behaves as if pin 1 were stuck HIGH, which with pin 2 HIGH holds the NAND output LOW — the classic sign of a TTL input open inside the chip.',
      },
      { type: 'gen', exercise: 'probe-fault-diagnosis' },
      { type: 'gen', exercise: 'half-split-steps' },
    ],
  });
})();
