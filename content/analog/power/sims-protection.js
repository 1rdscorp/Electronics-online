/* Power, protection and motors — protection sims:
 *   inductive-spike-bench  a coil switched off by a MOSFET, with no protection, a flyback diode, a diode
 *                          and Zener, an RC snubber or a TVS diode; the spike on a scope and where the
 *                          stored energy ends up (backward-Euler model, solved once per setting)
 *   surge-clamp-compare    a 1.2/50 µs surge on a 24 V line clamped by a TVS diode, a varistor (MOV), a gas
 *                          discharge tube or a GDT + TVS pair: I–V curves, let-through voltage, ratings
 */
(function () {
  'use strict';
  const D = EL.draw;
  const U = EL.util;
  const K = EL.powerKit;
  const SK = EL.semiKit;

  /* ---------------------------------------------------------------- shared device models */
  /** Breakdown knee: 1 mA at Vbr (n volts per e-fold below), a straight line of slope 1/r above. */
  const brk = (v, Vbr, r, n = 0.25, I0 = 1e-3) => {
    const x = (v - Vbr) / n;
    const i1 = n / r;
    const x1 = Math.log(i1 / I0);
    if (x <= x1) return I0 * Math.exp(x);
    return i1 + (v - (Vbr + n * x1)) / r;
  };
  const jn = (v) => K.junction(v, 1e-9, 0.045, 1.1);

  /* ================================================================== inductive spike bench */
  const COILS = {
    relay: { name: 'Relay coil', L: 0.2, R: 400, note: '12 V relay: 400 Ω, 0.2 H' },
    solenoid: { name: 'Solenoid', L: 0.05, R: 24, note: '12 V solenoid valve: 24 Ω, 50 mH' },
  };
  const RATING = 40, VAV = 50, CP = 150e-12, RON = 0.1, VS = 12, VZ = 24;

  function spikeModel(cfg) {
    const { L, R, prot, Rs, Cs, tvs } = cfg;
    const vbrT = tvs * 1.11, rT = 0.04 * tvs;
    const iSw = (x) => (x >= 0 ? brk(x, VAV, 0.5, 0.3) : -jn(-x));
    const iP = (x) => {
      if (prot === 'diode') return jn(x - VS);
      if (prot === 'zener') return brk(x - VS, VZ + 0.7, 2, 0.15);
      if (prot === 'tvs') return x >= 0 ? brk(x, vbrT, rT, 0.25) : -jn(-x);
      return 0;
    };
    const I0 = VS / (R + RON);
    let iF = 0;
    if (prot === 'tvs' && vbrT < VS) iF = K.solve((ii) => ii - brk(VS - ii * R, vbrT, rT, 0.25), 0, VS / R);
    const vF = VS - iF * R;
    function run(h, nSteps, rec) {
      let i = I0, v = I0 * RON, vc = v;
      const E = { coil: 0, prot: 0, snub: 0, sw: 0, sup: 0 };
      let peak = v, tU = 0, t10 = null;
      const A = rec ? { v: new Float64Array(nSteps + 1), i: new Float64Array(nSteps + 1), ip: new Float64Array(nSteps + 1), is: new Float64Array(nSteps + 1), isw: new Float64Array(nSteps + 1), vc: new Float64Array(nSteps + 1), e: [] } : null;
      if (rec) {
        A.v[0] = v; A.i[0] = i; A.isw[0] = i; A.vc[0] = vc;
        A.e.push([0, 0, 0, 0, 0]);
      }
      for (let n = 1; n <= nSteps; n++) {
        const io = i, vo = v, vco = vc;
        const k = prot === 'snub' ? h / (Rs * Cs) : 0;
        const iL = (x) => ((L * io) / h + VS - x) / (L / h + R);
        const iS = (x) => (prot === 'snub' ? (x - vco) / ((1 + k) * Rs) : 0);
        v = K.solve((x) => (CP * (x - vo)) / h + iSw(x) + iP(x) + iS(x) - iL(x), -5, 8000, 64);
        i = iL(v);
        const is = iS(v), ip = iP(v), isw = iSw(v);
        if (prot === 'snub') vc = (vco + k * v) / (1 + k);
        E.coil += R * i * i * h;
        if (prot === 'diode' || prot === 'zener') E.prot += (v - VS) * ip * h;
        if (prot === 'tvs') E.prot += v * ip * h;
        if (prot === 'snub') E.snub += is * is * Rs * h;
        E.sw += v * isw * h;
        E.sup += VS * (prot === 'diode' || prot === 'zener' ? i - ip : i) * h;
        if (v > peak) peak = v;
        const t = n * h;
        if (t10 == null && i < 0.1 * I0) t10 = t;
        if (Math.abs(i - iF) > 0.01 * I0 || Math.abs(v - vF) > 0.15) tU = t;
        if (rec) {
          A.v[n] = v; A.i[n] = i; A.ip[n] = ip; A.is[n] = is; A.isw[n] = isw; A.vc[n] = vc;
          A.e.push([E.coil, E.prot, E.snub, E.sw, E.sup]);
        }
      }
      return { peak, tU, t10, E, A, vc, v };
    }
    // rough time scale, a coarse run to find when it settles, then the run we show
    let Test;
    if (prot === 'none') Test = (L * I0) / (VAV - VS);
    else if (prot === 'diode') Test = (5 * L) / R;
    else if (prot === 'zener') Test = (L * I0) / (VZ + 0.7) + L / R;
    else if (prot === 'tvs') Test = vbrT > VS + 1 ? (L * I0) / (vbrT - VS) + (0.5 * L) / R : (5 * L) / R;
    else Test = Math.max(19 * Math.sqrt(L * Cs), (5 * L) / (R + Rs), 5 * (R + Rs) * Cs);
    const coarse = run(Test / 200, 4000, false);
    const W = Math.max(coarse.tU * 1.15, Test * 0.3);
    const N = 2400;
    const fine = run(W / N, N, true);
    const Est = 0.5 * CP * fine.v * fine.v + (prot === 'snub' ? 0.5 * Cs * fine.vc * fine.vc : 0);
    return {
      I0, E0: 0.5 * L * I0 * I0, W, N, h: W / N, peak: fine.peak, t10: fine.t10, E: fine.E, Est, A: fine.A, iF,
      vbrT, Videal: I0 * Math.sqrt(L / CP),
    };
  }

  EL.sim('inductive-spike-bench', {
    title: 'Switching off a coil: the inductive spike',
    kind: 'bench',
    category: 'analog',
    subcategory: 'practical',
    description: 'A 12 V relay coil or solenoid is switched off by a MOSFET rated at 40 V. With no protection the coil’s current drives the drain voltage up until the MOSFET breaks down; a flyback diode, a diode and Zener, an RC snubber or a TVS diode each give the current another path. The scope shows the spike and the decay of the current; the bars show where the coil’s stored energy ½LI² goes.',
    howto:
      '* Pick a **protection** and watch the replay: the switch turns off at time 0, the scope draws the drain voltage $V_{DS}$ (top) and the coil current (bottom), and the dots show the path the current takes.\n' +
      '* With **none**, the voltage shoots up to the MOSFET’s breakdown (about 50 V, over its 40 V rating) and the MOSFET itself has to absorb the energy, every time it switches.\n' +
      '* The **flyback diode** holds $V_{DS}$ just above the supply, but the current dies away slowly. A **diode + Zener** or a **TVS** lets the voltage rise further and the current falls much faster: compare the time to fall to 10 %.\n' +
      '* For the **RC snubber**, try different capacitors: too small and the spike still reaches breakdown; big enough and it stays low. Then switch to the **solenoid**, with 16 times the current, and see how big the capacitor has to be.\n' +
      '* Try a **TVS** whose standoff voltage is *below* the 12 V supply.',
    defaults: { coil: 'relay', prot: 'none', Rs: 47, Cs: 0.47e-6, tvs: 33 },
    create(root, params, ctx) {
      let coil = COILS[params.coil] ? params.coil : 'relay';
      let prot = ['none', 'diode', 'zener', 'snub', 'tvs'].includes(params.prot) ? params.prot : 'none';
      const RSS = [22, 47, 100, 220, 470], CSS = [0.1e-6, 0.22e-6, 0.47e-6, 1e-6, 2.2e-6, 4.7e-6, 10e-6], TVSS = [10, 15, 24, 33];
      const pick = (arr, v, d) => (arr.some((x) => Math.abs(x - v) / x < 0.01) ? arr.find((x) => Math.abs(x - v) / x < 0.01) : d);
      let Rs = pick(RSS, Number(params.Rs), 47), Cs = pick(CSS, Number(params.Cs), 0.47e-6), tvs = pick(TVSS, Number(params.tvs), 33);
      let M = null;
      let u = 1; // replay position 0..1 (the pre-turn-off part is the first 10 %)
      let hold = 0;
      let phase = 0;

      const c = ctx.canvas({ height: (w) => (w >= 700 ? 440 : 830) });
      const g = c.g;
      const api = { state: () => state(), set: (p) => set(p), destroy() {} };

      function compute() {
        const cc = COILS[coil];
        M = spikeModel({ L: cc.L, R: cc.R, prot, Rs, Cs, tvs });
        ctx.emit(state());
      }
      function state() {
        const cc = COILS[coil];
        const avalanche = M.peak > VAV - 1.5 || M.E.sw > 0.02 * M.E0;
        return {
          coil, prot, L: cc.L, R: cc.R, Vs: VS, I0: M.I0, E0: M.E0, Vpeak: M.peak, rating: RATING, safe: M.peak <= RATING && !avalanche,
          avalanche, tDecay: M.t10 == null ? Infinity : M.t10, Esw: M.E.sw, Eprot: M.E.prot, Ecoil: M.E.coil, Esnub: M.E.snub, Esup: M.E.sup,
          Rs, Cs, tvs, leak: M.iF, Videal: M.Videal,
        };
      }

      /* ---------- controls */
      const gP = ctx.group('Circuit');
      const segProt = ctx.segmented({ label: 'Protection', group: gP, value: prot, options: [['none', 'None'], ['diode', 'Diode'], ['zener', 'Diode + Zener'], ['snub', 'RC snubber'], ['tvs', 'TVS']], onChange: (v) => { prot = v; showCtl(); restart(); } });
      const selCoil = ctx.select({ label: 'Load', group: gP, value: coil, options: [['relay', 'Relay coil (30 mA)'], ['solenoid', 'Solenoid (0.5 A)']], onChange: (v) => { coil = v; restart(); } });
      const selRs = ctx.select({ label: 'Snubber $R_S$', group: gP, value: Rs, options: RSS.map((x) => [x, U.ohm(x)]), onChange: (v) => { Rs = Number(v); restart(); } });
      const selCs = ctx.select({ label: 'Snubber $C_S$', group: gP, value: Cs, options: CSS.map((x) => [x, U.fmt(x, 'F')]), onChange: (v) => { Cs = Number(v); restart(); } });
      const selTvs = ctx.select({ label: 'TVS standoff', group: gP, value: tvs, options: TVSS.map((x) => [x, x + ' V']), onChange: (v) => { tvs = Number(v); restart(); } });
      function showCtl() {
        selRs.style.display = selCs.style.display = prot === 'snub' ? '' : 'none';
        selTvs.style.display = prot === 'tvs' ? '' : 'none';
      }
      showCtl();
      const roPk = ctx.readout('Peak $V_{DS}$', { color: 'var(--c-trace1)' });
      const roT = ctx.readout('Current falls to 10 % in');
      const roSw = ctx.readout('Energy into the MOSFET');
      const roE = ctx.readout('Stored ½LI²');

      function restart() {
        compute();
        u = loop.running ? 0 : 1;
        hold = 0;
        loop.redraw();
      }
      function set(p) {
        if (!p) return;
        if (p.coil && COILS[p.coil]) { coil = p.coil; selCoil.input.value = coil; }
        if (p.prot && ['none', 'diode', 'zener', 'snub', 'tvs'].includes(p.prot)) { prot = p.prot; segProt.set(prot); }
        if (p.Rs != null) { Rs = pick(RSS, Number(p.Rs), Rs); selRs.input.value = Rs; }
        if (p.Cs != null) { Cs = pick(CSS, Number(p.Cs), Cs); selCs.input.value = Cs; }
        if (p.tvs != null) { tvs = pick(TVSS, Number(p.tvs), tvs); selTvs.input.value = tvs; }
        showCtl();
        restart();
      }

      /* ---------- values at the replay position */
      function axisT() {
        const raw = M.W / 5, e = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / e;
        const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
        const n = Math.ceil(M.W / step - 1e-9);
        return { step, n, t0: -step, t1: n * step };
      }
      function sample() {
        const ax = axisT();
        const t = ax.t0 + u * (ax.t1 - ax.t0);
        if (t < 0) return { t, on: true, v: M.I0 * RON, i: M.I0, ip: 0, is: 0, isw: M.I0, vc: M.I0 * RON, k: -1 };
        const k = Math.min(M.N, Math.round(t / M.h));
        const A = M.A;
        return { t, on: false, v: A.v[k], i: A.i[k], ip: A.ip[k], is: A.is[k], isw: A.isw[k], vc: A.vc[k], k };
      }

      function layout(W, H) {
        if (W >= 700) {
          const cw = Math.max(330, Math.min(420, W * 0.44));
          return { circ: { x: 4, y: 6, w: cw - 8, h: H - 12 }, chart: { x: cw + 6, y: 6, w: W - cw - 10, h: 272 }, en: { x: cw + 6, y: 286, w: W - cw - 10, h: H - 292 } };
        }
        return { circ: { x: 4, y: 6, w: W - 8, h: 400 }, chart: { x: 6, y: 414, w: W - 12, h: 250 }, en: { x: 6, y: 672, w: W - 12, h: H - 678 } };
      }

      function drawCircuit(T, r, s) {
        const cc = COILS[coil];
        const xB = r.x + 30, xC = r.x + Math.max(150, r.w * 0.5), xP = Math.min(r.x + r.w - 46, xC + 110);
        const yT = r.y + 40, yB = r.y + r.h - 34;
        const yL1 = yT + 26, yL2 = yL1 + 66, yR2 = yL2 + 64, yD = yR2 + 30;
        const yQ = yD + 32;
        const vLR = s.v + s.i * cc.R;
        const hot = s.v > RATING;
        // supply
        D.wire(g, [[xB, yT], [xC, yT]], { v: VS });
        D.wire(g, [[xB, yT], [xB, (yT + yB) / 2 - 24]], { v: VS });
        D.battery(g, xB, (yT + yB) / 2 - 24, xB, (yT + yB) / 2 + 24, { v: VS, i: -(prot === 'diode' || prot === 'zener' ? s.i - s.ip : s.i) });
        D.label(g, VS + ' V', xB + 22, (yT + yB) / 2, { size: 12, bold: true, color: T.ink });
        D.wire(g, [[xB, (yT + yB) / 2 + 24], [xB, yB], [xC, yB]], { v: 0 });
        D.ground(g, xB, yB + 12);
        D.wire(g, [[xB, yB], [xB, yB + 4]], { v: 0 });
        // coil: inductance then winding resistance
        D.wire(g, [[xC, yT], [xC, yL1]], { v: VS });
        D.inductor(g, xC, yL1, xC, yL2, { len: 58, turns: 5, core: true, v: VS - vLR, i: s.i });
        D.wire(g, [[xC, yL2], [xC, yL2 + 6]], { v: vLR });
        D.resistor(g, xC, yL2 + 6, xC, yR2, { len: 44, ohms: cc.R, v: s.i * cc.R, i: s.i });
        D.label(g, 'L = ' + U.fmt(cc.L, 'H'), xC - 16, (yL1 + yL2) / 2, { align: 'right', size: 11.5, mono: true, color: T.muted });
        D.label(g, 'R = ' + U.ohm(cc.R), xC - 16, (yL2 + yR2) / 2 + 3, { align: 'right', size: 11.5, mono: true, color: T.muted });
        D.label(g, cc.name, xC - 16, yL1 - 6, { align: 'right', size: 12, bold: true, color: T.ink });
        D.wire(g, [[xC, yR2], [xC, yD]], { v: s.v, color: hot ? T.bad : undefined });
        // MOSFET
        // the MOSFET takes whatever the coil current does not send elsewhere (its channel, breakdown and its own capacitance)
        const pins = K.nmos(g, xC - 11, yQ, T, { on: s.on, s: 22, id: s.on ? s.i : s.i - s.ip - s.is, vd: s.v, vs: 0 });
        D.wire(g, [[pins.s[0], pins.s[1]], [xC, yB]], { v: 0 });
        D.label(g, 'Q', xC + 18, yQ - 8, { size: 12, bold: true, color: T.ink });
        D.label(g, RATING + ' V', xC + 18, yQ + 8, { size: 11, mono: true, color: T.muted });
        // gate driver box (not part of the measured circuit)
        const gx = pins.g[0] - 44, gy = pins.g[1];
        g.save();
        D.roundRect(g, gx - 30, gy - 14, 44, 28, 6);
        g.fillStyle = T.panel;
        g.fill();
        g.strokeStyle = T.line;
        g.stroke();
        g.restore();
        K.line(g, [[gx - 22, gy + 6], [gx - 14, gy + 6], [gx - 14, gy - 6], [gx - 4, gy - 6], [gx - 4, gy + 6], [gx + 6, gy + 6]], s.on ? T.good : T.muted, 1.8);
        K.line(g, [[gx + 14, gy], [pins.g[0], pins.g[1]]], s.on ? T.good : T.muted, 2);
        D.label(g, s.on ? 'gate ON' : 'gate OFF', gx - 8, gy + 24, { align: 'center', size: 10.5, bold: true, color: s.on ? T.good : T.muted });
        // node D tap to the protection column
        const tap = prot !== 'none';
        if (tap) D.wire(g, [[xC, yD], [xP, yD]], { v: s.v, color: hot ? T.bad : undefined });
        D.dot(g, xC, yD, 3.5, hot ? T.bad : T.wire);
        D.label(g, 'D', xC + 8, yD - 10, { size: 11, bold: true, color: T.muted });
        const ym = (yD + yB) / 2;
        if (prot === 'diode' || prot === 'zener') {
          D.wire(g, [[xC, yT], [xP, yT]], { v: VS });
          D.dot(g, xC, yT, 3.5, T.wire);
          if (prot === 'diode') {
            D.wire(g, [[xP, yT], [xP, yT + 40]], { v: VS });
            D.diode(g, xP, yD, xP, yT + 40, { len: 30, on: s.ip > 1e-4, onColor: T.warn, v: s.v - VS, i: s.ip });
            D.label(g, 'flyback', xP + 18, (yD + yT + 40) / 2 - 7, { size: 11, bold: true, color: T.ink });
            D.label(g, 'diode', xP + 18, (yD + yT + 40) / 2 + 8, { size: 11, bold: true, color: T.ink });
          } else {
            const yM = (yT + yD) / 2 + 10;
            const vdz = s.ip > 1e-4 ? Math.min(0.75, s.v - VS) : 0;
            D.diode(g, xP, yD, xP, yM, { len: 26, on: s.ip > 1e-4, onColor: T.warn, v: vdz, i: s.ip });
            D.wire(g, [[xP, yM], [xP, yM - 6]], { v: s.v - vdz });
            D.diode(g, xP, yT + 10, xP, yM - 6, { len: 26, zener: true, on: s.ip > 1e-4, onColor: T.warn, v: VS - (s.v - vdz), i: -s.ip });
            D.wire(g, [[xP, yT], [xP, yT + 10]], { v: VS });
            D.label(g, 'Zener', xP + 18, yM - 22, { size: 11, bold: true, color: T.ink });
            D.label(g, VZ + ' V', xP + 18, yM - 8, { size: 11, mono: true, color: T.muted });
          }
        } else if (prot === 'tvs') {
          D.diode(g, xP, yB, xP, yD, { len: 30, zener: true, on: s.ip > 1e-4, onColor: T.warn, v: -s.v, i: -s.ip });
          D.wire(g, [[xP, yB], [xC, yB]], { v: 0 });
          D.label(g, 'TVS', xP + 18, ym - 7, { size: 11, bold: true, color: T.ink });
          D.label(g, tvs + ' V', xP + 18, ym + 8, { size: 11, mono: true, color: T.muted });
        } else if (prot === 'snub') {
          const yMid = yD + (yB - yD) * 0.52;
          D.resistor(g, xP, yD, xP, yMid, { len: 34, ohms: Rs, v: s.v - s.vc, i: s.is });
          D.wire(g, [[xP, yMid], [xP, yMid + 4]], { v: s.vc });
          D.capacitor(g, xP, yMid + 4, xP, yB, { gap: 9, plate: 12, v: s.vc, i: s.is });
          D.wire(g, [[xP, yB], [xC, yB]], { v: 0 });
          D.label(g, U.ohm(Rs), xP + 16, (yD + yMid) / 2, { size: 11, mono: true, color: T.muted });
          D.label(g, U.fmt(Cs, 'F'), xP + 16, (yMid + yB) / 2 + 2, { size: 11, mono: true, color: T.muted });
        }
        // current path dots
        const I0 = M.I0;
        const frac = Math.abs(s.i) / I0;
        if (frac > 0.01) {
          let path;
          const coilPath = [[xC, yT], [xC, yD]];
          if (s.on || prot === 'none') path = [[xB, yT], ...coilPath, [xC, yB], [xB, yB], [xB, yT]];
          else if (prot === 'diode' || prot === 'zener') path = [...coilPath, [xP, yD], [xP, yT], [xC, yT]];
          else {
            const viaSw = s.isw > 0.3 * s.i;
            path = viaSw ? [[xB, yT], ...coilPath, [xC, yB], [xB, yB], [xB, yT]] : [[xB, yT], ...coilPath, [xP, yD], [xP, yB], [xB, yB], [xB, yT]];
          }
          D.flow(g, path, phase * (0.4 + 0.6 * frac), { spacing: 26, color: !s.on && s.isw > 0.3 * s.i ? T.bad : undefined, r: 3.2 });
        }
        // spike badge
        if (!s.on && s.v > RATING) D.label(g, 'over the 40 V rating', xC + 18, yD + 6, { size: 11, bold: true, color: T.bad, bg: SK.rgba(T.bad, 0.14) });
      }

      function drawChart(T, r, s) {
        K.panel(g, r, T, 'Scope: switch voltage V_{DS} and coil current');
        const ax = axisT();
        const t0 = ax.t0;
        const vMax = Math.max(60, Math.ceil((M.peak * 1.12) / 20) * 20);
        const top = { x: r.x + 46, y: r.y + 48, w: r.w - 60, h: (r.h - 118) * 0.58 };
        const bot = { x: r.x + 46, y: top.y + top.h + 34, w: r.w - 60, h: (r.h - 118) * 0.42 };
        const ms = ax.step >= 1e-3 * 0.999;
        const fmtT = (t) => (Math.abs(t) < 1e-12 ? '0' : ms ? U.sig(t * 1e3, 3) : U.sig(t * 1e6, 3)).replace('-', '−');
        const unitT = ms ? 'ms' : 'µs';
        const mv = D.axes(g, top, { x: [t0, ax.t1], y: [0, vMax], ticksX: ax.n + 1, ticksY: 3, fmtX: () => '', fmtY: (v) => v.toFixed(0), crossX: 0, yLabel: 'V_{DS} (V)' });
        const mi = D.axes(g, bot, { x: [t0, ax.t1], y: [0, M.I0 * 1.1], ticksX: ax.n + 1, ticksY: 2, fmtX: (t) => fmtT(t), fmtY: (v) => (M.I0 < 0.1 ? (v * 1e3).toFixed(0) : v.toFixed(2)), crossX: 0, xLabel: 'time (' + unitT + ')', yLabel: M.I0 < 0.1 ? 'I (mA)' : 'I (A)' });
        // rating line
        K.line(g, [[top.x, mv.Y(RATING)], [top.x + top.w, mv.Y(RATING)]], T.bad, 1.4, [5, 4]);
        D.label(g, 'rating 40 V', top.x + top.w - 4, mv.Y(RATING) - 8, { align: 'right', size: 10.5, color: T.bad, bold: true });
        // traces up to the replay position
        const A = M.A;
        const tc = s.t;
        const step = Math.max(1, Math.floor(M.N / 600));
        const ptsV = [[t0, M.I0 * RON], [0, M.I0 * RON]], ptsI = [[t0, M.I0], [0, M.I0]];
        for (let k = 0; k <= M.N; k += step) {
          const t = k * M.h;
          if (t > tc) break;
          ptsV.push([t, Math.min(vMax, A.v[k])]);
          ptsI.push([t, A.i[k]]);
        }
        if (tc < 0) {
          ptsV.length = ptsI.length = 0;
          ptsV.push([t0, M.I0 * RON], [tc, M.I0 * RON]);
          ptsI.push([t0, M.I0], [tc, M.I0]);
        }
        D.plot(g, mv, ptsV, { color: T.trace1, width: 2.2 });
        D.plot(g, mi, ptsI, { color: T.trace2, width: 2.2 });
        // cursor
        K.line(g, [[mv.X(Math.max(t0, tc)), top.y], [mv.X(Math.max(t0, tc)), bot.y + bot.h]], T.muted, 1, [3, 3]);
        D.label(g, 'switch off', mv.X(0) + 4, top.y + 8, { size: 10.5, color: T.muted });
        if (u >= 1) D.label(g, 'peak ' + K.fmtV(M.peak), top.x + top.w - 4, top.y + 8, { align: 'right', size: 11, mono: true, bold: true, color: T.ink });
      }

      function drawEnergy(T, r, s) {
        K.panel(g, r, T, 'Where the energy goes (so far)');
        const k = s.k;
        const e = k < 0 ? [0, 0, 0, 0, 0] : M.A.e[k];
        const total = M.E0 + Math.max(0, M.E.sup);
        const rows = [['Coil resistance', e[0], T.trace2]];
        if (prot === 'diode') rows.push(['Flyback diode', e[1], T.warn]);
        if (prot === 'zener') rows.push(['Diode + Zener', e[1], T.warn]);
        if (prot === 'tvs') rows.push(['TVS diode', e[1], T.warn]);
        if (prot === 'snub') rows.push(['Snubber resistor', e[2], T.warn]);
        rows.push(['MOSFET (breakdown)', e[3], T.bad]);
        let y = r.y + 34;
        const lw = Math.min(150, r.w * 0.36);
        const bw = r.w - lw - 92;
        D.label(g, '½LI² stored: ' + K.fmtE(M.E0) + (M.E.sup > 0.02 * M.E0 ? '   + ' + K.fmtE(M.E.sup) + ' from the supply' : ''), r.x + 10, y, { size: 11.5, bold: true, color: T.ink });
        y += 24;
        const rowH = Math.min(26, (r.h - 66) / rows.length);
        rows.forEach(([name, val, col]) => {
          D.label(g, name, r.x + 10, y + 5, { size: 11.5, color: T.ink });
          K.bar(g, r.x + 10 + lw, y, bw, 10, val / total, col, T);
          D.label(g, K.fmtE(Math.max(0, val)), r.x + r.w - 10, y + 5, { align: 'right', size: 11, mono: true, color: T.muted });
          y += rowH;
        });
      }

      const loop = ctx.loop((dt) => {
        phase += dt * 60;
        if (dt > 0) {
          if (u < 1) u = Math.min(1, u + dt / 4.5);
          else {
            hold += dt;
            if (hold > 2.5) { u = 0; hold = 0; }
          }
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { u = 0; hold = 0; } });

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout(c.W, c.H);
        const s = sample();
        drawCircuit(T, L.circ, s);
        drawChart(T, L.chart, s);
        drawEnergy(T, L.en, s);
        roPk.set(K.fmtV(M.peak) + (M.peak > RATING ? ' ✗' : ' ✓'));
        roT.set(M.t10 == null ? '—' : K.fmtT(M.t10));
        roSw.set(K.fmtE(Math.max(0, M.E.sw)));
        roE.set(K.fmtE(M.E0));
        ctx.note(noteText());
      }
      function noteText() {
        const st = state();
        if (prot === 'none') return 'No path for the coil current: it charges the MOSFET’s own capacitance until the drain reaches **breakdown** (≈ ' + VAV + ' V). An ideal switch with no breakdown would have seen about **' + K.fmtV(M.Videal) + '**. The MOSFET absorbs ' + K.fmtE(M.E.sw) + ' every time it switches off.';
        if (prot === 'diode') return 'The diode carries the coil current around in a loop, so $V_{DS}$ stops one diode drop above the supply. Safe, but the current decays slowly (time constant $L/R$ = ' + K.fmtT(COILS[coil].L / COILS[coil].R) + '), so a relay releases late.';
        if (prot === 'zener') return 'The Zener lets the coil voltage reach about ' + (VZ + 0.7).toFixed(1) + ' V, so the current falls much faster, while $V_{DS}$ peaks at ' + K.fmtV(M.peak) + ' — inside the rating.';
        if (prot === 'snub') return st.safe ? 'The capacitor takes the current while the voltage rises slowly; the peak stays at ' + K.fmtV(M.peak) + '. The supply recharges $C_S$ through the coil, so the snubber resistor also dissipates energy every cycle.' : 'The snubber capacitor is too small for this coil: the voltage still reaches the MOSFET’s breakdown. You need roughly $C \\ge LI^2/(\\Delta V)^2$.';
        return M.vbrT < VS ? '**This TVS breaks down below the 12 V supply**: even with the MOSFET off it conducts ' + K.fmtI(M.iF) + ' all the time, and the coil never fully turns off. The standoff voltage must be above the highest working voltage.' : 'The TVS clamps the drain at about ' + K.fmtV(M.peak) + '. While it clamps, the supply keeps pushing current through the coil into the TVS, so it absorbs more than the coil stored.';
      }
      ctx.onSettings(() => loop.redraw());
      compute();
      return api;
    },
  });

  /* ================================================================== surge clamp comparison */
  const TAU1 = 0.405e-6, TAU2 = 68.2e-6;
  const TPK = (Math.log(TAU2 / TAU1) * TAU1 * TAU2) / (TAU2 - TAU1);
  const KN = 1 / (Math.exp(-TPK / TAU2) - Math.exp(-TPK / TAU1));
  const surgeV = (t, Vp) => (t <= 0 ? 0 : Vp * KN * (Math.exp(-t / TAU2) - Math.exp(-t / TAU1)));
  const VLINE = 24, VMAXIN = 60, TWIN = 100e-6;
  const TVS_VBR = 32.7, TVS_R = 0.8, TVS_N = 0.35, TVS_IMAX = 65;
  const MOV_V1 = 39, MOV_A = 13.5, MOV_RS = 0.05, MOV_IMAX = 2500;
  const GDT_DC = 90, GDT_ARC = 15, GDT_RARC = 0.002, GDT_HOLD = 0.5, R2 = 22;
  const tvsI = (v) => (v <= 0 ? 0 : brk(v, TVS_VBR, TVS_R, TVS_N));
  const movV = (i, V1) => V1 * Math.pow(Math.max(i, 1e-12) / 1e-3, 1 / MOV_A) + MOV_RS * i;
  const movI = (v, V1) => {
    if (v <= 0) return 0;
    let lo = -12, hi = 5;
    for (let k = 0; k < 50; k++) {
      const m = (lo + hi) / 2;
      if (movV(Math.pow(10, m), V1) > v) hi = m;
      else lo = m;
    }
    return Math.pow(10, (lo + hi) / 2);
  };
  const gdtFire = (dvdt) => GDT_DC + 450 * Math.pow(Math.max(dvdt, 1) / 1e8, 0.15);

  function surgeRun(dev, Vp, Zs, V1) {
    const N = 2500;
    const tAt = (n) => TWIN * Math.pow(n / N, 2); // fine steps at the start
    const out = { t: new Float64Array(N + 1), voc: new Float64Array(N + 1), v: new Float64Array(N + 1), i: new Float64Array(N + 1), vd: new Float64Array(N + 1) };
    let fired = false, vfire = null, tfire = null, vprev = VLINE, tprev = 0;
    let peakV = 0, peakI = 0, E = 0;
    for (let n = 0; n <= N; n++) {
      const t = tAt(n), h = t - tprev;
      const voc = VLINE + surgeV(t, Vp);
      let v = voc, i = 0, vd = voc; // v: at the protected input, vd: across the main device
      if (dev === 'tvs') {
        v = vd = K.solve((x) => tvsI(x) - (voc - x) / Zs, 0, voc + 1, 60);
        i = (voc - v) / Zs;
      } else if (dev === 'mov') {
        v = vd = K.solve((x) => movI(x, V1) - (voc - x) / Zs, 0, voc + 1, 60);
        i = (voc - v) / Zs;
      } else if (dev === 'gdt' || dev === 'pair') {
        const dvdt = h > 0 ? (voc - vprev) / h : 0;
        // second stage (pair only): a TVS behind 22 Ω, fed from the GDT node v1
        const tvsBehind = (v1) => (dev === 'pair' ? K.solve((x) => tvsI(x) - (v1 - x) / R2, 0, v1 + 1, 50) : v1);
        if (!fired) {
          // GDT open: node v1 set by the source and (for the pair) the TVS branch
          let v1 = voc;
          if (dev === 'pair') v1 = K.solve((x) => { const v2 = tvsBehind(x); return (x - v2) / R2 - (voc - x) / Zs; }, 0, voc + 1, 50);
          if (v1 >= gdtFire(dvdt) && v1 > GDT_DC) {
            fired = true;
            vfire = v1;
            tfire = t;
          } else {
            vd = v1;
            v = tvsBehind(v1);
            i = (voc - v1) / Zs;
          }
        }
        if (fired) {
          const f = (x) => {
            const ig = x > GDT_ARC ? (x - GDT_ARC) / GDT_RARC : 0;
            const it = dev === 'pair' ? (x - tvsBehind(x)) / R2 : 0;
            return ig + it - (voc - x) / Zs;
          };
          const v1 = K.solve(f, 0, voc + 1, 50);
          const ig = v1 > GDT_ARC ? (v1 - GDT_ARC) / GDT_RARC : 0;
          if (ig < GDT_HOLD) {
            fired = false; // the arc goes out
          }
          vd = v1;
          v = tvsBehind(v1);
          i = (voc - v1) / Zs;
        }
        vprev = voc;
      }
      if (dev === 'none') { v = vd = voc; i = 0; }
      out.t[n] = t; out.voc[n] = voc; out.v[n] = v; out.i[n] = i; out.vd[n] = vd;
      if (v > peakV) peakV = v;
      if (i > peakI) peakI = i;
      if (n > 0) E += (vd * i) * h;
      tprev = t;
    }
    const follow = (dev === 'gdt' || dev === 'pair') && (VLINE - GDT_ARC) / Zs >= GDT_HOLD && vfire != null;
    return { out, peakV, peakI, E: Math.max(0, E - 0), vfire, tfire, follow, N };
  }

  EL.sim('surge-clamp-compare', {
    title: 'Surge clamps compared: TVS, varistor and gas tube',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'practical',
    description: 'A standard 1.2/50 µs surge hits a 24 V line that feeds an input rated for 60 V at most. Compare a TVS diode, a metal-oxide varistor, a gas discharge tube and a two-stage GDT + TVS: their current–voltage curves, the voltage that gets through, the current and energy each must absorb, wear of the varistor and the gas tube’s follow-on current.',
    howto:
      '* Choose a **clamp** and a **surge**, then press **Fire surge**. The dot climbs the device’s I–V curve (left) while the let-through voltage is drawn (right). The first microseconds are slowed down.\n' +
      '* A **2 Ω** source is like a surge on a power line (huge current); **42 Ω** is the standard test for a long signal or DC line.\n' +
      '* Notice the trade-offs: the TVS clamps tightly but is quickly overloaded, the varistor takes big currents but clamps loosely and **wears** a little with every hit, and the gas tube takes enormous currents but fires late (hundreds of volts get through) and may **stay on** across a line that can supply its arc current.\n' +
      '* The table compares all clamps for the same surge.',
    defaults: { dev: 'tvs', Vp: 1000, Zs: 42 },
    create(root, params, ctx) {
      const DEVS = [['none', 'None'], ['tvs', 'TVS'], ['mov', 'Varistor'], ['gdt', 'Gas tube'], ['pair', 'GDT + TVS']];
      let dev = DEVS.some((d) => d[0] === params.dev) ? params.dev : 'tvs';
      let Vp = [500, 1000, 2000, 4000].includes(Number(params.Vp)) ? Number(params.Vp) : 1000;
      let Zs = [2, 42].includes(Number(params.Zs)) ? Number(params.Zs) : 42;
      let movDrift = 0, movHits = 0;
      let res = {}, u = 1;
      const c = ctx.canvas({ height: (w) => (w >= 700 ? 470 : 860) });
      const g = c.g;
      const api = { state: () => state(), set: (p) => set(p), destroy() {} };
      const V1 = () => MOV_V1 * (1 - movDrift);

      function compute() {
        DEVS.forEach(([d]) => (res[d] = surgeRun(d, Vp, Zs, V1())));
        ctx.emit(state());
      }
      const rated = (d, r) => (d === 'tvs' ? r.peakI <= TVS_IMAX : d === 'mov' ? r.peakI <= MOV_IMAX : d === 'pair' ? tvsPeak(r) <= TVS_IMAX : true);
      function tvsPeak(r) {
        // current in the second-stage TVS of the pair: (v1 − v2)/R2 at its largest
        let m = 0;
        for (let n = 0; n <= r.N; n++) m = Math.max(m, (r.out.vd[n] - r.out.v[n]) / R2);
        return m;
      }
      function state() {
        const r = res[dev];
        return {
          dev, Vp, Zs, peakV: r.peakV, peakI: r.peakI, energy: r.E, survives: rated(dev, r), safe: r.peakV <= VMAXIN && rated(dev, r),
          follow: r.follow, vfire: r.vfire || 0, movDrift, movHits, V1mA: V1(),
        };
      }

      const gS = ctx.group('Surge');
      const segDev = ctx.segmented({ label: 'Clamp', group: gS, value: dev, options: DEVS, onChange: (v) => { dev = v; u = 1; ctx.emit(state()); loop.redraw(); } });
      const selV = ctx.select({ label: 'Surge peak', group: gS, value: Vp, options: [[500, '0.5 kV'], [1000, '1 kV'], [2000, '2 kV'], [4000, '4 kV']], onChange: (v) => { Vp = Number(v); compute(); u = 1; loop.redraw(); } });
      const selZ = ctx.select({ label: 'Source', group: gS, value: Zs, options: [[2, '2 Ω (power line)'], [42, '42 Ω (signal / DC line)']], onChange: (v) => { Zs = Number(v); compute(); u = 1; loop.redraw(); } });
      ctx.button('Fire surge', () => fire(), 'small primary', 'play', gS);
      ctx.button('New varistor', () => { movDrift = 0; movHits = 0; compute(); loop.redraw(); }, 'small', 'reset', gS);
      const roV = ctx.readout('Let-through peak', { color: 'var(--c-trace1)' });
      const roI = ctx.readout('Peak current');
      const roE = ctx.readout('Energy absorbed');
      const roM = ctx.readout('Varistor $V_{1mA}$');

      function fire() {
        // the varistor wears a little with every surge it carries: an illustrative rule of thumb
        if (dev === 'mov') {
          const r = res.mov;
          movHits++;
          movDrift = Math.min(0.3, movDrift + 0.1 * Math.pow(Math.min(1.5, r.peakI / MOV_IMAX), 2));
        }
        u = 0;
        if (!loop.running) loop.play();
        compute();
      }
      function set(p) {
        if (!p) return;
        if (p.dev && DEVS.some((d) => d[0] === p.dev)) { dev = p.dev; segDev.set(dev); }
        if (p.Vp != null && [500, 1000, 2000, 4000].includes(Number(p.Vp))) { Vp = Number(p.Vp); selV.input.value = Vp; }
        if (p.Zs != null && [2, 42].includes(Number(p.Zs))) { Zs = Number(p.Zs); selZ.input.value = Zs; }
        if (p.fire) fire();
        if (p.resetMov) { movDrift = 0; movHits = 0; }
        compute();
        if (!p.fire) u = 1;
        loop.redraw();
      }

      const COL = (T) => ({ none: T.muted, tvs: T.trace1, mov: T.trace2, gdt: T.trace3, pair: T.trace4 });
      function layout(W, H) {
        if (W >= 700) {
          const half = (W - 18) / 2;
          return { iv: { x: 6, y: 6, w: half, h: 280 }, lt: { x: half + 12, y: 6, w: half, h: 280 }, tab: { x: 6, y: 294, w: W - 12, h: H - 300 } };
        }
        return { iv: { x: 6, y: 6, w: W - 12, h: 280 }, lt: { x: 6, y: 294, w: W - 12, h: 280 }, tab: { x: 6, y: 582, w: W - 12, h: H - 588 } };
      }
      const idxAt = (r) => Math.min(r.N, Math.round(Math.sqrt(Math.max(0, u)) * r.N));

      function drawIV(T, r) {
        K.panel(g, r, T, 'I–V curves (current on a log scale)');
        const pr = { x: r.x + 52, y: r.y + 36, w: r.w - 66, h: r.h - 80 };
        const lg = (i) => Math.log10(i);
        const m = D.axes(g, pr, { x: [-6, 4], y: [0, 160], ticksX: 5, ticksY: 4, crossX: -6, fmtX: (v) => ['1 µA', '100 µA', '10 mA', '1 A', '100 A', '10 kA'][Math.round((v + 6) / 2)] || '', fmtY: (v) => v.toFixed(0), xLabel: 'current', yLabel: 'V' });
        const cols = COL(T);
        const curve = (f, col, w) => {
          let pts = [];
          for (let e = -6; e <= 4.001; e += 0.05) {
            const v = f(Math.pow(10, e));
            if (v > 160) break;
            pts.push([e, v]);
          }
          D.plot(g, m, pts, { color: col, width: w });
        };
        // TVS: invert the knee model by bisection on v
        curve((i) => K.solve((v) => tvsI(v) - i, 0, 400, 40), cols.tvs, dev === 'tvs' || dev === 'pair' ? 3 : 1.6);
        curve((i) => movV(i, V1()), cols.mov, dev === 'mov' ? 3 : 1.6);
        // GDT: open until it fires (off the scale), then an arc of about 15 V
        const wG = dev === 'gdt' || dev === 'pair' ? 3 : 1.6;
        D.plot(g, m, [[lg(GDT_HOLD), GDT_ARC + GDT_RARC * GDT_HOLD], [4, GDT_ARC + GDT_RARC * 1e4]], { color: cols.gdt, width: wG });
        D.label(g, 'gas tube: open until it fires (90 V if slow,', pr.x + 8, pr.y + 10, { size: 10.5, color: cols.gdt, bold: true, bg: T.panel });
        D.label(g, '0.5–1 kV on a fast surge), then a ≈ 15 V arc', pr.x + 8, pr.y + 25, { size: 10.5, color: cols.gdt, bold: true, bg: T.panel });
        D.label(g, 'arc', m.X(2.2), m.Y(GDT_ARC + GDT_RARC * 160) - 10, { size: 10.5, color: cols.gdt, bold: true, bg: T.panel });
        // working voltage and input limit
        K.line(g, [[pr.x, m.Y(VLINE)], [pr.x + pr.w, m.Y(VLINE)]], T.muted, 1.2, [3, 4]);
        D.label(g, '24 V line', pr.x + pr.w - 4, m.Y(VLINE) + 9, { align: 'right', size: 10.5, color: T.muted, bg: T.panel });
        K.line(g, [[pr.x, m.Y(VMAXIN)], [pr.x + pr.w, m.Y(VMAXIN)]], T.bad, 1.2, [5, 4]);
        D.label(g, 'input max 60 V', pr.x + pr.w - 4, m.Y(VMAXIN) - 9, { align: 'right', size: 10.5, color: T.bad, bold: true, bg: T.panel });
        D.label(g, 'TVS', m.X(-3.6), m.Y(K.solve((v) => tvsI(v) - Math.pow(10, -3.6), 0, 400, 40)) - 11, { size: 11, bold: true, color: cols.tvs, bg: T.panel });
        D.label(g, 'varistor', m.X(-2.6), m.Y(movV(Math.pow(10, -2.6), V1())) - 12, { align: 'right', size: 11, bold: true, color: cols.mov, bg: T.panel });
        // operating point
        const rr = res[dev];
        if (dev !== 'none' && u < 1) {
          const k = idxAt(rr);
          const i = rr.out.i[k], vd = rr.out.vd[k];
          if (i > 1e-6) {
            D.dot(g, m.X(Math.max(-6, Math.min(4, lg(i)))), m.Y(Math.min(160, vd)), 6, T.accent);
            D.dot(g, m.X(Math.max(-6, Math.min(4, lg(i)))), m.Y(Math.min(160, vd)), 2.5, T.simBg);
          }
        }
      }

      function drawLT(T, r) {
        K.panel(g, r, T, 'Voltage at the protected input');
        const rr = res[dev];
        const pr = { x: r.x + 52, y: r.y + 36, w: r.w - 66, h: r.h - 80 };
        const showMax = dev === 'none' ? Vp + VLINE : Math.max(80, rr.peakV);
        const nice = [80, 100, 150, 200, 300, 400, 600, 800, 1000, 1500, 2000, 3000, 4000, 5000];
        const yMax = nice.find((x) => x >= showMax * 1.05) || 5000;
        const m = D.axes(g, pr, { x: [0, 100], y: [0, yMax], ticksX: 5, ticksY: 4, fmtX: (v) => v.toFixed(0), fmtY: (v) => (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v.toFixed(0)), xLabel: 'time (µs)', yLabel: 'V' });
        K.line(g, [[pr.x, m.Y(VMAXIN)], [pr.x + pr.w, m.Y(VMAXIN)]], T.bad, 1.2, [5, 4]);
        const kEnd = u >= 1 ? rr.N : idxAt(rr);
        const step = 2;
        const pv = [], segs = [[]];
        for (let n = 0; n <= kEnd; n += step) {
          const vo = rr.out.voc[n];
          if (vo <= yMax) segs[segs.length - 1].push([rr.out.t[n] * 1e6, vo]);
          else if (segs[segs.length - 1].length) segs.push([]);
          pv.push([rr.out.t[n] * 1e6, Math.min(yMax, rr.out.v[n])]);
        }
        segs.forEach((sg) => sg.length > 1 && D.plot(g, m, sg, { color: T.muted, width: 1.4, dash: [4, 4] }));
        D.plot(g, m, pv, { color: COL(T)[dev], width: 2.4 });
        D.label(g, 'dashed: open-circuit surge', pr.x + pr.w - 4, pr.y + 8, { align: 'right', size: 10.5, color: T.muted });
        if (u >= 1) D.label(g, 'peak ' + K.fmtV(rr.peakV), pr.x + pr.w - 4, pr.y + 24, { align: 'right', size: 11, bold: true, mono: true, color: rr.peakV > VMAXIN ? T.bad : T.good });
      }

      function drawTable(T, r) {
        K.panel(g, r, T, 'Same surge, every clamp: ' + (Vp / 1000) + ' kV from ' + Zs + ' Ω on a 24 V line');
        const cols = COL(T);
        const wide = r.w > 620;
        const xs = wide ? [r.x + 12, r.x + r.w * 0.2, r.x + r.w * 0.36, r.x + r.w * 0.52, r.x + r.w * 0.66] : [r.x + 10, r.x + r.w * 0.27, r.x + r.w * 0.47, r.x + r.w * 0.67, r.x + r.w * 0.8];
        const head = ['Clamp', 'Let-through', 'Peak current', 'Energy', 'Verdict'];
        let y = r.y + 40;
        head.forEach((hd, k) => D.label(g, hd, xs[k], y, { size: 11, bold: true, color: T.muted }));
        y += 8;
        const rowH = Math.min(30, (r.h - 56) / DEVS.length);
        DEVS.forEach(([d, name]) => {
          y += rowH;
          const rr = res[d];
          const sel = d === dev;
          if (sel) {
            g.save();
            D.roundRect(g, r.x + 4, y - rowH / 2 - 1, r.w - 8, rowH, 6);
            g.fillStyle = SK.rgba(T.accent, T.dark ? 0.16 : 0.1);
            g.fill();
            g.restore();
          }
          // a swatch in the curve's color, the name in ink (the pale trace colors are hard to read as text)
          g.save();
          g.fillStyle = cols[d];
          g.beginPath();
          g.arc(xs[0] + 4, y, 4, 0, 2 * Math.PI);
          g.fill();
          g.restore();
          D.label(g, name, xs[0] + 14, y, { size: 12, bold: true, color: T.ink });
          D.label(g, K.fmtV(rr.peakV), xs[1], y, { size: 11.5, mono: true, color: rr.peakV > VMAXIN ? T.bad : T.ink });
          D.label(g, d === 'none' ? '—' : K.fmtI(rr.peakI), xs[2], y, { size: 11.5, mono: true, color: T.ink });
          D.label(g, d === 'none' ? '—' : K.fmtE(rr.E), xs[3], y, { size: 11.5, mono: true, color: T.ink });
          let verdict, vc;
          if (d === 'none') { verdict = 'input destroyed'; vc = T.bad; }
          else if (!rated(d, rr)) { verdict = d === 'pair' ? 'second-stage TVS overloaded' : 'clamp overloaded: fails short'; vc = T.bad; }
          else if (rr.peakV > VMAXIN) { verdict = (d === 'gdt' ? 'fires too late: ' : 'clamps too high: ') + 'input at risk'; vc = T.bad; }
          else { verdict = 'input protected'; vc = T.good; }
          if ((d === 'gdt' || d === 'pair') && rr.follow) { verdict += wide ? '; arc stays on (follow current)' : '; follow current'; vc = T.bad; }
          K.fit(g, verdict, xs[4], y, r.x + r.w - xs[4] - 8, { size: 11.5, bold: true, color: vc }, T);
        });
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0 && u < 1) u = Math.min(1, u + dt / 3.5);
        draw();
        if (u >= 1 && loop.running) loop.pause();
      }, { autoplay: false });

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout(c.W, c.H);
        drawIV(T, L.iv);
        drawLT(T, L.lt);
        drawTable(T, L.tab);
        const rr = res[dev];
        roV.set(K.fmtV(rr.peakV));
        roI.set(dev === 'none' ? '—' : K.fmtI(rr.peakI));
        roE.set(dev === 'none' ? '—' : K.fmtE(rr.E));
        roM.set(K.fmtV(V1()) + (movHits ? ' (' + movHits + ' hits, −' + (movDrift * 100).toFixed(1) + ' %)' : ''));
        ctx.note(note());
      }
      function note() {
        const rr = res[dev];
        if (dev === 'none') return 'With nothing to clamp it, the whole surge reaches the input.';
        if (dev === 'tvs') return rated('tvs', rr) ? 'The TVS clamps hard and fast, just above its breakdown voltage. Its weakness is energy: a small TVS is quickly overloaded by a low-impedance surge.' : 'The TVS would have to carry ' + K.fmtI(rr.peakI) + ', far beyond its rating: it fails short-circuit, and the line’s fuse must then blow.';
        if (dev === 'mov') return 'The varistor carries large currents, but its clamping voltage rises a long way above its 1 mA voltage. ' + (movDrift >= 0.1 ? '**After ' + movHits + ' surges its $V_{1mA}$ has drifted by more than 10 %: replace it.**' : 'Every big surge shifts its $V_{1mA}$ a little: press Fire surge several times at 4 kV, 2 Ω.');
        if (dev === 'gdt') return 'The gas tube is an open circuit until the gas ionizes, which takes time on a fast edge: it fired at about ' + K.fmtV(rr.vfire || 0) + '. Then the arc holds the line near 15 V. ' + (rr.follow ? 'Because the 24 V line can push more than the arc’s holding current, **the arc does not go out by itself**.' : 'Here the line cannot supply enough current to keep the arc going, so it goes out after the surge.');
        return 'Two stages: the TVS clamps the first fast edge through the 22 Ω resistor, then the gas tube fires and takes the bulk of the current. Signal and telecom lines are protected this way.';
      }
      ctx.onSettings(() => loop.redraw());
      compute();
      return api;
    },
  });
})();
