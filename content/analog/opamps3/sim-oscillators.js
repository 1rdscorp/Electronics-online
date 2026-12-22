/* Op-amp circuits III — oscillator sims
 *   oscillator-startup     (animation) the Barkhausen loop: a Wien-bridge oscillator starting from noise, with the loop
 *                          gain below, at or above 1, and three ways of limiting the amplitude
 *   rc-oscillator-bench    (bench) Wien-bridge and RC phase-shift oscillators: R, C, amplifier gain, diode limiting;
 *                          frequency and waveform on a scope
 *   relaxation-oscillator  (bench) Schmitt trigger + RC astable, Schmitt + integrator function generator and an
 *                          adjustable-duty astable; the capacitor (or triangle) bouncing between the two thresholds
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.oa3Kit;
  const AK = EL.ampKit;
  const TAU = Math.PI * 2;
  const VSAT = 13;
  /** rms about the mean (what an AC voltmeter reads) of fn over rows. */
  function acRms(rows, fn) {
    if (!rows.length) return 0;
    let m = 0, q = 0;
    rows.forEach((r) => (m += fn(r)));
    m /= rows.length;
    rows.forEach((r) => (q += (fn(r) - m) ** 2));
    return Math.sqrt(q / rows.length);
  }

  /** Amplifier with an optional soft diode limiter: small-signal gain G, large-signal gain gL, knee vk (input-referred). */
  function amp(v, G, lim, gL, vk) {
    let y;
    if (lim && G > gL) y = gL * v + (G - gL) * vk * Math.tanh(v / vk);
    else y = G * v;
    return K.clamp(y, -VSAT, VSAT);
  }
  /** Gaussian noise (Box–Muller). */
  function gauss() {
    let u = 0;
    while (u === 0) u = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * Math.random());
  }

  /** Compact horizontal diode from x1 (anode) to x2 (cathode) at height y, with leads. */
  function miniDiode(g, x1, y, x2, color, on) {
    const T = EL.theme();
    const dir = x2 > x1 ? 1 : -1;
    const xm = (x1 + x2) / 2;
    const b = 6.5;
    g.save();
    g.strokeStyle = color || T.wire;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x1, y); g.lineTo(xm - dir * b * 0.7, y);
    g.moveTo(xm + dir * b * 0.7, y); g.lineTo(x2, y);
    g.stroke();
    g.beginPath();
    g.moveTo(xm - dir * b * 0.7, y - b); g.lineTo(xm - dir * b * 0.7, y + b); g.lineTo(xm + dir * b * 0.7, y); g.closePath();
    g.fillStyle = on ? T.warn : T.panel;
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(xm + dir * b * 0.7, y - b); g.lineTo(xm + dir * b * 0.7, y + b);
    g.stroke();
    g.restore();
  }

  /* ======================================================================= oscillator-startup */
  EL.sim('oscillator-startup', {
    title: 'How an oscillator starts: the loop gain',
    kind: 'animation',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'A Wien-bridge oscillator switched on with nothing but noise. Set the loop gain below, at or above 1 and watch the oscillation die away, hold, or grow until something limits it.',
    howto:
      '* The amplifier (gain $A$) feeds the frequency-selective network (gain $\\beta$ = 1/3 and 0° phase shift at $f_0$), which feeds the amplifier again. The product $A\\beta$ is the **loop gain**.\n' +
      '* Move the **Loop gain** slider. Below 1 the tiny noise signal shrinks each time around; above 1 it grows. The lower plot shows the size of the output in decibels, so steady growth is a straight line.\n' +
      '* Choose how the amplitude is **limited**: by the supply rails (clipping), by diodes that lower the gain as the signal grows, or by an automatic gain control that adjusts the gain slowly.\n' +
      '* Switch the feedback to **inverted** (180° around the loop) to see that the phase condition matters as much as the gain. **Restart** switches the oscillator off and on again.',
    defaults: { loopGain: 1.05, limit: 'diodes', feedback: 'pos' },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 700 ? 600 : Math.min(500, Math.max(430, w * 0.36))) });
      const g = c.g;
      const F0 = 1000;
      const RC = 1 / (TAU * F0);
      const DT = 1 / (F0 * 200);
      const RATE = 4e-3; // circuit seconds per animation second: 4 cycles per second
      let loopGain = Number(params.loopGain) || 1.05;
      let limit = ['clip', 'diodes', 'agc'].includes(params.limit) ? params.limit : 'diodes';
      let feedback = params.feedback === 'neg' ? 'neg' : 'pos';
      let vs = 0, vp = 0, vout = 0, env = 0, kc = 0, kint = 0, t = 0, acc = 0;
      const ring = new Float32Array(200);
      let ri = 0;
      let wave = [], envHist = [];
      let lastSample = 0, lastEnv = 0;
      let crossings = [], freq = NaN;
      let phase = 0, lastNote = '';

      const Kamp = () => 3 * loopGain;
      function reset() {
        vs = 0; vp = 0; vout = 0; env = 0; t = 0; acc = 0;
        ring.fill(0);
        ri = 0;
        kc = Kamp();
        kint = kc;
        wave = []; envHist = []; crossings = []; freq = NaN;
        lastSample = 0; lastEnv = 0;
      }
      reset();

      function stepCircuit() {
        const G = limit === 'agc' ? kc : Kamp();
        const sgn = feedback === 'neg' ? -1 : 1;
        const out = (p) => sgn * amp(p, G, limit === 'diodes', 2.4, 1.3);
        // RK2 on the Wien network (series R-C from the output to node P, parallel R-C from P to ground)
        const f = (s, p) => {
          const o = out(p);
          const i = (o - s - p) / 1; // R normalized to 1, so C = RC
          return [i / RC, (i - p) / RC];
        };
        const k1 = f(vs, vp);
        const k2 = f(vs + k1[0] * DT, vp + k1[1] * DT);
        vs += 0.5 * (k1[0] + k2[0]) * DT;
        vp += 0.5 * (k1[1] + k2[1]) * DT + gauss() * 2e-5;
        const prev = vout;
        vout = out(vp);
        t += DT;
        // envelope = largest |output| over the last cycle; the AGC integrates the error from 5 V slowly
        ring[ri] = Math.abs(vout);
        ri = (ri + 1) % ring.length;
        if (ri % 10 === 0) {
          let m = 0;
          for (let k = 0; k < ring.length; k++) if (ring[k] > m) m = ring[k];
          env = m;
        }
        if (limit === 'agc') {
          // proportional + integral control on the log of the amplitude error (a JFET or lamp does this in hardware)
          const e = Math.log(Math.max(env, 1e-9) / 5);
          kint = K.clamp(kint - 80 * e * DT, 1, Kamp());
          kc = K.clamp(kint - 0.32 * e, 1, Kamp());
        }
        if (prev < 0 && vout >= 0) {
          crossings.push(t);
          if (crossings.length > 6) crossings.shift();
          if (crossings.length >= 3 && env > 1e-3) freq = (crossings.length - 1) / (crossings[crossings.length - 1] - crossings[0]);
        }
        if (t - lastSample >= 1e-5) { wave.push([t, vout]); lastSample = t; }
        if (t - lastEnv >= 1e-4) { envHist.push([t, 20 * Math.log10(Math.max(1e-6, env))]); lastEnv = t; }
        while (wave.length && t - wave[0][0] > 6.5e-3) wave.shift();
        while (envHist.length && t - envHist[0][0] > 0.06) envHist.shift();
      }

      /** Small-signal growth per cycle in dB (Wien network: σ/ω0 = (K−3)/2). */
      function growthDb() {
        if (feedback === 'neg') return -Infinity;
        const z = (Kamp() - 3) / 2;
        if (Math.abs(z) >= 1) return z > 0 ? Infinity : -Infinity;
        return (20 / Math.LN10) * ((TAU * z) / Math.sqrt(1 - z * z));
      }

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 700) {
          const lh = Math.round(H * 0.46);
          const hw = Math.round((W - 18) / 2);
          return { loop: { x: 6, y: 6, w: W - 12, h: lh - 8 }, wav: { x: 6, y: lh + 2, w: hw, h: H - lh - 8 }, env: { x: hw + 12, y: lh + 2, w: W - hw - 18, h: H - lh - 8 } };
        }
        return { loop: { x: 4, y: 4, w: W - 8, h: 210 }, wav: { x: 4, y: 220, w: W - 8, h: (H - 228) / 2 - 3 }, env: { x: 4, y: 220 + (H - 228) / 2 + 3, w: W - 8, h: (H - 228) / 2 - 3 } };
      }

      function drawLoop(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'THE FEEDBACK LOOP' });
        const L = b.x + Math.min(70, b.w * 0.12), R = b.x + b.w - Math.min(90, b.w * 0.16);
        const Ty = b.y + (b.w < 500 ? 74 : 66), By = b.y + b.h - 34;
        const amid = (L + R) / 2;
        const wc = T.wire;
        // loop path (clockwise) for the moving dots
        const path = [[L, (Ty + By) / 2], [L, Ty], [R, Ty], [R, By], [L, By], [L, (Ty + By) / 2]];
        D.wire(g, path, { color: wc, width: 2.2 });
        // strength of the circulating signal → dot size
        const lev = K.clamp((20 * Math.log10(Math.max(1e-6, env)) + 90) / 115, 0, 1);
        D.flow(g, path, phase * 60, { spacing: 26, r: 1.6 + 4.2 * lev, kind: 'conventional', color: K.alpha(T.accent, 0.35 + 0.65 * lev) });
        // amplifier block
        const aw = Math.min(90, b.w * 0.16);
        g.save();
        g.beginPath();
        g.moveTo(amid - aw / 2, Ty - 28);
        g.lineTo(amid + aw / 2, Ty);
        g.lineTo(amid - aw / 2, Ty + 28);
        g.closePath();
        g.fillStyle = T.panel;
        g.fill();
        g.strokeStyle = T.ink;
        g.lineWidth = 2.4;
        g.stroke();
        g.restore();
        D.label(g, 'A', amid - aw * 0.18, Ty, { align: 'center', size: 15, bold: true });
        const G = limit === 'agc' ? kc : Kamp();
        D.label(g, 'amplifier, gain ' + (feedback === 'neg' ? '−' : '') + K.num(G, 3), amid, Ty - 40, { align: 'center', size: 11.5, bold: true, color: T.ink });
        // feedback network block
        const nw = Math.min(150, b.w * 0.3);
        g.save();
        D.roundRect(g, amid - nw / 2, By - 20, nw, 40, 8);
        g.fillStyle = T.panel;
        g.fill();
        g.strokeStyle = T.field;
        g.lineWidth = 2;
        g.stroke();
        g.restore();
        D.label(g, 'β = 1/3, 0° at f₀', amid, By, { align: 'center', size: 11.5, bold: true, color: T.field });
        D.label(g, 'Wien network', amid, By + 27, { align: 'center', size: 10.5, color: T.muted });
        // output tap
        D.arrow(g, R, Ty, b.x + b.w - 8, Ty, { color: T.trace2, width: 2, head: 8 });
        D.label(g, 'V_{out}', b.x + b.w - 10, Ty - 14, { align: 'right', size: 11.5, bold: true, color: T.trace2 });
        // noise injection
        D.label(g, '+ noise', L + 7, Ty + 15, { size: 10.5, color: T.muted });
        // loop gain badge in the middle
        const gd = growthDb();
        let lgTxt = K.num(loopGain, 3), verdict, col;
        if (feedback === 'neg') { lgTxt = '−' + lgTxt; verdict = 'phase 180°: no oscillation'; col = T.bad; }
        else if (loopGain < 0.995) { verdict = 'dies away'; col = T.bad; }
        else if (loopGain <= 1.005) { verdict = 'just holds'; col = T.warn; }
        else if (env > 2 && limit === 'agc') { lgTxt = K.num(kc / 3, 3); verdict = 'AGC holds it at 1'; col = T.good; }
        else if (env > 2) { verdict = 'grew, now limited'; col = T.good; }
        else { verdict = 'grows'; col = T.good; }
        D.label(g, 'Aβ = ' + lgTxt + ' → ' + verdict, amid, (Ty + By) / 2 - 6, { align: 'center', size: b.w < 500 ? 13 : 15, bold: true, color: col });
        if (isFinite(gd)) D.label(g, (gd >= 0 ? '+' : '') + K.num(gd, 2) + ' dB per cycle (small signals)', amid, (Ty + By) / 2 + 14, { align: 'center', size: 10.5, mono: true, color: T.muted });
      }

      function drawWave(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'OUTPUT — last 6 cycles' });
        const r = { x: b.x + 8, y: b.y + 22, w: b.w - 16, h: b.h - 30 };
        const span = 6e-3;
        D.scope(g, r, { divX: 6, divY: 6, tSpan: span, t0: t - span, traces: [{ points: wave, color: T.trace2, vPerDiv: 5 }] });
        // rails
        const Y = (v) => r.y + r.h / 2 - (v / 5) * (r.h / 6);
        K.dashed(g, r.x, Y(VSAT), r.x + r.w, Y(VSAT), K.alpha(T.bad, 0.7), [5, 4], 1.2);
        K.dashed(g, r.x, Y(-VSAT), r.x + r.w, Y(-VSAT), K.alpha(T.bad, 0.7), [5, 4], 1.2);
        D.label(g, '5 V/div  1 ms/div   rails ±13 V', r.x + r.w - 6, r.y + 10, { align: 'right', size: 10, mono: true, color: T.scopeText, bg: K.alpha(T.scopeBg, 0.8), pad: 2 });
      }

      function drawEnv(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'SIZE OF THE OUTPUT (dB re 1 V) — last 60 cycles' });
        const r = { x: b.x + 46, y: b.y + 26, w: b.w - 56, h: b.h - 40 };
        const ax = D.axes(g, r, { x: [-60, 0], y: [-100, 40], ticksX: r.w < 400 ? 3 : 6, ticksY: 7, crossX: -60, crossY: -100, fmtX: (v) => (v === 0 ? 'now' : Math.round(v) + ' ms'), fmtY: (v) => Math.round(v) });
        K.dashed(g, r.x, ax.Y(20 * Math.log10(VSAT)), r.x + r.w, ax.Y(20 * Math.log10(VSAT)), K.alpha(T.bad, 0.7), [5, 4], 1.1);
        D.label(g, 'rails', r.x + r.w - 4, ax.Y(20 * Math.log10(VSAT)) - 8, { align: 'right', size: 9.5, color: T.bad });
        g.save();
        g.beginPath();
        g.rect(r.x, r.y, r.w, r.h);
        g.clip();
        D.plot(g, ax, envHist.map(([tt, v]) => [(tt - t) * 1000, K.clamp(v, -110, 50)]), { color: T.accent, width: 2.2 });
        g.restore();
      }

      function narrate() {
        let s;
        const amp_ = env;
        if (feedback === 'neg') s = 'With the network’s output **inverted** the signal comes back 180° out of step and cancels itself: whatever the gain, nothing builds up. An oscillator needs the loop phase to be 0° (or 360°).';
        else if (loopGain < 0.995) s = 'Loop gain **below 1**: each time around the loop the signal comes back smaller, so the noise never builds up. An oscillator whose gain sags below 1 (a warm resistor, a weak transistor) simply stops.';
        else if (amp_ < 0.5) s = 'Loop gain ' + (loopGain <= 1.005 ? '**exactly 1** — in theory the signal just holds its size, but it never grows out of the noise, so in practice a little extra gain is needed to start.' : '**above 1**: the noise component at $f_0$ comes back a little bigger every cycle, so it grows exponentially — a straight rising line on the dB plot.');
        else if (limit === 'clip') s = 'Nothing limits the growth except the supply: the output **clips** at the rails, the effective loop gain drops to 1 on average, and the sine becomes flattened and distorted.';
        else if (limit === 'diodes') s = 'The **diodes** start to conduct as the output grows, lowering the amplifier gain until the average loop gain is exactly 1. The amplitude settles below the rails with only slight distortion.';
        else s = 'The **automatic gain control** measures the amplitude and slowly turns the gain down (a lamp or a JFET does this in real circuits) until the loop gain is exactly 1 at a 5 V peak — the cleanest sine of the three.';
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const Lo = layout();
        drawLoop(T, Lo.loop);
        drawWave(T, Lo.wav);
        drawEnv(T, Lo.env);
        narrate();
        roLg.set((feedback === 'neg' ? '−' : '') + K.num((limit === 'agc' ? kc : Kamp()) / 3, 3));
        roAmp.set(env < 1e-3 ? K.eng(env, 'V') : K.num(env, 3) + ' V');
        roF.set(env > 0.05 && isFinite(freq) ? K.eng(freq, 'Hz', 3) : '—');
        roK.set(K.num(limit === 'agc' ? kc : Kamp(), 3) + (limit === 'agc' ? ' (AGC)' : ''));
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          phase += dt;
          acc += dt * RATE;
          let n = 0;
          while (acc >= DT && n < 4000) {
            stepCircuit();
            acc -= DT;
            n++;
          }
          ctx.emit(state());
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { reset(); } });
      const sLg = ctx.slider({ label: 'Loop gain $A\\beta$', min: 0.8, max: 1.2, step: 0.005, value: loopGain, fmt: (v) => K.num(v, 3), onInput: (v) => { loopGain = v; kint = Math.min(kint, Kamp()); kc = limit === 'agc' ? Math.min(kc, Kamp()) : Kamp(); lastNote = ''; loop.redraw(); } });
      const segLim = ctx.segmented({ label: 'Amplitude limited by', options: [['clip', 'Supply rails'], ['diodes', 'Diodes'], ['agc', 'AGC']], value: limit, onChange: (v) => { limit = v; kc = Kamp(); kint = kc; lastNote = ''; loop.redraw(); } });
      const segFb = ctx.segmented({ label: 'Network output', options: [['pos', 'In phase (0°)'], ['neg', 'Inverted (180°)']], value: feedback, onChange: (v) => { feedback = v; lastNote = ''; loop.redraw(); } });
      ctx.button('Restart from noise', () => { reset(); lastNote = ''; loop.redraw(); }, 'small', 'reset');
      const roLg = ctx.readout('Loop gain', { color: 'var(--c-accent)' });
      const roK = ctx.readout('Amplifier gain');
      const roAmp = ctx.readout('Output peak');
      const roF = ctx.readout('Frequency', { color: 'var(--c-field)' });
      // a little head start so the first frame is not empty
      for (let i = 0; i < 200 * 45; i++) stepCircuit();
      function state() {
        return { loopGain, limit, feedback, amplitude: env, freq, gain: limit === 'agc' ? kc : Kamp() };
      }
      return {
        state,
        set(p) {
          if (p.loopGain != null) { loopGain = Number(p.loopGain); sLg.set(loopGain); kc = Kamp(); kint = kc; }
          if (p.limit) { limit = p.limit; segLim.set(limit); kc = Kamp(); kint = kc; }
          if (p.feedback) { feedback = p.feedback === 'neg' ? 'neg' : 'pos'; segFb.set(feedback); }
          if (p.restart) reset();
          lastNote = '';
          loop.redraw();
          ctx.emit(state());
        },
        destroy() {},
      };
    },
  });

  /* ======================================================================= rc-oscillator-bench */
  EL.sim('rc-oscillator-bench', {
    title: 'RC oscillators: Wien bridge and phase shift',
    kind: 'bench',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'Build a Wien-bridge or an RC phase-shift oscillator: choose R and C, set the amplifier gain with the feedback resistor, add diode limiting, and read the frequency and waveform on the scope.',
    howto:
      '* Choose the **Circuit**. A Wien bridge needs an amplifier gain of **3**, an RC phase-shift oscillator a gain of **29**.\n' +
      '* **R** and **C** set the frequency: $f = 1/(2\\pi RC)$ for the Wien bridge and $f = 1/(2\\pi\\sqrt{6}RC)$ for the phase-shift circuit.\n' +
      '* Slide **R_f** to change the gain. Too little and the oscillation dies; much more and the output clips. With **diode limiting** on, a little extra gain gives a clean sine. (The diode pair is drawn across $R_f$ to keep the schematic simple; it stands for the usual limiter that shunts only part of $R_f$, so the gain eases down as the output grows instead of collapsing.)\n' +
      '* The scope shows the steady output after the oscillator has been running for a while; the readouts compare the measured frequency with the formula.',
    defaults: { circuit: 'wien', R: 10000, C: 10e-9, Rf: 22000, diodes: true },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 700 ? 560 : Math.min(420, Math.max(360, w * 0.3))) });
      const g = c.g;
      const RS = K.eseries(1000, 100000, 'E12');
      const CS = K.eseries(1e-9, 1e-6, 'E6');
      let circuit = params.circuit === 'phase' ? 'phase' : 'wien';
      let R = Number(params.R) || 10000;
      let C = Number(params.C) || 10e-9;
      let Rf = Number(params.Rf) || 22000;
      if (circuit === 'phase' && (Rf < 20 * R || Rf > 40 * R)) Rf = 31 * R;
      let diodes = params.diodes !== false;
      let sim = null;
      let lastNote = '';

      const RI = 10000; // Wien: resistor from − input to ground
      const gainOf = () => (circuit === 'wien' ? 1 + Rf / RI : Rf / R);
      const need = () => (circuit === 'wien' ? 3 : 29);
      /** True when the gain is exactly the needed value (loop gain 1): the start-up disturbance neither grows nor dies. */
      const marginal = () => Math.abs(gainOf() / need() - 1) < 5e-4;
      const fTheory = () => (circuit === 'wien' ? 1 / (TAU * R * C) : 1 / (TAU * Math.sqrt(6) * R * C));
      const rfRange = () => (circuit === 'wien' ? [15000, 30000, 100] : [Math.round(20 * R), Math.round(40 * R), Math.max(1, Math.round(R / 10))]);

      /** Run the oscillator from a small start until it settles; keep the last few cycles. */
      function run() {
        const f0 = fTheory();
        const dt = 1 / (f0 * 240);
        const G = gainOf();
        const req = need();
        const gL = 0.8 * req;
        const vk = 2.9 / req; // diodes start to conduct when the output reaches a few volts
        let st = circuit === 'wien' ? [0, 0.05] : [0.05, 0, 0];
        let lastVD = 0;
        const out = [];
        const total = 420 * 240;
        const keep = 9 * 240;
        let V0 = 0;
        const rec = []; // the state alongside out, for the multimeter
        for (let k = 0; k < total; k++) {
          if (circuit === 'wien') {
            const f = (s) => {
              const o = amp(s[1], G, diodes, gL, vk);
              const i = (o - s[0] - s[1]) / R;
              return [i / C, (i - s[1] / R) / C, o];
            };
            const k1 = f(st);
            const k2 = f([st[0] + k1[0] * dt, st[1] + k1[1] * dt]);
            st = [st[0] + 0.5 * (k1[0] + k2[0]) * dt, st[1] + 0.5 * (k1[1] + k2[1]) * dt];
            V0 = amp(st[1], G, diodes, gL, vk);
          } else {
            // three C–R sections; the last R is the inverting amplifier's input resistor (virtual ground)
            // VD = V0 − S with V0 = −amp(VD): Newton's method from the previous solution (amp is monotonic)
            const dAmp = (m) => {
              const y = amp(m, G, diodes, gL, vk);
              if (Math.abs(y) >= VSAT) return 0;
              if (!diodes || G <= gL) return G;
              const c = Math.cosh(m / vk);
              return gL + (G - gL) / (c * c);
            };
            const solve = (S) => {
              let m = lastVD;
              for (let j = 0; j < 30; j++) {
                const hv = m + S + amp(m, G, diodes, gL, vk);
                const step = hv / (1 + dAmp(m));
                m -= step;
                if (Math.abs(step) < 1e-9) break;
              }
              lastVD = m;
              return { VD: m, V0: -amp(m, G, diodes, gL, vk) };
            };
            const f = (s) => {
              const sol = solve(s[0] + s[1] + s[2]);
              const VA = sol.V0 - s[0], VB = VA - s[1];
              const i3 = sol.VD / R, i2 = VB / R + i3, i1 = VA / R + i2;
              return [i1 / C, i2 / C, i3 / C];
            };
            const k1 = f(st);
            const k2 = f(st.map((v, i) => v + k1[i] * dt));
            st = st.map((v, i) => v + 0.5 * (k1[i] + k2[i]) * dt);
            V0 = solve(st[0] + st[1] + st[2]).V0;
          }
          if (k >= total - keep) out.push([(k - (total - keep)) * dt, V0]);
          if (k >= total - keep) rec.push(circuit === 'wien' ? [st[0], st[1], V0] : [st[0], st[1], st[2], lastVD, V0]);
          if (Math.abs(V0) < 1e-9 && k > total / 2) break;
        }
        // measure: peak and rising zero crossings
        let pk = 0;
        out.forEach((p) => (pk = Math.max(pk, Math.abs(p[1]))));
        const cr = [];
        for (let i = 1; i < out.length; i++) if (out[i - 1][1] < 0 && out[i][1] >= 0) cr.push(out[i - 1][0] + ((0 - out[i - 1][1]) / (out[i][1] - out[i - 1][1])) * dt);
        const fMeas = pk > 0.05 && cr.length >= 2 ? (cr.length - 1) / (cr[cr.length - 1] - cr[0]) : NaN;
        const clipped = out.some((p) => Math.abs(p[1]) >= VSAT - 1e-6);
        const trig = cr.length ? cr[0] : 0;
        sim = { out: out.filter((p) => p[0] >= trig).map((p) => [p[0] - trig, p[1]]), pk, fMeas, clipped, dt, tdiv: K.timeDiv(2.5 / f0, 8) };
        sim.meter = meterOf(rec);
      }
      /** rms of every node and part over the whole cycles of the settled oscillation (first to last rising crossing). */
      function meterOf(rec) {
        const o = (r) => r[r.length - 1];
        const ups = [];
        for (let i = 1; i < rec.length; i++) if (o(rec[i - 1]) < 0 && o(rec[i]) >= 0) ups.push(i);
        const rows = ups.length >= 2 ? rec.slice(ups[0], ups[ups.length - 1]) : rec;
        const q = (fn) => acRms(rows, fn);
        if (circuit === 'wien') {
          // [series C, P = parallel R ∥ C, output]; the − input follows P while the op-amp is linear
          const vm = (r) => (diodes ? r[1] : (r[2] * RI) / (RI + Rf));
          const iS = (r) => (r[2] - r[0] - r[1]) / R;
          return {
            out: q((r) => r[2]), vm: q(vm), P: q((r) => r[1]),
            Rs: q((r) => r[2] - r[0] - r[1]), Cs: q((r) => r[0]), iS: q(iS), iCp: q((r) => iS(r) - r[1] / R),
            Rf: q((r) => vm(r) - r[2]), Ri: q(vm),
          };
        }
        // [C1, C2, C3, V_D, output]: A = out − C1, B = A − C2, D = B − C3; the − input is a virtual ground
        const VA = (r) => r[4] - r[0], VB = (r) => VA(r) - r[1];
        const i3 = (r) => r[3] / R, i2 = (r) => VB(r) / R + i3(r), i1 = (r) => VA(r) / R + i2(r);
        return {
          out: q((r) => r[4]), vm: 0, VA: q(VA), VB: q(VB), VD: q((r) => r[3]),
          C1: q((r) => r[0]), C2: q((r) => r[1]), C3: q((r) => r[2]), i1: q(i1), i2: q(i2), i3: q(i3), Rf: q((r) => r[4]),
        };
      }

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 700) {
          const lw = Math.round(K.clamp(W * 0.46, 330, 560));
          return { sch: { x: 6, y: 6, w: lw - 6, h: H - 12 }, scope: { x: lw + 8, y: 6, w: W - lw - 14, h: H - 12 } };
        }
        return { sch: { x: 4, y: 4, w: W - 8, h: 280 }, scope: { x: 4, y: 290, w: W - 8, h: H - 294 } };
      }

      function part(T, kind, x1, y1, x2, y2, label, side, m) {
        if (kind === 'R') D.resistor(g, x1, y1, x2, y2, Object.assign({ len: 36, color: T.analog, width: 2.2 }, m));
        else D.capacitor(g, x1, y1, x2, y2, Object.assign({ color: T.good, gap: 8, plate: 11 }, m));
        if (label) {
          const vert = Math.abs(x2 - x1) < 1;
          D.label(g, label, vert ? x1 + (side || -1) * 16 : (x1 + x2) / 2, vert ? (y1 + y2) / 2 : y1 - 16, { align: vert ? (side > 0 ? 'left' : 'right') : 'center', size: 12, bold: true, color: kind === 'R' ? T.analog : T.good });
        }
      }

      /** Back-to-back diodes across the stretch x1..x2 of a horizontal wire at height y (drawn above it). */
      function diodePair(T, x1, x2, y, vac1, vac2) {
        const col = diodes ? T.warn : K.alpha(T.muted, 0.55);
        const wc = diodes ? T.wire : K.alpha(T.muted, 0.55);
        const ya = y - 17, yb = y - 36;
        D.wire(g, [[x1, y], [x1, yb]], { color: wc, width: 1.8, vac: vac1 });
        D.wire(g, [[x2, y], [x2, yb]], { color: wc, width: 1.8, vac: vac2 });
        miniDiode(g, x1, ya, x2, col, false);
        miniDiode(g, x2, yb, x1, col, false);
        D.dot(g, x1, y, 2.6);
        D.dot(g, x2, y, 2.6);
        if (!diodes) D.label(g, 'off', x2 + 4, yb, { size: 9.5, color: T.muted });
      }

      function drawWien(T, b) {
        const wc = T.wire;
        const xop = b.x + Math.round(b.w * 0.5) - 10;
        const yc = b.y + K.clamp(b.h * 0.4, 90, 150);
        const pins = D.opamp(g, xop, yc, { w: 64, h: 62, supplies: false });
        const yM = pins.inM[1], yP = pins.inP[1];
        const xo = pins.out[0] + 26;
        const mv = sim.meter;
        const Rm = (r, vac) => ({ ohms: r, vac, iac: vac / r });
        const Cm = (vac, iac) => ({ i: 0, vac, iac });
        D.wire(g, [pins.out, [xo, yc]], { color: wc, vac: mv.out });
        D.dot(g, xo, yc, 3.2);
        D.label(g, 'V_{out}', xo + 6, yc - 14, { size: 12, bold: true, color: T.trace2 });
        // negative feedback over the top: Rf (with the limiting diodes) and Ri to ground
        const xm = xop - 16;
        const yF = yc - 50;
        D.wire(g, [pins.inM, [xm, yM], [xm, yF]], { color: wc, vac: mv.vm });
        D.wire(g, [[xo, yc], [xo, yF]], { color: wc, vac: mv.out });
        part(T, 'R', xm, yF, xo, yF, null, 0, Rm(Rf, mv.Rf));
        D.label(g, 'R_f', (xm + xo) / 2, yF + 17, { align: 'center', size: 12, bold: true, color: T.analog });
        diodePair(T, xm + 12, xo - 12, yF, mv.vm, mv.out);
        const xg = xm - 58;
        part(T, 'R', xm, yM, xg, yM, null, 0, Rm(RI, mv.Ri));
        D.label(g, 'R_i', (xm + xg) / 2, yM + 17, { align: 'center', size: 12, bold: true, color: T.analog });
        D.wire(g, [[xg, yM], [xg, yM + 10]], { color: wc });
        D.ground(g, xg, yM + 18);
        D.dot(g, xm, yM, 3);
        // positive feedback below: series R–C from the output to node P, parallel R ∥ C from P to ground
        const xP = xop - 30;
        const yL = yc + 58;
        const yN = b.y + b.h - 26;
        D.wire(g, [[xo, yc], [xo, yL]], { color: wc, vac: mv.out });
        part(T, 'R', xo, yL, xo - 56, yL, null, 0, Rm(R, mv.Rs));
        D.label(g, 'R', xo - 28, yL + 17, { align: 'center', size: 12, bold: true, color: T.analog });
        part(T, 'C', xo - 56, yL, xP, yL, null, 0, Cm(mv.Cs, mv.iS));
        D.label(g, 'C', (xo - 56 + xP) / 2, yL + 19, { align: 'center', size: 12, bold: true, color: T.good });
        D.wire(g, [[xP, yL], [xP, yP], pins.inP], { color: wc, vac: mv.P });
        const xr = xP - 22, xcp = xP - 58;
        D.wire(g, [[xP, yL], [xcp, yL]], { color: wc, vac: mv.P });
        part(T, 'R', xr, yL, xr, yN, 'R', 1, Rm(R, mv.P));
        part(T, 'C', xcp, yL, xcp, yN, 'C', -1, Cm(mv.P, mv.iCp));
        D.wire(g, [[xcp, yN], [xr, yN]], { color: wc });
        D.wire(g, [[(xr + xcp) / 2, yN], [(xr + xcp) / 2, yN + 4]], { color: wc });
        D.ground(g, (xr + xcp) / 2, yN + 12);
        D.dot(g, xP, yL, 3);
        D.dot(g, xr, yL, 3);
        D.label(g, 'P', xP + 6, yL - 10, { size: 10.5, bold: true, color: T.muted });
      }

      function drawPhase(T, b) {
        const wc = T.wire;
        const xop = b.x + b.w - 140;
        const yc = b.y + K.clamp(b.h * 0.42, 92, 150);
        const pins = D.opamp(g, xop, yc, { w: 64, h: 62, supplies: false });
        const yM = pins.inM[1];
        const xo = pins.out[0] + 22;
        const mv = sim.meter;
        const Rm = (r, vac) => ({ ohms: r, vac, iac: vac / r });
        D.wire(g, [pins.out, [xo, yc]], { color: wc, vac: mv.out });
        D.wire(g, [pins.inP, [xop - 12, pins.inP[1]], [xop - 12, pins.inP[1] + 12]], { color: wc });
        D.ground(g, xop - 12, pins.inP[1] + 20);
        // Rf over the top, diodes across it
        const xm = xop - 22;
        const yTop = yc - 52;
        D.wire(g, [pins.inM, [xm, yM], [xm, yTop]], { color: wc, vac: mv.vm });
        part(T, 'R', xm, yTop, xo, yTop, null, 0, Rm(Rf, mv.Rf));
        D.label(g, 'R_f', (xm + xo) / 2, yTop + 17, { align: 'center', size: 12, bold: true, color: T.analog });
        diodePair(T, xm + 12, xo - 12, yTop, mv.vm, mv.out);
        D.wire(g, [[xo, yTop], [xo, yc]], { color: wc, vac: mv.out });
        // ladder: output → C → (R to ground) → C → (R to ground) → C → R → − input (virtual ground)
        const yB = b.y + b.h - 14;
        const yL = yB - 46;
        const xs = b.x + 22;
        D.wire(g, [[xo, yc], [xo, yB], [xs, yB], [xs, yM]], { color: wc, vac: mv.out });
        const seg = (xm - xs) / 4;
        // shunt resistors to ground at A and B only: the third R of the ladder is the amplifier's input resistor
        const lad = [[mv.C1, mv.i1, mv.VA], [mv.C2, mv.i2, mv.VB], [mv.C3, mv.i3]];
        for (let i = 0; i < 3; i++) {
          const x1 = xs + i * seg, x2 = x1 + seg;
          part(T, 'C', x1, yM, x2, yM, null, 0, { i: 0, vac: lad[i][0], iac: lad[i][1] });
          D.label(g, 'C', (x1 + x2) / 2, yM - 19, { align: 'center', size: 12, bold: true, color: T.good });
          if (i === 2) break;
          part(T, 'R', x2, yM, x2, yL, 'R', 1, Rm(R, lad[i][2]));
          D.wire(g, [[x2, yL], [x2, yL + 4]], { color: wc });
          D.ground(g, x2, yL + 12);
          D.dot(g, x2, yM, 3);
        }
        part(T, 'R', xs + 3 * seg, yM, xm, yM, null, 0, { ohms: R, vac: mv.VD, iac: mv.i3 });
        D.label(g, 'R', xs + 3.5 * seg, yM - 17, { align: 'center', size: 12, bold: true, color: T.analog });
        D.dot(g, xm, yM, 3);
        D.dot(g, xo, yc, 3.2);
        D.label(g, 'V_{out}', xo + 6, yc - 14, { size: 12, bold: true, color: T.trace2 });
      }

      function drawSchematic(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: circuit === 'wien' ? 'WIEN-BRIDGE OSCILLATOR' : 'RC PHASE-SHIFT OSCILLATOR' });
        const inner = { x: b.x + 6, y: b.y + 22, w: b.w - 12, h: b.h - 50 };
        if (circuit === 'wien') K.scaled(g, inner, 340, 240, (bb) => drawWien(T, bb), 1.4);
        else K.scaled(g, inner, 430, 240, (bb) => drawPhase(T, bb), 1.3, 0.78);
        const G = gainOf();
        const txt = 'R ' + K.eng(R, 'Ω') + '   C ' + K.eng(C, 'F') + '   R_f ' + K.eng(Rf, 'Ω') + (circuit === 'wien' ? '   R_i 10 kΩ' : '');
        D.label(g, txt, b.x + 10, b.y + b.h - 12, { size: 10.5, mono: true, color: T.muted });
        D.label(g, 'gain ' + K.num(G, 3) + ' (needs ' + need() + ')', b.x + b.w - 10, b.y + 13, { align: 'right', size: 11.5, bold: true, mono: true, color: G < need() ? T.bad : T.good });
      }

      function drawScope(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'SCOPE — output' });
        const r = { x: b.x + 10, y: b.y + 24, w: b.w - 20, h: b.h - 34 };
        const vpd = [0.5, 1, 2, 5].find((v) => sim.pk / v <= 3.2) || 5;
        const tSpan = sim.tdiv * 8;
        const pts = sim.out.filter((p) => p[0] <= tSpan * 1.01);
        D.scope(g, r, { divX: 8, divY: 8, tSpan, traces: [{ points: pts, color: T.trace2, vPerDiv: vpd }] });
        D.label(g, vpd + ' V/div   ' + ctx.fmt(sim.tdiv, 's') + '/div   triggered on the rising edge', r.x + r.w - 6, r.y + 11, { align: 'right', size: 10, mono: true, color: T.scopeText, bg: K.alpha(T.scopeBg, 0.8), pad: 2 });
        if (sim.pk < 0.05) D.label(g, marginal() ? 'NO GROWTH — loop gain exactly 1' : 'NO OSCILLATION — loop gain below 1', r.x + r.w / 2, r.y + r.h / 2 - 22, { align: 'center', size: 12, bold: true, color: T.bad, bg: K.alpha(T.scopeBg, 0.85), pad: 3 });
        else if (sim.clipped) D.label(g, 'CLIPPING AT THE RAILS', r.x + 8, r.y + r.h - 11, { size: 10.5, bold: true, color: T.bad, bg: K.alpha(T.scopeBg, 0.85), pad: 2 });
      }

      function narrate() {
        const G = gainOf();
        let s;
        if (marginal()) s = 'The gain is exactly ' + need() + ', so the loop gain is exactly 1: the oscillation neither grows nor dies, and stays at the tiny size it started with' + (sim.pk >= 0.05 ? ' (about ' + K.num(sim.pk, 2) + ' V peak)' : '') + '. In a real circuit the slightest drift down and it dies, the slightest drift up and it grows to the rails. Raise $R_f$ a little so that it starts reliably' + (diodes ? '; the diodes then hold the amplitude.' : ', and turn on the **diode limiting** to hold the amplitude.');
        else if (sim.pk < 0.05) s = 'The amplifier gain is ' + K.num(G, 3) + ', below the ' + need() + ' that the network’s loss of 1/' + need() + ' needs, so the loop gain is below 1 and nothing starts. Raise $R_f$.';
        else if (sim.clipped && !diodes) s = 'Gain ' + K.num(G, 3) + ' is more than the ' + need() + ' needed and nothing but the rails limits the amplitude, so the output clips into a flat-topped wave. Turn on the **diode limiting**, or bring the gain closer to ' + need() + '.';
        else if (diodes) s = 'Small signals see a gain of ' + K.num(G, 3) + ' (loop gain above 1, so it starts reliably); as the output grows the diodes conduct and lower the gain to exactly ' + need() + '. The result is a steady sine of about ' + K.num(sim.pk, 2) + ' V peak at ' + ctx.fmt(sim.fMeas, 'Hz') + '.';
        else s = 'Gain exactly ' + need() + ': in theory the oscillation keeps whatever size it started with. In practice any drift down and it dies, any drift up and it grows to the rails — which is why real oscillators use automatic amplitude control.';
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
        drawScope(T, Lo.scope);
        narrate();
        roFt.set(ctx.fmt(fTheory(), 'Hz'));
        roFm.set(isFinite(sim.fMeas) && sim.pk > 0.05 ? ctx.fmt(sim.fMeas, 'Hz') : '—');
        roVpp.set(K.num(2 * sim.pk, 3) + ' V');
        roG.set(K.num(gainOf(), 3) + ' / ' + need());
      }
      const loop = ctx.loop(() => draw(), { autoplay: false });
      const segC = ctx.segmented({ label: 'Circuit', options: [['wien', 'Wien bridge'], ['phase', 'RC phase shift']], value: circuit, onChange: (v) => { circuit = v; Rf = v === 'wien' ? 22000 : Math.round(31 * R); syncRf(); changed(); } });
      const sR = ctx.slider({ label: 'R', min: 0, max: RS.length - 1, step: 1, value: K.nearestIndex(RS, R), fmt: (k) => K.eng(RS[k], 'Ω'), onInput: (k) => { const ratio = Rf / R; R = RS[k]; if (circuit === 'phase') Rf = Math.round(ratio * R); syncRf(); changed(); } });
      const sC = ctx.slider({ label: 'C', min: 0, max: CS.length - 1, step: 1, value: K.nearestIndex(CS, C), fmt: (k) => K.eng(CS[k], 'F'), onInput: (k) => { C = CS[k]; changed(); } });
      const sRf = ctx.slider({ label: '$R_f$ (sets the gain)', min: 15000, max: 30000, step: 100, value: Rf, fmt: (v) => K.eng(v, 'Ω'), onInput: (v) => { Rf = v; changed(); } });
      const tD = ctx.toggle({ label: 'Diode limiting', value: diodes, onChange: (v) => { diodes = v; changed(); } });
      const roFt = ctx.readout('Formula $f$', { color: 'var(--c-accent)' });
      const roFm = ctx.readout('Measured $f$', { color: 'var(--c-field)' });
      const roVpp = ctx.readout('Output p-p');
      const roG = ctx.readout('Gain / needed');
      function syncRf() {
        const [lo, hi, st] = rfRange();
        sRf.input.min = lo;
        sRf.input.max = hi;
        sRf.input.step = st;
        Rf = K.clamp(Rf, lo, hi);
        sRf.set(Rf);
      }
      function changed() {
        run();
        lastNote = '';
        loop.redraw();
        ctx.emit(state());
      }
      syncRf();
      run();
      function state() {
        return { circuit, R, C, Rf, diodes, gain: gainOf(), needed: need(), fTheory: fTheory(), fMeasured: sim.fMeas, vpp: 2 * sim.pk, clipped: sim.clipped, oscillating: sim.pk > 0.05 };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.circuit) { circuit = p.circuit === 'phase' ? 'phase' : 'wien'; segC.set(circuit); }
          const ratio = Rf / R;
          if (p.R != null) { R = Number(p.R); sR.set(K.nearestIndex(RS, R)); }
          if (p.C != null) { C = Number(p.C); sC.set(K.nearestIndex(CS, C)); }
          if (p.Rf != null) Rf = Number(p.Rf);
          else if (p.circuit) Rf = circuit === 'wien' ? 22000 : Math.round(31 * R);
          else if (p.R != null && circuit === 'phase') Rf = Math.round(ratio * R); // keep the gain, as the R slider does
          if (p.diodes != null) { diodes = !!p.diodes; tD.input.checked = diodes; }
          syncRf();
          changed();
        },
        destroy() {},
      };
    },
  });

  /* ======================================================================= relaxation-oscillator */
  EL.sim('relaxation-oscillator', {
    title: 'Relaxation oscillators: astable and function generator',
    kind: 'bench',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'A Schmitt trigger and an RC network make a square-wave oscillator; a Schmitt trigger and an integrator make a triangle-and-square function generator. Watch the capacitor bounce between the two thresholds and measure the period.',
    howto:
      '* **Astable:** the op-amp output charges C through R until the capacitor voltage reaches the threshold set by $R_1$ and $R_2$; then the output flips and C heads the other way. $T = 2RC\\ln\\frac{1+\\beta}{1-\\beta}$ with $\\beta = R_2/(R_1+R_2)$.\n' +
      '* **Function generator:** a Schmitt trigger drives an integrator, which ramps at a constant rate between $\\pm V_{sat}R_2/R_1$: a triangle wave and a square wave, $f = R_1/(4RCR_2)$.\n' +
      '* **Adjustable duty:** two diodes give the capacitor separate charge and discharge paths through the two halves of a potentiometer, so the duty cycle changes while the period stays almost the same.\n' +
      '* The scope draws in slow motion so you can follow the cycle; the readouts give the real period and frequency. The op-amps run from ±15 V (output ±13 V) and slew at 13 V/µs.',
    defaults: { mode: 'astable', R: 10000, C: 100e-9, R1: 10000, R2: 10000, duty: 0.5 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 700 ? 600 : Math.min(450, Math.max(400, w * 0.33))) });
      const g = c.g;
      const RS = K.eseries(1000, 1e6, 'E12');
      const CS = K.eseries(1e-9, 10e-6, 'E6');
      const R12 = K.eseries(1000, 100000, 'E12');
      const SR = 13e6; // V/s
      const VD = 0.6; // diode drop in the duty-cycle circuit
      let mode = ['astable', 'triangle', 'duty'].includes(params.mode) ? params.mode : 'astable';
      let R = Number(params.R) || 10000;
      let C = Number(params.C) || 100e-9;
      let R1 = Number(params.R1) || 10000;
      let R2 = Number(params.R2) || 10000;
      let duty = Number(params.duty) || 0.5;
      let sim = null;
      let tau = 0; // animation clock
      let lastNote = '';

      const beta = () => R2 / (R1 + R2);
      /** Formula period (ideal op-amp, no diode drops). */
      function Tformula() {
        if (mode === 'triangle') return R2 < R1 ? (4 * R * C * R2) / R1 : Infinity;
        const b = beta();
        return 2 * R * C * Math.log((1 + b) / (1 - b));
      }

      /** Integrate a few cycles from switch-on and keep the last two in steady state. */
      function run() {
        const Tf = Tformula();
        if (!isFinite(Tf)) {
          sim = { ok: false, T: Infinity, pts: [], vth: [VSAT * (R2 / R1), -VSAT * (R2 / R1)] };
          return;
        }
        const dt = Tf / 4000;
        let vo = VSAT, vc = 0, tri = 0;
        let t = 0;
        const rises = [], falls = [];
        const rec = [];
        const maxT = Tf * 80; // long enough for a slew-limited (slower) oscillation
        while (t < maxT && rises.length < 5) {
          // comparator decision
          let target;
          if (mode === 'triangle') {
            const vplus = (tri * R1 + vo * R2) / (R1 + R2);
            target = vplus > 0 ? VSAT : -VSAT;
          } else {
            const vplus = beta() * vo;
            target = vplus > vc ? VSAT : -VSAT;
          }
          const prev = vo;
          vo += K.clamp(target - vo, -SR * dt, SR * dt);
          if (prev < 0 && vo >= 0) rises.push(t);
          if (prev > 0 && vo <= 0) falls.push(t);
          // timing network
          if (mode === 'astable') vc += ((vo - vc) / (R * C)) * dt;
          else if (mode === 'duty') {
            const Ra = Math.max(200, 2 * R * duty), Rb = Math.max(200, 2 * R * (1 - duty));
            if (vo - vc > VD) vc += ((vo - VD - vc) / (Ra * C)) * dt;
            else if (vo - vc < -VD) vc += ((vo + VD - vc) / (Rb * C)) * dt;
          } else tri = K.clamp(tri - (vo / (R * C)) * dt, -VSAT, VSAT);
          t += dt;
          if (rises.length >= 3) rec.push([t, vo, mode === 'triangle' ? tri : vc]);
        }
        const T = rises.length >= 5 ? rises[4] - rises[3] : NaN;
        const t0 = rises.length >= 5 ? rises[2] : 0;
        const pts = rec.filter((p) => p[0] >= t0 && p[0] <= t0 + 2 * T + dt).map((p) => [p[0] - t0, p[1], p[2]]);
        const lastFall = falls.filter((x) => x > t0).find(() => true);
        const high = isFinite(T) && lastFall != null ? lastFall - t0 : NaN;
        let mx = -1e9, mn = 1e9;
        pts.forEach((p) => { mx = Math.max(mx, p[2]); mn = Math.min(mn, p[2]); });
        const vth = mode === 'triangle' ? [VSAT * (R2 / R1), -VSAT * (R2 / R1)] : [beta() * VSAT, -beta() * VSAT];
        sim = { ok: isFinite(T), T, pts, high, duty: high / T, vmax: mx, vmin: mn, vth };
      }
      /** Value of the steady waveform at time t (wraps over the two recorded periods). */
      function at(t) {
        const P = sim.pts;
        if (!P.length) return [0, VSAT, 0];
        const span = P[P.length - 1][0];
        const tt = ((t % span) + span) % span;
        let lo = 0, hi = P.length - 1;
        while (hi - lo > 1) {
          const m = (lo + hi) >> 1;
          if (P[m][0] <= tt) lo = m;
          else hi = m;
        }
        return P[lo];
      }

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 700) {
          const lw = Math.round(K.clamp(W * 0.44, 320, 540));
          return { sch: { x: 6, y: 6, w: lw - 6, h: H - 12 }, scope: { x: lw + 8, y: 6, w: W - lw - 14, h: H - 12 } };
        }
        return { sch: { x: 4, y: 4, w: W - 8, h: 320 }, scope: { x: 4, y: 330, w: W - 8, h: H - 334 } };
      }

      function part(T, kind, x1, y1, x2, y2, label, side, o, m) {
        o = o || {};
        if (kind === 'R') D.resistor(g, x1, y1, x2, y2, Object.assign({ len: o.len || 34, color: T.analog, width: 2.2 }, m));
        else D.capacitor(g, x1, y1, x2, y2, Object.assign({ color: T.good, gap: 8, plate: 12, charge: o.charge }, m));
        if (label) {
          const vert = Math.abs(x2 - x1) < 1;
          D.label(g, label, vert ? x1 + (side || -1) * 17 : (x1 + x2) / 2, vert ? (y1 + y2) / 2 : y1 + (side > 0 ? 18 : -16), { align: vert ? (side > 0 ? 'left' : 'right') : 'center', size: 12, bold: true, color: kind === 'R' ? T.analog : T.good });
        }
      }

      function drawAstable(T, b, now) {
        const wc = T.wire;
        const vo = now[1], vc = now[2];
        const yTop = b.y + 30;
        const y2 = yTop + 32;
        const xop = b.x + Math.round(b.w * 0.46);
        const yc = mode === 'duty' ? Math.max(b.y + b.h * 0.42, y2 + 72) : Math.max(b.y + b.h * 0.42, yTop + 70);
        const pins = D.opamp(g, xop, yc, { w: 66, h: 64, supplies: true, vcc: 15 });
        const xo = pins.out[0] + 28;
        const yM = pins.inM[1], yP = pins.inP[1];
        const xC = xop - 62;
        // the present values, for the multimeter
        const vp = beta() * vo, iDiv = vo / (R1 + R2);
        const Ra = Math.max(200, 2 * R * duty), Rb = Math.max(200, 2 * R * (1 - duty));
        const iA = mode === 'duty' && vo - vc > VD ? (vo - VD - vc) / Ra : 0; // through the upper diode and R_a
        const iB = mode === 'duty' && vo - vc < -VD ? (vo + VD - vc) / Rb : 0; // through R_b and the lower diode (negative)
        const iC = mode === 'duty' ? iA + iB : (vo - vc) / R;
        D.meterWire(g, [pins.vPos, [pins.vPos[0], pins.vPos[1] + 2]], { v: 15 });
        D.meterWire(g, [pins.vNeg, [pins.vNeg[0], pins.vNeg[1] - 2]], { v: -15 });
        D.wire(g, [pins.out, [xo, yc]], { color: wc, v: vo });
        D.wire(g, [[xo, yc], [xo, yTop]], { color: wc, v: vo });
        let pathPts;
        if (mode === 'duty') {
          // two diode-steered paths through the two halves of a potentiometer
          const xd1 = xo - 10, xd2 = xo - 40, xr2 = xC + 8;
          D.wire(g, [[xo, yTop], [xo, y2]], { color: wc, v: vo });
          miniDiode(g, xd1, yTop, xd2, vo > 0 ? T.warn : T.wire, vo > 0);
          miniDiode(g, xd2, y2, xd1, vo < 0 ? T.warn : T.wire, vo < 0);
          D.wire(g, [[xo, yTop], [xd1, yTop]], { color: wc, v: vo });
          D.wire(g, [[xo, y2], [xd1, y2]], { color: wc, v: vo });
          // the diodes are drawn by hand: record them for the multimeter (an idle resistor sits at V_C)
          D.meterPart(g, 'diode', xd1, yTop, xd2, yTop, { v: vo - vc - iA * Ra, i: iA });
          D.meterPart(g, 'diode', xd2, y2, xd1, y2, { v: vc + iB * Rb - vo, i: -iB });
          part(T, 'R', xd2, yTop, xr2, yTop, null, 0, null, { ohms: Ra, v: iA * Ra, i: iA });
          part(T, 'R', xd2, y2, xr2, y2, null, 0, null, { ohms: Rb, v: iB * Rb, i: iB });
          D.wire(g, [[xr2, yTop], [xC, yTop], [xC, yM]], { color: wc, v: vc });
          D.wire(g, [[xr2, y2], [xC, y2]], { color: wc, v: vc });
          D.dot(g, xC, y2, 3);
          D.dot(g, xo, y2, 3);
          D.label(g, 'R_a ' + K.eng(2 * R * duty, 'Ω'), (xd2 + xr2) / 2, yTop - 15, { align: 'center', size: 10.5, bold: true, color: T.analog });
          D.label(g, 'R_b ' + K.eng(2 * R * (1 - duty), 'Ω'), (xd2 + xr2) / 2, y2 + 17, { align: 'center', size: 10.5, bold: true, color: T.analog });
          pathPts = vo > 0 ? [[xo, yTop], [xC, yTop], [xC, yM]] : [[xC, yM], [xC, y2], [xo, y2]];
        } else {
          part(T, 'R', xo, yTop, xC, yTop, 'R', -1, null, { ohms: R, v: vo - vc, i: iC });
          D.wire(g, [[xC, yTop], [xC, yM]], { color: wc, v: vc });
          pathPts = vo - vc > 0 ? [[xo, yTop], [xC, yTop], [xC, yM]] : [[xC, yM], [xC, yTop], [xo, yTop]];
        }
        D.wire(g, [[xC, yM], pins.inM], { color: wc, v: vc });
        const yG = b.y + b.h - 14;
        part(T, 'C', xC, yM, xC, yM + 40, 'C', -1, { charge: K.clamp(vc / 13, -1, 1) }, { v: vc, i: iC });
        D.wire(g, [[xC, yM + 40], [xC, yG - 8]], { color: wc });
        D.ground(g, xC, yG);
        D.dot(g, xC, yM, 3);
        // capacitor current (direction follows the output; brightness with its size)
        const iRel = K.clamp(Math.abs(vo - vc) / 20, 0, 1);
        D.flow(g, pathPts, tau * 40, { spacing: 18, r: 2.6, kind: 'conventional', color: K.alpha(T.analog, 0.3 + 0.7 * iRel) });
        // threshold divider: output → R1 → + input → R2 → ground
        const yD = yP + 36;
        const xn = xop - 14;
        D.wire(g, [[xo, yc], [xo, yD]], { color: wc, v: vo });
        part(T, 'R', xo, yD, xn, yD, 'R_1', 1, null, { ohms: R1, v: vo - vp, i: iDiv });
        D.wire(g, [[xn, yD], [xn, yP], pins.inP], { color: wc, v: vp });
        // op-amp leads, for the multimeter: ideal inputs; the output feeds the timing network and the divider
        D.meterPin(g, pins.inM[0], pins.inM[1], { i: 0 });
        D.meterPin(g, pins.inP[0], pins.inP[1], { i: 0 });
        D.meterPin(g, pins.out[0], pins.out[1], { i: iC + iDiv });
        part(T, 'R', xn, yD, xn, yG - 8, 'R_2', 1, null, { ohms: R2, v: vp, i: iDiv });
        D.ground(g, xn, yG);
        D.dot(g, xn, yD, 3);
        D.dot(g, xo, yc, 3.2);
        // live values
        D.label(g, (vo >= 0 ? '+' : '−') + K.num(Math.abs(vo), 3) + ' V', xo + 6, yc - 14, { size: 12, bold: true, mono: true, color: T.trace1 });
        D.label(g, 'V_C ' + (vc >= 0 ? '+' : '−') + K.num(Math.abs(vc), 3) + ' V', xC - 18, yM + 56, { align: 'right', size: 11.5, bold: true, mono: true, color: T.trace2 });
      }

      function drawTriangle(T, b, now) {
        const wc = T.wire;
        const s = b.w < 440 ? 0.85 : 1;
        const vo = now[1], tri = now[2];
        // the present values, for the multimeter; with no oscillation the integrator is stuck at a rail and its − input is not at 0 V:
        // C has long since charged to V_out − V_tri, so no current flows and the − input sits at V_out
        const vp = (tri * R1 + vo * R2) / (R1 + R2), iDiv = (vo - tri) / (R1 + R2);
        const iInt = sim.ok ? { v: vo, i: vo / R } : { v: 0, i: 0 };
        const ow = 56 * s, oh = 56 * s;
        const yc = b.y + K.clamp(b.h * 0.4, 80, 140);
        // integrator (left)
        const xA1 = b.x + Math.round(b.w * 0.2);
        const p1 = D.opamp(g, xA1, yc, { w: ow, h: oh, supplies: false });
        const xL = b.x + 12;
        const xn = xA1 - 16;
        const yM1 = p1.inM[1];
        part(T, 'R', xL, yM1, xn, yM1, null, 0, { len: 30 }, Object.assign({ ohms: R }, iInt));
        D.label(g, 'R', (xL + xn) / 2, yM1 + 17, { align: 'center', size: 12, bold: true, color: T.analog });
        D.wire(g, [[xn, yM1], p1.inM], Object.assign({ color: wc }, sim.ok ? { v: 0 } : {}));
        D.wire(g, [p1.inP, [xA1 - 8, p1.inP[1]], [xA1 - 8, p1.inP[1] + 10]], { color: wc });
        D.ground(g, xA1 - 8, p1.inP[1] + 18);
        const xo1 = p1.out[0] + 14;
        const yT = yM1 - 34;
        D.wire(g, [[xn, yM1], [xn, yT]], { color: wc });
        part(T, 'C', xn, yT, xo1, yT, 'C', -1, { charge: K.clamp(-tri / 13, -1, 1) }, sim.ok ? { v: -tri, i: vo / R } : { v: vo - tri, i: 0 });
        D.wire(g, [[xo1, yT], [xo1, yc]], { color: wc, v: tri });
        D.wire(g, [p1.out, [xo1, yc]], { color: wc, v: tri });
        D.dot(g, xn, yM1, 3);
        D.dot(g, xo1, yc, 3.2);
        // comparator (right), + input on top at the triangle's height
        const xA2 = b.x + Math.round(b.w * 0.62);
        const p2 = D.opamp(g, xA2, yc + oh / 4, { w: ow, h: oh, flip: true, supplies: false });
        const xN = xA2 - 18 * s;
        part(T, 'R', xo1, yc, xN, yc, null, 0, { len: 30 }, { ohms: R2, v: tri - vp, i: -iDiv });
        D.label(g, 'R_2', (xo1 + xN) / 2, yc - 15, { align: 'center', size: 12, bold: true, color: T.analog });
        D.wire(g, [[xN, yc], p2.inP], { color: wc, v: vp });
        D.wire(g, [p2.inM, [xA2 - 8, p2.inM[1]], [xA2 - 8, p2.inM[1] + 8]], { color: wc });
        D.ground(g, xA2 - 8, p2.inM[1] + 16);
        const xS = p2.out[0] + 14;
        const yo2 = yc + oh / 4;
        D.wire(g, [p2.out, [xS, yo2]], { color: wc, v: vo });
        const yR1 = yc - 44 * s;
        D.wire(g, [[xS, yo2], [xS, yR1]], { color: wc, v: vo });
        part(T, 'R', xS, yR1, xN, yR1, 'R_1', -1, { len: 30 }, { ohms: R1, v: vo - vp, i: iDiv });
        D.wire(g, [[xN, yR1], [xN, yc]], { color: wc, v: vp });
        D.dot(g, xN, yc, 3);
        D.dot(g, xS, yo2, 3.2);
        // square wave back to the integrator input along the bottom
        const yB = b.y + b.h - 10;
        D.wire(g, [[xS, yo2], [xS, yB], [xL, yB], [xL, yM1]], { color: wc, v: vo });
        // op-amp leads, for the multimeter: ideal inputs; each output feeds the resistors on its node
        [p1.inM, p1.inP, p2.inM, p2.inP].forEach((p) => D.meterPin(g, p[0], p[1], { i: 0 }));
        D.meterPin(g, p1.out[0], p1.out[1], { i: -iInt.i - iDiv });
        D.meterPin(g, p2.out[0], p2.out[1], { i: iInt.i + iDiv });
        // live values
        D.label(g, (tri >= 0 ? '+' : '−') + K.num(Math.abs(tri), 3) + ' V', xo1 + 4, yc + 16, { size: 11, bold: true, mono: true, color: T.trace2 });
        D.label(g, (vo >= 0 ? '+' : '−') + K.num(Math.abs(vo), 3) + ' V', xS + 5, yo2 + 16, { size: 11, bold: true, mono: true, color: T.trace1 });
        D.label(g, 'triangle', xo1 + 4, yc + 31, { size: 10, color: T.muted });
        D.label(g, 'integrator', xA1 + ow * 0.4, yc + oh / 2 + 34, { align: 'center', size: 10.5, bold: true, color: T.muted });
        D.label(g, 'Schmitt trigger', xA2 + ow * 0.4, yo2 + oh / 2 + 30, { align: 'center', size: 10.5, bold: true, color: T.muted });
        D.label(g, 'square', xS + 5, yo2 + 31, { size: 10, color: T.muted });
      }

      function drawSchematic(T, b, now) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: mode === 'triangle' ? 'FUNCTION GENERATOR: SCHMITT + INTEGRATOR' : mode === 'duty' ? 'ASTABLE WITH ADJUSTABLE DUTY CYCLE' : 'ASTABLE: SCHMITT TRIGGER + RC' });
        const inner = { x: b.x + 6, y: b.y + 22, w: b.w - 12, h: b.h - 46 };
        K.scaled(g, inner, 350, 270, (bb) => (mode === 'triangle' ? drawTriangle(T, bb, now) : drawAstable(T, bb, now)), 1.35);
        const txt = 'R ' + K.eng(R, 'Ω') + '  C ' + K.eng(C, 'F') + '  R₁ ' + K.eng(R1, 'Ω') + '  R₂ ' + K.eng(R2, 'Ω') + (mode === 'duty' ? '  duty ' + Math.round(duty * 100) + ' %' : '');
        D.label(g, txt, b.x + 10, b.y + b.h - 11, { size: 10.5, mono: true, color: T.muted });
      }

      function drawScope(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'SCOPE — output (yellow) and ' + (mode === 'triangle' ? 'triangle' : 'capacitor') + ' (cyan)' });
        const r = { x: b.x + 10, y: b.y + 24, w: b.w - 20, h: b.h - 34 };
        if (!sim.ok) {
          D.scope(g, r, { divX: 10, divY: 8, tSpan: 1, traces: [{ points: [[0, VSAT], [1, VSAT]], color: T.trace1, vPerDiv: 5 }] });
          D.label(g, 'NO OSCILLATION: the thresholds (±' + K.num(sim.vth[0], 3) + ' V) are beyond the integrator’s ±13 V swing', r.x + r.w / 2, r.y + r.h / 2 + 30, { align: 'center', size: 11, bold: true, color: T.bad, bg: K.alpha(T.scopeBg, 0.85), pad: 3 });
          return;
        }
        const span = 2 * sim.T;
        const tdiv = K.timeDiv(span * 1.05, 10);
        const tSpan = tdiv * 10;
        const vpd = 5;
        const now = (tau * sim.T) / 2.4; // slow motion: one period lasts 2.4 s
        const sweep = Math.floor(now / tSpan);
        const cur = now - sweep * tSpan;
        const t0 = sweep * tSpan;
        const sample = (from, to, k) => {
          const out = [];
          const n = 500;
          for (let i = 0; i <= n; i++) {
            const tt = from + ((to - from) * i) / n;
            out.push([tt - t0, at(tt)[k]]);
          }
          return out;
        };
        const traces = [
          { points: sample(t0 + cur, t0 + tSpan, 1), color: K.alpha(T.trace1, 0.25), vPerDiv: vpd, width: 1.5 },
          { points: sample(t0 + cur, t0 + tSpan, 2), color: K.alpha(T.trace2, 0.25), vPerDiv: vpd, width: 1.5 },
          { points: sample(t0, t0 + cur, 1), color: T.trace1, vPerDiv: vpd },
          { points: sample(t0, t0 + cur, 2), color: T.trace2, vPerDiv: vpd },
        ];
        D.scope(g, r, { divX: 10, divY: 8, tSpan, traces, cursorT: cur });
        // thresholds
        const Y = (v) => r.y + r.h / 2 - (v / vpd) * (r.h / 8);
        sim.vth.forEach((v, i) => {
          K.dashed(g, r.x, Y(v), r.x + r.w, Y(v), K.alpha(T.warn, 0.9), [6, 4], 1.3);
          D.label(g, (i ? 'lower ' : 'upper ') + 'threshold ' + (v > 0 ? '+' : '−') + K.num(Math.abs(v), 3) + ' V', r.x + 6, Y(v) + (i ? 11 : -10), { size: 10, bold: true, color: T.warn, bg: K.alpha(T.scopeBg, 0.75), pad: 2 });
        });
        D.label(g, vpd + ' V/div   ' + ctx.fmt(tdiv, 's') + '/div', r.x + r.w - 6, r.y + 11, { align: 'right', size: 10, mono: true, color: T.scopeText, bg: K.alpha(T.scopeBg, 0.8), pad: 2 });
        // period bracket under the first full cycle
        const xA = r.x, xB = r.x + (sim.T / tSpan) * r.w;
        K.tag(g, 'T = ' + ctx.fmt(sim.T, 's'), (xA + xB) / 2, r.y + r.h - 12, { align: 'center', size: 10.5, bold: true, mono: true, color: T.scopeText, bg: K.alpha(T.scopeBg, 0.8) });
      }

      function narrate(now) {
        let s;
        if (sim.ok && mode !== 'duty' && sim.T > 1.15 * Tformula()) s = 'At this speed the op-amp’s **slew rate** (13 V/µs) matters: the output needs about 2 µs to swing between the rails, so the period is ' + ctx.fmt(sim.T, 's') + ' instead of the ' + ctx.fmt(Tformula(), 's') + ' the formula predicts. A faster op-amp or a lower frequency fixes it.';
        else if (!sim.ok && mode !== 'triangle') s = 'No steady oscillation: the timing is too fast for an op-amp that slews at 13 V/µs. Use a larger R or C.';
        else if (!sim.ok) s = 'With $R_2 \\ge R_1$ the Schmitt thresholds would be at or beyond ±13 V. The integrator saturates before it gets there, so the comparator never flips: the circuit latches. Make $R_2$ smaller than $R_1$.';
        else if (mode === 'triangle') s = 'The Schmitt output is a constant ±13 V, so the integrator ramps at a **constant rate** $V_{sat}/RC$ — a straight line — until the triangle reaches a threshold, then the comparator flips and the ramp reverses. Amplitude ±$V_{sat}R_2/R_1$ = ±' + K.num(sim.vth[0], 3) + ' V; period ' + ctx.fmt(sim.T, 's') + '.';
        else {
          const charging = now[1] > 0;
          s = (charging ? 'Output **high**: C charges through R toward +13 V, ' : 'Output **low**: C discharges through R toward −13 V, ') + 'but it never gets there — when $V_C$ reaches the ' + (charging ? 'upper' : 'lower') + ' threshold (' + (charging ? '+' : '−') + K.num(sim.vth[0], 3) + ' V) the Schmitt trigger flips. ' + (mode === 'duty' ? 'Separate charge and discharge resistors give a duty cycle of ' + Math.round(sim.duty * 100) + ' %.' : '$T = 2RC\\ln[(1+\\beta)/(1-\\beta)]$ = ' + ctx.fmt(Tformula(), 's') + ' with β = ' + K.num(beta(), 3) + '.');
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
        const now = sim.ok ? at((tau * sim.T) / 2.4) : [0, VSAT, mode === 'triangle' ? -VSAT : 0];
        drawSchematic(T, Lo.sch, now);
        drawScope(T, Lo.scope);
        narrate(now);
        roT.set(sim.ok ? ctx.fmt(sim.T, 's') : '—');
        roF.set(sim.ok ? ctx.fmt(1 / sim.T, 'Hz') : '—');
        roTf.set(isFinite(Tformula()) ? ctx.fmt(Tformula(), 's') : '—');
        roD.set(sim.ok ? Math.round(sim.duty * 100) + ' %' : '—');
        roTh.set('±' + K.num(sim.vth[0], 3) + ' V');
      }
      const loop = ctx.loop((dt) => {
        if (dt > 0) tau += dt;
        draw();
      });
      ctx.playbar(loop, { reset: () => { tau = 0; } });
      const segM = ctx.segmented({ label: 'Circuit', options: [['astable', 'Astable'], ['triangle', 'Function generator'], ['duty', 'Adjustable duty']], value: mode, onChange: (v) => { mode = v; if (mode === 'triangle' && R2 >= R1) { R2 = 4700; sR2.set(K.nearestIndex(R12, R2)); } changed(); } });
      const sR = ctx.slider({ label: 'R', min: 0, max: RS.length - 1, step: 1, value: K.nearestIndex(RS, R), fmt: (k) => K.eng(RS[k], 'Ω'), onInput: (k) => { R = RS[k]; changed(); } });
      const sC = ctx.slider({ label: 'C', min: 0, max: CS.length - 1, step: 1, value: K.nearestIndex(CS, C), fmt: (k) => K.eng(CS[k], 'F'), onInput: (k) => { C = CS[k]; changed(); } });
      const sR1 = ctx.slider({ label: '$R_1$', min: 0, max: R12.length - 1, step: 1, value: K.nearestIndex(R12, R1), fmt: (k) => K.eng(R12[k], 'Ω'), onInput: (k) => { R1 = R12[k]; changed(); } });
      const sR2 = ctx.slider({ label: '$R_2$', min: 0, max: R12.length - 1, step: 1, value: K.nearestIndex(R12, R2), fmt: (k) => K.eng(R12[k], 'Ω'), onInput: (k) => { R2 = R12[k]; changed(); } });
      const sDu = ctx.slider({ label: 'Pot position (duty)', min: 0.1, max: 0.9, step: 0.01, value: duty, fmt: (v) => Math.round(v * 100) + ' %', onInput: (v) => { duty = v; changed(); } });
      const roT = ctx.readout('Period $T$', { color: 'var(--c-accent)' });
      const roF = ctx.readout('Frequency', { color: 'var(--c-field)' });
      const roTf = ctx.readout('Formula $T$');
      const roD = ctx.readout('Duty cycle');
      const roTh = ctx.readout('Thresholds');
      function sync() {
        sDu.style.display = mode === 'duty' ? '' : 'none';
      }
      /** Animation time that puts the sweep near its end, so a paused scope shows a complete trace. */
      function tauFull() {
        if (!sim || !sim.ok) return 0;
        const tSpan = K.timeDiv(2 * sim.T * 1.05, 10) * 10;
        return (0.985 * tSpan * 2.4) / sim.T;
      }
      function changed() {
        run();
        sync();
        if (!loop.running) tau = tauFull();
        lastNote = '';
        loop.redraw();
        ctx.emit(state());
      }
      run();
      sync();
      tau = tauFull();
      function state() {
        return {
          mode, R, C, R1, R2, duty: mode === 'duty' ? duty : 0.5, beta: beta(),
          period: sim.ok ? sim.T : NaN, freq: sim.ok ? 1 / sim.T : 0, periodFormula: Tformula(),
          dutyMeasured: sim.ok ? sim.duty : NaN, vth: sim.vth[0], triPP: mode === 'triangle' && sim.ok ? sim.vmax - sim.vmin : NaN, oscillating: sim.ok,
        };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.mode) { mode = p.mode; segM.set(mode); }
          if (p.R != null) { R = Number(p.R); sR.set(K.nearestIndex(RS, R)); }
          if (p.C != null) { C = Number(p.C); sC.set(K.nearestIndex(CS, C)); }
          if (p.R1 != null) { R1 = Number(p.R1); sR1.set(K.nearestIndex(R12, R1)); }
          if (p.R2 != null) { R2 = Number(p.R2); sR2.set(K.nearestIndex(R12, R2)); }
          if (p.duty != null) { duty = Number(p.duty); sDu.set(duty); }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
