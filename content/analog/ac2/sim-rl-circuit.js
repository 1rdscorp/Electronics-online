/* AC networks — sim: rl-circuit
 * A series or parallel RL circuit on a sine-wave source: charges sloshing in the wires, the coil's field
 * growing and collapsing, rotating phasors that project into the waveforms, and the voltage (or current)
 * triangle. A real coil's winding resistance can be added.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.ac2Kit;
  const TAU = Math.PI * 2;
  const RAD = Math.PI / 180;

  EL.sim('rl-circuit', {
    title: 'RL circuit: waveforms, phasors and the voltage triangle',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'ac-circuits',
    description: 'A resistor and an inductor in series or parallel on an AC source. Rotating phasors project into the waveforms; change R, L, f and the coil’s own resistance and watch the phase angle move between 0° and 90°.',
    howto:
      '* **Series:** one current flows through both parts. Its voltage across R (orange) is in phase with it; the voltage across L (purple) leads it by 90°. The source voltage (blue) is their **phasor** sum — the diagonal of the dashed parallelogram.\n' +
      '* **Parallel:** both branches see the same voltage. The resistor’s current is in phase with it, the coil’s current lags by 90°, and the total current is their phasor sum.\n' +
      '* The phasors turn once per cycle (slowed right down); the dashed lines carry each tip’s height across to the graph — that height is the instantaneous value. Turn **Rotate phasors** off to freeze them at the reference position.\n' +
      '* **Coil resistance r** adds the resistance of the winding wire. The coil voltage then leads the current by less than 90°, and the coil’s quality factor is $Q = X_L/r$.',
    defaults: { mode: 'series', R: 1000, L: 0.1, f: 1000, rs: 0, V: 10, rotate: true },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 720 ? (w < 500 ? 200 : 224) + Math.max(232, Math.min(330, w * 0.5)) : Math.min(400, Math.max(340, w * 0.34))) });
      const g = c.g;
      const RS = K.eseries(10, 10000, 'E12');
      const LS = K.eseries(1e-3, 1, 'E6');
      const FS = K.seqR10(10, 100000);
      const RW = [0, 1, 2.2, 4.7, 10, 22, 47, 100, 220];
      const VIS = 0.32; // cycles per real second at 1×
      let mode = params.mode === 'parallel' ? 'parallel' : 'series';
      let R = Number(params.R);
      let L = Number(params.L);
      let f = Number(params.f);
      let rs = Number(params.rs) || 0;
      const V = Number(params.V) || 10;
      let rotate = params.rotate !== false;
      let ph = 0; // visual phase, radians
      const flow = { a: 0, b: 0, c: 0 };
      let lastNote = '';

      /* ------------------------------------------------------------ model */
      function model() {
        const XL = TAU * f * L;
        const ZL = K.cx(rs, XL);
        const Vs = K.cx(V, 0);
        if (mode === 'series') {
          const Z = K.add(K.cx(R, 0), ZL);
          // the shared current is the reference phasor (0°), as in the lesson: V_R lies along it, V_L leads it
          // and V_S sits θ ahead. The phasors and the waveforms both take their phase from these angles,
          // so each phasor tip stays level with its dot on the waves.
          const I = K.cx(V / (K.abs(Z) || 1e-12), 0);
          const VR = K.scale(I, R);
          const VL = K.mul(I, ZL);
          return { XL, Z, I, VR, VL, Vs: K.mul(I, Z), IR: I, IL: I, IT: I, theta: K.arg(Z) };
        }
        const IR = K.div(Vs, K.cx(R, 0));
        const IL = K.div(Vs, ZL);
        const IT = K.add(IR, IL);
        const Z = K.div(Vs, IT);
        return { XL, Z, I: IT, VR: Vs, VL: Vs, Vs, IR, IL, IT, theta: K.arg(Z) };
      }
      /** Instantaneous value of a phasor (rms) at visual phase p. */
      const inst = (z, p) => Math.SQRT2 * K.abs(z) * Math.sin(p + K.arg(z) * RAD);

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W;
        const H = c.H;
        if (W >= 720) {
          const cw = Math.max(270, Math.min(360, W * 0.31));
          const pw = Math.min(H - 12, Math.max(230, W * 0.24));
          return {
            narrow: false,
            cir: { x: 6, y: 6, w: cw - 6, h: H - 12 },
            ph: { x: cw + 8, y: 6, w: pw, h: H - 12 },
            wv: { x: cw + pw + 14, y: 6, w: W - cw - pw - 20, h: H - 12 },
          };
        }
        const ch = W < 500 ? 200 : 224;
        const pw = Math.max(150, Math.min(W * 0.46, H - ch - 10));
        return {
          narrow: true,
          cir: { x: 4, y: 4, w: W - 8, h: ch - 6 },
          ph: { x: 4, y: ch + 2, w: pw, h: H - ch - 6 },
          wv: { x: pw + 8, y: ch + 2, w: W - pw - 12, h: H - ch - 6 },
        };
      }

      /* ------------------------------------------------------------ drawing: circuit */
      function drawCircuit(T, b, m) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: mode === 'series' ? 'SERIES RL' : 'PARALLEL RL' });
        const xs = b.x + Math.max(34, b.w * 0.14);
        const yT = b.y + Math.max(54, b.h * 0.24);
        const yB = b.y + b.h - Math.max(34, b.h * 0.14);
        const midY = (yT + yB) / 2;
        const sr = 17;
        const wc = T.wire;
        const Ip = Math.SQRT2 * K.abs(m.IT) || 1;
        let coilRy = 0;
        // rms values for the multimeter: the coil current flows through its L and its winding resistance r
        const Ic = K.abs(m.IL);
        const acR = { ohms: R, vac: K.abs(m.VR), iac: K.abs(m.IR) };
        D.acSource(g, xs, midY - sr - 2, xs, midY + sr + 2, { r: sr, vac: V, iac: K.abs(m.IT) });
        // in parallel the resistor's own labels sit just right of the source, so the source's go above and below it
        const slx = mode === 'series' ? xs + sr + 7 : xs + 8;
        const sly = mode === 'series' ? 8 : sr + 13;
        D.label(g, V + ' V rms', slx, midY - sly, { size: 11, mono: true, color: T.accent, bold: true });
        D.label(g, ctx.fmt(f, 'Hz'), slx, midY + sly, { size: 11, mono: true, color: T.muted });
        const coil = (x, y1, y2) => {
          // the inductor, with its winding resistance r drawn inside a dashed "real coil" box
          if (rs > 0) {
            const ym = y1 + (y2 - y1) * 0.36;
            D.inductor(g, x, y1, x, ym + 8, { len: Math.min(54, (ym - y1) * 0.9), vac: Ic * m.XL, iac: Ic });
            D.resistor(g, x, ym + 8, x, y2, { len: Math.min(34, (y2 - ym) * 0.55), ohms: rs, vac: Ic * rs, iac: Ic });
            g.save();
            g.strokeStyle = K.alpha(T.field, 0.6);
            g.setLineDash([4, 3]);
            g.lineWidth = 1.2;
            D.roundRect(g, x - 17, y1 + 4, 34, y2 - y1 - 8, 6);
            g.stroke();
            g.restore();
            D.label(g, 'r', x + 22, ym + 8 + (y2 - ym - 8) / 2, { size: 12, bold: true, color: T.field });
            coilRy = ym + 8 + (y2 - ym - 8) / 2;
            return y1 + (ym + 8 - y1) / 2;
          }
          D.inductor(g, x, y1, x, y2, { len: Math.min(64, (y2 - y1) * 0.8), vac: Ic * m.XL, iac: Ic });
          return (y1 + y2) / 2;
        };
        if (mode === 'series') {
          const xR1 = xs + Math.max(36, b.w * 0.14);
          const xL = b.x + b.w * 0.76;
          D.wire(g, [[xs, midY - sr - 2], [xs, yT], [xR1, yT]], { color: wc, vac: V });
          D.resistor(g, xR1, yT, xL, yT, Object.assign({ len: Math.min(60, xL - xR1 - 20) }, acR));
          D.wire(g, [[xL, yT], [xL, yT + 6]], { color: wc, vac: K.abs(m.VL) });
          const cy = coil(xL, yT + 6, yB - 6);
          D.wire(g, [[xL, yB - 6], [xL, yB], [xs, yB], [xs, midY + sr + 2]], { color: wc, v: 0, vac: 0 });
          K.bfield(g, xL, cy, 26, rs > 0 ? 40 : 56, inst(m.I, ph) / Ip);
          D.label(g, 'R = ' + EL.util.ohm(R), (xR1 + xL) / 2, yT - 22, { align: 'center', size: 12, bold: true, color: T.analog });
          D.label(g, 'L = ' + ctx.fmt(L, 'H'), xL - 22, cy, { align: 'right', size: 12, bold: true, color: T.field });
          if (rs > 0) D.label(g, 'r = ' + EL.util.ohm(rs), xL - 22, coilRy, { align: 'right', size: 11, mono: true, color: T.muted });
          // instantaneous voltage tags
          const vr = inst(m.VR, ph);
          const vl = inst(m.VL, ph);
          K.tag(g, 'v_R = ' + K.num(vr, 2) + ' V', (xR1 + xL) / 2, yT + 22, { align: 'center', color: T.analog, mono: true, size: 11 });
          // inside the loop, clear of the coil's wire (to the right of the coil there is no room for it)
          K.tag(g, (rs > 0 ? 'v_{coil} = ' : 'v_L = ') + K.num(vl, 2) + ' V', xL - 22, yB - 18, { align: 'right', color: T.field, mono: true, size: 11 });
          const loopPath = [[xs, midY - sr - 2], [xs, yT], [xL, yT], [xL, yB], [xs, yB], [xs, midY + sr + 2]];
          D.flow(g, loopPath, flow.a, { spacing: 22, r: 3 });
          K.tag(g, 'i = ' + ctx.fmt(inst(m.I, ph), 'A'), xs + 8, yB + 14, { color: T.muted, mono: true, size: 11 });
        } else {
          const xR = b.x + b.w * 0.5;
          const xL = b.x + b.w * 0.8;
          D.wire(g, [[xs, midY - sr - 2], [xs, yT], [xL, yT]], { color: wc, vac: V });
          D.wire(g, [[xs, midY + sr + 2], [xs, yB], [xL, yB]], { color: wc, v: 0, vac: 0 });
          D.resistor(g, xR, yT, xR, yB, Object.assign({ len: Math.min(60, (yB - yT) * 0.6) }, acR));
          D.wire(g, [[xL, yT], [xL, yT + 6]], { color: wc, vac: V });
          const cy = coil(xL, yT + 6, yB - 6);
          D.wire(g, [[xL, yB - 6], [xL, yB]], { color: wc, v: 0, vac: 0 });
          D.dot(g, xR, yT, 3.4, wc);
          D.dot(g, xR, yB, 3.4, wc);
          K.bfield(g, xL, cy, 26, rs > 0 ? 40 : 56, inst(m.IL, ph) / Ip);
          D.label(g, 'R', xR - 16, midY - 8, { align: 'right', size: 13, bold: true, color: T.analog });
          D.label(g, EL.util.ohm(R), xR - 16, midY + 8, { align: 'right', size: 11, mono: true, color: T.muted });
          D.label(g, 'L', xL - 20, cy - 8, { align: 'right', size: 13, bold: true, color: T.field });
          D.label(g, ctx.fmt(L, 'H'), xL - 20, cy + 8, { align: 'right', size: 11, mono: true, color: T.muted });
          if (rs > 0) D.label(g, 'r = ' + EL.util.ohm(rs), xL - 22, coilRy, { align: 'right', size: 11, mono: true, color: T.muted });
          // flows: main loop, R branch and L branch
          const IRp = Math.SQRT2 * K.abs(m.IR);
          const ILp = Math.SQRT2 * K.abs(m.IL);
          D.flow(g, [[xs, midY - sr - 2], [xs, yT], [xR, yT]], flow.a, { spacing: 22, r: 3 });
          D.flow(g, [[xR, yB], [xs, yB], [xs, midY + sr + 2]], flow.a, { spacing: 22, r: 3 });
          if (IRp > Ip * 0.04) D.flow(g, [[xR, yT], [xR, yB]], flow.b, { spacing: 22, r: 3 });
          if (ILp > Ip * 0.04) D.flow(g, [[xR, yT], [xL, yT], [xL, yB], [xR, yB]], flow.c, { spacing: 22, r: 3 });
          K.tag(g, 'i_T', xs + 8, yT - 14, { color: T.accent, bold: true, size: 11.5 });
          K.tag(g, 'i_R', xR + 8, yT + 16, { color: T.analog, bold: true, size: 11.5 });
          K.tag(g, 'i_L', xL + 8, yT - 14, { color: T.field, bold: true, size: 11.5 });
        }
        // the key numbers, bottom of the panel
        const z = 'Z = ' + K.fmtPolar(m.Z, 'Ω');
        D.label(g, z, b.x + b.w - 10, b.y + 13, { align: 'right', size: 11.5, bold: true, mono: true, color: T.accent });
        D.label(g, 'X_L = 2πfL = ' + EL.util.ohm(m.XL), b.x + b.w - 10, b.y + b.h - 11, { align: 'right', size: 11.5, mono: true, color: T.field });
      }

      /* ------------------------------------------------------------ drawing: phasors + waves */
      function quantities(m) {
        if (mode === 'series') {
          return {
            parts: [
              { z: m.VR, col: ctx.theme().analog, name: 'V_R' },
              { z: m.VL, col: ctx.theme().field, name: rs > 0 ? 'V_{coil}' : 'V_L' },
            ],
            total: { z: m.Vs, col: ctx.theme().accent, name: 'V_S' },
            ref: { z: m.I, col: ctx.theme().muted, name: 'I' },
            unit: 'V',
          };
        }
        return {
          parts: [
            { z: m.IR, col: ctx.theme().analog, name: 'I_R' },
            { z: m.IL, col: ctx.theme().field, name: 'I_L' },
          ],
          total: { z: m.IT, col: ctx.theme().accent, name: 'I_T' },
          ref: { z: m.Vs, col: ctx.theme().muted, name: 'V' },
          unit: 'A',
        };
      }

      function drawPhasors(T, b, m, q, scale, cy) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'PHASORS' });
        const cx = b.x + b.w * 0.5;
        const rot = rotate ? ph : 0;
        // reference: current (series) or voltage (parallel) along +x when frozen
        const refAng = K.arg(q.ref.z) * RAD;
        const turn = rot - refAng;
        const P = (z) => {
          const a = K.arg(z) * RAD + turn;
          const r = Math.SQRT2 * K.abs(z) * scale;
          return [cx + Math.cos(a) * r, cy - Math.sin(a) * r];
        };
        const rMax = Math.SQRT2 * Math.max(K.abs(q.total.z), K.abs(q.parts[0].z), K.abs(q.parts[1].z)) * scale;
        g.save();
        g.strokeStyle = K.alpha(T.muted, 0.35);
        g.lineWidth = 1;
        g.beginPath();
        g.arc(cx, cy, rMax, 0, TAU);
        g.moveTo(b.x + 8, cy);
        g.lineTo(b.x + b.w - 8, cy);
        g.moveTo(cx, cy - rMax - 6);
        g.lineTo(cx, cy + rMax + 6);
        g.stroke();
        g.restore();
        const pA = P(q.parts[0].z);
        const pB = P(q.parts[1].z);
        const pT = P(q.total.z);
        // parallelogram completion
        K.dashed(g, pA[0], pA[1], pT[0], pT[1], K.alpha(q.parts[1].col, 0.7), [4, 4], 1.3);
        K.dashed(g, pB[0], pB[1], pT[0], pT[1], K.alpha(q.parts[0].col, 0.7), [4, 4], 1.3);
        // reference direction (I or V) as a thin arrow
        const pr = P(q.ref.z);
        const rl = Math.hypot(pr[0] - cx, pr[1] - cy) || 1;
        const refLen = rMax * 0.42;
        K.phasor(g, cx, cy, cx + ((pr[0] - cx) / rl) * refLen, cy + ((pr[1] - cy) / rl) * refLen, K.alpha(T.muted, 0.95), { width: 2, head: 8 });
        K.phasor(g, cx, cy, pA[0], pA[1], q.parts[0].col);
        K.phasor(g, cx, cy, pB[0], pB[1], q.parts[1].col);
        K.phasor(g, cx, cy, pT[0], pT[1], q.total.col, { width: 3.4 });
        // θ arc between reference and total
        const aRef = Math.atan2(-(pr[1] - cy), pr[0] - cx);
        const aTot = Math.atan2(-(pT[1] - cy), pT[0] - cx);
        let d = aTot - aRef;
        while (d > Math.PI) d -= TAU;
        while (d < -Math.PI) d += TAU;
        if (Math.abs(d) > 0.04) {
          g.save();
          g.strokeStyle = T.ink;
          g.lineWidth = 1.3;
          g.beginPath();
          const ra = Math.min(34, rMax * 0.3);
          g.arc(cx, cy, ra, -aRef, -(aRef + d), d > 0);
          g.stroke();
          g.restore();
          const am = aRef + d / 2;
          const ra2 = Math.min(34, rMax * 0.3) + 11;
          D.label(g, 'θ', cx + Math.cos(am) * ra2, cy - Math.sin(am) * ra2, { align: 'center', size: 12, bold: true });
        }
        // labels at the tips, nudged outward
        const tip = (p, txt, col) => {
          const dx = p[0] - cx;
          const dy = p[1] - cy;
          const l = Math.hypot(dx, dy) || 1;
          const x = p[0] + (dx / l) * 14;
          const y = p[1] + (dy / l) * 12;
          K.tag(g, txt, Math.max(b.x + 14, Math.min(b.x + b.w - 14, x)), Math.max(b.y + 26, Math.min(b.y + b.h - 10, y)), { align: 'center', color: col, bold: true, size: 11.5 });
        };
        tip(pA, q.parts[0].name, q.parts[0].col);
        tip(pB, q.parts[1].name, q.parts[1].col);
        tip(pT, q.total.name, q.total.col);
        return { pA, pB, pT, pr };
      }

      function drawWaves(T, b, m, q, scale, cy, tips) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'WAVEFORMS — two cycles' });
        const x0 = b.x + 12;
        const x1 = b.x + b.w - 10;
        const span = 4 * Math.PI;
        const X = (a) => x0 + (a / span) * (x1 - x0);
        const hMax = Math.min(cy - b.y - 30, b.y + b.h - cy - 26);
        g.save();
        g.strokeStyle = K.alpha(T.muted, 0.5);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x0, cy);
        g.lineTo(x1, cy);
        for (let k = 1; k < 4; k++) {
          g.moveTo(X((k * Math.PI)), cy - hMax);
          g.lineTo(X((k * Math.PI)), cy + hMax);
        }
        g.stroke();
        g.restore();
        const curve = (z, col, w) => {
          g.save();
          g.strokeStyle = col;
          g.lineWidth = w || 2.2;
          g.beginPath();
          for (let i = 0; i <= 240; i++) {
            const a = (i / 240) * span;
            const y = cy - inst(z, a) * scale;
            i ? g.lineTo(X(a), y) : g.moveTo(X(a), y);
          }
          g.stroke();
          g.restore();
        };
        // the reference quantity, scaled to 40 % of the panel, as a thin dashed line
        const refS = (0.42 * hMax) / (Math.SQRT2 * K.abs(q.ref.z) || 1);
        g.save();
        g.strokeStyle = K.alpha(T.muted, 0.9);
        g.setLineDash([5, 4]);
        g.lineWidth = 1.5;
        g.beginPath();
        for (let i = 0; i <= 240; i++) {
          const a = (i / 240) * span;
          const y = cy - inst(q.ref.z, a) * refS;
          i ? g.lineTo(X(a), y) : g.moveTo(X(a), y);
        }
        g.stroke();
        g.restore();
        curve(q.parts[0].z, q.parts[0].col);
        curve(q.parts[1].z, q.parts[1].col);
        curve(q.total.z, q.total.col, 2.8);
        // the "now" cursor and the projection lines from the phasor tips
        const now = rotate ? ((ph % span) + span) % span : 0;
        const xn = X(now);
        g.save();
        g.strokeStyle = K.alpha(T.ink, 0.55);
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(xn, cy - hMax - 4);
        g.lineTo(xn, cy + hMax + 4);
        g.stroke();
        g.restore();
        [[tips.pA, q.parts[0]], [tips.pB, q.parts[1]], [tips.pT, q.total]].forEach(([p, qq]) => {
          const y = cy - inst(qq.z, now) * scale;
          K.dashed(g, p[0], p[1], xn, y, K.alpha(qq.col, 0.45), [2, 4], 1);
          D.dot(g, xn, y, 4, qq.col);
        });
        // legend: beside the title when there is room, otherwise along the bottom edge
        const leg = [[q.total.name, q.total.col], [q.parts[0].name, q.parts[0].col], [q.parts[1].name, q.parts[1].col], [q.ref.name + ' (scaled)', T.muted]];
        g.save();
        g.font = '600 11px ' + T.font;
        const lw = leg.reduce((a, l) => a + g.measureText(l[0].replace(/[_{}]/g, '')).width + 12, 0);
        g.restore();
        const top = lw + 150 < b.w;
        let lx = top ? b.x + b.w - 10 - lw + 12 : b.x + 10;
        const ly = top ? b.y + 13 : b.y + b.h - 10;
        leg.forEach(([name, col]) => {
          lx += D.label(g, name, lx, ly, { size: 11, bold: true, color: col }) + 12;
        });
      }

      let narrowNow = false;
      function draw() {
        const T = ctx.theme();
        c.clear();
        const Lo = layout();
        narrowNow = Lo.narrow;
        const m = model();
        drawCircuit(T, Lo.cir, m);
        const q = quantities(m);
        const peak = Math.SQRT2 * Math.max(K.abs(q.total.z), K.abs(q.parts[0].z), K.abs(q.parts[1].z));
        const cy = Lo.ph.y + Lo.ph.h / 2 + 8;
        const room = Math.min(Lo.ph.w / 2 - 24, Lo.ph.h / 2 - 38, Lo.wv.h / 2 - 38);
        const scale = room / (peak || 1);
        const tips = drawPhasors(T, Lo.ph, m, q, scale, cy);
        drawWaves(T, Lo.wv, m, q, scale, cy, tips);
        narrate(m);
        roXL.set(EL.util.ohm(m.XL));
        roZ.set(K.fmtPolar(m.Z, 'Ω'));
        roI.set(ctx.fmt(K.abs(m.IT), 'A'));
        if (mode === 'series') {
          roA.set(ctx.fmt(K.abs(m.VR), 'V'));
          roB.set(ctx.fmt(K.abs(m.VL), 'V'));
        } else {
          roA.set(ctx.fmt(K.abs(m.IR), 'A'));
          roB.set(ctx.fmt(K.abs(m.IL), 'A'));
        }
        // θ as the lesson defines it: V_S ahead of I in series (positive), I_T behind V in parallel (negative)
        roTh.set(K.ang(mode === 'series' ? m.theta : -m.theta));
        roQ.set(rs > 0 ? K.num(m.XL / rs, 3) : '∞ (ideal)');
      }

      function narrate(m) {
        const XR = m.XL / R;
        const f45 = R / (TAU * L);
        let s;
        if (mode === 'series') {
          if (XR < 0.2) s = '**Mostly resistive.** At ' + ctx.fmt(f, 'Hz') + ' the coil’s reactance (' + EL.util.ohm(m.XL) + ') is small next to R, so nearly all the source voltage appears across R and the current is almost in phase with it (θ = ' + K.ang(m.theta) + ').';
          else if (XR > 5) s = '**Mostly inductive.** $X_L$ is ' + K.num(XR, 2) + '× R, so most of the voltage is across the coil and the current lags the source voltage by nearly 90° (θ = ' + K.ang(m.theta) + ').';
          else s = 'Neither part dominates: $V_R$ and $V_L$ are at right angles and add like the sides of a triangle, so $V_R + V_L$ is **more** than the source voltage while $\\sqrt{V_R^2 + V_L^2}$ equals it. $X_L = R$ — and θ = 45° — at $f = R/(2\\pi L)$ = ' + ctx.fmt(f45, 'Hz') + '.';
        } else {
          if (XR < 0.2) s = '**Mostly inductive.** In parallel the *smaller* opposition carries more current. Here $X_L$ is only ' + K.num(XR, 2) + '× R, so the coil current dominates and the total current lags the voltage by ' + K.ang(m.theta) + '.';
          else if (XR > 5) s = '**Mostly resistive.** $X_L$ is large, so little current flows in the coil; the total current is nearly in phase with the voltage (lag ' + K.ang(m.theta) + ').';
          else s = 'The branch currents are 90° apart, so $I_T = \\sqrt{I_R^2 + I_L^2}$ — less than $I_R + I_L$. The total current lags the voltage by ' + K.ang(m.theta) + '.';
        }
        if (rs > 0) s += ' With winding resistance the coil’s own phase is ' + K.ang(K.arg(K.cx(rs, m.XL))) + ' instead of 90°, and $Q = X_L/r$ = ' + K.num(m.XL / rs, 3) + '.';
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          ph += dt * VIS * TAU;
          const m = model();
          const Ip = Math.SQRT2 * K.abs(m.IT) || 1;
          const k = 60;
          flow.a += dt * k * (inst(m.IT, ph) / Ip) * 1.6;
          flow.b += dt * k * (inst(m.IR, ph) / Ip) * 1.6;
          flow.c += dt * k * (inst(m.IL, ph) / Ip) * 1.6;
        }
        draw();
      });

      /* ------------------------------------------------------------ controls */
      ctx.playbar(loop, { reset: () => { ph = 0; } });
      const segMode = ctx.segmented({ label: 'Circuit', options: [['series', 'Series'], ['parallel', 'Parallel']], value: mode, onChange: (x) => { mode = x; changed(); } });
      const sR = ctx.slider({ label: 'Resistance R', min: 0, max: RS.length - 1, step: 1, value: K.nearestIndex(RS, R), fmt: (k) => EL.util.ohm(K.listVal(RS, k, R)), onInput: (k) => { R = RS[k]; changed(); } });
      const sL = ctx.slider({ label: 'Inductance L', min: 0, max: LS.length - 1, step: 1, value: K.nearestIndex(LS, L), fmt: (k) => ctx.fmt(K.listVal(LS, k, L), 'H'), onInput: (k) => { L = LS[k]; changed(); } });
      const sF = ctx.slider({ label: 'Frequency f', min: 0, max: FS.length - 1, step: 1, value: K.nearestIndex(FS, f), fmt: (k) => ctx.fmt(K.listVal(FS, k, f), 'Hz'), onInput: (k) => { f = FS[k]; changed(); } });
      const sW = ctx.slider({ label: 'Coil resistance r', min: 0, max: RW.length - 1, step: 1, value: rs > 0 ? K.nearestIndex(RW, rs) : 0, fmt: (k) => (RW[k] ? EL.util.ohm(K.listVal(RW, k, rs)) : '0 (ideal)'), onInput: (k) => { rs = RW[k]; changed(); } });
      const tRot = ctx.toggle({ label: 'Rotate phasors', value: rotate, onChange: (x) => { rotate = x; loop.redraw(); } });
      const roXL = ctx.readout('$X_L$', { color: 'var(--c-field)' });
      const roZ = ctx.readout('Impedance Z', { color: 'var(--c-accent)' });
      const roI = ctx.readout('Current (total, rms)');
      const roA = ctx.readout(mode === 'series' ? '$V_R$' : '$I_R$', { color: 'var(--c-analog)' });
      const roB = ctx.readout(mode === 'series' ? '$V_L$' : '$I_L$', { color: 'var(--c-field)' });
      const roTh = ctx.readout(mode === 'series' ? 'θ of $V_S$ relative to I' : 'θ of $I_T$ relative to V');
      const roQ = ctx.readout('Coil Q');
      function relabel() {
        roA.firstChild.innerHTML = EL.inline(mode === 'series' ? '$V_R$' : '$I_R$');
        roB.firstChild.innerHTML = EL.inline(mode === 'series' ? (rs > 0 ? '$V_{coil}$' : '$V_L$') : '$I_L$');
        roTh.label(mode === 'series' ? 'θ of $V_S$ relative to I' : 'θ of $I_T$ relative to V');
      }
      function changed() {
        relabel();
        lastNote = '';
        loop.redraw();
        ctx.emit(state());
      }
      relabel();

      function state() {
        const m = model();
        return {
          mode, R, L, f, rs, V, XL: m.XL, Z: K.abs(m.Z), theta: m.theta,
          I: K.abs(m.IT), VR: K.abs(m.VR), VL: K.abs(m.VL), IR: K.abs(m.IR), IL: K.abs(m.IL), IT: K.abs(m.IT),
          Q: rs > 0 ? m.XL / rs : Infinity, rotate,
        };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.mode) { mode = p.mode === 'parallel' ? 'parallel' : 'series'; segMode.set(mode); }
          if (p.R != null) { R = Number(p.R); sR.set(K.nearestIndex(RS, R)); }
          if (p.L != null) { L = Number(p.L); sL.set(K.nearestIndex(LS, L)); }
          if (p.f != null) { f = Number(p.f); sF.set(K.nearestIndex(FS, f)); }
          if (p.rs != null) { rs = Math.max(0, Number(p.rs)); sW.set(rs > 0 ? K.nearestIndex(RW, rs) : 0); }
          if (p.rotate != null) { rotate = !!p.rotate; tRot.input.checked = rotate; }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
