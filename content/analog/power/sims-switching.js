/* Power, protection and motors — power-switching device sims:
 *   ujt-oscillator   UJT relaxation oscillator: C_T charges through R_T to the peak voltage, the UJT fires and
 *                    dumps it through R_1; sawtooth and B1 pulses, the emitter I–V curve with the operating
 *                    point, the inside of the bar, and the R_T window in which it oscillates
 *   igbt-vs-mosfet   on-state voltage and losses of a MOSFET and an IGBT of the same voltage class: where the
 *                    IGBT's fixed knee voltage wins and where its tail current loses
 */
(function () {
  'use strict';
  const D = EL.draw;
  const U = EL.util;
  const K = EL.powerKit;
  const SK = EL.semiKit;

  /* ================================================================== UJT relaxation oscillator */
  const RTS = [1e3, 2.2e3, 4.7e3, 10e3, 22e3, 47e3, 100e3, 220e3, 470e3, 1e6, 2.2e6];
  const CTS = [10e-9, 22e-9, 47e-9, 0.1e-6, 0.22e-6, 0.47e-6, 1e-6];
  const RBB = 7000, R1 = 47, VD = 0.6, IP = 5e-6, IV = 4e-3, VV = 2.0, RS = 57;

  function ujtModel(VBB, eta, RT, CT) {
    const vb1Off = (VBB * R1) / (RBB + R1);
    const VP = vb1Off + eta * (VBB - vb1Off) + VD;
    const RTmin = (VBB - VV) / IV, RTmax = (VBB - VP) / IP;
    const Tform = RT * CT * Math.log(1 / (1 - eta));
    // discharge on the saturation branch: i_E = I_V + (v − V_V)/R_S
    const veq = (VBB / RT - IV + VV / RS) / (1 / RT + 1 / RS);
    const taud = CT * ((RT * RS) / (RT + RS));
    const out = { VBB, eta, RT, CT, VP, VV, RTmin, RTmax, Tform, fForm: 1 / Tform, veq, taud };
    if (RT < RTmin || veq >= VV) return Object.assign(out, { mode: 'latched', T: Infinity, f: 0, Tc: Infinity, Td: Infinity, pulse: R1 * (IV + (veq - VV) / RS) });
    if (RT > RTmax) {
      // R_T cannot supply I_P at V_P: the capacitor settles just below V_P, where the current through R_T
      // equals the small emitter current on the cut-off branch (the same curve the I–V dot follows)
      let lo = VV, hi = VP;
      for (let k = 0; k < 50; k++) {
        const v = (lo + hi) / 2;
        if ((VBB - v) / RT > IP * Math.pow((v - VV) / (VP - VV), 6)) lo = v; else hi = v;
      }
      return Object.assign(out, { mode: 'stuck', T: Infinity, f: 0, Tc: Infinity, Td: 0, pulse: 0, vStuck: (lo + hi) / 2 });
    }
    const Tc = RT * CT * Math.log((VBB - VV) / (VBB - VP));
    const Td = taud * Math.log((VP - veq) / (VV - veq));
    const iPk = IV + (VP - VV) / RS;
    return Object.assign(out, { mode: 'osc', Tc, Td, T: Tc + Td, f: 1 / (Tc + Td), pulse: R1 * iPk, iPk });
  }
  /** Values at time t within a cycle (t from the start of charging). */
  function ujtAt(m, t) {
    if (m.mode === 'latched') {
      const iE = IV + (m.veq - VV) / RS;
      return { vE: m.veq, iE, on: true, phase: 'on' };
    }
    if (m.mode === 'stuck') {
      const tau = m.RT * m.CT;
      const v = m.vStuck - (m.vStuck - VV) * Math.exp(-t / tau);
      return { vE: v, iE: IP * Math.pow(Math.max(0, (v - VV) / (m.VP - VV)), 6), on: false, phase: 'charge' };
    }
    const tt = ((t % m.T) + m.T) % m.T;
    if (tt < m.Tc) {
      const v = m.VBB - (m.VBB - VV) * Math.exp(-tt / (m.RT * m.CT));
      // a tiny emitter current that rises toward I_P just before firing (for the I–V dot only)
      const iE = IP * Math.pow(Math.max(0, (v - VV) / (m.VP - VV)), 6);
      return { vE: v, iE, on: false, phase: 'charge', tt };
    }
    const td = tt - m.Tc;
    const v = m.veq + (m.VP - m.veq) * Math.exp(-td / m.taud);
    return { vE: v, iE: IV + (v - VV) / RS, on: true, phase: 'fire', tt };
  }

  EL.sim('ujt-oscillator', {
    title: 'UJT relaxation oscillator',
    kind: 'animation',
    category: 'analog',
    subcategory: 'semiconductors',
    description: 'A unijunction transistor relaxation oscillator: the timing capacitor charges through the timing resistor until the emitter reaches the peak-point voltage (the fraction η of the supply, plus one diode drop), the UJT fires, the capacitor dumps its charge through the base-1 resistor (a sharp pulse) and the cycle starts again. See the sawtooth, the pulses, the operating point moving around the emitter characteristic, and what happens if R_T is too small or too large.',
    howto:
      '* Watch one cycle: the dot climbs the **cut-off** part of the emitter curve while $C_T$ charges, jumps across the **negative-resistance** region when the UJT fires, slides down the **saturation** part as $C_T$ discharges, and drops back at the **valley point**. (The discharge really lasts only microseconds; the animation slows it down so you can see it.)\n' +
      '* Change $R_T$ and $C_T$: the period follows $T \\approx R_T C_T \\ln\\frac{1}{1-\\eta}$. The readouts compare that formula with the full calculation.\n' +
      '* Change $\\eta$ and $V_{BB}$: the peak voltage is $V_P = \\eta V_{BB} + V_D$, so the frequency depends on $\\eta$ but hardly on $V_{BB}$.\n' +
      '* Make $R_T$ very small (the UJT stays on: $R_T$ keeps feeding it more than the valley current, so it never switches off) or very large (it never gets the peak-point current it needs to fire, and the capacitor stalls just below $V_P$).',
    defaults: { VBB: 15, eta: 0.62, RT: 47e3, CT: 0.22e-6 },
    create(root, params, ctx) {
      const near = (arr, v) => arr.reduce((b, x) => (Math.abs(Math.log(x / v)) < Math.abs(Math.log(b / v)) ? x : b), arr[0]);
      let VBB = U.clamp(Number(params.VBB || 15), 8, 30);
      let eta = U.clamp(Number(params.eta || 0.62), 0.5, 0.8);
      let RT = near(RTS, Number(params.RT || 47e3));
      let CT = near(CTS, Number(params.CT || 0.22e-6));
      let m = ujtModel(VBB, eta, RT, CT);
      let a = 0; // animation position: whole cycles; charge takes 70 % of each, discharge 30 %
      let phase = 0;
      const c = ctx.canvas({ height: (w) => (w >= 700 ? 470 : 940) });
      const g = c.g;
      const api = { state: () => state(), set: (p) => set(p), destroy() {} };
      function state() {
        return {
          VBB, eta, RT, CT, VP: m.VP, VV, T: m.T, f: m.f, Tformula: m.Tform, fFormula: m.fForm, mode: m.mode, oscillating: m.mode === 'osc',
          RTmin: m.RTmin, RTmax: m.RTmax, pulse: m.pulse, Td: m.Td,
        };
      }
      const gU = ctx.group('UJT');
      const slV = ctx.slider({ label: '$V_{BB}$', group: gU, min: 8, max: 30, step: 0.5, value: VBB, fmt: (v) => v.toFixed(1) + ' V', onInput: (v) => { VBB = v; update(); } });
      const slE = ctx.slider({ label: 'η', group: gU, min: 0.5, max: 0.8, step: 0.01, value: eta, fmt: (v) => v.toFixed(2), onInput: (v) => { eta = v; update(); } });
      const gT = ctx.group('Timing');
      const slR = ctx.slider({ label: '$R_T$', group: gT, min: 0, max: RTS.length - 1, step: 1, value: RTS.indexOf(RT), fmt: (v) => U.ohm(RTS[Math.round(v)]), onInput: (v) => { RT = RTS[Math.round(v)]; update(); } });
      const slC = ctx.slider({ label: '$C_T$', group: gT, min: 0, max: CTS.length - 1, step: 1, value: CTS.indexOf(CT), fmt: (v) => U.fmt(CTS[Math.round(v)], 'F'), onInput: (v) => { CT = CTS[Math.round(v)]; update(); } });
      const roP = ctx.readout('Peak voltage $V_P$');
      const roF = ctx.readout('Frequency', { color: 'var(--c-trace1)' });
      const roFF = ctx.readout('Formula $1/(R_TC_T\\ln\\frac{1}{1-\\eta})$');
      const roW = ctx.readout('$R_T$ must lie between');
      function update() {
        m = ujtModel(VBB, eta, RT, CT);
        ctx.emit(state());
        loop.redraw();
      }
      function set(p) {
        if (!p) return;
        if (p.VBB != null) { VBB = U.clamp(Number(p.VBB), 8, 30); slV.set(VBB); }
        if (p.eta != null) { eta = U.clamp(Number(p.eta), 0.5, 0.8); slE.set(eta); }
        if (p.RT != null) { RT = near(RTS, Number(p.RT)); slR.set(RTS.indexOf(RT)); }
        if (p.CT != null) { CT = near(CTS, Number(p.CT)); slC.set(CTS.indexOf(CT)); }
        update();
      }
      /** real time within the cycle for the animation position */
      function realT() {
        if (m.mode !== 'osc') return (a % 1) * Math.min(1e3, m.RT * m.CT * 3);
        const fr = a % 1;
        return fr < 0.7 ? (fr / 0.7) * m.Tc : m.Tc + ((fr - 0.7) / 0.3) * m.Td;
      }

      function layout(W, H) {
        if (W >= 700) {
          const cw = Math.min(330, W * 0.36), iw = Math.min(170, W * 0.18);
          return { circ: { x: 4, y: 6, w: cw, h: 270 }, ins: { x: cw + 10, y: 6, w: iw, h: 270 }, iv: { x: cw + iw + 16, y: 6, w: W - cw - iw - 22, h: 270 }, sc: { x: 6, y: 284, w: W - 12, h: H - 290 } };
        }
        return { circ: { x: 4, y: 6, w: W - 8, h: 270 }, ins: { x: 6, y: 284, w: W - 12, h: 200 }, iv: { x: 6, y: 492, w: W - 12, h: 250 }, sc: { x: 6, y: 750, w: W - 12, h: H - 756 } };
      }

      function drawCircuit(T, r, s) {
        K.panel(g, r, T, 'Circuit');
        const xB = r.x + 32, xR = r.x + r.w * 0.36, xU = r.x + r.w * 0.66;
        const yT = r.y + 40, yB = r.y + r.h - 28;
        const yE = r.y + r.h * 0.56;
        // UJT body center: emitter lead must meet the node at yE
        const ux = xU, uy = yE - 12;
        const vE = s.vE, iE = s.on ? s.iE : 0;
        const iBB = (VBB - 0) / (RBB + R1);
        const vB1 = R1 * (iE + iBB);
        const iRT = (VBB - vE) / RT, iC = iRT - iE;
        D.wire(g, [[xB, yT], [xU + 14, yT]], { v: VBB });
        D.battery(g, xB, (yT + yB) / 2 - 22, xB, (yT + yB) / 2 + 22, { v: VBB, i: -(iRT + iBB) });
        D.wire(g, [[xB, yT], [xB, (yT + yB) / 2 - 22]], { v: VBB });
        D.wire(g, [[xB, (yT + yB) / 2 + 22], [xB, yB]], { v: 0 });
        D.label(g, 'V_{BB}', xB + 16, (yT + yB) / 2 - 8, { size: 12, bold: true, color: T.ink });
        D.label(g, VBB.toFixed(1) + ' V', xB + 16, (yT + yB) / 2 + 9, { size: 11, mono: true, color: T.muted });
        D.wire(g, [[xR, yT], [xR, yT + 10]], { v: VBB });
        D.resistor(g, xR, yT + 10, xR, yE - 6, { len: 46, ohms: RT, v: VBB - vE, i: iRT });
        D.label(g, 'R_{T}', xR - 14, (yT + yE) / 2 - 6, { align: 'right', size: 12, bold: true, color: T.ink });
        D.label(g, U.ohm(RT), xR - 14, (yT + yE) / 2 + 10, { align: 'right', size: 10.5, mono: true, color: T.muted });
        D.wire(g, [[xR, yE - 6], [xR, yE + 4]], { v: vE });
        D.capacitor(g, xR, yE + 4, xR, yB - 8, { gap: 8, plate: 12, v: vE, i: iC, charge: vE / VBB });
        D.wire(g, [[xR, yB - 8], [xR, yB]], { v: 0 });
        D.label(g, 'C_{T}', xR - 16, (yE + yB) / 2 - 6, { align: 'right', size: 12, bold: true, color: T.ink });
        D.label(g, U.fmt(CT, 'F'), xR - 16, (yE + yB) / 2 + 10, { align: 'right', size: 10.5, mono: true, color: T.muted });
        // UJT symbol (canvas): bar, B2 up, B1 down, emitter from the left
        const bx = ux + 4;
        g.save();
        g.strokeStyle = SK.rgba(T.muted, 0.6);
        g.lineWidth = 1.4;
        g.fillStyle = s.on ? SK.rgba(T.warn, 0.18) : T.simBg;
        g.beginPath();
        g.arc(ux, uy, 20, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = s.on ? T.warn : T.ink;
        g.lineWidth = 3.4;
        g.beginPath();
        g.moveTo(bx, uy - 13);
        g.lineTo(bx, uy + 13);
        g.stroke();
        g.restore();
        const xLead = bx + 10;
        K.line(g, [[bx, uy - 9], [xLead, uy - 9], [xLead, uy - 28]], T.wire, 2.4);
        K.line(g, [[bx, uy + 9], [xLead, uy + 9], [xLead, uy + 28]], T.wire, 2.4);
        K.line(g, [[ux - 30, yE], [bx - 12, yE], [bx, uy + 2]], T.wire, 2.4);
        D.arrow(g, bx - 12, yE, bx - 1, uy + 3, { color: T.wire, width: 2.2, head: 7 });
        D.wire(g, [[xR, yE], [ux - 30, yE]], { v: vE });
        D.dot(g, xR, yE, 3.5, T.wire);
        D.meterPin(g, ux - 30, yE, { i: -iE, v: vE });
        D.wire(g, [[xLead, uy - 28], [xLead, yT], [xU + 14, yT]], { v: VBB });
        D.meterPin(g, xLead, uy - 28, { i: -iBB, v: VBB });
        D.wire(g, [[xLead, uy + 28], [xLead, uy + 38]], { v: vB1 });
        D.meterPin(g, xLead, uy + 28, { i: iE + iBB, v: vB1 });
        D.resistor(g, xLead, uy + 38, xLead, yB - 4, { len: 34, ohms: R1, v: vB1, i: iE + iBB });
        D.wire(g, [[xLead, yB - 4], [xLead, yB], [xB, yB]], { v: 0 });
        D.label(g, 'B2', xLead + 6, uy - 24, { size: 10.5, bold: true, color: T.muted });
        D.label(g, 'B1', xLead + 6, uy + 26, { size: 10.5, bold: true, color: T.muted });
        D.label(g, 'E', ux - 30, yE - 10, { size: 10.5, bold: true, color: T.muted });
        D.label(g, 'R_{1} 47 Ω', xLead + 12, (uy + 38 + yB) / 2, { size: 10.5, mono: true, color: T.muted });
        D.ground(g, xB, yB + 12);
        D.wire(g, [[xB, yB], [xB, yB + 4]], { v: 0 });
        // output tap
        K.line(g, [[xLead, uy + 42], [r.x + r.w - 10, uy + 42]], T.trace2, 1.6, [3, 3]);
        D.label(g, 'out', r.x + r.w - 12, uy + 32, { align: 'right', size: 10.5, bold: true, color: T.trace2 });
        // charge / discharge current dots
        if (s.on) D.flow(g, [[xR, yE + 4], [xR, yE], [ux - 30, yE], [bx, uy], [xLead, uy + 9], [xLead, yB], [xR, yB], [xR, yE + 4]], phase * 70, { spacing: 18, color: T.warn });
        else if (iRT > 1e-7) D.flow(g, [[xR, yT], [xR, yE + 2]], phase * 25, { spacing: 20 });
      }

      function drawInside(T, r, s) {
        K.panel(g, r, T, 'Inside the bar');
        const x = r.x + r.w * 0.55, yTop = r.y + 40, yBot = r.y + r.h - 30;
        const yTap = yTop + (1 - eta) * (yBot - yTop);
        // n-type bar
        g.save();
        D.roundRect(g, x - 12, yTop, 24, yBot - yTop, 5);
        g.fillStyle = SK.rgba(T.ntype, 0.35);
        g.fill();
        g.strokeStyle = T.ntype;
        g.lineWidth = 1.5;
        g.stroke();
        // B1 region floods with holes when it fires (its resistance collapses)
        if (s.on) {
          D.roundRect(g, x - 12, yTap, 24, yBot - yTap, 5);
          g.fillStyle = SK.rgba(T.ptype, 0.35);
          g.fill();
          for (let k = 0; k < 10; k++) {
            const yy = yTap + ((k * 0.11 + phase * 0.9) % 1) * (yBot - yTap);
            SK.hole(g, x - 6 + (k % 3) * 6, yy, 3, T);
          }
        }
        g.restore();
        // p emitter
        g.save();
        g.fillStyle = SK.rgba(T.ptype, 0.7);
        g.fillRect(x - 26, yTap - 6, 14, 12);
        g.restore();
        K.line(g, [[r.x + 10, yTap], [x - 26, yTap]], T.wire, 2.2);
        D.label(g, 'E (p)', r.x + 10, yTap - 12, { size: 10.5, bold: true, color: T.ink });
        D.label(g, 'B2', x + 18, yTop + 6, { size: 10.5, bold: true, color: T.muted });
        D.label(g, 'B1', x + 18, yBot - 6, { size: 10.5, bold: true, color: T.muted });
        D.label(g, 'R_{B2}', x + 18, (yTop + yTap) / 2, { size: 10.5, color: T.muted });
        D.label(g, s.on ? 'R_{B1} ↓' : 'R_{B1}', x + 18, (yTap + yBot) / 2, { size: 10.5, bold: s.on, color: s.on ? T.warn : T.muted });
        D.label(g, 'η = ' + eta.toFixed(2), r.x + 10, r.y + r.h - 12, { size: 11, mono: true, bold: true, color: T.accent });
      }

      function drawIV(T, r, s) {
        K.panel(g, r, T, 'Emitter characteristic (current on a log scale)');
        const pr = { x: r.x + 44, y: r.y + 34, w: r.w - 58, h: r.h - 76 };
        const yTop = Math.ceil((m.VP + 2) / 5) * 5;
        const mp = D.axes(g, pr, { x: [-6, 0], y: [0, yTop], ticksX: 6, ticksY: 4, crossX: -6, fmtX: (v) => ['1 µA', '10 µA', '100 µA', '1 mA', '10 mA', '100 mA', '1 A'][Math.round(v + 6)], fmtY: (v) => v.toFixed(0), xLabel: 'I_{E}', yLabel: 'V_{E} (V)' });
        const lg = Math.log10;
        // cut-off branch, negative resistance, saturation
        const cut = [], neg = [], sat = [];
        for (let k = 0; k <= 30; k++) {
          const v = VV * 0.2 + ((m.VP - VV * 0.2) * k) / 30;
          const i = IP * Math.pow(Math.max(1e-6, (v - VV * 0.2) / (m.VP - VV * 0.2)), 6);
          cut.push([Math.max(-6, lg(Math.max(1e-6, i))), v]);
        }
        for (let k = 0; k <= 30; k++) {
          const f = k / 30;
          const li = lg(IP) + (lg(IV) - lg(IP)) * f;
          neg.push([li, m.VP - (m.VP - VV) * (f * f * (3 - 2 * f))]);
        }
        for (let k = 0; k <= 60; k++) {
          const li = lg(IV) + (0 - lg(IV)) * (k / 60);
          const v = VV + (Math.pow(10, li) - IV) * RS;
          if (v > yTop) break;
          sat.push([li, v]);
        }
        D.plot(g, mp, cut, { color: T.trace1, width: 2.4 });
        D.plot(g, mp, neg, { color: T.bad, width: 2.4, dash: [6, 4] });
        D.plot(g, mp, sat, { color: T.trace2, width: 2.4 });
        D.label(g, 'peak point', mp.X(lg(IP)) + 8, mp.Y(m.VP) - 2, { size: 10.5, bold: true, color: T.ink });
        D.label(g, 'valley', mp.X(lg(IV)) - 4, mp.Y(VV) + 14, { align: 'center', size: 10.5, bold: true, color: T.ink });
        D.label(g, 'negative resistance', mp.X((lg(IP) + lg(IV)) / 2) + 6, mp.Y((m.VP + VV) / 2) - 8, { size: 10.5, color: T.bad, bg: SK.rgba(T.panel, 0.8) });
        D.label(g, 'cut-off', mp.X(-5.9), mp.Y(m.VP * 0.5), { size: 10.5, color: T.trace1, bg: SK.rgba(T.panel, 0.8) });
        D.label(g, 'saturation', mp.X(lg(0.03)) + 8, mp.Y(VV + (0.03 - IV) * RS) + 4, { align: 'left', size: 10.5, color: T.trace2, bg: SK.rgba(T.panel, 0.8) });
        // operating point: firing jumps straight across (the capacitor holds its voltage), then slides down
        const px = s.on ? lg(Math.max(IV, s.iE)) : Math.max(-6, lg(Math.max(1e-6, s.iE)));
        const py = Math.min(yTop, s.vE);
        D.dot(g, mp.X(px), mp.Y(py), 6.5, T.accent);
        D.dot(g, mp.X(px), mp.Y(py), 2.5, T.simBg);
        D.label(g, 'V_{E}: emitter to ground, including R_{1}', pr.x + pr.w - 4, pr.y + 8, { align: 'right', size: 10, color: T.muted, bg: SK.rgba(T.panel, 0.85) });
      }

      function drawScope(T, r, tCycle) {
        K.panel(g, r, T, 'Scope: emitter voltage (sawtooth) and base-1 output (pulses)');
        const per = m.mode === 'osc' ? m.T : m.RT * m.CT * 3;
        const span = 3 * per;
        const hh = (r.h - 76) / 2;
        const pe = { x: r.x + 44, y: r.y + 32, w: r.w - 58, h: hh };
        const pbx = { x: r.x + 44, y: r.y + 32 + hh + 14, w: r.w - 58, h: hh };
        const yMax = Math.ceil((m.VP + 1) / 5) * 5;
        const yB = Math.max(5, Math.ceil((m.pulse + 0.5) / 2) * 2);
        const fmtT = (t) => (span < 3e-3 ? (t * 1e6).toFixed(0) : span < 3 ? (t * 1e3).toFixed(span < 0.03 ? 1 : 0) : t.toFixed(1));
        const unit = span < 3e-3 ? 'µs' : span < 3 ? 'ms' : 's';
        const mp = D.axes(g, pe, { x: [0, span], y: [0, yMax], ticksX: 6, ticksY: 2, fmtX: () => '', fmtY: (v) => v.toFixed(0) });
        const mb = D.axes(g, pbx, { x: [0, span], y: [0, yB], ticksX: 6, ticksY: 2, fmtX: fmtT, fmtY: (v) => v.toFixed(0), xLabel: 'time (' + unit + ')' });
        D.label(g, 'v_{B1} (V)', pbx.x + 6, pbx.y + 8, { size: 11, bold: true, color: T.trace2, bg: SK.rgba(T.panel, 0.8) });
        const N = 900;
        const ptE = [], ptB = [];
        for (let k = 0; k <= N; k++) {
          const t = (span * k) / N;
          const q = ujtAt(m, t);
          ptE.push([t, q.vE]);
          ptB.push([t, q.on ? R1 * q.iE : 0]);
        }
        if (m.mode === 'osc') {
          // each pulse is far narrower than a pixel: draw it as a spike of the right height
          for (let n = 0; n < 3; n++) {
            const t0 = n * per + m.Tc, w = Math.max(m.Td, span / 500);
            D.plot(g, mb, [[0, 0], [t0, 0], [t0, m.pulse], [t0 + w, R1 * IV], [t0 + w, 0], [span, 0]], { color: T.trace2, width: 2 });
          }
        } else D.plot(g, mb, ptB, { color: T.trace2, width: 2 });
        D.plot(g, mp, ptE, { color: T.trace1, width: 2.2 });
        K.line(g, [[pe.x, mp.Y(m.VP)], [pe.x + pe.w, mp.Y(m.VP)]], T.muted, 1.1, [4, 4]);
        D.label(g, 'V_{P}', pe.x + pe.w - 4, mp.Y(m.VP) - 9, { align: 'right', size: 10.5, bold: true, color: T.muted });
        const tc = Math.min(span, tCycle + per); // cursor in the second cycle
        if (m.mode === 'osc') K.line(g, [[mp.X(tc), pe.y], [mp.X(tc), pbx.y + pbx.h]], T.accent, 1.2, [3, 3]);
        D.label(g, 'v_{E} (V)', pe.x + 6, pe.y + 8, { size: 11, bold: true, color: T.trace1, bg: SK.rgba(T.panel, 0.8) });
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          a += dt / 3;
          phase += dt;
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { a = 0; } });

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout(c.W, c.H);
        const tc = realT();
        const s = ujtAt(m, tc);
        drawCircuit(T, L.circ, s);
        drawInside(T, L.ins, s);
        drawIV(T, L.iv, s);
        drawScope(T, L.sc, tc);
        roP.set(K.fmtV(m.VP));
        roF.set(m.mode === 'osc' ? U.fmt(m.f, 'Hz') : m.mode === 'latched' ? 'stuck on' : 'never fires');
        roFF.set(U.fmt(m.fForm, 'Hz'));
        roW.set(U.ohm(m.RTmin) + ' and ' + U.ohm(m.RTmax));
        ctx.note(m.mode === 'latched' ? '**$R_T$ is too small**: it can feed more than the valley current (' + K.fmtI(IV) + '), so once fired the UJT never switches off. Use at least ' + U.ohm(m.RTmin) + '.' :
          m.mode === 'stuck' ? '**$R_T$ is too large**: by the time the capacitor nears $V_P$ the current through $R_T$ is below the peak-point current (' + K.fmtI(IP) + '), so the UJT never fires.' :
            s.on ? 'Fired: the emitter–B1 junction conducts, holes flood the lower part of the bar and its resistance collapses. The capacitor empties through $R_1$ in about ' + K.fmtT(m.Td) + ', giving a pulse of ' + K.fmtV(m.pulse) + ' at B1.' : '');
      }
      ctx.onSettings(() => loop.redraw());
      ctx.emit(state());
      return api;
    },
  });

  /* ================================================================== IGBT vs MOSFET */
  const CLASSES = {
    100: { name: '100 V', bus: 48, mos: { R: 0.005, hot: 1.7, E: 0.03e-3 }, igbt: { V0: [0.7, 0.6], r: [0.012, 0.016], E: 0.2e-3 } },
    650: { name: '650 V', bus: 400, mos: { R: 0.06, hot: 2.0, E: 0.25e-3 }, igbt: { V0: [0.8, 0.7], r: [0.02, 0.028], E: 1.2e-3 } },
    1200: { name: '1200 V', bus: 800, mos: { R: 0.4, hot: 2.2, E: 0.6e-3 }, igbt: { V0: [1.0, 0.9], r: [0.025, 0.035], E: 3.0e-3 } },
  };
  const FREQS = [1e3, 2e3, 5e3, 10e3, 20e3, 50e3, 100e3, 200e3];

  EL.sim('igbt-vs-mosfet', {
    title: 'IGBT or MOSFET? Conduction and switching losses',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'semiconductors',
    description: 'Compare a MOSFET and an IGBT of the same voltage class and similar size. The MOSFET’s on-state voltage is its current times its on-resistance; the IGBT’s is a fixed knee of about 0.7–1 V plus a small slope, so at high current and high voltage the IGBT conducts better. But the IGBT turns off with a tail current, so its switching loss is larger and grows with frequency.',
    howto:
      '* The left chart shows **on-state voltage** against current. Where the lines cross, the two devices conduct equally well; above that current the IGBT wins.\n' +
      '* Try each **voltage class**: a 100 V MOSFET has a tiny $R_{DS(on)}$ and wins everywhere; at 1200 V the silicon MOSFET’s $R_{DS(on)}$ is large and the IGBT wins easily on conduction.\n' +
      '* Switch the **junction temperature** to 125 °C: a MOSFET’s $R_{DS(on)}$ roughly doubles when hot.\n' +
      '* Raise the **switching frequency** and watch the bars: the IGBT’s switching loss (its tail current) eventually outweighs its better conduction.',
    defaults: { cls: 650, I: 30, f: 20e3, hot: true },
    create(root, params, ctx) {
      let cls = CLASSES[params.cls] ? Number(params.cls) : 650;
      let I = U.clamp(Number(params.I == null ? 30 : params.I), 1, 60);
      let f = FREQS.includes(Number(params.f)) ? Number(params.f) : 20e3;
      let hot = params.hot == null ? true : !!params.hot;
      const DUTY = 0.5;
      const c = ctx.canvas({ height: (w) => (w >= 700 ? 400 : 860) });
      const g = c.g;
      const api = { state: () => state(), set: (p) => set(p), destroy() {} };
      const Rm = () => CLASSES[cls].mos.R * (hot ? CLASSES[cls].mos.hot : 1);
      const ig = () => ({ V0: CLASSES[cls].igbt.V0[hot ? 1 : 0], r: CLASSES[cls].igbt.r[hot ? 1 : 0] });
      function losses(i, fr) {
        const C = CLASSES[cls];
        const q = ig();
        const Vds = i * Rm(), Vce = q.V0 + q.r * i;
        const PcM = DUTY * Vds * i, PcI = DUTY * Vce * i;
        const PsM = fr * C.mos.E * (i / 30), PsI = fr * C.igbt.E * (i / 30);
        return { Vds, Vce, PcM, PcI, PsM, PsI, PM: PcM + PsM, PI: PcI + PsI };
      }
      function state() {
        const L = losses(I, f);
        const q = ig();
        const Ix = Rm() > q.r ? q.V0 / (Rm() - q.r) : Infinity;
        return {
          cls, I, f, hot, Rds: Rm(), V0: q.V0, r: q.r, Vds: L.Vds, Vce: L.Vce, PcondM: L.PcM, PcondI: L.PcI, PswM: L.PsM, PswI: L.PsI,
          Pmos: L.PM, Pigbt: L.PI, Ix, winner: L.PI < L.PM ? 'igbt' : 'mosfet', duty: DUTY, bus: CLASSES[cls].bus,
        };
      }
      const gD = ctx.group('Devices');
      const segC = ctx.segmented({ label: 'Voltage class', group: gD, value: cls, options: [[100, '100 V'], [650, '650 V'], [1200, '1200 V']], onChange: (v) => { cls = Number(v); upd(); } });
      const tgH = ctx.toggle({ label: 'Hot (125 °C junction)', group: gD, value: hot, onChange: (v) => { hot = v; upd(); } });
      const gO = ctx.group('Operating point');
      const slI = ctx.slider({ label: 'Current', group: gO, min: 1, max: 60, step: 1, value: I, fmt: (v) => v.toFixed(0) + ' A', onInput: (v) => { I = v; upd(); } });
      const slF = ctx.slider({ label: 'Switching frequency', group: gO, min: 0, max: FREQS.length - 1, step: 1, value: FREQS.indexOf(f), fmt: (v) => U.fmt(FREQS[Math.round(v)], 'Hz'), onInput: (v) => { f = FREQS[Math.round(v)]; upd(); } });
      const roM = ctx.readout('MOSFET total', { color: 'var(--c-trace1)' });
      const roI = ctx.readout('IGBT total', { color: 'var(--c-trace2)' });
      const roX = ctx.readout('Equal conduction at');
      function upd() {
        ctx.emit(state());
        draw();
      }
      function set(p) {
        if (!p) return;
        if (p.cls != null && CLASSES[p.cls]) { cls = Number(p.cls); segC.set(cls); }
        if (p.hot != null) { hot = !!p.hot; tgH.input.checked = hot; }
        if (p.I != null) { I = U.clamp(Number(p.I), 1, 60); slI.set(I); }
        if (p.f != null && FREQS.includes(Number(p.f))) { f = Number(p.f); slF.set(FREQS.indexOf(f)); }
        upd();
      }
      function layout(W, H) {
        if (W >= 700) {
          const a = (W - 18) * 0.5;
          return { v: { x: 6, y: 6, w: a, h: H - 12 }, b: { x: a + 12, y: 6, w: W - a - 18, h: 230 }, t: { x: a + 12, y: 242, w: W - a - 18, h: H - 248 } };
        }
        return { v: { x: 6, y: 6, w: W - 12, h: 320 }, b: { x: 6, y: 334, w: W - 12, h: 260 }, t: { x: 6, y: 602, w: W - 12, h: H - 608 } };
      }
      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout(c.W, c.H);
        const st = state();
        const cM = T.trace1, cI = T.trace2;
        // on-state voltage chart
        K.panel(g, L.v, T, 'On-state voltage against current (' + CLASSES[cls].name + ' devices, ' + (hot ? '125' : '25') + ' °C)');
        const pr = { x: L.v.x + 48, y: L.v.y + 40, w: L.v.w - 62, h: L.v.h - 84 };
        const vTop = Math.max(2, Math.ceil(Math.min(Rm() * 60, 8) * 1.1 * 2) / 2, Math.ceil((ig().V0 + ig().r * 60) * 2) / 2 + 0.5);
        const m = D.axes(g, pr, { x: [0, 60], y: [0, vTop], ticksX: 6, ticksY: 4, fmtX: (v) => v.toFixed(0), fmtY: (v) => U.sig(v, 2), xLabel: 'current (A)', yLabel: 'V' });
        const pM = [], pI = [];
        for (let i = 0; i <= 60; i += 0.5) {
          if (i * Rm() <= vTop) pM.push([i, i * Rm()]);
          pI.push([i, Math.min(vTop, ig().V0 + ig().r * i)]);
        }
        D.plot(g, m, pM, { color: cM, width: 2.6 });
        D.plot(g, m, pI, { color: cI, width: 2.6 });
        if (isFinite(st.Ix) && st.Ix <= 60) {
          const vx = st.Ix * Rm();
          D.dot(g, m.X(st.Ix), m.Y(vx), 5, T.accent);
          D.label(g, 'equal at ' + st.Ix.toFixed(1) + ' A', m.X(st.Ix) + 8, m.Y(vx) + 14, { size: 10.5, bold: true, color: T.accent, bg: SK.rgba(T.panel, 0.85) });
        }
        K.line(g, [[m.X(I), pr.y], [m.X(I), pr.y + pr.h]], T.muted, 1.2, [3, 3]);
        D.label(g, 'MOSFET: I·R_{DS(on)}, R = ' + (Rm() * 1000).toFixed(0) + ' mΩ', pr.x + 8, pr.y + 8, { size: 11, bold: true, color: cM, bg: SK.rgba(T.panel, 0.85) });
        D.label(g, 'IGBT: ' + ig().V0.toFixed(1) + ' V + ' + (ig().r * 1000).toFixed(0) + ' mΩ·I', pr.x + 8, pr.y + 25, { size: 11, bold: true, color: cI, bg: SK.rgba(T.panel, 0.85) });
        D.label(g, 'at ' + I + ' A:  V_{DS} = ' + st.Vds.toFixed(2) + ' V,  V_{CE(on)} = ' + st.Vce.toFixed(2) + ' V', pr.x + 8, pr.y + 44, { size: 10.5, mono: true, color: T.ink, bg: SK.rgba(T.panel, 0.85) });
        // loss bars
        K.panel(g, L.b, T, 'Losses at ' + I + ' A, ' + U.fmt(f, 'Hz') + ', 50 % duty, ' + CLASSES[cls].bus + ' V bus');
        const bx = L.b.x + 96, bw = L.b.w - 160;
        const maxP = Math.max(st.Pmos, st.Pigbt) * 1.05 || 1;
        const row = (y, name, pc, ps, col) => {
          D.label(g, name, L.b.x + 12, y + 9, { size: 12, bold: true, color: T.ink }); // the bar carries the color; ink keeps the name readable
          g.save();
          g.fillStyle = col;
          g.fillRect(bx, y, (pc / maxP) * bw, 18);
          g.fillStyle = SK.rgba(col, 0.4);
          g.fillRect(bx + (pc / maxP) * bw, y, (ps / maxP) * bw, 18);
          g.restore();
          D.label(g, (pc + ps).toFixed(1) + ' W', bx + ((pc + ps) / maxP) * bw + 6, y + 9, { size: 11, mono: true, bold: true, color: T.ink });
          D.label(g, 'conduction ' + pc.toFixed(1) + ' W + switching ' + ps.toFixed(1) + ' W', bx, y + 30, { size: 10.5, color: T.muted });
        };
        row(L.b.y + 40, 'MOSFET', st.PcondM, st.PswM, cM);
        row(L.b.y + 104, 'IGBT', st.PcondI, st.PswI, cI);
        D.label(g, (st.winner === 'igbt' ? 'IGBT' : 'MOSFET') + ' runs cooler here', L.b.x + L.b.w - 12, L.b.y + L.b.h - 16, { align: 'right', size: 12, bold: true, color: T.ink });
        // turn-off waveforms
        K.panel(g, L.t, T, 'Turn-off current (sketch): the IGBT’s tail');
        const tr = { x: L.t.x + 40, y: L.t.y + 34, w: L.t.w - 54, h: L.t.h - 64 };
        const mt = D.axes(g, tr, { x: [0, 1.5], y: [0, 1.1], ticksX: 3, ticksY: 2, fmtX: (v) => v.toFixed(1), fmtY: () => '', xLabel: 'time (µs)', yLabel: 'I' });
        const wM = [], wI = [];
        for (let t = 0; t <= 1.5; t += 0.005) {
          wM.push([t, t < 0.1 ? 1 : Math.max(0, 1 - (t - 0.1) / 0.03)]);
          const fall = t < 0.1 ? 1 : t < 0.2 ? 1 - 0.75 * ((t - 0.1) / 0.1) : 0.25 * Math.exp(-(t - 0.2) / 0.3);
          wI.push([t, fall]);
        }
        D.plot(g, mt, wM, { color: cM, width: 2.2 });
        D.plot(g, mt, wI, { color: cI, width: 2.2 });
        D.label(g, 'tail: stored charge recombining', mt.X(0.45), mt.Y(0.22) - 6, { size: 10.5, color: cI, bg: SK.rgba(T.panel, 0.85) });
        roM.set(st.Pmos.toFixed(1) + ' W');
        roI.set(st.Pigbt.toFixed(1) + ' W');
        roX.set(isFinite(st.Ix) ? st.Ix.toFixed(1) + ' A' : 'never');
      }
      const loop = ctx.loop(() => draw(), { autoplay: false });
      ctx.onSettings(() => loop.redraw());
      ctx.emit(state());
      return api;
    },
  });
})();
