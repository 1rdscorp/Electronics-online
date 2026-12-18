/* Semiconductor devices — diode circuits:
 *   diode-iv-tracer  bench: supply + resistor + diode, meters, measured I–V points
 *   rectifier-scope  half-wave / center-tap / bridge with filter capacitor and scope
 */

/* ======================================================================
 * diode-iv-tracer (bench, used by the diode-iv-lab)
 * ==================================================================== */
EL.sim('diode-iv-tracer', {
  title: 'Diode curve tracer',
  kind: 'bench',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'Variable supply, series resistor and a diode with two meters. Every setting adds a measured point to the I–V graph — compare silicon, germanium, a red LED and a 5.1 V Zener.',
  howto:
    '* Drag the **supply** slowly from 0 V upward. Each new setting is measured and plotted, so you trace the diode’s I–V curve point by point.\n' +
    '* Find the **knee**: below it the current is tiny; above it the diode voltage hardly changes while the current climbs steeply.\n' +
    '* Go negative to **reverse-bias** the diode: a silicon diode shows essentially zero current, germanium shows a microamp or so of leakage, and the Zener suddenly conducts at about 5.1 V.\n' +
    '* Switch diode types — earlier curves stay on the graph (faded) for comparison. **Load line** shows every combination the resistor allows; the operating point is where it meets the diode curve.\n\n' +
    'The ammeter reads current through the loop; the voltmeter reads the voltage across the diode only. By Kirchhoff’s voltage law, $V_S = V_R + V_D$.',
  defaults: { Vs: 0, R: 1000, type: 'si' },
  create(root, params, ctx) {
    const K = EL.semiKit;
    const D = EL.draw;
    const c = ctx.canvas({
      get aspect() { return (root.clientWidth || 600) < 600 ? 0.7 : 1.9; },
      maxHeight: 440,
      minHeight: 330,
    });
    const g = c.g;
    let Vs = params.Vs == null ? 0 : params.Vs;
    let R = params.R || 1000;
    let type = K.DIODES[params.type] ? params.type : 'si';
    let showLoad = false;
    const pts = { si: [], ge: [], led: [], zener: [] };
    let op = { Vd: 0, Id: 0 };
    let phase = 0;

    const colorOf = (T, t) => ({ si: T.accent, ge: T.warn, led: T.bad, zener: T.field }[t]);
    const state = () => ({ Vs, R, Vd: op.Vd, Id: op.Id, type, Vr: op.Id * R });

    function solve() {
      op = K.solveSeries(K.DIODES[type], Vs, R);
      const list = pts[type];
      const dup = list.some((p) => Math.abs(p[0] - op.Vd) < 0.0015 && Math.abs(p[1] - op.Id) <= Math.max(2e-7, Math.abs(op.Id) * 0.01));
      if (!dup) {
        list.push([op.Vd, op.Id]);
        if (list.length > 90) list.shift();
      }
      ctx.emit(state());
    }

    // DMM-style readings (limited resolution, like a real meter)
    const meterI = (i) => {
      const a = Math.abs(i);
      if (a < 5e-9) return '0.00 µA';
      if (a < 1e-3) return (i < 0 ? '−' : '') + (a * 1e6).toFixed(a < 1e-5 ? 2 : 1) + ' µA';
      return (i < 0 ? '−' : '') + (a * 1e3).toFixed(a < 0.01 ? 3 : 2) + ' mA';
    };
    const meterV = (v) => (v < -5e-4 ? '−' : '') + Math.abs(v).toFixed(Math.abs(v) < 10 ? 3 : 2) + ' V';

    function layout(W, H) {
      if (W >= 600) {
        return {
          circ: { x: 8, y: 8, w: W * 0.5 - 8, h: H - 16 },
          plot: { x: W * 0.5 + 62, y: 46, w: W * 0.5 - 62 - 18, h: H - 46 - 46 },
        };
      }
      const ch = H * 0.5;
      return {
        circ: { x: 6, y: 6, w: W - 12, h: ch - 6 },
        plot: { x: 62, y: ch + 42, w: W - 62 - 16, h: H - ch - 42 - 40 },
      };
    }

    function drawCircuit(T, r) {
      const m = K.DIODES[type];
      const meterH = 52;
      const s = { x: r.x, y: r.y, w: r.w, h: r.h - meterH - 10 };
      const yT = s.y + 34;
      const yB = s.y + s.h - 14;
      const bw = K.clamp(s.w * 0.22, 70, 96);
      const bx = s.x + 4;
      const bxR = bx + bw;
      // bench supply box
      g.save();
      D.roundRect(g, bx, yT - 18, bw, yB - yT + 36, 8);
      g.fillStyle = T.panel;
      g.fill();
      g.strokeStyle = T.line;
      g.lineWidth = 1.2;
      g.stroke();
      g.restore();
      D.label(g, bw < 90 ? 'SUPPLY' : 'DC SUPPLY', bx + bw / 2 - 4, yT - 4, { align: 'center', size: 10, bold: true, color: T.muted });
      const lh = 30;
      D.lcd(g, bx + 6, (yT + yB) / 2 - lh / 2 - 6, bw - 12, lh, (Vs < -0.004 ? '−' : '') + Math.abs(Vs).toFixed(2) + ' V', { size: bw < 90 ? 12 : 14 });
      D.label(g, Vs >= 0 ? 'output' : 'polarity reversed', bx + bw / 2, (yT + yB) / 2 + 22, { align: 'center', size: 9.5, color: Vs >= 0 ? T.muted : T.bad });
      // terminals
      const term = (y, col, sign) => {
        D.dot(g, bxR, y, 6, col);
        D.dot(g, bxR, y, 2.5, T.simBg);
        D.label(g, sign, bxR - 13, y, { align: 'center', bold: true, size: 13, color: col });
      };
      term(yT, T.pos, '+');
      term(yB, T.dark ? '#cbd5e1' : '#1f2937', '−');
      // geometry
      const dX = s.x + s.w * 0.73;
      const vX = s.x + s.w - 20;
      const r1 = bxR + 18;
      const rw = K.clamp(s.w * 0.2, 54, 84);
      const aX = (r1 + rw + dX) / 2;
      // wires
      // 0 V is the supply's − terminal; the ammeter (drawn by the kit) drops nothing
      D.wire(g, [[bxR, yT], [r1, yT]], { v: Vs });
      D.resistor(g, r1, yT, r1 + rw, yT, { label: 'R', value: EL.util.ohm(R), len: Math.min(46, rw - 8), ohms: R, v: op.Id * R, i: op.Id });
      D.wire(g, [[r1 + rw, yT], [aX - 15, yT]], { v: op.Vd });
      D.wire(g, [[aX + 15, yT], [vX, yT]], { v: op.Vd });
      D.wire(g, [[bxR, yB], [vX, yB]], { v: 0 });
      D.dot(g, dX, yT, 3.5);
      D.dot(g, dX, yB, 3.5);
      // current flow around the loop
      const loopPath = [[bxR, yT], [dX, yT], [dX, yB], [bxR, yB]];
      // dir follows the sign of the current, so the chevrons turn round in Zener breakdown
      if (Math.abs(op.Id) > 2e-5) D.flow(g, loopPath, phase, { spacing: 26, dir: op.Id < 0 ? -1 : 1 });
      // ammeter (drawn over the wire)
      K.meter(g, aX, yT, 'A', T);
      // LED glow
      const on = op.Id > 5e-5;
      if (type === 'led' && op.Id > 1e-4) {
        const b = K.clamp(op.Id / 0.02, 0.05, 1.3);
        const cy = (yT + yB) / 2;
        const gr = g.createRadialGradient(dX, cy, 2, dX, cy, 22 + 30 * b);
        gr.addColorStop(0, 'rgba(255,60,40,' + Math.min(0.9, 0.35 + 0.5 * b) + ')');
        gr.addColorStop(1, 'rgba(255,60,40,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(dX, cy, 22 + 30 * b, 0, Math.PI * 2);
        g.fill();
      }
      const midY = (yT + yB) / 2;
      D.diode(g, dX, yT, dX, yB, {
        len: 30,
        led: type === 'led',
        zener: type === 'zener',
        on: on || (type === 'zener' && op.Id < -5e-5),
        onColor: type === 'led' ? '#ff4b3a' : T.good,
        v: op.Vd,
        i: op.Id,
      });
      K.tag(g, m.name, dX - 20, midY, T, { align: 'right', size: 11.5, bold: true, color: colorOf(T, type) });
      D.label(g, 'anode', dX - 8, yT + 21, { align: 'right', size: 9.5, color: T.muted });
      D.label(g, 'cathode', dX - 8, yB - 11, { align: 'right', size: 9.5, color: T.muted });
      // voltmeter across the diode
      D.wire(g, [[vX, yT], [vX, midY - 15]], { width: 1.8 });
      D.wire(g, [[vX, midY + 15], [vX, yB]], { width: 1.8 });
      K.meter(g, vX, midY, 'V', T);
      // warnings
      if (type === 'led' && op.Id > 0.03) K.tag(g, '⚠ above the LED’s ~30 mA rating', dX, yB + 14, T, { align: 'center', size: 11, bold: true, color: T.bad });
      else if (type === 'led' && op.Vd < -5) K.tag(g, '⚠ LEDs are only rated for ~5 V reverse', dX, yB + 14, T, { align: 'center', size: 11, bold: true, color: T.bad });
      // meter panel
      const my = r.y + r.h - meterH;
      const mw = (r.w - 16) / 2;
      const meter = (x, title, text, col) => {
        g.save();
        D.roundRect(g, x, my, mw, meterH, 9);
        g.fillStyle = T.panel;
        g.fill();
        g.strokeStyle = col;
        g.lineWidth = 1.5;
        g.stroke();
        g.restore();
        D.label(g, title, x + 10, my + 12, { size: 10.5, bold: true, color: col });
        D.lcd(g, x + 8, my + 21, mw - 16, 25, text, { size: 15 });
      };
      meter(r.x + 4, 'AMMETER  I_D', meterI(op.Id), T.accent);
      meter(r.x + 12 + mw, 'VOLTMETER  V_D', meterV(op.Vd), T.accent);
    }

    function drawPlot(T, r) {
      const anyLED = pts.led.length > 0 || type === 'led';
      const vf = anyLED ? 2.5 : 1.2;
      let maxF = 0, maxR = 0;
      Object.values(pts).forEach((l) => l.forEach(([, i]) => { if (i > maxF) maxF = i; if (-i > maxR) maxR = -i; }));
      maxF = Math.max(maxF, op.Id, 1e-3);
      maxR = Math.max(maxR, -op.Id, 0);
      const sc = K.niceScale(maxF * 1.05, 4);
      const iBot = Math.max(sc.top * 0.12, maxR > sc.top * 0.05 ? K.niceScale(maxR * 1.05, 2).top : 0);
      D.label(g, 'Measured I–V points', r.x - 44, r.y - 26, { size: 12.5, bold: true, color: T.ink });
      const ax = K.splitAxes(g, r, { vr: 10, vf, iTop: sc.top, iBot, split: 0.36, fTicks: anyLED ? 5 : 4, rTicks: 2, iTicks: sc.n }, T);
      D.label(g, '−' + K.fmtI(iBot), ax.x0 - 5, r.y + r.h - 4, { size: 10, color: T.muted, mono: true, align: 'right' });
      D.label(g, 'V_D (V)', r.x + r.w, ax.y0 + 26, { size: 11, color: T.muted, align: 'right' });
      D.label(g, 'I_D', ax.x0 + 6, r.y - 8, { size: 11, color: T.muted });
      g.save();
      g.beginPath();
      g.rect(r.x - 1, r.y - 1, r.w + 2, r.h + 2);
      g.clip();
      // load line
      if (showLoad && Math.abs(Vs) > 0.01) {
        g.strokeStyle = T.muted;
        g.setLineDash([6, 4]);
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(ax.X(0), ax.Y(Vs / R));
        g.lineTo(ax.X(Vs), ax.Y(0));
        g.stroke();
        g.setLineDash([]);
      }
      // series: others faded, current one bold
      const order = ['si', 'ge', 'led', 'zener'].filter((t) => t !== type).concat([type]);
      order.forEach((t) => {
        const l = pts[t].slice().sort((a, b) => a[0] - b[0]);
        if (!l.length) return;
        const col = colorOf(T, t);
        const cur = t === type;
        g.globalAlpha = cur ? 1 : 0.38;
        g.strokeStyle = col;
        g.lineWidth = cur ? 1.6 : 1.2;
        g.beginPath();
        l.forEach(([v, i], k) => (k ? g.lineTo(ax.X(v), ax.Y(i)) : g.moveTo(ax.X(v), ax.Y(i))));
        g.stroke();
        l.forEach(([v, i]) => D.dot(g, ax.X(v), ax.Y(i), cur ? 3.4 : 2.6, col));
        g.globalAlpha = 1;
      });
      g.restore();
      // operating point
      const ox = ax.X(op.Vd), oy = ax.Y(op.Id);
      g.save();
      g.strokeStyle = T.ink;
      g.globalAlpha = 0.5;
      g.setLineDash([3, 3]);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(ox, ax.y0); g.lineTo(ox, oy); g.lineTo(ax.x0, oy);
      g.stroke();
      g.restore();
      g.save();
      g.strokeStyle = colorOf(T, type);
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(ox, oy, 7, 0, Math.PI * 2);
      g.stroke();
      g.restore();
      // legend, right-aligned on the title row
      const shown = ['si', 'ge', 'led', 'zener'].filter((t) => pts[t].length || t === type);
      let lx = r.x + r.w - shown.reduce((a, t) => a + 22 + K.textW(g, K.DIODES[t].short, 11, T, t === type), 0) + 8;
      const ly = r.y - 26;
      shown.forEach((t) => {
        const lab = K.DIODES[t].short;
        D.dot(g, lx + 4, ly, 4, colorOf(T, t));
        D.label(g, lab, lx + 12, ly, { size: 11, color: t === type ? T.ink : T.muted, bold: t === type });
        lx += 22 + K.textW(g, lab, 11, T, t === type);
      });
    }

    let noteKey = '';
    function narrate() {
      const m = K.DIODES[type];
      let key, md;
      const I = op.Id;
      if (Math.abs(Vs) < 0.02) {
        key = 'zero';
        md = 'Supply at **0 V** — nothing flows. Raise the supply a little at a time and watch the points build up the curve.';
      } else if (Vs > 0 && I < 1e-4) {
        key = 'below' + type;
        md = '**Forward bias, below the knee.** Almost the whole supply voltage appears across the diode ($V_D \\approx V_S$), yet only a trickle of current flows — the barrier has not been overcome yet.';
      } else if (Vs > 0) {
        key = 'on' + type + Vs.toFixed(2) + R;
        md = '**Conducting.** The diode voltage stays close to **' + EL.util.sig(op.Vd, 2) + ' V** while the current is set mostly by the resistor: $I \\approx (V_S - V_D)/R$ = (' + Vs.toFixed(2) + ' − ' + op.Vd.toFixed(2) + ') V ÷ ' + EL.util.ohm(R) + ' ≈ **' + EL.util.fmt(I, 'A') + '**.';
        if (type === 'led') md += ' The LED lights once it has about 1.7–1.8 V across it; brightness follows the current.';
      } else if (type === 'zener' && I < -1e-4) {
        key = 'zen';
        md = '**Zener breakdown.** The reverse voltage stops rising at about **5.1 V** — any extra supply voltage now drops across R. Holding a steady voltage like this is exactly how a Zener regulator works.';
      } else {
        key = 'rev' + type;
        md = '**Reverse bias — the diode blocks.** Nearly all the supply voltage appears across the diode and the meter shows only leakage' + (type === 'ge' ? ' — germanium leaks about a microamp here, thousands of times more than silicon.' : ' — far too small for this meter to show.');
      }
      void m;
      if (key !== noteKey) {
        noteKey = key;
        ctx.note(md);
      }
    }

    const roVs = ctx.readout('Supply $V_S$');
    const roVr = ctx.readout('Across R, $V_R = I_D R$');
    const roVd = ctx.readout('Diode voltage $V_D$', { color: 'var(--c-accent)' });
    const roI = ctx.readout('Current $I_D$', { color: 'var(--c-accent)' });
    const loop = ctx.loop((dt) => {
      const T = ctx.theme();
      phase += dt * K.clamp(18 + 900 * Math.sqrt(Math.abs(op.Id)), 0, 140);
      c.clear();
      const L = layout(c.W, c.H);
      drawCircuit(T, L.circ);
      drawPlot(T, L.plot);
      roVs.set(meterV(Vs));
      roVr.set(meterV(op.Id * R));
      roVd.set(meterV(op.Vd));
      roI.set(meterI(op.Id));
      narrate();
    });
    const slV = ctx.slider({ label: 'Supply voltage $V_S$', min: -10, max: 10, step: 0.05, value: Vs, fmt: (v) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2) + ' V', onInput: (v) => { Vs = v; solve(); loop.redraw(); } });
    const RS = [100, 220, 470, 1000, 2200, 10000];
    const selR = ctx.select({ label: 'Series resistor R', options: RS.map((v) => [v, EL.util.ohm(v)]), value: R, onChange: (v) => { R = Number(v); solve(); loop.redraw(); } });
    const seg = ctx.segmented({ label: 'Diode', options: [['si', 'Silicon'], ['ge', 'Germanium'], ['led', 'Red LED'], ['zener', 'Zener 5.1 V']], value: type, onChange: (v) => { type = v; solve(); loop.redraw(); } });
    ctx.toggle({ label: 'Load line', value: false, onChange: (v) => { showLoad = v; loop.redraw(); } });
    ctx.button('Clear graph', () => { Object.keys(pts).forEach((k) => (pts[k].length = 0)); solve(); loop.redraw(); }, 'small ghost', 'trash');
    solve();
    return {
      state,
      set(p) {
        if (p.type != null && K.DIODES[p.type]) { type = p.type; seg.set(type); }
        if (p.R != null) { R = Number(p.R); selR.input.value = String(R); }
        if (p.Vs != null) { Vs = K.clamp(Number(p.Vs), -10, 10); slV.set(Vs); }
        solve();
        loop.redraw();
      },
    };
  },
});

/* ======================================================================
 * rectifier-scope (interactive)
 * ==================================================================== */
EL.sim('rectifier-scope', {
  title: 'Rectifiers on the oscilloscope',
  kind: 'interactive',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'Half-wave, center-tapped and bridge rectifiers with an optional filter capacitor. See which diodes conduct in each half-cycle and measure peak, DC and ripple on a built-in scope.',
  howto:
    '* The scope shows the transformer secondary (**yellow**) and the output across the load (**cyan**). The dashed cursor marks the instant drawn in the circuit; moving dots show the current path and the conducting diodes turn green.\n' +
    '* Compare the three circuits: half-wave uses one half-cycle, the two full-wave circuits use both, so the output pulses come twice as often.\n' +
    '* Switch the **filter capacitor** on. The capacitor charges to the peak and then supplies the load between peaks; the small sawtooth that remains is the **ripple** (lower panel, zoomed in, AC-coupled).\n' +
    '* Make the ripple smaller with a bigger capacitor or a lighter load (bigger $R_L$) — and notice it halves when you go from half-wave to full-wave.\n\n' +
    'The slider sets the peak voltage of the **whole** secondary winding. The center-tapped circuit uses only half the winding at a time, so its output is about half that of the bridge.',
  defaults: { mode: 'half', filter: false, C: 470e-6, RL: 470, Vs: 12, f: 60 },
  create(root, params, ctx) {
    const K = EL.semiKit;
    const D = EL.draw;
    const c = ctx.canvas({
      get aspect() { return (root.clientWidth || 600) < 620 ? 0.6 : 1.72; },
      maxHeight: 480,
      minHeight: 330,
    });
    const g = c.g;
    let mode = params.mode || 'half';
    let filter = !!params.filter;
    let C = params.C || 470e-6;
    let RL = params.RL || 470;
    let Vs = params.Vs || 12;
    let f = params.f || 60;
    const Rs = 1.5; // winding + diode resistance
    const VF = 0.7;
    let sim = null;
    const ph = {};

    function simulate() {
      const N = 720;
      const T0 = 1 / f;
      const dt = T0 / N;
      const vpk = mode === 'ct' ? Vs / 2 : Vs;
      const drop = mode === 'bridge' ? 2 * VF : VF;
      const rect = (t) => {
        const vin = vpk * Math.sin(2 * Math.PI * f * t);
        if (mode === 'half') return vin > 0 ? [vin - drop, 1] : [-1, 0];
        return [Math.abs(vin) - drop, vin >= 0 ? 1 : -1];
      };
      let v = filter ? Math.max(0, vpk - drop) * 0.97 : 0;
      const stepOnce = (t) => {
        const [vr, side] = rect(t);
        let iD = 0, iL, iC = 0;
        if (filter) {
          if (vr > v) iD = (vr - v) / Rs;
          iL = v / RL;
          iC = iD - iL;
          v += (iC / C) * dt;
          if (v < 0) v = 0;
        } else {
          v = vr > 0 ? (vr * RL) / (RL + Rs) : 0;
          iL = v / RL;
          iD = iL;
        }
        return { vr, side, iD, iL, iC, v };
      };
      const warm = filter ? Math.min(400, Math.max(30, Math.ceil((6 * RL * C) / T0))) : 1;
      for (let k = 0; k < warm * N; k++) stepOnce(k * dt);
      const rec = [];
      for (let k = 0; k <= 2 * N; k++) {
        const t = k * dt;
        const s = stepOnce(t);
        const vin = Vs * Math.sin(2 * Math.PI * f * t);
        rec.push({ t, vin, v: s.v, iD: s.iD, iL: s.iL, iC: s.iC, side: s.iD > 1e-6 ? s.side : 0 });
      }
      const last = rec.slice(N);
      const vmax = Math.max(...last.map((r) => r.v));
      const vmin = Math.min(...last.map((r) => r.v));
      const vdc = last.reduce((a, r) => a + r.v, 0) / last.length;
      // peak inverse voltage across one diode
      let piv = 0;
      last.forEach((r) => {
        const va = vpk * Math.sin(2 * Math.PI * f * r.t);
        let rev;
        if (mode === 'half') rev = r.v - va;
        else if (mode === 'ct') rev = r.v - va;
        else rev = va < 0 ? r.v + (r.side ? VF : 0) : 0;
        if (rev > piv) piv = rev;
      });
      if (mode === 'bridge') piv = Math.max(piv, vmax + VF * 0.5);
      // what a multimeter reads over one cycle: DC = the average, AC = the rms of what is left
      const stat = (fn) => {
        const xs = last.map(fn);
        const dc = xs.reduce((a, x) => a + x, 0) / xs.length;
        return { dc, ac: Math.sqrt(xs.reduce((a, x) => a + (x - dc) * (x - dc), 0) / xs.length) };
      };
      // potentials of the secondary's two ends above 0 V (the floating bridge winding sits midway between the rails)
      const endA = mode === 'half' ? (r) => r.vin : mode === 'ct' ? (r) => r.vin / 2 : (r) => (r.v + r.vin) / 2;
      const endB = mode === 'half' ? () => 0 : mode === 'ct' ? (r) => -r.vin / 2 : (r) => (r.v - r.vin) / 2;
      const d1 = (r) => (r.side > 0 ? r.iD : 0), d2 = (r) => (r.side < 0 ? r.iD : 0);
      const diode = (vd, id) => { const V = stat(vd), I = stat(id); return { v: V.dc, vac: V.ac, i: I.dc, iac: I.ac }; };
      const mm = { A: stat(endA), B: stat(endB), out: stat((r) => r.v), iC: stat((r) => r.iC), iL: stat((r) => r.iL) };
      mm.D = mode === 'half' ? [diode((r) => endA(r) - r.v, (r) => r.iD)]
        : mode === 'ct' ? [diode((r) => endA(r) - r.v, d1), diode((r) => endB(r) - r.v, d2)]
          : [diode((r) => endA(r) - r.v, d1), diode((r) => endB(r) - r.v, d2), diode((r) => -endA(r), d2), diode((r) => -endB(r), d1)];
      // the transformer windings: v from the top end to the bottom end, i flowing in at the top end. The
      // secondary feeds D1 from its top end (and D2 from its bottom end); the center-tap winding is two halves.
      const wind = (vf, ifn) => { const V = stat(vf), I = stat(ifn); return { v: V.dc, vac: V.ac, i: I.dc, iac: I.ac }; };
      mm.sec = mode === 'half' ? [wind((r) => r.vin, (r) => -r.iD)]
        : mode === 'ct' ? [wind((r) => r.vin / 2, (r) => -d1(r)), wind((r) => r.vin / 2, d2)]
          : [wind((r) => r.vin, (r) => d2(r) - d1(r))];
      // line voltage on the primary (120 V at 60 Hz, 230 V at 50 Hz): its current is the secondary's scaled by the
      // turns ratio (an ideal transformer passes no DC)
      const Vmains = f === 60 ? 120 : 230;
      const n = (mode === 'ct' ? Vs / 2 : Vs) / (Vmains * Math.SQRT2);
      const iPri = stat(mode === 'half' ? (r) => n * r.iD : (r) => n * (d1(r) - d2(r)));
      mm.pri = { v: 0, vac: Vmains, i: 0, iac: iPri.ac };
      sim = { rec, N, T0, vmax, vmin, vdc, ripple: vmax - vmin, piv, IL: vdc / RL, vpk, drop, fr: mode === 'half' ? f : 2 * f, mm };
      ctx.emit(state());
    }
    const state = () => ({ mode, filter, C, RL, f, Vin: Vs, Vpeak: sim ? sim.vmax : 0, Vdc: sim ? sim.vdc : 0, ripple: sim ? sim.ripple : 0, PIV: sim ? sim.piv : 0, IL: sim ? sim.IL : 0 });

    // ------------------------------------------------------------ drawing helpers
    function coil(x, y1, y2, side, turns) {
      const hh = (y2 - y1) / turns;
      g.save();
      g.strokeStyle = T().wire;
      g.lineWidth = 2.4;
      g.beginPath();
      for (let k = 0; k < turns; k++) {
        const cy = y1 + (k + 0.5) * hh;
        g.moveTo(x, cy - hh / 2);
        g.ellipse(x, cy, Math.min(9, hh * 0.45), hh / 2, 0, -Math.PI / 2, Math.PI / 2, side < 0);
      }
      g.stroke();
      g.restore();
    }
    const T = () => ctx.theme();
    function hop(x, y) {
      // wire crossing without connection
      const t = T();
      g.save();
      g.fillStyle = t.simBg;
      g.fillRect(x - 6, y - 3, 12, 6);
      g.strokeStyle = t.wire;
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(x, y, 6, Math.PI, 0);
      g.stroke();
      g.restore();
    }
    function flowSeg(key, pts, i, Iref) {
      // moving charges whose speed follows the current in this segment
      if (Math.abs(i) < Iref * 0.02) return;
      // dir follows the sign of the current: the bridge's AC wires reverse every half-cycle and the
      // capacitor branch reverses when it stops charging and starts feeding the load
      D.flow(g, pts, ph[key] || 0, { spacing: 20, dir: i < 0 ? -1 : 1, r: 3.2 });
    }
    function advance(key, i, Iref, dt) {
      const sp = K.clamp((Math.abs(i) / Iref) * 55, 0, 240);
      ph[key] = (ph[key] || 0) + sp * dt;
    }

    // segment currents at the cursor instant
    function currents(s) {
      const iD = s.iD, iL = s.iL, iC = s.iC;
      const d1 = s.side > 0 ? iD : 0;
      const d2 = s.side < 0 ? iD : 0;
      return { iD, iL, iC, d1, d2 };
    }

    function drawCircuit(t, r, s) {
      const I = currents(s);
      const mm = sim.mm;
      const at = (q) => ({ v: q.dc, vac: q.ac });
      const zero = { v: 0, vac: 0 };
      const Iref = Math.max(1e-6, sim.vpk / RL);
      const yA = r.y + r.h * 0.2;
      const yB = r.y + r.h * 0.8;
      const yM = (yA + yB) / 2;
      // AC line source + transformer
      const x0 = r.x + 18;
      const xP = r.x + r.w * 0.13;
      const xS = r.x + r.w * 0.22;
      D.wire(g, [[x0, yA + 10], [x0, yA - 4], [xP, yA - 4], [xP, yA + 6]]);
      D.wire(g, [[x0, yB - 10], [x0, yB + 4], [xP, yB + 4], [xP, yB - 6]]);
      D.acSource(g, x0, yA + 10, x0, yB - 10, { r: 13, v: 0, vac: mm.pri.vac, i: 0, iac: mm.pri.iac });
      D.label(g, 'AC line', x0, yB + 18, { align: 'center', size: 10, color: t.muted });
      coil(xP, yA + 6, yB - 6, 1, 8);
      // the hand-drawn windings, for the multimeter
      D.meterPart(g, 'inductor', xP, yA + 6, xP, yB - 6, mm.pri);
      if (mode === 'ct') {
        D.meterPart(g, 'inductor', xS, yA + 6, xS, yM, mm.sec[0]);
        D.meterPart(g, 'inductor', xS, yM, xS, yB - 6, mm.sec[1]);
      } else D.meterPart(g, 'inductor', xS, yA + 6, xS, yB - 6, mm.sec[0]);
      g.save();
      g.strokeStyle = t.muted;
      g.lineWidth = 2;
      g.beginPath();
      const cx = (xP + xS) / 2;
      g.moveTo(cx - 2.5, yA); g.lineTo(cx - 2.5, yB);
      g.moveTo(cx + 2.5, yA); g.lineTo(cx + 2.5, yB);
      g.stroke();
      g.restore();
      coil(xS, yA + 6, yB - 6, -1, 8);
      D.wire(g, [[xS, yA + 6], [xS, yA]], at(mm.A));
      D.wire(g, [[xS, yB - 6], [xS, yB]], at(mm.B));
      // secondary polarity marks at the cursor instant
      const pos = s.vin >= 0;
      D.label(g, pos ? '+' : '−', xS + 9, yA - 11, { align: 'center', bold: true, size: 15, color: pos ? t.pos : t.neg });
      D.label(g, pos ? '−' : '+', xS + 9, yB + 12, { align: 'center', bold: true, size: 15, color: pos ? t.neg : t.pos });
      const xL = r.x + r.w * 0.86;
      const xR = xL + 24;
      const xC = r.x + r.w * 0.7;
      const on = t.good;
      const dOpts = (cond) => ({ len: 24, on: cond, onColor: on, color: cond ? on : t.wire });
      const outLabel = (yTop, yBot) => {
        D.label(g, '+', xR, yTop + 14, { align: 'center', bold: true, color: t.pos, size: 14 });
        D.label(g, '−', xR, yBot - 14, { align: 'center', bold: true, color: t.neg, size: 14 });
        D.label(g, 'V_{out}', xR - 6, (yTop + yBot) / 2, { size: 11.5, bold: true, color: t.dark ? t.trace2 : K.mix(t.trace2, '#000000', 0.42) });
      };
      const capRL = (yTop, yBot) => {
        if (filter) {
          // in the steady state no average current flows into the capacitor
          D.capacitor(g, xC, yTop, xC, yBot, { polar: true, v: mm.out.dc, vac: mm.out.ac, i: 0, iac: mm.iC.ac });
          K.sideLabel(g, xC - 6, (yTop + yBot) / 2, 'C', EL.util.fmt(C, 'F'), -1, t);
          D.dot(g, xC, yTop, 3.5);
          D.dot(g, xC, yBot, 3.5);
        }
        D.resistor(g, xL, yTop, xL, yBot, { len: Math.min(56, (yBot - yTop) * 0.55), ohms: RL, v: mm.out.dc, vac: mm.out.ac, i: mm.iL.dc, iac: mm.iL.ac });
        K.sideLabel(g, xL - 4, (yTop + yBot) / 2, 'R_L', EL.util.ohm(RL), -1, t);
      };

      if (mode === 'half') {
        const xd = r.x + r.w * 0.45;
        D.wire(g, [[xS, yA], [xd - 22, yA]], at(mm.A));
        D.diode(g, xd - 22, yA, xd + 22, yA, Object.assign(dOpts(I.d1 > 0), mm.D[0]));
        D.label(g, 'D1', xd, yA - 20, { align: 'center', size: 11.5, bold: true, color: I.d1 > 0 ? on : t.muted });
        D.wire(g, [[xd + 22, yA], [xL, yA], [xL, yA]], at(mm.out));
        D.wire(g, [[xS, yB], [xL, yB]]);
        capRL(yA, yB);
        flowSeg('a', [[xS, yA], [xC, yA]], I.iD, Iref);
        flowSeg('b', [[xS, yB], [xC, yB]].reverse(), I.iD, Iref);
        if (filter) flowSeg('c', [[xC, yA], [xC, yB]], I.iC, Iref);
        flowSeg('d', [[xC, yA], [xL, yA], [xL, yB], [xC, yB]], I.iL, Iref);
        outLabel(yA, yB);
        D.ground(g, xL - (xL - xC) / 2, yB + 10);
      } else if (mode === 'ct') {
        const xd = r.x + r.w * 0.42;
        const xRise = r.x + r.w * 0.58;
        D.wire(g, [[xS, yA], [xd - 22, yA]], at(mm.A));
        D.diode(g, xd - 22, yA, xd + 22, yA, Object.assign(dOpts(I.d1 > 0), mm.D[0]));
        D.wire(g, [[xd + 22, yA], [xL, yA]], at(mm.out));
        D.wire(g, [[xS, yB], [xd - 22, yB]], at(mm.B));
        D.diode(g, xd - 22, yB, xd + 22, yB, Object.assign(dOpts(I.d2 > 0), mm.D[1]));
        D.wire(g, [[xd + 22, yB], [xRise, yB], [xRise, yA]], at(mm.out));
        D.dot(g, xRise, yA, 3.5);
        D.label(g, 'D1', xd, yA - 20, { align: 'center', size: 11.5, bold: true, color: I.d1 > 0 ? on : t.muted });
        D.label(g, 'D2', xd, yB + 20, { align: 'center', size: 11.5, bold: true, color: I.d2 > 0 ? on : t.muted });
        // center tap to the load return
        D.wire(g, [[xS, yM], [xRise - 7, yM]], zero);
        hop(xRise, yM);
        D.meterWire(g, [[xRise - 7, yM], [xRise + 7, yM]], zero); // the wire goes on under the hop
        D.wire(g, [[xRise + 7, yM], [xL, yM]]);
        D.dot(g, xS, yM, 3.5);
        D.label(g, 'CT', xS - 14, yM, { align: 'center', size: 10.5, bold: true, color: t.muted });
        capRL(yA, yM);
        flowSeg('a', [[xS, yA], [xRise, yA]], I.d1, Iref);
        flowSeg('b', [[xS, yB], [xRise, yB], [xRise, yA]], I.d2, Iref);
        flowSeg('e', [[xRise, yA], [xC, yA]], I.iD, Iref);
        if (filter) flowSeg('c', [[xC, yA], [xC, yM]], I.iC, Iref);
        flowSeg('d', [[xC, yA], [xL, yA], [xL, yM], [xC, yM]], I.iL, Iref);
        flowSeg('f', [[xC, yM], [xS, yM]], I.iD, Iref);
        outLabel(yA, yM);
        D.ground(g, (xC + xL) / 2, yM + 10);
      } else {
        // bridge: AC to top and bottom corners, + from the right corner, − from the left
        const xDc = r.x + r.w * 0.45;
        const sz = Math.min(r.w * 0.13, (yB - yA) * 0.32);
        const yDc = yM;
        const Tp = [xDc, yDc - sz], Bm = [xDc, yDc + sz], Lf = [xDc - sz, yDc], Rt = [xDc + sz, yDc];
        const yG = Math.min(r.y + r.h - 6, yB + 18);
        const pos1 = I.d1 > 0; // D1 & D4 conduct on the positive half
        const pos2 = I.d2 > 0; // D2 & D3 on the negative half
        D.wire(g, [[xS, yA], [xDc, yA], Tp], at(mm.A));
        D.wire(g, [[xS, yB], [xDc, yB], Bm], at(mm.B));
        const dd = (a, b, cond, lab, lx, ly, k) => {
          D.diode(g, a[0], a[1], b[0], b[1], Object.assign(dOpts(cond), { len: 22 }, mm.D[k]));
          D.label(g, lab, lx, ly, { align: 'center', size: 11, bold: true, color: cond ? on : t.muted });
        };
        dd(Tp, Rt, pos1, 'D1', xDc + sz * 0.5 + 14, yDc - sz * 0.5 - 10, 0);
        dd(Bm, Rt, pos2, 'D2', xDc + sz * 0.5 + 14, yDc + sz * 0.5 + 10, 1);
        dd(Lf, Tp, pos2, 'D3', xDc - sz * 0.5 - 14, yDc - sz * 0.5 - 10, 2);
        dd(Lf, Bm, pos1, 'D4', xDc - sz * 0.5 - 14, yDc + sz * 0.5 + 10, 3);
        [Tp, Bm, Lf, Rt].forEach((p) => D.dot(g, p[0], p[1], 3.5));
        // no ground symbol here: the output − rail is 0 V
        D.wire(g, [Rt, [xL, yDc]], at(mm.out));
        D.wire(g, [Lf, [Lf[0], yB - 7]], zero);
        hop(Lf[0], yB);
        D.meterWire(g, [[Lf[0], yB - 7], [Lf[0], yB + 7]], zero); // the wire goes on under the hop
        D.wire(g, [[Lf[0], yB + 7], [Lf[0], yG], [xL, yG]], zero);
        capRL(yDc, yG);
        flowSeg('a', [[xS, yA], [xDc, yA], Tp], I.d1 - I.d2, Iref);
        flowSeg('b', [[xS, yB], [xDc, yB], Bm], I.d2 - I.d1, Iref);
        flowSeg('e', [Rt, [xC, yDc]], I.iD, Iref);
        if (filter) flowSeg('c', [[xC, yDc], [xC, yG]], I.iC, Iref);
        flowSeg('d', [[xC, yDc], [xL, yDc], [xL, yG], [xC, yG]], I.iL, Iref);
        flowSeg('f', [[xC, yG], [Lf[0], yG], Lf], I.iD, Iref);
        outLabel(yDc, yG);
      }
      return Iref;
    }

    function drawScopes(t, rs, rr, s, tCur) {
      const vpdChoices = [1, 2, 5, 10];
      const vpd = vpdChoices.find((v) => Vs / v <= 3.6) || 10;
      const msDiv = (2 / f) * 1000 / 10;
      D.scope(g, rs, {
        divX: 10,
        divY: 8,
        tSpan: 2 / f,
        vPerDiv: vpd,
        cursorT: tCur,
        traces: [
          { points: sim.rec.map((r) => [r.t, r.vin]), color: t.trace1, label: 'IN  secondary' },
          { points: sim.rec.map((r) => [r.t, r.v]), color: t.trace2, label: 'OUT across R_L', width: 2.6 },
        ],
        footer: vpd + ' V/div   ' + EL.util.sig(msDiv, 2) + ' ms/div',
      });
      // DC level marker
      const vdcY = rs.y + rs.h / 2 - (sim.vdc / vpd) * (rs.h / 8);
      g.save();
      g.strokeStyle = t.trace2;
      g.globalAlpha = 0.6;
      g.setLineDash([2, 4]);
      g.beginPath();
      g.moveTo(rs.x, vdcY);
      g.lineTo(rs.x + rs.w, vdcY);
      g.stroke();
      g.restore();
      D.label(g, 'V_{DC} ' + sim.vdc.toFixed(2) + ' V', rs.x + rs.w - 8, vdcY - 9, { align: 'right', size: 10.5, mono: true, color: t.trace2 });
      // ripple panel: output with the DC removed, zoomed in
      const rip = Math.max(sim.ripple, 0.001);
      const rv = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10].find((v) => rip / v <= 3.2) || 10;
      D.scope(g, rr, {
        divX: 10,
        divY: 4,
        tSpan: 2 / f,
        vPerDiv: rv,
        cursorT: tCur,
        traces: [{ points: sim.rec.map((r) => [r.t, r.v - sim.vdc]), color: t.trace3, label: 'RIPPLE (AC-coupled)' }],
        footer: (rv < 1 ? rv * 1000 + ' mV' : rv + ' V') + '/div',
      });
      D.label(g, 'V_{r(pp)} = ' + (sim.ripple < 1 ? (sim.ripple * 1000).toFixed(0) + ' mV' : sim.ripple.toFixed(2) + ' V'), rr.x + rr.w - 8, rr.y + 12, { align: 'right', size: 10.5, mono: true, bold: true, color: t.trace3 });
    }

    function layout(W, H) {
      if (W >= 620) {
        const cw = W * 0.5;
        return {
          circ: { x: 6, y: 18, w: cw - 12, h: H - 30 },
          scope: { x: cw + 6, y: 8, w: W - cw - 14, h: (H - 22) * 0.64 },
          rip: { x: cw + 6, y: 8 + (H - 22) * 0.64 + 8, w: W - cw - 14, h: (H - 22) * 0.36 },
        };
      }
      const ch = H * 0.44;
      return {
        circ: { x: 4, y: 14, w: W - 8, h: ch - 18 },
        scope: { x: 6, y: ch + 4, w: W - 12, h: H * 0.34 },
        rip: { x: 6, y: ch + 4 + H * 0.34 + 8, w: W - 12, h: H - (ch + 4 + H * 0.34 + 8) - 6 },
      };
    }

    let noteKey = '';
    function narrate(s) {
      const name = { half: 'half-wave', ct: 'center-tapped full-wave', bridge: 'bridge full-wave' }[mode];
      let key = mode + filter + (s.side > 0 ? 'p' : s.side < 0 ? 'n' : '0');
      let md;
      const half = s.vin >= 0 ? 'positive' : 'negative';
      if (s.side === 0) {
        md = filter
          ? '**' + name[0].toUpperCase() + name.slice(1) + ', between peaks.** The input has dropped below the capacitor voltage, so every diode is reverse-biased. The **capacitor alone** feeds the load and slowly discharges — that sag is the ripple.'
          : mode === 'half'
            ? '**Half-wave, negative half-cycle.** The diode is reverse-biased and blocks: no current flows and the output is zero. Half of every cycle is simply thrown away.'
            : '**Near the zero crossing.** The input is smaller than the diode drop, so no diode conducts for a moment.';
      } else if (mode === 'half') {
        md = '**Half-wave, positive half-cycle.** D1 is forward-biased and passes the half-cycle to the load (minus about 0.7 V).' + (filter ? ' Most of the current is a short pulse that recharges the capacitor near the peak.' : '');
      } else if (mode === 'ct') {
        md = '**Center-tap, ' + half + ' half-cycle.** ' + (s.side > 0 ? 'D1' : 'D2') + ' conducts, using the ' + (s.side > 0 ? 'top' : 'bottom') + ' half of the winding; the other diode is reverse-biased. Either way current flows **the same way** through $R_L$.';
      } else {
        md = '**Bridge, ' + half + ' half-cycle.** ' + (s.side > 0 ? 'D1 and D4' : 'D2 and D3') + ' conduct (two diodes in series, so about 1.4 V is lost); the other pair is reverse-biased. The current through $R_L$ always flows from + to −.';
      }
      if (key !== noteKey) {
        noteKey = key;
        ctx.note(md);
      }
    }

    const roPk = ctx.readout('Peak output $V_{p(out)}$');
    const roDc = ctx.readout('DC output $V_{DC}$', { color: 'var(--c-trace2)' });
    const roRp = ctx.readout('Ripple $V_{r(pp)}$', { color: 'var(--c-trace3)' });
    const roFr = ctx.readout('Ripple frequency');
    const roPiv = ctx.readout('PIV per diode');
    const loop = ctx.loop((dt, tt) => {
      const t = ctx.theme();
      if (!sim) simulate();
      c.clear();
      const L = layout(c.W, c.H);
      const frac = (tt / 2.4) % 2; // two cycles every 4.8 s at 1×
      const idx = Math.min(sim.rec.length - 1, Math.round((frac / 2) * (sim.rec.length - 1)));
      const s = sim.rec[idx];
      const I = currents(s);
      const Iref = Math.max(1e-6, sim.vpk / RL);
      ['a', 'b', 'c', 'd', 'e', 'f'].forEach((k) => {
        const map = mode === 'half' ? { a: I.iD, b: I.iD, c: I.iC, d: I.iL } : mode === 'ct' ? { a: I.d1, b: I.d2, e: I.iD, c: I.iC, d: I.iL, f: I.iD } : { a: I.d1 - I.d2, b: I.d2 - I.d1, e: I.iD, c: I.iC, d: I.iL, f: I.iD };
        if (map[k] != null) advance(k, map[k], Iref, dt);
      });
      drawCircuit(t, L.circ, s);
      drawScopes(t, L.scope, L.rip, s, s.t);
      const title = { half: 'Half-wave rectifier', ct: 'Center-tapped full-wave', bridge: 'Bridge rectifier' }[mode];
      D.label(g, title + (filter ? ' + capacitor filter' : ''), L.circ.x + 4, L.circ.y - 4, { size: 12.5, bold: true, color: t.ink });
      roPk.set(sim.vmax.toFixed(2) + ' V');
      roDc.set(sim.vdc.toFixed(2) + ' V');
      roRp.set(sim.ripple < 1 ? (sim.ripple * 1000).toFixed(0) + ' mV' : sim.ripple.toFixed(2) + ' V');
      roFr.set(sim.fr + ' Hz');
      roPiv.set(sim.piv.toFixed(1) + ' V');
      narrate(s);
    });
    ctx.playbar(loop);
    const redo = () => { simulate(); loop.redraw(); };
    const segM = ctx.segmented({ label: 'Circuit', options: [['half', 'Half-wave'], ['ct', 'Center-tap'], ['bridge', 'Bridge']], value: mode, onChange: (v) => { mode = v; redo(); } });
    const tgF = ctx.toggle({ label: 'Filter capacitor', value: filter, onChange: (v) => { filter = v; redo(); } });
    const CS = [47e-6, 100e-6, 220e-6, 470e-6, 1000e-6, 2200e-6];
    const selC = ctx.select({ label: 'Capacitor C', options: CS.map((v) => [v, EL.util.fmt(v, 'F')]), value: C, onChange: (v) => { C = Number(v); redo(); } });
    const RS = [100, 220, 470, 1000, 2200];
    const selR = ctx.select({ label: 'Load resistor $R_L$', options: RS.map((v) => [v, EL.util.ohm(v)]), value: RL, onChange: (v) => { RL = Number(v); redo(); } });
    const slV = ctx.slider({ label: 'Secondary peak voltage', min: 6, max: 30, step: 0.5, value: Vs, unit: 'V', onInput: (v) => { Vs = v; redo(); } });
    const selF = ctx.select({ label: 'Line frequency', options: [[60, '60 Hz'], [50, '50 Hz']], value: f, onChange: (v) => { f = Number(v); redo(); } });
    simulate();
    return {
      state,
      set(p) {
        if (p.mode) { mode = p.mode; segM.set(mode); }
        if (p.filter != null) { filter = !!p.filter; tgF.input.checked = filter; }
        if (p.C != null) { C = Number(p.C); selC.input.value = String(C); }
        if (p.RL != null) { RL = Number(p.RL); selR.input.value = String(RL); }
        if (p.Vs != null) { Vs = Number(p.Vs); slV.set(Vs); }
        if (p.f != null) { f = Number(p.f); selF.input.value = String(f); }
        redo();
      },
    };
  },
});
