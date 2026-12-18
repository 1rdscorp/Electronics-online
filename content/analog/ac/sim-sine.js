/* AC & Reactive Circuits — sim: sine-generator
 * A conductor loop turning between magnet poles (or a rotating phasor) projects onto a time graph.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.acKit;
  const RAD = Math.PI / 180;

  const NOTES_GEN = [
    '**θ ≈ 0°.** The two sides of the loop are sliding *along* the field lines, cutting none of them, so the induced voltage is **zero**.',
    '**Rising.** The conductors start to cut across the field lines, faster and faster, so the voltage climbs toward its positive peak.',
    '**θ ≈ 90°.** The conductors move straight across the field — the fastest possible cutting — so the voltage is at its **positive peak, $+V_p$**.',
    '**Falling.** The cutting becomes more and more slanted, so the voltage drops back toward zero.',
    '**θ ≈ 180°.** Moving along the field lines again: zero volts. From here each conductor crosses the field the *other way*, so the polarity reverses.',
    '**Negative half-cycle.** Same shape, opposite polarity — the current now circulates the other way around the loop (watch the ⊙ and ⊗ marks swap).',
    '**θ ≈ 270°.** Maximum cutting in the reverse direction: the **negative peak, $-V_p$**.',
    '**Back toward zero.** At 360° the loop is where it started. That was one **cycle**; the time it took is the **period** T.',
  ];
  const NOTES_PH = [
    'At **θ = 0°** the phasor lies along the axis: its height — the instantaneous value $v = V_p \\text{sin}\\,\\theta$ — is zero.',
    'As the phasor turns, its **height** grows. The dashed line carries that height across to the graph, drawing the wave point by point.',
    'At **θ = 90°** the phasor points straight up: $v = V_p$, the positive peak.',
    'Past 90° the height shrinks again. The graph is simply a record of the phasor’s height at each angle.',
    'At **θ = 180°** the phasor lies along the axis again: $v = 0$, and the value now turns negative.',
    'In the second half-turn the phasor points below the axis, so the instantaneous values are negative.',
    'At **θ = 270°** it points straight down: $v = -V_p$, the negative peak.',
    'One full turn (360°, or $2\\pi$ radians) is one cycle. Turning at $f$ turns per second means $\\omega = 2\\pi f$ radians per second.',
  ];

  function sector(a) {
    const x = ((a % 360) + 360) % 360;
    if (x >= 345 || x < 15) return 0;
    if (x < 75) return 1;
    if (x < 105) return 2;
    if (x < 165) return 3;
    if (x < 195) return 4;
    if (x < 255) return 5;
    if (x < 285) return 6;
    return 7;
  }

  EL.sim('sine-generator', {
    title: 'Sine-wave generator: from rotation to waveform',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'ac-circuits',
    description: 'A loop turning in a magnetic field — or a rotating phasor — traces out a sine wave. Set the peak, frequency and phase, and add a second wave to see phase difference.',
    howto:
      '* **Generator view** shows a coil seen end-on, turning between the N and S poles. The voltage depends on how fast its sides *cut across* the field lines (the orange arrow is the cutting part of their motion).\n' +
      '* **Phasor view** shows the same thing as a rotating arrow whose length is the peak value. Its height is the instantaneous voltage.\n' +
      '* Turn on **Second wave B** and change **φ** to see one wave leading or lagging another.\n' +
      '* The rotation is shown in slow motion — a real 60 Hz generator of this simple kind turns 60 times every second.',
    defaults: { Vp: 10, f: 60, phase: 0, phi: 90, showB: false, view: 'generator', units: 'deg' },
    create(root, params, ctx) {
      const c = ctx.canvas({ aspect: 2.05, minHeight: 236, maxHeight: 440 });
      const g = c.g;
      const FREQS = [1, 2, 5, 10, 20, 25, 50, 60, 100, 120, 200, 400, 440, 500, 1000, 2000, 5000, 10000];
      const VMAX = 20;
      let Vp = Number(params.Vp);
      let f = Number(params.f);
      let th0 = Number(params.phase);
      let phi = Number(params.phi);
      let showB = !!params.showB;
      let view = params.view === 'phasor' ? 'phasor' : 'generator';
      let units = params.units === 'time' ? 'time' : 'deg';
      let showVals = true;
      let wt = 0; // electrical angle ωt in degrees, runs 0..720 then restarts
      let lastNote = '';

      function layout() {
        const W = c.W;
        const H = c.H;
        const top = 30;
        const bot = H - 30;
        const half = (bot - top) / 2;
        const cy = top + half;
        const narrow = W < 560;
        const Rmax = Math.max(34, Math.min(half - 24, W * (narrow ? 0.17 : 0.165)));
        const k = Rmax / VMAX;
        const cx = (narrow ? 4 : 16) + Rmax + 24;
        const gx = cx + Rmax + (narrow ? 32 : 40);
        const gw = Math.max(80, W - gx - (narrow ? 8 : 16));
        const span = gw < 330 ? 360 : 720;
        return { W, H, top, bot, half, cy, Rmax, k, cx, gx, gw, span };
      }

      const ang = () => wt + th0; // phasor A angle, degrees
      const vA = (a) => Vp * Math.sin(a * RAD);

      function drawArc(cx, cy, r, a1, a2, color, width) {
        // angles in degrees, counter-clockwise on screen
        g.save();
        g.strokeStyle = color;
        g.lineWidth = width || 1.6;
        g.beginPath();
        const s = -a1 * RAD;
        const e = -a2 * RAD;
        g.arc(cx, cy, r, s, e, a2 > a1);
        g.stroke();
        g.restore();
      }

      function conductor(x, y, sign, T, colr) {
        g.save();
        g.fillStyle = colr || T.copper;
        g.strokeStyle = T.ink;
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(x, y, 7.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = '#fff';
        g.fillStyle = '#fff';
        g.lineWidth = 1.8;
        if (sign > 0) {
          g.beginPath();
          g.arc(x, y, 2.2, 0, Math.PI * 2);
          g.fill();
        } else if (sign < 0) {
          g.beginPath();
          g.moveTo(x - 3.6, y - 3.6);
          g.lineTo(x + 3.6, y + 3.6);
          g.moveTo(x + 3.6, y - 3.6);
          g.lineTo(x - 3.6, y + 3.6);
          g.stroke();
        }
        g.restore();
      }

      function draw() {
        const T = ctx.theme();
        const L = layout();
        const { cx, cy, Rmax, k, gx, gw, top, bot, span } = L;
        if (wt > span) wt = 0;
        c.clear();
        const a = ang();
        const r = Vp * k;
        const v = vA(a);
        const tipX = cx + r * Math.cos(a * RAD);
        const tipY = cy - r * Math.sin(a * RAD);
        const b = a + phi;
        const vB = vA(b);
        const tipBX = cx + r * Math.cos(b * RAD);
        const tipBY = cy - r * Math.sin(b * RAD);
        const X = (deg) => gx + (deg / span) * gw;
        const Y = (volts) => cy - volts * k;
        const colA = T.analog;
        const colB = T.accent;

        /* ---------- generator: pole pieces and field */
        if (view === 'generator') {
          const ro = Rmax + 22;
          const ri = Rmax + 8;
          [[1, T.pos, 'N'], [-1, T.neg, 'S']].forEach(([s, col, name]) => {
            g.save();
            g.beginPath();
            const a1 = s > 0 ? -150 * RAD : 30 * RAD;
            const a2 = s > 0 ? -30 * RAD : 150 * RAD;
            g.arc(cx, cy, ro, a1, a2);
            g.arc(cx, cy, ri, a2, a1, true);
            g.closePath();
            g.fillStyle = K.alpha(col, T.dark ? 0.55 : 0.75);
            g.fill();
            g.strokeStyle = col;
            g.lineWidth = 1;
            g.stroke();
            g.restore();
            D.label(g, name, cx, cy - s * (ro - 7), { align: 'center', bold: true, size: 12, color: '#fff' });
          });
          // field lines N (top) -> S (bottom)
          for (let i = -3; i <= 3; i++) {
            const fx = cx + i * Rmax * 0.27;
            const yy = Math.sqrt(Math.max(0, (Rmax + 8) ** 2 - (fx - cx) ** 2));
            g.save();
            g.strokeStyle = K.alpha(T.field, 0.38);
            g.lineWidth = 1.2;
            g.beginPath();
            g.moveTo(fx, cy - yy);
            g.lineTo(fx, cy + yy);
            g.stroke();
            g.restore();
            D.arrow(g, fx, cy + yy * 0.45 - 6, fx, cy + yy * 0.45 + 2, { color: K.alpha(T.field, 0.6), width: 1.2, head: 6 });
          }
          D.label(g, 'magnetic field, N → S', cx, bot + 14, { align: 'center', size: 10.5, color: T.field });
        }

        /* ---------- circle and axes */
        g.save();
        g.strokeStyle = T.line;
        g.lineWidth = 1.2;
        g.setLineDash([3, 4]);
        g.beginPath();
        g.arc(cx, cy, Math.max(4, r), 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        g.strokeStyle = T.muted;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(cx - Rmax - 4, cy);
        g.lineTo(gx + gw, cy);
        g.moveTo(cx, cy - Rmax - 4);
        g.lineTo(cx, cy + Rmax + 4);
        g.stroke();
        g.restore();
        if (view === 'phasor') {
          [[0, '0°'], [90, '90°'], [180, '180°'], [270, '270°']].forEach(([d, s]) => {
            const horiz = d === 0 || d === 180;
            const lx = horiz ? cx + (d ? -1 : 1) * (Rmax - 2) : cx + 4;
            const ly = horiz ? cy - 10 : cy - (Rmax + 11) * Math.sin(d * RAD);
            D.label(g, s, lx, ly, { align: horiz ? 'center' : 'left', size: 10, color: T.muted, mono: true });
          });
        }

        /* ---------- graph frame */
        g.save();
        g.strokeStyle = T.grid;
        g.lineWidth = 1;
        g.beginPath();
        const step = 90;
        for (let d = 0; d <= span; d += step) {
          g.moveTo(Math.round(X(d)) + 0.5, top);
          g.lineTo(Math.round(X(d)) + 0.5, bot);
        }
        const vstep = k * 5 < 18 ? 10 : 5;
        for (let vv = -40; vv <= 40; vv += vstep) {
          const yy = Y(vv);
          if (yy < top - 0.5 || yy > bot + 0.5) continue;
          g.moveTo(gx, Math.round(yy) + 0.5);
          g.lineTo(gx + gw, Math.round(yy) + 0.5);
        }
        g.stroke();
        g.restore();
        for (let vv = -40; vv <= 40; vv += vstep) {
          const yy = Y(vv);
          if (yy < top + 4 || yy > bot - 4) continue;
          D.label(g, (vv > 0 ? '+' : '') + vv, gx - 5, yy, { align: 'right', size: 10, color: T.muted, mono: true });
        }
        D.label(g, 'v (V)', gx + 4, top + 8, { size: 10.5, color: T.muted });
        const Tper = 1 / f;
        for (let d = 0; d <= span; d += step) {
          const s = units === 'deg' ? d + '°' : ctx.fmt((d / 360) * Tper, 's');
          D.label(g, s, X(d), bot + 12, { align: d === 0 ? 'left' : d === span ? 'right' : 'center', size: 10, color: T.muted, mono: true });
        }

        /* ---------- value markers */
        if (showVals) {
          K.dashed(g, gx, Y(Vp), gx + gw, Y(Vp), K.alpha(colA, 0.6), [5, 4]);
          K.dashed(g, gx, Y(-Vp), gx + gw, Y(-Vp), K.alpha(colA, 0.6), [5, 4]);
          K.dashed(g, gx, Y(Vp * Math.SQRT1_2), gx + gw, Y(Vp * Math.SQRT1_2), K.alpha(T.good, 0.85), [2, 3]);
          K.tag(g, '+V_p', X(270) - 4, Y(Vp) - 9, { align: 'center', size: 10.5, color: colA, bold: true });
          K.tag(g, '−V_p', X(90) + 4, Y(-Vp) + 10, { align: 'center', size: 10.5, color: colA, bold: true });
          K.tag(g, span > 360 ? 'V_{rms} = 0.707 V_p' : 'V_{rms}', X(span > 360 ? 560 : 205), Y(Vp * Math.SQRT1_2) - 9, { align: 'center', size: 10, color: T.good });
          // p-p bracket at the far right
          const bx = gx + gw - 10;
          K.dim(g, bx, Y(Vp) + 1, bx, Y(-Vp) - 1, colA, 6);
          K.tag(g, 'V_{pp}', bx - 6, cy + 11, { align: 'right', size: 10.5, color: colA, bold: true });
          // period bracket over the first cycle
          const py = top - 10;
          K.dim(g, X(0) + 1, py, X(360) - 1, py, T.muted, 6);
          K.tag(g, 'T = ' + ctx.fmt(Tper, 's'), X(180), py, { align: 'center', size: 10.5, color: T.ink });
        }

        /* ---------- faint full waves */
        function wave(fn, color, from, to, width) {
          g.save();
          g.strokeStyle = color;
          g.lineWidth = width;
          g.lineJoin = 'round';
          g.beginPath();
          const n = Math.max(2, Math.ceil(((to - from) / span) * gw / 2));
          for (let i = 0; i <= n; i++) {
            const d = from + ((to - from) * i) / n;
            const yy = Y(fn(d));
            i ? g.lineTo(X(d), yy) : g.moveTo(X(d), yy);
          }
          g.stroke();
          g.restore();
        }
        const fA = (d) => vA(d + th0);
        const fB = (d) => vA(d + th0 + phi);
        wave(fA, K.alpha(colA, 0.22), 0, span, 2);
        if (showB) wave(fB, K.alpha(colB, 0.22), 0, span, 2);
        if (showB) wave(fB, colB, 0, wt, 2.6);
        wave(fA, colA, 0, wt, 3);

        /* ---------- generator loop or phasors */
        if (view === 'generator') {
          // coil seen end-on: line through the center with two conductors
          const oppX = cx - r * Math.cos(a * RAD);
          const oppY = cy + r * Math.sin(a * RAD);
          if (showB) {
            const oBX = cx - r * Math.cos(b * RAD);
            const oBY = cy + r * Math.sin(b * RAD);
            D.wire(g, [[tipBX, tipBY], [oBX, oBY]], { color: K.alpha(colB, 0.7), width: 2 });
            const sb = Math.abs(vB) < 0.06 * Vp ? 0 : vB > 0 ? 1 : -1;
            conductor(tipBX, tipBY, sb, T, colB);
            conductor(oBX, oBY, -sb, T, colB);
          }
          D.wire(g, [[tipX, tipY], [oppX, oppY]], { color: T.copper, width: 3 });
          D.dot(g, cx, cy, 3.5, T.ink);
          const sgn = Math.abs(v) < 0.06 * Vp ? 0 : v > 0 ? 1 : -1;
          // velocity (tangent) and its field-cutting part
          const vx = -Math.sin(a * RAD);
          const vy = -Math.cos(a * RAD);
          const VL = 30;
          D.arrow(g, tipX, tipY, tipX + vx * VL, tipY + vy * VL, { color: K.alpha(T.muted, 0.75), width: 1.4, head: 7 });
          if (Math.abs(vx) > 0.08) D.arrow(g, tipX, tipY, tipX + vx * VL, tipY, { color: colA, width: 2.6, head: 8 });
          conductor(tipX, tipY, sgn, T);
          conductor(oppX, oppY, -sgn, T);
        } else {
          if (showB) {
            D.arrow(g, cx, cy, tipBX, tipBY, { color: colB, width: 2.6, head: 10 });
            const a1 = ((a % 360) + 360) % 360;
            drawArc(cx, cy, Math.min(34, r * 0.6 + 8), a1, a1 + phi, K.alpha(colB, 0.9), 1.6);
            const mid = (a1 + phi / 2) * RAD;
            const rr = Math.min(34, r * 0.6 + 8) + 10;
            K.tag(g, 'φ', cx + rr * Math.cos(mid), cy - rr * Math.sin(mid), { align: 'center', size: 11, color: colB, bold: true });
          }
          const a1 = ((a % 360) + 360) % 360;
          drawArc(cx, cy, Math.min(20, r * 0.4 + 6), 0, a1, K.alpha(T.ink, 0.6), 1.3);
          D.arrow(g, cx, cy, tipX, tipY, { color: colA, width: 3, head: 11 });
          D.dot(g, cx, cy, 3.5, T.ink);
        }
        // height of the tip = instantaneous value
        g.save();
        g.strokeStyle = colA;
        g.lineWidth = 2;
        g.setLineDash([2, 3]);
        g.beginPath();
        g.moveTo(tipX, cy);
        g.lineTo(tipX, tipY);
        g.stroke();
        g.restore();
        // projection to graph
        const px = X(wt);
        K.dashed(g, tipX, tipY, px, tipY, K.alpha(colA, 0.8), [4, 4], 1.2);
        if (showB) K.dashed(g, tipBX, tipBY, px, Y(vB), K.alpha(colB, 0.6), [2, 4], 1);
        if (showB) D.dot(g, px, Y(vB), 5, colB);
        D.dot(g, px, tipY, 5.5, colA);

        /* ---------- top-left status */
        const theta = ((a % 360) + 360) % 360;
        D.label(g, 'θ = ' + Math.round(theta) + '°', 12, 13, { size: 12, mono: true, bold: true, color: T.ink });
        // two decimals, so that at θ = 0° it reads 0.00 V and not a rounding remainder such as 0.0272
        D.label(g, 'v = ' + (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace('-', '−') + ' V', 12 + 84, 13, { size: 12, mono: true, bold: true, color: colA });
        if (showB && L.W >= 560) {
          const rel = phi === 0 ? 'in phase with A' : Math.abs(phi) === 180 ? '180° out of phase' : phi > 0 ? 'leads A by ' + phi + '°' : 'lags A by ' + -phi + '°';
          D.label(g, 'B ' + rel, L.W - 14, 13, { size: 11.5, bold: true, align: 'right', color: colB });
        }

        // narration
        const s = sector(a);
        let note = view === 'generator' ? NOTES_GEN[s] : NOTES_PH[s];
        if (showB) {
          const dt = (Math.abs(phi) / 360) * Tper;
          note += phi === 0
            ? ' Wave **B** is in phase with A: they peak together.'
            : Math.abs(phi) === 180
            ? ' Wave **B** is **180° out of phase** with A (in antiphase): each is at its positive peak when the other is at its negative peak, half a period (' + ctx.fmt(dt, 's') + ') apart. Neither one leads.'
            : ' Wave **B** ' + (phi > 0 ? 'leads' : 'lags') + ' A by **' + Math.abs(phi) + '°**: it reaches each peak ' + ctx.fmt(dt, 's') + ' ' + (phi > 0 ? 'earlier' : 'later') + ' (that is ' + Math.abs(phi) + '/360 of a period).';
        }
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }

        roPk.set(ctx.fmt(Vp, 'V'));
        roPP.set(ctx.fmt(2 * Vp, 'V'));
        roRms.set(ctx.fmt(Vp * Math.SQRT1_2, 'V'));
        roAvg.set(ctx.fmt(Vp * 2 / Math.PI, 'V'));
        roT.set(ctx.fmt(Tper, 's'));
        roW.set(EL.util.sig(2 * Math.PI * f, 4) + ' rad/s');
        ctx.emit(state());
      }

      const loop = ctx.loop((dt) => {
        wt += dt * 90; // one cycle every 4 s at 1×
        draw();
      });
      ctx.playbar(loop, { reset: () => { wt = 0; } });

      const seg = ctx.segmented({ label: 'View', options: [['generator', 'Generator'], ['phasor', 'Phasor']], value: view, onChange: (x) => { view = x; loop.redraw(); } });
      const sVp = ctx.slider({ label: 'Peak $V_p$', min: 1, max: VMAX, step: 0.5, value: Vp, unit: 'V', onInput: (x) => { Vp = x; loop.redraw(); } });
      const sF = ctx.slider({ label: 'Frequency', min: 0, max: FREQS.length - 1, step: 1, value: K.nearestIndex(FREQS, f), fmt: (i) => ctx.fmt(FREQS[i], 'Hz'), onInput: (i) => { f = FREQS[i]; loop.redraw(); } });
      const sTh = ctx.slider({ label: 'Starting angle', min: -180, max: 180, step: 15, value: th0, fmt: (x) => x + '°', onInput: (x) => { th0 = x; loop.redraw(); } });
      const tB = ctx.toggle({ label: 'Second wave B', value: showB, onChange: (x) => { showB = x; sPhi.style.display = x ? '' : 'none'; loop.redraw(); } });
      const sPhi = ctx.slider({ label: 'Phase difference φ (B − A)', min: -180, max: 180, step: 15, value: phi, fmt: (x) => (x > 0 ? '+' : '') + x + '°', onInput: (x) => { phi = x; loop.redraw(); } });
      sPhi.style.display = showB ? '' : 'none';
      ctx.toggle({ label: 'Show peak / rms / period', value: showVals, onChange: (x) => { showVals = x; loop.redraw(); } });
      const segU = ctx.segmented({ label: 'Time axis', options: [['deg', 'degrees'], ['time', 'seconds']], value: units, onChange: (x) => { units = x; loop.redraw(); } });

      const roPk = ctx.readout('Peak $V_p$', { color: 'var(--c-analog)' });
      const roPP = ctx.readout('Peak-to-peak $V_{pp}$');
      const roRms = ctx.readout('RMS = 0.707 $V_p$', { color: 'var(--c-good)' });
      const roAvg = ctx.readout('Average, half cycle');
      const roT = ctx.readout('Period $T = 1/f$');
      const roW = ctx.readout('$\\omega = 2\\pi f$');

      function state() {
        const a = ang();
        return { Vp, Vpp: 2 * Vp, Vrms: Vp * Math.SQRT1_2, Vavg: (2 * Vp) / Math.PI, f, T: 1 / f, omega: 2 * Math.PI * f, phase: th0, phi, showB, theta: ((a % 360) + 360) % 360, v: vA(a) };
      }

      return {
        state,
        set(p) {
          if (p.Vp != null) { Vp = Number(p.Vp); sVp.set(Vp); }
          if (p.f != null) { f = Number(p.f); sF.set(K.nearestIndex(FREQS, f)); }
          if (p.phase != null) { th0 = Number(p.phase); sTh.set(th0); }
          if (p.phi != null) { phi = Number(p.phi); sPhi.set(phi); }
          if (p.showB != null) { showB = !!p.showB; tB.input.checked = showB; sPhi.style.display = showB ? '' : 'none'; }
          if (p.view) { view = p.view; seg.set(view); }
          if (p.units) { units = p.units; segU.set(units); }
          loop.redraw();
        },
      };
    },
  });
})();
