/* Op-amp circuits III — power-supply sims
 *   series-regulator     (bench) a discrete op-amp series regulator: Zener reference, error amplifier, pass transistor,
 *                        output divider, and current limiting / foldback with a sense resistor and a second transistor.
 *                        Shows the V_out–I_L characteristic, the input ripple against the output, dropout and the
 *                        power the pass transistor has to get rid of.
 *   switching-regulator  (animation) buck, boost and inverting converters running in slow motion: switch, inductor
 *                        current, output ripple, efficiency, continuous or discontinuous conduction.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.oa3Kit;
  const AK = EL.ampKit;

  /* ======================================================================= series-regulator */
  const RL_LIST = [Infinity, 1000, 470, 220, 100, 47, 33, 22, 15, 10, 6.8, 4.7, 3.3, 2.2, 1, 0];
  const RSC_LIST = [0.33, 0.39, 0.47, 0.56, 0.68, 0.82, 1, 1.2, 1.5, 1.8, 2.2];
  const RS = 1.0; // source resistance of transformer + rectifier
  const CRES = 4700e-6; // reservoir capacitor
  const FR = 120; // ripple frequency: a full-wave rectifier on the 60 Hz AC line recharges the capacitor 120 times a second
  const VZ0 = 5.1, RZD = 5, RZ = 1000; // Zener reference: 5.1 V, dynamic resistance, feed resistor
  const R3 = 10000; // lower divider resistor
  const VOP = 1.5; // the error amplifier's output gets no closer than this to its supply (V_in)
  const IOPMAX = 0.025, BETA = 100; // op-amp output current limit and pass-transistor current gain
  const KFB = 0.888; // foldback divider ratio: with a 2.2 Ω sense resistor, about 1 A at 12 V out and 0.3 A into a short
  const VBE2 = 0.62; // Q2 turns on at this base-emitter voltage
  const vbe = (I) => 0.6 + 0.026 * Math.log(1 + Math.max(0, I) / 0.01);
  const vzOf = (Vin) => (Vin <= VZ0 ? Math.max(0, Vin) : VZ0 + ((Vin - VZ0) / (RZ + RZD)) * RZD);
  const izOf = (Vin) => Math.max(0, (Vin - VZ0) / (RZ + RZD));
  const fmtRL = (r) => (r === Infinity ? 'open (no load)' : r === 0 ? 'short circuit' : EL.util.fmt(r, 'Ω'));
  /** Mean (DC) and rms about the mean (AC) of fn over rows: what a multimeter reads on its two ranges. */
  function dcAc(rows, fn) {
    let m = 0, q = 0;
    rows.forEach((r) => (m += fn(r)));
    m /= rows.length || 1;
    rows.forEach((r) => (q += (fn(r) - m) ** 2));
    return { v: m, vac: Math.sqrt(q / (rows.length || 1)) };
  }
  /** The same, as a part's voltage and current. */
  function dcAcVI(rows, fv, fi) {
    const a = dcAc(rows, fv), b = dcAc(rows, fi);
    return { v: a.v, vac: a.vac, i: b.v, iac: b.vac };
  }

  /** Largest Q1 current the protection allows at output voltage V. */
  function iLimit(p, V) {
    let m = BETA * IOPMAX;
    if (p.prot === 'limit') m = Math.min(m, VBE2 / p.Rsc);
    else if (p.prot === 'foldback') m = Math.min(m, (VBE2 + Math.max(0, V) * (1 - KFB)) / (KFB * p.Rsc));
    return m;
  }

  /** DC operating point of the regulator for an instantaneous input voltage Vin. */
  function solvePoint(Vin, p) {
    const Rdiv = p.R2 + R3;
    const Vreg = (vzOf(Vin) * Rdiv) / R3;
    const rsc = p.prot === 'none' ? 0 : p.Rsc;
    const iq = (V) => (p.RL === Infinity ? 0 : p.RL === 0 ? 0 : V / p.RL) + V / Rdiv;
    const check = (V) => {
      const I = iq(V);
      if (I > iLimit(p, V) + 1e-12) return 'limit';
      if (V > Vin - VOP - vbe(I) - I * rsc) return 'dropout';
      return '';
    };
    if (p.RL === 0) {
      const I = iLimit(p, 0);
      return { V: 0, IL: I, IQ: I, mode: 'limit', Vreg };
    }
    let V = Vreg, mode = 'reg';
    const c = check(Vreg);
    if (c) {
      let lo = 0, hi = Vreg;
      for (let k = 0; k < 48; k++) {
        const m = (lo + hi) / 2;
        if (check(m)) hi = m;
        else lo = m;
      }
      V = lo;
      mode = check(Math.min(Vreg, lo + 1e-6)) || c;
    }
    const IL = p.RL === Infinity ? 0 : V / p.RL;
    return { V, IL, IQ: iq(V), mode, Vreg };
  }

  /** Whole-supply model: source sag and ripple (iterated with the load current), then the ripple strip. */
  function regModel(p, strip) {
    let Iin = 0.005, VinPk = p.Vnl, dV = 0;
    for (let it = 0; it < 5; it++) {
      VinPk = p.Vnl - Iin * RS;
      dV = Iin / (FR * CRES);
      const avg = solvePoint(VinPk - dV / 2, p);
      Iin = avg.IQ + izOf(VinPk - dV / 2) + 0.0015;
    }
    const VinAvg = VinPk - dV / 2;
    if (!strip) {
      const s = solvePoint(VinAvg, p);
      return { V: s.V, IL: s.IL, Vin: VinAvg };
    }
    const N = 300, Tr = 1 / FR;
    const pts = [];
    let sV = 0, sP = 0, sIL = 0, sIQ = 0, mn = Infinity, mx = -Infinity;
    let mode = 'reg';
    const rank = { reg: 0, dropout: 1, limit: 2 };
    const rsc = p.prot === 'none' ? 0 : p.Rsc;
    for (let k = 0; k < N; k++) {
      const t = ((k + 0.5) / N) * 3 * Tr;
      const ph = (t / Tr) % 1;
      const vin = ph < 0.12 ? VinPk - dV + (dV * ph) / 0.12 : VinPk - (dV * (ph - 0.12)) / 0.88;
      const s = solvePoint(vin, p);
      pts.push([t, vin, s.V]);
      sV += s.V;
      sIL += s.IL;
      sIQ += s.IQ;
      sP += Math.max(0, vin - s.V - s.IQ * rsc) * s.IQ;
      mn = Math.min(mn, s.V);
      mx = Math.max(mx, s.V);
      if (rank[s.mode] > rank[mode]) mode = s.mode;
    }
    const Vout = sV / N, IL = sIL / N, IQ = sIQ / N;
    const Pq1 = sP / N;
    const Pload = Vout * IL;
    const Iz = izOf(VinAvg);
    const Pin = VinAvg * (IQ + Iz + 0.0015);
    const Rdiv = p.R2 + R3;
    return {
      pts, Vout, IL, IQ, Pq1, Pload, eff: Pin > 0 ? Pload / Pin : 0, mode,
      Vin: VinAvg, VinPk, VinMin: VinPk - dV, ripIn: dV, ripOut: mx - mn < 1e-7 ? 0 : mx - mn,
      Vz: vzOf(VinAvg), Iz, Vset: (vzOf(VinAvg) * Rdiv) / R3,
    };
  }

  EL.sim('series-regulator', {
    title: 'Series voltage regulator with current limiting',
    kind: 'bench',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'Inside a linear series regulator: Zener reference, op-amp error amplifier, pass transistor and output divider, with current limiting or foldback. Change the input, the load and the set resistor; watch regulation, ripple rejection, dropout and the heat in the pass transistor.',
    howto:
      '* The op-amp compares a fraction of the output ($R_2$, $R_3$) with the Zener reference and drives the **pass transistor** Q1 until they are equal: $V_{out} = V_Z(1 + R_2/R_3)$.\n' +
      '* Turn the **load** from open circuit toward a short. The output stays put until the **current limit** (Q2 and $R_{sc}$) takes over; with **foldback** the current falls back as the output collapses, which protects Q1.\n' +
      '* The unregulated input comes from a full-wave rectifier and reservoir capacitor on the 60 Hz AC line, so its ripple repeats 120 times a second (every 8.3 ms); the lower plot shows three of those cycles.\n' +
      '* Lower the **unregulated input** until the ripple troughs come too close to the output: that is **dropout**, and the ripple breaks through to the output.\n' +
      '* Q1 drops $V_{in} - V_{out}$ at the full load current. Its power, $P = (V_{in} - V_{out})I$, is shown on the transistor and in the readouts.',
    defaults: { Vnl: 20, RL: 47, R2: 13000, prot: 'limit', Rsc: 0.68 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 760 ? 700 : Math.min(480, Math.max(420, w * 0.36))) });
      const g = c.g;
      let Vnl = Number(params.Vnl) || 20;
      let RL = params.RL === 'open' || params.RL === Infinity ? Infinity : Number(params.RL);
      if (!isFinite(RL) && RL !== Infinity) RL = 47;
      let R2 = Number(params.R2) || 13000;
      let prot = ['none', 'limit', 'foldback'].includes(params.prot) ? params.prot : 'limit';
      let Rsc = Number(params.Rsc) || 0.68;
      if (prot === 'foldback' && Rsc < 1.5) Rsc = 2.2;
      let m = null, curve = [];
      let phase = 0, lastNote = '';
      const P = () => ({ Vnl, RL, R2, prot, Rsc });
      const rlIndex = (r) => {
        if (r === Infinity) return 0;
        if (r <= 0) return RL_LIST.length - 1;
        let bi = 1;
        for (let i = 1; i < RL_LIST.length - 1; i++) if (Math.abs(Math.log(RL_LIST[i] / r)) < Math.abs(Math.log(RL_LIST[bi] / r))) bi = i;
        return bi;
      };
      RL = RL_LIST[rlIndex(RL)];

      function compute() {
        m = regModel(P(), true);
        // output characteristic: sweep the load from open to short
        curve = [];
        const base = P();
        const loads = [Infinity];
        for (let k = 0; k <= 70; k++) loads.push(5000 * Math.pow(10, (-k / 70) * 5));
        loads.push(0);
        loads.forEach((r) => {
          const q = regModel(Object.assign({}, base, { RL: r }), false);
          curve.push([q.IL, q.V]);
        });
      }

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const lw = Math.round(W * 0.52);
          const th = Math.round((H - 18) * 0.52);
          return { sch: { x: 6, y: 6, w: lw - 6, h: H - 12 }, chr: { x: lw + 6, y: 6, w: W - lw - 12, h: th }, strip: { x: lw + 6, y: th + 12, w: W - lw - 12, h: H - th - 18 } };
        }
        return { sch: { x: 4, y: 4, w: W - 8, h: 290 }, chr: { x: 4, y: 300, w: W - 8, h: 200 }, strip: { x: 4, y: 506, w: W - 8, h: H - 510 } };
      }

      function drawSchematic(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'SERIES REGULATOR' });
        const inner = { x: b.x + 6, y: b.y + 18, w: b.w - 12, h: b.h - 22 };
        const wide = c.W >= 760;
        K.scaled(g, inner, wide ? 480 : 440, 320, (v) => drawInside(T, v, wide), 1.3, 0.7);
      }

      function drawInside(T, v, wide) {
        const wc = T.wire;
        const ox = v.x + Math.max(0, (v.w - (wide ? 480 : 440)) / 2);
        const oy = v.y + Math.max(0, (v.h - 320) / 2);
        const X = (x) => ox + x, Y = (y) => oy + y;
        const yR = 40, yOut = 200, yGnd = 300, yFb = 252;
        const xZ = 100, xOp = 140, xQ = 300, xDiv = 360, xL = wide ? 440 : 406;
        const hasQ2 = prot !== 'none';
        // the multimeter: DC = average, AC = ripple rms, over the samples of the ripple strip ([t, V_in, V_out])
        const Rdiv = R2 + R3;
        const rsc = hasQ2 ? Rsc : 0;
        const iq = (r) => (RL === 0 ? iLimit(P(), 0) : (RL === Infinity ? 0 : r[2] / RL) + r[2] / Rdiv);
        const rows = m.pts;
        const nIn = dcAc(rows, (r) => r[1]), nOut = dcAc(rows, (r) => r[2]);
        const nB = { v: Math.min(m.Vin - VOP, m.Vout + vbe(m.IQ) + m.IQ * rsc), vac: dcAc(rows, (r) => Math.min(r[1] - VOP, r[2] + vbe(iq(r)) + iq(r) * rsc)).vac };
        const res = (r, o) => Object.assign({ len: r.len, color: T.analog, width: 2.2, ohms: r.ohms }, o);
        // power-path current (dots), speed and size from the Q1 current
        const iRel = K.clamp(m.IQ / 1.5, 0, 1);
        const path = [[X(76), Y(yR)], [X(xQ), Y(yR)], [X(xQ), Y(yOut)], [X(xL), Y(yOut)], [X(xL), Y(yGnd - 8)]];
        // unregulated source block
        g.save();
        D.roundRect(g, X(6), Y(14), 70, 56, 8);
        g.fillStyle = K.alpha(T.warn, 0.12);
        g.fill();
        g.strokeStyle = T.warn;
        g.lineWidth = 1.6;
        g.stroke();
        g.restore();
        D.label(g, 'unregulated', X(41), Y(26), { align: 'center', size: 10, bold: true, color: T.warn });
        D.label(g, K.num(m.Vin, 3) + ' V', X(41), Y(43), { align: 'center', size: 12.5, bold: true, mono: true, color: T.ink });
        D.label(g, '± ' + K.num(m.ripIn / 2, 2) + ' V ripple', X(41), Y(59), { align: 'center', size: 9, color: T.muted });
        D.wire(g, [[X(76), Y(yR)], [X(xQ), Y(yR)], [X(xQ), Y(66)]], Object.assign({ color: wc }, nIn));
        // Zener reference
        D.dot(g, X(xZ), Y(yR), 3);
        D.resistor(g, X(xZ), Y(yR), X(xZ), Y(135), res({ len: 36, ohms: RZ }, dcAcVI(rows, (r) => r[1] - vzOf(r[1]), (r) => izOf(r[1]))));
        D.label(g, 'R_Z', X(xZ - 12), Y(88), { align: 'right', size: 12, bold: true, color: T.analog });
        D.diode(g, X(xZ), Y(yGnd - 8), X(xZ), Y(135), Object.assign({ len: 24, zener: true, color: T.field }, dcAcVI(rows, (r) => -vzOf(r[1]), (r) => -izOf(r[1]))));
        D.ground(g, X(xZ), Y(yGnd));
        D.label(g, 'V_Z ' + K.num(m.Vz, 3) + ' V', X(xZ - 14), Y(220), { align: 'right', size: 11.5, bold: true, mono: true, color: T.field });
        D.dot(g, X(xZ), Y(135), 3);
        // error amplifier: + gets the reference, − gets the divider
        const pins = D.opamp(g, X(xOp), Y(150), { w: 60, h: 60, flip: true, supplies: false });
        D.wire(g, [[X(xZ), Y(135)], pins.inP], Object.assign({ color: wc }, dcAc(rows, (r) => vzOf(r[1]))));
        D.label(g, 'error amp', X(xOp + 26), Y(110), { align: 'center', size: 10.5, bold: true, color: T.muted });
        D.wire(g, [pins.inM, [X(126), pins.inM[1]], [X(126), Y(yFb)], [X(xDiv), Y(yFb)]], Object.assign({ color: wc }, dcAc(rows, (r) => (r[2] * R3) / Rdiv)));
        // op-amp output → Q1 base
        const s1 = 19;
        const q1x = xQ - 0.42 * s1;
        D.wire(g, [pins.out, [X(214), Y(150)], [X(214), Y(95)], [X(q1x - s1 - 10), Y(95)]], Object.assign({ color: wc }, nB));
        const heatK = K.clamp(m.Pq1 / 20, 0, 1);
        D.flow(g, path, phase * (8 + 60 * iRel), { spacing: 20, r: 2 + 2 * iRel, kind: 'conventional', color: K.alpha(T.analog, 0.35 + 0.65 * iRel) });
        AK.bjt(g, X(q1x), Y(95), s1, T, { glow: heatK, fill: heatK > 0.05 ? K.heat(heatK, T) : T.simBg });
        D.label(g, 'Q1', X(q1x - 4), Y(66), { align: 'right', size: 12, bold: true, color: T.ink });
        D.label(g, 'pass', X(q1x - 4), Y(52), { align: 'right', size: 9.5, color: T.muted });
        D.label(g, 'V_B ' + K.num(Math.min(m.Vin - VOP, m.Vout + vbe(m.IQ) + m.IQ * (hasQ2 ? Rsc : 0)), 3) + ' V', X(222), Y(84), { size: 10, mono: true, color: T.muted });
        // sense resistor and Q2 (current limit) or a plain wire
        if (hasQ2) {
          D.wire(g, [[X(xQ), Y(124)], [X(xQ), Y(134)]], Object.assign({ color: wc }, dcAc(rows, (r) => r[2] + iq(r) * Rsc)));
          D.resistor(g, X(xQ), Y(134), X(xQ), Y(yOut), res({ len: 34, ohms: Rsc }, dcAcVI(rows, (r) => iq(r) * Rsc, iq)));
          D.label(g, 'R_{sc}', X(xQ + 10), Y(160), { size: 12, bold: true, color: T.analog });
          D.label(g, K.eng(Rsc, 'Ω'), X(xQ + 10), Y(176), { size: 10.5, mono: true, color: T.muted });
          const s2 = 13, q2x = 262;
          const q2on = m.mode === 'limit';
          const pinsQ2 = AK.bjt(g, X(q2x), Y(134), s2, T, { mirror: true, glow: q2on ? 0.9 : 0 });
          D.wire(g, [pinsQ2.b, [X(xQ), Y(134)]], { color: wc });
          D.wire(g, [pinsQ2.c, [pinsQ2.c[0], Y(95)]], { color: wc });
          D.wire(g, [pinsQ2.e, [pinsQ2.e[0], Y(yOut)], [X(xQ), Y(yOut)]], Object.assign({ color: wc }, nOut));
          D.dot(g, pinsQ2.c[0], Y(95), 3);
          D.dot(g, X(xQ), Y(134), 3);
          D.label(g, 'Q2', pinsQ2.c[0] - 9, Y(134), { align: 'right', size: 12, bold: true, color: q2on ? T.bad : T.ink });
          if (prot === 'foldback') D.label(g, 'foldback', X(252), Y(186), { align: 'right', size: 10, bold: true, color: T.muted });
        } else D.wire(g, [[X(xQ), Y(124)], [X(xQ), Y(yOut)]], Object.assign({ color: wc }, nOut));
        // output rail, divider, load
        D.wire(g, [[X(xQ), Y(yOut)], [X(xL), Y(yOut)]], Object.assign({ color: wc }, nOut));
        D.dot(g, X(xQ), Y(yOut), 3);
        D.dot(g, X(xDiv), Y(yOut), 3);
        D.resistor(g, X(xDiv), Y(yOut), X(xDiv), Y(yFb), res({ len: 32, ohms: R2 }, dcAcVI(rows, (r) => (r[2] * R2) / Rdiv, (r) => r[2] / Rdiv)));
        D.resistor(g, X(xDiv), Y(yFb), X(xDiv), Y(yGnd - 8), res({ len: 30, ohms: R3 }, dcAcVI(rows, (r) => (r[2] * R3) / Rdiv, (r) => r[2] / Rdiv)));
        D.ground(g, X(xDiv), Y(yGnd));
        D.dot(g, X(xDiv), Y(yFb), 3);
        D.label(g, 'R_2 ' + K.eng(R2, 'Ω'), X(xDiv - 10), Y(226), { align: 'right', size: 10.5, bold: true, color: T.analog });
        D.label(g, 'R_3 10 kΩ', X(xDiv - 10), Y(277), { align: 'right', size: 10.5, bold: true, color: T.analog });
        if (RL === Infinity) {
          D.wire(g, [[X(xL), Y(yOut)], [X(xL), Y(yOut + 22)]], Object.assign({ color: wc }, nOut));
          D.label(g, 'no load', X(xL), Y(yOut + 36), { align: 'center', size: 10.5, color: T.muted });
        } else if (RL === 0) {
          D.wire(g, [[X(xL), Y(yOut)], [X(xL), Y(yGnd - 8)]], { color: T.bad, width: 3 });
          D.label(g, 'SHORT', X(xL - 8), Y(240), { align: 'right', size: 11, bold: true, color: T.bad });
          D.ground(g, X(xL), Y(yGnd));
        } else {
          D.resistor(g, X(xL), Y(yOut), X(xL), Y(yGnd - 8), res({ len: 40, ohms: RL }, dcAcVI(rows, (r) => r[2], (r) => r[2] / RL)));
          D.ground(g, X(xL), Y(yGnd));
          D.label(g, 'R_L', X(xL + 10), Y(242), { size: 12, bold: true, color: T.analog });
          D.label(g, EL.util.fmt(RL, 'Ω'), X(xL + 10), Y(258), { size: 10.5, mono: true, color: T.muted });
        }
        // value boxes
        const modeCol = m.mode === 'reg' ? T.good : m.mode === 'dropout' ? T.warn : T.bad;
        if (wide) {
          K.valueBox(g, X(340), Y(46), 92, 30, 'P(Q1)', ctx.fmt(m.Pq1, 'W'), heatK > 0.5 ? T.bad : heatK > 0.1 ? T.warn : null);
          K.valueBox(g, X(340), Y(82), 92, 30, 'V_{out}', K.num(m.Vout, 4) + ' V', modeCol);
          K.valueBox(g, X(340), Y(118), 92, 30, 'I_L', ctx.fmt(m.IL, 'A'), null);
        } else {
          D.label(g, ctx.fmt(m.Pq1, 'W'), X(q1x + s1 + 8), Y(80), { size: 12, bold: true, mono: true, color: heatK > 0.1 ? T.bad : T.muted });
          D.label(g, K.num(m.Vout, 4) + ' V', X(xL + 4), Y(yOut - 30), { align: 'right', size: 12, bold: true, mono: true, color: modeCol });
        }
        D.label(g, 'V_{out}', X(xL + 4), Y(yOut - 12), { align: 'right', size: 11.5, bold: true, color: T.trace2 });
      }

      function drawCharacteristic(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'OUTPUT CHARACTERISTIC — V_{out} against I_L' });
        const r = { x: b.x + 46, y: b.y + 30, w: b.w - 60, h: b.h - 70 };
        let imax = 0;
        curve.forEach((p) => (imax = Math.max(imax, p[0])));
        imax = K.ceil125(Math.max(0.1, imax * 1.1));
        const vmax = Math.max(5, Math.ceil((Vnl + 1) / 5) * 5);
        const ax = D.axes(g, r, { x: [0, imax], y: [0, vmax], ticksX: 5, ticksY: 5, fmtX: (x) => K.num(x, 3), fmtY: (y) => Math.round(y) + ' V', xLabel: 'load current I_L (A)' });
        // load line V = I·R_L
        if (RL !== Infinity && RL > 0) {
          const iEnd = Math.min(imax, vmax / RL);
          K.dashed(g, ax.X(0), ax.Y(0), ax.X(iEnd), ax.Y(iEnd * RL), K.alpha(T.muted, 0.8), [5, 4], 1.3);
          D.label(g, 'load line', ax.X(iEnd) - 4, ax.Y(iEnd * RL) + (iEnd < imax ? 12 : -10), { align: 'right', size: 10, color: T.muted });
        }
        // set point
        K.dashed(g, r.x, ax.Y(m.Vset), r.x + r.w, ax.Y(m.Vset), K.alpha(T.good, 0.7), [3, 4], 1);
        g.save();
        g.beginPath();
        g.rect(r.x, r.y - 2, r.w + 2, r.h + 4);
        g.clip();
        D.plot(g, ax, curve, { color: T.accent, width: 2.6 });
        g.restore();
        const ox = ax.X(m.IL), oy = ax.Y(m.Vout);
        g.save();
        g.fillStyle = T.bad;
        g.beginPath();
        g.arc(ox, oy, 5.5, 0, Math.PI * 2);
        g.fill();
        g.restore();
        const txt = K.num(m.Vout, 3) + ' V, ' + ctx.fmt(m.IL, 'A');
        const ty = oy - 13 < r.y + 8 ? oy + 14 : oy > r.y + r.h - 26 ? oy - 30 : oy - 13;
        K.tag(g, txt, K.clamp(ox + 9, r.x + 4, r.x + r.w - 96), ty, { size: 10.5, bold: true, mono: true, color: T.bad });
        if (prot !== 'none') {
          const isc = iLimit(P(), 0);
          D.label(g, 'I_{sc} ' + ctx.fmt(isc, 'A'), ax.X(isc) + 5, ax.Y(0) - 10, { size: 10, bold: true, color: T.muted });
        }
      }

      function drawStrip(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'INPUT (with ripple) AND OUTPUT — 25 ms' });
        const r = { x: b.x + 46, y: b.y + 28, w: b.w - 60, h: b.h - 52 };
        const vmax = Math.max(5, Math.ceil((Vnl + 1) / 5) * 5);
        const ax = D.axes(g, r, { x: [0, 25], y: [0, vmax], ticksX: 5, ticksY: 5, fmtX: (x) => Math.round(x) + ' ms', fmtY: (y) => Math.round(y) + ' V' });
        D.plot(g, ax, m.pts.map((p) => [p[0] * 1000, p[1]]), { color: T.trace1, width: 2.2 });
        D.plot(g, ax, m.pts.map((p) => [p[0] * 1000, p[2]]), { color: T.trace2, width: 2.4 });
        K.tag(g, 'V_{in}', r.x + r.w - 4, ax.Y(m.VinPk) - 10, { align: 'right', size: 10.5, bold: true, color: T.trace1 });
        K.tag(g, 'V_{out}  ripple ' + ctx.fmt(m.ripOut, 'V') + ' p-p', r.x + 6, Math.min(r.y + r.h - 8, ax.Y(m.Vout) + 13), { size: 10.5, bold: true, color: T.trace2 });
      }

      function narrate() {
        let s;
        const head = m.VinMin - m.Vout;
        if (m.mode === 'limit' && RL === 0) s = prot === 'none' ? 'A **short circuit** with no protection: only the op-amp’s output current (times Q1’s β) limits the current, and Q1 has the whole input voltage across it — **' + ctx.fmt(m.Pq1, 'W') + '**. A real transistor would fail in moments.' : prot === 'foldback' ? 'Short circuit with **foldback**: as the output collapsed the current limit fell back to ' + ctx.fmt(m.IQ, 'A') + ', so Q1 dissipates only ' + ctx.fmt(m.Pq1, 'W') + ' while the fault lasts.' : 'Short circuit with **constant-current limiting**: Q2 turns on when $I R_{sc}$ reaches about 0.6 V and steals Q1’s base drive, holding the current at ' + ctx.fmt(m.IQ, 'A') + '. Q1 now has nearly all the input across it: ' + ctx.fmt(m.Pq1, 'W') + '.';
        else if (m.mode === 'limit') s = 'The load wants more current than the limit allows, so the regulator turns into a **current source**: the output drops to ' + K.num(m.Vout, 3) + ' V. ' + (prot === 'foldback' ? 'With foldback the limit gets smaller as the output falls.' : 'Q2 is diverting Q1’s base current.');
        else if (m.mode === 'dropout') s = '**Dropout**: in the ripple troughs the input (' + K.num(m.VinMin, 3) + ' V) is too close to the output for Q1 and the op-amp, so the ripple breaks through (' + ctx.fmt(m.ripOut, 'V') + ' p-p). Raise the input or ask for less output.';
        else s = 'Regulating: the error amplifier holds $V_{out} = V_Z(1 + R_2/R_3)$ = ' + K.num(m.Vout, 4) + ' V. The ' + K.num(m.ripIn, 2) + ' V of input ripple shrinks to ' + ctx.fmt(m.ripOut, 'V') + ' at the output, with ' + K.num(head, 3) + ' V of headroom in the troughs. Q1 drops the difference and turns it into ' + ctx.fmt(m.Pq1, 'W') + ' of heat.';
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const Lo = layout();
        drawSchematic(T, Lo.sch);
        drawCharacteristic(T, Lo.chr);
        drawStrip(T, Lo.strip);
        narrate();
        roV.set(K.num(m.Vout, 4) + ' V');
        roI.set(ctx.fmt(m.IL, 'A'));
        roVin.set(K.num(m.Vin, 3) + ' V, ' + K.num(m.ripIn, 2) + ' V p-p');
        roP.set(ctx.fmt(m.Pq1, 'W'));
        roE.set(m.IL > 0 ? Math.round(m.eff * 100) + ' %' : '—');
        roS.set(m.mode === 'reg' ? 'regulating' : m.mode === 'dropout' ? 'dropout' : 'current limit');
      }
      const loop = ctx.loop((dt) => {
        if (dt > 0) phase += dt;
        draw();
      });
      ctx.playbar(loop, { reset: () => { phase = 0; } });
      const gS = ctx.group('Supply and load');
      const sVnl = ctx.slider({ label: 'Unregulated input (no load)', group: gS, min: 12, max: 30, step: 0.5, value: Vnl, fmt: (x) => K.num(x, 3) + ' V', onInput: (x) => { Vnl = x; changed(); } });
      const sRL = ctx.slider({ label: 'Load $R_L$', group: gS, min: 0, max: RL_LIST.length - 1, step: 1, value: rlIndex(RL), fmt: (k) => fmtRL(RL_LIST[k]), onInput: (k) => { RL = RL_LIST[k]; changed(); } });
      const gR = ctx.group('Regulator');
      const sR2 = ctx.slider({ label: '$R_2$ (sets $V_{out}$)', group: gR, min: 0, max: 22000, step: 100, value: R2, fmt: (x) => K.eng(x, 'Ω'), onInput: (x) => { R2 = x; changed(); } });
      const segP = ctx.segmented({ label: 'Protection', group: gR, options: [['none', 'None'], ['limit', 'Current limit'], ['foldback', 'Foldback']], value: prot, onChange: (x) => { prot = x; autoRsc(); sync(); changed(); } });
      const sRsc = ctx.slider({ label: 'Sense resistor $R_{sc}$', group: gR, min: 0, max: RSC_LIST.length - 1, step: 1, value: K.nearestIndex(RSC_LIST, Rsc), fmt: (k) => K.eng(RSC_LIST[k], 'Ω') + (prot === 'foldback' ? ' → short ' + K.num(VBE2 / (KFB * RSC_LIST[k]), 2) + ' A' : ' → ' + K.num(VBE2 / RSC_LIST[k], 2) + ' A'), onInput: (k) => { Rsc = RSC_LIST[k]; changed(); } });
      const roV = ctx.readout('$V_{out}$', { color: 'var(--c-accent)' });
      const roI = ctx.readout('Load current');
      const roVin = ctx.readout('$V_{in}$ (average, ripple)');
      const roP = ctx.readout('Power in Q1', { color: 'var(--c-bad)' });
      const roE = ctx.readout('Efficiency');
      const roS = ctx.readout('Status', { color: 'var(--c-field)' });
      /** A foldback network is designed around a larger sense resistor than plain limiting. */
      function autoRsc() {
        if (prot === 'foldback' && Rsc < 1.5) Rsc = 2.2;
        else if (prot === 'limit' && Rsc > 1.5) Rsc = 0.68;
      }
      function sync() {
        sRsc.style.display = prot === 'none' ? 'none' : '';
        sRsc.set(K.nearestIndex(RSC_LIST, Rsc));
      }
      function changed() {
        compute();
        lastNote = '';
        loop.redraw();
        ctx.emit(state());
      }
      compute();
      sync();
      function state() {
        const p = P();
        const isc = iLimit(p, 0);
        const ilim = iLimit(p, m.Vset);
        return {
          Vnl, RL, R2, prot, Rsc, Vin: m.Vin, VinMin: m.VinMin, Vout: m.Vout, IL: m.IL, Vset: m.Vset, Vz: m.Vz, Iz: m.Iz,
          Pq1: m.Pq1, Pload: m.Pload, eff: m.eff, mode: m.mode, Ilim: ilim, Isc: isc, ripIn: m.ripIn, ripOut: m.ripOut,
          headroom: m.Vin - m.Vout,
        };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.Vnl != null) { Vnl = Number(p.Vnl); sVnl.set(Vnl); }
          if (p.RL != null) {
            RL = p.RL === 'open' || p.RL === Infinity ? Infinity : p.RL === 'short' ? 0 : Number(p.RL);
            RL = RL_LIST[rlIndex(RL)];
            sRL.set(rlIndex(RL));
          }
          if (p.R2 != null) { R2 = Number(p.R2); sR2.set(R2); }
          if (p.prot) { prot = p.prot; segP.set(prot); if (p.Rsc == null) autoRsc(); sync(); }
          if (p.Rsc != null) { Rsc = Number(p.Rsc); sRsc.set(K.nearestIndex(RSC_LIST, Rsc)); }
          changed();
        },
        destroy() {},
      };
    },
  });

  /* ======================================================================= switching-regulator */
  const SW = { C: 100e-6, ESR: 0.03, RON: 0.08, DCR: 0.05, VD: 0.45, NS: 400 };
  const SW_RL = [2.2, 3.3, 4.7, 6.8, 10, 15, 22, 33, 47, 68, 100];
  const SW_L = [22e-6, 47e-6, 100e-6, 220e-6];
  const SW_F = [25e3, 50e3, 100e3, 200e3];

  /** One converter: returns {step(x, on) → x', iIn, iOut, vo}. State x = [iL, vC]. */
  function converter(p) {
    const T = 1 / p.fsw, dt = T / SW.NS;
    const nOn = Math.round(p.D * SW.NS);
    const L = p.L, C = SW.C, RL = p.RL, ESR = SW.ESR;
    const vout = (v, iN) => ((v + ESR * iN) * RL) / (RL + ESR);
    /** Derivatives for switch state `on`. Returns [di, dv, iN (current into the output node), iIn]. */
    function f(i, v, on) {
      let di, iN, iIn;
      if (p.topo === 'buck') {
        if (on) { iN = i; const vo = vout(v, iN); di = (p.Vin - i * (SW.RON + SW.DCR) - vo) / L; iIn = i; }
        else { iN = i; const vo = vout(v, iN); di = (-SW.VD - i * SW.DCR - vo) / L; iIn = 0; }
      } else if (p.topo === 'boost') {
        if (on) { iN = 0; di = (p.Vin - i * (SW.RON + SW.DCR)) / L; }
        else { iN = i; const vo = vout(v, iN); di = (p.Vin - i * SW.DCR - SW.VD - vo) / L; }
        iIn = i;
      } else {
        if (on) { iN = 0; di = (p.Vin - i * (SW.RON + SW.DCR)) / L; iIn = i; }
        else { iN = i; const vo = vout(v, iN); di = (-vo - SW.VD - i * SW.DCR) / L; iIn = 0; }
      }
      if (!on && i <= 0 && di < 0) { di = 0; iN = 0; }
      const vo = vout(v, iN);
      const dv = (iN - vo / RL) / C;
      return [di, dv, iN, iIn, vo];
    }
    function step(x, on) {
      const a = f(x[0], x[1], on);
      const i1 = x[0] + a[0] * dt, v1 = x[1] + a[1] * dt;
      const b = f(Math.max(0, i1), v1, on);
      let i = x[0] + 0.5 * (a[0] + b[0]) * dt;
      const v = x[1] + 0.5 * (a[1] + b[1]) * dt;
      if (!on && i < 0) i = 0;
      return [i, v];
    }
    function period(x, rec) {
      let s = x.slice();
      for (let k = 0; k < SW.NS; k++) {
        const on = k < nOn;
        if (rec) {
          const q = f(s[0], s[1], on);
          rec.push({ t: k * dt, on, i: s[0], vo: q[4], iIn: q[3] });
        }
        s = step(s, on);
      }
      return s;
    }
    return { period, T, dt, nOn };
  }

  function solveConverter(p) {
    const cv = converter(p);
    const D_ = p.D;
    let v0 = p.topo === 'buck' ? D_ * p.Vin : p.topo === 'boost' ? p.Vin / (1 - D_) : (D_ * p.Vin) / (1 - D_);
    let i0 = p.topo === 'buck' ? v0 / p.RL : v0 / (p.RL * (1 - D_));
    let x = [Math.max(0, i0 * 0.9), v0];
    // shooting: find x with period(x) = x (Newton, finite-difference Jacobian)
    let ok = false;
    for (let it = 0; it < 30; it++) {
      const y = cv.period(x);
      const F = [y[0] - x[0], y[1] - x[1]];
      if (Math.abs(F[0]) < 1e-7 * Math.max(1, Math.abs(x[0])) && Math.abs(F[1]) < 1e-8 * Math.max(1, Math.abs(x[1]))) { ok = true; break; }
      const hi = 1e-5 * Math.max(0.1, Math.abs(x[0])), hv = 1e-5 * Math.max(0.1, Math.abs(x[1]));
      const yi = cv.period([x[0] + hi, x[1]]);
      const yv = cv.period([x[0], x[1] + hv]);
      const J = [[(yi[0] - y[0]) / hi - 1, (yv[0] - y[0]) / hv], [(yi[1] - y[1]) / hi, (yv[1] - y[1]) / hv - 1]];
      const det = J[0][0] * J[1][1] - J[0][1] * J[1][0];
      if (!isFinite(det) || Math.abs(det) < 1e-14) break;
      let di = (J[1][1] * F[0] - J[0][1] * F[1]) / det;
      let dvv = (-J[1][0] * F[0] + J[0][0] * F[1]) / det;
      x = [Math.max(0, x[0] - di), Math.max(0, x[1] - dvv)];
    }
    if (!ok) for (let k = 0; k < 3000; k++) x = cv.period(x);
    const rec = [];
    cv.period(x, rec);
    let sV = 0, sI = 0, sPin = 0, sPo = 0, iMin = Infinity, iMax = -Infinity, vMin = Infinity, vMax = -Infinity;
    rec.forEach((r) => {
      sV += r.vo; sI += r.i; sPin += p.Vin * r.iIn; sPo += (r.vo * r.vo) / p.RL;
      iMin = Math.min(iMin, r.i); iMax = Math.max(iMax, r.i); vMin = Math.min(vMin, r.vo); vMax = Math.max(vMax, r.vo);
    });
    const n = rec.length;
    const sign = p.topo === 'inverting' ? -1 : 1;
    const ideal = p.topo === 'buck' ? D_ * p.Vin : p.topo === 'boost' ? p.Vin / (1 - D_) : (-D_ * p.Vin) / (1 - D_);
    return {
      rec, T: cv.T, Vout: (sign * sV) / n, Vmag: sV / n, Videal: ideal, IL: sI / n, iMin, iMax, dIL: iMax - iMin, dV: vMax - vMin,
      Pin: sPin / n, Pout: sPo / n, eff: sPin > 0 ? sPo / sPin : 0, ccm: iMin > 1e-3, Iin: sPin / n / p.Vin,
    };
  }

  EL.sim('switching-regulator', {
    title: 'Switching regulators: buck, boost and inverting',
    kind: 'animation',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'A switch, an inductor, a diode and a capacitor convert one DC voltage to another with very little loss. Run buck, boost and inverting converters in slow motion and see how the duty cycle sets the output.',
    howto:
      '* The **switch** turns on for a fraction $D$ of every cycle (the **duty cycle**). While it is on the inductor stores energy; while it is off the inductor pushes its current on through the **diode**.\n' +
      '* **Buck** (step-down): $V_{out} \\approx D\\,V_{in}$. **Boost** (step-up): $V_{out} \\approx V_{in}/(1-D)$. **Inverting**: $V_{out} \\approx -D\\,V_{in}/(1-D)$.\n' +
      '* The plots show two switching cycles: the switch drive, the triangular inductor current and the small output ripple. The animation runs about a hundred thousand times slower than the real circuit.\n' +
      '* Raise $R_L$ (less load) or lower $L$ until the inductor current reaches zero each cycle: the converter enters **discontinuous** mode and the simple formulas stop holding.',
    defaults: { topo: 'buck', D: 0.42, Vin: 12, RL: 10, L: 100e-6, fsw: 100e3 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 760 ? 640 : Math.min(450, Math.max(390, w * 0.33))) });
      const g = c.g;
      let topo = ['buck', 'boost', 'inverting'].includes(params.topo) ? params.topo : 'buck';
      let Dc = K.clamp(Number(params.D) || 0.42, 0.05, 0.9);
      let Vin = Number(params.Vin) || 12;
      let RL = Number(params.RL) || 10;
      let L = Number(params.L) || 100e-6;
      let fsw = Number(params.fsw) || 100e3;
      let r = null;
      let tau = 0, lastNote = '';
      const P = () => ({ topo, D: Dc, Vin, RL, L, fsw });

      function compute() {
        r = solveConverter(P());
      }
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const lw = Math.round(W * 0.47);
          return { sch: { x: 6, y: 6, w: lw - 6, h: H - 12 }, wav: { x: lw + 6, y: 6, w: W - lw - 12, h: H - 12 } };
        }
        return { sch: { x: 4, y: 4, w: W - 8, h: 250 }, wav: { x: 4, y: 260, w: W - 8, h: H - 264 } };
      }
      /** The sample at animation time tau (two periods shown, one period every 2.5 s). */
      function now() {
        const n = r.rec.length;
        const k = Math.floor(((tau / 2.5) % 1) * n) % n;
        return r.rec[k];
      }

      function drawSchematic(T, b) {
        const names = { buck: 'BUCK (STEP-DOWN) CONVERTER', boost: 'BOOST (STEP-UP) CONVERTER', inverting: 'INVERTING (BUCK-BOOST) CONVERTER' };
        K.panel(g, b.x, b.y, b.w, b.h, { title: names[topo] });
        const inner = { x: b.x + 6, y: b.y + 20, w: b.w - 12, h: b.h - 26 };
        K.scaled(g, inner, 440, 230, (v) => drawCircuit(T, v), 1.4, 0.8);
      }

      function drawCircuit(T, v) {
        const wc = T.wire;
        const ox = v.x + Math.max(0, (v.w - 440) / 2), oy = v.y + Math.max(0, (v.h - 230) / 2);
        const X = (x) => ox + x, Y = (y) => oy + y;
        const yT = 56, yB = 190;
        const xS = 40, xX = 190, xO = 300, xC = 330, xR = 400;
        const s = now();
        const on = s.on;
        const iRel = K.clamp(s.i / Math.max(1e-6, r.iMax), 0, 1);
        const onCol = T.accent, offCol = T.field;
        // the present values, for the multimeter: the output node, the switch node X and the current into the output
        const out = topo === 'inverting' ? -s.vo : s.vo;
        const iN = topo === 'buck' || !on ? s.i : 0;
        const conducting = s.i > 0;
        let vX;
        if (topo === 'buck') vX = on ? Vin - s.i * SW.RON : conducting ? -SW.VD : s.vo;
        else if (topo === 'boost') vX = on ? s.i * SW.RON : conducting ? s.vo + SW.VD : Vin;
        else vX = on ? Vin - s.i * SW.RON : conducting ? -s.vo - SW.VD : 0;
        const iS = on ? s.i : 0, iD = !on ? s.i : 0;
        // source
        D.wire(g, [[X(xS), Y(yT)], [X(xS), Y(100)]], { color: wc, v: Vin });
        D.battery(g, X(xS), Y(100), X(xS), Y(146), { v: Vin, i: -s.iIn });
        D.wire(g, [[X(xS), Y(146)], [X(xS), Y(yB)]], { color: wc });
        D.label(g, 'V_{in}', X(xS + 24), Y(116), { size: 12, bold: true, color: T.ink });
        D.label(g, K.num(Vin, 3) + ' V', X(xS + 24), Y(133), { size: 11, mono: true, color: T.muted });
        // ground rail and load
        D.wire(g, [[X(xS), Y(yB)], [X(xR), Y(yB)]], { color: wc });
        D.ground(g, X(250), Y(yB + 12));
        D.wire(g, [[X(250), Y(yB)], [X(250), Y(yB + 4)]], { color: wc });
        D.wire(g, [[X(xO), Y(yT)], [X(xR), Y(yT)]], { color: wc, v: out });
        D.capacitor(g, X(xC), Y(yT), X(xC), Y(yB), { color: T.good, gap: 8, plate: 12, v: out, i: topo === 'inverting' ? s.vo / RL - iN : iN - s.vo / RL });
        D.resistor(g, X(xR), Y(yT), X(xR), Y(yB), { len: 40, color: T.analog, width: 2.2, ohms: RL, v: out, i: out / RL });
        D.dot(g, X(xC), Y(yT), 3);
        D.dot(g, X(xC), Y(yB), 3);
        D.label(g, 'C', X(xC - 14), Y(110), { align: 'right', size: 12, bold: true, color: T.good });
        D.label(g, '100 µF', X(xC - 14), Y(126), { align: 'right', size: 10, mono: true, color: T.muted });
        D.label(g, 'R_L', X(xR - 14), Y(114), { align: 'right', size: 12, bold: true, color: T.analog });
        D.label(g, EL.util.fmt(RL, 'Ω'), X(xR - 14), Y(130), { align: 'right', size: 10, mono: true, color: T.muted });
        D.label(g, 'V_{out} ' + (topo === 'inverting' ? '−' : '') + K.num(r.Vmag, 3) + ' V', X(xR + 6), Y(yT - 14), { align: 'right', size: 12, bold: true, mono: true, color: T.trace2 });
        const lText = K.eng(L, 'H');
        let pathOn, pathOff;
        if (topo === 'buck') {
          D.switch(g, X(xS), Y(yT), X(xX), Y(yT), { closed: on, len: 44, color: on ? onCol : wc, v: Vin - vX, i: iS });
          D.label(g, 'S', X(115), Y(yT - 26), { align: 'center', size: 12, bold: true, color: on ? onCol : T.ink });
          D.diode(g, X(xX), Y(yB), X(xX), Y(yT), { len: 26, color: !on && s.i > 1e-4 ? offCol : wc, v: -vX, i: iD });
          D.label(g, 'D', X(xX - 16), Y(124), { align: 'right', size: 12, bold: true, color: T.ink });
          D.inductor(g, X(xX), Y(yT), X(xO), Y(yT), { len: 66, color: T.warn, ohms: SW.DCR, v: vX - out, i: s.i });
          D.label(g, 'L ' + lText, X((xX + xO) / 2), Y(yT - 22), { align: 'center', size: 11.5, bold: true, color: T.warn });
          D.dot(g, X(xX), Y(yT), 3);
          pathOn = [[X(xS), Y(yB)], [X(xS), Y(yT)], [X(xR), Y(yT)], [X(xR), Y(yB)], [X(xS), Y(yB)]];
          pathOff = [[X(xX), Y(yB)], [X(xX), Y(yT)], [X(xR), Y(yT)], [X(xR), Y(yB)], [X(xX), Y(yB)]];
        } else if (topo === 'boost') {
          D.inductor(g, X(xS), Y(yT), X(xX), Y(yT), { len: 66, color: T.warn, ohms: SW.DCR, v: Vin - vX, i: s.i });
          D.label(g, 'L ' + lText, X((xS + xX) / 2 + 6), Y(yT - 22), { align: 'center', size: 11.5, bold: true, color: T.warn });
          D.switch(g, X(xX), Y(yT), X(xX), Y(yB), { closed: on, len: 44, color: on ? onCol : wc, v: vX, i: iS });
          D.label(g, 'S', X(xX - 22), Y(124), { align: 'right', size: 12, bold: true, color: on ? onCol : T.ink });
          D.diode(g, X(xX), Y(yT), X(xO), Y(yT), { len: 26, color: !on && s.i > 1e-4 ? offCol : wc, v: vX - out, i: iD });
          D.label(g, 'D', X((xX + xO) / 2), Y(yT - 22), { align: 'center', size: 12, bold: true, color: T.ink });
          D.dot(g, X(xX), Y(yT), 3);
          D.dot(g, X(xX), Y(yB), 3);
          pathOn = [[X(xS), Y(yB)], [X(xS), Y(yT)], [X(xX), Y(yT)], [X(xX), Y(yB)], [X(xS), Y(yB)]];
          pathOff = [[X(xS), Y(yB)], [X(xS), Y(yT)], [X(xR), Y(yT)], [X(xR), Y(yB)], [X(xS), Y(yB)]];
        } else {
          D.switch(g, X(xS), Y(yT), X(xX), Y(yT), { closed: on, len: 44, color: on ? onCol : wc, v: Vin - vX, i: iS });
          D.label(g, 'S', X(115), Y(yT - 26), { align: 'center', size: 12, bold: true, color: on ? onCol : T.ink });
          D.inductor(g, X(xX), Y(yT), X(xX), Y(yB), { len: 66, color: T.warn, ohms: SW.DCR, v: vX, i: s.i });
          D.label(g, 'L', X(xX - 16), Y(116), { align: 'right', size: 12, bold: true, color: T.warn });
          D.label(g, lText, X(xX - 16), Y(132), { align: 'right', size: 10, mono: true, color: T.muted });
          D.diode(g, X(xO), Y(yT), X(xX), Y(yT), { len: 26, color: !on && s.i > 1e-4 ? offCol : wc, v: out - vX, i: iD });
          D.label(g, 'D', X((xX + xO) / 2), Y(yT - 22), { align: 'center', size: 12, bold: true, color: T.ink });
          D.dot(g, X(xX), Y(yT), 3);
          D.dot(g, X(xX), Y(yB), 3);
          D.label(g, '+', X(xC + 10), Y(yB - 16), { size: 12, bold: true, color: T.pos });
          D.label(g, '−', X(xC + 10), Y(yT + 16), { size: 13, bold: true, color: T.neg });
          pathOn = [[X(xS), Y(yB)], [X(xS), Y(yT)], [X(xX), Y(yT)], [X(xX), Y(yB)], [X(xS), Y(yB)]];
          pathOff = [[X(xX), Y(yT)], [X(xX), Y(yB)], [X(xR), Y(yB)], [X(xR), Y(yT)], [X(xX), Y(yT)]];
        }
        D.dot(g, X(xO), Y(yT), 3);
        // current loop of the present switch state
        if (s.i > 1e-4) {
          const pth = on ? pathOn : pathOff;
          D.flow(g, pth, tau * (10 + 50 * iRel), { spacing: 22, r: 2.2 + 1.6 * iRel, kind: 'conventional', color: K.alpha(on ? onCol : offCol, 0.45 + 0.55 * iRel) });
        }
        const st = on ? 'switch ON: inductor current rises' : s.i > 1e-4 ? 'switch OFF: the diode carries the inductor current' : 'switch OFF: inductor empty (discontinuous)';
        K.tag(g, st, X(220), Y(yB + 32), { align: 'center', size: 11, bold: true, color: on ? onCol : offCol });
      }

      function drawWaves(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'TWO SWITCHING CYCLES (' + ctx.fmt(1 / fsw, 's') + ' each)' });
        const x0 = b.x + 60, w = b.w - 72;
        const top = b.y + 26, hAll = b.h - 52;
        const h1 = Math.round(hAll * 0.16), h2 = Math.round(hAll * 0.44), h3 = hAll - h1 - h2 - 20;
        const r1 = { x: x0, y: top, w, h: h1 };
        const r2 = { x: x0, y: top + h1 + 10, w, h: h2 };
        const r3 = { x: x0, y: top + h1 + h2 + 20, w, h: h3 };
        const n = r.rec.length;
        const T2 = 2 * r.T;
        const tt = (k, rep) => (rep * r.T + r.rec[k].t) / T2;
        const series = (fn) => {
          const pts = [];
          for (let rep = 0; rep < 2; rep++) for (let k = 0; k < n; k += 2) pts.push([tt(k, rep), fn(r.rec[k])]);
          pts.push([1, fn(r.rec[0])]);
          return pts;
        };
        // switch drive
        const a1 = D.axes(g, r1, { x: [0, 1], y: [0, 1.3], ticksX: 4, ticksY: 1, tickLabels: false, crossX: 0, crossY: 0 });
        D.plot(g, a1, series((q) => (q.on ? 1 : 0)), { color: T.accent, width: 2.2 });
        D.label(g, 'switch', r1.x - 6, r1.y + r1.h / 2, { align: 'right', size: 10.5, bold: true, color: T.accent });
        D.label(g, 'D = ' + Math.round(Dc * 100) + ' %', r1.x + r1.w - 4, r1.y + 4, { align: 'right', size: 10, mono: true, color: T.muted });
        // inductor current
        const iTop = K.ceil125(Math.max(0.05, r.iMax * 1.15));
        const a2 = D.axes(g, r2, { x: [0, 1], y: [0, iTop], ticksX: 4, ticksY: 4, crossX: 0, crossY: 0, fmtX: () => '', fmtY: (y) => K.num(y, 3) + ' A' });
        K.dashed(g, r2.x, a2.Y(r.IL), r2.x + r2.w, a2.Y(r.IL), K.alpha(T.warn, 0.8), [5, 4], 1.2);
        D.plot(g, a2, series((q) => q.i), { color: T.warn, width: 2.4 });
        // output ripple (AC part)
        const vm = r.Vmag;
        const rip = Math.max(1e-4, r.dV / 2) * 1.25;
        const a3 = D.axes(g, r3, { x: [0, 1], y: [-rip * 1000, rip * 1000], ticksX: 4, ticksY: 2, crossX: 0, crossY: -rip * 1000, fmtX: (x) => ctx.fmt(x * T2, 's'), fmtY: (y) => K.num(y, 2) + ' mV' });
        D.plot(g, a3, series((q) => (q.vo - vm) * 1000), { color: T.trace2, width: 2.2 });
        // cursor
        const cx = x0 + ((tau / 2.5) % 2) / 2 * w;
        g.save();
        g.strokeStyle = K.alpha(T.ink, 0.55);
        g.setLineDash([4, 4]);
        g.beginPath();
        g.moveTo(cx, r1.y);
        g.lineTo(cx, r3.y + r3.h);
        g.stroke();
        g.restore();
        // labels last, so the cursor never runs through them
        K.tag(g, 'i_L  average ' + ctx.fmt(r.IL, 'A') + ',  Δi ' + ctx.fmt(r.dIL, 'A'), r2.x + 6, r2.y + 10, { size: 10, mono: true, color: T.warn });
        K.tag(g, 'V_{out} ' + (topo === 'inverting' ? '−' : '') + K.num(vm, 4) + ' V,  ripple ' + ctx.fmt(r.dV, 'V') + ' p-p', r3.x + 6, r3.y + 10, { size: 10, mono: true, color: T.trace2 });
      }

      function narrate() {
        const id = r.Videal;
        let s;
        const fName = topo === 'buck' ? '$V_{out} \\approx D\\,V_{in}$' : topo === 'boost' ? '$V_{out} \\approx V_{in}/(1-D)$' : '$V_{out} \\approx -D\\,V_{in}/(1-D)$';
        if (!r.ccm) s = 'The inductor current falls to **zero** before the switch turns on again: **discontinuous conduction**. The output (' + K.num(r.Vout, 3) + ' V) now depends on the load as well as on $D$, so ' + fName + ' (' + K.num(id, 3) + ' V) no longer holds. A heavier load or a larger inductor brings it back.';
        else s = 'Continuous conduction: ' + fName + ' predicts ' + K.num(id, 3) + ' V and the circuit gives ' + K.num(r.Vout, 3) + ' V — a little less because of the switch resistance, the inductor’s winding resistance and the diode drop. Efficiency ' + Math.round(r.eff * 100) + ' %: the switch is either fully on or fully off, so it wastes very little power.';
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const Lo = layout();
        drawSchematic(T, Lo.sch);
        drawWaves(T, Lo.wav);
        narrate();
        roV.set(K.num(r.Vout, 4) + ' V');
        roId.set(K.num(r.Videal, 4) + ' V');
        roDi.set(ctx.fmt(r.dIL, 'A'));
        roDv.set(ctx.fmt(r.dV, 'V'));
        roE.set(Math.round(r.eff * 100) + ' %');
        roM.set(r.ccm ? 'continuous' : 'discontinuous');
      }
      const loop = ctx.loop((dt) => {
        if (dt > 0) tau += dt;
        draw();
      });
      ctx.playbar(loop, { reset: () => { tau = 0; } });
      const segT = ctx.segmented({ label: 'Converter', options: [['buck', 'Buck'], ['boost', 'Boost'], ['inverting', 'Inverting']], value: topo, onChange: (x) => { topo = x; changed(); } });
      const sD = ctx.slider({ label: 'Duty cycle $D$', min: 0.05, max: 0.9, step: 0.01, value: Dc, fmt: (x) => Math.round(x * 100) + ' %', onInput: (x) => { Dc = x; changed(); } });
      const sV = ctx.slider({ label: '$V_{in}$', min: 3, max: 24, step: 0.5, value: Vin, fmt: (x) => K.num(x, 3) + ' V', onInput: (x) => { Vin = x; changed(); } });
      const sR = ctx.slider({ label: 'Load $R_L$', min: 0, max: SW_RL.length - 1, step: 1, value: K.nearestIndex(SW_RL, RL), fmt: (k) => EL.util.fmt(SW_RL[k], 'Ω'), onInput: (k) => { RL = SW_RL[k]; changed(); } });
      const segL = ctx.segmented({ label: 'Inductor', options: SW_L.map((x) => [String(x), K.eng(x, 'H')]), value: String(SW_L[K.nearestIndex(SW_L, L)]), onChange: (x) => { L = Number(x); changed(); } });
      const segF = ctx.segmented({ label: 'Switching frequency', options: SW_F.map((x) => [String(x), K.eng(x, 'Hz')]), value: String(SW_F[K.nearestIndex(SW_F, fsw)]), onChange: (x) => { fsw = Number(x); changed(); } });
      const roV = ctx.readout('$V_{out}$', { color: 'var(--c-accent)' });
      const roId = ctx.readout('Ideal formula');
      const roDi = ctx.readout('Inductor ripple $\\Delta I_L$');
      const roDv = ctx.readout('Output ripple');
      const roE = ctx.readout('Efficiency', { color: 'var(--c-good)' });
      const roM = ctx.readout('Conduction');
      function changed() {
        compute();
        lastNote = '';
        loop.redraw();
        ctx.emit(state());
      }
      compute();
      function state() {
        return {
          topo, D: Dc, Vin, RL, L, fsw, Vout: r.Vout, Videal: r.Videal, IL: r.IL, dIL: r.dIL, dVout: r.dV, eff: r.eff,
          ccm: r.ccm, Iin: r.Iin, Pin: r.Pin, Pout: r.Pout,
        };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.topo) { topo = p.topo; segT.set(topo); }
          if (p.D != null) { Dc = K.clamp(Number(p.D), 0.05, 0.9); sD.set(Dc); }
          if (p.Vin != null) { Vin = Number(p.Vin); sV.set(Vin); }
          if (p.RL != null) { RL = Number(p.RL); sR.set(K.nearestIndex(SW_RL, RL)); }
          if (p.L != null) { L = Number(p.L); segL.set(String(L)); }
          if (p.fsw != null) { fsw = Number(p.fsw); segF.set(String(fsw)); }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
