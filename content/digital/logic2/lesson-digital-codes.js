/* Digital → Number systems — lesson: BCD, Gray code and ASCII */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.dlogic.svg;
  const F = EL.logic2Kit.fig;
  const C = F.C;
  const gray = (k) => k ^ (k >> 1);
  const bitsOf = (v, w) => v.toString(2).padStart(w, '0').split('');

  /* One byte, three agreements: 0100 0001 read as binary, as ASCII and as BCD. */
  function oneByteFig() {
    const W = 700;
    const H = 232;
    const x0 = 214;
    const cy = 40;
    let s = S.open(W, H, 'The byte 0100 0001 read in three ways. As a binary number: 64 + 1 = 65. As ASCII text: 0x41, the letter A. As BCD: the nibbles 0100 and 0001 are the decimal digits 4 and 1.');
    const r = F.cells(x0, cy, '01000001'.split(''), { w: 36, h: 38, group: 4, gap: 12, tint: (i, v) => (v === '1' ? C.dig : null) });
    [128, 64, 32, 16, 8, 4, 2, 1].forEach((p, i) => (s += S.text(r.cx[i], cy - 9, String(p), { size: 12, anchor: 'middle', color: C.muted, raw: true })));
    s += r.svg;
    const xa = r.cx[0] - 16;
    const xb = r.cx[7] + 16;
    const row = (y, label, groups, result) => {
      s += S.text(x0 - 22, y + 15, label, { size: 13.5, weight: 700, anchor: 'end' });
      groups.forEach(([x1, x2, t]) => {
        s += S.bracket(x1, x2, y, { depth: 7 });
        s += S.text((x1 + x2) / 2, y + 25, t, { size: 13, mono: true, weight: 600, anchor: 'middle', raw: true });
      });
      s += S.arrow(xb + 14, y + 10, xb + 44, y + 10, { color: C.acc, width: 2 });
      s += S.text(xb + 54, y + 15, result, { size: 15, weight: 700, color: C.acc });
    };
    row(92, 'read as a binary number', [[xa, xb, '64 + 1']], '65');
    row(138, 'read as ASCII text', [[xa, xb, '0x41']], 'the letter A');
    row(184, 'read as BCD', [[xa, r.cx[3] + 16, '4'], [r.cx[4] - 16, xb, '1']], 'the digits 4 1');
    return s + S.close();
  }

  /* The +6 correction: every possible digit sum 0 … 19, what the 4-bit adder puts out and what adding 0110 makes of it. */
  function plus6Fig() {
    const W = 720;
    const H = 292;
    const x0 = 148;
    const cw = 56;
    const cx = (k) => x0 + k * cw + cw / 2;
    let s = S.open(W, H, 'Every digit sum from 0 to 19 and the output of the 4-bit binary adder. Sums 0 to 9 are already valid BCD digits. Sums 10 to 15 give the invalid patterns 1010 to 1111, sums 16 to 19 give a carry out with the patterns 0000 to 0011. Adding 0110 to any of these ten gives a carry of 1 and the correct digit 0 to 9.');
    const lab = (y, t, o) => S.text(x0 - 12, y, t, Object.assign({ size: 12.5, weight: 600, color: C.muted, anchor: 'end' }, o || {}));
    const pat = (k, y, c4, z, col, bold) => {
      s += S.text(cx(k) - 19, y, String(c4), { size: 13, mono: true, weight: bold ? 700 : 500, anchor: 'middle', color: c4 ? col : C.muted, raw: true });
      s += S.text(cx(k) + 6, y, z, { size: 13, mono: true, weight: bold ? 700 : 600, anchor: 'middle', color: col, raw: true });
    };
    // sums 0 … 9
    s += S.text(x0, 20, 'Sum 0 to 9: the adder output is already the BCD digit', { size: 13.5, weight: 700, color: C.good });
    s += F.area(x0, 30, 10 * cw, 58, C.good, 0.1);
    s += lab(53, 'sum of the digits') + lab(78, 'adder: carry, 4 bits');
    for (let k = 0; k < 10; k++) {
      s += S.text(cx(k), 54, String(k), { size: 14.5, weight: 700, anchor: 'middle', raw: true });
      pat(k, 79, 0, k.toString(2).padStart(4, '0'), C.ink);
    }
    // sums 10 … 19
    s += S.text(x0 + 3 * cw, 118, '10 to 15: an invalid pattern', { size: 13.5, weight: 700, anchor: 'middle', color: C.warn });
    s += S.text(x0 + 8 * cw, 118, '16 to 19: a carry out of the adder', { size: 13.5, weight: 700, anchor: 'middle', color: C.bad });
    s += F.area(x0, 128, 6 * cw - 2, 58, C.warn, 0.13) + F.area(x0 + 6 * cw + 2, 128, 4 * cw - 2, 58, C.bad, 0.11);
    s += lab(151, 'sum of the digits') + lab(176, 'adder: carry, 4 bits') + lab(207, 'add 0110', { color: C.acc, weight: 700 }) + lab(240, 'carry and digit', { color: C.acc, weight: 700 });
    s += F.area(x0, 222, 10 * cw, 56, C.acc, 0.1);
    for (let k = 0; k < 10; k++) {
      const sum = 10 + k;
      s += S.text(cx(k), 152, String(sum), { size: 14.5, weight: 700, anchor: 'middle', raw: true });
      pat(k, 177, sum >> 4, (sum & 15).toString(2).padStart(4, '0'), sum > 15 ? C.bad : C.warn, true);
      s += S.arrow(cx(k), 190, cx(k), 218, { color: C.acc, width: 1.8, head: 7 });
      pat(k, 241, 1, k.toString(2).padStart(4, '0'), C.acc, true);
      s += S.text(cx(k), 266, String(k), { size: 14.5, weight: 700, anchor: 'middle', color: C.acc, raw: true });
    }
    s += lab(265, 'the decimal digit');
    return s + S.close();
  }

  /* Self-complementing: 3 and its inverse in the 2421 code and in 8421. */
  function selfCompFig() {
    const W = 660;
    const H = 214;
    let s = S.open(W, H, 'Inverting every bit of the digit 3. In the 2421 code 0011 becomes 1100, which is 2 + 4 = 6, the nines’ complement of 3. In the 8421 code 0011 becomes 1100, which would be 8 + 4 = 12: not a digit.');
    const half = (xm, title, weights, sum, ok) => {
      const x0 = xm - 72;
      s += F.title(xm, 22, title);
      weights.forEach((w, i) => (s += S.text(x0 + 18 + i * 36, 48, String(w), { size: 12.5, weight: 600, anchor: 'middle', color: C.muted, raw: true })));
      s += S.text(x0 - 12, 80, '3', { size: 16, weight: 700, anchor: 'end' });
      s += F.cells(x0, 56, ['0', '0', '1', '1'], { w: 36, h: 36 }).svg;
      s += S.arrow(xm, 98, xm, 126, { color: C.acc, width: 2 });
      s += S.text(xm + 12, 117, 'invert every bit', { size: 12.5, weight: 600, color: C.acc });
      s += F.cells(x0, 132, ['1', '1', '0', '0'], { w: 36, h: 36, tint: () => (ok ? C.good : C.bad) }).svg;
      s += S.text(x0 - 12, 156, ok ? '6' : '?', { size: 16, weight: 700, anchor: 'end', color: ok ? C.good : C.bad });
      s += S.text(xm, 194, sum, { size: 13.5, weight: 700, anchor: 'middle', color: ok ? C.good : C.bad });
    };
    half(170, '2421 code: self-complementing', [2, 4, 2, 1], '2 + 4 = 6 = 9 − 3', true);
    s += F.divider(330, 14, 330, H - 14);
    half(494, '8421 code (BCD): not', [8, 4, 2, 1], '8 + 4 = 12: not a digit', false);
    return s + S.close();
  }

  /* Counting 0 … 7 and back to 0 in binary and in Gray code; the bits that change are marked. */
  function grayFig() {
    const W = 620;
    const top = 44;
    const rh = 31;
    const rows = 9;
    const H = top + rows * rh + 6;
    const col = { n: 70, b: 126, bc: 262, g: 356, gc: 492 };
    let s = S.open(W, H, 'Counting from 0 to 7 and back to 0 in 3-bit binary and in 3-bit Gray code, with the bits that change at each step highlighted. Binary changes 1, 2 or 3 bits per step; Gray code always changes exactly one.');
    s += F.note(col.n, 24, 'count');
    s += F.title(col.b + 42, 24, 'binary') + F.title(col.g + 42, 24, 'Gray code', { color: C.acc });
    s += F.note(col.bc, 24, 'bits changed') + F.note(col.gc, 24, 'bits changed');
    for (let r = 0; r < rows; r++) {
      const k = r % 8;
      const prev = r ? (r - 1) % 8 : null;
      const y = top + r * rh;
      s += S.text(col.n, y + 19, String(k), { size: 15, weight: 700, mono: true, anchor: 'middle', color: r === 8 ? C.muted : C.ink, raw: true });
      [['b', k, prev], ['g', gray(k), prev == null ? null : gray(prev)]].forEach(([c, v, pv]) => {
        const bits = bitsOf(v, 3);
        const was = pv == null ? bits : bitsOf(pv, 3);
        const changed = bits.filter((b, i) => b !== was[i]).length;
        s += F.cells(col[c], y, bits, { w: 28, h: 26, size: 15, tint: (i, b) => (b !== was[i] ? C.acc : null), tintOpacity: 0.2 }).svg;
        if (pv != null) s += S.text(col[c + 'c'], y + 19, String(changed), { size: 15, weight: 700, mono: true, anchor: 'middle', color: changed === 1 ? C.good : C.bad, raw: true });
      });
    }
    s += S.line(40, top + 8 * rh - 2.5, W - 40, top + 8 * rh - 2.5, { color: C.line, width: 1.2, dash: '4 4' });
    s += F.note(col.gc + 22, top + 8 * rh + 18, 'wraps around', { anchor: 'start', weight: 500 });
    return s + S.close();
  }

  /* Building the reflected Gray code: 1 bit → 2 bits → 3 bits. */
  function reflectFig() {
    const W = 720;
    const H = 286;
    const rh = 27;
    const mid = 152;
    let s = S.open(W, H, 'Building the Gray code by reflection. The 1-bit list 0, 1 is written twice, the second time upside down, with a 0 in front of the first copy and a 1 in front of the second: 00, 01, 11, 10. Doing the same with that list gives the 3-bit code 000, 001, 011, 010, 110, 111, 101, 100.');
    const list = (xm, n, title) => {
      const N = 1 << n;
      const y0 = mid - (N * rh) / 2;
      const x0 = xm - (n * 24) / 2;
      s += F.title(xm, 26, title);
      for (let i = 0; i < N; i++) {
        s += F.cells(x0, y0 + i * rh + 2, bitsOf(gray(i), n), { w: 24, h: 23, size: 14.5, tint: (k) => (n > 1 && k === 0 ? C.acc : null) }).svg;
      }
      if (n > 1) {
        s += S.line(x0 - 14, mid + 0.5, x0 + n * 24 + 14, mid + 0.5, { color: C.ana, width: 1.6, dash: '5 4' });
        s += S.text(x0 - 20, mid + 5, 'mirror', { size: 12, weight: 600, anchor: 'end', color: C.ana });
      }
      return { x0, x1: x0 + n * 24, y0, y1: y0 + N * rh };
    };
    const a = list(96, 1, '1 bit');
    const b = list(306, 2, '2 bits');
    const c = list(520, 3, '3 bits');
    [[a, b], [b, c]].forEach(([p, q]) => {
      const xa = p.x1 + 22;
      const xb = q.x0 - 76;
      const ya = q.y0 + (q.y1 - q.y0) * 0.25;
      const yb = q.y0 + (q.y1 - q.y0) * 0.75;
      s += S.arrow(xa, mid - 13, xb, ya, { color: C.muted, width: 1.6 });
      s += S.arrow(xa, mid + 13, xb, yb, { color: C.muted, width: 1.6 });
      s += F.note((xa + xb) / 2, Math.min(ya, mid - 13) - 12, 'copy', { weight: 500 }) + F.note((xa + xb) / 2, Math.max(yb, mid + 13) + 22, 'upside down', { weight: 500 });
    });
    const xn = c.x1 + 18;
    s += S.path('M' + xn + ',' + (c.y0 + 5) + ' h7 V' + (mid - 6) + ' h-7', { color: C.muted, width: 1.6 }) + S.path('M' + xn + ',' + (mid + 7) + ' h7 V' + (c.y1 - 4) + ' h-7', { color: C.muted, width: 1.6 });
    s += S.text(xn + 15, (c.y0 + mid) / 2 - 3, '0 in front of', { size: 12.5, weight: 600, color: C.muted }) + S.text(xn + 15, (c.y0 + mid) / 2 + 13, 'the 2-bit list', { size: 12.5, weight: 600, color: C.muted });
    s += S.text(xn + 15, (c.y1 + mid) / 2 - 3, '1 in front of the', { size: 12.5, weight: 600, color: C.muted }) + S.text(xn + 15, (c.y1 + mid) / 2 + 13, 'list upside down', { size: 12.5, weight: 600, color: C.muted });
    return s + S.close();
  }

  /* Binary → Gray (all XORs side by side) and Gray → binary (a chain), with the values of the worked example. */
  function grayConvFig() {
    const W = 730;
    const H = 252;
    let s = S.open(W, H, 'Left: binary 1011 to Gray code 1110. The most significant bit is copied; each other Gray bit is the XOR of the binary bit above it and the binary bit to its left. Right: Gray code 1101 to binary 1001. The most significant bit is copied; each other binary bit is the XOR of the Gray bit above it and the binary bit just found to its left, so the result ripples from left to right.');
    const pitch = 70;
    const cw = 38;
    const yT = 58;
    const yB = 184;
    const yN = 138;
    const half = (x0, title, top, bot, topName, botName, chain) => {
      const cxs = [0, 1, 2, 3].map((j) => x0 + j * pitch + cw / 2);
      s += F.title(x0 + (3 * pitch + cw) / 2, 22, title);
      s += S.text(x0 - 14, yT + 24, topName[0], { size: 13, weight: 700, anchor: 'end' }) + S.text(x0 - 14, yB + 24, botName[0], { size: 13, weight: 700, anchor: 'end', color: C.acc });
      cxs.forEach((cx, j) => {
        s += S.text(cx, yT - 8, topName[1] + '_' + (3 - j), { size: 14.5, anchor: 'middle', color: C.muted, italic: true });
        s += S.text(cx, yB + 54, botName[1] + '_' + (3 - j), { size: 14.5, anchor: 'middle', color: C.acc, italic: true });
        s += F.cells(cx - cw / 2, yT, [top[j]], { w: cw, h: 36 }).svg;
        s += F.cells(cx - cw / 2, yB, [bot[j]], { w: cw, h: 36, tint: () => C.acc }).svg;
        if (j === 0) {
          s += S.arrow(cx, yT + 38, cx, yB - 3, { color: C.wire, width: 2 });
          s += S.text(cx - 9, yN + 22, 'copy', { size: 12.5, weight: 600, color: C.muted, anchor: 'end' });
          return;
        }
        s += S.wire([[cx, yT + 38], [cx, yN - 9]]);
        if (chain) {
          // the binary bit just found, one place to the left, comes in from the side
          const xs = cxs[j - 1];
          s += S.wire([[xs, yB - 18], [cx - 26, yB - 18], [cx - 26, yN], [cx - 9, yN]], { color: C.acc, width: 2.2 });
          s += S.dot(xs, yB - 18, { color: C.acc });
        } else {
          s += S.wire([[cxs[j - 1], yT + 50], [cx - 6.6, yN - 6.6]]) + S.dot(cxs[j - 1], yT + 50);
        }
        s += F.xorNode(cx, yN);
        s += S.arrow(cx, yN + 9, cx, yB - 3, { color: C.wire, width: 2 });
      });
    };
    half(64, 'Binary → Gray: all at once', ['1', '0', '1', '1'], ['1', '1', '1', '0'], ['binary', 'b'], ['Gray', 'g'], false);
    s += F.divider(365, 14, 365, H - 12);
    half(440, 'Gray → binary: from the left, one after another', ['1', '1', '0', '1'], ['1', '0', '0', '1'], ['Gray', 'g'], ['binary', 'b'], true);
    return s + S.close();
  }

  /* ASCII: the 128 codes as a strip with its zones, and three characters as 7-bit patterns. */
  function asciiFig() {
    const W = 720;
    const H = 286;
    const x0 = 40;
    const k = 5;
    let s = S.open(W, H, 'The 128 ASCII codes as a strip: control codes 0x00 to 0x1F, space and punctuation from 0x20, the digits from 0x30, capital letters from 0x41, small letters from 0x61, and DEL at 0x7F. Below, three characters as 7-bit patterns: 7 is 011 0111, whose low nibble 0111 is the value 7; A is 100 0001 and a is 110 0001, which differ only in bit 5.');
    const zones = [
      [0, 32, 'control codes', C.muted, 0.16], [32, 48, 'symbols', C.muted, 0.07], [48, 58, '0–9', C.dig, 0.22], [58, 65, '', C.muted, 0.07],
      [65, 91, 'A–Z', C.good, 0.2], [91, 97, '', C.muted, 0.07], [97, 123, 'a–z', C.ana, 0.2], [123, 127, '', C.muted, 0.07], [127, 128, '', C.muted, 0.3],
    ];
    s += S.text(x0, 20, 'The 128 codes', { size: 13.5, weight: 700 });
    zones.forEach(([a, b, t, col, op]) => {
      s += F.area(x0 + a * k, 30, (b - a) * k, 34, col, op, 0);
      if (t) s += S.text(x0 + ((a + b) / 2) * k, 52, t, { size: 13, weight: 700, anchor: 'middle', color: col === C.muted ? C.ink : col, raw: true });
    });
    s += S.rect(x0, 30, 128 * k, 34, { fill: 'none', color: C.ink, width: 1.4, rx: 3 });
    [[0, '0x00', 'start'], [32, '0x20', 'middle'], [48, '0x30', 'middle'], [65, '0x41', 'middle'], [97, '0x61', 'middle'], [127.5, '0x7F (DEL)', 'end']].forEach(([v, t, an]) => {
      const x = x0 + v * k;
      if (v && v < 127) s += S.line(x, 30, x, 70, { color: C.ink, width: 1.4 });
      s += S.text(an === 'end' ? x0 + 128 * k : x, 84, t, { size: 12, mono: true, anchor: an, color: C.muted, raw: true });
    });
    // three characters
    const cx0 = 232;
    const rows = [['the digit 7', '0x37', 0x37], ['capital A', '0x41', 0x41], ['small a', '0x61', 0x61]];
    let cells;
    rows.forEach(([name, hex, v], r) => {
      const y = 132 + r * 46;
      s += S.text(cx0 - 78, y + 23, name, { size: 13.5, weight: 700, anchor: 'end' }) + S.text(cx0 - 16, y + 23, hex, { size: 13, mono: true, anchor: 'end', color: C.muted, raw: true });
      cells = F.cells(cx0, y, bitsOf(v, 7), { w: 34, h: 36, group: 4, gap: 12, tint: (i) => (r === 0 ? (i > 2 ? C.dig : null) : i === 1 ? C.ana : null), tintOpacity: 0.18 });
      s += cells.svg;
    });
    [6, 5, 4, 3, 2, 1, 0].forEach((b, i) => (s += S.text(cells.cx[i], 122, String(b), { size: 12, anchor: 'middle', color: C.muted, raw: true })));
    s += S.text(cx0 - 16, 122, 'bit', { size: 12, anchor: 'end', color: C.muted });
    const xr = cells.x1 + 16;
    s += S.arrow(xr + 26, 150, xr + 2, 150, { color: C.dig, width: 1.8, head: 7 });
    s += S.text(xr + 32, 146, 'low nibble 0111 = 7:', { size: 12.5, weight: 600, color: C.dig }) + S.text(xr + 32, 162, 'the value of the digit', { size: 12.5, weight: 600, color: C.dig });
    s += S.path('M' + (xr + 2) + ',184 h9 v64 h-9', { color: C.ana, width: 1.6 });
    s += S.text(xr + 32, 213, 'only bit 5 differs:', { size: 12.5, weight: 600, color: C.ana }) + S.text(xr + 32, 229, 'small = capital + 32', { size: 12.5, weight: 600, color: C.ana });
    s += S.line(xr + 11, 216, xr + 26, 216, { color: C.ana, width: 1.6 });
    return s + S.close();
  }

  /* UTF-8: the 11 bits of é (U+00E9) dropped into the 2-byte pattern. */
  function utf8Fig() {
    const W = 700;
    const H = 212;
    const cw = 30;
    const x0 = 100;
    const xB2 = x0 + 8 * cw + 30;
    let s = S.open(W, H, 'The character é, code point U+00E9, in UTF-8. Its 11 bits 000 1110 1001 are split into 5 bits and 6 bits. The first byte is the marker 110 followed by the 5 bits 00011: 1100 0011 = 0xC3. The second byte is the marker 10 followed by the 6 bits 101001: 1010 1001 = 0xA9.');
    s += S.text(x0 - 14, 62, 'U+00E9', { size: 13.5, weight: 700, anchor: 'end' }) + S.text(x0 - 14, 79, '11 bits', { size: 12, anchor: 'end', color: C.muted });
    const t1 = F.cells(x0 + 3 * cw, 44, '00011'.split(''), { w: cw, h: 34, size: 16, tint: () => C.acc });
    const t2 = F.cells(xB2 + 2 * cw, 44, '101001'.split(''), { w: cw, h: 34, size: 16, tint: () => C.acc });
    s += t1.svg + t2.svg;
    s += F.note((t1.x0 + t1.x1) / 2, 34, 'upper 5 bits', { weight: 500 }) + F.note((t2.x0 + t2.x1) / 2, 34, 'lower 6 bits', { weight: 500 });
    s += S.text((t1.x1 + t2.x0) / 2, 67, 'split', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    [t1, t2].forEach((t) => (s += S.arrow((t.x0 + t.x1) / 2, 82, (t.x0 + t.x1) / 2, 114, { color: C.acc, width: 2 })));
    const mk = (x, bits, n) => F.cells(x, 120, bits.split(''), { w: cw, h: 34, size: 16, tint: (i) => (i < n ? null : C.acc), color: () => C.muted });
    const b1 = mk(x0, '11000011', 3);
    const b2 = mk(xB2, '10101001', 2);
    s += b1.svg + b2.svg;
    s += S.text(x0 - 14, 142, 'bytes', { size: 13.5, weight: 700, anchor: 'end' });
    s += S.bracket(x0 + 2, x0 + 3 * cw - 2, 160, { depth: 6 }) + S.bracket(xB2 + 2, xB2 + 2 * cw - 2, 160, { depth: 6 });
    s += S.text(x0 + 1.5 * cw, 182, 'marker 110:', { size: 12, weight: 600, anchor: 'middle', color: C.muted }) + S.text(x0 + 1.5 * cw, 197, 'first of 2 bytes', { size: 12, weight: 600, anchor: 'middle', color: C.muted });
    s += S.text(xB2 + cw, 182, 'marker 10:', { size: 12, weight: 600, anchor: 'middle', color: C.muted }) + S.text(xB2 + cw, 197, 'continuation', { size: 12, weight: 600, anchor: 'middle', color: C.muted });
    s += S.text(x0 + 5.5 * cw + 8, 190, '1100 0011 = 0xC3', { size: 14, weight: 700, mono: true, anchor: 'middle', raw: true });
    s += S.text(xB2 + 5 * cw, 190, '1010 1001 = 0xA9', { size: 14, weight: 700, mono: true, anchor: 'middle', raw: true });
    return s + S.close();
  }

  /* A seven-segment digit with its segment names, the digit 4 lit, and the segment byte DP g f e d c b a. */
  function segFig() {
    const W = 600;
    const H = 232;
    const L = 68;
    const T = 12;
    const gap = 2;
    const seg = (pts, on) => '<polygon points="' + pts.map((q) => q.join(',')).join(' ') + '" style="fill:' + (on ? C.acc : C.panel) + ';stroke:' + (on ? C.acc : C.line) + ';stroke-width:1.4"/>';
    const hseg = (x, y, on) => {
      const a = x + gap;
      const b = x + L - gap;
      return seg([[a, y], [a + T / 2, y - T / 2], [b - T / 2, y - T / 2], [b, y], [b - T / 2, y + T / 2], [a + T / 2, y + T / 2]], on);
    };
    const vseg = (x, y, on) => {
      const a = y + gap;
      const b = y + L - gap;
      return seg([[x, a], [x + T / 2, a + T / 2], [x + T / 2, b - T / 2], [x, b], [x - T / 2, b - T / 2], [x - T / 2, a + T / 2]], on);
    };
    const digit = (X, Y, lit, labels) => {
      const on = (k) => lit.includes(k);
      let d = hseg(X, Y, on('a')) + hseg(X, Y + L, on('g')) + hseg(X, Y + 2 * L, on('d'));
      d += vseg(X, Y, on('f')) + vseg(X + L, Y, on('b')) + vseg(X, Y + L, on('e')) + vseg(X + L, Y + L, on('c'));
      d += '<circle cx="' + (X + L + 16) + '" cy="' + (Y + 2 * L + 2) + '" r="5" style="fill:' + C.panel + ';stroke:' + C.line + ';stroke-width:1.4"/>';
      if (labels) {
        const o = { anchor: 'middle', size: 14, weight: 700, mono: true, raw: true };
        d += S.text(X + L / 2, Y - 11, 'a', o) + S.text(X + L + 19, Y + L / 2 + 5, 'b', o) + S.text(X + L + 19, Y + 1.5 * L + 5, 'c', o);
        d += S.text(X + L / 2, Y + 2 * L + 23, 'd', o) + S.text(X - 19, Y + 1.5 * L + 5, 'e', o) + S.text(X - 19, Y + L / 2 + 5, 'f', o);
        d += S.text(X + L / 2, Y + L - 11, 'g', o) + S.text(X + L + 34, Y + 2 * L + 7, 'DP', Object.assign({}, o, { size: 12 }));
      }
      return d;
    };
    let s = S.open(W, H, 'A seven-segment digit with segments a to g and the decimal point labeled, the digit 4 lit (segments b, c, f, g), and the segment byte DP g f e d c b a = 0110 0110 = 0x66; inverted for a common-anode display it is 1001 1001 = 0x99');
    s += digit(44, 36, [], true);
    s += digit(204, 36, ['b', 'c', 'f', 'g'], false);
    s += F.note(78, 222, 'segment names', { weight: 500 }) + F.note(238, 222, 'the digit 4', { weight: 500 });
    // the byte: bit 7 … bit 0 = DP g f e d c b a
    const names = ['DP', 'g', 'f', 'e', 'd', 'c', 'b', 'a'];
    const bx = 338;
    const cells = F.cells(bx, 78, '01100110'.split(''), { w: 30, h: 34, size: 16, tint: (i, v) => (v === '1' ? C.acc : null), tintOpacity: 0.2 });
    names.forEach((nm, i) => (s += S.text(cells.cx[i], 70, nm, { anchor: 'middle', size: 12.5, weight: 700, mono: true, color: C.muted, raw: true })));
    s += cells.svg;
    s += S.text(bx, 48, 'bit 7', { size: 12, color: C.muted }) + S.text(bx + 240, 48, 'bit 0', { anchor: 'end', size: 12, color: C.muted });
    s += S.text(bx + 120, 140, '0110 0110 = 0x66', { anchor: 'middle', size: 14, weight: 700, mono: true, raw: true });
    s += F.note(bx + 120, 158, 'active-high (common cathode)', { weight: 500, size: 12 });
    s += S.text(bx + 120, 190, 'inverted: 1001 1001 = 0x99', { anchor: 'middle', size: 13.5, weight: 600, mono: true, raw: true });
    s += F.note(bx + 120, 208, 'active-low (common anode)', { weight: 500, size: 12 });
    return s + S.close();
  }

  /* Hamming (7,4): the three overlapping parity groups and the syndrome of the damaged word from the "dig deeper" example. */
  function hammingFig() {
    const W = 720;
    const H = 318;
    const x0 = 214;
    const pitch = 52;
    const cw = 38;
    const cx = (p) => x0 + (p - 1) * pitch + cw / 2;
    const sent = [0, 1, 1, 0, 0, 1, 1];
    const got = [0, 1, 1, 0, 0, 0, 1];
    const role = ['p_1', 'p_2', 'd', 'p_4', 'd', 'd', 'd'];
    let s = S.open(W, H, 'A Hamming (7,4) code word. Positions 1, 2 and 4 hold check bits, positions 3, 5, 6 and 7 hold data. The word 0 1 1 0 0 1 1 is sent; position 6 flips and 0 1 1 0 0 0 1 is received. Check 1 covers positions 1, 3, 5, 7 and passes; check 2 covers 2, 3, 6, 7 and fails; check 4 covers 4, 5, 6, 7 and fails. The failed checks read 1 1 0 = 6, the damaged position.');
    const lab = (y, t, o) => S.text(x0 - 16, y, t, Object.assign({ size: 13, weight: 700, anchor: 'end' }, o || {}));
    s += lab(24, 'position', { color: C.muted, weight: 600 });
    for (let p = 1; p <= 7; p++) {
      s += S.text(cx(p), 24, String(p), { size: 14.5, weight: 700, anchor: 'middle', raw: true });
      s += S.text(cx(p), 41, p.toString(2).padStart(3, '0'), { size: 12, mono: true, anchor: 'middle', color: C.muted, raw: true });
      s += S.text(cx(p), 60, role[p - 1], { size: 14.5, anchor: 'middle', italic: true, color: role[p - 1] === 'd' ? C.ink : C.field });
      s += F.cells(cx(p) - cw / 2, 68, [String(sent[p - 1])], { w: cw, h: 34, tint: () => (role[p - 1] === 'd' ? null : C.field) }).svg;
      s += F.cells(cx(p) - cw / 2, 116, [String(got[p - 1])], { w: cw, h: 34, tint: () => (p === 6 ? C.bad : null), tintOpacity: 0.2 }).svg;
    }
    s += lab(41, 'in binary', { color: C.muted, weight: 600, size: 12 }) + lab(90, 'sent') + lab(138, 'received');
    s += S.text(cx(7) + cw / 2 + 14, 138, 'position 6 flipped', { size: 12.5, weight: 600, color: C.bad });
    // the three checks
    const groups = [[1, [1, 3, 5, 7]], [2, [2, 3, 6, 7]], [4, [4, 5, 6, 7]]];
    groups.forEach(([n, ps], r) => {
      const y = 186 + r * 34;
      const par = ps.reduce((a, p) => a ^ got[p - 1], 0);
      const col = par ? C.bad : C.good;
      s += lab(y + 4.5, 'check ' + n + ': positions ' + ps.join(', '), { weight: 600, size: 12.5 });
      s += S.line(cx(ps[0]), y, cx(ps[3]), y, { color: col, width: 2 });
      ps.forEach((p) => {
        s += S.circle(cx(p), y, 11, { color: col, width: 1.8, fill: C.bg });
        s += S.text(cx(p), y + 4.6, String(got[p - 1]), { size: 13, weight: 700, mono: true, anchor: 'middle', color: col, raw: true });
      });
      s += S.text(cx(7) + cw / 2 + 14, y + 4.5, par ? 'odd: fails → 1' : 'even: passes → 0', { size: 12.5, weight: 700, color: col });
    });
    s += F.note(x0 - 16, 164, 'count the 1s in each group', { anchor: 'end', weight: 500, size: 12 });
    s += S.text(W / 2, 302, 'failed checks, read 4 · 2 · 1:  1 1 0 = 6  →  flip position 6 back', { size: 13.5, weight: 700, anchor: 'middle', color: C.acc });
    return s + S.close();
  }

  EL.lesson({
    id: 'digital-codes',
    subcategory: 'numbers',
    title: 'BCD, Gray code and ASCII',
    summary: 'Binary is not the only way to give meaning to bits: BCD for decimal digits (and its +6 correction when adding), excess-3, Gray code for sensors and K-maps, ASCII and UTF-8 for text, and parity bits that catch transmission errors.',
    level: 'beginner',
    minutes: 40,
    objectives: [
      'Encode and decode decimal numbers in BCD and excess-3, and add BCD numbers using the +6 correction',
      'Convert between binary and Gray code with XOR, and explain why rotary encoders and Karnaugh maps use Gray order',
      'Find the ASCII code of a character and explain how UTF-8 extends ASCII to all of Unicode',
      'Add an even or odd parity bit, say which errors it detects, and describe the idea behind Hamming codes',
    ],
    references: [
      { book: 'brown', where: 'Chapter 1, section 1.5.3 ASCII Character Code; Chapter 3, section 3.7.3 Binary-Coded-Decimal Representation; Chapter 2, section 2.11 Minimization and Karnaugh Maps (Gray-code order of rows and columns)' },
      { book: 'mano', where: 'Chapter 1, sections 1-5 Decimal Codes, 1-6 Alphanumeric Codes (including the parity bit) and 1-7 Gray Codes' },
      { book: 'mano', where: 'Chapter 2, section 2-6 Exclusive-OR Operator and Gates (odd function, parity generation and checking)' },
      { book: 'maini', where: 'Chapter 2, sections 2.1 Binary Coded Decimal (8421, 4221 and 5421 BCD), 2.2 Excess-3 Code, 2.5 Seven-segment Display Code and 2.6 Error Detection and Correction Codes' },
    ],
    tags: ['BCD', 'binary-coded decimal', 'excess-3', 'Gray code', 'ASCII', 'Unicode', 'UTF-8', 'parity', 'Hamming code', 'codes'],
    blocks: [
      {
        type: 'text',
        md:
          'A string of bits means nothing by itself. `0100 0001` is the number 65 if you read it as plain [[Binary|binary]], the letter **A** if a terminal reads it as text, and the decimal digits **4 1** if a pocket calculator reads it as two decimal digits. A **code** is simply an agreement about which bit pattern stands for which symbol.\n\n' +
          'Plain binary is the best agreement for arithmetic, but it is not the best for everything. Seven-segment displays want **decimal digits**. A position sensor wants a code where a reading taken *during* a change is never wildly wrong. A keyboard wants **letters**. A radio link wants to know when a bit was **damaged** on the way. This lesson shows the codes that solve each of these problems — and how little logic they need.',
      },
      {
        type: 'figure',
        svg: oneByteFig(),
        caption: 'The same eight bits under three agreements. Nothing in the pattern says which one is meant: the reader has to know the code.',
      },
      { type: 'text', md: '## BCD: one nibble per decimal digit' },
      {
        type: 'text',
        md:
          'In **[[BCD|binary-coded decimal]]** (BCD) every decimal digit is written separately as a 4-bit [[Nibble|nibble]] with the weights 8, 4, 2, 1. The number 739 becomes three nibbles:\n\n' +
          '| decimal digit | 7 | 3 | 9 |\n|---|---|---|---|\n| BCD nibble | `0111` | `0011` | `1001` |\n\n' +
          'Compare that with plain binary: $739 = 1011100011_2$ needs only 10 bits, BCD needs 12. Four bits could count to 15, but BCD only uses the patterns 0000 to 1001 — the six patterns **1010 to 1111 are invalid** in BCD. That waste is the price for an easy conversion: to show a BCD number on displays you never need to divide by ten, you simply send each nibble to its own [[Seven-segment display|seven-segment decoder]].\n\n' +
          'You meet BCD in digital clocks and real-time-clock chips (which store seconds, minutes and hours as BCD), in meters with decimal displays, and in financial software, where amounts like 0.10 must be stored exactly — a value that plain binary fractions cannot represent.',
      },
      {
        type: 'table',
        caption: 'The ten decimal digits in BCD (8421) and in excess-3',
        head: ['Digit', 'BCD 8421', 'Excess-3', 'Digit', 'BCD 8421', 'Excess-3'],
        rows: [
          ['0', '`0000`', '`0011`', '5', '`0101`', '`1000`'],
          ['1', '`0001`', '`0100`', '6', '`0110`', '`1001`'],
          ['2', '`0010`', '`0101`', '7', '`0111`', '`1010`'],
          ['3', '`0011`', '`0110`', '8', '`1000`', '`1011`'],
          ['4', '`0100`', '`0111`', '9', '`1001`', '`1100`'],
        ],
      },
      {
        type: 'sim',
        id: 'code-explorer',
        params: { mode: 'codes', value: 73 },
        caption: 'One number, many codes. Move the slider and compare the plain binary, Gray, BCD, excess-3 and ASCII forms of the same value. Notice that BCD changes one nibble at a time as the decimal digits change, while binary changes in less obvious ways.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'How many of the 16 possible 4-bit patterns are **not** used as BCD digits?',
          answer: 6,
          tolerance: 0,
          calc: '2^4-10',
          explain: 'BCD uses 0000 … 1001 for the digits 0 … 9, so 16 − 10 = **6** patterns (1010 … 1111) are invalid.',
        },
      },
      { type: 'text', md: '## Adding in BCD: the +6 correction' },
      {
        type: 'text',
        md:
          'A BCD adder adds one digit at a time with an ordinary 4-bit binary adder. As long as the digit sum is 9 or less the result is already a valid BCD digit. When it is **10 or more**, the 4-bit result is wrong in one of two ways: it lands on one of the six invalid patterns (10 … 15), or it overflows past 15 and produces a carry out of the 4-bit adder (16 … 19).\n\n' +
          'Both problems have the same cure: **add 6** (`0110`). Adding 6 skips exactly the six unused patterns, so the lower four bits become the correct decimal digit and a carry of 1 goes to the next digit.',
      },
      {
        type: 'figure',
        svg: plus6Fig(),
        caption: 'Two decimal digits and a carry add up to at most 19. Sums 0 to 9 come out of the binary adder as valid BCD digits. Sums 10 to 19 come out as an invalid pattern or with a carry; adding 0110 turns every one of them into a carry of 1 and the right digit.',
      },
      {
        type: 'formula',
        tex: R`K = c_{4} + z_{3}\,z_{2} + z_{3}\,z_{1}`,
        caption: 'Add 0110 to the 4-bit digit sum (and send a carry to the next digit) whenever K = 1',
        where: [
          ['z_3 z_2 z_1 z_0', 'the 4-bit sum from the binary adder'],
          ['c_4', 'the carry out of the 4-bit binary adder (sum ≥ 16)'],
          ['z_3 z_2,\\; z_3 z_1', 'true for the invalid patterns 1100–1111 and 1010–1011'],
        ],
      },
      {
        type: 'example',
        title: 'Adding 58 + 67 in BCD',
        problem: 'Add the BCD numbers `0101 1000` (58) and `0110 0111` (67) and give the result in BCD.',
        steps: [
          'Units: 8 + 7 → `1000` + `0111` = `1111` (15). That is an invalid BCD pattern ($z_3 z_2 = 1$), so add 6: `1111` + `0110` = `1 0101`. Units digit **5**, carry 1.',
          'Tens: 5 + 6 + carry 1 → `0101` + `0110` + 1 = `1100` (12). Again invalid, so add 6: `1100` + `0110` = `1 0010`. Tens digit **2**, carry 1.',
          'Hundreds: only the carry is left → digit **1** = `0001`.',
          'Check in decimal: 58 + 67 = 125 ✓.',
        ],
        answer: '`0001 0010 0101` = 125',
      },
      {
        type: 'sim',
        id: 'code-explorer',
        params: { mode: 'bcd', X: 58, Y: 67 },
        caption: 'A two-digit BCD adder. Each digit stage adds in binary, checks “Z > 9?” and, if needed, adds 0110 and sends a carry to the next stage. Try sums that need no correction, one correction and two corrections.',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Excess-3: a code that complements itself',
        md: 'In **[[Excess-3 code|excess-3]]** each digit is stored as its value plus 3 (see the table above). Its useful property: inverting all four bits gives the code of $9 - d$, the *nines’ complement* that old decimal adders used for subtraction. For example 2 is `0101`; inverted, `1010` is the excess-3 code of 7 = 9 − 2. Excess-3 is mostly of historical interest today, but it shows that a well-chosen code can make a later operation almost free.',
      },
      { type: 'text', md: '## Weighted and self-complementing codes' },
      {
        type: 'text',
        md:
          'BCD is more precisely the **8421 code**: the four bits carry the weights 8, 4, 2 and 1, and a digit is the sum of the weights of its 1 bits. Any code that works like this is a [[Weighted code|weighted code]], and 8421 is not the only one. With the weights 2, 4, 2, 1 (the *2421* or Aiken code) or 5, 4, 2, 1 some digits could be written in two ways — in 2421 the digit 2 is `0010` or `1000` — so each code simply fixes one pattern per digit, as in the table. Excess-3 is **not** weighted: `0011` standing for 0 would need $w_1 + w_0 = 0$, and `0100` standing for 1 needs $w_2 = 1$; but then `0111` would be worth $1 + 0 = 1$, while in excess-3 it stands for 4.\n\n' +
          'A code is [[Self-complementing code|self-complementing]] when inverting all four bits of the digit $d$ gives the code of $9 - d$, its nines’ complement. Excess-3 has this property, and so has 2421: 3 = `0011` inverts to `1100` = 2 + 4 = 6. 8421 has not: 3 = `0011` inverts to `1100`, which is not a BCD digit at all.\n\n' +
          'For a weighted code there is a quick test. Inverting every bit turns a value $d$ into (sum of the weights) − $d$, so the weights must add up to **9**: 2 + 4 + 2 + 1 = 9 works, 8 + 4 + 2 + 1 = 15 and 5 + 4 + 2 + 1 = 12 cannot. (The sum is necessary, not sufficient: the patterns must also be chosen in complementary pairs, as 2421 does.)\n\n' +
          'Why did anyone care? Decimal machines subtracted by adding the nines’ complement of the subtrahend and an end-around carry — the decimal cousin of [one’s complement arithmetic](#lesson-signed-numbers). With a self-complementing code that complement costs nothing but one inverter per bit.',
      },
      {
        type: 'formula',
        tex: R`d = w_{3}\,b_{3} + w_{2}\,b_{2} + w_{1}\,b_{1} + w_{0}\,b_{0}`,
        caption: 'The value of a digit in a weighted code',
        where: [
          ['d', 'the decimal digit the 4-bit pattern stands for'],
          ['w_3 \\ldots w_0', 'the fixed weights of the four bit positions (8, 4, 2, 1 for BCD; 2, 4, 2, 1 for the 2421 code)'],
          ['b_3 \\ldots b_0', 'the bits of the pattern, 0 or 1'],
        ],
      },
      {
        type: 'figure',
        svg: selfCompFig(),
        caption: 'The digit 3 and its bitwise inverse. With the weights 2, 4, 2, 1 (sum 9) the inverse is worth 9 − 3 = 6; with 8, 4, 2, 1 (sum 15) it would be 15 − 3 = 12, which is not a digit.',
      },
      {
        type: 'table',
        caption: 'The ten decimal digits in three weighted codes and in excess-3. Self-complementing codes pair 0 with 9, 1 with 8, 2 with 7, 3 with 6 and 4 with 5: each pair is the bitwise inverse of the other.',
        head: ['Digit', '8421 (BCD)', '2421', '5421', 'Excess-3'],
        rows: [
          ['0', '`0000`', '`0000`', '`0000`', '`0011`'],
          ['1', '`0001`', '`0001`', '`0001`', '`0100`'],
          ['2', '`0010`', '`0010`', '`0010`', '`0101`'],
          ['3', '`0011`', '`0011`', '`0011`', '`0110`'],
          ['4', '`0100`', '`0100`', '`0100`', '`0111`'],
          ['5', '`0101`', '`1011`', '`1000`', '`1000`'],
          ['6', '`0110`', '`1100`', '`1001`', '`1001`'],
          ['7', '`0111`', '`1101`', '`1010`', '`1010`'],
          ['8', '`1000`', '`1110`', '`1011`', '`1011`'],
          ['9', '`1001`', '`1111`', '`1100`', '`1100`'],
          ['weighted?', 'yes (sum 15)', 'yes (sum 9)', 'yes (sum 12)', 'no'],
          ['self-complementing?', 'no', 'yes', 'no', 'yes'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'In the 2421 code the digit 1 is `0001`. Without looking at the table, use the self-complementing property to write the code of 8.',
          answer: ['1110', '0b1110'],
          placeholder: '4 bits',
          explain: '8 = 9 − 1, so its code is the bitwise inverse of the code of 1: `0001` → **`1110`**. Check with the weights: 2 + 4 + 2 + 0 = 8 ✓.',
        },
      },
      { type: 'text', md: '## Gray code: only one bit changes' },
      {
        type: 'text',
        md:
          'Picture a rotary knob with a disc inside. Light sensors read a 4-bit pattern printed on the disc, and the pattern tells you the knob position. With plain binary, turning from position 7 (`0111`) to 8 (`1000`) flips **all four bits** at once. No two sensors are mounted in exactly the same place, so for a brief moment some bits show the old value and some the new one — the reading may be `1111` (15) or `0000` (0), wildly wrong.\n\n' +
          'The **[[Gray code]]** orders the patterns so that neighboring values differ in **exactly one bit**, including the wrap-around from the last value back to 0. Then a reading taken during a change can only be the old position or the new one — never a value somewhere else.',
      },
      {
        type: 'figure',
        svg: grayFig(),
        caption: 'Counting 0 → 7 → 0 with 3 bits. The highlighted bits are those that change at each step. Binary changes up to 3 bits at once (3 → 4 and 7 → 0); Gray code always changes exactly one.',
      },
      {
        type: 'sim',
        id: 'gray-encoder',
        caption: 'Two encoder discs turn together under the same slightly crooked row of sensors. The binary disc produces false readings (red dots) at boundaries where several bits change; the Gray disc never does. Park the discs just before 7 → 8 and sweep slowly to see why.',
      },
      {
        type: 'text',
        md:
          'The code above is the *reflected* Gray code. You can build it for any number of bits by mirroring: write the $n$-bit list, write it again upside down underneath, then put a 0 in front of the top half and a 1 in front of the bottom half. Fortunately you never have to write out the list — a conversion takes one [[XOR gate|XOR]] per bit.',
      },
      {
        type: 'figure',
        svg: reflectFig(),
        caption: 'Reflecting the list and putting a new bit in front (blue) doubles its length. Across the mirror line only the new bit changes, and inside each half the old list already changed one bit at a time.',
      },
      {
        type: 'formula',
        tex: R`g_{n-1} = b_{n-1}, \qquad g_{i} = b_{i+1} \oplus b_{i}`,
        caption: 'Binary → Gray: keep the MSB, then XOR each pair of neighboring binary bits',
        where: [
          ['b_i', 'bit $i$ of the binary number ($i = 0$ is the least significant bit)'],
          ['g_i', 'bit $i$ of the Gray code'],
          ['\\oplus', 'exclusive OR: 1 when the two bits differ'],
        ],
      },
      {
        type: 'formula',
        tex: R`b_{n-1} = g_{n-1}, \qquad b_{i} = b_{i+1} \oplus g_{i}`,
        caption: 'Gray → binary: keep the MSB, then XOR each Gray bit with the binary bit you just found (work from left to right)',
        where: [
          ['b_{i+1}', 'the binary bit found in the previous step, one place to the left'],
          ['g_i', 'bit $i$ of the Gray code being converted'],
        ],
      },
      {
        type: 'example',
        title: 'Converting in both directions',
        problem: 'Convert the binary number 1011 to Gray code, and the Gray code 1101 back to binary.',
        steps: [
          'Binary → Gray, 1011: $g_3 = 1$, $g_2 = 1 \\oplus 0 = 1$, $g_1 = 0 \\oplus 1 = 1$, $g_0 = 1 \\oplus 1 = 0$ → **1110**.',
          'Gray → binary, 1101: $b_3 = 1$, $b_2 = b_3 \\oplus g_2 = 1 \\oplus 1 = 0$, $b_1 = b_2 \\oplus g_1 = 0 \\oplus 0 = 0$, $b_0 = b_1 \\oplus g_0 = 0 \\oplus 1 = 1$ → **1001**.',
          'Check the second one forward: 1001 → $g$ = 1, 1⊕0 = 1, 0⊕0 = 0, 0⊕1 = 1 → 1101 ✓.',
        ],
        answer: '1011₂ → Gray 1110; Gray 1101 → 1001₂ (= 9)',
        solved: {
          svg: grayConvFig(),
          caption: 'The two conversions of the example; each ⊕ is one XOR gate. To Gray code every XOR works on two binary bits side by side. Back to binary each XOR needs the binary bit just found (blue wires), so the result ripples from the left.',
        },
      },
      {
        type: 'text',
        md:
          'Where else Gray code appears:\n\n' +
          '* **[[Karnaugh map|Karnaugh maps]]** label their rows and columns 00, 01, 11, 10 — the 2-bit Gray code — so that neighboring cells differ in one variable and can be grouped.\n' +
          '* **Counters read by a different clock.** When one part of a chip counts and another part, running on an unrelated clock, reads the count (for example the read and write pointers of a FIFO buffer between two clock domains), the count is kept in Gray code. A sample taken while the counter changes is then off by at most one step instead of being garbage.\n' +
          '* **Low-power counters and address buses**, because fewer bits switch per step and every switching bit costs energy.\n\n' +
          'Gray code is useless for arithmetic, though: to add or compare values you convert back to binary first.',
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'What is the Gray code of the binary number 0110?',
          answer: ['0101', '0b0101'],
          placeholder: 'e.g. 0011',
          explain: 'Keep the MSB 0, then XOR neighbors: 0⊕1 = 1, 1⊕1 = 0, 1⊕0 = 1 → **0101**.',
        },
      },
      { type: 'text', md: '## Text: ASCII and Unicode' },
      {
        type: 'text',
        md:
          '**[[ASCII]]** (American Standard Code for Information Interchange) assigns a 7-bit code, 0 to 127, to the characters of an English keyboard. The layout is cleverer than it first looks:\n\n' +
          '* Codes 0–31 and 127 are **control characters** that do not print: line feed (LF, 10), carriage return (CR, 13), tab (9), escape (27).\n' +
          '* The digits `0` … `9` are `0x30` … `0x39`. The low nibble is the digit itself, so converting a received digit character to its value is just “keep the low four bits”.\n' +
          '* Capital letters start at `A` = `0x41`, small letters at `a` = `0x61`. Upper and lower case differ only in **bit 5** (value 32), so changing case is a single bit flip.\n\n' +
          'Because computers store 8-bit bytes, an ASCII character usually sits in a byte with the top bit 0 — or, in older serial links, with a parity bit in that position (see below).',
      },
      {
        type: 'figure',
        svg: asciiFig(),
        caption: 'The layout of ASCII. Digits, capitals and small letters each form one block; a digit character carries its value in the low nibble, and a capital and its small letter differ only in bit 5.',
      },
      {
        type: 'table',
        caption: 'Some ASCII codes',
        head: ['Character', 'Decimal', 'Hex', 'Binary (7 bits)'],
        rows: [
          ['space', '32', '`0x20`', '`010 0000`'],
          ['`0`', '48', '`0x30`', '`011 0000`'],
          ['`7`', '55', '`0x37`', '`011 0111`'],
          ['`A`', '65', '`0x41`', '`100 0001`'],
          ['`Z`', '90', '`0x5A`', '`101 1010`'],
          ['`a`', '97', '`0x61`', '`110 0001`'],
          ['line feed (LF)', '10', '`0x0A`', '`000 1010`'],
        ],
      },
      {
        type: 'text',
        md:
          '128 codes are not enough for the world’s scripts. **[[Unicode]]** gives every character — Latin, Greek, Chinese, mathematical symbols, emoji — a number called a *code point*, written like U+20AC (the euro sign). More than a million code points are possible.\n\n' +
          'Code points still have to be turned into bytes. The encoding used almost everywhere today, **UTF-8**, does it with a variable number of bytes. Its key trick is that the first 128 code points — exactly ASCII — are stored as the same single byte, so every ASCII file is automatically valid UTF-8. Larger code points use 2, 3 or 4 bytes, and the leading bits of each byte tell a receiver where a character starts:',
      },
      {
        type: 'table',
        caption: 'How UTF-8 packs a code point into bytes (x = bits of the code point)',
        head: ['Code points', 'Bytes', 'Bit pattern', 'Examples'],
        rows: [
          ['U+0000 … U+007F', '1', '`0xxxxxxx`', 'ASCII: A, 7, space'],
          ['U+0080 … U+07FF', '2', '`110xxxxx 10xxxxxx`', 'é, ß, Ω, Cyrillic'],
          ['U+0800 … U+FFFF', '3', '`1110xxxx 10xxxxxx 10xxxxxx`', '€, most Chinese characters'],
          ['U+10000 … U+10FFFF', '4', '`11110xxx 10xxxxxx 10xxxxxx 10xxxxxx`', 'emoji, rare scripts'],
        ],
      },
      {
        type: 'figure',
        svg: utf8Fig(),
        caption: 'The 2-byte row of the table at work for é (U+00E9). The gray bits are the fixed markers that tell a receiver where a character starts; the blue bits are the code point itself.',
      },
      {
        type: 'reveal',
        title: 'Worked example: the euro sign in UTF-8',
        md:
          'The euro sign is U+20AC = `0010 0000 1010 1100` (16 bits), which falls in the 3-byte range. Split the bits 4 + 6 + 6 and fill the pattern:\n\n' +
          '* `1110` + `0010` → `1110 0010` = `0xE2`\n' +
          '* `10` + `000010` → `1000 0010` = `0x82`\n' +
          '* `10` + `101100` → `1010 1100` = `0xAC`\n\n' +
          'So “€” is stored as the three bytes `E2 82 AC`. A program that wrongly assumes one byte per character would show three strange symbols instead — a familiar sight on badly configured web pages.',
      },
      { type: 'text', md: '## The seven-segment code' },
      {
        type: 'text',
        md:
          'A [[Seven-segment display|seven-segment display]] shows a digit by lighting some of its seven bars, named **a** to **g** clockwise from the top with **g** in the middle (figure). Seen from the logic side it is just one more code: every digit becomes a 7-bit word with one bit per segment, usually stored as a byte together with the decimal point. Software that drives a display directly keeps a ten-entry table of these bytes; hardware uses a BCD-to-seven-segment decoder, worked out segment by segment in [Decoders, encoders and seven-segment displays](#lesson-decoders-encoders).\n\n' +
          'As a code it has odd properties. Only 10 of the 128 patterns are needed for the digits (a few more for the hex letters A–F), it is not weighted, and neighboring digits often differ in several bits. Which level lights a segment depends on the display: with a common cathode a 1 lights it (active-high), with a common anode a 0 does, so every bit of the byte is inverted. Some decoders also draw 6, 7 and 9 with or without an extra “tail” segment, so check the datasheet. How the LEDs and LCDs themselves are built and multiplexed is the subject of [LED, seven-segment and LCD displays](#lesson-displays).\n\n' +
          'Seen with the eyes of the next section, the code is fragile: 8 and 0 differ only in segment **g**, so one dead segment silently turns 8 into 0 — the [[Hamming distance]] between those two code words is just 1.',
      },
      {
        type: 'figure',
        svg: segFig(),
        caption: 'Segment names and the byte for the digit 4. With the bit order DP g f e d c b a, an active-high display needs 0x66; a common-anode display needs the inverse, 0x99.',
      },
      {
        type: 'table',
        caption: 'The seven-segment code as bytes (bit 7 … bit 0 = DP g f e d c b a, decimal point off)',
        head: ['Digit', 'Segments lit', 'Active-high (common cathode)', 'Active-low (common anode)'],
        rows: [
          ['0', 'a b c d e f', '`0x3F`', '`0xC0`'],
          ['1', 'b c', '`0x06`', '`0xF9`'],
          ['2', 'a b d e g', '`0x5B`', '`0xA4`'],
          ['3', 'a b c d g', '`0x4F`', '`0xB0`'],
          ['4', 'b c f g', '`0x66`', '`0x99`'],
          ['5', 'a c d f g', '`0x6D`', '`0x92`'],
          ['6', 'a c d e f g', '`0x7D`', '`0x82`'],
          ['7', 'a b c', '`0x07`', '`0xF8`'],
          ['8', 'a b c d e f g', '`0x7F`', '`0x80`'],
          ['9', 'a b c d f g', '`0x6F`', '`0x90`'],
        ],
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'A common-anode display is wired DP g f e d c b a to an 8-bit port. Which byte (in hex) makes it show **7** with the decimal point off? Segments a, b and c must be 0, everything else 1.',
          answer: ['F8', '0xF8', 'f8', '0xf8', 'F8h'],
          placeholder: 'hex',
          calc: { base: 'bin', value: '11111000', to: 'hex', label: 'DP g f e d = 1 1 1 1 1 (off), c b a = 0 0 0 (lit): enter the eight bits after 0B and read HEX under the result' },
          explain: 'Active-low: lit segments a, b, c are 0, the rest (and DP) are 1: `1111 1000` = **0xF8** — the inverse of the common-cathode byte 0x07.',
        },
      },
      { type: 'text', md: '## Parity: catching a flipped bit' },
      {
        type: 'text',
        md:
          'Electrical noise, a scratch on a disc or a weak radio signal can turn a 1 into a 0. The cheapest way to notice is a **[[Parity bit|parity bit]]**: one extra bit chosen so that the total number of 1s in the word is **even** ([[Even parity|even parity]]) or **odd** ([[Odd parity|odd parity]]). Sender and receiver agree on which.\n\n' +
          'The receiver counts the 1s again. If one bit was flipped on the way, the count is off by one and the parity is wrong: **error detected**. The parity bit of a word is just the XOR of all its bits — a chain or tree of XOR gates, built in [NAND/NOR logic and XOR circuits](#lesson-universal-gates).',
      },
      {
        type: 'formula',
        tex: R`P_{even} = d_{6} \oplus d_{5} \oplus \cdots \oplus d_{0}, \qquad P_{odd} = \overline{P_{even}}`,
        caption: 'Parity bit for a 7-bit word: XOR of all data bits',
        where: [
          ['d_6 \\ldots d_0', 'the data bits'],
          ['P_{even}', 'makes the number of 1s in data + parity even'],
        ],
      },
      {
        type: 'example',
        title: 'Parity for the letter K',
        problem: 'The ASCII code of `K` is `0x4B`. Find the even and the odd parity bit, and say what a receiver using even parity concludes if it receives `1100 1011`.',
        steps: [
          '`0x4B` = `100 1011`: the 1s are at four positions, so the count is **4** (even).',
          'Even parity: the count is already even → $P = 0$; the 8-bit word sent is `0100 1011` (parity in front).',
          'Odd parity: one more 1 is needed → $P = 1$.',
          'Received `1100 1011`: now there are **five** 1s — odd, so the even-parity check fails: an error is detected (here the parity bit itself was flipped, but the receiver cannot tell which bit it was).',
        ],
        answer: 'Even parity bit 0, odd parity bit 1; the received word fails the even-parity check.',
      },
      {
        type: 'sim',
        id: 'code-explorer',
        params: { mode: 'codes', value: 75 },
        caption: 'Send a word with its parity bit through a noisy channel. Flip one bit in transit: the receiver detects it. Flip two bits: the count of 1s is even again and the damaged word is accepted as correct. Here the parity bit is sent after the data bits, in the worked example it stood in front: the position is only a convention, and the check counts the same 1s either way.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'What parity cannot do',
        md: 'A single parity bit detects any **odd** number of flipped bits, but two flipped bits cancel each other and pass unnoticed. It also cannot say **which** bit is wrong, so it cannot correct anything — the receiver can only ask for the data again. Where errors come in bursts (scratches, lightning, radio fading), systems use stronger checks such as CRCs.',
      },
      {
        type: 'text',
        md:
          '### A glimpse of Hamming codes\n\n' +
          'Richard Hamming’s idea was to use **several** parity bits, each covering a different, overlapping group of positions. When one bit flips, some checks fail and others pass, and the *pattern* of failed checks — the **syndrome** — is the binary number of the damaged position. The receiver flips that bit back: the code **corrects** single errors. The classic [[Hamming code]] (7,4) protects 4 data bits with 3 check bits; computer memory with ECC uses larger versions of the same idea. Hamming distance, SEC-DED memory, checksums and CRCs are worked out in full in [Error-detecting and error-correcting codes](#lesson-error-correcting-codes).',
      },
      {
        type: 'figure',
        svg: hammingFig(),
        caption: 'A Hamming (7,4) word with one damaged bit. Every position belongs to its own combination of the three groups, so the pattern of failed checks names the damaged position: here checks 4 and 2 fail and check 1 passes, 110 = 6. The box below goes through the same word step by step.',
      },
      {
        type: 'reveal',
        title: 'Dig deeper: a Hamming (7,4) word, damaged and repaired',
        md:
          'Number the seven positions 1 to 7. The check bits sit at the powers of two (positions 1, 2 and 4), the data bits at 3, 5, 6 and 7. Check bit $p_1$ covers positions 1, 3, 5, 7 (all positions whose number has bit 0 set), $p_2$ covers 2, 3, 6, 7, and $p_4$ covers 4, 5, 6, 7 — each with even parity.\n\n' +
          '* Data 1, 0, 1, 1 in positions 3, 5, 6, 7. Then $p_1 = 1 \\oplus 0 \\oplus 1 = 0$, $p_2 = 1 \\oplus 1 \\oplus 1 = 1$, $p_4 = 0 \\oplus 1 \\oplus 1 = 0$.\n' +
          '* Code word, positions 1 → 7: `0 1 1 0 0 1 1`.\n' +
          '* Suppose position 6 flips: the receiver gets `0 1 1 0 0 0 1`.\n' +
          '* Recompute the three checks: group 1 (1, 3, 5, 7) = 0 ⊕ 1 ⊕ 0 ⊕ 1 = 0 ✓; group 2 (2, 3, 6, 7) = 1 ⊕ 1 ⊕ 0 ⊕ 1 = **1** ✗; group 4 (4, 5, 6, 7) = 0 ⊕ 0 ⊕ 0 ⊕ 1 = **1** ✗.\n' +
          '* Reading the failed checks as a binary number $c_4 c_2 c_1$ = 110 = **6** points straight at the damaged position. Flip it back and the data is repaired.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A link uses odd parity. Which received 8-bit word (data + parity) shows that an error has occurred?',
          choices: ['`1011 0111`', '`1000 0000`', '`0111 0011`', '`1111 1110`'],
          answer: 0,
          explain: 'With odd parity every correct word contains an odd number of 1s. `1011 0111` contains **six** 1s — even, so the check fails. The others contain 1, 5 and 7 ones.',
        },
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistakes',
        md:
          '* **Reading BCD as binary.** `0001 0010` is the BCD number 12, not 18. Always say which code a pattern is written in.\n' +
          '* **Skipping the +6 after a carry.** 9 + 8 gives `1 0001`: the low four bits look like a valid digit, but the carry out of the 4-bit adder means the sum was 17, so 6 must still be added (digit 7, carry 1).\n' +
          '* **Gray → binary with the wrong neighbor.** Each new binary bit is the XOR of the Gray bit with the **binary** bit just found, not with the Gray bit beside it: Gray `1101` is binary `1001`, not `1011`.\n' +
          '* **Leaving the parity bit out of the count.** The receiver counts the 1s of the whole word, data **and** parity bit.',
      },
      {
        type: 'keypoints',
        items: [
          'A code is an agreement between bit patterns and symbols; binary is only one such agreement.',
          'BCD stores each decimal digit in its own nibble (0000–1001); six patterns are unused. When a BCD digit sum exceeds 9, add 0110 and carry 1.',
          'Excess-3 stores digit + 3; inverting its bits gives the nines’ complement.',
          R`Gray code changes exactly one bit between neighbors. Binary → Gray: $g_i = b_{i+1} \oplus b_i$; Gray → binary: $b_i = b_{i+1} \oplus g_i$, starting from the MSB.`,
          'Gray code is used in rotary encoders, in the row and column labels of Karnaugh maps and for counters read across clock domains.',
          'ASCII is a 7-bit text code (A = 0x41, a = 0x61, 0 = 0x30); UTF-8 encodes all of Unicode in 1–4 bytes and keeps ASCII unchanged.',
          'An even or odd parity bit (the XOR of the data bits) detects any single-bit error but not two; Hamming codes use several overlapping parity bits to locate and correct a single error.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which bit pattern is the decimal number 47 in BCD?',
        choices: ['`0100 0111`', '`0010 1111`', '`0111 0100`', '`0100 1010`'],
        answer: 0,
        explain: 'Each digit gets its own nibble: 4 → `0100`, 7 → `0111`. `0010 1111` is 47 in plain binary.',
      },
      {
        type: 'numeric',
        q: 'Which decimal number does the BCD pattern `1001 0110 0011` represent?',
        answer: 963,
        tolerance: 0,
        calc: { expr: '9*100+6*10+3', label: 'Read each nibble as one decimal digit: 1001 = 9, 0110 = 6, 0011 = 3' },
        explain: 'Read one nibble at a time: `1001` = 9, `0110` = 6, `0011` = 3 → **963**.',
      },
      {
        type: 'tf',
        q: '`1100` is a valid BCD digit.',
        answer: false,
        explain: '`1100` is 12. BCD digits only go up to `1001` (9); the patterns 1010 to 1111 are invalid.',
      },
      {
        type: 'mcq',
        q: 'A BCD adder adds the digits 6 and 7 and the 4-bit binary adder outputs `1101`. What happens next?',
        choices: ['Add `0110`, which gives digit `0011` and a carry of 1', 'Nothing — `1101` is the correct digit', 'Subtract `0110`', 'Add `0011`, as in excess-3'],
        answer: 0,
        explain: '`1101` (13) is above 9, so the correction adds 6: `1101` + `0110` = `1 0011` → digit 3 with a carry: 6 + 7 = **13** ✓.',
      },
      {
        type: 'text',
        q: 'Convert the binary number `1100` to Gray code.',
        answer: ['1010', '0b1010'],
        placeholder: '4 bits',
        explain: 'Keep the MSB 1, then XOR neighbors: 1⊕1 = 0, 1⊕0 = 1, 0⊕0 = 0 → **1010**.',
      },
      {
        type: 'multi',
        q: 'Where is Gray code a good choice? Select all that apply.',
        choices: [
          'The track pattern of an absolute rotary encoder',
          'Row and column labels of a Karnaugh map',
          'A counter whose value is sampled by logic running on another clock',
          'The operands of a binary adder',
        ],
        answer: [0, 1, 2],
        explain: 'In all three, one bit changing per step is what matters. Gray code is unsuitable for arithmetic: an adder needs plain binary.',
      },
      {
        type: 'match',
        q: 'Match each character with its ASCII code.',
        pairs: [
          ['`A`', '`0x41`'],
          ['`a`', '`0x61`'],
          ['`0`', '`0x30`'],
          ['space', '`0x20`'],
        ],
        explain: 'Digits start at 0x30, capitals at 0x41 and small letters at 0x61; capitals and small letters differ by 0x20 (bit 5).',
      },
      {
        type: 'mcq',
        q: 'What is the **even** parity bit for the 7-bit word `111 0101`?',
        choices: ['1', '0'],
        fixedOrder: true,
        answer: 0,
        explain: 'The word contains five 1s. Even parity needs an even total, so the parity bit must be **1** (5 + 1 = 6).',
      },
      {
        type: 'tf',
        q: 'A single parity bit can detect that two bits of a word were flipped.',
        answer: false,
        explain: 'Two flips change the count of 1s by 0 or ±2, so the parity is unchanged and the error goes unnoticed. Parity detects any **odd** number of errors.',
      },
      { type: 'gen', exercise: 'bcd-addition' },
      {
        type: 'mcq',
        q: 'Which of these weighted codes can be self-complementing?',
        choices: ['2421', '8421', '5421', '7421'],
        answer: 0,
        explain: 'Inverting every bit of a weighted code turns $d$ into (sum of weights) − $d$, so the weights must add up to 9. Only **2421** does (2 + 4 + 2 + 1 = 9); 8421 sums to 15, 5421 to 12 and 7421 to 14.',
      },
    ],
  });
})();
