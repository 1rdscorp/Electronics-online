/* Data conversion — sim: dac-bench (lab bench)
 * An n-bit DAC with adjustable offset, gain, MSB-weight and bow (integral non-linearity) errors.
 * Transfer view: the staircase of every code against the ideal line, with DNL bars and the INL curve.
 * Scope view: the output driven by a ramp or a sine table, with settling, glitches at major carries and
 * an optional reconstruction (smoothing) filter.
 * params.mystery hides the error controls, so a lab can hand the learner an unknown converter to test.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.convKit;

  EL.sim('dac-bench', {
    title: 'DAC test bench: staircase, errors and reconstruction',
    kind: 'bench',
    category: 'analog',
    subcategory: 'conversion',
    description: 'Drive an n-bit DAC code by code or with a ramp or sine table. Add offset, gain, MSB-weight and bow errors and watch the staircase bend, lose monotonicity or skip a level; switch on the reconstruction filter to smooth the steps.',
    howto:
      '* **Transfer curve** plots the output for every code. The dashed line is the ideal converter; the lower panel shows each step’s **DNL** (bars) and the running **INL** (line), both in LSB.\n' +
      '* Move the **Code** slider to read one output on the meter, as you would with a DVM on the bench.\n' +
      '* The **errors** sliders spoil the converter: *offset* shifts everything, *gain* tilts it, *MSB weight* makes the big mid-scale step too small or too big (try −2 LSB: the output goes **down** when the code goes up), and *bow* bends the middle away from the line.\n' +
      '* **Scope** feeds the DAC a ramp or a sine table. Turn on **glitches** to see the spikes at major carries, and the **reconstruction filter** to smooth the zero-order-hold steps into a clean wave.',
    defaults: { n: 4, vref: 10, code: 5, view: 'transfer', offset: 0, gain: 0, msb: 0, bow: 0, pattern: 'sine', glitch: false, filter: false, mystery: false },
    create(root, params, ctx) {
      let view = params.view === 'scope' ? 'scope' : 'transfer';
      const c = ctx.canvas({ height: (w) => (view === 'scope' ? (w < 560 ? 330 : 380) : params.mystery ? (w < 560 ? 400 : 380) : w < 560 ? 560 : w < 760 ? 520 : 450) });
      const g = c.g;
      let n = K.clamp(Math.round(Number(params.n) || 4), 2, 8);
      const vref = Number(params.vref) || 10;
      let code = K.clamp(Math.round(Number(params.code) || 0), 0, (1 << n) - 1);
      let offset = Number(params.offset) || 0;
      let gain = Number(params.gain) || 0;
      let msb = Number(params.msb) || 0;
      let bow = Number(params.bow) || 0;
      let pattern = params.pattern === 'ramp' ? 'ramp' : 'sine';
      let glitch = !!params.glitch;
      let filter = !!params.filter;
      const mystery = !!params.mystery;
      const seen = new Set(); // codes measured so far (device-under-test mode shows only these)
      let lastNote = '';

      /* ------------------------------------------------------------ the converter */
      const M = () => (1 << n) - 1;
      const lsb = () => vref / (1 << n);
      function V(k) {
        const x = k / M();
        const top = (k >> (n - 1)) & 1;
        const core = k + msb * top + bow * 4 * x * (1 - x);
        return lsb() * (offset + (1 + gain / 100) * core);
      }
      const Vi = (k) => k * lsb();
      function metrics() {
        const v0 = V(0), vm = V(M());
        const step = (vm - v0) / M(); // end-point LSB
        let dnlMax = 0, inlMax = 0, mono = true, worst = 1;
        const dnl = [0], inl = [];
        for (let k = 0; k <= M(); k++) {
          const e = (V(k) - (v0 + k * step)) / step;
          inl.push(e);
          if (Math.abs(e) > Math.abs(inlMax)) inlMax = e;
          if (k > 0) {
            const d = (V(k) - V(k - 1)) / step - 1;
            dnl.push(d);
            if (Math.abs(d) > Math.abs(dnlMax)) { dnlMax = d; worst = k; }
            if (V(k) <= V(k - 1) + 1e-12) mono = false;
          }
        }
        return { v0, vm, step, dnl, inl, dnlMax, inlMax, mono, worst, gainErr: ((vm - v0) / (M() * lsb()) - 1) * 100, offLsb: v0 / lsb() };
      }

      /* ------------------------------------------------------------ transfer view */
      function drawTransfer(T, Lo, m) {
        const b = Lo.main;
        const narrow = b.w < 480;
        K.panel(g, b.x, b.y, b.w, b.h, { title: mystery ? (narrow ? 'DEVICE UNDER TEST' : 'TRANSFER CURVE — device under test') : 'TRANSFER CURVE' });
        const r = { x: b.x + 48, y: b.y + 44, w: b.w - 64, h: b.h - 76 };
        let lo = Math.min(0, ...Array.from({ length: M() + 1 }, (_, k) => V(k)));
        let hi = Math.max(vref, ...Array.from({ length: M() + 1 }, (_, k) => V(k)));
        lo = lo < 0 ? Math.floor(lo) : 0;
        hi = Math.ceil(hi / 2) * 2;
        const ax = D.axes(g, r, { x: [-0.5, M() + 0.5], y: [lo, hi], ticksX: 4, ticksY: 4, tickLabels: false, crossX: -0.5 });
        for (let j = 0; j <= 4; j++) {
          const v = lo + ((hi - lo) * j) / 4;
          D.label(g, K.num(v, 3), r.x - 5, ax.Y(v), { align: 'right', size: 10, mono: true, color: T.muted });
        }
        const every = Math.max(1, Math.ceil((M() + 1) / Math.max(4, Math.floor(r.w / 34))));
        for (let k = 0; k <= M(); k += every) D.label(g, String(k), ax.X(k), r.y + r.h + 11, { align: 'center', size: 10, mono: true, color: T.muted });
        D.label(g, 'code', r.x + r.w, r.y + r.h + 25, { align: 'right', size: 10.5, color: T.muted });
        D.label(g, 'V_{out} (V)', b.x + 10, b.y + 30, { size: 10.5, color: T.muted });
        K.clip(g, r, () => {
          // ideal line
          K.dashed(g, ax.X(0), ax.Y(0), ax.X(M()), ax.Y(Vi(M())), K.alpha(T.muted, 0.9), [6, 5], 1.4);
          if (mystery) {
            seen.forEach((k) => k <= M() && D.dot(g, ax.X(k), ax.Y(V(k)), 4, T.accent));
            return;
          }
          // actual staircase
          g.save();
          g.strokeStyle = T.accent;
          g.lineWidth = 2.2;
          g.beginPath();
          for (let k = 0; k <= M(); k++) {
            const y = ax.Y(V(k));
            const xa = ax.X(k - 0.5), xb = ax.X(k + 0.5);
            if (k === 0) g.moveTo(xa, y);
            else g.lineTo(xa, y);
            g.lineTo(xb, y);
          }
          g.stroke();
          g.restore();
          if (M() <= 63) for (let k = 0; k <= M(); k++) D.dot(g, ax.X(k), ax.Y(V(k)), M() <= 15 ? 3.4 : 2.2, T.accent);
        });
        if (mystery) D.label(g, 'dashed: ideal   dots: codes you have measured', r.x + 8, r.y + 10, { size: 10.5, color: T.muted });
        // problem steps
        for (let k = 1; mystery ? false : k <= M(); k++) {
          const d = m.dnl[k];
          if (V(k) < V(k - 1) - 1e-9 || Math.abs(d) >= 0.999) {
            const x = ax.X(k - 0.5), y = ax.Y((V(k) + V(k - 1)) / 2);
            g.save();
            g.strokeStyle = T.bad;
            g.lineWidth = 2;
            g.beginPath();
            g.arc(x, y, 11, 0, Math.PI * 2);
            g.stroke();
            g.restore();
            const txt = V(k) < V(k - 1) - 1e-9 ? 'non-monotonic' : d <= -0.999 ? 'no step' : 'double step';
            // below and to the right of the step, where the staircase leaves room (the value tag of the current code sits above it)
            const flip = x + 120 > r.x + r.w;
            K.tag(g, txt, x + (flip ? -14 : 14), y + 20, { align: flip ? 'right' : 'left', size: 10.5, bold: true, color: T.bad });
          }
        }
        // the current code
        const xc = ax.X(code), yc = ax.Y(V(code));
        K.dashed(g, xc, r.y, xc, r.y + r.h, K.alpha(T.analog, 0.8), [3, 3], 1.2);
        D.dot(g, xc, yc, 5.5, T.analog);
        K.tag(g, K.v(V(code), 3), xc + (code > M() * 0.6 ? -9 : 9), yc - 14, { align: code > M() * 0.6 ? 'right' : 'left', size: 11, mono: true, bold: true, color: T.analog });
        // meter
        const lw = Math.min(150, b.w * 0.4);
        D.lcd(g, b.x + b.w - lw - 10, b.y + 6, lw, 28, K.v(V(code), 3), { caption: 'DVM' });
        if (!narrow) D.label(g, 'code ' + K.bin(code, n) + ' = ' + code, b.x + b.w - lw - 18, b.y + 20, { align: 'right', size: 11, mono: true, bold: true, color: T.analog });

        // error panel
        const e = Lo.err;
        if (!e) return;
        K.panel(g, e.x, e.y, e.w, e.h, { title: 'ERROR, in LSB:  DNL of each step (bars)   INL (line)' });
        const re = { x: e.x + 48, y: e.y + 26, w: e.w - 64, h: e.h - 40 };
        let em = 1;
        m.dnl.forEach((d) => (em = Math.max(em, Math.abs(d))));
        m.inl.forEach((d) => (em = Math.max(em, Math.abs(d))));
        em = Math.ceil(em);
        const ae = D.axes(g, re, { x: [-0.5, M() + 0.5], y: [-em, em], ticksX: 4, ticksY: 2, tickLabels: false, crossX: -0.5 });
        [-em, 0, em].forEach((v) => D.label(g, (v > 0 ? '+' : '') + K.num(v, 2), re.x - 5, ae.Y(v), { align: 'right', size: 10, mono: true, color: T.muted }));
        g.save();
        g.fillStyle = K.alpha(T.good, T.dark ? 0.12 : 0.1);
        g.fillRect(re.x, ae.Y(0.5), re.w, ae.Y(-0.5) - ae.Y(0.5));
        g.restore();
        const bw = Math.max(1.5, (re.w / (M() + 1)) * 0.5);
        for (let k = 1; k <= M(); k++) {
          const d = m.dnl[k];
          if (Math.abs(d) < 1e-6) continue;
          const x = ae.X(k - 0.5);
          g.save();
          g.fillStyle = Math.abs(d) >= 0.999 ? T.bad : T.warn;
          g.fillRect(x - bw / 2, Math.min(ae.Y(0), ae.Y(d)), bw, Math.abs(ae.Y(d) - ae.Y(0)));
          g.restore();
        }
        D.plot(g, ae, m.inl.map((v, k) => [k, v]), { color: T.accent, width: 2 });
      }

      /* ------------------------------------------------------------ scope view */
      function wave() {
        const P = pattern === 'sine' ? 16 : M() + 1; // updates per cycle
        const cycles = pattern === 'sine' ? 2 : M() + 1 <= 16 ? 2 : 1;
        const U = P * cycles;
        const codeAt = (i) => (pattern === 'sine' ? Math.round(M() * (0.5 + 0.48 * Math.sin((2 * Math.PI * i) / P))) : ((i % P) + P) % P);
        const sub = 24;
        const tau = 0.07;
        const pts = [];
        let prev = V(codeAt(-1));
        for (let i = 0; i < U; i++) {
          const k = codeAt(i), kp = codeAt(i - 1);
          const lvl = V(k);
          const changed = (k ^ kp).toString(2).replace(/0/g, '').length;
          // a rising major carry dips toward a lower code for an instant (and a falling one jumps up)
          const spike = glitch && changed >= 2 ? (k > kp ? -1 : 1) * vref * 0.35 * Math.pow(2, changed - 1) / (1 << n) : 0;
          for (let s = 0; s < sub; s++) {
            const t = s / sub;
            const gl = spike ? spike * (t / 0.06) * Math.exp(1 - t / 0.06) : 0;
            pts.push([i + t, prev + (lvl - prev) * (1 - Math.exp(-t / tau)) + gl]);
          }
          prev = prev + (lvl - prev) * (1 - Math.exp(-1 / tau));
        }
        // reconstruction filter: 2nd-order Butterworth low-pass, cutoff ~ 2.5 × the signal frequency
        let filt = null;
        if (filter) {
          const fc = 2.5 / P;
          const w0 = 2 * Math.PI * fc;
          const dt = 1 / sub;
          let y = pts[0][1], yd = 0;
          // run once over the whole record first so the filter starts in steady state
          filt = [];
          for (let pass = 0; pass < 2; pass++) {
            for (let j = 0; j < pts.length; j++) {
              const u = pts[j][1];
              for (let q = 0; q < 4; q++) {
                const ydd = w0 * w0 * (u - y) - Math.SQRT2 * w0 * yd;
                yd += ydd * (dt / 4);
                y += yd * (dt / 4);
              }
              if (pass === 1) filt.push([pts[j][0], y]);
            }
          }
        }
        return { pts, filt, U, P, codeAt };
      }

      function drawScope(T, Lo) {
        const b = Lo.scopeBox;
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'OSCILLOSCOPE — DAC output, ' + (pattern === 'sine' ? '16 updates per cycle' : 'counter ramp') });
        const r = { x: b.x + 10, y: b.y + 24, w: b.w - 20, h: b.h - 34 };
        const w = wave();
        const span = w.U;
        const vmin = -0.1 * vref, vmax = 1.1 * vref;
        const X = (t) => r.x + (t / span) * r.w;
        const Y = (v) => r.y + r.h - ((v - vmin) / (vmax - vmin)) * r.h;
        g.save();
        D.roundRect(g, r.x, r.y, r.w, r.h, 8);
        g.fillStyle = T.scopeBg;
        g.fill();
        g.clip();
        g.strokeStyle = T.scopeGrid;
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 0; i <= 10; i++) { const x = Math.round(r.x + (i * r.w) / 10) + 0.5; g.moveTo(x, r.y); g.lineTo(x, r.y + r.h); }
        for (let j = 0; j <= 6; j++) { const y = Math.round(r.y + (j * r.h) / 6) + 0.5; g.moveTo(r.x, y); g.lineTo(r.x + r.w, y); }
        g.stroke();
        g.strokeStyle = K.alpha(T.scopeText, 0.5);
        g.beginPath();
        g.moveTo(r.x, Y(0) + 0.5);
        g.lineTo(r.x + r.w, Y(0) + 0.5);
        g.stroke();
        if (pattern === 'sine') {
          g.strokeStyle = K.alpha(T.scopeText, 0.55);
          g.setLineDash([5, 5]);
          g.lineWidth = 1.2;
          g.beginPath();
          for (let i = 0; i <= 300; i++) {
            const t = (i / 300) * span;
            const v = Vi(M() * (0.5 + 0.48 * Math.sin((2 * Math.PI * t) / w.P)));
            i ? g.lineTo(X(t), Y(v)) : g.moveTo(X(t), Y(v));
          }
          g.stroke();
          g.setLineDash([]);
        }
        const tr = (pts, col, wd) => {
          g.strokeStyle = col;
          g.lineWidth = wd;
          g.shadowColor = col;
          g.shadowBlur = T.dark ? 6 : 3;
          g.beginPath();
          pts.forEach(([t, v], i) => (i ? g.lineTo(X(t), Y(v)) : g.moveTo(X(t), Y(v))));
          g.stroke();
          g.shadowBlur = 0;
        };
        tr(w.pts, filter ? K.alpha(T.trace1, 0.55) : T.trace1, filter ? 1.6 : 2.2);
        if (w.filt) tr(w.filt, T.trace2, 2.4);
        g.restore();
        D.label(g, 'DAC out' + (glitch ? ' (with glitches)' : ''), r.x + 8, r.y + 12, { size: 11, mono: true, bold: true, color: T.trace1 });
        if (w.filt) D.label(g, 'after the reconstruction filter', r.x + 8, r.y + 28, { size: 11, mono: true, bold: true, color: T.trace2 });
        if (pattern === 'sine') D.label(g, 'dashed: the wave the codes describe', r.x + r.w - 8, r.y + r.h - 10, { align: 'right', size: 10.5, mono: true, color: T.scopeText });
        D.label(g, K.num(vref * 1.2 / 6, 2) + ' V/div', r.x + r.w - 8, r.y + 12, { align: 'right', size: 10.5, mono: true, color: T.scopeText });
      }

      /* ------------------------------------------------------------ layout and frame */
      function layout() {
        const W = c.W, H = c.H;
        if (view === 'scope') return { scopeBox: { x: 4, y: 4, w: W - 8, h: H - 8 } };
        if (mystery) return { main: { x: 4, y: 4, w: W - 8, h: H - 8 }, err: null };
        const eh = W < 560 ? 150 : 140;
        return { main: { x: 4, y: 4, w: W - 8, h: H - eh - 14 }, err: { x: 4, y: H - eh - 4, w: W - 8, h: eh } };
      }

      function narrate(m) {
        let s;
        if (view === 'scope') {
          if (filter) s = 'The **reconstruction filter** is a low-pass filter that removes the sharp corners of the zero-order-hold steps (their energy lies at the update rate and above), leaving a smooth wave close to the one the codes describe — slightly delayed, as every filter delays.';
          else if (glitch) s = '**Glitches** appear where several bits change at once (0111 → 1000 is the worst): the switches do not all move at the same instant, so for a few nanoseconds the DAC passes through a wrong code. Deglitching sample-and-holds or careful switch timing keep them small.';
          else s = 'The DAC **holds** each value until the next update — a *zero-order hold* — so the output is a staircase. Each new level is reached after the **settling time**. ' + (n <= 4 ? 'With only ' + n + ' bits the steps are coarse; add bits to make them finer.' : 'More bits make finer steps, but the update-rate steps remain until a filter smooths them.');
        } else if (!m.mono) s = '**Non-monotonic!** At the step into code ' + m.worst + ' the output goes **down** although the code goes up. The MSB’s weight is too small by more than 1 LSB. In a control loop this can make a system oscillate around that code.';
        else if (Math.abs(m.dnlMax) >= 0.999) s = 'The step into code ' + m.worst + ' has a **DNL of ' + K.num(m.dnlMax, 2) + ' LSB**: ' + (m.dnlMax < 0 ? 'the output does not change at all there — two codes give the same voltage.' : 'the output jumps by two steps, skipping a level.') + ' A DNL within ±1 LSB guarantees that the converter is monotonic.';
        else if (Math.abs(offset) > 1e-9 || Math.abs(gain) > 1e-9 || Math.abs(bow) > 1e-9 || Math.abs(msb) > 1e-9) s = 'Offset: ' + K.num(m.offLsb, 2) + ' LSB; gain error ' + K.num(m.gainErr, 2) + ' %. After those are removed (the end-point line), the worst **INL** is ' + K.num(m.inlMax, 2) + ' LSB and the worst **DNL** ' + K.num(m.dnlMax, 2) + ' LSB. Offset and gain can be trimmed or calibrated out; non-linearity cannot.';
        else s = 'An ideal ' + n + '-bit DAC: ' + (1 << n) + ' levels, each ' + K.v(lsb(), 4) + ' (1 LSB = $V_{ref}/2^n$) above the last. Full scale is ' + K.v(Vi(M()), 3) + ' — one LSB short of the ' + vref + ' V reference.';
        if (mystery) s = view === 'scope' ? s : 'Code ' + K.bin(code, n) + ' = ' + code + ' gives ' + K.v(V(code), 3) + ' on the meter. Measure a few codes and compare the steps with the ideal ' + K.v(lsb(), 4) + '.';
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const m = metrics();
        const Lo = layout();
        if (mystery && view === 'transfer') seen.add(code);
        if (view === 'scope') drawScope(T, Lo);
        else drawTransfer(T, Lo, m);
        roCode.set(K.bin(code, n) + ' = ' + code);
        roV.set(K.v(V(code), 3));
        roI.set(K.v(Vi(code), 3));
        roE.set(K.num((V(code) - Vi(code)) / lsb(), 3) + ' LSB');
        roD.set(K.num(m.dnlMax, 3) + ' LSB');
        roN.set(K.num(m.inlMax, 3) + ' LSB');
        roM.set(m.mono ? 'yes' : 'NO');
        narrate(m);
      }

      const loop = ctx.loop(() => draw(), { autoplay: false });

      /* ------------------------------------------------------------ controls */
      const segView = ctx.segmented({ label: 'View', options: [['transfer', 'Transfer curve'], ['scope', 'Scope']], value: view, onChange: (v) => { view = v; sync(); changed(); } });
      const sN = ctx.slider({ label: 'Bits $n$', min: 2, max: 8, step: 1, value: n, fmt: (v) => v + ' bits (' + (1 << v) + ' levels)', onInput: (v) => { n = v; code = Math.min(code, M()); sCode.input.max = M(); sCode.set(code); changed(); } });
      const sCode = ctx.slider({ label: 'Code', min: 0, max: M(), step: 1, value: code, fmt: (v) => K.bin(v, n) + ' = ' + v, onInput: (v) => { code = v; changed(); } });
      const gE = ctx.group('Errors');
      const sOff = ctx.slider({ group: gE, label: 'Offset', min: -2, max: 2, step: 0.25, value: offset, fmt: (v) => (v > 0 ? '+' : '') + K.num(v, 3) + ' LSB', onInput: (v) => { offset = v; changed(); } });
      const sGain = ctx.slider({ group: gE, label: 'Gain error', min: -10, max: 10, step: 0.5, value: gain, fmt: (v) => (v > 0 ? '+' : '') + K.num(v, 3) + ' %', onInput: (v) => { gain = v; changed(); } });
      const sMsb = ctx.slider({ group: gE, label: 'MSB weight error', min: -3, max: 3, step: 0.25, value: msb, fmt: (v) => (v > 0 ? '+' : '') + K.num(v, 3) + ' LSB', onInput: (v) => { msb = v; changed(); } });
      const sBow = ctx.slider({ group: gE, label: 'Bow (INL)', min: -2, max: 2, step: 0.25, value: bow, fmt: (v) => (v > 0 ? '+' : '') + K.num(v, 3) + ' LSB', onInput: (v) => { bow = v; changed(); } });
      ctx.button('Ideal converter', () => { offset = gain = msb = bow = 0; sOff.set(0); sGain.set(0); sMsb.set(0); sBow.set(0); changed(); }, 'small', null, gE);
      const gS = ctx.group('Scope');
      const segPat = ctx.segmented({ group: gS, label: 'Pattern', options: [['sine', 'Sine table'], ['ramp', 'Ramp']], value: pattern, onChange: (v) => { pattern = v; changed(); } });
      const tGl = ctx.toggle({ group: gS, label: 'Glitches', value: glitch, onChange: (v) => { glitch = v; changed(); } });
      const tF = ctx.toggle({ group: gS, label: 'Reconstruction filter', value: filter, onChange: (v) => { filter = v; changed(); } });
      const roCode = ctx.readout('Code');
      const roV = ctx.readout('$V_{out}$', { color: 'var(--c-analog)' });
      const roI = ctx.readout('Ideal $V_{out}$');
      const roE = ctx.readout('Error');
      const roD = ctx.readout('Worst DNL');
      const roN = ctx.readout('Worst INL');
      const roM = ctx.readout('Monotonic');
      function sync() {
        gE.style.display = mystery ? 'none' : '';
        if (mystery) sN.style.display = 'none';
        gS.style.display = view === 'scope' ? '' : 'none';
        sCode.style.display = view === 'scope' ? 'none' : '';
        [roI, roE, roD, roN, roM].forEach((r) => (r.style.display = mystery ? 'none' : ''));
        [roCode, roV, roI, roE].forEach((r) => view === 'scope' && (r.style.display = 'none'));
        if (view !== 'scope') [roCode, roV].forEach((r) => (r.style.display = ''));
        c.fit();
      }
      sync();
      function changed() {
        lastNote = '';
        loop.redraw();
        ctx.emit(state());
      }

      function state() {
        const m = metrics();
        return {
          n, vref, code, bits: K.bin(code, n), lsb: lsb(), vout: V(code), videal: Vi(code), err: (V(code) - Vi(code)) / lsb(),
          offset, gain, msb, bow, dnlMax: m.dnlMax, inlMax: m.inlMax, monotonic: m.mono, view, pattern, glitch, filter,
        };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.n != null) { n = K.clamp(Math.round(p.n), 2, 8); sN.set(n); sCode.input.max = M(); }
          if (p.code != null) code = Math.round(Number(p.code));
          code = K.clamp(code, 0, M());
          sCode.set(code);
          if (p.view) { view = p.view === 'scope' ? 'scope' : 'transfer'; segView.set(view); }
          if (p.offset != null) { offset = Number(p.offset); sOff.set(offset); }
          if (p.gain != null) { gain = Number(p.gain); sGain.set(gain); }
          if (p.msb != null) { msb = Number(p.msb); sMsb.set(msb); }
          if (p.bow != null) { bow = Number(p.bow); sBow.set(bow); }
          if (p.pattern) { pattern = p.pattern === 'ramp' ? 'ramp' : 'sine'; segPat.set(pattern); }
          if (p.glitch != null) { glitch = !!p.glitch; tGl.input.checked = glitch; }
          if (p.filter != null) { filter = !!p.filter; tF.input.checked = filter; }
          sync();
          changed();
        },
        destroy() {},
      };
    },
  });
})();
