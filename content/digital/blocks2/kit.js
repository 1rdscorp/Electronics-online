/* Digital → comparators, registers and sequential timing — shared helpers (EL.regKit).
 *
 * Builds on EL.blocksKit (content/digital/blocks/sim-kit.js), which it uses read-only.
 *   R.ffBox()      D flip-flop drawn as a box with D, clock and Q pins and its stored bit
 *   R.gateRot()    a gate symbol rotated to point down (inputs on top), returns screen pins
 *   R.chip()       a small literal "chip" (name = value) used in product-term rows
 *   R.token()      a round bit token (for bits that slide between flip-flops)
 *   R.bracket()    a dimension arrow |<-- label -->| for timing diagrams
 *   R.human()      seconds → "3.2 ms", "41 hours", "1.4 × 10⁹ years"
 *   R.ease(), R.bin(), R.sub(), R.sup()
 *   R.svg          the first set of SVG helpers (still used by EL.fsmKit for its gate symbol)
 *   R.fig          builders for the lesson figures of this folder, on EL.blocksFigs (see the end of this file)
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const R = (EL.regKit = {});
  const TH = () => EL.theme();

  const SUBS = '₀₁₂₃₄₅₆₇₈₉';
  const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  R.sub = (n) => String(n).split('').map((d) => SUBS[d] || d).join('');
  R.sup = (n) => String(n).replace('-', '⁻').split('').map((d) => (/\d/.test(d) ? SUPS[d] : d)).join('');
  R.bin = (n, w) => (n >>> 0).toString(2).padStart(w, '0').slice(-w);
  R.ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  R.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /** Human-readable duration, from picoseconds to billions of years. */
  R.human = function (s) {
    if (!isFinite(s)) return '∞';
    const Y = 365.25 * 24 * 3600;
    const sig = (v) => EL.util.sig(v, v >= 100 ? 3 : 2);
    if (s < 1) return EL.util.fmt(s, 's', { digits: 2 });
    if (s < 120) return sig(s) + ' s';
    if (s < 7200) return sig(s / 60) + ' min';
    if (s < 3 * 86400) return sig(s / 3600) + ' hours';
    if (s < 0.5 * Y) return sig(s / 86400) + ' days';
    const y = s / Y;
    if (y < 1e4) return sig(y) + ' years';
    const e = Math.floor(Math.log10(y));
    return EL.util.sig(y / Math.pow(10, e), 2) + ' × 10' + R.sup(e) + ' years';
  };

  /**
   * D flip-flop box. o: {name, bit (0/1/null), flash (0..1 after a clock edge), dim, active,
   *   dLabel ('D'), qLabel ('Q'), meta (0..1: bit is undecided), bitSize, small}
   * Returns pins {d, clk, q} in screen coordinates.
   */
  R.ffBox = function (g, x, y, w, h, o = {}) {
    const t = TH();
    const yD = y + h * 0.3, yC = y + h * 0.78;
    const fl = o.flash > 0 ? o.flash : 0;
    g.save();
    if (o.dim) g.globalAlpha = 0.55;
    if (fl > 0) {
      g.shadowColor = t.accent;
      g.shadowBlur = 16 * fl;
    }
    K.panel(g, x, y, w, h, {
      r: 8,
      fill: fl > 0 ? K.rgba(t.accent, (t.dark ? 0.12 : 0.06) + 0.18 * fl) : o.active ? K.rgba(t.accent, t.dark ? 0.14 : 0.07) : t.panel,
      stroke: o.active || fl > 0 ? t.accent : t.ink,
      lw: 2,
    });
    g.restore();
    const fs = o.small ? 10 : 11;
    D.label(g, o.dLabel || 'D', x + 5, yD, { size: fs, bold: true, color: t.muted });
    D.label(g, o.qLabel || 'Q', x + w - 5, yD, { size: fs, bold: true, color: t.muted, align: 'right' });
    // clock triangle
    g.save();
    g.strokeStyle = t.muted;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x, yC - 6);
    g.lineTo(x + 8, yC);
    g.lineTo(x, yC + 6);
    g.stroke();
    g.restore();
    if (o.name) D.label(g, o.name, x + w / 2, y - 9, { align: 'center', size: o.small ? 10.5 : 11.5, bold: true, color: t.muted });
    if (o.bit !== undefined) {
      const bs = o.bitSize || Math.min(w * 0.42, h * 0.42);
      const cx = x + w / 2 + 2, cy = y + h * 0.56;
      if (o.meta > 0) {
        // undecided: a half-height gray value with a wobble
        g.save();
        D.roundRect(g, cx - bs / 2, cy - bs / 2, bs, bs, 6);
        g.fillStyle = K.rgba(t.warn, t.dark ? 0.25 : 0.16);
        g.fill();
        g.strokeStyle = t.warn;
        g.lineWidth = 1.6;
        g.stroke();
        g.restore();
        D.label(g, '?', cx, cy + 1, { align: 'center', size: bs * 0.62, bold: true, mono: true, color: t.warn });
      } else {
        const v = o.bit;
        g.save();
        D.roundRect(g, cx - bs / 2, cy - bs / 2, bs, bs, 6);
        g.fillStyle = v ? K.rgba(t.high, t.dark ? 0.24 : 0.15) : t.bg;
        g.fill();
        g.strokeStyle = v ? t.high : t.line;
        g.lineWidth = 1.5;
        g.stroke();
        g.restore();
        D.label(g, v == null ? '–' : String(v), cx, cy + 1, { align: 'center', size: bs * 0.62, bold: true, mono: true, color: v ? t.high : t.muted });
      }
    }
    return { d: [x, yD], clk: [x, yC], q: [x + w, yD], yD, yC };
  };

  /**
   * Gate rotated so that it points down (inputs on top, output at the bottom). (cx, cy) is the center.
   * len = length along the signal direction, wid = width across. Returns {ins:[[x,y]...], out:[x,y]}.
   */
  R.gateRot = function (g, type, cx, cy, len, wid, o = {}) {
    const n = o.inputs || 2;
    const p = K.pins(type, -len / 2, -wid / 2, len, wid, n);
    g.save();
    g.translate(cx, cy);
    g.rotate(Math.PI / 2);
    K.gate(g, type, -len / 2, -wid / 2, len, wid, { inputs: n, active: o.active, dim: o.dim, busy: o.busy });
    g.restore();
    // local (lx, ly) → screen (cx - ly, cy + lx)
    const tr = ([lx, ly]) => [cx - ly, cy + lx];
    return { ins: p.ins.map(tr), out: tr(p.out) };
  };

  /**
   * Literal chip: a small rounded box "name" with its value. Returns width.
   * o: {neg (draw an overbar on the name), on (value 1 highlighted), size, w}
   */
  R.chip = function (g, x, y, name, v, o = {}) {
    const t = TH();
    const size = o.size || 11;
    const w = o.w || 34;
    const h = size * 1.9;
    g.save();
    D.roundRect(g, x, y - h / 2, w, h, 5);
    g.fillStyle = v ? K.rgba(t.high, t.dark ? 0.2 : 0.12) : K.rgba(t.panel, 0.9);
    g.fill();
    g.strokeStyle = v ? K.rgba(t.high, 0.8) : t.line;
    g.lineWidth = 1.1;
    g.stroke();
    g.restore();
    K.lbl(g, (o.neg ? '~' : '') + name, x + 4, y + 0.5, { size: size, bold: true, color: o.nameColor || t.ink });
    D.label(g, String(v), x + w - 5, y + 0.5, { size: size, bold: true, mono: true, align: 'right', color: v ? t.high : t.muted });
    return w;
  };

  /** Round bit token (for bits moving between stages). */
  R.token = function (g, x, y, v, r = 11, o = {}) {
    const t = TH();
    const col = v ? t.high : t.muted;
    g.save();
    g.shadowColor = col;
    g.shadowBlur = o.glow == null ? 10 : o.glow;
    g.fillStyle = v ? K.rgba(t.high, t.dark ? 0.9 : 0.85) : K.rgba(t.muted, t.dark ? 0.7 : 0.55);
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = t.simBg;
    g.lineWidth = 1.5;
    g.stroke();
    g.restore();
    D.label(g, String(v), x, y + 0.5, { align: 'center', size: r * 1.15, bold: true, mono: true, color: t.dark ? '#0b1220' : '#ffffff' });
  };

  /**
   * Dimension arrow between x1 and x2 at height y with a centered label.
   * o: {color, size, above (label above the line, default true), ticks (end ticks, default true)}
   */
  R.bracket = function (g, x1, x2, y, label, o = {}) {
    const t = TH();
    const col = o.color || t.ink;
    const size = o.size || 11;
    if (Math.abs(x2 - x1) < 2) return;
    const lo = Math.min(x1, x2), hi = Math.max(x1, x2);
    g.save();
    g.strokeStyle = col;
    g.fillStyle = col;
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(lo, y);
    g.lineTo(hi, y);
    if (o.ticks !== false) {
      g.moveTo(lo, y - 5);
      g.lineTo(lo, y + 5);
      g.moveTo(hi, y - 5);
      g.lineTo(hi, y + 5);
    }
    g.stroke();
    const head = Math.min(6, (hi - lo) / 3);
    [[lo, 1], [hi, -1]].forEach(([xx, d]) => {
      g.beginPath();
      g.moveTo(xx, y);
      g.lineTo(xx + d * head, y - head * 0.55);
      g.lineTo(xx + d * head, y + head * 0.55);
      g.closePath();
      g.fill();
    });
    g.restore();
    if (label) {
      const above = o.above !== false;
      D.label(g, label, (lo + hi) / 2, above ? y - size * 0.85 : y + size * 0.95, {
        align: 'center', size, bold: true, color: col, bg: o.bg === false ? null : K.rgba(t.simBg, 0.85), pad: 2,
      });
    }
  };

  /** Hit-test list for clickable canvas regions: R.hits() → {add(x,y,w,h,fn), at(p)} */
  R.hits = function () {
    let list = [];
    return {
      reset: () => (list = []),
      add: (x, y, w, h, fn) => list.push({ x, y, w, h, fn }),
      at: (p) => list.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h),
    };
  };
  /** Make canvas regions clickable (pointer cursor over them). */
  R.clickable = function (c, hits) {
    c.cv.addEventListener('pointerdown', (e) => {
      const r = hits.at(c.pos(e));
      if (r) {
        e.preventDefault();
        r.fn();
      }
    });
    c.cv.addEventListener('pointermove', (e) => {
      c.cv.style.cursor = hits.at(c.pos(e)) ? 'pointer' : '';
    });
  };

  /* ------------------------------------------------------------------
   * SVG helpers for the lesson figures. Colors come from CSS variables,
   * so the figures follow the light/dark theme.
   * ------------------------------------------------------------------ */
  const SV = (R.svg = {});
  SV.open = (W, H, label) => '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + label + '">';
  SV.text = (x, y, s, o = {}) =>
    '<text x="' + x + '" y="' + y + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') +
    ' style="font:' + (o.w || 600) + ' ' + (o.size || 12) + 'px ' + (o.mono ? 'var(--font-mono)' : 'var(--font-body)') + ';fill:' + (o.col || 'var(--c-ink)') + '">' +
    String(s).replace(/_\{([^}]*)\}/g, '<tspan dy="0.32em" style="font-size:72%">$1</tspan><tspan dy="-0.32em">\u200b</tspan>') + '</text>';
  SV.line = (pts, o = {}) =>
    '<polyline points="' + pts.map((p) => p[0] + ',' + p[1]).join(' ') + '" style="fill:none;stroke:' + (o.col || 'var(--c-ink)') +
    ';stroke-width:' + (o.w || 1.8) + ';stroke-linejoin:round' + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
  SV.dot = (x, y, o = {}) => '<circle cx="' + x + '" cy="' + y + '" r="' + (o.r || 3.2) + '" style="fill:' + (o.col || 'var(--c-ink)') + '"/>';
  SV.rect = (x, y, w, h, o = {}) =>
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (o.r == null ? 6 : o.r) + '" style="fill:' + (o.fill || 'var(--c-panel)') +
    ';stroke:' + (o.col || 'var(--c-ink)') + ';stroke-width:' + (o.w || 1.8) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
  SV.arrow = (x1, y1, x2, y2, o = {}) => {
    const col = o.col || 'var(--c-ink)';
    const a = Math.atan2(y2 - y1, x2 - x1), hl = o.head || 7;
    const p1 = [x2 - hl * Math.cos(a - 0.45), y2 - hl * Math.sin(a - 0.45)], p2 = [x2 - hl * Math.cos(a + 0.45), y2 - hl * Math.sin(a + 0.45)];
    return SV.line([[x1, y1], [x2, y2]], o) + '<polygon points="' + x2 + ',' + y2 + ' ' + p1.join(',') + ' ' + p2.join(',') + '" style="fill:' + col + '"/>';
  };
  /** Gate pointing right in the box (x, y, w, h). Returns {svg, ins: [[x, y]…], out: [x, y]}. */
  SV.gate = (type, x, y, w, h, o = {}) => {
    const n = o.inputs || (type === 'NOT' ? 1 : 2);
    const fill = o.fill || 'var(--c-panel)', col = o.col || 'var(--c-ink)';
    const st = ' style="fill:' + fill + ';stroke:' + col + ';stroke-width:1.8;stroke-linejoin:round"';
    const base = type.replace(/^N(?=AND|OR)/, '').replace('XNOR', 'XOR');
    const bubble = /^N(AND|OR)$|XNOR|NOT/.test(type);
    let svg = '';
    const ys = Array.from({ length: n }, (_, i) => y + (h * (i + 1)) / (n + 1));
    let ins;
    if (type === 'NOT') {
      svg += '<path d="M' + x + ' ' + y + ' L' + (x + w - 8) + ' ' + (y + h / 2) + ' L' + x + ' ' + (y + h) + ' Z"' + st + '/>';
      ins = [[x, y + h / 2]];
    } else if (base === 'AND') {
      svg += '<path d="M' + x + ' ' + y + ' H' + (x + w - h / 2) + ' A' + h / 2 + ' ' + h / 2 + ' 0 0 1 ' + (x + w - h / 2) + ' ' + (y + h) + ' H' + x + ' Z"' + st + '/>';
      ins = ys.map((yy) => [x, yy]);
    } else {
      const d = 0.25 * w;
      svg += '<path d="M' + x + ' ' + y + ' Q' + (x + 0.6 * w) + ' ' + y + ' ' + (x + w) + ' ' + (y + h / 2) + ' Q' + (x + 0.6 * w) + ' ' + (y + h) + ' ' + x + ' ' + (y + h) +
        ' Q' + (x + d) + ' ' + (y + h / 2) + ' ' + x + ' ' + y + ' Z"' + st + '/>';
      ins = ys.map((yy) => {
        const f = (yy - y) / h;
        return [x + 2 * d * f * (1 - f), yy];
      });
      if (base === 'XOR') {
        svg += '<path d="M' + (x - 6) + ' ' + y + ' Q' + (x - 6 + d) + ' ' + (y + h / 2) + ' ' + (x - 6) + ' ' + (y + h) + '" style="fill:none;stroke:' + col + ';stroke-width:1.8"/>';
        ins = ys.map((yy) => {
          const f = (yy - y) / h;
          return [x - 6 + 2 * d * f * (1 - f), yy];
        });
      }
    }
    let out = [x + w, y + h / 2];
    if (bubble) {
      const bx = type === 'NOT' ? x + w - 4 : x + w + 4;
      svg += '<circle cx="' + bx + '" cy="' + (y + h / 2) + '" r="4" style="fill:' + fill + ';stroke:' + col + ';stroke-width:1.8"/>';
      out = [bx + 4, y + h / 2];
    }
    if (o.label) svg += SV.text(x + w * 0.42, y + h / 2 + 4, o.label, { anchor: 'middle', size: 10, col: 'var(--c-muted)' });
    return { svg, ins, out };
  };

  /* ================================================================== lesson figures (EL.regKit.fig)
   * R.fig: every builder of EL.blocksFigs (content/digital/blocks/figs.js: text, signal names, blocks, flip-flop
   * symbols, timing diagrams, state diagrams, on the gate symbols and bit cells of EL.dlogic.svg) plus what the three
   * lessons of this folder share, so that their figures look like those of the latch, flip-flop and counter lessons.
   *   G.bits (a labeled row of bit cells), G.seg (a tinted bar with a text: one share of a timing budget),
   *   G.axis (a time axis with ticks), G.tag (a small rounded label), G.slash (bus width mark), G.stage (a compact
   *   D flip-flop that shows its stored bit), G.chain (flip-flops in a row on one clock: a shift register),
   *   G.path (a register-to-register path: flip-flop, logic, flip-flop, with an optional delay in the clock wire),
   *   G.xor (a small ⊕ in a circle for bit-by-bit sketches).
   * Colors are CSS variables only: the figures follow the light, dark and sepia themes. */
  const BF = EL.blocksFigs;
  const G = (R.fig = Object.assign({}, BF));
  const S = BF.S;
  const C = BF.C;
  const r1 = (v) => Math.round(v * 10) / 10;

  /**
   * A row of bit cells with a name on its left. bits: a string ('1011') or an array of cell texts.
   * o: {label (F.name syntax), labelColor, labelSize, note (muted text right of the row), noteColor, w (30), h (32), size (16),
   *     tint(i, v) → color or nothing, group, gap, dash(i, v), color(i, v)}
   * Returns what F.cells returns ({svg, cx, x0, x1, y, h, cw}) plus mid (the y of the middle of the row).
   */
  G.bits = (x, y, bits, o = {}) => {
    const vals = typeof bits === 'string' ? bits.split('') : bits.map(String);
    const h = o.h || 32;
    const r = BF.cells(x, y, vals, { w: o.w || 30, h, size: o.size || 16, tint: o.tint, group: o.group, gap: o.gap, dash: o.dash, color: o.color, tintOpacity: o.tintOpacity });
    r.mid = y + h / 2;
    if (o.label) r.svg += BF.name(x - 10, y + h / 2 + 5, o.label, { anchor: 'end', color: o.labelColor, size: o.labelSize || 14 });
    if (o.note) r.svg += S.text(r.x1 + 12, y + h / 2 + 4.5, o.note, { size: 12.5, weight: 600, color: o.noteColor || C.muted });
    return r;
  };

  /**
   * A tinted bar with a centered text: one share of a clock period, a window, a slot of a frame.
   * o: {size (13), opacity (0.16), dash, rx (4), textColor, mono, weight, raw}
   */
  G.seg = (x, y, w, h, text, color, o = {}) => {
    const col = color || C.ink;
    let s = '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(Math.max(1, w)) + '" height="' + r1(h) + '" rx="' + (o.rx == null ? 4 : o.rx) + '" style="fill:' + col + ';fill-opacity:' + (o.opacity == null ? 0.16 : o.opacity) +
      ';stroke:' + col + ';stroke-width:1.5' + (o.dash ? ';stroke-dasharray:' + o.dash : '') + '"/>';
    if (text) s += S.text(x + w / 2, y + h / 2 + (o.size || 13) * 0.35, text, { size: o.size || 13, weight: o.weight || 700, anchor: 'middle', color: o.textColor || col, mono: o.mono, raw: o.raw });
    return s;
  };

  /**
   * A time axis from x0 to x1 at height y for the times t0…t1, with a tick and a number every `step`.
   * o: {unit (written after the last number), fmt(t) → text, size (12), minor (step of unlabeled ticks), color}
   * Returns {svg, X(t)}.
   */
  G.axis = (x0, x1, y, t0, t1, step, o = {}) => {
    const X = (t) => x0 + ((t - t0) / (t1 - t0)) * (x1 - x0);
    const col = o.color || C.muted;
    let s = S.line(x0, y, x1, y, { color: col, width: 1.2, cap: 'butt' });
    if (o.minor) for (let t = t0; t <= t1 + 1e-9; t += o.minor) s += S.line(X(t), y, X(t), y + 3.5, { color: col, width: 1, cap: 'butt' });
    const n = Math.round((t1 - t0) / step);
    for (let k = 0; k <= n; k++) {
      const t = t0 + k * step;
      const txt = (o.fmt ? o.fmt(t) : String(Math.round(t * 1000) / 1000)) + (k === n && o.unit ? ' ' + o.unit : '');
      s += S.line(X(t), y, X(t), y + 6, { color: col, width: 1.2, cap: 'butt' });
      s += S.text(X(t), y + 20, txt, { size: o.size || 12, weight: 600, anchor: 'middle', color: col, raw: true });
    }
    return { svg: s, X };
  };

  /** A small rounded label centered on (x, y). o: {size (12.5), fill (true: soft fill of the color), pad (8)} */
  G.tag = (x, y, text, color, o = {}) => {
    const size = o.size || 12.5;
    const col = color || C.muted;
    const w = BF.tw(String(text).replace(/_\{([^}]*)\}/g, '$1').replace(/_/g, ''), size) + 2 * (o.pad == null ? 8 : o.pad);
    const h = size + 9;
    return '<rect x="' + r1(x - w / 2) + '" y="' + r1(y - h / 2) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="' + r1(h / 2) + '" style="fill:' + col + ';fill-opacity:' + (o.fill === false ? 0 : 0.13) +
      ';stroke:' + col + ';stroke-width:1.3"/>' + S.text(x, y + size * 0.35, text, { size, weight: 700, anchor: 'middle', color: col });
  };

  /** Bus mark: a short slash across a horizontal wire at (x, y) with the number of lines above it. */
  G.slash = (x, y, n, o = {}) =>
    S.line(x - 4, y + 6, x + 4, y - 6, { color: o.color || C.wire, width: 1.6 }) + (n == null ? '' : S.text(x + 1, y - 9, String(n), { size: 12, weight: 700, anchor: 'middle', color: o.color || C.muted, raw: true }));

  /** A small XOR sign (a plus in a circle) centered on (x, y), for bit-by-bit sketches. o: {r (9), color} */
  G.xor = (x, y, o = {}) => {
    const r = o.r || 9;
    const col = o.color || C.ink;
    return '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r + '" style="fill:' + C.bg + ';stroke:' + col + ';stroke-width:1.7"/>' +
      S.line(x - r, y, x + r, y, { color: col, width: 1.5, cap: 'butt' }) + S.line(x, y - r, x, y + r, { color: col, width: 1.5, cap: 'butt' });
  };

  /**
   * A compact D flip-flop: a box with D, Q and the clock triangle, its name above and (optionally) the stored bit.
   * (x, y) = top-left corner. o: {w (62), h (64), name (text above, S.text syntax), val (stored bit: '0', '1', '?'),
   *   color (outline), valColor, d (name of the data input, 'D'; '' = none), q ('Q'), tint (soft fill color)}
   * Returns {svg, d: [x, y], q, clk, top: [x, y] (middle of the top edge), bot, x, y, w, h}.
   */
  G.stage = (x, y, o = {}) => {
    const w = o.w || 62;
    const h = o.h || 64;
    const col = o.color || C.ink;
    const yd = y + Math.round(h * 0.27);
    const yc = y + Math.round(h * 0.76);
    let s = BF.box(x, y, w, h, { rx: 5, color: col });
    if (o.tint) s += BF.area(x + 1, y + 1, w - 2, h - 2, o.tint, 0.1, 4);
    if (o.d !== '') s += BF.name(x + 6, yd + 4.5, o.d || 'D', { size: 13 });
    if (o.q !== '') s += BF.name(x + w - 6, yd + 4.5, o.q || 'Q', { size: 13, anchor: 'end' });
    s += S.path('M' + r1(x) + ',' + (yc - 6) + ' l9,6 l-9,6', { color: col, width: 1.7 });
    if (o.name) s += S.text(x + w / 2, y - 8, o.name, { size: 14.5, weight: 700, anchor: 'middle', color: o.nameColor || C.muted });
    if (o.val != null) {
      const vc = o.valColor || (String(o.val) === '1' ? C.acc : String(o.val) === '?' ? C.warn : C.muted);
      const bs = 24;
      const cx = x + w / 2 + 2;
      const cy = y + h * 0.66;
      s += '<rect x="' + r1(cx - bs / 2) + '" y="' + r1(cy - bs / 2) + '" width="' + bs + '" height="' + bs + '" rx="5" style="fill:' + vc + ';fill-opacity:' + (String(o.val) === '0' ? 0.06 : 0.14) + ';stroke:' + vc + ';stroke-width:1.4"/>';
      s += S.text(cx, cy + 5.6, String(o.val), { size: 16, weight: 700, mono: true, anchor: 'middle', color: vc, raw: true });
    }
    return { svg: s, d: [x, yd], q: [x + w, yd], clk: [x, yc], top: [x + w / 2, y], bot: [x + w / 2, y + h], x, y, w, h };
  };

  /**
   * n flip-flops in a row, each Q wired to the next D, on one clock wire: a shift register. (x, y) = top-left corner
   * of the first stage.
   * o: {pitch (112), w, h, names: [text…], vals: [bit…], colors: [outline…], tints: [color…], clk ('CLK': label of the
   *     common clock wire; false = no clock wire), clkDy (how far below the boxes the clock wire runs, 26), clkColor,
   *     wire (color of the Q→D wires), link (false = do not draw the Q→D wires)}
   * Returns {svg, st: [stage…] (see G.stage), yClk, x0, x1 (left and right edge of the row)}.
   */
  G.chain = (x, y, n, o = {}) => {
    const pitch = o.pitch || 112;
    const st = [];
    let s = '';
    for (let i = 0; i < n; i++) {
      st.push(G.stage(x + i * pitch, y, { w: o.w, h: o.h, name: o.names && o.names[i], val: o.vals ? o.vals[i] : undefined, color: o.colors && o.colors[i], tint: o.tints && o.tints[i] }));
    }
    const yClk = st[0].y + st[0].h + (o.clkDy == null ? 26 : o.clkDy);
    if (o.clk !== false) {
      const cc = o.clkColor || C.muted;
      const xs = st.map((f) => f.x - 16);
      s += S.wire([[xs[0] - 22, yClk], [xs[n - 1], yClk]], { color: cc });
      st.forEach((f, i) => {
        s += S.wire([[xs[i], yClk], [xs[i], f.clk[1]], f.clk], { color: cc });
        if (i < n - 1) s += S.dot(xs[i], yClk, { color: cc });
      });
      s += BF.name(xs[0] - 28, yClk + 5, o.clk || 'CLK', { anchor: 'end', color: cc, size: 13.5 });
    }
    if (o.link !== false) for (let i = 0; i < n - 1; i++) s += S.wire([st[i].q, st[i + 1].d], { color: o.wire || C.wire, width: 2.2 });
    st.forEach((f) => (s += f.svg));
    return { svg: s, st, yClk, x0: st[0].x, x1: st[n - 1].x + st[n - 1].w };
  };

  /**
   * A register-to-register path: FF₁, a block of logic (or a plain wire), FF₂, both on one clock wire.
   * (x, y) = top-left corner of FF₁.
   * o: {gap (distance between the flip-flops, 330), logic (text in the logic block; false = a direct wire), logicW (130),
   *     logicColor, l1, lLogic, l2 (labels above FF₁, the logic and FF₂: S.text syntax), c1, cLogic, c2 (their colors),
   *     names (['FF_1', 'FF_2']; false = none), skew (text beside a delay element in the clock wire to FF₂), skewColor,
   *     clk ('CLK'), clkDy (30), inStub (true), outStub (true), w, h}
   * Returns {svg, a, b (the stages), lx0, lx1 (edges of the logic block), yw (y of the data wire), yClk, xDelay}.
   */
  G.path = (x, y, o = {}) => {
    const gap = o.gap || 330;
    const a = G.stage(x, y, { w: o.w, h: o.h, color: o.c1 && o.ffColor ? o.c1 : undefined });
    const b = G.stage(x + gap, y, { w: o.w, h: o.h });
    const yw = a.q[1];
    const lw = o.logicW || 130;
    const lx0 = (a.q[0] + b.d[0]) / 2 - lw / 2;
    const lc = o.logicColor || C.ana;
    const yClk = a.y + a.h + (o.clkDy == null ? 30 : o.clkDy);
    const xa = a.x - 18;
    const xb = b.x - 18;
    let s = '';
    if (o.logic === false) s += S.wire([a.q, b.d], { width: 2.4 });
    else {
      s += S.wire([a.q, [lx0, yw]], { width: 2.4 }) + S.wire([[lx0 + lw, yw], b.d], { width: 2.4 });
      s += BF.box(lx0, yw - 24, lw, 48, { rx: 6, color: lc }) + S.text(lx0 + lw / 2, yw + 5, o.logic || 'logic', { size: 13.5, weight: 700, anchor: 'middle', color: lc });
    }
    if (o.inStub !== false) s += S.wire([[a.d[0] - 26, a.d[1]], a.d]);
    if (o.outStub !== false) s += S.wire([b.q, [b.q[0] + 26, b.q[1]]]);
    // clock wire, with an optional delay element on the way to FF₂
    s += S.wire([[xa - 24, yClk], [xa, yClk], [xa, a.clk[1]], a.clk], { color: C.muted }) + S.dot(xa, yClk, { color: C.muted });
    s += BF.name(xa - 30, yClk + 5, o.clk || 'CLK', { anchor: 'end', color: C.muted, size: 13.5 });
    let xDelay = null;
    if (o.skew) {
      const sc = o.skewColor || C.warn;
      xDelay = (xa + xb) / 2 + 30;
      const bg = S.gate('buf', xDelay - 14, yClk, { h: 26, color: sc });
      s += S.wire([[xa, yClk], [xDelay - 14, yClk]], { color: C.muted }) + S.wire([bg.out, [xb, yClk], [xb, b.clk[1]], b.clk], { color: sc }) + bg.svg;
      s += S.text(xDelay, yClk + 31, o.skew, { size: 14.5, weight: 700, anchor: 'middle', color: sc });
    } else s += S.wire([[xa, yClk], [xb, yClk], [xb, b.clk[1]], b.clk], { color: C.muted });
    s += a.svg + b.svg;
    const names = o.names === false ? null : o.names || ['FF_1', 'FF_2'];
    const top = (cx, lab, col, nm) => {
      let t = '';
      if (lab) t += S.text(cx, y - (nm ? 29 : 10), lab, { size: 14.5, weight: 700, anchor: 'middle', color: col || C.ink });
      if (nm) t += S.text(cx, y - 9, nm, { size: 14.5, weight: 700, anchor: 'middle', color: C.muted });
      return t;
    };
    s += top(a.x + a.w / 2, o.l1, o.c1 || C.acc, names && names[0]) + top(b.x + b.w / 2, o.l2, o.c2 || C.good, names && names[1]);
    if (o.lLogic) s += S.text((a.q[0] + b.d[0]) / 2, yw - (o.logic === false ? 12 : 34), o.lLogic, { size: 14.5, weight: 700, anchor: 'middle', color: o.cLogic || lc });
    return { svg: s, a, b, lx0, lx1: lx0 + lw, yw, yClk, xDelay };
  };
})();
