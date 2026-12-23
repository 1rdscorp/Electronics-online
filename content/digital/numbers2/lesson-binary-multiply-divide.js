/* Number systems — lesson: Binary multiplication and division (paper methods, shifts, Booth’s algorithm,
 * restoring and non-restoring division, hexadecimal arithmetic). Register tables are computed by EL.num2Kit,
 * the same code the steppers run, so the lesson and the sims always agree. */
(function () {
  'use strict';
  const N = EL.num2Kit;
  const S = EL.dlogic.svg;
  const F = N.fig;
  const b = N.bits;
  const sgn = (v) => (v > 0 ? '+' + v : N.minus(v));
  const code = (s) => '`' + s + '`';

  /** Booth register table: one row for each add/subtract and one for each shift. */
  function boothRows(M, Q, n) {
    const r = N.booth(M, Q, n);
    const rows = [['load', '—', 'A ← 0, Q ← ' + sgn(Q) + ', Q₋₁ ← 0', code(b(0, n)), code(b(Q, n)), '0']];
    r.cycles.forEach((c) => {
      if (c.op !== 'none') rows.push([String(c.k), c.pair, c.op === 'add' ? 'A ← A + M' : 'A ← A − M', code(b(c.afterOp.A, n)), code(b(c.afterOp.Q, n)), String(c.afterOp.q1)]);
      rows.push([c.op === 'none' ? String(c.k) : '', c.op === 'none' ? c.pair : '', c.op === 'none' ? 'shift only' : 'shift right', code(b(c.after.A, n)), code(b(c.after.Q, n)), String(c.after.q1)]);
    });
    return rows;
  }
  /** Division register table for restoring or non-restoring division. */
  function divRows(X, D, n, mode) {
    const r = N.divide(X, D, n, mode);
    const a = (v) => code(b(v, n + 1)) + ' (' + sgn(v) + ')';
    const rows = [['load', 'A ← 0, Q ← ' + X + ', M ← ' + D, a(0), code(b(X, n))]];
    r.cycles.forEach((c) => {
      const q = b(c.shifted.Q, n).slice(0, n - 1) + '?';
      rows.push([String(c.k), 'shift A:Q left', a(c.shifted.A), code(q)]);
      rows.push(['', c.op === 'add' ? 'A ← A + M' : 'A ← A − M', a(c.afterOp.A), code(q)]);
      rows.push(['', 'Q₀ ← ' + c.q0 + (c.restored ? ', restore A ← A + M' : ''), a(c.after.A), code(b(c.after.Q, n))]);
    });
    if (r.correction) rows.push(['end', 'A < 0, so A ← A + M', a(r.correction.after), code(b(r.quotient, n))]);
    return rows;
  }

  /* ------------------------------------------------------------------ figures (EL.dlogic.svg + N.fig) */
  const DIGIT = { pitch: 28, size: 19, weight: 600 };

  /* Long multiplication of the worked example: one shifted copy of the multiplicand per 1 of the multiplier. */
  const mulPaperSvg = (() => {
    const M = 14;
    const Q = 11;
    const n = 4;
    const P = DIGIT.pitch;
    const xr = 318;
    const tx = xr + 34;
    let s = S.open(700, 262, 'Long multiplication of 1110 by 1011 in binary. Under the line there is one row for each bit of the multiplier, starting from the right: 1110 for bit 0, 1110 shifted one place left for bit 1, a row of zeros for bit 2, which is 0, and 1110 shifted three places left for bit 3. The rows add up to 1001 1010, which is 154.');
    const row = (y, str, o = {}) => F.word(xr - (o.shift || 0) * P, y, str, Object.assign({ anchor: 'end' }, DIGIT, o)).svg;
    s += row(38, b(M, n)) + S.text(tx, 38, 'multiplicand (14)', { size: 13, color: F.MUTED });
    s += row(68, b(Q, n), { ink: F.ACC, weight: 700 }) + S.text(xr - n * P - 16, 68, '×', { size: 18, weight: 600, anchor: 'middle', raw: true }) + S.text(tx, 68, 'multiplier (11): read its bits from the right', { size: 13, color: F.ACC, weight: 600 });
    s += S.line(xr - 8 * P - 6, 80, xr + 2, 80, { color: F.INK, width: 1.8 });
    let y = 106;
    for (let k = 0; k < n; k++) {
      const bit = (Q >> k) & 1;
      // the places the copy has moved past, shown as muted zeros
      if (k) s += F.word(xr, y, '0'.repeat(k), Object.assign({ anchor: 'end' }, DIGIT, { ink: F.MUTED, weight: 500 })).svg;
      s += row(y, bit ? b(M, n) : '0'.repeat(n), { shift: k, ink: bit ? F.INK : F.MUTED, weight: bit ? 600 : 500 });
      s += S.text(tx, y, 'bit ' + k + ' is ', { size: 13, color: F.MUTED }) + S.text(tx + 46, y, String(bit), { size: 14, weight: 700, mono: true, color: F.ACC, raw: true });
      s += S.text(tx + 60, y, bit ? (k ? 'copy, shifted ' + k + (k > 1 ? ' places' : ' place') + ' left' : 'copy the multiplicand') : 'nothing to add', { size: 13, color: bit ? F.INK : F.MUTED });
      y += 30;
    }
    s += S.text(xr - 8 * P - 20, y - 30, '+', { size: 18, weight: 600, anchor: 'middle', raw: true });
    s += S.line(xr - 8 * P - 6, y - 18, xr + 2, y - 18, { color: F.INK, width: 1.8 });
    s += row(y + 8, b(M * Q, 2 * n), { weight: 700 }) + S.text(tx, y + 8, 'product = ' + M * Q + ', in 4 + 4 = 8 bits', { size: 13, weight: 700 });
    return s + S.close();
  })();

  /* Logical and arithmetic shift right of the pattern in the table: which bits move, fall off and come in. */
  const shiftsSvg = (() => {
    const v = 0b11101100;
    const k = 2;
    const cw = 30;
    const opt = { w: cw, h: 32, group: 4, gap: 10, size: 16 };
    const panel = (x0, arith) => {
      const out = arith ? N.uval(N.sval(v, 8) >> k, 8) : v >>> k;
      const top = b(v, 8).split('');
      const bot = b(out, 8).split('');
      let s = '';
      const T = S.cells(x0, 46, top, Object.assign({}, opt, {
        color: (i) => (i >= 8 - k ? F.MUTED : arith && i === 0 ? F.ACC : F.INK),
        stroke: (i) => (arith && i === 0 ? F.ACC : null),
        dash: (i) => i >= 8 - k,
      }));
      const B = S.cells(x0, 136, bot, Object.assign({}, opt, { color: (i) => (i < k ? F.ACC : F.INK), stroke: (i) => (i < k ? F.ACC : null) }));
      s += T.svg + B.svg;
      for (let i = 0; i < 8 - k; i++) s += S.arrow(T.cx[i], 80, B.cx[i + k], 134, { color: F.MUTED, width: 1.4, head: 6 });
      if (arith) for (let i = 0; i < k; i++) s += S.arrow(T.cx[0] - 4 - 5 * (k - 1 - i), 80, B.cx[i] - 3, 134, { color: F.ACC, width: 1.6, head: 6 });
      // the bits that fall off
      s += S.arrow(T.cx[7] + 4, 80, T.cx[7] + 34, 112, { color: F.MUTED, width: 1.4, head: 6, dash: '4 3' });
      s += F.note(T.x1 + 10, 128, 'the last ' + k + ' bits');
      s += F.note(T.x1 + 10, 144, 'fall off');
      s += S.text(x0, 186, arith ? 'copies of the sign bit come in' : '0s come in', { size: 12.5, weight: 700, color: F.ACC });
      const sg = N.sval(out, 8);
      const good = arith ? 'signed: ' + N.minus(N.sval(v, 8)) + ' → ' + N.minus(sg) : 'unsigned: ' + v + ' → ' + out;
      const bad = arith ? 'unsigned: ' + v + ' → ' + out : 'signed: ' + N.minus(N.sval(v, 8)) + ' → +' + sg;
      s += F.tick(x0 + 6, 208, { r: 5 }) + S.text(x0 + 20, 213, good + '  (÷ 4)', { size: 13, weight: 600, color: F.GOOD });
      s += F.cross(x0 + 6, 230, { r: 4.5 }) + S.text(x0 + 20, 235, bad + '  (wrong)', { size: 13, weight: 600, color: F.BAD });
      return s;
    };
    let s = S.open(760, 246, 'The pattern 1110 1100 shifted right by two places in two ways. Logical shift: every bit moves two places right, the last two bits fall off and two 0s come in at the left, giving 0011 1011. Read as unsigned, 236 becomes 59, which is right; read as signed, −20 becomes +59, which is wrong. Arithmetic shift: the same move, but the two empty places are filled with copies of the sign bit, giving 1111 1011. Read as signed, −20 becomes −5, which is right; read as unsigned, 236 becomes 251, which is wrong.');
    s += F.title(24, 24, 'Logical shift right by 2') + panel(24, false);
    s += S.line(384, 12, 384, 236, { color: F.LINE, width: 1.4, dash: '4 4' });
    s += F.title(406, 24, 'Arithmetic shift right by 2') + panel(406, true);
    return s + S.close();
  })();

  /* Booth's idea on the multiplier 0111 1100: a run of 1s is worth one subtraction and one addition. */
  const boothRunsSvg = (() => {
    const Q = 124;
    const n = 8;
    const bitsQ = b(Q, n).split('');
    const dig = N.boothDigits(Q, n).reverse(); // most significant first, like the cells
    const cw = 44;
    const x0 = 200;
    const ones = bitsQ.filter((c) => c === '1').length;
    const ops = dig.filter((d) => d).length;
    let s = S.open(720, 268, 'The multiplier 0111 1100, which is 124, has a run of five 1s in bits 2 to 6. Shift-and-add adds the multiplicand five times, with the weights 64, 32, 16, 8 and 4. Booth’s recoding has a digit −1 at bit 2, where the run starts, a digit +1 at bit 7, just past its end, and 0 everywhere else: subtract 4 times the multiplicand and add 128 times the multiplicand, two operations instead of five.');
    const opt = { w: cw, h: 34, gap: 0, size: 16 };
    bitsQ.forEach((c, i) => (s += S.text(x0 + i * cw + cw / 2, 26, 'bit ' + (n - 1 - i), { size: 12, anchor: 'middle', color: F.MUTED })));
    const first = bitsQ.indexOf('1');
    const last = bitsQ.lastIndexOf('1');
    s += F.band(x0 + first * cw - 3, 32, (last - first + 1) * cw + 6, 96, F.ACC, { opacity: 0.09 });
    s += S.cells(x0, 36, bitsQ, Object.assign({}, opt, { color: (i, v) => (v === '1' ? F.ACC : F.MUTED), stroke: (i, v) => (v === '1' ? F.ACC : null) })).svg;
    s += S.text(24, 52, 'Multiplier', { size: 13, weight: 700 }) + F.note(24, 68, b(Q, n).replace(/(.{4})/, '$1 ') + ' = ' + Q, { mono: true, size: 12 });
    // shift-and-add
    s += S.text(24, 104, 'Shift-and-add', { size: 13, weight: 700 }) + F.note(24, 120, 'one addition per 1');
    bitsQ.forEach((c, i) => {
      if (c === '1') s += S.text(x0 + i * cw + cw / 2, 108, '+' + 2 ** (n - 1 - i), { size: 14, weight: 700, mono: true, anchor: 'middle', color: F.ANA, raw: true });
    });
    s += S.text(x0 + n * cw + 16, 104, ones + ' additions', { size: 13, weight: 700, color: F.ANA }) + F.note(x0 + n * cw + 16, 120, 'of M, shifted');
    // Booth
    s += S.line(24, 140, 696, 140, { color: F.LINE, width: 1.4, dash: '4 4' });
    s += S.text(24, 178, 'Booth digits', { size: 13, weight: 700 }) + F.note(24, 194, 'one per bit');
    s += S.cells(x0, 158, dig.map((d) => (d > 0 ? '+1' : d < 0 ? '−1' : '0')), Object.assign({}, opt, {
      color: (i) => (dig[i] > 0 ? F.GOOD : dig[i] < 0 ? F.BAD : F.MUTED),
      stroke: (i) => (dig[i] > 0 ? F.GOOD : dig[i] < 0 ? F.BAD : null),
      fill: (i) => (dig[i] ? 'var(--c-panel)' : 'none'),
    })).svg;
    s += S.text(x0 + n * cw + 16, 174, ops + ' operations', { size: 13, weight: 700, color: F.ACC }) + F.note(x0 + n * cw + 16, 190, 'instead of ' + ones);
    dig.forEach((d, i) => {
      if (!d) return;
      const cx = x0 + i * cw + cw / 2;
      const w = 2 ** (n - 1 - i);
      const col = d > 0 ? F.GOOD : F.BAD;
      s += S.text(cx, 214, (d > 0 ? '+' : '−') + w + '·M', { size: 14, weight: 700, mono: true, anchor: 'middle', color: col, raw: true });
      s += S.text(cx - cw / 2, 234, d > 0 ? 'add: just past the end of the run' : 'subtract: the run starts here', { size: 12.5, weight: 600, color: col });
    });
    s += S.text(x0 + (n * cw) / 2, 260, '124 = 64 + 32 + 16 + 8 + 4 = 128 − 4', { size: 13.5, weight: 700, anchor: 'middle', raw: true });
    return s + S.close();
  })();

  // Booth’s datapath: registers, adder/subtractor and a control unit that looks at Q₀ Q₋₁.
  const datapathSvg = (() => {
    let s = S.open(720, 318, 'Datapath for Booth’s algorithm. Register M, the multiplicand, and register A feed an adder-subtractor whose result goes back into A. Register Q holds the multiplier; its last bit Q0 and the extra flip-flop Q minus 1 go to a control unit, which tells the adder-subtractor to add, subtract or do nothing and then shifts A, Q and Q minus 1 right together as one register.');
    const box = (x, y, w, h, col) => S.rect(x, y, w, h, { color: col, width: 2, rx: 7 });
    // M and the adder
    s += box(70, 18, 200, 40, F.ANA) + S.text(124, 43, 'M', { size: 15, weight: 700, anchor: 'middle', color: F.ANA }) + S.text(140, 43, 'multiplicand', { size: 13, color: F.MUTED });
    s += box(70, 104, 200, 46, F.DIG) + S.text(170, 132, 'adder / subtractor', { size: 14, weight: 700, anchor: 'middle', color: F.DIG });
    s += S.arrow(125, 58, 125, 103, { color: F.WIRE, width: 2 });
    // A, with the feedback into the adder
    s += box(70, 196, 200, 42, F.INK) + S.text(130, 222, 'A', { size: 15, weight: 700, anchor: 'middle' }) + S.text(146, 222, 'starts at 0', { size: 13, color: F.MUTED });
    s += S.arrow(170, 150, 170, 195, { color: F.WIRE, width: 2 });
    s += S.wire([[70, 217], [36, 217], [36, 82], [215, 82]]) + S.arrow(215, 82, 215, 103, { color: F.WIRE, width: 2 });
    // Q and Q-1
    s += box(282, 196, 200, 42, F.INK) + S.text(330, 222, 'Q', { size: 15, weight: 700, anchor: 'middle' }) + S.text(346, 222, 'multiplier', { size: 13, color: F.MUTED });
    s += S.rect(448, 200, 30, 34, { rx: 5, color: F.ACC, width: 2, fill: 'none', dash: '4 3' });
    s += box(494, 196, 62, 42, F.ACC) + S.text(525, 222, 'Q_{−1}', { size: 15, weight: 700, anchor: 'middle', color: F.ACC });
    s += S.text(463, 190, 'Q_0', { size: 14.5, weight: 700, anchor: 'middle', color: F.ACC });
    // control
    s += box(560, 80, 144, 74, F.MUTED) + S.text(632, 104, 'control', { size: 14, weight: 700, anchor: 'middle' });
    s += S.text(632, 123, 'counts n cycles,', { size: 12.5, anchor: 'middle', color: F.MUTED }) + S.text(632, 142, 'reads Q_0 Q_{−1}', { size: 14.5, anchor: 'middle', color: F.ACC, weight: 600 });
    s += S.wire([[463, 176], [463, 168], [596, 168]], { color: F.ACC }) + S.arrow(596, 168, 596, 155, { color: F.ACC, width: 2 });
    s += S.wire([[525, 196], [525, 180], [650, 180]], { color: F.ACC }) + S.arrow(650, 180, 650, 155, { color: F.ACC, width: 2 });
    s += S.arrow(560, 127, 272, 127, { color: F.MUTED, width: 1.8, dash: '6 4' });
    s += S.text(414, 119, 'add, subtract or do nothing', { size: 12.5, anchor: 'middle', color: F.MUTED });
    // the shift
    s += S.arrow(70, 262, 556, 262, { color: F.ACC, width: 2.2 });
    s += S.text(313, 284, 'then A, Q and Q_{−1} shift right one place, as one long register', { size: 14.5, weight: 600, anchor: 'middle', color: F.ACC });
    s += S.text(313, 304, 'the sign bit of A is copied into the place that opens up at the left', { size: 12.5, anchor: 'middle', color: F.MUTED });
    return s + S.close();
  })();

  /* Long division of 11101 by 101, set out as on paper. */
  const longDivSvg = (() => {
    const P = DIGIT.pitch;
    const X0 = 152;
    const cx = (k) => X0 + k * P;
    const put = (k, y, str, o = {}) => F.word(cx(k), y, str, Object.assign({}, DIGIT, o)).svg;
    const tx = cx(5) + 34;
    let s = S.open(700, 252, 'Long division of 11101, which is 29, by 101, which is 5, set out as on paper. The quotient 00101 is written above the dividend. 101 is subtracted under the first three bits 111, leaving 10. The next bit, 0, is brought down to make 100, which is smaller than 101, so the quotient bit is 0. The last bit, 1, is brought down to make 1001; 101 is subtracted and leaves the remainder 100, which is 4.');
    s += put(0, 34, '00101', { ink: F.ACC, weight: 700 }) + S.text(tx, 34, 'quotient = 5', { size: 13, weight: 700, color: F.ACC });
    s += S.path('M' + (X0 - 12) + ',76 Q' + (X0 - 2) + ',62 ' + (X0 - 12) + ',46 H' + (cx(5) + 4), { color: F.INK, width: 1.8 });
    s += F.word(X0 - 22, 68, '101', Object.assign({ anchor: 'end' }, DIGIT)).svg + F.note(X0 - 22, 42, 'divisor = 5', { anchor: 'end' });
    s += put(0, 68, '11101') + S.text(tx, 68, 'dividend = 29', { size: 13, color: F.MUTED });
    // first subtraction
    s += S.text(cx(0) - 14, 98, '−', { size: 18, weight: 600, anchor: 'middle', raw: true }) + put(0, 98, '101');
    s += S.text(tx, 98, '1 and 11 are too small (0, 0); 111 ≥ 101: write 1, subtract', { size: 13 });
    s += S.line(cx(0) - 4, 108, cx(3) + 2, 108, { color: F.INK, width: 1.8 });
    // partial remainder with the two bits brought down
    s += put(1, 134, '10') + put(3, 134, '01', { ink: F.ACC, weight: 700 });
    [3, 4].forEach((k) => (s += S.arrow(cx(k) + P / 2, 76, cx(k) + P / 2, 114, { color: F.ACC, width: 1.4, head: 6, dash: '3 3' })));
    s += S.text(tx, 128, 'bring down 0: 100 < 101, write 0', { size: 13 });
    s += S.text(tx, 146, 'bring down 1: 1001 ≥ 101, write 1, subtract', { size: 13 });
    s += S.text(cx(2) - 14, 166, '−', { size: 18, weight: 600, anchor: 'middle', raw: true }) + put(2, 166, '101');
    s += S.line(cx(1) - 4, 176, cx(5) + 2, 176, { color: F.INK, width: 1.8 });
    s += put(2, 202, '100', { weight: 700 }) + S.text(tx, 202, 'remainder = 4', { size: 13, weight: 700 });
    s += F.note(X0 - 22, 240, 'Check: 5 × 5 + 4 = 29');
    return s + S.close();
  })();

  /* Two cycles of the restoring division 11 ÷ 3 in bits: one where the divisor does not fit and one where it does. */
  const restoreCycleSvg = (() => {
    const n = 4;
    const r = N.divide(11, 3, n, 'restoring');
    const cw = 24;
    const panel = (x0, k) => {
      const c = r.cycles[k];
      const before = k ? r.cycles[k - 1].after : { A: 0, Q: r.X };
      const ax = x0 + 98;
      const qx = ax + (n + 1) * cw + 14;
      const col = c.neg ? F.BAD : F.GOOD;
      let s = F.title(x0, 22, 'Cycle ' + c.k + ': the divisor ' + (c.neg ? 'does not fit' : 'fits'), { color: col });
      s += F.note(ax + ((n + 1) * cw) / 2, 46, 'A (' + (n + 1) + ' bits)', { anchor: 'middle', weight: 600 }) + F.note(qx + (n * cw) / 2, 46, 'Q', { anchor: 'middle', weight: 600 });
      const qShift = b(c.shifted.Q, n).slice(0, n - 1) + '?';
      const rows = [
        { y: 54, label: 'start', sub: 'A = ' + N.minus(before.A), A: b(before.A, n + 1), Q: b(before.Q, n) },
        { y: 110, label: '1. shift left', sub: 'A = ' + N.minus(c.shifted.A), A: b(c.shifted.A, n + 1), Q: qShift },
        { y: 166, label: '2. A − M', sub: 'A = ' + N.minus(c.afterOp.A), A: b(c.afterOp.A, n + 1), Q: qShift },
        { y: 222, label: '3. Q_0 ← ' + c.q0, sub: (c.neg ? 'restore: A = ' : 'A = ') + N.minus(c.after.A), A: b(c.after.A, n + 1), Q: b(c.after.Q, n) },
      ];
      const cells = rows.map((R, i) => {
        s += S.text(x0, R.y + 14, R.label, { size: i === 3 ? 14.5 : 13, weight: 700 }) + F.note(x0, R.y + 30, R.sub, { size: 12 });
        const A = S.cells(ax, R.y, R.A.split(''), {
          w: cw, h: 30, gap: 0, size: 15,
          color: (j) => (i === 1 && j === n ? F.ACC : i === 2 && j === 0 ? col : F.INK),
          stroke: (j) => (i === 1 && j === n ? F.ACC : i === 2 && j === 0 ? col : null),
        });
        const Q = S.cells(qx, R.y, R.Q.split(''), {
          w: cw, h: 30, gap: 0, size: 15,
          color: (j, v) => (i === 0 && j === 0 ? F.ACC : v === '?' ? F.MUTED : i === 3 && j === n - 1 ? col : F.INK),
          stroke: (j) => (i === 0 && j === 0 ? F.ACC : i === 3 && j === n - 1 ? col : null),
          dash: (j, v) => v === '?',
        });
        s += A.svg + Q.svg;
        return { A, Q, y: R.y };
      });
      // the shift: every bit moves one place left, the top bit of Q into A
      const a = cells[0];
      const d = cells[1];
      for (let j = 1; j <= n; j++) s += S.arrow(a.A.cx[j], a.y + 32, d.A.cx[j - 1] + 3, d.y - 2, { color: F.MUTED, width: 1.3, head: 5 });
      s += S.arrow(a.Q.cx[0], a.y + 32, d.A.cx[n] + 3, d.y - 2, { color: F.ACC, width: 1.8, head: 6 });
      for (let j = 1; j < n; j++) s += S.arrow(a.Q.cx[j], a.y + 32, d.Q.cx[j - 1] + 3, d.y - 2, { color: F.MUTED, width: 1.3, head: 5 });
      // the sign test
      const t = cells[2];
      const f = cells[3];
      s += S.path('M' + t.A.cx[0] + ',' + (t.y + 32) + ' V' + (t.y + 37) + ' H' + f.Q.cx[n - 1] + ' V' + (f.y - 9), { color: col, width: 1.6 }) + S.head(f.Q.cx[n - 1], f.y - 2, Math.PI / 2, { color: col, head: 7 });
      s += S.text((t.A.cx[1] + f.Q.cx[n - 2]) / 2, t.y + 51, 'sign bit ' + (c.neg ? '1: A < 0' : '0: A ≥ 0'), { size: 12.5, weight: 700, anchor: 'middle', color: col });
      return s;
    };
    let s = S.open(740, 288, 'Two cycles of the restoring division of 11 by 3, shown as the bits of registers A and Q. Cycle 1: A:Q shifts left and the top bit of Q moves into A, giving A = 1; subtracting M gives A = −2, sign bit 1, so the quotient bit Q0 is 0 and M is added back, restoring A = 1. Cycle 3: after the shift A = 5; subtracting M gives A = 2, sign bit 0, so Q0 is 1 and A keeps the result.');
    s += panel(22, 0);
    s += S.line(370, 12, 370, 262, { color: F.LINE, width: 1.4, dash: '4 4' });
    s += panel(394, 2);
    s += F.note(22, 280, '11 ÷ 3 with n = 4: M = ' + b(3, 5) + '. The blue bit is the next bit of the dividend, “brought down” into A by the shift.');
    return s + S.close();
  })();

  /* The value in A through both division algorithms for 11 ÷ 3, plotted operation by operation. */
  const remainderPlotSvg = (() => {
    const n = 4;
    const X = 11;
    const D = 3;
    const x0 = 96;
    const cw = 148;
    const U = 13;
    const trace = (mode) => {
      const r = N.divide(X, D, n, mode);
      const pts = [{ x: x0, v: 0, kind: 'start' }];
      r.cycles.forEach((c, k) => {
        const base = x0 + k * cw;
        pts.push({ x: base + 0.26 * cw, v: c.shifted.A, kind: 'shift' });
        pts.push({ x: base + 0.56 * cw, v: c.afterOp.A, kind: c.op });
        if (c.restored) pts.push({ x: base + 0.86 * cw, v: c.after.A, kind: 'restore' });
      });
      if (r.correction) pts.push({ x: x0 + n * cw + 0.1 * cw, v: r.correction.after, kind: 'add' });
      return { r, pts };
    };
    const panel = (y0, mode, title) => {
      const T = trace(mode);
      const Y = (v) => y0 - v * U;
      let s = F.title(24, y0 - 6 * U - 12, title);
      s += F.band(x0 - 10, y0, n * cw + 20, 6 * U, F.BAD, { opacity: 0.08, rx: 0 });
      for (let k = 0; k <= n; k++) s += S.line(x0 + k * cw, Y(5.8), x0 + k * cw, Y(-6), { color: F.LINE, width: 1.2, dash: '3 4', cap: 'butt' });
      for (let k = 0; k < n; k++) s += F.note(x0 + k * cw + cw / 2, Y(-6) + 16, 'cycle ' + (k + 1), { anchor: 'middle', size: 12 });
      [-4, -2, 0, 2, 4].forEach((v) => {
        s += S.text(x0 - 18, Y(v) + 4.5, N.minus(v), { size: 12, mono: true, anchor: 'end', color: F.MUTED, raw: true });
        if (v) s += S.line(x0 - 12, Y(v), x0 - 8, Y(v), { color: F.MUTED, width: 1.2 });
      });
      s += S.line(x0 - 12, y0, x0 + n * cw + 12, y0, { color: F.INK, width: 1.6, cap: 'butt' });
      s += F.note(x0 + n * cw + 16, Y(-2.6), 'A < 0', { color: F.BAD, weight: 600 });
      s += S.text(40, y0 + 4.5, 'A', { size: 14, weight: 700, anchor: 'middle' });
      const colOf = (k) => (k === 'shift' ? F.MUTED : k === 'sub' ? F.ANA : F.ACC);
      for (let i = 1; i < T.pts.length; i++) {
        const p = T.pts[i - 1];
        const q = T.pts[i];
        s += S.line(p.x, Y(p.v), q.x, Y(q.v), { color: colOf(q.kind), width: q.kind === 'shift' ? 1.8 : 2.6, dash: q.kind === 'shift' ? '5 4' : null });
      }
      T.pts.forEach((p, i) => {
        const col = i ? colOf(p.kind) : F.INK;
        s += S.circle(p.x, Y(p.v), p.kind === 'shift' ? 3.2 : 4.2, { color: col, width: 2, fill: p.kind === 'shift' ? 'var(--c-bg)' : col });
        const prev = i ? T.pts[i - 1].v : 0;
        const up = p.v >= 0 && p.v >= prev;
        s += S.text(p.x + (p.kind === 'shift' ? 0 : 2), Y(p.v) + (up ? -9 : 18), N.minus(p.v), { size: 12.5, weight: 700, mono: true, anchor: 'middle', color: col === F.MUTED ? F.INK : col, raw: true });
      });
      return s;
    };
    const rest = N.divide(X, D, n, 'restoring');
    const non = N.divide(X, D, n, 'nonrestoring');
    let s = S.open(740, 456, 'Two plots of the value in register A during the division of 11 by 3, four cycles each. Restoring: A goes 0, 1, −2, back to 1, then 2, −1, back to 2, then 5, 2, 5, 2; each time A goes negative an addition brings it back, six additions and subtractions in all. Non-restoring: A goes 0, 1, −2, then is doubled to −4 and 3 is added to give −1, doubled to −1 and 3 is added to give 2, then 5 and 2; four additions and subtractions. Both end with the remainder 2, and after every cycle’s operation following a negative value the two traces meet again.');
    s += panel(112, 'restoring', 'Restoring: ' + rest.subs + ' subtractions + ' + rest.adds + ' restoring additions = ' + (rest.subs + rest.adds) + ' operations');
    s += panel(326, 'nonrestoring', 'Non-restoring: ' + non.subs + ' subtractions + ' + non.adds + ' additions = ' + (non.subs + non.adds) + ' operations');
    const ly = 442;
    s += S.line(96, ly - 4, 126, ly - 4, { color: F.MUTED, width: 1.8, dash: '5 4' }) + F.note(134, ly, 'shift: double A, bring down a bit');
    s += S.line(372, ly - 4, 402, ly - 4, { color: F.ANA, width: 2.6 }) + F.note(410, ly, 'subtract M = ' + D, { color: F.ANA, weight: 600 });
    s += S.line(540, ly - 4, 570, ly - 4, { color: F.ACC, width: 2.6 }) + F.note(578, ly, 'add M = ' + D, { color: F.ACC, weight: 600 });
    return s + S.close();
  })();

  /* The hexadecimal example in columns, with the carry and the borrows marked. */
  const hexColsSvg = (() => {
    const P = 40;
    const dg = { pitch: P, size: 22, weight: 600 };
    const panel = (x0, title, a, bb, op, res, marks, notes) => {
      const xr = x0 + 4 * P + 60;
      let s = F.title(x0, 22, title);
      marks.forEach((m, i) => {
        if (m) s += S.text(xr - (3 - i) * P + P / 2, 52, m, { size: 13, weight: 700, mono: true, anchor: 'middle', color: F.ACC, raw: true });
      });
      s += F.word(xr, 82, a, Object.assign({ anchor: 'end' }, dg)).svg;
      s += S.text(xr - 3 * P - P / 2, 116, op, { size: 22, weight: 600, anchor: 'middle', raw: true }) + F.word(xr, 116, bb, Object.assign({ anchor: 'end' }, dg)).svg;
      s += S.line(xr - 4 * P + 6, 130, xr + 2, 130, { color: F.INK, width: 1.8 });
      s += F.word(xr, 162, res, Object.assign({ anchor: 'end' }, dg, { weight: 700, ink: F.ACC })).svg;
      notes.forEach((t, i) => (s += S.text(x0, 196 + i * 21, t[0], { size: 12.5, weight: 700, color: F.MUTED }) + S.text(x0 + 104, 196 + i * 21, t[1], { size: 13, weight: 500 })));
      return s;
    };
    let s = S.open(740, 250, 'The two hexadecimal sums in columns. Addition: 7A3 plus 1C9. Right column 3 + 9 = 12, written C; middle column A + C = 22, which is 16 + 6, so 6 is written and 1 is carried; left column 7 + 1 + 1 = 9. Result 96C. Subtraction: 5B2 minus 2E7. Right column borrows: 2 + 16 − 7 = 11, written B; middle column, B has lent 1 and is A, and borrows: 10 + 16 − 14 = 12, written C; left column 5 − 1 − 2 = 2. Result 2CB.');
    s += panel(24, 'Adding: carry when a column reaches 16', '7A3', '1C9', '+', N.hex(0x7a3 + 0x1c9, 3), ['+1', '', ''], [
      ['right column', '3 + 9 = 12 = C'],
      ['middle column', 'A + C = 22 = 16 + 6: write 6, carry 1'],
      ['left column', '7 + 1 + 1 (carry) = 9'],
    ]);
    s += S.line(376, 12, 376, 240, { color: F.LINE, width: 1.4, dash: '4 4' });
    s += panel(400, 'Subtracting: borrow 16 from the left', '5B2', '2E7', '−', N.hex(0x5b2 - 0x2e7, 3), ['−1', '−1', ''], [
      ['right column', '2 + 16 − 7 = 11 = B'],
      ['middle column', 'B − 1 = A; 10 + 16 − 14 = 12 = C'],
      ['left column', '5 − 1 − 2 = 2'],
    ]);
    return s + S.close();
  })();

  const boothTable = boothRows(6, -5, 4);
  const restTable = divRows(11, 3, 4, 'restoring');
  const nonTable = divRows(11, 3, 4, 'nonrestoring');
  const rest = N.divide(11, 3, 4, 'restoring');
  const non = N.divide(11, 3, 4, 'nonrestoring');

  EL.lesson({
    id: 'binary-multiply-divide',
    subcategory: 'numbers',
    title: 'Binary multiplication and division',
    summary: 'Long multiplication and division in binary, shifts as quick ×2ⁿ and ÷2ⁿ, Booth’s algorithm for signed numbers, restoring and non-restoring division, and adding and subtracting in hexadecimal.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Multiply and divide unsigned binary numbers with the paper-and-pencil methods',
      'Multiply and divide by powers of two with shifts, choosing an arithmetic or a logical shift for signed numbers',
      'Multiply two’s complement numbers with Booth’s algorithm and trace its registers cycle by cycle',
      'Divide with the restoring and non-restoring algorithms and say why non-restoring is faster',
      'Add and subtract hexadecimal numbers column by column',
    ],
    references: [
      { book: 'maini', where: 'Chapter 3, sections 3.1 Basic Rules of Binary Addition and Subtraction, 3.5 Binary Multiplication (3.5.1 repeated left-shift and add, 3.5.2 repeated add and right-shift) and 3.6 Binary Division (3.6.1 repeated right-shift and subtract, 3.6.2 repeated subtract and left-shift)' },
      { book: 'sarkar', where: 'Chapter 6, sections 6.17 Binary Multiplication and Division Algorithm and 6.18 Booth’s Multiplication Algorithm' },
      { book: 'kleitz', where: 'Chapter 7, sections 7-1 Binary Arithmetic, 7-2 Two’s-Complement Representation, 7-3 Two’s-Complement Arithmetic and 7-4 Hexadecimal Arithmetic' },
      { book: 'brown', where: 'Chapter 3, section 3.6 Multiplication (3.6.2 Multiplication of Signed Numbers); Chapter 7, sections 7.4 Shift-and-Add Multiplier and 7.5 Divider' },
      { book: 'mano', where: 'Chapter 1, section 1-4 Arithmetic Operations; Chapter 3, section 3-12 Other Arithmetic Functions (multiplying and dividing by constants with shifts)' },
    ],
    tags: ['binary multiplication', 'binary division', 'Booth’s algorithm', 'restoring division', 'non-restoring division', 'arithmetic shift', 'logical shift', 'hexadecimal arithmetic'],
    blocks: [
      {
        type: 'text',
        md:
          'Multiplying in binary is the long multiplication you learned at school, with the easiest times table there is: every digit of the multiplier is 0 or 1, so each row is either **nothing** or a **copy of the multiplicand**, shifted left. Dividing is long division in which every “how many times does it go?” has only two possible answers: once, or not at all.\n\n' +
          'A processor does exactly this, one row per clock, with an adder and a few shift registers. This lesson starts from the paper methods, then shows the three tricks that make the hardware faster or able to handle signs: **shifts** for powers of two, **Booth’s algorithm** for signed multiplication and **non-restoring division**. The circuits that multiply in one go (array multipliers) and the plain shift-and-add multiplier are in [Fast adders and multipliers](#lesson-fast-adders); here the focus is on the algorithms.',
      },
      { type: 'text', md: '## Multiplication on paper' },
      {
        type: 'text',
        md:
          'Write the multiplicand once for every **1** in the multiplier, each copy shifted left to line up with that bit, and add the copies. Each copy is a [[Partial product|partial product]]; a 0 in the multiplier gives a row of zeros, which you can simply skip. The product of an $n$-bit and an $m$-bit unsigned number always fits in $n + m$ bits (15 × 15 = 225 still fits in 8 bits).',
      },
      {
        type: 'example',
        title: 'Multiplying 1110 × 1011',
        problem: 'Multiply the unsigned numbers `1110` (14) and `1011` (11) in binary.',
        steps: [
          'Read the multiplier from the right: its bits are 1, 1, 0, 1.',
          'Bit 0 is 1 → copy `1110`. Bit 1 is 1 → copy shifted once: `11100`. Bit 2 is 0 → nothing. Bit 3 is 1 → copy shifted three times: `1110000`.',
          'Add the copies: `1110` + `11100` = `101010`; `101010` + `1110000` = `10011010`.',
          'Check: `1001 1010` = 128 + 16 + 8 + 2 = 154, and 14 × 11 = 154. ✓ The 8-bit result fits in 4 + 4 bits.',
        ],
        answer: '`1110` × `1011` = `1001 1010` (154)',
        solved: {
          svg: mulPaperSvg,
          caption: 'The example set out as on paper. Each 1 in the multiplier gives a copy of the multiplicand, moved left to line up under that bit; a 0 gives nothing. The answer is the sum of the copies.',
        },
      },
      { type: 'text', md: '## Multiplying and dividing by powers of two' },
      {
        type: 'text',
        md:
          'Shifting a binary number one place left doubles it, just as appending a 0 multiplies a decimal number by ten. Shifting $k$ places left multiplies by $2^{k}$; bits pushed out of the left end are lost, which is overflow. Shifting right divides by $2^{k}$ and drops the bits that fall off the right end — the remainder.\n\n' +
          'For signed numbers the right shift needs care. A [[Logical shift|logical shift]] fills the empty positions with 0s, which is right for unsigned numbers. An [[Arithmetic shift|arithmetic shift]] right copies the **sign bit** into the empty positions, so a negative two’s complement number stays negative.',
      },
      {
        type: 'table',
        head: ['Operation on `1110 1100` (−20 signed, 236 unsigned)', 'Result', 'Signed reading', 'Unsigned reading'],
        rows: [
          ['shift left 1 (×2)', '`1101 1000`', '−40 ✓', '216 (✗: 472 does not fit, overflow)'],
          ['logical shift right 2 (0s in)', '`0011 1011`', '+59 ✗', '59 ✓ (236 ÷ 4)'],
          ['arithmetic shift right 2 (sign copied)', '`1111 1011`', '−5 ✓ (−20 ÷ 4)', '251 ✗'],
        ],
        caption: 'The same pattern shifted three ways. Which shift is right depends on whether the number is signed.',
      },
      { type: 'figure', svg: shiftsSvg, caption: 'The two right shifts of the table, bit by bit. Both move every bit two places and drop the last two; they differ only in what fills the two places that open up at the left: 0s, or copies of the sign bit.' },
      {
        type: 'callout',
        kind: 'warning',
        title: 'An arithmetic shift rounds down, not toward zero',
        md: 'Shifting −7 (`1111 1001`) one place right arithmetically gives `1111 1100` = **−4**, not −3: the shift rounds toward −∞. Integer division in most programming languages rounds toward zero instead (−7 / 2 = −3), so a compiler that replaces a division by a shift must add a correction for negative numbers. For positive numbers both agree.',
      },
      {
        type: 'text',
        md: 'Multiplying by a constant that is not a power of two is a sum of shifts: $10x = 8x + 2x$ = (x shifted left 3) + (x shifted left 1). Small processors without a multiplier, and synthesis tools building hardware for a constant multiply, use exactly this.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'An 8-bit register holds −36 = `1101 1100` (two’s complement). Which operation leaves −9 in it?',
          choices: ['Arithmetic shift right by 2', 'Logical shift right by 2', 'Shift left by 2', 'Arithmetic shift right by 4'],
          answer: 0,
          explain: 'Dividing by 4 is a shift right by 2, and the sign bit must be copied: `1111 0111` = −9. A logical shift gives `0011 0111` = 55; shifting left multiplies instead.',
        },
      },
      { type: 'text', md: '## Signed multiplication: Booth’s algorithm' },
      {
        type: 'text',
        md:
          'The shift-and-add method treats every 1 in the multiplier separately. Booth’s idea is to treat a **run** of 1s as one unit. The multiplier `0111 1100` (124) has five 1s, so shift-and-add needs five additions. But 124 = 128 − 4: the run from bit 2 to bit 6 is worth $2^{7} - 2^{2}$. So: **subtract** the multiplicand (shifted) where a run of 1s **starts**, and **add** it just past where the run **ends**. Two operations instead of five.\n\n' +
          '[[Booth’s algorithm]] spots the start and end of each run by looking at two neighboring bits of the multiplier at a time: the current bit $Q_0$ and the bit to its right, $Q_{-1}$ (an extra flip-flop that starts at 0). And it works for **two’s complement** multipliers too, with no special treatment of the sign.',
      },
      { type: 'figure', svg: boothRunsSvg, caption: 'Booth’s idea on the multiplier 124. The five additions of shift-and-add are replaced by one subtraction where the run of 1s starts and one addition just past its end.' },
      {
        type: 'table',
        head: ['$Q_0$ $Q_{-1}$', 'Meaning', 'Action this cycle'],
        rows: [
          ['0 0', 'inside a run of 0s', 'nothing'],
          ['1 0', 'a run of 1s starts here', 'A ← A − M'],
          ['1 1', 'inside a run of 1s', 'nothing'],
          ['0 1', 'a run of 1s ended just before this bit', 'A ← A + M'],
        ],
        caption: 'Booth’s rule. After the action, A, Q and $Q_{-1}$ are shifted right one place as one long register, copying the sign bit of A (an arithmetic shift).',
      },
      {
        type: 'formula',
        tex: 'Q = \\sum_{i=0}^{n-1} \\left(q_{i-1} - q_i\\right) 2^{i}, \\quad q_{-1} = 0',
        caption: 'Why Booth works: every two’s complement number can be rewritten with digits 0, +1 and −1',
        where: [
          ['Q', 'the multiplier, read as an $n$-bit two’s complement number'],
          ['q_i', 'bit $i$ of the multiplier ($q_{n-1}$ is the sign bit)'],
          ['q_{i-1} - q_i', 'the Booth digit for bit $i$: −1 (subtract), 0 (nothing) or +1 (add)'],
        ],
      },
      {
        type: 'text',
        md:
          'The sum telescopes: all the middle terms cancel and what is left is $-q_{n-1}2^{n-1} + q_{n-2}2^{n-2} + \\ldots + q_0$ — exactly the value of a two’s complement number, negative MSB weight included. That is why the same rule multiplies positive and negative numbers alike.\n\n' +
          'The hardware needs an $n$-bit adder/subtractor, the registers **A** (starts at 0), **Q** (the multiplier), $Q_{-1}$ (starts at 0) and **M** (the multiplicand), and a counter. After $n$ cycles the $2n$-bit product sits in **A:Q**.',
      },
      { type: 'figure', svg: datapathSvg, caption: 'The datapath for Booth’s algorithm. The control unit reads the two bits $Q_0$ and $Q_{-1}$, tells the adder/subtractor what to do with M, then shifts A, Q and $Q_{-1}$ right together.' },
      {
        type: 'example',
        title: 'Booth’s algorithm: (+6) × (−5) in 4 bits',
        problem: 'Multiply M = +6 = `0110` by Q = −5 = `1011` with Booth’s algorithm, $n = 4$.',
        steps: [
          'Load: A = `0000`, Q = `1011`, $Q_{-1}$ = 0. Also note −M = `1010` (subtracting M means adding `1010`).',
          'Cycle 1: $Q_0Q_{-1}$ = 10 → A ← A − M = `0000` + `1010` = `1010`. Shift A:Q:$Q_{-1}$ right, copying A’s sign: `1101 0101 1`.',
          'Cycle 2: $Q_0Q_{-1}$ = 11 → no arithmetic. Shift: `1110 1010 1`.',
          'Cycle 3: $Q_0Q_{-1}$ = 01 → A ← A + M = `1110` + `0110` = `0100` (the carry out of the MSB is dropped). Shift: `0010 0101 0`.',
          'Cycle 4: $Q_0Q_{-1}$ = 10 → A ← A − M = `0010` + `1010` = `1100`. Shift: `1110 0010 1`.',
          'Read A:Q = `1110 0010` = −128 + 64 + 32 + 2 = −30. ✓ (6 × −5 = −30)',
        ],
        answer: 'A:Q = `1110 0010` = −30',
      },
      {
        type: 'table',
        head: ['Cycle', '$Q_0Q_{-1}$', 'Operation', 'A', 'Q', '$Q_{-1}$'],
        rows: boothTable,
        caption: 'The register log of the example: one row for each addition or subtraction and one for each shift. Compare it with the stepper below.',
      },
      {
        type: 'sim',
        id: 'booth-multiplier',
        params: { n: 4, M: 6, Q: -5 },
        caption: 'Step through the example above, then try your own numbers. Watch for the pair that is examined, the add or subtract, and the sign bit copied during the shift. With n = 8, try the multiplier 124 (`0111 1100`): only two operations.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'When Booth helps — and when it does not',
        md: 'Booth saves work on long runs of 1s, but a multiplier like `0101 0101` has a run start or end at every bit, so it needs *more* operations than shift-and-add. Its real value is that it handles **signed** numbers with no extra steps. Fast multipliers use **radix-4 (modified) Booth recoding**, which looks at three bits at a time and halves the number of partial products. One caution for the radix-2 version shown here: with an $n$-bit A, the multiplicand must not be the most negative number ($-2^{n-1}$), because −M would not fit; real designs give A one extra bit.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In one cycle of Booth’s algorithm the bits examined are $Q_0 = 0$ and $Q_{-1} = 1$. What happens?',
          choices: ['A ← A + M, then an arithmetic shift right', 'A ← A − M, then an arithmetic shift right', 'Only an arithmetic shift right', 'A ← A + M, then a logical shift right'],
          answer: 0,
          explain: '01 means a run of 1s has just ended, so the multiplicand is **added**. The shift is always arithmetic (the sign of A is copied), because A holds a signed partial product.',
        },
      },
      { type: 'text', md: '## Division on paper' },
      {
        type: 'text',
        md:
          'Binary long division works like decimal long division, but each quotient digit is found with a single comparison: does the divisor fit into the current partial remainder? If yes, write 1 and subtract; if no, write 0. Then bring down the next dividend bit.\n\n' +
          'Dividing 29 by 5 (`11101` ÷ `101`): `1` and `11` are smaller than `101`, so the first two quotient bits are 0. `111` ≥ `101`: write 1, remainder `10`. Bring down 0: `100` < `101`, write 0. Bring down 1: `1001` ≥ `101`, write 1, remainder `100`. Quotient `00101` = 5, remainder `100` = 4. Check: 5 × 5 + 4 = 29. ✓',
      },
      { type: 'figure', svg: longDivSvg, caption: '29 ÷ 5 set out as on paper. Each quotient bit answers one question: does the divisor fit into the bits collected so far? If it does, subtract it; either way, bring down the next bit of the dividend.' },
      {
        type: 'formula',
        tex: 'X = Q \\times D + R, \\quad 0 \\le R < D',
        caption: 'What every division algorithm must produce',
        where: [
          ['X', 'the dividend'],
          ['D', 'the divisor'],
          ['Q', 'the quotient'],
          ['R', 'the remainder'],
        ],
      },
      { type: 'text', md: '## Restoring division' },
      {
        type: 'text',
        md:
          'A divider circuit cannot “look and see” whether the divisor fits. It just **subtracts** and looks at the sign of the result. If the result went negative, the divisor did not fit: the quotient bit is 0, and the subtraction must be undone by adding the divisor back. That undoing gives [[Restoring division|restoring division]] its name.\n\n' +
          'Registers: **A** ($n + 1$ bits, so it can hold a negative partial remainder), **Q** (starts as the dividend and fills up with quotient bits from the right) and **M** (the divisor). Each of the $n$ cycles:',
      },
      {
        type: 'steps',
        title: 'One cycle of restoring division',
        items: [
          { title: 'Shift', md: 'Shift A:Q one place left. The top bit of the dividend moves into A — this is “bring down the next bit”.' },
          { title: 'Subtract', md: 'A ← A − M (in hardware: add the two’s complement of M).' },
          { title: 'Test the sign', md: 'If A ≥ 0 (sign bit 0), the divisor fitted: set $Q_0$ ← 1.' },
          { title: 'Restore if needed', md: 'If A < 0 (sign bit 1), it did not fit: set $Q_0$ ← 0 and restore A ← A + M.' },
        ],
      },
      { type: 'figure', svg: restoreCycleSvg, caption: 'Two cycles of 11 ÷ 3 in bits. The shift moves the next dividend bit into A; the subtraction is the test. The sign bit of the result decides the quotient bit, and when it is 1 the divisor is added back so that A is as it was before the test.' },
      {
        type: 'table',
        head: ['Cycle', 'Operation', 'A (5 bits)', 'Q'],
        rows: restTable,
        caption: 'Restoring division of 11 by 3 with $n = 4$. A “?” is the empty quotient bit waiting for the sign test. Result: quotient Q = `' + b(rest.quotient, 4) + '` = ' + rest.quotient + ', remainder A = ' + rest.remainder + '. It took ' + rest.subs + ' subtractions and ' + rest.adds + ' restoring additions.',
      },
      { type: 'text', md: '## Non-restoring division' },
      {
        type: 'text',
        md:
          'Restoring wastes time: whenever A goes negative, the circuit adds M back and then, in the very next cycle, doubles A and subtracts M again. But adding M, doubling and subtracting M gives $2(A + M) - M = 2A + M$. So the restore can be skipped: **leave A negative, shift it, and add M instead of subtracting it.** That is [[Non-restoring division|non-restoring division]]. Every cycle does exactly one addition or subtraction, chosen by the sign of A.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Restoring', md: '* Shift A:Q left, A ← A − M.\n* A < 0: $Q_0$ = 0 and **restore** A ← A + M.\n* A ≥ 0: $Q_0$ = 1.\n* Up to **two** operations per cycle; the number of cycles with a restore depends on the data.' },
          { title: 'Non-restoring', md: '* If A ≥ 0: shift A:Q left, A ← A − M.\n* If A < 0: shift A:Q left, A ← A + M.\n* Then $Q_0$ = 1 if A ≥ 0, else 0.\n* Exactly **one** operation per cycle, plus one final correction (A ← A + M) if the last A is negative.' },
        ],
      },
      { type: 'figure', svg: remainderPlotSvg, caption: 'The value in A during 11 ÷ 3, both ways. Restoring climbs back out of the shaded region at once and subtracts again in the next cycle. Non-restoring stays below zero, lets the shift double the negative value and then adds M. One cycle later both are at the same value again, but non-restoring got there with one operation fewer.' },
      {
        type: 'table',
        head: ['Cycle', 'Operation', 'A (5 bits)', 'Q'],
        rows: nonTable,
        caption: 'Non-restoring division of the same numbers, 11 ÷ 3. The quotient (' + non.quotient + ') and remainder (' + non.remainder + ') are the same, but it took only ' + (non.adds + non.subs) + ' additions and subtractions instead of ' + (rest.adds + rest.subs) + '.',
      },
      {
        type: 'sim',
        id: 'binary-divider',
        params: { mode: 'restoring', n: 4, X: 11, D: 3 },
        caption: 'Step through 11 ÷ 3 with restoring division, then switch to non-restoring and compare the operation counts at the bottom. Try a dividend and divisor that leave A negative at the end to see the final correction.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Signed division',
        md: 'The algorithms above divide unsigned numbers. A simple way to divide signed numbers is to divide the magnitudes, then fix the signs: the quotient is negative when exactly one operand is negative (the XOR of the two sign bits), and the remainder takes the sign of the dividend, so that $X = Q \\times D + R$ still holds: −29 ÷ 5 gives Q = −5, R = −4.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'In non-restoring division, when A becomes negative the circuit adds M back to A right away, before the next shift.',
          answer: false,
          explain: 'That is restoring division. Non-restoring division leaves A negative and, in the next cycle, shifts it and **adds** M instead of subtracting it, which has the same effect with one operation fewer.',
        },
      },
      { type: 'text', md: '## Hexadecimal arithmetic' },
      {
        type: 'text',
        md:
          'Memory addresses and register contents are usually written in [[Hexadecimal|hexadecimal]], so it is handy to add and subtract in hex directly. The method is ordinary column arithmetic in base 16:\n\n' +
          '* **Adding:** add the column (A = 10 … F = 15). If the total is 16 or more, subtract 16, write the rest and carry 1.\n' +
          '* **Subtracting:** if the top digit is smaller, borrow: add 16 to it and take 1 from the next column.\n\n' +
          'Each hex digit is four bits, so this is exactly what a binary adder does, four columns at a time.',
      },
      {
        type: 'example',
        title: 'Adding and subtracting in hex',
        problem: 'Work out `7A3` + `1C9` and `5B2` − `2E7` in hexadecimal.',
        steps: [
          'Add, right column: 3 + 9 = 12 = C, no carry.',
          'Middle: A + C = 10 + 12 = 22 ≥ 16 → 22 − 16 = 6, carry 1. Left: 7 + 1 + 1 = 9. Sum = **96C**.',
          'Subtract, right column: 2 − 7 needs a borrow: 2 + 16 − 7 = 11 = B.',
          'Middle: B − 1 (lent) = A = 10; 10 − E (14) needs a borrow: 10 + 16 − 14 = 12 = C. Left: 5 − 1 − 2 = 2. Difference = **2CB**.',
          'Check in decimal: 1955 + 457 = 2412 = 96C₁₆, and 1458 − 743 = 715 = 2CB₁₆. ✓',
        ],
        answer: '`7A3` + `1C9` = `96C`; `5B2` − `2E7` = `2CB`',
        solved: {
          svg: hexColsSvg,
          caption: 'The example in columns. A carry is worth 16 of the column to its right, and so is a borrow: the small +1 and −1 show which columns passed one on.',
        },
      },
      {
        type: 'keys',
        title: 'Hex arithmetic on the calculator',
        caption: 'The calculator adds and subtracts hex numbers directly. Start each one with 0x, use the letter keys A to F for the digits above 9, and read HEX on the line under the result.',
        calc: [
          { hex: '7A3+1C9', label: '7A3 + 1C9 in hex' },
          { hex: '5B2-2E7', label: '5B2 − 2E7 in hex' },
          { base: 'hex', value: '2CB', to: 'dec', label: 'Check: 2CB in decimal' },
        ],
      },
      {
        type: 'keypoints',
        items: [
          'Binary long multiplication adds one shifted copy of the multiplicand for each 1 in the multiplier; an $n$-bit × $m$-bit product needs $n + m$ bits.',
          'Shifting left $k$ places multiplies by $2^{k}$; shifting right divides by $2^{k}$. Signed numbers need an **arithmetic** right shift (sign copied), which rounds toward −∞.',
          'Booth’s algorithm looks at $Q_0Q_{-1}$: 10 → subtract M, 01 → add M, 00 or 11 → nothing; then A, Q, $Q_{-1}$ shift right arithmetically. It multiplies two’s complement numbers directly.',
          'Division hardware subtracts and tests the sign. Restoring division adds M back after a failed subtraction; non-restoring division instead adds M in the next cycle, so every cycle has exactly one operation.',
          'After $n$ cycles Q holds the quotient and A the remainder (non-restoring division may need one final A ← A + M).',
          'Hex arithmetic is column arithmetic in base 16: carry when a column reaches 16, borrow 16 when a column is too small.',
        ],
      },
    ],
    quiz: [
      {
        type: 'text',
        q: 'Multiply the unsigned binary numbers `1011` × `110`. Give the product in binary.',
        answer: ['1000010', '0100 0010', '01000010', '100 0010'],
        calc: [{ expr: '11*6', label: '`1011` = 11 and `110` = 6' }, { base: 'dec', value: '66', to: 'bin', label: 'The product in binary' }],
        explain: 'Copies of `1011` for the 1s in bits 1 and 2: `10110` + `101100` = **`1000010`** (66 = 11 × 6).',
      },
      {
        type: 'mcq',
        q: 'The 8-bit two’s complement number `1110 1000` (−24) is shifted **three** places right arithmetically. What is the result?',
        choices: ['`1111 1101` (−3)', '`0001 1101` (+29)', '`1111 0100` (−12)', '`0100 0000` (+64)'],
        answer: 0,
        explain: 'An arithmetic shift copies the sign bit into each empty position: `1110 1000` → `1111 1101` = −3 = −24 ÷ 8. The logical shift would give `0001 1101`.',
      },
      {
        type: 'tf',
        q: 'A logical right shift by one place halves a negative two’s complement number.',
        answer: false,
        explain: 'A logical shift puts a 0 into the sign position, so the result is a large **positive** number. Signed numbers need an arithmetic shift, which copies the sign bit.',
      },
      {
        type: 'numeric',
        q: 'Booth’s algorithm multiplies M = −3 by Q = +5 with $n = 4$. What decimal value does the 8-bit register pair A:Q hold at the end?',
        answer: -15,
        tolerance: 0,
        calc: '-3*5',
        explain: 'Booth’s algorithm gives the full two’s complement product, A:Q = `1111 0001` = **−15**.',
      },
      {
        type: 'mcq',
        q: 'How many additions and subtractions does Booth’s algorithm make for the 8-bit multiplier `0111 0000`?',
        choices: ['2', '3', '4', '8'],
        answer: 0,
        explain: 'There is one run of 1s (bits 4 to 6): one subtraction where it starts (pair 10 at bit 4) and one addition just past its end (pair 01 at bit 7). Shift-and-add would need 3 additions.',
      },
      {
        type: 'order',
        q: 'Put one cycle of **restoring** division in order.',
        items: [
          'Shift A:Q one place left',
          'Subtract the divisor: A ← A − M',
          'Look at the sign bit of A',
          'If A is negative: set Q₀ = 0 and add M back; otherwise set Q₀ = 1',
        ],
        explain: 'Shift (bring down the next bit), subtract, test the sign, then set the quotient bit — restoring A only if the subtraction went negative.',
      },
      {
        type: 'multi',
        q: 'Which statements about **non-restoring** division are true? Select all that apply.',
        choices: [
          'Each cycle does exactly one addition or one subtraction',
          'When A is negative, the next cycle adds M instead of subtracting it',
          'A final correction A ← A + M may be needed if the last A is negative',
          'It gives a different quotient from restoring division',
        ],
        answer: [0, 1, 2],
        explain: 'Non-restoring division replaces “restore, shift, subtract” (2A + 2M − M) by “shift, add” (2A + M). The quotient and remainder are the same as with restoring division; only the remainder may need one final correction.',
      },
      {
        type: 'text',
        q: 'Add the hexadecimal numbers `4B7` + `3C9`.',
        answer: ['880', '0x880', '880h'],
        calc: [{ hex: '4B7+3C9', label: '4B7 + 3C9 in hex' }],
        explain: '7 + 9 = 16 → 0 carry 1; B + C + 1 = 11 + 12 + 1 = 24 → 8 carry 1; 4 + 3 + 1 = 8. Sum **880** (1207 + 969 = 2176).',
      },
      {
        type: 'mcq',
        q: 'Restoring division of 13 by 4 (`1101` ÷ `0100`, $n = 4$). How many times does A have to be restored?',
        choices: ['2', '0', '1', '4'],
        answer: 0,
        explain: 'The quotient is 3 = `0011`: two quotient bits are 0, and each 0 comes from a subtraction that went negative and had to be restored. So **2** restores (and 4 subtractions).',
      },
      { type: 'gen', exercise: 'binary-division-qr' },
    ],
  });
})();
