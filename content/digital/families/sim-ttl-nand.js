/* Sim: ttl-nand-inside (animation) — one gate of a 7400 at transistor level.
 * Multi-emitter input transistor Q1, phase splitter Q2, totem-pole output Q3/D3/Q4. Each input can be
 * tied to 0 V, to +5 V, or left open; the output drives N standard TTL inputs. The sim works out which
 * transistors conduct and the node voltages and currents with the usual hand-analysis model
 * (V_BE = V_D = 0.7 V, V_CE(sat) = 0.1–0.2 V, typical resistor values, V_CC = 5 V), animates the
 * currents and, when the output changes, shows the brief current spike through the totem pole.
 * Simplifications: typical (not worst-case) values; input leakage of a HIGH input (a few µA) is
 * ignored; Q4's saturation voltage is modeled as 0.1 V plus 12 Ω.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const F = EL.famKit;

  const VCC = 5, VBE = 0.7, VD = 0.7, VSAT2 = 0.2, VSAT1 = 0.1, BETA3 = 30, BETA4 = 20;
  const R1 = 4000, R2 = 1600, R3 = 130, R4 = 1000;
  const I_IH_LOAD = 10e-6; // a standard TTL input held HIGH: typically ~10 µA (datasheet limit 40 µA)
  const IN = ['0', '1', 'z'];

  /** DC solution of the gate for inputs a, b ('0' | '1' | 'z') driving n standard TTL loads. */
  function solve(a, b, n) {
    const lows = [a, b].filter((x) => x === '0').length;
    const r = { a, b, n, lows };
    if (lows > 0) {
      r.y = 1;
      r.VB1 = VBE; // base sits one V_BE above the LOW emitter (0 V)
      r.IR1 = (VCC - r.VB1) / R1;
      r.IA = a === '0' ? r.IR1 / lows : 0;
      r.IB = b === '0' ? r.IR1 / lows : 0;
      r.VC1 = VSAT1;
      r.VE2 = 0;
      r.IR4 = 0;
      r.IR2 = 0;
      r.IE2 = 0;
      r.IB4 = 0;
      r.IC4 = 0;
      r.IE4 = 0;
      r.IL = n * I_IH_LOAD; // the loads draw their small HIGH-level input current
      r.IE3 = r.IL;
      r.IB3 = r.IE3 / (BETA3 + 1);
      r.IC3 = r.IE3 - r.IB3;
      r.IR2 = r.IB3;
      r.VC2 = VCC - r.IB3 * R2;
      r.VE3 = r.VC2 - VBE;
      r.VY = r.VE3 - VD;
      r.VC3 = VCC - r.IC3 * R3;
      r.IR3 = r.IC3;
      r.IOL = 0;
      r.q = ['sat', 'off', 'on', 'off'];
    } else {
      r.y = 0;
      r.VB1 = 3 * VBE; // B–C of Q1, B–E of Q2, B–E of Q4 in series
      r.IR1 = (VCC - r.VB1) / R1;
      r.IA = 0;
      r.IB = 0;
      r.VC1 = 2 * VBE;
      r.VE2 = VBE;
      r.VC2 = r.VE2 + VSAT2;
      r.IR2 = (VCC - r.VC2) / R2;
      r.IE2 = r.IR1 + r.IR2;
      r.IR4 = r.VE2 / R4;
      r.IB4 = r.IE2 - r.IR4;
      // each load input sources (V_CC − V_BE − V_Y)/4 kΩ into the output; V_Y = 0.1 V + 12 Ω × I_C4
      r.IC4 = (n * (VCC - VBE - 0.1)) / (R1 + 12 * n);
      r.VY = 0.1 + 12 * r.IC4;
      r.IE4 = r.IC4 + r.IB4;
      r.IOL = r.IC4;
      r.IL = -r.IC4;
      r.IE3 = 0;
      r.IB3 = 0;
      r.IC3 = 0;
      r.IR3 = 0;
      r.VC3 = VCC;
      r.VE3 = r.VC2 - 0.35; // floating between two junctions that are not conducting
      r.q = ['inv', 'sat', 'off', 'sat'];
      r.sat4 = r.IC4 < BETA4 * r.IB4;
    }
    r.ICC = r.IR1 + r.IR2 + r.IR3;
    // an open emitter floats about half a junction drop below Q1's base
    r.VA = a === '0' ? 0 : a === '1' ? VCC : Math.max(0, r.VB1 - 0.5);
    r.VBpin = b === '0' ? 0 : b === '1' ? VCC : Math.max(0, r.VB1 - 0.5);
    return r;
  }

  EL.sim('ttl-nand-inside', {
    title: 'Inside a TTL NAND gate',
    kind: 'animation',
    category: 'digital',
    subcategory: 'logic-families',
    description: 'One gate of a 7400 at transistor level: tie each input LOW, HIGH or leave it open, load the output with TTL inputs, and watch which transistors conduct, where the currents flow and the spike when the totem pole switches.',
    howto:
      '* Set each input to **0 V**, **+5 V** or **open** with the buttons, or click the input pins A and B on the drawing to step through the three choices.\n' +
      '* Glowing transistors conduct. The moving marks show the current (conventional or electron flow, as chosen in Settings); faster marks mean more current.\n' +
      '* With any input LOW, Q1 pulls the current of $R_1$ **out of that input**: the driving gate must sink it. With all inputs HIGH or open, that current turns on Q2 and Q4 and the output goes LOW.\n' +
      '* Add loads: in the LOW state every standard TTL input pushes about 1 mA into Q4. Watch $V_{OL}$ and the sink current against the datasheet limit of 16 mA.\n' +
      '* Each time the output changes, Q3 and Q4 are both on for a few nanoseconds and a current spike flows from $V_{CC}$ to ground through $R_3$ (shown slowed down).\n' +
      '* Voltages are typical values from the usual hand analysis ($V_{BE}$ = 0.7 V); a real gate differs by a few tenths of a volt.',
    defaults: { a: '1', b: '1', loads: 3, volts: true },
    create(root, params, ctx) {
      let a = IN.includes(String(params.a)) ? String(params.a) : '1';
      let b = IN.includes(String(params.b)) ? String(params.b) : '1';
      let loads = Math.max(0, Math.min(20, Number(params.loads) || 0));
      let volts = params.volts !== false;
      let spike = 0;
      let lastY = null;
      let ph = { r1: 0, r2: 0, load: 0, b3: 0, sp: 0 };
      let hits = [];
      let res = solve(a, b, loads);
      // just over the 16 mA limit, show one more digit: “16.03 mA”, not a “16 mA” that is said to exceed 16 mA
      const fmtSink = (i) => F.eng(i, 'A', i > 16e-3 && i < 16.05e-3 ? 4 : 3);
      const c = ctx.canvas({ height: (w) => (w >= 700 ? Math.max(390, Math.min(500, w * 0.54)) : Math.round(w * 0.64) + 250) });
      const g = c.g;

      function state() {
        const r = res;
        const qn = { sat: 'saturated', on: 'on', off: 'off', inv: 'inverse (B–C forward)' };
        return {
          a, b, loads, volts, y: r.y, VY: r.VY, VB1: r.VB1, VC1: r.VC1, VC2: r.VC2, VE2: r.VE2,
          IR1: r.IR1 * 1e3, IA: r.IA * 1e3, IB: r.IB * 1e3, IOL: r.IOL * 1e3, ICC: r.ICC * 1e3, IR2: r.IR2 * 1e3,
          q1: qn[r.q[0]], q2: qn[r.q[1]], q3: qn[r.q[2]], q4: qn[r.q[3]],
          VA: r.VA, VB: r.VBpin, overSpec: r.IOL > 16e-3, spike: spike > 0,
        };
      }
      const api = {
        state,
        set(p) {
          if (p.a != null && IN.includes(String(p.a))) a = String(p.a);
          if (p.b != null && IN.includes(String(p.b))) b = String(p.b);
          if (p.loads != null) loads = Math.max(0, Math.min(20, Math.round(Number(p.loads))));
          if (p.volts != null) volts = !!p.volts;
          sync();
        },
        destroy() {},
      };

      /* ------------------------------------------------------------------ drawing */
      function draw(dt) {
        const T = ctx.theme();
        c.clear();
        const W = c.W, H = c.H;
        const wide = W >= 700;
        const schW = wide ? W * 0.63 : W;
        const schH = wide ? H : H - 250;
        const k = Math.min(schW / 640, schH / 420);
        const ox = (schW - 640 * k) / 2 + (wide ? 0 : 0), oy = (schH - 420 * k) / 2;
        const P = (x, y) => [ox + x * k, oy + y * k];
        const r = res;
        const fs = Math.max(10, Math.min(12.5, 11.5 * k + 1.5));
        hits = [];
        const on = (q) => q !== 'off';
        const sp = spike > 0;
        const glowQ3 = r.q[2] === 'on' ? Math.min(1, 0.35 + r.IE3 / 4e-4) : sp ? 0.9 : 0;
        const glowQ4 = r.q[3] === 'sat' ? 0.9 : sp ? 0.9 : 0;
        // phases of the moving charges: speed grows with the square root of the current
        const spd = (I) => (I > 1e-7 ? Math.max(5, Math.min(95, 32 * Math.sqrt(I / 1e-3))) * k : 0);
        ph.r1 += dt * spd(r.IR1);
        ph.r2 += dt * spd(r.y ? r.IB3 : r.IR2);
        ph.load += dt * spd(Math.abs(r.IL));
        ph.sp += dt * 70 * k;

        const s = Math.max(13, 20 * k);
        const wc = (v) => (v > 2 ? T.high : v < 0.8 ? T.low : T.warn);
        // ---------------------------------------------------------------- rails
        const vccL = P(150, 30), vccR = P(470, 30), gndL = P(160, 392), gndR = P(470, 392);
        D.wire(g, [vccL, vccR], { v: VCC });
        D.meterPin(g, vccL[0], vccL[1], { i: r.ICC });
        D.dot(g, vccL[0], vccL[1], 3.2);
        D.label(g, '+V_{CC} = 5 V', vccL[0] - 6, vccL[1], { size: fs, bold: true, align: 'right', color: T.pos });
        D.wire(g, [gndL, gndR], { v: 0 });
        D.ground(g, gndR[0], gndR[1] + 8);
        // ---------------------------------------------------------------- transistors (drawn first; wires meet their leads)
        const q1 = F.npn(g, P(190, 170)[0], P(190, 170)[1], s, T, { rot: 90, emitters: 2, glow: r.q[0] === 'sat' ? 0.6 : 0.35 });
        const q2 = F.npn(g, P(290, 200)[0], P(290, 200)[1], s, T, { glow: on(r.q[1]) ? 0.8 : 0 });
        const q3 = F.npn(g, P(420, 140)[0], P(420, 140)[1], s, T, { glow: glowQ3 });
        const q4 = F.npn(g, P(420, 300)[0], P(420, 300)[1], s, T, { glow: glowQ4 });
        const e2 = q2.e[0], e3 = q3.e[0], e4 = q4.e[0];
        // ---------------------------------------------------------------- R1 and Q1
        const xR1 = q1.b[0];
        D.resistor(g, xR1, vccL[1], xR1, P(0, 112)[1], { len: 46 * k + 6, ohms: R1, v: VCC - r.VB1, i: r.IR1 });
        D.wire(g, [[xR1, P(0, 112)[1]], q1.b], { v: r.VB1 });
        D.label(g, 'R_1', xR1 + 12, P(0, 62)[1], { size: fs, bold: true });
        D.label(g, '4 kΩ', xR1 + 12, P(0, 62)[1] + fs + 2, { size: fs - 1, color: T.muted });
        D.meterPin(g, q1.b[0], q1.b[1], { i: -r.IR1 });
        // inputs: emitter 2 (upper) is A, emitter 1 (lower) is B
        const eA = q1.e[1], eB = q1.e[0];
        const pinA = P(78, 140), pinB = P(78, 222);
        const xa = P(142, 0)[0], xb = P(126, 0)[0];
        const inWire = (e, pin, xm, v) => D.wire(g, [e, [xm, e[1]], [xm, pin[1]], pin], { v, color: wc(v) });
        inWire(eA, pinA, xa, r.VA);
        inWire(eB, pinB, xb, r.VBpin);
        D.meterPin(g, eA[0], eA[1], { i: r.IA });
        D.meterPin(g, eB[0], eB[1], { i: r.IB });
        drawInput(T, 'A', a, pinA, r.VA, r.IA, fs, k);
        drawInput(T, 'B', b, pinB, r.VBpin, r.IB, fs, k);
        D.label(g, 'Q_1', q1.b[0] + s * 0.9, P(0, 142)[1] - 4, { size: fs, bold: true });
        // ---------------------------------------------------------------- Q1 collector → Q2 base
        const xm1 = P(236, 0)[0];
        D.wire(g, [q1.c, [xm1, q1.c[1]], [xm1, q2.b[1]], q2.b], { v: r.VC1 });
        D.meterPin(g, q1.c[0], q1.c[1], { i: r.y ? 0 : r.IR1 });
        D.meterPin(g, q2.b[0], q2.b[1], { i: r.y ? 0 : -r.IR1 });
        // ---------------------------------------------------------------- R2, Q2, R4
        const xC2 = q2.c[0];
        const yR2b = P(0, 112)[1];
        D.resistor(g, xC2, vccL[1], xC2, yR2b, { len: 46 * k + 6, ohms: R2, v: VCC - r.VC2, i: r.IR2 });
        const yN = q3.b[1];
        D.wire(g, [[xC2, yR2b], [xC2, yN], q2.c], { v: r.VC2 });
        D.wire(g, [[xC2, yN], q3.b], { v: r.VC2 });
        D.dot(g, xC2, yN, 3);
        D.label(g, 'R_2', xC2 + 12, P(0, 62)[1], { size: fs, bold: true });
        D.label(g, '1.6 kΩ', xC2 + 12, P(0, 62)[1] + fs + 2, { size: fs - 1, color: T.muted });
        D.meterPin(g, q2.c[0], q2.c[1], { i: r.y ? 0 : -r.IR2 });
        const yE2 = q4.b[1];
        D.wire(g, [e2, [xC2, yE2]], { v: r.VE2 });
        D.wire(g, [[xC2, yE2], q4.b], { v: r.VE2 });
        D.dot(g, xC2, yE2, 3);
        D.resistor(g, xC2, yE2, xC2, gndL[1], { len: 40 * k + 6, ohms: R4, v: r.VE2, i: r.IR4 });
        D.label(g, 'R_4', xC2 + 12, (yE2 + gndL[1]) / 2 - fs / 2, { size: fs, bold: true });
        D.label(g, '1 kΩ', xC2 + 12, (yE2 + gndL[1]) / 2 + fs / 2 + 2, { size: fs - 1, color: T.muted });
        D.meterPin(g, e2[0], e2[1], { i: r.IE2 });
        D.label(g, 'Q_2', q2.b[0] - 2, q2.b[1] + s + 6, { size: fs, bold: true, align: 'right' });
        D.label(g, 'phase splitter', q2.b[0] - 2, q2.b[1] + s + 8 + fs + 2, { size: fs - 2, color: T.muted, align: 'right' });
        // ---------------------------------------------------------------- R3, Q3, D3, Q4
        const xT = q3.c[0];
        const yR3b = P(0, 92)[1];
        D.resistor(g, xT, vccL[1], xT, yR3b, { len: 34 * k + 6, ohms: R3, v: VCC - r.VC3, i: r.IR3 });
        D.wire(g, [[xT, yR3b], q3.c], { v: r.VC3 });
        D.label(g, 'R_3 130 Ω', xT + 12, (vccL[1] + yR3b) / 2, { size: fs - 1, color: T.muted });
        D.meterPin(g, q3.b[0], q3.b[1], { i: -r.IB3 });
        D.meterPin(g, q3.c[0], q3.c[1], { i: -r.IC3 });
        D.meterPin(g, e3[0], e3[1], { i: r.IE3 });
        const yDa = e3[1] + 6 * k, yDk = P(0, 222)[1];
        D.wire(g, [e3, [xT, yDa]], { v: r.VE3 });
        D.diode(g, xT, yDa, xT, yDk, { len: Math.max(18, 26 * k), v: r.VE3 - r.VY, i: r.IE3, on: r.IE3 > 1e-6 || sp });
        D.label(g, 'D_3', xT + 16, (yDa + yDk) / 2, { size: fs, bold: true });
        const yOut = P(0, 240)[1];
        D.wire(g, [[xT, yDk], q4.c], { v: r.VY });
        D.meterPin(g, q4.b[0], q4.b[1], { i: -r.IB4 });
        D.meterPin(g, q4.c[0], q4.c[1], { i: -r.IC4 });
        D.meterPin(g, e4[0], e4[1], { i: r.IE4 });
        D.wire(g, [e4, [xT, gndL[1]]], { v: 0 });
        D.label(g, 'Q_3', q3.b[0] - 10, q3.b[1] - s * 0.7, { size: fs, bold: true, align: 'right' });
        D.label(g, 'Q_4', q4.b[0] - 10, q4.b[1] + s * 0.7, { size: fs, bold: true, align: 'right' });
        // totem-pole bracket
        const xBr = xT + s + 14;
        g.save();
        g.strokeStyle = F.alpha(T.muted, 0.7);
        g.setLineDash([3, 4]);
        g.lineWidth = 1.2;
        g.strokeRect(q3.b[0] - 4, q3.c[1] - 6, xBr - q3.b[0] + 8, e4[1] - q3.c[1] + 12);
        g.restore();
        D.label(g, 'totem', xBr + 6, q4.b[1] + s * 0.4, { size: fs - 2, color: T.muted });
        D.label(g, 'pole', xBr + 6, q4.b[1] + s * 0.4 + fs, { size: fs - 2, color: T.muted });
        // ---------------------------------------------------------------- output and loads
        const pinY = P(510, 240);
        D.wire(g, [[xT, yOut], pinY], { v: r.VY, color: wc(r.VY) });
        D.dot(g, xT, yOut, 3);
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = wc(r.VY);
        g.lineWidth = 2;
        g.beginPath();
        g.arc(pinY[0], pinY[1], 5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
        D.label(g, 'Y', pinY[0], pinY[1] - 14, { size: fs + 1, bold: true, align: 'center' });
        D.label(g, F.v(r.VY), pinY[0], pinY[1] + 16, { size: fs, mono: true, bold: true, align: 'center', color: r.VY < 0.8 ? T.muted : wc(r.VY) }); // the pale LOW wire color is too faint for text
        if (loads > 0) {
          const lx = P(548, 0)[0], bw = 82 * k + 10, bh = 54 * k + 8;
          D.wire(g, [pinY, [lx, pinY[1]]], { v: r.VY, color: wc(r.VY) });
          D.meterPin(g, lx, pinY[1], { i: r.y ? -r.IL : r.IC4 });
          F.panel(g, lx, pinY[1] - bh / 2, bw, bh, T, {});
          D.label(g, String(loads) + ' ×', lx + bw / 2, pinY[1] - bh * 0.18, { size: fs + 1, bold: true, align: 'center' });
          D.label(g, 'TTL inputs', lx + bw / 2, pinY[1] + bh * 0.2, { size: fs - 1.5, align: 'center', color: T.muted });
        }
        // ---------------------------------------------------------------- moving charges
        const fl = (pts, phase, o = {}) => D.flow(g, pts, phase, Object.assign({ spacing: 18 * k + 4, r: 2.6 }, o));
        if (r.y) {
          // R1's current leaves through the LOW emitter(s)
          [['0' === a, eA, pinA, xa], ['0' === b, eB, pinB, xb]].forEach(([low, e, pin, xm]) => {
            if (!low) return;
            fl([[xR1, vccL[1]], q1.b, [q1.b[0], (q1.b[1] + e[1]) / 2 + 4], [e[0] + 6, e[1]], e, [xm, e[1]], [xm, pin[1]], pin, [pin[0] - 34 * k, pin[1]], [pin[0] - 34 * k, pin[1] + 10]], ph.r1);
          });
          if (r.IL > 0) fl([[xT, vccL[1]], q3.c, [xT, (q3.c[1] + e3[1]) / 2], e3, [xT, yDk], [xT, yOut], pinY, [P(548, 0)[0], pinY[1]]], ph.load);
          if (r.IB3 > 0) fl([[xC2, vccL[1]], [xC2, yN], q3.b, [q3.b[0] + s, q3.b[1]]], ph.r2, { r: 2 });
        } else {
          fl([[xR1, vccL[1]], q1.b, [q1.b[0], q1.c[1] - 2], q1.c, [xm1, q1.c[1]], [xm1, q2.b[1]], q2.b, [q2.c[0] - s * 0.3, q2.b[1]], e2, [xC2, yE2], q4.b, [q4.b[0] + s, q4.b[1]], e4, [xT, gndL[1]]], ph.r1);
          fl([[xC2, vccL[1]], [xC2, yN], q2.c, [q2.c[0] - s * 0.35, q2.b[1]], e2, [xC2, yE2], [xC2, gndL[1]]], ph.r2);
          if (loads > 0) fl([[P(548, 0)[0], pinY[1]], pinY, [xT, yOut], q4.c, [q4.c[0] - s * 0.35, q4.b[1]], e4, [xT, gndL[1]]], ph.load);
        }
        if (sp) {
          fl([[xT, vccL[1]], q3.c, [xT, q3.b[1]], e3, [xT, yDk], q4.c, [xT, q4.b[1]], e4, [xT, gndL[1]]], ph.sp, { color: T.bad, r: 3.2, spacing: 14 * k + 4 });
          const yb = (e3[1] + q4.c[1]) / 2;
          D.label(g, 'spike ≈ 30 mA', xT - 12, yb, { size: fs, bold: true, color: T.bad, align: 'right', bg: F.alpha(T.simBg, 0.85), pad: 2 });
        }
        // ---------------------------------------------------------------- node voltages
        if (volts) {
          const tag = (txt, x, y, al) => D.label(g, txt, x, y, { size: fs - 1.5, mono: true, color: T.accent, align: al || 'left', bg: F.alpha(T.simBg, 0.85), pad: 2 });
          tag(F.v(r.VB1, 1), xR1 + 8, P(0, 122)[1]);
          tag(F.v(r.VC1, 1), (xm1 + q2.b[0]) / 2, q2.b[1] + 11, 'center');
          tag(F.v(r.VC2, 1), xC2 + 8, (yR2b + yN) / 2);
          tag(F.v(r.VE2, 1), xC2 + 8, (e2[1] + yE2) / 2);
        }
        // ---------------------------------------------------------------- info panel
        const px = wide ? W * 0.655 : 10, py = wide ? 8 : schH + 4, pw = wide ? W - px - 8 : W - 20, phh = wide ? H - 16 : 240;
        drawPanel(T, px, py, pw, phh, fs);
      }

      /** An input: the pin, what it is tied to, and the current through it. */
      function drawInput(T, name, val, pin, v, I, fs, k) {
        const x0 = pin[0] - 34 * k;
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = val === 'z' ? T.warn : val === '1' ? T.high : T.low;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(pin[0], pin[1], 5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
        hits.push({ x: pin[0], y: pin[1], r: 16, input: name });
        D.label(g, name, pin[0] + 4, pin[1] - 14, { size: fs + 1, bold: true });
        if (val === '0') {
          D.wire(g, [pin, [x0, pin[1]], [x0, pin[1] + 10]], { v: 0, color: T.low });
          D.ground(g, x0, pin[1] + 18);
          if (I > 1e-6) D.label(g, F.eng(I, 'A') + ' out', pin[0] + 18, pin[1] - 14, { size: fs - 1.5, mono: true, color: T.analog });
        } else if (val === '1') {
          D.wire(g, [pin, [x0, pin[1]]], { v: VCC, color: T.high });
          D.meterPin(g, x0, pin[1], { i: 0 });
          g.save();
          g.strokeStyle = T.high;
          g.lineWidth = 2.4;
          g.beginPath();
          g.moveTo(x0, pin[1] - 8);
          g.lineTo(x0, pin[1] + 8);
          g.stroke();
          g.restore();
          D.label(g, '+5 V', x0 - 5, pin[1], { size: fs - 1, bold: true, color: T.high, align: 'right' });
        } else {
          g.save();
          g.strokeStyle = T.warn;
          g.setLineDash([3, 3]);
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(pin[0] - 7, pin[1]);
          g.lineTo(x0 + 4, pin[1]);
          g.stroke();
          g.restore();
          D.label(g, 'open', x0 - 2, pin[1], { size: fs - 1, bold: true, color: T.warn, align: 'right' });
        }
        D.label(g, F.v(v, 1), pin[0] + 2, pin[1] + 16, { size: fs - 1.5, mono: true, color: T.muted, align: 'center' });
      }

      function drawPanel(T, x, y, w, h, fs) {
        const r = res;
        F.panel(g, x, y, w, h, T, {});
        let yy = y + 18;
        const lh = fs + 6;
        const line = (txt, o = {}) => {
          D.label(g, txt, x + 12, yy, Object.assign({ size: fs }, o));
          yy += o.gap || lh;
        };
        const inTxt = (v) => (v === 'z' ? 'open' : v);
        line('A = ' + inTxt(a) + ',  B = ' + inTxt(b) + '  →  Y = ' + r.y, { bold: true, size: fs + 1.5, gap: lh + 4 });
        const qs = [
          ['Q_1', r.y ? 'saturated: pulls Q2’s base down' : 'B–C junction forward', r.y ? T.ink : T.ink],
          ['Q_2', r.y ? 'off' : 'saturated (on)', r.y ? T.muted : T.good],
          ['Q_3', r.y ? 'on: sources the output' : 'off', r.y ? T.good : T.muted],
          ['Q_4', r.y ? 'off' : 'saturated: sinks the loads', r.y ? T.muted : T.good],
        ];
        qs.forEach(([n, t, col]) => {
          D.label(g, n, x + 12, yy, { size: fs, bold: true });
          D.label(g, t, x + 40, yy, { size: fs - 0.5, color: col });
          yy += lh;
        });
        yy += 4;
        const kv = (k2, v, col) => {
          D.label(g, k2, x + 12, yy, { size: fs - 0.5, color: T.muted });
          D.label(g, v, x + w - 12, yy, { size: fs - 0.5, mono: true, bold: true, align: 'right', color: col || T.ink });
          yy += lh;
        };
        if (r.y) {
          const lowIn = [a === '0' ? 'A' : null, b === '0' ? 'B' : null].filter(Boolean).join(' and ');
          kv('out of input ' + lowIn, F.eng(r.IR1, 'A') + (r.lows > 1 ? ' total' : ''), T.analog);
          kv('V_{OH} at Y', F.v(r.VY), T.high);
          kv('loads draw (HIGH)', loads ? F.eng(r.IL, 'A') : '—');
        } else {
          kv('current into Q2 base', F.eng(r.IR1, 'A'), T.analog);
          kv('V_{OL} at Y', F.v(r.VY), r.VY > 0.4 ? T.bad : T.ink);
          kv('Q4 sinks (I_{OL})', loads ? fmtSink(r.IOL) : '0 A', r.IOL > 16e-3 ? T.bad : T.ink);
        }
        kv('supply current I_{CC}', F.eng(r.ICC, 'A'));
        yy += 2;
        // sink-current bar against the datasheet limit
        const bx = x + 12, bw = w - 24;
        D.label(g, 'sink current vs. guaranteed 16 mA', bx, yy, { size: fs - 2, color: T.muted });
        yy += 10;
        g.save();
        g.fillStyle = F.alpha(T.line, 0.6);
        D.roundRect(g, bx, yy, bw, 9, 4);
        g.fill();
        const fr = Math.min(1, r.IOL / 24e-3);
        g.fillStyle = r.IOL > 16e-3 ? T.bad : T.good;
        D.roundRect(g, bx, yy, Math.max(0, bw * fr), 9, 4);
        g.fill();
        g.strokeStyle = T.ink;
        g.lineWidth = 1.5;
        const xl = bx + (bw * 16) / 24;
        g.beginPath();
        g.moveTo(xl, yy - 3);
        g.lineTo(xl, yy + 12);
        g.stroke();
        g.restore();
        yy += 16 + lh * 0.4;
        if (yy + lh * 5 < y + h) {
          // truth table
          const cx = [x + 18, x + 52, x + 86];
          D.label(g, 'A', cx[0], yy, { size: fs - 1, bold: true, align: 'center', color: T.muted });
          D.label(g, 'B', cx[1], yy, { size: fs - 1, bold: true, align: 'center', color: T.muted });
          D.label(g, 'Y', cx[2], yy, { size: fs - 1, bold: true, align: 'center', color: T.muted });
          yy += lh;
          const ea = a === '0' ? 0 : 1, eb = b === '0' ? 0 : 1;
          [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([p, q]) => {
            const cur = p === ea && q === eb;
            if (cur) {
              g.save();
              g.fillStyle = F.alpha(T.accent, 0.18);
              D.roundRect(g, x + 6, yy - lh / 2, 96, lh, 4);
              g.fill();
              g.restore();
            }
            [p, q, p && q ? 0 : 1].forEach((v, i) => D.label(g, String(v), cx[i], yy, { size: fs - 0.5, mono: true, bold: cur, align: 'center' }));
            yy += lh;
          });
          if (a === 'z' || b === 'z') D.label(g, 'an open input acts as 1', x + 110, yy - lh * 2.5, { size: fs - 2, color: T.warn });
        }
      }

      function narrate() {
        const r = res;
        let t;
        if (r.y) {
          const lowIn = a === '0' && b === '0' ? 'both inputs' : a === '0' ? 'input A' : 'input B';
          t = 'With ' + lowIn + ' at 0 V, the base–emitter junction of Q1 conducts and about **' + F.eng(r.IR1, 'A') + '** flows from $V_{CC}$ through $R_1$ and **out of** ' + (a === '0' && b === '0' ? 'the two inputs' : 'that input') + ' — whatever drives it LOW must **sink** this current. Q1 is saturated and holds Q2’s base near 0.1 V, so Q2 and Q4 are off; current through $R_2$ turns Q3 on, and the output sits two junction drops below $V_{CC}$: about **' + F.v(r.VY, 1) + '** (a HIGH).';
          if (a === 'z' || b === 'z') t += ' The open input does not matter while the other input is LOW.';
        } else {
          t = 'No input is pulled LOW, so the current through $R_1$ has nowhere to go but through Q1’s base–collector junction into Q2. Q2 and Q4 saturate, the output is pulled to **' + F.v(r.VY) + '** (a LOW), and Q3 stays off because its base (0.9 V) is not two junction drops above the output.';
          if (a === 'z' || b === 'z') t += ' An **open** input gives the same result as a HIGH one: no current can leave through it. That is why an unconnected TTL input “floats HIGH” — but it is noise-sensitive, so tie unused inputs HIGH through a resistor.';
          if (loads > 0) t += ' Each of the ' + loads + ' load inputs pushes about ' + F.eng(r.IOL / loads, 'A') + ' into Q4: the output **sinks** ' + fmtSink(r.IOL) + '.';
          if (r.IOL > 16e-3) t += ' That is more than the 16 mA the datasheet guarantees: a typical gate still copes, a worst-case one may not.';
          else if (loads > 10) t += ' These are typical currents. The datasheet allows each input up to 1.6 mA, so only **10** loads are guaranteed: 10 × 1.6 mA = 16 mA.';
        }
        if (spike > 0) t = '**Switching:** for a few nanoseconds both Q3 and Q4 conduct, and a spike of about (5 − 0.2 − 0.7 − 0.2) V / 130 Ω ≈ 30 mA flows straight from $V_{CC}$ to ground. $R_3$ limits it; a decoupling capacitor next to the chip supplies it. ' + t;
        ctx.note(t);
      }

      const roY = ctx.readout('Output Y');
      const roI = ctx.readout('Current out of a LOW input', { color: 'var(--c-analog)' });
      const roS = ctx.readout('Sink current');
      let spikeShown = false;
      const loop = ctx.loop((dt) => {
        if (spike > 0) spike = Math.max(0, spike - dt);
        if ((spike > 0) !== spikeShown) {
          spikeShown = spike > 0;
          narrate();
        }
        draw(dt);
        roY.set(res.y + ' (' + F.v(res.VY) + ')');
        roI.set(res.y ? F.eng(res.IR1, 'A') : '—');
        roS.set(res.y ? '—' : fmtSink(res.IOL));
        ctx.emit(state());
      });
      ctx.playbar(loop, { reset: () => { spike = 0; } });
      const segA = ctx.segmented({ label: 'Input A', options: [['0', '0 V'], ['1', '+5 V'], ['z', 'open']], value: a, onChange: (v) => { a = v; sync(); } });
      const segB = ctx.segmented({ label: 'Input B', options: [['0', '0 V'], ['1', '+5 V'], ['z', 'open']], value: b, onChange: (v) => { b = v; sync(); } });
      const slL = ctx.slider({ label: 'Load: standard TTL inputs', min: 0, max: 20, step: 1, value: loads, fmt: (v) => String(v), onInput: (v) => { loads = v; sync(); } });
      const tgV = ctx.toggle({ label: 'Node voltages', value: volts, onChange: (v) => { volts = v; loop.redraw(); } });
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const h = hits.find((t) => Math.hypot(t.x - p.x, t.y - p.y) <= t.r);
        if (!h) return;
        const nx = (v) => IN[(IN.indexOf(v) + 1) % 3];
        if (h.input === 'A') a = nx(a);
        else b = nx(b);
        sync();
      });
      c.cv.addEventListener('pointermove', (e) => {
        const p = c.pos(e);
        c.cv.style.cursor = hits.some((t) => Math.hypot(t.x - p.x, t.y - p.y) <= t.r) ? 'pointer' : '';
      });
      ctx.onSettings(() => loop.redraw());

      function sync() {
        res = solve(a, b, loads);
        if (lastY != null && res.y !== lastY) spike = loop.running ? 1.6 : 0;
        lastY = res.y;
        segA.set(a);
        segB.set(b);
        slL.set(loads);
        tgV.input.checked = volts;
        narrate();
        loop.redraw();
        ctx.emit(state());
      }
      lastY = res.y;
      narrate();
      return api;
    },
  });
})();
