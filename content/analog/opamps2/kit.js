/* Op-amp circuits (Stage 3: summing and difference amplifiers, comparators, integrators) —
 * helpers shared by the files of this folder, exposed as EL.oa2Kit.
 *   value lists and list sliders, a small scope / plot kit for the canvas, a deterministic noise source,
 *   and K.svg: theme-aware SVG strings for lesson figures (built on EL.dev2Kit.svg, used read-only)
 *   with an op-amp triangle that matches EL.draw.opamp.
 * Everything that draws reads EL.theme() at draw time.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = EL.acKit;
  const U = EL.util;
  const K = (EL.oa2Kit = {});

  /* ------------------------------------------------------------------ numbers */
  K.alpha = A.alpha;
  K.panel = A.panel;
  K.tag = A.tag;
  K.dashed = A.dashed;
  K.niceCeil = A.niceCeil;
  K.seq125 = A.seq125;
  K.eseries = A.eseries;
  K.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /** Supply used by every sim of this folder: ±15 V, output saturating 1.5 V inside each rail. */
  K.VCC = 15;
  K.VSAT = 13.5;

  /** Index of the entry nearest to v: log distance for positive lists, linear otherwise. */
  K.nearest = function (list, v) {
    const log = list.every((x) => x > 0) && v > 0;
    let best = 0;
    let bd = Infinity;
    list.forEach((x, i) => {
      const d = log ? Math.abs(Math.log(x / v)) : Math.abs(x - v);
      if (d < bd - 1e-12) {
        bd = d;
        best = i;
      }
    });
    return best;
  };

  /** Number with a real minus sign and n significant figures; tiny values show as 0. */
  K.num = (v, n) => {
    if (!isFinite(v)) return v > 0 ? '∞' : '−∞';
    if (Math.abs(v) < 1e-9) return '0';
    return U.sig(v, n || 3).replace('-', '−');
  };
  /** Voltage with sign and fixed decimals: +2.35 V. */
  K.volts = (v, dp) => {
    const d = dp == null ? 2 : dp;
    const r = Math.abs(v) < 0.5 * Math.pow(10, -d) ? 0 : v;
    return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toFixed(d) + ' V';
  };
  /** Engineering format, always engineering notation (readouts on the canvas). */
  K.eng = (v, unit, digits) => U.fmt(v, unit, { notation: 'engineering', digits: digits || 3 });

  /**
   * A slider that steps through a list of values (E-series resistors, capacitors, settings).
   * o: {label, list, value, fmt(v), onInput(v), group}. Returns the control with .setValue(v) → snapped value.
   */
  K.listSlider = function (ctx, o) {
    const list = o.list;
    const w = ctx.slider({
      label: o.label,
      min: 0,
      max: list.length - 1,
      step: 1,
      value: K.nearest(list, o.value),
      fmt: (i) => o.fmt(list[Math.round(i)]),
      onInput: (i) => o.onInput(list[Math.round(i)]),
      group: o.group,
    });
    w.setValue = (v) => {
      const i = K.nearest(list, v);
      w.set(i);
      return list[i];
    };
    return w;
  };

  /* ------------------------------------------------------------------ noise */
  /**
   * Band-limited noise as a smooth function of time: a sum of sines with random frequencies between
   * fLo and fHi and random phases, scaled to the given peak value (roughly). Deterministic for a seed.
   */
  K.noise = function (seed, fLo, fHi, n) {
    const rng = U.rng(seed);
    const parts = [];
    const N = n || 9;
    for (let k = 0; k < N; k++) parts.push([2 * Math.PI * (fLo + (fHi - fLo) * rng.next()), 2 * Math.PI * rng.next(), 0.6 + 0.4 * rng.next()]);
    const norm = 1 / Math.sqrt(parts.reduce((s, p) => s + p[2] * p[2], 0) / 2) / 2.2; // ≈ unit peak
    return (t) => {
      let s = 0;
      for (let k = 0; k < N; k++) s += parts[k][2] * Math.sin(parts[k][0] * t + parts[k][1]);
      return s * norm;
    };
  };

  /* ------------------------------------------------------------------ canvas */
  /** A 1-2-5 volts/div that fits ±peak into `half` divisions (never below 1 mV/div). */
  K.vdiv = function (peak, half) {
    const steps = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
    return steps.find((s) => Math.abs(peak) <= s * half * 0.98) || 10;
  };
  /** Short V/div label. */
  K.vdivLabel = (v) => (v < 1 ? Math.round(v * 1000) + ' mV' : v + ' V') + '/div';

  /**
   * Scope screen with sampled traces. r = {x, y, w, h}. o: {divX, divY, traces: [{pts:[[x 0..1, v]], vdiv,
   * color, width, dash, label, offsetDiv}], hLines: [{v, vdiv, color, label, dash, offsetDiv}],
   * bands: [{v1, v2, vdiv, offsetDiv, color}] (shaded strips behind the traces), footer, cursorX (0..1)}
   * Traces are clipped to the screen. Returns {Y(v, vdiv, offsetDiv), X(u)}.
   */
  K.scope = function (g, r, o) {
    const T = EL.theme();
    const divX = o.divX || 10;
    const divY = o.divY || 8;
    D.scope(g, r, { divX, divY, traces: [] });
    const Y = (v, vd, off) => r.y + r.h / 2 - (off || 0) * (r.h / divY) - (v / vd) * (r.h / divY);
    const X = (u) => r.x + u * r.w;
    g.save();
    D.roundRect(g, r.x, r.y, r.w, r.h, 8);
    g.clip();
    (o.bands || []).forEach((bd) => {
      const ya = Y(bd.v1, bd.vdiv, bd.offsetDiv), yb = Y(bd.v2, bd.vdiv, bd.offsetDiv);
      g.fillStyle = bd.color;
      g.fillRect(r.x, Math.min(ya, yb), r.w, Math.abs(yb - ya));
    });
    (o.hLines || []).forEach((l) => {
      const yy = Y(l.v, l.vdiv, l.offsetDiv);
      g.strokeStyle = l.color;
      g.lineWidth = l.width || 1.3;
      g.setLineDash(l.dash || [6, 4]);
      g.beginPath();
      g.moveTo(r.x, yy);
      g.lineTo(r.x + r.w, yy);
      g.stroke();
      g.setLineDash([]);
    });
    (o.traces || []).forEach((tr) => {
      if (!tr.pts || tr.pts.length < 2) return;
      g.strokeStyle = tr.color;
      g.lineWidth = tr.width || 2.2;
      g.lineJoin = 'round';
      if (tr.dash) g.setLineDash(tr.dash);
      if (!tr.noGlow) {
        g.shadowColor = tr.color;
        g.shadowBlur = T.dark ? 6 : 3;
      }
      g.beginPath();
      tr.pts.forEach(([u, v], i) => {
        const yy = K.clamp(Y(v, tr.vdiv, tr.offsetDiv), r.y - 4, r.y + r.h + 4);
        i ? g.lineTo(X(u), yy) : g.moveTo(X(u), yy);
      });
      g.stroke();
      g.shadowBlur = 0;
      g.setLineDash([]);
    });
    if (o.cursorX != null) {
      g.strokeStyle = K.alpha(T.scopeText, 0.8);
      g.setLineDash([4, 4]);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(X(o.cursorX), r.y);
      g.lineTo(X(o.cursorX), r.y + r.h);
      g.stroke();
      g.setLineDash([]);
    }
    g.restore();
    // channel tags, top-left, one per labeled trace
    let ty = r.y + 12;
    (o.traces || []).forEach((tr) => {
      if (!tr.label) return;
      D.label(g, tr.label, r.x + 8, ty, { size: 10.5, bold: true, mono: true, color: tr.color, bg: K.alpha(T.scopeBg, 0.82), pad: 2 });
      ty += 16;
    });
    (o.hLines || []).forEach((l) => {
      if (!l.label) return;
      const yy = Y(l.v, l.vdiv, l.offsetDiv);
      if (yy < r.y + 6 || yy > r.y + r.h - 6) return;
      D.label(g, l.label, r.x + r.w - 6, yy - 9, { align: 'right', size: 10, bold: true, mono: true, color: l.color, bg: K.alpha(T.scopeBg, 0.82), pad: 2 });
    });
    if (o.footer) D.label(g, o.footer, r.x + r.w - 8, r.y + r.h - 10, { align: 'right', size: 10, mono: true, color: T.scopeText, bg: K.alpha(T.scopeBg, 0.82), pad: 2 });
    return { X, Y };
  };

  /** Vertical output gauge from −Vcc to +Vcc with the ±Vsat limits shaded; returns the y of a voltage. */
  K.gauge = function (g, x, yTop, h, v, o) {
    o = o || {};
    const T = EL.theme();
    const vcc = o.vcc || K.VCC;
    const vsat = o.vsat || K.VSAT;
    const w = o.w || 18;
    const Y = (u) => yTop + h / 2 - (u / vcc) * (h / 2);
    g.save();
    D.roundRect(g, x - w / 2, yTop, w, h, 5);
    g.fillStyle = K.alpha(T.ink, 0.05);
    g.fill();
    g.strokeStyle = T.line;
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = K.alpha(T.bad, 0.16);
    g.fillRect(x - w / 2 + 1, yTop + 1, w - 2, Y(vsat) - yTop - 1);
    g.fillRect(x - w / 2 + 1, Y(-vsat), w - 2, yTop + h - Y(-vsat) - 1);
    g.strokeStyle = T.muted;
    g.beginPath();
    g.moveTo(x - w / 2 - 4, Y(0) + 0.5);
    g.lineTo(x + w / 2 + 4, Y(0) + 0.5);
    g.stroke();
    const vv = K.clamp(v, -vcc, vcc);
    const col = o.color || (Math.abs(v) >= vsat - 1e-6 ? T.bad : T.accent);
    g.fillStyle = K.alpha(col, 0.55);
    const y0 = Y(0), y1 = Y(vv);
    g.fillRect(x - w / 2 + 3, Math.min(y0, y1), w - 6, Math.abs(y1 - y0));
    g.fillStyle = col;
    g.fillRect(x - w / 2 - 3, y1 - 1.5, w + 6, 3);
    g.restore();
    const fs = o.fs || 10.5;
    if (o.ticks !== false) {
      D.label(g, '+' + vsat, x + w / 2 + 5, Y(vsat), { size: fs, mono: true, color: T.muted });
      D.label(g, '0', x + w / 2 + 5, Y(0), { size: fs, mono: true, color: T.muted });
      D.label(g, '−' + vsat, x + w / 2 + 5, Y(-vsat), { size: fs, mono: true, color: T.muted });
    }
    return Y;
  };

  /** A filled LED (lit or dark) with a short label under it. */
  K.led = function (g, x, y, r, on, color, label) {
    const T = EL.theme();
    D.led(g, x, y, r, on, color || T.bad);
    if (label) D.label(g, label, x, y + r + 11, { align: 'center', size: 11, bold: true, color: on ? T.ink : T.muted });
  };

  /** A small open terminal (test point) drawn as a ring. */
  K.terminal = function (g, x, y, color) {
    const T = EL.theme();
    g.save();
    g.fillStyle = T.simBg;
    g.strokeStyle = color || T.wire;
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(x, y, 4.2, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
  };

  /** Blank out a rectangle with the stage color (so a symbol can sit on a wire). */
  K.knock = function (g, x, y, w, h) {
    const T = EL.theme();
    g.save();
    g.fillStyle = T.simBg;
    g.fillRect(x - w / 2, y - h / 2, w, h);
    g.restore();
  };

  /** Fit a label into maxW by shrinking the font (down to minSize). */
  K.fit = function (g, text, x, y, maxW, o) {
    const T = EL.theme();
    let size = o.size || 12;
    const meas = (s) => {
      g.save();
      g.font = (o.bold ? '600 ' : '') + s + 'px ' + (o.mono ? T.mono : T.font);
      const w = g.measureText(String(text).replace(/_\{([^}]*)\}/g, '$1')).width;
      g.restore();
      return w;
    };
    while (size > (o.minSize || 9) && meas(size) > maxW) size -= 0.5;
    return D.label(g, text, x, y, Object.assign({}, o, { size }));
  };

  /* ------------------------------------------------------------------ SVG figures */
  const S0 = EL.dev2Kit.svg;
  const S = (K.svg = Object.assign({}, S0));
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  S.c = { ink: 'var(--c-ink)', muted: 'var(--c-muted)', wire: 'var(--c-wire)', analog: 'var(--c-analog)', accent: 'var(--c-accent)', good: 'var(--c-good)', warn: 'var(--c-warn)', bad: 'var(--c-bad)', field: 'var(--c-field)', pos: 'var(--c-pos)', neg: 'var(--c-neg)', panel: 'var(--c-panel)', bg: 'var(--c-sim-bg)' };
  /**
   * Op-amp triangle; (x, y) = middle of the left edge, like EL.draw.opamp. o: {w, h, flip (+ on top), supplies}.
   * Returns {svg, inM, inP, out}.
   */
  S.opamp = function (x, y, o) {
    o = o || {};
    const w = o.w || 70, h = o.h || 70;
    const yTop = y - h / 4, yBot = y + h / 4;
    const yM = o.flip ? yBot : yTop, yP = o.flip ? yTop : yBot;
    let svg = '<polygon points="' + f1(x) + ',' + f1(y - h / 2) + ' ' + f1(x + w) + ',' + f1(y) + ' ' + f1(x) + ',' + f1(y + h / 2) + '" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:2.2;stroke-linejoin:round"/>';
    svg += S.t(x + 10, yM + 5, '−', { size: 17, color: S.c.neg, weight: 700 });
    svg += S.t(x + 10, yP + 5, '+', { size: 16, color: S.c.pos, weight: 700 });
    if (o.supplies) {
      const fx = x + 0.42 * w;
      svg += S.L(fx, y - (h / 2) * 0.58, fx, y - (h / 2) * 0.58 - 12, { w: 1.6 }) + S.L(fx, y + (h / 2) * 0.58, fx, y + (h / 2) * 0.58 + 12, { w: 1.6 });
    }
    if (o.label) svg += S.t(x + w * 0.36, y + 4, o.label, { size: 10.5, color: S.c.muted, weight: 600 });
    return { svg, inM: [x, yM], inP: [x, yP], out: [x + w, y] };
  };
  /** Open terminal ring. */
  S.term = (x, y, col) => S.circ(x, y, 3.6, { color: col || S.c.wire, w: 1.8, fill: S.c.bg });
  /** Current arrow along a wire with a label. */
  S.iArrow = (x1, y1, x2, y2, label, col, o) => {
    o = o || {};
    const c = col || S.c.analog;
    let s = S.arrow(x1, y1, x2, y2, { color: c, w: 2, head: 8 });
    if (label) s += S.t(o.lx != null ? o.lx : (x1 + x2) / 2, o.ly != null ? o.ly : (y1 + y2) / 2 - 8, label, { size: o.size || 12, color: c, anchor: o.anchor || 'middle' });
    return s;
  };

  /* ------------------------------------------------------------------ lesson figures
   * K.fig(width, height, ariaLabel) -> builder b: EL.dcFigs.start(...) (content/analog/dc/figs.js: wire, line, res,
   * dot, term, gnd, opamp, text, arrow, box, panel, plot, raw, svg) with what the op-amp circuit lessons need, so
   * that their figures look like those of the DC and op-amp lessons before them:
   *   b.path(d, q), b.rect(x, y, w, h, q), b.circle(x, y, r, q), b.poly(points, q)   q: {c, w, fill, r, dash, op, fop}
   *   b.trace(points, q)              polyline as a waveform or curve (accent, 2.4 px)
   *   b.area(points, q)               filled region; q: {c, op}
   *   b.text(x, y, s, q)              as in EL.dcFigs plus q.halo (a page-colored outline, for text on lines)
   *   b.cap(x1, y1, x2, y2, q)        capacitor between two points
   *   b.diode(x1, y1, x2, y2, q)      diode, anode -> cathode; q: {kind: 'zener' | 'led' | 'photo', s, c, side}
   *   b.npn(x, y, q) -> {b, c, e}     NPN transistor centered at (x, y), base lead to the left
   *   b.cur(x1, y1, x2, y2, q)        current arrow (analog color)
   *   b.mark(x, y, q), b.ring(x, y, q)   filled / open point on a plot; q: {c, r}
   *   b.dim(x1, y1, x2, y2, label, q) dimension line with a head at both ends and a label; q: {c, off, sz, b, halo}
   *   b.lines(x, y, [text, …], q)     several lines of text; q as for b.text plus lh (line height)
   *   b.vtext(x, y, s, q)             text turned to read upward, centered on (x, y): a y-axis title
   *   b.strip(x, y, w, h, title, sc, q)   one strip of a waveform figure: frame, title, labeled levels;
   *                                   sc: {lo, hi, ticks: [[value, label, dashed]]}; returns {x, y, w, h, lo, hi, X, Y}
   *   b.wave(r, fn, q) -> {X, Y}      fn(u), u = 0…1, drawn across the strip r on the scale q.lo…q.hi (default: the
   *                                   strip's); q: {c, w, dash, n, clip (default true), u0, u1}
   *   b.named(x, y, name, value, q)   a part's name with its value beside it, centered on x; q: {c, a: 'l' | 'r'}
   *   b.drop(x, y, dy)                a wire down to a ground symbol
   *   b.input(x, y, label, q)         an input terminal with its label to the left (analog color); q: {c, above, sz}
   *   b.stage(x, y, o) -> g           op-amp with one part into its − input and one over the top, + input grounded;
   *                                   (x, y) = middle of the triangle's left edge. o: {h, inp: 'res' | 'cap' | 'none',
   *                                   fb: 'res' | 'cap' | 'none', lenI, noGnd, label, cIn, cFb (part colors)};
   *                                   g: {A, xn (− node), xl (left end of the input part), xo, yT, yM, yP, y}
   *   b.outTerm(g, label, len)        output terminal of a stage; returns its x
   */
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  K.fig = function (W, H, aria) {
    const b = EL.dcFigs.start(W, H, aria);
    const C = b.C;
    const style = (q, dflt) =>
      'fill:' + (q.fill || 'none') + ';stroke:' + (q.c || dflt || C.ink) + ';stroke-width:' + (q.w == null ? 2 : q.w) +
      ';stroke-linejoin:round;stroke-linecap:' + (q.cap || 'round') + (q.dash ? ';stroke-dasharray:' + q.dash : '') +
      (q.op != null ? ';opacity:' + q.op : '') + (q.fop != null ? ';fill-opacity:' + q.fop : '');
    const pt = (p) => f1(p[0]) + ',' + (Math.round(p[1] * 100) / 100);
    b.path = (d, q) => b.raw('<path d="' + d + '" style="' + style(q || {}) + '"/>');
    b.rect = (x, y, w, h, q) => {
      q = q || {};
      b.raw('<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="' + (q.r || 0) + '" style="' + style(q) + '"/>');
    };
    b.circle = (x, y, r, q) => b.raw('<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '" style="' + style(q || {}) + '"/>');
    b.poly = (pts, q) => b.path('M' + pts.map(pt).join('L') + 'Z', q);
    b.trace = (pts, q) => b.path('M' + pts.map(pt).join('L'), Object.assign({ c: C.accent, w: 2.4 }, q || {}));
    b.area = (pts, q) => b.poly(pts, { fill: (q && q.c) || C.accent, c: 'none', w: 0, fop: q && q.op != null ? q.op : 0.1 });
    b.text = (x, y, s, q) => {
      q = q || {};
      const sz = q.sz || 14;
      const ssz = Math.max(sz * 0.78, Math.min(sz, 11.5));
      let body = '';
      let down = false;
      String(s).replace(/([^_]+)|_\{([^}]*)\}|_(.)/g, (m, a, sub1, sub2) => {
        if (a) {
          body += down ? '<tspan dy="-' + f1(sz * 0.28) + '">' + esc(a) + '</tspan>' : esc(a);
          down = false;
        } else {
          body += '<tspan dy="' + f1(sz * 0.28) + '" style="font-size:' + f1(ssz) + 'px">' + esc(sub1 || sub2) + '</tspan>';
          down = true;
        }
        return m;
      });
      const font = (q.it ? 'italic ' : '') + (q.b ? '600 ' : '') + sz + 'px ' + (q.mono ? 'var(--font-mono)' : 'var(--font-body)');
      b.raw('<text x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="' + ({ l: 'start', r: 'end', start: 'start', end: 'end' }[q.a] || 'middle') + '" style="font:' + font + ';fill:' + (q.c || C.ink) +
        (q.halo ? ';paint-order:stroke;stroke:' + C.bg + ';stroke-width:4px;stroke-linejoin:round' : '') + '">' + body + '</text>');
    };
    const geo = (x1, y1, x2, y2) => {
      const L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      return { L, ux, uy, nx: -uy, ny: ux, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
    };
    // leads from both ends up to a part of length len in the middle; returns the part's two ends
    const leads = (x1, y1, x2, y2, len, c) => {
      const g = geo(x1, y1, x2, y2);
      const s = Math.max(0, (g.L - len) / 2);
      const A = [x1 + g.ux * s, y1 + g.uy * s];
      const B = [x2 - g.ux * s, y2 - g.uy * s];
      if (s > 0) {
        b.line(x1, y1, A[0], A[1], { c });
        b.line(B[0], B[1], x2, y2, { c });
      }
      return { g, A, B };
    };
    b.cap = (x1, y1, x2, y2, q) => {
      q = q || {};
      const { g, A, B } = leads(x1, y1, x2, y2, 8, q.lead);
      const c = q.c || C.ink;
      b.line(A[0] - g.nx * 12, A[1] - g.ny * 12, A[0] + g.nx * 12, A[1] + g.ny * 12, { c, w: 2.6 });
      b.line(B[0] - g.nx * 12, B[1] - g.ny * 12, B[0] + g.nx * 12, B[1] + g.ny * 12, { c, w: 2.6 });
    };
    b.diode = (x1, y1, x2, y2, q) => {
      q = q || {};
      const s = q.s || 10;
      const c = q.c || C.ink;
      const { g, A, B } = leads(x1, y1, x2, y2, s * 1.8, q.lead);
      b.poly([[A[0] + g.nx * s, A[1] + g.ny * s], [A[0] - g.nx * s, A[1] - g.ny * s], B], { fill: q.fill || C.bg, c, w: 2 });
      const e1 = [B[0] + g.nx * s, B[1] + g.ny * s];
      const e2 = [B[0] - g.nx * s, B[1] - g.ny * s];
      if (q.kind === 'zener') b.wire([[e1[0] - g.ux * 5, e1[1] - g.uy * 5], e1, e2, [e2[0] + g.ux * 5, e2[1] + g.uy * 5]], { c, w: 2.6 });
      else b.wire([e1, e2], { c, w: 2.8 });
      if (q.kind === 'led' || q.kind === 'photo') {
        // two small arrows beside the body: leaving it for an LED, arriving for a photodiode
        const sd = q.side || 1;
        const ex = g.nx * sd * 0.8 + g.ux * 0.6, ey = g.ny * sd * 0.8 + g.uy * 0.6;
        [-6, 5].forEach((t) => {
          const px = g.mx + g.nx * sd * (s + 4) + g.ux * t, py = g.my + g.ny * sd * (s + 4) + g.uy * t;
          if (q.kind === 'led') b.arrow(px, py, px + ex * 15, py + ey * 15, { c: q.glow || c, w: 1.8, head: 6.5 });
          else b.arrow(px + ex * 15, py + ey * 15, px, py, { c: q.glow || c, w: 1.8, head: 6.5 });
        });
      }
    };
    b.npn = (x, y, q) => {
      q = q || {};
      const s = q.s || 20, c = q.c || C.ink, ld = q.lead == null ? 12 : q.lead;
      const bx = x - s * 0.3, cx = x + s * 0.45;
      b.circle(x, y, s, { fill: C.bg, c: C.line, w: 1.5 });
      b.line(x - s - ld, y, bx, y);
      b.wire([[bx, y - s * 0.55], [bx, y + s * 0.55]], { c, w: 4 });
      b.wire([[bx, y - s * 0.2], [cx, y - s * 0.68], [cx, y - s - ld]]);
      b.line(cx, y + s * 0.68, cx, y + s + ld);
      b.arrow(bx, y + s * 0.2, cx, y + s * 0.68, { c, w: 2, head: 8 });
      return { b: [x - s - ld, y], c: [cx, y - s - ld], e: [cx, y + s + ld] };
    };
    b.cur = (x1, y1, x2, y2, q) => b.arrow(x1, y1, x2, y2, Object.assign({ c: C.analog, w: 2, head: 8 }, q || {}));
    b.mark = (x, y, q) => b.circle(x, y, (q && q.r) || 5, { fill: (q && q.c) || C.accent, c: C.bg, w: 1.5 });
    b.ring = (x, y, q) => b.circle(x, y, (q && q.r) || 4.5, { fill: C.bg, c: (q && q.c) || C.accent, w: 2 });
    b.dim = (x1, y1, x2, y2, label, q) => {
      q = q || {};
      const c = q.c || C.muted;
      b.arrow(x1, y1, x2, y2, { c, w: q.w || 1.4, head: q.head || 6, both: true });
      if (label == null) return;
      const g = geo(x1, y1, x2, y2);
      const off = q.off == null ? 9 : q.off;
      if (Math.abs(g.ux) > Math.abs(g.uy)) b.text(g.mx, g.my - off + (off < 0 ? 9 : 0), label, { sz: q.sz || 12, c: q.tc || c, b: q.b, halo: q.halo });
      else b.text(g.mx + off, g.my + 4, label, { sz: q.sz || 12, c: q.tc || c, a: off < 0 ? 'r' : 'l', b: q.b, halo: q.halo });
    };
    b.lines = (x, y, list, q) => {
      const lh = (q && q.lh) || 16;
      list.forEach((t, i) => b.text(x, y + i * lh, t, q));
    };
    b.vtext = (x, y, t, q) => {
      q = q || {};
      b.raw('<text x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="middle" transform="rotate(-90 ' + f1(x) + ' ' + f1(y) + ')" style="font:' + (q.b ? '600 ' : '') + (q.sz || 12) + 'px var(--font-body);fill:' + (q.c || C.muted) + '">' + esc(t) + '</text>');
    };
    b.strip = (x, y, w, h, title, sc, q) => {
      q = q || {};
      b.rect(x, y, w, h, { c: C.line, w: 1.2, r: 6, fill: C.panel });
      if (title) b.text(x, y - 8, title, { a: 'l', b: 1, sz: 13, c: q.c || C.ink });
      const Y = (v) => y + h * (1 - (v - sc.lo) / (sc.hi - sc.lo));
      (sc.ticks || []).forEach(([v, lab, dash]) => {
        b.line(x, Y(v), x + w, Y(v), { c: dash ? C.muted : C.grid, w: 1, dash: dash ? '4 4' : null });
        if (lab) b.text(x - 8, Y(v) + 4, lab, { a: 'r', sz: 12, c: C.muted });
      });
      return { x, y, w, h, lo: sc.lo, hi: sc.hi, X: (u) => x + u * w, Y };
    };
    b.wave = (r, fn, q) => {
      q = Object.assign({ lo: r.lo, hi: r.hi }, q || {});
      const n = q.n || 240;
      const u0 = q.u0 || 0, u1 = q.u1 == null ? 1 : q.u1;
      const X = (u) => r.x + u * r.w;
      const Y = (v) => r.y + r.h - ((v - q.lo) / (q.hi - q.lo)) * r.h;
      const pts = [];
      for (let k = 0; k <= n; k++) {
        const u = u0 + ((u1 - u0) * k) / n;
        let v = fn(u);
        if (q.clip !== false) v = Math.max(q.lo, Math.min(q.hi, v));
        pts.push([X(u), Y(v)]);
      }
      b.trace(pts, { c: q.c || C.accent, w: q.w || 2.4, dash: q.dash });
      return { X, Y };
    };
    b.named = (x, y, name, value, q) => {
      q = q || {};
      const c = q.c || C.ink;
      if (value && q.a === 'l') {
        b.text(x, y, name, { a: 'l', b: 1, sz: 13.5, c });
        b.text(x, y + 16, value, { a: 'l', sz: 12.5, c: q.c || C.muted });
      } else if (value && q.a === 'r') {
        b.text(x, y, name, { a: 'r', b: 1, sz: 13.5, c });
        b.text(x, y + 16, value, { a: 'r', sz: 12.5, c: q.c || C.muted });
      } else if (value) {
        b.text(x - 3, y, name, { a: 'r', b: 1, sz: 13.5, c });
        b.text(x + 3, y, value, { a: 'l', sz: 12.5, c: q.c || C.muted });
      } else b.text(x, y, name, { b: 1, sz: 13.5, c, a: q.a });
    };
    b.drop = (x, y, dy) => {
      b.line(x, y, x, y + (dy || 0));
      b.gnd(x, y + (dy || 0));
    };
    b.input = (x, y, label, q) => {
      q = q || {};
      const c = q.c || C.analog;
      b.term(x, y, { c });
      if (label == null) return;
      if (q.above) b.text(x, y - 12, label, { b: 1, sz: q.sz || 14, c });
      else b.text(x - 10, y + 5, label, { a: 'r', b: 1, sz: q.sz || 14, c });
    };
    b.stage = (x, y, o) => {
      o = o || {};
      const h = o.h || 84;
      const A = b.opamp(x, y, { h, label: o.label });
      const xn = x - 30, xl = xn - (o.lenI || 92), xo = A.out[0] + 30, yT = y - h / 2 - 30;
      const yM = A.inv[1], yP = A.non[1];
      if (o.inp === 'cap') b.cap(xl, yM, xn, yM, { c: o.cIn });
      else if (o.inp !== 'none') b.res(xl, yM, xn, yM, { c: o.cIn });
      b.line(xn, yM, x, yM);
      if (o.fb !== 'none') {
        b.dot(xn, yM);
        b.line(xn, yM, xn, yT);
        if (o.fb === 'cap') b.cap(xn, yT, xo, yT, { c: o.cFb });
        else b.res(xn, yT, xo, yT, { c: o.cFb });
        b.line(xo, yT, xo, y);
        b.dot(xo, y);
      }
      b.line(A.out[0], y, xo, y);
      if (!o.noGnd) {
        b.wire([[x, yP], [x - 18, yP], [x - 18, yP + 16]]);
        b.gnd(x - 18, yP + 16);
      }
      return { A, xn, xl, xo, yT, yM, yP, y, x };
    };
    b.outTerm = (g, label, len, q) => {
      const xe = g.xo + (len || 34);
      b.line(g.xo, g.y, xe, g.y, { c: C.accent });
      b.term(xe, g.y, { c: C.accent });
      if (label) {
        if (q && q.below) b.text(xe, g.y + 22, label, { b: 1, c: C.accent, sz: (q && q.sz) || 14 });
        else b.text(xe + 10, g.y + 5, label, { a: 'l', b: 1, c: C.accent, sz: (q && q.sz) || 14 });
      }
      return xe;
    };
    return b;
  };
  /** Triangle wave of unit peak: +1 at phase 0.25, −1 at 0.75 (phase in cycles, starting at 0 going up). */
  K.tri = (ph) => {
    const p = ((ph % 1) + 1) % 1;
    return p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4;
  };
  /** Square wave of unit peak: +1 in the first half of each cycle. */
  K.sq = (ph) => ((((ph % 1) + 1) % 1) < 0.5 ? 1 : -1);

  /* ------------------------------------------------------------------ glossary links */
  /** [[term|label]] when the term exists at load time, plain label otherwise. */
  K.gl = (term, label) => (EL.registry.glossary[String(term).toLowerCase()] ? '[[' + term + (label ? '|' + label : '') + ']]' : label || term);
})();
