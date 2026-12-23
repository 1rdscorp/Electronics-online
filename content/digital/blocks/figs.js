/* Combinational building blocks and sequential logic — lesson figures (EL.blocksFigs).
 * Small builders for the inline SVG figures of the six lessons of this folder. They sit on EL.dlogic.svg
 * (content/digital/logic/common.js), so gates, expressions, bit cells and waveforms look like those of the logic
 * lessons. Colors are CSS variables only: the figures follow the light, dark and sepia themes.
 *   F.S (= EL.dlogic.svg), F.C (color names), F.fig (a whole <svg>), F.t, F.title, F.note, F.name (signal names:
 *   single letters as in the formulas, words upright, "~" puts a bar over the name), F.val (a logic level),
 *   F.divider, F.area, F.box, F.dim, F.route, F.cells (tinted bit cells), F.gateDown, F.gateLeft, F.block (a box with named
 *   pins), F.ff (flip-flop symbol), F.mux (multiplexer / demultiplexer trapezoid), F.timing (timing diagram with
 *   waveforms, bus rows, guides and bands), F.clock, F.slots, F.seg7 (seven-segment digit), F.res, F.led, F.gnd,
 *   F.vcc, F.state and F.arc (state diagrams). */
(function () {
  'use strict';
  const S = EL.dlogic.svg;
  const F = (EL.blocksFigs = {});
  const C = (F.C = {
    ink: 'var(--c-ink)', muted: 'var(--c-muted)', wire: 'var(--c-wire)', line: 'var(--c-line)', grid: 'var(--c-grid)', panel: 'var(--c-panel)', bg: 'var(--c-bg)',
    acc: 'var(--c-accent)', dig: 'var(--c-digital)', ana: 'var(--c-analog)', good: 'var(--c-good)', bad: 'var(--c-bad)', warn: 'var(--c-warn)',
    pos: 'var(--c-pos)', glow: 'var(--c-glow)', high: 'var(--c-high)', low: 'var(--c-low)',
  });
  const r1 = (v) => Math.round(v * 10) / 10;
  F.S = S;

  /** A whole figure: <svg> with a viewBox, its natural width, role="img" and the aria-label. */
  F.fig = (W, H, label, body) => S.open(W, H, label) + body + S.close();

  /* ------------------------------------------------------------------ text */
  /** Text in the body font (size 13, weight 600). o as for S.text. */
  F.t = (x, y, t, o = {}) => S.text(x, y, t, Object.assign({ size: 13, weight: 600 }, o));
  /** Bold title of a panel and a muted note (both centered on x unless o.anchor says otherwise). */
  F.title = (x, y, t, o = {}) => S.text(x, y, t, Object.assign({ size: 13.5, weight: 700, anchor: 'middle' }, o));
  F.note = (x, y, t, o = {}) => S.text(x, y, t, Object.assign({ size: 12.5, weight: 600, color: C.muted, anchor: 'middle' }, o));
  /** Rough width in px of upright text in the body font (for bars over words and for boxes around text). */
  F.tw = (t, size = 13, bold = true) => {
    let w = 0;
    for (const ch of String(t)) {
      if (/[iljI.,:;!'|]/.test(ch)) w += 0.3;
      else if (/[ftr ]/.test(ch)) w += 0.38;
      else if (/[MW]/.test(ch)) w += 0.9;
      else if (/[mw]/.test(ch)) w += 0.84;
      else if (/[A-Z]/.test(ch)) w += 0.69;
      else if (/[0-9]/.test(ch)) w += 0.63;
      else w += 0.57;
    }
    return w * size * (bold ? 1.04 : 1);
  };
  /**
   * A signal name. A single letter (with a subscript: Q, D_0, ~Q, ~{Y_2}, S_1S_0) is set like the formulas of the
   * text (S.fx); a word (CLK, EN, SUB, ~CLR) is set upright, and a leading "~" draws a bar over it.
   * o: {size (14), anchor, color, weight (700, for words)}. (x, y) is the baseline.
   */
  F.name = (x, y, t, o = {}) => {
    const str = String(t);
    const size = o.size || 14;
    const plain = str.replace(/_\{[^}]*\}|_./g, '').replace(/[~{}]/g, '');
    if (!/[A-Za-z]{2}/.test(plain) || /[·+⊕=]/.test(str)) return S.fx(x, y, str, { size: size + 1, anchor: o.anchor, color: o.color });
    const bar = str[0] === '~';
    const word = bar ? str.slice(1).replace(/^\{|\}$/g, '') : str;
    const fs = size - 1;
    let s = S.text(x, y, word, { size: fs, weight: o.weight || 700, anchor: o.anchor, color: o.color });
    if (bar) {
      const w = F.tw(word.replace(/_\{[^}]*\}|_./g, ''), fs);
      const x0 = o.anchor === 'middle' ? x - w / 2 : o.anchor === 'end' ? x - w : x;
      s += S.line(x0 + 0.5, y - fs * 0.92, x0 + w - 0.5, y - fs * 0.92, { color: o.color || C.ink, width: 1.4, cap: 'butt' });
    }
    return s;
  };
  /** A logic level written beside a wire: bold monospace (13.5). o: {color, size, anchor ('middle')} */
  F.val = (x, y, v, o = {}) => S.text(x, y, v, { size: o.size || 13.5, weight: 700, mono: true, anchor: o.anchor || 'middle', color: o.color || C.acc, raw: true });

  /* ------------------------------------------------------------ primitives */
  /** Thin line between two panels (vertical when x1 = x2). */
  F.divider = (x1, y1, x2, y2) => S.line(x1, y1, x2, y2, { color: C.line, width: 1 });
  /** A soft colored area without an outline (bands of a timing diagram, highlighted rows). */
  F.area = (x, y, w, h, color, opacity, rx) =>
    '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="' + (rx == null ? 5 : rx) + '" style="fill:' + color + ';fill-opacity:' + (opacity == null ? 0.14 : opacity) + '"/>';
  /** Outlined box. o: {color, fill, width, rx, dash, fillOpacity} */
  F.box = (x, y, w, h, o = {}) => S.rect(x, y, w, h, { fill: o.fill || C.panel, color: o.color || C.ink, width: o.width || 2, rx: o.rx == null ? 6 : o.rx, dash: o.dash, fillOpacity: o.fillOpacity });
  /** Dimension: a double-headed arrow from x1 to x2 at height y with a label (above; below with o.below). o: {color, size, dx, dy} */
  F.dim = (x1, x2, y, label, o = {}) => {
    const col = o.color || C.ana;
    let s = S.arrow(x1, y, x2, y, { color: col, width: 1.8, both: true, head: o.head || 7 });
    if (label) s += S.text((x1 + x2) / 2 + (o.dx || 0), y + (o.below ? 17 : -7) + (o.dy || 0), label, { size: o.size || 13, weight: 700, anchor: o.anchor || 'middle', color: col });
    return s;
  };
  /** Wire from a to b with one vertical run at xv (halfway by default). o as for S.wire. */
  F.route = (a, b, xv, o) => {
    const x = xv == null ? (a[0] + b[0]) / 2 : xv;
    return S.wire([a, [x, a[1]], [x, b[1]], b], o);
  };
  /**
   * A row of bit cells like S.cells, with tinted cells: o.tint(i, v) returns a color (or nothing); such a cell gets a
   * soft fill, an outline and a digit of that color. Other options and the returned object as for S.cells.
   */
  F.cells = (x, y, vals, o = {}) => {
    const tint = o.tint || (() => null);
    const r = S.cells(x, y, vals, Object.assign({}, o, {
      fill: (i, v) => (tint(i, v) ? 'none' : o.fill ? o.fill(i, v) : C.panel),
      stroke: (i, v) => tint(i, v) || (o.stroke && o.stroke(i, v)),
      color: (i, v) => tint(i, v) || (o.color && o.color(i, v)),
    }));
    let under = '';
    vals.forEach((v, i) => {
      const c = tint(i, v);
      if (c) under += F.area(r.cx[i] - r.cw / 2, y, r.cw, r.h, c, o.tintOpacity || 0.14);
    });
    r.svg = under + r.svg;
    return r;
  };
  /** A gate pointing down: (x, y) is the middle of its input side (the top). Returns {svg, ins, out, w} in page coordinates. */
  F.gateDown = (type, x, y, o = {}) => {
    const g = S.gate(type, x, y, o);
    const turn = (p) => [r1(x - (p[1] - y)), r1(y + (p[0] - x))];
    return { svg: '<g transform="rotate(90 ' + r1(x) + ' ' + r1(y) + ')">' + g.svg + '</g>', ins: g.ins.map(turn), out: turn(g.out), w: g.w };
  };

  /** A gate pointing left: (x, y) is the middle of its input side (on the right). Returns {svg, ins, out, w} in page coordinates. */
  F.gateLeft = (type, x, y, o = {}) => {
    const g = S.gate(type, x, y, o);
    const turn = (p) => [r1(2 * x - p[0]), r1(2 * y - p[1])];
    return { svg: '<g transform="rotate(180 ' + r1(x) + ' ' + r1(y) + ')">' + g.svg + '</g>', ins: g.ins.map(turn), out: turn(g.out), w: g.w };
  };

  /* ---------------------------------------------------------------- blocks */
  /**
   * A box with named pins: the symbol of a decoder, an adder, a latch…  (x, y) = top-left corner.
   * o: {title: text or [lines] (centered; o.titleY moves it), titleSize (13.5), titleColor, color (outline), fill, rx,
   *     left, right, top, bottom: [pin…], size (pin names, 14)}
   * pin: a name, or {n: name inside the box (F.name syntax), at: position along the side 0…1 (default: evenly spaced),
   *      len: stub length (18; 0 = no stub), bubble (active-low circle), clk (edge-trigger triangle), color (stub),
   *      nameColor, lab: text at the free end of the stub (F.name syntax), labColor, labSize}
   * Returns {svg, L, R, T, B: [[x, y]…] (the free ends of the stubs, in the order given), x, y, w, h}.
   */
  F.block = (x, y, w, h, o = {}) => {
    const size = o.size || 14;
    let s = F.box(x, y, w, h, { color: o.color, fill: o.fill, rx: o.rx == null ? 6 : o.rx, width: o.width });
    const out = { L: [], R: [], T: [], B: [], x, y, w, h };
    const side = (pins, key) => {
      (pins || []).forEach((p0, i, all) => {
        const p = typeof p0 === 'string' ? { n: p0 } : p0;
        const f = p.at == null ? (i + 1) / (all.length + 1) : p.at;
        const len = p.len == null ? 18 : p.len;
        const col = p.color || C.wire;
        const rb = 4.5;
        const horiz = key === 'L' || key === 'R';
        const dir = key === 'L' || key === 'T' ? -1 : 1;
        const px = horiz ? (key === 'L' ? x : x + w) : x + w * f;
        const py = horiz ? y + h * f : key === 'T' ? y : y + h;
        const ex = horiz ? px + dir * len : px;
        const ey = horiz ? py : py + dir * len;
        const bx = horiz ? px + dir * (p.bubble ? 2 * rb : 0) : px;
        const by = horiz ? py : py + dir * (p.bubble ? 2 * rb : 0);
        if (len) s += S.wire([[bx, by], [ex, ey]], { color: col, width: p.w || 2 });
        if (p.bubble) s += S.circle(horiz ? px + dir * rb : px, horiz ? py : py + dir * rb, rb, { color: p.bubbleColor || o.color || C.ink, width: 1.8 });
        let inset = 7;
        if (p.clk) {
          const d = 10;
          s += horiz
            ? S.path('M' + r1(px) + ',' + r1(py - 7) + ' L' + r1(px - dir * d) + ',' + r1(py) + ' L' + r1(px) + ',' + r1(py + 7), { color: o.color || C.ink, width: 1.8 })
            : S.path('M' + r1(px - 7) + ',' + r1(py) + ' L' + r1(px) + ',' + r1(py - dir * d) + ' L' + r1(px + 7) + ',' + r1(py), { color: o.color || C.ink, width: 1.8 });
          inset = 14;
        }
        if (p.n) {
          const ps = p.size || size;
          if (horiz) s += F.name(px - dir * inset, py + ps * 0.34, p.n, { size: ps, anchor: key === 'L' ? 'start' : 'end', color: p.nameColor });
          else s += F.name(px, key === 'T' ? py + inset + ps * 0.72 : py - inset - 1, p.n, { size: ps, anchor: 'middle', color: p.nameColor });
        }
        if (p.lab != null) {
          const ls = p.labSize || size;
          if (horiz) s += F.name(ex + dir * 6, ey + ls * 0.34, p.lab, { size: ls, anchor: key === 'L' ? 'end' : 'start', color: p.labColor });
          else s += F.name(ex, key === 'T' ? ey - 6 : ey + ls * 0.72 + 5, p.lab, { size: ls, anchor: 'middle', color: p.labColor });
        }
        out[key].push([ex, ey]);
      });
    };
    side(o.left, 'L');
    side(o.right, 'R');
    side(o.top, 'T');
    side(o.bottom, 'B');
    if (o.title) {
      const ls = [].concat(o.title);
      const ts = o.titleSize || 13.5;
      const lh = ts + 4;
      const y0 = (o.titleY == null ? y + h / 2 : o.titleY) - ((ls.length - 1) * lh) / 2 + ts * 0.36;
      ls.forEach((t, i) => (s += S.text(o.titleX == null ? x + w / 2 : o.titleX, y0 + i * lh, t, { size: ts, weight: 700, anchor: 'middle', color: o.titleColor || C.ink })));
    }
    out.svg = s;
    return out;
  };

  /**
   * Flip-flop (or latch) symbol. (x, y) = top-left corner of the box.
   * o: {ins: ['D'] | ['J', 'K'] | ['T'] (names of the data inputs), w (76), h (92), clk: 'CLK' label outside the clock
   *     pin (false = none), edge (true; false = a latch: the clock pin is a plain enable named o.en or 'EN'),
   *     neg (falling edge: a bubble at the clock pin), pre, clr (active-low preset on top, clear below), qn (true),
   *     len (stub length, 18), color, labels: {in: […], q, qn} (text at the free ends)}
   * Returns {svg, in: [[x, y]…], clk, q, qn, pre, clr, x, y, w, h}.
   */
  F.ff = (x, y, o = {}) => {
    const w = o.w || 76;
    const h = o.h || 92;
    const ins = o.ins || ['D'];
    const len = o.len == null ? 18 : o.len;
    const lab = o.labels || {};
    const yq = 0.26;
    const yc = 0.76;
    const left = ins.map((n, i) => ({ n, at: ins.length === 1 ? yq : yq + (i * (yc - yq)) / 2, len, lab: lab.in ? lab.in[i] : undefined }));
    if (o.edge === false) left.push({ n: o.en == null ? 'EN' : o.en, at: yc, len, lab: o.clk || undefined, size: 13 });
    else left.push({ n: '', at: yc, len, clk: true, bubble: !!o.neg, lab: o.clk === false ? undefined : o.clk || 'CLK', labColor: C.muted, labSize: 13 });
    const right = [{ n: 'Q', at: yq, len, lab: lab.q }];
    if (o.qn !== false) right.push({ n: '~Q', at: yc, len, lab: lab.qn });
    const b = F.block(x, y, w, h, {
      color: o.color, left, right, rx: 5,
      top: o.pre ? [{ n: 'PRE', at: 0.5, len: 14, bubble: true, color: C.warn, bubbleColor: C.warn, nameColor: C.warn, size: 13 }] : [],
      bottom: o.clr ? [{ n: 'CLR', at: 0.5, len: 14, bubble: true, color: C.warn, bubbleColor: C.warn, nameColor: C.warn, size: 13 }] : [],
    });
    return { svg: b.svg, in: b.L.slice(0, ins.length), clk: b.L[ins.length], q: b.R[0], qn: b.R[1], pre: b.T[0], clr: b.B[0], x, y, w, h };
  };

  /**
   * Multiplexer symbol: a trapezoid with its wide side toward the data inputs. (x, y) = top-left corner of the wide side.
   * o: {n (data inputs, 4), w (54), h (n × 26 + 20), pad (space above the first pin, 10), padB (below the last pin, = pad), labels
   *     (inside, default 0…n−1; false = none), color, title (text or [lines] inside), flip (a demultiplexer: the wide
   *     side with its n pins is on the right)}
   * Returns {svg, ins: [[x, y]…] (the n pins of the wide side), out (the single pin), sel(f) → [x, y] on the bottom
   *          edge at the fraction f of the width (for select lines), top(f), w, h}.
   */
  F.mux = (x, y, o = {}) => {
    const n = o.n || 4;
    const w = o.w || 54;
    const h = o.h || n * 26 + 20;
    const sl = Math.min(18, h * 0.16);
    const col = o.color || C.ink;
    const xa = o.flip ? x + w : x; // x of the wide side
    const xb = o.flip ? x : x + w;
    let s = '<polygon points="' + r1(xa) + ',' + r1(y) + ' ' + r1(xb) + ',' + r1(y + sl) + ' ' + r1(xb) + ',' + r1(y + h - sl) + ' ' + r1(xa) + ',' + r1(y + h) + '" style="fill:' + C.panel + ';stroke:' + col + ';stroke-width:2.2;stroke-linejoin:round"/>';
    const ins = [];
    const pad = o.pad == null ? 10 : o.pad;
    const pitch = (h - pad - (o.padB == null ? pad : o.padB)) / n;
    for (let i = 0; i < n; i++) {
      const yy = y + pad + pitch * (i + 0.5);
      ins.push([xa, yy]);
      if (o.labels !== false) s += S.text(xa + (o.flip ? -6 : 6), yy + 4.3, o.labels ? o.labels[i] : String(i), { size: 12, weight: 600, color: C.muted, anchor: o.flip ? 'end' : 'start', raw: true });
    }
    if (o.title) {
      const ls = [].concat(o.title);
      ls.forEach((t, i) => (s += S.text(x + w / 2 + (o.flip ? -5 : 5), y + h / 2 + 4.6 + (i - (ls.length - 1) / 2) * 16, t, { size: 12.5, weight: 700, anchor: 'middle', color: col })));
    }
    const edge = (f, bottom) => {
      const fx = o.flip ? 1 - f : f; // distance from the wide side as a fraction of the width
      return [x + w * f, bottom ? y + h - sl * fx : y + sl * fx];
    };
    return { svg: s, ins, out: [xb, y + h / 2], sel: (f) => edge(f == null ? 0.5 : f, true), top: (f) => edge(f == null ? 0.5 : f, false), w, h };
  };

  /* ------------------------------------------------------- timing diagrams */
  /** Events of a clock: n periods of length p starting low, rising at t0 + k·p, high for the fraction duty. → [[t, v]…] */
  F.clock = (n, o = {}) => {
    const p = o.p || 1;
    const t0 = o.t0 == null ? p / 2 : o.t0;
    const duty = o.duty || 0.5;
    const ev = [[0, 0]];
    for (let k = 0; k < n; k++) ev.push([t0 + k * p, 1], [t0 + k * p + p * duty, 0]);
    return ev;
  };
  /** Events from one value per slot: F.slots([0, 1, 1, 0]) → [[0, 0], [1, 1], [3, 0]]. o: {w (slot length, 1), t0 (0)} */
  F.slots = (vals, o = {}) => {
    const w = o.w || 1;
    const t0 = o.t0 || 0;
    const ev = [[0, vals[0]]];
    for (let i = 1; i < vals.length; i++) if (vals[i] !== vals[i - 1]) ev.push([t0 + i * w, vals[i]]);
    return ev;
  };
  /**
   * A timing diagram. (x, y) = top-left corner of the waveform area; the names are written to the left of x.
   * rows: [{name (F.name syntax), ev: [[t, level]…] (level 0 or 1; the first event sets the starting level),
   *         color, width, h (row height), amp, nameColor, note (muted text right of the name… not drawn if absent),
   *         bus: [[t0, t1, text, {color, fill, opacity}]…] (a row of value boxes instead of a waveform)}]
   * o: {sw (px per time unit), T (total time), rh (row height, 36), amp (waveform height, 18), slope (px per edge, 0),
   *     nameSize (14), base (thin line under every waveform, true)}
   * Returns {svg, X(t), lo(i), hi(i) (y of level 0 and 1 of row i), mid(i), top, bottom, w,
   *          guide(t, i0, i1, o) (dashed vertical line across rows i0…i1), band(t0, t1, o) (soft area across rows;
   *          o: {color, opacity, i0, i1, pad}), edge(i, t, o) (arrow head on a rising or falling edge of row i)}.
   */
  F.timing = (x, y, rows, o = {}) => {
    const sw = o.sw || 40;
    const T = o.T;
    const rh = o.rh || 36;
    const amp = o.amp || 18;
    const sl = o.slope || 0;
    const X = (t) => x + t * sw;
    const tops = [];
    let yy = y;
    rows.forEach((r) => {
      tops.push(yy);
      yy += r.h || rh;
    });
    const lo = (i) => tops[i] + ((rows[i].h || rh) + (rows[i].amp || amp)) / 2;
    const hi = (i) => lo(i) - (rows[i].amp || amp);
    let s = '';
    rows.forEach((r, i) => {
      const col = r.color || C.dig;
      if (r.name) s += F.name(x - 12, (lo(i) + hi(i)) / 2 + 5, r.name, { size: o.nameSize || 14, anchor: 'end', color: r.nameColor || (r.bus ? C.muted : col) });
      if (r.bus) {
        const bh = Math.min(22, (r.h || rh) - 8);
        const ym = (lo(i) + hi(i)) / 2;
        r.bus.forEach(([t0, t1, text, bo = {}]) => {
          const xa = X(t0) + 1.5;
          const xb = X(t1) - 1.5;
          s += '<rect x="' + r1(xa) + '" y="' + r1(ym - bh / 2) + '" width="' + r1(Math.max(2, xb - xa)) + '" height="' + bh + '" rx="5" style="fill:' + (bo.fill || C.panel) + ';fill-opacity:' + (bo.opacity == null ? 1 : bo.opacity) + ';stroke:' + (bo.stroke || C.line) + ';stroke-width:1.3"/>';
          if (text != null && text !== '') s += S.text((xa + xb) / 2, ym + 4.6, text, { size: bo.size || 13, weight: 700, mono: bo.mono !== false, anchor: 'middle', color: bo.color || C.ink, raw: true });
        });
        return;
      }
      if (o.base !== false) s += S.line(X(0), lo(i), X(T), lo(i), { color: C.grid, width: 1 });
      let d = 'M' + r1(X(r.ev[0][0])) + ',' + r1(r.ev[0][1] ? hi(i) : lo(i));
      let last = r.ev[0][1];
      for (let k = 1; k < r.ev.length; k++) {
        const [t, v] = r.ev[k];
        if (v === last) continue;
        d += ' H' + r1(X(t) - sl / 2) + ' L' + r1(X(t) + sl / 2) + ',' + r1(v ? hi(i) : lo(i));
        last = v;
      }
      d += ' H' + r1(X(T));
      s += S.path(d, { color: col, width: r.width || 2.2 });
    });
    const bottom = yy;
    return {
      svg: s, X, lo, hi, mid: (i) => (lo(i) + hi(i)) / 2, top: y, bottom, w: T * sw,
      rowTop: (i) => tops[i], rowBot: (i) => tops[i] + (rows[i].h || rh),
      guide: (t, i0 = 0, i1 = rows.length - 1, g = {}) => S.line(X(t), tops[i0] + (g.dy0 || 2), X(t), tops[i1] + (rows[i1].h || rh) - 2 + (g.dy1 || 0), { color: g.color || C.muted, width: g.width || 1.2, dash: g.dash || '4 4', cap: 'butt' }),
      band: (t0, t1, b = {}) => {
        const i0 = b.i0 == null ? 0 : b.i0;
        const i1 = b.i1 == null ? rows.length - 1 : b.i1;
        const pad = b.pad == null ? 0 : b.pad;
        return F.area(X(t0), tops[i0] - pad, X(t1) - X(t0), tops[i1] + (rows[i1].h || rh) - tops[i0] + 2 * pad, b.color || C.acc, b.opacity == null ? 0.1 : b.opacity, b.rx == null ? 4 : b.rx);
      },
      edge: (i, t, e = {}) => {
        const up = e.up !== false;
        const ym = (lo(i) + hi(i)) / 2;
        return S.head(X(t), ym + (up ? -5 : 5), up ? -Math.PI / 2 : Math.PI / 2, { color: e.color || rows[i].color || C.dig, head: e.head || 9 });
      },
    };
  };

  /* ------------------------------------------------------------ components */
  /**
   * A seven-segment digit. (x, y) = top-left corner. o: {w (44), h (78), t (segment thickness, 8), on: 'abcdefg'
   * (the lit segments), names (write the segment letters), color (lit), off (dark segments), tilt}
   */
  F.seg7 = (x, y, o = {}) => {
    const w = o.w || 44;
    const h = o.h || 78;
    const t = o.t || 8;
    const on = o.on == null ? 'abcdefg' : o.on;
    const g = 1.6; // gap between segments
    const hbar = (cx, cy, len) => {
      const a = len / 2 - g;
      return [[cx - a, cy], [cx - a + t / 2, cy - t / 2], [cx + a - t / 2, cy - t / 2], [cx + a, cy], [cx + a - t / 2, cy + t / 2], [cx - a + t / 2, cy + t / 2]];
    };
    const vbar = (cx, cy, len) => {
      const a = len / 2 - g;
      return [[cx, cy - a], [cx + t / 2, cy - a + t / 2], [cx + t / 2, cy + a - t / 2], [cx, cy + a], [cx - t / 2, cy + a - t / 2], [cx - t / 2, cy - a + t / 2]];
    };
    const L = w - t; // length of a horizontal segment (between the centers of the vertical ones)
    const V = (h - t) / 2;
    const xl = x + t / 2;
    const xr = x + w - t / 2;
    const yt = y + t / 2;
    const ym = y + h / 2;
    const yb = y + h - t / 2;
    const segs = {
      a: [hbar(x + w / 2, yt, L), [x + w / 2, yt]],
      b: [vbar(xr, (yt + ym) / 2, V), [xr, (yt + ym) / 2]],
      c: [vbar(xr, (ym + yb) / 2, V), [xr, (ym + yb) / 2]],
      d: [hbar(x + w / 2, yb, L), [x + w / 2, yb]],
      e: [vbar(xl, (ym + yb) / 2, V), [xl, (ym + yb) / 2]],
      f: [vbar(xl, (yt + ym) / 2, V), [xl, (yt + ym) / 2]],
      g: [hbar(x + w / 2, ym, L), [x + w / 2, ym]],
    };
    let s = '';
    const centers = {};
    Object.keys(segs).forEach((k) => {
      const lit = on.includes(k);
      const hl = o.mark && o.mark.includes(k);
      s += '<polygon points="' + segs[k][0].map((p) => r1(p[0]) + ',' + r1(p[1])).join(' ') + '" style="fill:' + (lit ? o.color || C.bad : o.off || C.line) + (lit ? '' : ';fill-opacity:.55') +
        (hl ? ';stroke:' + (o.markColor || C.acc) + ';stroke-width:2' : '') + '"/>';
      centers[k] = segs[k][1];
    });
    if (o.names) {
      const off = { a: [0, -t / 2 - 5], b: [t / 2 + 9, 4.5], c: [t / 2 + 9, 4.5], d: [0, t / 2 + 15], e: [-t / 2 - 9, 4.5], f: [-t / 2 - 9, 4.5], g: [0, -t / 2 - 4] };
      Object.keys(segs).forEach((k) => (s += S.text(centers[k][0] + off[k][0], centers[k][1] + off[k][1], k, { size: 13, weight: 700, anchor: 'middle', color: C.muted, raw: true })));
    }
    return { svg: s, c: centers, w, h };
  };
  /** Zig-zag resistor between (x1, y1) and (x2, y2) (horizontal or vertical), with its leads. o: {color, len (36)} */
  F.res = (x1, y1, x2, y2, o = {}) => {
    const L = Math.hypot(x2 - x1, y2 - y1);
    const len = Math.min(o.len || 36, L);
    const ux = (x2 - x1) / L;
    const uy = (y2 - y1) / L;
    const s0 = (L - len) / 2;
    const pts = [[x1, y1], [x1 + ux * s0, y1 + uy * s0]];
    for (let k = 0; k < 6; k++) {
      const t = s0 + (len * (k + 0.5)) / 6;
      const d = k % 2 ? 6 : -6;
      pts.push([x1 + ux * t - uy * d, y1 + uy * t + ux * d]);
    }
    pts.push([x1 + ux * (s0 + len), y1 + uy * (s0 + len)], [x2, y2]);
    return S.wire(pts, { color: o.color || C.wire, width: 2 });
  };
  /**
   * LED in a horizontal wire from (x1, y) to (x2, y), conducting from left to right (anode on the left); with
   * o.rev the anode is on the right. o: {lit (filled in the glow color, with light arrows), color}
   */
  F.led = (x1, x2, y, o = {}) => {
    const col = o.color || C.wire;
    const xm = (x1 + x2) / 2;
    const d = o.rev ? -1 : 1;
    let s = S.wire([[x1, y], [xm - 8, y]], { color: col }) + S.wire([[xm + 8, y], [x2, y]], { color: col });
    s += '<polygon points="' + r1(xm - 8 * d) + ',' + r1(y - 9) + ' ' + r1(xm - 8 * d) + ',' + r1(y + 9) + ' ' + r1(xm + 8 * d) + ',' + r1(y) + '" style="fill:' + (o.lit ? C.glow : C.panel) + ';stroke:' + col + ';stroke-width:2;stroke-linejoin:round"/>';
    s += S.line(xm + 8 * d, y - 9, xm + 8 * d, y + 9, { color: col, width: 2.2 });
    if (o.lit) {
      [[-3, 0], [6, 0]].forEach(([dx]) => {
        s += S.arrow(xm + dx, y - 13, xm + dx + 7, y - 23, { color: C.warn, width: 1.5, head: 5.5 });
      });
    }
    return s;
  };
  /** Ground symbol hanging from (x, y) and a supply bar with its name above (x, y). */
  F.gnd = (x, y) => S.gnd(x, y);
  F.vcc = (x, y, label) => S.line(x - 14, y, x + 14, y, { color: C.pos, width: 2.6 }) + S.text(x, y - 7, label || '+5 V', { size: 13, weight: 700, anchor: 'middle', color: C.pos });

  /* --------------------------------------------------------- state diagrams */
  /** A state circle with one or two lines of text. o: {r (22), color, fill, dash, size, sub (second line), textColor} */
  F.state = (x, y, t, o = {}) => {
    const r = o.r || 22;
    let s = '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r + '" style="fill:' + (o.fill || C.panel) + ';stroke:' + (o.color || C.ink) + ';stroke-width:' + (o.width || 2) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
    s += S.text(x, y + (o.sub ? -1 : 5), t, { size: o.size || 15, weight: 700, anchor: 'middle', color: o.textColor || o.color || C.ink, raw: true });
    if (o.sub) s += S.text(x, y + 13, o.sub, { size: 11.5, weight: 600, mono: true, anchor: 'middle', color: o.subColor || C.muted, raw: true });
    return s;
  };
  /**
   * A curved arrow from the rim of a circle of radius ra around a to the rim of a circle of radius rb around b.
   * o: {bend (how far the curve bows to the left of the direction of travel, px), color, width, dash, head}
   * Returns {svg, mid: [x, y] (the top of the bow, for a label)}.
   */
  F.arc = (a, b, ra, rb, o = {}) => {
    const bend = o.bend == null ? 14 : o.bend;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L = Math.hypot(dx, dy);
    const nx = dy / L;
    const ny = -dx / L;
    const cx = (a[0] + b[0]) / 2 + nx * bend * 2;
    const cy = (a[1] + b[1]) / 2 + ny * bend * 2;
    const unit = (p, q) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    };
    const ua = unit(a, [cx, cy]);
    const ub = unit(b, [cx, cy]);
    const p0 = [a[0] + ua[0] * ra, a[1] + ua[1] * ra];
    const p1 = [b[0] + ub[0] * (rb + 2), b[1] + ub[1] * (rb + 2)];
    const col = o.color || C.ink;
    const hd = o.head || 8;
    const pe = [p1[0] + ub[0] * hd * 0.7, p1[1] + ub[1] * hd * 0.7];
    const s = S.path('M' + r1(p0[0]) + ',' + r1(p0[1]) + ' Q' + r1(cx) + ',' + r1(cy) + ' ' + r1(pe[0]) + ',' + r1(pe[1]), { color: col, width: o.width || 1.8, dash: o.dash }) +
      S.head(p1[0], p1[1], Math.atan2(-ub[1], -ub[0]), { color: col, head: hd });
    return { svg: s, mid: [(a[0] + b[0]) / 2 + nx * bend, (a[1] + b[1]) / 2 + ny * bend] };
  };
})();
