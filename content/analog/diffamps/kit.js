/* Differential, non-ideal and instrumentation amplifiers — helpers shared by the sims and lesson
 * figures of this folder (EL.diffKit).
 *   models:  a BJT long-tailed pair (resistor or current-source tail, large-signal),
 *            four invented-but-realistic op-amp types and a time-domain op-amp with a single pole,
 *            slew-rate limit, output swing and current limit;
 *   drawing: scope with dashed reference traces, Bode axes, value lists;
 *   figures: an SVG op-amp triangle and current source on top of EL.ampKit.svg.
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

  /** Measurement box in the top-right corner of a scope screen. lines: [[name, value, colour]]. */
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

  /* ================================================================ SVG figure kit
   * Adds to EL.ampKit.svg (F): op-amp triangle, current source, battery, labelled boxes.
   */
  const F = AMP.svg;
  const S = (K.svg = Object.create(F));
  const n1 = (v) => Math.round(v * 10) / 10;
  /** Op-amp triangle; (x, y) = middle of the left edge. o: {w, h, flip (+ on top), label}. */
  S.opamp = function (x, y, o) {
    o = o || {};
    const w = o.w || 70, h = o.h || 70;
    const yM = o.flip ? y + h / 4 : y - h / 4, yP = o.flip ? y - h / 4 : y + h / 4;
    let s = '<polygon points="' + n1(x) + ',' + n1(y - h / 2) + ' ' + n1(x + w) + ',' + n1(y) + ' ' + n1(x) + ',' + n1(y + h / 2) + '" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:2.2;stroke-linejoin:round"/>';
    s += F.t(x + 10, yM + 5, '−', { size: 16, color: 'var(--c-neg)' });
    s += F.t(x + 10, yP + 5, '+', { size: 15, color: 'var(--c-pos)' });
    if (o.label) s += F.t(x + w * 0.4, y + 4, o.label, { size: 11, color: F.muted, weight: 500 });
    return { s, inM: [x, yM], inP: [x, yP], out: [x + w, y] };
  };
  /** Current source circle between two points, arrow from (x1,y1) to (x2,y2). */
  S.isrc = function (x1, y1, x2, y2, o) {
    o = o || {};
    const r = o.r || 13;
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    let s = F.wire([[x1, y1], [cx - ux * r, cy - uy * r]]) + F.wire([[cx + ux * r, cy + uy * r], [x2, y2]]);
    s += '<circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + r + '" style="fill:var(--c-sim-bg);stroke:var(--c-wire);stroke-width:2"/>';
    s += F.arrow(cx - ux * r * 0.6, cy - uy * r * 0.6, cx + ux * r * 0.65, cy + uy * r * 0.65, F.ink, 2);
    return s;
  };
  /** Small battery (long plate = +) between two points. */
  S.cell = function (x1, y1, x2, y2, o) {
    o = o || {};
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, gp = 4;
    const nx = -uy, ny = ux;
    const a = [cx - ux * gp, cy - uy * gp], b = [cx + ux * gp, cy + uy * gp];
    let s = F.wire([[x1, y1], a], o.color) + F.wire([b, [x2, y2]], o.color);
    // plate nearer (x1,y1) is long (+) unless o.flip
    const lp = o.flip ? b : a, sp = o.flip ? a : b;
    s += F.line(lp[0] - nx * 11, lp[1] - ny * 11, lp[0] + nx * 11, lp[1] + ny * 11, o.color || F.ink, 2.4);
    s += F.line(sp[0] - nx * 6, sp[1] - ny * 6, sp[0] + nx * 6, sp[1] + ny * 6, o.color || F.ink, 3.6);
    return s;
  };
  /** Dashed rounded box with a caption. */
  S.box = (x, y, w, h, cap) =>
    '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(w) + '" height="' + n1(h) + '" rx="10" style="fill:none;stroke:var(--c-line);stroke-width:1.5;stroke-dasharray:5 4"/>' +
    (cap ? F.t(x + 8, y + h - 8, cap, { anchor: 'start', size: 11, color: F.muted, weight: 500 }) : '');
  S.rect = (x, y, w, h, fill, stroke) =>
    '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(w) + '" height="' + n1(h) + '" rx="8" style="fill:' + (fill || 'var(--c-panel)') + ';stroke:' + (stroke || 'var(--c-line)') + ';stroke-width:1.5"/>';
  /** Polyline through sampled points [[x,y]…]. */
  S.poly = (pts, col, w, dash) =>
    F.path('M' + pts.map((p) => n1(p[0]) + ' ' + n1(p[1])).join(' L'), col, w, null, dash);
})();
