/* Timing circuits (multivibrators, the 555, one-shots, clock oscillators, power-on reset, counter ICs):
 * helpers shared by the sims of content/digital/timing, exposed as EL.timingKit.
 * Colors are read from the theme at draw time, so everything follows light, dark and sepia.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const OK = EL.oa3Kit;
  const BK = EL.blocksKit;
  const K = (EL.timingKit = {});

  K.alpha = OK.alpha;
  K.eseries = OK.eseries;
  K.nearestIndex = OK.nearestIndex;
  K.num = OK.num;
  K.eng = OK.eng;
  K.clamp = OK.clamp;
  K.timeDiv = OK.timeDiv;
  K.dashed = OK.dashed;
  K.svg = OK.svg;
  K.seg7 = BK.seg7;
  K.SEG = BK.SEG;
  K.panel = BK.panel;
  K.pill = BK.tag;
  K.lbl = BK.lbl;
  K.narrator = BK.narrator;

  /**
   * A trace color made dark enough to read as text (or a thin line) on the light and sepia sim backgrounds.
   * The scope colors are chosen for a dark screen; on a light panel yellow and cyan are too pale. In the dark
   * theme the color is returned unchanged. f = how far to move toward black (default 0.5).
   */
  K.pen = function (color, f) {
    const T = EL.theme();
    if (T.dark || !color) return color;
    let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color).trim());
    let rgb = null;
    let a = 1;
    if (m) {
      const hx = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
      rgb = [0, 2, 4].map((i) => parseInt(hx.slice(i, i + 2), 16));
    } else if ((m = /^rgba?\(([^)]+)\)$/i.exec(String(color).trim()))) {
      const parts = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
      if (parts.length >= 3 && parts.every((v) => isFinite(v))) {
        rgb = parts.slice(0, 3);
        if (parts.length > 3) a = parts[3];
      }
    }
    if (!rgb) return T.ink;
    const k = 1 - (f == null ? 0.5 : f);
    const c = rgb.map((v) => Math.round(v * k));
    return a < 1 ? 'rgba(' + c.join(', ') + ', ' + a + ')' : 'rgb(' + c.join(', ') + ')';
  };

  /** Small label on a translucent background, readable over drawings. */
  K.tag = function (g, text, x, y, o) {
    const T = EL.theme();
    return D.label(g, text, x, y, Object.assign({ size: 11, bg: K.alpha(T.simBg, 0.86), pad: 2 }, o || {}));
  };

  /* ------------------------------------------------------------------ timing formulas */
  const LN2 = Math.log(2);
  const LN3 = Math.log(3);
  K.LN2 = LN2;
  K.LN3 = LN3;

  /**
   * Steady-state timing of a 555 astable (R_A from V_CC to DISCH, R_B from DISCH to THRES/TRIG, C to ground).
   * p: {RA, RB, C, vcc, cv (control-pin voltage, null = internal 2/3 V_CC), diode (diode across R_B), vd (its drop),
   *     td (extra delay per transition, s)}
   * Charging runs from the lower threshold V_CV/2 toward V_CC through R_A + R_B (or through R_A and the diode),
   * discharging from V_CV toward 0 V through R_B.
   */
  K.astable = function (p) {
    const vcc = p.vcc || 5;
    const vUp = p.cv != null ? p.cv : (2 * vcc) / 3;
    const vLo = vUp / 2;
    const vd = p.diode ? (p.vd == null ? 0.65 : p.vd) : 0;
    const Rch = p.diode ? p.RA : p.RA + p.RB;
    const top = vcc - vd; // what the capacitor charges toward
    const ok = top > vUp && vUp > 0;
    const td = p.td || 0;
    const tH = ok ? Rch * p.C * Math.log((top - vLo) / (top - vUp)) + td : Infinity;
    const tL = p.RB * p.C * Math.log(vUp / vLo) + td;
    const T = tH + tL;
    // the very first high time after switch-on: C starts from 0 V
    const tFirst = ok ? Rch * p.C * Math.log(top / (top - vUp)) + td : Infinity;
    return { vUp, vLo, tH, tL, T, f: 1 / T, duty: tH / T, tFirst, ok, Rch, top };
  };

  /** The textbook (0.693) astable figures, for comparison. */
  K.astableIdeal = function (RA, RB, C, diode) {
    const tH = LN2 * (diode ? RA : RA + RB) * C;
    const tL = LN2 * RB * C;
    return { tH, tL, T: tH + tL, f: 1 / (tH + tL), duty: tH / (tH + tL) };
  };

  /** 555 monostable pulse width: C charges from 0 to 2/3 V_CC through R, t = RC ln 3 ≈ 1.1RC. */
  K.mono555 = (R, C) => R * C * LN3;

  /**
   * Schmitt-inverter RC oscillator: R from the output back to the input, C from the input to ground.
   * The output is V_OH while C charges from V_T− to V_T+, and V_OL while it falls back.
   */
  K.schmittOsc = function (R, C, vtp, vtm, voh, vol) {
    vol = vol || 0;
    const tH = R * C * Math.log((voh - vtm) / (voh - vtp));
    const tL = R * C * Math.log((vtp - vol) / (vtm - vol));
    return { tH, tL, T: tH + tL, f: 1 / (tH + tL), duty: tH / (tH + tL) };
  };

  /** Time for an RC node to move from v0 toward vf until it reaches v1. */
  K.rcTime = (tau, v0, vf, v1) => tau * Math.log((vf - v0) / (vf - v1));

  /* ------------------------------------------------------------------ signal rows (a logic-analyzer view) */
  /**
   * K.rows(g, r, rows, o): one strip per signal over the window o.t0…o.t1.
   * rows: [{name, color, fn(t) → value, kind: 'd' (0/1, or null for unknown) | 'a' (analog), lo, hi,
   *         levels:[{v, label}] (dashed lines on analog rows), hl(t) → true where the trace is to be marked}]
   * o: {t0, t1, labelW, cursor (time), grid (time step), shade:[{a, b, color}], hlColor, gap}
   * Returns {X(t), x0, w, rowY(i), rh}.
   */
  K.rows = function (g, r, rows, o) {
    const T = EL.theme();
    const lw = o.labelW == null ? 64 : o.labelW;
    const x0 = r.x + lw;
    const w = Math.max(20, r.w - lw - 8);
    const t0 = o.t0, t1 = o.t1;
    const X = (t) => x0 + ((t - t0) / (t1 - t0)) * w;
    const rh = r.h / rows.length;
    K.panel(g, r.x, r.y, r.w, r.h, { r: 8, fill: K.alpha(T.panel, T.dark ? 0.55 : 0.6) });
    g.save();
    g.beginPath();
    g.rect(x0, r.y + 1, w, r.h - 2);
    g.clip();
    (o.shade || []).forEach((s) => {
      g.fillStyle = s.color;
      g.fillRect(X(s.a), r.y, X(s.b) - X(s.a), r.h);
    });
    if (o.grid) {
      g.strokeStyle = T.grid;
      g.lineWidth = 1;
      g.beginPath();
      for (let tt = Math.ceil(t0 / o.grid) * o.grid; tt <= t1; tt += o.grid) {
        const x = Math.round(X(tt)) + 0.5;
        g.moveTo(x, r.y);
        g.lineTo(x, r.y + r.h);
      }
      g.stroke();
    }
    const N = Math.max(100, Math.round(w));
    rows.forEach((row, i) => {
      const yTop = r.y + i * rh + rh * 0.22;
      const yBot = r.y + (i + 1) * rh - rh * 0.2;
      const col = row.color ? K.pen(row.color, 0.28) : T.digital; // a little darker on light backgrounds
      if (i) {
        g.strokeStyle = K.alpha(T.line, 0.6);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x0, Math.round(r.y + i * rh) + 0.5);
        g.lineTo(x0 + w, Math.round(r.y + i * rh) + 0.5);
        g.stroke();
      }
      const lo = row.lo == null ? 0 : row.lo;
      const hi = row.hi == null ? 1 : row.hi;
      const Y = (v) => yBot - ((v - lo) / (hi - lo)) * (yBot - yTop);
      if (row.levels) {
        row.levels.forEach((L) => {
          K.dashed(g, x0, Y(L.v), x0 + w, Y(L.v), K.alpha(T.warn, 0.85), [5, 4], 1.1);
          if (L.label) D.label(g, L.label, x0 + w - 4, Y(L.v) + (L.below ? 8 : -7), { align: 'right', size: 9.5, bold: true, color: T.warn, bg: K.alpha(T.simBg, 0.7), pad: 1 });
        });
      }
      // highlighted stretches (spikes, glitches)
      if (row.hl) {
        g.fillStyle = K.alpha(o.hlColor || T.bad, T.dark ? 0.32 : 0.22);
        let a = null;
        for (let k = 0; k <= N; k++) {
          const tt = t0 + ((t1 - t0) * k) / N;
          const on = !!row.hl(tt);
          if (on && a == null) a = tt;
          if ((!on || k === N) && a != null) {
            const xa = X(a) - 2, xb = X(tt) + 2;
            g.fillRect(xa, yTop - 4, Math.max(4, xb - xa), yBot - yTop + 8);
            a = null;
          }
        }
      }
      g.strokeStyle = col;
      g.lineWidth = row.width || 2;
      g.beginPath();
      let prev = null;
      let started = false;
      for (let k = 0; k <= N; k++) {
        const tt = t0 + ((t1 - t0) * k) / N;
        const v = row.fn(tt);
        const x = x0 + (w * k) / N;
        if (v == null) {
          started = false;
          prev = null;
          continue;
        }
        const y = row.kind === 'a' ? Y(K.clamp(v, lo, hi)) : v ? yTop : yBot;
        if (!started) {
          g.moveTo(x, y);
          started = true;
        } else if (row.kind !== 'a' && prev != null && prev !== y) {
          g.lineTo(x, prev);
          g.lineTo(x, y);
        } else g.lineTo(x, y);
        prev = y;
      }
      g.stroke();
      // unknown stretches: hatched band
      if (row.kind !== 'a') {
        g.fillStyle = K.alpha(T.muted, 0.18);
        for (let k = 0; k < N; k++) {
          const tt = t0 + ((t1 - t0) * k) / N;
          if (row.fn(tt) == null) g.fillRect(x0 + (w * k) / N, yTop, w / N + 0.5, yBot - yTop);
        }
      }
    });
    if (o.cursor != null && o.cursor >= t0 && o.cursor <= t1) {
      g.strokeStyle = T.accent;
      g.lineWidth = 1.5;
      g.setLineDash([4, 3]);
      g.beginPath();
      g.moveTo(X(o.cursor), r.y);
      g.lineTo(X(o.cursor), r.y + r.h);
      g.stroke();
      g.setLineDash([]);
    }
    g.restore();
    rows.forEach((row, i) => {
      const yc = r.y + (i + 0.5) * rh;
      K.lbl(g, row.name, r.x + 8, yc, { size: row.nameSize || 11.5, bold: true, color: row.color ? K.pen(row.color) : T.ink });
    });
    return { X, x0, w, rh, rowY: (i) => r.y + (i + 0.5) * rh };
  };

  /** Rolling record of samples [t, ...values], trimmed to the last `span` seconds. */
  K.history = function (span) {
    const H = { pts: [], span };
    H.push = (row) => {
      H.pts.push(row);
      const lim = row[0] - H.span * 1.05;
      let cut = 0;
      while (cut < H.pts.length - 2 && H.pts[cut][0] < lim) cut++;
      if (cut > 200) H.pts.splice(0, cut);
    };
    H.clear = () => (H.pts.length = 0);
    return H;
  };

  /** Value of column k of history H at time t (step-wise; null before the record starts). */
  K.histAt = function (H, t, k) {
    const P = H.pts;
    if (!P.length || t < P[0][0]) return null;
    let lo = 0, hi = P.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (P[m][0] <= t) lo = m;
      else hi = m;
    }
    return P[hi][0] <= t ? P[hi][k] : P[lo][k];
  };

  /** A painted (meter-invisible) polyline: wiring inside a chip. */
  K.line = function (g, pts, color, width, dash) {
    g.save();
    g.strokeStyle = color;
    g.lineWidth = width || 1.6;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (dash) g.setLineDash(dash);
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
    g.restore();
  };

  /** Painted zig-zag resistor between two points (inside a chip). */
  K.zig = function (g, x1, y1, x2, y2, color, len) {
    const L = Math.hypot(x2 - x1, y2 - y1);
    const b = Math.min(L, len || 26);
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const nx = -uy, ny = ux;
    const a = (L - b) / 2;
    const pts = [[x1, y1], [x1 + ux * a, y1 + uy * a]];
    // the site's resistor symbol: four peaks on one side of the line, three valleys on the other
    for (let k = 0; k < 7; k++) {
      const s = a + (b * (k + 0.5)) / 7;
      const side = k % 2 ? 1 : -1;
      pts.push([x1 + ux * s + nx * 4.5 * side, y1 + uy * s + ny * 4.5 * side]);
    }
    pts.push([x1 + ux * (a + b), y1 + uy * (a + b)], [x2, y2]);
    K.line(g, pts, color, 1.6);
  };

  /** Painted comparator triangle pointing right; returns its pins {p (+ in), m (− in), out}. */
  K.comp = function (g, x, y, w, h, o) {
    const T = EL.theme();
    o = o || {};
    g.save();
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y + h / 2);
    g.lineTo(x, y + h);
    g.closePath();
    g.fillStyle = o.fill || T.panel;
    g.fill();
    g.strokeStyle = o.color || T.ink;
    g.lineWidth = 1.8;
    g.stroke();
    g.restore();
    const yA = y + h * 0.28, yB = y + h * 0.72;
    const topPlus = o.plusTop !== false;
    D.label(g, topPlus ? '+' : '−', x + 7, yA, { align: 'center', size: 11, bold: true, color: T.ink });
    D.label(g, topPlus ? '−' : '+', x + 7, yB, { align: 'center', size: 11, bold: true, color: T.ink });
    return topPlus ? { p: [x, yA], m: [x, yB], out: [x + w, y + h / 2] } : { m: [x, yA], p: [x, yB], out: [x + w, y + h / 2] };
  };

  /** Logic-level color for a painted wire: high, low or neutral. */
  K.lvl = (v) => {
    const T = EL.theme();
    return v == null ? T.wire : v ? T.high : T.low;
  };

  /** Format a time with an engineering prefix. */
  K.fs = (t) => (isFinite(t) ? EL.util.fmt(t, 's', { notation: 'engineering', digits: 3 }) : '—');
  K.fhz = (f) => (isFinite(f) && f > 0 ? EL.util.fmt(f, 'Hz', { notation: 'engineering', digits: 3 }) : '—');

  /* ================================================================== lesson figures (inline SVG)
   * K.fig: builders shared by the lesson figures of this folder, so that they have one look. They sit on the
   * schematic parts of K.svg (resistor, capacitor, diode, ground, wires) and the gate symbols of EL.dlogic.svg.
   * Colors are CSS variables only, so every figure follows the light, dark and sepia themes.
   *   F.t (text with _{sub} and ~{overbar}), F.lab / F.note, F.svg, F.dim (a labeled span),
   *   F.band (a highlighted current path), F.inv (inverter, buffer, Schmitt), F.box (a named block),
   *   F.chip (an IC body with labeled pins), F.cells (a strip of count values),
   *   F.timing (a timing diagram: logic rows, analog rows, rows of count values), F.plot (axes and curves). */
  const S = K.svg;
  const F = (K.fig = {});
  const C = (F.c = Object.assign({}, S.c, { line: 'var(--c-line)', grid: 'var(--c-grid)', panel: 'var(--c-panel)', bg: 'var(--c-sim-bg)' }));
  const r1 = (v) => Math.round(v * 10) / 10;
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  F.esc = esc;
  F.gate = EL.dlogic && EL.dlogic.svg ? EL.dlogic.svg.gate : null;

  /**
   * One line of text. "_{CC}" is a subscript, "~{CLR}" puts a bar over the letters (active-low names).
   * o: {size (13), color, anchor ('middle'), weight (600), mono, italic}
   */
  F.t = function (x, y, s, o = {}) {
    const size = o.size || 13;
    const d = r1(size * 0.26);
    const str = String(s);
    const re = /_\{([^}]*)\}|~\{([^}]*)\}/g;
    let body = '';
    let last = 0;
    let m;
    while ((m = re.exec(str))) {
      body += esc(str.slice(last, m.index));
      if (m[1] != null) body += '<tspan dy="' + d + '" style="font-size:' + r1(size * 0.76) + 'px">' + esc(m[1]) + '</tspan><tspan dy="' + -d + '">&#8203;</tspan>';
      else body += '<tspan style="text-decoration:overline">' + esc(m[2]) + '</tspan>';
      last = m.index + m[0].length;
    }
    body += esc(str.slice(last));
    return '<text x="' + r1(x) + '" y="' + r1(y) + '" text-anchor="' + (o.anchor || 'middle') + '" style="font:' + (o.italic ? 'italic ' : '') + (o.weight || 600) + ' ' + size + 'px ' +
      (o.mono ? 'var(--font-mono)' : 'var(--font-body)') + ';fill:' + (o.color || C.ink) + '">' + body + '</text>';
  };
  /** Bold label (13 px) and muted note (12 px). */
  F.lab = (x, y, s, col, anchor, size) => F.t(x, y, s, { color: col || C.ink, anchor: anchor || 'middle', size: size || 13, weight: 700 });
  F.note = (x, y, s, anchor, col, size) => F.t(x, y, s, { color: col || C.muted, anchor: anchor || 'middle', size: size || 12, weight: 500 });
  /** Wrap the body of a figure. */
  F.svg = (W, H, label, body) => '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc(label) + '">' + body + '</svg>';

  /**
   * A labeled span between x1 and x2 at height y: a line with an arrow head at each end (end ticks only when
   * the span is short) and the label above it (below with o.below).
   * o: {color, below, size, tick (height of the end ticks, 0 = none), labelDx}
   */
  F.dim = function (x1, x2, y, label, o = {}) {
    const col = o.color || C.muted;
    const hd = 6.5;
    let b = '';
    if (x2 - x1 > 3 * hd) {
      b += S.L(x1 + hd * 0.7, y, x2 - hd * 0.7, y, { color: col, w: 1.5 }) + S.head(x2, y, 0, col, hd) + S.head(x1, y, Math.PI, col, hd);
    } else b += S.L(x1, y, x2, y, { color: col, w: 1.5 });
    const tk = o.tick == null ? 5 : o.tick;
    if (tk) b += S.L(x1, y - tk, x1, y + tk, { color: col, w: 1.3 }) + S.L(x2, y - tk, x2, y + tk, { color: col, w: 1.3 });
    if (label) b += F.t((x1 + x2) / 2 + (o.labelDx || 0), o.below ? y + 16 : y - 7, label, { size: o.size || 12, color: col, weight: 600, anchor: o.anchor });
    return b;
  };

  /** A highlighted path (where the current flows): a wide translucent band through pts, with an arrow head at its end. */
  F.band = function (pts, o = {}) {
    const col = o.color || C.analog;
    const n = pts.length;
    const a = Math.atan2(pts[n - 1][1] - pts[n - 2][1], pts[n - 1][0] - pts[n - 2][0]);
    const end = [pts[n - 1][0] - 9 * Math.cos(a), pts[n - 1][1] - 9 * Math.sin(a)];
    const body = pts.slice(0, n - 1).concat([end]);
    return '<polyline points="' + body.map((p) => r1(p[0]) + ',' + r1(p[1])).join(' ') + '" style="fill:none;stroke:' + col + ';stroke-width:' + (o.w || 7) + ';stroke-linejoin:round;stroke-linecap:round;opacity:' + (o.opacity || 0.3) + '"/>' +
      S.head(pts[n - 1][0], pts[n - 1][1], a, col, 12);
  };

  /**
   * Inverter triangle pointing right, input at (x, y). o: {w (38), h (34), schmitt, bubble (true), color}
   * Returns {svg, in: [x, y], out: [x of the output end, y]}.
   */
  F.inv = function (x, y, o = {}) {
    const w = o.w || 38, h = o.h || 34;
    const col = o.color || C.ink;
    let b = S.poly([[x, y - h / 2], [x + w, y], [x, y + h / 2]], { fill: C.panel, color: col, w: 2.2 });
    let xo = x + w;
    if (o.bubble !== false) {
      b += S.circ(x + w + 5, y, 5, { color: col, w: 2.2, fill: C.panel });
      xo = x + w + 10;
    }
    if (o.schmitt) b += S.path('M' + (x + 6) + ' ' + (y + 5.5) + ' h8 v-11 h6 M' + (x + 10.5) + ' ' + (y + 5.5) + ' h6 v-11 h6', { color: col, w: 1.4 });
    return { svg: b, in: [x, y], out: [xo, y] };
  };

  /** A named block: title, optional second line. o: {color, fill, size, sub2} Returns the svg string. */
  F.box = function (x, y, w, h, title, sub, o = {}) {
    const col = o.color || C.ink;
    return S.rect(x, y, w, h, { r: 8, color: col, w: 2, fill: o.fill || C.panel }) +
      F.t(x + w / 2, y + (sub ? h / 2 - 3 : h / 2 + 4.5), title, { size: o.size || 13, weight: 700, color: col }) +
      (sub ? F.t(x + w / 2, y + h / 2 + 14, sub, { size: 12, weight: 500, color: C.muted }) : '');
  };

  /**
   * An IC body with labeled pins. (x, y) = top-left corner of the body.
   * o: {name, sub, nameY (offset of the name from the top), nameSize, notch, len (lead length, 20), pinSize (12.5),
   *     left / right: [{y (offset from the top), label, n (pin number), clk (clock wedge), bubble, len, color, note}],
   *     top / bottom: [{x (offset from the left), label, n, len}]}
   * Returns {svg, L, R, T, B: free ends [x, y] of the leads, in the order given}.
   */
  F.chip = function (x, y, w, h, o = {}) {
    const len0 = o.len == null ? 20 : o.len;
    const ps = o.pinSize || 12.5;
    let b = S.rect(x, y, w, h, { r: 8, color: o.color || C.ink, w: 2.2, fill: C.panel });
    if (o.notch) b += S.path('M' + (x + w / 2 - 11) + ' ' + y + ' A11 11 0 0 0 ' + (x + w / 2 + 11) + ' ' + y, { color: o.color || C.ink, w: 2 });
    if (o.name) b += F.t(x + w / 2, y + (o.nameY == null ? h / 2 + 6 : o.nameY), o.name, { size: o.nameSize || 16, weight: 700 });
    if (o.sub) b += F.t(x + w / 2, y + (o.nameY == null ? h / 2 + 6 : o.nameY) + 17, o.sub, { size: 12, weight: 500, color: C.muted });
    const side = (list, dir) =>
      (list || []).map((p) => {
        const yy = y + p.y;
        const len = p.len == null ? len0 : p.len;
        const xe = dir < 0 ? x : x + w;
        const xb = p.bubble ? xe + dir * 9 : xe;
        if (len) b += S.L(xb, yy, xe + dir * len, yy, { w: 2, color: p.wire || C.wire });
        if (p.bubble) b += S.circ(xe + dir * 4.5, yy, 4.5, { color: C.ink, w: 2, fill: C.panel });
        if (p.clk) b += S.path('M' + xe + ' ' + (yy - 6) + ' L' + (xe - dir * 9) + ' ' + yy + ' L' + xe + ' ' + (yy + 6), { color: C.ink, w: 1.8 });
        if (p.label) b += F.t(xe - dir * (p.clk ? 14 : 8), yy + ps * 0.35, p.label, { anchor: dir < 0 ? 'start' : 'end', size: ps, weight: 600, color: p.color || C.ink });
        if (p.n != null) b += F.t(xe + dir * (p.bubble ? 13 : 5), yy - 6, String(p.n), { anchor: dir < 0 ? 'end' : 'start', size: 11.5, weight: 500, color: C.muted });
        return [xe + dir * len, yy];
      });
    const edge = (list, dir) =>
      (list || []).map((p) => {
        const xx = x + p.x;
        const len = p.len == null ? len0 : p.len;
        const ye = dir < 0 ? y : y + h;
        if (len) b += S.L(xx, ye, xx, ye + dir * len, { w: 2, color: p.wire || C.wire });
        if (p.label) b += F.t(xx, ye - dir * (dir < 0 ? 17 : 8), p.label, { size: ps, weight: 600, color: p.color || C.ink });
        if (p.n != null) b += F.t(xx + 5, ye + dir * (dir < 0 ? 6 : 15), String(p.n), { anchor: 'start', size: 11.5, weight: 500, color: C.muted });
        return [xx, ye + dir * len];
      });
    const L = side(o.left, -1), R = side(o.right, 1), T = edge(o.top, -1), B = edge(o.bottom, 1);
    return { svg: b, L, R, T, B };
  };

  /**
   * A strip of count values. vals: [text…]; o: {w (cell width, 26), h (26), gap (3), hl(i) → color of a marked cell, size}
   * Returns {svg, cx: [center x…], x1 (right end), y, h}.
   */
  F.cells = function (x, y, vals, o = {}) {
    const w = o.w || 26, h = o.h || 26, gap = o.gap == null ? 3 : o.gap;
    let b = '';
    const cx = [];
    vals.forEach((v, i) => {
      const xx = x + i * (w + gap);
      const col = o.hl ? o.hl(i) : null;
      b += S.rect(xx, y, w, h, { r: 5, color: col || C.line, w: col ? 2 : 1.4, fill: C.panel });
      b += F.t(xx + w / 2, y + h / 2 + 4.5, v, { size: o.size || 12.5, weight: 700, mono: true, color: col || C.ink });
      cx.push(xx + w / 2);
    });
    return { svg: b, cx, x1: x + vals.length * (w + gap) - gap, y, h };
  };

  /**
   * A timing diagram: rows of traces over one time axis. (o.x, o.y) = top-left corner of the trace area, o.w its
   * width; time runs from o.t0 to o.t1.
   * rows: [{name, color, gap (space above the row, 16), h (height of the trace: 24, analog 60),
   *   kind 'd': ev: [[t, level]…]  (the first entry gives the level at t0; each later one a change at time t)
   *   kind 'a': pts: [[t, v]…] or fn(t), with lo, hi (value range), levels: [{v, label, color, right}] (dashed lines)
   *   kind 'bus': vals: [[t, text, color]…] (the value from time t on; the first starts at t0),
   *   kind 'gap': nothing drawn (a spacer with an optional title),
   *   title (a heading above the row, at the left), nameSize, width}]
   * o.guides: [{t, a, b (first and last row index), color, dash}] vertical lines behind the traces,
   * o.shade: [{t0, t1, a, b, color, opacity}], o.axis: {ticks: [{t, label}], label}.
   * Returns {svg, X(t), rows: [{top, bot, Y(v)}], y1 (bottom, axis included)}.
   */
  F.timing = function (o) {
    const X = (t) => o.x + ((t - o.t0) / (o.t1 - o.t0)) * o.w;
    const R = [];
    let y = o.y;
    o.rows.forEach((row) => {
      y += row.gap == null ? 16 : row.gap;
      const h = row.h || (row.kind === 'a' ? 60 : row.kind === 'gap' ? 0 : 24);
      const top = y, bot = y + h;
      const lo = row.lo == null ? 0 : row.lo, hi = row.hi == null ? 1 : row.hi;
      R.push({ top, bot, Y: (v) => bot - ((v - lo) / (hi - lo)) * h });
      y = bot;
    });
    let b = '';
    (o.shade || []).forEach((s) => {
      b += '<rect x="' + r1(X(s.t0)) + '" y="' + r1(R[s.a].top - 6) + '" width="' + r1(X(s.t1) - X(s.t0)) + '" height="' + r1(R[s.b].bot - R[s.a].top + 12) + '" rx="4" style="fill:' + (s.color || C.warn) + ';opacity:' + (s.opacity || 0.12) + '"/>';
    });
    (o.guides || []).forEach((gd) => {
      const a = gd.a == null ? 0 : gd.a, e = gd.b == null ? R.length - 1 : gd.b;
      b += S.L(X(gd.t), R[a].top - (gd.up == null ? 6 : gd.up), X(gd.t), R[e].bot + (gd.down == null ? 6 : gd.down), { color: gd.color || C.muted, w: gd.w || 1.1, dash: gd.dash === false ? null : gd.dash || '4 4' });
    });
    o.rows.forEach((row, i) => {
      const { top, bot, Y } = R[i];
      const col = row.color || C.ink;
      if (row.title) b += F.t(o.x, top - 8, row.title, { anchor: 'start', size: 13, weight: 700, color: row.titleColor || col });
      if (row.kind === 'gap') return;
      if (row.name) b += F.t(o.x - 12, (top + bot) / 2 + 4.5, row.name, { anchor: 'end', size: row.nameSize || 13, weight: 700, color: row.nameColor || col });
      if (row.kind === 'bus') {
        const mid = (top + bot) / 2, sl = 5;
        row.vals.forEach((v, k) => {
          const ta = k ? v[0] : o.t0;
          const tb = k < row.vals.length - 1 ? row.vals[k + 1][0] : o.t1;
          const xa = X(ta), xb = X(tb);
          const open0 = !k, open1 = k === row.vals.length - 1;
          const c2 = v[2] || col;
          const s2 = Math.min(sl, (xb - xa) / 2);
          const xs = open0 ? xa : xa + s2, xe = open1 ? xb : xb - s2;
          const outline = [[xs, top], [xe, top]].concat(open1 ? [] : [[xb, mid]], [[xe, bot], [xs, bot]], open0 ? [] : [[xa, mid]]);
          b += S.poly(outline, { fill: C.panel });
          let d = 'M' + r1(xs) + ' ' + r1(top) + ' H' + r1(xe);
          d += open1 ? ' M' + r1(xe) + ' ' + r1(bot) : ' L' + r1(xb) + ' ' + r1(mid) + ' L' + r1(xe) + ' ' + r1(bot);
          d += ' H' + r1(xs);
          if (!open0) d += ' L' + r1(xa) + ' ' + r1(mid) + ' L' + r1(xs) + ' ' + r1(top);
          b += S.path(d, { color: c2, w: v[2] ? 2.2 : 1.8 });
          if (v[1] != null && xb - xa > 14) b += F.t((xa + xb) / 2, mid + 4.5, v[1], { size: row.size || 12.5, weight: 700, mono: true, color: v[2] || C.ink });
        });
        return;
      }
      if (row.kind === 'a') {
        b += S.L(o.x, bot, o.x + o.w, bot, { color: C.grid, w: 1.2 });
        (row.levels || []).forEach((L) => {
          const yy = Y(L.v);
          b += S.L(o.x, yy, o.x + o.w, yy, { color: L.color || C.warn, w: 1.2, dash: '5 4' });
          if (L.label) b += L.right ? F.t(o.x + o.w + 8, yy + 4, L.label, { anchor: 'start', size: 12, weight: 600, color: L.color || C.warn }) : F.t(o.x - 12, yy + 4, L.label, { anchor: 'end', size: 12, weight: 600, color: L.color || C.warn });
        });
        let pts = row.pts;
        if (!pts) {
          pts = [];
          const n = row.n || 160;
          for (let k = 0; k <= n; k++) {
            const t = o.t0 + ((o.t1 - o.t0) * k) / n;
            pts.push([t, row.fn(t)]);
          }
        }
        b += S.path(pts.map((p, k) => (k ? 'L' : 'M') + r1(X(p[0])) + ' ' + r1(Y(p[1]))).join(' '), { color: col, w: row.width || 2.4 });
        return;
      }
      b += S.L(o.x, bot, o.x + o.w, bot, { color: C.grid, w: 1.2 });
      const lev = (v) => (v ? top : bot);
      let d = 'M' + r1(o.x) + ' ' + r1(lev(row.ev[0][1]));
      for (let k = 1; k < row.ev.length; k++) d += ' H' + r1(X(row.ev[k][0])) + ' V' + r1(lev(row.ev[k][1]));
      d += ' H' + r1(o.x + o.w);
      b += S.path(d, { color: col, w: row.width || 2.3 });
    });
    let y1 = y;
    if (o.axis) {
      const ya = y + 12;
      b += S.L(o.x, ya, o.x + o.w, ya, { color: C.muted, w: 1.3 });
      (o.axis.ticks || []).forEach((tk) => {
        b += S.L(X(tk.t), ya, X(tk.t), ya + 5, { color: C.muted, w: 1.3 });
        if (tk.label != null) b += F.t(X(tk.t), ya + 19, tk.label, { size: 12, weight: 500, color: C.muted });
      });
      if (o.axis.label) b += F.t(o.x + o.w + 10, ya + 4, o.axis.label, { anchor: 'start', size: 12, weight: 500, color: C.muted });
      y1 = ya + 24;
    }
    return { svg: b, X, rows: R, y1 };
  };

  /**
   * Axes for a plot computed from a formula. (o.x, o.y) = top-left corner of the plot area, o.w × o.h its size;
   * x0…x1 and y0…y1 are the value ranges. xt / yt: ticks as numbers or {v, label}; xlabel, ylabel (above the
   * y-axis), grid: false to leave out the grid lines.
   * Returns {svg, X, Y, curve(fn | pts, {color, w, dash, from, to, n}), hline(v, o), vline(v, o), dot(x, y, color)}.
   */
  F.plot = function (o) {
    const X = (v) => o.x + ((v - o.x0) / (o.x1 - o.x0)) * o.w;
    const Y = (v) => o.y + o.h - ((v - o.y0) / (o.y1 - o.y0)) * o.h;
    let b = '';
    (o.yt || []).forEach((tk) => {
      const v = typeof tk === 'object' ? tk.v : tk;
      const lab = typeof tk === 'object' ? tk.label : String(tk);
      if (o.grid !== false && v !== o.y0) b += S.L(o.x, Y(v), o.x + o.w, Y(v), { color: C.grid, w: 1.2 });
      b += S.L(o.x - 5, Y(v), o.x, Y(v), { color: C.muted, w: 1.3 });
      if (lab != null) b += F.t(o.x - 9, Y(v) + 4, lab, { anchor: 'end', size: 12, weight: 500, color: (typeof tk === 'object' && tk.color) || C.muted });
    });
    (o.xt || []).forEach((tk) => {
      const v = typeof tk === 'object' ? tk.v : tk;
      const lab = typeof tk === 'object' ? tk.label : String(tk);
      if (o.grid !== false && o.xgrid !== false && v !== o.x0) b += S.L(X(v), o.y, X(v), o.y + o.h, { color: C.grid, w: 1.2 });
      b += S.L(X(v), o.y + o.h, X(v), o.y + o.h + 5, { color: C.muted, w: 1.3 });
      if (lab != null) b += F.t(X(v), o.y + o.h + 19, lab, { size: 12, weight: 500, color: C.muted });
    });
    b += S.L(o.x, o.y, o.x, o.y + o.h, { color: C.ink, w: 1.6 }) + S.L(o.x, o.y + o.h, o.x + o.w, o.y + o.h, { color: C.ink, w: 1.6 });
    if (o.xlabel) b += F.t(o.x + o.w / 2, o.y + o.h + 40, o.xlabel, { size: 12.5, weight: 600, color: C.muted });
    if (o.ylabel) b += F.t(o.x - 4, o.y - 12, o.ylabel, { anchor: 'start', size: 12.5, weight: 600, color: C.muted });
    const curve = (f, c = {}) => {
      let pts = f;
      if (typeof f === 'function') {
        pts = [];
        const a = c.from == null ? o.x0 : c.from, e = c.to == null ? o.x1 : c.to, n = c.n || 120;
        for (let k = 0; k <= n; k++) {
          const v = a + ((e - a) * k) / n;
          pts.push([v, f(v)]);
        }
      }
      return S.path(pts.map((p, k) => (k ? 'L' : 'M') + r1(X(p[0])) + ' ' + r1(Y(p[1]))).join(' '), { color: c.color || C.accent, w: c.w || 2.5, dash: c.dash, opacity: c.opacity });
    };
    const hline = (v, c = {}) => S.L(X(c.from == null ? o.x0 : c.from), Y(v), X(c.to == null ? o.x1 : c.to), Y(v), { color: c.color || C.warn, w: c.w || 1.3, dash: c.dash === false ? null : c.dash || '5 4' });
    const vline = (v, c = {}) => S.L(X(v), Y(c.from == null ? o.y0 : c.from), X(v), Y(c.to == null ? o.y1 : c.to), { color: c.color || C.muted, w: c.w || 1.2, dash: c.dash === false ? null : c.dash || '4 4' });
    const dot = (xv, yv, col) => '<circle cx="' + r1(X(xv)) + '" cy="' + r1(Y(yv)) + '" r="4.2" style="fill:' + (col || C.accent) + ';stroke:' + C.bg + ';stroke-width:1.5"/>';
    return { svg: b, X, Y, curve, hline, vline, dot };
  };
})();
