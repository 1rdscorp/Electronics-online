/* Data conversion — sim: dual-slope-adc (lab bench)
 * Run-up: the integrator averages the input for a fixed 1000 clocks. Run-down: a fixed reference brings it
 * back to zero while the counter counts. The count is the input in millivolts; R, C and the clock cancel, and
 * power-line hum averages away when the run-up lasts a whole number of line cycles (16.7 ms at 60 Hz).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.convKit;
  const TAU = Math.PI * 2;
  const N1 = 1000, VREF = 1, GAIN = 4; // T1 / RC = 4 when the drift is zero

  EL.sim('dual-slope-adc', {
    title: 'Dual-slope ADC: integrate, then count',
    kind: 'bench',
    category: 'analog',
    subcategory: 'conversion',
    description: 'Watch an integrating converter work: a fixed run-up time on the input, then a timed run-down on the reference. Add 60 Hz power-line hum, change the run-up time, or let R and C drift — and see which of them change the reading.',
    howto:
      '* **Run-up:** the switch connects $V_{in}$ and the integrator ramps for exactly 1000 clocks. A bigger input gives a steeper ramp.\n' +
      '* **Run-down:** the switch connects $-V_{ref}$ (−1 V) and the ramp returns to zero at a fixed slope while the counter counts. With 1000 run-up counts and a 1 V reference, **the count is the input in millivolts**.\n' +
      '* Turn on **power-line hum** and compare a run-up of **one whole line cycle** (16.7 ms at 60 Hz) with 15 ms or 20 ms. A 20 ms run-up suits 50 Hz power instead, and 100 ms rejects both. Move **R·C drift**: the ramps change size, the reading does not.',
    defaults: { vin: 1.234, t1: 1 / 60, mains: 60, hum: false, humAmp: 0.3, drift: 0 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 560 ? 850 : w < 760 ? 820 : 460) });
      const g = c.g;
      let vin = K.clamp(Number(params.vin), 0, 1.999);
      let t1 = Number(params.t1) || 1 / 60;
      let mains = Number(params.mains) === 50 ? 50 : 60; // line frequency of the hum, Hz
      let hum = !!params.hum;
      let humAmp = K.clamp(Number(params.humAmp == null ? 0.3 : params.humAmp), 0, 0.5);
      let drift = K.clamp(Number(params.drift) || 0, -30, 30);
      let phi = 0.7;
      let tNow = 0, wait = 0, phase = 'done';
      let history = [];
      let conv = null; // the conversion on screen
      let lastNote = '';

      const fclk = () => N1 / t1;
      const k = () => GAIN / (t1 * (1 + drift / 100)); // 1 / RC
      const A = () => (hum ? humAmp : 0);
      /** Input seen by the integrator during run-up. */
      const vInput = (t, p) => vin + A() * Math.sin(TAU * mains * t + p);
      /** Integral of the run-up input from 0 to t. */
      const integ = (t, p) => vin * t + (A() / (TAU * mains)) * (Math.cos(p) - Math.cos(TAU * mains * t + p));
      const humErrorMax = () => (hum ? (humAmp * Math.abs(Math.sin(Math.PI * mains * t1))) / (Math.PI * mains * t1) : 0);

      function convert(p) {
        const avg = integ(t1, p) / t1;
        const n2exact = (N1 * Math.max(0, avg)) / VREF;
        const n2 = Math.floor(n2exact + 1e-9);
        const vpk = -k() * integ(t1, p);
        return { p, n2, n2exact, t2: n2exact / fclk(), reading: n2 / 1000, vpk, avg };
      }
      function vint(t, cv) {
        if (t <= t1) return -k() * integ(t, cv.p);
        return Math.min(0, cv.vpk + k() * VREF * (t - t1));
      }
      function finish(cv) {
        history.push(cv.reading);
        if (history.length > 14) history.shift();
      }
      function fresh(instant) {
        conv = convert(instant ? phi : (phi = Math.random() * TAU));
        if (instant) {
          finish(conv);
          tNow = t1 + conv.t2;
          phase = 'done';
          wait = 0;
        } else {
          tNow = 0;
          phase = 'run-up';
        }
      }
      fresh(true);

      /* ------------------------------------------------------------ schematic */
      function drawSchem(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'THE CONVERTER' });
        const small = b.w < 400;
        const wc = T.wire;
        const y1 = b.y + 96;
        const xT = b.x + 18;
        const xs = b.x + (small ? 70 : 84);
        // terminals
        const runUp = phase === 'run-up' || phase === 'done';
        // for the multimeter: the input (DC, with the hum as its AC part), the integrator output now, and the
        // voltage across R (the selected input: its other end is the virtual ground)
        const hv = hum ? humAmp / Math.SQRT2 : 0;
        const vi = vint(tNow, conv);
        [[y1 - 22, 'V_{in}', T.analog], [y1 + 22, '−V_{ref}', T.neg]].forEach(([y, t, col], i) => {
          D.wire(g, [[xT, y], [xs - 22, y]], { color: (i === 0) === runUp ? col : wc, width: (i === 0) === runUp ? 2.6 : 2, v: i === 0 ? vin : -VREF, vac: i === 0 ? hv : 0 });
          g.save();
          g.fillStyle = T.simBg;
          g.strokeStyle = col;
          g.lineWidth = 1.8;
          g.beginPath();
          g.arc(xT, y, 3.8, 0, TAU);
          g.fill();
          g.stroke();
          g.restore();
          D.label(g, t, xT - 6, y + (i === 0 ? -15 : 16), { size: 11.5, bold: true, color: col });
        });
        g.save();
        g.translate(xs, y1);
        g.rotate(Math.PI / 2);
        K.spdt(g, 0, 0, runUp ? 0 : 1, { dx: 22, dy: 22, vOpen: runUp ? vin + VREF : -VREF - vin });
        g.restore();
        const Rl = small ? 58 : 72;
        D.resistor(g, xs, y1, xs + Rl, y1, { label: 'R', len: 36, v: runUp ? vin : -VREF, vac: runUp ? hv : 0 });
        const xj = xs + Rl + 14;
        const ow = small ? 50 : 60, oh = small ? 48 : 56;
        const ox = xj + 12;
        const pins = D.opamp(g, ox, y1 + oh / 4, { w: ow, h: oh, supplies: false });
        D.wire(g, [[xs + Rl, y1], pins.inM], { color: wc, v: 0 });
        D.dot(g, xj, y1, 3.4, wc);
        D.wire(g, [pins.inP, [ox - 10, pins.inP[1]], [ox - 10, pins.inP[1] + 12]], { color: wc });
        D.ground(g, ox - 10, pins.inP[1] + 20);
        const xo = pins.out[0] + 16;
        D.wire(g, [pins.out, [xo, pins.out[1]]], { color: wc, v: vi });
        D.dot(g, xo, pins.out[1], 3.4, wc);
        const yc = y1 - 50;
        const xm = (xj + xo) / 2;
        D.wire(g, [[xj, y1], [xj, yc], [xm - 6, yc]], { color: wc, v: 0 });
        D.wire(g, [[xm + 6, yc], [xo, yc], [xo, pins.out[1]]], { color: wc, v: vi });
        D.capacitor(g, xm - 6, yc, xm + 6, yc, { label: 'C', v: -vi });
        K.tag(g, 'V_{int} = ' + K.v(vint(tNow, conv), 2), xo + 6, pins.out[1] - 14, { size: 10.5, mono: true, bold: true, color: T.accent });
        // row 2: zero-crossing comparator, control + counter, display
        const y2 = y1 + 124;
        const cw = small ? 44 : 50, chh = 40;
        const cx = b.x + (small ? 36 : 44);
        const cp = D.opamp(g, cx, y2, { w: cw, h: chh, supplies: false });
        const yR = y1 + 66;
        D.wire(g, [[xo, pins.out[1]], [xo, yR], [cx - 14, yR], [cx - 14, cp.inM[1]], cp.inM], { color: wc, v: vi });
        D.wire(g, [cp.inP, [cx - 6, cp.inP[1]], [cx - 6, cp.inP[1] + 10]], { color: wc });
        D.ground(g, cx - 6, cp.inP[1] + 18);
        const cmpHigh = vint(tNow, conv) < -1e-9;
        const bx = cp.out[0] + (small ? 20 : 26), bw = Math.min(150, b.x + b.w - 12 - bx), bh = 46;
        D.wire(g, [cp.out, [bx, y2]], { color: cmpHigh ? T.high : T.low, width: 2.6 });
        const cnt = phase === 'run-up' ? Math.min(N1, Math.floor(tNow * fclk())) : phase === 'run-down' ? Math.floor((tNow - t1) * fclk()) : conv.n2;
        K.block(g, bx, y2 - bh / 2, bw, bh, '', {});
        D.label(g, 'control + counter', bx + bw / 2, y2 - 10, { align: 'center', size: 11, bold: true, color: T.ink });
        D.label(g, String(cnt).padStart(4, '0'), bx + bw / 2, y2 + 10, { align: 'center', size: 13, bold: true, mono: true, color: phase === 'run-up' ? T.muted : T.digital });
        // control line back to the switch
        g.save();
        g.strokeStyle = T.digital;
        g.lineWidth = 1.5;
        g.setLineDash([4, 3]);
        g.beginPath();
        g.moveTo(bx + 16, y2 - bh / 2);
        g.lineTo(bx + 16, y1 + 40);
        g.lineTo(xs, y1 + 40);
        g.lineTo(xs, y1 + 8);
        g.stroke();
        g.restore();
        D.label(g, 'selects input', bx + 22, y2 - bh / 2 - 10, { size: 10, color: T.digital });
        // display
        const lw = Math.min(150, bw), lx = bx + (bw - lw) / 2, ly = y2 + bh / 2 + 16;
        D.lcd(g, lx, ly, lw, 34, conv.reading.toFixed(3), { caption: 'V' });
        D.label(g, 'clock ' + ctx.fmt(fclk(), 'Hz'), lx + lw / 2, ly + 48, { align: 'center', size: 10.5, mono: true, color: T.muted });
        // phase indicator and the result formula, when there is room
        const yP = ly + 80;
        if (yP + 50 < b.y + b.h) {
          const names = [['run-up', 'run-up'], ['run-down', 'run-down'], ['done', 'count read']];
          const pw = small ? 88 : 98, gap = 8;
          const x0 = b.x + (b.w - (3 * pw + 2 * gap)) / 2;
          names.forEach(([key, txt], i) => {
            const x = x0 + i * (pw + gap);
            const on = phase === key;
            const col = key === 'run-up' ? T.analog : key === 'run-down' ? T.neg : T.digital;
            g.save();
            D.roundRect(g, x, yP - 12, pw, 24, 12);
            g.fillStyle = on ? K.alpha(col, T.dark ? 0.3 : 0.18) : 'transparent';
            g.fill();
            g.strokeStyle = on ? col : T.line;
            g.lineWidth = on ? 2 : 1;
            g.stroke();
            g.restore();
            D.label(g, txt, x + pw / 2, yP, { align: 'center', size: 11, bold: on, color: on ? col : T.muted });
          });
          D.label(g, 'V_{in} = V_{ref} · N₂ / N₁ = 1 V × ' + conv.n2 + ' / 1000', b.x + b.w / 2, yP + 34, { align: 'center', size: 11.5, mono: true, color: T.ink });
        }
      }

      /* ------------------------------------------------------------ waveforms */
      function drawWaves(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'WHAT THE INTEGRATOR SEES AND DOES' });
        const tMax = 3 * t1;
        const r1 = { x: b.x + 50, y: b.y + 34, w: b.w - 64, h: Math.round((b.h - 80) * 0.3) };
        const r2 = { x: r1.x, y: r1.y + r1.h + 22, w: r1.w, h: b.h - 80 - r1.h - 4 };
        const ms = (t) => K.num(t * 1000, 3);
        // input strip
        const amax = Math.max(2, vin + A()) * 1.1;
        const ax1 = D.axes(g, r1, { x: [0, tMax], y: [-1.3, amax], ticksX: 6, ticksY: 2, tickLabels: false });
        D.label(g, 'input', r1.x - 6, r1.y + 6, { align: 'right', size: 10, color: T.muted });
        D.label(g, '0', r1.x - 6, ax1.Y(0), { align: 'right', size: 10, mono: true, color: T.muted });
        const tEnd = phase === 'done' ? t1 + conv.t2 : tNow;
        const pts = [];
        const N = 400;
        for (let i = 0; i <= N; i++) {
          const t = (i / N) * Math.min(tEnd, t1);
          pts.push([t, vInput(t, conv.p)]);
        }
        D.plot(g, ax1, pts, { color: T.analog, width: 2 });
        if (tEnd > t1) D.plot(g, ax1, [[t1, -VREF], [tEnd, -VREF]], { color: T.neg, width: 2 });
        D.label(g, phase === 'run-up' ? 'V_{in}' + (hum ? ' + hum' : '') : '', r1.x + 6, r1.y + 6, { size: 10.5, color: T.analog });
        if (tEnd > t1) D.label(g, '−V_{ref}', ax1.X(t1) + 6, ax1.Y(-VREF) - 9, { size: 10.5, color: T.neg });
        // integrator strip
        const vmin = Math.min(-1, -k() * t1 * (vin + A()) * 1.15);
        const ax2 = D.axes(g, r2, { x: [0, tMax], y: [vmin, 0.08 * -vmin], ticksX: 6, ticksY: 4, tickLabels: false });
        for (let j = 0; j <= 6; j++) D.label(g, ms((tMax * j) / 6), ax2.X((tMax * j) / 6), r2.y + r2.h + 11, { align: 'center', size: 10, mono: true, color: T.muted });
        D.label(g, 'time (ms)', r2.x + r2.w, r2.y + r2.h + 25, { align: 'right', size: 10.5, color: T.muted });
        for (let j = 0; j <= 2; j++) {
          const v = (vmin * j) / 2;
          D.label(g, K.num(v, 2), r2.x - 6, ax2.Y(v), { align: 'right', size: 10, mono: true, color: T.muted });
        }
        D.label(g, r2.w > 420 ? 'integrator output (V)' : 'V_{int} (V)', r2.x + 6, r2.y + r2.h - 10, { size: 10.5, color: T.accent });
        const ip = [];
        for (let i = 0; i <= N; i++) {
          const t = (i / N) * tEnd;
          ip.push([t, vint(t, conv)]);
        }
        D.plot(g, ax2, ip, { color: T.accent, width: 2.5 });
        // T1 / T2 brackets
        const yb = ax2.Y(0) - 8;
        K.dashed(g, ax2.X(t1), r1.y, ax2.X(t1), r2.y + r2.h, K.alpha(T.muted, 0.8), [4, 4], 1.2);
        const br = (x1, x2, txt, col) => {
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(x1, yb + 4); g.lineTo(x1, yb); g.lineTo(x2, yb); g.lineTo(x2, yb + 4);
          g.stroke();
          g.restore();
          if (x2 - x1 > 40) D.label(g, txt, (x1 + x2) / 2, yb - 9, { align: 'center', size: 10.5, bold: true, color: col });
        };
        br(ax2.X(0), ax2.X(Math.min(tEnd, t1)), r2.w > 420 ? 'T₁: 1000 clocks, fixed' : 'T₁ = 1000', T.analog);
        if (tEnd > t1) br(ax2.X(t1), ax2.X(tEnd), r2.w > 420 ? 'T₂: counted' : 'T₂', T.digital);
        // slopes
        if (tEnd > t1 * 0.4) K.tag(g, 'slope ∝ V_{in}', ax2.X(t1 * 0.45) + 6, ax2.Y(vint(t1 * 0.45, conv)) + 14, { size: 10.5, color: T.analog });
        if (phase !== 'run-up' && conv.t2 > t1 * 0.35) K.tag(g, 'slope fixed by V_{ref}', ax2.X(t1 + conv.t2 * 0.5) + 8, ax2.Y(vint(t1 + conv.t2 * 0.5, conv)) + 14, { size: 10.5, color: T.neg });
        if (phase === 'done') K.tag(g, 'N₂ = ' + conv.n2 + ' → ' + conv.reading.toFixed(3) + ' V', r2.x + r2.w - 4, r2.y + r2.h - 14, { align: 'right', size: 11.5, bold: true, mono: true, color: T.digital });
      }

      /* ------------------------------------------------------------ readings */
      function drawHistory(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'LAST READINGS' });
        const r = { x: b.x + 58, y: b.y + 30, w: b.w - 72, h: b.h - 44 };
        const span = Math.max(0.006, humErrorMax() * 1.3, ...history.map((h) => Math.abs(h - vin) * 1.15));
        const ax = D.axes(g, r, { x: [0, 14], y: [vin - span, vin + span], ticksX: 14, ticksY: 2, tickLabels: false, crossY: vin - span });
        [vin - span, vin, vin + span].forEach((v) => D.label(g, v.toFixed(3), r.x - 5, ax.Y(v), { align: 'right', size: 10, mono: true, color: T.muted }));
        K.level(g, r.x, r.x + r.w, ax.Y(vin), T.analog, '', {});
        history.forEach((h, i) => D.dot(g, ax.X(i + 0.5), ax.Y(h), 4, T.digital));
      }

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const lw = Math.min(390, W * 0.38);
          const hh = 120;
          return { schem: { x: 4, y: 4, w: lw, h: H - 8 }, waves: { x: lw + 12, y: 4, w: W - lw - 16, h: H - hh - 16 }, hist: { x: lw + 12, y: H - hh - 4, w: W - lw - 16, h: hh } };
        }
        const sh = 390, hh = 120;
        return { schem: { x: 4, y: 4, w: W - 8, h: sh }, waves: { x: 4, y: sh + 12, w: W - 8, h: H - sh - hh - 24 }, hist: { x: 4, y: H - hh - 4, w: W - 8, h: hh } };
      }

      function narrate() {
        let s;
        if (phase === 'run-up') s = '**Run-up.** The integrator averages the input for exactly ' + N1 + ' clocks (' + ctx.fmt(t1, 's') + '). The ramp ends lower for a bigger input.' + (hum ? ' Hum makes it wobble, but only the average matters.' : '');
        else if (phase === 'run-down') s = '**Run-down.** The switch now feeds −1 V; the ramp climbs back at a fixed slope and the counter counts clocks until the comparator sees zero.';
        else {
          const e = (conv.reading - vin) * 1000;
          s = '**Done:** $N_2$ = ' + conv.n2 + ' counts, so the reading is **' + conv.reading.toFixed(3) + ' V**. ' +
            errText(e) +
            (hum ? (humErrorMax() < 0.0005 ? ' The run-up lasts a **whole number of ' + mains + ' Hz line cycles**, so the hum averages to zero.' : ' The run-up is **not** a whole number of ' + mains + ' Hz cycles, so part of a hum cycle is left over and the reading moves from conversion to conversion (worst case ±' + K.num(humErrorMax() * 1000, 2) + ' mV).') : '') +
            (drift ? ' R·C is ' + (drift > 0 ? '+' : '−') + Math.abs(drift) + ' % off, so both ramps are ' + (drift > 0 ? 'shallower' : 'steeper') + ' — by the same factor, so it cancels.' : '');
        }
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }
      function errText(e) {
        return Math.abs(e) < 1.0001 ? 'That is the input to within the 1 mV resolution.' : 'Error: ' + (e > 0 ? '+' : '−') + Math.abs(e).toFixed(0) + ' mV.';
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const Lo = layout();
        drawSchem(T, Lo.schem);
        drawWaves(T, Lo.waves);
        drawHistory(T, Lo.hist);
        roT.set(ctx.fmt(t1, 's'));
        roF.set(ctx.fmt(fclk(), 'Hz'));
        roN.set(String(conv.n2));
        roR.set(conv.reading.toFixed(3) + ' V');
        const e = (conv.reading - vin) * 1000;
        roE.set((e < -0.05 ? '−' : e > 0.05 ? '+' : '') + Math.abs(e).toFixed(1) + ' mV');
        roH.set(hum ? '±' + K.num(humErrorMax() * 1000, 2) + ' mV' : 'no hum');
        narrate();
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          if (phase === 'done') {
            wait += dt;
            if (wait > 1.4) fresh(false);
          } else {
            tNow += (dt * t1) / 1.2;
            if (phase === 'run-up' && tNow >= t1) phase = 'run-down';
            if (phase === 'run-down' && tNow >= t1 + conv.t2) {
              tNow = t1 + conv.t2;
              phase = 'done';
              wait = 0;
              finish(conv);
              ctx.emit(state());
            }
          }
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { history = []; fresh(false); } });
      const gI = ctx.group('Input and timing');
      const sV = ctx.slider({ group: gI, label: 'Input $V_{in}$', min: 0, max: 1.999, step: 0.001, value: vin, fmt: (v) => v.toFixed(3) + ' V', onInput: (v) => { vin = v; restart(); } });
      const selT = ctx.select({ group: gI, label: 'Run-up time $T_1$', options: [[1 / 60, '16.7 ms (one 60 Hz cycle)'], [0.02, '20 ms (one 50 Hz cycle)'], [0.1, '100 ms (both)'], [0.015, '15 ms']], value: t1, onChange: (v) => { t1 = Number(v); restart(); } });
      const sD = ctx.slider({ group: gI, label: 'R·C drift', min: -30, max: 30, step: 1, value: drift, fmt: (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' %', onInput: (v) => { drift = v; restart(); } });
      const gH = ctx.group('Power-line hum');
      const tH = ctx.toggle({ group: gH, label: 'Add hum', value: hum, onChange: (v) => { hum = v; restart(); } });
      const segM = ctx.segmented({ group: gH, label: 'Line frequency', options: [[60, '60 Hz'], [50, '50 Hz']], value: mains, onChange: (v) => { mains = Number(v); restart(); } });
      const sA = ctx.slider({ group: gH, label: 'Hum amplitude', min: 0, max: 0.5, step: 0.01, value: humAmp, fmt: (v) => K.num(v * 1000, 3) + ' mV', onInput: (v) => { humAmp = v; restart(); } });
      const roT = ctx.readout('Run-up $T_1$');
      const roF = ctx.readout('Clock');
      const roN = ctx.readout('Count $N_2$', { color: 'var(--c-digital)' });
      const roR = ctx.readout('Reading', { color: 'var(--c-digital)' });
      const roE = ctx.readout('Error');
      const roH = ctx.readout('Worst hum error');

      function restart() {
        history = [];
        fresh(true);
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        return {
          vin, vref: VREF, n1: N1, t1, fclk: fclk(), mains, hum, humAmp, drift, phase,
          n2: conv.n2, count: conv.n2, reading: conv.reading, error: conv.reading - vin, humErrorMax: humErrorMax(),
          spread: history.length ? Math.max(...history) - Math.min(...history) : 0, history: history.slice(),
        };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.vin != null) { vin = K.clamp(Number(p.vin), 0, 1.999); sV.set(vin); }
          if (p.t1 != null) { t1 = Number(p.t1); selT.input.value = String(t1); }
          if (p.mains != null) { mains = Number(p.mains) === 50 ? 50 : 60; segM.set(mains); }
          if (p.hum != null) { hum = !!p.hum; tH.input.checked = hum; }
          if (p.humAmp != null) { humAmp = K.clamp(Number(p.humAmp), 0, 0.5); sA.set(humAmp); }
          if (p.drift != null) { drift = K.clamp(Number(p.drift), -30, 30); sD.set(drift); }
          restart();
        },
        destroy() {},
      };
    },
  });
})();
