/* Differential, non-ideal and instrumentation amplifiers — helpers shared by the sims and lesson
 * figures of this folder (EL.diffKit).
 *   models:  a BJT long-tailed pair (resistor or current-source tail, large-signal),
 *            four invented-but-realistic op-amp types and a time-domain op-amp with a single pole,
 *            slew-rate limit, output swing and current limit;
 *   drawing: scope with dashed reference traces, Bode axes, value lists;
 *   figures: K.fig, the lesson-figure builder (EL.dcFigs plus a transistor, capacitor, diode, supply rail,
 *            block-diagram stages, an op-amp stage with its two resistors, and waveform strips).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const AK = EL.acKit;
  const AMP = EL.ampKit;
  const K = (EL.diffKit = {});
  const TAU = Math.PI * 2;

  K.VT = 0.025;
  K.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  K.alpha = (c, a) => AK.alpha(c, a);
  K.panel = AK.panel;
  K.dashed = AK.dashed;
  K.niceCeil = AK.niceCeil;
  K.nearestIndex = AK.nearestIndex;
  K.eseries = AK.eseries;
  K.seq125 = AK.seq125;
  K.bjt = AMP.bjt;
  K.gl = AMP.gl;
  K.lessonLink = AMP.lessonLink;
  K.tag = (g, text, x, y, o) => {
    const T = EL.theme();
    return D.label(g, text, x, y, Object.assign({ size: 11, bg: K.alpha(T.simBg, 0.88), pad: 2 }, o || {}));
  };
  K.fmt = (v, u, d) => EL.util.fmt(v, u, { notation: 'engineering', digits: d || 3 });
  K.ohm = EL.util.ohm;
  K.db = (x) => 20 * Math.log10(Math.max(1e-30, Math.abs(x)));
  K.dbs = (x, n) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(n == null ? 1 : n) + ' dB';
  K.sig = (v, n) => EL.util.sig(v, n || 3).replace('-', '−');

  /** E24 steps over the decades lo..hi — fine enough to land within half a dB of a corner. */
  K.e24 = function (lo, hi) {
    const out = [];
    for (let e = Math.floor(Math.log10(lo)) - 1; e <= Math.ceil(Math.log10(hi)); e++) {
      EL.util.E.E24.forEach((b) => {
        const v = Number((b * Math.pow(10, e)).toPrecision(3));
        if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
      });
    }
    return out;
  };

  /* ================================================================ op-amp types
   * Typical values for four families, invented to be realistic (not copied from any datasheet).
   * GBW in Hz, SR in V/s, currents in A, head = how far the output stays from each ±15 V rail.
   */
  K.OPAMPS = {
    gp: { id: 'gp', name: 'General-purpose (bipolar)', short: 'General-purpose', Aol: 2e5, GBW: 1e6, SR: 0.5e6, Vos: 1e-3, drift: 10e-6, IB: 80e-9, Ios: 20e-9, ibDoubles: false, CMRR: 90, PSRR: 90, Ilim: 0.025, head: 1.5, en: 20e-9, Zin: 2e6, Zout: 75 },
    prec: { id: 'prec', name: 'Precision (low offset)', short: 'Precision', Aol: 2e6, GBW: 0.8e6, SR: 0.3e6, Vos: 25e-6, drift: 0.2e-6, IB: 1e-9, Ios: 0.4e-9, ibDoubles: false, CMRR: 126, PSRR: 120, Ilim: 0.02, head: 1.5, en: 9e-9, Zin: 50e6, Zout: 60 },
    fast: { id: 'fast', name: 'Fast (wideband)', short: 'Fast', Aol: 3e4, GBW: 100e6, SR: 300e6, Vos: 2e-3, drift: 15e-6, IB: 4e-6, Ios: 0.5e-6, ibDoubles: false, CMRR: 80, PSRR: 75, Ilim: 0.08, head: 1.2, en: 4e-9, Zin: 0.3e6, Zout: 15 },
    fet: { id: 'fet', name: 'JFET-input', short: 'JFET-input', Aol: 2e5, GBW: 4e6, SR: 13e6, Vos: 3e-3, drift: 10e-6, IB: 30e-12, Ios: 5e-12, ibDoubles: true, CMRR: 86, PSRR: 86, Ilim: 0.02, head: 1.5, en: 18e-9, Zin: 1e12, Zout: 100 },
  };
  K.OPAMP_LIST = ['gp', 'prec', 'fast', 'fet'];
  K.VSUP = 15;

  /** Open-loop gain (complex) at frequency f for a single-pole op-amp. */
  K.aol = function (m, f) {
    const fp = m.GBW / m.Aol;
    const x = f / fp;
    const d = 1 + x * x;
    return { re: m.Aol / d, im: (-m.Aol * x) / d };
  };
  /** Closed-loop response at f. Noise gain Gn = 1/β; signal gain = Gn (non-inverting) or −(Gn − 1) (inverting). */
  K.acl = function (m, f, Gn, inv) {
    const A = K.aol(m, f);
    const b = 1 / Gn;
    const a = inv ? -(1 - b) : 1;
    // H = a·A / (1 + A·β)
    const den = { re: 1 + A.re * b, im: A.im * b };
    const dd = den.re * den.re + den.im * den.im;
    const num = { re: a * A.re, im: a * A.im };
    return { re: (num.re * den.re + num.im * den.im) / dd, im: (num.im * den.re - num.re * den.im) / dd };
  };
  /** Exact −3 dB frequency of the single-pole closed loop: f_p (1 + A_OL β) = GBW/Gn + GBW/A_OL. */
  K.f3db = (m, Gn) => m.GBW / Gn + m.GBW / m.Aol;

  /**
   * Time-domain run of an op-amp amplifier until it reaches steady state.
   * o: {m, Gn, inv, wave:'sine'|'square', f, Vp, vos (input offset, V), RL (Ω, 0 = none), nPer, keep (periods kept)}
   * The output obeys dv/dt = ω_p (A_OL v_d − v), limited to ±SR, inside the swing and current limits.
   * Integration is exact for a held input (exponential step), so it is stable at any time step.
   */
  K.runAmp = function (o) {
    const m = o.m;
    const Gn = o.Gn;
    const b = 1 / Gn;
    const a = o.inv ? -(1 - b) : 1;
    const wp = (TAU * m.GBW) / m.Aol;
    const k = wp * (m.Aol * b + 1);
    const vsatV = K.VSUP - m.head;
    const vsatI = o.RL > 0 ? m.Ilim * o.RL : Infinity;
    const vsat = Math.min(vsatV, vsatI);
    const T = 1 / o.f;
    // square waves get finer steps when the edges are fast compared with the period, so rise times are accurate
    const nPer = Math.max(o.nPer || 480, o.wave === 'square' ? Math.round(K.clamp(T * k * 12, 480, 20000)) : 0);
    const dt = T / nPer;
    const keep = o.keep || 2;
    const periods = Math.round(K.clamp(Math.ceil(7 / (k * T)) + keep + 1, keep + 2, 400));
    const decay = Math.exp(-k * dt);
    const srdt = m.SR * dt;
    const vos = o.vos || 0;
    const wave = o.wave === 'square'
      ? (t) => (((t / T) % 1 + 1) % 1 < 0.5 ? o.Vp : -o.Vp)
      : (t) => o.Vp * Math.sin(TAU * t / T);
    // start from the linear steady state (sine: phasor value at t = 0; square: the low point of the
    // exponential response) so that even a slowly settling loop is shown in steady state
    const dc = (wp * m.Aol * vos) / k;
    let v;
    if (o.wave === 'square') v = dc - ((wp * m.Aol * a * o.Vp) / k) * Math.tanh((k * T) / 4);
    else v = dc + o.Vp * K.acl(m, o.f, Gn, o.inv).im;
    v = K.clamp(v, -vsat, vsat);
    const tOut = [], vinOut = [], voutOut = [];
    let slewSteps = 0, clipSteps = 0;
    const start = (periods - keep) * nPer;
    for (let n = 0; n < periods * nPer; n++) {
      const t = (n + 0.5) * dt;
      const vin = wave(t);
      const target = (wp * m.Aol * (a * vin + vos)) / k;
      let vn = target + (v - target) * decay;
      let dv = vn - v;
      let slewing = false;
      if (dv > srdt) { dv = srdt; slewing = true; }
      else if (dv < -srdt) { dv = -srdt; slewing = true; }
      v += dv;
      let clipped = false;
      if (v > vsat) { v = vsat; clipped = true; }
      else if (v < -vsat) { v = -vsat; clipped = true; }
      if (n >= start) {
        tOut.push((n - start + 1) * dt);
        vinOut.push(wave((n + 1) * dt - 1e-12 * T));
        voutOut.push(v);
        if (slewing && !clipped) slewSteps++;
        if (clipped) clipSteps++;
      }
    }
    // measurements over the last whole period
    const nLast = nPer;
    const from = voutOut.length - nLast;
    let lo = Infinity, hi = -Infinity, sum = 0, maxSlope = 0;
    for (let i = from; i < voutOut.length; i++) {
      lo = Math.min(lo, voutOut[i]);
      hi = Math.max(hi, voutOut[i]);
      sum += voutOut[i];
      if (i > from) maxSlope = Math.max(maxSlope, Math.abs(voutOut[i] - voutOut[i - 1]) / dt);
    }
    const mean = sum / nLast;
    // 10–90 % rise time of a square response (first rising edge in the last period)
    let rise = NaN;
    if (o.wave === 'square' && hi - lo > 1e-9) {
      const l10 = lo + 0.1 * (hi - lo), l90 = lo + 0.9 * (hi - lo);
      let t10 = null;
      // start half a period early, so the rising edge at the start of the last period is caught whole
      for (let i = Math.max(1, from - Math.floor(nLast / 2)); i < voutOut.length; i++) {
        if (t10 == null && voutOut[i - 1] < l10 && voutOut[i] >= l10) t10 = tOut[i - 1] + ((l10 - voutOut[i - 1]) / (voutOut[i] - voutOut[i - 1])) * dt;
        if (t10 != null && voutOut[i - 1] < l90 && voutOut[i] >= l90) {
          rise = tOut[i - 1] + ((l90 - voutOut[i - 1]) / (voutOut[i] - voutOut[i - 1])) * dt - t10;
          break;
        }
      }
    }
    return {
      t: tOut, vin: vinOut, vout: voutOut, T, dt, k, f3: k / TAU, vsat, vsatV, vsatI, a,
      voutPP: hi - lo, voutHi: hi, voutLo: lo, mean, maxSlope, rise,
      slewFrac: slewSteps / Math.max(1, tOut.length), clipFrac: clipSteps / Math.max(1, tOut.length),
    };
  };

  /* ================================================================ long-tailed pair
   * Two matched NPN transistors (I_E = I_S e^{V_BE/V_T}, β = 150) share a tail.
   * p: {VB1, VB2, VCC, VEE (positive number), RC1, RC2, tail:'res'|'src', RE, I0, Ro}
   * The emitter node V_E is solved so that I_E1 + I_E2 equals the tail current.
   */
  K.PAIR_IS = 7e-16; // gives V_BE ≈ 0.70 V at 1 mA with V_T = 25 mV
  K.PAIR_BETA = 150;
  K.pair = function (p) {
    const VT = K.VT, IS = K.PAIR_IS;
    const tailI = p.tail === 'src' ? (ve) => p.I0 + (ve + p.VEE) / p.Ro : (ve) => Math.max(0, (ve + p.VEE) / p.RE);
    const vbMax = Math.max(p.VB1, p.VB2);
    // emitter current sum written to avoid overflow: IS e^{(vbMax−ve)/VT} (e^{(VB1−vbMax)/VT} + e^{(VB2−vbMax)/VT})
    const s = Math.exp((p.VB1 - vbMax) / VT) + Math.exp((p.VB2 - vbMax) / VT);
    const f = (ve) => {
      const x = (vbMax - ve) / VT;
      const ie = x > 700 ? Infinity : IS * Math.exp(x) * s;
      return ie - tailI(ve);
    };
    let lo = -p.VEE - 1, hi = vbMax;
    for (let k = 0; k < 120; k++) {
      const mid = (lo + hi) / 2;
      if (f(mid) > 0) lo = mid;
      else hi = mid;
    }
    const VE = (lo + hi) / 2;
    const IT = tailI(VE);
    const w1 = Math.exp((p.VB1 - vbMax) / VT) / s;
    const IE1 = IT * w1, IE2 = IT * (1 - w1);
    const al = K.PAIR_BETA / (K.PAIR_BETA + 1);
    const IC1 = al * IE1, IC2 = al * IE2;
    let VC1 = p.VCC - IC1 * p.RC1, VC2 = p.VCC - IC2 * p.RC2;
    const sat1 = VC1 < p.VB1 - 0.4, sat2 = VC2 < p.VB2 - 0.4;
    return { VE, IT, IE1, IE2, IC1, IC2, IB1: IE1 - IC1, IB2: IE2 - IC2, VC1, VC2, Vout: VC2 - VC1, sat: sat1 || sat2, frac1: w1 };
  };
  /** Small-signal gains of a pair around (Vcm, Vd): single-ended at collector 2 and differential (C2 − C1). */
  K.pairGains = function (p, Vcm, Vd) {
    const at = (cm, d) => K.pair(Object.assign({}, p, { VB1: cm + d / 2, VB2: cm - d / 2 }));
    const h = 1e-4, hc = 1e-3;
    const dp = at(Vcm, Vd + h), dm = at(Vcm, Vd - h);
    const cp = at(Vcm + hc, Vd), cm = at(Vcm - hc, Vd);
    const Ad1 = (dp.VC2 - dm.VC2) / (2 * h);
    const AdD = (dp.Vout - dm.Vout) / (2 * h);
    const Acm1 = (cp.VC2 - cm.VC2) / (2 * hc);
    const AcmD = (cp.Vout - cm.Vout) / (2 * hc);
    return { Ad1, AdD, Acm1, AcmD };
  };

  /* ================================================================ scope with reference traces */
  /**
   * D.scope plus dashed traces drawn with the same mapping. o: as D.scope, traces may carry {dash: true}.
   * Returns the screen rectangle and a mapping {X(t), Y(v, k)}.
   */
  K.scope = function (g, r, o) {
    const T = EL.theme();
    const solid = o.traces.filter((tr) => !tr.dash);
    D.scope(g, r, Object.assign({}, o, { traces: solid.map((tr) => Object.assign({}, tr, { label: null })) }));
    const divY = o.divY || 8;
    const map = {
      X: (t) => r.x + ((t - (o.t0 || 0)) / o.tSpan) * r.w,
      Y: (v, tr) => r.y + r.h / 2 - (tr.offsetDiv || 0) * (r.h / divY) - (v / tr.vPerDiv) * (r.h / divY),
    };
    g.save();
    D.roundRect(g, r.x, r.y, r.w, r.h, 8);
    g.clip();
    o.traces.filter((tr) => tr.dash).forEach((tr) => {
      g.strokeStyle = tr.color;
      g.lineWidth = tr.width || 1.4;
      g.setLineDash([5, 4]);
      g.globalAlpha = 0.75;
      g.beginPath();
      const N = Math.max(60, Math.floor(r.w / 2));
      for (let i = 0; i <= N; i++) {
        const tt = (o.t0 || 0) + (i / N) * o.tSpan;
        const x = map.X(tt), y = map.Y(tr.fn(tt), tr);
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 1;
    });
    // trace labels with a dark backing so they read over the grid in both themes
    let ly = r.y + 12;
    o.traces.forEach((tr) => {
      if (!tr.label) return;
      D.label(g, tr.label, r.x + 8, ly, { size: 10.5, mono: true, bold: true, color: tr.color, bg: 'rgba(0,0,0,0.45)', pad: 2 });
      ly += 17;
    });
    // ground markers on the left edge
    o.traces.filter((tr) => !tr.dash && tr.marker).forEach((tr) => {
      const yy = map.Y(0, tr);
      if (yy < r.y + 4 || yy > r.y + r.h - 4) return;
      g.fillStyle = tr.color;
      g.beginPath();
      g.moveTo(r.x, yy - 5);
      g.lineTo(r.x + 8, yy);
      g.lineTo(r.x, yy + 5);
      g.closePath();
      g.fill();
    });
    g.restore();
    return map;
  };

  /** Measurement box in the top-right corner of a scope screen. lines: [[name, value, color]]. */
  K.measBox = function (g, r, lines, w) {
    const T = EL.theme();
    const bw = w || 132;
    const bx = r.x + r.w - bw - 6, by = r.y + 6;
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.55)';
    D.roundRect(g, bx, by, bw, lines.length * 15 + 7, 5);
    g.fill();
    g.restore();
    lines.forEach(([a, val, col], k) => {
      D.label(g, a, bx + 7, by + 11 + k * 15, { size: 10.5, mono: true, bold: true, color: col });
      D.label(g, val, bx + bw - 7, by + 11 + k * 15, { size: 10.5, mono: true, align: 'right', color: T.scopeText });
    });
  };

  /** Badge under a scope screen (channel scale etc.). Returns its width. */
  K.badge = function (g, text, x, y, color, align) {
    const T = EL.theme();
    return D.label(g, text, x, y, { size: 10.5, mono: true, bold: true, color, bg: T.dark ? T.scopeBg : K.alpha(T.scopeBg, 0.92), pad: 3, align: align || 'left' });
  };

  /** 1-2-5 volts/div so that `peak` fills about `divs` divisions. */
  K.vdiv = (peak, divs) => K.niceCeil(Math.max(1e-6, Math.abs(peak)) / (divs || 3.2));

  /** Short time label: 0.2 ms, 5 µs… */
  K.tLabel = (s) => EL.util.fmt(s, 's', { notation: 'engineering', digits: 2 });

  /* ================================================================ lesson figures (builder)
   * K.fig(width, height, ariaLabel) -> the builder of EL.dcFigs (content/analog/dc/figs.js: wire, line, res, bat,
   * isrc, acsrc, meter, dot, term, gnd, opamp, text, arrow, flow, loop, box, panel, plot, raw, svg) with the parts
   * this folder needs, so that its figures look like those of the DC, semiconductor and device lessons. One unit
   * is one pixel at the natural width; every color is a CSS variable (b.C).
   *   b.text(x, y, s, q)              as in EL.dcFigs, plus q.halo (a page-colored outline, for labels on a plot)
   *   b.path(d, q), b.rect(x, y, w, h, q), b.circle(x, y, r, q), b.poly(points, q)
   *                                   q: {c stroke ('none' for none), w, fill, dash, op, fop, r (corner), cap}
   *   b.trace(points, q)              a curve through [x, y] points (accent, 2.4 px unless q says otherwise)
   *   b.area(points, q)               filled region; q: {c, op}
   *   b.cap(x1, y1, x2, y2, q)        capacitor between two points
   *   b.diode(x1, y1, x2, y2, q)      diode, anode -> cathode
   *   b.npn(x, y, q) -> {b, c, e}     transistor centered at (x, y); q: {s size, mirror (base lead to the right),
   *                                   pnp, flip (emitter on top), lead}
   *   b.rail(x1, x2, y, label, q)     supply rail with its label; q: {c, a: 'l' | 'r' (label at that end), below}
   *   b.cur(x1, y1, x2, y2, q)        current arrow (analog color)
   *   b.mark(x, y, q), b.ring(x, y, q)   filled / open point on a plot; q: {c, r}
   *   b.block(x, y, w, h, title, sub, q)   a stage of a block diagram; q: {c, fill, tc, sz}
   *   b.dim(x1, y1, x2, y2, label, q) a dimension line with arrowheads at both ends and a label; q: {c, off, sz, b}
   *   b.lines(x, y, [text, …], q)     several lines of text; q as for b.text plus lh (line height)
   *   b.vtext(x, y, s, q)             plain text turned to read upward, centered on (x, y): a y-axis title
   *   b.wave(r, fn, q) -> {X, Y}      fn(u), u = 0…1, drawn across the rectangle r {x, y, w, h} on the scale
   *                                   q.lo…q.hi; q: {c, w, dash, n, clip (default true)}
   *   b.strip(x, y, w, h, title, sc, q)   one strip of a waveform figure: frame, title, labeled levels;
   *                                   sc: {lo, hi, ticks: [[value, label, dashed]]}; returns {x, y, w, h, lo, hi}
   *   b.stage(x, y, o) -> g           op-amp with R_i into its − input and R_f over the top; o: {h, ri, riv, rf,
   *                                   rfv, label, lenI}; g: {A, xn (− node), xl (left end of R_i), xo, yT, yM, yP, y}
   *   b.named(x, y, name, value)      a part's name with its value beside it
   *   b.outTerm(g, label, len), b.drop(x, y, dy)   output terminal of a stage; a wire down to a ground symbol
   */
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  K.fig = function (W, H, aria) {
    const b = EL.dcFigs.start(W, H, aria);
    const C = b.C;
    const style = (q, dflt) =>
      'fill:' + (q.fill || 'none') + ';stroke:' + (q.c || dflt || C.ink) + ';stroke-width:' + (q.w == null ? 2 : q.w) +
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
    b.trace = (pts, q) => b.path('M' + pts.map(pt).join('L'), Object.assign({ c: C.accent, w: 2.4 }, q || {}));
    b.area = (pts, q) => b.poly(pts, { fill: (q && q.c) || C.accent, c: 'none', w: 0, fop: q && q.op != null ? q.op : 0.1 });
    // the text of EL.dcFigs with one more option, q.halo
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
      b.wire([[B[0] + g.nx * s, B[1] + g.ny * s], [B[0] - g.nx * s, B[1] - g.ny * s]], { c, w: 2.8 });
    };
    b.npn = (x, y, q) => {
      q = q || {};
      const s = q.s || 22, c = q.c || C.ink, ld = q.lead == null ? 12 : q.lead;
      const sx = q.mirror ? -1 : 1, sy = q.flip ? -1 : 1;
      const P = (px, py) => [x + sx * px, y + sy * py];
      const bx = -s * 0.3, cx = s * 0.45;
      b.circle(x, y, s, { fill: C.bg, c: C.line, w: 1.5 });
      b.wire([P(-s - ld, 0), P(bx, 0)], { c: q.wire });
      b.wire([P(bx, -s * 0.55), P(bx, s * 0.55)], { c, w: 4, cap: 'butt' });
      b.wire([P(bx, -s * 0.2), P(cx, -s * 0.68), P(cx, -s - ld)], { c: q.wire });
      const e0 = P(bx, s * 0.2), e1 = P(cx, s * 0.68);
      b.line(e1[0], e1[1], P(cx, s + ld)[0], P(cx, s + ld)[1], { c: q.wire });
      if (q.pnp) {
        b.line(e0[0], e0[1], e1[0], e1[1], { c: q.wire });
        const g = geo(e1[0], e1[1], e0[0], e0[1]);
        b.arrow(e0[0] - g.ux * 11, e0[1] - g.uy * 11, e0[0] - g.ux * 1.5, e0[1] - g.uy * 1.5, { c, w: 2, head: 9 });
      } else b.arrow(e0[0], e0[1], e1[0], e1[1], { c, w: 2, head: 9 });
      return { b: P(-s - ld, 0), c: P(cx, -s - ld), e: P(cx, s + ld) };
    };
    b.rail = (x1, x2, y, label, q) => {
      q = q || {};
      b.line(x1, y, x2, y, { c: C.ink, w: 2.6 });
      if (!label) return;
      const col = q.c || (/^[−-]/.test(label) ? C.neg : C.pos);
      if (q.a === 'l') b.text(x1 - 8, y + 4.5, label, { a: 'r', sz: 13, b: 1, c: col });
      else if (q.a === 'r') b.text(x2 + 8, y + 4.5, label, { a: 'l', sz: 13, b: 1, c: col });
      else b.text((x1 + x2) / 2, q.below ? y + 19 : y - 9, label, { sz: 13, b: 1, c: col });
    };
    b.cur = (x1, y1, x2, y2, q) => b.arrow(x1, y1, x2, y2, Object.assign({ c: C.analog, w: 2, head: 8 }, q || {}));
    b.mark = (x, y, q) => b.circle(x, y, (q && q.r) || 5, { fill: (q && q.c) || C.accent, c: C.bg, w: 1.5 });
    b.ring = (x, y, q) => b.circle(x, y, (q && q.r) || 4.5, { fill: C.bg, c: (q && q.c) || C.accent, w: 2 });
    b.block = (x, y, w, h, title, sub, q) => {
      q = q || {};
      b.rect(x, y, w, h, { c: q.c || C.ink, fill: q.fill || C.panel, r: 8, w: q.w || 2 });
      const lines = String(title).split('\n');
      const subs = sub ? String(sub).split('\n') : [];
      const lh = 16, total = lines.length * lh + subs.length * 15;
      let ty = y + h / 2 - total / 2 + 12;
      lines.forEach((ln) => {
        b.text(x + w / 2, ty, ln, { sz: q.sz || 13.5, b: 1, c: q.tc || C.ink });
        ty += lh;
      });
      subs.forEach((ln) => {
        b.text(x + w / 2, ty, ln, { sz: 12, c: C.muted });
        ty += 15;
      });
    };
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
      (sc.ticks || []).forEach(([v, lab, dash]) => {
        const yy = y + h * (1 - (v - sc.lo) / (sc.hi - sc.lo));
        b.line(x, yy, x + w, yy, { c: dash ? C.muted : C.grid, w: 1, dash: dash ? '4 4' : null });
        if (lab) b.text(x - 8, yy + 4, lab, { a: 'r', sz: 12, c: C.muted });
      });
      return { x, y, w, h, lo: sc.lo, hi: sc.hi };
    };
    b.wave = (r, fn, q) => {
      q = Object.assign({ lo: r.lo, hi: r.hi }, q || {});
      const n = q.n || 240;
      const X = (u) => r.x + u * r.w;
      const Y = (v) => r.y + r.h - ((v - q.lo) / (q.hi - q.lo)) * r.h;
      const pts = [];
      for (let k = 0; k <= n; k++) {
        const u = k / n;
        let v = fn(u);
        if (q.clip !== false) v = Math.max(q.lo, Math.min(q.hi, v));
        pts.push([X(u), Y(v)]);
      }
      b.trace(pts, { c: q.c || C.accent, w: q.w || 2.4, dash: q.dash });
      return { X, Y };
    };
    /* An op-amp with R_i into its − input and R_f over the top; (x, y) is the middle of the triangle's left edge.
     * o: {h, ri, riv, rf, rfv (names and values), label, lenI (length of R_i with its leads)}. Returns the
     * points to connect and label. */
    b.stage = (x, y, o) => {
      o = o || {};
      const h = o.h || 84;
      const A = b.opamp(x, y, { h, label: o.label });
      const xn = x - 30, xl = xn - (o.lenI || 92), xo = A.out[0] + 30, yT = y - h / 2 - 30;
      b.res(xl, A.inv[1], xn, A.inv[1]);
      b.line(xn, A.inv[1], x, A.inv[1]);
      b.dot(xn, A.inv[1]);
      b.line(xn, A.inv[1], xn, yT);
      b.res(xn, yT, xo, yT);
      b.line(xo, yT, xo, y);
      b.line(A.out[0], y, xo, y);
      b.dot(xo, y);
      if (o.ri) b.named((xl + xn) / 2, A.inv[1] - 14, o.ri, o.riv);
      if (o.rf) b.named((xn + xo) / 2, yT - 14, o.rf, o.rfv);
      return { A, xn, xl, xo, yT, yM: A.inv[1], yP: A.non[1], y };
    };
    /* A part's name, or its name and value side by side, centered on x. */
    b.named = (x, y, name, value) => {
      if (value) {
        b.text(x - 3, y, name, { a: 'r', b: 1, sz: 13.5 });
        b.text(x + 3, y, value, { a: 'l', sz: 12.5, c: C.muted });
      } else b.text(x, y, name, { b: 1, sz: 13.5 });
    };
    /* Output terminal of a stage g (from b.stage); returns its x. */
    b.outTerm = (g, label, len) => {
      const xe = g.xo + (len || 34);
      b.line(g.xo, g.y, xe, g.y, { c: C.accent });
      b.term(xe, g.y, { c: C.accent });
      if (label) b.text(xe + 10, g.y + 5, label, { a: 'l', b: 1, c: C.accent });
      return xe;
    };
    /* A wire dropping dy from (x, y) to a ground symbol. */
    b.drop = (x, y, dy) => {
      b.line(x, y, x, y + (dy || 0));
      b.gnd(x, y + (dy || 0));
    };
    return b;
  };
})();
