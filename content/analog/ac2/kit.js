/* AC networks, resonance, filters and the oscilloscope — helpers shared by the sims of this area.
 * Exposed as EL.ac2Kit. Builds on EL.acKit (Stage 1) for colours, panels and value lists.
 * Complex numbers are plain objects {re, im}. Everything that draws reads EL.theme() at draw time.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = EL.acKit;
  const U = EL.util;
  const K = (EL.ac2Kit = {});
  const RAD = Math.PI / 180;

  /* ---------------------------------------------------------------- complex numbers */
  K.cx = (re, im) => ({ re: re || 0, im: im || 0 });
  K.add = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
  K.sub = (a, b) => ({ re: a.re - b.re, im: a.im - b.im });
  K.mul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
  K.div = (a, b) => {
    const d = b.re * b.re + b.im * b.im || 1e-300;
    return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
  };
  K.inv = (a) => K.div({ re: 1, im: 0 }, a);
  K.scale = (a, k) => ({ re: a.re * k, im: a.im * k });
  K.abs = (a) => Math.hypot(a.re, a.im);
  /** Angle in degrees, −180…180. */
  K.arg = (a) => Math.atan2(a.im, a.re) / RAD;
  K.polar = (m, deg) => ({ re: m * Math.cos(deg * RAD), im: m * Math.sin(deg * RAD) });
  /** Two impedances in parallel (product over sum). */
  K.par = (a, b) => K.div(K.mul(a, b), K.add(a, b));

  /** Number to n significant figures for display, with a real minus sign; tiny values become 0. */
  K.num = (v, n) => {
    if (!isFinite(v)) return v > 0 ? '∞' : '−∞';
    if (Math.abs(v) < 1e-12) return '0';
    return U.sig(v, n || 3).replace('-', '−');
  };
  /** Angle for display: one decimal place, real minus sign. */
  K.ang = (deg) => {
    const d = Math.abs(deg) < 0.05 ? 0 : deg;
    return (Math.round(d * 10) / 10).toFixed(1).replace('-', '−') + '°';
  };
  /** "40 + j20 Ω" — parts in engineering notation; a negligible part is dropped. */
  K.fmtRect = (z, unit) => {
    const m = K.abs(z);
    const tiny = m * 1e-6 + 1e-15;
    const u = unit || '';
    const f = (v) => U.fmt(Math.abs(v), u, { notation: 'engineering', digits: 3 });
    const re = Math.abs(z.re) > tiny ? z.re : 0;
    const im = Math.abs(z.im) > tiny ? z.im : 0;
    if (!im) return (re < 0 ? '−' : '') + f(re);
    const jp = 'j' + f(im);
    if (!re) return (im < 0 ? '−' : '') + jp;
    return (re < 0 ? '−' : '') + f(re) + (im < 0 ? ' − ' : ' + ') + jp;
  };
  /** "44.7 Ω ∠ 26.6°" */
  K.fmtPolar = (z, unit) => U.fmt(K.abs(z), unit || '', { notation: 'engineering', digits: 3 }) + ' ∠ ' + K.ang(K.arg(z));

  /* ---------------------------------------------------------------- value lists */
  /** Values of a 1-1.25-1.5-2-2.5-3-4-5-6-8 sequence between lo and hi — generator-style frequency steps. */
  K.seqR10 = function (lo, hi) {
    const out = [];
    for (let e = Math.floor(Math.log10(lo)) - 1; e <= Math.ceil(Math.log10(hi)) + 1; e++) {
      [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8].forEach((m) => {
        const v = Number((m * Math.pow(10, e)).toPrecision(4));
        if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
      });
    }
    return out;
  };
  K.seq125 = A.seq125;
  K.eseries = A.eseries;
  K.nearestIndex = A.nearestIndex;
  /** Value to print beside a stepped slider at position k: the list value, unless the sim was handed an
   *  in-between value (say 50 mH from a lesson) that still sits at this position — then that exact value. */
  K.listVal = (list, k, cur) => (cur > 0 && K.nearestIndex(list, cur) === k ? cur : list[k]);
  K.alpha = A.alpha;
  K.panel = A.panel;
  K.tag = A.tag;
  K.dashed = A.dashed;

  /** Short frequency label for log axes: 10, 100, 1k, 10k… */
  K.fLabel = function (f) {
    const s = U.fmt(f, 'Hz', { notation: 'engineering', digits: 3 });
    return s.replace(' Hz', '').replace(' ', '');
  };

  /**
   * Logarithmic frequency axis with a linear vertical axis.
   * o: {fmin, fmax, y:[y0, y1], ticksY, fmtY, yLabel, xLabel, minor (bool), labelsX (bool)}
   * Returns {X(f), Y(v), F(x)} mapping functions.
   */
  K.logAxes = function (g, r, o) {
    const T = EL.theme();
    const l0 = Math.log10(o.fmin);
    const l1 = Math.log10(o.fmax);
    const [y0, y1] = o.y;
    const X = (f) => r.x + ((Math.log10(Math.max(1e-30, f)) - l0) / (l1 - l0)) * r.w;
    const F = (x) => Math.pow(10, l0 + ((x - r.x) / r.w) * (l1 - l0));
    const Y = (v) => r.y + r.h - ((v - y0) / (y1 - y0)) * r.h;
    g.save();
    g.lineWidth = 1;
    // minor and decade lines
    for (let e = Math.floor(l0); e <= Math.ceil(l1); e++) {
      for (let m = 1; m <= 9; m++) {
        const f = m * Math.pow(10, e);
        if (f < o.fmin * 0.999 || f > o.fmax * 1.001) continue;
        if (m > 1 && o.minor === false) continue;
        const x = Math.round(X(f)) + 0.5;
        g.strokeStyle = m === 1 ? T.line : K.alpha(T.line, 0.55);
        g.beginPath();
        g.moveTo(x, r.y);
        g.lineTo(x, r.y + r.h);
        g.stroke();
      }
    }
    const ny = o.ticksY || 4;
    for (let j = 0; j <= ny; j++) {
      const yy = Math.round(r.y + (j * r.h) / ny) + 0.5;
      g.strokeStyle = T.grid === T.line ? K.alpha(T.line, 0.6) : T.line;
      g.globalAlpha = 0.7;
      g.beginPath();
      g.moveTo(r.x, yy);
      g.lineTo(r.x + r.w, yy);
      g.stroke();
      g.globalAlpha = 1;
    }
    g.strokeStyle = T.muted;
    g.lineWidth = 1.3;
    g.strokeRect(Math.round(r.x) + 0.5, Math.round(r.y) + 0.5, Math.round(r.w), Math.round(r.h));
    g.restore();
    if (o.labelsX !== false) {
      const decades = l1 - l0;
      for (let e = Math.floor(l0); e <= Math.ceil(l1); e++) {
        [1, 2, 5].forEach((m) => {
          const f = m * Math.pow(10, e);
          if (f < o.fmin * 0.999 || f > o.fmax * 1.001) return;
          if (m !== 1 && (decades > 2.6 || r.w / decades < 150)) return;
          D.label(g, K.fLabel(f), X(f), r.y + r.h + 11, { align: 'center', size: 10, color: T.muted, mono: true });
        });
      }
    }
    for (let j = 0; j <= ny; j++) {
      const v = y0 + ((y1 - y0) * j) / ny;
      D.label(g, o.fmtY ? o.fmtY(v) : U.sig(v, 3), r.x - 5, r.y + r.h - (j * r.h) / ny, { align: 'right', size: 10, color: T.muted, mono: true });
    }
    if (o.yLabel) D.label(g, o.yLabel, r.x, r.y - 9, { size: 11, bold: true, color: o.yColor || T.muted });
    if (o.xLabel) D.label(g, o.xLabel, r.x + r.w, r.y - 9, { align: 'right', size: 10.5, color: T.muted });
    return { X, Y, F };
  };

  /** A phasor arrow from (x0,y0) to (x1,y1); skipped when shorter than 2 px. */
  K.phasor = function (g, x0, y0, x1, y1, color, o) {
    o = o || {};
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 2) return;
    D.arrow(g, x0, y0, x1, y1, { color, width: o.width || 3, head: Math.min(o.head || 11, len * 0.6), dash: o.dash });
  };

  /**
   * Rotary knob (front-panel style). frac 0…1 maps to −135°…+135°.
   * o: {label, value, color, size}
   */
  K.knob = function (g, x, y, r, frac, o) {
    o = o || {};
    const T = EL.theme();
    g.save();
    // skirt with tick marks
    g.strokeStyle = K.alpha(T.muted, 0.7);
    g.lineWidth = 1;
    for (let k = 0; k <= 10; k++) {
      const a = (-135 + k * 27 - 90) * RAD;
      g.beginPath();
      g.moveTo(x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3));
      g.lineTo(x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6));
      g.stroke();
    }
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    gr.addColorStop(0, T.dark ? '#5b667e' : '#ffffff');
    gr.addColorStop(1, T.dark ? '#262f44' : '#b9c1cf');
    g.fillStyle = gr;
    g.strokeStyle = T.dark ? '#0b0f19' : '#7c8597';
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    const a = (-135 + Math.max(0, Math.min(1, frac)) * 270 - 90) * RAD;
    g.strokeStyle = o.color || T.accent;
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r * 0.25, y + Math.sin(a) * r * 0.25);
    g.lineTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85);
    g.stroke();
    g.restore();
    if (o.label) D.label(g, o.label, x, y - r - 13, { align: 'center', size: o.size || 9.5, bold: true, color: T.muted });
    if (o.value) D.label(g, o.value, x, y + r + 12, { align: 'center', size: o.size || 9.5, mono: true, color: o.valueColor || T.ink });
  };

  /** Front-panel push button; on = lit. Returns its rectangle. */
  K.button = function (g, x, y, w, h, text, on, o) {
    o = o || {};
    const T = EL.theme();
    g.save();
    D.roundRect(g, x, y, w, h, 5);
    g.fillStyle = on ? K.alpha(o.color || T.accent, T.dark ? 0.45 : 0.22) : T.dark ? '#1e2638' : '#e9edf3';
    g.fill();
    g.strokeStyle = on ? o.color || T.accent : T.dark ? '#3a4560' : '#a5aebe';
    g.lineWidth = on ? 1.6 : 1;
    g.stroke();
    g.restore();
    D.label(g, text, x + w / 2, y + h / 2 + 0.5, { align: 'center', size: o.size || 9.5, bold: true, color: on ? T.ink : T.muted, mono: !!o.mono });
    return { x, y, w, h };
  };

  /** Is point p inside rectangle r (with a margin)? */
  K.hit = (p, r, m) => r && p.x >= r.x - (m || 0) && p.x <= r.x + r.w + (m || 0) && p.y >= r.y - (m || 0) && p.y <= r.y + r.h + (m || 0);

  /** Slider position (0…N) for a log-spaced frequency between fmin and fmax, and back. */
  K.logPos = (f, fmin, fmax, N) => Math.round((Math.log10(f / fmin) / Math.log10(fmax / fmin)) * N);
  K.logVal = (p, fmin, fmax, N) => Number((fmin * Math.pow(fmax / fmin, p / N)).toPrecision(4));

  /** Electric field lines between two capacitor plates (vertical plates at x1 and x2), strength −1…1. */
  K.efield = function (g, x1, x2, yTop, yBot, k) {
    const T = EL.theme();
    const n = Math.round(Math.abs(k) * 6);
    if (!n) return;
    g.save();
    for (let i = 0; i < n; i++) {
      const y = yTop + ((i + 0.5) / n) * (yBot - yTop);
      const from = k > 0 ? x1 : x2;
      const to = k > 0 ? x2 : x1;
      D.arrow(g, from + Math.sign(to - from) * 2, y, to - Math.sign(to - from) * 2, y, { color: K.alpha(T.good, 0.4 + 0.5 * Math.abs(k)), width: 1.3, head: 5 });
    }
    g.restore();
  };

  /** Magnetic field loops around a coil centred at (cx, cy); strength −1…1 sets size/opacity, sign sets arrow direction. */
  K.bfield = function (g, cx, cy, w, h, k) {
    const T = EL.theme();
    const a = Math.abs(k);
    if (a < 0.03) return;
    g.save();
    for (let i = 1; i <= 3; i++) {
      const s = (0.55 + i * 0.32) * (0.5 + 0.5 * a);
      g.strokeStyle = K.alpha(T.field, (0.75 - i * 0.18) * Math.min(1, a * 1.3));
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(cx, cy, (w / 2) * s + 6, (h / 2) * s + 4, 0, 0, Math.PI * 2);
      g.stroke();
      // a small arrowhead on the top of each loop shows the field direction
      const ax = cx;
      const ay = cy - ((h / 2) * s + 4);
      const d = k > 0 ? 1 : -1;
      g.fillStyle = g.strokeStyle;
      g.beginPath();
      g.moveTo(ax + 5 * d, ay);
      g.lineTo(ax - 3 * d, ay - 4);
      g.lineTo(ax - 3 * d, ay + 4);
      g.closePath();
      g.fill();
    }
    g.restore();
  };

  /* ---------------------------------------------------------------- SVG figures for the lessons */
  /** Small string builders for theme-aware inline SVG (colours are CSS variables). */
  const S = (EL.ac2Svg = {});
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  S.c = { ink: 'var(--c-ink)', muted: 'var(--c-muted)', line: 'var(--c-line)', analog: 'var(--c-analog)', accent: 'var(--c-accent)', field: 'var(--c-field)', good: 'var(--c-good)', warn: 'var(--c-warn)', bad: 'var(--c-bad)', wire: 'var(--c-wire)' };
  /** Text; s may contain <tspan> markup made by S.sub(). */
  S.t = (x, y, s, col, anchor, size, weight) =>
    '<text x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="' + (anchor || 'middle') + '" style="font:' + (weight || 600) + ' ' + (size || 14) + 'px var(--font-body);fill:' + (col || S.c.ink) + '">' + s + '</text>';
  /** Symbol with a subscript, e.g. S.sub('V', 'L') → V with a lowered L; rest follows on the baseline. */
  S.sub = (main, sub, rest) => main + '<tspan dy="4" style="font-size:0.78em">' + sub + '</tspan><tspan dy="-4">' + (rest || '​') + '</tspan>';
  S.line = (x1, y1, x2, y2, col, w, dash) =>
    '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" style="stroke:' + (col || S.c.wire) + ';stroke-width:' + (w || 2) + (dash ? ';stroke-dasharray:' + dash : '') + ';stroke-linecap:round"/>';
  S.path = (d, col, w, fill, dash) =>
    '<path d="' + d + '" style="fill:' + (fill || 'none') + ';stroke:' + (col || S.c.wire) + ';stroke-width:' + (w || 2) + (dash ? ';stroke-dasharray:' + dash : '') + ';stroke-linejoin:round;stroke-linecap:round"/>';
  S.circle = (x, y, r, col, w, fill) => '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '" style="fill:' + (fill || 'none') + ';stroke:' + (col || S.c.wire) + ';stroke-width:' + (w || 2) + '"/>';
  S.dot = (x, y, col, r) => '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + (r || 3.5) + '" style="fill:' + (col || S.c.wire) + '"/>';
  S.rect = (x, y, w, h, col, fill, rx, sw) => '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="' + (rx || 0) + '" style="fill:' + (fill || 'none') + ';stroke:' + (col || 'none') + ';stroke-width:' + (sw || 1.4) + '"/>';
  /** Arrow from (x1,y1) to (x2,y2) with a filled head. */
  S.arrow = (x1, y1, x2, y2, col, w, head) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const hl = head || 11;
    const bx = x2 - Math.cos(a) * hl, by = y2 - Math.sin(a) * hl;
    const px = Math.sin(a) * hl * 0.42, py = -Math.cos(a) * hl * 0.42;
    return S.line(x1, y1, bx, by, col, w || 2.4) + '<path d="M' + f1(x2) + ' ' + f1(y2) + ' L' + f1(bx + px) + ' ' + f1(by + py) + ' L' + f1(bx - px) + ' ' + f1(by - py) + ' Z" style="fill:' + (col || S.c.ink) + '"/>';
  };
  /** Resistor zigzag between two points on a horizontal or vertical line. */
  S.res = (x1, y1, x2, y2, col) => {
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const body = Math.min(46, L * 0.7), lead = (L - body) / 2, amp = 7;
    let d = 'M' + f1(x1) + ' ' + f1(y1) + ' L' + f1(x1 + ux * lead) + ' ' + f1(y1 + uy * lead);
    for (let i = 1; i <= 6; i++) {
      const s = lead + (body * (i - 0.5)) / 6, sg = i % 2 ? 1 : -1;
      d += ' L' + f1(x1 + ux * s - uy * amp * sg) + ' ' + f1(y1 + uy * s + ux * amp * sg);
    }
    d += ' L' + f1(x1 + ux * (lead + body)) + ' ' + f1(y1 + uy * (lead + body)) + ' L' + f1(x2) + ' ' + f1(y2);
    return S.path(d, col || S.c.analog, 2.2);
  };
  /** Inductor (four bumps) between two points. */
  S.ind = (x1, y1, x2, y2, col) => {
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const body = Math.min(48, L * 0.72), lead = (L - body) / 2, r = body / 8;
    const sx = x1 + ux * lead, sy = y1 + uy * lead;
    let d = 'M' + f1(x1) + ' ' + f1(y1) + ' L' + f1(sx) + ' ' + f1(sy);
    // bumps bulge to the left of the direction of travel (up for left-to-right)
    for (let i = 1; i <= 4; i++) d += ' A' + f1(r) + ' ' + f1(r) + ' 0 0 1 ' + f1(sx + ux * 2 * r * i) + ' ' + f1(sy + uy * 2 * r * i);
    d += ' L' + f1(x2) + ' ' + f1(y2);
    return S.path(d, col || S.c.field, 2.2);
  };
  /** Capacitor plates across the line between two points. */
  S.cap = (x1, y1, x2, y2, col) => {
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const gap = 5, half = 12, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const ax = mx - ux * gap, ay = my - uy * gap, bx = mx + ux * gap, by = my + uy * gap;
    return S.line(x1, y1, ax, ay, S.c.wire, 2) + S.line(bx, by, x2, y2, S.c.wire, 2) +
      S.line(ax - uy * half, ay + ux * half, ax + uy * half, ay - ux * half, col || S.c.good, 3) +
      S.line(bx - uy * half, by + ux * half, bx + uy * half, by - ux * half, col || S.c.good, 3);
  };
  /** AC source: circle with a sine inside. */
  S.ac = (x, y, r) => S.circle(x, y, r || 15, S.c.wire, 2, 'var(--c-sim-bg)') + S.path('M' + f1(x - 8) + ' ' + f1(y) + ' q4 -9 8 0 t8 0', S.c.ink, 1.8);
  /** Wrap in an <svg> element. */
  S.svg = (w, h, label, body, width) => '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + (width || w) + '" role="img" aria-label="' + label + '">' + body + '</svg>';
  /** Polyline from a sampled function; pts = [[x,y],...]. */
  S.poly = (pts, col, w, dash) => S.path('M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L'), col, w, null, dash);
})();
