/* AC & Reactive Circuits — sim: inductor-field
 * A coil whose magnetic field grows and collapses with the current, the opposing back-emf,
 * the L/R time-constant curve, and the inductive kick (spark) when the switch is opened.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.acKit;

  EL.sim('inductor-field', {
    title: 'Inside an inductor: back-emf, L/R and the inductive kick',
    kind: 'animation',
    category: 'analog',
    subcategory: 'ac-circuits',
    description: 'Close the switch and watch the coil’s magnetic field build up against its own back-emf; open it and see the collapsing field produce a spark.',
    howto:
      '* The switch closes at the start. The current climbs along the L/R curve while the field lines spread out around the coil.\n' +
      '* The gauge on the right shows the voltage across the coil. Its + and − marks on the coil show the polarity of the induced voltage, and the arrow beside the coil shows which way that voltage pushes the moving charges: against them while the current builds, along with them while it dies away.\n' +
      '* Click **Open** to break the circuit. Without protection the collapsing field drives a huge voltage across the switch contacts — a spark. Turn on the **flyback diode** and try again.\n' +
      '* The action is in slow motion: one time constant is shown as about one second.',
    defaults: { L: 0.47, R: 47, Vs: 12, diode: false },
    create(root, params, ctx) {
      const c = ctx.canvas({ aspect: 1.75, minHeight: 420, maxHeight: 500 });
      const g = c.g;
      const LS = [0.1, 0.15, 0.22, 0.33, 0.47, 0.68, 1.0, 1.5, 2.2];
      const RS = K.eseries(10, 100, 'E12');
      const R_ARC = 20000; // resistance of the air gap once it breaks down (illustrative)
      const SHOW = 1.1; // real seconds per time constant at 1×
      let L = Number(params.L);
      let R = Number(params.R);
      const Vs = Number(params.Vs) || 12;
      let diode = !!params.diode;
      let closed = true;
      let i = 0;
      let vL = Vs; // voltage across the coil, + at the top terminal
      let t = 0;
      let hist = [[0, 0]];
      let spark = 0; // real-time seconds of spark left
      let kickV = 0;
      let flowPh = 0;
      let lastNote = '';
      let events = 0;

      const tau = () => L / R;
      const Imax = () => Vs / R;

      function restart() {
        t = 0;
        hist = [[0, i]];
      }

      function step(dtSim) {
        if (dtSim <= 0) return;
        if (closed) {
          i = K.relax(i, Imax(), dtSim, tau());
          const settled = Math.abs(Imax() - i) < Imax() * 1e-3;
          if (settled) i = Imax(); // exactly V/R, so the coil voltage reads 0 and not a rounding remainder
          vL = settled ? 0 : Vs - i * R;
        } else if (diode) {
          // the current circulates through the diode: L di/dt = -(iR + 0.7)
          if (i > 0) {
            const target = -0.7 / R;
            i = Math.max(0, K.relax(i, target, dtSim, tau()));
            vL = i > 0 ? -(i * R + 0.7) : 0;
          } else vL = 0;
        } else {
          // the arc: the current collapses in microseconds
          const tArc = L / (R + R_ARC);
          if (i > Imax() * 1e-4) {
            i = i * Math.exp(-dtSim / tArc);
            vL = -i * (R + R_ARC);
          } else {
            i = 0;
            vL = 0;
          }
        }
        t += dtSim;
        if (t <= 6 * tau() * 1.02) hist.push([t, i]);
        flowPh += (dtSim / tau()) * 95 * (i / Imax());
      }

      function setClosed(x) {
        if (x === closed) return;
        closed = x;
        events++;
        if (!closed && !diode && i > Imax() * 0.01) {
          kickV = i * (R + R_ARC);
          spark = 1.1;
          // record the near-vertical drop of the current
          restart();
          hist.push([tau() * 0.004, 0]);
          i = 0;
          vL = 0;
        } else restart();
      }

      function layout() {
        const W = c.W;
        const H = c.H;
        const hc = H * 0.6;
        return { W, H, hc, gr: { x: 8, y: hc + 4, w: W - 16, h: H - hc - 10 } };
      }

      function coilGeom(W, hc) {
        const cx = W * (W < 560 ? 0.64 : 0.66);
        const top = hc * 0.27;
        const bot = hc * 0.8;
        const rad = Math.max(16, Math.min(32, W * 0.045));
        return { cx, top, bot, rad, cy: (top + bot) / 2, half: (bot - top) / 2 };
      }

      function drawField(T, cg, b) {
        if (b < 0.01) return;
        const s = 0.4 + 0.6 * Math.sqrt(b);
        const alpha = 0.12 + 0.68 * b;
        for (let k = 0; k < 3; k++) {
          const rx = cg.rad * (0.55 + 0.75 * (k + 1)) * s;
          const ry = cg.half * (1.04 + 0.2 * k) * (0.75 + 0.25 * s);
          const dk = cg.rad * 0.22 * k;
          [-1, 1].forEach((side) => {
            const ex = cg.cx + side * (rx + dk);
            g.save();
            g.strokeStyle = K.alpha(T.field, alpha * (1 - k * 0.18));
            g.lineWidth = 1.6;
            g.beginPath();
            g.ellipse(ex, cg.cy, rx, ry, 0, 0, Math.PI * 2);
            g.stroke();
            g.restore();
            // arrows: up through the inside of the coil, down on the outside
            const ac = K.alpha(T.field, Math.min(1, alpha + 0.15));
            D.arrow(g, cg.cx + side * dk, cg.cy + 6, cg.cx + side * dk, cg.cy - 6, { color: ac, width: 1.4, head: 7 });
            D.arrow(g, ex + side * rx, cg.cy - 6, ex + side * rx, cg.cy + 6, { color: ac, width: 1.4, head: 7 });
          });
        }
      }

      function drawCoil(T, cg, front) {
        const n = 9;
        for (let k = 0; k < n; k++) {
          const yy = cg.top + ((k + 0.5) * (cg.bot - cg.top)) / n;
          g.save();
          g.strokeStyle = front ? T.copper : K.alpha(T.copper, 0.45);
          g.lineWidth = front ? 3.4 : 2.4;
          g.beginPath();
          // front half = lower arc (0..π), back half = upper arc (π..2π)
          g.ellipse(cg.cx, yy, cg.rad, cg.rad * 0.3, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
          g.stroke();
          g.restore();
        }
      }

      function draw(realDt) {
        const T = ctx.theme();
        const Lo = layout();
        const { W, hc } = Lo;
        c.clear();
        const cg = coilGeom(W, hc);
        const b = Math.max(0, Math.min(1, i / Imax()));
        const xb = Math.max(30, W * 0.07);
        const yT = Math.max(54, hc * 0.15);
        const yB = hc * 0.93;
        const bTop = hc * 0.44;
        const bBot = hc * 0.62;
        const s1 = xb + Math.max(36, W * 0.07);
        const s2 = s1 + Math.max(44, W * 0.08);
        const xd = s2 + Math.max(26, W * 0.04);
        const r1 = xd + Math.max(22, W * 0.04);
        const r2 = Math.min(cg.cx - cg.rad * 2.2, r1 + Math.max(70, W * 0.13));
        const wcol = T.wire;

        // field behind everything
        drawField(T, cg, b);
        // back half of the coil
        drawCoil(T, cg, false);

        // wires, with their potentials for the multimeter (0 V: the bottom wire); the coil is drawn here,
        // so its top wire carries v_L, and the node between the switch and R sits i·R above it
        const vN = vL + i * R;
        D.wire(g, [[xb, bTop], [xb, yT], [s1, yT]], { color: wcol, v: Vs });
        D.wire(g, [[s2, yT], [r1, yT]], { color: wcol, v: vN });
        D.wire(g, [[r2, yT], [cg.cx, yT], [cg.cx, cg.top]], { color: wcol, v: vL });
        D.wire(g, [[cg.cx, cg.bot], [cg.cx, yB], [xb, yB], [xb, bBot]], { color: wcol, v: 0 });
        D.battery(g, xb, bTop, xb, bBot, { label: Vs + ' V', labelSide: -1, volts: Vs, i: closed ? -i : 0 });
        D.resistor(g, r1, yT, r2, yT, { len: Math.min(56, r2 - r1 - 10), label: 'R', value: EL.util.ohm(R), ohms: R, v: i * R, i });
        // iClosed: an ammeter across the open switch completes the circuit; it settles at V_s / R
        D.switch(g, s1, yT, s2, yT, Object.assign({ toggle: () => segS.pick(closed ? 'open' : 'closed') }, closed ? { closed, len: s2 - s1, i } : { closed, len: s2 - s1, v: Vs - vN, iClosed: Vs / R }));
        D.label(g, closed ? 'switch closed' : 'switch open', (s1 + s2) / 2, yT + 18, { align: 'center', size: 10.5, color: T.muted });
        let diodeOn = false;
        if (diode) {
          diodeOn = !closed && i > 1e-6;
          D.wire(g, [[xd, yT], [xd, yT + 6]], { color: wcol, v: vN });
          D.wire(g, [[xd, yB - 6], [xd, yB]], { color: wcol, v: 0 });
          D.diode(g, xd, yB - 6, xd, yT + 6, { len: 26, on: diodeOn, color: diodeOn ? T.warn : wcol, v: -vN, i: closed ? 0 : i });
          D.dot(g, xd, yT, 3.4, wcol);
          D.dot(g, xd, yB, 3.4, wcol);
          D.label(g, 'flyback', xd + 14, (yT + yB) / 2 + 22, { size: 10, color: T.muted });
          D.label(g, 'diode', xd + 14, (yT + yB) / 2 + 34, { size: 10, color: T.muted });
        }

        // moving charges (speed follows the current)
        if (i > Imax() * 0.005) {
          const o = { spacing: 20, r: 3.2 };
          const coilOut = [[cg.cx, cg.bot], [cg.cx, yB]];
          if (closed) {
            [[[xb, bTop], [xb, yT], [s1, yT]], [[s2, yT], [cg.cx, yT], [cg.cx, cg.top]], coilOut.concat([[xb, yB], [xb, bBot]])].forEach((p) => D.flow(g, p, flowPh, o));
          } else if (diode) {
            [[[xd, yT], [cg.cx, yT], [cg.cx, cg.top]], coilOut.concat([[xd, yB]]), [[xd, yB], [xd, yT]]].forEach((p) => D.flow(g, p, flowPh, o));
          }
        }

        // front half of the coil and its ends
        drawCoil(T, cg, true);
        // the coil is painted here, so record it for the multimeter (top terminal first)
        D.meterPart(g, 'inductor', cg.cx, cg.top, cg.cx, cg.bot, { v: vL, i, label: 'L' });
        if (b > 0.05) {
          D.label(g, 'N', cg.cx - cg.rad - 12, cg.top + 2, { align: 'center', bold: true, size: 13, color: T.pos });
          D.label(g, 'S', cg.cx - cg.rad - 12, cg.bot - 2, { align: 'center', bold: true, size: 13, color: T.neg });
        }

        // polarity of the induced voltage on the coil terminals
        const mag = Math.abs(vL);
        if (mag > 0.05 * Vs) {
          const topPlus = vL > 0;
          const sz = 14 + Math.min(10, (mag / Vs) * 6);
          D.label(g, topPlus ? '+' : '−', cg.cx + cg.rad + 10, cg.top - 6, { align: 'center', bold: true, size: sz, color: topPlus ? T.pos : T.neg });
          D.label(g, topPlus ? '−' : '+', cg.cx + cg.rad + 10, cg.bot + 6, { align: 'center', bold: true, size: sz, color: topPlus ? T.neg : T.pos });
        }
        K.tag(g, 'L = ' + ctx.fmt(L, 'H'), cg.cx, cg.bot + 20, { align: 'center', size: 11, mono: true, color: T.muted });

        // voltage gauge across the coil
        const gx = W - Math.max(26, W * 0.035);
        const g1 = hc * 0.16;
        const g2 = hc * 0.86;
        const gm = (g1 + g2) / 2;
        const gh = (g2 - g1) / 2;
        g.save();
        g.fillStyle = K.alpha(T.panel, 0.9);
        g.strokeStyle = T.line;
        D.roundRect(g, gx - 8, g1, 16, g2 - g1, 6);
        g.fill();
        g.stroke();
        const shown = spark > 0 ? -kickV * (spark / 1.1) : vL;
        const frac = Math.max(-1.15, Math.min(1, shown / Vs));
        g.fillStyle = shown >= 0 ? K.alpha(T.warn, 0.85) : K.alpha(T.bad, 0.9);
        const yy = gm - frac * gh;
        g.fillRect(gx - 6, Math.min(gm, yy), 12, Math.abs(yy - gm));
        g.strokeStyle = T.muted;
        g.beginPath();
        g.moveTo(gx - 12, gm);
        g.lineTo(gx + 12, gm);
        g.stroke();
        g.restore();
        D.label(g, 'v_L', gx, g1 - 10, { align: 'center', size: 11.5, bold: true, color: T.ink });
        D.label(g, '+' + Vs, gx - 12, g1 + 6, { align: 'right', size: 9.5, mono: true, color: T.muted });
        D.label(g, '0', gx - 12, gm, { align: 'right', size: 9.5, mono: true, color: T.muted });
        D.label(g, '−' + Vs, gx - 12, g2 - 6, { align: 'right', size: 9.5, mono: true, color: T.muted });
        if (spark > 0) K.tag(g, '≈ ' + ctx.fmt(kickV, 'V') + '!', gx - 14, g2 + 12, { align: 'right', size: 12, bold: true, color: T.bad });
        else K.tag(g, ctx.fmt(vL, 'V'), gx, g2 + 12, { align: 'center', size: 10.5, mono: true, color: T.ink });

        // induced-emf arrow beside the coil: the way the induced voltage pushes the charges that are drawn.
        // They move down through the coil (electrons, with the learner's setting, move up). While the
        // current builds the push is against that motion; while it dies away through the diode it is along it.
        const along = ctx.flow(); // +1: the drawn charges move down the coil, −1: up
        if (closed && vL > 0.05 * Vs) {
          const ax = cg.cx + cg.rad + 30;
          const len = 18 + 30 * (vL / Vs);
          const d = (-along * len) / 2;
          D.arrow(g, ax, cg.cy - d, ax, cg.cy + d, { color: T.warn, width: 2.5, head: 9 });
          K.tag(g, 'back-emf', ax + 6, cg.cy - len / 2 - 10, { size: 10.5, bold: true, color: T.warn });
          K.tag(g, 'opposes the rise', ax + 6, cg.cy + len / 2 + 12, { size: 10, color: T.warn });
        } else if (!closed && diode && i > Imax() * 0.02) {
          const ax = cg.cx + cg.rad + 30;
          const d = along * 20;
          D.arrow(g, ax, cg.cy - d, ax, cg.cy + d, { color: T.warn, width: 2.5, head: 9 });
          K.tag(g, 'keeps i flowing', ax + 6, cg.cy - 32, { size: 10.5, bold: true, color: T.warn });
        }

        // spark across the opening switch
        if (spark > 0) {
          const k = spark / 1.1;
          const mx = (s1 + s2) / 2;
          const bl = (s2 - s1) / 2;
          K.spark(g, mx + bl - 6, yT - 13, mx + bl, yT, Math.max(0.25, k));
          K.spark(g, mx + bl - 3, yT - 14, mx + bl + 2, yT - 1, Math.max(0.2, k * 0.7));
          K.tag(g, 'spark!', mx + bl + 10, yT - 20, { size: 12, bold: true, color: T.bad });
          spark = Math.max(0, spark - (realDt || 0));
        }

        drawGraph(T, Lo.gr);
        narrate();
        roI.set(ctx.fmt(i, 'A'));
        roV.set(spark > 0 ? '≈ −' + ctx.fmt(kickV, 'V') : ctx.fmt(vL, 'V'));
        roTau.set(ctx.fmt(tau(), 's'));
        roImax.set(ctx.fmt(Imax(), 'A'));
        roW.set(ctx.fmt(0.5 * L * i * i, 'J'));
      }

      function drawGraph(T, r) {
        K.panel(g, r.x, r.y, r.w, r.h);
        const pad = { l: 48, r: 14, t: 26, b: 22 };
        const px = r.x + pad.l;
        const py = r.y + pad.t;
        const pw = r.w - pad.l - pad.r;
        const ph = r.h - pad.t - pad.b;
        const span = 6 * tau();
        const X = (tt) => px + (tt / span) * pw;
        const Y = (fr) => py + ph - fr * ph;
        D.wire(g, [[r.x + 10, r.y + 13], [r.x + 26, r.y + 13]], { color: T.analog, width: 2.6 });
        D.label(g, 'current i', r.x + 30, r.y + 13, { size: 11.5, bold: true, color: T.analog });
        D.label(g, 'τ = L/R = ' + ctx.fmt(tau(), 's') + (r.w > 520 ? '  ·  time since the switch moved →' : ''), r.x + r.w - 10, r.y + 13, { align: 'right', size: 10.5, color: T.muted });
        g.save();
        g.strokeStyle = T.grid;
        g.lineWidth = 1;
        g.beginPath();
        for (let k = 0; k <= 6; k++) {
          g.moveTo(Math.round(X(k * tau())) + 0.5, py);
          g.lineTo(Math.round(X(k * tau())) + 0.5, py + ph);
        }
        for (let j = 0; j <= 2; j++) {
          g.moveTo(px, Math.round(py + (j * ph) / 2) + 0.5);
          g.lineTo(px + pw, Math.round(py + (j * ph) / 2) + 0.5);
        }
        g.stroke();
        g.strokeStyle = T.muted;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px, py + ph);
        g.lineTo(px + pw, py + ph);
        g.stroke();
        g.restore();
        for (let k = 0; k <= 6; k++) D.label(g, k ? k + 'τ' : '0', X(k * tau()), py + ph + 11, { align: 'center', size: 10, color: T.muted, mono: true });
        D.label(g, ctx.fmt(Imax(), 'A'), px - 5, Y(1), { align: 'right', size: 10, color: T.analog, mono: true });
        D.label(g, '0', px - 5, Y(0), { align: 'right', size: 10, color: T.muted, mono: true });
        const lm = closed ? 0.632 : 0.368;
        if (closed || diode) {
          K.dashed(g, px, Y(lm), X(tau()), Y(lm), K.alpha(T.analog, 0.6), [3, 3]);
          K.dashed(g, X(tau()), Y(lm), X(tau()), py + ph, K.alpha(T.analog, 0.6), [3, 3]);
          D.label(g, closed ? '63 %' : '37 %', X(tau()) + 4, Y(lm) - 8, { size: 10, color: T.analog, mono: true });
        }
        g.save();
        g.strokeStyle = T.analog;
        g.lineWidth = 2.8;
        g.lineJoin = 'round';
        g.beginPath();
        hist.forEach((p, k) => {
          const yy = Y(Math.min(1.02, p[1] / Imax()));
          k ? g.lineTo(X(p[0]), yy) : g.moveTo(X(p[0]), yy);
        });
        g.stroke();
        g.restore();
        const last = hist[hist.length - 1];
        if (last && last[0] <= span) D.dot(g, X(last[0]), Y(last[1] / Imax()), 4.5, T.analog);
        if (!closed && !diode && events > 0) K.tag(g, 'current collapses in microseconds → huge L·di/dt', px + 10, Y(0.55), { size: 11, color: T.bad, bold: true });
      }

      function narrate() {
        const tt = t / tau();
        let note;
        if (closed) {
          if (tt < 0.3) note = '**Switch closed.** The current tries to jump to $V/R$, but a growing current means a growing magnetic field, and that changing field cuts the coil’s own turns. It induces a **back-emf** that opposes the change (Lenz’s law). At the first instant $v_L$ equals the full supply and the current starts from zero.';
          else if (tt < 5) note = '**Building up.** As the current rises, it rises more slowly, so the back-emf $v_L = L\\,di/dt$ shrinks and more of the supply is left for R. After one time constant $\\tau = L/R$ the current reaches 63 % of $V/R$.';
          else note = '**Steady.** After about five time constants the current has settled at $V/R$ = ' + ctx.fmt(Imax(), 'A') + ', so the field is steady and nothing is induced: the coil acts like a plain wire. Energy $\\frac{1}{2} {L}{I}^2$ = ' + ctx.fmt(0.5 * L * i * i, 'J') + ' is stored in the field. Now press **Open**' + (diode ? '.' : ' to see the inductive kick.');
        } else if (diode) {
          note = i > Imax() * 0.01
            ? '**Switch opened — with a flyback diode.** The collapsing field keeps pushing the current the same way, now around the loop through the diode. The coil’s voltage reverses but is clamped to about $V_S$ plus 0.7 V, and the current dies away with the same $\\tau = L/R$. **No spark.**'
            : '**Decayed.** The stored energy was turned into heat in R and the diode. Close the switch to build the field again.';
        } else if (spark > 0) note = '**Switch opened — inductive kick!** The current cannot stop instantly: the field collapses in microseconds, and $v = L\\,di/dt$ becomes enormous — about **' + ctx.fmt(kickV, 'V') + '** here. That voltage ionizes the air between the contacts and a **spark** jumps across.';
        else if (events > 0) note = 'The field’s energy was dumped into the spark. Repeated sparks burn switch contacts, and the spike can destroy a transistor that switches a coil. Turn on the **flyback diode** and repeat.';
        else note = 'The switch is open and the coil carries no current. Close it to start.';
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
      }

      const loop = ctx.loop((dt) => {
        const dtSim = (dt / SHOW) * tau();
        const n = Math.max(1, Math.ceil(dt / 0.02));
        for (let k = 0; k < n; k++) step(dtSim / n);
        draw(dt);
        ctx.emit(state());
      });
      ctx.playbar(loop, {
        reset: () => {
          i = 0;
          closed = true;
          vL = Vs;
          spark = 0;
          events = 0;
          segS.set('closed');
          restart();
        },
      });
      const segS = ctx.segmented({
        label: 'Switch',
        options: [['closed', 'Closed'], ['open', 'Open']],
        value: 'closed',
        onChange: (x) => {
          setClosed(x === 'closed');
          if (EL.settings.get('motion') !== 'reduced') loop.play();
          loop.redraw();
        },
      });
      const tD = ctx.toggle({ label: 'Flyback diode', value: diode, onChange: (x) => { diode = x; loop.redraw(); } });
      const sL = ctx.slider({ label: 'Inductance L', min: 0, max: LS.length - 1, step: 1, value: K.nearestIndex(LS, L), fmt: (k) => ctx.fmt(LS[k], 'H'), onInput: (k) => { L = LS[k]; restart(); loop.redraw(); } });
      const sR = ctx.slider({ label: 'Resistance R', min: 0, max: RS.length - 1, step: 1, value: K.nearestIndex(RS, R), fmt: (k) => EL.util.ohm(RS[k]), onInput: (k) => { R = RS[k]; restart(); loop.redraw(); } });

      const roI = ctx.readout('Current $i$', { color: 'var(--c-analog)' });
      const roV = ctx.readout('Coil voltage $v_L$', { color: 'var(--c-warn)' });
      const roTau = ctx.readout('$\\tau = L/R$');
      const roImax = ctx.readout('Final current $V/R$');
      const roW = ctx.readout('Energy ½ $L\\,i^2$');

      function state() {
        return { L, R, Vs, tau: tau(), i, vL, closed, diode, t, kickV, sparking: spark > 0, Imax: Imax() };
      }
      return {
        state,
        set(p) {
          if (p.L != null) { L = Number(p.L); sL.set(K.nearestIndex(LS, L)); restart(); }
          if (p.R != null) { R = Number(p.R); sR.set(K.nearestIndex(RS, R)); restart(); }
          if (p.diode != null) { diode = !!p.diode; tD.input.checked = diode; }
          if (p.closed != null) { setClosed(!!p.closed); segS.set(p.closed ? 'closed' : 'open'); }
          loop.redraw();
        },
      };
    },
  });
})();
