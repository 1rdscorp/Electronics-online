/* Digital → numbers — lesson: Fixed-point and floating-point numbers */
(function () {
  'use strict';
  const R = String.raw;
  const A = EL.arithKit;
  const F = A.fig;
  const S = F.S;
  const C = F.COL;
  const mn = A.minus;

  /* Figure: the place values of 101.011₂ on both sides of the binary point. */
  function placeSvg() {
    const W = 640, H = 208;
    let s = S.open(W, H, 'The binary number 101.011 with the weight of each digit: 4, 2 and 1 to the left of the binary point, one half, one quarter and one eighth to the right. The digits that are 1 add up to 4 + 1 + 0.25 + 0.125 = 5.375.');
    const bits = [1, 0, 1, 0, 1, 1], exps = [2, 1, 0, -1, -2, -3];
    const cw = 60, ch = 44, y = 58;
    const X = (k) => 142 + k * 64 + (k > 2 ? 50 : 0);
    s += F.note(X(0) - 14, 27, 'weight', { anchor: 'end', weight: 600 }) + F.note(X(0) - 14, 46, 'in decimal', { anchor: 'end', weight: 600 });
    const terms = [];
    bits.forEach((b, k) => {
      const cx = X(k) + cw / 2, wgt = 2 ** exps[k];
      s += F.pow(cx, 28, '2', mn(String(exps[k])), { size: 14, anchor: 'middle', color: S.MUTED });
      s += S.text(cx, 46, String(wgt), { size: 12.5, weight: 600, anchor: 'middle', color: S.MUTED, raw: true });
      s += F.cell(X(k), y, cw, ch, String(b), { size: 24, weight: 700, mono: true, color: b ? S.INK : S.MUTED, stroke: b ? C.dig : undefined, sw: b ? 2 : 1.4 });
      if (b) {
        s += S.arrow(cx, y + ch + 4, cx, y + ch + 26, { color: C.dig, width: 1.8 });
        s += S.text(cx, y + ch + 44, String(wgt), { size: 14, weight: 700, anchor: 'middle', color: C.dig, raw: true });
        terms.push(String(wgt));
      }
    });
    // the binary point
    const xp = X(2) + cw + 27;
    s += S.circle(xp, y + ch - 5, 4.5, { fill: 'var(--c-analog)', color: 'var(--c-analog)', width: 1 });
    s += S.line(xp, 52, xp, y + ch - 13, { color: 'var(--c-analog)', width: 1.6 });
    s += S.text(xp, 28, 'binary', { size: 12.5, weight: 700, anchor: 'middle', color: 'var(--c-analog)' }) + S.text(xp, 44, 'point', { size: 12.5, weight: 700, anchor: 'middle', color: 'var(--c-analog)' });
    s += S.text(W / 2, H - 14, '101.011_2 = ' + terms.join(' + ') + ' = 5.375', { size: 15, weight: 700, anchor: 'middle' });
    return s + S.close();
  }

  /* Solved drawing: repeated doubling of 0.6875 (ends) and of 0.1 (the fraction 0.2 comes back, so it never ends). */
  function doublingSvg() {
    const W = 760, H = 306;
    let s = S.open(W, H, 'Repeated doubling. Left: 0.6875 gives the bits 1, 0, 1, 1 and then nothing is left. Right: 0.1 gives 0.2, 0.4, 0.8, 0.6 and then 0.2 again, a loop that produces the bits 0, 0, 1, 1 forever.');
    // left: 0.6875 step by step
    s += F.title(20, 24, '0.6875: nothing is left after four steps');
    let f = 0.6875;
    const bitsL = [];
    for (let k = 0; k < 4; k++) {
      const y = 44 + k * 40;
      const d = f * 2, b = Math.floor(d), rest = d - b;
      s += S.text(86, y + 19, String(f), { size: 14, weight: 600, anchor: 'end', mono: true, raw: true });
      s += F.note(94, y + 19, '× 2 =', { size: 13 });
      s += F.cell(140, y, 26, 28, String(b), { size: 16, weight: 700, mono: true, color: C.dig, stroke: C.dig, sw: 2 });
      s += S.text(170, y + 19, rest ? String(rest).slice(1) : '.0', { size: 14, weight: 600, mono: true, raw: true });
      s += F.note(228, y + 19, rest ? 'keep ' + rest : 'stop', { size: 13, weight: rest ? 500 : 700 });
      bitsL.push(b);
      f = rest;
    }
    s += S.text(20, 232, 'Read the boxed digits downward:', { size: 13, weight: 600, color: S.MUTED });
    s += S.text(20, 256, '0.6875 = 0.' + bitsL.join('') + '_2', { size: 15, weight: 700, mono: true });
    s += S.line(372, 14, 372, H - 14, { color: 'var(--c-line)', width: 1.2 });
    // right: 0.1 runs into a loop
    s += F.title(396, 24, '0.1: the fraction 0.2 comes back');
    const nodes = { '0.1': [430, 84], '0.2': [540, 84], '0.4': [690, 84], '0.8': [690, 176], '0.6': [540, 176] };
    const nw = 54, nh = 30;
    const hops = [['0.1', '0.2'], ['0.2', '0.4'], ['0.4', '0.8'], ['0.8', '0.6'], ['0.6', '0.2']];
    hops.forEach(([a, b]) => {
      const p = nodes[a], q = nodes[b];
      const bit = Math.floor(Number(a) * 2 + 1e-9);
      const col = bit ? 'var(--c-analog)' : C.dig;
      const horiz = p[1] === q[1], dir = horiz ? Math.sign(q[0] - p[0]) : Math.sign(q[1] - p[1]);
      if (horiz) s += S.arrow(p[0] + dir * (nw / 2 + 3), p[1], q[0] - dir * (nw / 2 + 3), q[1], { color: col, width: 2 });
      else s += S.arrow(p[0], p[1] + dir * (nh / 2 + 3), q[0], q[1] - dir * (nh / 2 + 3), { color: col, width: 2 });
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      const lab = 'bit ' + bit;
      if (horiz) s += S.text(mx, my + (p[1] < 130 ? -9 : 20), lab, { size: 13, weight: 700, anchor: 'middle', color: col });
      else s += S.text(mx + (dir > 0 ? 9 : -9), my + 4.5, lab, { size: 13, weight: 700, anchor: dir > 0 ? 'start' : 'end', color: col });
    });
    Object.keys(nodes).forEach((k) => {
      const [x, y] = nodes[k];
      s += F.cell(x - nw / 2, y - nh / 2, nw, nh, k, { size: 14, weight: 700, mono: true, stroke: k === '0.2' ? 'var(--c-analog)' : undefined, sw: k === '0.2' ? 2.2 : 1.4 });
    });
    s += F.note(396, 126, 'start') + S.arrow(430, 116, 430, 102, { color: S.MUTED, width: 1.6, head: 7 });
    s += F.note(615, 134, '0.8 × 2 = 1.6', { anchor: 'middle', size: 12 }) + F.note(615, 150, '0.6 × 2 = 1.2', { anchor: 'middle', size: 12 });
    // the bits that come out
    const grp = ['0', '0011', '0011', '0011'];
    let x = 470;
    s += S.text(396, 256, '0.1 = 0.', { size: 15, weight: 700, mono: true, raw: true });
    grp.forEach((g, k) => {
      const w = g.length * 9.1;
      s += S.text(x, 256, g, { size: 15, weight: 700, mono: true, raw: true, color: k ? 'var(--c-analog)' : S.INK });
      if (k) s += S.bracket(x, x + w, 262, { color: 'var(--c-analog)', depth: 5 });
      x += w + 9;
    });
    s += S.text(x, 256, '…_2', { size: 15, weight: 700, mono: true });
    s += F.note(396, 232, 'One trip around the loop gives 0011, again and again:', { size: 13, weight: 600 });
    s += F.note(396, 288, 'the loop never stops, so no finite number of bits is exact');
    return s + S.close();
  }

  /* Figure: the bits of a Q4.4 word with their weights, read as weights and as a scaled integer. */
  function qformatSvg() {
    const W = 720, H = 256;
    const bits = [1, 0, 1, 0, 0, 1, 0, 0], m = 4, n = 4;
    const u = parseInt(bits.join(''), 2), q = u - 256, val = A.fixedValue(u, m, n, true);
    let s = S.open(W, H, 'An 8-bit word read as Q4.4: four integer bits, of which the first is the sign bit with weight minus 8, then the binary point, then four fraction bits with weights one half down to one sixteenth. The pattern 1010.0100 is minus 8 plus 2 plus 0.25, which is minus 5.75; as an integer it is minus 92, and minus 92 divided by 16 is also minus 5.75.');
    const cw = 52, ch = 44, y = 62, x0 = 182;
    const X = (k) => x0 + k * cw + (k >= m ? 28 : 0);
    s += F.note(x0 - 14, 30, 'weight', { anchor: 'end', weight: 600 }) + F.note(x0 - 14, 50, 'in decimal', { anchor: 'end', weight: 600 });
    const terms = [];
    bits.forEach((b, k) => {
      const e = m - 1 - k, wgt = (k === 0 ? -1 : 1) * 2 ** e;
      const col = k === 0 ? C.sign : S.MUTED;
      s += F.pow(X(k) + cw / 2, 31, (k === 0 ? '−' : '') + '2', mn(String(e)), { size: 14, anchor: 'middle', color: col });
      s += S.text(X(k) + cw / 2, 50, mn(String(wgt)), { size: 12, weight: 600, anchor: 'middle', color: col, raw: true });
      s += F.cell(X(k), y, cw, ch, String(b), { size: 22, weight: 700, mono: true, color: b ? S.INK : S.MUTED, stroke: k === 0 ? C.sign : b ? C.dig : undefined, sw: b || k === 0 ? 2 : 1.4 });
      if (b) terms.push(mn(String(wgt)));
    });
    const xp = X(m - 1) + cw + 14;
    s += S.circle(xp, y + ch - 5, 4.5, { fill: 'var(--c-analog)', color: 'var(--c-analog)', width: 1 });
    s += S.bracket(X(0), X(m - 1) + cw, y + ch + 8, {}) + S.bracket(X(m), X(m + n - 1) + cw, y + ch + 8, {});
    const xi = X(0) + (m * cw) / 2, xf = X(m) + (n * cw) / 2;
    s += S.text(xi, y + ch + 32, 'm = 4 integer bits', { size: 13, weight: 700, anchor: 'middle' }) + F.note(xi, y + ch + 49, 'the first one is the sign bit', { anchor: 'middle', color: C.sign });
    s += S.text(xf, y + ch + 32, 'n = 4 fraction bits', { size: 13, weight: 700, anchor: 'middle' });
    s += F.pow(xf, y + ch + 49, 'resolution 2', '−4', { size: 12.5, weight: 500, anchor: 'middle', color: S.MUTED, after: ' = ' + 2 ** -n });
    s += S.text(xp, y + ch + 32, 'point', { size: 12, weight: 700, anchor: 'middle', color: 'var(--c-analog)' });
    // the two readings
    s += F.note(x0 - 14, 206, 'as weights', { anchor: 'end', weight: 600 });
    s += S.text(x0, 206, terms.join(' + ').replace(/\+ −/g, '− ') + ' = ' + mn(String(val)), { size: 14.5, weight: 700, raw: true });
    s += F.note(x0 - 14, 234, 'as an integer', { anchor: 'end', weight: 600 });
    s += F.pow(x0, 234, 'q = ' + mn(String(q)) + ',  x = q × 2', '−4', { size: 14.5, weight: 700, after: ' = ' + mn(String(q)) + ' / 16 = ' + mn(String(val)) });
    return s + S.close();
  }

  /* Figure: every value of Q4.4 on a number line drawn to scale, with the stretch from 2 to 3 enlarged. */
  function rangeSvg() {
    const W = 760, H = 250;
    const m = 4, n = 4, lo = -(2 ** (m - 1)), hi = 2 ** (m - 1) - 2 ** -n, d = 2 ** -n;
    let s = S.open(W, H, 'All 256 values of the Q4.4 format on a number line from minus 8 to 8, drawn to scale. The smallest is minus 8 and the largest is 7.9375, one step below 8. An enlarged piece from 2 to 3 shows sixteen equal steps of 0.0625.');
    const y = 84, ticks = [];
    for (let k = 0; k < 256; k++) ticks.push({ v: lo + k * d, len: 5, color: C.dig, width: 1 });
    for (let v = -8; v <= 8; v++) ticks.push({ v, len: 10, width: 1.6, label: v % 2 === 0 ? mn(String(v)) : null, dy: 15 });
    const NL = F.numline({ x0: 44, x1: 716, y, v0: -8, v1: 8, ticks });
    s += NL.svg;
    s += S.circle(NL.X(lo), y, 5, { fill: C.dig, color: C.dig, width: 1 }) + S.circle(NL.X(hi), y, 5, { fill: C.dig, color: C.dig, width: 1 });
    s += S.text(44, 26, 'smallest value: −8', { size: 13.5, weight: 700 }) + S.text(44, 45, '1000.0000', { size: 13, weight: 600, mono: true, color: S.MUTED, raw: true });
    s += S.text(716, 26, 'largest value: ' + hi, { size: 13.5, weight: 700, anchor: 'end' }) + S.text(716, 45, '0111.1111, one step below 8', { size: 13, weight: 600, mono: true, color: S.MUTED, anchor: 'end', raw: true });
    s += S.line(44, 52, 44, y - 12, { color: S.MUTED, width: 1.4 }) + S.line(NL.X(hi), 52, NL.X(hi), y - 12, { color: S.MUTED, width: 1.4 });
    // the enlarged piece
    const yz = 196, a = 2, b = 3;
    const zt = [];
    for (let k = 0; k <= 16; k++) zt.push({ v: a + k * d, len: k % 4 === 0 ? 9 : 6, color: k % 4 === 0 ? S.INK : C.dig, label: k % 4 === 0 ? String(a + k * d) : null });
    const Z = F.numline({ x0: 150, x1: 610, y: yz, v0: a, v1: b, ticks: zt });
    s += S.rect(NL.X(a), y - 13, NL.X(b) - NL.X(a), 26, { fill: 'none', color: 'var(--c-analog)', width: 2, rx: 3 });
    s += S.line(NL.X(a), y + 13, 150, yz - 12, { color: 'var(--c-analog)', width: 1.2, dash: '5 4' }) + S.line(NL.X(b), y + 13, 610, yz - 12, { color: 'var(--c-analog)', width: 1.2, dash: '5 4' });
    s += Z.svg;
    const xa = Z.X(2.5), xb = Z.X(2.5625);
    s += S.bracket(xa, xb, yz - 13, { up: true, color: 'var(--c-analog)', depth: 6, width: 2 });
    s += F.pow((xa + xb) / 2, yz - 27, 'one step: Δ = 2', '−4', { size: 13, weight: 700, anchor: 'middle', color: 'var(--c-analog)', after: ' = ' + d });
    s += F.note(626, yz - 6, '16 values') + F.note(626, yz + 11, 'in every unit');
    return s + S.close();
  }

  /* Solved drawing: 2.7 and −2.7 between their neighbors in Q4.4, rounded to nearest and truncated. */
  function roundSvg() {
    const W = 760, H = 232;
    let s = S.open(W, H, 'Two enlarged pieces of the Q4.4 number line. On the left, 2.7 lies between 2.6875 and 2.75: rounding to nearest and truncating both give 2.6875. On the right, minus 2.7 lies between minus 2.75 and minus 2.6875: rounding to nearest gives minus 2.6875, truncating gives minus 2.75, the value below.');
    const bin = (q) => (q & 255).toString(2).padStart(8, '0').replace(/^(....)/, '$1.');
    const panel = (x0, x, qs) => {
      const y = 120, d = 1 / 16;
      const near = A.fixed(x, 4, 4, true, 'nearest').q, tr = A.fixed(x, 4, 4, true, 'trunc').q;
      const NL = F.numline({ x0: x0 + 30, x1: x0 + 330, y, v0: qs[0] * d, v1: qs[3] * d, ext: 26, arrows: true, ticks: qs.map((q) => ({ v: q * d, len: 9, width: q === near || q === tr ? 2.6 : 1.6, color: q === near ? C.gen : q === tr ? 'var(--c-analog)' : S.INK, lcolor: S.INK, label: mn(String(q * d)) })) });
      s += F.title(x0 + 4, 24, 'Storing ' + mn(String(x)) + ':  ' + mn(String(x)) + ' × 16 = ' + mn(String(x * 16)));
      s += NL.svg;
      qs.forEach((q) => {
        s += F.note(NL.X(q * d), y + 44, 'q = ' + mn(String(q)), { anchor: 'middle', size: 12.5 });
        if (q === near || q === tr) s += S.text(NL.X(q * d), y + 63, bin(q), { size: 12.5, weight: 700, anchor: 'middle', mono: true, raw: true, color: q === near ? C.gen : 'var(--c-analog)' });
      });
      const xt = NL.X(x);
      s += S.path('M' + xt + ',' + (y - 7) + ' l6,-10 h-12 Z', { fill: C.carry, color: C.carry, width: 1 });
      s += S.text(xt, y - 23, mn(String(x)), { size: 13.5, weight: 700, anchor: 'middle', color: C.carry });
      const row = (yy, q, col, lab) => {
        const xq = NL.X(q * d), right = xq > xt;
        s += S.arrow(xt, yy, xq, yy, { color: col, width: 2.2, head: 8 });
        s += S.text(right ? xq + 8 : xt + 8, yy + 4.5, lab, { size: 12.5, weight: 700, color: col });
      };
      row(y - 46, near, C.gen, 'round to nearest');
      row(y - 64, tr, 'var(--c-analog)', tr === near ? 'truncate: the same' : 'truncate: down, to ' + mn(String(tr * d)));
    };
    panel(10, 2.7, [42, 43, 44, 45]);
    s += S.line(380, 14, 380, H - 12, { color: 'var(--c-line)', width: 1.2 });
    panel(390, -2.7, [-45, -44, -43, -42]);
    return s + S.close();
  }

  /* Figure: stored result against true result for wrap-around and for saturation in Q4.4 (computed with A.fixed). */
  function overflowSvg() {
    const W = 760, H = 336;
    let s = S.open(W, H, 'Two plots of the stored result against the true result of a Q4.4 calculation. With wrap-around the line jumps from the top of the range to the bottom when the true result passes 8, so 7 + 2 = 9 is stored as minus 7. With saturation the line goes flat at the ends of the range, so 9 is stored as 7.9375.');
    const draw = (x0, ovf, title, note, labY) => {
      const P = F.plot({ x: x0, y: 54, w: 270, h: 216, xmin: -16, xmax: 16, ymin: -10, ymax: 10, zeroX: true, zeroY: true, xticks: [-16, -8, 0, 8, 16], yticks: [-8, 0, 8], xlabel: 'true result', ylabel: x0 < 200 ? 'stored result' : null, ylabelDx: 40 });
      s += F.title(x0 + 135, 22, title, { anchor: 'middle' }) + F.note(x0 + 135, 40, note, { anchor: 'middle' });
      s += S.rect(P.X(-8), P.Y(10), P.X(8) - P.X(-8), P.Y(-10) - P.Y(10), { fill: C.gen, color: 'none', width: 0, rx: 0, fillOpacity: 0.09 });
      s += P.svg;
      s += P.line([[-10, -10], [10, 10]], { color: S.MUTED, width: 1.4, dash: '5 4' });
      // the stored value for every true value, cut into pieces where it jumps
      let seg = [];
      for (let k = -256; k <= 255; k++) {
        const v = A.fixed(k / 16, 4, 4, true, 'nearest', ovf).value;
        if (seg.length && Math.abs(v - seg[seg.length - 1][1]) > 1) {
          s += P.line(seg, { color: C.dig, width: 2.8 });
          seg = [];
        }
        seg.push([k / 16, v]);
      }
      s += P.line(seg, { color: C.dig, width: 2.8 });
      const out = A.fixed(9, 4, 4, true, 'nearest', ovf).value;
      const col = ovf === 'wrap' ? C.sign : 'var(--c-analog)';
      s += S.line(P.X(9), P.Y(9), P.X(9), P.Y(out), { color: col, width: 1.6, dash: '4 3' });
      s += P.dot(9, 9, { color: S.MUTED, r: 3.5, open: true }) + P.dot(9, out, { color: col, r: 4.5 });
      if (ovf === 'wrap') s += S.text(P.X(9) + 9, P.Y(out) + labY, '7 + 2 → ' + mn(String(out)), { size: 13, weight: 700, color: col });
      else s += S.text(P.X(16), P.Y(out) + labY, '7 + 2 →', { size: 13, weight: 700, color: col, anchor: 'end' }) + S.text(P.X(16), P.Y(out) + labY + 17, String(out), { size: 13, weight: 700, color: col, anchor: 'end' });
      s += F.note(P.X(0) + 6, P.Y(10) + 12, 'fits', { color: C.gen, weight: 700 });
    };
    draw(76, 'wrap', 'Wrap-around', 'past the end of the range the result jumps to the other end', 20);
    draw(452, 'sat', 'Saturation', 'past the end of the range the result stays at the end', 24);
    return s + S.close();
  }

  /**
   * One IEEE 754 pattern as a row of bit cells in three colored fields.
   * o: {x, y, cw (21.5), names (field names above), hex (hex digit under every four bits), bitNums}
   * Returns {svg, mid: {s, e, f} (center x of each field), x1}.
   */
  function ieeeRow(u, Fm, o) {
    const cw = o.cw || 21.5, ch = 28, gap = 6;
    const str = Math.round(u).toString(2).padStart(Fm.bits, '0');
    const fieldOf = (i) => (i === 0 ? 's' : i <= Fm.eb ? 'e' : 'f');
    const col = { s: C.sign, e: C.exp, f: C.frac };
    const X = (i) => o.x + i * cw + (i >= 1 ? gap : 0) + (i > Fm.eb ? gap : 0);
    let s = '';
    for (let i = 0; i < Fm.bits; i++) {
      const k = fieldOf(i);
      s += S.rect(X(i), o.y, cw, ch, { fill: col[k], fillOpacity: 0.13, color: col[k], width: 1.3, rx: 3 });
      s += S.text(X(i) + cw / 2, o.y + 19, str[i], { size: 14, weight: str[i] === '1' ? 700 : 500, mono: true, anchor: 'middle', raw: true, color: str[i] === '1' ? S.INK : S.MUTED });
    }
    const mid = { s: X(0) + cw / 2, e: (X(1) + X(Fm.eb) + cw) / 2, f: (X(Fm.eb + 1) + X(Fm.bits - 1) + cw) / 2 };
    if (o.names !== false) {
      s += S.text(mid.s, o.y - 8, 's', { size: 13, weight: 700, anchor: 'middle', color: col.s });
      s += S.text(mid.e, o.y - 8, (Fm.eb < 8 ? 'E, ' : 'exponent field E, ') + Fm.eb + ' bits', { size: 12.5, weight: 700, anchor: 'middle', color: col.e });
      s += S.text(mid.f, o.y - 8, 'fraction f, ' + Fm.fb + ' bits', { size: 12.5, weight: 700, anchor: 'middle', color: col.f });
    }
    if (o.hex) {
      for (let g = 0; g < Fm.bits / 4; g++) {
        const xa = X(4 * g) + 2, xb = X(4 * g + 3) + cw - 2;
        s += S.bracket(xa, xb, o.y + ch + 5, { depth: 5 });
        s += S.text((xa + xb) / 2, o.y + ch + 28, parseInt(str.slice(4 * g, 4 * g + 4), 2).toString(16).toUpperCase(), { size: 15, weight: 700, mono: true, anchor: 'middle', raw: true });
      }
    }
    return { svg: s, mid, x1: X(Fm.bits - 1) + cw, X };
  }
  const grp4 = (b) => b.replace(/\B(?=(\d{4})+(?!\d))/g, ' ');

  /* Figure: field layout of IEEE 754 single and half precision, filled in for 5.375 = 101.011₂. */
  function layoutSvg() {
    const W = 760, H = 318;
    const x = 5.375;
    let s = S.open(W, H, 'The bit fields of IEEE 754 single precision, 1 sign bit, 8 exponent bits and 23 fraction bits, and of half precision, 1, 5 and 10 bits, both holding 5.375, which is 1.01011 in binary times 2 to the power 2. The sign bit is 0, the exponent field holds 2 plus the bias, and the fraction field holds 01011 followed by zeros.');
    const row = (y, Fm, title) => {
      const u = A.encode(x, Fm), d = A.decode(u, Fm);
      const Eb = d.E.toString(2).padStart(Fm.eb, '0');
      s += S.text(30, y - 34, title, { size: 14, weight: 700 });
      const Rw = ieeeRow(u, Fm, { x: 30, y });
      s += Rw.svg;
      s += F.note(30, y + 46, 'sign s = ' + d.s + ': positive', { color: C.sign, weight: 600 });
      s += S.text(Fm.bits === 32 ? 236 : 176, y + 46, 'E = ' + grp4(Eb) + '_2 = ' + d.E + ' = ' + d.e + ' + ' + Fm.bias, { size: 12.5, weight: 600, color: C.exp });
      return { Rw, u };
    };
    s += F.rich(30, 24, '5.375 = 101.011_2 = 1.01011_2 × 2^2', { size: 15, weight: 700 });
    s += F.note(730, 24, 'sign +, exponent e = 2, significand 1.01011', { anchor: 'end' });
    const a = row(88, A.FMT.single, 'Single precision: 32 bits, bias 127');
    s += S.text(a.Rw.x1, 134, 'f = 01011 and 18 zeros: the bits after “1.”', { size: 12.5, weight: 600, anchor: 'end', color: C.frac });
    s += F.note(a.Rw.x1, 54, 'hex ' + A.hex(a.u, 32), { anchor: 'end', weight: 700, mono: true });
    const b = row(218, A.FMT.half, 'Half precision: 16 bits, bias 15');
    s += S.text(b.Rw.x1 + 22, 237, 'f = 01011 00000', { size: 12.5, weight: 600, color: C.frac });
    s += F.note(b.Rw.x1 + 22, 184, 'hex ' + A.hex(b.u, 16), { weight: 700, mono: true });
    s += F.note(30, H - 12, 'The leading 1 of the significand is not stored: it is the hidden bit.', { weight: 600 });
    return s + S.close();
  }

  /* Solved drawing: the two patterns of the example with their hex digits. */
  function encodeSvg() {
    const W = 760, H = 322;
    const Fm = A.FMT.single;
    let s = S.open(W, H, 'Two single-precision patterns bit by bit with their hex digits. Minus 6.5: sign 1, exponent field 1000 0001, fraction 101 followed by zeros, hex C0D00000. Hex 3E200000: sign 0, exponent field 0111 1100, which is 124, fraction 01 followed by zeros, the value 1.25 times 2 to the power minus 3, which is 0.15625.');
    const u1 = A.encode(-6.5, Fm), u2 = 0x3e200000, d2 = A.decode(u2, Fm);
    s += F.rich(30, 24, 'Encode −6.5 = −1.101_2 × 2^2', { size: 14, weight: 700 });
    s += F.note(730, 24, 's = 1,  E = 2 + 127 = 129,  f = 101 then zeros', { weight: 600, anchor: 'end' });
    s += ieeeRow(u1, Fm, { x: 30, y: 60, hex: true }).svg;
    s += F.note(30, 136, 'Grouped in fours, the bits read hex ' + A.hex(u1, 32) + '. The hex digits do not line up with the three fields.', {});
    s += S.line(30, 156, 730, 156, { color: 'var(--c-line)', width: 1.2 });
    s += S.text(30, 184, 'Decode hex ' + A.hex(u2, 32), { size: 14, weight: 700 });
    s += ieeeRow(u2, Fm, { x: 30, y: 220, hex: true }).svg;
    s += F.pow(30, 300, 's = 0,  E = 0111 1100 = ' + d2.E + ',  e = ' + d2.E + ' − 127 = ' + mn(String(d2.e)) + ',  significand 1.01 = 1.25:   x = +1.25 × 2', mn(String(d2.e)), { size: 13, weight: 600, after: ' = ' + d2.value });
    return s + S.close();
  }

  /* Figure: the 32 values of the half-precision exponent field as a ruler; the two ends are reserved. */
  function exponentSvg() {
    const W = 760, H = 232;
    const Fm = A.FMT.half, Emax = 2 ** Fm.eb - 1;
    let s = S.open(W, H, 'The 32 possible values of the exponent field of half precision in a row. The value 0 is reserved for zero and the subnormal numbers, 31 for infinity and NaN. The 30 values in between are the normal numbers: each is one power-of-two range, from 2 to the minus 14 at E = 1, through 1 to 2 at E = 15, up to the range from 32768 to 65504 at E = 30.');
    const cw = 21, x0 = 44, y = 96, ch = 28;
    const X = (E) => x0 + E * cw;
    for (let E = 0; E <= Emax; E++) {
      const col = E === 0 ? C.exp : E === Emax ? C.sign : C.frac;
      s += S.rect(X(E), y, cw, ch, { fill: col, fillOpacity: E === Fm.bias ? 0.32 : 0.13, color: col, width: 1.3, rx: 3 });
      s += S.text(X(E) + cw / 2, y + 18.5, String(E), { size: 11.5, weight: 700, mono: true, anchor: 'middle', raw: true });
    }
    s += F.note(x0 - 8, y + 18.5, 'E', { anchor: 'end', weight: 700, size: 14 });
    // the reserved ends
    s += S.text(x0, 24, 'E = 0', { size: 13.5, weight: 700, color: C.exp }) + F.note(x0, 42, 'f = 0: ±zero;  f ≠ 0: subnormal') + S.line(X(0) + cw / 2, 50, X(0) + cw / 2, y - 3, { color: C.exp, width: 1.6 });
    s += S.text(X(Emax) + cw, 24, 'E = 31 (all ones)', { size: 13.5, weight: 700, anchor: 'end', color: C.sign }) + F.note(X(Emax) + cw, 42, 'f = 0: ±∞;  f ≠ 0: NaN', { anchor: 'end' }) + S.line(X(Emax) + cw / 2, 50, X(Emax) + cw / 2, y - 3, { color: C.sign, width: 1.6 });
    // the normal numbers
    s += S.bracket(X(1) + 2, X(Emax) - 2, y - 6, { up: true, color: C.frac, depth: 7, width: 1.8 });
    s += F.pow((X(1) + X(Emax)) / 2, y - 22, 'E = 1 … 30, normal numbers:  ±1.f × 2', 'E − 15', { size: 13.5, weight: 700, anchor: 'middle', color: C.frac });
    const tick = (E) => S.line(X(E) + cw / 2, y + ch + 3, X(E) + cw / 2, y + ch + 14, { color: S.MUTED, width: 1.4 });
    s += tick(1) + F.pow(X(1) + 2, y + ch + 30, 'E = 1: from 2', '−14', { size: 12.5, weight: 600 }) + F.note(X(1) + 2, y + ch + 47, '≈ ' + (2 ** -14).toFixed(6));
    s += tick(Fm.bias) + S.text(X(Fm.bias) + cw / 2, y + ch + 30, 'E = 15 (the bias): e = 0', { size: 12.5, weight: 600, anchor: 'middle' }) + F.note(X(Fm.bias) + cw / 2, y + ch + 47, 'the values from 1 up to 2', { anchor: 'middle' });
    s += tick(Emax - 1) + S.text(X(Emax), y + ch + 30, 'E = 30: from ' + 2 ** (Emax - 1 - Fm.bias) + ' up to', { size: 12.5, weight: 600, anchor: 'end' }) + F.note(X(Emax), y + ch + 47, 'the largest, ' + A.decode(A.special('max', Fm), Fm).value, { anchor: 'end' });
    s += S.arrow(X(1) + 2, H - 30, X(Emax) - 2, H - 30, { color: S.MUTED, width: 1.6 });
    s += F.note((X(1) + X(Emax)) / 2, H - 10, 'one step to the right doubles the values; every cell holds the same number of them, ' + 2 ** Fm.fb, { anchor: 'middle' });
    return s + S.close();
  }

  /* Figure: a toy float with 3 fraction bits on a linear number line: the spacing doubles in every binade. */
  function spacingSvg() {
    const W = 760, H = 196;
    let s = S.open(W, H, 'The values of a toy floating-point format with three fraction bits on a number line from 0 to 8, drawn to scale. Below 1 the values are one sixteenth apart; the gap doubles to one eighth at 1, one quarter at 2 and one half at 4.');
    const y = 92, ticks = [];
    for (let k = 0; k < 8; k++) ticks.push({ v: k / 16, len: 10, color: C.exp, width: 1.8 });
    for (let e = -1; e <= 2; e++) for (let f = 0; f < 8; f++) ticks.push({ v: (1 + f / 8) * 2 ** e, len: 10, color: C.frac, width: 1.8 });
    ticks.push({ v: 8, len: 10, color: C.frac, width: 1.8 });
    const NL = F.numline({ x0: 40, x1: 720, y, v0: 0, v1: 8, ticks });
    s += NL.svg;
    [0, 0.5, 1, 2, 4, 8].forEach((v) => (s += S.text(NL.X(v), y + 29, String(v), { size: 13.5, weight: 700, anchor: 'middle', raw: true })));
    const brace = (a, b, t, sub) => {
      s += S.bracket(NL.X(a) + 2, NL.X(b) - 2, y - 17, { up: true, color: 'var(--c-analog)', depth: 6, width: 1.8 });
      s += S.text((NL.X(a) + NL.X(b)) / 2, y - 31, t, { size: 13, weight: 700, anchor: 'middle', color: 'var(--c-analog)' });
      if (sub) s += F.note((NL.X(a) + NL.X(b)) / 2, y - 48, sub, { anchor: 'middle' });
    };
    brace(1, 2, 'step 1/8', '8 values');
    brace(2, 4, 'step 1/4', '8 values');
    brace(4, 8, 'step 1/2', '8 values');
    s += S.bracket(NL.X(0), NL.X(0.5) - 2, y + 40, { color: C.exp, depth: 6, width: 1.8 }) + S.bracket(NL.X(0.5) + 2, NL.X(1) - 2, y + 40, { color: C.frac, depth: 6, width: 1.8 });
    s += S.text(40, y + 66, 'subnormals', { size: 12.5, weight: 700, color: C.exp }) + S.text(118, y + 66, 'and the first normal values: step 1/16, the smallest there is', { size: 12.5, weight: 600, color: S.MUTED });
    s += F.note(40, y + 86, 'Without the subnormals there would be a hole between 0 and 0.5.');
    return s + S.close();
  }

  /* Solved drawing: 2048 + 1 in half precision: the aligned significands, and the tie on the number line. */
  function tieSvg() {
    const W = 760, H = 340;
    const Fm = A.FMT.half;
    let s = S.open(W, H, 'Adding 2048 and 1 in half precision. Top: the two significands lined up at the exponent 11; the 1 falls one place beyond the ten fraction bits. Bottom: a number line from 2044 to 2054. Up to 2048 the half-precision values are 1 apart, above it 2 apart. 2049 lies exactly halfway between 2048 and 2050 and is rounded to 2048, whose last fraction bit is 0; 2051 is rounded to 2052.');
    const cw = 26, ch = 28, x0 = 150;
    const X = (k) => x0 + k * cw + (k >= 1 ? 16 : 0) + (k >= 11 ? 12 : 0);
    const rowBits = (y, lab, bits, guard) => {
      s += S.text(x0 - 12, y + 19, lab, { size: 13.5, weight: 700, anchor: 'end' });
      bits.forEach((b, k) => {
        const g = k === 11;
        s += F.cell(X(k), y, cw, ch, g && !guard ? '' : String(b), { size: 15, weight: 700, mono: true, color: g ? C.carry : b ? S.INK : S.MUTED, stroke: g ? C.carry : undefined, dash: g ? '4 3' : undefined, sw: g ? 1.8 : 1.4, fill: g ? 'none' : undefined });
      });
      s += S.circle(X(0) + cw + 8, y + ch - 5, 3, { fill: S.INK, color: S.INK, width: 1 });
      s += F.pow(X(11) + cw + 10, y + 19, '× 2', '11', { size: 13.5, weight: 600 });
    };
    const z = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    s += F.note(X(1), 22, 'the 10 fraction bits that are stored', { weight: 600 }) + S.text(X(11) + cw / 2, 22, 'extra bit', { size: 12.5, weight: 700, anchor: 'middle', color: C.carry });
    rowBits(30, '2048 =', [1].concat(z, [0]), false);
    rowBits(64, '1 =', [0].concat(z, [1]), true);
    s += S.line(x0 - 60, 99, X(11) + cw, 99, { width: 1.8 });
    rowBits(106, 'sum =', [1].concat(z, [1]), true);
    s += F.note(X(11) + cw + 52, 60, 'the 1, shifted right') + F.note(X(11) + cw + 52, 77, '11 places, lands here:') + S.text(X(11) + cw + 52, 94, 'half a step', { size: 12.5, weight: 700, color: C.carry });
    // the number line
    const y = 236, ticks = [];
    for (let v = 2044; v <= 2054; v++) {
      const ok = A.round(v, Fm) === v;
      if (ok) ticks.push({ v, len: 10, width: 2, color: C.frac, lcolor: S.INK, label: String(v) });
    }
    const NL = F.numline({ x0: 70, x1: 690, y, v0: 2044, v1: 2054, ext: 22, arrows: true, ticks });
    s += NL.svg;
    s += S.bracket(NL.X(2044), NL.X(2048) - 3, y - 50, { up: true, depth: 6 }) + F.note((NL.X(2044) + NL.X(2048)) / 2, y - 62, 'below 2048: values 1 apart', { anchor: 'middle' });
    s += S.bracket(NL.X(2048) + 3, NL.X(2054), y - 50, { up: true, depth: 6 }) + F.note((NL.X(2048) + NL.X(2054)) / 2, y - 62, 'from 2048 on: values 2 apart', { anchor: 'middle' });
    [2048, 2050, 2052, 2054].forEach((v) => {
      const f = A.decode(A.encode(v, Fm), Fm).f, even = f % 2 === 0;
      s += S.text(NL.X(v), y + 46, 'f = …' + f.toString(2).padStart(2, '0'), { size: 12.5, weight: 700, anchor: 'middle', mono: true, raw: true, color: even ? C.gen : S.MUTED });
      s += F.note(NL.X(v), y + 63, even ? 'even' : 'odd', { anchor: 'middle', color: even ? C.gen : S.MUTED, weight: even ? 700 : 500 });
    });
    [2049, 2051].forEach((v) => {
      const to = A.round(v, Fm), xv = NL.X(v), xt = NL.X(to);
      s += S.path('M' + xv + ',' + (y - 6) + ' l6,-10 h-12 Z', { fill: C.carry, color: C.carry, width: 1 });
      s += S.text(xv, y - 22, String(v), { size: 13, weight: 700, anchor: 'middle', color: C.carry });
      s += S.arrow(xv + (to > v ? 16 : -16), y - 26, xt + (to > v ? -14 : 14), y - 26, { color: C.gen, width: 2.2, head: 8 });
    });
    s += F.note(70, H - 10, '2049 and 2051 are ties: each lies exactly halfway between two values, and goes to the one whose last bit is 0.', { weight: 600 });
    return s + S.close();
  }

  EL.lesson({
    id: 'fixed-floating-point',
    subcategory: 'numbers',
    title: 'Fixed-point and floating-point numbers',
    summary: 'How binary stores fractions: binary fractions and why 0.1 is never exact, fixed-point Q formats with their range, resolution, overflow and rounding, and IEEE 754 floating point with its biased exponent, hidden bit, special values, uneven spacing and pitfalls.',
    level: 'intermediate',
    minutes: 60,
    objectives: [
      'Convert between decimal fractions and binary fractions, and explain why 0.1 has no exact binary form',
      'Give the range and resolution of a Qm.n fixed-point format and store a value with rounding or truncation',
      'Explain overflow, wrap-around and saturation in fixed-point arithmetic',
      'Encode and decode IEEE 754 half- and single-precision numbers, including zeros, subnormals, infinities and NaN',
      'Explain the ULP, why floating-point spacing grows with magnitude, the steps of floating-point addition and the classic pitfalls',
    ],
    references: [
      { book: 'brown', where: 'Chapter 3, section 3.7 Other Number Representations: 3.7.1 Fixed-Point Numbers and 3.7.2 Floating-Point Numbers (IEEE 754 single and double precision)' },
      { book: 'mano', where: 'Chapter 1, section 1-4 Arithmetic Operations (conversion of fractions between bases); Chapter 9, section 9-7 Floating-Point Computations (arithmetic operations, biased exponent, standard operand format)' },
      { book: 'maini', where: 'Chapter 1, Number Systems (1.17 Floating-Point Numbers); Chapter 3, Digital Arithmetic (3.7 Floating-Point Arithmetic)' },
    ],
    tags: ['fixed point', 'Q format', 'floating point', 'IEEE 754', 'mantissa', 'significand', 'exponent bias', 'subnormal', 'NaN', 'ULP', 'rounding', 'saturation'],
    blocks: [
      {
        type: 'text',
        md:
          'Integers are not enough. A temperature sensor reads 21.37 °C, an audio sample lies between −1 and +1, a physics simulation mixes the mass of an electron with the mass of a planet. Hardware still stores only bits, so the question is **where the [[Binary point|binary point]] goes**.\n\n' +
          'There are two answers. In **fixed point** the point sits at a position agreed in advance — the hardware just handles integers, and only the programmer knows that, say, the last eight bits are a fraction. In **floating point** each number carries its own exponent, like scientific notation, so the point can float to wherever it is needed. Fixed point is cheap and predictable; floating point has enormous range. This lesson builds both from the ground up.',
      },
      { type: 'text', md: '## Binary fractions' },
      {
        type: 'text',
        md:
          R`Digits to the right of the binary point have weights $2^{-1} = 0.5$, $2^{-2} = 0.25$, $2^{-3} = 0.125$, $2^{-4} = 0.0625$, … — each half of the one before, just as decimal places are tenths, hundredths and thousandths ([binary numbers lesson](#lesson-binary-numbers)). So $101.011_2 = 4 + 1 + 0.25 + 0.125 = 5.375$.` +
          '\n\n' +
          R`To convert a decimal fraction to binary, **double it repeatedly**. Each time, the integer part of the result (0 or 1) is the next bit, and you carry on with the fractional part only. The process stops when the fraction becomes 0 — or it never stops.`,
      },
      {
        type: 'figure',
        svg: placeSvg(),
        caption: 'Place values on both sides of the binary point. Going right, every weight is half of the one before, and the point marks where the weights drop below 1.',
      },
      {
        type: 'example',
        title: 'Converting 0.6875 and 0.1 to binary',
        problem: 'Convert 0.6875 to binary by repeated doubling, then try the same with 0.1.',
        steps: [
          '0.6875 × 2 = **1**.375 → bit 1, keep 0.375. 0.375 × 2 = **0**.75 → bit 0. 0.75 × 2 = **1**.5 → bit 1, keep 0.5. 0.5 × 2 = **1**.0 → bit 1, nothing left.',
          R`Read the bits top to bottom: $0.6875 = 0.1011_2$. Check: $0.5 + 0.125 + 0.0625 = 0.6875$ ✓.`,
          '0.1 × 2 = 0.2 → 0; 0.2 × 2 = 0.4 → 0; 0.4 × 2 = 0.8 → 0; 0.8 × 2 = 1.6 → 1 (keep 0.6); 0.6 × 2 = 1.2 → 1 (keep 0.2); 0.2 × 2 = 0.4 → 0 …',
          R`The fraction 0.2 has come back, so the pattern repeats forever: $0.1 = 0.0\,0011\,0011\,0011\dots_2$. Any finite number of bits only **approximates** 0.1.`,
        ],
        answer: '0.6875 = 0.1011₂ exactly; 0.1 = 0.000110011001100…₂, a repeating binary fraction that never ends.',
        solved: {
          svg: doublingSvg(),
          caption: 'Left: each doubling pushes one bit in front of the point, and after four steps nothing is left. Right: starting from 0.1 the fractions run 0.2, 0.4, 0.8, 0.6 and then 0.2 again. From there on the same four steps repeat, and with them the bits 0011.',
        },
      },
      {
        type: 'text',
        md: R`The rule behind it: a fraction has a finite binary form only if, in lowest terms, its denominator is a power of two. $0.6875 = 11/16$ qualifies; $0.1 = 1/10$ has a factor 5 in the denominator and does not — exactly like $1/3 = 0.333\dots$ in decimal. Every binary number format, fixed or floating, has to round 0.1.`,
      },
      {
        type: 'check',
        question: {
          type: 'multi',
          q: 'Which of these decimal values can be stored **exactly** as a binary fraction with enough bits? Select all that apply.',
          choices: ['0.375', '0.1', '0.75', '0.2', '2.5625'],
          answer: [0, 2, 4],
          explain: 'Exact means the denominator in lowest terms is a power of two: 0.375 = 3/8, 0.75 = 3/4 and 2.5625 = 41/16 are exact. 0.1 = 1/10 and 0.2 = 1/5 have a factor 5 and repeat forever in binary.',
        },
      },
      { type: 'text', md: '## Fixed-point numbers and the Q format' },
      {
        type: 'text',
        md:
          R`A **[[Fixed-point number|fixed-point number]]** is an integer with an agreed scale. Store the integer $q$ and read it as $q \times 2^{-n}$: the last $n$ bits are the fraction. Adding two such numbers is plain integer addition, so any processor — even one with no fractional hardware at all — can do fixed-point arithmetic at full speed.` +
          '\n\n' +
          R`The **[[Q format]]** names the split. In this course **Qm.n** means $m$ integer bits (including the sign bit, when the number is signed) and $n$ fraction bits, a [[Word|word]] of $m + n$ bits; UQm.n is the unsigned version. Q4.4 is a signed byte with four fraction bits; Q1.15 is a signed 16-bit word holding values from −1 to just under +1, popular for audio. Conventions differ between companies and books — some write that format as just “Q15”, counting only the fraction bits — so always check how a datasheet counts.`,
      },
      {
        type: 'figure',
        svg: qformatSvg(),
        caption: R`A Q4.4 word. The hardware sees the integer $q = -92$; the reader who knows the format puts the binary point after the fourth bit and gets $-5.75$. As in any two’s-complement number, only the first bit has a negative weight.`,
      },
      {
        type: 'formula',
        tex: R`x = q \cdot 2^{-n} \quad \Delta = 2^{-n} \quad -2^{m-1} \le x \le 2^{m-1} - 2^{-n} \quad 0 \le x_{u} \le 2^{m} - 2^{-n}`,
        caption: 'Value, resolution and range of a Qm.n number (signed, two’s complement) and of a UQm.n number (unsigned)',
        where: [['q', 'the stored integer (two’s complement when signed)'], ['n', 'number of fraction bits'], ['m', 'number of integer bits, sign bit included'], ['\\Delta', 'resolution: the step between neighboring values']],
      },
      {
        type: 'table',
        caption: 'Some common fixed-point formats',
        head: ['format', 'bits', 'range', '[[Fixed-point resolution|resolution]]'],
        rows: [
          ['UQ0.8', '8', '0 … 0.99609375', '$2^{-8} = 0.00390625$'],
          ['Q4.4', '8', '−8 … 7.9375', '$2^{-4} = 0.0625$'],
          ['Q8.8', '16', '−128 … 127.99609375', '$2^{-8} = 0.00390625$'],
          ['Q1.15', '16', '−1 … 0.999969482421875', '$2^{-15} \\approx 3.05 \\times 10^{-5}$'],
          ['Q16.16', '32', '−32768 … 32767.9999847', '$2^{-16} \\approx 1.53 \\times 10^{-5}$'],
        ],
      },
      {
        type: 'figure',
        svg: rangeSvg(),
        caption: 'Every value of Q4.4, to scale: 256 evenly spaced points from −8 up to one step below +8. The spacing is the same everywhere, which is what “fixed” point means; compare the floating-point number line further down.',
      },
      {
        type: 'text',
        md:
          R`To **store** a value, multiply it by $2^n$ and turn the result into an integer. The choice of how is the **[[Rounding|rounding]]** rule. **Truncation** simply drops the extra bits; in two’s complement that always moves the value down (toward −∞), so the error lies between $-\Delta$ and 0 and is biased. **Round to nearest** (add half an LSB, then truncate) keeps the error within $\pm\Delta/2$. Either way the difference between the stored and the true value is a [[Quantization error|quantization error]], the same idea as in an ADC.`,
      },
      {
        type: 'example',
        title: 'Storing 2.7 and −2.7 in Q4.4',
        problem: 'Store 2.7 and −2.7 in Q4.4 (8 bits, 4 fraction bits) with round-to-nearest. Give the bits, the stored values and the errors.',
        steps: [
          R`Scale: $2.7 \times 2^4 = 43.2$, which rounds to $q = 43$.`,
          R`$43 = 0010\,1011_2$, read as $0010.1011_2 = 2 + 0.5 + 0.125 + 0.0625 = 2.6875$. Error $2.6875 - 2.7 = -0.0125$, well inside $\pm\Delta/2 = \pm 0.03125$.`,
          R`For −2.7: $-43.2$ rounds to $q = -43$. In 8-bit two’s complement $-43$ is $256 - 43 = 213 = 1101\,0101_2$, read as $-2.6875$.`,
          'With truncation instead, 43.2 would become 43 (the same), but −43.2 would become −44, i.e. −2.75: truncation rounds negative values away from zero.',
        ],
        answer: '2.7 → 0010 1011 (2.6875, error −0.0125); −2.7 → 1101 0101 (−2.6875, error +0.0125).',
        solved: {
          svg: roundSvg(),
          caption: 'Both values between their neighbors in Q4.4. Rounding to nearest picks the closer neighbor on either side of zero. Truncation always picks the neighbor on the left: for 2.7 that happens to be the nearer one, for −2.7 it is the farther one, −2.75.',
        },
      },
      {
        type: 'sim',
        id: 'fixed-point-explorer',
        caption: 'Choose a Q format, type a value and see the stored bits with their weights, the value they represent and the error. The zoomed number line shows the neighboring codes, spaced by the resolution. Type 10 in Q4.4 to see overflow, then switch to **saturate**.',
      },
      {
        type: 'text',
        md:
          R`**Arithmetic** in fixed point is integer arithmetic plus bookkeeping. Two numbers in the same format add directly. A product has as many fraction bits as both factors together: Q4.4 × Q4.4 gives a 16-bit Q8.8 result, and to return to Q4.4 the hardware shifts it right by 4 places (rounding as it does so) and checks that it still fits.` +
          '\n\n' +
          R`When a result does not fit, plain two’s-complement hardware **wraps around**: in Q4.4, $7 + 2 = 9$ comes out as $9 - 16 = -7$ — an [[Overflow|overflow]] that turns a large positive value into a negative one. In an audio signal that is a loud click; in a control loop it can drive a motor the wrong way. **[[Saturation arithmetic|Saturating arithmetic]]** clamps the result to the largest or smallest value instead (7.9375 here). It is still wrong, but only a little, which is why signal processors offer saturating instructions.`,
      },
      {
        type: 'figure',
        svg: overflowSvg(),
        caption: 'What a Q4.4 calculation stores, plotted against the result it should have had. Inside the range (shaded) both follow the dashed line. Outside it, wrap-around jumps a whole 16 away, to the other end of the range, while saturation stays as close as the format allows.',
      },
      {
        type: 'compare',
        items: [
          { title: 'Wrap-around (plain binary)', md: '* Keeps the low bits of the true result\n* Free: it is what an adder does anyway\n* A small overflow becomes a huge error with the wrong sign\n* Harmless only if a later step undoes it (some intermediate sums)' },
          { title: 'Saturation', md: '* Clamps to the largest or smallest value\n* Needs overflow detection and a multiplexer\n* The error is as small as it can be\n* Standard for audio, video and control signals' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'What is the largest value a signed Q8.8 number (16 bits) can hold? Give the exact decimal value.',
          answer: ['127.99609375', '+127.99609375'],
          placeholder: '63.984375',
          calc: '2^7-2^(-8)',
          explain: R`$2^{m-1} - 2^{-n} = 2^7 - 2^{-8} = 128 - 0.00390625 = $ **127.99609375**: the bit pattern $0111\,1111.1111\,1111_2$.`,
        },
      },
      { type: 'text', md: '## Floating point: scientific notation in binary' },
      {
        type: 'text',
        md:
          R`[[Scientific notation]] writes $6.02 \times 10^{23}$ and $1.6 \times 10^{-19}$ with the same few digits and an exponent. A **[[Floating-point number|floating-point number]]** does the same in base 2: $x = \pm 1.f \times 2^{e}$. Any non-zero number can be shifted until a single 1 stands in front of the point — it is then **[[Normalized number|normalized]]** — and because that leading bit is always 1, it need not be stored: the **hidden bit** gives one bit of precision for free.` +
          '\n\n' +
          R`The standard **[[IEEE 754]]** fixes the layout. **Single precision** (32 bits) has 1 sign bit $s$, an 8-bit exponent field $E$ and a 23-bit fraction $f$; **half precision** (16 bits) has 1, 5 and 10 bits; double precision (64 bits) has 1, 11 and 52. The exponent is stored with an **[[Exponent bias|exponent bias]]**: $E = e + 127$ in single precision ($e + 15$ in half), so that $E$ is never negative and floats compare almost like integers. The **[[Significand|significand]]** $1.f$ (older books call it the mantissa) carries the digits.`,
      },
      {
        type: 'formula',
        tex: R`x = (-1)^{s} \times 1.f \times 2^{E - 127} \quad x_{sub} = (-1)^{s} \times 0.f \times 2^{-126}`,
        caption: 'Value of a normal single-precision number (1 ≤ E ≤ 254) and of a subnormal one (E = 0); for half precision use 15 and −14',
        where: [['s', 'sign bit: 0 positive, 1 negative'], ['E', 'stored (biased) exponent field'], ['f', 'fraction field: the bits after the binary point of the significand'], ['1.f', 'significand with its hidden 1']],
      },
      {
        type: 'figure',
        svg: layoutSvg(),
        caption: 'The three fields of single and half precision, filled in for 5.375 (the binary fraction $101.011_2$ from the start of the lesson). The exponent field holds $e$ + bias; the fraction field holds only the bits after the hidden 1, padded with zeros on the right.',
      },
      {
        type: 'example',
        title: 'Encoding −6.5 and decoding 3E200000',
        problem: 'Encode −6.5 in IEEE 754 single precision, then decode the pattern with hex value 3E200000.',
        steps: [
          R`$6.5 = 110.1_2 = 1.101_2 \times 2^2$. Sign $s = 1$ (negative), exponent $e = 2$, so $E = 2 + 127 = 129 = 1000\,0001_2$; fraction $f = 101$ followed by 20 zeros.`,
          R`Bits: $1\;10000001\;10100000000000000000000$. Grouped in fours: $1100\,0000\,1101\,0000\dots 0$ = hex **C0D00000**.`,
          R`Now decode $3E200000_{16} = 0011\,1110\,0010\,0000\dots0$: $s = 0$, $E = 0111\,1100_2 = 124$, so $e = 124 - 127 = -3$; $f = 01000\dots$, so the significand is $1.01_2 = 1.25$.`,
          R`Value: $+1.25 \times 2^{-3} = 0.15625$.`,
        ],
        answer: '−6.5 is C0D00000 (s = 1, E = 129, f = 101000…); 3E200000 is +1.25 × 2⁻³ = 0.15625.',
        solved: {
          svg: encodeSvg(),
          caption: 'Both patterns bit by bit. A hex digit is four bits, but the fields are 1, 8 and 23 bits wide, so the hex digits straddle the field boundaries: always write out the bits before you split them.',
        },
      },
      {
        type: 'keys',
        title: 'The decoding on the calculator',
        caption: 'The calculator turns the hex digits into bits and works out the value ([number bases on the calculator](#lesson-calc-base-n)). Its BIN line drops leading zeros: here it shows 30 bits, so write two 0s in front to get all 32 before you split them into 1 + 8 + 23.',
        calc: [
          { base: 'hex', value: '3E200000', to: 'bin', label: 'Enter the pattern after 0x and read BIN under the result' },
          { expr: '1.25*2^(124-127)', label: 'Significand × 2^(E − 127)' },
        ],
      },
      {
        type: 'text',
        md:
          R`The two extreme values of the exponent field are reserved. With $E = 0$ and $f = 0$ the number is **zero** — and because the sign bit is still there, there is a $+0$ and a $-0$ (they compare equal). With $E = 0$ and $f \ne 0$ the number is **[[Subnormal number|subnormal]]**: the hidden bit becomes 0 and the exponent stays at its minimum, so values fade smoothly toward zero instead of jumping from $2^{-126}$ straight to 0 (*gradual underflow*). With $E$ all ones the number is not a number at all: $f = 0$ means **±∞** (the result of overflow or of $1/0$), $f \ne 0$ means **[[NaN]]**, “not a number” (the result of $0/0$, $\infty - \infty$ or $\sqrt{-1}$). A NaN is unequal to everything, itself included.`,
      },
      {
        type: 'table',
        caption: 'What the exponent field means (single precision; half precision uses 31 for the all-ones field and bias 15)',
        head: ['exponent field E', 'fraction f', 'meaning', 'value'],
        rows: [
          ['0', '0', '±zero', '±0'],
          ['0', '≠ 0', 'subnormal', '$\\pm 0.f \\times 2^{-126}$'],
          ['1 … 254', 'any', 'normal number', '$\\pm 1.f \\times 2^{E-127}$'],
          ['255 (all ones)', '0', 'infinity', '±∞'],
          ['255 (all ones)', '≠ 0', 'NaN', 'not a number'],
        ],
      },
      {
        type: 'figure',
        svg: exponentSvg(),
        caption: 'The exponent field as a ruler, drawn for half precision because its 32 values fit on the page. The two end values are reserved; each of the 30 values in between is one power-of-two range of normal numbers. Single precision looks the same with 256 values: 0 and 255 reserved, 1 to 254 normal.',
      },
      {
        type: 'sim',
        id: 'float-explorer',
        caption: 'IEEE 754 bit by bit. Click bits or type a decimal (try 0.1, −6.5, 65504 in half precision, or 1e-40 in single). The cards show the fields, the exact stored value, its neighbors and the spacing; the strip shows whether the value is normal or subnormal. Use the special-value buttons to visit ±0, the smallest subnormal, the largest finite number, ∞ and NaN.',
      },
      {
        type: 'table',
        caption: 'The three common IEEE 754 binary formats',
        head: ['', 'half', 'single', 'double'],
        rows: [
          ['bits (sign / exponent / fraction)', '16 (1 / 5 / 10)', '32 (1 / 8 / 23)', '64 (1 / 11 / 52)'],
          ['exponent bias', '15', '127', '1023'],
          ['largest finite value', '65504', '$\\approx 3.40 \\times 10^{38}$', '$\\approx 1.80 \\times 10^{308}$'],
          ['smallest normal value', '$2^{-14} \\approx 6.1 \\times 10^{-5}$', '$2^{-126} \\approx 1.18 \\times 10^{-38}$', '$2^{-1022} \\approx 2.2 \\times 10^{-308}$'],
          ['ULP of 1 (machine epsilon)', '$2^{-10} \\approx 9.8 \\times 10^{-4}$', '$2^{-23} \\approx 1.19 \\times 10^{-7}$', '$2^{-52} \\approx 2.2 \\times 10^{-16}$'],
          ['significant decimal digits', 'about 3', 'about 7', 'about 16'],
        ],
      },
      { type: 'text', md: '## Precision and spacing: the ULP' },
      {
        type: 'text',
        md:
          R`A single-precision significand has 24 bits (23 stored plus the hidden one), which is about $24 \log_{10} 2 \approx 7.2$ decimal digits. Those digits are **relative**: between $2^{e}$ and $2^{e+1}$ there are exactly $2^{23}$ floats, evenly spaced, and the step between neighbors — one **[[ULP]]**, *unit in the last place* — is $2^{e-23}$. Every time the exponent goes up by one, the gap doubles.` +
          '\n\n' +
          R`Near 1 the gap is $2^{-23} \approx 1.19 \times 10^{-7}$; near 1024 it is $2^{-13} \approx 1.22 \times 10^{-4}$; between $2^{24} = 16,777,216$ and $2^{25}$ it is 2, so the odd number 16,777,217 cannot be stored in single precision at all. The relative gap stays between $2^{-24}$ and $2^{-23}$ — that is what “7 significant digits” means.`,
      },
      {
        type: 'formula',
        tex: R`\text{ULP}(x) = 2^{e - p + 1} \quad 2^{e} \le |x| < 2^{e+1}`,
        caption: 'Spacing of normal floats near x, for a significand of p bits (p = 24 in single, 11 in half, 53 in double)',
        where: [['e', 'unbiased exponent of x'], ['p', 'significand bits, hidden bit included']],
      },
      {
        type: 'figure',
        svg: spacingSvg(),
        caption: 'A toy floating-point format with only 3 fraction bits, drawn to scale. Every binade holds the same number of values, so they crowd together near zero and thin out as the numbers grow. Real formats look the same, only with millions of values per binade.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'In single precision, what is the gap (one ULP) between 1024 and the next larger float?',
          answer: 0.0001220703125,
          tolerance: 0.002,
          calc: '2^(10-23)',
          explain: R`$1024 = 2^{10}$, so $e = 10$ and $\text{ULP} = 2^{10 - 23} = 2^{-13} \approx$ **0.000122**. Floats near 1024 are about a thousand times further apart than floats near 1.`,
        },
      },
      { type: 'text', md: '## Adding floating-point numbers' },
      {
        type: 'steps',
        title: 'Floating-point addition, step by step',
        items: [
          { title: 'Unpack', md: 'Split both numbers into sign, exponent and significand, and put the hidden 1 back (0 for a subnormal).' },
          { title: 'Align', md: 'Shift the significand of the number with the smaller exponent right by the difference of the exponents, so both share the larger exponent. Bits shifted out are kept as extra *guard* bits for the rounding.' },
          { title: 'Add', md: 'Add the significands (or subtract them, if the signs differ).' },
          { title: 'Normalize', md: 'Shift the result until it again has the form 1.f: right by one place if the sum reached 2 or more, left by several places if a subtraction canceled leading bits. Adjust the exponent to match.' },
          { title: 'Round', md: 'Round the significand to the format’s fraction bits — by default **to nearest, ties to even** — and check for overflow (→ ∞) or underflow (→ subnormal or 0).' },
        ],
      },
      {
        type: 'example',
        title: '2048 + 1 in half precision',
        problem: 'Add 2048 and 1 in IEEE 754 half precision (10 fraction bits).',
        steps: [
          R`Unpack: $2048 = 1.0000000000_2 \times 2^{11}$ and $1 = 1.0000000000_2 \times 2^{0}$.`,
          R`Align: the exponents differ by 11, so shift the second significand right 11 places: $0.00000000001_2 \times 2^{11}$ — one place beyond the 10 fraction bits.`,
          R`Add: $1.00000000001_2 \times 2^{11}$. It is already normalized.`,
          R`Round to 10 fraction bits: the extra bit is exactly half an ULP (ULP at 2048 is 2, so 2049 lies halfway between 2048 and 2050). It is a tie, and ties go to the neighbor whose last bit is 0, so the result is $1.0000000000_2 \times 2^{11}$.`,
          'The sum is **2048**: adding 1 changed nothing. 2048 + 3 = 2051 is also a tie and rounds to 2052.',
        ],
        answer: '2048 + 1 = 2048 in half precision: the 1 is lost in the rounding because half-precision numbers near 2048 are 2 apart.',
        solved: {
          svg: tieSvg(),
          caption: 'Top: after alignment the 1 sits one place to the right of the last stored fraction bit, worth exactly half a step. Bottom: from 2048 on, half-precision values are 2 apart, so 2049 and 2051 are ties, and each goes to the neighbor whose last fraction bit is 0.',
        },
      },
      { type: 'text', md: '## Pitfalls' },
      {
        type: 'text',
        md:
          R`* **0.1 + 0.2 ≠ 0.3.** In double precision both operands are already rounded, and their errors do not cancel: the sum comes out as $0.30000000000000004$, one ULP above the double nearest to 0.3.` + '\n' +
          '* **Never test floats for equality.** Instead of `a == b`, ask whether $|a - b|$ is smaller than a tolerance that suits the size of the numbers (for example $10^{-9} \\times |b|$).\n' +
          R`* **Cancellation.** Subtracting two nearly equal numbers keeps only their few differing digits; all the rounding errors remain. In single precision, $1.0000001 - 1$ gives $1.19 \times 10^{-7}$ instead of $10^{-7}$ — a 19 % error from a single subtraction.` + '\n' +
          R`* **Absorption.** Adding a small number to a large one can lose it completely, as in 2048 + 1 above or $2^{24} + 1$ in single precision. When summing many values, add the small ones first.` + '\n' +
          '* **Overflow and NaN spread.** Once a calculation produces ∞ or NaN, every later result that uses it is infinite or NaN too — check inputs, not just outputs.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Fixed or floating?',
        md: 'Use **fixed point** where hardware must be small, fast and predictable and the range is known in advance: FPGAs, small microcontrollers without a floating-point unit, filters and control loops. Use **floating point** when values span many orders of magnitude or the range is unknown: scientific computing, graphics, general-purpose software. Many DSP projects are designed in floating point first and then converted to fixed point, checking that the extra quantization error is acceptable.',
      },
      {
        type: 'keypoints',
        items: [
          R`Binary fraction bits weigh $2^{-1}, 2^{-2}, \dots$; convert by repeated doubling. Only fractions with a power-of-two denominator are exact, so 0.1 is always rounded.`,
          R`Qm.n stores $q \cdot 2^{-n}$: resolution $2^{-n}$, signed range $-2^{m-1}$ to $2^{m-1} - 2^{-n}$. Fixed-point arithmetic is integer arithmetic plus shifts.`,
          'Truncation biases the error downward; round-to-nearest keeps it within half a step. On overflow, plain binary wraps around, saturating arithmetic clamps.',
          R`IEEE 754: $x = (-1)^s \times 1.f \times 2^{E - \text{bias}}$ with bias 127 (single) or 15 (half); the leading 1 is hidden. E = 0 gives zeros and subnormals, E all ones gives ±∞ and NaN.`,
          'Floats have constant relative precision (about 7 digits in single): the ULP doubles with every power of two, so large floats are far apart.',
          'Addition aligns, adds, normalizes and rounds (to nearest, ties to even). Beware equality tests, cancellation and absorption.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: R`What is the decimal value of $0.101_2$?`,
        answer: 0.625,
        tolerance: 0,
        calc: '2^(-1)+2^(-3)',
        explain: R`$0.101_2 = 1 \cdot 2^{-1} + 0 \cdot 2^{-2} + 1 \cdot 2^{-3} = 0.5 + 0.125 =$ **0.625**.`,
      },
      {
        type: 'multi',
        q: 'Which of these numbers are stored **exactly** in IEEE 754 single precision? Select all that apply.',
        choices: ['0.5', '0.1', '3.75', '1/3', '16,777,217'],
        answer: [0, 2],
        explain: '0.5 = 2⁻¹ and 3.75 = 1.111₂ × 2¹ are exact. 0.1 and 1/3 repeat forever in binary, and 16,777,217 = 2²⁴ + 1 needs 25 significant bits, one more than single precision has.',
      },
      {
        type: 'mcq',
        q: 'What is the range of a signed Q4.4 number (8 bits, two’s complement)?',
        choices: ['−8 to 7.9375', '−8 to 8', '−16 to 15.9375', '0 to 15.9375'],
        answer: 0,
        explain: R`Four integer bits including the sign give $-2^3 = -8$ at the bottom; the top is $2^3 - 2^{-4} = 7.9375$. The unsigned UQ4.4 would run from 0 to 15.9375.`,
      },
      {
        type: 'mcq',
        q: 'In Q4.4 with **saturating** arithmetic, what is 6.5 + 3?',
        choices: ['7.9375', '9.5', '−6.5', '−8'],
        answer: 0,
        calc: '2^3-2^(-4)',
        explain: 'The true sum 9.5 is above the largest Q4.4 value, so a saturating adder clamps it to **7.9375**. A plain wrap-around adder would give 9.5 − 16 = −6.5.',
      },
      {
        type: 'match',
        q: 'Match each IEEE 754 bit pattern with what it means.',
        pairs: [
          ['E = 0, f = 0', 'zero (+0 or −0)'],
          ['E = 0, f ≠ 0', 'subnormal number, hidden bit 0'],
          ['E all ones, f = 0', 'infinity'],
          ['E all ones, f ≠ 0', 'NaN'],
        ],
        explain: 'The smallest and largest exponent fields are reserved for the special values; every other E is a normal number with a hidden 1.',
      },
      {
        type: 'numeric',
        q: 'What is the stored exponent field E (in decimal) of the number 8.0 in IEEE 754 single precision?',
        answer: 130,
        tolerance: 0,
        calc: '3+127',
        explain: R`$8 = 1.0 \times 2^3$, so $e = 3$ and $E = 3 + 127 =$ **130** $= 1000\,0010_2$. The whole pattern is hex 41000000.`,
      },
      {
        type: 'tf',
        q: 'The gap between neighboring single-precision floats is the same everywhere on the number line.',
        answer: false,
        explain: R`The gap (one ULP) is $2^{e-23}$: it doubles each time the exponent grows by one. Near 1 it is about $1.2 \times 10^{-7}$, above $2^{24}$ it is 2 or more. Only the **relative** spacing is roughly constant.`,
      },
      {
        type: 'order',
        q: 'Put the steps of floating-point addition in order.',
        items: ['Unpack: restore the hidden bits', 'Align: shift the smaller number’s significand right', 'Add the significands', 'Normalize the result and adjust the exponent', 'Round to the format’s precision'],
        explain: 'The exponents must match before the significands can be added; the sum may need normalizing, and only then can it be rounded to the stored number of bits.',
      },
      { type: 'gen', exercise: 'ieee-encode' },
      { type: 'gen', exercise: 'decimal-to-fixed' },
    ],
  });
})();
