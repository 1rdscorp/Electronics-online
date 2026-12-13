/* Instrumentation, log and special amplifiers — sim: log-amp-explorer (interactive)
 * An inverting op-amp with a PN junction in the feedback path (log amp) or at the input (antilog amp).
 * The junction follows I = I_S·e^(V/V_T), with I_S and V_T both depending on temperature, so the
 * plot shows the straight line on a logarithmic axis, the fixed step per decade, and the drift.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.diffKit;
  const AK2 = EL.ac2Kit;

  const KQ = 8.617e-5; // Boltzmann constant / electron charge, V/K
  const IS25 = 1e-14, EG = 1.12, T25 = 298.15;
  const VSAT = 13.5;
  const RS = [10000, 100000];
  const LOG0 = -3, LOG1 = 1; // log mode: V_in from 1 mV to 10 V
  const A0 = 0.3, A1 = 0.7; // antilog mode: V_in from 0.30 V to 0.70 V

  /** Saturation current at temperature tC (°C): roughly doubles every 5 °C near room temperature. */
  const isAt = (tC) => {
    const T = tC + 273.15;
    return IS25 * Math.pow(T / T25, 3) * Math.exp((EG / KQ) * (1 / T25 - 1 / T));
  };
  const vtAt = (tC) => KQ * (tC + 273.15);

  EL.sim('log-amp-explorer', {
    title: 'Log and antilog amplifiers',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'Put a diode junction in an op-amp’s feedback path and the output becomes the logarithm of the input: every tenfold step in input moves the output by the same 60 mV or so. Swap the parts for an antilog amp, and watch the temperature drift.',
    howto:
      '* **Log amp:** the input current $V_{in}/R$ is forced through the junction, so $V_{out} = -V_T\\ln\\frac{V_{in}}{RI_S}$.\n' +
      '* On the logarithmic input axis the curve is a straight line: each **decade** of input adds the same step, $2.303\\,V_T \\approx 59$ mV at 25 °C.\n' +
      '* Change the **temperature**: $V_T$ grows and $I_S$ grows much faster, so the whole line shifts — a real design compensates for this.\n' +
      '* **Antilog amp:** the junction moves to the input. Now each 59 mV added at the input multiplies the output by ten.',
    defaults: { mode: 'log', vin: 0.1, R: 10000, temp: 25 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w >= 720 ? K.clamp(w * 0.4, 320, 380) : 196 + K.clamp(w * 0.8, 270, 300)) });
      const g = c.g;
      let mode = params.mode === 'antilog' ? 'antilog' : 'log';
      let R = RS[K.nearestIndex(RS, Number(params.R) || 10000)];
      let temp = K.clamp(Math.round((Number(params.temp) || 25) / 5) * 5, 0, 85);
      let p = posFor(mode, Number(params.vin) || (mode === 'log' ? 0.1 : 0.5));
      let res = null;
      let lastNote = '';

      function posFor(m, v) {
        if (m === 'log') return K.clamp(Math.round(((Math.log10(Math.max(1e-3, v)) - LOG0) / (LOG1 - LOG0)) * 100), 0, 100);
        return K.clamp(Math.round(((v - A0) / (A1 - A0)) * 100), 0, 100);
      }
      const vinAt = (m, pp) => (m === 'log' ? Math.pow(10, LOG0 + ((LOG1 - LOG0) * pp) / 100) : A0 + ((A1 - A0) * pp) / 100);
      /** Output for input v at temperature tC (clipped at the rails). */
      function out(m, v, tC) {
        const IS = isAt(tC), VT = vtAt(tC);
        const o = m === 'log' ? -VT * Math.log(v / (R * IS)) : -R * IS * Math.exp(v / VT);
        return K.clamp(o, -VSAT, VSAT);
      }

      function compute() {
        const vin = vinAt(mode, p);
        const VT = vtAt(temp), IS = isAt(temp);
        const vout = out(mode, vin, temp);
        const ref = out(mode, vin, 25);
        const perDec = VT * Math.LN10;
        res = { vin, vout, VT, IS, perDec, ref, drift: vout - ref, iin: mode === 'log' ? vin / R : -vout / R, sat: vout <= -VSAT + 1e-9 };
        ctx.emit(state());
      }
      function state() {
        return { mode, vin: res.vin, vout: res.vout, R, temp, VT: res.VT, IS: res.IS, perDecade: res.perDec, vout25: res.ref, drift: res.drift, iin: res.iin, saturated: res.sat };
      }

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 720) {
          const sw = Math.round(W * 0.4);
          return { sch: { x: 6, y: 6, w: sw - 8, h: H - 12 }, pl: { x: sw + 4, y: 6, w: W - sw - 10, h: H - 12 } };
        }
        const sh = 190;
        return { sch: { x: 4, y: 4, w: W - 8, h: sh - 6 }, pl: { x: 4, y: sh + 2, w: W - 8, h: H - sh - 6 } };
      }

      function drawSchematic(T, s) {
        K.panel(g, s.x, s.y, s.w, s.h, { title: mode === 'log' ? 'LOG AMPLIFIER' : 'ANTILOG AMPLIFIER' });
        const ow = 66, oh = 62;
        const ox = s.x + s.w * 0.5, oy = s.y + s.h * (s.h < 260 ? 0.5 : 0.6);
        const pins = D.opamp(g, ox, oy, { w: ow, h: oh, supplies: false });
        const xN = ox - 18, xIn = s.x + 18, xOut = pins.out[0] + 16;
        const yTop = Math.max(s.y + 52, oy - oh / 2 - 30);
        // + input to ground
        D.wire(g, [pins.inP, [ox - 18, pins.inP[1]], [ox - 18, pins.inP[1] + 16]]);
        D.ground(g, ox - 18, pins.inP[1] + 22);
        // − node
        // multimeter values: the − input is a virtual ground; the input current flows through both parts
        const I = res.iin;
        D.wire(g, [pins.inM, [xN, pins.inM[1]], [xN, yTop]], { v: 0 });
        D.dot(g, xN, pins.inM[1], 3);
        // input element from the source terminal to the − node
        const xa = xIn + 14;
        D.wire(g, [[xa, pins.inM[1]], [xa + 6, pins.inM[1]]], { v: res.vin });
        if (mode === 'log') D.resistor(g, xa + 6, pins.inM[1], xN, pins.inM[1], { len: Math.min(40, (xN - xa) * 0.55), ohms: R, v: res.vin, i: I });
        else D.diode(g, xa + 6, pins.inM[1], xN, pins.inM[1], { len: 26, color: T.analog, v: res.vin, i: I });
        D.dot(g, xa, pins.inM[1], 3.5);
        K.tag(g, 'V_{in}', xa, pins.inM[1] + 18, { align: 'center', size: 11, bold: true, color: T.trace1 });
        K.tag(g, mode === 'log' ? 'R ' + K.ohm(R) : 'junction', (xa + xN) / 2 + 3, pins.inM[1] - 15, { align: 'center', size: 10.5, bold: true, color: mode === 'log' ? T.ink : T.analog });
        // feedback element from the − node to the output
        D.wire(g, [[xN, yTop], [xN + 8, yTop]], { v: 0 });
        if (mode === 'log') D.diode(g, xN + 8, yTop, xOut - 8, yTop, { len: 26, color: T.analog, v: -res.vout, i: I });
        else D.resistor(g, xN + 8, yTop, xOut - 8, yTop, { len: Math.min(40, (xOut - xN) * 0.45), ohms: R, v: -res.vout, i: I });
        D.wire(g, [[xOut - 8, yTop], [xOut, yTop], [xOut, pins.out[1]]], { v: res.vout });
        D.wire(g, [pins.out, [xOut + 14, pins.out[1]]], { v: res.vout });
        D.dot(g, xOut, pins.out[1], 3);
        K.tag(g, mode === 'log' ? 'junction' : 'R ' + K.ohm(R), (xN + xOut) / 2, yTop - 15, { align: 'center', size: 10.5, bold: true, color: mode === 'log' ? T.analog : T.ink });
        K.tag(g, 'V_{out}', xOut + 14, pins.out[1] + 18, { align: 'right', size: 11, bold: true, color: T.trace2 });
        // current arrow
        D.arrow(g, (xa + xN) / 2 - 12, pins.inM[1] + 14, (xa + xN) / 2 + 12, pins.inM[1] + 14, { color: T.accent, width: 1.8, head: 6 });
        // values
        const vtxt = (v) => (Math.abs(v) < 1 ? (v < 0 ? '−' : '') + (Math.abs(v) * 1000).toFixed(Math.abs(v) < 0.01 ? 2 : 1) + ' mV' : (v < 0 ? '−' : '') + Math.abs(v).toFixed(3) + ' V');
        const mw = Math.min(118, s.w * 0.36);
        D.lcd(g, s.x + 10, s.y + s.h - 40, mw, 30, vtxt(res.vin), { size: 13 });
        D.lcd(g, s.x + s.w - mw - 10, s.y + s.h - 40, mw, 30, res.sat ? 'SAT' : vtxt(res.vout), { size: 13 });
        K.tag(g, 'I = ' + K.fmt(res.iin, 'A'), s.x + s.w / 2, s.y + s.h - 24, { align: 'center', size: 10, mono: true, color: T.accent });
      }

      function drawPlot(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: mode === 'log' ? 'OUTPUT AGAINST INPUT · LOG INPUT AXIS' : 'OUTPUT AGAINST INPUT · LOG OUTPUT AXIS' });
        const r = { x: b.x + 54, y: b.y + 44, w: b.w - 72, h: b.h - 44 - 34 };
        const t25 = temp !== 25;
        if (mode === 'log') {
          const ax = AK2.logAxes(g, r, { fmin: 1e-3, fmax: 10, y: [-0.8, 0], ticksY: 4, labelsX: false, fmtY: (v) => (v === 0 ? '0' : K.sig(v, 2)), yLabel: 'V_{out} (V)', xLabel: 'V_{in}' });
          for (let e = LOG0; e <= LOG1; e++) D.label(g, K.fmt(Math.pow(10, e), 'V'), ax.X(Math.pow(10, e)), r.y + r.h + 12, { align: 'center', size: 10, mono: true, color: T.muted });
          const curve = (tC, col, dash, w) => {
            g.save();
            g.strokeStyle = col;
            g.lineWidth = w;
            if (dash) g.setLineDash([6, 4]);
            g.beginPath();
            for (let i = 0; i <= 80; i++) {
              const v = Math.pow(10, LOG0 + ((LOG1 - LOG0) * i) / 80);
              const x = ax.X(v), y = ax.Y(out('log', v, tC));
              i ? g.lineTo(x, y) : g.moveTo(x, y);
            }
            g.stroke();
            g.restore();
          };
          if (t25) curve(25, K.alpha(T.muted, 0.9), true, 1.6);
          curve(temp, T.accent, false, 2.6);
          // one-decade step
          const v0 = res.vin <= 1 ? res.vin : res.vin / 10, v1 = v0 * 10;
          const x0 = ax.X(v0), x1 = ax.X(v1), y0 = ax.Y(out('log', v0, temp)), y1 = ax.Y(out('log', v1, temp));
          g.save();
          g.strokeStyle = T.warn;
          g.lineWidth = 1.6;
          g.setLineDash([4, 3]);
          g.beginPath();
          g.moveTo(x0, y0);
          g.lineTo(x1, y0);
          g.lineTo(x1, y1);
          g.stroke();
          g.restore();
          K.tag(g, '×10 →', (x0 + x1) / 2, y0 - 9, { align: 'center', size: 10, bold: true, color: T.warn });
          const edge = x1 > r.x + r.w - 70;
          K.tag(g, '−' + (res.perDec * 1000).toFixed(1) + ' mV', edge ? x1 - 4 : x1 + 6, edge ? y1 + 18 : (y0 + y1) / 2 + 4, { size: 10.5, bold: true, color: T.warn, align: edge ? 'right' : 'left' });
          // operating point
          const px = ax.X(res.vin), py = ax.Y(res.vout);
          D.dot(g, px, py, 5, T.trace2);
          if (t25) D.label(g, temp + ' °C (dashed: 25 °C)', r.x + 6, r.y + r.h - 10, { size: 10, color: T.muted });
        } else {
          // −V_out on a log axis from 10 µV to 100 V against a linear V_in
          const l0 = -5, l1 = 2;
          const X = (v) => r.x + ((v - A0) / (A1 - A0)) * r.w;
          const Y = (v) => r.y + r.h - ((Math.log10(Math.max(1e-12, v)) - l0) / (l1 - l0)) * r.h;
          g.save();
          g.lineWidth = 1;
          for (let e = l0; e <= l1; e++) {
            const y = Math.round(Y(Math.pow(10, e))) + 0.5;
            g.strokeStyle = T.line;
            g.beginPath();
            g.moveTo(r.x, y);
            g.lineTo(r.x + r.w, y);
            g.stroke();
            if (e % (r.h < 200 ? 2 : 1) === 0 || e === l1) D.label(g, K.fmt(Math.pow(10, e), 'V'), r.x - 5, y, { align: 'right', size: 10, mono: true, color: T.muted });
          }
          for (let k = 0; k <= 4; k++) {
            const v = A0 + ((A1 - A0) * k) / 4, x = Math.round(X(v)) + 0.5;
            g.strokeStyle = K.alpha(T.line, 0.7);
            g.beginPath();
            g.moveTo(x, r.y);
            g.lineTo(x, r.y + r.h);
            g.stroke();
            D.label(g, v.toFixed(1) + ' V', x, r.y + r.h + 12, { align: 'center', size: 10, mono: true, color: T.muted });
          }
          g.strokeStyle = T.muted;
          g.lineWidth = 1.3;
          g.strokeRect(Math.round(r.x) + 0.5, Math.round(r.y) + 0.5, Math.round(r.w), Math.round(r.h));
          // rail
          g.strokeStyle = K.alpha(T.bad, 0.8);
          g.setLineDash([5, 4]);
          g.beginPath();
          g.moveTo(r.x, Y(VSAT));
          g.lineTo(r.x + r.w, Y(VSAT));
          g.stroke();
          g.setLineDash([]);
          g.restore();
          D.label(g, 'output saturates', r.x + 6, Y(VSAT) - 8, { size: 10, color: T.bad });
          D.label(g, '−V_{out}', r.x, r.y - 9, { size: 11, bold: true, color: T.muted });
          D.label(g, 'V_{in}', r.x + r.w, r.y - 9, { align: 'right', size: 10.5, color: T.muted });
          const curve = (tC, col, dash, w) => {
            g.save();
            g.beginPath();
            g.rect(r.x, r.y, r.w, r.h);
            g.clip();
            g.strokeStyle = col;
            g.lineWidth = w;
            if (dash) g.setLineDash([6, 4]);
            g.beginPath();
            for (let i = 0; i <= 120; i++) {
              const v = A0 + ((A1 - A0) * i) / 120;
              const x = X(v), y = Y(-out('antilog', v, tC));
              i ? g.lineTo(x, y) : g.moveTo(x, y);
            }
            g.stroke();
            g.restore();
          };
          if (t25) curve(25, K.alpha(T.muted, 0.9), true, 1.6);
          curve(temp, T.accent, false, 2.6);
          // one-decade step: +V_T·ln10 at the input multiplies the output by 10
          let v0 = res.vin, v1 = v0 + res.perDec;
          if (v1 > A1 || -out('antilog', v1, temp) >= VSAT * 0.99) { v1 = v0; v0 = v1 - res.perDec; }
          const o0 = -out('antilog', v0, temp), o1 = -out('antilog', v1, temp);
          if (o1 < VSAT * 0.99 && v0 >= A0) {
            g.save();
            g.strokeStyle = T.warn;
            g.lineWidth = 1.6;
            g.setLineDash([4, 3]);
            g.beginPath();
            g.moveTo(X(v0), Y(o0));
            g.lineTo(X(v1), Y(o0));
            g.lineTo(X(v1), Y(o1));
            g.stroke();
            g.restore();
            K.tag(g, '+' + (res.perDec * 1000).toFixed(1) + ' mV', (X(v0) + X(v1)) / 2, Y(o0) + 14, { align: 'center', size: 10.5, bold: true, color: T.warn });
            K.tag(g, '×10', X(v1) + 6, (Y(o0) + Y(o1)) / 2 + 4, { size: 10.5, bold: true, color: T.warn });
          }
          D.dot(g, X(res.vin), Y(-res.vout), 5, T.trace2);
          if (t25) D.label(g, temp + ' °C (dashed: 25 °C)', r.x + r.w - 6, r.y + r.h - 10, { align: 'right', size: 10, color: T.muted });
        }
      }

      function narrate() {
        let note;
        const step = (res.perDec * 1000).toFixed(1) + ' mV';
        if (mode === 'log') {
          note = '**Log amp.** ' + K.fmt(res.vin, 'V') + ' drives ' + K.fmt(res.iin, 'A') + ' through $R$ into the junction, which needs only ' + K.fmt(-res.vout, 'V') + ' to carry it. Each tenfold rise in input adds just ' + step + ' to the output: four decades of input fit into about a quarter of a volt.';
          if (temp !== 25) note += ' At ' + temp + ' °C the same input gives ' + K.fmt(res.vout, 'V') + ' instead of ' + K.fmt(res.ref, 'V') + ' — a drift of ' + K.fmt(res.drift, 'V') + ' that a practical log amp must cancel.';
        } else {
          note = res.sat
            ? '**Antilog amp, saturated.** The junction current $I_S e^{V_{in}/V_T}$ grows so fast that ' + K.ohm(R) + ' would need more than the supply. Lower the input.'
            : '**Antilog amp.** The junction now sets the input current: $I = I_S e^{V_{in}/V_T}$ = ' + K.fmt(res.iin, 'A') + ', and $R$ turns it into ' + K.fmt(res.vout, 'V') + '. Every ' + step + ' more at the input multiplies the output by ten.';
          if (temp !== 25 && !res.sat) note += ' Temperature matters even more here: at ' + temp + ' °C the output is ' + K.sig(res.vout / res.ref, 3) + ' times its 25 °C value.';
        }
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
      }

      const roVT = ctx.readout('$V_T = kT/q$');
      const roIS = ctx.readout('Junction $I_S$');
      const roDec = ctx.readout('Step per decade $2.303\\,V_T$', { color: 'var(--c-warn)' });
      const roOut = ctx.readout('$V_{out}$', { color: 'var(--c-trace2)' });
      const loop = ctx.loop(() => {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        drawSchematic(T, L.sch);
        drawPlot(T, L.pl);
        roVT.set(K.fmt(res.VT, 'V', 4));
        roIS.set(K.fmt(res.IS, 'A', 2));
        roDec.set((res.perDec * 1000).toFixed(1) + ' mV');
        roOut.set(res.sat ? 'saturated' : K.fmt(res.vout, 'V', 4));
        narrate();
      }, { autoplay: false });

      const upd = () => { compute(); loop.redraw(); };
      const segM = ctx.segmented({ label: 'Circuit', options: [['log', 'Log amp'], ['antilog', 'Antilog amp']], value: mode, onChange: (v) => {
        mode = v === 'antilog' ? 'antilog' : 'log';
        p = posFor(mode, mode === 'log' ? 0.1 : 0.5);
        sV.set(p);
        upd();
      } });
      const sV = ctx.slider({ label: 'Input voltage $V_{in}$', min: 0, max: 100, step: 1, value: p, fmt: (pp) => K.fmt(vinAt(mode, pp), 'V', 3), onInput: (pp) => { p = pp; upd(); } });
      const segR = ctx.segmented({ label: 'Resistor $R$', options: RS.map((v) => [String(v), K.ohm(v)]), value: String(R), onChange: (v) => { R = Number(v); upd(); } });
      const sT = ctx.slider({ label: 'Temperature', min: 0, max: 85, step: 5, value: temp, fmt: (v) => v + ' °C', onInput: (v) => { temp = v; upd(); } });

      compute();
      return {
        state,
        set(q) {
          if (q.mode) { mode = q.mode === 'antilog' ? 'antilog' : 'log'; segM.set(mode); if (q.vin == null) p = posFor(mode, mode === 'log' ? 0.1 : 0.5); }
          if (q.vin != null) p = posFor(mode, Number(q.vin));
          sV.set(p);
          if (q.R != null) { R = RS[K.nearestIndex(RS, Number(q.R))]; segR.set(String(R)); }
          if (q.temp != null) { temp = K.clamp(Math.round(Number(q.temp) / 5) * 5, 0, 85); sT.set(temp); }
          upd();
        },
        destroy() {},
      };
    },
  });
})();
