/* Digital → Implementation technology — lesson: PLAs, CPLDs and FPGAs */
(function () {
  'use strict';
  const R = String.raw;
  const S = EL.dlogic.svg;
  const F = EL.logic2Kit.fig;
  const C = F.C;
  /** A configuration bit: a small tinted square. */
  const cfg = (x, y) => F.area(x - 8, y - 8, 16, 16, C.acc, 0.22, 3) + S.rect(x - 8, y - 8, 16, 16, { fill: 'none', color: C.acc, width: 1.8, rx: 3 });

  /* The worked example F1 = AB + AC', F2 = AB + BC in a PLA (AB shared) and in a PAL (AB programmed twice). */
  function plaPalFig() {
    const W = 740;
    const H = 374;
    const names = ['A', '~A', 'B', '~B', 'C', '~C'];
    const y0 = 96;
    const pitch = 27;
    let s = S.open(W, H, 'The functions F1 = A B + A NOT C and F2 = A B + B C in two devices. Left, a PLA: three product lines are programmed in the AND plane, A B, A NOT C and B C, and in the programmable OR plane the line A B is connected to both outputs. Right, a PAL with four product lines per output and fixed OR gates: F1 uses two of its lines for A B and A NOT C, F2 uses two of its own for A B and B C, so A B is programmed twice.');
    const plane = (ox, rows, title) => {
      const colX = (i) => ox + 34 + 22 * i;
      const rowY = (r) => y0 + pitch * r;
      const yb = rowY(rows.length - 1) + 16;
      s += F.area(ox + 22, y0 - 18, 134, yb - y0 + 22, C.acc, 0.07, 6);
      s += F.note(ox + 89, 44, title, { color: C.acc });
      names.forEach((n, i) => (s += S.fx(colX(i), 70, n, { size: 14.5, anchor: 'middle' }) + S.line(colX(i), y0 - 18, colX(i), yb, { color: C.wire, width: 1.6 })));
      const outs = [];
      rows.forEach((row, r) => {
        const y = rowY(r);
        const used = row.lits.length > 0;
        const col = used ? C.wire : C.line;
        const g = S.gate('and', ox + 170, y, { h: 18, n: 1, color: used ? C.ink : C.muted, lw: 1.8 });
        s += S.line(ox + 24, y, ox + 170, y, { color: col, width: 1.6 }) + g.svg;
        row.lits.forEach((k) => (s += F.cross(colX(k), y)));
        if (used) s += S.fx(g.out[0] + 5, y - 6, row.name, { size: 13, color: row.twice ? C.ana : C.muted });
        else s += S.text(g.out[0] + 6, y - 5, 'unused', { size: 12, color: C.muted });
        outs.push({ p: g.out, used });
      });
      return { outs, rowY, yb };
    };
    // PLA
    s += F.title(170, 22, 'PLA: A·B is programmed once and shared');
    const pla = plane(8, [
      { lits: [0, 2], name: 'A·B', twice: true }, { lits: [0, 5], name: 'A·~C' }, { lits: [2, 4], name: 'B·C' }, { lits: [] },
    ], 'AND plane');
    const orX = [8 + 262, 8 + 300];
    const yOr = pla.yb + 22;
    s += F.area(8 + 246, y0 - 18, 70, pla.yb - y0 + 22, C.acc, 0.07, 6) + F.note(8 + 281, 44, 'OR plane', { color: C.acc });
    pla.outs.forEach((o, r) => (s += S.line(o.p[0], o.p[1], 8 + 314, o.p[1], { color: o.used ? C.wire : C.line, width: 1.6 })));
    [[0, 1], [0, 2]].forEach((rows, k) => {
      const g = F.gateDown('or', orX[k], yOr, { h: 26, n: 1 });
      s += S.line(orX[k], y0 - 18, orX[k], g.ins[0][1] + 6, { color: C.wire, width: 1.6 }) + g.svg + S.wire([g.out, [orX[k], g.out[1] + 16]]);
      s += S.fx(orX[k], g.out[1] + 36, 'F_' + (k + 1), { size: 16, anchor: 'middle' });
      rows.forEach((r) => (s += F.cross(orX[k], pla.rowY(r))));
    });
    s += F.note(170, H - 44, '3 product lines used', { color: C.ink }) + F.note(170, H - 26, '6 connections in the AND plane, 4 in the OR plane', { weight: 500 });
    s += F.divider(352, 14, 352, H - 14);
    // PAL
    const ox = 366;
    s += F.title(ox + 180, 22, 'PAL: A·B is programmed twice');
    const pal = plane(ox, [
      { lits: [0, 2], name: 'A·B', twice: true }, { lits: [0, 5], name: 'A·~C' }, { lits: [] }, { lits: [] },
      { lits: [0, 2], name: 'A·B', twice: true }, { lits: [2, 4], name: 'B·C' }, { lits: [] }, { lits: [] },
    ], 'AND plane');
    s += F.note(ox + 290, 44, 'OR gates: fixed', { color: C.ink });
    [0, 1].forEach((k) => {
      const yc = (pal.rowY(4 * k) + pal.rowY(4 * k + 3)) / 2;
      const g = S.gateIO('or', ox + 266, yc, { h: 60, n: 4, ins: [null, null, null, null], out: 'F_' + (k + 1), outLead: 14, size: 16 });
      for (let i = 0; i < 4; i++) {
        const o = pal.outs[4 * k + i];
        s += F.route(o.p, g.ins[i], ox + (i === 0 || i === 3 ? 248 : 256), { color: o.used ? C.wire : C.line, width: 1.6 });
      }
      s += g.svg;
    });
    s += F.note(ox + 180, H - 44, '4 product lines used', { color: C.ink }) + F.note(ox + 180, H - 26, '8 connections in the AND plane; the OR gates are fixed', { weight: 500 });
    return s + S.close();
  }

  /* A macrocell: OR gate, polarity XOR, flip-flop with bypass, three-state output and feedback. */
  function macrocellFig() {
    const W = 740;
    const H = 262;
    let s = S.open(W, H, 'A macrocell. The product terms of one output are ORed; an XOR gate with a configuration bit inverts the sum or not; the result goes to a D flip-flop and, on a bypass around it, to a multiplexer whose configuration bit chooses the registered or the combinational signal; a three-state buffer with an output enable drives the I/O pin. The chosen signal is also fed back to the AND array.');
    const yO = 103;
    const yM = 112;
    const or = S.gateIO('or', 104, yO, { h: 60, n: 4, ins: ['', '', '', ''], lead: 26, out: null });
    const x = S.gate('xor', 214, yM, { h: 36 });
    s += or.svg + S.wire([or.out, x.ins[0]]);
    s += S.text(22, 54, 'product terms', { size: 12.5, weight: 600, color: C.muted }) + S.text(22, 150, 'from the', { size: 12.5, weight: 600, color: C.muted }) + S.text(22, 166, 'AND array', { size: 12.5, weight: 600, color: C.muted });
    // polarity bit
    s += S.wire([[196, 166], [196, x.ins[1][1]], x.ins[1]], { color: C.acc }) + cfg(196, 172) + x.svg;
    s += S.text(196, 198, 'polarity', { size: 12.5, weight: 600, anchor: 'middle', color: C.acc });
    // flip-flop and bypass
    const ff = F.dff(318, yM - 19.2);
    const mx = F.mux(442, yM - 14.4, { h: 60, labels: ['', ''] });
    s += S.wire([x.out, ff.d]) + S.dot(284, yM) + S.wire([[284, yM], [284, 52], [420, 52], [420, mx.ins[0][1]], mx.ins[0]]);
    s += ff.svg + S.wire([ff.q, mx.ins[1]]) + mx.svg;
    s += S.wire([[300, 190], [300, ff.clk[1]], ff.clk]) + S.text(300, 206, 'clock', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    s += F.note(346, 44, 'bypass: combinational output', { weight: 500 }) + F.note(346, 174, 'D flip-flop', { weight: 500 });
    s += S.wire([[mx.sel[0], mx.sel[1]], [mx.sel[0], 166]], { color: C.acc }) + cfg(mx.sel[0], 172);
    s += S.text(mx.sel[0], 198, 'registered', { size: 12.5, weight: 600, anchor: 'middle', color: C.acc }) + S.text(mx.sel[0], 213, 'or not', { size: 12.5, weight: 600, anchor: 'middle', color: C.acc });
    // output buffer and pin
    const t = F.tri(546, mx.out[1], { h: 32 });
    s += S.wire([mx.out, t.in]) + S.wire([[t.en[0], 62], t.en], { color: C.acc }) + cfg(t.en[0], 56) + t.svg;
    s += S.text(t.en[0], 36, 'output enable', { size: 12.5, weight: 600, anchor: 'middle', color: C.acc });
    s += S.wire([t.out, [650, mx.out[1]]]) + '<rect x="650" y="' + (mx.out[1] - 9) + '" width="18" height="18" rx="3" style="fill:' + C.ink + '"/>';
    s += S.text(659, mx.out[1] - 18, 'I/O pin', { size: 12.5, weight: 700, anchor: 'middle' });
    // feedback
    const xf = 504;
    s += S.dot(xf, mx.out[1]) + S.wire([[xf, mx.out[1]], [xf, 236], [36, 236]]) + S.head(26, 236, Math.PI, { color: C.wire, head: 11 });
    s += S.text(270, 228, 'feedback to the AND array', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    s += cfg(548, 228) + S.text(562, 232.5, '= one configuration bit', { size: 12.5, weight: 600, color: C.acc });
    return s + S.close();
  }

  /* CPLD: four PAL-like function blocks with macrocells around a programmable interconnect matrix. */
  function cpldFig() {
    const W = 720;
    const H = 324;
    let s = S.open(W, H, 'A CPLD: four function blocks, each with an AND array and a column of macrocells, connected through a central programmable interconnect matrix, with I/O pins on the outside');
    const fb = (x, y, n, pinsLeft) => {
      const w = 200;
      const h = 134;
      let t = F.box(x, y, w, h, { rx: 8 });
      t += S.text(x + w / 2, y + 20, 'Function block ' + n, { size: 13.5, weight: 700, anchor: 'middle' });
      const ax = pinsLeft ? x + w - 96 : x + 14;
      const mxx = pinsLeft ? x + 22 : x + w - 70;
      t += S.rect(ax, y + 32, 82, 76, { fill: 'none', color: C.acc, width: 1.6, dash: '4 3', rx: 4 });
      t += S.text(ax + 41, y + 68, 'AND', { size: 12.5, weight: 700, anchor: 'middle', color: C.acc }) + S.text(ax + 41, y + 84, 'array', { size: 12.5, weight: 700, anchor: 'middle', color: C.acc });
      for (let k = 0; k < 4; k++) {
        const yy = y + 32 + k * 20;
        t += S.rect(mxx, yy, 48, 16, { rx: 3, color: C.ink, width: 1.3 });
        const px = pinsLeft ? x - 16 : x + w + 4;
        t += S.line(pinsLeft ? x : x + w, yy + 8, pinsLeft ? x - 6 : x + w + 6, yy + 8, { color: C.wire, width: 1.6 });
        t += '<rect x="' + px + '" y="' + (yy + 2) + '" width="12" height="12" rx="2" style="fill:' + C.ink + '"/>';
        t += pinsLeft ? S.arrow(ax, yy + 8, mxx + 50, yy + 8, { color: C.muted, width: 1.2, head: 5 }) : S.arrow(ax + 82, yy + 8, mxx - 2, yy + 8, { color: C.muted, width: 1.2, head: 5 });
      }
      t += S.text(mxx + 24, y + 125, 'macrocells', { size: 12, weight: 600, anchor: 'middle', color: C.muted });
      return t;
    };
    s += fb(44, 14, 1, true) + fb(44, 176, 2, true) + fb(476, 14, 3, false) + fb(476, 176, 4, false);
    s += F.box(280, 14, 160, 296, { color: C.acc, width: 2, rx: 8 });
    ['Programmable', 'interconnect', 'matrix'].forEach((t, i) => (s += S.text(360, 148 + i * 18, t, { size: 13.5, weight: 700, anchor: 'middle', color: C.acc })));
    [81, 243].forEach((y) => {
      s += S.arrow(246, y - 9, 278, y - 9, { color: C.acc, width: 2, head: 8 }) + S.arrow(278, y + 9, 246, y + 9, { color: C.acc, width: 2, head: 8 });
      s += S.arrow(442, y - 9, 474, y - 9, { color: C.acc, width: 2, head: 8 }) + S.arrow(474, y + 9, 442, y + 9, { color: C.acc, width: 2, head: 8 });
    });
    s += S.text(34, 167, 'I/O pins', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted }) + S.text(686, 167, 'I/O pins', { size: 12.5, weight: 700, anchor: 'middle', color: C.muted });
    return s + S.close();
  }

  /* Worked example: the eight cells of a 3-input LUT for F = AB + C and its INIT value. */
  function lutInitFig() {
    const W = 700;
    const H = 252;
    const x0 = 196;
    const pitch = 58;
    const cw = 44;
    const cx = (i) => x0 + i * pitch + cw / 2; // i = 0 is cell 7
    let s = S.open(W, H, 'The eight cells of a 3-input look-up table for F = A B + C, drawn from cell 7 on the left to cell 0 on the right. Each cell number is the address C B A in binary. Cells 7, 6, 5 and 4 hold 1 because C is 1; cell 3 holds 1 because A and B are both 1; cells 2, 1 and 0 hold 0. Read in fours, the bits 1111 1000 are the hexadecimal digits F and 8: INIT = 0xF8.');
    const lab = (y, t, o) => S.text(x0 - 18, y, t, Object.assign({ size: 12.5, weight: 600, anchor: 'end', color: C.muted }, o || {}));
    s += lab(27, 'cell = address') + lab(47, 'address bits C B A') + lab(86, 'stored bit', { color: C.ink, weight: 700, size: 13.5 }) + lab(131, 'why') + lab(192, 'hex digit');
    for (let i = 0; i < 8; i++) {
      const k = 7 - i;
      const a = k & 1;
      const b = (k >> 1) & 1;
      const c = (k >> 2) & 1;
      const f = (a & b) | c;
      s += S.text(cx(i), 28, String(k), { size: 14.5, weight: 700, anchor: 'middle', raw: true });
      s += S.text(cx(i), 47, '' + c + b + a, { size: 13, mono: true, anchor: 'middle', color: C.muted, raw: true });
      s += F.cells(cx(i) - cw / 2, 60, [String(f)], { w: cw, h: 40, size: 18, tint: () => (c ? C.acc : f ? C.ana : null), tintOpacity: 0.16 }).svg;
    }
    const br = (i1, i2, y, t, col) => {
      s += S.bracket(cx(i1) - cw / 2 + 2, cx(i2) + cw / 2 - 2, y, { depth: 7, color: col });
      s += S.text((cx(i1) + cx(i2)) / 2, y + 26, t, { size: 13, weight: 700, anchor: 'middle', color: col });
    };
    br(0, 3, 108, 'C = 1', C.acc);
    br(4, 4, 108, 'A = B = 1', C.ana);
    br(5, 7, 108, 'F = 0', C.muted);
    br(0, 3, 162, '1111 = F', C.ink);
    br(4, 7, 162, '1000 = 8', C.ink);
    s += S.text((cx(0) + cx(7)) / 2, 232, 'INIT = 1111 1000 = 0xF8', { size: 15, weight: 700, mono: true, anchor: 'middle', color: C.acc, raw: true });
    return s + S.close();
  }

  /* One logic cell (LUT, flip-flop, output multiplexer) and the CLB that groups several of them. */
  function logicCellFig() {
    const W = 740;
    const H = 268;
    let s = S.open(W, H, 'Left: one logic cell of an FPGA. Four inputs address a look-up table of 16 configuration bits; its output goes to a D flip-flop and, around it, to a multiplexer whose configuration bit chooses the registered or the direct output, which leaves for the routing. Right: a configurable logic block groups several such cells, here four, linked by a carry chain that runs straight from cell to cell.');
    const yM = 120;
    s += F.title(250, 24, 'One logic cell');
    ['A', 'B', 'C', 'D'].forEach((n, i) => {
      const y = 78 + i * 28;
      s += S.wire([[52, y], [86, y]]) + S.fx(46, y + 5, n, { anchor: 'end' });
    });
    s += F.box(86, 58, 104, 124, { rx: 8 }) + S.text(138, 84, '4-input LUT', { size: 13.5, weight: 700, anchor: 'middle' });
    for (let k = 0; k < 16; k++) s += F.area(100 + (k % 8) * 9.6, 100 + Math.floor(k / 8) * 12, 7.6, 9, C.acc, k % 3 === 0 || k === 7 || k === 13 ? 0.7 : 0.2, 1.5);
    s += S.text(138, 144, '16 configuration', { size: 12, weight: 600, anchor: 'middle', color: C.acc }) + S.text(138, 159, 'bits: a truth table', { size: 12, weight: 600, anchor: 'middle', color: C.acc });
    const ff = F.dff(250, yM - 19.2);
    const mx = F.mux(372, yM - 14.4, { h: 60, labels: ['', ''] });
    s += S.wire([[190, yM], ff.d]) + S.dot(220, yM) + S.wire([[220, yM], [220, 50], [352, 50], [352, mx.ins[0][1]], mx.ins[0]]);
    s += ff.svg + S.wire([ff.q, mx.ins[1]]) + mx.svg;
    s += S.wire([[234, 196], [234, ff.clk[1]], ff.clk]) + S.text(234, 212, 'clock', { size: 12.5, weight: 600, anchor: 'middle', color: C.muted });
    s += F.note(286, 42, 'bypass', { weight: 500 }) + F.note(278, 180, 'flip-flop', { weight: 500 });
    s += S.wire([[mx.sel[0], mx.sel[1]], [mx.sel[0], 172]], { color: C.acc }) + cfg(mx.sel[0], 178);
    s += S.text(mx.sel[0], 204, 'registered', { size: 12.5, weight: 600, anchor: 'middle', color: C.acc }) + S.text(mx.sel[0], 219, 'or not', { size: 12.5, weight: 600, anchor: 'middle', color: C.acc });
    s += S.arrow(mx.out[0], mx.out[1], 486, mx.out[1], { color: C.wire, width: 2 }) + S.text(mx.out[0] + 10, mx.out[1] - 10, 'to the routing', { size: 12.5, weight: 600, color: C.muted });
    s += F.divider(506, 14, 506, H - 14);
    // CLB
    s += F.title(626, 24, 'A CLB: several cells', { color: C.acc });
    s += F.box(538, 40, 176, 186, { fill: 'none', color: C.acc, width: 2, rx: 10 });
    for (let k = 0; k < 4; k++) {
      const y = 52 + k * 43;
      s += F.block(574, y, 60, 32, 'LUT', { size: 12.5, rx: 5 }) + F.block(646, y, 44, 32, 'FF', { size: 12.5, rx: 5 }) + S.wire([[634, y + 16], [646, y + 16]]);
    }
    s += S.arrow(556, 216, 556, 48, { color: C.ana, width: 2.2, head: 9 });
    s += S.text(620, 246, 'carry chain: straight from cell to cell', { size: 12.5, weight: 600, anchor: 'middle', color: C.ana });
    return s + S.close();
  }

  /* FPGA floor plan: columns of logic blocks, block RAM and DSP slices inside a ring of I/O blocks. */
  function fpgaFig() {
    const cols = ['clb', 'clb', 'ram', 'clb', 'clb', 'dsp', 'clb', 'clb', 'ram', 'clb'];
    const rows = 5;
    const cw = 50;
    const ch = 34;
    const gap = 10;
    const ox = 66;
    const oy = 46;
    const gw = cols.length * (cw + gap) - gap;
    const gh = rows * (ch + gap) - gap;
    const W = gw + 2 * ox;
    const H = gh + 2 * oy + 40;
    let s = S.open(W, H, 'Floor plan of an FPGA: a grid of configurable logic blocks with columns of block RAM and DSP slices, surrounded by a ring of I/O blocks');
    const kind = { clb: [C.ink, 'CLB'], ram: [C.acc, 'RAM'], dsp: [C.good, 'DSP'] };
    const tile = (x, y, w, h, col, t) => (col === C.ink ? S.rect(x, y, w, h, { rx: 5, color: C.ink, width: 1.4 }) : F.area(x, y, w, h, col, 0.2, 5) + S.rect(x, y, w, h, { rx: 5, fill: 'none', color: col, width: 1.8 })) +
      (t ? S.text(x + w / 2, y + h / 2 + 4.4, t, { size: 12, weight: col === C.ink ? 600 : 700, anchor: 'middle', color: col === C.ink ? C.muted : col }) : '');
    // the ring of I/O blocks
    s += S.rect(14, 10, W - 28, gh + 2 * oy - 20, { fill: 'none', color: C.line, width: 1.6, rx: 10 });
    const pad = (x, y, w, h) => F.area(x, y, w, h, C.warn, 0.3, 3) + S.rect(x, y, w, h, { fill: 'none', color: C.warn, width: 1.5, rx: 3 });
    for (let x = ox + 4; x < W - ox - 12; x += 30) s += pad(x, 17, 18, 13) + pad(x, gh + 2 * oy - 40, 18, 13);
    for (let y = oy + 2; y < oy + gh - 10; y += 30) s += pad(21, y, 13, 18) + pad(W - 34, y, 13, 18);
    cols.forEach((k, ci) => {
      const x = ox + ci * (cw + gap);
      if (k === 'clb') {
        for (let r = 0; r < rows; r++) s += tile(x, oy + r * (ch + gap), cw, ch, C.ink, 'CLB');
      } else {
        // hard blocks are taller than a logic block
        for (let r = 0; r + 1 < rows; r += 2) s += tile(x, oy + r * (ch + gap), cw, 2 * ch + gap, kind[k][0], kind[k][1]);
        s += tile(x, oy + 4 * (ch + gap), cw, ch, kind[k][0], '');
      }
      if (ci) s += S.line(x - gap / 2, oy - 6, x - gap / 2, oy + gh + 6, { color: C.muted, width: 1, dash: '2 4' });
    });
    // legend
    const ly = H - 16;
    let lx = 30;
    [[C.ink, 'logic block (LUTs + flip-flops)', 232], [C.acc, 'block RAM', 106], [C.good, 'DSP slice', 100], [C.warn, 'I/O block', 96]].forEach(([col, t, w]) => {
      s += tile(lx, ly - 11, 16, 14, col, '') + S.text(lx + 23, ly + 1, t, { size: 12.5, weight: 600, color: C.muted });
      lx += w;
    });
    s += S.line(lx + 4, ly - 12, lx + 4, ly + 4, { color: C.muted, width: 1, dash: '2 4' }) + S.text(lx + 12, ly + 1, 'routing channel', { size: 12.5, weight: 600, color: C.muted });
    return s + S.close();
  }

  /* Power-up of a CPLD (configuration in flash) and of an SRAM-based FPGA (bitstream loaded first). */
  function powerUpFig() {
    const W = 720;
    const H = 262;
    const xp = 214;
    const xe = 696;
    let s = S.open(W, H, 'Two time lines that start when power is applied. A CPLD keeps its configuration in on-chip flash and works at once. An SRAM-based FPGA is blank at power-up: it first loads its bitstream from a flash memory chip into its configuration SRAM, which takes from milliseconds to a second, and only then works.');
    const seg = (x1, x2, y, col, t, tcol) => F.area(x1, y, x2 - x1, 34, col, 0.2, 5) + S.rect(x1, y, x2 - x1, 34, { fill: 'none', color: col, width: 1.6, rx: 5 }) + S.text((x1 + x2) / 2, y + 21.5, t, { size: 12.5, weight: 700, anchor: 'middle', color: tcol || col });
    s += S.line(xp, 30, xp, 214, { color: C.ink, width: 1.6, dash: '4 4' }) + S.text(xp, 22, 'power on', { size: 13, weight: 700, anchor: 'middle' });
    s += S.text(xp - 16, 60, 'CPLD', { size: 13.5, weight: 700, anchor: 'end' }) + S.text(xp - 16, 77, 'configuration in on-chip flash', { size: 12, weight: 500, anchor: 'end', color: C.muted });
    s += seg(xp, xe, 48, C.good, 'working from the first moment');
    s += S.text(xp - 16, 126, 'SRAM-based FPGA', { size: 13.5, weight: 700, anchor: 'end' }) + S.text(xp - 16, 143, 'configuration in SRAM cells', { size: 12, weight: 500, anchor: 'end', color: C.muted });
    s += seg(xp, 440, 114, C.ana, 'loading the bitstream') + seg(444, xe, 114, C.good, 'working');
    s += S.text(272, 168, 'takes milliseconds to about a second', { size: 12.5, weight: 700, color: C.ana });
    // where the bitstream comes from
    s += F.block(54, 176, 118, 46, ['flash memory', 'chip'], { size: 12.5, rx: 6 });
    s += S.wire([[172, 199], [248, 199], [248, 152]], { color: C.ana, width: 2 }) + S.head(248, 150, -Math.PI / 2, { color: C.ana, head: 10 });
    s += S.text(60, 240, 'holds the bitstream while the power is off', { size: 12, weight: 500, color: C.muted });
    s += S.arrow(xe - 70, H - 14, xe, H - 14, { color: C.muted, width: 1.4, head: 7 }) + S.text(xe - 76, H - 10, 'time', { size: 12, anchor: 'end', color: C.muted });
    return s + S.close();
  }

  EL.lesson({
    id: 'programmable-logic',
    subcategory: 'logic-families',
    title: 'PLAs, CPLDs and FPGAs',
    summary: 'Logic you can rewire without a soldering iron: PLA and PAL arrays that implement sums of products, CPLDs built from macrocells, and FPGAs whose look-up tables are tiny memories holding truth tables — plus the bitstream, the design flow and when to choose an FPGA, a microcontroller or an ASIC.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Explain why programmable logic replaced boards full of fixed-function chips',
      'Program a PLA or a PAL from sum-of-products expressions and explain how the two differ',
      'Describe a CPLD with macrocells and the parts of an FPGA: LUTs, flip-flops, CLBs, routing, I/O blocks, block RAM and DSP slices',
      'Work out the contents of a look-up table and explain how an SRAM bitstream configures an FPGA',
      'Outline the FPGA design flow and choose between an FPGA, a microcontroller and an ASIC for a task',
    ],
    references: [
      { book: 'brown', where: 'Appendix B, sections B.6 Programmable Logic Devices (B.6.1 PLA, B.6.2 PAL, B.6.3 Programming of PLAs and PALs, B.6.4 CPLDs, B.6.5 FPGAs), B.7 Custom Chips, Standard Cells, and Gate Arrays and B.10 Implementation Details for SPLDs, CPLDs, and FPGAs' },
      { book: 'brown', where: 'Chapter 10, sections 10.1 Synthesis and 10.2 Physical Design (placement, routing, timing analysis)' },
      { book: 'mano', where: 'Chapter 5, section 5-2 Programmable Implementation Technologies (read-only memory, PLA, PAL devices, field-programmable gate array)' },
      { book: 'hwang', where: 'Chapter 5, sections 5.7 Using PLAs to Implement a Function, 5.8 Using PALs to Implement a Function, 5.9 Complex Programmable Logic Device (CPLD) and 5.10 Field Programmable Gate Array (FPGA)' },
      { book: 'merrick', where: 'Chapter 1, Meet the FPGA (FPGAs vs. microcontrollers vs. ASICs); Chapter 3, Boolean Algebra and the Look-Up Table; Chapter 7, Synthesis, Place and Route, and Crossing Clock Domains; Chapter 9, Useful FPGA Primitives (block RAM, DSP blocks)' },
      { book: 'kleitz', where: 'Chapter 4, Programmable Logic Devices: CPLDs and FPGAs with VHDL Design (4-1 PLD Design Flow, 4-2 PLD Architecture, 4-5 FPGA Applications)' },
      { book: 'maini', where: 'Chapter 9, Programmable Logic Devices (9.1 to 9.10)' },
      { book: 'sarkar', where: 'Chapter 6, Application (6.15 Programmable Logic Array)' },
      { book: 'scherz', where: 'Chapter 14, Programmable Logic (14.1 Programmable Logic, 14.2 FPGAs)' },
    ],
    tags: ['programmable logic', 'PLA', 'PAL', 'GAL', 'CPLD', 'macrocell', 'FPGA', 'LUT', 'CLB', 'bitstream', 'synthesis', 'place and route', 'ASIC'],
    blocks: [
      {
        type: 'text',
        md:
          'Open a computer from around 1980 and you find a board covered with dozens of small logic chips — gates, flip-flops, multiplexers — joined by copper traces. Every change to the logic meant cutting traces and soldering wires. **[[Programmable logic device|Programmable logic]]** puts a large amount of *uncommitted* logic and a large number of *switchable* connections into one chip. You decide what it does by programming those switches, and you can usually change your mind later.\n\n' +
          'Think of it as a breadboard inside a chip: the components are already there, and instead of pushing wires into holes you load a pattern of bits that says which connections exist. This lesson goes from the simplest such chips, which implement a [[Sum of products|sum of products]] directly, to [[FPGA|FPGAs]] with millions of logic cells.',
      },
      { type: 'text', md: '## PLA and PAL: sums of products in silicon' },
      {
        type: 'text',
        md:
          'Every Boolean function can be written as a sum of products, so a chip that offers **AND gates followed by OR gates** with programmable connections can implement any function — as long as it has enough of them. In a **[[PLA|programmable logic array]]** (PLA):\n\n' +
          '* every input enters as a true and a complemented line;\n' +
          '* the **AND plane** is a grid where each horizontal *product line* can be connected to any of these input lines — the connections chosen form one product term;\n' +
          '* the **OR plane** is a second grid where each output can be connected to any of the product lines.\n\n' +
          'In drawings a cross (×) marks a connection that is made. In early devices every crosspoint was a tiny fuse, and programming meant blowing the fuses that were *not* wanted; later devices use EEPROM or flash cells that can be erased and reprogrammed.',
      },
      {
        type: 'sim',
        id: 'pla-array',
        params: { mode: 'pla', preset: 'fa' },
        caption: 'A PLA with 3 inputs, 8 product terms and 2 outputs, programmed as a full adder (F1 = sum, F2 = carry). Click crosspoints to change the connections and watch the expressions and the truth table update. Load the shared-term example, then switch to PAL and compare how many products each needs.',
      },
      {
        type: 'text',
        md:
          'Two programmable planes make a PLA flexible but also slow and large. The **[[PAL]]** (programmable array logic) keeps the programmable AND plane but **fixes the OR plane**: each output is wired to its own small group of product terms. A PAL is faster and cheaper, but a product that two outputs need must be programmed twice, and no output can use more products than its group has.\n\n' +
          'Practical PALs, and their erasable successors called GALs, add a **[[Macrocell|macrocell]]** after each OR gate: a [[Flip-flop|flip-flop]] that can be used or bypassed, a choice of output polarity and an output enable. With registered outputs fed back into the AND plane, one small chip could hold a complete state machine. For years such chips were the standard “glue logic” between processors, memories and peripherals.',
      },
      {
        type: 'figure',
        svg: macrocellFig(),
        caption: 'One macrocell. Three configuration bits decide how the sum of products leaves the chip: inverted or not, through the flip-flop or around it, and whether the pin is driven at all. The feedback lets a product term use a registered output, which is what a state machine needs.',
      },
      {
        type: 'formula',
        tex: R`N_{PLA} = 2n \cdot p + p \cdot m \qquad\qquad N_{PAL} = 2n \cdot p`,
        caption: 'Number of programmable crosspoints',
        where: [
          ['n', 'number of inputs (each gives a true and a complemented line)'],
          ['p', 'number of product terms'],
          ['m', 'number of outputs (OR plane, programmable only in a PLA)'],
        ],
      },
      {
        type: 'example',
        title: 'Sharing a product term',
        problem: R`Implement $F_1 = AB + A\overline{C}$ and $F_2 = AB + BC$ in a PLA and in a PAL with four products per output. How many product terms and AND-plane connections does each use?`,
        steps: [
          R`The distinct products are $AB$, $A\overline{C}$ and $BC$ — two literals each.`,
          R`PLA: program the three products once and connect $AB$ to both outputs in the OR plane: **3 products**, 6 AND-plane connections, 4 OR-plane connections.`,
          R`PAL: $F_1$ gets $AB$ and $A\overline{C}$ in its own group, $F_2$ gets a second copy of $AB$ and $BC$ in its group: **4 products**, 8 AND-plane connections; the OR plane is fixed.`,
        ],
        answer: 'PLA: 3 products (one shared). PAL: 4 products, because AB must appear in both output groups.',
      },
      {
        type: 'figure',
        svg: plaPalFig(),
        caption: 'The example in both devices; each × is a programmed connection. In the PLA the product line A·B is crossed to both output lines of the OR plane. The PAL has no OR plane to program: every OR gate is wired to its own four product lines, so A·B takes one line in each group.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A PLA has 4 inputs, 10 product terms and 3 outputs. How many programmable crosspoints does it have in total?',
          answer: 110,
          tolerance: 0,
          calc: '2*4*10+10*3',
          explain: 'AND plane: 2 × 4 = 8 input lines × 10 products = 80. OR plane: 10 products × 3 outputs = 30. Total **110**.',
        },
      },
      { type: 'text', md: '## CPLDs: many PALs and a switch matrix' },
      {
        type: 'text',
        md:
          'A single PAL is small. Making one huge AND array would be slow and wasteful, so a **[[CPLD]]** (complex programmable logic device) puts several PAL-like **function blocks** — each with its own AND array and typically 16 macrocells — on one chip and joins them with a **programmable interconnect matrix** that can bring any output or input pin to any block.\n\n' +
          'CPLDs keep their configuration in on-chip flash, so they work the instant power is applied, and because every signal crosses the same matrix their timing is predictable from the datasheet. Sizes range from a few dozen to several hundred macrocells — enough for address decoders, power-up sequencers, bus interfaces and other glue logic, but not for large designs.',
      },
      {
        type: 'figure',
        svg: cpldFig(),
        caption: 'Structure of a CPLD. Each function block is a PAL-like AND array feeding macrocells (OR gate, flip-flop, output control); the central matrix routes signals between blocks and pins.',
      },
      { type: 'text', md: '## FPGAs: truth tables in memory' },
      {
        type: 'text',
        md:
          'An [[FPGA]] (field-programmable gate array) takes a different approach. Instead of building functions from AND and OR gates, it **stores truth tables**. A **[[Look-up table|look-up table]]** (LUT) with $k$ inputs is a tiny memory of $2^k$ bits followed by a tree of multiplexers. The inputs act as the **address**: they select one stored bit, and that bit is the output. Fill the memory with the truth table of a function and the LUT *is* that function — any function of $k$ inputs, with the same delay whatever the function.\n\n' +
          'Older FPGAs used 4-input LUTs (16 bits); most current ones use 6-input LUTs (64 bits), which can often also be split into two smaller LUTs.',
      },
      {
        type: 'formula',
        tex: R`\text{bits} = 2^{k} \qquad\qquad \text{functions} = 2^{2^{k}}`,
        caption: 'Size of a k-input LUT and the number of different functions it can hold',
        where: [
          ['k', 'number of LUT inputs'],
          ['2^k', 'rows of the truth table = memory cells'],
          ['2^{2^k}', 'different truth tables, e.g. 65,536 for $k = 4$'],
        ],
      },
      {
        type: 'sim',
        id: 'fpga-lut',
        params: { mode: 'lut', preset: 'maj3' },
        caption: 'A 4-input LUT holding the majority function of A, B and C. Click the input pads to change the address and follow the highlighted path through the multiplexer tree. Click cells to change the stored truth table, or choose another preset and read its INIT value.',
      },
      {
        type: 'example',
        title: 'Filling a LUT',
        problem: R`Find the 8-bit contents (INIT value) of a 3-input LUT for $F = A\,B + C$. Address bit 0 is A, bit 1 is B and bit 2 is C; cell 7 is the most significant bit of INIT.`,
        steps: [
          R`Address $k = 4C + 2B + A$. $F = 1$ when $C = 1$ (addresses 4, 5, 6, 7) or when $A = B = 1$ (addresses 3 and 7).`,
          'Cells 3, 4, 5, 6, 7 hold 1; cells 0, 1, 2 hold 0.',
          'Written from cell 7 down to cell 0: `1111 1000`.',
          'In hexadecimal: **0xF8**.',
        ],
        answer: 'INIT = 1111 1000 = 0xF8',
      },
      {
        type: 'figure',
        svg: lutInitFig(),
        caption: 'The example cell by cell. The cell number is the address C B A read as a binary number, and INIT lists the stored bits from cell 7 down to cell 0, so it can be read in hexadecimal four cells at a time.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 2-input LUT (address = 2B + A) holds INIT = `0x8` (binary 1000). Which gate does it implement?',
          choices: ['AND', 'OR', 'XOR', 'NAND'],
          answer: 0,
          explain: 'Only cell 3 (A = B = 1) holds a 1, so the output is 1 only when both inputs are 1: an **AND** gate. OR would be 0xE, XOR 0x6 and NAND 0x7.',
        },
      },
      {
        type: 'text',
        md:
          '### Logic blocks, routing and hard blocks\n\n' +
          'LUTs come in groups. A **[[CLB|configurable logic block]]** (vendors also say *slice*, *logic element* or *logic cell*) holds several LUTs, a [[Flip-flop|flip-flop]] after each LUT output that can be used or bypassed, multiplexers to combine LUTs into wider functions, and a fast **carry chain** for adders and counters. A design of thousands of gates becomes thousands of LUTs and flip-flops spread over a grid of CLBs.\n\n' +
          'Between the CLBs run **routing channels** full of wire segments, joined at **switch boxes**. Each switch is a transistor controlled by one memory bit. Routing takes up most of the chip area and, in fast designs, often more of the delay than the logic itself — the [[Critical path|critical path]] of an FPGA design is usually a mix of LUT delays and wire delays.\n\n' +
          'Around the edge sit **I/O blocks** that can be configured for many electrical standards (3.3 V or 1.8 V LVCMOS, differential LVDS and more), with programmable drive strength, pull-up resistors and input/output flip-flops. And spread through the grid are **hard blocks** that would be wasteful to build from LUTs:',
      },
      {
        type: 'figure',
        svg: logicCellFig(),
        caption: 'A logic cell is the FPGA’s counterpart of a macrocell: a small truth table instead of a wide sum of products, followed by the same optional flip-flop. A CLB packs several cells and gives them a carry chain that does not go through the general routing.',
      },
      {
        type: 'table',
        caption: 'Building blocks of a typical FPGA',
        head: ['Block', 'What it is', 'Typical use'],
        rows: [
          ['LUT + flip-flop', 'small truth-table memory plus a register', 'all general logic and state'],
          ['[[CLB]]', 'a group of LUTs, flip-flops, muxes and carry logic', 'the repeated tile of the logic fabric'],
          ['Routing', 'wire segments and switch boxes set by memory bits', 'connecting everything to everything'],
          ['I/O block', 'configurable pin driver and receiver', 'interfacing to other chips and voltage standards'],
          ['[[Block RAM]]', 'dedicated memory, kilobits per block', 'buffers, FIFOs, large tables'],
          ['[[DSP slice]]', 'hard multiplier with adder/accumulator', 'filters, signal and image processing'],
          ['Clock manager (PLL)', 'frequency synthesis and clock clean-up', 'creating the internal clocks'],
        ],
      },
      {
        type: 'figure',
        svg: fpgaFig(),
        caption: 'Floor plan of an FPGA (simplified): columns of logic blocks interleaved with columns of block RAM and DSP slices, surrounded by I/O blocks. Routing channels run between all columns.',
      },
      {
        type: 'sim',
        id: 'fpga-lut',
        params: { mode: 'fabric' },
        caption: 'Zoom out to the fabric: logic blocks, routing channels with two tracks each, switch boxes and I/O pads. Click a source and a destination to route a signal; each lit switch box is a set of configuration bits. Route several nets through the same area and watch it run out of tracks.',
      },
      { type: 'text', md: '## The bitstream' },
      {
        type: 'text',
        md:
          'Every LUT bit, every routing switch, every I/O setting and the initial contents of every block RAM are set by configuration memory. Together these bits form the **[[Bitstream|bitstream]]** — from a few hundred kilobytes for a small FPGA to hundreds of megabytes for the largest.\n\n' +
          'In most FPGAs the configuration memory is **SRAM**, which is fast and built with the same process as the logic, but **volatile**: it forgets everything when the power goes off. So at every power-up the FPGA first loads its bitstream, usually from a small flash memory chip next to it (or from a processor, or over a JTAG cable during development). This takes from milliseconds to a second, and it means the design can be replaced simply by storing a new file — even in a product already in the field. Some FPGA families keep their configuration in on-chip flash and start instantly, and one-time-programmable *antifuse* devices are used where radiation could corrupt SRAM, for example in space.',
      },
      {
        type: 'figure',
        svg: powerUpFig(),
        caption: 'What “volatile” means in practice. A CPLD wakes up configured; an SRAM-based FPGA first has to read its bitstream from the flash chip beside it, and its pins do nothing useful until that is done.',
      },
      { type: 'text', md: '## From idea to bitstream: the design flow' },
      {
        type: 'steps',
        title: 'FPGA design flow',
        items: [
          { title: 'Describe the hardware', md: 'Write the design in a hardware description language ([[HDL]]) such as Verilog or VHDL. You describe circuits that all work at the same time, not a list of instructions.' },
          { title: 'Simulate', md: 'Run the HDL in a simulator with a testbench that applies inputs and checks outputs. Most bugs are found here, where every internal signal is visible.' },
          { title: 'Synthesize', md: '**[[Synthesis]]** translates the HDL into a netlist of the FPGA’s primitives — LUTs, flip-flops, block RAM, DSP slices — and optimizes the logic.' },
          { title: 'Place and route', md: '**[[Place and route]]** assigns every primitive to a real site on the chip and chooses the wires and switches between them.' },
          { title: 'Check the timing', md: 'Static timing analysis adds up LUT and wire delays along every path between flip-flops and compares them with the clock period. A failing critical path means changing the design or the constraints.' },
          { title: 'Generate and load the bitstream', md: 'The tools write the bitstream; you load it into the FPGA (or its flash chip) and test the design on real hardware.' },
        ],
      },
      {
        type: 'code',
        caption: 'A registered 2-out-of-3 majority voter. Synthesis turns the line that computes m into a single 3-input LUT, and the clocked process (the always block in Verilog) into one flip-flop.',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            '\n' +
            'entity vote3 is\n' +
            '  port (\n' +
            '    clk     : in  std_logic;\n' +
            '    a, b, c : in  std_logic;\n' +
            '    y       : out std_logic\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of vote3 is\n' +
            '  signal m : std_logic;\n' +
            'begin\n' +
            '  m <= (a and b) or (a and c) or (b and c);  -- one LUT\n' +
            '  process (clk)\n' +
            '  begin\n' +
            '    if rising_edge(clk) then\n' +
            '      y <= m;                                -- one flip-flop\n' +
            '    end if;\n' +
            '  end process;\n' +
            'end architecture;' },
          { lang: 'verilog', code:
            'module vote3 (\n' +
            '  input  wire clk,\n' +
            '  input  wire a, b, c,\n' +
            '  output reg  y\n' +
            ');\n' +
            '  wire m = (a & b) | (a & c) | (b & c);  // one LUT\n' +
            '  always @(posedge clk)\n' +
            '    y <= m;                              // one flip-flop\n' +
            'endmodule' },
        ],
      },
      { type: 'text', md: '## FPGA, microcontroller or ASIC?' },
      {
        type: 'table',
        caption: 'Three ways to put logic into a product',
        head: ['', 'Microcontroller', 'FPGA', 'ASIC'],
        rows: [
          ['How it works', 'a processor runs a program, one instruction after another', 'configurable hardware; everything runs in parallel', 'custom hardware fixed at manufacture'],
          ['Timing', 'microseconds, depends on the software', 'nanoseconds, exact to the clock cycle', 'fastest'],
          ['Development', 'easiest (C, Python…)', 'harder: HDL, timing closure', 'hardest: months to years'],
          ['One-time cost', 'very low', 'low', 'very high (masks, verification)'],
          ['Cost per unit', 'low', 'medium to high', 'lowest at high volume'],
          ['Change after shipping', 'new firmware', 'new bitstream', 'impossible — new chip'],
          ['Typical uses', 'control, user interfaces, most gadgets', 'video, radio, fast interfaces, prototypes of ASICs', 'phones, graphics, mass-market products'],
        ],
      },
      {
        type: 'text',
        md: 'A useful rule: if the job is a sequence of decisions that a processor can do fast enough, use a microcontroller. If it needs many things to happen at once with exact timing — processing every sample of a fast signal, driving many pins in lock-step, custom high-speed interfaces — use an FPGA. Only when the volumes are huge, or power and speed requirements cannot be met any other way, is an **[[ASIC]]** worth its enormous one-time cost; FPGAs are then often used to prototype it. Many systems combine them: FPGAs with built-in processor cores are common.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A product must take in 100 million samples per second from a fast converter, filter them and drive a custom serial link with exact timing. About 2,000 units will be built, and the filter may need updates after delivery. Which is the most sensible choice?',
          choices: ['An FPGA', 'A small microcontroller', 'An ASIC', 'A CPLD'],
          answer: 0,
          explain: 'The rates and exact timing call for parallel hardware, the volume is far too small to pay for an ASIC, and updates are easy with a new bitstream. A CPLD is far too small for a digital filter, and a small microcontroller is far too slow.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'Programmable logic replaces many fixed-function chips with one chip whose connections are set by programming.',
          R`A PLA has programmable AND and OR planes, so products can be shared; a PAL has a fixed OR plane and is simpler and faster. Crosspoints: $2n \cdot p + p \cdot m$ for a PLA.`,
          'A CPLD combines several PAL-like function blocks with macrocells (OR gate + flip-flop + output control) through an interconnect matrix; it is non-volatile and has predictable timing.',
          R`An FPGA implements logic in look-up tables: a $k$-input LUT is a $2^k$-bit memory addressed by its inputs, so it can hold any of $2^{2^k}$ functions.`,
          'CLBs (LUTs, flip-flops, carry logic) sit in a sea of programmable routing, surrounded by I/O blocks, with block RAM, DSP slices and clock managers as hard blocks.',
          'An SRAM-based FPGA loads its bitstream (LUT contents, routing switches, I/O settings) at every power-up.',
          'Design flow: HDL → simulation → synthesis → place and route → timing analysis → bitstream → hardware test.',
          'Microcontroller for sequential control, FPGA for parallel, precisely timed hardware at moderate volume, ASIC for huge volumes or extreme performance.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'In a PLA, which parts are programmable?',
        choices: ['Both the AND plane and the OR plane', 'Only the AND plane', 'Only the OR plane', 'Neither — only the output flip-flops'],
        answer: 0,
        explain: 'Both planes of a PLA are programmable. A PAL has a programmable AND plane and a fixed OR plane; a PROM is the opposite (fixed AND decoder, programmable OR).',
      },
      {
        type: 'numeric',
        q: 'How many programmable crosspoints does a PLA with 5 inputs, 12 product terms and 4 outputs have?',
        answer: 168,
        tolerance: 0,
        calc: '2*5*12+12*4',
        explain: 'AND plane: 2 × 5 × 12 = 120. OR plane: 12 × 4 = 48. Total **168**.',
      },
      {
        type: 'tf',
        q: 'In a PAL, one product term can be shared by two outputs.',
        answer: false,
        explain: 'The OR plane of a PAL is fixed: each product line belongs to exactly one output. A product both outputs need has to be programmed twice.',
      },
      {
        type: 'mcq',
        q: 'What is stored in the 16 memory cells of a 4-input LUT?',
        choices: ['The truth table of the function, one output bit per input combination', 'The 16 most recent input values', 'The routing switches around the LUT', 'The four input values and their complements'],
        answer: 0,
        explain: 'The inputs address the memory; cell $k$ holds the output for input combination $k$. The 16 cells are the truth table.',
      },
      {
        type: 'numeric',
        q: 'How many different Boolean functions can a 3-input LUT implement?',
        answer: 256,
        tolerance: 0,
        calc: '2^(2^3)',
        explain: 'It has $2^3 = 8$ cells, each 0 or 1, so $2^8 = $ **256** different truth tables.',
      },
      {
        type: 'text',
        q: 'A 2-input LUT uses address = 2B + A and INIT bit $k$ = output for address $k$. Give the INIT value in hexadecimal for an XOR gate.',
        answer: ['0x6', '6', '0x06', '06', '6h', '0110', '6₁₆'],
        calc: { base: 'bin', value: '0110', to: 'hex' },
        placeholder: 'e.g. 0x9',
        explain: 'XOR is 1 for addresses 1 (A = 1, B = 0) and 2 (A = 0, B = 1): bits 1 and 2 set → `0110` = **0x6**.',
      },
      {
        type: 'match',
        q: 'Match each device with its description.',
        pairs: [
          ['PLA', 'programmable AND plane and programmable OR plane'],
          ['PAL', 'programmable AND plane, fixed OR plane'],
          ['CPLD', 'PAL-like function blocks with macrocells and an interconnect matrix, non-volatile'],
          ['FPGA', 'LUT-based logic blocks in programmable routing, usually configured from SRAM'],
        ],
        explain: 'The devices grow from single SOP arrays (PLA, PAL) to collections of them (CPLD) to the LUT-based fabric of an FPGA.',
      },
      {
        type: 'order',
        q: 'Put the steps of the FPGA design flow in order.',
        items: ['Write the design in an HDL', 'Simulate it with a testbench', 'Synthesize it into LUTs and flip-flops', 'Place and route it', 'Run timing analysis and generate the bitstream', 'Load the bitstream and test on hardware'],
        explain: 'Describe, verify in simulation, map to primitives, place them and wire them up, check timing and write the configuration, then test on the real chip.',
      },
      {
        type: 'multi',
        q: 'What does an FPGA bitstream contain? Select all that apply.',
        choices: ['The contents of every LUT', 'The settings of the routing switches', 'The electrical standard of each I/O pin', 'The HDL source code of the design'],
        answer: [0, 1, 2],
        explain: 'The bitstream is the complete configuration: LUT contents, routing switches, I/O settings and memory initial values. The HDL source is not in it — the tools translated it long before.',
      },
      { type: 'gen', exercise: 'lut-contents' },
    ],
  });
})();
