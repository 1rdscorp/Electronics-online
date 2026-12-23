/* Signals, sound and sensors (Stage 8, W7) — shared helpers for this folder, under EL.signalsKit.
 *   fig        builder for the lesson figures: EL.dcFigs (content/analog/dc/figs.js) plus the parts this folder
 *              needs (capacitor, coil, LED and photodiode, phototransistor, triac, loudspeaker, microphone, blocks)
 *   canvas     photons, a sun, panels and value boxes, a log-frequency axis (borrowed read-only from the
 *              ac, ac2, dev2 and semiconductor kits)
 *   models     Fourier coefficients of the standard waves, a single-diode solar-cell model, the speed of sound
 * EL.acKit, EL.ac2Kit, EL.dev2Kit, EL.semiKit and EL.dcFigs are used read-only.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const AK = EL.acKit;
  const A2 = EL.ac2Kit;
  const DV = EL.dev2Kit;
  const SK = EL.semiKit;
  const K = (EL.signalsKit = {});
  const TAU = Math.PI * 2;
  const f1 = (v) => (Math.round(v * 10) / 10).toString();

  /* ================================================================== small utilities */
  K.alpha = AK.alpha;
  K.panel = AK.panel;
  K.tag = AK.tag;
  K.dashed = AK.dashed;
  K.logAxes = A2.logAxes;
  K.fLabel = A2.fLabel;
  K.eseries = AK.eseries;
  K.nearestIndex = AK.nearestIndex;
  K.waveColor = DV.waveColor;
  K.meterBox = DV.meterBox;
  K.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  K.lerp = (a, b, t) => a + (b - a) * t;
  /** Engineering format whatever the learner's notation setting. */
  K.eng = (v, unit, digits) => EL.util.fmt(v, unit || '', { notation: 'engineering', digits: digits || 3 });
  /** n significant figures as a plain string. */
  K.sig = (v, n) => EL.util.sig(v, n || 3);
  /** Logarithmic slider helpers: position 0…N ↔ value between lo and hi. */
  K.logPos = (v, lo, hi, N) => Math.round((Math.log(v / lo) / Math.log(hi / lo)) * N);
  K.logVal = (p, lo, hi, N) => Number((lo * Math.pow(hi / lo, p / N)).toPrecision(3));

  /** A short wave packet (a photon) centered on (x, y), traveling along angle a. */
  K.photon = function (g, x, y, a, color, alpha, T, len) {
    const L = len || 18;
    g.save();
    g.globalAlpha = K.clamp(alpha == null ? 1 : alpha, 0, 1);
    g.translate(x, y);
    g.rotate(a);
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineWidth = 2;
    g.shadowColor = color;
    g.shadowBlur = T && T.dark ? 7 : 3;
    g.beginPath();
    for (let k = 0; k <= L; k++) {
      const xx = -L + k;
      const yy = Math.sin(k * 0.95) * 3.2 * Math.sin((k / L) * Math.PI);
      k ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
    }
    g.stroke();
    g.beginPath();
    g.moveTo(3, 0);
    g.lineTo(-2, -3.2);
    g.lineTo(-2, 3.2);
    g.closePath();
    g.fill();
    g.restore();
  };

  /** A sun: disc plus rays whose length follows k (0…1). */
  K.sun = function (g, x, y, r, k, T) {
    const col = T.dark ? '#ffd257' : '#f2a900';
    g.save();
    g.globalAlpha = 0.35 + 0.65 * K.clamp(k, 0, 1);
    g.strokeStyle = col;
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      g.beginPath();
      g.moveTo(x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4));
      g.lineTo(x + Math.cos(a) * (r + 6 + 12 * k), y + Math.sin(a) * (r + 6 + 12 * k));
      g.stroke();
    }
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.restore();
  };

  /** Value box: rounded panel with a small title and a value line. */
  K.valueBox = function (g, x, y, w, h, title, text, col, T) {
    g.save();
    D.roundRect(g, x, y, w, h, 7);
    g.fillStyle = K.alpha(T.panel, T.dark ? 0.85 : 0.92);
    g.fill();
    g.strokeStyle = col || T.line;
    g.lineWidth = 1.3;
    g.stroke();
    g.restore();
    D.label(g, title, x + 8, y + 11, { size: 10.5, bold: true, color: col || T.muted });
    D.label(g, text, x + 8, y + h - 12, { size: 13, mono: true, bold: true, color: T.ink });
  };

  /** Width of a label in the drawing font (for layout). */
  K.textW = (g, text, size, T, bold) => SK.textW(g, text, size, T, bold);

  /* ================================================================== Fourier series */
  /**
   * The standard periodic waves, amplitude 1 (period 1, phase ph in [0, 1)):
   *   square   ±1, +1 for the first half                          b_n = 4/(nπ), odd n
   *   triangle ±1, rising through 0 at ph = 0, peak at ph = ¼     b_n = 8/(π²n²)·(−1)^((n−1)/2), odd n
   *   sawtooth −1 → +1 ramp, 0 at ph = 0, jump at ph = ½         b_n = 2(−1)^(n+1)/(nπ), every n
   *   pulse    0/1, width duty, centered on ph = 0                 a_0 = D, a_n = 2 sin(nπD)/(nπ)
   * harm(wave, n, duty) returns {a, b}: the cos and sin amplitudes of harmonic n.
   */
  K.WAVES = { square: 'Square', triangle: 'Triangle', sawtooth: 'Sawtooth', pulse: 'Pulse train' };
  K.harm = function (wave, n, duty) {
    if (wave === 'square') return { a: 0, b: n % 2 ? 4 / (n * Math.PI) : 0 };
    if (wave === 'triangle') return { a: 0, b: n % 2 ? (8 / (Math.PI * Math.PI * n * n)) * ((n - 1) / 2 % 2 ? -1 : 1) : 0 };
    if (wave === 'sawtooth') return { a: 0, b: (2 / (n * Math.PI)) * (n % 2 ? 1 : -1) };
    const D0 = duty == null ? 0.25 : duty;
    const a = (2 * Math.sin(n * Math.PI * D0)) / (n * Math.PI);
    return { a: Math.abs(a) < 1e-12 ? 0 : a, b: 0 };
  };
  /** Amplitude of harmonic n (always ≥ 0). */
  K.harmAmp = (wave, n, duty) => {
    const h = K.harm(wave, n, duty);
    return Math.hypot(h.a, h.b);
  };
  K.dc = (wave, duty) => (wave === 'pulse' ? (duty == null ? 0.25 : duty) : 0);
  /** Mean square (power into 1 Ω) of the ideal wave, DC included. */
  K.meanSquare = (wave, duty) => (wave === 'square' ? 1 : wave === 'pulse' ? (duty == null ? 0.25 : duty) : 1 / 3);
  /** The ideal wave at phase ph. */
  K.ideal = function (wave, ph, duty) {
    ph -= Math.floor(ph);
    if (wave === 'square') return ph < 0.5 ? 1 : -1;
    if (wave === 'triangle') return ph < 0.25 ? 4 * ph : ph < 0.75 ? 2 - 4 * ph : 4 * ph - 4;
    if (wave === 'sawtooth') return ph < 0.5 ? 2 * ph : 2 * ph - 2;
    const D0 = duty == null ? 0.25 : duty;
    return ph < D0 / 2 || ph > 1 - D0 / 2 ? 1 : 0;
  };
  /** Partial sum up to harmonic N at phase ph (coefficient table from K.coeffs). */
  K.coeffs = function (wave, N, duty) {
    const out = [];
    for (let n = 1; n <= N; n++) out.push(K.harm(wave, n, duty));
    return out;
  };
  K.partial = function (cf, dc, ph) {
    let v = dc;
    for (let k = 0; k < cf.length; k++) {
      const c = cf[k];
      if (!c.a && !c.b) continue;
      const w = TAU * (k + 1) * ph;
      v += c.a * Math.cos(w) + c.b * Math.sin(w);
    }
    return v;
  };
  /**
   * Measures of a partial sum up to harmonic N: the share of the wave's power it carries (Parseval), the rms
   * error against the ideal wave (as a % of the wave's rms) and the overshoot at a jump (as a % of the jump).
   */
  K.synthStats = function (wave, N, duty) {
    const cf = K.coeffs(wave, N, duty);
    const dc = K.dc(wave, duty);
    let pw = dc * dc;
    cf.forEach((c) => (pw += (c.a * c.a + c.b * c.b) / 2));
    const ms = K.meanSquare(wave, duty);
    const powerPct = (100 * pw) / ms;
    const rmsErrPct = 100 * Math.sqrt(Math.max(0, ms - pw) / ms);
    // overshoot: largest value of the partial sum beyond the top of the jump, near the jump
    let peak = -Infinity;
    const M = 4000;
    for (let i = 0; i <= M; i++) {
      const ph = i / M;
      const v = K.partial(cf, dc, ph);
      if (v > peak) peak = v;
    }
    const top = wave === 'triangle' ? 1 : 1;
    const jump = wave === 'pulse' ? 1 : wave === 'triangle' ? 0 : 2;
    const overshootPct = jump ? (100 * Math.max(0, peak - top)) / jump : 0;
    return { powerPct, rmsErrPct, overshootPct, peak, terms: cf.filter((c) => c.a || c.b).length };
  };

  /* ================================================================== solar cell */
  /**
   * Single-diode model of one silicon cell, scaled to a panel of ns cells in series and np strings in parallel.
   * Per cell at 1000 W/m², 25 °C: Isc 1.2 A, Voc 0.60 V, ideality 1.3, Rs 12 mΩ, Rsh 30 Ω, area 36 cm².
   * Temperature: Isc +0.05 %/°C, Voc −2.2 mV/°C (the saturation current is set to give that Voc).
   */
  K.CELL = { Isc: 1.2, Voc: 0.6, n: 1.3, Rs: 0.012, Rsh: 30, area: 0.0036, dIsc: 0.0005, dVoc: -0.0022 };
  K.solar = function (o) {
    const P = K.CELL;
    const G = o.G == null ? 1000 : o.G;
    const Tc = o.T == null ? 25 : o.T;
    const ns = o.ns || 1, np = o.np || 1;
    const VT = (1.380649e-23 * (Tc + 273.15)) / 1.602176634e-19;
    const nVT = P.n * VT;
    const IscRef = P.Isc * (1 + P.dIsc * (Tc - 25));
    const VocRef = P.Voc + P.dVoc * (Tc - 25);
    const I0 = IscRef / (Math.exp(VocRef / nVT) - 1);
    const Iph = IscRef * (G / 1000);
    /** Cell current for cell voltage v (bisection on the implicit equation). */
    function cellI(v) {
      let lo = -Iph - 2, hi = Iph + 0.5;
      for (let k = 0; k < 60; k++) {
        const I = (lo + hi) / 2;
        const vj = v + I * P.Rs;
        const f = Iph - I0 * (Math.exp(Math.min(60, vj / nVT)) - 1) - vj / P.Rsh - I;
        if (f > 0) lo = I; else hi = I;
      }
      return (lo + hi) / 2;
    }
    const I = (V) => np * cellI(V / ns);
    // open-circuit voltage: I(V) = 0
    let lo = 0, hi = 1.2 * ns;
    for (let k = 0; k < 60; k++) {
      const m = (lo + hi) / 2;
      if (I(m) > 0) lo = m; else hi = m;
    }
    const Voc = G > 0 ? (lo + hi) / 2 : 0;
    const Isc = G > 0 ? I(0) : 0;
    // maximum power point: golden-section search on P = V·I
    let a = 0, b = Voc;
    const gr = (Math.sqrt(5) - 1) / 2;
    let c = b - gr * (b - a), d = a + gr * (b - a);
    for (let k = 0; k < 60 && b - a > 1e-7; k++) {
      if (c * I(c) > d * I(d)) b = d; else a = c;
      c = b - gr * (b - a);
      d = a + gr * (b - a);
    }
    const Vmp = G > 0 ? (a + b) / 2 : 0;
    const Imp = G > 0 ? I(Vmp) : 0;
    const Pmp = Vmp * Imp;
    const FF = Voc > 0 && Isc > 0 ? Pmp / (Voc * Isc) : 0;
    const area = P.area * ns * np;
    const eff = G > 0 ? Pmp / (G * area) : 0;
    /** Operating point with a load resistance RL across the panel. */
    function withLoad(RL) {
      if (!(G > 0)) return { V: 0, I: 0, P: 0 };
      if (!isFinite(RL)) return { V: Voc, I: 0, P: 0 };
      let l = 0, h = Voc;
      for (let k = 0; k < 60; k++) {
        const m = (l + h) / 2;
        if (I(m) - m / RL > 0) l = m; else h = m;
      }
      const V = (l + h) / 2;
      const Il = V / RL;
      return { V, I: Il, P: V * Il };
    }
    return { G, T: Tc, ns, np, I, Voc, Isc, Vmp, Imp, Pmp, FF, eff, area, withLoad, Rmp: Imp > 0 ? Vmp / Imp : Infinity };
  };

  /* ================================================================== sound */
  /** Speed of sound in dry air (m/s), the usual straight-line approximation. */
  K.soundSpeed = (Tc) => 331.3 + 0.606 * Tc;

  /* ================================================================== lesson figures */
  /**
   * K.fig(width, height, ariaLabel) -> the builder of EL.dcFigs (content/analog/dc/figs.js: wire, line, res, bat,
   * isrc, acsrc, dot, term, gnd, opamp, text, arrow, flow, box, panel, plot, raw, svg) with the parts this folder
   * needs, so that its figures look like those of the DC, semiconductor and logic lessons. One unit is one pixel
   * at the natural width; every color is a CSS variable.
   *   b.path(d, q), b.rect(x, y, w, h, q), b.circle(x, y, r, q), b.poly(points, q)
   *                                   q: {c stroke ('none' for none), w, fill, dash, op, fop, r (corner)}
   *   b.trace(points, q)              a curve through [x, y] points (accent, 2.4 px unless q says otherwise)
   *   b.cap, b.coil, b.diode          two-terminal parts between two points; b.diode runs anode -> cathode,
   *                                   q.kind 'led' | 'photo' | 'zener', q.side ±1 puts the light arrows on that side
   *   b.npn(x, y, q)                  NPN, returns {b, c, e}; q.photo: no base lead, light arriving from the left
   *   b.triac(x, yTop, yBot, q)       triac (q.diac: no gate), returns {gate}
   *   b.speaker(x, y, q), b.mic(x, y, q), b.lamp(x, y, r)
   *   b.sw(x1, y1, x2, y2, q)         switch (q.open)
   *   b.supply(x, y, label, q)        open supply terminal with its label (q.a: 'l' | 'r' | 'top')
   *   b.block(x, y, w, h, title, sub, q)   a stage of a block diagram
   *   b.light(x, y, ang, q)           two parallel light arrows ending near (x, y), traveling along ang (radians)
   *   b.dim(x1, y1, x2, y2, label, q) a dimension line with arrowheads at both ends and a label
   *   b.bars(x, yBase, step, heights, q)   spectrum lines: heights in pixels, one every step
   */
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
    b.coil = (x1, y1, x2, y2, q) => {
      q = q || {};
      const n = q.n || 4, r = q.r || 6.5;
      const { g, A } = leads(x1, y1, x2, y2, n * 2 * r, q.lead);
      let d = 'M' + pt(A);
      for (let k = 1; k <= n; k++) d += 'A' + r + ',' + r + ' 0 0 ' + (q.flip ? 0 : 1) + ' ' + f1(A[0] + g.ux * 2 * r * k) + ',' + f1(A[1] + g.uy * 2 * r * k);
      b.path(d, { c: q.c || FC.ink });
    };
    b.light = (x, y, ang, q) => {
      q = q || {};
      const len = q.len || 20, gap = q.gap || 9, c = q.c || FC.warn;
      const ux = Math.cos(ang), uy = Math.sin(ang);
      [-gap / 2, gap / 2].forEach((t) => {
        const ex = x - uy * t, ey = y + ux * t;
        b.arrow(ex - ux * len, ey - uy * len, ex, ey, { c, w: 1.8, head: 6.5 });
      });
    };
    b.diode = (x1, y1, x2, y2, q) => {
      q = q || {};
      const s = q.s || 10;
      const c = q.c || FC.ink;
      const { g, A, B } = leads(x1, y1, x2, y2, s * 1.8, q.lead);
      b.poly([[A[0] + g.nx * s, A[1] + g.ny * s], [A[0] - g.nx * s, A[1] - g.ny * s], B], { fill: q.fill || FC.bg, c, w: 2 });
      const e1 = [B[0] + g.nx * s, B[1] + g.ny * s];
      const e2 = [B[0] - g.nx * s, B[1] - g.ny * s];
      if (q.kind === 'zener') b.wire([[e1[0] - g.ux * 5, e1[1] - g.uy * 5], e1, e2, [e2[0] + g.ux * 5, e2[1] + g.uy * 5]], { c, w: 2.6 });
      else b.wire([e1, e2], { c, w: 2.8 });
      if (q.kind === 'led' || q.kind === 'photo') {
        const sd = q.side || 1;
        // unit direction pointing away from the body, a little along the diode
        const ex = g.nx * sd * 0.8 + g.ux * 0.6, ey = g.ny * sd * 0.8 + g.uy * 0.6;
        const a = Math.atan2(ey, ex);
        const px = g.mx + g.nx * sd * (s + 5), py = g.my + g.ny * sd * (s + 5);
        if (q.kind === 'led') b.light(px + ex * 17, py + ey * 17, a, { len: 15, gap: 10, c: q.glow });
        else b.light(px, py, a + Math.PI, { len: 15, gap: 10, c: q.glow });
      }
    };
    b.npn = (x, y, q) => {
      q = q || {};
      const s = q.s || 22;
      const c = q.c || FC.ink;
      const bx = x - s * 0.3, cx = x + s * 0.45, ld = q.lead == null ? 12 : q.lead;
      b.circle(x, y, s, { fill: FC.bg, c: FC.line, w: 1.5 });
      if (!q.photo) b.line(x - s - ld, y, bx, y, { c });
      b.line(bx, y - s * 0.55, bx, y + s * 0.55, { c, w: 4, cap: 'butt' });
      b.wire([[bx, y - s * 0.2], [cx, y - s * 0.68], [cx, y - s - ld]], { c });
      b.line(cx, y + s * 0.68, cx, y + s + ld, { c });
      b.arrow(bx, y + s * 0.2, cx, y + s * 0.68, { c, w: 2, head: 9 });
      if (q.photo) b.light(x - s - 3, y - 4, 0.42, { len: 19, gap: 10 });
      return { b: [x - s - ld, y], c: [cx, y - s - ld], e: [cx, y + s + ld] };
    };
    b.triac = (x, yTop, yBot, q) => {
      q = q || {};
      const c = q.c || FC.ink;
      const my = (yTop + yBot) / 2;
      const s = 10, w = 14;
      b.line(x, yTop, x, my - s, { c });
      b.line(x, my + s, x, yBot, { c });
      b.line(x - w - 4, my - s, x + w + 4, my - s, { c, w: 2.4 });
      b.line(x - w - 4, my + s, x + w + 4, my + s, { c, w: 2.4 });
      // the left triangle points down, the right one up
      b.poly([[x - w - 2, my - s], [x - 1, my - s], [x - w / 2 - 1.5, my + s]], { fill: q.fill || FC.bg, c, w: 1.8 });
      b.poly([[x + 1, my + s], [x + w + 2, my + s], [x + w / 2 + 1.5, my - s]], { fill: q.fill || FC.bg, c, w: 1.8 });
      if (q.diac) return { gate: null };
      const gate = [x - 30, my + s + 16];
      b.wire([[x - 9, my + s], [x - 18, my + s + 16], gate], { c });
      return { gate };
    };
    /** Loudspeaker facing right; (x, y) is the middle of the magnet box's left side. Returns its terminals {a, b}. */
    b.speaker = (x, y, q) => {
      q = q || {};
      const c = q.c || FC.ink;
      const k = q.k || 1;
      const bw = 14 * k, bh = 26 * k, fl = 20 * k, sp = 16 * k;
      b.rect(x, y - bh / 2, bw, bh, { c, fill: FC.panel });
      b.poly([[x + bw, y - bh / 2], [x + bw + fl, y - bh / 2 - sp], [x + bw + fl, y + bh / 2 + sp], [x + bw, y + bh / 2]], { c, fill: FC.panel });
      if (q.waves) [0, 1, 2].slice(0, q.waves).forEach((i) => b.path('M' + f1(x + bw + fl + 9 + i * 9) + ',' + f1(y - 12 - i * 5) + ' Q' + f1(x + bw + fl + 17 + i * 10) + ',' + f1(y) + ' ' + f1(x + bw + fl + 9 + i * 9) + ',' + f1(y + 12 + i * 5), { c: q.wc || FC.muted, w: 1.8 }));
      return { a: [x, y - 7 * k], b: [x, y + 7 * k] };
    };
    /** Microphone symbol: a circle with a bar (the diaphragm) on its left. */
    b.mic = (x, y, q) => {
      q = q || {};
      const r = q.r || 14, c = q.c || FC.ink;
      b.circle(x, y, r, { c, fill: FC.panel });
      b.line(x - r, y - r, x - r, y + r, { c, w: 3.2 });
    };
    b.lamp = (x, y, r, q) => {
      r = r || 13;
      const c = (q && q.c) || FC.ink;
      b.circle(x, y, r, { c, fill: FC.bg });
      b.line(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7, { c, w: 1.6 });
      b.line(x + r * 0.7, y - r * 0.7, x - r * 0.7, y + r * 0.7, { c, w: 1.6 });
    };
    b.supply = (x, y, label, q) => {
      q = q || {};
      b.term(x, y, { c: q.c });
      if (q.a === 'l') b.text(x - 10, y + 4.5, label, { sz: q.sz || 13, a: 'r', c: q.tc || FC.muted });
      else if (q.a === 'top') b.text(x, y - 11, label, { sz: q.sz || 13, c: q.tc || FC.muted });
      else b.text(x + 10, y + 4.5, label, { sz: q.sz || 13, a: 'l', c: q.tc || FC.muted });
    };
    b.block = (x, y, w, h, title, sub, q) => {
      q = q || {};
      b.rect(x, y, w, h, { r: 8, c: q.c || FC.ink, fill: FC.panel, w: 1.8 });
      b.text(x + w / 2, y + h / 2 + (sub ? -3 : 5), title, { sz: q.sz || 13.5, b: 1, c: q.tc || FC.ink });
      if (sub) b.text(x + w / 2, y + h / 2 + 15, sub, { sz: 12, c: FC.muted });
    };
    b.sw = (x1, y1, x2, y2, q) => {
      q = q || {};
      const c = q.c || FC.ink;
      const { g, A, B } = leads(x1, y1, x2, y2, 30, q.lead);
      const a = q.open ? -0.5 : 0;
      const ex = g.ux * Math.cos(a) - g.uy * Math.sin(a), ey = g.ux * Math.sin(a) + g.uy * Math.cos(a);
      b.line(A[0], A[1], A[0] + ex * 30, A[1] + ey * 30, { c, w: 2.4 });
      b.circle(A[0], A[1], 3.2, { fill: FC.bg, c, w: 1.8 });
      b.circle(B[0], B[1], 3.2, { fill: FC.bg, c, w: 1.8 });
    };
    b.dim = (x1, y1, x2, y2, label, q) => {
      q = q || {};
      const c = q.c || FC.muted;
      b.arrow(x1, y1, x2, y2, { c, w: 1.5, head: 7, both: true });
      if (label) b.text((x1 + x2) / 2 + (q.dx || 0), (y1 + y2) / 2 + (q.dy == null ? -7 : q.dy), label, { sz: q.sz || 12.5, c: q.tc || c, a: q.a, b: q.b });
    };
    b.bars = (x, y, step, hs, q) => {
      q = q || {};
      const bw = q.bw || Math.min(12, step * 0.5);
      hs.forEach((h, k) => {
        const bx = x + step * (k + (q.first == null ? 1 : q.first));
        if (Math.abs(h) > 0.6) b.rect(bx - bw / 2, y - h, bw, h, { fill: (q.colors && q.colors[k]) || q.c || FC.accent, c: 'none', w: 0 });
        else if (q.zero !== false) b.circle(bx, y - 3.5, 2.6, { c: FC.muted, w: 1.4, fill: FC.bg });
      });
    };
    return b;
  };
})();
