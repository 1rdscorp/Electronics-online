/* AC & Reactive Circuits — sim: capacitor-inside
 * Cutaway of a capacitor being charged and discharged through a resistor: charges on the plates,
 * polarizing dielectric molecules, field lines, carriers moving in the wires, and the exponential graphs.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.acKit;

  EL.sim('capacitor-inside', {
    title: 'Inside a capacitor: charging and discharging',
    kind: 'animation',
    category: 'analog',
    subcategory: 'ac-circuits',
    description: 'Watch charge pile up on the plates, the dielectric molecules polarize and the current die away exponentially — then discharge it again.',
    howto:
      '* The switch starts in the **Charge** position. Charges move in the wires (shown with your current-direction setting) but **none cross the dielectric**.\n' +
      '* Move the switch to **Open** to see that a charged capacitor holds its voltage, then to **Discharge** to empty it through the resistor.\n' +
      '* Change **R** or **C** to change the time constant τ = RC. The graph is always scaled to 6τ.',
    defaults: { R: 4700, C: 220e-6, Vs: 9 },
    create(root, params, ctx) {
      const c = ctx.canvas({ aspect: 1.85, minHeight: 380, maxHeight: 480 });
      const g = c.g;
      const RS = K.eseries(1000, 10000, 'E12');
      const CS = K.eseries(100e-6, 1000e-6, 'E6');
      let R = Number(params.R);
      let C = Number(params.C);
      const Vs = Number(params.Vs) || 9;
      let sw = 'charge';
      let v = 0;
      let t = 0;
      let hist = [[0, 0, Vs / R]];
      let flowPh = 0;
      let lastNote = '';
      let clock = 0;
      const rnd = EL.util.rng(11);
      const COLS = 3;
      const ROWS = 7;
      const mols = [];
      for (let i = 0; i < COLS * ROWS; i++) mols.push({ a0: (rnd.next() - 0.5) * Math.PI * 2, jx: rnd.next() - 0.5, jy: rnd.next() - 0.5, ph: rnd.next() * 6.28 });

      const tau = () => R * C;
      const current = () => (sw === 'charge' ? (Vs - v) / R : sw === 'discharge' ? -v / R : 0);

      function restartTrace() {
        t = 0;
        hist = [[0, v, current()]];
      }

      function step(dt) {
        if (dt <= 0) return;
        const target = sw === 'charge' ? Vs : sw === 'discharge' ? 0 : v;
        v = K.relax(v, target, dt, tau());
        if (Math.abs(target - v) < Vs * 1e-3) v = target; // settled: the current reads 0, not a few picoamps
        t += dt;
        const i = current();
        const span = 6 * tau();
        if (t <= span * 1.02) hist.push([t, v, i]);
        // charges in the wire drift at a speed proportional to the current
        flowPh += dt * Math.max(-260, Math.min(260, 200 * (i / (Vs / 1000))));
      }

      function layout() {
        const W = c.W;
        const H = c.H;
        const wide = W >= 620;
        const cir = wide ? { x: 0, y: 0, w: W * 0.63, h: H } : { x: 0, y: 0, w: W, h: H * 0.6 };
        const gr = wide ? { x: W * 0.645, y: 12, w: W * 0.355 - 12, h: H - 24 } : { x: 10, y: H * 0.6 + 4, w: W - 20, h: H * 0.4 - 14 };
        return { W, H, wide, cir, gr };
      }

      function draw() {
        const T = ctx.theme();
        const Lo = layout();
        const { cir } = Lo;
        c.clear();
        const P = Math.max(0, Math.min(1, v / Vs));
        const i = current();
        const I0 = Vs / R;

        /* ---------------- geometry of the circuit */
        const ox = cir.x;
        const oy = cir.y;
        const cw = cir.w;
        const ch = cir.h;
        const yT = oy + Math.max(46, ch * 0.13);
        const yB = oy + ch * 0.92;
        const xb = ox + Math.max(30, cw * 0.075);
        const bTop = oy + ch * 0.44;
        const bBot = oy + ch * 0.6;
        const xC1 = ox + Math.max(cw * 0.2, xb + 64); // charge contact
        const yDC = yT + Math.max(30, ch * 0.13); // discharge contact
        const xP = ox + cw * 0.31; // switch pivot
        const pw = Math.max(9, cw * 0.022); // plate thickness
        const xA = ox + cw * 0.67; // plate A (left)
        const gap = Math.max(64, cw * 0.17);
        const xB = xA + gap + pw; // plate B (right)
        const pTop = yT + Math.max(32, ch * 0.14);
        const pBot = yB - Math.max(42, ch * 0.13);
        const xR1 = xP + Math.max(14, cw * 0.035);
        const xR2 = xA - Math.max(28, cw * 0.07);

        // carrier paths in the direction of conventional current while charging
        const P1 = [[xb, bTop - 7], [xb, yT], [xC1, yT]];
        const P2 = [[xP, yT], [xA, yT], [xA, pTop]];
        const P3 = [[xB, pBot], [xB, yB], [xC1, yB]];
        const P6 = [[xC1, yB], [xb, yB], [xb, bBot + 7]];
        const P4 = [[xC1, yB], [xC1, yDC]];

        /* ---------------- dielectric block */
        const dx1 = xA + pw / 2;
        const dx2 = xB - pw / 2;
        g.save();
        g.fillStyle = K.alpha(T.oxide, T.dark ? 0.55 : 0.55);
        g.fillRect(dx1, pTop, dx2 - dx1, pBot - pTop);
        g.restore();

        // field lines from + plate to − plate
        const nLines = 6;
        if (P > 0.02) {
          for (let k = 0; k < nLines; k++) {
            const yy = pTop + ((k + 0.5) * (pBot - pTop)) / nLines;
            D.arrow(g, dx1 + 3, yy, dx2 - 3, yy, { color: K.alpha(T.field, 0.12 + 0.7 * P), width: 1 + 1.4 * P, head: 7 });
          }
        }
        // polarizing molecules (dipoles: − end toward the + plate)
        const align = Math.min(1, P * 1.25);
        const rows = Math.max(4, Math.min(ROWS, Math.round((pBot - pTop) / 26)));
        const mx1 = dx1 + 12;
        const mx2 = dx2 - 12;
        mols.slice(0, COLS * rows).forEach((m, idx) => {
          const col = idx % COLS;
          const row = Math.floor(idx / COLS);
          const mx = mx1 + ((col + 0.5 + m.jx * 0.3) * (mx2 - mx1)) / COLS;
          const my = pTop + ((row + 0.5 + m.jy * 0.3) * (pBot - pTop)) / rows;
          const wob = 0.25 * (1 - align) * Math.sin(clock * 2.3 + m.ph);
          const a = m.a0 * (1 - align) + wob;
          const d = 4.5 + 4 * P;
          const r = Math.min(4.3, (mx2 - mx1) / COLS / 4.4);
          g.save();
          g.translate(mx, my);
          g.rotate(a);
          g.strokeStyle = K.alpha(T.muted, 0.6);
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(-d / 2, 0);
          g.lineTo(d / 2, 0);
          g.stroke();
          g.fillStyle = K.alpha(T.neg, 0.25 + 0.6 * P);
          g.beginPath();
          g.arc(-d / 2, 0, r, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = K.alpha(T.pos, 0.25 + 0.6 * P);
          g.beginPath();
          g.arc(d / 2, 0, r, 0, Math.PI * 2);
          g.fill();
          g.restore();
        });

        /* ---------------- wires */
        const wcol = T.wire;
        // potentials for the multimeter (0 V: the battery's negative side): the switch pivot sits at the
        // contact it touches; when open, no current flows in R and it follows plate A
        const vPivot = sw === 'charge' ? Vs : sw === 'discharge' ? 0 : v;
        D.wire(g, P1, { color: wcol, v: Vs });
        D.wire(g, [[xP, yT], [xR1, yT]], { color: wcol, v: vPivot });
        D.wire(g, [[xR2, yT], [xA, yT], [xA, pTop]], { color: wcol, v });
        D.wire(g, P3, { color: wcol, v: 0 });
        D.wire(g, P6, { color: wcol, v: 0 });
        D.wire(g, [[xC1, yB], [xC1, yDC]], { color: wcol, v: 0 });
        D.dot(g, xC1, yB, 3.5, wcol);
        D.resistor(g, xR1, yT, xR2, yT, { len: Math.min(64, xR2 - xR1 - 8), label: 'R', value: EL.util.ohm(R), ohms: R, v: i * R, i });
        D.battery(g, xb, bTop - 7, xb, bBot + 7, { label: Vs + ' V', labelSide: -1, volts: Vs, i: sw === 'charge' ? -i : 0 });

        // SPDT switch
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = wcol;
        g.lineWidth = 2.5;
        let bx = xC1;
        let by = yT;
        if (sw === 'discharge') by = yDC;
        if (sw === 'open') {
          by = yT + (yDC - yT) * 0.5;
          bx = xC1 + (xP - xC1) * 0.45;
        }
        g.save();
        g.strokeStyle = T.ink;
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(xP, yT);
        g.lineTo(bx + (sw === 'open' ? 0 : 4), by + (sw === 'charge' ? -1 : 0));
        g.stroke();
        g.restore();
        [[xC1, yT], [xC1, yDC], [xP, yT]].forEach(([x, y]) => {
          g.beginPath();
          g.arc(x, y, 3.4, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        });
        g.restore();
        D.label(g, 'charge', xC1 - 6, yT - 11, { align: 'center', size: 10.5, color: sw === 'charge' ? T.ink : T.muted, bold: sw === 'charge' });
        D.label(g, 'discharge', xC1 + 7, yDC + 1, { size: 10.5, color: sw === 'discharge' ? T.ink : T.muted, bold: sw === 'discharge' });
        D.label(g, 'switch', xP + 3, yT + 14, { size: 10.5, color: T.muted });
        // the switch is painted here, so record it for the multimeter: each throw is a switch to the pivot
        D.meterPart(g, 'switch', xC1, yT, xP, yT, { closed: sw === 'charge', v: Vs - vPivot, i: sw === 'charge' ? i : 0 });
        D.meterPart(g, 'switch', xC1, yDC, xP, yT, { closed: sw === 'discharge', v: -vPivot, i: sw === 'discharge' ? i : 0 });

        /* ---------------- plates */
        [[xA, T.pos], [xB, T.neg]].forEach(([x]) => {
          g.save();
          const gr = g.createLinearGradient(x - pw / 2, 0, x + pw / 2, 0);
          gr.addColorStop(0, T.metal);
          gr.addColorStop(0.5, K.alpha(T.metal, 0.55));
          gr.addColorStop(1, T.metal);
          g.fillStyle = gr;
          g.fillRect(x - pw / 2, pTop, pw, pBot - pTop);
          g.strokeStyle = T.wire;
          g.lineWidth = 1.2;
          g.strokeRect(x - pw / 2, pTop, pw, pBot - pTop);
          g.restore();
        });
        // the capacitor is painted here too: each plate is a conductor the meter can touch, and the
        // capacitor itself sits between the middles of the two plates (plate A first)
        const pMid = (pTop + pBot) / 2;
        D.meterWire(g, [[xA, pTop], [xA, pMid]], { v });
        D.meterWire(g, [[xB, pMid], [xB, pBot]], { v: 0 });
        D.meterPart(g, 'capacitor', xA, pMid, xB, pMid, { v, i, label: 'C', across: Math.min(40, (pBot - pTop) / 2) });
        // charges on the inner faces
        const nMax = Math.max(6, Math.min(12, Math.round((pBot - pTop) / 16)));
        const n = Math.round(P * nMax);
        for (let k = 0; k < n; k++) {
          const yy = pTop + ((k + 0.5) * (pBot - pTop)) / nMax;
          D.label(g, '+', dx1 + 6, yy, { align: 'center', bold: true, size: 13, color: T.pos });
          g.save();
          g.fillStyle = T.electron;
          g.beginPath();
          g.arc(dx2 - 6, yy, 3.8, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = T.simBg;
          g.lineWidth = 1.3;
          g.beginPath();
          g.moveTo(dx2 - 8, yy);
          g.lineTo(dx2 - 4, yy);
          g.stroke();
          g.restore();
        }

        /* ---------------- moving charges (direction follows the learner's setting) */
        const flowing = Math.abs(i) > I0 * 0.01;
        if (flowing) {
          const sg = i >= 0 ? 1 : -1;
          const o = { spacing: 20, r: 3.4, dir: sg };
          if (sw === 'charge') {
            [P1, P2, P3, P6].forEach((p) => D.flow(g, p, flowPh * sg, o));
          } else if (sw === 'discharge') {
            [P2, P3, P4].forEach((p) => D.flow(g, p, flowPh * sg, o));
          }
        }

        /* ---------------- labels */
        const midX = (dx1 + dx2) / 2;
        K.tag(g, 'dielectric', midX, pBot + 13, { align: 'center', size: 11, color: T.muted });
        K.tag(g, '(insulator)', midX, pBot + 27, { align: 'center', size: 10, color: T.muted });
        if (P > 0.05) K.tag(g, 'E field', midX, pTop - 10, { align: 'center', size: 11, color: T.field, bold: true });
        K.tag(g, 'plate A', xA - pw / 2 - 5, pBot - 8, { align: 'right', size: 10.5, color: T.muted });
        K.tag(g, 'plate B', xB + pw / 2 + 5, pTop + 8, { size: 10.5, color: T.muted });
        if (Lo.wide) D.label(g, 'C = ' + ctx.fmt(C, 'F'), xB + pw / 2 + 5, pTop + 24, { size: 10.5, color: T.muted, mono: true });
        // voltmeter display across the plates
        const lw = 92;
        const lx = Lo.wide ? Math.min(cir.x + cw - lw - 6, xB + pw / 2 + 8) : xC1 + 12;
        const ly = Lo.wide ? pBot - 26 : (pTop + pBot) / 2 - 12;
        D.lcd(g, lx, ly, lw, 24, ctx.fmt(v, 'V'), { size: 13 });
        D.label(g, 'v_C', lx + 6, ly + 12, { size: 11, bold: true, color: T.dark ? '#7df0a8' : '#1d3b22' });

        /* ---------------- graph */
        drawGraph(T, Lo.gr, I0);

        /* ---------------- narration */
        const tt = t / tau();
        let note;
        if (sw === 'charge') {
          if (P > 0.993) note = '**Fully charged.** $v_C = V_S$ and the current has stopped. The capacitor now stores energy $W = \\frac{1}{2}{C}{V}^2$ = **' + ctx.fmt(0.5 * C * v * v, 'J') + '** in the electric field across the stretched, lined-up molecules of the dielectric. Try **Open**, then **Discharge**.';
          else if (tt < 0.25 && P < 0.25) note = '**Switch closed — charging starts.** The battery pulls electrons off plate A and pushes the same number onto plate B. None cross the gap: the dielectric is an insulator. The empty capacitor has no voltage yet, so the whole supply is across R and the current is at its largest, $I_0 = V_S/R$ = ' + ctx.fmt(I0, 'A') + '.';
          else if (P < 0.95) note = '**Charging.** Each arriving electron makes plate B more negative and plate A more positive. That growing $v_C$ pushes back against the battery, leaving less voltage across R, so the **current falls** — fast at first, then ever more slowly. After one τ the capacitor is 63 % charged.';
          else note = '**Nearly full.** After about 3τ the capacitor holds 95 % of its final charge; after 5τ it is taken as fully charged.';
        } else if (sw === 'open') {
          note = P > 0.02
            ? '**Switch open.** The charge has no path to leave by, so the capacitor **holds its voltage** — an ideal one forever, a real one leaks slowly. This is why a charged capacitor can still give a shock after the power is switched off.'
            : '**Switch open** with an empty capacitor: nothing happens. Choose **Charge** to start.';
        } else if (P < 0.007) note = '**Empty.** The plates are neutral again, the field is gone and the molecules have relaxed. The stored energy was turned into heat in R.';
        else note = '**Discharging.** With the battery out of the circuit, the extra electrons on plate B flow around through R back to plate A. The current now flows the **opposite way** to charging; it starts at $v_C/R$ and decays with the same τ — after one τ only 37 % of the voltage is left.';
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }

        roV.set(ctx.fmt(v, 'V'));
        roI.set(ctx.fmt(i, 'A'));
        roQ.set(ctx.fmt(C * v, 'C'));
        roW.set(ctx.fmt(0.5 * C * v * v, 'J'));
        roTau.set(ctx.fmt(tau(), 's'));
        roT.set(ctx.fmt(t, 's'));
      }

      function drawGraph(T, r, I0) {
        K.panel(g, r.x, r.y, r.w, r.h);
        const span = 6 * tau();
        const pad = { l: 34, r: 12, t: 30, b: 26 };
        const px = r.x + pad.l;
        const py = r.y + pad.t;
        const pwid = r.w - pad.l - pad.r;
        const ph = r.h - pad.t - pad.b;
        const X = (tt) => px + (tt / span) * pwid;
        const Y = (fr) => py + ph - fr * ph;
        // legend
        D.wire(g, [[r.x + 10, r.y + 14], [r.x + 26, r.y + 14]], { color: T.analog, width: 2.6 });
        D.label(g, 'v_C', r.x + 30, r.y + 14, { size: 11.5, bold: true, color: T.analog });
        D.wire(g, [[r.x + 62, r.y + 14], [r.x + 78, r.y + 14]], { color: T.accent, width: 2.6, dash: [5, 3] });
        D.label(g, 'current |i|', r.x + 82, r.y + 14, { size: 11.5, bold: true, color: T.accent });
        D.label(g, 't →', r.x + r.w - 10, r.y + 14, { size: 10.5, color: T.muted, align: 'right' });
        // grid + tau ticks
        g.save();
        g.strokeStyle = T.grid;
        g.lineWidth = 1;
        g.beginPath();
        for (let k = 0; k <= 6; k++) {
          g.moveTo(Math.round(X(k * tau())) + 0.5, py);
          g.lineTo(Math.round(X(k * tau())) + 0.5, py + ph);
        }
        for (let j = 0; j <= 4; j++) {
          g.moveTo(px, Math.round(py + (j * ph) / 4) + 0.5);
          g.lineTo(px + pwid, Math.round(py + (j * ph) / 4) + 0.5);
        }
        g.stroke();
        g.strokeStyle = T.muted;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px, py + ph);
        g.lineTo(px + pwid, py + ph);
        g.stroke();
        g.restore();
        for (let k = 0; k <= 6; k++) D.label(g, k ? k + 'τ' : '0', X(k * tau()), py + ph + 12, { align: 'center', size: 10.5, color: T.muted, mono: true });
        D.label(g, Vs + ' V', px - 4, Y(1), { align: 'right', size: 10, color: T.analog, mono: true });
        D.label(g, 'I_0', px + 4, Y(1) + 9, { size: 10, color: T.accent, mono: true });
        D.label(g, '0', px - 4, Y(0), { align: 'right', size: 10, color: T.muted, mono: true });
        // the 63 % / 37 % landmark
        const charging = sw !== 'discharge';
        const lm = charging ? 0.632 : 0.368;
        K.dashed(g, px, Y(lm), X(tau()), Y(lm), K.alpha(T.analog, 0.6), [3, 3]);
        K.dashed(g, X(tau()), Y(lm), X(tau()), py + ph, K.alpha(T.analog, 0.6), [3, 3]);
        D.label(g, charging ? '63 %' : '37 %', px - 4, Y(lm), { align: 'right', size: 10, color: T.analog, mono: true });
        // curves
        const cv = (col, frac, dash) => {
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 2.6;
          g.lineJoin = 'round';
          if (dash) g.setLineDash(dash);
          g.beginPath();
          hist.forEach((p, k) => {
            const yy = Y(Math.max(0, Math.min(1.05, frac(p))));
            k ? g.lineTo(X(p[0]), yy) : g.moveTo(X(p[0]), yy);
          });
          g.stroke();
          g.restore();
        };
        // current is drawn as |i| / I0 so charging and discharging both fit
        cv(T.accent, (p) => Math.abs(p[2]) / I0, [6, 3]);
        cv(T.analog, (p) => p[1] / Vs);
        if (sw === 'discharge' && hist.length > 2) K.tag(g, 'v_C and |i| fall together', px + pwid - 4, py + 12, { align: 'right', size: 10.5, color: T.muted });
        const last = hist[hist.length - 1];
        if (last && last[0] <= span) {
          D.dot(g, X(last[0]), Y(last[1] / Vs), 4.5, T.analog);
          D.dot(g, X(last[0]), Y(Math.abs(last[2]) / I0), 4, T.accent);
        }
      }

      const loop = ctx.loop((dt) => {
        clock += dt;
        // sub-steps keep the history smooth at high speed
        const n = Math.max(1, Math.ceil(dt / 0.02));
        for (let k = 0; k < n; k++) step(dt / n);
        draw();
        ctx.emit(state());
      });
      ctx.playbar(loop, {
        reset: () => {
          v = 0;
          sw = 'charge';
          segSw.set('charge');
          restartTrace();
        },
      });
      const segSw = ctx.segmented({
        label: 'Switch',
        options: [['charge', 'Charge'], ['open', 'Open'], ['discharge', 'Discharge']],
        value: sw,
        onChange: (x) => {
          sw = x;
          restartTrace();
          loop.redraw();
          if (EL.settings.get('motion') !== 'reduced') loop.play();
        },
      });
      const sR = ctx.slider({ label: 'Resistance R', min: 0, max: RS.length - 1, step: 1, value: K.nearestIndex(RS, R), fmt: (k) => EL.util.ohm(RS[k]), onInput: (k) => { R = RS[k]; restartTrace(); loop.redraw(); } });
      const sC = ctx.slider({ label: 'Capacitance C', min: 0, max: CS.length - 1, step: 1, value: K.nearestIndex(CS, C), fmt: (k) => ctx.fmt(CS[k], 'F'), onInput: (k) => { C = CS[k]; restartTrace(); loop.redraw(); } });

      const roV = ctx.readout('Capacitor voltage $v_C$', { color: 'var(--c-analog)' });
      const roI = ctx.readout('Current $i$', { color: 'var(--c-accent)' });
      const roQ = ctx.readout('Charge $Q = C\\,v_C$');
      const roW = ctx.readout('Energy ½ $C\\,v_C^2$');
      const roTau = ctx.readout('$\\tau = RC$');
      const roT = ctx.readout('Time since switching');

      function state() {
        return { mode: sw, vC: v, i: current(), Q: C * v, W: 0.5 * C * v * v, t, R, C, tau: tau(), Vs };
      }
      return {
        state,
        set(p) {
          if (p.R != null) { R = Number(p.R); sR.set(K.nearestIndex(RS, R)); }
          if (p.C != null) { C = Number(p.C); sC.set(K.nearestIndex(CS, C)); }
          if (p.mode) { sw = p.mode; segSw.set(sw); }
          restartTrace();
          loop.redraw();
        },
      };
    },
  });
})();
