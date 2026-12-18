/* Transistor amplifiers — sim: ce-amplifier (lab bench)
 * A voltage-divider-biased common-emitter stage driven by a 1 kHz signal generator, with a DC
 * voltmeter and a two-channel oscilloscope. The transistor is a large-signal model, so the bench
 * shows gain, phase inversion, distortion and clipping as they really happen.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = EL.ampKit;
  const AK = EL.acKit;
  const S = EL.semiKit;

  EL.sim('ce-amplifier', {
    title: 'Common-emitter amplifier bench',
    kind: 'bench',
    category: 'analog',
    subcategory: 'amplifiers',
    description: 'A voltage-divider-biased common-emitter stage with a signal generator, DC voltmeter and two-channel oscilloscope. Change $R_C$, the emitter resistors, the bypass capacitor, the load and the input level, and watch gain, phase inversion and clipping.',
    howto:
      '* The generator gives a 1 kHz sine of amplitude $v_s$ (peak) through its source resistance $R_s$. **CH1** shows the AC voltage at the base, **CH2** the output after the coupling capacitor $C_2$.\n' +
      '* The readouts give the DC voltages (what a voltmeter would read with no signal), the emitter current and $r\'_e = 25\\text{ mV}/I_E$.\n' +
      '* Measure the gain as $V_{out(pp)}/V_{in(pp)}$ from the scope. Compare it with $R_C/r\'_e$ (emitter bypassed) or $R_C/(r\'_e + R_E)$ (no bypass capacitor).\n' +
      '* $R_{E1}$ is a **swamping resistor**: it stays in the AC path even with $C_E$ in place.\n' +
      '* Raise the input until the output flattens. Which side clips first depends on where the Q-point sits on the AC load line.\n' +
      '* Switch CH2 to **DC** coupling to see the signal riding on the collector’s DC voltage.',
    defaults: { vs: 0.005, RC: 3300, RE1: 0, RE2: 1000, bypass: true, RL: 0, Rs: 50, coupling: 'ac' },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w >= 700 ? A.clamp(w * 0.52, 380, 470) : w >= 520 ? 680 : 330 + Math.max(270, w * 0.72)) });
      const g = c.g;
      const VCC = 12, R1 = 47000, R2 = 10000;
      // 1-1.1-1.2-…-9 steps (never more than ~15 % apart) from 1 mV to 3 V
      const AMPS = [];
      [0.001, 0.01, 0.1, 1].forEach((d) => [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 2, 2.2, 2.5, 2.8, 3, 3.3, 3.6, 4, 4.5, 5, 5.5, 6, 7, 8, 9].forEach((m) => {
        const v = Number((m * d).toPrecision(3));
        if (v <= 3.0001) AMPS.push(v);
      }));
      const RCS = [2200, 3300, 4700, 5600];
      const RE2S = [560, 820, 1000, 1500];
      const RE1S = [0, 100, 220, 470];
      const RLS = [0, 10000, 4700, 3300, 1000];
      const RSS = [50, 1000, 10000];
      let vs = Number(params.vs) || 0.005;
      let RC = Number(params.RC) || 3300;
      let RE1 = Number(params.RE1) || 0;
      let RE2 = Number(params.RE2) || 1000;
      let bypass = params.bypass !== false;
      let RL = Number(params.RL) || 0;
      let Rs = Number(params.Rs) || 50;
      let coupling = params.coupling === 'dc' ? 'dc' : 'ac';
      let res = null;
      let clipCache = { key: '', v: 0 };
      let ph = 0;
      const flowPh = { b: 0, c: 0 };
      let lastNote = '';

      let mm = null; // rms of the AC parts, for the multimeter (its DC readings are the Q-point values)
      function compute() {
        res = A.ceStage({ VCC, R1, R2, RC, RE1, RE2, bypass, RL, Rs, vs, N: 160 });
        const ac = (fn) => A.dcac(res.wave, fn).ac;
        mm = { gen: ac((w) => w.vs), rs: ac((w) => w.vs - w.vin), b: ac((w) => w.vin), c: ac((w) => w.VC), e: ac((w) => w.VE), ie: ac((w) => w.IE) };
        ctx.emit(state());
      }
      function clipStart() {
        const key = [RC, RE1, RE2, bypass, RL, Rs].join('|');
        if (clipCache.key !== key) clipCache = { key, v: res.clipStart() };
        return clipCache.v;
      }
      function state() {
        const d = res.dc;
        return {
          VCC, R1, R2, RC, RE1, RE2, RE: RE1 + RE2, bypass, RL, load: RL > 0, Rs, vs, coupling,
          VB: d.VB, VE: d.VE, VC: d.VC, VCE: d.VCE, IE: d.IE, IC: d.IC, IB: d.IB, re: res.re,
          vinPP: res.vinPP, voutPP: res.voutPP, vinPk: res.vinPP / 2, voutPk: res.voutPP / 2,
          gain: res.gain, gainTheory: res.gainTheory, thd: res.thd, clip: res.clip, clipping: res.clip !== 'none',
          clipStart: clipStart(), Zin: res.Zin, rc: res.rc,
        };
      }
      /** Sample the periodic waveform at phase th (radians). */
      function at(th, key) {
        const N = res.wave.length;
        const f = (((th / (Math.PI * 2)) % 1) + 1) % 1 * N;
        const i = Math.floor(f);
        const a = res.wave[i % N][key], b = res.wave[(i + 1) % N][key];
        return a + (b - a) * (f - i);
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 700) {
          const sw = Math.min(440, Math.max(360, W * 0.47));
          return { sch: { x: 6, y: 6, w: sw - 6, h: H - 12 }, sc: { x: sw + 8, y: 6, w: W - sw - 14, h: H - 12 } };
        }
        const sh = 326;
        return { sch: { x: 4, y: 4, w: W - 8, h: sh - 6 }, sc: { x: 4, y: sh + 2, w: W - 8, h: H - sh - 6 } };
      }

      function badge(text, x, y, color, T, align) {
        return D.label(g, text, x, y, { size: 11, mono: true, bold: true, color, bg: T.dark ? T.scopeBg : A.alpha(T.scopeBg, 0.92), pad: 3, align: align || 'left' });
      }

      /* ---------------------------------------------------------- schematic */
      function drawSchematic(T, s) {
        AK.panel(g, s.x, s.y, s.w, s.h, { title: 'CIRCUIT' });
        const yRail = s.y + 44;
        const yG = s.y + s.h - 30;
        const ty = yRail + (yG - yRail) * 0.47;
        const xGen = s.x + 26;
        const xB = s.x + Math.max(128, s.w * 0.35);
        const tx = xB + Math.max(62, s.w * 0.16);
        const pins = A.bjt(g, tx, ty, 17, T);
        const xc = pins.c[0];
        const yC = ty - 54;
        const xCE = xc + 36;
        const xOut = Math.min(xc + Math.max(76, s.w * 0.2), s.x + s.w - 74);
        const xRL = xOut + 12;
        const wcol = T.wire;
        // rail and ground; wire potentials and part values: DC at the Q-point plus the rms signal
        const d = res.dc;
        const RE = RE1 + RE2, VX = d.IE * RE2; // the bypassable part and its voltage
        const acX = bypass ? 0 : mm.ie * RE2; // signal on the bypass capacitor's node
        D.wire(g, [[xB, yRail], [xc, yRail]], { v: VCC, vac: 0 });
        D.dot(g, xB, yRail, 3);
        D.dot(g, xc, yRail, 3);
        D.label(g, '+' + VCC + ' V', xB - 8, yRail - 1, { align: 'right', size: 12, bold: true, color: T.pos });
        D.label(g, 'V_{CC}', xB - 8, yRail - 16, { align: 'right', size: 10.5, color: T.muted });
        D.wire(g, [[xGen, yG], [RL > 0 ? xRL : xCE, yG]]);
        D.ground(g, xB, yG + 9);
        // generator: vertical source between the base line and ground
        const gy = (ty + yG) / 2 + 6;
        D.wire(g, [[xGen, ty], [xGen, gy - 15]], { v: 0, vac: mm.gen });
        D.wire(g, [[xGen, gy + 15], [xGen, yG]]);
        A.gen(g, xGen, gy, 15, T);
        D.label(g, '1 kHz', xGen + 19, gy + 17, { size: 10, color: T.muted, mono: true });
        // Rs and C1 along the base line
        const rs0 = xGen, rs1 = xGen + 44;
        D.resistor(g, rs0, ty, rs1, ty, { len: 26, ohms: Rs, v: 0, i: 0, vac: mm.rs, iac: mm.rs / Rs });
        D.label(g, 'R_s', (rs0 + rs1) / 2 + 2, ty - 18, { align: 'center', size: 11.5, bold: true });
        const c1x = (rs1 + xB) / 2;
        D.wire(g, [[rs1, ty], [c1x - 4, ty]], { v: 0, vac: mm.b });
        D.capacitor(g, c1x - 4, ty, c1x + 4, ty, { gap: 7, plate: 10, v: -d.VB, vac: 0, i: 0, iac: mm.rs / Rs });
        D.wire(g, [[c1x + 4, ty], [xB, ty]], { v: d.VB, vac: mm.b });
        D.label(g, 'C_1', c1x, ty - 18, { align: 'center', size: 11.5, bold: true });
        // divider
        D.resistor(g, xB, yRail, xB, ty, { len: Math.min(40, (ty - yRail) * 0.6), ohms: R1, v: VCC - d.VB, i: (VCC - d.VB) / R1, vac: mm.b, iac: mm.b / R1 });
        D.resistor(g, xB, ty, xB, yG, { len: Math.min(40, (yG - ty) * 0.5), ohms: R2, v: d.VB, i: d.VB / R2, vac: mm.b, iac: mm.b / R2 });
        S.sideLabel(g, xB - 2, (yRail + ty) / 2, 'R_1', '47 kΩ', -1, T);
        S.sideLabel(g, xB - 2, (ty + yG) / 2 - 4, 'R_2', '10 kΩ', -1, T);
        D.dot(g, xB, ty, 3.2);
        D.wire(g, [[xB, ty], [pins.b[0], ty]], { v: d.VB, vac: mm.b });
        // the multimeter cannot see A.bjt or the +V_CC terminal: the DC current out of each lead
        D.meterPin(g, pins.b[0], pins.b[1], { i: -d.IB });
        D.meterPin(g, pins.c[0], pins.c[1], { i: -d.IC });
        D.meterPin(g, pins.e[0], pins.e[1], { i: d.IE });
        D.meterPin(g, xB, yRail, { i: (VCC - d.VB) / R1 + d.IC });
        // collector
        D.resistor(g, xc, yRail, xc, yC, { len: Math.min(40, (yC - yRail) * 0.75), ohms: RC, v: VCC - d.VC, i: d.IC, vac: mm.c, iac: mm.c / RC });
        S.sideLabel(g, xc - 2, (yRail + yC) / 2, 'R_C', EL.util.ohm(RC), -1, T);
        D.wire(g, [[xc, yC], [xc, pins.c[1]]], { v: d.VC, vac: mm.c });
        D.dot(g, xc, yC, 3.2);
        // emitter chain
        let yX = pins.e[1];
        if (RE1 > 0) {
          const y2 = pins.e[1] + 42;
          D.resistor(g, xc, pins.e[1], xc, y2, { len: 28, color: T.analog, ohms: RE1, v: d.IE * RE1, i: d.IE, vac: mm.ie * RE1, iac: mm.ie });
          D.label(g, 'R_{E1}', xc - 12, pins.e[1] + 14, { align: 'right', size: 11.5, bold: true, color: T.analog });
          D.label(g, EL.util.ohm(RE1), xc - 12, pins.e[1] + 29, { align: 'right', size: 10.5, mono: true, color: T.muted });
          yX = y2;
        } else {
          yX = pins.e[1] + 8;
          D.wire(g, [[xc, pins.e[1]], [xc, yX]], { v: d.IE * RE, vac: mm.e });
        }
        D.resistor(g, xc, yX, xc, yG, { len: Math.min(36, (yG - yX) * 0.62), ohms: RE2, v: VX, i: d.IE, vac: acX, iac: bypass ? 0 : mm.ie });
        D.label(g, RE1 > 0 ? 'R_{E2}' : 'R_E', xc - 12, (yX + yG) / 2 - 7, { align: 'right', size: 11.5, bold: true });
        D.label(g, EL.util.ohm(RE2), xc - 12, (yX + yG) / 2 + 8, { align: 'right', size: 10.5, mono: true, color: T.muted });
        D.dot(g, xc, yX, 3.2);
        // bypass capacitor
        const ceCol = bypass ? wcol : A.alpha(T.muted, 0.5);
        D.wire(g, [[xc, yX], [xCE, yX]], { color: ceCol, dash: bypass ? null : [4, 4], v: VX, vac: acX });
        // in place it carries the whole signal part of the emitter current; removed, nothing
        D.capacitor(g, xCE, yX, xCE, yG, { color: ceCol, gap: 7, plate: 10, v: VX, vac: acX, i: 0, iac: bypass ? mm.ie : 0 });
        D.label(g, 'C_E', xCE + 14, (yX + yG) / 2 - (bypass ? 0 : 7), { size: 11.5, bold: true, color: bypass ? T.ink : T.muted });
        if (!bypass) D.label(g, 'removed', xCE + 14, (yX + yG) / 2 + 8, { size: 10, color: T.bad });
        if (bypass) D.dot(g, xCE, yG, 3);
        // output coupling and load
        const c2x = (xc + xOut) / 2;
        D.wire(g, [[xc, yC], [c2x - 4, yC]], { v: d.VC, vac: mm.c });
        D.capacitor(g, c2x - 4, yC, c2x + 4, yC, { gap: 7, plate: 10, v: d.VC, vac: 0, i: 0, iac: RL > 0 ? mm.c / RL : 0 });
        D.wire(g, [[c2x + 4, yC], [xRL, yC]], { v: 0, vac: mm.c });
        D.label(g, 'C_2', c2x, yC - 18, { align: 'center', size: 11.5, bold: true });
        if (RL > 0) {
          D.resistor(g, xRL, yC, xRL, yG, { len: Math.min(40, (yG - yC) * 0.4), ohms: RL, v: 0, i: 0, vac: mm.c, iac: mm.c / RL });
          S.sideLabel(g, xRL + 2, (yC + yG) / 2, 'R_L', EL.util.ohm(RL), 1, T);
          D.dot(g, xRL, yG, 3);
        } else {
          g.save();
          g.fillStyle = T.simBg;
          g.strokeStyle = wcol;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(xRL, yC, 4, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
          D.label(g, 'no load', xRL, yC + 18, { align: 'center', size: 10.5, color: T.muted });
        }
        D.label(g, 'Q_1', tx + 22, ty - 6, { size: 11.5, bold: true });
        D.label(g, 'β ≈ 150', tx + 22, ty + 9, { size: 10, color: T.muted, mono: true });
        // probes
        badge('CH1', (c1x + xB) / 2 + 6, ty + 16, T.trace1, T, 'center');
        badge('CH2', xRL, yC - 18, T.trace2, T, 'center');
        // charges: collector loop and base trickle, speed follows the instantaneous currents
        const ic = Math.max(0, at(ph, 'IC'));
        if (ic > 1e-6) {
          D.flow(g, [[xc, yRail], [xc, pins.c[1]]], flowPh.c, { spacing: 22, r: 3 });
          D.flow(g, [[xc, pins.e[1]], [xc, yG]], flowPh.c, { spacing: 22, r: 3 });
        }
        if (res.dc.IB > 1e-7) D.flow(g, [[xB, yRail], [xB, ty], [pins.b[0], ty]], flowPh.b, { spacing: 26, r: 2.6 });
        return { yRail, yG };
      }

      /* -------------------------------------------------------------- scope */
      let screen = null;
      function drawScope(T, b) {
        AK.panel(g, b.x, b.y, b.w, b.h, { title: 'OSCILLOSCOPE · 1 kHz', fill: T.dark ? '#141b2b' : '#dfe3ea' });
        const r = { x: b.x + 10, y: b.y + 24, w: b.w - 20, h: b.h - 24 - 32 };
        screen = r;
        const vinPk = Math.max(Math.abs(res.vinPP / 2), 1e-6);
        const v1 = A.niceCeil(vinPk / 3.2);
        const voPk = Math.max(Math.abs(res.voutHi), Math.abs(res.voutLo), 1e-6);
        const v2 = coupling === 'dc' ? 2 : A.niceCeil(voPk / 3.2);
        const off2 = coupling === 'dc' ? -3.5 : 0;
        const span = 2; // periods across the screen
        const fn1 = (t) => at(t * Math.PI * 2, 'vin');
        const fn2 = coupling === 'dc' ? (t) => at(t * Math.PI * 2, 'VC') : (t) => at(t * Math.PI * 2, 'vout');
        D.scope(g, r, {
          divX: 10, divY: 8, tSpan: span, t0: 0,
          traces: [
            { fn: fn1, color: T.trace1, vPerDiv: v1, offsetDiv: 0, label: 'CH1 v_{in} (base)' },
            { fn: fn2, color: T.trace2, vPerDiv: v2, offsetDiv: off2, label: coupling === 'dc' ? 'CH2 v_{C} (DC coupled)' : 'CH2 v_{out}' },
          ],
        });
        const divH = r.h / 8;
        g.save();
        D.roundRect(g, r.x, r.y, r.w, r.h, 8);
        g.clip();
        // ground markers
        [[r.y + r.h / 2, T.trace1, '1'], [r.y + r.h / 2 - off2 * divH, T.trace2, '2']].forEach(([yy, col, nn]) => {
          g.fillStyle = col;
          g.beginPath();
          g.moveTo(r.x, yy - 6);
          g.lineTo(r.x + 9, yy);
          g.lineTo(r.x, yy + 6);
          g.closePath();
          g.fill();
          D.label(g, nn, r.x + 11, yy - 8, { size: 9.5, bold: true, mono: true, color: col });
        });
        if (coupling === 'dc') {
          const yv = r.y + r.h / 2 - off2 * divH - (VCC / v2) * divH;
          AK.dashed(g, r.x, yv, r.x + r.w, yv, A.alpha(T.scopeText, 0.6), [5, 4], 1);
          D.label(g, 'V_{CC} = 12 V', r.x + r.w - 6, yv + 9, { align: 'right', size: 10, mono: true, color: T.scopeText });
          const yq = r.y + r.h / 2 - off2 * divH - (res.dc.VC / v2) * divH;
          AK.dashed(g, r.x, yq, r.x + r.w, yq, A.alpha(T.trace2, 0.45), [3, 4], 1);
        }
        // beam position
        const tt = (((ph / (Math.PI * 2)) % span) + span) % span;
        const bx = r.x + (tt / span) * r.w;
        const y1 = r.y + r.h / 2 - (fn1(tt) / v1) * divH;
        const y2 = r.y + r.h / 2 - off2 * divH - (fn2(tt) / v2) * divH;
        D.dot(g, bx, y1, 4, T.trace1);
        D.dot(g, bx, y2, 4, T.trace2);
        // measurement box
        const lines = [['CH1', ctx.fmt(res.vinPP, 'V') + 'pp', T.trace1], ['CH2', ctx.fmt(res.voutPP, 'V') + 'pp', T.trace2]];
        const bw = 128;
        const bx0 = r.x + r.w - bw - 6;
        const by0 = r.y + 8;
        g.fillStyle = 'rgba(0,0,0,0.5)';
        D.roundRect(g, bx0, by0, bw, lines.length * 15 + 8, 5);
        g.fill();
        lines.forEach(([a, val, col], k) => {
          D.label(g, a, bx0 + 7, by0 + 11 + k * 15, { size: 10.5, mono: true, bold: true, color: col });
          D.label(g, val, bx0 + bw - 7, by0 + 11 + k * 15, { size: 10.5, mono: true, align: 'right', color: T.scopeText });
        });
        if (res.clip !== 'none') {
          const txt = res.clip === 'top' ? 'CLIPPING · cutoff' : res.clip === 'bottom' ? 'CLIPPING · saturation' : 'CLIPPING · both';
          D.label(g, txt, r.x + r.w / 2, r.y + r.h - 12, { align: 'center', size: 10.5, mono: true, bold: true, color: T.bad, bg: 'rgba(0,0,0,0.55)', pad: 3 });
        }
        g.restore();
        const yb = r.y + r.h + 15;
        let x = r.x;
        x += badge('CH1 ' + ctx.fmt(v1, 'V') + '/div', x, yb, T.trace1, T) + 10;
        badge('CH2 ' + ctx.fmt(v2, 'V') + '/div ' + coupling.toUpperCase(), x, yb, T.trace2, T);
        if (b.w > 380) badge('0.2 ms/div', r.x + r.w, yb, T.scopeText, T, 'right');
      }

      /* ------------------------------------------------------------ narration */
      function narrate() {
        const gT = EL.util.sig(res.gainTheory, 3);
        let note;
        if (res.dc.VCE < 0.3) note = '**Q-point saturated.** Even with no signal $V_{CE}$ is only ' + EL.util.sig(res.dc.VCE, 2) + ' V: this much emitter current through $R_C$ = ' + EL.util.ohm(RC) + ' would drop more voltage than the supply has left, so the transistor is saturated and outside its active region. It cannot amplify properly — choose a smaller $R_C$ or a larger $R_E$.';
        else if (res.clip === 'top') note = '**Clipping at cutoff.** On the negative input peaks the base–emitter voltage falls so far that the transistor switches off: $i_C$ drops to zero and the collector rises to its highest value, so the **top** of the output is flattened. The Q-point is too close to cutoff for this swing (here $I_{CQ} r_c$ is the smaller limit).';
        else if (res.clip === 'bottom') note = '**Clipping at saturation.** On the positive input peaks the collector falls until $V_{CE}$ is only about 0.2 V: the transistor saturates and cannot conduct any harder, so the **bottom** of the output is flattened. The Q-point sits too close to saturation for this swing.';
        else if (res.clip === 'both') note = '**Overdriven.** The input is so large that the transistor is driven into both saturation and cutoff — the output is close to a square wave.';
        else if (res.thd > 0.08) note = '**Distortion before clipping.** With the emitter bypassed, the whole input appears across the base–emitter junction, whose current rises *exponentially*. Even ' + EL.util.sig(res.vinPP * 500, 2) + ' mV peak at the base makes the negative output half bigger than the positive half. Swamping ($R_{E1}$) or a smaller input keeps the wave clean.';
        else if (Rs >= 10000) note = '**Loaded source.** The generator’s 10 kΩ source resistance and the stage’s input impedance (≈ ' + EL.util.ohm(res.Zin) + ') form a voltage divider: only part of $v_s$ reaches the base. CH1 shows what actually arrives.';
        else if (bypass && RE1 === 0) note = '**Emitter bypassed.** $C_E$ makes the emitter an AC ground, so the input appears across $r\'_e$ alone and the gain is large: about $r_c/r\'_e$ ≈ ' + gT + '. Note the output is **inverted** — CH2 is at its lowest when CH1 is at its highest.';
        else if (bypass) note = '**Swamped amplifier.** $R_{E1}$ stays in the AC path, so the gain falls to $r_c/(r\'_e + R_{E1})$ ≈ ' + gT + ' — lower, but much less dependent on $r\'_e$ and far more linear.';
        else note = '**No bypass capacitor.** The whole emitter resistance is now in the AC path: gain ≈ $r_c/(r\'_e + R_E)$ ≈ ' + gT + '. Low, but very stable — it hardly depends on the transistor at all.';
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
      }

      /* -------------------------------------------------------------- loop */
      const roVB = ctx.readout('$V_B$ (DC)');
      const roVE = ctx.readout('$V_E$ (DC)');
      const roVC = ctx.readout('$V_C$ (DC)');
      const roIE = ctx.readout('$I_E$', { color: 'var(--c-analog)' });
      const roRe = ctx.readout("$r'_e$ = 25 mV / $I_E$");
      const roG = ctx.readout('Gain $|v_{out}/v_{in}|$', { color: 'var(--c-accent)' });
      const roS = ctx.readout('Output');
      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        if (dt > 0) {
          ph += dt * Math.PI * 2 * 0.4;
          const ic = Math.max(0, at(ph, 'IC'));
          flowPh.c += dt * (14 + 26000 * ic);
          flowPh.b += dt * 10;
        }
        c.clear();
        const L = layout();
        drawSchematic(T, L.sch);
        drawScope(T, L.sc);
        const d = res.dc;
        roVB.set(d.VB.toFixed(2) + ' V');
        roVE.set(d.VE.toFixed(2) + ' V');
        roVC.set(d.VC.toFixed(2) + ' V');
        roIE.set(ctx.fmt(d.IE, 'A'));
        roRe.set(ctx.fmt(res.re, 'Ω'));
        roG.set(EL.util.sig(res.gain, 3) + ' (inverted)');
        roS.set(res.clip === 'none' ? (res.thd > 0.08 ? 'distorted' : 'clean') : 'clipping (' + (res.clip === 'top' ? 'cutoff' : res.clip === 'bottom' ? 'saturation' : 'both') + ')');
        narrate();
      });
      ctx.playbar(loop, { reset: () => { ph = 0; } });

      /* ------------------------------------------------------------ controls */
      const fmtAmp = (k) => ctx.fmt(AMPS[k], 'V') + ' pk';
      const sA = ctx.slider({ label: 'Generator amplitude $v_s$', min: 0, max: AMPS.length - 1, step: 1, value: A.nearestIndex(AMPS, vs), fmt: fmtAmp, onInput: (k) => { vs = AMPS[k]; compute(); loop.redraw(); } });
      const selRC = ctx.select({ label: 'Collector resistor $R_C$', options: RCS.map((v) => [v, EL.util.ohm(v)]), value: RC, onChange: (v) => { RC = Number(v); compute(); loop.redraw(); } });
      const selRE2 = ctx.select({ label: 'Emitter resistor $R_E$ (bypassable)', options: RE2S.map((v) => [v, EL.util.ohm(v)]), value: RE2, onChange: (v) => { RE2 = Number(v); compute(); loop.redraw(); } });
      const selRE1 = ctx.select({ label: 'Swamping resistor $R_{E1}$', options: RE1S.map((v) => [v, v ? EL.util.ohm(v) : 'none (0 Ω)']), value: RE1, onChange: (v) => { RE1 = Number(v); compute(); loop.redraw(); } });
      const tgCE = ctx.toggle({ label: 'Bypass capacitor $C_E$', value: bypass, onChange: (x) => { bypass = !!x; compute(); loop.redraw(); } });
      const selRL = ctx.select({ label: 'Load $R_L$', options: RLS.map((v) => [v, v ? EL.util.ohm(v) : 'none']), value: RL, onChange: (v) => { RL = Number(v); compute(); loop.redraw(); } });
      const selRs = ctx.select({ label: 'Source resistance $R_s$', options: RSS.map((v) => [v, EL.util.ohm(v)]), value: Rs, onChange: (v) => { Rs = Number(v); compute(); loop.redraw(); } });
      const segC = ctx.segmented({ label: 'CH2 coupling', options: [['ac', 'AC'], ['dc', 'DC']], value: coupling, onChange: (v) => { coupling = v; ctx.emit(state()); loop.redraw(); } });

      compute();
      return {
        state,
        set(p) {
          if (p.vs != null) { vs = AMPS[A.nearestIndex(AMPS, Number(p.vs))]; sA.set(A.nearestIndex(AMPS, vs)); }
          if (p.RC != null) { RC = Number(p.RC); selRC.input.value = String(RC); }
          if (p.RE2 != null) { RE2 = Number(p.RE2); selRE2.input.value = String(RE2); }
          if (p.RE1 != null) { RE1 = Number(p.RE1); selRE1.input.value = String(RE1); }
          if (p.bypass != null) { bypass = !!p.bypass; tgCE.input.checked = bypass; }
          if (p.RL != null) { RL = Number(p.RL); selRL.input.value = String(RL); }
          if (p.Rs != null) { Rs = Number(p.Rs); selRs.input.value = String(Rs); }
          if (p.coupling) { coupling = p.coupling === 'dc' ? 'dc' : 'ac'; segC.set(coupling); }
          compute();
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
