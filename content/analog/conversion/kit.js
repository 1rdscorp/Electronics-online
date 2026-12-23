/* Data conversion & measurement — helpers shared by the sims and lessons of this area.
 * Exposed as EL.convKit. Builds on EL.acKit (panels, tags, colors) and, for the lesson figures, on EL.dcFigs.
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

  /* ---------------------------------------------------------------- lesson figures */
  /**
   * K.fig(width, height, ariaLabel) -> the builder of EL.dcFigs (content/analog/dc/figs.js: wire, line, res, bat,
   * isrc, acsrc, meter, dot, term, gnd, opamp, text, arrow, flow, box, panel, plot, raw, svg) with the parts this
   * folder needs, so that its figures look like those of the DC, semiconductor and logic lessons. One unit is one
   * pixel at the natural width; every color is a CSS variable.
   *   b.path(d, q), b.rect(x, y, w, h, q), b.circle(x, y, r, q), b.poly(points, q)
   *                                   q: {c stroke ('none' for none), w, fill, dash, op, fop, r (corner)}
   *   b.trace(points, q)              a curve through [x, y] points (accent, 2.4 px unless q says otherwise)
   *   b.cap(x1, y1, x2, y2, q)        capacitor between two points
   *   b.diode(x1, y1, x2, y2, q)      diode, anode -> cathode; q.photo adds two light arrows on side q.side (±1)
   *   b.spdt(common, c0, c1, pos, q)  changeover switch: blade from the common to contact c0 (pos 0) or c1 (pos 1)
   *   b.sw(x1, y1, x2, y2, q)         on/off switch between two points (q.open)
   *   b.block(x, y, w, h, title, sub, q)   a stage of a block diagram (q.c border color)
   *   b.dim(x1, y1, x2, y2, label, q) a dimension line with arrowheads at both ends and a label
   *   b.cells(x, y, texts, q)         a row of boxes (bits): q {w, h, gap, on: [index...], c, sz}; returns centers
   *   b.digi(x, y, levels, dx, h, q)  a digital waveform: one level (0 or 1) every dx, y is the low line
   *   b.treads(P, ys, q)              a staircase on plot P: tread k is centered on x = k (q.x0 shifts the first)
   *   b.vtext(x, y, s, q)             plain text turned to read upward, centered on (x, y): a y-axis title
   *   b.tag(x, y, s, q)               text on a small background patch, for labels that sit on top of lines
   */
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  K.fig = function (W, H, aria) {
    const b = EL.dcFigs.start(W, H, aria);
    const FC = b.C;
    const style = (q, dflt) =>
      'fill:' + (q.fill || 'none') + ';stroke:' + (q.c || dflt || FC.ink) + ';stroke-width:' + (q.w == null ? 2 : q.w) +
      ';stroke-linejoin:round;stroke-linecap:' + (q.cap || 'round') + (q.dash ? ';stroke-dasharray:' + q.dash : '') +
      (q.op != null ? ';opacity:' + q.op : '') + (q.fop != null ? ';fill-opacity:' + q.fop : '');
    const pt = (p) => f1(p[0]) + ',' + f1(p[1]);
    b.path = (d, q) => b.raw('<path d="' + d + '" style="' + style(q || {}) + '"/>');
    b.rect = (x, y, w, h, q) => {
      q = q || {};
      b.raw('<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="' + (q.r || 0) + '" style="' + style(q) + '"/>');
    };
    b.circle = (x, y, r, q) => b.raw('<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '" style="' + style(q || {}) + '"/>');
    b.poly = (pts, q) => b.path('M' + pts.map(pt).join('L') + 'Z', q);
    b.trace = (pts, q) => b.path('M' + pts.map(pt).join('L'), Object.assign({ c: FC.accent, w: 2.4 }, q || {}));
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
      const c = q.c || FC.ink;
      b.line(A[0] - g.nx * 12, A[1] - g.ny * 12, A[0] + g.nx * 12, A[1] + g.ny * 12, { c, w: 2.6 });
      b.line(B[0] - g.nx * 12, B[1] - g.ny * 12, B[0] + g.nx * 12, B[1] + g.ny * 12, { c, w: 2.6 });
    };
    b.diode = (x1, y1, x2, y2, q) => {
      q = q || {};
      const s = q.s || 10;
      const c = q.c || FC.ink;
      const { g, A, B } = leads(x1, y1, x2, y2, s * 1.8, q.lead);
      b.poly([[A[0] + g.nx * s, A[1] + g.ny * s], [A[0] - g.nx * s, A[1] - g.ny * s], B], { fill: q.fill || FC.bg, c, w: 2 });
      b.wire([[B[0] + g.nx * s, B[1] + g.ny * s], [B[0] - g.nx * s, B[1] - g.ny * s]], { c, w: 2.8 });
      if (q.photo) {
        const sd = q.side || 1;
        // two light arrows arriving at the body from the chosen side
        [-5, 6].forEach((t) => {
          const ex = g.mx + g.ux * t + g.nx * sd * (s + 4), ey = g.my + g.uy * t + g.ny * sd * (s + 4);
          b.arrow(ex + g.nx * sd * 20 - g.ux * 9, ey + g.ny * sd * 20 - g.uy * 9, ex, ey, { c: q.glow || FC.warn, w: 1.8, head: 6.5 });
        });
      }
    };
    b.spdt = (cm, c0, c1, pos, q) => {
      q = q || {};
      const c = q.c || FC.ink;
      const tg = pos ? c1 : c0;
      b.line(cm[0], cm[1], cm[0] + (tg[0] - cm[0]) * 0.9, cm[1] + (tg[1] - cm[1]) * 0.9, { c: q.blade || c, w: 2.6 });
      [cm, c0, c1].forEach((p) => b.circle(p[0], p[1], 3.2, { c, w: 1.8, fill: FC.bg }));
    };
    b.sw = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || FC.ink;
      const { g, A, B } = leads(x1, y1, x2, y2, q.len || 30, q.lead);
      if (q.open) b.line(A[0], A[1], B[0] - g.ux * 4 + g.nx * -12, B[1] - g.uy * 4 + g.ny * -12, { c, w: 2.6 });
      else b.line(A[0], A[1], B[0], B[1], { c, w: 2.6 });
      b.circle(A[0], A[1], 3.2, { c, w: 1.8, fill: FC.bg });
      b.circle(B[0], B[1], 3.2, { c, w: 1.8, fill: FC.bg });
    };
    b.block = (x, y, w, h, title, sub, q) => {
      q = q || {};
      b.rect(x, y, w, h, { c: q.c || FC.ink, fill: q.fill || FC.panel, r: 8, w: q.w || 2 });
      const lines = String(title).split('\n');
      const subs = sub ? String(sub).split('\n') : [];
      const lh = 16, total = lines.length * lh + subs.length * 15;
      let ty = y + h / 2 - total / 2 + 12;
      lines.forEach((ln) => {
        b.text(x + w / 2, ty, ln, { sz: q.sz || 13.5, b: 1, c: q.tc || FC.ink });
        ty += lh;
      });
      subs.forEach((ln) => {
        b.text(x + w / 2, ty, ln, { sz: 12, c: FC.muted });
        ty += 15;
      });
    };
    b.dim = (x1, y1, x2, y2, label, q) => {
      q = q || {};
      const c = q.c || FC.muted;
      b.arrow(x1, y1, x2, y2, { c, w: q.w || 1.4, head: q.head || 6, both: true });
      if (label == null) return;
      const g = geo(x1, y1, x2, y2);
      const off = q.off == null ? 9 : q.off;
      if (Math.abs(g.ux) > Math.abs(g.uy)) b.text(g.mx, g.my - off + (off < 0 ? 9 : 0), label, { sz: q.sz || 12, c: q.tc || c, b: q.b });
      else b.text(g.mx + off, g.my + 4, label, { sz: q.sz || 12, c: q.tc || c, a: off < 0 ? 'r' : 'l', b: q.b });
    };
    b.cells = (x, y, texts, q) => {
      q = q || {};
      const w = q.w || 34, h = q.h || 32, gap = q.gap == null ? 4 : q.gap;
      const on = q.on || [];
      return texts.map((t, i) => {
        const bx = x + i * (w + gap);
        const hi = on.indexOf(i) >= 0;
        b.rect(bx, y, w, h, { c: hi ? q.c || FC.accent : FC.muted, w: hi ? 2 : 1.4, fill: hi ? q.c || FC.accent : FC.panel, fop: hi ? 0.16 : 1, r: 5 });
        b.text(bx + w / 2, y + h / 2 + (q.sz || 15) * 0.36, t, { sz: q.sz || 15, b: 1, mono: q.mono !== false, c: hi ? q.c || FC.accent : q.off || FC.muted });
        return [bx + w / 2, y + h / 2];
      });
    };
    b.digi = (x, y, levels, dx, h, q) => {
      let d = 'M' + f1(x) + ',' + f1(y - (levels[0] ? h : 0));
      levels.forEach((v, i) => {
        const yy = y - (v ? h : 0);
        d += 'L' + f1(x + i * dx) + ',' + f1(yy) + 'L' + f1(x + (i + 1) * dx) + ',' + f1(yy);
      });
      b.path(d, Object.assign({ c: FC.accent, w: 2.2, cap: 'butt' }, q || {}));
    };
    b.treads = (P, ys, q) => {
      q = q || {};
      const x0 = q.x0 || 0;
      const pts = [];
      ys.forEach((v, k) => pts.push([P.X(x0 + k - 0.5), P.Y(v)], [P.X(x0 + k + 0.5), P.Y(v)]));
      b.trace(pts, q);
    };
    b.vtext = (x, y, s, q) => {
      q = q || {};
      b.raw('<text x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="middle" transform="rotate(-90 ' + f1(x) + ' ' + f1(y) + ')" style="font:' + (q.b ? '600 ' : '') + (q.sz || 12) + 'px var(--font-body);fill:' + (q.c || FC.muted) + '">' + String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</text>');
    };
    b.tag = (x, y, s, q) => {
      q = q || {};
      const sz = q.sz || 12;
      const w = q.tw || String(s).replace(/_\{?|\}/g, '').length * sz * 0.56 + 8;
      const ax = q.a === 'l' ? x - 4 : q.a === 'r' ? x - w + 4 : x - w / 2;
      b.rect(ax, y - sz * 0.5 - 4, w, sz + 7, { c: 'none', fill: FC.bg, fop: 0.9, r: 4 });
      b.text(x, y + sz * 0.36, s, q);
    };
    return b;
  };
})();
