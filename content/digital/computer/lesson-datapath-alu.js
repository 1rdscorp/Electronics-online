/* Digital → Computer design — lesson: Datapaths, ALUs and shifters */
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

  /**
   * The datapath of this course (the same layout as the datapath-control-word bench), 720 × 478.
   * hi (optional): {on: [keys of the wires in use: A, B, K, mux, sh, memIn, addr, F, memOut, wb, flags], val: {SA: '10', …}
   * (values written beside the control names), src: [register numbers read], dst (register written), bk, mr (multiplexer
   * inputs chosen), alu (text in the ALU)}: the wires in use are drawn in the accent color and the others are grayed.
   */
  function datapath(hi) {
    const on = (k) => !!hi && hi.on.includes(k);
    const col = (k) => (on(k) ? C.acc : hi ? C.muted : C.wire);
    const W = (k, pts, o) => G.wire(pts, Object.assign({ color: col(k), width: on(k) ? 3.2 : 2, arrow: true, head: on(k) ? 10 : 8 }, o));
    const ctl = (x, y, name, anchor) => S.text(x, y, name + (hi && hi.val[name] != null ? ' = ' + hi.val[name] : ''), { size: 13.5, weight: 700, anchor: anchor || 'end', color: C.acc });
    let s = '';
    // register file
    s += S.rect(200, 30, 440, 86, { rx: 9, color: C.line, fill: 'none', width: 1.6 });
    s += S.text(200, 21, 'register file (4 × 8 bits)', { size: 12.5, weight: 700, color: C.muted });
    for (let i = 0; i < 4; i++) {
      const src = hi && hi.src.includes(i), dst = hi && hi.dst === i;
      s += G.reg(212 + 104 * i, 46, 92, 48, 'R' + i, { color: dst ? C.good : src ? C.acc : C.ink, tint: dst ? C.good : src ? C.acc : null, width: src || dst ? 2.6 : 2 }).svg;
    }
    s += S.text(322, 110, 'A', { size: 12, weight: 700, anchor: 'middle', color: C.muted }) + S.text(522, 110, 'B', { size: 12, weight: 700, anchor: 'middle', color: C.muted });
    s += S.text(650, 58, 'D', { size: 12, weight: 700, color: C.muted });
    s += ctl(314, 140, 'SA') + ctl(514, 140, 'SB');
    s += hi ? S.text(640, 21, 'DST = ' + hi.val.DST + ',  WE = ' + hi.val.WE, { size: 13.5, weight: 700, anchor: 'end', color: C.acc }) : S.text(640, 21, 'DST, WE', { size: 13.5, weight: 700, anchor: 'end', color: C.acc });
    // bus A down to the ALU; bus B, the constant K and the B multiplexer
    s += W('A', [[322, 116], [322, 330]]) + S.line(315, 170, 329, 160, { color: C.muted, width: 1.6 }) + S.text(334, 170, '8', { size: 12, weight: 700, color: C.muted });
    s += W('B', [[522, 116], [522, 170]]);
    s += G.box(548, 128, 44, 26, { rx: 5, color: on('K') ? C.acc : C.ink }) + S.text(570, 146, 'K', { size: 13.5, weight: 700, anchor: 'middle' });
    s += W('K', [[570, 154], [570, 170]], { head: 6 });
    const mb = G.muxV(486, 170, 120, 30, { n: 2, sel: hi ? hi.bk : null });
    s += ctl(480, 190, 'BK');
    // shifter, then around to the B input of the ALU
    s += W('mux', [[546, 200], [546, 228]]);
    s += W('sh', [[546, 258], [546, 300], [478, 300], [478, 330]]);
    s += ctl(494, 248, 'SH');
    // memory: data in (hops over bus A), address, data out
    s += S.dot(546, 213, { color: col('mux') }) + G.hop(546, 180, 213, 322, { color: col('memIn'), width: on('memIn') ? 3.2 : 2, arrow: true, head: on('memIn') ? 10 : 8 });
    s += S.text(250, 206, 'data in', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    s += S.dot(322, 262, { color: col('A') }) + W('addr', [[322, 262], [180, 262]]);
    s += S.text(250, 255, 'address', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    s += G.box(20, 170, 160, 170, { rx: 8, color: on('memIn') || on('memOut') ? C.acc : C.ink });
    s += S.text(100, 252, 'Memory', { size: 14.5, weight: 700, anchor: 'middle' }) + S.text(100, 272, '16 × 8 bits', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    s += ctl(100, 194, 'MW', 'middle');
    s += W('memOut', [[100, 340], [100, 404], [351.8, 404], [351.8, 420]]);
    s += S.text(226, 397, 'data out', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    // ALU, flags, write-back multiplexer
    const al = G.alu(270, 330, 260, 62, { label: (hi && hi.alu) || 'ALU', color: hi ? C.acc : C.ink, tint: hi ? C.acc : null });
    s += ctl(284, 366, 'FN');
    s += W('flags', [al.right, [566, al.right[1]]], { color: on('flags') ? C.ana : hi ? C.muted : C.wire, width: 2 });
    s += G.box(566, 344, 104, 34, { rx: 6, color: C.ana }) + S.text(618, 366, 'Z N C V', { size: 13.5, weight: 700, mono: true, anchor: 'middle' });
    s += S.text(618, 396, 'status flags', { size: 12.5, weight: 700, anchor: 'middle', color: C.ana });
    s += W('F', [[400, 392], [400, 420]]) + S.text(410, 411, 'F', { size: 13, weight: 700, color: C.muted });
    const md = G.muxV(316, 420, 120, 30, { n: 2, labels: ['1', '0'], sel: hi ? (hi.mr ? 0 : 1) : null });
    s += ctl(308, 440, 'MR');
    s += W('wb', [[376, 450], [376, 466], [692, 466], [692, 70], [640, 70]]);
    s += S.text(560, 458, 'write data', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    s += mb.svg + md.svg + al.svg;
    s += G.box(500, 228, 92, 30, { rx: 5, color: on('sh') ? C.acc : C.ink }) + S.text(546, 248, (hi && hi.shifter) || 'Shifter', { size: 13, weight: 700, anchor: 'middle' });
    return s;
  }
  function datapathSvg() {
    return G.fig(720, 478, 'Datapath: a register file of four 8-bit registers with read ports A and B and write port D; a multiplexer that can replace the B operand by a constant K; a shifter; an ALU with the status flags Z, N, C and V; a memory addressed by bus A; and a write-back multiplexer that sends the ALU result F or the memory word back to the register file', datapath(null));
  }

  /** Inside the register file: decoder for the write port, two multiplexers for the read ports. */
  function regFileSvg() {
    let s = G.box(140, 30, 430, 40, { rx: 6 }) + S.text(355, 55, '2-to-4 decoder, enabled by WE', { size: 13.5, weight: 700, anchor: 'middle' });
    s += G.arrow([[96, 42], [140, 42]], { color: C.acc }) + G.ctl(90, 47, 'DST', { anchor: 'end' });
    s += G.arrow([[96, 60], [140, 60]], { color: C.acc }) + G.ctl(90, 65, 'WE', { anchor: 'end' });
    const cx = (i) => 196 + 108 * i;
    const ma = G.muxV(80, 282, 200, 36, { n: 4 });
    const mb = G.muxV(392, 282, 200, 36, { n: 4 });
    s += G.wire([[40, 108], [cx(3) - 18, 108]], { width: 2.6 }) + S.text(40, 100, 'write data D', { size: 12.5, weight: 700 });
    for (let i = 0; i < 4; i++) {
      const y = 204 + 13 * i;
      s += G.wire([[70, y], [600, y]], { width: 1.6 });
      s += S.dot(cx(i) - 18, 108) + G.arrow([[cx(i) - 18, 108], [cx(i) - 18, 132]], { head: 7, width: 2.2 });
      s += G.arrow([[cx(i) + 18, 70], [cx(i) + 18, 132]], { color: C.acc, head: 7, width: 1.8 }) + G.ctl(cx(i) + 25, 94, 'LD_' + i, { size: 13.5 });
      s += G.reg(cx(i) - 44, 132, 88, 44, 'R' + i).svg;
      s += G.wire([[cx(i) - 20, 176], [cx(i) - 20, y]]) + S.dot(cx(i) - 20, y);
      s += S.dot(ma.ins[i][0], y, { r: 3 }) + G.wire([[ma.ins[i][0], y], ma.ins[i]], { width: 1.6 });
      s += S.dot(mb.ins[i][0], y, { r: 3 }) + G.wire([[mb.ins[i][0], y], mb.ins[i]], { width: 1.6 });
    }
    s += ma.svg + mb.svg;
    s += G.arrow([ma.out, [ma.out[0], 356]], { width: 2.4 }) + S.text(ma.out[0] + 10, 350, 'read port A', { size: 13, weight: 700 });
    s += G.arrow([mb.out, [mb.out[0], 356]], { width: 2.4 }) + S.text(mb.out[0] + 10, 350, 'read port B', { size: 13, weight: 700 });
    s += G.arrow([[ma.right[0] + 30, ma.right[1]], ma.right], { color: C.acc, head: 7, width: 1.8 }) + G.ctl(ma.right[0] + 35, ma.right[1] + 5, 'SA');
    s += G.arrow([[mb.right[0] + 30, mb.right[1]], mb.right], { color: C.acc, head: 7, width: 1.8 }) + G.ctl(mb.right[0] + 35, mb.right[1] + 5, 'SB');
    return G.fig(660, 364, 'Register file: a decoder turns the destination address DST and the write enable WE into one load enable per register, all four registers receive the write data, and two 4-to-1 multiplexers select the registers that appear at read ports A and B', s);
  }

  /** Reading and writing the same register in one cycle: R1 ← R1 + R2, twice. */
  function sameCycleSvg() {
    const T = 2.75, d = 0.06, st = 0.26;
    const hl = { color: C.acc, stroke: C.acc };
    const rows = [
      { label: 'CLK', ev: G.clock(2, { t0: 1 }), color: C.muted },
      { label: 'R1', bus: [[0, 1 + d, '20'], [1 + d, 2 + d, '25', hl], [2 + d, T, '30', hl]] },
      { label: 'R2', bus: [[0, T, '5']] },
      { label: 'F', nameColor: C.ana, bus: [[0, 1 + d, '25', { color: C.ana }], [1 + d, 1 + st, '…', { color: C.muted }], [1 + st, 2 + d, '30', { color: C.ana }], [2 + d, 2 + st, '…', { color: C.muted }], [2 + st, T, '35', { color: C.ana }]] },
    ];
    const t = G.timing(118, 50, rows, { sw: 196, T, rh: 40 });
    let s = '';
    [1, 2].forEach((k) => (s += t.guide(k, 0, 3, { color: C.acc }) + S.text(t.X(k), 38, 'edge ' + k, { size: 12.5, weight: 700, anchor: 'middle', color: C.acc })));
    s += S.text(t.X(0.5), 24, 'R1 ← R1 + R2', { size: 13, weight: 700, mono: true, anchor: 'middle', raw: true }) + S.text(t.X(1.5), 24, 'R1 ← R1 + R2', { size: 13, weight: 700, mono: true, anchor: 'middle', raw: true });
    s += t.svg;
    s += S.text(106, t.mid(1) + 20, '(port A)', { size: 12, weight: 600, anchor: 'end', color: C.muted }) + S.text(106, t.mid(2) + 20, '(port B)', { size: 12, weight: 600, anchor: 'end', color: C.muted });
    s += S.text(106, t.mid(3) + 20, '= A + B', { size: 12, weight: 600, anchor: 'end', color: C.ana });
    // the result is written into R1 at the edge
    [1, 2].forEach((k) => (s += G.arrow([[t.X(k) - 26, t.mid(3) - 12], [t.X(k) + 14, t.mid(1) + 13]], { color: C.ana, head: 7, width: 1.8 })));
    s += G.note(118 + (T * 196) / 2, t.bottom + 22, 'all cycle long the ALU sees the old R1; the sum goes into R1 only at the edge');
    return G.fig(680, 244, 'Timing diagram of R1 gets R1 plus R2 carried out twice with R2 = 5. Before edge 1 register R1 holds 20 and the ALU output F is 25; at edge 1 R1 becomes 25 and F settles to 30; at edge 2 R1 becomes 30', s);
  }

  /** The ALU: B-input logic and adder, logic unit, output multiplexer, flags. */
  function aluSvg() {
    const box = (x, y, w, h, t1, fx) => G.box(x, y, w, h, { rx: 7 }) + S.text(x + w / 2, y + 20, t1, { size: 13.5, weight: 700, anchor: 'middle' }) + (fx ? S.fx(x + w / 2, y + 40, fx, { size: 14, anchor: 'middle', color: C.muted }) : '');
    const cin = (x, y, to, lab) => G.arrow([[x, y], [to, y]], { color: C.acc, head: 7, width: 1.8 }) + S.fx(x + 6, y + 5, lab, { size: 15, color: C.acc });
    let s = S.text(130, 18, 'A', { size: 15, weight: 700, anchor: 'middle' }) + S.text(475, 18, 'B', { size: 15, weight: 700, anchor: 'middle' });
    // A to the logic unit and (hopping over the B wire) to the adder
    s += G.wire([[130, 24], [130, 116]], { width: 2.2 }) + S.dot(130, 116) + G.arrow([[130, 116], [130, 154]], { width: 2.2 });
    s += G.hop(130, 380, 116, 200, { width: 2.2 }) + G.arrow([[380, 116], [380, 154]], { width: 2.2 });
    // B to the B-input logic and to the logic unit
    s += G.wire([[475, 24], [475, 36]], { width: 2.2 }) + S.dot(475, 36) + G.arrow([[475, 36], [475, 54]], { width: 2.2 });
    s += G.arrow([[475, 36], [200, 36], [200, 154]], { width: 2.2 });
    s += box(395, 54, 160, 50, 'B-input logic', 'Y_i = (B_i·E) ⊕ I');
    s += cin(604, 70, 555, 'E = f_2') + cin(604, 92, 555, 'I = f_1');
    s += G.arrow([[475, 104], [475, 154]], { width: 2.2 }) + S.fx(484, 134, 'Y', { size: 15, color: C.muted });
    s += box(330, 154, 225, 50, '8-bit adder', 'A + Y + C_{in}');
    s += cin(604, 179, 555, 'C_{in} = f_0');
    s += box(60, 154, 200, 50, 'Logic unit', '');
    s += S.text(160, 194, 'AND, OR, XOR, NOT …', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    s += G.arrow([[22, 228], [80, 228], [80, 204]], { color: C.acc, head: 7, width: 1.8 }) + S.fx(22, 248, 'f_2f_1f_0', { size: 15, color: C.acc });
    // output multiplexer
    const m = G.muxV(255, 256, 200, 34, { n: 2, labels: ['1', '0'] });
    s += G.arrow([[160, 204], [160, 232], [m.ins[0][0], 232], m.ins[0]], { width: 2.2 }) + G.arrow([[420, 204], [420, 232], [m.ins[1][0], 232], m.ins[1]], { width: 2.2 });
    s += m.svg + G.arrow([[m.left[0] - 34, m.left[1]], m.left], { color: C.acc, head: 7, width: 1.8 }) + S.fx(m.left[0] - 40, m.left[1] + 5, 'f_3', { size: 15, anchor: 'end', color: C.acc });
    s += G.arrow([m.out, [m.out[0], 388]], { width: 2.4 }) + S.text(m.out[0] - 10, 384, 'F', { size: 15, weight: 700, anchor: 'end' });
    // flags
    s += S.dot(m.out[0], 342) + G.arrow([[m.out[0], 342], [470, 342]], { color: C.ana, width: 1.8, head: 7 });
    s += S.text(412, 334, 'all bits of F', { size: 12, weight: 600, anchor: 'middle', color: C.muted });
    s += G.arrow([[535, 204], [535, 322]], { color: C.ana, width: 1.8, head: 7 }) + S.fx(544, 268, 'c_8, c_7', { size: 15, color: C.ana });
    s += G.box(470, 322, 160, 40, { rx: 7, color: C.ana }) + S.text(550, 348, 'Z   N   C   V', { size: 14.5, weight: 700, mono: true, anchor: 'middle', raw: true });
    s += S.text(550, 382, 'status flags', { size: 12.5, weight: 700, anchor: 'middle', color: C.ana });
    return G.fig(700, 396, 'ALU: the B-input logic, controlled by E and I, feeds an 8-bit adder with carry input; a logic unit works beside it on A and B; a multiplexer controlled by f3 picks the result F; the flags Z, N, C and V are formed from F and from the two highest carries of the adder', s);
  }

  /** One bit of the arithmetic half, and what the B-input logic makes of B. */
  function sliceSvg() {
    let s = G.title(228, 22, 'Bit i of the arithmetic half');
    const ag = S.gate('and', 104, 112, { h: 40 });
    const xg = S.gate('xor', 196, 122, { h: 40 });
    const fa = G.block(300, 62, 104, 120, {
      title: ['full', 'adder'],
      left: [{ n: '', at: 0.2, len: 44, lab: 'A_i' }, { n: '', at: 0.5, len: 0 }],
      right: [{ n: '', at: 0.5, len: 24, lab: 'F_i' }],
      top: [{ n: '', at: 0.5, len: 26 }],
      bottom: [{ n: '', at: 0.5, len: 26 }],
    });
    s += G.wire([[78, ag.ins[0][1]], ag.ins[0]]) + S.fx(72, ag.ins[0][1] + 5, 'B_i', { size: 15, anchor: 'end' });
    s += G.wire([[78, ag.ins[1][1]], ag.ins[1]], { color: C.acc }) + S.fx(72, ag.ins[1][1] + 5, 'E', { size: 15, anchor: 'end', color: C.acc });
    s += G.wire([ag.out, xg.ins[0]]);
    s += G.wire([[176, 172], [176, xg.ins[1][1]], xg.ins[1]], { color: C.acc }) + S.fx(176, 190, 'I', { size: 15, anchor: 'middle', color: C.acc });
    s += G.wire([xg.out, [300, 122]]) + S.fx(268, 113, 'Y_i', { size: 15, anchor: 'middle' });
    s += ag.svg + xg.svg + fa.svg;
    s += G.ctl(360, 40, 'c_{i+1}', { color: C.ana }) + S.text(398, 40, 'to bit i + 1', { size: 12, weight: 600, color: C.muted });
    s += S.head(352, 36, -Math.PI / 2, { color: C.wire, head: 8 });
    s += G.ctl(360, 208, 'c_i', { color: C.ana }) + S.text(380, 208, 'from bit i − 1', { size: 12, weight: 600, color: C.muted });
    s += S.head(352, 182, -Math.PI / 2, { color: C.wire, head: 8 });
    s += G.note(228, 244, 'E = 0 blocks B (the AND gives 0);  I = 1 inverts the bit (the XOR)');
    s += G.note(228, 264, 'the carry into bit 0 is C_{in}');
    s += G.divider(456, 12, 456, 278);
    // right: Y for a sample B
    const B = 0b01000110;
    s += G.title(600, 22, 'What Y becomes for B = ' + X.bin8(B));
    [[0, 0, 'zero', 'A   or   A + 1'], [0, 1, 'all ones (−1)', 'A − 1   or   A'], [1, 0, 'B itself', 'A + B   or   A + B + 1'], [1, 1, 'B inverted', 'A − B − 1   or   A − B']].forEach(([e, iv, what, f], k) => {
      const y = 58 + 54 * k;
      const yv = ((e ? B : 0) ^ (iv ? 255 : 0)) & 255;
      s += S.text(476, y, 'E I = ' + e + ' ' + iv, { size: 13, weight: 700, mono: true, color: C.acc, raw: true });
      s += S.text(578, y, 'Y = ' + X.bin8(yv), { size: 13, weight: 700, mono: true, raw: true });
      s += S.text(476, y + 19, what + ':  F = ' + f, { size: 12.5, weight: 600, color: C.muted, raw: true });
    });
    s += G.note(600, 268, 'the two results are for C_{in} = 0 and C_{in} = 1');
    return G.fig(740, 284, 'Left: one bit of the arithmetic half of the ALU. An AND gate passes B only when E is 1, an XOR gate inverts the result when I is 1, and a full adder adds this Y bit to the A bit and the carry from the bit below. Right: for B = 0100 0110 the four settings of E and I make Y equal to zero, all ones, B or B inverted', s);
  }

  /**
   * A column addition with its carries, drawn at (x0, y0): rows c, A, B (or the Y the adder sees), F. Returns
   * {svg, cx (centers of the bit columns 7…0), xc8, yC (baseline of the carry row), yA, yB, yF, r (the ALU result)}.
   */
  function addRows(x0, y0, fn, a, b, o = {}) {
    const r = X.alu(fn, a, b);
    const w = 32, h = 32;
    const A = G.bits(x0, y0 + 24, X.bin(a, 8), { w, h, group: 4 });
    const Bq = G.bits(x0, y0 + 62, X.bin(r.y, 8), { w, h, group: 4 });
    const F = G.bits(x0, y0 + 112, X.bin(r.f, 8), { w, h, group: 4, tint: (i) => (o.tintF ? o.tintF(i) : null) });
    let s = '';
    const xc8 = A.cx[0] - 40;
    for (let i = 0; i < 8; i++) {
      const cv = r.carries[7 - i];
      s += S.text(A.cx[i], y0 + 14, String(cv), { size: 14, weight: 700, mono: true, anchor: 'middle', color: i === 0 ? C.ana : cv ? C.ink : C.muted });
    }
    s += S.text(xc8, y0 + 14, String(r.carries[8]), { size: 14, weight: 700, mono: true, anchor: 'middle', color: C.ana });
    s += A.svg + Bq.svg + S.line(x0 - 44, y0 + 103, A.x1 + 2, y0 + 103, { color: C.muted, width: 1.4 }) + F.svg;
    s += rowName(x0, y0 + 24, h, o.nameA || 'A') + rowName(x0, y0 + 62, h, o.nameB || '+ B') + rowName(x0, y0 + 112, h, 'F');
    return { svg: s, cx: A.cx, x1: A.x1, xc8, yC: y0 + 14, yA: y0 + 24, yB: y0 + 62, yF: y0 + 112, r };
  }

  /** Where the four flags come from, for 100 + 50. */
  function flagsFromSvg() {
    const R0 = addRows(300, 46, 4, 100, 50, { tintF: (i) => (i === 0 ? C.acc : null) });
    let s = R0.svg;
    const { cx, xc8, yC, r } = R0;
    // the two highest carries
    s += '<rect x="' + (xc8 - 15) + '" y="' + (yC - 17) + '" width="' + (cx[0] - xc8 + 30) + '" height="24" rx="7" style="fill:none;stroke:var(--c-analog);stroke-width:1.6"/>';
    s += S.fx(xc8, yC - 24, 'c_8', { size: 14, anchor: 'middle', color: C.ana }) + S.fx(cx[0], yC - 24, 'c_7', { size: 14, anchor: 'middle', color: C.ana });
    s += S.text(cx[7] + 26, yC, 'carries', { size: 12.5, weight: 600, color: C.muted });
    s += S.text(R0.x1 + 12, R0.yA + 21, '= 100', { size: 12.5, weight: 600, color: C.muted }) + S.text(R0.x1 + 12, R0.yB + 21, '= 50', { size: 12.5, weight: 600, color: C.muted });
    const tag = (y, name, val, why, col) => {
      s += G.tag(46, y, name + ' = ' + val, col, { size: 13.5 }) + S.text(86, y + 4.5, why, { size: 12.5, weight: 600, color: C.muted });
    };
    tag(40, 'C', r.c, 'the carry out c_8', C.ana);
    tag(72, 'V', r.v, 'c_8 and c_7 differ', C.ana);
    tag(R0.yF + 16, 'N', r.n, 'bit 7 of F', C.acc);
    tag(R0.yF + 54, 'Z', r.z, 'F is not all zeros', C.ink);
    s += G.wire([[214, 40], [240, 40], [240, 72], [214, 72]], { color: C.ana, width: 1.4 }) + G.wire([[240, yC - 5], [xc8 - 15, yC - 5]], { color: C.ana, width: 1.4 });
    s += G.wire([[160, R0.yF + 16], [264, R0.yF + 16]], { color: C.acc, width: 1.4 });
    s += S.bracket(cx[0] - 15, cx[7] + 15, R0.yF + 38, { color: C.muted, depth: 16 }) + G.wire([[206, R0.yF + 54], [cx[0] - 15, R0.yF + 54]], { color: C.muted, width: 1.4 });
    s += S.text(R0.x1 + 12, R0.yF + 21, '= 150, or −106', { size: 12.5, weight: 600, color: C.muted });
    return G.fig(720, 226, 'The addition 100 + 50 in columns with its carries. The carry out of bit 7, c8, is 0, so C = 0. The carry into bit 7, c7, is 1 and differs from c8, so V = 1. Bit 7 of the result 1001 0110 is 1, so N = 1, and the result is not zero, so Z = 0', s);
  }

  /** The four table cases against the unsigned and the signed range. */
  function rangesSvg() {
    const x0 = 196, x1 = 700, v0 = -256, v1 = 384;
    const Xv = (v) => x0 + ((v - v0) / (v1 - v0)) * (x1 - x0);
    const cases = [['200 + 100', 300, 44, 1, 0], ['100 + 50', 150, 150, 0, 1], ['156 + 156', 312, -200, 1, 1], ['50 − 80', -30, -30, 0, 0]];
    let s = '';
    s += S.text(Xv(127.5), 20, 'fits as an unsigned number: 0 to 255', { size: 12.5, weight: 700, anchor: 'middle', color: C.acc });
    s += S.text(Xv(-0.5), 40, 'fits as a signed number: −128 to 127', { size: 12.5, weight: 700, anchor: 'middle', color: C.ana });
    cases.forEach(([nm, u, sg, c, v], k) => {
      const y = 86 + 66 * k;
      s += S.text(20, y + 5, nm, { size: 14, weight: 700 });
      s += S.text(20, y + 23, 'C = ' + c + ',  V = ' + v, { size: 12.5, weight: 700, mono: true, color: C.muted, raw: true });
      s += G.area(Xv(0), y - 13, Xv(255) - Xv(0), 12, C.acc, 0.2, 3) + G.area(Xv(-128), y + 1, Xv(127) - Xv(-128), 12, C.ana, 0.22, 3);
      s += S.line(x0, y, x1, y, { color: C.muted, width: 1.2, cap: 'butt' });
      [-128, 0, 127, 255].forEach((tv) => (s += S.line(Xv(tv), y - 14, Xv(tv), y + 14, { color: C.muted, width: 1 })));
      const mark = (val, up, colr, fits, lab) => {
        const xm = Xv(val), ym = y + (up ? -7 : 7);
        s += '<circle cx="' + xm.toFixed(1) + '" cy="' + ym + '" r="5.5" style="fill:' + (fits ? colr : 'var(--c-sim-bg)') + ';stroke:' + (fits ? colr : C.bad) + ';stroke-width:2.2"/>';
        if (!fits) s += S.line(xm - 3, ym - 3, xm + 3, ym + 3, { color: C.bad, width: 1.8 }) + S.line(xm - 3, ym + 3, xm + 3, ym - 3, { color: C.bad, width: 1.8 });
        s += S.text(xm, y + (up ? -20 : 31), lab, { size: 12.5, weight: 700, anchor: 'middle', color: fits ? colr : C.bad });
      };
      mark(u, true, C.acc, u >= 0 && u <= 255, (u < 0 ? '−' + -u : u) + (u >= 0 && u <= 255 ? '' : u < 0 ? ': below 0' : ': too big'));
      mark(sg, false, C.ana, sg >= -128 && sg <= 127, (sg < 0 ? '−' + -sg : sg) + (sg >= -128 && sg <= 127 ? '' : sg < 0 ? ': too small' : ': too big'));
    });
    const yb = 86 + 66 * 3 + 50;
    [-128, 0, 127, 255].forEach((tv) => (s += S.text(Xv(tv), yb, tv < 0 ? '−128' : String(tv), { size: 12, weight: 600, mono: true, anchor: 'middle', color: C.muted })));
    return G.fig(720, 344, 'Four number lines, one for each case of the table. On each, the true result read as unsigned numbers is marked above the line against the range 0 to 255, and the true result read as signed numbers below the line against the range −128 to 127. 200 + 100 = 300 is too big for the unsigned range but 44 fits the signed range. 100 + 50 = 150 fits the unsigned range but not the signed one. 156 + 156 fits neither. 50 − 80 = −30 is below the unsigned range and fits the signed one', s);
  }

  /** Worked example (flags): the two operands as given. */
  function flagsGivenSvg() {
    const A = G.bits(170, 20, '01110101', { w: 32, h: 32, group: 4 });
    const B = G.bits(170, 58, '01000110', { w: 32, h: 32, group: 4 });
    let s = A.svg + B.svg + rowName(170, 20, 32, 'A') + rowName(170, 58, 32, '+ B');
    s += S.line(126, 99, A.x1 + 2, 99, { color: C.muted, width: 1.4 });
    s += rowName(170, 106, 32, 'F') + S.text(170 + 132, 128, '?', { size: 17, weight: 700, anchor: 'middle', color: C.acc });
    s += G.tag(A.x1 + 86, 76, 'FN = 0100: add', C.acc, { size: 13 });
    ['Z', 'N', 'C', 'V'].forEach((f, k) => (s += G.tag(A.x1 + 40 + 46 * k, 122, f + ' ?', C.muted, { size: 12.5, pad: 6, fill: false })));
    return G.fig(640, 148, 'The operands A = 0111 0101 and B = 0100 0110 written one above the other for the addition FN = 0100; the result F and the flags Z, N, C and V are to be found', s);
  }

  /** Worked example (flags): the addition with carries, the flags and the two readings. */
  function flagsSolvedSvg() {
    const R0 = addRows(150, 44, 4, 0b01110101, 0b01000110, { tintF: (i) => (i === 0 ? C.acc : null) });
    const { cx, xc8, yC, r } = R0;
    let s = R0.svg;
    s += '<rect x="' + (xc8 - 15) + '" y="' + (yC - 17) + '" width="' + (cx[0] - xc8 + 30) + '" height="24" rx="7" style="fill:none;stroke:var(--c-analog);stroke-width:1.6"/>';
    s += S.fx(xc8, yC - 24, 'c_8', { size: 14, anchor: 'middle', color: C.ana }) + S.fx(cx[0], yC - 24, 'c_7', { size: 14, anchor: 'middle', color: C.ana });
    const xr = R0.x1 + 14;
    s += S.text(xr, R0.yA + 21, '117 unsigned, +117 signed', { size: 12.5, weight: 600, color: C.muted });
    s += S.text(xr, R0.yB + 21, '70 unsigned, +70 signed', { size: 12.5, weight: 600, color: C.muted });
    s += S.text(xr, R0.yF + 14, '187 unsigned: correct', { size: 12.5, weight: 700, color: C.good });
    s += S.text(xr, R0.yF + 31, '−69 signed: wrong', { size: 12.5, weight: 700, color: C.bad });
    const fl = [['Z', r.z, 'F is not zero', C.ink], ['N', r.n, 'bit 7 of F is 1', C.acc], ['C', r.c, 'c_8 = 0: the unsigned sum fits', C.ana], ['V', r.v, 'c_8 and c_7 differ: signed overflow', C.ana]];
    fl.forEach(([f, v, why, col], k) => {
      const x = k % 2 ? 372 : 96, y = 214 + 30 * Math.floor(k / 2);
      s += G.tag(x, y, f + ' = ' + v, col, { size: 13.5 }) + S.text(x + 40, y + 4.5, why, { size: 12.5, weight: 600, color: C.muted });
    });
    return G.fig(720, 264, 'The addition 0111 0101 + 0100 0110 in columns: the carries, the result 1011 1011, and the flags. The carry out c8 is 0 and the carry into bit 7, c7, is 1, so C = 0 and V = 1; bit 7 of the result is 1, so N = 1; the result is not zero, so Z = 0. Read as unsigned numbers 187 is correct; read as signed numbers −69 is wrong', s);
  }

  /** The five shifts of one place on 1011 0110, and one bit of the shifter. */
  function shiftsSvg() {
    const v = 0b10110110;
    const cw = 24;
    const modes = [
      ['Logical left (sl)', 'lsl', '0 enters at bit 0; bit 7 is lost'],
      ['Logical right (sr)', 'lsr', '0 enters at bit 7; bit 0 is lost'],
      ['Arithmetic right (asr)', 'asr', 'bit 7 (the sign) is copied'],
      ['Rotate left (rol)', 'rol', 'bit 7 comes around to bit 0'],
      ['Rotate right (ror)', 'ror', 'bit 0 comes around to bit 7'],
    ];
    let s = '';
    modes.forEach(([title, mode, note], k) => {
      const ox = 246 * (k % 3), oy = 176 * Math.floor(k / 3);
      const x0 = ox + 27, yt = oy + 40, yb = oy + 104;
      const left = mode === 'lsl' || mode === 'rol';
      const out = X.shiftRef(v, 1, mode);
      const inIdx = left ? 7 : 0; // cell (0 = bit 7) that receives the entering bit
      const endIdx = left ? 0 : 7; // cell whose bit leaves the word
      const rot = mode === 'rol' || mode === 'ror';
      const srcIdx = rot ? endIdx : mode === 'asr' ? 0 : -1; // cell whose bit is used again
      const lostIdx = rot ? -1 : endIdx;
      const fillCol = srcIdx >= 0 ? C.acc : C.ana;
      s += G.title(ox + 123, oy + 22, title);
      const top = G.cells(x0, yt, X.bin(v, 8).split(''), { w: cw, h: 28, size: 15, tint: (i) => (i === srcIdx ? C.acc : null), dash: (i) => i === lostIdx, color: (i) => (i === lostIdx ? C.muted : null) });
      const bot = G.cells(x0, yb, X.bin(out, 8).split(''), { w: cw, h: 28, size: 15, tint: (i) => (i === inIdx ? fillCol : null) });
      for (let i = 0; i < 8; i++) {
        const j = left ? i - 1 : i + 1;
        if (j < 0 || j > 7) continue;
        s += G.arrow([[top.cx[i], yt + 30], [bot.cx[j], yb - 2]], { head: 6, width: 1.5 });
      }
      if (mode === 'asr') s += G.arrow([[top.cx[0] - 5, yt + 30], [bot.cx[0] - 5, yb - 2]], { head: 6, width: 1.8, color: C.acc });
      s += top.svg + bot.svg;
      s += S.text(ox + 123, yb + 46, note, { size: 12.5, weight: 600, anchor: 'middle', color: fillCol });
    });
    s += G.divider(246, 10, 246, 342) + G.divider(492, 10, 492, 342) + G.divider(12, 174, 728, 174);
    // sixth panel: one bit of the shifter
    const ox = 492, oy = 176;
    s += G.title(ox + 123, oy + 22, 'Bit i of the one-place shifter');
    const m = G.mux(ox + 112, oy + 36, { n: 4, w: 46, h: 112, pad: 8, labels: ['00', '01', '10', '11'] });
    [['B_i', 'none'], ['B_{i−1}', 'sl'], ['B_{i+1}', 'sr'], ['B_{i+1}', 'asr']].forEach(([src, nm], i) => {
      s += G.wire([[ox + 84, m.ins[i][1]], m.ins[i]]);
      s += S.fx(ox + 78, m.ins[i][1] + 5, src, { size: 14, anchor: 'end' }) + S.text(ox + 12, m.ins[i][1] + 4.5, nm, { size: 12.5, weight: 700, color: C.muted });
    });
    s += m.svg + G.arrow([m.out, [ox + 196, m.out[1]]]) + S.text(ox + 200, m.out[1] - 9, 'out', { size: 12.5, weight: 700, anchor: 'middle' }) + S.text(ox + 200, m.out[1] + 20, 'bit i', { size: 12, weight: 600, anchor: 'middle', color: C.muted });
    const sel = m.sel(0.5);
    s += G.wire([[sel[0], oy + 158], sel], { color: C.acc }) + G.ctl(sel[0] + 8, oy + 160, 'SH');
    return G.fig(740, 352, 'Five shifts of one place applied to 1011 0110, each drawn as the eight bits above and the shifted bits below with arrows from every bit to its new place: logical left gives 0110 1100, logical right 0101 1011, arithmetic right 1101 1011, rotate left 0110 1101 and rotate right 0101 1011. A sixth panel shows one bit of the shifter: a 4-to-1 multiplexer that takes the bit itself, its lower neighbor or its upper neighbor, selected by SH', s);
  }

  /** Control-word cells for the fields f, colored by the part of the datapath they steer. */
  function cwWord(x, y, f, o = {}) {
    const colr = { sa: C.acc, sb: C.acc, dst: C.acc, we: C.acc, bk: C.ana, sh: C.ana, fn: C.ana, mr: null, mw: null };
    return G.word(x, y, X.CW.map((fd) => ({ name: fd.name, bits: X.bin(f[fd.key], fd.bits), color: o.plain ? null : colr[fd.key], sub: o.subs ? o.subs[fd.key] : null })), { w: o.w || 26, h: 30, gap: o.gap == null ? 20 : o.gap });
  }

  /** The 16-bit control word of one transfer, field by field. */
  function cwFieldsSvg() {
    const f = { sa: 1, sb: 2, bk: 0, sh: 1, fn: 4, mr: 0, mw: 0, dst: 3, we: 1 };
    let s = S.text(360, 26, 'R3 ← R1 + sl R2', { size: 15, weight: 700, mono: true, anchor: 'middle', raw: true });
    const w = cwWord(72, 70, f);
    s += w.svg;
    const subs = ['read R1', 'read R2', 'register', 'shift left', 'A + B', 'F', 'no', 'into R3', 'write'];
    w.f.forEach((fd, k) => {
      const low = k % 2 === 1;
      s += S.line(fd.mid, 102, fd.mid, low ? 126 : 108, { color: C.muted, width: 1 });
      s += S.text(fd.mid, low ? 140 : 122, subs[k], { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    });
    s += S.text(w.x0, 44, 'bit 15', { size: 12, weight: 600, color: C.muted }) + S.text(w.x1, 44, 'bit 0', { size: 12, weight: 600, anchor: 'end', color: C.muted });
    const leg = [[C.acc, 'register file: which registers are read and written'], [C.ana, 'function unit: operand, shift and ALU function'], [C.muted, 'memory and write-back']];
    leg.forEach(([cl, t], k) => {
      s += '<rect x="96" y="' + (162 + 22 * k) + '" width="14" height="14" rx="3" style="fill:' + cl + ';fill-opacity:0.22;stroke:' + cl + ';stroke-width:1.4"/>' + S.text(118, 174 + 22 * k, t, { size: 12.5, weight: 600, color: C.muted });
    });
    return G.fig(720, 232, 'The control word 01 10 0 01 0100 0 0 11 1 for R3 gets R1 plus R2 shifted left, split into its nine fields: SA = 01 reads R1, SB = 10 reads R2, BK = 0 takes the register, SH = 01 shifts left, FN = 0100 adds, MR = 0 writes back the ALU result, MW = 0 writes no memory, DST = 11 selects R3 and WE = 1 writes it', s);
  }

  /** Worked example: the path of R0 ← R2 − R3 through the datapath, and both control words. */
  function encodeSolvedSvg() {
    const fa = { sa: 2, sb: 3, bk: 0, sh: 0, fn: 7, mr: 0, mw: 0, dst: 0, we: 1 };
    const fb = { sa: 0, sb: 2, bk: 0, sh: 0, fn: 0, mr: 0, mw: 1, dst: 0, we: 0 };
    let s = datapath({
      on: ['A', 'B', 'mux', 'sh', 'F', 'wb'], src: [2, 3], dst: 0, bk: 0, mr: 0, alu: 'A − B', shifter: 'no shift',
      val: { SA: '10', SB: '11', BK: '0', SH: '00', FN: '0111', MR: '0', MW: '0', DST: '00', WE: '1' },
    });
    s += G.divider(20, 492, 700, 492);
    s += S.text(20, 540, '(a)', { size: 14, weight: 700 }) + S.text(20, 558, 'R0 ← R2 − R3', { size: 12.5, weight: 700, mono: true, color: C.acc, raw: true });
    s += cwWord(170, 522, fa, { gap: 14 }).svg;
    s += S.text(20, 626, '(b)', { size: 14, weight: 700 }) + S.text(20, 644, 'M[R0] ← R2', { size: 12.5, weight: 700, mono: true, color: C.acc, raw: true });
    const wb = cwWord(170, 608, fb, { gap: 14, plain: true });
    s += wb.svg;
    const note = (k, t, col) => S.text(wb.f[k].mid, 656, t, { size: 12.5, weight: 700, anchor: 'middle', color: col || C.acc });
    s += note(0, 'address: R0') + note(1, 'data: R2').replace('y="656"', 'y="674"') + note(6, 'store') + note(8, 'no write', C.muted);
    return G.fig(720, 690, 'The datapath with the path of R0 gets R2 minus R3 highlighted: R2 on bus A and R3 on bus B through the multiplexer and the shifter into the ALU, which subtracts, and the result F through the write-back multiplexer into R0. Below it the control word of part (a), 10 11 0 00 0111 0 0 00 1, and the word of part (b), 00 10 0 00 0000 0 1 00 0, which stores R2 in memory at the address in R0', s);
  }

  /** Worked example: 5 × R1 in two clocks, with R1 = 13. */
  function mulSolvedSvg() {
    const row = (x, y, v, o) => G.bits(x, y, X.bin(v, 8), Object.assign({ w: 24, h: 28, size: 15, group: 4, gap: 6 }, o));
    const eq = (x, y, t, col) => S.text(x + 206, y + 19, t, { size: 13, weight: 700, color: col || C.muted });
    const step = (x, y, t) => G.arrow([[x + 99, y], [x + 99, y + 24]], { head: 7, width: 1.8 }) + S.text(x + 110, y + 17, t, { size: 12.5, weight: 600, color: C.muted });
    let s = '';
    // clock 1
    let x = 88;
    s += G.title(185, 22, 'Clock 1:  R0 ← sl R1');
    s += row(x, 40, 13).svg + rowName(x, 40, 28, 'R1') + eq(x, 40, '= 13');
    s += step(x, 70, 'shifter: sl (SH = 01)');
    s += row(x, 96, 26).svg + rowName(x, 96, 28, 'B') + eq(x, 96, '= 26');
    s += step(x, 126, 'ALU: pass B (FN = 1000)');
    s += row(x, 152, 26, { tint: () => C.acc }).svg + rowName(x, 152, 28, 'R0', C.acc) + eq(x, 152, '= 26', C.acc);
    s += S.text(185, 252, '00 01 0 01 1000 0 0 00 1', { size: 13, weight: 700, mono: true, anchor: 'middle', raw: true });
    s += G.divider(370, 12, 370, 262);
    // clock 2
    x = 458;
    s += G.title(555, 22, 'Clock 2:  R0 ← R1 + sl R0');
    s += row(x, 40, 26).svg + rowName(x, 40, 28, 'R0') + eq(x, 40, '= 26');
    s += step(x, 70, 'shifter: sl (SH = 01)');
    s += row(x, 96, 52).svg + rowName(x, 96, 28, 'B') + eq(x, 96, '= 52');
    s += row(x, 130, 13).svg + rowName(x, 130, 28, 'A = R1') + eq(x, 130, '= 13');
    s += step(x, 160, 'ALU: A + B (FN = 0100)');
    s += row(x, 186, 65, { tint: () => C.acc }).svg + rowName(x, 186, 28, 'R0', C.acc) + eq(x, 186, '= 65', C.acc);
    s += S.text(555, 252, '01 00 0 01 0100 0 0 00 1', { size: 13, weight: 700, mono: true, anchor: 'middle', raw: true });
    return G.fig(740, 268, 'Two clocks with R1 = 13. Clock 1: R1 shifted left is 26, the ALU passes it and R0 becomes 26. Clock 2: R0 shifted left is 52, the ALU adds R1 = 13 and R0 becomes 65, which is 5 times 13. Under each clock its control word', s);
  }

  const VHDL = "library ieee;\nuse ieee.std_logic_1164.all;\nuse ieee.numeric_std.all;\n\nentity alu8 is\n  port (\n    a, b       : in  unsigned(7 downto 0);\n    fn         : in  std_logic_vector(3 downto 0);\n    f          : out unsigned(7 downto 0);\n    z, n, c, v : out std_logic\n  );\nend entity;\n\narchitecture rtl of alu8 is\n  signal r : unsigned(7 downto 0);\nbegin\n  process (a, b, fn)\n    variable y : unsigned(7 downto 0);\n    variable s : unsigned(8 downto 0);  -- 9 bits: carry\n  begin\n    y := (others => fn(1));             -- I = f1\n    if fn(2) = '1' then                 -- E = f2\n      y := b xor y;\n    end if;\n    s := ('0' & a) + ('0' & y);\n    if fn(0) = '1' then                 -- Cin = f0\n      s := s + 1;\n    end if;\n    c <= '0';\n    v <= '0';\n    if fn(3) = '0' then                 -- adder\n      r <= s(7 downto 0);\n      c <= s(8);\n      v <= (a(7) xnor y(7)) and (a(7) xor s(7));\n    else                                -- logic unit\n      case fn(2 downto 0) is\n        when \"000\"  => r <= b;\n        when \"001\"  => r <= a and b;\n        when \"010\"  => r <= a or b;\n        when \"011\"  => r <= a xor b;\n        when \"100\"  => r <= not a;\n        when \"101\"  => r <= not b;\n        when \"110\"  => r <= a and not b;\n        when others => r <= (others => '0');\n      end case;\n    end if;\n  end process;\n  f <= r;\n  z <= '1' when r = 0 else '0';\n  n <= r(7);\nend architecture;";
  const VERILOG = "module alu8 (\n  input  [7:0] a, b,\n  input  [3:0] fn,       // function select f3 f2 f1 f0\n  output reg [7:0] f,\n  output z, n,\n  output reg c, v\n);\n  // B-input logic: Y = (B and E) xor I, E = f2, I = f1\n  wire [7:0] y = ({8{fn[2]}} & b) ^ {8{fn[1]}};\n  wire [8:0] s = a + y + fn[0];   // 9 bits: carry out\n  always @* begin\n    c = 1'b0;\n    v = 1'b0;\n    if (!fn[3]) begin                 // adder\n      f = s[7:0];\n      c = s[8];\n      v = (a[7] == y[7]) && (s[7] != a[7]);\n    end else\n      case (fn[2:0])                  // logic unit\n        3'b000:  f = b;\n        3'b001:  f = a & b;\n        3'b010:  f = a | b;\n        3'b011:  f = a ^ b;\n        3'b100:  f = ~a;\n        3'b101:  f = ~b;\n        3'b110:  f = a & ~b;\n        default: f = 8'd0;\n      endcase\n  end\n  assign z = (f == 8'd0);\n  assign n = f[7];\nendmodule";

  EL.lesson({
    id: 'datapath-alu',
    subcategory: 'computer',
    title: 'Datapaths, ALUs and shifters',
    summary: 'The engine room of a processor: a register file with two read ports and one write port, an ALU built from an adder and a logic unit, the status flags Z, N, C and V, logical, arithmetic and barrel shifters, and the control word that sets all of them for one clock cycle.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Name the parts of a datapath — register file, function unit, constant input, memory path — and trace one register transfer through them',
      'Build an ALU from an adder with B-input logic plus a logic unit, and explain what each function-select code does',
      'Work out the status flags Z, N, C and V, and explain why C and V answer different questions',
      'Tell logical, arithmetic and rotate shifts apart, and explain how a barrel shifter shifts by any amount in one pass',
      'Encode a register transfer as a control word, and decode a control word back into RTL',
    ],
    references: [
      { book: 'mano', where: 'Chapter 8, sections 8-1 to 8-6 (datapaths, the ALU, the shifter and the control word)' },
      { book: 'hwang', where: 'Chapter 4 (the arithmetic logic unit) and Chapter 9 (datapaths)' },
      { book: 'kleitz', where: 'Chapter 7, Arithmetic Operations and Circuits (7-10 Arithmetic/Logic Units)' },
      { book: 'maini', where: 'Chapter 7, Arithmetic Circuits (7.7 Arithmetic Logic Unit (ALU)); Chapter 13, Microprocessors (13.3 Inside a Microprocessor)' },
      { book: 'sarkar', where: 'Chapter 6, Application (6.4 4-Bit Arithmetic and Logic Unit (74181))' },
    ],
    tags: ['datapath', 'register file', 'ALU', 'status flags', 'overflow', 'carry', 'barrel shifter', 'control word'],
    blocks: [
      {
        type: 'text',
        md:
          'A video game moves a ball across the screen. Sixty times a second the program does the same few things: `x ← x + vx`, `y ← y + vy`, and if the ball hits a wall, `vx ← −vx`. Each of these is a register transfer: fetch two numbers, combine them, store the result.\n\n' +
          'Picture a kitchen. The **register file** is a shelf of jars, the **ALU** is the worktop with its tools, and a small card says, for this step of the recipe: *take jars 1 and 2, use the mixer, put the result in jar 3*. The card is the **control word**. A new card every clock cycle, and the same kitchen can cook anything. The shelf, the worktop and the paths between them form the [[Datapath|datapath]].',
      },
      { type: 'text', md: '## The parts of a datapath' },
      {
        type: 'figure',
        svg: datapathSvg(),
        caption: 'The datapath used in this lesson. The arrows carry 8-bit data; the names beside the blocks (SA, SB, BK, SH, FN, MR, MW, DST, WE) are the control inputs set by the control word. In one clock cycle two registers are read, the B operand may be replaced by the constant K and shifted, the ALU combines A and B, and the result F — or a word from memory — is written back into one register at the clock edge.',
      },
      {
        type: 'text',
        md:
          '* The **register file** holds the working values. It has two read ports, A and B, and one write port D.\n' +
          '* The **function unit** does the work: here a one-place **shifter** on the B side followed by the **ALU** (arithmetic logic unit). The ALU also produces four [[Status flag|status flags]].\n' +
          '* A **constant input** K lets the control word itself supply a number, for example the 10 in $R0 \\leftarrow R0 + 10$. Processors call this an *immediate* operand.\n' +
          '* The **memory** path: bus A gives the address, the B operand is the data to store, and the word read from memory can be written back instead of F.\n' +
          '* Multiplexers (BK, MR) choose between alternative sources.\n\n' +
          'Drawings of datapaths follow a few conventions: a slash with a number gives the width of a bus, control inputs enter the side of a block with their name, and status outputs leave it. Everything between two register edges is combinational — so the whole path from read port to write port must settle within one clock period.',
      },
      { type: 'text', md: '## The register file' },
      {
        type: 'text',
        md:
          'A [[Register file|register file]] is a small, fast memory of registers with several ports. An ALU operation needs **two** operands in the same cycle, so the file has two [[Read port|read ports]], each with its own address (SA, SB). Reading is combinational: the selected register simply appears at the port. Writing goes through the single **write port**: the destination address DST and the write enable WE choose which register loads the write data at the clock edge.\n\n' +
          'Inside, it is nothing new. A [[Decoder|decoder]] turns DST into one load enable per register, gated by WE, and two [[Multiplexer|multiplexers]] pick the registers for the read ports.',
      },
      {
        type: 'figure',
        svg: regFileSvg(),
        caption: 'Inside a 4 × 8 register file. The decoder makes $LD_i = 1$ for the register whose number is DST, only when WE = 1. Each read port is a 4-to-1 multiplexer reading all four registers.',
      },
      {
        type: 'formula',
        tex: R`LD_i = WE \cdot (DST = i) \qquad \text{port A} = R_{SA} \qquad \text{port B} = R_{SB}`,
        caption: 'One write port and two read ports',
        where: [['WE', 'write enable of the register file'], ['DST', 'address of the register to write'], ['SA, SB', 'addresses of the registers read on ports A and B'], [R`LD_i`, 'load enable of register i']],
      },
      {
        type: 'text',
        md: 'Because the write happens only at the edge, a register can be read and written in the same cycle: $R1 \\leftarrow R1 + R2$ reads the old R1, and the new value appears after the edge. With $k$ address bits a file holds $2^{k}$ registers; real processors have 16 or 32, and fast ones have more ports so that several instructions can read their operands at once.',
      },
      {
        type: 'figure',
        svg: sameCycleSvg(),
        caption: 'The same control word in two clocks, with R1 = 20 and R2 = 5 at the start. Port A shows the old R1 for the whole cycle, so F settles to a steady value; the edge then puts F into R1, and only after that does a new sum start to form.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A register file holds 32 registers of 64 bits with two read ports and one write port. How many address bits does the control word need for the three ports together?',
          answer: 15,
          tolerance: 0,
          calc: '3*log(32)/log(2)',
          explain: '32 registers need 5 address bits ($2^5 = 32$). Each port has its own address: SA, SB and DST, so $3 \\times 5 = 15$ bits. The register width (64) does not matter.',
        },
      },
      { type: 'text', md: '## An ALU from an adder' },
      {
        type: 'text',
        md:
          'The [[ALU|ALU]] computes one of several functions of A and B, chosen by a [[Function select|function-select]] code. The arithmetic half needs surprisingly little: one 8-bit [[Ripple-carry adder|adder]] that computes $A + Y + C_{in}$, with a little logic in front of its B input that decides what Y is. Two control bits are enough: **E** passes B on (or replaces it with 0), and **I** inverts every bit — a row of [[Controlled inverter|controlled inverters]].',
      },
      {
        type: 'formula',
        tex: R`Y_i = (B_i \cdot E) \oplus I \qquad F = A + Y + C_{in}`,
        caption: 'B-input logic and adder: eight arithmetic functions from three control bits',
        where: [['E', 'enable B: 1 = use B, 0 = use 0'], ['I', 'invert: 1 = complement every bit of Y'], [R`C_{in}`, 'carry into bit 0 of the adder'], ['F', 'result (8 bits); the carry out of bit 7 becomes the C flag']],
      },
      {
        type: 'text',
        md:
          'Subtraction comes for free: with E = 1 and I = 1 the adder sees $\\overline{B}$, and with $C_{in} = 1$ it computes $A + \\overline{B} + 1 = A - B$ in [[Two’s complement|two’s complement]] ([Signed numbers](#lesson-signed-numbers)). With E = 0 and I = 1, Y is 1111 1111, which is −1: so $A + Y$ is a decrement.\n\n' +
          'A separate **logic unit** computes bitwise functions, one gate per bit, with no carries. A last multiplexer picks the adder or the logic unit. The 4-bit function select $FN = f_3f_2f_1f_0$ of our ALU is: $f_3$ chooses the unit; for the adder $f_2f_1f_0 = E\\,I\\,C_{in}$; for the logic unit $f_2f_1f_0$ picks the operation.',
      },
      {
        type: 'figure',
        svg: aluSvg(),
        caption: 'The ALU of this course. The adder and the logic unit both work all the time; $f_3$ decides which result becomes F. The flags are formed from F and from the two highest carries of the adder.',
      },
      {
        type: 'table',
        caption: 'Function select FN of the course ALU',
        head: ['FN', 'F', 'Operation', 'FN', 'F', 'Operation'],
        rows: [
          ['0000', '$A$', 'transfer A', '1000', '$B$', 'transfer B'],
          ['0001', '$A + 1$', 'increment', '1001', '$A \\wedge B$', 'AND'],
          ['0010', '$A - 1$', 'decrement', '1010', '$A \\vee B$', 'OR'],
          ['0011', '$A$', 'transfer, C = 1', '1011', '$A \\oplus B$', 'XOR'],
          ['0100', '$A + B$', 'add', '1100', '$\\overline{A}$', 'NOT A'],
          ['0101', '$A + B + 1$', 'add plus 1', '1101', '$\\overline{B}$', 'NOT B'],
          ['0110', '$A + \\overline{B}$', 'A − B − 1', '1110', '$A \\wedge \\overline{B}$', 'clear bits of A'],
          ['0111', '$A - B$', 'subtract', '1111', '$0$', 'clear'],
        ],
      },
      {
        type: 'figure',
        svg: sliceSvg(),
        caption: 'One of the eight identical bits of the arithmetic half, and the four things the B-input logic can hand to the adder. With the carry input that makes the eight functions 0000 to 0111 of the table.',
      },
      {
        type: 'sim',
        id: 'alu-explorer',
        params: { a: 100, b: 50, fn: 4 },
        caption: 'The ALU opened up. Change FN and watch which path is used; click bits of A and B, and follow the carries $c_1 \\dots c_8$ in the bit view. The *Try* buttons load cases where C and V disagree.',
      },
      { type: 'text', md: '## Status flags' },
      {
        type: 'text',
        md: 'Besides F the ALU reports four facts about the result. These [[Status flag|status flags]] are what a controller — or a conditional branch in a program — uses to make decisions.',
      },
      {
        type: 'table',
        caption: 'The four status flags',
        head: ['Flag', 'Meaning', 'Logic'],
        rows: [
          ['Z (zero)', 'every bit of F is 0', '$Z = \\overline{F_7 \\vee F_6 \\vee \\dots \\vee F_0}$'],
          ['N (negative)', 'F is negative when read as a signed number', '$N = F_7$'],
          ['C (carry)', 'unsigned result did not fit in 8 bits; after A − B: no borrow', '$C = c_8$'],
          ['V (overflow)', 'signed result did not fit in 8 bits', '$V = c_8 \\oplus c_7$'],
        ],
      },
      {
        type: 'formula',
        tex: R`V = c_8 \oplus c_7`,
        caption: 'Signed overflow: the carry into the sign bit differs from the carry out of it',
        where: [[R`c_8`, 'carry out of bit 7 (the C flag)'], [R`c_7`, 'carry from bit 6 into bit 7, the sign bit']],
      },
      {
        type: 'figure',
        svg: flagsFromSvg(),
        caption: 'Where the flags come from in 100 + 50. The small digits are the carries into each column. Nothing is carried out of bit 7 ($c_8 = 0$, so C = 0), but a carry does arrive in bit 7 ($c_7 = 1$): the two differ, so V = 1.',
      },
      {
        type: 'text',
        md:
          'C and V answer **different questions** about the same 8 bits. The adder does not know whether you mean the bits as unsigned numbers (0 to 255) or as signed ones (−128 to 127); it simply adds. C says whether the answer is wrong *as unsigned numbers*, V whether it is wrong *as signed numbers* ([[Overflow|overflow]]). The software, or the designer, reads the flag that matches what the bits mean. In our ALU the logic operations clear both C and V.',
      },
      {
        type: 'table',
        caption: 'Four additions and subtractions and their flags (8 bits)',
        head: ['Operation', 'F', 'Unsigned view', 'Signed view', 'C', 'V'],
        rows: [
          ['200 + 100', '0010 1100 = 44', '300 does not fit', '−56 + 100 = 44 ✓', '1', '0'],
          ['100 + 50', '1001 0110 = 150', '150 ✓', '100 + 50 gives −106', '0', '1'],
          ['156 + 156', '0011 1000 = 56', '312 does not fit', '−100 + (−100) gives 56', '1', '1'],
          ['50 − 80', '1110 0010 = 226', 'borrow: 50 < 80', '50 − 80 = −30 ✓', '0', '0'],
        ],
      },
      {
        type: 'figure',
        svg: rangesSvg(),
        caption: 'The same four cases as number lines. Above each line the true result of the unsigned reading against the range 0 to 255 (blue); below it the true result of the signed reading against −128 to 127 (orange). A cross means the true result lies outside the range, so the 8 bits cannot show it. For the additions C = 1 marks a blue cross and V = 1 an orange one; after the subtraction the blue cross is a borrow, which this ALU reports as C = 0.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Carry after a subtraction',
        md: 'Our ALU subtracts by adding $\\overline{B} + 1$, so after $A - B$ the carry is 1 when **no** borrow occurred, that is when $A \\ge B$ as unsigned numbers. ARM processors keep this convention; x86 processors invert the carry after a subtraction so that C = 1 means “borrow”. Always check which one a processor uses.',
      },
      {
        type: 'example',
        title: 'Flags after an addition',
        problem: 'The ALU adds A = 0111 0101 and B = 0100 0110 (FN = 0100). Find F and the four flags, and say whether the result is right as unsigned and as signed numbers.',
        steps: [
          'Add: 117 + 70 = 187 = 1011 1011. That fits in 8 bits, so there is no carry out: $c_8 = 0$.',
          'Carry into bit 7: the low seven bits are 111 0101 + 100 0110 = 117 + 70 = 187 ≥ 128, so $c_7 = 1$.',
          '$Z = 0$ (F is not zero), $N = F_7 = 1$, $C = c_8 = 0$, $V = c_8 \\oplus c_7 = 1$.',
          'Unsigned: 117 + 70 = 187 — correct, as C = 0 says. Signed: both operands are positive (+117, +70) but F reads as −69. V = 1 flags exactly this.',
        ],
        answer: 'F = 1011 1011; Z = 0, N = 1, C = 0, V = 1. Right as unsigned numbers, wrong as signed numbers.',
        figure: { svg: flagsGivenSvg(), caption: 'The two operands as the adder sees them.' },
        solved: { svg: flagsSolvedSvg(), caption: 'The addition with its carries. The boxed pair $c_8$, $c_7$ decides C and V; the leftmost bit of F is N.' },
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The ALU computes A − B with A = B = 30. Which flags are set?',
          choices: ['Z = 1 and C = 1', 'Z = 1 only', 'Z = 1 and N = 1', 'Z = 1, C = 1 and V = 1'],
          answer: 0,
          explain: '$30 + \\overline{30} + 1 = 30 + 225 + 1 = 256$: the 8-bit result is 0 (Z = 1) with a carry out (C = 1, meaning no borrow: A ≥ B). F is not negative, and there is no signed overflow.',
        },
      },
      { type: 'text', md: '## Shifters' },
      {
        type: 'text',
        md:
          'A shift moves every bit of a word one or more places. What enters at the empty end decides the kind of shift:\n\n' +
          '* A [[Logical shift|logical shift]] fills with 0. Left by one doubles an unsigned number, right by one halves it (dropping the remainder).\n' +
          '* An [[Arithmetic shift|arithmetic shift]] right copies the sign bit into the empty place, so a signed number keeps its sign: it divides by 2, rounding toward −∞. (An arithmetic shift left is the same as a logical one; it overflows when the sign bit changes.)\n' +
          '* A [[Rotate|rotate]] feeds the bit that falls out at one end back in at the other, so no bit is lost.',
      },
      {
        type: 'table',
        caption: 'The shifts of one place applied to 1011 0110 (182, or −74 as a signed number)',
        head: ['Shift', 'Result', 'Value'],
        rows: [
          ['logical left (sl)', '0110 1100', '108 = 2 × 182 − 256 (bit 7 lost)'],
          ['logical right (sr)', '0101 1011', '91 = 182 ÷ 2'],
          ['arithmetic right (asr)', '1101 1011', '−37 = −74 ÷ 2'],
          ['rotate left (rol)', '0110 1101', 'bit 7 went to bit 0'],
          ['rotate right (ror)', '0101 1011', 'bit 0 (a 0) went to bit 7'],
        ],
      },
      {
        type: 'figure',
        svg: shiftsSvg(),
        caption: 'The same five shifts as wiring: every arrow is one wire from a bit to its new place. Only the bit that enters at the empty end differs: a 0 (orange) for the logical shifts, a copy of the sign for the arithmetic shift, the bit that left for the rotates (blue). The last panel is the hardware for one bit, described next.',
      },
      {
        type: 'text',
        md:
          'A one-place shifter is only wiring and a multiplexer per bit: output bit $i$ takes input bit $i-1$, $i+1$ or $i$. To shift by **any** amount in one clock, a [[Barrel shifter|barrel shifter]] chains $\\log_2 n$ such stages. Stage $k$ shifts by $2^{k}$ places or not at all, controlled by bit $k$ of the shift amount. Shifting 8 bits by 5 = 101₂ means: stage 0 shifts by 1, stage 1 does nothing, stage 2 shifts by 4.',
      },
      {
        type: 'formula',
        tex: R`\text{stages} = \log_2 n \qquad \text{multiplexers} = n \log_2 n`,
        caption: 'Size of a barrel shifter',
        where: [['n', 'word width in bits (a power of two)'], [R`\log_2 n`, 'stages, one per bit of the shift amount; also the delay in multiplexers']],
      },
      {
        type: 'sim',
        id: 'barrel-shifter',
        params: { x: 182, amt: 3, mode: 'lsl' },
        caption: 'A barrel shifter for 8 bits: three stages of 2-to-1 multiplexers shifting by 1, 2 and 4. Pick the amount and the kind of shift and watch the bits pass the stages; dashed wires show what enters at the empty end.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'An arithmetic shift right of 1111 0011 (−13) by one place gives 1111 1001 (−7).',
          answer: true,
          explain: 'The bits move right and the sign bit 1 is copied into bit 7: 1111 1001 = −7. Dividing −13 by 2 gives −6.5, and an arithmetic shift rounds toward −∞, giving −7.',
        },
      },
      { type: 'text', md: '## The control word' },
      {
        type: 'text',
        md:
          'Every control input of the datapath needs a value in every clock cycle. Written side by side they form the [[Control word|control word]] — 16 bits in our datapath, plus the 8-bit constant K. Each group of bits is a **field** with one job.',
      },
      {
        type: 'table',
        caption: 'The fields of the 16-bit control word, from the most significant bit',
        head: ['Field', 'Bits', 'Meaning'],
        rows: X.CW.map((fd) => [fd.name, String(fd.bits), fd.desc.charAt(0).toUpperCase() + fd.desc.slice(1)]),
      },
      {
        type: 'figure',
        svg: cwFieldsSvg(),
        caption: 'One control word, cut into its nine fields. Read from left to right it follows the data: which registers are read, what happens to the B operand, what the ALU does, and where the result goes.',
      },
      {
        type: 'example',
        title: 'Encoding and decoding control words',
        problem: '(a) Write the control word for $R0 \\leftarrow R2 - R3$. (b) What does the word 00 10 0 00 0000 0 1 00 0 do?',
        steps: [
          '(a) R2 on bus A: SA = 10. R3 on bus B: SB = 11, taken from the register (BK = 0) without shifting (SH = 00).',
          'Subtract: FN = 0111. Write F back (MR = 0), no memory write (MW = 0), into R0 (DST = 00) with WE = 1.',
          'Together: **10 11 0 00 0111 0 0 00 1** (hexadecimal B0E1).',
          '(b) Split into fields: SA = 00, SB = 10, BK = 0, SH = 00, FN = 0000, MR = 0, MW = 1, DST = 00, WE = 0.',
          'WE = 0, so no register changes. MW = 1 writes the B operand, R2, into memory at the address on bus A, which is R0.',
        ],
        answer: '(a) 10 11 0 00 0111 0 0 00 1. (b) $M[R0] \\leftarrow R2$ — a store; FN does not matter because F is not used.',
        solved: { svg: encodeSolvedSvg(), caption: 'Part (a) in the datapath: the blue path runs from R2 and R3 through the ALU and back into R0 (green), and every control input shows the value its field must have. Part (b): only SA, SB and MW matter; WE = 0 keeps every register as it is.' },
      },
      {
        type: 'sim',
        id: 'datapath-control-word',
        params: {},
        caption: 'Program the datapath yourself. Set the fields (or click single bits of the word), press *Clock ↑*, and watch the transfer happen. Then pick a challenge: your words are replayed on random register values, so they must work for any contents.',
      },
      {
        type: 'example',
        title: 'Multiplying by a constant with shifts and adds',
        problem: 'Use the datapath to compute $R0 \\leftarrow 5 \\times R1$ in as few clocks as possible. R1 must keep its value.',
        steps: [
          '$5 \\times R1 = R1 + 4 \\times R1$, and the shifter can double the B operand once per pass.',
          'Clock 1: $R0 \\leftarrow \\text{sl}\\ R1$ (twice R1). R1 on bus B (SB = 01), shift left (SH = 01), FN = 1000 passes B; DST = 00, WE = 1: **00 01 0 01 1000 0 0 00 1**.',
          'Clock 2: $R0 \\leftarrow R1 + \\text{sl}\\ R0$, that is R1 + 4 × R1. SA = 01, SB = 00, SH = 01, FN = 0100, DST = 00: **01 00 0 01 0100 0 0 00 1**.',
          'Check with R1 = 13: clock 1 gives R0 = 26, clock 2 gives 13 + 52 = 65 = 5 × 13.',
        ],
        answer: 'Two clocks. Like any arithmetic in 8 bits, the result wraps around when 5 × R1 exceeds 255.',
        solved: { svg: mulSolvedSvg(), caption: 'The two clocks with R1 = 13. The shifter doubles whatever is on the B side, so R0 holds 2 × R1 after the first clock and R1 + 4 × R1 after the second.' },
      },
      {
        type: 'text',
        md: 'A hardware description language writes the whole ALU as one combinational process. The adder, the B-input logic and the logic unit become a few lines, and the synthesis tool builds the gates:',
      },
      {
        type: 'code',
        caption: 'The course ALU in VHDL and Verilog: B-input logic, adder with carry, overflow, and the logic unit. The marked lines are the B-input logic and the V flag.',
        variants: [
          { lang: 'vhdl', code: VHDL, mark: [21, 22, 23, 34] },
          { lang: 'verilog', code: VERILOG, mark: [9, 17] },
        ],
      },
      {
        type: 'keypoints',
        title: 'Key points',
        items: [
          'A datapath is the register file, the function unit (shifter and ALU), the constant input and the memory path, plus the multiplexers that route data between them; a control word sets all of them for one clock.',
          'A register file has two read ports (combinational, addresses SA and SB) and one write port (decoder + load enables, written at the clock edge).',
          'An ALU’s arithmetic half is one adder with B-input logic $Y_i = (B_i E) \\oplus I$: add, subtract, increment, decrement and transfer from three control bits. A logic unit and a multiplexer complete it.',
          'Z and N describe F; C is the carry out (unsigned overflow, or “no borrow” after A − B); $V = c_8 \\oplus c_7$ is signed overflow. C and V are independent.',
          'Logical shifts fill with 0, an arithmetic right shift copies the sign bit, a rotate recirculates bits. A barrel shifter shifts by any amount in $\\log_2 n$ stages of multiplexers.',
          'Encoding a transfer means choosing a value for every field; decoding means splitting the word into fields and reading what each one does.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Why does a register file in a datapath have two read ports but only one write port?',
        choices: ['An ALU operation reads two operands but produces one result per cycle', 'Writing is slower than reading, so one port is enough', 'Two write ports would need two clocks', 'The second read port is used to check the first'],
        answer: 0,
        explain: 'An operation like $R0 \\leftarrow R1 + R2$ needs both operands at once — two read ports — and stores one result — one write port. Processors that run several instructions per cycle add more ports of both kinds.',
      },
      {
        type: 'mcq',
        q: 'In our ALU, which B-input settings make the adder compute $A - 1$?',
        choices: ['E = 0, I = 1, $C_{in}$ = 0', 'E = 1, I = 1, $C_{in}$ = 1', 'E = 0, I = 0, $C_{in}$ = 1', 'E = 1, I = 0, $C_{in}$ = 0'],
        answer: 0,
        explain: 'With E = 0 the B input is replaced by 0, and I = 1 inverts that to 1111 1111, which is −1 in two’s complement. So $A + (-1) + 0 = A - 1$ (FN = 0010). E = 1, I = 1, $C_{in}$ = 1 is $A - B$.',
      },
      {
        type: 'numeric',
        q: 'The ALU adds 1001 0000 and 1011 0000. What is the 8-bit result F as an unsigned decimal number?',
        answer: 64,
        tolerance: 0,
        calc: [{ expr: '144+176', label: '1001 0000 = 144 and 1011 0000 = 176' }, { expr: 'Ans-256', label: 'Only 8 bits are kept: subtract 2⁸ = 256' }],
        explain: '144 + 176 = 320, which does not fit in 8 bits: F = 320 − 256 = **64** = 0100 0000, with C = 1. As signed numbers −112 + (−80) = −192, also out of range, so V = 1 as well.',
      },
      {
        type: 'tf',
        q: 'If an 8-bit addition sets C = 1, the result is also wrong when the bits are read as signed numbers.',
        answer: false,
        explain: 'C and V are independent. 200 + 100 (−56 + 100 as signed numbers) gives C = 1 but V = 0: the 8-bit result 44 is the correct signed answer.',
      },
      {
        type: 'multi',
        q: 'Which statements about $V = c_8 \\oplus c_7$ are true?',
        choices: ['V = 1 is only possible when both operands of the addition have the same sign', 'V = 1 means the result has a different sign from both operands', 'V = 1 whenever the result is negative', 'V is also 1 for every subtraction that borrows'],
        answer: [0, 1],
        explain: 'Adding numbers of opposite signs can never overflow. Signed overflow shows up as a result whose sign differs from the (common) sign of the operands. A negative result alone is normal, and a borrow is a C matter.',
      },
      {
        type: 'mcq',
        q: 'Which shift of 1100 1010 gives 1110 0101?',
        choices: ['Arithmetic shift right', 'Logical shift right', 'Rotate left', 'Logical shift left'],
        answer: 0,
        explain: 'All bits moved right one place and the sign bit 1 was copied into bit 7: an arithmetic shift right (−54 → −27). A logical shift right would give 0110 0101.',
      },
      {
        type: 'numeric',
        q: 'How many 2-to-1 multiplexers does a barrel shifter for 32-bit words need (one per bit per stage)?',
        answer: 160,
        tolerance: 0,
        calc: '32*log(32)/log(2)',
        explain: '$\\log_2 32 = 5$ stages of 32 multiplexers: $32 \\times 5 = 160$. It shifts by any amount from 0 to 31 in one pass through five multiplexers.',
      },
      {
        type: 'mcq',
        q: 'What does the control word 01 01 0 01 0100 0 0 01 1 do in our datapath?',
        choices: ['$R1 \\leftarrow R1 + \\text{sl}\\ R1$, i.e. R1 ← 3 × R1', '$R1 \\leftarrow R1 + R1$', '$R1 \\leftarrow \\text{sl}\\ R1$', '$M[R1] \\leftarrow R1$'],
        answer: 0,
        explain: 'SA = 01 and SB = 01 put R1 on both buses; SH = 01 shifts the B copy left (2 × R1); FN = 0100 adds; DST = 01 with WE = 1 writes R1. So R1 ← R1 + 2 × R1 = 3 × R1.',
      },
      { type: 'gen', exercise: 'alu-result-flags' },
      { type: 'gen', exercise: 'control-word-encode' },
    ],
  });
})();
