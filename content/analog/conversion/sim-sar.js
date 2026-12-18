/* Data conversion — sim: sar-adc (lab bench)
 * Successive approximation: on each clock the SAR tries the next bit, the DAC turns the trial code into a
 * voltage, and the comparator decides whether the bit stays. The search interval halves every clock, so an
 * n-bit result takes n clocks. Step by hand or run it.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.convKit;

  EL.sim('sar-adc', {
    title: 'Successive-approximation ADC: a binary search',
    kind: 'bench',
    category: 'analog',
    subcategory: 'conversion',
    description: 'Clock a successive-approximation converter one bit at a time. The DAC guess jumps to half-scale, then moves by a quarter, an eighth… toward the held input while the register fills from the MSB down.',
    howto:
      '* **Start** loads the held input and clears the register. Each **Clock** tries the next bit (yellow): the DAC makes the trial voltage and the comparator checks it against the input.\n' +
      '* If $V_{in} \\ge V_{DAC}$ the bit **stays 1** (green); otherwise it is **cleared to 0** (gray). The shaded band on the plot is the range the answer can still be in — it halves on every clock.\n' +
      '* After $n$ clocks the register holds the result. This simple version rounds **down**; real converters shift the DAC by half an LSB so that the result is the nearest code.\n' +
      '* Press **play** to watch whole conversions; change $V_{in}$, the number of bits or the clock to see the conversion time $n/f_{clk}$.',
    defaults: { vin: 6.3, n: 4, vref: 10, fclk: 1e6, step: 0 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 560 ? 580 : w < 760 ? 540 : 420) });
      const g = c.g;
      const vref = Number(params.vref) || 10;
      let vin = K.clamp(Number(params.vin), 0, vref);
      let n = [4, 6, 8].includes(Number(params.n)) ? Number(params.n) : 4;
      let fclk = Number(params.fclk) || 1e6;
      let step = K.clamp(Math.round(Number(params.step) || 0), 0, n);
      let wait = 0;
      let lastNote = '';

      const lsb = () => vref / (1 << n);
      const expected = () => K.clamp(Math.floor(vin / lsb() + 1e-9), 0, (1 << n) - 1);
      /** Replay the conversion: decisions for the first `upto` clocks. */
      function run(upto) {
        let code = 0;
        const trials = [];
        for (let k = 0; k < upto; k++) {
          const bit = n - 1 - k;
          const trial = code | (1 << bit);
          const vd = trial * lsb();
          const keep = vin >= vd - 1e-12;
          trials.push({ k, bit, trial, vd, keep, lo: code * lsb(), hi: (code + (1 << (bit + 1))) * lsb() });
          if (keep) code = trial;
        }
        return { code, trials };
      }
      const cur = () => run(step);
      const done = () => step >= n;
      /** The code on the DAC right now: the trial of the next clock, or the result when finished. */
      function dacCode() {
        const r = cur();
        return done() ? r.code : r.code | (1 << (n - 1 - step));
      }
      function bitStates() {
        const r = cur();
        return Array.from({ length: n }, (_, j) => {
          const bit = n - 1 - j;
          if (j < step) return (r.code >> bit) & 1;
          if (j === step && !done()) return 'try';
          return null;
        });
      }

      /* ------------------------------------------------------------ block diagram */
      function drawBlocks(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'THE CONVERTER' });
        const wc = T.wire;
        const small = b.w < 400;
        const cy = b.y + 64;
        const shX = b.x + (small ? 30 : 44), shW = small ? 46 : 56, shH = 40;
        // input and S/H
        D.wire(g, [[b.x + 10, cy], [shX, cy]], { color: wc });
        D.label(g, 'V_{in}', b.x + 10, cy - 14, { size: 11.5, bold: true, color: T.analog });
        K.block(g, shX, cy - shH / 2, shW, shH, 'S/H', { size: 12 });
        // comparator
        const cx = shX + shW + (small ? 30 : 44);
        const cw = small ? 50 : 60, ch = small ? 50 : 56;
        const ccy = cy + ch / 4; // the + input sits at the S/H output level
        const pins = D.opamp(g, cx, ccy, { w: cw, h: ch, supplies: false, flip: true });
        D.wire(g, [[shX + shW, cy], pins.inP], { color: wc });
        // SAR logic
        const sx = cx + cw + (small ? 26 : 40), sw = Math.max(64, b.x + b.w - 12 - sx), sh = 46;
        K.block(g, sx, ccy - sh / 2, sw, sh, small ? 'SAR\nlogic' : 'SAR logic\n+ register', { size: 11.5 });
        const cmpHigh = done() ? null : vin >= dacCode() * lsb() - 1e-12;
        D.wire(g, [pins.out, [sx, ccy]], { color: cmpHigh == null ? wc : cmpHigh ? T.high : T.low, width: 3 });
        if (cmpHigh != null) K.tag(g, cmpHigh ? '1' : '0', (pins.out[0] + sx) / 2, ccy - 12, { align: 'center', size: 12, bold: true, mono: true, color: cmpHigh ? T.high : T.muted });
        // clock into the SAR
        const clkY = ccy - sh / 2 - 16;
        D.wire(g, [[sx + sw / 2, clkY], [sx + sw / 2, ccy - sh / 2]], { color: wc });
        g.save();
        g.strokeStyle = T.digital;
        g.lineWidth = 1.6;
        g.beginPath();
        const kx = sx + sw / 2 - 24;
        g.moveTo(kx, clkY); g.lineTo(kx + 6, clkY); g.lineTo(kx + 6, clkY - 8); g.lineTo(kx + 12, clkY - 8); g.lineTo(kx + 12, clkY); g.lineTo(kx + 18, clkY);
        g.stroke();
        g.restore();
        D.label(g, 'clock', sx + sw / 2 + 4, clkY - 6, { size: 10.5, color: T.digital, bold: true });
        // DAC below, fed by the register, output to the − input
        const dy = ccy + sh / 2 + 34;
        const dw = Math.min(sw, 90), dx = sx + (sw - dw) / 2, dh = 34;
        D.wire(g, [[sx + sw / 2, ccy + sh / 2], [sx + sw / 2, dy]], { color: T.digital, width: 3 });
        D.label(g, n + ' bits', sx + sw / 2 + 6, ccy + sh / 2 + 16, { size: 10, mono: true, color: T.digital });
        K.block(g, dx, dy, dw, dh, 'DAC', { size: 12 });
        const yM = pins.inM[1];
        D.wire(g, [[dx, dy + dh / 2], [cx - 16, dy + dh / 2], [cx - 16, yM], pins.inM], { color: wc });
        K.tag(g, 'V_{DAC} = ' + K.v(dacCode() * lsb(), 3), cx - 10, dy + dh / 2 + 14, { size: 10.5, mono: true, bold: true, color: T.accent });
        K.tag(g, K.v(vin, 3), shX + shW + 4, cy - 26, { size: 10.5, mono: true, bold: true, color: T.analog }); // above the comparator's corner
        // the register
        const bw = Math.min(34, (b.w - 40 - (n - 1) * 6) / n);
        const rx = b.x + (b.w - (n * bw + (n - 1) * 6)) / 2;
        const ry = dy + dh + 50;
        D.label(g, 'successive-approximation register', b.x + b.w / 2, ry - 24, { align: 'center', size: 10.5, color: T.muted });
        K.bitRow(g, rx, ry, bitStates(), { w: bw, h: bw, gap: 6, size: bw < 26 ? 13 : 16, labels: bw >= 22 });
        // a log of the decisions, when there is room for it
        const rowH = 14, ty = ry + bw + 26;
        if (ty + (n + 1) * rowH < b.y + b.h - 4) {
          const cols = [b.x + 18, b.x + 70, b.x + 70 + (n * 8 + 22), b.x + 70 + (n * 8 + 22) + 84];
          ['clock', 'trial', 'V_{DAC}', 'decision'].forEach((t, i) => D.label(g, t, cols[i], ty, { size: 10.5, bold: true, color: T.muted }));
          run(n).trials.forEach((t, k) => {
            if (k >= step) return;
            const y = ty + (k + 1) * rowH;
            const col = t.keep ? T.high : T.bad;
            D.label(g, String(k + 1), cols[0] + 10, y, { size: 10.5, mono: true, color: T.ink });
            D.label(g, K.bin(t.trial, n), cols[1], y, { size: 10.5, mono: true, color: T.ink });
            D.label(g, K.v(t.vd, 3), cols[2], y, { size: 10.5, mono: true, color: T.accent });
            D.label(g, (t.keep ? 'keep b' : 'clear b') + t.bit, cols[3], y, { size: 10.5, mono: true, bold: true, color: col });
          });
        }
      }

      /* ------------------------------------------------------------ binary-search plot */
      function drawSearch(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'DAC GUESS ON EACH CLOCK (V)' });
        const r = { x: b.x + 46, y: b.y + 30, w: b.w - 60, h: b.h - 60 };
        const ax = D.axes(g, r, { x: [0, n], y: [0, vref], ticksX: n, ticksY: 4, tickLabels: false, crossX: 0 });
        for (let j = 0; j <= 4; j++) D.label(g, K.num((vref * j) / 4, 3), r.x - 5, ax.Y((vref * j) / 4), { align: 'right', size: 10, mono: true, color: T.muted });
        const all = run(n).trials;
        for (let k = 0; k < n; k++) {
          const xm = ax.X(k + 0.5);
          D.label(g, String(k + 1), xm, r.y + r.h + 11, { align: 'center', size: 10, mono: true, color: k === step && !done() ? T.warn : T.muted });
          if (k < step) D.label(g, all[k].keep ? '✓' : '✗', xm + 8, r.y + r.h + 11, { size: 11.5, bold: true, color: all[k].keep ? T.high : T.bad });
        }
        D.label(g, 'clock', r.x + r.w, r.y + r.h + 25, { align: 'right', size: 10.5, color: T.muted });
        // the interval that can still hold the answer
        all.forEach((t, k) => {
          if (k > step) return;
          g.save();
          g.fillStyle = K.alpha(T.accent, k === step ? (T.dark ? 0.2 : 0.13) : T.dark ? 0.12 : 0.08);
          g.fillRect(ax.X(k) + 1, ax.Y(t.hi), ax.X(k + 1) - ax.X(k) - 2, ax.Y(t.lo) - ax.Y(t.hi));
          g.restore();
        });
        // held input
        const yin = ax.Y(vin);
        K.level(g, r.x, r.x + r.w, yin, T.analog, 'V_{in} = ' + K.v(vin, 3), { left: true, mono: true, below: vin > vref * 0.8 });
        // the trials
        all.forEach((t, k) => {
          if (k > step || (k === step && done())) return;
          const x1 = ax.X(k) + 3, x2 = ax.X(k + 1) - 3;
          const y = ax.Y(t.vd);
          const decided = k < step;
          const col = !decided ? T.warn : t.keep ? T.high : T.bad;
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(x1, y);
          g.lineTo(x2, y);
          g.stroke();
          if (k > 0) {
            const py = ax.Y(all[k - 1].vd);
            g.strokeStyle = K.alpha(T.muted, 0.6);
            g.lineWidth = 1.4;
            g.setLineDash([3, 3]);
            g.beginPath();
            g.moveTo(x1 - 6, py);
            g.lineTo(x1 - 6, y);
            g.stroke();
          }
          g.restore();
          if (x2 - x1 > 46) K.tag(g, K.v(t.vd, n > 6 ? 2 : 3, ''), (x1 + x2) / 2, y + (t.vd > vin ? -11 : 11), { align: 'center', size: 10, mono: true, bold: true, color: col });
        });
        if (done()) {
          const res = run(n).code;
          K.tag(g, 'result ' + K.bin(res, n) + ' = ' + res + ' → ' + K.v(res * lsb(), 3), r.x + r.w - 4, vin > vref / 2 ? r.y + r.h - 12 : r.y + 12, { align: 'right', size: 11.5, mono: true, bold: true, color: T.high });
        }
      }

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const lw = Math.min(400, W * 0.42);
          return { blocks: { x: 4, y: 4, w: lw, h: H - 8 }, plot: { x: lw + 12, y: 4, w: W - lw - 16, h: H - 8 } };
        }
        const bh = 270;
        return { blocks: { x: 4, y: 4, w: W - 8, h: bh }, plot: { x: 4, y: bh + 12, w: W - 8, h: H - bh - 16 } };
      }

      function narrate() {
        const r = cur();
        let s;
        if (step === 0) s = '**Start of conversion.** The S/H holds $V_{in}$ = ' + K.v(vin, 3) + '. On the first clock the SAR tries the MSB: code ' + K.bin(1 << (n - 1), n) + ' puts **half of full scale**, ' + K.v((1 << (n - 1)) * lsb(), 3) + ', on the DAC.';
        else if (done()) s = '**Done in ' + n + ' clocks.** The register holds ' + K.bin(r.code, n) + ' = ' + r.code + ', i.e. ' + K.v(r.code * lsb(), 3) + ' (1 LSB = ' + K.v(lsb(), 4) + '). The input lies between that and one LSB more. At ' + ctx.fmt(fclk, 'Hz') + ' the conversion took $n/f_{clk}$ = **' + ctx.fmt(n / fclk, 's') + '** — whatever the input.';
        else {
          const t = r.trials[step - 1];
          s = 'Clock ' + step + ': $V_{DAC}$ = ' + K.v(t.vd, 3) + (t.keep ? ' ≤ ' : ' > ') + '$V_{in}$, so bit $b_' + t.bit + '$ ' + (t.keep ? '**stays 1**' : 'is **cleared to 0**') + '. The answer is now known to lie between ' + K.v(t.keep ? t.trial * lsb() : r.code * lsb(), 3) + ' and ' + K.v((r.code + (1 << t.bit)) * lsb(), 3) + '. Next the SAR tries $b_' + (t.bit - 1) + '$, a step half as big.';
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
        drawBlocks(T, Lo.blocks);
        drawSearch(T, Lo.plot);
        const r = cur();
        roCode.set(Array.from(bitStates(), (s) => (s == null ? '–' : s === 'try' ? '1' : s)).join(''));
        roDac.set(K.v(dacCode() * lsb(), 3));
        roStep.set(step + ' of ' + n);
        roL.set(K.v(lsb(), 4));
        roT.set(ctx.fmt(n / fclk, 's'));
        roRes.set(done() ? K.bin(r.code, n) + ' = ' + r.code : '…');
        narrate();
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          wait += dt;
          if (!done() && wait > 1.1) { wait = 0; clock(); }
          else if (done() && wait > 2.6) { wait = 0; step = 0; changed(); }
        }
        draw();
      }, { autoplay: false });
      function clock() {
        if (done()) return;
        step++;
        changed();
      }
      ctx.playbar(loop, { reset: () => { step = 0; wait = 0; ctx.emit(state()); } });
      ctx.button('Start', () => { loop.pause(); step = 0; wait = 0; changed(); }, 'small', 'reset');
      ctx.button('Clock', () => { loop.pause(); clock(); }, 'small primary', 'step');
      const sV = ctx.slider({ label: 'Input $V_{in}$', min: 0, max: vref, step: 0.01, value: vin, fmt: (v) => K.v(v, 2), onInput: (v) => { vin = v; step = 0; wait = 0; changed(); } });
      const segN = ctx.segmented({ label: 'Bits', options: [[4, '4'], [6, '6'], [8, '8']], value: n, onChange: (v) => { n = Number(v); step = 0; wait = 0; changed(); } });
      const selF = ctx.select({ label: 'Clock $f_{clk}$', options: [[1e5, '100 kHz'], [1e6, '1 MHz'], [1e7, '10 MHz']], value: fclk, onChange: (v) => { fclk = Number(v); changed(); } });
      const roCode = ctx.readout('Register');
      const roDac = ctx.readout('$V_{DAC}$', { color: 'var(--c-accent)' });
      const roStep = ctx.readout('Clocks done');
      const roL = ctx.readout('1 LSB');
      const roT = ctx.readout('Conversion time');
      const roRes = ctx.readout('Result', { color: 'var(--c-good)' });

      function changed() {
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        const r = cur();
        const last = r.trials[r.trials.length - 1];
        return {
          vin, vref, n, lsb: lsb(), fclk, tconv: n / fclk, step, done: done(), vdac: dacCode() * lsb(), trial: dacCode(),
          code: r.code, bits: Array.from(bitStates(), (s) => (s == null ? '?' : s === 'try' ? '?' : String(s))).join(''),
          lastKeep: last ? last.keep : null, lastVdac: last ? last.vd : null, expected: expected(), result: done() ? r.code : null, resultV: done() ? r.code * lsb() : null,
        };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.vin != null) { vin = K.clamp(Number(p.vin), 0, vref); sV.set(vin); step = 0; }
          if (p.n != null && [4, 6, 8].includes(Number(p.n))) { n = Number(p.n); segN.set(n); step = 0; }
          if (p.fclk != null) { fclk = Number(p.fclk); selF.input.value = String(fclk); }
          if (p.step != null) { loop.pause(); step = K.clamp(Math.round(p.step), 0, n); }
          wait = 0;
          changed();
        },
        destroy() {},
      };
    },
  });
})();
