/* Digital → Implementation technology — lesson: TTL, ECL and the logic families (Stage 8) */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.famKit;
  const FAM = F.FAM;

  /* RTL NOR and DTL NAND side by side: the two ancestors of TTL. */
  function ancestorsFig() {
    const b = F.fig(720, 330, 'Two early bipolar logic gates. Left, a resistor–transistor logic NOR gate: each input drives the base of its own transistor through a resistor, and the collectors share one load resistor. Right, a diode–transistor logic NAND gate: two input diodes can pull a node low; two series diodes lead from that node to the base of one output transistor, which has a resistor to ground.');
    const C = b.C;
    b.panel(8, 8, 346, 314, 'RTL NOR');
    b.panel(366, 8, 346, 314, 'DTL NAND');
    // ---------------- RTL NOR
    b.line(120, 66, 330, 66, { c: C.pos, w: 2.6 });
    b.t(330, 57, '+V_{CC}', { a: 'r', b: 2, c: C.pos });
    b.res(277, 66, 277, 146, { len: 40 });
    b.t(291, 111, 'R_{C}', { a: 'l' });
    const qa = b.npn(150, 200), qb = b.npn(268, 200);
    b.wire([qa.c, [qa.c[0], 146], [277, 146], qb.c]);
    b.wire([[277, 146], [316, 146]]);
    b.dot(277, 146);
    b.term(321, 146);
    b.t(332, 151, 'Y', { a: 'l', b: 2, sz: 14 });
    b.gnd(qa.e[0][0], qa.e[0][1]);
    b.gnd(qb.e[0][0], qb.e[0][1]);
    b.res(45, 200, qa.b[0], 200, { len: 36 });
    b.term(40, 200);
    b.t(28, 205, 'A', { a: 'r', b: 2, sz: 14 });
    b.t(82, 183, 'R_{B}');
    b.wire([[45, 270], [192, 270], [192, 200]]);
    b.res(192, 200, qb.b[0], 200, { len: 30 });
    b.term(40, 270);
    b.t(28, 275, 'B', { a: 'r', b: 2, sz: 14 });
    b.t(214, 183, 'R_{B}');
    b.note(181, 306, 'any input HIGH: its transistor pulls Y LOW');
    // ---------------- DTL NAND
    b.line(440, 66, 690, 66, { c: C.pos, w: 2.6 });
    b.t(690, 57, '+V_{CC}', { a: 'r', b: 2, c: C.pos });
    b.res(480, 66, 480, 132, { len: 40 });
    b.t(494, 104, 'R_{1}', { a: 'l' });
    b.wire([[480, 132], [480, 216]]);
    b.diode(480, 152, 418, 152, { s: 9 });
    b.diode(480, 216, 418, 216, { s: 9 });
    b.dot(480, 152);
    b.term(413, 152);
    b.term(413, 216);
    b.t(400, 157, 'A', { a: 'r', b: 2, sz: 14 });
    b.t(400, 221, 'B', { a: 'r', b: 2, sz: 14 });
    b.diode(480, 184, 536, 184, { s: 9 });
    b.diode(536, 184, 592, 184, { s: 9 });
    b.dot(480, 184);
    const q = b.npn(638, 184);
    b.wire([[592, 184], q.b]);
    b.dot(596, 184);
    b.res(596, 184, 596, 262, { len: 36 });
    b.gnd(596, 262);
    b.t(582, 232, 'R_{2}', { a: 'r' });
    b.res(q.c[0], 66, q.c[0], 138, { len: 40 });
    b.wire([[q.c[0], 138], q.c]);
    b.t(q.c[0] - 14, 104, 'R_{C}', { a: 'r' });
    b.wire([[q.c[0], 144], [686, 144]]);
    b.dot(q.c[0], 144);
    b.term(691, 144);
    b.t(691, 131, 'Y', { b: 2, sz: 14 });
    b.wire([q.e[0], [q.e[0][0], 262]]);
    b.gnd(q.e[0][0], 262);
    b.note(539, 306, 'any input LOW takes the base current: Y HIGH');
    return b.svg();
  }

  /* The standard TTL NAND gate (one gate of a 7400), with its three stages named. */
  function nandFig() {
    const b = F.fig(720, 424, 'The standard TTL NAND gate in three stages. Input stage: a two-emitter transistor Q1 whose base goes to the 5 volt supply through R1, 4 kilohms, with inputs A and B on the emitters. Phase splitter: Q2 with R2, 1.6 kilohms, in its collector and R4, 1 kilohm, in its emitter. Totem-pole output: Q3 with R3, 130 ohms, to the supply, the diode D3, and Q4 to ground; the output Y is taken between D3 and Q4.');
    const C = b.C;
    b.rail(120, 640, 52, '+5 V');
    b.line(180, 372, 640, 372, { c: C.wire, w: 2.2 });
    b.gnd(640, 372);
    // input stage
    const q1 = b.npn(196, 178, { s: 27, rot: 90, emitters: 2 });
    b.res(196, 52, q1.b[0], q1.b[1], { len: 40 });
    b.wire([[89, 156], [134, 156], [134, q1.e[1][1]], q1.e[1]]);
    b.wire([[89, 212], [146, 212], [146, q1.e[0][1]], q1.e[0]]);
    b.term(84, 156);
    b.term(84, 212);
    b.t(71, 161, 'A', { a: 'r', b: 2, sz: 14 });
    b.t(71, 217, 'B', { a: 'r', b: 2, sz: 14 });
    b.t(228, 162, 'Q_{1}', { a: 'l', b: 2 });
    b.t(210, 88, 'R_{1}', { a: 'l', b: 2 });
    b.note(210, 105, '4 kΩ', { a: 'l' });
    // phase splitter
    const q2 = b.npn(338, 206);
    b.wire([q1.c, [268, q1.c[1]], [268, 206], q2.b]);
    b.res(q2.c[0], 52, q2.c[0], 132, { len: 40 });
    b.wire([[q2.c[0], 132], q2.c]);
    b.wire([q2.e[0], [q2.e[0][0], 290]]);
    b.res(q2.e[0][0], 290, q2.e[0][0], 372, { len: 40 });
    b.t(366, 211, 'Q_{2}', { a: 'l', b: 2 });
    b.t(361, 88, 'R_{2}', { a: 'l', b: 2 });
    b.note(361, 105, '1.6 kΩ', { a: 'l' });
    b.t(361, 328, 'R_{4}', { a: 'l', b: 2 });
    b.note(361, 345, '1 kΩ', { a: 'l' });
    // totem pole
    const q3 = b.npn(506, 146), q4 = b.npn(506, 290);
    b.wire([[q2.c[0], 146], q3.b]);
    b.dot(q2.c[0], 146);
    b.wire([[q2.e[0][0], 290], q4.b]);
    b.dot(q2.e[0][0], 290);
    b.res(q3.c[0], 52, q3.c[0], q3.c[1], { len: 34 });
    b.diode(q3.e[0][0], q3.e[0][1], q3.e[0][0], 228, { s: 9 });
    b.wire([[q3.e[0][0], 228], q4.c]);
    b.wire([q4.e[0], [q4.e[0][0], 372]]);
    b.wire([[q3.e[0][0], 242], [636, 242]]);
    b.dot(q3.e[0][0], 242);
    b.term(641, 242);
    b.t(654, 247, 'Y', { a: 'l', b: 2, sz: 14 });
    b.t(534, 151, 'Q_{3}', { a: 'l', b: 2 });
    b.t(534, 295, 'Q_{4}', { a: 'l', b: 2 });
    b.t(532, 208, 'D_{3}', { a: 'l', b: 2 });
    b.t(529, 80, 'R_{3}', { a: 'l', b: 2 });
    b.note(529, 97, '130 Ω', { a: 'l' });
    // the three stages
    [[120, 286, 'input stage'], [298, 430, 'phase splitter'], [446, 612, 'totem-pole output']].forEach(([x1, x2, name]) => {
      b.raw(b.G.bracket(x1, x2, 388, { depth: 7, color: C.accent, width: 1.8 }));
      b.t((x1 + x2) / 2, 413, name, { c: C.accent, b: 2 });
    });
    return b.svg();
  }

  /* One totem-pole column: R3, Q3, D3, Q4 between the supply (at yTop) and ground. Returns the output node. */
  function totem(b, xc, yTop, o) {
    const C = b.C;
    const dim = (on) => (on ? {} : { c: C.muted, lead: C.muted });
    b.line(xc - 34, yTop, xc + 34, yTop, { c: C.pos, w: 2.6 });
    b.res(xc, yTop, xc, yTop + 40, Object.assign({ len: 28 }, dim(o.up)));
    const q3 = b.npn(xc - 8.1, yTop + 68, { s: 18, lead: 10, on: o.up, off: !o.up });
    b.diode(xc, yTop + 96, xc, yTop + 128, Object.assign({ s: 8 }, dim(o.up)));
    b.wire([[xc, yTop + 128], [xc, yTop + 134]], { c: C.wire });
    const q4 = b.npn(xc - 8.1, yTop + 162, { s: 18, lead: 10, on: o.down, off: !o.down });
    b.gnd(xc, yTop + 190);
    return { out: [xc, yTop + 134], top: [xc, yTop], bot: [xc, yTop + 190], q3, q4 };
  }

  /* The price of the totem pole: the spike at each change, and two outputs joined. */
  function priceFig() {
    const b = F.fig(720, 332, 'Two drawings of the totem-pole output. Left: while the output changes, Q3 and Q4 conduct together for a few nanoseconds and a spike of tens of milliamps flows from the 5 volt supply through R3, Q3, D3 and Q4 to ground; a 0.1 microfarad capacitor at the supply pins delivers it. Right: two totem-pole outputs joined, the first driving HIGH and the second LOW; a continuous current flows from the supply through R3, Q3 and D3 of the first gate into Q4 of the second.');
    const C = b.C;
    const yT = 88, yO = yT + 134, yB = yT + 190;
    b.panel(8, 8, 344, 316, 'While the output changes');
    b.panel(364, 8, 348, 316, 'Two outputs joined: one HIGH, one LOW');
    b.note(22, 49, 'both transistors conduct for a few ns', { a: 'l' });
    b.note(378, 49, 'a fight that does not end', { a: 'l' });
    // left: the spike
    b.flow([[160, yT], [160, yB]], { heads: [] });
    totem(b, 160, yT, { up: true, down: true });
    b.wire([[160, yO], [204, yO]]);
    b.dot(160, yO);
    b.term(209, yO);
    b.t(220, yO + 5, 'Y', { a: 'l', b: 2, sz: 14 });
    b.t(160, yT - 9, '+5 V', { b: 2, c: C.pos });
    b.note(174, yT + 25, '130 Ω', { a: 'l' });
    b.t(182, yT + 73, 'Q_{3} on', { a: 'l', b: 2, c: C.analog });
    b.t(182, yT + 167, 'Q_{4} on', { a: 'l', b: 2, c: C.analog });
    b.arrow(132, yT + 92, 132, yT + 142, { c: C.analog, w: 2.4 });
    b.t(120, yT + 112, 'spike:', { a: 'r', c: C.analog, b: 2 });
    b.t(120, yT + 129, 'tens of mA', { a: 'r', c: C.analog, b: 2 });
    b.wire([[194, yT], [300, yT]], { c: C.pos, w: 2.6 });
    b.cap(300, yT, 300, yB);
    b.wire([[160, yB], [300, yB]]);
    b.t(284, 150, '0.1 µF', { a: 'r', b: 2 });
    b.note(284, 168, 'at the', { a: 'r' });
    b.note(284, 184, 'supply', { a: 'r' });
    b.note(284, 200, 'pins', { a: 'r' });
    // right: two outputs joined
    b.flow([[440, yT], [440, yO], [630, yO], [630, yB]], { heads: [1], at: 0.62 });
    totem(b, 440, yT, { up: true, down: false });
    totem(b, 630, yT, { up: false, down: true });
    b.wire([[440, yO], [630, yO]], { c: C.bad, w: 2.4 });
    b.dot(440, yO);
    b.dot(630, yO);
    b.t(440, yT - 9, '+5 V', { b: 2, c: C.pos });
    b.t(630, yT - 9, '+5 V', { b: 2, c: C.pos });
    b.t(462, yT + 73, 'Q_{3} on', { a: 'l', b: 2, c: C.analog });
    b.t(652, yT + 167, 'Q_{4} on', { a: 'l', b: 2, c: C.analog });
    b.t(535, yO - 10, 'joined', { c: C.bad, b: 2 });
    b.note(440, 314, 'gate 1 drives HIGH');
    b.note(630, 314, 'gate 2 drives LOW');
    return b.svg();
  }

  /* Where the four currents flow: one driving output and one driven input, LOW and HIGH. */
  function currentsFig() {
    const b = F.fig(720, 362, 'Current between a TTL output and a TTL input it drives, at transistor level. Left, output LOW: current flows from the 5 volt supply of the driven chip through its 4 kilohm base resistor, out of its input pin and into Q4 of the driving output, which sinks it to ground: up to 1.6 milliamps per input, and the output can sink 16 milliamps. Right, output HIGH: Q3 of the driver sources a small leakage current, up to 40 microamps per input, into the reverse-biased input; the output can source 0.4 milliamps.');
    const C = b.C;
    const panel = (X0, low) => {
      b.panel(X0, 8, 348, 346, low ? 'Output LOW: the driver sinks' : 'Output HIGH: the driver sources');
      const xc = X0 + 92, xi = X0 + 262, yo = 218;
      b.note(xc, 56, 'driving output');
      b.note(xi, 56, 'driven input');
      if (low) b.flow([[xi, 84], [xi, yo - 22], [xi - 22, yo], [xc, yo], [xc, 274]], { heads: [0, 2], at: { 0: 0.8, 2: 0.5 } });
      else b.flow([[xc, 84], [xc, yo], [xi - 30, yo]], { w: 5, heads: [1], at: 0.55, head: 9 });
      b.t(xc, 75, '+5 V', { b: 2, c: C.pos, sz: 12.5 });
      const t = totem(b, xc, 84, { up: !low, down: low });
      // the driven input: R1 and Q1 (one emitter shown)
      b.line(xi - 30, 84, xi + 30, 84, { c: C.pos, w: 2.6 });
      b.t(xi, 75, '+5 V', { b: 2, c: C.pos, sz: 12.5 });
      const q1 = b.npn(xi, yo - 8.1, { s: 18, lead: 10, rot: 90 });
      b.res(xi, 84, q1.b[0], q1.b[1], { len: 40 });
      b.t(xi + 14, 128, 'R_{1}', { a: 'l', b: 2 });
      b.note(xi + 14, 145, '4 kΩ', { a: 'l' });
      b.wire([t.out, q1.e[0]]);
      b.dot(t.out[0], t.out[1]);
      b.wire([q1.c, [xi + 52, q1.c[1]]]);
      b.note(xi + 42, yo + 24, 'to Q_{2}');
      b.t(xi + 26, yo - 26, 'Q_{1}', { a: 'l', b: 2 });
      b.t((xc + xi) / 2 - 4, yo - 11, low ? '1.6 mA' : '40 µA', { b: 2, c: C.analog });
      b.t(xc + 22, low ? 251 : 157, low ? 'Q_{4} on' : 'Q_{3} on', { a: 'l', b: 2, c: C.analog });
      if (low) {
        b.t(X0 + 174, 316, 'I_{IL}: up to 1.6 mA comes out of each input', { c: C.analog });
        b.t(X0 + 174, 337, 'I_{OL}: the output can sink 16 mA', { c: C.analog });
      } else {
        b.t(X0 + 174, 316, 'I_{IH}: up to 40 µA leaks into each input', { c: C.analog });
        b.t(X0 + 174, 337, 'I_{OH}: the output can source 0.4 mA', { c: C.analog });
      }
    };
    panel(8, true);
    panel(364, false);
    return b.svg();
  }

  /* Output levels of a driver beside the input levels of a receiver: standard TTL and 74HC. */
  function ladderFig() {
    const s = FAM.std, h = FAM.hc;
    const b = F.fig(760, 330, 'Two level ladders on a 0 to 5 volt scale. Standard TTL driving standard TTL: the output is guaranteed above 2.4 volts for a HIGH and below 0.4 volts for a LOW; the input accepts anything above 2.0 volts as HIGH and below 0.8 volts as LOW; both noise margins are 0.4 volts. 74HC driving 74HC at 4.5 volts: output 3.84 and 0.33 volts, input 3.15 and 1.35 volts; the noise margins are 0.69 volts HIGH and 1.02 volts LOW.');
    b.ladder({ x: 86, y: 84, h: 226, vmax: 5, title: 'Standard TTL into standard TTL', drv: { name: '74', VOH: s.VOH, VOL: s.VOL, top: 5 }, rcv: { name: '74', VIH: s.VIH, VIL: s.VIL, top: 5 } });
    b.ladder({ x: 460, y: 84, h: 226, vmax: 5, title: '74HC into 74HC (supply 4.5 V)', drv: { name: '74HC', VOH: h.VOH, VOL: h.VOL, top: 4.5 }, rcv: { name: '74HC', VIH: h.VIH, VIL: h.VIL, top: 4.5 } });
    return b.svg();
  }

  /* The mixed-load example: the circuit as given, and the two current budgets with the answer. */
  function mixedFig() {
    const b = F.fig(600, 250, 'A 74LS00 NAND gate output drives a line with two standard 74 inputs and an unknown number of 74LS inputs. The output can sink 8 milliamps and source 0.4 milliamps. A standard input takes 1.6 milliamps LOW and 40 microamps HIGH; a 74LS input takes 0.4 milliamps LOW and 20 microamps HIGH.');
    const C = b.C;
    const g = b.gate('nand', 70, 130, { h: 46 });
    b.wire([[50, g.ins[0][1]], g.ins[0]]);
    b.wire([[50, g.ins[1][1]], g.ins[1]]);
    b.t(96, 180, '74LS00', { b: 2 });
    b.t(96, 199, 'sinks 8 mA', { c: C.analog, sz: 12.5 });
    b.t(96, 216, 'sources 0.4 mA', { c: C.analog, sz: 12.5 });
    b.wire([g.out, [250, 130]]);
    b.wire([[250, 44], [250, 208]]);
    b.dot(250, 130);
    const load = (y, lab, dotIt) => {
      const l = b.gate('nand', 320, y + 8, { h: 32 });
      b.wire([[250, l.ins[0][1]], l.ins[0]]);
      b.wire([[300, l.ins[1][1]], l.ins[1]]);
      if (dotIt) b.dot(250, l.ins[0][1]);
      b.t(338, y + 12.5, lab, { sz: 12, b: 2 });
    };
    load(44, '74', false);
    load(88, '74', true);
    load(156, 'LS', true);
    load(208, 'LS', false);
    b.t(337, 196, '⋮', { sz: 16, c: C.muted });
    b.t(398, 66, 'two standard 74 inputs', { a: 'l', b: 2 });
    b.note(398, 84, '1.6 mA each when LOW,', { a: 'l' });
    b.note(398, 101, '40 µA each when HIGH', { a: 'l' });
    b.t(398, 178, 'how many 74LS inputs?', { a: 'l', b: 2, c: C.accent });
    b.note(398, 196, '0.4 mA each when LOW,', { a: 'l' });
    b.note(398, 213, '20 µA each when HIGH', { a: 'l' });
    return b.svg();
  }
  function mixedSolvedFig() {
    const b = F.fig(660, 232, 'The two current budgets of the 74LS output as bars. LOW state: of the 8 milliamps the output can sink, the two standard inputs use 3.2 milliamps and twelve 74LS inputs use the remaining 4.8 milliamps: the bar is full. HIGH state: of the 400 microamps the output can source, the two standard inputs use 80 microamps and twelve 74LS inputs 240 microamps, leaving 80 microamps unused.');
    const C = b.C;
    const x0 = 150, w = 430;
    const bar = (y, total, first, each, unit, name) => {
      const k = w / total;
      b.t(x0 - 14, y + 21, name, { a: 'r', b: 2 });
      b.rect(x0, y, first * k, 32, { fill: C.muted, fop: 0.3, c: C.muted, w: 1.5, r: 3 });
      for (let i = 0; i < 12; i++) b.rect(x0 + (first + i * each) * k, y, each * k, 32, { fill: C.accent, fop: 0.22, c: C.accent, w: 1.3, r: 2 });
      const used = first + 12 * each;
      if (used < total - 1e-9) b.rect(x0 + used * k, y, (total - used) * k, 32, { c: C.muted, w: 1.3, dash: '4 3', r: 3 });
      b.rect(x0, y, w, 32, { c: C.ink, w: 1.8, r: 3 });
      return { k, used };
    };
    const lo = bar(40, 8, 3.2, 0.4, 'mA', 'LOW state');
    b.t(x0 + 1.6 * lo.k, 30, 'two 74: 2 × 1.6 = 3.2 mA', { sz: 12.5, c: C.muted });
    b.t(x0 + 5.6 * lo.k, 30, 'twelve 74LS: 12 × 0.4 = 4.8 mA', { sz: 12.5, c: C.accent });
    b.t(x0 + 430, 92, 'I_{OL} = 8 mA: full', { a: 'r', b: 2, c: C.analog });
    const hi = bar(140, 400, 80, 20, 'µA', 'HIGH state');
    b.t(x0 + 40 * hi.k, 130, '2 × 40 = 80 µA', { sz: 12.5, c: C.muted });
    b.t(x0 + 200 * hi.k, 130, 'twelve 74LS: 12 × 20 = 240 µA', { sz: 12.5, c: C.accent });
    b.t(x0 + 360 * hi.k, 130, '80 µA spare', { sz: 12.5, c: C.muted });
    b.t(x0 + 430, 192, 'I_{OH} = 400 µA: room for 16', { a: 'r', b: 2, c: C.analog });
    b.note(330, 222, 'the LOW state fills up first, so it sets the limit: 12 more 74LS inputs');
    return b.svg();
  }

  /* A Schottky diode from base to collector keeps a transistor out of saturation. */
  function schottkyFig() {
    const b = F.fig(660, 240, 'Left, an NPN transistor with a Schottky diode connected from its base to its collector. Right, the same thing drawn as one symbol, the Schottky transistor, whose base bar has two small hooks.');
    const C = b.C;
    const q = b.npn(160, 134, { s: 26, lead: 14 });
    b.wire([q.b, [66, 134]]);
    b.wire([q.c, [q.c[0], 44]]);
    b.wire([q.e[0], [q.e[0][0], 222]]);
    b.wire([[92, 134], [92, 70]]);
    b.sdiode(92, 70, q.c[0], 70);
    b.dot(92, 134);
    b.dot(q.c[0], 70);
    b.t(54, 139, 'B', { a: 'r', b: 2, sz: 14 });
    b.t(q.c[0] + 10, 52, 'C', { a: 'l', b: 2, sz: 14 });
    b.t(q.c[0] + 10, 222, 'E', { a: 'l', b: 2, sz: 14 });
    b.t(158, 50, 'Schottky diode', { a: 'r', b: 2, c: C.accent });
    b.t(128, 98, '0.3 V', { c: C.analog, sz: 12.5 });
    b.t(202, 126, 'V_{BE} = 0.7 V', { a: 'l', c: C.analog, sz: 12.5 });
    b.t(202, 146, 'V_{CE} = 0.4 V', { a: 'l', c: C.analog, sz: 12.5 });
    b.t(330, 143, '=', { sz: 26, c: C.muted, b: 2 });
    const q2 = b.npn(420, 134, { s: 26, lead: 14, schottky: true });
    b.wire([q2.b, [366, 134]]);
    b.wire([q2.c, [q2.c[0], 44]]);
    b.wire([q2.e[0], [q2.e[0][0], 222]]);
    b.t(476, 110, 'Schottky transistor', { a: 'l', b: 2, c: C.accent });
    b.note(476, 130, 'the diode takes the extra', { a: 'l' });
    b.note(476, 147, 'base current, so the', { a: 'l' });
    b.note(476, 164, 'transistor never saturates', { a: 'l' });
    return b.svg();
  }

  /* Power of one gate against switching frequency: CMOS from P = (Cpd + CL)·V²·f, TTL as its constant level. */
  function freqFig() {
    const b = F.fig(680, 366, 'Plot of the power of one gate against its switching frequency, both on logarithmic scales, from 0.1 to 100 megahertz. The 74HC line rises in proportion to frequency: 0.93 milliwatts at 1 megahertz and 46 milliwatts at 50 megahertz. The 74LVC line at 3.3 volts runs lower: 0.27 milliwatts at 1 megahertz. Dashed horizontal lines mark the constant 2 milliwatts of a 74LS gate and 10 milliwatts of a standard 74 gate; the 74HC line crosses them at about 2.2 and 10.8 megahertz.');
    const C = b.C;
    const P = b.plot({ x: 84, y: 26, w: 440, h: 256, x0: 0.1, x1: 100, y0: 0.01, y1: 100, xlog: true, ylog: true });
    const fmt = (v) => String(v).replace('-', '−');
    b.raw(P.xticks([0.1, 1, 10, 100], fmt) + P.yticks([0.01, 0.1, 1, 10, 100], fmt) + P.frame());
    b.raw(P.xlabel('switching frequency (MHz)') + P.ylabel('power of one gate (mW)', 56));
    const cmos = (fam) => (f) => F.power(fam, f * 1e6) * 1e3;
    [[FAM.std, '74: 10 mW'], [FAM.ls, '74LS: 2 mW']].forEach(([fam, lab]) => {
      b.raw(P.curve(() => fam.P * 1e3, { color: C.analog, width: 2, dash: '7 5' }));
      b.t(P.X(100) + 8, P.Y(fam.P * 1e3) + 4.5, lab, { a: 'l', b: 2, c: C.analog });
    });
    b.raw(P.curve(cmos(FAM.hc), { color: C.accent, width: 2.6 }) + P.curve(cmos(FAM.lvc), { color: C.good, width: 2.6 }));
    b.t(P.X(100) + 8, P.Y(cmos(FAM.hc)(100)) + 12, '74HC at 5 V', { a: 'l', b: 2, c: C.accent });
    b.t(P.X(100) + 8, P.Y(cmos(FAM.lvc)(100)) + 6, '74LVC at 3.3 V', { a: 'l', b: 2, c: C.good });
    [1, 50].forEach((f) => {
      const p = cmos(FAM.hc)(f);
      b.raw(P.point(f, p, { color: C.accent }));
      b.t(P.X(f) - 9, P.Y(p) - 8, (p < 10 ? p.toFixed(2) : p.toFixed(0)) + ' mW', { a: 'r', b: 2, c: C.accent, sz: 12.5, halo: 1 });
    });
    b.note(P.X(0.1) + 10, P.Y(40), 'TTL: the same power, switching or idle', { a: 'l', c: C.analog });
    b.note(P.X(1.6), P.Y(0.04), 'CMOS: next to nothing when idle,', { a: 'l', c: C.accent });
    b.note(P.X(1.6), P.Y(0.04) + 17, 'rising with the frequency', { a: 'l', c: C.accent });
    return b.svg();
  }

  /* The comparison table as a map: delay against power, lines of equal speed–power product. */
  function mapFig() {
    const b = F.fig(720, 412, 'Map of the logic families: propagation delay on the horizontal axis from 0.5 to 20 nanoseconds and power per gate on the vertical axis from 0.1 to 100 milliwatts, both logarithmic. Dashed diagonal lines join points with the same speed–power product: 1, 10 and 100 picojoules. Bipolar TTL: 74 at 10 nanoseconds and 10 milliwatts, 74S at 3 nanoseconds and 19 milliwatts, 74LS at 9.5 nanoseconds and 2 milliwatts, 74ALS at 4 nanoseconds and 1.2 milliwatts, 74F at 3.5 nanoseconds and 4 milliwatts. CMOS at 1 megahertz sits near 1 milliwatt or below: 74HC, 74HCT, 74AC, 74ACT, and 74LVC lowest at 3 nanoseconds and 0.27 milliwatts. ECL is fastest and hungriest: 10K at 2 nanoseconds and 25 milliwatts, 100K at 0.75 nanoseconds and 40 milliwatts.');
    const C = b.C;
    const P = b.plot({ x: 80, y: 26, w: 500, h: 300, x0: 0.5, x1: 20, y0: 0.1, y1: 100, xlog: true, ylog: true });
    b.raw(P.xticks([0.5, 1, 2, 5, 10, 20]) + P.yticks([0.1, 1, 10, 100]) + P.frame());
    b.raw(P.xlabel('propagation delay (ns)') + P.ylabel('power per gate (mW)', 50));
    [1, 10, 100].forEach((E) => {
      const a = Math.max(0.5, E / 100), z = Math.min(20, E / 0.1);
      b.raw(P.curve((t) => E / t, { from: a, to: z, color: C.muted, width: 1.5, dash: '6 5' }));
      const tl = E === 1 ? 0.62 : E === 10 ? 0.62 : 1.25;
      b.t(P.X(tl) + 4, P.Y(E / tl) - 7, E + ' pJ', { a: 'l', c: C.muted, sz: 12.5, halo: 1 });
    });
    // label position of each family: [dx, dy, anchor]
    const where = { std: [8, -8, 'l'], s: [9, 4.5, 'l'], ls: [9, 4.5, 'l'], als: [-8, -8, 'r'], f: [9, -6, 'l'], hc: [0, 21, 'm'], hct: [9, 4.5, 'l'], ac: [0, 21, 'm'], act: [0, 37, 'm'], lvc: [-8, 17, 'r'] };
    F.FAM_ORDER.forEach((id) => {
      const f = FAM[id];
      const col = f.tech === 'TTL' ? C.analog : C.accent;
      const t = f.tpd * 1e9, p = F.power(f) * 1e3;
      b.raw(P.point(t, p, { color: col, r: 5 }));
      const w = where[id];
      b.t(P.X(t) + w[0], P.Y(p) + w[1], f.short, { a: w[2], b: 2, c: col, sz: 12.5 });
    });
    [['ECL 10K', 2, 25], ['ECL 100K', 0.75, 40]].forEach(([n, t, p]) => {
      b.raw(P.point(t, p, { color: C.field, r: 5 }));
      b.t(P.X(t) + (t > 1 ? 0 : 9), P.Y(p) + (t > 1 ? -11 : 4.5), n, { a: t > 1 ? 'm' : 'l', b: 2, c: C.field, sz: 12.5 });
    });
    // legend
    [['bipolar TTL', C.analog], ['CMOS at 1 MHz', C.accent], ['ECL', C.field]].forEach(([n, col], i) => {
      b.circle(604, 60 + i * 22, 5, { fill: col, c: 'none', w: 0 });
      b.t(616, 64.5 + i * 22, n, { a: 'l', sz: 12.5, c: col, b: 2 });
    });
    b.arrow(P.X(13), P.Y(42), P.X(8.2), P.Y(18), { c: C.good, w: 2 });
    b.t(P.X(13) - 4, P.Y(42) - 22, 'better: faster', { c: C.good, b: 2, sz: 12.5 });
    b.t(P.X(13) - 4, P.Y(42) - 7, 'and less power', { c: C.good, b: 2, sz: 12.5 });
    return b.svg();
  }

  /* ECL OR/NOR gate: a differential pair against a reference, emitter-follower outputs. */
  function eclFig() {
    const b = F.fig(720, 392, 'An emitter-coupled logic OR/NOR gate. Input transistors QA and QB in parallel form a differential pair with the reference transistor QR, whose base is held at minus 1.3 volts. Their emitters share one resistor RE to the minus 5.2 volt supply, which sets a nearly constant current. The input side has the collector resistor RC1 and the reference side RC2, both to the 0 volt rail. Two emitter followers take the NOR output from the input side and the OR output from the reference side.');
    const C = b.C;
    b.rail(180, 664, 52, 'V_{CC} = 0 V', { c: C.wire });
    b.rail(180, 664, 356, 'V_{EE} = −5.2 V', { c: C.neg });
    const qa = b.npn(220, 214), qb = b.npn(300, 214), qr = b.npn(520, 214);
    b.wire([qa.c, [qa.c[0], 150], [qb.c[0], 150], qb.c]);
    b.res(qb.c[0], 52, qb.c[0], 150, { len: 40 });
    b.dot(qb.c[0], 150);
    b.res(qr.c[0], 52, qr.c[0], 150, { len: 40 });
    b.wire([[qr.c[0], 150], qr.c]);
    b.wire([qa.e[0], [qa.e[0][0], 272], [qr.e[0][0], 272], qr.e[0]]);
    b.wire([qb.e[0], [qb.e[0][0], 272]]);
    b.dot(qb.e[0][0], 272);
    b.dot(419, 272);
    b.res(419, 272, 419, 356, { len: 40 });
    b.t(433, 312, 'R_{E}', { a: 'l', b: 2 });
    b.note(433, 329, 'sets a constant current', { a: 'l' });
    // inputs and the reference
    b.wire([[155, 214], qa.b]);
    b.term(150, 214);
    b.t(138, 219, 'A', { a: 'r', b: 2, sz: 14 });
    b.wire([[155, 258], [256, 258], [256, 214], qb.b]);
    b.term(150, 258);
    b.t(138, 263, 'B', { a: 'r', b: 2, sz: 14 });
    b.wire([[474, 214], qr.b]);
    b.t(468, 219, 'V_{BB} = −1.3 V', { a: 'r', b: 2, c: C.accent });
    b.t(197, 191, 'Q_{A}', { a: 'r', b: 2 });
    b.t(277, 191, 'Q_{B}', { a: 'r', b: 2 });
    b.t(548, 219, 'Q_{R}', { a: 'l', b: 2 });
    b.t(qb.c[0] + 14, 84, 'R_{C1}', { a: 'l', b: 2 });
    b.t(qr.c[0] - 14, 84, 'R_{C2}', { a: 'r', b: 2 });
    // emitter followers
    const f1 = b.npn(380, 136, { s: 18, lead: 10 }), f2 = b.npn(596, 136, { s: 18, lead: 10 });
    b.wire([[qb.c[0], 136], f1.b]);
    b.dot(qb.c[0], 136);
    b.wire([[qr.c[0], 162], [562, 162], [562, 136], f2.b]);
    b.dot(qr.c[0], 162);
    b.wire([f1.c, [f1.c[0], 52]]);
    b.wire([f2.c, [f2.c[0], 52]]);
    b.wire([f1.e[0], [f1.e[0][0], 178]]);
    b.wire([f2.e[0], [f2.e[0][0], 178]]);
    b.term(f1.e[0][0], 183);
    b.term(f2.e[0][0], 183);
    b.t(f1.e[0][0] + 12, 188, 'NOR', { a: 'l', b: 2, c: C.accent });
    b.t(f2.e[0][0] + 12, 188, 'OR', { a: 'l', b: 2, c: C.accent });
    b.note(398, 306, 'differential pair: the current goes', { a: 'r' });
    b.note(398, 323, 'to one side or the other', { a: 'r' });
    return b.svg();
  }

  /* Current steering in the ECL pair: one input, LOW and HIGH. */
  function eclSteerFig() {
    const b = F.fig(720, 340, 'The ECL differential pair with one input, in its two states. Input LOW at minus 1.75 volts, below the reference: the constant current flows through the reference transistor QR and its collector resistor, so the OR output is LOW at minus 1.75 volts and the NOR output HIGH at minus 0.9 volts. Input HIGH at minus 0.9 volts, above the reference: the same current flows through the input transistor QA instead, so the NOR output is LOW and the OR output HIGH.');
    const C = b.C;
    const panel = (X0, high) => {
      b.panel(X0, 8, 348, 324, high ? 'Input HIGH: above the reference' : 'Input LOW: below the reference');
      const xl = X0 + 148, xr = X0 + 232, xm = (xl + xr) / 2;
      b.flow([[high ? xl : xr, 76], [high ? xl : xr, 232], [xm, 232], [xm, 290]], { heads: [0, 1], at: { 0: 0.45, 1: 0.6 } });
      b.line(X0 + 100, 76, X0 + 280, 76, { c: C.wire, w: 2.6 });
      b.t(X0 + 92, 80.5, '0 V', { a: 'r', b: 2, sz: 12.5 });
      b.line(X0 + 100, 290, X0 + 280, 290, { c: C.neg, w: 2.6 });
      b.t(X0 + 92, 294.5, '−5.2 V', { a: 'r', b: 2, c: C.neg, sz: 12.5 });
      const qa = b.npn(xl - 8.1, 186, { s: 18, lead: 10, on: high, off: !high });
      const qr = b.npn(xr + 8.1, 186, { s: 18, lead: 10, flip: true, on: !high, off: high });
      b.res(xl, 76, xl, qa.c[1], { len: 36 });
      b.res(xr, 76, xr, qr.c[1], { len: 36 });
      b.wire([qa.e[0], [xl, 232], [xr, 232], qr.e[0]]);
      b.res(xm, 232, xm, 290, { len: 30 });
      b.dot(xm, 232);
      b.wire([[X0 + 104, 186], qa.b]);
      b.t(X0 + 98, 181, 'A', { a: 'r', b: 2, sz: 14 });
      b.t(X0 + 98, 198, high ? '−0.9 V' : '−1.75 V', { a: 'r', b: 2, c: C.accent, sz: 12.5 });
      b.wire([qr.b, [X0 + 276, 186]]);
      b.t(X0 + 282, 181, 'V_{BB}', { a: 'l', b: 2 });
      b.t(X0 + 282, 198, '−1.3 V', { a: 'l', b: 2, c: C.accent, sz: 12.5 });
      b.t(xl - 14, 108, 'NOR: ' + (high ? 'LOW' : 'HIGH'), { a: 'r', b: 2, sz: 12.5 });
      b.note(xl - 14, 125, high ? '−1.75 V' : '−0.9 V', { a: 'r' });
      b.t(xr + 14, 108, 'OR: ' + (high ? 'HIGH' : 'LOW'), { a: 'l', b: 2, sz: 12.5 });
      b.note(xr + 14, 125, high ? '−0.9 V' : '−1.75 V', { a: 'l' });
      b.t(X0 + 174, 318, high ? 'the current switches to Q_{A}' : 'the current flows through Q_{R}', { c: C.analog });
    };
    panel(8, false);
    panel(364, true);
    return b.svg();
  }

  /* ----- the comparison table, computed from the family data in the kit */
  const fmt = (v, d) => (Math.round(v * 10 ** d) / 10 ** d).toString();
  const famRows = F.FAM_ORDER.map((id) => {
    const f = F.FAM[id];
    const P = F.power(f);
    return [
      '**' + f.short + '**',
      f.vcc > 4 ? '5 V' : '3.3 V',
      fmt(f.tpd * 1e9, 1) + ' ns',
      fmt(P * 1e3, 2) + ' mW',
      fmt(F.pdp(f) * 1e12, 1) + ' pJ',
      fmt(f.VOH - f.VIH, 2) + ' / ' + fmt(f.VIL - f.VOL, 2) + ' V',
      fmt(f.IOL * 1e3, 1) + ' mA',
    ];
  });
  famRows.push(['**ECL 10K**', '−5.2 V', '2 ns', '25 mW', '50 pJ', '0.13 / 0.16 V', '(50 Ω line driver)']);
  famRows.push(['**ECL 100K**', '−4.5 V', '0.75 ns', '40 mW', '30 pJ', '0.14 / 0.14 V', '(50 Ω line driver)']);

  EL.lesson({
    id: 'ttl-logic',
    subcategory: 'logic-families',
    title: 'TTL, ECL and the logic families',
    summary: 'How bipolar logic grew from RTL and DTL into TTL, what happens inside a TTL NAND gate, how to read the levels and currents on a datasheet and turn them into noise margins and fan-out, and how the TTL subfamilies, their CMOS replacements, ECL, BiCMOS and I²L compare on speed and power.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Explain how a TTL NAND gate works, why current flows out of a LOW input and why an open TTL input acts HIGH',
      'Read $V_{IL}$, $V_{IH}$, $V_{OL}$, $V_{OH}$ and the four input and output currents from a datasheet, and work out noise margins, unit loads and fan-out for any driver and load',
      'Compare the 74-series subfamilies (standard, S, LS, ALS, F) and their CMOS replacements (HC, HCT, AC, ACT, LVC) using delay, power and the speed–power product',
      'Describe how ECL reaches high speed without saturating, and what BiCMOS and I²L were designed for',
    ],
    references: [
      { book: 'kleitz', where: 'Chapter 9, Logic Families and Their Characteristics (9-1 The TTL Family, 9-2 TTL Voltage and Current Ratings, 9-3 Other TTL Considerations, 9-4 Improved TTL Series, 9-5 The CMOS Family, 9-6 Emitter-Coupled Logic, 9-7 Comparing Logic Families, 9-9 FPGA Electrical Characteristics)' },
      { book: 'maini', where: 'Chapter 5, Logic Families (5.1 Significance and Types, 5.2 Characteristic Parameters, 5.3 Transistor Transistor Logic incl. 5.3.10 Floating and Unused Inputs, 5.4 Emitter Coupled Logic, 5.5 CMOS Logic Family, 5.6 BiCMOS Logic, 5.7 NMOS and PMOS Logic, 5.8 Integrated Injection Logic, 5.9 Comparison of Different Logic Families, 5.13 Classification of Digital ICs)' },
      { book: 'sarkar', where: 'Chapter 5, Logic Family (5.2 Logic Parameters, 5.3 Resistor Transistor Logic, 5.4 Diode Transistor Logic, 5.6 Transistor Transistor Logic, 5.7 Totem Pole, 5.12 Integrated Injection Logic, 5.13 Emitter Coupled Logic, 5.16 Complementary MOS Logic incl. 5.16.6 BiCMOS, 5.17 and 5.18 Comparison of Logic Families)' },
      { book: 'scherz', where: 'Chapter 12, section 12.4 Logic Families (12.4.1 CMOS Family of ICs, 12.4.2 I/O Voltages and Noise Margins, 12.4.3 Current Ratings, Fanout, and Propagation Delays)' },
      { book: 'brown', where: 'Appendix B, sections B.8.3 Voltage Levels in Logic Gates, B.8.4 Noise Margin and B.8.9 Fan-in and Fan-out in Logic Gates' },
    ],
    tags: ['TTL', '7400', 'totem pole', 'multi-emitter transistor', 'fan-out', 'unit load', 'noise margin', 'current sinking', 'current sourcing', '74LS', '74HC', '74HCT', '74LVC', 'ECL', 'BiCMOS', 'I2L', 'RTL', 'DTL', 'Schottky', 'speed-power product', 'logic family'],
    blocks: [
      {
        type: 'text',
        md:
          'Picture a row of faucets on one water pipe. Opening a faucet is easy; the question is how many faucets one pipe can feed before the pressure drops. A logic output is that pipe and every input it drives is a faucet. For CMOS inputs the faucets are almost closed — they take next to no current — but the gates that built the first generations of digital equipment were **bipolar**, and their inputs really do draw current. An output can only feed so many of them before its voltage sags out of the guaranteed range.\n\n' +
          'This lesson is about those bipolar families — above all **[[TTL]]**, transistor–transistor logic, whose 7400-series pinouts and voltage levels are still the reference that CMOS parts copy — and about the datasheet arithmetic that tells you whether one chip can safely drive another. You met the CMOS gate in [Transistor switches and CMOS gates](#lesson-cmos-logic) and the timing side of the story in [Propagation delay, fan-out and noise margins](#lesson-gate-timing); here we look inside the bipolar gate and compare all the families side by side.',
      },
      { type: 'text', md: '## From RTL to TTL' },
      {
        type: 'text',
        md:
          'Each early family fixed the worst weakness of the one before it:\n\n' +
          '* **[[Resistor–transistor logic|RTL]]** (early 1960s) gives every input its own transistor and base resistor, with the collectors joined to one load resistor: a NOR gate. It is simple, but the HIGH output comes only through the collector resistor, so it is weak and slow, and the noise margin is small.\n' +
          '* **[[Diode–transistor logic|DTL]]** does the logic with **diodes** (any LOW input pulls a node down through its diode) and uses the transistor only to invert and amplify: a NAND gate with better noise margin and fan-in. It is slow to switch off, because the charge stored in the saturated transistor can only drain through a resistor.\n' +
          '* **TTL** (1964 onward) replaces the input diodes with the emitters of one **multi-emitter transistor**, which actively pulls the stored charge out of the next stage, and adds a **totem-pole** output that drives hard both ways. The result was the 7400 series: fast, cheap and robust, the workhorse of digital design for twenty years.',
      },
      { type: 'figure', svg: ancestorsFig(), caption: 'The two ancestors of TTL. RTL (left) builds a NOR from transistors and resistors; DTL (right) builds a NAND from diodes and uses the transistor only as an inverting amplifier.' },
      { type: 'text', md: '## Inside a TTL NAND gate' },
      {
        type: 'text',
        md:
          'The standard TTL NAND gate has three stages:\n\n' +
          '* **Q1, the input transistor**, has one emitter per input. Its base is tied to $V_{CC}$ through $R_1$ (4 kΩ), so the base–emitter junctions behave like the input diodes of DTL.\n' +
          '* **Q2, the phase splitter**, delivers two opposite signals: its collector goes LOW and its emitter goes HIGH when it turns on.\n' +
          '* **Q3, D3 and Q4, the [[Totem-pole output|totem-pole output]]**: Q3 pulls the output up, Q4 pulls it down, and only one of them is meant to conduct at a time.',
      },
      { type: 'figure', svg: nandFig(), caption: 'One gate of a 7400, with its three stages marked. The resistor values are the classic ones; later subfamilies changed them, and added Schottky diodes, but kept the same three stages.' },
      {
        type: 'steps',
        title: 'How the gate decides',
        items: [
          { title: 'Any input LOW', md: 'The base–emitter junction of Q1 on that input conducts. About $(5 - 0.7)\\text{ V} / 4\\text{ kΩ} \\approx 1.1\\text{ mA}$ flows from $V_{CC}$ through $R_1$ and **out of the input pin** into whatever holds it LOW. Q1’s base sits at about 0.7 V — too low to turn on Q2 and Q4.' },
          { title: 'Q2 and Q4 off, Q3 on', md: 'With Q2 off, $R_2$ lifts Q3’s base toward $V_{CC}$. Q3 works as an emitter follower and the output sits two junction drops below the supply, about 3.4–3.6 V with a light load: a HIGH.' },
          { title: 'All inputs HIGH (or open)', md: 'No emitter can take $R_1$’s current, so it flows the other way, through Q1’s base–collector junction into Q2’s base. Q2 saturates, its emitter current turns on Q4, and the output is pulled down to about 0.1–0.3 V: a LOW.' },
          { title: 'Why D3 is there', md: 'With Q2 and Q4 on, Q3’s base is at about 0.9 V and the output at about 0.2 V. Without D3, Q3 would still be on; the extra diode drop makes sure Q3 is off while Q4 conducts.' },
        ],
      },
      {
        type: 'sim',
        id: 'ttl-nand-inside',
        params: { a: '1', b: '1', loads: 3 },
        caption: 'Set each input to 0 V, +5 V or open and watch which transistors conduct. Note the current that flows *out of* a LOW input, that an open input gives the same result as a HIGH one, and the spike through the totem pole each time the output changes.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'An open TTL input is not a safe HIGH',
        md: 'A disconnected TTL input acts as HIGH because no current can leave through it — but it is a [[Floating input|floating input]] that measures about 1.4–1.8 V, right in the forbidden zone, and it picks up noise like an antenna. Tie unused inputs to $V_{CC}$ through a resistor (about 1 kΩ) or to a used input of the same gate; the next lesson, [Open-collector, tri-state and interfacing logic](#lesson-gate-outputs-interfacing), has the rules.',
      },
      {
        type: 'text',
        md:
          'The totem pole has a price. For a few nanoseconds while the output changes, Q3 and Q4 are both on, and a current spike of tens of milliamps flows from $V_{CC}$ to ground through $R_3$, whose job is to limit it. A chip with many switching outputs draws a train of these spikes, which is why every TTL chip needs a **[[Decoupling capacitor|decoupling capacitor]]** (typically 0.1 µF) right at its supply pins. And two totem-pole outputs must **never** be connected together: if one drives HIGH while the other drives LOW, the same path carries a continuous current that can destroy both.',
      },
      { type: 'figure', svg: priceFig(), caption: 'The two costs of a totem pole. Left: at every change of the output both transistors are on for a moment, and the capacitor next to the chip supplies the spike. Right: joined outputs that disagree make the same path permanent, with only $R_3$ to limit the current.' },
      { type: 'text', md: '## Reading the datasheet: levels and currents' },
      {
        type: 'text',
        md:
          'Every logic datasheet guarantees eight numbers, valid over the whole supply and temperature range. Four are voltages, four are currents (magnitudes here; datasheets give the direction with a sign, current **into** a pin counted positive).',
      },
      {
        type: 'table',
        caption: 'The guaranteed DC figures of a standard 74-series TTL gate ($V_{CC}$ = 4.75–5.25 V).',
        head: ['Symbol', 'Meaning', 'Standard 74'],
        rows: [
          ['$V_{IH(min)}$', 'lowest input voltage that is surely read as HIGH', '2.0 V'],
          ['$V_{IL(max)}$', 'highest input voltage that is surely read as LOW', '0.8 V'],
          ['$V_{OH(min)}$', 'worst HIGH output at full rated load', '2.4 V'],
          ['$V_{OL(max)}$', 'worst LOW output at full rated load', '0.4 V'],
          ['$I_{IH}$', 'current **into** an input held HIGH (leakage)', '40 µA'],
          ['$I_{IL}$', 'current **out of** an input held LOW', '1.6 mA'],
          ['$I_{OH}$', 'current the output can **source** while HIGH', '0.4 mA'],
          ['$I_{OL}$', 'current the output can **sink** while LOW', '16 mA'],
        ],
      },
      { type: 'figure', svg: currentsFig(), caption: 'Follow the orange path. With the output LOW the driver is **[[Current sinking|sinking]]** current: it comes from the supply of the *driven* chip, through $R_1$ and out of the input pin, and Q4 takes it to ground. With the output HIGH the driver is **[[Current sourcing|sourcing]]**: Q3 feeds only the small leakage of a reverse-biased junction.' },
      {
        type: 'text',
        md:
          'Note the lopsidedness: a TTL output sinks 16 mA but sources only 0.4 mA, and a TTL input takes 1.6 mA when LOW but only 40 µA when HIGH. TTL is strong pulling down and weak pulling up — which is why LEDs and relays on TTL outputs are usually connected so that the output sinks their current.\n\n' +
          'Two quick results come straight from these numbers. The **noise margins** say how much noise a signal can pick up between two gates and still be read correctly; the **fan-out** says how many inputs one output can drive.',
      },
      {
        type: 'formula',
        tex: R`NM_H = V_{OH(min)} - V_{IH(min)} \qquad NM_L = V_{IL(max)} - V_{OL(max)}`,
        caption: 'Noise margins: the driver’s worst output against the receiver’s threshold',
        where: [
          ['NM_H', 'HIGH-state [[Noise margin|noise margin]]: how far a HIGH may be pulled down by noise'],
          ['NM_L', 'LOW-state noise margin: how far a LOW may be pushed up'],
          ['V_{OH(min)}, V_{OL(max)}', 'the driver’s guaranteed output levels'],
          ['V_{IH(min)}, V_{IL(max)}', 'the receiver’s input thresholds'],
        ],
      },
      { type: 'figure', svg: ladderFig(), caption: 'The four voltage levels as a ladder: what the output guarantees on the left, what the input accepts on the right, and the two noise margins between them. Standard TTL leaves 0.4 V either way; 74HC, with its thresholds near 30 % and 70 % of the supply and outputs close to the rails, leaves more.' },
      {
        type: 'formula',
        tex: R`N = \min\left( \frac{I_{OH}}{I_{IH}},\; \frac{I_{OL}}{I_{IL}} \right)`,
        caption: 'DC fan-out: the smaller of the two ratios, rounded down to whole inputs',
        where: [
          ['N', 'the [[Fan-out|fan-out]]: how many inputs one output may drive'],
          ['I_{OH}, I_{OL}', 'what the driver can source (HIGH) and sink (LOW)'],
          ['I_{IH}, I_{IL}', 'what one load input draws when HIGH and supplies when LOW'],
        ],
      },
      {
        type: 'text',
        md:
          'For standard TTL driving standard TTL both ratios are 10, so the fan-out is **10**. Older datasheets express loading in **[[Unit load|unit loads]]**: one unit load is one standard 74 input, 40 µA HIGH and 1.6 mA LOW. A 74LS input is 20 µA / 0.4 mA, so it counts as 0.5 UL HIGH and 0.25 UL LOW; a 74LS output (0.4 mA / 8 mA) can drive 10 UL HIGH and 5 UL LOW. Adding up unit loads is the quickest way to check a node that drives inputs of several families.',
      },
      {
        type: 'example',
        title: 'A 74LS output driving mixed loads',
        problem: 'A 74LS00 output already drives two standard 74 inputs. How many 74LS inputs can be added to the same output? Use $I_{OH}$ = 0.4 mA, $I_{OL}$ = 8 mA for the 74LS output; 40 µA / 1.6 mA for a 74 input and 20 µA / 0.4 mA for a 74LS input.',
        figure: { svg: mixedFig(), caption: 'The node of the example: one 74LS output, two standard inputs already on it, and room for some 74LS inputs.' },
        steps: [
          'LOW state: the two standard inputs push $2 \\times 1.6 = 3.2\\text{ mA}$ into the output. That leaves $8 - 3.2 = 4.8\\text{ mA}$, enough for $4.8 / 0.4 = 12$ more 74LS inputs.',
          'HIGH state: the two standard inputs draw $2 \\times 40 = 80\\text{ µA}$, leaving $400 - 80 = 320\\text{ µA}$, enough for $320 / 20 = 16$ more 74LS inputs.',
          'The LOW state is the tighter limit: **12** more 74LS inputs.',
          'In unit loads: the output offers 5 UL in the LOW state; the standard inputs use 2 UL and each 74LS input 0.25 UL, so $(5 - 2) / 0.25 = 12$ — the same answer.',
        ],
        answer: '12 more 74LS inputs (limited by the LOW state).',
        solved: { svg: mixedSolvedFig(), caption: 'The two budgets as bars. Twelve 74LS inputs use up the LOW-state current exactly, while the HIGH state still has 80 µA to spare.' },
      },
      {
        type: 'keys',
        calc: ['8-2*1.6', 'Ans/0.4'],
        title: 'LOW-state budget on the calculator',
        caption: 'Subtract the current of the inputs already connected from $I_{OL}$, then divide by the $I_{IL}$ of one 74LS input (all in mA).',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 74S output ($I_{OH}$ = 1 mA, $I_{OL}$ = 20 mA) drives standard 74 inputs ($I_{IH}$ = 40 µA, $I_{IL}$ = 1.6 mA). What is its DC fan-out?',
          answer: 12,
          tolerance: 0,
          calc: [{ expr: '1e-3/40e-6', label: 'HIGH state' }, { expr: '20/1.6', label: 'LOW state', round: 'down' }],
          explain: 'HIGH: 1 mA / 40 µA = 25. LOW: 20 mA / 1.6 mA = 12.5, so only 12 whole inputs. The smaller number wins: **12**.',
        },
      },
      {
        type: 'sim',
        id: 'logic-fanout-calc',
        params: { driver: 'ls', load: 'std', n: 4 },
        caption: 'Pick any driver and load family. Try 74LS driving 74 (the LOW state limits it to 5), 74HC driving 74LS, and standard TTL driving 74HC — where the HIGH noise margin is negative and no number of loads is safe.',
      },
      { type: 'text', md: '## The 74-series subfamilies' },
      {
        type: 'text',
        md:
          'Standard TTL is slowed down by **saturation**: a saturated transistor is flooded with stored charge that must be removed before it can turn off. The fix was a **[[Schottky diode|Schottky diode]]** from base to collector. It conducts at about 0.3 V, before the collector–base junction can become forward biased, and so diverts the excess base current and keeps the transistor just short of saturation. All the fast TTL subfamilies use these **Schottky transistors**.',
      },
      { type: 'figure', svg: schottkyFig(), caption: 'A Schottky clamp (left) and its symbol (right). The diode holds the collector 0.3 V below the base, so $V_{CE}$ stops at about 0.4 V: the transistor never saturates deeply and switches off quickly.' },
      {
        type: 'text',
        md:
          'With the clamp in place, designers could trade speed for power by choosing resistor values:\n\n' +
          '* **74S** (Schottky): small resistors, very fast, very power-hungry.\n' +
          '* **74LS** (low-power Schottky): resistors about five times larger. About as fast as standard TTL at a fifth of the power — for many years the most-used family.\n' +
          '* **74ALS** and **74AS** (advanced): better processes, faster and lower power than LS and S.\n' +
          '* **74F** (fast): between AS and ALS, popular for bus interfaces.\n\n' +
          'A single figure of merit compares them: the **[[Speed–power product|speed–power product]]**.',
      },
      {
        type: 'formula',
        tex: R`SPP = t_{pd} \cdot P_D`,
        caption: 'Speed–power product (the same quantity as the power–delay product), in joules — usually picojoules',
        where: [
          ['t_{pd}', 'propagation delay of one gate'],
          ['P_D', 'average power of one gate: for TTL, $V_{CC}$ times the average of the HIGH and LOW supply currents, divided by the number of gates in the package'],
          ['SPP', 'energy per switching event: the smaller, the better the family'],
        ],
      },
      {
        type: 'example',
        title: 'Speed–power product of a 74LS00',
        problem: 'A 74LS00 (four NAND gates) draws a typical 0.8 mA from 5 V with all outputs HIGH and 2.4 mA with all outputs LOW. Its typical delay is 9.5 ns. Find the power per gate and the speed–power product.',
        steps: [
          'Average supply current: $(0.8 + 2.4) / 2 = 1.6\\text{ mA}$.',
          'Power of the package: $5\\text{ V} \\times 1.6\\text{ mA} = 8\\text{ mW}$; per gate $8 / 4 = 2\\text{ mW}$.',
          '$SPP = 9.5\\text{ ns} \\times 2\\text{ mW} = 19\\text{ pJ}$.',
        ],
        answer: '2 mW per gate, 19 pJ.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A 74S gate switches in 3 ns and dissipates 19 mW. What is its speed–power product?',
          answer: 57,
          unit: 'pJ',
          tolerance: 0.01,
          calc: '3e-9*19e-3',
          explain: '$3\\text{ ns} \\times 19\\text{ mW} = 57\\text{ pJ}$ — better than standard TTL’s 100 pJ (over three times the speed for about twice the power), but LS (19 pJ) and ALS (under 5 pJ) are better still.',
        },
      },
      { type: 'text', md: '## The CMOS replacements' },
      {
        type: 'text',
        md:
          'By the late 1980s CMOS caught up with TTL in speed and left it far behind in power, and today new designs use CMOS almost exclusively. The CMOS families kept the 74-series part numbers and pinouts, so a 74HC00 is a quad NAND with the same pins as a 7400:\n\n' +
          '* **74HC / 74AC** — CMOS levels (thresholds at about 30 % and 70 % of $V_{CC}$), 2–6 V supply. AC has stronger outputs (24 mA) and is faster.\n' +
          '* **74HCT / 74ACT** — the same chips with input thresholds moved to the TTL values (0.8 V and 2.0 V), so they can be dropped into a TTL design and read a TTL HIGH of 2.4 V correctly. They run from 5 V only.\n' +
          '* **74LVC** — 3.3 V CMOS with **5 V-tolerant inputs** and 24 mA outputs: the usual bridge between 5 V and 3.3 V logic.\n\n' +
          'A CMOS gate draws almost no current while it is idle; its power grows with frequency, $P = (C_{pd} + C_L) V_{CC}^2 f$ (see [Propagation delay, fan-out and noise margins](#lesson-gate-timing)). The table below therefore quotes CMOS power at 1 MHz with a 15 pF load; at 50 MHz the same gate takes 50 times as much.',
      },
      { type: 'figure', svg: freqFig(), caption: 'Power of one gate against how often it switches, from the formula with a 15 pF load. A bipolar gate draws its 2 mW or 10 mW all the time; a 74HC gate starts far below, passes the 74LS level near 2 MHz and the standard 74 level near 11 MHz. Lowering the supply to 3.3 V (74LVC) moves the whole line down.' },
      { type: 'text', md: '## ECL: speed without saturation' },
      {
        type: 'text',
        md:
          '**[[Emitter-coupled logic|Emitter-coupled logic]]** attacks the saturation problem at the root: its transistors never saturate. The heart of the gate is a **differential pair** (as in [the long-tailed pair](#lesson-differential-amplifier)): the input transistors and a reference transistor share one emitter resistor that carries an almost constant current. If any input rises above the reference voltage $V_{BB}$ (about −1.3 V), the current switches to the input side; otherwise it flows through the reference transistor. Two emitter followers give **both** the OR and the NOR output.',
      },
      { type: 'figure', svg: eclFig(), caption: 'An ECL OR/NOR gate (10K style). The logic swing is only about 0.8 V (−0.9 V for HIGH, −1.75 V for LOW) and the supply is −5.2 V with $V_{CC}$ at ground, which keeps supply noise out of the signals.' },
      { type: 'figure', svg: eclSteerFig(), caption: 'Current steering, with one input shown. The same current flows in both states; the input only decides which collector resistor it passes through. That side drops to a LOW, the other side stays HIGH, and no transistor ever saturates.' },
      {
        type: 'compare',
        items: [
          { title: 'ECL strengths', md: '* Fastest bipolar logic: delays of 1–2 ns (10K) and under 1 ns (100K)\n* Constant supply current: no switching spikes\n* Complementary outputs; emitter followers drive 50 Ω transmission lines\n* Outputs may be wired together (wired-OR)' },
          { title: 'ECL weaknesses', md: '* High power: the current flows all the time, 25–40 mW per gate\n* Small swing and small noise margins (about 0.15 V)\n* Negative supply and special levels: interface chips needed to talk to TTL or CMOS\n* Lines must be terminated' },
        ],
      },
      {
        type: 'text',
        md:
          'ECL ran the fastest mainframes and supercomputers of the 1970s and 1980s. Its descendants live on in high-speed interfaces: **PECL** and **LVPECL** are ECL shifted to positive supplies, used for clock distribution and fiber-optic links.\n\n' +
          'Two more bipolar ideas complete the family tree:\n\n' +
          '* **[[BiCMOS]]** combines CMOS logic inside with bipolar transistors at the outputs, for low idle power plus strong, fast drive. It was used for bus drivers (the 74BCT and 74ABT families) and in fast processors and memories.\n' +
          '* **[[Integrated injection logic|Integrated injection logic (I²L)]]** merges the transistors of a gate into a single tiny structure fed by a current “injector”. It packs very densely and runs on tiny currents, so it was used for logic inside analog bipolar chips and early digital watches — but it is slow and cannot drive outside loads.',
      },
      { type: 'text', md: '## Comparing the families' },
      {
        type: 'table',
        caption: 'Typical delay and power per gate, with worst-case noise margins (driving the same family) and output sink current. TTL power is the average of the HIGH and LOW states; CMOS power is at 1 MHz with a 15 pF load (5 V; LVC at 3.3 V). Noise margins are at full rated output current — with light CMOS loads the outputs reach almost to the rails and the margins grow.',
        head: ['Family', 'Supply', '$t_{pd}$', 'Power', 'Speed–power', '$NM_H$ / $NM_L$', '$I_{OL}$'],
        rows: famRows,
      },
      { type: 'figure', svg: mapFig(), caption: 'The table as a map. Left is faster, down is less power, and each dashed line joins points with the same speed–power product. The TTL subfamilies moved toward the lower left over the years; CMOS (at 1 MHz) sits lower still, and ECL buys its speed with power.' },
      {
        type: 'callout',
        kind: 'key',
        title: 'Choosing a family today',
        md: 'For new work, choose CMOS: **HC** or **AC** for general 5 V logic, **HCT/ACT** where the inputs must accept TTL levels, **LVC** (or single-gate “little logic” parts) for 3.3 V systems and 5 V-to-3.3 V bridges. Bipolar TTL survives in repairs of old equipment, and ECL’s descendants in multi-gigahertz clock and data links. The numbers in this lesson still matter whenever old and new parts meet on one board.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'An old board uses 74LS chips. You must replace one 74LS04 with a CMOS part that reads the 74LS outputs correctly and drives the remaining 74LS inputs. Which family?',
          choices: ['74HC04', '74HCT04', '4069UB (4000-series)', '74LVC04 at 3.3 V'],
          answer: 1,
          explain: 'A 74LS HIGH is only guaranteed to reach 2.7 V, below the 3.15 V a 74HC input needs, so **74HCT**, whose thresholds match TTL (0.8 V / 2.0 V), is the safe choice. Its outputs sink 4 mA — enough for ten 74LS inputs. The 4000-series is far slower and has CMOS thresholds; the LVC part would need its own 3.3 V supply.',
        },
      },
      {
        type: 'reveal',
        title: 'Dig deeper: where the 1.6 mA comes from',
        md:
          'With an input at 0.4 V (the worst LOW a TTL output may deliver), Q1’s base is one junction drop higher, about 1.1 V. The current through $R_1$ is then $(5.25 - 1.1)\\text{ V} / 4\\text{ kΩ} \\approx 1.04\\text{ mA}$ at the highest supply. The datasheet’s 1.6 mA adds margin for the resistor’s tolerance (it may be as low as about 2.8 kΩ in the worst case), the supply range and temperature. The 74LS input uses a much larger resistor, which is why its $I_{IL}$ is only 0.4 mA — and why it is easier to drive.',
      },
      {
        type: 'keypoints',
        items: [
          'RTL → DTL → TTL: each step fixed the previous family’s weakness; TTL’s multi-emitter input and totem-pole output made it fast and robust.',
          'A LOW TTL input pushes current (1.6 mA for standard, 0.4 mA for LS) **out** into the driver, which must sink it; an open TTL input acts HIGH but floats at a bad level and picks up noise.',
          'Noise margins: $NM_H = V_{OH(min)} - V_{IH(min)}$ and $NM_L = V_{IL(max)} - V_{OL(max)}$; fan-out is the smaller of $I_{OH}/I_{IH}$ and $I_{OL}/I_{IL}$, in whole inputs.',
          'One unit load is a standard 74 input (40 µA HIGH, 1.6 mA LOW); add unit loads to check outputs driving several families.',
          'Schottky clamps stop saturation: S, LS, ALS, AS and F trade speed and power; the speed–power product $t_{pd} \\cdot P_D$ ranks them.',
          'CMOS replaced TTL: HC/AC (CMOS levels), HCT/ACT (TTL thresholds), LVC (3.3 V, 5 V-tolerant).',
          'ECL never saturates: fastest bipolar logic, constant current, small swing on a negative supply, high power. BiCMOS adds bipolar output drivers to CMOS; I²L is dense, low-power and slow.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Input A of a 7400 NAND gate is left unconnected and input B is held at +5 V. What does the output do?',
        choices: ['It goes LOW, because the open input acts as a HIGH', 'It goes HIGH, because the open input acts as a LOW', 'It oscillates', 'It floats at about 1.5 V'],
        answer: 0,
        explain: 'No current can leave Q1 through an open emitter, so $R_1$’s current turns on Q2 and Q4 exactly as for a HIGH input: the output goes LOW. Relying on this is bad practice — the open pin floats at a bad level and picks up noise.',
      },
      {
        type: 'tf',
        q: 'When a standard TTL input is held LOW, current flows out of the input pin and into the output that drives it.',
        answer: true,
        explain: 'True. $R_1$’s current flows through Q1’s base–emitter junction and out of the pin; the driving output must sink it (up to 1.6 mA per standard input).',
      },
      {
        type: 'numeric',
        q: 'A 74ALS output guarantees $V_{OH(min)}$ = 2.5 V and $V_{OL(max)}$ = 0.5 V. It drives a 74HCT input ($V_{IH(min)}$ = 2.0 V, $V_{IL(max)}$ = 0.8 V). What is the LOW-state noise margin?',
        answer: 0.3,
        unit: 'V',
        tolerance: 0.01,
        calc: '0.8-0.5',
        explain: '$NM_L = V_{IL(max)} - V_{OL(max)} = 0.8 - 0.5 = 0.3\\text{ V}$. (The HIGH margin is $2.5 - 2.0 = 0.5\\text{ V}$.)',
      },
      {
        type: 'numeric',
        q: 'A 74LS output ($I_{OH}$ = 0.4 mA, $I_{OL}$ = 8 mA) drives 74ALS inputs ($I_{IH}$ = 20 µA, $I_{IL}$ = 0.1 mA). What is its DC fan-out?',
        answer: 20,
        tolerance: 0,
        calc: [{ expr: '8/0.1', label: 'LOW state' }, { expr: '0.4e-3/20e-6', label: 'HIGH state', round: 'down' }],
        explain: 'LOW: 8 / 0.1 = 80. HIGH: 0.4 mA / 20 µA = 20. The HIGH state limits it: **20** inputs.',
      },
      {
        type: 'multi',
        q: 'Which statements about ECL are true? (Select all that apply.)',
        choices: [
          'Its transistors never saturate, which is why it is fast',
          'It draws an almost constant supply current',
          'Its logic swing is about 5 V, giving large noise margins',
          'A gate provides both OR and NOR outputs',
          'It uses less power per gate than 74LS',
        ],
        answer: [0, 1, 3],
        explain: 'ECL steers a constant current through a differential pair that never saturates, and its emitter followers deliver OR and NOR. Its swing is only about 0.8 V (noise margins near 0.15 V), and at 25 mW or more per gate it uses far more power than 74LS (2 mW).',
      },
      {
        type: 'order',
        q: 'Put these TTL subfamilies in order of speed–power product, best (smallest) first. Use: 74 — 10 ns, 10 mW; 74S — 3 ns, 19 mW; 74LS — 9.5 ns, 2 mW; 74ALS — 4 ns, 1.2 mW; 74F — 3.5 ns, 4 mW.',
        items: ['74ALS (4.8 pJ)', '74F (14 pJ)', '74LS (19 pJ)', '74S (57 pJ)', '74 standard (100 pJ)'],
        explain: 'Multiply delay by power: ALS 4.8 pJ, F 14 pJ, LS 19 pJ, S 57 pJ, standard 100 pJ.',
      },
      {
        type: 'match',
        q: 'Match each family with its description.',
        pairs: [
          ['74HCT', 'CMOS with TTL input thresholds'],
          ['74LVC', '3.3 V CMOS with 5 V-tolerant inputs'],
          ['74LS', 'Low-power Schottky TTL'],
          ['I²L', 'Dense, low-power, slow bipolar logic fed by an injector'],
        ],
        explain: 'HCT keeps CMOS outputs but reads TTL levels; LVC bridges 3.3 V and 5 V; LS was the classic low-power Schottky TTL; I²L merges the transistors of a gate into one compact structure.',
      },
      {
        type: 'mcq',
        q: 'Why does a TTL totem-pole output need a decoupling capacitor near the chip?',
        choices: [
          'Q3 and Q4 conduct together for a few nanoseconds at every output change, drawing a current spike from the supply',
          'The capacitor sets the gate’s propagation delay',
          'It stops the inputs from floating',
          'TTL outputs oscillate without it',
        ],
        answer: 0,
        explain: 'During each transition both totem-pole transistors are briefly on and a spike of tens of milliamps flows from $V_{CC}$ to ground (limited by $R_3$). A capacitor next to the supply pins delivers it locally, so the spike does not travel along the supply wiring and disturb other chips.',
      },
      { type: 'gen', exercise: 'mixed-load-budget' },
      { type: 'gen', exercise: 'ttl-power-spp' },
    ],
  });
})();
