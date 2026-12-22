/* Digital building blocks — shared kit for the sims in this folder.
 *
 * EL.blocksKit (K) offers:
 *   K.net()      a tiny event-driven gate-level simulator. Signals keep a time-stamped history,
 *                gates have a propagation delay, and every wire carries its new level as a
 *                visible "front" that travels from the driver to each input it feeds.
 *   K.wireH()    draw a wire colored by the level history (shows the traveling front)
 *   K.wave()     scrolling logic-analyzer view drawn from signal histories
 *   K.gate()     gate symbol with "busy" (propagating) and active/dim styling
 *   K.pins()     pin positions of a gate without drawing it
 *   K.pad(), K.seg7(), K.lbl() (labels with an overbar: '~Q', '~S_{1}'), K.rgba(), K.sub() …
 * Times inside a net are in abstract units (τ = one gate delay unless a sim says otherwise).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = (EL.blocksKit = {});
  const TH = () => EL.theme();

  /* ------------------------------------------------------------ color + text */
  K.rgba = function (c, a) {
    c = String(c || '').trim();
    let m = c.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
    if (m) c = '#' + m[1] + m[1] + m[2] + m[2] + m[3] + m[3];
    m = c.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i);
    if (m) return 'rgba(' + parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16) + ',' + a + ')';
    m = c.match(/^rgba?\(([^)]+)\)$/i);
    if (m) {
      const p = m[1].split(',').map((s) => s.trim());
      return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')';
    }
    return c;
  };
  /** Level color: 1 → high, 0 → low, null → muted. */
  K.lc = (v) => {
    const t = TH();
    return v == null ? t.muted : v ? t.high : t.low;
  };

  /**
   * Label with optional overbar: '~Q', '~S_{1}', '~R'. Everything else as EL.draw.label.
   * The bar covers the signal name only: the text up to the first space or '_' ('~PRE = 0' bars PRE).
   * Returns the text width.
   */
  K.lbl = function (g, text, x, y, o = {}) {
    text = String(text);
    if (text[0] !== '~') return D.label(g, text, x, y, o);
    const body = text.slice(1);
    const main = body.split(/[\s_]/)[0];
    const w = D.label(g, body, x, y, o);
    const t = TH();
    const size = o.size || 13;
    g.save();
    g.font = (o.bold ? '600 ' : '') + size + 'px ' + (o.mono ? t.mono : t.font);
    const mw = g.measureText(main).width;
    const sx = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    const base = o.baseline || 'middle';
    const top = base === 'middle' ? y - size * 0.55 : base === 'top' ? y - 1 : y - size * 0.95;
    g.strokeStyle = o.color || t.ink;
    g.lineWidth = Math.max(1, size / 11);
    g.beginPath();
    g.moveTo(sx + 0.5, top);
    g.lineTo(sx + mw - 0.5, top);
    g.stroke();
    g.restore();
    return w;
  };

  /* ------------------------------------------------------------ geometry */
  /** Part of a polyline between distances a and b. */
  K.sub = function (pts, a, b) {
    const out = [];
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const x0 = pts[i - 1][0], y0 = pts[i - 1][1], x1 = pts[i][0], y1 = pts[i][1];
      const L = Math.hypot(x1 - x0, y1 - y0);
      const s0 = acc;
      acc += L;
      if (L === 0 || acc < a || s0 > b) continue;
      const fa = Math.max(0, (a - s0) / L), fb = Math.min(1, (b - s0) / L);
      if (!out.length) out.push([x0 + (x1 - x0) * fa, y0 + (y1 - y0) * fa]);
      out.push([x0 + (x1 - x0) * fb, y0 + (y1 - y0) * fb]);
    }
    return out;
  };
  K.len = (pts) => D.pathLength(pts);

  /** Orthogonal route helper: from p through a list of x / y moves. K.route([x,y], 'h', 120, 'v', 40) */
  K.route = function (p, ...moves) {
    const pts = [p.slice()];
    let cur = p.slice();
    for (let i = 0; i < moves.length; i += 2) {
      cur = moves[i] === 'h' ? [moves[i + 1], cur[1]] : [cur[0], moves[i + 1]];
      pts.push(cur);
    }
    return pts;
  };

  /** Gate pin positions (same math as EL.draw.gate) without drawing. */
  K.pins = function (type, x, y, w, h, n) {
    type = String(type).toUpperCase();
    const inv = /^(NOT|NAND|NOR|XNOR)$/.test(type);
    const base = type.replace(/^N(?=AND|OR)/, '').replace('XNOR', 'XOR').replace('NOT', 'BUF');
    n = n || (type === 'NOT' || type === 'BUF' ? 1 : 2);
    const bw = inv ? w - 10 : w;
    const ins = [];
    for (let i = 0; i < n; i++) {
      const yy = n === 1 ? y + h / 2 : y + (h * (i + 1)) / (n + 1);
      let xx = x;
      if (base === 'OR' || base === 'XOR') {
        const f = (yy - y) / h;
        xx = x + (base === 'XOR' ? 7 : 0) + 2 * f * (1 - f) * bw * 0.25;
      }
      ins.push([xx, yy]);
    }
    return { ins, out: [x + w, y + h / 2] };
  };

  /* ------------------------------------------------------------ histories */
  K.hist = (v0) => ({ v: v0, h: [[-Infinity, v0]] });
  /** Value of a history at time t. */
  K.at = function (H, t) {
    const h = H.h;
    let lo = 0, hi = h.length - 1;
    if (t >= h[hi][0]) return h[hi][1];
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (h[mid][0] <= t) lo = mid;
      else hi = mid - 1;
    }
    return h[lo][1];
  };
  /** Record a new value at time t; prunes entries older than `keep`. Returns true if it changed. */
  K.push = function (H, t, v, keep) {
    if (H.v === v) return false;
    H.v = v;
    H.h.push([t, v]);
    if (keep) {
      let i = 0;
      while (i < H.h.length - 2 && H.h[i + 1][0] < t - keep) i++;
      if (i) H.h.splice(0, i);
    }
    return true;
  };
  /** Time of the last change (or -Infinity). */
  K.lastChange = (H) => H.h[H.h.length - 1][0];

  /* ------------------------------------------------------------ wires */
  /** Plain wire in the color of a logic level. */
  K.wire = function (g, pts, v, o = {}) {
    if (!pts || pts.length < 2) return;
    D.wire(g, pts, { color: o.color || K.lc(v), width: o.width || (v ? 3 : 2.3), dash: o.dash });
  };

  /**
   * Wire whose level travels from pts[0] at `speed` px per time unit.
   * o: {front (bool, glowing dot at each traveling edge), dots:[index of junction points], width}
   */
  K.wireH = function (g, pts, H, now, speed, o = {}) {
    if (!pts || pts.length < 2) return;
    const L = D.pathLength(pts);
    const h = H.h;
    let k = h.length - 1;
    while (k > 0 && h[k][0] > now) k--;
    const segs = [];
    let d0 = 0;
    for (;;) {
      const tk = h[k][0];
      const d1 = speed > 0 && isFinite(tk) ? (now - tk) * speed : Infinity;
      if (d1 >= L || k === 0) {
        segs.push([d0, L, h[k][1]]);
        break;
      }
      if (d1 > d0) segs.push([d0, d1, h[k][1]]);
      d0 = Math.max(d0, d1);
      k--;
    }
    // draw from the far end so the newest level is on top
    for (let i = segs.length - 1; i >= 0; i--) {
      const [a, b, v] = segs[i];
      K.wire(g, K.sub(pts, a, b), v, o);
    }
    if (o.dots) {
      o.dots.forEach((idx) => {
        const d = D.pathLength(pts.slice(0, idx + 1));
        const v = speed > 0 ? K.at(H, now - d / speed) : H.v;
        D.dot(g, pts[idx][0], pts[idx][1], 4, K.lc(v));
      });
    }
    if (o.front !== false) {
      for (let i = 0; i < segs.length - 1; i++) {
        const d = segs[i][1];
        if (d <= 0 || d >= L) continue;
        const p = D.pointAt(pts, d);
        const t = TH();
        g.save();
        g.shadowColor = K.lc(segs[i][2]);
        g.shadowBlur = 10;
        g.fillStyle = K.lc(segs[i][2]);
        g.beginPath();
        g.arc(p[0], p[1], 4.5, 0, Math.PI * 2);
        g.fill();
        g.shadowBlur = 0;
        g.strokeStyle = t.simBg;
        g.lineWidth = 1.2;
        g.stroke();
        g.restore();
      }
    }
  };

  /** Translucent highlight under a path (data-path display). */
  K.halo = function (g, pts, o = {}) {
    if (!pts || pts.length < 2) return;
    const t = TH();
    const c = o.color || t.accent;
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.strokeStyle = K.rgba(c, t.dark ? 0.3 : 0.2);
    g.lineWidth = o.width || 12;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
    g.restore();
  };

  /** Small dots marching along a path (drawn on top of the wires). */
  K.march = function (g, pts, phase, o = {}) {
    if (!pts || pts.length < 2) return;
    const t = TH();
    const L = D.pathLength(pts);
    const sp = o.spacing || 26;
    const c = o.color || t.accent;
    g.save();
    g.fillStyle = c;
    g.strokeStyle = t.simBg;
    g.lineWidth = 1.2;
    for (let d = ((phase % sp) + sp) % sp; d < L; d += sp) {
      const p = D.pointAt(pts, d);
      g.beginPath();
      g.arc(p[0], p[1], o.r || 2.8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.restore();
  };

  /* ------------------------------------------------------------ gates and parts */
  /**
   * Gate symbol. o: {inputs, busy (0..1 while an output change is on its way, else <0), active, dim, label, labelPos}
   */
  K.gate = function (g, type, x, y, w, h, o = {}) {
    const t = TH();
    const busy = o.busy == null ? -1 : o.busy;
    let fill = t.panel, stroke = t.ink;
    if (o.dim) stroke = t.muted;
    if (o.active) {
      fill = K.rgba(t.accent, t.dark ? 0.24 : 0.12);
      stroke = t.accent;
    }
    if (busy >= 0) fill = K.rgba(t.glow, 0.3 + 0.4 * Math.sin(Math.min(1, busy) * Math.PI));
    g.save();
    if (o.dim) g.globalAlpha = 0.6;
    if (o.active || busy >= 0) {
      g.shadowColor = busy >= 0 ? t.glow : t.accent;
      g.shadowBlur = 12;
    }
    const p = D.gate(g, type, x, y, w, h, { inputs: o.inputs, fill, color: stroke });
    g.restore();
    if (busy >= 0) K.ring(g, x + w * 0.42, y - 9, 5.5, busy);
    if (o.label) {
      const below = o.labelPos !== 'above';
      D.label(g, o.label, x + w * 0.42, below ? y + h + 11 : y - (busy >= 0 ? 22 : 9), { align: 'center', size: 11, color: t.muted });
    }
    return p;
  };

  /** Small progress ring (gate delay in progress). */
  K.ring = function (g, x, y, r, f) {
    const t = TH();
    g.save();
    g.lineWidth = 2.6;
    g.strokeStyle = K.rgba(t.warn, 0.28);
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = t.warn;
    g.beginPath();
    g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.max(0.05, Math.min(1, f)) * Math.PI * 2);
    g.stroke();
    g.restore();
  };

  /** Bit box: shows 0/1, label beside it. o: {size, side:'left'|'right'|'above'|'below', active, name color} */
  K.pad = function (g, x, y, label, v, o = {}) {
    const t = TH();
    const s = o.size || 22;
    g.save();
    D.roundRect(g, x - s / 2, y - s / 2, s, s, 5);
    g.fillStyle = v ? K.rgba(t.high, t.dark ? 0.22 : 0.14) : t.panel;
    g.fill();
    g.strokeStyle = o.ring ? t.accent : v ? t.high : t.line;
    g.lineWidth = o.ring ? 2.2 : 1.5;
    g.stroke();
    g.restore();
    D.label(g, v == null ? '–' : String(v), x, y + 0.5, { align: 'center', size: o.fs || 13, bold: true, mono: true, color: v ? t.high : t.muted });
    if (label) {
      const side = o.side || 'left';
      const fs = o.labelSize || 13;
      const lo = { size: fs, bold: true, color: o.labelColor || t.ink };
      if (side === 'left') K.lbl(g, label, x - s / 2 - 6, y, Object.assign(lo, { align: 'right' }));
      else if (side === 'right') K.lbl(g, label, x + s / 2 + 6, y, Object.assign(lo, { align: 'left' }));
      else if (side === 'above') K.lbl(g, label, x, y - s / 2 - 9, Object.assign(lo, { align: 'center' }));
      else K.lbl(g, label, x, y + s / 2 + 10, Object.assign(lo, { align: 'center' }));
    }
  };

  /** Rounded panel. */
  K.panel = function (g, x, y, w, h, o = {}) {
    const t = TH();
    g.save();
    D.roundRect(g, x, y, w, h, o.r || 10);
    g.fillStyle = o.fill || K.rgba(t.panel, 0.7);
    g.fill();
    if (o.stroke !== false) {
      g.strokeStyle = o.stroke || t.line;
      g.lineWidth = o.lw || 1;
      if (o.dash) g.setLineDash(o.dash);
      g.stroke();
    }
    g.restore();
  };

  /** Pill-shaped tag with text. Returns width. */
  K.tag = function (g, text, x, y, color, o = {}) {
    const t = TH();
    const size = o.size || 11.5;
    g.save();
    g.font = '700 ' + size + 'px ' + t.font;
    const w = g.measureText(text).width + 14;
    const sx = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    D.roundRect(g, sx, y - size * 0.85, w, size * 1.7, size * 0.85);
    // opaque base first, so wires and bus lines under the pill do not show through the tint
    g.fillStyle = t.simBg;
    g.fill();
    g.fillStyle = K.rgba(color, t.dark ? 0.22 : 0.13);
    g.fill();
    g.strokeStyle = K.rgba(color, 0.7);
    g.lineWidth = 1;
    g.stroke();
    g.restore();
    D.label(g, text, sx + w / 2, y + 0.5, { align: 'center', size, bold: true, color });
    return w;
  };

  /**
   * Small table drawn on the canvas. cells: rows of strings (first row = header when o.headRow).
   * o: {colW (number|array), rowH, size, headRow, headCol, hiRow, hiCol, sepCols:[c], sepRows:[r],
   *     color(r, c, text) → color | null, align:'center'}
   * Returns {w, h}.
   */
  K.grid = function (g, x, y, cells, o = {}) {
    const t = TH();
    const rowH = o.rowH || 20;
    const size = o.size || 12;
    const nC = Math.max(...cells.map((r) => r.length));
    const colW = Array.isArray(o.colW) ? o.colW : Array(nC).fill(o.colW || 26);
    const W = colW.reduce((a, b) => a + b, 0);
    const Ht = rowH * cells.length;
    K.panel(g, x - 4, y - 3, W + 8, Ht + 6, { r: 7, fill: K.rgba(t.panel, t.dark ? 0.6 : 0.7) });
    const cx = [];
    let acc = x;
    colW.forEach((cw) => {
      cx.push(acc);
      acc += cw;
    });
    g.save();
    if (o.hiRow != null && o.hiRow >= 0) {
      g.fillStyle = K.rgba(o.hiColor || t.accent, t.dark ? 0.3 : 0.16);
      D.roundRect(g, x - 2, y + o.hiRow * rowH + 1, W + 4, rowH - 2, 5);
      g.fill();
      g.strokeStyle = K.rgba(o.hiColor || t.accent, 0.8);
      g.lineWidth = 1.2;
      g.stroke();
    }
    if (o.hiCol != null && o.hiCol >= 0) {
      g.fillStyle = K.rgba(o.hiColor || t.accent, t.dark ? 0.3 : 0.16);
      D.roundRect(g, cx[o.hiCol] + 1, y - 1, colW[o.hiCol] - 2, Ht + 2, 5);
      g.fill();
      g.strokeStyle = K.rgba(o.hiColor || t.accent, 0.8);
      g.lineWidth = 1.2;
      g.stroke();
    }
    g.strokeStyle = t.line;
    g.lineWidth = 1;
    g.beginPath();
    if (o.headRow) {
      g.moveTo(x, Math.round(y + rowH) + 0.5);
      g.lineTo(x + W, Math.round(y + rowH) + 0.5);
    }
    if (o.headCol) {
      g.moveTo(Math.round(x + colW[0]) + 0.5, y);
      g.lineTo(Math.round(x + colW[0]) + 0.5, y + Ht);
    }
    (o.sepCols || []).forEach((c) => {
      const xx = Math.round(cx[c] + colW[c]) + 0.5;
      g.moveTo(xx, y + 2);
      g.lineTo(xx, y + Ht - 2);
    });
    (o.sepRows || []).forEach((r) => {
      const yy = Math.round(y + (r + 1) * rowH) + 0.5;
      g.moveTo(x, yy);
      g.lineTo(x + W, yy);
    });
    g.stroke();
    g.restore();
    cells.forEach((row, r) => {
      row.forEach((txt, c) => {
        if (txt == null || txt === '') return;
        const head = (o.headRow && r === 0) || (o.headCol && c === 0);
        let col = head ? t.muted : t.ink;
        if (o.color) col = o.color(r, c, txt) || col;
        K.lbl(g, String(txt), cx[c] + colW[c] / 2, y + r * rowH + rowH / 2 + 0.5, {
          align: 'center', size: head ? size - 0.5 : size, bold: head || (o.boldHi && r === o.hiRow), mono: !head || o.monoHead, color: col,
        });
      });
    });
    return { w: W, h: Ht, cx, colW };
  };

  /* ------------------------------------------------------------ seven-segment digit */
  K.SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  /**
   * Seven-segment digit, top-left (x,y), height h. lit: string of segment letters or {a:1,...}.
   * o: {color, labels (draw a–g), off}
   */
  K.seg7 = function (g, x, y, h, lit, o = {}) {
    const t = TH();
    const w = h * 0.56;
    const k = h * 0.115;
    const gap = k * 0.18;
    const on = (s) => (typeof lit === 'string' ? lit.indexOf(s) >= 0 : !!(lit && lit[s]));
    const col = o.color || t.bad;
    const H2 = h / 2;
    const segs = {
      a: ['h', k / 2 + gap, k / 2, w - k / 2 - gap],
      d: ['h', k / 2 + gap, h - k / 2, w - k / 2 - gap],
      g: ['h', k / 2 + gap, H2, w - k / 2 - gap],
      f: ['v', k / 2, k / 2 + gap, H2 - gap],
      b: ['v', w - k / 2, k / 2 + gap, H2 - gap],
      e: ['v', k / 2, H2 + gap, h - k / 2 - gap],
      c: ['v', w - k / 2, H2 + gap, h - k / 2 - gap],
    };
    const skew = o.skew == null ? 0.08 : o.skew;
    const P = (px, py) => [x + px + (h - py) * skew, y + py];
    g.save();
    for (const s in segs) {
      const [dir, a, b, c] = segs[s];
      let pts;
      if (dir === 'h') pts = [P(a, b), P(a + k / 2, b - k / 2), P(c - k / 2, b - k / 2), P(c, b), P(c - k / 2, b + k / 2), P(a + k / 2, b + k / 2)];
      else pts = [P(a, b), P(a + k / 2, b + k / 2), P(a + k / 2, c - k / 2), P(a, c), P(a - k / 2, c - k / 2), P(a - k / 2, b + k / 2)];
      const lit1 = on(s);
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.closePath();
      if (lit1) {
        g.shadowColor = col;
        g.shadowBlur = o.glow == null ? 14 : o.glow;
        g.fillStyle = col;
      } else {
        g.shadowBlur = 0;
        g.fillStyle = o.off || K.rgba(t.muted, t.dark ? 0.16 : 0.13);
      }
      g.fill();
      g.shadowBlur = 0;
      if (o.labels) {
        const mx = dir === 'h' ? (a + c) / 2 : a;
        const my = dir === 'h' ? b : (b + c) / 2;
        let lx = mx, ly = my;
        if (s === 'a') ly -= k * 1.35;
        if (s === 'd') ly += k * 1.45;
        if (s === 'g') ly -= k * 1.15;
        if (s === 'b' || s === 'c') lx += k * 1.5;
        if (s === 'f' || s === 'e') lx -= k * 1.5;
        const pp = P(lx, ly);
        D.label(g, s, pp[0], pp[1], { align: 'center', size: o.labelSize || 11, bold: true, color: lit1 ? col : o.labelOff || t.muted });
      }
    }
    g.restore();
    return { w: w + h * skew, h };
  };

  /* ------------------------------------------------------------ logic-analyzer view */
  /**
   * K.wave(g, rect, rows, o)
   * rows: [{name, H (history), color, bus (bool), fmt(v)}]
   * o: {t0, t1, now, labelW, grid (time step), marks:[{t,color}], shade:[{a,b,color}], cursor (bool)}
   */
  K.wave = function (g, r, rows, o) {
    const t = TH();
    const lw = o.labelW == null ? 50 : o.labelW;
    const x0 = r.x + lw;
    const w = Math.max(10, r.w - lw - 6);
    const t0 = o.t0, t1 = o.t1;
    const now = o.now == null ? t1 : o.now;
    const X = (tt) => x0 + ((tt - t0) / (t1 - t0)) * w;
    const rh = r.h / rows.length;
    K.panel(g, r.x, r.y, r.w, r.h, { r: 8, fill: K.rgba(t.panel, t.dark ? 0.55 : 0.6) });
    g.save();
    g.beginPath();
    g.rect(x0, r.y + 1, w, r.h - 2);
    g.clip();
    if (o.shade) {
      o.shade.forEach((s) => {
        g.fillStyle = s.color;
        g.fillRect(X(s.a), r.y, X(s.b) - X(s.a), r.h);
      });
    }
    if (o.grid) {
      g.strokeStyle = t.grid;
      g.lineWidth = 1;
      g.beginPath();
      const first = Math.ceil(t0 / o.grid) * o.grid;
      for (let tt = first; tt <= t1 + 1e-9; tt += o.grid) {
        const xx = Math.round(X(tt)) + 0.5;
        g.moveTo(xx, r.y);
        g.lineTo(xx, r.y + r.h);
      }
      g.stroke();
    }
    // row separators
    g.strokeStyle = K.rgba(t.line, 0.6);
    g.lineWidth = 1;
    g.beginPath();
    for (let k = 1; k < rows.length; k++) {
      const yy = Math.round(r.y + k * rh) + 0.5;
      g.moveTo(x0, yy);
      g.lineTo(x0 + w, yy);
    }
    g.stroke();
    rows.forEach((row, k) => {
      const top = r.y + k * rh + rh * 0.24;
      const bot = r.y + (k + 1) * rh - rh * 0.24;
      const col = row.color || t.digital;
      const H = row.H;
      const tEnd = Math.min(t1, now);
      const segs = []; // [ta, tb, v]
      let v = K.at(H, t0);
      let ta = t0;
      H.h.forEach(([tc, vc]) => {
        if (tc <= t0 || tc > tEnd) return;
        segs.push([ta, tc, v]);
        ta = tc;
        v = vc;
      });
      segs.push([ta, tEnd, v]);
      if (!row.bus) {
        // light fill under high levels
        g.fillStyle = K.rgba(col, t.dark ? 0.16 : 0.1);
        segs.forEach(([a, b, vv]) => vv && g.fillRect(X(a), top, X(b) - X(a), bot - top));
        g.strokeStyle = col;
        g.lineWidth = 2;
        g.lineJoin = 'round';
        g.beginPath();
        segs.forEach(([a, b, vv], i) => {
          const yy = vv ? top : bot;
          if (i === 0) g.moveTo(X(a), yy);
          else g.lineTo(X(a), yy);
          g.lineTo(X(b), yy);
        });
        g.stroke();
      } else {
        const fmt = row.fmt || ((x) => String(x));
        const mid = (top + bot) / 2;
        segs.forEach(([a, b, vv], i) => {
          const xa = X(a), xb = X(b);
          const ch = 4;
          const open = i === segs.length - 1 && b >= now - 1e-9;
          g.beginPath();
          g.moveTo(xa, mid);
          g.lineTo(xa + ch, top);
          g.lineTo(open ? xb : xb - ch, top);
          if (!open) g.lineTo(xb, mid);
          g.moveTo(xa, mid);
          g.lineTo(xa + ch, bot);
          g.lineTo(open ? xb : xb - ch, bot);
          if (!open) g.lineTo(xb, mid);
          g.fillStyle = K.rgba(col, t.dark ? 0.14 : 0.09);
          g.strokeStyle = col;
          g.lineWidth = 1.6;
          g.stroke();
          const txt = fmt(vv);
          g.font = '600 11px ' + t.mono;
          const tw = g.measureText(txt).width;
          if (xb - xa > tw + 10) D.label(g, txt, (Math.max(xa, x0) + Math.min(xb, x0 + w)) / 2, mid + 0.5, { align: 'center', size: 11, mono: true, bold: true, color: col });
        });
      }
    });
    if (o.marks) {
      o.marks.forEach((m) => {
        const xx = X(m.t);
        g.strokeStyle = m.color || t.accent;
        g.lineWidth = 1;
        g.setLineDash([3, 3]);
        g.beginPath();
        g.moveTo(xx, r.y);
        g.lineTo(xx, r.y + r.h);
        g.stroke();
        g.setLineDash([]);
      });
    }
    if (o.cursor !== false && now <= t1) {
      const xx = X(now);
      g.strokeStyle = t.accent;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(xx, r.y);
      g.lineTo(xx, r.y + r.h);
      g.stroke();
    }
    g.restore();
    rows.forEach((row, k) => {
      K.lbl(g, row.name, r.x + 8, r.y + (k + 0.5) * rh, { size: 12, bold: true, mono: true, color: row.color || t.ink });
    });
    return { X, x0, w, rowH: rh };
  };

  /* ------------------------------------------------------------ the gate-level simulator */
  /**
   * const N = K.net({ wireDelay: 0.4, keep: 80 })
   *   N.signal(name, v0)                     create a signal (history)
   *   N.gate(id, fn, out, delay)             fn(inputs[], currentOutput, gate) → 0/1
   *   N.wire(sig, [[gateId, pin], ...])      a wire from the signal's driver to gate pins (or none: a probe)
   *   N.path(wire, pts)                      set/refresh the drawn path of a wire (every frame is fine)
   *   N.set(name, v)                         drive an input signal now
   *   N.run(tEnd) / N.settle() / N.init()
   *   N.draw(g, wire, o)                     draw a wire with its traveling front
   *   N.busy(gateId)                         0..1 while a gate's output change is pending, else −1
   */
  K.net = function (opt = {}) {
    const N = {
      t: 0,
      wireDelay: opt.wireDelay == null ? 0.4 : opt.wireDelay,
      keep: opt.keep || 80,
      sig: {},
      gates: {},
      wires: [],
      q: [],
      events: 0,
      onChange: null,
    };
    N.signal = (name, v0 = 0) => (N.sig[name] = Object.assign(K.hist(v0 ? 1 : 0), { name, wires: [] }));
    N.gate = (id, fn, out, delay = 1) => (N.gates[id] = { id, fn, out, delay, inW: [], next: N.sig[out].v, busyFrom: 0, busyTo: -1, mem: null });
    N.wire = (sig, sinks = [], extra) => {
      const w = Object.assign({ sig, sinks, pts: null, len: 0, seen: N.sig[sig].v }, extra || {});
      N.sig[sig].wires.push(w);
      sinks.forEach(([gid, pin]) => (N.gates[gid].inW[pin] = w));
      N.wires.push(w);
      return w;
    };
    N.path = (w, pts) => {
      w.pts = pts;
      w.len = D.pathLength(pts);
    };
    N.maxLen = (name) => {
      let m = 0;
      N.sig[name].wires.forEach((w) => (m = w.delay == null ? Math.max(m, w.len || 0) : m));
      return m;
    };
    N.speed = (name) => {
      const m = N.maxLen(name);
      return m > 0 && N.wireDelay > 0 ? m / N.wireDelay : 0;
    };
    N.travel = (w) => {
      if (w.delay != null) return w.delay;
      const m = N.maxLen(w.sig);
      if (!m || !w.len) return N.wireDelay;
      return (N.wireDelay * w.len) / m;
    };
    N.schedule = (t, fn) => {
      const e = { t, fn };
      let i = N.q.length;
      while (i > 0 && N.q[i - 1].t > t) i--;
      N.q.splice(i, 0, e);
      return e;
    };
    N.apply = (name, v) => {
      const S = N.sig[name];
      if (!K.push(S, N.t, v, N.keep)) return;
      N.events++;
      if (N.onChange) N.onChange(name, v, N.t);
      S.wires.forEach((w) => {
        N.schedule(N.t + N.travel(w), () => {
          w.seen = v;
          w.sinks.forEach(([gid]) => N.eval(gid));
        });
      });
    };
    N.eval = (gid) => {
      const G = N.gates[gid];
      const ins = G.inW.map((w) => (w ? w.seen : 0));
      const v = G.fn(ins, G.next, G) ? 1 : 0;
      if (v === G.next) return;
      G.next = v;
      if (G.ev && !G.ev.done && v === N.sig[G.out].v) {
        // inertial delay: the input changed back before the output could follow — cancel the pending change
        G.ev.cancel = true;
        G.ev = null;
        G.busyTo = -1;
        return;
      }
      G.busyFrom = N.t;
      G.busyTo = N.t + G.delay;
      const ev = (G.ev = N.schedule(N.t + G.delay, () => {
        ev.done = true;
        N.apply(G.out, v);
      }));
    };
    N.set = (name, v) => N.apply(name, v ? 1 : 0);
    N.run = (tEnd, limit = 4000) => {
      let n = 0;
      while (N.q.length && N.q[0].t <= tEnd && n++ < limit) {
        const e = N.q.shift();
        N.t = Math.max(N.t, e.t);
        if (!e.cancel) e.fn();
      }
      N.t = Math.max(N.t, tEnd);
    };
    /** Run every pending event at once (no animation). Returns true if it settled. */
    N.settle = (limit = 4000) => {
      let n = 0;
      while (N.q.length && n++ < limit) {
        const e = N.q.shift();
        N.t = Math.max(N.t, e.t);
        if (!e.cancel) e.fn();
      }
      N.t += 0.001;
      return N.q.length === 0;
    };
    /** Make every gate consistent with the present inputs, then forget the history (flat start). */
    N.init = () => {
      Object.keys(N.gates).forEach((id) => N.eval(id));
      N.settle();
      N.flatten();
    };
    N.flatten = () => {
      Object.values(N.sig).forEach((S) => (S.h = [[-Infinity, S.v]]));
      N.wires.forEach((w) => (w.seen = N.sig[w.sig].v));
      Object.values(N.gates).forEach((G) => {
        G.busyTo = -1;
        G.next = N.sig[G.out].v;
      });
    };
    N.busy = (gid) => {
      const G = N.gates[gid];
      return G && G.busyTo > N.t ? (N.t - G.busyFrom) / Math.max(1e-6, G.busyTo - G.busyFrom) : -1;
    };
    N.idle = () => {
      while (N.q.length && N.q[0].cancel) N.q.shift();
      return N.q.length === 0 || N.q.every((e) => e.cancel);
    };
    N.draw = (g, w, o = {}) => {
      // a wire with a fixed delay animates at its own speed; the others share their signal's speed
      const sp = w.delay != null ? (w.delay > 0 ? (w.len || 0) / w.delay : 0) : N.speed(w.sig);
      K.wireH(g, w.pts, N.sig[w.sig], N.t, sp, o);
    };
    N.v = (name) => N.sig[name].v;
    return N;
  };

  /**
   * After an input change: keep animating. Paused + reduced motion → settle at once.
   * Paused + full motion → resume playing so the learner sees the change travel.
   */
  K.kick = function (loop, N) {
    if (loop.running) return;
    if (EL.settings.get('motion') === 'reduced') {
      if (N) N.settle();
      loop.redraw();
    } else loop.play();
  };

  /** Notes that only touch the DOM when the text changes. */
  K.narrator = function (ctx) {
    let last = null;
    return (md) => {
      if (md !== last) {
        last = md;
        ctx.note(md);
      }
    };
  };

  /** Canvas whose height follows a function of its width. */
  K.canvas = function (ctx, root, heightFor, o = {}) {
    // The platform passes the canvas's own drawing width to height(w), so the
    // fixed pixel parts of a layout (wave panels, tables) get exactly the room
    // heightFor asks for. (An aspect ratio computed from root.clientWidth would
    // shrink them by the stage padding.)
    const opts = { height: (w) => heightFor(Math.max(200, w || 600)) };
    if (o.minHeight) opts.minHeight = o.minHeight;
    return ctx.canvas(opts);
  };

  /** Fit a design box (dw × dh) into the canvas: returns {s, ox, oy, X, Y, S}. */
  K.fit = function (W, H, dw, dh, o = {}) {
    let s = Math.min(W / dw, H / dh);
    if (o.max) s = Math.min(s, o.max);
    const ox = (W - dw * s) / 2 + (o.dx || 0);
    const oy = o.top != null ? o.top : (H - dh * s) / 2;
    return { s, ox, oy, X: (x) => ox + x * s, Y: (y) => oy + y * s, P: (x, y) => [ox + x * s, oy + y * s], S: (v) => v * s };
  };

  /** Group of HTML controls inside the sim's control row; returns the group element. */
  K.group = function (ctx, label) {
    return ctx.group(label);
  };
  K.toggle = function (parent, opts) {
    const el = EL.ui.toggle(opts);
    parent.appendChild(el);
    el.set = (v) => {
      el.input.checked = !!v;
    };
    return el;
  };
  K.button = function (parent, label, fn, kind) {
    const b = EL.ui.button(label, fn, kind || 'small');
    parent.appendChild(b);
    return b;
  };
  K.show = (el, on) => {
    if (el) el.style.display = on ? '' : 'none';
  };

  /** Bits of n (LSB first). */
  K.bits = (n, w) => Array.from({ length: w }, (_, i) => (n >> i) & 1);
  K.bin = (n, w) => (n >>> 0).toString(2).padStart(w, '0').slice(-w);
  K.signed = (n, w) => (n & (1 << (w - 1)) ? n - (1 << w) : n);
})();
