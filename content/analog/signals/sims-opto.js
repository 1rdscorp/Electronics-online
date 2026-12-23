/* Sims for "Optoelectronics: light in, light out": a solar cell's I–V curve and maximum power point,
 * inside an optocoupler, and an LED color explorer (content/analog/signals). */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.signalsKit;
  const SK = EL.semiKit;
  const TAU = Math.PI * 2;

  /** A tidy axis maximum at or above x. */
  function niceMax(x) {
    if (!(x > 0)) return 1;
    const e = Math.floor(Math.log10(x));
    for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 10]) {
      const v = Number((m * Math.pow(10, e)).toPrecision(3));
      if (v >= x * 0.9999) return v;
    }
    return Math.pow(10, e + 1);
  }
  /** A tick count that puts round numbers on an axis from 0 to max. */
  function niceTicks(max) {
    for (const n of [5, 4, 6, 8, 7, 3]) {
      const st = max / n;
      const e = Math.floor(Math.log10(st) + 1e-9);
      const m = Number((st / Math.pow(10, e)).toPrecision(4));
      if (m === 1 || m === 2 || m === 2.5 || m === 5) return n;
    }
    return 5;
  }
  const num = (v, n) => EL.util.sig(v, n || 3);

  /* ======================================================================== solar cell bench */
  EL.sim('solar-cell-iv', {
    title: 'Solar cell bench: I–V curve and maximum power point',
    kind: 'bench',
    category: 'analog',
    subcategory: 'semiconductors',
    description: 'A silicon solar cell or panel, lit by a sun you can dim, drives a load resistor. The operating point slides along the I–V curve as you change the load; find the maximum power point and see how irradiance, temperature and cells in series or parallel move the curve.',
    howto:
      '* The **I–V curve** (solid) shows every current and voltage the panel can deliver at this light and temperature. The **P–V curve** shows the power, $P = VI$, on the right-hand scale.\n' +
      '* The load resistor fixes the **load line** $I = V/R_L$; the panel works where the line crosses the curve. Change $R_L$ with the slider, or drag along the curve.\n' +
      '* **Go to MPP** picks the load that takes the most power. The shaded rectangle is $V_{mp} I_{mp}$; the dashed one is $V_{oc} I_{sc}$; their ratio is the **fill factor**.\n' +
      '* Dim the sun or heat the cells and compare with the faint reference curve (1000 W/m², 25 °C). Try 36 cells in series (a typical “12 V” panel) and two strings in parallel.\n' +
      '* The model is a standard single-diode cell (36 cm², about 15 % efficient); real panels differ in detail, not in shape.',
    defaults: { G: 1000, T: 25, ns: 36, np: 1, RL: 10 },
    create(root, params, ctx) {
      const U = EL.util;
      const c = ctx.canvas({ height: (w) => (w >= 760 ? 450 : 660) });
      const g = c.g;
      const RMIN = 0.01, RMAX = 1000, NPOS = 500;
      const NS = [1, 4, 36, 72], NP = [1, 2, 3];
      let G = U.clamp(params.G == null ? 1000 : Number(params.G), 0, 1000);
      let Tc = U.clamp(params.T == null ? 25 : Number(params.T), -10, 70);
      let ns = NS.includes(Number(params.ns)) ? Number(params.ns) : 36;
      let np = NP.includes(Number(params.np)) ? Number(params.np) : 1;
      let RL = U.clamp(Number(params.RL) || 10, RMIN, RMAX);
      let cell, ref, op, ax, curve = [], refCurve = [];
      const photons = [];
      let flowPh = 0, spawn = 0, geoNow = null, drag = false;

      function configure() {
        ref = K.solar({ G: 1000, T: 25, ns, np });
        const cold = K.solar({ G: 1000, T: -10, ns, np });
        const hot = K.solar({ G: 1000, T: 70, ns, np });
        ax = { V: niceMax(cold.Voc * 1.02), I: niceMax(hot.Isc * 1.06), P: niceMax(cold.Pmp * 1.08) };
        refCurve = sample(ref);
      }
      function sample(m) {
        const out = [];
        if (!(m.Voc > 0)) return out;
        for (let k = 0; k <= 140; k++) {
          const v = (m.Voc * k) / 140;
          out.push([v, Math.max(0, k === 140 ? 0 : m.I(v))]);
        }
        return out;
      }
      function compute() {
        cell = K.solar({ G, T: Tc, ns, np });
        op = cell.withLoad(RL);
        curve = sample(cell);
        ctx.emit(api.state());
      }
      function region() {
        if (!(G > 0)) return 'dark';
        if (op.P >= 0.95 * cell.Pmp) return 'knee';
        return op.V < cell.Vmp ? 'current' : 'voltage';
      }
      const r4 = (v, n) => Number(v.toPrecision(n || 4));
      const api = {
        state: () => ({
          G, T: Tc, RL, ns, np,
          V: r4(op.V), I: r4(op.I), P: r4(op.P),
          Voc: r4(cell.Voc), Isc: r4(cell.Isc), Vmp: r4(cell.Vmp), Imp: r4(cell.Imp), Pmp: r4(cell.Pmp),
          FF: r4(cell.FF, 3), eff: r4(cell.eff, 3), Rmp: isFinite(cell.Rmp) ? r4(cell.Rmp) : null,
          pctMpp: cell.Pmp > 0 ? r4((100 * op.P) / cell.Pmp, 3) : 0, region: region(),
        }),
        set(p) {
          if (p.G != null) { G = U.clamp(Number(p.G), 0, 1000); slG.set(G); }
          if (p.T != null) { Tc = U.clamp(Number(p.T), -10, 70); slT.set(Tc); }
          let conf = false;
          if (p.ns != null && NS.includes(Number(p.ns))) { ns = Number(p.ns); segS.set(String(ns)); conf = true; }
          if (p.np != null && NP.includes(Number(p.np))) { np = Number(p.np); segP.set(String(np)); conf = true; }
          if (conf) configure();
          if (p.RL != null) setRL(Number(p.RL), false);
          if (p.mpp) { compute(); setRL(cell.Rmp, false); }
          compute();
          loop.redraw();
        },
        destroy() {},
      };
      function setRL(v, emit) {
        RL = U.clamp(isFinite(v) ? v : RMAX, RMIN, RMAX);
        slR.set(K.logPos(RL, RMIN, RMAX, NPOS));
        if (emit !== false) { compute(); loop.redraw(); }
      }

      function geo(W, H) {
        if (W >= 760) {
          const cw = Math.min(330, W * 0.36);
          return { wide: true, sch: { x: 8, y: 8, w: cw, h: H - 16 }, plot: { x: cw + 62, y: 40, w: W - cw - 62 - 62, h: H - 40 - 52 } };
        }
        return { wide: false, sch: { x: 8, y: 8, w: W - 16, h: 290 }, plot: { x: 58, y: 346, w: W - 58 - 60, h: H - 346 - 50 } };
      }

      /* ----- the circuit: sun, panel, load */
      function drawCircuit(T, b, dt) {
        const side = b.w >= 520; // value boxes in a column beside the circuit
        const cw = side ? b.w - 130 : b.w;
        const s = Math.min(cw / 320, (side ? b.h - 4 : b.h - 70) / 300, 1.25);
        const ox = b.x + (cw - 320 * s) / 2;
        const P = (x, y) => [ox + x * s, b.y + y * s];
        const [sx, sy] = P(56, 48);
        const [cx, cm] = P(128, 190);
        const half = 42 * s;
        const yTop = P(0, 104)[1], yBot = P(0, 276)[1];
        const rx = P(262, 0)[0];
        const realP = D.realParts(g);
        K.sun(g, sx, sy, 20 * s, G / 1000, T);
        D.label(g, G + ' W/m²', sx + 20 * s + 22, sy - 6, { size: 11.5, bold: true, color: T.muted, mono: true });
        // photons from the sun to the panel
        spawn += dt * 9 * (G / 1000);
        while (spawn >= 1) {
          spawn -= 1;
          const tx = cx - 18 * s + Math.random() * 36 * s, ty = cm - 26 * s + Math.random() * 52 * s;
          photons.push({ x: sx + 10, y: sy + 10, tx, ty, k: 0 });
        }
        const pc = T.dark ? '#ffd257' : '#e09a00';
        for (let i = photons.length - 1; i >= 0; i--) {
          const q = photons[i];
          q.k += dt * 1.1;
          if (q.k >= 1 || photons.length > 40) { photons.splice(i, 1); continue; }
          const x = q.x + (q.tx - q.x) * q.k, y = q.y + (q.ty - q.y) * q.k;
          K.photon(g, x, y, Math.atan2(q.ty - q.y, q.tx - q.x), pc, Math.min(1, (1 - q.k) * 3), T, 14);
        }
        // wires
        D.wire(g, [[cx, cm - half], [cx, yTop], [rx, yTop], [rx, cm - 40 * s]]);
        D.wire(g, [[rx, cm + 40 * s], [rx, yBot], [cx, yBot], [cx, cm + half]]);
        // the panel (a PV cell symbol, or a picture of a panel with real parts)
        if (realP) {
          const pw = 62 * s, ph = 2 * half - 12;
          g.save();
          D.roundRect(g, cx - pw / 2, cm - ph / 2, pw, ph, 4);
          g.fillStyle = '#1c3466';
          g.fill();
          g.lineWidth = 3;
          g.strokeStyle = '#b9c0c8';
          g.stroke();
          g.strokeStyle = 'rgba(160,190,240,0.55)';
          g.lineWidth = 1;
          g.beginPath();
          for (let k = 1; k < 3; k++) { g.moveTo(cx - pw / 2 + (k * pw) / 3, cm - ph / 2); g.lineTo(cx - pw / 2 + (k * pw) / 3, cm + ph / 2); }
          for (let k = 1; k < 4; k++) { g.moveTo(cx - pw / 2, cm - ph / 2 + (k * ph) / 4); g.lineTo(cx + pw / 2, cm - ph / 2 + (k * ph) / 4); }
          g.stroke();
          g.restore();
          D.wire(g, [[cx, cm - half], [cx, cm - ph / 2]]);
          D.wire(g, [[cx, cm + ph / 2], [cx, cm + half]]);
        } else {
          D.wire(g, [[cx, cm - half], [cx, cm - 6]]);
          D.wire(g, [[cx, cm + 6], [cx, cm + half]]);
          g.save();
          g.strokeStyle = T.wire;
          g.lineCap = 'round';
          g.lineWidth = 2.6;
          g.beginPath();
          g.moveTo(cx - 17, cm - 6); g.lineTo(cx + 17, cm - 6);
          g.stroke();
          g.lineWidth = 4.5;
          g.beginPath();
          g.moveTo(cx - 9, cm + 6); g.lineTo(cx + 9, cm + 6);
          g.stroke();
          g.lineWidth = 1.6;
          g.strokeStyle = T.ink;
          g.beginPath();
          g.arc(cx, cm, 28, 0, TAU);
          g.stroke();
          g.restore();
          [0, 11].forEach((d) => D.arrow(g, cx - 54 + d * 0.3, cm - 40 + d, cx - 26, cm - 16 + d * 0.6, { color: pc, width: 1.8, head: 7 }));
        }
        D.label(g, '+', cx + 34, cm - 14, { size: 14, bold: true, color: T.pos });
        D.meterPart(g, 'source', cx, cm - half, cx, cm + half, { type: 'dc', v: op.V, i: -op.I, label: 'panel' });
        D.label(g, (ns === 1 ? '1 cell' : ns + ' cells') + (np > 1 ? ' × ' + np + ' strings' : ''), cx - 36 * s, cm + half + 12, { align: 'right', size: 11, color: T.muted });
        D.resistor(g, rx, cm - 40 * s, rx, cm + 40 * s, { ohms: RL, v: op.V, i: op.I, label: 'R_L = ' + K.eng(RL, 'Ω') });
        // conventional current around the loop
        flowPh += dt * 70 * Math.min(1, op.I / Math.max(0.2, ax.I * 0.6));
        if (op.I > 1e-4) D.flow(g, [[cx, cm - half], [cx, yTop], [rx, yTop], [rx, yBot], [cx, yBot], [cx, cm + half]], flowPh, { spacing: 24, r: 3.2 });
        // value boxes
        const boxes = [['Voltage', K.eng(op.V, 'V'), T.analog], ['Current', K.eng(op.I, 'A'), T.analog], ['Power', K.eng(op.P, 'W'), T.accent]];
        if (side) {
          const bw = 112, bh = 42, bx = b.x + b.w - bw - 6, by0 = b.y + (b.h - 3 * bh - 16) / 2;
          boxes.forEach(([t, v, col], k) => K.valueBox(g, bx, by0 + k * (bh + 8), bw, bh, t, v, col, T));
        } else {
          const bw = Math.min(96, (b.w - 24) / 3), bh = 42, by = b.y + b.h - bh - 4;
          const bx0 = b.x + (b.w - 3 * bw - 16) / 2;
          boxes.forEach(([t, v, col], k) => K.valueBox(g, bx0 + k * (bw + 8), by, bw, bh, t, v, col, T));
        }
      }

      /* ----- I–V and P–V curves */
      function drawPlot(T, r) {
        const fmt = (v) => (v === 0 ? '0' : num(v, 3));
        const map = D.axes(g, r, { x: [0, ax.V], y: [0, ax.I], ticksX: niceTicks(ax.V), ticksY: niceTicks(ax.I), fmtX: fmt, fmtY: fmt, xLabel: 'panel voltage V (V)', yLabel: 'current I (A)' });
        const YP = (p) => r.y + r.h - (p / ax.P) * r.h;
        // right-hand power scale
        const nP = niceTicks(ax.P);
        for (let j = 0; j <= nP; j++) {
          const p = (ax.P * j) / nP;
          D.label(g, fmt(p), r.x + r.w + 6, YP(p), { size: 10.5, color: T.accent, mono: true });
        }
        D.label(g, 'power P (W)', r.x + r.w + 4, r.y - 10, { align: 'right', size: 12, color: T.accent });
        g.save();
        g.beginPath();
        g.rect(r.x, r.y - 2, r.w, r.h + 2);
        g.clip();
        if (G > 0) {
          // fill-factor rectangles
          g.fillStyle = K.alpha(T.analog, T.dark ? 0.16 : 0.1);
          g.fillRect(map.X(0), map.Y(cell.Imp), map.X(cell.Vmp) - map.X(0), map.Y(0) - map.Y(cell.Imp));
          g.strokeStyle = K.alpha(T.muted, 0.7);
          g.setLineDash([4, 4]);
          g.lineWidth = 1.2;
          g.strokeRect(map.X(0), map.Y(cell.Isc), map.X(cell.Voc) - map.X(0), map.Y(0) - map.Y(cell.Isc));
          g.setLineDash([]);
        }
        // reference curve
        const isRef = G === 1000 && Tc === 25;
        if (!isRef) D.plot(g, map, refCurve, { color: K.alpha(T.muted, 0.55), width: 1.6, dash: [5, 4] });
        // load line
        const vEnd = Math.min(ax.V, ax.I * RL);
        D.plot(g, map, [[0, 0], [vEnd, vEnd / RL]], { color: T.muted, width: 1.4, dash: [7, 5] });
        if (curve.length) {
          D.plot(g, { X: map.X, Y: YP }, curve.map(([v, i]) => [v, v * i]), { color: T.accent, width: 2.2 });
          D.plot(g, map, curve, { color: T.analog, width: 2.8 });
        }
        g.restore();
        // load-line label where it leaves the plot
        const lx = map.X(vEnd * 0.82), ly = map.Y((vEnd * 0.82) / RL);
        D.label(g, 'load line', lx + (vEnd < ax.V * 0.5 ? 8 : -6), ly + (vEnd < ax.V * 0.5 ? 0 : -12), { align: vEnd < ax.V * 0.5 ? 'left' : 'right', size: 10.5, color: T.muted, bg: K.alpha(T.simBg, 0.8), pad: 2 });
        if (G > 0) {
          // MPP markers
          const diamond = (x, y, col) => {
            g.save();
            g.fillStyle = col;
            g.strokeStyle = T.simBg;
            g.lineWidth = 1.5;
            g.beginPath();
            g.moveTo(x, y - 7); g.lineTo(x + 7, y); g.lineTo(x, y + 7); g.lineTo(x - 7, y);
            g.closePath();
            g.fill();
            g.stroke();
            g.restore();
          };
          const mx = map.X(cell.Vmp), my = map.Y(cell.Imp), pmy = YP(cell.Pmp);
          K.dashed(g, mx, Math.min(my, pmy), mx, r.y + r.h, K.alpha(T.good, 0.6), [3, 4], 1.2);
          diamond(mx, pmy, T.accent);
          diamond(mx, my, T.good);
          D.label(g, 'MPP ' + K.eng(cell.Pmp, 'W'), mx, pmy - 14, { align: 'center', size: 11, bold: true, color: T.accent, bg: K.alpha(T.simBg, 0.85), pad: 2 });
          // Voc and Isc
          D.label(g, 'V_{oc} ' + K.eng(cell.Voc, 'V'), map.X(cell.Voc) - 4, map.Y(0) - 12, { align: 'right', size: 10.5, color: T.analog, bold: true, bg: K.alpha(T.simBg, 0.85), pad: 2 });
          D.label(g, 'I_{sc} ' + K.eng(cell.Isc, 'A'), r.x + 6, map.Y(cell.Isc) - 11, { size: 10.5, color: T.analog, bold: true, bg: K.alpha(T.simBg, 0.85), pad: 2 });
          // operating point
          const px = map.X(op.V), py = map.Y(op.I);
          g.save();
          g.fillStyle = T.simBg;
          g.strokeStyle = T.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(px, py, 6.5, 0, TAU);
          g.fill();
          g.stroke();
          g.restore();
          D.dot(g, map.X(op.V), YP(op.P), 4.5, T.ink);
        } else {
          D.label(g, 'no light: no current, no voltage', r.x + r.w / 2, r.y + r.h / 2, { align: 'center', size: 13, bold: true, color: T.muted });
        }
        if (!isRef) D.label(g, '- - reference: 1000 W/m², 25 °C', r.x + r.w - 6, r.y + 10, { align: 'right', size: 10.5, color: T.muted, bg: K.alpha(T.simBg, 0.85), pad: 2 });
        return map;
      }

      const roVoc = ctx.readout('Open-circuit $V_{oc}$', { color: 'var(--c-analog)' });
      const roIsc = ctx.readout('Short-circuit $I_{sc}$', { color: 'var(--c-analog)' });
      const roMpp = ctx.readout('Maximum power', { color: 'var(--c-accent)' });
      const roFF = ctx.readout('Fill factor');
      const roLoad = ctx.readout('Load takes');
      let noteKey = '';
      function narrate() {
        const reg = region();
        const key = reg + (Tc >= 50 ? 'hot' : '') + (G > 0 && G < 400 ? 'dim' : '');
        if (key === noteKey) return;
        noteKey = key;
        let md = {
          dark: '**No light, no power.** With the sun at zero no photons make carriers, so the cell is just a large silicon diode: no current and no voltage.',
          current: '**Left of the knee the panel behaves like a current source.** The current stays close to $I_{sc}$ whatever the load, so a small $R_L$ gets a small voltage and little power. Raise $R_L$ toward the knee.',
          knee: '**At the knee: the maximum power point.** Here $V \\times I$ is as large as it gets; the load matches $R_{mp} = V_{mp}/I_{mp}$. A solar charger with **MPPT** (maximum power point tracking) keeps nudging its input to stay here as the light and temperature change.',
          voltage: '**Right of the knee the panel behaves like a voltage source.** The voltage stays close to $V_{oc}$ but the current falls away fast, so a large $R_L$ also wastes most of the available power.',
        }[reg];
        if (/dim/.test(key)) md += ' In weak light the **current** falls in proportion to the irradiance, but the voltage drops only a little: it depends on the logarithm of the light.';
        if (/hot/.test(key)) md += ' Hot cells lose **voltage** (about −2.2 mV per °C per cell), so a panel in summer sun gives less power than the same panel on a cold bright day.';
        ctx.note(md);
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        const Gm = geo(c.W, c.H);
        geoNow = Gm;
        c.clear();
        drawCircuit(T, Gm.sch, Math.min(dt || 0, 0.1));
        Gm.map = drawPlot(T, Gm.plot);
        roVoc.set(K.eng(cell.Voc, 'V'));
        roIsc.set(K.eng(cell.Isc, 'A'));
        roMpp.set(G > 0 ? K.eng(cell.Pmp, 'W') + ' at ' + K.eng(cell.Vmp, 'V') : '0 W');
        roFF.set(G > 0 ? num(cell.FF, 3) : '—');
        roLoad.set(K.eng(op.P, 'W') + (G > 0 ? ' (' + Math.round((100 * op.P) / cell.Pmp) + ' % of max)' : ''));
        narrate();
      });

      // drag along the curve: pick the operating voltage, and with it the load
      function pick(p) {
        const Gm = geoNow;
        if (!Gm || !Gm.map || !(G > 0)) return;
        const r = Gm.plot;
        const v = U.clamp(((p.x - r.x) / r.w) * ax.V, 0, cell.Voc * 0.999);
        const i = cell.I(v);
        setRL(i > 1e-6 ? v / i : RMAX);
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const r = geoNow && geoNow.plot;
        if (!r || p.x < r.x - 10 || p.x > r.x + r.w + 10 || p.y < r.y - 10 || p.y > r.y + r.h + 10) return;
        drag = true;
        c.cv.setPointerCapture && c.cv.setPointerCapture(e.pointerId);
        pick(p);
        e.preventDefault();
      });
      c.cv.addEventListener('pointermove', (e) => {
        const p = c.pos(e);
        if (drag) return pick(p);
        const r = geoNow && geoNow.plot;
        c.cv.style.cursor = r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h ? 'crosshair' : '';
      });
      const end = () => { drag = false; };
      c.cv.addEventListener('pointerup', end);
      c.cv.addEventListener('pointercancel', end);

      const slG = ctx.slider({ label: 'Irradiance', min: 0, max: 1000, step: 50, value: G, fmt: (v) => Math.round(v) + ' W/m²', onInput: (v) => { G = v; compute(); loop.redraw(); } });
      const slT = ctx.slider({ label: 'Cell temperature', min: -10, max: 70, step: 5, value: Tc, fmt: (v) => Math.round(v) + ' °C', onInput: (v) => { Tc = v; compute(); loop.redraw(); } });
      const segS = ctx.segmented({ label: 'Cells in series', options: NS.map((n) => [String(n), String(n)]), value: String(ns), onChange: (v) => { ns = Number(v); configure(); compute(); setRL(cell.Rmp * 0.6); } });
      const segP = ctx.segmented({ label: 'Strings in parallel', options: NP.map((n) => [String(n), String(n)]), value: String(np), onChange: (v) => { np = Number(v); configure(); compute(); setRL(cell.Rmp * 0.6); } });
      const slR = ctx.slider({ label: 'Load resistance $R_L$', min: 0, max: NPOS, step: 1, value: K.logPos(RL, RMIN, RMAX, NPOS), fmt: (p) => K.eng(K.logVal(p, RMIN, RMAX, NPOS), 'Ω'), onInput: (p) => { RL = K.logVal(p, RMIN, RMAX, NPOS); compute(); loop.redraw(); } });
      ctx.button('Go to MPP', () => { setRL(cell.Rmp); });
      configure();
      compute();
      return api;
    },
  });

  /* ======================================================================== inside an optocoupler */
  const RLS = [100, 470, 1000, 4700, 10000];
  EL.sim('optocoupler-inside', {
    title: 'Inside an optocoupler: light across an insulating gap',
    kind: 'animation',
    category: 'analog',
    subcategory: 'semiconductors',
    description: 'An infrared LED shines across a clear insulating gap onto a phototransistor. Follow the photons into the transistor, where each one frees an electron–hole pair and the transistor’s gain multiplies the tiny photocurrent; set the LED current, the current transfer ratio and the load, and pulse the input to see how the load sets the speed.',
    howto:
      '* The **input side** (left) and the **output side** (right) share no wire at all: only light crosses the gap inside the package, so the two sides can sit hundreds or thousands of volts apart.\n' +
      '* Set the **LED current** $I_F$. The collector current is $I_C = \\text{CTR} \\times I_F$, until the load resistor limits it: then the transistor is **saturated** and $V_{out}$ sits near 0.2 V.\n' +
      '* The inset shows the transistor from inside: a photon absorbed near the base–collector junction frees an electron–hole pair; the hole left in the base lets the emitter send many more electrons across (only a few are drawn — the real gain is a few hundred).\n' +
      '* In **pulsed** mode the input switches at 2 kHz and the scope shows the input and $V_{out}$. A larger $R_L$ needs less collector current for a full swing, but the edges get slower, and a saturated transistor adds a delay before it turns off. The edge model is a simple time constant typical of a general-purpose part.',
    defaults: { mode: 'steady', IF: 0.01, CTR: 1, RL: 1000, on: true },
    create(root, params, ctx) {
      const U = EL.util;
      const c = ctx.canvas({ height: (w) => (w >= 760 ? Math.round(250 * Math.min(w / 800, 1.15) + 250) : Math.round(250 * (w / 800) + 470)) });
      const g = c.g;
      const VIN = 5, VCC = 5, VF = 1.2, VSAT = 0.2, BETA = 300, FP = 2000;
      let mode = params.mode === 'pulsed' ? 'pulsed' : 'steady';
      let IF = U.clamp(Number(params.IF) || 0.01, 0.001, 0.02);
      let CTR = [0.5, 1, 2].includes(Number(params.CTR)) ? Number(params.CTR) : 1;
      let RL = RLS.includes(Number(params.RL)) ? Number(params.RL) : 1000;
      let on = params.on !== false;
      let tr = 0; // real time in pulsed mode (s)
      const photons = [], parts = [];
      let flowIn = 0, flowOut = 0, spawn = 0, spawnIn = 0;

      const R1 = () => (VIN - VF) / IF;
      const Isat = () => (VCC - VSAT) / RL;
      const tau = () => 1.5e-6 + RL * 4e-9;
      const ICon = () => Math.min(CTR * IF, Isat());
      /** Collector current at real time t in pulsed mode (periodic steady state, then clipped at saturation). */
      function icPulsed(t) {
        const h = 0.5 / FP, ta = tau();
        const e = Math.exp(-h / ta);
        const lin = CTR * IF;
        const x0 = (lin * e) / (1 + e), x1 = lin / (1 + e);
        const ph = ((t % (2 * h)) + 2 * h) % (2 * h);
        const v = ph < h ? lin + (x0 - lin) * Math.exp(-ph / ta) : x1 * Math.exp(-(ph - h) / ta);
        return Math.min(v, Isat());
      }
      const pulseOn = (t) => ((t * FP) % 1 + 1) % 1 < 0.5;
      function inst() {
        if (mode === 'pulsed') {
          const o = pulseOn(tr);
          return { on: o, IF: o ? IF : 0, IC: icPulsed(tr) };
        }
        return { on, IF: on ? IF : 0, IC: on ? ICon() : 0 };
      }
      function riseTime() {
        // 10–90 % of the output swing, the slower of the two edges, found numerically from the pulsed model
        const h = 0.5 / FP, N = 4000;
        const top = icPulsed(h * 0.999), bot = icPulsed(2 * h * 0.999);
        const sw = top - bot;
        if (!(sw > 0)) return 0;
        const edge = (t0, up) => {
          let a = null, b = null;
          for (let k = 0; k <= N; k++) {
            const t = t0 + (k / N) * h;
            const v = (icPulsed(t) - bot) / sw;
            const x = up ? v : 1 - v;
            if (a == null && x >= 0.1) a = t;
            if (b == null && x >= 0.9) { b = t; break; }
          }
          return a != null && b != null ? b - a : h;
        };
        return Math.max(edge(0, true), edge(h, false));
      }
      const r4 = (v) => Number(v.toPrecision(4));
      const api = {
        state: () => {
          const s = inst();
          return {
            mode, on: s.on, IF, CTR, RL, VCC, R1: r4(R1()), IC: r4(s.IC), Vout: r4(VCC - s.IC * RL),
            ICon: r4(ICon()), VoutOn: r4(VCC - ICon() * RL), sat: CTR * IF >= Isat(), Iphoto: r4((CTR * IF) / BETA),
            tau: r4(tau()), tr: r4(riseTime()),
          };
        },
        set(p) {
          if (p.mode) { mode = p.mode === 'pulsed' ? 'pulsed' : 'steady'; segM.set(mode); }
          if (p.IF != null) { IF = U.clamp(Number(p.IF), 0.001, 0.02); slI.set(IF * 1000); }
          if (p.CTR != null && [0.5, 1, 2].includes(Number(p.CTR))) { CTR = Number(p.CTR); segC.set(String(CTR)); }
          if (p.RL != null && RLS.includes(Number(p.RL))) { RL = Number(p.RL); segR.set(String(RL)); }
          if (p.on != null) { on = !!p.on; tgOn.input.checked = on; }
          showCtl();
          changed();
        },
        destroy() {},
      };
      function changed() {
        ctx.emit(api.state());
        loop.redraw();
      }

      function geo(W, H) {
        const s = Math.min(W / 800, 1.15);
        const top = 250 * s;
        if (W >= 760) {
          const hw = (W - 30) / 2;
          return { s, ox: (W - 800 * s) / 2, inset: { x: 10, y: top + 10, w: hw, h: H - top - 20 }, plot: { x: 20 + hw + 46, y: top + 30, w: hw - 56, h: H - top - 30 - 46 } };
        }
        return { s, ox: (W - 800 * s) / 2, inset: { x: 10, y: top + 10, w: W - 20, h: 220 }, plot: { x: 56, y: top + 260, w: W - 56 - 16, h: H - top - 260 - 44 } };
      }

      /* ----- the schematic */
      function drawSchematic(T, Gm, s0, dt) {
        const s = Gm.s;
        const P = (x, y) => [Gm.ox + x * s, y * s];
        const pk = { x: P(300, 0)[0], y: P(0, 55)[1], w: 200 * s, h: 180 * s };
        // package body
        g.save();
        D.roundRect(g, pk.x, pk.y, pk.w, pk.h, 10);
        g.fillStyle = K.alpha(T.panel, T.dark ? 0.7 : 0.9);
        g.fill();
        g.strokeStyle = T.line;
        g.lineWidth = 2;
        g.stroke();
        g.restore();
        D.label(g, 'optocoupler package', pk.x + pk.w / 2, pk.y - 10, { align: 'center', size: 11, bold: true, color: T.muted });
        const [gx] = P(397, 0);
        K.dashed(g, gx, pk.y + 8, gx, pk.y + pk.h - 8, K.alpha(T.accent, 0.8), [5, 4], 1.6);
        D.label(g, 'insulating gap', gx, pk.y + pk.h - 12, { align: 'center', size: 10.5, bold: true, color: T.accent, bg: K.alpha(T.panel, 0.9), pad: 2 });
        // input side
        const yA = P(0, 90)[1], yK = P(0, 200)[1];
        const [bx] = P(50, 0);
        const byT = P(0, 118)[1], byB = P(0, 172)[1];
        const [swA] = P(78, 0), [swB] = P(128, 0), [rA] = P(150, 0), [rB] = P(244, 0);
        const [pA] = P(300, 0), [lx] = P(342, 0);
        const ylT = P(0, 116)[1], ylB = P(0, 174)[1];
        D.wire(g, [[bx, byT], [bx, yA], [swA, yA]]);
        D.switch(g, swA, yA, swB, yA, { closed: s0.on, v: s0.on ? 0 : VIN, i: s0.IF, iClosed: mode === 'steady' && !s0.on ? IF : undefined, toggle: mode === 'steady' ? () => tgOn.flip() : undefined, label: mode === 'pulsed' ? 'input (2 kHz)' : 'input' });
        D.wire(g, [[swB, yA], [rA, yA]]);
        D.resistor(g, rA, yA, rB, yA, { ohms: R1(), v: s0.IF * R1(), i: s0.IF, label: 'R_1 = ' + K.eng(R1(), 'Ω') });
        D.wire(g, [[rB, yA], [pA, yA], [lx, yA], [lx, ylT]]);
        D.diode(g, lx, ylT, lx, ylB, { led: true, v: s0.IF > 0 ? VF : 0, i: s0.IF, on: s0.IF > 0, onColor: K.waveColor(700) });
        D.wire(g, [[lx, ylB], [lx, yK], [pA, yK], [bx, yK], [bx, byB]]);
        D.battery(g, bx, byT, bx, byB, { v: VIN, i: -s0.IF, label: VIN + ' V' });
        D.label(g, 'input side', P(150, 0)[0], P(0, 226)[1], { align: 'center', size: 11, bold: true, color: T.muted });
        // phototransistor
        const tx = P(452, 0)[0], ty = P(0, 145)[1], ts = 22 * Math.min(1, s * 1.05);
        const cxl = tx + ts * 0.42, bxl = tx - ts * 0.32;
        g.save();
        g.strokeStyle = T.wire;
        g.fillStyle = T.simBg;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(tx, ty, ts, 0, TAU);
        g.fill();
        g.stroke();
        g.lineWidth = 2.4;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(bxl, ty - ts * 0.22); g.lineTo(cxl, ty - ts * 0.62); g.lineTo(cxl, ty - ts - 10);
        g.moveTo(bxl, ty + ts * 0.22); g.lineTo(cxl, ty + ts * 0.62); g.lineTo(cxl, ty + ts + 10);
        g.stroke();
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(bxl, ty - ts * 0.5); g.lineTo(bxl, ty + ts * 0.5);
        g.stroke();
        g.restore();
        D.arrow(g, bxl + (cxl - bxl) * 0.2, ty + ts * 0.22 + ts * 0.08, bxl + (cxl - bxl) * 0.8, ty + ts * 0.22 + ts * 0.32, { color: T.wire, width: 2.4, head: 8 });
        const cTop = [cxl, ty - ts - 10], eBot = [cxl, ty + ts + 10];
        const [pC] = P(500, 0);
        // output side
        const [rlx] = P(604, 0), yR = P(0, 22)[1];
        const [vx] = P(722, 0), vyT = P(0, 112)[1], vyB = P(0, 166)[1];
        const [ox] = P(668, 0);
        D.wire(g, [cTop, [cxl, yA], [pC, yA], [rlx, yA]]);
        D.wire(g, [[rlx, yA], [ox, yA]]);
        D.resistor(g, rlx, yR, rlx, yA, { ohms: RL, v: s0.IC * RL, i: s0.IC, label: 'R_L = ' + K.eng(RL, 'Ω') });
        D.wire(g, [[rlx, yR], [vx, yR], [vx, vyT]]);
        D.battery(g, vx, vyT, vx, vyB, { v: VCC, i: -s0.IC, label: VCC + ' V' });
        D.wire(g, [eBot, [cxl, yK], [pC, yK], [vx, yK], [vx, vyB]]);
        D.ground(g, P(604, 0)[0], yK + 8);
        D.meterPin(g, cTop[0], cTop[1], { i: -s0.IC, v: VCC - s0.IC * RL });
        D.meterPin(g, eBot[0], eBot[1], { i: s0.IC, v: 0 });
        D.dot(g, rlx, yA, 3.2);
        D.dot(g, ox, yA, 3.6, T.simBg);
        g.save();
        g.strokeStyle = T.wire;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(ox, yA, 3.6, 0, TAU);
        g.stroke();
        g.restore();
        D.label(g, 'V_{out} = ' + K.eng(VCC - s0.IC * RL, 'V'), ox + 2, yA + 16, { align: 'right', size: 11.5, bold: true, color: T.trace2 });
        D.label(g, 'output side', P(690, 0)[0], P(0, 226)[1], { align: 'center', size: 11, bold: true, color: T.muted });
        // pins
        [[pA, yA, '1'], [pA, yK, '2'], [pC, yA, '5'], [pC, yK, '4']].forEach(([x, y, n]) => {
          g.save();
          g.fillStyle = T.metal;
          g.fillRect(x - 4, y - 4, 8, 8);
          g.restore();
          D.label(g, n, x + (x < gx ? 10 : -10), y + 12, { align: 'center', size: 9.5, color: T.muted, mono: true });
        });
        // photons across the gap
        const ir = K.waveColor(900);
        spawnIn += dt * s0.IF * 1500;
        while (spawnIn >= 1) {
          spawnIn -= 1;
          photons.push({ x0: lx + 16, y0: ty - 14 + Math.random() * 28, x1: bxl - 4, y1: ty - 8 + Math.random() * 16, k: 0 });
        }
        for (let i = photons.length - 1; i >= 0; i--) {
          const q = photons[i];
          q.k += dt * 1.6;
          if (q.k >= 1 || photons.length > 30) { photons.splice(i, 1); continue; }
          K.photon(g, q.x0 + (q.x1 - q.x0) * q.k, q.y0 + (q.y1 - q.y0) * q.k, Math.atan2(q.y1 - q.y0, q.x1 - q.x0), ir, 1, T, 14);
        }
        if (s0.IF > 0) D.label(g, 'infrared', (lx + bxl) / 2 - 4, ty - 30, { align: 'center', size: 10, color: T.muted });
        // current flow (conventional)
        flowIn += dt * 60 * (s0.IF / 0.02);
        flowOut += dt * 60 * Math.min(1.5, s0.IC / 0.02 + (s0.IC > 0 ? 0.15 : 0));
        if (s0.IF > 1e-6) D.flow(g, [[bx, byT], [bx, yA], [rB, yA], [lx, yA], [lx, ylT]], flowIn, { spacing: 22, r: 3 });
        if (s0.IC > 1e-6) D.flow(g, [[vx, vyT], [vx, yR], [rlx, yR], [rlx, yA], [cxl, yA], cTop], flowOut, { spacing: 22, r: 3 });
        return { tx, ty };
      }

      /* ----- inside the phototransistor */
      function drawInset(T, r, s0, dt) {
        K.panel(g, r.x, r.y, r.w, r.h, {});
        D.label(g, 'Inside the phototransistor', r.x + 10, r.y + 14, { size: 12, bold: true, color: T.ink });
        const x0 = r.x + 46, x1 = r.x + r.w - 46, y0 = r.y + 56, y1 = r.y + r.h - 40;
        const wE = (x1 - x0) * 0.24, wB = (x1 - x0) * 0.2;
        const xb = x0 + wE, xc = xb + wB;
        const dep = Math.min(26, (x1 - x0) * 0.07);
        g.save();
        g.fillStyle = K.alpha(T.ntype, T.dark ? 0.42 : 0.3);
        g.fillRect(x0, y0, wE, y1 - y0);
        g.fillStyle = K.alpha(T.ptype, T.dark ? 0.38 : 0.26);
        g.fillRect(xb, y0, wB, y1 - y0);
        g.fillStyle = K.alpha(T.ntype, T.dark ? 0.26 : 0.17);
        g.fillRect(xc, y0, x1 - xc, y1 - y0);
        g.fillStyle = K.alpha(T.simBg, 0.55);
        g.fillRect(xc - dep * 0.35, y0, dep, y1 - y0);
        g.strokeStyle = T.line;
        g.lineWidth = 1.2;
        g.strokeRect(x0, y0, x1 - x0, y1 - y0);
        g.restore();
        D.label(g, 'n⁺ emitter', x0 + wE / 2, y1 + 14, { align: 'center', size: 10.5, color: T.muted, bold: true });
        D.label(g, 'p base', xb + wB / 2, y1 + 14, { align: 'center', size: 10.5, color: T.muted, bold: true });
        D.label(g, 'n collector', (xc + x1) / 2 + dep, y1 + 14, { align: 'center', size: 10.5, color: T.muted, bold: true });
        D.label(g, 'junction', xc + dep * 0.15, y0 - 8, { align: 'center', size: 10, color: T.muted });
        D.label(g, 'E', x0 - 14, (y0 + y1) / 2, { align: 'center', size: 12, bold: true, color: T.ink });
        D.label(g, 'C', x1 + 14, (y0 + y1) / 2, { align: 'center', size: 12, bold: true, color: T.ink });
        D.wire(g, [[x0 - 26, (y0 + y1) / 2 + 14], [x0, (y0 + y1) / 2 + 14]]);
        D.wire(g, [[x1, (y0 + y1) / 2 + 14], [x1 + 26, (y0 + y1) / 2 + 14]]);
        // spawn photons over the junction
        const ir = K.waveColor(900);
        spawn += dt * s0.IF * 260;
        while (spawn >= 1) {
          spawn -= 1;
          parts.push({ kind: 'photon', x: xc - dep * 0.2 + Math.random() * dep * 0.6, y: r.y + 24, ty: y0 + 10 + Math.random() * (y1 - y0 - 20), k: 0 });
        }
        const gain = CTR >= 2 ? 6 : CTR >= 1 ? 4 : 2;
        const sat = s0.IC > 0 && s0.IC < CTR * s0.IF * 0.98;
        for (let i = parts.length - 1; i >= 0; i--) {
          const q = parts[i];
          q.k += dt;
          if (q.kind === 'photon') {
            const yy = q.y + (q.ty - q.y) * Math.min(1, q.k / 0.6);
            if (q.k >= 0.6) {
              parts.splice(i, 1);
              parts.push({ kind: 'flash', x: q.x, y: q.ty, k: 0 });
              parts.push({ kind: 'e', x: q.x, y: q.ty, vx: 70, k: 0 });
              parts.push({ kind: 'h', x: q.x, y: q.ty, tx: xb + wB * (0.3 + Math.random() * 0.5), k: 0, n: gain });
              continue;
            }
            K.photon(g, q.x, yy, Math.PI / 2, ir, 1, T, 14);
          } else if (q.kind === 'flash') {
            if (q.k > 0.5) { parts.splice(i, 1); continue; }
            SK.flash(g, q.x, q.y, q.k / 0.5, T);
          } else if (q.kind === 'e') {
            q.x += q.vx * dt;
            if (q.x > x1 + 20) { parts.splice(i, 1); continue; }
            SK.electron(g, q.x, q.y, 4, T, { alpha: q.x > x1 ? Math.max(0, 1 - (q.x - x1) / 20) : 1 });
          } else if (q.kind === 'h') {
            const f = Math.min(1, q.k / 0.5);
            const hx = q.x + (q.tx - q.x) * f;
            if (q.k >= 0.5 && q.n > 0) {
              // the hole in the base lowers the barrier: the emitter sends electrons across
              for (let k = 0; k < q.n; k++) parts.push({ kind: 'e', x: x0 + 6 + Math.random() * (wE - 12), y: y0 + 8 + Math.random() * (y1 - y0 - 16), vx: 90 + Math.random() * 30, k: -k * 0.12 });
              q.n = 0;
            }
            if (q.k > 1.4) { parts.splice(i, 1); continue; }
            SK.hole(g, hx, q.y, 4, T, { alpha: q.k > 1 ? 1 - (q.k - 1) / 0.4 : 1 });
          }
          if (parts.length > 160) parts.splice(0, parts.length - 160);
        }
        D.label(g, 'photon → electron–hole pair; the hole in the base lets the emitter send ≈ β electrons', r.x + 10, r.y + r.h - 12, { size: 10.5, color: T.muted });
        if (sat) D.label(g, 'saturated: R_L limits I_C', r.x + r.w - 10, r.y + 14, { align: 'right', size: 11, bold: true, color: T.bad });
      }

      /* ----- transfer graph (steady) or scope (pulsed) */
      function drawPlot(T, r, s0) {
        if (mode === 'pulsed') {
          const span = 2 / FP;
          const tNow = tr % span;
          D.scope(g, r, {
            tSpan: span,
            traces: [
              { fn: (t) => (pulseOn(t) ? VIN : 0), color: T.trace1, label: 'CH1 input 5 V/div', vPerDiv: 5, offsetDiv: 1 },
              { fn: (t) => VCC - icPulsed(t) * RL, color: T.trace2, label: 'CH2 V_{out} 2 V/div', vPerDiv: 2, offsetDiv: -3 },
            ],
            cursorT: tNow,
            footer: K.eng(span / 10, 's') + '/div',
          });
          D.label(g, 'Oscilloscope (time slowed down about 4400 times in the drawing)', r.x, r.y - 12, { size: 11, bold: true, color: T.muted });
          return;
        }
        const Imax = 0.05;
        const map = D.axes(g, r, { x: [0, 20], y: [0, Imax * 1000], ticksX: 4, ticksY: 5, fmtX: (v) => String(Math.round(v)), fmtY: (v) => String(Math.round(v)), xLabel: 'LED current I_F (mA)', yLabel: 'collector current I_C (mA)' });
        g.save();
        g.beginPath();
        g.rect(r.x, r.y, r.w, r.h);
        g.clip();
        D.plot(g, map, [[0, 0], [20, CTR * 20]], { color: T.muted, width: 1.4, dash: [6, 4] });
        const isat = Isat() * 1000;
        D.plot(g, map, [[0, isat], [20, isat]], { color: T.bad, width: 1.4, dash: [4, 4] });
        const pts = [];
        for (let k = 0; k <= 80; k++) { const f = (20 * k) / 80; pts.push([f, Math.min(CTR * f, isat)]); }
        D.plot(g, map, pts, { color: T.accent, width: 2.6 });
        g.restore();
        if (isat < Imax * 1000) D.label(g, 'saturation: (V_{CC} − 0.2 V)/R_L = ' + K.eng(Isat(), 'A'), r.x + r.w - 4, map.Y(isat) - 10, { align: 'right', size: 10.5, color: T.bad, bg: K.alpha(T.simBg, 0.85), pad: 2 });
        const lblF = Math.min(18, (Imax * 1000 * 0.9) / CTR);
        D.label(g, 'I_C = CTR × I_F', map.X(lblF * 0.55) - 6, map.Y(CTR * lblF * 0.55) - 10, { align: 'right', size: 10.5, color: T.muted, bg: K.alpha(T.simBg, 0.85), pad: 2 });
        const f = s0.IF * 1000, ic = s0.IC * 1000;
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = T.ink;
        g.lineWidth = 2.4;
        g.beginPath();
        g.arc(map.X(f), map.Y(ic), 6, 0, TAU);
        g.fill();
        g.stroke();
        g.restore();
      }

      const roIF = ctx.readout('LED current $I_F$');
      const roIC = ctx.readout('Collector current $I_C$', { color: 'var(--c-accent)' });
      const roV = ctx.readout('$V_{out}$', { color: 'var(--c-trace2)' });
      const roS = ctx.readout('Transistor');
      const roT = ctx.readout('Rise time 10–90 %');
      let noteKey = '';
      function narrate() {
        const sat = CTR * IF >= Isat();
        const key = mode + (mode === 'pulsed' ? RL : on ? (sat ? 'sat' : 'lin') : 'off');
        if (key === noteKey) return;
        noteKey = key;
        let md;
        if (mode === 'pulsed') md = RL >= 4700 ? '**A large load resistor makes a slow switch.** The transistor’s collector–base capacitance has to charge through $R_L$ and is multiplied by the gain (the Miller effect), so the edges take tens of microseconds. Saturation adds a delay before the output can rise again.' : '**A small load resistor keeps the edges fast**, but the output only swings fully if $\\text{CTR} \\times I_F$ is at least $(V_{CC} - 0.2\\,\\text{V})/R_L$. Speed and gain pull against each other: phototransistor couplers manage tens of kilohertz; fast data needs a photodiode coupler with a logic output.';
        else if (!on) md = '**Input off: no light, no collector current.** Only a tiny dark current (nanoamps) flows, so $V_{out}$ sits at $V_{CC}$.';
        else if (sat) md = '**Saturated.** $\\text{CTR} \\times I_F$ asks for more current than $R_L$ allows, so the transistor turns fully on and $V_{out}$ drops to about 0.2 V — a clean logic low. This is how optocouplers are used to pass on/off signals: allow at least a factor of two for CTR spread and aging.';
        else md = '**Linear region.** $I_C = \\text{CTR} \\times I_F$ and $V_{out} = V_{CC} - I_C R_L$, so the output follows the LED current. The CTR varies from part to part and with temperature, and it falls as the LED ages, so a linear coupler needs feedback to be accurate.';
        ctx.note(md);
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        const Gm = geo(c.W, c.H);
        const d = Math.min(dt || 0, 0.1);
        if (mode === 'pulsed') tr += d * (1 / FP) / 2.2; // one input period every 2.2 s
        const s0 = inst();
        c.clear();
        drawSchematic(T, Gm, s0, d);
        drawInset(T, Gm.inset, s0, d);
        drawPlot(T, Gm.plot, s0);
        roIF.set(K.eng(IF, 'A') + (mode === 'steady' && !on ? ' (off)' : ''));
        roIC.set(mode === 'pulsed' ? K.eng(ICon(), 'A') + ' when on' : K.eng(s0.IC, 'A'));
        roV.set(mode === 'pulsed' ? K.eng(VCC - ICon() * RL, 'V') + ' when on' : K.eng(VCC - s0.IC * RL, 'V'));
        roS.set(CTR * IF >= Isat() ? 'saturated' : 'linear');
        roT.set(K.eng(riseTime(), 's'));
        narrate();
        if (mode === 'pulsed') ctx.emit(api.state());
      });
      ctx.playbar(loop, { reset: () => { tr = 0; photons.length = 0; parts.length = 0; } });
      const segM = ctx.segmented({ label: 'Mode', options: [['steady', 'Steady'], ['pulsed', 'Pulsed 2 kHz']], value: mode, onChange: (v) => { mode = v; showCtl(); changed(); } });
      const tgOn = ctx.toggle({ label: 'Input switch closed', value: on, onChange: (v) => { on = v; changed(); } });
      const slI = ctx.slider({ label: 'LED current $I_F$', min: 1, max: 20, step: 0.5, value: IF * 1000, fmt: (v) => v + ' mA', onInput: (v) => { IF = v / 1000; changed(); } });
      const segC = ctx.segmented({ label: 'CTR', options: [['0.5', '50 %'], ['1', '100 %'], ['2', '200 %']], value: String(CTR), onChange: (v) => { CTR = Number(v); changed(); } });
      const segR = ctx.segmented({ label: 'Load $R_L$', options: RLS.map((v) => [String(v), K.eng(v, 'Ω')]), value: String(RL), onChange: (v) => { RL = Number(v); changed(); } });
      function showCtl() { tgOn.style.display = mode === 'steady' ? '' : 'none'; }
      showCtl();
      ctx.emit(api.state());
      return api;
    },
  });

  /* ======================================================================== LED color explorer */
  // forward voltage at about 20 mA, typical of datasheets, by family
  const VF_INGAN = [[380, 3.6], [405, 3.4], [430, 3.3], [470, 3.1], [505, 3.2], [525, 3.2], [549, 3.3]];
  const VF_ALGAINP = [[550, 2.2], [570, 2.1], [590, 2.05], [610, 2.0], [630, 2.0], [660, 1.85], [699, 1.8]];
  const VF_GAAS = [[700, 1.8], [780, 1.6], [850, 1.45], [940, 1.25], [1000, 1.2]];
  function interp(tab, x) {
    if (x <= tab[0][0]) return tab[0][1];
    for (let k = 1; k < tab.length; k++) {
      if (x <= tab[k][0]) {
        const [x0, y0] = tab[k - 1], [x1, y1] = tab[k];
        return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
      }
    }
    return tab[tab.length - 1][1];
  }
  function ledFamily(nm) {
    if (nm < 550) return { mat: 'InGaN', VF: interp(VF_INGAN, nm) };
    if (nm < 700) return { mat: 'AlGaInP', VF: interp(VF_ALGAINP, nm) };
    return { mat: nm < 800 ? 'AlGaAs' : 'GaAs / AlGaAs', VF: interp(VF_GAAS, nm) };
  }
  function colourName(nm) {
    if (nm < 400) return 'near ultraviolet';
    if (nm < 450) return 'violet';
    if (nm < 490) return 'blue';
    if (nm < 510) return 'cyan';
    if (nm < 560) return 'green';
    if (nm < 585) return 'yellow-green';
    if (nm < 600) return 'amber';
    if (nm < 620) return 'orange';
    if (nm < 700) return 'red';
    if (nm < 780) return 'deep red';
    return 'infrared';
  }
  const E12 = K.eseries(1, 1e6, 'E12');
  EL.sim('led-colour-explorer', {
    title: 'LED color explorer: wavelength, photon energy and forward voltage',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'semiconductors',
    description: 'Pick a wavelength from violet to infrared. See the photon’s energy and frequency, the band gap that produces it, the forward voltage that goes with it, and the series resistor an LED of that color needs on your supply.',
    howto:
      '* Drag along the **spectrum** (or use the slider or the color buttons). The second scale under the spectrum is the photon energy in electronvolts: shorter wavelength, more energy.\n' +
      '* The **band diagram** shows an electron dropping across the gap and leaving as one photon: $E = hf = hc/\\lambda$, or $E\\,(\\text{eV}) \\approx 1240/\\lambda\\,(\\text{nm})$.\n' +
      '* Each electron that makes a photon has to be pushed up by at least about $E/q$ volts, so the **forward voltage** tracks the photon energy. The typical $V_F$ comes from datasheets of real LEDs.\n' +
      '* Set the **supply** and the **current**; the circuit works out $R = (V_S - V_F)/I_F$, the next E12 value up and the power in the resistor.',
    defaults: { nm: 630, Vs: 5, IF: 0.02 },
    create(root, params, ctx) {
      const U = EL.util;
      const c = ctx.canvas({ height: (w) => (w >= 760 ? 450 : 710) });
      const g = c.g;
      const L0 = 380, L1 = 1000;
      let nm = U.clamp(Number(params.nm) || 630, L0, L1);
      let Vs = U.clamp(Number(params.Vs) || 5, 3, 12);
      let IF = U.clamp(Number(params.IF) || 0.02, 0.002, 0.03);
      let geoNow = null, drag = false, tAnim = 0;

      function calc() {
        const E = 1239.84 / nm;
        const fam = ledFamily(nm);
        const VF = Math.round(fam.VF * 100) / 100;
        const lights = Vs > VF + 0.05;
        const R = lights ? (Vs - VF) / IF : null;
        let RE = null, IE = null;
        if (R) {
          RE = E12.find((v) => v >= R * 0.9999) || E12[E12.length - 1];
          IE = (Vs - VF) / RE;
        }
        return { E, f: 299792458 / (nm * 1e-9), VFmin: E, VF, mat: fam.mat, lights, R, RE, IE, PR: R ? IF * IF * R : 0, PRE: RE ? IE * IE * RE : 0 };
      }
      let m = calc();
      const r4 = (v) => (v == null ? null : Number(v.toPrecision(4)));
      const api = {
        state: () => ({
          nm, E_eV: r4(m.E), f: r4(m.f), VFmin: r4(m.VFmin), VFtyp: m.VF, material: m.mat, colour: colourName(nm), visible: nm >= 400 && nm <= 700,
          Vs, IF, R: r4(m.R), RE12: m.RE, IE12: r4(m.IE), PR: r4(m.PR), lights: m.lights,
        }),
        set(p) {
          if (p.nm != null) { nm = U.clamp(Number(p.nm), L0, L1); slL.set(nm); }
          if (p.Vs != null) { Vs = U.clamp(Number(p.Vs), 3, 12); slV.set(Vs); }
          if (p.IF != null) { IF = U.clamp(Number(p.IF), 0.002, 0.03); slI.set(IF * 1000); }
          changed();
        },
        destroy() {},
      };
      function changed() {
        m = calc();
        segP.set(PRESETS.some((q) => q[0] === String(nm)) ? String(nm) : '');
        ctx.emit(api.state());
        loop.redraw();
      }

      function geo(W, H) {
        const spec = { x: 44, y: 34, w: W - 88, h: 30 };
        if (W >= 760) {
          const bw = Math.min(360, W * 0.42);
          return { spec, band: { x: 14, y: 140, w: bw, h: H - 150 }, circ: { x: bw + 34, y: 140, w: W - bw - 48, h: H - 150 } };
        }
        return { spec, band: { x: 14, y: 140, w: W - 28, h: 250 }, circ: { x: 14, y: 402, w: W - 28, h: H - 412 } };
      }
      const X = (r, l) => r.x + ((l - L0) / (L1 - L0)) * r.w;

      function drawSpectrum(T, r) {
        g.save();
        for (let i = 0; i < r.w; i++) {
          const l = L0 + (i / r.w) * (L1 - L0);
          g.fillStyle = l <= 780 ? K.waveColor(l) : K.alpha(T.muted, 0.16);
          g.fillRect(r.x + i, r.y, 1.2, r.h);
        }
        // hatching over the infrared
        const xi = X(r, 780);
        g.beginPath();
        g.rect(xi, r.y, r.x + r.w - xi, r.h);
        g.clip();
        g.strokeStyle = K.alpha(T.muted, 0.35);
        g.lineWidth = 1;
        g.beginPath();
        for (let x = xi - r.h; x < r.x + r.w; x += 9) { g.moveTo(x, r.y + r.h); g.lineTo(x + r.h, r.y); }
        g.stroke();
        g.restore();
        g.save();
        g.strokeStyle = T.line;
        g.lineWidth = 1;
        g.strokeRect(r.x, r.y, r.w, r.h);
        g.restore();
        D.label(g, 'infrared (invisible)', (xi + r.x + r.w) / 2, r.y + r.h / 2, { align: 'center', size: 11, bold: true, color: T.muted });
        D.label(g, 'visible light', (X(r, 400) + xi) / 2, r.y - 24, { align: 'center', size: 11, bold: true, color: T.muted });
        D.label(g, 'wavelength λ (nm)', r.x, r.y - 24, { size: 10.5, color: T.muted });
        for (let l = 400; l <= 1000; l += 100) {
          const x = X(r, l);
          g.save();
          g.strokeStyle = T.muted;
          g.beginPath();
          g.moveTo(x, r.y + r.h); g.lineTo(x, r.y + r.h + 4);
          g.stroke();
          g.restore();
          D.label(g, String(l), x, r.y + r.h + 12, { align: 'center', size: 10.5, mono: true, color: T.muted });
        }
        // the energy scale
        const ey = r.y + r.h + 34;
        g.save();
        g.strokeStyle = T.muted;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(r.x, ey); g.lineTo(r.x + r.w, ey);
        [3.2, 3, 2.5, 2, 1.75, 1.5, 1.25].forEach((e) => { const x = X(r, 1239.84 / e); g.moveTo(x, ey - 4); g.lineTo(x, ey + 4); });
        g.stroke();
        g.restore();
        [3.2, 3, 2.5, 2, 1.75, 1.5, 1.25].forEach((e) => D.label(g, String(e), X(r, 1239.84 / e), ey + 13, { align: 'center', size: 10.5, mono: true, color: T.accent }));
        D.label(g, 'photon energy E (eV)', r.x + r.w, ey + 28, { align: 'right', size: 10.5, color: T.accent });
        // marker
        const x = X(r, nm);
        g.save();
        g.fillStyle = T.ink;
        g.beginPath();
        g.moveTo(x, r.y - 1); g.lineTo(x - 7, r.y - 11); g.lineTo(x + 7, r.y - 11);
        g.closePath();
        g.fill();
        g.strokeStyle = T.ink;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, r.y); g.lineTo(x, ey);
        g.stroke();
        g.restore();
        D.dot(g, x, ey, 4, T.accent);
      }

      function drawBand(T, r, dt) {
        K.panel(g, r.x, r.y, r.w, r.h, {});
        D.label(g, 'Inside the LED: one electron, one photon', r.x + 10, r.y + 14, { size: 12, bold: true, color: T.ink });
        const col = K.waveColor(nm);
        const scale = Math.min(52, (r.h - 120) / 3.4); // px per eV
        const gap = m.E * scale;
        const bx0 = r.x + 20, bx1 = r.x + r.w * 0.5;
        const yv = r.y + r.h - 46, yc = yv - gap;
        g.save();
        g.fillStyle = K.alpha(T.electron, T.dark ? 0.28 : 0.16);
        g.fillRect(bx0, yc - 22, bx1 - bx0, 22);
        g.fillStyle = K.alpha(T.hole, T.dark ? 0.28 : 0.16);
        g.fillRect(bx0, yv, bx1 - bx0, 22);
        g.strokeStyle = T.line;
        g.lineWidth = 1.2;
        g.strokeRect(bx0, yc - 22, bx1 - bx0, 22);
        g.strokeRect(bx0, yv, bx1 - bx0, 22);
        g.restore();
        D.label(g, 'conduction band', (bx0 + bx1) / 2, yc - 11, { align: 'center', size: 10.5, color: T.ink });
        D.label(g, 'valence band', (bx0 + bx1) / 2, yv + 11, { align: 'center', size: 10.5, color: T.ink });
        // the gap
        const gx = bx0 + 16;
        D.arrow(g, gx, yv - 2, gx, yc + 2, { color: T.muted, width: 1.4, head: 6 });
        D.arrow(g, gx, yc + 2, gx, yv - 2, { color: T.muted, width: 1.4, head: 6 });
        D.label(g, 'gap ≈ ' + m.E.toFixed(2) + ' eV', gx + 8, (yc + yv) / 2, { size: 11, bold: true, color: T.accent });
        // an electron drops and a photon leaves
        tAnim += dt;
        const ph = (tAnim % 1.8) / 1.8;
        const ex = bx1 - 34;
        if (ph < 0.35) SK.electron(g, ex, yc - 11 + (ph / 0.35) * (gap + 22), 5, T);
        else SK.hole(g, ex, yv + 11, 5, T, { alpha: Math.max(0, 1 - (ph - 0.35) * 2) });
        if (ph >= 0.32) {
          const k = (ph - 0.32) / 0.68;
          const px = ex + 10 + k * (r.x + r.w - 30 - ex - 10);
          // a wave train whose wavelength is drawn to scale (λ/18 px)
          const lam = nm / 18;
          g.save();
          g.strokeStyle = nm <= 780 ? col : K.waveColor(900);
          g.lineWidth = 2.4;
          g.shadowColor = g.strokeStyle;
          g.shadowBlur = T.dark ? 8 : 3;
          g.beginPath();
          const y0 = (yc + yv) / 2;
          for (let i = 0; i <= 90; i++) {
            const xx = px - 90 + i;
            const env = Math.sin((i / 90) * Math.PI);
            const yy = y0 - Math.sin(((xx - px) / lam) * TAU) * 9 * env;
            i ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
          }
          g.stroke();
          g.restore();
        }
        // numbers
        const tx = bx1 + 14;
        const lines = [
          ['λ = ' + Math.round(nm) + ' nm (' + colourName(nm) + ')', T.ink],
          ['E = 1240 / ' + Math.round(nm) + ' = ' + m.E.toFixed(2) + ' eV', T.accent],
          ['f = c/λ = ' + K.eng(m.f, 'Hz'), T.ink],
          ['material: ' + m.mat, T.muted],
        ];
        lines.forEach(([t, cc], k) => D.label(g, t, tx, r.y + 44 + k * 19, { size: 11.5, bold: k < 2, color: cc, mono: k > 0 && k < 3 }));
      }

      function drawCircuit(T, r) {
        K.panel(g, r.x, r.y, r.w, r.h, {});
        D.label(g, 'Driving it: series resistor', r.x + 10, r.y + 14, { size: 12, bold: true, color: T.ink });
        const s = Math.min(1, r.w / 330);
        const bx = r.x + 40 * s, yT = r.y + 64, yB = r.y + 178;
        const lx = r.x + 230 * s;
        const I = m.lights ? IF : 0;
        const Rdraw = m.R || 100;
        D.wire(g, [[bx, yT + 30], [bx, yT], [bx + 40 * s, yT]]);
        D.resistor(g, bx + 40 * s, yT, lx - 30 * s, yT, { ohms: Rdraw, v: I * Rdraw, i: I, label: m.R ? 'R = ' + K.eng(m.R, 'Ω') : 'R' });
        D.wire(g, [[lx - 30 * s, yT], [lx, yT], [lx, yT + 26]]);
        const col = nm <= 780 ? K.waveColor(nm) : K.waveColor(900);
        if (m.lights && nm <= 780) {
          g.save();
          const gr = g.createRadialGradient(lx, yT + 57, 2, lx, yT + 57, 46);
          gr.addColorStop(0, K.waveColor(nm, 0.55));
          gr.addColorStop(1, K.waveColor(nm, 0));
          g.fillStyle = gr;
          g.beginPath();
          g.arc(lx, yT + 57, 46, 0, TAU);
          g.fill();
          g.restore();
        }
        D.diode(g, lx, yT + 26, lx, yT + 88, { led: true, v: m.lights ? m.VF : Vs, i: I, on: m.lights, onColor: col });
        D.wire(g, [[lx, yT + 88], [lx, yB], [bx, yB], [bx, yB - 26]]);
        D.battery(g, bx, yT + 30, bx, yB - 26, { v: Vs, i: -I, label: 'V_S = ' + Vs + ' V' });
        D.label(g, 'V_F ≈ ' + m.VF.toFixed(2) + ' V', lx + 40, yT + 57, { size: 11.5, bold: true, color: T.ink });
        if (I > 0) D.flow(g, [[bx, yT + 30], [bx, yT], [lx, yT], [lx, yT + 26]], tAnim * 40, { spacing: 22, r: 3 });
        // results
        const ty = yB + 30;
        const rows = m.lights ? [
          ['R = (V_S − V_F)/I_F = (' + Vs + ' − ' + m.VF.toFixed(2) + ') / ' + K.eng(IF, 'A') + ' = ' + K.eng(m.R, 'Ω'), T.ink],
          ['next E12 value up: ' + K.eng(m.RE, 'Ω') + '  →  I_F = ' + K.eng(m.IE, 'A'), T.accent],
          ['power in R: ' + K.eng(m.PR, 'W') + (m.PR > 0.2 ? '  (use a ½ W resistor)' : '  (¼ W is fine)'), T.muted],
        ] : [
          ['The supply is too low: ' + Vs + ' V cannot push a ' + m.VF.toFixed(2) + ' V LED into conduction.', T.bad],
          ['Raise V_S above V_F (plus a volt or so for the resistor).', T.muted],
        ];
        rows.forEach(([t, cc], k) => D.label(g, t, r.x + 12, ty + k * 19, { size: 11.2, bold: k === 0, color: cc, mono: false }));
        // E/q against the typical VF
        const d = m.VF - m.E;
        const msg = d > 0.3 ? 'V_F is well above E/q: extra drops in the material and contacts (typical of blue and green)' : d < -0.02 ? 'V_F a little below E/q: lattice heat tops up the last few hundredths of an electronvolt' : 'V_F ≈ E/q: the rule of thumb holds well here';
        D.label(g, msg, r.x + 12, r.y + r.h - 14, { size: 10.5, color: T.muted });
      }

      const roE = ctx.readout('Photon energy $E$', { color: 'var(--c-accent)' });
      const roF = ctx.readout('Frequency $f$');
      const roQ = ctx.readout('$E/q$');
      const roV = ctx.readout('Typical $V_F$');
      const roR = ctx.readout('Series resistor');
      let noteKey = '';
      function narrate() {
        const key = m.mat + (m.lights ? '' : 'low') + (nm >= 440 && nm <= 470 ? 'white' : '');
        if (key === noteKey) return;
        noteKey = key;
        let md = {
          InGaN: '**Indium gallium nitride (InGaN): green, blue, violet.** These need about 3 V or more — so a 3 V coin cell barely lights them, and a 2-cell supply cannot.',
          AlGaInP: '**Aluminum gallium indium phosphide (AlGaInP): red to yellow-green.** Forward voltage about 1.8–2.2 V.',
          AlGaAs: '**Aluminum gallium arsenide: deep red.** The eye is losing sensitivity here, so deep red looks dim for its power.',
          'GaAs / AlGaAs': '**Infrared (GaAs, AlGaAs).** Invisible, but a phone camera often shows it. Used in remote controls, optocouplers and light barriers; about 1.2–1.5 V.',
        }[m.mat];
        if (!m.lights) md += ' **The supply is too low** for this LED: it stays dark.';
        if (/white/.test(key)) md += ' A **white LED** is usually a blue InGaN chip coated with a yellow phosphor, so it needs a blue LED’s 3 V or so.';
        ctx.note(md);
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        const Gm = geo(c.W, c.H);
        geoNow = Gm;
        c.clear();
        drawSpectrum(T, Gm.spec);
        drawBand(T, Gm.band, Math.min(dt || 0, 0.1));
        drawCircuit(T, Gm.circ);
        roE.set(m.E.toFixed(2) + ' eV');
        roF.set(K.eng(m.f, 'Hz'));
        roQ.set(m.E.toFixed(2) + ' V');
        roV.set(m.VF.toFixed(2) + ' V');
        roR.set(m.lights ? K.eng(m.R, 'Ω') + ' (E12: ' + K.eng(m.RE, 'Ω') + ')' : 'supply too low');
        narrate();
      });
      function pick(p) {
        const r = geoNow.spec;
        nm = Math.round(U.clamp(L0 + ((p.x - r.x) / r.w) * (L1 - L0), L0, L1) / 5) * 5;
        slL.set(nm);
        changed();
      }
      c.cv.addEventListener('pointerdown', (e) => {
        if (!geoNow) return;
        const p = c.pos(e), r = geoNow.spec;
        if (p.x < r.x - 8 || p.x > r.x + r.w + 8 || p.y < r.y - 16 || p.y > r.y + r.h + 46) return;
        drag = true;
        c.cv.setPointerCapture && c.cv.setPointerCapture(e.pointerId);
        pick(p);
        e.preventDefault();
      });
      c.cv.addEventListener('pointermove', (e) => {
        const p = c.pos(e);
        if (drag) return pick(p);
        const r = geoNow && geoNow.spec;
        c.cv.style.cursor = r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y - 16 && p.y <= r.y + r.h + 46 ? 'ew-resize' : '';
      });
      const end = () => { drag = false; };
      c.cv.addEventListener('pointerup', end);
      c.cv.addEventListener('pointercancel', end);

      const PRESETS = [['940', 'IR 940'], ['630', 'Red'], ['590', 'Amber'], ['525', 'Green'], ['470', 'Blue'], ['405', 'Violet']];
      const segP = ctx.segmented({ label: 'Color', options: PRESETS, value: PRESETS.some((q) => q[0] === String(nm)) ? String(nm) : '', onChange: (v) => { nm = Number(v); slL.set(nm); changed(); } });
      const slL = ctx.slider({ label: 'Wavelength λ', min: L0, max: L1, step: 5, value: nm, fmt: (v) => Math.round(v) + ' nm', onInput: (v) => { nm = v; changed(); } });
      const slV = ctx.slider({ label: 'Supply $V_S$', min: 3, max: 12, step: 0.5, value: Vs, fmt: (v) => v + ' V', onInput: (v) => { Vs = v; changed(); } });
      const slI = ctx.slider({ label: 'LED current $I_F$', min: 2, max: 30, step: 1, value: IF * 1000, fmt: (v) => v + ' mA', onInput: (v) => { IF = v / 1000; changed(); } });
      changed();
      return api;
    },
  });
})();
