/* Digital → Implementation technology — lesson: Open-collector, tri-state and interfacing logic (Stage 8) */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.famKit;
  const FAM = F.FAM;

  /* The three kinds of output as switches: push-pull, open collector / open drain, tri-state. */
  function kindsFig() {
    const b = F.fig(740, 318, 'Three kinds of logic output drawn as switches inside the chip. Push-pull: one switch to the supply and one to ground, and one of them is always closed, so the pin is driven HIGH or LOW. Open collector or open drain: only the switch to ground; an external pull-up resistor to the supply makes the HIGH. Tri-state: both switches, plus an enable input that can open both, leaving the pin disconnected in the high-impedance state Z.');
    const C = b.C;
    const panel = (X0, title, kind) => {
      b.panel(X0, 8, 236, 302, title);
      const x = X0 + 84;
      b.rect(X0 + 22, 46, 114, 212, { r: 8, c: C.muted, w: 1.4, dash: '5 4' });
      b.note(X0 + 30, 250, 'chip', { a: 'l', sz: 12 });
      if (kind !== 'oc') {
        b.vcc(x, 68, '+V', { sz: 12.5 });
        b.sw(x, 68, x, 138, { open: kind === 'tri' });
      }
      b.sw(x, 162, x, 228, { open: kind !== 'oc' });
      b.wire([[x, kind === 'oc' ? 150 : 138], [x, 162]]);
      b.gnd(x, 228);
      b.wire([[x, 150], [X0 + 196, 150]]);
      b.dot(x, 150);
      b.term(X0 + 201, 150);
      b.t(X0 + 213, 155, kind === 'tri' ? 'Z' : 'Y', { a: 'l', b: 2, sz: 14, c: kind === 'tri' ? C.warn : C.ink });
      if (kind === 'pp') {
        b.t(x - 16, 108, 'closed', { a: 'r', sz: 12.5, c: C.good });
        b.t(x - 16, 200, 'open', { a: 'r', sz: 12.5, c: C.muted });
        b.note(X0 + 118, 282, 'one switch is always closed:');
        b.note(X0 + 118, 299, 'the pin is driven HIGH or LOW');
      } else if (kind === 'oc') {
        b.vcc(X0 + 166, 68, '+V', { sz: 12.5 });
        b.res(X0 + 166, 68, X0 + 166, 150, { len: 40 });
        b.dot(X0 + 166, 150);
        b.t(X0 + 180, 106, 'R_{P}', { a: 'l', b: 2 });
        b.t(x - 16, 200, 'closed', { a: 'r', sz: 12.5, c: C.good });
        b.note(X0 + 118, 282, 'it can only pull LOW; the');
        b.note(X0 + 118, 299, 'outside resistor makes the HIGH');
      } else {
        b.t(x - 16, 108, 'open', { a: 'r', sz: 12.5, c: C.muted });
        b.t(x - 16, 200, 'open', { a: 'r', sz: 12.5, c: C.muted });
        b.t(X0 + 162, 100, '~{OE} = 1', { b: 2, sz: 12.5, c: C.accent });
        b.note(X0 + 118, 282, 'disabled, both switches open:');
        b.note(X0 + 118, 299, 'the pin lets go (high impedance)');
      }
    };
    panel(8, 'Push-pull', 'pp');
    panel(252, 'Open collector / drain', 'oc');
    panel(496, 'Tri-state', 'tri');
    return b.svg();
  }

  /* Open-collector (TTL) and open-drain (CMOS) output stages with their external pull-up. */
  function ocFig() {
    const b = F.fig(720, 300, 'Left, an open-collector TTL output: only the lower transistor of the totem pole is left inside the chip, its collector is the output pin, and an external pull-up resistor to a supply provides the HIGH. Right, the CMOS equivalent, an open-drain output: an N-channel MOSFET to ground whose drain is the pin, with an external pull-up.');
    const C = b.C;
    const panel = (X0, title, mos) => {
      b.panel(X0, 8, 348, 284, title);
      b.rect(X0 + 24, 50, 176, 222, { r: 8, c: C.muted, w: 1.4, dash: '5 4' });
      b.note(X0 + 36, 72, 'inside the chip', { a: 'l' });
      let top, bot, ctl;
      if (mos) {
        const m = b.nmos(X0 + 122, 180, { lead: 26 });
        top = m.d;
        bot = m.s;
        ctl = m.g;
      } else {
        const q = b.npn(X0 + 137, 180, { s: 22, lead: 18 });
        top = q.c;
        bot = q.e[0];
        ctl = q.b;
      }
      b.wire([ctl, [X0 + 52, ctl[1]]]);
      b.note(X0 + 40, 158, 'from the', { a: 'l' });
      b.note(X0 + 40, 174, 'logic', { a: 'l' });
      b.wire([bot, [bot[0], 236]]);
      b.gnd(bot[0], 236);
      b.wire([top, [top[0], 116], [X0 + 296, 116]]);
      b.circle(X0 + 200, 116, 4.5, { fill: C.bg, c: C.wire, w: 2 });
      b.vcc(X0 + 256, 52, '+V');
      b.res(X0 + 256, 52, X0 + 256, 116, { len: 40 });
      b.dot(X0 + 256, 116);
      b.term(X0 + 301, 116);
      b.t(X0 + 313, 121, 'Y', { a: 'l', b: 2, sz: 14 });
      b.t(X0 + 270, 80, 'R_{P}', { a: 'l', b: 2 });
      b.note(X0 + 270, 97, 'outside', { a: 'l' });
      b.note(X0 + 270, 170, 'the ' + (mos ? 'drain' : 'collector'));
      b.note(X0 + 270, 187, 'is the pin');
      b.arrow(X0 + 240, 160, X0 + 207, 124, { c: C.muted, w: 1.6, head: 7 });
    };
    panel(8, 'Open collector (TTL)', false);
    panel(364, 'Open drain (CMOS)', true);
    return b.svg();
  }

  /* Small diamond with a bar under it: the mark of an open-collector or open-drain output. */
  function ocMark(b, x, y) {
    b.path('M' + x + ',' + (y - 6) + ' l5,5 l-5,5 l-5,-5 Z', { c: b.C.accent, w: 1.6 });
    b.line(x - 5, y + 7, x + 5, y + 7, { c: b.C.accent, w: 1.6 });
  }

  /* Three open-collector inverters sharing one line: wired-AND. */
  function wiredFig() {
    const b = F.fig(720, 296, 'Three open-collector inverters with inputs A, B and C. Their outputs Y1, Y2 and Y3 are joined on one line, which a single resistor pulls up to 5 volts. The line is HIGH only when every output is off, so it is the AND of the three outputs, which equals the NOR of A, B and C.');
    const C = b.C;
    b.vcc(330, 40, '+5 V');
    b.res(330, 40, 330, 104, { len: 38 });
    b.t(344, 76, 'R_{P}', { a: 'l', b: 2 });
    b.wire([[330, 104], [330, 236]]);
    [116, 176, 236].forEach((y, i) => {
      const g = b.gate('not', 140, y, { h: 38 });
      ocMark(b, 151, y - 1);
      b.wire([[84, y], g.ins[0]]);
      b.term(79, y);
      b.t(66, y + 5, 'ABC'[i], { a: 'r', b: 2, sz: 14 });
      b.wire([g.out, [330, y]]);
      if (i < 2) b.dot(330, y);
      b.t(250, y - 9, 'Y_{' + (i + 1) + '}', { b: 2 });
    });
    b.wire([[330, 116], [400, 116]]);
    b.term(405, 116);
    b.t(430, 100, 'HIGH only when every', { a: 'l', b: 2 });
    b.t(430, 118, 'output is off:', { a: 'l', b: 2 });
    b.raw(b.G.fx(430, 158, 'Y_1·Y_2·Y_3 = ~{A + B + C}', { size: 18, color: C.accent }));
    b.note(430, 196, 'any one output that turns on', { a: 'l' });
    b.note(430, 213, 'pulls the whole line LOW', { a: 'l' });
    return b.svg();
  }

  /* The three conditions on the pull-up: LOW-state current, HIGH level, rise time. */
  function pullupFig() {
    const b = F.fig(760, 344, 'The three conditions on a pull-up resistor. LOW state: one output is on and must sink the current through the resistor plus the current that comes out of the N inputs, within its rated I OL, so the resistor must not be too small. HIGH state: all outputs are off; their leakage and the input currents flow through the resistor, and the voltage it drops must leave the line above the HIGH threshold with a margin, so the resistor must not be too large. Speed: the resistor charges the line capacitance; the voltage rises as an RC curve and takes 2.2 RC to go from 10 percent to 90 percent.');
    const C = b.C;
    const circuit = (X0, low) => {
      const xr = X0 + 128, yl = 150, xq = X0 + 62, xg = X0 + 176;
      if (low) {
        b.flow([[xr, 70], [xr, yl], [xq, yl], [xq, 214]], { heads: [0], at: 0.82 });
        b.flow([[xg, yl], [xr + 6, yl]], { w: 5, heads: [0], head: 8 });
      } else {
        b.flow([[xr, 70], [xr, yl], [xg, yl]], { w: 5, heads: [0, 1], at: { 0: 0.82, 1: 0.6 }, head: 8 });
        b.flow([[xr - 6, yl], [xq, yl], [xq, 166]], { w: 5, heads: [0], head: 8 });
      }
      b.vcc(xr, 70, '+V_{CC}', { sz: 12.5 });
      b.res(xr, 70, xr, yl, { len: 38 });
      b.t(xr + 14, 104, 'R_{P}', { a: 'l', b: 2 });
      b.wire([[xq, yl], [xg, yl]]);
      b.dot(xr, yl);
      const q = b.npn(xq - 8.1, yl + 36, { s: 18, lead: 10, on: low, off: !low });
      b.wire([[xq, yl], q.c]);
      b.gnd(xq, q.e[0][1]);
      b.gate('not', xg, yl, { h: 30 });
      b.t(xq + 22, yl + 41, low ? 'on' : 'off', { a: 'l', b: 2, sz: 12.5, c: low ? C.analog : C.muted });
      b.note(xg + 16, yl + 34, 'N inputs');
      b.t(xr - 12, 124, low ? 'I_{R}' : '', { a: 'r', b: 2, c: C.analog });
      b.t((xr + xg) / 2 + 2, yl - 10, low ? 'N·I_{IL}' : 'N·I_{IH}', { b: 2, c: C.analog, sz: 12.5 });
      if (!low) b.t(xq + 28, yl - 10, 'n·I_{OH}', { b: 2, c: C.analog, sz: 12.5 });
    };
    b.panel(6, 8, 244, 328, '1. LOW: not too small');
    circuit(6, true);
    b.note(128, 276, 'one output sinks I_{R} + N·I_{IL}');
    b.note(128, 294, 'and must stay within I_{OL},');
    b.note(128, 312, 'where V_{OL} is guaranteed');
    b.panel(258, 8, 244, 328, '2. HIGH: not too large');
    circuit(258, false);
    b.note(380, 276, 'leakage and input currents');
    b.note(380, 294, 'drop a voltage across R_{P}: the line');
    b.note(380, 312, 'must stay above V_{IH} plus a margin');
    b.panel(510, 8, 244, 328, '3. Speed: not too large');
    const P = b.axes({ x: 548, y: 66, w: 180, h: 150 }, { x0: 0, x1: 4, y0: 0, y1: 1.05, xt: [1, 2, 3, 4], yt: [], xl: 't / R_{P}C', grid: false });
    const v = (t) => 1 - Math.exp(-t);
    const t10 = -Math.log(0.9), t90 = -Math.log(0.1);
    [[0.1, '10 %'], [0.9, '90 %'], [1, 'V_{CC}']].forEach(([lv, lab]) => {
      b.line(P.X(0), P.Y(lv), P.X(4), P.Y(lv), { c: C.muted, w: 1.2, dash: '4 4' });
      b.t(P.X(0) - 6, P.Y(lv) + (lv === 1 ? 1 : lv === 0.9 ? 9 : 4.5), lab, { a: 'r', sz: 12, c: C.muted });
    });
    b.curve(v, P, 0, 4, { c: C.accent, w: 2.6 });
    b.line(P.X(t10), P.Y(0.1), P.X(t10), P.Y(0) + 4, { c: C.analog, w: 1.4, dash: '3 3' });
    b.line(P.X(t90), P.Y(0.9), P.X(t90), P.Y(0) + 4, { c: C.analog, w: 1.4, dash: '3 3' });
    b.arrow(P.X(t10), P.Y(0.45), P.X(t90), P.Y(0.45), { c: C.analog, w: 2, both: true, head: 7 });
    b.t(P.X(t90) + 8, P.Y(0.45) + 4.5, 't_{r} = 2.2 R_{P}C', { a: 'l', b: 2, c: C.analog, sz: 12.5 });
    b.note(632, 276, 'only R_{P} charges the line');
    b.note(632, 294, 'capacitance C, so the rising');
    b.note(632, 312, 'edge is a slow RC curve');
    return b.svg();
  }

  /* The pull-up example: three 74LS01 outputs, four 74LS inputs, 100 pF. Given, and solved with 2.2 kΩ. */
  function pullExFig(solved) {
    const b = F.fig(720, solved ? 372 : 300, solved
      ? 'The circuit of the example with a 2.2 kilohm pull-up. With one output on, 2.0 milliamps through the resistor plus 4 times 0.4 milliamps from the inputs make 3.6 milliamps, within the 8 milliamp rating. With all outputs off, 380 microamps through 2.2 kilohms drop 0.84 volts, so the line sits at 4.16 volts. The rise time is 2.2 times 2.2 kilohms times 100 picofarads, 0.48 microseconds. The allowed range is 703 ohms to 4.55 kilohms.'
      : 'Three 74LS01 open-collector NAND outputs joined on one line with a pull-up resistor of unknown value to 5 volts. The line has 100 picofarads to ground and drives four 74LS inputs. Each output gives 0.5 volts at 8 milliamps and leaks 100 microamps when off; each input supplies 0.4 milliamps when LOW and takes 20 microamps when HIGH.');
    const C = b.C;
    const yl = 150;
    [80, 150, 220].forEach((y, i) => {
      const g = b.gate('nand', 76, y, { h: 34 });
      ocMark(b, 92, y - 1);
      g.ins.forEach((p) => b.wire([[58, p[1]], p]));
      b.wire([g.out, [196, y]]);
      if (i === 1) b.dot(196, y);
    });
    b.wire([[196, 80], [196, 220]]);
    b.note(96, 258, 'three 74LS01 outputs:');
    b.note(96, 275, '0.5 V at 8 mA when on,');
    b.note(96, 292, '100 µA leakage when off');
    b.wire([[196, yl], [470, yl]]);
    b.vcc(270, 50, '+5 V');
    b.res(270, 50, 270, yl, { len: 42 });
    b.dot(270, yl);
    b.t(284, 96, solved ? 'R_{P} = 2.2 kΩ' : 'R_{P} = ?', { a: 'l', b: 2, c: C.accent });
    b.cap(370, yl, 370, 222);
    b.gnd(370, 222);
    b.dot(370, yl);
    b.t(386, 192, '100 pF', { a: 'l', b: 2 });
    b.note(386, 209, 'in all', { a: 'l' });
    b.wire([[470, 78], [470, 222]]);
    b.dot(470, yl);
    [78, 126, 174, 222].forEach((y) => {
      const g = b.gate('not', 520, y, { h: 28 });
      b.wire([[470, y], g.ins[0]]);
    });
    [126, 174].forEach((y) => b.dot(470, y));
    b.t(566, 132, 'four 74LS inputs:', { a: 'l', b: 2 });
    b.note(566, 150, '0.4 mA each when LOW,', { a: 'l' });
    b.note(566, 167, '20 µA each when HIGH,', { a: 'l' });
    b.note(566, 184, 'HIGH from 2.0 V up', { a: 'l' });
    if (!solved) {
      b.t(458, 136, 'must rise within 1 µs', { a: 'r', c: C.analog });
    } else {
      b.t(458, 136, 'rises in 0.48 µs', { a: 'r', c: C.analog, b: 2 });
      b.line(40, 308, 680, 308, { c: C.line, w: 1.2 });
      b.t(360, 330, 'one output on: 2.0 mA + 4 × 0.4 mA = 3.6 mA to sink (limit 8 mA)', { sz: 12.5 });
      b.t(360, 349, 'all off: 5 V − 2.2 kΩ × 380 µA = 4.16 V on the line (needs 2.4 V)', { sz: 12.5 });
      b.t(360, 368, 'allowed range: 703 Ω to 4.55 kΩ', { sz: 12.5, c: C.accent, b: 2 });
    }
    return b.svg();
  }

  /* A tri-state bus: three drivers, one enabled. */
  function busFig() {
    const b = F.fig(720, 292, 'A bus line shared by three devices A, B and C. Each drives the line through a tri-state buffer with an active-low output enable. Only device B is enabled, with its enable input at 0, and it puts its data, a 1, on the bus; the buffers of A and C are disabled, their enables at 1, and their outputs are in the high-impedance state Z. A receiver on the bus reads the data of device B.');
    const C = b.C;
    const rows = [[72, 'A', false], [146, 'B', true], [220, 'C', false]];
    b.line(360, 72, 360, 220, { c: C.ink, w: 3.6 });
    b.line(360, 146, 500, 146, { c: C.ink, w: 3.6 });
    b.t(430, 135, 'bus', { b: 2 });
    rows.forEach(([y, n, on]) => {
      b.chip(46, y - 20, 96, 40, 'device ' + n);
      b.wire([[142, y], [196, y]], { c: on ? C.accent : C.wire });
      const t = b.tri(196, y, { low: true, off: !on, c: on ? C.accent : null });
      b.wire([t.out, [360, y]], on ? { c: C.accent, w: 2.6 } : { c: C.muted, dash: '5 4' });
      b.wire([t.en, [t.en[0], y - 34]], { c: on ? C.accent : C.muted });
      b.t(t.en[0] + 8, y - 26, '~{OE} = ' + (on ? '0' : '1'), { a: 'l', b: 2, sz: 12.5, c: on ? C.accent : C.muted });
      b.t(296, y - 8, on ? 'drives 1' : 'Z', { b: 2, c: on ? C.accent : C.muted });
    });
    b.chip(500, 126, 96, 40, 'receiver');
    b.note(548, 190, 'reads the 1 from B');
    b.note(608, 60, 'exactly one driver is', { sz: 12.5 });
    b.note(608, 77, 'enabled at any time', { sz: 12.5 });
    return b.svg();
  }

  /* One bit of a '245 bus transceiver. */
  function xcvrFig() {
    const b = F.fig(740, 262, 'One bit of an octal bus transceiver. Two tri-state buffers face opposite ways between pin A and pin B. The upper one, from A to B, is on when output enable is 0 and DIR is 1; the lower one, from B to A, when output enable is 0 and DIR is 0. With output enable at 1 both are off and the pins are isolated from each other.');
    const C = b.C;
    b.term(64, 132);
    b.t(50, 137, 'A_{n}', { a: 'r', b: 2, sz: 14 });
    b.term(430, 132);
    b.t(444, 137, 'B_{n}', { a: 'l', b: 2, sz: 14 });
    const up = b.tri(216, 88, { h: 40 });
    const dn = b.tri(254, 176, { h: 40, left: true, below: true });
    b.wire([[69, 132], [136, 132], [136, 88], up.in]);
    b.wire([up.out, [358, 88], [358, 132], [425, 132]]);
    b.wire([[136, 132], [136, 176], dn.out]);
    b.wire([dn.in, [358, 176], [358, 132]]);
    b.dot(136, 132);
    b.dot(358, 132);
    b.wire([up.en, [up.en[0], 54]]);
    b.t(up.en[0] + 8, 52, 'on when ~{OE} = 0 and DIR = 1', { a: 'l', b: 2, sz: 12.5, c: C.accent });
    b.wire([dn.en, [dn.en[0], 212]]);
    b.t(dn.en[0] + 8, 222, 'on when ~{OE} = 0 and DIR = 0', { a: 'l', b: 2, sz: 12.5, c: C.accent });
    // the function table
    const x0 = 520;
    b.t(x0 + 16, 78, '~{OE}', { b: 2 });
    b.t(x0 + 62, 78, 'DIR', { b: 2 });
    b.t(x0 + 96, 78, 'what the chip does', { a: 'l', b: 2 });
    b.line(x0 - 6, 88, x0 + 214, 88, { c: C.line, w: 1.4 });
    [['0', '1', 'A drives B'], ['0', '0', 'B drives A'], ['1', '×', 'both off: isolated']].forEach((r, i) => {
      const y = 112 + i * 26;
      b.t(x0 + 16, y, r[0], { mono: 1, sz: 14 });
      b.t(x0 + 62, y, r[1], { mono: 1, sz: 14 });
      b.t(x0 + 96, y, r[2], { a: 'l', c: i === 2 ? C.muted : C.ink });
    });
    return b.svg();
  }

  /* A slow, noisy edge into an ordinary input and into a Schmitt-trigger input (thresholds of a 74LS14). */
  function schmittFig() {
    const b = F.fig(720, 392, 'A slow rising edge with noise on it, plotted in volts against time, with three threshold lines: the single threshold of an ordinary input and the two thresholds of a Schmitt trigger, 1.6 volts going up and 0.8 volts going down. Below it, the output of the ordinary gate switches back and forth several times as the noise crosses its threshold; the output of the Schmitt trigger changes once, when the input first passes 1.6 volts, and stays there because the input never falls back to 0.8 volts.');
    const C = b.C;
    const x0 = 110, w = 440;
    const X = (t) => x0 + (t / 100) * w;
    const Y = (v) => 196 - v * 40;
    const noise = (t) => 0.22 * Math.sin(t * 0.9) + 0.13 * Math.sin(t * 2.3 + 1);
    const vin = (t) => (t < 8 ? 0.4 : t > 92 ? 3.4 : 0.4 + ((t - 8) / 84) * 3.0) + noise(t);
    const thr = 1.3, vtp = 1.6, vtm = 0.8;
    b.line(x0, Y(0), x0, Y(4) - 8, { c: C.ink, w: 1.8 });
    b.line(x0, Y(0), x0 + w, Y(0), { c: C.ink, w: 1.8 });
    [0, 1, 2, 3, 4].forEach((v) => {
      b.line(x0 - 5, Y(v), x0, Y(v), { c: C.ink, w: 1.4 });
      b.t(x0 - 9, Y(v) + 4.5, v + ' V', { a: 'r', sz: 12, c: C.muted });
    });
    b.t(x0 - 50, Y(2) - 18, 'input', { b: 2, a: 'r' });
    b.line(x0, Y(thr), x0 + w, Y(thr), { c: C.bad, w: 1.4, dash: '6 4' });
    b.line(x0, Y(vtp), x0 + w, Y(vtp), { c: C.good, w: 1.4, dash: '3 3' });
    b.line(x0, Y(vtm), x0 + w, Y(vtm), { c: C.good, w: 1.4, dash: '3 3' });
    b.t(x0 + w + 8, Y(vtp) - 3, 'V_{T+} = 1.6 V', { a: 'l', b: 2, c: C.good, sz: 12.5 });
    b.t(x0 + w + 8, Y(thr) + 11, 'one threshold', { a: 'l', b: 2, c: C.bad, sz: 12.5 });
    b.t(x0 + w + 8, Y(vtm) + 9, 'V_{T−} = 0.8 V', { a: 'l', b: 2, c: C.good, sz: 12.5 });
    const pts = [];
    for (let t = 0; t <= 100; t += 0.25) pts.push([X(t), Y(vin(t))]);
    b.wire(pts, { c: C.analog, w: 2.2 });
    // the two outputs, from the same samples
    const o1 = [], o2 = [];
    let s2 = 0;
    for (let t = 0; t <= 100; t += 0.125) {
      const v = vin(t);
      if (!s2 && v > vtp) s2 = 1;
      else if (s2 && v < vtm) s2 = 0;
      o1.push(v > thr ? 1 : 0);
      o2.push(s2);
    }
    const row = (vals, yLow, col) => {
      const p = [[X(0), yLow - vals[0] * 30]];
      for (let i = 1; i < vals.length; i++) {
        const x = X(i * 0.125);
        if (vals[i] !== vals[i - 1]) p.push([x, yLow - vals[i - 1] * 30], [x, yLow - vals[i] * 30]);
      }
      p.push([X(100), yLow - vals[vals.length - 1] * 30]);
      b.wire(p, { c: col, w: 2.4 });
    };
    row(o1, 286, C.bad);
    row(o2, 350, C.good);
    b.t(x0 - 14, 268, 'ordinary', { a: 'r', b: 2 });
    b.t(x0 - 14, 285, 'input', { a: 'r', b: 2 });
    b.t(x0 - 14, 332, 'Schmitt', { a: 'r', b: 2 });
    b.t(x0 - 14, 349, 'trigger', { a: 'r', b: 2 });
    const edges = (vals) => vals.reduce((n, v, i) => n + (i && v !== vals[i - 1] ? 1 : 0), 0);
    b.t(x0 + w + 8, 275, edges(o1) + ' edges', { a: 'l', b: 2, c: C.bad, sz: 12.5 });
    b.t(x0 + w + 8, 339, edges(o2) === 1 ? 'one clean edge' : edges(o2) + ' edges', { a: 'l', b: 2, c: C.good, sz: 12.5 });
    b.note(x0 + w / 2, 382, 'time');
    return b.svg();
  }

  /* What to do with unused inputs. */
  function unusedFig() {
    const b = F.fig(740, 330, 'Four ways of dealing with an input. An unused input of a TTL NAND gate tied to the 5 volt supply through a 1 kilohm resistor. An unused NAND input joined to a used input of the same gate. An unused input of a NOR gate tied to ground. A CMOS input fed from a switch to ground, with a 10 kilohm pull-up resistor to the supply so that the input is HIGH while the switch is open.');
    const C = b.C;
    const io = (g, lab) => {
      b.wire([g.out, [g.out[0] + 30, g.out[1]]]);
      if (lab) b.t(g.out[0] + 38, g.out[1] + 5, lab, { a: 'l', b: 2, sz: 14 });
    };
    // 1: NAND, unused input to +5 V through 1 kΩ
    b.panel(8, 8, 358, 152, 'AND / NAND: tie it HIGH');
    let g = b.gate('nand', 220, 100, { h: 44 });
    io(g);
    b.wire([[150, g.ins[0][1]], g.ins[0]]);
    b.t(142, g.ins[0][1] + 5, 'A', { a: 'r', b: 2, sz: 14 });
    b.wire([[90, g.ins[1][1]], g.ins[1]]);
    b.res(90, g.ins[1][1], 90, 58, { len: 34 });
    b.vcc(90, 58, '+5 V', { sz: 12.5, dx: 18, a: 'l' });
    b.t(76, 90, '1 kΩ', { a: 'r', b: 2, sz: 12.5 });
    b.note(187, 148, 'one resistor can serve several inputs');
    // 2: NAND, unused input joined to a used one
    b.panel(374, 8, 358, 152, 'or join it to a used input');
    g = b.gate('nand', 560, 96, { h: 44 });
    io(g);
    b.wire([[470, 96], [520, 96], [520, g.ins[0][1]], g.ins[0]]);
    b.wire([[520, 96], [520, g.ins[1][1]], g.ins[1]]);
    b.dot(520, 96);
    b.t(462, 101, 'A', { a: 'r', b: 2, sz: 14 });
    b.note(553, 148, 'the driver of A now feeds two inputs');
    // 3: NOR, unused input to ground
    b.panel(8, 170, 358, 152, 'OR / NOR: tie it LOW');
    g = b.gate('nor', 220, 252, { h: 44 });
    io(g);
    b.wire([[150, g.ins[0][1]], g.ins[0]]);
    b.t(142, g.ins[0][1] + 5, 'A', { a: 'r', b: 2, sz: 14 });
    b.wire([[170, g.ins[1][1]], g.ins[1]]);
    b.wire([[170, g.ins[1][1]], [170, 282]]);
    b.gnd(170, 282);
    // 4: CMOS input from a switch with a pull-up
    b.panel(374, 170, 358, 152, 'CMOS input from a switch: pull-up');
    g = b.gate('not', 620, 262, { h: 36 });
    io(g);
    b.wire([[430, 262], g.ins[0]]);
    b.vcc(520, 214, 'V_{DD}', { sz: 12.5, dx: 20, a: 'l' });
    b.res(520, 214, 520, 262, { len: 30 });
    b.t(506, 243, '10 kΩ', { a: 'r', b: 2, sz: 12.5 });
    b.sw(430, 262, 430, 300, { open: true });
    b.gnd(430, 300);
    b.dot(520, 262);
    b.note(630, 306, 'never left floating');
    return b.svg();
  }

  /* Supply decoupling: a capacitor at every chip, a bulk capacitor where the supply enters. */
  function decoupFig() {
    const b = F.fig(740, 290, 'A supply rail and a ground rail run along a board past three chips. A large capacitor of 10 to 100 microfarads sits where the supply enters the board. Each chip has its own 0.1 microfarad capacitor between the rails right beside it. The current spike of a switching chip circulates in the small loop made by the chip and its own capacitor, not along the supply wiring.');
    const C = b.C;
    const yv = 62, yg = 232;
    b.flow([[250, yv], [296, yv], [296, yg], [250, yg], [250, yv]], { heads: [1, 3], at: { 1: 0.2, 3: 0.2 } });
    b.line(60, yv, 700, yv, { c: C.pos, w: 2.6 });
    b.line(60, yg, 700, yg, { c: C.wire, w: 2.6 });
    b.term(55, yv, { c: C.pos });
    b.term(55, yg);
    b.t(44, yv + 5, '+5 V', { a: 'r', b: 2, c: C.pos });
    b.t(44, yg + 5, '0 V', { a: 'r', b: 2 });
    b.cap(120, yv, 120, yg);
    b.t(138, 132, '10–100 µF', { a: 'l', b: 2 });
    b.note(138, 164, 'where the', { a: 'l' });
    b.note(138, 180, 'supply enters', { a: 'l' });
    [296, 456, 616].forEach((x, i) => {
      b.cap(x - 46, yv, x - 46, yg);
      b.wire([[x, yv], [x, 116]]);
      b.wire([[x, 178], [x, yg]]);
      b.chip(x - 30, 116, 60, 62, 'IC' + (i + 1));
      b.dot(x - 46, yv);
      b.dot(x - 46, yg);
      b.dot(x, yv);
      b.dot(x, yg);
      b.t(x - 46, yv - 12, '0.1 µF', { sz: 12.5, b: 2 });
    });
    b.dot(120, yv);
    b.dot(120, yg);
    b.t(273, 262, 'the spike stays in this small loop', { c: C.analog, b: 2, sz: 12.5 });
    b.note(548, 262, 'one capacitor at every chip, close to its pins');
    return b.svg();
  }

  /* TTL into 5 V CMOS: the levels that fail and the fix. */
  function ifaceTtlFig() {
    const ls = FAM.ls, hc = FAM.hc, hct = FAM.hct;
    const b = F.fig(760, 330, 'Two level ladders. A 74LS output into a 74HC input: the LS output guarantees only 2.7 volts for a HIGH, but the HC input needs 3.15 volts, so the HIGH noise margin is negative, minus 0.45 volts; the LOW margin is 0.85 volts. The same 74LS output into a 74HCT input, whose thresholds are 2.0 and 0.8 volts: the margins are 0.7 volts HIGH and 0.3 volts LOW.');
    b.ladder({ x: 86, y: 84, h: 226, vmax: 5, title: '74LS into 74HC: the HIGH fails', drv: { name: '74LS', VOH: ls.VOH, VOL: ls.VOL, top: 5 }, rcv: { name: '74HC', VIH: hc.VIH, VIL: hc.VIL, top: 4.5 } });
    b.ladder({ x: 460, y: 84, h: 226, vmax: 5, title: '74LS into 74HCT: both margins positive', drv: { name: '74LS', VOH: ls.VOH, VOL: ls.VOL, top: 5 }, rcv: { name: '74HCT', VIH: hct.VIH, VIL: hct.VIL, top: 4.5 } });
    return b.svg();
  }

  /* 3.3 V logic and 5 V logic: one direction fails on the level, the other on the voltage itself. */
  function ifaceMixFig() {
    const hc = FAM.hc, lvc = FAM.lvc;
    const b = F.fig(760, 346, 'Two level ladders. A 3.3 volt output, guaranteed 2.4 volts HIGH and 0.4 volts LOW, into a 5 volt 74HC input that needs 3.15 volts: the HIGH noise margin is negative, minus 0.75 volts. A 5 volt 74HC output into a 3.3 volt input with thresholds 2.0 and 0.8 volts: both margins are positive, but the HIGH level of the output, up to 5 volts, lies above the 3.3 volt supply of the receiving chip.');
    const C = b.C;
    b.ladder({ x: 86, y: 84, h: 226, vmax: 5, title: '3.3 V output into 5 V 74HC: the HIGH fails', drv: { name: '3.3 V', VOH: 2.4, VOL: 0.4, top: 3.3 }, rcv: { name: '74HC', VIH: hc.VIH, VIL: hc.VIL, top: 4.5 } });
    const L = b.ladder({ x: 460, y: 84, h: 226, vmax: 5, title: '5 V output into a 3.3 V input: too high', drv: { name: '74HC', VOH: hc.VOH, VOL: hc.VOL, top: 4.5 }, rcv: { name: '3.3 V', VIH: lvc.VIH, VIL: lvc.VIL, top: 3.3 } });
    b.rect(L.x1 - 54, L.Y(4.5), 54, L.Y(3.3) - L.Y(4.5), { c: C.bad, w: 1.6, dash: '5 4', fill: C.bad, fop: 0.1, r: 3 });
    b.t(L.x1 + 7, L.Y(3.3) + 4.5, '3.3 V supply', { a: 'l', sz: 12, c: C.muted });
    b.t(L.x1 + 7, L.Y(3.9) - 3, 'above the', { a: 'l', sz: 12, b: 2, c: C.bad });
    b.t(L.x1 + 7, L.Y(3.9) + 12, 'supply', { a: 'l', sz: 12, b: 2, c: C.bad });
    b.note(574, 336, 'needs a 5 V-tolerant input or a level shifter');
    b.note(200, 336, 'needs TTL-level inputs (HCT) or a pull-up to 5 V');
    return b.svg();
  }

  /* The N-channel MOSFET of the two-way shifter lying on its side: gate up, source left, drain right. */
  function sideMos(b, x, y, o) {
    b.raw('<g transform="rotate(90 ' + x + ' ' + (y - 24) + ')">');
    b.nmos(x, y - 24, { lead: o && o.lead != null ? o.lead : 12, c: o && o.c });
    b.raw('</g>');
    const ld = o && o.lead != null ? o.lead : 12;
    return { g: [x, y - 33 - ld], s: [x - 40, y], d: [x + 40, y] };
  }

  /* Three ways from a 5 V output to a 3.3 V input, and the MOSFET shifter for open-drain buses. */
  function shiftFig() {
    const b = F.fig(760, 322, 'Three level shifters. A resistor divider of 1.8 and 3.3 kilohms brings a 5 volt signal down to about 3.2 volts. A 10 kilohm series resistor limits the current into the clamp diode from the input to the 3.3 volt supply to about 0.1 milliamps. The two-way MOSFET shifter for open-drain lines: an N-channel MOSFET with its gate on 3.3 volts, its source on the 3.3 volt side and its drain on the 5 volt side, with a pull-up resistor to each supply.');
    const C = b.C;
    // divider
    b.panel(6, 8, 244, 306, 'Divider (one way)');
    b.term(36, 92);
    b.t(36, 76, '5 V out', { b: 2, sz: 12.5, a: 'l' });
    b.wire([[41, 92], [116, 92]]);
    b.res(116, 92, 116, 172, { len: 40 });
    b.res(116, 172, 116, 252, { len: 40 });
    b.gnd(116, 252);
    b.wire([[116, 172], [196, 172]]);
    b.dot(116, 172);
    b.term(201, 172);
    b.t(130, 137, '1.8 kΩ', { a: 'l', b: 2, sz: 12.5 });
    b.t(130, 217, '3.3 kΩ', { a: 'l', b: 2, sz: 12.5 });
    b.t(166, 162, '3.2 V', { b: 2, c: C.analog });
    b.note(196, 194, '3.3 V in', { sz: 12 });
    b.note(128, 300, 'cheap, but it slows the edges');
    // series resistor and clamp
    b.panel(258, 8, 244, 306, 'Series resistor (one way)');
    b.term(284, 190);
    b.t(284, 214, '5 V out', { b: 2, sz: 12.5, a: 'l' });
    b.res(289, 190, 376, 190, { len: 40 });
    b.t(332, 172, '10 kΩ', { b: 2, sz: 12.5 });
    b.wire([[376, 190], [420, 190]]);
    b.dot(394, 190);
    b.chip(420, 150, 68, 80, '3.3 V', { sub: 'chip', sz: 12.5 });
    b.diode(394, 190, 394, 106, { s: 9 });
    b.vcc(394, 106, '3.3 V', { sz: 12.5 });
    b.note(378, 140, 'clamp', { a: 'r', sz: 12 });
    b.note(378, 155, 'diode', { a: 'r', sz: 12 });
    b.t(332, 252, 'about 0.1 mA', { c: C.analog, sz: 12.5 });
    b.note(380, 282, 'the diode is often inside the chip:');
    b.note(380, 300, 'keep its current small');
    // MOSFET shifter
    b.panel(510, 8, 244, 306, 'MOSFET shifter (both ways)');
    const m = sideMos(b, 632, 206);
    b.wire([[536, 206], m.s]);
    b.wire([m.d, [728, 206]]);
    b.term(536, 206);
    b.term(728, 206);
    b.res(568, 206, 568, 110, { len: 40 });
    b.res(696, 206, 696, 110, { len: 40 });
    b.dot(568, 206);
    b.dot(696, 206);
    b.wire([m.g, [632, 110], [568, 110]]);
    b.line(554, 110, 646, 110, { c: C.pos, w: 2.6 });
    b.t(600, 100, '3.3 V', { b: 2, c: C.pos, sz: 12.5 });
    b.vcc(696, 110, '5 V', { sz: 12.5 });
    b.t(598, 226, 'S', { b: 2, sz: 12.5 });
    b.t(666, 226, 'D', { b: 2, sz: 12.5 });
    b.note(556, 248, '3.3 V side', { sz: 12 });
    b.note(710, 248, '5 V side', { sz: 12 });
    b.note(632, 282, 'for open-drain lines such as I²C:');
    b.note(632, 300, 'a LOW on either side passes through');
    return b.svg();
  }

  /* The MOSFET shifter in its three states. */
  function shiftStatesFig() {
    const b = F.fig(760, 322, 'The MOSFET level shifter in three states. Nobody pulls: the 3.3 volt side rests at 3.3 volts, gate-to-source voltage is zero, the MOSFET is off and the 5 volt side rests at 5 volts. The 3.3 volt side pulls LOW: the source goes to 0 volts, gate-to-source voltage is 3.3 volts, the MOSFET turns on and pulls the 5 volt side LOW as well. The 5 volt side pulls LOW: the body diode of the MOSFET conducts and drags the source down, the channel then turns on, and the 3.3 volt side follows to LOW.');
    const C = b.C;
    const panel = (X0, title, st) => {
      b.panel(X0, 8, 244, 306, title);
      const xm = X0 + 122, y = 190, xl = X0 + 58, xr = X0 + 186;
      if (st === 'left') b.flow([[xr, 98], [xr, y], [xl - 22, y], [xl - 22, 236]], { heads: [1], at: 0.3, w: 7 });
      if (st === 'right') b.flow([[xl, 98], [xl, y], [xr + 22, y], [xr + 22, 236]], { heads: [1], at: 0.3, w: 7 });
      const m = sideMos(b, xm, y, { c: st === 'idle' ? C.muted : C.ink });
      b.wire([[xl - 22, y], m.s]);
      b.wire([m.d, [xr + 22, y]]);
      b.res(xl, y, xl, 98, { len: 36 });
      b.res(xr, y, xr, 98, { len: 36 });
      b.dot(xl, y);
      b.dot(xr, y);
      b.wire([m.g, [xm, 98], [xl, 98]]);
      b.line(xl - 14, 98, xm + 14, 98, { c: C.pos, w: 2.6 });
      b.t((xl + xm) / 2, 88, '3.3 V', { b: 2, c: C.pos, sz: 12.5 });
      b.vcc(xr, 98, '5 V', { sz: 12.5 });
      // the open-drain outputs on each side, as switches to ground
      b.sw(xl - 22, y, xl - 22, 240, { open: st !== 'left' });
      b.gnd(xl - 22, 240);
      b.sw(xr + 22, y, xr + 22, 240, { open: st !== 'right' });
      b.gnd(xr + 22, 240);
      const lv = st === 'idle' ? ['3.3 V', '5 V'] : ['0 V', '0 V'];
      b.t(xl + 4, y - 9, lv[0], { a: 'l', b: 2, c: C.accent, sz: 12.5, halo: 1 });
      b.t(xr - 4, y - 9, lv[1], { a: 'r', b: 2, c: C.accent, sz: 12.5, halo: 1 });
      const notes = st === 'idle' ? ['V_{GS} = 0: the MOSFET is off;', 'each side rests at its own supply']
        : st === 'left' ? ['V_{GS} = 3.3 V: the channel turns on', 'and pulls the 5 V side down too']
          : ['the body diode pulls the source', 'down, then the channel turns on'];
      b.note(X0 + 122, 282, notes[0]);
      b.note(X0 + 122, 300, notes[1]);
    };
    panel(6, 'Nobody pulls: both HIGH', 'idle');
    panel(258, '3.3 V side pulls LOW', 'left');
    panel(510, '5 V side pulls LOW', 'right');
    return b.svg();
  }

  /* The LED example: 5 V, resistor, red LED, 74HC04 output sinking. Given, and solved with 620 Ω. */
  function ledExFig(solved) {
    const b = F.fig(600, 280, solved
      ? 'The LED circuit of the example with a 620 ohm resistor. The 5 volts divide into 3.0 volts across the resistor, 1.8 volts across the LED and 0.2 volts at the output that sinks the current; the current is 3.0 volts divided by 620 ohms, 4.8 milliamps.'
      : 'A red LED with a series resistor of unknown value between the 5 volt supply and the output of a 74HC04 inverter, which sinks the LED current when it is LOW. The LED drops 1.8 volts, the output is at about 0.2 volts, and the current is to be 5 milliamps.');
    const C = b.C;
    const x = 250;
    b.flow([[x, 44], [x, 228], [178, 228]], { heads: [1], at: 0.55, w: 7 });
    b.vcc(x, 44, '+5 V');
    b.res(x, 44, x, 124, { len: 42 });
    b.diode(x, 124, x, 196, { kind: 'led', glow: C.bad, side: 1, s: 10 });
    const g = b.gate('not', 130, 228, { h: 36 });
    b.wire([[94, 228], g.ins[0]]);
    b.wire([g.out, [x, 228], [x, 196]]);
    b.t(146, 266, '74HC04', { b: 2 });
    b.note(84, 233, 'HIGH', { a: 'r' });
    b.t(x - 16, 89, solved ? 'R = 620 Ω' : 'R = ?', { a: 'r', b: 2, c: C.accent });
    b.note(x - 48, 165, 'red LED', { a: 'r' });
    // voltages on the right
    const dim = (y1, y2, lab, col) => {
      b.line(x + 26, y1, x + 40, y1, { c: C.muted, w: 1.2 });
      b.line(x + 26, y2, x + 40, y2, { c: C.muted, w: 1.2 });
      b.arrow(x + 34, y1 + 2, x + 34, y2 - 2, { c: col, w: 1.8, both: true, head: 6 });
      b.t(x + 46, (y1 + y2) / 2 + 4.5, lab, { a: 'l', b: 2, c: col });
    };
    dim(48, 122, solved ? '3.0 V across R' : 'what is left', C.analog);
    dim(128, 194, 'V_{F} = 1.8 V', C.analog);
    b.t(x + 46, 233, 'V_{OL} = 0.2 V', { a: 'l', b: 2, c: C.analog });
    b.t(x + 46, 252, solved ? 'I = 3.0 V / 620 Ω = 4.8 mA' : 'I = 5 mA wanted', { a: 'l', b: 2, c: solved ? C.accent : C.ink });
    return b.svg();
  }

  /* An LED that lights when the output sinks, one that lights when it sources, and a relay driver. */
  function loadFig() {
    const b = F.fig(760, 334, 'Three loads on a logic output. Sinking: an LED and resistor from the 5 volt supply to the output; the LED lights when the output is LOW and the current flows into the output. Sourcing: an LED and resistor from the output to ground; it lights when the output is HIGH and the current flows out of the output. Relay: the output drives the base of an NPN transistor through a resistor; the transistor switches a relay coil on a 12 volt supply, and a flyback diode across the coil points toward the supply.');
    const C = b.C;
    // sinking
    b.panel(6, 8, 230, 318, 'Sinking: on when LOW');
    b.flow([[150, 62], [150, 250], [112, 250]], { heads: [1], at: 0.5, w: 7 });
    b.vcc(150, 62, '+5 V', { sz: 12.5 });
    b.res(150, 62, 150, 140, { len: 40 });
    b.diode(150, 140, 150, 212, { kind: 'led', glow: C.bad, side: -1, s: 10 });
    let g = b.gate('not', 50, 250, { h: 34 });
    b.wire([[30, 250], g.ins[0]]);
    b.wire([g.out, [150, 250], [150, 212]]);
    b.t(166, 106, 'R', { a: 'l', b: 2 });
    b.note(121, 294, 'the current flows into');
    b.note(121, 311, 'the output');
    // sourcing
    b.panel(244, 8, 230, 318, 'Sourcing: on when HIGH');
    b.flow([[350, 86], [388, 86], [388, 250]], { heads: [0], at: 0.5, w: 7 });
    g = b.gate('not', 288, 86, { h: 34 });
    b.wire([[268, 86], g.ins[0]]);
    b.wire([g.out, [388, 86]]);
    b.res(388, 86, 388, 166, { len: 40 });
    b.diode(388, 166, 388, 238, { kind: 'led', glow: C.bad, side: -1, s: 10 });
    b.gnd(388, 238);
    b.t(404, 132, 'R', { a: 'l', b: 2 });
    b.note(359, 294, 'the current flows out of');
    b.note(359, 311, 'the output');
    // relay
    b.panel(482, 8, 272, 318, 'Relay: through a transistor');
    const q = b.npn(646, 216, { s: 20 });
    b.line(628, 62, 732, 62, { c: C.pos, w: 2.6 });
    b.t(680, 53, '+12 V', { b: 2, c: C.pos, sz: 12.5 });
    b.coil(q.c[0], 62, q.c[0], 160, { n: 4, r: 7, c: C.copper });
    b.wire([[q.c[0], 160], q.c]);
    b.wire([[q.c[0], 74], [716, 74], [716, 92]]);
    b.diode(716, 148, 716, 92, { s: 9, c: C.bad });
    b.wire([[716, 148], [716, 166], [q.c[0], 166]]);
    b.dot(q.c[0], 74);
    b.dot(q.c[0], 166);
    b.note(q.c[0] - 14, 108, 'coil', { a: 'r' });
    b.t(703, 190, 'flyback', { b: 2, c: C.bad, sz: 12.5 });
    b.t(703, 206, 'diode', { b: 2, c: C.bad, sz: 12.5 });
    b.res(532, 216, q.b[0], 216, { len: 38 });
    b.term(527, 216);
    b.t(573, 198, 'R_{B}', { b: 2 });
    b.note(532, 240, 'output', { sz: 12 });
    b.gnd(q.e[0][0], q.e[0][1] + 6);
    b.wire([q.e[0], [q.e[0][0], q.e[0][1] + 6]]);
    b.note(618, 294, 'the diode gives the coil current');
    b.note(618, 311, 'a path when the transistor turns off');
    return b.svg();
  }

  EL.lesson({
    id: 'gate-outputs-interfacing',
    subcategory: 'logic-families',
    title: 'Open-collector, tri-state and interfacing logic',
    summary: 'The three kinds of logic output and when to use each: open-collector and open-drain outputs with a pull-up (wired-AND, and how to size the resistor), tri-state outputs and buses (and what happens when two drivers fight), Schmitt-trigger inputs, unused inputs and decoupling, connecting TTL, 5 V CMOS and 3.3 V logic, and driving LEDs and relays.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Explain how open-collector and open-drain outputs give a wired-AND, and size a pull-up resistor from the LOW-state current, the HIGH level and the rise time',
      'Describe tri-state outputs, bus transceivers and bus contention, and keep an idle bus at a defined level',
      'Apply the rules for Schmitt-trigger inputs, unused inputs and supply decoupling',
      'Choose a safe interface between TTL, 5 V CMOS and 3.3 V logic, including level shifters',
      'Drive an LED, a relay or another load from a logic output within its current rating',
    ],
    references: [
      { book: 'maini', where: 'Chapter 4, sections 4.5 Gates with Open Collector/Drain Outputs, 4.6 Tristate Logic Gates, 4.8 Schmitt Gates, 4.9 Special Output Gates, 4.10 Fan-Out of Logic Gates and 4.11 Buffers and Transceivers' },
      { book: 'maini', where: 'Chapter 5, sections 5.10 Guidelines to Using TTL Devices, 5.11 Guidelines to Handling and Using CMOS Devices and 5.12 Interfacing with Different Logic Families' },
      { book: 'kleitz', where: 'Chapter 9, section 9-8 Interfacing Logic Families; Chapter 11, sections 11-3 Schmitt Trigger ICs, 11-5 Sizing Pull-Up Resistors and 11-6 Practical Input and Output Considerations; Chapter 13, section 13-10 Three-State Buffers, Latches, and Transceivers' },
      { book: 'sarkar', where: 'Chapter 5, sections 5.8 Open Collector Output, 5.9 Wire and Logic for Open Collector TTL, 5.10 Tristate TTL Inverter and 5.11 QUAD D-Type F/F with Tristated Output (74LS373)' },
      { book: 'scherz', where: 'Chapter 12, sections 12.5 Powering and Testing Logic ICs (12.5.1 Power Supply Decoupling, 12.5.2 Unused Inputs), 12.6.9 Pullup and Pulldown Resistors, 12.9.1 Triggering Simple Logic Responses from Analog Signals and 12.9.2 Using Logic to Drive External Loads; Chapter 13, section 13.5.6 Level Conversion' },
      { book: 'mano', where: 'Chapter 6, section 6-8 Multiplexer and Bus-Based Transfers for Multiple Registers (High-Impedance Outputs, Three-State Bus); Chapter 5, section 5-1 The Design Space (Technology Parameters: fan-out, noise margin)' },
    ],
    tags: ['open collector', 'open drain', 'pull-up resistor', 'wired-AND', 'tri-state', 'high impedance', 'bus', 'bus contention', '74245', 'transceiver', 'Schmitt trigger', 'unused inputs', 'decoupling', 'level shifter', '5 V tolerant', 'LED driver', 'relay driver', 'flyback diode'],
    blocks: [
      {
        type: 'text',
        md:
          'Imagine a meeting where anyone may say “stop”. If every person had a microphone wired to the same loudspeaker and one shouted “go” while another shouted “stop”, the result would be noise. A better arrangement: the loudspeaker plays a steady “go” on its own, and anyone can press a button that silences it. One button is enough to stop the meeting, nobody fights, and any number of people can join.\n\n' +
          'Logic outputs face the same problem when several of them share a wire. The ordinary **push-pull** output (the totem pole of [TTL](#lesson-ttl-logic), or the CMOS pair of [Transistor switches and CMOS gates](#lesson-cmos-logic)) drives hard both ways, so two of them must never be connected. This lesson covers the two other kinds of output — **open-collector / open-drain**, which can only pull down (the button), and **tri-state**, which can also let go completely — and then the practical rules for joining chips: inputs, supplies, mixed families and real loads.',
      },
      { type: 'figure', svg: kindsFig(), caption: 'The three kinds of output as switches. A push-pull output always has one switch closed; an open-collector or open-drain output has only the lower switch and relies on a resistor outside the chip; a tri-state output can open both switches and let go of the wire.' },
      { type: 'text', md: '## Open-collector and open-drain outputs' },
      {
        type: 'text',
        md:
          'An **[[Open-collector output|open-collector]]** TTL output keeps only the lower transistor of the totem pole: the output pin is the bare collector of Q4. The CMOS equivalent, the **[[Open-drain output|open-drain]]** output, keeps only the N-channel MOSFET. Either can pull the pin LOW, but neither can drive it HIGH: a **[[Pull-up resistor|pull-up resistor]]** to a supply does that. On a schematic the gate symbol carries a small diamond with a bar under it.\n\n' +
          'Open outputs are used for three reasons:\n\n' +
          '* **Sharing a line.** Any number of outputs may be joined; none of them can fight, because none drives HIGH. Interrupt request lines, reset lines and the I²C bus work this way.\n' +
          '* **Changing voltage.** The pull-up may go to a different supply from the chip’s own — even to a higher one if the output transistor is rated for it (the 7406 and 7407 buffers take up to 30 V on their outputs).\n' +
          '* **Driving loads.** Relays, lamps and LEDs connected between a supply and the output simply replace the pull-up.',
      },
      { type: 'figure', svg: ocFig(), caption: 'Open-collector and open-drain outputs. The chip only ever pulls down; the resistor outside supplies the HIGH, and it may go to a different supply from the chip’s own.' },
      { type: 'text', md: '## Wired-AND' },
      {
        type: 'text',
        md:
          'Join several open outputs to one pull-up and the line is HIGH only if **every** output is off (HIGH); any one output turning on pulls it LOW. In positive logic that is an AND of the outputs — a **[[Wired-AND|wired-AND]]** — made with nothing but a wire. Seen from the active-LOW side it is an OR: the line goes LOW if output 1 **or** output 2 **or** output 3 asks for it, which is why the same connection is often called a *wired-OR* of active-low signals.',
      },
      { type: 'figure', svg: wiredFig(), caption: 'Three open-collector inverters on one line (the small diamond marks an open output). The wire ANDs the outputs, so the line is $\\overline{A + B + C}$ — a three-input NOR built from inverters and a resistor.' },
      {
        type: 'sim',
        id: 'open-drain-bus',
        params: { tech: 'ttl', R: 2200, n: 4, C: 100, trMax: 1, d1: false, d2: true, d3: false },
        caption: 'Click the transistors to turn outputs on: one is enough to pull the line LOW. Then slide $R_P$ through the E12 values and watch the three checks on the right: the LOW-state current, the HIGH level and the rise time.',
      },
      { type: 'text', md: '## Sizing the pull-up resistor' },
      {
        type: 'text',
        md:
          'The pull-up has to satisfy three conditions at once, and they pull in opposite directions:\n\n' +
          '1. **LOW state — not too small.** In the worst case a single output pulls the line down on its own. It must sink the resistor current *and* the $I_{IL}$ of every TTL input on the line, and still stay at or below $V_{OL(max)}$, which the datasheet only guarantees up to $I_{OL}$.\n' +
          '2. **HIGH state — not too large.** With every output off, each off output still leaks a little current ($I_{OH}$, the off-state leakage) and each input draws $I_{IH}$. All of it flows through $R_P$, and the line must stay comfortably above $V_{IH}$ — a 0.4 V margin is usual.\n' +
          '3. **Speed — not too large.** Only $R_P$ charges the capacitance of the line and the inputs on it, so the rising edge is an RC curve. A falling edge is fast, because the transistor discharges the line.',
      },
      { type: 'figure', svg: pullupFig(), caption: 'The three conditions as pictures. In the LOW state the currents add up in the one output that is on; in the HIGH state they all pass through $R_P$ and pull the line down from $V_{CC}$; on a rising edge $R_P$ alone has to charge the line.' },
      {
        type: 'formula',
        tex: R`R_{min} = \frac{V_{CC} - V_{OL(max)}}{I_{OL} - N \cdot I_{IL}}`,
        caption: 'Smallest pull-up: one output sinks the resistor current plus the inputs’ LOW-state current',
        where: [
          ['V_{CC}', 'the supply the pull-up goes to'],
          ['V_{OL(max)}, I_{OL}', 'the output’s guaranteed LOW level and the current at which it is guaranteed'],
          ['N \\cdot I_{IL}', 'the current pushed out of the $N$ load inputs in the LOW state'],
        ],
      },
      {
        type: 'formula',
        tex: R`R_{max} = \frac{V_{CC} - V_{OH(min)}}{n \cdot I_{OH} + N \cdot I_{IH}} \qquad R_{max} = \frac{t_r}{2.2\,C}`,
        caption: 'Largest pull-up: from the HIGH level (left) and from the allowed rise time (right) — use the smaller',
        where: [
          ['V_{OH(min)}', 'the lowest HIGH level you will accept on the line, for example $V_{IH} + 0.4\\text{ V}$'],
          ['n \\cdot I_{OH}', 'leakage of the $n$ open outputs on the line while they are off'],
          ['N \\cdot I_{IH}', 'the HIGH-state current of the $N$ inputs'],
          ['t_r, C', 'the allowed 10–90 % rise time and the total line capacitance; $2.2\\,RC$ is the 10–90 % time of an RC edge'],
        ],
      },
      {
        type: 'example',
        title: 'Pull-up for three 74LS01 outputs and four 74LS inputs',
        problem: 'Three 74LS01 open-collector outputs ($V_{OL}$ = 0.5 V at $I_{OL}$ = 8 mA, off-state leakage 100 µA each) share a 5 V line with four 74LS inputs ($I_{IL}$ = 0.4 mA, $I_{IH}$ = 20 µA, $V_{IH}$ = 2.0 V). The line has 100 pF in total and must rise within 1 µs. Choose the pull-up.',
        figure: { svg: pullExFig(false), caption: 'The line of the example, with what the datasheets say about each part.' },
        steps: [
          '$R_{min} = (5 - 0.5) / (8\\text{ mA} - 4 \\times 0.4\\text{ mA}) = 4.5\\text{ V} / 6.4\\text{ mA} = 703\\text{ Ω}$.',
          'HIGH level, keeping 0.4 V margin (2.4 V): $R_{max} = (5 - 2.4) / (3 \\times 100\\text{ µA} + 4 \\times 20\\text{ µA}) = 2.6\\text{ V} / 380\\text{ µA} = 6.84\\text{ kΩ}$.',
          'Rise time: $R_{max} = 1\\text{ µs} / (2.2 \\times 100\\text{ pF}) = 4.55\\text{ kΩ}$ — the tighter of the two upper limits.',
          'Any standard value between 703 Ω and 4.55 kΩ works. **2.2 kΩ** sits comfortably inside: the LOW-state current is 2.0 mA + 1.6 mA = 3.6 mA, the rise time 0.48 µs.',
        ],
        answer: 'R between 703 Ω and 4.55 kΩ; 2.2 kΩ is a good choice.',
        solved: { svg: pullExFig(true), caption: 'The same line with 2.2 kΩ: each of the three conditions is met with room to spare.' },
      },
      {
        type: 'keys',
        calc: '(5-0.5)/(8e-3-4*0.4e-3)',
        unit: 'Ω',
        title: '$R_{min}$ on the calculator',
        caption: 'Supply minus $V_{OL}$, divided by what is left of $I_{OL}$ after the inputs’ $I_{IL}$.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'An open-drain line has 250 pF of capacitance and must rise (10–90 %) within 1 µs. What is the largest pull-up resistor you can use?',
          answer: 1.818,
          unit: 'kΩ',
          tolerance: 0.01,
          calc: '1e-6/(2.2*250e-12)',
          explain: '$R_{max} = t_r / (2.2\\,C) = 1\\text{ µs} / (2.2 \\times 250\\text{ pF}) = 1.82\\text{ kΩ}$. Long buses with many inputs need small pull-ups — or an active pull-up — to stay fast.',
        },
      },
      { type: 'text', md: '## Tri-state outputs and buses' },
      {
        type: 'text',
        md:
          'A **[[Tri-state buffer|tri-state]]** output has a third state besides HIGH and LOW: **high impedance**, written **Z**, in which both output transistors are off and the pin is effectively disconnected. An **output enable** input (usually active LOW, $\\overline{OE}$) chooses between driving and letting go. Unlike an open-collector output, an enabled tri-state output drives hard in both directions, so the edges are fast and no pull-up current is wasted.\n\n' +
          'That makes tri-state outputs the standard way to build a **[[Bus|bus]]**: many devices on the same wires, and control logic that enables exactly one of them at a time — as in the memory and processor buses of [Memory basics](#lesson-memory-basics) and [Register transfers](#lesson-register-transfers). The rule has two halves:\n\n' +
          '* **Never more than one driver.** Two enabled outputs with different data short the supply through the upper transistor of one and the lower transistor of the other: **[[Bus contention|bus contention]]**. The bus sits at an undefined level, a large current flows, and the chips heat up. Brief overlaps at every handover (one driver enabled before the other has let go) add supply noise and stress.\n' +
          '* **Not less than one, either — or a defined idle level.** With no driver enabled the bus floats. Pull-up resistors or **[[Bus hold|bus-hold]]** cells (a weak latch built into many bus chips) keep it at a valid level.',
      },
      { type: 'figure', svg: busFig(), caption: 'A bus line with three possible drivers. Only device B is enabled, so it alone sets the level; A and C have let go and do not load the line. The simulator below shows what happens inside two such outputs when this rule is broken.' },
      {
        type: 'sim',
        id: 'tristate-bus-fight',
        params: { da: 1, ea: true, db: 0, eb: false, hold: 'none', dead: 0 },
        caption: 'Enable driver B as well and watch the two output transistors fight. Then disable both and compare the floating bus with a pull-up and a bus hold. The strip at the bottom shows why controllers leave a little dead time between disabling one driver and enabling the next.',
      },
      {
        type: 'text',
        md:
          'For a bus that carries data both ways, a **[[Bus transceiver|bus transceiver]]** such as the 74HC245 puts two tri-state buffers back to back on every bit. A direction input (DIR) chooses A → B or B → A, and $\\overline{OE}$ disconnects the chip from both sides. Octal latches and flip-flops with tri-state outputs (the 74HC373 and 74HC374) hold data and place it on a bus when enabled.',
      },
      { type: 'figure', svg: xcvrFig(), caption: 'One of the eight bits of a ’245 transceiver. DIR picks which buffer is on; with $\\overline{OE}$ HIGH both are off and the chip disconnects from both buses.' },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Two 74HC244 buffers drive the same data bus. The address decoder that enables them has a glitch, so for 20 ns both are enabled while one drives 1 and the other drives 0. What happens on that bus line?',
          choices: [
            'A large current flows from the supply to ground through both outputs and the line sits at an undefined level',
            'The line goes LOW, because a LOW always wins',
            'Nothing: tri-state outputs cannot fight',
            'The line goes into the high-impedance state',
          ],
          answer: 0,
          explain: 'Both outputs are enabled, so the PMOS of one and the NMOS of the other form a path from $V_{CC}$ to ground. The current is limited only by their on-resistances (tens of milliamps), and the line settles somewhere in between — neither a valid 0 nor a valid 1. Short events add supply noise; long or repeated ones can damage the chips.',
        },
      },
      { type: 'text', md: '## Schmitt-trigger inputs' },
      {
        type: 'text',
        md:
          'An ordinary logic input has a single switching threshold. If the signal crosses it slowly — a long RC edge, a sensor, a signal at the end of a long cable — any noise on top makes it cross back and forth, and the output chatters. A **[[Schmitt trigger|Schmitt-trigger]]** input uses two thresholds: it switches up at the upper one, $V_{T+}$, and back down only at the lower one, $V_{T-}$. The difference, the **[[Comparator hysteresis|hysteresis]]**, must be overcome before the output changes again. (The [Comparators](#lesson-comparators) lesson builds the same idea from a comparator and positive feedback.)\n\n' +
          'Schmitt-trigger gates such as the 74LS14 or 74HC14 inverter (typically 1.6 V and 0.8 V for the LS14 at 5 V) clean up slow or noisy edges, square up sine waves, and — with a resistor and capacitor — debounce switches and build simple oscillators; see [Sequential timing](#lesson-sequential-timing) for switch bounce.',
      },
      { type: 'figure', svg: schmittFig(), caption: 'The same slow, noisy edge into an ordinary input (red: it switches every time the noise crosses the one threshold) and into a Schmitt-trigger input with the 74LS14’s thresholds (green: it switches once at 1.6 V and would switch back only at 0.8 V). The outputs are drawn non-inverted for comparison.' },
      { type: 'text', md: '## Unused inputs and supply decoupling' },
      {
        type: 'compare',
        items: [
          { title: 'TTL inputs', md: '* An open input acts HIGH but floats at about 1.5 V and picks up noise: tie it.\n* Unused AND/NAND inputs: to $V_{CC}$ through about 1 kΩ (one resistor can serve several inputs), or to a used input of the same gate — which adds to the driver’s HIGH-state load.\n* Unused OR/NOR inputs: to ground.\n* Unused gates: tie their inputs so the output sits in a fixed state.' },
          { title: 'CMOS inputs', md: '* Never leave one open. A floating CMOS input drifts to mid-supply, where **both** transistors conduct: extra current, heat, oscillation, even latch-up.\n* Tie unused inputs directly to $V_{DD}$ or ground (or through a resistor), and tie the inputs of unused gates too.\n* Inputs that a connector or switch may leave open need a **[[Pull-up resistor|pull-up]]** or **[[Pull-down resistor|pull-down]]** resistor (10–100 kΩ).' },
        ],
      },
      { type: 'figure', svg: unusedFig(), caption: 'Where unused inputs go. Tie an input to the level that leaves the gate working for its other inputs: HIGH for AND and NAND, LOW for OR and NOR. An input that a switch or connector can leave open gets a resistor that holds it at a known level.' },
      {
        type: 'text',
        md:
          'Every logic chip draws its supply current in short, sharp pulses — the totem-pole spike of TTL, the switching current of CMOS charging its loads. The inductance of the supply wiring turns these pulses into voltage spikes on $V_{CC}$ and ground ([[Ground bounce|ground bounce]]) that can flip other gates. The cure is a **[[Decoupling capacitor|decoupling capacitor]]**: a 0.1 µF (100 nF) ceramic capacitor across the supply pins of **every** chip, as close to the pins as possible, plus a larger electrolytic or tantalum capacitor (10–100 µF) where the supply enters the board.',
      },
      { type: 'figure', svg: decoupFig(), caption: 'Decoupling. Each chip draws its current spikes from the small capacitor right beside it, so they circulate in a loop of a few millimeters and stay off the long supply traces.' },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Handling CMOS chips',
        md: 'CMOS inputs are tiny capacitors with thin gate oxide: static from a hand can destroy them. Keep chips in conductive foam until used, work on a grounded mat with a wrist strap, switch the supply off before inserting or removing chips, and never apply a signal to an input of an unpowered chip — current flows through the protection diodes into the supply and can trigger **[[Latch-up|latch-up]]**. The [CMOS lesson](#lesson-cmos-logic) has the details.',
      },
      { type: 'text', md: '## Connecting different families' },
      {
        type: 'text',
        md:
          'Two checks decide whether output A can drive input B (see [TTL, ECL and the logic families](#lesson-ttl-logic)): the **levels** — both noise margins positive — and the **currents** — fan-out at least the number of inputs. Most mismatches have a standard cure:',
      },
      {
        type: 'table',
        caption: 'Common interfaces at the board level.',
        head: ['From → to', 'Problem', 'Usual solution'],
        rows: [
          ['TTL → 5 V CMOS (HC/AC)', 'TTL HIGH (2.4–2.7 V min) is below the CMOS $V_{IH}$ (3.15–3.5 V)', 'Use an HCT/ACT receiver; or a pull-up (about 4.7 kΩ) to 5 V on the TTL output'],
          ['5 V CMOS → TTL', 'Levels fine; current may not be', 'Check $I_{OL}$: a 74HC output (4 mA) drives 2 standard or 10 LS inputs; 4000-series outputs can barely drive one LS input'],
          ['3.3 V → 5 V', '3.3 V HIGH (2.4 V min at load) is below a 5 V CMOS $V_{IH}$', 'Receiver with TTL thresholds (HCT, ACT, 5 V parts with TTL-level inputs); or an open-drain output with a pull-up to 5 V (output must tolerate 5 V)'],
          ['5 V → 3.3 V', 'A 5 V HIGH would overdrive a 3.3 V input', '5 V-tolerant input (LVC); or a resistor divider; or a series resistor so the input’s clamp diode current stays small; or a level-shifter chip'],
          ['Open-drain bus, 3.3 V ↔ 5 V (I²C)', 'Both sides drive, both directions', 'MOSFET bidirectional [[Level shifter|level shifter]] with a pull-up on each side'],
        ],
      },
      { type: 'figure', svg: ifaceTtlFig(), caption: 'The first row of the table as level ladders. A 74LS output guarantees only 2.7 V for a HIGH, which falls in the undefined band of a 74HC input: the margin is negative. A 74HCT input, with its thresholds moved down to 2.0 V and 0.8 V, reads the same output with margin on both sides.' },
      { type: 'figure', svg: ifaceMixFig(), caption: 'The two directions between 3.3 V and 5 V logic fail for different reasons. Going up, the 3.3 V HIGH is too low for a 5 V CMOS input. Going down, the levels are fine, but the 5 V HIGH lies above the supply of the 3.3 V chip and drives current into its input protection.' },
      { type: 'figure', svg: shiftFig(), caption: 'Three level shifters. A divider is cheap but one-way and slows edges; a series resistor relies on the input clamp diode and must keep its current small (here about 0.1 mA); the MOSFET shifter passes open-drain signals both ways — when either side pulls LOW, the other side follows.' },
      {
        type: 'reveal',
        title: 'How the MOSFET shifter works both ways',
        md:
          'The gate sits at 3.3 V. **Nobody pulling:** the source rests at 3.3 V through its pull-up, so $V_{GS} = 0$ and the MOSFET is off; the 5 V side rests at 5 V. **3.3 V side pulls LOW:** $V_{GS}$ rises to 3.3 V, the MOSFET turns on and pulls the 5 V side LOW too. **5 V side pulls LOW:** the MOSFET’s body diode conducts and drags the source down to about 0.7 V; now $V_{GS}$ is large, the channel turns on and pulls the 3.3 V side the rest of the way down. Each side sees only its own supply, so neither is overdriven.',
      },
      { type: 'figure', svg: shiftStatesFig(), caption: 'The MOSFET shifter in its three states, with the open-drain outputs on each side drawn as switches to ground. Whichever side pulls LOW, the current of the other side’s pull-up flows through the MOSFET, so both sides go LOW; when both let go, each returns to its own supply.' },
      { type: 'text', md: '## Driving LEDs, relays and other loads' },
      {
        type: 'text',
        md:
          'A logic output is a small power supply with a current limit. Connect an LED between the supply and the output and it lights when the output goes LOW (**sinking**); connect it from the output to ground and it lights when the output is HIGH (**sourcing**). TTL can sink far more than it sources, so with TTL the sinking connection is the rule; modern CMOS (AC, LVC) drives about equally both ways. Either way the resistor takes what is left of the supply:',
      },
      {
        type: 'formula',
        tex: R`R = \frac{V_{CC} - V_F - V_{OL}}{I_F} \quad\text{(sinking)} \qquad R = \frac{V_{OH} - V_F}{I_F} \quad\text{(sourcing)}`,
        caption: 'Series resistor for an LED on a logic output',
        where: [
          ['V_F, I_F', 'the LED’s forward voltage and the current you want (keep $I_F$ within the output’s rating)'],
          ['V_{OL}, V_{OH}', 'the output’s levels at that current (from the datasheet’s output curves)'],
        ],
      },
      {
        type: 'example',
        title: 'An LED on a 74HC04 output',
        problem: 'A red LED ($V_F$ = 1.8 V) is driven by a 74HC04 output from a 5 V supply in the sinking connection. At 5 mA the output’s LOW level is about 0.2 V. Choose the resistor. Could you run it at 20 mA?',
        figure: { svg: ledExFig(false), caption: 'The LED of the example: the resistor has to take whatever the LED and the output leave of the 5 V.' },
        steps: [
          '$R = (5 - 1.8 - 0.2)\\text{ V} / 5\\text{ mA} = 3.0\\text{ V} / 5\\text{ mA} = 600\\text{ Ω}$: use **620 Ω** (E24) or 680 Ω (E12).',
          'At 20 mA the 74HC04 is beyond its 4 mA logic rating and near its 25 mA absolute maximum per pin; its LOW level would rise toward a volt. Use a 74AC part (24 mA rating) or a transistor.',
        ],
        answer: '620 Ω (or 680 Ω); not at 20 mA from an HC output.',
        solved: { svg: ledExFig(true), caption: 'With the standard value 620 Ω the current comes out a little under the 5 mA asked for.' },
      },
      {
        type: 'text',
        md:
          'Loads beyond the output’s rating — relays, motors, lamps, long LED strings — need a switch between the output and the load: a small NPN transistor or a **logic-level MOSFET** (one whose on-resistance is specified at a gate voltage your logic actually provides, such as 4.5 V or 2.5 V). For a transistor, size the base resistor for a base current of about a tenth of the collector current so that it saturates firmly. A relay coil is an inductor: when the transistor turns off, its current must go somewhere, so a **[[Flyback diode|flyback diode]]** across the coil gives it a path and protects the transistor from the voltage spike. The [Motor drivers](#lesson-motor-drivers) and [Interfacing a microcontroller](#lesson-mcu-interfacing) lessons take this further.',
      },
      { type: 'figure', svg: loadFig(), caption: 'Sinking and sourcing an LED, and a relay driven through an NPN transistor. The flyback diode across the coil points toward the supply, so it is off while the relay is on and conducts only when the transistor turns off.' },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Relays and line voltage',
        md: 'Keep these experiments to low-voltage loads. A relay can switch 120 V AC line voltage, but line-voltage wiring needs proper isolation, enclosures and a qualified person — never build or probe line-voltage circuits on a logic breadboard.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A green LED ($V_F$ = 2.1 V) is driven from a 3.3 V 74LVC output in the sourcing connection. At 8 mA the output’s HIGH level is 3.0 V. What resistor gives 8 mA?',
          answer: 112.5,
          unit: 'Ω',
          tolerance: 0.01,
          calc: '(3.0-2.1)/8e-3',
          explain: '$R = (V_{OH} - V_F) / I_F = (3.0 - 2.1)\\text{ V} / 8\\text{ mA} = 112.5\\text{ Ω}$ — use 120 Ω. With only 0.9 V across the resistor, small changes in $V_F$ or $V_{OH}$ change the current a lot: at 3.3 V, blue and white LEDs ($V_F \\approx$ 3 V) need a transistor or a higher supply.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Push-pull (totem-pole) outputs must never be joined; open-collector/open-drain outputs can only pull down and need a pull-up; tri-state outputs add a high-impedance state.',
          'Open outputs on one pull-up form a wired-AND: the line is HIGH only when every output is off.',
          '$R_{min} = (V_{CC} - V_{OL}) / (I_{OL} - N I_{IL})$; $R_{max}$ is the smaller of $(V_{CC} - V_{OH(min)}) / (n I_{OH} + N I_{IH})$ and $t_r / 2.2C$.',
          'A bus allows exactly one enabled tri-state driver: two give bus contention, none leaves it floating unless pull-ups or bus-hold keep it defined. Transceivers (’245) pass data both ways under DIR and $\\overline{OE}$.',
          'Schmitt-trigger inputs use two thresholds (hysteresis) to turn slow or noisy edges into clean ones.',
          'Tie every unused input (never leave CMOS inputs open), decouple every chip with 0.1 µF at its pins, and handle CMOS with static precautions.',
          'TTL → HC needs HCT or a pull-up; 5 V → 3.3 V needs a 5 V-tolerant input, a divider, a series resistor or a shifter; open-drain buses use the MOSFET shifter.',
          'LED resistor $R = (V_{CC} - V_F - V_{OL}) / I_F$ when sinking; heavier loads need a transistor or logic-level MOSFET, and inductive loads a flyback diode.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Four open-drain outputs share one line with a pull-up resistor. Outputs 1, 2 and 4 are off; output 3 is on. What is the line?',
        choices: ['LOW', 'HIGH', 'Undefined: the outputs fight', 'High impedance'],
        answer: 0,
        explain: 'One conducting output is enough to pull the line LOW; the others are off and cannot fight it. That is the wired-AND: HIGH only when all outputs are off.',
      },
      {
        type: 'tf',
        q: 'Two ordinary totem-pole outputs may be connected together as long as they always carry the same logic value.',
        answer: false,
        explain: 'False. Even if the logic is meant to agree, the outputs switch at slightly different times and briefly fight on every edge, and any fault or glitch makes the fight continuous. Use open-collector or tri-state outputs for shared lines.',
      },
      {
        type: 'numeric',
        q: 'Two open-collector outputs ($V_{OL}$ = 0.4 V at $I_{OL}$ = 16 mA) and three standard TTL inputs ($I_{IL}$ = 1.6 mA) share a 5 V line. What is the smallest pull-up resistor?',
        answer: 410.7,
        unit: 'Ω',
        tolerance: 0.01,
        calc: '(5-0.4)/(16e-3-3*1.6e-3)',
        explain: 'In the worst case one output sinks everything: $R_{min} = (5 - 0.4) / (16 - 3 \\times 1.6)\\text{ mA} = 4.6\\text{ V} / 11.2\\text{ mA} = 411\\text{ Ω}$. (The number of outputs does not matter for $R_{min}$; it matters for $R_{max}$ through their leakage.)',
      },
      {
        type: 'multi',
        q: 'Which of these make a pull-up resistor’s maximum allowed value **smaller**? (Select all that apply.)',
        choices: ['More capacitance on the line', 'A shorter allowed rise time', 'More inputs on the line', 'A larger $I_{OL}$ rating of the outputs', 'Less leakage in the off outputs'],
        answer: [0, 1, 2],
        explain: 'More capacitance or a shorter rise time lowers $t_r / 2.2C$; more inputs add $I_{IH}$ through the resistor and lower the HIGH-level limit. A larger $I_{OL}$ lowers $R_{min}$, not $R_{max}$; less leakage raises $R_{max}$.',
      },
      {
        type: 'mcq',
        q: 'What does a 74HC245 do when its $\\overline{OE}$ input is HIGH?',
        choices: ['Both directions are disabled: all A and B pins are high impedance', 'It passes data from A to B', 'It passes data from B to A', 'It latches the last data'],
        answer: 0,
        explain: '$\\overline{OE}$ is active LOW. When it is HIGH both sets of tri-state buffers are off and the chip is disconnected from both buses, whatever DIR says.',
      },
      {
        type: 'mcq',
        q: 'A photodiode amplifier gives a slow, slightly noisy signal that must clock a counter. Which input should receive it?',
        choices: ['A Schmitt-trigger input such as a 74HC14', 'An ordinary 74HC04 inverter', 'An open-drain buffer', 'A tri-state buffer'],
        answer: 0,
        explain: 'Only a Schmitt-trigger input has hysteresis, so noise on a slow edge cannot make it switch several times — which would add false counts.',
      },
      {
        type: 'match',
        q: 'Match each interface with a suitable solution.',
        pairs: [
          ['74LS output → 74HC input', 'Use a 74HCT receiver or a pull-up to 5 V'],
          ['5 V CMOS output → 3.3 V input that is not 5 V tolerant', 'Resistor divider or level shifter'],
          ['3.3 V I²C bus ↔ 5 V I²C bus', 'MOSFET bidirectional shifter with a pull-up on each side'],
          ['Logic output → 12 V relay coil', 'NPN transistor or logic-level MOSFET with a flyback diode'],
        ],
        explain: 'Each mismatch has its usual cure: TTL HIGHs are too low for HC inputs; 5 V signals overdrive 3.3 V inputs; open-drain buses need a two-way shifter; and loads beyond an output’s rating need a switch, with a diode for inductive loads.',
      },
      {
        type: 'mcq',
        q: 'Why should an unused input of a CMOS gate never be left unconnected?',
        choices: [
          'It drifts to mid-supply, where both transistors conduct, wasting current and making the output unpredictable',
          'It acts as a permanent HIGH, exactly like TTL',
          'It shortens the gate’s propagation delay',
          'It makes the gate’s output high impedance',
        ],
        answer: 0,
        explain: 'A CMOS input is a tiny capacitor with no defined DC path. Left open it charges to some intermediate voltage, both the PMOS and NMOS turn partly on, supply current rises, the output may oscillate, and static can damage the gate.',
      },
      { type: 'gen', exercise: 'pullup-rmin' },
      { type: 'gen', exercise: 'led-sink-resistor' },
    ],
  });
})();
