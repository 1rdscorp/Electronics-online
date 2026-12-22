/* Sim: display-multiplex (animation) — a 4-digit common-cathode seven-segment display driven by
 * multiplexing. The segment lines a–g are shared by all digits; one transistor per digit connects that
 * digit's common cathode to ground. The program enables one digit at a time and puts that digit's
 * pattern on the segment lines. Slowly, you see one digit at a time; fast enough, persistence of vision
 * blends them into a steady display at about 1/N of the brightness.
 * "What you see" is the true on/off signal passed through a first-order low-pass filter (τ = 40 ms)
 * standing in for the eye, then a square-root brightness response.
 * An inset draws one current path (segment a of the digit that is on) with kit parts and meter values:
 * MCU pin → R → LED → common cathode → NPN → ground; the other lit segments of that digit join at the
 * cathode node (a meter pin), so the transistor carries all of them.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const MK = EL.mcuKit;

  const N = 4;
  const VCC = 5, VF = 2.0, VCE = 0.1, VBE = 0.7, RB = 470; // base drive ≈ 9 mA: forced β of about 15–22 at the digit currents here
  const TAU = 0.04;
  const RS = [330, 220, 150, 100];
  const FMIN = 0.5, FMAX = 200;
  const f2s = (f) => Math.log(f / FMIN) / Math.log(FMAX / FMIN);
  const s2f = (s) => FMIN * Math.pow(FMAX / FMIN, s);
  const fmt = (v, u) => EL.util.fmt(v, u, { notation: 'engineering', digits: 3 });
  const okChar = (ch) => MK.SEG7[String(ch).toUpperCase()] != null;

  EL.sim('display-multiplex', {
    title: 'Multiplexing a four-digit display',
    kind: 'animation',
    category: 'digital',
    subcategory: 'combinational',
    description:
      'Four digits share the same seven segment lines; only one digit is switched on at any moment. Start slowly and watch the digits take turns, then speed the scan up until persistence of vision blends them into one steady, dimmer display.',
    howto:
      '* The animation starts at half a refresh per second and **speeds up by itself** (turn **Speed up** off to hold a rate, or drag the **Refresh** slider).\n' +
      '* The timing strip shows which digit is enabled. Each digit is on for $t_{digit} = 1/(N f)$, a duty cycle of 1/N.\n' +
      '* Around 20–30 Hz you see flicker; above about 60 Hz the digits look steady but each one is only on a quarter of the time, so it is dimmer. A **smaller resistor** raises the peak current to make up for it.\n' +
      '* The circuit inset follows segment a of whichever digit is on; probe it with the multimeter.',
    defaults: { digits: '2048', refresh: 0.5, auto: true, r: 150 },
    create(root, params, ctx) {
      let digits = String(params.digits || '2048').slice(0, 4).padEnd(4, ' ').split('');
      if (!digits.every(okChar)) digits = '2048'.split('');
      let f = Math.max(FMIN, Math.min(FMAX, Number(params.refresh) || 0.5));
      let auto = params.auto !== false;
      let R = RS.includes(Number(params.r)) ? Number(params.r) : 150;
      let phase = 0.3; // refresh cycles (fractional part → which digit), first frame: digit 1 on
      const eye = [0, 0, 0, 0];
      const say = K.narrator(ctx);

      const active = () => Math.floor((phase - Math.floor(phase)) * N) % N;
      const pattern = (k) => MK.SEG7[String(digits[k]).toUpperCase()] || '';
      const iPeak = () => (VCC - VF - VCE) / R;
      // on-time measure (in cycles) of digit k from phase 0 to x
      const onMeasure = (k, x) => Math.floor(x) / N + Math.max(0, Math.min(1 / N, x - Math.floor(x) - k / N));
      // start with the eye adapted to the first digit being lit
      eye[active()] = 1;

      /* ---------------------------------------------------------------- canvas, loop, controls */
      const heightFor = () => 568;
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      const loop = ctx.loop(frame);
      ctx.playbar(loop, {
        reset: () => {
          phase = 0;
          f = FMIN;
          eye.fill(0);
          refSl.set(f2s(f));
        },
        stepDt: 1 / 30,
      });
      const digField = MK.field(ctx, {
        label: 'Digits shown', value: digits.join('').trimEnd(), placeholder: '2048', maxlength: 4, width: 84,
        check: (s) => s.length > 0 && s.length <= 4 && s.split('').every(okChar),
        onCommit: (s) => {
          digits = s.slice(0, 4).padEnd(4, ' ').split('');
          changed();
        },
      });
      const refSl = ctx.slider({
        label: 'Refresh', min: 0, max: 1, step: 0.001, value: f2s(f), fmt: (v) => EL.util.sig(s2f(v), 3) + ' Hz',
        onInput: (v) => {
          f = s2f(v);
          auto = false;
          autoTg.input.checked = false;
          changed();
        },
      });
      const autoTg = ctx.toggle({ label: 'Speed up', value: auto, onChange: (v) => ((auto = v), changed()) });
      const rSel = ctx.select({ label: 'Segment resistor', options: RS.map((r) => [r, r + ' Ω']), value: R, onChange: (v) => ((R = Number(v)), changed()) });
      const roT = ctx.readout('On time per digit');
      const roPk = ctx.readout('Peak segment current');
      const roAvg = ctx.readout('Average current');
      function changed() {
        K.kick(loop);
        loop.redraw();
        emit();
      }

      function frame(dt) {
        if (dt > 0) {
          if (auto && f < 120) {
            f = Math.min(120, f * Math.pow(2, dt / 2)); // doubles every 2 s
            refSl.set(f2s(f));
          }
          const p0 = phase, p1 = phase + dt * f;
          const a = 1 - Math.exp(-dt / TAU);
          for (let k = 0; k < N; k++) {
            const on = (onMeasure(k, p1) - onMeasure(k, p0)) / (p1 - p0);
            eye[k] += (on - eye[k]) * a;
          }
          phase = p1;
          if (phase > 1e6) phase -= 1e6;
        }
        draw();
        const key = active() + '|' + Math.round(f * 10);
        if (key !== lastKey) {
          lastKey = key;
          emit();
        }
      }
      let lastKey = '';

      /* ---------------------------------------------------------------- drawing */
      function draw() {
        const t = ctx.theme();
        c.clear();
        const W = c.W;
        const k = active();
        const ip = iPeak();
        const ledCol = t.bad;
        // the display
        const dh = 96, dw = dh * 0.56 + dh * 0.08;
        const pad = 22;
        const panelW = N * dw + (N - 1) * 22 + pad * 2;
        const px = 12, py = 26;
        D.label(g, 'What you see', px, 12, { size: 11.5, bold: true, color: t.muted });
        K.panel(g, px, py, panelW, dh + 56, { r: 10, fill: t.dark ? '#05070d' : '#1b1f27', stroke: t.line });
        const gain = Math.min(1.4, ip / 0.02);
        for (let d = 0; d < N; d++) {
          const x = px + pad + d * (dw + 22), y = py + 14;
          const b = Math.min(1, Math.sqrt(Math.max(0, eye[d]) * gain));
          K.seg7(g, x, y, dh, pattern(d), { color: K.rgba(ledCol, 0.08 + 0.92 * b), glow: 16 * b, off: 'rgba(255,255,255,0.06)' });
          // digit enable indicator
          const on = d === k;
          const ly = py + dh + 36;
          g.save();
          g.fillStyle = on ? t.high : 'rgba(255,255,255,0.12)';
          D.roundRect(g, x + 2, ly - 6, dw - 16, 12, 6);
          g.fill();
          g.restore();
          D.label(g, 'D' + d, x + dw / 2 - 6, ly, { align: 'center', size: 10, bold: true, mono: true, color: on ? '#04120a' : 'rgba(255,255,255,0.65)' });
        }
        // what is really happening, at the side
        const ix = px + panelW + 20;
        if (W - ix > 200) {
          D.label(g, 'At this instant', ix, 12, { size: 11.5, bold: true, color: t.muted });
          for (let d = 0; d < N; d++) {
            const x = ix + d * 44, y = py + 10;
            K.seg7(g, x, y, 56, d === k ? pattern(d) : '', { color: ledCol, glow: 6 });
          }
          D.label(g, 'Only digit ' + k + ' is switched on.', ix, py + 84, { size: 11.5, bold: true, color: t.ink });
          D.label(g, 'Segment lines carry its pattern:', ix, py + 104, { size: 11, color: t.muted });
          D.label(g, 'a–g = ' + 'abcdefg'.split('').map((s) => (pattern(k).indexOf(s) >= 0 ? '1' : '0')).join(''), ix, py + 124, { size: 12, mono: true, bold: true, raw: true, color: t.ink });
        }
        drawTiming(t, W, py + dh + 70);
        drawInset(t, W, py + dh + 200);
        // readouts and narration
        const tdig = 1 / (N * f);
        roT.set(fmt(tdig, 's'));
        roPk.set(fmt(ip, 'A'));
        roAvg.set(fmt(ip / N, 'A'));
        let s;
        if (f < 4) s = 'At ' + EL.util.sig(f, 2) + (Math.abs(f - 1) < 0.01 ? ' refresh' : ' refreshes') + ' per second each digit stays on for ' + fmt(tdig, 's') + ' — you see them **take turns**: only one digit is ever lit, its pattern on the shared segment lines and its own transistor switched on.';
        else if (f < 50) s = 'At ' + EL.util.sig(f, 2) + ' Hz the digits blur together but the display **flickers** — the eye’s persistence (a few tens of milliseconds) is not long enough to hide a ' + fmt(1 / f, 's') + ' cycle.';
        else s = 'At ' + EL.util.sig(f, 3) + ' Hz the four digits look **steady**: persistence of vision averages them. Each segment is still lit only ' + Math.round(100 / N) + ' % of the time, so it looks about as bright as a steady ' + fmt(ip / N, 'A') + ', not ' + fmt(ip, 'A') + '.';
        say(s);
      }

      function drawTiming(t, W, y0) {
        const x0 = 56, x1 = W - 14;
        const pStart = Math.floor(phase) - 1, span = 2; // two refresh cycles
        const X = (p) => x0 + ((p - pStart) / span) * (x1 - x0);
        const rh = 17;
        D.label(g, 'Digit enables over two refresh cycles (' + fmt(2 / f, 's') + ')', 12, y0, { size: 11, bold: true, color: t.muted });
        for (let d = 0; d < N; d++) {
          const top = y0 + 12 + d * (rh + 4), bot = top + rh;
          D.label(g, 'D' + d, 12, (top + bot) / 2, { size: 10.5, bold: true, mono: true, color: t.ink });
          const ch = [];
          for (let p = pStart - 1; p <= pStart + span + 1; p++) {
            ch.push([p + d / N, 1], [p + (d + 1) / N, 0]);
          }
          ch.sort((a, b) => a[0] - b[0]);
          EL.memKit.logicRow(g, X, pStart, pStart + span, [[pStart, 0]].concat(ch), top, bot, t.high, { lw: 1.6 });
        }
        // cursor (only while it can be followed)
        if (f <= 10) {
          const xc = X(phase);
          g.save();
          g.strokeStyle = t.ink;
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(xc, y0 + 8);
          g.lineTo(xc, y0 + 12 + N * (rh + 4));
          g.stroke();
          g.restore();
        } else D.label(g, 'too fast to follow', x1, y0, { align: 'right', size: 10.5, color: t.muted });
        EL.regKit.bracket(g, X(pStart + 1), X(pStart + 1 + 1 / N), y0 + 12 + N * (rh + 4) + 15, 't_{digit} = ' + fmt(1 / (N * f), 's'), { color: t.high, size: 10.5 });
      }

      function drawInset(t, W, y0) {
        const k = active();
        const lit = pattern(k);
        const aOn = lit.indexOf('a') >= 0;
        const nLit = lit.length;
        const I = aOn ? (VCC - VF - VCE) / R : 0;
        const vce = nLit ? VCE : 0;
        const Iother = (nLit - (aOn ? 1 : 0)) * ((VCC - VF - VCE) / R);
        const Ic = I + Iother;
        const IB = (VCC - VBE) / RB;
        const Vpin = aOn ? VCC : 0;
        const Va = aOn ? VF + vce : 0;
        const ix = 12, iy = y0;
        D.label(g, 'One current path: segment a of the digit that is on (D' + k + ')', ix, iy, { size: 11, bold: true, color: t.muted });
        // MCU block
        const mx = ix, my = iy + 14, mw = 70, mh = 196;
        K.panel(g, mx, my, mw, mh, { r: 8, fill: K.rgba(t.panel, 0.95), stroke: t.ink, lw: 1.4 });
        D.label(g, 'MCU', mx + 10, my + 14, { size: 11.5, bold: true, color: t.ink });
        const ya = my + 40, yT = my + 132, yG = my + mh + 20;
        const pinA = [mx + mw, ya], pinD = [mx + mw, yT], pinG = [mx + 35, my + mh];
        D.label(g, 'a', mx + mw - 8, ya, { align: 'right', size: 11, bold: true, mono: true, color: aOn ? t.high : t.muted });
        D.label(g, 'D' + k, mx + mw - 8, yT, { align: 'right', size: 11, bold: true, mono: true, color: t.high });
        D.label(g, 'GND', mx + 35, my + mh - 10, { align: 'center', size: 9.5, bold: true, color: t.muted });
        const xR1 = mx + mw + 16, xR2 = xR1 + 70, xL = xR2 + 50;
        const s = 15;
        const xT = xL - 0.42 * s, yC = yT - s - 10;
        // segment path
        D.wire(g, [pinA, [xR1, ya]], { v: Vpin, color: aOn ? t.high : t.wire });
        D.resistor(g, xR1, ya, xR2, ya, { ohms: R, v: Vpin - Va, i: I, label: 'R', value: R + ' Ω' });
        D.wire(g, [[xR2, ya], [xL, ya]], { v: Va });
        D.diode(g, xL, ya, xL, ya + 52, { led: true, on: I > 0, onColor: t.bad, v: Va - vce, i: I });
        D.wire(g, [[xL, ya + 52], [xL, yC]], { v: vce });
        // the other lit segments of this digit join the common cathode
        const yJ = ya + 66;
        D.wire(g, [[xL, yJ], [xL + 54, yJ]], { v: vce, dash: [4, 3], color: t.muted });
        D.meterPin(g, xL + 54, yJ, { i: Iother, v: vce });
        D.label(g, '+ ' + Math.max(0, nLit - (aOn ? 1 : 0)) + ' other lit segment' + (nLit - (aOn ? 1 : 0) === 1 ? '' : 's'), xL + 58, yJ, { size: 10, color: t.muted });
        D.label(g, '(common cathode of D' + k + ')', xL + 58, yJ + 15, { size: 10, color: t.muted });
        // transistor
        const q = MK.npn(g, xT, yT, s, t, { on: true });
        D.meterPin(g, q.c[0], q.c[1], { i: -Ic, v: vce });
        D.meterPin(g, q.b[0], q.b[1], { i: -IB, v: VBE });
        D.meterPin(g, q.e[0], q.e[1], { i: Ic + IB, v: 0 });
        // base drive
        const xB1 = mx + mw + 16, xB2 = xB1 + 56;
        D.wire(g, [pinD, [xB1, yT]], { v: VCC, color: t.high });
        D.resistor(g, xB1, yT, xB2, yT, { ohms: RB, v: VCC - VBE, i: IB, len: 48, label: 'R_B', value: RB + ' Ω' });
        D.wire(g, [[xB2, yT], q.b], { v: VBE });
        // ground return
        D.wire(g, [q.e, [q.e[0], yG]], { v: 0 });
        D.wire(g, [pinG, [pinG[0], yG], [q.e[0], yG]], { v: 0 });
        D.ground(g, q.e[0] + 30, yG);
        D.wire(g, [[q.e[0], yG], [q.e[0] + 30, yG]], { v: 0 });
        D.meterPin(g, pinA[0], pinA[1], { i: I, v: Vpin });
        D.meterPin(g, pinD[0], pinD[1], { i: IB, v: VCC });
        D.meterPin(g, pinG[0], pinG[1], { i: -(Ic + IB), v: 0 });
        // numbers at the side
        const nx = Math.max(xL + 190, W * 0.55);
        if (W - nx > 200) {
          const rows = [
            ['refresh f', EL.util.sig(f, 3) + ' Hz'],
            ['on time per digit 1/(N f)', fmt(1 / (N * f), 's')],
            ['duty 1/N', Math.round(100 / N) + ' %'],
            ['peak segment current', fmt((VCC - VF - VCE) / R, 'A')],
            ['average per segment', fmt((VCC - VF - VCE) / R / N, 'A')],
            ['digit transistor (all 7 lit)', fmt((7 * (VCC - VF - VCE)) / R, 'A')],
          ];
          K.panel(g, nx, iy + 14, W - 12 - nx, rows.length * 26 + 14, { r: 8, fill: K.rgba(t.panel, 0.6), dash: [4, 3] });
          rows.forEach(([a, b], i) => {
            D.label(g, a, nx + 10, iy + 34 + i * 26, { size: 10.5, color: t.muted });
            D.label(g, b, W - 22, iy + 34 + i * 26, { align: 'right', size: 12, bold: true, mono: true, color: t.ink });
          });
        }
      }

      /* ---------------------------------------------------------------- state */
      function state() {
        const ip = iPeak();
        return {
          digits: digits.join(''), refresh: f, auto, r: R, active: active(),
          tDigit: 1 / (N * f), duty: 100 / N, ipeak: ip, iavg: ip / N,
          brightness: eye.map((b) => Math.round(b * 100) / 100), flicker: f < 50,
        };
      }
      const emit = () => ctx.emit(state());
      emit();

      return {
        state,
        set(p) {
          if (!p) return;
          if (p.digits != null && String(p.digits).length <= 4 && String(p.digits).split('').every(okChar)) {
            digits = String(p.digits).padEnd(4, ' ').split('');
            digField.set(String(p.digits));
          }
          if (p.refresh != null) {
            f = Math.max(FMIN, Math.min(FMAX, Number(p.refresh)));
            auto = false;
            autoTg.input.checked = false;
            refSl.set(f2s(f));
          }
          if (p.auto != null) {
            auto = !!p.auto;
            autoTg.input.checked = auto;
          }
          if (p.r != null && RS.includes(Number(p.r))) {
            R = Number(p.r);
            rSel.input.value = String(R);
          }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
