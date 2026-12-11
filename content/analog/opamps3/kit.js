/* Op-amp circuits III (Stage 3: active filters, oscillators, regulators) — shared helpers, under EL.oa3Kit.
 *   svg.*        theme-aware SVG schematic pieces for lesson figures (extends EL.dev2Kit.svg with an op-amp,
 *                an inductor, a DC source and block boxes)
 *   filter math  prototype tables (Bessel, Butterworth, 1 dB Chebyshev), stage design, complex responses and
 *                an exact (zero-order-hold) time-domain simulation of cascaded first- and second-order sections
 *   small canvas utilities shared by the sims (1-2-5 scales, scope labels, temperature colour)
 * EL.acKit, EL.ac2Kit and EL.dev2Kit are used read-only.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A2 = EL.ac2Kit;
  const DV = EL.dev2Kit;
  const K = (EL.oa3Kit = {});
  const TAU = Math.PI * 2;

  /* ================================================================== small utilities */
  K.alpha = A2.alpha;
  K.panel = A2.panel;
  K.tag = A2.tag;
  K.dashed = A2.dashed;
  K.logAxes = A2.logAxes;
  K.eseries = A2.eseries;
  K.nearestIndex = A2.nearestIndex;
  K.logPos = A2.logPos;
  K.logVal = A2.logVal;
  K.num = A2.num;
  K.ang = A2.ang;
  K.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  /** Engineering format regardless of the learner's notation setting. */
  K.eng = (v, unit, digits) => EL.util.fmt(v, unit || '', { notation: 'engineering', digits: digits || 3 });

  /** The 1-2-5 step at or above x. */
  K.ceil125 = function (x) {
    if (!(x > 0)) return 1;
    const e = Math.floor(Math.log10(x));
    for (const m of [1, 2, 5, 10]) if (m * Math.pow(10, e) >= x * 0.9999) return m * Math.pow(10, e);
    return 10 * Math.pow(10, e);
  };
  /** Time per division (1-2-5) so that `span` seconds fill about `div` divisions. */
  K.timeDiv = (span, div) => K.ceil125(span / (div || 10));

  /** Colour from cool to hot for a temperature-like fraction 0…1 (used for the pass transistor). */
  K.heat = function (k, T) {
    k = K.clamp(k, 0, 1);
    if (k < 0.05) return T.panel;
    const a = 0.18 + 0.7 * k;
    return k < 0.5 ? K.alpha(T.warn, a) : K.alpha(T.bad, a);
  };

  /**
   * Draw a schematic designed for a bw×bh box into the real box b, scaled by
   * clamp(min(b.w/bw, b.h/bh), minS, maxS). fn receives the virtual box {x:0, y:0, w, h}.
   */
  K.scaled = function (g, b, bw, bh, fn, maxS, minS) {
    const s = K.clamp(Math.min(b.w / bw, b.h / bh), minS || 1, maxS || 1.45);
    g.save();
    g.translate(b.x, b.y);
    g.scale(s, s);
    fn({ x: 0, y: 0, w: b.w / s, h: b.h / s }, s);
    g.restore();
    return s;
  };

  /** Draw a small labelled value box (instrument style) on the canvas. */
  K.valueBox = function (g, x, y, w, h, title, text, col) {
    const T = EL.theme();
    g.save();
    D.roundRect(g, x, y, w, h, 6);
    g.fillStyle = K.alpha(T.panel, 0.92);
    g.fill();
    g.strokeStyle = col || T.line;
    g.lineWidth = 1.3;
    g.stroke();
    g.restore();
    D.label(g, title, x + 6, y + 9, { size: 9.5, bold: true, color: col || T.muted });
    D.label(g, text, x + w - 6, y + h - 10, { size: 12, bold: true, mono: true, color: T.ink, align: 'right' });
  };

  /* ================================================================== SVG figures */
  const S = (K.svg = Object.assign({}, DV.svg));
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  S.c = { ink: 'var(--c-ink)', muted: 'var(--c-muted)', wire: 'var(--c-wire)', analog: 'var(--c-analog)', accent: 'var(--c-accent)', good: 'var(--c-good)', warn: 'var(--c-warn)', bad: 'var(--c-bad)', field: 'var(--c-field)', pos: 'var(--c-pos)', neg: 'var(--c-neg)', digital: 'var(--c-digital)' };

  /**
   * Op-amp triangle; (x, y) = middle of the left edge, w × h. o.flip puts + on top.
   * Returns {svg, inM, inP, out, vPos, vNeg}.
   */
  S.opamp = function (x, y, o) {
    o = o || {};
    const w = o.w || 64, h = o.h || 60;
    let svg = S.poly([[x, y - h / 2], [x + w, y], [x, y + h / 2]], { fill: 'var(--c-panel)', color: S.c.ink, w: 2.2 });
    const yT = y - h / 4, yB = y + h / 4;
    const yM = o.flip ? yB : yT, yP = o.flip ? yT : yB;
    svg += S.t(x + 10, yM + 5, '−', { size: 16, color: S.c.neg, weight: 700 });
    svg += S.t(x + 10, yP + 5, '+', { size: 15, color: S.c.pos, weight: 700 });
    if (o.label) svg += S.t(x + w * 0.38, y + 4, o.label, { size: 10, color: S.c.muted });
    return { svg, inM: [x, yM], inP: [x, yP], out: [x + w, y] };
  };
  /** Inductor (four bumps) between two points on a horizontal or vertical line. */
  S.ind = function (x1, y1, x2, y2, o) {
    o = o || {};
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const body = Math.min(40, L * 0.72), lead = (L - body) / 2, r = body / 8;
    const sx = x1 + ux * lead, sy = y1 + uy * lead;
    let d = 'M' + f1(x1) + ' ' + f1(y1) + ' L' + f1(sx) + ' ' + f1(sy);
    for (let i = 1; i <= 4; i++) d += ' A' + f1(r) + ' ' + f1(r) + ' 0 0 1 ' + f1(sx + ux * 2 * r * i) + ' ' + f1(sy + uy * 2 * r * i);
    d += ' L' + f1(x2) + ' ' + f1(y2);
    return S.path(d, { color: o.color || S.c.field, w: 2.2 });
  };
  /** DC source (battery symbol) on a vertical line, + at the top. */
  S.dc = function (x, yTop, yBot, o) {
    o = o || {};
    const m = (yTop + yBot) / 2;
    return S.L(x, yTop, x, m - 4) + S.L(x, m + 4, x, yBot) + S.L(x - 13, m - 4, x + 13, m - 4, { w: 2.4 }) + S.L(x - 7, m + 4, x + 7, m + 4, { w: 4 }) +
      S.t(x - 18, m - 6, '+', { size: 12, color: S.c.pos, weight: 700 }) + (o.label ? S.t(x + 18, m + 4, o.label, { anchor: 'start', size: o.size || 12 }) : '');
  };
  /** Rounded block with a title and an optional second line. */
  S.block = function (x, y, w, h, title, sub, col) {
    return S.rect(x, y, w, h, { r: 7, color: col || S.c.ink, fill: 'var(--c-panel)', w: 1.8 }) +
      S.t(x + w / 2, y + (sub ? h / 2 - 3 : h / 2 + 4), title, { size: 12.5, weight: 700, color: col || S.c.ink }) +
      (sub ? S.t(x + w / 2, y + h / 2 + 13, sub, { size: 11, weight: 500, color: S.c.muted }) : '');
  };
  /** Open terminal circle. */
  S.term = (x, y) => S.circ(x, y, 3.4, { w: 1.6, fill: 'var(--c-sim-bg)' });
  /** A label with an optional subscript (uses S.t's _{} syntax). */
  S.lab = (x, y, s, col, anchor, size) => S.t(x, y, s, { color: col || S.c.ink, anchor: anchor || 'middle', size: size || 12.5 });

  /* ================================================================== filter math */
  /*
   * Low-pass prototypes: each second-order stage is {k, Q} with natural frequency k (relative), first-order
   * stages are {k, first:true}. They are rescaled numerically so that the cascade is 3 dB below its DC gain
   * at a normalised frequency of 1, so every response is compared at the same −3 dB cutoff.
   * Values are the usual published tables (Chebyshev with 1 dB passband ripple).
   */
  const PROTO = {
    1: { any: [{ k: 1, first: true }] },
    2: { bessel: [{ k: 1.2736, Q: 0.5773 }], butter: [{ k: 1, Q: 0.7071 }], cheby: [{ k: 1.05, Q: 0.9565 }] },
    4: {
      bessel: [{ k: 1.4192, Q: 0.5219 }, { k: 1.5912, Q: 0.8055 }],
      butter: [{ k: 1, Q: 0.5412 }, { k: 1, Q: 1.3066 }],
      cheby: [{ k: 0.5286, Q: 0.7845 }, { k: 0.9932, Q: 3.559 }],
    },
  };
  K.RESPONSES = { bessel: 'Bessel', butter: 'Butterworth', cheby: 'Chebyshev (1 dB)', q: 'Choose Q' };

  /* complex helpers (re, im) */
  const cmul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
  const cdiv = (a, b) => {
    const d = b.re * b.re + b.im * b.im || 1e-300;
    return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
  };
  K.cabs = (a) => Math.hypot(a.re, a.im);
  K.carg = (a) => (Math.atan2(a.im, a.re) * 180) / Math.PI;

  /** Response of one stage at frequency f. Stage: {kind:'lp'|'hp'|'bp'|'notch'|'lp1'|'hp1'|'pole', f0, Q, gain} */
  K.stageH = function (st, f) {
    const x = f / st.f0;
    const G = st.gain == null ? 1 : st.gain;
    let h;
    if (st.kind === 'lp1') h = cdiv({ re: G, im: 0 }, { re: 1, im: x });
    else if (st.kind === 'hp1') h = cdiv({ re: 0, im: G * x }, { re: 1, im: x });
    else if (st.kind === 'pole') h = cdiv({ re: 1, im: 0 }, { re: 1, im: x });
    else {
      const den = { re: 1 - x * x, im: x / st.Q };
      if (st.kind === 'lp') h = cdiv({ re: G, im: 0 }, den);
      else if (st.kind === 'hp') h = cdiv({ re: -G * x * x, im: 0 }, den);
      else if (st.kind === 'bp') h = cdiv({ re: 0, im: (G * x) / st.Q }, den);
      else h = cdiv({ re: G * (1 - x * x), im: (G * (st.depth == null ? 0.003 : st.depth) * x) / st.Q }, den); // notch: parts never match perfectly, so it is about 50 dB deep
    }
    return h;
  };
  /** Response of a cascade at frequency f. */
  K.chainH = function (stages, f) {
    let h = { re: 1, im: 0 };
    stages.forEach((st) => (h = cmul(h, K.stageH(st, f))));
    return h;
  };
  K.dB = (h) => 20 * Math.log10(Math.max(1e-12, K.cabs(h)));

  /** Normalised low-pass prototype for an order and response; cached. */
  const normCache = {};
  K.prototype = function (order, resp) {
    const key = order + resp;
    if (normCache[key]) return normCache[key];
    const tab = order === 1 ? PROTO[1].any : (PROTO[order] && PROTO[order][resp]) || PROTO[2].butter;
    const st = tab.map((p) => ({ kind: p.first ? 'lp1' : 'lp', f0: p.k, Q: p.Q, gain: 1 }));
    // find the −3 dB point by bisection on a log scale
    let lo = 0.01, hi = 100;
    for (let i = 0; i < 70; i++) {
      const m = Math.sqrt(lo * hi);
      if (K.dB(K.chainH(st, m)) > -3.0103) lo = m;
      else hi = m;
    }
    const out = tab.map((p) => ({ k: p.k / lo, Q: p.Q, first: !!p.first }));
    normCache[key] = out;
    return out;
  };

  /**
   * Design a filter. o: {type:'lp'|'hp'|'bp'|'notch', order:1|2|4, resp, fc, Q, gain (passband gain of each
   * second-order stage, 1 for unity-gain Sallen-Key)}
   * Returns the list of stages (natural frequencies in Hz). For resp 'q' (order 2) fc is the natural frequency.
   */
  K.design = function (o) {
    if (o.type === 'bp' || o.type === 'notch') return [{ kind: o.type, f0: o.fc, Q: o.Q, gain: o.type === 'bp' ? -(o.gain || 1) : 1 }];
    const order = o.order === 1 || o.order === 4 ? o.order : 2;
    let proto;
    if (order === 2 && o.resp === 'q') proto = [{ k: 1, Q: o.Q }];
    else proto = K.prototype(order, order === 1 ? 'any' : o.resp);
    return proto.map((p) => {
      if (p.first) return { kind: o.type === 'hp' ? 'hp1' : 'lp1', f0: o.type === 'hp' ? o.fc / p.k : o.fc * p.k, gain: 1 };
      return { kind: o.type, f0: o.type === 'hp' ? o.fc / p.k : o.fc * p.k, Q: p.Q, gain: o.gainFor ? o.gainFor(p.Q) : 1 };
    });
  };

  /**
   * Frequency where a low- or high-pass cascade is 3 dB below its passband gain passDb. The search starts a
   * little inside the passband (fRef/4 or 4·fRef) and walks into the stopband, then bisects the first crossing.
   */
  K.find3dB = function (stages, type, fRef, passDb) {
    const below = (f) => K.dB(K.chainH(stages, f)) < passDb - 3.0103;
    const N = 400;
    const f0 = type === 'hp' ? fRef * 4 : fRef / 4;
    let prev = f0;
    for (let i = 1; i <= N; i++) {
      const f = type === 'hp' ? f0 * Math.pow(1e-3, i / N) : f0 * Math.pow(1e3, i / N);
      if (below(f)) {
        let a = prev, b = f;
        for (let j = 0; j < 50; j++) {
          const m = Math.sqrt(a * b);
          if (below(m)) b = m;
          else a = m;
        }
        return Math.sqrt(a * b);
      }
      prev = f;
    }
    return NaN;
  };

  /* -------- exact time-domain simulation (zero-order hold on the input between samples) */
  /** e^(M) for a small square matrix (array of rows) by scaling and squaring. */
  function expm(M) {
    const n = M.length;
    let norm = 0;
    M.forEach((r) => (norm = Math.max(norm, r.reduce((s, v) => s + Math.abs(v), 0))));
    let s = Math.max(0, Math.ceil(Math.log2(norm / 0.25)));
    const sc = Math.pow(2, -s);
    const A = M.map((r) => r.map((v) => v * sc));
    const I = () => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
    const mm = (X, Y) => X.map((r, i) => Y[0].map((_, j) => r.reduce((acc, v, k) => acc + v * Y[k][j], 0)));
    let E = I();
    let term = I();
    for (let k = 1; k <= 12; k++) {
      term = mm(term, A).map((r) => r.map((v) => v / k));
      E = E.map((r, i) => r.map((v, j) => v + term[i][j]));
    }
    while (s-- > 0) E = mm(E, E);
    return E;
  }

  /**
   * Prepare a stepper for a cascade with sample time dt. Returns step(u) → y.
   * Second-order sections use states x1' = x2, x2' = −b x1 − a x2 + u with a = ω0/Q, b = ω0².
   */
  K.makeStepper = function (stages, dt) {
    const secs = stages.map((st) => {
      const w = TAU * st.f0;
      const G = st.gain == null ? 1 : st.gain;
      if (st.kind === 'lp1' || st.kind === 'hp1' || st.kind === 'pole') {
        const e = Math.exp(-w * dt);
        let x = 0;
        return (u) => {
          const y = st.kind === 'hp1' ? G * (u - x) : (st.kind === 'pole' ? 1 : G) * x;
          x = e * x + (1 - e) * u;
          return y;
        };
      }
      const a = w / st.Q, b = w * w;
      const E = expm([[0, dt, 0], [-b * dt, -a * dt, dt], [0, 0, 0]]);
      let x1 = 0, x2 = 0;
      return (u) => {
        let y;
        if (st.kind === 'lp') y = G * b * x1;
        else if (st.kind === 'hp') y = G * (u - a * x2 - b * x1);
        else if (st.kind === 'bp') y = G * a * x2;
        else y = G * (u - (1 - (st.depth == null ? 0.003 : st.depth)) * a * x2);
        const n1 = E[0][0] * x1 + E[0][1] * x2 + E[0][2] * u;
        const n2 = E[1][0] * x1 + E[1][1] * x2 + E[1][2] * u;
        x1 = n1;
        x2 = n2;
        return y;
      };
    });
    return (u) => secs.reduce((v, f) => f(v), u);
  };
})();
