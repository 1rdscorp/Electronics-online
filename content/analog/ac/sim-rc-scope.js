/* AC & Reactive Circuits — sim: rc-scope (lab bench)
 * An RC circuit driven by a switch (single step) or a square-wave generator, with a two-channel
 * oscilloscope, τ markers and a draggable time cursor. Used by the rc-charging-lab.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.acKit;

  EL.sim('rc-scope', {
    title: 'RC circuit on the oscilloscope',
    kind: 'bench',
    category: 'analog',
    subcategory: 'ac-circuits',
    description: 'An RC circuit driven by a switch or a square-wave generator, wired to a two-channel oscilloscope with τ markers and a measuring cursor.',
    howto:
      '* **Switch mode:** throw the switch to **A** to charge the capacitor from 10 V through R; the scope captures one sweep (single-shot trigger). Throw it to **B** to discharge.\n' +
      '* **CH1** (yellow) shows the capacitor voltage $v_C$. **CH2** (cyan) shows the resistor voltage $v_R$ — or the current $i = v_R/R$.\n' +
      '* Drag on the screen (or use the **Cursor** slider) to read the time and the voltages at any point. Find where $v_C$ reaches 6.32 V: that time is one time constant.\n' +
      '* **Square-wave mode:** the generator switches between 0 and 10 V. Compare a half-period much longer than τ with one much shorter.',
    defaults: { R: 10000, C: 10e-6, mode: 'step', f: 50 },
    create(root, params, ctx) {
      const c = ctx.canvas({ aspect: 1.75, minHeight: 440, maxHeight: 540 });
      const g = c.g;
      const Vs = 10;
      const RS = K.eseries(100, 100000, 'E12');
      const CS = K.eseries(1e-9, 100e-6, 'E6');
      const FS = K.seq125(1, 100000);
      const TD = K.seq125(1e-6, 2);
      const SWEEP = 2.6; // real seconds per sweep at 1×
      const V1 = 2; // CH1 volts/div
      let R = Number(params.R);
      let C = Number(params.C);
      let mode = params.mode === 'square' ? 'square' : 'step';
      let f = Number(params.f) || 50;
      let sw = 'B';
      let vC = 0;
      let vS = 0;
      let tEv = 0;
      let simT = 0;
      let sqPh = 0;
      let sweep = null;
      let prev = null;
      let tdSel = 'auto';
      let ch2 = 'vR';
      let showTau = true;
      let showSrc = true;
      let cursorDiv = 3; // clear of the channel legend in the corner, and not on a τ marker
      let flowPh = 0;
      let lastNote = '';
      let screen = null; // screen rect, for pointer input

      const tau = () => R * C;
      function tdiv() {
        if (tdSel !== 'auto') return Number(tdSel);
        return mode === 'square' ? K.niceCeil(2 / f / 10) : K.niceCeil(tau() / 2);
      }
      const span = () => 10 * tdiv();
      const current = () => (vS - vC) / R;

      /* ------------------------------------------------------------ simulation */
      function startSweep() {
        if (mode === 'square' && sweep && sweep.pts.length > 1) prev = sweep;
        if (mode === 'step') prev = null;
        sweep = { t0: simT, pts: [[0, vC, vS]], lastT: 0, done: false };
      }
      function record(force) {
        if (!sweep || sweep.done) return;
        const tt = simT - sweep.t0;
        const sp = span();
        if (tt > sp * 1.0001) return;
        const gapMin = force ? sp / 8000 : sp / 1400;
        if (tt - sweep.lastT < gapMin && sweep.pts.length > 1) return;
        sweep.pts.push([tt, vC, vS]);
        sweep.lastT = tt;
      }
      function checkEnd() {
        if (sweep && !sweep.done && simT - sweep.t0 >= span()) {
          sweep.done = true;
        }
      }
      function advance(dtSim) {
        const tt = tau();
        const per = 1 / f;
        const half = per / 2;
        const maxH = span() / 700;
        let rem = dtSim;
        let guard = 0;
        while (rem > 0 && guard++ < 4000) {
          let h = Math.min(rem, maxH);
          let edge = false;
          if (mode === 'square') {
            const toEdge = (sqPh < half ? half : per) - sqPh;
            if (h >= toEdge) {
              h = Math.max(0, toEdge);
              edge = true;
            }
          }
          vC = K.relax(vC, vS, h, tt);
          if (Math.abs(vS - vC) < Vs * 1e-6) vC = vS; // settled: the readouts show 0, not 7e-21
          simT += h;
          tEv += h;
          rem -= h;
          if (mode === 'square') sqPh += h;
          record(edge);
          if (edge) {
            if (sqPh >= per * (1 - 1e-9)) {
              sqPh = 0;
              vS = Vs;
              tEv = 0;
              if (!sweep || sweep.done) startSweep();
            } else {
              sqPh = half;
              vS = 0;
              tEv = 0;
            }
            record(true);
          }
          checkEnd();
        }
      }

      function resetStep() {
        vC = 0;
        vS = 0;
        sw = 'B';
        tEv = 0;
        sweep = null;
        prev = null;
        if (segSw) segSw.set('B');
      }
      function resetSquare(keepV) {
        if (!keepV) vC = 0;
        sqPh = 0;
        vS = Vs;
        tEv = 0;
        prev = null;
        sweep = null;
        startSweep();
      }
      function throwSwitch(x) {
        sw = x;
        vS = x === 'A' ? Vs : 0;
        tEv = 0;
        startSweep();
      }

      /* ------------------------------------------------------------- drawing */
      function layout() {
        const W = c.W;
        const H = c.H;
        if (W >= 640) {
          const sw_ = Math.max(250, Math.min(330, W * 0.34));
          return { sch: { x: 6, y: 6, w: sw_ - 6, h: H - 12 }, sc: { x: sw_ + 8, y: 6, w: W - sw_ - 14, h: H - 12 } };
        }
        const sh = Math.max(176, Math.min(230, H * 0.4));
        return { sch: { x: 6, y: 4, w: W - 12, h: sh - 6 }, sc: { x: 6, y: sh + 2, w: W - 12, h: H - sh - 6 } };
      }

      function badge(text, x, y, color, T, align) {
        return D.label(g, text, x, y, { size: 11, mono: true, bold: true, color, bg: T.scopeBg, pad: 3, align: align || 'left' });
      }

      function drawSchematic(T, s) {
        K.panel(g, s.x, s.y, s.w, s.h, { title: 'CIRCUIT' });
        const xb = s.x + Math.max(34, s.w * 0.13);
        const yTop = s.y + Math.max(52, s.h * 0.25);
        const yBot = s.y + s.h * 0.8;
        const midY = (yTop + yBot) / 2;
        const xA = s.x + Math.max(s.w * 0.3, 88);
        const yBc = yTop + Math.max(28, (yBot - yTop) * 0.24);
        const xP = xA + Math.max(30, s.w * 0.12);
        const xN = s.x + s.w * 0.72;
        const capTop = midY - 5;
        const capBot = midY + 5;
        const i = current();
        const I0 = Vs / R;
        const wcol = T.wire;
        const paths = [];
        if (mode === 'step') {
          const bTop = midY - 14;
          const bBot = midY + 14;
          // potentials for the multimeter (0 V: the ground); the switch is drawn here, and R carries
          // vS − vC from the pivot to the capacitor
          D.wire(g, [[xb, bTop], [xb, yTop], [xA, yTop]], { color: wcol, v: Vs });
          D.wire(g, [[xA, yBc], [xA, yBot]], { color: wcol, v: 0 });
          D.wire(g, [[xb, bBot], [xb, yBot], [xN, yBot]], { color: wcol, v: 0 });
          D.battery(g, xb, bTop, xb, bBot, { label: Vs + ' V', labelSide: -1, volts: Vs, i: sw === 'A' ? -i : 0 });
          D.dot(g, xA, yBot, 3.4, wcol);
          // SPDT switch
          g.save();
          g.strokeStyle = T.ink;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(xP, yTop);
          g.lineTo(xA + 4, sw === 'A' ? yTop - 1 : yBc);
          g.stroke();
          g.fillStyle = T.simBg;
          g.strokeStyle = wcol;
          g.lineWidth = 2.2;
          [[xA, yTop], [xA, yBc], [xP, yTop]].forEach(([x, y]) => {
            g.beginPath();
            g.arc(x, y, 3.4, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          });
          g.restore();
          // the hand-drawn switch, for the multimeter: the pivot joins R's lead, each throw is a switch
          D.meterWire(g, [[xP, yTop], [xP + 6, yTop]], { v: vS });
          D.meterPart(g, 'switch', xA, yTop, xP, yTop, { closed: sw === 'A', v: Vs - vS, i: sw === 'A' ? i : 0 });
          D.meterPart(g, 'switch', xA, yBc, xP, yTop, { closed: sw === 'B', v: -vS, i: sw === 'B' ? i : 0 });
          D.label(g, 'A', xA - 2, yTop - 12, { align: 'center', size: 11, bold: true, color: sw === 'A' ? T.ink : T.muted });
          D.label(g, 'B', xA - 9, yBc, { align: 'right', size: 11, bold: true, color: sw === 'B' ? T.ink : T.muted });
          if (sw === 'A') paths.push([[xb, bTop], [xb, yTop], [xA, yTop]], [[xA, yBot], [xb, yBot], [xb, bBot]]);
          else paths.push([[xA, yBot], [xA, yBc]]);
          paths.push([[xP, yTop], [xN, yTop], [xN, capTop]], [[xN, capBot], [xN, yBot], [xA, yBot]]);
        } else {
          const gr = 17;
          // the generator is drawn here: its output wire is at the present source voltage vS
          D.wire(g, [[xb, midY - gr], [xb, yTop], [xP + 6, yTop]], { color: wcol, v: vS });
          D.wire(g, [[xb, midY + gr], [xb, yBot], [xN, yBot]], { color: wcol, v: 0 });
          // the hand-drawn generator, for the multimeter: its present output, the current leaving its top
          D.meterPart(g, 'source', xb, midY - gr, xb, midY + gr, { type: 'ac', v: vS, i: -i });
          g.save();
          g.fillStyle = T.simBg;
          g.strokeStyle = wcol;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(xb, midY, gr, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(xb - 9, midY + 5);
          g.lineTo(xb - 4.5, midY + 5);
          g.lineTo(xb - 4.5, midY - 5);
          g.lineTo(xb + 4.5, midY - 5);
          g.lineTo(xb + 4.5, midY + 5);
          g.lineTo(xb + 9, midY + 5);
          g.stroke();
          g.restore();
          D.label(g, '0–10 V', xb + gr + 6, midY - 7, { size: 10.5, color: T.muted, mono: true });
          D.label(g, ctx.fmt(f, 'Hz'), xb + gr + 6, midY + 8, { size: 10.5, color: T.ink, mono: true, bold: true });
          if (showSrc) badge('CH3', xb - 12, yTop - 14, T.trace3, T, 'center');
          paths.push([[xb, midY - gr], [xb, yTop], [xN, yTop], [xN, capTop]], [[xN, capBot], [xN, yBot], [xb, yBot], [xb, midY + gr]]);
        }
        D.resistor(g, xP + 6, yTop, xN, yTop, { len: Math.min(54, xN - xP - 26), label: 'R', value: EL.util.ohm(R), ohms: R, v: vS - vC, i });
        D.capacitor(g, xN, yTop, xN, yBot, { charge: vC / Vs, v: vC, i });
        D.label(g, 'C', xN + 22, midY - 8, { size: 13, bold: true });
        D.label(g, ctx.fmt(C, 'F'), xN + 22, midY + 8, { size: 12, mono: true, color: T.muted });
        D.dot(g, xN, yTop, 3.6, wcol);
        D.ground(g, (xA + xN) / 2, yBot + 9);
        // probes
        badge('CH1', xN + 8, yTop - 15, T.trace1, T);
        const rm = (xP + 6 + xN) / 2;
        const by = yTop + 24;
        g.save();
        g.strokeStyle = K.alpha(T.trace2, 0.9);
        g.lineWidth = 1.2;
        g.setLineDash([3, 3]);
        g.beginPath();
        g.moveTo(xP + 12, yTop + 2);
        g.lineTo(rm - 16, by);
        g.moveTo(xN - 6, yTop + 2);
        g.lineTo(rm + 16, by);
        g.stroke();
        g.restore();
        badge('CH2', rm, by + 2, T.trace2, T, 'center');
        // charges moving
        const sg = i >= 0 ? 1 : -1;
        if (Math.abs(i) > I0 * 0.01) paths.forEach((p) => D.flow(g, p, flowPh * sg, { spacing: 18, r: 3, dir: sg }));
        // τ in the panel
        // on phones the R label sits close to the title row, so put τ in the free bottom-right corner
        const tauY = c.W < 640 ? s.y + s.h - 12 : s.y + 13;
        D.label(g, 'τ = RC = ' + ctx.fmt(tau(), 's'), s.x + s.w - 10, tauY, { align: 'right', size: 11.5, bold: true, mono: true, color: T.analog });
      }

      function drawScope(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'OSCILLOSCOPE', fill: T.dark ? '#141b2b' : '#dfe3ea' });
        const r = { x: b.x + 10, y: b.y + 24, w: b.w - 20, h: b.h - 24 - 30 };
        screen = r;
        const sp = span();
        const td = tdiv();
        const divH = r.h / 8;
        const v2 = ch2 === 'i' ? K.niceCeil(Vs / R / 2.5) : 5;
        const showing = sweep ? sweep : null;
        const beamT = showing ? (showing.done ? sp : Math.min(sp, simT - showing.t0)) : 0;
        const tr = [];
        const pts = showing ? showing.pts : [];
        const ch2val = (p) => (ch2 === 'i' ? (p[2] - p[1]) / R : p[2] - p[1]);
        tr.push({ points: pts.map((p) => [p[0], p[1]]), color: T.trace1, vPerDiv: V1, offsetDiv: -3, label: 'CH1 v_C' });
        if (ch2 !== 'off') tr.push({ points: pts.map((p) => [p[0], ch2val(p)]), color: T.trace2, vPerDiv: v2, offsetDiv: 0, label: ch2 === 'i' ? 'CH2 i' : 'CH2 v_R' });
        if (showSrc && mode === 'square') tr.push({ points: pts.map((p) => [p[0], p[2]]), color: T.trace3, vPerDiv: V1, offsetDiv: -3, width: 1.4, label: 'CH3 source' });
        if (prev && mode === 'square' && !(showing && showing.done)) {
          const old = prev.pts.filter((p) => p[0] > beamT);
          if (old.length > 1) {
            tr.push({ points: old.map((p) => [p[0], p[1]]), color: K.alpha(T.trace1, 0.35), vPerDiv: V1, offsetDiv: -3, width: 1.6 });
            if (ch2 !== 'off') tr.push({ points: old.map((p) => [p[0], ch2val(p)]), color: K.alpha(T.trace2, 0.35), vPerDiv: v2, offsetDiv: 0, width: 1.6 });
          }
        }
        D.scope(g, r, { divX: 10, divY: 8, tSpan: sp, t0: 0, traces: tr });
        const X = (t) => r.x + (t / sp) * r.w;
        const Y1 = (v) => r.y + r.h / 2 + 3 * divH - (v / V1) * divH;
        g.save();
        D.roundRect(g, r.x, r.y, r.w, r.h, 8);
        g.clip();
        // ground markers
        [[Y1(0), T.trace1, '1'], [r.y + r.h / 2, T.trace2, '2']].forEach(([yy, col, n], k) => {
          if (k === 1 && ch2 === 'off') return;
          g.fillStyle = col;
          g.beginPath();
          g.moveTo(r.x, yy - 6);
          g.lineTo(r.x + 9, yy);
          g.lineTo(r.x, yy + 6);
          g.closePath();
          g.fill();
          D.label(g, n, r.x + 11, yy - 7, { size: 9.5, bold: true, mono: true, color: col });
        });
        // τ markers
        if (showTau) {
          const tt = tau();
          const gap = X(tt) - X(0);
          // keep the labels clear of the channel legend in the top-left corner
          const nLeg = 1 + (ch2 !== 'off' ? 1 : 0) + (showSrc && mode === 'square' ? 1 : 0);
          for (let k = 1; k <= 5; k++) {
            const x = X(k * tt);
            if (x > r.x + r.w - 2) break;
            K.dashed(g, x, r.y + 16, x, r.y + r.h, K.alpha(T.scopeText, 0.55), [2, 4], 1);
            const show = gap >= 24 || (gap >= 8 ? k === 1 || k === 5 : k === 5);
            if (!show) continue;
            const ly = x < r.x + 104 ? r.y + 14 + nLeg * 16 : r.y + 9;
            D.label(g, k === 1 ? 'τ' : k + 'τ', x, ly, { align: 'center', size: 10.5, bold: true, mono: true, color: T.scopeText, bg: T.scopeBg, pad: 1 });
          }
          if (mode === 'step' && sweep) {
            const lvl = vS > 0 ? 0.632 * Vs : 0.368 * Vs;
            if (vS > 0 || sweep.pts[0][1] > 5) {
              const yy = Y1(lvl);
              K.dashed(g, r.x, yy, r.x + r.w, yy, K.alpha(T.trace1, 0.45), [6, 4], 1);
              D.label(g, (vS > 0 ? '63.2 %' : '36.8 %') + ' = ' + EL.util.sig(lvl, 3) + ' V', r.x + r.w - 6, yy - 8, { align: 'right', size: 10, mono: true, color: T.trace1 });
            }
          }
        }
        // cursor
        const ct = cursorDiv * td;
        const cx = X(ct);
        g.strokeStyle = T.warn;
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(cx, r.y);
        g.lineTo(cx, r.y + r.h);
        g.stroke();
        g.fillStyle = T.warn;
        g.beginPath();
        g.moveTo(cx - 6, r.y);
        g.lineTo(cx + 6, r.y);
        g.lineTo(cx, r.y + 8);
        g.closePath();
        g.fill();
        const cv = cursorValues();
        if (cv.vC != null) {
          D.dot(g, cx, Y1(cv.vC), 3.5, T.trace1);
        }
        // readout box
        const lines = [['Δt', ctx.fmt(ct, 's'), T.warn], ['CH1', cv.vC == null ? '—' : ctx.fmt(cv.vC, 'V'), T.trace1]];
        if (ch2 !== 'off') lines.push(['CH2', cv.vR == null ? '—' : ch2 === 'i' ? ctx.fmt(cv.vR / R, 'A') : ctx.fmt(cv.vR, 'V'), T.trace2]);
        const bw = 128;
        const bx = r.x + r.w - bw - 6;
        const byy = r.y + 22;
        g.fillStyle = 'rgba(0,0,0,0.45)';
        D.roundRect(g, bx, byy, bw, lines.length * 15 + 8, 5);
        g.fill();
        lines.forEach(([a, val, col], k) => {
          D.label(g, a, bx + 7, byy + 11 + k * 15, { size: 10.5, mono: true, bold: true, color: col });
          D.label(g, val, bx + bw - 7, byy + 11 + k * 15, { size: 10.5, mono: true, align: 'right', color: T.scopeText });
        });
        // status
        let status;
        if (mode === 'step') status = !sweep ? 'SINGLE · armed' : sweep.done ? 'STOP' : 'SINGLE · triggered';
        else status = 'AUTO · trig ↑ CH3';
        D.label(g, status, r.x + r.w / 2, r.y + r.h - 10, { align: 'center', size: 10, mono: true, color: T.scopeText });
        g.restore();
        // scale badges under the screen
        const yb = r.y + r.h + 15;
        let x = r.x;
        x += badge('CH1 ' + ctx.fmt(V1, 'V') + '/div', x, yb, T.trace1, T) + 14;
        if (ch2 !== 'off') x += badge('CH2 ' + (ch2 === 'i' ? ctx.fmt(v2, 'A') : ctx.fmt(v2, 'V')) + '/div', x, yb, T.trace2, T) + 14;
        badge(ctx.fmt(td, 's') + '/div' + (tdSel === 'auto' ? ' (auto)' : ''), r.x + r.w, yb, T.scopeText, T, 'right');
      }

      function cursorValues() {
        const ct = cursorDiv * tdiv();
        let src = null;
        if (sweep && sweep.pts.length > 1 && ct <= sweep.pts[sweep.pts.length - 1][0]) src = sweep;
        else if (prev && mode === 'square' && prev.pts.length > 1) src = prev;
        if (!src) return { vC: null, vR: null };
        const a = K.sample(src.pts, ct, 1);
        const s = K.sample(src.pts, ct, 2);
        return { vC: a, vR: a == null || s == null ? null : s - a };
      }

      function narrate() {
        let note;
        const tt = tau();
        if (mode === 'step') {
          if (!sweep) note = 'The capacitor is empty and the switch is at **B**. Throw the switch to **A** to apply 10 V through R — the scope will capture one sweep, starting at the instant the switch moves.';
          else if (vS > 0 && !sweep.done) note = '**Charging.** CH1 shows $v_C$ climbing the universal curve; CH2 shows $v_R = V_S - v_C$ falling — it is a picture of the current, which is largest at the start. The dashed lines mark 1τ to 5τ.';
          else if (vS > 0) note = '**Captured.** Drag the cursor to where CH1 reads **6.32 V** (63.2 % of 10 V). The Δt there is one time constant — compare it with ${R}{C}$ = ' + ctx.fmt(tt, 's') + '.';
          else if (!sweep.done) note = '**Discharging** through R. $v_C$ falls to 36.8 % of its starting value after one τ. $v_R$ is now **negative**: the current flows the other way.';
          else note = '**Discharge captured.** Read $v_C$ at the first τ marker: about 3.68 V if it started from 10 V. Throw the switch back to **A** to charge again.';
        } else {
          const h = 0.5 / f;
          const ratio = h / tt;
          const rs = EL.util.sig(ratio, 2);
          if (ratio >= 5) note = '**Short time constant: T/2 = ' + rs + 'τ.** The capacitor has time to charge and discharge completely in each half-cycle, so $v_C$ is a square wave with rounded corners and $v_R$ is a train of sharp spikes (the circuit acts as a *differentiator*).';
          else if (ratio <= 0.2) note = '**Long time constant: T/2 = ' + rs + 'τ.** The input flips long before the capacitor gets far, so $v_C$ becomes a small triangle-like ripple around the average of 5 V (an *integrator*), while $v_R$ looks almost like the square input. After a change it takes about five time constants (several sweeps) for $v_C$ to settle around that average; a higher speed setting gets there sooner.';
          else note = '**In between: T/2 = ' + rs + 'τ.** $v_C$ rises and falls along exponential curves but does not quite reach 0 or 10 V before the input switches.';
        }
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const Lo = layout();
        drawSchematic(T, Lo.sch);
        drawScope(T, Lo.sc);
        narrate();
        const i = current();
        roTau.set(ctx.fmt(tau(), 's'));
        roVC.set(ctx.fmt(vC, 'V'));
        roVR.set(ctx.fmt(vS - vC, 'V'));
        roI.set(ctx.fmt(i, 'A'));
        const cv = cursorValues();
        roCT.set(ctx.fmt(cursorDiv * tdiv(), 's'));
        roCV.set(cv.vC == null ? '—' : ctx.fmt(cv.vC, 'V'));
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          advance((dt * span()) / SWEEP);
          flowPh += dt * 110 * (current() / (Vs / R));
        }
        draw();
        ctx.emit(state());
      });

      /* ------------------------------------------------------------ controls */
      ctx.playbar(loop, { reset: () => (mode === 'step' ? resetStep() : resetSquare(false)) });
      const segMode = ctx.segmented({
        label: 'Source',
        options: [['step', 'Switch'], ['square', 'Square wave']],
        value: mode,
        onChange: (x) => setMode(x),
      });
      const segSw = ctx.segmented({
        label: 'Switch',
        options: [['A', 'A · charge'], ['B', 'B · discharge']],
        value: sw,
        onChange: (x) => {
          if (mode !== 'step') return;
          throwSwitch(x);
          if (EL.settings.get('motion') !== 'reduced') loop.play();
          loop.redraw();
        },
      });
      const sR = ctx.slider({ label: 'Resistance R', min: 0, max: RS.length - 1, step: 1, value: K.nearestIndex(RS, R), fmt: (k) => EL.util.ohm(RS[k]), onInput: (k) => { R = RS[k]; componentChanged(); } });
      const sC = ctx.slider({ label: 'Capacitance C', min: 0, max: CS.length - 1, step: 1, value: K.nearestIndex(CS, C), fmt: (k) => ctx.fmt(CS[k], 'F'), onInput: (k) => { C = CS[k]; componentChanged(); } });
      const sF = ctx.slider({ label: 'Generator frequency', min: 0, max: FS.length - 1, step: 1, value: K.nearestIndex(FS, f), fmt: (k) => ctx.fmt(FS[k], 'Hz'), onInput: (k) => { f = FS[k]; if (mode === 'square') resetSquare(true); sCur.set(cursorDiv); loop.redraw(); } });
      const selT = ctx.select({ label: 'Time/div', options: [['auto', 'Auto']].concat(TD.map((v) => [String(v), ctx.fmt(v, 's')])), value: 'auto', onChange: (x) => { tdSel = x; if (mode === 'square') { sweep = null; prev = null; } else if (sweep) { sweep = null; } sCur.set(cursorDiv); loop.redraw(); } });
      ctx.select({ label: 'CH2 shows', options: [['vR', 'vR (across R)'], ['i', 'current i = vR/R'], ['off', 'off']], value: ch2, onChange: (x) => { ch2 = x; loop.redraw(); } });
      ctx.toggle({ label: 'τ markers', value: showTau, onChange: (x) => { showTau = x; loop.redraw(); } });
      const tSrc = ctx.toggle({ label: 'Show source (CH3)', value: showSrc, onChange: (x) => { showSrc = x; loop.redraw(); } });
      const sCur = ctx.slider({ label: 'Cursor', min: 0, max: 10, step: 0.02, value: cursorDiv, fmt: (d) => ctx.fmt(d * tdiv(), 's'), onInput: (d) => { cursorDiv = d; loop.redraw(); } });

      const roTau = ctx.readout('$\\tau = RC$', { color: 'var(--c-analog)' });
      const roVC = ctx.readout('$v_C$ now');
      const roVR = ctx.readout('$v_R$ now');
      const roI = ctx.readout('$i$ now');
      const roCT = ctx.readout('Cursor Δt', { color: 'var(--c-warn)' });
      const roCV = ctx.readout('$v_C$ at cursor', { color: 'var(--c-warn)' });

      function syncVisibility() {
        segSw.style.display = mode === 'step' ? '' : 'none';
        sF.style.display = mode === 'square' ? '' : 'none';
        tSrc.style.display = mode === 'square' ? '' : 'none';
      }
      function setMode(x) {
        mode = x === 'square' ? 'square' : 'step';
        segMode.set(mode);
        if (mode === 'step') resetStep();
        else resetSquare(false);
        syncVisibility();
        if (mode === 'square' && EL.settings.get('motion') !== 'reduced') loop.play();
        loop.redraw();
      }
      function componentChanged() {
        if (mode === 'step') resetStep();
        else { sweep = null; prev = null; }
        sCur.set(cursorDiv);
        loop.redraw();
      }
      syncVisibility();
      if (mode === 'square') resetSquare(false);

      // drag the cursor on the screen
      let drag = false;
      const setFromPointer = (e) => {
        if (!screen) return;
        const p = c.pos(e);
        cursorDiv = Math.max(0, Math.min(10, ((p.x - screen.x) / screen.w) * 10));
        sCur.set(Math.round(cursorDiv * 50) / 50);
        loop.redraw();
      };
      c.cv.addEventListener('pointerdown', (e) => {
        if (!screen) return;
        const p = c.pos(e);
        if (p.x >= screen.x && p.x <= screen.x + screen.w && p.y >= screen.y && p.y <= screen.y + screen.h) {
          drag = true;
          try { c.cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
          setFromPointer(e);
        }
      });
      c.cv.addEventListener('pointermove', (e) => { if (drag) setFromPointer(e); });
      c.cv.addEventListener('pointerup', () => (drag = false));
      c.cv.addEventListener('pointercancel', () => (drag = false));

      function state() {
        const cv = cursorValues();
        return {
          R, C, tau: tau(), Vs, vC, vR: vS - vC, i: current(), t: tEv, mode, sw, f, tdiv: tdiv(),
          charging: vS > 0, swept: !!(sweep && sweep.done), v0: sweep ? sweep.pts[0][1] : vC,
          cursorT: cursorDiv * tdiv(), cursorVC: cv.vC, cursorVR: cv.vR,
        };
      }
      return {
        state,
        set(p) {
          if (p.mode && p.mode !== mode) setMode(p.mode);
          let comp = false;
          if (p.R != null) { R = Number(p.R); sR.set(K.nearestIndex(RS, R)); comp = true; }
          if (p.C != null) { C = Number(p.C); sC.set(K.nearestIndex(CS, C)); comp = true; }
          if (comp) componentChanged();
          if (p.f != null) { f = Number(p.f); sF.set(K.nearestIndex(FS, f)); if (mode === 'square') resetSquare(true); }
          if (p.tdiv != null) { tdSel = String(p.tdiv); selT.input.value = tdSel; }
          if (p.sw && mode === 'step') { segSw.set(p.sw); throwSwitch(p.sw); if (EL.settings.get('motion') !== 'reduced') loop.play(); }
          if (p.cursorT != null) cursorDiv = Math.max(0, Math.min(10, Number(p.cursorT) / tdiv()));
          sCur.set(cursorDiv); // the time/div may have changed, so refresh the cursor's time label
          loop.redraw();
        },
      };
    },
  });
})();
