/* AC networks — sim: filter-bode (lab bench)
 * First-order RC and RL low-pass and high-pass filters, and RLC band-pass and band-stop (notch) filters.
 * Bode magnitude and phase plots with a moving frequency marker, the circuit, and the input and output
 * waveforms side by side.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.ac2Kit;
  const TAU = Math.PI * 2;
  const RAD = Math.PI / 180;
  const FMIN = 10;
  const FMAX = 1e6;
  const NPOS = 1000;
  const DBMIN = -60;
  const DBMAX = 10;

  const NAMES = { lp: 'Low-pass', hp: 'High-pass', bp: 'Band-pass', bs: 'Band-stop (notch)' };

  EL.sim('filter-bode', {
    title: 'Filter explorer: Bode plots, cutoff and roll-off',
    kind: 'bench',
    category: 'analog',
    subcategory: 'ac-circuits',
    description: 'Choose a low-pass, high-pass, band-pass or notch filter built from R, C and L. Sweep the frequency marker along the Bode magnitude and phase plots and compare the input and output waveforms.',
    howto:
      '* Pick a **Filter** type and how it is **built** (RC or RL for low- and high-pass; band-pass and notch use a series LC).\n' +
      '* Drag the **Frequency** slider — or drag along either plot — to move the marker. The readouts give $V_{out}/V_{in}$, the gain in dB and the phase shift at that frequency, for a 1 V rms input.\n' +
      '* The dashed lines on the magnitude plot are the straight-line **asymptotes**: flat, then falling (or rising) at 20 dB per decade. They meet at the cutoff frequency, where the true curve is 3 dB down.\n' +
      '* The two screens show the input (yellow) and output (cyan) at the same volts/div, so you can see the output shrink and slide in time as the phase shifts.',
    defaults: { type: 'lp', build: 'RC', R: 1000, C: 100e-9, L: 0.01, f: 1000 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 760 ? Math.max(640, Math.min(760, w * 1.75)) : Math.min(500, Math.max(430, w * 0.4))) });
      const g = c.g;
      const RS = K.eseries(10, 100000, 'E12');
      const CS = K.eseries(1e-9, 10e-6, 'E6');
      const LS = K.eseries(100e-6, 1, 'E6');
      let type = ['lp', 'hp', 'bp', 'bs'].includes(params.type) ? params.type : 'lp';
      let build = params.build === 'RL' ? 'RL' : 'RC';
      let R = Number(params.R);
      let C = Number(params.C);
      let L = Number(params.L);
      let f = Number(params.f);
      let asym = true;
      let ph = 0;
      let lastNote = '';
      let plotRects = null;

      /* ------------------------------------------------------------ model */
      const isFirst = () => type === 'lp' || type === 'hp';
      function H(ff) {
        const w = TAU * ff;
        if (type === 'lp' || type === 'hp') {
          // a first-order section: x = f/fc
          const x = ff / fc();
          const den = K.cx(1, x);
          return type === 'lp' ? K.div(K.cx(1, 0), den) : K.div(K.cx(0, x), den);
        }
        const X = w * L - 1 / (w * C);
        const den = K.cx(R, X);
        return type === 'bp' ? K.div(K.cx(R, 0), den) : K.div(K.cx(0, X), den);
      }
      function fc() {
        if (type === 'lp' || type === 'hp') return build === 'RC' ? 1 / (TAU * R * C) : R / (TAU * L);
        return 1 / (TAU * Math.sqrt(L * C));
      }
      const bw = () => R / (TAU * L);
      const dB = (h) => 20 * Math.log10(Math.max(1e-12, K.abs(h)));
      /** A gain in dB for display: n figures, but nothing finer than 0.01 dB (a pass band reads 0 dB, not −4e-10 dB). */
      const dbTxt = (v, n) => (Math.abs(v) < 0.005 ? '0' : Math.abs(v) < 1 ? v.toFixed(2).replace('-', '−') : K.num(v, n || 3));

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W;
        const H_ = c.H;
        if (W >= 760) {
          const lw = Math.max(300, Math.min(420, W * 0.36));
          const sh = Math.round(H_ * 0.5);
          const mh = Math.round((H_ - 12) * 0.6);
          return {
            narrow: false,
            sch: { x: 6, y: 6, w: lw - 6, h: sh - 8 },
            wav: { x: 6, y: sh + 2, w: lw - 6, h: H_ - sh - 8 },
            mag: { x: lw + 8, y: 6, w: W - lw - 14, h: mh },
            pha: { x: lw + 8, y: mh + 12, w: W - lw - 14, h: H_ - mh - 18 },
          };
        }
        const sh = 170;
        const wh = 150;
        const mh = Math.round((H_ - sh - wh - 16) * 0.58);
        return {
          narrow: true,
          sch: { x: 4, y: 4, w: W - 8, h: sh - 6 },
          mag: { x: 4, y: sh + 2, w: W - 8, h: mh },
          pha: { x: 4, y: sh + mh + 8, w: W - 8, h: H_ - sh - mh - wh - 14 },
          wav: { x: 4, y: H_ - wh - 2, w: W - 8, h: wh - 2 },
        };
      }

      function plotRange() {
        const f0 = fc();
        const e = Math.floor(Math.log10(f0));
        let lo = Math.pow(10, e - 2);
        let hi = Math.pow(10, e + 3);
        if (lo < FMIN) { hi *= FMIN / lo; lo = FMIN; }
        if (hi > FMAX) { lo /= hi / FMAX; hi = FMAX; }
        return { lo: Math.max(FMIN, lo), hi: Math.min(FMAX, hi) };
      }

      /* ------------------------------------------------------------ schematic */
      function drawSchematic(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: { lp: 'LOW-PASS', hp: 'HIGH-PASS', bp: 'BAND-PASS', bs: 'NOTCH' }[type] + ' — ' + (isFirst() ? build : 'RLC') });
        const wc = T.wire;
        const xs = b.x + 30;
        const xo = b.x + b.w - 26;
        const yT = b.y + 50;
        const yB = b.y + b.h - 26;
        const midY = (yT + yB) / 2;
        const r = 14;
        // rms values for the multimeter: 1 V rms in, output unloaded, so one current flows through every part
        const w = TAU * f;
        const useC = build === 'RC' || !isFirst();
        const useL = build === 'RL' || !isFirst();
        const Iac = 1 / K.abs(K.cx(R, (useL ? w * L : 0) - (useC ? 1 / (w * C) : 0)));
        const mag = { R, C: 1 / (w * C), L: w * L };
        const ac = (kind) => ({ vac: Iac * mag[kind], iac: Iac });
        D.acSource(g, xs, midY - r - 1, xs, midY + r + 1, { r, vac: 1, iac: Iac });
        const chip = (x, y, col) => { g.save(); g.fillStyle = col; g.strokeStyle = T.ink; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fill(); g.stroke(); g.restore(); };
        chip(xs - 12, yT - 14, T.trace1);
        D.label(g, 'V_{in}', xs - 4, yT - 14, { size: 11.5, bold: true });
        D.wire(g, [[xs, midY - r - 1], [xs, yT]], { color: wc, vac: 1 });
        D.wire(g, [[xs, midY + r + 1], [xs, yB], [xo, yB]], { color: wc, v: 0, vac: 0 });
        const xm = xs + (xo - xs) * 0.62; // the shunt element
        const sx1 = xs + 12;
        const series = (x1, x2, kind) => {
          const len = Math.min(56, x2 - x1 - 14);
          if (kind === 'R') D.resistor(g, x1, yT, x2, yT, Object.assign({ len, color: T.analog, ohms: R }, ac('R')));
          if (kind === 'C') D.capacitor(g, x1, yT, x2, yT, Object.assign({ color: T.good }, ac('C')));
          if (kind === 'L') D.inductor(g, x1, yT, x2, yT, Object.assign({ len, color: T.field }, ac('L')));
          D.label(g, kind, (x1 + x2) / 2, yT - 20, { align: 'center', size: 12, bold: true, color: kind === 'R' ? T.analog : kind === 'C' ? T.good : T.field });
        };
        const shunt = (x, y1, y2, kind) => {
          const len = Math.min(48, y2 - y1 - 10);
          if (kind === 'R') D.resistor(g, x, y1, x, y2, Object.assign({ len, color: T.analog, ohms: R }, ac('R')));
          if (kind === 'C') D.capacitor(g, x, y1, x, y2, Object.assign({ color: T.good }, ac('C')));
          if (kind === 'L') D.inductor(g, x, y1, x, y2, Object.assign({ len, color: T.field }, ac('L')));
          D.label(g, kind, x + 16, (y1 + y2) / 2, { size: 12, bold: true, color: kind === 'R' ? T.analog : kind === 'C' ? T.good : T.field });
        };
        let ser;
        let sh;
        if (type === 'lp') { ser = build === 'RC' ? ['R'] : ['L']; sh = [build === 'RC' ? 'C' : 'R']; }
        if (type === 'hp') { ser = build === 'RC' ? ['C'] : ['R']; sh = [build === 'RC' ? 'R' : 'L']; }
        if (type === 'bp') { ser = ['L', 'C']; sh = ['R']; }
        if (type === 'bs') { ser = ['R']; sh = ['L', 'C']; }
        const segW = (xm - sx1) / ser.length;
        ser.forEach((k, i) => series(sx1 + i * segW, sx1 + (i + 1) * segW, k));
        D.wire(g, [[xs, yT], [sx1, yT]], { color: wc, vac: 1 });
        D.wire(g, [[xm, yT], [xo, yT]], { color: wc, vac: K.abs(H(f)) });
        if (sh.length === 1) shunt(xm, yT, yB, sh[0]);
        else {
          const ym = (yT + yB) / 2;
          shunt(xm, yT, ym, sh[0]);
          shunt(xm, ym, yB, sh[1]);
        }
        D.dot(g, xm, yT, 3.4, wc);
        D.dot(g, xm, yB, 3.4, wc);
        // output terminals
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = wc;
        g.lineWidth = 2;
        [[xo, yT], [xo, yB]].forEach(([x, y]) => {
          g.beginPath();
          g.arc(x, y, 4, 0, TAU);
          g.fill();
          g.stroke();
        });
        g.restore();
        chip(xo - 30, yT - 14, T.trace2);
        D.label(g, 'V_{out}', xo - 22, yT - 14, { size: 11.5, bold: true });
        // values
        const vals = [];
        vals.push('R = ' + EL.util.ohm(R));
        if (build === 'RC' || !isFirst()) vals.push('C = ' + ctx.fmt(C, 'F'));
        if (build === 'RL' || !isFirst()) vals.push('L = ' + ctx.fmt(L, 'H'));
        D.label(g, vals.join('   '), b.x + 10, b.y + b.h - 10, { size: 11, mono: true, color: T.muted });
        const key = isFirst() ? 'f_c = ' + ctx.fmt(fc(), 'Hz') : 'f_0 = ' + ctx.fmt(fc(), 'Hz') + ', BW = ' + ctx.fmt(bw(), 'Hz');
        D.label(g, key, b.x + b.w - 10, b.y + 13, { align: 'right', size: 11.5, mono: true, bold: true, color: T.accent });
      }

      /* ------------------------------------------------------------ Bode plots */
      function drawBode(T, Lo) {
        const pr = plotRange();
        const h = H(f);
        const rects = {};
        // magnitude
        const bm = Lo.mag;
        K.panel(g, bm.x, bm.y, bm.w, bm.h, { title: 'BODE PLOT — magnitude' });
        const rm = { x: bm.x + 50, y: bm.y + 40, w: bm.w - 64, h: bm.h - 64 };
        const am = K.logAxes(g, rm, { fmin: pr.lo, fmax: pr.hi, y: [DBMIN, DBMAX], ticksY: 7, fmtY: (v) => (v > 0 ? '+' : '') + Math.round(v) + ' dB', xLabel: 'f, log scale', labelsX: !Lo.narrow || true });
        // −3 dB line
        K.dashed(g, rm.x, am.Y(-3), rm.x + rm.w, am.Y(-3), K.alpha(T.warn, 0.85), [6, 4], 1.2);
        // left side, below the line, wherever the curve is clear of it there (the band-pass rises from the left, so it keeps the right side);
        // on the right the low-pass tag would meet the −20 dB/decade label on narrow screens
        if (type !== 'bp') K.tag(g, '−3 dB', rm.x + 4, am.Y(-3) + 10, { size: 10, color: T.warn, bold: true });
        else K.tag(g, '−3 dB', rm.x + rm.w - 4, am.Y(-3) + 10, { align: 'right', size: 10, color: T.warn, bold: true });
        const f0 = fc();
        K.dashed(g, am.X(f0), rm.y, am.X(f0), rm.y + rm.h, K.alpha(T.accent, 0.6), [3, 4], 1.1);
        g.save();
        g.beginPath();
        g.rect(rm.x, rm.y, rm.w, rm.h);
        g.clip();
        if (asym && isFirst()) {
          const a = (ff) => {
            const x = ff / f0;
            if (type === 'lp') return x <= 1 ? 0 : -20 * Math.log10(x);
            return x >= 1 ? 0 : 20 * Math.log10(x);
          };
          g.strokeStyle = K.alpha(T.muted, 0.9);
          g.lineWidth = 1.6;
          g.setLineDash([7, 5]);
          g.beginPath();
          [pr.lo, f0, pr.hi].forEach((ff, i) => (i ? g.lineTo(am.X(ff), am.Y(a(ff))) : g.moveTo(am.X(ff), am.Y(a(ff)))));
          g.stroke();
          g.setLineDash([]);
        }
        g.strokeStyle = T.accent;
        g.lineWidth = 2.6;
        g.beginPath();
        const N = Math.max(300, Math.round(rm.w * 1.5));
        for (let i = 0; i <= N; i++) {
          const ff = pr.lo * Math.pow(pr.hi / pr.lo, i / N);
          const y = am.Y(Math.max(DBMIN - 5, dB(H(ff))));
          i ? g.lineTo(am.X(ff), y) : g.moveTo(am.X(ff), y);
        }
        g.stroke();
        g.restore();
        if (asym && isFirst()) {
          const fx = type === 'lp' ? f0 * 12 : f0 / 12;
          const yy = am.Y(type === 'lp' ? -20 * Math.log10(12) : -20 * Math.log10(12));
          if (fx > pr.lo && fx < pr.hi) K.tag(g, type === 'lp' ? '−20 dB/decade' : '+20 dB/decade', am.X(fx) + (type === 'lp' ? 8 : -8), yy - 12, { align: type === 'lp' ? 'left' : 'right', size: 10.5, color: T.muted, bold: true });
        }
        // phase
        const bp = Lo.pha;
        K.panel(g, bp.x, bp.y, bp.w, bp.h, { title: 'BODE PLOT — phase' });
        const rp = { x: bp.x + 50, y: bp.y + 34, w: bp.w - 64, h: bp.h - 56 };
        const ap = K.logAxes(g, rp, { fmin: pr.lo, fmax: pr.hi, y: [-90, 90], ticksY: 4, fmtY: (v) => (v > 0 ? '+' : '') + Math.round(v) + '°', labelsX: true });
        g.save();
        g.beginPath();
        g.rect(rp.x, rp.y, rp.w, rp.h);
        g.clip();
        g.strokeStyle = T.field;
        g.lineWidth = 2.4;
        g.beginPath();
        let prev = null;
        for (let i = 0; i <= N; i++) {
          const ff = pr.lo * Math.pow(pr.hi / pr.lo, i / N);
          const a = K.arg(H(ff));
          const x = ap.X(ff);
          const y = ap.Y(a);
          if (prev != null && Math.abs(a - prev) > 120) g.moveTo(x, y); // the notch's sudden 180° jump
          else i ? g.lineTo(x, y) : g.moveTo(x, y);
          prev = a;
        }
        g.stroke();
        g.restore();
        K.dashed(g, ap.X(f0), rp.y, ap.X(f0), rp.y + rp.h, K.alpha(T.accent, 0.6), [3, 4], 1.1);
        // the marker on both plots
        const inside = f >= pr.lo && f <= pr.hi;
        const gd = dB(h);
        const pa = K.arg(h);
        [[am, rm, Math.max(DBMIN, gd), (gd < DBMIN ? '< −60' : dbTxt(gd)) + ' dB', T.accent], [ap, rp, pa, K.ang(pa), T.field]].forEach(([ax, r, v, txt, col]) => {
          if (!inside) {
            const left = f < pr.lo;
            const ex = left ? r.x + 6 : r.x + r.w - 6;
            D.arrow(g, left ? ex + 22 : ex - 22, r.y + 14, ex, r.y + 14, { color: T.analog, width: 2, head: 7 });
            return;
          }
          const x = ax.X(f);
          g.save();
          g.strokeStyle = K.alpha(T.analog, 0.85);
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(x, r.y);
          g.lineTo(x, r.y + r.h);
          g.stroke();
          g.restore();
          const y = ax.Y(v);
          D.dot(g, x, y, 5.5, T.analog);
          const right = x < r.x + r.w * 0.62;
          K.tag(g, txt, right ? x + 9 : x - 9, Math.max(r.y + 10, Math.min(r.y + r.h - 10, y - 13)), { align: right ? 'left' : 'right', size: 11, mono: true, bold: true, color: col });
        });
        D.label(g, ctx.fmt(f, 'Hz', { digits: 4 }), bm.x + bm.w - 10, bm.y + 13, { align: 'right', size: 11.5, mono: true, bold: true, color: T.analog });
        rects.mag = { r: rm, ax: am };
        rects.pha = { r: rp, ax: ap };
        plotRects = rects;
      }

      /* ------------------------------------------------------------ waveforms */
      function drawWaves(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'INPUT AND OUTPUT (same V/div)' });
        const h = H(f);
        const gap = 10;
        const sw = (b.w - 20 - gap) / 2;
        const sy = b.y + 24;
        const sh = b.h - 34;
        const span = 2 / f;
        const vpd = 0.5; // V/div, for a 1 V rms (1.41 V peak) input
        const amp = Math.SQRT2;
        const pa = K.arg(h) * RAD;
        const vin = (t) => amp * Math.sin(TAU * f * t + ph);
        const vout = (t) => amp * K.abs(h) * Math.sin(TAU * f * t + ph + pa);
        D.scope(g, { x: b.x + 10, y: sy, w: sw, h: sh }, { divX: 8, divY: 6, tSpan: span, traces: [{ fn: vin, color: T.trace1, vPerDiv: vpd, label: 'IN' }] });
        D.scope(g, { x: b.x + 10 + sw + gap, y: sy, w: sw, h: sh }, {
          divX: 8,
          divY: 6,
          tSpan: span,
          traces: [
            { fn: vout, color: T.trace2, vPerDiv: vpd, label: 'OUT' },
            { fn: vin, color: K.alpha(T.trace1, 0.25), vPerDiv: vpd, width: 1.4 },
          ],
        });
        D.label(g, '0.5 V/div', b.x + 10 + sw - 6, sy + 12, { align: 'right', size: 10, mono: true, color: T.scopeText, bg: K.alpha(T.scopeBg, 0.8), pad: 2 });
        D.label(g, ctx.fmt(span / 8, 's') + '/div', b.x + 10 + 2 * sw + gap - 6, sy + 12, { align: 'right', size: 10, mono: true, color: T.scopeText, bg: K.alpha(T.scopeBg, 0.8), pad: 2 });
      }

      function narrate() {
        const h = H(f);
        const gd = dB(h);
        const r = f / fc();
        let s;
        if (type === 'lp' || type === 'hp') {
          const pass = type === 'lp' ? r < 0.3 : r > 3.3;
          const stop = type === 'lp' ? r > 3.3 : r < 0.3;
          if (Math.abs(gd + 3.01) < 0.35) s = '**At the cutoff frequency.** Here $X_' + (build === 'RC' ? 'C' : 'L') + ' = R$, so the output is $1/\\sqrt{2}$ = 0.707 of the input — **−3 dB**, half the power — and the phase shift is ' + K.ang(K.arg(h)) + '.';
          else if (pass) s = '**Passband.** At ' + ctx.fmt(f, 'Hz') + ' the output is almost the whole input (' + dbTxt(gd, 2) + ' dB) with only ' + K.ang(K.arg(h)) + ' of phase shift.';
          else if (stop) s = '**Stopband.** Every tenfold step ' + (type === 'lp' ? 'up' : 'down') + ' in frequency now cuts the output by another factor of ten — **20 dB per decade**. At ' + ctx.fmt(f, 'Hz') + ' the gain is ' + K.num(gd, 3) + ' dB and the phase is close to ' + (type === 'lp' ? '−90°' : '+90°') + '.';
          else s = 'In the region around cutoff (' + ctx.fmt(fc(), 'Hz') + ') the true curve bends smoothly between the two straight asymptotes; the biggest gap, 3 dB, is right at the corner.';
        } else if (type === 'bp') {
          s = Math.abs(r - 1) < 0.02 ? '**At the center frequency** the series L and C cancel, so the whole input appears across R: 0 dB, 0°. The −3 dB points are ' + ctx.fmt(bw(), 'Hz') + ' apart (the bandwidth, $R/(2\\pi L)$), so Q = ' + K.num(fc() / bw(), 3) + '.' : 'Away from $f_0$ the series LC has a net reactance that grows quickly, so less of the input reaches R. A **smaller R** (higher Q) makes the pass band narrower.';
        } else {
          s = Math.abs(r - 1) < 0.02 ? '**In the notch.** At $f_0$ the series LC across the output has zero reactance and shorts the output to ground; exactly there the output would vanish (−∞ dB), and at ' + ctx.fmt(f, 'Hz', { digits: 4 }) + ' it is ' + K.num(gd, 3) + ' dB. This is how a 50 or 60 Hz hum filter works.' : 'Away from the notch the LC branch has a large reactance and barely loads the output, so the signal passes almost unchanged. The notch is ' + ctx.fmt(bw(), 'Hz') + ' wide between its −3 dB points.';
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
        drawSchematic(T, Lo.sch);
        drawBode(T, Lo);
        drawWaves(T, Lo.wav);
        narrate();
        const h = H(f);
        roFc.set(ctx.fmt(fc(), 'Hz'));
        roG.set(K.num(K.abs(h), 3));
        roDb.set(dbTxt(dB(h)) + ' dB');
        roPh.set(K.ang(K.arg(h)));
        roVo.set(ctx.fmt(K.abs(h), 'V'));
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) ph += dt * 0.5 * TAU;
        draw();
      });

      /* ------------------------------------------------------------ controls */
      ctx.playbar(loop, { reset: () => { ph = 0; } });
      const selType = ctx.segmented({ label: 'Filter', options: [['lp', 'Low-pass'], ['hp', 'High-pass'], ['bp', 'Band-pass'], ['bs', 'Notch']], value: type, onChange: (x) => { type = x; changed(); } });
      const segBuild = ctx.segmented({ label: 'Built from', options: [['RC', 'R and C'], ['RL', 'R and L']], value: build, onChange: (x) => { build = x; changed(); } });
      const sF = ctx.slider({ label: 'Frequency f', min: 0, max: NPOS, step: 1, value: K.logPos(f, FMIN, FMAX, NPOS), fmt: (p) => ctx.fmt(K.logPos(f, FMIN, FMAX, NPOS) === p ? f : K.logVal(p, FMIN, FMAX, NPOS), 'Hz', { digits: 4 }), onInput: (p) => { f = K.logVal(p, FMIN, FMAX, NPOS); changed(); } });
      const sR = ctx.slider({ label: 'Resistance R', min: 0, max: RS.length - 1, step: 1, value: K.nearestIndex(RS, R), fmt: (k) => EL.util.ohm(K.listVal(RS, k, R)), onInput: (k) => { R = RS[k]; changed(); } });
      const sC = ctx.slider({ label: 'Capacitance C', min: 0, max: CS.length - 1, step: 1, value: K.nearestIndex(CS, C), fmt: (k) => ctx.fmt(K.listVal(CS, k, C), 'F'), onInput: (k) => { C = CS[k]; changed(); } });
      const sL = ctx.slider({ label: 'Inductance L', min: 0, max: LS.length - 1, step: 1, value: K.nearestIndex(LS, L), fmt: (k) => ctx.fmt(K.listVal(LS, k, L), 'H'), onInput: (k) => { L = LS[k]; changed(); } });
      const tAs = ctx.toggle({ label: 'Asymptotes', value: asym, onChange: (x) => { asym = x; loop.redraw(); } });
      const roFc = ctx.readout('Cutoff $f_c$', { color: 'var(--c-accent)' });
      const roG = ctx.readout('$V_{out}/V_{in}$');
      const roDb = ctx.readout('Gain', { color: 'var(--c-accent)' });
      const roPh = ctx.readout('Phase shift', { color: 'var(--c-field)' });
      const roVo = ctx.readout('$V_{out}$ (1 V rms in)');
      function sync() {
        segBuild.style.display = isFirst() ? '' : 'none';
        sC.style.display = !isFirst() || build === 'RC' ? '' : 'none';
        sL.style.display = !isFirst() || build === 'RL' ? '' : 'none';
        tAs.style.display = isFirst() ? '' : 'none';
        roFc.firstChild.innerHTML = EL.inline(isFirst() ? 'Cutoff $f_c$' : 'Center $f_0$');
      }
      function changed() {
        sync();
        lastNote = '';
        loop.redraw();
        ctx.emit(state());
      }
      sync();

      let drag = false;
      const fromPointer = (e) => {
        if (!plotRects) return false;
        const p = c.pos(e);
        const hit = [plotRects.mag, plotRects.pha].find((q) => p.x >= q.r.x - 4 && p.x <= q.r.x + q.r.w + 4 && p.y >= q.r.y - 4 && p.y <= q.r.y + q.r.h + 4);
        if (!hit && !drag) return false;
        const q = hit || plotRects.mag;
        const ff = Math.max(FMIN, Math.min(FMAX, q.ax.F(Math.max(q.r.x, Math.min(q.r.x + q.r.w, p.x)))));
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
        const h = H(f);
        return {
          type, build, R, C, L, f, fc: fc(), f0: fc(), BW: isFirst() ? null : bw(), Q: isFirst() ? null : fc() / bw(),
          gain: K.abs(h), gainDb: dB(h), phase: K.arg(h), vin: 1, vout: K.abs(h),
        };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.type && NAMES[p.type]) { type = p.type; selType.set(type); }
          if (p.build) { build = p.build === 'RL' ? 'RL' : 'RC'; segBuild.set(build); }
          if (p.R != null) { R = Number(p.R); sR.set(K.nearestIndex(RS, R)); }
          if (p.C != null) { C = Number(p.C); sC.set(K.nearestIndex(CS, C)); }
          if (p.L != null) { L = Number(p.L); sL.set(K.nearestIndex(LS, L)); }
          if (p.f != null) { f = Math.max(FMIN, Math.min(FMAX, Number(p.f))); sF.set(K.logPos(f, FMIN, FMAX, NPOS)); }
          if (p.asym != null) { asym = !!p.asym; tAs.input.checked = asym; }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
