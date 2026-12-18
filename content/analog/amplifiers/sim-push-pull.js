/* Transistor amplifiers — sim: push-pull (interactive)
 * A complementary emitter-follower output stage driving a loudspeaker-sized load from split
 * supplies. With no bias between the bases it runs in class B and shows crossover distortion;
 * raising the bias to about two diode drops gives class AB. Power, dissipation and efficiency are
 * computed from the simulated waveforms.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = EL.ampKit;
  const AK = EL.acKit;

  const IS = 5e-13;
  const VT = 0.02585;
  const BMAX = 1.36;

  /** One output sample: v_out for an input v and a bias Vb between the bases. */
  function solveOut(v, Vb, VCC, RL) {
    const b1 = Math.min(v + Vb / 2, VCC - 0.1);
    const b2 = Math.max(v - Vb / 2, -VCC + 0.1);
    const ex = (x) => Math.exp(Math.min(80, x));
    const i1 = (o) => IS * ex((b1 - o) / VT);
    const i2 = (o) => IS * ex((o - b2) / VT);
    const f = (o) => RL * (i1(o) - i2(o)) - o;
    const o = A.bisect(f, -VCC, VCC, 1e-7, 70);
    return { vout: o, i1: i1(o), i2: i2(o), sat: b1 >= VCC - 0.1 || b2 <= -VCC + 0.1 };
  }

  /** Full cycle analysis. */
  function analyse(Vp, Vb, VCC, RL, N) {
    N = N || 200;
    const wave = [];
    let s2 = 0, sI1 = 0, sI2 = 0, pd1 = 0, pd2 = 0, a1 = 0, b1 = 0, sat = false;
    for (let k = 0; k < N; k++) {
      const th = (k / N) * Math.PI * 2;
      const vin = Vp * Math.sin(th);
      const r = solveOut(vin, Vb, VCC, RL);
      if (r.sat) sat = true;
      wave.push({ th, vin, vout: r.vout, i1: r.i1, i2: r.i2 });
      s2 += r.vout * r.vout;
      sI1 += r.i1;
      sI2 += r.i2;
      pd1 += (VCC - r.vout) * r.i1;
      pd2 += (r.vout + VCC) * r.i2;
      a1 += r.vout * Math.sin(th);
      b1 += r.vout * Math.cos(th);
    }
    const Pout = s2 / N / RL;
    const Pdc = (VCC * (sI1 + sI2)) / N;
    const fund = Math.hypot((2 * a1) / N, (2 * b1) / N);
    const rmsAll = Math.sqrt(s2 / N);
    const rmsF = fund / Math.SQRT2;
    const thd = rmsF > 1e-6 ? Math.sqrt(Math.max(0, rmsAll * rmsAll - rmsF * rmsF)) / rmsF : 0;
    const vmax = Math.max(...wave.map((w) => w.vout)), vmin = Math.min(...wave.map((w) => w.vout));
    const q = solveOut(0, Vb, VCC, RL);
    return {
      wave, Pout, Pdc, Pd1: pd1 / N, Pd2: pd2 / N, eff: Pdc > 1e-12 ? Pout / Pdc : 0, thd, sat,
      voutPk: (vmax - vmin) / 2, voutPP: vmax - vmin, IQ: q.i1,
      i1pk: Math.max(...wave.map((w) => w.i1)), i2pk: Math.max(...wave.map((w) => w.i2)),
    };
  }

  EL.sim('push-pull', {
    title: 'Class B and AB push-pull output stage',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'amplifiers',
    description: 'A complementary pair of emitter followers drives a loudspeaker load from $\\pm V_{CC}$. Set the bias between the bases to 0 for class B and see crossover distortion; raise it to about two diode drops for class AB. Output power, supply power, transistor dissipation and efficiency are computed live.',
    howto:
      '* The upper NPN transistor handles the positive half-cycles and the lower PNP the negative ones; each is an emitter follower, so the voltage gain is about 1.\n' +
      '* **Bias $V_{BB}$** is the voltage between the two bases (in a real amplifier: two diodes). At 0 V neither transistor conducts while $|v_{in}|$ is below about 0.6 V — that dead zone is **crossover distortion**.\n' +
      '* About 1.2–1.3 V of bias makes both transistors conduct a small idle current $I_Q$: class AB. Too much bias wastes power as heat.\n' +
      '* Raise the amplitude and compare the efficiency with the class B ideal $\\eta = \\dfrac{\\pi}{4}\\dfrac{V_p}{V_{CC}}$ (78.5 % at full swing).\n' +
      '* The driver is ideal: $v_{in}$ sits midway between the two base voltages and the bases cannot be driven beyond the supply rails.',
    defaults: { bias: 0, vin: 4, VCC: 12, RL: 8 },
    create(root, params, ctx) {
      const VCCS = [9, 12, 15];
      const RLS = [4, 8, 16];
      let VCC = VCCS.includes(Number(params.VCC)) ? Number(params.VCC) : 12;
      let RL = RLS.includes(Number(params.RL)) ? Number(params.RL) : 8;
      let Vb = A.clamp(Number(params.bias) || 0, 0, BMAX);
      let Vp = A.clamp(params.vin != null ? Number(params.vin) : 4, 0, VCC);
      let res = null;
      let ph = 0;
      const fl = { p: 0, n: 0 };
      let lastNote = '';
      let curve = null;

      const wide = (w) => w >= 760;
      const c = ctx.canvas({ height: (w) => (wide(w) ? A.clamp(w * 0.38, 460, 500) : 760) });
      const g = c.g;

      function compute() {
        res = analyse(Vp, Vb, VCC, RL, 200);
        curve = [];
        for (let k = 0; k <= 120; k++) {
          const v = -VCC + (k / 120) * 2 * VCC;
          curve.push([v, solveOut(v, Vb, VCC, RL).vout]);
        }
        ctx.emit(state());
      }
      function mode() {
        return res.IQ >= 1e-4 ? 'AB' : 'B';
      }
      function state() {
        const crossover = Vp > 0.2 && res.thd > 0.03 && !res.sat;
        return {
          mode: mode(), bias: Vb, VCC, RL, vinPk: Vp, voutPk: res.voutPk, voutPP: res.voutPP, IQ: res.IQ,
          Pout: res.Pout, Pdc: res.Pdc, Pd1: res.Pd1, Pd2: res.Pd2, PdTotal: res.Pd1 + res.Pd2, eff: res.eff,
          effPct: res.eff * 100, thd: res.thd, crossover, clip: res.sat,
          effTheory: (Math.PI / 4) * (res.voutPk / VCC), PdMaxTheory: (VCC * VCC) / (Math.PI * Math.PI * RL),
        };
      }
      function at(th, key) {
        const N = res.wave.length;
        const f = ((((th / (Math.PI * 2)) % 1) + 1) % 1) * N;
        const i = Math.floor(f);
        const a = res.wave[i % N][key], b = res.wave[(i + 1) % N][key];
        return a + (b - a) * (f - i);
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (wide(W)) {
          const sw = Math.round(Math.min(420, Math.max(300, W * 0.34)));
          const sch = { x: 6, y: 6, w: sw - 6, h: H - 12 };
          const rx = sw + 8, rw = W - sw - 14;
          const sc = { x: rx, y: 6, w: rw, h: Math.round((H - 12) * 0.48) };
          const by = sc.y + sc.h + 8, bh = H - 6 - by;
          const tw = Math.round(rw * 0.42);
          return { sch, sc, tr: { x: rx, y: by, w: tw, h: bh }, pw: { x: rx + tw + 8, y: by, w: rw - tw - 8, h: bh } };
        }
        const sch = { x: 4, y: 4, w: W - 8, h: 262 };
        const sc = { x: 4, y: sch.y + sch.h + 6, w: W - 8, h: 196 };
        const by = sc.y + sc.h + 6, bh = H - 4 - by;
        const tw = Math.round((W - 8) * 0.46);
        return { sch, sc, tr: { x: 4, y: by, w: tw, h: bh }, pw: { x: 4 + tw + 6, y: by, w: W - 8 - tw - 6, h: bh } };
      }

      /* ------------------------------------------------------------ schematic */
      function drawSchematic(T, s) {
        AK.panel(g, s.x, s.y, s.w, s.h, { title: 'OUTPUT STAGE' });
        const yTop = s.y + 40, yBot = s.y + s.h - 22;
        const yo = (yTop + yBot) / 2 + 4;
        const tx = s.x + s.w * 0.52;
        const sz = 15;
        const ty1 = yo - Math.min(62, (yo - yTop) * 0.55);
        const ty2 = yo + Math.min(62, (yBot - yo) * 0.55);
        const i1 = at(ph, 'i1'), i2 = at(ph, 'i2');
        const ipk = Math.max(res.i1pk, res.i2pk, 1e-3);
        const p1 = A.bjt(g, tx, ty1, sz, T, { glow: Math.min(1, i1 / ipk) });
        const p2 = A.bjt(g, tx, ty2, sz, T, { pnp: true, flipV: true, glow: Math.min(1, i2 / ipk) });
        const xc = p1.c[0];
        const xL = Math.min(s.x + s.w - 40, xc + Math.max(70, s.w * 0.22));
        const xBias = p1.b[0] - 26;
        const xIn = Math.max(s.x + 34, xBias - Math.max(70, s.w * 0.24));
        // multimeter: averages and rms signal over a cycle (the transistors are drawn by the kit; the bias
        // string is an ideal V_BB centered on v_in, so its diodes get voltages but no current)
        const on = Vb > 0.05;
        const mIn = A.dcac(res.wave, (w) => w.vin), mOut = A.dcac(res.wave, (w) => w.vout);
        const b1 = (w) => Math.min(w.vin + Vb / 2, VCC - 0.1), b2 = (w) => Math.max(w.vin - Vb / 2, -VCC + 0.1);
        // with the bases joined (class B) both base wires are the input node
        const mB1 = on ? A.dcac(res.wave, b1) : mIn, mB2 = on ? A.dcac(res.wave, b2) : mIn;
        const mD1 = A.dcac(res.wave, (w) => b1(w) - w.vin), mD2 = A.dcac(res.wave, (w) => w.vin - b2(w));
        const at0 = (m) => ({ v: m.dc, vac: m.ac });
        // rails
        D.wire(g, [[xc - 30, yTop], [xc, yTop]], { v: VCC, vac: 0 });
        D.label(g, '+V_{CC} = +' + VCC + ' V', xc - 34, yTop, { size: 11, bold: true, color: T.pos, align: 'right' });
        D.wire(g, [[xc - 30, yBot], [xc, yBot]], { v: -VCC, vac: 0 });
        D.label(g, '−V_{CC} = −' + VCC + ' V', xc - 34, yBot, { size: 11, bold: true, color: T.neg, align: 'right' });
        D.wire(g, [[xc, yTop], [xc, p1.c[1]]], { v: VCC, vac: 0 });
        D.wire(g, [[xc, p2.c[1]], [xc, yBot]], { v: -VCC, vac: 0 });
        D.dot(g, xc, yTop, 3);
        D.dot(g, xc, yBot, 3);
        // output node and load
        D.wire(g, [[xc, p1.e[1]], [xc, p2.e[1]]], at0(mOut));
        D.dot(g, xc, yo, 3.4);
        D.wire(g, [[xc, yo], [xL, yo]], at0(mOut));
        const yGl = yo + Math.min(76, (yBot - yo) * 0.85);
        D.resistor(g, xL, yo, xL, yGl - 6, { len: 28, ohms: RL, v: mOut.dc, i: mOut.dc / RL, vac: mOut.ac, iac: mOut.ac / RL });
        D.wire(g, [[xL, yGl - 6], [xL, yGl]]);
        D.ground(g, xL, yGl);
        D.label(g, 'R_L', xL + 12, (yo + yGl) / 2 - 8, { size: 11.5, bold: true });
        D.label(g, RL + ' Ω', xL + 12, (yo + yGl) / 2 + 7, { size: 10.5, mono: true, color: T.muted });
        D.label(g, 'v_{out}', xL - 6, yo - 12, { size: 11, bold: true, align: 'right', color: T.ink });
        // bias network between the bases: two diodes, or a plain wire in class B
        const yb1 = p1.b[1], yb2 = p2.b[1];
        D.wire(g, [[xBias, yb1], [p1.b[0], yb1]], at0(mB1));
        D.wire(g, [[xBias, yb2], [p2.b[0], yb2]], at0(mB2));
        const yMid = (yb1 + yb2) / 2;
        const dcol = on ? T.wire : A.alpha(T.muted, 0.45);
        const d1a = yb1 + 6, d1b = yMid - 3, d2a = yMid + 3, d2b = yb2 - 6;
        D.wire(g, [[xBias, yb1], [xBias, d1a]], { color: dcol });
        // grayed out in class B: both ends on the joined bases, nothing across them
        D.diode(g, xBias, d1a, xBias, d1b, Object.assign({ len: Math.min(24, d1b - d1a), color: dcol }, on ? at0(mD1) : { v: 0, vac: 0 }));
        D.diode(g, xBias, d2a, xBias, d2b, Object.assign({ len: Math.min(24, d2b - d2a), color: dcol }, on ? at0(mD2) : { v: 0, vac: 0 }));
        D.wire(g, [[xBias, d1b], [xBias, d2a]], Object.assign({ color: dcol }, on ? at0(mIn) : {}));
        D.wire(g, [[xBias, d2b], [xBias, yb2]], { color: dcol });
        if (!on) {
          const xs = xBias - 16;
          D.wire(g, [[xBias, yb1], [xs, yb1], [xs, yb2], [xBias, yb2]], { color: T.warn });
        }
        D.dot(g, xBias, yb1, 3);
        D.dot(g, xBias, yb2, 3);
        const xl = xBias - (on ? 15 : 22);
        D.label(g, 'V_{BB} = ' + Vb.toFixed(2) + ' V', xl, yMid - 28, { size: 10.5, mono: true, align: 'right', color: on ? T.warn : T.muted, bg: A.alpha(T.simBg, 0.85), pad: 1 });
        D.label(g, on ? 'class AB bias' : 'bases joined: class B', xl, yMid - 12, { size: 9.5, align: 'right', color: T.muted, bg: A.alpha(T.simBg, 0.85), pad: 1 });
        // input source feeding the middle of the bias string
        D.wire(g, [[xIn, yMid], [xBias - (on ? 0 : 16), yMid]], at0(mIn));
        D.dot(g, xBias - (on ? 0 : 16), yMid, 3);
        const gy = yMid + Math.min(52, (yBot - yMid) * 0.5);
        D.wire(g, [[xIn, yMid], [xIn, gy - 13]], at0(mIn));
        A.gen(g, xIn, gy, 13, T);
        D.wire(g, [[xIn, gy + 13], [xIn, gy + 26]]);
        D.ground(g, xIn, gy + 26);
        D.label(g, 'v_{in}', xIn - 18, gy, { size: 11.5, bold: true, align: 'right' });
        D.label(g, 'Q_1', tx + 20, ty1 - 8, { size: 11, bold: true });
        D.label(g, 'NPN', tx + 20, ty1 + 7, { size: 9.5, color: T.muted });
        D.label(g, 'Q_2', tx + 20, ty2 - 8, { size: 11, bold: true });
        D.label(g, 'PNP', tx + 20, ty2 + 7, { size: 9.5, color: T.muted });
        // conventional current: Q1 from +VCC through the load; Q2 from ground through the load to −VCC
        if (i1 > 2e-3) D.flow(g, [[xc, yTop], [xc, yo], [xL, yo], [xL, yGl]], fl.p, { spacing: 20, r: 3 });
        if (i2 > 2e-3) D.flow(g, [[xL, yGl], [xL, yo], [xc, yo], [xc, yBot]], fl.n, { spacing: 20, r: 3 });
        // live currents
        D.label(g, 'i_{C1} = ' + ctx.fmt(i1 < 1e-6 ? 0 : i1, 'A'), s.x + s.w - 10, s.y + 14, { size: 10.5, mono: true, align: 'right', color: i1 > 2e-3 ? T.ink : T.muted });
        D.label(g, 'i_{C2} = ' + ctx.fmt(i2 < 1e-6 ? 0 : i2, 'A'), s.x + s.w - 10, s.y + 30, { size: 10.5, mono: true, align: 'right', color: i2 > 2e-3 ? T.ink : T.muted });
        // idle current flowing straight through both transistors (a steady line, clear of the wires)
        if (res.IQ > 2e-3) D.label(g, 'idle I_Q through both', s.x + s.w - 10, s.y + 46, { size: 9.5, align: 'right', color: T.muted });
      }

      /* ------------------------------------------------------------ scope */
      function drawScope(T, b) {
        AK.panel(g, b.x, b.y, b.w, b.h, { title: 'OSCILLOSCOPE · same V/div on both channels', fill: T.dark ? '#141b2b' : '#dfe3ea' });
        const r = { x: b.x + 10, y: b.y + 24, w: b.w - 20, h: b.h - 24 - 30 };
        const vpd = A.niceCeil(Math.max(Vp, 0.4) / 3.3);
        D.scope(g, r, {
          divX: 10, divY: 8, tSpan: 2, t0: 0,
          traces: [
            { fn: (t) => at(t * Math.PI * 2, 'vin'), color: T.trace1, vPerDiv: vpd, label: 'CH1 v_{in}' },
            { fn: (t) => at(t * Math.PI * 2, 'vout'), color: T.trace2, vPerDiv: vpd, label: 'CH2 v_{out}' },
          ],
        });
        const st = state();
        let txt = '';
        if (st.clip) txt = 'CLIPPING · driven to the rails';
        else if (st.crossover) txt = 'CROSSOVER DISTORTION';
        if (txt) D.label(g, txt, r.x + r.w / 2, r.y + r.h - 12, { align: 'center', size: 10.5, mono: true, bold: true, color: T.bad, bg: 'rgba(0,0,0,0.55)', pad: 3 });
        const yb = r.y + r.h + 14;
        D.label(g, ctx.fmt(vpd, 'V') + '/div', r.x, yb, { size: 10.5, mono: true, bold: true, color: T.scopeText, bg: T.dark ? T.scopeBg : A.alpha(T.scopeBg, 0.92), pad: 3 });
        D.label(g, 'THD ≈ ' + (res.thd * 100).toFixed(res.thd < 0.1 ? 1 : 0) + ' %', r.x + r.w, yb, { size: 10.5, mono: true, bold: true, align: 'right', color: res.thd > 0.03 ? T.bad : T.good });
      }

      /* ------------------------------------------------------------ transfer curve */
      function drawTransfer(T, r) {
        AK.panel(g, r.x, r.y, r.w, r.h, { title: 'TRANSFER v_{out} vs v_{in}' });
        const P = { x: r.x + 38, y: r.y + 30, w: r.w - 50, h: r.h - 58 };
        const lim = VCC;
        const map = D.axes(g, P, { x: [-lim, lim], y: [-lim, lim], ticksX: 4, ticksY: 4, fmtX: (v) => EL.util.sig(v, 2), fmtY: (v) => EL.util.sig(v, 2) });
        g.save();
        g.beginPath();
        g.rect(P.x, P.y, P.w, P.h);
        g.clip();
        A.poly(g, [[map.X(-lim), map.Y(-lim)], [map.X(lim), map.Y(lim)]], A.alpha(T.muted, 0.7), 1.2, [5, 4]);
        A.poly(g, curve.map(([x, y]) => [map.X(x), map.Y(y)]), T.analog, 2.4);
        const sw = curve.filter(([x]) => Math.abs(x) <= Vp + 1e-9);
        if (sw.length > 1) A.poly(g, sw.map(([x, y]) => [map.X(x), map.Y(y)]), A.alpha(T.accent, 0.45), 7);
        g.restore();
        const vi = at(ph, 'vin'), vo = at(ph, 'vout');
        D.dot(g, map.X(vi), map.Y(vo), 5, T.accent);
        D.label(g, 'x: v_{in}  y: v_{out} (V)', P.x + P.w - 4, P.y + P.h - 9, { size: 9.5, align: 'right', color: T.muted, bg: A.alpha(T.simBg, 0.85), pad: 1 });
        // zoom box hint for the dead zone
        if (mode() === 'B') D.label(g, P.w > 190 ? 'dead zone ±0.6 V' : 'dead zone', map.X(0) + 6, map.Y(0) + 14, { size: 9.5, color: T.bad, bg: A.alpha(T.simBg, 0.8), pad: 1 });
      }

      /* ------------------------------------------------------------ power panel */
      function drawPower(T, r) {
        AK.panel(g, r.x, r.y, r.w, r.h, { title: 'POWER (average over a cycle)' });
        const st = state();
        const pmax = Math.max(st.Pdc, 0.05);
        const scale = A.niceCeil(pmax);
        const bx = r.x + 12, bw = r.w - 24;
        const rows = [
          ['Output power P_{out}', st.Pout, T.good],
          ['From supplies P_{DC}', st.Pdc, T.accent],
          ['Dissipated in Q_1', st.Pd1, T.warn],
          ['Dissipated in Q_2', st.Pd2, T.warn],
        ];
        let y = r.y + 44;
        const step = Math.min(38, (r.h - 120) / 4);
        rows.forEach(([lab, v, col]) => {
          A.bar(g, bx, y, bw, 8, v / scale, col, T, lab, A.w(v));
          y += step;
        });
        // efficiency
        const ey = y + 8;
        D.label(g, bw > 230 ? 'Efficiency η = P_{out}/P_{DC}' : 'Efficiency η', bx, ey, { size: 11, color: T.muted });
        D.label(g, (st.eff * 100).toFixed(1) + ' %', bx + bw, ey, { size: 15, bold: true, mono: true, align: 'right', color: T.ink });
        const ty = ey + 18;
        g.save();
        D.roundRect(g, bx, ty, bw, 12, 5);
        g.fillStyle = A.alpha(T.line, T.dark ? 0.5 : 0.35);
        g.fill();
        if (st.eff > 0.002) {
          D.roundRect(g, bx, ty, bw * A.clamp(st.eff, 0, 1), 12, 5);
          g.fillStyle = T.good;
          g.fill();
        }
        g.restore();
        // class B ideal limit marker (78.5 %) and class A limits
        [[0.785, 'B max'], [0.25, 'A']].forEach(([f, t]) => {
          const x = bx + bw * f;
          AK.dashed(g, x, ty - 3, x, ty + 15, T.ink, [2, 2], 1.2);
          D.label(g, t, x, ty + 24, { size: 9, align: 'center', color: T.muted });
        });
        if (r.h > 300) {
          D.label(g, 'Ideal class B at this output: ' + (st.effTheory * 100).toFixed(1) + ' %', bx, ty + 44, { size: 10.5, color: T.muted });
          D.label(g, 'Worst-case P_{D} per transistor: ' + A.w(st.PdMaxTheory), bx, ty + 62, { size: 10.5, color: T.muted });
        }
      }

      /* ------------------------------------------------------------ narration */
      function narrate() {
        const st = state();
        let note;
        if (st.clip) note = '**Clipping.** The bases cannot be driven beyond the supply rails, so the output stops about 0.8 V short of $\\pm V_{CC}$. The efficiency is now close to its maximum (' + (st.eff * 100).toFixed(0) + ' %), but the sound would be badly distorted.';
        else if (st.mode === 'B' && Vp > 0.2 && Vp < 1) note = '**Almost nothing gets through.** With the bases joined, each transistor needs about 0.6 V of base–emitter voltage before it conducts. A small signal like this one falls mostly inside the dead zone — the output is just a few spikes.';
        else if (st.crossover) note = '**Crossover distortion.** Around every zero crossing both transistors are off for a moment, so the output has a flat step where the signal hands over from $Q_1$ to $Q_2$ (THD ≈ ' + (st.thd * 100).toFixed(0) + ' %). It is worst at low volume. Raise $V_{BB}$ to about 1.2 V.';
        else if (st.IQ > 0.06) note = '**Over-biased.** The idle current is ' + ctx.fmt(st.IQ, 'A') + ', flowing through both transistors even with no signal: ' + A.w(2 * VCC * st.IQ) + ' is wasted as heat. In a real amplifier this can start **thermal runaway** — hot transistors need less $V_{BE}$, so the current rises further.';
        else if (st.mode === 'AB') note = '**Class AB.** A small idle current (' + ctx.fmt(st.IQ, 'A') + ') keeps both transistors just conducting, so the hand-over is smooth and the crossover step is gone. It costs only a little efficiency: ' + (st.eff * 100).toFixed(0) + ' % here, against ' + (st.effTheory * 100).toFixed(0) + ' % for an ideal class B stage giving the same output.';
        else note = 'Each transistor conducts for half a cycle: $Q_1$ pushes current into the load on positive half-cycles, $Q_2$ pulls it on negative ones. At ' + EL.util.sig(Vp, 2) + ' V peak the efficiency is ' + (st.eff * 100).toFixed(0) + ' %.';
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
      }

      /* ------------------------------------------------------------ loop */
      const roIQ = ctx.readout('Idle current $I_Q$');
      const roVo = ctx.readout('Output peak $V_{p(out)}$');
      const roPo = ctx.readout('$P_{out}$', { color: 'var(--c-good)' });
      const roPd = ctx.readout('$P_{DC}$');
      const roD = ctx.readout('$P_D$ per transistor');
      const roE = ctx.readout('Efficiency $\\eta$', { color: 'var(--c-accent)' });
      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        if (dt > 0) {
          ph += dt * Math.PI * 2 * 0.3;
          fl.p += dt * (8 + 45 * at(ph, 'i1'));
          fl.n += dt * (8 + 45 * at(ph, 'i2'));
        }
        c.clear();
        const L = layout();
        drawSchematic(T, L.sch);
        drawScope(T, L.sc);
        drawTransfer(T, L.tr);
        drawPower(T, L.pw);
        roIQ.set(res.IQ < 1e-6 ? '≈ 0 A' : ctx.fmt(res.IQ, 'A'));
        roVo.set(ctx.fmt(res.voutPk, 'V'));
        roPo.set(A.w(res.Pout));
        roPd.set(A.w(res.Pdc));
        roD.set(A.w((res.Pd1 + res.Pd2) / 2));
        roE.set((res.eff * 100).toFixed(1) + ' %');
        narrate();
      });
      ctx.playbar(loop, { reset: () => { ph = 0; } });

      /* ------------------------------------------------------------ controls */
      const sB = ctx.slider({ label: 'Bias between the bases $V_{BB}$', min: 0, max: BMAX, step: 0.02, value: Vb, fmt: (v) => v.toFixed(2) + ' V', onInput: (v) => { Vb = v; compute(); loop.redraw(); } });
      const sV = ctx.slider({ label: 'Input amplitude $V_p$', min: 0, max: VCC, step: 0.1, value: Vp, fmt: (v) => v.toFixed(1) + ' V pk', onInput: (v) => { Vp = v; compute(); loop.redraw(); } });
      const selV = ctx.select({ label: 'Supplies $\\pm V_{CC}$', options: VCCS.map((v) => [v, '±' + v + ' V']), value: VCC, onChange: (v) => { setVCC(Number(v)); compute(); loop.redraw(); } });
      const selR = ctx.select({ label: 'Load $R_L$ (speaker)', options: RLS.map((v) => [v, v + ' Ω']), value: RL, onChange: (v) => { RL = Number(v); compute(); loop.redraw(); } });

      function setVCC(v) {
        VCC = VCCS.includes(v) ? v : VCC;
        sV.input.max = VCC;
        Vp = Math.min(Vp, VCC);
        sV.set(Vp);
      }
      setVCC(VCC);
      compute();
      return {
        state,
        set(p) {
          if (p.VCC != null) { setVCC(Number(p.VCC)); selV.input.value = String(VCC); }
          if (p.RL != null && RLS.includes(Number(p.RL))) { RL = Number(p.RL); selR.input.value = String(RL); }
          if (p.bias != null) { Vb = A.clamp(Math.round(Number(p.bias) / 0.02) * 0.02, 0, BMAX); sB.set(Vb); }
          if (p.vin != null) { Vp = A.clamp(Math.round(Number(p.vin) * 10) / 10, 0, VCC); sV.set(Vp); }
          compute();
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
