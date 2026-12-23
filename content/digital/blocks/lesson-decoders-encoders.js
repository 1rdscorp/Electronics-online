/* Combinational building blocks — lesson: Decoders, encoders and seven-segment displays */
(function () {
  'use strict';
  const R = String.raw;

  const F = EL.blocksFigs;
  const S = F.S;
  const C = F.C;

  /* One 3-to-8 decoder symbol with the code 011 applied, with active-high and with active-low outputs. */
  function activeLevelsSvg() {
    const W = 720, H = 318;
    let s = '';
    s += F.title(180, 26, 'Active-high outputs (AND gates)') + F.title(540, 26, 'Active-low outputs (NAND gates)');
    s += F.divider(360, 14, 360, H - 14);
    const code = [0, 1, 1];
    [0, 1].forEach((low) => {
      const x = low ? 446 : 86;
      const b = F.block(x, 46, 124, 250, {
        title: ['3-to-8', 'decoder'], titleY: 196, titleX: x + 52,
        left: [{ n: 'A_2', at: 0.14 }, { n: 'A_1', at: 0.28 }, { n: 'A_0', at: 0.42 }, { n: 'EN', at: 0.86 }],
        right: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ n: 'Y_' + i, at: (i + 0.75) / 8.5, bubble: !!low, color: i === 3 ? C.acc : C.wire, w: i === 3 ? 2.6 : 2, nameColor: i === 3 ? C.acc : undefined })),
      });
      s += b.svg;
      b.L.forEach((p, i) => (s += F.val(p[0] - 10, p[1] + 5, i < 3 ? String(code[i]) : '1', { color: i < 3 ? C.ana : C.ink, size: 15 })));
      b.R.forEach((p, i) => {
        const v = (i === 3) !== !!low ? '1' : '0';
        s += F.val(p[0] + 11, p[1] + 5, v, { color: i === 3 ? C.acc : C.muted, size: 15 });
      });
      const p3 = b.R[3];
      s += S.arrow(p3[0] + 46, p3[1], p3[0] + 24, p3[1], { color: C.acc, width: 1.8, head: 7 });
      s += F.t(p3[0] + 52, p3[1] - 3, low ? 'the only 0' : 'the only 1', { size: 12.5, weight: 700, color: C.acc });
      s += F.note(p3[0] + 52, p3[1] + 13, 'output 3', { size: 12, anchor: 'start' });
      s += F.t(x - 46, 184, 'code', { size: 12.5, anchor: 'middle', color: C.ana }) + F.t(x - 46, 200, '011 = 3', { size: 12.5, weight: 700, anchor: 'middle', color: C.ana });
    });
    return F.fig(W, H, 'A 3-to-8 decoder with the code 011 on its inputs, drawn twice. With active-high outputs only output 3 is 1 and the other seven are 0. With active-low outputs, marked by small circles, only output 3 is 0 and the other seven are 1.', s);
  }

  /* A 3-to-8 decoder built from two 2-to-4 decoders with enables, with the code 110 applied. */
  function decoderTreeSvg() {
    const W = 700, H = 322;
    let s = '';
    const pins = (k, color) => ({
      title: ['2-to-4', 'decoder'], titleY: undefined, color,
      left: [{ n: 'A_1', at: 0.22 }, { n: 'A_0', at: 0.46 }, { n: 'EN', at: 0.8, color: C.ana, nameColor: C.ana }],
      right: [0, 1, 2, 3].map((i) => ({ n: String(i), at: (i + 1) / 5, len: 64, color: k * 4 + i === 6 ? C.acc : C.wire, w: k * 4 + i === 6 ? 2.6 : 2, nameColor: C.muted, size: 13 })),
    });
    const T = F.block(330, 20, 116, 124, pins(0));
    const B = F.block(330, 178, 116, 124, pins(1, C.acc));
    // A1 and A0 to both decoders
    const [t1, t0, te] = T.L, [b1, b0, be] = B.L;
    s += S.wire([[74, t1[1]], t1]) + S.wire([[74, t0[1]], t0]);
    s += S.wire([[250, t1[1]], [250, b1[1]], b1]) + S.wire([[226, t0[1]], [226, b0[1]], b0]);
    s += S.dot(250, t1[1]) + S.dot(226, t0[1]);
    s += F.name(66, t1[1] + 5, 'A_1', { anchor: 'end' }) + F.name(66, t0[1] + 5, 'A_0', { anchor: 'end' });
    s += F.val(92, t1[1] - 7, '1', { color: C.ink }) + F.val(92, t0[1] - 7, '0', { color: C.ink });
    // A2 enables the lower decoder directly and the upper one through an inverter
    const inv = S.gate('not', 158, te[1], { h: 22 });
    s += S.wire([[74, be[1]], be], { color: C.ana }) + S.wire([[126, be[1]], [126, te[1]], inv.ins[0]], { color: C.ana }) + S.wire([inv.out, te], { color: C.ana });
    s += S.dot(126, be[1], { color: C.ana }) + inv.svg;
    s += F.name(66, be[1] + 5, 'A_2', { anchor: 'end', color: C.ana });
    s += F.val(92, be[1] - 7, '1', { color: C.ana }) + F.val(280, be[1] - 7, '1', { color: C.ana }) + F.val(280, te[1] - 7, '0', { color: C.ana });
    s += T.svg + B.svg;
    [T, B].forEach((b, k) => {
      b.R.forEach((p, i) => {
        const n = k * 4 + i;
        const hot = n === 6;
        s += F.name(p[0] + 8, p[1] + 5, 'Y_' + n, { color: hot ? C.acc : C.ink });
        s += F.val(p[0] - 30, p[1] - 6, hot ? '1' : '0', { color: hot ? C.acc : C.muted });
      });
    });
    s += F.note(566, T.y + 54, 'disabled:', { anchor: 'start' }) + F.note(566, T.y + 71, 'all outputs 0', { anchor: 'start' }) + F.note(566, T.y + 88, '(codes 0 to 3)', { anchor: 'start' });
    s += F.t(566, B.y + 54, 'enabled:', { size: 12.5, color: C.acc }) + F.t(566, B.y + 71, 'decodes 10', { size: 12.5, color: C.acc }) + F.t(566, B.y + 88, '(codes 4 to 7)', { size: 12.5, color: C.acc });
    return F.fig(W, H, 'A 3-to-8 decoder built from two 2-to-4 decoders. A1 and A0 go to both decoders; A2 enables the lower decoder directly and the upper one through an inverter. With the code 110 the lower decoder is enabled and its output 2, which is Y6, is the only 1.', s);
  }

  /* The worked example: one 3-to-8 decoder, an OR gate for the primes and one for the multiples of 3. */
  function sharedDecoderSvg() {
    const W = 660, H = 384;
    let s = '';
    const b = F.block(120, 30, 104, 238, {
      title: ['3-to-8', 'decoder'], titleX: 162, titleY: 192,
      left: [{ n: 'A_2', at: 0.14, lab: 'A_2' }, { n: 'A_1', at: 0.28, lab: 'A_1' }, { n: 'A_0', at: 0.42, lab: 'A_0' }, { n: 'EN', at: 0.86 }],
      right: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ n: 'Y_' + i, at: (i + 1) / 9, len: 250 })),
    });
    s += F.val(b.L[3][0] - 10, b.L[3][1] + 5, '1', { color: C.ink, size: 15 });
    s += S.path('M68,' + (b.L[0][1] - 8) + ' H62 V' + (b.L[2][1] + 8) + ' H68', { color: C.muted, width: 1.6 }) + F.note(48, (b.L[0][1] + b.L[2][1]) / 2 + 4.5, 'N', { size: 14 });
    s += b.svg;
    const yOut = b.R.map((p) => p[1]);
    b.R.forEach((p, i) => (s += F.note(p[0] + 8, p[1] + 4.5, 'N = ' + i, { anchor: 'start' })));
    const gP = F.gateDown('or', 318, 282, { n: 4, h: 60, color: C.acc });
    const gT = F.gateDown('or', 412, 282, { n: 3, h: 50, color: C.ana });
    // the inputs of a gate pointing down run right to left: sort them left to right
    const xP = gP.ins.map((p) => p[0]).sort((u, v) => u - v);
    const xT = gT.ins.map((p) => p[0]).sort((u, v) => u - v);
    const yIn = (g, x) => g.ins.find((p) => Math.abs(p[0] - x) < 0.2)[1];
    [2, 3, 5, 7].forEach((n, k) => {
      s += S.wire([[xP[k], yOut[n]], [xP[k], yIn(gP, xP[k])]], { color: C.acc, width: 2.2 }) + S.dot(xP[k], yOut[n], { color: C.acc, r: 4 });
    });
    [0, 3, 6].forEach((n, k) => {
      s += S.wire([[xT[k], yOut[n]], [xT[k], yIn(gT, xT[k])]], { color: C.ana, width: 2.2 }) + S.dot(xT[k], yOut[n], { color: C.ana, r: 4 });
    });
    s += gP.svg + gT.svg;
    s += S.wire([gP.out, [gP.out[0], gP.out[1] + 12]], { color: C.acc, width: 2.4 }) + S.wire([gT.out, [gT.out[0], gT.out[1] + 12]], { color: C.ana, width: 2.4 });
    s += S.fx(gP.out[0], gP.out[1] + 30, 'P', { size: 16, anchor: 'middle', color: C.acc }) + S.fx(gT.out[0], gT.out[1] + 30, 'T', { size: 16, anchor: 'middle', color: C.ana });
    s += F.t(474, 300, 'P: prime', { size: 13, weight: 700, color: C.acc }) + S.fx(474, 322, 'Y_2 + Y_3 + Y_5 + Y_7', { size: 15, color: C.acc });
    s += F.t(474, 348, 'T: multiple of 3', { size: 13, weight: 700, color: C.ana }) + S.fx(474, 370, 'Y_0 + Y_3 + Y_6', { size: 15, color: C.ana });
    return F.fig(W, H, 'A 3-to-8 decoder whose eight output lines run past two OR gates. Dots connect outputs 2, 3, 5 and 7 to the OR gate of P and outputs 0, 3 and 6 to the OR gate of T; output 3 feeds both gates.', s);
  }

  /* The plain binary encoder with two inputs active, and the gates of the priority encoder. */
  function encodersSvg() {
    const W = 740, H = 318;
    let s = '';
    s += F.title(170, 26, 'Binary encoder: two inputs active') + F.title(548, 26, 'Priority encoder: the higher input wins');
    s += F.divider(344, 14, 344, H - 14);
    // left: A1 = I2 + I3, A0 = I1 + I3, with I2 = I1 = 1
    const o1 = S.gate('or', 204, 86, { h: 52 });
    const o0 = S.gate('or', 204, 170, { h: 52 });
    const yI = [o1.ins[0][1], o1.ins[1][1], o0.ins[1][1], 226];
    const val = [0, 1, 1, 0];
    ['I_3', 'I_2', 'I_1', 'I_0'].forEach((n, i) => (s += S.fx(82, yI[i] + 5, n + ' = ' + val[i], { size: 15, anchor: 'end', color: val[i] ? C.acc : C.ink })));
    s += S.wire([[90, yI[0]], o1.ins[0]]) + S.wire([[90, yI[1]], o1.ins[1]], { color: C.acc, width: 2.6 }) + S.wire([[90, yI[2]], o0.ins[1]], { color: C.acc, width: 2.6 });
    s += S.wire([[140, yI[0]], [140, o0.ins[0][1]], o0.ins[0]]) + S.dot(140, yI[0]);
    s += S.wire([[90, yI[3]], [130, yI[3]]]) + F.note(138, yI[3] + 4.5, 'not connected', { anchor: 'start' });
    s += o1.svg + o0.svg;
    s += S.wire([o1.out, [266, o1.out[1]]], { color: C.bad, width: 2.6 }) + S.wire([o0.out, [266, o0.out[1]]], { color: C.bad, width: 2.6 });
    s += S.fx(274, o1.out[1] + 5, 'A_1 = 1', { size: 15, color: C.bad }) + S.fx(274, o0.out[1] + 5, 'A_0 = 1', { size: 15, color: C.bad });
    s += F.t(170, 270, 'inputs 2 and 1 are active, the code says 3', { size: 12.5, weight: 700, anchor: 'middle', color: C.bad });
    s += F.note(170, 290, 'and with no input active it says 0, like input 0');
    // right: A1 = I3 + I2, A0 = I3 + ~I2·I1, V = I3 + I2 + I1 + I0
    const x0 = 400;
    const g1 = S.gate('or', 574, 76, { h: 38 });
    const ga = S.gate('and', 508, 152, { h: 34, inBubbles: [0], bubbleColor: C.ana });
    const g0 = S.gate('or', 592, 142, { h: 40 });
    const gv = S.gate('or', 574, 254, { n: 4, h: 60 });
    const y3 = g1.ins[0][1], y2 = 104, y1 = ga.ins[1][1], yz = gv.ins[3][1];
    s += F.name(x0 - 8, y3 + 5, 'I_3', { anchor: 'end' }) + F.name(x0 - 8, y2 + 5, 'I_2', { anchor: 'end', color: C.ana }) + F.name(x0 - 8, y1 + 5, 'I_1', { anchor: 'end' }) + F.name(x0 - 8, yz + 5, 'I_0', { anchor: 'end' });
    // I3: to A1, A0 and V
    s += S.wire([[x0, y3], g1.ins[0]]) + S.wire([[422, y3], [422, gv.ins[0][1]], gv.ins[0]]) + S.wire([[422, g0.ins[0][1]], g0.ins[0]]);
    s += S.dot(422, y3) + S.dot(422, g0.ins[0][1]);
    // I2: to A1, to the inverting input of the AND gate, and to V
    s += S.wire([[x0, y2], [548, y2], [548, g1.ins[1][1]], g1.ins[1]], { color: C.ana }) + S.wire([[466, y2], [466, gv.ins[1][1]], gv.ins[1]], { color: C.ana }) + S.wire([[466, ga.ins[0][1]], ga.ins[0]], { color: C.ana });
    s += S.dot(466, y2, { color: C.ana }) + S.dot(466, ga.ins[0][1], { color: C.ana });
    // I1: to the AND gate and to V
    s += S.wire([[x0, y1], ga.ins[1]]) + S.wire([[444, y1], [444, gv.ins[2][1]], gv.ins[2]]) + S.dot(444, y1);
    s += S.wire([[x0, yz], gv.ins[3]]);
    s += F.route(ga.out, g0.ins[1], 568);
    s += g1.svg + ga.svg + g0.svg + gv.svg;
    s += S.wire([g1.out, [652, g1.out[1]]]) + S.wire([g0.out, [652, g0.out[1]]]) + S.wire([gv.out, [652, gv.out[1]]]);
    s += S.fx(660, g1.out[1] + 5, 'A_1', { size: 15 }) + S.fx(660, g0.out[1] + 5, 'A_0', { size: 15 }) + S.fx(660, gv.out[1] + 5, 'V', { size: 15 });
    s += F.t(480, 192, 'lets input 1 through only', { size: 12.5, color: C.ana }) + F.t(480, 208, 'while input 2 is 0', { size: 12.5, color: C.ana });
    s += F.note(660, gv.out[1] + 24, 'any input', { size: 12, anchor: 'start' }) + F.note(660, gv.out[1] + 39, 'active', { size: 12, anchor: 'start' });
    return F.fig(W, H, 'Left: a 4-input binary encoder made of two OR gates. With inputs 2 and 1 both active, both outputs are 1, the code for input 3. Right: the gates of a 4-input priority encoder: an AND gate with an inverted input lets input 1 through only while input 2 is 0, and a 4-input OR gate makes the valid output V.', s);
  }

  /* Segment e of the worked example on a Karnaugh map, with the codes 10 to 15 as don't cares. */
  function segmentEMapSvg() {
    const W = 620, H = 304;
    let s = '';
    const ones = [0, 2, 6, 8];
    const k = S.kmap(4, (m) => (ones.includes(m) ? '1' : m >= 10 ? 'X' : '0'), {
      x: 84, y: 64, cs: 50, axis: false, index: false,
      loops: [{ cells: [0, 2, 8, 10], color: C.acc }, { cells: [2, 6, 10, 14], color: C.ana, ins: 10 }],
    });
    s += k.svg;
    // axes: B3B2 down the side, B1B0 along the top (Gray order)
    const gray = ['00', '01', '11', '10'];
    s += S.line(k.x0 - 44, k.y0 - 38, k.x0, k.y0, { color: C.muted, width: 1.2 });
    s += S.fx(k.x0 - 22, k.y0 - 27, 'B_1B_0', { size: 15 }) + S.fx(k.x0 - 34, k.y0 - 4, 'B_3B_2', { size: 15, anchor: 'end' });
    gray.forEach((g, i) => {
      s += S.text(k.x0 + i * k.cs + k.cs / 2, k.y0 - 9, g, { size: 13, mono: true, anchor: 'middle', color: C.muted, raw: true });
      s += S.text(k.x0 - 9, k.y0 + i * k.cs + k.cs / 2 + 4.5, g, { size: 13, mono: true, anchor: 'end', color: C.muted, raw: true });
    });
    s += F.title(k.x0 + 100, 22, 'Segment e');
    const tx = 338;
    s += F.t(tx, 96, 'the four corners', { size: 13, weight: 700, color: C.acc }) + S.fx(tx, 122, '~{B_2}·~{B_0}', { size: 16, color: C.acc });
    s += F.t(tx, 162, 'the column 10', { size: 13, weight: 700, color: C.ana }) + S.fx(tx, 188, 'B_1·~{B_0}', { size: 16, color: C.ana });
    s += S.fx(tx, 236, 'e = ~{B_0}·~{B_2} + ~{B_0}·B_1', { size: 16 });
    s += F.note(tx, 262, 'X = never occurs in BCD (10 to 15):', { anchor: 'start' }) + F.note(tx, 279, 'a group may take it in or leave it out', { anchor: 'start' });
    const d = F.seg7(540, 84, { w: 46, h: 82, on: 'e', color: C.acc });
    s += d.svg + F.t(563, 186, 'segment e', { size: 12.5, anchor: 'middle', color: C.acc });
    return F.fig(W, H, 'Karnaugh map of segment e with the inputs B3 B2 down the side and B1 B0 along the top. The 1s are at the codes 0, 2, 6 and 8, the codes 10 to 15 are don’t cares. One group takes the four corners, the other the column where B1 B0 is 10.', s);
  }

  /* The same three segments driven in a common-cathode and in a common-anode display. */
  function commonSvg() {
    const W = 720, H = 296;
    let s = '';
    s += F.title(180, 26, 'Common cathode: a 1 lights the segment') + F.title(540, 26, 'Common anode: a 0 lights the segment');
    s += F.divider(360, 14, 360, H - 14);
    const rows = [['a', 1], ['b', 0], ['g', 1]];
    const ys = [86, 136, 216];
    [0, 1].forEach((anode) => {
      const x = anode ? 388 : 28;
      s += F.box(x, 56, 78, 190, { rx: 5 });
      s += S.text(x + 30, 147, 'decoder', { size: 12.5, weight: 700, anchor: 'middle' }) + S.text(x + 30, 163, '/ driver', { size: 12.5, weight: 700, anchor: 'middle' });
      const xc = x + 268; // the common line
      rows.forEach(([n, lit], i) => {
        const y = ys[i];
        const level = anode ? (lit ? 0 : 1) : lit;
        const col = lit ? C.ana : C.wire;
        s += S.text(x + 70, y + 4.5, n, { size: 13.5, weight: 700, anchor: 'end', raw: true });
        s += S.wire([[x + 78, y], [x + 108, y]], { color: col }) + F.res(x + 108, y, x + 164, y, { color: col });
        s += F.led(x + 164, xc, y, { lit: !!lit, rev: !!anode, color: col });
        s += F.val(x + 93, y - 8, String(level), { color: lit ? C.ana : C.muted });
        if (lit) s += anode ? S.arrow(x + 252, y + 16, x + 226, y + 16, { color: C.ana, width: 1.8, head: 7 }) : S.arrow(x + 172, y + 16, x + 198, y + 16, { color: C.ana, width: 1.8, head: 7 });
      });
      s += S.text(x + 136, 181, '⋮', { size: 18, weight: 700, anchor: 'middle', color: C.muted, raw: true });
      if (anode) {
        s += S.wire([[xc, ys[2]], [xc, 62]]) + F.vcc(xc, 62, '+5 V');
        s += F.note(x + 150, 274, 'the driver sinks the current of a lit segment');
      } else {
        s += S.wire([[xc, ys[0]], [xc, 246]]) + F.gnd(xc, 246);
        s += F.note(x + 150, 274, 'the driver sources the current of a lit segment');
      }
      s += S.dot(xc, ys[1]) + (anode ? S.dot(xc, ys[0]) : S.dot(xc, ys[2]));
    });
    return F.fig(W, H, 'Three of the seven segment LEDs, each with its resistor, in two kinds of display. Common cathode: all cathodes go to ground and a driver output at 1 lights its segment. Common anode: all anodes go to the +5 V supply and a driver output at 0 lights its segment. In both drawings segments a and g are lit and b is dark.', s);
  }

  /* The digits 6 and 9 as the segment table draws them and as the 7447 and 4511 draw them. */
  function tailsSvg() {
    const W = 600, H = 206;
    let s = '';
    const item = (x, on, mark, l1, l2) => {
      const d = F.seg7(x, 44, { w: 50, h: 90, t: 9, on, mark, off: C.line });
      s += d.svg + F.note(x + 25, 160, l1, { size: 12.5 }) + F.note(x + 25, 177, l2, { size: 12.5 });
    };
    s += F.title(150, 24, 'The digit 6') + F.title(450, 24, 'The digit 9');
    s += F.divider(300, 14, 300, H - 14);
    item(70, 'acdefg', 'a', 'with its tail', 'a c d e f g');
    item(180, 'cdefg', 'a', '7447 and 4511:', 'segment a dark');
    item(370, 'abcdfg', 'd', 'with its tail', 'a b c d f g');
    item(480, 'abcfg', 'd', '7447 and 4511:', 'segment d dark');
    s += F.t(150, 198, 'segment a makes the difference', { size: 12.5, anchor: 'middle', color: C.acc }) + F.t(450, 198, 'segment d makes the difference', { size: 12.5, anchor: 'middle', color: C.acc });
    return F.fig(W, H, 'The digit 6 drawn with segment a lit and, as the 7447 and 4511 draw it, with segment a dark; the digit 9 drawn with segment d lit and, as those chips draw it, with segment d dark.', s);
  }

  EL.lesson({
    id: 'decoders-encoders',
    subcategory: 'combinational',
    title: 'Decoders, encoders and seven-segment displays',
    summary: 'Turning a binary code into one active line and back again: n-to-2ⁿ decoders with enable, decoder trees, building logic from decoders, binary and priority encoders, and BCD-to-seven-segment decoding.',
    level: 'beginner',
    minutes: 40,
    objectives: [
      'Explain what an n-to-2ⁿ decoder does and write its output expressions, including the enable input',
      'Read decoders with active-low outputs',
      'Build a larger decoder from smaller ones with enables (a decoder tree)',
      'Implement logic functions with a decoder and OR gates',
      'Describe binary and priority encoders and the role of the valid output',
      'Work out which segments a BCD-to-seven-segment decoder lights for each digit',
    ],
    references: [
      { book: 'brown', where: 'Chapter 4, sections 4.2 Decoders, 4.3 Encoders and 4.4 Code Converters' },
      { book: 'mano', where: 'Chapter 3, sections 3-5 Decoding and 3-6 Encoding' },
      { book: 'hwang', where: 'Chapter 4, sections 4.7 Decoder and 4.8 Encoder' },
      { book: 'merrick', where: 'Chapter 8, Using the Seven-Segment Display (memory game project)' },
      { book: 'kleitz', where: 'Chapter 8, sections 8-3 Decoding and 8-5 Encoding; Chapter 12, section 12-6 Seven-Segment LED Display Decoders: The 7447 IC and VHDL Description' },
      { book: 'maini', where: 'Chapter 8, sections 8.2 Encoders and 8.3 Demultiplexers and Decoders; Chapter 2, section 2.5 Seven-segment Display Code' },
      { book: 'sarkar', where: 'Chapter 1, sections 1.31 Decoder: Definition and Applications, 1.32 Seven Segment LED Display, 1.33 Decoder Driver IC and Its Application and 1.34 Encoder' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.3.2 Demultiplexers (Data Distributors) and Decoders, 12.3.3 Encoders and Code Converters)' },
    ],
    tags: ['decoder', 'encoder', 'priority encoder', 'seven-segment', 'BCD', 'enable', 'one-hot', 'decoder/driver', '7447', '4511'],
    blocks: [
      {
        type: 'text',
        md:
          'A hotel has numbered rooms, and the front desk has one switch per room. To ring a room you could run one wire per room from the desk — or you could send the room *number* down a few wires and let a box at the corridor work out which single bell to ring. That box is a [[Decoder|decoder]]: it takes an $n$-bit binary code and activates **exactly one** of its $2^{n}$ outputs, the one whose number matches the code.\n\n' +
          'An [[Encoder|encoder]] does the reverse: it looks at many lines, one of which is active, and outputs the number of that line. Decoders and encoders translate between the compact *binary* form of a number and the *one line per value* form (often called **one-hot**) that switches, lamps and memory chips need.',
      },
      { type: 'text', md: '## The 2-to-4 decoder' },
      {
        type: 'text',
        md: R`With inputs $A_1 A_0$ there are four codes, so four outputs $Y_0 \ldots Y_3$. Each output is one AND gate that recognizes one code — in other words, each output is one **minterm** of the inputs. An extra **enable** input $EN$ goes into every AND gate: when $EN = 0$ all outputs are 0, whatever the code. Enables let several decoders share the same address lines, as you will see below.`,
      },
      {
        type: 'formula',
        tex: R`Y_i = EN \cdot m_i`,
        caption: R`2-to-4 decoder with enable: one AND gate per output. For example $Y_0 = EN\,\overline{A_1}\,\overline{A_0}$, $Y_1 = EN\,\overline{A_1}\,A_0$, $Y_2 = EN\,A_1\,\overline{A_0}$ and $Y_3 = EN\,A_1\,A_0$.`,
        where: [['m_i', R`minterm number $i$ of the inputs, e.g. $m_2 = A_1\,\overline{A_0}$`], ['EN', 'enable input: 0 forces every output to 0']],
      },
      {
        type: 'table',
        caption: 'Truth table of a 2-to-4 decoder with enable (X = don’t care)',
        head: ['EN', '$A_1$', '$A_0$', '$Y_3$', '$Y_2$', '$Y_1$', '$Y_0$'],
        rows: [
          ['0', 'X', 'X', '0', '0', '0', '0'],
          ['1', '0', '0', '0', '0', '0', '**1**'],
          ['1', '0', '1', '0', '0', '**1**', '0'],
          ['1', '1', '0', '0', '**1**', '0', '0'],
          ['1', '1', '1', '**1**', '0', '0', '0'],
        ],
      },
      {
        type: 'sim',
        id: 'decoder-7seg',
        params: { view: 'dec' },
        caption: 'Change A₁, A₀ and EN and follow the signals into the AND gates — only one gate sees all its inputs at 1. Switch on *Active-low* to replace the AND gates by NAND gates: now the selected output is the one that goes to 0.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Active-low outputs',
        md: R`Many decoder chips use NAND gates, so the selected output is **0** and all others are **1**. Such outputs are written with a bar, $\overline{Y_2}$, or a small circle on the symbol. The reason is practical: chip-select inputs of memories and peripherals are usually active-low too, and an LED wired from the supply to the output lights when the output goes low.`,
      },
      {
        type: 'figure',
        svg: activeLevelsSvg(),
        caption: 'The same code, 011, on a decoder of each kind. Read an active-low decoder by looking for the single 0; the small circles on the symbol are the reminder.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 3-to-8 decoder with **active-low** outputs is enabled and its inputs are $A_2A_1A_0 = 101$. What do the outputs show?',
          choices: ['$Y_5 = 1$, all others 0', '$Y_5 = 0$, all others 1', '$Y_2 = 0$, all others 1', 'All outputs 1'],
          answer: 1,
          explain: '101₂ = 5, so output 5 is selected. With active-low outputs the selected line is the one at **0**; the other seven stay at 1.',
        },
      },
      { type: 'text', md: '## Bigger decoders from smaller ones' },
      {
        type: 'text',
        md:
          'The enable input makes decoders easy to combine. For a 3-to-8 decoder, feed $A_1A_0$ to two 2-to-4 decoders and use the top bit $A_2$ to enable one of them: $A_2$ directly enables the decoder for outputs 4–7, and $\\overline{A_2}$ enables the one for outputs 0–3.\n\n' +
          'For a 4-to-16 decoder, use a **decoder tree**: one 2-to-4 decoder decodes the high bits $A_3A_2$, and each of its four outputs enables one of four 2-to-4 decoders that decode $A_1A_0$ — five small decoders in total. Memory systems use exactly this idea: the high address bits pick a chip, the low bits pick a location inside it.',
      },
      {
        type: 'figure',
        svg: decoderTreeSvg(),
        caption: 'A 3-to-8 decoder from two 2-to-4 decoders, with the code 110 applied. $A_1A_0$ go to both; the most significant bit $A_2$ enables the lower decoder directly and the upper one through an inverter, so exactly one of the eight outputs can be active (here $Y_6$).',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'On a circuit board: the 74HC138',
        md: 'The usual 3-to-8 decoder chip is the 74HC138. Its outputs are active-low, and it has **three** enable inputs, two active-low and one active-high, that must all be active together. They are there for exactly this kind of combining: for a 4-to-16 decoder, connect $A_3$ to an active-low enable of the chip for outputs 0–7 and to the active-high enable of the chip for outputs 8–15, and no inverter is needed. The 74HC139 holds two separate 2-to-4 decoders; the 74HC154 is a complete 4-to-16 decoder.',
      },
      { type: 'text', md: '## Logic functions from a decoder' },
      {
        type: 'text',
        md: 'Because the outputs of an $n$-to-$2^{n}$ decoder are all the minterms of its inputs, **any** function of those $n$ variables is just an OR of some decoder outputs — read the 1s of the [[Truth table|truth table]] and connect those outputs to an OR gate. One decoder can serve several functions at once, each with its own OR gate.',
      },
      {
        type: 'example',
        title: 'Two detectors sharing one decoder',
        problem: 'A 3-bit number $N = A_2A_1A_0$ (0 to 7) is given. Build an output $P$ that is 1 when $N$ is a prime number and an output $T$ that is 1 when $N$ is a multiple of 3 (count 0 as a multiple), using one 3-to-8 decoder and OR gates.',
        steps: [
          'Feed $A_2A_1A_0$ to the decoder (enable tied to 1). Output $Y_k$ is 1 exactly when $N = k$.',
          'Primes up to 7 are 2, 3, 5 and 7, so $P$ must be 1 for those values: $P = Y_2 + Y_3 + Y_5 + Y_7$ — a 4-input OR gate.',
          'Multiples of 3 up to 7 are 0, 3 and 6: $T = Y_0 + Y_3 + Y_6$ — a 3-input OR gate.',
          'Output $Y_3$ feeds both OR gates: the decoder is shared, so the second function costs only one more OR gate.',
        ],
        answer: '$P = Y_2 + Y_3 + Y_5 + Y_7$ and $T = Y_0 + Y_3 + Y_6$. (If the decoder has active-low outputs, use NAND gates instead of OR gates: by De Morgan, a NAND of the inverted minterms equals the OR of the minterms.)',
        solved: {
          svg: sharedDecoderSvg(),
          caption: 'Each decoder output is one value of N. A dot wires an output to an OR gate; $Y_3$ carries two dots because 3 is both a prime and a multiple of 3.',
        },
      },
      { type: 'text', md: '## Encoders and priority encoders' },
      {
        type: 'text',
        md: R`A **binary encoder** has $2^{n}$ inputs and $n$ outputs. If input $I_k$ is the one that is active, the output is the number $k$ in binary. For four inputs: $A_1 = I_2 + I_3$ (inputs 2 and 3 have a 1 in the high bit) and $A_0 = I_1 + I_3$. This simple circuit has two weaknesses: when **no** input is active the output is 00 — the same as when $I_0$ is active — and when **two** inputs are active at once it outputs nonsense (with $I_1$ and $I_2$ active it gives 11).`,
      },
      {
        type: 'text',
        md: R`A [[Priority encoder|priority encoder]] fixes both. When several inputs are active it reports the one with the **highest priority** (here: the highest number) and ignores the rest, and it has an extra **valid** output $V$ that is 1 only when at least one input is active. Priority encoders are used for keyboards (which key is pressed?) and for interrupt controllers (which device needs the processor most urgently?). As a chip, the 74HC148 is an 8-input priority encoder with active-low inputs and outputs and extra enable pins for cascading two of them; the 74HC147 encodes the nine keys 1–9 of a decimal keypad into a BCD digit.`,
      },
      {
        type: 'figure',
        svg: encodersSvg(),
        caption: 'Left: the plain encoder is just two OR gates, and two active inputs merge into a wrong code. Right: the priority encoder adds one AND gate with an inverted input, so that input 1 cannot reach $A_0$ while input 2 is active, and a valid output V.',
      },
      {
        type: 'table',
        caption: '4-input priority encoder; input 3 has the highest priority (X = don’t care)',
        head: ['$I_3$', '$I_2$', '$I_1$', '$I_0$', '$A_1$', '$A_0$', '$V$'],
        rows: [
          ['0', '0', '0', '0', 'X', 'X', '0'],
          ['0', '0', '0', '1', '0', '0', '1'],
          ['0', '0', '1', 'X', '0', '1', '1'],
          ['0', '1', 'X', 'X', '1', '0', '1'],
          ['1', 'X', 'X', 'X', '1', '1', '1'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The inputs of the priority encoder above are $I_3I_2I_1I_0 = 0110$. What are $A_1A_0$ and $V$?',
          choices: ['$A_1A_0 = 10$, $V = 1$', '$A_1A_0 = 01$, $V = 1$', '$A_1A_0 = 11$, $V = 1$', '$A_1A_0 = 00$, $V = 0$'],
          answer: 0,
          explain: 'Inputs 2 and 1 are both active. Input 2 has the higher priority, so the output is 2 = **10**, and V = 1 because at least one input is active.',
        },
      },
      { type: 'text', md: '## BCD to seven-segment' },
      {
        type: 'text',
        md:
          'A [[Seven-segment display|seven-segment display]] shows a digit with seven bar-shaped LEDs named **a** to **g**, clockwise from the top, with **g** in the middle. A **BCD-to-seven-segment decoder** converts a 4-bit BCD digit (0000 to 1001) into the seven segment signals. Unlike a plain decoder, several outputs are active at once — it is better called a *code converter*, but the name decoder has stuck.\n\n' +
          'Each segment output is its own function of four variables. The six codes 1010 to 1111 never occur in BCD, so they are *don’t cares* when the segment logic is simplified (or the decoder blanks the display for them, as the simulator does).',
      },
      {
        type: 'sim',
        id: 'decoder-7seg',
        params: { view: 'seg' },
        caption: 'Set the BCD input bits (or use +1 / automatic counting). The segment table highlights the row for the current digit; codes 10–15 are not valid BCD.',
      },
      {
        type: 'table',
        caption: 'Segments lit for each decimal digit (1 = on)',
        head: ['Digit', 'BCD', 'a', 'b', 'c', 'd', 'e', 'f', 'g'],
        rows: [
          ['0', '0000', '1', '1', '1', '1', '1', '1', '0'],
          ['1', '0001', '0', '1', '1', '0', '0', '0', '0'],
          ['2', '0010', '1', '1', '0', '1', '1', '0', '1'],
          ['3', '0011', '1', '1', '1', '1', '0', '0', '1'],
          ['4', '0100', '0', '1', '1', '0', '0', '1', '1'],
          ['5', '0101', '1', '0', '1', '1', '0', '1', '1'],
          ['6', '0110', '1', '0', '1', '1', '1', '1', '1'],
          ['7', '0111', '1', '1', '1', '0', '0', '0', '0'],
          ['8', '1000', '1', '1', '1', '1', '1', '1', '1'],
          ['9', '1001', '1', '1', '1', '1', '0', '1', '1'],
        ],
      },
      {
        type: 'example',
        title: 'The logic for segment e',
        problem: 'Find a simple expression for segment **e** (bottom left) of a BCD-to-seven-segment decoder with inputs $B_3B_2B_1B_0$.',
        steps: [
          'From the table, segment e is lit for the digits 0, 2, 6 and 8 only.',
          R`All four are even, and every odd digit leaves e dark — so e needs $B_0 = 0$: a factor $\overline{B_0}$.`,
          'Among the even digits 0, 2, 4, 6, 8, only **4** (0100) leaves e dark. Digit 4 is the only one with $B_2 = 1$ and $B_1 = 0$.',
          R`So for even codes, e is 1 unless $B_2\overline{B_1}$: e $= \overline{B_0}\,(\overline{B_2} + B_1)$. The unused codes 10, 12 and 14 also come out lit or dark by this formula — that is fine, they are don’t cares.`,
          'Check digit 6 (0110): $B_0 = 0$ and $B_1 = 1$ → e = 1 ✓. Digit 4 (0100): $B_2 = 1$, $B_1 = 0$ → e = 0 ✓.',
        ],
        answer: R`$e = \overline{B_0}\,(\overline{B_2} + B_1) = \overline{B_0}\,\overline{B_2} + \overline{B_0}\,B_1$`,
        solved: {
          svg: segmentEMapSvg(),
          caption: 'The same result on a Karnaugh map. The don’t cares at 10 and 14 let both groups grow to four cells, which is why each term needs only two variables.',
        },
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Common cathode or common anode?',
        md: 'In a **common-cathode** display all LED cathodes are tied to ground, so a segment lights when its driver outputs **1** (active-high). In a **common-anode** display the anodes go to the supply and a segment lights when its driver pulls it to **0** (active-low). The FPGA boards used in many courses have common-anode displays, so the segment signals are simply inverted.',
      },
      {
        type: 'figure',
        svg: commonSvg(),
        caption: 'The same three segments (a and g lit, b dark) in both kinds of display. The LEDs are turned around and the common line moves from ground to the supply, so the driver outputs are inverted.',
      },
      { type: 'text', md: '## Decoder/driver chips for real displays' },
      {
        type: 'text',
        md:
          'A gate output can rarely supply the 10–20 mA a segment needs, so real displays are usually fed by a **[[Decoder/driver|decoder/driver]]**: a BCD-to-seven-segment decoder whose outputs are strong enough to light the LEDs through their resistors (one resistor per segment). The two classic types match the two kinds of display:',
      },
      {
        type: 'table',
        caption: 'Two classic BCD-to-seven-segment decoder/drivers',
        head: ['', '7447 / 74LS47 style', '4511 style (CMOS)'],
        rows: [
          ['Suits', 'common-anode displays', 'common-cathode displays'],
          ['Outputs', 'active-low, open-collector: they sink the segment current', 'active-high: they source the segment current'],
          ['Inputs 1010–1111', 'odd-looking symbols', 'display blanked'],
          ['Extras', 'lamp test; ripple-blanking input and output to blank leading zeros', 'lamp test; blanking; a latch that holds the digit while the input changes'],
          ['6 and 9', 'drawn without tails', 'drawn without tails'],
        ],
      },
      {
        type: 'text',
        md: 'The last row is worth knowing before you think a chip is faulty: both chips leave segment **a** dark in the 6 and segment **d** dark in the 9, so these digits appear without the “tails” that the segment table above (and the simulator) draws. The 74LS247 is a 7447 that adds the tails.\n\n' +
          'Ripple blanking chains a row of digits: a digit that shows 0 while its ripple-blanking input is active stays dark and passes the signal to the next digit, so 0042 shows as 42. Multiplexed displays, LED matrices and LCDs, with their own driver chips, are in [LED, seven-segment and LCD displays](#lesson-displays).',
      },
      {
        type: 'figure',
        svg: tailsSvg(),
        caption: 'The 6 and the 9 with and without their tails. Both forms are in use; a display that shows the right-hand form of each pair is not faulty.',
      },
      {
        type: 'keypoints',
        items: [
          'An $n$-to-$2^{n}$ decoder activates exactly one output: the one whose number is on the inputs. Each output is a minterm of the inputs.',
          'The enable input switches all outputs off; enables let small decoders be combined into larger ones (decoder trees).',
          'Active-low decoders (NAND gates) mark the selected output with a 0.',
          'Any function of $n$ variables = OR of the decoder outputs for its minterms; one decoder can serve many functions.',
          'A binary encoder outputs the number of the active input; a priority encoder reports the highest-priority active input and has a valid output $V$.',
          'A BCD-to-seven-segment decoder is a code converter: each segment a–g is a separate function of the four BCD bits, with 1010–1111 as don’t cares.',
          'Decoder/drivers light the segments directly: 7447-style chips have active-low open-collector outputs for common-anode displays, 4511-style chips active-high outputs and a latch for common-cathode ones.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'How many outputs does a decoder with 6 input lines have?',
        answer: 64,
        placeholder: 'a whole number',
        tolerance: 0,
        calc: '2^6',
        explain: 'An n-to-2ⁿ decoder with n = 6 has 2⁶ = **64** outputs, one for each input code.',
      },
      {
        type: 'mcq',
        q: 'An enabled 2-to-4 decoder with **active-low** outputs has $A_1A_0 = 01$. What is $\\overline{Y_3}\\,\\overline{Y_2}\\,\\overline{Y_1}\\,\\overline{Y_0}$?',
        choices: ['1101', '0010', '1110', '1011'],
        answer: 0,
        explain: 'Code 01 selects output 1. Active-low: output 1 is 0 and the others are 1, so reading Y₃ to Y₀: **1101**.',
      },
      {
        type: 'tf',
        q: 'A simple (non-priority) binary encoder gives a meaningful output when two of its inputs are active at the same time.',
        answer: false,
        explain: 'The simple encoder ORs the inputs bit by bit, so two active inputs produce a mixture of both codes (inputs 1 and 2 give 11). A priority encoder is needed when several inputs can be active.',
      },
      {
        type: 'mcq',
        q: 'A 4-input priority encoder (input 3 highest) sees $I_3I_2I_1I_0 = 0101$. What is its output $A_1A_0$?',
        choices: ['10', '01', '00', '11'],
        answer: 0,
        explain: 'Inputs 2 and 0 are active; input 2 has the higher priority, so the output is 2 = **10** (and V = 1).',
      },
      {
        type: 'numeric',
        q: 'How many 2-to-4 decoders with enable inputs are needed to build a 4-to-16 decoder as a decoder tree?',
        answer: 5,
        placeholder: 'a whole number',
        tolerance: 0,
        calc: '1+16/4',
        explain: 'One decoder for the two high address bits, whose four outputs enable four decoders for the two low bits: 1 + 4 = **5**.',
      },
      {
        type: 'multi',
        q: 'Which segments are lit when a seven-segment display shows the digit **7**? Select all that apply.',
        choices: ['a', 'b', 'c', 'd', 'f', 'g'],
        answer: [0, 1, 2],
        explain: 'A 7 is the top bar a plus the two right-hand bars b and c. (Some displays also light f for a “hooked” 7, but the standard pattern is a, b, c.)',
      },
      {
        type: 'text',
        q: 'Which segment (one letter) is lit for the digit 8 but **not** for the digit 0?',
        answer: ['g', 'segment g'],
        explain: '0 lights a, b, c, d, e, f; 8 lights all seven. The extra one is the middle bar **g**.',
      },
      {
        type: 'match',
        q: 'Match each block with what it does.',
        pairs: [
          ['Decoder', 'binary code in, one active output line'],
          ['Encoder', 'one active input line in, its number out'],
          ['Priority encoder', 'reports the highest-ranked active input'],
          ['BCD-to-7-segment decoder', 'turns a decimal digit into bar patterns'],
        ],
        explain: 'Decoders and encoders are inverses of each other; the priority encoder adds a rule for several active inputs; the seven-segment decoder is a code converter with several active outputs.',
      },
      {
        type: 'mcq',
        q: 'A full adder’s carry output is 1 for the input combinations 3, 5, 6 and 7. How can it be built from a 3-to-8 decoder?',
        choices: [
          'OR together decoder outputs $Y_3$, $Y_5$, $Y_6$ and $Y_7$',
          'AND together decoder outputs $Y_3$, $Y_5$, $Y_6$ and $Y_7$',
          'OR together decoder outputs $Y_0$, $Y_1$, $Y_2$ and $Y_4$',
          'It cannot — decoders only work for single-output functions',
        ],
        answer: 0,
        explain: 'Each decoder output is one minterm. A function is the OR of its minterms, so Cout = Y₃ + Y₅ + Y₆ + Y₇. (Only one decoder output is 1 at a time, so an AND of several outputs would always be 0.)',
      },
      { type: 'gen', exercise: 'decoder-active-output' },
    ],
  });
})();
