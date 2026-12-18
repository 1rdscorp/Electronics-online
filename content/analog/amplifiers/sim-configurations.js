/* Transistor amplifiers — sim: amp-configurations (interactive)
 * The same transistor, at the same emitter current, wired three ways: common emitter, common
 * collector (emitter follower) and common base. Each card shows the circuit, the input and output
 * waves and the small-signal figures, so the three can be compared side by side.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = EL.ampKit;
  const AK = EL.acKit;
  const S = EL.semiKit;

  const RB = 22000; // bias divider R1 || R2
  const RE = 1000; // emitter resistor (CC and CB)
  const VS = 0.01; // generator amplitude (peak)
  const NAMES = { ce: 'Common emitter', cc: 'Common collector', cb: 'Common base' };
  const SHORT = { ce: 'CE', cc: 'CC (emitter follower)', cb: 'CB' };
  const COMMON = { ce: 'emitter at AC ground', cc: 'collector at AC ground', cb: 'base at AC ground' };
  const IO = { ce: 'in: base · out: collector', cc: 'in: base · out: emitter', cb: 'in: emitter · out: collector · base bias not drawn' };

  /** Small-signal figures of the three stages (the same approximations as the lessons). */
  function analyse(p) {
    const re = A.VT / p.IE;
    const b = p.beta;
    const RL = p.RL > 0 ? p.RL : 0;
    const rc = A.par(p.RC, RL);
    const out = {};
    // common emitter, emitter fully bypassed
    {
      const Av = -rc / re;
      const Zin = A.par(RB, b * re);
      out.ce = { Av, Zin, Zout: p.RC };
    }
    // common collector: emitter follower with RE, output at the emitter
    {
      const rE = A.par(RE, RL);
      const Av = rE / (rE + re);
      const Zin = A.par(RB, b * (re + rE));
      const Rsrc = p.Rs > 0 ? A.par(p.Rs, RB) : 0;
      const Zout = A.par(RE, re + Rsrc / b);
      out.cc = { Av, Zin, Zout };
    }
    // common base: base at AC ground, input into the emitter
    {
      const Av = rc / re;
      const Zin = A.par(RE, re);
      out.cb = { Av, Zin, Zout: p.RC };
    }
    Object.keys(out).forEach((k) => {
      const o = out[k];
      o.Avs = (o.Av * o.Zin) / (o.Zin + p.Rs);
      o.vin = (VS * o.Zin) / (o.Zin + p.Rs);
      o.vout = o.vin * o.Av;
      o.Ai = RL > 0 ? Math.abs(o.Av) * (o.Zin / RL) : null;
      o.Ap = o.Ai != null ? Math.abs(o.Av) * o.Ai : null;
      o.invert = o.Av < 0;
    });
    return { re, out, dc: bias(p) };
  }

  /** DC bias, for the multimeter. The cards work with signals only and name no supply, so it is worked out
   * from what they use: I_E, β, R_1 ∥ R_2 = RB and RE (also under the CE stage's bypassed emitter), with
   * V_BE = 0.7 V. V_CC is the lowest of a few common supplies that leaves at least 3 V across the CE and
   * CB transistors; R_1 and R_2 then give the base its voltage (Thevenin base circuit V_TH, RB). */
  function bias(p) {
    const IB = p.IE / (p.beta + 1), IC = p.IE - IB;
    const VE = p.IE * RE, VB = VE + 0.7, VTH = VB + IB * RB;
    const VCC = [12, 15, 20, 24, 30, 36, 48, 60].find((v) => v - IC * p.RC - VE >= 3) || 60;
    return { IB, IC, IE: p.IE, VE, VB, VCC, VC: VCC - IC * p.RC, R1: (RB * VCC) / VTH, R2: (RB * VCC) / (VCC - VTH) };
  }

  EL.sim('amp-configurations', {
    title: 'CE, CC and CB compared',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'amplifiers',
    description: 'One transistor at the same emitter current, wired as a common-emitter, common-collector and common-base amplifier. Compare voltage gain, phase, input and output impedance and current gain while you change the load and the source.',
    howto:
      '* All three stages run at the same emitter current $I_E$, so they share the same $r\'_e = 25\\text{ mV}/I_E$. The bias divider is $R_1 \\parallel R_2 = 22\\text{ kΩ}$; $R_E = 1\\text{ kΩ}$ in the follower and the common-base stage.\n' +
      '* The generator gives $v_s$ = 10 mV peak through $R_s$. Each card shows $v_s$ (dashed), the voltage that reaches the input $v_{in}$, and the output $v_{out}$ (on its own scale).\n' +
      '* **Overall gain** $v_{out}/v_s$ includes the loss in $R_s$: $A_v \\cdot Z_{in}/(Z_{in}+R_s)$. Watch the common-base stage when $R_s$ is large.\n' +
      '* Pick a small load $R_L$ (100 Ω) to see why emitter followers are used as **buffers**.\n' +
      '* The figures use the ideal small-signal formulas of the lessons (no distortion or clipping).',
    defaults: { config: 'ce', IE: 0.001, beta: 150, RC: 4700, RL: 1000, Rs: 600 },
    create(root, params, ctx) {
      const IES = [0.0005, 0.001, 0.002, 0.005];
      const BETAS = [50, 100, 150, 300];
      const RCS = [1000, 2200, 4700, 10000];
      const RLS = [0, 100000, 10000, 1000, 100];
      const RSS = [0, 50, 600, 10000];
      let config = ['ce', 'cc', 'cb'].includes(params.config) ? params.config : 'ce';
      let IE = Number(params.IE) || 0.001;
      let beta = Number(params.beta) || 150;
      let RC = Number(params.RC) || 4700;
      let RL = params.RL != null ? Number(params.RL) : 1000;
      let Rs = params.Rs != null ? Number(params.Rs) : 600;
      let res = null;
      let lastNote = '';

      const wide = (w) => w >= 760;
      const c = ctx.canvas({ height: (w) => (wide(w) ? 482 : 496) });
      const g = c.g;

      function compute() {
        res = analyse({ IE, beta, RC, RL, Rs });
        ctx.emit(state());
      }
      function state() {
        const o = res.out;
        const s = { config, IE, beta, RC, RL, Rs, RB, RE, vs: VS, re: res.re, load: RL > 0 };
        ['ce', 'cc', 'cb'].forEach((k) => {
          const K = k.toUpperCase();
          s['Av' + K] = o[k].Av;
          s['Avs' + K] = o[k].Avs;
          s['Zin' + K] = o[k].Zin;
          s['Zout' + K] = o[k].Zout;
          s['Ai' + K] = o[k].Ai;
        });
        const h = o[config];
        Object.assign(s, { Av: h.Av, Avs: h.Avs, Zin: h.Zin, Zout: h.Zout, Ai: h.Ai, vin: h.vin, vout: h.vout, inverted: h.invert });
        return s;
      }

      /* ------------------------------------------------------- formatting */
      const ohm = (v) => EL.util.ohm(v);
      const gainTxt = (v) => (v < 0 ? '−' : '') + EL.util.sig(Math.abs(v), 3);
      const ROWS = [
        { key: 'Av', label: 'Voltage gain A_{v}', fmt: gainTxt, lo: 0.1, hi: 1000 },
        { key: 'Avs', label: 'Overall v_{out}/v_{s}', fmt: gainTxt, lo: 0.1, hi: 1000 },
        { key: 'Zin', label: 'Input impedance', fmt: ohm, lo: 1, hi: 1e6 },
        { key: 'Zout', label: 'Output impedance', fmt: ohm, lo: 1, hi: 1e6 },
        { key: 'Ai', label: 'Current gain A_{i}', fmt: (v) => (v == null ? '— no load' : EL.util.sig(v, 3)), lo: 0.1, hi: 1000 },
      ];
      const frac = (v, lo, hi) => (v == null || !(Math.abs(v) > 0) ? 0 : A.clamp(Math.log(Math.abs(v) / lo) / Math.log(hi / lo), 0.02, 1));

      /* ------------------------------------------------------- schematics */
      function openEnd(x, y, T) {
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = T.wire;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, y, 3.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
      }
      /* Multimeter values: the DC bias (res.dc, see bias()) and the rms signal on the nodes (peak / √2);
       * no DC after the coupling capacitors. The bottom wire is 0 V. The transistor and the +V_CC
       * terminal are not kit parts, so their leads are given with D.meterPin (current out of the lead). */
      const rms = (pk) => Math.abs(pk) / Math.SQRT2;
      const GND = { v: 0, vac: 0 };
      function load(x, y1, y2, T, vac) {
        if (RL > 0) {
          D.resistor(g, x, y1, x, y2, { len: Math.min(30, (y2 - y1) * 0.55), ohms: RL, v: 0, i: 0, vac, iac: vac / RL });
          D.dot(g, x, y1, 3);
          D.label(g, 'R_L', x - 11, (y1 + y2) / 2 - 6, { size: 10.5, bold: true, align: 'right' });
          D.label(g, ohm(RL), x - 11, (y1 + y2) / 2 + 7, { size: 9.5, mono: true, color: T.muted, align: 'right' });
        } else {
          openEnd(x, y1, T);
          D.label(g, 'open', x, y1 + 14, { size: 9.5, color: T.muted, align: 'center' });
        }
      }
      function generator(x, yTop, yG, T, vac) {
        const gy = (yTop + yG) / 2 + 4;
        // its terminal: the signal after the source resistance (v_in), no DC
        D.wire(g, [[x, yTop], [x, gy - 11]], { v: 0, vac });
        D.wire(g, [[x, gy + 11], [x, yG]]);
        A.gen(g, x, gy, 11, T);
        D.label(g, 'v_{s}', x - 15, gy, { size: 10.5, align: 'right', bold: true });
      }
      function capH(x, y, label, o) {
        D.capacitor(g, x - 3, y, x + 3, y, Object.assign({ gap: 6, plate: 9 }, o));
        if (label) D.label(g, label, x, y - 14, { size: 10, align: 'center', bold: true });
      }
      // the supply current of the CE and CC cards: R_1 and the collector, back through the 0 V wire
      const supplyI = () => (res.dc.VCC - res.dc.VB) / res.dc.R1 + res.dc.IC;
      function rail(x1, x2, y, T) {
        D.wire(g, [[x1, y], [x2, y]], { v: res.dc.VCC, vac: 0 });
        D.meterPin(g, x1, y, { i: supplyI() });
        D.label(g, '+V_{CC}', x1 - 5, y, { size: 10, align: 'right', bold: true, color: T.pos });
      }
      function commonTag(x, y, text, T, align) {
        D.label(g, text, x, y, { size: 9.5, bold: true, color: T.accent, bg: A.alpha(T.accent, T.dark ? 0.18 : 0.1), pad: 2, align: align || 'left' });
      }

      function drawCE(T, x0, y0, w, h) {
        const yR = y0 + 18, yG = y0 + h - 12, ty = y0 + h * 0.54, s = 12;
        const tx = x0 + w * 0.5;
        const xg = x0 + 30;
        const pins = A.bjt(g, tx, ty, s, T);
        const xc = pins.c[0];
        const xb = pins.b[0] - 16;
        const yCn = pins.c[1] - 6;
        const xOut = x0 + w - 34;
        const o = res.out.ce, vin = rms(o.vin), vout = rms(o.vout), B = res.dc;
        rail(xb, xc, yR, T);
        D.wire(g, [[xg, yG], [xOut, yG]], GND);
        D.meterPin(g, xg, yG, { i: -supplyI() }); // the supply's 0 V terminal
        generator(xg, ty, yG, T, vin);
        D.wire(g, [[xg, ty], [xb, ty]]);
        capH((xg + xb) / 2, ty, 'C_1', { v: -B.VB, vac: 0, i: 0, iac: vin / o.Zin });
        D.resistor(g, xb, yR, xb, ty, { len: Math.min(26, (ty - yR) * 0.55), v: B.VCC - B.VB, i: (B.VCC - B.VB) / B.R1, vac: vin, iac: vin / B.R1 });
        D.resistor(g, xb, ty, xb, yG, { len: Math.min(26, (yG - ty) * 0.5), v: B.VB, i: B.VB / B.R2, vac: vin, iac: vin / B.R2 });
        D.label(g, 'R_1', xb - 11, (yR + ty) / 2, { size: 10, align: 'right', bold: true });
        D.label(g, 'R_2', xb - 11, (ty + yG) / 2, { size: 10, align: 'right', bold: true });
        D.dot(g, xb, ty, 3);
        D.wire(g, [[xb, ty], [pins.b[0], ty]], { v: B.VB, vac: vin });
        D.meterPin(g, pins.b[0], pins.b[1], { i: -B.IB });
        D.meterPin(g, pins.c[0], pins.c[1], { i: -B.IC });
        D.meterPin(g, pins.e[0], pins.e[1], { i: B.IE });
        D.resistor(g, xc, yR, xc, yCn, { len: Math.min(24, (yCn - yR) * 0.7), v: B.VCC - B.VC, i: B.IC, vac: vout, iac: vout / RC });
        D.label(g, 'R_C', xc - 11, (yR + yCn) / 2, { size: 10, align: 'right', bold: true });
        D.wire(g, [[xc, yCn], [xc, pins.c[1]]], { v: B.VC, vac: vout });
        D.dot(g, xc, yCn, 3);
        D.wire(g, [[xc, yCn], [xOut, yCn]]);
        capH((xc + xOut) / 2, yCn, 'C_2', { v: B.VC, vac: 0, i: 0, iac: RL > 0 ? vout / RL : 0 });
        load(xOut, yCn, yG, T, vout);
        const yE = pins.e[1] + 3;
        D.wire(g, [[xc, pins.e[1]], [xc, yE]], { v: B.VE, vac: 0 });
        D.resistor(g, xc, yE, xc, yG, { len: Math.min(20, (yG - yE) * 0.6), v: B.VE, i: B.IE, vac: 0, iac: 0 });
        D.label(g, 'R_E', xc - 11, (yE + yG) / 2, { size: 10, align: 'right', bold: true });
        const xce = xc + 20;
        D.wire(g, [[xc, yE], [xce, yE]], { color: T.accent, vac: 0 });
        // the bypass capacitor carries the whole signal part of the emitter current, v_in / r'_e
        D.capacitor(g, xce, yE, xce, yG, { gap: 5, plate: 9, color: T.accent, v: B.VE, vac: 0, i: 0, iac: vin / res.re });
        D.dot(g, xc, yE, 3);
        D.dot(g, xce, yG, 3);
        D.dot(g, xc, yG, 3);
      }

      function drawCC(T, x0, y0, w, h) {
        const yR = y0 + 18, yG = y0 + h - 12, ty = y0 + h * 0.42, s = 12;
        const tx = x0 + w * 0.5;
        const xg = x0 + 30;
        const pins = A.bjt(g, tx, ty, s, T);
        const xc = pins.c[0];
        const xb = pins.b[0] - 16;
        const xOut = x0 + w - 34;
        const o = res.out.cc, vin = rms(o.vin), vout = rms(o.vout), VE = IE * RE, B = res.dc;
        rail(xb, xc, yR, T);
        D.wire(g, [[xg, yG], [xOut, yG]], GND);
        D.meterPin(g, xg, yG, { i: -supplyI() }); // the supply's 0 V terminal
        generator(xg, ty, yG, T, vin);
        D.wire(g, [[xg, ty], [xb, ty]]);
        capH((xg + xb) / 2, ty, 'C_1', { v: -B.VB, vac: 0, i: 0, iac: vin / o.Zin });
        D.resistor(g, xb, yR, xb, ty, { len: Math.min(26, (ty - yR) * 0.6), v: B.VCC - B.VB, i: (B.VCC - B.VB) / B.R1, vac: vin, iac: vin / B.R1 });
        D.resistor(g, xb, ty, xb, yG, { len: Math.min(28, (yG - ty) * 0.45), v: B.VB, i: B.VB / B.R2, vac: vin, iac: vin / B.R2 });
        D.label(g, 'R_1', xb - 11, (yR + ty) / 2, { size: 10, align: 'right', bold: true });
        D.label(g, 'R_2', xb - 11, (ty + yG) / 2, { size: 10, align: 'right', bold: true });
        D.dot(g, xb, ty, 3);
        D.wire(g, [[xb, ty], [pins.b[0], ty]], { v: B.VB, vac: vin });
        D.meterPin(g, pins.b[0], pins.b[1], { i: -B.IB });
        D.meterPin(g, pins.c[0], pins.c[1], { i: -B.IC });
        D.meterPin(g, pins.e[0], pins.e[1], { i: B.IE });
        D.wire(g, [[xc, yR], [xc, pins.c[1]]], { color: T.accent, vac: 0 });
        D.dot(g, xc, yR, 3);
        const yEn = pins.e[1] + 8;
        D.wire(g, [[xc, pins.e[1]], [xc, yEn]], { v: VE, vac: vout });
        D.dot(g, xc, yEn, 3);
        D.resistor(g, xc, yEn, xc, yG, { len: Math.min(26, (yG - yEn) * 0.55), ohms: RE, v: VE, i: IE, vac: vout, iac: vout / RE });
        D.label(g, 'R_E', xc - 11, (yEn + yG) / 2, { size: 10, align: 'right', bold: true });
        D.dot(g, xc, yG, 3);
        D.wire(g, [[xc, yEn], [xOut, yEn]]);
        capH((xc + xOut) / 2, yEn, 'C_2', { v: VE, vac: 0, i: 0, iac: RL > 0 ? vout / RL : 0 });
        load(xOut, yEn, yG, T, vout);
      }

      function drawCB(T, x0, y0, w, h) {
        const yR = y0 + 18, yG = y0 + h - 12, s = 12;
        const ty = y0 + h * 0.5;
        const tx = x0 + w * 0.5;
        const xg = x0 + 30;
        // transistor turned on its side: emitter left, collector right, base down
        g.save();
        g.translate(tx, ty);
        g.rotate(Math.PI / 2);
        A.bjt(g, 0, 0, s, T, { mirror: true });
        g.restore();
        const cx = 0.42 * s;
        const yL = ty - cx;
        const pe = [tx - s - 10, yL], pc = [tx + s + 10, yL], pb = [tx, ty + s + 10];
        const xEn = pe[0] - 12;
        const xCn = pc[0] + 10;
        const xOut = x0 + w - 34;
        const o = res.out.cb, vin = rms(o.vin), vout = rms(o.vout), VE = IE * RE, B = res.dc;
        D.wire(g, [[xg, yG], [xOut, yG]], GND);
        generator(xg, yL, yG, T, vin);
        D.wire(g, [[xg, yL], [pe[0], yL]]);
        capH((xg + xEn) / 2, yL, 'C_1', { v: -VE, vac: 0, i: 0, iac: vin / o.Zin });
        D.dot(g, xEn, yL, 3);
        D.resistor(g, xEn, yL, xEn, yG, { len: Math.min(26, (yG - yL) * 0.5), ohms: RE, v: VE, i: IE, vac: vin, iac: vin / RE });
        D.label(g, 'R_E', xEn - 11, (yL + yG) / 2 + 8, { size: 10, align: 'right', bold: true });
        D.dot(g, xEn, yG, 3);
        // base to AC ground through C_B
        const ycb = (pb[1] + yG) / 2;
        D.wire(g, [[pb[0], pb[1]], [pb[0], ycb - 3]], { color: T.accent, v: B.VB, vac: 0 });
        D.capacitor(g, pb[0], ycb - 3, pb[0], ycb + 3, { gap: 6, plate: 9, color: T.accent, v: B.VB, vac: 0, i: 0, iac: vin / res.re / (beta + 1) });
        D.wire(g, [[pb[0], ycb + 3], [pb[0], yG]], { color: T.accent });
        D.label(g, 'C_B', pb[0] - 10, ycb, { size: 10, align: 'right', bold: true });
        D.dot(g, pb[0], yG, 3);
        // collector side
        D.wire(g, [[pc[0], yL], [xOut, yL]]);
        D.dot(g, xCn, yL, 3);
        D.resistor(g, xCn, yR, xCn, yL, { len: Math.min(24, (yL - yR) * 0.6), v: B.VCC - B.VC, i: B.IC, vac: vout, iac: vout / RC });
        D.label(g, 'R_C', xCn + 11, (yR + yL) / 2, { size: 10, bold: true });
        D.wire(g, [[xCn - 10, yR], [xCn, yR]], { v: B.VCC, vac: 0 });
        D.meterPin(g, xCn - 10, yR, { i: B.IC });
        D.label(g, '+V_{CC}', xCn - 14, yR, { size: 10, align: 'right', bold: true, color: T.pos });
        capH((xCn + xOut) / 2, yL, 'C_2', { v: B.VC, vac: 0, i: 0, iac: RL > 0 ? vout / RL : 0 });
        // the emitter and collector leads. The card leaves out the base's bias divider, which would feed the
        // base from the supply and return to the 0 V wire: the base current has no drawn path, so the base
        // lead and the supply's 0 V terminal get no current
        D.meterPin(g, pe[0], pe[1], { i: B.IE });
        D.meterPin(g, pc[0], pc[1], { i: -B.IC });
        D.meterPin(g, pb[0], pb[1], {});
        D.meterPin(g, xg, yG, {});
        load(xOut, yL, yG, T, vout);
      }

      /* ------------------------------------------------------- waves */
      function drawWaves(T, k, r) {
        const o = res.out[k];
        g.save();
        D.roundRect(g, r.x, r.y, r.w, r.h, 6);
        g.fillStyle = T.scopeBg;
        g.fill();
        g.restore();
        const lane = r.h / 2;
        const midIn = r.y + lane / 2 + 2, midOut = r.y + lane + lane / 2 - 2;
        const amp = lane * 0.3;
        g.save();
        g.strokeStyle = A.alpha(T.scopeText, 0.22);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(r.x + 6, midIn);
        g.lineTo(r.x + r.w - 6, midIn);
        g.moveTo(r.x + 6, midOut);
        g.lineTo(r.x + r.w - 6, midOut);
        g.moveTo(r.x + 6, r.y + lane + 0.5);
        g.lineTo(r.x + r.w - 6, r.y + lane + 0.5);
        g.stroke();
        g.restore();
        const x0 = r.x + 74, x1 = r.x + r.w - 8;
        const wave = (mid, a, sign, color, dash, width) => {
          const pts = [];
          for (let s = 0; s <= 90; s++) {
            const f = s / 90;
            pts.push([x0 + f * (x1 - x0), mid - sign * a * Math.sin(f * Math.PI * 4)]);
          }
          A.poly(g, pts, color, width || 2, dash);
        };
        wave(midIn, amp, 1, A.alpha(T.scopeText, 0.55), [4, 3], 1.4);
        wave(midIn, amp * (o.vin / VS), 1, T.trace1, null, 2);
        wave(midOut, amp, o.invert ? -1 : 1, T.trace2, null, 2);
        const fmtV = (v) => ctx.fmt(Math.abs(v), 'V');
        D.label(g, 'v_{in}', r.x + 8, midIn - 7, { size: 10.5, bold: true, color: T.trace1 });
        D.label(g, fmtV(o.vin), r.x + 8, midIn + 8, { size: 9.5, mono: true, color: T.scopeText });
        D.label(g, 'v_{out}', r.x + 8, midOut - 7, { size: 10.5, bold: true, color: T.trace2 });
        D.label(g, fmtV(o.vout), r.x + 8, midOut + 8, { size: 9.5, mono: true, color: T.scopeText });
        D.label(g, o.invert ? 'output inverted (180°)' : 'output in phase', r.x + r.w - 8, r.y + lane, { size: 9.5, align: 'right', color: T.scopeText, bg: T.scopeBg, pad: 1 });
      }

      /* ------------------------------------------------------- cards */
      function drawCard(T, k, r, full) {
        const hi = k === config;
        g.save();
        D.roundRect(g, r.x, r.y, r.w, r.h, 10);
        g.fillStyle = A.alpha(T.panel, T.dark ? 0.55 : 0.7);
        g.fill();
        g.strokeStyle = hi ? T.accent : T.line;
        g.lineWidth = hi ? 2 : 1;
        g.stroke();
        g.restore();
        D.label(g, NAMES[k], r.x + 10, r.y + 14, { size: 12, bold: true, color: hi ? T.accent : T.ink });
        D.label(g, IO[k], r.x + 10, r.y + 29, { size: 9.5, color: T.muted });
        commonTag(r.x + r.w - 10, r.y + 15, COMMON[k], T, 'right');
        const sh = 158;
        const sy = r.y + 36;
        const sw = Math.min(r.w, 460);
        const sx = r.x + (r.w - sw) / 2;
        if (k === 'ce') drawCE(T, sx, sy, sw, sh);
        else if (k === 'cc') drawCC(T, sx, sy, sw, sh);
        else drawCB(T, sx, sy, sw, sh);
        const wr = { x: r.x + 8, y: sy + sh + 8, w: r.w - 16, h: 86 };
        drawWaves(T, k, wr);
        if (!full) return;
        // figures with logarithmic bars
        let y = wr.y + wr.h + 18;
        const o = res.out[k];
        ROWS.forEach((row) => {
          const v = o[row.key];
          D.label(g, row.label, r.x + 10, y, { size: 10.5, color: T.muted });
          D.label(g, row.fmt(v), r.x + r.w - 10, y, { size: 11, mono: true, bold: true, align: 'right', color: T.ink });
          const bx = r.x + 10, bw = r.w - 20;
          g.save();
          D.roundRect(g, bx, y + 8, bw, 5, 2.5);
          g.fillStyle = A.alpha(T.line, T.dark ? 0.6 : 0.45);
          g.fill();
          const f = frac(v, row.lo, row.hi);
          if (f > 0) {
            D.roundRect(g, bx, y + 8, bw * f, 5, 2.5);
            g.fillStyle = hi ? T.accent : A.alpha(T.accent, 0.5);
            g.fill();
          }
          g.restore();
          y += 30;
        });
      }

      function drawTable(T, r) {
        AK.panel(g, r.x, r.y, r.w, r.h, { title: 'ALL THREE AT A GLANCE' });
        const cols = ['ce', 'cc', 'cb'];
        const lw = Math.min(150, r.w * 0.38);
        const cw = (r.w - lw - 12) / 3;
        const top = r.y + 30;
        const rowH = 23;
        const ci = cols.indexOf(config);
        g.save();
        D.roundRect(g, r.x + lw + ci * cw + 2, top - 10, cw - 4, rowH * (ROWS.length + 1) + 4, 6);
        g.fillStyle = A.alpha(T.accent, T.dark ? 0.16 : 0.09);
        g.fill();
        g.restore();
        cols.forEach((k, i) => D.label(g, k.toUpperCase(), r.x + lw + (i + 0.5) * cw, top, { size: 11, bold: true, align: 'center', color: k === config ? T.accent : T.ink }));
        ROWS.forEach((row, j) => {
          const y = top + (j + 1) * rowH;
          D.label(g, row.label, r.x + 10, y, { size: 10.5, color: T.muted });
          cols.forEach((k, i) => {
            const v = res.out[k][row.key];
            D.label(g, v == null ? '—' : row.fmt(v), r.x + lw + (i + 0.5) * cw, y, { size: 10.5, mono: true, align: 'center', color: T.ink, bold: k === config });
          });
        });
      }

      /* ------------------------------------------------------- narration */
      function narrate() {
        const o = res.out;
        const h = o[config];
        let note;
        if (config === 'cb' && Rs >= 600) note = '**Common base, poor match.** Its input impedance is only ' + ohm(o.cb.Zin) + ' (about $r\'_e$), so most of $v_s$ is lost across $R_s$ = ' + ohm(Rs) + '. The stage itself has a gain of ' + gainTxt(o.cb.Av) + ', but overall only ' + gainTxt(o.cb.Avs) + '. Common-base stages suit **low-impedance sources** (try $R_s$ = 0 or 50 Ω).';
        else if (config === 'cb') note = '**Common base.** Same voltage gain as the common-emitter stage, $r_c/r\'_e$, but **not inverted**, and the input impedance is tiny (' + ohm(o.cb.Zin) + '). The current gain cannot exceed 1: the input current *is* the emitter current' + (o.cb.Ai != null ? ', and the load receives ' + EL.util.sig(o.cb.Ai * 100, 2) + ' % of it (the rest flows in $R_C$)' : '') + '. Its strength is high-frequency work, where the grounded base screens the output from the input.';
        else if (config === 'cc' && RL > 0 && RL <= 100) note = '**Driving a heavy load.** Into ' + ohm(RL) + ' the common-emitter gain collapses to ' + gainTxt(o.ce.Av) + ', but the emitter follower still delivers ' + EL.util.sig(o.cc.Av * 100, 3) + ' % of its input, with a current gain of ' + EL.util.sig(o.cc.Ai, 3) + '. That is the job of a **buffer**: high $Z_{in}$, low $Z_{out}$.';
        else if (config === 'cc') note = '**Emitter follower.** The emitter follows the base about 0.7 V lower, so $A_v$ is just under 1 (' + EL.util.sig(o.cc.Av, 3) + ') and in phase. Its input impedance is high (' + ohm(o.cc.Zin) + ') and its output impedance low (' + ohm(o.cc.Zout) + ').';
        else if (RL > 0 && RL < RC) note = '**Loaded common emitter.** The load is in parallel with $R_C$, so $r_c$ = ' + ohm(A.par(RC, RL)) + ' and the gain drops to ' + gainTxt(o.ce.Av) + '. A follower between the stage and the load would help.';
        else note = '**Common emitter.** Gain $-r_c/r\'_e$ = ' + gainTxt(h.Av) + ' — large and **inverted** — with a moderate input impedance (' + ohm(o.ce.Zin) + ') set mostly by $\\beta r\'_e$. It is the general-purpose voltage amplifier.';
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
      }

      /* ------------------------------------------------------- loop */
      const roRe = ctx.readout("$r'_e$ = 25 mV / $I_E$");
      const roAv = ctx.readout('$A_v$ (selected)', { color: 'var(--c-accent)' });
      const roZi = ctx.readout('$Z_{in}$ (selected)');
      const roZo = ctx.readout('$Z_{out}$ (selected)');
      const loop = ctx.loop(() => {
        const T = ctx.theme();
        c.clear();
        const W = c.W, H = c.H;
        if (wide(W)) {
          const cw = (W - 24) / 3;
          ['ce', 'cc', 'cb'].forEach((k, i) => drawCard(T, k, { x: 6 + i * (cw + 6), y: 6, w: cw, h: H - 12 }, true));
        } else {
          const ch = 36 + 158 + 8 + 86 + 10;
          drawCard(T, config, { x: 4, y: 4, w: W - 8, h: ch }, false);
          drawTable(T, { x: 4, y: ch + 12, w: W - 8, h: H - ch - 16 });
        }
        const h = res.out[config];
        roRe.set(ctx.fmt(res.re, 'Ω'));
        roAv.set(SHORT[config].split(' ')[0] + ': ' + gainTxt(h.Av));
        roZi.set(ohm(h.Zin));
        roZo.set(ohm(h.Zout));
        narrate();
      }, { autoplay: false });

      /* ------------------------------------------------------- controls */
      const segK = ctx.segmented({ label: 'Highlight', options: [['ce', 'CE'], ['cc', 'CC'], ['cb', 'CB']], value: config, onChange: (v) => { config = v; ctx.emit(state()); loop.redraw(); } });
      const selIE = ctx.select({ label: 'Emitter current $I_E$', options: IES.map((v) => [v, ctx.fmt(v, 'A')]), value: IE, onChange: (v) => { IE = Number(v); compute(); loop.redraw(); } });
      const selB = ctx.select({ label: 'Current gain $\\beta$', options: BETAS.map((v) => [v, String(v)]), value: beta, onChange: (v) => { beta = Number(v); compute(); loop.redraw(); } });
      const selRC = ctx.select({ label: 'Collector resistor $R_C$', options: RCS.map((v) => [v, ohm(v)]), value: RC, onChange: (v) => { RC = Number(v); compute(); loop.redraw(); } });
      const selRL = ctx.select({ label: 'Load $R_L$', options: RLS.map((v) => [v, v ? ohm(v) : 'none']), value: RL, onChange: (v) => { RL = Number(v); compute(); loop.redraw(); } });
      const selRs = ctx.select({ label: 'Source resistance $R_s$', options: RSS.map((v) => [v, v ? ohm(v) : '0 Ω (ideal)']), value: Rs, onChange: (v) => { Rs = Number(v); compute(); loop.redraw(); } });

      compute();
      return {
        state,
        set(p) {
          if (p.config && ['ce', 'cc', 'cb'].includes(p.config)) { config = p.config; segK.set(config); }
          if (p.IE != null) { IE = IES[A.nearestIndex(IES, Number(p.IE))]; selIE.input.value = String(IE); }
          if (p.beta != null) { beta = BETAS[A.nearestIndex(BETAS, Number(p.beta))]; selB.input.value = String(beta); }
          if (p.RC != null) { RC = RCS[A.nearestIndex(RCS, Number(p.RC))]; selRC.input.value = String(RC); }
          if (p.RL != null) { RL = RLS.includes(Number(p.RL)) ? Number(p.RL) : RL; selRL.input.value = String(RL); }
          if (p.Rs != null) { Rs = RSS.includes(Number(p.Rs)) ? Number(p.Rs) : Rs; selRs.input.value = String(Rs); }
          compute();
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
