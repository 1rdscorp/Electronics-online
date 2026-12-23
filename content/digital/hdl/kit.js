/* Digital → HDL & FPGA design — shared helpers for the HDL lessons (EL.hdlKit).
 *
 * Uses EL.blocksKit, EL.regKit, EL.fsmKit and EL.dlogic read-only.
 *   H.svg            SVG helpers for lesson figures: EL.fsmKit.svg plus box, mono, mux, and the figure builders
 *                    of the HDL lessons (blocks, flip-flops, gates of EL.dlogic.svg, bit cells, code panels,
 *                    timing diagrams): see "SVG: lesson-figure builders" below
 *   H.fig            whole figures shared by the VHDL and the Verilog lesson
 *   H.text()         plain canvas text — no subscript parsing, so `std_logic` and `y_reg` stay intact
 *   H.tokens()       split a listing into lines of [class, text] tokens (from EL.highlight)
 *   H.code()         draw a listing on the canvas in the site's code colors, with marked lines,
 *                    a pointer arrow and notes at the end of lines
 *   H.lang(), H.setLang(), H.onLang()   the site-wide VHDL | Verilog preference
 *   H.STD, H.RES, H.resolve()            std_logic values and the IEEE 1164 resolution table
 *   H.levelCol()     color for a std_logic / Verilog value
 *   H.box()          a named value box (register, signal, variable)
 *   H.mux(), H.latchBox()  multiplexer and D-latch symbols
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const H = (EL.hdlKit = {});
  const TH = () => EL.theme();

  H.bin = (n, w) => (n >>> 0).toString(2).padStart(w, '0').slice(-w);
  H.ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  H.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  H.rgba = (c, a) => K.rgba(c, a);

  /* ------------------------------------------------------------------ SVG */
  const S = Object.create(EL.fsmKit.svg);
  H.svg = S;
  /** Rounded box with a title and an optional second line. */
  S.box = (x, y, w, h, title, sub, o = {}) =>
    S.rect(x, y, w, h, { r: o.r == null ? 8 : o.r, col: o.col || 'var(--c-ink)', fill: o.fill, dash: o.dash, w: o.w }) +
    S.text(x + w / 2, y + h / 2 + (sub ? -3 : 4.5), title, { anchor: 'middle', size: o.size || 13, w: 700, col: o.tcol || 'var(--c-ink)' }) +
    (sub ? S.text(x + w / 2, y + h / 2 + 14, sub, { anchor: 'middle', size: o.subSize || 11.5, w: 500, col: 'var(--c-muted)', mono: o.mono }) : '');
  /** Plain monospace text: no subscript parsing, spaces kept (code lines). */
  S.mono = (x, y, s, o = {}) => S.text(x, y, s, Object.assign({}, o, { mono: true, raw: true, pre: true }));
  /** Rounded box with a monospace title (type and signal names: no subscript parsing) and a second line. */
  S.boxMono = (x, y, w, h, title, sub, o = {}) =>
    S.rect(x, y, w, h, { r: o.r == null ? 8 : o.r, col: o.col || 'var(--c-ink)', fill: o.fill }) +
    S.mono(x + w / 2, y + h / 2 + (sub ? -3 : 4.5), title, { anchor: 'middle', size: o.size || 13, w: 700, col: o.tcol || 'var(--c-ink)' }) +
    (sub ? S.text(x + w / 2, y + h / 2 + 14, sub, { anchor: 'middle', size: o.subSize || 11.5, w: 500, col: 'var(--c-muted)' }) : '');
  /** 2-to-1 (or n-to-1) multiplexer trapezoid, inputs on the left, select at the bottom. Returns {svg, ins, out, sel}. */
  S.mux = (x, y, w, h, n, o = {}) => {
    const k = Math.max(6, w * 0.32);
    let s = '<path d="M' + x + ' ' + y + ' L' + (x + w) + ' ' + (y + k) + ' L' + (x + w) + ' ' + (y + h - k) + ' L' + x + ' ' + (y + h) + ' Z" style="fill:var(--c-panel);stroke:' + (o.col || 'var(--c-ink)') + ';stroke-width:1.8;stroke-linejoin:round"/>';
    const ins = [];
    for (let i = 0; i < n; i++) {
      const yy = Math.round((y + (h * (i + 0.5)) / n) * 10) / 10;
      ins.push([x, yy]);
      if (o.numbers !== false) s += S.text(x + 5, yy + 4, String(o.labels ? o.labels[i] : i), { size: 10, w: 600, col: 'var(--c-muted)' });
    }
    return { svg: s, ins, out: [x + w, y + h / 2], sel: [x + w / 2, y + h - k / 2] };
  };

  /* ------------------------------------------------------------------ SVG: lesson-figure builders
   * The figures of the HDL lessons share the look of the logic and FPGA lessons (EL.dlogic.svg): 2 px lines,
   * 12–14 px labels, accent blue for the thing being explained, purple for clocks, muted gray for notes,
   * titled panels for comparisons. Colors are CSS variables only. Points are [x, y] pairs.
   *   S.C (colors), S.close, S.lbl / S.title / S.note / S.sig (text that keeps underscores),
   *   S.wire, S.tint, S.blk, S.divider, S.dff, S.lgate, S.sel (multiplexer), S.tri (tri-state buffer),
   *   S.bits (bit cells), S.busmark, S.under (bracket with a label), S.listing (a code panel),
   *   S.waves (timing diagram as a fragment).
   */
  const DS = EL.dlogic.svg;
  const n1 = (v) => Math.round(v * 10) / 10;
  const C = (S.C = {
    ink: 'var(--c-ink)', wire: 'var(--c-wire)', mut: 'var(--c-muted)', panel: 'var(--c-panel)', line: 'var(--c-line)', bg: 'var(--c-sim-bg)',
    acc: 'var(--c-accent)', an: 'var(--c-analog)', good: 'var(--c-good)', bad: 'var(--c-bad)', warn: 'var(--c-warn)', clk: 'var(--c-field)',
  });
  S.close = () => '</svg>';
  /** Plain label: no `_` or `~` parsing, so signal names keep their underscores. o: {anchor, size (13), w (500), col, mono} */
  S.lbl = (x, y, s, o = {}) => S.text(n1(x), n1(y), s, Object.assign({ size: 13, w: 500 }, o, { raw: true, pre: !!o.mono }));
  /** Panel title (bold, centered), a muted note, and a signal name (monospace, semi-bold). */
  S.title = (x, y, s, o = {}) => S.lbl(x, y, s, Object.assign({ size: 13.5, w: 700, anchor: 'middle' }, o));
  S.note = (x, y, s, o = {}) => S.lbl(x, y, s, Object.assign({ size: 12.5, col: C.mut }, o));
  S.sig = (x, y, s, o = {}) => S.lbl(x, y, s, Object.assign({ size: 12.5, w: 600, mono: true }, o));
  const poly = (pts) => pts.map((p) => n1(p[0]) + ',' + n1(p[1])).join(' ');
  /** Signal wire through the points (wire color, 2 px). o: {col, w, dash} */
  S.wire = (pts, o = {}) =>
    '<polyline points="' + poly(pts) + '" style="fill:none;stroke:' + (o.col || C.wire) + ';stroke-width:' + (o.w || 2) + ';stroke-linejoin:round;stroke-linecap:round' + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
  /** Rectangle with a pale fill and an outline of one color. o: {r (6), w (2), dash, op (fill opacity, 0.13)} */
  S.tint = (x, y, w, h, col, o = {}) =>
    '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(w) + '" height="' + n1(h) + '" rx="' + (o.r == null ? 6 : o.r) + '" style="fill:' + col + ';fill-opacity:' + (o.op == null ? 0.13 : o.op) +
    ';stroke:' + col + ';stroke-width:' + (o.w || 2) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
  /**
   * Labeled block: a bold title and an optional second line. o: {col (tint color; without it a panel-gray box with
   * an ink outline), sub, size (13), subSize (12), mono (title in monospace), subMono, dash, r}
   */
  S.blk = (x, y, w, h, title, o = {}) => {
    const size = o.size || 13;
    let s = o.col ? S.tint(x, y, w, h, o.col, { dash: o.dash, r: o.r }) : S.rect(n1(x), n1(y), n1(w), n1(h), { r: o.r == null ? 6 : o.r, w: 2, dash: o.dash });
    s += S.lbl(x + w / 2, y + h / 2 + (o.sub ? -3 : size * 0.36), title, { size, w: 700, anchor: 'middle', col: o.col || C.ink, mono: o.mono });
    if (o.sub) s += S.lbl(x + w / 2, y + h / 2 + 14, o.sub, { size: o.subSize || 12, anchor: 'middle', col: C.mut, mono: o.subMono });
    return s;
  };
  S.divider = (x, y1, y2) => '<line x1="' + n1(x) + '" y1="' + n1(y1) + '" x2="' + n1(x) + '" y2="' + n1(y2) + '" style="stroke:var(--c-line);stroke-width:1.2"/>';
  /**
   * D flip-flop: a box with D, Q and a clock triangle. o: {label (above), col (outline and tint), inside (text in
   * the middle), en (adds an EN pin under D), pin (y of D and Q from the top, 18)}
   * Returns {svg, d, q, clk, en (pins on the box edge), top, bot, x, y, w, h}.
   */
  S.dff = (x, y, w, h, o = {}) => {
    const py = y + (o.pin || 18);
    const cy = y + h - 16;
    let s = o.col ? S.tint(x, y, w, h, o.col, { r: 5 }) : S.rect(n1(x), n1(y), n1(w), n1(h), { r: 5, w: 2 });
    s += S.lbl(x + 7, py + 4.5, 'D', { size: 12, w: 600, col: C.mut });
    s += S.lbl(x + w - 7, py + 4.5, 'Q', { size: 12, w: 600, col: C.mut, anchor: 'end' });
    s += S.wire([[x, cy - 7], [x + 9, cy], [x, cy + 7]], { col: o.col || C.ink, w: 1.8 });
    if (o.en) s += S.lbl(x + 7, (py + cy) / 2 + 4.5, 'EN', { size: 12, w: 600, col: C.mut });
    if (o.label) s += S.lbl(x + w / 2, y - 8, o.label, { size: 12.5, w: 600, anchor: 'middle', col: o.labelCol || C.mut, mono: o.labelMono });
    if (o.inside) s += S.lbl(x + w / 2, y + h / 2 + 5, o.inside, { size: o.insideSize || 13, w: 700, anchor: 'middle', mono: true, col: o.insideCol || C.ink });
    return { svg: s, d: [x, py], q: [x + w, py], clk: [x, cy], en: [x, (py + cy) / 2], top: [x + w / 2, y], bot: [x + w / 2, y + h], x, y, w, h };
  };
  /** Distinctive-shape gate of the logic lessons: type and, or, xor, nand, nor, xnor, not, buf; (x, y) = middle of the input side. */
  S.lgate = (type, x, y, o) => DS.gate(type, x, y, o);
  /**
   * Multiplexer trapezoid, inputs on the left, output on the right, select at the bottom (or the top with o.selTop).
   * o: {labels: [text per input], col (tint color), size (12), k (how far the short side is cut in)}. Returns {svg, ins, out, sel}.
   */
  S.sel = (x, y, w, h, n, o = {}) => {
    const k = o.k || Math.max(8, Math.min(h * 0.2, w * 0.4));
    let s = '<polygon points="' + poly([[x, y], [x + w, y + k], [x + w, y + h - k], [x, y + h]]) + '" style="fill:' + (o.col || C.panel) + (o.col ? ';fill-opacity:0.13' : '') + ';stroke:' + (o.col || C.ink) + ';stroke-width:2;stroke-linejoin:round"/>';
    const ins = [];
    for (let i = 0; i < n; i++) {
      const yy = n1(y + (h * (i + 0.5)) / n);
      ins.push([x, yy]);
      if (o.labels && o.labels[i] != null) s += S.lbl(x + 6, yy + 4.2, o.labels[i], { size: o.size || 12, w: 600, mono: true, col: C.mut });
    }
    return { svg: s, ins, out: [x + w, y + h / 2], sel: o.selTop ? [x + w / 2, y + k / 2] : [x + w / 2, y + h - k / 2] };
  };
  /** Tri-state buffer pointing right; (x, y) = middle of the input side. Returns {svg, in, out, en (top of the triangle, where the enable enters)}. */
  S.tri = (x, y, o = {}) => {
    const h = o.h || 30, w = h * 0.9;
    const col = o.col || C.ink;
    const s = '<polygon points="' + poly([[x, y - h / 2], [x + w, y], [x, y + h / 2]]) + '" style="fill:' + (o.tint ? o.col : C.panel) + (o.tint ? ';fill-opacity:0.13' : '') + ';stroke:' + col + ';stroke-width:2;stroke-linejoin:round"/>';
    return { svg: s, in: [x, y], out: [x + w, y], en: [x + w / 2, y - h / 4], w };
  };
  /** A row of bit cells (EL.dlogic.svg.cells): vals left to right; o: {w, h, group, gap, fill(i, v), color(i, v), stroke(i, v), size}. Returns {svg, cx, x0, x1, w, y, h}. */
  S.bits = (x, y, vals, o) => DS.cells(x, y, vals, o);
  /** Bus mark: a slash across a horizontal wire with the number of bits above it. */
  S.busmark = (x, y, n, o = {}) => S.wire([[x - 4, y + 6], [x + 4, y - 6]], { w: 1.6, col: o.col }) + S.lbl(x, y - 9, String(n), { size: 12, anchor: 'middle', col: C.mut });
  /** Square bracket under a span x1…x2 at height y (over it with o.up) with a centered label. o: {col, size, mono, w, depth, gap} */
  S.under = (x1, x2, y, label, o = {}) => {
    const d = (o.up ? -1 : 1) * (o.depth || 6);
    return '<path d="M' + n1(x1) + ',' + n1(y) + ' V' + n1(y + d) + ' H' + n1(x2) + ' V' + n1(y) + '" style="fill:none;stroke:' + (o.col || C.mut) + ';stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round"/>' +
      (label ? S.lbl((x1 + x2) / 2 + (o.dx || 0), y + d + (o.up ? -(o.gap || 6) : (o.gap || 16)), label, { size: o.size || 12.5, w: o.w || 600, anchor: o.anchor || 'middle', col: o.textCol || o.col || C.mut, mono: o.mono }) : '');
  };
  /**
   * A code panel: monospace lines on a panel-gray card. o: {size (12.5), lineH (19), pad (12), w (panel width; else
   * fitted to the longest line), title (small muted heading), hi: {lineIndex: color} (a pale band behind the line),
   * col: {lineIndex: color} (text color), dim: color of the other lines}
   * Returns {svg, x, y, w, h, lineY(i) (baseline of line i), mid(i) (middle of line i), x1 (right edge)}.
   */
  S.listing = (x, y, lines, o = {}) => {
    const size = o.size || 12.5, lineH = o.lineH || 19, pad = o.pad == null ? 12 : o.pad;
    const head = o.title ? lineH + 2 : 0;
    const w = o.w || n1(Math.max(...lines.map((l) => l.length)) * size * 0.6 + pad * 2);
    const h = head + lines.length * lineH + pad * 2 - 4;
    const base = (i) => n1(y + pad + head + i * lineH + size);
    let s = '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + w + '" height="' + n1(h) + '" rx="8" style="fill:var(--c-panel);stroke:var(--c-line);stroke-width:1.2"/>';
    if (o.title) s += S.lbl(x + pad, y + pad + 11, o.title, { size: 12, w: 700, col: C.mut });
    lines.forEach((ln, i) => {
      const hc = o.hi && o.hi[i];
      if (hc) s += '<rect x="' + n1(x + 4) + '" y="' + n1(base(i) - size - 1.5) + '" width="' + n1(w - 8) + '" height="' + lineH + '" rx="4" style="fill:' + hc + ';fill-opacity:0.16"/>';
      if (ln) s += S.lbl(x + pad, base(i), ln, { size, w: 500, mono: true, col: (o.col && o.col[i]) || o.dim || C.ink });
    });
    return { svg: s, x, y, w, h, lineY: base, mid: (i) => n1(base(i) - size * 0.36), x1: x + w };
  };
  /**
   * Timing diagram as a fragment (put it inside S.open … S.close). sp: {x0 (x of time 0), y (top), P (px per time
   * unit), t1 (end time), rowH (40), amp (half height of a waveform), size (12.5), nameX (right edge of the names,
   * x0 − 12), edges: [t…] (dashed verticals), shade: [[t_a, t_b, color, row_a, row_b]],
   * rows: [{name, kind: 'clk' | 'bit' | 'bus', ch: [[t, v]…] (value v from time t on; for 'bit' v = 0, 1 or
   *   'z' (a dashed middle line); for 'bus' a text, null = unknown, drawn gray), col, nameCol, body (name in the body
   *   font), rise (first rising edge of a clock, 1), period (1), gap (extra space above the row)}]}
   * Returns {svg, h, X(t), mid(r), hi(r), lo(r), bot}.
   */
  S.waves = (sp) => {
    const size = sp.size || 12.5, rowH = sp.rowH || 40, P = sp.P, x0 = sp.x0, t1 = sp.t1;
    const amp = sp.amp || 10;
    const X = (t) => n1(x0 + t * P);
    const tops = [];
    let yy = sp.y || 0;
    sp.rows.forEach((r) => { yy += r.gap || 0; tops.push(yy); yy += rowH; });
    const bot = yy;
    const mid = (r) => tops[r] + rowH / 2, hi = (r) => mid(r) - amp, lo = (r) => mid(r) + amp;
    let s = '';
    (sp.shade || []).forEach(([a, b, col, ra, rb]) => {
      const ya = ra == null ? tops[0] : tops[ra], yb = rb == null ? bot : tops[rb] + rowH;
      s += '<rect x="' + X(a) + '" y="' + n1(ya + 2) + '" width="' + n1((b - a) * P) + '" height="' + n1(yb - ya - 4) + '" rx="3" style="fill:' + col + ';fill-opacity:0.14"/>';
    });
    (sp.edges || []).forEach((t) => {
      s += '<line x1="' + X(t) + '" y1="' + n1(tops[0] + 2) + '" x2="' + X(t) + '" y2="' + n1(bot - 2) + '" style="stroke:var(--c-muted);stroke-width:1;stroke-dasharray:3 4;opacity:.75"/>';
    });
    sp.rows.forEach((row, r) => {
      const col = row.col || (row.kind === 'clk' ? C.clk : C.ink);
      s += S.lbl(sp.nameX == null ? x0 - 12 : sp.nameX, mid(r) + size * 0.36, row.name, { size, w: 600, anchor: 'end', mono: !row.body, col: row.nameCol || col });
      let ch = row.ch;
      if (row.kind === 'clk') {
        const T = row.period || 1, r0 = row.rise == null ? 1 : row.rise;
        ch = [[0, 0]]; // low until the first rising edge
        for (let t = r0; t < t1; t += T) {
          ch.push([t, 1]);
          if (t + T / 2 < t1) ch.push([t + T / 2, 0]);
        }
      }
      if (row.kind === 'bus') {
        ch.forEach(([a, v], i) => {
          const b = i + 1 < ch.length ? ch[i + 1][0] : t1;
          const xa = X(a), xb = X(b), c = Math.min(4, (xb - xa) / 2);
          const open = a <= 0, last = b >= t1;
          const pts = [[open ? xa : xa + c, hi(r)], [last ? xb : xb - c, hi(r)]];
          if (!last) pts.push([xb, mid(r)]);
          pts.push([last ? xb : xb - c, lo(r)], [open ? xa : xa + c, lo(r)]);
          if (!open) pts.push([xa, mid(r)]);
          const cc = v == null ? C.mut : (row.cols && row.cols[v]) || col;
          s += '<polygon points="' + poly(pts) + '" style="fill:' + cc + ';fill-opacity:' + (v == null ? 0.22 : 0.1) + ';stroke:' + cc + ';stroke-width:1.8;stroke-linejoin:round"/>';
          if (v != null && v !== '') s += S.lbl((xa + xb) / 2, mid(r) + (row.size || 12) * 0.36, v, { size: row.size || 12, w: 600, anchor: 'middle', mono: !row.plain, col: cc });
        });
      } else {
        const lv = (v) => (v === 'z' ? mid(r) : v ? hi(r) : lo(r));
        let seg = [[X(Math.max(0, ch[0][0])), lv(ch[0][1])]];
        const flush = (v) => { if (seg.length > 1) s += S.wire(seg, { col, w: 2.2, dash: v === 'z' ? '5 4' : null }); };
        for (let i = 1; i <= ch.length; i++) {
          const t = i < ch.length ? ch[i][0] : t1;
          const prev = ch[i - 1][1];
          seg.push([X(t), lv(prev)]);
          if (i < ch.length) {
            const nv = ch[i][1];
            if (prev === 'z' || nv === 'z') { flush(prev); seg = [[X(t), lv(nv)]]; }
            else seg.push([X(t), lv(nv)]);
          } else flush(prev);
        }
      }
    });
    return { svg: s, h: bot - (sp.y || 0), bot, X, mid, hi, lo };
  };

  /* ------------------------------------------------------------------ figures shared by the two language lessons */
  const FG = (H.fig = {});
  /** Synchronous against asynchronous reset: rst rises between two clock edges (en = 1, d = A5). */
  FG.reset = function (narrow) {
    const P = narrow ? 42 : 84, x0 = narrow ? 84 : 152, t1 = 6;
    let s = S.open(x0 + t1 * P + (narrow ? 4 : 18), 208, 'Timing diagram: rst goes high between clock edges. The register with the asynchronous reset clears at once, the one with the synchronous reset at the next rising edge. Both load A5 again at the first edge after rst has gone low.');
    const wv = S.waves({
      x0, y: 26, P, t1, rowH: 44, amp: 11, edges: [1, 2, 3, 4, 5], shade: [[1.3, 2, C.warn]], size: narrow ? 12 : 12.5,
      rows: [
        { name: 'clk', kind: 'clk' },
        { name: 'rst', kind: 'bit', ch: [[0, 0], [1.3, 1], [2.6, 0]] },
        { name: narrow ? 'q, sync' : 'q, sync reset', body: true, kind: 'bus', ch: [[0, 'A5'], [2, '00'], [3, 'A5']], col: C.acc },
        { name: narrow ? 'q, async' : 'q, async reset', body: true, kind: 'bus', ch: [[0, 'A5'], [1.3, '00'], [3, 'A5']], col: C.an },
      ],
    });
    s += wv.svg;
    [1, 2, 3, 4, 5].forEach((k) => (s += S.lbl(wv.X(k), 18, String(k), { anchor: 'middle', size: 12, w: 600, col: C.mut })));
    s += S.dot(wv.X(2), wv.mid(2), { r: 3.8, col: C.acc }) + S.dot(wv.X(1.3), wv.mid(3), { r: 3.8, col: C.an });
    return s + S.close();
  };
  /**
   * An instance of the up/down counter inside its parent: ports on the box, the parent's signals on the wires.
   * lang 'vhdl' (generic map, port => signal) or 'verilog' (#(.WIDTH(8)), .port (signal)).
   */
  FG.instance = function (lang) {
    const v = lang === 'vhdl';
    let s = S.open(640, 300, 'The instance u_level of the counter updown inside its parent design, with WIDTH set to 8. Its ports clk, rst and up are wired to the parent signals clk, rst and dir, and its 8-bit port count to the parent signal level.');
    s += S.rect(20, 34, 600, 196, { r: 10, w: 1.8, col: C.mut, dash: '6 5', fill: 'none' });
    s += S.lbl(34, 24, v ? 'The parent architecture' : 'The parent module', { w: 700, size: 13.5 });
    const bx = 236, by = 58, bw = 190, bh = 152;
    s += S.tint(bx, by, bw, bh, C.acc, { r: 8 });
    s += S.sig(bx + bw / 2, by + 24, v ? 'u_level : updown' : 'updown u_level', { anchor: 'middle', size: 13.5, w: 700, col: C.acc });
    s += S.tint(bx + 38, by + bh - 40, bw - 76, 26, C.warn, { r: 13, w: 1.4, op: 0.16 });
    s += S.sig(bx + bw / 2, by + bh - 22.5, v ? 'WIDTH => 8' : '.WIDTH(8)', { anchor: 'middle', size: 12.5 });
    [['clk', 'clk', by + 56, C.clk], ['rst', 'rst', by + 82, C.wire], ['up', 'dir', by + 108, C.wire]].forEach(([port, sg, y, col]) => {
      s += S.arrow([[116, y], [bx, y]], { col, w: 2, head: 9 });
      s += S.sig(108, y + 4.5, sg, { anchor: 'end', size: 13, w: 700, col: col === C.clk ? C.clk : C.ink });
      s += S.sig(bx + 9, y + 4.5, port, { size: 12.5 });
    });
    const yc = by + 82;
    s += S.arrow([[bx + bw, yc], [530, yc]], { col: C.wire, w: 2, head: 9 });
    s += S.wire([[472, yc + 6], [480, yc - 6]], { w: 1.6 }) + S.lbl(476, yc + 22, '8', { size: 12, anchor: 'middle', col: C.mut });
    s += S.sig(538, yc + 4.5, 'level', { size: 13, w: 700 });
    s += S.sig(bx + bw - 9, yc + 4.5, 'count', { anchor: 'end', size: 12.5 });
    // how one line of the port map reads
    const line = v ? 'up => dir' : '.up (dir)';
    const cw = 14 * 0.6, x0 = 320 - (line.length * cw) / 2;
    s += S.sig(x0, 256, line, { size: 14, w: 700 });
    const pa = v ? [0, 2] : [0, 3], sa = v ? [6, 9] : [4, 9];
    s += S.under(x0 + pa[0] * cw, x0 + pa[1] * cw, 262, 'a port of updown', { anchor: 'end', dx: (pa[1] - pa[0]) * cw / 2, gap: 20 });
    s += S.under(x0 + sa[0] * cw, x0 + sa[1] * cw, 262, 'a signal of the parent', { anchor: 'start', dx: -(sa[1] - sa[0]) * cw / 2, gap: 20 });
    return s + S.close();
  };

  /* ------------------------------------------------------------------ canvas text */
  /** Monospace canvas text without ligatures (<= stays <=); returns the width. See EL.draw.fillMono. */
  H.fillMono = (g, s, x, y) => D.fillMono(g, s, x, y);
  /** Plain canvas text. o: {size, mono, bold, color, align ('left'|'center'|'right'), baseline}. Returns the width. */
  H.text = function (g, s, x, y, o = {}) {
    const t = TH();
    s = String(s);
    g.save();
    g.font = (o.bold ? '600 ' : o.weight ? o.weight + ' ' : '') + (o.size || 12) + 'px ' + (o.mono ? t.mono : t.font);
    g.textAlign = o.align || 'left';
    g.textBaseline = o.baseline || 'middle';
    const w = g.measureText(s).width;
    // a pale level or trace color is written darker on the light themes (see EL.draw.ink)
    const x0 = g.textAlign === 'center' ? x - w / 2 : g.textAlign === 'right' ? x - w : x;
    const size = o.size || 12, mid = g.textBaseline === 'middle' ? y : g.textBaseline === 'top' ? y + size * 0.6 : y - size * 0.4;
    g.fillStyle = o.color && D.ink ? D.ink(g, o.color, x0, x0 + w, mid) : o.color || t.ink;
    if (o.mono) H.fillMono(g, s, x, y);
    else g.fillText(s, x, y);
    g.restore();
    return w;
  };
  H.measure = function (g, s, size, mono, bold) {
    const t = TH();
    g.save();
    g.font = (bold ? '600 ' : '') + size + 'px ' + (mono ? t.mono : t.font);
    const w = g.measureText(String(s)).width;
    g.restore();
    return w;
  };
  /** Split s into lines no wider than maxW (word wrap). */
  H.wrap = function (g, s, maxW, size, bold) {
    const words = String(s).split(' ');
    const out = [];
    let line = '';
    words.forEach((wd) => {
      const tryL = line ? line + ' ' + wd : wd;
      if (line && H.measure(g, tryL, size, false, bold) > maxW) {
        out.push(line);
        line = wd;
      } else line = tryL;
    });
    if (line) out.push(line);
    return out;
  };

  /* ------------------------------------------------------------------ code on the canvas */
  // The site draws code listings on a dark panel in both themes; these are the same token colors.
  H.TOK = { kw: '#82aaff', type: '#c792ea', fn: '#ffcb6b', str: '#c3e88d', num: '#f78c6c', com: '#8394ab', attr: '#89ddff', dir: '#89ddff', lbl: '#ffcb6b', reg: '#c792ea' };
  H.CODE_BG = '#0c1424';
  H.CODE_INK = '#dbe6f5';
  H.CODE_MARK = '#ffd166';
  const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
  const tokCache = new Map();
  /** Lines of [cls|null, text] tokens, using the site's own highlighter. */
  H.tokens = function (src, lang) {
    const key = lang + '\u0001' + src;
    if (tokCache.has(key)) return tokCache.get(key);
    const html = EL.highlight ? EL.highlight(src, lang) : EL.util.esc(src);
    const lines = html.split('\n').map((ln) => {
      const out = [];
      ln.replace(/<span class="tok-(\w+)">([^<]*)<\/span>|([^<]+)/g, (m, cls, inner, plain) => {
        if (cls) out.push([cls, unesc(inner)]);
        else if (plain) out.push([null, unesc(plain)]);
        return '';
      });
      return out;
    });
    tokCache.set(key, lines);
    return lines;
  };

  /**
   * Draw a listing. src: string or array of lines. o: {lang, size, lineH, pad, w (panel width), title,
   *   mark: {lineIndex: color} (0-based), dim: Set of 0-based lines, arrow: 0-based line (pointer at the left),
   *   arrowCol, notes: {lineIndex: {text, color}} (drawn after the line or right-aligned), gutter (px for the arrow)}.
   * Returns {x, y, w, h, lineY(i), textX, charW}.
   */
  H.code = function (g, src, x, y, o = {}) {
    const t = TH();
    const lines = Array.isArray(src) ? src : String(src).split('\n');
    const toks = H.tokens(lines.join('\n'), o.lang || 'vhdl');
    const size = o.size || 12.5;
    const lineH = o.lineH || Math.round(size * 1.45);
    const pad = o.pad == null ? 8 : o.pad;
    const gutter = o.gutter == null ? 16 : o.gutter;
    const titleH = o.title ? lineH + 2 : 0;
    const h = titleH + lines.length * lineH + pad * 2;
    const charW = H.measure(g, 'M', size, true);
    const w = o.w || Math.max(...lines.map((l) => l.length)) * charW + gutter + pad * 2;
    g.save();
    D.roundRect(g, x, y, w, h, 8);
    g.fillStyle = H.CODE_BG;
    g.fill();
    if (!t.dark) {
      g.strokeStyle = 'rgba(0,0,0,0.15)';
      g.lineWidth = 1;
      g.stroke();
    }
    g.restore();
    const textX = x + pad + gutter;
    const lineY = (i) => y + pad + titleH + i * lineH + lineH / 2;
    if (o.title) H.text(g, o.title, x + pad, y + pad + lineH / 2, { size: size - 1.5, mono: true, bold: true, color: '#8fb3d9' });
    lines.forEach((_, i) => {
      const yy = lineY(i);
      const mk = o.mark && o.mark[i];
      if (mk) {
        g.save();
        g.fillStyle = K.rgba(mk, 0.2);
        g.fillRect(x + 1, yy - lineH / 2, w - 2, lineH);
        g.fillStyle = mk;
        g.fillRect(x + 1, yy - lineH / 2, 3, lineH);
        g.restore();
      }
      const dim = o.dim && o.dim.has(i);
      let xx = textX;
      g.save();
      if (dim) g.globalAlpha = 0.38;
      (toks[i] || []).forEach(([cls, text]) => {
        g.font = (cls === 'kw' ? '600 ' : '') + (cls === 'com' ? 'italic ' : '') + size + 'px ' + t.mono;
        g.fillStyle = cls ? H.TOK[cls] || H.CODE_INK : H.CODE_INK;
        g.textBaseline = 'middle';
        g.textAlign = 'left';
        xx += H.fillMono(g, text, xx, yy + 0.5);
      });
      g.restore();
      const note = o.notes && o.notes[i];
      if (note) {
        const nx = note.right ? x + w - pad : Math.max(xx + 10, note.minX || 0);
        const nw = H.measure(g, note.text, size - 1, true, true) + 10;
        const bx = note.right ? nx - nw : nx;
        g.save();
        D.roundRect(g, bx, yy - lineH / 2 + 2, nw, lineH - 4, 4);
        g.fillStyle = K.rgba(note.color || H.CODE_MARK, 0.22);
        g.fill();
        g.restore();
        H.text(g, note.text, bx + 5, yy + 0.5, { size: size - 1, mono: true, bold: true, color: note.color || H.CODE_MARK });
      }
    });
    if (o.arrow != null && o.arrow >= 0) {
      const yy = lineY(o.arrow);
      const ax = x + pad + 1;
      g.save();
      g.fillStyle = o.arrowCol || H.CODE_MARK;
      g.beginPath();
      g.moveTo(ax, yy - 5.5);
      g.lineTo(ax + 10, yy);
      g.lineTo(ax, yy + 5.5);
      g.closePath();
      g.fill();
      g.restore();
    }
    return { x, y, w, h, lineY, textX, charW, lineH };
  };
  /** Height of a listing drawn with H.code. */
  H.codeH = (nLines, o = {}) => {
    const size = o.size || 12.5;
    const lineH = o.lineH || Math.round(size * 1.45);
    return (o.title ? lineH + 2 : 0) + nLines * lineH + (o.pad == null ? 8 : o.pad) * 2;
  };

  /* ------------------------------------------------------------------ language preference */
  /** 'vhdl' or 'verilog': the learner's last choice on any tabbed listing (default VHDL). */
  H.lang = function (fallback) {
    const v = String((EL.store && EL.store.get('codeLang', '')) || '').toLowerCase();
    if (v === 'vhdl' || v === 'verilog') return v;
    return fallback === 'verilog' ? 'verilog' : 'vhdl';
  };
  /** Store the choice and tell tabbed listings on the page to follow it. */
  H.setLang = function (lang) {
    if (lang !== 'vhdl' && lang !== 'verilog') return;
    if (EL.store) EL.store.set('codeLang', lang);
    try { document.dispatchEvent(new CustomEvent('el-code-lang', { detail: lang })); } catch (e) { /* ignore */ }
  };
  /** Follow tab clicks elsewhere on the page. */
  H.onLang = function (ctx, fn) {
    const on = (e) => {
      const v = String(e.detail || '').toLowerCase();
      if (v === 'vhdl' || v === 'verilog') fn(v);
    };
    document.addEventListener('el-code-lang', on);
    ctx.onCleanup(() => document.removeEventListener('el-code-lang', on));
  };

  /* ------------------------------------------------------------------ std_logic */
  H.STD = ['U', 'X', '0', '1', 'Z', 'W', 'L', 'H', '-'];
  H.STD_NAME = {
    U: 'uninitialized', X: 'forcing unknown', 0: 'forcing 0', 1: 'forcing 1', Z: 'high impedance',
    W: 'weak unknown', L: 'weak 0', H: 'weak 1', '-': 'don’t care',
  };
  // IEEE 1164 resolution table, rows and columns in the order of H.STD.
  const RES_ROWS = ['UUUUUUUUU', 'UXXXXXXXX', 'UX0X0000X', 'UXX11111X', 'UX01ZWLHX', 'UX01WWWWX', 'UX01LWLWX', 'UX01HWWHX', 'UXXXXXXXX'];
  H.RES = RES_ROWS.map((r) => r.split(''));
  H.idx = (v) => H.STD.indexOf(String(v).toUpperCase() === 'U' ? 'U' : String(v).toUpperCase());
  /** Resolve two driver values. */
  H.resolve = (a, b) => H.RES[H.idx(a)][H.idx(b)];
  /** Resolve any number of drivers (no drivers = 'Z'). */
  H.resolveAll = (list) => (list.length === 1 ? list[0] : list.reduce((acc, v) => H.resolve(acc, v), 'Z'));

  /** Color of a logic value: 0/1 (also L/H), Z, X/W, U, '-', null. */
  H.levelCol = function (v) {
    const t = TH();
    const s = v == null ? '' : String(v).toUpperCase();
    if (s === '1' || s === 'H') return t.high;
    if (s === '0' || s === 'L') return t.low;
    if (s === 'X' || s === 'W') return t.bad;
    if (s === 'U') return t.warn;
    return t.muted;
  };

  /* ------------------------------------------------------------------ parts */
  /**
   * Value box: name above or to the left, value inside. o: {name, value, w, h, flash (0..1), col, stale, size,
   *   nameSide ('above' | 'left'), sub (small text under the box), dashed}
   */
  H.box = function (g, x, y, w, h, o = {}) {
    const t = TH();
    const col = o.col || t.digital;
    const fl = o.flash > 0 ? o.flash : 0;
    g.save();
    if (fl > 0) {
      g.shadowColor = t.accent;
      g.shadowBlur = 14 * fl;
    }
    D.roundRect(g, x, y, w, h, 6);
    g.fillStyle = fl > 0 ? K.rgba(t.accent, 0.12 + 0.25 * fl) : o.fill || K.rgba(col, t.dark ? 0.14 : 0.08);
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = o.stale ? t.warn : fl > 0 ? t.accent : col;
    g.lineWidth = o.stale ? 2.2 : 1.6;
    if (o.stale || o.dashed) g.setLineDash([5, 3]);
    g.stroke();
    g.restore();
    if (o.value != null) H.text(g, String(o.value), x + w / 2, y + h / 2 + 0.5, { align: 'center', size: o.size || 15, mono: true, bold: true, color: o.valCol || t.ink });
    if (o.name) {
      if (o.nameSide === 'left') H.text(g, o.name, x - 6, y + h / 2, { align: 'right', size: o.nameSize || 12.5, mono: true, bold: true, color: o.nameCol || t.ink });
      else H.text(g, o.name, x + w / 2, y - 9, { align: 'center', size: o.nameSize || 12, mono: true, bold: true, color: o.nameCol || t.ink });
    }
    if (o.sub) H.text(g, o.sub, x + w / 2, y + h + 10, { align: 'center', size: 10.5, color: o.subCol || t.muted });
  };

  /** Multiplexer trapezoid (inputs left, output right, select at the bottom). Returns {ins, out, sel}. */
  H.mux = function (g, x, y, w, h, n, o = {}) {
    const t = TH();
    const k = Math.max(8, w * 0.32);
    g.save();
    if (o.glow) {
      g.shadowColor = t.accent;
      g.shadowBlur = 10;
    }
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y + k);
    g.lineTo(x + w, y + h - k);
    g.lineTo(x, y + h);
    g.closePath();
    g.fillStyle = o.glow ? K.rgba(t.accent, t.dark ? 0.2 : 0.1) : t.panel;
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = o.glow ? t.accent : t.ink;
    g.lineWidth = 1.8;
    g.lineJoin = 'round';
    g.stroke();
    g.restore();
    const ins = [];
    for (let i = 0; i < n; i++) {
      const yy = y + (h * (i + 0.5)) / n;
      ins.push([x, yy]);
      H.text(g, o.labels ? o.labels[i] : String(i), x + 4, yy, { size: 10, mono: true, color: o.active === i ? t.accent : t.muted, bold: o.active === i });
    }
    if (o.title) H.text(g, o.title, x + w / 2, y - 8, { align: 'center', size: 10.5, color: t.muted });
    return { ins, out: [x + w, y + h / 2], sel: [x + w / 2, y + h - k / 2] };
  };

  /**
   * D latch / D flip-flop box. o: {kind: 'latch' | 'ff', bit (value shown inside), flash, warn (latch drawn in the
   *   warning color), enLabel ('EN'), name, resetPin (adds an R input at the bottom)}
   * Returns pins {d, en (or clk), q, r}.
   */
  H.store = function (g, x, y, w, h, o = {}) {
    const t = TH();
    const col = o.warn ? t.warn : t.ink;
    const fl = o.flash > 0 ? o.flash : 0;
    g.save();
    if (fl > 0) {
      g.shadowColor = t.accent;
      g.shadowBlur = 14 * fl;
    }
    D.roundRect(g, x, y, w, h, 6);
    g.fillStyle = o.warn ? K.rgba(t.warn, t.dark ? 0.16 : 0.1) : fl > 0 ? K.rgba(t.accent, 0.12 + 0.2 * fl) : t.panel;
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = col;
    g.lineWidth = o.warn ? 2.2 : 1.8;
    g.stroke();
    g.restore();
    const yD = y + h * 0.3, yC = y + h * 0.72;
    H.text(g, 'D', x + 5, yD, { size: 11, bold: true, color: col });
    H.text(g, 'Q', x + w - 5, yD, { size: 11, bold: true, align: 'right', color: col });
    if (o.kind === 'ff') {
      g.save();
      g.strokeStyle = col;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x, yC - 6);
      g.lineTo(x + 8, yC);
      g.lineTo(x, yC + 6);
      g.stroke();
      g.restore();
    } else H.text(g, o.enLabel || 'EN', x + 5, yC, { size: 10.5, bold: true, color: col });
    if (o.bit != null) H.text(g, String(o.bit), x + w / 2 + 3, y + h * 0.52, { align: 'center', size: 14, mono: true, bold: true, color: H.levelCol(o.bit) });
    if (o.name) H.text(g, o.name, x + w / 2, y - 9, { align: 'center', size: 11, bold: true, color: o.warn ? t.warn : t.muted });
    const pins = { d: [x, yD], q: [x + w, yD] };
    if (o.kind === 'ff') pins.clk = [x, yC];
    else pins.en = [x, yC];
    if (o.resetPin) {
      pins.r = [x + w / 2, y + h];
      H.text(g, 'R', x + w / 2, y + h - 8, { align: 'center', size: 10, bold: true, color: col });
    }
    return pins;
  };

  /** Clickable input pad with a value (0/1 or a short string). Returns its hit rectangle. */
  H.pad = function (g, x, y, name, v, o = {}) {
    const t = TH();
    const w = o.w || 26, h = o.h || 24;
    const col = H.levelCol(v);
    g.save();
    D.roundRect(g, x - w / 2, y - h / 2, w, h, 5);
    g.fillStyle = v === 1 || v === '1' ? K.rgba(t.high, t.dark ? 0.24 : 0.14) : t.panel;
    g.fill();
    g.strokeStyle = o.focus ? t.accent : o.clickable === false ? t.line : col;
    g.lineWidth = o.focus ? 2.6 : 1.6;
    g.stroke();
    g.restore();
    H.text(g, String(v == null ? '–' : v), x, y + 0.5, { align: 'center', size: o.fs || 13, mono: true, bold: true, color: col });
    if (name) {
      const side = o.side || 'left';
      const lo = { size: o.labelSize || 12, mono: true, bold: true, color: o.labelColor || t.ink };
      if (side === 'left') H.text(g, name, x - w / 2 - 5, y, Object.assign(lo, { align: 'right' }));
      else if (side === 'right') H.text(g, name, x + w / 2 + 5, y, Object.assign(lo, { align: 'left' }));
      else if (side === 'above') H.text(g, name, x, y - h / 2 - 8, Object.assign(lo, { align: 'center' }));
      else H.text(g, name, x, y + h / 2 + 9, Object.assign(lo, { align: 'center' }));
    }
    return { x: x - w / 2, y: y - h / 2, w, h };
  };

  /** Wire colored by a logic value; 'Z' dashed, 'X' in the error color. */
  H.wire = function (g, pts, v, o = {}) {
    if (!pts || pts.length < 2) return;
    const s = v == null ? '' : String(v).toUpperCase();
    D.wire(g, pts, { color: o.color || H.levelCol(v), width: o.width || (s === '1' || s === 'H' ? 3 : 2.3), dash: s === 'Z' || s === '' ? [5, 4] : o.dash });
  };

  /** Hit test of a point against a list of {x, y, w, h, ...} rectangles (with a margin). */
  H.hit = function (rects, p, m = 4) {
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (r && p.x >= r.x - m && p.x <= r.x + r.w + m && p.y >= r.y - m && p.y <= r.y + r.h + m) return r;
    }
    return null;
  };

  /** Text answers for a std_logic value: 1, '1', "1" all accepted. */
  H.stdAnswers = (v) => [v, "'" + v + "'", '"' + v + '"'];
})();
