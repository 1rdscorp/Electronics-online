/* Differential amplifiers — sim: diff-pair-inside (animation)
 * A BJT long-tailed pair. The tail current is drawn as moving charges that split between the two
 * collectors; a small differential input steers the split, a common-mode input does not. Beside it,
 * the large-signal transfer curve (the logistic / tanh shape) with the operating point.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.diffKit;

  EL.sim('diff-pair-inside', {
    title: 'Inside the differential pair: steering the tail current',
    kind: 'animation',
    category: 'analog',
    subcategory: 'amplifiers',
    description: 'A long-tailed pair of matched transistors sharing one tail current. Watch a few millivolts of differential input steer the current from one collector to the other, while a common-mode input leaves the split alone.',
    howto:
      '* The **tail** sets the total current $I_T$. The two inputs only decide how it is **shared** between $Q_1$ and $Q_2$ — what one gains, the other loses.\n' +
      '* $V_d = V_1 - V_2$ is the **differential** input, $V_{cm} = (V_1 + V_2)/2$ the **common-mode** input. Move each and compare what the collectors do.\n' +
      '* Within about $\\pm V_T$ (±25 mV) the split changes almost linearly; by $\\pm 4V_T$ (±100 mV) one transistor carries about 98 % of the current.\n' +
      '* Switch the tail from a resistor to a current source and move $V_{cm}$ again: the total stops changing, so the collector voltages stay put.',
    defaults: { tail: 'res', Vd: 0.02, Vcm: 0, auto: true },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w >= 700 ? K.clamp(w * 0.48, 380, 450) : 372 + K.clamp(w * 0.78, 260, 320)) });
      const g = c.g;
      const VCC = 12, VEE = 12, RC = 3300, RE = 5600, I0 = 0.002, RO = 1e6;
      let tail = params.tail === 'src' ? 'src' : 'res';
      let Vd = Number(params.Vd) || 0;
      let Vcm = Number(params.Vcm) || 0;
      let auto = params.auto !== false;
      let ph = 0;
      const flowPh = { a: 0, b: 0, t: 0 };
      let res = null;
      let curve = null;
      let curveKey = '';
      let lastNote = '';

      const pp = () => ({ VCC, VEE, RC1: RC, RC2: RC, tail, RE, I0, Ro: RO });
      function solve() {
        res = K.pair(Object.assign(pp(), { VB1: Vcm + Vd / 2, VB2: Vcm - Vd / 2 }));
      }
      function getCurve() {
        const key = tail + '|' + Vcm.toFixed(3);
        if (key !== curveKey) {
          curveKey = key;
          const pts = [];
          for (let i = 0; i <= 100; i++) {
            const d = -0.2 + (0.4 * i) / 100;
            const r = K.pair(Object.assign(pp(), { VB1: Vcm + d / 2, VB2: Vcm - d / 2 }));
            pts.push([d, r.IC1, r.IC2]);
          }
          curve = { pts, IT: K.pair(Object.assign(pp(), { VB1: Vcm, VB2: Vcm })).IT };
        }
        return curve;
      }
      function state() {
        return {
          tail, Vd, Vcm, V1: Vcm + Vd / 2, V2: Vcm - Vd / 2, IT: res.IT, IC1: res.IC1, IC2: res.IC2,
          VC1: res.VC1, VC2: res.VC2, Vout: res.Vout, frac1: res.frac1, VE: res.VE, auto,
        };
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 700) {
          const sw = Math.round(W * 0.55);
          return { wide: true, sch: { x: 6, y: 6, w: sw - 8, h: H - 12 }, pl: { x: sw + 4, y: 6, w: W - sw - 10, h: H - 12 } };
        }
        const sh = 366;
        return { wide: false, sch: { x: 4, y: 4, w: W - 8, h: sh - 6 }, pl: { x: 4, y: sh + 2, w: W - 8, h: H - sh - 6 } };
      }

      /* --------------------------------------------------------- schematic */
      function drawSchematic(T, s) {
        K.panel(g, s.x, s.y, s.w, s.h, { title: 'LONG-TAILED PAIR' });
        const cx = s.x + s.w / 2;
        const yRail = s.y + 44;
        const yNeg = s.y + s.h - 26;
        const yQ = s.y + s.h * 0.47;
        const dx = Math.min(s.w * 0.2, 104);
        const sz = 17;
        const q1 = K.bjt(g, cx - dx, yQ, sz, T, { glow: 0.25 + 0.75 * res.frac1 });
        const q2 = K.bjt(g, cx + dx, yQ, sz, T, { mirror: true, glow: 0.25 + 0.75 * (1 - res.frac1) });
        const xc1 = q1.c[0], xc2 = q2.c[0];
        const yC = Math.max(yRail + 60, q1.c[1] - 26);
        const yE = q1.e[1] + 22;
        const c1 = T.analog, c2 = T.accent, cT = T.good;
        // rails
        D.wire(g, [[xc1 - 30, yRail], [xc2 + 30, yRail]], { v: VCC });
        D.label(g, '+' + VCC + ' V', xc1 - 36, yRail, { align: 'right', size: 12, bold: true, color: T.pos });
        D.wire(g, [[cx - 40, yNeg], [cx + 40, yNeg]], { v: -VEE });
        D.label(g, '−' + VEE + ' V', cx + 46, yNeg, { size: 12, bold: true, color: T.neg });
        // collector resistors
        const rl = Math.min(40, (yC - yRail) * 0.62);
        D.resistor(g, xc1, yRail, xc1, yC, { len: rl, ohms: RC, v: VCC - res.VC1, i: res.IC1 });
        D.resistor(g, xc2, yRail, xc2, yC, { len: rl, ohms: RC, v: VCC - res.VC2, i: res.IC2 });
        D.dot(g, xc1, yRail, 3);
        D.dot(g, xc2, yRail, 3);
        D.label(g, 'R_{C1}', xc1 - 14, (yRail + yC) / 2 - 7, { size: 11.5, bold: true, align: 'right' });
        D.label(g, '3.3 kΩ', xc1 - 14, (yRail + yC) / 2 + 8, { size: 10.5, mono: true, color: T.muted, align: 'right' });
        D.label(g, 'R_{C2}', xc2 + 14, (yRail + yC) / 2 - 7, { size: 11.5, bold: true });
        D.label(g, '3.3 kΩ', xc2 + 14, (yRail + yC) / 2 + 8, { size: 10.5, mono: true, color: T.muted });
        D.wire(g, [[xc1, yC], q1.c], { v: res.VC1 });
        D.wire(g, [[xc2, yC], q2.c], { v: res.VC2 });
        D.dot(g, xc1, yC, 3.2);
        D.dot(g, xc2, yC, 3.2);
        // emitters to the tail node
        D.wire(g, [q1.e, [xc1, yE], [xc2, yE], q2.e], { v: res.VE });
        D.dot(g, cx, yE, 3.6);
        // tail element
        if (tail === 'res') {
          D.resistor(g, cx, yE, cx, yNeg, { len: Math.min(42, (yNeg - yE) * 0.55), ohms: RE, v: res.VE + VEE, i: res.IT });
          D.label(g, 'R_E', cx + 14, (yE + yNeg) / 2 - 7, { size: 11.5, bold: true });
          D.label(g, '5.6 kΩ', cx + 14, (yE + yNeg) / 2 + 8, { size: 10.5, mono: true, color: T.muted });
        } else {
          D.currentSource(g, cx, yE, cx, yNeg, { r: Math.min(15, (yNeg - yE) * 0.3), v: res.VE + VEE, i: res.IT });
          D.label(g, 'I_0 = 2 mA', cx + 20, (yE + yNeg) / 2, { size: 11.5, bold: true });
        }
        D.label(g, 'tail', cx - 14, (yE + yNeg) / 2, { size: 10.5, color: T.muted, align: 'right' });
        // inputs
        const xin1 = s.x + 22, xin2 = s.x + s.w - 22;
        D.wire(g, [q1.b, [xin1, yQ]], { v: Vcm + Vd / 2 });
        D.wire(g, [q2.b, [xin2, yQ]], { v: Vcm - Vd / 2 });
        [[xin1, c1], [xin2, c2]].forEach(([x, col]) => {
          g.save();
          g.fillStyle = T.simBg;
          g.strokeStyle = col;
          g.lineWidth = 2.2;
          g.beginPath();
          g.arc(x, yQ, 4.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        });
        const sv = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(3) + ' V';
        D.label(g, 'V_1', xin1 - 2, yQ - 30, { size: 12.5, bold: true, color: c1 });
        D.label(g, sv(Vcm + Vd / 2), xin1 - 2, yQ - 15, { size: 10.5, mono: true, color: T.ink });
        D.label(g, 'V_2', xin2 + 2, yQ - 30, { size: 12.5, bold: true, color: c2, align: 'right' });
        D.label(g, sv(Vcm - Vd / 2), xin2 + 2, yQ - 15, { size: 10.5, mono: true, color: T.ink, align: 'right' });
        D.label(g, 'Q_1', q1.c[0] - 30, yQ + 24, { size: 11, bold: true, color: T.muted, align: 'center' });
        D.label(g, 'Q_2', q2.c[0] + 30, yQ + 24, { size: 11, bold: true, color: T.muted, align: 'center' });
        // for the multimeter: the rails, the input terminals and the transistor leads (currents from the pair model)
        D.meterPin(g, xc1 - 30, yRail, { i: res.IC1 + res.IC2 });
        D.meterPin(g, cx + 40, yNeg, { i: -res.IT });
        D.meterPin(g, xin1, yQ, { i: res.IB1 });
        D.meterPin(g, xin2, yQ, { i: res.IB2 });
        [[q1, res.IC1, res.IB1, res.IE1], [q2, res.IC2, res.IB2, res.IE2]].forEach(([q, ic, ib, ie]) => {
          D.meterPin(g, q.c[0], q.c[1], { i: -ic });
          D.meterPin(g, q.b[0], q.b[1], { i: -ib });
          D.meterPin(g, q.e[0], q.e[1], { i: ie });
        });
        // collector voltages (outputs)
        K.tag(g, 'V_{C1} = ' + res.VC1.toFixed(2) + ' V', xc1 - 10, yC, { align: 'right', size: 11, mono: true, bold: true, color: c1 });
        K.tag(g, 'V_{C2} = ' + res.VC2.toFixed(2) + ' V', xc2 + 10, yC, { size: 11, mono: true, bold: true, color: c2 });
        K.tag(g, 'V_E = ' + res.VE.toFixed(2) + ' V', cx - 8, yE + 14, { align: 'right', size: 10.5, mono: true, color: T.muted });
        // moving charges: speed ∝ current, equal spacing — so the charge rate in each branch ∝ its current
        const sp = 20;
        D.flow(g, [[xc1, yRail], [xc1, q1.c[1]]], flowPh.a, { spacing: sp, r: 3, color: c1 });
        D.flow(g, [[xc1, q1.e[1]], [xc1, yE], [cx - 4, yE]], flowPh.a, { spacing: sp, r: 3, color: c1 });
        D.flow(g, [[xc2, yRail], [xc2, q2.c[1]]], flowPh.b, { spacing: sp, r: 3, color: c2 });
        D.flow(g, [[xc2, q2.e[1]], [xc2, yE], [cx + 4, yE]], flowPh.b, { spacing: sp, r: 3, color: c2 });
        D.flow(g, [[cx, yE + 4], [cx, yNeg]], flowPh.t, { spacing: sp, r: 3, color: cT });
        // differential output bracket
        const yo = yRail + 16;
        const vo = (res.Vout >= 0 ? '+' : '−') + Math.abs(res.Vout).toFixed(2) + ' V';
        K.tag(g, (xc2 - xc1 > 250 ? 'V_{out} = V_{C2} − V_{C1} = ' : 'V_{out} = ') + vo, cx, yo, { align: 'center', size: 11, mono: true, bold: true, color: T.ink });
      }

      /* -------------------------------------------------------------- plot */
      function drawPlot(T, p) {
        K.panel(g, p.x, p.y, p.w, p.h, { title: 'SHARING THE TAIL CURRENT' });
        const c1 = T.analog, c2 = T.accent, cT = T.good;
        // split bar
        const bx = p.x + 14, bw = p.w - 28, by = p.y + 30, bh = 18;
        const f1 = res.IT > 0 ? res.IC1 / (res.IC1 + res.IC2) : 0.5;
        g.save();
        D.roundRect(g, bx, by, bw, bh, 5);
        g.clip();
        g.fillStyle = K.alpha(c1, T.dark ? 0.75 : 0.85);
        g.fillRect(bx, by, bw * f1, bh);
        g.fillStyle = K.alpha(c2, T.dark ? 0.75 : 0.85);
        g.fillRect(bx + bw * f1, by, bw * (1 - f1), bh);
        g.restore();
        const pc = (x) => Math.round(x * 100) + ' %';
        if (f1 > 0.16) D.label(g, 'Q_1 ' + pc(f1), bx + 6, by + bh / 2, { size: 10.5, bold: true, color: '#fff' });
        if (f1 < 0.84) D.label(g, 'Q_2 ' + pc(1 - f1), bx + bw - 6, by + bh / 2, { size: 10.5, bold: true, color: '#fff', align: 'right' });
        D.label(g, 'I_T = ' + K.fmt(res.IT, 'A') + ' shared', bx + bw / 2, by + bh + 12, { align: 'center', size: 11, mono: true, bold: true, color: cT });
        // axes
        const cv = getCurve();
        const r = { x: p.x + 46, y: by + bh + 36, w: p.w - 62, h: p.y + p.h - (by + bh + 36) - 34 };
        const yMax = 3;
        const map = D.axes(g, r, { x: [-200, 200], y: [0, yMax], ticksX: 4, ticksY: 3, fmtX: (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v), fmtY: (v) => String(v) });
        D.label(g, 'I_C (mA)', r.x - 40, r.y - 12, { size: 11, color: T.muted });
        D.label(g, 'V_d (mV)', r.x + r.w, r.y + r.h + 26, { size: 11, color: T.muted, align: 'right' });
        // linear region and ±4 V_T
        g.save();
        g.fillStyle = K.alpha(T.good, T.dark ? 0.12 : 0.1);
        g.fillRect(map.X(-25), r.y, map.X(25) - map.X(-25), r.h);
        g.restore();
        [-100, 100].forEach((v) => K.dashed(g, map.X(v), r.y, map.X(v), r.y + r.h, K.alpha(T.muted, 0.8), [4, 4], 1));
        if (r.w > 230) {
          K.tag(g, '±V_T', map.X(0), r.y + 9, { align: 'center', size: 10, color: T.good });
          K.tag(g, '−4V_T', map.X(-100), r.y + 9, { align: 'center', size: 10, color: T.muted });
          K.tag(g, '+4V_T', map.X(100), r.y + 9, { align: 'center', size: 10, color: T.muted });
        }
        // tail-current level
        K.dashed(g, r.x, map.Y(cv.IT * 1000), r.x + r.w, map.Y(cv.IT * 1000), K.alpha(cT, 0.9), [6, 4], 1.4);
        K.tag(g, 'I_T', r.x + r.w - 4, map.Y(cv.IT * 1000) - 10, { align: 'right', size: 10.5, bold: true, color: cT });
        // curves
        D.plot(g, map, cv.pts.map((q) => [q[0] * 1000, q[1] * 1000]), { color: c1, width: 2.4 });
        D.plot(g, map, cv.pts.map((q) => [q[0] * 1000, q[2] * 1000]), { color: c2, width: 2.4 });
        const xOp = K.clamp(Vd * 1000, -200, 200);
        K.dashed(g, map.X(xOp), r.y, map.X(xOp), r.y + r.h, K.alpha(T.ink, 0.5), [2, 3], 1);
        D.dot(g, map.X(xOp), map.Y(res.IC1 * 1000), 5.5, c1);
        D.dot(g, map.X(xOp), map.Y(res.IC2 * 1000), 5.5, c2);
        // curve labels at the right-hand end
        const last = cv.pts[cv.pts.length - 1];
        K.tag(g, 'I_{C1}', r.x + r.w - 6, map.Y(last[1] * 1000) + 12, { align: 'right', size: 11, bold: true, color: c1 });
        K.tag(g, 'I_{C2}', r.x + r.w - 6, map.Y(last[2] * 1000) - 11, { align: 'right', size: 11, bold: true, color: c2 });
      }

      /* ------------------------------------------------------------ narration */
      function narrate() {
        const a = Math.abs(Vd);
        let note;
        if (a < 0.004) note = '**Balanced.** With $V_1 = V_2$ the matched transistors take **half** the tail current each, so both collectors sit at the same voltage and $V_{out} = 0$ — whatever the common-mode level.';
        else if (a <= 0.03) note = '**Linear steering.** A few millivolts of $V_d$ moves current from one side to the other. The emitter node hardly moves, so half of $V_d$ appears across each base–emitter junction: one collector current rises by as much as the other falls, and $V_{out}$ is proportional to $V_d$.';
        else if (a < 0.09) note = '**Bending.** Beyond about $\\pm V_T$ (25 mV) the split stops following $V_d$ in proportion: the curve flattens because the total cannot exceed $I_T$. Large inputs are distorted.';
        else note = '**Fully switched.** At $|V_d| \\ge 4V_T$ ≈ 100 mV one transistor carries about 98 % of the tail current and the other is nearly off. Pushing harder changes nothing — this is why an op-amp without feedback slams into a rail.';
        if (Math.abs(Vcm) > 0.5) note += tail === 'res'
          ? ' **Common-mode:** $V_{cm}$ = ' + K.sig(Vcm, 2) + ' V moves the emitter node with it, so the voltage across $R_E$ — and the tail current — changes. Both collectors move together: that is common-mode gain.'
          : ' **Common-mode:** the current-source tail holds $I_T$ at 2 mA, so moving $V_{cm}$ leaves the collector voltages almost exactly where they were.';
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
      }

      /* -------------------------------------------------------------- loop */
      const roV = ctx.readout('$V_1$ / $V_2$');
      const roI = ctx.readout('$I_{C1}$ / $I_{C2}$', { color: 'var(--c-analog)' });
      const roT = ctx.readout('Tail $I_T$', { color: 'var(--c-good)' });
      const roC = ctx.readout('$V_{C1}$ / $V_{C2}$');
      const roO = ctx.readout('$V_{out}$', { color: 'var(--c-accent)' });
      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        if (dt > 0) {
          if (auto) {
            ph += dt;
            Vd = 0.15 * Math.sin((2 * Math.PI * ph) / 9);
            Vd = Math.round(Vd * 1000) / 1000;
            sVd.set(Vd * 1000);
          }
          solve();
          const kk = 32000; // px/s per ampere
          flowPh.a += dt * kk * res.IC1;
          flowPh.b += dt * kk * res.IC2;
          flowPh.t += dt * kk * res.IT;
          ctx.emit(state());
        }
        c.clear();
        const L = layout();
        drawSchematic(T, L.sch);
        drawPlot(T, L.pl);
        const v = (x) => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(3);
        roV.set(v(Vcm + Vd / 2) + ' / ' + v(Vcm - Vd / 2) + ' V');
        roI.set(K.fmt(res.IC1, 'A') + ' / ' + K.fmt(res.IC2, 'A'));
        roT.set(K.fmt(res.IT, 'A'));
        roC.set(res.VC1.toFixed(2) + ' / ' + res.VC2.toFixed(2) + ' V');
        roO.set((res.Vout >= 0 ? '+' : '−') + Math.abs(res.Vout).toFixed(3) + ' V');
        narrate();
      });
      ctx.playbar(loop, { reset: () => { ph = 0; } });

      /* ------------------------------------------------------------ controls */
      const segT = ctx.segmented({ label: 'Tail', options: [['res', 'Resistor'], ['src', 'Current source']], value: tail, onChange: (v) => { tail = v; solve(); ctx.emit(state()); loop.redraw(); } });
      const sVd = ctx.slider({ label: 'Differential input $V_d = V_1 - V_2$', min: -200, max: 200, step: 1, value: Math.round(Vd * 1000), fmt: (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' mV', onInput: (v) => { Vd = v / 1000; auto = false; tgA.input.checked = false; solve(); ctx.emit(state()); loop.redraw(); } });
      const sCm = ctx.slider({ label: 'Common-mode input $V_{cm}$', min: -4, max: 3, step: 0.1, value: Vcm, fmt: (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + ' V', onInput: (v) => { Vcm = v; solve(); ctx.emit(state()); loop.redraw(); } });
      const tgA = ctx.toggle({ label: 'Sweep $V_d$ slowly', value: auto, onChange: (v) => { auto = v; if (v) { ph = (Math.asin(K.clamp(Vd / 0.15, -1, 1)) * 9) / (2 * Math.PI); loop.play(); } } });

      solve();
      return {
        state,
        set(p) {
          if (p.tail) { tail = p.tail === 'src' ? 'src' : 'res'; segT.set(tail); }
          if (p.auto != null) { auto = !!p.auto; tgA.input.checked = auto; }
          if (p.Vd != null) { Vd = Number(p.Vd); sVd.set(Math.round(Vd * 1000)); if (p.auto == null) { auto = false; tgA.input.checked = false; } }
          if (p.Vcm != null) { Vcm = Number(p.Vcm); sCm.set(Vcm); }
          solve();
          ctx.emit(state());
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
