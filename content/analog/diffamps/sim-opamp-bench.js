/* Non-ideal op-amps — sim: real-opamp-bench (lab bench)
 * A non-inverting or inverting amplifier built from one of four op-amp types, driven by a sine or
 * square generator. The op-amp model has finite open-loop gain with a single pole (so a fixed
 * gain–bandwidth product), a slew-rate limit, an output swing and current limit and an input offset.
 * A scope shows input, output and the ideal output; a Bode plot shows the open-loop gain, the noise-
 * gain line and the closed-loop response, whose corner is the closed-loop bandwidth.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.diffKit;
  const KB = EL.ac2Kit;
  const AMP = EL.ampKit;

  EL.sim('real-opamp-bench', {
    title: 'Real op-amp bench: bandwidth, slew rate and offset',
    kind: 'bench',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'Build an amplifier from a general-purpose, precision, fast or JFET-input op-amp and drive it with a sine or square wave. The scope shows bandwidth roll-off, slew-rate limiting and clipping; the Bode plot shows why gain × bandwidth stays constant.',
    howto:
      '* Choose the **op-amp**, the **gain** and the configuration. $R_i$ = 1 kΩ; $R_f$ is set to give the gain.\n' +
      '* **Bode plot:** the gray curve is the open-loop gain, falling at 20 dB per decade. The dashed line is the **noise gain** $1 + R_f/R_i$. Where they meet is the **closed-loop bandwidth** $f_c = GBW/G_n$.\n' +
      '* **Scope:** CH1 is the generator, CH2 the output; the dashed trace is what an ideal op-amp would give.\n' +
      '* Small signals at high frequency: the output shrinks but stays a sine (bandwidth). Large signals at high frequency: the output turns into a **triangle** (slew rate). Try a square wave to see the slewing edges.\n' +
      '* Switch on the **input offset** and choose a high gain: the whole trace moves away from 0 V by $V_{os} \\times G_n$.',
    defaults: { model: 'gp', inv: false, gain: 10, wave: 'sine', f: 1000, vp: 0.1, RL: 0, vos: false },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w >= 760 ? K.clamp(w * 0.56, 440, 540) : 210 + 272 + K.clamp(w * 0.62, 220, 260)) });
      const g = c.g;
      const GAINS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
      const FREQS = K.e24(1, 10e6);
      const AMPS = K.seq125(0.0005, 10);
      const LOADS = [0, 10000, 2200, 1000, 470, 220, 100];
      const RI = 1000;
      let model = K.OPAMPS[params.model] ? params.model : 'gp';
      let inv = !!params.inv;
      let gain = GAINS[K.nearestIndex(GAINS, Number(params.gain) || 10)];
      let wave = params.wave === 'square' ? 'square' : 'sine';
      let f = Number(params.f) || 1000;
      let vp = Number(params.vp) || 0.1;
      let RL = Number(params.RL) || 0;
      let vos = !!params.vos;
      let run = null;
      let lastNote = '';
      let ph = 0;

      const m = () => K.OPAMPS[model];
      const Gn = () => (inv ? gain + 1 : gain);
      const Rf = () => (inv ? gain * RI : (gain - 1) * RI);
      function compute() {
        const op = m();
        const gn = Gn();
        run = K.runAmp({ m: op, Gn: gn, inv, wave, f, Vp: vp, vos: vos ? op.Vos : 0, RL, nPer: 480, keep: 2 });
        const H = K.acl(op, f, gn, inv);
        run.H = Math.hypot(H.re, H.im);
        run.mm = meterStats(run, gn);
        ctx.emit(state());
      }
      /** DC (mean) and AC (rms) over the last period at the nodes and across the resistors, for the
       *  multimeter. The − node sits on the R_i–R_f divider between the input (or ground) and the output. */
      function meterStats(r, gn) {
        const b = 1 / gn, n0 = Math.max(0, r.vout.length - Math.round(r.T / r.dt));
        const nOf = (vi, vo) => (inv ? vi * (1 - b) + vo * b : vo * b);
        const series = {
          in: (vi) => vi, out: (vi, vo) => vo, n: nOf,
          rf: (vi, vo) => nOf(vi, vo) - vo, ri: (vi, vo) => (inv ? vi - nOf(vi, vo) : nOf(vi, vo)),
        };
        const out = {};
        Object.keys(series).forEach((k) => {
          const fn = series[k];
          const cnt = r.vout.length - n0;
          let sum = 0, q = 0;
          for (let i = n0; i < r.vout.length; i++) sum += fn(r.vin[i], r.vout[i]);
          const mean = sum / cnt;
          for (let i = n0; i < r.vout.length; i++) { const d = fn(r.vin[i], r.vout[i]) - mean; q += d * d; }
          out[k] = { v: mean, vac: Math.sqrt(q / cnt) };
        });
        return out;
      }
      const vinPP = () => 2 * vp;
      function state() {
        const op = m();
        const gn = Gn();
        const ideal = gain * vp;
        const outPk = Math.min(ideal, run.vsat);
        const gm = run.voutPP / vinPP();
        return {
          model, inv, gain, Gn: gn, Rf: Rf(), Ri: RI, wave, f, vp, vinPP: vinPP(), RL, vos,
          GBW: op.GBW, SR: op.SR, SRvus: op.SR / 1e6, Aol: op.Aol, Vos: op.Vos,
          bw: K.f3db(op, gn), fc: op.GBW / gn, voutPP: run.voutPP, gainMeas: gm, gainDb: K.db(gm), gainDbIdeal: K.db(gain),
          fpbw: op.SR / (2 * Math.PI * Math.max(1e-9, outPk)), slewLimited: wave === 'sine' ? run.slewFrac > 0.004 : run.slewFrac > 0,
          clipped: run.clipFrac > 0.002, currentLimited: run.clipFrac > 0.002 && run.vsatI < run.vsatV,
          offsetOut: run.mean, offsetIdeal: vos ? op.Vos * gn : 0, rise: run.rise, riseUs: run.rise * 1e6, vsat: run.vsat,
        };
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const lw = Math.round(K.clamp(W * 0.42, 330, 430));
          const sh = Math.round(K.clamp(H * 0.42, 190, 230));
          return { sch: { x: 6, y: 6, w: lw - 8, h: sh - 8 }, bo: { x: 6, y: sh + 2, w: lw - 8, h: H - sh - 8 }, sc: { x: lw + 4, y: 6, w: W - lw - 10, h: H - 12 } };
        }
        const sh = 210, scH = 266;
        return { sch: { x: 4, y: 4, w: W - 8, h: sh - 6 }, sc: { x: 4, y: sh + 2, w: W - 8, h: scH }, bo: { x: 4, y: sh + scH + 6, w: W - 8, h: H - sh - scH - 10 } };
      }

      /* --------------------------------------------------------- schematic */
      function drawSchematic(T, s) {
        const op = m();
        K.panel(g, s.x, s.y, s.w, s.h, { title: (inv ? 'INVERTING' : 'NON-INVERTING') + ' AMPLIFIER · ±15 V' });
        const ow = 62, oh = 60;
        const ox = s.x + s.w * 0.44, oy = s.y + s.h * 0.56;
        const pins = D.opamp(g, ox, oy, { w: ow, h: oh, supplies: false });
        const yTop = s.y + 42;
        const xN = ox - 24;
        const xOut = pins.out[0] + 26;
        const yG = s.y + s.h - 18;
        const xGen = s.x + 30;
        const M = run.mm, nd = (k) => ({ v: M[k].v, vac: M[k].vac });
        // feedback resistor Rf from output back to the − node
        D.wire(g, [[pins.out[0], pins.out[1]], [xOut, pins.out[1]]], nd('out'));
        D.dot(g, xOut, pins.out[1], 3);
        D.wire(g, [pins.inM, [xN, pins.inM[1]]], nd('n'));
        D.dot(g, xN, pins.inM[1], 3);
        D.wire(g, [[xN, pins.inM[1]], [xN, yTop]], nd('n'));
        if (!inv && gain === 1) D.wire(g, [[xN, yTop], [xOut, yTop]], nd('out'));
        else {
          D.wire(g, [[xN, yTop], [xN + 12, yTop]], nd('n'));
          D.resistor(g, xN + 12, yTop, xOut - 12, yTop, Object.assign({ len: Math.min(46, xOut - xN - 40), ohms: Rf() }, nd('rf')));
          D.wire(g, [[xOut - 12, yTop], [xOut, yTop]], nd('out'));
          K.tag(g, 'R_f = ' + K.ohm(Rf()), (xN + xOut) / 2, yTop - 15, { align: 'center', size: 10.5, bold: true });
        }
        D.wire(g, [[xOut, yTop], [xOut, pins.out[1]]], nd('out'));
        // generator and input network
        const yGen = (pins.inP[1] + yG) / 2 + 4;
        AMP.gen(g, xGen, yGen, 13, T, T.trace1 === '#ffd23f' && !T.dark ? '#b58900' : T.trace1);
        D.wire(g, [[xGen, yGen + 13], [xGen, yG]]);
        D.ground(g, xGen, yG + 8);
        K.tag(g, wave === 'sine' ? 'sine' : 'square', xGen + 17, yGen + 12, { size: 10, color: T.muted });
        if (!inv) {
          D.wire(g, [[xGen, yGen - 13], [xGen, pins.inP[1]], pins.inP], nd('in'));
          if (gain > 1) {
            D.wire(g, [[xN, pins.inM[1]], [xN - 22, pins.inM[1]]], nd('n'));
            D.resistor(g, xN - 22, pins.inM[1], xN - 22, yG, Object.assign({ len: Math.min(30, (yG - pins.inM[1]) * 0.55), ohms: RI }, nd('ri')));
            D.ground(g, xN - 22, yG + 8);
            K.tag(g, 'R_i 1 kΩ', xN - 34, (pins.inM[1] + yG) / 2 + 4, { align: 'right', size: 10.5, bold: true });
          }
        } else {
          D.wire(g, [[xGen, yGen - 13], [xGen, pins.inM[1]], [xGen + 12, pins.inM[1]]], nd('in'));
          D.resistor(g, xGen + 12, pins.inM[1], xN - 6, pins.inM[1], Object.assign({ len: Math.min(36, xN - xGen - 36), ohms: RI }, nd('ri')));
          D.wire(g, [[xN - 6, pins.inM[1]], [xN, pins.inM[1]]], nd('n'));
          K.tag(g, 'R_i 1 kΩ', (xGen + xN) / 2 + 3, pins.inM[1] - 15, { align: 'center', size: 10.5, bold: true });
          D.wire(g, [pins.inP, [ox - 8, pins.inP[1]], [ox - 8, yG]]);
          D.ground(g, ox - 8, yG + 8);
        }
        K.badge(g, 'CH1', xGen - 20, pins.inP[1] - (inv ? 30 : 0) - 14, T.trace1, 'center');
        // load
        const xL = Math.min(s.x + s.w - 34, xOut + 34);
        D.wire(g, [[xOut, pins.out[1]], [xL, pins.out[1]]], nd('out'));
        if (RL > 0) {
          D.resistor(g, xL, pins.out[1], xL, yG, Object.assign({ len: Math.min(30, (yG - pins.out[1]) * 0.55), ohms: RL }, nd('out')));
          D.ground(g, xL, yG + 8);
          K.tag(g, 'R_L ' + K.ohm(RL), xL - 8, (pins.out[1] + yG) / 2 + 4, { align: 'right', size: 10.5, bold: true });
        } else K.tag(g, 'no load', xL, pins.out[1] + 16, { align: 'center', size: 10, color: T.muted });
        K.badge(g, 'CH2', xL, pins.out[1] - 14, T.trace2, 'center');
        // op-amp name
        K.tag(g, op.short, ox + ow * 0.36, oy + oh / 2 + 14, { align: 'center', size: 10.5, bold: true, color: T.accent });
      }

      /* -------------------------------------------------------------- Bode */
      function drawBode(T, b) {
        const op = m();
        const gn = Gn();
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'BODE PLOT · GAIN (dB)' });
        const aolDb = K.db(op.Aol);
        const yMax = Math.ceil((aolDb + 8) / 20) * 20;
        const fmax = Math.pow(10, Math.ceil(Math.log10(op.GBW * 10)));
        const r = { x: b.x + 40, y: b.y + 30, w: b.w - 54, h: b.h - 30 - 26 };
        const ax = KB.logAxes(g, r, { fmin: 1, fmax, y: [-20, yMax], ticksY: (yMax + 20) / 20, fmtY: (v) => String(v), minor: false });
        g.save();
        g.beginPath();
        g.rect(r.x, r.y, r.w, r.h);
        g.clip();
        const ptsOL = [], ptsCL = [];
        const l0 = 0, l1 = Math.log10(fmax);
        for (let i = 0; i <= 160; i++) {
          const ff = Math.pow(10, l0 + ((l1 - l0) * i) / 160);
          const A = K.aol(op, ff);
          ptsOL.push([ax.X(ff), ax.Y(K.db(Math.hypot(A.re, A.im)))]);
          const H = K.acl(op, ff, gn, inv);
          ptsCL.push([ax.X(ff), ax.Y(K.db(Math.hypot(H.re, H.im)))]);
        }
        AMP.poly(g, ptsOL, K.alpha(T.ink, 0.6), 2);
        // noise-gain line
        K.dashed(g, r.x, ax.Y(K.db(gn)), r.x + r.w, ax.Y(K.db(gn)), T.warn, [6, 4], 1.6);
        AMP.poly(g, ptsCL, T.accent, 2.6);
        // signal frequency marker
        const xf = ax.X(f);
        K.dashed(g, xf, r.y, xf, r.y + r.h, K.alpha(T.trace2 === '#38e1dc' && !T.dark ? '#0e7490' : T.trace2, 0.9), [3, 3], 1.4);
        g.restore();
        // corner
        const fc = K.f3db(op, gn);
        const xc = ax.X(fc), yc = ax.Y(K.db(gn));
        D.dot(g, xc, yc, 5, T.warn);
        const lbl = 'f_c = ' + K.fmt(fc, 'Hz', 2);
        const right = xc + 110 < r.x + r.w;
        K.tag(g, lbl, right ? xc + 8 : xc - 8, yc - 12, { align: right ? 'left' : 'right', size: 10.5, bold: true, color: T.warn });
        K.tag(g, 'open loop', ax.X(Math.max(2, op.GBW / op.Aol / 4)), ax.Y(aolDb) - 11, { size: 10, color: T.muted });
        K.tag(g, 'G_n = ' + gn, r.x + 4, ax.Y(K.db(gn)) + (K.db(gn) > yMax - 30 ? 12 : -11), { size: 10, bold: true, color: T.warn });
        D.label(g, 'Hz', r.x + r.w, r.y + r.h + 22, { align: 'right', size: 10, color: T.muted });
      }

      /* -------------------------------------------------------------- scope */
      function drawScope(T, b) {
        const st = state();
        const span = 2 / f;
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'OSCILLOSCOPE · ' + K.tLabel(span / 10) + '/div · CH2 DC', fill: T.dark ? '#141b2b' : '#dfe3ea' });
        const r = { x: b.x + 10, y: b.y + 24, w: b.w - 20, h: b.h - 24 - 30 };
        const n = run.t.length;
        const pick = (arr) => (t) => {
          const x = K.clamp((t / span) * (n - 1), 0, n - 1);
          const i = Math.min(n - 2, Math.floor(x));
          return arr[i] + (arr[i + 1] - arr[i]) * (x - i);
        };
        const v1 = K.vdiv(vp, 1.6);
        const ext = Math.max(Math.abs(run.voutHi), Math.abs(run.voutLo), Math.min(gain * vp, run.vsat) * 0.5, 1e-4);
        const v2 = K.vdiv(ext, 1.85);
        const sgn = inv ? -1 : 1;
        const vin = pick(run.vin);
        const offs = vos ? m().Vos * Gn() : 0;
        const ideal = (t) => K.clamp(sgn * gain * vin(t) + offs, -K.VSUP + m().head, K.VSUP - m().head);
        // On a narrow screen the traces fill the short screen, so the legend gets a dark backing of its own.
        const compact = b.w <= 420;
        const legend = [['CH1 input', T.trace1], ['ideal output', T.scopeText], ['CH2 output', T.trace2]];
        const lab = (i) => (compact ? undefined : legend[i][0]);
        K.scope(g, r, {
          divX: 10, divY: 8, tSpan: span, t0: 0,
          traces: [
            { fn: vin, color: T.trace1, vPerDiv: v1, offsetDiv: 2, label: lab(0), marker: true },
            { fn: ideal, color: T.scopeText, vPerDiv: v2, offsetDiv: -1.6, dash: true, label: lab(1) },
            { fn: pick(run.vout), color: T.trace2, vPerDiv: v2, offsetDiv: -1.6, label: lab(2), marker: true },
          ],
        });
        if (compact) legend.forEach(([t, c], k) => D.label(g, t, r.x + 8, r.y + 12 + k * 16, { size: 10.5, color: c, mono: true, bold: true, bg: 'rgba(0,0,0,0.65)', pad: 2 }));
        const lines = [['CH1', K.fmt(vinPP(), 'V') + 'pp', T.trace1], ['CH2', K.fmt(run.voutPP, 'V') + 'pp', T.trace2]];
        if (wave === 'square' && isFinite(run.rise)) lines.push(['t_r', K.fmt(run.rise, 's'), T.scopeText]);
        if (vos || Math.abs(run.mean) > 0.01 * run.voutPP + 1e-4) lines.push(['mean', K.fmt(run.mean, 'V'), T.scopeText]);
        K.measBox(g, r, lines, 138);
        let txt = '';
        if (st.currentLimited) txt = 'CURRENT LIMIT · ' + K.fmt(m().Ilim, 'A') + ' into ' + K.ohm(RL);
        else if (st.clipped) txt = 'CLIPPING at ±' + K.sig(run.vsat, 3) + ' V';
        else if (st.slewLimited && wave === 'sine') txt = 'SLEW-RATE LIMITED';
        if (txt) D.label(g, txt, r.x + r.w / 2, r.y + r.h - 12, { align: 'center', size: 10.5, mono: true, bold: true, color: T.bad === '#c62828' ? '#ff6b6b' : T.bad, bg: 'rgba(0,0,0,0.6)', pad: 3 });
        const yb = r.y + r.h + 15;
        let x = r.x;
        x += K.badge(g, 'CH1 ' + K.fmt(v1, 'V') + '/div', x, yb, T.trace1) + 10;
        K.badge(g, 'CH2 ' + K.fmt(v2, 'V') + '/div', x, yb, T.trace2);
        if (b.w > 420) K.badge(g, 'f = ' + K.fmt(f, 'Hz'), r.x + r.w, yb, T.scopeText, 'right');
      }

      function narrate(st) {
        let note;
        const op = m();
        if (st.currentLimited) note = '**Output current limit.** The op-amp can only deliver about ' + K.fmt(op.Ilim, 'A') + ', so into ' + K.ohm(RL) + ' its output cannot exceed ' + K.fmt(op.Ilim * RL, 'V') + '. The tops are flattened even though the supply could go further.';
        else if (st.clipped) note = '**Clipping.** The output would need more than ±' + K.sig(run.vsat, 3) + ' V, but this op-amp stays about ' + op.head + ' V inside each ±15 V rail. Reduce the input or the gain.';
        else if (st.slewLimited && wave === 'sine') note = '**Slew-rate limiting.** A sine of ' + K.fmt(Math.min(gain * vp, run.vsat), 'V') + ' peak at ' + K.fmt(f, 'Hz') + ' needs a slope of $2\\pi f V_p$ = ' + K.sig((2 * Math.PI * f * Math.min(gain * vp, run.vsat)) / 1e6, 3) + ' V/µs, but the output can change by at most ' + K.sig(op.SR / 1e6, 3) + ' V/µs. It becomes a triangle. Full-power bandwidth here: $SR/(2\\pi V_p)$ ≈ ' + K.fmt(st.fpbw, 'Hz') + '.';
        else if (wave === 'square' && st.slewLimited) note = '**Slewing edges.** Each edge of the square wave becomes a ramp: the output changes at the slew rate, ' + K.sig(op.SR / 1e6, 3) + ' V/µs. Measure the 10–90 % rise time $t_r$; then $SR = 0.8\\,V_{pp}/t_r$.';
        else if (f > 0.5 * st.bw) note = '**Bandwidth limit.** At ' + K.fmt(f, 'Hz') + ' the open-loop gain is no longer much bigger than the noise gain ' + st.Gn + ', so the closed-loop gain falls (to ' + K.sig(st.gainMeas, 3) + ' here) and the output lags. The −3 dB point is at $f_c = GBW/G_n$ ≈ ' + K.fmt(st.bw, 'Hz') + '.';
        else if (vos && Math.abs(st.offsetOut) > 0.05 * st.voutPP) note = '**Output offset.** The input offset voltage (' + K.fmt(op.Vos, 'V') + ') is amplified by the noise gain ' + st.Gn + ': the whole output trace sits at about ' + K.fmt(st.offsetOut, 'V') + ' instead of 0 V.';
        else note = '**Working as designed.** Well below $f_c$ ≈ ' + K.fmt(st.bw, 'Hz') + ' and below the slew limit, the output is a clean copy of the input, ' + (inv ? 'inverted and ' : '') + K.sig(gain, 3) + ' times larger — exactly what the ideal formulas predict.';
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
      }

      const roG = ctx.readout('Gain set / noise gain $G_n$');
      const roBW = ctx.readout('Bandwidth $f_c = GBW/G_n$', { color: 'var(--c-warn)' });
      const roM = ctx.readout('Measured gain at $f$', { color: 'var(--c-accent)' });
      const roFP = ctx.readout('Full-power bandwidth $SR/2\\pi V_p$');
      const roOf = ctx.readout('Output offset');
      const roS = ctx.readout('Output');
      const loop = ctx.loop(() => {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        drawSchematic(T, L.sch);
        drawBode(T, L.bo);
        drawScope(T, L.sc);
        const st = state();
        roG.set((inv ? '−' : '') + gain + ' / ' + st.Gn);
        roBW.set(K.fmt(st.bw, 'Hz'));
        roM.set(K.sig(st.gainMeas, 3) + ' (' + K.dbs(Math.abs(st.gainDb) < 0.05 ? 0 : st.gainDb) + ')');
        roFP.set(K.fmt(st.fpbw, 'Hz'));
        roOf.set(Math.abs(st.offsetOut) < 1e-7 ? '0 V' : K.fmt(st.offsetOut, 'V'));
        roS.set(st.currentLimited ? 'current-limited' : st.clipped ? 'clipped' : st.slewLimited ? (wave === 'sine' ? 'slew-limited' : 'slewing edges') : f > 0.5 * st.bw ? 'rolled off' : 'clean');
        narrate(st);
      }, { autoplay: false });

      /* ------------------------------------------------------------ controls */
      const upd = () => { compute(); loop.redraw(); };
      const gO = ctx.group('Op-amp and circuit');
      const selM = ctx.select({ group: gO, label: 'Op-amp type', options: K.OPAMP_LIST.map((k) => [k, K.OPAMPS[k].short + ' · ' + K.fmt(K.OPAMPS[k].GBW, 'Hz', 2) + ' · ' + K.sig(K.OPAMPS[k].SR / 1e6, 2) + ' V/µs']), value: model, onChange: (v) => { model = v; upd(); } });
      const segC = ctx.segmented({ group: gO, label: 'Configuration', options: [['non', 'Non-inverting'], ['inv', 'Inverting']], value: inv ? 'inv' : 'non', onChange: (v) => { inv = v === 'inv'; relabel(); upd(); } });
      const sG = ctx.slider({ group: gO, label: 'Closed-loop gain', min: 0, max: GAINS.length - 1, step: 1, value: GAINS.indexOf(gain), fmt: (i) => (inv ? '−' : '×') + GAINS[i], onInput: (i) => { gain = GAINS[i]; upd(); } });
      const selL = ctx.select({ group: gO, label: 'Load $R_L$', options: LOADS.map((v) => [v, v ? K.ohm(v) : 'none']), value: RL, onChange: (v) => { RL = Number(v); upd(); } });
      const tgV = ctx.toggle({ group: gO, label: 'Include input offset $V_{os}$', value: vos, onChange: (v) => { vos = !!v; upd(); } });
      const gG = ctx.group('Signal generator');
      const segW = ctx.segmented({ group: gG, label: 'Waveform', options: [['sine', 'Sine'], ['square', 'Square']], value: wave, onChange: (v) => { wave = v; upd(); } });
      const sF = ctx.slider({ group: gG, label: 'Frequency $f$', min: 0, max: FREQS.length - 1, step: 1, value: K.nearestIndex(FREQS, f), fmt: (i) => K.fmt(FREQS[i], 'Hz'), onInput: (i) => { f = FREQS[i]; upd(); } });
      const sA = ctx.slider({ group: gG, label: 'Amplitude (peak)', min: 0, max: AMPS.length - 1, step: 1, value: K.nearestIndex(AMPS, vp), fmt: (i) => K.fmt(AMPS[i], 'V'), onInput: (i) => { vp = AMPS[i]; upd(); } });
      // keep the gain label in step with the configuration
      const relabel = () => sG.set(GAINS.indexOf(gain));

      compute();
      return {
        state,
        set(p) {
          if (p.model && K.OPAMPS[p.model]) { model = p.model; selM.input.value = model; }
          if (p.inv != null) { inv = !!p.inv; segC.set(inv ? 'inv' : 'non'); }
          if (p.gain != null) gain = GAINS[K.nearestIndex(GAINS, Number(p.gain))];
          relabel();
          if (p.wave) { wave = p.wave === 'square' ? 'square' : 'sine'; segW.set(wave); }
          if (p.f != null) { f = Number(p.f); sF.set(K.nearestIndex(FREQS, f)); }
          if (p.vp != null) { vp = AMPS[K.nearestIndex(AMPS, Number(p.vp))]; sA.set(AMPS.indexOf(vp)); }
          if (p.RL != null) { RL = Number(p.RL); selL.input.value = String(RL); }
          if (p.vos != null) { vos = !!p.vos; tgV.input.checked = vos; }
          upd();
        },
        destroy() {},
      };
    },
  });
})();
