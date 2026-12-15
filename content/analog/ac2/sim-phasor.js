/* AC networks — sim: phasor-explorer
 * Two rotating phasors and their sum (or difference), each projecting into its sine wave, with the
 * rectangular and polar values; and an impedance view that builds Z = R + j(XL − XC) (or the admittance
 * of a parallel circuit) on the complex plane.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.ac2Kit;
  const TAU = Math.PI * 2;
  const RAD = Math.PI / 180;

  EL.sim('phasor-explorer', {
    title: 'Phasor explorer: adding sine waves and building impedance',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'ac-circuits',
    description: 'Rotate two phasors and watch their sum trace a new sine wave, with rectangular and polar values; then build the impedance of an R, L and C circuit on the complex plane.',
    howto:
      '* **Add waves:** set the size and angle of phasors **A** and **B**. Their sum is the diagonal of the parallelogram; its projection is the sum of the two waves at every instant. Switch to **A − B** to subtract.\n' +
      '* All three phasors turn together, so the angles between them never change — that is why phasors of one frequency can be added once, at any instant.\n' +
      '* **Impedance:** in **Series** the arrows are ohms: $R$ along the real axis, $+jX_L$ up and $-jX_C$ down, laid tip to tail. In **Parallel** they are siemens: $G = 1/R$, $+jB_C$ and $-jB_L$ add up to the admittance $Y$, and $Z = 1/Y$.\n' +
      '* Change the frequency and watch the reactances grow and shrink — and the angle of $Z$ swing between inductive (+) and capacitive (−).',
    defaults: { mode: 'add', Am: 6, Aa: 0, Bm: 4, Ba: 90, op: 'add', circuit: 'series', R: 100, L: 0.01, C: 1e-6, f: 1000, useL: true, useC: true },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 640 ? Math.max(640, w * 1.75) : Math.min(470, Math.max(400, w * 0.4))) });
      const g = c.g;
      const RS = K.eseries(10, 10000, 'E12');
      const LS = K.eseries(1e-3, 1, 'E6');
      const CS = K.eseries(10e-9, 100e-6, 'E6');
      const FS = K.seqR10(10, 100000);
      const VIS = 0.25;
      let mode = params.mode === 'impedance' ? 'impedance' : 'add';
      let Am = Number(params.Am);
      let Aa = Number(params.Aa);
      let Bm = Number(params.Bm);
      let Ba = Number(params.Ba);
      let op = params.op === 'sub' ? 'sub' : 'add';
      let circuit = params.circuit === 'parallel' ? 'parallel' : 'series';
      let R = Number(params.R);
      let L = Number(params.L);
      let C = Number(params.C);
      let f = Number(params.f);
      let useL = params.useL !== false;
      let useC = params.useC !== false;
      let ph = 0;
      let lastNote = '';

      /* ------------------------------------------------------------ model */
      function addModel() {
        const A = K.polar(Am, Aa);
        const B = K.polar(Bm, Ba);
        const S = op === 'add' ? K.add(A, B) : K.sub(A, B);
        return { A, B, S };
      }
      function zModel() {
        const w = TAU * f;
        const XL = useL ? w * L : 0;
        const XC = useC ? 1 / (w * C) : 0;
        if (circuit === 'series') {
          const Z = K.cx(R, XL - XC);
          return { XL, XC, Z, Y: K.inv(Z) };
        }
        const G = 1 / R;
        const BL = useL ? 1 / XL : 0;
        const BC = useC ? 1 / XC : 0;
        const Y = K.cx(G, BC - BL);
        return { XL, XC, G, BL, BC, Y, Z: K.inv(Y) };
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W;
        const H = c.H;
        if (W >= 640) {
          const pw = Math.min(H - 12, Math.max(300, W * 0.4));
          return { narrow: false, pl: { x: 6, y: 6, w: pw, h: H - 12 }, rt: { x: pw + 14, y: 6, w: W - pw - 20, h: H - 12 } };
        }
        const ph_ = Math.min(W - 8, H * 0.5);
        return { narrow: true, pl: { x: 4, y: 4, w: W - 8, h: ph_ }, rt: { x: 4, y: ph_ + 10, w: W - 8, h: H - ph_ - 14 } };
      }

      /** Complex plane with a grid; returns a mapper. */
      function plane(T, b, maxMag, unitLabel, title, reserve, half) {
        K.panel(g, b.x, b.y, b.w, b.h, { title });
        const ah = b.h - 22 - (reserve || 0);
        // half: only the right half-plane is needed (resistance is never negative), so move the origin left
        const cx = half ? b.x + 34 : b.x + b.w / 2;
        const cy = b.y + 22 + ah / 2;
        const radX = half ? b.w - 58 : Math.min(b.w / 2, ah / 2) - 24;
        const radY = half ? ah / 2 - 24 : radX;
        const rad = Math.min(radX, radY);
        const sc = rad / (maxMag * 1.08 || 1);
        // grid squares of a 1-2-5 size, about 3 to 5 of them on each half-axis
        let step = EL.acKit.niceCeil((maxMag * 1.08) / 5);
        if ((maxMag * 1.08) / step < 2.5) step = EL.acKit.niceCeil(step / 2.01);
        const nx = Math.floor(radX / (step * sc) + 1e-6);
        const ny = Math.floor(radY / (step * sc) + 1e-6);
        const x0 = half ? cx : cx - radX;
        g.save();
        g.lineWidth = 1;
        for (let k = half ? 0 : -nx; k <= nx; k++) {
          const off = k * step * sc;
          g.strokeStyle = k === 0 ? K.alpha(T.muted, 0.8) : K.alpha(T.line, 0.9);
          g.beginPath();
          g.moveTo(cx + off, cy - radY);
          g.lineTo(cx + off, cy + radY);
          g.stroke();
        }
        for (let k = -ny; k <= ny; k++) {
          const off = k * step * sc;
          g.strokeStyle = k === 0 ? K.alpha(T.muted, 0.8) : K.alpha(T.line, 0.9);
          g.beginPath();
          g.moveTo(x0, cy + off);
          g.lineTo(cx + radX, cy + off);
          g.stroke();
        }
        g.restore();
        D.label(g, 'Re', cx + radX + 4, cy - 9, { size: 11, bold: true, color: T.muted, align: 'right' });
        D.label(g, '+j', cx + 6, cy - radY + 8, { size: 11, bold: true, color: T.muted });
        D.label(g, '−j', cx + 6, cy + radY - 8, { size: 11, bold: true, color: T.muted });
        D.label(g, 'grid: ' + EL.util.fmt(step, unitLabel, { notation: 'engineering' }) + ' per square', b.x + b.w - 8, b.y + 13, { align: 'right', size: 10.5, mono: true, color: T.muted });
        return { cx, cy, P: (z) => [cx + z.re * sc, cy - z.im * sc], sc, rad, step };
      }

      function tagAt(T, p, o, txt, col, b) {
        const dx = p[0] - o[0];
        const dy = p[1] - o[1];
        const l = Math.hypot(dx, dy) || 1;
        const x = Math.max(b.x + 16, Math.min(b.x + b.w - 16, p[0] + (dx / l) * 16));
        const y = Math.max(b.y + 30, Math.min(b.y + b.h - 10, p[1] + (dy / l) * 13));
        K.tag(g, txt, x, y, { align: 'center', color: col, bold: true, size: 12 });
      }

      /* ------------------------------------------------------------ ADD mode */
      function drawAdd(T, Lo) {
        const m = addModel();
        const rot = K.polar(1, (ph / RAD) % 360);
        const R_ = (z) => K.mul(z, rot);
        const A = R_(m.A);
        const B = R_(op === 'add' ? m.B : K.scale(m.B, -1));
        const S = R_(m.S);
        const maxMag = Math.max(Am, Bm, K.abs(m.S), 1);
        const boxH = 92;
        const pl = plane(T, Lo.pl, maxMag, 'V', 'COMPLEX PLANE', Lo.narrow ? 0 : boxH + 8);
        const o = [pl.cx, pl.cy];
        const pA = pl.P(A);
        const pB = pl.P(B);
        const pS = pl.P(S);
        const colA = T.analog;
        const colB = T.field;
        const colS = T.accent;
        // parallelogram
        K.dashed(g, pA[0], pA[1], pS[0], pS[1], K.alpha(colB, 0.75), [5, 4], 1.5);
        K.dashed(g, pB[0], pB[1], pS[0], pS[1], K.alpha(colA, 0.75), [5, 4], 1.5);
        if (op === 'sub') {
          // show the original B faintly, and −B as the arrow being added
          const pB0 = pl.P(R_(m.B));
          K.phasor(g, o[0], o[1], pB0[0], pB0[1], K.alpha(colB, 0.35), { width: 2, dash: [4, 3] });
          tagAt(T, pB0, o, 'B', K.alpha(colB, 0.7), Lo.pl);
        }
        K.phasor(g, o[0], o[1], pA[0], pA[1], colA);
        K.phasor(g, o[0], o[1], pB[0], pB[1], colB);
        K.phasor(g, o[0], o[1], pS[0], pS[1], colS, { width: 3.6 });
        tagAt(T, pA, o, 'A', colA, Lo.pl);
        tagAt(T, pB, o, op === 'add' ? 'B' : '−B', colB, Lo.pl);
        tagAt(T, pS, o, op === 'add' ? 'A+B' : 'A−B', colS, Lo.pl);

        // waves on the right, sharing the vertical scale with the plane
        const b = Lo.rt;
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'WAVES (projection = instantaneous value)' });
        const wv = Lo.narrow ? { x: b.x + 10, y: b.y + 26, w: b.w - 20, h: b.h - 36 - boxH } : { x: b.x + 10, y: b.y + 26, w: b.w - 20, h: b.h - 36 };
        const cy = Lo.narrow ? wv.y + wv.h / 2 : pl.cy;
        const sc = Lo.narrow ? Math.min(pl.sc, (wv.h / 2 - 12) / maxMag) : pl.sc;
        const span = 4 * Math.PI;
        const X = (a) => wv.x + (a / span) * wv.w;
        g.save();
        g.strokeStyle = K.alpha(T.muted, 0.6);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(wv.x, cy);
        g.lineTo(wv.x + wv.w, cy);
        g.stroke();
        g.restore();
        const wave = (z, col, w) => {
          g.save();
          g.strokeStyle = col;
          g.lineWidth = w;
          g.beginPath();
          for (let i = 0; i <= 260; i++) {
            const a = (i / 260) * span;
            const y = cy - K.abs(z) * Math.sin(a + K.arg(z) * RAD) * sc;
            i ? g.lineTo(X(a), y) : g.moveTo(X(a), y);
          }
          g.stroke();
          g.restore();
        };
        const Bw = op === 'add' ? m.B : K.scale(m.B, -1);
        wave(m.A, colA, 2);
        wave(Bw, colB, 2);
        wave(m.S, colS, 3);
        const now = ((ph % span) + span) % span;
        const xn = X(now);
        g.save();
        g.strokeStyle = K.alpha(T.ink, 0.5);
        g.beginPath();
        g.moveTo(xn, wv.y);
        g.lineTo(xn, wv.y + wv.h);
        g.stroke();
        g.restore();
        [[A, m.A, colA], [B, Bw, colB], [S, m.S, colS]].forEach(([zr, z0, col]) => {
          const y = cy - K.abs(z0) * Math.sin(now + K.arg(z0) * RAD) * sc;
          if (!Lo.narrow) {
            const p = pl.P(zr);
            K.dashed(g, p[0], p[1], xn, y, K.alpha(col, 0.4), [2, 4], 1);
          }
          D.dot(g, xn, y, 4, col);
        });
        // numbers
        const host = Lo.narrow ? b : Lo.pl;
        const nb = { x: host.x + 10, y: host.y + host.h - boxH - 6, w: host.w - 20, h: boxH };
        g.save();
        D.roundRect(g, nb.x, nb.y, nb.w, nb.h, 6);
        g.fillStyle = K.alpha(T.simBg, 0.9);
        g.fill();
        g.strokeStyle = T.line;
        g.stroke();
        g.restore();
        const cols = [nb.x + 10, nb.x + Math.max(64, nb.w * 0.16), nb.x + nb.w * (Lo.narrow ? 0.6 : 0.58)];
        D.label(g, 'rectangular', cols[1], nb.y + 13, { size: 10.5, bold: true, color: T.muted });
        D.label(g, 'polar', cols[2], nb.y + 13, { size: 10.5, bold: true, color: T.muted });
        [['A', m.A, colA], [op === 'add' ? 'B' : 'B', m.B, colB], [op === 'add' ? 'A + B' : 'A − B', m.S, colS]].forEach(([n, z, col], k) => {
          const y = nb.y + 32 + k * 20;
          D.label(g, n, cols[0], y, { size: 12, bold: true, color: col });
          D.label(g, K.fmtRect(z, 'V'), cols[1], y, { size: 11.5, mono: true, color: T.ink });
          D.label(g, K.fmtPolar(z, 'V'), cols[2], y, { size: 11.5, mono: true, color: T.ink });
        });
        return m;
      }

      /* ------------------------------------------------------------ IMPEDANCE mode */
      function drawImpedance(T, Lo) {
        const m = zModel();
        const colR = T.analog;
        const colL = T.field;
        const colC = T.good;
        const colZ = T.accent;
        let pl;
        const segs = [];
        if (circuit === 'series') {
          const maxMag = Math.max(R, Math.hypot(R, useL ? m.XL : 0), K.abs(m.Z)) || 1;
          pl = plane(T, Lo.pl, maxMag, 'Ω', 'IMPEDANCE PLANE (ohms)', 0, true);
          let p = K.cx(0, 0);
          const step = (z, col, name) => {
            const q = K.add(p, z);
            segs.push([pl.P(p), pl.P(q), col, name]);
            p = q;
          };
          step(K.cx(R, 0), colR, 'R');
          if (useL) step(K.cx(0, m.XL), colL, '+jX_L');
          if (useC) step(K.cx(0, -m.XC), colC, '−jX_C');
        } else {
          const maxMag = Math.max(m.G, Math.hypot(m.G, useC ? m.BC : 0), K.abs(m.Y)) || 1;
          pl = plane(T, Lo.pl, maxMag, 'S', 'ADMITTANCE PLANE (siemens)', 0, true);
          let p = K.cx(0, 0);
          const step = (z, col, name) => {
            const q = K.add(p, z);
            segs.push([pl.P(p), pl.P(q), col, name]);
            p = q;
          };
          step(K.cx(m.G, 0), colR, 'G = 1/R');
          if (useC) step(K.cx(0, m.BC), colC, '+jB_C');
          if (useL) step(K.cx(0, -m.BL), colL, '−jB_L');
        }
        const o = [pl.cx, pl.cy];
        // the second reactive arrow runs back down the line of the first, so it is drawn a little to the right of it
        if (segs.length > 2) segs[2] = [[segs[2][0][0] + 8, segs[2][0][1]], [segs[2][1][0] + 8, segs[2][1][1]], segs[2][2], segs[2][3]];
        segs.forEach(([a, b, col]) => K.phasor(g, a[0], a[1], b[0], b[1], col, { width: 3 }));
        const tot = circuit === 'series' ? m.Z : m.Y;
        const pT = pl.P(tot);
        K.phasor(g, o[0], o[1], pT[0], pT[1], colZ, { width: 3.6 });
        // labels: R (or G) beside its arrow on the far side from Z, the reactive arrows on their right (the total
        // never reaches there), and Z (or Y) half-way along its own arrow on the outside
        let yPrev = null;
        segs.forEach(([a, b, col, name], k) => {
          const mx = (a[0] + b[0]) / 2;
          let my = (a[1] + b[1]) / 2;
          if (k === 0) return K.tag(g, name, mx, my + (tot.im < 0 ? -12 : 13), { align: 'center', color: col, bold: true, size: 11.5 });
          let left = false;
          if (k === 1 && segs.length > 2) {
            // the second reactive arrow runs back beside this one: label the stretch that stands alone
            // (from the axis to the tip of the total), or go to the left when the total ends below the axis
            if ((pT[1] - a[1]) * (b[1] - a[1]) > 0) my = (a[1] + pT[1]) / 2;
            else left = true;
          }
          if (!left) {
            if (yPrev !== null && Math.abs(my - yPrev) < 16) my = yPrev + (my < yPrev ? -16 : 16);
            yPrev = my;
          }
          K.tag(g, name, mx + (left ? -10 : 10), my, { align: left ? 'right' : 'left', color: col, bold: true, size: 11.5 });
        });
        {
          const dx = pT[0] - o[0];
          const dy = pT[1] - o[1];
          const l = Math.hypot(dx, dy) || 1;
          const up = tot.im >= 0 ? 1 : -1;
          const b = Lo.pl;
          const x = o[0] + dx * 0.55 + ((up * dy) / l) * 14;
          const y = o[1] + dy * 0.55 - ((up * dx) / l) * 14;
          K.tag(g, circuit === 'series' ? 'Z' : 'Y', Math.max(b.x + 16, Math.min(b.x + b.w - 16, x)), Math.max(b.y + 30, Math.min(b.y + b.h - 10, y)), { align: 'center', color: colZ, bold: true, size: 12 });
        }
        // angle arc
        const th = K.arg(tot) * RAD;
        if (Math.abs(th) > 0.03) {
          g.save();
          g.strokeStyle = T.ink;
          g.lineWidth = 1.3;
          g.beginPath();
          g.arc(o[0], o[1], 30, 0, -th, th > 0);
          g.stroke();
          g.restore();
          K.tag(g, 'θ', o[0] + Math.cos(th / 2) * 46, o[1] - Math.sin(th / 2) * 46, { align: 'center', size: 12, bold: true });
        }

        // right: circuit, values, v and i waves
        const b = Lo.rt;
        K.panel(g, b.x, b.y, b.w, b.h, { title: circuit === 'series' ? 'SERIES CIRCUIT' : 'PARALLEL CIRCUIT' });
        const sch = { x: b.x + 8, y: b.y + 22, w: b.w - 16, h: Lo.narrow ? 92 : Math.min(118, b.h * 0.3) };
        drawSchematic(T, sch, m);
        const tb = { x: b.x + 10, y: sch.y + sch.h + 6, w: b.w - 20 };
        const rows = [];
        if (circuit === 'series') {
          rows.push(['$Z_R$', K.fmtRect(K.cx(R, 0), 'Ω'), K.fmtPolar(K.cx(R, 0), 'Ω'), colR]);
          if (useL) rows.push(['$Z_L$', K.fmtRect(K.cx(0, m.XL), 'Ω'), K.fmtPolar(K.cx(0, m.XL), 'Ω'), colL]);
          if (useC) rows.push(['$Z_C$', K.fmtRect(K.cx(0, -m.XC), 'Ω'), K.fmtPolar(K.cx(0, -m.XC), 'Ω'), colC]);
          rows.push(['Z', K.fmtRect(m.Z, 'Ω'), K.fmtPolar(m.Z, 'Ω'), colZ]);
        } else {
          rows.push(['G', K.fmtRect(K.cx(m.G, 0), 'S'), K.fmtPolar(K.cx(m.G, 0), 'S'), colR]);
          if (useC) rows.push(['B_C', K.fmtRect(K.cx(0, m.BC), 'S'), K.fmtPolar(K.cx(0, m.BC), 'S'), colC]);
          if (useL) rows.push(['B_L', K.fmtRect(K.cx(0, -m.BL), 'S'), K.fmtPolar(K.cx(0, -m.BL), 'S'), colL]);
          rows.push(['Y', K.fmtRect(m.Y, 'S'), K.fmtPolar(m.Y, 'S'), colZ]);
          rows.push(['Z = 1/Y', K.fmtRect(m.Z, 'Ω'), K.fmtPolar(m.Z, 'Ω'), colZ]);
        }
        const c1 = tb.x + (Lo.narrow ? 62 : 74);
        const c2 = tb.x + tb.w * 0.58;
        rows.forEach(([n, r, p, col], k) => {
          const y = tb.y + 10 + k * 18;
          D.label(g, n.replace(/\$/g, '').replace('Z_R', 'Z_R'), tb.x, y, { size: 12, bold: true, color: col });
          D.label(g, r, c1, y, { size: 11, mono: true });
          D.label(g, p, c2, y, { size: 11, mono: true });
        });
        // v and i waves
        const wy = tb.y + rows.length * 18 + 12;
        const wv = { x: b.x + 10, y: wy, w: b.w - 20, h: b.y + b.h - wy - 8 };
        if (wv.h > 50) {
          const cy = wv.y + wv.h / 2 + 6;
          const amp = wv.h / 2 - 12;
          const th0 = K.arg(m.Z) * RAD; // current lags voltage by angle of Z
          const span = 4 * Math.PI;
          const X = (a) => wv.x + (a / span) * wv.w;
          g.save();
          g.strokeStyle = K.alpha(T.muted, 0.6);
          g.beginPath();
          g.moveTo(wv.x, cy);
          g.lineTo(wv.x + wv.w, cy);
          g.stroke();
          const tr = (shift, col, k, w) => {
            g.strokeStyle = col;
            g.lineWidth = w;
            g.beginPath();
            for (let i = 0; i <= 200; i++) {
              const a = (i / 200) * span;
              const y = cy - amp * k * Math.sin(a - shift);
              i ? g.lineTo(X(a), y) : g.moveTo(X(a), y);
            }
            g.stroke();
          };
          tr(0, colZ, 1, 2.4);
          tr(th0, T.warn, 0.65, 2.2);
          g.restore();
          const lead = Math.abs(K.arg(m.Z)) < 0.5 ? 'i in phase with v' : K.arg(m.Z) > 0 ? 'i lags v by ' + K.ang(K.arg(m.Z)) : 'i leads v by ' + K.ang(-K.arg(m.Z));
          D.label(g, 'v', wv.x + 2, wv.y + 6, { size: 11.5, bold: true, color: colZ });
          D.label(g, 'i', wv.x + 16, wv.y + 6, { size: 11.5, bold: true, color: T.warn });
          D.label(g, lead, wv.x + wv.w, wv.y + 6, { align: 'right', size: 11, mono: true, color: T.ink });
        }
        return m;
      }

      function drawSchematic(T, s, m) {
        const wc = T.wire;
        const xs = s.x + 26;
        const yT = s.y + 18;
        const yB = s.y + s.h - 12;
        const midY = (yT + yB) / 2;
        const r = Math.min(13, (yB - yT) / 2 - 4);
        // for the multimeter the circuit is driven by 1 V rms: series parts share the current 1/|Z|,
        // parallel parts share the 1 V and each takes its own current
        const VS = 1;
        const It = VS / (K.abs(m.Z) || 1e-12);
        const ser = circuit === 'series';
        const ac = {
          R: ser ? { vac: It * R, iac: It } : { vac: VS, iac: VS / R },
          L: ser ? { vac: It * m.XL, iac: It } : { vac: VS, iac: VS / (m.XL || 1e-12) },
          C: ser ? { vac: It * m.XC, iac: It } : { vac: VS, iac: VS / (m.XC || 1e-12) },
        };
        const val = { R: EL.util.ohm(R), L: ctx.fmt(L, 'H'), C: ctx.fmt(C, 'F') };
        D.acSource(g, xs, midY - r - 1, xs, midY + r + 1, { r, vac: VS, iac: It });
        const parts = [['R', T.analog]];
        if (useL) parts.push(['L', T.field]);
        if (useC) parts.push(['C', T.good]);
        if (circuit === 'series') {
          const x0 = xs + 26;
          const x1 = s.x + s.w - 14;
          const n = parts.length;
          const seg = (x1 - x0) / n;
          D.wire(g, [[xs, midY - r - 1], [xs, yT], [x0, yT]], { color: wc, vac: VS });
          parts.forEach(([p, col], k) => {
            const a = x0 + k * seg;
            const bb = a + seg;
            const o = Object.assign({ color: col }, ac[p]);
            if (p === 'R') D.resistor(g, a, yT, bb, yT, Object.assign(o, { len: Math.min(44, seg - 14), ohms: R }));
            if (p === 'L') D.inductor(g, a, yT, bb, yT, Object.assign(o, { len: Math.min(44, seg - 14) }));
            if (p === 'C') D.capacitor(g, a, yT, bb, yT, o);
            D.label(g, p + ' = ' + val[p], (a + bb) / 2, yT + 26, { align: 'center', size: 11.5, bold: true, color: col });
          });
          D.wire(g, [[x1, yT], [x1, yB], [xs, yB], [xs, midY + r + 1]], { color: wc, v: 0, vac: 0 });
        } else {
          // each branch has its name and value on its right, so the last one stops short of the panel edge
          const x0 = xs + Math.max(44, s.w * 0.16);
          const x1 = s.x + s.w - 74;
          const n = parts.length;
          D.wire(g, [[xs, midY - r - 1], [xs, yT], [x1, yT]], { color: wc, vac: VS });
          D.wire(g, [[xs, midY + r + 1], [xs, yB], [x1, yB]], { color: wc, v: 0, vac: 0 });
          parts.forEach(([p, col], k) => {
            const x = n === 1 ? (x0 + x1) / 2 : x0 + (k * (x1 - x0)) / (n - 1);
            const o = Object.assign({ color: col }, ac[p]);
            if (p === 'R') D.resistor(g, x, yT, x, yB, Object.assign(o, { len: Math.min(40, yB - yT - 10), ohms: R }));
            if (p === 'L') D.inductor(g, x, yT, x, yB, Object.assign(o, { len: Math.min(40, yB - yT - 10) }));
            if (p === 'C') D.capacitor(g, x, yT, x, yB, o);
            D.label(g, p, x + 20, midY - 8, { size: 11.5, bold: true, color: col });
            D.label(g, val[p], x + 20, midY + 8, { size: 10.5, mono: true, color: T.muted });
          });
        }
        // the source's label: inside the loop in series (the capacitor's plates reach the top edge), top right in parallel
        if (ser) D.label(g, VS + ' V rms, ' + ctx.fmt(f, 'Hz'), (xs + s.x + s.w - 14) / 2 + 13, yB - 11, { align: 'center', size: 10.5, mono: true, color: T.muted });
        else D.label(g, VS + ' V rms, ' + ctx.fmt(f, 'Hz'), s.x + s.w - 4, s.y + 2, { align: 'right', size: 10.5, mono: true, color: T.muted });
      }

      function narrate() {
        let s;
        if (mode === 'add') {
          const m = addModel();
          const pre = op === 'sub' ? 'To subtract, turn B through 180° and add: $A - B = A + (-B)$. ' : '';
          const d = (((Ba - Aa) % 360) + 540) % 360 - 180;
          if (op === 'sub') s = pre + 'Here that gives ' + K.fmtRect(m.S, 'V') + ' = ' + K.fmtPolar(m.S, 'V') + '.';
          else if (Math.abs(d) < 1) s = 'A and B are **in phase**: the phasors point the same way and their sizes simply add (' + K.num(Am, 3) + ' + ' + K.num(Bm, 3) + ' = ' + K.num(Am + Bm, 3) + ' V when adding).';
          else if (Math.abs(Math.abs(d) - 180) < 1) s = 'A and B are **180° out of phase**: they work against each other, so the sum is their difference in size.';
          else if (Math.abs(Math.abs(d) - 90) < 1) s = 'A and B are **90° apart**, so the sum is the hypotenuse of a right-angled triangle: $\\sqrt{A^2 + B^2}$ = ' + K.num(Math.hypot(Am, Bm), 3) + ' V — not ' + K.num(Am + Bm, 3) + ' V.';
          else s = 'B is ' + K.ang(Math.abs(d)) + (d > 0 ? ' ahead of' : ' behind') + ' A. Add phasors by adding their **rectangular** parts: real with real, j with j. The result, ' + K.fmtRect(m.S, 'V') + ', converts to ' + K.fmtPolar(m.S, 'V') + '.';
        } else {
          const m = zModel();
          const ang = K.arg(m.Z);
          if (circuit === 'series') {
            if (useL && useC && Math.abs(m.XL - m.XC) < 0.01 * R) s = '$X_L = X_C$: the reactances cancel and **Z = R**. This is series resonance, the subject of the next lesson.';
            else s = 'In series the impedances add: $Z = R + j(X_L - X_C)$. The j part is **' + (ang > 0.05 ? 'positive — the circuit is inductive' : ang < -0.05 ? 'negative — the circuit is capacitive' : 'zero — the circuit is purely resistive') + '**, so the current ' + (ang > 0.05 ? 'lags the voltage by ' + K.ang(ang) : ang < -0.05 ? 'leads the voltage by ' + K.ang(-ang) : 'is in phase with the voltage') + '.';
          } else s = 'In parallel it is the **admittances** $Y = 1/Z$ that add: $Y = G + j(B_C - B_L)$. Then $Z = 1/Y$ = ' + K.fmtPolar(m.Z, 'Ω') + '. In parallel the *smaller* reactance wins: here the circuit is ' + (ang > 0.5 ? 'inductive' : ang < -0.5 ? 'capacitive' : 'resistive') + '.';
        }
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const Lo = layout();
        if (mode === 'add') {
          const m = drawAdd(T, Lo);
          ro1.set(K.fmtPolar(m.A, 'V'));
          ro2.set(K.fmtPolar(m.B, 'V'));
          ro3.set(K.fmtRect(m.S, 'V'));
          ro4.set(K.fmtPolar(m.S, 'V'));
        } else {
          const m = drawImpedance(T, Lo);
          ro1.set(useL ? EL.util.ohm(m.XL) : '—');
          ro2.set(useC ? EL.util.ohm(m.XC) : '—');
          ro3.set(K.fmtRect(m.Z, 'Ω'));
          ro4.set(K.fmtPolar(m.Z, 'Ω'));
        }
        narrate();
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0 && mode === 'add') ph += dt * VIS * TAU;
        draw();
      });

      /* ------------------------------------------------------------ controls */
      ctx.playbar(loop, { reset: () => { ph = 0; } });
      const segMode = ctx.segmented({ label: 'View', options: [['add', 'Add waves'], ['impedance', 'Impedance']], value: mode, onChange: (x) => { mode = x; sync(); } });
      const segOp = ctx.segmented({ label: 'Operation', options: [['add', 'A + B'], ['sub', 'A − B']], value: op, onChange: (x) => { op = x; changed(); } });
      const sAm = ctx.slider({ label: 'A: size', min: 0, max: 10, step: 0.5, value: Am, fmt: (v) => v + ' V', onInput: (v) => { Am = v; changed(); } });
      const sAa = ctx.slider({ label: 'A: angle', min: -180, max: 180, step: 5, value: Aa, fmt: (v) => K.ang(v), onInput: (v) => { Aa = v; changed(); } });
      const sBm = ctx.slider({ label: 'B: size', min: 0, max: 10, step: 0.5, value: Bm, fmt: (v) => v + ' V', onInput: (v) => { Bm = v; changed(); } });
      const sBa = ctx.slider({ label: 'B: angle', min: -180, max: 180, step: 5, value: Ba, fmt: (v) => K.ang(v), onInput: (v) => { Ba = v; changed(); } });
      const segCir = ctx.segmented({ label: 'Circuit', options: [['series', 'Series'], ['parallel', 'Parallel']], value: circuit, onChange: (x) => { circuit = x; changed(); } });
      const tL = ctx.toggle({ label: 'Include L', value: useL, onChange: (x) => { useL = x; changed(); } });
      const tC = ctx.toggle({ label: 'Include C', value: useC, onChange: (x) => { useC = x; changed(); } });
      const sR = ctx.slider({ label: 'R', min: 0, max: RS.length - 1, step: 1, value: K.nearestIndex(RS, R), fmt: (k) => EL.util.ohm(K.listVal(RS, k, R)), onInput: (k) => { R = RS[k]; changed(); } });
      const sL = ctx.slider({ label: 'L', min: 0, max: LS.length - 1, step: 1, value: K.nearestIndex(LS, L), fmt: (k) => ctx.fmt(K.listVal(LS, k, L), 'H'), onInput: (k) => { L = LS[k]; changed(); } });
      const sC = ctx.slider({ label: 'C', min: 0, max: CS.length - 1, step: 1, value: K.nearestIndex(CS, C), fmt: (k) => ctx.fmt(K.listVal(CS, k, C), 'F'), onInput: (k) => { C = CS[k]; changed(); } });
      const sF = ctx.slider({ label: 'Frequency f', min: 0, max: FS.length - 1, step: 1, value: K.nearestIndex(FS, f), fmt: (k) => ctx.fmt(K.listVal(FS, k, f), 'Hz'), onInput: (k) => { f = FS[k]; changed(); } });
      const ro1 = ctx.readout('A');
      const ro2 = ctx.readout('B');
      const ro3 = ctx.readout('Sum, rectangular', { color: 'var(--c-accent)' });
      const ro4 = ctx.readout('Sum, polar', { color: 'var(--c-accent)' });
      const addCtl = [segOp, sAm, sAa, sBm, sBa];
      const zCtl = [segCir, tL, tC, sR, sL, sC, sF];
      function sync() {
        addCtl.forEach((e) => (e.style.display = mode === 'add' ? '' : 'none'));
        zCtl.forEach((e) => (e.style.display = mode === 'add' ? 'none' : ''));
        segMode.set(mode);
        ro1.firstChild.innerHTML = EL.inline(mode === 'add' ? 'A (polar)' : '$X_L$');
        ro2.firstChild.innerHTML = EL.inline(mode === 'add' ? 'B (polar)' : '$X_C$');
        ro3.firstChild.textContent = mode === 'add' ? (op === 'add' ? 'A + B, rectangular' : 'A − B, rectangular') : 'Z, rectangular';
        ro4.firstChild.textContent = mode === 'add' ? (op === 'add' ? 'A + B, polar' : 'A − B, polar') : 'Z, polar';
        changed();
      }
      function changed() {
        lastNote = '';
        if (mode === 'add') ro3.firstChild.textContent = op === 'add' ? 'A + B, rectangular' : 'A − B, rectangular';
        if (mode === 'add') ro4.firstChild.textContent = op === 'add' ? 'A + B, polar' : 'A − B, polar';
        loop.redraw();
        ctx.emit(state());
      }
      sync();

      function state() {
        const a = addModel();
        const z = zModel();
        return {
          mode, op, Am, Aa, Bm, Ba, Sm: K.abs(a.S), Sa: K.arg(a.S), Sre: a.S.re, Sim: a.S.im,
          circuit, R, L, C, f, useL, useC, XL: z.XL, XC: z.XC, Zre: z.Z.re, Zim: z.Z.im, Zm: K.abs(z.Z), Za: K.arg(z.Z),
        };
      }
      return {
        state,
        set(p) {
          if (p.Am != null) { Am = Number(p.Am); sAm.set(Am); }
          if (p.Aa != null) { Aa = Number(p.Aa); sAa.set(Aa); }
          if (p.Bm != null) { Bm = Number(p.Bm); sBm.set(Bm); }
          if (p.Ba != null) { Ba = Number(p.Ba); sBa.set(Ba); }
          if (p.op) { op = p.op === 'sub' ? 'sub' : 'add'; segOp.set(op); }
          if (p.circuit) { circuit = p.circuit === 'parallel' ? 'parallel' : 'series'; segCir.set(circuit); }
          if (p.useL != null) { useL = !!p.useL; tL.input.checked = useL; }
          if (p.useC != null) { useC = !!p.useC; tC.input.checked = useC; }
          if (p.R != null) { R = Number(p.R); sR.set(K.nearestIndex(RS, R)); }
          if (p.L != null) { L = Number(p.L); sL.set(K.nearestIndex(LS, L)); }
          if (p.C != null) { C = Number(p.C); sC.set(K.nearestIndex(CS, C)); }
          if (p.f != null) { f = Number(p.f); sF.set(K.nearestIndex(FS, f)); }
          if (p.mode) mode = p.mode === 'impedance' ? 'impedance' : 'add';
          sync();
        },
        destroy() {},
      };
    },
  });
})();
