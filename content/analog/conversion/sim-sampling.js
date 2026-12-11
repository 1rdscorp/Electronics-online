/* Data conversion — sim: sampling-scope (lab bench)
 * A sine of frequency f_in is sampled at f_s. The scope shows the input, the sample instants, the samples
 * held (zero-order hold) and the lowest-frequency sine through the same samples — the alias a reconstruction
 * filter would rebuild. A frequency strip shows the Nyquist band and how f_in folds back into it. The samples
 * can be quantized to n bits, with the error signal and the ideal signal-to-quantization-noise ratio.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.convKit;
  const TAU = Math.PI * 2;
  const AMP = 0.9; // input amplitude, volts, on a ±1 V full-scale converter

  /** Alias of f when sampled at fs: the frequency in 0…fs/2 that gives the same samples. */
  const aliasOf = (f, fs) => {
    const m = Math.round(f / fs);
    return Math.abs(f - m * fs);
  };

  EL.sim('sampling-scope', {
    title: 'Sampling scope: Nyquist, aliasing and quantization',
    kind: 'bench',
    category: 'analog',
    subcategory: 'conversion',
    description: 'Sample a sine wave and see the dots. Push the input past half the sample rate and the samples describe a slower wave — an alias — that folds back into the Nyquist band. Quantize the samples to n bits and watch the error stay within half an LSB.',
    howto:
      '* The yellow trace is the **input**, the dots are the **samples** taken at $f_s$, and the cyan curve is the **lowest-frequency sine through the same dots** — what a reconstruction filter (or any later processing) would see.\n' +
      '* Keep $f_{in}$ below $f_s/2$ (the shaded band in the frequency strip) and the cyan curve matches the input. Go above it and the cyan curve is a different, slower wave: an **alias** at $|f_{in} - k f_s|$.\n' +
      '* The **anti-aliasing filter** is a low-pass in front of the converter; it shrinks inputs above the band before they can fold back.\n' +
      '* **Bits** sets the quantizer. The bottom strip shows each sample’s rounding error, which always stays inside ±½ LSB.',
    defaults: { fin: 200, fs: 1000, bits: 4, aaf: false, hold: false, quantize: true },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 560 ? 600 : w < 760 ? 560 : 500) });
      const g = c.g;
      let fin = Number(params.fin) || 200;
      let fs = Number(params.fs) || 1000;
      let bits = K.clamp(Math.round(Number(params.bits) || 4), 1, 12);
      let aaf = !!params.aaf;
      let hold = !!params.hold;
      let quantize = params.quantize !== false;
      const phi = 0.35;
      let lastNote = '';

      const fa = () => aliasOf(fin, fs);
      const aliased = () => fin > fs / 2 + 1e-9;
      const H = (f) => (aaf ? 1 / Math.sqrt(1 + Math.pow(f / (0.4 * fs), 8)) : 1);
      const amp = () => AMP * H(fin);
      const lsb = () => 2 / Math.pow(2, bits);
      const q = (x) => {
        if (!quantize) return x;
        const L = lsb();
        const k = K.clamp(Math.floor((x + 1) / L), 0, Math.pow(2, bits) - 1);
        return -1 + (k + 0.5) * L;
      };
      const xin = (t) => amp() * Math.sin(TAU * fin * t + phi);
      // the alias: the sine at fa through the same sample values
      function xal(t) {
        const m = Math.round(fin / fs);
        const d = fin - m * fs;
        return d >= 0 ? amp() * Math.sin(TAU * fa() * t + phi) : -amp() * Math.sin(TAU * fa() * t - phi);
      }
      const snr = () => 6.02 * bits + 1.76;

      function layout() {
        const W = c.W, Hh = c.H;
        const nar = W < 560;
        const h1 = Math.round(Hh * (nar ? 0.46 : 0.5));
        const h2 = Math.round((Hh - h1 - 12) * 0.52);
        return { nar, time: { x: 4, y: 4, w: W - 8, h: h1 }, freq: { x: 4, y: h1 + 10, w: W - 8, h: h2 }, err: { x: 4, y: h1 + h2 + 16, w: W - 8, h: Hh - h1 - h2 - 20 } };
      }

      /* ------------------------------------------------------------ time-domain scope */
      function drawTime(T, b, nSamp, span) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'SCOPE — ' + nSamp + ' sample periods (' + ctx.fmt(span, 's') + ')' });
        const r = { x: b.x + 10, y: b.y + 24, w: b.w - 20, h: b.h - 32 };
        const X = (t) => r.x + (t / span) * r.w;
        const Y = (v) => r.y + r.h / 2 - (v / 1.15) * (r.h / 2);
        g.save();
        D.roundRect(g, r.x, r.y, r.w, r.h, 8);
        g.fillStyle = T.scopeBg;
        g.fill();
        g.clip();
        g.strokeStyle = T.scopeGrid;
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 0; i <= 10; i++) { const x = Math.round(r.x + (i * r.w) / 10) + 0.5; g.moveTo(x, r.y); g.lineTo(x, r.y + r.h); }
        for (let j = 0; j <= 4; j++) { const y = Math.round(r.y + (j * r.h) / 4) + 0.5; g.moveTo(r.x, y); g.lineTo(r.x + r.w, y); }
        g.stroke();
        // quantization levels (only when they are far enough apart to see)
        if (quantize && (r.h / 2 / 1.15) * lsb() > 7) {
          g.strokeStyle = K.alpha(T.scopeText, 0.18);
          g.beginPath();
          for (let k = 0; k <= Math.pow(2, bits); k++) { const y = Math.round(Y(-1 + k * lsb())) + 0.5; g.moveTo(r.x, y); g.lineTo(r.x + r.w, y); }
          g.stroke();
        }
        const trace = (fn, col, wd, alpha) => {
          const N = Math.max(400, Math.round(Math.min(6000, fin * span * 60)));
          g.strokeStyle = alpha ? K.alpha(col, alpha) : col;
          g.lineWidth = wd;
          g.beginPath();
          for (let i = 0; i <= N; i++) {
            const t = (i / N) * span;
            i ? g.lineTo(X(t), Y(fn(t))) : g.moveTo(X(t), Y(fn(t)));
          }
          g.stroke();
        };
        if (aaf && H(fin) < 0.98) trace((t) => AMP * Math.sin(TAU * fin * t + phi), T.trace1, 1, 0.3);
        trace(xin, T.trace1, 1.6, aliased() ? 0.75 : 1);
        g.shadowColor = T.trace2;
        g.shadowBlur = T.dark ? 6 : 3;
        trace(xal, T.trace2, 2.6);
        g.shadowBlur = 0;
        // samples (and the held staircase)
        const pts = [];
        for (let k = 0; k <= nSamp; k++) {
          const t = k / fs;
          pts.push([t, q(xin(t))]);
        }
        if (hold) {
          g.strokeStyle = T.trace3;
          g.lineWidth = 2;
          g.beginPath();
          pts.forEach(([t, v], i) => {
            if (i) g.lineTo(X(t), Y(v));
            else g.moveTo(X(t), Y(v));
            g.lineTo(X(Math.min(span, t + 1 / fs)), Y(v));
          });
          g.stroke();
        }
        pts.forEach(([t, v]) => {
          K.dashed(g, X(t), Y(0), X(t), Y(v), K.alpha(T.scopeText, 0.45), [2, 3], 1);
          g.fillStyle = T.trace4;
          g.beginPath();
          g.arc(X(t), Y(v), 4.2, 0, TAU);
          g.fill();
        });
        g.restore();
        const lab = (s, i, col) => D.label(g, s, r.x + 8, r.y + 13 + i * 16, { size: 11, mono: true, bold: true, color: col, bg: K.alpha(T.scopeBg, 0.82), pad: 2 });
        lab('input ' + ctx.fmt(fin, 'Hz') + (aaf && H(fin) < 0.98 ? ' (after the filter)' : ''), 0, T.trace1);
        lab('samples at ' + ctx.fmt(fs, 'Hz') + (quantize ? ', ' + bits + '-bit' : ''), 1, T.trace4);
        lab('sine through the samples: ' + ctx.fmt(fa(), 'Hz'), 2, T.trace2);
        if (hold) lab('held output (zero-order hold)', 3, T.trace3);
        if (aliased()) D.label(g, 'ALIASED', r.x + r.w - 10, r.y + 14, { align: 'right', size: 12, bold: true, mono: true, color: T.trace3, bg: K.alpha(T.scopeBg, 0.82), pad: 2 });
      }

      /* ------------------------------------------------------------ frequency strip */
      function drawFreq(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'FREQUENCY — the Nyquist band is 0 to ' + ctx.fmt(fs / 2, 'Hz') });
        const r = { x: b.x + 16, y: b.y + 26, w: b.w - 32, h: b.h - 50 };
        const hl = r.h * 0.62; // height of a full-size spectral line
        const fmax = Math.max(2.5 * fs, fin * 1.12);
        const X = (f) => r.x + (f / fmax) * r.w;
        const y0 = r.y + r.h;
        g.save();
        g.fillStyle = K.alpha(T.good, T.dark ? 0.16 : 0.12);
        g.fillRect(X(0), r.y, X(fs / 2) - X(0), r.h);
        g.restore();
        g.save();
        g.strokeStyle = T.muted;
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(r.x, y0);
        g.lineTo(r.x + r.w, y0);
        g.stroke();
        g.restore();
        // sample-rate multiples and their half-way (folding) points
        for (let k = 1; k * fs / 2 <= fmax; k++) {
          const f = (k * fs) / 2;
          const x = X(f);
          const isFs = k % 2 === 0;
          K.dashed(g, x, r.y, x, y0, K.alpha(isFs ? T.ink : T.warn, isFs ? 0.5 : 0.75), isFs ? [2, 3] : [5, 4], 1.2);
          const txt = k === 1 ? 'f_s/2' : isFs ? (k / 2 === 1 ? 'f_s' : k / 2 + 'f_s') : k + 'f_s/2';
          if (k <= 1 || X(f) - X(f - fs / 2) > 34) D.label(g, txt, x, y0 + 12, { align: 'center', size: 10.5, mono: true, color: isFs ? T.muted : T.warn });
        }
        if (aaf) {
          g.save();
          g.strokeStyle = K.alpha(T.field, 0.85);
          g.lineWidth = 1.8;
          g.setLineDash([6, 4]);
          g.beginPath();
          for (let i = 0; i <= 200; i++) {
            const f = (i / 200) * fmax;
            const y = y0 - H(f) * r.h;
            i ? g.lineTo(X(f), y) : g.moveTo(X(f), y);
          }
          g.stroke();
          g.restore();
          K.tag(g, 'anti-aliasing filter', X(0.4 * fs) + 4, r.y + 8, { size: 10, color: T.field, bold: true });
        }
        const line = (f, a, col, txt, up) => {
          const x = X(f);
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 3.2;
          g.beginPath();
          g.moveTo(x, y0);
          g.lineTo(x, y0 - Math.max(3, a * hl));
          g.stroke();
          g.restore();
          D.dot(g, x, y0 - Math.max(3, a * hl), 3.5, col);
          if (txt) K.tag(g, txt, x, y0 - Math.max(3, a * hl) - (up ? 12 : 12), { align: 'center', size: 10.5, mono: true, bold: true, color: col });
        };
        const A = amp() / AMP;
        if (aliased()) {
          // a curved arrow from the input down to its alias
          const x1 = X(fin), x2 = X(fa());
          const yA = y0 - A * hl;
          g.save();
          g.strokeStyle = K.alpha(T.bad, 0.8);
          g.lineWidth = 1.6;
          g.setLineDash([4, 3]);
          g.beginPath();
          g.moveTo(x1, yA - 2);
          g.quadraticCurveTo((x1 + x2) / 2, Math.max(r.y - 4, yA - 40), x2, yA - 18);
          g.stroke();
          g.restore();
          D.arrow(g, x2 + (x1 > x2 ? 10 : -10), yA - 24, x2, yA - 18, { color: T.bad, width: 1.6, head: 7 });
          line(fin, A, T.analog, 'f_{in}');
          line(fa(), A, T.bad, 'alias');
        } else line(fin, A, T.analog, 'f_{in}');
        D.label(g, '0', r.x, y0 + 12, { align: 'center', size: 10, mono: true, color: T.muted });
      }

      /* ------------------------------------------------------------ quantization error */
      function drawErr(T, b, nSamp) {
        const L = lsb();
        K.panel(g, b.x, b.y, b.w, b.h, { title: quantize ? (b.w < 520 ? 'QUANTIZATION ERROR (1 LSB = ' + ctx.fmt(L, 'V') + ')' : 'QUANTIZATION ERROR of each sample (1 LSB = ' + ctx.fmt(L, 'V') + ' on a ±1 V range)') : 'QUANTIZATION OFF — samples kept exact' });
        const r = { x: b.x + 52, y: b.y + 26, w: b.w - 66, h: b.h - 36 };
        const Y = (e) => r.y + r.h / 2 - (e / L) * r.h * 0.8;
        g.save();
        g.fillStyle = K.alpha(T.good, T.dark ? 0.14 : 0.1);
        g.fillRect(r.x, Y(L / 2), r.w, Y(-L / 2) - Y(L / 2));
        g.restore();
        K.dashed(g, r.x, Y(0), r.x + r.w, Y(0), T.muted, [2, 3], 1);
        [['+½ LSB', L / 2], ['−½ LSB', -L / 2]].forEach(([s, e]) => D.label(g, s, r.x - 6, Y(e), { align: 'right', size: 10, mono: true, color: T.muted }));
        if (!quantize) return;
        for (let k = 0; k <= nSamp; k++) {
          const t = k / fs;
          const e = q(xin(t)) - xin(t);
          const x = r.x + (k / nSamp) * r.w;
          g.save();
          g.strokeStyle = T.accent;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x, Y(0));
          g.lineTo(x, Y(e));
          g.stroke();
          g.restore();
          D.dot(g, x, Y(e), 3, T.accent);
        }
      }

      function narrate() {
        let s;
        const ratio = fs / fin;
        if (!aliased()) {
          s = '**' + K.num(ratio, 3) + ' samples per cycle.** The input is below $f_s/2$ = ' + ctx.fmt(fs / 2, 'Hz') + ', so the only sine that fits all the dots is the input itself — the samples hold everything needed to rebuild it. ';
          s += ratio < 3 ? 'Close to the limit the dots look sparse, but in theory they are still enough; in practice converters sample several times faster than $2f_{max}$ so a simple filter can do the rebuilding.' : 'Try raising $f_{in}$ past ' + ctx.fmt(fs / 2, 'Hz') + '.';
        } else {
          s = '**Aliasing.** ' + ctx.fmt(fin, 'Hz') + ' is above $f_s/2$, so the dots also fit a slower sine at $|f_{in} - ' + Math.round(fin / fs) + 'f_s|$ = **' + ctx.fmt(fa(), 'Hz') + '**. After sampling nothing can tell the two apart: the converter reports a ' + ctx.fmt(fa(), 'Hz') + ' signal that was never there.';
          if (aaf) s += ' The anti-aliasing filter has cut the input to ' + Math.round(H(fin) * 100) + ' % of its size, so the false signal is that much smaller.';
          else s += ' The cure is an **anti-aliasing filter** before the sampler — try it.';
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
        const nSamp = Lo.nar ? 12 : 16;
        const span = nSamp / fs;
        drawTime(T, Lo.time, nSamp, span);
        drawFreq(T, Lo.freq);
        drawErr(T, Lo.err, nSamp);
        roNy.set(ctx.fmt(fs / 2, 'Hz'));
        roAl.set(ctx.fmt(fa(), 'Hz') + (aliased() ? ' (alias)' : ''));
        roR.set(K.num(fs / fin, 3));
        roL.set(ctx.fmt(lsb(), 'V'));
        roS.set(K.num(snr(), 3) + ' dB');
        narrate();
      }
      const loop = ctx.loop(() => draw(), { autoplay: false });

      const gS = ctx.group('Signal and sampling');
      const sIn = ctx.slider({ group: gS, label: 'Input $f_{in}$', min: 10, max: 3000, step: 10, value: fin, fmt: (v) => ctx.fmt(v, 'Hz', { digits: 4 }), onInput: (v) => { fin = v; changed(); } });
      const sFs = ctx.slider({ group: gS, label: 'Sample rate $f_s$', min: 200, max: 4000, step: 50, value: fs, fmt: (v) => ctx.fmt(v, 'Hz', { digits: 4 }), onInput: (v) => { fs = v; changed(); } });
      const tA = ctx.toggle({ group: gS, label: 'Anti-aliasing filter', value: aaf, onChange: (v) => { aaf = v; changed(); } });
      const gQ = ctx.group('Quantizer');
      const tQ = ctx.toggle({ group: gQ, label: 'Quantize', value: quantize, onChange: (v) => { quantize = v; changed(); } });
      const sB = ctx.slider({ group: gQ, label: 'Bits $n$', min: 1, max: 12, step: 1, value: bits, fmt: (v) => v + ' (' + Math.pow(2, v) + ' levels)', onInput: (v) => { bits = v; changed(); } });
      const tH = ctx.toggle({ group: gQ, label: 'Show held output', value: hold, onChange: (v) => { hold = v; changed(); } });
      const roNy = ctx.readout('Nyquist $f_s/2$');
      const roAl = ctx.readout('Frequency seen', { color: 'var(--c-bad)' });
      const roR = ctx.readout('Samples per cycle');
      const roL = ctx.readout('1 LSB');
      const roS = ctx.readout('Ideal SNR');

      function changed() {
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        return { fin, fs, nyquist: fs / 2, falias: fa(), aliased: aliased(), samplesPerCycle: fs / fin, bits, lsb: lsb(), snr: snr(), aaf, filterGain: H(fin), quantize, hold };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.fin != null) { fin = K.clamp(Number(p.fin), 10, 3000); sIn.set(fin); }
          if (p.fs != null) { fs = K.clamp(Number(p.fs), 200, 4000); sFs.set(fs); }
          if (p.bits != null) { bits = K.clamp(Math.round(p.bits), 1, 12); sB.set(bits); }
          if (p.aaf != null) { aaf = !!p.aaf; tA.input.checked = aaf; }
          if (p.quantize != null) { quantize = !!p.quantize; tQ.input.checked = quantize; }
          if (p.hold != null) { hold = !!p.hold; tH.input.checked = hold; }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
