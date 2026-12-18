/* AC networks — sim: rlc-resonance (lab bench)
 * A series RLC circuit or a parallel LC tank on a sine-wave source. Sweep the frequency along the
 * resonance curve (current for series, impedance for parallel) with the half-power points and bandwidth
 * marked, while energy sloshes between the capacitor's electric field and the inductor's magnetic field.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.ac2Kit;
  const TAU = Math.PI * 2;
  const RAD = Math.PI / 180;
  const FMIN = 100;
  const FMAX = 100000;
  const NPOS = 1000;

  EL.sim('rlc-resonance', {
    title: 'RLC resonance: sweep, Q, bandwidth and sloshing energy',
    kind: 'bench',
    category: 'analog',
    subcategory: 'ac-circuits',
    description: 'Sweep the frequency through a series RLC circuit or a parallel LC tank. Watch the current (or impedance) peak at resonance, measure the bandwidth, and see energy swing between the capacitor’s electric field and the coil’s magnetic field.',
    howto:
      '* Drag **Frequency** slowly through the peak. In **Series** the current is largest — and the impedance smallest, just R — where $X_L = X_C$. In **Parallel** it is the other way around: the tank’s impedance peaks and the current from the source dips.\n' +
      '* The dashed horizontal line is **0.707 × the peak** (half power). Where the curve crosses it are the half-power frequencies $f_1$ and $f_2$; the shaded band between them is the **bandwidth**.\n' +
      '* The energy panel shows, moment by moment, how much energy sits in the capacitor’s electric field (green) and in the coil’s magnetic field (purple). At resonance they trade it back and forth and the total stays almost constant.\n' +
      '* Raise **R** (series) or the coil resistance **r** (parallel) to lower Q: the peak gets lower and wider.',
    defaults: { mode: 'series', f: 3000, R: 47, rs: 10, L: 0.01, C: 100e-9, V: 1 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 760 ? Math.max(600, Math.min(720, w * 1.6)) : Math.min(470, Math.max(400, w * 0.38))) });
      const g = c.g;
      const RS = K.eseries(1, 1000, 'E12');
      const RW = [1, 2.2, 4.7, 10, 22, 47, 100];
      const LS = K.eseries(100e-6, 100e-3, 'E6');
      const CS = K.eseries(1e-9, 10e-6, 'E6');
      const VIS = 0.42; // cycles per real second
      let mode = params.mode === 'parallel' ? 'parallel' : 'series';
      let f = Number(params.f);
      let R = Number(params.R);
      let rs = Number(params.rs);
      let L = Number(params.L);
      let C = Number(params.C);
      const V = Number(params.V) || 1;
      let ph = 0;
      let flowPh = { a: 0, c: 0, l: 0 };
      let lastNote = '';
      let logView = false;

      /* ------------------------------------------------------------ model */
      const fr = () => 1 / (TAU * Math.sqrt(L * C));
      function at(ff) {
        const w = TAU * ff;
        const XL = w * L;
        const XC = 1 / (w * C);
        if (mode === 'series') {
          const Z = K.cx(R, XL - XC);
          const I = K.div(K.cx(V, 0), Z);
          return { XL, XC, Z, I, IL: I, IC: I, VR: K.scale(I, R), VL: K.mul(I, K.cx(0, XL)), VC: K.mul(I, K.cx(0, -XC)) };
        }
        const ZL = K.cx(rs, XL);
        const ZC = K.cx(0, -XC);
        const Z = K.par(ZL, ZC);
        const Vs = K.cx(V, 0);
        const IL = K.div(Vs, ZL);
        const IC = K.div(Vs, ZC);
        return { XL, XC, Z, I: K.add(IL, IC), IL, IC, VR: K.cx(0, 0), VL: Vs, VC: Vs };
      }
      /** The quantity plotted on the resonance curve: current (series) or impedance (parallel). */
      const curveVal = (ff) => (mode === 'series' ? K.abs(at(ff).I) : K.abs(at(ff).Z));
      function figures() {
        const f0 = fr();
        const XL0 = TAU * f0 * L;
        if (mode === 'series') {
          const Q = XL0 / R;
          const s = Math.sqrt(1 + 1 / (4 * Q * Q));
          const f1 = f0 * (s - 1 / (2 * Q));
          const f2 = f0 * (s + 1 / (2 * Q));
          return { f0, Q, BW: f2 - f1, f1, f2, peakF: f0, peak: V / R };
        }
        // parallel tank with a lossy coil: find the impedance peak and the half-power points numerically
        const Q = XL0 / rs;
        let best = f0;
        let bestV = curveVal(f0);
        for (let k = -200; k <= 200; k++) {
          const ff = f0 * Math.pow(10, k / 2000);
          const v = curveVal(ff);
          if (v > bestV) { bestV = v; best = ff; }
        }
        const target = bestV / Math.SQRT2;
        const solve = (lo, hi) => {
          // the curve is monotonic between lo and hi; bisection on log f
          let a = Math.log(lo);
          let b = Math.log(hi);
          const fa = curveVal(lo) - target;
          for (let i = 0; i < 60; i++) {
            const m = (a + b) / 2;
            const fm = curveVal(Math.exp(m)) - target;
            if (Math.sign(fm) === Math.sign(fa)) a = m;
            else b = m;
          }
          return Math.exp((a + b) / 2);
        };
        const f1 = solve(best / 50, best);
        const f2 = solve(best, best * 50);
        return { f0, Q, BW: f2 - f1, f1, f2, peakF: best, peak: bestV };
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W;
        const H = c.H;
        if (W >= 760) {
          const lw = Math.max(320, Math.min(430, W * 0.38));
          const ch = Math.round(H * 0.6);
          return {
            narrow: false,
            cir: { x: 6, y: 6, w: lw - 6, h: ch - 8 },
            en: { x: 6, y: ch + 2, w: lw - 6, h: H - ch - 8 },
            cv: { x: lw + 8, y: 6, w: W - lw - 14, h: H - 12 },
          };
        }
        const ch = 230;
        const eh = 128;
        return {
          narrow: true,
          cir: { x: 4, y: 4, w: W - 8, h: ch - 6 },
          en: { x: 4, y: ch + 2, w: W - 8, h: eh - 6 },
          cv: { x: 4, y: ch + eh, w: W - 8, h: H - ch - eh - 4 },
        };
      }

      /* ------------------------------------------------------------ drawing */
      const inst = (z, p) => Math.SQRT2 * K.abs(z) * Math.sin(p + K.arg(z) * RAD);

      function capField(x, y, vertical, k, len) {
        // field arrows between the plates of a capacitor centered at (x, y)
        const T = ctx.theme();
        const n = Math.round(Math.min(1, Math.abs(k)) * 5);
        if (!n) return;
        for (let i = 0; i < n; i++) {
          const o = ((i + 0.5) / n - 0.5) * 26;
          const s = k > 0 ? 1 : -1;
          const col = K.alpha(T.good, 0.45 + 0.5 * Math.min(1, Math.abs(k)));
          if (vertical) D.arrow(g, x + o, y - (len / 2) * s, x + o, y + (len / 2) * s, { color: col, width: 1.4, head: 5 });
          else D.arrow(g, x - (len / 2) * s, y + o, x + (len / 2) * s, y + o, { color: col, width: 1.4, head: 5 });
        }
      }

      function drawCircuit(T, b, m, fig) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: mode === 'series' ? 'SERIES RLC' : 'PARALLEL LC TANK' });
        const xs = b.x + Math.max(32, b.w * 0.11);
        const yT = b.y + 56;
        const yB = b.y + b.h - 38;
        const midY = (yT + yB) / 2;
        const sr = 16;
        const wc = T.wire;
        // rms values for the multimeter (the source gives V rms)
        const Iac = K.abs(m.I);
        const ILac = K.abs(m.IL);
        D.acSource(g, xs, midY - sr - 2, xs, midY + sr + 2, { r: sr, vac: V, iac: Iac });
        D.label(g, V + ' V', xs + sr + 6, midY - 8, { size: 11, mono: true, bold: true, color: T.accent });
        D.label(g, ctx.fmt(f, 'Hz'), xs + sr + 6, midY + 8, { size: 11, mono: true, color: T.ink });
        const Ipk = Math.SQRT2 * Math.max(K.abs(m.IL), K.abs(m.IC), 1e-12);
        if (mode === 'series') {
          const xL = b.x + b.w - Math.max(40, b.w * 0.13);
          const xR1 = xs + 30;
          const xR2 = xR1 + Math.min(110, (xL - xR1) * 0.5);
          D.wire(g, [[xs, midY - sr - 2], [xs, yT], [xR1, yT]], { color: wc, vac: V });
          D.resistor(g, xR1, yT, xR2, yT, { len: Math.min(52, xR2 - xR1 - 12), color: T.analog, ohms: R, vac: K.abs(m.VR), iac: Iac });
          D.wire(g, [[xR2, yT], [xL, yT]], { color: wc, vac: K.abs(K.add(m.VL, m.VC)) });
          D.inductor(g, xL, yT, xL, yB, { len: Math.min(70, (yB - yT) * 0.62), color: T.field, turns: 5, vac: K.abs(m.VL), iac: Iac });
          const xC = (xs + xL) / 2 + 10;
          D.wire(g, [[xL, yB], [xC + 12, yB]], { color: wc, vac: K.abs(m.VC) });
          D.capacitor(g, xC + 12, yB, xC - 12, yB, { gap: 16, plate: 17, color: T.good, vac: K.abs(m.VC), iac: Iac });
          D.wire(g, [[xC - 12, yB], [xs, yB], [xs, midY + sr + 2]], { color: wc, v: 0, vac: 0 });
          const iN = inst(m.I, ph) / Ipk;
          K.bfield(g, xL, midY, 24, Math.min(70, (yB - yT) * 0.62), iN);
          capField(xC, yB, false, inst(m.VC, ph) / (Math.SQRT2 * K.abs(m.VC) || 1), 12);
          D.flow(g, [[xs, midY - sr - 2], [xs, yT], [xL, yT], [xL, yB], [xs, yB], [xs, midY + sr + 2]], flowPh.a, { spacing: 24, r: 3 });
          D.label(g, 'R = ' + EL.util.ohm(R), (xR1 + xR2) / 2, yT - 22, { align: 'center', size: 11.5, bold: true, color: T.analog });
          D.label(g, 'L', xL - 18, midY - 8, { align: 'right', size: 12, bold: true, color: T.field });
          D.label(g, ctx.fmt(L, 'H'), xL - 18, midY + 8, { align: 'right', size: 11, mono: true, color: T.muted });
          D.label(g, 'C = ' + ctx.fmt(C, 'F'), xC, yB + 24, { align: 'center', size: 11.5, bold: true, color: T.good });
          K.tag(g, 'V_L = ' + ctx.fmt(K.abs(m.VL), 'V'), xL - 18, midY + 30, { align: 'right', size: 11, mono: true, color: T.field });
          // on a narrow panel the V_C tag moves left, clear of the V_L tag beside the inductor
          K.tag(g, 'V_C = ' + ctx.fmt(K.abs(m.VC), 'V'), b.w < 420 ? (xs + xC) / 2 + 4 : xC, yB - 30, { align: 'center', size: 11, mono: true, color: T.good });
          K.tag(g, 'I = ' + ctx.fmt(K.abs(m.I), 'A'), (xR2 + xL) / 2, yT + 18, { align: 'center', size: 11, mono: true, color: T.accent });
        } else {
          const xC = b.x + b.w * 0.52;
          const xL = b.x + b.w - Math.max(42, b.w * 0.14);
          D.wire(g, [[xs, midY - sr - 2], [xs, yT], [xL, yT]], { color: wc, vac: V });
          D.wire(g, [[xs, midY + sr + 2], [xs, yB], [xL, yB]], { color: wc, v: 0, vac: 0 });
          D.capacitor(g, xC, yT, xC, yB, { gap: 16, plate: 17, color: T.good, vac: V, iac: K.abs(m.IC) });
          const ym = yT + (yB - yT) * 0.62;
          D.inductor(g, xL, yT, xL, ym, { len: Math.min(58, (ym - yT) * 0.8), color: T.field, turns: 5, vac: ILac * m.XL, iac: ILac });
          D.resistor(g, xL, ym, xL, yB, { len: Math.min(30, (yB - ym) * 0.6), color: T.analog, ohms: rs, vac: ILac * rs, iac: ILac });
          D.dot(g, xC, yT, 3.4, wc);
          D.dot(g, xC, yB, 3.4, wc);
          K.bfield(g, xL, (yT + ym) / 2, 24, Math.min(58, (ym - yT) * 0.8), inst(m.IL, ph) / Ipk);
          capField(xC, midY, true, inst(m.VC, ph) / (Math.SQRT2 * V), 12);
          // circulating current inside the tank and the (small) line current
          const ILp = Math.SQRT2 * K.abs(m.IL);
          const ITp = Math.SQRT2 * K.abs(m.I);
          D.flow(g, [[xs, midY - sr - 2], [xs, yT], [xC, yT]], flowPh.a, { spacing: 24, r: 3 });
          D.flow(g, [[xC, yB], [xs, yB], [xs, midY + sr + 2]], flowPh.a, { spacing: 24, r: 3 });
          D.flow(g, [[xC, yT], [xL, yT], [xL, yB], [xC, yB]], flowPh.l, { spacing: 24, r: 3 });
          D.flow(g, [[xC, yT], [xC, yB]], flowPh.c, { spacing: 24, r: 3 });
          D.label(g, 'C', xC + 22, midY - 8, { size: 12, bold: true, color: T.good });
          D.label(g, ctx.fmt(C, 'F'), xC + 22, midY + 8, { size: 11, mono: true, color: T.muted });
          D.label(g, 'L ' + ctx.fmt(L, 'H'), xL - 18, (yT + ym) / 2, { align: 'right', size: 11.5, bold: true, color: T.field });
          D.label(g, 'r ' + EL.util.ohm(rs), xL - 18, (ym + yB) / 2 + 2, { align: 'right', size: 11, mono: true, color: T.analog });
          K.tag(g, 'I_{line} = ' + ctx.fmt(K.abs(m.I), 'A'), xs + 8, yB + 16, { size: 11, mono: true, color: T.accent });
          K.tag(g, 'I_L ≈ I_C = ' + ctx.fmt(K.abs(m.IC), 'A'), b.x + b.w - 10, yB + 16, { align: 'right', size: 11, mono: true, color: T.field });
          if (ITp > 0 && ILp / ITp > 3) K.tag(g, 'circulating ' + K.num(ILp / ITp, 2) + '× the line current', (xC + xL) / 2, yT - 16, { align: 'center', size: 10.5, color: T.muted });
        }
        D.label(g, 'f_r = ' + ctx.fmt(fig.f0, 'Hz'), b.x + b.w - 10, b.y + 13, { align: 'right', size: 11.5, bold: true, mono: true, color: T.accent });
      }

      function drawEnergy(T, b, m) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'STORED ENERGY, moment by moment' });
        // instantaneous energies (normalized to the larger peak)
        const iL = inst(m.IL, ph);
        const vC = inst(m.VC, ph);
        const WL = 0.5 * L * iL * iL;
        const WC = 0.5 * C * vC * vC;
        const WLp = 0.5 * L * 2 * K.abs(m.IL) * K.abs(m.IL);
        const WCp = 0.5 * C * 2 * K.abs(m.VC) * K.abs(m.VC);
        const top = Math.max(WLp, WCp, 1e-30) * 1.05;
        const inner = { x: b.x + 12, y: b.y + 26, w: b.w - 24, h: b.h - 36 };
        const bw = Math.min(46, inner.w * 0.14);
        const bars = [
          ['W_C', WC, T.good, 'electric field'],
          ['W_L', WL, T.field, 'magnetic field'],
        ];
        const hMax = inner.h - 18;
        bars.forEach(([n, w, col, sub], k) => {
          const x = inner.x + k * (bw + 16);
          const h = (w / top) * hMax;
          g.save();
          g.strokeStyle = T.line;
          g.strokeRect(x + 0.5, inner.y + 0.5, bw, hMax);
          g.fillStyle = K.alpha(col, 0.75);
          g.fillRect(x + 1, inner.y + hMax - h, bw - 1, h);
          g.restore();
          D.label(g, n, x + bw / 2, inner.y + hMax + 10, { align: 'center', size: 11, bold: true, color: col });
        });
        // the total, as a stacked bar
        const xt = inner.x + 2 * (bw + 16) + 6;
        const hC = (WC / top) * hMax;
        const hL = (WL / top) * hMax;
        g.save();
        g.strokeStyle = T.line;
        g.strokeRect(xt + 0.5, inner.y + 0.5, bw, hMax);
        g.fillStyle = K.alpha(T.good, 0.75);
        g.fillRect(xt + 1, inner.y + hMax - hC, bw - 1, hC);
        g.fillStyle = K.alpha(T.field, 0.75);
        g.fillRect(xt + 1, inner.y + hMax - hC - hL, bw - 1, Math.max(0, Math.min(hL, hMax - hC)));
        g.restore();
        D.label(g, 'total', xt + bw / 2, inner.y + hMax + 10, { align: 'center', size: 11, bold: true, color: T.ink });
        // a short history of the two energies over two cycles
        const hx = xt + bw + 18;
        const hw = inner.x + inner.w - hx;
        if (hw > 80) {
          const span = 2 * Math.PI;
          const X = (a) => hx + (a / span) * hw;
          const Y = (w) => inner.y + hMax - (w / top) * hMax;
          g.save();
          g.strokeStyle = K.alpha(T.muted, 0.5);
          g.beginPath();
          g.moveTo(hx, inner.y + hMax + 0.5);
          g.lineTo(hx + hw, inner.y + hMax + 0.5);
          g.stroke();
          const tr = (fn, col, w) => {
            g.strokeStyle = col;
            g.lineWidth = w;
            g.beginPath();
            for (let i = 0; i <= 160; i++) {
              const a = ph - span + (i / 160) * span;
              const y = Y(fn(a));
              i ? g.lineTo(X((i / 160) * span), y) : g.moveTo(X(0), y);
            }
            g.stroke();
          };
          tr((a) => 0.5 * C * Math.pow(inst(m.VC, a), 2), T.good, 2);
          tr((a) => 0.5 * L * Math.pow(inst(m.IL, a), 2), T.field, 2);
          tr((a) => 0.5 * C * Math.pow(inst(m.VC, a), 2) + 0.5 * L * Math.pow(inst(m.IL, a), 2), K.alpha(T.ink, 0.75), 1.6);
          g.restore();
          D.label(g, 'last cycle → now', hx + hw, inner.y + hMax + 10, { align: 'right', size: 10, color: T.muted });
        }
      }

      /** Smallest of 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8 (× a power of ten) that is ≥ x — gives tidy fifths. */
      function niceTop(x) {
        const e = Math.floor(Math.log10(x));
        for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * Math.pow(10, e) >= x * 0.9999) return m * Math.pow(10, e);
        return Math.pow(10, e + 1);
      }
      /** Frequency axis: linear around f_r (zoom) or logarithmic over the whole slider range. */
      function fAxis(fig, width) {
        if (logView) return { lo: FMIN, hi: FMAX, log: true };
        // a linear axis around f_r with round-number ticks, about one tick per 70 px
        const nT = Math.max(3, Math.min(7, Math.floor(width / 70)));
        const want = (1.5 * fig.f0) / nT;
        const e = Math.floor(Math.log10(want));
        let step = Math.pow(10, e + 1);
        for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8]) {
          if (m * Math.pow(10, e) >= want * 0.9999) { step = m * Math.pow(10, e); break; }
        }
        const lo = Math.floor((0.25 * fig.f0) / step) * step;
        const n = Math.ceil((1.75 * fig.f0 - lo) / step - 1e-9);
        return { lo, hi: lo + n * step, log: false, ticks: n };
      }

      function drawCurve(T, b, m, fig) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: mode === 'series' ? 'RESONANCE CURVE — current' : 'RESONANCE CURVE — tank impedance' });
        const narrowC = b.w <= 420;
        const r = { x: b.x + 56, y: b.y + 46, w: b.w - 72, h: b.h - (narrowC ? 92 : 80) };
        const unit = mode === 'series' ? 'A' : 'Ω';
        const ymax = niceTop(fig.peak * 1.06);
        const fa = fAxis(fig, r.w);
        const fmtY = (v) => EL.util.fmt(v, unit, { notation: 'engineering', digits: 3 }).replace(' ', '');
        let ax;
        if (fa.log) {
          ax = K.logAxes(g, r, { fmin: fa.lo, fmax: fa.hi, y: [0, ymax], ticksY: 5, fmtY, yLabel: mode === 'series' ? 'I (rms)' : '|Z|', yColor: T.accent, xLabel: 'f, log scale' });
        } else {
          const map = D.axes(g, r, { x: [fa.lo, fa.hi], y: [0, ymax], ticksX: fa.ticks, ticksY: 5, fmtX: (v) => K.fLabel(v), fmtY });
          ax = { X: map.X, Y: map.Y, F: (x) => fa.lo + ((x - r.x) / r.w) * (fa.hi - fa.lo) };
          g.save();
          g.strokeStyle = T.muted;
          g.lineWidth = 1.3;
          g.strokeRect(Math.round(r.x) + 0.5, Math.round(r.y) + 0.5, Math.round(r.w), Math.round(r.h));
          g.restore();
          D.label(g, mode === 'series' ? 'I (rms)' : '|Z|', r.x, r.y - 9, { size: 11, bold: true, color: T.accent });
          D.label(g, 'f (Hz), linear around f_r', r.x + r.w, r.y - 9, { align: 'right', size: 10.5, color: T.muted });
        }
        // bandwidth band
        g.save();
        g.beginPath();
        g.rect(r.x, r.y, r.w, r.h);
        g.clip();
        g.fillStyle = K.alpha(T.accent, 0.1);
        g.fillRect(ax.X(fig.f1), r.y, Math.max(1, ax.X(fig.f2) - ax.X(fig.f1)), r.h);
        K.dashed(g, ax.X(fig.f1), ax.Y(fig.peak / Math.SQRT2), ax.X(fig.f1), r.y + r.h, K.alpha(T.warn, 0.8), [2, 3], 1);
        K.dashed(g, ax.X(fig.f2), ax.Y(fig.peak / Math.SQRT2), ax.X(fig.f2), r.y + r.h, K.alpha(T.warn, 0.8), [2, 3], 1);
        g.restore();
        K.dashed(g, r.x, ax.Y(fig.peak / Math.SQRT2), r.x + r.w, ax.Y(fig.peak / Math.SQRT2), K.alpha(T.warn, 0.9), [6, 4], 1.3);
        K.dashed(g, ax.X(fig.f0), r.y, ax.X(fig.f0), r.y + r.h, K.alpha(T.accent, 0.7), [3, 4], 1.2);
        g.save();
        g.beginPath();
        g.rect(r.x, r.y, r.w, r.h);
        g.clip();
        g.strokeStyle = T.accent;
        g.lineWidth = 2.6;
        g.beginPath();
        const N = Math.max(240, Math.round(r.w * 1.5));
        for (let i = 0; i <= N; i++) {
          const ff = Math.max(fig.f0 / 50, fa.log ? fa.lo * Math.pow(fa.hi / fa.lo, i / N) : fa.lo + ((fa.hi - fa.lo) * i) / N);
          const y = ax.Y(curveVal(ff));
          i ? g.lineTo(ax.X(ff), y) : g.moveTo(ax.X(ff), y);
        }
        g.stroke();
        g.restore();
        K.tag(g, '0.707 × peak', r.x + 6, ax.Y(fig.peak / Math.SQRT2) - 10, { size: 10.5, color: T.warn, bold: true });
        const bwX = Math.max(r.x + 50, Math.min(r.x + r.w - 50, (ax.X(fig.f1) + ax.X(fig.f2)) / 2));
        K.tag(g, 'BW = ' + ctx.fmt(fig.BW, 'Hz'), bwX, r.y + r.h - 12, { align: 'center', size: 10.5, mono: true, color: T.accent, bold: true });
        // operating point (or an arrow at the edge when f is off the zoomed axis)
        const v = curveVal(f);
        const unitTxt = ctx.fmt(f, 'Hz', { digits: 4 }) + ': ' + ctx.fmt(v, unit);
        if (f < fa.lo || f > fa.hi) {
          const left = f < fa.lo;
          const ex = left ? r.x + 8 : r.x + r.w - 8;
          const ey = r.y + 24;
          D.arrow(g, left ? ex + 26 : ex - 26, ey, ex, ey, { color: T.analog, width: 2.2, head: 8 });
          K.tag(g, unitTxt, left ? ex + 32 : ex - 32, ey, { align: left ? 'left' : 'right', size: 11, mono: true, bold: true, color: T.analog });
        } else {
          const x = ax.X(f);
          const y = ax.Y(Math.min(v, ymax));
          g.save();
          g.strokeStyle = K.alpha(T.analog, 0.8);
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(x, r.y);
          g.lineTo(x, r.y + r.h);
          g.stroke();
          g.restore();
          D.dot(g, x, y, 6, T.analog);
          const right = x < r.x + r.w * 0.6;
          K.tag(g, unitTxt, right ? x + 10 : x - 10, Math.max(r.y + 12, y - 14), { align: right ? 'left' : 'right', size: 11, mono: true, bold: true, color: T.analog });
        }
        const s = 'Q = ' + K.num(fig.Q, 3) + '   f₁ = ' + ctx.fmt(fig.f1, 'Hz') + '   f₂ = ' + ctx.fmt(fig.f2, 'Hz');
        if (!narrowC) D.label(g, s, b.x + b.w - 10, b.y + 13, { align: 'right', size: 11, mono: true, color: T.ink });
        else D.label(g, s, b.x + b.w / 2, b.y + b.h - 11, { align: 'center', size: 10.5, mono: true, color: T.ink });
        curveRect = { r, ax };
      }
      let curveRect = null;

      function narrate(m, fig) {
        const ratio = f / fig.f0;
        let s;
        if (mode === 'series') {
          if (Math.abs(ratio - 1) < 0.01) s = '**At resonance.** $X_L = X_C$ (' + EL.util.ohm(m.XL) + '), so they cancel and the only opposition is R: the current is at its maximum, $V/R$. The capacitor and coil each have **' + ctx.fmt(K.abs(m.VC), 'V') + '** across them — ' + K.num(K.abs(m.VC) / V, 3) + ' times the source voltage (that is Q). In the energy panel the total stays flat while it swaps between C and L.';
          else if (ratio < 1) s = '**Below resonance** the capacitor’s reactance is the larger (' + EL.util.ohm(m.XC) + ' vs ' + EL.util.ohm(m.XL) + '), so the circuit is **capacitive**: the current leads the source voltage. Raise the frequency to approach the peak.';
          else s = '**Above resonance** the coil’s reactance is the larger (' + EL.util.ohm(m.XL) + ' vs ' + EL.util.ohm(m.XC) + '), so the circuit is **inductive**: the current lags the source voltage.';
        } else {
          if (Math.abs(ratio - 1) < 0.01) s = '**At resonance** the coil and capacitor currents are nearly equal and opposite, so they almost cancel in the supply wires: the source only has to make up the losses in r. The tank’s impedance is at its peak (about $Q^2 r$ = ' + ctx.fmt(fig.Q * fig.Q * rs, 'Ω') + ') while a current ' + K.num(K.abs(m.IC) / K.abs(m.I), 3) + '× larger circulates between L and C.';
          else if (ratio < 1) s = '**Below resonance** the coil has the lower reactance, so it carries the larger branch current and the tank looks **inductive**. Its impedance is well below the peak.';
          else s = '**Above resonance** the capacitor has the lower reactance and the tank looks **capacitive**.';
        }
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const Lo = layout();
        const m = at(f);
        const fig = figures();
        drawCircuit(T, Lo.cir, m, fig);
        drawEnergy(T, Lo.en, m);
        drawCurve(T, Lo.cv, m, fig);
        narrate(m, fig);
        roF.set(ctx.fmt(f, 'Hz'));
        roXL.set(EL.util.ohm(m.XL));
        roXC.set(EL.util.ohm(m.XC));
        roZ.set(ctx.fmt(K.abs(m.Z), 'Ω'));
        roI.set(ctx.fmt(K.abs(m.I), 'A'));
        roVC.set(mode === 'series' ? ctx.fmt(K.abs(m.VC), 'V') : ctx.fmt(K.abs(m.IC), 'A'));
        roQ.set(K.num(fig.Q, 3));
        roBW.set(ctx.fmt(fig.BW, 'Hz'));
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          ph += dt * VIS * TAU;
          const m = at(f);
          const Ipk = Math.SQRT2 * Math.max(K.abs(m.IL), K.abs(m.IC), 1e-15);
          const k = 95 * dt;
          flowPh.a += k * (inst(m.I, ph) / Ipk);
          flowPh.l += k * (inst(m.IL, ph) / Ipk);
          flowPh.c += k * (inst(m.IC, ph) / Ipk);
        }
        draw();
      });

      /* ------------------------------------------------------------ controls */
      ctx.playbar(loop, { reset: () => { ph = 0; } });
      const segMode = ctx.segmented({ label: 'Circuit', options: [['series', 'Series RLC'], ['parallel', 'Parallel tank']], value: mode, onChange: (x) => { mode = x; changed(); } });
      const sF = ctx.slider({ label: 'Frequency f', min: 0, max: NPOS, step: 1, value: K.logPos(f, FMIN, FMAX, NPOS), fmt: (p) => ctx.fmt(K.logPos(f, FMIN, FMAX, NPOS) === p ? f : K.logVal(p, FMIN, FMAX, NPOS), 'Hz', { digits: 4 }), onInput: (p) => { f = K.logVal(p, FMIN, FMAX, NPOS); changed(); } });
      const sR = ctx.slider({ label: 'Resistance R', min: 0, max: RS.length - 1, step: 1, value: K.nearestIndex(RS, R), fmt: (k) => EL.util.ohm(K.listVal(RS, k, R)), onInput: (k) => { R = RS[k]; changed(); } });
      const sW = ctx.slider({ label: 'Coil resistance r', min: 0, max: RW.length - 1, step: 1, value: K.nearestIndex(RW, rs), fmt: (k) => EL.util.ohm(K.listVal(RW, k, rs)), onInput: (k) => { rs = RW[k]; changed(); } });
      const sL = ctx.slider({ label: 'Inductance L', min: 0, max: LS.length - 1, step: 1, value: K.nearestIndex(LS, L), fmt: (k) => ctx.fmt(K.listVal(LS, k, L), 'H'), onInput: (k) => { L = LS[k]; changed(); } });
      const sC = ctx.slider({ label: 'Capacitance C', min: 0, max: CS.length - 1, step: 1, value: K.nearestIndex(CS, C), fmt: (k) => ctx.fmt(K.listVal(CS, k, C), 'F'), onInput: (k) => { C = CS[k]; changed(); } });
      const tLog = ctx.toggle({ label: 'Wide log view', value: logView, onChange: (x) => { logView = x; loop.redraw(); } });
      const roF = ctx.readout('Frequency');
      const roXL = ctx.readout('$X_L$', { color: 'var(--c-field)' });
      const roXC = ctx.readout('$X_C$', { color: 'var(--c-good)' });
      const roZ = ctx.readout('|Z|', { color: 'var(--c-accent)' });
      const roI = ctx.readout('Current from source', { color: 'var(--c-accent)' });
      const roVC = ctx.readout('$V_C$', { color: 'var(--c-good)' });
      const roQ = ctx.readout('Q');
      const roBW = ctx.readout('Bandwidth');
      function sync() {
        sR.style.display = mode === 'series' ? '' : 'none';
        sW.style.display = mode === 'parallel' ? '' : 'none';
        roVC.firstChild.innerHTML = EL.inline(mode === 'series' ? '$V_C$' : '$I_C$ (circulating)');
      }
      function changed() {
        sync();
        lastNote = '';
        loop.redraw();
        ctx.emit(state());
      }
      sync();
      // drag on the curve to set the frequency
      let drag = false;
      const fromPointer = (e) => {
        if (!curveRect) return false;
        const p = c.pos(e);
        const r = curveRect.r;
        if (p.x < r.x - 4 || p.x > r.x + r.w + 4 || p.y < r.y - 4 || p.y > r.y + r.h + 4) return false;
        const ff = Math.max(FMIN, Math.min(FMAX, curveRect.ax.F(Math.max(curveRect.r.x, Math.min(curveRect.r.x + curveRect.r.w, p.x)))));
        const pos = K.logPos(ff, FMIN, FMAX, NPOS);
        f = K.logVal(pos, FMIN, FMAX, NPOS);
        sF.set(pos);
        changed();
        return true;
      };
      c.cv.addEventListener('pointerdown', (e) => {
        if (fromPointer(e)) {
          drag = true;
          try { c.cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        }
      });
      c.cv.addEventListener('pointermove', (e) => { if (drag) fromPointer(e); });
      c.cv.addEventListener('pointerup', () => (drag = false));
      c.cv.addEventListener('pointercancel', () => (drag = false));

      function state() {
        const m = at(f);
        const fig = figures();
        return {
          mode, f, fr: fig.f0, R, rs, L, C, V,
          XL: m.XL, XC: m.XC, Z: K.abs(m.Z), I: K.abs(m.I), VR: K.abs(m.VR), VL: K.abs(m.VL), VC: K.abs(m.VC),
          IL: K.abs(m.IL), IC: K.abs(m.IC), theta: K.arg(m.Z),
          Q: fig.Q, BW: fig.BW, f1: fig.f1, f2: fig.f2, peakF: fig.peakF, peak: fig.peak,
        };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.mode) { mode = p.mode === 'parallel' ? 'parallel' : 'series'; segMode.set(mode); }
          if (p.R != null) { R = Number(p.R); sR.set(K.nearestIndex(RS, R)); }
          if (p.rs != null) { rs = Number(p.rs); sW.set(K.nearestIndex(RW, rs)); }
          if (p.L != null) { L = Number(p.L); sL.set(K.nearestIndex(LS, L)); }
          if (p.C != null) { C = Number(p.C); sC.set(K.nearestIndex(CS, C)); }
          if (p.f != null) { f = Math.max(FMIN, Math.min(FMAX, Number(p.f))); sF.set(K.logPos(f, FMIN, FMAX, NPOS)); }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
