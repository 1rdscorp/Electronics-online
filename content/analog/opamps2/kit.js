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
    // channel tags, top-left, one per labelled trace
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

  /** Blank out a rectangle with the stage colour (so a symbol can sit on a wire). */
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

  /* ------------------------------------------------------------------ glossary links */
  /** [[term|label]] when the term exists at load time, plain label otherwise. */
  K.gl = (term, label) => (EL.registry.glossary[String(term).toLowerCase()] ? '[[' + term + (label ? '|' + label : '') + ']]' : label || term);
})();
