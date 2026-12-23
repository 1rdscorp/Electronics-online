/* Op-amp circuits — sim: integrator-inside (animation)
 * A DC input drives the constant current Vin/R into the virtual-ground node; it all lands on the feedback
 * capacitor, so the output ramps at −Vin/(RC) until it reaches the rail. In saturation the node is no longer
 * held at 0 V: it creeps toward Vin and the current dies away. A reset switch across C discharges it, and an
 * optional resistor across C (Rf) leaks charge so the output settles at −(Rf/R)·Vin instead.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.oa2Kit;
  const U = EL.util;
  const RS = K.eseries(1000, 1000000, 'E12');
  const CS = K.eseries(1e-8, 1e-5, 'E6');
  const RSW = 100; // on-resistance of the reset switch, Ω
  const REAL_SPAN = 8; // real seconds for one chart width at 1×
  const capFmt = (v) => U.fmt(v, 'F', { notation: 'engineering' });

  EL.sim('integrator-inside', {
    title: 'Inside the integrator: constant current into a capacitor',
    kind: 'animation',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'A steady input pushes the constant current V_in/R into the virtual-ground node. With nowhere else to go it piles up on the feedback capacitor, so the output ramps at a steady rate until the op-amp reaches its rail.',
    howto:
      '* The input is a steady (DC) voltage. Because the − input is a **virtual ground**, the current through $R$ is fixed at $V_{in}/R$, and all of it flows onto the capacitor. Watch the charge build on the plates.\n' +
      '* A constant current into a capacitor makes its voltage change at a constant rate, $I/C$. One plate is held at 0 V, so the **output ramps** at $-V_{in}/(R C)$ (cyan trace).\n' +
      '* When the output reaches the rail (about ±13.5 V) the op-amp can no longer hold the node at 0 V. The pink trace shows the node creeping toward $V_{in}$ while the current dies away.\n' +
      '* **Reset** closes the switch across $C$ for a moment and empties it. **Leak resistor** puts $R_f$ across $C$: the output then levels off at $-(R_f/R) V_{in}$ instead of ramping into the rail.\n' +
      '* Real integrators run fast, so the chart is slowed down: the footer of the chart says by how much.',
    defaults: { Vin: 1, R: 10000, C: 1e-6, rf: 'none' },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 760 ? 660 : Math.max(430, Math.min(490, w * 0.37))) });
      const g = c.g;
      let Vin = Number(params.Vin);
      let R = RS[K.nearest(RS, Number(params.R))];
      let C = CS[K.nearest(CS, Number(params.C))];
      let rf = ['none', '10', '100'].includes(String(params.rf)) ? String(params.rf) : 'none';
      let Vc = 0; // capacitor voltage: node side minus output side
      let tSim = 0; // circuit time, s
      let resetLeft = 0; // real seconds the reset switch stays closed
      let hist = [];
      let phIn = 0, phC = 0, phF = 0, phS = 0;
      let lastNote = '';
      let lastSat = null;

      const Rf = () => (rf === 'none' ? Infinity : Number(rf) * R);
      const span = () => K.niceCeil(20 * R * C);
      /** Output and node voltage for the present capacitor voltage. */
      function solve() {
        const vo = K.clamp(-Vc, -K.VSAT, K.VSAT);
        const vn = Vc + vo; // 0 unless the output is stuck at a rail
        const iR = (Vin - vn) / R;
        const iF = Vc / Rf();
        const iS = resetLeft > 0 ? Vc / RSW : 0;
        return { vo, vn, iR, iF, iS, iC: iR - iF - iS, sat: Math.abs(vn) > 1e-6 };
      }
      /** Advance the circuit by dt seconds (exact for each sub-step: dVc/dt = a − b·Vc). */
      function advance(dt) {
        const n = Math.max(1, Math.ceil(dt / (R * C * 0.05)));
        const h = dt / n;
        for (let k = 0; k < n; k++) {
          const vo = K.clamp(-Vc, -K.VSAT, K.VSAT);
          const sat = Math.abs(Vc + vo) > 1e-9;
          const gs = (resetLeft > 0 ? 1 / RSW : 0) + 1 / Rf();
          const a = sat ? (Vin - vo) / (R * C) : Vin / (R * C);
          const b = (gs + (sat ? 1 / R : 0)) / C;
          if (b * h < 1e-9) Vc += a * h;
          else {
            const inf = a / b;
            Vc = inf + (Vc - inf) * Math.exp(-b * h);
          }
        }
        tSim += dt;
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const sw = Math.round(W * 0.56);
          return { fs: 13, sch: { x: 6, y: 6, w: sw - 10, h: H - 12 }, sc: { x: sw, y: 6, w: W - sw - 6, h: H - 12 } };
        }
        const sh = 380;
        return { fs: W < 420 ? 11.5 : 12, sch: { x: 4, y: 4, w: W - 8, h: sh - 6 }, sc: { x: 4, y: sh + 2, w: W - 8, h: H - sh - 6 } };
      }

      /* ------------------------------------------------------------ schematic */
      function drawSchematic(T, b, fs, s) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'INTEGRATOR — INSIDE VIEW' });
        const narrow = b.w < 470;
        const tw = Math.min(88, b.w * 0.19), th = tw * 0.95;
        const ox = b.x + b.w * (narrow ? 0.46 : 0.44);
        const oy = b.y + b.h * (narrow ? 0.72 : rf === 'none' ? 0.66 : 0.72);
        const pins = D.opamp(g, ox, oy, { w: tw, h: th, vcc: 15 });
        D.meterWire(g, [pins.vPos, [pins.vPos[0], pins.vPos[1] + 2]], { v: K.VCC });
        D.meterWire(g, [pins.vNeg, [pins.vNeg[0], pins.vNeg[1] - 2]], { v: -K.VCC });
        const yIn = pins.inM[1];
        const xn = ox - (narrow ? 22 : 30);
        const xs = b.x + (narrow ? 28 : 40);
        const yG = b.y + b.h - 18;
        const xo2 = pins.out[0] + (narrow ? 18 : 26);
        const xOutT = b.x + b.w - (narrow ? 56 : 70);
        const yC = oy - th / 2 - (narrow ? 40 : 48);
        const hasRf = rf !== 'none';
        const yRf = yC - (narrow ? 50 : 58);
        const ySw = (hasRf ? yRf : yC) - (narrow ? 46 : 52);
        const xm = (xn + xo2) / 2;
        const pg = 6; // half gap between the plates of C
        // wires
        D.wire(g, [[xs, yIn], [xn, yIn], [ox, yIn]]);
        D.wire(g, [[pins.inP[0], pins.inP[1]], [pins.inP[0] - 14, pins.inP[1]], [pins.inP[0] - 14, yG - 8]]);
        D.ground(g, pins.inP[0] - 14, yG);
        D.wire(g, [[xn, yIn], [xn, ySw], [xo2, ySw], [xo2, oy], [pins.out[0], oy]]);
        D.wire(g, [[xo2, oy], [xOutT - 4, oy]], { v: s.vo });
        // op-amp leads, for the multimeter: ideal inputs; the output sinks the whole feedback current (V_in/R at first)
        D.meterPin(g, pins.inM[0], pins.inM[1], { i: 0 });
        D.meterPin(g, pins.inP[0], pins.inP[1], { i: 0 });
        D.meterPin(g, pins.out[0], pins.out[1], { i: -(s.iC + s.iF + s.iS) });
        // the row of C stops inside the capacitor's knock-out (±pg + 3), so the meter sees no short across C
        D.wire(g, [[xn, yC], [xm - pg - 1, yC]]);
        D.wire(g, [[xm + pg + 1, yC], [xo2, yC]]);
        if (hasRf) D.wire(g, [[xn, yRf], [xo2, yRf]]);
        D.dot(g, xn, yIn, 3.2);
        D.dot(g, xn, yC, 3);
        D.dot(g, xo2, yC, 3);
        D.dot(g, xo2, oy, 3.2);
        if (hasRf) {
          D.dot(g, xn, yRf, 3);
          D.dot(g, xo2, yRf, 3);
        }
        // source (battery, + on top for a positive input)
        const ySrc1 = yIn + 16, ySrc2 = Math.min(yG - 14, yIn + 56);
        K.knock(g, xs, (ySrc1 + ySrc2) / 2, 30, ySrc2 - ySrc1);
        D.wire(g, [[xs, yIn], [xs, ySrc1]], { v: Vin });
        D.battery(g, xs, (ySrc1 + ySrc2) / 2 - 7, xs, (ySrc1 + ySrc2) / 2 + 7, { flip: Vin < 0, v: Vin, i: -s.iR });
        D.wire(g, [[xs, ySrc1], [xs, (ySrc1 + ySrc2) / 2 - 7]], { v: Vin });
        D.wire(g, [[xs, (ySrc1 + ySrc2) / 2 + 7], [xs, yG - 8]]);
        D.ground(g, xs, yG);
        D.label(g, 'V_{in}', xs + 20, (ySrc1 + ySrc2) / 2 - 8, { size: fs - 0.5, bold: true });
        D.label(g, K.volts(Vin, 2), xs + 20, (ySrc1 + ySrc2) / 2 + 8, { size: fs - 2.5, mono: true, color: T.muted });
        // R
        const rx = (xs + xn) / 2;
        const rl = Math.min(44, (xn - xs) * 0.45);
        K.knock(g, rx, yIn, rl + 6, 20);
        D.resistor(g, rx - rl / 2, yIn, rx + rl / 2, yIn, { len: rl, color: T.analog, ohms: R, v: s.iR * R, i: s.iR });
        D.label(g, 'R ' + U.ohm(R), rx, yIn - 17, { align: 'center', size: fs - 2, bold: true, color: T.analog });
        // C with its charge
        K.knock(g, xm, yC, 2 * pg + 6, 36);
        g.save();
        g.strokeStyle = T.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(xm - pg, yC - 15); g.lineTo(xm - pg, yC + 15);
        g.moveTo(xm + pg, yC - 15); g.lineTo(xm + pg, yC + 15);
        g.stroke();
        g.restore();
        D.wire(g, [[xn, yC], [xm - pg, yC]], { v: s.vn });
        D.wire(g, [[xm + pg, yC], [xo2, yC]], { v: s.vo });
        // C is painted by hand: record it for the multimeter (V_C = node side minus output side)
        D.meterPart(g, 'capacitor', xm - pg, yC, xm + pg, yC, { v: Vc, i: s.iC });
        const nq = Math.round(Math.min(1, Math.abs(Vc) / K.VSAT) * 5);
        for (let k = 0; k < nq; k++) {
          const yy = yC - 12 + (k * 24) / 4;
          D.label(g, Vc > 0 ? '+' : '−', xm - pg - 7, yy, { align: 'center', size: 11, bold: true, color: Vc > 0 ? T.pos : T.neg });
          D.label(g, Vc > 0 ? '−' : '+', xm + pg + 7, yy, { align: 'center', size: 11, bold: true, color: Vc > 0 ? T.neg : T.pos });
        }
        D.label(g, 'C ' + capFmt(C), xm, yC + 26, { align: 'center', size: fs - 2, bold: true, color: T.field });
        D.label(g, 'V_C = ' + K.volts(Vc, 2), xm, yC - 26, { align: 'center', size: fs - 3, mono: true, color: T.muted });
        // Rf
        if (hasRf) {
          const fl = Math.min(44, (xo2 - xn) * 0.4);
          K.knock(g, xm, yRf, fl + 6, 20);
          D.resistor(g, xm - fl / 2, yRf, xm + fl / 2, yRf, { len: fl, color: T.analog, ohms: Rf(), v: Vc, i: s.iF });
          D.label(g, 'R_f ' + U.ohm(Rf()), xm, yRf - 17, { align: 'center', size: fs - 2, bold: true, color: T.analog });
        }
        // reset switch
        const swl = 30;
        K.knock(g, xm, ySw, swl + 8, 26);
        D.switch(g, xm - swl / 2, ySw, xm + swl / 2, ySw, { closed: resetLeft > 0, len: swl, color: resetLeft > 0 ? T.bad : T.muted, v: Vc, i: s.iS, toggle: () => { resetLeft = 0.6; changed(); } });   // a push, as the Reset button
        D.label(g, resetLeft > 0 ? 'reset (closed)' : 'reset switch', xm, ySw - 18, { align: 'center', size: fs - 3, bold: true, color: resetLeft > 0 ? T.bad : T.muted });
        // node voltage
        const nodeCol = s.sat ? T.bad : T.good;
        D.label(g, 'V_− = ' + K.volts(s.vn, 2), xn - 7, yIn - 36, { align: 'right', size: fs - 3, mono: true, bold: true, color: nodeCol });
        D.label(g, s.sat ? 'not a virtual ground now' : 'virtual ground', xn - 7, yIn - 50, { align: 'right', size: fs - 3.5, color: nodeCol });
        // output terminal and gauge
        K.terminal(g, xOutT, oy, T.accent);
        D.label(g, 'V_{out}', xOutT, oy - 18, { align: 'right', size: fs - 0.5, bold: true });
        D.label(g, K.volts(s.vo, 2), xOutT, oy + 17, { align: 'right', size: fs - 2, mono: true, bold: true, color: s.sat ? T.bad : T.accent });
        const gh = Math.min(b.h - 70, 230);
        K.gauge(g, xOutT + (narrow ? 22 : 28), Math.max(b.y + 30, oy - gh / 2 - 20), gh, s.vo, { fs: fs - 3.5, w: 16 });
        // flows (conventional or electron flow, as set by the site)
        const fo = { spacing: 18, r: 2.6 };
        if (Math.abs(s.iR) * R > 0.005) D.flow(g, [[xs, (ySrc1 + ySrc2) / 2 - 10], [xs, yIn], [xn, yIn], [xn, yC]], phIn, fo);
        if (Math.abs(s.iC) * R > 0.005) {
          D.flow(g, [[xn, yC], [xm - pg - 2, yC]], phC, fo);
          D.flow(g, [[xm + pg + 2, yC], [xo2, yC]], phC, fo);
        }
        if (hasRf && Math.abs(s.iF) * R > 0.005) D.flow(g, [[xn, yC], [xn, yRf], [xo2, yRf], [xo2, yC]], phF, fo);
        if (resetLeft > 0 && Math.abs(s.iS) * R > 0.005) D.flow(g, [[xn, yC], [xn, ySw], [xo2, ySw], [xo2, yC]], phS, fo);
        if (Math.abs(s.iR) * R > 0.005) D.flow(g, [[xo2, yC], [xo2, oy], [pins.out[0] + 2, oy]], phIn, fo);
      }

      /* ------------------------------------------------------------ chart */
      function drawChart(T, b, fs) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'OUTPUT AND NODE VOLTAGE' });
        const r = { x: b.x + 10, y: b.y + 30, w: b.w - 20, h: b.h - 70 };
        const S = span();
        const pts = (k) => hist.filter((h) => h[0] >= tSim - S).map((h) => [(h[0] - (tSim - S)) / S, h[k]]);
        K.scope(g, r, {
          divX: 10,
          divY: 6,
          hLines: [
            { v: K.VSAT, vdiv: 5, color: K.alpha(T.bad, 0.8), label: '+13.5 V rail' },
            { v: -K.VSAT, vdiv: 5, color: K.alpha(T.bad, 0.8), label: '−13.5 V rail' },
          ],
          traces: [
            { pts: pts(2), vdiv: 5, color: T.trace3, width: 1.8, label: 'CH1 NODE V−' },
            { pts: pts(1), vdiv: 5, color: T.trace2, width: 2.4, label: 'CH2 OUT' },
          ],
        });
        const tdiv = S / 10;
        const slow = REAL_SPAN / S;
        const speed = slow >= 1.05 ? 'slowed down ' + K.num(slow, 3) + '×' : slow <= 0.95 ? 'sped up ' + K.num(1 / slow, 3) + '×' : 'real time';
        K.fit(g, '5 V/div · ' + K.eng(tdiv, 's') + '/div · time ' + speed, r.x, r.y + r.h + 14, r.w, { size: fs - 2.5, mono: true, color: T.muted });
        const rate = -Vin / (R * C);
        K.fit(g, 'Ramp rate −V_{in}/(RC) = ' + K.eng(rate, 'V/s') + (rf === 'none' ? '' : ' at first'), r.x, r.y + r.h + 31, r.w, { size: fs - 2, bold: true, color: T.ink });
      }

      function narrate(s) {
        let m;
        const I = Vin / R;
        if (resetLeft > 0) m = 'The reset switch shorts the capacitor: its charge drains through the switch and the output returns to 0 V.';
        else if (Math.abs(Vin) < 1e-6) m = 'With 0 V in, no current flows through $R$, the capacitor keeps whatever charge it has, and the output holds still. An integrator remembers.';
        else if (s.sat) m = '**Saturated.** The output is stuck at ' + K.volts(s.vo, 1) + ', so the op-amp can no longer hold $V_-$ at 0 V. The node creeps toward $V_{in}$ (now ' + K.volts(s.vn, 2) + ') and the current through $R$ dies away. Press **Reset** to empty the capacitor.';
        else if (rf !== 'none' && Math.abs(s.iF) > 0.05 * Math.abs(I)) m = '$R_f$ leaks some of the current past the capacitor (' + K.eng(Math.abs(s.iF), 'A') + ' of ' + K.eng(Math.abs(I), 'A') + '). As the output grows the leak grows, until it takes all of it: the output levels off at $-(R_f/R)V_{in}$ = ' + K.volts(-Number(rf) * Vin, 1) + (Number(rf) * Math.abs(Vin) > K.VSAT ? ', beyond the rail, so it saturates anyway.' : '.');
        else m = 'The node sits at 0 V (virtual ground), so the current is fixed: $I = V_{in}/R$ = ' + K.eng(I, 'A') + '. It all flows onto $C$, so the capacitor voltage, and the output, changes at a steady $I/C$ = ' + K.eng(Math.abs(I / C), 'V/s') + '. The output ramps ' + (Vin > 0 ? 'down' : 'up') + ': the sign flips because the input goes to the inverting side.';
        if (m !== lastNote) {
          lastNote = m;
          ctx.note(m);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        const s = solve();
        drawSchematic(T, L.sch, L.fs, s);
        drawChart(T, L.sc, L.fs);
        narrate(s);
        roI.set(K.eng(s.iR, 'A'));
        roRate.set(K.eng(-Vin / (R * C), 'V/s'));
        roV.set(K.volts(s.vo, 2));
        roN.set(K.volts(s.vn, 2));
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          const S = span();
          const dts = Math.min(dt, 0.1) * (S / REAL_SPAN);
          advance(dts);
          if (resetLeft > 0) resetLeft = Math.max(0, resetLeft - dt);
          const s = solve();
          hist.push([tSim, s.vo, s.vn]);
          while (hist.length && hist[0][0] < tSim - S * 1.05) hist.shift();
          if (hist.length > 4000) hist = hist.filter((_, i) => i % 2 === 0);
          // dots move at a speed that follows the current (about 60 px/s for 2 V across R)
          const v = (i) => K.clamp((i * R) / 2, -2.5, 2.5) * 60 * dt;
          phIn += v(s.iR);
          phC += v(s.iC);
          phF += v(s.iF);
          phS += K.clamp((s.iS * RSW) / 2, -2.5, 2.5) * 60 * dt;
          if (s.sat !== lastSat) {
            lastSat = s.sat;
            emit();
          }
        }
        draw();
      });

      /* ------------------------------------------------------------ controls */
      ctx.playbar(loop, { reset: () => { Vc = 0; hist = []; tSim = 0; } });
      const sVin = ctx.slider({ label: 'Input $V_{in}$ (DC)', min: -2, max: 2, step: 0.05, value: Vin, fmt: (v) => K.volts(v, 2), onInput: (v) => { Vin = v; changed(); } });
      const sR = K.listSlider(ctx, { label: '$R$', list: RS, value: R, fmt: U.ohm, onInput: (v) => { R = v; changed(); } });
      const sC = K.listSlider(ctx, { label: '$C$', list: CS, value: C, fmt: capFmt, onInput: (v) => { C = v; changed(); } });
      const segF = ctx.segmented({ label: 'Leak resistor $R_f$ across $C$', options: [['none', 'None'], ['10', '10 × R'], ['100', '100 × R']], value: rf, onChange: (v) => { rf = v; changed(); } });
      ctx.button('Reset (discharge C)', () => { resetLeft = 0.6; changed(); });
      const roI = ctx.readout('Current through $R$', { color: 'var(--c-analog)' });
      const roRate = ctx.readout('Ramp rate $-V_{in}/(R C)$');
      const roV = ctx.readout('$V_{out}$', { color: 'var(--c-accent)' });
      const roN = ctx.readout('Node $V_-$', { color: 'var(--c-trace3, #f0f)' });

      function changed() {
        lastNote = '';
        if (!loop.running) loop.redraw();
        emit();
      }
      function emit() {
        ctx.emit(state());
      }
      function state() {
        const s = solve();
        const rate = -Vin / (R * C);
        return {
          Vin, R, C, rf, Rf: rf === 'none' ? null : Rf(), RC: R * C, I: Vin / R, rate, rateAbs: Math.abs(rate),
          timeToSat: Math.abs(Vin) > 0 ? K.VSAT / Math.abs(rate) : null, settle: rf === 'none' ? null : -Number(rf) * Vin,
          Vout: s.vo, Vnode: s.vn, Vc, saturated: s.sat, resetting: resetLeft > 0, t: tSim,
        };
      }
      return {
        state,
        set(p) {
          if (p.Vin != null) { Vin = K.clamp(Number(p.Vin), -2, 2); sVin.set(Vin); }
          if (p.R != null) R = sR.setValue(Number(p.R));
          if (p.C != null) C = sC.setValue(Number(p.C));
          if (p.rf != null && ['none', '10', '100'].includes(String(p.rf))) { rf = String(p.rf); segF.set(rf); }
          if (p.reset) resetLeft = 0.6;
          changed();
        },
        destroy() {},
      };
    },
  });
})();
