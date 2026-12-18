/* Magnetism & Electromagnetism — induction sims:
 *   faraday-induction  push a bar magnet into a coil; speed, turns and pole change the galvanometer kick
 *                      (bench for the induction-lab)
 *   ac-generator       a loop turning between two poles with slip rings or a commutator; flux and
 *                      induced voltage traced against angle
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.magKit;
  const TAU = Math.PI * 2;

  /* ======================================================================
   * faraday-induction
   * Positions are in cm along the coil axis (0 = middle of the coil). The flux one turn receives from
   * the magnet follows the on-axis dipole shape Φ = Φmax / (1 + (x/w)²)^1.5, averaged over the turns.
   * ==================================================================== */
  const COIL_LEN = 4; // cm
  const COIL_R = 1.6; // cm
  const MAG_LEN = 5; // cm
  const MAG_W = 1.25; // cm
  const PHI_MAX = 30e-6; // Wb per turn, magnet centered in the coil
  const WID = 2.5; // cm
  const X_START = -11; // cm
  const NSLICE = 9;
  const shape = (u) => Math.pow(1 + u * u, -1.5);
  const dshape = (u) => -3 * u * Math.pow(1 + u * u, -2.5);
  /** Average flux per turn (Wb) with the magnet's center at x (cm), magnet pointing +x. */
  function phiAvg(x) {
    let s = 0;
    for (let j = 0; j < NSLICE; j++) {
      const z = -COIL_LEN / 2 + ((j + 0.5) / NSLICE) * COIL_LEN;
      s += shape((x - z) / WID);
    }
    return (PHI_MAX * s) / NSLICE;
  }
  /** d(phiAvg)/dx in Wb per cm. */
  function dphiAvg(x) {
    let s = 0;
    for (let j = 0; j < NSLICE; j++) {
      const z = -COIL_LEN / 2 + ((j + 0.5) / NSLICE) * COIL_LEN;
      s += dshape((x - z) / WID) / WID;
    }
    return (PHI_MAX * s) / NSLICE;
  }
  let MAXSLOPE = 0;
  for (let x = -12; x <= 0; x += 0.01) MAXSLOPE = Math.max(MAXSLOPE, Math.abs(dphiAvg(x)));
  const RANGES = [2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000]; // mV

  EL.sim('faraday-induction', {
    title: 'Faraday’s experiment: a magnet and a coil',
    kind: 'bench',
    category: 'analog',
    subcategory: 'magnetism',
    description: 'Push a bar magnet into a coil and watch the galvanometer kick. Change the speed, the number of turns and the pole that goes first; see the flux linkage and the induced voltage traced against time, and the coil’s own poles opposing the change.',
    howto:
      '* Press **Push in**, **Pull out** or **Pass through**: the magnet moves at the chosen **speed** (shown in slow motion; the graphs use real time). Or simply **drag** the magnet with the mouse or your finger.\n' +
      '* The galvanometer shows the induced voltage. Its **peak** for the last movement is held in the readouts.\n' +
      '* The upper graph is the **flux linkage** $N\\Phi$; the lower one is the induced voltage. The voltage is large only while the flux is *changing*, and is proportional to how fast it changes.\n' +
      '* While a voltage is induced the coil becomes an electromagnet. Its end letters (N or S) show **Lenz’s law**: the coil always opposes the motion.\n' +
      '* The coil is 4 cm long; the magnet is a ferrite bar 5 cm long.',
    defaults: { N: 200, v: 0.4, pole: 'N' },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 560 ? Math.max(500, w * 1.32) : Math.min(540, Math.max(440, w * 0.5))) });
      const g = c.g;
      const NS = [100, 200, 400, 800];
      let N = NS.includes(Number(params.N)) ? Number(params.N) : 200;
      let v = K.clamp(Number(params.v) || 0.4, 0.1, 1);
      let pole = params.pole === 'S' ? 'S' : 'N';
      let x = X_START; // magnet center (cm)
      let pass = null; // {kind, x0, x1, dur, t, slow}
      let dragS = null; // drag state
      let hist = []; // [t (s), linkage (Wb-turns), e (V)]
      let tWin = 1.3;
      let tNow = 0;
      let needle = 0;
      let eNow = 0;
      let peak = 0; // mV (magnitude)
      let peakSign = 0;
      let last = { kind: '', v: 0, N: 0, pole: '', done: false };
      let passes = 0;
      let flowPh = 0;
      let lastNote = '';
      let magLines = null;

      const m = () => (pole === 'N' ? 1 : -1); // magnet points +x when the N end leads
      const linkage = (xx) => N * m() * phiAvg(xx);
      const emfAt = (xx, vcm) => -N * m() * dphiAvg(xx) * vcm; // V (vcm in cm/s)
      function range() {
        const exp = N * v * 100 * MAXSLOPE * 1000; // mV
        for (const r of RANGES) if (r >= exp * 1.12) return r;
        return RANGES[RANGES.length - 1];
      }

      // ------------------------------------------------------------- layout
      function geo() {
        const W = c.W;
        const H = c.H;
        const narrow = W < 560;
        const sceneH = narrow ? H * 0.52 : H * 0.58;
        const ppc = Math.min(narrow ? (W * 0.86) / 24 : (W * 0.62) / 27, 30);
        const axisY = narrow ? sceneH * 0.36 : sceneH * 0.42;
        const x0 = narrow ? W * 0.56 : W * 0.5; // coil center on screen
        const gal = narrow ? { x: W * 0.74, y: sceneH * 0.86, r: Math.min(36, W * 0.1) } : { x: W * 0.86, y: sceneH * 0.6, r: 46 };
        const charts = narrow
          ? { a: { x: 6, y: sceneH + 2, w: W - 12, h: (H - sceneH) / 2 - 4 }, b: { x: 6, y: sceneH + (H - sceneH) / 2 + 2, w: W - 12, h: (H - sceneH) / 2 - 6 } }
          : { a: { x: 6, y: sceneH + 2, w: W - 12, h: (H - sceneH) / 2 - 4 }, b: { x: 6, y: sceneH + (H - sceneH) / 2 + 2, w: W - 12, h: (H - sceneH) / 2 - 6 } };
        return { W, H, narrow, sceneH, ppc, axisY, x0, gal, charts, X: (cm) => x0 + cm * ppc };
      }

      function buildMagLines(G) {
        // field lines of the bar magnet in its own frame (cm), pointing +x; pole model
        const half = MAG_LEN / 2 - 0.3;
        const F = (px, py) => {
          if (Math.abs(px) < MAG_LEN / 2 && Math.abs(py) < MAG_W / 2) return null;
          let bx = 0;
          let by = 0;
          [[half, 1], [-half, -1]].forEach(([qx, q]) => {
            [-0.35, 0, 0.35].forEach((dy) => {
              const dx = px - qx;
              const dyy = py - dy * MAG_W;
              const r2 = dx * dx + dyy * dyy + 0.02;
              const f = q / (r2 * Math.sqrt(r2));
              bx += f * dx;
              by += f * dyy;
            });
          });
          return [bx, by];
        };
        const out = [];
        const n = 6;
        for (let k = 0; k < n; k++) {
          const yy = -MAG_W / 2 + ((k + 0.5) / n) * MAG_W;
          const pts = K.traceLine(F, MAG_LEN / 2 + 0.08, yy, { dir: 1, step: 0.12, maxSteps: 600, bounds: { x: -9, y: -5, w: 18, h: 10 }, stop: (px, py) => Math.abs(px) < MAG_LEN / 2 && Math.abs(py) < MAG_W / 2 });
          out.push(pts);
        }
        return out;
      }

      // ------------------------------------------------------------- physics stepping
      function record(t, xx, e) {
        hist.push([t, linkage(xx), e]);
        if (hist.length > 2400) hist.shift();
      }
      function startPass(kind) {
        let x0;
        let x1;
        if (kind === 'in') {
          x0 = X_START;
          x1 = 0;
        } else if (kind === 'out') {
          x0 = 0;
          x1 = X_START;
        } else {
          x0 = X_START;
          x1 = -X_START;
        }
        const dist = Math.abs(x1 - x0);
        const dur = dist / (v * 100);
        const vis = 0.62 * Math.sqrt(dur / 0.11) * (dist > 15 ? 1.3 : 1);
        pass = { kind, x0, x1, dur, t: 0, slow: vis / dur, v, N, pole };
        x = x0;
        hist = [];
        tNow = 0;
        tWin = kind === 'through' ? 2.5 : 1.3;
        peak = 0;
        peakSign = 0;
        last = { kind, v, N, pole, done: false };
        record(0, x, 0);
        if (!loop.running) loop.play();
        watchPass();
      }
      /* The page stops drawing a sim that is scrolled out of view. A movement started from outside the sim
       * (a lab's "Do it for me" on a phone, with the sim off screen) would then never finish, so if the loop
       * is meant to be running but has not ticked for a while, finish the movement without animating it. */
      let lastTick = 0;
      let watchT = null;
      function watchPass() {
        clearTimeout(watchT);
        const chk = () => {
          if (!pass) return;
          if (loop.running && performance.now() - lastTick > 300) {
            let guard = 0;
            while (pass && guard++ < 5000) stepPass(1 / 30);
            loop.redraw();
            return;
          }
          watchT = setTimeout(chk, 250);
        };
        watchT = setTimeout(chk, 350);
      }
      function stepPass(dtDisp) {
        const dtReal = dtDisp / pass.slow;
        const n = Math.max(1, Math.ceil(dtReal / 0.0004));
        const sgn = Math.sign(pass.x1 - pass.x0);
        const vcm = pass.v * 100;
        for (let k = 0; k < n; k++) {
          const h = dtReal / n;
          if (pass.t < pass.dur) {
            pass.t = Math.min(pass.dur, pass.t + h);
            x = pass.x0 + sgn * vcm * pass.t;
            eNow = emfAt(x, sgn * vcm);
          } else {
            pass.t += h;
            eNow = 0;
          }
          const mv = Math.abs(eNow) * 1000;
          if (mv > peak) {
            peak = mv;
            peakSign = Math.sign(eNow);
          }
          tNow = pass.t;
          if (k % 4 === 0 || k === n - 1) record(tNow, x, eNow);
        }
        if (pass.t >= pass.dur + 0.06 * (tWin / 1.3)) {
          x = pass.x1;
          eNow = 0;
          record(tNow, x, 0);
          pass = null;
          passes++;
          last.done = true;
        }
      }

      // ------------------------------------------------------------- drawing
      function drawCoil(T, G, front) {
        const cx = G.x0;
        const half = (COIL_LEN / 2) * G.ppc;
        const rr = COIL_R * G.ppc;
        const nT = Math.round(6 + 3 * Math.log2(N / 100));
        const rx = Math.max(3, Math.min(8, (2 * half) / nT / 1.4));
        const arcs = [];
        for (let k = 0; k < nT; k++) {
          const xx = cx - half + ((k + 0.5) * 2 * half) / nT;
          g.save();
          g.strokeStyle = front ? T.copper : K.alpha(T.copper, 0.42);
          g.lineWidth = front ? 3.2 : 2.2;
          g.beginPath();
          // front half = the left arc of each vertical ellipse (rotated view of a horizontal coil)
          g.ellipse(xx, G.axisY, rx, rr, 0, front ? Math.PI / 2 : -Math.PI / 2, front ? (3 * Math.PI) / 2 : Math.PI / 2);
          g.stroke();
          g.restore();
          arcs.push(xx);
        }
        return { half, rr, rx, arcs };
      }

      function draw(dt) {
        const T = ctx.theme();
        const G = geo();
        c.clear();
        if (!magLines) magLines = buildMagLines(G);
        const rng = range();
        const cg = { half: (COIL_LEN / 2) * G.ppc, rr: COIL_R * G.ppc };
        const left = G.x0 - cg.half;
        const right = G.x0 + cg.half;
        // axis guide
        K.dashed(g, 8, G.axisY, G.W - 8, G.axisY, K.alpha(T.muted, 0.35), [2, 6], 1);
        // coil back halves
        drawCoil(T, G, false);
        // magnet field lines (in front of the back halves)
        const mx = G.X(x);
        const ang = m() > 0 ? 0 : Math.PI;
        g.save();
        g.beginPath();
        g.rect(0, 0, G.W, G.sceneH - 4);
        g.clip();
        const fl = K.alpha(T.field, 0.6);
        magLines.forEach((pts) => {
          const sp = pts.map((p) => [mx + Math.cos(ang) * p[0] * G.ppc - Math.sin(ang) * p[1] * G.ppc, G.axisY + Math.sin(ang) * p[0] * G.ppc + Math.cos(ang) * p[1] * G.ppc]);
          K.poly(g, sp, fl, 1.4);
          K.arrowAlong(g, sp, 0.25, fl, 6);
        });
        g.restore();
        // magnet
        K.barMagnet(g, mx, G.axisY, MAG_LEN * G.ppc, MAG_W * G.ppc, ang, { glow: !!dragS });
        // coil front halves, with induced current
        const cf = drawCoil(T, G, true);
        const eFrac = K.clamp(Math.abs(eNow) * 1000 / rng, 0, 1);
        flowPh += (dt || 0) * 160 * eFrac;
        if (eFrac > 0.02) {
          // e > 0 drives current that makes a field pointing +x inside the coil (right end N):
          // seen from the front, that current runs DOWN the front of each turn.
          const down = eNow > 0;
          cf.arcs.forEach((xx) => {
            const pts = [];
            for (let k = 0; k <= 12; k++) {
              const a = Math.PI / 2 + (k / 12) * Math.PI;
              pts.push([xx + Math.cos(a) * cf.rx, G.axisY - Math.sin(a) * cf.rr]);
            }
            D.flow(g, pts, flowPh, { spacing: 26, r: 2.6, dir: down ? 1 : -1 });
          });
          // the coil's own poles (Lenz)
          const rightN = eNow > 0;
          const fs = 15;
          K.tag(g, rightN ? 'S' : 'N', left - 12, G.axisY - cg.rr - 12, { align: 'center', bold: true, size: fs, color: rightN ? T.neg : T.pos });
          K.tag(g, rightN ? 'N' : 'S', right + 12, G.axisY - cg.rr - 12, { align: 'center', bold: true, size: fs, color: rightN ? T.pos : T.neg });
        }
        // leads to the galvanometer
        const gal = G.gal;
        const yL = G.axisY + cg.rr + 8;
        const leadY = G.narrow ? gal.y - gal.r * 1.18 - 10 : gal.y + gal.r * 0.44 + 14;
        const lp1 = [[left + 2, G.axisY + cg.rr], [left + 2, leadY], [gal.x - gal.r * 0.5, leadY], [gal.x - gal.r * 0.5, gal.y + gal.r * 0.44]];
        const lp2 = [[right - 2, G.axisY + cg.rr], [right - 2, yL + 6], [gal.x + gal.r * 0.5, yL + 6], [gal.x + gal.r * 0.5, gal.y + gal.r * 0.44]];
        if (G.narrow) {
          lp1.splice(1, 3, [left + 2, leadY], [gal.x - gal.r * 0.5, leadY], [gal.x - gal.r * 0.5, gal.y - gal.r * 1.18]);
          lp2.splice(1, 3, [right - 2, leadY - 10], [gal.x + gal.r * 0.5, leadY - 10], [gal.x + gal.r * 0.5, gal.y - gal.r * 1.18]);
        }
        D.wire(g, lp1, { width: 2 });
        D.wire(g, lp2, { width: 2 });
        if (eFrac > 0.02) {
          // current leaves the coil from its right end when e > 0 (right end is the + terminal)
          D.flow(g, lp2, flowPh, { spacing: 20, r: 2.6, dir: eNow > 0 ? 1 : -1 });
          D.flow(g, lp1, flowPh, { spacing: 20, r: 2.6, dir: eNow > 0 ? -1 : 1 });
        }
        // galvanometer
        const target = (eNow * 1000) / rng;
        needle += (target - needle) * (1 - Math.exp(-(dt || 0) / 0.05));
        if (!dt) needle = target;
        K.galvo(g, gal.x, gal.y, gal.r, needle, { title: 'mV', scale: String(rng) });
        // labels
        K.tag(g, 'N = ' + N + ' turns', G.x0, G.axisY + cg.rr + (G.narrow ? 20 : 24), { align: 'center', size: 11.5, bold: true, color: T.copper });
        if (pass) K.tag(g, 'slow motion ×' + EL.util.sig(pass.slow, 2) + '  ·  v = ' + EL.util.sig(pass.v, 2) + ' m/s', 10, 14, { size: 11, color: T.muted });
        else if (dragS) K.tag(g, 'dragging: v ≈ ' + EL.util.sig(Math.abs(dragS.vcm) / 100, 2) + ' m/s', 10, 14, { size: 11, color: T.muted });
        else K.tag(g, 'drag the magnet, or use the buttons below', 10, 14, { size: 11, color: T.muted });
        if (eFrac > 0.05) {
          const coilFacing = x < 0 ? (eNow > 0 ? 'S' : 'N') : eNow > 0 ? 'N' : 'S';
          const magFacing = x < 0 ? pole : pole === 'N' ? 'S' : 'N';
          const repel = coilFacing === magFacing;
          K.tag(g, repel ? 'like poles: the coil pushes back' : 'unlike poles: the coil holds on', G.x0, G.axisY - cg.rr - (G.narrow ? 34 : 40), { align: 'center', size: 11.5, bold: true, color: T.warn });
        }
        drawCharts(T, G, rng);
        roE.set(EL.util.sig(eNow * 1000, 3) + ' mV');
        roPk.set(peak > 0 ? EL.util.sig(peak, 3) + ' mV' : '—');
        roDir.set(peakSign > 0 ? 'right (+)' : peakSign < 0 ? 'left (−)' : '—');
        roLk.set(ctx.fmt(Math.abs(linkage(x)), 'Wb') + '-turns');
        narrate();
      }

      function drawCharts(T, G, rng) {
        const t0 = dragS ? Math.max(0, tNow - 2) : 0;
        const t1 = dragS ? Math.max(2, tNow) : tWin;
        const lmax = N * PHI_MAX * 1.08;
        const fmtT = (s) => EL.util.sig(s * 1000, 3) + ' ms';
        K.chart(g, G.charts.a, {
          x: [t0, t1], y: [-lmax, lmax], ticksX: 4, ticksY: 2, padL: 58,
          fmtX: fmtT, fmtY: (y) => (y === 0 ? '0' : ctx.fmt(y, 'Wb')),
          title: 'FLUX LINKAGE  NΦ', titleColor: T.field,
          series: [{ pts: hist.map((p) => [p[0], p[1]]), color: T.field, width: 2.4 }],
        });
        const em = rng / 1000;
        K.chart(g, G.charts.b, {
          x: [t0, t1], y: [-em, em], ticksX: 4, ticksY: 2, padL: 58,
          fmtX: fmtT, fmtY: (y) => (y === 0 ? '0' : EL.util.sig(y * 1000, 3) + ' mV'),
          title: 'INDUCED VOLTAGE  e = −N ΔΦ/Δt', titleColor: T.analog,
          series: [{ pts: hist.map((p) => [p[0], p[2]]), color: T.analog, width: 2.4 }],
        });
        if (!G.narrow) D.label(g, 'time →', G.charts.b.x + G.charts.b.w - 12, G.charts.b.y + 13, { align: 'right', size: 10.5, color: T.muted });
      }

      function narrate() {
        let n;
        if (pass && pass.t < pass.dur) n = pass.kind === 'out' ? '**Pulling out.** The flux through the coil is now *falling*, so the induced voltage has the **opposite polarity** to a push. The coil’s near end turns into the opposite pole and tries to hold the magnet back.' : '**Moving in.** The flux through the coil is rising, so a voltage is induced: $e = N\\,\\Delta\\Phi/\\Delta t$. Current flows around the coil, turning it into an electromagnet whose near end matches the incoming pole — it pushes back (**Lenz’s law**).';
        else if (dragS) n = 'Move the magnet quickly and the needle swings far; hold it still — even deep inside the coil — and the needle returns to zero. Only a **changing** flux induces a voltage.';
        else if (last.done) n = 'Last movement: **' + (last.kind === 'in' ? 'push in' : last.kind === 'out' ? 'pull out' : 'pass right through') + '** at ' + last.v + ' m/s with ' + last.N + ' turns, ' + last.pole + ' end first. Peak ' + EL.util.sig(peak, 3) + ' mV, needle to the **' + (peakSign > 0 ? 'right' : 'left') + '**. ' + (last.kind === 'in' ? 'The magnet has stopped, so the voltage is back to zero even though the flux through the coil is now at its largest.' : 'The magnet has stopped, so the voltage is back to zero.') + (last.kind === 'through' ? ' Notice the two pulses of opposite sign: in, then out.' : '');
        else n = 'The magnet is at rest outside the coil: no change of flux, no voltage. Press **Push in**, or drag the magnet.';
        if (n !== lastNote) {
          lastNote = n;
          ctx.note(n);
        }
      }

      // ------------------------------------------------------------- pointer drag
      function onMagnet(p) {
        const G = geo();
        return Math.abs(p.x - G.X(x)) < (MAG_LEN / 2) * G.ppc + 6 && Math.abs(p.y - G.axisY) < (MAG_W / 2) * G.ppc + 10;
      }
      c.cv.style.touchAction = 'none';
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        if (!onMagnet(p)) return;
        const G = geo();
        pass = null;
        dragS = { off: p.x - G.X(x), vcm: 0, lastX: x, lastT: performance.now() };
        hist = [];
        tNow = 0;
        peak = 0;
        peakSign = 0;
        last = { kind: 'drag', v: 0, N, pole, done: false };
        record(0, x, 0);
        c.cv.setPointerCapture(e.pointerId);
        if (!loop.running) loop.play();
      });
      c.cv.addEventListener('pointermove', (e) => {
        const p = c.pos(e);
        if (!dragS) {
          c.cv.style.cursor = onMagnet(p) ? 'grab' : 'default';
          return;
        }
        const G = geo();
        dragS.target = K.clamp((p.x - dragS.off - G.x0) / G.ppc, -12, 12);
      });
      const endDrag = () => {
        if (!dragS) return;
        dragS = null;
        eNow = 0;
        last.done = true;
        passes++;
      };
      c.cv.addEventListener('pointerup', endDrag);
      c.cv.addEventListener('pointercancel', endDrag);
      function stepDrag(dt) {
        if (dt <= 0) return;
        const nx = dragS.target == null ? x : dragS.target;
        const vcm = (nx - x) / dt;
        dragS.vcm += (vcm - dragS.vcm) * (1 - Math.exp(-dt / 0.035));
        x = nx;
        eNow = emfAt(x, dragS.vcm);
        if (Math.abs(eNow) * 1000 > peak) {
          peak = Math.abs(eNow) * 1000;
          peakSign = Math.sign(eNow);
        }
        tNow += dt;
        record(tNow, x, eNow);
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) lastTick = performance.now();
        if (pass && dt > 0) stepPass(dt);
        else if (dragS) stepDrag(dt);
        else if (dt > 0) eNow = 0;
        draw(dt);
        ctx.emit(state());
      });
      ctx.playbar(loop, {
        reset: () => {
          pass = null;
          dragS = null;
          x = X_START;
          hist = [];
          tNow = 0;
          eNow = 0;
          peak = 0;
          peakSign = 0;
          last = { kind: '', v: 0, N: 0, pole: '', done: false };
        },
      });
      ctx.button('Push in', () => startPass('in'), 'small primary');
      ctx.button('Pull out', () => startPass('out'), 'small');
      ctx.button('Pass through', () => startPass('through'), 'small');
      const segN = ctx.segmented({ label: 'Turns N', options: NS.map((n) => [n, String(n)]), value: N, onChange: (val) => { N = Number(val); loop.redraw(); } });
      const sV = ctx.slider({ label: 'Speed v', min: 0.1, max: 1, step: 0.1, value: v, fmt: (val) => EL.util.sig(val, 2) + ' m/s', onInput: (val) => { v = Math.round(val * 10) / 10; loop.redraw(); } });
      const segP = ctx.segmented({ label: 'Magnet', options: [['N', 'N end first'], ['S', 'S end first']], value: pole, onChange: (val) => { pole = val; loop.redraw(); } });
      const roE = ctx.readout('Induced voltage e', { color: 'var(--c-analog)' });
      const roPk = ctx.readout('Peak (last movement)', { color: 'var(--c-analog)' });
      const roDir = ctx.readout('Needle went');
      const roLk = ctx.readout('Flux linkage NΦ', { color: 'var(--c-field)' });
      c.onResize(() => (magLines = null));

      function state() {
        return {
          N, v, pole, x, e: eNow * 1000, peak, deflect: peakSign > 0 ? 'right' : peakSign < 0 ? 'left' : '',
          lastKind: last.kind, lastV: last.v, lastN: last.N, lastPole: last.pole, done: !!last.done && !pass, passes,
          moving: !!pass || !!dragS, range: range(),
        };
      }
      return {
        state,
        set(p) {
          if (p.N != null) { N = Number(p.N); segN.set(N); }
          if (p.v != null) { v = Number(p.v); sV.set(v); }
          if (p.pole) { pole = p.pole === 'S' ? 'S' : 'N'; segP.set(pole); }
          if (p.push) startPass(p.push);
          loop.redraw();
        },
      };
    },
  });

  /* ======================================================================
   * ac-generator
   * ==================================================================== */
  EL.sim('ac-generator', {
    title: 'The generator: a loop turning in a magnetic field',
    kind: 'animation',
    category: 'analog',
    subcategory: 'magnetism',
    description: 'A coil turns between two magnet poles. Watch the flux through it rise and fall and the induced voltage trace out a sine wave — then swap the slip rings for a commutator and get pulsating DC.',
    howto:
      '* The loop turns counterclockwise (seen from the front). The blue arrows show how its two long sides move; only the part of that motion **across** the field lines induces a voltage.\n' +
      '* The graph plots the flux through the loop (dashed) and the output voltage against the angle turned. The voltage is greatest where the flux is passing **zero** — where it is changing fastest.\n' +
      '* **Slip rings** keep each end of the loop on its own brush: the output is AC. A **commutator** swaps the connections every half-turn: the output is pulsating DC.\n' +
      '* Peak voltage $V_p = N B A \\omega$ with $A$ = 10 cm × 10 cm. The rotation is shown in slow motion; the readouts use the real speed.',
    defaults: { rpm: 3600, N: 100, B: 0.2, out: 'rings' },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 620 ? Math.max(560, w * 1.45) : Math.min(500, Math.max(420, w * 0.47))) });
      const g = c.g;
      const NS = [1, 10, 50, 100, 200];
      const BS = [0.05, 0.1, 0.2, 0.3, 0.5];
      const AREA = 0.01;
      let rpm = Number(params.rpm);
      let N = Number(params.N);
      let B = Number(params.B);
      let rings = params.out !== 'comm';
      let ang = 0; // display angle θ (0 = loop square to the field, maximum flux)
      let cum = 0; // cumulative angle for the sweep
      let trace = [];
      let flowPh = 0;
      let lastNote = '';

      const omega = () => (TAU * rpm) / 60;
      const Vp = () => N * B * AREA * omega();
      const vOut = (th) => (rings ? Vp() * Math.sin(th) : Vp() * Math.abs(Math.sin(th)));
      const flux = (th) => B * AREA * Math.cos(th);

      function layout() {
        const W = c.W;
        const H = c.H;
        if (W >= 620) {
          const mw = W * 0.56;
          return { wide: true, mach: { x: 4, y: 4, w: mw - 6, h: H - 8 }, end: { x: mw + 2, y: 4, w: W - mw - 6, h: H * 0.42 }, chart: { x: mw + 2, y: H * 0.42 + 8, w: W - mw - 6, h: H * 0.58 - 12 } };
        }
        const mh = H * 0.5;
        return { wide: false, mach: { x: 4, y: 4, w: W - 8, h: mh - 6 }, end: { x: 4, y: mh + 2, w: W - 8, h: H * 0.2 }, chart: { x: 4, y: mh + H * 0.2 + 6, w: W - 8, h: H - mh - H * 0.2 - 10 } };
      }

      function draw(dt) {
        const T = ctx.theme();
        const Lo = layout();
        c.clear();
        const v = vOut(ang);
        const vn = Vp() > 0 ? v / Vp() : 0;
        flowPh += (dt || 0) * 90 * Math.abs(vn);
        // machine
        K.panel(g, Lo.mach.x, Lo.mach.y, Lo.mach.w, Lo.mach.h, { title: rings ? 'AC GENERATOR (ALTERNATOR)' : 'DC GENERATOR (DYNAMO)' });
        const box = { x: Lo.mach.x + 6, y: Lo.mach.y + 18, w: Lo.mach.w - 12, h: Lo.mach.h - 70 };
        const G = K.machineGeo(box, { sliprings: rings });
        const alpha = ang - Math.PI / 2;
        const res = K.machine(g, G, { alpha, I: -vn, phase: flowPh, B: B / 0.5, velocity: true, omegaSign: 1 });
        // load: a lamp between A and B
        const yB = Lo.mach.y + Lo.mach.h - 24;
        const lx = (res.termA[0] + res.termB[0]) / 2;
        const lampR = 11;
        D.wire(g, [res.termA, [res.termA[0], yB], [lx - lampR, yB]]);
        D.wire(g, [[lx + lampR, yB], [res.termB[0], yB], res.termB]);
        // for the multimeter: the output at the real speed, as the readouts give it (A is the lamp's first
        // terminal). Slip rings: AC of Vp/√2 rms. Commutator: a DC average of 2Vp/π plus the rms of the ripple.
        const lampV = rings ? { vac: Vp() / Math.SQRT2 } : { v: (2 * Vp()) / Math.PI, vac: Vp() * Math.sqrt(0.5 - 4 / (Math.PI * Math.PI)) };
        D.lamp(g, lx, yB, lampR, Math.min(1, Math.abs(vn) * K.clamp(Vp() / 30, 0.15, 1)), lampV);
        if (Math.abs(vn) > 0.02) {
          // current leaves terminal A when v > 0 and returns into B
          const dir = v > 0 ? 1 : -1;
          D.flow(g, [res.termA, [res.termA[0], yB], [lx - lampR, yB]], flowPh, { spacing: 18, r: 2.8, dir });
          D.flow(g, [[lx + lampR, yB], [res.termB[0], yB], res.termB], flowPh, { spacing: 18, r: 2.8, dir });
        }
        const sgnA = v > 0.02 * Vp() ? '+' : v < -0.02 * Vp() ? '−' : '';
        if (sgnA) {
          K.tag(g, sgnA, res.termA[0] - 14, yB - 14, { align: 'center', bold: true, size: 15, color: sgnA === '+' ? T.pos : T.neg });
          K.tag(g, sgnA === '+' ? '−' : '+', res.termB[0] + 14, yB - 14, { align: 'center', bold: true, size: 15, color: sgnA === '+' ? T.neg : T.pos });
        }
        K.tag(g, 'v = ' + ctx.fmt(v, 'V'), lx, yB + 18, { align: 'center', size: 11.5, bold: true, mono: true, color: T.analog });
        K.tag(g, rings ? 'slip rings' : 'commutator', G.P(0, -G.rc - 6, rings ? G.zs2 : G.zc1)[0] - 36, G.P(0, 0, rings ? G.zs2 : G.zc1)[1] + G.rc + 30, { size: 10.5, color: T.muted });
        // end view
        K.panel(g, Lo.end.x, Lo.end.y, Lo.end.w, Lo.end.h, { title: 'SEEN END-ON' });
        const er = Math.min(Lo.end.h * 0.36, Lo.end.w * 0.2);
        const ex = Lo.end.x + Lo.end.w * 0.36;
        const ey = Lo.end.y + Lo.end.h * 0.55;
        K.endView(g, ex, ey, er, { alpha, i1z: Math.abs(vn) > 0.03 ? -Math.sign(Math.cos(alpha)) : 0, velocity: true, omegaSign: 1, neutral: true });
        const tx = ex + er + 26;
        const deg = Math.round((((ang * 180) / Math.PI) % 360 + 360) % 360);
        D.label(g, 'θ = ' + deg + '°', tx, ey - 22, { size: 12, bold: true, mono: true, color: T.ink });
        D.label(g, 'NΦ = ' + ctx.fmt(N * flux(ang), 'Wb') + '-turns', tx, ey, { size: 11, mono: true, color: T.field });
        D.label(g, 'v = ' + ctx.fmt(v, 'V'), tx, ey + 20, { size: 11, mono: true, color: T.analog });
        drawChart(T, Lo.chart);
        roV.set(ctx.fmt(v, 'V'));
        roVp.set(ctx.fmt(Vp(), 'V'));
        roF.firstChild.textContent = rings ? 'Frequency' : 'Frequency in the loop';
        roF.set(ctx.fmt(rpm / 60, 'Hz'));
        roVr.firstChild.textContent = rings ? 'rms value' : 'Average (DC) value';
        roVr.set(rings ? ctx.fmt(Vp() / Math.SQRT2, 'V') : ctx.fmt((2 * Vp()) / Math.PI, 'V'));
        narrate(deg);
      }

      function drawChart(T, r) {
        const vmax = Math.max(1e-6, EL.acKit ? EL.acKit.niceCeil(Vp() * 1.05) : Vp() * 1.1);
        const off = Math.floor(cum / (2 * TAU)) * 2 * TAU;
        const full = [];
        const fl = [];
        for (let k = 0; k <= 240; k++) {
          const th = (k / 240) * 2 * TAU;
          full.push([th, vOut(th)]);
          fl.push([th, (flux(th) / (B * AREA)) * vmax * 0.9]);
        }
        const tr = trace.filter((p) => p[0] >= off).map((p) => [p[0] - off, p[1]]);
        const map = K.chart(g, r, {
          x: [0, 2 * TAU], y: [-vmax, vmax], ticksX: 4, ticksY: 2, padL: 52,
          fmtX: (x) => Math.round((x * 180) / Math.PI) + '°', fmtY: (y) => (y === 0 ? '0' : ctx.fmt(y, 'V')),
          title: 'OUTPUT AGAINST ANGLE',
          series: [
            { pts: fl, color: K.alpha(T.field, 0.8), width: 1.6, dash: [5, 4] },
            { pts: full, color: K.alpha(T.analog, 0.25), width: 2 },
            { pts: tr, color: T.analog, width: 2.8 },
          ],
        });
        const cx = map.X(cum - off);
        K.dashed(g, cx, map.area.y, cx, map.area.y + map.area.h, K.alpha(T.muted, 0.7), [3, 3]);
        D.dot(g, cx, map.Y(vOut(ang)), 5, T.analog);
        const lx = r.x + r.w - 12;
        D.label(g, 'v', lx, r.y + 13, { align: 'right', size: 11, bold: true, color: T.analog });
        D.label(g, 'flux Φ (scaled) ·', lx - 12, r.y + 13, { align: 'right', size: 11, bold: true, color: T.field });
      }

      function narrate(deg) {
        const sec = Math.round(deg / 45) % 8;
        const notes = [
          '**θ ≈ 0°: maximum flux, zero voltage.** The loop faces the poles squarely, so the most flux passes through it — but its sides are moving *along* the field lines, so for an instant the flux is not changing.',
          '**Rising.** The sides start to cut across the field and the flux through the loop starts to fall: the voltage grows.',
          '**θ ≈ 90°: zero flux, maximum voltage.** The loop is edge-on to the field, so no flux passes through it — yet the flux is changing fastest here, because the sides cut straight across the lines.',
          '**Falling.** The cutting becomes slanted again, so the voltage shrinks toward zero at 180°.',
          rings ? '**θ ≈ 180°.** Maximum flux again, but through the loop from the other side. From here each side crosses the field the *other way*, so the voltage reverses.' : '**θ ≈ 180°: the commutator swaps the connections** just as the voltage in the loop reverses, so the output never goes negative.',
          rings ? '**Negative half-cycle.** Same shape, opposite polarity: the current in the lamp runs the other way.' : '**Second half-turn.** Inside the loop the voltage is negative, but the commutator has turned it around: the output is a second positive hump.',
          rings ? '**θ ≈ 270°: negative peak.** Each side cuts the field at right angles again, in the reverse direction.' : '**θ ≈ 270°: another positive peak.** The output is DC — always one polarity — but it pulses twice per turn.',
          rings
            ? '**One turn = one cycle.** With two poles the output frequency is the number of turns per second: ' + rpm + ' rpm gives ' + EL.util.sig(rpm / 60, 3) + ' Hz.'
            : '**One turn = two humps.** The voltage inside the loop has gone through one cycle (' + EL.util.sig(rpm / 60, 3) + ' Hz at ' + rpm + ' rpm), but the commutator has turned the negative half over, so the output pulses twice per turn: ' + EL.util.sig(rpm / 30, 3) + ' pulses a second.',
        ];
        const n = rpm === 0 ? 'The loop is not turning, so the flux through it is not changing and **no voltage is induced**, however strong the magnet. Raise the speed.' : notes[sec];
        if (n !== lastNote) {
          lastNote = n;
          ctx.note(n);
        }
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          const visRate = TAU * 0.3 * (rpm / 3000);
          const d = visRate * dt;
          const n = Math.max(1, Math.ceil(d / 0.03));
          for (let k = 0; k < n; k++) {
            ang += d / n;
            cum += d / n;
            trace.push([cum, vOut(ang)]);
          }
          const lim = cum - 2 * TAU - 0.1;
          while (trace.length && trace[0][0] < lim) trace.shift();
        }
        draw(dt);
        ctx.emit(state());
      });
      ctx.playbar(loop, {
        reset: () => {
          ang = 0;
          cum = 0;
          trace = [];
        },
      });
      const sR = ctx.slider({ label: 'Speed', min: 0, max: 3600, step: 60, value: rpm, fmt: (v) => v + ' rpm', onInput: (v) => { rpm = v; trace = trace.slice(-1); loop.redraw(); } });
      const sN = ctx.slider({ label: 'Turns N', min: 0, max: NS.length - 1, step: 1, value: Math.max(0, NS.indexOf(N)), fmt: (k) => String(NS[k]), onInput: (k) => { N = NS[k]; trace = []; loop.redraw(); } });
      const sB = ctx.slider({ label: 'Flux density B', min: 0, max: BS.length - 1, step: 1, value: Math.max(0, BS.indexOf(B)), fmt: (k) => BS[k] + ' T', onInput: (k) => { B = BS[k]; trace = []; loop.redraw(); } });
      const segO = ctx.segmented({ label: 'Connections', options: [['rings', 'Slip rings (AC)'], ['comm', 'Commutator (DC)']], value: rings ? 'rings' : 'comm', onChange: (v) => { rings = v === 'rings'; trace = []; loop.redraw(); } });
      const roV = ctx.readout('Output v', { color: 'var(--c-analog)' });
      const roVp = ctx.readout('Peak Vp = NBAω');
      const roF = ctx.readout('Frequency');
      const roVr = ctx.readout('rms value');

      function state() {
        return { rpm, f: rpm / 60, N, B, area: AREA, Vp: Vp(), v: vOut(ang), theta: ang, out: rings ? 'rings' : 'comm' };
      }
      return {
        state,
        set(p) {
          if (p.rpm != null) { rpm = Number(p.rpm); sR.set(rpm); }
          if (p.N != null) { N = Number(p.N); sN.set(Math.max(0, NS.indexOf(N))); }
          if (p.B != null) { B = Number(p.B); sB.set(Math.max(0, BS.indexOf(B))); }
          if (p.out) { rings = p.out !== 'comm'; segO.set(rings ? 'rings' : 'comm'); }
          trace = [];
          loop.redraw();
        },
      };
    },
  });
})();
