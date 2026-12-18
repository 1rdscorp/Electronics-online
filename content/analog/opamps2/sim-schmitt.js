/* Op-amp circuits — sim: schmitt-trigger-scope (lab bench)
 * A plain comparator, an inverting Schmitt trigger and a non-inverting Schmitt trigger, driven either by a
 * slow noisy sine (shown on a scope with the thresholds drawn on the input trace) or by a DC knob (for
 * measuring the trip points). A transfer-curve panel traces Vout against Vin as the input sweeps up and
 * down, so the hysteresis loop appears. Optional back-to-back Zeners limit the output to about ±5.4 V.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.oa2Kit;
  const U = EL.util;
  const TAU = Math.PI * 2;
  const F0 = 100; // input frequency, Hz
  const SPAN = 2 / F0; // two cycles on the screen
  const NS = 4000; // samples per sweep
  const SWEEP_S = 3.2; // real seconds per sweep at 1× speed
  const RS = K.eseries(1000, 1000000, 'E12');
  const VZ = 4.7; // Zener voltage of the optional limiter
  const VLIM = VZ + 0.7;
  const NAMES = { comp: 'Comparator (no feedback)', inv: 'Inverting Schmitt trigger', non: 'Non-inverting Schmitt trigger' };

  EL.sim('schmitt-trigger-scope', {
    title: 'Comparator and Schmitt trigger bench',
    kind: 'bench',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'Feed a slow, noisy sine into a plain comparator and watch the output chatter at every crossing; add positive feedback and the Schmitt trigger’s two thresholds give clean edges. A transfer-curve panel traces the hysteresis loop, and a DC knob lets you measure the trip points.',
    howto:
      '* **Circuit:** a plain comparator switches whenever the input crosses $V_{ref}$, so noise near the crossing makes it **chatter**. The Schmitt triggers feed part of the output back to the + input, which creates two thresholds: the upper and lower trip points (UTP and LTP).\n' +
      '* The scope shows the input (yellow) with the thresholds as dashed lines, and the output (cyan). The panel at the top right plots $V_{out}$ against $V_{in}$ as the sweep runs: the Schmitt trigger traces a loop.\n' +
      '* Choose **Input: DC knob** to measure the trip points like on a real bench: raise $V_{in}$ slowly until the output switches, then lower it until it switches back. The readout keeps the input voltage at the last switch.\n' +
      '* **Zener limiter** clamps the output to about ±5.4 V; the thresholds shrink with it, because the feedback now comes from a smaller output.',
    defaults: { circuit: 'comp', R1: 10000, R2: 47000, Vref: 0, input: 'sine', amp: 5, noise: 0.4, limit: 'rails', Vin: -5, zoom: false },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 760 ? (w < 460 ? 790 : 760) : Math.max(560, Math.min(640, w * 0.46))) });
      const g = c.g;
      let circuit = NAMES[params.circuit] ? params.circuit : 'comp';
      let R1 = Number(params.R1), R2 = Number(params.R2);
      let Vref = Number(params.Vref) || 0;
      let input = params.input === 'dc' ? 'dc' : 'sine';
      let amp = Number(params.amp), noiseAmp = Number(params.noise);
      let limit = params.limit === 'zener' ? 'zener' : 'rails';
      let Vin = Number(params.Vin);
      let zoom = !!params.zoom;
      let seed = 7;
      let sweepT = 0; // 0..1 position of the cursor in the sweep
      let sweep = null; // computed samples of the current sweep
      let prev = null; // the previous sweep, still on the screen to the right of the cursor
      let outState = 1; // +1 output high, −1 low (DC mode)
      let tripUp = null, tripDown = null, lastTrip = null;
      let hist = [];
      let realT = 0;
      let lastNote = '';

      /* ------------------------------------------------------------ model */
      const levels = () => (limit === 'zener' ? { hi: VLIM, lo: -VLIM } : { hi: K.VSAT, lo: -K.VSAT });
      /** Thresholds. 'rise' is the input level that switches the output when the input goes up, 'fall' when it goes down. */
      function thresholds() {
        const { hi, lo } = levels();
        if (circuit === 'comp') return { rise: Vref, fall: Vref, UTP: Vref, LTP: Vref, beta: 0 };
        if (circuit === 'inv') {
          const b = R1 / (R1 + R2);
          const base = Vref * (1 - b);
          // inverting: output high while the input is low; rising past UTP sends it low
          return { rise: base + hi * b, fall: base + lo * b, UTP: base + hi * b, LTP: base + lo * b, beta: b };
        }
        const k = R1 / R2;
        const base = Vref * (1 + k);
        // non-inverting: output low while the input is low; rising past UTP sends it high
        return { rise: base - lo * k, fall: base - hi * k, UTP: base - lo * k, LTP: base - hi * k, beta: R1 / (R1 + R2) };
      }
      const inverting = () => circuit === 'inv';
      /** Next output state (+1 high / −1 low) for input v given the present state. */
      function next(state, v) {
        const th = thresholds();
        const outHighWhenAbove = !inverting();
        // in the "input above" state the switching level is the falling one, and vice versa
        const above = outHighWhenAbove ? state > 0 : state < 0;
        if (above) return v < th.fall ? -state : state;
        return v > th.rise ? -state : state;
      }
      function computeSweep() {
        const nz = K.noise(seed, 50 * F0, 180 * F0, 13);
        const vin = (t) => amp * Math.sin(TAU * F0 * t) + noiseAmp * nz(t);
        const lv = levels();
        // settle the state over one cycle before the screen starts
        let st = inverting() ? 1 : -1;
        for (let i = 0; i < NS / 2; i++) st = next(st, vin(-SPAN / 2 + (i / NS) * SPAN));
        const t = new Float64Array(NS + 1), vi = new Float64Array(NS + 1), vo = new Float64Array(NS + 1);
        let edges2 = 0;
        const eIdx = [];
        for (let i = 0; i <= NS; i++) {
          t[i] = (i / NS) * SPAN;
          vi[i] = vin(t[i]);
          const ns = next(st, vi[i]);
          if (ns !== st) {
            eIdx.push(i);
            if (i > NS / 2) edges2++;
          }
          st = ns;
          vo[i] = st > 0 ? lv.hi : lv.lo;
        }
        // the busiest burst of edges (the zoomed view centers on it)
        let best = null;
        for (let k = 0; k < eIdx.length; ) {
          let j = k;
          while (j + 1 < eIdx.length && eIdx[j + 1] - eIdx[j] < NS / 40) j++;
          const c = { n: j - k + 1, mid: (eIdx[k] + eIdx[j]) / 2 };
          if (c.mid > NS * 0.04 && c.mid < NS * 0.96 && (!best || c.n > best.n)) best = c;
          k = j + 1;
        }
        // first upward crossing of the clean sine through the middle of the thresholds (for the zoomed view)
        const th = thresholds();
        const mid = (th.rise + th.fall) / 2;
        let tc = Math.asin(K.clamp(mid / Math.max(1e-9, amp), -1, 1)) / (TAU * F0);
        if (tc < 0) tc += 1 / F0;
        if (best) tc = (best.mid / NS) * SPAN;
        return { t, vi, vo, edges: edges2, tc, reach: amp + 0.0 >= Math.max(Math.abs(th.rise), Math.abs(th.fall)) };
      }
      function rebuild() {
        sweep = computeSweep();
        prev = null;
      }

      /** DC mode: move the input from its old value to v in small steps, recording where the output switches. */
      function moveVin(v) {
        const from = Vin;
        const n = Math.max(1, Math.ceil(Math.abs(v - from) / 0.002));
        for (let i = 1; i <= n; i++) {
          const x = from + ((v - from) * i) / n;
          const ns = next(outState, x);
          if (ns !== outState) {
            const at = Math.round(x * 100) / 100;
            if (x > from) tripUp = at;
            else tripDown = at;
            lastTrip = { at, to: ns };
            outState = ns;
          }
        }
        Vin = v;
      }
      /** After a change of circuit or values, put the DC-mode output where the circuit would settle. */
      function resettle() {
        const th = thresholds();
        if (Vin > Math.max(th.rise, th.fall)) outState = inverting() ? -1 : 1;
        else if (Vin < Math.min(th.rise, th.fall)) outState = inverting() ? 1 : -1;
        tripUp = tripDown = lastTrip = null;
      }
      const voutDC = () => (outState > 0 ? levels().hi : levels().lo);

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const th = Math.round(H * 0.47);
          const sw = Math.round(W * 0.44);
          return { wide: true, fs: 13, sch: { x: 6, y: 6, w: sw - 10, h: th - 6 }, tc: { x: sw, y: 6, w: W - sw - 6, h: th - 6 }, sc: { x: 6, y: th + 6, w: W - 12, h: H - th - 12 } };
        }
        const sh = 250, th = 250;
        return { wide: false, fs: W < 420 ? 11.5 : 12, sch: { x: 4, y: 4, w: W - 8, h: sh - 6 }, tc: { x: 4, y: sh + 2, w: W - 8, h: th - 6 }, sc: { x: 4, y: sh + th, w: W - 8, h: H - sh - th - 4 } };
      }

      /* ------------------------------------------------------------ schematic */
      function drawSchematic(T, b, fs) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: NAMES[circuit].toUpperCase() });
        const narrow = b.w < 470;
        const tw = Math.min(90, b.w * 0.2), th = tw * 0.95;
        const flip = circuit !== 'inv'; // + on top for the comparator and the non-inverting trigger
        const ox = b.x + b.w * (narrow ? 0.44 : 0.44);
        const oy = b.y + b.h * 0.52;
        const pins = D.opamp(g, ox, oy, { w: tw, h: th, flip, vcc: 15 });
        const yTop = Math.min(pins.inP[1], pins.inM[1]), yBot = Math.max(pins.inP[1], pins.inM[1]);
        const xs = b.x + (narrow ? 26 : 34);
        const yG = b.y + b.h - 22;
        const zen = limit === 'zener';
        const xz = pins.out[0] + (zen ? (narrow ? 44 : 56) : 22);
        const xOutT = b.x + b.w - 14;
        const fb = circuit !== 'comp';
        // the present values (at the scope cursor, or the DC knob), for the multimeter
        const n = Math.round(sweepT * NS);
        const vin = input === 'dc' ? Vin : sweep.vi[n];
        const vout = input === 'dc' ? voutDC() : sweep.vo[n];
        const vop = zen ? (vout > 0 ? K.VSAT : -K.VSAT) : vout; // the op-amp's own output, before R_o
        const iIn = circuit === 'non' ? (vin - vout) / (R1 + R2) : 0; // input → R1 → + node → R2 → output
        const iR1 = circuit === 'inv' ? (vout - Vref) / (R1 + R2) : 0; // output → R2 → + node → R1 → V_ref
        const vPlus = circuit === 'non' ? vin - iIn * R1 : Vref + iR1 * R1;
        D.meterWire(g, [pins.vPos, [pins.vPos[0], pins.vPos[1] + 2]], { v: K.VCC });
        D.meterWire(g, [pins.vNeg, [pins.vNeg[0], pins.vNeg[1] - 2]], { v: -K.VCC });
        // output (through Ro and the Zeners when limited)
        if (zen) {
          D.wire(g, [pins.out, [pins.out[0] + 6, oy]], { v: vop });
          D.resistor(g, pins.out[0] + 6, oy, xz, oy, { len: Math.min(30, xz - pins.out[0] - 12), color: T.muted, v: vop - vout });
          D.label(g, 'R_o', (pins.out[0] + xz) / 2 + 3, oy - 14, { align: 'center', size: fs - 3, color: T.muted });
          const zy1 = oy + 18, zy2 = Math.min(yG - 22, oy + 58);
          // the inverting trigger takes its feedback wire down from xz, so there the Zener pair hangs a little further right
          const xzz = xz + (circuit === 'inv' ? (narrow ? 30 : 40) : 0);
          D.wire(g, [[xzz, oy], [xzz, zy1]], { v: vout });
          const zm = (zy1 + zy2) / 2;
          const vMid = vout > 0 ? VLIM - VZ : -VZ; // the joined anodes: one Zener conducts forwards, the other breaks down
          D.diode(g, xzz, zm, xzz, zy1, { len: 18, zener: true, color: T.field, v: vMid - vout });
          D.diode(g, xzz, zm, xzz, zy2, { len: 18, zener: true, color: T.field, v: vMid });
          D.wire(g, [[xzz, zy2], [xzz, yG - 8]]);
          D.ground(g, xzz, yG);
          D.label(g, '±' + VLIM.toFixed(1) + ' V', xzz + 17, zm, { size: fs - 3, mono: true, color: T.field });
          if (xzz !== xz) D.dot(g, xzz, oy, 3);
        }
        D.wire(g, [[zen ? xz : pins.out[0], oy], [xOutT - 4, oy]], { v: vout });
        K.terminal(g, xOutT, oy, T.accent);
        D.label(g, 'V_{out}', xOutT, oy - 16, { align: 'right', size: fs - 0.5, bold: true });
        D.dot(g, xz, oy, 3);

        // input source (AC symbol when it is the sine, a DC source for the knob)
        const yIn = circuit === 'inv' ? pins.inM[1] : pins.inP[1];
        const ySrcTop = yIn + 10, ySrcBot = Math.min(yG - 10, yIn + 54);
        if (input === 'sine') D.acSource(g, xs, ySrcTop + 2, xs, ySrcBot, { r: 14, v: vin, i: -iIn });
        else D.battery(g, xs, ySrcTop + 2, xs, ySrcBot, { flip: Vin < 0, v: vin, i: -iIn });
        D.wire(g, [[xs, yIn], [xs, ySrcTop + 2]], { v: vin });
        D.wire(g, [[xs, ySrcBot], [xs, yG - 8]]);
        D.ground(g, xs, yG);
        D.label(g, 'V_{in}', xs + 20, (ySrcTop + ySrcBot) / 2 - 6, { size: fs - 1, bold: true, color: T.ink });
        // the inverting trigger has R1 and its labels just right of the source, so its note goes above the input wire
        const subTxt = input === 'sine' ? (narrow ? 'noisy sine' : 'sine + noise') : K.volts(Vin);
        if (circuit === 'inv') D.label(g, subTxt, xs + 10, yIn - 8, { size: fs - 3, mono: true, color: T.muted });
        else D.label(g, subTxt, xs + 20, (ySrcTop + ySrcBot) / 2 + 9, { size: fs - 3, mono: true, color: T.muted });

        // reference source on the other input (or at the bottom of R1 for the inverting trigger)
        const drawRef = (x, yFrom) => {
          if (Math.abs(Vref) < 0.001) {
            D.wire(g, [[x, yFrom], [x, yG - 8]]);
            D.ground(g, x, yG);
            D.label(g, 'V_{ref} = 0', x + 9, yG - 16, { size: fs - 3, mono: true, color: T.muted });
            return;
          }
          const yb = Math.min(yG - 26, yFrom + 32);
          D.wire(g, [[x, yFrom], [x, yb - 9]], { v: Vref });
          // the + plate is the first point: on top for a positive reference, at the bottom for a negative one
          D.battery(g, x, Vref > 0 ? yb - 9 : yb + 9, x, Vref > 0 ? yb + 9 : yb - 9, { v: Math.abs(Vref), i: Vref > 0 ? iR1 : -iR1 });
          D.wire(g, [[x, yb + 9], [x, yG - 8]]);
          D.ground(g, x, yG);
          D.label(g, 'V_{ref}', x + 18, yb - 5, { size: fs - 2, bold: true, color: T.warn });
          D.label(g, K.volts(Vref), x + 18, yb + 10, { size: fs - 3, mono: true, color: T.warn });
        };

        const rl = Math.min(46, (ox - xs) * 0.35);
        if (circuit === 'comp') {
          D.wire(g, [[xs, yIn], [ox, yIn]], { v: vin });
          const xr = ox - (narrow ? 34 : 44);
          D.wire(g, [[ox, pins.inM[1]], [xr, pins.inM[1]]], { v: Vref });
          drawRef(xr, pins.inM[1]);
        } else if (circuit === 'non') {
          // input → R1 → + node; R2 from the + node over the top to the output; − to Vref
          const xn = ox - (narrow ? 18 : 22);
          const yT = yTop - (narrow ? 38 : 44);
          D.wire(g, [[xs, yIn], [xn, yIn], [ox, yIn]]);
          D.wire(g, [[xn, yIn], [xn, yT], [xz, yT], [xz, oy]]);
          const r1x = (xs + xn) / 2 + 4;
          K.knock(g, r1x, yIn, rl + 6, 20);
          D.resistor(g, r1x - rl / 2, yIn, r1x + rl / 2, yIn, { len: rl, color: T.analog, ohms: R1, v: iIn * R1, i: iIn });
          D.label(g, 'R_1 ' + U.ohm(R1), r1x, yIn - 16, { align: 'center', size: fs - 2, bold: true, color: T.analog });
          const r2x = (xn + xz) / 2;
          const r2l = Math.min(52, xz - xn - 20);
          K.knock(g, r2x, yT, r2l + 6, 20);
          D.resistor(g, r2x - r2l / 2, yT, r2x + r2l / 2, yT, { len: r2l, color: T.accent, ohms: R2, v: iIn * R2, i: iIn });
          D.label(g, 'R_2 ' + U.ohm(R2), r2x, yT - 16, { align: 'center', size: fs - 2, bold: true, color: T.accent });
          D.dot(g, xn, yIn, 3.2);
          const xr = ox - (narrow ? 40 : 52);
          D.wire(g, [[ox, pins.inM[1]], [xr, pins.inM[1]]], { v: Vref });
          drawRef(xr, pins.inM[1]);
        } else {
          // inverting: input to −; + node fed back from the output through R2 (along the bottom), R1 to Vref
          D.wire(g, [[xs, yIn], [ox, yIn]], { v: vin });
          const xn = ox - (narrow ? 20 : 24);
          const yB = yBot + (narrow ? 42 : 50); // clear of the op-amp's −15 V label
          D.wire(g, [[ox, pins.inP[1]], [xn, pins.inP[1]], [xn, yB], [xz, yB], [xz, oy]]);
          const r2x = (xn + xz) / 2 + 4;
          const r2l = Math.min(52, xz - xn - 24);
          K.knock(g, r2x, yB, r2l + 6, 20);
          D.resistor(g, r2x - r2l / 2, yB, r2x + r2l / 2, yB, { len: r2l, color: T.accent, ohms: R2, v: vPlus - vout, i: -iR1 });
          D.label(g, 'R_2 ' + U.ohm(R2), r2x, yB + 17, { align: 'center', size: fs - 2, bold: true, color: T.accent });
          // R1 hangs from a point just left of the + node down to the reference
          const xr = xn - (narrow ? 30 : 36);
          const yr0 = pins.inP[1], yr1 = Math.min(yG - 40, yr0 + 50);
          D.wire(g, [[xn, yr0], [xr, yr0], [xr, yr1]]);
          const r1m = (yr0 + yr1) / 2 + 3, r1l = Math.min(34, yr1 - yr0 - 10);
          K.knock(g, xr, r1m, 20, r1l + 6);
          D.resistor(g, xr, r1m - r1l / 2, xr, r1m + r1l / 2, { len: r1l, color: T.analog, ohms: R1, v: vPlus - Vref, i: iR1 });
          D.label(g, 'R_1', xr - 13, r1m - 7, { align: 'right', size: fs - 2, bold: true, color: T.analog });
          D.label(g, U.ohm(R1), xr - 13, r1m + 8, { align: 'right', size: fs - 3, mono: true, color: T.analog });
          D.dot(g, xn, yr0, 3.2);
          drawRef(xr, yr1);
        }
        if (fb) K.tag(g, 'positive feedback → + input', b.x + b.w - 10, b.y + 13, { align: 'right', size: fs - 3, bold: true, color: T.accent });
        return pins;
      }

      /* ------------------------------------------------------------ transfer curve */
      function xRange() {
        const th = thresholds();
        const need = Math.max(Math.abs(th.rise), Math.abs(th.fall), input === 'dc' ? Math.abs(Vin) : amp + noiseAmp, 1) * 1.12;
        return [2, 5, 10, 15, 20, 30].find((v) => v >= need) || 30;
      }
      function drawTransfer(T, b, fs, cur) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'TRANSFER CURVE: V_{out} AGAINST V_{in}' });
        const r = { x: b.x + 44, y: b.y + 44, w: b.w - 60, h: b.h - 76 };
        const xr = xRange();
        const lv = levels();
        const ax = D.axes(g, r, { x: [-xr, xr], y: [-15, 15], ticksX: 4, ticksY: 6, fmtY: (v) => K.num(v, 2), fmtX: (v) => K.num(v, 2) });
        D.label(g, 'V_{in} (V)', r.x + r.w, r.y + r.h + 24, { align: 'right', size: fs - 2, color: T.muted });
        D.label(g, 'V_{out} (V)', r.x - 38, r.y - 12, { size: fs - 2, color: T.muted });
        const th = thresholds();
        const inv = inverting();
        const hiCol = T.accent;
        // shaded hysteresis band
        if (circuit !== 'comp') {
          g.save();
          g.fillStyle = K.alpha(T.warn, 0.12);
          g.fillRect(ax.X(Math.min(th.UTP, th.LTP)), r.y, Math.abs(ax.X(th.UTP) - ax.X(th.LTP)), r.h);
          g.restore();
        }
        // the ideal loop
        g.save();
        g.strokeStyle = K.alpha(hiCol, 0.85);
        g.lineWidth = 2.4;
        g.beginPath();
        const yH = ax.Y(lv.hi), yL = ax.Y(lv.lo);
        if (inv) {
          g.moveTo(r.x, yH); g.lineTo(ax.X(th.UTP), yH); g.lineTo(ax.X(th.UTP), yL);
          g.moveTo(r.x + r.w, yL); g.lineTo(ax.X(th.LTP), yL); g.lineTo(ax.X(th.LTP), yH);
        } else {
          g.moveTo(r.x, yL); g.lineTo(ax.X(th.UTP), yL); g.lineTo(ax.X(th.UTP), yH);
          g.moveTo(r.x + r.w, yH); g.lineTo(ax.X(th.LTP), yH); g.lineTo(ax.X(th.LTP), yL);
        }
        g.stroke();
        g.restore();
        // keep the tags between the two output levels, which sit closer together with Zener limiting
        const dTag = Math.min(30, (Math.abs(yL - yH) / 2) * 0.55);
        if (circuit !== 'comp') {
          // direction arrows on the vertical jumps
          const ym = (yH + yL) / 2;
          D.arrow(g, ax.X(th.UTP), inv ? ym - 12 : ym + 12, ax.X(th.UTP), inv ? ym + 12 : ym - 12, { color: hiCol, width: 2, head: 8 });
          D.arrow(g, ax.X(th.LTP), inv ? ym + 12 : ym - 12, ax.X(th.LTP), inv ? ym - 12 : ym + 12, { color: hiCol, width: 2, head: 8 });
          const left = th.LTP < th.UTP;
          K.tag(g, 'UTP ' + K.volts(th.UTP), ax.X(th.UTP) + (left ? 6 : -6), ym + dTag, { align: left ? 'left' : 'right', size: fs - 3, bold: true, mono: true, color: T.warn });
          K.tag(g, 'LTP ' + K.volts(th.LTP), ax.X(th.LTP) + (left ? -6 : 6), ym - dTag, { align: left ? 'right' : 'left', size: fs - 3, bold: true, mono: true, color: T.field });
        } else K.tag(g, 'V_{ref} ' + K.volts(Vref), ax.X(Vref) + 6, (yH + yL) / 2 + dTag, { size: fs - 3, bold: true, mono: true, color: T.warn });
        // the trail of the present sweep and the operating point
        g.save();
        g.beginPath();
        g.rect(r.x, r.y, r.w, r.h);
        g.clip();
        if (input === 'sine' && sweep) {
          const n = Math.round(cur * NS);
          g.strokeStyle = K.alpha(T.analog, 0.55);
          g.lineWidth = 1.2;
          g.beginPath();
          for (let i = Math.max(0, n - 700); i <= n; i++) {
            const x = ax.X(sweep.vi[i]), y = ax.Y(sweep.vo[i]);
            i === Math.max(0, n - 700) ? g.moveTo(x, y) : g.lineTo(x, y);
          }
          g.stroke();
          g.restore();
          D.dot(g, ax.X(sweep.vi[n]), ax.Y(sweep.vo[n]), 5.5, T.analog);
        } else {
          g.restore();
          D.dot(g, ax.X(K.clamp(Vin, -xr, xr)), ax.Y(voutDC()), 6, T.analog);
        }
      }

      /* ------------------------------------------------------------ scope */
      function drawScope(T, b, fs, cur) {
        const th = thresholds();
        const r = { x: b.x, y: b.y + 18, w: b.w, h: b.h - 18 };
        if (input === 'dc') {
          const span = 8;
          const vd = K.vdiv(Math.max(Math.abs(Vin), Math.abs(th.rise), Math.abs(th.fall), 1), 3.6);
          D.label(g, 'STRIP CHART — last 8 s · CH1 V_{in} ' + K.vdivLabel(vd) + ' · CH2 V_{out} 5 V/div', r.x, b.y + 7, { size: fs - 2.5, bold: true, color: T.muted });
          const pts = (k) => hist.map((h) => [(h[0] - (realT - span)) / span, h[k]]);
          K.scope(g, r, {
            divX: 8, divY: 8,
            hLines: circuit === 'comp' ? [{ v: Vref, vdiv: vd, color: T.warn, label: 'V_{ref}' }] : [{ v: th.UTP, vdiv: vd, color: T.warn, label: 'UTP' }, { v: th.LTP, vdiv: vd, color: T.field, label: 'LTP' }],
            traces: [
              { pts: pts(1), vdiv: vd, color: T.trace1, width: 2, label: 'CH1 IN' },
              { pts: pts(2), vdiv: 5, color: T.trace2, width: 2.4, label: 'CH2 OUT' },
            ],
          });
          return;
        }
        let vd = K.vdiv(amp + noiseAmp, 3.6);
        let off = 0; // zoomed view: center the screen on the switching levels
        let i0 = 0, i1 = NS, until = Math.round(cur * NS);
        let tdiv = SPAN / 10;
        if (zoom) {
          const tc = sweep.tc;
          const w = SPAN / 20; // 1 ms window
          const mid = (th.rise + th.fall) / 2;
          vd = K.vdiv(Math.min(amp, TAU * F0 * amp * w * 0.5) + noiseAmp + Math.abs(th.rise - th.fall) / 2, 3.6);
          off = -mid / vd;
          i0 = Math.max(0, Math.floor(((tc - w / 2) / SPAN) * NS));
          i1 = Math.min(NS, i0 + Math.round((w / SPAN) * NS));
          until = NS;
          tdiv = w / 10;
        }
        const n = i1 - i0;
        const pts = (arr) => {
          const out = [];
          for (let i = i0; i <= Math.min(i1, until); i++) out.push([(i - i0) / n, arr[i]]);
          return out;
        };
        const tl = (tdiv >= 1e-3 ? K.num(tdiv * 1e3, 3) + ' ms' : K.num(tdiv * 1e6, 3) + ' µs') + '/div';
        K.fit(g, (zoom ? 'SCOPE (zoom on the busiest crossing) — ' : 'SCOPE — ') + tl + ' · CH1 V_{in} ' + K.vdivLabel(vd) + (zoom && Math.abs(off) > 0.01 ? ', centered on ' + K.volts((th.rise + th.fall) / 2) : '') + ' · CH2 V_{out} 5 V/div', r.x, b.y + 7, r.w, { size: fs - 2.5, bold: true, color: T.muted });
        // the old sweep stays on the screen ahead of the cursor until the new one overwrites it
        const old = (arr) => {
          const out = [];
          if (zoom || !prev) return out;
          for (let i = Math.max(i0, until + 6); i <= i1; i++) out.push([(i - i0) / n, arr[i]]);
          return out;
        };
        K.scope(g, r, {
          divX: 10, divY: 8,
          hLines: circuit === 'comp' ? [{ v: Vref, vdiv: vd, offsetDiv: off, color: T.warn, label: 'V_{ref}' }] : [{ v: th.UTP, vdiv: vd, offsetDiv: off, color: T.warn, label: 'UTP' }, { v: th.LTP, vdiv: vd, offsetDiv: off, color: T.field, label: 'LTP' }],
          traces: [
            { pts: prev ? old(prev.vi) : [], vdiv: vd, color: K.alpha(T.trace1, 0.55), width: 1.4, noGlow: true },
            { pts: prev ? old(prev.vo) : [], vdiv: 5, color: K.alpha(T.trace2, 0.55), width: 2, noGlow: true },
            { pts: pts(sweep.vi), vdiv: vd, offsetDiv: off, color: T.trace1, width: 1.6, label: 'CH1 IN' },
            { pts: pts(sweep.vo), vdiv: 5, color: T.trace2, width: 2.2, label: 'CH2 OUT' },
          ],
          cursorX: zoom ? null : cur,
        });
        // count of output edges, bottom right
        const e = sweep.edges;
        D.label(g, e + ' output edge' + (e === 1 ? '' : 's') + ' per cycle', r.x + r.w - 8, r.y + 12, { align: 'right', size: fs - 2, bold: true, mono: true, color: e > 2 ? T.bad : T.good, bg: K.alpha(T.scopeBg, 0.85), pad: 3 });
      }

      function narrate() {
        const th = thresholds();
        let m;
        const hyst = th.UTP - th.LTP;
        if (input === 'dc') {
          if (circuit === 'comp') m = 'Turn the knob through ' + K.volts(Vref) + ': the output flips at the same level in both directions. A plain comparator has a single threshold.';
          else m = 'Raise $V_{in}$ slowly until the output switches, then lower it until it switches back. The two switching levels differ by the hysteresis, ' + K.eng(Math.abs(hyst), 'V') + '. ' + (lastTrip ? 'Last switch: at ' + K.volts(lastTrip.at) + ', output went ' + (lastTrip.to > 0 ? 'high' : 'low') + '.' : 'No switch yet.');
        } else if (sweep && !sweep.reach && circuit !== 'comp') m = '**The output never switches**: the input peaks (' + K.volts(amp, 1) + ') do not reach the trip points. A Schmitt trigger needs an input that swings past both thresholds.';
        else if (circuit === 'comp') m = noiseAmp < 0.02 ? 'With a clean input the comparator switches exactly twice per cycle, as the sine crosses $V_{ref}$.' : sweep.edges > 2 ? '**Chatter.** Near each crossing the noise carries the input back and forth across $V_{ref}$ several times, and the comparator obeys every one: ' + sweep.edges + ' edges per cycle instead of 2. Switch on **Zoom** to see a burst.' : 'This cycle happened to cross $V_{ref}$ cleanly, but with this much noise the next crossing may chatter. Watch a few sweeps, or raise the noise.';
        else if (sweep.edges > 2) m = 'The hysteresis (' + K.eng(hyst, 'V') + ') is smaller than the noise (' + K.eng(2 * noiseAmp, 'V') + ' peak-to-peak), so the input can still cross back over the other threshold: the chatter is reduced but not gone. Make the hysteresis wider than the noise.';
        else m = '**Clean edges.** Once the output switches, positive feedback moves the threshold to the other trip point, ' + K.eng(hyst, 'V') + ' away. The noise (' + K.eng(2 * noiseAmp, 'V') + ' p-p) is smaller than that gap, so it cannot drag the input back across: exactly two edges per cycle.';
        if (m !== lastNote) {
          lastNote = m;
          ctx.note(m);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        if (!sweep) rebuild();
        drawSchematic(T, L.sch, L.fs);
        drawTransfer(T, L.tc, L.fs, sweepT);
        drawScope(T, L.sc, L.fs, sweepT);
        narrate();
        const th = thresholds();
        roU.set(K.volts(th.UTP, 3));
        roL.set(K.volts(th.LTP, 3));
        roH.set(K.eng(th.UTP - th.LTP, 'V'));
        if (input === 'dc') {
          roE.label('Output / last switch');
          roE.set((outState > 0 ? 'high' : 'low') + (lastTrip ? ' · at ' + K.volts(lastTrip.at) : ''));
        } else {
          roE.label('Output edges per cycle');
          roE.set(String(sweep.edges));
        }
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          realT += dt;
          if (input === 'sine') {
            sweepT += dt / SWEEP_S;
            if (sweepT >= 1) {
              sweepT = 0;
              seed = (seed * 7919 + 13) % 100000;
              prev = sweep;
              rebuild();
              emit();
            }
          } else {
            hist.push([realT, Vin, voutDC()]);
            while (hist.length && hist[0][0] < realT - 8.2) hist.shift();
          }
        }
        draw();
      });

      /* ------------------------------------------------------------ controls */
      ctx.playbar(loop, { reset: () => { sweepT = 0; hist = []; } });
      const segC = ctx.segmented({ label: 'Circuit', options: [['comp', 'Comparator'], ['inv', 'Inverting Schmitt'], ['non', 'Non-inverting Schmitt']], value: circuit, onChange: (v) => { circuit = v; resettle(); changed(); } });
      const segI = ctx.segmented({ label: 'Input', options: [['sine', 'Noisy sine'], ['dc', 'DC knob']], value: input, onChange: (v) => { input = v; changed(); } });
      const gIn = ctx.group('Input signal');
      const sAmp = ctx.slider({ label: 'Sine amplitude', min: 0.5, max: 10, step: 0.1, value: amp, group: gIn, fmt: (v) => v.toFixed(1) + ' V', onInput: (v) => { amp = v; changed(); } });
      const sNoise = ctx.slider({ label: 'Noise (peak)', min: 0, max: 2, step: 0.05, value: noiseAmp, group: gIn, fmt: (v) => v.toFixed(2) + ' V', onInput: (v) => { noiseAmp = v; changed(); } });
      const sVin = ctx.slider({ label: 'DC input $V_{in}$', min: -10, max: 10, step: 0.05, value: Vin, group: gIn, fmt: (v) => K.volts(v), onInput: (v) => { moveVin(v); changed(); } });
      const tZoom = ctx.toggle({ label: 'Zoom on the crossing (1 ms)', value: zoom, group: gIn, onChange: (v) => { zoom = v; changed(); } });
      const gC = ctx.group('Thresholds');
      const sR1 = K.listSlider(ctx, { label: '$R_1$', list: RS, value: R1, fmt: U.ohm, group: gC, onInput: (v) => { R1 = v; resettle(); changed(); } });
      const sR2 = K.listSlider(ctx, { label: '$R_2$ (feedback)', list: RS, value: R2, fmt: U.ohm, group: gC, onInput: (v) => { R2 = v; resettle(); changed(); } });
      const sRef = ctx.slider({ label: 'Reference $V_{ref}$', min: -5, max: 5, step: 0.05, value: Vref, group: gC, fmt: (v) => K.volts(v), onInput: (v) => { Vref = v; resettle(); changed(); } });
      const segL = ctx.segmented({ label: 'Output', group: gC, options: [['rails', 'Rails (±13.5 V)'], ['zener', 'Zener-limited']], value: limit, onChange: (v) => { limit = v; resettle(); changed(); } });
      const roU = ctx.readout('Upper trip point UTP', { color: 'var(--c-warn)' });
      const roL = ctx.readout('Lower trip point LTP', { color: 'var(--c-field)' });
      const roH = ctx.readout('Hysteresis UTP − LTP');
      const roE = ctx.readout('Output edges per cycle');

      function sync() {
        const fb = circuit !== 'comp';
        sR1.style.display = fb ? '' : 'none';
        sR2.style.display = fb ? '' : 'none';
        sAmp.style.display = input === 'sine' ? '' : 'none';
        sNoise.style.display = input === 'sine' ? '' : 'none';
        tZoom.style.display = input === 'sine' ? '' : 'none';
        sVin.style.display = input === 'dc' ? '' : 'none';
      }
      function changed() {
        sync();
        rebuild();
        lastNote = '';
        if (!loop.running) loop.redraw();
        emit();
      }
      function emit() {
        ctx.emit(state());
      }
      sync();
      resettle();
      // at start-up the DC-mode output rests where an input coming up from below would leave it
      outState = inverting() ? 1 : -1;

      function state() {
        const th = thresholds();
        const lv = levels();
        if (!sweep) rebuild();
        const voutNow = input === 'dc' ? voutDC() : sweep.vo[Math.round(sweepT * NS)];
        return {
          circuit, R1, R2, Vref, limit, input, amp, noise: noiseAmp, zoom, Vin,
          Vhi: lv.hi, Vlo: lv.lo, Vsat: lv.hi, UTP: th.UTP, LTP: th.LTP, hyst: th.UTP - th.LTP, center: (th.UTP + th.LTP) / 2, beta: th.beta,
          Vout: voutNow, outHigh: voutNow > 0,
          tripUp, tripDown, edgesPerCycle: sweep.edges, chatter: sweep.edges > 2, reaches: sweep.reach,
        };
      }
      return {
        state,
        set(p) {
          if (p.circuit && NAMES[p.circuit]) { circuit = p.circuit; segC.set(circuit); resettle(); }
          if (p.limit) { limit = p.limit === 'zener' ? 'zener' : 'rails'; segL.set(limit); resettle(); }
          if (p.R1 != null) { R1 = sR1.setValue(Number(p.R1)); resettle(); }
          if (p.R2 != null) { R2 = sR2.setValue(Number(p.R2)); resettle(); }
          if (p.Vref != null) { Vref = Number(p.Vref); sRef.set(Vref); resettle(); }
          if (p.input) { input = p.input === 'dc' ? 'dc' : 'sine'; segI.set(input); }
          if (p.amp != null) { amp = Number(p.amp); sAmp.set(amp); }
          if (p.noise != null) { noiseAmp = Number(p.noise); sNoise.set(noiseAmp); }
          if (p.zoom != null) { zoom = !!p.zoom; tZoom.input.checked = zoom; }
          // a list of DC levels is visited in turn, as if the knob were turned through each one
          if (p.Vin != null) [].concat(p.Vin).forEach((v) => { moveVin(Number(v)); sVin.set(Vin); });
          changed();
        },
        destroy() {},
      };
    },
  });
})();
