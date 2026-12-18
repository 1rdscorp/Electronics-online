/* Sims for "Harmonics and Fourier series": Fourier synthesis with rotating phasors, and a square wave through
 * an RC low-pass seen as a spectrum (content/analog/signals). */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.signalsKit;
  const TAU = Math.PI * 2;

  /* ======================================================================== Fourier synthesis */
  EL.sim('fourier-synthesis', {
    title: 'Fourier synthesis: building a wave from harmonics',
    kind: 'animation',
    category: 'analog',
    subcategory: 'ac-circuits',
    description: 'Rotating phasors, one per harmonic, add up tip to tail; their height traces the wave while a bar spectrum shows each harmonic’s amplitude. Build a square, triangle, sawtooth or pulse train one harmonic at a time and watch the overshoot at the jumps.',
    howto:
      '* Each circle is one harmonic: it turns $n$ times for every turn of the first one, and its radius is that harmonic’s amplitude. The phasors are added **tip to tail**; the height of the last tip is the sum, and it is drawn on the graph to its right as time goes by.\n' +
      '* Raise **harmonics up to n** (or use the + and − buttons) and the sum (solid) closes in on the ideal wave (dashed).\n' +
      '* The **spectrum** below shows the amplitude of every harmonic. Bars you have not added yet are pale.\n' +
      '* Watch the readouts: the share of the wave’s **power** you have captured, the **rms error**, and the **overshoot** beside each jump. The overshoot narrows as you add harmonics but never drops below about 9 % of the jump: the Gibbs phenomenon.\n' +
      '* For the **pulse train**, change the duty cycle: harmonics whose number is a multiple of 1/duty vanish (at 25 %, the 4th, 8th, 12th…).',
    defaults: { wave: 'square', N: 5, duty: 0.25 },
    create(root, params, ctx) {
      const U = EL.util;
      const c = ctx.canvas({ height: (w) => (w >= 760 ? 470 : 500) });
      const g = c.g;
      let wave = K.WAVES[params.wave] ? params.wave : 'square';
      let N = U.clamp(Math.round(params.N || 5), 1, 60);
      let duty = U.clamp(Number(params.duty) || 0.25, 0.05, 0.5);
      let cf = [], dc = 0, stats = null;
      const PERIOD = 4; // seconds of animation per cycle of the fundamental

      function update() {
        cf = K.coeffs(wave, N, duty);
        dc = K.dc(wave, duty);
        stats = K.synthStats(wave, N, duty);
        ctx.emit(api.state());
      }
      const amps = (n) => Array.from({ length: n }, (_, k) => Number(K.harmAmp(wave, k + 1, duty).toFixed(5)));
      const api = {
        state: () => ({
          wave, N, duty, terms: stats.terms,
          powerPct: Number(stats.powerPct.toFixed(3)), rmsErrPct: Number(stats.rmsErrPct.toFixed(3)), overshootPct: Number(stats.overshootPct.toFixed(3)),
          peak: Number(stats.peak.toFixed(4)), dc, amps: amps(12),
        }),
        set(p) {
          if (p.wave && K.WAVES[p.wave]) { wave = p.wave; segW.set(wave); }
          if (p.duty != null) { duty = U.clamp(Number(p.duty), 0.05, 0.5); slD.set(duty); }
          if (p.N != null) { N = U.clamp(Math.round(Number(p.N)), 1, 60); slN.set(N); }
          showDuty();
          update();
          loop.redraw();
        },
        destroy() {},
      };

      function geo(W, H) {
        const wide = W >= 760;
        const specH = wide ? 150 : 150;
        const topH = H - specH - 40;
        const R0 = Math.min(wide ? W * 0.17 : W * 0.15, topH * 0.36);
        const cx = 26 + R0 * 1.25, cy = 34 + topH / 2;
        return { wide, cx, cy, R0, wx0: cx + R0 * 1.45 + 34, wx1: W - 18, spec: { x: 52, y: H - specH - 4, w: W - 52 - 18, h: specH - 34 } };
      }

      function draw(t) {
        const T = ctx.theme();
        const G = geo(c.W, c.H);
        c.clear();
        const unit = G.R0 / 1.27; // the first harmonic of a square wave just fits
        const w0 = (TAU * t) / PERIOD;
        // --- phasor chain
        let x = G.cx, y = G.cy - dc * unit;
        g.save();
        // axis through the center
        g.strokeStyle = K.alpha(T.muted, 0.45);
        g.lineWidth = 1;
        g.setLineDash([3, 4]);
        g.beginPath();
        g.moveTo(G.cx - G.R0 * 1.3, G.cy);
        g.lineTo(c.W - 14, G.cy);
        g.stroke();
        g.setLineDash([]);
        g.restore();
        if (dc) {
          D.arrow(g, G.cx, G.cy, G.cx, y, { color: T.trace3, width: 2, head: 7 });
          K.tag(g, 'DC', G.cx + 6, (G.cy + y) / 2, { size: 10.5, color: T.trace3 });
        }
        const shown = cf.map((c0, k) => ({ c0, n: k + 1 })).filter((o) => o.c0.a || o.c0.b);
        shown.forEach((o, i) => {
          const R = Math.hypot(o.c0.a, o.c0.b) * unit;
          const phi = Math.atan2(o.c0.a, o.c0.b);
          const th = o.n * w0 + phi;
          const nx = x + R * Math.cos(th), ny = y - R * Math.sin(th);
          if (R > 1.2) {
            g.save();
            g.strokeStyle = K.alpha(i === 0 ? T.analog : T.muted, i === 0 ? 0.55 : 0.35);
            g.lineWidth = 1;
            g.beginPath();
            g.arc(x, y, R, 0, TAU);
            g.stroke();
            g.restore();
          }
          g.save();
          g.strokeStyle = i === 0 ? T.analog : i === 1 ? T.trace2 : i === 2 ? T.trace3 : K.alpha(T.ink, 0.6);
          g.lineWidth = i < 3 ? 2.2 : 1.3;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(nx, ny);
          g.stroke();
          g.restore();
          x = nx;
          y = ny;
        });
        D.dot(g, x, y, 4, T.accent);
        // projection line to the graph
        g.save();
        g.strokeStyle = K.alpha(T.accent, 0.7);
        g.setLineDash([4, 3]);
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(G.wx0, y);
        g.stroke();
        g.restore();
        // --- wave graph: newest value at the left edge, older to the right
        const pxPerS = (G.wx1 - G.wx0) / (2 * PERIOD);
        const Y = (v) => G.cy - v * unit;
        g.save();
        g.strokeStyle = T.line;
        g.lineWidth = 1;
        g.strokeRect(G.wx0 + 0.5, Math.round(G.cy - 1.32 * unit) + 0.5, G.wx1 - G.wx0, Math.round(2.64 * unit));
        g.restore();
        [1, -1].forEach((v) => K.dashed(g, G.wx0, Y(v), G.wx1, Y(v), K.alpha(T.muted, 0.35), [2, 4], 1));
        D.label(g, '+1', G.wx0 - 4, Y(1), { align: 'right', size: 10, color: T.muted, mono: true });
        D.label(g, '−1', G.wx0 - 4, Y(-1), { align: 'right', size: 10, color: T.muted, mono: true });
        // ideal wave, dashed
        g.save();
        g.strokeStyle = K.alpha(T.ink, 0.55);
        g.lineWidth = 1.5;
        g.setLineDash([5, 4]);
        g.beginPath();
        for (let px = 0; px <= G.wx1 - G.wx0; px++) {
          const ph = (t - px / pxPerS) / PERIOD;
          const yy = Y(K.ideal(wave, ph, duty));
          px ? g.lineTo(G.wx0 + px, yy) : g.moveTo(G.wx0 + px, yy);
        }
        g.stroke();
        g.restore();
        // partial sum
        g.save();
        g.strokeStyle = T.accent;
        g.lineWidth = 2.4;
        g.shadowColor = T.accent;
        g.shadowBlur = T.dark ? 5 : 0;
        g.beginPath();
        for (let px = 0; px <= G.wx1 - G.wx0; px++) {
          const ph = (t - px / pxPerS) / PERIOD;
          const yy = Y(K.partial(cf, dc, ph));
          px ? g.lineTo(G.wx0 + px, yy) : g.moveTo(G.wx0 + px, yy);
        }
        g.stroke();
        g.restore();
        D.label(g, 'sum of harmonics 1…' + N, G.wx0 + 8, G.cy - 1.32 * unit - 12, { size: 11.5, bold: true, color: T.accent });
        D.label(g, 'ideal ' + K.WAVES[wave].toLowerCase() + ' (dashed)', G.wx1, G.cy - 1.32 * unit - (G.wide ? 12 : 28), { align: 'right', size: 11, color: T.muted });
        D.label(g, 'now ←  time  → earlier', (G.wx0 + G.wx1) / 2, G.cy + 1.32 * unit + 12, { align: 'center', size: 10.5, color: T.muted });
        D.label(g, 'phasors, tip to tail', G.cx, Math.max(14, G.cy - G.R0 * 1.32 - 14), { align: 'center', size: 11.5, bold: true, color: T.muted });
        // --- spectrum
        drawSpectrum(T, G.spec);
      }

      function drawSpectrum(T, r) {
        const nMax = Math.max(16, Math.min(60, Math.ceil((N + 4) / 4) * 4));
        const top = wave === 'pulse' ? Math.max(0.6, 2 * duty * 1.05) : 1.35;
        g.save();
        g.strokeStyle = T.muted;
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(r.x, r.y);
        g.lineTo(r.x, r.y + r.h);
        g.lineTo(r.x + r.w, r.y + r.h);
        g.stroke();
        g.restore();
        D.label(g, 'Spectrum: amplitude of each harmonic', r.x, r.y - 10, { size: 11.5, bold: true, color: T.muted });
        const step = r.w / (nMax + 1);
        const Yb = (v) => r.y + r.h - (v / top) * r.h;
        [0.5, 1].forEach((v) => {
          if (v > top) return;
          K.dashed(g, r.x, Yb(v), r.x + r.w, Yb(v), K.alpha(T.muted, 0.3), [2, 4], 1);
          D.label(g, String(v), r.x - 5, Yb(v), { align: 'right', size: 10, color: T.muted, mono: true });
        });
        // envelope for the pulse train: |2 sin(nπD)/(nπ)|
        if (wave === 'pulse') {
          g.save();
          g.strokeStyle = K.alpha(T.trace3, 0.7);
          g.setLineDash([3, 3]);
          g.lineWidth = 1.2;
          g.beginPath();
          for (let k = 0; k <= 400; k++) {
            const n = 0.2 + (k / 400) * nMax;
            const v = Math.abs((2 * Math.sin(n * Math.PI * duty)) / (n * Math.PI));
            const xx = r.x + step * n, yy = Yb(Math.min(top, v));
            k ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
          }
          g.stroke();
          g.restore();
          // the DC bar at n = 0
          const bw0 = Math.max(3, step * 0.55);
          g.fillStyle = T.trace3;
          g.fillRect(r.x + step * 0.0 + 2, Yb(duty), bw0 * 0.7, r.y + r.h - Yb(duty));
        }
        const bw = Math.max(2.5, Math.min(18, step * 0.55));
        for (let n = 1; n <= nMax; n++) {
          const a = K.harmAmp(wave, n, duty);
          const xx = r.x + step * n;
          if (a > 1e-6) {
            g.fillStyle = n <= N ? T.analog : K.alpha(T.muted, 0.35);
            g.fillRect(xx - bw / 2, Yb(a), bw, r.y + r.h - Yb(a));
          } else {
            D.label(g, '×', xx, r.y + r.h - 6, { align: 'center', size: 10, color: K.alpha(T.muted, 0.8) });
          }
          const lab = nMax <= 24 || n % 4 === 0 || n === 1;
          if (lab) D.label(g, String(n), xx, r.y + r.h + 11, { align: 'center', size: 10, color: n <= N ? T.ink : T.muted, mono: true });
        }
        D.label(g, 'harmonic number n (frequency n·f)', r.x + r.w, r.y + r.h + 25, { align: 'right', size: 10.5, color: T.muted });
        if (wave === 'pulse') D.label(g, 'DC', r.x + 4, r.y + r.h + 11, { size: 10, color: T.trace3, mono: true });
      }

      const roN = ctx.readout('Harmonics added');
      const roP = ctx.readout('Power captured', { color: 'var(--c-analog)' });
      const roE = ctx.readout('RMS error');
      const roO = ctx.readout('Overshoot at a jump', { color: 'var(--c-accent)' });
      let noteKey = '';
      function narrate() {
        const key = wave + (wave === 'pulse' ? duty : '') + (N > 15 ? 'big' : N);
        if (key === noteKey) return;
        noteKey = key;
        let md = '';
        if (wave === 'square') md = '**Square wave: odd harmonics only, amplitudes $4/(n\\pi)$.** The 1st harmonic alone is a sine 27 % taller than the square. Each odd harmonic you add squares the shoulders a little more' + (N > 15 ? '; with this many the ripple is fine, yet a spike of about 9 % of the jump stays beside each edge — the **Gibbs phenomenon**.' : '.');
        else if (wave === 'triangle') md = '**Triangle: odd harmonics falling as $1/n^2$, with alternating signs.** They shrink so fast that three terms already give an almost perfect triangle: a wave with no jumps needs far fewer harmonics than one with jumps.';
        else if (wave === 'sawtooth') md = '**Sawtooth: every harmonic, falling as $1/n$, alternating in sign.** It has a jump once per cycle, so it converges slowly and shows the same ≈ 9 % Gibbs overshoot at the jump as the square wave.';
        else md = '**Pulse train (duty ' + Math.round(duty * 100) + ' %).** It has a DC part equal to the duty cycle and cosine harmonics of size $2\\sin(n\\pi D)/(n\\pi)$, following the dashed envelope. Where the envelope crosses zero the harmonic vanishes' + (Math.abs(1 / duty - Math.round(1 / duty)) < 1e-6 ? (Math.round(1 / duty) === 2 ? ': every even harmonic is missing.' : ': every ' + Math.round(1 / duty) + 'th harmonic is missing.') : '.') + ' Narrower pulses spread the power over more harmonics.';
        ctx.note(md);
      }
      const loop = ctx.loop((dt, t) => {
        draw(t);
        roN.set(stats.terms + ' (up to n = ' + N + ')');
        roP.set(stats.powerPct.toFixed(1) + ' %');
        roE.set(stats.rmsErrPct.toFixed(1) + ' %');
        roO.set(wave === 'triangle' ? 'none (no jump)' : stats.overshootPct.toFixed(1) + ' % of the jump');
        narrate();
      });
      ctx.playbar(loop, { reset: () => {} });
      const segW = ctx.segmented({ label: 'Wave', options: [['square', 'Square'], ['triangle', 'Triangle'], ['sawtooth', 'Sawtooth'], ['pulse', 'Pulse train']], value: wave, onChange: (v) => { wave = v; showDuty(); update(); loop.redraw(); } });
      const slN = ctx.slider({ label: 'Harmonics up to n', min: 1, max: 60, step: 1, value: N, fmt: (v) => String(Math.round(v)), onInput: (v) => { N = Math.round(v); update(); loop.redraw(); } });
      const nextNonZero = (from, dir) => {
        let n = from + dir;
        while (n >= 1 && n <= 60 && K.harmAmp(wave, n, duty) < 1e-9) n += dir;
        return U.clamp(n, 1, 60);
      };
      ctx.button('− harmonic', () => { N = nextNonZero(N, -1); slN.set(N); update(); loop.redraw(); });
      ctx.button('+ harmonic', () => { N = nextNonZero(N, 1); slN.set(N); update(); loop.redraw(); });
      const slD = ctx.slider({ label: 'Duty cycle', min: 0.05, max: 0.5, step: 0.05, value: duty, fmt: (v) => Math.round(v * 100) + ' %', onInput: (v) => { duty = v; update(); loop.redraw(); } });
      function showDuty() { slD.style.display = wave === 'pulse' ? '' : 'none'; }
      showDuty();
      update();
      return api;
    },
  });

  /* ======================================================================== square wave through an RC low-pass */
  const CAPS = [1e-9, 10e-9, 100e-9, 1e-6];
  const RES = K.eseries(100, 100000, 'E6');
  EL.sim('square-rc-spectrum', {
    title: 'A square wave through an RC low-pass: spectrum in, spectrum out',
    kind: 'bench',
    category: 'analog',
    subcategory: 'ac-circuits',
    description: 'A ±1 V square wave drives an RC low-pass filter. The scope shows the rounded output; the spectrum shows each odd harmonic before and after the filter, with the filter’s response drawn over them. Change the square-wave frequency, R and C.',
    howto:
      '* The **scope** shows the input square wave and the filter output. The **spectrum** below shows each harmonic’s amplitude in dB on a logarithmic frequency axis: pale stems for the input, solid ones for the output, and the filter’s response as a curve.\n' +
      '* Every output stem is its input stem moved down by the filter’s loss at that frequency. Harmonics far above the cutoff $f_c$ are removed, and with them the sharp corners.\n' +
      '* Put the cutoff ten or more times above the square-wave frequency and the edges are only rounded. Put it near the square-wave frequency and the edges become slow exponential curves. Put it well below and even the fundamental is cut, with every harmonic cut more: the output is a small, nearly triangular wave.\n' +
      '* The output’s 10–90 % **rise time** is about $2.2RC = 0.35/f_c$ when the square wave is slow enough for the output to settle.\n\n' +
      'Double-click R in real-components mode to pick a value from its color code.',
    defaults: { f0: 1000, R: 1000, C: 10e-9 },
    create(root, params, ctx) {
      const U = EL.util;
      const c = ctx.canvas({ height: (w) => (w >= 760 ? 520 : 600) });
      const g = c.g;
      const A = 1; // square-wave amplitude, volts
      const FMIN = 10, FMAX = 1e6;
      let f0 = U.clamp(Number(params.f0) || 1000, 20, 20000);
      let Ri = K.nearestIndex(RES, params.R || 1000);
      let Ci = K.nearestIndex(CAPS, params.C || 10e-9);
      let res = null;
      const R = () => RES[Ri], Cv = () => CAPS[Ci];

      function compute() {
        const tau = R() * Cv();
        const fc = 1 / (TAU * tau);
        const T0 = 1 / f0;
        const Vp = A * Math.tanh(T0 / (4 * tau));
        // 10–90 % of the actual swing within a half period: v(t) = A − (A + Vp)·e^(−t/τ)
        const tOf = (v) => tau * Math.log((A + Vp) / (A - v));
        const v10 = -Vp + 0.2 * Vp, v90 = -Vp + 1.8 * Vp;
        const tr = tOf(v90) - tOf(v10);
        // rms of input (1 V), output and resistor voltage over one period, numerically
        const M = 2000;
        let so = 0, sr = 0;
        for (let i = 0; i < M; i++) {
          const t = ((i + 0.5) / M) * T0;
          const vo = vout(t, tau, T0, Vp);
          const vi = vin(t, T0);
          so += vo * vo;
          sr += (vi - vo) * (vi - vo);
        }
        const VoRms = Math.sqrt(so / M), VrRms = Math.sqrt(sr / M);
        const gain = (n) => 1 / Math.sqrt(1 + Math.pow((n * f0) / fc, 2));
        let passed = 0;
        for (let n = 1; n < 400; n += 2) if (n * f0 <= fc) passed++;
        res = { tau, fc, T0, Vp, tr, trEst: 0.35 / fc, VoRms, VrRms, Irms: VrRms / R(), gain, passed };
        ctx.emit(api.state());
      }
      const vin = (t, T0) => ((t / T0) % 1 < 0.5 ? A : -A);
      function vout(t, tau, T0, Vp) {
        const ph = ((t / T0) % 1 + 1) % 1;
        if (ph < 0.5) return A - (A + Vp) * Math.exp(-(ph * T0) / tau);
        return -A + (A + Vp) * Math.exp(-((ph - 0.5) * T0) / tau);
      }
      const api = {
        state: () => ({
          f0, R: R(), C: Cv(), fc: res.fc, ratio: res.fc / f0, VoutPP: 2 * res.Vp, tr: res.tr, trEst: res.trEst,
          h1: (4 / Math.PI) * res.gain(1), h3: (4 / (3 * Math.PI)) * res.gain(3), h5: (4 / (5 * Math.PI)) * res.gain(5),
          g1: res.gain(1), g3: res.gain(3), g5: res.gain(5), passed: res.passed,
        }),
        set(p) {
          if (p.f0 != null) { f0 = U.clamp(Number(p.f0), 20, 20000); slF.set(K.logPos(f0, 20, 20000, 300)); }
          if (p.R != null) { Ri = K.nearestIndex(RES, Number(p.R)); slR.set(Ri); }
          if (p.C != null) { Ci = K.nearestIndex(CAPS, Number(p.C)); segC.set(String(Ci)); }
          compute();
          loop.redraw();
        },
        destroy() {},
      };

      function geo(W, H) {
        const wide = W >= 760;
        if (wide) {
          const sw = Math.min(330, W * 0.36);
          return { wide, sch: { x: 10, y: 10, w: sw, h: 200 }, scope: { x: sw + 30, y: 26, w: W - sw - 30 - 14, h: 196 }, spec: { x: 54, y: H - 232, w: W - 54 - 18, h: 196 } };
        }
        return { wide, sch: { x: 10, y: 6, w: W - 20, h: 170 }, scope: { x: 14, y: 196, w: W - 28, h: 170 }, spec: { x: 50, y: H - 206, w: W - 50 - 14, h: 170 } };
      }

      function drawCircuit(T, b) {
        // generator (left), R (top), C (to ground) — scaled into the box
        const s = Math.min(b.w / 330, b.h / 200, 1.3);
        const ox = b.x + (b.w - 330 * s) / 2, oy = b.y + 4;
        const P = (x, y) => [ox + x * s, oy + y * s];
        const [gx, gy] = P(52, 112);
        const r = 22 * s;
        const [xT, yT] = P(52, 46), [xB, yB] = P(52, 176);
        const [xr1] = P(104, 0), [xr2] = P(196, 0), [xn] = P(236, 0), [xo] = P(300, 0);
        const yc1 = P(0, 92)[1], yc2 = P(0, 134)[1];
        // generator symbol with a square inside
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = T.wire;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(gx, gy, r, 0, TAU);
        g.fill();
        g.stroke();
        g.strokeStyle = T.analog;
        g.beginPath();
        g.moveTo(gx - r * 0.55, gy + r * 0.3);
        g.lineTo(gx - r * 0.55, gy - r * 0.3);
        g.lineTo(gx, gy - r * 0.3);
        g.lineTo(gx, gy + r * 0.3);
        g.lineTo(gx + r * 0.55, gy + r * 0.3);
        g.lineTo(gx + r * 0.55, gy - r * 0.3);
        g.stroke();
        g.restore();
        D.meterPart(g, 'source', gx, gy - r, gx, gy + r, { type: 'ac', vac: 1, iac: -res.Irms, label: 'V_{in}' });
        D.wire(g, [[gx, gy - r], [xT, yT], [xr1, yT]]);
        D.resistor(g, xr1, yT, xr2, yT, { ohms: R(), vac: res.VrRms, iac: res.Irms, label: 'R = ' + K.eng(R(), 'Ω') });
        D.wire(g, [[xr2, yT], [xo, yT]]);
        D.wire(g, [[xn, yT], [xn, yc1]]);
        D.capacitor(g, xn, yc1, xn, yc2, { value: Cv(), vac: res.VoRms, iac: res.Irms });
        D.wire(g, [[xn, yc2], [xn, yB]]);
        D.wire(g, [[gx, gy + r], [xB, yB], [xo, yB]]);
        D.ground(g, P(144, 0)[0], yB + 8);
        D.dot(g, xn, yT, 3.2);
        D.dot(g, xn, yB, 3.2);
        D.label(g, 'C = ' + K.eng(Cv(), 'F'), xn + 18 * s, (yc1 + yc2) / 2, { size: 12, bold: true });
        D.label(g, '±1 V', gx - r - 6, gy, { align: 'right', size: 11.5, color: T.analog, bold: true });
        D.label(g, K.eng(f0, 'Hz'), gx - r - 6, gy + 16, { align: 'right', size: 11, color: T.muted, mono: true });
        D.label(g, 'V_{out}', xo + 4, yT - 14, { align: 'right', size: 12, bold: true, color: T.trace2 });
        D.dot(g, xo, yT, 3.4, T.simBg);
        D.dot(g, xo, yB, 3.4, T.simBg);
        D.label(g, 'f_c = 1/(2πRC) = ' + K.eng(res.fc, 'Hz'), (xr1 + xo) / 2, yB + 22, { align: 'center', size: 12, bold: true, color: T.accent });
      }

      function drawScope(T, r) {
        const span = 2 / f0;
        const tdiv = span / 10;
        D.scope(g, r, {
          tSpan: span, vPerDiv: 0.5,
          traces: [
            { fn: (t) => vin(t, 1 / f0), color: T.trace1, label: 'CH1 in' },
            { fn: (t) => vout(t, res.tau, res.T0, res.Vp), color: T.trace2, label: 'CH2 out' },
          ],
          footer: '0.5 V/div   ' + K.eng(tdiv, 's') + '/div',
        });
        D.label(g, 'Oscilloscope', r.x, r.y - 11, { size: 11.5, bold: true, color: T.muted });
      }

      function drawSpectrum(T, r) {
        const ax = K.logAxes(g, r, { fmin: FMIN, fmax: FMAX, y: [-70, 10], ticksY: 8, fmtY: (v) => (v > 0 ? '+' : '') + v, yLabel: 'amplitude (dB re 1 V peak)', xLabel: 'frequency (Hz)' });
        // filter response, 0 dB at DC
        g.save();
        g.strokeStyle = T.accent;
        g.lineWidth = 2;
        g.beginPath();
        for (let k = 0; k <= 300; k++) {
          const f = FMIN * Math.pow(FMAX / FMIN, k / 300);
          const db = -10 * Math.log10(1 + Math.pow(f / res.fc, 2));
          const yy = ax.Y(Math.max(-70, db));
          k ? g.lineTo(ax.X(f), yy) : g.moveTo(ax.X(f), yy);
        }
        g.stroke();
        g.restore();
        const xc = ax.X(res.fc);
        if (res.fc > FMIN && res.fc < FMAX) {
          K.dashed(g, xc, r.y, xc, r.y + r.h, K.alpha(T.accent, 0.6), [4, 4], 1.2);
          K.tag(g, 'f_c', xc + 4, r.y + 10, { size: 11, bold: true, color: T.accent });
        }
        D.label(g, 'filter response (0 dB = passes unchanged)', r.x + r.w - 6, r.y + 10, { align: 'right', size: 10.5, color: T.accent, bg: K.alpha(T.simBg, 0.8), pad: 2 });
        const Ydb = (v) => ax.Y(Math.max(-70, Math.min(10, v)));
        for (let n = 1; n * f0 <= FMAX && n < 400; n += 2) {
          const f = n * f0;
          const ain = 20 * Math.log10(4 / (n * Math.PI));
          const aout = ain + 20 * Math.log10(res.gain(n));
          const xx = ax.X(f);
          g.save();
          g.strokeStyle = K.alpha(T.muted, 0.55);
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(xx, ax.Y(-70));
          g.lineTo(xx, Ydb(ain));
          g.stroke();
          g.strokeStyle = T.trace2;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(xx, ax.Y(-70));
          g.lineTo(xx, Ydb(aout));
          g.stroke();
          g.restore();
          if (aout > -70) D.dot(g, xx, Ydb(aout), 2.4, T.trace2);
          D.dot(g, xx, Ydb(ain), 2.2, T.muted);
          if (n <= 5 && n * f0 >= FMIN) D.label(g, n === 1 ? 'f' : n + 'f', xx, Ydb(ain) - 10, { align: 'center', size: 10, color: T.muted, mono: true });
        }
        D.label(g, '● input harmonics', r.x + 6, r.y + r.h - 22, { size: 10.5, color: T.muted, bg: K.alpha(T.simBg, 0.8), pad: 2 });
        D.label(g, '● output harmonics', r.x + 6, r.y + r.h - 8, { size: 10.5, color: T.trace2, bg: K.alpha(T.simBg, 0.8), pad: 2 });
      }

      const roFc = ctx.readout('Cutoff $f_c$', { color: 'var(--c-accent)' });
      const roRatio = ctx.readout('$f_c / f$');
      const roPP = ctx.readout('Output p-p', { color: 'var(--c-trace2)' });
      const roTr = ctx.readout('Rise time 10–90 %');
      const roEst = ctx.readout('$0.35/f_c$');
      let noteKey = '';
      function narrate() {
        const q = res.fc / f0;
        const key = q < 0.3 ? 'a' : q < 4 ? 'b' : q < 40 ? 'c' : 'd';
        if (key === noteKey) return;
        noteKey = key;
        const md = {
          a: '**Cutoff well below the square-wave frequency.** Even the fundamental is cut, and every harmonic is cut more: the harmonics now fall as $1/n^2$, like a triangle wave’s. The capacitor never gets near either level of the square wave, so the output is a small, almost triangular wave — the RC is acting as an *integrator*.',
          b: '**Cutoff near the square-wave frequency.** Only the first one or two harmonics get through with much of their size, so too few are left to build sharp edges. Each edge becomes a slow exponential curve that has barely settled (or has not) when the next edge arrives: a “shark-fin” wave.',
          c: '**A healthy cutoff.** The harmonics below $f_c$ pass almost unchanged and the higher ones are trimmed at 20 dB per decade. The output reaches full height but its corners are rounded: the edges take about $0.35/f_c$ to rise.',
          d: '**Cutoff far above the square wave.** Dozens of harmonics pass untouched, so the output is almost a perfect copy. Only on a fast time base would you see the rounded edges.',
        }[key];
        ctx.note(md);
      }
      const loop = ctx.loop(() => {
        const T = ctx.theme();
        const G = geo(c.W, c.H);
        c.clear();
        drawCircuit(T, G.sch);
        drawScope(T, G.scope);
        drawSpectrum(T, G.spec);
        roFc.set(K.eng(res.fc, 'Hz'));
        roRatio.set(K.sig(res.fc / f0, 3));
        roPP.set(K.eng(2 * res.Vp, 'V'));
        roTr.set(K.eng(res.tr, 's'));
        roEst.set(K.eng(res.trEst, 's'));
        narrate();
      }, { autoplay: false });
      const slF = ctx.slider({ label: 'Square-wave frequency f', min: 0, max: 300, step: 1, value: K.logPos(f0, 20, 20000, 300), fmt: (p) => K.eng(K.logVal(p, 20, 20000, 300), 'Hz'), onInput: (p) => { f0 = K.logVal(p, 20, 20000, 300); compute(); loop.redraw(); } });
      const slR = ctx.slider({ label: 'Resistance R', min: 0, max: RES.length - 1, step: 1, value: Ri, fmt: (i) => K.eng(RES[i], 'Ω'), onInput: (i) => { Ri = i; compute(); loop.redraw(); } });
      const segC = ctx.segmented({ label: 'Capacitance C', options: CAPS.map((v, i) => [String(i), K.eng(v, 'F')]), value: String(Ci), onChange: (v) => { Ci = Number(v); compute(); loop.redraw(); } });
      compute();
      return api;
    },
  });
})();
