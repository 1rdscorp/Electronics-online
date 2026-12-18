/* Op-amp circuits — sim: difference-amp-bench (lab bench)
 * A four-resistor difference amplifier fed by a "sensor": a small difference voltage Vd riding on a large
 * common-mode voltage (a DC level plus 60 Hz hum). With matched ratios R2/R1 = R4/R3 the output is
 * (R2/R1)·Vd and the common-mode part cancels; a resistor error lets some of it through. Readouts give the
 * differential gain, the common-mode gain and the CMRR, and the input resistance of each input.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.oa2Kit;
  const U = EL.util;
  const TAU = Math.PI * 2;
  const FH = 60; // hum frequency, Hz (the US power line)
  const SPAN = 0.05; // 50 ms on the screen (three hum cycles)
  const GAINS = [[1, 10000], [2.2, 22000], [4.7, 47000], [10, 100000]];

  EL.sim('difference-amp-bench', {
    title: 'Difference amplifier: common-mode rejection',
    kind: 'bench',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'A small difference signal sits on a large common-mode voltage with power-line hum. Match the resistor ratios and the hum vanishes from the output; spoil the match by a percent and see how much leaks through — measured as the CMRR.',
    howto:
      '* The sensor on the left makes $V_1 = V_{cm} - V_d/2$ and $V_2 = V_{cm} + V_d/2$: a **difference** $V_d$ on top of a **common-mode** voltage $V_{cm}$ plus 60 Hz hum.\n' +
      '* With $R_2/R_1 = R_4/R_3$ the output is $(R_2/R_1)(V_2 - V_1)$ only: the scope’s pink output trace is flat although both inputs swing by volts.\n' +
      '* Give $R_4$ a small **error** and the common-mode part leaks through: the output shifts and picks up hum. The readouts show the differential gain $A_d$, the common-mode gain $A_{cm}$ and $CMRR = A_d/A_{cm}$.\n' +
      '* The input resistances are not equal: $V_1$ sees $R_1$, $V_2$ sees $R_3 + R_4$.',
    defaults: { Vd: 0.1, Vcm: 5, hum: 2, gain: 10, err: 0 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 760 ? (w < 460 ? 660 : 640) : Math.max(420, Math.min(480, w * 0.36))) });
      const g = c.g;
      let Vd = Number(params.Vd);
      let Vcm = Number(params.Vcm);
      let hum = Number(params.hum);
      let G = Number(params.gain) || 10;
      let err = Number(params.err) || 0; // R4 error in percent
      let cpl = params.coupling === 'ac' ? 'ac' : 'dc';
      let lastNote = '';

      /* ------------------------------------------------------------ model */
      const R1 = 10000, R3 = 10000;
      const R2 = () => (GAINS.find((x) => x[0] === G) || GAINS[3])[1];
      const R4 = () => R2() * (1 + err / 100);
      function coef() {
        const a = (R4() / (R3 + R4())) * (1 + R2() / R1);
        const b = R2() / R1;
        return { a, b, Ad: (a + b) / 2, Acm: a - b };
      }
      function at(t) {
        const h = hum * Math.sin(TAU * FH * t);
        const v1 = Vcm + h - Vd / 2, v2 = Vcm + h + Vd / 2;
        const { a, b } = coef();
        const ideal = a * v2 - b * v1;
        const vp = (v2 * R4()) / (R3 + R4());
        return { v1, v2, vp, ideal, out: K.clamp(ideal, -K.VSAT, K.VSAT) };
      }
      /** What the multimeter reads: DC = average over a hum cycle, AC = rms of the rest (all from at()). */
      function meterVals() {
        const N = 64, r2 = R2(), r4 = R4();
        const rows = [];
        for (let k = 0; k < N; k++) {
          const s = at(k / (N * FH));
          const vm = s.v1 + ((s.out - s.v1) * R1) / (R1 + r2); // no current flows into the − input
          const i1 = (s.v1 - vm) / R1, i2 = s.v2 / (R3 + r4);
          rows.push({ v1: s.v1, v2: s.v2, vp: s.vp, vm, out: s.out, i1, i2, isrc: i1 + i2 });
        }
        const m = {};
        Object.keys(rows[0]).forEach((q) => {
          const dc = rows.reduce((a, r) => a + r[q], 0) / N;
          m[q] = { dc, ac: Math.sqrt(rows.reduce((a, r) => a + (r[q] - dc) * (r[q] - dc), 0) / N) };
        });
        return m;
      }
      function summary() {
        const k = coef();
        const base = k.Ad * Vd + k.Acm * Vcm;
        let lo = Infinity, hi = -Infinity, clip = false, vpMax = 0;
        for (let i = 0; i <= 200; i++) {
          const s = at((i / 200) / FH);
          lo = Math.min(lo, s.out);
          hi = Math.max(hi, s.out);
          if (Math.abs(s.ideal) > K.VSAT) clip = true;
          vpMax = Math.max(vpMax, Math.abs(s.vp));
        }
        const cmrr = Math.abs(k.Acm) < 1e-12 ? Infinity : Math.abs(k.Ad / k.Acm);
        return {
          Ad: k.Ad, Acm: k.Acm, cmrr, cmrrDb: isFinite(cmrr) ? 20 * Math.log10(cmrr) : Infinity,
          voutDC: K.clamp(base, -K.VSAT, K.VSAT), ideal: G * Vd, error: base - G * Vd, ripplePP: hi - lo < 1e-9 ? 0 : hi - lo,
          clipped: clip, cmRangeOk: vpMax <= K.VCC - 2, vpMax,
          Rin1: R1, Rin2: R3 + R4(),
        };
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const sw = Math.round(W * 0.47);
          // the four results sit in one row when there is room, in two rows (a taller panel) when there is not
          const rh = W - sw - 6 > 500 ? 64 : 92;
          return { wide: true, fs: 13, sch: { x: 6, y: 6, w: sw - 10, h: H - 12 }, scope: { x: sw + 6, y: 28, w: W - sw - 12, h: H - 40 - rh }, res: { x: sw, y: H - 6 - rh, w: W - sw - 6, h: rh } };
        }
        const sh = 300;
        return { wide: false, fs: W < 420 ? 11.5 : 12, sch: { x: 4, y: 4, w: W - 8, h: sh - 4 }, scope: { x: 6, y: sh + 24, w: W - 12, h: H - sh - 112 }, res: { x: 4, y: H - 82, w: W - 8, h: 78 } };
      }

      /* ------------------------------------------------------------ schematic */
      function drawSchematic(T, b, fs, sm) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'DIFFERENCE AMPLIFIER' });
        const narrow = b.w < 520;
        const tw = Math.min(110, b.w * 0.2), th = tw * 0.95;
        const ox = b.x + b.w * (narrow ? 0.6 : 0.56);
        const oy = b.y + b.h * (narrow ? 0.4 : 0.38);
        const pins = D.opamp(g, ox, oy, { w: tw, h: th, vcc: 15 });
        const yM = pins.inM[1];
        const y2 = pins.inP[1] + (narrow ? 36 : 68); // V2 row (R3) below the + pin
        const xnM = ox - (narrow ? 30 : 40), xnP = ox - (narrow ? 14 : 18);
        const yF = yM - (narrow ? 46 : 76);
        const xo = Math.min(b.x + b.w - 34, pins.out[0] + (narrow ? 22 : 34));
        const xOutT = b.x + b.w - 14;
        const xIn = b.x + (narrow ? 96 : 150); // input terminals
        const xb = b.x + (narrow ? 58 : 96); // the sensor's two half-batteries
        const xs = b.x + (narrow ? 22 : 40); // common-mode source
        const yJ = (yM + y2) / 2;
        const mm = Math.abs(err) > 0.005;
        const mv = meterVals();
        const r2 = R2(), r4 = R4();
        const node = (q) => ({ v: q.dc, vac: q.ac });

        // wires
        D.wire(g, [[xb, yM], [xIn, yM], [xnM, yM], [ox, yM]]);
        D.wire(g, [[xnM, yM], [xnM, yF], [xo, yF], [xo, pins.out[1]]]);
        D.wire(g, [pins.out, [xOutT - 4, pins.out[1]]], node(mv.out));
        D.wire(g, [[xb, y2], [xIn, y2], [xnP, y2]]);
        D.wire(g, [[xnP, y2], [xnP, pins.inP[1]], [ox, pins.inP[1]]], node(mv.vp));
        D.meterWire(g, [[ox - 6, yM], [ox, yM]], node(mv.vm));
        D.meterWire(g, [pins.vPos, [pins.vPos[0], pins.vPos[1] + 2]], { v: K.VCC });
        D.meterWire(g, [pins.vNeg, [pins.vNeg[0], pins.vNeg[1] - 2]], { v: -K.VCC });
        const yG = Math.min(b.y + b.h - 26, y2 + (narrow ? 62 : 80));
        D.wire(g, [[xnP, y2], [xnP, yG]]);
        D.ground(g, xnP, yG + 8);
        D.dot(g, xnM, yM, 3.4);
        D.dot(g, xnP, y2, 3.4);
        D.dot(g, xo, pins.out[1], 3.4);

        // the four resistors
        const rl = Math.min(54, xnM - xIn - 24);
        const r1x = (xIn + xnM) / 2;
        K.knock(g, r1x, yM, rl + 6, 20);
        D.resistor(g, r1x - rl / 2, yM, r1x + rl / 2, yM, { len: rl, color: T.analog, ohms: R1, v: mv.i1.dc * R1, i: mv.i1.dc, vac: mv.i1.ac * R1, iac: mv.i1.ac });
        D.label(g, 'R_1 ' + U.ohm(R1), r1x, yM - 17, { align: 'center', size: fs - 1.5, bold: true, color: T.analog });
        const r3x = (xIn + xnP) / 2 - 6;
        K.knock(g, r3x, y2, rl + 6, 20);
        D.resistor(g, r3x - rl / 2, y2, r3x + rl / 2, y2, { len: rl, color: T.analog, ohms: R3, v: mv.i2.dc * R3, i: mv.i2.dc, vac: mv.i2.ac * R3, iac: mv.i2.ac });
        D.label(g, 'R_3 ' + U.ohm(R3), r3x, y2 + 18, { align: 'center', size: fs - 1.5, bold: true, color: T.analog });
        const rfx = (xnM + xo) / 2;
        const rfl = Math.min(60, xo - xnM - 24);
        K.knock(g, rfx, yF, rfl + 6, 20);
        D.resistor(g, rfx - rfl / 2, yF, rfx + rfl / 2, yF, { len: rfl, color: T.accent, ohms: r2, v: mv.i1.dc * r2, i: mv.i1.dc, vac: mv.i1.ac * r2, iac: mv.i1.ac });
        D.label(g, 'R_2 ' + U.ohm(R2()), rfx, yF - 17, { align: 'center', size: fs - 1.5, bold: true, color: T.accent });
        const r4y = (y2 + yG) / 2 + 2;
        const r4l = Math.min(44, yG - y2 - 16);
        K.knock(g, xnP, r4y, 20, r4l + 6);
        D.resistor(g, xnP, r4y - r4l / 2, xnP, r4y + r4l / 2, { len: r4l, color: mm ? T.warn : T.accent, ohms: r4, v: mv.i2.dc * r4, i: mv.i2.dc, vac: mv.i2.ac * r4, iac: mv.i2.ac });
        D.label(g, 'R_4 ' + U.ohm(R4()), xnP + 14, r4y - 7, { size: fs - 1.5, bold: true, color: mm ? T.warn : T.accent });
        if (mm) D.label(g, (err > 0 ? '+' : '−') + Math.abs(err).toFixed(1) + ' % error', xnP + 14, r4y + 9, { size: fs - 2.5, bold: true, color: T.warn });

        // the sensor: common-mode source and two half-batteries of Vd/2
        const s0 = at(0);
        const yb1 = (yM + yJ) / 2, yb2 = (yJ + y2) / 2;
        const mid = { v: Vcm, vac: hum / Math.SQRT2 };
        D.wire(g, [[xb, yM], [xb, yb1 - 8]], node(mv.v1));
        D.wire(g, [[xb, yb1 + 8], [xb, yb2 - 8]], mid);
        D.wire(g, [[xb, yb2 + 8], [xb, y2]], node(mv.v2));
        // V1 = Vcm − Vd/2 (the + plate faces the middle), V2 = Vcm + Vd/2 (the + plate faces V2)
        D.battery(g, xb, yb1 + 8, xb, yb1 - 8, { v: Vd / 2, i: mv.i1.dc, iac: mv.i1.ac });
        D.battery(g, xb, yb2 + 8, xb, yb2 - 8, { v: Vd / 2, i: -mv.i2.dc, iac: mv.i2.ac });
        D.wire(g, [[xb, yJ], [xs, yJ], [xs, yJ + 22]], mid);
        D.dot(g, xb, yJ, 3);
        const ys0 = yJ + 22, ys1 = Math.min(b.y + b.h - 40, yJ + 74);
        D.acSource(g, xs, ys0, xs, ys1, { r: 15, v: Vcm, vac: hum / Math.SQRT2, i: -mv.isrc.dc, iac: mv.isrc.ac });
        D.wire(g, [[xs, ys1], [xs, ys1 + 6]]);
        D.ground(g, xs, ys1 + 14);
        D.label(g, 'V_d/2', xb + 14, yb1, { size: fs - 2.5, bold: true, color: T.muted });
        D.label(g, 'V_d/2', xb + 14, yb2, { size: fs - 2.5, bold: true, color: T.muted });
        K.tag(g, 'V_{cm} + hum', xs - 8, ys1 + 34, { size: fs - 2.5, bold: true, color: T.muted });

        // input terminals and their live values
        const cols = [T.trace1, T.trace2];
        [[yM, 'V_1', s0.v1], [y2, 'V_2', s0.v2]].forEach(([y, nm], k) => {
          K.terminal(g, xIn, y);
          g.save();
          g.fillStyle = cols[k];
          g.strokeStyle = T.ink;
          g.lineWidth = 1;
          g.beginPath();
          g.arc(xIn - 30, y + (k ? 15 : -15), 4.2, 0, TAU);
          g.fill();
          g.stroke();
          g.restore();
          D.label(g, nm, xIn - 22, y + (k ? 15 : -15), { size: fs - 0.5, bold: true });
        });
        // node voltages: the virtual short holds V− = V+
        const vpNow = s0.vp;
        D.label(g, 'virtual short: V₋ = V₊ = ' + K.volts(vpNow, 3) + ' (at t = 0)', b.x + 10, b.y + b.h - 27, { size: fs - 2.5, mono: true, color: T.muted });

        // output
        K.terminal(g, xOutT, pins.out[1], T.accent);
        D.label(g, 'V_{out}', xOutT, pins.out[1] - 17, { align: 'right', size: fs, bold: true });
        D.label(g, K.volts(sm.voutDC, 3), xOutT, pins.out[1] + 17, { align: 'right', size: fs - 1, bold: true, mono: true, color: sm.clipped ? T.bad : T.accent });
        // the input resistances
        D.label(g, 'R_{in1} = R_1 = ' + U.ohm(sm.Rin1) + '   R_{in2} = R_3 + R_4 = ' + U.ohm(sm.Rin2), b.x + 10, b.y + b.h - 10, { size: fs - 2.5, mono: true, color: T.muted });
      }

      /* ------------------------------------------------------------ scope */
      function drawScope(T, r, fs, sm) {
        const N = Math.max(200, Math.round(r.w));
        const s = [];
        for (let i = 0; i <= N; i++) s.push(at((i / N) * SPAN));
        const inPk = Math.max(...s.map((q) => Math.max(Math.abs(q.v1), Math.abs(q.v2))));
        const vdIn = K.vdiv(inPk, 4);
        // the output channel is sized to show the difference signal and any leak-through
        // CH3 is DC coupled, or AC coupled to zoom in on the hum that leaks through
        const mean = s.reduce((a, q) => a + q.out, 0) / s.length;
        const ac = cpl === 'ac';
        const oPk = ac ? Math.max(0.002, ...s.map((q) => Math.abs(q.out - mean))) : Math.max(Math.abs(sm.ideal) * 1.25, ...s.map((q) => Math.abs(q.out)), 0.02);
        const vdOut = K.vdiv(oPk, ac ? 3 : 4);
        const pts = (f) => s.map((q, i) => [i / N, f(q)]);
        K.fit(g, 'SCOPE — 5 ms/div · CH1, CH2: ' + K.vdivLabel(vdIn) + ' · CH3 (' + (ac ? 'AC' : 'DC') + '): ' + K.vdivLabel(vdOut), r.x, r.y - 12, r.w, { size: fs - 2.5, bold: true, color: T.muted });
        K.scope(g, r, {
          divX: 10,
          divY: 8,
          hLines: ac ? [] : [{ v: sm.ideal, vdiv: vdOut, color: K.alpha(T.trace3, 0.55), dash: [5, 5], label: 'ideal ' + K.volts(sm.ideal, 2) }],
          traces: [
            { pts: pts((q) => q.v1), vdiv: vdIn, color: T.trace1, width: 1.8, label: 'CH1 V1' },
            { pts: pts((q) => q.v2), vdiv: vdIn, color: T.trace2, width: 1.8, label: 'CH2 V2' },
            { pts: pts((q) => (ac ? q.out - mean : q.out)), vdiv: vdOut, color: T.trace3, width: 2.6, label: ac ? 'CH3 OUT (AC)' : 'CH3 OUT' },
          ],
        });
      }

      function drawResults(T, b, fs, sm) {
        K.panel(g, b.x, b.y, b.w, b.h);
        const cm = isFinite(sm.cmrr) ? K.num(sm.cmrr, 3) + '  (' + sm.cmrrDb.toFixed(1) + ' dB)' : '∞ (perfect match)';
        const items = [
          ['A_d', K.num(sm.Ad, 4), T.ink],
          ['A_{cm}', K.num(sm.Acm, 3), Math.abs(sm.Acm) > 1e-9 ? T.warn : T.good],
          ['CMRR', cm, isFinite(sm.cmrr) && sm.cmrrDb < 60 ? T.warn : T.good],
          ['hum at output', K.eng(sm.ripplePP, 'V') + ' p-p', sm.ripplePP > 1e-3 ? T.warn : T.good],
        ];
        const cols = b.w > 500 ? 4 : 2;
        const cw = (b.w - 16) / cols;
        items.forEach(([k, v, col], i) => {
          const cx = b.x + 10 + (i % cols) * cw;
          const cy = b.y + 18 + Math.floor(i / cols) * 34;
          D.label(g, k, cx, cy, { size: fs - 2, bold: true, color: T.muted });
          K.fit(g, v, cx, cy + 15, cw - 10, { size: fs - 0.5, bold: true, mono: true, color: col });
        });
      }

      function narrate(sm) {
        let m;
        if (sm.clipped) m = '**The output is clipping.** Reduce $V_d$, the gain or the common-mode voltage.';
        else if (!sm.cmRangeOk) m = '**Warning:** the op-amp inputs sit at ' + K.volts(sm.vpMax, 1) + ' at the peaks — outside the common-mode range of a ±15 V op-amp (about ±13 V). Reduce $V_{cm}$ or the hum.';
        else if (Math.abs(err) < 0.005) m = 'Matched ratios ($R_2/R_1 = R_4/R_3$ = ' + K.num(G, 3) + '): both inputs swing together by volts, yet the output is a flat ' + K.volts(sm.voutDC, 3) + ' = ' + K.num(G, 3) + ' × ' + K.eng(Vd, 'V') + '. The common-mode voltage and the hum cancel completely.';
        else m = 'A ' + Math.abs(err).toFixed(1) + ' % error in $R_4$ lets a fraction ' + K.num(Math.abs(sm.Acm), 2) + ' of the common-mode voltage through: the output is off by ' + K.eng(sm.error, 'V') + ' and carries ' + K.eng(sm.ripplePP, 'V') + ' p-p of hum. CMRR = ' + (isFinite(sm.cmrr) ? sm.cmrrDb.toFixed(0) + ' dB' : '∞') + '. ' + (Math.abs(err) <= 4 ? 'Four ordinary 1 % resistors can be this far out of match (about 4 % in the worst case)' : 'That is more than four 1 % resistors can give (about 4 % in the worst case), but 5 % parts would do it easily') + ' — precision difference amplifiers use laser-trimmed resistor networks.';
        if (m !== lastNote) {
          lastNote = m;
          ctx.note(m);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        const sm = summary();
        drawSchematic(T, L.sch, L.fs, sm);
        drawScope(T, L.scope, L.fs, sm);
        drawResults(T, L.res, L.fs, sm);
        narrate(sm);
        roAd.set(K.num(sm.Ad, 4));
        roAcm.set(K.num(sm.Acm, 3));
        roCm.set(isFinite(sm.cmrr) ? sm.cmrrDb.toFixed(1) + ' dB' : '∞');
        roOut.set(K.volts(sm.voutDC, 3));
        roRip.set(K.eng(sm.ripplePP, 'V'));
      }
      const loop = ctx.loop(() => draw(), { autoplay: false });

      /* ------------------------------------------------------------ controls */
      const gS = ctx.group('Sensor signal');
      const sVd = ctx.slider({ label: 'Difference $V_d$', min: -1, max: 1, step: 0.01, value: Vd, group: gS, fmt: (v) => K.volts(v, 2), onInput: (v) => { Vd = v; changed(); } });
      const sVcm = ctx.slider({ label: 'Common-mode DC $V_{cm}$', min: -10, max: 10, step: 0.1, value: Vcm, group: gS, fmt: (v) => K.volts(v, 1), onInput: (v) => { Vcm = v; changed(); } });
      const sHum = ctx.slider({ label: '60 Hz hum (peak)', min: 0, max: 5, step: 0.1, value: hum, group: gS, fmt: (v) => v.toFixed(1) + ' V', onInput: (v) => { hum = v; changed(); } });
      const gR = ctx.group('Resistors');
      const segG = ctx.segmented({ label: 'Gain $R_2/R_1 = R_4/R_3$', group: gR, options: GAINS.map(([k]) => [k, '×' + k]), value: G, onChange: (v) => { G = Number(v); changed(); } });
      const sErr = ctx.slider({ label: 'Error in $R_4$', min: -5, max: 5, step: 0.1, value: err, group: gR, fmt: (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + ' %', onInput: (v) => { err = Math.round(v * 10) / 10; changed(); } });
      const segC = ctx.segmented({ label: 'Scope CH3 (output)', options: [['dc', 'DC coupled'], ['ac', 'AC — zoom on hum']], value: cpl, onChange: (v) => { cpl = v; changed(); } });
      const roAd = ctx.readout('Differential gain $A_d$');
      const roAcm = ctx.readout('Common-mode gain $A_{cm}$', { color: 'var(--c-warn)' });
      const roCm = ctx.readout('CMRR', { color: 'var(--c-good)' });
      const roOut = ctx.readout('$V_{out}$ (DC part)', { color: 'var(--c-accent)' });
      const roRip = ctx.readout('Hum at output (p-p)');

      function changed() {
        lastNote = '';
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        const sm = summary();
        return {
          Vd, Vcm, hum, gain: G, err, coupling: cpl, R1, R2: R2(), R3, R4: R4(),
          Ad: sm.Ad, Acm: sm.Acm, AcmAbs: Math.abs(sm.Acm), CMRR: sm.cmrr, CMRRdB: sm.cmrrDb,
          Vout: sm.voutDC, Videal: sm.ideal, Verror: sm.error, ripplePP: sm.ripplePP, clipped: sm.clipped, Rin1: sm.Rin1, Rin2: sm.Rin2,
        };
      }
      setTimeout(() => ctx.emit(state()), 0);
      return {
        state,
        set(p) {
          if (p.Vd != null) { Vd = Number(p.Vd); sVd.set(Vd); }
          if (p.Vcm != null) { Vcm = Number(p.Vcm); sVcm.set(Vcm); }
          if (p.hum != null) { hum = Number(p.hum); sHum.set(hum); }
          if (p.gain != null) { G = Number(p.gain); segG.set(G); }
          if (p.err != null) { err = Number(p.err); sErr.set(err); }
          if (p.coupling) { cpl = p.coupling === 'ac' ? 'ac' : 'dc'; segC.set(cpl); }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
