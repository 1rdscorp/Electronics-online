/* Digital → Computer design — lesson: Register transfers and microoperations */
(function () {
  'use strict';
  const R = String.raw;
  const X = EL.rtlKit;
  const G = X.fig;
  const S = G.S;
  const C = G.C;

  /* ------------------------------------------------------------------ figures */
  /** The name of a register (upright, bold) to the left of a row of bit cells that starts at x; y = top of the row. */
  const rowName = (x, y, h, t, col) => S.text(x - 11, y + h / 2 + 5, t, { size: 14, weight: 700, anchor: 'end', color: col || C.ink });
  /** A register with load enable as a block, and how its bits are numbered. */
  function regBlockSvg() {
    let s = G.title(205, 22, 'An 8-bit register with load enable');
    const b = G.block(155, 46, 110, 124, {
      title: 'R1', titleSize: 17,
      left: [
        { n: 'D', at: 0.2, len: 52, lab: 'data in', labSize: 12.5, labColor: C.muted },
        { n: 'LD', at: 0.52, len: 52, color: C.acc, nameColor: C.acc, lab: 'load enable', labSize: 12.5, labColor: C.acc },
        { n: '', at: 0.82, len: 52, clk: true, color: C.muted, lab: 'CLK', labSize: 13, labColor: C.muted },
      ],
      right: [{ n: 'Q', at: 0.2, len: 52, lab: 'contents', labSize: 12.5, labColor: C.muted }],
    });
    s += b.svg + G.slash(128, b.L[0][1], 8) + G.slash(292, b.R[0][1], 8);
    s += G.note(205, 196, 'LD = 1: takes the word at D at the rising clock edge') + G.note(205, 216, 'LD = 0: keeps its contents');
    s += G.divider(410, 12, 410, 226);
    // right: the bits
    s += G.title(580, 22, 'Its bits are numbered 7 down to 0');
    const r = G.bits(448, 84, '10010110', { w: 32, h: 34, group: 4, tint: (i) => (i === 0 ? C.ana : i > 3 ? C.acc : null) });
    r.cx.forEach((x, i) => (s += S.text(x, 76, String(7 - i), { size: 12.5, weight: 600, mono: true, anchor: 'middle', color: C.muted })));
    s += S.text(r.cx[0] - 16, 54, 'most significant', { size: 12, weight: 600, color: C.muted }) + S.text(r.cx[7] + 16, 54, 'least significant', { size: 12, weight: 600, anchor: 'end', color: C.muted });
    s += r.svg + rowName(448, 84, 34, 'R1');
    s += S.bracket(r.cx[4] - 15, r.cx[7] + 15, 124, { color: C.acc }) + S.text((r.cx[4] + r.cx[7]) / 2, 148, 'R1(3:0): the low four bits', { size: 12.5, weight: 700, anchor: 'middle', color: C.acc });
    s += S.line(r.cx[0], 120, r.cx[0], 166, { color: C.ana, width: 1.6 }) + S.text(r.cx[0] - 16, 184, 'R1(7): the sign bit', { size: 12.5, weight: 700, color: C.ana });
    return G.fig(740, 236, 'Left: an 8-bit register R1 drawn as a block with data inputs D, outputs Q, a load enable LD and a clock input. Right: its eight bits numbered 7 to 0, with the low four bits R1(3:0) and the sign bit R1(7) marked', s);
  }

  /** Hardware for the conditional transfer K1: R2 ← R1. */
  function condHwSvg() {
    const a = G.reg(70, 44, 130, 76, 'R1', { val: '37', clk: 0.75 });
    const b = G.reg(420, 44, 130, 76, 'R2', { val: '12', clk: 0.75, pins: [{ at: 0.3, n: 'LD', color: C.acc }] });
    let s = G.note(135, 28, 'source: does not change') + G.note(485, 28, 'loads at an edge only if LD = 1');
    // clock
    s += G.wire([[62, 232], [b.clk[0], 232], b.clk], { color: C.muted }) + G.wire([[a.clk[0], 232], a.clk], { color: C.muted }) + S.dot(a.clk[0], 232, { color: C.muted });
    s += G.wire([[310, 232], [310, 204]], { color: C.muted }) + S.dot(310, 232, { color: C.muted });
    s += G.name(54, 237, 'CLK', { anchor: 'end', color: C.muted, size: 13.5 });
    // data
    s += G.arrow([a.r, b.l], { width: 2.6 }) + G.slash(300, a.r[1], 8) + G.note(310, 104, 'data: Q of R1 to D of R2');
    // controller and K1
    s += G.box(245, 154, 130, 50, { color: C.acc }) + S.text(310, 184, 'Controller', { size: 14, weight: 700, anchor: 'middle', color: C.acc });
    s += S.path('M303,204 l7,-10 l7,10', { color: C.acc, width: 1.7 });
    s += G.arrow([[375, 179], [b.bot(0.3)[0], 179], b.bot(0.3)], { color: C.acc, width: 2.2 });
    s += G.ctl(418, 170, 'K_1', { anchor: 'middle' });
    return G.fig(640, 250, 'Register R1 holding 37 drives the data inputs of register R2 holding 12 through eight wires; the controller output K1 drives the load input LD of R2; both registers and the controller share the clock', s + a.svg + b.svg);
  }

  /** Timing of K1: R2 ← R1. */
  function condTimingSvg() {
    const T = 5.7;
    const hl = { color: C.acc, stroke: C.acc };
    const rows = [
      { label: 'CLK', ev: G.clock(5, { t0: 1 }), color: C.muted },
      { name: 'K_1', ev: [[0, 0], [2.12, 1], [3.12, 0]], color: C.acc },
      { label: 'R1', bus: [[0, 4.06, '37'], [4.06, T, '50']] },
      { label: 'R2', bus: [[0, 3.06, '12'], [3.06, T, '37', hl]] },
    ];
    const t = G.timing(84, 44, rows, { sw: 98, T, rh: 40 });
    let s = t.band(2.9, 3.1, { color: C.acc, opacity: 0.16 });
    [1, 2, 3, 4, 5].forEach((k) => {
      s += t.guide(k, 0, 3, { color: k === 3 ? C.acc : C.muted });
      s += S.text(t.X(k), 34, 'edge ' + k, { size: 12.5, weight: 700, anchor: 'middle', color: k === 3 ? C.acc : C.muted });
    });
    s += t.svg + t.edge(0, 3, { color: C.acc });
    s += S.text(t.X(3), t.bottom + 20, 'the only edge that finds K_1 = 1: R2 loads 37', { size: 12.5, weight: 700, anchor: 'middle', color: C.acc });
    return G.fig(660, 236, 'Timing diagram with five clock edges: K1 is 1 only around edge 3; R1 holds 37 until edge 4 and then 50; R2 holds 12 until edge 3 and 37 from then on', s);
  }

  /** A swap in one clock, and two conditional sources for one register. */
  function swapSvg() {
    let s = G.title(185, 22, 'R1 ← R2, R2 ← R1: a swap at one edge');
    const a = G.reg(58, 52, 100, 62, 'R1', { val: '25' });
    const b = G.reg(222, 52, 100, 62, 'R2', { val: '90' });
    s += G.arrow([a.r, b.l], { width: 2.4 });
    s += G.arrow([b.r, [346, b.r[1]], [346, 142], [34, 142], [34, a.l[1]], a.l], { width: 2.4 });
    s += a.svg + b.svg;
    s += G.note(185, 176, 'before the edge: R1 = 25, R2 = 90');
    s += S.text(185, 198, 'after the edge: R1 = 90, R2 = 25', { size: 12.5, weight: 700, anchor: 'middle', color: C.acc });
    s += G.note(185, 224, 'each one loaded the old value of the other');
    s += G.divider(370, 12, 370, 232);
    // right: a multiplexer in front of R1
    s += G.title(555, 22, 'Two sources for R1: a multiplexer');
    const r2 = G.reg(400, 50, 84, 44, 'R2');
    const r3 = G.reg(400, 116, 84, 44, 'R3');
    const m = G.mux(548, 60, { n: 2, w: 46, h: 90, labels: ['1', '0'] });
    const r1 = G.reg(636, 83, 84, 44, 'R1');
    s += G.wire([r2.r, [516, r2.r[1]], [516, m.ins[0][1]], m.ins[0]], { width: 2.2 }) + G.wire([r3.r, [516, r3.r[1]], [516, m.ins[1][1]], m.ins[1]], { width: 2.2 });
    s += G.arrow([m.out, r1.l], { width: 2.2 });
    s += G.wire([[571, 186], m.sel(0.5)], { color: C.acc }) + G.ctl(571, 204, 'K_1', { anchor: 'middle' });
    s += r2.svg + r3.svg + m.svg + r1.svg;
    s += G.note(555, 228, 'K_1 = 1: R1 ← R2;   K_1 = 0: R1 ← R3');
    return G.fig(740, 240, 'Left: registers R1 and R2 wired output to input in a ring, so that one clock edge swaps 25 and 90. Right: registers R2 and R3 feed a 2-to-1 multiplexer in front of R1, and the control signal K1 selects which one R1 loads', s);
  }

  /** The four kinds of microoperation as small 4-bit circuits. */
  function microopsSvg() {
    let s = '';
    const col4 = (x0, i) => x0 + 30 * i + 15;
    // transfer
    s += G.title(185, 22, 'Transfer: R2 ← R1') + G.note(185, 40, 'wires only');
    let a = G.bits(125, 56, '1011', { w: 30, h: 30 });
    let b = G.bits(125, 132, '1011', { w: 30, h: 30, tint: () => C.acc });
    for (let i = 0; i < 4; i++) s += G.arrow([[col4(125, i), 88], [col4(125, i), 130]], { head: 7 });
    s += a.svg + b.svg + rowName(125, 56, 30, 'R1') + rowName(125, 132, 30, 'R2');
    // shift
    s += G.title(555, 22, 'Shift: R1 ← sl R1') + G.note(555, 40, 'wires moved by one place');
    a = G.bits(510, 56, '1011', { w: 30, h: 30 });
    b = G.bits(510, 132, '0110', { w: 30, h: 30, tint: (i) => (i === 3 ? C.ana : C.acc) });
    for (let i = 1; i < 4; i++) s += G.arrow([[col4(510, i), 88], [col4(510, i - 1), 130]], { head: 7 });
    s += G.arrow([[col4(510, 0), 88], [col4(510, 0) - 26, 124]], { head: 7, color: C.muted, dash: '4 3' });
    s += S.text(col4(510, 0) - 32, 112, 'bit 3 is lost', { size: 12.5, weight: 600, anchor: 'end', color: C.muted });
    s += G.arrow([[col4(510, 3) + 28, 96], [col4(510, 3) + 4, 130]], { head: 7, color: C.ana });
    s += S.text(col4(510, 3) + 34, 100, '0 enters', { size: 12.5, weight: 700, color: C.ana });
    s += a.svg + b.svg + rowName(510, 56, 30, 'R1') + rowName(510, 132, 30, 'sl R1');
    s += G.divider(370, 12, 370, 408) + G.divider(14, 196, 726, 196);
    // arithmetic and logic: four one-bit slices each
    const slices = (x0, A, B, kind) => {
      let t = '';
      const cyc = [];
      let cin = 0;
      const outs = [];
      for (let k = 3; k >= 0; k--) {
        const ai = +A[k], bi = +B[k];
        cyc[k] = cin;
        outs[k] = kind === 'add' ? ai ^ bi ^ cin : ai & bi;
        cin = kind === 'add' ? (ai & bi) | (cin & (ai ^ bi)) : 0;
      }
      for (let k = 0; k < 4; k++) {
        const xs = x0 + 76 * k;
        const xa = xs + 19, xb = xs + 41, xm = xs + 30;
        t += S.text(xm, 264, 'bit ' + (3 - k), { size: 12, weight: 600, anchor: 'middle', color: C.muted });
        t += G.cells(xs + 8, 272, [A[k], B[k]], { w: 22, h: 26, size: 15 }).svg;
        t += G.wire([[xa, 298], [xa, 312]]) + G.wire([[xb, 298], [xb, 312]]);
        if (kind === 'add') {
          t += G.box(xs + 4, 312, 52, 30, { rx: 5 }) + S.text(xm, 332, 'adder', { size: 12.5, weight: 700, anchor: 'middle' });
          t += G.wire([[xm, 342], [xm, 364]]);
          if (k < 3) {
            const one = cyc[k] === 1;
            t += G.arrow([[xs + 80, 327], [xs + 56, 327]], { head: 7, color: one ? C.ana : C.muted, width: one ? 2.4 : 1.6 });
            t += S.text(xs + 68, 319, String(cyc[k]), { size: 12.5, weight: 700, mono: true, anchor: 'middle', color: one ? C.ana : C.muted });
          }
        } else {
          const g = G.gateDown('and', xm, 312, { h: 44 });
          t += g.svg + G.wire([g.out, [xm, 364]]);
        }
        t += G.cells(xs + 19, 364, [String(outs[k])], { w: 22, h: 26, size: 15, tint: () => C.acc }).svg;
      }
      return t;
    };
    s += G.title(185, 220, 'Arithmetic: R0 ← R1 + R2') + G.note(185, 238, 'an adder: a carry links each bit to the next');
    s += slices(66, '0110', '0011', 'add');
    s += S.text(60, 290, 'R1, R2', { size: 12.5, weight: 700, anchor: 'end' }) + S.text(60, 332, 'carry', { size: 12.5, weight: 700, anchor: 'end', color: C.ana }) + S.text(60, 382, 'R0', { size: 12.5, weight: 700, anchor: 'end', color: C.acc });
    s += G.title(555, 220, 'Logic: R0 ← R1 ∧ R2') + G.note(555, 238, 'one gate per bit: no bit affects another');
    s += slices(436, '1100', '1010', 'and');
    s += S.text(430, 290, 'R1, R2', { size: 12.5, weight: 700, anchor: 'end' }) + S.text(430, 382, 'R0', { size: 12.5, weight: 700, anchor: 'end', color: C.acc });
    return G.fig(740, 412, 'Four small 4-bit circuits. Transfer: four wires copy 1011 from R1 to R2. Shift left: each bit moves one place to the left, a 0 enters on the right and bit 3 is lost. Arithmetic: four adder stages linked by carries add 0110 and 0011 to 1001. Logic: four separate AND gates combine 1100 and 1010 to 1000', s);
  }

  /** Set, clear, toggle and keep the bits marked by a mask. */
  function maskSvg() {
    const Rv = 0b10100110, M = 0b00111100;
    const x0 = 206;
    const inMask = (i) => (M >> (7 - i)) & 1;
    const row = (y, v, o) => G.bits(x0, y, X.bin(v, 8), Object.assign({ w: 30, h: 30, group: 4 }, o));
    const r = row(34, Rv, {});
    let s = G.area(r.cx[2] - 16, 26, r.cx[5] - r.cx[2] + 32, 266, C.acc, 0.07);
    s += S.text(x0 - 12, 55, 'R', { size: 15, weight: 700, anchor: 'end' }) + S.text(r.x1 + 14, 54, 'the register', { size: 12.5, weight: 600, color: C.muted });
    s += r.svg + row(72, M, { tint: (i) => (inMask(i) ? C.acc : null) }).svg;
    s += S.text(x0 - 12, 93, 'M', { size: 15, weight: 700, anchor: 'end', color: C.acc }) + S.text(r.x1 + 14, 92, 'the mask: a 1 marks a bit to work on', { size: 12.5, weight: 600, color: C.acc });
    s += G.divider(20, 118, 700, 118);
    const ops = [
      ['set', 'R ∨ M', Rv | M, 'a 1 in the mask forces a 1', (i) => inMask(i)],
      ['clear', 'R ∧ ~M', Rv & ~M & 255, 'a 1 in the mask forces a 0', (i) => inMask(i)],
      ['toggle', 'R ⊕ M', Rv ^ M, 'a 1 in the mask inverts the bit', (i) => inMask(i)],
      ['keep only', 'R ∧ M', Rv & M, 'a 0 in the mask forces a 0', (i) => !inMask(i)],
    ];
    ops.forEach(([nm, ex, v, note, hit], k) => {
      const y = 132 + 40 * k;
      s += S.text(24, y + 20, nm, { size: 13.5, weight: 700 });
      s += S.fx(x0 - 12, y + 21, ex, { size: 15, anchor: 'end' });
      s += row(y, v, { tint: (i) => (hit(i) ? C.ana : null), color: (i) => (hit(i) ? null : C.muted) }).svg;
      s += S.text(r.x1 + 14, y + 20, note, { size: 12.5, weight: 600, color: C.muted });
    });
    return G.fig(720, 298, 'A register R = 1010 0110 and a mask M = 0011 1100 that marks bits 5 to 2. Set, R OR M, gives 1011 1110; clear, R AND NOT M, gives 1000 0010; toggle, R XOR M, gives 1001 1010; keep only, R AND M, gives 0010 0100', s);
  }

  /** Worked example: CTRL as given, with the bits to change marked. */
  function ctrlGivenSvg() {
    const x0 = 150;
    const col = (i) => (i === 7 ? C.good : i === 1 || i === 2 ? C.ana : i === 4 ? C.acc : null);
    const r = G.bits(x0, 44, '01101010', { w: 32, h: 34, group: 4, tint: col });
    let s = r.svg + rowName(x0, 44, 34, 'CTRL');
    r.cx.forEach((x, i) => (s += S.text(x, 36, String(7 - i), { size: 12.5, weight: 600, mono: true, anchor: 'middle', color: C.muted })));
    s += S.text(x0 - 10, 36, 'bit', { size: 12.5, weight: 600, anchor: 'end', color: C.muted });
    s += S.bracket(r.cx[1] - 14, r.cx[2] + 14, 84, { color: C.ana }) + S.text((r.cx[1] + r.cx[2]) / 2, 108, 'switch off', { size: 12.5, weight: 700, anchor: 'middle', color: C.ana });
    s += S.bracket(r.cx[4] - 14, r.cx[4] + 14, 84, { color: C.acc }) + S.text(r.cx[4], 108, 'toggle', { size: 12.5, weight: 700, anchor: 'middle', color: C.acc });
    s += S.bracket(r.cx[7] - 14, r.cx[7] + 14, 84, { color: C.good }) + S.text(r.cx[7], 108, 'switch on', { size: 12.5, weight: 700, anchor: 'middle', color: C.good });
    return G.fig(520, 122, 'The register CTRL = 0110 1010 with its bits numbered 7 to 0: bits 6 and 5 are to be switched off, bit 3 toggled and bit 0 switched on', s);
  }

  /** Worked example: the three logic microoperations with their masks. */
  function ctrlSolvedSvg() {
    const x0 = 150;
    const row = (y, bits, o) => G.bits(x0, y, bits, Object.assign({ w: 30, h: 30, group: 4 }, o));
    const op = (y, t, col) => S.fx(x0 - 14, y + 22, t, { size: 19, anchor: 'end', color: col || C.ink });
    const note = (y, t, col) => S.text(x0 + 262, y + 20, t, { size: 12.5, weight: 600, color: col || C.muted });
    let s = row(20, '01101010', {}).svg + S.text(x0 - 14, 40, 'CTRL', { size: 13.5, weight: 700, anchor: 'end' });
    const steps = [
      ['∨', '00000001', '01101011', C.good, 'OR sets bit 0', (i) => i === 7, (i, v) => v === '1'],
      ['∧', '10011111', '00001011', C.ana, 'AND with the complement of 0110 0000 clears bits 6 and 5', (i) => i === 1 || i === 2, (i, v) => v === '0'],
      ['⊕', '00001000', '00000011', C.acc, 'XOR toggles bit 3', (i) => i === 4, (i, v) => v === '1'],
    ];
    steps.forEach(([sym, mask, res, col, txt, hit, mk], k) => {
      const y = 64 + 86 * k;
      s += op(y, sym, col) + row(y, mask, { tint: (i, v) => (mk(i, v) ? col : null), color: (i, v) => (mk(i, v) ? null : C.muted) }).svg + note(y, k === 1 ? 'AND with the complement of' : txt, col);
      if (k === 1) s += note(y + 17, '0110 0000 clears bits 6 and 5', col);
      s += S.line(x0 - 34, y + 36, x0 + 250, y + 36, { color: C.muted, width: 1.4 });
      s += op(y + 42, '=') + row(y + 42, res, { tint: (i) => (hit(i) ? col : null) }).svg;
      if (k === 2) s += note(y + 42, 'CTRL = 0000 0011 = 3', C.ink);
    });
    return G.fig(720, 312, 'CTRL = 0110 1010 OR 0000 0001 gives 0110 1011; AND 1001 1111 gives 0000 1011; XOR 0000 1000 gives 0000 0011, which is 3. In each step only the marked bits change', s);
  }

  /** One bit of a register with four microoperations: hold, load, increment, clear. */
  function cellSvg() {
    let s = '';
    const m = G.mux(318, 44, { n: 4, w: 112, h: 184, pad: 12, labels: ['00  hold', '01  load', '10  increment', '11  clear'] });
    const ff = G.ff(486, m.out[1] - 0.26 * 92, { ins: ['D'], qn: false, len: 18, clk: 'CLK' });
    const xg = S.gate('xor', 214, m.ins[2][1], { h: 36 });
    const ag = S.gate('and', 214, 262, { h: 36 });
    const Q = { color: C.acc, width: 2.2 };
    // Q_i: out of the flip-flop, back to the hold input and to the two gates
    const yq = ff.q[1];
    s += G.wire([ff.q, [596, yq]], Q) + S.dot(596, yq, { color: C.acc }) + G.arrow([[596, yq], [646, yq]], Q);
    s += G.ctl(624, yq - 9, 'Q_i', { anchor: 'middle' });
    s += G.wire([[596, yq], [596, 22], [150, 22], [150, ag.ins[1][1]], ag.ins[1]], Q);
    s += S.dot(290, 22, { color: C.acc }) + G.wire([[290, 22], [290, m.ins[0][1]], m.ins[0]], Q);
    s += S.dot(150, xg.ins[1][1], { color: C.acc }) + G.wire([[150, xg.ins[1][1]], xg.ins[1]], Q);
    // carry in from the bit below
    s += G.hop(44, ag.ins[0][0], ag.ins[0][1], 150) + S.dot(112, ag.ins[0][1]);
    s += S.path('M112,' + ag.ins[0][1] + ' V' + xg.ins[0][1] + ' H144 A6,6 0 0 1 156,' + xg.ins[0][1] + ' H' + (Math.round(xg.ins[0][0] * 10) / 10), { color: C.wire, width: 2 });
    s += G.ctl(40, ag.ins[0][1] - 9, 'c_i', { color: C.ink }) + S.text(40, ag.ins[0][1] + 19, 'from bit i − 1', { size: 12, weight: 600, color: C.muted });
    // inputs of the multiplexer
    s += G.wire([[236, m.ins[1][1]], m.ins[1]]) + G.name(230, m.ins[1][1] + 5, 'IN_i', { anchor: 'end', size: 14 });
    s += G.wire([xg.out, m.ins[2]]);
    s += G.wire([[296, m.ins[3][1]], m.ins[3]]) + G.val(285, m.ins[3][1] + 5, '0', { color: C.ink });
    // carry out and select
    s += G.arrow([ag.out, [ag.out[0] + 26, ag.out[1]], [ag.out[0] + 26, 306]]);
    s += G.ctl(ag.out[0] + 36, 290, 'c_{i+1}', { color: C.ink }) + S.text(ag.out[0] + 36, 307, 'to bit i + 1', { size: 12, weight: 600, color: C.muted });
    const sel = m.sel(0.5);
    s += G.arrow([[sel[0], 270], sel], { color: C.acc, head: 7 }) + G.ctl(sel[0] + 9, 268, 'S_1S_0');
    s += G.wire([m.out, ff.in[0]]);
    return G.fig(670, 316, 'One bit of a register: a 4-to-1 multiplexer in front of a D flip-flop chooses between the old bit Q (hold), a new data bit IN (load), Q XOR carry (increment) and 0 (clear); an AND gate passes the carry on to the next bit', s + xg.svg + ag.svg + m.svg + ff.svg);
  }

  /** Adding 1: the carry runs up through the low 1s. */
  function incrementSvg() {
    const Rv = 0b01001011;
    const x0 = 190;
    const c = [];
    let cc = 1;
    for (let b = 0; b < 8; b++) {
      c[b] = cc;
      cc &= (Rv >> b) & 1;
    }
    const top = G.bits(x0, 78, X.bin(Rv, 8), { w: 32, h: 32, note: '= 75' });
    const res = G.bits(x0, 136, X.bin(Rv + 1, 8), { w: 32, h: 32, note: '= 76', tint: (i) => (c[7 - i] ? C.ana : null), color: (i) => (c[7 - i] ? null : C.muted) });
    let s = '';
    top.cx.forEach((x, i) => {
      const b = 7 - i;
      s += S.text(x, 26, String(b), { size: 12.5, weight: 600, mono: true, anchor: 'middle', color: C.muted });
      s += S.text(x, 62, String(c[b]), { size: 14.5, weight: 700, mono: true, anchor: 'middle', color: c[b] ? C.ana : C.muted });
      if (b < 7 && c[b + 1]) s += G.arrow([[x - 8, 57], [x - 24, 57]], { color: C.ana, head: 6, width: 1.8 });
    });
    s += S.text(x0 - 10, 26, 'bit', { size: 12.5, weight: 600, anchor: 'end', color: C.muted });
    s += G.ctl(x0 - 10, 62, 'c_i', { anchor: 'end', color: C.ana });
    s += S.text(top.x1 + 12, 61, '(c_0 = 1: the 1 being added)', { size: 12, weight: 600, color: C.ana });
    s += top.svg + res.svg + rowName(x0, 78, 32, 'R') + rowName(x0, 136, 32, 'R + 1');
    s += G.note(x0 + 128, 194, 'the carry passes the 1s of bits 0 and 1 and stops at the 0 of bit 2; bits with c_i = 1 toggle');
    return G.fig(700, 206, 'Incrementing R = 0100 1011 (75): the carry into bit 0 is 1, it passes through bits 0 and 1, which hold 1, and stops at bit 2, which holds 0. Bits 2, 1 and 0 toggle and the result is 0100 1100 (76)', s);
  }

  /** A multiplexer in front of every register. */
  function dedicatedSvg() {
    let s = '';
    for (let i = 0; i < 4; i++) {
      const cx = 96 + 176 * i;
      const others = [0, 1, 2, 3].filter((k) => k !== i).map((k) => 'R' + k);
      const m = G.muxV(cx - 62, 50, 124, 36, { n: 3, labels: others });
      m.ins.forEach((p) => (s += G.arrow([[p[0], 24], p], { head: 6, width: 1.8 })));
      const r = G.reg(cx - 46, 118, 92, 46, 'R' + i, { sub: 'LD_' + i, subColor: C.acc });
      s += G.arrow([m.out, r.t], { width: 2.2 }) + m.svg + r.svg;
      s += G.arrow([[cx + 88, 68], m.right], { color: C.acc, head: 6, width: 1.8 }) + G.ctl(cx + 62, 44, 'SEL_' + i, { size: 13.5 });
    }
    s += S.text(360, 194, '4 multiplexers × 3 inputs × 8 bits = 96 data inputs', { size: 13, weight: 700, anchor: 'middle' });
    s += G.note(360, 214, 'every register can load from a different source at the same clock edge');
    return G.fig(720, 226, 'Four registers R0 to R3, each with its own 3-input multiplexer that selects one of the other three registers as its source; each multiplexer has its own select code and each register its own load enable', s);
  }

  /** (a) a bus driven by one multiplexer, (b) a bus driven by tri-state buffers. */
  function busPanel(ox, kind) {
    let s = '';
    const cx = (i) => ox + (kind === 'mux' ? 60 : 50) + 84 * i;
    const B = { color: C.acc, width: 3.2 };
    if (kind === 'mux') {
      s += G.title(ox + 185, 20, '(a) One multiplexer chooses the source');
      s += S.text(ox + 16, 37, 'bus', { size: 13, weight: 700, color: C.acc });
      const m = G.muxV(ox + 69, 162, 234, 36, { n: 4 });
      for (let i = 0; i < 4; i++) {
        const r = G.reg(cx(i) - 32, 72, 64, 46, 'R' + i, { sub: 'LD_' + i, subColor: C.acc });
        s += G.arrow([[cx(i), 46], [cx(i), 72]], { color: C.acc, head: 7 }) + S.dot(cx(i), 46, { color: C.acc });
        s += G.wire([[cx(i), 118], [cx(i), 140], [m.ins[i][0], 140], m.ins[i]]);
        s += r.svg;
      }
      s += G.wire([[ox + 16, 46], [ox + 352, 46]], B);
      s += G.wire([m.out, [m.out[0], 218], [ox + 352, 218], [ox + 352, 46]], B) + S.head(ox + 352, 120, -Math.PI / 2, { color: C.acc, head: 10 });
      s += m.svg + G.arrow([[ox + 336, m.right[1]], m.right], { color: C.acc, head: 7, width: 1.8 }) + G.ctl(ox + 322, m.right[1] - 8, 'S_1S_0', { anchor: 'middle' });
      s += G.note(ox + 185, 246, 'every register with LD_i = 1 loads the bus at the edge');
    } else {
      s += G.title(ox + 185, 20, '(b) Tri-state drivers take turns');
      const yb = 206;
      for (let i = 0; i < 4; i++) {
        const r = G.reg(cx(i) - 32, 40, 64, 46, 'R' + i, { sub: 'LD_' + i, subColor: C.acc });
        const xo = cx(i) + 14, xi = cx(i) - 14;
        const tb = G.tri(xo, 176, 'down', { s: 24 });
        s += G.wire([[xo, 86], tb.base]) + G.wire([[xo, 176], [xo, yb]]) + S.dot(xo, yb, { color: C.acc }) + tb.svg;
        s += G.wire([tb.en, [xo + 42, tb.en[1]]], { color: C.acc, width: 1.8 }) + G.ctl(xo + 18, tb.en[1] - 9, 'OE_' + i, { size: 13.5 });
        s += G.arrow([[xi, yb], [xi, 86]], { color: C.acc, head: 7 }) + S.dot(xi, yb, { color: C.acc });
        s += r.svg;
      }
      s += G.wire([[ox + 12, yb], [ox + 350, yb]], B) + S.text(ox + 12, yb + 20, 'bus', { size: 13, weight: 700, color: C.acc });
      s += G.note(ox + 185, 246, 'at most one OE_i may be 1');
    }
    return s;
  }
  function busSvg() {
    return G.fig(740, 258, 'Two ways to build a shared bus for four registers. In (a) the outputs of all four go to one 4-to-1 multiplexer whose output is the bus. In (b) each register drives the bus through a tri-state buffer with its own output enable. In both, the bus runs to the input of every register', busPanel(0, 'mux') + G.divider(370, 10, 370, 250) + busPanel(370, 'tri'));
  }

  /** One bus wire with two tri-state drivers: one enabled, both enabled and disagreeing, none enabled. */
  function contentionSvg() {
    const panel = (ox, title, oeA, oeB, kind) => {
      let s = G.title(ox + 123, 22, title);
      const yb = 156;
      [[ox + 68, 'A', 1, oeA], [ox + 178, 'B', 0, oeB]].forEach(([x, nm, bit, oe]) => {
        const col = oe ? C.ink : C.muted;
        s += S.text(x, 50, nm + ' holds ' + bit, { size: 13, weight: 700, anchor: 'middle', color: col });
        s += S.text(x, 68, 'OE = ' + oe, { size: 12.5, weight: 700, anchor: 'middle', color: oe ? C.acc : C.muted });
        const tb = G.tri(x, 118, 'down', { s: 26, color: col, on: oe ? true : false });
        s += G.wire([[x, 76], tb.base], { color: col }) + G.wire([[x, 118], [x, yb]], { color: col, dash: oe ? null : '4 3' }) + tb.svg;
        if (oe) s += S.dot(x, yb, { color: C.wire });
      });
      s += G.wire([[ox + 24, yb], [ox + 222, yb]], { width: 3, color: kind === 'float' ? C.muted : C.wire, dash: kind === 'float' ? '6 5' : null });
      if (kind === 'ok') s += S.text(ox + 123, 184, 'bus = 1', { size: 13.5, weight: 700, anchor: 'middle', color: C.good }) + G.note(ox + 123, 204, 'B is disconnected (high impedance)');
      if (kind === 'fight') {
        s += G.arrow([[ox + 78, 142], [ox + 168, 142]], { color: C.ana, width: 3, head: 10 });
        s += S.text(ox + 123, 134, 'large current', { size: 12.5, weight: 700, anchor: 'middle', color: C.ana });
        s += S.text(ox + 123, 184, 'bus = ?  (bus contention)', { size: 13.5, weight: 700, anchor: 'middle', color: C.bad });
        s += G.note(ox + 123, 204, 'A pulls up to 1, B pulls down to 0');
      }
      if (kind === 'float') s += S.text(ox + 123, 184, 'bus floats', { size: 13.5, weight: 700, anchor: 'middle', color: C.warn }) + G.note(ox + 123, 204, 'nothing sets its level');
      return s;
    };
    const s = panel(0, 'One driver enabled', 1, 0, 'ok') + G.divider(247, 12, 247, 210) + panel(247, 'Two enabled, and they disagree', 1, 1, 'fight') + G.divider(494, 12, 494, 210) + panel(494, 'No driver enabled', 0, 0, 'float');
    return G.fig(740, 216, 'One bus wire with two tri-state drivers A, holding 1, and B, holding 0. With only A enabled the bus is 1. With both enabled a large current flows from A to B and the level is undefined: bus contention. With neither enabled the bus floats', s);
  }

  /** Worked example: the swap over one bus as a timing diagram, with sample contents. */
  function swapBusSvg() {
    const T = 3.6;
    const d = 0.06;
    const hl = { color: C.acc, stroke: C.acc };
    const ctl = { color: C.acc };
    const pulse = (k) => [[0, k === 0 ? 1 : 0]].concat(k === 0 ? [[1 + d, 0]] : [[k + d, 1], [k + 1 + d, 0]]);
    const rows = [
      { label: 'CLK', ev: G.clock(3, { t0: 1 }), color: C.muted },
      { label: 'S_1S_0', nameColor: C.acc, bus: [[0, 1 + d, '01', ctl], [1 + d, 2 + d, '10', ctl], [2 + d, 3 + d, '00', ctl]] },
      { label: 'bus', bus: [[0, 1 + d, 'R1 = 25'], [1 + d, 2 + d, 'R2 = 90'], [2 + d, 3 + d, 'R0 = 25']] },
      { label: 'LD_0', ev: pulse(0), color: C.acc },
      { label: 'LD_1', ev: pulse(1), color: C.acc },
      { label: 'LD_2', ev: pulse(2), color: C.acc },
      { label: 'R0', bus: [[0, 1 + d, '0'], [1 + d, T, '25', hl]] },
      { label: 'R1', bus: [[0, 2 + d, '25'], [2 + d, T, '90', hl]] },
      { label: 'R2', bus: [[0, 3 + d, '90'], [3 + d, T, '25', hl]] },
    ];
    const t = G.timing(92, 52, rows, { sw: 152, T, rh: 34 });
    let s = '';
    ['R0 ← R1', 'R1 ← R2', 'R2 ← R0'].forEach((rt, k) => {
      s += S.text(t.X(k + 0.5), 22, 'clock ' + (k + 1), { size: 12.5, weight: 700, anchor: 'middle', color: C.muted });
      s += S.text(t.X(k + 0.5), 40, rt, { size: 13, weight: 700, mono: true, anchor: 'middle', raw: true });
      s += t.guide(k + 1, 0, 8, { color: C.acc });
    });
    s += t.svg;
    return G.fig(660, 366, 'Timing diagram of the swap over one bus with R1 = 25, R2 = 90 and R0 = 0 at the start. Clock 1: select 01 puts R1 on the bus and LD0 loads 25 into R0. Clock 2: select 10 puts R2 on the bus and LD1 loads 90 into R1. Clock 3: select 00 puts R0 on the bus and LD2 loads 25 into R2', s);
  }

  /** The controller steps through its states and sends one control word per clock. */
  function controllerSvg() {
    let s = G.box(18, 40, 252, 132, { color: C.acc }) + S.text(144, 62, 'Controller', { size: 14, weight: 700, anchor: 'middle', color: C.acc });
    const xs = [70, 144, 218];
    xs.forEach((x, k) => {
      const on = k === 1;
      s += G.state(x, 112, 'T' + (k + 1), { r: 23, color: on ? C.acc : C.ink, fill: on ? 'var(--c-sim-bg)' : C.panel, width: on ? 2.8 : 2 });
      if (k < 2) s += G.arrow([[x + 24, 112], [xs[k + 1] - 25, 112]], { head: 7 });
    });
    s += G.note(144, 158, 'one state per clock; now in T2');
    s += S.text(430, 62, 'control word of state T2', { size: 13.5, weight: 700, anchor: 'middle' });
    const w = G.word(324, 92, [
      { name: 'S_1S_0', bits: '10', color: C.acc, sub: 'source: R2' },
      { name: 'LD_3', bits: '0' }, { name: 'LD_2', bits: '0' },
      { name: 'LD_1', bits: '1', color: C.acc, sub: 'load R1' },
      { name: 'LD_0', bits: '0' },
    ], { w: 30, h: 30, gap: 8 });
    s += w.svg;
    s += G.arrow([[270, 107], [w.x0 - 6, 107]], { color: C.acc, width: 2.4 }) + G.arrow([[w.x1 + 6, 107], [582, 107]], { color: C.acc, width: 2.4 });
    s += G.box(582, 40, 142, 132) + S.text(653, 62, 'Datapath', { size: 14, weight: 700, anchor: 'middle' });
    s += G.note(653, 92, 'R0 to R3 on one bus');
    s += S.text(653, 122, 'R1 ← R2', { size: 14.5, weight: 700, mono: true, anchor: 'middle', color: C.acc, raw: true });
    s += G.note(653, 146, 'at the next edge');
    return G.fig(740, 190, 'A controller with the states T1, T2 and T3, now in T2, sends the control word S1S0 = 10 and LD3 to LD0 = 0010 to the datapath of four registers on one bus, which therefore copies R2 into R1 at the next clock edge', s);
  }

  EL.lesson({
    id: 'register-transfers',
    subcategory: 'computer',
    title: 'Register transfers and microoperations',
    summary: 'A digital system described as data moving between registers: register transfer notation, conditional and simultaneous transfers, the four kinds of microoperation, and transfers through multiplexers or a shared bus — all driven by load and select signals from a controller.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Read and write register transfer statements, including conditional and simultaneous transfers, and say what hardware each one implies',
      'Sort microoperations into transfer, arithmetic, logic and shift, and use logic microoperations with masks to set, clear and toggle bits',
      'Design one bit of a register that can hold, load, increment or clear',
      'Connect registers through dedicated multiplexers or through one shared bus, and explain bus contention',
      'Work out the select and load signals a controller must give for a sequence of transfers',
    ],
    references: [
      { book: 'mano', where: 'Chapter 6, sections 6-1 to 6-10 (registers, register transfers and microoperations)' },
      { book: 'brown', where: 'Chapter 7, section 7.1 (bus structure)' },
      { book: 'hwang', where: 'Chapter 8 (registers and register files)' },
    ],
    tags: ['register transfer', 'RTL', 'microoperation', 'bus', 'tri-state', 'bus contention', 'load enable', 'control signals'],
    blocks: [
      {
        type: 'text',
        md:
          'Type **27** on a pocket calculator, press **+**, type **15**, press **=**. Inside, the 27 first sits in the display register. Pressing + copies it into a second register that holds the running total. When you press =, the chip adds the display register to the total register and puts the result back — all on one tick of its clock.\n\n' +
          'Seen this way, the calculator is not a tangle of gates but a handful of **registers** and a list of **moves** between them: copy this register there, add these two and store the sum here, clear that one. Every processor, from a 4-bit calculator chip to a server CPU, can be described like that. This lesson gives you the notation for the moves and the hardware that carries them out.',
      },
      { type: 'text', md: '## Registers and the clock edge' },
      {
        type: 'text',
        md:
          'A [[Register|register]] is a row of flip-flops sharing one clock. In the [Shift registers](#lesson-shift-registers) lesson you met the [[Load enable|load enable]] input: at a rising clock edge the register takes the word at its inputs if LD = 1, and keeps its old contents if LD = 0. That one feature is what everything below is built on.\n\n' +
          'Registers are named after their job — R0 to R3 for general registers, or names like TOTAL and DISPLAY. The bits of an 8-bit register R1 are numbered 7 (left, most significant) down to 0; $R1(3{:}0)$ means its low four bits and $R1(7)$ its sign bit.',
      },
      {
        type: 'figure',
        svg: regBlockSvg(),
        caption: 'A register in a block diagram is one box: a word goes in at D, the stored word is always visible at Q, and LD decides at each rising clock edge whether the box takes the new word or keeps the old one. The slash with an 8 stands for eight parallel wires.',
      },
      { type: 'text', md: '## Register transfer language' },
      {
        type: 'text',
        md:
          'A [[Register transfer|register transfer]] copies the contents of one register into another, possibly changing it on the way. [[Register transfer language|Register transfer language (RTL)]] writes each transfer as a statement with an arrow pointing to the destination. The statement describes what happens **at one clock edge**; until that edge the destination keeps its old value.',
      },
      {
        type: 'table',
        caption: 'The basic statements of register transfer notation',
        head: ['Statement', 'Meaning'],
        rows: [
          ['$R2 \\leftarrow R1$', 'At the next clock edge, copy R1 into R2. R1 itself does not change.'],
          ['$R0 \\leftarrow R1 + R2$', 'Add R1 and R2 and load the sum into R0 at the edge.'],
          ['$K_1\\!: R2 \\leftarrow R1$', 'Conditional: only at edges where the control condition $K_1$ is 1. Otherwise R2 keeps its value.'],
          ['$R1 \\leftarrow R2,\\ R2 \\leftarrow R1$', 'Simultaneous: the comma means both happen at the same edge.'],
          ['$R1(3{:}0) \\leftarrow R2(7{:}4)$', 'Only part of a register takes part.'],
          ['$R3 \\leftarrow M[R0]$', 'Load the memory word whose address is in R0.'],
          ['$R1 \\leftarrow R1 \\wedge R2$', 'Logic operations use ∧ (AND), ∨ (OR), ⊕ (XOR) and ¬ or a bar (NOT), so that + always means addition.'],
        ],
      },
      {
        type: 'text',
        md:
          'A conditional transfer turns directly into hardware. The data inputs of R2 are wired to the outputs of R1, and the load enable of R2 is driven by the condition. The condition comes from a [[Control unit|controller]] — a state machine whose output is 1 in the cycles where the transfer should happen.',
      },
      {
        type: 'formula',
        tex: R`K_1\!:\ R2 \leftarrow R1 \quad\Leftrightarrow\quad D_{R2} = R1, \qquad LD_{R2} = K_1`,
        caption: 'A conditional transfer is a data connection plus a load enable',
        where: [
          ['K_1', 'control condition: a signal from the controller, 1 in the cycles where the transfer must happen'],
          [R`D_{R2}`, 'the data inputs of register R2'],
          [R`LD_{R2}`, 'the load enable of R2: 1 = load at the next rising edge, 0 = hold'],
        ],
      },
      {
        type: 'figure',
        svg: condHwSvg(),
        caption: 'Hardware for $K_1\\!: R2 \\leftarrow R1$. Eight data wires run from R1 to R2; the controller drives the load enable. Both registers get the same clock — nothing is ever done to the clock itself.',
      },
      {
        type: 'figure',
        svg: condTimingSvg(),
        caption: 'The controller raises $K_1$ just after edge 2 and drops it after edge 3. R2 samples R1 = 37 at **edge 3**, the only edge that sees $K_1 = 1$. When R1 changes later, R2 keeps 37.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A controller makes $K_1 = 1$ for exactly one clock cycle, from just after edge 6 until just after edge 7. At which edge does $K_1\\!: R2 \\leftarrow R1$ take place?',
          choices: ['Edge 6', 'Edge 7', 'Both edge 6 and edge 7', 'Edge 8'],
          answer: 1,
          explain: 'The load enable is sampled at the rising edge. At edge 6, $K_1$ is still 0 (it rises a moment later). At **edge 7** it is 1, so R2 loads R1. Just after edge 7 it falls again, so edge 8 does nothing.',
        },
      },
      { type: 'text', md: '## Simultaneous transfers' },
      {
        type: 'text',
        md:
          'All flip-flops sample their inputs at the same edge and only then change. So in a statement such as $R1 \\leftarrow R2,\\ R2 \\leftarrow R1$ both registers read the **old** values, and the two registers swap in a single clock — no temporary register needed. In a program the same lines would run one after the other and the second would copy the already-changed value.\n\n' +
          'There is one rule. A register can receive **at most one** value at an edge. $R1 \\leftarrow R2,\\ R1 \\leftarrow R3$ in the same cycle is a conflict, unless the two transfers have conditions that are never true together ($K_1\\!: R1 \\leftarrow R2,\\ \\overline{K_1}\\!: R1 \\leftarrow R3$ is fine — it describes a multiplexer in front of R1).',
      },
      {
        type: 'figure',
        svg: swapSvg(),
        caption: 'Left: each register’s output is wired to the other’s input, so one edge exchanges the two contents. Right: when a register has two possible sources, the conditions become the select input of a multiplexer in front of it.',
      },
      {
        type: 'sim',
        id: 'rtl-stepper',
        params: { program: 'swap1' },
        caption: 'Register transfers clock by clock. The boxes above each register show the value waiting at its inputs, and the timing diagram the load signals. Try *Swap two registers in one clock*, *Rotate three registers* and *Conditional transfer*, then compare with *Swap over one bus*, which needs three clocks and a temporary register.',
      },
      { type: 'text', md: '## Four kinds of microoperation' },
      {
        type: 'text',
        md: 'An operation carried out on register contents in one clock cycle is a [[Microoperation|microoperation]]. Every one of them falls into one of four groups, and each group needs its own kind of hardware between the registers.',
      },
      {
        type: 'table',
        caption: 'The four kinds of microoperation and the hardware they need',
        head: ['Kind', 'Examples', 'Hardware'],
        rows: [
          ['Transfer', '$R2 \\leftarrow R1$', 'wires, a multiplexer or a bus'],
          ['Arithmetic', '$R0 \\leftarrow R1 + R2$, $R1 \\leftarrow R1 + 1$, $R2 \\leftarrow R2 - 1$, $R1 \\leftarrow \\overline{R1} + 1$', 'an adder, with a [[Controlled inverter|controlled inverter]] for subtraction'],
          ['Logic', '$R0 \\leftarrow R1 \\wedge R2$, $R0 \\leftarrow R1 \\oplus R2$, $R1 \\leftarrow \\overline{R1}$', 'one gate per bit — no carries between bits'],
          ['Shift', '$R1 \\leftarrow \\text{sl}\\ R1$, $R1 \\leftarrow \\text{sr}\\ R1$', 'wires shifted by one place, or a shift register'],
        ],
      },
      {
        type: 'figure',
        svg: microopsSvg(),
        caption: 'The four kinds on 4-bit words. A transfer and a shift need only wires. In the adder a carry (orange where it is 1) links every bit to the next one, so the bits cannot be worked out separately; the logic operation uses one gate per bit and nothing connects the columns.',
      },
      {
        type: 'text',
        md:
          'Logic microoperations are the tools for working on **single bits** of a word — the bits of a status register, the pixels of a display byte, the flags of a peripheral. The second operand is a **mask** that marks the bits to change:\n\n' +
          '* **Set** the marked bits: $R \\leftarrow R \\vee M$ (a 1 in the mask forces a 1).\n' +
          '* **Clear** them: $R \\leftarrow R \\wedge \\overline{M}$ (a 1 in the mask forces a 0).\n' +
          '* **Toggle** them: $R \\leftarrow R \\oplus M$ (a 1 in the mask inverts the bit).\n' +
          '* **Keep only** them: $R \\leftarrow R \\wedge M$ (everything else becomes 0).\n\n' +
          'In every case the bits where the mask is 0 pass through unchanged.',
      },
      {
        type: 'figure',
        svg: maskSvg(),
        caption: 'One register and one mask, four logic microoperations. The mask marks bits 5 to 2 (blue band); the orange cells are the ones each operation forces or inverts, and every other bit comes through as it was in R.',
      },
      {
        type: 'example',
        title: 'Setting, clearing and toggling bits',
        problem: 'A register CTRL = 0110 1010 holds the settings of a peripheral. Switch bit 0 on, switch bits 6 and 5 off and toggle bit 3. Write the microoperations with their masks and give the final value of CTRL.',
        steps: [
          'Set bit 0: $CTRL \\leftarrow CTRL \\vee 0000\\,0001$ gives 0110 1011.',
          'Clear bits 6 and 5: the mask marking them is 0110 0000, so AND with its complement 1001 1111: $CTRL \\leftarrow CTRL \\wedge 1001\\,1111$ gives 0000 1011.',
          'Toggle bit 3: $CTRL \\leftarrow CTRL \\oplus 0000\\,1000$ gives 0000 0011.',
          'Check the untouched bits: bits 7, 4, 2 and 1 had the values 0, 0, 0 and 1 at the start and still have them.',
        ],
        answer: 'Three logic microoperations (OR, AND with a complemented mask, XOR); CTRL = 0000 0011 = 3.',
        figure: { svg: ctrlGivenSvg(), caption: 'CTRL as given, with the bits that have to change.' },
        solved: { svg: ctrlSolvedSvg(), caption: 'Each mask touches only its own bits: the 1 of the OR mask, the 0s of the AND mask and the 1 of the XOR mask. Everything else passes straight down.' },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Which microoperation clears bits 3 to 0 of R1 and leaves bits 7 to 4 unchanged?',
          choices: ['$R1 \\leftarrow R1 \\wedge 1111\\,0000$', '$R1 \\leftarrow R1 \\vee 0000\\,1111$', '$R1 \\leftarrow R1 \\oplus 0000\\,1111$', '$R1 \\leftarrow R1 \\wedge 0000\\,1111$'],
          answer: 0,
          explain: 'AND with 0 gives 0 and AND with 1 passes the bit, so the mask needs 0s in the low four places and 1s elsewhere: 1111 0000. OR with 0000 1111 would **set** the low bits, XOR would toggle them, and AND with 0000 1111 would keep the low bits and clear the high ones.',
        },
      },
      { type: 'text', md: '## Microoperations on a single register' },
      {
        type: 'text',
        md:
          'Some registers carry their own microoperations: a counter can increment, a shift register can shift, many registers can clear themselves. Such a register is built from identical one-bit **cells**. Each cell has a [[Multiplexer|multiplexer]] in front of its flip-flop that chooses the next value of the bit — exactly like the load-enable multiplexer, only with more inputs.',
      },
      {
        type: 'figure',
        svg: cellSvg(),
        caption: 'Bit *i* of a register with four microoperations. The select inputs $S_1S_0$ choose hold (00: the bit feeds back), load (01), increment (10) or clear (11). For increment, the XOR adds the carry $c_i$ from the bit below and the AND passes a carry on to the bit above.',
      },
      {
        type: 'formula',
        tex: R`\text{increment: } Q_i^{+} = Q_i \oplus c_i, \qquad c_{i+1} = Q_i \cdot c_i, \qquad c_0 = 1`,
        caption: 'Adding 1 is a half adder per bit: the carry runs up the cells while it meets 1s',
        where: [['Q_i', 'bit i of the register now'], [R`Q_i^{+}`, 'bit i after the clock edge'], ['c_i', 'carry into bit i; the carry into bit 0 is the 1 being added']],
      },
      {
        type: 'figure',
        svg: incrementSvg(),
        caption: 'Incrementing 75. The carry $c_i$ stays 1 only while every lower bit is 1, so it runs up through the 1s at the right-hand end and dies at the first 0: that 0 becomes 1 and the 1s below it become 0.',
      },
      {
        type: 'table',
        caption: 'The select code of the cell and the microoperation it gives the whole register',
        head: ['$S_1S_0$', 'Next value of every bit', 'Register transfer'],
        rows: [
          ['00', '$Q_i$ (hold)', '(nothing changes)'],
          ['01', '$IN_i$', '$R \\leftarrow IN$'],
          ['10', '$Q_i \\oplus c_i$', '$R \\leftarrow R + 1$'],
          ['11', '0', '$R \\leftarrow 0$'],
        ],
      },
      {
        type: 'reveal',
        title: 'Serial transfers: one bit per clock',
        md:
          'When two shift registers are connected output to input, a word can move from one to the other one bit per clock — eight clocks for a byte instead of one, but over a single wire. This [[Serial transmission|serial transfer]] is what the [Shift registers](#lesson-shift-registers) lesson showed; in RTL it is written as a shift repeated $n$ times. Serial microoperations work the same way: a [[Serial adder|serial adder]] adds two words bit by bit with one full adder and a carry flip-flop, trading speed for hardware.',
      },
      { type: 'text', md: '## Moving data: dedicated multiplexers or a shared bus' },
      {
        type: 'text',
        md:
          'Now connect four registers so that any one can be copied into any other. There are two ways to do it.\n\n' +
          '**A multiplexer for every register.** Each register gets its own multiplexer that chooses which of the others it loads from. Every register can be loaded from a different source at the same edge, so many transfers happen at once. But the hardware grows quickly: with $n$ registers of $w$ bits, each of the $n$ multiplexers needs $n-1$ data inputs per bit.\n\n' +
          '**One shared bus.** A [[Bus|bus]] is a set of $w$ wires that all registers can read. A single multiplexer puts the chosen source register on it, and every register whose load enable is 1 takes the bus value at the edge. Only one source per clock — but any number of destinations.',
      },
      {
        type: 'formula',
        tex: R`\text{dedicated: } n\,(n-1)\,w \qquad \text{bus: } n\,w \quad \text{multiplexer data inputs}`,
        caption: 'Hardware cost, counted as data inputs of multiplexers',
        where: [['n', 'number of registers'], ['w', 'bits per register'], [R`n\,(n-1)\,w`, 'every register chooses among the other n − 1'], [R`n\,w`, 'one n-input multiplexer per bus wire']],
      },
      {
        type: 'figure',
        svg: dedicatedSvg(),
        caption: 'Dedicated multiplexers for four 8-bit registers: each register picks its own source with its own select code, which is fast and flexible but needs a multiplexer input for every possible path.',
      },
      {
        type: 'text',
        md:
          'For four 8-bit registers that is 96 inputs against 32; for sixteen 32-bit registers, 7680 against 512. That is why processors connect their registers with a few buses rather than with every possible path.\n\n' +
          'The bus can also be built without a multiplexer: every register drives the bus wires through [[Tri-state buffer|tri-state buffers]], and only the one whose output enable is 1 actually drives them; the others are in high impedance. That is how chips share the data bus of a memory ([Memory basics](#lesson-memory-basics)). The danger is [[Bus contention|bus contention]]: if two drivers are enabled and disagree, one pulls a wire to 1 while the other pulls it to 0. The wire ends at an undefined level, a large current flows from supply to ground through both drivers, and the chips heat up. If no driver is enabled, the bus **floats** and its value is unknown.',
      },
      {
        type: 'figure',
        svg: busSvg(),
        caption: 'A shared bus for four registers. In (a) the select inputs $S_1S_0$ of one multiplexer choose the source; in (b) at most one output enable $OE_i$ may be 1. In both, the registers with $LD_i = 1$ load the bus value at the clock edge.',
      },
      {
        type: 'figure',
        svg: contentionSvg(),
        caption: 'One wire of a tri-state bus with two drivers. Exactly one enabled driver sets the level. Two enabled drivers that disagree fight each other: the level is undefined and a large current flows from the supply through one driver and to ground through the other. With no driver enabled nothing holds the wire.',
      },
      {
        type: 'sim',
        id: 'register-bus-transfer',
        params: {},
        caption: 'A bus between four registers. With the multiplexer, choose the source with $S_1S_0$; with tri-state buffers, switch the output enables yourself — and try enabling two drivers that disagree. Set the load enables and press *Clock ↑* to transfer.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Inside an FPGA there are no tri-state buses',
        md: 'Modern FPGAs and most chips use multiplexers for all internal buses; tri-state buffers survive only at the pins, where separate chips share wires. If you describe a tri-state bus inside an FPGA design, the synthesis tool quietly turns it into multiplexers.',
      },
      {
        type: 'example',
        title: 'Swapping two registers over one bus',
        problem: 'Four registers R0–R3 share the multiplexer bus of figure (a): $S_1S_0$ selects the source and $LD_3 \\dots LD_0$ are the load enables. Swap R1 and R2, using R0 as a temporary register. Give the RTL and the control signals for every clock.',
        steps: [
          'Only one value can be on the bus per clock, so a swap needs a temporary: three transfers, $R0 \\leftarrow R1$, then $R1 \\leftarrow R2$, then $R2 \\leftarrow R0$.',
          'Clock 1, $R0 \\leftarrow R1$: R1 on the bus, so $S_1S_0 = 01$; load R0, so $LD_3LD_2LD_1LD_0 = 0001$.',
          'Clock 2, $R1 \\leftarrow R2$: $S_1S_0 = 10$, $LD = 0010$. R1 is overwritten — but its old value is safe in R0.',
          'Clock 3, $R2 \\leftarrow R0$: $S_1S_0 = 00$, $LD = 0100$.',
        ],
        answer: 'Three clocks with the control signals (S₁S₀, LD₃…LD₀) = (01, 0001), (10, 0010), (00, 0100). With a multiplexer in front of each register the swap would take one clock.',
        solved: { svg: swapBusSvg(), caption: 'The three clocks with sample contents R1 = 25, R2 = 90 and R0 = 0. In each clock the select code puts one register on the bus and one load enable is 1; the register named by that load enable takes the bus value at the edge that ends the clock (blue).' },
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'On a single shared bus, $R1 \\leftarrow R2$ and $R3 \\leftarrow R2$ can be done in the same clock cycle.',
          answer: true,
          explain: 'Both transfers have the same **source**. R2 is put on the bus once, and $LD_1 = LD_3 = 1$ load it into both registers at the same edge. What a single bus cannot do is carry two different sources in one cycle.',
        },
      },
      { type: 'text', md: '## Who drives the load and select signals?' },
      {
        type: 'text',
        md:
          'In the example the control signals were worked out by hand for each clock. In a real system a **controller** produces them: a state machine with one state (or one step) per clock, whose outputs are the [[Control signal|control signals]] — select codes for multiplexers, output enables, load enables. The set of all control-signal values for one clock is a [[Control word|control word]]. The registers, multiplexers and function units that the control word steers form the [[Datapath|datapath]].\n\n' +
          'This split — a datapath that can perform microoperations and a controller that decides which one happens in each cycle — is the subject of the next two lessons: [Datapaths, ALUs and shifters](#lesson-datapath-alu) builds a datapath with a control word, and [Control units](#lesson-control-unit) builds the controllers.',
      },
      {
        type: 'figure',
        svg: controllerSvg(),
        caption: 'The controller of the swap in its second state. All its outputs for this clock, written side by side, are the control word; the datapath does whatever the word says at the next edge, and the controller moves on to T3.',
      },
      {
        type: 'table',
        caption: 'The swap as a controller would produce it: one row per state, one column per control signal',
        head: ['State', 'RTL', '$S_1S_0$', '$LD_3$', '$LD_2$', '$LD_1$', '$LD_0$'],
        rows: [
          ['T1', '$R0 \\leftarrow R1$', '01', '0', '0', '0', '1'],
          ['T2', '$R1 \\leftarrow R2$', '10', '0', '0', '1', '0'],
          ['T3', '$R2 \\leftarrow R0$', '00', '0', '1', '0', '0'],
        ],
      },
      {
        type: 'text',
        md: 'Hardware description languages describe register transfers almost word for word. A clocked process (VHDL) or `always` block (Verilog) is the clock edge; an `if` around an assignment is the condition; and all assignments in the block take effect together at the edge, which is exactly the simultaneous transfer of RTL.',
      },
      {
        type: 'code',
        caption: 'Conditional and simultaneous transfers in VHDL and Verilog. The swap works because both assignments read the values from before the edge (VHDL signal assignment, Verilog non-blocking <=).',
        variants: [
          {
            lang: 'vhdl',
            code:
              '-- r1, r2 : std_logic_vector(7 downto 0)\n' +
              'process (clk)\n' +
              'begin\n' +
              '  if rising_edge(clk) then\n' +
              '    if swap = \'1\' then\n' +
              '      r1 <= r2;     -- R1 <- R2, R2 <- R1:\n' +
              '      r2 <= r1;     -- both read the old values\n' +
              '    elsif k1 = \'1\' then\n' +
              '      r2 <= r1;     -- K1: R2 <- R1\n' +
              '    end if;\n' +
              '  end if;\n' +
              'end process;',
            mark: [6, 7, 9],
          },
          {
            lang: 'verilog',
            code:
              '// reg [7:0] r1, r2;\n' +
              'always @(posedge clk)\n' +
              '  if (swap) begin\n' +
              '    r1 <= r2;   // R1 <- R2, R2 <- R1:\n' +
              '    r2 <= r1;   // both read the old values\n' +
              '  end\n' +
              '  else if (k1)\n' +
              '    r2 <= r1;   // K1: R2 <- R1',
            mark: [4, 5, 8],
          },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Blocking assignments break the swap',
        md: 'In Verilog, writing `r1 = r2; r2 = r1;` with the blocking `=` makes the second line read the **new** r1, so both registers end up with the old r2. Use `<=` for every register in a clocked block.',
      },
      {
        type: 'keypoints',
        title: 'Key points',
        items: [
          'A register transfer such as $R2 \\leftarrow R1$ happens at a clock edge; until then the destination keeps its value.',
          'A conditional transfer $K\\!: R2 \\leftarrow R1$ is a data connection plus the load enable $LD_{R2} = K$. The clock is never gated.',
          'Transfers separated by commas happen at the same edge and all read the old values, so two registers can swap in one clock. A register may receive only one value per edge.',
          'Microoperations are transfers, arithmetic (adder), logic (a gate per bit) or shifts. Masks with OR, AND and XOR set, clear and toggle chosen bits.',
          'A register cell puts a multiplexer in front of each flip-flop to choose hold, load, increment, clear or shift.',
          'Dedicated multiplexers allow many transfers per clock but cost about $n(n-1)w$ inputs; one bus costs $n\\,w$ but carries one source per clock.',
          'On a tri-state bus exactly one driver may be enabled: two enabled drivers that disagree cause bus contention, none leaves the bus floating.',
          'A controller drives the select and load signals; their values for one clock form a control word.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'What does the statement $K_2\\!: R3 \\leftarrow R3 + 1$ describe?',
        choices: ['R3 is incremented at every clock edge at which $K_2 = 1$', 'R3 is incremented once, as soon as $K_2$ rises', 'R3 and $K_2$ are both incremented', 'R3 is incremented at every edge, and $K_2$ is set when it overflows'],
        answer: 0,
        explain: 'The part before the colon is a control condition. The transfer $R3 \\leftarrow R3 + 1$ happens at each clock edge where the condition is 1; at the other edges R3 holds. Nothing happens “as soon as” a control signal changes — only at edges.',
      },
      {
        type: 'tf',
        q: 'To carry out $R1 \\leftarrow R2,\\ R2 \\leftarrow R1$ in one clock, a temporary register is needed, just as in a program.',
        answer: false,
        explain: 'All flip-flops sample their inputs at the same edge, so both registers load the **old** value of the other. The swap takes one clock with two direct paths (or two multiplexers). A temporary is only needed when the data must pass through a single bus one value at a time.',
      },
      {
        type: 'multi',
        q: 'Which of these are **logic** microoperations?',
        choices: ['$R0 \\leftarrow R1 \\wedge R2$', '$R1 \\leftarrow \\overline{R1}$', '$R2 \\leftarrow R2 + 1$', '$R3 \\leftarrow R3 \\oplus R0$', '$R1 \\leftarrow \\text{sr}\\ R1$'],
        answer: [0, 1, 3],
        explain: 'AND, NOT and XOR work on each bit separately — logic microoperations. Adding 1 is arithmetic (carries run between bits), and sr is a shift.',
      },
      {
        type: 'numeric',
        q: 'R1 = 0110 1100. After $R1 \\leftarrow R1 \\oplus 0000\\,1111$ and then $R1 \\leftarrow R1 \\wedge 1111\\,1100$, what is R1 as an unsigned decimal number?',
        answer: 96,
        tolerance: 0,
        calc: { base: 'bin', value: '01100000', to: 'dec', label: 'The result 0110 0000 in decimal' },
        explain: 'XOR with 0000 1111 toggles the low four bits: 0110 1100 → 0110 0011. AND with 1111 1100 clears the two lowest bits: 0110 0000 = 64 + 32 = **96**.',
      },
      {
        type: 'mcq',
        q: 'Two registers drive a shared bus through tri-state buffers, and both output enables are 1. One register holds 1111 0000, the other 1010 1010. What happens on the bus?',
        choices: ['Bus contention: on the bits where they disagree the level is undefined and a large current flows between the drivers', 'The bus carries the OR of the two words', 'The bus carries the AND of the two words', 'The bus floats in high impedance'],
        answer: 0,
        explain: 'Tri-state drivers do not combine values. On bits 6, 4, 3 and 1 (where the words differ) one driver pulls high while the other pulls low — **bus contention**: an undefined level and a supply-to-ground current through both drivers. The bus floats only when **no** driver is enabled.',
      },
      {
        type: 'numeric',
        q: 'Eight 16-bit registers are to be connected so that any register can be loaded from any other. Counting multiplexer data inputs, how many does a single shared bus need?',
        answer: 128,
        tolerance: 0,
        calc: '8*16',
        explain: 'One 8-to-1 multiplexer per bus wire: $n\\,w = 8 \\times 16 = 128$ data inputs. Dedicated multiplexers would need $n(n-1)w = 8 \\times 7 \\times 16 = 896$.',
      },
      {
        type: 'order',
        q: 'Put the transfers in order to swap R1 and R2 over one shared bus, with R0 as the temporary register.',
        items: ['$R0 \\leftarrow R1$', '$R1 \\leftarrow R2$', '$R2 \\leftarrow R0$'],
        explain: 'First save R1 in R0, then overwrite R1 with R2, then copy the saved value into R2. Any other order destroys a value before it is saved.',
      },
      {
        type: 'match',
        q: 'Match each kind of microoperation with the hardware it needs.',
        pairs: [['Transfer', 'Wires, a multiplexer or a bus'], ['Arithmetic', 'An adder'], ['Logic', 'One gate per bit'], ['Shift', 'Connections moved by one bit position']],
        explain: 'A transfer only needs a path; arithmetic needs carries between bits (an adder); logic works bit by bit; a shift connects bit $i$ to bit $i \\pm 1$.',
      },
      { type: 'gen', exercise: 'rtl-sequence-result' },
      { type: 'gen', exercise: 'rtl-control-signals' },
    ],
  });
})();
