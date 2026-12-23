/* More semiconductor devices — diode sims:
 *   zener-regulator   bench: supply → RS → Zener ∥ load, meters, line/load graphs, dropout and power rating
 *   led-inside        animation: electrons and holes recombining in an LED junction, photons, band gap and color
 */

/* ======================================================================
 * zener-regulator
 * ==================================================================== */
EL.sim('zener-regulator', {
  title: 'Zener regulator bench',
  kind: 'bench',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'An adjustable supply feeds a Zener diode and a load through a series resistor. Meters show the output voltage and how the current divides between Zener and load; graphs show line and load regulation, and what happens when the load is too heavy.',
  howto:
    '* Raise the input $V_{in}$ from zero. Below $V_Z$ the Zener is not conducting and the output simply follows the divider $R_S$–$R_L$. Once the Zener breaks down, the output stays close to $V_Z$.\n' +
    '* The series resistor carries $I_S = (V_{in} - V_{out})/R_S$. That current **divides**: whatever the load does not take flows through the Zener ($I_Z = I_S - I_L$). The bar under the graph shows the split.\n' +
    '* **Line regulation:** change $V_{in}$ and see how little $V_{out}$ moves (graph *Line*). **Load regulation:** switch the load off and on, or lower $R_L$, and watch $V_{out}$ (graph *Load*).\n' +
    '* Make $R_L$ small: the load takes all of $I_S$, the Zener current falls to zero and the regulator **drops out** — $V_{out}$ collapses. Make $R_S$ small with no load: the Zener current and power soar past the 0.5 W rating.\n\n' +
    'The Zeners are modeled as 0.5 W parts with a test current of 20 mA and a dynamic resistance of a few ohms.',
  defaults: { Vin: 12, RS: 220, Vz: 5.1, RL: 1000, load: true, graph: 'line' },
  create(root, params, ctx) {
    const K = EL.dev2Kit;
    const SK = EL.semiKit;
    const D = EL.draw;
    const U = EL.util;
    const c = ctx.canvas({ height: (w) => (w >= 720 ? 440 : Math.max(600, Math.min(720, w * 1.62))) });
    const g = c.g;
    const RLS = [47, 56, 68, 82, 100, 120, 150, 180, 220, 270, 330, 390, 470, 560, 680, 820, 1000, 1200, 1500, 1800, 2200, 2700, 3300, 3900, 4700, 5600, 6800, 8200, 10000];
    const RSS = [100, 150, 220, 330, 470, 680, 1000];
    const nearestIdx = (arr, v) => arr.reduce((b, x, i) => (Math.abs(Math.log(x / v)) < Math.abs(Math.log(arr[b] / v)) ? i : b), 0);
    let Vin = params.Vin == null ? 12 : params.Vin;
    let RS = params.RS || 220;
    let Vz = params.Vz || 5.1;
    let RL = RLS[nearestIdx(RLS, params.RL || 1000)];
    let load = params.load !== false;
    let graph = params.graph === 'load' ? 'load' : 'line';
    const zOf = (v) => {
      const z = K.ZENERS.find((x) => x.v === v) || K.ZENERS[2];
      return K.zener(z.v, { rz: z.rz, Izt: 0.02, Pmax: 0.5, Izk: 0.001 });
    };
    let Z = zOf(Vz);

    /** Node voltage for input vin, series rs and load resistance rl (Infinity = none). */
    function solve(vin, rs, rl) {
      if (vin <= 0) return { Vout: 0, IS: 0, IZ: 0, IL: 0 };
      let lo = 0, hi = vin;
      for (let k = 0; k < 60; k++) {
        const v = (lo + hi) / 2;
        const f = (vin - v) / rs - Z.I(v) - (isFinite(rl) ? v / rl : 0);
        if (f > 0) lo = v;
        else hi = v;
      }
      const v = (lo + hi) / 2;
      const IZ = Z.I(v);
      const IL = isFinite(rl) ? v / rl : 0;
      return { Vout: v, IS: IZ + IL, IZ, IL };
    }
    let op;
    let status = 'ok';
    function update() {
      op = solve(Vin, RS, load ? RL : Infinity);
      op.PZ = op.Vout * op.IZ;
      status = op.IZ < Z.Izk ? 'dropout' : op.PZ > Z.Pmax ? 'hot' : 'ok';
      ctx.emit(state());
    }
    const state = () => ({
      Vin, RS, Vz, RL, load, graph,
      Vout: op.Vout, IS: op.IS, IZ: op.IZ, IL: op.IL, PZ: op.PZ,
      regulating: status !== 'dropout', status, Pmax: Z.Pmax,
    });

    // ------------------------------------------------------------- curves
    let curveKey = '';
    let curve = [];
    function buildCurve() {
      const key = [graph, Vin, RS, Vz, RL, load].join('|');
      if (key === curveKey) return;
      curveKey = key;
      curve = [];
      if (graph === 'line') {
        for (let k = 0; k <= 100; k++) {
          const v = (k / 100) * 20;
          curve.push([v, solve(v, RS, load ? RL : Infinity).Vout]);
        }
      } else {
        for (let k = 0; k <= 120; k++) {
          const rl = 10 * Math.pow(10, 4 * (1 - k / 120)); // 100 kΩ → 10 Ω
          const s = solve(Vin, RS, rl);
          curve.push([s.IL, s.Vout]);
        }
        curve.unshift([0, solve(Vin, RS, Infinity).Vout]);
      }
    }

    // ------------------------------------------------------------ drawing
    const ph = { s: 0, z: 0, l: 0 };
    const sp = (I) => (I < 2e-5 ? 0 : 15 + 24 * Math.log10(1 + I / 1e-4));

    function drawCircuit(T, r) {
      const wide = r.w > 470;
      const yT = r.y + 30;
      const yB = r.y + r.h - 12;
      const bw = wide ? 74 : 62;
      const yS = yT + 20 + Math.min(120, (yB - yT) * 0.5);
      const xs = SK.supplyBox(g, r.x + 2, yT + 20, yS, bw, T, 'V_{in}', Vin.toFixed(1) + ' V');
      const xN = r.x + r.w * (wide ? 0.52 : 0.5);
      const xL = r.x + r.w * (wide ? 0.72 : 0.71);
      const xV = r.x + r.w - (wide ? 30 : 22);
      const xm = xs + (xN - xs) * 0.2;
      const rs0 = xs + (xN - xs) * 0.4, rs1 = xN - 14;
      // top rail: supply + → I_S meter → RS → node
      // node voltages to ground for the multimeter; the meter faces painted here are recorded with D.meterFace
      D.wire(g, [[xs, yT + 20], [xs + 8, yT + 20], [xs + 8, yT], [xm - 13, yT]], { v: Vin });
      SK.meter(g, xm, yT, 'mA', T, 13);
      D.meterFace(g, xm, yT, 'mA', { r: 13, i: op.IS });
      D.label(g, 'I_S', xm, yT - 22, { align: 'center', size: 11, bold: true, color: T.analog });
      D.wire(g, [[xm + 13, yT], [rs0, yT]], { v: Vin });
      D.resistor(g, rs0, yT, rs1, yT, { len: Math.min(46, rs1 - rs0 - 6), ohms: RS, v: Vin - op.Vout, i: op.IS });
      D.label(g, 'R_S ' + U.ohm(RS), (rs0 + rs1) / 2, yT - 20, { align: 'center', size: 11.5, bold: true, color: T.ink });
      D.wire(g, [[rs1, yT], [xV, yT]], { v: op.Vout });
      D.dot(g, xN, yT, 3.5);
      D.dot(g, xL, yT, 3.5);
      // ground rail
      D.wire(g, [[xs, yS], [xs + 8, yS], [xs + 8, yB], [xV, yB]]);
      D.dot(g, xN, yB, 3.5);
      D.dot(g, xL, yB, 3.5);
      D.ground(g, xs + 30, yB + 10);
      // Zener branch: node → I_Z meter → Zener (cathode up) → ground
      const span = yB - yT;
      const zm = yT + span * 0.24;
      const zTop = yT + span * 0.42, zBot = yT + span * 0.82;
      D.wire(g, [[xN, yT], [xN, zm - 13]], { v: op.Vout });
      SK.meter(g, xN, zm, 'mA', T, 13);
      D.meterFace(g, xN, zm, 'mA', { r: 13, i: op.IZ });
      D.wire(g, [[xN, zm + 13], [xN, zTop]], { v: op.Vout });
      const hot = op.PZ > Z.Pmax;
      const zcol = hot ? T.bad : op.IZ > Z.Izk ? T.wire : T.muted;
      if (hot) {
        g.save();
        const gr = g.createRadialGradient(xN, (zTop + zBot) / 2, 2, xN, (zTop + zBot) / 2, 34);
        gr.addColorStop(0, SK.rgba(T.bad, 0.45));
        gr.addColorStop(1, SK.rgba(T.bad, 0));
        g.fillStyle = gr;
        g.fillRect(xN - 36, (zTop + zBot) / 2 - 36, 72, 72);
        g.restore();
      }
      // anode at the bottom: reverse-biased, its current flows from the cathode down to the anode
      D.diode(g, xN, zBot, xN, zTop, { zener: true, len: 26, color: zcol, v: -op.Vout, i: -op.IZ });
      D.wire(g, [[xN, zBot], [xN, yB]]);
      D.label(g, 'I_Z', xN - 18, zm, { align: 'right', size: 11, bold: true, color: T.analog });
      SK.sideLabel(g, xN - 6, (zTop + zBot) / 2, 'D_Z', Vz + ' V', -1, T);
      // load branch: node → switch → I_L meter → RL → ground
      const sw0 = yT + span * 0.08, sw1 = yT + span * 0.26;
      const vLoad = op.IL * RL; // the load side of the switch: 0 V when it is open
      D.wire(g, [[xL, yT], [xL, sw0]], { v: op.Vout });
      // iClosed: what an ammeter laid across the open switch reads (it connects the load)
      D.switch(g, xL, sw0, xL, sw1, { closed: load, len: Math.min(30, sw1 - sw0), v: op.Vout - vLoad, i: op.IL, iClosed: load ? undefined : solve(Vin, RS, RL).IL, toggle: () => tgL.flip() });
      const lm = yT + span * 0.4;
      D.wire(g, [[xL, sw1], [xL, lm - 13]], { v: vLoad });
      SK.meter(g, xL, lm, 'mA', T, 13);
      D.meterFace(g, xL, lm, 'mA', { r: 13, i: op.IL });
      D.label(g, 'I_L', xL - 18, lm, { align: 'right', size: 11, bold: true, color: T.analog });
      const r0 = yT + span * 0.56, r1 = yT + span * 0.88;
      D.wire(g, [[xL, lm + 13], [xL, r0]], { v: vLoad });
      D.resistor(g, xL, r0, xL, r1, { len: Math.min(50, (r1 - r0) * 0.8), ohms: RL, v: vLoad, i: op.IL });
      D.wire(g, [[xL, r1], [xL, yB]]);
      SK.sideLabel(g, xL - 4, (r0 + r1) / 2, 'R_L', U.ohm(RL), -1, T);
      // voltmeter across the output
      const vy = (yT + yB) / 2;
      D.wire(g, [[xV, yT], [xV, vy - 14]], { width: 1.8, v: op.Vout });
      D.wire(g, [[xV, vy + 14], [xV, yB]], { width: 1.8 });
      SK.meter(g, xV, vy, 'V', T, 14);
      D.meterFace(g, xV, vy, 'V', { r: 14, v: op.Vout, i: 0 });
      D.label(g, 'V_{out}', xV - 19, vy, { align: 'right', size: 11, bold: true, color: T.accent });
      // currents
      if (op.IS > 2e-5) {
        D.flow(g, [[xs + 8, yT + 20], [xs + 8, yT], [xN, yT]], ph.s, { spacing: 22, r: 3 });
        D.flow(g, [[xN, yB], [xs + 8, yB], [xs + 8, yS]], ph.s, { spacing: 22, r: 3 });
      }
      if (op.IZ > 2e-5) D.flow(g, [[xN, yT], [xN, yB]], ph.z, { spacing: 22, r: 3 });
      if (op.IL > 2e-5) {
        D.flow(g, [[xN, yT], [xL, yT], [xL, yB], [xN, yB]], ph.l, { spacing: 22, r: 3 });
      }
    }

    function drawMeters(T, r) {
      const n = 4;
      const gap = 6;
      const w = (r.w - gap * (n - 1)) / n;
      const mA = (i) => (i < 0.001 ? (i * 1000).toFixed(2) : (i * 1000).toFixed(1)) + ' mA';
      const items = [
        ['V_{OUT}', op.Vout.toFixed(2) + ' V', T.accent],
        ['I_S', mA(op.IS), T.analog],
        ['I_Z', mA(op.IZ), op.IZ < Z.Izk ? T.bad : T.good],
        ['I_L', mA(op.IL), T.electron],
      ];
      items.forEach((it, k) => K.meterBox(g, r.x + k * (w + gap), r.y, w, r.h, it[0], it[1], it[2], T));
    }

    function drawGraph(T, r) {
      buildCurve();
      let map;
      const vTop = SK.niceScale(Math.max(Vz * 1.35, 4), 4);
      if (graph === 'line') {
        map = D.axes(g, r, { x: [0, 20], y: [0, vTop.top], ticksX: 4, ticksY: vTop.n, fmtX: (v) => U.sig(v, 3), fmtY: (v) => U.sig(v, 3) });
        D.label(g, 'Line regulation: V_{out} against V_{in}', r.x - 38, r.y - 30, { size: 12, bold: true, color: T.ink });
        D.label(g, 'V_{in} (V)', r.x + r.w, r.y + r.h + 27, { size: 11, color: T.muted, align: 'right' });
      } else {
        const imax = Math.max(0.01, ((Vin - Vz) / RS) * 1.45);
        const sc = SK.niceScale(imax, 4);
        map = D.axes(g, r, { x: [0, sc.top], y: [0, vTop.top], ticksX: sc.n, ticksY: vTop.n, fmtX: (v) => U.sig(v * 1000, 3), fmtY: (v) => U.sig(v, 3) });
        D.label(g, 'Load regulation: V_{out} against I_L', r.x - 38, r.y - 30, { size: 12, bold: true, color: T.ink });
        D.label(g, 'I_L (mA)', r.x + r.w, r.y + r.h + 27, { size: 11, color: T.muted, align: 'right' });
        // the largest load current the regulator can supply
        const imx = (Vin - Vz) / RS - Z.Izk;
        if (imx > 0 && imx < sc.top) {
          g.save();
          g.strokeStyle = T.bad;
          g.globalAlpha = 0.7;
          g.setLineDash([4, 4]);
          g.beginPath();
          g.moveTo(map.X(imx), r.y);
          g.lineTo(map.X(imx), r.y + r.h);
          g.stroke();
          g.restore();
          SK.tag(g, 'I_{L(max)} ≈ ' + U.sig(imx * 1000, 3) + ' mA', map.X(imx) - 4, r.y + 12, T, { align: 'right', size: 10, color: T.bad });
        }
      }
      D.label(g, 'V_{out} (V)', r.x - 38, r.y - 12, { size: 11, color: T.muted });
      // V_Z reference
      g.save();
      g.beginPath();
      g.rect(r.x, r.y - 2, r.w, r.h + 2);
      g.clip();
      g.strokeStyle = T.muted;
      g.setLineDash([5, 4]);
      g.beginPath();
      g.moveTo(r.x, map.Y(Vz));
      g.lineTo(r.x + r.w, map.Y(Vz));
      g.stroke();
      g.setLineDash([]);
      D.plot(g, map, curve, { color: T.accent, width: 2.4 });
      g.restore();
      SK.tag(g, 'V_Z = ' + Vz + ' V', r.x + 6, map.Y(Vz) + 12, T, { size: 10, color: T.muted });
      const ox = graph === 'line' ? map.X(Math.min(20, Vin)) : map.X(op.IL);
      D.dot(g, Math.min(ox, r.x + r.w), map.Y(op.Vout), 6.5, T.warn);
      D.dot(g, Math.min(ox, r.x + r.w), map.Y(op.Vout), 2.6, T.simBg);
    }

    function drawSplit(T, r) {
      // stacked bar: I_S divided into I_Z and I_L
      const tot = Math.max(op.IS, 1e-9);
      D.label(g, 'Where I_S goes', r.x, r.y + 6, { size: 11, bold: true, color: T.ink });
      const by = r.y + 16, bh = 14;
      g.save();
      D.roundRect(g, r.x, by, r.w, bh, 4);
      g.fillStyle = T.panel;
      g.fill();
      g.clip();
      const fz = op.IS > 1e-6 ? op.IZ / tot : 0;
      const fl = op.IS > 1e-6 ? op.IL / tot : 0;
      g.fillStyle = SK.rgba(T.good, 0.85);
      g.fillRect(r.x, by, r.w * fz, bh);
      g.fillStyle = SK.rgba(T.electron, 0.85);
      g.fillRect(r.x + r.w * fz, by, r.w * fl, bh);
      g.restore();
      const pct = (f) => Math.round(f * 100) + ' %';
      D.label(g, 'Zener ' + pct(fz), r.x, by + bh + 10, { size: 10.5, color: T.good, bold: true });
      D.label(g, 'load ' + pct(fl), r.x + r.w, by + bh + 10, { size: 10.5, color: T.electron, bold: true, align: 'right' });
      const pz = op.PZ;
      D.label(g, 'P_Z = ' + (pz < 1 ? (pz * 1000).toFixed(0) + ' mW' : pz.toFixed(2) + ' W') + ' (rating 0.5 W)', r.x + r.w / 2, by + bh + 10, { size: 10.5, color: pz > Z.Pmax ? T.bad : T.muted, align: 'center', bold: pz > Z.Pmax });
    }

    function badge(T, x, y, align) {
      const txt = status === 'ok' ? 'REGULATING' : status === 'hot' ? 'ZENER OVER 0.5 W' : 'OUT OF REGULATION';
      const col = status === 'ok' ? T.good : T.bad;
      const w = SK.textW(g, txt, 11, T, true) + 16;
      const x0 = align === 'right' ? x - w : x;
      g.save();
      D.roundRect(g, x0, y - 10, w, 20, 10);
      g.fillStyle = SK.rgba(col, T.dark ? 0.22 : 0.12);
      g.fill();
      g.strokeStyle = col;
      g.lineWidth = 1.3;
      g.stroke();
      g.restore();
      D.label(g, txt, x0 + w / 2, y + 0.5, { align: 'center', size: 11, bold: true, color: col });
    }

    function layout(W, H) {
      if (W >= 720) {
        const cw = W * 0.58;
        return {
          wide: true,
          circ: { x: 4, y: 6, w: cw - 8, h: H - 74 },
          meters: { x: 6, y: H - 60, w: cw - 12, h: 54 },
          graph: { x: cw + 50, y: 52, w: W - cw - 50 - 14, h: H - 52 - 112 },
          split: { x: cw + 14, y: H - 64, w: W - cw - 28, h: 56 },
          badge: [W - 12, 16],
        };
      }
      const ch = Math.min(300, H * 0.44);
      return {
        wide: false,
        circ: { x: 2, y: 4, w: W - 4, h: ch },
        meters: { x: 4, y: ch + 10, w: W - 8, h: 52 },
        graph: { x: 50, y: ch + 116, w: W - 50 - 14, h: H - ch - 116 - 104 },
        split: { x: 8, y: H - 62, w: W - 16, h: 56 },
        badge: [W - 8, ch + 84],
      };
    }

    let noteKey = '';
    function narrate() {
      const key = status + (load ? 1 : 0) + (Vin < Vz ? 'low' : '');
      if (key === noteKey) return;
      noteKey = key;
      let md;
      if (status === 'dropout' && Vin <= Vz + 0.3)
        md = '**Below breakdown.** The input is not large enough to break the Zener down, so it draws almost nothing and $V_{out}$ is just the divider output $V_{in} R_L/(R_S + R_L)$. A regulator needs some **headroom**: $V_{in}$ must stay comfortably above $V_Z$.';
      else if (status === 'dropout')
        md = '**Dropout — the load is too heavy.** The load wants more current than $R_S$ can deliver, so nothing is left for the Zener ($I_Z \\approx 0$). Without Zener current there is no regulation: $V_{out}$ falls below $V_Z$ and follows the $R_S$–$R_L$ divider. Use a smaller $R_S$, a higher $V_{in}$ or a lighter load.';
      else if (status === 'hot')
        md = '**Too much Zener power.** With little or no load, the Zener has to absorb almost all of $I_S$, and $P_Z = V_Z I_Z$ is now above its 0.5 W rating. A real part would overheat. Design $R_S$ for the **worst case**: highest $V_{in}$ and lightest load.';
      else
        md = '**Regulating.** The Zener is in breakdown and holds $V_{out}$ close to ' + Vz + ' V. $R_S$ drops the difference, and its current divides between the load and the Zener: when the load takes more, the Zener simply takes less — so $V_{out}$ hardly changes.';
      ctx.note(md);
    }

    const roV = ctx.readout('Output $V_{out}$', { color: 'var(--c-accent)' });
    const roZ = ctx.readout('Zener current $I_Z$', { color: 'var(--c-good)' });
    const roP = ctx.readout('Zener power $P_Z$');
    const loop = ctx.loop((dt) => {
      const T = ctx.theme();
      ph.s += sp(op.IS) * dt;
      ph.z += sp(op.IZ) * dt;
      ph.l += sp(op.IL) * dt;
      c.clear();
      const L = layout(c.W, c.H);
      drawCircuit(T, L.circ);
      drawMeters(T, L.meters);
      drawGraph(T, L.graph);
      drawSplit(T, L.split);
      badge(T, L.badge[0], L.badge[1], 'right');
      roV.set(op.Vout.toFixed(2) + ' V');
      roZ.set((op.IZ * 1000).toFixed(1) + ' mA');
      roP.set(op.PZ < 1 ? (op.PZ * 1000).toFixed(0) + ' mW' : op.PZ.toFixed(2) + ' W');
      narrate();
    });
    ctx.playbar(loop);
    const redo = () => { update(); loop.redraw(); };
    const slV = ctx.slider({ label: 'Input voltage $V_{in}$', min: 0, max: 20, step: 0.1, value: Vin, fmt: (v) => v.toFixed(1) + ' V', onInput: (v) => { Vin = v; redo(); } });
    const selRS = ctx.select({ label: 'Series resistor $R_S$', options: RSS.map((v) => [v, U.ohm(v)]), value: RS, onChange: (v) => { RS = Number(v); redo(); } });
    const selZ = ctx.select({ label: 'Zener voltage $V_Z$', options: K.ZENERS.map((z) => [z.v, z.v + ' V']), value: Vz, onChange: (v) => { Vz = Number(v); Z = zOf(Vz); redo(); } });
    const slL = ctx.slider({ label: 'Load resistor $R_L$', min: 0, max: RLS.length - 1, step: 1, value: RLS.indexOf(RL), fmt: (i) => U.ohm(RLS[Math.round(i)]), onInput: (i) => { RL = RLS[Math.round(i)]; redo(); } });
    const tgL = ctx.toggle({ label: 'Load connected', value: load, onChange: (v) => { load = v; redo(); } });
    const segG = ctx.segmented({ label: 'Graph', options: [['line', 'Line'], ['load', 'Load']], value: graph, onChange: (v) => { graph = v; redo(); } });
    update();
    return {
      state,
      set(p) {
        if (p.Vin != null) { Vin = U.clamp(Number(p.Vin), 0, 20); slV.set(Vin); }
        if (p.RS != null) { RS = RSS[nearestIdx(RSS, Number(p.RS))]; selRS.input.value = String(RS); }
        if (p.Vz != null) { Vz = (K.ZENERS.find((z) => Math.abs(z.v - p.Vz) < 0.05) || K.ZENERS[2]).v; selZ.input.value = String(Vz); Z = zOf(Vz); }
        if (p.RL != null) { RL = RLS[nearestIdx(RLS, Number(p.RL))]; slL.set(RLS.indexOf(RL)); }
        if (p.load != null) { load = !!p.load; tgL.input.checked = load; }
        if (p.graph) { graph = p.graph === 'load' ? 'load' : 'line'; segG.set(graph); }
        redo();
      },
    };
  },
});

/* ======================================================================
 * led-inside
 * ==================================================================== */
EL.sim('led-inside', {
  title: 'Inside an LED',
  kind: 'animation',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'Electrons and holes meet at a forward-biased junction and recombine; in an LED each recombination can release a photon whose color is set by the band gap of the material. Compare infrared, red, amber, green and blue LEDs with an ordinary silicon diode.',
  howto:
    '* Raise the supply until the LED conducts. Electrons (from the N side) and holes (from the P side) are pushed into the junction, where they **recombine**.\n' +
    '* Each recombination releases the energy the electron loses as it drops from the conduction band to the valence band — the **band gap** $E_g$. In an LED that energy leaves as a **photon** of light. The band diagram on the right shows the drop.\n' +
    '* Pick other materials: a larger band gap means a more energetic photon (bluer light, $\\lambda \\approx 1240/E_g$ nm) and a larger forward voltage. At the same supply voltage a blue LED may not light at all while a red one does.\n' +
    '* In **silicon** the electron cannot drop straight across the gap, so the energy is given to the crystal as heat — no useful light.\n\n' +
    'The supply feeds the diode through a 100 Ω resistor. Only a sample of the recombinations is drawn.',
  defaults: { mat: 'red', Vs: 3.5 },
  create(root, params, ctx) {
    const K = EL.dev2Kit;
    const SK = EL.semiKit;
    const D = EL.draw;
    const U = EL.util;
    const c = ctx.canvas({ height: (w) => (w >= 640 ? 400 : Math.max(560, Math.min(680, w * 1.55))) });
    const g = c.g;
    let mat = K.LEDS[params.mat] ? params.mat : 'red';
    let Vs = params.Vs == null ? 3.5 : params.Vs;
    const R = 100;
    let op = { Vd: 0, Id: 0 };
    function update() {
      const m = K.LEDS[mat];
      const s = SK.solveSeries(K.ledModel(m), Vs, R);
      op = { Vd: s.Vd, Id: Math.max(0, s.Id) };
      ctx.emit(state());
    }
    const state = () => {
      const m = K.LEDS[mat];
      return { mat, Vs, VF: op.Vd, IF: op.Id, Eg: m.Eg, wavelength: m.nm, light: m.light && op.Id > 1e-4 };
    };

    // particles: positions in die fractions u (0 = left contact, 1 = right contact), v (0..1)
    let els = [], hs = [], flashes = [], photons = [], drops = [];
    const acc = {};
    const bgE = [], bgH = [];
    for (let k = 0; k < 26; k++) bgE.push([Math.random(), Math.random(), Math.random() * 6.28]);
    for (let k = 0; k < 26; k++) bgH.push([Math.random(), Math.random(), Math.random() * 6.28]);
    let tAll = 0;
    const UJ = 0.5; // junction position

    function geo(W, H) {
      if (W >= 640) {
        const dw = W * 0.58;
        return { wide: true, die: { x: 24, y: 110, w: dw - 48, h: H - 110 - 62 }, band: { x: dw + 40, y: 46, w: W - dw - 40 - 18, h: H - 46 - 70 } };
      }
      const dh = Math.min(250, H * 0.42);
      return { wide: false, die: { x: 16, y: 104, w: W - 32, h: dh - 104 + 40 }, band: { x: 44, y: dh + 104, w: W - 44 - 16, h: H - dh - 104 - 64 } };
    }

    function step(dt, G) {
      if (!dt) return;
      tAll += dt;
      const m = K.LEDS[mat];
      const rate = op.Id < 2e-5 ? 0 : SK.clamp(3 + 1.6 * Math.sqrt(op.Id * 1000) * 3, 0, 30);
      const n = SK.events(acc, 'inj', rate, dt);
      for (let k = 0; k < n && els.length < 40; k++) {
        const v = SK.rand(0.12, 0.88);
        els.push({ u: SK.rand(0.02, 0.1), v, tv: v + SK.rand(-0.06, 0.06) });
        hs.push({ u: SK.rand(0.9, 0.98), v: v + SK.rand(-0.05, 0.05) });
      }
      const speed = 0.22 + 0.25 * Math.min(1, op.Id / 0.02);
      for (let i = els.length - 1; i >= 0; i--) {
        const e = els[i];
        const h = hs[i];
        if (!h) { els.splice(i, 1); continue; }
        // electrons drift right, holes drift left; they meet inside the active layer
        const meet = UJ + SK.rand(-0.03, 0.03) * 0;
        e.u = Math.min(meet, e.u + speed * dt * (1 + 0.3 * Math.sin(tAll * 5 + i)));
        h.u = Math.max(meet, h.u - speed * dt * (1 + 0.3 * Math.cos(tAll * 4 + i)));
        e.v += (e.tv - e.v) * Math.min(1, dt * 2);
        h.v += (e.v - h.v) * Math.min(1, dt * 3 * (1 - Math.abs(h.u - meet) * 1.5));
        if (Math.abs(e.u - h.u) < 0.012) {
          flashes.push({ u: meet, v: e.v, t: 0 });
          if (m.light && photons.length < 18 && Math.random() < 0.6) {
            const a = SK.rand(0, Math.PI * 2);
            photons.push({ u: meet, v: e.v, a, d: 0 });
          }
          if (drops.length < 2 && (!drops.length || drops[drops.length - 1].t > 0.45)) drops.push({ t: 0, x: SK.rand(0.25, 0.75) });
          els.splice(i, 1);
          hs.splice(i, 1);
        }
      }
      flashes.forEach((f) => (f.t += dt / (m.light ? 0.5 : 0.9)));
      flashes = flashes.filter((f) => f.t < 1);
      photons.forEach((p) => (p.d += dt * 150));
      photons = photons.filter((p) => p.d < Math.min(G.die.w * 0.55, 230));
      drops.forEach((d) => (d.t += dt / 1.1));
      drops = drops.filter((d) => d.t < 1);
    }

    function photon(x, y, a, nm, T, alpha) {
      // a short wave packet traveling along angle a
      const col = K.waveColor(nm, alpha);
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.strokeStyle = col;
      g.lineWidth = 2;
      g.shadowColor = col;
      g.shadowBlur = T.dark ? 8 : 4;
      g.beginPath();
      for (let k = 0; k <= 18; k++) {
        const xx = -18 + k;
        const yy = Math.sin(k * 0.9) * 3.2 * Math.sin((k / 18) * Math.PI);
        k ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
      }
      g.stroke();
      g.beginPath();
      g.moveTo(3, 0);
      g.lineTo(-2, -3);
      g.lineTo(-2, 3);
      g.closePath();
      g.fillStyle = col;
      g.fill();
      g.restore();
    }

    function drawDie(T, G) {
      const m = K.LEDS[mat];
      const { die } = G;
      const X = (u) => die.x + u * die.w;
      const Y = (v) => die.y + v * die.h;
      const glowA = m.light ? SK.clamp(op.Id / 0.02, 0, 1) : 0;
      if (glowA > 0.02) {
        g.save();
        const rr = Math.min(die.w * 0.5, die.h * 0.5 + 34);
        const gr = g.createRadialGradient(X(UJ), Y(0.5), 4, X(UJ), Y(0.5), rr);
        gr.addColorStop(0, K.waveColor(m.nm, 0.5 * glowA));
        gr.addColorStop(1, K.waveColor(m.nm, 0));
        g.fillStyle = gr;
        g.beginPath();
        g.arc(X(UJ), Y(0.5), rr, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      SK.block(g, X(0), die.y, X(UJ - 0.04) - X(0), die.h, T.ntype, T);
      SK.block(g, X(UJ + 0.04), die.y, X(1) - X(UJ + 0.04), die.h, T.ptype, T);
      // active layer (thin junction region)
      g.save();
      g.fillStyle = m.light ? K.waveColor(m.nm, T.dark ? 0.32 : 0.22) : SK.rgba(T.silicon, 0.8);
      g.fillRect(X(UJ - 0.04), die.y, X(UJ + 0.04) - X(UJ - 0.04), die.h);
      g.strokeStyle = T.muted;
      g.setLineDash([3, 3]);
      g.beginPath();
      g.moveTo(X(UJ - 0.04), die.y); g.lineTo(X(UJ - 0.04), die.y + die.h);
      g.moveTo(X(UJ + 0.04), die.y); g.lineTo(X(UJ + 0.04), die.y + die.h);
      g.stroke();
      g.restore();
      const jig = (p, a) => Math.sin(tAll * 2 + p) * a;
      bgE.forEach(([a, b, p]) => SK.electron(g, X(0.03 + a * (UJ - 0.1)) + jig(p, 1.5), Y(0.07 + b * 0.86) + jig(p * 1.3, 1.5), 3, T, { alpha: 0.4 }));
      bgH.forEach(([a, b, p]) => SK.hole(g, X(UJ + 0.07 + a * (0.9 - UJ)) + jig(p, 1.5), Y(0.07 + b * 0.86) + jig(p * 1.4, 1.5), 3.3, T, { alpha: 0.5 }));
      els.forEach((e) => SK.electron(g, X(e.u), Y(e.v), 4.6, T, { glow: 8 }));
      hs.forEach((h) => SK.hole(g, X(h.u), Y(h.v), 4.6, T, { glow: 6 }));
      flashes.forEach((f) => SK.flash(g, X(f.u), Y(f.v), f.t, T, m.light ? K.waveColor(m.nm, 1) : T.warn));
      if (!m.light) {
        // heat: little wiggles around recombination points
        flashes.forEach((f) => {
          g.save();
          g.strokeStyle = SK.rgba(T.bad, 0.7 * (1 - f.t));
          g.lineWidth = 1.5;
          g.beginPath();
          for (let k = -1; k <= 1; k++) {
            const x0 = X(f.u) + k * 8;
            for (let j = 0; j <= 8; j++) {
              const yy = Y(f.v) - 8 - j * 2.2 - f.t * 10;
              const xx = x0 + Math.sin(j * 1.3 + tAll * 9) * 2;
              j ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
            }
          }
          g.stroke();
          g.restore();
        });
      }
      g.save();
      g.beginPath();
      g.rect(die.x - 26, die.y - 20, die.w + 52, die.h + 44);
      g.clip();
      const pmax = Math.min(die.w * 0.55, 230);
      photons.forEach((p) => {
        const x = X(p.u) + Math.cos(p.a) * p.d;
        const y = Y(p.v) + Math.sin(p.a) * p.d;
        photon(x, y, p.a, m.nm, T, Math.min(1, 1.6 * (1 - p.d / pmax)));
      });
      g.restore();
      g.save();
      g.strokeStyle = SK.mix(T.silicon, T.ink, 0.35);
      g.lineWidth = 1.2;
      g.strokeRect(die.x + 0.5, die.y + 0.5, die.w - 1, die.h - 1);
      g.restore();
      // region names
      SK.tag(g, 'N (cathode side)', X(0.2), die.y + die.h - 12, T, { align: 'center', size: 11, bold: true, color: T.electron });
      SK.tag(g, 'P (anode side)', X(0.8), die.y + die.h - 12, T, { align: 'center', size: 11, bold: true, color: T.hole });
      SK.tag(g, m.light ? 'active layer' : 'junction', X(UJ), die.y + 12, T, { align: 'center', size: 10.5, color: T.muted });
      // contacts and external circuit
      const padW = 12;
      SK.metal(g, die.x - padW, die.y + die.h * 0.3, padW, die.h * 0.4, T, '');
      SK.metal(g, die.x + die.w, die.y + die.h * 0.3, padW, die.h * 0.4, T, '');
      const yW = die.y - 46;
      const xl = die.x - padW / 2, xr = die.x + die.w + padW / 2;
      D.wire(g, [[xl, die.y + die.h * 0.3], [xl, yW], [xl + (xr - xl) * 0.3, yW]]);
      D.wire(g, [[xr, die.y + die.h * 0.3], [xr, yW], [xl + (xr - xl) * 0.7, yW]]);
      const bx = xl + (xr - xl) * 0.3, rx = xl + (xr - xl) * 0.7;
      // + toward the resistor and the P side: it delivers I_F out of + (i is − to + inside it)
      D.battery(g, bx + 14, yW, bx, yW, { volts: Vs, i: -op.Id });
      D.wire(g, [[bx + 14, yW], [rx - 46, yW]]);
      D.resistor(g, rx - 46, yW, rx, yW, { len: 40, ohms: R, v: op.Id * R, i: op.Id });
      SK.tag(g, 'V_S = ' + Vs.toFixed(2) + ' V', bx + 7, yW - 26, T, { align: 'center', size: 11, mono: true, bold: true });
      SK.tag(g, '100 Ω', rx - 23, yW - 22, T, { align: 'center', size: 10.5, mono: true, color: T.muted });
      if (op.Id > 2e-5) D.flow(g, [[bx + 14, yW], [xr, yW], [xr, die.y + die.h * 0.3]], phFlow, { spacing: 20, r: 3 });
      if (op.Id > 2e-5) D.flow(g, [[xl, die.y + die.h * 0.3], [xl, yW], [bx, yW]], phFlow, { spacing: 20, r: 3 });
    }
    let phFlow = 0;

    function drawBand(T, G) {
      const m = K.LEDS[mat];
      const r = G.band;
      D.label(g, 'Energy bands at the junction', r.x, r.y - 26, { size: 12, bold: true, color: T.ink });
      // energy axis
      D.arrow(g, r.x - 14, r.y + r.h, r.x - 14, r.y - 6, { color: T.muted, width: 1.4, head: 7 });
      D.label(g, 'energy', r.x - 10, r.y - 10, { size: 10, color: T.muted });
      const eMax = 3.2;
      const yOf = (e) => r.y + r.h * 0.12 + (1 - e / eMax) * r.h * 0.76;
      const midY = (yOf(0) + yOf(m.Eg)) / 2;
      const yC = yOf(m.Eg), yV = yOf(0);
      // forward bias leaves only a small step between N and P
      const step = 0.25 * (1 - SK.clamp(op.Vd / Math.max(0.5, m.VF), 0, 1)) + 0.08;
      const sy = (step / eMax) * r.h * 0.76;
      const xa = r.x, xb = r.x + r.w * 0.38, xc = r.x + r.w * 0.62, xd = r.x + r.w;
      const band = (y, col, lab) => {
        g.save();
        g.strokeStyle = col;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(xa, y);
        g.lineTo(xb, y);
        g.bezierCurveTo((xb + xc) / 2, y, (xb + xc) / 2, y - sy, xc, y - sy);
        g.lineTo(xd, y - sy);
        g.stroke();
        g.restore();
        D.label(g, lab, xd, y - sy - 11, { align: 'right', size: 10.5, bold: true, color: col });
      };
      band(yC, T.electron, 'conduction band');
      band(yV, T.hole, 'valence band');
      // gap shading at the junction
      g.save();
      g.fillStyle = m.light ? K.waveColor(m.nm, 0.16) : SK.rgba(T.muted, 0.12);
      g.fillRect(xb + 6, yC + 4, xc - xb - 12, yV - yC - 8);
      g.restore();
      // E_g dimension
      const dx = xa + 26;
      D.arrow(g, dx, midY, dx, yC + 3, { color: T.ink, width: 1.4, head: 6 });
      D.arrow(g, dx, midY, dx, yV - 3, { color: T.ink, width: 1.4, head: 6 });
      SK.tag(g, 'E_g = ' + m.Eg.toFixed(2) + ' eV', dx + 8, midY, T, { size: 11.5, bold: true, mono: true });
      // carriers waiting on each side
      for (let k = 0; k < 4; k++) SK.electron(g, xa + 14 + k * 16, yC - 6, 3.4, T, { alpha: 0.75 });
      for (let k = 0; k < 4; k++) SK.hole(g, xd - 14 - k * 16, yV - sy + 7, 3.6, T, { alpha: 0.8 });
      // drops: an electron falls across the gap, a photon (or heat) leaves
      drops.forEach((d) => {
        const x = xb + (xc - xb) * d.x;
        const k = Math.min(1, d.t * 2);
        const y = yC + (yV - yC) * k;
        if (d.t < 0.5) SK.electron(g, x, y, 4, T, { glow: 6 });
        else SK.flash(g, x, yV, (d.t - 0.5) * 2, T, m.light ? K.waveColor(m.nm, 1) : T.warn);
        if (d.t > 0.35) {
          const px = x + 10 + (d.t - 0.35) * 120;
          if (m.light) photon(px, (yC + yV) / 2, 0, m.nm, T, 1 - (d.t - 0.35) / 0.65);
        }
      });
      // caption under the diagram
      const by = r.y + r.h + 18;
      const txt = m.light ? (m.nm > 760 ? 'λ ≈ ' + m.nm + ' nm (infrared, invisible)' : 'λ ≈ 1240 / ' + m.Eg.toFixed(2) + ' = ' + m.nm + ' nm') : 'indirect gap: energy goes to heat';
      D.label(g, txt, r.x + r.w / 2, by, { align: 'center', size: 11.5, bold: true, color: m.light && m.nm < 760 ? (T.dark ? K.waveColor(m.nm, 1) : SK.mix(K.waveColor(m.nm, 1), '#000000', 0.35)) : T.muted });
      D.label(g, m.name + ' — ' + m.mat, r.x + r.w / 2, by + 18, { align: 'center', size: 11, color: T.muted });
    }

    let noteKey = '';
    function narrate() {
      const m = K.LEDS[mat];
      const on = op.Id > 1e-3;
      const key = mat + on;
      if (key === noteKey) return;
      noteKey = key;
      let md;
      if (!on) md = '**Not conducting yet.** The supply (' + Vs.toFixed(2) + ' V) is not far enough above this diode’s forward voltage (about ' + m.VF + ' V) to push carriers across the junction, so there are almost no recombinations. Raise $V_S$.';
      else if (!m.light) md = '**Silicon: recombination makes heat.** Electrons and holes still meet and recombine, but silicon’s band structure (an *indirect* gap) means the energy is handed to the crystal as vibrations — heat — instead of light. That is why ordinary diodes and transistors do not glow.';
      else if (m.nm > 760) md = '**Infrared.** Gallium arsenide has a band gap of about 1.4 eV, so each photon carries 1.4 eV and has a wavelength near 870 nm — just beyond red, invisible to the eye but easily seen by a phone camera. TV remotes and optocouplers use it. Forward voltage is only about 1.3 V.';
      else md = '**' + m.name + ' LED (' + m.mat + ').** Each recombination releases about ' + m.Eg.toFixed(2) + ' eV — the band gap — as one photon of about ' + m.nm + ' nm. A wider gap gives bluer light and needs a higher forward voltage (here about ' + m.VF + ' V at 20 mA). More current means more recombinations per second, so more light.';
      ctx.note(md);
    }

    const roVF = ctx.readout('Forward voltage $V_F$');
    const roIF = ctx.readout('Current $I_F$', { color: 'var(--c-analog)' });
    const roEg = ctx.readout('Band gap $E_g$');
    const roL = ctx.readout('Wavelength λ');
    const loop = ctx.loop((dt) => {
      const T = ctx.theme();
      const G = geo(c.W, c.H);
      step(dt, G);
      phFlow += (op.Id < 2e-5 ? 0 : 20 + 20 * Math.log10(1 + op.Id / 1e-4)) * dt;
      c.clear();
      drawDie(T, G);
      drawBand(T, G);
      const m = K.LEDS[mat];
      roVF.set((Math.abs(op.Vd) < 0.005 ? 0 : op.Vd).toFixed(2) + ' V'); // never “-0.00 V”
      roIF.set((op.Id * 1000).toFixed(1) + ' mA');
      roEg.set(m.Eg.toFixed(2) + ' eV');
      roL.set(m.light ? m.nm + ' nm' : '— (heat)');
      narrate();
    });
    ctx.playbar(loop, { reset: () => { els = []; hs = []; flashes = []; photons = []; drops = []; } });
    const segM = ctx.segmented({ label: 'Material', options: [['si', 'Si'], ['ir', 'IR'], ['red', 'Red'], ['amber', 'Amber'], ['green', 'Green'], ['blue', 'Blue']], value: mat, onChange: (v) => { mat = v; els = []; hs = []; photons = []; update(); loop.redraw(); } });
    const slV = ctx.slider({ label: 'Supply voltage $V_S$', min: 0, max: 5, step: 0.05, value: Vs, fmt: (v) => v.toFixed(2) + ' V', onInput: (v) => { Vs = v; update(); loop.redraw(); } });
    update();
    return {
      state,
      set(p) {
        if (p.mat && K.LEDS[p.mat]) { mat = p.mat; segM.set(mat); }
        if (p.Vs != null) { Vs = U.clamp(Number(p.Vs), 0, 5); slV.set(Vs); }
        update();
        loop.redraw();
      },
    };
  },
});
