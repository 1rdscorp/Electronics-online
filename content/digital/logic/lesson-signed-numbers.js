/* Number systems — lesson: Binary arithmetic and two's complement */
(function () {
  'use strict';
  const R = String.raw;

  const minus = (v) => (v < 0 ? '−' + -v : v === 0 && Object.is(v, -0) ? '−0' : String(v));

  // All 4-bit patterns read four different ways.
  const repRows = [];
  for (let u = 0; u < 16; u++) {
    const neg = u >= 8;
    const mag = u & 7;
    const sm = neg ? (mag === 0 ? '−0' : '−' + mag) : String(mag);
    const oc = neg ? ((~u & 7) === 0 ? '−0' : '−' + (~u & 7)) : String(u);
    const tc = neg ? u - 16 : u;
    repRows.push(['`' + u.toString(2).padStart(4, '0') + '`', String(u), sm, oc, minus(tc)]);
  }

  /* ------------------------------------------------------------------ figures (EL.dlogic.svg) */
  const S = EL.dlogic.svg;
  const ACC = 'var(--c-accent)';
  const POS = 'var(--c-digital)';
  const NEG = 'var(--c-analog)';
  const BAD = 'var(--c-bad)';
  const GOOD = 'var(--c-good)';
  const note = (x, y, t, o = {}) => S.text(x, y, t, Object.assign({ size: 12.5, weight: 500, color: S.MUTED }, o));
  const signedText = (v) => (v > 0 ? '+' + v : v < 0 ? '−' + -v : '0');

  /**
   * The sixteen 4-bit patterns on a circle, 0000 at the top, counting up clockwise.
   * o: {cx, cy, value(k) → {text, color}, seam (the range ends between pattern seam - 1 and pattern seam),
   *     plain (one ring color: the patterns are read as unsigned), move: {from, steps, color, label: [lines]}}
   */
  function wheel(o) {
    const { cx, cy } = o;
    const rRing = 96;
    const rPat = 124;
    const rVal = 72;
    const ang = (k) => ((-90 + k * 22.5) * Math.PI) / 180;
    const P = (r, k) => [cx + r * Math.cos(ang(k)), cy + r * Math.sin(ang(k))];
    const arc = (r, k1, k2, st) => {
      const [x1, y1] = P(r, k1);
      const [x2, y2] = P(r, k2);
      return S.path('M' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' A' + r + ',' + r + ' 0 ' + (k2 - k1 > 8 ? 1 : 0) + ' 1 ' + x2.toFixed(1) + ',' + y2.toFixed(1), st);
    };
    let s = '';
    // the ring: the half with MSB = 0 and the half with MSB = 1
    const half = o.plain ? POS : NEG;
    s += arc(rRing, -0.5, 7.5, { color: POS, width: 5, opacity: 0.55 }) + arc(rRing, 7.5, 15.5, { color: half, width: 5, opacity: 0.55 });
    for (let k = 0; k < 16; k++) {
      const [px, py] = P(rPat, k);
      const [vx, vy] = P(rVal, k);
      const [dx, dy] = P(rRing, k);
      const v = o.value(k);
      s += S.circle(dx, dy, 3.4, { fill: 'var(--c-bg)', color: k < 8 ? POS : half, width: 2 });
      s += S.text(px, py + 4.5, k.toString(2).padStart(4, '0'), { size: 13, weight: 600, mono: true, anchor: 'middle', raw: true });
      s += S.text(vx, vy + 5, v.text, { size: 14, weight: 700, anchor: 'middle', color: v.color, raw: true });
    }
    // the seam: where the values jump
    if (o.seam != null) {
      const k = o.seam - 0.5;
      const [x1, y1] = P(o.move ? 22 : rVal - 22, k);
      const [x2, y2] = P(rPat + 12, k);
      s += S.line(x1, y1, x2, y2, { color: BAD, width: 2.4, dash: '6 4' });
    }
    if (o.move) {
      const r = 40;
      const m = o.move;
      const col = m.color || ACC;
      s += arc(r, m.from, m.from + m.steps - 0.25, { color: col, width: 3 });
      const a = ang(m.from + m.steps);
      s += S.head(cx + r * Math.cos(a), cy + r * Math.sin(a), a + Math.PI / 2 - 0.12, { color: col, head: 11 });
      const [sx, sy] = P(r, m.from);
      s += S.circle(sx, sy, 3.6, { fill: col, color: col, width: 1 });
      // spokes from the arc ends to the values they belong to
      [m.from, m.from + m.steps].forEach((k) => {
        const [a1, b1] = P(r + 5, k);
        const [a2, b2] = P(rVal - 13, k);
        s += S.line(a1, b1, a2, b2, { color: col, width: 1.4, dash: '2 3' });
      });
      (m.label || []).forEach((t, i) => (s += S.text(cx, cy - 6 + i * 16, t, { size: 13, weight: 700, anchor: 'middle', color: col })));
    }
    return s;
  }
  const twos = (k) => ({ text: signedText(k < 8 ? k : k - 16), color: k < 8 ? POS : NEG });
  const uns = (k) => ({ text: String(k), color: POS });

  /* The two's complement number wheel. */
  function wheelSvg() {
    const W = 680;
    const H = 318;
    const cx = 196;
    const cy = 160;
    let s = S.open(W, H, 'The sixteen 4-bit patterns arranged on a circle with their two’s complement values. 0000 is at the top; going clockwise the patterns count up 0001 = +1, 0010 = +2 … 0111 = +7, then 1000 = −8, 1001 = −7 … 1111 = −1, and back to 0000. Adding 1 is one step clockwise. The jump from +7 to −8 at the bottom is where the range ends.');
    s += wheel({ cx, cy, value: twos, seam: 8 });
    // +1 direction: a short arc with an arrow in the middle of the wheel
    s += S.path('M' + (cx - 26) + ',' + (cy - 15) + ' A30,30 0 0 1 ' + (cx + 26) + ',' + (cy - 15), { color: ACC, width: 2.4 }) + S.head(cx + 28, cy - 12, Math.PI / 2 - 0.5, { color: ACC, head: 10 });
    s += S.text(cx, cy + 6, '+1', { size: 15, weight: 700, anchor: 'middle', color: ACC }) + note(cx, cy + 24, 'clockwise', { anchor: 'middle' });
    const x = 396;
    s += S.line(x, 40, x + 22, 40, { color: POS, width: 5, opacity: 0.55 }) + S.text(x + 32, 44.5, 'MSB = 0: zero and the positive values', { size: 13, weight: 600 });
    s += S.line(x, 68, x + 22, 68, { color: NEG, width: 5, opacity: 0.55 }) + S.text(x + 32, 72.5, 'MSB = 1: the negative values', { size: 13, weight: 600 });
    s += note(x, 112, 'One step back from 0000 is 1111,') + note(x, 129, 'so 1111 means −1, 1110 means −2 …');
    s += note(x, 162, 'One step on from 1111 is 0000:') + note(x, 179, '−1 + 1 = 0, with no special rule.');
    s += S.line(x, 216, x + 22, 216, { color: BAD, width: 2.4, dash: '6 4' }) + S.text(x + 32, 220.5, 'The range ends here', { size: 13, weight: 600, color: BAD });
    s += note(x, 242, 'After 0111 (+7) comes 1000 (−8).') + note(x, 259, 'A sum that crosses this line has') + note(x, 276, 'overflowed.');
    return s + S.close();
  }

  /* 6 + 3 on the wheel, read as signed and as unsigned. */
  function overflowSvg() {
    const W = 720;
    const H = 356;
    let s = S.open(W, H, 'The addition 0110 + 0011 = 1001 shown as three steps clockwise on the circle of 4-bit patterns, twice. Left, the patterns read as two’s complement: the steps go from +6 across the end of the range between +7 and −8 and land on −7, so the signed result has overflowed. Right, the same patterns read as unsigned: the steps go from 6 to 9 and stay clear of the end of the range between 15 and 0, so the unsigned result is correct.');
    s += S.text(180, 22, 'Read as two’s complement', { size: 13.5, weight: 700, anchor: 'middle' });
    s += wheel({ cx: 180, cy: 180, value: twos, seam: 8, move: { from: 6, steps: 3, color: BAD, label: ['6 + 3', '= −7 ?'] } });
    s += S.text(180, H - 8, 'crosses the end of the range: overflow (V = 1)', { size: 12.5, weight: 600, anchor: 'middle', color: BAD });
    s += S.line(360, 14, 360, H - 14, { color: 'var(--c-line)', width: 1 });
    s += S.text(540, 22, 'Read as unsigned', { size: 13.5, weight: 700, anchor: 'middle' });
    s += wheel({ cx: 540, cy: 180, value: uns, plain: true, seam: 0, move: { from: 6, steps: 3, color: GOOD, label: ['6 + 3', '= 9'] } });
    s += S.text(540, H - 8, 'stays clear of the end of the range: correct (no carry out)', { size: 12.5, weight: 600, anchor: 'middle', color: GOOD });
    return s + S.close();
  }

  /* Worked example: negating +45 in 8 bits. */
  function negateSvg() {
    const W = 680;
    const H = 262;
    const x0 = 214;
    const rows = [
      ['+45', '00101101', 54],
      ['', '11010010', 122],
      ['−45', '11010011', 190],
    ];
    const w = ['−128', '64', '32', '16', '8', '4', '2', '1'];
    let s = S.open(W, H, 'Negating +45 in 8-bit two’s complement, in three rows of bits under the place values −128, 64, 32, 16, 8, 4, 2, 1. Row 1: 0010 1101 is +45. Row 2, every bit inverted: 1101 0010. Row 3, after adding 1: 1101 0011, which is −45 because −128 + 64 + 16 + 2 + 1 = −45.');
    let cells;
    rows.forEach(([lab, bits, y], r) => {
      cells = S.cells(x0, y, bits.split(''), {
        w: 36, h: 36, group: 4, gap: 12,
        fill: (i, v) => (r === 2 && v === '1' ? 'var(--c-panel)' : 'none'),
        color: (i, v) => (r === 1 ? ACC : r === 2 && i === 0 ? NEG : r === 2 && v === '1' ? POS : S.INK),
        stroke: (i) => (r === 2 && i === 0 ? NEG : null),
      });
      s += cells.svg;
      if (lab) s += S.text(x0 - 16, y + 24, lab, { size: 16, weight: 700, anchor: 'end', color: r === 2 ? NEG : S.INK });
    });
    // place values
    cells.cx.forEach((cx, i) => (s += S.text(cx, 40, w[i], { size: 12.5, weight: i ? 500 : 700, anchor: 'middle', color: i ? S.MUTED : NEG, raw: true })));
    s += note(x0 - 16, 40, 'place value', { anchor: 'end' });
    // the two steps
    const step = (y, t1, t2) => {
      s += S.arrow(x0 - 60, y - 8, x0 - 60, y + 22, { color: ACC, width: 2, head: 8 });
      s += S.text(x0 - 72, y + 4, t1, { size: 13, weight: 700, anchor: 'end', color: ACC }) + note(x0 - 72, y + 20, t2, { anchor: 'end' });
    };
    step(98, '1. invert every bit', 'the one’s complement');
    step(166, '2. add 1', 'a carry may ripple left');
    s += note(x0, 250, 'Check with the place values of the 1s: −128 + 64 + 16 + 2 + 1 = −45', { color: S.INK });
    return s + S.close();
  }

  /* Subtracting with an adder: the worked example 7 − 12. */
  function subtractorSvg() {
    const W = 700;
    const H = 252;
    let s = S.open(W, H, 'Block diagram of subtraction with an adder, with the values of 7 − 12 in 8 bits. A = 0000 0111 goes straight to the adder. B = 0000 1100 passes through inverters, one per bit, and reaches the adder as 1111 0011. The carry input of the adder is tied to 1. The adder output is 1111 1011, which is −5; the carry out is ignored.');
    const bus = (pts, o = {}) => S.wire(pts, Object.assign({ width: 3.4 }, o));
    const bx = 400;
    const by = 62;
    const bw = 130;
    const bh = 120;
    // A
    s += S.fx(30, 96, 'A', { size: 17 }) + S.text(52, 82, '0000 0111', { size: 13.5, weight: 600, mono: true, raw: true }) + note(136, 82, '(7)');
    s += bus([[52, 92], [bx - 8, 92]]) + S.head(bx, 92, 0, { color: S.WIRE, head: 10 });
    // B through the inverters
    s += S.fx(30, 156, 'B', { size: 17 }) + S.text(52, 142, '0000 1100', { size: 13.5, weight: 600, mono: true, raw: true }) + note(136, 142, '(12)');
    const g = S.gate('not', 196, 152, { h: 34, bubbleColor: ACC });
    s += bus([[52, 152], [196, 152]]) + g.svg + bus([g.out, [bx - 8, 152]]) + S.head(bx, 152, 0, { color: S.WIRE, head: 10 });
    s += note(196 + g.w / 2, 190, 'one inverter per bit', { anchor: 'middle' });
    s += S.fx(254, 143, '~B', { size: 15 }) + S.text(280, 142, '1111 0011', { size: 13.5, weight: 600, mono: true, color: ACC, raw: true });
    // adder
    s += S.rect(bx, by, bw, bh, { rx: 8, color: S.INK, width: 2.2 });
    s += S.text(bx + bw / 2, by + 54, '8-bit', { size: 14, weight: 700, anchor: 'middle' }) + S.text(bx + bw / 2, by + 72, 'adder', { size: 14, weight: 700, anchor: 'middle' });
    // carry in (at the LSB end, drawn underneath) and carry out (on top)
    s += S.wire([[bx + bw - 30, by + bh + 38], [bx + bw - 30, by + bh + 9]], { color: ACC, width: 2.4 }) + S.head(bx + bw - 30, by + bh + 1, -Math.PI / 2, { color: ACC, head: 10 });
    s += S.text(bx + bw - 30, by + bh + 55, 'carry in = 1', { size: 13, weight: 700, anchor: 'middle', color: ACC });
    s += S.wire([[bx + 30, by], [bx + 30, by - 22]], { color: S.MUTED, width: 2, dash: '4 3' }) + S.text(bx + 30, by - 30, 'carry out: ignored', { size: 12.5, anchor: 'middle', color: S.MUTED });
    // result
    s += bus([[bx + bw, by + bh / 2], [bx + bw + 30, by + bh / 2]]) + S.head(bx + bw + 38, by + bh / 2, 0, { color: S.WIRE, head: 10 });
    s += S.text(bx + bw + 46, by + bh / 2 - 8, '1111 1011', { size: 13.5, weight: 700, mono: true, raw: true });
    s += S.fx(bx + bw + 46, by + bh / 2 + 14, 'A − B = −5', { size: 15.5 });
    return s + S.close();
  }

  /* End-around carry: 6 − 2 in 4-bit one's complement. */
  function endAroundSvg() {
    const W = 640;
    const H = 268;
    const x0 = 250;
    const cw = 38;
    let s = S.open(W, H, '6 − 2 in 4-bit one’s complement. 0110 plus 1101, the inverted 0010, gives 0011 with a carry of 1 out of the leftmost column. The carry is taken around to the rightmost column and added there: 0011 + 1 = 0100, which is 4.');
    const row = (y, bits, o = {}) => S.cells(x0, y, bits.split(''), { w: cw, h: 34, gap: 0, fill: () => o.fill || 'none', color: () => o.color || S.INK, stroke: () => o.stroke || null });
    const lab = (y, t, t2) => S.text(x0 - 56, y + 23, t, { size: 15, weight: 700, anchor: 'end', mono: true, raw: true }) + (t2 ? note(x0 + 4 * cw + 16, y + 22, t2) : '');
    s += row(20, '0110').svg + lab(20, '', '6');
    s += row(60, '1101').svg + S.text(x0 - 14, 83, '+', { size: 18, weight: 700, anchor: 'end' }) + lab(60, '', '−2  (0010 with every bit inverted)');
    s += S.line(x0 - 50, 102, x0 + 4 * cw, 102, { color: S.INK, width: 2 });
    const r3 = row(110, '0011');
    s += r3.svg + note(x0 + 4 * cw + 16, 132, 'not yet the answer');
    // the carry out of the MSB, in its own cell
    const cx = x0 - 44;
    s += S.rect(cx, 110, cw - 4, 34, { rx: 5, fill: 'none', color: ACC, width: 2.2 }) + S.text(cx + (cw - 4) / 2, 133, '1', { size: 17, weight: 700, mono: true, anchor: 'middle', color: ACC });
    s += S.text(cx - 10, 124, 'carry out', { size: 13, weight: 700, anchor: 'end', color: ACC }) + note(cx - 10, 140, 'of the MSB', { anchor: 'end' });
    // around to the LSB
    const xl = r3.cx[3];
    s += S.path('M' + (cx + 17) + ',146 V172 Q' + (cx + 17) + ',184 ' + (cx + 29) + ',184 H' + (xl - 12) + ' Q' + xl + ',184 ' + xl + ',190', { color: ACC, width: 2.4 }) + S.head(xl, 198, Math.PI / 2, { color: ACC, head: 10 });
    s += S.text((cx + xl) / 2 + 10, 177, 'end-around carry', { size: 13, weight: 700, anchor: 'middle', color: ACC });
    s += S.text(xl, 216, '+1', { size: 16, weight: 700, mono: true, anchor: 'middle', color: ACC, raw: true });
    s += S.line(x0 - 50, 224, x0 + 4 * cw, 224, { color: S.INK, width: 2 });
    s += row(230, '0100', { fill: 'var(--c-panel)' }).svg + S.text(x0 + 4 * cw + 16, 253, '4', { size: 15, weight: 700 }) + note(x0 + 4 * cw + 32, 253, '= 6 − 2');
    return s + S.close();
  }

  /* Sign extension of −5 from 4 to 8 bits, and what zero padding would do. */
  function signExtSvg() {
    const W = 680;
    const H = 252;
    const cw = 36;
    const gap = 12;
    const x8 = 214;
    const x4 = x8 + 4 * cw + gap;
    let s = S.open(W, H, 'Sign extension of the 4-bit number 1011, which is −5, to 8 bits. The four low bits are copied straight down and the sign bit 1 is copied into each of the four new upper bits, giving 1111 1011, still −5. Filling the new bits with 0 instead gives 0000 1011, which is +11: wrong.');
    const top = S.cells(x4, 28, '1011'.split(''), { w: cw, h: 34, gap: 0, fill: (i) => (i === 0 ? 'var(--c-panel)' : 'none'), color: (i) => (i === 0 ? ACC : S.INK), stroke: (i) => (i === 0 ? ACC : null) });
    s += top.svg + S.text(x4 + 4 * cw + 16, 51, '−5', { size: 15, weight: 700 }) + note(x4 + 4 * cw + 44, 51, 'in 4 bits');
    s += S.text(top.cx[0], 18, 'sign bit', { size: 12.5, weight: 700, anchor: 'middle', color: ACC });
    const ext = S.cells(x8, 120, '11111011'.split(''), { w: cw, h: 34, group: 4, gap, fill: (i) => (i < 4 ? 'var(--c-panel)' : 'none'), color: (i) => (i < 4 ? ACC : S.INK), stroke: (i) => (i < 4 ? ACC : null) });
    s += ext.svg + S.text(ext.x1 + 16, 143, '−5', { size: 15, weight: 700, color: GOOD }) + note(ext.x1 + 44, 143, 'in 8 bits: unchanged', { color: GOOD, weight: 600 });
    // low bits straight down, sign bit fanned out to the new bits
    for (let i = 0; i < 4; i++) s += S.arrow(top.cx[i], 64, ext.cx[4 + i], 116, { color: S.MUTED, width: 1.5, head: 7 });
    for (let i = 0; i < 4; i++) s += S.arrow(top.cx[0] - 6, 64, ext.cx[i] + (i === 3 ? 4 : 0), 116, { color: ACC, width: 1.8, head: 7 });
    s += S.text(x8 - 16, 84, 'copy the sign bit', { size: 13, weight: 700, anchor: 'end', color: ACC }) + note(x8 - 16, 101, 'into every new bit', { anchor: 'end' });
    s += S.text(x8 - 16, 143, 'sign extension', { size: 13, weight: 700, anchor: 'end' });
    // the wrong way
    s += S.line(24, 176, W - 24, 176, { color: 'var(--c-line)', width: 1 });
    const bad = S.cells(x8, 196, '00001011'.split(''), { w: cw, h: 34, group: 4, gap, fill: () => 'none', color: (i) => (i < 4 ? BAD : S.INK), stroke: (i) => (i < 4 ? BAD : null), dash: (i) => i < 4 });
    s += bad.svg + S.text(bad.x1 + 16, 219, '+11', { size: 15, weight: 700, color: BAD }) + note(bad.x1 + 50, 219, 'a different number', { color: BAD, weight: 600 });
    s += S.text(x8 - 16, 213, 'padding with 0s', { size: 13, weight: 700, anchor: 'end', color: BAD }) + note(x8 - 16, 230, 'is wrong for a negative number', { anchor: 'end' });
    return s + S.close();
  }

  EL.lesson({
    id: 'signed-numbers',
    subcategory: 'numbers',
    title: 'Binary arithmetic and two’s complement',
    summary: 'Adding binary numbers with carries, three ways to store negative numbers, why two’s complement won, subtraction by adding, overflow detection and sign extension.',
    level: 'beginner',
    minutes: 40,
    objectives: [
      'Add binary numbers column by column, including carries',
      'Compare sign-magnitude, one’s complement and two’s complement representations',
      'Negate a number in two’s complement and read the value of a two’s complement pattern',
      'State the range of an $n$-bit two’s complement number',
      'Subtract by adding the two’s complement, and detect overflow',
      'Sign-extend a number to a wider word',
    ],
    references: [
      { book: 'mano', where: 'Chapter 1, section 1-4 Arithmetic Operations; Chapter 3, sections 3-10 and 3-11 Binary Subtraction, Signed Binary Numbers and overflow' },
      { book: 'brown', where: 'Chapter 3, sections 3.2 Addition of Unsigned Numbers and 3.3 Signed Numbers' },
      { book: 'hwang', where: 'Chapter 4, section 4.3 Two’s Complement Binary Numbers' },
      { book: 'merrick', where: 'Chapter 10, Numbers and Math — signed vs unsigned and two’s complement' },
      { book: 'maini', where: 'Chapter 3, sections 3.1 Basic Rules of Binary Addition and Subtraction, 3.2 Addition of Larger-Bit Binary Numbers and 3.3 Subtraction of Larger-Bit Binary Numbers (the 2’s complement method)' },
      { book: 'kleitz', where: 'Chapter 7, sections 7-1 Binary Arithmetic, 7-2 Two’s-Complement Representation and 7-3 Two’s-Complement Arithmetic' },
    ],
    tags: ['binary addition', 'carry', 'two’s complement', 'one’s complement', 'sign-magnitude', 'overflow', 'sign extension'],
    blocks: [
      {
        type: 'text',
        md:
          'Picture an old mechanical counter with four wheels showing `0000`. Turn it **back** by one step and it shows `9999`. If we agree that `9999` *means* −1, `9998` means −2 and so on, then the counter does arithmetic with negative numbers without any special minus sign — adding 1 to `9999` rolls it over to `0000`, exactly as −1 + 1 = 0 should.\n\n' +
          'Binary hardware uses the same trick. A 4-bit register that steps back from `0000` shows `1111`, so `1111` is taken to mean −1. That idea, called [[Two’s complement|two’s complement]], lets a single adder circuit handle positive numbers, negative numbers and subtraction. This lesson builds it up step by step, starting with plain addition.',
      },
      { type: 'text', md: '## Adding binary numbers' },
      {
        type: 'text',
        md:
          'Binary addition follows the same column method you use on paper, with very few facts to learn. In each column you add the two bits plus the [[Carry|carry]] coming in from the right. Because the largest possible column total is 1 + 1 + 1 = 3 = `11`₂, the result is always one **sum bit** for this column and one **carry bit** for the next column.',
      },
      {
        type: 'table',
        head: ['Bits in the column', 'Total', 'Sum bit written', 'Carry to the next column'],
        rows: [
          ['0 + 0 (+ 0)', '0', '0', '0'],
          ['0 + 1 or 1 + 0', '1', '1', '0'],
          ['1 + 1', '2 = `10`₂', '0', '1'],
          ['1 + 1 + carry 1', '3 = `11`₂', '1', '1'],
        ],
        caption: 'All the facts needed for binary addition.',
      },
      {
        type: 'sim',
        id: 'binary-adder-visual',
        params: { bits: 8, a: 45, b: 30, op: 'add' },
        caption: 'Press Play (or Step) and watch the addition move from right to left. The small traveling token is the carry; the bubble shows the arithmetic in the current column.',
      },
      {
        type: 'example',
        title: 'Adding two bytes',
        problem: 'Add $91 + 54$ in 8-bit binary.',
        steps: [
          '91 = `0101 1011` and 54 = `0011 0110`.',
          'Bit 0: 1 + 0 = 1. Bit 1: 1 + 1 = 10 → write 0, carry 1. Bit 2: 0 + 1 + 1 = 10 → write 0, carry 1.',
          'Bit 3: 1 + 0 + 1 = 10 → write 0, carry 1. Bit 4: 1 + 1 + 1 = 11 → write 1, carry 1.',
          'Bit 5: 0 + 1 + 1 = 10 → write 0, carry 1. Bit 6: 1 + 0 + 1 = 10 → write 0, carry 1. Bit 7: 0 + 0 + 1 = 1.',
          'Result `1001 0001` = 128 + 16 + 1 = 145. ✓',
        ],
        answer: '`0101 1011` + `0011 0110` = `1001 0001` (145)',
      },
      { type: 'text', md: '## Three ways to write a negative number' },
      {
        type: 'text',
        md:
          'A register only holds bits — there is no room for a “−” sign — so one of the bits has to carry the sign information. In every common scheme the **MSB is 0 for positive numbers**. They differ in how the remaining bits of a negative number are formed:\n\n' +
          '* **[[Sign-magnitude]]** — the MSB is the sign and the other bits are the size, just like writing −5 on paper: −5 = `1101`. Simple to read, but there are two zeros (`0000` and `1000`), and an adder cannot use it directly: adding needs to compare signs and maybe subtract instead.\n' +
          '* **[[One’s complement]]** — a negative number is the positive one with **every bit inverted**: −5 = `1010`. Negating is trivial, but there are still two zeros (`0000` and `1111`) and the adder needs an extra “end-around carry”.\n' +
          '* **[[Two’s complement]]** — invert every bit **and add 1**: −5 = `1011`. There is only one zero, and an ordinary binary adder gives correct results for positive and negative numbers alike. This is what essentially all computers use.',
      },
      {
        type: 'table',
        head: ['Pattern', 'Unsigned', 'Sign-magnitude', 'One’s complement', 'Two’s complement'],
        rows: repRows,
        caption: 'Every 4-bit pattern read four ways. Only two’s complement has a single zero, and it runs neatly from −8 to +7.',
      },
      {
        type: 'figure',
        svg: wheelSvg(),
        caption: 'The two’s complement column of the table bent into a circle, like the wheels of the counter. Adding 1 is always one step clockwise, for positive and negative values alike. That is why one adder serves both.',
      },
      {
        type: 'text',
        md:
          'There is another way to see two’s complement: the MSB simply has a **negative** place value. In 4 bits the place values are −8, 4, 2, 1, so `1011` = −8 + 2 + 1 = −5. In 8 bits the MSB is worth −128. This view is the fastest way to read a negative pattern.',
      },
      {
        type: 'formula',
        tex: 'N = -b_{n-1}\\,2^{n-1} + b_{n-2}\\,2^{n-2} + \\ldots + b_1\\,2 + b_0',
        caption: 'Value of an n-bit two’s complement number',
        where: [
          ['N', 'the signed value'],
          ['b_i', 'bit $i$ ($b_{n-1}$ is the MSB, the sign bit)'],
        ],
      },
      {
        type: 'formula',
        tex: '-X = \\overline{X} + 1 \\quad \\quad (\\text{the same as } 2^{n} - X)',
        caption: 'Negating in two’s complement: invert every bit, then add 1',
        where: [['\\overline{X}', 'X with every bit inverted (the one’s complement)']],
      },
      {
        type: 'example',
        title: 'Writing −45 in 8 bits',
        problem: 'Find the 8-bit two’s complement pattern of −45.',
        steps: [
          'Write +45 in 8 bits: `0010 1101` (32 + 8 + 4 + 1).',
          'Invert every bit: `1101 0010`.',
          'Add 1: `1101 0011`.',
          'Check with the negative place value: −128 + 64 + 16 + 2 + 1 = −45. ✓',
        ],
        answer: '−45 = `1101 0011`',
      },
      {
        type: 'figure',
        svg: negateSvg(),
        caption: 'The example in pictures. The MSB of the result is 1, and its place value of −128 outweighs all the other bits together, so the pattern is negative.',
      },
      {
        type: 'example',
        title: 'Reading a negative pattern',
        problem: 'The byte `1110 0110` is a two’s complement number. What is its value?',
        steps: [
          'The MSB is 1, so the number is negative.',
          'Method 1 — negative place value: −128 + 64 + 32 + 4 + 2 = −26.',
          'Method 2 — negate it: invert to `0001 1001`, add 1 → `0001 1010` = 26, so the original is −26.',
        ],
        answer: '`1110 0110` = −26',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'A shortcut for negating by hand',
        md: 'Start at the right. Copy every bit up to **and including the first 1**, then invert all the bits to the left of it. For +20 = `0001 0100`: copy `100`, invert the rest `00010` → `11101`, giving −20 = `1110 1100`.',
      },
      {
        type: 'sim',
        id: 'number-converter',
        params: { bits: 8, signed: true, value: -45 },
        caption: 'Signed mode is on, so the MSB has the place value −128. Try **Invert all** followed by **+1** to negate the number, and type negative values into the decimal field.',
      },
      {
        type: 'text',
        md:
          'Half of the patterns have MSB = 1, so half of the range is negative. Because zero takes one of the “positive” patterns, there is one more negative value than positive: 8 bits run from −128 to +127. Trying to negate −128 gives −128 again — there is no +128 in 8 bits.',
      },
      {
        type: 'formula',
        tex: '-2^{n-1} \\le N \\le 2^{n-1} - 1',
        caption: 'Range of an n-bit two’s complement number',
        where: [['N', 'the signed value'], ['n', 'number of bits']],
      },
      {
        type: 'table',
        head: ['Bits $n$', 'Unsigned range', 'Two’s complement range'],
        rows: [
          ['4', '0 … 15', '−8 … +7'],
          ['8', '0 … 255', '−128 … +127'],
          ['16', '0 … 65,535', '−32,768 … +32,767'],
          ['32', '0 … 4,294,967,295', '−2,147,483,648 … +2,147,483,647'],
        ],
        caption: 'The same number of patterns, shifted to center on zero.',
      },
      { type: 'text', md: '## Subtraction is addition' },
      {
        type: 'text',
        md:
          'Since $A - B = A + (-B)$ and $-B = \\overline{B} + 1$, a subtractor is just an adder with inverters on the B inputs and the carry into the LSB forced to 1. No separate “borrow” hardware is needed — one of the biggest reasons two’s complement is used everywhere.',
      },
      {
        type: 'formula',
        tex: 'A - B = A + \\overline{B} + 1',
        caption: 'Subtraction with an adder: invert B, set the carry-in to 1',
      },
      {
        type: 'example',
        title: 'Subtracting a bigger number',
        problem: 'Work out $7 - 12$ in 8-bit two’s complement.',
        steps: [
          '7 = `0000 0111`, 12 = `0000 1100`.',
          'Invert 12: `1111 0011`. Add it to 7 with a carry-in of 1:',
          '`0000 0111` + `1111 0011` + 1 = `1111 1011`.',
          'The MSB is 1, so the result is negative: −128 + 64 + 32 + 16 + 8 + 2 + 1 = −5. ✓',
        ],
        answer: '7 − 12 = `1111 1011` = −5',
      },
      {
        type: 'figure',
        svg: subtractorSvg(),
        caption: 'The example as hardware: an ordinary adder, a row of inverters on B and a 1 on the carry input. The inverters and the carry-in together form −B, so no separate subtractor is needed.',
      },
      {
        type: 'sim',
        id: 'binary-adder-visual',
        params: { bits: 4, a: 3, b: 5, op: 'sub' },
        caption: 'Subtract mode: the B row is shown inverted and a 1 enters as the first carry. 3 − 5 should give `1110` = −2.',
      },
      { type: 'text', md: '## One’s complement arithmetic: the end-around carry' },
      {
        type: 'text',
        md:
          'One’s complement lost the race inside processors, but its arithmetic is still in daily use: the checksum in every IPv4, TCP and UDP header is a one’s complement sum, and several early computers calculated this way. Negating is just inverting every bit. Adding uses an ordinary binary adder with one twist: a carry out of the MSB is **not thrown away but added back in at the LSB**. This is the **end-around carry**.\n\n' +
          'Why is it needed? Inverting $n$ bits turns $x$ into $2^{n} - 1 - x$, one less than the two’s complement $2^{n} - x$. When a sum runs past $2^{n}$, the carry out removes $2^{n}$, but one’s complement only wanted $2^{n} - 1$ removed — so the 1 has to be put back. In hardware the carry-out wire simply loops around to the carry-in of the LSB.\n\n' +
          'The price is the second zero. $3 + (-3)$ gives `0011` + `1100` = `1111`, which is −0: every comparison with zero has to accept both `0000` and `1111`. Overflow is detected as in two’s complement: two operands of the same sign must not give a result of the other sign.',
      },
      {
        type: 'formula',
        tex: R`S = \left(A + \overline{B}\right) \;\mathrm{mod}\; 2^{n} + c_{n}`,
        caption: 'A − B in n-bit one’s complement: add the inverted B, then add the carry out back in at the LSB',
        where: [
          ['\\overline{B}', 'B with every bit inverted (the one’s complement of B, which stands for −B)'],
          ['c_n', 'the carry out of the MSB of the first addition (0 or 1): the end-around carry'],
          ['S', 'the n-bit result, read as a one’s complement number'],
        ],
      },
      {
        type: 'example',
        title: 'Subtracting in 4-bit one’s complement',
        problem: 'Work out $6 - 2$ and $2 - 6$ with 4-bit one’s complement numbers.',
        steps: [
          '6 = `0110`, 2 = `0010`, so −2 = `1101` and −6 = `1001` (invert every bit).',
          '6 − 2: `0110` + `1101` = `1 0011`. A carry comes out of the MSB, so add it back at the LSB: `0011` + 1 = `0100` = **4** ✓.',
          '2 − 6: `0010` + `1001` = `1011` with no carry out, so nothing is added back.',
          '`1011` has MSB 1, so it is negative; inverting gives `0100` = 4, so the result is **−4** ✓.',
        ],
        answer: '6 − 2 = `0100` (after the end-around carry), 2 − 6 = `1011` = −4',
      },
      {
        type: 'figure',
        svg: endAroundSvg(),
        caption: 'The first half of the example. The carry that leaves at the left end comes back in at the right end; two’s complement would simply drop it.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Two’s complement', md: 'Negate: invert and add 1. One zero. A carry out of the MSB is **discarded**; subtraction feeds a 1 into the carry-in once.' },
          { title: 'One’s complement', md: 'Negate: invert only. Two zeros (`0000`, `1111`). A carry out of the MSB is **added back** at the LSB, which can ripple through the adder a second time.' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'Add `0101` (+5) and `1011` (−4) in 4-bit one’s complement. Give the 4-bit result after the end-around carry.',
          answer: ['0001', '1'],
          placeholder: '4 bits',
          explain: '`0101` + `1011` = `1 0000`: the carry out goes around to the LSB, `0000` + 1 = **`0001`** = +1 ✓. Without the end-around carry the result would be `0000` — one too small, the typical one’s complement error.',
        },
      },
      { type: 'text', md: '## Overflow: when the answer does not fit' },
      {
        type: 'text',
        md:
          'An $n$-bit adder always produces $n$ result bits. If the true answer lies outside the range those bits can show, the result is wrong — this is called [[Overflow|overflow]].\n\n' +
          '* For **unsigned** numbers, overflow means the carry out of the MSB is 1: the answer needed one more bit.\n' +
          '* For **signed** (two’s complement) numbers, the carry out is *not* the test. Overflow happens only when two numbers of the **same sign** produce a result of the **opposite sign** — two positives giving a “negative”, or two negatives giving a “positive”. Adding numbers of different signs can never overflow.\n\n' +
          'Inside the adder there is a neat equivalent test: signed overflow occurs exactly when the carry **into** the MSB differs from the carry **out of** it.',
      },
      {
        type: 'formula',
        tex: 'V = c_{n} \\oplus c_{n-1}',
        caption: 'Signed overflow flag of an n-bit adder',
        where: [
          ['V', 'overflow flag: 1 when the signed result does not fit and is therefore wrong'],
          ['c_n', 'carry out of the MSB'],
          ['c_{n-1}', 'carry into the MSB'],
        ],
      },
      {
        type: 'example',
        title: 'A 4-bit overflow',
        problem: 'Add 6 + 3 in 4-bit two’s complement.',
        steps: [
          '`0110` + `0011`: bit 0: 0 + 1 = 1; bit 1: 1 + 1 = 10 (carry); bit 2: 1 + 0 + 1 = 10 (carry); bit 3: 0 + 0 + 1 = 1.',
          'Result bits `1001`, carry out 0.',
          'Read as signed, `1001` is −8 + 1 = −7. Two positives gave a negative: **overflow**. (The true answer 9 is above the 4-bit maximum of +7.)',
          'Carry test: the carry into the MSB is 1, the carry out is 0, and 1 ⊕ 0 = 1.',
          'Read as **unsigned**, `1001` = 9 is correct — there is no carry out, so no unsigned overflow. The same bits, two different verdicts.',
        ],
        answer: 'Signed overflow (V = 1); the unsigned result 9 is fine.',
      },
      {
        type: 'figure',
        svg: overflowSvg(),
        caption: 'The example on the number circle. The adder takes the same three steps in both pictures and ends on `1001`; whether that is an overflow depends on where the range ends for the way the bits are read.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'When two 8-bit two’s complement numbers are added and the carry out of the MSB is 1, the signed result is always wrong.',
          answer: false,
          explain: 'Not at all: −1 + 1 = `1111 1111` + `0000 0001` = `1 0000 0000`. The carry out is 1, but the 8 result bits `0000 0000` = 0 are correct. Signed overflow is detected by the sign rule (or carry-in ≠ carry-out of the MSB), not by the carry out.',
        },
      },
      { type: 'text', md: '## Sign extension' },
      {
        type: 'text',
        md:
          'To move a two’s complement number into a wider register, copy its sign bit into all the new positions on the left. This is [[Sign extension|sign extension]]. Positive numbers get extra 0s (nothing changes), negative numbers get extra 1s: −5 is `1011` in 4 bits and `1111 1011` in 8 bits. Padding a negative number with 0s instead would turn it into a large positive number (`0000 1011` = 11).',
      },
      {
        type: 'figure',
        svg: signExtSvg(),
        caption: 'Widening −5 from 4 to 8 bits. The value does not change, because the five 1s at the top (−128 + 64 + 32 + 16 + 8) add up to −8: exactly what the sign bit was worth in 4 bits.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'The bits do not know whether they are signed',
        md: 'The pattern `1111 1011` is 251 if you treat it as unsigned and −5 if you treat it as two’s complement. The adder produces the same bits either way; only the **interpretation** — and things like overflow checks, comparisons and widening — differ. That is why hardware description languages make you declare a signal as *signed* or *unsigned*: `>` and sign extension behave differently for the two.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Multiplying and dividing',
        md: 'Addition, subtraction and sign extension are all an adder needs. Shifting, multiplying signed numbers with Booth’s algorithm and dividing with the restoring and non-restoring methods build on them in [Binary multiplication and division](#lesson-binary-multiply-divide).',
      },
      {
        type: 'keypoints',
        items: [
          'Binary addition: each column adds two bits plus a carry, producing one sum bit and one carry bit.',
          'Two’s complement negation: invert every bit and add 1. The MSB has a negative place value ($-2^{n-1}$).',
          'Two’s complement has one zero and the range $-2^{n-1}$ to $2^{n-1} - 1$ (−128 … +127 for a byte).',
          'Subtract by adding: $A - B = A + \\overline{B} + 1$ — the same adder does both.',
          'Unsigned overflow = carry out. Signed overflow = two same-sign operands give an opposite-sign result, i.e. $c_n \\oplus c_{n-1} = 1$.',
          'Sign extension copies the MSB into the new upper bits.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'The byte `1111 1000` is a two’s complement number. What is its decimal value?',
        answer: -8,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        calc: [{ base: 'bin', value: '11111000', to: 'dec', label: 'Read the byte as unsigned' }, { expr: 'Ans-256', label: 'The MSB is 1, so subtract 2⁸ = 256' }],
        explain: '−128 + 64 + 32 + 16 + 8 = **−8**. Check: invert → `0000 0111`, add 1 → `0000 1000` = 8.',
      },
      {
        type: 'text',
        q: 'Write **−20** as an 8-bit two’s complement number.',
        answer: ['11101100', '1110 1100', '0b11101100'],
        placeholder: '8 bits',
        calc: [{ expr: '256-20', label: '2⁸ − 20: the pattern read as unsigned' }, { base: 'dec', value: '236', to: 'bin' }],
        explain: '+20 = `0001 0100`; invert → `1110 1011`; add 1 → **`1110 1100`**. Check: −128 + 64 + 32 + 8 + 4 = −20.',
      },
      {
        type: 'mcq',
        q: 'What range of values can a **6-bit** two’s complement number hold?',
        choices: ['−32 … +31', '−31 … +31', '−32 … +32', '0 … 63'],
        answer: 0,
        explain: '$-2^{5} = -32$ up to $2^{5} - 1 = 31$. There is one more negative value than positive because zero uses a pattern with MSB = 0.',
      },
      {
        type: 'tf',
        q: 'Like sign-magnitude, two’s complement has two different patterns for zero.',
        answer: false,
        explain: 'Two’s complement has exactly **one** zero (all bits 0). Sign-magnitude and one’s complement both have a +0 and a −0.',
      },
      {
        type: 'multi',
        q: 'Which of these **4-bit two’s complement** additions overflow? Select all that apply.',
        choices: ['`0101` + `0100`', '`1100` + `1110`', '`0111` + `1001`', '`1000` + `1111`'],
        answer: [0, 3],
        explain: '5 + 4 = 9 > 7 → overflow (result `1001` reads −7). −4 + (−2) = −6 is in range. 7 + (−7) = 0: different signs never overflow. −8 + (−1) = −9 < −8 → overflow (result `0111` reads +7).',
      },
      {
        type: 'match',
        q: 'Match each representation with its description.',
        pairs: [
          ['Sign-magnitude', 'MSB is the sign, the rest is the size'],
          ['One’s complement', 'Negative = every bit inverted'],
          ['Two’s complement', 'Negative = invert every bit, then add 1'],
          ['Unsigned', 'All bits have positive place values'],
        ],
        explain: 'Only two’s complement lets a plain adder work for signed numbers, which is why it is the standard.',
      },
      {
        type: 'order',
        q: 'Put the steps for computing $A - B$ with an adder in order.',
        items: ['Write A and B as n-bit two’s complement numbers', 'Invert every bit of B', 'Add A and the inverted B, with the carry into the LSB set to 1', 'Check for overflow: compare the carries into and out of the MSB'],
        explain: 'Both numbers must be in n-bit form before anything else. Inverting B and adding 1 (through the carry-in) forms −B, so the adder computes A + (−B). The overflow check comes last, on the finished sum.',
      },
      {
        type: 'numeric',
        q: 'The 4-bit two’s complement number `1010` is sign-extended to 8 bits. What decimal value does the 8-bit result have?',
        answer: -6,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        calc: [{ base: 'bin', value: '11111010', to: 'dec', label: 'Read the 8-bit result as unsigned' }, { expr: 'Ans-256', label: 'The MSB is 1, so subtract 2⁸ = 256' }],
        explain: '`1010` = −8 + 2 = −6. Sign extension copies the 1 into the new bits: `1111 1010` = −128 + 64 + 32 + 16 + 8 + 2 = **−6** — the value is unchanged, which is the whole point.',
      },
      { type: 'gen', exercise: 'twos-complement-value' },
      { type: 'gen', exercise: 'binary-add-overflow' },
      {
        type: 'mcq',
        q: 'In 8-bit one’s complement, `1111 1100` + `0000 0110` gives `1 0000 0010` in the adder. What is the correct 8-bit result?',
        choices: ['`0000 0011` (+3)', '`0000 0010` (+2)', '`1111 1101` (−2)', 'Overflow: the result is invalid'],
        answer: 0,
        explain: '`1111 1100` is −3 (invert: `0000 0011`) and `0000 0110` is +6. The carry out of the MSB goes around to the LSB: `0000 0010` + 1 = **`0000 0011`** = +3 = −3 + 6 ✓. Operands of opposite sign can never overflow.',
      },
    ],
  });
})();
