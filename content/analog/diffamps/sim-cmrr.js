/* Differential amplifiers — sim: cmrr-explorer (lab bench)
 * The long-tailed pair of diff-pair-inside with a small differential signal and a large 60 Hz power-line hum
 * on both inputs. A two-channel scope shows input 1 (mostly hum) and the output. Choose a resistor
 * or current-source tail, a single-ended or differential output and a collector-resistor mismatch,
 * and read the differential gain, common-mode gain and CMRR.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.diffKit;
  const AMP = EL.ampKit;

  EL.sim('cmrr-explorer', {
    title: 'Common-mode rejection bench',
    kind: 'bench',
    category: 'analog',
    subcategory: 'amplifiers',
    description: 'A long-tailed pair with a few millivolts of signal between its inputs and up to 2 V of 60 Hz power-line hum on both. Compare a resistor tail with a current-source tail, single-ended with differential output, and read the CMRR in decibels.',
    howto:
      '* The generator puts $\\pm v_d/2$ on the two bases (a 400 Hz **differential** signal) on top of a 60 Hz **common-mode** hum that is the same on both.\n' +
      '* **CH1** shows input 1 against ground — mostly hum. **CH2** shows the output (AC-coupled).\n' +
      '* Measure the **differential gain** with the hum off, the **common-mode gain** with the signal off, and divide: that is the CMRR. In decibels, $20\\log_{10}$ of the ratio.\n' +
      '* Swap the tail resistor for a current source, or take the output between the two collectors, and watch the hum disappear from CH2.',
    defaults: { tail: 'res', out: 'se', vd: 0.01, hum: 1, mis: 0 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w >= 700 ? K.clamp(w * 0.46, 370, 440) : 318 + K.clamp(w * 0.75, 250, 300)) });
      const g = c.g;
      const VCC = 12, VEE = 12, RC = 3300, RE = 5600, I0 = 0.002, RO = 1e6;
      const FS = 400, FH = 60, SPAN = 0.05, N = 640; // SPAN holds whole periods of both: 20 of the signal, 3 of the hum
      const VDS = [0, 0.002, 0.005, 0.01, 0.02];
      const HUMS = [0, 0.1, 0.5, 1, 2];
      const MISS = [0, 0.005, 0.01, 0.02, 0.05];
      let tail = params.tail === 'src' ? 'src' : 'res';
      let out = params.out === 'diff' ? 'diff' : 'se';
      let vd = Number(params.vd);
      if (!(vd >= 0)) vd = 0.01;
      let hum = Number(params.hum);
      if (!(hum >= 0)) hum = 1;
      let mis = Number(params.mis) || 0;
      let res = null;
      let ph = 0;
      let lastNote = '';

      const pp = () => ({ VCC, VEE, RC1: RC * (1 - mis / 2), RC2: RC * (1 + mis / 2), tail, RE, I0, Ro: RO });
      function compute() {
        const p = pp();
        const q = K.pair(Object.assign({}, p, { VB1: 0, VB2: 0 }));
        const gn = K.pairGains(p, 0, 0);
        const ys = [], x1 = [];
        let lo = Infinity, hi = -Infinity, l1 = Infinity, h1 = -Infinity, mean = 0;
        // sums for the rms (AC) values the multimeter reads at the collectors, the emitter node and the tail
        const acc = { c1: [0, 0], c2: [0, 0], e: [0, 0], t: [0, 0], b1: [0, 0], b2: [0, 0], i1: [0, 0], i2: [0, 0] };
        const add = (k, x) => { acc[k][0] += x / N; acc[k][1] += (x * x) / N; };
        for (let i = 0; i <= N; i++) {
          const t = (i / N) * SPAN;
          const vcm = hum * Math.sin(2 * Math.PI * FH * t);
          const d = vd * Math.sin(2 * Math.PI * FS * t);
          const r = K.pair(Object.assign({}, p, { VB1: vcm + d / 2, VB2: vcm - d / 2 }));
          const y = out === 'diff' ? r.Vout : r.VC2;
          ys.push(y);
          x1.push(vcm + d / 2);
          if (i < N) {
            mean += y / N;
            add('c1', r.VC1 - q.VC1); add('c2', r.VC2 - q.VC2); add('e', r.VE - q.VE); add('t', r.IT - q.IT); add('b1', vcm + d / 2); add('b2', vcm - d / 2);
            add('i1', r.IB1 - q.IB1); add('i2', r.IB2 - q.IB2);
          }
        }
        const yac = ys.map((y) => y - mean);
        yac.forEach((y) => { lo = Math.min(lo, y); hi = Math.max(hi, y); });
        x1.forEach((y) => { l1 = Math.min(l1, y); h1 = Math.max(h1, y); });
        const Ad = out === 'diff' ? gn.AdD : gn.Ad1;
        const Acm = out === 'diff' ? gn.AcmD : gn.Acm1;
        const cmrr = Math.abs(Acm) > 1e-12 ? Math.abs(Ad / Acm) : Infinity;
        res = {
          q, Ad, Acm, cmrr, cmrrDb: isFinite(cmrr) ? 20 * Math.log10(cmrr) : Infinity, yac, x1,
          voutPP: hi - lo, vinPP: h1 - l1, re: K.VT / (q.IT / 2),
          ac: Object.fromEntries(Object.keys(acc).map((k) => [k, Math.sqrt(Math.max(0, acc[k][1] - acc[k][0] * acc[k][0]))])),
        };
        ctx.emit(state());
      }
      function state() {
        return {
          tail, out, vd, hum, mis, RC, RE, IT: res.q.IT, IE: res.q.IT / 2, VC1: res.q.VC1, VC2: res.q.VC2, VE: res.q.VE,
          re: res.re, Ad: Math.abs(res.Ad), Acm: Math.abs(res.Acm), CMRR: res.cmrr, CMRRdB: res.cmrrDb,
          voutPP: res.voutPP, vinPP: res.vinPP, vdPP: 2 * vd, humPP: 2 * hum,
        };
      }
      const at = (arr, t) => {
        const f = K.clamp((t / SPAN) * N, 0, N);
        const i = Math.min(N - 1, Math.floor(f));
        return arr[i] + (arr[i + 1] - arr[i]) * (f - i);
      };

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 700) {
          const sw = Math.round(K.clamp(W * 0.44, 330, 430));
          return { sch: { x: 6, y: 6, w: sw - 8, h: H - 12 }, sc: { x: sw + 4, y: 6, w: W - sw - 10, h: H - 12 } };
        }
        const sh = 312;
        return { sch: { x: 4, y: 4, w: W - 8, h: sh - 6 }, sc: { x: 4, y: sh + 2, w: W - 8, h: H - sh - 6 } };
      }

      /* --------------------------------------------------------- schematic */
      function drawSchematic(T, s) {
        K.panel(g, s.x, s.y, s.w, s.h, { title: 'CIRCUIT' });
        const cx = s.x + s.w / 2;
        const yRail = s.y + 40;
        const yNeg = s.y + s.h - 22;
        const yQ = s.y + s.h * 0.42;
        const dx = Math.min(s.w * 0.17, 74);
        const q1 = K.bjt(g, cx - dx, yQ, 15, T);
        const q2 = K.bjt(g, cx + dx, yQ, 15, T, { mirror: true });
        const xc1 = q1.c[0], xc2 = q2.c[0];
        const yC = q1.c[1] - 22;
        const yE = q1.e[1] + 16;
        const Q = res.q, ac = res.ac, R1 = RC * (1 - mis / 2), R2 = RC * (1 + mis / 2);
        // rails
        D.wire(g, [[xc1 - 16, yRail], [xc2 + 16, yRail]], { v: VCC });
        D.label(g, '+12 V', xc1 - 22, yRail, { align: 'right', size: 11.5, bold: true, color: T.pos });
        D.wire(g, [[cx - 30, yNeg], [cx + 30, yNeg]], { v: -VEE });
        D.label(g, '−12 V', cx + 36, yNeg, { size: 11.5, bold: true, color: T.neg });
        const rl = Math.min(34, (yC - yRail) * 0.62);
        D.resistor(g, xc1, yRail, xc1, yC, { len: rl, ohms: R1, v: VCC - Q.VC1, i: Q.IC1, vac: ac.c1, iac: ac.c1 / R1 });
        D.resistor(g, xc2, yRail, xc2, yC, { len: rl, ohms: R2, v: VCC - Q.VC2, i: Q.IC2, vac: ac.c2, iac: ac.c2 / R2 });
        D.label(g, 'R_{C1}', xc1 - 12, (yRail + yC) / 2, { size: 11, bold: true, align: 'right' });
        D.label(g, 'R_{C2}', xc2 + 12, (yRail + yC) / 2, { size: 11, bold: true });
        if (mis > 0) D.label(g, '+' + K.sig(mis * 100, 2) + ' %', xc2 + 12, (yRail + yC) / 2 + 14, { size: 10, mono: true, color: T.warn });
        D.wire(g, [[xc1, yC], q1.c], { v: Q.VC1, vac: ac.c1 });
        D.wire(g, [[xc2, yC], q2.c], { v: Q.VC2, vac: ac.c2 });
        D.wire(g, [q1.e, [xc1, yE], [xc2, yE], q2.e], { v: Q.VE, vac: ac.e });
        // for the multimeter: the rails and the transistor leads (DC currents from the pair model)
        D.meterPin(g, xc1 - 16, yRail, { i: Q.IC1 + Q.IC2 });
        D.meterPin(g, cx + 30, yNeg, { i: -Q.IT });
        [[q1, Q.IC1, Q.IB1, Q.IE1], [q2, Q.IC2, Q.IB2, Q.IE2]].forEach(([q, ic, ib, ie]) => {
          D.meterPin(g, q.c[0], q.c[1], { i: -ic });
          D.meterPin(g, q.b[0], q.b[1], { i: -ib });
          D.meterPin(g, q.e[0], q.e[1], { i: ie });
        });
        D.dot(g, cx, yE, 3.4);
        if (tail === 'res') {
          D.resistor(g, cx, yE, cx, yNeg, { len: Math.min(36, (yNeg - yE) * 0.5), ohms: RE, v: Q.VE + VEE, i: Q.IT, vac: ac.e, iac: ac.t });
          D.label(g, 'R_E', cx + 12, (yE + yNeg) / 2 - 7, { size: 11, bold: true });
          D.label(g, '5.6 kΩ', cx + 12, (yE + yNeg) / 2 + 7, { size: 10, mono: true, color: T.muted });
        } else {
          D.currentSource(g, cx, yE, cx, yNeg, { r: Math.min(14, (yNeg - yE) * 0.28), v: Q.VE + VEE, i: Q.IT, vac: ac.e, iac: ac.t });
          D.label(g, '2 mA', cx + 18, (yE + yNeg) / 2 - 7, { size: 11, bold: true });
          D.label(g, 'R_o ≈ 1 MΩ', cx + 18, (yE + yNeg) / 2 + 7, { size: 10, mono: true, color: T.muted });
        }
        // outputs: CH2 probe
        const yo = yC;
        if (out === 'se') {
          D.wire(g, [[xc2, yo], [xc2 + 26, yo]], { v: Q.VC2, vac: ac.c2 });
          K.badge(g, 'CH2', xc2 + 30, yo, T.trace2);
        } else {
          D.wire(g, [[xc1, yo], [xc1 + 14, yo]], { v: Q.VC1, vac: ac.c1 });
          D.wire(g, [[xc2, yo], [xc2 - 14, yo]], { v: Q.VC2, vac: ac.c2 });
          K.badge(g, 'CH2 (C2 − C1)', cx, yo - 2, T.trace2, 'center');
        }
        D.dot(g, xc1, yo, 3);
        D.dot(g, xc2, yo, 3);
        // input sources: each base → ±v_d/2 → hum → ground
        const yS1 = yQ + 40, yS2 = yQ + 92, yG = Math.min(yQ + 124, yNeg - 2);
        [[q1.b[0], -1, '+v_d/2', 'V_1'], [q2.b[0], 1, '−v_d/2', 'V_2']].forEach(([xb, side, lab, nm], k) => {
          const xs = xb + side * 18;
          D.wire(g, [[xb, yQ], [xs, yQ], [xs, yS1 - 13]], { v: 0, vac: k ? ac.b2 : ac.b1 });
          AMP.gen(g, xs, yS1, 13, T, T.analog);
          D.wire(g, [[xs, yS1 + 13], [xs, yS2 - 13]], { v: 0, vac: hum / Math.SQRT2 });
          AMP.gen(g, xs, yS2, 13, T, T.warn);
          // the generators, for the multimeter: the base current flows up through both
          const ib = { v: 0, i: -(k ? Q.IB2 : Q.IB1), iac: k ? ac.i2 : ac.i1, type: 'ac' };
          D.meterPart(g, 'source', xs, yS1 - 13, xs, yS1 + 13, Object.assign({ vac: vd / 2 / Math.SQRT2 }, ib));
          D.meterPart(g, 'source', xs, yS2 - 13, xs, yS2 + 13, Object.assign({ vac: hum / Math.SQRT2 }, ib));
          D.wire(g, [[xs, yS2 + 13], [xs, yG]]);
          D.ground(g, xs, yG + 8);
          const al = side < 0 ? 'right' : 'left';
          D.label(g, lab, xs - side * -17, yS1, { size: 10.5, bold: true, color: T.analog, align: al });
          D.label(g, 'hum', xs - side * -17, yS2, { size: 10.5, bold: true, color: T.warn, align: al });
          D.label(g, nm, xs + side * 4, yQ - 12, { size: 11, bold: true, color: T.muted, align: side < 0 ? 'right' : 'left' });
          if (k === 0) K.badge(g, 'CH1', xs - 6, yQ + 13, T.trace1, 'right');
        });
      }

      /* -------------------------------------------------------------- scope */
      function drawScope(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'OSCILLOSCOPE · 5 ms/div', fill: T.dark ? '#141b2b' : '#dfe3ea' });
        const r = { x: b.x + 10, y: b.y + 24, w: b.w - 20, h: b.h - 24 - 30 };
        const pk1 = Math.max(1e-4, res.vinPP / 2), pk2 = Math.max(2e-5, res.voutPP / 2);
        const v1 = K.vdiv(pk1, 1.05), v2 = K.vdiv(pk2, 1.6);
        K.scope(g, r, {
          divX: 10, divY: 8, tSpan: SPAN, t0: 0,
          traces: [
            { fn: (t) => at(res.x1, t), color: T.trace1, vPerDiv: v1, offsetDiv: 1.5, label: 'CH1 input V_{1}', marker: true },
            { fn: (t) => at(res.yac, t), color: T.trace2, vPerDiv: v2, offsetDiv: -2.1, label: out === 'diff' ? 'CH2 V_{C2} − V_{C1} (AC)' : 'CH2 V_{C2} (AC)', marker: true },
          ],
        });
        K.measBox(g, r, [['CH1', K.fmt(res.vinPP, 'V') + 'pp', T.trace1], ['CH2', K.fmt(res.voutPP, 'V') + 'pp', T.trace2]], 128);
        const yb = r.y + r.h + 15;
        let x = r.x;
        x += K.badge(g, 'CH1 ' + K.fmt(v1, 'V') + '/div', x, yb, T.trace1) + 10;
        K.badge(g, 'CH2 ' + K.fmt(v2, 'V') + '/div AC', x, yb, T.trace2);
      }

      function narrate() {
        let note;
        const db = isFinite(res.cmrrDb) ? Math.round(res.cmrrDb) + ' dB' : 'very high';
        if (out === 'diff' && mis === 0) note = '**Differential output, perfectly matched.** Common-mode hum moves both collectors by exactly the same amount, so their difference does not move at all. Real resistors are never identical — add a little mismatch to see a realistic CMRR.';
        else if (out === 'diff') note = '**Differential output with ' + K.sig(mis * 100, 2) + ' % mismatch.** The two collectors move *almost* together; only the mismatch leaks through. CMRR ≈ ' + db + ' — far better than either collector alone.';
        else if (tail === 'res') note = '**Resistor tail, single-ended output.** The hum moves the emitter node, changing the voltage across $R_E$ and so the tail current: both collectors swing with it. $A_{cm} \\approx R_C/(2R_E)$ ≈ ' + K.sig(Math.abs(res.Acm), 2) + ', CMRR ≈ ' + db + '.';
        else note = '**Current-source tail.** The tail now behaves like a resistance of about 1 MΩ, so the hum hardly changes $I_T$: $A_{cm}$ falls to about ' + K.sig(Math.abs(res.Acm), 2) + ' and the CMRR rises to ≈ ' + db + '. The differential gain is unchanged.';
        if (hum > 0 && vd > 0 && tail === 'res' && out === 'se') note += ' On CH2 the ' + K.sig(vd * 2000, 2) + ' mV pp signal comes out amplified, but the hum is still visible on top of it.';
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
      }

      const roIT = ctx.readout('Tail $I_T$ (DC)', { color: 'var(--c-good)' });
      const roVC = ctx.readout('$V_{C1}$ / $V_{C2}$ (DC)');
      const roAd = ctx.readout('Differential gain $A_d$', { color: 'var(--c-accent)' });
      const roAc = ctx.readout('Common-mode gain $A_{cm}$', { color: 'var(--c-warn)' });
      const roCM = ctx.readout('CMRR', { color: 'var(--c-analog)' });
      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        ph += dt;
        c.clear();
        const L = layout();
        drawSchematic(T, L.sch);
        drawScope(T, L.sc);
        roIT.set(K.fmt(res.q.IT, 'A'));
        roVC.set(res.q.VC1.toFixed(2) + ' / ' + res.q.VC2.toFixed(2) + ' V');
        roAd.set(K.sig(Math.abs(res.Ad), 3));
        roAc.set(Math.abs(res.Acm) < 1e-9 ? '0' : K.sig(Math.abs(res.Acm), 3));
        roCM.set(isFinite(res.cmrr) ? EL.util.group(K.sig(res.cmrr, 3)) + ' = ' + res.cmrrDb.toFixed(1) + ' dB' : '∞ (perfect match)');
        narrate();
      }, { autoplay: false });

      /* ------------------------------------------------------------ controls */
      const upd = () => { compute(); loop.redraw(); };
      const gIn = ctx.group('Inputs');
      const sVd = ctx.slider({ group: gIn, label: 'Differential signal $v_d$ (400 Hz)', min: 0, max: VDS.length - 1, step: 1, value: K.nearestIndex(VDS.map((v) => v || 1e-9), vd || 1e-9), fmt: (i) => (VDS[i] ? K.fmt(VDS[i], 'V') + ' pk' : 'off'), onInput: (i) => { vd = VDS[i]; upd(); } });
      const sH = ctx.slider({ group: gIn, label: 'Common-mode hum (60 Hz)', min: 0, max: HUMS.length - 1, step: 1, value: K.nearestIndex(HUMS.map((v) => v || 1e-9), hum || 1e-9), fmt: (i) => (HUMS[i] ? K.fmt(HUMS[i], 'V') + ' pk' : 'off'), onInput: (i) => { hum = HUMS[i]; upd(); } });
      const gC = ctx.group('Circuit');
      const segT = ctx.segmented({ group: gC, label: 'Tail', options: [['res', 'Resistor 5.6 kΩ'], ['src', 'Current source']], value: tail, onChange: (v) => { tail = v; upd(); } });
      const segO = ctx.segmented({ group: gC, label: 'Output (CH2)', options: [['se', 'Single-ended'], ['diff', 'Differential']], value: out, onChange: (v) => { out = v; upd(); } });
      const sM = ctx.slider({ group: gC, label: '$R_{C2}$ mismatch', min: 0, max: MISS.length - 1, step: 1, value: K.nearestIndex(MISS.map((v) => v || 1e-9), mis || 1e-9), fmt: (i) => (MISS[i] ? '+' + K.sig(MISS[i] * 100, 2) + ' %' : 'none'), onInput: (i) => { mis = MISS[i]; upd(); } });

      compute();
      const idx = (list, v) => K.nearestIndex(list.map((x) => x || 1e-9), v || 1e-9);
      return {
        state,
        set(p) {
          if (p.vd != null) { vd = VDS[idx(VDS, Number(p.vd))]; sVd.set(VDS.indexOf(vd)); }
          if (p.hum != null) { hum = HUMS[idx(HUMS, Number(p.hum))]; sH.set(HUMS.indexOf(hum)); }
          if (p.mis != null) { mis = MISS[idx(MISS, Number(p.mis))]; sM.set(MISS.indexOf(mis)); }
          if (p.tail) { tail = p.tail === 'src' ? 'src' : 'res'; segT.set(tail); }
          if (p.out) { out = p.out === 'diff' ? 'diff' : 'se'; segO.set(out); }
          upd();
        },
        destroy() {},
      };
    },
  });
})();
