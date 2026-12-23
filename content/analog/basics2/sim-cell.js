/* Conductors, sources and meters — animation: cell-inside
 * A zinc–copper (Daniell) cell. Zinc atoms give up two electrons and leave the anode as Zn²⁺ ions;
 * the electrons travel through the external circuit to the copper cathode, where Cu²⁺ ions from the
 * solution pick them up and plate out as copper. Sulfate ions drift through the porous barrier to keep
 * both halves neutral. Run the cell down and watch the zinc thin, the blue fade and the voltage fall.
 *
 * Model: EMF  E = 1.10 − 0.0128·ln([Zn²⁺]/[Cu²⁺]) (Nernst, both 1 M when fresh),
 *        internal resistance r = 1.5 Ω · (1 + 0.15·x/(1 − x)), x = fraction of the copper ions used,
 *        capacity 0.5 Ah (x goes from 0 to 1 as 1800 C flow).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;

  const Q0 = 1800; // coulombs (0.5 Ah)
  const R0 = 1.5;
  const LOADS = { open: { name: 'Switch open', R: Infinity }, lamp: { name: 'Lamp (10 Ω)', R: 10 }, heavy: { name: 'Heavy load (2 Ω)', R: 2 } };
  const SPEEDS = [[1, 'real time'], [100, '× 100'], [1000, '× 1000'], [10000, '× 10,000']];
  const CU_ION = '#3d8bd9';
  const SO4 = '#d89a22';

  EL.sim('cell-inside', {
    title: 'Inside a cell: where the voltage comes from',
    kind: 'animation',
    category: 'analog',
    subcategory: 'basics',
    description: 'A zinc–copper cell at work: zinc dissolves as ions, electrons travel around the external circuit, copper ions plate out on the other electrode and sulfate ions cross the porous barrier. Run it down and watch the voltage fall.',
    howto:
      '* **Switch open:** no path for electrons, so the reaction stops almost at once. The voltmeter reads the full EMF, about 1.10 V.\n' +
      '* **Lamp** or **heavy load:** electrons leave the zinc through the wire; inside the cell, ions carry the charge. A heavier load draws more current and the terminal voltage sags (internal resistance).\n' +
      '* **Fast-forward** the chemistry to watch the zinc thin and the blue copper sulfate fade until the cell is exhausted. The graph plots terminal voltage against the charge delivered.\n' +
      '* The ion motion is shown at a fixed, visible pace; only the running-down is fast-forwarded.',
    defaults: { load: 'lamp', speed: 1000 },
    create(root, params, ctx) {
      const K = EL.b2Kit;
      const c = ctx.canvas({ height: (w) => (w < 620 ? Math.round((Math.min(w, 430) * 790) / 340) : Math.min(520, Math.round((w * 450) / 860))) });
      const g = c.g;
      let load = LOADS[params.load] ? params.load : 'lamp';
      let speed = Number(params.speed) || 1000;
      let q = 0; // charge delivered (C)
      let trace = [];
      let phase = 0;
      let lastNote = '';
      let zn = [];
      let cu = [];
      let so = [];
      let flashes = [];
      let acc = { zn: 0, cu: 0 };
      let geo = null;

      /* ------------------------------------------------------------ model */
      const xUsed = () => Math.min(0.999, q / Q0);
      function model() {
        const x = xUsed();
        const E = 1.1 - 0.0128 * Math.log((1 + x) / Math.max(1e-4, 1 - x));
        const r = R0 * (1 + (0.15 * x) / Math.max(1e-3, 1 - x));
        const R = LOADS[load].R;
        const I = isFinite(R) ? E / (R + r) : 0;
        const V = isFinite(R) ? I * R : E;
        return { x, E, r, R, I, V, mAh: (q / 3.6), dead: x >= 0.998 };
      }

      /* ------------------------------------------------------------ geometry (virtual) */
      function layout() {
        if (c.W >= 620) return { VW: 860, VH: 450, cell: { x: 6, y: 6, w: 520, h: 438 }, side: { x: 536, y: 6, w: 318, h: 438 } };
        return { VW: 340, VH: 790, cell: { x: 4, y: 6, w: 332, h: 440 }, side: { x: 4, y: 454, w: 332, h: 330 } };
      }
      function cellGeo(b) {
        const bx = b.x + b.w * 0.08;
        const bw = b.w * 0.84;
        const top = b.y + b.h * 0.36;
        const bot = b.y + b.h - 14;
        const liq = top + 24;
        const mid = bx + bw / 2;
        const x = xUsed();
        const znW = 26 * (1 - 0.72 * x);
        const cuW = 20 + 12 * x;
        const eTop = b.y + b.h * 0.27;
        const eBot = bot - 26;
        const zn0 = bx + bw * 0.12;
        const cu1 = bx + bw * 0.88;
        return {
          bx, bw, top, bot, liq, mid, eTop, eBot, yW: b.y + b.h * 0.1,
          zn: { x: zn0, w: znW }, cu: { x: cu1 - cuW, w: cuW },
          left: { x0: zn0 + znW + 6, x1: mid - 8 }, right: { x0: mid + 8, x1: cu1 - cuW - 6 },
          y0: liq + 10, y1: bot - 10,
        };
      }

      /* ------------------------------------------------------------ particles */
      const rnd = (a, b) => a + Math.random() * (b - a);
      function seed() {
        const G = geo;
        zn = [];
        cu = [];
        so = [];
        const nCu = Math.round(22 * (1 - xUsed()));
        const nZn = Math.round(10 + 14 * xUsed());
        for (let k = 0; k < nZn; k++) zn.push({ x: rnd(G.left.x0, G.left.x1), y: rnd(G.y0, G.y1), a: rnd(0, 6.28) });
        for (let k = 0; k < nCu; k++) cu.push({ x: rnd(G.right.x0, G.right.x1), y: rnd(G.y0, G.y1), a: rnd(0, 6.28) });
        for (let k = 0; k < 24; k++) {
          const left = k % 2 === 0;
          so.push({ x: left ? rnd(G.left.x0, G.left.x1) : rnd(G.right.x0, G.right.x1), y: rnd(G.y0, G.y1), a: rnd(0, 6.28) });
        }
      }
      function jiggle(p, dt, xs0, xs1, drift) {
        p.a += rnd(-2, 2) * dt * 3;
        p.x += (Math.cos(p.a) * 16 + (drift || 0)) * dt;
        p.y += Math.sin(p.a) * 16 * dt;
        if (p.y < geo.y0) { p.y = geo.y0; p.a = -p.a; }
        if (p.y > geo.y1) { p.y = geo.y1; p.a = -p.a; }
        if (p.x < xs0) { p.x = xs0; p.a = Math.PI - p.a; }
        if (p.x > xs1) { p.x = xs1; p.a = Math.PI - p.a; }
      }
      function stepParticles(dt, m) {
        const G = geo;
        const rate = m.I > 0 ? 1.2 + 9 * Math.min(1, m.I / 0.32) : 0; // visible events per second
        // zinc ions leave the anode
        acc.zn += rate * dt;
        while (acc.zn >= 1) {
          acc.zn -= 1;
          zn.push({ x: G.zn.x + G.zn.w + 2, y: rnd(G.y0 + 10, Math.min(G.y1, G.eBot) - 6), a: rnd(-0.6, 0.6), fresh: 1 });
          flashes.push({ x: G.zn.x + G.zn.w, y: zn[zn.length - 1].y, t: 0, col: '#9aa3b2', txt: '2e⁻' });
          if (zn.length > 34) zn.shift();
        }
        // copper ions plate out on the cathode
        acc.cu += rate * dt;
        while (acc.cu >= 1 && cu.length) {
          acc.cu -= 1;
          let best = 0;
          cu.forEach((p, i) => { if (p.x > cu[best].x) best = i; });
          const p = cu[best];
          p.target = true;
        }
        if (!cu.length) acc.cu = 0;
        const nCu = Math.round(22 * (1 - xUsed()));
        while (cu.length < nCu) cu.push({ x: rnd(G.right.x0, (G.right.x0 + G.right.x1) / 2), y: rnd(G.y0, G.y1), a: rnd(0, 6.28) });
        zn.forEach((p) => { jiggle(p, dt, G.left.x0, G.left.x1, p.fresh ? 26 : 0); if (p.fresh) p.fresh = Math.max(0, p.fresh - dt); });
        cu = cu.filter((p) => {
          if (p.target) {
            const tx = G.cu.x - 4;
            p.x += Math.sign(tx - p.x) * Math.min(Math.abs(tx - p.x), 70 * dt);
            if (Math.abs(tx - p.x) < 1) {
              flashes.push({ x: G.cu.x, y: p.y, t: 0, col: '#d9822b', txt: '' });
              return false;
            }
            return true;
          }
          jiggle(p, dt, G.right.x0, G.right.x1, 0);
          return true;
        });
        // sulfate ions drift toward the zinc side while current flows
        const drift = m.I > 0 ? -(10 + 40 * Math.min(1, m.I / 0.32)) : 0;
        so.forEach((p) => {
          jiggle(p, dt, G.left.x0, G.right.x1, drift);
          if (drift < 0 && p.x <= G.left.x0 + 0.5) {
            p.x = G.right.x1 - rnd(0, 20);
            p.y = rnd(G.y0, G.y1);
          }
        });
        flashes.forEach((f) => (f.t += dt));
        flashes = flashes.filter((f) => f.t < 0.6);
      }

      /* ------------------------------------------------------------ drawing */
      function ion(x, y, col, sign, r) {
        const T = ctx.theme();
        g.save();
        g.fillStyle = col;
        g.beginPath();
        g.arc(x, y, r || 6, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = T.simBg;
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(x - 3, y);
        g.lineTo(x + 3, y);
        if (sign > 0) {
          g.moveTo(x, y - 3);
          g.lineTo(x, y + 3);
        }
        g.stroke();
        g.restore();
      }
      function drawCell(T, b, m) {
        const G = geo;
        K.panel(g, b.x, b.y, b.w, b.h, '');
        // liquid
        g.save();
        D.roundRect(g, G.bx, G.top, G.bw, G.bot - G.top, 18);
        g.clip();
        g.fillStyle = K.alpha(T.dark ? '#9fb3c8' : '#c9d6e2', T.dark ? 0.16 : 0.35);
        g.fillRect(G.bx, G.liq, G.mid - G.bx, G.bot - G.liq);
        g.fillStyle = K.alpha(CU_ION, (T.dark ? 0.12 : 0.1) + 0.32 * (1 - m.x));
        g.fillRect(G.mid, G.liq, G.bx + G.bw - G.mid, G.bot - G.liq);
        g.restore();
        // beaker outline
        g.save();
        g.strokeStyle = K.alpha(T.ink, 0.5);
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(G.bx, G.top);
        g.lineTo(G.bx, G.bot - 18);
        g.quadraticCurveTo(G.bx, G.bot, G.bx + 18, G.bot);
        g.lineTo(G.bx + G.bw - 18, G.bot);
        g.quadraticCurveTo(G.bx + G.bw, G.bot, G.bx + G.bw, G.bot - 18);
        g.lineTo(G.bx + G.bw, G.top);
        g.stroke();
        // porous barrier
        g.strokeStyle = K.alpha(T.muted, 0.9);
        g.lineWidth = 3;
        g.setLineDash([3, 5]);
        g.beginPath();
        g.moveTo(G.mid, G.liq - 8);
        g.lineTo(G.mid, G.bot - 2);
        g.stroke();
        g.restore();
        // electrodes
        g.save();
        const znGrad = g.createLinearGradient(G.zn.x, 0, G.zn.x + G.zn.w, 0);
        znGrad.addColorStop(0, '#8d96a3');
        znGrad.addColorStop(0.5, '#c4cad3');
        znGrad.addColorStop(1, '#8d96a3');
        g.fillStyle = znGrad;
        g.fillRect(G.zn.x, G.eTop, G.zn.w, G.eBot - G.eTop);
        const cuGrad = g.createLinearGradient(G.cu.x, 0, G.cu.x + G.cu.w, 0);
        cuGrad.addColorStop(0, '#a85a24');
        cuGrad.addColorStop(0.5, '#e3955a');
        cuGrad.addColorStop(1, '#a85a24');
        g.fillStyle = cuGrad;
        g.fillRect(G.cu.x, G.eTop, G.cu.w, G.eBot - G.eTop);
        g.restore();
        // particles
        so.forEach((p) => ion(p.x, p.y, SO4, -1, 5.5));
        zn.forEach((p) => ion(p.x, p.y, T.dark ? '#aeb7c4' : '#7d8794', 1, 5.5));
        cu.forEach((p) => ion(p.x, p.y, CU_ION, 1, 5.5));
        flashes.forEach((f) => {
          const k = 1 - f.t / 0.6;
          g.save();
          g.fillStyle = K.alpha(f.col, 0.7 * k);
          g.beginPath();
          g.arc(f.x, f.y, 4 + 8 * (1 - k), 0, Math.PI * 2);
          g.fill();
          g.restore();
          if (f.txt) D.label(g, f.txt, G.zn.x + G.zn.w / 2, f.y - 6 - 26 * (1 - k), { size: 10, bold: true, color: K.alpha(T.electron, k), align: 'center' });
        });
        // external circuit
        const xa = G.zn.x + G.zn.w / 2;
        const xc = G.cu.x + G.cu.w / 2;
        const yW = G.yW;
        const xm = (xa + xc) / 2;
        const open = load === 'open';
        // a click on the switch: open it, or close it onto the lamp
        const flipLoad = () => segL.pick(load === 'open' ? 'lamp' : 'open');
        // the zinc (−) side is the 0 V; current flows from the copper (+) round to the zinc, right to left
        D.wire(g, [[xa, G.eTop], [xa, yW], [xm - 46, yW]], { v: 0 });
        D.wire(g, [[xm + 46, yW], [xc, yW], [xc, G.eTop]], { v: m.V });
        if (open) {
          D.switch(g, xm - 46, yW, xm - 6, yW, { closed: false, len: 40, v: -m.V, toggle: flipLoad });
          D.wire(g, [[xm - 6, yW], [xm + 46, yW]]);
        } else if (load === 'lamp') {
          D.switch(g, xm - 46, yW, xm - 14, yW, { closed: true, len: 32, i: -m.I, toggle: flipLoad });
          D.wire(g, [[xm - 14, yW], [xm + 2, yW]]);
          D.lamp(g, xm + 16, yW, 14, Math.min(1, (m.I / 0.096) * (m.V / 0.96)), { v: -m.V, i: -m.I, ohms: m.R });
          D.wire(g, [[xm + 30, yW], [xm + 46, yW]]);
        } else {
          D.switch(g, xm - 46, yW, xm - 14, yW, { closed: true, len: 32, i: -m.I, toggle: flipLoad });
          D.resistor(g, xm - 14, yW, xm + 46, yW, { len: 40, ohms: m.R, v: -m.V, i: -m.I });
        }
        if (m.I > 0) D.flow(g, [[xc, G.eTop], [xc, yW], [xa, yW], [xa, G.eTop]], phase, { spacing: 22 });
        // terminal labels
        D.label(g, '−', xa - 16, G.eTop + 12, { size: 18, bold: true, color: T.neg, align: 'center' });
        D.label(g, '+', xc + 16, G.eTop + 12, { size: 18, bold: true, color: T.pos, align: 'center' });
        // voltmeter across the cell
        const lw = Math.min(130, b.w * 0.36);
        D.lcd(g, xm - lw / 2, yW + 18, lw, 30, m.V.toFixed(3) + ' V', { size: 16 });
        D.label(g, 'terminal voltage', xm, yW + 60, { align: 'center', size: 10.5, color: T.muted });
        D.label(g, LOADS[load].name, xm, yW - 22, { align: 'center', size: 11, color: T.muted, bold: true });
        // labels
        const small = b.w < 400;
        K.tag(g, small ? 'Zinc · anode' : 'Zinc anode (−)', G.zn.x - 2, G.top - 12, { size: 11, bold: true });
        K.tag(g, small ? 'Copper · cathode' : 'Copper cathode (+)', G.cu.x + G.cu.w + 2, G.top - 12, { size: 11, bold: true, align: 'right' });
        K.tag(g, small ? 'Zn→Zn²⁺+2e⁻' : 'Zn → Zn²⁺ + 2e⁻', G.left.x0 + 2, G.liq + 12, { size: small ? 10 : 11.5, mono: true, color: T.ink });
        K.tag(g, small ? 'Cu²⁺+2e⁻→Cu' : 'Cu²⁺ + 2e⁻ → Cu', G.right.x1 - 2, G.liq + 12, { size: small ? 10 : 11.5, mono: true, color: T.ink, align: 'right' });
        K.tag(g, 'ZnSO₄ solution', G.left.x1 - 2, G.bot - 14, { size: 10, color: T.muted, align: 'right' });
        K.tag(g, 'CuSO₄ solution', G.right.x0 + 2, G.bot - 14, { size: 10, color: T.muted });
        K.tag(g, 'porous barrier', G.mid, G.bot + 2, { size: 10, color: T.muted, align: 'center' });
        K.tag(g, small ? 'oxidation' : 'oxidation: loses electrons', G.left.x0 + 2, G.liq + 30, { size: 10, color: T.muted });
        K.tag(g, small ? 'reduction' : 'reduction: gains electrons', G.right.x1 - 2, G.liq + 30, { size: 10, color: T.muted, align: 'right' });
      }

      function drawSide(T, b, m) {
        K.panel(g, b.x, b.y, b.w, b.h, 'RUNNING DOWN');
        // bars
        const bx = b.x + 14;
        const bw = b.w - 28;
        K.bar(g, bx, b.y + 44, bw, 9, 1 - 0.72 * m.x, { color: '#9aa3b2', label: 'Zinc electrode left', value: Math.round((1 - 0.72 * m.x) * 100) + ' %' });
        K.bar(g, bx, b.y + 80, bw, 9, 1 - m.x, { color: CU_ION, label: 'Cu²⁺ ions left', value: Math.round((1 - m.x) * 100) + ' %' });
        // graph
        const r = { x: b.x + 44, y: b.y + 122, w: b.w - 44 - 16, h: b.h - 122 - 92 };
        const map = D.axes(g, r, { x: [0, 500], y: [0, 1.2], ticksX: b.w < 360 ? 4 : 5, ticksY: 4, fmtX: (v) => String(Math.round(v)), fmtY: (v) => v.toFixed(1), xLabel: 'charge delivered (mAh)', yLabel: 'volts' });
        // EMF curve for reference
        const emf = [];
        for (let i = 0; i <= 60; i++) {
          const x = Math.min(0.998, i / 60);
          emf.push([x * 500, 1.1 - 0.0128 * Math.log((1 + x) / (1 - x))]);
        }
        D.plot(g, map, emf, { color: T.muted, width: 1.4, dash: [5, 4] });
        if (trace.length > 1) D.plot(g, map, trace, { color: T.analog, width: 2.4 });
        D.dot(g, map.X(m.mAh), map.Y(m.V), 4.5, T.analog);
        const ly = b.y + b.h - 16;
        g.save();
        g.strokeStyle = T.analog;
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(bx, ly);
        g.lineTo(bx + 16, ly);
        g.stroke();
        g.strokeStyle = T.muted;
        g.setLineDash([5, 4]);
        g.lineWidth = 1.4;
        const w1 = D.label(g, 'terminal voltage', bx + 20, ly, { size: 11, color: T.muted });
        g.beginPath();
        g.moveTo(bx + 34 + w1, ly);
        g.lineTo(bx + 50 + w1, ly);
        g.stroke();
        g.restore();
        D.label(g, 'EMF', bx + 54 + w1, ly, { size: 11, color: T.muted });
        // ion key
        const ky = b.y + b.h - 40;
        const items = [['Zn²⁺', T.dark ? '#aeb7c4' : '#7d8794', 1], ['Cu²⁺', CU_ION, 1], ['SO₄²⁻', SO4, -1]];
        let kx = bx + 6;
        items.forEach(([t, col, s]) => {
          ion(kx, ky, col, s, 5.5);
          kx += 12 + D.label(g, t, kx + 10, ky, { size: 11, color: T.ink }) + 16;
        });
        if (b.w >= 300) D.label(g, 'ions', kx, ky, { size: 11, color: T.muted });
      }

      function narrate(m) {
        let md;
        if (m.dead && load === 'open') md = '**The cell is exhausted — yet the voltmeter still reads about ' + m.V.toFixed(2) + ' V.** With no current there is no drop across the huge internal resistance, so an open-circuit reading cannot tell you a cell is dead. Connect a load and watch the voltage collapse: always test a battery **under load**.';
        else if (m.dead) md = '**The cell is exhausted.** The copper ions are used up, so there is nothing left to accept electrons at the cathode. The internal resistance has soared and the terminal voltage has collapsed. A primary cell like this is finished; a rechargeable (secondary) cell could be driven backward by a charger.';
        else if (load === 'open') md = '**No external path.** A few electrons pile up on the zinc and the reaction stalls at once, so the cell keeps its stored energy. The voltmeter (which draws almost nothing) reads the full **EMF ≈ ' + m.E.toFixed(2) + ' V** — this is the open-circuit voltage.';
        else if (m.x > 0.9) md = '**Nearly flat.** With few copper ions left the internal resistance climbs steeply, so the terminal voltage sags fast: ' + m.V.toFixed(2) + ' V across the load, ' + (m.E - m.V).toFixed(2) + ' V lost inside the cell.';
        else md = 'Current ' + ctx.fmt(m.I, 'A') + '. Zinc atoms leave two electrons behind and enter the solution as **Zn²⁺**; the electrons go around the wire to the copper, where **Cu²⁺** ions collect them and plate out as copper. **Sulfate ions** cross the barrier toward the zinc to keep both halves neutral. The internal resistance (' + m.r.toFixed(1) + ' Ω) drops ' + (m.E - m.V).toFixed(2) + ' V inside the cell, so the load gets ' + m.V.toFixed(2) + ' V.';
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      let L = layout();
      geo = cellGeo(L.cell);
      seed();
      let lastW = c.W;

      function frame(dt) {
        const T = ctx.theme();
        L = layout();
        if (c.W !== lastW) {
          lastW = c.W;
          geo = cellGeo(L.cell);
          seed();
        }
        let m = model();
        if (dt > 0) {
          if (m.I > 0 && !m.dead) {
            const before = m.mAh;
            q = Math.min(Q0 * 0.999, q + m.I * dt * speed);
            m = model();
            if (!trace.length || m.mAh - trace[trace.length - 1][0] > 1 || Math.abs(m.V - trace[trace.length - 1][1]) > 0.01) trace.push([m.mAh, m.V]);
            else if (before === 0) trace.push([0, m.V]);
          }
          geo = cellGeo(L.cell);
          stepParticles(dt, m);
          phase += dt * (m.I > 0 ? 30 + 80 * Math.min(1, m.I / 0.32) : 0);
        }
        const f = K.fit(c, L.VW, L.VH);
        c.clear();
        g.save();
        g.translate(f.ox, f.oy);
        g.scale(f.s, f.s);
        drawCell(T, L.cell, m);
        drawSide(T, L.side, m);
        g.restore();
        roE.set(m.E.toFixed(3) + ' V');
        roV.set(m.V.toFixed(3) + ' V');
        roI.set(ctx.fmt(m.I, 'A'));
        roQ.set(m.mAh.toFixed(0) + ' mAh');
        narrate(m);
        ctx.emit(state());
      }

      const loop = ctx.loop((dt) => frame(dt));
      ctx.playbar(loop, { reset: () => fresh() });
      const segL = ctx.segmented({ label: 'External circuit', options: Object.keys(LOADS).map((k) => [k, LOADS[k].name]), value: load, onChange: (v) => { load = v; if (!trace.length || load !== 'open') trace.push([model().mAh, model().V]); loop.redraw(); } });
      const selS = ctx.select({ label: 'Chemistry speed', options: SPEEDS.map(([v, l]) => [String(v), l]), value: String(speed), onChange: (v) => (speed = Number(v)) });
      ctx.button('Fresh cell', () => { fresh(); loop.redraw(); }, 'small', 'reset');
      const roE = ctx.readout('EMF (open-circuit)');
      const roV = ctx.readout('Terminal voltage', { color: 'var(--c-analog)' });
      const roI = ctx.readout('Current');
      const roQ = ctx.readout('Charge delivered');
      function fresh() {
        q = 0;
        trace = [];
        flashes = [];
        geo = cellGeo(L.cell);
        seed();
        lastNote = '';
      }
      ctx.onSettings(() => { lastNote = ''; });

      function state() {
        const m = model();
        return { load, speed, E: m.E, r: m.r, R: m.R, I: m.I, V: m.V, mAh: m.mAh, used: m.x, dead: m.dead };
      }
      return {
        state,
        set(p) {
          if (p.load && LOADS[p.load]) { load = p.load; segL.set(load); }
          if (p.speed != null) { speed = Number(p.speed); selS.input.value = String(speed); }
          if (p.fresh) fresh();
          if (p.used != null) { q = Math.max(0, Math.min(0.999, Number(p.used))) * Q0; geo = cellGeo(L.cell); seed(); }
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
