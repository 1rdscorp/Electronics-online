/* Data conversion — sim: flash-adc (interactive)
 * A chain of equal resistors makes one threshold per code step; one comparator per threshold compares the
 * input with it, all at once. The comparators that are high form a thermometer code; a priority encoder
 * turns "how many are high" into binary.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.convKit;

  EL.sim('flash-adc', {
    title: 'Flash ADC: all comparators at once',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'conversion',
    description: 'A resistor ladder sets a threshold for every code step and a comparator watches each one. Move the input and watch the thermometer code rise and the priority encoder turn it into binary — in a single step.',
    howto:
      '* Drag **$V_{in}$**. Every comparator whose threshold is below the input goes **high** (green), so the outputs fill up from the bottom like a thermometer.\n' +
      '* The **priority encoder** reports the highest comparator that is on, as a binary number.\n' +
      '* Switch between **2 and 3 bits** and count the comparators: $2^n - 1$. Turn on **Sweep** to ramp the input up and down.',
    defaults: { vin: 5.3, n: 3, vref: 8, sweep: false },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 560 ? 660 : w < 760 ? 640 : 440) });
      const g = c.g;
      const vref = Number(params.vref) || 8;
      let vin = K.clamp(Number(params.vin), 0, vref);
      let n = Number(params.n) === 2 ? 2 : 3;
      let sweep = !!params.sweep;
      let ph = Math.asin((2 * vin) / vref - 1);
      let lastNote = '';

      const m = () => 1 << n; // resistors
      const lsb = () => vref / m();
      const taps = () => Array.from({ length: m() - 1 }, (_, i) => (i + 1) * lsb()); // comparator k = i + 1
      const highs = () => taps().map((t) => vin >= t - 1e-12);
      const code = () => highs().filter(Boolean).length;
      /** Thermometer code as a string, top comparator first. */
      const thermo = () => highs().map((h) => (h ? '1' : '0')).reverse().join('');

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const lw = Math.min(520, W * 0.56);
          return { circ: { x: 4, y: 4, w: lw, h: H - 8 }, plot: { x: lw + 12, y: 4, w: W - lw - 16, h: H - 8 } };
        }
        const ch = W < 560 ? 420 : 400;
        return { circ: { x: 4, y: 4, w: W - 8, h: ch }, plot: { x: 4, y: ch + 12, w: W - 8, h: H - ch - 16 } };
      }

      function term(T, x, y) {
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = T.wire;
        g.lineWidth = 1.8;
        g.beginPath();
        g.arc(x, y, 3.8, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
      }

      function drawCircuit(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'THE CONVERTER' });
        const small = b.w < 420;
        const M = m();
        const xl = b.x + (small ? 50 : 66);
        const yTop = b.y + 58, yBot = b.y + b.h - 30;
        const L = (yBot - yTop) / M;
        const tapY = (k) => yBot - k * L; // k = 0 (ground) … M (V_ref)
        const cw = small ? 38 : 46, chh = Math.min(34, L * 0.86);
        const xb = xl + (small ? 34 : 44); // V_in bus
        const xc = xb + (small ? 16 : 22); // comparator inputs
        const xth = xc + cw + (small ? 12 : 18), tw = small ? 18 : 22; // thermometer boxes
        const xpe = xth + tw + (small ? 16 : 28), pw = small ? 62 : 84;
        const xo = xpe + pw + (small ? 22 : 34);
        const hs = highs();
        const k0 = code();
        // ladder (equal resistors: one LSB across each, top end first; the comparators draw no current)
        D.wire(g, [[xl, yTop - 16], [xl, tapY(M)]], { color: T.wire, v: vref });
        for (let k = 0; k < M; k++) D.resistor(g, xl, tapY(k + 1), xl, tapY(k), { len: Math.min(40, L * 0.56), v: lsb() });
        D.ground(g, xl, yBot + 8);
                term(T, xl, yTop - 16);
        D.label(g, 'V_{ref}', xl - 8, yTop - 24, { align: 'right', size: 11.5, bold: true, color: T.pos });
        D.label(g, K.v(vref, 0), xl - 8, yTop - 10, { align: 'right', size: 11, mono: true, color: T.muted });
        // V_in bus
        const kTop = M - 1;
        const busTop = yTop - 30;
        D.wire(g, [[xb, busTop], [xb, tapY(1) + chh / 4]], { color: T.analog, width: 2.5, v: vin });
        term(T, xb, busTop);
        D.label(g, 'V_{in} = ' + K.v(vin, 2), xb + 8, busTop - 2, { size: 11.5, bold: true, color: T.analog });
        // comparators
        for (let k = 1; k <= kTop; k++) {
          const yt = tapY(k);
          const cy = yt + chh / 4; // − input at the tap level
          const p = D.opamp(g, xc, cy, { w: cw, h: chh, supplies: false });
          // tap wire (crosses the bus without joining it)
          D.wire(g, [[xl, yt], [xb - 5, yt]], { color: T.wire, v: k * lsb() });
          D.wire(g, [[xb + 5, yt], p.inM], { color: T.wire, v: k * lsb() });
          g.save();
          g.strokeStyle = T.wire;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(xb, yt, 5, Math.PI, 0, false);
          g.stroke();
          g.restore();
          D.dot(g, xl, yt);
          D.wire(g, [[xb, p.inP[1]], p.inP], { color: T.analog, v: vin });
          D.dot(g, xb, p.inP[1], 3.2, T.analog);
          K.tag(g, K.num(k * lsb(), 3) + ' V', xl - 10, yt, { align: 'right', size: 10, mono: true, color: hs[k - 1] ? T.high : T.muted });
          // output → thermometer box → encoder
          const on = hs[k - 1];
          D.wire(g, [p.out, [xth, cy]], { color: on ? T.high : T.low, width: 2.5 });
          g.save();
          D.roundRect(g, xth, cy - 9, tw, 18, 4);
          g.fillStyle = on ? K.alpha(T.high, T.dark ? 0.3 : 0.2) : K.alpha(T.low, 0.15);
          g.fill();
          g.strokeStyle = on ? T.high : T.line;
          g.lineWidth = 1.4;
          g.stroke();
          g.restore();
          D.label(g, on ? '1' : '0', xth + tw / 2, cy + 1, { align: 'center', size: 11.5, mono: true, bold: true, color: on ? T.high : T.muted });
          D.wire(g, [[xth + tw, cy], [xpe, cy]], { color: on ? T.high : T.low, width: 2 });
          if (!small || k === kTop || k === 1) D.label(g, 'C' + k, xc + cw * 0.56, cy, { align: 'center', size: 9, color: T.muted });
        }
        // priority encoder
        const pTop = tapY(kTop) - 8, pBot = tapY(1) + chh / 2 + 4;
        K.block(g, xpe, pTop, pw, pBot - pTop, small ? 'priority\nencoder' : 'priority\nencoder', { size: small ? 10.5 : 12 });
        if (k0 > 0) {
          // mark the input that wins
          const wy = tapY(k0) + chh / 4;
          D.label(g, '◀', xpe + 9, wy + 1, { align: 'center', size: 10, color: T.high });
        }
        D.label(g, 'thermometer', xth + tw / 2, pTop - 14, { align: 'center', size: 10, color: T.muted });
        // binary outputs
        const bits = K.bits(k0, n);
        const by0 = (pTop + pBot) / 2 - (n * 26) / 2 + 4;
        bits.forEach((bt, j) => {
          const y = by0 + j * 26;
          D.wire(g, [[xpe + pw, y], [xo, y]], { color: bt ? T.high : T.low, width: 2.5 });
          g.save();
          D.roundRect(g, xo, y - 10, 22, 20, 4);
          g.fillStyle = bt ? K.alpha(T.high, T.dark ? 0.32 : 0.2) : K.alpha(T.low, 0.15);
          g.fill();
          g.strokeStyle = bt ? T.high : T.line;
          g.lineWidth = 1.6;
          g.stroke();
          g.restore();
          D.label(g, String(bt), xo + 11, y + 1, { align: 'center', size: 12.5, mono: true, bold: true, color: bt ? T.high : T.muted });
          D.label(g, 'b_{' + (n - 1 - j) + '}', xo + 28, y, { size: 11, color: T.muted });
        });
        K.tag(g, '= ' + k0, xo + 11, by0 + n * 26 + 6, { align: 'center', size: 12, bold: true, mono: true, color: T.digital });
      }

      function drawPlot(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'TRANSFER: OUTPUT CODE vs INPUT' });
        const M = m();
        const r = { x: b.x + 52, y: b.y + 34, w: b.w - 70, h: b.h - 76 };
        const ax = D.axes(g, r, { x: [0, vref], y: [0, M - 1], ticksX: M, ticksY: M - 1, tickLabels: false, crossX: 0 });
        for (let k = 0; k <= M; k++) D.label(g, K.num(k * lsb(), 2), ax.X(k * lsb()), r.y + r.h + 12, { align: 'center', size: 10, mono: true, color: T.muted });
        for (let k = 0; k < M; k++) D.label(g, K.bin(k, n), r.x - 6, ax.Y(k), { align: 'right', size: 10, mono: true, color: k === code() ? T.digital : T.muted });
        D.label(g, 'V_{in} (V)', r.x + r.w, r.y + r.h + 28, { align: 'right', size: 10.5, color: T.muted });
        // ideal line and staircase
        K.dashed(g, ax.X(lsb() / 2), ax.Y(0), ax.X(vref - lsb() / 2), ax.Y(M - 1), K.alpha(T.muted, 0.7), [4, 4], 1.2);
        g.save();
        g.strokeStyle = T.digital;
        g.lineWidth = 2.5;
        g.beginPath();
        for (let k = 0; k < M; k++) {
          const x1 = ax.X(k * lsb()), x2 = ax.X((k + 1) * lsb());
          if (k === 0) g.moveTo(x1, ax.Y(0));
          else g.lineTo(x1, ax.Y(k));
          g.lineTo(x2, ax.Y(k));
        }
        g.stroke();
        g.restore();
        // cursor
        const x = ax.X(vin), y = ax.Y(code());
        K.dashed(g, x, r.y, x, r.y + r.h, T.analog, [4, 3], 1.4);
        g.save();
        g.fillStyle = T.analog;
        g.beginPath();
        g.arc(x, y, 5, 0, Math.PI * 2);
        g.fill();
        g.restore();
        K.tag(g, K.bin(code(), n) + ' (' + code() + ')', x + (vin > vref * 0.7 ? -8 : 8), y - 14, { align: vin > vref * 0.7 ? 'right' : 'left', size: 11, bold: true, mono: true, color: T.digital });
        // how the comparator count grows
        if (r.w < 400) return;
        const tx = r.x + r.w - 4, ty = r.y + r.h - 8 - 4 * 13 - 15;
        D.label(g, 'comparators: 2ⁿ − 1', tx, ty, { align: 'right', size: 10.5, bold: true, color: T.muted });
        [[2, 3], [3, 7], [4, 15], [8, 255]].forEach(([nb, cnt], i) => D.label(g, nb + ' bits → ' + cnt, tx, ty + 15 + i * 13, { align: 'right', size: 10, mono: true, color: nb === n ? T.accent : T.muted }));
      }

      function narrate() {
        const k0 = code();
        const s = k0 === 0
          ? 'The input (' + K.v(vin, 2) + ') is below the lowest threshold, ' + K.v(lsb(), 2) + ', so **every comparator is low** and the output is ' + K.bin(0, n) + '.'
          : 'The input (' + K.v(vin, 2) + ') is above **' + k0 + ' of the ' + (m() - 1) + '** thresholds, so ' + (k0 === 1 ? 'comparator C1 is' : 'comparators C1 to C' + k0 + ' are') + ' high: thermometer code **' + thermo() + '**. The priority encoder reports the highest one on: **' + K.bin(k0, n) + '** = ' + k0 + '. All comparators decide **at the same moment**, so the only delay is one comparator plus the encoder — nanoseconds.';
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const Lo = layout();
        drawCircuit(T, Lo.circ);
        drawPlot(T, Lo.plot);
        roTh.set(thermo());
        roC.set(K.bin(code(), n) + ' = ' + code());
        roN.set(String(m() - 1));
        roL.set(K.v(lsb(), 3));
        narrate();
      }

      const loop = ctx.loop((dt) => {
        if (sweep && dt > 0) {
          ph += dt * 0.7;
          vin = (vref / 2) * (1 + Math.sin(ph));
          sV.set(vin);
          ctx.emit(state());
        }
        draw();
      }, { autoplay: false });
      const sV = ctx.slider({ label: 'Input $V_{in}$', min: 0, max: vref, step: 0.01, value: vin, fmt: (v) => K.v(v, 2), onInput: (v) => { vin = v; ph = Math.asin(K.clamp((2 * vin) / vref - 1, -1, 1)); changed(); } });
      const segN = ctx.segmented({ label: 'Bits', options: [[2, '2'], [3, '3']], value: n, onChange: (v) => { n = Number(v); changed(); } });
      const tS = ctx.toggle({ label: 'Sweep the input', value: sweep, onChange: (v) => { sweep = v; v ? loop.play() : loop.pause(); changed(); } });
      const roTh = ctx.readout('Thermometer code');
      const roC = ctx.readout('Binary output', { color: 'var(--c-digital)' });
      const roN = ctx.readout('Comparators');
      const roL = ctx.readout('1 LSB');
      if (sweep) setTimeout(() => loop.play(), 0);

      function changed() {
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        return { vin, vref, n, lsb: lsb(), comparators: m() - 1, thresholds: taps(), thermo: thermo(), high: code(), code: code(), bits: K.bin(code(), n), sweep };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.vin != null) { vin = K.clamp(Number(p.vin), 0, vref); sV.set(vin); }
          if (p.n != null) { n = Number(p.n) === 2 ? 2 : 3; segN.set(n); }
          if (p.sweep != null) { sweep = !!p.sweep; tS.input.checked = sweep; sweep ? loop.play() : loop.pause(); }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
