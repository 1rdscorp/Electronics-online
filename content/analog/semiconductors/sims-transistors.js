/* Semiconductor devices — transistors:
 *   bjt-inside     NPN cross-section: injection, recombination, collection; regions; IC–VCE curves
 *   mosfet-inside  n-channel enhancement MOSFET: depletion, inversion channel, pinch-off; ID–VDS curves
 *   bjt-bench      common-emitter bench with base and collector meters (used by the bjt-beta-lab)
 */

/* ======================================================================
 * bjt-inside
 * Positions inside the die are stored as (u, v) fractions of the die box.
 * ==================================================================== */
EL.sim('bjt-inside', {
  title: 'Inside an NPN transistor',
  kind: 'animation',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'The emitter injects electrons into a thin base; a few recombine (that is the base current) and most are swept into the collector. Set VBE and VCE and watch IB, IC, β and the operating region.',
  howto:
    '* Raise $V_{BE}$ past about 0.6 V: the base–emitter junction becomes forward-biased and the emitter starts injecting electrons (bright dots) into the base.\n' +
    '* Follow an electron: it diffuses across the very thin base and is grabbed by the strong field of the reverse-biased base–collector junction (**E**), then leaves through the collector.\n' +
    '* Now and then an electron meets a hole in the base and **recombines**; the hole is replaced through the base lead. That trickle is the base current.\n' +
    '* Lower $V_{CE}$ below about 0.2 V to reach **saturation**, or drop $V_{BE}$ below 0.5 V for **cutoff**. Try **Base: thick** to see why real bases are made thin.\n\n' +
    'To make recombination visible, about 1 electron in 10 is shown recombining in the thin-base transistor. In the real device (β ≈ 100) it is about 1 in 100 — the readouts use the true numbers.',
  defaults: { VBE: 0.68, VCE: 5, base: 'thin' },
  create(root, params, ctx) {
    const K = EL.semiKit;
    const D = EL.draw;
    const c = ctx.canvas({
      get aspect() { return (root.clientWidth || 600) < 640 ? 0.6 : 1.7; },
      maxHeight: 500,
      minHeight: 360,
    });
    const g = c.g;
    let VBE = params.VBE == null ? 0.68 : params.VBE;
    let VCE = params.VCE == null ? 5 : params.VCE;
    let base = params.base === 'thick' ? 'thick' : 'thin';
    // thick base: 3.5 times wider, so the electron gradient across it (and with it I_C) is 3.5 times
    // smaller, and far more electrons recombine on the way (β falls from 100 to 4)
    const prm = () => ({ Is: base === 'thin' ? 1.6e-11 : 4.6e-12, n: 1.4, betaF: base === 'thin' ? 100 : 4, betaR: 2, VA: 60 });
    const nVt = 1.4 * K.VT;

    function region(v, vce) {
      if (v < 0.45) return 'cutoff';
      if (vce < 0.2) return 'saturation';
      return 'active';
    }
    function model() {
      const r = K.npn(prm(), VBE, VCE);
      r.beta = r.IB > 1e-12 ? r.IC / r.IB : 0;
      r.alpha = r.IE > 1e-12 ? r.IC / r.IE : 0;
      r.region = region(VBE, VCE);
      r.IRrel = Math.exp(-VCE / nVt);
      return r;
    }
    let m = model();

    // --------------------------------------------------------- geometry
    function geo(W, H) {
      const wide = W >= 640;
      const L = wide ? { x: 8, w: W * 0.6 - 8 } : { x: 6, w: W - 12 };
      const bandY = wide ? 22 : 36;
      const bandH = wide ? H * 0.27 : H * 0.19;
      const die = { x: L.x + 10, y: bandY + bandH, w: L.w - 20, h: wide ? H * 0.5 : H * 0.28 };
      const plot = wide ? { x: W * 0.6 + 58, y: 44, w: W * 0.4 - 58 - 14, h: H - 44 - 44 } : { x: 58, y: die.y + die.h + 70, w: W - 58 - 14, h: H - (die.y + die.h + 70) - 38 };
      const uE1 = 0.33;
      const bw = base === 'thin' ? 0.075 : 0.26;
      const uB1 = uE1 + bw;
      const wBE = 0.04 * Math.sqrt(Math.max(0.05, 0.75 - VBE) / 0.75);
      const wBC = 0.05 * Math.sqrt((0.75 + Math.max(-0.6, VCE - VBE)) / 0.75);
      let beB = wBE * 0.65, beE = wBE * 0.35;
      let bcB = wBC * 0.3, bcC = wBC * 0.7;
      const room = bw * 0.75;
      if (beB + bcB > room) {
        const k = room / (beB + bcB);
        beB *= k;
        bcB *= k;
      }
      return {
        wide, L, bandY, bandH, die, plot, uE1, uB1, bw,
        beL: uE1 - beE, beR: uE1 + beB, bcL: uB1 - bcB, bcR: uB1 + bcC,
        uEp: 0.16, uBp: uE1 + bw / 2, uCp: 0.8,
      };
    }

    // ------------------------------------------------------ carriers
    const bg = { e: [], h: [], c: [] };
    for (let k = 0; k < 40; k++) bg.e.push([Math.random(), Math.random(), Math.random() * 6.28]);
    for (let k = 0; k < 12; k++) bg.h.push([Math.random(), Math.random(), Math.random() * 6.28]);
    for (let k = 0; k < 18; k++) bg.c.push([Math.random(), Math.random(), Math.random() * 6.28]);
    let els = [];
    let hs = [];
    let flashes = [];
    const acc = {};
    let tAll = 0;
    const ph = { E: 0, B: 0, C: 0 };

    function moveTo(a, tu, tv, sp, dt, G) {
      const dx = (tu - a.u) * G.die.w, dy = (tv - a.v) * G.die.h;
      const d = Math.hypot(dx, dy);
      if (d <= sp * dt) {
        a.u = tu;
        a.v = tv;
        return true;
      }
      a.u += ((dx / d) * sp * dt) / G.die.w;
      a.v += ((dy / d) * sp * dt) / G.die.h;
      return false;
    }
    function callHole(e, G) {
      e.st = 'wait';
      hs.push({ u: G.uBp + K.rand(-0.01, 0.01), v: 0.02, target: e });
    }

    function step(dt, G) {
      if (!dt) return;
      tAll += dt;
      const active = m.region !== 'cutoff';
      const rE = VBE < 0.45 ? 0 : K.clamp(4 * Math.sqrt(m.IE / 1e-3), 0.3, 26);
      const pRec = base === 'thin' ? 0.1 : 0.2;
      const n = K.events(acc, 'inj', rE, dt);
      for (let k = 0; k < n && els.length < 70; k++) {
        els.push({ u: G.uEp + K.rand(-0.05, 0.05), v: 0.02, tv: K.rand(0.12, 0.92), st: 'em', rec: Math.random() < pRec, recF: K.rand(0.15, 0.85), trail: [] });
      }
      // saturation: the forward-biased collector junction injects back into the base
      if (active && m.region === 'saturation') {
        const nr = K.events(acc, 'rinj', rE * Math.min(1.2, m.IRrel * 2.2), dt);
        for (let k = 0; k < nr && els.length < 80; k++) {
          const v = K.rand(0.12, 0.92);
          els.push({ u: G.bcR + 0.01, v, tv: v, st: 'rinj', rec: true, recF: K.rand(0.2, 0.8), trail: [] });
        }
      }
      const pc = m.region === 'saturation' ? K.clamp(m.IC / Math.max(1e-12, m.IF), 0, 1) : 1;
      const baseLo = G.beR, baseHi = G.bcL;
      for (let i = els.length - 1; i >= 0; i--) {
        const e = els[i];
        if (e.st === 'em') {
          if (moveTo(e, G.beL - 0.003, e.tv, 150, dt, G)) e.st = 'base';
        } else if (e.st === 'base') {
          const drift = base === 'thin' ? 55 : 42;
          e.u += ((drift + K.rand(-60, 60)) * dt) / G.die.w;
          e.v = K.clamp(e.v + (K.rand(-70, 70) * dt) / G.die.h, 0.05, 0.95);
          if (e.u < G.beR) e.u = G.beR + 0.002;
          const recU = baseLo + e.recF * (baseHi - baseLo);
          if (e.rec && e.u >= recU) callHole(e, G);
          else if (e.u >= baseHi) {
            if (Math.random() < pc) e.st = 'sweep';
            else {
              e.u = baseHi - 0.01;
              callHole(e, G);
            }
          }
        } else if (e.st === 'sweep') {
          e.trail.push([e.u, e.v]);
          if (e.trail.length > 5) e.trail.shift();
          if (moveTo(e, G.bcR + 0.012, e.v, 420, dt, G)) {
            e.st = 'coll';
            e.trail = [];
          }
        } else if (e.st === 'coll') {
          if (moveTo(e, G.uCp + K.rand(-0.004, 0.004), 0.01, 140, dt, G)) els.splice(i, 1);
        } else if (e.st === 'rinj') {
          const tu = baseLo + e.recF * (baseHi - baseLo);
          if (moveTo(e, tu, e.v, 70, dt, G)) callHole(e, G);
        }
      }
      for (let i = hs.length - 1; i >= 0; i--) {
        const h = hs[i];
        const e = h.target;
        if (!els.includes(e)) {
          hs.splice(i, 1);
          continue;
        }
        if (moveTo(h, e.u, e.v, 110, dt, G)) {
          flashes.push({ u: e.u, v: e.v, t: 0 });
          els.splice(els.indexOf(e), 1);
          hs.splice(i, 1);
        }
      }
      flashes.forEach((f) => (f.t += dt / 0.6));
      flashes = flashes.filter((f) => f.t < 1);
      const sp = (I) => (I < 1e-7 ? 0 : 10 + 28 * Math.log10(1 + I / 1e-6));
      ph.E += sp(m.IE) * dt;
      ph.B += sp(m.IB) * dt;
      ph.C += sp(Math.max(0, m.IC)) * dt;
    }

    // --------------------------------------------------------- drawing
    function drawDie(T, G) {
      const { die } = G;
      const X = (u) => die.x + u * die.w;
      const Y = (v) => die.y + v * die.h;
      const nPlus = K.mix(T.ntype, T.electron, T.dark ? 0.28 : 0.2);
      K.block(g, X(0), die.y, X(G.uE1) - X(0), die.h, nPlus, T);
      K.block(g, X(G.uE1), die.y, X(G.uB1) - X(G.uE1), die.h, T.ptype, T);
      K.block(g, X(G.uB1), die.y, X(1) - X(G.uB1), die.h, T.ntype, T);
      // depletion layers
      g.save();
      g.fillStyle = K.rgba(T.simBg, T.dark ? 0.5 : 0.58);
      g.fillRect(X(G.beL), die.y, X(G.beR) - X(G.beL), die.h);
      g.fillRect(X(G.bcL), die.y, X(G.bcR) - X(G.bcL), die.h);
      g.strokeStyle = T.muted;
      g.setLineDash([3, 3]);
      g.lineWidth = 1;
      g.beginPath();
      [G.beL, G.beR, G.bcL, G.bcR].forEach((u) => { g.moveTo(X(u), die.y); g.lineTo(X(u), die.y + die.h); });
      g.stroke();
      g.restore();
      // ions in the depletion layers
      const is = 8;
      const ionCol = (u0, u1, sign) => {
        const w = X(u1) - X(u0);
        const nc = Math.max(1, Math.floor(w / 13));
        for (let k = 0; k < nc; k++) for (let j = 0; j < 6; j++) K.ion(g, X(u0) + ((k + 0.5) * w) / nc, Y((j + 0.5) / 6), is, sign, T, { alpha: 0.9 });
      };
      ionCol(G.beL, G.uE1, 1);
      ionCol(G.uE1, G.beR, -1);
      ionCol(G.bcL, G.uB1, -1);
      ionCol(G.uB1, G.bcR, 1);
      // background majority carriers (gently jiggling)
      const jig = (p, a) => Math.sin(tAll * 2 + p) * a;
      bg.e.forEach(([a, b, p]) => K.electron(g, X(0.015 + a * (G.beL - 0.03)) + jig(p, 2), Y(0.06 + b * 0.88) + jig(p * 1.7, 2), 3.2, T, { alpha: 0.55 }));
      const nh = base === 'thin' ? 4 : 12;
      bg.h.slice(0, nh).forEach(([a, b, p]) => K.hole(g, X(G.beR + 0.008 + a * Math.max(0.001, G.bcL - G.beR - 0.016)) + jig(p, 2), Y(0.08 + b * 0.84) + jig(p * 1.3, 2), 3.6, T, { alpha: 0.7 }));
      bg.c.forEach(([a, b, p]) => K.electron(g, X(G.bcR + 0.012 + a * (0.985 - G.bcR - 0.012)) + jig(p, 2), Y(0.06 + b * 0.88) + jig(p * 1.5, 2), 3.2, T, { alpha: 0.5 }));
      // field in the collector junction
      const fw = X(G.bcR) - X(G.bcL);
      if (fw > 26) {
        D.arrow(g, X(G.bcR) - 4, Y(0.7), X(G.bcL) + 4, Y(0.7), { color: T.field, width: 2.2, head: 8 });
        K.tag(g, 'E', (X(G.bcR) + X(G.bcL)) / 2, Y(0.7) - 12, T, { align: 'center', size: 11, bold: true, color: T.field });
      }
      // injected carriers
      els.forEach((e) => {
        e.trail.forEach(([u, v], k) => K.electron(g, X(u), Y(v), 3, T, { alpha: 0.15 + k * 0.08 }));
        K.electron(g, X(e.u), Y(e.v), 4.6, T, { glow: 10, color: e.st === 'rinj' ? K.mix(T.electron, T.warn, 0.35) : T.electron });
      });
      hs.forEach((h) => K.hole(g, X(h.u), Y(h.v), 4.6, T, { glow: 8 }));
      flashes.forEach((f) => K.flash(g, X(f.u), Y(f.v), f.t, T));
      // outline + pads
      g.save();
      g.strokeStyle = K.mix(T.silicon, T.ink, 0.35);
      g.lineWidth = 1.2;
      g.strokeRect(die.x + 0.5, die.y + 0.5, die.w - 1, die.h - 1);
      g.restore();
      const padH = 12;
      const pad = (u, w, lab) => K.metal(g, X(u) - w / 2, die.y - padH, w, padH, T, lab);
      pad(G.uEp, die.w * 0.14, 'E');
      pad(G.uBp, Math.max(16, Math.min(die.w * G.bw * 0.8, 40)), 'B');
      pad(G.uCp, die.w * 0.14, 'C');
      // region names
      const nm = (txt, sub, u0, u1, col) => {
        const cx = (X(u0) + X(u1)) / 2;
        const w = X(u1) - X(u0);
        if (w < K.textW(g, txt, 11, T, true) + 8) return false;
        K.tag(g, txt, cx, die.y + die.h - 22, T, { align: 'center', size: 11, bold: true, color: col });
        K.tag(g, sub, cx, die.y + die.h - 8, T, { align: 'center', size: 9.5, color: T.muted });
        return true;
      };
      nm('EMITTER n⁺', 'heavily doped', 0, G.uE1, T.electron);
      nm('COLLECTOR n', 'moderately doped', G.uB1, 1, T.electron);
      if (!nm('BASE p', base === 'thin' ? 'thin, light' : 'made thick here', G.uE1, G.uB1, T.hole)) {
        const bx = (X(G.uE1) + X(G.uB1)) / 2;
        K.tag(g, 'BASE p (thin)', bx, die.y + die.h + 13, T, { align: 'center', size: 11, bold: true, color: T.hole });
      }
      return { X, Y, padTop: die.y - padH };
    }

    function drawCircuit(T, G, P) {
      const xE = P.X(G.uEp), xB = P.X(G.uBp), xC = P.X(G.uCp);
      const yTop = G.bandY + 10;
      const yMid = G.bandY + G.bandH * 0.58;
      const top = P.padTop;
      D.wire(g, [[xE, top], [xE, yTop], [xC, yTop], [xC, top]]);
      D.wire(g, [[xE, yMid], [xB, yMid], [xB, top]]);
      D.dot(g, xE, yMid, 3.5);
      // the die's three leads, for the multimeter (the die is not a kit part): current out of each lead
      D.meterPin(g, xE, top, { i: m.IE });
      D.meterPin(g, xB, top, { i: -m.IB });
      D.meterPin(g, xC, top, { i: -m.IC });
      // batteries (+ toward base and collector)
      const bm = (xE + xB) / 2;
      g.save();
      g.fillStyle = T.simBg;
      g.fillRect(bm - 10, yMid - 3, 20, 6);
      g.restore();
      // each battery delivers its current out of its + terminal (i is − to + inside it, so negative here)
      D.battery(g, bm + 7, yMid, bm - 7, yMid, { volts: VBE, i: -m.IB });
      const bt = xE + (xC - xE) * 0.55;
      g.save();
      g.fillStyle = T.simBg;
      g.fillRect(bt - 10, yTop - 3, 20, 6);
      g.restore();
      D.battery(g, bt + 7, yTop, bt - 7, yTop, { volts: VCE, i: -m.IC });
      if (G.wide) {
        K.tag(g, 'V_{BE} = ' + VBE.toFixed(2) + ' V', bm, yMid - 26, T, { align: 'center', size: 11.5, mono: true, bold: true });
        K.tag(g, 'V_{CE} = ' + VCE.toFixed(2) + ' V', bt, yTop + 27, T, { align: 'center', size: 11.5, mono: true, bold: true });
      } else {
        // compact labels for phones: two lines over the base battery, beside the collector battery
        K.tag(g, 'V_{BE}', bm, yMid - 33, T, { align: 'center', size: 11, mono: true, bold: true });
        K.tag(g, VBE.toFixed(2) + ' V', bm, yMid - 19, T, { align: 'center', size: 11, mono: true, bold: true });
        K.tag(g, 'V_{CE} = ' + VCE.toFixed(2) + ' V', bt + 14, yTop - 14, T, { size: 11, mono: true, bold: true });
      }
      // currents
      if (m.IE > 1e-7) D.flow(g, [[xE, top], [xE, yMid]], ph.E, { spacing: 18, r: 3.2 });
      if (m.IC > 1e-7) D.flow(g, [[xE, yMid], [xE, yTop], [xC, yTop], [xC, top]], ph.C, { spacing: 20, r: 3.2 });
      if (m.IB > 1e-8) D.flow(g, [[xE, yMid], [xB, yMid], [xB, top]], ph.B, { spacing: 20, r: 3.2 });
      const yl = (yMid + top) / 2;
      K.tag(g, 'I_E', xE - 8, yl, T, { align: 'right', size: 11.5, bold: true, color: T.analog });
      K.tag(g, 'I_B', xB + 8, yl, T, { size: 11.5, bold: true, color: T.analog });
      K.tag(g, 'I_C', xC + 8, yl, T, { size: 11.5, bold: true, color: T.analog });
    }

    function drawPlot(T, G) {
      const r = G.plot;
      const p = prm();
      const fam = (v, vce) => K.npn(p, v, vce).IC;
      const icNow = Math.max(0, fam(VBE, 10));
      const sc = K.niceScale(Math.max(5e-3, icNow * 1.08), 4);
      const map = D.axes(g, r, { x: [0, 10], y: [0, sc.top], ticksX: 5, ticksY: sc.n, fmtY: (v) => EL.util.sig(v * 1000, 3), fmtX: (v) => EL.util.sig(v, 2) });
      D.label(g, 'Output characteristics', r.x - 40, r.y - 28, { size: 12, bold: true, color: T.ink });
      D.label(g, 'I_C (mA)', r.x - 40, r.y - 11, { size: 11, color: T.muted });
      D.label(g, 'V_{CE} (V)', r.x + r.w, r.y + r.h + 27, { size: 11, color: T.muted, align: 'right' });
      // saturation strip
      g.save();
      g.fillStyle = K.rgba(T.bad, 0.1);
      g.fillRect(map.X(0), r.y, map.X(0.2) - map.X(0) + 2, r.h);
      g.restore();
      const xs = [];
      for (let k = 0; k <= 80; k++) xs.push(0.05 + (k / 80) * 9.95);
      g.save();
      g.beginPath();
      g.rect(r.x, r.y - 2, r.w, r.h + 2);
      g.clip();
      const early = 1 + 10 / p.VA;
      const ibStep = K.niceScale(sc.top / early / p.betaF, 5).step;
      for (let k = 1; k <= 6; k++) {
        const ib = ibStep * k;
        if (ib * p.betaF * early > sc.top * 0.98) break;
        const v = nVt * Math.log((ib * p.betaF) / p.Is + 1);
        const pts = xs.map((x) => [x, fam(v, x)]);
        D.plot(g, map, pts, { color: T.muted, width: 1.2 });
        D.label(g, EL.util.sig(ib * 1e6, 3) + ' µA', r.x + r.w - 2, map.Y(fam(v, 10)) - 7, { size: 9.5, color: T.muted, align: 'right', mono: true });
      }
      if (m.region !== 'cutoff') D.plot(g, map, xs.map((x) => [x, fam(VBE, x)]), { color: T.accent, width: 2.4 });
      g.restore();
      const ox = map.X(VCE), oy = map.Y(K.clamp(m.IC, 0, sc.top));
      D.dot(g, ox, oy, 6.5, T.warn);
      D.dot(g, ox, oy, 2.6, T.simBg);
      D.label(g, 'curve labels: I_B', r.x + r.w, r.y - 11, { size: 9.5, color: T.muted, align: 'right' });
      K.tag(g, 'saturation', map.X(0.2) + 4, r.y + r.h * 0.45, T, { size: 10, color: T.bad });
      K.tag(g, 'cutoff (I_B = 0)', map.X(5), map.Y(0) - 8, T, { size: 10, color: T.muted, align: 'center' });
      K.tag(g, 'active', map.X(5.5), r.y + 10, T, { size: 10, color: T.good, align: 'center' });
    }

    let noteKey = '';
    function narrate() {
      const key = m.region + base;
      if (key === noteKey) return;
      noteKey = key;
      let md;
      if (m.region === 'cutoff') md = '**Cutoff.** $V_{BE}$ is below about 0.5 V, so the base–emitter junction is not forward-biased enough to inject electrons. $I_{B}$ ≈ 0 and $I_{C}$ ≈ 0: between collector and emitter the transistor is an **open switch**.';
      else if (m.region === 'saturation') md = '**Saturation.** $V_{CE}$ is so small that the base–collector junction is forward-biased as well. Some electrons are no longer collected and the collector even injects electrons back into the base (orange), so $I_{C}$ falls below β·$I_{B}$ and the base current grows. $V_{CE(sat)}$ is only about 0.1–0.2 V: the transistor is a **closed switch**.';
      else if (base === 'thick') md = '**A thick base.** Electrons now take much longer to cross the base, so many more of them meet a hole and recombine. The base current rises, the collector current falls and β collapses to about 4 (compare the readouts with the thin base at the same voltages). That is why real transistors have a base only about a micrometre thick.';
      else md = '**Active region.** The forward-biased base–emitter junction injects electrons into the base. The base is so thin and lightly doped that only a few recombine (the small **base current**); the rest reach the reverse-biased base–collector junction and its field sweeps them into the collector. So $I_C \\approx \\beta I_B$ and $I_E = I_B + I_C$. Changing $V_{CE}$ hardly changes $I_C$ — the flat lines on the graph.';
      ctx.note(md);
    }

    const roB = ctx.readout('Base current $I_B$', { color: 'var(--c-hole)' });
    const roC = ctx.readout('Collector current $I_C$', { color: 'var(--c-electron)' });
    const roE = ctx.readout('Emitter current $I_E$');
    const roBeta = ctx.readout('$\\beta = I_C / I_B$', { color: 'var(--c-accent)' });
    const roR = ctx.readout('Region');
    let betaSat = false;
    const loop = ctx.loop((dt) => {
      const T = ctx.theme();
      m = model();
      // in saturation the ratio is no longer the transistor's β, so the readout says so
      if ((m.region === 'saturation') !== betaSat) {
        betaSat = !betaSat;
        roBeta.label(betaSat ? '$I_C / I_B$ (below β)' : '$\\beta = I_C / I_B$');
      }
      const G = geo(c.W, c.H);
      step(dt, G);
      c.clear();
      const P = drawDie(T, G);
      drawCircuit(T, G, P);
      drawPlot(T, G);
      roB.set(EL.util.fmt(m.IB, 'A'));
      roC.set(EL.util.fmt(m.IC, 'A'));
      roE.set(EL.util.fmt(m.IE, 'A'));
      roBeta.set(m.region === 'cutoff' ? '—' : EL.util.sig(m.beta, 3));
      roR.set(m.region[0].toUpperCase() + m.region.slice(1));
      narrate();
      ctx.emit({ VBE, VCE, IB: m.IB, IC: m.IC, IE: m.IE, beta: m.beta, region: m.region });
    });
    ctx.playbar(loop, { reset: () => { els = []; hs = []; flashes = []; } });
    const slB = ctx.slider({ label: 'Base–emitter voltage $V_{BE}$', min: 0, max: 0.8, step: 0.005, value: VBE, fmt: (v) => v.toFixed(3) + ' V', onInput: (v) => { VBE = v; loop.redraw(); } });
    const slC = ctx.slider({ label: 'Collector–emitter voltage $V_{CE}$', min: 0.05, max: 10, step: 0.05, value: VCE, fmt: (v) => v.toFixed(2) + ' V', onInput: (v) => { VCE = v; loop.redraw(); } });
    const seg = ctx.segmented({ label: 'Base', options: [['thin', 'Thin (real)'], ['thick', 'Thick']], value: base, onChange: (v) => { base = v; els = []; hs = []; loop.redraw(); } });
    return {
      state: () => ({ VBE, VCE, base, IB: m.IB, IC: m.IC, IE: m.IE, beta: m.beta, region: m.region }),
      set(p) {
        if (p.VBE != null) { VBE = K.clamp(p.VBE, 0, 0.8); slB.set(VBE); }
        if (p.VCE != null) { VCE = K.clamp(p.VCE, 0.05, 10); slC.set(VCE); }
        if (p.base) { base = p.base === 'thick' ? 'thick' : 'thin'; seg.set(base); }
        m = model();
        loop.redraw();
      },
    };
  },
});

/* ======================================================================
 * mosfet-inside
 * ==================================================================== */
EL.sim('mosfet-inside', {
  title: 'Inside an n-channel MOSFET',
  kind: 'animation',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'Raise the gate voltage to push holes away and pull electrons into an inversion channel; raise the drain voltage to drive current and pinch the channel off. With the ID–VDS curves alongside.',
  howto:
    '* With $V_{GS} = 0$ there is no channel: source and drain are two n⁺ islands in p-type silicon, back-to-back PN junctions, so no current flows.\n' +
    '* Raise $V_{GS}$. The + charge on the gate pushes holes away from the surface (a depletion layer of fixed − ions forms). Past the **threshold voltage** $V_T$ it attracts enough electrons to form a thin n-type **inversion layer** — the channel.\n' +
    '* Raise $V_{DS}$ to drive electrons from source to drain. At small $V_{DS}$ the channel acts like a resistor (**ohmic region**). As $V_{DS}$ grows the channel gets thinner at the drain end until it **pinches off** at $V_{DS} = V_{GS} - V_T$; after that $I_D$ hardly grows (**saturation**).\n\n' +
    'The gate is insulated by the oxide, so the gate current is zero — the gate only sets up an electric field.',
  defaults: { VGS: 0, VDS: 2, VT: 2, k: 0.5e-3 },
  create(root, params, ctx) {
    const K = EL.semiKit;
    const D = EL.draw;
    const c = ctx.canvas({
      get aspect() { return (root.clientWidth || 600) < 640 ? 0.6 : 1.7; },
      maxHeight: 500,
      minHeight: 360,
    });
    const g = c.g;
    let VGS = params.VGS == null ? 0 : params.VGS;
    let VDS = params.VDS == null ? 2 : params.VDS;
    const VT = params.VT || 2;
    const kk = params.k || 0.5e-3;
    // channel-length modulation: past pinch-off I_D still creeps up about 1 % per volt. The ohmic
    // region and the pinch-off boundary follow the lesson's formulas exactly.
    const lam = 0.01;

    function idOf(vgs, vds) {
      const ov = vgs - VT;
      if (ov <= 0 || vds <= 0) return 0;
      if (vds < ov) return kk * (2 * ov * vds - vds * vds);
      return kk * ov * ov * (1 + lam * (vds - ov));
    }
    function regionOf(vgs, vds) {
      if (vgs <= VT) return 'cutoff';
      return vds < vgs - VT ? 'ohmic' : 'saturation';
    }
    let ID = idOf(VGS, VDS);
    let reg = regionOf(VGS, VDS);

    function geo(W, H) {
      const wide = W >= 640;
      const L = wide ? { x: 8, w: W * 0.6 - 8 } : { x: 6, w: W - 12 };
      const bandY = wide ? 22 : 36;
      const bandH = wide ? H * 0.25 : H * 0.18;
      const stack = 24;
      const dev = { x: L.x + 12, y: bandY + bandH + stack, w: L.w - 24, h: wide ? H * 0.5 : H * 0.28 };
      const plot = wide ? { x: W * 0.6 + 58, y: 44, w: W * 0.4 - 58 - 14, h: H - 44 - 44 } : { x: 58, y: dev.y + dev.h + 70, w: W - 58 - 14, h: H - (dev.y + dev.h + 70) - 38 };
      const xs1 = dev.x + dev.w * 0.3;
      const xd0 = dev.x + dev.w * 0.7;
      const wd = dev.h * 0.34;
      return { wide, L, bandY, bandH, dev, plot, xs1, xd0, wd, xS: dev.x + dev.w * 0.17, xD: dev.x + dev.w * 0.83, xG: (xs1 + xd0) / 2 };
    }

    // background carriers (fractions)
    const holes = [];
    for (let k = 0; k < 46; k++) holes.push([Math.random(), Math.random(), Math.random() * 6.28]);
    const wellE = [];
    for (let k = 0; k < 16; k++) wellE.push([Math.random(), Math.random(), Math.random() * 6.28]);
    let chan = []; // electrons in the channel: {f (0..1 along channel), y (0..1 across thickness), st}
    const acc = {};
    let tAll = 0;
    const ph = { D: 0 };

    const ov = () => Math.max(0, VGS - VT);
    const pinchF = () => (reg === 'saturation' ? 1 - Math.min(0.22, 0.045 * (VDS - ov())) : 1);
    // overdrive left at position f along the channel (gradual-channel picture)
    function qAt(f) {
      const o = ov();
      if (o <= 0) return 0;
      if (reg === 'saturation') {
        const fp = pinchF();
        return f >= fp ? 0 : o * Math.sqrt(Math.max(0, 1 - f / fp));
      }
      const v = VDS;
      return Math.sqrt(Math.max(0, o * o - f * (2 * o * v - v * v)));
    }

    function step(dt, G) {
      if (!dt) return;
      tAll += dt;
      const rate = ID > 1e-6 ? K.clamp(5 * Math.sqrt(ID / 1e-3), 0.6, 30) : 0;
      const n = K.events(acc, 'sp', rate, dt);
      for (let k = 0; k < n && chan.length < 90; k++) chan.push({ f: -0.02, y: Math.random(), st: 'ch', dy: 0, u: 0 });
      const Lch = G.xd0 - G.xs1;
      const thMax = 13;
      const fp = pinchF();
      for (let i = chan.length - 1; i >= 0; i--) {
        const e = chan[i];
        if (e.st === 'ch') {
          const th = Math.max(1.2, (qAt(Math.max(0, e.f)) / 4) * thMax);
          const v = K.clamp((40 + 30 * Math.sqrt(Math.max(0, VDS))) * (5 / (th + 3)), 18, 260);
          e.f += (v * dt) / Lch;
          if (reg === 'saturation' && e.f >= fp - 0.005) {
            e.st = 'spray';
            e.dy = K.rand(0, 14);
          } else if (e.f >= 1) {
            e.st = 'drain';
            e.u = 0;
          }
        } else if (e.st === 'spray') {
          e.f += (300 * dt) / Lch;
          if (e.f >= 1.02) {
            e.st = 'drain';
            e.u = 0;
          }
        } else if (e.st === 'drain') {
          e.u += dt * 1.6;
          if (e.u >= 1) chan.splice(i, 1);
        }
      }
      ph.D += (ID > 1e-7 ? 10 + 28 * Math.log10(1 + ID / 1e-6) : 0) * dt;
    }

    function drawDevice(T, G) {
      const { dev } = G;
      const sy0 = dev.y;
      // substrate
      K.block(g, dev.x, sy0, dev.w, dev.h, T.ptype, T);
      // gate depletion layer
      const dMax = dev.h * 0.26;
      const dDep = VGS <= 0 ? 0 : dMax * Math.sqrt(Math.min(VGS, VT) / VT);
      // drain depletion band
      const tDr = 4 + 5 * Math.sqrt(VDS + 0.7);
      const tSr = 4 + 5 * Math.sqrt(0.7);
      const nPlus = K.mix(T.ntype, T.electron, T.dark ? 0.28 : 0.2);
      const well = (x0, x1, t) => {
        g.save();
        g.beginPath();
        g.moveTo(x0 - t, sy0);
        g.lineTo(x0 - t, sy0 + G.wd - 10);
        g.quadraticCurveTo(x0 - t, sy0 + G.wd + t, x0 + 10, sy0 + G.wd + t);
        g.lineTo(x1 - 10, sy0 + G.wd + t);
        g.quadraticCurveTo(x1 + t, sy0 + G.wd + t, x1 + t, sy0 + G.wd - 10);
        g.lineTo(x1 + t, sy0);
        g.closePath();
        g.restore();
      };
      const sx0 = dev.x + dev.w * 0.05, dx1 = dev.x + dev.w * 0.95;
      g.save();
      g.fillStyle = K.rgba(T.simBg, T.dark ? 0.45 : 0.55);
      well(sx0, G.xs1, tSr);
      g.fill();
      well(G.xd0, dx1, tDr);
      g.fill();
      if (dDep > 0.5) g.fillRect(G.xs1, sy0, G.xd0 - G.xs1, dDep);
      g.restore();
      // holes, pushed below the depletion layer under the gate, hidden in depletion bands
      holes.forEach(([a, b, p]) => {
        const x = dev.x + 6 + a * (dev.w - 12);
        let y = sy0 + 6 + b * (dev.h - 12);
        const inS = x > sx0 - tSr - 2 && x < G.xs1 + tSr + 2 && y < sy0 + G.wd + tSr + 2;
        const inD = x > G.xd0 - tDr - 2 && x < dx1 + tDr + 2 && y < sy0 + G.wd + tDr + 2;
        if (inS || inD) return;
        if (x > G.xs1 && x < G.xd0) y = sy0 + dDep + 6 + (y - sy0 - 6) * ((dev.h - dDep - 12) / (dev.h - 12));
        K.hole(g, x + Math.sin(tAll * 2 + p) * 1.6, y + Math.cos(tAll * 1.7 + p) * 1.6, 3.8, T, { alpha: 0.75 });
      });
      // − ions in the gate depletion layer
      const ionTop = ov() > 0 ? 9 : 2;
      if (dDep - ionTop > 6) {
        const rowsN = Math.max(1, Math.floor((dDep - ionTop) / 11));
        const colsN = Math.floor((G.xd0 - G.xs1) / 14);
        for (let i = 0; i < colsN; i++) for (let j = 0; j < rowsN; j++) K.ion(g, G.xs1 + ((i + 0.5) * (G.xd0 - G.xs1)) / colsN, sy0 + ionTop + ((j + 0.5) * (dDep - ionTop)) / rowsN, 7.5, -1, T, { alpha: 0.85 });
      }
      // n+ wells
      g.save();
      well(sx0, G.xs1, 0);
      g.fillStyle = nPlus;
      g.fill();
      g.strokeStyle = K.mix(nPlus, T.ink, 0.3);
      g.lineWidth = 1;
      g.stroke();
      well(G.xd0, dx1, 0);
      g.fill();
      g.stroke();
      g.restore();
      wellE.forEach(([a, b, p]) => {
        const j = Math.sin(tAll * 2 + p) * 1.6;
        K.electron(g, sx0 + 6 + a * (G.xs1 - sx0 - 12) + j, sy0 + 12 + b * (G.wd - 22), 3.2, T, { alpha: 0.6 });
        K.electron(g, G.xd0 + 6 + a * (dx1 - G.xd0 - 12) - j, sy0 + 12 + b * (G.wd - 22), 3.2, T, { alpha: 0.6 });
      });
      // inversion channel
      const Lch = G.xd0 - G.xs1;
      const thMax = 13;
      if (ov() > 0) {
        g.save();
        g.beginPath();
        g.moveTo(G.xs1 - 2, sy0);
        const N = 60;
        for (let k = 0; k <= N; k++) {
          const f = k / N;
          const th = (qAt(f) / 4) * thMax;
          g.lineTo(G.xs1 + f * Lch, sy0 + Math.max(th, qAt(f) > 0 ? 1.5 : 0));
        }
        g.lineTo(G.xd0 + 2, sy0);
        g.closePath();
        g.fillStyle = K.rgba(T.electron, T.dark ? 0.45 : 0.32);
        g.fill();
        g.restore();
        if (reg === 'saturation') {
          const xp = G.xs1 + pinchF() * Lch;
          K.tag(g, 'pinch-off', xp, sy0 + 26, T, { align: 'center', size: 10.5, bold: true, color: T.warn });
          D.arrow(g, xp, sy0 + 17, xp, sy0 + 4, { color: T.warn, width: 1.5, head: 6 });
        }
      }
      chan.forEach((e) => {
        let x, y;
        if (e.st === 'drain') {
          x = G.xd0 + 8 + e.u * (G.xD - G.xd0 - 8);
          y = sy0 + 4 + (1 - e.u) * 6;
        } else {
          x = G.xs1 + K.clamp(e.f, -0.05, 1.05) * Lch;
          const th = Math.max(1.5, (qAt(K.clamp(e.f, 0, 1)) / 4) * thMax);
          y = sy0 + 2 + e.y * (e.st === 'spray' ? e.dy : th - 1);
        }
        K.electron(g, x, y, 3.6, T, { glow: 8 });
      });
      // oxide and gate
      const ox0 = G.xs1 - 8, ox1 = G.xd0 + 8;
      g.save();
      g.fillStyle = T.oxide;
      g.fillRect(ox0, sy0 - 7, ox1 - ox0, 7);
      g.strokeStyle = K.mix(T.oxide, T.ink, 0.35);
      g.lineWidth = 1;
      g.strokeRect(ox0 + 0.5, sy0 - 7 + 0.5, ox1 - ox0 - 1, 7);
      g.restore();
      K.metal(g, ox0, sy0 - 21, ox1 - ox0, 14, T);
      // + charges on the gate
      const np = Math.round(VGS * 2.6);
      for (let k = 0; k < np; k++) {
        const x = ox0 + ((k + 0.5) * (ox1 - ox0)) / np;
        D.label(g, '+', x, sy0 - 13, { align: 'center', bold: true, size: 12, color: T.pos });
      }
      // source / drain pads
      K.metal(g, G.xS - dev.w * 0.07, sy0 - 8, dev.w * 0.14, 8, T);
      K.metal(g, G.xD - dev.w * 0.07, sy0 - 8, dev.w * 0.14, 8, T);
      // body contact
      K.metal(g, dev.x, dev.y + dev.h, dev.w, 7, T);
      g.save();
      g.strokeStyle = K.mix(T.silicon, T.ink, 0.35);
      g.lineWidth = 1.2;
      g.strokeRect(dev.x + 0.5, sy0 + 0.5, dev.w - 1, dev.h - 1);
      g.restore();
      // labels
      K.tag(g, 'SOURCE n⁺', (sx0 + G.xs1) / 2, sy0 + G.wd * 0.55, T, { align: 'center', size: 10.5, bold: true, color: T.electron });
      K.tag(g, 'DRAIN n⁺', (G.xd0 + dx1) / 2, sy0 + G.wd * 0.55, T, { align: 'center', size: 10.5, bold: true, color: T.electron });
      K.tag(g, 'p-type substrate (body)', dev.x + dev.w / 2, dev.y + dev.h - 13, T, { align: 'center', size: 10.5, bold: true, color: T.hole });
      if (ov() > 0) K.tag(g, 'n channel', G.xG, sy0 + Math.max(dDep, 12) + 14, T, { align: 'center', size: 10.5, bold: true, color: T.electron });
      else if (dDep > 10) K.tag(g, 'depletion layer', G.xG, sy0 + dDep + 12, T, { align: 'center', size: 10.5, color: T.muted });
      if (G.xD - dev.w * 0.07 - (ox1 + 4) > K.textW(g, 'oxide', 10, T) + 4) D.label(g, 'oxide', ox1 + 4, sy0 - 3, { size: 10, color: T.muted });
      return { sy0, ox0, ox1 };
    }

    function drawCircuit(T, G, P) {
      const yTop = G.bandY + 10;
      const yMid = G.bandY + G.bandH * 0.55;
      const sTop = P.sy0 - 8;
      const gTop = P.sy0 - 21;
      D.wire(g, [[G.xS, sTop], [G.xS, yTop], [G.xD, yTop], [G.xD, sTop]]);
      D.wire(g, [[G.xS, yMid], [G.xG, yMid], [G.xG, gTop]]);
      D.dot(g, G.xS, yMid, 3.5);
      const bm = (G.xS + G.xG) / 2;
      g.save();
      g.fillStyle = T.simBg;
      g.fillRect(bm - 10, yMid - 3, 20, 6);
      g.fillRect(G.xS + (G.xD - G.xS) * 0.62 - 10, yTop - 3, 20, 6);
      g.restore();
      // the gate draws no current; the drain battery delivers I_D out of its + terminal
      D.battery(g, bm + 7, yMid, bm - 7, yMid, { volts: VGS, i: 0 });
      const bt = G.xS + (G.xD - G.xS) * 0.62;
      D.battery(g, bt + 7, yTop, bt - 7, yTop, { volts: VDS, i: -ID });
      if (G.wide) {
        K.tag(g, 'V_{GS} = ' + VGS.toFixed(2) + ' V', bm, yMid - 24, T, { align: 'center', size: 11.5, mono: true, bold: true });
        K.tag(g, 'V_{DS} = ' + VDS.toFixed(2) + ' V', bt, yTop + 27, T, { align: 'center', size: 11.5, mono: true, bold: true });
      } else {
        K.tag(g, 'V_{GS}', bm, yMid - 33, T, { align: 'center', size: 11, mono: true, bold: true });
        K.tag(g, VGS.toFixed(2) + ' V', bm, yMid - 19, T, { align: 'center', size: 11, mono: true, bold: true });
        K.tag(g, 'V_{DS} = ' + VDS.toFixed(2) + ' V', bt + 14, yTop - 14, T, { size: 11, mono: true, bold: true });
      }
      // ground on the source
      D.wire(g, [[G.xS, (yMid + sTop) / 2], [G.xS - 22, (yMid + sTop) / 2], [G.xS - 22, (yMid + sTop) / 2 + 6]]);
      D.ground(g, G.xS - 22, (yMid + sTop) / 2 + 14);
      if (ID > 1e-7) D.flow(g, [[G.xS, sTop], [G.xS, yTop], [G.xD, yTop], [G.xD, sTop]], ph.D, { spacing: 20, r: 3.2 });
      K.tag(g, 'I_G = 0', G.xG + 8, (yMid + gTop) / 2, T, { size: 11, bold: true, color: T.muted });
      K.tag(g, 'I_D', G.xD + 8, (yMid + sTop) / 2, T, { size: 11.5, bold: true, color: T.analog });
      D.label(g, 'S', G.xS + 10, sTop - 7, { align: 'center', bold: true, size: 12, color: T.ink });
      D.label(g, 'G', G.xG - 10, gTop - 7, { align: 'center', bold: true, size: 12, color: T.ink });
      D.label(g, 'D', G.xD + 12, sTop - 6, { align: 'center', bold: true, size: 12, color: T.ink });
    }

    function drawPlot(T, G) {
      const r = G.plot;
      const vmax = 8;
      const top = K.niceScale(idOf(6, vmax) * 1.02, 4);
      const map = D.axes(g, r, { x: [0, vmax], y: [0, top.top], ticksX: 4, ticksY: top.n, fmtY: (v) => EL.util.sig(v * 1000, 3), fmtX: (v) => EL.util.sig(v, 2) });
      D.label(g, 'Drain characteristics', r.x - 40, r.y - 28, { size: 12, bold: true, color: T.ink });
      D.label(g, 'I_D (mA)', r.x - 40, r.y - 11, { size: 11, color: T.muted });
      D.label(g, 'V_{DS} (V)', r.x + r.w, r.y + r.h + 27, { size: 11, color: T.muted, align: 'right' });
      const xs = [];
      for (let k = 0; k <= 100; k++) xs.push((k / 100) * vmax);
      g.save();
      g.beginPath();
      g.rect(r.x, r.y - 2, r.w, r.h + 2);
      g.clip();
      // boundary between ohmic and saturation: VDS = VGS − VT
      D.plot(g, map, xs.filter((x) => x <= 6 - VT + 0.01).map((x) => [x, kk * x * x]), { color: T.muted, width: 1.2, dash: [4, 4] });
      for (let v = VT + 1; v <= 6.001; v += 1) {
        D.plot(g, map, xs.map((x) => [x, idOf(v, x)]), { color: T.muted, width: 1.2 });
        D.label(g, v.toFixed(0) + ' V', r.x + r.w - 2, Math.max(r.y + 8, map.Y(idOf(v, vmax)) - 7), { size: 9.5, color: T.muted, align: 'right', mono: true });
      }
      if (VGS > VT) D.plot(g, map, xs.map((x) => [x, idOf(VGS, x)]), { color: T.accent, width: 2.4 });
      g.restore();
      const ox = map.X(Math.min(VDS, vmax)), oy = map.Y(ID);
      D.dot(g, ox, oy, 6.5, T.warn);
      D.dot(g, ox, oy, 2.6, T.simBg);
      D.label(g, 'curve labels: V_{GS}', r.x + r.w, r.y - 11, { size: 9.5, color: T.muted, align: 'right' });
      K.tag(g, 'ohmic', map.X(0.5), r.y + 12, T, { size: 10, color: T.muted });
      K.tag(g, 'saturation', map.X(6), map.Y(top.top * 0.64), T, { size: 10, color: T.muted, align: 'center' });
      K.tag(g, 'cutoff: V_{GS} < V_T = ' + VT + ' V', map.X(4), map.Y(0) - 9, T, { size: 9.5, color: T.muted, align: 'center' });
    }

    let noteKey = '';
    function narrate() {
      let key = reg;
      if (reg === 'cutoff') key += VGS > 0.3 ? 'dep' : 'zero';
      if (key === noteKey) return;
      noteKey = key;
      let md;
      if (key === 'cutoffzero') md = '**$V_{GS}$ = 0 — off.** Source and drain are n⁺ islands in p-type silicon: two back-to-back PN junctions. Whatever the polarity of $V_{DS}$ one of them is reverse-biased, so **$I_{D}$ = 0**.';
      else if (reg === 'cutoff') md = '**Below threshold.** The + charge on the gate repels the holes near the surface, leaving a **depletion layer** of fixed − ions. There are still too few free electrons to make a path, so $I_{D}$ ≈ 0 until $V_{GS}$ passes the [[threshold voltage]] ($V_T$ = ' + VT + ' V here).';
      else if (reg === 'ohmic') md = '**Ohmic region.** $V_{GS}$ > $V_{T}$ has pulled a thin sheet of electrons up to the surface — an **inversion layer** that joins source to drain. With a small $V_{DS}$ the channel behaves like a resistor whose value $V_{GS}$ controls: more gate voltage, thicker channel, lower resistance.';
      else md = '**Saturation.** The drain end of the channel is less inverted because the drain is more positive. Once $V_{DS} \\ge V_{GS} - V_T$ the channel **pinches off** there; electrons are shot across the short depleted gap into the drain. Further $V_{DS}$ barely raises $I_D$ (the pinch-off point creeps toward the source, which adds about 1 % per volt), so it now depends almost only on $V_{GS}$: $I_D \\approx k(V_{GS} - V_T)^2$.';
      ctx.note(md);
    }

    const roI = ctx.readout('Drain current $I_D$', { color: 'var(--c-electron)' });
    const roR = ctx.readout('Region');
    const roO = ctx.readout('Overdrive $V_{GS} - V_T$');
    const roRd = ctx.readout('Channel resistance $V_{DS}/I_D$');
    const roG = ctx.readout('Gate current $I_G$');
    let rdSat = false;
    const loop = ctx.loop((dt) => {
      const T = ctx.theme();
      ID = idOf(VGS, VDS);
      reg = regionOf(VGS, VDS);
      // in saturation V_DS/I_D keeps growing with V_DS: it is a ratio, not the resistance of a channel
      if ((reg === 'saturation') !== rdSat) {
        rdSat = !rdSat;
        roRd.label(rdSat ? '$V_{DS}/I_D$ (not a fixed resistance)' : 'Channel resistance $V_{DS}/I_D$');
      }
      const G = geo(c.W, c.H);
      step(dt, G);
      c.clear();
      const P = drawDevice(T, G);
      drawCircuit(T, G, P);
      drawPlot(T, G);
      roI.set(EL.util.fmt(ID, 'A'));
      roR.set(reg[0].toUpperCase() + reg.slice(1));
      roO.set((VGS - VT).toFixed(2).replace('-', '−') + ' V');
      // with a channel but no drain voltage the channel is still a resistor: 1 / (2k(V_GS − V_T))
      roRd.set(VGS <= VT ? '∞ (no channel)' : EL.util.ohm(ID > 1e-9 && VDS > 0 ? VDS / ID : 1 / (2 * kk * (VGS - VT))));
      roG.set('0 A');
      narrate();
      ctx.emit({ VGS, VDS, VT, k: kk, ID, region: reg });
    });
    ctx.playbar(loop, { reset: () => { chan = []; } });
    const slG = ctx.slider({ label: 'Gate–source voltage $V_{GS}$', min: 0, max: 6, step: 0.05, value: VGS, fmt: (v) => v.toFixed(2) + ' V', onInput: (v) => { VGS = v; loop.redraw(); } });
    const slD = ctx.slider({ label: 'Drain–source voltage $V_{DS}$', min: 0, max: 8, step: 0.05, value: VDS, fmt: (v) => v.toFixed(2) + ' V', onInput: (v) => { VDS = v; loop.redraw(); } });
    return {
      state: () => ({ VGS, VDS, VT, k: kk, ID: idOf(VGS, VDS), region: regionOf(VGS, VDS) }),
      set(p) {
        if (p.VGS != null) { VGS = K.clamp(p.VGS, 0, 6); slG.set(VGS); }
        if (p.VDS != null) { VDS = K.clamp(p.VDS, 0, 8); slD.set(VDS); }
        loop.redraw();
      },
    };
  },
});

/* ======================================================================
 * bjt-bench — common-emitter test circuit with meters (for bjt-beta-lab)
 * ==================================================================== */
EL.sim('bjt-bench', {
  title: 'Transistor current-gain bench',
  kind: 'bench',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'An NPN transistor with an adjustable base supply through RB and a collector supply through RC. Microammeter, milliammeter and voltmeter let you measure β and find saturation.',
  howto:
    '* Turn up $V_{BB}$ to push current into the base: $I_B = (V_{BB} - V_{BE})/R_B$ with $V_{BE} \\approx 0.65$ V.\n' +
    '* Read $I_B$ and $I_C$ and work out the DC current gain $\\beta = I_C / I_B$.\n' +
    '* Keep increasing $I_B$: $I_C$ rises in proportion until $R_C$ has nearly all of $V_{CC}$ across it. Then $V_{CE}$ falls to about 0.1 V and $I_C$ stops rising — the transistor is **saturated**.\n\n' +
    'The graph shows $I_C$ against $I_B$ for the present $V_{CC}$ and $R_C$. Its straight part has slope β; the flat part is the saturation current $I_{C(sat)} \\approx V_{CC}/R_C$.',
  defaults: { VBB: 0, RB: 100000, VCC: 12, RC: 1000 },
  create(root, params, ctx) {
    const K = EL.semiKit;
    const D = EL.draw;
    const c = ctx.canvas({
      get aspect() { const w = root.clientWidth || 600; return w < 720 ? (w < 480 ? 0.72 : 0.95) : 1.85; },
      maxHeight: 430,
      minHeight: 320,
    });
    const g = c.g;
    let VBB = params.VBB || 0;
    let RB = params.RB || 100000;
    let VCC = params.VCC == null ? 12 : params.VCC;
    let RC = params.RC || 1000;
    const P = { Is: 1e-14, n: 1, betaF: 150, betaR: 2, VA: 150 };

    function solve(vbb) {
      // inner: VCE for a given VBE; outer: VBE from the base loop
      const vceFor = (vbe) => {
        let lo = 0, hi = Math.max(VCC, 0.001);
        for (let k = 0; k < 50; k++) {
          const mid = (lo + hi) / 2;
          const ic = K.npn(P, vbe, mid).IC;
          if (VCC - ic * RC - mid > 0) lo = mid;
          else hi = mid;
        }
        return (lo + hi) / 2;
      };
      if (vbb <= 0.05) {
        const vce = vceFor(Math.max(0, vbb));
        const r = K.npn(P, Math.max(0, vbb), vce);
        return { VBE: Math.max(0, vbb), VCE: vce, IB: Math.max(0, r.IB), IC: Math.max(0, r.IC) };
      }
      let lo = 0, hi = Math.min(vbb, 1.0);
      let vce = VCC;
      for (let k = 0; k < 50; k++) {
        const mid = (lo + hi) / 2;
        vce = vceFor(mid);
        const ib = K.npn(P, mid, vce).IB;
        if (vbb - ib * RB - mid > 0) lo = mid;
        else hi = mid;
      }
      const vbe = (lo + hi) / 2;
      vce = vceFor(vbe);
      const r = K.npn(P, vbe, vce);
      return { VBE: vbe, VCE: vce, IB: Math.max(0, r.IB), IC: Math.max(0, r.IC) };
    }
    let op = solve(VBB);
    const regionOf = (o) => (o.IB < 2e-8 ? 'cutoff' : o.VCE < 0.25 ? 'saturation' : 'active');
    const state = () => ({ VBB, RB, VCC, RC, IB: op.IB, IC: op.IC, IE: op.IB + op.IC, VCE: op.VCE, VBE: op.VBE, beta: op.IB > 1e-9 ? op.IC / op.IB : 0, region: regionOf(op) });
    let curve = [];
    function buildCurve() {
      curve = [];
      const ibMax = 120e-6;
      for (let k = 0; k <= 48; k++) {
        const ib = (k / 48) * ibMax;
        const vbb = 0.62 + ib * RB;
        const o = solve(k === 0 ? 0 : vbb);
        curve.push([o.IB, o.IC]);
      }
    }
    function update() {
      op = solve(VBB);
      ctx.emit(state());
    }
    const phase = { b: 0, c: 0 };

    const meterBox = (x, y, w, h, title, text, col, T) => {
      g.save();
      D.roundRect(g, x, y, w, h, 8);
      g.fillStyle = T.panel;
      g.fill();
      g.strokeStyle = col;
      g.lineWidth = 1.5;
      g.stroke();
      g.restore();
      D.label(g, title, x + 8, y + 11, { size: 10, bold: true, color: col });
      D.lcd(g, x + 6, y + 19, w - 12, h - 25, text, { size: 14 });
    };

    function drawCircuit(T, r) {
      const yT = r.y + 26;
      const yB = r.y + r.h - 70;
      const yMidB = yT + (yB - yT) * 0.62;
      const bw = K.clamp(r.w * 0.17, 62, 84);
      // base supply on the left, collector supply on the right
      const xb = K.supplyBox(g, r.x + 4, yMidB, yB, bw, T, 'V_{BB}', VBB.toFixed(2) + ' V');
      const xcBox = r.x + r.w - bw - 16;
      const tx = r.x + r.w * 0.56;
      const ty = (yMidB + yB) / 2 - 6;
      const s = 20;
      const pins = K.npnSymbol(g, tx, ty, s, T);
      // base loop: +VBB → RB → µA meter → base
      const rbX0 = xb + 14, rbX1 = rbX0 + K.clamp(r.w * 0.16, 48, 80);
      const amB = (rbX1 + pins.b[0]) / 2;
      // wire potentials above ground (the meters drawn by the kit drop nothing); the transistor is drawn by the kit
      D.wire(g, [[xb, yMidB], [rbX0, yMidB]], { v: VBB });
      D.resistor(g, rbX0, yMidB, rbX1, yMidB, { label: 'R_B', value: EL.util.ohm(RB), len: Math.min(44, rbX1 - rbX0 - 6), ohms: RB, v: op.IB * RB, i: op.IB });
      D.wire(g, [[rbX1, yMidB], [amB - 14, yMidB]], { v: op.VBE });
      D.wire(g, [[amB + 14, yMidB], [pins.b[0] - 6, yMidB], [pins.b[0] - 6, pins.b[1]], [pins.b[0], pins.b[1]]], { v: op.VBE });
      K.meter(g, amB, yMidB, 'µA', T);
      // emitter to ground rail
      D.wire(g, [[pins.e[0], pins.e[1]], [pins.e[0], yB]]);
      D.wire(g, [[xb, yB], [xcBox + bw, yB]]);
      D.ground(g, pins.e[0] + 30, yB + 10);
      // collector: +VCC (top) → RC → mA meter → collector
      const xcT = xcBox + bw;
      K.supplyBox(g, xcBox, yT, yB, bw, T, 'V_{CC}', VCC.toFixed(1) + ' V');
      // supply terminals sit on its right edge — route around the top
      const topY = r.y + 8;
      D.wire(g, [[xcT, yT], [xcT + 6, yT], [xcT + 6, topY], [pins.c[0], topY]], { v: VCC });
      const rcY0 = topY + 4, rcY1 = rcY0 + K.clamp((pins.c[1] - topY) * 0.42, 34, 70);
      D.resistor(g, pins.c[0], rcY0, pins.c[0], rcY1, { len: Math.min(42, rcY1 - rcY0 - 4), ohms: RC, v: op.IC * RC, i: op.IC });
      K.sideLabel(g, pins.c[0] - 4, (rcY0 + rcY1) / 2, 'R_C', EL.util.ohm(RC), -1, T);
      const amC = (rcY1 + pins.c[1]) / 2;
      D.wire(g, [[pins.c[0], rcY1], [pins.c[0], amC - 14]], { v: op.VCE });
      D.wire(g, [[pins.c[0], amC + 14], [pins.c[0], pins.c[1]]], { v: op.VCE });
      K.meter(g, pins.c[0], amC, 'mA', T);
      D.wire(g, [[xcT, yB], [xcT + 6, yB]]);
      // voltmeter across C–E
      const vx = pins.c[0] + 46;
      const cN = (amC + 14 + pins.c[1]) / 2 + 4;
      D.dot(g, pins.c[0], cN, 3.2);
      D.wire(g, [[pins.c[0], cN], [vx, cN], [vx, ty - 14]], { width: 1.8, v: op.VCE });
      D.wire(g, [[vx, ty + 14], [vx, yB]], { width: 1.8 });
      D.dot(g, vx, yB, 3.2);
      K.meter(g, vx, ty, 'V', T);
      // current flow
      if (op.IB > 1e-7) D.flow(g, [[xb, yMidB], [pins.b[0] - 6, yMidB], [pins.b[0] - 6, pins.b[1]], [pins.b[0], pins.b[1]]], phase.b, { spacing: 22, r: 3 });
      if (op.IC > 1e-6) D.flow(g, [[xcT + 6, topY], [pins.c[0], topY], [pins.c[0], pins.c[1]]], phase.c, { spacing: 22, r: 3 });
      // the emitter current splits at the 0 V rail: I_B goes back to the base supply's − terminal (left),
      // I_C to the collector supply's − terminal (right, where the rail runs in behind the supply box)
      if (op.IC + op.IB > 1e-6) D.flow(g, [[pins.e[0], pins.e[1]], [pins.e[0], yB]], phase.c, { spacing: 22, r: 3 });
      if (op.IB > 1e-7) D.flow(g, [[pins.e[0], yB], [xb, yB]], phase.b, { spacing: 22, r: 3 });
      if (op.IC > 1e-6) D.flow(g, [[pins.e[0], yB], [xcBox, yB]], phase.c, { spacing: 22, r: 3 });
      D.label(g, 'B', pins.b[0] + 2, pins.b[1] - 9, { size: 10.5, bold: true, color: T.muted });
      D.label(g, 'C', pins.c[0] - 10, pins.c[1] + 2, { size: 10.5, bold: true, color: T.muted });
      D.label(g, 'E', pins.e[0] - 10, pins.e[1] - 2, { size: 10.5, bold: true, color: T.muted });
      // meter panel
      const my = r.y + r.h - 52;
      const mw = (r.w - 20) / 3;
      const fmtUA = (i) => (i * 1e6).toFixed(1) + ' µA';
      const fmtMA = (i) => (i * 1e3).toFixed(2) + ' mA';
      meterBox(r.x + 4, my, mw, 50, 'BASE  I_B', fmtUA(op.IB), T.hole, T);
      meterBox(r.x + 10 + mw, my, mw, 50, 'COLLECTOR  I_C', fmtMA(op.IC), T.electron, T);
      meterBox(r.x + 16 + 2 * mw, my, mw, 50, 'V_{CE}', op.VCE.toFixed(2) + ' V', T.accent, T);
    }

    function drawPlot(T, r) {
      const icSat = VCC / RC;
      const sc = K.niceScale(Math.max(icSat, 120e-6 * 150) * 1.05, 4);
      const map = D.axes(g, r, { x: [0, 120e-6], y: [0, sc.top], ticksX: 4, ticksY: sc.n, fmtX: (v) => EL.util.sig(v * 1e6, 3), fmtY: (v) => EL.util.sig(v * 1e3, 3) });
      D.label(g, 'I_C against I_B', r.x - 40, r.y - 28, { size: 12, bold: true, color: T.ink });
      D.label(g, 'I_C (mA)', r.x - 40, r.y - 11, { size: 11, color: T.muted });
      D.label(g, 'I_B (µA)', r.x + r.w, r.y + r.h + 27, { size: 11, color: T.muted, align: 'right' });
      g.save();
      g.beginPath();
      g.rect(r.x, r.y - 2, r.w, r.h + 2);
      g.clip();
      g.strokeStyle = T.bad;
      g.globalAlpha = 0.6;
      g.setLineDash([5, 4]);
      g.beginPath();
      g.moveTo(r.x, map.Y(icSat));
      g.lineTo(r.x + r.w, map.Y(icSat));
      g.stroke();
      g.restore();
      D.plot(g, map, curve, { color: T.accent, width: 2.2 });
      K.tag(g, 'I_{C(sat)} ≈ V_{CC}/R_C', r.x + r.w - 4, map.Y(icSat) - 11, T, { align: 'right', size: 10.5, color: T.bad });
      const ox = map.X(Math.min(op.IB, 120e-6)), oy = map.Y(op.IC);
      D.dot(g, ox, oy, 6.5, T.warn);
      D.dot(g, ox, oy, 2.6, T.simBg);
    }

    function layout(W, H) {
      if (W >= 720) return { circ: { x: 6, y: 6, w: W * 0.6 - 6, h: H - 12 }, plot: { x: W * 0.6 + 56, y: 44, w: W * 0.4 - 56 - 16, h: H - 44 - 44 } };
      const ch = H * 0.6;
      return { circ: { x: 4, y: 4, w: W - 8, h: ch - 4 }, plot: { x: 56, y: ch + 40, w: W - 56 - 16, h: H - ch - 40 - 38 } };
    }

    let noteKey = '';
    function narrate() {
      const reg = regionOf(op);
      if (reg === noteKey) return;
      noteKey = reg;
      ctx.note(
        reg === 'cutoff'
          ? '**Cutoff.** With $V_{BB}$ below about 0.6 V the base–emitter junction does not conduct: $I_{B}$ = 0, so $I_{C}$ = 0 and $V_{CE}$ equals $V_{CC}$.'
          : reg === 'active'
            ? '**Active region.** $I_C$ follows $I_B$: $I_C = \\beta I_B$. $V_{CE} = V_{CC} - I_C R_C$ is well above zero, so the transistor is acting as a current amplifier.'
            : '**Saturation.** $R_C$ now has almost all of $V_{CC}$ across it, so $V_{CE}$ has dropped to about 0.1 V and $I_C$ cannot rise any further — extra base current is wasted. Here $I_C < \\beta I_B$.'
      );
    }

    const roB = ctx.readout('Base current $I_B$', { color: 'var(--c-hole)' });
    const roC = ctx.readout('Collector current $I_C$', { color: 'var(--c-electron)' });
    const roV = ctx.readout('Collector–emitter $V_{CE}$');
    const roBeta = ctx.readout('$I_C / I_B$', { color: 'var(--c-accent)' });
    const loop = ctx.loop((dt) => {
      const T = ctx.theme();
      const sp = (I) => (I < 1e-8 ? 0 : 10 + 28 * Math.log10(1 + I / 1e-6));
      phase.b += sp(op.IB) * dt;
      phase.c += sp(op.IC) * dt;
      c.clear();
      const L = layout(c.W, c.H);
      drawCircuit(T, L.circ);
      drawPlot(T, L.plot);
      roB.set((op.IB * 1e6).toFixed(1) + ' µA');
      roC.set((op.IC * 1e3).toFixed(2) + ' mA');
      roV.set(op.VCE.toFixed(2) + ' V');
      // no ratio in cutoff: both meters read zero there
      roBeta.set(regionOf(op) !== 'cutoff' && op.IB >= 5e-8 ? EL.util.sig(op.IC / op.IB, 3) : '—');
      narrate();
    });
    const slB = ctx.slider({ label: 'Base supply $V_{BB}$', min: 0, max: 12, step: 0.01, value: VBB, fmt: (v) => v.toFixed(2) + ' V', onInput: (v) => { VBB = v; update(); loop.redraw(); } });
    const slC = ctx.slider({ label: 'Collector supply $V_{CC}$', min: 0, max: 15, step: 0.1, value: VCC, fmt: (v) => v.toFixed(1) + ' V', onInput: (v) => { VCC = v; buildCurve(); update(); loop.redraw(); } });
    const selRB = ctx.select({ label: 'Base resistor $R_B$', options: [[47000, '47 kΩ'], [100000, '100 kΩ'], [220000, '220 kΩ']], value: RB, onChange: (v) => { RB = Number(v); buildCurve(); update(); loop.redraw(); } });
    const selRC = ctx.select({ label: 'Collector resistor $R_C$', options: [[470, '470 Ω'], [1000, '1 kΩ'], [2200, '2.2 kΩ']], value: RC, onChange: (v) => { RC = Number(v); buildCurve(); update(); loop.redraw(); } });
    buildCurve();
    update();
    return {
      state,
      set(p) {
        if (p.VCC != null) { VCC = p.VCC; slC.set(VCC); }
        if (p.RB != null) { RB = Number(p.RB); selRB.input.value = String(RB); }
        if (p.RC != null) { RC = Number(p.RC); selRC.input.value = String(RC); }
        if (p.IB != null) {
          // find the VBB that gives the requested base current
          let lo = 0, hi = 15;
          for (let k = 0; k < 40; k++) {
            const mid = (lo + hi) / 2;
            if (solve(mid).IB < p.IB) lo = mid;
            else hi = mid;
          }
          VBB = Math.round(((lo + hi) / 2) * 100) / 100;
          slB.set(VBB);
        }
        if (p.VBB != null) { VBB = p.VBB; slB.set(VBB); }
        buildCurve();
        update();
        loop.redraw();
      },
    };
  },
});
