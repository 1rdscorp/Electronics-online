/* Power, protection and motors — thermal sims:
 *   thermal-circuit           the thermal circuit of a power device on a heat sink: a cross-section colored
 *                             by temperature, the θ ladder with its heat capacities, temperature levels and a
 *                             temperature–time chart (backward-Euler ladder, clock speeded up 60×)
 *   regulator-heatsink-bench  a 5 V linear regulator on a bench: input voltage, load current, heat sink,
 *                             interface material and ambient set its junction temperature; thermal shutdown
 */
(function () {
  'use strict';
  const D = EL.draw;
  const U = EL.util;
  const K = EL.powerKit;
  const SK = EL.semiKit;
  const CLOCK = 60; // simulated seconds per real second

  const SINKS = {
    none: { name: 'No heat sink', theta: null, C: 0, fins: 0, size: 0 },
    clip: { name: 'Clip-on fin', theta: 20, C: 6, fins: 3, size: 0.85, fh: 18 },
    small: { name: 'Small extrusion', theta: 8, C: 30, fins: 6, size: 1.35, fh: 30 },
    large: { name: 'Large finned sink', theta: 3, C: 120, fins: 10, size: 2.1, fh: 46 },
  };
  const TIMS = {
    dry: { name: 'Dry (metal to metal)', theta: 1.2 },
    grease: { name: 'Thermal grease', theta: 0.4 },
    mica: { name: 'Mica washer + grease', theta: 0.9 },
    pad: { name: 'Silicone pad', theta: 1.6 },
  };

  /** Side view of a TO-220 package on an optional heat sink, colored by temperature.
   *  o: {Tj, Tc, Ts, Ta, sink (SINKS entry), tim (id), fan, flows: {jc, cs, sa} watts, phase, Pmax} */
  function crossSection(g, r, T, o) {
    const cx = r.x + r.w / 2;
    const pw = Math.min(112, r.w * 0.34);
    const sk = o.sink;
    const yTab = r.y + r.h * (sk.fins ? 0.36 : 0.52);
    const bodyH = 46;
    // air around: a faint wash colored by ambient
    g.save();
    D.roundRect(g, r.x, r.y, r.w, r.h, 8);
    g.fillStyle = K.tempColor(o.Ta, T, T.dark ? 0.12 : 0.1);
    g.fill();
    g.restore();
    // leads
    for (let k = -1; k <= 1; k++) K.line(g, [[cx + k * pw * 0.28, yTab - bodyH], [cx + k * pw * 0.28, yTab - bodyH - 26]], T.metal, 4);
    // body (epoxy) tinted by case temperature
    g.save();
    D.roundRect(g, cx - pw / 2, yTab - bodyH, pw, bodyH, 4);
    g.fillStyle = T.dark ? '#2b2f36' : '#3a3f47';
    g.fill();
    D.roundRect(g, cx - pw / 2, yTab - bodyH, pw, bodyH, 4);
    g.fillStyle = K.tempColor(o.Tc, T, 0.35);
    g.fill();
    g.restore();
    // die, glowing with junction temperature
    const dw = pw * 0.36;
    g.save();
    g.shadowColor = K.tempColor(o.Tj, T, 0.9);
    g.shadowBlur = 8 + Math.min(18, Math.max(0, o.Tj - 40) / 6);
    g.fillStyle = K.tempColor(o.Tj, T);
    g.fillRect(cx - dw / 2, yTab - 12, dw, 9);
    g.restore();
    D.label(g, 'die', cx, yTab - 22, { align: 'center', size: 10.5, bold: true, color: '#f8fafc' });
    // metal tab
    g.save();
    g.fillStyle = K.mix(T.metal, K.tempColor(o.Tc, T), 0.55);
    g.fillRect(cx - pw / 2 - 6, yTab - 3, pw + 12, 8);
    g.restore();
    let yBot = yTab + 5;
    if (sk.fins) {
      // interface layer
      const timCol = { dry: T.metal, grease: '#9ca3af', mica: 'rgba(200,180,120,0.8)', pad: 'rgba(120,170,220,0.85)' }[o.tim];
      g.fillStyle = timCol;
      g.fillRect(cx - pw / 2 - 6, yTab + 5, pw + 12, o.tim === 'dry' ? 1.5 : 4);
      yBot = yTab + (o.tim === 'dry' ? 6.5 : 9);
      // heat sink: base and fins
      const sw = Math.min(r.w - 24, pw * sk.size + 20);
      const col = K.mix(T.metal, K.tempColor(o.Ts, T), 0.6);
      g.fillStyle = col;
      g.fillRect(cx - sw / 2, yBot, sw, 10);
      const fh = Math.min(sk.fh * 1.4, r.y + r.h - yBot - 44);
      const n = sk.fins;
      for (let k = 0; k < n; k++) {
        const fx = cx - sw / 2 + (k + 0.5) * (sw / n) - 2.5;
        g.fillRect(fx, yBot + 10, 5, fh);
      }
      // convection / fan arrows below the fins
      const ya = yBot + 10 + fh + 14;
      const nA = Math.max(3, Math.round(sw / 34));
      for (let k = 0; k < nA; k++) {
        const ax = cx - sw / 2 + ((k + 0.5) * sw) / nA;
        if (o.fan) {
          const off = ((o.phase * 30 + k * 13) % 40) - 20;
          D.arrow(g, ax - 14 + off * 0.3, ya, ax + 10 + off * 0.3, ya, { color: SK.rgba(T.accent, 0.7), width: 1.8, head: 6 });
        } else {
          const lift = (o.phase * 8 + k * 7) % 14;
          K.line(g, [[ax, ya + 8 - lift], [ax + 3, ya + 2 - lift], [ax - 3, ya - 4 - lift]], SK.rgba(T.muted, 0.6), 1.4);
        }
      }
      D.label(g, o.fan ? 'fan: forced air' : 'air (natural convection)', cx, Math.min(r.y + r.h - 10, ya + 20), { align: 'center', size: 10.5, color: T.muted });
      // heat-flow arrows (thickness ∝ watts)
      const wf = (w) => 1.2 + Math.min(6, (w / Math.max(1, o.Pmax)) * 6);
      const hx = cx + pw / 2 + 18;
      D.arrow(g, hx, yTab - 10, hx, yBot + 6, { color: T.bad, width: wf(o.flows.cs), head: 8 });
      D.label(g, o.flows.cs.toFixed(1) + ' W', hx + 8, yTab, { size: 10.5, mono: true, color: T.bad });
    } else {
      // no heat sink: the package loses heat straight to the air
      const nA = 4;
      for (let k = 0; k < nA; k++) {
        const ax = cx - pw / 2 + ((k + 0.5) * pw) / nA;
        const lift = (o.phase * 8 + k * 7) % 14;
        K.line(g, [[ax, yTab - bodyH - 30 - lift + 8], [ax + 3, yTab - bodyH - 36 - lift + 8], [ax - 3, yTab - bodyH - 42 - lift + 8]], SK.rgba(T.muted, 0.6), 1.4);
      }
      D.label(g, 'no heat sink: case to air only', cx, yBot + 30, { align: 'center', size: 10.5, color: T.muted });
    }
    // temperature tags
    const tag = (txt, x, y, col) => D.label(g, txt, x, y, { size: 11, bold: true, mono: true, color: col, bg: SK.rgba(T.simBg, 0.85), pad: 2 });
    tag('T_{J} ' + o.Tj.toFixed(0) + ' °C', r.x + 8, yTab - 20, o.Tj >= 115 ? K.tempColor(o.Tj, T) : T.ink); // ink while cool (the pale mid-scale colors are hard to read), orange to red when hot
    tag('T_{C} ' + o.Tc.toFixed(0) + ' °C', r.x + 8, yTab + 2, T.ink);
    if (sk.fins) tag('T_{S} ' + o.Ts.toFixed(0) + ' °C', r.x + 8, yBot + 22, T.ink);
    tag('T_{A} ' + o.Ta.toFixed(0) + ' °C', r.x + r.w - 8 - 74, r.y + 14, T.muted);
  }

  /** Thermal ladder (horizontal) with temperature columns beneath. nodes: [{name, T}], R: [{name, theta}]. */
  function ladder(g, r, T, o) {
    const nodes = o.nodes; // J, C, (S), A
    const n = nodes.length;
    const x0 = r.x + 56, x1 = r.x + r.w - 26;
    const xs = nodes.map((_, k) => x0 + ((x1 - x0) * k) / (n - 1));
    const y = r.y + 54;
    // heat source P
    const px = r.x + 22;
    g.save();
    g.strokeStyle = T.bad;
    g.lineWidth = 2.2;
    g.fillStyle = T.simBg;
    g.beginPath();
    g.arc(px, y + 26, 13, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
    D.arrow(g, px, y + 34, px, y + 17, { color: T.bad, width: 2, head: 6 });
    K.line(g, [[px, y + 13], [px, y], [xs[0], y]], T.bad, 2.2);
    K.line(g, [[px, y + 39], [px, y + 52]], T.muted, 1.6, [3, 3]);
    D.label(g, 'P = ' + o.P.toFixed(1) + ' W', px - 6, y - 14, { size: 11, bold: true, color: T.bad });
    for (let k = 0; k < n - 1; k++) {
      K.zig(g, xs[k], y, xs[k + 1], y, T.wire, { len: Math.min(46, (xs[k + 1] - xs[k]) * 0.6) });
      D.label(g, 'θ_{' + o.R[k].name + '}', (xs[k] + xs[k + 1]) / 2, y - 18, { align: 'center', size: 11.5, bold: true, color: T.ink });
      D.label(g, o.R[k].theta.toFixed(1), (xs[k] + xs[k + 1]) / 2, y + 18, { align: 'center', size: 10.5, mono: true, color: T.muted });
    }
    // capacitors (heat capacity) to the ambient reference
    const yRef = y + 52;
    K.line(g, [[px, yRef], [xs[n - 1], yRef]], T.muted, 1.4, [3, 3]);
    for (let k = 0; k < n - 1; k++) {
      if (!o.C[k]) continue;
      K.line(g, [[xs[k], y], [xs[k], y + 20]], T.wire, 2);
      K.line(g, [[xs[k] - 9, y + 20], [xs[k] + 9, y + 20]], T.wire, 2.6);
      K.line(g, [[xs[k] - 9, y + 27], [xs[k] + 9, y + 27]], T.wire, 2.6);
      K.line(g, [[xs[k], y + 27], [xs[k], yRef]], T.wire, 2);
    }
    // ambient source
    K.line(g, [[xs[n - 1], y], [xs[n - 1], yRef]], T.wire, 2);
    nodes.forEach((nd, k) => {
      D.dot(g, xs[k], y, 4, T.wire);
      D.label(g, nd.name, xs[k], y - 32, { align: 'center', size: 11, bold: true, color: T.muted });
    });
    D.label(g, 'heat capacities to ambient', px + 4, yRef + 11, { size: 10, color: T.muted });
    // temperature columns
    const top = yRef + 30, bot = r.y + r.h - 22;
    const tMax = o.scaleMax;
    const Y = (t) => bot - ((t - 0) / tMax) * (bot - top);
    K.line(g, [[x0 - 30, bot], [x1 + 14, bot]], T.muted, 1.2);
    if (o.limit != null) {
      K.line(g, [[x0 - 30, Y(o.limit)], [x1 + 14, Y(o.limit)]], T.bad, 1.3, [5, 4]);
      D.label(g, 'T_{J(max)} ' + o.limit + ' °C', x1 + 14, Y(o.limit) - 9, { align: 'right', size: 10.5, bold: true, color: T.bad, bg: SK.rgba(T.panel, 0.85) });
    }
    const cw = Math.min(30, (x1 - x0) / (n - 1) * 0.45);
    nodes.forEach((nd, k) => {
      const t = Math.min(tMax, nd.T);
      g.save();
      D.roundRect(g, xs[k] - cw / 2, Y(t), cw, bot - Y(t), 4);
      g.fillStyle = K.tempColor(nd.T, T, 0.9);
      g.fill();
      g.restore();
      if (o.final) {
        const tf = Math.min(tMax, o.final[k]);
        K.line(g, [[xs[k] - cw / 2 - 4, Y(tf)], [xs[k] + cw / 2 + 4, Y(tf)]], T.ink, 1.6, [2, 2]);
      }
      D.label(g, nd.T.toFixed(0) + ' °C', xs[k], Math.max(top + 6, Y(t) - 9), { align: 'center', size: 10.5, mono: true, bold: true, color: T.ink });
    });
    for (let k = 0; k < n - 1; k++) {
      const dT = nodes[k].T - nodes[k + 1].T;
      if (Math.abs(dT) < 1) continue;
      const xm = (xs[k] + xs[k + 1]) / 2;
      D.label(g, 'Δ' + dT.toFixed(0), xm, Y(Math.min(tMax, (nodes[k].T + nodes[k + 1].T) / 2)), { align: 'center', size: 10, color: T.muted });
    }
  }

  /** Temperature–time chart; hist: [[tSim, Tj, Tc, Ts]]. */
  function tChart(g, r, T, hist, tNow, o) {
    K.panel(g, r, T, o.title);
    const span = o.span;
    const t0 = Math.max(0, tNow - span);
    const pr = { x: r.x + 44, y: r.y + 42, w: r.w - 58, h: r.h - 70 };
    const yMax = o.yMax;
    const m = D.axes(g, pr, { x: [t0, t0 + span], y: [0, yMax], ticksX: 5, ticksY: 4, fmtX: (t) => (t / 60).toFixed(t0 + span <= 600 ? 1 : 0), fmtY: (v) => v.toFixed(0), xLabel: 'time (min)', yLabel: '°C' });
    if (o.limit) {
      K.line(g, [[pr.x, m.Y(o.limit)], [pr.x + pr.w, m.Y(o.limit)]], T.bad, 1.2, [5, 4]);
    }
    const cols = [T.trace1, T.trace2, T.trace3];
    const names = ['T_{J}', 'T_{C}', 'T_{S}'];
    for (let k = 0; k < 3; k++) {
      if (o.skip && o.skip[k]) continue;
      const pts = hist.filter((h) => h[0] >= t0).map((h) => [h[0], Math.min(yMax, h[k + 1])]);
      if (pts.length > 1) D.plot(g, m, pts, { color: cols[k], width: 2 });
      D.label(g, names[k], pr.x + 8 + k * 40, pr.y + 8, { size: 11, bold: true, color: cols[k], bg: SK.rgba(T.panel, 0.8) });
    }
  }

  /* ================================================================== thermal circuit */
  EL.sim('thermal-circuit', {
    title: 'The thermal circuit of a power device',
    kind: 'animation',
    category: 'analog',
    subcategory: 'practical',
    description: 'Heat made in a power transistor’s die flows through the case, the interface material and the heat sink into the air. The cross-section is colored by temperature, the ladder shows the thermal resistances and heat capacities as an electrical-style circuit, the columns show each temperature as a level, and the chart shows the junction warming up with the clock running 60 times faster than real time.',
    howto:
      '* Set the **power** and watch the temperatures climb. The dashed marks on the columns are where each one will finally settle: $T = T_A + P \\times$ (the thermal resistances below it).\n' +
      '* Each **step** between columns is $P \\times \\theta$: a big thermal resistance makes a big step.\n' +
      '* Change the **heat sink**: a bigger sink has a smaller $\\theta_{SA}$ (a lower final temperature) and more metal to warm up (it takes longer to get there).\n' +
      '* Try the **interface** choices: a dry joint or a thick pad adds several degrees at high power. Switch on the **fan** to lower $\\theta_{SA}$.\n' +
      '* Raise the **ambient** temperature: every temperature moves up by the same amount.',
    defaults: { P: 15, Ta: 25, sink: 'small', tim: 'grease', fan: false },
    create(root, params, ctx) {
      const TJC = 1.5, TCA = 60, CJ = 0.1, CC = 1.5, TJMAX = 150;
      let P = U.clamp(Number(params.P == null ? 15 : params.P), 0, 40);
      let Ta = U.clamp(Number(params.Ta == null ? 25 : params.Ta), 0, 50);
      let sink = SINKS[params.sink] ? params.sink : 'small';
      let tim = TIMS[params.tim] ? params.tim : 'grease';
      let fan = !!params.fan;
      let temps, tSim = 0, hist = [], phase = 0;
      const c = ctx.canvas({ height: (w) => (w >= 700 ? 470 : 900) });
      const g = c.g;
      const api = { state: () => state(), set: (p) => set(p), destroy() {} };

      function net() {
        const sk = SINKS[sink];
        if (!sk.fins) return { R: [TJC, TCA * (fan ? 0.7 : 1)], C: [CJ, CC], names: ['JC', 'CA'] };
        return { R: [TJC, TIMS[tim].theta, sk.theta * (fan ? 0.5 : 1)], C: [CJ, CC, sk.C], names: ['JC', 'CS', 'SA'] };
      }
      function reset() {
        const n = net();
        temps = n.C.map(() => Ta);
        tSim = 0;
        hist = [[0, Ta, Ta, Ta]];
      }
      function final() {
        const n = net();
        return K.ladderSteady(n.R, P, Ta);
      }
      function state() {
        const n = net();
        const f = final();
        const sk = SINKS[sink];
        const thetaJA = n.R.reduce((a, b) => a + b, 0);
        const tau = sk.fins ? sk.C * (n.R[2]) + CC * (n.R[1] + n.R[2]) : CC * n.R[1];
        return {
          P, Ta, sink, tim, fan, thetaJC: TJC, thetaCS: sk.fins ? n.R[1] : null, thetaSA: sk.fins ? n.R[2] : null, thetaJA,
          TjSS: f[0], TcSS: f[1], TsSS: sk.fins ? f[2] : null, Tj: temps[0], Tc: temps[1], Ts: sk.fins ? temps[2] : null,
          t: tSim, tau, ok: f[0] <= TJMAX, TjMax: TJMAX,
        };
      }
      const gH = ctx.group('Heat');
      const slP = ctx.slider({ label: 'Power $P$', group: gH, min: 0, max: 40, step: 0.5, value: P, unit: 'W', fmt: (v) => v.toFixed(1) + ' W', onInput: (v) => { P = v; ctx.emit(state()); loop.redraw(); } });
      const slA = ctx.slider({ label: 'Ambient $T_A$', group: gH, min: 0, max: 50, step: 1, value: Ta, fmt: (v) => v.toFixed(0) + ' °C', onInput: (v) => { Ta = v; ctx.emit(state()); loop.redraw(); } });
      const gS = ctx.group('Cooling');
      const selS = ctx.select({ label: 'Heat sink', group: gS, value: sink, options: Object.keys(SINKS).map((k) => [k, SINKS[k].name + (SINKS[k].theta ? ' (' + SINKS[k].theta + ' °C/W)' : '')]), onChange: (v) => { sink = v; restartTemps(); } });
      const selT = ctx.select({ label: 'Interface', group: gS, value: tim, options: Object.keys(TIMS).map((k) => [k, TIMS[k].name + ' (' + TIMS[k].theta + ' °C/W)']), onChange: (v) => { tim = v; ctx.emit(state()); loop.redraw(); } });
      const tgF = ctx.toggle({ label: 'Fan', group: gS, value: fan, onChange: (v) => { fan = v; ctx.emit(state()); loop.redraw(); } });
      const roJ = ctx.readout('$T_J$ now', { color: 'var(--c-trace1)' });
      const roF = ctx.readout('$T_J$ will settle at');
      const roR = ctx.readout('$\\theta_{JA}$ total');
      const roTau = ctx.readout('Time to settle (≈ 5τ)');
      const roT = ctx.readout('Clock (×60)');

      function restartTemps() {
        // a different sink has a different number of nodes: keep the temperatures we can
        const old = temps || [];
        const n = net();
        temps = n.C.map((_, k) => (old[k] != null ? old[k] : old[old.length - 1] != null ? old[old.length - 1] : Ta));
        selT.style.display = SINKS[sink].fins ? '' : 'none';
        ctx.emit(state());
        loop.redraw();
      }
      function set(p) {
        if (!p) return;
        if (p.P != null) { P = U.clamp(Number(p.P), 0, 40); slP.set(P); }
        if (p.Ta != null) { Ta = U.clamp(Number(p.Ta), 0, 50); slA.set(Ta); }
        if (p.tim && TIMS[p.tim]) { tim = p.tim; selT.input.value = tim; }
        if (p.fan != null) { fan = !!p.fan; tgF.input.checked = fan; }
        if (p.sink && SINKS[p.sink]) { sink = p.sink; selS.input.value = sink; restartTemps(); }
        if (p.settle) {
          temps = final();
          hist.push([tSim, temps[0], temps[1], temps[2] != null ? temps[2] : temps[1]]);
        }
        if (p.reset) reset();
        ctx.emit(state());
        loop.redraw();
      }

      function advance(dtSim) {
        const n = net();
        const steps = Math.max(1, Math.ceil(dtSim / 0.4));
        const h = dtSim / steps;
        for (let k = 0; k < steps; k++) temps = K.ladderStep(temps, n.C, n.R, P, Ta, h);
        tSim += dtSim;
        const last = hist[hist.length - 1];
        if (tSim - last[0] >= 2) {
          hist.push([tSim, temps[0], temps[1], temps[2] != null ? temps[2] : temps[1]]);
          if (hist.length > 2000) hist.splice(0, hist.length - 2000);
        }
      }

      function layout(W, H) {
        if (W >= 700) {
          const a = Math.min(330, W * 0.36);
          return { xs: { x: 6, y: 6, w: a, h: 290 }, lad: { x: a + 14, y: 6, w: W - a - 20, h: 290 }, ch: { x: 6, y: 304, w: W - 12, h: H - 310 } };
        }
        return { xs: { x: 6, y: 6, w: W - 12, h: 300 }, lad: { x: 6, y: 314, w: W - 12, h: 320 }, ch: { x: 6, y: 642, w: W - 12, h: H - 648 } };
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          advance(dt * CLOCK);
          phase += dt;
          if (Math.floor(tSim / 4) !== Math.floor((tSim - dt * CLOCK) / 4)) ctx.emit(state());
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => reset() });

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout(c.W, c.H);
        const n = net();
        const sk = SINKS[sink];
        const f = final();
        const Tj = temps[0], Tc = temps[1], Ts = sk.fins ? temps[2] : Tc;
        const flows = { jc: (Tj - Tc) / n.R[0], cs: sk.fins ? (Tc - Ts) / n.R[1] : 0, sa: sk.fins ? (Ts - Ta) / n.R[2] : (Tc - Ta) / n.R[1] };
        K.panel(g, L.xs, T, 'Cross-section: ' + sk.name + (fan && sk.fins ? ' + fan' : ''));
        crossSection(g, { x: L.xs.x + 4, y: L.xs.y + 24, w: L.xs.w - 8, h: L.xs.h - 28 }, T, { Tj, Tc, Ts, Ta, sink: sk, tim, fan, flows, phase, Pmax: 40 });
        K.panel(g, L.lad, T, 'Thermal circuit and temperature levels');
        const nodes = sk.fins ? [{ name: 'J', T: Tj }, { name: 'C', T: Tc }, { name: 'S', T: Ts }, { name: 'A', T: Ta }] : [{ name: 'J', T: Tj }, { name: 'C', T: Tc }, { name: 'A', T: Ta }];
        const fin = sk.fins ? [f[0], f[1], f[2], Ta] : [f[0], f[1], Ta];
        const scaleMax = Math.max(160, Math.ceil(Math.max(f[0], Tj) / 50) * 50);
        ladder(g, { x: L.lad.x, y: L.lad.y + 16, w: L.lad.w, h: L.lad.h - 16 }, T, {
          nodes, R: n.R.map((th, k) => ({ name: n.names[k], theta: th })), C: n.C, P, final: fin, scaleMax, limit: TJMAX,
        });
        tChart(g, L.ch, T, hist, tSim, { title: 'Temperatures against time', span: tSim < 1200 ? 1200 : 1800, yMax: scaleMax, limit: TJMAX, skip: [false, false, !sk.fins] });
        roJ.set(Tj.toFixed(1) + ' °C');
        roF.set(f[0].toFixed(0) + ' °C' + (f[0] > TJMAX ? ' ✗' : ''));
        const st = state();
        roR.set(st.thetaJA.toFixed(1) + ' °C/W');
        roTau.set(((5 * st.tau) / 60).toFixed(1) + ' min');
        roT.set(Math.floor(tSim / 60) + ' min ' + String(Math.floor(tSim % 60)).padStart(2, '0') + ' s');
        ctx.note(f[0] > TJMAX ? '**Too hot**: the junction would settle at ' + f[0].toFixed(0) + ' °C, above its ' + TJMAX + ' °C limit. Use a bigger heat sink, a better interface, a fan, or less power.' : '');
      }
      ctx.onSettings(() => loop.redraw());
      reset();
      selT.style.display = SINKS[sink].fins ? '' : 'none';
      ctx.emit(state());
      return api;
    },
  });

  /* ================================================================== regulator heat-sink bench */
  const RSINKS = {
    none: { name: 'None', theta: null, C: 0, fins: 0 },
    s25: { name: 'Clip-on, 25 °C/W', theta: 25, C: 5, fins: 3, size: 0.8, fh: 16 },
    s12: { name: 'Small, 12 °C/W', theta: 12, C: 14, fins: 5, size: 1.1, fh: 24 },
    s6: { name: 'Medium, 6 °C/W', theta: 6, C: 36, fins: 7, size: 1.55, fh: 34 },
    s3: { name: 'Large, 3 °C/W', theta: 3, C: 110, fins: 10, size: 2.1, fh: 46 },
  };
  const RTIMS = { dry: { name: 'Dry joint, 1.2 °C/W', theta: 1.2 }, grease: { name: 'Grease, 0.5 °C/W', theta: 0.5 }, pad: { name: 'Silicone pad, 1.5 °C/W', theta: 1.5 } };

  EL.sim('regulator-heatsink-bench', {
    title: 'Linear regulator heat-sink bench',
    kind: 'bench',
    category: 'analog',
    subcategory: 'practical',
    description: 'A 5 V three-terminal linear regulator in a TO-220 package feeds an adjustable load. Its dissipation, the input-to-output voltage drop times the load current plus a little quiescent power, flows through the junction-to-case resistance, the interface and the heat sink into the air. Choose the heat sink and the interface so that the junction stays below 125 °C; push too hard and the regulator protects itself with thermal shutdown.',
    howto:
      '* Set the **input voltage** and the **load current**: the regulator dissipates $P = (V_{in} - 5\\text{ V})\\,I_L + V_{in} I_Q$.\n' +
      '* **Steady $T_J$** is where the junction will settle: $T_J = T_A + P(\\theta_{JC} + \\theta_{CS} + \\theta_{SA})$. Keep it at or below **125 °C**.\n' +
      '* The junction temperature follows in real time, with the clock running 60× fast. Without enough heat sink it reaches about 160 °C and the regulator’s **thermal shutdown** switches the output off until it cools: the output pulses on and off.\n' +
      '* Below about 7 V in, the regulator **drops out**: the output falls below 5 V.',
    defaults: { Vin: 12, I: 1, sink: 'none', tim: 'grease', Ta: 25 },
    create(root, params, ctx) {
      const VOUT = 5, VDROP = 2, IQ = 0.005, TJC = 5, TCA = 55, CC = 2, TLIM = 125, TOFF = 160, TON = 140;
      let Vin = U.clamp(Number(params.Vin == null ? 12 : params.Vin), 5, 20);
      let I = U.clamp(Number(params.I == null ? 1 : params.I), 0.05, 1.5);
      let sink = RSINKS[params.sink] ? params.sink : 'none';
      let tim = RTIMS[params.tim] ? params.tim : 'grease';
      let Ta = U.clamp(Number(params.Ta == null ? 25 : params.Ta), 0, 60);
      let temps, tSim = 0, hist = [], phase = 0, shut = false;
      const c = ctx.canvas({ height: (w) => (w >= 700 ? 450 : 880) });
      const g = c.g;
      const api = { state: () => state(), set: (p) => set(p), destroy() {} };

      const RL = () => VOUT / I;
      const vOutOn = () => Math.max(0, Math.min(VOUT, Vin - VDROP));
      function op(on) {
        const vo = on ? vOutOn() : 0;
        const il = vo / RL();
        const iq = Vin > 1 ? IQ : 0;
        return { vo, il, iq, P: Math.max(0, (Vin - vo) * il) + Vin * iq };
      }
      function net() {
        const sk = RSINKS[sink];
        if (!sk.fins) return { R: [TJC, TCA], C: [0.05, CC] };
        return { R: [TJC, RTIMS[tim].theta, sk.theta], C: [0.05, CC, sk.C] };
      }
      function reset() {
        temps = net().C.map(() => Ta);
        tSim = 0;
        shut = false;
        hist = [[0, Ta, Ta, Ta]];
      }
      function state() {
        const n = net();
        const on = op(true);
        const live = op(!shut);
        const f = K.ladderSteady(n.R, on.P, Ta);
        const thCS = RSINKS[sink].fins ? RTIMS[tim].theta : 0;
        const thetaMax = (TLIM - Ta) / Math.max(1e-6, on.P) - TJC - (RSINKS[sink].fins ? thCS : RTIMS.grease.theta);
        return {
          Vin, Vout: live.vo, I, Iout: live.il, RL: RL(), P: on.P, Plive: live.P, Ta, sink, thetaSA: RSINKS[sink].theta, tim, thetaCS: RSINKS[sink].fins ? thCS : null,
          thetaJC: TJC, thetaJA: n.R.reduce((a, b) => a + b, 0), TjSS: f[0], Tj: temps[0], Tc: temps[1], Ts: RSINKS[sink].fins ? temps[2] : null,
          ok: f[0] <= TLIM, shutdown: shut, dropout: Vin - VDROP < VOUT, thetaMax, TjLimit: TLIM, t: tSim,
        };
      }
      const gE = ctx.group('Electrical');
      const slV = ctx.slider({ label: '$V_{in}$', group: gE, min: 5, max: 20, step: 0.5, value: Vin, fmt: (v) => v.toFixed(1) + ' V', onInput: (v) => { Vin = v; ctx.emit(state()); loop.redraw(); } });
      const slI = ctx.slider({ label: 'Load current', group: gE, min: 0.05, max: 1.5, step: 0.05, value: I, fmt: (v) => v.toFixed(2) + ' A', onInput: (v) => { I = v; ctx.emit(state()); loop.redraw(); } });
      const gT = ctx.group('Thermal');
      const selS = ctx.select({ label: 'Heat sink', group: gT, value: sink, options: Object.keys(RSINKS).map((k) => [k, RSINKS[k].name]), onChange: (v) => { sink = v; resink(); } });
      const selT = ctx.select({ label: 'Interface', group: gT, value: tim, options: Object.keys(RTIMS).map((k) => [k, RTIMS[k].name]), onChange: (v) => { tim = v; ctx.emit(state()); loop.redraw(); } });
      const slA = ctx.slider({ label: 'Ambient', group: gT, min: 0, max: 60, step: 1, value: Ta, fmt: (v) => v.toFixed(0) + ' °C', onInput: (v) => { Ta = v; ctx.emit(state()); loop.redraw(); } });
      const roP = ctx.readout('Dissipation $P$', { color: 'var(--c-bad)' });
      const roSS = ctx.readout('Steady $T_J$');
      const roJ = ctx.readout('$T_J$ now', { color: 'var(--c-trace1)' });
      const roM = ctx.readout('Largest $\\theta_{SA}$ allowed');
      function resink() {
        const old = temps;
        temps = net().C.map((_, k) => (old[k] != null ? old[k] : old[old.length - 1]));
        selT.style.display = RSINKS[sink].fins ? '' : 'none';
        ctx.emit(state());
        loop.redraw();
      }
      function set(p) {
        if (!p) return;
        if (p.Vin != null) { Vin = U.clamp(Number(p.Vin), 5, 20); slV.set(Vin); }
        if (p.I != null) { I = U.clamp(Number(p.I), 0.05, 1.5); slI.set(I); }
        if (p.Ta != null) { Ta = U.clamp(Number(p.Ta), 0, 60); slA.set(Ta); }
        if (p.tim && RTIMS[p.tim]) { tim = p.tim; selT.input.value = tim; }
        if (p.sink && RSINKS[p.sink]) { sink = p.sink; selS.input.value = sink; resink(); }
        if (p.reset) reset();
        ctx.emit(state());
        loop.redraw();
      }

      function advance(dtSim) {
        const n = net();
        const steps = Math.max(1, Math.ceil(dtSim / 0.3));
        const h = dtSim / steps;
        for (let k = 0; k < steps; k++) {
          const P = op(!shut).P;
          temps = K.ladderStep(temps, n.C, n.R, P, Ta, h);
          if (!shut && temps[0] >= TOFF) shut = true;
          else if (shut && temps[0] <= TON) shut = false;
        }
        tSim += dtSim;
        const last = hist[hist.length - 1];
        if (tSim - last[0] >= 2) {
          hist.push([tSim, temps[0], temps[1], temps[2] != null ? temps[2] : temps[1]]);
          if (hist.length > 2000) hist.splice(0, hist.length - 2000);
        }
      }

      function layout(W, H) {
        if (W >= 700) {
          const a = Math.min(430, W * 0.5);
          return { circ: { x: 4, y: 6, w: a, h: 236 }, xs: { x: a + 10, y: 6, w: W - a - 16, h: 236 }, ch: { x: 6, y: 250, w: W - 12, h: H - 256 } };
        }
        return { circ: { x: 4, y: 6, w: W - 8, h: 250 }, xs: { x: 6, y: 262, w: W - 12, h: 280 }, ch: { x: 6, y: 552, w: W - 12, h: H - 558 } };
      }

      function drawCircuit(T, r) {
        const live = op(!shut);
        const yT = r.y + 54, yB = r.y + r.h - 36;
        const xS = SK.supplyBox(g, r.x + 4, yT, yB, 78, T, 'SUPPLY', Vin.toFixed(1) + ' V');
        D.meterPin(g, xS, yT, { i: live.il + live.iq, v: Vin });
        D.meterPin(g, xS, yB, { i: -(live.il + live.iq), v: 0 });
        const xR = xS + Math.max(90, (r.w - 78) * 0.38);
        const rw = 74, rh = 46;
        const xIn = xR - rw / 2, xOut = xR + rw / 2;
        const xCi = xS + 34, xCo = xOut + Math.max(30, (r.w - (xOut - r.x)) * 0.22), xL = r.x + r.w - 58;
        D.wire(g, [[xS, yT], [xIn, yT]], { v: Vin });
        D.wire(g, [[xCi, yT], [xCi, yT + 26]], { v: Vin });
        D.capacitor(g, xCi, yT + 26, xCi, yB - 30, { gap: 8, plate: 11, v: Vin, i: 0 });
        D.wire(g, [[xCi, yB - 30], [xCi, yB]], { v: 0 });
        D.label(g, '0.33 µF', xCi + 14, (yT + yB) / 2, { size: 10.5, mono: true, color: T.muted });
        // regulator block
        const hot = temps[0] > TLIM;
        g.save();
        D.roundRect(g, xIn, yT - rh / 2, rw, rh, 6);
        g.fillStyle = K.mix(T.panel, K.tempColor(temps[0], T), 0.35);
        g.fill();
        g.strokeStyle = shut ? T.bad : T.wire;
        g.lineWidth = 2.2;
        g.stroke();
        g.restore();
        D.label(g, '5 V REG', xR, yT - 4, { align: 'center', size: 12, bold: true, color: T.ink });
        D.label(g, 'IN', xIn + 6, yT + 12, { size: 9.5, bold: true, color: T.muted });
        D.label(g, 'OUT', xOut - 6, yT + 12, { align: 'right', size: 9.5, bold: true, color: T.muted });
        D.meterPin(g, xIn, yT, { i: -(live.il + live.iq), v: Vin });
        D.meterPin(g, xOut, yT, { i: live.il, v: live.vo });
        D.meterPin(g, xR, yT + rh / 2, { i: live.iq, v: 0 });
        D.wire(g, [[xR, yT + rh / 2], [xR, yB]], { v: 0 });
        D.label(g, 'GND', xR + 6, yT + rh / 2 + 10, { size: 9.5, bold: true, color: T.muted });
        D.wire(g, [[xOut, yT], [xL, yT]], { v: live.vo });
        D.wire(g, [[xCo, yT], [xCo, yT + 26]], { v: live.vo });
        D.capacitor(g, xCo, yT + 26, xCo, yB - 30, { gap: 8, plate: 11, v: live.vo, i: 0 });
        D.wire(g, [[xCo, yB - 30], [xCo, yB]], { v: 0 });
        D.label(g, '0.1 µF', xCo + 14, (yT + yB) / 2, { size: 10.5, mono: true, color: T.muted });
        D.wire(g, [[xL, yT], [xL, yT + 20]], { v: live.vo });
        D.resistor(g, xL, yT + 20, xL, yB - 20, { len: 50, ohms: RL(), v: live.vo, i: live.il });
        D.arrow(g, xL - 16, yB - 30, xL + 14, yT + 34, { color: T.accent, width: 1.6, head: 7 });
        D.label(g, 'load', xL + 14, yT + 12, { size: 10.5, bold: true, color: T.muted });
        D.label(g, U.ohm(RL()), xL + 14, yB - 30, { size: 10.5, mono: true, color: T.muted });
        D.wire(g, [[xL, yB - 20], [xL, yB], [xS, yB]], { v: 0 });
        D.ground(g, xR, yB + 12);
        D.wire(g, [[xR, yB], [xR, yB + 4]], { v: 0 });
        if (live.il > 1e-4) {
          D.flow(g, [[xS, yT], [xIn, yT]], phase * 40, { spacing: 24 });
          D.flow(g, [[xOut, yT], [xL, yT], [xL, yB], [xS, yB]], phase * 40, { spacing: 24 });
        }
        const msg = shut ? 'THERMAL SHUTDOWN: output off' : Vin - VDROP < VOUT ? 'dropout: input too low' : hot ? 'junction above 125 °C' : '';
        if (msg) D.label(g, msg, xR, yT - rh / 2 - 14, { align: 'center', size: 11, bold: true, color: T.bad, bg: SK.rgba(T.bad, 0.14) });
        D.label(g, 'V_{out} = ' + live.vo.toFixed(2) + ' V', xOut + 8, yT - 16, { size: 11, mono: true, bold: true, color: T.accent });
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          const was = shut;
          advance(dt * CLOCK);
          phase += dt;
          if (was !== shut || Math.floor(tSim / 4) !== Math.floor((tSim - dt * CLOCK) / 4)) ctx.emit(state());
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => reset() });

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout(c.W, c.H);
        K.panel(g, L.circ, T, 'Circuit');
        drawCircuit(T, L.circ);
        const sk = RSINKS[sink];
        const n = net();
        const Tj = temps[0], Tc = temps[1], Ts = sk.fins ? temps[2] : Tc;
        K.panel(g, L.xs, T, 'Regulator (TO-220), heat sink: ' + sk.name);
        const live = op(!shut);
        crossSection(g, { x: L.xs.x + 4, y: L.xs.y + 22, w: L.xs.w - 8, h: L.xs.h - 26 }, T, {
          Tj, Tc, Ts, Ta, sink: sk.fins ? Object.assign({ name: sk.name }, sk) : SINKS.none, tim, fan: false,
          flows: { jc: (Tj - Tc) / n.R[0], cs: sk.fins ? (Tc - Ts) / n.R[1] : 0, sa: 0 }, phase, Pmax: 20,
        });
        const st = state();
        const yMax = Math.max(180, Math.ceil(Math.max(Tj, Math.min(st.TjSS, 400)) / 50) * 50);
        tChart(g, L.ch, T, hist, tSim, { title: 'Temperatures against time (clock ×60)', span: 900, yMax, limit: TLIM, skip: [false, false, !sk.fins] });
        roP.set(st.P.toFixed(2) + ' W');
        roSS.set(st.TjSS.toFixed(0) + ' °C' + (st.ok ? ' ✓' : ' ✗'));
        roJ.set(Tj.toFixed(0) + ' °C' + (shut ? ' (shut down)' : ''));
        roM.set(st.thetaMax > 0 ? st.thetaMax.toFixed(1) + ' °C/W' : 'none will do');
        ctx.note(live.P > 0 && !shut ? '' : shut ? 'The regulator has switched itself off to protect the die. It will switch back on at about ' + TON + ' °C, and keep cycling until you cool it better or ask less of it.' : '');
      }
      ctx.onSettings(() => loop.redraw());
      reset();
      selT.style.display = RSINKS[sink].fins ? '' : 'none';
      ctx.emit(state());
      return api;
    },
  });
})();
