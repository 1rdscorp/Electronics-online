/* Combinational building blocks — lesson: Adders and subtractors */
(function () {
  'use strict';
  const R = String.raw;

  const F = EL.blocksFigs;
  const S = F.S;
  const C = F.C;

  /* One sum written out on paper: rows of digit cells with the carries above. Returns {svg, cx, y: {…}}.
   * rows: [{vals, label, color}], carries: [text or '' per column], o: {x, y, w} */
  function paperSum(x, y, carries, rows, o = {}) {
    const w = o.w || 34;
    let s = '';
    const n = rows[0].vals.length;
    const cx = [];
    for (let i = 0; i < n; i++) cx.push(x + i * w + w / 2);
    carries.forEach((c, i) => {
      if (c !== '') s += S.text(cx[i], y + 14, c, { size: 14, weight: 700, mono: true, anchor: 'middle', color: C.ana, raw: true });
    });
    let yy = y + 24;
    const ys = [];
    rows.forEach((r, k) => {
      if (r.rule) {
        s += S.line(x - 26, yy + 2, x + n * w + 4, yy + 2, { color: C.ink, width: 1.8 });
        yy += 8;
      }
      const c = F.cells(x, yy, r.vals, { w, h: 32, size: 17, tint: r.tint });
      s += c.svg;
      if (r.sign) s += S.text(x - 14, yy + 22, r.sign, { size: 17, weight: 700, mono: true, anchor: 'middle', raw: true });
      if (r.label) s += S.text(x + n * w + 14, yy + 21, r.label, { size: 13, weight: 600, color: r.color || C.muted });
      ys.push(yy);
      yy += 36;
    });
    return { svg: s, cx, ys, bottom: yy, w };
  }

  /* Adding on paper in decimal and in binary; one binary column is the job of a full adder. */
  function paperSvg() {
    const W = 700, H = 262;
    let s = '';
    s += F.title(150, 26, 'Decimal: carry when a column passes 9') + F.title(500, 26, 'Binary: carry when a column passes 1');
    s += F.divider(310, 14, 310, H - 14);
    const d = paperSum(96, 44, ['1', ''], [{ vals: ['4', '7'] }, { vals: ['3', '8'], sign: '+' }, { vals: ['8', '5'], rule: true }]);
    s += d.svg;
    s += F.t(180, 58, 'carry', { size: 12.5, color: C.ana });
    s += F.note(150, 222, '7 + 8 = 15: write 5, carry 1');
    s += F.note(150, 240, '1 + 4 + 3 = 8');
    const hot = (i) => (i === 1 ? C.acc : null);
    const b = paperSum(392, 44, ['1', '1', '', ''], [
      { vals: ['0', '1', '1', '0'], label: '6', tint: hot },
      { vals: ['0', '1', '1', '1'], sign: '+', label: '7', tint: hot },
      { vals: ['1', '1', '0', '1'], rule: true, label: '13', tint: hot },
    ]);
    s += S.rect(b.cx[1] - 20, 46, 40, b.bottom - 46, { fill: 'none', color: C.acc, width: 1.8, rx: 8, dash: '5 4' });
    s += b.svg;
    s += F.t(b.cx[3] + 34, 58, 'carries', { size: 12.5, color: C.ana });
    s += F.t(500, 222, 'marked column: 1 + 1 + carry 1 = 11', { size: 12.5, anchor: 'middle', color: C.acc });
    s += F.note(500, 240, 'sum bit 1, carry 1 to the next column: a full adder');
    return F.fig(W, H, 'Two sums written out on paper with their carries. Decimal: 47 plus 38 equals 85, with a carry of 1 from the units into the tens. Binary: 0110 plus 0111 equals 1101, 6 plus 7 equals 13; in the marked column 1 plus 1 plus a carry of 1 gives the sum bit 1 and a carry of 1.', s);
  }

  /* The half adder as two gates and as a block. */
  function halfAdderSvg() {
    const W = 640, H = 196;
    let s = '';
    s += F.title(190, 26, 'As gates') + F.title(500, 26, 'As a block');
    s += F.divider(380, 14, 380, H - 14);
    const gx = S.gate('xor', 196, 76, { h: 40 });
    const ga = S.gate('and', 196, 146, { h: 40 });
    s += S.wire([[84, gx.ins[0][1]], gx.ins[0]]) + S.wire([[84, gx.ins[1][1]], gx.ins[1]]);
    s += S.wire([[118, gx.ins[0][1]], [118, ga.ins[0][1]], ga.ins[0]]) + S.wire([[142, gx.ins[1][1]], [142, ga.ins[1][1]], ga.ins[1]]);
    s += S.dot(118, gx.ins[0][1]) + S.dot(142, gx.ins[1][1]);
    s += F.name(76, gx.ins[0][1] + 5, 'A', { anchor: 'end' }) + F.name(76, gx.ins[1][1] + 5, 'B', { anchor: 'end' });
    s += gx.svg + ga.svg;
    s += S.wire([gx.out, [266, gx.out[1]]], { color: C.acc, width: 2.6 }) + S.wire([ga.out, [266, ga.out[1]]], { color: C.ana, width: 2.6 });
    s += S.fx(274, gx.out[1] + 5, 'S = A ⊕ B', { size: 15, color: C.acc }) + S.fx(274, ga.out[1] + 5, 'C = A·B', { size: 15, color: C.ana });
    const b = F.block(456, 60, 88, 96, {
      title: 'HA', titleSize: 16,
      left: [{ n: 'A', at: 0.3, lab: 'A' }, { n: 'B', at: 0.7, lab: 'B' }],
      right: [{ n: 'S', at: 0.3, lab: 'S', color: C.acc, labColor: C.acc }, { n: 'C', at: 0.7, lab: 'C', color: C.ana, labColor: C.ana }],
    });
    s += b.svg;
    s += F.note(500, 180, 'sum and carry of two bits');
    return F.fig(W, H, 'A half adder. As gates: A and B go to an XOR gate that gives the sum S and to an AND gate that gives the carry C. As a block: a box named HA with inputs A and B and outputs S and C.', s);
  }

  /* A row of four full adders. o: {sub (XOR gates on B and a SUB line), A, B (bit strings, most significant bit first),
   * c0, solved (show the carries and the sum), label} */
  function chainSvg(o) {
    const sub = !!o.sub;
    const W = 730, H = sub ? 322 : 232;
    const fy = sub ? 168 : 78, fw = 96, fh = 72, pitch = 152;
    const fx = (i) => 562 - i * pitch;
    const bit = (str, i) => +str[3 - i];
    const A = o.A, B = o.B;
    const c = [o.c0 || 0];
    const sum = [];
    const bx = [];
    if (A) {
      for (let i = 0; i < 4; i++) {
        bx[i] = sub && o.c0 ? 1 - bit(B, i) : bit(B, i);
        const t = bit(A, i) + bx[i] + c[i];
        sum[i] = t & 1;
        c[i + 1] = t >> 1;
      }
    }
    let s = '';
    const yc = fy + fh / 2;
    const subY = 58;
    for (let i = 0; i < 4; i++) {
      const x = fx(i);
      const xa = x + fw * 0.27, xb = x + fw * 0.73;
      // carry out to the left
      const xl = i < 3 ? fx(i + 1) + fw : 46;
      s += S.wire([[x, yc], [xl, yc]], { color: C.ana, width: 2.4 });
      if (i < 3) s += S.head((x + xl) / 2 - 4, yc, Math.PI, { color: C.ana, head: 8 });
      s += F.name((x + xl) / 2, yc - 9, 'C_' + (i + 1), { anchor: 'middle', color: C.ana });
      if (A && o.solved) s += F.val((x + xl) / 2, yc + 20, String(c[i + 1]), { color: C.ana });
      else if (A) s += F.val((x + xl) / 2, yc + 20, '?', { color: C.muted });
      // A_i
      const ya = sub ? 104 : 30;
      s += S.wire([[xa, ya + 8], [xa, fy]]) + F.name(xa, ya, 'A_' + i, { anchor: 'middle' });
      if (A) s += F.val(xa - 13, sub ? fy - 12 : fy - 14, String(bit(A, i)), { color: C.ink });
      // B_i, through an XOR gate in the adder-subtractor
      s += F.name(xb - (sub ? 8 : 0), 30, 'B_' + i, { anchor: 'middle' });
      if (sub) {
        const g = F.gateDown('xor', xb, 84, { h: 32 });
        const gl = g.ins.reduce((u, v) => (u[0] < v[0] ? u : v));
        const gr = g.ins.reduce((u, v) => (u[0] > v[0] ? u : v));
        s += S.wire([[gl[0], 38], gl]) + S.wire([[gr[0], subY], gr], { color: C.warn }) + S.dot(gr[0], subY, { color: C.warn });
        s += S.wire([g.out, [xb, fy]], { color: C.acc, width: 2.4 }) + g.svg;
        if (A) {
          s += F.val(gl[0] - 13, 50, String(bit(B, i)), { color: C.ink });
          s += F.val(xb + 13, fy - 12, String(bx[i]), { color: C.acc });
        }
      } else {
        s += S.wire([[xb, 38], [xb, fy]]);
        if (A) s += F.val(xb + 13, fy - 14, String(bit(B, i)), { color: C.ink });
      }
      s += F.box(x, fy, fw, fh, { rx: 6 });
      s += S.text(x + fw / 2, yc + 6, 'FA', { size: 16, weight: 700, anchor: 'middle', raw: true });
      // S_i
      s += S.wire([[x + fw / 2, fy + fh], [x + fw / 2, fy + fh + 24]], { color: C.acc, width: 2.4 });
      s += F.name(x + fw / 2 - (A ? 14 : 0), fy + fh + 44, 'S_' + i, { anchor: 'middle', color: C.acc });
      if (A) s += F.val(x + fw / 2 + 12, fy + fh + 44, o.solved ? String(sum[i]) : '?', { color: o.solved ? C.acc : C.muted, size: 15 });
    }
    // the carry in on the right
    const xr = fx(0) + fw;
    if (sub) {
      s += S.wire([[fx(3) + fw * 0.73 + 8, subY], [706, subY], [706, yc], [xr, yc]], { color: C.warn });
      s += F.t(706, subY - 9, 'SUB' + (A ? ' = ' + (o.c0 ? 1 : 0) : ''), { size: 13, weight: 700, anchor: 'end', color: C.warn });
      s += F.name(xr + 26, yc - 9, 'C_0', { anchor: 'middle', color: C.warn });
      if (A) s += F.val(xr + 26, yc + 20, String(c[0]), { color: C.warn });
    } else {
      s += S.wire([[xr, yc], [xr + 46, yc]], { color: C.ana, width: 2.4 });
      s += F.name(xr + 28, yc - 9, 'C_0', { anchor: 'middle', color: C.ana });
      if (A) s += F.val(xr + 28, yc + 20, String(c[0]), { color: C.ana });
    }
    s += F.note(fx(3) + fw / 2, H - 8, 'most significant bit', { size: 12 }) + F.note(fx(0) + fw / 2, H - 8, 'least significant bit', { size: 12 });
    return F.fig(W, H, o.label, s);
  }

  /* Two additions with the same adder: the carry-out C4 for unsigned numbers, the overflow V for signed ones. */
  function overflowSvg() {
    const W = 720, H = 312;
    let s = '';
    const panel = (x0, title, a, b, lines) => {
      const bits = (v) => v.toString(2).padStart(4, '0').split('');
      const c = [0];
      for (let i = 0; i < 4; i++) c[i + 1] = ((a >> i & 1) + (b >> i & 1) + c[i]) >> 1;
      const sum = (a + b) & 15;
      const x = x0 + 150;
      s += F.title(x0 + 180, 24, title);
      // the sign column
      s += F.area(x - 2, 84, 38, 118, C.acc, 0.1);
      const p = paperSum(x, 60, [String(c[3]), String(c[2]), String(c[1]), ''], [{ vals: bits(a) }, { vals: bits(b), sign: '+' }, { vals: bits(sum), rule: true }]);
      s += p.svg;
      // C4 leaves the sign column on the left
      s += S.text(p.cx[0] - 34, 74, String(c[4]), { size: 14, weight: 700, mono: true, anchor: 'middle', color: C.ana, raw: true });
      s += S.rect(p.cx[0] - 48, 59, 66, 21, { fill: 'none', color: C.ana, width: 1.6, rx: 6 });
      s += F.name(p.cx[0] - 58, 75, 'C_4', { anchor: 'end', color: C.ana }) + F.name(p.cx[0], 52, 'C_3', { anchor: 'middle', color: C.ana });
      s += F.note(p.cx[0], 216, 'sign', { size: 12 });
      const v = c[4] ^ c[3];
      s += S.fx(x0 + 180, 246, 'V = C_4 ⊕ C_3 = ' + c[4] + ' ⊕ ' + c[3] + ' = ' + v, { size: 15, anchor: 'middle', color: C.ana });
      lines.forEach(([t, ok], i) => (s += F.t(x0 + 180, 272 + i * 19, t, { size: 12.5, weight: 700, anchor: 'middle', color: ok ? C.good : C.bad })));
    };
    panel(0, '1011 + 0110', 11, 6, [['unsigned: 11 + 6 = 17 does not fit (carry-out 1)', false], ['signed: −5 + 6 = +1 is right (V = 0)', true]]);
    panel(360, '0111 + 0101', 7, 5, [['unsigned: 7 + 5 = 12 is right (carry-out 0)', true], ['signed: 7 + 5 reads as −4 (V = 1)', false]]);
    s += F.divider(360, 14, 360, H - 14);
    return F.fig(W, H, 'Two 4-bit additions written out with their carries. 1011 plus 0110 gives 0001 with the carries C4 and C3 both 1, so V is 0: wrong as an unsigned sum, right as a signed one. 0111 plus 0101 gives 1100 with C4 equal to 0 and C3 equal to 1, so V is 1: right as an unsigned sum, wrong as a signed one.', s);
  }

  /* The lookahead carry C2 as a two-level AND-OR circuit. */
  function lookaheadSvg() {
    const W = 660, H = 262;
    let s = '';
    const a1 = S.gate('and', 200, 106, { h: 40 });
    const a2 = S.gate('and', 200, 182, { n: 3, h: 64 });
    const go = S.gate('or', 332, 112, { n: 3, h: 56 });
    const yg = 48;
    const lab = (y, t) => F.name(146, y + 5, t, { anchor: 'end' });
    s += S.wire([[154, yg], [302, yg], [302, go.ins[0][1]], go.ins[0]]) + lab(yg, 'G_1');
    s += S.wire([[154, a1.ins[0][1]], a1.ins[0]]) + lab(a1.ins[0][1], 'P_1') + S.wire([[154, a1.ins[1][1]], a1.ins[1]]) + lab(a1.ins[1][1], 'G_0');
    a2.ins.forEach((p, i) => (s += S.wire([[154, p[1]], p]) + lab(p[1], ['P_1', 'P_0', 'C_0'][i])));
    s += F.route(a1.out, go.ins[1], 280) + S.wire([a2.out, [302, a2.out[1]], [302, go.ins[2][1]], go.ins[2]]);
    s += a1.svg + a2.svg + go.svg;
    s += S.wire([go.out, [412, go.out[1]]], { color: C.acc, width: 2.6 }) + S.fx(420, go.out[1] + 5, 'C_2', { size: 16, color: C.acc });
    const tx = 474;
    s += F.t(tx, 52, 'column 1 makes a carry', { size: 12.5 });
    s += F.t(tx, 102, 'or column 0 makes one and', { size: 12.5 }) + F.t(tx, 118, 'column 1 passes it on', { size: 12.5 });
    s += F.t(tx, 178, 'or the carry-in passes', { size: 12.5 }) + F.t(tx, 194, 'through both columns', { size: 12.5 });
    s += S.line(462, 40, 462, 58, { color: C.muted, width: 1.6 }) + S.line(462, 90, 462, 124, { color: C.muted, width: 1.6 }) + S.line(462, 166, 462, 200, { color: C.muted, width: 1.6 });
    s += S.fx(300, 248, 'C_2 = G_1 + P_1·G_0 + P_1·P_0·C_0', { size: 15, anchor: 'middle' });
    return F.fig(W, H, 'The carry C2 of a lookahead adder as two levels of gates: an OR gate fed by G1, by an AND gate of P1 and G0, and by an AND gate of P1, P0 and C0. No input of the circuit is another carry.', s);
  }

  EL.lesson({
    id: 'adders',
    subcategory: 'combinational',
    title: 'Adders and subtractors',
    summary: 'How gates add: the half adder, the full adder, ripple-carry adders and their carry delay, subtraction with two’s complement in an adder-subtractor, the overflow flag, and a first look at carry lookahead.',
    level: 'beginner',
    minutes: 45,
    objectives: [
      'Write the truth tables and equations of the half adder and the full adder',
      'Build a multi-bit ripple-carry adder from full adders and add binary numbers column by column',
      'Estimate the worst-case delay of a ripple-carry adder',
      'Subtract with an adder using two’s complement, and explain the adder-subtractor circuit',
      'Detect signed overflow with V = C₄ ⊕ C₃ and tell it apart from an unsigned carry',
      'Explain the idea of generate, propagate and carry lookahead',
    ],
    references: [
      { book: 'brown', where: 'Chapter 3, sections 3.2 Addition of Unsigned Numbers, 3.3 Signed Numbers (adder and subtractor unit, arithmetic overflow) and 3.4 Fast Adders' },
      { book: 'mano', where: 'Chapter 3, sections 3-9 Binary Adders, 3-10 Binary Subtraction and 3-11 Binary Adder-Subtractors' },
      { book: 'hwang', where: 'Chapter 4, sections 4.2 Adder (full adder, ripple-carry adder, carry-lookahead adder), 4.3 Two’s Complement Binary Numbers, 4.4 Subtractor and 4.5 Adder-Subtractor Combination' },
      { book: 'merrick', where: 'Chapter 10, Numbers and Math: addition, subtraction and how FPGAs implement math operations' },
      { book: 'kleitz', where: 'Chapter 7, Arithmetic Operations and Circuits (7-6 Arithmetic Circuits, 7-7 Four-Bit Full-Adder ICs)' },
      { book: 'maini', where: 'Chapter 7, Arithmetic Circuits (7.3 Arithmetic Circuits – Basic Building Blocks, 7.4 Adder–Subtractor, 7.5 BCD Adder)' },
      { book: 'sarkar', where: 'Chapter 1, Combinational Circuits (1.24 Digital Arithmetic Half Adder/Half Subtractor to 1.27 n Bit Parallel Full Adder)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.3.4 Binary Adders, 12.3.5 Binary Adder/Subtractor)' },
    ],
    tags: ['adder', 'half adder', 'full adder', 'ripple carry', 'subtractor', 'two’s complement', 'overflow', 'carry lookahead'],
    blocks: [
      {
        type: 'text',
        md:
          'Adding in [[Binary|binary]] works exactly like adding on paper in decimal, only with two digits. Line the numbers up, add each column from the right, and whenever a column overflows, write down the low digit and **carry** a 1 into the next column. In binary a column overflows very easily: $1 + 1 = 10_2$ — sum 0, carry 1.',
      },
      {
        type: 'figure',
        svg: paperSvg(),
        caption: 'The same method in both number systems. In binary every column adds at most two bits and a carry, and gives one sum bit and one carry: that single column is the circuit to build.',
      },
      {
        type: 'text',
        md:
          'So a hardware adder needs a small circuit for **one column**, repeated once per bit. Each copy adds two bits plus the [[Carry|carry]] that arrives from the column on its right, and passes its own carry to the left. This lesson builds that column circuit from gates and then chains it.',
      },
      { type: 'text', md: '## The half adder' },
      {
        type: 'text',
        md: R`The rightmost column has no incoming carry, so it adds just two bits $A$ and $B$. Look at the four cases: the **sum** bit is 1 when exactly one input is 1 — that is XOR — and the **carry** is 1 only when both are 1 — that is AND. This two-gate circuit is a [[Half adder|half adder]].`,
      },
      {
        type: 'table',
        caption: 'Half adder',
        head: ['A', 'B', 'Carry C', 'Sum S', 'A + B in decimal'],
        rows: [['0', '0', '0', '0', '0'], ['0', '1', '0', '1', '1'], ['1', '0', '0', '1', '1'], ['1', '1', '1', '0', '2']],
      },
      {
        type: 'formula',
        tex: R`S = A \oplus B \quad\quad C = A\,B`,
        caption: 'Half adder: one XOR gate and one AND gate',
      },
      {
        type: 'figure',
        svg: halfAdderSvg(),
        caption: 'The half adder as its two gates and as the block that later drawings use.',
      },
      { type: 'text', md: '## The full adder' },
      {
        type: 'text',
        md:
          R`Every other column has **three** bits to add: $A_i$, $B_i$ and the carry-in $C_i$. The result is between 0 and 3, which fits in two bits: a sum bit $S_i$ and a carry-out $C_{i+1}$. A circuit that does this is a [[Full adder|full adder]]. The sum is 1 when an **odd** number of inputs are 1 (a 3-input XOR); the carry is 1 when **at least two** inputs are 1 (the *majority* function).` +
          '\n\n' +
          R`A tidy way to build it is from two half adders. The first adds $A$ and $B$ and produces $P = A \oplus B$ and $G = A B$. The second adds $P$ and the carry-in: the sum is $P \oplus C_{in}$, and its carry $T = P\,C_{in}$. A carry leaves the column if either half adder made one: $C_{out} = G + T$. The labels P, G and T in the animation are these three internal signals.`,
      },
      {
        type: 'formula',
        tex: R`S = A \oplus B \oplus C_{in}`,
        caption: 'Full adder, sum bit: 1 when an odd number of the three inputs are 1',
      },
      {
        type: 'formula',
        tex: R`C_{out} = A\,B + C_{in}\,(A \oplus B)`,
        caption: R`Full adder, carry out: 1 when at least two inputs are 1. Multiplied out it is $A\,B + A\,C_{in} + B\,C_{in}$.`,
        where: [['C_{in}', 'carry into this column'], ['C_{out}', 'carry to the next column']],
      },
      {
        type: 'sim',
        id: 'full-adder',
        params: { view: 'fa' },
        caption: 'The full adder built from two half adders and an OR gate. It steps through all eight input combinations by itself; switch *auto* off and set A, B and Cin by hand. Watch new values travel through the gates (orange rings show a gate whose output is about to change) and compare the timing diagram: S and Cout settle a few gate delays after the inputs change.',
      },
      {
        type: 'table',
        caption: 'Full adder truth table',
        head: ['A', 'B', '$C_{in}$', '$C_{out}$', 'S', 'total'],
        rows: [
          ['0', '0', '0', '0', '0', '0'],
          ['0', '0', '1', '0', '1', '1'],
          ['0', '1', '0', '0', '1', '1'],
          ['0', '1', '1', '1', '0', '2'],
          ['1', '0', '0', '0', '1', '1'],
          ['1', '0', '1', '1', '0', '2'],
          ['1', '1', '0', '1', '0', '2'],
          ['1', '1', '1', '1', '1', '3'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A full adder has $A = 1$, $B = 0$, $C_{in} = 1$. What are $C_{out}$ and $S$?',
          choices: ['$C_{out} = 1$, $S = 0$', '$C_{out} = 0$, $S = 1$', '$C_{out} = 1$, $S = 1$', '$C_{out} = 0$, $S = 0$'],
          answer: 0,
          explain: '1 + 0 + 1 = 2 = 10₂, so the carry-out is **1** and the sum bit is **0**.',
        },
      },
      { type: 'text', md: '## The ripple-carry adder' },
      {
        type: 'text',
        md: R`To add two $n$-bit numbers, place $n$ full adders side by side and connect each carry-out to the carry-in of the next column on the left. The first carry-in $C_0$ is 0 for plain addition; the last carry-out $C_n$ is the extra bit of the result. This is a [[Ripple-carry adder|ripple-carry adder]] — the name describes what the carries do.`,
      },
      {
        type: 'example',
        title: 'Adding two 4-bit numbers',
        problem: 'Add $A = 1011_2$ (11) and $B = 0110_2$ (6) with a 4-bit ripple-carry adder ($C_0 = 0$). Give every carry and the result.',
        figure: {
          svg: chainSvg({ A: '1011', B: '0110', c0: 0, label: 'Four full adders in a row, the least significant bit on the right. The inputs are A = 1011 and B = 0110 and the first carry-in is 0; the carries between the stages and the four sum bits are still unknown.' }),
          caption: 'The adder with the two numbers applied. Each carry-out feeds the next stage on its left.',
        },
        steps: [
          'Column 0: $1 + 0 + C_0(0) = 1$ → $S_0 = 1$, $C_1 = 0$.',
          'Column 1: $1 + 1 + 0 = 2 = 10_2$ → $S_1 = 0$, $C_2 = 1$.',
          'Column 2: $0 + 1 + 1 = 2$ → $S_2 = 0$, $C_3 = 1$.',
          'Column 3: $1 + 0 + 1 = 2$ → $S_3 = 0$, $C_4 = 1$.',
          'The four sum bits are $S_3S_2S_1S_0 = 0001$ and the carry-out is $C_4 = 1$. Together: $1\\,0001_2 = 17$ ✓ (11 + 6 = 17).',
        ],
        answer: 'Sum bits 0001 with carry-out 1, i.e. the 5-bit result 10001₂ = 17. With only 4 bits available, the carry-out says the unsigned result did not fit.',
        solved: {
          svg: chainSvg({ A: '1011', B: '0110', c0: 0, solved: true, label: 'The same four full adders with the results: the carries C1 to C4 are 0, 1, 1 and 1 and the sum bits S3 to S0 are 0001.' }),
          caption: 'Work from right to left: each stage needs the carry of the stage before it. The carries are 0, 1, 1, 1 and the sum bits 0001.',
        },
      },
      {
        type: 'text',
        md:
          'The price of this simple structure is **time**. Column 3 cannot produce its final answer until its carry-in is final, which waits for column 2, which waits for column 1… In the worst case a carry created in column 0 must ripple through every stage — for example $1111 + 0001$, where it passes all four columns and comes out as $C_4$. If each full adder needs about two gate delays to pass a carry on, an $n$-bit ripple-carry adder needs roughly $2n$ gate delays: 8 for 4 bits, 64 for 32 bits.\n\n' +
          'Until the carries have settled, the sum outputs may show wrong, temporary values. Try it below: choose the preset 7 + 1 and watch the carry crawl from right to left, then compare with 3 + 4, where no carry is created at all, and with 15 + 1, the longest ripple a 4-bit adder can have.',
      },
      {
        type: 'sim',
        id: 'full-adder',
        params: { view: 'ripple' },
        caption: 'A 4-bit ripple-carry adder-subtractor. Pick a preset (each one starts from a cleared adder, 0 + 0, so the *Settled after* times can be compared) or set A and B bit by bit; the trace shows when each sum bit and carry settles. The flags show the carry-out $C_4$ and the signed overflow V.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'In a ripple-carry adder each full adder passes a carry on after 2 gate delays. How many gate delays does the carry need, in the worst case, to travel through a 16-bit adder?',
          answer: 32,
          placeholder: 'a whole number',
          tolerance: 0,
          calc: '16*2',
          explain: 'The carry may have to pass all 16 stages, 2 gate delays each: 16 × 2 = **32** gate delays. Doubling the width doubles the delay — the reason fast adders exist.',
        },
      },
      { type: 'text', md: '## Subtraction with an adder' },
      {
        type: 'text',
        md: R`Computers almost never contain a separate subtractor. Instead they use **two’s complement** (see [Binary arithmetic and two’s complement](#lesson-signed-numbers)): the negative of $B$ is found by inverting all its bits and adding 1, so $A - B = A + \overline{B} + 1$. An adder already has a spare input for the “+1”: the first carry-in $C_0$.` + '\n\n' +
          'The **adder-subtractor** puts an XOR gate in front of every B input. All the XOR gates share a control line **SUB**, which also drives $C_0$. Remember that $B \\oplus 0 = B$ and $B \\oplus 1 = \\overline{B}$:\n\n' +
          '* SUB = 0: the B bits pass unchanged and $C_0 = 0$ → the circuit computes $A + B$.\n' +
          '* SUB = 1: the B bits are inverted and $C_0 = 1$ → the circuit computes $A + \\overline{B} + 1 = A - B$.',
      },
      {
        type: 'figure',
        svg: chainSvg({ sub: true, label: 'A four-bit adder-subtractor: each B bit passes through an XOR gate controlled by the SUB line, and SUB is also the carry into the rightmost full adder.' }),
        caption: 'A 4-bit adder-subtractor. The SUB line both inverts B (through the XOR gates) and supplies the +1 as the carry into the rightmost full adder.',
      },
      {
        type: 'example',
        title: 'Subtracting 3 from 5',
        problem: 'Compute $0101_2 - 0011_2$ (5 − 3) with a 4-bit adder-subtractor.',
        steps: [
          'SUB = 1, so the XOR gates invert B: $\\overline{0011} = 1100$, and $C_0 = 1$.',
          'Add: $0101 + 1100 + 1$. Column by column from the right: $1+0+1 = 10_2$ (S=0, carry 1); $0+0+1 = 1$ (S=1, carry 0); $1+1+0 = 10_2$ (S=0, carry 1); $0+1+1 = 10_2$ (S=0, carry 1).',
          'Result bits $S_3S_2S_1S_0 = 0010 = 2$ ✓ and carry-out $C_4 = 1$.',
          'For subtraction of unsigned numbers, $C_4 = 1$ means **no borrow** was needed ($A \\ge B$). If $A < B$, $C_4$ would be 0 and the result would be the negative difference in two’s complement.',
        ],
        answer: '0101 − 0011 = 0010 (2), with C₄ = 1 meaning “no borrow”.',
        solved: {
          svg: chainSvg({ sub: true, A: '0101', B: '0011', c0: 1, solved: true, label: 'The adder-subtractor computing 0101 minus 0011 with SUB at 1: the XOR gates turn B into 1100, the first carry-in is 1, the carries C1 to C4 are 1, 0, 1 and 1 and the sum bits are 0010.' }),
          caption: 'SUB = 1 turns B = 0011 into 1100 (blue, below the XOR gates) and puts a 1 on $C_0$. The sum bits read 0010 and $C_4 = 1$.',
        },
      },
      { type: 'text', md: '## Overflow' },
      {
        type: 'text',
        md:
          'A 4-bit two’s-complement number can hold values from −8 to +7. If the true result of an addition is outside that range, the 4 bits cannot represent it and the answer “wraps around”: $0111 + 0101$ (7 + 5 = 12) gives $1100$, which as a signed number means −4. This is [[Overflow|overflow]], and an adder signals it with an **overflow flag** $V$.\n\n' +
          'Overflow can only happen when both operands have the **same sign** and the result comes out with the **other** sign. In terms of the carries there is an even simpler test: overflow occurred exactly when the carry **into** the sign column differs from the carry **out of** it.',
      },
      {
        type: 'formula',
        tex: R`V = C_n \oplus C_{n-1}`,
        caption: R`Signed overflow flag: one XOR gate on the last two carries (for 4 bits, $V = C_4 \oplus C_3$)`,
      },
      {
        type: 'figure',
        svg: overflowSvg(),
        caption: 'One adder, two flags. Compare the carry into the sign column ($C_3$) with the carry out of it ($C_4$): when they differ, the signed result is wrong, whatever the carry-out says about the unsigned one.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Carry-out $C_n$', md: 'Matters for **unsigned** numbers. $C_n = 1$ after an addition means the result is too big for $n$ bits (11 + 6 = 17 > 15).' },
          { title: 'Overflow $V$', md: 'Matters for **signed** (two’s-complement) numbers. $V = 1$ means the result is outside −2ⁿ⁻¹ … 2ⁿ⁻¹ − 1 (7 + 5 = 12 > 7). The same bits are added either way — only the interpretation differs.' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'Adding two 4-bit signed numbers with **opposite** signs can never overflow.',
          answer: true,
          explain: 'With one positive and one negative operand the result lies between the two operands, so it always fits. Overflow needs two operands of the same sign.',
        },
      },
      { type: 'text', md: '## A first look at carry lookahead' },
      {
        type: 'text',
        md:
          R`The ripple adder is slow because each carry waits for the previous one. **Carry lookahead** computes the carries directly from the inputs instead. For each column define a *generate* signal $G_i = A_i B_i$ (this column makes a carry by itself) and a *propagate* signal $P_i = A_i \oplus B_i$ (this column passes an incoming carry on). Then $C_{i+1} = G_i + P_i\,C_i$, and substituting repeatedly removes the chain:` + '\n\n' +
          R`$$C_2 = G_1 + P_1 G_0 + P_1 P_0 C_0$$`,
      },
      {
        type: 'figure',
        svg: lookaheadSvg(),
        caption: 'The carry $C_2$ built directly: two levels of gates, and none of its inputs is another carry. Each AND gate is one way for a carry to arrive at column 2.',
      },
      {
        type: 'text',
        md:
          'Every carry becomes a two-level AND-OR expression of the inputs, so all carries are ready after a few gate delays no matter how wide the adder is — at the cost of many more, and wider, gates. Real adders mix the two ideas (lookahead inside blocks of 4 or 8 bits, rippling or lookahead between blocks). FPGAs take another route: they contain dedicated, very fast **carry-chain** wiring next to their look-up tables, so a plain ripple adder described in an [[HDL]] is already quick.\n\n' +
          'On a circuit board the usual 4-bit adder chip, the 74HC283, already has lookahead for its four bits built in; wider adders chain several chips from $C_4$ to the next $C_0$, so the carry still ripples from chip to chip. [Carry-lookahead adders and multipliers](#lesson-fast-adders) works the lookahead equations out in full and compares the delays.',
      },
      {
        type: 'code',
        caption: 'In an HDL you simply write “+”; the synthesis tool builds the adder (on an FPGA, using the carry chain). The 5-bit result keeps the carry-out.',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            'use ieee.numeric_std.all;\n' +
            '\n' +
            'entity add4 is\n' +
            '  port (\n' +
            '    a, b : in  unsigned(3 downto 0);\n' +
            '    cin  : in  std_logic;\n' +
            '    s    : out unsigned(3 downto 0);\n' +
            '    cout : out std_logic\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of add4 is\n' +
            '  signal sum : unsigned(4 downto 0);  -- 5 bits keep the carry\n' +
            'begin\n' +
            '  sum  <= (\'0\' & a) + b + cin;  -- adding the std_logic cin needs VHDL-2008\n' +
            '  s    <= sum(3 downto 0);\n' +
            '  cout <= sum(4);\n' +
            'end architecture;' },
          { lang: 'verilog', code:
            'module add4 (\n' +
            '  input  wire [3:0] a, b,\n' +
            '  input  wire       cin,\n' +
            '  output wire [3:0] s,\n' +
            '  output wire       cout\n' +
            ');\n' +
            '  assign {cout, s} = a + b + cin;\n' +
            'endmodule' },
        ],
      },
      { type: 'text', md: '## Build it yourself' },
      {
        type: 'sim',
        id: 'logic-builder',
        params: { preset: 'half-adder', height: 380, panels: ['truth'] },
        caption: 'A half adder in the logic circuit builder. Click A and B, then add an OR gate and a second half adder to turn it into a full adder — the truth table shows when your circuit is right. *Open in builder* takes it to the full page; the guided lab [Build an adder from gates](#lab-build-full-adder-lab) walks you through it.',
      },
      {
        type: 'keypoints',
        items: [
          R`Half adder: $S = A \oplus B$, $C = AB$. Full adder: $S = A \oplus B \oplus C_{in}$, $C_{out} = AB + C_{in}(A \oplus B)$ — the majority of the three inputs.`,
          'A ripple-carry adder chains $n$ full adders; it is simple but its worst-case delay grows with $n$ (about 2 gate delays per bit).',
          R`Subtraction: $A - B = A + \overline{B} + 1$. An adder-subtractor uses XOR gates on B and feeds SUB into $C_0$.`,
          'The carry-out $C_n$ flags unsigned overflow (or, after subtraction, “no borrow”); $V = C_n \\oplus C_{n-1}$ flags signed overflow.',
          R`Carry lookahead uses generate $G_i = A_iB_i$ and propagate $P_i = A_i \oplus B_i$ to compute all carries in parallel.`,
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which pair of gates forms a half adder?',
        choices: ['XOR for the sum, AND for the carry', 'OR for the sum, AND for the carry', 'AND for the sum, XOR for the carry', 'XNOR for the sum, OR for the carry'],
        answer: 0,
        explain: 'The sum of two bits is 1 when they differ (XOR); the carry is 1 only when both are 1 (AND).',
      },
      {
        type: 'multi',
        q: 'For which input combinations $A\\,B\\,C_{in}$ is the carry-out of a full adder equal to 1? Select all that apply.',
        choices: ['0 1 1', '1 0 0', '1 0 1', '1 1 0', '0 0 1', '1 1 1'],
        answer: [0, 2, 3, 5],
        explain: 'The carry-out is the majority function: it is 1 whenever **two or more** inputs are 1 — 011, 101, 110 and 111.',
      },
      {
        type: 'numeric',
        q: 'What is the 4-bit sum $S_3S_2S_1S_0$ of $0110 + 0111$, written as a decimal number? (Ignore the carry-out, which is 0 here.)',
        answer: 13,
        placeholder: 'a whole number',
        tolerance: 0,
        calc: '6+7',
        explain: '6 + 7 = 13 = 1101₂, which fits in 4 bits, so the carry-out is 0 and the sum bits read **13**.',
      },
      {
        type: 'tf',
        q: 'In a ripple-carry adder, the most significant sum bit can show a wrong value for a short time after the inputs change.',
        answer: true,
        explain: 'The top column computes with whatever carry it currently receives. Until the carry chain has settled, its sum bit may be temporarily wrong — the adder must be given enough time (a clock period) before its result is used.',
      },
      {
        type: 'mcq',
        q: 'In a 4-bit adder-subtractor the control line SUB = 1. What does the circuit compute?',
        choices: [R`$A + \overline{B} + 1$, which equals $A - B$`, '$A + B + 1$', R`$\overline{A} + B + 1$, which equals $B - A$`, R`$A + \overline{B}$, which equals $A - B$`],
        answer: 0,
        explain: 'SUB = 1 makes every XOR gate invert its B bit and sets the first carry-in to 1, so the adder computes A + B̄ + 1 = A − B in two’s complement.',
      },
      {
        type: 'mcq',
        q: 'Two 4-bit signed numbers are added: $0110 + 0011$ (6 + 3). What is the result and is there overflow?',
        choices: ['1001 with V = 1 (overflow: 9 does not fit)', '1001 with V = 0', '0101 with V = 1', '1001 with C₄ = 1 and V = 0'],
        answer: 0,
        explain: '6 + 3 = 9, but the largest 4-bit signed value is +7. The bits come out as 1001, which would mean −7. C₃ = 1 and C₄ = 0, so V = C₄ ⊕ C₃ = **1**.',
      },
      {
        type: 'match',
        q: 'Match each signal with its meaning.',
        pairs: [
          ['$G_i = A_iB_i$', 'column i creates a carry by itself'],
          ['$P_i = A_i \\oplus B_i$', 'column i passes an incoming carry on'],
          ['$C_4$ after an unsigned addition', 'the result needed a fifth bit'],
          ['$V = C_4 \\oplus C_3$', 'the signed result is out of range'],
        ],
        explain: 'Generate and propagate are the lookahead signals; the carry-out flags unsigned overflow and V flags signed overflow.',
      },
      {
        type: 'order',
        q: 'A carry is created in bit 0 of a 4-bit ripple-carry adder. Put the events in the order they happen.',
        items: ['$C_1$ becomes valid', '$C_2$ becomes valid', '$C_3$ becomes valid', '$S_3$ and $C_4$ become valid'],
        explain: 'Each stage waits for the carry of the stage before it, so the carries settle from right to left and the top sum bit is the last to be correct.',
      },
      { type: 'gen', exercise: 'four-bit-addition' },
      { type: 'gen', exercise: 'twos-complement-subtract' },
    ],
  });
})();
