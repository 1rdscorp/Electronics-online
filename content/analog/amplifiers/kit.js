/* Transistor amplifiers — shared helpers for the sims and figures of this folder (EL.ampKit).
 *   models:  a large-signal NPN (Ebers–Moll transport model) and a solver for a common-emitter
 *            stage with voltage-divider bias, coupling and bypass capacitors (quasi-static AC);
 *   drawing: BJT / FET symbols for canvas (any orientation), small plotting helpers;
 *   figures: A.fig, the lesson-figure builder of this folder (the look of EL.semiKit.fig and EL.dev2Kit.fig
 *            with amplifier parts), A.configsFig, and A.svg, an older small SVG schematic kit kept for the
 *            folders that still build on it.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = (EL.ampKit = {});
  const TAU = Math.PI * 2;

  A.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  A.alpha = (c, a) => EL.acKit.alpha(c, a);
  A.par = (a, b) => (!(a > 0) ? b : !(b > 0) ? a : (a * b) / (a + b));
  A.niceCeil = (x) => EL.acKit.niceCeil(x);
  /** Values of an E-series between lo and hi. */
  A.eseries = (lo, hi, s) => EL.acKit.eseries(lo, hi, s || 'E12');
  A.nearestIndex = (list, v) => EL.acKit.nearestIndex(list, v);

  /** Bisection root of an increasing (dir=+1) or decreasing (dir=−1) function. */
  A.bisect = function (f, lo, hi, tol, maxIt) {
    tol = tol || 1e-7;
    maxIt = maxIt || 80;
    const flo = f(lo);
    const up = f(hi) > flo;
    for (let k = 0; k < maxIt && hi - lo > tol; k++) {
      const mid = (lo + hi) / 2;
      const fm = f(mid);
      if ((fm > 0) === up) hi = mid;
      else lo = mid;
    }
    return (lo + hi) / 2;
  };

  /* ------------------------------------------------------------------ BJT model
   * Transport form of Ebers–Moll with V_T = 25 mV, so that the textbook rule r'e = 25 mV / I_E
   * is exactly the small-signal slope of the model. u = V_BE, w = V_BC.
   */
  A.VT = 0.025;
  A.NPN = { IS: 2e-15, bF: 150, bR: 2 };
  const ex = (x) => Math.exp(Math.min(x / A.VT, 80));
  A.ebers = function (u, w, P) {
    P = P || A.NPN;
    const eu = ex(u);
    const ew = ex(w);
    const IC = P.IS * (eu - ew) - (P.IS / P.bR) * (ew - 1);
    const IB = (P.IS / P.bF) * (eu - 1) + (P.IS / P.bR) * (ew - 1);
    return { IC, IB, IE: IC + IB };
  };

  /**
   * One BJT with Thevenin base drive and emitter / collector networks:
   *   base:      Vbb through Rbb
   *   emitter:   V_E = Ve0 + I_E·Re
   *   collector: V_C = Vcc − I_C·Rc
   * Returns node voltages and currents. Valid in cutoff, active and saturation.
   */
  A.solveStage = function (c, P) {
    P = P || A.NPN;
    const Vbb = c.Vbb, Rbb = c.Rbb, Ve0 = c.Ve0 || 0, Re = c.Re, Vcc = c.Vcc, Rc = c.Rc;
    const wLo = -(Math.abs(Vcc) + Math.abs(Vbb) + Math.abs(Ve0) + 10);
    const VT = A.VT;
    let wGuess = null;
    let last = null;
    // inner: V_BC for a given V_BE (F2 falls steadily as w rises) — safeguarded Newton
    const inner = (u) => {
      const eu = ex(u);
      let lo = wLo, hi = 1.0;
      let w = wGuess != null && wGuess > lo && wGuess < hi ? wGuess : u - Vcc / 2;
      if (!(w > lo && w < hi)) w = (lo + hi) / 2;
      for (let k = 0; k < 120; k++) {
        const ew = ex(w);
        const IC = P.IS * (eu - ew) - (P.IS / P.bR) * (ew - 1);
        const IE = P.IS * (eu - ew) + (P.IS / P.bF) * (eu - 1);
        const f = Ve0 + IE * Re + u - w - Vcc + IC * Rc;
        if (f > 0) lo = w;
        else hi = w;
        if (Math.abs(f) < 1e-11 || hi - lo < 1e-10) break;
        const d = -1 - (P.IS * ew / VT) * (Re + Rc * (1 + 1 / P.bR));
        let wn = w - f / d;
        if (!(wn > lo && wn < hi)) wn = (lo + hi) / 2;
        if (Math.abs(wn - w) < 1e-11) { w = wn; break; }
        w = wn;
      }
      wGuess = w;
      return w;
    };
    const F1 = (u) => {
      const w = inner(u);
      const m = A.ebers(u, w, P);
      last = { u, w, m };
      return Ve0 + m.IE * Re + u - Vbb + m.IB * Rbb;
    };
    // outer: V_BE (F1 rises with u) — Illinois false position inside a bracket
    let a = Math.min(-1, Vbb - Ve0 - 1), b = 1.0;
    let fa = F1(a), fb = F1(b);
    let side = 0;
    let x = a;
    for (let k = 0; k < 200; k++) {
      x = (a * fb - b * fa) / (fb - fa);
      if (!(x > a && x < b)) x = (a + b) / 2;
      const fx = F1(x);
      if (Math.abs(fx) < 1e-10 || b - a < 1e-10) break;
      if (fx > 0) {
        b = x; fb = fx;
        if (side === 1) fa /= 2;
        side = 1;
      } else {
        a = x; fa = fx;
        if (side === -1) fb /= 2;
        side = -1;
      }
    }
    if (!last || last.u !== x) F1(x);
    const { u, w, m } = last;
    const VE = Ve0 + m.IE * Re;
    const VB = VE + u;
    const VC = VB - w;
    return { VB, VE, VC, VBE: u, VCE: VC - VE, IB: m.IB, IC: m.IC, IE: m.IE };
  };

  /**
   * Common-emitter stage with voltage-divider bias.
   * p: {VCC, R1, R2, RC, RE1 (unbypassed), RE2 (bypassable), bypass, RL (0 = no load), Rs, vs (peak), N}
   * The coupling and bypass capacitors are taken as large (short circuits at the signal frequency):
   * in the AC solution each is a fixed voltage source equal to its DC voltage.
   */
  A.ceStage = function (p) {
    const N = p.N || 200;
    const RTH = (p.R1 * p.R2) / (p.R1 + p.R2);
    const VTH = (p.VCC * p.R2) / (p.R1 + p.R2);
    const dc = A.solveStage({ Vbb: VTH, Rbb: RTH, Ve0: 0, Re: p.RE1 + p.RE2, Vcc: p.VCC, Rc: p.RC });
    const VX = dc.IE * p.RE2; // voltage across the bypassed part = bypass capacitor voltage
    const Ve0 = p.bypass ? VX : 0;
    const Re = p.bypass ? p.RE1 : p.RE1 + p.RE2;
    const Rbb = 1 / (1 / RTH + 1 / p.Rs);
    const load = p.RL > 0;
    const Rc = load ? A.par(p.RC, p.RL) : p.RC;
    const Vcc = load ? (p.VCC / p.RC + dc.VC / p.RL) * Rc : p.VCC;
    const at = (vsrc) => {
      const Vbb = (VTH / RTH + (vsrc + dc.VB) / p.Rs) * Rbb;
      return A.solveStage({ Vbb, Rbb, Ve0, Re, Vcc, Rc });
    };
    const wave = [];
    for (let k = 0; k < N; k++) {
      const th = (k / N) * TAU;
      const vsrc = p.vs * Math.sin(th);
      const r = at(vsrc);
      wave.push({ th, vs: vsrc, vin: r.VB - dc.VB, vout: r.VC - dc.VC, VC: r.VC, VE: r.VE, IC: r.IC, IE: r.IE, VCE: r.VCE });
    }
    const mm = (key) => {
      let lo = Infinity, hi = -Infinity;
      wave.forEach((s) => { lo = Math.min(lo, s[key]); hi = Math.max(hi, s[key]); });
      return [lo, hi];
    };
    const [vinLo, vinHi] = mm('vin');
    const [voLo, voHi] = mm('vout');
    const [icLo] = mm('IC');
    const [vceLo] = mm('VCE');
    const cutoff = icLo < 0.05 * dc.IC;
    const sat = vceLo < 0.3;
    // distortion: residual after removing the fundamental, relative to the fundamental (rms)
    let a1 = 0, b1 = 0, mean = 0;
    wave.forEach((s) => { mean += s.vout; a1 += s.vout * Math.sin(s.th); b1 += s.vout * Math.cos(s.th); });
    mean /= N; a1 *= 2 / N; b1 *= 2 / N;
    let tot = 0;
    wave.forEach((s) => (tot += (s.vout - mean) ** 2));
    tot /= N;
    const fund = (a1 * a1 + b1 * b1) / 2;
    const thd = fund > 1e-18 ? Math.sqrt(Math.max(0, tot - fund) / fund) : 0;
    const re = A.VT / dc.IE;
    const rE = p.bypass ? p.RE1 : p.RE1 + p.RE2;
    const alpha = dc.IC / dc.IE;
    const gainTheory = (Rc / (re + rE)) * alpha;
    const beta = dc.IB > 0 ? dc.IC / dc.IB : A.NPN.bF;
    const Zbase = (beta + 1) * (re + rE);
    const Zin = 1 / (1 / p.R1 + 1 / p.R2 + 1 / Zbase);
    return {
      dc, wave, VTH, RTH, re, rE, rc: Rc, alpha, beta, Zbase, Zin, gainTheory,
      vinPP: vinHi - vinLo, voutPP: voHi - voLo, voutHi: voHi, voutLo: voLo,
      gain: vinHi - vinLo > 1e-12 ? (voHi - voLo) / (vinHi - vinLo) : 0,
      thd, cutoff, sat,
      clip: cutoff && sat ? 'both' : cutoff ? 'top' : sat ? 'bottom' : 'none',
      /** Generator amplitude (peak) at which clipping starts — found from the two signal peaks. */
      clipStart() {
        const clips = (v) => {
          const neg = at(-v);
          const pos = at(v);
          return neg.IC < 0.05 * dc.IC || pos.VCE < 0.3 || pos.IC < 0.05 * dc.IC || neg.VCE < 0.3;
        };
        let lo = 1e-4, hi = 30;
        if (!clips(hi)) return hi;
        for (let k = 0; k < 40; k++) {
          const mid = Math.sqrt(lo * hi);
          if (clips(mid)) hi = mid;
          else lo = mid;
        }
        return Math.sqrt(lo * hi);
      },
    };
  };

  /** What a multimeter reads from samples over one period: dc = the average, ac = the rms of the rest. */
  A.dcac = function (samples, fn) {
    const xs = samples.map(fn);
    const dc = xs.reduce((a, x) => a + x, 0) / (xs.length || 1);
    return { dc, ac: Math.sqrt(xs.reduce((a, x) => a + (x - dc) * (x - dc), 0) / (xs.length || 1)) };
  };

  /* ------------------------------------------------------------- drawing helpers */
  /**
   * Bipolar transistor symbol on a canvas, centered at (x,y), circle radius s.
   * o: {pnp, flipV (emitter on top), mirror (base on the right), color, glow (0..1), fill}
   * Returns the pin end points {b, c, e}.
   */
  A.bjt = function (g, x, y, s, T, o) {
    o = o || {};
    const sx = o.mirror ? -1 : 1;
    const sy = o.flipV ? -1 : 1;
    const col = o.color || T.wire;
    const bx = -s * 0.32;
    const cx = s * 0.42;
    g.save();
    if (o.glow > 0.01) {
      const gr = g.createRadialGradient(x, y, s * 0.2, x, y, s * 1.9);
      gr.addColorStop(0, A.alpha(T.glow, 0.55 * o.glow));
      gr.addColorStop(1, A.alpha(T.glow, 0));
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, s * 1.9, 0, TAU);
      g.fill();
    }
    g.translate(x, y);
    g.scale(sx, sy);
    g.strokeStyle = col;
    g.fillStyle = o.fill || T.simBg;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, s, 0, TAU);
    g.fill();
    g.stroke();
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-s - 10, 0);
    g.lineTo(bx, 0);
    g.moveTo(bx, -s * 0.22);
    g.lineTo(cx, -s * 0.62);
    g.lineTo(cx, -s - 10);
    g.moveTo(bx, s * 0.22);
    g.lineTo(cx, s * 0.62);
    g.lineTo(cx, s + 10);
    g.stroke();
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(bx, -s * 0.5);
    g.lineTo(bx, s * 0.5);
    g.stroke();
    // emitter arrow: NPN points away from the base, PNP toward it
    const f0 = o.pnp ? 0.75 : 0.25;
    const f1 = o.pnp ? 0.3 : 0.8;
    const P = (f) => [bx + (cx - bx) * f, s * 0.22 + s * 0.4 * f];
    const a0 = P(f0), a1 = P(f1);
    D.arrow(g, a0[0], a0[1], a1[0], a1[1], { color: col, width: 2.4, head: 8 });
    g.restore();
    const pin = (px, py) => [x + sx * px, y + sy * py];
    return { b: pin(-s - 10, 0), c: pin(cx, -s - 10), e: pin(cx, s + 10) };
  };

  /**
   * N-channel FET symbol, centered at (x,y), size s. type 'jfet' | 'emos'.
   * Returns pins {g, d, s} (gate on the left, drain on top, source at the bottom).
   */
  A.fet = function (g, x, y, s, T, o) {
    o = o || {};
    const col = o.color || T.wire;
    const chx = x - s * 0.05;
    g.save();
    g.strokeStyle = col;
    g.lineCap = 'round';
    g.lineWidth = 2.4;
    if (o.type === 'emos') {
      // gate plate, separate from the broken channel
      const gx = chx - 8;
      g.beginPath();
      g.moveTo(x - s - 8, y + s * 0.42);
      g.lineTo(gx, y + s * 0.42);
      g.moveTo(gx, y - s * 0.55);
      g.lineTo(gx, y + s * 0.55);
      g.stroke();
      g.lineWidth = 3.2;
      [[-0.6, -0.25], [-0.13, 0.13], [0.25, 0.6]].forEach(([a, b]) => {
        g.beginPath();
        g.moveTo(chx, y + a * s);
        g.lineTo(chx, y + b * s);
        g.stroke();
      });
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(chx, y - s * 0.42);
      g.lineTo(x + s * 0.5, y - s * 0.42);
      g.lineTo(x + s * 0.5, y - s - 8);
      g.moveTo(chx, y + s * 0.42);
      g.lineTo(x + s * 0.5, y + s * 0.42);
      g.lineTo(x + s * 0.5, y + s + 8);
      g.moveTo(chx, y);
      g.lineTo(x + s * 0.5, y);
      g.lineTo(x + s * 0.5, y + s * 0.42);
      g.stroke();
      g.restore();
      D.arrow(g, x + s * 0.45, y, chx + 3, y, { color: col, width: 2, head: 7 });
      return { g: [x - s - 8, y + s * 0.42], d: [x + s * 0.5, y - s - 8], s: [x + s * 0.5, y + s + 8] };
    }
    // JFET: continuous channel, gate arrow pointing in (n-channel)
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(chx, y - s * 0.62);
    g.lineTo(chx, y + s * 0.62);
    g.stroke();
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(chx, y - s * 0.42);
    g.lineTo(x + s * 0.5, y - s * 0.42);
    g.lineTo(x + s * 0.5, y - s - 8);
    g.moveTo(chx, y + s * 0.42);
    g.lineTo(x + s * 0.5, y + s * 0.42);
    g.lineTo(x + s * 0.5, y + s + 8);
    g.moveTo(x - s - 8, y + s * 0.42);
    g.lineTo(chx - 9, y + s * 0.42);
    g.stroke();
    g.restore();
    D.arrow(g, x - s * 0.7, y + s * 0.42, chx - 1, y + s * 0.42, { color: col, width: 2.4, head: 8 });
    return { g: [x - s - 8, y + s * 0.42], d: [x + s * 0.5, y - s - 8], s: [x + s * 0.5, y + s + 8] };
  };

  /** Signal generator: circle with a horizontal sine, centered at (x,y). */
  A.gen = function (g, x, y, r, T, col) {
    g.save();
    g.fillStyle = T.simBg;
    g.strokeStyle = col || T.wire;
    g.lineWidth = 2.4;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    for (let k = 0; k <= 24; k++) {
      const xx = x - r * 0.6 + (k / 24) * r * 1.2;
      const yy = y - Math.sin((k / 24) * TAU) * r * 0.36;
      k ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
    }
    g.stroke();
    g.restore();
  };

  /** Small horizontal bar meter: label, value text and a fill fraction 0..1. */
  A.bar = function (g, x, y, w, h, frac, color, T, label, value) {
    g.save();
    D.roundRect(g, x, y, w, h, 4);
    g.fillStyle = A.alpha(T.line, T.dark ? 0.5 : 0.35);
    g.fill();
    const f = A.clamp(frac, 0, 1);
    if (f > 0.002) {
      D.roundRect(g, x, y, Math.max(4, w * f), h, 4);
      g.fillStyle = color;
      g.fill();
    }
    g.restore();
    if (label) D.label(g, label, x, y - 8, { size: 11, color: T.muted });
    if (value) D.label(g, value, x + w, y - 8, { size: 11, color: T.ink, mono: true, bold: true, align: 'right' });
  };

  /** Draw a polyline from [x,y] points (with optional dash). */
  A.poly = function (g, pts, color, width, dash) {
    if (pts.length < 2) return;
    g.save();
    g.strokeStyle = color;
    g.lineWidth = width || 2;
    g.lineJoin = 'round';
    if (dash) g.setLineDash(dash);
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
    g.restore();
  };

  /** Engineering formatting shortcuts used by the readouts. */
  A.v = (x) => EL.util.fmt(x, 'V', { notation: 'engineering' });
  A.i = (x) => EL.util.fmt(x, 'A', { notation: 'engineering' });
  A.w = (x) => EL.util.fmt(x, 'W', { notation: 'engineering' });

  /* ----------------------------------------------------------- SVG figure kit
   * Every color is a CSS variable, so the figures follow the light / dark theme.
   */
  const F = (A.svg = {});
  const n = (v) => Math.round(v * 10) / 10;
  F.ink = 'var(--c-ink)';
  F.wireCol = 'var(--c-wire)';
  F.muted = 'var(--c-muted)';
  F.accent = 'var(--c-accent)';
  F.analog = 'var(--c-analog)';
  /** Text; "R_{C}" or "R_C" style subscripts become tspans. o: {anchor, size, weight, color, italic} */
  F.t = function (x, y, s, o) {
    o = o || {};
    const size = o.size || 13;
    const body = String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/_\{([^}]*)\}|_(\S)/g, (m, a, b) => '<tspan dy="' + n(size * 0.28) + '" font-size="' + n(size * 0.74) + '">' + (a != null ? a : b) + '</tspan><tspan dy="' + n(-size * 0.28) + '">​</tspan>');
    return '<text x="' + n(x) + '" y="' + n(y) + '" text-anchor="' + (o.anchor || 'middle') + '" style="font:' + (o.italic ? 'italic ' : '') + (o.weight || 600) + ' ' + size + 'px var(--font-body);fill:' + (o.color || F.ink) + '">' + body + '</text>';
  };
  F.line = (x1, y1, x2, y2, col, w, dash) =>
    '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) + '" style="stroke:' + (col || F.wireCol) + ';stroke-width:' + (w || 2) + ';stroke-linecap:round' + (dash ? ';stroke-dasharray:' + dash : '') + '"/>';
  F.wire = (pts, col, w, dash) =>
    '<polyline points="' + pts.map((p) => n(p[0]) + ',' + n(p[1])).join(' ') + '" style="fill:none;stroke:' + (col || F.wireCol) + ';stroke-width:' + (w || 2) + ';stroke-linejoin:round;stroke-linecap:round' + (dash ? ';stroke-dasharray:' + dash : '') + '"/>';
  F.dot = (x, y, r, col) => '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + (r || 3.2) + '" style="fill:' + (col || F.wireCol) + '"/>';
  F.path = (d, col, w, fill, dash) => '<path d="' + d + '" style="fill:' + (fill || 'none') + ';stroke:' + (col || F.wireCol) + ';stroke-width:' + (w || 2) + ';stroke-linejoin:round;stroke-linecap:round' + (dash ? ';stroke-dasharray:' + dash : '') + '"/>';
  /** Unit vectors helpers for components placed between two points. */
  function frame(x1, y1, x2, y2, body) {
    const L = Math.hypot(x2 - x1, y2 - y1);
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const b = Math.min(body, L);
    const a = (L - b) / 2;
    return { L, ux, uy, nx: -uy, ny: ux, a, b, P: (s, t) => [x1 + ux * s + -uy * t, y1 + uy * s + ux * t] };
  }
  F.res = function (x1, y1, x2, y2, o) {
    o = o || {};
    const f = frame(x1, y1, x2, y2, o.len || 34);
    const pts = [f.P(0, 0), f.P(f.a, 0)];
    const k = 6;
    for (let i = 0; i < k; i++) {
      pts.push(f.P(f.a + ((i + 0.25) * f.b) / k, i % 2 ? 6 : -6));
      pts.push(f.P(f.a + ((i + 0.75) * f.b) / k, i % 2 ? -6 : 6));
    }
    pts.push(f.P(f.a + f.b, 0), f.P(f.L, 0));
    return F.wire(pts, o.color);
  };
  F.cap = function (x1, y1, x2, y2, o) {
    o = o || {};
    const f = frame(x1, y1, x2, y2, o.gap || 7);
    const h = o.plate || 11;
    let s = F.wire([f.P(0, 0), f.P(f.a, 0)], o.color) + F.wire([f.P(f.a + f.b, 0), f.P(f.L, 0)], o.color);
    s += F.wire([f.P(f.a, -h), f.P(f.a, h)], o.color, 2.6);
    s += F.wire([f.P(f.a + f.b, -h), f.P(f.a + f.b, h)], o.color, 2.6);
    return s;
  };
  F.gnd = (x, y, col) =>
    F.line(x, y, x, y + 6, col) + F.line(x - 10, y + 6, x + 10, y + 6, col) + F.line(x - 6, y + 10, x + 6, y + 10, col) + F.line(x - 2.5, y + 14, x + 2.5, y + 14, col);
  F.diode = function (x1, y1, x2, y2, o) {
    o = o || {};
    const f = frame(x1, y1, x2, y2, 16);
    let s = F.wire([f.P(0, 0), f.P(f.a, 0)], o.color) + F.wire([f.P(f.a + f.b, 0), f.P(f.L, 0)], o.color);
    const p1 = f.P(f.a, -8), p2 = f.P(f.a, 8), p3 = f.P(f.a + f.b, 0);
    s += '<polygon points="' + [p1, p2, p3].map((p) => n(p[0]) + ',' + n(p[1])).join(' ') + '" style="fill:' + (o.fill || 'none') + ';stroke:' + (o.color || F.wireCol) + ';stroke-width:2;stroke-linejoin:round"/>';
    s += F.wire([f.P(f.a + f.b, -8), f.P(f.a + f.b, 8)], o.color, 2.4);
    return s;
  };
  /** AC source circle centered at (x,y). */
  F.src = (x, y, r, col) =>
    '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + r + '" style="fill:var(--c-sim-bg);stroke:' + (col || F.wireCol) + ';stroke-width:2"/>' +
    F.path('M' + n(x - r * 0.55) + ' ' + n(y) + ' Q ' + n(x - r * 0.28) + ' ' + n(y - r * 0.7) + ' ' + n(x) + ' ' + n(y) + ' T ' + n(x + r * 0.55) + ' ' + n(y), col || F.wireCol, 1.8);
  /** Arrowhead triangle at (x,y) pointing at angle a (radians). */
  F.head = (x, y, a, col, size) => {
    const s = size || 8;
    const p = (r, t) => n(x + r * Math.cos(t)) + ',' + n(y + r * Math.sin(t));
    return '<polygon points="' + p(0, 0) + ' ' + p(s, a + Math.PI - 0.4) + ' ' + p(s, a + Math.PI + 0.4) + '" style="fill:' + (col || F.wireCol) + '"/>';
  };
  F.arrow = (x1, y1, x2, y2, col, w) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    return F.line(x1, y1, x2 - Math.cos(a) * 5, y2 - Math.sin(a) * 5, col, w || 1.8) + F.head(x2, y2, a, col);
  };
  /**
   * BJT symbol centered at (x,y), radius r. o: {pnp, flipV, mirror}. Returns {s: svg, b, c, e}.
   */
  F.bjt = function (x, y, r, o) {
    o = o || {};
    const sx = o.mirror ? -1 : 1;
    const sy = o.flipV ? -1 : 1;
    const P = (px, py) => [x + sx * px, y + sy * py];
    const bx = -r * 0.32, cx = r * 0.42;
    let s = '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + r + '" style="fill:none;stroke:var(--c-line);stroke-width:1.5"/>';
    s += F.wire([P(-r - 8, 0), P(bx, 0)]);
    s += F.line(...P(bx, -r * 0.5), ...P(bx, r * 0.5), F.ink, 3.6);
    s += F.wire([P(bx, -r * 0.22), P(cx, -r * 0.62), P(cx, -r - 8)]);
    s += F.wire([P(bx, r * 0.22), P(cx, r * 0.62), P(cx, r + 8)]);
    const ang = Math.atan2(sy * r * 0.4, sx * (cx - bx));
    if (o.pnp) {
      const q = P(bx + (cx - bx) * 0.3, r * 0.22 + r * 0.4 * 0.3);
      s += F.head(q[0], q[1], ang + Math.PI, F.ink, 9);
    } else {
      const q = P(bx + (cx - bx) * 0.85, r * 0.22 + r * 0.4 * 0.85);
      s += F.head(q[0], q[1], ang, F.ink, 9);
    }
    return { s, b: P(-r - 8, 0), c: P(cx, -r - 8), e: P(cx, r + 8) };
  };
  /** N-channel FET (type 'jfet' | 'emos') centered at (x,y), size r. Returns {s, g, d, src}. */
  F.fet = function (x, y, r, type) {
    const chx = x - r * 0.05;
    let s = '';
    const dX = x + r * 0.5;
    if (type === 'emos') {
      const gx = chx - 7;
      s += F.wire([[x - r - 8, y + r * 0.42], [gx, y + r * 0.42]]) + F.line(gx, y - r * 0.55, gx, y + r * 0.55, F.ink, 2.4);
      [[-0.6, -0.25], [-0.13, 0.13], [0.25, 0.6]].forEach(([a, b]) => (s += F.line(chx, y + a * r, chx, y + b * r, F.ink, 3.2)));
      s += F.wire([[chx, y - r * 0.42], [dX, y - r * 0.42], [dX, y - r - 8]]);
      s += F.wire([[chx, y + r * 0.42], [dX, y + r * 0.42], [dX, y + r + 8]]);
      s += F.wire([[chx, y], [dX, y], [dX, y + r * 0.42]]);
      s += F.head(chx + 2, y, Math.PI, F.ink, 8);
    } else {
      s += F.line(chx, y - r * 0.62, chx, y + r * 0.62, F.ink, 3.2);
      s += F.wire([[chx, y - r * 0.42], [dX, y - r * 0.42], [dX, y - r - 8]]);
      s += F.wire([[chx, y + r * 0.42], [dX, y + r * 0.42], [dX, y + r + 8]]);
      s += F.wire([[x - r - 8, y + r * 0.42], [chx, y + r * 0.42]]);
      s += F.head(chx - 1, y + r * 0.42, 0, F.ink, 9);
    }
    return { s, g: [x - r - 8, y + r * 0.42], d: [dX, y - r - 8], src: [dX, y + r + 8] };
  };
  /** Loudspeaker symbol: box with the cone opening to the right; terminals at the left. */
  F.speaker = (x, y, col) =>
    '<rect x="' + n(x) + '" y="' + n(y - 9) + '" width="10" height="18" style="fill:none;stroke:' + (col || F.wireCol) + ';stroke-width:2"/>' +
    F.wire([[x + 10, y - 9], [x + 22, y - 19], [x + 22, y + 19], [x + 10, y + 9]], col);
  /** Wrap a figure. */
  F.svg = (w, h, body, label, width) =>
    '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + (width || w) + '" role="img" aria-label="' + label + '">' + body + '</svg>';

  /* ====================================================== lesson figures (builder)
   * A.fig(width, height, ariaLabel) -> builder b. It is EL.dev2Kit.fig (itself EL.semiKit.fig), so the figures of
   * this folder look like those of the semiconductor and device lessons (b.wire, line, path, rect, circle, poly,
   * text, arrow, dot, term, gnd, res, cap, coil, dio, ac, panel, rail, cur, mark, ring, area, lines, axes, curve,
   * svg: see content/analog/semiconductors/kit.js and content/analog/devices2/kit.js), plus the amplifier parts:
   *   b.q(x, y, o) -> {b, c, e}      BJT; o: {pnp, up (emitter at the top), mirror (base on the right),
   *                                  rot: 'down' (base lead down, emitter left, collector right), s, lead, c, lc}
   *   b.jf(x, y, o) -> {g, d, s}     n-channel JFET with the same placement options (o.p: p-channel)
   *   b.mos(x, y, o) -> {g, d, s}    n-channel MOSFET, gate lead to the left; o.dep: depletion type (solid channel)
   *   b.vcc(x1, x2, y, label, o)     supply rail: a bar with its label above (o.below: under it; o.c label color)
   *   b.lab(x, y, name, value, a)    part label with an optional value under it; a: 'l' | 'r'
   *   b.node(x, y, text, o)          marked node with its voltage; o: {a, dx, dy, c}
   *   b.spk(x, y1, y2, o)            loudspeaker between two points on a vertical wire
   *   b.isrc(x, y1, y2, o)           current source on a vertical wire, arrow from y1 toward y2
   *   b.box(x, y, w, h, t1, t2, o)   block of a block diagram with one or two lines of text
   *   b.sig(x, y, w, amp, o)         a short sine as a signal mark; o: {c, n (cycles), inv, w}
   *   b.scale(r, a) -> {X, Y, r}     plot scale without drawn axes (for b.curve on waveform strips)
   */
  A.fig = (W, H, aria) => {
    const b = EL.dev2Kit.fig(W, H, aria);
    const C = b.C;
    const place = (x, y, q) => {
      if (q.rot === 'down') return (px, py) => [x - py, y - px];
      const sx = q.mirror ? -1 : 1, sy = q.up ? -1 : 1;
      return (px, py) => [x + sx * px, y + sy * py];
    };
    const L = (p1, p2, o) => b.line(p1[0], p1[1], p2[0], p2[1], o);
    b.q = (x, y, q) => {
      q = q || {};
      const s = q.s || 22, c = q.c || C.ink, lc = q.lc || C.wire, ld = q.lead == null ? 12 : q.lead;
      const T = place(x, y, q);
      const bx = -s * 0.3, cx = s * 0.45;
      b.circle(x, y, s, { fill: C.bg, c: C.line, w: 1.5 });
      L(T(-s - ld, 0), T(bx, 0), { c: lc });
      L(T(bx, -s * 0.55), T(bx, s * 0.55), { c, w: 4, cap: 'butt' });
      L(T(bx, -s * 0.2), T(cx, -s * 0.68), { c });
      L(T(cx, -s * 0.68), T(cx, -s - ld), { c: lc });
      L(T(cx, s * 0.68), T(cx, s + ld), { c: lc });
      const e0 = T(bx, s * 0.2), e1 = T(cx, s * 0.68);
      if (q.pnp) {
        const d = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
        b.arrow(e1[0], e1[1], e0[0] + ((e1[0] - e0[0]) / d) * 3, e0[1] + ((e1[1] - e0[1]) / d) * 3, { c, w: 2.2, head: 9 });
      } else b.arrow(e0[0], e0[1], e1[0], e1[1], { c, w: 2.2, head: 9 });
      return { b: T(-s - ld, 0), c: T(cx, -s - ld), e: T(cx, s + ld) };
    };
    b.jf = (x, y, q) => {
      q = q || {};
      const s = q.s || 22, c = q.c || C.ink, ld = q.lead == null ? 12 : q.lead;
      const T = place(x, y, q);
      const bx = -s * 0.15, cx = s * 0.45, dy = s * 0.4;
      b.circle(x, y, s, { fill: C.bg, c: C.line, w: 1.5 });
      L(T(bx, -s * 0.62), T(bx, s * 0.62), { c, w: 4, cap: 'butt' });
      b.wire([T(bx, -dy), T(cx, -dy), T(cx, -s - ld)], { c });
      b.wire([T(bx, dy), T(cx, dy), T(cx, s + ld)], { c });
      const A1 = (p1, p2) => b.arrow(p1[0], p1[1], p2[0], p2[1], { c, w: 2.2, head: 9 });
      if (q.p) {
        L(T(bx, dy), T(-s - ld, dy), { c });
        A1(T(bx - 2, dy), T(bx - 15, dy));
      } else {
        L(T(-s - ld, dy), T(bx - 8, dy), { c });
        A1(T(bx - 16, dy), T(bx - 1, dy));
      }
      return { g: T(-s - ld, dy), d: T(cx, -s - ld), s: T(cx, s + ld) };
    };
    b.mos = (x, y, q) => {
      q = q || {};
      const c = q.c || C.ink, ld = q.lead == null ? 22 : q.lead;
      b.line(x - 9, y - 19, x - 9, y + 19, { c, w: 2.6 });
      b.line(x - 9 - ld, y, x - 9, y);
      (q.dep ? [[-25, 25]] : [[-25, -13], [-6, 6], [13, 25]]).forEach((sg) => b.line(x, y + sg[0], x, y + sg[1], { c, w: 3.6, cap: 'butt' }));
      b.wire([[x, y - 19], [x + 24, y - 19]], { c });
      b.line(x + 24, y - 19, x + 24, y - 40);
      b.wire([[x, y + 19], [x + 24, y + 19]], { c });
      b.line(x + 24, y + 19, x + 24, y + 40);
      b.wire([[x + 11, y], [x + 24, y], [x + 24, y + 19]], { c });
      b.arrow(x + 12, y, x + 2, y, { c, w: 2, head: 10 });
      b.dot(x + 24, y + 19, { r: 2.8, c });
      return { g: [x - 9 - ld, y], d: [x + 24, y - 40], s: [x + 24, y + 40] };
    };
    b.vcc = (x1, x2, y, label, q) => {
      q = q || {};
      b.line(x1, y, x2, y, { w: 2.6, c: C.ink });
      if (label) b.text(q.x == null ? (x1 + x2) / 2 : q.x, q.below ? y + 18 : y - 9, label, { sz: 13, c: q.c || (q.below ? C.neg : C.pos), a: q.a });
    };
    b.lab = (x, y, name, val, a, q) => {
      b.text(x, val ? y - 3 : y + 4, name, Object.assign({ a, sz: 13 }, q || {}));
      if (val) b.text(x, y + 13, val, { a, sz: 12, c: C.muted, b: 0 });
    };
    b.node = (x, y, text, q) => {
      q = q || {};
      const c = q.c || C.accent;
      b.circle(x, y, 4, { fill: c, c: 'none', w: 0 });
      if (text) b.text(x + (q.dx == null ? (q.a === 'r' ? -9 : 9) : q.dx), y + (q.dy == null ? 4.5 : q.dy), text, { a: q.a || 'l', sz: q.sz || 13, c, halo: q.halo });
    };
    b.spk = (x, y1, y2, q) => {
      const c = (q && q.c) || C.ink;
      const y = (y1 + y2) / 2;
      b.line(x, y1, x, y - 11);
      b.line(x, y + 11, x, y2);
      b.rect(x - 6, y - 11, 12, 22, { c, w: 2, fill: C.bg });
      b.poly([[x + 6, y - 11], [x + 20, y - 23], [x + 20, y + 23], [x + 6, y + 11]], { c, w: 2, fill: C.bg });
    };
    b.isrc = (x, y1, y2, q) => {
      const c = (q && q.c) || C.ink;
      const y = (y1 + y2) / 2, d = y2 > y1 ? 1 : -1, r = 15;
      b.line(x, y1, x, y - d * r);
      b.line(x, y + d * r, x, y2);
      b.circle(x, y, r, { fill: C.bg, c, w: 2 });
      b.arrow(x, y - d * 9, x, y + d * 10, { c, w: 2, head: 7 });
    };
    b.box = (x, y, w, h, t1, t2, q) => {
      q = q || {};
      b.rect(x, y, w, h, { c: q.c || C.ink, w: 2, r: 8, fill: q.fill || C.bg });
      b.text(x + w / 2, y + h / 2 + (t2 ? -3 : 4.5), t1, { sz: q.sz || 13 });
      if (t2) b.text(x + w / 2, y + h / 2 + 14, t2, { sz: 12, c: C.muted, b: 0 });
    };
    b.sig = (x, y, w, amp, q) => {
      q = q || {};
      const n = q.n || 1, N = 24 * n;
      let d = '';
      for (let k = 0; k <= N; k++) d += (k ? 'L' : 'M') + (Math.round((x + (k / N) * w) * 10) / 10) + ',' + (Math.round((y - (q.inv ? -1 : 1) * amp * Math.sin((k / N) * n * TAU)) * 10) / 10);
      b.path(d, { c: q.c || C.analog, w: q.w || 2.2 });
    };
    b.scale = (r, a) => ({
      X: (v) => r.x + ((v - a.x0) / (a.x1 - a.x0)) * r.w,
      Y: (v) => r.y + r.h - ((v - a.y0) / (a.y1 - a.y0)) * r.h,
      r, a,
    });
    return b;
  };

  /**
   * The three amplifier configurations side by side, bias parts left out: where the signal goes in, where it
   * comes out, and which terminal is grounded for the signal. o: {aria, fet (JFETs), rail, rTop, rBot,
   * panels: [{title, notes: [line, line]} × 3]} in the order common emitter, common collector, common base
   * (or common source, common drain, common gate).
   */
  A.configsFig = (o) => {
    const b = A.fig(744, 326, o.aria);
    const C = b.C;
    o.panels.forEach((p, i) => {
      const px = 4 + i * 248;
      b.panel(px, 4, 240, 318, p.title);
      const yR = 62, yG = 244, xi = px + 36, xo = px + 204;
      const d = o.fet ? b.jf(px + 118, 150) : b.q(px + 118, 150);
      const pin = o.fet ? { i: d.g, t: d.d, m: d.s } : { i: d.b, t: d.c, m: d.e };
      const cx = pin.t[0], yT = pin.t[1] - 8, yM = pin.m[1] + 8;
      b.vcc(cx - 26, cx + 26, yR, o.rail);
      // top terminal: load resistor to the rail (output there), or straight to the rail
      if (i === 1) b.line(cx, pin.t[1], cx, yR);
      else {
        b.res(cx, yR, cx, yT, { len: 30 });
        b.text(cx - 13, (yR + yT) / 2 + 4, o.rTop, { a: 'r', sz: 13 });
        b.line(cx, yT, cx, pin.t[1]);
      }
      // bottom terminal: straight to ground, or a resistor to ground
      if (i === 0) b.line(cx, pin.m[1], cx, yG);
      else {
        b.line(cx, pin.m[1], cx, yM);
        b.res(cx, yM, cx, yG, { len: 30 });
        b.text(cx + 13, (yM + yG) / 2 + 4, o.rBot, { a: 'l', sz: 13 });
      }
      b.gnd(cx, yG);
      // input
      const yIn = i === 2 ? yM : pin.i[1];
      if (i === 2) {
        b.line(pin.i[0], pin.i[1], pin.i[0] - 10, pin.i[1]);
        b.gnd(pin.i[0] - 10, pin.i[1]);
        b.line(xi + 4, yM, cx, yM);
        b.dot(cx, yM);
      } else b.line(xi + 4, yIn, pin.i[0], yIn);
      b.term(xi, yIn);
      b.sig(xi - 14, i === 2 ? yIn + 38 : yIn - 28, 28, 4, { w: 2 });
      b.text(xi, yIn + 20, 'in', { sz: 13, c: C.analog });
      // output
      const yOut = i === 1 ? yM : yT;
      b.line(cx, yOut, xo - 4, yOut);
      b.dot(cx, yOut);
      b.term(xo, yOut);
      b.sig(xo - 16, yOut - (i === 1 ? 28 : 34), 32, i === 1 ? 4 : 11, { inv: i === 0, c: C.accent, w: 2.2 });
      b.text(xo, yOut + 20, 'out', { sz: 13, c: C.accent });
      b.text(px + 120, 288, p.notes[0], { sz: 12.5 });
      b.text(px + 120, 306, p.notes[1], { sz: 12.5, c: C.muted });
    });
    return b.svg();
  };

  /**
   * Glossary link if the term is registered (another area may define it), plain text otherwise.
   * Lesson files load after every analog pack listed before this one, so the check is reliable.
   */
  A.gl = (term, label) => (EL.registry.glossary[String(term).toLowerCase()] ? '[[' + term + (label ? '|' + label : '') + ']]' : label || term);
  /** Lesson link to a lesson that may not be written yet (it still shows as text otherwise). */
  A.lessonLink = (id, label) => '[' + label + '](#lesson-' + id + ')';
})();
