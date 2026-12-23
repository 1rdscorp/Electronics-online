/* Magnetism & Electromagnetism — machines:
 *   relay-inside   an attracted-armature relay: coil, spring, armature and contacts, with pull-in / drop-out
 *                  thresholds, the coil's inductance and the switch-off spike with and without a flyback diode
 *   dc-motor       a single loop with a commutator (or slip rings) on a DC supply: force on the conductors,
 *                  torque around a turn, back-emf, speed and current under load
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.magKit;
  const TAU = Math.PI * 2;

  /** A lamp with a colored glow (the built-in lamp glows yellow). */
  function tintLamp(g, x, y, r, on, col, T) {
    g.save();
    if (on > 0.02) {
      const gr = g.createRadialGradient(x, y, r * 0.3, x, y, r * 3.2);
      gr.addColorStop(0, K.alpha(col, 0.55 * on));
      gr.addColorStop(1, K.alpha(col, 0));
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r * 3.2, 0, TAU);
      g.fill();
    }
    g.fillStyle = on > 0.02 ? K.mix(col, '#ffffff', 0.35) : T.panel;
    g.strokeStyle = on > 0.02 ? col : T.wire;
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.stroke();
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x - r * 0.7, y - r * 0.7);
    g.lineTo(x + r * 0.7, y + r * 0.7);
    g.moveTo(x + r * 0.7, y - r * 0.7);
    g.lineTo(x - r * 0.7, y + r * 0.7);
    g.stroke();
    g.restore();
  }

  /** A short zig-zag spark between two points. */
  function spark(g, x1, y1, x2, y2, k, T) {
    g.save();
    g.strokeStyle = K.alpha(T.warn, 0.5 + 0.5 * k);
    g.lineWidth = 2;
    g.beginPath();
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const x = x1 + (x2 - x1) * f + (i % 2 ? 4 : -4) * (i > 0 && i < n ? 1 : 0);
      const y = y1 + (y2 - y1) * f + (i % 2 ? -3 : 3) * (i > 0 && i < n ? 1 : 0);
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
    g.restore();
  }

  /* ======================================================================
   * relay-inside
   * Coil 400 Ω and 0.8 H (τ = 2 ms). Pull-in at 21 mA (8.4 V), drop-out at 6 mA (2.4 V).
   * Time runs 250× slower than real time so the millisecond events can be watched.
   * ==================================================================== */
  const R_COIL = 400;
  const L_COIL = 0.8;
  const I_PULL = 0.021;
  const I_DROP = 0.006;
  const R_ARC = 20000; // what the collapsing field "sees" with no diode: stray capacitance and the arc
  const V_DIODE = 0.7;
  const SLOW = 250;
  const A_REL = -0.12; // armature angle released (rad, negative = far end up)
  const T_PULL = 0.003; // s to travel when pulling in
  const T_DROP = 0.004; // s to travel when dropping out
  const WIN = 0.03; // chart window (s of real time)

  EL.sim('relay-inside', {
    title: 'Inside a relay',
    kind: 'animation',
    category: 'analog',
    subcategory: 'magnetism',
    description: 'A coil, an iron core, a spring-loaded armature and a set of changeover contacts. Find the pull-in and drop-out voltages, and see what the coil does to the switch when the current is cut — with and without a flyback diode.',
    howto:
      '* **S1** switches the coil. When the coil current is large enough, the core pulls the armature down: the common contact (COM) leaves **NC** (red lamp) and touches **NO** (green lamp).\n' +
      '* Raise the coil supply **$V_s$** slowly with S1 closed to find the **pull-in** voltage, then lower it to find the **drop-out** voltage — they are not the same.\n' +
      '* Open S1 and watch the voltage across it. Then switch the **flyback diode** off and open S1 again.\n' +
      '* Time is slowed 250×: one second on screen is 4 ms of real time.',
    defaults: { V: 12, closed: true, diode: true },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 620 ? Math.round(((w - 8) / 405) * 312 + 290) : Math.round(K.clamp(w * 0.34, 400, 470))) });
      const g = c.g;
      let Vs = Number(params.V);
      let closed = params.closed !== false && params.closed !== 'false';
      let diode = params.diode !== false && params.diode !== 'false';
      let i = closed ? Vs / R_COIL : 0; // coil current (A)
      let pulled = i >= I_PULL;
      let a = pulled ? 0 : A_REL; // armature angle
      let tNow = 0;
      let hist = []; // [t, i, vS1]
      let events = []; // [t, text]
      let spike = 0; // largest voltage across S1 since it last opened
      let vS1 = 0;
      let flowPh = 0;
      let fluxPh = 0;
      let lastNote = '';

      const contact = () => (a <= A_REL + 0.006 ? 'NC' : a >= -0.006 ? 'NO' : 'none');

      function coilV() {
        // voltage across the coil, top (A) minus bottom (B)
        if (closed) return Vs;
        if (i <= 1e-7) return 0;
        if (diode) return -(V_DIODE * Math.min(1, i / 5e-4) + 0);
        return -i * R_ARC;
      }

      function step(dt) {
        // dt in real seconds; sub-steps keep the fast no-diode collapse stable
        const n = Math.max(1, Math.ceil(dt / 2e-6));
        const h = dt / n;
        let vMax = 0;
        for (let k = 0; k < n; k++) {
          let di;
          if (closed) di = (Vs - i * R_COIL) / L_COIL;
          else if (diode) di = (-V_DIODE * Math.min(1, i / 5e-4) - i * R_COIL) / L_COIL;
          else di = (-i * (R_COIL + R_ARC)) / L_COIL;
          // the no-diode collapse is stiff: integrate it exactly
          if (!closed && !diode) i *= Math.exp((-(R_COIL + R_ARC) / L_COIL) * h);
          else i += di * h;
          if (i < 1e-9) i = 0;
          const vs = closed ? 0 : Vs - coilV();
          if (vs > vMax) vMax = vs;
          // armature: latches with hysteresis
          if (!pulled && i >= I_PULL) {
            pulled = true;
          } else if (pulled && i <= I_DROP) {
            pulled = false;
          }
          const before = contact();
          if (pulled && a < 0) a = Math.min(0, a + (-A_REL / T_PULL) * h);
          if (!pulled && a > A_REL) a = Math.max(A_REL, a - (-A_REL / T_DROP) * h);
          const after = contact();
          if (after !== before && after !== 'none') events.push([tNow + h * k, after === 'NO' ? 'NO closes' : 'NC closes']);
        }
        tNow += dt;
        vS1 = closed ? 0 : Math.max(0, Vs - coilV());
        if (!closed) spike = Math.max(spike, vMax);
        hist.push([tNow, i, closed ? 0 : vMax]);
        while (hist.length && hist[0][0] < tNow - WIN - 0.002) hist.shift();
        while (events.length && events[0][0] < tNow - WIN) events.shift();
      }

      // ---- geometry: a 405 × 312 frame of units, scaled to fit
      function layout() {
        const W = c.W;
        const H = c.H;
        if (W >= 620) {
          const fw = W * 0.55;
          const s = Math.min((fw - 12) / 405, (H - 30) / 312);
          return {
            wide: true, s, ox: 8 + (fw - 12 - 405 * s) / 2 + 5 * s, oy: 22 + 5 * s,
            ch1: { x: fw + 4, y: 4, w: W - fw - 8, h: (H - 12) / 2 },
            ch2: { x: fw + 4, y: (H - 12) / 2 + 8, w: W - fw - 8, h: (H - 12) / 2 },
          };
        }
        const s = (W - 8) / 405;
        const fh = 312 * s + 22;
        const chh = (H - fh - 14) / 2;
        return {
          wide: false, s, ox: 4 + 5 * s, oy: 22 + 5 * s,
          ch1: { x: 4, y: fh + 2, w: W - 8, h: chh },
          ch2: { x: 4, y: fh + chh + 8, w: W - 8, h: chh },
        };
      }

      function draw(dt) {
        const T = ctx.theme();
        const Lo = layout();
        const s = Lo.s;
        const X = (x) => Lo.ox + x * s;
        const Y = (y) => Lo.oy + y * s;
        const P = (x, y) => [X(x), Y(y)];
        c.clear();
        const fs = (n) => Math.max(10, n * Math.min(1.15, s));
        flowPh += (dt || 0) * 40;
        fluxPh += (dt || 0) * 30 * Math.min(1, i / 0.03);
        D.label(g, 'slow motion ×' + SLOW + ' · 1 s on screen = ' + 1000 / SLOW + ' ms', 10, 12, { size: 10.5, color: T.muted });

        // armature transform: hinge at (7, 65)
        const HX = 7;
        const HY = 65;
        const rot = (d, off) => {
          // point at distance d along the armature, offset 'off' perpendicular (positive = below)
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          return [HX + d * ca - off * sa, HY + d * sa + off * ca];
        };
        const iron = T.dark ? '#7d8595' : '#8a909c';
        const ironEdge = K.alpha(T.ink, 0.45);
        const rect = (x0, y0, x1, y1, fill) => {
          g.save();
          g.fillStyle = fill;
          g.strokeStyle = ironEdge;
          g.lineWidth = 1;
          g.fillRect(X(x0), Y(y0), (x1 - x0) * s, (y1 - y0) * s);
          g.strokeRect(X(x0), Y(y0), (x1 - x0) * s, (y1 - y0) * s);
          g.restore();
        };

        // ---- magnetic circuit: yoke, core
        rect(0, 70, 14, 184, iron);
        rect(0, 170, 90, 184, iron);
        rect(58, 70, 88, 170, iron);

        // ---- coil (copper winding around the core)
        g.save();
        D.roundRect(g, X(40), Y(80), 66 * s, 84 * s, 4 * s);
        g.fillStyle = K.mix(T.copper, T.simBg, 0.12);
        g.fill();
        g.strokeStyle = K.mix(T.copper, '#000000', 0.3);
        g.lineWidth = 1;
        g.stroke();
        g.strokeStyle = K.alpha(K.mix(T.copper, '#000000', 0.35), 0.6);
        for (let y = 85; y < 162; y += 5) {
          g.beginPath();
          g.moveTo(X(41), Y(y));
          g.lineTo(X(105), Y(y + 1.5));
          g.stroke();
        }
        g.restore();
        K.tag(g, 'coil', X(73), Y(150), { align: 'center', size: fs(11), bold: true, color: T.ink });

        // ---- flux path in the iron (when there is current)
        const fk = Math.min(1, i / 0.03);
        if (fk > 0.03) {
          const path = [P(73, 160), P(73, 72), P(...rot(73, 0)), P(...rot(12, 0)), P(7, 80), P(7, 177), P(73, 177), P(73, 160)];
          g.save();
          g.strokeStyle = K.alpha(T.field, 0.25 + 0.6 * fk);
          g.lineWidth = 2;
          g.setLineDash([6, 5]);
          g.lineDashOffset = -fluxPh;
          g.beginPath();
          path.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
          g.stroke();
          g.restore();
          K.arrowAlong(g, [P(73, 150), P(73, 100)], 0.5, K.alpha(T.field, 0.4 + 0.6 * fk), 8);
          K.arrowAlong(g, [P(7, 100), P(7, 160)], 0.5, K.alpha(T.field, 0.4 + 0.6 * fk), 8);
          if (Lo.wide || s > 0.8) K.tag(g, 'flux', X(30), Y(140), { align: 'center', size: fs(10), color: T.field });
        }

        // ---- spring from the armature up to a fixed bracket
        const sp0 = rot(122, -5);
        const sp1 = [127, 10];
        g.save();
        g.fillStyle = K.alpha(T.muted, 0.6);
        g.fillRect(X(110), Y(3), 34 * s, 6 * s);
        g.strokeStyle = T.muted;
        g.lineWidth = 1.6;
        g.beginPath();
        const nz = 9;
        for (let k = 0; k <= nz; k++) {
          const f = k / nz;
          const x = sp0[0] + (sp1[0] - sp0[0]) * f + (k > 0 && k < nz ? (k % 2 ? 5 : -5) : 0);
          const y = sp0[1] + (sp1[1] - sp0[1]) * f;
          k ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y));
        }
        g.stroke();
        g.restore();
        D.label(g, 'spring', X(146), Y(22), { size: fs(10.5), color: T.muted });

        // ---- armature (iron bar), pusher, blade and moving contact
        const arm = [rot(0, -5), rot(168, -5), rot(168, 5), rot(0, 5)];
        g.save();
        g.fillStyle = iron;
        g.strokeStyle = ironEdge;
        g.beginPath();
        arm.forEach((p, k) => (k ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))));
        g.closePath();
        g.fill();
        g.stroke();
        const pu = [rot(168, -4), rot(182, -4), rot(182, 4), rot(168, 4)];
        g.fillStyle = T.dark ? '#d8c9a3' : '#efe2bd';
        g.beginPath();
        pu.forEach((p, k) => (k ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))));
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();
        const bl0 = rot(182, 0);
        const bl1 = rot(225, 0);
        K.poly(g, [P(bl0[0], bl0[1]), P(bl1[0], bl1[1])], T.metal, Math.max(2.5, 3 * s));
        // hinge
        D.dot(g, X(HX), Y(HY), Math.max(3, 4.5 * s), T.ink);
        D.dot(g, X(HX), Y(HY), Math.max(1.5, 2 * s), T.simBg);
        D.label(g, 'armature', X(44), Y(46), { align: 'center', size: fs(10.5), color: T.muted });
        D.label(g, 'iron core', X(73), Y(196), { align: 'center', size: fs(10.5), color: T.muted });

        // fixed contacts
        const ct = contact();
        const mc = P(bl1[0], bl1[1]);
        const nc = P(231, 30);
        const no = P(232, 73);
        const cr = Math.max(3, 3.6 * s);
        K.poly(g, [nc, P(262, 30)], T.metal, Math.max(2.5, 3 * s));
        K.poly(g, [no, P(262, 73)], T.metal, Math.max(2.5, 3 * s));
        D.dot(g, nc[0], nc[1] + cr * 0.4, cr, ct === 'NC' ? T.good : '#c0a060');
        D.dot(g, no[0], no[1] - cr * 0.4, cr, ct === 'NO' ? T.good : '#c0a060');
        D.dot(g, mc[0], mc[1], cr, ct !== 'none' ? T.good : '#c0a060');
        D.label(g, 'NC', X(248), Y(18), { align: 'center', size: fs(11), bold: true, color: T.ink });
        D.label(g, 'NO', X(248), Y(86), { align: 'center', size: fs(11), bold: true, color: T.ink });
        // COM pigtail to its terminal
        const pg = rot(196, 0);
        const comT = P(205, 150);
        g.save();
        g.strokeStyle = T.wire;
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(X(pg[0]), Y(pg[1]));
        g.bezierCurveTo(X(pg[0] + 30), Y(pg[1] + 30), X(225), Y(120), comT[0], comT[1]);
        g.stroke();
        g.restore();
        D.dot(g, comT[0], comT[1], 4, T.wire);
        D.label(g, 'COM', comT[0] - 8, comT[1], { align: 'right', size: fs(11), bold: true, color: T.ink });

        // ---- load circuit: 24 V, red lamp on NC, green lamp on NO
        const lampR = Math.max(8, 10 * s);
        const ncOn = ct === 'NC';
        const noOn = ct === 'NO';
        // potentials for the multimeter, above the 24 V battery's negative side (the lamps and contacts are
        // drawn here: a lamp gets the 24 V while its contact is closed). The coil circuit is a separate
        // circuit, so it is given no potentials: its parts carry their own values.
        D.wire(g, [P(262, 30), [X(285) - lampR, Y(30)]], { v: ncOn ? 24 : 0 });
        D.wire(g, [[X(285) + lampR, Y(30)], P(340, 30), P(340, 190), P(290, 190)], { v: 0 });
        D.wire(g, [P(262, 73), [X(285) - lampR, Y(73)]], { v: noOn ? 24 : 0 });
        D.wire(g, [[X(285) + lampR, Y(73)], P(340, 73)], { v: 0 });
        D.dot(g, X(340), Y(73), 3, T.wire);
        D.battery(g, X(240), Y(190), X(290), Y(190), { volts: 24 });
        D.wire(g, [comT, P(205, 190), P(240, 190)], { v: 24 });
        D.label(g, '24 V', X(265), Y(208), { align: 'center', size: fs(11), bold: true, color: T.ink });
        tintLamp(g, X(285), Y(30), lampR, ncOn ? 1 : 0, T.bad, T);
        tintLamp(g, X(285), Y(73), lampR, noOn ? 1 : 0, T.good, T);
        if (ncOn || noOn) {
          const yy = ncOn ? 30 : 73;
          const opt = { spacing: 18, r: 2.6, dir: 1 };
          D.flow(g, [P(240, 190), P(205, 190), comT], flowPh, opt);
          D.flow(g, [P(yy === 30 ? 262 : 262, yy), [X(285) - lampR, Y(yy)]], flowPh, opt);
          D.flow(g, [[X(285) + lampR, Y(yy)], P(340, yy), P(340, 190), P(290, 190)], flowPh, opt);
        }

        // ---- control circuit: V_s, S1, flyback diode, coil leads
        D.wire(g, [P(106, 100), P(140, 100), P(140, 230), P(190, 230)]);
        D.wire(g, [P(98, 164), P(98, 285), P(290, 285)]);
        D.wire(g, [P(240, 230), P(290, 230)]);
        // coil circuit: the coil current i runs from V_s+ through S1 into the coil's top lead; the coil's
        // top lead sits coilV() above its bottom lead (V_s−)
        const vC = coilV();
        // the coil itself (drawn above as a winding), for the multimeter: top lead to bottom lead
        D.meterPart(g, 'inductor', ...P(106, 100), ...P(98, 164), { v: vC, i, ohms: R_COIL });
        // iClosed: an ammeter across the open S1 completes the coil circuit; it settles at V_s / R_coil
        D.switch(g, X(190), Y(230), X(240), Y(230), Object.assign({ toggle: () => segS.pick(closed ? 'open' : 'closed') }, closed ? { closed, len: 50 * s, i: -i } : { closed, len: 50 * s, v: vC - Vs, iClosed: -Vs / R_COIL }));
        D.battery(g, X(290), Y(230), X(290), Y(285), { volts: Vs, i: closed ? -i : 0 });
        D.label(g, 'S1', X(215), Y(212), { align: 'center', size: fs(11.5), bold: true, color: T.ink });
        D.label(g, 'V_s = ' + EL.util.sig(Vs, 3) + ' V', X(304), Y(258), { size: fs(11.5), bold: true, color: T.ink });
        if (diode) {
          D.dot(g, X(165), Y(230), 3, T.wire);
          D.dot(g, X(165), Y(285), 3, T.wire);
          const on = !closed && i > 1e-4;
          D.diode(g, X(165), Y(285), X(165), Y(230), { on, len: 26 * Math.min(1, s), v: -vC, i: closed ? 0 : i });
          D.label(g, 'D1', X(178), Y(257), { size: fs(11), bold: true, color: T.ink });
        } else {
          D.label(g, 'no diode', X(165), Y(257), { align: 'center', size: fs(10.5), color: T.muted });
        }
        if (!closed && vS1 > 40) spark(g, X(194), Y(229), X(236), Y(229), Math.min(1, vS1 / 300), T);
        if (i > 2e-4) {
          const opt = { spacing: 18, r: 2.6, dir: 1 };
          if (closed) {
            D.flow(g, [P(290, 230), P(140, 230), P(140, 100), P(106, 100)], flowPh, opt);
            D.flow(g, [P(98, 164), P(98, 285), P(290, 285)], flowPh, opt);
          } else if (diode) {
            D.flow(g, [P(98, 164), P(98, 285), P(165, 285)], flowPh, opt);
            D.flow(g, [P(165, 230), P(140, 230), P(140, 100), P(106, 100)], flowPh, opt);
          }
        }
        // coil voltage and current tags
        K.tag(g, 'coil: ' + ctx.fmt(i, 'A'), X(45), Y(216), { align: 'center', size: fs(10.5), mono: true, color: T.analog });
        if (!closed) K.tag(g, 'across S1: ' + ctx.fmt(vS1, 'V'), X(215), Y(299), { align: 'center', size: fs(10.5), bold: true, mono: true, color: vS1 > 40 ? T.bad : T.muted });

        drawCharts(T, Lo);
        roI.set(ctx.fmt(i, 'A'));
        roC.set(ct === 'NO' ? 'COM–NO' : ct === 'NC' ? 'COM–NC' : 'moving');
        roVc.set(ctx.fmt(coilV(), 'V'));
        roSp.set(closed && spike === 0 ? '—' : ctx.fmt(spike, 'V'));
        narrate();
      }

      function drawCharts(T, Lo) {
        const t0 = tNow - WIN;
        const toX = (t) => (t - tNow) * 1000;
        const pi = hist.map((p) => [toX(p[0]), p[1] * 1000]);
        const map1 = K.chart(g, Lo.ch1, {
          x: [-WIN * 1000, 0], y: [0, 40], ticksX: 3, ticksY: 2, padL: 46,
          fmtX: (x) => (Math.abs(x) < 0.5 ? 'now' : Math.round(x) + ' ms'), fmtY: (y) => Math.round(y) + ' mA',
          title: 'COIL CURRENT', titleColor: T.analog,
          series: [{ pts: pi, color: T.analog, width: 2.4 }],
        });
        const A1 = map1.area;
        [[I_PULL, 'pull-in'], [I_DROP, 'drop-out']].forEach(([iv, lab]) => {
          const y = map1.Y(iv * 1000);
          K.dashed(g, A1.x, y, A1.x + A1.w, y, K.alpha(T.muted, 0.8), [4, 4]);
          K.tag(g, lab + ' ' + Math.round(iv * 1000) + ' mA', A1.x + 4, y - 8, { size: 10, color: T.muted });
        });
        events.forEach(([t, txt]) => {
          if (t < t0) return;
          const x = map1.X(toX(t));
          K.dashed(g, x, A1.y, x, A1.y + A1.h, K.alpha(T.good, 0.8), [2, 3]);
          K.tag(g, txt, Math.min(x + 3, A1.x + A1.w - 60), A1.y + 9, { size: 10, bold: true, color: T.good });
        });
        let vmax = 20;
        hist.forEach((p) => (vmax = Math.max(vmax, p[2])));
        vmax = EL.acKit ? EL.acKit.niceCeil(vmax * 1.05) : vmax * 1.1;
        const pv = hist.map((p) => [toX(p[0]), p[2]]);
        K.chart(g, Lo.ch2, {
          x: [-WIN * 1000, 0], y: [0, vmax], ticksX: 3, ticksY: 2, padL: 46,
          fmtX: (x) => (Math.abs(x) < 0.5 ? 'now' : Math.round(x) + ' ms'), fmtY: (y) => (y === 0 ? '0' : ctx.fmt(y, 'V')),
          title: 'VOLTAGE ACROSS S1', titleColor: T.bad,
          series: [{ pts: pv, color: T.bad, width: 2.2 }],
        });
      }

      function narrate() {
        let n;
        const ct = contact();
        if (!closed && i > 2e-4 && !diode) n = '**No flyback diode.** The coil current cannot stop instantly, so the collapsing field drives the voltage up until something conducts — here about **' + ctx.fmt(spike, 'V') + '** across S1, enough to spark across switch contacts or destroy a transistor.';
        else if (!closed && i > 2e-4) n = '**S1 has opened.** The coil current cannot stop instantly; the **flyback diode** gives it a path around the coil, so it dies away over a few milliseconds and S1 sees only about $V_s$ + 0.7 V. The armature lets go a little later than it would without the diode.';
        else if (!closed && spike > 40) n = 'That spike — **' + ctx.fmt(spike, 'V') + '** from a ' + EL.util.sig(Vs, 3) + ' V supply — is the coil’s inductive kick. Switch the flyback diode back on and repeat.';
        else if (!closed) n = '**S1 open:** no coil current, so the spring holds the armature up. COM rests on **NC** and the red lamp is lit.';
        else if (ct === 'NO' && Math.abs(i - Vs / R_COIL) < 2e-4) {
          n = Vs / R_COIL < I_PULL
            ? '**Still held in at ' + EL.util.sig(Vs, 3) + ' V**, below the 8.4 V pull-in voltage: with the armature closed the magnetic path has hardly any air gap, so far less current holds it. Keep lowering — it drops out at 2.4 V.'
            : '**Energized.** The core pulls the armature down against the spring: COM leaves NC and touches **NO** — the green lamp lights. The coil draws ' + ctx.fmt(Vs / R_COIL, 'A') + ' from ' + EL.util.sig(Vs, 3) + ' V (400 Ω).';
        } else if (ct !== 'NO' && Math.abs(i - Vs / R_COIL) < 2e-4) {
          n = Vs === 0 ? '$V_s$ is zero. Raise it slowly and watch the coil current.' : '**Not enough pull.** ' + ctx.fmt(Vs / R_COIL, 'A') + ' is below the 21 mA pull-in current, so the spring wins and COM stays on NC. This relay needs about **8.4 V** to operate.';
        } else if (i > Vs / R_COIL) n = '**The current is falling.** The coil’s inductance keeps it flowing, so it takes a few milliseconds to settle (τ = L/R = 2 ms). ' + (pulled ? 'The armature stays in until the current drops below 6 mA.' : 'The armature has let go.');
        else n = '**The current is building up.** The coil’s inductance makes it rise over a few milliseconds (τ = L/R = 2 ms). The armature moves when the current passes 21 mA.';
        if (n !== lastNote) {
          lastNote = n;
          ctx.note(n);
        }
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) step(Math.min(dt, 0.1) / SLOW);
        draw(dt);
        ctx.emit(state());
      });
      ctx.playbar(loop, {
        reset: () => {
          i = closed ? Vs / R_COIL : 0;
          pulled = i >= I_PULL;
          a = pulled ? 0 : A_REL;
          hist = [];
          events = [];
          spike = 0;
        },
      });
      const segS = ctx.segmented({ label: 'Switch S1', options: [['open', 'Open'], ['closed', 'Closed']], value: closed ? 'closed' : 'open', onChange: (v) => setClosed(v === 'closed') });
      const sV = ctx.slider({ label: 'Coil supply $V_s$', min: 0, max: 15, step: 0.1, value: Vs, fmt: (v) => EL.util.sig(v, 3) + ' V', onInput: (v) => { Vs = Math.round(v * 10) / 10; loop.redraw(); } });
      const tgD = ctx.toggle({ label: 'Flyback diode', value: diode, onChange: (v) => { diode = v; loop.redraw(); } });
      const roI = ctx.readout('Coil current', { color: 'var(--c-analog)' });
      const roVc = ctx.readout('Coil voltage');
      const roC = ctx.readout('Contacts', { color: 'var(--c-good)' });
      const roSp = ctx.readout('Switch-off peak across S1', { color: 'var(--c-bad)' });

      function setClosed(v) {
        if (v === closed) return;
        closed = v;
        if (!closed) spike = 0;
        if (!loop.running) loop.play();
        loop.redraw();
      }

      function state() {
        const ct = contact();
        return {
          V: Vs, closed, diode, i: i * 1000, pulled, contact: ct, spike, vS1,
          pullInV: I_PULL * R_COIL, dropOutV: I_DROP * R_COIL, iPull: I_PULL * 1000, iDrop: I_DROP * 1000, R: R_COIL,
          settled: Math.abs(i - (closed ? Vs / R_COIL : 0)) < 1e-4 && ct !== 'none',
        };
      }
      return {
        state,
        set(p) {
          if (p.V != null) { Vs = Number(p.V); sV.set(Vs); }
          if (p.diode != null) { diode = !!p.diode; tgD.input.checked = diode; }
          if (p.closed != null) { segS.set(p.closed ? 'closed' : 'open'); setClosed(!!p.closed); }
          loop.redraw();
        },
      };
    },
  });

  /* ======================================================================
   * dc-motor
   * One loop, k = 2NBLr = 0.05 V·s/rad, armature resistance 2 Ω, inductance 4 mH.
   * τ = k·c(α)·I and back-emf E = k·c(α)·ω, with c = |cos α| (commutator) or cos α (slip rings).
   * Shown 40× slower than real time.
   * ==================================================================== */
  const KM = 0.05;
  const RM = 2;
  const LM = 0.004;
  const JM = 5e-5;
  const BM = 2e-6;
  const TF = 0.003; // bearing friction (N·m)
  const SLOWM = 40;
  const WINM = 0.4; // s of real time in the time charts

  EL.sim('dc-motor', {
    title: 'The DC motor: force, torque and back-emf',
    kind: 'animation',
    category: 'analog',
    subcategory: 'magnetism',
    description: 'A loop carrying current between two magnet poles feels a force on each side. Watch the commutator keep it turning one way, see the back-emf rise with speed and cut the current, and load the motor until it stalls.',
    howto:
      '* Orange arrows are the forces on the two long sides (F = BIL). They push in opposite directions, so the loop turns.\n' +
      '* The **commutator** reverses the current in the loop every half-turn, so the turning effect always acts the same way. With **slip rings** instead, the loop just rocks and stops.\n' +
      '* As the motor speeds up, the loop generates a **back-emf** that opposes the supply, so the current falls. Add load torque and watch the speed drop and the current rise.\n' +
      '* Try **Park at dead spot**: with a single loop there is no turning effect when the loop is upright. Real motors have many coils.\n' +
      '* Shown 40× slower than real time.',
    defaults: { V: 12, load: 0.02, out: 'comm' },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 620 ? Math.max(700, Math.round(w * 1.85)) : Math.round(K.clamp(w * 0.4, 460, 540))) });
      const g = c.g;
      let V = Number(params.V);
      let load = Number(params.load);
      let rings = params.out === 'rings';
      let al = 0.35;
      let om = 0;
      let I = 0;
      let Iavg = 0;
      let tNow = 0;
      let hist = []; // [t, rpm, I, Iavg]
      let flowPh = 0;
      let lastNote = '';
      // still picking up speed? Timed half-turn by half-turn, so the ripple inside one half-turn does not count
      let starting = true;
      let turned = 0;
      let tHalf = 0;
      let prevHalf = 0;

      const cf = (x) => (rings ? Math.cos(x) : Math.abs(Math.cos(x)));
      // a current or torque that has died away reads zero, not 4e-39
      const zero = (x, eps) => (Math.abs(x) < eps ? 0 : x);

      function step(dt) {
        const n = Math.max(1, Math.ceil(dt / 1e-4));
        const h = dt / n;
        for (let k = 0; k < n; k++) {
          const cc = cf(al);
          const E = KM * cc * om;
          // armature current with inductance (semi-implicit)
          I = (I + (h / LM) * (V - E)) / (1 + (h * RM) / LM);
          const tq = KM * cc * I;
          const fr = TF + load;
          if (Math.abs(om) < 0.5 && Math.abs(tq) <= fr) {
            om = 0;
          } else {
            const sgn = Math.abs(om) >= 0.5 ? Math.sign(om) : Math.sign(tq);
            const acc = (tq - BM * om - fr * sgn) / JM;
            const om2 = om + acc * h;
            // friction cannot reverse the motion on its own
            om = Math.sign(om2) !== Math.sign(om) && om !== 0 && Math.abs(tq) <= fr ? 0 : om2;
          }
          al += om * h;
          Iavg += (I - Iavg) * (h / 0.02);
          if (om === 0) {
            starting = true;
            turned = tHalf = prevHalf = 0;
          } else {
            turned += Math.abs(om) * h;
            tHalf += h;
            if (turned >= Math.PI) {
              // steady once a half-turn takes (nearly) as long as the one before it
              if (prevHalf && tHalf > 0.97 * prevHalf) starting = false;
              prevHalf = tHalf;
              turned -= Math.PI;
              tHalf = 0;
            }
          }
        }
        al = ((al % TAU) + TAU) % TAU;
        tNow += dt;
        hist.push([tNow, (om * 60) / TAU, I, Iavg]);
        while (hist.length && hist[0][0] < tNow - WINM - 0.01) hist.shift();
      }

      function layout() {
        const W = c.W;
        const H = c.H;
        if (W >= 620) {
          const mw = W * 0.54;
          const rx = mw + 2;
          const rw = W - mw - 6;
          const h1 = H * 0.27;
          const h2 = H * 0.23;
          const h3 = (H - h1 - h2 - 20) / 2;
          return {
            wide: true, mach: { x: 4, y: 4, w: mw - 6, h: H - 8 },
            end: { x: rx, y: 4, w: rw, h: h1 },
            tq: { x: rx, y: 4 + h1 + 4, w: rw, h: h2 },
            sp: { x: rx, y: 8 + h1 + h2 + 4, w: rw, h: h3 },
            cu: { x: rx, y: 12 + h1 + h2 + h3 + 4, w: rw, h: h3 },
          };
        }
        const mh = H * 0.4;
        const eh = H * 0.15;
        const th = H * 0.14;
        const rest = (H - mh - eh - th - 20) / 2;
        return {
          wide: false, mach: { x: 4, y: 4, w: W - 8, h: mh },
          end: { x: 4, y: mh + 8, w: W - 8, h: eh },
          tq: { x: 4, y: mh + eh + 12, w: W - 8, h: th },
          sp: { x: 4, y: mh + eh + th + 16, w: W - 8, h: rest },
          cu: { x: 4, y: mh + eh + th + rest + 20, w: W - 8, h: rest },
        };
      }

      function draw(dt) {
        const T = ctx.theme();
        const Lo = layout();
        c.clear();
        const In = I / (V / RM || 6);
        flowPh += (dt || 0) * 80 * Math.min(1, Math.abs(I) / 2 + 0.15) * (Math.abs(I) > 0.02 ? 1 : 0);
        K.panel(g, Lo.mach.x, Lo.mach.y, Lo.mach.w, Lo.mach.h, { title: rings ? 'LOOP ON SLIP RINGS (NOT A MOTOR)' : 'DC MOTOR WITH COMMUTATOR' });
        const box = { x: Lo.mach.x + 6, y: Lo.mach.y + 18, w: Lo.mach.w - 12, h: Lo.mach.h - 70 };
        const G = K.machineGeo(box, { sliprings: rings });
        const res = K.machine(g, G, { alpha: al, I: Math.abs(I) > 0.02 ? Math.sign(I) * Math.min(1, 0.25 + Math.abs(In)) : 0, phase: flowPh, B: 1, force: true });
        // supply: battery between A (+) and B (−)
        const yB = Lo.mach.y + Lo.mach.h - 24;
        const lx = (res.termA[0] + res.termB[0]) / 2;
        D.wire(g, [res.termA, [res.termA[0], yB], [lx - 16, yB]]);
        D.wire(g, [[lx + 16, yB], [res.termB[0], yB], res.termB]);
        // I leaves the + terminal (left) toward A, so inside the battery it runs from − to +
        D.battery(g, lx - 16, yB, lx + 16, yB, { volts: V, i: -I });
        if (Math.abs(I) > 0.02) {
          D.flow(g, [[lx - 16, yB], [res.termA[0], yB], res.termA], flowPh, { spacing: 18, r: 2.8, dir: I > 0 ? 1 : -1 });
          D.flow(g, [res.termB, [res.termB[0], yB], [lx + 16, yB]], flowPh, { spacing: 18, r: 2.8, dir: I > 0 ? 1 : -1 });
        }
        K.tag(g, EL.util.sig(V, 3) + ' V', lx, yB + 19, { align: 'center', size: 11.5, bold: true, color: T.ink });
        K.tag(g, rings ? 'slip rings' : 'commutator', G.P(0, -G.rc - 6, rings ? G.zs2 : G.zc1)[0] - 36, G.P(0, 0, rings ? G.zs2 : G.zc1)[1] + G.rc + 30, { size: 10.5, color: T.muted });
        // rotation sense
        if (Math.abs(om) > 1) {
          const ax = G.P(0, 0, -G.Lh - 30 * G.s);
          K.curvedArrow(g, ax[0], ax[1] - 2, 16 * G.s + 6, om > 0 ? 2.5 : 0.6, om > 0 ? 0.6 : 2.5, K.alpha(T.ink, 0.6), 2);
        }
        // end view
        K.panel(g, Lo.end.x, Lo.end.y, Lo.end.w, Lo.end.h, { title: 'SEEN END-ON' });
        const er = Math.min(Lo.end.h * 0.34, Lo.end.w * 0.18);
        const ex = Lo.end.x + Lo.end.w * (Lo.wide ? 0.3 : 0.27);
        const ey = Lo.end.y + Lo.end.h * 0.56;
        K.endView(g, ex, ey, er, { alpha: al, i1z: Math.abs(I) > 0.02 ? res.i1z : 0, force: true, neutral: true });
        const tx = ex + er + 28;
        const deg = Math.round((al * 180) / Math.PI) % 360;
        const lines = [
          ['angle = ' + deg + '°', T.ink],
          ['speed = ' + Math.round((Math.abs(om) * 60) / TAU) + ' rpm', T.ink],
          ['back-emf = ' + ctx.fmt(zero(KM * cf(al) * om, 1e-6), 'V'), T.field],
          ['I = ' + ctx.fmt(zero(I, 5e-4), 'A'), T.analog],
        ];
        const lh = Math.min(17, (Lo.end.h - 26) / 4);
        lines.forEach(([t, col], k) => D.label(g, t, tx, Lo.end.y + 26 + lh * (k + 0.5), { size: Lo.wide ? 11.5 : 10.5, mono: true, color: col }));
        drawTorque(T, Lo.tq);
        drawTime(T, Lo);
        roS.set(Math.round((om * 60) / TAU) + ' rpm');
        roI.set(ctx.fmt(zero(Iavg, 5e-4), 'A'));
        roE.set(ctx.fmt(zero(KM * cf(al) * om, 1e-6), 'V'));
        roT.set(ctx.fmt(zero(KM * cf(al) * I, 1e-6), 'N·m'));
        narrate();
      }

      function drawTorque(T, r) {
        const pts = [];
        for (let k = 0; k <= 180; k++) {
          const x = (k / 180) * TAU;
          pts.push([x, cf(x)]);
        }
        const map = K.chart(g, r, {
          x: [0, TAU], y: [-1, 1], ticksX: 4, ticksY: 2, padL: 40,
          fmtX: (x) => Math.round((x * 180) / Math.PI) + '°', fmtY: (y) => (y === 0 ? '0' : y > 0 ? '+' : '−'),
          title: r.w > 420 ? 'TURNING EFFECT AROUND ONE TURN' : 'TURNING EFFECT', titleColor: T.warn,
          series: [{ pts, color: T.warn, width: 2.2 }],
        });
        const x = map.X(al);
        K.dashed(g, x, map.area.y, x, map.area.y + map.area.h, K.alpha(T.muted, 0.7), [3, 3]);
        D.dot(g, x, map.Y(cf(al)), 4.5, T.warn);
        D.label(g, rings ? '∝ cos(angle): reverses' : '∝ |cos(angle)|: one way', r.x + r.w - 12, r.y + 13, { align: 'right', size: 10.5, color: T.muted });
      }

      function drawTime(T, Lo) {
        const toX = (t) => (t - tNow) * 1000;
        const nl = (V * 1.27 * 60) / (KM * TAU);
        const smax = Math.max(500, Math.ceil((nl * 1.1) / 500) * 500);
        K.chart(g, Lo.sp, {
          x: [-WINM * 1000, 0], y: [0, smax], ticksX: 2, ticksY: 2, padL: 54,
          fmtX: (x) => (Math.abs(x) < 1 ? 'now' : Math.round(x) + ' ms'), fmtY: (y) => Math.round(y) + ' rpm',
          title: 'SPEED', titleColor: T.ink,
          series: [{ pts: hist.map((p) => [toX(p[0]), Math.abs(p[1])]), color: T.accent, width: 2.4 }],
        });
        const imax = Math.max(1, Math.ceil((V / RM) * 1.1));
        K.chart(g, Lo.cu, {
          x: [-WINM * 1000, 0], y: [0, imax], ticksX: 2, ticksY: 2, padL: 54,
          fmtX: (x) => (Math.abs(x) < 1 ? 'now' : Math.round(x) + ' ms'), fmtY: (y) => (y === 0 ? '0' : ctx.fmt(y, 'A')),
          title: 'CURRENT (faint: instant · bold: average)', titleColor: T.analog,
          series: [
            { pts: hist.map((p) => [toX(p[0]), Math.abs(p[2])]), color: K.alpha(T.analog, 0.3), width: 1.2 },
            { pts: hist.map((p) => [toX(p[0]), Math.abs(p[3])]), color: T.analog, width: 2.4 },
          ],
        });
      }

      function narrate() {
        const rpm = (Math.abs(om) * 60) / TAU;
        let n;
        if (V === 0) n = rpm > 5 ? '**Supply at 0 V, loop still turning.** The spinning loop is still a generator. With nothing opposing it, its emf now drives current the **other way** around the circuit, and the force on that current slows the loop: the motor brakes itself.' : 'No supply, no current, no force. Raise the voltage.';
        else if (rings) n = rpm > 5 ? '**Slip rings:** each side of the loop keeps the same current direction, so after half a turn the forces push it **back**. The loop rocks to and fro…' : '**Stuck upright.** With slip rings the loop settles where the forces just stretch it — the turning effect is zero. A DC motor needs a **commutator** to reverse the loop current every half-turn.';
        else if (rpm < 5 && Math.abs(Math.cos(al)) < 0.08) n = '**Dead spot.** The loop is upright, so the two forces pull straight along it: no turning effect, and it will not start on its own. Press **Nudge**. Real motors use several coils so there is always one in a good position.';
        else if (rpm < 5 && Iavg < 0.5 * (V / RM)) n = '**At rest.** The loop is not turning, so it generates no back-emf. Once the supply is connected the current heads for the full V/R = ' + ctx.fmt(V / RM, 'A') + ', and that large current gives the motor its large starting torque.';
        else if (rpm < 5) n = '**Stalled.** The load is more than the motor can turn. With no speed there is no back-emf, so the current is the full V/R = ' + ctx.fmt(V / RM, 'A') + ' — a stalled motor overheats quickly.';
        else if (starting) n = '**Starting.** The loop is still picking up speed. At switch-on there was no back-emf, so the current headed for the full V/R = ' + ctx.fmt(V / RM, 'A') + '; as the speed rises the back-emf grows and the current falls.';
        else n = '**Running at ' + Math.round(rpm) + ' rpm.** The spinning loop is also a generator: its **back-emf** opposes the supply, leaving only V − E to drive current through 2 Ω. The motor speeds up until the current just supplies the torque the load needs. More load → lower speed → less back-emf → more current.';
        if (n !== lastNote) {
          lastNote = n;
          ctx.note(n);
        }
      }

      const loop = ctx.loop((dt) => {
        if (dt > 0) step(Math.min(dt, 0.1) / SLOWM);
        draw(dt);
        ctx.emit(state());
      });
      ctx.playbar(loop, {
        reset: () => {
          al = 0.35;
          om = 0;
          I = 0;
          Iavg = 0;
          hist = [];
          starting = true;
          turned = tHalf = prevHalf = 0;
        },
      });
      const sV = ctx.slider({ label: 'Supply voltage', min: 0, max: 12, step: 0.5, value: V, fmt: (v) => EL.util.sig(v, 3) + ' V', onInput: (v) => { V = v; loop.redraw(); } });
      const sL = ctx.slider({ label: 'Load torque', min: 0, max: 0.15, step: 0.01, value: load, fmt: (v) => EL.util.sig(v, 2) + ' N·m', onInput: (v) => { load = Math.round(v * 100) / 100; loop.redraw(); } });
      const segO = ctx.segmented({ label: 'Connections', options: [['comm', 'Commutator'], ['rings', 'Slip rings']], value: rings ? 'rings' : 'comm', onChange: (v) => { rings = v === 'rings'; starting = true; turned = tHalf = prevHalf = 0; loop.redraw(); } });
      ctx.button('Park at dead spot', () => { al = Math.PI / 2; om = 0; I = 0; Iavg = 0; starting = true; turned = tHalf = prevHalf = 0; if (!loop.running) loop.play(); loop.redraw(); }, 'small');
      ctx.button('Nudge', () => { om += 40; if (!loop.running) loop.play(); }, 'small');
      const roS = ctx.readout('Speed');
      const roI = ctx.readout('Average current', { color: 'var(--c-analog)' });
      const roE = ctx.readout('Back-emf', { color: 'var(--c-field)' });
      const roT = ctx.readout('Torque now', { color: 'var(--c-warn)' });

      function state() {
        return { V, load, out: rings ? 'rings' : 'comm', rpm: (om * 60) / TAU, omega: om, I, Iavg, backEmf: KM * cf(al) * om, torque: KM * cf(al) * I, alpha: al };
      }
      return {
        state,
        set(p) {
          if (p.V != null) { V = Number(p.V); sV.set(V); }
          if (p.load != null) { load = Number(p.load); sL.set(load); }
          if (p.out) { rings = p.out === 'rings'; segO.set(rings ? 'rings' : 'comm'); starting = true; turned = tHalf = prevHalf = 0; }
          loop.redraw();
        },
      };
    },
  });
})();
