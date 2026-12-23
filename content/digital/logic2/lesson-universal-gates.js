/* Digital → Logic gates & Boolean algebra — lesson: NAND/NOR logic and XOR circuits */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.dlogic.svg;
  const F = EL.logic2Kit.fig;
  const C = F.C;
  const HOT = C.bad; // the longest path of a drawing

  /** A NAND or NOR used as an inverter: both inputs tied to one wire that starts at (x - 30, y). Returns {svg, in, out}. */
  function tied(type, x, y, h) {
    const g = S.gate(type, x, y, { h: h || 34 });
    const xj = x - 13;
    let s = S.wire([[x - 30, y], [xj, y]]) + S.wire([g.ins[0], [xj, g.ins[0][1]], [xj, g.ins[1][1]], g.ins[1]]) + S.dot(xj, y) + g.svg;
    return { svg: s, in: [x - 30, y], out: g.out, w: g.w };
  }

  /* NOT, AND and OR built from NAND gates only, and NOT, OR and AND from NOR gates only. */
  function fromNandNorFig() {
    const W = 740;
    const H = 318;
    let s = S.open(W, H, 'Top row, NAND gates only: a NAND with its inputs tied is an inverter; a NAND followed by a NAND inverter is an AND; two NAND inverters followed by a NAND make an OR. Bottom row, NOR gates only: a NOR with its inputs tied is an inverter; a NOR followed by a NOR inverter is an OR; two NOR inverters followed by a NOR make an AND.');
    const row = (y, type, names) => {
      const big = type.toUpperCase();
      // NOT
      s += F.title(94, y - 52, names[0] + ' = 1 ' + big);
      const n = tied(type, 72, y, 36);
      s += S.fx(n.in[0] - 6, y + 5, 'A', { anchor: 'end' }) + n.svg + S.wire([n.out, [n.out[0] + 22, y]]) + S.fx(n.out[0] + 28, y + 5, '~A');
      // gate + inverter
      s += F.title(306, y - 52, names[1] + ' = 2 ' + big + 's');
      const g = S.gateIO(type, 222, y, { h: 36, ins: ['A', 'B'], lead: 20, out: null });
      const v = tied(type, g.out[0] + 60, y, 36);
      s += g.svg + S.wire([g.out, v.in]) + v.svg + S.wire([v.out, [v.out[0] + 22, y]]) + S.fx(v.out[0] + 28, y + 5, type === 'nand' ? 'A·B' : 'A + B');
      s += S.fx((g.out[0] + v.in[0]) / 2 + 2, y - 9, type === 'nand' ? '~{A·B}' : '~{A + B}', { size: 13, anchor: 'middle', color: C.muted });
      // two inverters + gate
      s += F.title(588, y - 52, names[2] + ' = 3 ' + big + 's');
      const a = tied(type, 506, y - 25, 30);
      const b = tied(type, 506, y + 25, 30);
      const o = S.gateIO(type, 606, y, { h: 40, ins: [null, null], outLead: 22, out: type === 'nand' ? 'A + B' : 'A·B' });
      s += S.fx(a.in[0] - 6, y - 20, 'A', { anchor: 'end' }) + S.fx(b.in[0] - 6, y + 30, 'B', { anchor: 'end' });
      s += a.svg + b.svg + F.route(a.out, o.ins[0], 582) + F.route(b.out, o.ins[1], 582) + o.svg;
      s += S.fx(a.out[0] + 6, y - 32, '~A', { size: 13, color: C.muted }) + S.fx(b.out[0] + 6, y + 44, '~B', { size: 13, color: C.muted });
    };
    s += S.text(14, 26, 'NAND gates only', { size: 13.5, weight: 700, color: C.acc });
    row(102, 'nand', ['NOT', 'AND', 'OR']);
    s += F.divider(14, 164, W - 14, 164);
    s += S.text(14, 188, 'NOR gates only', { size: 13.5, weight: 700, color: C.acc });
    row(262, 'nor', ['NOT', 'OR', 'AND']);
    return s + S.close();
  }

  /* The two facts behind bubble pushing. */
  function rulesFig() {
    const W = 720;
    const H = 232;
    let s = S.open(W, H, 'The two facts behind bubble pushing. First, De Morgan: a NAND gate is the same as an OR gate with a bubble on each input, and a NOR gate is the same as an AND gate with a bubble on each input. Second: a bubble at each end of one wire cancels, so an AND gate with an output bubble driving a bubbled input equals the same two gates without the bubbles.');
    s += F.title(190, 24, '1. A bubble moves through a gate and changes its shape');
    const pair = (y, left, right) => {
      const gl = S.gateIO(left, 62, y, { h: 38, ins: ['A', 'B'], lead: 22, outLead: 22, bubbleColor: C.acc });
      const gr = S.gateIO(right, 252, y, { h: 38, ins: ['A', 'B'], lead: 22, outLead: 22, inBubbles: true, bubbleColor: C.acc });
      s += gl.svg + gr.svg + S.text(180, y + 8, '=', { size: 24, weight: 600, anchor: 'middle', color: C.acc });
    };
    pair(82, 'nand', 'or');
    pair(166, 'nor', 'and');
    s += F.note(90, 124, 'NAND', { weight: 500 }) + F.note(284, 124, 'OR, inputs inverted', { weight: 500 });
    s += F.note(90, 208, 'NOR', { weight: 500 }) + F.note(284, 208, 'AND, inputs inverted', { weight: 500 });
    s += F.divider(392, 14, 392, H - 14);
    s += F.title(556, 24, '2. Two bubbles on one wire cancel');
    const chain = (y, bub) => {
      const a = S.gateIO(bub ? 'nand' : 'and', 444, y, { h: 34, ins: ['', ''], lead: 16, out: null, bubbleColor: C.acc });
      const b = S.gateIO('or', 584, y + 9, { h: 36, ins: [null, ''], lead: 16, outLead: 20, inBubbles: bub ? [0] : null, bubbleColor: C.acc });
      s += a.svg + S.wire([a.out, b.ins[0]], bub ? { color: C.acc, width: 2.4 } : {}) + b.svg;
    };
    chain(78, true);
    s += S.text(556, 132, '=', { size: 24, weight: 600, anchor: 'middle', color: C.acc });
    chain(172, false);
    return s + S.close();
  }

  /* F = AB + CD in three steps: AND–OR, bubble pairs added, NAND–NAND. */
  function bubbleFig() {
    const PW = 244;
    const W = 3 * PW + 8;
    const H = 232;
    let s = S.open(W, H, 'Converting the AND-OR circuit for F = AB + CD into a NAND-NAND circuit. Step 1: two AND gates feed an OR gate. Step 2: a bubble is added at each AND output and at the matching OR input; each pair cancels. Step 3: every gate is now read as a NAND: three NAND gates in two levels.');
    const titles = ['1. AND–OR', '2. Add a bubble pair to each wire', '3. Read every gate as a NAND'];
    for (let p = 0; p < 3; p++) {
      const ox = 4 + p * PW;
      const t1 = p === 0 ? 'and' : 'nand';
      const o1 = { h: 36, lead: 18, out: null, bubbleColor: p === 1 ? C.acc : null };
      s += F.title(ox + PW / 2, 24, titles[p], { color: p === 2 ? C.acc : C.ink });
      const g1 = S.gateIO(t1, ox + 52, 82, Object.assign({ ins: ['A', 'B'] }, o1));
      const g2 = S.gateIO(t1, ox + 52, 148, Object.assign({ ins: ['C', 'D'] }, o1));
      const g3 = S.gateIO(p === 2 ? 'nand' : 'or', ox + 148, 115, { h: 42, ins: [null, null], out: 'F', outLead: 18, inBubbles: p === 1 ? true : null, bubbleColor: p === 1 ? C.acc : null });
      const wo = p === 1 ? { color: C.acc, width: 2.4 } : {};
      s += g1.svg + g2.svg + F.route(g1.out, g3.ins[0], ox + 124, wo) + F.route(g2.out, g3.ins[1], ox + 124, wo) + g3.svg;
      if (p === 0) s += S.fx(ox + PW / 2, 212, 'F = A·B + C·D', { size: 16, anchor: 'middle' });
      if (p === 1) s += F.note(ox + PW / 2, 210, 'each pair cancels: F is unchanged', { color: C.acc });
      if (p === 2) s += F.note(ox + PW / 2, 210, '3 NAND gates, still 2 levels');
      if (p) s += F.divider(ox, 14, ox, H - 14);
    }
    return s + S.close();
  }

  /* Worked example F = A·B' + B·C + D: the single literal D meets an unpaired bubble. */
  function singleLiteralFig() {
    const W = 740;
    const H = 262;
    let s = S.open(W, H, 'The worked example F = A NOT B + B C + D. Left: after adding bubble pairs, the two AND gates have become NANDs and the OR gate has a bubble on each of its three inputs, but D goes straight into the OR gate, so the bubble on that input has no partner and the circuit would compute NOT D there. Right: the fix. The third input of the output NAND is fed with NOT D, which gives a NAND-NAND circuit of three gates.');
    const half = (ox, fixed) => {
      const g1 = S.gateIO('nand', ox + 78, 70, { h: 36, ins: ['A', '~B'], lead: 20, out: null, bubbleColor: fixed ? null : C.acc });
      const g2 = S.gateIO('nand', ox + 78, 132, { h: 36, ins: ['B', 'C'], lead: 20, out: null, bubbleColor: fixed ? null : C.acc });
      const g3 = S.gateIO(fixed ? 'nand' : 'or', ox + 214, 118, { h: 66, n: 3, ins: [null, null, null], out: 'F', outLead: 22, inBubbles: fixed ? null : true, bubbleColor: fixed ? null : C.acc });
      s += g1.svg + g2.svg + F.route(g1.out, g3.ins[0], ox + 186) + F.route(g2.out, g3.ins[1], ox + 170);
      const col = fixed ? C.good : C.bad;
      s += S.wire([[ox + 58, 190], [ox + 186, 190], [ox + 186, g3.ins[2][1]], g3.ins[2]], { color: col, width: 2.4 });
      s += S.fx(ox + 52, 195, fixed ? '~D' : 'D', { anchor: 'end', color: col });
      s += g3.svg;
      if (!fixed) s += S.circle(g3.ins[2][0] + 7.3, g3.ins[2][1], 12, { color: C.bad, width: 2, fill: 'none' });
      return g3;
    };
    s += F.title(180, 24, 'Bubble pairs added: one bubble has no partner');
    half(10, false);
    s += S.text(232, 196, 'this bubble inverts D,', { size: 12.5, weight: 600, color: C.bad }) + S.text(232, 212, 'and nothing cancels it', { size: 12.5, weight: 600, color: C.bad });
    s += F.divider(370, 14, 370, H - 14);
    s += F.title(555, 24, 'Fixed: that input gets the complement of D', { color: C.acc });
    half(384, true);
    s += S.fx(555, 246, 'F = A·~B + B·C + D', { size: 16, anchor: 'middle' });
    s += F.note(650, 204, '3 NAND gates, 2 levels');
    return s + S.close();
  }

  /* Worked example F = (A + B)(B' + C'): OR–AND and the same circuit as NOR–NOR. */
  function norNorFig() {
    const W = 700;
    const H = 222;
    let s = S.open(W, H, 'The worked example F = (A + B)(NOT B + NOT C). Left: as an OR-AND circuit, two OR gates feed an AND gate. Right: with a bubble pair on each inner wire it is a NOR-NOR circuit, two NOR gates feeding a NOR gate.');
    const half = (ox, nor, title) => {
      const t = nor ? 'nor' : 'or';
      const g1 = S.gateIO(t, ox + 66, 78, { h: 36, ins: ['A', 'B'], lead: 20, out: null });
      const g2 = S.gateIO(t, ox + 66, 144, { h: 36, ins: ['~B', '~C'], lead: 20, out: null });
      const g3 = S.gateIO(nor ? 'nor' : 'and', ox + 176, 111, { h: 42, ins: [null, null], out: 'F', outLead: 22 });
      s += F.title(ox + 140, 24, title, { color: nor ? C.acc : C.ink });
      s += g1.svg + g2.svg + F.route(g1.out, g3.ins[0], ox + 150) + F.route(g2.out, g3.ins[1], ox + 150) + g3.svg;
    };
    half(20, false, 'OR–AND: one OR per sum');
    s += S.arrow(322, 111, 378, 111, { color: C.acc, width: 2.4, head: 10 });
    s += F.note(350, 96, 'bubble', { color: C.acc }) + F.note(350, 134, 'pairs', { color: C.acc });
    half(398, true, 'NOR–NOR: 3 NOR gates, 2 levels');
    s += S.fx(W / 2, 206, 'F = (A + B)·(~B + ~C)', { size: 16, anchor: 'middle' });
    return s + S.close();
  }

  /* XOR as a sum of products and from four NAND gates. */
  function xorFig() {
    const W = 740;
    const H = 252;
    let s = S.open(W, H, 'Two ways to build an XOR. Left, the sum of products: an AND of A and NOT B and an AND of NOT A and B feed an OR gate; with the two inverters that is five gates. Right, four NAND gates: G1 is the NAND of A and B; G2 is the NAND of A and G1; G3 is the NAND of G1 and B; G4, the NAND of G2 and G3, is A XOR B.');
    // sum of products
    s += F.title(166, 24, 'Sum of products: 2 ANDs, 1 OR, 2 inverters');
    const a1 = S.gateIO('and', 72, 86, { h: 36, ins: ['A', '~B'], lead: 20, out: null });
    const a2 = S.gateIO('and', 72, 160, { h: 36, ins: ['~A', 'B'], lead: 20, out: null });
    const o = S.gateIO('or', 178, 123, { h: 44, ins: [null, null], out: 'A ⊕ B', outLead: 20 });
    s += a1.svg + a2.svg + F.route(a1.out, o.ins[0], 152) + F.route(a2.out, o.ins[1], 152) + o.svg;
    s += S.fx(a1.out[0] + 4, 72, 'A·~B', { size: 13, color: C.muted }) + S.fx(a2.out[0] + 4, 184, '~A·B', { size: 13, color: C.muted });
    s += F.note(166, 226, 'plus one inverter each for A and B', { weight: 500 });
    s += F.divider(332, 14, 332, H - 14);
    // four NANDs
    const ox = 340;
    s += F.title(ox + 190, 24, 'Four NAND gates', { color: C.acc });
    const g1 = S.gate('nand', ox + 84, 123, { h: 36 });
    const g2 = S.gate('nand', ox + 180, 80, { h: 36 });
    const g3 = S.gate('nand', ox + 180, 166, { h: 36 });
    const g4 = S.gateIO('nand', ox + 264, 123, { h: 36, ins: [null, null], out: 'A ⊕ B', outLead: 18 });
    const yA = g2.ins[0][1];
    const yB = g3.ins[1][1];
    s += S.fx(ox + 30, yA + 5, 'A', { anchor: 'end' }) + S.fx(ox + 30, yB + 5, 'B', { anchor: 'end' });
    s += S.wire([[ox + 36, yA], g2.ins[0]]) + S.wire([[ox + 36, yB], g3.ins[1]]);
    s += S.wire([[ox + 62, yA], [ox + 62, g1.ins[0][1]], g1.ins[0]]) + S.dot(ox + 62, yA);
    s += S.wire([[ox + 62, yB], [ox + 62, g1.ins[1][1]], g1.ins[1]]) + S.dot(ox + 62, yB);
    const xj = ox + 154;
    s += S.wire([g1.out, [xj, 123]]) + S.wire([g2.ins[1], [xj, g2.ins[1][1]], [xj, g3.ins[0][1]], g3.ins[0]]) + S.dot(xj, 123);
    s += F.route(g2.out, g4.ins[0], ox + 244) + F.route(g3.out, g4.ins[1], ox + 244);
    s += g1.svg + g2.svg + g3.svg + g4.svg;
    [[g1, 'G1', ox + 84, 123], [g2, 'G2', ox + 180, 80], [g3, 'G3', ox + 180, 166], [g4, 'G4', ox + 264, 123]].forEach(([g, n, x, y]) => (s += S.text(x + 17, y + 4.5, n, { size: 12, weight: 700, anchor: 'middle', color: C.muted, raw: true })));
    s += S.fx(g1.out[0] - 18, 158, '~{A·B}', { size: 13, anchor: 'middle', color: C.muted });
    s += F.note(ox + 190, 226, 'G1 is shared by G2 and G3', { weight: 500 });
    return s + S.close();
  }

  /* Adder/subtractor with the values of the worked example: A = 0110, B = 0010, SUB = 1. solved: with the inverted B, the sum and the carry. */
  function addSubFig(solved) {
    const W = 700;
    const H = solved ? 372 : 340;
    const bx = 452;
    const A = [0, 1, 1, 0];
    const B = [0, 0, 1, 0];
    const Sum = [0, 1, 0, 0];
    let s = S.open(W, H, solved
      ? 'An adder that subtracts, with the values of the example. A = 0110 goes straight to the 4-bit adder. Each bit of B = 0010 passes through an XOR gate whose other input is SUB = 1, so the adder receives 1101. SUB is also the carry-in. The adder outputs 0100 with a carry out of 1 that is ignored: 6 − 2 = 4.'
      : 'An adder/subtractor. A = 0110 goes straight to the A inputs of a 4-bit adder. Each bit of B = 0010 passes through an XOR gate on its way to the B inputs; the second input of every XOR gate is the control signal SUB = 1, which is also connected to the carry-in of the adder. The outputs are S3 to S0 and the carry out.');
    s += F.box(bx, 26, 120, 300, { rx: 8 });
    s += S.text(bx + 60, 172, '4-bit', { size: 14, weight: 700, anchor: 'middle' }) + S.text(bx + 60, 190, 'adder', { size: 14, weight: 700, anchor: 'middle' });
    const pin = (x, y, t, end) => S.text(x, y + 5, t, { size: 14.5, anchor: end ? 'end' : 'start', color: C.muted });
    const val = (x, y, v, col) => S.text(x, y - 7, String(v), { size: 15, weight: 700, mono: true, anchor: 'middle', color: col || C.ink, raw: true });
    // A straight in
    A.forEach((a, i) => {
      const y = 50 + i * 26;
      s += S.wire([[250, y], [bx, y]]) + S.text(242, y + 5, 'A_' + (3 - i) + ' = ' + a, { size: 14.5, weight: 600, anchor: 'end' }) + pin(bx + 8, y, 'A_' + (3 - i));
    });
    // B through XORs
    const xBus = 196;
    B.forEach((b, i) => {
      const y = 168 + i * 36;
      const g = S.gate('xor', 300, y, { h: 28, color: C.acc });
      s += S.wire([[272, g.ins[0][1]], g.ins[0]]) + S.text(266, g.ins[0][1] + 4, 'B_' + (3 - i) + ' = ' + b, { size: 14.5, weight: 600, anchor: 'end' });
      s += S.wire([[xBus, g.ins[1][1]], g.ins[1]], { color: C.ana }) + S.dot(xBus, g.ins[1][1], { color: C.ana });
      s += g.svg + S.wire([g.out, [bx, y]]) + (solved ? val(400, y, b ^ 1, C.acc) : '') + pin(bx + 8, y, 'B_' + (3 - i));
    });
    // SUB: the XOR control line and the carry-in
    const ySub = 310;
    s += S.wire([[150, ySub], [bx, ySub]], { color: C.ana }) + S.wire([[xBus, 168 + 7], [xBus, ySub]], { color: C.ana }) + S.dot(xBus, ySub, { color: C.ana });
    s += S.text(142, ySub + 5, 'SUB = 1', { size: 14.5, weight: 700, anchor: 'end', color: C.ana }) + pin(bx + 8, ySub, 'C_{in}');
    if (solved) s += val(400, ySub, 1, C.ana) + F.note(400, 146, 'B inverted', { color: C.acc });
    // outputs
    Sum.forEach((v, i) => {
      const y = 80 + i * 36;
      s += S.wire([[bx + 120, y], [bx + 150, y]]) + pin(bx + 112, y, 'S_' + (3 - i), true) + S.text(bx + 158, y + 5, 'S_' + (3 - i) + (solved ? ' = ' + v : ''), { size: 14.5, weight: 700 });
    });
    s += S.wire([[bx + 120, 270], [bx + 150, 270]]) + pin(bx + 112, 270, 'C_{out}', true) + (solved ? S.text(bx + 158, 266, 'C_{out} = 1', { size: 14.5, weight: 600, color: C.muted }) + S.text(bx + 158, 283, 'ignored', { size: 12.5, weight: 600, color: C.muted }) : S.text(bx + 158, 275, 'C_{out}', { size: 14.5, weight: 600, color: C.muted }));
    if (solved) s += S.text(W / 2, 358, '0110 + 1101 + 1 = 1 0100   →   0100 = 4 = 6 − 2', { size: 14, weight: 700, mono: true, anchor: 'middle', raw: true });
    return s + S.close();
  }

  /* An 8-bit even-parity generator as a chain and as a tree of XOR gates; the longest path of each is marked. */
  function parityFig() {
    const W = 750;
    const H = 300;
    const h = 26;
    let s = S.open(W, H, 'Two 8-bit parity generators, each made of seven XOR gates. Left, a chain: each gate combines the result so far with the next data bit, so the longest path, from d7 or d6 to P, passes through all seven gates. Right, a tree: four gates combine the bits in pairs, two gates combine those results and one gate combines these, so the longest path passes through only three gates.');
    const dlab = (x, y, i, hot) => S.text(x, y + 5, 'd_' + i, { size: 14.5, weight: 600, anchor: 'end', italic: true, color: hot ? HOT : C.ink });
    // chain
    s += F.title(180, 24, 'Chain: 7 gate delays');
    let prev = null;
    for (let k = 0; k < 7; k++) {
      const x = 62 + k * 46;
      const y = 62 + k * 31;
      const g = S.gate('xor', x, y, { h, color: HOT });
      if (k === 0) s += S.wire([[36, y - 13], [x - 12, y - 13], [x - 12, g.ins[0][1]], g.ins[0]], { color: HOT, width: 2.4 }) + dlab(30, y - 13, 7, true);
      else s += S.wire([prev, [x - 11, prev[1]], [x - 11, g.ins[0][1]], g.ins[0]], { color: HOT, width: 2.4 });
      if (k === 0) s += S.wire([[36, y + 13], [x - 12, y + 13], [x - 12, g.ins[1][1]], g.ins[1]]) + dlab(30, y + 13, 6);
      else s += S.wire([[36, g.ins[1][1]], g.ins[1]]) + dlab(30, g.ins[1][1], 6 - k);
      s += g.svg;
      prev = g.out;
    }
    s += S.wire([prev, [prev[0] + 20, prev[1]]], { color: HOT, width: 2.4 }) + S.text(prev[0] + 26, prev[1] + 5, 'P', { size: 15, weight: 700, color: HOT });
    s += F.divider(410, 14, 410, H - 14);
    // tree
    const ox = 430;
    s += F.title(ox + 150, 24, 'Tree: 3 gate delays', { color: C.acc });
    const lvx = [ox + 50, ox + 136, ox + 222];
    const ys = [[0, 1, 2, 3].map((j) => 66 + j * 56)];
    ys.push([0, 1].map((j) => (ys[0][2 * j] + ys[0][2 * j + 1]) / 2));
    ys.push([(ys[1][0] + ys[1][1]) / 2]);
    const gates = ys.map((colY, L) => colY.map((y, j) => S.gate('xor', lvx[L], y, { h, color: j === 0 ? HOT : C.ink })));
    for (let i = 0; i < 8; i++) {
      const p = gates[0][i >> 1].ins[i & 1];
      const hot = i === 0;
      const yl = p[1] + (i & 1 ? 6.5 : -6.5);
      s += S.wire([[ox + 28, yl], [lvx[0] - 12, yl], [lvx[0] - 12, p[1]], p], hot ? { color: HOT, width: 2.4 } : {}) + dlab(ox + 22, yl, 7 - i, hot);
    }
    for (let L = 1; L < 3; L++) {
      gates[L].forEach((g, j) => [0, 1].forEach((q) => {
        const hot = j === 0 && q === 0;
        s += F.route(gates[L - 1][2 * j + q].out, g.ins[q], lvx[L] - 22, hot ? { color: HOT, width: 2.4 } : {});
      }));
    }
    gates.forEach((colG) => colG.forEach((g) => (s += g.svg)));
    const out = gates[2][0].out;
    s += S.wire([out, [out[0] + 20, out[1]]], { color: HOT, width: 2.4 }) + S.text(out[0] + 26, out[1] + 5, 'P', { size: 15, weight: 700, color: HOT });
    ['level 1', 'level 2', 'level 3'].forEach((t, L) => (s += F.note(lvx[L] + 15, 282, t, { weight: 500 })));
    s += F.note(180, 282, 'red: the longest path', { color: HOT });
    return s + S.close();
  }

  /* 4-bit equality comparator (XOR + NOR) with a = 1011 and b = 1001. */
  function comparatorFig() {
    const W = 640;
    const H = 300;
    const a = [1, 0, 1, 1];
    const b = [1, 0, 0, 1];
    let s = S.open(W, H, 'A 4-bit equality comparator with a = 1011 and b = 1001. Four XOR gates compare the bit pairs: the outputs are 0, 0, 1, 0, because only bit 1 differs. A 4-input NOR gate combines them: one input is 1, so E = 0, the numbers are not equal.');
    const nor = S.gateIO('nor', 410, 146, { h: 76, n: 4, ins: [null, null, null, null], out: null, outLead: 26 });
    for (let i = 0; i < 4; i++) {
      const y = 50 + i * 64;
      const diff = a[i] !== b[i];
      const col = diff ? C.bad : C.ink;
      const g = S.gate('xor', 196, y, { h: 34, color: col });
      [[a, 'a', 0], [b, 'b', 1]].forEach(([w, n, k]) => {
        s += S.wire([[164, g.ins[k][1]], g.ins[k]]) + S.text(156, g.ins[k][1] + 5, n + '_' + (3 - i) + ' = ' + w[i], { size: 14.5, weight: 600, anchor: 'end' });
      });
      const xv = i === 0 || i === 3 ? 380 : 362;
      s += F.route(g.out, nor.ins[i], xv, diff ? { color: C.bad, width: 2.4 } : {});
      s += g.svg + S.text(g.out[0] + 16, y - 8, String(a[i] ^ b[i]), { size: 15, weight: 700, mono: true, anchor: 'middle', color: col, raw: true });
    }
    s += nor.svg + S.text(nor.out[0] + 8, 151, 'E = 0', { size: 15, weight: 700, color: C.bad });
    s += F.note(214, 288, 'XOR: 1 where the bits differ', { weight: 500 }) + F.note(452, 288, 'NOR: 1 only if no input is 1', { weight: 500 });
    s += S.text(nor.out[0] + 8, 172, 'not equal', { size: 12.5, weight: 600, color: C.bad });
    return s + S.close();
  }

  EL.lesson({
    id: 'universal-gates',
    subcategory: 'logic',
    title: 'NAND/NOR logic and XOR circuits',
    summary: 'Why real circuits are built from NAND and NOR gates, how bubble pushing turns any sum of products into NAND–NAND and any product of sums into NOR–NOR, and what XOR and XNOR are good for: parity, equality and controlled inversion.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Build NOT, AND and OR — and from them any function — using only NAND gates or only NOR gates',
      'Convert a sum of products to a NAND–NAND circuit and a product of sums to a NOR–NOR circuit by bubble pushing',
      'Count the gates and gate levels of a NAND-only or NOR-only implementation',
      'Use the properties of XOR and XNOR to design parity generators and checkers, equality comparators and controlled inverters',
    ],
    references: [
      { book: 'brown', where: 'Chapter 2, section 2.7 NAND and NOR Logic Networks; Chapter 4, section 4.5 Arithmetic Comparison Circuits' },
      { book: 'mano', where: 'Chapter 2, section 2-6 Exclusive-OR Operator and Gates; Chapter 3, section 3-2 Technology Mapping' },
      { book: 'hwang', where: 'Chapter 3, section 3.3 Technology Mapping; Chapter 4, section 4.11 Comparator; Chapter 5, section 5.4.7 CMOS XOR and XNOR Gates' },
      { book: 'kleitz', where: 'Chapter 5, Boolean Algebra and Reduction Techniques (5-7 The Universal Capability of NAND and NOR Gates, 5-8 AND–OR–INVERT Gates); Chapter 6, Exclusive-OR and Exclusive-NOR Gates (6-1 to 6-4)' },
      { book: 'maini', where: 'Chapter 4, Logic Gates and Related Devices (4.4 Universal Gates, 4.7 AND-OR-INVERT Gates)' },
      { book: 'sarkar', where: 'Chapter 1, Combinational Circuits (1.16 NAND as a Universal Gate to 1.18 AND-OR Logic)' },
    ],
    tags: ['NAND', 'NOR', 'universal gate', 'bubble pushing', 'NAND-NAND', 'NOR-NOR', 'XOR', 'XNOR', 'parity generator', 'equality comparator', 'controlled inverter'],
    blocks: [
      {
        type: 'text',
        md:
          'In the [Boolean algebra lesson](#lesson-boolean-algebra) you saw that a [[NAND gate]] on its own can make NOT, AND and OR. That makes NAND a **[[Universal gate|universal gate]]**: give someone a box of nothing but NAND gates and they can build any digital circuit — even a whole computer.\n\n' +
          'This is not only a curiosity. In [[CMOS]] every single transistor stage inverts, so NAND and NOR are the **cheapest and fastest** gates: a 2-input NAND needs 4 transistors and one stage, while AND is a NAND plus an inverter — 6 transistors and two stages. Chip designers and synthesis tools therefore express logic in NAND, NOR and inverting cells whenever they can. In this lesson you learn to do the same by hand, and then meet the gate that is *not* universal but turns up everywhere: XOR.',
      },
      { type: 'text', md: '## Everything from NAND — or from NOR' },
      {
        type: 'text',
        md:
          'The tricks for NOR mirror those for NAND, thanks to [[De Morgan’s theorem]]. A NAND with its inputs tied together is an inverter, and so is a NOR. Inverting the output of a NAND gives AND; inverting the output of a NOR gives OR. And inverting the **inputs** swaps the operation: a NAND of $\\overline{A}$ and $\\overline{B}$ is $A + B$, and a NOR of $\\overline{A}$ and $\\overline{B}$ is $A \\cdot B$. Below, $\\text{NAND}(X, Y)$ is short for $\\overline{X\\,Y}$ and $\\text{NOR}(X, Y)$ for $\\overline{X + Y}$ — writing gates as functions keeps the bars from piling up.',
      },
      {
        type: 'table',
        caption: 'Smallest number of 2-input gates needed for each function',
        head: ['Function', 'NAND gates only', 'NOR gates only'],
        rows: [
          ['NOT', '1 (inputs tied)', '1 (inputs tied)'],
          ['AND', '2: NAND, then NAND as inverter', '3: invert A and B, then NOR'],
          ['OR', '3: invert A and B, then NAND', '2: NOR, then NOR as inverter'],
          ['NAND', '1', '4: AND from NORs, then invert'],
          ['NOR', '4: OR from NANDs, then invert', '1'],
          ['XOR', '4', '5'],
          ['XNOR', '5', '4'],
        ],
      },
      {
        type: 'formula',
        tex: R`\text{NOR}(\overline{A}, \overline{B}) = A\cdot B \qquad\qquad \text{NAND}(\overline{A}, \overline{B}) = A + B`,
        caption: 'NOR of the inverted inputs is AND; NAND of the inverted inputs is OR (De Morgan)',
        where: [
          ['\\overline{A}', 'A inverted: a NAND (or NOR) with both inputs tied to A'],
          ['\\text{NOR}(X, Y)', '$\\overline{X + Y}$: one NOR gate'],
          ['\\text{NAND}(X, Y)', '$\\overline{X \\cdot Y}$: one NAND gate'],
        ],
      },
      {
        type: 'figure',
        svg: fromNandNorFig(),
        caption: 'The three basic gates from one kind of gate. Tying the inputs together makes an inverter; an inverter after the gate undoes its bubble; inverters in front of it swap AND and OR. The two rows are mirror images: what costs two NANDs costs three NORs, and the other way around.',
      },
      {
        type: 'sim',
        id: 'nand-builder',
        params: { mode: 'NAND', target: 'OR' },
        caption: 'Wire up to five gates of one kind. The wire-level truth table shows every internal signal and checks off each row that matches the target. Build OR from NANDs, then switch the gate type to NOR and build AND. Can you reach the minimum counts in the table?',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'Using only 2-input NOR gates, how many gates do you need for a 2-input NAND?',
          answer: 4,
          tolerance: 0,
          calc: [{ expr: '2+1', label: 'AND from NORs: two NORs as inverters for A and B, one NOR that combines them' }, { expr: 'Ans+1', label: 'NAND = inverted AND: one more NOR used as an inverter' }],
          explain: 'First make AND: invert A and B with two NORs and NOR the results (3 gates). A NAND is an inverted AND, so one more NOR used as an inverter: **4** gates.',
        },
      },
      { type: 'text', md: '## Bubble pushing: from AND–OR to NAND–NAND' },
      {
        type: 'text',
        md:
          'A [[Sum of products|sum of products]] is naturally an AND–OR circuit: one AND gate per product, one OR gate collecting them. To turn it into NANDs you do not need algebra, only two facts about the little inversion circles (“bubbles”) on gate symbols. This technique is called **[[Bubble pushing|bubble pushing]]**.',
      },
      {
        type: 'figure',
        svg: rulesFig(),
        caption: 'Everything in bubble pushing follows from these two pictures. A bubble can be moved from the output of a gate to all of its inputs if the shape is swapped between AND and OR, and two bubbles facing each other on a wire can be added or removed freely.',
      },
      {
        type: 'steps',
        title: 'Bubble-pushing rules',
        items: [
          { title: 'A NAND is an OR with inverted inputs', md: 'De Morgan: $\\overline{A B} = \\overline{A} + \\overline{B}$. So the same gate can be drawn as an AND with an output bubble or as an OR with bubbles on its inputs. Likewise a NOR is an AND with inverted inputs.' },
          { title: 'Two bubbles on one wire cancel', md: 'Inverting twice changes nothing, so you may add a pair of bubbles to any wire — one at each end — without changing the function.' },
          { title: 'Add pairs between the levels', md: 'Put a bubble at the output of every AND gate and one at the matching input of the OR gate.' },
          { title: 'Watch out for single literals', md: 'A product with only one literal, such as $D$, has no AND gate: it goes straight into the OR gate, so the bubble on that OR input has no partner. Feed that input with $\\overline{D}$ instead — or add a NAND used as an inverter.' },
          { title: 'Read off the new gates', md: 'Each AND with an output bubble is a NAND; the OR with bubbles on all inputs is also a NAND. The circuit is now NAND–NAND, with the same number of gates and levels (plus any inverters from the step before).' },
        ],
      },
      {
        type: 'figure',
        svg: bubbleFig(),
        caption: 'F = AB + CD. Adding a bubble at both ends of each inner wire changes nothing; reading the result gives three NAND gates in the same two levels.',
      },
      {
        type: 'text',
        md:
          'The dual rule works for a [[Product of sums|product of sums]]: an OR–AND circuit becomes **NOR–NOR**. Add bubble pairs between the OR gates and the AND gate; an OR with an output bubble is a NOR, and an AND with inverted inputs is also a NOR. In circuits with more than two levels you push bubbles level by level: wherever two bubbles meet on a wire they vanish, and wherever one is left over you need an inverter. Synthesis tools do exactly this when they *map* a design onto the gates available in a chip.',
      },
      {
        type: 'example',
        title: 'NAND–NAND with a single-literal term',
        problem: R`Implement $F = A\,\overline{B} + B\,C + D$ with 2- and 3-input NAND gates. How many gates are needed if (a) complemented inputs are available, (b) only $A, B, C, D$ are available?`,
        steps: [
          R`One NAND per product with two or more literals: $G_1 = \text{NAND}(A, \overline{B})$, $G_2 = \text{NAND}(B, C)$.`,
          R`The output gate is a 3-input NAND. The single literal $D$ enters it inverted: $F = \text{NAND}(G_1, G_2, \overline{D})$.`,
          R`Check with De Morgan: a NAND is an OR of the complemented inputs, so $F = \overline{G_1} + \overline{G_2} + D = A\overline{B} + BC + D$ ✓.`,
          R`(a) With $\overline{B}$ and $\overline{D}$ available: 3 gates in 2 levels.`,
          R`(b) Otherwise $\overline{B}$ and $\overline{D}$ each need one NAND as an inverter: 5 gates, and the slowest path now passes through 3 gates.`,
        ],
        answer: '(a) 3 NAND gates; (b) 5 NAND gates.',
        solved: {
          svg: singleLiteralFig(),
          caption: 'The example as a drawing. D has no AND gate, so the bubble on its OR input (circled) has no partner. Feeding that input with the complement of D restores the function; if only D itself is available, that costs one more NAND used as an inverter.',
        },
      },
      {
        type: 'example',
        title: 'NOR–NOR from a product of sums',
        problem: R`Draw $F = (A + B)(\overline{B} + \overline{C})$ with NOR gates only (complements available).`,
        steps: [
          R`One NOR per sum: $G_1 = \text{NOR}(A, B)$, $G_2 = \text{NOR}(\overline{B}, \overline{C})$.`,
          R`A NOR of these two gives $F = \overline{G_1 + G_2} = \overline{G_1}\cdot\overline{G_2} = (A + B)(\overline{B} + \overline{C})$ ✓.`,
        ],
        answer: '3 NOR gates in two levels.',
        solved: {
          svg: norNorFig(),
          caption: 'The dual conversion for the example. The OR gates gain output bubbles and become NORs; the AND gate, with a bubble on each input, is a NOR as well.',
        },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: R`Which gate network is the NAND–NAND form of $F = A\,B + \overline{C}\,D$?`,
          choices: [
            R`$\text{NAND}(\text{NAND}(A, B),\, \text{NAND}(\overline{C}, D))$`,
            R`$\text{AND}(\text{NAND}(A, B),\, \text{NAND}(\overline{C}, D))$`,
            R`$\text{NOR}(\text{NOR}(A, B),\, \text{NOR}(\overline{C}, D))$`,
            R`$\text{NOR}(\text{NAND}(A, B),\, \text{NAND}(\overline{C}, D))$`,
          ],
          answer: 0,
          explain: R`First level: one NAND per product; each output is the complement of its product. Second level: NAND them; a NAND of complements is an OR, so the output is $AB + \overline{C}D$. The AND version gives $\overline{F}$, NOR–NOR is the form for a product of sums, and the NOR of the NANDs gives $AB\cdot\overline{C}D$.`,
        },
      },
      { type: 'text', md: '## XOR and XNOR' },
      {
        type: 'text',
        md:
          'The [[XOR gate|exclusive OR]] outputs 1 when its inputs **differ**; the **[[XNOR gate]]** outputs 1 when they are **equal**. Neither is universal (you cannot make AND from XORs alone), but their algebra is so useful that they get their own symbols:',
      },
      {
        type: 'formula',
        tex: R`A \oplus B = A\,\overline{B} + \overline{A}\,B \qquad\qquad \overline{A \oplus B} = A \odot B = A\,B + \overline{A}\,\overline{B}`,
        caption: 'XOR and XNOR as sums of products',
        where: [
          ['\\oplus', 'XOR: 1 when the inputs differ'],
          ['\\odot', 'XNOR (equivalence): 1 when the inputs are equal'],
        ],
      },
      {
        type: 'table',
        caption: 'Rules for XOR — each of the first four can be checked with a two-row truth table (A = 0 and A = 1)',
        head: ['Rule', 'Meaning'],
        rows: [
          ['$A \\oplus 0 = A$', 'XOR with 0 passes the signal unchanged'],
          ['$A \\oplus 1 = \\overline{A}$', 'XOR with 1 inverts it'],
          ['$A \\oplus A = 0$', 'a value XORed with itself vanishes'],
          ['$A \\oplus \\overline{A} = 1$', 'a value XORed with its own complement always gives 1'],
          ['$A \\oplus B = B \\oplus A$, $(A \\oplus B) \\oplus C = A \\oplus (B \\oplus C)$', 'order and grouping do not matter, so a many-input XOR is well defined'],
          ['$A \\oplus B \\oplus C \\oplus \\ldots = 1$', 'exactly when an **odd** number of inputs is 1'],
        ],
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'XOR is an expensive gate',
        md: 'From the sum of products above, an XOR needs two ANDs, two inverters and an OR — or four NANDs. In CMOS a straightforward static XOR takes 12 transistors (designs with transmission gates manage with fewer), against 4 for a NAND, and it is slower. Large XOR trees therefore deserve some care with timing.',
      },
      {
        type: 'figure',
        svg: xorFig(),
        caption: 'The sum of products needs five gates once the inverters are counted. The four-NAND circuit saves one by sharing G1: when A = B = 1, G1 is 0 and forces both G2 and G3 to 1, so the output is 0; in every other case G1 is 1 and G2, G3 simply pass on the inverted inputs.',
      },
      {
        type: 'text',
        md:
          '### XOR as a controlled inverter\n\n' +
          'The first two rules say that an XOR with one input used as a **control** $K$ is a **[[Controlled inverter|controlled inverter]]**: $K = 0$ lets the data through, $K = 1$ inverts it. A row of XORs sharing one control line inverts a whole word on demand. The classic use is an adder that can also subtract: to compute $A - B$ in [[Two’s complement|two’s complement]] you add $\\overline{B} + 1$. Feed each bit of $B$ through an XOR controlled by a SUB signal and connect SUB to the adder’s carry-in as well — SUB = 0 adds, SUB = 1 subtracts.',
      },
      {
        type: 'example',
        title: 'Subtracting with XORs and an adder',
        problem: 'A 4-bit adder with XORs on its B inputs gets A = 0110 (6), B = 0010 (2) and SUB = 1. What does it output?',
        steps: [
          'The XORs invert B because SUB = 1: 0010 → 1101.',
          'The carry-in is SUB = 1, so the adder computes 0110 + 1101 + 1 = 1 0100.',
          'Ignore the carry out of the 4-bit result: 0100 = **4** = 6 − 2 ✓.',
        ],
        answer: '0100 (= 4)',
        figure: {
          svg: addSubFig(false),
          caption: 'The circuit of the problem: one XOR gate in each B line, all controlled by SUB, which also feeds the carry-in of the adder.',
        },
        solved: {
          svg: addSubFig(true),
          caption: 'The example in hardware. The one signal SUB does both jobs of two’s-complement subtraction: it makes the XOR gates invert B, and as the carry-in it adds the 1. With SUB = 0 the XORs pass B unchanged and the circuit adds.',
        },
      },
      {
        type: 'text',
        md:
          '### Parity generators and checkers\n\n' +
          'The last rule in the table makes XOR the natural **[[Parity generator|parity generator]]**: the XOR of all data bits is the even [[Parity bit|parity bit]], and its inverse the odd one. At the receiver, XOR the data **and** the received parity bit: with even parity a correct word gives 0, and a 1 means an error was detected.\n\n' +
          'For $n$ bits you always need $n - 1$ two-input XOR gates, but how you connect them matters. In a **chain** each gate waits for the previous one: $n - 1$ gate delays. In a balanced **tree** the bits are combined in pairs, then pairs of pairs: only $\\lceil \\log_2 n \\rceil$ gate delays.',
      },
      {
        type: 'figure',
        svg: parityFig(),
        caption: 'Two 8-bit parity generators built from the same seven XOR gates. In the chain the first bits pass through all seven gates; in the tree no bit passes through more than three.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'The receiver checks the 8 data bits **and** the parity bit, so its tree of 2-input XOR gates has 9 inputs. How many gate delays does its longest path have?',
          answer: 4,
          tolerance: 0,
          calc: { expr: 'log(9)/log(2)', round: 'up' },
          explain: 'Signals per level: 9 → 5 → 3 → 2 → 1, so $\\lceil \\log_2 9 \\rceil = $ **4** levels — one more than the 8-input generator in the figure, although only one gate was added (8 gates for 9 inputs).',
        },
      },
      {
        type: 'sim',
        id: 'gate-playground',
        params: { gate: 'XOR', n: 3 },
        caption: 'A 3-input XOR. Try all eight input combinations: the output is 1 exactly when an odd number of inputs is 1 — the even parity bit of the three inputs.',
      },
      {
        type: 'text',
        md:
          '### Equality comparators\n\n' +
          'Two binary numbers are equal when every pair of corresponding bits is equal. One XNOR per bit pair tests that, and an AND gate combines the results; or, equivalently, XOR each pair and NOR the results (any 1 means a difference):',
      },
      {
        type: 'formula',
        tex: R`E = (a_3 \odot b_3)\cdots(a_0 \odot b_0) = \overline{(a_3 \oplus b_3) + \cdots + (a_0 \oplus b_0)}`,
        caption: '4-bit equality comparator: E = 1 when a = b',
        where: [
          ['a_i, b_i', 'bit $i$ of the two numbers'],
          ['\\odot', 'XNOR (1 when the two bits are equal)'],
        ],
      },
      {
        type: 'text',
        md: 'For $a = 1011$ and $b = 1001$ the bitwise XORs are 0, 0, 1, 0 — one difference, so the NOR outputs $E = 0$. Deciding which number is *larger* needs more logic; that is the job of the magnitude comparators in [Magnitude comparators and code converters](#lesson-comparators-digital).',
      },
      {
        type: 'figure',
        svg: comparatorFig(),
        caption: 'The XOR-and-NOR comparator with a = 1011 and b = 1001. Only the gate for bit 1 sees two different bits; its 1 is enough to pull the NOR output E to 0.',
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'A row of four XOR gates acts as a controlled inverter with control K = 1. The data input is `1011`. What is the output?',
          answer: ['0100', '0b0100'],
          placeholder: '4 bits',
          explain: 'With K = 1 each XOR inverts its data bit: 1011 → **0100**. With K = 0 the output would be 1011 again.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'NAND and NOR are universal: NOT, AND and OR — and therefore any function — can be built from either alone. In CMOS they are also the cheapest gates.',
          'Minimum 2-input gate counts: NOT 1; from NANDs AND 2, OR 3, XOR 4; from NORs OR 2, AND 3, XNOR 4.',
          'Bubble pushing: a NAND is an OR with inverted inputs, a NOR an AND with inverted inputs, and two bubbles on a wire cancel.',
          'Any sum of products becomes NAND–NAND (one NAND per product plus one output NAND; single literals enter inverted); any product of sums becomes NOR–NOR.',
          R`$A \oplus 0 = A$, $A \oplus 1 = \overline{A}$, $A \oplus A = 0$; a many-input XOR is 1 when an odd number of inputs is 1.`,
          R`XOR uses: controlled inverters (adder/subtractor), parity generators and checkers ($n - 1$ gates, $\lceil \log_2 n \rceil$ levels as a tree) and, with XNOR or XOR + NOR, equality comparators.`,
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What is the smallest number of 2-input NAND gates that can make a 2-input OR gate?',
        choices: ['3', '2', '1', '4'],
        answer: 0,
        explain: 'Invert A and B with one NAND each, then NAND the results: $\\text{NAND}(\\overline{A}, \\overline{B}) = A + B$ — **3** gates.',
      },
      {
        type: 'tf',
        q: 'Any Boolean function can be built from NOR gates only.',
        answer: true,
        explain: 'NOR is universal, just like NAND: NOT, OR and AND can all be made from NORs.',
      },
      {
        type: 'mcq',
        q: 'Seen through bubble pushing, a NAND gate is the same as …',
        choices: ['an OR gate with inverted inputs', 'an AND gate with inverted inputs', 'a NOR gate with inverted inputs', 'an OR gate with an inverted output'],
        answer: 0,
        explain: R`De Morgan: $\overline{A B} = \overline{A} + \overline{B}$. (An AND with inverted inputs is a NOR.)`,
      },
      {
        type: 'numeric',
        q: R`$F = A\overline{B} + B\,C + \overline{A}\,\overline{C}$ is built as a two-level NAND–NAND circuit. Complemented inputs are available. How many NAND gates are needed?`,
        answer: 4,
        tolerance: 0,
        calc: { expr: '3+1', label: 'Three products with two literals each: one NAND per product, plus one output NAND' },
        explain: 'One NAND per product (three products with two literals each) plus one output NAND: **4** gates.',
      },
      {
        type: 'match',
        q: 'Match each XOR expression with its simplest form.',
        pairs: [
          [R`$A \oplus 0$`, R`$A$`],
          [R`$A \oplus 1$`, R`$\overline{A}$`],
          [R`$A \oplus A$`, '0'],
          [R`$A \oplus \overline{A}$`, '1'],
        ],
        explain: 'XOR with 0 passes, XOR with 1 inverts, and a signal XORed with itself or its complement gives a constant.',
      },
      {
        type: 'numeric',
        q: 'A parity generator for a 16-bit word is built as a balanced tree of 2-input XOR gates. How many gate delays does the longest path have?',
        answer: 4,
        tolerance: 0,
        calc: 'log(16)/log(2)',
        explain: 'Each level halves the number of signals: 16 → 8 → 4 → 2 → 1, so $\\log_2 16 = $ **4** levels (with 15 gates). A chain of the same 15 gates would take 15 gate delays.',
      },
      {
        type: 'multi',
        q: 'Which statements about the XNOR gate are true?',
        choices: [
          'Its output is 1 when both inputs are equal',
          'It is an XOR followed by an inverter',
          'Four XNORs and one 4-input AND gate test two 4-bit numbers for equality',
          'It is a universal gate like NAND',
        ],
        answer: [0, 1, 2],
        explain: 'XNOR is the equality gate, the complement of XOR, and the basis of equality comparators. Like XOR it is not universal: constant inputs and XNORs alone cannot make AND.',
      },
      {
        type: 'order',
        q: 'Put the steps for turning a sum of products into a NAND–NAND circuit in order.',
        items: [
          'Draw the AND–OR circuit: one AND per product, one OR gate',
          'Add a bubble at each AND output and at the matching OR input',
          'Replace single-literal inputs of the OR gate by their complements',
          'Read every gate as a NAND',
        ],
        explain: 'Start from AND–OR, add canceling bubble pairs, fix the unpaired bubbles of single literals, then read the gates as NANDs.',
      },
      {
        type: 'mcq',
        q: 'An adder/subtractor feeds each B bit through an XOR gate controlled by SUB. Where else must SUB be connected so that SUB = 1 gives A − B?',
        choices: ['To the carry-in of the adder', 'To the carry-out of the adder', 'To every A input through a second XOR', 'Nowhere else'],
        answer: 0,
        explain: R`Two’s complement subtraction is $A + \overline{B} + 1$: the XORs make $\overline{B}$, and the **+1** comes from setting the carry-in to SUB.`,
      },
      { type: 'gen', exercise: 'nand-gate-count' },
    ],
  });
})();
