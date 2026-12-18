/* Data conversion & measurement — helpers shared by the sims and lessons of this area.
 * Exposed as EL.convKit. Builds on EL.acKit (panels, tags, colors) and EL.ac2Svg (SVG figure pieces).
 * Everything that draws reads EL.theme() at draw time, so light and dark both work.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = EL.acKit;
  const U = EL.util;
  const K = (EL.convKit = {});

  K.alpha = A.alpha;
  K.panel = A.panel;
  K.tag = A.tag;
  K.dashed = A.dashed;
  K.clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------------------------------------------------------------- numbers and codes */
  /** Bits of `code`, most significant first: bits(10, 4) → [1, 0, 1, 0]. */
  K.bits = (code, n) => Array.from({ length: n }, (_, k) => (code >> (n - 1 - k)) & 1);
  /** Binary string with leading zeros: bin(5, 4) → '0101'. */
  K.bin = (code, n) => (code >>> 0).toString(2).padStart(n, '0').slice(-n);
  /** Binary-reflected Gray code of a number, and back. */
  K.gray = (b) => b ^ (b >> 1);
  K.ungray = (g) => {
    let b = 0;
    for (; g; g >>= 1) b ^= g;
    return b;
  };
  /** Voltage with a fixed number of decimals and a real minus sign. */
  K.v = (v, d, unit) => {
    const x = Math.abs(v) < 0.5 * Math.pow(10, -(d == null ? 3 : d)) ? 0 : v;
    return x.toFixed(d == null ? 3 : d).replace('-', '−') + (unit === '' ? '' : ' ' + (unit || 'V'));
  };
  /** Number to n significant figures with a real minus sign. */
  K.num = (v, n) => (Math.abs(v) < 1e-12 ? '0' : U.sig(v, n || 3).replace('-', '−'));

  /* ---------------------------------------------------------------- drawing pieces */
  /**
   * A row of bit boxes, MSB on the left.
   * states: array of 1 | 0 | 'try' | null (undecided). o: {w, h, gap, labels:true, weights:false, size, n}
   * Returns the box rectangles [{x, y, w, h, k}] (k = bit index from the MSB) for hit-testing.
   */
  K.bitRow = function (g, x, y, states, o) {
    o = o || {};
    const T = EL.theme();
    const w = o.w || 30, h = o.h || 30, gap = o.gap == null ? 6 : o.gap;
    const n = states.length;
    const rects = [];
    states.forEach((s, k) => {
      const bx = x + k * (w + gap);
      g.save();
      D.roundRect(g, bx, y, w, h, 5);
      const on = s === 1;
      const tr = s === 'try';
      g.fillStyle = tr ? K.alpha(T.warn, T.dark ? 0.35 : 0.22) : on ? K.alpha(T.high, T.dark ? 0.32 : 0.2) : s === 0 ? K.alpha(T.low, 0.18) : K.alpha(T.muted, 0.08);
      g.fill();
      g.strokeStyle = tr ? T.warn : on ? T.high : s === 0 ? T.low : T.line;
      g.lineWidth = tr || on ? 2 : 1.2;
      if (s == null) g.setLineDash([4, 3]);
      g.stroke();
      g.restore();
      const txt = s == null ? '?' : tr ? '1' : String(s);
      D.label(g, txt, bx + w / 2, y + h / 2 + 1, { align: 'center', size: o.size || 16, bold: true, mono: true, color: s == null ? T.muted : tr ? T.warn : on ? T.high : T.muted });
      if (o.labels !== false) D.label(g, 'b_{' + (n - 1 - k) + '}', bx + w / 2, y - 9, { align: 'center', size: 11, color: T.muted });
      if (o.weights) D.label(g, String(o.weights[k]), bx + w / 2, y + h + 10, { align: 'center', size: 10.5, mono: true, color: T.muted });
      rects.push({ x: bx, y, w, h, k });
    });
    return rects;
  };

  /** A labeled block (rounded box) for block diagrams on a canvas. */
  K.block = function (g, x, y, w, h, text, o) {
    o = o || {};
    const T = EL.theme();
    g.save();
    D.roundRect(g, x, y, w, h, 6);
    g.fillStyle = o.fill || K.alpha(T.panel, 0.95);
    g.fill();
    g.strokeStyle = o.color || T.ink;
    g.lineWidth = o.width || 1.6;
    g.stroke();
    g.restore();
    const lines = String(text).split('\n');
    lines.forEach((ln, i) => D.label(g, ln, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * (o.size || 12) * 1.15, { align: 'center', size: o.size || 12, bold: o.bold !== false, color: o.textColor || T.ink }));
  };

  /** Single-pole double-throw switch: common at (x, y), contacts down-left (0) and down-right (1). pos 0/1.
   * For the multimeter each throw is a switch from the common to its contact: o.i is the current flowing
   * from the common into the closed contact, o.vOpen the common's potential above the open contact. */
  K.spdt = function (g, x, y, pos, o) {
    o = o || {};
    const T = EL.theme();
    const dx = o.dx || 12, dy = o.dy || 18;
    const c0 = [x - dx, y + dy], c1 = [x + dx, y + dy];
    [c0, c1].forEach((c, k) => {
      const on = !!pos === !!k;
      D.meterPart(g, 'switch', x, y, c[0], c[1], { closed: on, i: on ? o.i : 0, v: on ? 0 : o.vOpen });
    });
    g.save();
    g.strokeStyle = o.color || T.wire;
    g.lineWidth = 2.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    const tgt = pos ? c1 : c0;
    // the blade stops just short of the contact so the contact circle shows
    g.lineTo(x + (tgt[0] - x) * 0.92, y + (tgt[1] - y) * 0.92);
    g.stroke();
    g.fillStyle = T.simBg;
    g.lineWidth = 1.6;
    [[x, y], c0, c1].forEach(([px, py]) => {
      g.beginPath();
      g.arc(px, py, 2.8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    });
    g.restore();
    return { c0, c1 };
  };

  /** A horizontal threshold / level line with a tag at the right end. */
  K.level = function (g, x1, x2, y, color, text, o) {
    o = o || {};
    K.dashed(g, x1, y, x2, y, color, o.dash || [5, 4], o.width || 1.3);
    if (text) K.tag(g, text, o.left ? x1 + 4 : x2 - 4, y - (o.below ? -10 : 10), { align: o.left ? 'left' : 'right', size: o.size || 10.5, color, bold: true, mono: o.mono !== false });
  };

  /** Clipped drawing inside a rectangle. */
  K.clip = function (g, r, fn) {
    g.save();
    g.beginPath();
    g.rect(r.x, r.y, r.w, r.h);
    g.clip();
    fn();
    g.restore();
  };

  /** Is point p inside rectangle r (with a margin)? */
  K.hit = (p, r, m) => r && p.x >= r.x - (m || 0) && p.x <= r.x + r.w + (m || 0) && p.y >= r.y - (m || 0) && p.y <= r.y + r.h + (m || 0);

  /* ---------------------------------------------------------------- sensor models */
  /** NTC thermistor, β model: resistance (Ω) at T (°C). Defaults: 10 kΩ at 25 °C, β = 3950 K. */
  K.ntc = (T, R25, beta) => (R25 || 10000) * Math.exp((beta || 3950) * (1 / (T + 273.15) - 1 / 298.15));
  /** Platinum RTD (Callendar–Van Dusen, IEC 60751 coefficients): resistance (Ω) at T (°C). R0 default 100 Ω. */
  K.pt = (T, R0) => {
    const r0 = R0 || 100;
    const a = 3.9083e-3, b = -5.775e-7, c = -4.183e-12;
    return r0 * (1 + a * T + b * T * T + (T < 0 ? c * (T - 100) * T * T * T : 0));
  };
  /** Type K thermocouple EMF (mV) with the reference junction at 0 °C: the ITS-90 reference function
   * (NIST Monograph 175), which reproduces the standard table to the last printed digit. */
  const TK_NEG = [0, 3.9450128025e-2, 2.3622373598e-5, -3.2858906784e-7, -4.9904828777e-9, -6.7509059173e-11, -5.7410327428e-13, -3.1088872894e-15, -1.0451609365e-17, -1.9889266878e-20, -1.6322697486e-23];
  const TK_POS = [-1.7600413686e-2, 3.8921204975e-2, 1.8558770032e-5, -9.9457592874e-8, 3.1840945719e-10, -5.6072844889e-13, 5.6075059059e-16, -3.2020720003e-19, 9.7151147152e-23, -1.2104721275e-26];
  const horner = (c, t) => c.reduceRight((acc, k) => acc * t + k, 0);
  K.typeK = function (T) {
    const t = K.clamp(T, -200, 1300);
    if (t < 0) return horner(TK_NEG, t);
    return horner(TK_POS, t) + 0.1185976 * Math.exp(-1.183432e-4 * (t - 126.9686) * (t - 126.9686));
  };
  /** Temperature (°C) that gives a type K EMF of mV (reference at 0 °C). */
  K.typeKinv = function (mv) {
    let lo = -200, hi = 1300;
    for (let k = 0; k < 60; k++) {
      const m = (lo + hi) / 2;
      if (K.typeK(m) < mv) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  };

  /* ---------------------------------------------------------------- SVG figure pieces */
  const S = EL.ac2Svg;
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const X = (K.svg = {});
  X.c = S.c;
  /** Op-amp triangle with − on top (unless flip); (x, y) = middle of the left edge. Returns pins. */
  X.opamp = (x, y, w, h, flip) => {
    w = w || 64;
    h = h || 60;
    const yM = flip ? y + h / 4 : y - h / 4, yP = flip ? y - h / 4 : y + h / 4;
    const s = '<path d="M' + f1(x) + ' ' + f1(y - h / 2) + ' L' + f1(x + w) + ' ' + f1(y) + ' L' + f1(x) + ' ' + f1(y + h / 2) + ' Z" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:2;stroke-linejoin:round"/>' +
      S.t(x + 10, yM + 5, '−', 'var(--c-neg)', 'middle', 16, 700) + S.t(x + 10, yP + 5, '+', 'var(--c-pos)', 'middle', 15, 700);
    return { svg: s, inM: [x, yM], inP: [x, yP], out: [x + w, y] };
  };
  /** Ground symbol whose lead starts at (x, y). */
  X.ground = (x, y) => S.line(x, y, x, y + 8) + S.line(x - 10, y + 8, x + 10, y + 8) + S.line(x - 6, y + 12.5, x + 6, y + 12.5) + S.line(x - 2.5, y + 17, x + 2.5, y + 17);
  /** A labeled block for block diagrams; text may contain '\n'. */
  X.block = (x, y, w, h, text, col, fill) => {
    const lines = String(text).split('\n');
    let s = S.rect(x, y, w, h, col || 'var(--c-ink)', fill || 'var(--c-panel)', 7, 1.6);
    lines.forEach((ln, i) => (s += S.t(x + w / 2, y + h / 2 + 4.5 + (i - (lines.length - 1) / 2) * 15, ln, 'var(--c-ink)', 'middle', 12.5, 600)));
    return s;
  };
  /** Terminal (open circle). */
  X.term = (x, y) => S.circle(x, y, 3.5, 'var(--c-wire)', 1.6, 'var(--c-sim-bg)');
  /** Little square wave / staircase / sine glyphs for block-diagram wires. */
  X.sine = (x, y, w, a, col) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) pts.push([x + (i / 24) * w, y - Math.sin((i / 24) * Math.PI * 2) * a]);
    return S.poly(pts, col || 'var(--c-analog)', 1.8);
  };
  X.stairs = (x, y, w, a, col) => {
    let d = 'M' + f1(x) + ' ' + f1(y);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const v = Math.round(Math.sin(((i + 0.5) / n) * Math.PI * 2) * 2) / 2;
      d += ' L' + f1(x + (i / n) * w) + ' ' + f1(y - v * a) + ' L' + f1(x + ((i + 1) / n) * w) + ' ' + f1(y - v * a);
    }
    return S.path(d, col || 'var(--c-digital)', 1.8);
  };
  X.bits = (x, y, txt, col) => S.t(x, y, txt, col || 'var(--c-digital)', 'middle', 12, 700).replace('font:700 12px var(--font-body)', 'font:700 12px var(--font-mono)');
})();
